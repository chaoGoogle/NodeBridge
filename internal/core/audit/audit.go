// Package audit 提供结构化 JSONL 审计日志、敏感信息脱敏与文件轮转能力。
package audit

import (
	"bufio"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"regexp"
	"strings"
	"sync"
	"time"
	"unicode/utf8"
)

// Event 表示一次 MCP 工具调用或安全控制事件的审计记录。
type Event struct {
	EventID     string    `json:"event_id"`
	Timestamp   time.Time `json:"timestamp"`
	SessionID   string    `json:"session_id,omitempty"`
	ClientInfo  string    `json:"client_info,omitempty"`
	Tool        string    `json:"tool"`
	WorkspaceID string    `json:"workspace_id,omitempty"`
	RiskLevel   string    `json:"risk_level,omitempty"`
	ArgsSummary string    `json:"args_summary,omitempty"`
	Decision    string    `json:"decision"`
	Approver    string    `json:"approver,omitempty"`
	Status      string    `json:"status"`
	DurationMs  int64     `json:"duration_ms"`
	Error       string    `json:"error,omitempty"`
}

// Logger 负责脱敏、写入 JSONL 轮转文件并维护内存环形缓存供控制台实时查询。
type Logger struct {
	mu          sync.Mutex
	filePath    string
	file        *os.File
	fileSize    int64
	maxSize     int64
	maxBackups  int
	recentLimit int
	recent      []Event
	listeners   map[chan Event]struct{}
}

var (
	// 匹配常见敏感凭据模式（Bearer Token、键值对密文）
	bearerSecretPattern = regexp.MustCompile(`(?i)(bearer\s+)[a-z0-9._\-]{8,}`)
	kvSecretPattern     = regexp.MustCompile(`(?i)((?:api[_-]?key|token|secret|password|passwd|cookie|authorization)["']?\s*[:=]\s*["']?)[^\s"',;]{4,}`)

	// 合并后的审计令牌正则，单次扫描替代多轮串行正则替换
	combinedAuditTokenPattern = regexp.MustCompile(
		`sk-[A-Za-z0-9_\-]{12,}|AIza[0-9A-Za-z\-_]{20,}|gh[pousr]_[A-Za-z0-9]{20,}|glpat-[A-Za-z0-9_\-]{20,}|AGE-SECRET-KEY-1[0-9A-Z]{20,}|AKIA[0-9A-Z]{16}|nb_(?:at|rt|code|pair)_[A-Za-z0-9_\-]{8,}`,
	)

	// privateKeyOutputPatterns 专用于终端 stdout/stderr 实时脱敏兜底：
	// 精确拦截完整或截断的 SSH/PEM/PGP/PuTTY 私钥块及明确格式的云端密钥，避免误伤正常代码与测试日志。
	privateKeyOutputPatterns = []*regexp.Regexp{
		regexp.MustCompile(`(?i)-----BEGIN [A-Z0-9 ]*PRIVATE KEY[A-Z0-9 ]*-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY[A-Z0-9 ]*-----`),
		regexp.MustCompile(`(?i)-----BEGIN [A-Z0-9 ]*PRIVATE KEY[A-Z0-9 ]*-----[\s\S]*`),
		regexp.MustCompile(`PuTTY-User-Key-File-\d+:[\s\S]*?(?:Private-MAC:\s*[0-9a-fA-F]+|\z)`),
	}

	// 合并后的高置信度密钥令牌正则，单次匹配避免对每行执行 7 次串行正则扫描与拷贝
	combinedHighConfidenceTokenPattern = regexp.MustCompile(
		`sk-[A-Za-z0-9_\-]{20,}|AIza[0-9A-Za-z\-_]{20,}|gh[pousr]_[A-Za-z0-9]{20,}|glpat-[A-Za-z0-9_\-]{20,}|AGE-SECRET-KEY-1[0-9A-Z]{20,}|AKIA[0-9A-Z]{16}|nb_(?:at|rt|code|pair)_[A-Za-z0-9_\-]{8,}`,
	)
)

