//go:build windows

package process

import (
	"os/exec"
	"syscall"
)

const createNoWindow = 0x08000000

// HideWindow 在 Windows 上为子进程设置 HideWindow 与 CREATE_NO_WINDOW，
// 防止 GUI 无控制台模式下执行 git/rg/cloudflared/python/powershell 等子进程时弹出黑色 CMD 窗口。
func HideWindow(cmd *exec.Cmd) {
	if cmd == nil {
		return
	}
	if cmd.SysProcAttr == nil {
		cmd.SysProcAttr = &syscall.SysProcAttr{}
	}
	cmd.SysProcAttr.HideWindow = true
	cmd.SysProcAttr.CreationFlags |= createNoWindow
}
