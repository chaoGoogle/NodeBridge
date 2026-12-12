package tools

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"os/exec"
	"regexp"
	"strings"
	"time"

	"github.com/modelcontextprotocol/go-sdk/mcp"

	"nodebridge/internal/core/audit"
	"nodebridge/internal/platform/process"
)

type DBQueryInput struct {
	Driver      string `json:"driver" jsonschema:"数据库类型：sqlite（免安装额外驱动，使用工作区内 .db/.sqlite 文件）| postgres | mysql"`
	WorkspaceID string `json:"workspace_id,omitempty" jsonschema:"sqlite 模式下所属授权工作区 ID"`
	Path        string `json:"path,omitempty" jsonschema:"sqlite 模式下的数据库文件路径（严格受工作区边界保护）"`
	DSN         string `json:"dsn,omitempty" jsonschema:"postgres/mysql 模式的连接串（仅限本地回环）"`
	SQL         string `json:"sql" jsonschema:"仅允许单条只读 SQL（SELECT / WITH / SHOW / DESCRIBE / EXPLAIN / PRAGMA）"`
	MaxRows     int    `json:"max_rows,omitempty" jsonschema:"返回最大行数（默认 100，最大 500）"`
}

type DBQueryOutput struct {
	Source    string           `json:"source"`
	Driver    string           `json:"driver"`
	RowCount  int              `json:"row_count"`
	Truncated bool             `json:"truncated,omitempty"`
	Rows      []map[string]any `json:"rows"`
}

var (
	reReadOnlySQLPrefix = regexp.MustCompile(`(?is)^\s*(SELECT|WITH|SHOW|DESCRIBE|DESC|EXPLAIN|PRAGMA)\b`)
	reMutatingSQLWord   = regexp.MustCompile(`(?i)\b(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|TRUNCATE|REPLACE|ATTACH|DETACH|VACUUM|REINDEX|GRANT|REVOKE|LOAD_FILE|INTO\s+OUTFILE)\b`)
)

func validateReadOnlySQL(sqlText string) (string, error) {
	s := strings.TrimSpace(sqlText)
	s = strings.TrimRight(s, "; \t\r\n")
	if s == "" {
		return "", errors.New("SQL 不能为空")
	}
	if strings.Contains(s, ";") {
		return "", errors.New("安全限制：db.query 仅允许单条只读 SQL，禁止分号拼接多语句")
	}
	if !reReadOnlySQLPrefix.MatchString(s) {
		return "", errors.New("安全限制：db.query 仅允许 SELECT / WITH / SHOW / DESCRIBE / EXPLAIN / PRAGMA 只读查询")
	}
	if reMutatingSQLWord.MatchString(s) {
		return "", errors.New("安全限制：检测到写操作或危险 SQL 关键字，已拒绝执行")
	}
	if strings.HasPrefix(strings.ToUpper(s), "PRAGMA") && strings.Contains(s, "=") {
		return "", errors.New("安全限制：db.query 禁止修改 PRAGMA 配置")
	}
	return s, nil
}

func registerDatabaseTools(srv *mcp.Server, d Deps) {
	mcp.AddTool(srv, &mcp.Tool{
		Name:        "db.query",
		Description: "对本机 SQLite（支持 Python 标准库免装 sqlite3.exe）/ PostgreSQL / MySQL 执行严格只读 SQL 查询并返回结构化行数据（L0 只读）。",
	}, func(ctx context.Context, _ *mcp.CallToolRequest, in DBQueryInput) (*mcp.CallToolResult, *DBQueryOutput, error) {
		start := time.Now()
		ev := d.Policy.EvaluateTool("db.query")
		if err := authorizePrincipal(ctx, d, "db.query", in.WorkspaceID, string(ev.RiskLevel), false, map[string]any{"driver": in.Driver, "path": in.Path}, start); err != nil {
			return nil, nil, err
		}
		sqlText, err := validateReadOnlySQL(in.SQL)
		if err != nil {
			recordAudit(ctx, d.Audit, "db.query", in.WorkspaceID, string(ev.RiskLevel), in.SQL, "DENIED_PRECHECK", "", start, err)
			return nil, nil, err
		}
		maxRows := in.MaxRows
		if maxRows <= 0 {
			maxRows = 100
		}
		if maxRows > 500 {
			maxRows = 500
		}

		driver := strings.ToLower(strings.TrimSpace(in.Driver))
		switch driver {
		case "sqlite", "sqlite3":
			resolved, rErr := d.FS.Resolve(in.WorkspaceID, in.Path, false)
			if rErr != nil {
				return nil, nil, rErr
			}
			rows, trunc, qErr := querySQLiteReadOnly(ctx, resolved.AbsPath, sqlText, maxRows)
			recordAudit(ctx, d.Audit, "db.query", resolved.Workspace.ID, string(ev.RiskLevel), map[string]any{"driver": "sqlite", "path": resolved.RelPath}, "AUTO_ALLOW", "", start, qErr)
			if qErr != nil {
				return nil, nil, qErr
			}
			return nil, &DBQueryOutput{Source: "ext_database", Driver: "sqlite", RowCount: len(rows), Truncated: trunc, Rows: rows}, nil
		default:
			return nil, nil, fmt.Errorf("当前快速只读查询支持 sqlite（postgres/mysql 建议配置外部插件或通过 terminal.start 执行只读 CLI）")
		}
	})
}

