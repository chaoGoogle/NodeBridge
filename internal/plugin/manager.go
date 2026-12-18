// Package plugin 实现“一切皆插件 + 故障完全隔离”的模块化插件总线。
// 任意插件在加载、注册、健康检查或运行期发生错误/panic，均会被沙箱捕获并降级隔离，绝不导致主进程或其他插件崩溃。
package plugin

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"sync"
	"time"

	"github.com/modelcontextprotocol/go-sdk/mcp"
)

// Status 表示插件当前运行健康状态。
type Status string

const (
	StatusHealthy  Status = "healthy"
	StatusDegraded Status = "degraded"
	StatusDisabled Status = "disabled"
	StatusFailed   Status = "failed"
)

// Plugin 定义所有内置与扩展功能模块必须实现的统一插件契约。
type Plugin interface {
	ID() string
	Name() string
	Version() string
	Description() string
	Essential() bool // 核心基础插件（如 system/approval）不可在 UI 误禁用
	Tools() []string
	HealthCheck(ctx context.Context) error
	Register(srv *mcp.Server, guard GuardFunc) error
}

// GuardFunc 包装每个工具的实际执行逻辑，提供统一的热启停拦截、运行期 panic 捕获与调用统计。
type GuardFunc func(pluginID string, fn func() error) error

// Info 表示展示给 Web 控制台与 `plugins.list` MCP 工具的插件运行快照。
type Info struct {
	ID          string    `json:"id"`
	Name        string    `json:"name"`
	Version     string    `json:"version"`
	Description string    `json:"description"`
	Source      string    `json:"source"` // builtin | external
	Essential   bool      `json:"essential"`
	Enabled     bool      `json:"enabled"`
	Status      Status    `json:"status"`
	Tools       []string  `json:"tools"`
	CallCount   int64     `json:"call_count"`
	ErrorCount  int64     `json:"error_count"`
	PanicCount  int64     `json:"panic_count"`
	LastError   string    `json:"last_error,omitempty"`
	UpdatedAt   time.Time `json:"updated_at"`
}

// ExternalToolSpec 描述外部 JSON 插件清单中的单个受控命令工具。
type ExternalToolSpec struct {
	Name           string   `json:"name"`
	Description    string   `json:"description"`
	Executable     string   `json:"executable"`
	Args           []string `json:"args,omitempty"`
	TimeoutSeconds int      `json:"timeout_seconds,omitempty"`
}

// ExternalManifest 描述 `data/plugins/*.json` 外部插件清单格式。
type ExternalManifest struct {
	ID          string             `json:"id"`
	Name        string             `json:"name"`
	Version     string             `json:"version"`
	Description string             `json:"description"`
	Tools       []ExternalToolSpec `json:"tools"`
}

type managedEntry struct {
	plugin Plugin
	info   Info
}

// Manager 管理所有插件的生命周期、故障隔离、健康检查与动态启停持久化。
type Manager struct {
	mu       sync.RWMutex
	dataDir  string
	entries  map[string]*managedEntry
	order    []string
	disabled map[string]bool
	onChange func(eventType string, payload any)
}

// NewManager 创建插件管理器并加载持久化的插件启停状态（data/plugins.json）。
func NewManager(dataDir string, onChange func(eventType string, payload any)) *Manager {
	m := &Manager{
		dataDir:  strings.TrimSpace(dataDir),
		entries:  make(map[string]*managedEntry),
		disabled: make(map[string]bool),
		onChange: onChange,
	}
	m.loadDisabledLocked()
	return m
}

// RegisterAll 以故障隔离模式依次注册所有插件；单个插件报错或 panic 绝不阻断其余插件。
func (m *Manager) RegisterAll(srv *mcp.Server, plugins ...Plugin) {
	for _, p := range plugins {
		m.RegisterOne(srv, p, "builtin")
	}
}

// RegisterOne 安全注册单个插件（捕获 panic 与注册错误并执行首次健康检查）。
func (m *Manager) RegisterOne(srv *mcp.Server, p Plugin, source string) {
	if p == nil {
		return
	}
	id := strings.TrimSpace(p.ID())
	if id == "" {
		return
	}
	now := time.Now().UTC()

	m.mu.Lock()
	enabled := p.Essential() || !m.disabled[id]
	entry := &managedEntry{
		plugin: p,
		info: Info{
			ID:          id,
			Name:        p.Name(),
			Version:     p.Version(),
			Description: p.Description(),
			Source:      source,
			Essential:   p.Essential(),
			Enabled:     enabled,
			Status:      StatusHealthy,
			Tools:       append([]string(nil), p.Tools()...),
			UpdatedAt:   now,
		},
	}
	if !enabled {
		entry.info.Status = StatusDisabled
	}
	if _, exists := m.entries[id]; !exists {
		m.order = append(m.order, id)
	}
	m.entries[id] = entry
	m.mu.Unlock()

	// 在 panic 保护下注册 MCP 工具（即使当前禁用也注册工具路由，运行期由 Guard 动态拦截，实现免重启热启停）
	regErr := safeInvoke(func() error {
		return p.Register(srv, m.Guard)
	})
	if regErr != nil {
		log.Printf("[qshan/Plugin] 插件 %s 注册失败（已隔离，不影响其他模块）: %v", id, regErr)
		m.mu.Lock()
		entry.info.Status = StatusFailed
		entry.info.ErrorCount++
		entry.info.LastError = regErr.Error()
		entry.info.UpdatedAt = time.Now().UTC()
		m.mu.Unlock()
		return
	}

	// 首次健康检查（非致命：失败时降级为 degraded，不阻断启动）
	if enabled {
		m.checkOne(context.Background(), entry)
	}
}

