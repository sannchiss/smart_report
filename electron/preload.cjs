const { contextBridge, ipcRenderer } = require('electron')

// Exponer API segura al contexto de la ventana Chromium
contextBridge.exposeInMainWorld('electronAPI', {
  platform: process.platform,
  isElectron: true,
  send: (channel, data) => ipcRenderer.send(channel, data),
  receive: (channel, func) => ipcRenderer.on(channel, (event, ...args) => func(...args))
})
