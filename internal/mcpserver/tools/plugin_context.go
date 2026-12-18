package tools

import (
	"context"
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"time"

	"github.com/modelcontextprotocol/go-sdk/mcp"

	"qshan/internal/platform/filesystem"
)

// --- DeepSeek 风格智能上下文复合工具：一次调用获取高信噪比结构化上下文 ---

type WorkspaceRepoMapInput struct {
	WorkspaceID string `json:"workspace_id" jsonschema:"授权工作区 ID，例如 default（开启全部目录模式时可留空）"`
	Path        string `json:"path,omitempty" jsonschema:"可选：起始子目录路径，默认工作区根目录"`
	MaxDepth    int    `json:"max_depth,omitempty" jsonschema:"目录扫描最大深度，默认 3，上限 5"`
	MaxFiles    int    `json:"max_files,omitempty" jsonschema:"提取符号大纲的关键源码文件上限，默认 15，上限 40"`
	NoCache     bool   `json:"no_cache,omitempty" jsonschema:"是否跳过缓存强制重新扫描，默认 false"`
}

type RepoDirSummary struct {
	Path      string `json:"path"`
	FileCount int    `json:"file_count"`
}

type RepoFileSymbols struct {
	Path       string   `json:"path"`
	Language   string   `json:"language"`
	TotalLines int      `json:"total_lines"`
	Symbols    []string `json:"symbols"`
}

type RepoGitBrief struct {
	Branch     string `json:"branch,omitempty"`
	DirtyCount int    `json:"dirty_count"`
}

type WorkspaceRepoMapOutput struct {
	Source          string            `json:"source"`
	WorkspaceID     string            `json:"workspace_id"`
	BasePath        string            `json:"base_path"`
	Cached          bool              `json:"cached"`
	TechStack       []string          `json:"tech_stack"`
	TotalFiles      int               `json:"total_files"`
	Languages       map[string]int    `json:"languages"`
	TopDirectories  []RepoDirSummary  `json:"top_directories"`
	KeyFileOutlines []RepoFileSymbols `json:"key_file_outlines"`
	Git             *RepoGitBrief     `json:"git,omitempty"`
}

type WorkspaceSmartReadInput struct {
	WorkspaceID  string `json:"workspace_id" jsonschema:"授权工作区 ID，例如 default"`
	Path         string `json:"path" jsonschema:"目标源码或文档相对路径"`
	Symbol       string `json:"symbol,omitempty" jsonschema:"可选：按函数/方法/结构体/类/标题名称精准定位读取（支持模糊包含匹配）"`
	StartLine    int    `json:"start_line,omitempty" jsonschema:"可选：未指定 symbol 时的起始行号（从 1 开始）"`
	EndLine      int    `json:"end_line,omitempty" jsonschema:"可选：未指定 symbol 时的结束行号"`
	ContextLines int    `json:"context_lines,omitempty" jsonschema:"按符号读取时前后扩展上下文行数，默认 4，上限 30"`
}

type WorkspaceSmartReadOutput struct {
	Source         string                    `json:"source"`
	WorkspaceID    string                    `json:"workspace_id"`
	Path           string                    `json:"path"`
	Language       string                    `json:"language,omitempty"`
	SHA256         string                    `json:"sha256"`
	TotalLines     int                       `json:"total_lines"`
	StartLine      int                       `json:"start_line"`
	EndLine        int                       `json:"end_line"`
	MatchedSymbol  *filesystem.OutlineSymbol `json:"matched_symbol,omitempty"`
	AvailableCount int                       `json:"available_symbols_count,omitempty"`
	Content        string                    `json:"content"`
	Truncated      bool                      `json:"truncated"`
}

type ProjectDepsInput struct {
	WorkspaceID string `json:"workspace_id" jsonschema:"授权工作区 ID，例如 default"`
	Path        string `json:"path,omitempty" jsonschema:"可选：子项目目录相对路径，默认工作区根目录"`
	NoCache     bool   `json:"no_cache,omitempty" jsonschema:"是否跳过缓存强制重新解析，默认 false"`
}

