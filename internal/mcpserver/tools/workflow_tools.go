package tools

import (
	"context"
	"errors"
	"fmt"
	"strings"
	"sync"
	"time"

	"github.com/modelcontextprotocol/go-sdk/mcp"

	"qshan/internal/core/approval"
	"qshan/internal/core/policy"
	"qshan/internal/core/session"
	"qshan/internal/core/task"
	"qshan/internal/core/workflow"
	"qshan/internal/platform/filesystem"
)

// --- 结构化工程流工具 Schema ---

type WorkspaceOutlineInput struct {
	WorkspaceID string `json:"workspace_id,omitempty" jsonschema:"授权工作区 ID（默认全部目录模式下可留空）"`
	Path        string `json:"path" jsonschema:"要提取符号大纲的文件路径（支持 Go AST、TS/JS/Vue/Python/Rust/Java/Markdown）"`
}

type PlanStepInput struct {
	ID     string `json:"id,omitempty" jsonschema:"步骤 ID（可选，留空自动生成 step-1 等）"`
	Title  string `json:"title" jsonschema:"步骤标题（简短动词短语，如 '修复 OAuth 回调校验'）"`
	Status string `json:"status" jsonschema:"状态：pending | in_progress | done | failed | skipped"`
	Note   string `json:"note,omitempty" jsonschema:"可选进度备注或当前步骤结论"`
}

type PlanSetInput struct {
	Goal        string          `json:"goal" jsonschema:"本次任务的总体目标"`
	WorkspaceID string          `json:"workspace_id,omitempty" jsonschema:"关联的工作区 ID（可选）"`
	Steps       []PlanStepInput `json:"steps" jsonschema:"完整有序步骤列表（每次调用替换整个清单，最多 30 步）"`
}

type PlanGetInput struct{}

type PlanOutput struct {
	Source string         `json:"source"`
	Plan   *workflow.Plan `json:"plan,omitempty"`
	Empty  bool           `json:"empty,omitempty"`
}

type MemoryGetInput struct {
	WorkspaceID string `json:"workspace_id,omitempty" jsonschema:"按工作区 ID 过滤（留空返回当前客户端有权访问的全部记忆）"`
}

type MemoryGetOutput struct {
	Source   string                 `json:"source"`
	Memories []workflow.MemoryEntry `json:"memories"`
}

type MemorySaveInput struct {
	WorkspaceID string `json:"workspace_id,omitempty" jsonschema:"工作区 ID（默认 default）"`
	Key         string `json:"key" jsonschema:"记忆唯一键（如 build_cmd、architecture、test_notes）"`
	Category    string `json:"category,omitempty" jsonschema:"分类：architecture | build | convention | pitfall | note"`
	Content     string `json:"content" jsonschema:"要持久化的项目经验或关键结论（上限 8KB）"`
	Delete      bool   `json:"delete,omitempty" jsonschema:"设为 true 时删除指定 key 的记忆"`
}

type MemorySaveOutput struct {
	Source     string                `json:"source"`
	Entry      *workflow.MemoryEntry `json:"entry,omitempty"`
	Deleted    bool                  `json:"deleted,omitempty"`
	Pending    bool                  `json:"pending,omitempty"`
	ApprovalID string                `json:"approval_id,omitempty"`
	Message    string                `json:"message,omitempty"`
}

type CheckCommandInput struct {
	Name           string   `json:"name" jsonschema:"检查项名称（如 vet、unit-test、build）"`
	Executable     string   `json:"executable" jsonschema:"可执行程序名（如 go、npm、pytest，无 Shell 拼接）"`
	Args           []string `json:"args,omitempty" jsonschema:"参数数组"`
	Cwd            string   `json:"cwd,omitempty" jsonschema:"相对工作区的子目录（可选）"`
	TimeoutSeconds int      `json:"timeout_seconds,omitempty" jsonschema:"单项超时秒数（默认 120，最大 300）"`
}

