package tools

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"os/exec"
	"regexp"
	"strconv"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/modelcontextprotocol/go-sdk/mcp"

	"nodebridge/internal/core/audit"
	"nodebridge/internal/platform/process"
)

type DockerPSInput struct {
	All bool `json:"all,omitempty" jsonschema:"是否包含已停止容器（等价 docker ps -a）"`
}

type DockerPSOutput struct {
	Source     string           `json:"source"`
	Containers []map[string]any `json:"containers"`
}

type DockerLogsInput struct {
	Container string `json:"container" jsonschema:"容器名称或 ID"`
	Tail      int    `json:"tail,omitempty" jsonschema:"读取末尾行数（默认 100，最大 500）"`
}

type DockerLogsOutput struct {
	Source    string `json:"source"`
	Container string `json:"container"`
	Logs      string `json:"logs"`
}

var validDockerContainerRe = regexp.MustCompile(`^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,127}$`)

func registerDockerTools(srv *mcp.Server, d Deps) {
	mcp.AddTool(srv, &mcp.Tool{
		Name:        "docker.ps",
		Description: "列出本机 Docker 容器状态、镜像与端口映射（L0 只读；未安装 Docker 时自动降级隔离）。",
	}, func(ctx context.Context, _ *mcp.CallToolRequest, in DockerPSInput) (*mcp.CallToolResult, *DockerPSOutput, error) {
		start := time.Now()
		ev := d.Policy.EvaluateTool("docker.ps")
		if err := authorizePrincipal(ctx, d, "docker.ps", "", string(ev.RiskLevel), false, in, start); err != nil {
			return nil, nil, err
		}
		bin, err := exec.LookPath("docker")
		if err != nil {
			return nil, nil, errors.New("宿主机未安装 Docker CLI，ext.docker 插件已降级")
		}
		args := []string{"ps", "--format", "{{json .}}"}
		if in.All {
			args = []string{"ps", "-a", "--format", "{{json .}}"}
		}
		runCtx, cancel := context.WithTimeout(ctx, 15*time.Second)
		defer cancel()
		var stdout, stderr bytes.Buffer
		cmd := exec.CommandContext(runCtx, bin, args...)
		process.HideWindow(cmd)
		cmd.Stdout = &stdout
		cmd.Stderr = &stderr
		if err := cmd.Run(); err != nil {
			errOut := fmt.Errorf("docker ps 失败: %w (%s)", err, strings.TrimSpace(stderr.String()))
			recordAudit(ctx, d.Audit, "docker.ps", "", string(ev.RiskLevel), in, "FAILED", "", start, errOut)
			return nil, nil, errOut
		}
		containers := make([]map[string]any, 0)
		for _, line := range strings.Split(strings.ReplaceAll(stdout.String(), "\r\n", "\n"), "\n") {
			s := strings.TrimSpace(line)
			if s == "" {
				continue
			}
			var item map[string]any
			if json.Unmarshal([]byte(s), &item) == nil {
				containers = append(containers, item)
			}
		}
		recordAudit(ctx, d.Audit, "docker.ps", "", string(ev.RiskLevel), in, "AUTO_ALLOW", "", start, nil)
		return nil, &DockerPSOutput{Source: "ext_docker", Containers: containers}, nil
	})

	mcp.AddTool(srv, &mcp.Tool{
		Name:        "docker.logs",
		Description: "拉取指定 Docker 容器的末尾日志并自动执行私钥与敏感令牌脱敏（L0 只读）。",
	}, func(ctx context.Context, _ *mcp.CallToolRequest, in DockerLogsInput) (*mcp.CallToolResult, *DockerLogsOutput, error) {
		start := time.Now()
		ev := d.Policy.EvaluateTool("docker.logs")
		if err := authorizePrincipal(ctx, d, "docker.logs", "", string(ev.RiskLevel), false, in, start); err != nil {
			return nil, nil, err
		}
		name := strings.TrimSpace(in.Container)
		if !validDockerContainerRe.MatchString(name) {
			return nil, nil, fmt.Errorf("非法的容器名称或 ID: %q", in.Container)
		}
		bin, err := exec.LookPath("docker")
		if err != nil {
			return nil, nil, errors.New("宿主机未安装 Docker CLI，ext.docker 插件已降级")
		}
		tail := in.Tail
		if tail <= 0 {
			tail = 100
		}
		if tail > 500 {
			tail = 500
		}
		runCtx, cancel := context.WithTimeout(ctx, 15*time.Second)
		defer cancel()
		outBuf := &limitedBuffer{max: 2 * 1024 * 1024}
		cmd := exec.CommandContext(runCtx, bin, "logs", "--tail", strconv.Itoa(tail), name)
		process.HideWindow(cmd)
		cmd.Stdout = outBuf
		cmd.Stderr = outBuf
		if err := cmd.Run(); err != nil {
			errOut := fmt.Errorf("docker logs 失败: %w (%s)", err, strings.TrimSpace(outBuf.String()))
			recordAudit(ctx, d.Audit, "docker.logs", "", string(ev.RiskLevel), in, "FAILED", "", start, errOut)
			return nil, nil, errOut
		}
		text := outBuf.String()
		if len(text) > 32*1024 {
			startOff := len(text) - 32*1024
			for startOff < len(text) && !utf8.RuneStart(text[startOff]) {
				startOff++
			}
			text = "...(已截断前部)\n" + text[startOff:]
		}
		recordAudit(ctx, d.Audit, "docker.logs", "", string(ev.RiskLevel), in, "AUTO_ALLOW", "", start, nil)
		return nil, &DockerLogsOutput{
			Source:    "ext_docker",
			Container: name,
			Logs:      audit.RedactPrivateSecrets(text),
		}, nil
	})
}