// containsFoldASCII 以零分配方式检查 s 是否包含指定 ASCII 子串（忽略大小写）。
func containsFoldASCII(s, substr string) bool {
	n := len(substr)
	if n == 0 {
		return true
	}
	if len(s) < n {
		return false
	}
	firstLo := substr[0]
	if firstLo >= 'A' && firstLo <= 'Z' {
		firstLo += 'a' - 'A'
	}
	firstHi := firstLo
	if firstLo >= 'a' && firstLo <= 'z' {
		firstHi = firstLo - ('a' - 'A')
	}
	limit := len(s) - n
	for i := 0; i <= limit; i++ {
		c := s[i]
		if c != firstLo && c != firstHi {
			continue
		}
		if strings.EqualFold(s[i:i+n], substr) {
			return true
		}
	}
	return false
}

// hasHighConfidenceTokenPrefix 快速预检字符串是否可能包含高置信度密钥前缀，避免无匹配时进入正则引擎。
func hasHighConfidenceTokenPrefix(s string) bool {
	return strings.Contains(s, "sk-") ||
		strings.Contains(s, "AIza") ||
		strings.Contains(s, "gh") ||
		strings.Contains(s, "glpat-") ||
		strings.Contains(s, "AGE-SECRET-KEY-1") ||
		strings.Contains(s, "AKIA") ||
		strings.Contains(s, "nb_")
}

// NewLogger 创建带自动轮转和敏感脱敏功能的 JSONL 审计日志记录器。
func NewLogger(dataDir string, maxSizeMB, maxBackups int) (*Logger, error) {
	if err := os.MkdirAll(dataDir, 0o700); err != nil {
		return nil, fmt.Errorf("创建审计日志目录失败: %w", err)
	}
	if maxSizeMB <= 0 {
		maxSizeMB = 10
	}
	if maxBackups <= 0 {
		maxBackups = 10
	}
	l := &Logger{
		filePath:    filepath.Join(dataDir, "audit.jsonl"),
		maxSize:     int64(maxSizeMB) * 1024 * 1024,
		maxBackups:  maxBackups,
		recentLimit: 200,
		recent:      make([]Event, 0, 64),
		listeners:   make(map[chan Event]struct{}),
	}
	l.loadRecentFromDisk()
	return l, nil
}

// loadRecentFromDisk 在启动时从已有 audit.jsonl 尾部加载最近 recentLimit 条审计记录，
// 确保守护进程重启后控制台的审计流与近期审批记录不会变空。
func (l *Logger) loadRecentFromDisk() {
	f, err := os.Open(l.filePath)
	if err != nil {
		return
	}
	defer f.Close()

	// 仅读取文件末尾最多 512KB，避免大日志文件拖慢启动
	const maxTailBytes int64 = 512 * 1024
	if info, err := f.Stat(); err == nil && info.Size() > maxTailBytes {
		_, _ = f.Seek(info.Size()-maxTailBytes, io.SeekStart)
		// 丢弃可能截断的首行残片
		br := bufio.NewReader(f)
		_, _ = br.ReadBytes('\n')
		l.scanRecentLines(br)
		return
	}
	l.scanRecentLines(bufio.NewReader(f))
}

func (l *Logger) scanRecentLines(r *bufio.Reader) {
	buf := make([]Event, 0, l.recentLimit)
	for {
		line, err := r.ReadBytes('\n')
		if len(line) > 0 {
			trimmed := strings.TrimSpace(string(line))
			if trimmed != "" {
				var ev Event
				if json.Unmarshal([]byte(trimmed), &ev) == nil && ev.Tool != "" {
					if len(buf) < l.recentLimit {
						buf = append(buf, ev)
					} else {
						copy(buf, buf[1:])
						buf[len(buf)-1] = ev
					}
				}
			}
		}
		if err != nil {
			break
		}
	}
	l.recent = buf
}

