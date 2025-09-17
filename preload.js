const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  // App information
  getAppInfo: () => ipcRenderer.invoke('get-app-info'),
  
  // File system operations
  openDownloadsFolder: () => ipcRenderer.invoke('open-downloads-folder'),
  showSaveDialog: (options) => ipcRenderer.invoke('show-save-dialog', options),
  
  // Platform detection
  platform: process.platform,
  
  // Version info
  versions: {
    node: process.versions.node,
    chrome: process.versions.chrome,
    electron: process.versions.electron
  },
  
  // Utility functions
  isElectron: true,
  
  // Environment
  isDev: process.env.ELECTRON_IS_DEV === 'true'
});

// Additional security - remove node integration
delete window.require;
delete window.exports;
delete window.module;

console.log('Preload script loaded - Electron APIs available via window.electronAPI');