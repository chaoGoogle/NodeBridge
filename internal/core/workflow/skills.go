package workflow

import (
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
	"time"
)

// SkillSummary 表示技能库列表中的单条技能摘要（对应 Hermes 的 Procedural Memory / SKILL.md）。
type SkillSummary struct {
	Name        string    `json:"name"`
	Description string    `json:"description"`
	Tags        []string  `json:"tags,omitempty"`
	UpdatedAt   time.Time `json:"updated_at"`
}

// SkillDetail 表示单个技能的完整内容。
type SkillDetail struct {
	SkillSummary
	Content string `json:"content"`
	Path    string `json:"path,omitempty"`
}

var validSkillNameRe = regexp.MustCompile(`^[a-z0-9][a-z0-9_-]{0,63}$`)

func normalizeSkillName(raw string) (string, error) {
	s := strings.ToLower(strings.TrimSpace(raw))
	s = strings.ReplaceAll(s, " ", "-")
	if !validSkillNameRe.MatchString(s) {
		return "", fmt.Errorf("非法的技能名称 %q（仅允许小写字母、数字、连字符和下划线，长度 1-64）", raw)
	}
	return s, nil
}

func (s *Store) skillsDir() string {
	if s.dataDir == "" {
		return ""
	}
	return filepath.Join(s.dataDir, "skills")
}

// SaveSkill 将可复用的工程步骤 SOP 沉淀为标准 `data/skills/<name>/SKILL.md`。
func (s *Store) SaveSkill(name, description string, tags []string, content string) (SkillDetail, error) {
	slug, err := normalizeSkillName(name)
	if err != nil {
		return SkillDetail{}, err
	}
	desc := strings.TrimSpace(description)
	if desc == "" {
		return SkillDetail{}, errors.New("技能 description 不能为空")
	}
	body := strings.TrimSpace(content)
	if body == "" {
		return SkillDetail{}, errors.New("技能 content 不能为空")
	}
	if len(body) > 32*1024 {
		return SkillDetail{}, errors.New("单个技能内容不能超过 32KB")
	}
	baseDir := s.skillsDir()
	if baseDir == "" {
		return SkillDetail{}, errors.New("当前存储为纯内存模式，未配置 data_dir")
	}

	cleanTags := make([]string, 0, len(tags))
	for _, t := range tags {
		if tt := strings.TrimSpace(t); tt != "" {
			cleanTags = append(cleanTags, tt)
		}
	}

	var md strings.Builder
	md.WriteString("---\n")
	md.WriteString("name: " + slug + "\n")
	md.WriteString("description: " + strings.ReplaceAll(desc, "\n", " ") + "\n")
	if len(cleanTags) > 0 {
		md.WriteString("tags: [" + strings.Join(cleanTags, ", ") + "]\n")
	}
	md.WriteString("---\n\n")
	md.WriteString(body)
	md.WriteString("\n")

	skillDir := filepath.Join(baseDir, slug)
	skillFile := filepath.Join(skillDir, "SKILL.md")

	s.mu.Lock()
	if err := os.MkdirAll(skillDir, 0o700); err != nil {
		s.mu.Unlock()
		return SkillDetail{}, fmt.Errorf("创建技能目录失败: %w", err)
	}
	if err := os.WriteFile(skillFile, []byte(md.String()), 0o600); err != nil {
		s.mu.Unlock()
		return SkillDetail{}, fmt.Errorf("写入 SKILL.md 失败: %w", err)
	}
	list := s.listSkillsLocked()
	cb := s.onChange
	s.mu.Unlock()

	if cb != nil {
		cb("skills_updated", list)
	}
	return SkillDetail{
		SkillSummary: SkillSummary{
			Name:        slug,
			Description: desc,
			Tags:        cleanTags,
			UpdatedAt:   time.Now().UTC(),
		},
		Content: body,
		Path:    filepath.ToSlash(skillFile),
	}, nil
}

// ListSkills 列出 `data/skills/*/SKILL.md` 中的全部技能摘要。
func (s *Store) ListSkills() []SkillSummary {
	s.mu.RLock()
	defer s.mu.RUnlock()
	return s.listSkillsLocked()
}

