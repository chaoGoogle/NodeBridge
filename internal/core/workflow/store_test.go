package workflow

import (
	"testing"
)

func TestPlanAndMemoryPersistence(t *testing.T) {
	dir := t.TempDir()
	events := 0
	st, err := NewStore(dir, func(eventType string, _ any) {
		events++
	})
	if err != nil {
		t.Fatal(err)
	}

	p, err := st.SetPlan("Fix auth bug", "default", "Gemini Web", []PlanStep{
		{Title: "Read auth handler", Status: StepDone},
		{Title: "Patch token check", Status: StepInProgress, Note: "editing oauth/http.go"},
		{Title: "Run unit tests", Status: StepPending},
	})
	if err != nil {
		t.Fatal(err)
	}
	if p.DoneCount != 1 || p.TotalCount != 3 || p.Percent != 33 {
		t.Fatalf("unexpected plan progress: %+v", p)
	}

	if _, err := st.SaveMemory("default", "build_cmd", "build", "go build -o nodebridge.exe ./cmd/nodebridge"); err != nil {
		t.Fatal(err)
	}

	// Reload from disk
	st2, err := NewStore(dir, nil)
	if err != nil {
		t.Fatal(err)
	}
	gotPlan := st2.GetPlan()
	if gotPlan == nil || gotPlan.Goal != "Fix auth bug" || len(gotPlan.Steps) != 3 {
		t.Fatalf("plan not persisted: %+v", gotPlan)
	}
	mems := st2.ListMemories("default")
	if len(mems) != 1 || mems[0].Key != "build_cmd" {
		t.Fatalf("memories not persisted: %+v", mems)
	}
	if !st2.DeleteMemory("default", "build_cmd") || len(st2.ListMemories("default")) != 0 {
		t.Fatal("failed to delete memory")
	}
	if events < 2 {
		t.Fatalf("expected SSE callbacks, got %d", events)
	}
}
