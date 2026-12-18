// Package cache 提供线程安全、支持 TTL 与工作区命名空间自动失效的有界内存缓存，
// 用于加速高频只读 MCP 工具（如 workspace.repo_map、workspace.outline、project.deps、git.status），
// 并在文件或 Git 写操作后自动失效受影响工作区的缓存条目，降低大模型重复 Token 消耗。
package cache

import (
	"container/list"
	"sync"
	"time"
)

// Stats 描述缓存运行期观测指标，用于 MCP 工具 cache.stats 与 Web 控制台实时展示。
type Stats struct {
	Entries       int            `json:"entries"`
	MaxEntries    int            `json:"max_entries"`
	Hits          uint64         `json:"hits"`
	Misses        uint64         `json:"misses"`
	Evictions     uint64         `json:"evictions"`
	Invalidations uint64         `json:"invalidations"`
	HitRate       float64        `json:"hit_rate"`
	Namespaces    map[string]int `json:"namespaces"`
	UpdatedAt     time.Time      `json:"updated_at"`
}

type cacheEntry struct {
	key       string
	namespace string
	value     any
	expiresAt time.Time
}

// Cache 是一个线程安全、支持按工作区命名空间批量失效的 LRU + TTL 缓存。
type Cache struct {
	mu            sync.Mutex
	maxEntries    int
	items         map[string]*list.Element
	lru           *list.List
	hits          uint64
	misses        uint64
	evictions     uint64
	invalidations uint64
	updatedAt     time.Time
	onChange      func(eventType string, payload any)
}

// New 创建一个最大容量为 maxEntries 的有界缓存（默认 512）。
func New(maxEntries int, onChange func(eventType string, payload any)) *Cache {
	if maxEntries <= 0 {
		maxEntries = 512
	}
	return &Cache{
		maxEntries: maxEntries,
		items:      make(map[string]*list.Element, maxEntries),
		lru:        list.New(),
		updatedAt:  time.Now(),
		onChange:   onChange,
	}
}

// Get 读取指定 key 的缓存值；若不存在或已过期则返回 (nil, false)。
func (c *Cache) Get(key string) (any, bool) {
	if c == nil || key == "" {
		return nil, false
	}
	now := time.Now()
	c.mu.Lock()

	elem, ok := c.items[key]
	if !ok {
		c.misses++
		c.mu.Unlock()
		return nil, false
	}
	ent := elem.Value.(*cacheEntry)
	if !ent.expiresAt.IsZero() && now.After(ent.expiresAt) {
		c.removeElementLocked(elem)
		c.misses++
		c.evictions++
		c.updatedAt = now
		cb := c.onChange
		c.mu.Unlock()
		if cb != nil {
			cb("cache_updated", map[string]any{"action": "expire", "key": key})
		}
		return nil, false
	}
	c.lru.MoveToFront(elem)
	c.hits++
	val := ent.value
	cb := c.onChange
	c.mu.Unlock()

	if cb != nil {
		cb("cache_updated", map[string]any{"action": "hit", "key": key})
	}
	return val, true
}

// Set 写入缓存条目；ttl <= 0 时默认使用 30 秒。
func (c *Cache) Set(namespace, key string, value any, ttl time.Duration) {
	if c == nil || key == "" {
		return
	}
	if ttl <= 0 {
		ttl = 30 * time.Second
	}
	now := time.Now()
	exp := now.Add(ttl)

	c.mu.Lock()

	if elem, ok := c.items[key]; ok {
		ent := elem.Value.(*cacheEntry)
		ent.namespace = namespace
		ent.value = value
		ent.expiresAt = exp
		c.lru.MoveToFront(elem)
		c.updatedAt = now
		cb := c.onChange
		c.mu.Unlock()
		if cb != nil {
			cb("cache_updated", map[string]any{"action": "set", "namespace": namespace})
		}
		return
	}

	ent := &cacheEntry{
		key:       key,
		namespace: namespace,
		value:     value,
		expiresAt: exp,
	}
	elem := c.lru.PushFront(ent)
	c.items[key] = elem
	c.updatedAt = now

	for c.lru.Len() > c.maxEntries {
		oldest := c.lru.Back()
		if oldest == nil {
			break
		}
		c.removeElementLocked(oldest)
		c.evictions++
	}
	cb := c.onChange
	c.mu.Unlock()

	if cb != nil {
		cb("cache_updated", map[string]any{"action": "set", "namespace": namespace})
	}
}

// InvalidateNamespace 清除指定工作区命名空间下的全部缓存条目，并返回清除数量。
func (c *Cache) InvalidateNamespace(namespace string) int {
	if c == nil || namespace == "" {
		return 0
	}
	c.mu.Lock()
	removed := 0
	for elem := c.lru.Front(); elem != nil; {
		next := elem.Next()
		ent := elem.Value.(*cacheEntry)
		if ent.namespace == namespace {
			c.removeElementLocked(elem)
			removed++
		}
		elem = next
	}
	if removed > 0 {
		c.invalidations += uint64(removed)
		c.updatedAt = time.Now()
	}
	cb := c.onChange
	c.mu.Unlock()

	if removed > 0 && cb != nil {
		cb("cache_updated", map[string]any{"action": "invalidate", "namespace": namespace, "removed": removed})
	}
	return removed
}

// Clear 清空全部缓存条目（保留累计统计或重置当前条目），返回清除的条目数。
func (c *Cache) Clear() int {
	if c == nil {
		return 0
	}
	c.mu.Lock()
	removed := len(c.items)
	c.items = make(map[string]*list.Element, c.maxEntries)
	c.lru.Init()
	if removed > 0 {
		c.invalidations += uint64(removed)
	}
	c.updatedAt = time.Now()
	cb := c.onChange
	c.mu.Unlock()

	if cb != nil {
		cb("cache_updated", map[string]any{"action": "clear", "removed": removed})
	}
	return removed
}

// Stats 返回当前缓存的实时健康与命中率统计，并惰性清理已过期条目。
func (c *Cache) Stats() Stats {
	if c == nil {
		return Stats{Namespaces: map[string]int{}}
	}
	now := time.Now()
	c.mu.Lock()
	defer c.mu.Unlock()

	nsCounts := make(map[string]int)
	for elem := c.lru.Front(); elem != nil; {
		next := elem.Next()
		ent := elem.Value.(*cacheEntry)
		if !ent.expiresAt.IsZero() && now.After(ent.expiresAt) {
			c.removeElementLocked(elem)
			c.evictions++
			elem = next
			continue
		}
		ns := ent.namespace
		if ns == "" {
			ns = "_global"
		}
		nsCounts[ns]++
		elem = next
	}

	total := c.hits + c.misses
	hitRate := 0.0
	if total > 0 {
		hitRate = float64(c.hits) * 100.0 / float64(total)
	}

	return Stats{
		Entries:       len(c.items),
		MaxEntries:    c.maxEntries,
		Hits:          c.hits,
		Misses:        c.misses,
		Evictions:     c.evictions,
		Invalidations: c.invalidations,
		HitRate:       hitRate,
		Namespaces:    nsCounts,
		UpdatedAt:     c.updatedAt,
	}
}

func (c *Cache) removeElementLocked(elem *list.Element) {
	ent := elem.Value.(*cacheEntry)
	delete(c.items, ent.key)
	c.lru.Remove(elem)
}
