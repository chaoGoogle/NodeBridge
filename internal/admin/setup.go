package admin

import (
	"bytes"
	"context"
	"fmt"
	"io"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strconv"
	"strings"
	"time"

	"qshan/internal/config"
	"qshan/internal/core/audit"
	"qshan/internal/core/workflow"
	"qshan/internal/platform/process"
	"qshan/internal/platform/service"
	"qshan/internal/plugin"
)

// AttachSetupControl 注入当前配置文件路径与配置对象，供控制台图形化完成环境检测、目录选择、工作区管理和一键部署。
func (s *Server) AttachSetupControl(cfgPath string, cfg *config.Config) {
	s.modeMu.Lock()
	defer s.modeMu.Unlock()
	s.cfgPath = cfgPath
	s.cfg = cfg
}

// AttachWorkflowStore 注入结构化任务计划与项目记忆存储，供 Web 控制台实时展示与管理。
func (s *Server) AttachWorkflowStore(wf *workflow.Store) {
	s.modeMu.Lock()
	defer s.modeMu.Unlock()
	s.wfStore = wf
}

// AttachPluginManager 注入插件总线管理器，支持在 Web 控制台查看隔离状态、重新自检与热启停非核心插件。
func (s *Server) AttachPluginManager(pm *plugin.Manager) {
	s.modeMu.Lock()
	defer s.modeMu.Unlock()
	s.pluginMgr = pm
}

func (s *Server) handlePlugins(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		w.WriteHeader(http.StatusMethodNotAllowed)
		return
	}
	if s.pluginMgr == nil {
		writeJSON(w, http.StatusOK, map[string]any{"plugins": []plugin.Info{}})
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"plugins": s.pluginMgr.List()})
}

func (s *Server) handlePluginAction(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		w.WriteHeader(http.StatusMethodNotAllowed)
		return
	}
	if s.pluginMgr == nil {
		writeJSON(w, http.StatusBadRequest, map[string]any{"error": "插件管理器未初始化"})
		return
	}
	trimmed := strings.TrimPrefix(r.URL.Path, "/api/plugins/")
	if trimmed == "health-check" {
		list := s.pluginMgr.RunHealthChecks(r.Context())
		writeJSON(w, http.StatusOK, map[string]any{"plugins": list})
		return
	}
	parts := strings.Split(trimmed, "/")
	if len(parts) != 2 || parts[1] != "toggle" {
		writeJSON(w, http.StatusBadRequest, map[string]any{"error": "无效的插件操作路径"})
		return
	}
	pluginID := parts[0]
	var body struct {
		Enabled bool `json:"enabled"`
	}
	if err := decodeOptionalJSON(http.MaxBytesReader(w, r.Body, 16*1024), &body); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]any{"error": "请求 JSON 无效: " + err.Error()})
		return
	}
	info, err := s.pluginMgr.SetEnabled(pluginID, body.Enabled)
	if err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]any{"error": err.Error()})
		return
	}
	writeJSON(w, http.StatusOK, info)
}

func (s *Server) handleWorkflowPlan(w http.ResponseWriter, r *http.Request) {
	if s.wfStore == nil {
		writeJSON(w, http.StatusOK, map[string]any{"plan": nil})
		return
	}
	switch r.Method {
	case http.MethodGet:
		writeJSON(w, http.StatusOK, map[string]any{"plan": s.wfStore.GetPlan()})
	case http.MethodDelete:
		s.wfStore.ClearPlan()
		writeJSON(w, http.StatusOK, map[string]any{"ok": true})
	default:
		w.WriteHeader(http.StatusMethodNotAllowed)
	}
}

