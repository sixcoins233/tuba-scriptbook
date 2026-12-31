<#
.SYNOPSIS
  DM 台词本 — Windows 一键启动脚本（端口 3002，与 TubaTable 3001 互不冲突）
#>
$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root

$Port = if ($env:PORT) { [int]$env:PORT } else { 3002 }

Write-Host "==================================================" -ForegroundColor DarkYellow
Write-Host "     DM 台词本 · 副屏剧本提词器与编辑器" -ForegroundColor Yellow
Write-Host "==================================================" -ForegroundColor DarkYellow

$nodeCmd = Get-Command node -ErrorAction SilentlyContinue
if (-not $nodeCmd) {
  Write-Host "[错误] 未检测到 Node.js，请先安装 Node.js 20+：https://nodejs.org/" -ForegroundColor Red
  exit 1
}
$nodeVer = (& node -v).Trim()
Write-Host "[环境] 检测到 Node.js $nodeVer" -ForegroundColor Cyan

$lanIps = Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
  Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*' -and $_.PrefixOrigin -ne 'WellKnown' } |
  Select-Object -ExpandProperty IPAddress -Unique

$existing = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
if ($existing) {
  $procId = $existing[0].OwningProcess
  Write-Host "[提示] 端口 $Port 已有台词本服务在运行（PID=$procId），可直接访问：" -ForegroundColor Green
  Write-Host "  本机副屏:          http://localhost:$Port" -ForegroundColor Yellow
  foreach ($ip in $lanIps) {
    Write-Host "  平板/同Wi-Fi副屏:  http://${ip}:$Port" -ForegroundColor Cyan
  }
  exit 0
}

if (-not (Test-Path (Join-Path $Root "node_modules"))) {
  Write-Host "[初始化] 首次运行，正在安装依赖 (npm install)..." -ForegroundColor Cyan
  npm install
}

$distIndex = Join-Path $Root "dist\index.html"
if (-not (Test-Path $distIndex)) {
  Write-Host "[编译] 未检测到前端构建产物，正在执行 npm run build..." -ForegroundColor Cyan
  npm run build
}

Write-Host ""
Write-Host "[就绪] 正在启动 DM 台词本服务（按 Ctrl+C 安全退出）..." -ForegroundColor Green
Write-Host "  本机副屏:          http://localhost:$Port" -ForegroundColor Yellow
foreach ($ip in $lanIps) {
  Write-Host "  平板/同Wi-Fi副屏:  http://${ip}:$Port" -ForegroundColor Cyan
}
Write-Host ""

$env:PORT = "$Port"
npm start
