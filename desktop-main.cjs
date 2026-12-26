const { app, BrowserWindow, ipcMain, shell } = require('electron');
const { autoUpdater } = require('electron-updater');
const path = require('node:path');
const fs = require('node:fs');

const settingsPath = () => path.join(app.getPath('userData'), 'print-settings.json');
const appUrl = 'https://juanf200611.github.io/IMPRESIONES-WJS2/login.html';
function readSettings() {
  try { return JSON.parse(fs.readFileSync(settingsPath(), 'utf8')); }
  catch { return {}; }
}
function writeSettings(value) {
  fs.mkdirSync(path.dirname(settingsPath()), { recursive: true });
  fs.writeFileSync(settingsPath(), JSON.stringify(value, null, 2), 'utf8');
  return value;
}
function createWindow() {
  const win = new BrowserWindow({
    width: 1440, height: 960, minWidth: 900, minHeight: 650,
    title: 'Papelería WJS', backgroundColor: '#f4f7fb',
    webPreferences: { preload: path.join(__dirname, 'desktop-preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  let usedLocalFallback = false;
  win.loadURL(appUrl);
  win.webContents.on('did-fail-load', (_event, errorCode, _description, validatedURL, isMainFrame) => {
    if (!usedLocalFallback && isMainFrame && errorCode !== -3 && validatedURL.startsWith('https://juanf200611.github.io/IMPRESIONES-WJS2/')) {
      usedLocalFallback = true;
      win.loadFile(path.join(__dirname, 'login.html'));
    }
  });
  win.webContents.on('will-navigate', (event, url) => {
    if (url.startsWith('https://juanf200611.github.io/IMPRESIONES-WJS2/')) return;
    event.preventDefault();
    if (url.startsWith('https://') || url.startsWith('mailto:')) shell.openExternal(url);
  });
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('mailto:')) shell.openExternal(url);
    return { action: 'deny' };
  });
}
app.whenReady().then(() => {
  ipcMain.handle('wjs:printers', async (event) => event.sender.getPrintersAsync());
  ipcMain.handle('wjs:settings:get', () => readSettings());
  ipcMain.handle('wjs:settings:set', (_event, value) => writeSettings(value));
  ipcMain.handle('wjs:print', async (_event, request) => {
    const { html, printer, paper, copies = 1 } = request || {};
    if (typeof html !== 'string' || html.length > 30_000_000) throw new Error('El documento no es válido o excede el tamaño permitido.');
    const win = new BrowserWindow({ show: false, webPreferences: { contextIsolation: true, sandbox: true } });
    try {
      await win.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
      const pageSize = paper === '80mm' ? { width: 80000, height: 300000 } : paper === '58mm' ? { width: 58000, height: 300000 } : paper || 'A4';
      return await new Promise((resolve, reject) => win.webContents.print({
        silent: false, printBackground: true, deviceName: printer || undefined,
        copies: Math.max(1, Math.min(99, Number(copies) || 1)), pageSize, margins: { marginType: paper === '80mm' || paper === '58mm' ? 'none' : 'default' }
      }, (success, failureReason) => success ? resolve({ success: true }) : reject(new Error(failureReason || 'No se pudo imprimir.'))));
    } finally { if (!win.isDestroyed()) win.destroy(); }
  });
  createWindow();
  if (app.isPackaged) {
    autoUpdater.autoDownload = true;
    autoUpdater.checkForUpdatesAndNotify().catch((error) => console.warn('No se pudo comprobar actualización de escritorio:', error.message));
  }
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