func (s *Server) handleWorkflowSkills(w http.ResponseWriter, r *http.Request) {
	if s.wfStore == nil {
		writeJSON(w, http.StatusOK, map[string]any{"skills": []workflow.SkillSummary{}})
		return
	}
	switch r.Method {
	case http.MethodGet:
		if name := strings.TrimSpace(r.URL.Query().Get("name")); name != "" {
			detail, err := s.wfStore.GetSkill(name)
			if err != nil {
				writeJSON(w, http.StatusNotFound, map[string]any{"error": err.Error()})
				return
			}
			writeJSON(w, http.StatusOK, map[string]any{"skill": detail})
			return
		}
		writeJSON(w, http.StatusOK, map[string]any{"skills": s.wfStore.ListSkills()})
	case http.MethodDelete:
		name := strings.TrimSpace(r.URL.Query().Get("name"))
		if name == "" {
			writeJSON(w, http.StatusBadRequest, map[string]any{"error": "缺少 name 参数"})
			return
		}
		deleted, err := s.wfStore.DeleteSkill(name)
		if err != nil {
			writeJSON(w, http.StatusBadRequest, map[string]any{"error": err.Error()})
			return
		}
		writeJSON(w, http.StatusOK, map[string]any{"deleted": deleted})
	default:
		w.WriteHeader(http.StatusMethodNotAllowed)
	}
}

func (s *Server) handleWorkflowMemory(w http.ResponseWriter, r *http.Request) {
	if s.wfStore == nil {
		writeJSON(w, http.StatusOK, map[string]any{"memories": []workflow.MemoryEntry{}})
		return
	}
	switch r.Method {
	case http.MethodGet:
		ws := strings.TrimSpace(r.URL.Query().Get("workspace_id"))
		writeJSON(w, http.StatusOK, map[string]any{"memories": s.wfStore.ListMemories(ws)})
	case http.MethodDelete:
		ws := strings.TrimSpace(r.URL.Query().Get("workspace_id"))
		key := strings.TrimSpace(r.URL.Query().Get("key"))
		if key == "" {
			writeJSON(w, http.StatusBadRequest, map[string]any{"error": "缺少 key 参数"})
			return
		}
		deleted := s.wfStore.DeleteMemory(ws, key)
		writeJSON(w, http.StatusOK, map[string]any{"deleted": deleted})
	default:
		w.WriteHeader(http.StatusMethodNotAllowed)
	}
}

// SetupCheckItem 表示环境检测或在线诊断（doctor）的单项结果。
type SetupCheckItem struct {
	ID         string `json:"id"`
	Name       string `json:"name"`
	Status     string `json:"status"` // ok | warn | fail
	Detail     string `json:"detail"`
	ActionHint string `json:"action_hint,omitempty"`
	CanInstall bool   `json:"can_install,omitempty"`
}

