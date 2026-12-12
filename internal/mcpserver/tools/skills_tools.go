package tools

import (
	"context"
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/modelcontextprotocol/go-sdk/mcp"

	"nodebridge/internal/core/approval"
	"nodebridge/internal/core/policy"
	"nodebridge/internal/core/session"
	"nodebridge/internal/core/workflow"
)

type SkillsListInput struct{}

type SkillsListOutput struct {
	Source string                  `json:"source"`
	Skills []workflow.SkillSummary `json:"skills"`
}

type SkillsGetInput struct {
	Name string `json:"name" jsonschema:"要读取的技能名称（来自 skills.list）"`
}

type SkillsGetOutput struct {
	Source string                `json:"source"`
	Skill  *workflow.SkillDetail `json:"skill"`
}

type SkillsSaveInput struct {
	Name        string   `json:"name" jsonschema:"技能标识名（小写字母/数字/连字符，如 go-release-check）"`
	Description string   `json:"description" jsonschema:"一句话描述该技能的适用场景"`
	Tags        []string `json:"tags,omitempty" jsonschema:"分类标签（可选）"`
	Content     string   `json:"content" jsonschema:"标准 Markdown 操作步骤（SOP），供后续同类任务直接复用"`
	Delete      bool     `json:"delete,omitempty" jsonschema:"设为 true 时删除指定技能"`
}

type SkillsSaveOutput struct {
	Source     string                `json:"source"`
	Skill      *workflow.SkillDetail `json:"skill,omitempty"`
	Deleted    bool                  `json:"deleted,omitempty"`
	Pending    bool                  `json:"pending,omitempty"`
	ApprovalID string                `json:"approval_id,omitempty"`
	Message    string                `json:"message,omitempty"`
}