type DepManifest struct {
	Ecosystem       string            `json:"ecosystem"` // go | node | python | rust
	File            string            `json:"file"`
	Name            string            `json:"name,omitempty"`
	Version         string            `json:"version,omitempty"`
	RuntimeVersion  string            `json:"runtime_version,omitempty"`
	Dependencies    map[string]string `json:"dependencies,omitempty"`
	DevDependencies map[string]string `json:"dev_dependencies,omitempty"`
	Scripts         map[string]string `json:"scripts,omitempty"`
}

type ProjectDepsOutput struct {
	Source      string        `json:"source"`
	WorkspaceID string        `json:"workspace_id"`
	BasePath    string        `json:"base_path"`
	Cached      bool          `json:"cached"`
	Manifests   []DepManifest `json:"manifests"`
}

func registerContextTools(srv *mcp.Server, d Deps) {
	// 1. workspace.repo_map：一次调用生成高信噪比仓库全景地图（技术栈 + 目录计数 + 关键文件符号大纲 + Git 摘要）
	mcp.AddTool(srv, &mcp.Tool{
		Name:        "workspace.repo_map",
		Description: "一次调用获取工作区的高信噪比代码地图（自动识别技术栈、语言分布、顶层目录统计、关键源码文件符号大纲与 Git 状态摘要，带智能缓存，大幅节省多轮探索 Token）。",
	}, func(ctx context.Context, _ *mcp.CallToolRequest, in WorkspaceRepoMapInput) (*mcp.CallToolResult, *WorkspaceRepoMapOutput, error) {
		start := time.Now()
		ev := d.Policy.EvaluateTool("workspace.repo_map")
		if err := authorizePrincipal(ctx, d, "workspace.repo_map", in.WorkspaceID, string(ev.RiskLevel), false, in, start); err != nil {
			return nil, nil, err
		}
		resolved, err := d.FS.Resolve(in.WorkspaceID, in.Path, false)
		if err != nil {
			recordAudit(ctx, d.Audit, "workspace.repo_map", in.WorkspaceID, string(ev.RiskLevel), in, "DENIED_PATH", "", start, err)
			return nil, nil, err
		}

		maxDepth := in.MaxDepth
		if maxDepth <= 0 {
			maxDepth = 3
		}
		if maxDepth > 5 {
			maxDepth = 5
		}
		maxFiles := in.MaxFiles
		if maxFiles <= 0 {
			maxFiles = 15
		}
		if maxFiles > 40 {
			maxFiles = 40
		}

		cacheKey := fmt.Sprintf("repo_map|%s|%s|%d|%d", resolved.Workspace.ID, resolved.AbsPath, maxDepth, maxFiles)
		if !in.NoCache && d.Cache != nil {
			if cachedVal, ok := d.Cache.Get(cacheKey); ok {
				if out, ok2 := cachedVal.(*WorkspaceRepoMapOutput); ok2 {
					copied := *out
					copied.Cached = true
					recordAudit(ctx, d.Audit, "workspace.repo_map", resolved.Workspace.ID, string(ev.RiskLevel), map[string]any{"path": resolved.RelPath, "cached": true}, "AUTO_ALLOW", "", start, nil)
					return nil, &copied, nil
				}
			}
		}

		listRes, err := d.FS.List(resolved.Workspace.ID, in.Path, maxDepth, 600)
		if err != nil {
			recordAudit(ctx, d.Audit, "workspace.repo_map", resolved.Workspace.ID, string(ev.RiskLevel), in, "AUTO_ALLOW", "", start, err)
			return nil, nil, err
		}

		langCounts := make(map[string]int)
		dirCounts := make(map[string]int)
		techSet := make(map[string]struct{})
		var candidateSourceFiles []string
		totalFiles := 0

		for _, entry := range listRes.Entries {
			if entry.IsDir {
				continue
			}
			totalFiles++
			base := filepath.Base(entry.Path)
			ext := strings.ToLower(filepath.Ext(base))

			// 技术栈特征识别
			switch base {
			case "go.mod":
				techSet["Go"] = struct{}{}
			case "package.json":
				techSet["Node.js/JS"] = struct{}{}
			case "tsconfig.json":
				techSet["TypeScript"] = struct{}{}
			case "pyproject.toml", "requirements.txt", "setup.py":
				techSet["Python"] = struct{}{}
			case "Cargo.toml":
				techSet["Rust"] = struct{}{}
			case "Dockerfile", "docker-compose.yml", "docker-compose.yaml":
				techSet["Docker"] = struct{}{}
			case "Makefile":
				techSet["Make"] = struct{}{}
			}
			if strings.HasPrefix(entry.Path, ".github/workflows/") {
				techSet["GitHub Actions"] = struct{}{}
			}

			// 语言统计
			if lang := extToLanguage(ext); lang != "" {
				langCounts[lang]++
			}

			// 顶层目录聚合
			topDir := "."
			if idx := strings.IndexByte(entry.Path, '/'); idx > 0 {
				topDir = entry.Path[:idx]
			}
			dirCounts[topDir]++

			// 挑选适合提取符号大纲的关键源码文件（跳过 test 与 vendor/dist）
			if isOutlineCandidate(entry.Path, ext) {
				candidateSourceFiles = append(candidateSourceFiles, entry.Path)
			}
		}

		// 按路径深度与核心入口优先级排序候选源码文件
		sort.SliceStable(candidateSourceFiles, func(i, j int) bool {
			pi := filePriorityScore(candidateSourceFiles[i])
			pj := filePriorityScore(candidateSourceFiles[j])
			if pi != pj {
				return pi < pj
			}
			return candidateSourceFiles[i] < candidateSourceFiles[j]
		})
		if len(candidateSourceFiles) > maxFiles {
			candidateSourceFiles = candidateSourceFiles[:maxFiles]
		}

		outlines := make([]RepoFileSymbols, 0, len(candidateSourceFiles))
		for _, rel := range candidateSourceFiles {
			ol, olErr := d.FS.Outline(resolved.Workspace.ID, rel)
			if olErr != nil || ol == nil || len(ol.Symbols) == 0 {
				continue
			}
			syms := make([]string, 0, minInt(len(ol.Symbols), 12))
			for _, s := range ol.Symbols {
				if len(syms) >= 12 {
					break
				}
				if s.EndLine > 0 && s.EndLine != s.StartLine {
					syms = append(syms, fmt.Sprintf("%s %s (%d-%d)", s.Kind, s.Name, s.StartLine, s.EndLine))
				} else {
					syms = append(syms, fmt.Sprintf("%s %s (L%d)", s.Kind, s.Name, s.StartLine))
				}
			}
			outlines = append(outlines, RepoFileSymbols{
				Path:       ol.Path,
				Language:   ol.Language,
				TotalLines: ol.TotalLines,
				Symbols:    syms,
			})
		}

		techStack := make([]string, 0, len(techSet))
		for k := range techSet {
			techStack = append(techStack, k)
		}
		sort.Strings(techStack)

		topDirs := make([]RepoDirSummary, 0, len(dirCounts))
		for dir, cnt := range dirCounts {
			topDirs = append(topDirs, RepoDirSummary{Path: dir, FileCount: cnt})
		}
		sort.Slice(topDirs, func(i, j int) bool {
			if topDirs[i].FileCount != topDirs[j].FileCount {
				return topDirs[i].FileCount > topDirs[j].FileCount
			}
			return topDirs[i].Path < topDirs[j].Path
		})
		if len(topDirs) > 20 {
			topDirs = topDirs[:20]
		}

		var gitBrief *RepoGitBrief
		if d.Git != nil {
			if gs, gErr := d.Git.StatusAt(ctx, resolved.Workspace.ID, in.Path); gErr == nil && gs != nil {
				gitBrief = &RepoGitBrief{
					Branch:     gs.Branch,
					DirtyCount: len(gs.Changed) + len(gs.Untracked),
				}
			}
		}

		out := &WorkspaceRepoMapOutput{
			Source:          "context_repo_map",
			WorkspaceID:     resolved.Workspace.ID,
			BasePath:        resolved.RelPath,
			Cached:          false,
			TechStack:       techStack,
			TotalFiles:      totalFiles,
			Languages:       langCounts,
			TopDirectories:  topDirs,
			KeyFileOutlines: outlines,
			Git:             gitBrief,
		}
		if d.Cache != nil {
			d.Cache.Set(cacheNamespace(resolved.Workspace.ID), cacheKey, out, 180*time.Second)
		}
		recordAudit(ctx, d.Audit, "workspace.repo_map", resolved.Workspace.ID, string(ev.RiskLevel), map[string]any{"path": resolved.RelPath, "files": totalFiles}, "AUTO_ALLOW", "", start, nil)
		return nil, out, nil
	})

	// 2. workspace.smart_read：按符号名（函数/类/方法/标题）或行范围精准读取代码片段 + SHA256
	mcp.AddTool(srv, &mcp.Tool{
		Name:        "workspace.smart_read",
		Description: "按符号名称（函数、结构体、方法、类、标题）精准定位并读取代码片段，自动附带上下文行与整文件 SHA256（可直接用于 workspace.patch），避免整文件盲读浪费 Token。",
	}, func(ctx context.Context, _ *mcp.CallToolRequest, in WorkspaceSmartReadInput) (*mcp.CallToolResult, *WorkspaceSmartReadOutput, error) {
		start := time.Now()
		ev := d.Policy.EvaluateTool("workspace.smart_read")
		if err := authorizePrincipal(ctx, d, "workspace.smart_read", in.WorkspaceID, string(ev.RiskLevel), false, in, start); err != nil {
			return nil, nil, err
		}

		ctxLines := in.ContextLines
		if ctxLines <= 0 {
			ctxLines = 4
		}
		if ctxLines > 30 {
			ctxLines = 30
		}

		startLine := in.StartLine
		endLine := in.EndLine
		var matched *filesystem.OutlineSymbol
		var lang string
		availableCount := 0

		if symQuery := strings.TrimSpace(in.Symbol); symQuery != "" {
			ol, olErr := d.FS.Outline(in.WorkspaceID, in.Path)
			if olErr != nil {
				recordAudit(ctx, d.Audit, "workspace.smart_read", in.WorkspaceID, string(ev.RiskLevel), in, "AUTO_ALLOW", "", start, olErr)
				return nil, nil, olErr
			}
			lang = ol.Language
			availableCount = len(ol.Symbols)
			qLower := strings.ToLower(symQuery)
			// 先精确匹配，再包含匹配
			for i := range ol.Symbols {
				if strings.EqualFold(ol.Symbols[i].Name, symQuery) {
					s := ol.Symbols[i]
					matched = &s
					break
				}
			}
			if matched == nil {
				for i := range ol.Symbols {
					if strings.Contains(strings.ToLower(ol.Symbols[i].Name), qLower) {
						s := ol.Symbols[i]
						matched = &s
						break
					}
				}
			}
			if matched == nil {
				err := fmt.Errorf("未在 %s 中找到匹配符号 %q（共扫描 %d 个符号，建议先用 workspace.outline 查看完整符号列表）", in.Path, symQuery, len(ol.Symbols))
				recordAudit(ctx, d.Audit, "workspace.smart_read", in.WorkspaceID, string(ev.RiskLevel), in, "AUTO_ALLOW", "", start, err)
				return nil, nil, err
			}
			startLine = matched.StartLine - ctxLines
			if startLine < 1 {
				startLine = 1
			}
			if matched.EndLine >= matched.StartLine {
				endLine = matched.EndLine + ctxLines
			} else {
				endLine = matched.StartLine + 60
			}
		}

		readRes, err := d.FS.Read(in.WorkspaceID, in.Path, startLine, endLine)
		if err != nil {
			recordAudit(ctx, d.Audit, "workspace.smart_read", in.WorkspaceID, string(ev.RiskLevel), in, "AUTO_ALLOW", "", start, err)
			return nil, nil, err
		}

		out := &WorkspaceSmartReadOutput{
			Source:         "context_smart_read",
			WorkspaceID:    readRes.WorkspaceID,
			Path:           readRes.Path,
			Language:       lang,
			SHA256:         readRes.SHA256,
			TotalLines:     readRes.TotalLines,
			StartLine:      readRes.StartLine,
			EndLine:        readRes.EndLine,
			MatchedSymbol:  matched,
			AvailableCount: availableCount,
			Content:        readRes.Content,
			Truncated:      readRes.Truncated,
		}
		recordAudit(ctx, d.Audit, "workspace.smart_read", readRes.WorkspaceID, string(ev.RiskLevel), map[string]any{"path": readRes.Path, "symbol": in.Symbol}, "AUTO_ALLOW", "", start, nil)
		return nil, out, nil
	})

	// 3. project.deps：免 Shell 零风险解析项目依赖清单与构建脚本（go.mod / package.json / pyproject.toml / Cargo.toml）
	mcp.AddTool(srv, &mcp.Tool{
		Name:        "project.deps",
		Description: "免启动命令行、纯只读结构化解析项目依赖与构建脚本（自动识别 go.mod、package.json、pyproject.toml、Cargo.toml，带智能缓存）。",
	}, func(ctx context.Context, _ *mcp.CallToolRequest, in ProjectDepsInput) (*mcp.CallToolResult, *ProjectDepsOutput, error) {
		start := time.Now()
		ev := d.Policy.EvaluateTool("project.deps")
		if err := authorizePrincipal(ctx, d, "project.deps", in.WorkspaceID, string(ev.RiskLevel), false, in, start); err != nil {
			return nil, nil, err
		}
		resolved, err := d.FS.Resolve(in.WorkspaceID, in.Path, false)
		if err != nil {
			recordAudit(ctx, d.Audit, "project.deps", in.WorkspaceID, string(ev.RiskLevel), in, "DENIED_PATH", "", start, err)
			return nil, nil, err
		}

		cacheKey := fmt.Sprintf("project_deps|%s|%s", resolved.Workspace.ID, resolved.AbsPath)
		if !in.NoCache && d.Cache != nil {
			if cachedVal, ok := d.Cache.Get(cacheKey); ok {
				if out, ok2 := cachedVal.(*ProjectDepsOutput); ok2 {
					copied := *out
					copied.Cached = true
					recordAudit(ctx, d.Audit, "project.deps", resolved.Workspace.ID, string(ev.RiskLevel), map[string]any{"path": resolved.RelPath, "cached": true}, "AUTO_ALLOW", "", start, nil)
					return nil, &copied, nil
				}
			}
		}

		manifests := make([]DepManifest, 0, 4)
		if m, ok := parseGoMod(filepath.Join(resolved.AbsPath, "go.mod")); ok {
			manifests = append(manifests, m)
		}
		if m, ok := parsePackageJSON(filepath.Join(resolved.AbsPath, "package.json")); ok {
			manifests = append(manifests, m)
		}
		if m, ok := parsePyprojectTOML(filepath.Join(resolved.AbsPath, "pyproject.toml")); ok {
			manifests = append(manifests, m)
		}
		if m, ok := parseCargoTOML(filepath.Join(resolved.AbsPath, "Cargo.toml")); ok {
			manifests = append(manifests, m)
		}

		out := &ProjectDepsOutput{
			Source:      "project_deps",
			WorkspaceID: resolved.Workspace.ID,
			BasePath:    resolved.RelPath,
			Cached:      false,
			Manifests:   manifests,
		}
		if d.Cache != nil {
			d.Cache.Set(cacheNamespace(resolved.Workspace.ID), cacheKey, out, 300*time.Second)
		}
		recordAudit(ctx, d.Audit, "project.deps", resolved.Workspace.ID, string(ev.RiskLevel), map[string]any{"path": resolved.RelPath, "manifests": len(manifests)}, "AUTO_ALLOW", "", start, nil)
		return nil, out, nil
	})
}