func querySQLiteReadOnly(ctx context.Context, dbPath, sqlText string, maxRows int) ([]map[string]any, bool, error) {
	pyBin, err := exec.LookPath("python")
	if err != nil {
		pyBin, err = exec.LookPath("python3")
		if err != nil {
			return nil, false, errors.New("未检测到 python/python3（用于免依赖执行只读 SQLite 查询）")
		}
	}
	pyScript := `
import json, os, sqlite3, sys
from pathlib import Path
db_path = os.environ["NB_DB_PATH"]
sql_text = os.environ["NB_DB_SQL"]
max_rows = int(os.environ["NB_DB_MAX_ROWS"])
uri = Path(db_path).resolve().as_uri() + "?mode=ro"
conn = sqlite3.connect(uri, uri=True, timeout=5)
try:
    conn.execute("PRAGMA query_only = ON")
    conn.row_factory = sqlite3.Row
    cur = conn.execute(sql_text)
    rows = cur.fetchmany(max_rows + 1)
    trunc = len(rows) > max_rows
    rows = rows[:max_rows]
    out = [dict(r) for r in rows]
    print(json.dumps({"rows": out, "truncated": trunc}, default=str, ensure_ascii=False))
finally:
    conn.close()
`
	runCtx, cancel := context.WithTimeout(ctx, 15*time.Second)
	defer cancel()
	stdout := &limitedBuffer{max: 2 * 1024 * 1024}
	stderr := &limitedBuffer{max: 64 * 1024}
	cmd := exec.CommandContext(runCtx, pyBin, "-c", pyScript)
	process.HideWindow(cmd)
	cmd.Env = append(os.Environ(),
		"NB_DB_PATH="+dbPath,
		"NB_DB_SQL="+sqlText,
		fmt.Sprintf("NB_DB_MAX_ROWS=%d", maxRows),
	)
	cmd.Stdout = stdout
	cmd.Stderr = stderr
	if err := cmd.Run(); err != nil {
		return nil, false, fmt.Errorf("SQLite 只读查询失败: %w (%s)", err, strings.TrimSpace(stderr.String()))
	}
	if stdout.overflow {
		return nil, false, errors.New("SQLite 查询结果超过 2MB 上限，请缩小查询范围或减少 max_rows")
	}
	var parsed struct {
		Rows      []map[string]any `json:"rows"`
		Truncated bool             `json:"truncated"`
	}
	if err := json.Unmarshal(stdout.Bytes(), &parsed); err != nil {
		return nil, false, fmt.Errorf("解析查询结果失败: %w", err)
	}
	if parsed.Rows == nil {
		parsed.Rows = []map[string]any{}
	}
	for _, row := range parsed.Rows {
		for k, v := range row {
			if s, ok := v.(string); ok {
				row[k] = audit.RedactPrivateSecrets(s)
			}
		}
	}
	return parsed.Rows, parsed.Truncated, nil
}

type limitedBuffer struct {
	buf      bytes.Buffer
	max      int
	overflow bool
}

func (l *limitedBuffer) Write(p []byte) (int, error) {
	rem := l.max - l.buf.Len()
	if rem <= 0 {
		l.overflow = true
		return len(p), nil
	}
	if len(p) > rem {
		l.overflow = true
		_, _ = l.buf.Write(p[:rem])
		return len(p), nil
	}
	return l.buf.Write(p)
}

func (l *limitedBuffer) Bytes() []byte  { return l.buf.Bytes() }
func (l *limitedBuffer) String() string { return l.buf.String() }
