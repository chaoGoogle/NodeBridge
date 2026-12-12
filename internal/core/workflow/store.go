// Package workflow 提供跨对话持久化的结构化任务计划（Plan & Progress）与工作区项目记忆（Memory）存储，
// 让远程 Agent 具备分步规划、实时进度回传与经验沉淀能力，并实时推送到本地 Web 控制台。
package workflow

import (
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"sync"
	"time"
)

// StepStatus 表示计划步骤的执行状态。
type StepStatus string

const (
	StepPending    StepStatus = "pending"
	StepInProgress StepStatus = "in_progress"
	StepDone       StepStatus = "done"
	StepFailed     StepStatus = "failed"
	StepSkipped    StepStatus = "skipped"
)

// PlanStep 表示执行计划中的单个步骤。
type PlanStep struct {
	ID        string     `json:"id"`
	Title     string     `json:"title"`
	Status    StepStatus `json:"status"`
	Note      string     `json:"note,omitempty"`
	UpdatedAt time.Time  `json:"updated_at,omitempty"`
}

// Plan 表示当前活跃的结构化工程执行计划与进度汇总。
type Plan struct {
	Goal        string     `json:"goal"`
	WorkspaceID string     `json:"workspace_id,omitempty"`
	ClientName  string     `json:"client_name,omitempty"`
	Steps       []PlanStep `json:"steps"`
	DoneCount   int        `json:"done_count"`
	TotalCount  int        `json:"total_count"`
	Percent     int        `json:"percent"`
	UpdatedAt   time.Time  `json:"updated_at"`
}

// MemoryEntry 表示按工作区沉淀的单条结构化项目记忆。
type MemoryEntry struct {
	WorkspaceID string    `json:"workspace_id"`
	Key         string    `json:"key"`
	Category    string    `json:"category,omitempty"` // architecture | build | convention | pitfall | note
	Content     string    `json:"content"`
	UpdatedAt   time.Time `json:"updated_at"`
}

// Store 线程安全地管理 Plan 与 Memory 的内存状态与本地 JSON 持久化。
type Store struct {
	mu       sync.RWMutex
	dataDir  string
	plan     *Plan
	memories map[string]map[string]MemoryEntry // workspace_id -> key -> entry
	onChange func(eventType string, payload any)
}

// NewStore 初始化工作流状态存储并加载历史持久化文件。
func NewStore(dataDir string, onChange func(eventType string, payload any)) (*Store, error) {
	if strings.TrimSpace(dataDir) != "" {
		if err := os.MkdirAll(dataDir, 0o700); err != nil {
			return nil, fmt.Errorf("创建工作流存储目录失败: %w", err)
		}
	}
	s := &Store{
		dataDir:  dataDir,
		memories: make(map[string]map[string]MemoryEntry),
		onChange: onChange,
	}
	s.loadLocked()
	return s, nil
}

// SetPlan 更新完整执行计划（最多 30 个步骤），计算进度百分比并持久化。
func (s *Store) SetPlan(goal, workspaceID, clientName string, steps []PlanStep) (Plan, error) {
	goal = strings.TrimSpace(goal)
	if goal == "" && len(steps) == 0 {
		return Plan{}, errors.New("goal 与 steps 不能同时为空")
	}
	if len(steps) > 30 {
		return Plan{}, errors.New("单次计划最多包含 30 个步骤")
	}

	now := time.Now().UTC()
	normSteps := make([]PlanStep, 0, len(steps))
	done := 0
	for i, st := range steps {
		title := strings.TrimSpace(st.Title)
		if title == "" {
			return Plan{}, fmt.Errorf("第 %d 个步骤的 title 不能为空", i+1)
		}
		id := strings.TrimSpace(st.ID)
		if id == "" {
			id = fmt.Sprintf("step-%d", i+1)
		}
		status := normalizeStepStatus(st.Status)
		if status == StepDone || status == StepSkipped {
			done++
		}
		normSteps = append(normSteps, PlanStep{
			ID:        id,
			Title:     title,
			Status:    status,
			Note:      strings.TrimSpace(st.Note),
			UpdatedAt: now,
		})
	}

	pct := 0
	if len(normSteps) > 0 {
		pct = (done * 100) / len(normSteps)
	}

	p := Plan{
		Goal:        goal,
		WorkspaceID: strings.TrimSpace(workspaceID),
		ClientName:  strings.TrimSpace(clientName),
		Steps:       normSteps,
		DoneCount:   done,
		TotalCount:  len(normSteps),
		Percent:     pct,
		UpdatedAt:   now,
	}

	s.mu.Lock()
	s.plan = &p
	_ = s.savePlanLocked()
	cb := s.onChange
	s.mu.Unlock()

	if cb != nil {
		cb("plan_updated", p)
	}
	return p, nil
}

// GetPlan 返回当前执行计划副本（若尚未创建则返回 nil）。
func (s *Store) GetPlan() *Plan {
	s.mu.RLock()
	defer s.mu.RUnlock()
	if s.plan == nil {
		return nil
	}
	cp := *s.plan
	cp.Steps = append([]PlanStep(nil), s.plan.Steps...)
	return &cp
}

// ClearPlan 清空当前执行计划。
func (s *Store) ClearPlan() {
	s.mu.Lock()
	s.plan = nil
	if s.dataDir != "" {
		_ = os.Remove(filepath.Join(s.dataDir, "plan.json"))
	}
	cb := s.onChange
	s.mu.Unlock()
	if cb != nil {
		cb("plan_updated", nil)
	}
}

