@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not exist "%~dp0nodebridge.exe" (
    powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\build.ps1" -Launch
    exit /b %errorlevel%
)
start "" "%~dp0nodebridge.exe" ui
exit /b 0
