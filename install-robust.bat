@echo off
echo ========================================
echo    YouTube Downloader - Quick Setup
echo ========================================
echo.

echo This script will try to install dependencies with better error handling.
echo If this fails, please see MANUAL_INSTALL.md for manual installation steps.
echo.

REM Check if Node.js is installed
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: Node.js is not installed!
    echo Please install Node.js from: https://nodejs.org/
    echo.
    pause
    exit /b 1
)

echo Node.js is installed. Continuing...
echo.

REM Create a temporary npm config to handle network issues
echo Setting up npm configuration...
npm config set registry https://registry.npmjs.org/
npm config set fetch-retry-mintimeout 20000
npm config set fetch-retry-maxtimeout 120000
npm config set fetch-timeout 300000

echo.
echo [1/3] Installing main dependencies...
npm install --verbose
if %errorlevel% neq 0 (
    echo.
    echo Failed to install main dependencies.
    echo This might be due to network issues.
    echo Please try again or follow the manual installation guide.
    echo.
    pause
    exit /b 1
)

echo.
echo [2/3] Installing frontend dependencies...
cd frontend
npm install --verbose
if %errorlevel% neq 0 (
    echo.
    echo Failed to install frontend dependencies.
    echo You can try installing manually later.
    echo.
    cd ..
) else (
    echo Frontend dependencies installed successfully!
    cd ..
)

echo.
echo [3/3] Installing backend dependencies...
cd backend
npm install --verbose
if %errorlevel% neq 0 (
    echo.
    echo Failed to install backend dependencies.
    echo You can try installing manually later.
    echo.
    cd ..
) else (
    echo Backend dependencies installed successfully!
    cd ..
)

echo.
echo Installation completed with possible partial success.
echo If some parts failed, see MANUAL_INSTALL.md for help.
echo.
echo To start the app, run: start.bat
echo Or manually: npm run dev
echo.
pause