func (s *Server) handleSetupCheck(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		w.WriteHeader(http.StatusMethodNotAllowed)
		return
	}

	s.modeMu.Lock()
	cfgPath := s.cfgPath
	cfg := s.cfg
	s.modeMu.Unlock()

	items := make([]SetupCheckItem, 0, 12)

	// 1. Go 环境
	if p, err := exec.LookPath("go"); err == nil {
		ver := runQuickVersion(p, "version")
		items = append(items, SetupCheckItem{ID: "go", Name: "Go 工具链", Status: "ok", Detail: firstNonEmpty(ver, p)})
	} else {
		items = append(items, SetupCheckItem{ID: "go", Name: "Go 工具链", Status: "warn", Detail: "未检测到 go（不影响已编译 exe 运行，仅影响源码重编译）"})
	}

	// 2. Git 环境
	if s.capInfo.GitAvailable {
		items = append(items, SetupCheckItem{ID: "git", Name: "Git CLI", Status: "ok", Detail: firstNonEmpty(s.capInfo.GitVersion, s.capInfo.GitPath)})
	} else {
		items = append(items, SetupCheckItem{ID: "git", Name: "Git CLI", Status: "warn", Detail: "未检测到 Git（git.* 工具不可用，文件与终端工具仍可运行）"})
	}

	// 3. cloudflared 检测
	if p, err := exec.LookPath("cloudflared"); err == nil {
		ver := runQuickVersion(p, "--version")
		items = append(items, SetupCheckItem{ID: "cloudflared", Name: "Cloudflare Tunnel (cloudflared)", Status: "ok", Detail: firstNonEmpty(ver, p)})
	} else {
		items = append(items, SetupCheckItem{
			ID:         "cloudflared",
			Name:       "Cloudflare Tunnel (cloudflared)",
			Status:     "fail",
			Detail:     "未检测到 cloudflared（公网隧道需要安装此组件）",
			ActionHint: "可点击右侧「一键安装 cloudflared」按钮自动安装",
			CanInstall: runtime.GOOS == "windows",
		})
	}

	// 4. 配置文件与工作区
	wsCount := 0
	if s.fsMgr != nil {
		wsCount = len(s.fsMgr.Workspaces())
	}
	relayMode := config.RelayModeDisabled
	publicURL := ""
	hasToken := false
	oauthEnabled := s.oauthSrv != nil
	if cfg != nil {
		relayMode = cfg.Relay.EffectiveMode()
		publicURL = cfg.Relay.PublicURL
		hasToken = strings.TrimSpace(cfg.Relay.TunnelToken) != ""
		if !hasToken && cfgPath != "" {
			if envPath := service.PeekServiceEnvPath(cfgPath); envPath != "" {
				if envMap, err := service.ParseEnvFile(envPath); err == nil && strings.TrimSpace(envMap["CLOUDFLARE_TUNNEL_TOKEN"]) != "" {
					hasToken = true
				}
			}
		}
	}
	items = append(items, SetupCheckItem{
		ID:     "config",
		Name:   "配置文件与授权工作区",
		Status: "ok",
		Detail: fmt.Sprintf("relay=%s, oauth=%v, 工作区=%d 个 (%s)", relayMode, oauthEnabled, wsCount, cfgPath),
	})

	// 6. 本地 MCP 服务探活
	localClient := &http.Client{Timeout: 3 * time.Second}
	if resp, err := localClient.Get("http://" + s.mcpAddr + "/healthz"); err == nil {
		_ = resp.Body.Close()
		items = append(items, SetupCheckItem{ID: "local_mcp", Name: "本地 MCP 服务", Status: "ok", Detail: fmt.Sprintf("http://%s/healthz -> HTTP %d", s.mcpAddr, resp.StatusCode)})
	} else {
		items = append(items, SetupCheckItem{ID: "local_mcp", Name: "本地 MCP 服务", Status: "fail", Detail: err.Error()})
	}

	// 7. 远程隧道与公网 OAuth 2.1 发现诊断
	if s.relayConn != nil {
		rst := s.relayConn.Status()
		if !rst.Enabled {
			items = append(items, SetupCheckItem{
				ID:         "tunnel",
				Name:       "远程公网隧道",
				Status:     "warn",
				Detail:     "当前为仅本地模式（relay.mode=disabled），如需给 Gemini/ChatGPT/Claude 网页端接入请在下方部署向导配置隧道",
				ActionHint: "可在下方「一键部署与隧道配置」中选择 Quick Tunnel 或自定义域名 Named Tunnel",
			})
		} else if rst.Connected && rst.PublicURL != "" {
			items = append(items, SetupCheckItem{ID: "tunnel", Name: "远程公网隧道", Status: "ok", Detail: rst.MCPEndpoint})
			// 附带 OAuth 2.1 发现探测
			pubClient := &http.Client{Timeout: 6 * time.Second}
			prmURL := strings.TrimRight(rst.PublicURL, "/") + "/.well-known/oauth-protected-resource"
			if resp, err := pubClient.Get(prmURL); err == nil && resp.StatusCode == http.StatusOK {
				_ = resp.Body.Close()
				items = append(items, SetupCheckItem{ID: "oauth_discovery", Name: "公网 OAuth 2.1 发现元数据", Status: "ok", Detail: prmURL + " -> HTTP 200"})
			} else {
				errDetail := "公网探测超时或返回异常（若本机开启了代理 TUN，建议将 argotunnel.com 设为直连）"
				if err != nil {
					errDetail = err.Error()
				} else if resp != nil {
					errDetail = fmt.Sprintf("HTTP %d", resp.StatusCode)
					_ = resp.Body.Close()
				}
				items = append(items, SetupCheckItem{ID: "oauth_discovery", Name: "公网 OAuth 2.1 发现元数据", Status: "warn", Detail: errDetail})
			}
		} else {
			items = append(items, SetupCheckItem{ID: "tunnel", Name: "远程公网隧道", Status: "fail", Detail: firstNonEmpty(rst.LastError, "隧道尚未就绪")})
		}
	}

	// 8. 开机自启动状态
	if s.svcCtrl != nil {
		st := s.svcCtrl.Status()
		if st.Installed {
			items = append(items, SetupCheckItem{
				ID:     "autostart",
				Name:   "开机自启动守护",
				Status: "ok",
				Detail: fmt.Sprintf("已安装 (%s, scope=%s, state=%s)", st.Backend, st.Scope, st.State),
			})
		} else {
			items = append(items, SetupCheckItem{
				ID:         "autostart",
				Name:       "开机自启动守护",
				Status:     "warn",
				Detail:     "尚未安装开机自启动（当前关闭窗口后可能停止）",
				ActionHint: "可在下方一键安装开机自启",
			})
		}
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"items": items,
		"current_config": map[string]any{
			"config_path":      cfgPath,
			"relay_mode":       relayMode,
			"public_url":       publicURL,
			"has_tunnel_token": hasToken,
			"oauth_enabled":    oauthEnabled,
		},
	})
}

