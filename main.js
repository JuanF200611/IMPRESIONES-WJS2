const { app, BrowserWindow } = require('electron');

function createWindow() {
  const win = new BrowserWindow({
    width: 1000,
    height: 700
  });

  win.loadURL('https://juanf200611.github.io/IMPRESIONES-WJS2/index.html');
}

app.whenReady().then(createWindow);