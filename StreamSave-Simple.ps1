# Simple StreamSave Desktop Launcher
Write-Host "StreamSave YouTube Downloader" -ForegroundColor Cyan
Write-Host "=============================" -ForegroundColor Cyan

# Check if Node.js is available
try {
    $nodeVersion = node --version
    Write-Host "Node.js found: $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "ERROR: Node.js not found" -ForegroundColor Red
    exit 1
}

# Set paths
$AppDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$BackendDir = Join-Path $AppDir "backend"
$DownloadsDir = Join-Path $env:USERPROFILE "Downloads\StreamSave"

# Create downloads directory
if (-not (Test-Path $DownloadsDir)) {
    New-Item -ItemType Directory -Path $DownloadsDir -Force | Out-Null
    Write-Host "Created downloads directory: $DownloadsDir" -ForegroundColor Green
}

# Check if backend is built
if (-not (Test-Path (Join-Path $BackendDir "dist\server.js"))) {
    Write-Host "Building backend..." -ForegroundColor Yellow
    Set-Location $BackendDir
    npm run build
    Set-Location $AppDir
}

Write-Host "Starting backend server..." -ForegroundColor Yellow
Set-Location $BackendDir

# Start server and open browser
Start-Process -FilePath "cmd" -ArgumentList "/c", "npm start" -WindowStyle Minimized
Start-Sleep -Seconds 3
Start-Process "http://localhost:5000"

Write-Host ""
Write-Host "StreamSave is running at: http://localhost:5000" -ForegroundColor Green
Write-Host "Downloads folder: $DownloadsDir" -ForegroundColor Green
Write-Host ""
Write-Host "Press any key to stop the server..." -ForegroundColor Yellow

# Wait for user input
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")

# Stop server
Write-Host "Stopping server..." -ForegroundColor Yellow
Get-Process -Name "node" -ErrorAction SilentlyContinue | Stop-Process -Force
Write-Host "Server stopped." -ForegroundColor Green