func (s *Server) handleInstallCloudflared(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		w.WriteHeader(http.StatusMethodNotAllowed)
		return
	}
	if runtime.GOOS != "windows" {
		writeJSON(w, http.StatusBadRequest, map[string]any{"error": "当前平台请使用包管理器（如 brew install cloudflared）手动安装"})
		return
	}
	if _, err := exec.LookPath("winget"); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]any{"error": "本机未检测到 winget，请前往 https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/ 下载安装 cloudflared"})
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 120*time.Second)
	defer cancel()
	cmd := exec.CommandContext(ctx, "winget", "install", "--id", "Cloudflare.cloudflared", "--accept-package-agreements", "--accept-source-agreements", "--silent")
	process.HideWindow(cmd)
	out, err := cmd.CombinedOutput()
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]any{
			"error":  fmt.Sprintf("安装 cloudflared 失败: %v", err),
			"output": strings.TrimSpace(string(out)),
		})
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"ok":      true,
		"message": "cloudflared 安装完成，请点击「重新检测」或重启服务生效",
		"output":  strings.TrimSpace(string(out)),
	})
}

// handlePickFolder 调用操作系统原生目录选择器，无需用户手敲路径。
func (s *Server) handlePickFolder(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		w.WriteHeader(http.StatusMethodNotAllowed)
		return
	}
	var body struct {
		InitialPath string `json:"initial_path"`
		Title       string `json:"title"`
	}
	_ = decodeOptionalJSON(http.MaxBytesReader(w, r.Body, 16*1024), &body)
	if strings.TrimSpace(body.Title) == "" {
		body.Title = "选择要授权给 qshan 的本地项目目录"
	}

	ctx, cancel := context.WithTimeout(r.Context(), 180*time.Second)
	defer cancel()

	selected, err := pickOSFolder(ctx, body.Title, body.InitialPath)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]any{"error": err.Error()})
		return
	}
	if selected == "" {
		writeJSON(w, http.StatusOK, map[string]any{"cancelled": true, "path": ""})
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"cancelled": false, "path": selected})
}

