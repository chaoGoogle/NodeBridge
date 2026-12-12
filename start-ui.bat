@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not exist "%~dp0nodebridge.exe" (
    echo 未检测到 nodebridge.exe，正在自动构建...
    powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\build.ps1" -Launch
    exit /b %ERRORLEVEL%
)
start "" "%~dp0nodebridge.exe" ui
