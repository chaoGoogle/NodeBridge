# NodeBridge Go 项目 100 轮深度规范审查与性能优化计划

## 项目基线
- **模块名**：`nodebridge`
- **Go 声明版本 / 工具链**：`go 1.24.1`（运行环境 `go1.27.4 linux/amd64`）
- **代码规模**：约 28,207 行 Go 代码，20 个包，3 个直接依赖（`github.com/modelcontextprotocol/go-sdk v1.4.0`、`golang.org/x/sys v0.40.0`、`gopkg.in/yaml.v3 v3.0.1`），零 CGo。
- **跨平台目标**：`linux/amd64`、`windows/amd64`、`darwin/arm64`。

## 10 阶段 100 轮执行安排
1. **第 1—10 轮**：项目结构、Go 版本、依赖、跨平台构建、基线测试与覆盖率扫描。
2. **第 11—20 轮**：`gofmt`/`go vet` 规范审查、错误处理、UTF-8 截断与类型安全。
3. **第 21—30 轮**：并发模型、goroutine/channel 生命周期、锁顺序、持锁网络 I/O 与竞态检测。
4. **第 31—40 轮**：内存分配、切片底层数组泄漏、Map 无界增长、零分配快路径优化。
5. **第 41—50 轮**：CPU Profile / Memory Profile 热点分析与正则引擎合并优化。
6. **第 51—60 轮**：持久化原子落盘（`store`）、SQLite 只读查询插件安全与边界防护。
7. **第 61—70 轮**：HTTP Server/Client 配置、OAuth 2.1 速率限制与 Admin API 请求体限制。
8. **第 71—80 轮**：安全性深度审计（SQLite URI 注入、DNS Rebinding/SSRF、空令牌绕过、OOM 防护）。
9. **第 81—90 轮**：核心业务性能验证、0% 覆盖率核心包单元测试补齐与回归测试建设。
10. **第 91—100 轮**：全量 `-race` 回归测试、跨平台构建复验、性能对比汇总与最终验收。
