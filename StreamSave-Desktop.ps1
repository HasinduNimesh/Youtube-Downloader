# StreamSave YouTube Downloader - PowerShell Desktop Launcher
# Advanced launcher with better Windows integration

param(
    [switch]$Minimized,
    [switch]$NoGUI
)

# Set window title
$Host.UI.RawUI.WindowTitle = "StreamSave YouTube Downloader"

# App configuration
$AppName = "StreamSave YouTube Downloader"
$AppVersion = "1.0.0"
$AppDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$BackendDir = Join-Path $AppDir "backend"
$DownloadsDir = Join-Path $env:USERPROFILE "Downloads\StreamSave"
$ServerUrl = "http://localhost:5000"

# Colors for output
$ColorInfo = "Cyan"
$ColorSuccess = "Green"
$ColorWarning = "Yellow"
$ColorError = "Red"

function Write-ColorText {
    param($Text, $Color = "White")
    Write-Host $Text -ForegroundColor $Color
}

function Show-Banner {
    Clear-Host
    Write-ColorText "`n=========================================" $ColorInfo
    Write-ColorText "    $AppName" $ColorInfo
    Write-ColorText "           Desktop Edition v$AppVersion" $ColorInfo
    Write-ColorText "=========================================" $ColorInfo
    Write-ColorText ""
}

function Test-Dependencies {
    Write-ColorText "Checking dependencies..." $ColorInfo
    
    # Check Node.js
    try {
        $nodeVersion = node --version 2>$null
        if ($nodeVersion) {
            Write-ColorText "✓ Node.js found: $nodeVersion" $ColorSuccess
        } else {
            throw "Node.js not found"
        }
    } catch {
        Write-ColorText "✗ Node.js is not installed or not in PATH" $ColorError
        Write-ColorText "Please install Node.js from https://nodejs.org/" $ColorWarning
        return $false
    }
    
    # Check Python
    try {
        $pythonVersion = python --version 2>$null
        if ($pythonVersion) {
            Write-ColorText "✓ Python found: $pythonVersion" $ColorSuccess
        } else {
            Write-ColorText "⚠ Python not found - installing via winget..." $ColorWarning
            winget install Python.Python.3.12
        }
    } catch {
        Write-ColorText "⚠ Python installation may be needed" $ColorWarning
    }
    
    # Check yt-dlp
    try {
        $ytdlpVersion = yt-dlp --version 2>$null
        if ($ytdlpVersion) {
            Write-ColorText "✓ yt-dlp found: $ytdlpVersion" $ColorSuccess
        } else {
            Write-ColorText "⚠ yt-dlp not found - app will try to use virtual environment" $ColorWarning
        }
    } catch {
        Write-ColorText "⚠ yt-dlp not in PATH - using fallback method" $ColorWarning
    }
    
    return $true
}

function Initialize-App {
    Write-ColorText "Initializing StreamSave..." $ColorInfo
    
    # Create downloads directory
    if (-not (Test-Path $DownloadsDir)) {
        New-Item -ItemType Directory -Path $DownloadsDir -Force | Out-Null
        Write-ColorText "✓ Created downloads directory: $DownloadsDir" $ColorSuccess
    } else {
        Write-ColorText "✓ Downloads directory exists: $DownloadsDir" $ColorSuccess
    }
    
    # Check backend files
    if (-not (Test-Path (Join-Path $BackendDir "dist\server.js"))) {
        Write-ColorText "✗ Backend not built. Please run 'npm run build' first." $ColorError
        return $false
    }
    
    return $true
}

