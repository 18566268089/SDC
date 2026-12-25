const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('sdcDesktop', {
  readSaveSync: key => ipcRenderer.sendSync('sdc:readSaveSync', key),
  writeSave: (key, raw) => ipcRenderer.send('sdc:writeSave', key, raw),
  isFullscreenSync: () => ipcRenderer.sendSync('sdc:isFullscreenSync'),
  toggleFullscreen: () => ipcRenderer.invoke('sdc:toggleFullscreen'),
  onFullscreenChange: cb => ipcRenderer.on('sdc:fullscreen', (_e, flag) => cb(flag)),
  openSavesDir: () => ipcRenderer.send('sdc:openSavesDir'),
  quit: () => ipcRenderer.send('sdc:quit'),
  reportAchievement: id => ipcRenderer.send('sdc:achievement', id)
});
