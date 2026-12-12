package tools

import (
	"context"
	"errors"
	"fmt"
	"os/exec"
	"runtime"
	"strings"
	"time"

	"github.com/modelcontextprotocol/go-sdk/mcp"

	"nodebridge/internal/core/approval"
	"nodebridge/internal/core/policy"
	"nodebridge/internal/core/session"
	"nodebridge/internal/core/task"
	"nodebridge/internal/plugin"
)

type funcPlugin struct {
	id          string
	name        string
	version     string
	description string
	essential   bool
	tools       []string
	healthFn    func(ctx context.Context) error
	registerFn  func(srv *mcp.Server, guard plugin.GuardFunc) error
}

func (f *funcPlugin) ID() string          { return f.id }
func (f *funcPlugin) Name() string        { return f.name }
func (f *funcPlugin) Version() string     { return f.version }
func (f *funcPlugin) Description() string { return f.description }
func (f *funcPlugin) Essential() bool     { return f.essential }
func (f *funcPlugin) Tools() []string     { return f.tools }
func (f *funcPlugin) HealthCheck(ctx context.Context) error {
	if f.healthFn == nil {
		return nil
	}
	return f.healthFn(ctx)
}
func (f *funcPlugin) Register(srv *mcp.Server, guard plugin.GuardFunc) error {
	if f.registerFn == nil {
		return nil
	}
	return f.registerFn(srv, guard)
}

type PluginsListInput struct{}

type PluginsListOutput struct {
	Source  string        `json:"source"`
	Plugins []plugin.Info `json:"plugins"`
}