func pickOSFolder(ctx context.Context, title, initialPath string) (string, error) {
	switch runtime.GOOS {
	case "windows":
		// 使用 STA 线程拉起 Windows 原生 FolderBrowserDialog（带置顶宿主窗口避免被浏览器遮挡）
		ps := `
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
Add-Type -AssemblyName System.Windows.Forms
$owner = New-Object System.Windows.Forms.Form
$owner.TopMost = $true
$owner.StartPosition = [System.Windows.Forms.FormStartPosition]::CenterScreen
$owner.ShowInTaskbar = $false
$owner.Opacity = 0
$owner.Size = New-Object System.Drawing.Size(1,1)
$owner.Show()
$dlg = New-Object System.Windows.Forms.FolderBrowserDialog
$dlg.Description = $env:NB_PICK_TITLE
$dlg.ShowNewFolderButton = $true
if ($env:NB_PICK_INIT -and (Test-Path $env:NB_PICK_INIT)) {
    $dlg.SelectedPath = $env:NB_PICK_INIT
}
$res = $dlg.ShowDialog($owner)
$owner.Close()
$owner.Dispose()
if ($res -eq [System.Windows.Forms.DialogResult]::OK) {
    [Console]::Write($dlg.SelectedPath)
}
`
		cmd := exec.CommandContext(ctx, "powershell.exe", "-NoProfile", "-STA", "-Command", ps)
		process.HideWindow(cmd)
		cmd.Env = append(os.Environ(), "NB_PICK_TITLE="+title, "NB_PICK_INIT="+initialPath)
		var stdout, stderr bytes.Buffer
		cmd.Stdout = &stdout
		cmd.Stderr = &stderr
		if err := cmd.Run(); err != nil {
			return "", fmt.Errorf("打开系统目录选择器失败: %w (%s)", err, strings.TrimSpace(stderr.String()))
		}
		return strings.TrimSpace(stdout.String()), nil
	case "darwin":
		cmd := exec.CommandContext(ctx, "osascript", "-e", `POSIX path of (choose folder with prompt "选择要授权的本地项目目录")`)
		out, err := cmd.Output()
		if err != nil {
			return "", nil
		}
		return strings.TrimRight(strings.TrimSpace(string(out)), "/"), nil
	default:
		if z, err := exec.LookPath("zenity"); err == nil {
			out, err := exec.CommandContext(ctx, z, "--file-selection", "--directory", "--title="+title).Output()
			if err != nil {
				return "", nil
			}
			return strings.TrimSpace(string(out)), nil
		}
		return "", fmt.Errorf("当前操作系统未检测到图形目录选择器，请手动输入目录绝对路径")
	}
}

