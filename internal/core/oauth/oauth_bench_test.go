package oauth

import (
	"fmt"
	"testing"
	"time"
)

func BenchmarkIPRateLimiterHighCardinality(b *testing.B) {
	lim := newIPRateLimiter(1000, time.Minute)
	ips := make([]string, 320)
	for i := range ips {
		ips[i] = fmt.Sprintf("198.51.100.%d", i)
		lim.allow(ips[i])
	}
	b.ReportAllocs()
	b.ResetTimer()
	for i := 0; i < b.N; i++ {
		lim.allow(ips[i%len(ips)])
	}
}