// buildBuiltinPlugins 将全部内置能力按“一切皆插件”封装为独立、可自检、可故障隔离的插件单元。
func buildBuiltinPlugins(d Deps, mgr *plugin.Manager) []plugin.Plugin {
	return []plugin.Plugin{
		&funcPlugin{
			id:          "core.system",
			name:        "系统自发现与插件总线",
			version:     "1.0.0",
			description: "提供宿主机能力探测（system.info）与插件健康状态查询（plugins.list）",
			essential:   true,
			tools:       []string{"system.info", "plugins.list"},
			registerFn: func(srv *mcp.Server, _ plugin.GuardFunc) error {
				registerSystemTools(srv, d)
				registerPluginDiscoveryTool(srv, d, mgr)
				return nil
			},
		},
		&funcPlugin{
			id:          "core.workspace",
			name:        "文件系统与代码大纲插件",
			version:     "1.0.0",
			description: "受工作区边界与密钥红线保护的文件列表、搜索、大纲、补丁、写入、移动与删除",
			essential:   false,
			tools: []string{
				"workspace.list", "workspace.glob", "workspace.read", "workspace.search", "workspace.outline",
				"workspace.patch", "workspace.write", "workspace.mkdir", "workspace.move", "workspace.delete",
			},
			healthFn: func(context.Context) error {
				if d.FS == nil {
					return errors.New("文件系统管理器未初始化")
				}
				if len(d.FS.Workspaces()) == 0 {
					return errors.New("未配置任何授权工作区")
				}
				return nil
			},
			registerFn: func(srv *mcp.Server, _ plugin.GuardFunc) error {
				registerWorkspaceTools(srv, d)
				return nil
			},
		},
		&funcPlugin{
			id:          "core.git",
			name:        "Git 仓库插件",
			version:     "1.0.0",
			description: "受控 Git 状态、差异、提交历史、详情查看与安全补丁应用（缺失 Git 时自动降级隔离）",
			essential:   false,
			tools:       []string{"git.status", "git.diff", "git.log", "git.show", "git.apply_patch"},
			healthFn: func(context.Context) error {
				if d.Git == nil {
					return errors.New("宿主机未安装 Git CLI，已降级隔离")
				}
				return nil
			},
			registerFn: func(srv *mcp.Server, _ plugin.GuardFunc) error {
				registerGitTools(srv, d)
				return nil
			},
		},
		&funcPlugin{
			id:          "core.terminal",
			name:        "异步终端执行插件",
			version:     "1.0.0",
			description: "带分层命令策略、实时私钥脱敏、短等待与进程树强杀的终端任务引擎",
			essential:   false,
			tools:       []string{"terminal.start", "terminal.poll", "terminal.cancel"},
			healthFn: func(context.Context) error {
				if d.Tasks == nil {
					return errors.New("任务管理器未初始化")
				}
				return nil
			},
			registerFn: func(srv *mcp.Server, _ plugin.GuardFunc) error {
				registerTerminalTools(srv, d)
				return nil
			},
		},
		&funcPlugin{
			id:          "core.approval",
			name:        "远程审批续接插件",
			version:     "1.0.0",
			description: "按客户端隔离查询挂起审批单状态与后台异步执行结果",
			essential:   true,
			tools:       []string{"approval.status"},
			healthFn: func(context.Context) error {
				if d.Broker == nil {
					return errors.New("审批协调器未初始化")
				}
				return nil
			},
			registerFn: func(srv *mcp.Server, _ plugin.GuardFunc) error {
				registerApprovalTools(srv, d)
				return nil
			},
		},
		&funcPlugin{
			id:          "core.workflow",
			name:        "结构化工程流插件（Plan / Memory / Checks）",
			version:     "1.0.0",
			description: "提供多步执行计划进度条、跨对话项目记忆与并发质检流水线",
			essential:   false,
			tools:       []string{"plan.set", "plan.get", "memory.get", "memory.save", "checks.run"},
			healthFn: func(context.Context) error {
				if d.Workflow == nil {
					return errors.New("工作流计划/记忆存储未初始化，plan/memory 降级不可用")
				}
				return nil
			},
			registerFn: func(srv *mcp.Server, _ plugin.GuardFunc) error {
				registerWorkflowTools(srv, d)
				return nil
			},
		},
		&funcPlugin{
			id:          "core.skills",
			name:        "自进化技能库插件（Hermes Skills / SKILL.md）",
			version:     "1.0.0",
			description: "沉淀与复用标准操作步骤（data/skills/*/SKILL.md），实现跨对话程序性记忆复用",
			essential:   false,
			tools:       []string{"skills.list", "skills.get", "skills.save"},
			healthFn: func(context.Context) error {
				if d.Workflow == nil {
					return errors.New("技能库存储未初始化，skills.* 降级不可用")
				}
				return nil
			},
			registerFn: func(srv *mcp.Server, _ plugin.GuardFunc) error {
				registerSkillsTools(srv, d)
				return nil
			},
		},
		&funcPlugin{
			id:          "ext.net",
			name:        "本机服务与端口探活插件",
			version:     "1.0.0",
			description: "检测本机回环 TCP 端口并向 localhost/127.0.0.1 发起防 SSRF 的 HTTP 联调探测",
			essential:   false,
			tools:       []string{"net.port_check", "net.http_probe"},
			registerFn: func(srv *mcp.Server, _ plugin.GuardFunc) error {
				registerNetTools(srv, d)
				return nil
			},
		},
		&funcPlugin{
			id:          "ext.github",
			name:        "GitHub 开发协作插件（gh CLI）",
			version:     "1.0.0",
			description: "查询工作区关联仓库的 Issue / Pull Request 列表及受控发表评论（缺失 gh 时自动降级）",
			essential:   false,
			tools:       []string{"github.issues", "github.prs", "github.issue_comment"},
			healthFn: func(context.Context) error {
				if _, err := exec.LookPath("gh"); err != nil {
					return errors.New("宿主机未安装 GitHub CLI (gh)，已自动降级隔离")
				}
				return nil
			},
			registerFn: func(srv *mcp.Server, _ plugin.GuardFunc) error {
				registerGitHubTools(srv, d)
				return nil
			},
		},
		&funcPlugin{
			id:          "ext.docker",
			name:        "Docker 容器运维插件",
			version:     "1.0.0",
			description: "查看本机容器列表并拉取自动脱敏后的容器末尾日志（未安装 Docker 时自动降级）",
			essential:   false,
			tools:       []string{"docker.ps", "docker.logs"},
			healthFn: func(context.Context) error {
				if _, err := exec.LookPath("docker"); err != nil {
					return errors.New("宿主机未安装 Docker CLI，已自动降级隔离")
				}
				return nil
			},
			registerFn: func(srv *mcp.Server, _ plugin.GuardFunc) error {
				registerDockerTools(srv, d)
				return nil
			},
		},
		&funcPlugin{
			id:          "ext.desktop",
			name:        "桌面辅助插件（剪贴板 / 通知 / 截屏）",
			version:     "1.0.0",
			description: "提供脱敏剪贴板读写、桌面气泡通知与受控主屏截屏能力",
			essential:   false,
			tools:       []string{"desktop.clipboard_read", "desktop.clipboard_write", "desktop.notify", "desktop.screenshot"},
			healthFn: func(context.Context) error {
				if runtime.GOOS != "windows" && runtime.GOOS != "darwin" {
					if _, err := exec.LookPath("xclip"); err != nil {
						return errors.New("Linux 环境未检测到 xclip，桌面剪贴板能力降级")
					}
				}
				return nil
			},
			registerFn: func(srv *mcp.Server, _ plugin.GuardFunc) error {
				registerDesktopTools(srv, d)
				return nil
			},
		},
		&funcPlugin{
			id:          "ext.database",
			name:        "本地只读数据库查询插件（SQLite）",
			version:     "1.0.0",
			description: "对工作区内 SQLite 数据库执行严格只读 SQL 查询（免装 sqlite3.exe，强制拦截写操作）",
			essential:   false,
			tools:       []string{"db.query"},
			healthFn: func(context.Context) error {
				if _, err := exec.LookPath("python"); err != nil {
					if _, err2 := exec.LookPath("python3"); err2 != nil {
						return errors.New("宿主机未检测到 python/python3，SQLite 只读查询已自动降级隔离")
					}
				}
				return nil
			},
			registerFn: func(srv *mcp.Server, _ plugin.GuardFunc) error {
				registerDatabaseTools(srv, d)
				return nil
			},
		},
		&funcPlugin{
			id:          "ext.context",
			name:        "智能上下文与代码地图插件（RepoMap / SmartRead / Deps）",
			version:     "1.0.0",
			description: "遵循高信噪比单次复合调用理念：提供代码库全景地图、按符号精准读取与免 Shell 依赖解析（带智能缓存）",
			essential:   false,
			tools:       []string{"workspace.repo_map", "workspace.smart_read", "project.deps"},
			healthFn: func(context.Context) error {
				if d.FS == nil {
					return errors.New("文件系统管理器未初始化")
				}
				return nil
			},
			registerFn: func(srv *mcp.Server, _ plugin.GuardFunc) error {
				registerContextTools(srv, d)
				return nil
			},
		},
		&funcPlugin{
			id:          "ext.cache",
			name:        "智能缓存观测与控制插件",
			version:     "1.0.0",
			description: "提供 MCP 工具读取缓存命中率观测、按工作区自动失效与手动清空控制",
			essential:   false,
			tools:       []string{"cache.stats"},
			healthFn: func(context.Context) error {
				if d.Cache == nil {
					return errors.New("缓存实例未启用")
				}
				return nil
			},
			registerFn: func(srv *mcp.Server, _ plugin.GuardFunc) error {
				registerCacheTools(srv, d)
				return nil
			},
		},
	}
}