func (s *Store) listSkillsLocked() []SkillSummary {
	baseDir := s.skillsDir()
	if baseDir == "" {
		return []SkillSummary{}
	}
	entries, err := os.ReadDir(baseDir)
	if err != nil {
		return []SkillSummary{}
	}
	out := make([]SkillSummary, 0, len(entries))
	for _, e := range entries {
		if !e.IsDir() {
			continue
		}
		skillFile := filepath.Join(baseDir, e.Name(), "SKILL.md")
		fi, err := os.Stat(skillFile)
		if err != nil || fi.IsDir() {
			continue
		}
		raw, err := os.ReadFile(skillFile)
		if err != nil {
			continue
		}
		meta, _ := parseSkillMarkdown(e.Name(), string(raw))
		meta.UpdatedAt = fi.ModTime().UTC()
		out = append(out, meta)
	}
	sort.Slice(out, func(i, j int) bool {
		return out[i].Name < out[j].Name
	})
	return out
}

// GetSkill 读取单个技能的完整正文与元数据。
func (s *Store) GetSkill(name string) (*SkillDetail, error) {
	slug, err := normalizeSkillName(name)
	if err != nil {
		return nil, err
	}
	baseDir := s.skillsDir()
	if baseDir == "" {
		return nil, errors.New("未配置 data_dir")
	}
	skillFile := filepath.Join(baseDir, slug, "SKILL.md")
	s.mu.RLock()
	fi, err := os.Stat(skillFile)
	if err != nil {
		s.mu.RUnlock()
		return nil, fmt.Errorf("未找到技能 %q", slug)
	}
	raw, err := os.ReadFile(skillFile)
	s.mu.RUnlock()
	if err != nil {
		return nil, err
	}
	meta, body := parseSkillMarkdown(slug, string(raw))
	meta.UpdatedAt = fi.ModTime().UTC()
	return &SkillDetail{
		SkillSummary: meta,
		Content:      body,
		Path:         filepath.ToSlash(skillFile),
	}, nil
}

// DeleteSkill 删除指定技能目录。
func (s *Store) DeleteSkill(name string) (bool, error) {
	slug, err := normalizeSkillName(name)
	if err != nil {
		return false, err
	}
	baseDir := s.skillsDir()
	if baseDir == "" {
		return false, nil
	}
	skillDir := filepath.Join(baseDir, slug)
	s.mu.Lock()
	if _, err := os.Stat(skillDir); err != nil {
		s.mu.Unlock()
		return false, nil
	}
	if err := os.RemoveAll(skillDir); err != nil {
		s.mu.Unlock()
		return false, err
	}
	list := s.listSkillsLocked()
	cb := s.onChange
	s.mu.Unlock()

	if cb != nil {
		cb("skills_updated", list)
	}
	return true, nil
}

func parseSkillMarkdown(fallbackName, raw string) (SkillSummary, string) {
	meta := SkillSummary{Name: fallbackName}
	norm := strings.ReplaceAll(raw, "\r\n", "\n")
	if !strings.HasPrefix(norm, "---\n") {
		return meta, strings.TrimSpace(norm)
	}
	rest := norm[4:]
	endIdx := strings.Index(rest, "\n---\n")
	if endIdx < 0 {
		return meta, strings.TrimSpace(norm)
	}
	front := rest[:endIdx]
	body := strings.TrimSpace(rest[endIdx+5:])
	for _, line := range strings.Split(front, "\n") {
		parts := strings.SplitN(line, ":", 2)
		if len(parts) != 2 {
			continue
		}
		k := strings.ToLower(strings.TrimSpace(parts[0]))
		v := strings.TrimSpace(parts[1])
		switch k {
		case "name":
			if v != "" {
				meta.Name = v
			}
		case "description":
			meta.Description = v
		case "tags":
			v = strings.Trim(v, "[]")
			for _, t := range strings.Split(v, ",") {
				if tt := strings.TrimSpace(t); tt != "" {
					meta.Tags = append(meta.Tags, tt)
				}
			}
		}
	}
	return meta, body
}
