package audit

import (
	"strings"
	"testing"
)

func BenchmarkRedactClean(b *testing.B) {
	input := `{"workspace_id":"default","path":"internal/core/audit/audit.go","start_line":1,"end_line":100}`
	b.ReportAllocs()
	b.ResetTimer()
	for i := 0; i < b.N; i++ {
		_ = Redact(input)
	}
}

func BenchmarkRedactWithSecrets(b *testing.B) {
	input := `Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.abcdef1234567890 api_key=sk-1234567890abcdefghijklmno`
	b.ReportAllocs()
	b.ResetTimer()
	for i := 0; i < b.N; i++ {
		_ = Redact(input)
	}
}

func BenchmarkRedactPrivateSecretsLargeClean(b *testing.B) {
	input := strings.Repeat("2026-12-12T10:00:00Z INFO handling request path=/api/v1/items latency=12ms status=200\n", 700)
	b.ReportAllocs()
	b.ResetTimer()
	for i := 0; i < b.N; i++ {
		_ = RedactPrivateSecrets(input)
	}
}

func BenchmarkRedactHighConfidenceTokensLine(b *testing.B) {
	line := "2026-12-12T10:00:00Z INFO compiling package nodebridge/internal/platform/filesystem/search.go\n"
	b.ReportAllocs()
	b.ResetTimer()
	for i := 0; i < b.N; i++ {
		_ = RedactHighConfidenceTokens(line)
	}
}

func BenchmarkLoggerRecord(b *testing.B) {
	logger, err := NewLogger(b.TempDir(), 50, 3)
	if err != nil {
		b.Fatal(err)
	}
	b.Cleanup(func() { _ = logger.Close() })
	ev := Event{
		SessionID:   "sess_bench",
		Tool:        "workspace.read",
		WorkspaceID: "default",
		RiskLevel:   "L0",
		ArgsSummary: `{"path":"README.md"}`,
		Decision:    "AUTO_ALLOW",
		Status:      "SUCCEEDED",
		DurationMs:  3,
	}
	b.ReportAllocs()
	b.ResetTimer()
	for i := 0; i < b.N; i++ {
		if err := logger.Record(ev); err != nil {
			b.Fatal(err)
		}
	}
}