// handleWorkspaces 支持在 Web UI 中图形化新增、修改或删除授权工作区（实时生效并持久化到 qshan.yaml）。
func (s *Server) handleWorkspaces(w http.ResponseWriter, r *http.Request) {
	s.modeMu.Lock()
	cfgPath := s.cfgPath
	cfg := s.cfg
	s.modeMu.Unlock()

	switch r.Method {
	case http.MethodGet:
		writeJSON(w, http.StatusOK, map[string]any{"workspaces": s.fsMgr.Workspaces()})
	case http.MethodPost:
		var body struct {
			ID       string `json:"id"`
			Root     string `json:"root"`
			ReadOnly bool   `json:"read_only"`
		}
		if err := decodeOptionalJSON(http.MaxBytesReader(w, r.Body, 64*1024), &body); err != nil {
			writeJSON(w, http.StatusBadRequest, map[string]any{"error": "请求 JSON 无效: " + err.Error()})
			return
		}
		body.ID = strings.TrimSpace(body.ID)
		body.Root = strings.TrimSpace(body.Root)
		if body.Root == "" {
			writeJSON(w, http.StatusBadRequest, map[string]any{"error": "请选择或填写有效的本地目录路径"})
			return
		}
		if body.ID == "" {
			base := filepath.Base(body.Root)
			if base == "" || base == "." || base == string(filepath.Separator) {
				base = "workspace"
			}
			body.ID = strings.ToLower(strings.ReplaceAll(base, " ", "-"))
		}

		// 构建新的工作区配置列表（存在同 ID 则更新，否则追加）
		current := s.fsMgr.Workspaces()
		nextCfgs := make([]config.WorkspaceConfig, 0, len(current)+1)
		updated := false
		for _, ws := range current {
			if ws.ID == body.ID {
				nextCfgs = append(nextCfgs, config.WorkspaceConfig{
					ID:        body.ID,
					Root:      body.Root,
					ReadOnly:  body.ReadOnly,
					DenyGlobs: ws.DenyGlobs,
				})
				updated = true
			} else {
				nextCfgs = append(nextCfgs, config.WorkspaceConfig{
					ID:        ws.ID,
					Root:      ws.Root,
					ReadOnly:  ws.ReadOnly,
					DenyGlobs: ws.DenyGlobs,
				})
			}
		}
		if !updated {
			nextCfgs = append(nextCfgs, config.WorkspaceConfig{
				ID:        body.ID,
				Root:      body.Root,
				ReadOnly:  body.ReadOnly,
				DenyGlobs: []string{},
			})
		}

		if err := s.fsMgr.ReplaceWorkspaces(nextCfgs); err != nil {
			writeJSON(w, http.StatusBadRequest, map[string]any{"error": err.Error()})
			return
		}
		if err := s.persistWorkspacesConfig(cfgPath, cfg, nextCfgs); err != nil {
			writeJSON(w, http.StatusInternalServerError, map[string]any{"error": "工作区已热生效，但写入配置文件失败: " + err.Error()})
			return
		}
		s.broker.EmitEvent("workspaces_updated", s.fsMgr.Workspaces())
		if s.auditLog != nil {
			_ = s.auditLog.Record(audit.Event{
				Tool:        "admin.workspace.upsert",
				WorkspaceID: body.ID,
				Decision:    "UPDATED",
				Approver:    "admin",
				Status:      "SUCCEEDED",
				ArgsSummary: audit.RedactSummary(body, 256),
			})
		}
		writeJSON(w, http.StatusOK, map[string]any{"workspaces": s.fsMgr.Workspaces()})
	case http.MethodDelete:
		id := strings.TrimSpace(strings.TrimPrefix(r.URL.Path, "/api/workspaces/"))
		if id == "" {
			id = strings.TrimSpace(r.URL.Query().Get("id"))
		}
		if id == "" {
			writeJSON(w, http.StatusBadRequest, map[string]any{"error": "请指定要删除的工作区 ID"})
			return
		}
		current := s.fsMgr.Workspaces()
		nextCfgs := make([]config.WorkspaceConfig, 0, len(current))
		found := false
		for _, ws := range current {
			if ws.ID == id {
				found = true
				continue
			}
			nextCfgs = append(nextCfgs, config.WorkspaceConfig{
				ID:        ws.ID,
				Root:      ws.Root,
				ReadOnly:  ws.ReadOnly,
				DenyGlobs: ws.DenyGlobs,
			})
		}
		if !found {
			writeJSON(w, http.StatusNotFound, map[string]any{"error": fmt.Sprintf("未找到工作区 %q", id)})
			return
		}
		if err := s.fsMgr.ReplaceWorkspaces(nextCfgs); err != nil {
			writeJSON(w, http.StatusBadRequest, map[string]any{"error": err.Error()})
			return
		}
		if err := s.persistWorkspacesConfig(cfgPath, cfg, nextCfgs); err != nil {
			writeJSON(w, http.StatusInternalServerError, map[string]any{"error": "写入配置文件失败: " + err.Error()})
			return
		}
		if s.mcpCache != nil {
			s.mcpCache.InvalidateNamespace(id)
		}
		s.broker.EmitEvent("workspaces_updated", s.fsMgr.Workspaces())
		writeJSON(w, http.StatusOK, map[string]any{"workspaces": s.fsMgr.Workspaces()})
	default:
		w.WriteHeader(http.StatusMethodNotAllowed)
	}
}

