@echo off
title YouTube Downloader - Development Server

echo ========================================
echo      YouTube Downloader
echo ========================================
echo.

echo Starting development servers...
echo.
echo Frontend: http://localhost:3000
echo Backend:  http://localhost:5000
echo.
echo Press Ctrl+C to stop the servers
echo.

start "Backend Server" cmd /c "cd backend && npm run dev"
timeout /t 3 /nobreak >nul
start "Frontend Server" cmd /c "cd frontend && npm run dev"

echo.
echo Servers starting in separate windows...
echo You can close this window once the servers are running.
echo.
pause