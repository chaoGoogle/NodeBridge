package mcpserver

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"nodebridge/internal/core/session"
	"nodebridge/internal/mcpserver/tools"
	"nodebridge/internal/transport/relay"
)

type stubRelayConnector struct {
	status       relay.Status
	publicURL    string
	allowTraffic bool
}

func (s *stubRelayConnector) Start(context.Context, http.Handler) error { return nil }
func (s *stubRelayConnector) Stop(context.Context) error                { return nil }
func (s *stubRelayConnector) Connect() error                            { return nil }
func (s *stubRelayConnector) Disconnect(string) error                   { return nil }
func (s *stubRelayConnector) Status() relay.Status                      { return s.status }
func (s *stubRelayConnector) PublicURL() string                         { return s.publicURL }
func (s *stubRelayConnector) AllowRemoteTraffic() bool                  { return s.allowTraffic }
func (s *stubRelayConnector) Subscribe() (<-chan relay.Status, func()) {
	ch := make(chan relay.Status)
	return ch, func() { close(ch) }
}

func TestHostAndOriginValidationHelpers(t *testing.T) {
	conn := &stubRelayConnector{
		publicURL:    "https://bridge.example.com/mcp",
		allowTraffic: true,
		status:       relay.Status{Enabled: true},
	}

	if !isHostAllowed("localhost:8080", nil) || !isHostAllowed("127.0.0.1:9000", nil) || !isHostAllowed("[::1]:8080", nil) {
		t.Fatalf("expected loopback hosts to be allowed")
	}
	if isHostAllowed("evil.example.com", conn) {
		t.Fatalf("expected untrusted host to be rejected")
	}
	if !isHostAllowed("BRIDGE.EXAMPLE.COM:443", conn) {
		t.Fatalf("expected trusted relay host (case-insensitive) to be allowed")
	}
	if isHostAllowed("", conn) {
		t.Fatalf("expected empty host to be rejected")
	}

	if isValidOriginHeader("null") || isValidOriginHeader("NULL") || isValidOriginHeader("ftp://example.com") || isValidOriginHeader("not-a-url") {
		t.Fatalf("expected invalid Origin headers to be rejected")
	}
	if !isValidOriginHeader("https://client.example.com") || !isValidOriginHeader("http://localhost:3000") {
		t.Fatalf("expected valid http/https origins to pass")
	}

	emptySet := map[string]struct{}{}
	if !isOriginAllowed("http://127.0.0.1:3000", emptySet) {
		t.Fatalf("expected loopback origin to be allowed when allowlist is empty")
	}
	if isOriginAllowed("https://evil.com", emptySet) {
		t.Fatalf("expected remote origin to be rejected when allowlist is empty")
	}
	allowSet := map[string]struct{}{"https://app.example.com": {}}
	if !isOriginAllowed("https://app.example.com/", allowSet) {
		t.Fatalf("expected configured origin with trailing slash to match")
	}
}