// LoadExternalManifests 扫描 `data/plugins/*.json` 外部插件清单；格式错误的文件会记录为 failed 状态但不影响启动。
func (m *Manager) LoadExternalManifests(srv *mcp.Server, registerExt func(srv *mcp.Server, manifest ExternalManifest, guard GuardFunc) error) {
	if m.dataDir == "" {
		return
	}
	dir := filepath.Join(m.dataDir, "plugins")
	items, err := os.ReadDir(dir)
	if err != nil {
		return
	}
	for _, it := range items {
		if it.IsDir() || !strings.HasSuffix(strings.ToLower(it.Name()), ".json") {
			continue
		}
		full := filepath.Join(dir, it.Name())
		raw, rErr := os.ReadFile(full)
		if rErr != nil {
			m.recordBrokenExternal(it.Name(), fmt.Errorf("读取插件清单失败: %w", rErr))
			continue
		}
		var manifest ExternalManifest
		if jErr := json.Unmarshal(raw, &manifest); jErr != nil {
			m.recordBrokenExternal(it.Name(), fmt.Errorf("解析插件 JSON 失败: %w", jErr))
			continue
		}
		if strings.TrimSpace(manifest.ID) == "" || len(manifest.Tools) == 0 {
			m.recordBrokenExternal(it.Name(), errors.New("插件清单缺少 id 或 tools 定义"))
			continue
		}
		extPlug := &externalManifestPlugin{
			manifest: manifest,
			regFn:    registerExt,
		}
		m.RegisterOne(srv, extPlug, "external")
	}
}

func (m *Manager) recordBrokenExternal(filename string, err error) {
	id := "ext." + strings.TrimSuffix(filename, filepath.Ext(filename))
	log.Printf("[qshan/Plugin] 外部插件 %s 加载失败（已隔离）: %v", filename, err)
	m.mu.Lock()
	if _, exists := m.entries[id]; !exists {
		m.order = append(m.order, id)
	}
	m.entries[id] = &managedEntry{
		info: Info{
			ID:          id,
			Name:        filename,
			Version:     "-",
			Description: "外部插件清单加载异常（已自动隔离）",
			Source:      "external",
			Enabled:     false,
			Status:      StatusFailed,
			Tools:       []string{},
			ErrorCount:  1,
			LastError:   err.Error(),
			UpdatedAt:   time.Now().UTC(),
		},
	}
	m.mu.Unlock()
}

// CheckEnabled 检查指定插件当前是否处于启用且非故障隔离状态，用于热启停拦截。
func (m *Manager) CheckEnabled(pluginID string) error {
	if m == nil || pluginID == "" {
		return nil
	}
	m.mu.RLock()
	entry, ok := m.entries[pluginID]
	if !ok {
		m.mu.RUnlock()
		return nil
	}
	enabled := entry.info.Enabled
	status := entry.info.Status
	m.mu.RUnlock()
	if !enabled {
		return fmt.Errorf("插件 %q 已在控制台禁用，请在本地控制台「插件中心」启用后再试", pluginID)
	}
	if status == StatusFailed {
		return fmt.Errorf("插件 %q 当前处于故障隔离状态，请检查依赖或重新自检", pluginID)
	}
	return nil
}

// PluginIDForTool 根据工具名前缀映射所属内置插件 ID。
func PluginIDForTool(toolName string) string {
	switch {
	case toolName == "workspace.repo_map", toolName == "workspace.smart_read", toolName == "project.deps":
		return "ext.context"
	case toolName == "cache.stats":
		return "ext.cache"
	case strings.HasPrefix(toolName, "workspace."):
		return "core.workspace"
	case strings.HasPrefix(toolName, "git."):
		return "core.git"
	case strings.HasPrefix(toolName, "terminal."):
		return "core.terminal"
	case strings.HasPrefix(toolName, "plan."), strings.HasPrefix(toolName, "memory."), strings.HasPrefix(toolName, "checks."):
		return "core.workflow"
	case strings.HasPrefix(toolName, "skills."):
		return "core.skills"
	case strings.HasPrefix(toolName, "net."):
		return "ext.net"
	case strings.HasPrefix(toolName, "github."):
		return "ext.github"
	case strings.HasPrefix(toolName, "docker."):
		return "ext.docker"
	case strings.HasPrefix(toolName, "desktop."):
		return "ext.desktop"
	case strings.HasPrefix(toolName, "db."):
		return "ext.database"
	case strings.HasPrefix(toolName, "approval."):
		return "core.approval"
	case toolName == "system.info", toolName == "plugins.list":
		return "core.system"
	default:
		return ""
	}
}

