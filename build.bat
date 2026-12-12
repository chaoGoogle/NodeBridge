@echo off
chcp 65001 >nul
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\build.ps1" -Test %*
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo 构建失败，按任意键退出...
    pause >nul
    exit /b %ERRORLEVEL%
)
echo.
pause