func extToLanguage(ext string) string {
	switch ext {
	case ".go":
		return "Go"
	case ".ts", ".tsx":
		return "TypeScript"
	case ".js", ".jsx", ".mjs", ".cjs":
		return "JavaScript"
	case ".py":
		return "Python"
	case ".rs":
		return "Rust"
	case ".java":
		return "Java"
	case ".kt":
		return "Kotlin"
	case ".cs":
		return "C#"
	case ".cpp", ".cc", ".cxx", ".h", ".hpp":
		return "C/C++"
	case ".vue", ".svelte":
		return "Frontend"
	case ".md", ".markdown":
		return "Markdown"
	case ".yaml", ".yml", ".json", ".toml":
		return "Config"
	default:
		return ""
	}
}

func isOutlineCandidate(relPath, ext string) bool {
	lower := strings.ToLower(relPath)
	if strings.Contains(lower, "node_modules/") ||
		strings.Contains(lower, "vendor/") ||
		strings.Contains(lower, "/dist/") ||
		strings.Contains(lower, "/build/") ||
		strings.HasSuffix(lower, "_test.go") ||
		strings.HasSuffix(lower, ".test.ts") ||
		strings.HasSuffix(lower, ".spec.ts") {
		return false
	}
	switch ext {
	case ".go", ".ts", ".tsx", ".js", ".jsx", ".py", ".rs", ".java", ".kt", ".cs":
		return true
	default:
		return false
	}
}

