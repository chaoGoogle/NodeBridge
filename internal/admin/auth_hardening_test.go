package admin

import (
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestWithAuthRejectsEmptyAdminToken(t *testing.T) {
	srv := &Server{adminToken: ""}
	h := srv.withAuth(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusOK)
	})
	rec := httptest.NewRecorder()
	req := httptest.NewRequest(http.MethodGet, "/api/state", nil)
	h.ServeHTTP(rec, req)
	if rec.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 when adminToken is empty, got %d", rec.Code)
	}
}
