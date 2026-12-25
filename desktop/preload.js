const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('sdcDesktop', {
  readSaveSync: key => ipcRenderer.sendSync('sdc:readSaveSync', key),
  writeSave: (key, raw) => ipcRenderer.send('sdc:writeSave', key, raw),
  isFullscreenSync: () => ipcRenderer.sendSync('sdc:isFullscreenSync'),
  toggleFullscreen: () => ipcRenderer.invoke('sdc:toggleFullscreen'),
  onFullscreenChange: cb => ipcRenderer.on('sdc:fullscreen', (_e, flag) => cb(flag)),
  getVersionSync: () => ipcRenderer.sendSync('sdc:getVersionSync'),
  checkUpdate: overrideBase => ipcRenderer.invoke('sdc:checkUpdate', overrideBase),
  applyUpdate: overrideBase => ipcRenderer.invoke('sdc:applyUpdate', overrideBase),
  resetHotUpdate: () => ipcRenderer.invoke('sdc:resetHotUpdate'),
  onUpdateProgress: cb => ipcRenderer.on('sdc:updateProgress', (_e, p) => cb(p)),
  reloadApp: () => ipcRenderer.send('sdc:reloadApp'),
  openSavesDir: () => ipcRenderer.send('sdc:openSavesDir'),
  quit: () => ipcRenderer.send('sdc:quit'),
  reportAchievement: id => ipcRenderer.send('sdc:achievement', id)
});
