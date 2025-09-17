<#
Builds a portable Windows EXE of StreamSave using pkg.
Requires: Node.js, npm, and `npm i -g pkg` once.
#>

param(
  [switch]$WithYtDlp
)

$root = $PSScriptRoot
if (-not $root) { $root = Split-Path -Parent $MyInvocation.MyCommand.Path }
$frontendDir = Join-Path $root "frontend"
$backendDir  = Join-Path $root "backend"
$outDir      = Join-Path $root "StreamSave-Desktop"

Write-Host "==> Building frontend (Vite)" -ForegroundColor Cyan
Push-Location $frontendDir
npm run build
Pop-Location

Write-Host "==> Building backend dist" -ForegroundColor Cyan
Push-Location $backendDir
npm run build
Pop-Location

Write-Host "==> Ensuring output folder" -ForegroundColor Cyan
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

Write-Host "==> Packaging EXE with pkg" -ForegroundColor Cyan
npm list -g pkg | Out-Null 2>$null
if ($LASTEXITCODE -ne 0) {
  Write-Host "Installing pkg globally..." -ForegroundColor Yellow
  npm i -g pkg
}

Push-Location $backendDir
npm run pkg-win
Pop-Location

Write-Host "==> Copying frontend dist next to EXE" -ForegroundColor Cyan
$frontendDist = Join-Path $frontendDir "dist"
$targetDist = Join-Path $outDir "frontend\dist"
New-Item -ItemType Directory -Force -Path $targetDist | Out-Null
robocopy "$frontendDist" "$targetDist" /E /NFL /NDL /NJH /NJS /NC /NS | Out-Null

if ($WithYtDlp) {
  Write-Host "==> Attempting to place yt-dlp.exe next to EXE" -ForegroundColor Cyan
  $yt = Join-Path $root "yt-dlp.exe"
  if (Test-Path $yt) {
    Copy-Item $yt (Join-Path $outDir "yt-dlp.exe") -Force
  } else {
    Write-Host "yt-dlp.exe not found in repo root. Skipping." -ForegroundColor Yellow
  }
}

Write-Host "==> Done. Portable build at: $outDir" -ForegroundColor Green