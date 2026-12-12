package store

import (
	"os"
	"path/filepath"
	"strings"
	"sync"
	"testing"
	"time"
)

func TestLoadOrCreateDeviceIdentityConcurrent(t *testing.T) {
	dir := t.TempDir()
	var wg sync.WaitGroup
	ids := make(chan string, 8)
	for i := 0; i < 8; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			ident, err := LoadOrCreateDeviceIdentity(dir, "")
			if err != nil {
				t.Errorf("LoadOrCreateDeviceIdentity error: %v", err)
				return
			}
			ids <- ident.DeviceID
		}()
	}
	wg.Wait()
	close(ids)

	var first string
	for id := range ids {
		if !strings.HasPrefix(id, "dev_") {
			t.Fatalf("unexpected device id: %s", id)
		}
		if first == "" {
			first = id
		} else if id != first {
			t.Fatalf("concurrent callers got different device ids: %s vs %s", first, id)
		}
	}

	// Ensure no orphan temp files remain
	entries, err := os.ReadDir(dir)
	if err != nil {
		t.Fatal(err)
	}
	for _, e := range entries {
		if strings.Contains(e.Name(), ".tmp") {
			t.Fatalf("unexpected leftover temp file: %s", e.Name())
		}
	}
}

func TestJSONFileTaskStoreRoundTrip(t *testing.T) {
	dir := t.TempDir()
	st, err := NewJSONFileTaskStore(dir)
	if err != nil {
		t.Fatal(err)
	}
	loaded, err := st.LoadAll()
	if err != nil || len(loaded) != 0 {
		t.Fatalf("expected empty initial store, got %v err=%v", loaded, err)
	}

	code := 0
	records := []TaskRecord{
		{
			ID:          "tsk_1",
			WorkspaceID: "default",
			Executable:  "go",
			Args:        []string{"test"},
			Status:      "SUCCEEDED",
			ExitCode:    &code,
			CreatedAt:   time.Now().UTC(),
		},
	}
	if err := st.SaveAll(records); err != nil {
		t.Fatal(err)
	}
	got, err := st.LoadAll()
	if err != nil {
		t.Fatal(err)
	}
	if len(got) != 1 || got[0].ID != "tsk_1" {
		t.Fatalf("unexpected loaded records: %+v", got)
	}

	// SecurityMode persistence check
	mode := SecurityMode{FullPermissions: true, AllowAllDirs: false, UpdatedAt: time.Now().UTC()}
	if err := SaveSecurityMode(dir, mode); err != nil {
		t.Fatal(err)
	}
	loadedMode, err := LoadSecurityMode(dir, false, false)
	if err != nil || !loadedMode.FullPermissions {
		t.Fatalf("unexpected security mode: %+v err=%v", loadedMode, err)
	}
	if _, err := os.Stat(filepath.Join(dir, "tasks.json")); err != nil {
		t.Fatalf("expected tasks.json to exist: %v", err)
	}
}
