const { app, BrowserWindow, Menu, Tray, shell, dialog, ipcMain } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');

// Keep a global reference of the window object
let mainWindow;
let tray;
let serverProcess;
const isDev = process.env.ELECTRON_IS_DEV === 'true';

// App configuration
const APP_CONFIG = {
  name: 'StreamSave YouTube Downloader',
  version: '1.0.0',
  port: 5000,
  frontendUrl: isDev ? 'http://localhost:3000' : `http://localhost:5000`
};

function createWindow() {
  // Create the browser window
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    icon: path.join(__dirname, 'assets/icon.png'),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    },
    show: false, // Don't show until ready
    titleBarStyle: 'default'
  });

  // Set window title
  mainWindow.setTitle(APP_CONFIG.name);

  // Load the app
  if (isDev) {
    // Development mode - load from Vite dev server
    mainWindow.loadURL('http://localhost:3000');
    mainWindow.webContents.openDevTools();
  } else {
    // Production mode - load from local server
    mainWindow.loadURL(`http://localhost:${APP_CONFIG.port}`);
  }

  // Show window when ready
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    
    if (!isDev) {
      // Focus the window
      mainWindow.focus();
    }
  });

  // Handle window closed
  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // Handle external links
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  // Prevent navigation to external URLs
  mainWindow.webContents.on('will-navigate', (event, navigationUrl) => {
    const parsedUrl = new URL(navigationUrl);
    if (parsedUrl.origin !== `http://localhost:${APP_CONFIG.port}` && !isDev) {
      event.preventDefault();
    }
  });
}

function createTray() {
  const trayIconPath = path.join(__dirname, 'assets/tray-icon.png');
  
  // Create tray icon (use a simple icon if the file doesn't exist)
  try {
    tray = new Tray(trayIconPath);
  } catch (error) {
    // Fallback - create a simple tray without icon
    console.log('Tray icon not found, running without system tray');
    return;
  }

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Show App',
      click: () => {
        if (mainWindow) {
          mainWindow.show();
          mainWindow.focus();
        } else {
          createWindow();
        }
      }
    },
    {
      label: 'Downloads Folder',
      click: () => {
        const downloadsPath = path.join(os.homedir(), 'Downloads', 'StreamSave');
        shell.openPath(downloadsPath);
      }
    },
    { type: 'separator' },
    {
      label: 'About',
      click: () => {
        dialog.showMessageBox(mainWindow || null, {
          type: 'info',
          title: 'About',
          message: APP_CONFIG.name,
          detail: `Version: ${APP_CONFIG.version}\n\nA professional YouTube downloader built with React and Node.js.\n\nPlease respect copyright laws and platform Terms of Service.`
        });
      }
    },
    {
      label: 'Quit',
      click: () => {
        app.quit();
      }
    }
  ]);

  tray.setContextMenu(contextMenu);
  tray.setToolTip(APP_CONFIG.name);

  // Handle tray click
  tray.on('click', () => {
    if (mainWindow) {
      if (mainWindow.isVisible()) {
        mainWindow.hide();
      } else {
        mainWindow.show();
        mainWindow.focus();
      }
    } else {
      createWindow();
    }
  });
}

function startBackendServer() {
  if (isDev) {
    console.log('Development mode - assuming backend is running separately');
    return;
  }

  return new Promise((resolve, reject) => {
    const serverPath = path.join(__dirname, 'backend/dist/server.js');
    
    if (!fs.existsSync(serverPath)) {
      console.error('Backend server not found at:', serverPath);
      reject(new Error('Backend server not found'));
      return;
    }

    console.log('Starting backend server...');
    
    serverProcess = spawn('node', [serverPath], {
      cwd: path.join(__dirname, 'backend/dist'),
      env: {
        ...process.env,
        NODE_ENV: 'production',
        PORT: APP_CONFIG.port.toString()
      }
    });

    serverProcess.stdout.on('data', (data) => {
      console.log('Backend:', data.toString());
    });

    serverProcess.stderr.on('data', (data) => {
      console.error('Backend Error:', data.toString());
    });

    serverProcess.on('close', (code) => {
      console.log(`Backend server exited with code ${code}`);
    });

    // Wait a bit for server to start
    setTimeout(() => {
      resolve();
    }, 2000);
  });
}

function stopBackendServer() {
  if (serverProcess && !serverProcess.killed) {
    console.log('Stopping backend server...');
    serverProcess.kill();
    serverProcess = null;
  }
}

// App event handlers
app.whenReady().then(async () => {
  try {
    // Start backend server in production
    if (!isDev) {
      await startBackendServer();
    }

    // Create main window
    createWindow();
    
    // Create system tray
    createTray();

    // macOS specific - recreate window when dock icon is clicked
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
      }
    });

  } catch (error) {
    console.error('Failed to start application:', error);
    
    dialog.showErrorBox(
      'Startup Error', 
      `Failed to start the application:\n\n${error.message}\n\nPlease try running as administrator or contact support.`
    );
    
    app.quit();
  }
});

// Handle app window close
app.on('window-all-closed', () => {
  // On macOS, keep app running even when all windows are closed
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// Handle app quit
app.on('before-quit', () => {
  stopBackendServer();
});

app.on('will-quit', () => {
  stopBackendServer();
});

// IPC handlers for renderer process
ipcMain.handle('get-app-info', () => {
  return {
    name: APP_CONFIG.name,
    version: APP_CONFIG.version,
    platform: process.platform,
    downloadsPath: path.join(os.homedir(), 'Downloads', 'StreamSave')
  };
});

ipcMain.handle('open-downloads-folder', () => {
  const downloadsPath = path.join(os.homedir(), 'Downloads', 'StreamSave');
  shell.openPath(downloadsPath);
});

ipcMain.handle('show-save-dialog', async (event, options) => {
  const result = await dialog.showSaveDialog(mainWindow, options);
  return result;
});

// Handle protocol for deep linking (optional)
app.setAsDefaultProtocolClient('streamsave');

// Security: Prevent new window creation
app.on('web-contents-created', (event, contents) => {
  contents.on('new-window', (event, navigationUrl) => {
    event.preventDefault();
    shell.openExternal(navigationUrl);
  });
});

console.log(`${APP_CONFIG.name} v${APP_CONFIG.version} starting...`);