type ChecksRunInput struct {
	WorkspaceID string              `json:"workspace_id,omitempty" jsonschema:"授权工作区 ID"`
	Checks      []CheckCommandInput `json:"checks" jsonschema:"要执行的检查项列表（1 到 8 项）"`
	Parallel    *bool               `json:"parallel,omitempty" jsonschema:"是否并发执行（默认 true，最大并发 4）；设为 false 则按顺序串行执行"`
	FailFast    bool                `json:"fail_fast,omitempty" jsonschema:"串行模式下遇到首个失败检查是否立即中止后续项"`
}

type CheckItemResult struct {
	Name       string `json:"name"`
	Status     string `json:"status"`
	ExitCode   *int   `json:"exit_code,omitempty"`
	DurationMs int64  `json:"duration_ms"`
	Summary    string `json:"summary"`
	OutputTail string `json:"output_tail,omitempty"`
}

type ChecksRunOutput struct {
	Source     string            `json:"source"`
	AllPassed  bool              `json:"all_passed"`
	Passed     int               `json:"passed"`
	Failed     int               `json:"failed"`
	Total      int               `json:"total"`
	DurationMs int64             `json:"duration_ms"`
	Results    []CheckItemResult `json:"results,omitempty"`
	Pending    bool              `json:"pending,omitempty"`
	ApprovalID string            `json:"approval_id,omitempty"`
	Message    string            `json:"message,omitempty"`
}

