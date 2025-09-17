<#
Build StreamSave Windows installer using Inno Setup Compiler (ISCC.exe).
Requires: Inno Setup installed (adds ISCC.exe to PATH) OR specify -ISCCPath.
#>
param(
  [string]$ISCCPath
)

$root = $PSScriptRoot
if (-not $root) { $root = Split-Path -Parent $MyInvocation.MyCommand.Path }
$iss = Join-Path $root "StreamSave.iss"

if (-not (Test-Path $iss)) {
  Write-Error "StreamSave.iss not found at $iss"
  exit 1
}

if (-not $ISCCPath) {
  $cmd = Get-Command ISCC.exe -ErrorAction SilentlyContinue
  if ($cmd) { $ISCCPath = $cmd.Source }
}

if (-not $ISCCPath) {
  Write-Host "ISCC.exe not found in PATH. If Inno Setup is installed, add it to PATH or pass -ISCCPath 'C:\\Program Files (x86)\\Inno Setup 6\\ISCC.exe'" -ForegroundColor Yellow
  exit 1
}

Write-Host "==> Building installer via Inno Setup" -ForegroundColor Cyan
& "$ISCCPath" "$iss"

if ($LASTEXITCODE -eq 0) {
  Write-Host "==> Installer built successfully. Check 'installer/Output' folder." -ForegroundColor Green
} else {
  Write-Error "Installer build failed with exit code $LASTEXITCODE"
}