// SaveMemory 写入或更新指定工作区的一条结构化项目记忆。
func (s *Store) SaveMemory(workspaceID, key, category, content string) (MemoryEntry, error) {
	ws := strings.TrimSpace(workspaceID)
	if ws == "" {
		ws = "default"
	}
	k := strings.TrimSpace(key)
	if k == "" {
		return MemoryEntry{}, errors.New("记忆 key 不能为空")
	}
	c := strings.TrimSpace(content)
	if c == "" {
		return MemoryEntry{}, errors.New("记忆 content 不能为空")
	}
	if len(c) > 8192 {
		return MemoryEntry{}, errors.New("单条记忆内容不能超过 8KB")
	}
	cat := strings.TrimSpace(category)
	if cat == "" {
		cat = "note"
	}

	entry := MemoryEntry{
		WorkspaceID: ws,
		Key:         k,
		Category:    cat,
		Content:     c,
		UpdatedAt:   time.Now().UTC(),
	}

	s.mu.Lock()
	if s.memories[ws] == nil {
		s.memories[ws] = make(map[string]MemoryEntry)
	}
	s.memories[ws][k] = entry
	_ = s.saveMemoryLocked()
	all := s.listMemoriesLocked("")
	cb := s.onChange
	s.mu.Unlock()

	if cb != nil {
		cb("memory_updated", all)
	}
	return entry, nil
}

// DeleteMemory 删除指定工作区的一条记忆。
func (s *Store) DeleteMemory(workspaceID, key string) bool {
	ws := strings.TrimSpace(workspaceID)
	if ws == "" {
		ws = "default"
	}
	k := strings.TrimSpace(key)
	s.mu.Lock()
	bucket := s.memories[ws]
	if bucket == nil {
		s.mu.Unlock()
		return false
	}
	if _, ok := bucket[k]; !ok {
		s.mu.Unlock()
		return false
	}
	delete(bucket, k)
	if len(bucket) == 0 {
		delete(s.memories, ws)
	}
	_ = s.saveMemoryLocked()
	all := s.listMemoriesLocked("")
	cb := s.onChange
	s.mu.Unlock()

	if cb != nil {
		cb("memory_updated", all)
	}
	return true
}

// ListMemories 列出指定工作区（或全部工作区，当 workspaceID 为空时）的记忆条目。
func (s *Store) ListMemories(workspaceID string) []MemoryEntry {
	s.mu.RLock()
	defer s.mu.RUnlock()
	return s.listMemoriesLocked(strings.TrimSpace(workspaceID))
}

func (s *Store) listMemoriesLocked(ws string) []MemoryEntry {
	out := make([]MemoryEntry, 0)
	if ws != "" {
		for _, entry := range s.memories[ws] {
			out = append(out, entry)
		}
	} else {
		for _, bucket := range s.memories {
			for _, entry := range bucket {
				out = append(out, entry)
			}
		}
	}
	sort.Slice(out, func(i, j int) bool {
		if out[i].WorkspaceID != out[j].WorkspaceID {
			return out[i].WorkspaceID < out[j].WorkspaceID
		}
		return out[i].Key < out[j].Key
	})
	return out
}

func normalizeStepStatus(st StepStatus) StepStatus {
	switch StepStatus(strings.ToLower(strings.TrimSpace(string(st)))) {
	case StepInProgress:
		return StepInProgress
	case StepDone:
		return StepDone
	case StepFailed:
		return StepFailed
	case StepSkipped:
		return StepSkipped
	default:
		return StepPending
	}
}

func (s *Store) loadLocked() {
	if s.dataDir == "" {
		return
	}
	if raw, err := os.ReadFile(filepath.Join(s.dataDir, "plan.json")); err == nil {
		var p Plan
		if json.Unmarshal(raw, &p) == nil && (p.Goal != "" || len(p.Steps) > 0) {
			s.plan = &p
		}
	}
	if raw, err := os.ReadFile(filepath.Join(s.dataDir, "memory.json")); err == nil {
		var entries []MemoryEntry
		if json.Unmarshal(raw, &entries) == nil {
			for _, e := range entries {
				if e.WorkspaceID == "" || e.Key == "" {
					continue
				}
				if s.memories[e.WorkspaceID] == nil {
					s.memories[e.WorkspaceID] = make(map[string]MemoryEntry)
				}
				s.memories[e.WorkspaceID][e.Key] = e
			}
		}
	}
}

func (s *Store) savePlanLocked() error {
	if s.dataDir == "" || s.plan == nil {
		return nil
	}
	raw, err := json.MarshalIndent(s.plan, "", "  ")
	if err != nil {
		return err
	}
	return writeAtomicFile(filepath.Join(s.dataDir, "plan.json"), raw, 0o600)
}

func (s *Store) saveMemoryLocked() error {
	if s.dataDir == "" {
		return nil
	}
	raw, err := json.MarshalIndent(s.listMemoriesLocked(""), "", "  ")
	if err != nil {
		return err
	}
	return writeAtomicFile(filepath.Join(s.dataDir, "memory.json"), raw, 0o600)
}

func writeAtomicFile(target string, data []byte, perm os.FileMode) error {
	dir := filepath.Dir(target)
	f, err := os.CreateTemp(dir, ".tmp-*")
	if err != nil {
		return err
	}
	tmpPath := f.Name()
	cleanup := true
	defer func() {
		if cleanup {
			_ = os.Remove(tmpPath)
		}
	}()
	if err := f.Chmod(perm); err != nil {
		_ = f.Close()
		return err
	}
	if _, err := f.Write(data); err != nil {
		_ = f.Close()
		return err
	}
	if err := f.Sync(); err != nil {
		_ = f.Close()
		return err
	}
	if err := f.Close(); err != nil {
		return err
	}
	if err := os.Rename(tmpPath, target); err != nil {
		if wErr := os.WriteFile(target, data, perm); wErr != nil {
			return wErr
		}
		return nil
	}
	cleanup = false
	return nil
}
