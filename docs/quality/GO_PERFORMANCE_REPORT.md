# NodeBridge Go 性能专项深度分析报告

## 1. CPU & 内存 Profile 热点定位
优化前通过 `go tool pprof` 采集 CPU 与内存分配 Profile：
- **终端流式输出 (`BenchmarkCappedBufferWriteLines`)**：`regexp.(*Regexp).replaceAll` 占 **41.51% 累计 CPU**，`runtime.mallocgcSmallNoScanSC7` 占 **25.16% 累计 CPU**。根因是每行输出触发 2 次私钥正则 + 7 次高置信度令牌 `ReplaceAllString`（Go 的 `ReplaceAllString` 即使零匹配也会分配拷贝整行字符串），单次 1000 行写入竟产生 22,041 次堆分配（1.67 MB）。
- **大日志脱敏 (`BenchmarkRedactPrivateSecretsLargeClean`)**：`pprof -alloc_space` 显示 **93.02%** 分配来自 `regexp.(*Regexp).ReplaceAllString`，**6.96%** 来自 `strings.ToUpper(out)`。对 64KB 干净日志造成 **15x 内存放大**（983 KB/op）。
- **OAuth 高基数限流 (`BenchmarkIPRateLimiterHighCardinality`)**：活跃 IP > 256 后每次 `allow()` 全量遍历 Map，单次调用耗时高达 **83.8µs**，在公网突发流量下造成全局锁竞争。

## 2. 实施的优化方案与验收结果
1. **审计脱敏零分配快路径 (`internal/core/audit/audit.go`)**：
   - 新增零分配 `containsFoldASCII` 替换 `strings.ToUpper` 全文拷贝；
   - 将 7 条令牌正则合并为单条 `combinedHighConfidenceTokenPattern`，并增加前缀快速预检 `hasHighConfidenceTokenPrefix` 与 `MatchString` 守卫；
   - 结果：单行流式脱敏提速 **10.1x**（980ns → 97ns），大日志脱敏提速 **3.65x**（347µs → 95µs），干净输入实现 **0 B/op, 0 allocs/op**。
2. **终端流式缓冲区优化 (`internal/core/task/manager.go`)**：
   - 消除 `b.pending` 前端切片泄漏，改为 `consumed` 游标 + 原地压缩复用；
   - 在 `rePEMBegin`/`rePuTTYBegin` 前增加零分配子串预检；
   - 结果：1000 行流式写入提速 **5.22x**（1.07ms → 0.20ms），堆分配减少 **95.4%**（22,041 → 1,021 allocs/op）。
3. **命令安全策略正则合并 (`internal/core/policy/policy.go`)**：
   - 将 5 条危险模式合并为 `combinedDangerousPattern`，13 条敏感凭证模式合并为 `combinedSecretAccessPattern`；
   - 结果：L0/L1/Shell 命令评估统一提速 **1.93x–2.21x**。
4. **OAuth 限流器节流清理 (`internal/core/oauth/http.go`)**：
   - 引入 `lastCleanup`（窗口期 1/2 节流）+ 4096 桶硬上限；
   - 结果：高基数并发场景提速 **24.2x**（83.8µs → 3.47µs）。
