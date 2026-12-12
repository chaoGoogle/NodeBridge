package admin

import (
	"bytes"
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"regexp"
	"strings"
	"testing"

	"nodebridge/internal/config"
	"nodebridge/internal/core/approval"
	"nodebridge/internal/core/audit"
	"nodebridge/internal/core/policy"
	"nodebridge/internal/core/store"
	"nodebridge/internal/core/task"
	"nodebridge/internal/platform/capability"
	"nodebridge/internal/platform/filesystem"
	"nodebridge/internal/transport/relay"
)

func newTestAdminServer(t *testing.T) (*Server, *approval.Broker, *httptest.Server) {
	t.Helper()
	wsDir := t.TempDir()
	dataDir := t.TempDir()

	cfg, err := config.DefaultConfig(wsDir)
	if err != nil {
		t.Fatal(err)
	}
	fsMgr, err := filesystem.NewManager(cfg.Workspaces, cfg.Security.GlobalDenyGlobs)
	if err != nil {
		t.Fatal(err)
	}
	policyEng := policy.NewEngine(cfg.Security)
	broker := approval.NewBroker(0, 30, nil)
	taskMgr, err := task.NewManager(nil, task.Options{})
	if err != nil {
		t.Fatal(err)
	}
	auditLog, err := audit.NewLogger(dataDir, 5, 2)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = auditLog.Close() })

	srv := NewServer("admin-secret-token", "127.0.0.1:0", broker, taskMgr, auditLog, fsMgr, capability.Detect(), relay.DisabledConnector{})
	srv.AttachSecurityControl(policyEng, dataDir, store.SecurityMode{})
	ts := httptest.NewServer(srv.Handler())
	t.Cleanup(ts.Close)
	return srv, broker, ts
}

func doAdminReq(t *testing.T, method, url, token, body string) *http.Response {
	t.Helper()
	var r *bytes.Reader
	if body != "" {
		r = bytes.NewReader([]byte(body))
	} else {
		r = bytes.NewReader(nil)
	}
	req, err := http.NewRequest(method, url, r)
	if err != nil {
		t.Fatal(err)
	}
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}
	if body != "" {
		req.Header.Set("Content-Type", "application/json")
	}
	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		t.Fatalf("%s %s failed: %v", method, url, err)
	}
	return resp
}

func TestAdminStateKillSwitchAndGrantsAPI(t *testing.T) {
	_, broker, ts := newTestAdminServer(t)

	// 1. Local request without token -> 200 (local admin auth disabled)
	resp := doAdminReq(t, http.MethodGet, ts.URL+"/api/state", "", "")
	resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("expected 200 without token, got %d", resp.StatusCode)
	}

	// 2. GET /api/state -> 200
	resp = doAdminReq(t, http.MethodGet, ts.URL+"/api/state", "admin-secret-token", "")
	var state map[string]any
	if err := json.NewDecoder(resp.Body).Decode(&state); err != nil {
		resp.Body.Close()
		t.Fatalf("decode /api/state: %v", err)
	}
	resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("/api/state expected 200, got %d", resp.StatusCode)
	}
	if _, ok := state["workspaces"]; !ok {
		t.Fatalf("expected workspaces field in /api/state: %v", state)
	}

	// 3. Pause -> Resume -> Kill-All
	resp = doAdminReq(t, http.MethodPost, ts.URL+"/api/kill-switch/pause", "admin-secret-token", `{"reason":"maintenance"}`)
	resp.Body.Close()
	if resp.StatusCode != http.StatusOK || !broker.IsPaused().Paused {
		t.Fatalf("pause failed: status=%d paused=%v", resp.StatusCode, broker.IsPaused().Paused)
	}

	resp = doAdminReq(t, http.MethodPost, ts.URL+"/api/kill-switch/resume", "admin-secret-token", `{}`)
	resp.Body.Close()
	if resp.StatusCode != http.StatusOK || broker.IsPaused().Paused {
		t.Fatalf("resume failed: status=%d paused=%v", resp.StatusCode, broker.IsPaused().Paused)
	}

	resp = doAdminReq(t, http.MethodPost, ts.URL+"/api/kill-switch/kill-all", "admin-secret-token", `{"reason":"emergency"}`)
	resp.Body.Close()
	if resp.StatusCode != http.StatusOK || !broker.IsPaused().Paused {
		t.Fatalf("kill-all failed: status=%d paused=%v", resp.StatusCode, broker.IsPaused().Paused)
	}

	// 4. Revoke grants
	resp = doAdminReq(t, http.MethodPost, ts.URL+"/api/grants/revoke", "admin-secret-token", `{}`)
	resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("grants revoke expected 200, got %d", resp.StatusCode)
	}

	// 5. Unknown approval ID -> 400/404 (non-200)
	resp = doAdminReq(t, http.MethodPost, ts.URL+"/api/approvals/nonexistent-id/approve", "admin-secret-token", `{}`)
	resp.Body.Close()
	if resp.StatusCode == http.StatusOK {
		t.Fatalf("expected non-200 for nonexistent approval")
	}

	// 6. Oversized POST body (>64KB) is capped by MaxBytesReader and does not store 70KB reason
	hugeBody := `{"reason":"` + strings.Repeat("a", 70*1024) + `"}`
	resp = doAdminReq(t, http.MethodPost, ts.URL+"/api/kill-switch/pause", "admin-secret-token", hugeBody)
	resp.Body.Close()
	if len(broker.IsPaused().Reason) > 1024 {
		t.Fatalf("expected MaxBytesReader to cap oversized reason, got len=%d", len(broker.IsPaused().Reason))
	}

	// 7. Relay disconnect on DisabledConnector returns clean response
	resp = doAdminReq(t, http.MethodPost, ts.URL+"/api/relay/disconnect", "admin-secret-token", `{"reason":"test"}`)
	resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("relay disconnect expected 200, got %d", resp.StatusCode)
	}
}

func TestDecodeOptionalJSONRejectsOversizedPayload(t *testing.T) {
	var dst map[string]any
	if err := decodeOptionalJSON(strings.NewReader(""), &dst); err != nil {
		t.Fatalf("empty body should succeed: %v", err)
	}
	huge := `{"k":"` + strings.Repeat("x", maxOptionalJSONBytes+16) + `"}`
	if err := decodeOptionalJSON(strings.NewReader(huge), &dst); err == nil {
		t.Fatal("expected oversized optional JSON payload (>1MB) to be rejected")
	}
}

func TestEmbeddedLiquidGlassUIServed(t *testing.T) {
	_, _, ts := newTestAdminServer(t)
	resp, err := http.Get(ts.URL + "/")
	if err != nil {
		t.Fatalf("GET /: %v", err)
	}
	body, _ := io.ReadAll(resp.Body)
	resp.Body.Close()
	if resp.StatusCode != http.StatusOK || !strings.Contains(string(body), "Liquid Glass") {
		t.Fatalf("unexpected index.html response: status=%d", resp.StatusCode)
	}
	reAsset := regexp.MustCompile(`(assets/[^"']+\.(?:js|css))`)
	matches := reAsset.FindAllStringSubmatch(string(body), -1)
	if len(matches) == 0 {
		t.Fatalf("expected built JS/CSS asset references in index.html")
	}
	for _, m := range matches {
		r, err := http.Get(ts.URL + "/" + m[1])
		if err != nil {
			t.Fatalf("GET /%s: %v", m[1], err)
		}
		r.Body.Close()
		if r.StatusCode != http.StatusOK {
			t.Fatalf("asset /%s expected 200, got %d", m[1], r.StatusCode)
		}
	}
}
