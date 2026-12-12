package filesystem

import (
	"fmt"
	"go/ast"
	"go/parser"
	"go/token"
	"path/filepath"
	"regexp"
	"strings"
)

// OutlineSymbol 表示源码或文档中的结构化符号条目（函数、类型、方法、类、Markdown 标题等）。
type OutlineSymbol struct {
	Kind      string `json:"kind"` // func | method | struct | interface | type | class | heading | export
	Name      string `json:"name"`
	StartLine int    `json:"start_line"`
	EndLine   int    `json:"end_line,omitempty"`
}

// OutlineResult 表示 workspace.outline 的返回结果。
type OutlineResult struct {
	Source      string          `json:"source"`
	WorkspaceID string          `json:"workspace_id"`
	Path        string          `json:"path"`
	Language    string          `json:"language"`
	TotalLines  int             `json:"total_lines"`
	Symbols     []OutlineSymbol `json:"symbols"`
}

// Outline 提取授权工作区内单个源码或 Markdown 文件的符号与行号大纲，辅助 Agent 精准按行读取而非整文件盲读。
func (m *Manager) Outline(workspaceID, targetPath string) (*OutlineResult, error) {
	resolved, err := m.Resolve(workspaceID, targetPath, false)
	if err != nil {
		return nil, err
	}
	raw, err := readBoundedRegularFile(resolved.AbsPath)
	if err != nil {
		return nil, err
	}
	text := strings.ReplaceAll(string(raw), "\r\n", "\n")
	lines := strings.Split(text, "\n")
	ext := strings.ToLower(filepath.Ext(resolved.AbsPath))

	var (
		lang    string
		symbols []OutlineSymbol
	)
	switch ext {
	case ".go":
		lang = "go"
		symbols = extractGoOutline(resolved.RelPath, text)
	case ".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".vue", ".svelte":
		lang = strings.TrimPrefix(ext, ".")
		symbols = extractJSOutline(lines)
	case ".py":
		lang = "python"
		symbols = extractPythonOutline(lines)
	case ".rs":
		lang = "rust"
		symbols = extractRustOutline(lines)
	case ".java", ".kt", ".cs":
		lang = strings.TrimPrefix(ext, ".")
		symbols = extractJavaLikeOutline(lines)
	case ".md", ".markdown":
		lang = "markdown"
		symbols = extractMarkdownOutline(lines)
	default:
		lang = strings.TrimPrefix(ext, ".")
		if lang == "" {
			lang = "text"
		}
		symbols = extractJSOutline(lines)
	}
	if symbols == nil {
		symbols = []OutlineSymbol{}
	}
	return &OutlineResult{
		Source:      "local_workspace_outline",
		WorkspaceID: resolved.Workspace.ID,
		Path:        resolved.RelPath,
		Language:    lang,
		TotalLines:  len(lines),
		Symbols:     symbols,
	}, nil
}

func extractGoOutline(filename, src string) []OutlineSymbol {
	fset := token.NewFileSet()
	file, err := parser.ParseFile(fset, filename, src, 0)
	if err != nil || file == nil {
		return nil
	}
	out := make([]OutlineSymbol, 0, len(file.Decls))
	for _, decl := range file.Decls {
		switch d := decl.(type) {
		case *ast.FuncDecl:
			start := fset.Position(d.Pos()).Line
			end := fset.Position(d.End()).Line
			kind := "func"
			name := d.Name.Name
			if d.Recv != nil && len(d.Recv.List) > 0 {
				kind = "method"
				name = fmt.Sprintf("(%s) %s", exprTypeName(d.Recv.List[0].Type), d.Name.Name)
			}
			out = append(out, OutlineSymbol{Kind: kind, Name: name, StartLine: start, EndLine: end})
		case *ast.GenDecl:
			if d.Tok != token.TYPE {
				continue
			}
			for _, spec := range d.Specs {
				ts, ok := spec.(*ast.TypeSpec)
				if !ok {
					continue
				}
				kind := "type"
				switch ts.Type.(type) {
				case *ast.StructType:
					kind = "struct"
				case *ast.InterfaceType:
					kind = "interface"
				}
				out = append(out, OutlineSymbol{
					Kind:      kind,
					Name:      ts.Name.Name,
					StartLine: fset.Position(ts.Pos()).Line,
					EndLine:   fset.Position(ts.End()).Line,
				})
			}
		}
	}
	return out
}

func exprTypeName(e ast.Expr) string {
	switch t := e.(type) {
	case *ast.Ident:
		return t.Name
	case *ast.StarExpr:
		return "*" + exprTypeName(t.X)
	case *ast.IndexExpr:
		return exprTypeName(t.X)
	default:
		return "T"
	}
}