func filePriorityScore(relPath string) int {
	depth := strings.Count(relPath, "/")
	base := strings.ToLower(filepath.Base(relPath))
	score := depth * 10
	switch base {
	case "main.go", "server.go", "app.tsx", "app.ts", "index.ts", "main.py", "lib.rs", "main.rs":
		score -= 8
	}
	return score
}

func minInt(a, b int) int {
	if a < b {
		return a
	}
	return b
}

func parseGoMod(path string) (DepManifest, bool) {
	raw, err := os.ReadFile(path)
	if err != nil {
		return DepManifest{}, false
	}
	m := DepManifest{
		Ecosystem:    "go",
		File:         "go.mod",
		Dependencies: make(map[string]string),
	}
	inRequire := false
	for _, line := range strings.Split(strings.ReplaceAll(string(raw), "\r\n", "\n"), "\n") {
		trimmed := strings.TrimSpace(line)
		if trimmed == "" || strings.HasPrefix(trimmed, "//") {
			continue
		}
		if strings.HasPrefix(trimmed, "module ") {
			m.Name = strings.TrimSpace(strings.TrimPrefix(trimmed, "module "))
			continue
		}
		if strings.HasPrefix(trimmed, "go ") {
			m.RuntimeVersion = strings.TrimSpace(strings.TrimPrefix(trimmed, "go "))
			continue
		}
		if strings.HasPrefix(trimmed, "require (") {
			inRequire = true
			continue
		}
		if inRequire && trimmed == ")" {
			inRequire = false
			continue
		}
		if inRequire || strings.HasPrefix(trimmed, "require ") {
			cleaned := strings.TrimSpace(strings.TrimPrefix(trimmed, "require "))
			if idx := strings.Index(cleaned, "//"); idx >= 0 {
				// 跳过 indirect 间接依赖以保持输出紧凑高信噪比
				if strings.Contains(cleaned[idx:], "indirect") {
					continue
				}
				cleaned = strings.TrimSpace(cleaned[:idx])
			}
			fields := strings.Fields(cleaned)
			if len(fields) >= 2 {
				m.Dependencies[fields[0]] = fields[1]
			}
		}
	}
	return m, true
}

