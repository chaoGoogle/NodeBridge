# NodeBridge 后续演进建议

1. **审计日志持久化批处理/保持文件句柄**：当前 `audit.Logger.Record` 每次写入仍执行 `OpenFile`+`Close`，高并发下可改为持久文件句柄 + `bufio.Writer` 定时刷盘，进一步将 `BenchmarkLoggerRecord` 从 ~8.6µs 降至 <1µs。
2. **补齐剩余低覆盖率包测试**：优先为 `internal/mcpserver`（0%）、`internal/admin`（21.2%）及 `internal/mcpserver/tools`（3.0%）补充 HTTP 网关与工具处理器单元测试。
3. **引入 CI 静态检查门禁**：在 GitHub Actions 中集成 `gofmt`、`go vet`、`go test -race ./...`、`govulncheck` 与 `golangci-lint`。
4. **OAuth 持久化异步化/防抖**：高频令牌刷新场景下可将 `saveStateLocked()` 移出高频临界区或采用 WAL 追加写入。
