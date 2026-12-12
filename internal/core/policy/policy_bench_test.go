package policy

import (
	"testing"

	"nodebridge/internal/config"
)

func mustBenchSecConfig(b *testing.B) config.SecurityConfig {
	b.Helper()
	cfg, err := config.DefaultConfig(b.TempDir())
	if err != nil {
		b.Fatal(err)
	}
	return cfg.Security
}

func BenchmarkEvaluateCommandL0(b *testing.B) {
	eng := NewEngine(mustBenchSecConfig(b))
	args := []string{"status", "--short", "--branch"}
	b.ReportAllocs()
	b.ResetTimer()
	for i := 0; i < b.N; i++ {
		_ = eng.EvaluateCommand("git", args, false)
	}
}

func BenchmarkEvaluateCommandL1MultiArgs(b *testing.B) {
	eng := NewEngine(mustBenchSecConfig(b))
	args := []string{"test", "-v", "-race", "-count=1", "-run", "TestPolicy", "./internal/core/policy/..."}
	b.ReportAllocs()
	b.ResetTimer()
	for i := 0; i < b.N; i++ {
		_ = eng.EvaluateCommand("go", args, false)
	}
}

func BenchmarkEvaluateCommandShell(b *testing.B) {
	sec := mustBenchSecConfig(b)
	sec.CommandPolicy.AllowExplicitShell = true
	eng := NewEngine(sec)
	args := []string{"go vet ./... && go test ./internal/core/policy && echo done"}
	b.ReportAllocs()
	b.ResetTimer()
	for i := 0; i < b.N; i++ {
		_ = eng.EvaluateCommand("sh", args, true)
	}
}
