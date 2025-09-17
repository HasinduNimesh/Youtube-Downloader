@echo off
title StreamSave YouTube Downloader

echo.
echo =====================================
echo    StreamSave YouTube Downloader
echo           Desktop Edition
echo =====================================
echo.

:: Set the app directory
set APP_DIR=%~dp0

:: Check if Node.js is installed
node --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: Node.js is not installed or not in PATH
    echo Please install Node.js from https://nodejs.org/
    echo.
    pause
    exit /b 1
)

:: Check if we have Python and yt-dlp
python --version >nul 2>&1
if errorlevel 1 (
    echo WARNING: Python not found. Installing via winget...
    winget install Python.Python.3.12
)

:: Create downloads directory
if not exist "%USERPROFILE%\Downloads\StreamSave" (
    mkdir "%USERPROFILE%\Downloads\StreamSave"
)

echo Starting StreamSave YouTube Downloader...
echo.
echo Backend server starting...

:: Start the backend server in a new window
start "StreamSave Backend" /min cmd /c "cd /d "%APP_DIR%backend" && npm start"

:: Wait a moment for server to start
timeout /t 3 /nobreak >nul

echo Frontend loading...
echo.
echo =====================================
echo   App will open in your browser
echo   URL: http://localhost:5000
echo =====================================
echo.
echo To stop the app:
echo 1. Close this window
echo 2. Or press Ctrl+C
echo.

:: Open the app in default browser
start "" "http://localhost:5000"

echo App is running! Check your browser.
echo Downloads will be saved to: %USERPROFILE%\Downloads\StreamSave
echo.
echo Press any key to stop the app...
pause >nul

:: Clean shutdown
echo.
echo Stopping StreamSave...
taskkill /f /fi "WindowTitle eq StreamSave Backend*" >nul 2>&1
echo StreamSave stopped.
echo.
pause