<#
.SYNOPSIS
    qshan 一键自动构建脚本（Windows PowerShell）
.DESCRIPTION
    自动检测 Go 环境、安全停止正在运行的 qshan 守护进程、编译最新无黑窗 qshan.exe（默认 -H=windowsgui），
    并在构建完成后按需重启后台服务或直接打开 Web 安全控制台（全程无 CMD 控制台黑框）。
.PARAMETER Test
    构建前执行 go vet 静态检查。
.PARAMETER Launch
    构建完成后直接静默启动 qshan 并自动在浏览器中打开 Web 安全控制台。
.PARAMETER NoRestart
    构建完成后不自动重启原有后台服务。
.PARAMETER Console
    显式编译带命令行控制台的调试版本（默认编译无黑窗 GUI 静默版 -H=windowsgui）。
#>
param(
    [switch]$Test,
    [switch]$Launch,
    [switch]$NoRestart,
    [switch]$Console
)

$ErrorActionPreference = "Stop"
$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
Set-Location $RepoRoot

Write-Host "==================================================" -ForegroundColor Cyan
Write-Host "  qshan 自动构建脚本" -ForegroundColor Cyan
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

# 3. 检测并停止正在运行的 qshan（避免 qshan.exe 文件占用导致写入失败）
$exePath = Join-Path $RepoRoot "qshan.exe"
$cfgPath = Join-Path $RepoRoot "qshan.yaml"
$wasRunning = $false

$runningProcs = Get-Process -Name qshan -ErrorAction SilentlyContinue
if ($runningProcs) {
    $wasRunning = $true
    Write-Host "[..] 检测到运行中的 qshan 进程，正在优雅停止..." -ForegroundColor Yellow
    if ((Test-Path $exePath) -and (Test-Path $cfgPath)) {
        try {
            Start-Process -FilePath $exePath -ArgumentList "service","stop","--config",$cfgPath -Wait -WindowStyle Hidden
        } catch {}
    }
    Start-Sleep -Seconds 1
    Get-Process -Name qshan, cloudflared -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
    Start-Sleep -Milliseconds 600
}

# 4. 编译 qshan.exe（默认使用 -H=windowsgui 彻底消除 Windows 黑色 CMD 控制台窗口）
$ldflags = "-s -w -H=windowsgui"
$modeLabel = "无黑窗静默版 (windowsgui)"
if ($Console) {
    $ldflags = "-s -w"
    $modeLabel = "控制台调试版 (console)"
}
Write-Host "[..] 正在编译 qshan.exe [$modeLabel] ..." -ForegroundColor Yellow
$tmpExe = Join-Path $RepoRoot "qshan.new.exe"
if (Test-Path $tmpExe) { Remove-Item $tmpExe -Force }

& go build -ldflags $ldflags -o $tmpExe ./cmd/qshan
if ($LASTEXITCODE -ne 0) {
    Write-Host "[错误] go build 编译失败！" -ForegroundColor Red
    exit $LASTEXITCODE
}

Move-Item -Path $tmpExe -Destination $exePath -Force
$sizeMB = [Math]::Round((Get-Item $exePath).Length / 1MB, 2)
Write-Host "[OK] 编译成功: $exePath ($sizeMB MB, $modeLabel)" -ForegroundColor Green

# 5. 按需重启后台服务或启动 Web UI
if ($Launch) {
    Write-Host "[..] 正在静默启动 qshan 并打开 Web 安全控制台..." -ForegroundColor Cyan
    Start-Process -FilePath $exePath -ArgumentList "ui" -WorkingDirectory $RepoRoot -WindowStyle Hidden
} elseif ($wasRunning -and -not $NoRestart -and (Test-Path $cfgPath)) {
    Write-Host "[..] 正在恢复运行中的 qshan 服务..." -ForegroundColor Yellow
    $p = Start-Process -FilePath $exePath -ArgumentList "service","start","--config",$cfgPath -Wait -PassThru -WindowStyle Hidden
    Start-Sleep -Seconds 2
    $alive = Get-Process -Name qshan -ErrorAction SilentlyContinue
    if (-not $alive) {
        try { schtasks /Run /TN "\qshan" | Out-Null } catch {}
        Start-Sleep -Seconds 2
        $alive = Get-Process -Name qshan -ErrorAction SilentlyContinue
    }
    if ($alive) {
        Write-Host "[OK] 后台服务已恢复运行 (PID: $($alive[0].Id))。" -ForegroundColor Green
    } else {
        Write-Host "[提示] 后台服务未能自动拉起，如需启动请双击 qshan.exe 或 start-ui.bat。" -ForegroundColor Yellow
    }
}

Write-Host "==================================================" -ForegroundColor Cyan
Write-Host "  构建完成！双击 qshan.exe 或 start-ui.bat 即可无黑窗打开图形界面。" -ForegroundColor Green
Write-Host "==================================================" -ForegroundColor Cyan