// RecordCall 记录内置插件的一次工具调用统计。
func (m *Manager) RecordCall(pluginID string) {
	if m == nil || pluginID == "" {
		return
	}
	m.mu.Lock()
	if entry, ok := m.entries[pluginID]; ok {
		entry.info.CallCount++
		entry.info.UpdatedAt = time.Now().UTC()
	}
	m.mu.Unlock()
}

// Guard 在每次工具调用时提供热启停校验、panic 捕获与健康统计，保证单工具崩溃绝不拖垮整个 Daemon。
func (m *Manager) Guard(pluginID string, fn func() error) (retErr error) {
	m.mu.RLock()
	entry, ok := m.entries[pluginID]
	if !ok {
		m.mu.RUnlock()
		return fn()
	}
	enabled := entry.info.Enabled
	status := entry.info.Status
	m.mu.RUnlock()

	if !enabled {
		return fmt.Errorf("插件 %q 已在控制台禁用，请在本地控制台「插件中心」启用后再试", pluginID)
	}
	if status == StatusFailed {
		return fmt.Errorf("插件 %q 当前处于故障隔离状态，请检查依赖或重新自检", pluginID)
	}

	defer func() {
		if r := recover(); r != nil {
			retErr = fmt.Errorf("插件 %q 执行时发生异常已自动隔离恢复: %v", pluginID, r)
			log.Printf("[qshan/Plugin] PANIC RECOVERED in %s: %v", pluginID, r)
			m.mu.Lock()
			entry.info.PanicCount++
			entry.info.ErrorCount++
			entry.info.Status = StatusDegraded
			entry.info.LastError = fmt.Sprintf("runtime panic recovered: %v", r)
			entry.info.UpdatedAt = time.Now().UTC()
			snapshot := m.listLocked()
			cb := m.onChange
			m.mu.Unlock()
			if cb != nil {
				cb("plugins_updated", snapshot)
			}
		}
	}()

	err := fn()
	m.mu.Lock()
	entry.info.CallCount++
	if err != nil {
		entry.info.ErrorCount++
		entry.info.LastError = err.Error()
	}
	entry.info.UpdatedAt = time.Now().UTC()
	m.mu.Unlock()
	return err
}

// SetEnabled 动态启用或禁用指定非核心插件（无需重启，立即生效并持久化）。
func (m *Manager) SetEnabled(pluginID string, enabled bool) (Info, error) {
	id := strings.TrimSpace(pluginID)
	m.mu.Lock()
	entry, ok := m.entries[id]
	if !ok {
		m.mu.Unlock()
		return Info{}, fmt.Errorf("未找到插件 %q", id)
	}
	if entry.info.Essential && !enabled {
		m.mu.Unlock()
		return Info{}, fmt.Errorf("核心基础插件 %q 不可禁用", id)
	}
	entry.info.Enabled = enabled
	if enabled {
		delete(m.disabled, id)
		if entry.info.Status == StatusDisabled {
			entry.info.Status = StatusHealthy
		}
	} else {
		m.disabled[id] = true
		entry.info.Status = StatusDisabled
	}
	entry.info.UpdatedAt = time.Now().UTC()
	_ = m.saveDisabledLocked()
	infoCopy := entry.info
	snapshot := m.listLocked()
	cb := m.onChange
	m.mu.Unlock()

	if enabled && entry.plugin != nil {
		m.checkOne(context.Background(), entry)
		m.mu.RLock()
		infoCopy = entry.info
		snapshot = m.listLocked()
		m.mu.RUnlock()
	}

	if cb != nil {
		cb("plugins_updated", snapshot)
	}
	return infoCopy, nil
}

// RunHealthChecks 对所有已启用的插件执行隔离式健康检查，返回最新快照。
func (m *Manager) RunHealthChecks(ctx context.Context) []Info {
	m.mu.RLock()
	targets := make([]*managedEntry, 0, len(m.order))
	for _, id := range m.order {
		if e, ok := m.entries[id]; ok && e.info.Enabled && e.plugin != nil && e.info.Status != StatusFailed {
			targets = append(targets, e)
		}
	}
	m.mu.RUnlock()

	for _, e := range targets {
		m.checkOne(ctx, e)
	}
	snapshot := m.List()
	m.mu.RLock()
	cb := m.onChange
	m.mu.RUnlock()
	if cb != nil {
		cb("plugins_updated", snapshot)
	}
	return snapshot
}