func registerPluginDiscoveryTool(srv *mcp.Server, d Deps, mgr *plugin.Manager) {
	mcp.AddTool(srv, &mcp.Tool{
		Name:        "plugins.list",
		Description: "列出 NodeBridge 所有已加载的内置与外部功能插件及其健康状态（healthy / degraded / disabled / failed）、工具清单与故障隔离统计。",
	}, func(ctx context.Context, _ *mcp.CallToolRequest, in PluginsListInput) (*mcp.CallToolResult, *PluginsListOutput, error) {
		start := time.Now()
		ev := d.Policy.EvaluateTool("plugins.list")
		var list []plugin.Info
		if mgr != nil {
			list = mgr.List()
		}
		if list == nil {
			list = []plugin.Info{}
		}
		recordAudit(ctx, d.Audit, "plugins.list", "", string(ev.RiskLevel), in, "AUTO_ALLOW", "", start, nil)
		return nil, &PluginsListOutput{
			Source:  "plugin_manager",
			Plugins: list,
		}, nil
	})
}

type ExternalPluginToolInput struct {
	WorkspaceID string   `json:"workspace_id,omitempty" jsonschema:"目标工作区 ID"`
	Cwd         string   `json:"cwd,omitempty" jsonschema:"相对工作区的子目录（可选）"`
	ExtraArgs   []string `json:"extra_args,omitempty" jsonschema:"追加传递给插件命令的额外参数数组（可选）"`
}

