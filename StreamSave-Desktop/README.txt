StreamSave Desktop (Portable)

Files:
- StreamSave.exe: standalone server that serves the UI and downloads to your Downloads/StreamSave folder
- frontend\dist\: static UI assets (copied from frontend build)
- yt-dlp.exe (optional): place next to StreamSave.exe to use this local copy. Otherwise, system PATH yt-dlp will be used.

Usage:
1) Double-click StreamSave.exe
2) Your default browser should open at http://localhost:5000
3) Paste a YouTube URL and download

Notes:
- Downloads save to %USERPROFILE%\Downloads\StreamSave
- If the browser doesn’t open automatically, manually visit http://localhost:5000
- To bundle a specific yt-dlp.exe, just drop it beside StreamSave.exe