func registerWorkflowTools(srv *mcp.Server, d Deps) {
	// 1. workspace.outline：提取源码与文档的符号/行号大纲（L0 只读）
	mcp.AddTool(srv, &mcp.Tool{
		Name:        "workspace.outline",
		Description: "提取源码或 Markdown 文件的结构化符号与行号范围大纲（Go 原生 AST，TS/JS/Vue/Python/Rust/Java/Markdown 结构解析），便于先看结构再用 workspace.read 精准按行读取。",
	}, func(ctx context.Context, _ *mcp.CallToolRequest, in WorkspaceOutlineInput) (*mcp.CallToolResult, *filesystem.OutlineResult, error) {
		start := time.Now()
		ev := d.Policy.EvaluateTool("workspace.outline")
		if err := authorizePrincipal(ctx, d, "workspace.outline", in.WorkspaceID, string(ev.RiskLevel), false, in, start); err != nil {
			return nil, nil, err
		}
		cacheKey := fmt.Sprintf("outline|%s|%s", cacheNamespace(in.WorkspaceID), in.Path)
		if d.Cache != nil {
			if cachedVal, ok := d.Cache.Get(cacheKey); ok {
				if cachedRes, ok2 := cachedVal.(*filesystem.OutlineResult); ok2 {
					recordAudit(ctx, d.Audit, "workspace.outline", in.WorkspaceID, string(ev.RiskLevel), in, "AUTO_ALLOW", "", start, nil)
					return nil, cachedRes, nil
				}
			}
		}
		res, err := d.FS.Outline(in.WorkspaceID, in.Path)
		if err == nil && d.Cache != nil {
			d.Cache.Set(cacheNamespace(in.WorkspaceID), cacheKey, res, 180*time.Second)
		}
		recordAudit(ctx, d.Audit, "workspace.outline", in.WorkspaceID, string(ev.RiskLevel), in, "AUTO_ALLOW", "", start, err)
		return nil, res, err
	})

	// 2. plan.set：创建或更新结构化执行计划并实时同步到本地 Web 控制台进度条（L0）
	mcp.AddTool(srv, &mcp.Tool{
		Name:        "plan.set",
		Description: "创建或更新当前任务的结构化步骤清单与进度状态（pending / in_progress / done / failed / skipped），实时同步展示到本地控制台进度面板并持久化，推荐复杂任务先立项再分步推进。",
	}, func(ctx context.Context, _ *mcp.CallToolRequest, in PlanSetInput) (*mcp.CallToolResult, *PlanOutput, error) {
		start := time.Now()
		ev := d.Policy.EvaluateTool("plan.set")
		if err := authorizePrincipal(ctx, d, "plan.set", in.WorkspaceID, string(ev.RiskLevel), true, map[string]any{"goal": in.Goal, "steps": len(in.Steps)}, start); err != nil {
			return nil, nil, err
		}
		if d.Workflow == nil {
			return nil, nil, errors.New("工作流计划引擎未初始化")
		}
		steps := make([]workflow.PlanStep, 0, len(in.Steps))
		for _, s := range in.Steps {
			steps = append(steps, workflow.PlanStep{
				ID:     s.ID,
				Title:  s.Title,
				Status: workflow.StepStatus(s.Status),
				Note:   s.Note,
			})
		}
		p := session.FromContext(ctx)
		plan, err := d.Workflow.SetPlan(in.Goal, in.WorkspaceID, p.ClientName, steps)
		recordAudit(ctx, d.Audit, "plan.set", in.WorkspaceID, string(ev.RiskLevel), map[string]any{"goal": in.Goal, "steps": len(steps)}, "AUTO_ALLOW", "", start, err)
		if err != nil {
			return nil, nil, err
		}
		return nil, &PlanOutput{Source: "workflow_plan", Plan: &plan}, nil
	})

	// 3. plan.get：读取当前持久化的执行计划与进度（L0 只读）
	mcp.AddTool(srv, &mcp.Tool{
		Name:        "plan.get",
		Description: "读取当前持久化的结构化执行计划与步骤进度，便于新会话或断线重连后接着未完成步骤继续推进。",
	}, func(ctx context.Context, _ *mcp.CallToolRequest, in PlanGetInput) (*mcp.CallToolResult, *PlanOutput, error) {
		start := time.Now()
		ev := d.Policy.EvaluateTool("plan.get")
		if err := authorizePrincipal(ctx, d, "plan.get", "", string(ev.RiskLevel), false, in, start); err != nil {
			return nil, nil, err
		}
		if d.Workflow == nil {
			return nil, nil, errors.New("工作流计划引擎未初始化")
		}
		plan := d.Workflow.GetPlan()
		recordAudit(ctx, d.Audit, "plan.get", "", string(ev.RiskLevel), in, "AUTO_ALLOW", "", start, nil)
		return nil, &PlanOutput{Source: "workflow_plan", Plan: plan, Empty: plan == nil}, nil
	})

	// 4. memory.get：读取工作区沉淀的结构化项目记忆（L0 只读）
	mcp.AddTool(srv, &mcp.Tool{
		Name:        "memory.get",
		Description: "读取工作区持久化的结构化项目记忆（构建命令、测试方法、架构约定、避坑笔记等），推荐开始新任务前先读取以快速熟悉项目。",
	}, func(ctx context.Context, _ *mcp.CallToolRequest, in MemoryGetInput) (*mcp.CallToolResult, *MemoryGetOutput, error) {
		start := time.Now()
		ev := d.Policy.EvaluateTool("memory.get")
		if err := authorizePrincipal(ctx, d, "memory.get", in.WorkspaceID, string(ev.RiskLevel), false, in, start); err != nil {
			return nil, nil, err
		}
		if d.Workflow == nil {
			return nil, nil, errors.New("工作流记忆存储未初始化")
		}
		p := session.FromContext(ctx)
		allowAll := d.FS != nil && d.FS.AllowAllDirs()
		raw := d.Workflow.ListMemories(in.WorkspaceID)
		filtered := make([]workflow.MemoryEntry, 0, len(raw))
		for _, m := range raw {
			if allowAll || p.CanAccessWorkspace(m.WorkspaceID) {
				filtered = append(filtered, m)
			}
		}
		recordAudit(ctx, d.Audit, "memory.get", in.WorkspaceID, string(ev.RiskLevel), in, "AUTO_ALLOW", "", start, nil)
		return nil, &MemoryGetOutput{Source: "workflow_memory", Memories: filtered}, nil
	})

	// 5. memory.save：保存或删除工作区结构化项目记忆（L1 写入，支持限时批授与全权限）
	mcp.AddTool(srv, &mcp.Tool{
		Name:        "memory.save",
		Description: "向工作区记忆库写入、更新或删除一条结构化项目经验（如构建命令、架构决策、已知坑点），跨对话持久化并可在本地控制台查看。",
	}, func(ctx context.Context, callReq *mcp.CallToolRequest, in MemorySaveInput) (*mcp.CallToolResult, *MemorySaveOutput, error) {
		start := time.Now()
		ev := d.Policy.EvaluateTool("memory.save")
		wsID := strings.TrimSpace(in.WorkspaceID)
		if wsID == "" {
			wsID = "default"
		}
		if err := authorizePrincipal(ctx, d, "memory.save", wsID, string(ev.RiskLevel), true, in, start); err != nil {
			return nil, nil, err
		}
		if d.Workflow == nil {
			return nil, nil, errors.New("工作流记忆存储未初始化")
		}
		if strings.TrimSpace(in.Key) == "" {
			return nil, nil, errors.New("key 不能为空")
		}
		if !in.Delete && strings.TrimSpace(in.Content) == "" {
			return nil, nil, errors.New("content 不能为空")
		}

		runAction := func() (any, error) {
			if in.Delete {
				ok := d.Workflow.DeleteMemory(wsID, in.Key)
				return &MemorySaveOutput{Source: "workflow_memory", Deleted: ok, Message: fmt.Sprintf("已删除记忆 %s/%s", wsID, in.Key)}, nil
			}
			entry, err := d.Workflow.SaveMemory(wsID, in.Key, in.Category, in.Content)
			if err != nil {
				return nil, err
			}
			return &MemorySaveOutput{Source: "workflow_memory", Entry: &entry, Message: fmt.Sprintf("已保存工作区记忆 %s/%s", wsID, in.Key)}, nil
		}

		if ev.Action == policy.ActionAllow {
			res, err := runAction()
			recordAudit(ctx, d.Audit, "memory.save", wsID, string(ev.RiskLevel), in, "AUTO_ALLOW", "", start, err)
			if err != nil {
				return nil, nil, err
			}
			out, _ := res.(*MemorySaveOutput)
			return nil, out, nil
		}

		p := session.FromContext(ctx)
		fp := approval.ComputeFingerprint(p.ClientID, "memory.save", wsID, in)
		summary := fmt.Sprintf("保存工作区 %s 项目记忆 (%s)", wsID, in.Key)
		if in.Delete {
			summary = fmt.Sprintf("删除工作区 %s 项目记忆 (%s)", wsID, in.Key)
		}
		outcome, err := d.Broker.ExecuteWithApproval(ctx, approval.Request{
			SessionID:      p.SessionID,
			ClientID:       p.ClientID,
			IsRemote:       p.IsRemote,
			Fingerprint:    fp,
			Tool:           "memory.save",
			WorkspaceID:    wsID,
			RiskLevel:      ev.RiskLevel,
			AllowBatchTTL:  ev.AllowBatchTTL,
			TargetPath:     in.Key,
			CommandPreview: fmt.Sprintf("工作区: %s\n键: %s\n分类: %s\n内容:\n%s", wsID, in.Key, in.Category, in.Content),
			Summary:        summary,
			Reason:         ev.Reason,
		}, runAction, makeProgressNotifier(callReq, "正在等待保存项目记忆审批..."))
		if err != nil {
			recordAudit(ctx, d.Audit, "memory.save", wsID, string(ev.RiskLevel), in, outcome.Decision.DecisionTag, outcome.Decision.Approver, start, err)
			return nil, nil, err
		}
		if outcome.Pending {
			status, message := pendingResponse(outcome)
			recordAudit(ctx, d.Audit, "memory.save", wsID, string(ev.RiskLevel), in, status, outcome.Decision.Approver, start, nil)
			return nil, &MemorySaveOutput{Source: "workflow_memory", Pending: true, ApprovalID: outcome.ApprovalID, Message: message}, nil
		}
		out, _ := outcome.Result.(*MemorySaveOutput)
		recordAudit(ctx, d.Audit, "memory.save", wsID, string(ev.RiskLevel), in, outcome.Decision.DecisionTag, outcome.Decision.Approver, start, nil)
		return nil, out, nil
	})

	// 6. checks.run：批量并发/串行质检流水线（合并审批 + 紧凑通过/失败摘要）
	mcp.AddTool(srv, &mcp.Tool{
		Name:        "checks.run",
		Description: "批量并发或按序执行多条代码质检命令（如 go vet、go test、npm run build 等），合并一次安全审批，并返回紧凑的结构化通过/失败摘要与失败尾部日志，大幅节省上下文。",
	}, func(ctx context.Context, callReq *mcp.CallToolRequest, in ChecksRunInput) (*mcp.CallToolResult, *ChecksRunOutput, error) {
		start := time.Now()
		if len(in.Checks) == 0 {
			return nil, nil, errors.New("checks 列表不能为空")
		}
		if len(in.Checks) > 8 {
			return nil, nil, errors.New("单次 checks.run 最多支持 8 个检查项")
		}

		// 1. 逐项执行策略评估，取整批最高风险等级；任一命中 L3 DENY 则整批拒绝
		highestRisk := policy.RiskL0
		needsApproval := false
		allowBatch := true
		var resolvedCwds []string
		var effectiveWS string
		var previewLines []string

		for i, chk := range in.Checks {
			name := strings.TrimSpace(chk.Name)
			if name == "" {
				name = fmt.Sprintf("check-%d", i+1)
			}
			ev := d.Policy.EvaluateCommand(chk.Executable, chk.Args, false)
			if ev.Action == policy.ActionDeny {
				denyErr := fmt.Errorf("检查项 %q 被安全策略拒绝 [%s]: %s", name, ev.RiskLevel, ev.Reason)
				recordAudit(ctx, d.Audit, "checks.run", in.WorkspaceID, string(ev.RiskLevel), in, "POLICY_DENY", "", start, denyErr)
				return nil, nil, denyErr
			}
			if riskRank(ev.RiskLevel) > riskRank(highestRisk) {
				highestRisk = ev.RiskLevel
			}
			if ev.Action == policy.ActionRequireApproval {
				needsApproval = true
				if !ev.AllowBatchTTL {
					allowBatch = false
				}
			}

			resolved, err := d.FS.Resolve(in.WorkspaceID, chk.Cwd, false)
			if err != nil {
				recordAudit(ctx, d.Audit, "checks.run", in.WorkspaceID, "L3", in, "DENIED_PATH", "", start, err)
				return nil, nil, fmt.Errorf("检查项 %q 目录校验失败: %w", name, err)
			}
			if effectiveWS == "" {
				effectiveWS = resolved.Workspace.ID
			}
			if ev.RiskLevel != policy.RiskL0 && resolved.Workspace.ReadOnly && !d.FS.FullPermissions() {
				roErr := fmt.Errorf("工作区 %q 为只读模式，禁止执行非只读检查项 %q", resolved.Workspace.ID, name)
				recordAudit(ctx, d.Audit, "checks.run", resolved.Workspace.ID, string(ev.RiskLevel), in, "WORKSPACE_READONLY_DENIED", "", start, roErr)
				return nil, nil, roErr
			}
			resolvedCwds = append(resolvedCwds, resolved.AbsPath)
			previewLines = append(previewLines, fmt.Sprintf("[%d] %s (%s): %s %s  (cwd=%s)",
				i+1, name, ev.RiskLevel, chk.Executable, strings.Join(chk.Args, " "), resolved.RelPath))
		}

		requiresWrite := highestRisk != policy.RiskL0
		if err := authorizePrincipal(ctx, d, "checks.run", effectiveWS, string(highestRisk), requiresWrite, in, start); err != nil {
			return nil, nil, err
		}

		parallelMode := true
		if in.Parallel != nil {
			parallelMode = *in.Parallel
		}
		p := session.FromContext(ctx)

		executeBatch := func() (any, error) {
			batchStart := time.Now()
			results := make([]CheckItemResult, len(in.Checks))

			runOne := func(idx int) CheckItemResult {
				chk := in.Checks[idx]
				name := strings.TrimSpace(chk.Name)
				if name == "" {
					name = fmt.Sprintf("check-%d", idx+1)
				}
				timeoutSec := chk.TimeoutSeconds
				if timeoutSec <= 0 {
					timeoutSec = 120
				}
				if timeoutSec > 300 {
					timeoutSec = 300
				}
				itemStart := time.Now()
				rec, startErr := d.Tasks.Start(task.StartRequest{
					SessionID:      p.SessionID,
					WorkspaceID:    effectiveWS,
					ToolName:       "checks.run:" + name,
					Executable:     chk.Executable,
					Args:           chk.Args,
					Cwd:            resolvedCwds[idx],
					UseShell:       false,
					TimeoutSeconds: timeoutSec,
				})
				if startErr != nil {
					return CheckItemResult{
						Name:       name,
						Status:     "FAILED",
						DurationMs: time.Since(itemStart).Milliseconds(),
						Summary:    startErr.Error(),
					}
				}
				polled, waitErr := d.Tasks.WaitForTerminal(rec.ID, time.Duration(timeoutSec+5)*time.Second)
				dur := time.Since(itemStart).Milliseconds()
				if waitErr != nil {
					return CheckItemResult{
						Name:       name,
						Status:     "TIMED_OUT",
						DurationMs: dur,
						Summary:    waitErr.Error(),
					}
				}
				combined := strings.TrimSpace(polled.StdoutChunk)
				if errOut := strings.TrimSpace(polled.StderrChunk); errOut != "" {
					if combined != "" {
						combined += "\n"
					}
					combined += errOut
				}
				res := CheckItemResult{
					Name:       name,
					Status:     string(polled.Status),
					ExitCode:   polled.ExitCode,
					DurationMs: dur,
				}
				if polled.Status == task.StatusSucceeded {
					res.Summary = compactPassSummary(combined)
				} else {
					res.Summary = firstNonEmptyStr(polled.ErrorMessage, compactFailSummary(combined))
					res.OutputTail = tailSnippet(combined, 1800)
				}
				return res
			}

			if parallelMode {
				sem := make(chan struct{}, 4)
				var wg sync.WaitGroup
				for i := range in.Checks {
					wg.Add(1)
					go func(idx int) {
						defer wg.Done()
						sem <- struct{}{}
						defer func() { <-sem }()
						results[idx] = runOne(idx)
					}(i)
				}
				wg.Wait()
			} else {
				aborted := false
				for i := range in.Checks {
					if aborted {
						name := strings.TrimSpace(in.Checks[i].Name)
						if name == "" {
							name = fmt.Sprintf("check-%d", i+1)
						}
						results[i] = CheckItemResult{Name: name, Status: "SKIPPED", Summary: "前序检查失败，fail_fast 跳过"}
						continue
					}
					results[i] = runOne(i)
					if in.FailFast && results[i].Status != string(task.StatusSucceeded) {
						aborted = true
					}
				}
			}

			passed, failed := 0, 0
			for _, r := range results {
				if r.Status == string(task.StatusSucceeded) {
					passed++
				} else if r.Status != "SKIPPED" {
					failed++
				}
			}
			return &ChecksRunOutput{
				Source:     "checks_pipeline",
				AllPassed:  failed == 0 && passed == len(results),
				Passed:     passed,
				Failed:     failed,
				Total:      len(results),
				DurationMs: time.Since(batchStart).Milliseconds(),
				Results:    results,
			}, nil
		}

		if !needsApproval {
			res, err := executeBatch()
			recordAudit(ctx, d.Audit, "checks.run", effectiveWS, string(highestRisk), in, "AUTO_ALLOW", "", start, err)
			if err != nil {
				return nil, nil, err
			}
			out, _ := res.(*ChecksRunOutput)
			return nil, out, nil
		}

		fp := approval.ComputeFingerprint(p.ClientID, "checks.run", effectiveWS, in)
		outcome, err := d.Broker.ExecuteWithApproval(ctx, approval.Request{
			SessionID:      p.SessionID,
			ClientID:       p.ClientID,
			IsRemote:       p.IsRemote,
			Fingerprint:    fp,
			Tool:           "checks.run",
			WorkspaceID:    effectiveWS,
			RiskLevel:      highestRisk,
			AllowBatchTTL:  allowBatch && highestRisk == policy.RiskL1,
			CommandPreview: strings.Join(previewLines, "\n"),
			Summary:        fmt.Sprintf("在工作区 %s 批量运行 %d 项质检流水线（并发=%v）", effectiveWS, len(in.Checks), parallelMode),
			Reason:         fmt.Sprintf("批量检查包含 %s 级别命令，需人工确认", highestRisk),
		}, executeBatch, makeProgressNotifier(callReq, "正在等待批量质检审批或执行结果..."))

		if err != nil {
			recordAudit(ctx, d.Audit, "checks.run", effectiveWS, string(highestRisk), in, outcome.Decision.DecisionTag, outcome.Decision.Approver, start, err)
			return nil, nil, err
		}
		if outcome.Pending {
			status, message := pendingResponse(outcome)
			recordAudit(ctx, d.Audit, "checks.run", effectiveWS, string(highestRisk), map[string]any{"count": len(in.Checks), "approval_id": outcome.ApprovalID}, status, outcome.Decision.Approver, start, nil)
			return nil, &ChecksRunOutput{
				Source:     "checks_pipeline",
				Total:      len(in.Checks),
				Pending:    true,
				ApprovalID: outcome.ApprovalID,
				Message:    message,
			}, nil
		}

		out, _ := outcome.Result.(*ChecksRunOutput)
		recordAudit(ctx, d.Audit, "checks.run", effectiveWS, string(highestRisk), map[string]any{"passed": out.Passed, "failed": out.Failed}, outcome.Decision.DecisionTag, outcome.Decision.Approver, start, nil)
		return nil, out, nil
	})
}

