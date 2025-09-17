# Create Desktop Shortcut for StreamSave
$WshShell = New-Object -comObject WScript.Shell
$DesktopPath = [Environment]::GetFolderPath('Desktop')
$Shortcut = $WshShell.CreateShortcut("$DesktopPath\StreamSave YouTube Downloader.lnk")
$Shortcut.TargetPath = "powershell.exe"
$Shortcut.Arguments = "-ExecutionPolicy Bypass -File `"F:\Youtube Downloader\StreamSave-Simple.ps1`""
$Shortcut.WorkingDirectory = "F:\Youtube Downloader"
$Shortcut.Description = "StreamSave YouTube Downloader - Professional video downloader"
$Shortcut.Save()

Write-Host "Desktop shortcut created successfully!" -ForegroundColor Green
Write-Host "You can now double-click 'StreamSave YouTube Downloader' on your desktop to launch the app." -ForegroundColor Cyan