// Redact 对文本中的常见密钥、Token、密码和私钥块执行脱敏替换。
func Redact(input string) string {
	if input == "" {
		return input
	}
	out := input
	if containsFoldASCII(out, "bearer") && bearerSecretPattern.MatchString(out) {
		out = bearerSecretPattern.ReplaceAllString(out, "${1}[REDACTED]")
	}
	if kvSecretPattern.MatchString(out) {
		out = kvSecretPattern.ReplaceAllString(out, "${1}[REDACTED]")
	}
	if hasHighConfidenceTokenPrefix(out) && combinedAuditTokenPattern.MatchString(out) {
		out = combinedAuditTokenPattern.ReplaceAllString(out, "[REDACTED]")
	}
	if containsFoldASCII(out, "private key") || strings.Contains(out, "PuTTY-User-Key-File") {
		for _, re := range privateKeyOutputPatterns {
			if re.MatchString(out) {
				out = re.ReplaceAllString(out, "[REDACTED]")
			}
		}
	}
	return out
}

// RedactPrivateSecrets 面向终端输出与摘要的私钥/高敏密钥实时脱敏兜底，
// 强制抹除 PEM/OpenSSH/PGP/PuTTY 私钥块（含未闭合分片）及明确格式密钥令牌。
func RedactPrivateSecrets(input string) string {
	return redactPrivateSecrets(input, false)
}

// RedactPrivateSecretsPreservingLines masks complete private-key blocks while
// retaining line positions for source references and search context.
func RedactPrivateSecretsPreservingLines(input string) string {
	return redactPrivateSecrets(input, true)
}

func redactPrivateSecrets(input string, preserveLines bool) string {
	if input == "" {
		return input
	}
	out := input
	if containsFoldASCII(out, "private key") || strings.Contains(out, "PuTTY-User-Key-File") {
		for _, re := range privateKeyOutputPatterns {
			if !re.MatchString(out) {
				continue
			}
			if preserveLines {
				out = re.ReplaceAllStringFunc(out, func(block string) string {
					return "[REDACTED_PRIVATE_KEY]" + strings.Repeat("\n", strings.Count(block, "\n"))
				})
			} else {
				out = re.ReplaceAllString(out, "[REDACTED_PRIVATE_KEY]")
			}
		}
	}
	if hasHighConfidenceTokenPrefix(out) && combinedHighConfidenceTokenPattern.MatchString(out) {
		out = combinedHighConfidenceTokenPattern.ReplaceAllString(out, "[REDACTED_SECRET]")
	}
	return out
}

// RedactHighConfidenceTokens 仅脱敏单行内的明确格式高敏密钥令牌（供流式行缓冲逐行脱敏使用）。
func RedactHighConfidenceTokens(line string) string {
	if line == "" || !hasHighConfidenceTokenPrefix(line) {
		return line
	}
	if !combinedHighConfidenceTokenPattern.MatchString(line) {
		return line
	}
	return combinedHighConfidenceTokenPattern.ReplaceAllString(line, "[REDACTED_SECRET]")
}

// RedactSummary 生成定长且脱敏后的参数摘要字符串（按 UTF-8 字符边界安全截断）。
func RedactSummary(v any, maxLen int) string {
	if maxLen <= 0 {
		maxLen = 512
	}
	raw, err := json.Marshal(v)
	if err != nil {
		return Redact(fmt.Sprintf("%v", v))
	}
	s := Redact(string(raw))
	if len(s) > maxLen {
		cut := maxLen
		for cut > 0 && !utf8.RuneStart(s[cut]) {
			cut--
		}
		return s[:cut] + "...(truncated)"
	}
	return s
}

