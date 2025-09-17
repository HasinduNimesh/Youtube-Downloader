#!/bin/bash

echo "Installing YouTube Downloader..."
echo

echo "[1/4] Installing main dependencies..."
npm install

echo
echo "[2/4] Installing frontend dependencies..."
cd frontend
npm install
cd ..

echo
echo "[3/4] Installing backend dependencies..."
cd backend
npm install
cd ..

echo
echo "[4/4] Checking yt-dlp installation..."
if command -v yt-dlp &> /dev/null; then
    echo "yt-dlp is installed and ready!"
else
    echo
    echo "WARNING: yt-dlp is not installed or not in PATH!"
    echo "Please install yt-dlp:"
    echo "  - pip install yt-dlp"
    echo "  - brew install yt-dlp (macOS)"
    echo "  - or download from: https://github.com/yt-dlp/yt-dlp/releases"
    echo
fi

echo
echo "Installation complete!"
echo
echo "To start the application:"
echo "  npm run dev     - Development mode"
echo "  npm run build   - Build for production" 
echo "  npm start       - Start production server"
echo