package tools

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"os/exec"
	"strconv"
	"strings"
	"time"

	"github.com/modelcontextprotocol/go-sdk/mcp"

	"qshan/internal/core/approval"
	"qshan/internal/core/policy"
	"qshan/internal/core/session"
	"qshan/internal/platform/process"
)

type GitHubListInput struct {
	WorkspaceID string `json:"workspace_id,omitempty" jsonschema:"授权工作区 ID"`
	Path        string `json:"path,omitempty" jsonschema:"仓库子目录（可选）"`
	State       string `json:"state,omitempty" jsonschema:"状态过滤：open（默认）| closed | all"`
	Limit       int    `json:"limit,omitempty" jsonschema:"返回条数上限（默认 20，最大 50）"`
}

type GitHubListOutput struct {
	Source string           `json:"source"`
	Items  []map[string]any `json:"items"`
}

type GitHubIssueCommentInput struct {
	WorkspaceID string `json:"workspace_id,omitempty" jsonschema:"授权工作区 ID"`
	Path        string `json:"path,omitempty" jsonschema:"仓库子目录（可选）"`
	Number      int    `json:"number" jsonschema:"Issue 或 PR 编号"`
	Body        string `json:"body" jsonschema:"评论正文"`
}

type GitHubActionOutput struct {
	Source     string `json:"source"`
	Output     string `json:"output,omitempty"`
	Pending    bool   `json:"pending,omitempty"`
	ApprovalID string `json:"approval_id,omitempty"`
	Message    string `json:"message,omitempty"`
}

func runGH(ctx context.Context, cwd string, args ...string) (string, error) {
	bin, err := exec.LookPath("gh")
	if err != nil {
		return "", errors.New("宿主机未安装 GitHub CLI (gh)，该插件已降级")
	}
	runCtx, cancel := context.WithTimeout(ctx, 25*time.Second)
	defer cancel()
	stdout := &limitedBuffer{max: 2 * 1024 * 1024}
	stderr := &limitedBuffer{max: 64 * 1024}
	cmd := exec.CommandContext(runCtx, bin, args...)
	process.HideWindow(cmd)
	cmd.Dir = cwd
	cmd.Stdout = stdout
	cmd.Stderr = stderr
	if err := cmd.Run(); err != nil {
		msg := strings.TrimSpace(stderr.String())
		if msg == "" {
			msg = strings.TrimSpace(stdout.String())
		}
		sub := args
		if len(sub) > 2 {
			sub = sub[:2]
		}
		return "", fmt.Errorf("gh %s 失败: %w (%s)", strings.Join(sub, " "), err, msg)
	}
	if stdout.overflow {
		return "", errors.New("gh 输出超过 2MB 上限，请缩小查询范围")
	}
	return strings.TrimSpace(stdout.String()), nil
}