function Start-BackendServer {
    Write-ColorText "Starting backend server..." $ColorInfo
    
    try {
        # Start the backend server in a new PowerShell window
        $backendProcess = Start-Process -FilePath "powershell.exe" -ArgumentList @(
            "-NoProfile",
            "-WindowStyle", "Minimized",
            "-Command", "cd '$BackendDir'; npm start"
        ) -PassThru
        
        # Wait for server to start
        Start-Sleep -Seconds 3
        
        # Test if server is responding
        try {
            $response = Invoke-WebRequest -Uri $ServerUrl -TimeoutSec 5 -UseBasicParsing
            Write-ColorText "✓ Backend server started successfully" $ColorSuccess
            return $backendProcess
        } catch {
            Write-ColorText "⚠ Backend server may still be starting..." $ColorWarning
            return $backendProcess
        }
    } catch {
        Write-ColorText "✗ Failed to start backend server" $ColorError
        Write-ColorText $_.Exception.Message $ColorError
        return $null
    }
}

function Open-App {
    Write-ColorText "Opening StreamSave in your default browser..." $ColorInfo
    Write-ColorText ""
    Write-ColorText "=========================================" $ColorSuccess
    Write-ColorText "   App URL: $ServerUrl" $ColorSuccess
    Write-ColorText "   Downloads: $DownloadsDir" $ColorSuccess
    Write-ColorText "=========================================" $ColorSuccess
    Write-ColorText ""
    
    # Open in default browser
    Start-Process $ServerUrl
}

function Show-AppInfo {
    Write-ColorText "StreamSave is now running!" $ColorSuccess
    Write-ColorText ""
    Write-ColorText "Usage:" $ColorInfo
    Write-ColorText "• The app should open automatically in your browser" $ColorInfo
    Write-ColorText "• Paste YouTube URLs and download videos/audio" $ColorInfo
    Write-ColorText "• Files are saved to: $DownloadsDir" $ColorInfo
    Write-ColorText ""
    Write-ColorText "Controls:" $ColorWarning
    Write-ColorText "• Press 'Q' or 'Ctrl+C' to quit" $ColorWarning
    Write-ColorText "• Press 'O' to open the app again" $ColorWarning
    Write-ColorText "• Press 'D' to open downloads folder" $ColorWarning
    Write-ColorText ""
}

function Stop-App {
    param($BackendProcess)
    
    Write-ColorText ""
    Write-ColorText "Stopping StreamSave..." $ColorWarning
    
    # Stop backend process
    if ($BackendProcess -and !$BackendProcess.HasExited) {
        $BackendProcess.Kill()
        Write-ColorText "✓ Backend server stopped" $ColorSuccess
    }
    
    # Kill any remaining node processes for this app
    Get-Process -Name "node" -ErrorAction SilentlyContinue | 
        Where-Object { $_.Path -like "*$AppDir*" } | 
        Stop-Process -Force
    
    Write-ColorText "✓ StreamSave stopped successfully" $ColorSuccess
    Write-ColorText ""
    Write-ColorText "Thank you for using StreamSave!" $ColorInfo
}

# Main execution
try {
    Show-Banner
    
    if (-not (Test-Dependencies)) {
        exit 1
    }
    
    if (-not (Initialize-App)) {
        exit 1
    }
    
    $backendProcess = Start-BackendServer
    if (-not $backendProcess) {
        exit 1
    }
    
    Open-App
    Show-AppInfo
    
    # Wait for user input
    do {
        $key = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
        switch ($key.Character) {
            'q' { break }
            'Q' { break }
            'o' { Start-Process $ServerUrl }
            'O' { Start-Process $ServerUrl }
            'd' { Start-Process $DownloadsDir }
            'D' { Start-Process $DownloadsDir }
            default { 
                if ($key.VirtualKeyCode -eq 67 -and $key.ControlKeyState -match "LeftCtrlPressed|RightCtrlPressed") {
                    break # Ctrl+C
                }
            }
        }
    } while ($true)
    
} catch {
    Write-ColorText "An error occurred: $($_.Exception.Message)" $ColorError
} finally {
    Stop-App -BackendProcess $backendProcess
    if (-not $NoGUI) {
        Write-ColorText "Press any key to exit..."
        $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown") | Out-Null
    }
}