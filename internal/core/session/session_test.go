package session

import (
	"context"
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestPrincipalPermissions(t *testing.T) {
	var nilP *Principal
	if !nilP.CanAccessWorkspace("any") {
		t.Fatal("nil principal should allow workspace by default")
	}
	if !nilP.HasWritePermission() {
		t.Fatal("nil principal should allow write by default")
	}

	p := &Principal{
		AllowedWorkspaces: []string{"ws1", " ws2 "},
		Scopes:            []string{"mcp:read"},
	}
	if !p.CanAccessWorkspace("ws1") || !p.CanAccessWorkspace("ws2") {
		t.Fatal("expected access to ws1 and ws2")
	}
	if p.CanAccessWorkspace("ws3") {
		t.Fatal("expected denial for ws3")
	}
	if p.HasWritePermission() {
		t.Fatal("mcp:read scope should not have write permission")
	}

	p.Scopes = []string{"mcp:write"}
	if !p.HasWritePermission() {
		t.Fatal("mcp:write scope should grant write permission")
	}
	p.ReadOnly = true
	if p.HasWritePermission() {
		t.Fatal("ReadOnly principal must never have write permission")
	}
}

func TestBearerAndCompositeAuth(t *testing.T) {
	provider := NewBearerTokenAuthProvider("secret-token-123")

	req := httptest.NewRequest(http.MethodPost, "/mcp", nil)
	if _, err := provider.Authenticate(req); err == nil {
		t.Fatal("expected error when Authorization header is missing")
	}

	req.Header.Set("Authorization", "Basic abc")
	if _, err := provider.Authenticate(req); err == nil {
		t.Fatal("expected error for non-Bearer scheme")
	}

	req.Header.Set("Authorization", "Bearer wrong")
	if _, err := provider.Authenticate(req); err == nil {
		t.Fatal("expected error for wrong token")
	}

	req.Header.Set("Authorization", "Bearer secret-token-123")
	req.Header.Set("Mcp-Session-Id", "sess-42")
	p, err := provider.Authenticate(req)
	if err != nil {
		t.Fatalf("unexpected auth error: %v", err)
	}
	if p.SessionID != "sess-42" || p.AuthMethod != "static_bearer" {
		t.Fatalf("unexpected principal: %+v", p)
	}

	comp := NewCompositeAuthProvider(nil, NewBearerTokenAuthProvider("other"), provider)
	p2, err := comp.Authenticate(req)
	if err != nil || p2.SessionID != "sess-42" {
		t.Fatalf("composite auth failed: p=%+v err=%v", p2, err)
	}
}

func TestContextPrincipalRoundTrip(t *testing.T) {
	anon := FromContext(context.Background())
	if anon.AuthMethod != "anonymous" {
		t.Fatalf("expected anonymous principal, got %+v", anon)
	}
	custom := &Principal{SessionID: "s1", Subject: "alice", AuthMethod: "oauth2", IsRemote: true}
	ctx := WithPrincipal(context.Background(), custom)
	got := FromContext(ctx)
	if got != custom {
		t.Fatalf("expected custom principal, got %+v", got)
	}
}
