const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('wjsDesktop', Object.freeze({
  listPrinters: () => ipcRenderer.invoke('wjs:printers'),
  getPrintSettings: () => ipcRenderer.invoke('wjs:settings:get'),
  savePrintSettings: (settings) => ipcRenderer.invoke('wjs:settings:set', settings),
  printDocument: (request) => ipcRenderer.invoke('wjs:print', request)
}));
