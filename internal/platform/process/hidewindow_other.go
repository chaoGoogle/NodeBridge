//go:build !windows

package process

import "os/exec"

// HideWindow 在非 Windows 平台为空操作。
func HideWindow(_ *exec.Cmd) {}