func registerSkillsTools(srv *mcp.Server, d Deps) {
	mcp.AddTool(srv, &mcp.Tool{
		Name:        "skills.list",
		Description: "列出本机沉淀的所有可复用工程技能（Hermes 风格程序性记忆 SKILL.md）。接到复杂或重复性任务时建议先查询是否有现成 SOP。",
	}, func(ctx context.Context, _ *mcp.CallToolRequest, in SkillsListInput) (*mcp.CallToolResult, *SkillsListOutput, error) {
		start := time.Now()
		ev := d.Policy.EvaluateTool("skills.list")
		if err := authorizePrincipal(ctx, d, "skills.list", "", string(ev.RiskLevel), false, in, start); err != nil {
			return nil, nil, err
		}
		if d.Workflow == nil {
			return nil, nil, errors.New("技能库存储未初始化")
		}
		list := d.Workflow.ListSkills()
		recordAudit(ctx, d.Audit, "skills.list", "", string(ev.RiskLevel), in, "AUTO_ALLOW", "", start, nil)
		return nil, &SkillsListOutput{Source: "workflow_skills", Skills: list}, nil
	})

	mcp.AddTool(srv, &mcp.Tool{
		Name:        "skills.get",
		Description: "读取指定技能的完整 SKILL.md 标准操作步骤，以便按既定流程精准执行。",
	}, func(ctx context.Context, _ *mcp.CallToolRequest, in SkillsGetInput) (*mcp.CallToolResult, *SkillsGetOutput, error) {
		start := time.Now()
		ev := d.Policy.EvaluateTool("skills.get")
		if err := authorizePrincipal(ctx, d, "skills.get", "", string(ev.RiskLevel), false, in, start); err != nil {
			return nil, nil, err
		}
		if d.Workflow == nil {
			return nil, nil, errors.New("技能库存储未初始化")
		}
		detail, err := d.Workflow.GetSkill(in.Name)
		recordAudit(ctx, d.Audit, "skills.get", "", string(ev.RiskLevel), in, "AUTO_ALLOW", "", start, err)
		if err != nil {
			return nil, nil, err
		}
		return nil, &SkillsGetOutput{Source: "workflow_skills", Skill: detail}, nil
	})

	mcp.AddTool(srv, &mcp.Tool{
		Name:        "skills.save",
		Description: "将成功跑通的复杂工程流程沉淀为可复用的 SKILL.md（或删除指定技能），实现越用越聪明的自进化技能库。",
	}, func(ctx context.Context, callReq *mcp.CallToolRequest, in SkillsSaveInput) (*mcp.CallToolResult, *SkillsSaveOutput, error) {
		start := time.Now()
		ev := d.Policy.EvaluateTool("skills.save")
		if err := authorizePrincipal(ctx, d, "skills.save", "", string(ev.RiskLevel), true, in, start); err != nil {
			return nil, nil, err
		}
		if d.Workflow == nil {
			return nil, nil, errors.New("技能库存储未初始化")
		}
		if strings.TrimSpace(in.Name) == "" {
			return nil, nil, errors.New("技能 name 不能为空")
		}

		runAction := func() (any, error) {
			if in.Delete {
				ok, err := d.Workflow.DeleteSkill(in.Name)
				if err != nil {
					return nil, err
				}
				return &SkillsSaveOutput{Source: "workflow_skills", Deleted: ok, Message: fmt.Sprintf("已删除技能 %s", in.Name)}, nil
			}
			saved, err := d.Workflow.SaveSkill(in.Name, in.Description, in.Tags, in.Content)
			if err != nil {
				return nil, err
			}
			return &SkillsSaveOutput{Source: "workflow_skills", Skill: &saved, Message: fmt.Sprintf("已沉淀技能 %s", saved.Name)}, nil
		}

		if ev.Action == policy.ActionAllow {
			res, err := runAction()
			recordAudit(ctx, d.Audit, "skills.save", "", string(ev.RiskLevel), map[string]any{"name": in.Name, "delete": in.Delete}, "AUTO_ALLOW", "", start, err)
			if err != nil {
				return nil, nil, err
			}
			out, _ := res.(*SkillsSaveOutput)
			return nil, out, nil
		}

		p := session.FromContext(ctx)
		fp := approval.ComputeFingerprint(p.ClientID, "skills.save", "", in)
		summary := fmt.Sprintf("沉淀可复用技能 SKILL.md (%s)", in.Name)
		if in.Delete {
			summary = fmt.Sprintf("删除技能 (%s)", in.Name)
		}
		outcome, err := d.Broker.ExecuteWithApproval(ctx, approval.Request{
			SessionID:      p.SessionID,
			ClientID:       p.ClientID,
			IsRemote:       p.IsRemote,
			Fingerprint:    fp,
			Tool:           "skills.save",
			RiskLevel:      ev.RiskLevel,
			AllowBatchTTL:  ev.AllowBatchTTL,
			TargetPath:     in.Name,
			CommandPreview: fmt.Sprintf("技能名: %s\n简介: %s\n标签: %v\n内容:\n%s", in.Name, in.Description, in.Tags, in.Content),
			Summary:        summary,
			Reason:         ev.Reason,
		}, runAction, makeProgressNotifier(callReq, "正在等待沉淀技能审批..."))
		if err != nil {
			recordAudit(ctx, d.Audit, "skills.save", "", string(ev.RiskLevel), map[string]any{"name": in.Name}, outcome.Decision.DecisionTag, outcome.Decision.Approver, start, err)
			return nil, nil, err
		}
		if outcome.Pending {
			status, message := pendingResponse(outcome)
			recordAudit(ctx, d.Audit, "skills.save", "", string(ev.RiskLevel), map[string]any{"name": in.Name, "approval_id": outcome.ApprovalID}, status, outcome.Decision.Approver, start, nil)
			return nil, &SkillsSaveOutput{Source: "workflow_skills", Pending: true, ApprovalID: outcome.ApprovalID, Message: message}, nil
		}
		out, _ := outcome.Result.(*SkillsSaveOutput)
		recordAudit(ctx, d.Audit, "skills.save", "", string(ev.RiskLevel), map[string]any{"name": in.Name}, outcome.Decision.DecisionTag, outcome.Decision.Approver, start, nil)
		return nil, out, nil
	})
}
