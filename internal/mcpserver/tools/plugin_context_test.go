package tools

import (
	"context"
	"encoding/json"
	"os"
	"path/filepath"
	"testing"

	"github.com/modelcontextprotocol/go-sdk/mcp"

	"nodebridge/internal/config"
	"nodebridge/internal/core/approval"
	"nodebridge/internal/core/audit"
	"nodebridge/internal/core/cache"
	"nodebridge/internal/core/policy"
	"nodebridge/internal/platform/filesystem"
	"nodebridge/internal/plugin"
)

func setupContextTestServer(t *testing.T) (*mcp.ClientSession, *cache.Cache, string) {
	t.Helper()
	wsDir := t.TempDir()
	dataDir := t.TempDir()

	// 创建示例 Go + Node 混合项目文件
	if err := os.WriteFile(filepath.Join(wsDir, "go.mod"), []byte("module demo.local/app\n\ngo 1.25.0\n\nrequire (\n\tgithub.com/example/pkg v1.2.3\n\tgithub.com/indirect/dep v0.1.0 // indirect\n)\n"), 0o600); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(wsDir, "package.json"), []byte(`{"name":"demo-ui","version":"0.1.0","dependencies":{"react":"^19.0.0"},"scripts":{"build":"vite build"}}`), 0o600); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(wsDir, "main.go"), []byte("package main\n\nimport \"fmt\"\n\nfunc HelloAgent(name string) string {\n\treturn fmt.Sprintf(\"hello %s\", name)\n}\n\nfunc main() {\n\tprintln(HelloAgent(\"nodebridge\"))\n}\n"), 0o600); err != nil {
		t.Fatal(err)
	}

	fsMgr, err := filesystem.NewManager([]config.WorkspaceConfig{{ID: "default", Root: wsDir}}, nil)
	if err != nil {
		t.Fatal(err)
	}
	auditLog, err := audit.NewLogger(dataDir, 10, 1)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = auditLog.Close() })

	pol := policy.NewEngine(config.SecurityConfig{})
	broker := approval.NewBroker(30, 15, nil)
	mcpCache := cache.New(64, nil)
	plugMgr := plugin.NewManager(dataDir, nil)

	srv := mcp.NewServer(&mcp.Implementation{Name: "test-nb", Version: "0.1.0"}, nil)
	RegisterAll(srv, Deps{
		FS:      fsMgr,
		Policy:  pol,
		Broker:  broker,
		Audit:   auditLog,
		Plugins: plugMgr,
		Cache:   mcpCache,
	})

	t1, t2 := mcp.NewInMemoryTransports()
	ctx := context.Background()
	srvSession, err := srv.Connect(ctx, t1, nil)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = srvSession.Close() })

	client := mcp.NewClient(&mcp.Implementation{Name: "test-client", Version: "0.1.0"}, nil)
	cliSession, err := client.Connect(ctx, t2, nil)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = cliSession.Close() })

	return cliSession, mcpCache, wsDir
}

func decodeToolResult[T any](t *testing.T, res *mcp.CallToolResult) T {
	t.Helper()
	var out T
	if res == nil || len(res.Content) == 0 {
		t.Fatalf("empty tool result: %+v", res)
	}
	raw, err := json.Marshal(res.StructuredContent)
	if err != nil || string(raw) == "null" {
		if tc, ok := res.Content[0].(*mcp.TextContent); ok {
			raw = []byte(tc.Text)
		}
	}
	if err := json.Unmarshal(raw, &out); err != nil {
		t.Fatalf("unmarshal tool result failed: %v (raw=%s)", err, string(raw))
	}
	return out
}

func TestContextPluginsAndCaching(t *testing.T) {
	session, mcpCache, _ := setupContextTestServer(t)
	ctx := context.Background()

	// 1. workspace.repo_map 首次调用（未命中缓存）
	r1, err := session.CallTool(ctx, &mcp.CallToolParams{
		Name:      "workspace.repo_map",
		Arguments: map[string]any{"workspace_id": "default"},
	})
	if err != nil {
		t.Fatalf("workspace.repo_map failed: %v", err)
	}
	out1 := decodeToolResult[WorkspaceRepoMapOutput](t, r1)
	if out1.Cached {
		t.Fatal("expected first repo_map call to be uncached")
	}
	if out1.TotalFiles < 3 || len(out1.TechStack) < 2 {
		t.Fatalf("unexpected repo_map output: %+v", out1)
	}
	if len(out1.KeyFileOutlines) == 0 {
		t.Fatalf("expected key file outlines for main.go, got none")
	}

	// 2. workspace.repo_map 二次调用（命中缓存）
	r2, err := session.CallTool(ctx, &mcp.CallToolParams{
		Name:      "workspace.repo_map",
		Arguments: map[string]any{"workspace_id": "default"},
	})
	if err != nil {
		t.Fatalf("second workspace.repo_map failed: %v", err)
	}
	out2 := decodeToolResult[WorkspaceRepoMapOutput](t, r2)
	if !out2.Cached {
		t.Fatal("expected second repo_map call to hit cache")
	}

	// 3. workspace.smart_read 按符号精准读取
	r3, err := session.CallTool(ctx, &mcp.CallToolParams{
		Name: "workspace.smart_read",
		Arguments: map[string]any{
			"workspace_id": "default",
			"path":         "main.go",
			"symbol":       "HelloAgent",
		},
	})
	if err != nil {
		t.Fatalf("workspace.smart_read failed: %v", err)
	}
	out3 := decodeToolResult[WorkspaceSmartReadOutput](t, r3)
	if out3.MatchedSymbol == nil || out3.MatchedSymbol.Name != "HelloAgent" {
		t.Fatalf("expected matched symbol HelloAgent, got %+v", out3.MatchedSymbol)
	}
	if out3.SHA256 == "" {
		t.Fatal("expected non-empty SHA256 for workspace.patch optimistic lock")
	}

	// 4. project.deps 免 Shell 解析 go.mod + package.json
	r4, err := session.CallTool(ctx, &mcp.CallToolParams{
		Name:      "project.deps",
		Arguments: map[string]any{"workspace_id": "default"},
	})
	if err != nil {
		t.Fatalf("project.deps failed: %v", err)
	}
	out4 := decodeToolResult[ProjectDepsOutput](t, r4)
	if len(out4.Manifests) != 2 {
		t.Fatalf("expected 2 manifests (go.mod + package.json), got %d", len(out4.Manifests))
	}

	// 5. cache.stats 查询与清空
	r5, err := session.CallTool(ctx, &mcp.CallToolParams{
		Name:      "cache.stats",
		Arguments: map[string]any{"action": "stats"},
	})
	if err != nil {
		t.Fatalf("cache.stats failed: %v", err)
	}
	out5 := decodeToolResult[CacheStatsOutput](t, r5)
	if out5.Stats.Entries < 2 || out5.Stats.Hits < 1 {
		t.Fatalf("unexpected cache stats: %+v", out5.Stats)
	}

	r6, err := session.CallTool(ctx, &mcp.CallToolParams{
		Name:      "cache.stats",
		Arguments: map[string]any{"action": "clear"},
	})
	if err != nil {
		t.Fatalf("cache.stats clear failed: %v", err)
	}
	out6 := decodeToolResult[CacheStatsOutput](t, r6)
	if out6.Stats.Entries != 0 || mcpCache.Stats().Entries != 0 {
		t.Fatalf("expected cache cleared, got %+v", out6.Stats)
	}
}
