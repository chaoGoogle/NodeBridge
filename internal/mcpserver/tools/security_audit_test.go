package tools

import (
	"context"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"testing"
)

func TestValidateReadOnlySQLBlocksMutatingPragma(t *testing.T) {
	valid := []string{
		"SELECT 1",
		"SELECT * FROM users;",
		"WITH cte AS (SELECT 1) SELECT * FROM cte",
		"PRAGMA table_info(users)",
		"EXPLAIN QUERY PLAN SELECT 1",
	}
	for _, sql := range valid {
		if _, err := validateReadOnlySQL(sql); err != nil {
			t.Fatalf("valid SQL %q failed: %v", sql, err)
		}
	}

	invalid := []string{
		"",
		"   ;  ",
		"PRAGMA journal_mode = WAL",
		"SELECT 1; DROP TABLE users",
		"DELETE FROM users",
		"INSERT INTO users VALUES (1)",
		"ATTACH DATABASE 'x.db' AS x",
	}
	for _, sql := range invalid {
		if _, err := validateReadOnlySQL(sql); err == nil {
			t.Fatalf("expected invalid SQL %q to be rejected", sql)
		}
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
	// Windows NTFS forbids '?' in filenames, so test '#' fragment injection on Windows
	// and both '?' query and '#' fragment injection on Unix.
	fileName := "evil?mode=rw#.db"
	if runtime.GOOS == "windows" {
		fileName = "evil#mode=rw.db"
	}
	dbPath := filepath.Join(dir, fileName)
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
	_, _ = lb.Write([]byte("extra"))
	if !lb.overflow || lb.String() != "12345678" || string(lb.Bytes()) != "12345678" {
		t.Fatalf("unexpected limitedBuffer state: overflow=%v content=%q", lb.overflow, lb.String())
	}
}