// registerExternalManifestTools 将 data/plugins/*.json 中的声明式命令插件注册为受统一安全策略与故障隔离保护的 MCP 工具。
func registerExternalManifestTools(d Deps) func(srv *mcp.Server, manifest plugin.ExternalManifest, guard plugin.GuardFunc) error {
	return func(srv *mcp.Server, manifest plugin.ExternalManifest, guard plugin.GuardFunc) error {
		for _, spec := range manifest.Tools {
			toolSpec := spec
			toolName := strings.TrimSpace(toolSpec.Name)
			if toolName == "" || strings.TrimSpace(toolSpec.Executable) == "" {
				continue
			}
			desc := strings.TrimSpace(toolSpec.Description)
			if desc == "" {
				desc = fmt.Sprintf("外部插件 %s 提供的受控命令工具 (%s)", manifest.ID, toolSpec.Executable)
			}
			mcp.AddTool(srv, &mcp.Tool{
				Name:        toolName,
				Description: desc,
			}, func(ctx context.Context, callReq *mcp.CallToolRequest, in ExternalPluginToolInput) (*mcp.CallToolResult, *TerminalStartOutput, error) {
				var out *TerminalStartOutput
				err := guard(manifest.ID, func() error {
					start := time.Now()
					args := append(append([]string(nil), toolSpec.Args...), in.ExtraArgs...)
					ev := d.Policy.EvaluateCommand(toolSpec.Executable, args, false)
					requiresWrite := ev.RiskLevel != policy.RiskL0
					if authErr := authorizePrincipal(ctx, d, toolName, in.WorkspaceID, string(ev.RiskLevel), requiresWrite, in, start); authErr != nil {
						return authErr
					}
					if ev.Action == policy.ActionDeny {
						return fmt.Errorf("插件工具 %s 被安全策略拒绝 [%s]: %s", toolName, ev.RiskLevel, ev.Reason)
					}
					resolved, rErr := d.FS.Resolve(in.WorkspaceID, in.Cwd, false)
					if rErr != nil {
						return rErr
					}
					if requiresWrite && resolved.Workspace.ReadOnly && !d.FS.FullPermissions() {
						return fmt.Errorf("工作区 %q 为只读模式，禁止执行插件写命令 %s", resolved.Workspace.ID, toolName)
					}
					timeoutSec := toolSpec.TimeoutSeconds
					if timeoutSec <= 0 {
						timeoutSec = 120
					}
					p := session.FromContext(ctx)
					execFn := func() (any, error) {
						rec, sErr := d.Tasks.Start(task.StartRequest{
							SessionID:      p.SessionID,
							WorkspaceID:    resolved.Workspace.ID,
							ToolName:       toolName,
							Executable:     toolSpec.Executable,
							Args:           args,
							Cwd:            resolved.AbsPath,
							TimeoutSeconds: timeoutSec,
						})
						if sErr != nil {
							return nil, sErr
						}
						polled, _ := d.Tasks.PollWait(context.Background(), rec.ID, 0, 0, 10*time.Second)
						return &TerminalStartOutput{
							Source:      "external_plugin:" + manifest.ID,
							TaskID:      rec.ID,
							WorkspaceID: rec.WorkspaceID,
							Status:      string(polled.Status),
							RiskLevel:   string(ev.RiskLevel),
							Cwd:         resolved.RelPath,
							ExitCode:    polled.ExitCode,
							Stdout:      polled.StdoutChunk,
							Stderr:      polled.StderrChunk,
						}, nil
					}
					if ev.Action == policy.ActionAllow {
						res, eErr := execFn()
						if eErr != nil {
							return eErr
						}
						out, _ = res.(*TerminalStartOutput)
						return nil
					}
					fp := approval.ComputeFingerprint(p.ClientID, toolName, resolved.Workspace.ID, in)
					outcome, aErr := d.Broker.ExecuteWithApproval(ctx, approval.Request{
						SessionID:      p.SessionID,
						ClientID:       p.ClientID,
						IsRemote:       p.IsRemote,
						Fingerprint:    fp,
						Tool:           toolName,
						WorkspaceID:    resolved.Workspace.ID,
						RiskLevel:      ev.RiskLevel,
						AllowBatchTTL:  ev.AllowBatchTTL,
						CommandPreview: fmt.Sprintf("外部插件: %s\n命令: %s %s\n目录: %s", manifest.ID, toolSpec.Executable, strings.Join(args, " "), resolved.AbsPath),
						Summary:        fmt.Sprintf("运行外部插件 %s 工具 %s", manifest.ID, toolName),
						Reason:         ev.Reason,
					}, execFn, makeProgressNotifier(callReq, "正在等待外部插件工具审批..."))
					if aErr != nil {
						return aErr
					}
					if outcome.Pending {
						_, msg := pendingResponse(outcome)
						out = &TerminalStartOutput{
							Source:      "external_plugin:" + manifest.ID,
							WorkspaceID: resolved.Workspace.ID,
							RiskLevel:   string(ev.RiskLevel),
							Pending:     true,
							ApprovalID:  outcome.ApprovalID,
							Message:     msg,
						}
						return nil
					}
					out, _ = outcome.Result.(*TerminalStartOutput)
					return nil
				})
				return nil, out, err
			})
		}
		return nil
	}
}