func (s *Server) persistWorkspacesConfig(cfgPath string, cfg *config.Config, nextCfgs []config.WorkspaceConfig) error {
	if cfgPath == "" || cfg == nil {
		return nil
	}
	s.modeMu.Lock()
	defer s.modeMu.Unlock()
	cfg.Workspaces = nextCfgs
	return config.Save(cfgPath, cfg)
}

// handleSetupDeploy 在 Web UI 中一键保存远程隧道配置、安全写入 service.env，并可选安装自启与重启生效。
func (s *Server) handleSetupDeploy(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		w.WriteHeader(http.StatusMethodNotAllowed)
		return
	}
	s.modeMu.Lock()
	cfgPath := s.cfgPath
	cfg := s.cfg
	s.modeMu.Unlock()
	if cfgPath == "" || cfg == nil {
		writeJSON(w, http.StatusBadRequest, map[string]any{"error": "当前运行实例未绑定配置文件路径"})
		return
	}

	var body struct {
		RelayMode        string `json:"relay_mode"`
		PublicURL        string `json:"public_url"`
		TunnelToken      string `json:"tunnel_token"`
		OAuthEnabled     *bool  `json:"oauth_enabled"`
		InstallAutostart bool   `json:"install_autostart"`
		RestartAfter     bool   `json:"restart_after"`
	}
	if err := decodeOptionalJSON(http.MaxBytesReader(w, r.Body, 64*1024), &body); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]any{"error": "请求 JSON 格式无效: " + err.Error()})
		return
	}

	mode := strings.ToLower(strings.TrimSpace(body.RelayMode))
	switch mode {
	case config.RelayModeDisabled, config.RelayModeCloudflaredQuick, config.RelayModeCloudflaredNamed, config.RelayModeExternal:
	default:
		writeJSON(w, http.StatusBadRequest, map[string]any{"error": "不支持的 relay_mode: " + body.RelayMode})
		return
	}

	pubURL := strings.TrimRight(strings.TrimSpace(body.PublicURL), "/")
	if (mode == config.RelayModeCloudflaredNamed || mode == config.RelayModeExternal) && !strings.HasPrefix(pubURL, "https://") {
		writeJSON(w, http.StatusBadRequest, map[string]any{"error": mode + " 模式必须填写 https:// 开头的固定公网域名"})
		return
	}

	// 若传入了新的 Tunnel Token，则安全写入 0600 权限的 data/service/service.env，不落盘明文到 YAML
	tok := strings.TrimSpace(body.TunnelToken)
	if mode == config.RelayModeCloudflaredNamed {
		envPath := service.DefaultEnvFilePath(cfg.Storage.DataDir)
		if tok != "" {
			existingEnv, _ := service.ParseEnvFile(envPath)
			if existingEnv == nil {
				existingEnv = make(map[string]string)
			}
			existingEnv["CLOUDFLARE_TUNNEL_TOKEN"] = tok
			if err := service.WriteEnvFile(envPath, existingEnv); err != nil {
				writeJSON(w, http.StatusInternalServerError, map[string]any{"error": "安全写入 Tunnel Token 到 service.env 失败: " + err.Error()})
				return
			}
		} else {
			// 确认已有持久化 Token 或环境变量
			existingEnv, _ := service.ParseEnvFile(envPath)
			if strings.TrimSpace(existingEnv["CLOUDFLARE_TUNNEL_TOKEN"]) == "" && strings.TrimSpace(os.Getenv("CLOUDFLARE_TUNNEL_TOKEN")) == "" {
				writeJSON(w, http.StatusBadRequest, map[string]any{"error": "cloudflared_named 模式首次配置必须提供 Cloudflare Tunnel Token"})
				return
			}
		}
	}

	s.modeMu.Lock()
	cfg.Relay.Mode = mode
	cfg.Relay.PublicURL = pubURL
	if mode == config.RelayModeCloudflaredNamed {
		cfg.Relay.TunnelToken = "env:CLOUDFLARE_TUNNEL_TOKEN"
	} else {
		cfg.Relay.TunnelToken = ""
	}
	if body.OAuthEnabled != nil {
		cfg.OAuth.Enabled = *body.OAuthEnabled
	} else if mode != config.RelayModeDisabled {
		cfg.OAuth.Enabled = true
	}
	saveErr := config.Save(cfgPath, cfg)
	s.modeMu.Unlock()
	if saveErr != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]any{"error": "保存 qshan.yaml 失败: " + saveErr.Error()})
		return
	}

	if s.auditLog != nil {
		_ = s.auditLog.Record(audit.Event{
			Tool:        "admin.setup.deploy",
			Decision:    "DEPLOYED",
			Approver:    "admin",
			Status:      "SUCCEEDED",
			ArgsSummary: fmt.Sprintf("relay_mode=%s public_url=%s restart=%v", mode, pubURL, body.RestartAfter),
		})
	}

	restarted := false
	if body.RestartAfter && s.svcCtrl != nil {
		if err := s.svcCtrl.Restart(); err == nil {
			restarted = true
		}
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"ok":        true,
		"restarted": restarted,
		"message":   "配置已保存至 qshan.yaml" + ternaryStr(restarted, "，正在自动重启守护进程使新隧道生效...", "。"),
	})
}