func riskRank(r policy.RiskLevel) int {
	switch r {
	case policy.RiskL0:
		return 0
	case policy.RiskL1:
		return 1
	case policy.RiskL2:
		return 2
	case policy.RiskL3:
		return 3
	default:
		return 2
	}
}

func compactPassSummary(output string) string {
	if output == "" {
		return "OK"
	}
	lines := strings.Split(strings.ReplaceAll(output, "\r\n", "\n"), "\n")
	for i := len(lines) - 1; i >= 0; i-- {
		if s := strings.TrimSpace(lines[i]); s != "" {
			if len(s) > 160 {
				return s[:160] + "..."
			}
			return s
		}
	}
	return "OK"
}

func compactFailSummary(output string) string {
	if output == "" {
		return "命令返回非零退出码"
	}
	lines := strings.Split(strings.ReplaceAll(output, "\r\n", "\n"), "\n")
	for i := len(lines) - 1; i >= 0; i-- {
		if s := strings.TrimSpace(lines[i]); s != "" {
			if len(s) > 180 {
				return s[:180] + "..."
			}
			return s
		}
	}
	return "命令返回非零退出码"
}

func tailSnippet(s string, maxBytes int) string {
	if len(s) <= maxBytes {
		return s
	}
	return "...(已截断前部)\n" + s[len(s)-maxBytes:]
}

func firstNonEmptyStr(vals ...string) string {
	for _, v := range vals {
		if strings.TrimSpace(v) != "" {
			return strings.TrimSpace(v)
		}
	}
	return ""
}