func parsePackageJSON(path string) (DepManifest, bool) {
	raw, err := os.ReadFile(path)
	if err != nil {
		return DepManifest{}, false
	}
	var pkg struct {
		Name            string            `json:"name"`
		Version         string            `json:"version"`
		Dependencies    map[string]string `json:"dependencies"`
		DevDependencies map[string]string `json:"devDependencies"`
		Scripts         map[string]string `json:"scripts"`
	}
	if err := json.Unmarshal(raw, &pkg); err != nil {
		return DepManifest{}, false
	}
	return DepManifest{
		Ecosystem:       "node",
		File:            "package.json",
		Name:            pkg.Name,
		Version:         pkg.Version,
		Dependencies:    pkg.Dependencies,
		DevDependencies: pkg.DevDependencies,
		Scripts:         pkg.Scripts,
	}, true
}

func parsePyprojectTOML(path string) (DepManifest, bool) {
	raw, err := os.ReadFile(path)
	if err != nil {
		return DepManifest{}, false
	}
	m := DepManifest{
		Ecosystem:    "python",
		File:         "pyproject.toml",
		Dependencies: make(map[string]string),
	}
	section := ""
	for _, line := range strings.Split(strings.ReplaceAll(string(raw), "\r\n", "\n"), "\n") {
		trimmed := strings.TrimSpace(line)
		if trimmed == "" || strings.HasPrefix(trimmed, "#") {
			continue
		}
		if strings.HasPrefix(trimmed, "[") && strings.HasSuffix(trimmed, "]") {
			section = strings.Trim(trimmed, "[]")
			continue
		}
		if section == "project" || section == "tool.poetry" {
			if k, v, ok := splitKV(trimmed); ok {
				switch k {
				case "name":
					m.Name = v
				case "version":
					m.Version = v
				case "requires-python":
					m.RuntimeVersion = v
				}
			}
		} else if section == "tool.poetry.dependencies" {
			if k, v, ok := splitKV(trimmed); ok {
				m.Dependencies[k] = v
			}
		}
	}
	return m, true
}

