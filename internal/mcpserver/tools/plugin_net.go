package tools

import (
	"context"
	"errors"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/url"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/modelcontextprotocol/go-sdk/mcp"

	"nodebridge/internal/core/audit"
)

type NetPortCheckInput struct {
	Ports     []int `json:"ports" jsonschema:"要检测的本机回环 TCP 端口列表（1-65535，最多 20 个，如 [3000, 5173, 8080]）"`
	TimeoutMs int   `json:"timeout_ms,omitempty" jsonschema:"单端口连接超时毫秒数（默认 800，最大 5000）"`
}

type NetPortStatus struct {
	Port      int   `json:"port"`
	Open      bool  `json:"open"`
	LatencyMs int64 `json:"latency_ms"`
}

type NetPortCheckOutput struct {
	Source  string          `json:"source"`
	Host    string          `json:"host"`
	Results []NetPortStatus `json:"results"`
}

type NetHTTPProbeInput struct {
	URL            string            `json:"url" jsonschema:"仅允许本机回环地址（http://127.0.0.1:... 或 http://localhost:...）"`
	Method         string            `json:"method,omitempty" jsonschema:"HTTP 方法：GET（默认）| HEAD | POST | OPTIONS"`
	Headers        map[string]string `json:"headers,omitempty" jsonschema:"可选请求头"`
	Body           string            `json:"body,omitempty" jsonschema:"POST 请求体（可选）"`
	TimeoutSeconds int               `json:"timeout_seconds,omitempty" jsonschema:"超时秒数（默认 10，最大 30）"`
}

type NetHTTPProbeOutput struct {
	Source     string            `json:"source"`
	URL        string            `json:"url"`
	StatusCode int               `json:"status_code"`
	LatencyMs  int64             `json:"latency_ms"`
	Headers    map[string]string `json:"headers,omitempty"`
	Body       string            `json:"body,omitempty"`
	Truncated  bool              `json:"truncated,omitempty"`
}

