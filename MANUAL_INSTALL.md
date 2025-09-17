# MANUAL INSTALLATION GUIDE

If the automated installation scripts don't work due to PowerShell execution policies or other issues, follow these manual steps:

## Step 1: Install Node.js
1. Download and install Node.js from: https://nodejs.org/
2. Make sure to include npm in the installation
3. Restart your terminal/command prompt

## Step 2: Install Dependencies

Open Command Prompt (cmd) or PowerShell as Administrator and run these commands:

```cmd
# Navigate to the project directory
cd "F:\Youtube Downloader"

# Install main project dependencies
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

## Step 3: Install yt-dlp

Install yt-dlp using one of these methods:

### Method 1: Using pip
```cmd
pip install yt-dlp
```

### Method 2: Using conda (if you have Anaconda/Miniconda)
```cmd
conda install yt-dlp
```

### Method 3: Download executable
1. Go to: https://github.com/yt-dlp/yt-dlp/releases
2. Download `yt-dlp.exe` for Windows
3. Place it in a folder that's in your PATH, or in the project directory

## Step 4: Run the Application

```cmd
# Start development servers (both frontend and backend)
npm run dev
```

This will start:
- Frontend: http://localhost:3000
- Backend: http://localhost:5000

## Troubleshooting

### PowerShell Execution Policy Issues
If you get "execution policy" errors, run PowerShell as Administrator and execute:
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

### Node.js Not Found
- Make sure Node.js is installed and in your PATH
- Restart your terminal after installing Node.js
- Try running `node --version` to verify installation

### npm Permission Errors
- Run Command Prompt or PowerShell as Administrator
- Or use Node.js Command Prompt (comes with Node.js installation)

### yt-dlp Not Found
- Make sure yt-dlp is installed and in your PATH
- Test by running `yt-dlp --version` in terminal
- If using the executable, place it in the project root folder