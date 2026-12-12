package tools

import (
	"context"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"
)

func TestValidateReadOnlySQLBlocksMutatingPragma(t *testing.T) {
	if _, err := validateReadOnlySQL("SELECT 1"); err != nil {
		t.Fatalf("valid SELECT failed: %v", err)
	}
	if _, err := validateReadOnlySQL("PRAGMA table_info(users)"); err != nil {
		t.Fatalf("read-only PRAGMA failed: %v", err)
	}
	if _, err := validateReadOnlySQL("PRAGMA journal_mode = WAL"); err == nil {
		t.Fatal("expected mutating PRAGMA with '=' to be rejected")
	}
	if _, err := validateReadOnlySQL("SELECT 1; DROP TABLE users"); err == nil {
		t.Fatal("expected multi-statement SQL to be rejected")
	}
}

func TestQuerySQLiteReadOnlyURIInjectionAndRedaction(t *testing.T) {
	pyBin, err := exec.LookPath("python3")
	if err != nil {
		pyBin, err = exec.LookPath("python")
		if err != nil {
			t.Skip("python not installed")
		}
	}
	dir := t.TempDir()
	// Filename containing '?' and '#' that previously injected ?mode=rw# into SQLite URI
	dbPath := filepath.Join(dir, "evil?mode=rw#.db")
	initScript := `
import sqlite3, sys
conn = sqlite3.connect(sys.argv[1])
conn.execute("CREATE TABLE secrets (k TEXT, v TEXT)")
conn.execute("INSERT INTO secrets VALUES ('key', '-----BEGIN PRIVATE KEY-----\nMIIEvQIBADANBg')")
conn.commit()
conn.close()
`
	if out, err := exec.Command(pyBin, "-c", initScript, dbPath).CombinedOutput(); err != nil {
		t.Fatalf("failed to create test sqlite db: %v (%s)", err, string(out))
	}

	rows, trunc, err := querySQLiteReadOnly(context.Background(), dbPath, "SELECT k, v FROM secrets", 10)
	if err != nil {
		t.Fatalf("querySQLiteReadOnly failed on special filename/unclosed private key: %v", err)
	}
	if trunc || len(rows) != 1 {
		t.Fatalf("unexpected rows: %+v trunc=%v", rows, trunc)
	}
	val, _ := rows[0]["v"].(string)
	if !strings.Contains(val, "[REDACTED_PRIVATE_KEY]") {
		t.Fatalf("expected private key cell to be redacted without breaking JSON, got %q", val)
	}
}

func TestLimitedBufferCap(t *testing.T) {
	lb := &limitedBuffer{max: 8}
	_, _ = lb.Write([]byte("12345"))
	_, _ = lb.Write([]byte("67890"))
	if !lb.overflow || lb.String() != "12345678" {
		t.Fatalf("unexpected limitedBuffer state: overflow=%v content=%q", lb.overflow, lb.String())
	}
}