var (
	reJSFunc   = regexp.MustCompile(`^\s*(?:export\s+)?(?:default\s+)?(?:async\s+)?function\s+([A-Za-z_$][A-Za-z0-9_$]*)`)
	reJSClass  = regexp.MustCompile(`^\s*(?:export\s+)?(?:default\s+)?(?:abstract\s+)?class\s+([A-Za-z_$][A-Za-z0-9_$]*)`)
	reJSArrow  = regexp.MustCompile(`^\s*(?:export\s+)?(?:const|let|var)\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*=\s*(?:async\s*)?(?:\([^)]*\)|[A-Za-z_$][A-Za-z0-9_$]*)\s*=>`)
	reTSIface  = regexp.MustCompile(`^\s*(?:export\s+)?(?:interface|type|enum)\s+([A-Za-z_$][A-Za-z0-9_$]*)`)
	rePyDef    = regexp.MustCompile(`^(\s*)(?:async\s+)?def\s+([A-Za-z_][A-Za-z0-9_]*)`)
	rePyClass  = regexp.MustCompile(`^(\s*)class\s+([A-Za-z_][A-Za-z0-9_]*)`)
	reRustItem = regexp.MustCompile(`^\s*(?:pub(?:\([^)]*\))?\s+)?(?:async\s+)?(fn|struct|enum|trait|impl)\s+([A-Za-z_][A-Za-z0-9_<>:]*)`)
	reJavaItem = regexp.MustCompile(`^\s*(?:public|private|protected|static|final|abstract|override|async|\s)*(class|interface|enum|record)\s+([A-Za-z_][A-Za-z0-9_]*)`)
	reMdHead   = regexp.MustCompile(`^(#{1,6})\s+(.+?)\s*#*$`)
)

func extractJSOutline(lines []string) []OutlineSymbol {
	out := make([]OutlineSymbol, 0)
	for i, line := range lines {
		ln := i + 1
		switch {
		case reJSClass.MatchString(line):
			m := reJSClass.FindStringSubmatch(line)
			out = append(out, OutlineSymbol{Kind: "class", Name: m[1], StartLine: ln})
		case reJSFunc.MatchString(line):
			m := reJSFunc.FindStringSubmatch(line)
			out = append(out, OutlineSymbol{Kind: "func", Name: m[1], StartLine: ln})
		case reJSArrow.MatchString(line):
			m := reJSArrow.FindStringSubmatch(line)
			out = append(out, OutlineSymbol{Kind: "func", Name: m[1], StartLine: ln})
		case reTSIface.MatchString(line):
			m := reTSIface.FindStringSubmatch(line)
			out = append(out, OutlineSymbol{Kind: "type", Name: m[1], StartLine: ln})
		}
	}
	return out
}

func extractPythonOutline(lines []string) []OutlineSymbol {
	out := make([]OutlineSymbol, 0)
	for i, line := range lines {
		ln := i + 1
		if m := rePyClass.FindStringSubmatch(line); m != nil {
			out = append(out, OutlineSymbol{Kind: "class", Name: m[2], StartLine: ln})
		} else if m := rePyDef.FindStringSubmatch(line); m != nil {
			kind := "func"
			if len(m[1]) > 0 {
				kind = "method"
			}
			out = append(out, OutlineSymbol{Kind: kind, Name: m[2], StartLine: ln})
		}
	}
	return out
}

func extractRustOutline(lines []string) []OutlineSymbol {
	out := make([]OutlineSymbol, 0)
	for i, line := range lines {
		if m := reRustItem.FindStringSubmatch(line); m != nil {
			out = append(out, OutlineSymbol{Kind: m[1], Name: m[2], StartLine: i + 1})
		}
	}
	return out
}

func extractJavaLikeOutline(lines []string) []OutlineSymbol {
	out := make([]OutlineSymbol, 0)
	for i, line := range lines {
		if m := reJavaItem.FindStringSubmatch(line); m != nil {
			out = append(out, OutlineSymbol{Kind: m[1], Name: m[2], StartLine: i + 1})
		}
	}
	return out
}

func extractMarkdownOutline(lines []string) []OutlineSymbol {
	out := make([]OutlineSymbol, 0)
	inCode := false
	for i, line := range lines {
		trimmed := strings.TrimSpace(line)
		if strings.HasPrefix(trimmed, "```") {
			inCode = !inCode
			continue
		}
		if inCode {
			continue
		}
		if m := reMdHead.FindStringSubmatch(line); m != nil {
			out = append(out, OutlineSymbol{Kind: fmt.Sprintf("h%d", len(m[1])), Name: strings.TrimSpace(m[2]), StartLine: i + 1})
		}
	}
	return out
}