// handleServiceLogs 读取守护进程日志末尾 N 行，替代 `qshan service logs`。
func (s *Server) handleServiceLogs(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		w.WriteHeader(http.StatusMethodNotAllowed)
		return
	}
	lines := 120
	if raw := strings.TrimSpace(r.URL.Query().Get("lines")); raw != "" {
		if n, err := strconv.Atoi(raw); err == nil && n > 0 && n <= 1000 {
			lines = n
		}
	}
	logPath := ""
	if s.svcCtrl != nil {
		logPath = s.svcCtrl.Status().LogFilePath
	}
	if logPath == "" && s.dataDir != "" {
		logPath = filepath.Join(s.dataDir, "logs", "daemon.log")
	}
	if logPath == "" {
		writeJSON(w, http.StatusOK, map[string]any{"path": "", "lines": []string{}, "text": "暂无守护日志文件"})
		return
	}
	f, err := os.Open(logPath)
	if err != nil {
		writeJSON(w, http.StatusOK, map[string]any{"path": logPath, "lines": []string{}, "text": "日志文件尚未生成或不可读: " + err.Error()})
		return
	}
	defer f.Close()

	// 最多读取末尾 128KB
	if st, err := f.Stat(); err == nil && st.Size() > 128*1024 {
		_, _ = f.Seek(st.Size()-128*1024, io.SeekStart)
	}
	raw, _ := io.ReadAll(io.LimitReader(f, 128*1024))
	all := strings.Split(strings.ReplaceAll(strings.TrimRight(string(raw), "\r\n"), "\r\n", "\n"), "\n")
	if len(all) > lines {
		all = all[len(all)-lines:]
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"path":  logPath,
		"lines": all,
		"text":  strings.Join(all, "\n"),
	})
}

func runQuickVersion(bin string, args ...string) string {
	ctx, cancel := context.WithTimeout(context.Background(), 3*time.Second)
	defer cancel()
	cmd := exec.CommandContext(ctx, bin, args...)
	process.HideWindow(cmd)
	out, err := cmd.CombinedOutput()
	if err != nil {
		return ""
	}
	firstLine := strings.Split(strings.ReplaceAll(strings.TrimSpace(string(out)), "\r\n", "\n"), "\n")[0]
	return strings.TrimSpace(firstLine)
}

func firstNonEmpty(vals ...string) string {
	for _, v := range vals {
		if strings.TrimSpace(v) != "" {
			return strings.TrimSpace(v)
		}
	}
	return ""
}

func ternaryStr(cond bool, a, b string) string {
	if cond {
		return a
	}
	return b
}
