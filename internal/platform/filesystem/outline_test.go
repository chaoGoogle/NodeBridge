package filesystem

import (
	"os"
	"path/filepath"
	"testing"

	"nodebridge/internal/config"
)

func TestOutlineGoAndMarkdown(t *testing.T) {
	dir := t.TempDir()
	goSrc := `package demo

type Server struct {
	Addr string
}

func NewServer() *Server {
	return &Server{}
}

func (s *Server) Start() error {
	return nil
}
`
	if err := os.WriteFile(filepath.Join(dir, "server.go"), []byte(goSrc), 0o644); err != nil {
		t.Fatal(err)
	}
	mdSrc := "# Title\n\n## Section A\n```bash\n# not a heading\n```\n### Sub\n"
	if err := os.WriteFile(filepath.Join(dir, "README.md"), []byte(mdSrc), 0o644); err != nil {
		t.Fatal(err)
	}

	mgr, err := NewManager([]config.WorkspaceConfig{{ID: "default", Root: dir}}, nil)
	if err != nil {
		t.Fatal(err)
	}

	goRes, err := mgr.Outline("default", "server.go")
	if err != nil {
		t.Fatal(err)
	}
	if goRes.Language != "go" || len(goRes.Symbols) != 3 {
		t.Fatalf("unexpected go outline: %+v", goRes)
	}
	if goRes.Symbols[0].Kind != "struct" || goRes.Symbols[1].Kind != "func" || goRes.Symbols[2].Kind != "method" {
		t.Fatalf("unexpected go symbol kinds: %+v", goRes.Symbols)
	}

	mdRes, err := mgr.Outline("default", "README.md")
	if err != nil {
		t.Fatal(err)
	}
	if len(mdRes.Symbols) != 3 || mdRes.Symbols[0].Name != "Title" || mdRes.Symbols[2].Kind != "h3" {
		t.Fatalf("unexpected markdown outline: %+v", mdRes)
	}
}