func registerGitHubTools(srv *mcp.Server, d Deps) {
	mcp.AddTool(srv, &mcp.Tool{
		Name:        "github.issues",
		Description: "通过本机 GitHub CLI (gh) 列出工作区关联仓库的 Issue 列表（L0 只读）。",
	}, func(ctx context.Context, _ *mcp.CallToolRequest, in GitHubListInput) (*mcp.CallToolResult, *GitHubListOutput, error) {
		start := time.Now()
		ev := d.Policy.EvaluateTool("github.issues")
		if err := authorizePrincipal(ctx, d, "github.issues", in.WorkspaceID, string(ev.RiskLevel), false, in, start); err != nil {
			return nil, nil, err
		}
		resolved, err := d.FS.Resolve(in.WorkspaceID, in.Path, false)
		if err != nil {
			return nil, nil, err
		}
		st := strings.ToLower(strings.TrimSpace(in.State))
		if st == "" {
			st = "open"
		}
		if st != "open" && st != "closed" && st != "all" {
			return nil, nil, fmt.Errorf("不支持的 state: %s", in.State)
		}
		lim := in.Limit
		if lim <= 0 {
			lim = 20
		}
		if lim > 50 {
			lim = 50
		}
		cacheKey := fmt.Sprintf("gh_issues|%s|%s|%s|%d", cacheNamespace(resolved.Workspace.ID), resolved.AbsPath, st, lim)
		if d.Cache != nil {
			if cachedVal, ok := d.Cache.Get(cacheKey); ok {
				if cachedRes, ok2 := cachedVal.(*GitHubListOutput); ok2 {
					recordAudit(ctx, d.Audit, "github.issues", resolved.Workspace.ID, string(ev.RiskLevel), in, "AUTO_ALLOW", "", start, nil)
					return nil, cachedRes, nil
				}
			}
		}
		raw, err := runGH(ctx, resolved.AbsPath, "issue", "list", "--state", st, "--limit", strconv.Itoa(lim), "--json", "number,title,state,labels,url,updatedAt")
		recordAudit(ctx, d.Audit, "github.issues", resolved.Workspace.ID, string(ev.RiskLevel), in, "AUTO_ALLOW", "", start, err)
		if err != nil {
			return nil, nil, err
		}
		var items []map[string]any
		if err := json.Unmarshal([]byte(raw), &items); err != nil {
			return nil, nil, fmt.Errorf("解析 gh 输出 JSON 失败: %w", err)
		}
		if items == nil {
			items = []map[string]any{}
		}
		out := &GitHubListOutput{Source: "ext_github", Items: items}
		if d.Cache != nil {
			d.Cache.Set(cacheNamespace(resolved.Workspace.ID), cacheKey, out, 60*time.Second)
		}
		return nil, out, nil
	})

	mcp.AddTool(srv, &mcp.Tool{
		Name:        "github.prs",
		Description: "通过本机 GitHub CLI (gh) 列出工作区关联仓库的 Pull Request 列表（L0 只读）。",
	}, func(ctx context.Context, _ *mcp.CallToolRequest, in GitHubListInput) (*mcp.CallToolResult, *GitHubListOutput, error) {
		start := time.Now()
		ev := d.Policy.EvaluateTool("github.prs")
		if err := authorizePrincipal(ctx, d, "github.prs", in.WorkspaceID, string(ev.RiskLevel), false, in, start); err != nil {
			return nil, nil, err
		}
		resolved, err := d.FS.Resolve(in.WorkspaceID, in.Path, false)
		if err != nil {
			return nil, nil, err
		}
		st := strings.ToLower(strings.TrimSpace(in.State))
		if st == "" {
			st = "open"
		}
		if st != "open" && st != "closed" && st != "merged" && st != "all" {
			return nil, nil, fmt.Errorf("不支持的 state: %s", in.State)
		}
		lim := in.Limit
		if lim <= 0 {
			lim = 20
		}
		if lim > 50 {
			lim = 50
		}
		cacheKey := fmt.Sprintf("gh_prs|%s|%s|%s|%d", cacheNamespace(resolved.Workspace.ID), resolved.AbsPath, st, lim)
		if d.Cache != nil {
			if cachedVal, ok := d.Cache.Get(cacheKey); ok {
				if cachedRes, ok2 := cachedVal.(*GitHubListOutput); ok2 {
					recordAudit(ctx, d.Audit, "github.prs", resolved.Workspace.ID, string(ev.RiskLevel), in, "AUTO_ALLOW", "", start, nil)
					return nil, cachedRes, nil
				}
			}
		}
		raw, err := runGH(ctx, resolved.AbsPath, "pr", "list", "--state", st, "--limit", strconv.Itoa(lim), "--json", "number,title,state,headRefName,url,updatedAt")
		recordAudit(ctx, d.Audit, "github.prs", resolved.Workspace.ID, string(ev.RiskLevel), in, "AUTO_ALLOW", "", start, err)
		if err != nil {
			return nil, nil, err
		}
		var items []map[string]any
		if err := json.Unmarshal([]byte(raw), &items); err != nil {
			return nil, nil, fmt.Errorf("解析 gh 输出 JSON 失败: %w", err)
		}
		if items == nil {
			items = []map[string]any{}
		}
		out := &GitHubListOutput{Source: "ext_github", Items: items}
		if d.Cache != nil {
			d.Cache.Set(cacheNamespace(resolved.Workspace.ID), cacheKey, out, 60*time.Second)
		}
		return nil, out, nil
	})

	mcp.AddTool(srv, &mcp.Tool{
		Name:        "github.issue_comment",
		Description: "通过本机 GitHub CLI (gh) 向指定 Issue/PR 发表评论（L1 写入，需审批）。",
	}, func(ctx context.Context, callReq *mcp.CallToolRequest, in GitHubIssueCommentInput) (*mcp.CallToolResult, *GitHubActionOutput, error) {
		start := time.Now()
		ev := d.Policy.EvaluateTool("github.issue_comment")
		if err := authorizePrincipal(ctx, d, "github.issue_comment", in.WorkspaceID, string(ev.RiskLevel), true, in, start); err != nil {
			return nil, nil, err
		}
		if in.Number <= 0 || strings.TrimSpace(in.Body) == "" {
			return nil, nil, errors.New("number 须大于 0 且 body 不能为空")
		}
		resolved, err := d.FS.Resolve(in.WorkspaceID, in.Path, false)
		if err != nil {
			return nil, nil, err
		}
		execFn := func() (any, error) {
			out, runErr := runGH(context.Background(), resolved.AbsPath, "issue", "comment", strconv.Itoa(in.Number), "--body", in.Body)
			if runErr != nil {
				return nil, runErr
			}
			return &GitHubActionOutput{Source: "ext_github", Output: out, Message: fmt.Sprintf("已在 #%d 发表评论", in.Number)}, nil
		}
		if ev.Action == policy.ActionAllow {
			res, eErr := execFn()
			recordAudit(ctx, d.Audit, "github.issue_comment", resolved.Workspace.ID, string(ev.RiskLevel), in, "AUTO_ALLOW", "", start, eErr)
			if eErr != nil {
				return nil, nil, eErr
			}
			out, _ := res.(*GitHubActionOutput)
			return nil, out, nil
		}
		p := session.FromContext(ctx)
		fp := approval.ComputeFingerprint(p.ClientID, "github.issue_comment", resolved.Workspace.ID, in)
		outcome, aErr := d.Broker.ExecuteWithApproval(ctx, approval.Request{
			SessionID:      p.SessionID,
			ClientID:       p.ClientID,
			IsRemote:       p.IsRemote,
			Fingerprint:    fp,
			Tool:           "github.issue_comment",
			WorkspaceID:    resolved.Workspace.ID,
			RiskLevel:      ev.RiskLevel,
			AllowBatchTTL:  ev.AllowBatchTTL,
			CommandPreview: fmt.Sprintf("仓库: %s\nIssue/PR: #%d\n评论内容:\n%s", resolved.AbsPath, in.Number, in.Body),
			Summary:        fmt.Sprintf("向 GitHub #%d 发表评论", in.Number),
			Reason:         ev.Reason,
		}, execFn, makeProgressNotifier(callReq, "正在等待 GitHub 评论审批..."))
		if aErr != nil {
			recordAudit(ctx, d.Audit, "github.issue_comment", resolved.Workspace.ID, string(ev.RiskLevel), in, outcome.Decision.DecisionTag, outcome.Decision.Approver, start, aErr)
			return nil, nil, aErr
		}
		if outcome.Pending {
			status, msg := pendingResponse(outcome)
			recordAudit(ctx, d.Audit, "github.issue_comment", resolved.Workspace.ID, string(ev.RiskLevel), in, status, outcome.Decision.Approver, start, nil)
			return nil, &GitHubActionOutput{Source: "ext_github", Pending: true, ApprovalID: outcome.ApprovalID, Message: msg}, nil
		}
		out, _ := outcome.Result.(*GitHubActionOutput)
		recordAudit(ctx, d.Audit, "github.issue_comment", resolved.Workspace.ID, string(ev.RiskLevel), in, outcome.Decision.DecisionTag, outcome.Decision.Approver, start, nil)
		return nil, out, nil
	})
}
