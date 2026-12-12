package plugin

import (
	"context"
	"errors"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"github.com/modelcontextprotocol/go-sdk/mcp"
)

type stubPlugin struct {
	id         string
	essential  bool
	panicReg   bool
	healthErr  error
	registered bool
}

func (s *stubPlugin) ID() string          { return s.id }
func (s *stubPlugin) Name() string        { return s.id }
func (s *stubPlugin) Version() string     { return "1.0.0" }
func (s *stubPlugin) Description() string { return "stub" }
func (s *stubPlugin) Essential() bool     { return s.essential }
func (s *stubPlugin) Tools() []string     { return []string{s.id + ".run"} }
func (s *stubPlugin) HealthCheck(context.Context) error {
	return s.healthErr
}
func (s *stubPlugin) Register(_ *mcp.Server, _ GuardFunc) error {
	if s.panicReg {
		panic("boom during register")
	}
	s.registered = true
	return nil
}

func TestPluginFaultIsolationAndToggle(t *testing.T) {
	dir := t.TempDir()
	mgr := NewManager(dir, nil)

	bad := &stubPlugin{id: "broken.panic", panicReg: true}
	degraded := &stubPlugin{id: "opt.git", healthErr: errors.New("git missing")}
	good := &stubPlugin{id: "core.sys", essential: true}

	mgr.RegisterAll(nil, bad, degraded, good)

	list := mgr.List()
	if len(list) != 3 {
		t.Fatalf("expected 3 plugins, got %d", len(list))
	}
	if list[0].Status != StatusFailed || !strings.Contains(list[0].LastError, "panic recovered") {
		t.Fatalf("expected broken.panic isolated as failed, got %+v", list[0])
	}
	if list[1].Status != StatusDegraded {
		t.Fatalf("expected opt.git degraded, got %+v", list[1])
	}
	if list[2].Status != StatusHealthy || !good.registered {
		t.Fatalf("expected core.sys healthy despite sibling panic, got %+v", list[2])
	}

	// Runtime panic recovery in Guard
	err := mgr.Guard("core.sys", func() error {
		panic("runtime crash")
	})
	if err == nil || !strings.Contains(err.Error(), "异常已自动隔离恢复") {
		t.Fatalf("expected runtime panic recovered, got %v", err)
	}

	// Essential plugin cannot be disabled
	if _, err := mgr.SetEnabled("core.sys", false); err == nil {
		t.Fatal("expected error disabling essential plugin")
	}

	// Non-essential plugin can be disabled and persisted
	info, err := mgr.SetEnabled("opt.git", false)
	if err != nil || info.Enabled || info.Status != StatusDisabled {
		t.Fatalf("expected opt.git disabled, got info=%+v err=%v", info, err)
	}
	if err := mgr.Guard("opt.git", func() error { return nil }); err == nil || !strings.Contains(err.Error(), "已禁用") && !strings.Contains(err.Error(), "控制台禁用") {
		t.Fatalf("expected disabled guard error, got %v", err)
	}

	// Broken external JSON manifest is isolated
	plugDir := filepath.Join(dir, "plugins")
	_ = os.MkdirAll(plugDir, 0o700)
	_ = os.WriteFile(filepath.Join(plugDir, "bad.json"), []byte("{not valid json"), 0o600)
	mgr.LoadExternalManifests(nil, nil)
	foundBrokenExt := false
	for _, p := range mgr.List() {
		if p.ID == "ext.bad" && p.Status == StatusFailed {
			foundBrokenExt = true
		}
	}
	if !foundBrokenExt {
		t.Fatalf("expected broken external manifest recorded as failed: %+v", mgr.List())
	}
}
