@echo off
echo ========================================
echo    YouTube Downloader Installation
echo ========================================
echo.

echo Checking Node.js installation...
where npm >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: Node.js/npm is not installed!
    echo Please install Node.js from: https://nodejs.org/
    pause
    exit /b 1
)
echo Node.js found!

echo.
echo [1/3] Installing main project dependencies...
npm install
if %errorlevel% neq 0 (
    echo ERROR: Failed to install main dependencies
    pause
    exit /b 1
)

echo.
echo [2/3] Installing frontend dependencies...
cd frontend
npm install
if %errorlevel% neq 0 (
    echo ERROR: Failed to install frontend dependencies
    cd ..
    pause
    exit /b 1
)
cd ..

echo.
echo [3/3] Installing backend dependencies...
cd backend  
npm install
if %errorlevel% neq 0 (
    echo ERROR: Failed to install backend dependencies
    cd ..
    pause
    exit /b 1
)
cd ..

echo.
echo Checking yt-dlp installation...
yt-dlp --version >nul 2>&1
if %errorlevel% neq 0 (
    echo.
    echo WARNING: yt-dlp is not installed!
    echo.
    echo Install yt-dlp with one of these methods:
    echo   pip install yt-dlp
    echo   Or download from: https://github.com/yt-dlp/yt-dlp/releases
    echo.
) else (
    echo yt-dlp is ready!
)

echo.
echo ========================================
echo        Installation Complete!
echo ========================================
echo.
echo To start the app:
echo   npm run dev
echo.
echo This will open:
echo   Frontend: http://localhost:3000
echo   Backend:  http://localhost:5000
echo.
pause