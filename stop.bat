@echo off
chcp 65001 >nul
cd /d "%~dp0"

echo ==================================================
echo   qshan 一键停止脚本
echo ==================================================

if exist "%~dp0qshan.exe" (
    if exist "%~dp0qshan.yaml" (
        echo [..] 正在尝试优雅停止 qshan 守护进程/服务...
        "%~dp0qshan.exe" service stop --config "%~dp0qshan.yaml" >nul 2>&1
    )
)

powershell -NoProfile -ExecutionPolicy Bypass -Command "$procs = Get-Process -Name qshan -ErrorAction SilentlyContinue; if ($procs) { Write-Host '[..] 检测到仍有前台或残留 qshan 进程，正在优雅终止...' -ForegroundColor Yellow; Start-Sleep -Milliseconds 800; Get-Process -Name qshan, cloudflared -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue; Start-Sleep -Milliseconds 400 }; $left = Get-Process -Name qshan -ErrorAction SilentlyContinue; if ($left) { Write-Host '[错误] 仍有 qshan 进程未能退出，请尝试以管理员身份运行本脚本。' -ForegroundColor Red; exit 1 } else { Write-Host '[OK] qshan 已完全停止。' -ForegroundColor Green }"

echo.
pause
