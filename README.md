# YouTube Downloader

A professional YouTube downloader web application built with React frontend and Node.js backend, featuring real-time progress tracking and a modern dark UI.

## Features

- 🎥 **Video Downloads**: Multiple quality options (144p to 4K)
- 🎵 **Audio Downloads**: MP3, M4A, Opus formats with customizable bitrates
- ✂️ **Video Trimming**: Specify start and end times
- 📱 **Responsive UI**: Works on desktop and mobile
- 🌙 **Dark/Light Theme**: Modern YouTube-inspired design
- 📊 **Real-time Progress**: Live download progress updates
- 📋 **Download Queue**: Manage multiple downloads
- 🔧 **Advanced Options**: Subtitles, thumbnails, chapters

## Prerequisites

Before running this application, make sure you have:

1. **Node.js** (version 16 or higher)
2. **yt-dlp** installed on your system

### Installing yt-dlp

**Windows:**
```bash
# Using pip
pip install yt-dlp

# Or download from GitHub releases
# https://github.com/yt-dlp/yt-dlp/releases
```

**macOS:**
```bash
# Using Homebrew
brew install yt-dlp

# Or using pip
pip install yt-dlp
```

**Linux:**
```bash
# Using pip
pip install yt-dlp

# Or using package manager (Ubuntu/Debian)
sudo apt install yt-dlp
```

## Installation

1. **Clone or download** this project to your computer

2. **Install dependencies** using one of these methods:

### Method 1: Automated Installation (Windows)
```bash
# Run one of these batch files:
install-simple.bat       # Simple installation
install-robust.bat       # More robust with error handling
install.bat              # Full featured with checks
```

### Method 2: PowerShell (if execution policy allows)
```powershell
.\install.ps1
```

### Method 3: Manual Installation (if scripts fail)
```bash
# Install main dependencies
npm install

# Install frontend dependencies  
cd frontend
npm install
cd ..

# Install backend dependencies
cd backend
npm install
cd ..
```

**Note:** If you encounter PowerShell execution policy errors, either:
- Use Command Prompt instead of PowerShell
- Run PowerShell as Administrator and execute: `Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser`
- Follow the manual installation steps in `MANUAL_INSTALL.md`

## Development

To run the application in development mode:

### Method 1: Using batch file (Windows)
```bash
start.bat
```

### Method 2: Using npm scripts
```bash
npm run dev
```

### Method 3: Manual startup
```bash
# Terminal 1 - Start backend
cd backend
npm run dev

# Terminal 2 - Start frontend  
cd frontend
npm run dev
```

This starts both the backend server (port 5000) and frontend development server (port 3000) simultaneously.

- Frontend: http://localhost:3000
- Backend API: http://localhost:5000

## Production Build

To build the application for production:

```bash
npm run build
```

To start the production server:

```bash
npm start
```

The production server runs on port 5000 and serves both the API and the built frontend.

## Usage

1. **Open** the application in your web browser
2. **Paste** a YouTube URL in the input field
3. **Click** "Fetch info" to get video metadata
4. **Choose** video or audio download options:
   - **Video**: Select quality, container format, codec
   - **Audio**: Choose format (MP3/M4A/Opus) and bitrate
5. **Configure** additional options (thumbnails, subtitles, trimming)
6. **Click** "Download" or "Add to queue"
7. **Monitor** progress in the download queue

## API Endpoints

- `POST /api/video-info` - Get YouTube video metadata
- `POST /api/download` - Start a download
- `GET /api/download/:id/status` - Get download status
- `GET /api/downloads` - List downloaded files
- `GET /downloads/:filename` - Download completed files

## Project Structure

```
youtube-downloader/
├── package.json              # Main project config
├── frontend/                 # React frontend
│   ├── src/
│   │   ├── App.jsx          # Main React component
│   │   ├── main.jsx         # React entry point
│   │   └── index.css        # Tailwind CSS
│   ├── package.json         # Frontend dependencies
│   └── vite.config.js       # Vite configuration
├── backend/                  # Node.js backend
│   ├── src/
│   │   └── server.js        # Express server
│   └── package.json         # Backend dependencies
└── README.md                # This file
```

## Legal Notice

This tool is for educational purposes and personal use only. Please:

- ✅ Only download content you have rights to
- ✅ Respect copyright laws
- ✅ Follow YouTube's Terms of Service
- ✅ Support content creators

## Troubleshooting

### "yt-dlp not found" error
Make sure yt-dlp is installed and available in your system PATH.

### Permission errors
On Unix systems, you might need to make yt-dlp executable:
```bash
chmod +x /path/to/yt-dlp
```

### Downloads not starting
Check that the backend server is running and yt-dlp is properly installed.

### WebSocket connection issues
Make sure both frontend and backend are running, and check firewall settings.

## Development Notes

- The frontend uses Vite for fast development and building
- The backend uses Express.js with WebSocket for real-time updates
- Real-time progress is handled via WebSocket connections
- Downloads are stored in `backend/downloads/` directory
- The app uses yt-dlp's JSON output for metadata and progress tracking

## Contributing

Feel free to submit issues and pull requests to improve this application.

## License

MIT License - see LICENSE file for details.