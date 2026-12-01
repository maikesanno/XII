// Мост между веб-интерфейсом и Electron (безопасный, без nodeIntegration в странице)
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('beatvault', {
  install: (fileName, base64) => ipcRenderer.invoke('install', fileName, base64),
  isDesktop: true
});
