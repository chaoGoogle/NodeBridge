package tools

import (
	"bytes"
	"context"
	"errors"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/modelcontextprotocol/go-sdk/mcp"

	"nodebridge/internal/core/approval"
	"nodebridge/internal/core/audit"
	"nodebridge/internal/core/policy"
	"nodebridge/internal/core/session"
	"nodebridge/internal/platform/process"
)

type DesktopClipboardReadInput struct{}

type DesktopClipboardReadOutput struct {
	Source  string `json:"source"`
	Content string `json:"content"`
}

type DesktopClipboardWriteInput struct {
	Content string `json:"content" jsonschema:"要写入系统剪贴板的文本内容（上限 64KB）"`
}

type DesktopNotifyInput struct {
	Title   string `json:"title" jsonschema:"桌面弹窗通知标题"`
	Message string `json:"message" jsonschema:"桌面弹窗通知正文"`
}

type DesktopScreenshotInput struct {
	Filename string `json:"filename,omitempty" jsonschema:"可选文件名（默认自动按时间戳保存到 data/screenshots/）"`
}

type DesktopActionOutput struct {
	Source     string `json:"source"`
	OK         bool   `json:"ok,omitempty"`
	Path       string `json:"path,omitempty"`
	Pending    bool   `json:"pending,omitempty"`
	ApprovalID string `json:"approval_id,omitempty"`
	Message    string `json:"message,omitempty"`
}

