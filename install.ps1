# YouTube Downloader Installation Script (PowerShell)
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   YouTube Downloader Installation" -ForegroundColor Cyan  
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Function to check if command exists
function Test-Command {
    param($Command)
    try {
        Get-Command $Command -ErrorAction Stop
        return $true
    }
    catch {
        return $false
    }
}

# Check if Node.js is installed
if (!(Test-Command "npm")) {
    Write-Host "ERROR: Node.js/npm is not installed!" -ForegroundColor Red
    Write-Host "Please install Node.js from: https://nodejs.org/" -ForegroundColor Yellow
    Read-Host "Press Enter to exit"
    exit 1
}

Write-Host "[1/4] Installing main dependencies..." -ForegroundColor Green
if (Test-Path "package.json") {
    npm install
    if ($LASTEXITCODE -ne 0) {
        Write-Host "ERROR: Failed to install main dependencies" -ForegroundColor Red
        Read-Host "Press Enter to exit"
        exit 1
    }
    Write-Host "Main dependencies installed successfully!" -ForegroundColor Green
} else {
    Write-Host "ERROR: package.json not found" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}

Write-Host ""
Write-Host "[2/4] Installing frontend dependencies..." -ForegroundColor Green
if (Test-Path "frontend\package.json") {
    Set-Location "frontend"
    npm install
    if ($LASTEXITCODE -ne 0) {
        Write-Host "ERROR: Failed to install frontend dependencies" -ForegroundColor Red
        Set-Location ".."
        Read-Host "Press Enter to exit"
        exit 1
    }
    Set-Location ".."
    Write-Host "Frontend dependencies installed successfully!" -ForegroundColor Green
} else {
    Write-Host "ERROR: frontend\package.json not found" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}

Write-Host ""
Write-Host "[3/4] Installing backend dependencies..." -ForegroundColor Green
if (Test-Path "backend\package.json") {
    Set-Location "backend"
    npm install
    if ($LASTEXITCODE -ne 0) {
        Write-Host "ERROR: Failed to install backend dependencies" -ForegroundColor Red
        Set-Location ".."
        Read-Host "Press Enter to exit"
        exit 1
    }
    Set-Location ".."
    Write-Host "Backend dependencies installed successfully!" -ForegroundColor Green
} else {
    Write-Host "ERROR: backend\package.json not found" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}

Write-Host ""
Write-Host "[4/4] Checking yt-dlp installation..." -ForegroundColor Green
if (Test-Command "yt-dlp") {
    $version = yt-dlp --version 2>$null
    Write-Host "yt-dlp is installed and ready! (Version: $version)" -ForegroundColor Green
} else {
    Write-Host ""
    Write-Host "WARNING: yt-dlp is not installed or not in PATH!" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Please install yt-dlp using one of these methods:" -ForegroundColor Yellow
    Write-Host "  1. Using pip: pip install yt-dlp" -ForegroundColor White
    Write-Host "  2. Using conda: conda install yt-dlp" -ForegroundColor White
    Write-Host "  3. Download from: https://github.com/yt-dlp/yt-dlp/releases" -ForegroundColor White
    Write-Host ""
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "        Installation Complete!" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "To start the application:" -ForegroundColor Yellow
Write-Host "  npm run dev     - Development mode (recommended)" -ForegroundColor White
Write-Host "  npm run build   - Build for production" -ForegroundColor White
Write-Host "  npm start       - Start production server" -ForegroundColor White
Write-Host ""
Write-Host "Development mode URLs:" -ForegroundColor Yellow
Write-Host "  Frontend: http://localhost:3000" -ForegroundColor White
Write-Host "  Backend:  http://localhost:5000" -ForegroundColor White
Write-Host ""

Read-Host "Press Enter to exit"