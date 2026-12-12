# NodeBridge 缺陷与安全问题追踪表

| ID | 优先级 | 类别 | 位置 | 问题描述 | 根因 | 状态 |
|---|---|---|---|---|---|---|
| NB-001 | P0 | 安全/注入 | `internal/mcpserver/tools/plugin_db.go:115` | SQLite URI 注入可绕过只读模式 | `db_path` 未 URL 编码直接拼接 `"file:" + db_path + "?mode=ro"`，含 `?mode=rw#` 的文件名可将 `?mode=ro` 变为 fragment | 已修复并回归测试 |
| NB-002 | P0 | 安全/只读绕过 | `internal/mcpserver/tools/plugin_db.go:42` | `db.query` 允许执行带 `=` 的写型 `PRAGMA` 且未设置 `PRAGMA query_only = ON` | SQL 预检放行所有 `PRAGMA` 语句且连接未显式开启 `query_only` | 已修复并回归测试 |
| NB-003 | P0 | 安全/SSRF | `internal/mcpserver/tools/plugin_net.go:144` | `net.http_probe` 仅按 URL Hostname 校验，未在拨号阶段校验解析 IP | 存在 DNS Rebinding 或 `/etc/hosts` 劫持风险 | 已修复（自定义 `DialContext` 强制 `ip.IsLoopback()`） |
| NB-004 | P1 | 安全/认证 | `internal/admin/server.go:171` | `s.adminToken` 为空时 `ConstantTimeCompare("", "") == 1` 可绕过鉴权 | 缺少显式 `s.adminToken == ""` 拒绝判断 | 已修复并回归测试 |
| NB-005 | P1 | 安全/DoS | `internal/admin/server.go`, `internal/core/oauth/http.go` | 多处 POST 端点及 `r.ParseForm()` 缺少 `http.MaxBytesReader` 限制 | 恶意超大请求体可耗尽进程内存 | 已修复（统一限制 32KB/64KB） |
| NB-006 | P1 | 并发/性能 | `internal/core/oauth/http.go:438,497` | `handleAuthCodeGrant`/`handleRefreshTokenGrant` 持有全局 `s.mu` 执行网络 `writeJSON` | 慢客户端阻塞网络写入时会锁死全部 OAuth 认证请求 | 已修复（锁内完成状态更新，锁外写响应） |
| NB-007 | P1 | 性能/DoS | `internal/core/oauth/http.go:863` | `ipRateLimiter` 在活跃 IP > 256 后每次请求执行 $O(N)$ 全量 Map 扫描 | 缺少清理节流间隔与硬上限，320 IP 下单次耗时 83.8µs | 已修复（优化至 3.47µs，24.2x 加速） |
| NB-008 | P1 | 内存泄漏 | `internal/core/task/manager.go:138,521` | `cappedBuffer.pending` 前端切片泄漏底层数组；`Manager.tasks` 永不淘汰历史终态任务 | 每个任务最高保留 2MB 输出缓冲且永不回收 | 已修复（压缩 `pending` + 上限 200 终态任务淘汰） |
| NB-009 | P1 | 正确性/安全 | `internal/mcpserver/tools/plugin_db.go:143` | 对原始 JSON 整体执行 `RedactPrivateSecrets` | 未闭合私钥块正则会吞噬后续 JSON 导致 `json.Unmarshal` 失败 | 已修复（反序列化后逐单元格脱敏） |
| NB-010 | P1 | 资源/OOM | `internal/mcpserver/tools/plugin_db.go`, `plugin_docker.go` | 子进程 stdout/stderr 使用无上限 `bytes.Buffer` | 大查询或长日志可引发进程 OOM | 已修复（2MB `limitedBuffer` 上限） |
| NB-011 | P1 | 数据一致性 | `internal/core/store/store.go:64,155` | `LoadOrCreateDeviceIdentity` 无锁并发写固定 `.tmp` 文件且未 `Sync()` | 并发启动或断电可能导致文件竞争或损坏 | 已修复（互斥锁 + `os.CreateTemp` + `Sync` + 清理） |
| NB-012 | P1 | 并发/取消 | `internal/mcpserver/tools/plugin_net.go:82` | `net.port_check` 使用 `net.DialTimeout` 忽略 `ctx.Done()` | 20 端口超时最坏阻塞 100s 无法取消 | 已修复（`DialContext` + `ctx.Err()` 检查） |
| NB-013 | P2 | 内存泄漏 | `internal/platform/filesystem/path.go:251` | `Manager.locks` 路径锁条目永不清理 | 长期运行编辑大量文件导致 Map 无限增长 | 已修复（引用计数 `pathLock` 自动回收） |
| NB-014 | P2 | 内存泄漏 | `internal/core/audit/audit.go:217`, `approval/broker.go:999` | 环形历史切片采用 `s = s[len(s)-N:]` 导致底层数组持续偏移泄漏 | Go 切片前端裁剪不释放前缀引用 | 已修复（`copy` 前移覆盖） |
| NB-015 | P2 | 稳定性/Panic | `internal/transport/relay/relay.go:101` | `DisabledConnector.Subscribe()` 返回的取消函数重复调用会 `close of closed channel` panic | 缺少 `sync.Once` 保护 | 已修复 |
| NB-016 | P2 | 正确性/编码 | `internal/core/audit/audit.go:173`, `plugin_docker.go:123`, `plugin_net.go:162` | 按字节切片截断字符串会切碎多字节 UTF-8 中文字符 | 未使用 `utf8.RuneStart` 对齐边界 | 已修复并回归测试 |
| NB-017 | P2 | 资源/网络 | `cmd/nodebridge/main.go:611,1268`, `relay.go:337` | HTTP Server 缺少 `IdleTimeout`；`callAdminAPI` 未限制响应体大小且忽略读取错误；`Disconnect` 使用 `time.After` | 生产环境连接与定时器资源管理不够严谨 | 已修复 |
| NB-018 | P3 | 规范/风格 | 9 个 Go 源文件 | 未通过 `gofmt` 格式化 | 代码格式不一致 | 已修复（全仓 `gofmt -w .` 通过） |
