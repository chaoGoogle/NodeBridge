@echo off
chcp 65001 >nul
cd /d "%~dp0"

echo ==================================================
echo   NodeBridge 一键停止脚本
echo ==================================================

if exist "%~dp0nodebridge.exe" (
    if exist "%~dp0nodebridge.yaml" (
        echo [..] 正在尝试优雅停止 NodeBridge 守护进程/服务...
        "%~dp0nodebridge.exe" service stop --config "%~dp0nodebridge.yaml" >nul 2>&1
    )
)

powershell -NoProfile -ExecutionPolicy Bypass -Command "$procs = Get-Process -Name nodebridge -ErrorAction SilentlyContinue; if ($procs) { Write-Host '[..] 检测到仍有前台或残留 nodebridge 进程，正在优雅终止...' -ForegroundColor Yellow; Start-Sleep -Milliseconds 800; Get-Process -Name nodebridge, cloudflared -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue; Start-Sleep -Milliseconds 400 }; $left = Get-Process -Name nodebridge -ErrorAction SilentlyContinue; if ($left) { Write-Host '[错误] 仍有 nodebridge 进程未能退出，请尝试以管理员身份运行本脚本。' -ForegroundColor Red; exit 1 } else { Write-Host '[OK] NodeBridge 已完全停止。' -ForegroundColor Green }"

echo.
pause