func registerDesktopTools(srv *mcp.Server, d Deps) {
	mcp.AddTool(srv, &mcp.Tool{
		Name:        "desktop.clipboard_read",
		Description: "读取宿主机系统剪贴板文本并自动对私钥与高敏凭证脱敏（L0 只读）。",
	}, func(ctx context.Context, _ *mcp.CallToolRequest, in DesktopClipboardReadInput) (*mcp.CallToolResult, *DesktopClipboardReadOutput, error) {
		start := time.Now()
		ev := d.Policy.EvaluateTool("desktop.clipboard_read")
		if err := authorizePrincipal(ctx, d, "desktop.clipboard_read", "", string(ev.RiskLevel), false, in, start); err != nil {
			return nil, nil, err
		}
		text, err := readOSClipboard(ctx)
		recordAudit(ctx, d.Audit, "desktop.clipboard_read", "", string(ev.RiskLevel), in, "AUTO_ALLOW", "", start, err)
		if err != nil {
			return nil, nil, err
		}
		if len(text) > 32*1024 {
			cut := 32 * 1024
			for cut > 0 && !utf8.RuneStart(text[cut]) {
				cut--
			}
			text = text[:cut] + "\n...(已截断)"
		}
		return nil, &DesktopClipboardReadOutput{
			Source:  "ext_desktop",
			Content: audit.RedactPrivateSecrets(text),
		}, nil
	})

	mcp.AddTool(srv, &mcp.Tool{
		Name:        "desktop.clipboard_write",
		Description: "将文本写入宿主机系统剪贴板（L1 变更，需审批）。",
	}, func(ctx context.Context, callReq *mcp.CallToolRequest, in DesktopClipboardWriteInput) (*mcp.CallToolResult, *DesktopActionOutput, error) {
		start := time.Now()
		ev := d.Policy.EvaluateTool("desktop.clipboard_write")
		if err := authorizePrincipal(ctx, d, "desktop.clipboard_write", "", string(ev.RiskLevel), true, map[string]any{"len": len(in.Content)}, start); err != nil {
			return nil, nil, err
		}
		if len(in.Content) > 64*1024 {
			return nil, nil, errors.New("写入剪贴板内容不能超过 64KB")
		}
		execFn := func() (any, error) {
			if err := writeOSClipboard(context.Background(), in.Content); err != nil {
				return nil, err
			}
			return &DesktopActionOutput{Source: "ext_desktop", OK: true, Message: "已写入系统剪贴板"}, nil
		}
		if ev.Action == policy.ActionAllow {
			res, err := execFn()
			recordAudit(ctx, d.Audit, "desktop.clipboard_write", "", string(ev.RiskLevel), map[string]any{"len": len(in.Content)}, "AUTO_ALLOW", "", start, err)
			if err != nil {
				return nil, nil, err
			}
			out, _ := res.(*DesktopActionOutput)
			return nil, out, nil
		}
		p := session.FromContext(ctx)
		fp := approval.ComputeFingerprint(p.ClientID, "desktop.clipboard_write", "", in)
		outcome, err := d.Broker.ExecuteWithApproval(ctx, approval.Request{
			SessionID:      p.SessionID,
			ClientID:       p.ClientID,
			IsRemote:       p.IsRemote,
			Fingerprint:    fp,
			Tool:           "desktop.clipboard_write",
			RiskLevel:      ev.RiskLevel,
			AllowBatchTTL:  ev.AllowBatchTTL,
			CommandPreview: tailSnippet(in.Content, 600),
			Summary:        fmt.Sprintf("写入系统剪贴板（%d 字节）", len(in.Content)),
			Reason:         ev.Reason,
		}, execFn, makeProgressNotifier(callReq, "正在等待写入剪贴板审批..."))
		if err != nil {
			recordAudit(ctx, d.Audit, "desktop.clipboard_write", "", string(ev.RiskLevel), map[string]any{"len": len(in.Content)}, outcome.Decision.DecisionTag, outcome.Decision.Approver, start, err)
			return nil, nil, err
		}
		if outcome.Pending {
			status, msg := pendingResponse(outcome)
			recordAudit(ctx, d.Audit, "desktop.clipboard_write", "", string(ev.RiskLevel), map[string]any{"len": len(in.Content)}, status, outcome.Decision.Approver, start, nil)
			return nil, &DesktopActionOutput{Source: "ext_desktop", Pending: true, ApprovalID: outcome.ApprovalID, Message: msg}, nil
		}
		out, _ := outcome.Result.(*DesktopActionOutput)
		recordAudit(ctx, d.Audit, "desktop.clipboard_write", "", string(ev.RiskLevel), map[string]any{"len": len(in.Content)}, outcome.Decision.DecisionTag, outcome.Decision.Approver, start, nil)
		return nil, out, nil
	})

	mcp.AddTool(srv, &mcp.Tool{
		Name:        "desktop.notify",
		Description: "向用户本机桌面发送一条右下角气泡通知（L0，适合长任务完成或需要人工关注时提醒用户）。",
	}, func(ctx context.Context, _ *mcp.CallToolRequest, in DesktopNotifyInput) (*mcp.CallToolResult, *DesktopActionOutput, error) {
		start := time.Now()
		ev := d.Policy.EvaluateTool("desktop.notify")
		if err := authorizePrincipal(ctx, d, "desktop.notify", "", string(ev.RiskLevel), false, in, start); err != nil {
			return nil, nil, err
		}
		title := strings.TrimSpace(in.Title)
		if title == "" {
			title = "NodeBridge 通知"
		}
		msg := strings.TrimSpace(in.Message)
		if msg == "" {
			return nil, nil, errors.New("通知正文 message 不能为空")
		}
		err := sendOSNotification(ctx, title, msg)
		recordAudit(ctx, d.Audit, "desktop.notify", "", string(ev.RiskLevel), in, "AUTO_ALLOW", "", start, err)
		if err != nil {
			return nil, nil, err
		}
		return nil, &DesktopActionOutput{Source: "ext_desktop", OK: true, Message: "已发送桌面通知"}, nil
	})

	mcp.AddTool(srv, &mcp.Tool{
		Name:        "desktop.screenshot",
		Description: "截取宿主机主屏幕画面并保存为 PNG 文件（L1 需人工审批，保存到 data/screenshots/）。",
	}, func(ctx context.Context, callReq *mcp.CallToolRequest, in DesktopScreenshotInput) (*mcp.CallToolResult, *DesktopActionOutput, error) {
		start := time.Now()
		ev := d.Policy.EvaluateTool("desktop.screenshot")
		if err := authorizePrincipal(ctx, d, "desktop.screenshot", "", string(ev.RiskLevel), true, in, start); err != nil {
			return nil, nil, err
		}
		outDir := filepath.Join("data", "screenshots")
		name := strings.TrimSpace(filepath.Base(in.Filename))
		if name == "" || name == "." || name == "/" {
			name = fmt.Sprintf("shot_%s.png", time.Now().Format("20060102_150405"))
		}
		if !strings.HasSuffix(strings.ToLower(name), ".png") {
			name += ".png"
		}
		targetPath, _ := filepath.Abs(filepath.Join(outDir, name))

		execFn := func() (any, error) {
			if err := os.MkdirAll(filepath.Dir(targetPath), 0o700); err != nil {
				return nil, err
			}
			if err := captureOSScreenshot(context.Background(), targetPath); err != nil {
				return nil, err
			}
			return &DesktopActionOutput{Source: "ext_desktop", OK: true, Path: filepath.ToSlash(targetPath), Message: "截图已保存"}, nil
		}
		if ev.Action == policy.ActionAllow {
			res, err := execFn()
			recordAudit(ctx, d.Audit, "desktop.screenshot", "", string(ev.RiskLevel), in, "AUTO_ALLOW", "", start, err)
			if err != nil {
				return nil, nil, err
			}
			out, _ := res.(*DesktopActionOutput)
			return nil, out, nil
		}
		p := session.FromContext(ctx)
		fp := approval.ComputeFingerprint(p.ClientID, "desktop.screenshot", "", in)
		outcome, err := d.Broker.ExecuteWithApproval(ctx, approval.Request{
			SessionID:     p.SessionID,
			ClientID:      p.ClientID,
			IsRemote:      p.IsRemote,
			Fingerprint:   fp,
			Tool:          "desktop.screenshot",
			RiskLevel:     ev.RiskLevel,
			AllowBatchTTL: ev.AllowBatchTTL,
			TargetPath:    filepath.ToSlash(targetPath),
			Summary:       "截取宿主机主屏幕画面",
			Reason:        ev.Reason,
		}, execFn, makeProgressNotifier(callReq, "正在等待桌面截屏审批..."))
		if err != nil {
			recordAudit(ctx, d.Audit, "desktop.screenshot", "", string(ev.RiskLevel), in, outcome.Decision.DecisionTag, outcome.Decision.Approver, start, err)
			return nil, nil, err
		}
		if outcome.Pending {
			status, msg := pendingResponse(outcome)
			recordAudit(ctx, d.Audit, "desktop.screenshot", "", string(ev.RiskLevel), in, status, outcome.Decision.Approver, start, nil)
			return nil, &DesktopActionOutput{Source: "ext_desktop", Pending: true, ApprovalID: outcome.ApprovalID, Message: msg}, nil
		}
		out, _ := outcome.Result.(*DesktopActionOutput)
		recordAudit(ctx, d.Audit, "desktop.screenshot", "", string(ev.RiskLevel), in, outcome.Decision.DecisionTag, outcome.Decision.Approver, start, nil)
		return nil, out, nil
	})
}

