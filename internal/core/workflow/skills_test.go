package workflow

import "testing"

func TestSkillsLifecycle(t *testing.T) {
	st, err := NewStore(t.TempDir(), nil)
	if err != nil {
		t.Fatal(err)
	}

	saved, err := st.SaveSkill("go-release-check", "Go 项目发版前标准自检流程", []string{"go", "ci"}, "1. 运行 go vet ./...\n2. 运行 go test -p 4 ./...")
	if err != nil {
		t.Fatalf("SaveSkill failed: %v", err)
	}
	if saved.Name != "go-release-check" || len(saved.Tags) != 2 {
		t.Fatalf("unexpected saved skill: %+v", saved)
	}

	list := st.ListSkills()
	if len(list) != 1 || list[0].Description != "Go 项目发版前标准自检流程" {
		t.Fatalf("unexpected skills list: %+v", list)
	}

	got, err := st.GetSkill("go-release-check")
	if err != nil || got.Content == "" {
		t.Fatalf("GetSkill failed: err=%v got=%+v", err, got)
	}

	ok, err := st.DeleteSkill("go-release-check")
	if err != nil || !ok || len(st.ListSkills()) != 0 {
		t.Fatalf("DeleteSkill failed: ok=%v err=%v", ok, err)
	}
}