// List 返回所有插件的有序快照。
func (m *Manager) List() []Info {
	m.mu.RLock()
	defer m.mu.RUnlock()
	return m.listLocked()
}

func (m *Manager) listLocked() []Info {
	out := make([]Info, 0, len(m.order))
	for _, id := range m.order {
		if e, ok := m.entries[id]; ok {
			cp := e.info
			cp.Tools = append([]string(nil), e.info.Tools...)
			out = append(out, cp)
		}
	}
	return out
}

func (m *Manager) checkOne(ctx context.Context, entry *managedEntry) {
	if entry == nil || entry.plugin == nil {
		return
	}
	checkCtx, cancel := context.WithTimeout(ctx, 5*time.Second)
	defer cancel()
	err := safeInvoke(func() error {
		return entry.plugin.HealthCheck(checkCtx)
	})
	m.mu.Lock()
	if !entry.info.Enabled {
		entry.info.Status = StatusDisabled
	} else if err != nil {
		entry.info.Status = StatusDegraded
		entry.info.LastError = err.Error()
	} else {
		entry.info.Status = StatusHealthy
		entry.info.LastError = ""
	}
	entry.info.UpdatedAt = time.Now().UTC()
	m.mu.Unlock()
}

func safeInvoke(fn func() error) (err error) {
	defer func() {
		if r := recover(); r != nil {
			err = fmt.Errorf("panic recovered: %v", r)
		}
	}()
	return fn()
}

func (m *Manager) loadDisabledLocked() {
	if m.dataDir == "" {
		return
	}
	raw, err := os.ReadFile(filepath.Join(m.dataDir, "plugins.json"))
	if err != nil {
		return
	}
	var st struct {
		Disabled []string `json:"disabled"`
	}
	if json.Unmarshal(raw, &st) == nil {
		for _, id := range st.Disabled {
			if s := strings.TrimSpace(id); s != "" {
				m.disabled[s] = true
			}
		}
	}
}

func (m *Manager) saveDisabledLocked() error {
	if m.dataDir == "" {
		return nil
	}
	if err := os.MkdirAll(m.dataDir, 0o700); err != nil {
		return err
	}
	disabled := make([]string, 0, len(m.disabled))
	for id, v := range m.disabled {
		if v {
			disabled = append(disabled, id)
		}
	}
	sort.Strings(disabled)
	raw, err := json.MarshalIndent(map[string]any{"disabled": disabled}, "", "  ")
	if err != nil {
		return err
	}
	return writeAtomicFile(filepath.Join(m.dataDir, "plugins.json"), raw, 0o600)
}

type externalManifestPlugin struct {
	manifest ExternalManifest
	regFn    func(srv *mcp.Server, manifest ExternalManifest, guard GuardFunc) error
}

func (e *externalManifestPlugin) ID() string          { return e.manifest.ID }
func (e *externalManifestPlugin) Name() string        { return e.manifest.Name }
func (e *externalManifestPlugin) Version() string     { return e.manifest.Version }
func (e *externalManifestPlugin) Description() string { return e.manifest.Description }
func (e *externalManifestPlugin) Essential() bool     { return false }
func (e *externalManifestPlugin) Tools() []string {
	out := make([]string, 0, len(e.manifest.Tools))
	for _, t := range e.manifest.Tools {
		out = append(out, t.Name)
	}
	return out
}
func (e *externalManifestPlugin) HealthCheck(context.Context) error { return nil }
func (e *externalManifestPlugin) Register(srv *mcp.Server, guard GuardFunc) error {
	if e.regFn == nil {
		return nil
	}
	return e.regFn(srv, e.manifest, guard)
}

func writeAtomicFile(target string, data []byte, perm os.FileMode) error {
	dir := filepath.Dir(target)
	f, err := os.CreateTemp(dir, ".tmp-*")
	if err != nil {
		return err
	}
	tmpPath := f.Name()
	cleanup := true
	defer func() {
		if cleanup {
			_ = os.Remove(tmpPath)
		}
	}()
	if err := f.Chmod(perm); err != nil {
		_ = f.Close()
		return err
	}
	if _, err := f.Write(data); err != nil {
		_ = f.Close()
		return err
	}
	if err := f.Sync(); err != nil {
		_ = f.Close()
		return err
	}
	if err := f.Close(); err != nil {
		return err
	}
	if err := os.Rename(tmpPath, target); err != nil {
		if wErr := os.WriteFile(target, data, perm); wErr != nil {
			return wErr
		}
		return nil
	}
	cleanup = false
	return nil
}
