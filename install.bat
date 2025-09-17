@echo off
setlocal enabledelayedexpansion

echo ========================================
echo    YouTube Downloader Installation
echo ========================================
echo.

echo [1/4] Installing main dependencies...
if exist package.json (
    npm install
    if !errorlevel! neq 0 (
        echo ERROR: Failed to install main dependencies
        goto :error
    )
    echo Main dependencies installed successfully!
) else (
    echo ERROR: package.json not found in current directory
    goto :error
)

echo.
echo [2/4] Installing frontend dependencies...
if exist frontend\package.json (
    cd frontend
    npm install
    if !errorlevel! neq 0 (
        echo ERROR: Failed to install frontend dependencies
        cd ..
        goto :error
    )
    cd ..
    echo Frontend dependencies installed successfully!
) else (
    echo ERROR: frontend\package.json not found
    goto :error
)

echo.
echo [3/4] Installing backend dependencies...
if exist backend\package.json (
    cd backend
    npm install
    if !errorlevel! neq 0 (
        echo ERROR: Failed to install backend dependencies
        cd ..
        goto :error
    )
    cd ..
    echo Backend dependencies installed successfully!
) else (
    echo ERROR: backend\package.json not found
    goto :error
)

echo.
echo [4/4] Checking yt-dlp installation...
yt-dlp --version >nul 2>&1
if !errorlevel! neq 0 (
    echo.
    echo WARNING: yt-dlp is not installed or not in PATH!
    echo.
    echo Please install yt-dlp using one of these methods:
    echo   1. Using pip: pip install yt-dlp
    echo   2. Using conda: conda install yt-dlp
    echo   3. Download executable from: https://github.com/yt-dlp/yt-dlp/releases
    echo.
    echo After installation, make sure yt-dlp is in your PATH.
    echo.
) else (
    for /f "tokens=*" %%a in ('yt-dlp --version 2^>nul') do set ytdlp_version=%%a
    echo yt-dlp is installed and ready! (Version: !ytdlp_version!)
)

echo.
echo ========================================
echo        Installation Complete!
echo ========================================
echo.
echo To start the application, use these commands:
echo   npm run dev     - Development mode (recommended)
echo   npm run build   - Build for production
echo   npm start       - Start production server
echo.
echo Development mode will start both frontend and backend servers.
echo Frontend: http://localhost:3000
echo Backend:  http://localhost:5000
echo.
goto :end

:error
echo.
echo ========================================
echo           Installation Failed!
echo ========================================
echo.
echo Please check the error messages above and try again.
echo Make sure you have Node.js installed and are running this
echo script from the YouTube Downloader project directory.
echo.
echo If you continue to have issues, try installing manually:
echo   npm install
echo   cd frontend && npm install && cd ..
echo   cd backend && npm install && cd ..
echo.

:end
echo Press any key to exit...
pause >nul