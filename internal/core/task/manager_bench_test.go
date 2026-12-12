package task

import (
	"bytes"
	"testing"
)

func BenchmarkCappedBufferWriteLines(b *testing.B) {
	chunk := bytes.Repeat([]byte("2026-12-12 INFO worker processed job id=98231 latency=4ms status=ok\n"), 50)
	b.ReportAllocs()
	b.ResetTimer()
	for i := 0; i < b.N; i++ {
		buf := newCappedBuffer(256*1024, nil)
		for j := 0; j < 20; j++ {
			_, _ = buf.Write(chunk)
		}
		buf.Flush()
	}
}
