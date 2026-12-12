<#
.SYNOPSIS
    NodeBridge 一键自动构建脚本（Windows PowerShell）
.DESCRIPTION
    自动检测 Go 环境、安全停止正在运行的 NodeBridge 守护进程、编译最新 nodebridge.exe、
    并在构建完成后按需重启后台服务或直接打开 Web 安全控制台（全程无需手敲命令）。
.PARAMETER Test
    构建前执行 go vet 静态检查。
.PARAMETER Launch
    构建完成后直接启动 NodeBridge 并自动在浏览器中打开 Web 安全控制台。
.PARAMETER NoRestart
    构建完成后不自动重启原有后台服务。
#>
param(
    [switch]$Test,
    [switch]$Launch,
    [switch]$NoRestart
)

$ErrorActionPreference = "Stop"
$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
Set-Location $RepoRoot

Write-Host "==================================================" -ForegroundColor Cyan
Write-Host "  NodeBridge 自动构建脚本" -ForegroundColor Cyan
Write-Host "  项目目录: $RepoRoot" -ForegroundColor Gray
Write-Host "==================================================" -ForegroundColor Cyan

# 1. 检测 Go 环境
$goCmd = Get-Command go -ErrorAction SilentlyContinue
if (-not $goCmd) {
    Write-Host "[错误] 未检测到 Go 编译器！请先安装 Go 1.24+: https://go.dev/dl/" -ForegroundColor Red
    exit 1
}
$goVer = (& go version)
Write-Host "[OK] 检测到 Go: $goVer" -ForegroundColor Green

# 2. 可选静态检查
if ($Test) {
    Write-Host "[..] 正在执行 go vet ./..." -ForegroundColor Yellow
    & go vet ./...
    if ($LASTEXITCODE -ne 0) {
        Write-Host "[错误] go vet 检查未通过，已中止构建。" -ForegroundColor Red
        exit $LASTEXITCODE
    }
    Write-Host "[OK] go vet 检查通过" -ForegroundColor Green
}

# 3. 检测并停止正在运行的 NodeBridge（避免 nodebridge.exe 文件占用导致写入失败）
$exePath = Join-Path $RepoRoot "nodebridge.exe"
$cfgPath = Join-Path $RepoRoot "nodebridge.yaml"
$wasRunning = $false

$runningProcs = Get-Process -Name nodebridge -ErrorAction SilentlyContinue
if ($runningProcs) {
    $wasRunning = $true
    Write-Host "[..] 检测到运行中的 NodeBridge 进程，正在优雅停止..." -ForegroundColor Yellow
    if ((Test-Path $exePath) -and (Test-Path $cfgPath)) {
        try {
            & $exePath service stop --config $cfgPath | Out-Null
        } catch {}
    }
    Start-Sleep -Seconds 1
    Get-Process -Name nodebridge, cloudflared -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
    Start-Sleep -Milliseconds 600
}

# 4. 编译 nodebridge.exe（包含嵌入的 Web UI）
Write-Host "[..] 正在编译 nodebridge.exe ..." -ForegroundColor Yellow
$tmpExe = Join-Path $RepoRoot "nodebridge.new.exe"
if (Test-Path $tmpExe) { Remove-Item $tmpExe -Force }

& go build -ldflags "-s -w" -o $tmpExe ./cmd/nodebridge
if ($LASTEXITCODE -ne 0) {
    Write-Host "[错误] go build 编译失败！" -ForegroundColor Red
    exit $LASTEXITCODE
}

Move-Item -Path $tmpExe -Destination $exePath -Force
$sizeMB = [Math]::Round((Get-Item $exePath).Length / 1MB, 2)
Write-Host "[OK] 编译成功: $exePath ($sizeMB MB)" -ForegroundColor Green

# 5. 按需重启后台服务或启动 Web UI
if ($Launch) {
    Write-Host "[..] 正在启动 NodeBridge 并打开 Web 安全控制台..." -ForegroundColor Cyan
    Start-Process -FilePath $exePath -WorkingDirectory $RepoRoot
} elseif ($wasRunning -and -not $NoRestart -and (Test-Path $cfgPath)) {
    Write-Host "[..] 正在恢复运行中的 NodeBridge 服务..." -ForegroundColor Yellow
    & $exePath service start --config $cfgPath
    if ($LASTEXITCODE -eq 0) {
        Write-Host "[OK] 后台服务已恢复运行。" -ForegroundColor Green
    } else {
        Write-Host "[提示] 后台服务未通过计划任务恢复，如需启动请双击 start-ui.bat 或运行 nodebridge.exe。" -ForegroundColor Yellow
    }
}

Write-Host "==================================================" -ForegroundColor Cyan
Write-Host "  构建完成！双击 start-ui.bat 或 nodebridge.exe 即可打开图形界面。" -ForegroundColor Green
Write-Host "==================================================" -ForegroundColor Cyan