func TestHTTPHandlerHealthzHostOriginAndAuth(t *testing.T) {
	srv := NewMCPServer("1.2.3", tools.Deps{})
	conn := &stubRelayConnector{
		publicURL:    "https://remote.nodebridge.test",
		allowTraffic: true,
		status:       relay.Status{Enabled: true},
	}
	auth := session.NewBearerTokenAuthProvider("secret-local-token")
	h := NewHTTPHandler(srv, GatewayConfig{
		AuthProvider:   auth,
		RelayConnector: conn,
		AllowedOrigins: []string{"https://trusted.ui"},
		Version:        "1.2.3",
	})

	// 1. /healthz on localhost
	req := httptest.NewRequest(http.MethodGet, "http://127.0.0.1:8080/healthz", nil)
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("/healthz expected 200, got %d", rec.Code)
	}
	var health map[string]any
	if err := json.Unmarshal(rec.Body.Bytes(), &health); err != nil {
		t.Fatalf("decode /healthz: %v", err)
	}
	if health["status"] != "ok" || health["version"] != "1.2.3" {
		t.Fatalf("unexpected /healthz body: %v", health)
	}

	// 2. Untrusted Host header -> 403
	req = httptest.NewRequest(http.MethodGet, "http://attacker.invalid/mcp", nil)
	rec = httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	if rec.Code != http.StatusForbidden {
		t.Fatalf("untrusted host expected 403, got %d", rec.Code)
	}

	// 3. Invalid Origin: null -> 403
	req = httptest.NewRequest(http.MethodPost, "http://127.0.0.1:8080/mcp", nil)
	req.Header.Set("Origin", "null")
	rec = httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	if rec.Code != http.StatusForbidden {
		t.Fatalf("null origin expected 403, got %d", rec.Code)
	}

	// 4. Untrusted Origin on localhost -> 403
	req = httptest.NewRequest(http.MethodPost, "http://127.0.0.1:8080/mcp", nil)
	req.Header.Set("Origin", "https://evil.site")
	rec = httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	if rec.Code != http.StatusForbidden {
		t.Fatalf("untrusted local origin expected 403, got %d", rec.Code)
	}

	// 5. Missing Bearer token -> 401 with WWW-Authenticate
	req = httptest.NewRequest(http.MethodPost, "http://127.0.0.1:8080/mcp", nil)
	req.Header.Set("Origin", "https://trusted.ui")
	rec = httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	if rec.Code != http.StatusUnauthorized {
		t.Fatalf("missing auth expected 401, got %d", rec.Code)
	}
	if !strings.Contains(rec.Header().Get("WWW-Authenticate"), `Bearer realm="nodebridge"`) {
		t.Fatalf("expected WWW-Authenticate header, got %q", rec.Header().Get("WWW-Authenticate"))
	}

	// 6. Remote OPTIONS preflight on trusted relay host -> 204 with CORS headers
	req = httptest.NewRequest(http.MethodOptions, "https://remote.nodebridge.test/mcp", nil)
	req.Header.Set("Origin", "https://claude.ai")
	rec = httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	if rec.Code != http.StatusNoContent {
		t.Fatalf("remote OPTIONS expected 204, got %d", rec.Code)
	}
	if rec.Header().Get("Access-Control-Allow-Origin") != "https://claude.ai" {
		t.Fatalf("unexpected CORS allow origin: %q", rec.Header().Get("Access-Control-Allow-Origin"))
	}

	// 7. Remote kill-switch blocks /mcp with 503 while /healthz remains 200
	conn.allowTraffic = false
	req = httptest.NewRequest(http.MethodPost, "https://remote.nodebridge.test/mcp", nil)
	rec = httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	if rec.Code != http.StatusServiceUnavailable {
		t.Fatalf("disconnected relay expected 503 on /mcp, got %d", rec.Code)
	}

	req = httptest.NewRequest(http.MethodGet, "https://remote.nodebridge.test/healthz", nil)
	rec = httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("disconnected relay expected 200 on /healthz, got %d", rec.Code)
	}
}

func TestHTTPHandlerNormalizesContentTypeAndAccept(t *testing.T) {
	srv := NewMCPServer("1.2.3", tools.Deps{})
	auth := session.NewBearerTokenAuthProvider("secret-local-token")
	h := NewHTTPHandler(srv, GatewayConfig{
		AuthProvider: auth,
		Version:      "1.2.3",
	})

	body := `{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-03-26","capabilities":{},"clientInfo":{"name":"test-client","version":"1.0"}}}`
	req := httptest.NewRequest(http.MethodPost, "http://127.0.0.1:8080/mcp", strings.NewReader(body))
	req.Header.Set("Authorization", "Bearer secret-local-token")
	req.Header.Set("Content-Type", "application/json; charset=utf-8")
	req.Header.Set("Accept", "application/json; q=1.0, text/event-stream; q=0.9")

	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	if rec.Code == http.StatusUnsupportedMediaType || rec.Code == http.StatusBadRequest {
		t.Fatalf("expected Content-Type with charset and Accept with q-values to be accepted, got %d: %s", rec.Code, rec.Body.String())
	}
	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200 OK for MCP initialize, got %d: %s", rec.Code, rec.Body.String())
	}
}

func TestHTTPHandlerAcceptsStaleSessionIDAfterRestart(t *testing.T) {
	srv := NewMCPServer("1.2.3", tools.Deps{})
	auth := session.NewBearerTokenAuthProvider("secret-local-token")
	h := NewHTTPHandler(srv, GatewayConfig{
		AuthProvider: auth,
		Version:      "1.2.3",
	})

	// 模拟服务端重启后，云端客户端沿用重启前缓存的旧 Mcp-Session-Id 直接发起 tools/list 请求。
	// 无状态模式下不应返回 404 session not found，而应透明恢复并正常响应 200 OK。
	body := `{"jsonrpc":"2.0","id":2,"method":"tools/list","params":{}}`
	req := httptest.NewRequest(http.MethodPost, "http://127.0.0.1:8080/mcp", strings.NewReader(body))
	req.Header.Set("Authorization", "Bearer secret-local-token")
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Accept", "application/json, text/event-stream")
	req.Header.Set("Mcp-Session-Id", "stale-session-id-from-before-restart")

	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	if rec.Code == http.StatusNotFound {
		t.Fatalf("expected stale Mcp-Session-Id to recover in stateless mode, got 404: %s", rec.Body.String())
	}
	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200 OK for tools/list with stale session ID, got %d: %s", rec.Code, rec.Body.String())
	}
	if !strings.Contains(rec.Body.String(), `"tools"`) {
		t.Fatalf("expected tools/list response payload, got: %s", rec.Body.String())
	}
}