func readOSClipboard(ctx context.Context) (string, error) {
	runCtx, cancel := context.WithTimeout(ctx, 5*time.Second)
	defer cancel()
	var cmd *exec.Cmd
	switch runtime.GOOS {
	case "windows":
		cmd = exec.CommandContext(runCtx, "powershell.exe", "-NoProfile", "-Command", "[Console]::OutputEncoding=[System.Text.Encoding]::UTF8; Get-Clipboard -Raw")
		process.HideWindow(cmd)
	case "darwin":
		cmd = exec.CommandContext(runCtx, "pbpaste")
	default:
		cmd = exec.CommandContext(runCtx, "xclip", "-o", "-selection", "clipboard")
	}
	stdout := &limitedBuffer{max: 64 * 1024}
	cmd.Stdout = stdout
	if err := cmd.Run(); err != nil {
		return "", err
	}
	return stdout.String(), nil
}

func writeOSClipboard(ctx context.Context, text string) error {
	runCtx, cancel := context.WithTimeout(ctx, 5*time.Second)
	defer cancel()
	var cmd *exec.Cmd
	switch runtime.GOOS {
	case "windows":
		cmd = exec.CommandContext(runCtx, "powershell.exe", "-NoProfile", "-Command", "Set-Clipboard -Value ([Console]::In.ReadToEnd())")
		process.HideWindow(cmd)
	case "darwin":
		cmd = exec.CommandContext(runCtx, "pbcopy")
	default:
		cmd = exec.CommandContext(runCtx, "xclip", "-selection", "clipboard")
	}
	cmd.Stdin = bytes.NewBufferString(text)
	return cmd.Run()
}

func sendOSNotification(ctx context.Context, title, msg string) error {
	runCtx, cancel := context.WithTimeout(ctx, 8*time.Second)
	defer cancel()
	if runtime.GOOS == "windows" {
		ps := `
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
$n = New-Object System.Windows.Forms.NotifyIcon
$n.Icon = [System.Drawing.SystemIcons]::Information
$n.BalloonTipTitle = $env:NB_NOTIFY_TITLE
$n.BalloonTipText = $env:NB_NOTIFY_MSG
$n.Visible = $true
$n.ShowBalloonTip(4000)
Start-Sleep -Milliseconds 1200
$n.Dispose()
`
		cmd := exec.CommandContext(runCtx, "powershell.exe", "-NoProfile", "-STA", "-Command", ps)
		process.HideWindow(cmd)
		cmd.Env = append(os.Environ(), "NB_NOTIFY_TITLE="+title, "NB_NOTIFY_MSG="+msg)
		return cmd.Run()
	}
	return errors.New("当前平台暂未适配桌面通知")
}

func captureOSScreenshot(ctx context.Context, outPath string) error {
	runCtx, cancel := context.WithTimeout(ctx, 10*time.Second)
	defer cancel()
	if runtime.GOOS == "windows" {
		ps := `
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
$bounds = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
$bmp = New-Object System.Drawing.Bitmap($bounds.Width, $bounds.Height)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.CopyFromScreen($bounds.Location, [System.Drawing.Point]::Empty, $bounds.Size)
$bmp.Save($env:NB_SHOT_PATH, [System.Drawing.Imaging.ImageFormat]::Png)
$g.Dispose()
$bmp.Dispose()
`
		cmd := exec.CommandContext(runCtx, "powershell.exe", "-NoProfile", "-STA", "-Command", ps)
		process.HideWindow(cmd)
		cmd.Env = append(os.Environ(), "NB_SHOT_PATH="+outPath)
		out, err := cmd.CombinedOutput()
		if err != nil {
			return fmt.Errorf("截屏失败: %w (%s)", err, strings.TrimSpace(string(out)))
		}
		return nil
	}
	return errors.New("当前平台暂未适配桌面截屏")
}
