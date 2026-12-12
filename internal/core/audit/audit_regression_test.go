package audit

import (
	"fmt"
	"strings"
	"testing"
	"unicode/utf8"
)

func TestRedactSummaryUTF8SafeTruncation(t *testing.T) {
	input := map[string]string{"msg": strings.Repeat("中文测试", 20)}
	out := RedactSummary(input, 25)
	if !utf8.ValidString(out) {
		t.Fatalf("RedactSummary produced invalid UTF-8: %q", out)
	}
	if !strings.HasSuffix(out, "...(truncated)") {
		t.Fatalf("expected truncated suffix, got %q", out)
	}
}

func TestLoggerRecentRingIntegrity(t *testing.T) {
	logger, err := NewLogger(t.TempDir(), 10, 2)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = logger.Close() })
	for i := 0; i < 250; i++ {
		if err := logger.Record(Event{Tool: fmt.Sprintf("tool.%d", i), Decision: "ALLOW", Status: "SUCCEEDED"}); err != nil {
			t.Fatal(err)
		}
	}
	recent := logger.Recent(200)
	if len(recent) != 200 {
		t.Fatalf("expected 200 recent events, got %d", len(recent))
	}
	if recent[0].Tool != "tool.249" || recent[199].Tool != "tool.50" {
		t.Fatalf("unexpected ring boundaries: first=%s last=%s", recent[0].Tool, recent[199].Tool)
	}
}
