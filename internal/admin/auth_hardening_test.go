package admin

import (
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestWithAuthAllowsLocalWithoutToken(t *testing.T) {
	srv := &Server{adminToken: ""}
	h := srv.withAuth(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusOK)
	})
	rec := httptest.NewRecorder()
	req := httptest.NewRequest(http.MethodGet, "/api/state", nil)
	h.ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200 without token for local admin, got %d", rec.Code)
	}
}
