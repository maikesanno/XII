// BeatVault Desktop (Electron) — каркас.
// Веб-версия (index.html) работает и без десктопа. Десктоп добавляет:
// 1) авто-установку плагинов/китов в папки DAW,
// 2) device-flow авторизацию через браузер,
// 3) автообновление.
const { app, BrowserWindow, ipcMain, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');

function createWindow() {
  const win = new BrowserWindow({
    width: 1280, height: 840, autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true }
  });
  win.loadFile(path.join(__dirname, '..', 'index.html'));
}

// Папки DAW по умолчанию (уточни под свою аудиторию)
function dawDirs() {
  const home = os.homedir();
  return [
    path.join(home, 'Documents', 'BeatVault', 'Plugins'),
    path.join(home, 'Documents', 'BeatVault', 'DrumKits'),
    path.join(home, 'Documents', 'BeatVault', 'Samples')
  ];
}

// IPC: веб вызывает window.beatvault.install(fileName, base64)
ipcMain.handle('install', async (_e, fileName, base64) => {
  const dir = dawDirs()[0];
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, fileName), Buffer.from(base64, 'base64'));
  return { ok: true, dir };
});

app.whenReady().then(createWindow);
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
