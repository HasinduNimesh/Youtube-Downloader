# StreamSave YouTube Downloader

![StreamSave Icon](assets/icon.png)

A professional desktop application for downloading YouTube videos, built with React, Node.js, and Electron.

## Features

- **High-Quality Downloads**: Support for up to 4K video resolution
- **Audio-Only Downloads**: Extract MP3 audio from videos
- **Video Trimming**: Download specific portions of videos
- **Batch Downloads**: Queue multiple videos for download
- **Real-Time Progress**: Live download progress tracking
- **Professional UI**: Modern, dark-themed interface
- **System Integration**: Windows system tray support

## Download & Installation

### For Windows Users

1. Download the latest `StreamSave-Setup.exe` from the [Releases](https://github.com/your-username/streamsave/releases) page
2. Run the installer as Administrator
3. Follow the installation wizard
4. Launch StreamSave from your desktop or Start menu

### System Requirements

- Windows 10 or later (64-bit)
- At least 1GB free disk space
- Internet connection for downloads
- Python 3.8+ (automatically installed if needed)

## Usage

1. **Launch the App**: Open StreamSave from your desktop
2. **Paste YouTube URL**: Copy any YouTube video URL and paste it into the input field
3. **Select Quality**: Choose your preferred video quality or audio-only option
4. **Set Trim (Optional)**: Use the trim feature to download specific portions
5. **Start Download**: Click download and watch the real-time progress
6. **Access Downloads**: Files are saved to your Downloads/StreamSave folder

## Technical Details

### Built With

- **Frontend**: React 18.2.0 + Vite + TailwindCSS
- **Backend**: Node.js + Express + WebSocket
- **Desktop**: Electron + NSIS Installer
- **Download Engine**: yt-dlp (latest version)
- **Icons**: Lucide React

### File Structure

```
StreamSave/
├── main.js              # Electron main process
├── preload.js           # Secure IPC bridge
├── package-electron.json # Electron build config
├── assets/              # App icons and images
├── frontend/            # React application
│   ├── src/
│   │   ├── App.jsx      # Main UI component
│   │   └── ...
│   └── dist/            # Built frontend
└── backend/             # Node.js server
    ├── src/
    │   ├── server.js    # Express server + yt-dlp
    │   └── downloads/   # Downloaded files
    └── dist/            # Built backend
```

## Development

### Prerequisites

- Node.js 18+
- Python 3.8+
- Git

### Local Development

```bash
# Clone repository
git clone https://github.com/your-username/streamsave.git
cd streamsave

# Install dependencies
npm run install-all

# Start development servers
npm run dev
```

### Building for Distribution

```bash
# Build frontend and backend
npm run build

# Package Electron app
npm run package

# Create Windows installer
npm run build-win
```

## Legal Notice

**Important**: Please respect copyright laws and YouTube's Terms of Service. This application is for personal use only. Users are responsible for ensuring they have the right to download content.

## Support

- **Issues**: Report bugs on [GitHub Issues](https://github.com/your-username/streamsave/issues)
- **Discussions**: Join our [GitHub Discussions](https://github.com/your-username/streamsave/discussions)
- **Email**: support@streamsave.app

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Acknowledgments

- [yt-dlp](https://github.com/yt-dlp/yt-dlp) - Powerful YouTube download engine
- [React](https://reactjs.org/) - Frontend framework
- [Electron](https://electronjs.org/) - Desktop app framework
- [TailwindCSS](https://tailwindcss.com/) - Styling framework

---

Made with ❤️ for the YouTube community. Please use responsibly!