// Record 写入一条审计记录并向实时订阅者广播。
func (l *Logger) Record(ev Event) error {
	if ev.EventID == "" {
		ev.EventID = newEventID()
	}
	if ev.Timestamp.IsZero() {
		ev.Timestamp = time.Now().UTC()
	}
	ev.ArgsSummary = Redact(ev.ArgsSummary)
	ev.Error = Redact(ev.Error)

	line, err := json.Marshal(ev)
	if err != nil {
		return fmt.Errorf("序列化审计日志失败: %w", err)
	}
	line = append(line, '\n')

	l.mu.Lock()
	defer l.mu.Unlock()

	if err := l.rotateIfNeededLocked(int64(len(line))); err != nil {
		return err
	}

	if err := l.ensureFileLocked(); err != nil {
		return err
	}
	n, writeErr := l.file.Write(line)
	if writeErr != nil {
		_ = l.file.Close()
		l.file = nil
		l.fileSize = 0
		return fmt.Errorf("写入审计日志失败: %w", writeErr)
	}
	l.fileSize += int64(n)

	if len(l.recent) < l.recentLimit {
		l.recent = append(l.recent, ev)
	} else {
		copy(l.recent, l.recent[1:])
		l.recent[len(l.recent)-1] = ev
	}
	for ch := range l.listeners {
		select {
		case ch <- ev:
		default:
		}
	}
	return nil
}

// Recent 返回最近写入的审计事件（按时间倒序）。
func (l *Logger) Recent(limit int) []Event {
	l.mu.Lock()
	defer l.mu.Unlock()

	n := len(l.recent)
	if limit <= 0 || limit > n {
		limit = n
	}
	out := make([]Event, 0, limit)
	for i := n - 1; i >= n-limit; i-- {
		out = append(out, l.recent[i])
	}
	return out
}

// Subscribe 订阅实时审计事件流（供本地 Web 控制台 SSE 使用）。
func (l *Logger) Subscribe() (<-chan Event, func()) {
	ch := make(chan Event, 32)
	l.mu.Lock()
	l.listeners[ch] = struct{}{}
	l.mu.Unlock()
	cancel := func() {
		l.mu.Lock()
		if _, ok := l.listeners[ch]; ok {
			delete(l.listeners, ch)
			close(ch)
		}
		l.mu.Unlock()
	}
	return ch, cancel
}

// FilePath 返回当前活跃审计日志文件路径。
func (l *Logger) FilePath() string {
	return l.filePath
}

// Close 关闭底层持久审计日志文件句柄。
func (l *Logger) Close() error {
	l.mu.Lock()
	defer l.mu.Unlock()
	if l.file == nil {
		return nil
	}
	err := l.file.Close()
	l.file = nil
	l.fileSize = 0
	return err
}

func (l *Logger) ensureFileLocked() error {
	if l.file != nil {
		return nil
	}
	f, err := os.OpenFile(l.filePath, os.O_CREATE|os.O_WRONLY|os.O_APPEND, 0o600)
	if err != nil {
		return fmt.Errorf("打开审计日志文件失败: %w", err)
	}
	info, err := f.Stat()
	if err != nil {
		_ = f.Close()
		return fmt.Errorf("读取审计日志文件信息失败: %w", err)
	}
	l.file = f
	l.fileSize = info.Size()
	return nil
}

func (l *Logger) rotateIfNeededLocked(incoming int64) error {
	var currentSize int64
	if l.file != nil {
		currentSize = l.fileSize
	} else {
		info, err := os.Stat(l.filePath)
		if err != nil {
			if os.IsNotExist(err) {
				return nil
			}
			return err
		}
		currentSize = info.Size()
	}
	if currentSize+incoming <= l.maxSize {
		return nil
	}
	if l.file != nil {
		_ = l.file.Close()
		l.file = nil
		l.fileSize = 0
	}
	// 轮转现有备份：audit.jsonl.N-1 -> audit.jsonl.N
	for i := l.maxBackups - 1; i >= 1; i-- {
		src := fmt.Sprintf("%s.%d", l.filePath, i)
		dst := fmt.Sprintf("%s.%d", l.filePath, i+1)
		if _, err := os.Stat(src); err == nil {
			_ = os.Remove(dst)
			_ = os.Rename(src, dst)
		}
	}
	firstBackup := fmt.Sprintf("%s.1", l.filePath)
	_ = os.Remove(firstBackup)
	if err := os.Rename(l.filePath, firstBackup); err != nil {
		return fmt.Errorf("轮转审计日志文件失败: %w", err)
	}
	return nil
}

func newEventID() string {
	b := make([]byte, 8)
	_, _ = rand.Read(b)
	return "evt_" + hex.EncodeToString(b)
}
