# NodeBridge 性能基线与优化对比（实测数据）

- **测试环境**：`linux/amd64`, `Intel(R) Xeon(R) 6985P-C`, `go1.27.4`, `GOMAXPROCS=2`
- **测试命令**：`go test -run=^$ -bench=. -benchmem -count=3 ./internal/core/audit ./internal/core/policy ./internal/core/task ./internal/core/oauth`

## 优化前后核心指标对比（取 3 次运行中位数）

| Benchmark | 优化前 (ns/op) | 优化后 (ns/op) | 延迟变化 | 优化前 (B/op / allocs) | 优化后 (B/op / allocs) | 内存/分配变化 |
|---|---:|---:|---:|---:|---:|---:|
| `BenchmarkRedactClean` | 11,580 | 8,193 | **-29.2% (1.41x)** | 2,501 B / 36 | **0 B / 0** | **-100.0%** |
| `BenchmarkRedactWithSecrets` | 5,110 | 5,287 | +3.5% | 1,955 B / 43 | **513 B / 13** | **-73.8% B / -69.8% allocs** |
| `BenchmarkRedactPrivateSecretsLargeClean` | 347,780 | 95,295 | **-72.6% (3.65x)** | 983,802 B / 23 | **0 B / 0** | **-100.0%** |
| `BenchmarkRedactHighConfidenceTokensLine` | 980.5 | **97.04** | **-90.1% (10.1x)** | 1,459 B / 21 | **0 B / 0** | **-100.0%** |
| `BenchmarkLoggerRecord` | 10,033 | 8,612 | **-14.2% (1.17x)** | 2,523 B / 57 | **1,172 B / 9** | **-53.5% B / -84.2% allocs** |
| `BenchmarkEvaluateCommandL0` | 11,116 | **5,420** | **-51.2% (2.05x)** | 120 B / 4 | 120 B / 4 | 0% |
| `BenchmarkEvaluateCommandL1MultiArgs` | 25,539 | **13,257** | **-48.1% (1.93x)** | 272 B / 5 | 272 B / 5 | 0% |
| `BenchmarkEvaluateCommandShell` | 38,801 | **17,590** | **-54.7% (2.21x)** | 425 B / 11 | 424 B / 11 | 0% |
| `BenchmarkCappedBufferWriteLines` | 1,069,385 | **204,929** | **-80.8% (5.22x)** | 1,672,293 B / 22,041 | **369,728 B / 1,021** | **-77.9% B / -95.4% allocs** |
| `BenchmarkIPRateLimiterHighCardinality` | 83,808 | **3,468** | **-95.9% (24.2x)** | 89 B / 0 | **18 B / 0** | **-79.8% B** |
