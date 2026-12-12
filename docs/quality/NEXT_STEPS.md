# NodeBridge 后续演进建议

## 已在 PR #6 第二轮追加完成
- [x] **依赖高危漏洞修复**：升级 `github.com/modelcontextprotocol/go-sdk` 至 `v1.4.1`（同步升级 `github.com/segmentio/encoding` 至 `v0.5.4`），消除 Dependabot 告警 #1 与 #2。
- [x] **审计日志持久文件句柄优化**：`audit.Logger` 改为按需保持持久 `*os.File` 句柄并在内存中维护文件大小，新增 `Close()` 优雅关闭与轮转前自动关闭，`BenchmarkLoggerRecord` 从基线 `10,033 ns/op`（57 allocs）降至 `4,592 ns/op`（4 allocs，-54.2% / -93.0% 分配）。
- [x] **补齐 `internal/mcpserver` 单元测试**：覆盖率从 `0.0%` 提升至 `60.7%`，覆盖 Host 白名单、Origin/CORS 校验、Bearer 鉴权与远程熔断总闸。
- [x] **CI 静态与漏洞检查门禁**：`.github/workflows/ci.yml` 切换为 `go-version-file: go.mod`，并新增 `gofmt`、`go vet` 与 `govulncheck` 独立门禁任务。

## 后续可选演进方向
1. **继续提升低覆盖率包测试**：为 `internal/admin`（21.2%）及 `internal/mcpserver/tools`（3.0%）补充 HTTP API 与工具处理器单元测试。
2. **OAuth 持久化防抖/异步化**：高频令牌刷新场景下可将 `saveStateLocked()` 移出临界区或采用 WAL 追加写入。
3. **集成 `golangci-lint`**：在仓库根目录补充 `.golangci.yml` 并接入 GitHub Actions。
