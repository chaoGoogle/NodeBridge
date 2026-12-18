package cache

import (
	"fmt"
	"sync"
	"testing"
	"time"
)

func TestCacheBasicAndTTL(t *testing.T) {
	c := New(16, nil)

	if _, ok := c.Get("missing"); ok {
		t.Fatal("expected miss on empty cache")
	}

	c.Set("ws1", "k1", "v1", 80*time.Millisecond)
	val, ok := c.Get("k1")
	if !ok || val != "v1" {
		t.Fatalf("expected hit v1, got (%v, %v)", val, ok)
	}

	st := c.Stats()
	if st.Hits != 1 || st.Misses != 1 || st.Entries != 1 {
		t.Fatalf("unexpected stats: %+v", st)
	}
	if st.HitRate < 49.9 || st.HitRate > 50.1 {
		t.Fatalf("expected ~50%% hit rate, got %f", st.HitRate)
	}

	time.Sleep(100 * time.Millisecond)
	if _, ok := c.Get("k1"); ok {
		t.Fatal("expected entry to expire after TTL")
	}
}

func TestCacheLRUEvictionAndNamespaceInvalidation(t *testing.T) {
	var events int
	c := New(2, func(eventType string, payload any) {
		if eventType == "cache_updated" {
			events++
		}
	})

	c.Set("ws1", "k1", 1, time.Minute)
	c.Set("ws1", "k2", 2, time.Minute)
	// Touch k1 so k2 becomes least recently used
	if _, ok := c.Get("k1"); !ok {
		t.Fatal("expected k1 hit")
	}
	c.Set("ws2", "k3", 3, time.Minute)

	if _, ok := c.Get("k2"); ok {
		t.Fatal("expected k2 to be evicted by LRU")
	}
	if _, ok := c.Get("k1"); !ok {
		t.Fatal("expected k1 to remain")
	}
	if _, ok := c.Get("k3"); !ok {
		t.Fatal("expected k3 to remain")
	}

	removed := c.InvalidateNamespace("ws1")
	if removed != 1 {
		t.Fatalf("expected 1 entry removed for ws1, got %d", removed)
	}
	if _, ok := c.Get("k1"); ok {
		t.Fatal("expected k1 invalidated")
	}
	if _, ok := c.Get("k3"); !ok {
		t.Fatal("expected ws2 k3 unaffected")
	}

	cleared := c.Clear()
	if cleared != 1 {
		t.Fatalf("expected 1 entry cleared, got %d", cleared)
	}
	if events < 2 {
		t.Fatalf("expected at least 2 change callbacks, got %d", events)
	}
}

func TestCacheConcurrentAccess(t *testing.T) {
	c := New(64, nil)
	var wg sync.WaitGroup
	for i := 0; i < 8; i++ {
		wg.Add(1)
		go func(id int) {
			defer wg.Done()
			for j := 0; j < 100; j++ {
				key := fmt.Sprintf("k-%d-%d", id, j%20)
				c.Set("ws", key, j, time.Second)
				_, _ = c.Get(key)
				if j%25 == 0 {
					_ = c.Stats()
				}
			}
		}(i)
	}
	wg.Wait()
	if c.Stats().Entries > 64 {
		t.Fatalf("entries exceeded maxEntries: %d", c.Stats().Entries)
	}
}

func TestCacheOnChangeFiresOnSetAndHit(t *testing.T) {
	var actions []string
	c := New(16, func(eventType string, payload any) {
		if eventType != "cache_updated" {
			return
		}
		if m, ok := payload.(map[string]any); ok {
			if act, ok := m["action"].(string); ok {
				actions = append(actions, act)
			}
		}
	})

	c.Set("default", "k1", "v1", time.Minute)
	if _, ok := c.Get("k1"); !ok {
		t.Fatal("expected hit on k1")
	}
	if len(actions) != 2 || actions[0] != "set" || actions[1] != "hit" {
		t.Fatalf("expected [set hit] callbacks, got %v", actions)
	}
}
