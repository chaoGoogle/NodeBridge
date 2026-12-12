package tools

import (
	"context"
	"strings"
	"time"

	"github.com/modelcontextprotocol/go-sdk/mcp"

	"nodebridge/internal/core/cache"
)

type CacheStatsInput struct {
	Action      string `json:"action,omitempty" jsonschema:"可选操作：stats（默认，查看命中率与条目分布）、clear（清空全部缓存）、invalidate（按 workspace_id 失效缓存）"`
	WorkspaceID string `json:"workspace_id,omitempty" jsonschema:"当 action=invalidate 时指定要失效的工作区 ID"`
}

type CacheStatsOutput struct {
	Source  string      `json:"source"`
	Action  string      `json:"action"`
	Removed int         `json:"removed,omitempty"`
	Stats   cache.Stats `json:"stats"`
}

func registerCacheTools(srv *mcp.Server, d Deps) {
	mcp.AddTool(srv, &mcp.Tool{
		Name:        "cache.stats",
		Description: "查看 NodeBridge 智能工具缓存的命中率、条目数与工作区分布，或按需清空/按工作区失效缓存（L0 只读控制）。",
	}, func(ctx context.Context, _ *mcp.CallToolRequest, in CacheStatsInput) (*mcp.CallToolResult, *CacheStatsOutput, error) {
		start := time.Now()
		ev := d.Policy.EvaluateTool("cache.stats")
		if err := authorizePrincipal(ctx, d, "cache.stats", in.WorkspaceID, string(ev.RiskLevel), false, in, start); err != nil {
			return nil, nil, err
		}

		action := strings.ToLower(strings.TrimSpace(in.Action))
		if action == "" {
			action = "stats"
		}
		removed := 0
		if d.Cache != nil {
			switch action {
			case "clear":
				removed = d.Cache.Clear()
			case "invalidate":
				if strings.TrimSpace(in.WorkspaceID) != "" {
					removed = d.Cache.InvalidateNamespace(strings.TrimSpace(in.WorkspaceID))
				}
			}
		}

		var st cache.Stats
		if d.Cache != nil {
			st = d.Cache.Stats()
		} else {
			st = cache.Stats{Namespaces: map[string]int{}}
		}
		recordAudit(ctx, d.Audit, "cache.stats", in.WorkspaceID, string(ev.RiskLevel), map[string]any{"action": action, "removed": removed}, "AUTO_ALLOW", "", start, nil)
		return nil, &CacheStatsOutput{
			Source:  "mcp_cache",
			Action:  action,
			Removed: removed,
			Stats:   st,
		}, nil
	})
}
