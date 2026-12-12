# NodeBridge 工程改进记录

## 核心变更文件清单
- `internal/core/audit/audit.go`：零分配脱敏快路径、合并正则、UTF-8 安全截断、无泄漏环形缓存
- `internal/core/policy/policy.go`：合并危险命令与敏感凭证正则（2x 加速）
- `internal/core/task/manager.go`：`cappedBuffer.pending` 压缩复用、子串预检、终态任务上限淘汰
- `internal/core/approval/broker.go`：历史切片无泄漏拷贝、急停默认文案补齐
- `internal/core/oauth/http.go`：释放锁后写 HTTP 响应、`MaxBytesReader` 防护、`ipRateLimiter` 节流清理（24.2x 加速）
- `internal/core/store/store.go`：`CreateTemp` + `Sync` 原子写与设备身份并发锁保护
- `internal/admin/server.go`：拒绝空 `adminToken`、补齐 `MaxBytesReader`
- `internal/mcpserver/tools/plugin_db.go`：URL 编码防 SQLite URI 注入、`PRAGMA query_only=ON`、2MB 有界缓冲、反序列化后脱敏
- `internal/mcpserver/tools/plugin_net.go`：`DialContext` 支持取消、拨号期回环 IP 校验、UTF-8 截断
- `internal/mcpserver/tools/plugin_docker.go`：2MB 有界缓冲、UTF-8 截断
- `internal/platform/filesystem/path.go`：引用计数路径锁自动回收
- `internal/transport/relay/relay.go`：`sync.Once` 防止重复关闭 panic、替换 `time.After`
- `cmd/nodebridge/main.go`：配置 `IdleTimeout`、限制 `callAdminAPI` 响应读取大小
- 新增测试与基准：`audit_bench_test.go`、`audit_regression_test.go`、`policy_bench_test.go`、`manager_bench_test.go`、`oauth_bench_test.go`、`session_test.go`、`store_test.go`、`security_audit_test.go`、`auth_hardening_test.go`