func registerNetTools(srv *mcp.Server, d Deps) {
	mcp.AddTool(srv, &mcp.Tool{
		Name:        "net.port_check",
		Description: "检测本机 127.0.0.1 上指定 TCP 端口列表是否正在监听（L0 只读，用于确认本地前端/后端开发服务是否启动）。",
	}, func(ctx context.Context, _ *mcp.CallToolRequest, in NetPortCheckInput) (*mcp.CallToolResult, *NetPortCheckOutput, error) {
		start := time.Now()
		ev := d.Policy.EvaluateTool("net.port_check")
		if err := authorizePrincipal(ctx, d, "net.port_check", "", string(ev.RiskLevel), false, in, start); err != nil {
			return nil, nil, err
		}
		if len(in.Ports) == 0 || len(in.Ports) > 20 {
			return nil, nil, errors.New("ports 列表长度须在 1 到 20 之间")
		}
		toMs := in.TimeoutMs
		if toMs <= 0 {
			toMs = 800
		}
		if toMs > 5000 {
			toMs = 5000
		}
		timeout := time.Duration(toMs) * time.Millisecond

		dialer := &net.Dialer{Timeout: timeout}
		results := make([]NetPortStatus, 0, len(in.Ports))
		for _, port := range in.Ports {
			if ctx.Err() != nil {
				return nil, nil, ctx.Err()
			}
			if port < 1 || port > 65535 {
				continue
			}
			t0 := time.Now()
			conn, err := dialer.DialContext(ctx, "tcp", fmt.Sprintf("127.0.0.1:%d", port))
			open := err == nil
			if conn != nil {
				_ = conn.Close()
			}
			results = append(results, NetPortStatus{
				Port:      port,
				Open:      open,
				LatencyMs: time.Since(t0).Milliseconds(),
			})
		}
		recordAudit(ctx, d.Audit, "net.port_check", "", string(ev.RiskLevel), in, "AUTO_ALLOW", "", start, nil)
		return nil, &NetPortCheckOutput{Source: "ext_net", Host: "127.0.0.1", Results: results}, nil
	})

	mcp.AddTool(srv, &mcp.Tool{
		Name:        "net.http_probe",
		Description: "向本机回环服务（仅允许 127.0.0.1 / localhost）发起 HTTP 探测请求并返回状态码、耗时与脱敏响应体（防 SSRF，适合联调本地接口）。",
	}, func(ctx context.Context, _ *mcp.CallToolRequest, in NetHTTPProbeInput) (*mcp.CallToolResult, *NetHTTPProbeOutput, error) {
		start := time.Now()
		ev := d.Policy.EvaluateTool("net.http_probe")
		if err := authorizePrincipal(ctx, d, "net.http_probe", "", string(ev.RiskLevel), false, in, start); err != nil {
			return nil, nil, err
		}
		u, err := url.Parse(strings.TrimSpace(in.URL))
		if err != nil || (u.Scheme != "http" && u.Scheme != "https") {
			return nil, nil, errors.New("url 必须为合法的 http:// 或 https:// 地址")
		}
		host := strings.ToLower(u.Hostname())
		if host != "127.0.0.1" && host != "localhost" && host != "::1" {
			return nil, nil, fmt.Errorf("安全限制：net.http_probe 仅允许访问本机回环地址（127.0.0.1 / localhost），拒绝 %q", host)
		}
		method := strings.ToUpper(strings.TrimSpace(in.Method))
		if method == "" {
			method = http.MethodGet
		}
		switch method {
		case http.MethodGet, http.MethodHead, http.MethodPost, http.MethodOptions:
		default:
			return nil, nil, fmt.Errorf("不支持的 HTTP 方法: %s", method)
		}
		toSec := in.TimeoutSeconds
		if toSec <= 0 {
			toSec = 10
		}
		if toSec > 30 {
			toSec = 30
		}

		reqCtx, cancel := context.WithTimeout(ctx, time.Duration(toSec)*time.Second)
		defer cancel()
		var bodyReader io.Reader
		if in.Body != "" {
			bodyReader = strings.NewReader(in.Body)
		}
		httpReq, err := http.NewRequestWithContext(reqCtx, method, u.String(), bodyReader)
		if err != nil {
			return nil, nil, err
		}
		for k, v := range in.Headers {
			httpReq.Header.Set(k, v)
		}
		dialer := &net.Dialer{Timeout: time.Duration(toSec) * time.Second}
		transport := &http.Transport{
			DisableKeepAlives: true,
			DialContext: func(dctx context.Context, network, addr string) (net.Conn, error) {
				h, port, splitErr := net.SplitHostPort(addr)
				if splitErr != nil {
					return nil, splitErr
				}
				ips, lookupErr := net.DefaultResolver.LookupIPAddr(dctx, h)
				if lookupErr != nil || len(ips) == 0 {
					return nil, fmt.Errorf("无法解析回环地址 %q: %v", h, lookupErr)
				}
				for _, ip := range ips {
					if !ip.IP.IsLoopback() {
						return nil, fmt.Errorf("安全限制：目标 %q 解析到非回环 IP %s，已拒绝", h, ip.IP.String())
					}
				}
				return dialer.DialContext(dctx, network, net.JoinHostPort(ips[0].IP.String(), port))
			},
		}
		client := &http.Client{
			Timeout:   time.Duration(toSec) * time.Second,
			Transport: transport,
			CheckRedirect: func(*http.Request, []*http.Request) error {
				return http.ErrUseLastResponse
			},
		}
		t0 := time.Now()
		resp, err := client.Do(httpReq)
		if err != nil {
			recordAudit(ctx, d.Audit, "net.http_probe", "", string(ev.RiskLevel), in, "FAILED", "", start, err)
			return nil, nil, err
		}
		defer resp.Body.Close()

		const maxBody = 16 * 1024
		raw, _ := io.ReadAll(io.LimitReader(resp.Body, maxBody+1))
		truncated := len(raw) > maxBody
		if truncated {
			cut := maxBody
			for cut > 0 && !utf8.RuneStart(raw[cut]) {
				cut--
			}
			raw = raw[:cut]
		}
		hdrs := make(map[string]string)
		for k, vals := range resp.Header {
			if strings.EqualFold(k, "Set-Cookie") || strings.EqualFold(k, "Authorization") {
				continue
			}
			hdrs[k] = strings.Join(vals, ", ")
		}
		out := &NetHTTPProbeOutput{
			Source:     "ext_net",
			URL:        u.String(),
			StatusCode: resp.StatusCode,
			LatencyMs:  time.Since(t0).Milliseconds(),
			Headers:    hdrs,
			Body:       audit.RedactPrivateSecrets(string(raw)),
			Truncated:  truncated,
		}
		recordAudit(ctx, d.Audit, "net.http_probe", "", string(ev.RiskLevel), map[string]any{"url": u.String(), "status": resp.StatusCode}, "AUTO_ALLOW", "", start, nil)
		return nil, out, nil
	})
}