func parseCargoTOML(path string) (DepManifest, bool) {
	raw, err := os.ReadFile(path)
	if err != nil {
		return DepManifest{}, false
	}
	m := DepManifest{
		Ecosystem:    "rust",
		File:         "Cargo.toml",
		Dependencies: make(map[string]string),
	}
	section := ""
	for _, line := range strings.Split(strings.ReplaceAll(string(raw), "\r\n", "\n"), "\n") {
		trimmed := strings.TrimSpace(line)
		if trimmed == "" || strings.HasPrefix(trimmed, "#") {
			continue
		}
		if strings.HasPrefix(trimmed, "[") && strings.HasSuffix(trimmed, "]") {
			section = strings.Trim(trimmed, "[]")
			continue
		}
		if section == "package" {
			if k, v, ok := splitKV(trimmed); ok {
				switch k {
				case "name":
					m.Name = v
				case "version":
					m.Version = v
				case "edition":
					m.RuntimeVersion = "edition " + v
				}
			}
		} else if section == "dependencies" {
			if k, v, ok := splitKV(trimmed); ok {
				m.Dependencies[k] = v
			}
		}
	}
	return m, true
}

func splitKV(line string) (string, string, bool) {
	idx := strings.IndexByte(line, '=')
	if idx <= 0 {
		return "", "", false
	}
	k := strings.TrimSpace(line[:idx])
	v := strings.TrimSpace(line[idx+1:])
	v = strings.Trim(v, `"'`)
	return k, v, k != ""
}
