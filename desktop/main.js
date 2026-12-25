const { app, BrowserWindow, Menu, ipcMain, protocol, shell } = require('electron');
const path = require('node:path');
const fs = require('node:fs');

// Register secure custom protocol so fetch(), IndexedDB, localStorage, and WebAudio work without CORS issues
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'app',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
      stream: true
    }
  }
]);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8'
};

let mainWin = null;

function savesDir() {
  const dir = path.join(app.getPath('userData'), 'saves');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function safeSavePath(key) {
  const clean = String(key || '').replace(/[^a-zA-Z0-9._-]/g, '_');
  if (!clean || clean.length > 96) return null;
  return path.join(savesDir(), clean + '.json');
}

function createWindow() {
  Menu.setApplicationMenu(null);
  mainWin = new BrowserWindow({
    title: '烬月城 · 守夜人 · 九境远征',
    width: 1280,
    height: 760,
    minWidth: 960,
    minHeight: 560,
    backgroundColor: '#06050c',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false
    }
  });

  mainWin.once('ready-to-show', () => mainWin.show());
  mainWin.on('enter-full-screen', () => mainWin?.webContents.send('sdc:fullscreen', true));
  mainWin.on('leave-full-screen', () => mainWin?.webContents.send('sdc:fullscreen', false));

  // Block accidental Ctrl+R / F5 refresh; support F11 fullscreen
  mainWin.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11') {
      event.preventDefault();
      mainWin.setFullScreen(!mainWin.isFullScreen());
    } else if (input.key === 'F5' || ((input.control || input.meta) && input.key.toLowerCase() === 'r')) {
      event.preventDefault();
    }
  });

  // Open external http/https links in default browser
  mainWin.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWin.loadURL('app://ember/index.html');
}

app.whenReady().then(() => {
  const wwwRoot = path.join(__dirname, 'www');
  protocol.handle('app', req => {
    const u = new URL(req.url);
    let rel = decodeURIComponent(u.pathname).replace(/^\/+/, '') || 'index.html';
    const full = path.resolve(wwwRoot, rel);
    if (!full.startsWith(wwwRoot) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
      return new Response('Not Found', { status: 404 });
    }
    const ext = path.extname(full).toLowerCase();
    const data = fs.readFileSync(full);
    return new Response(data, {
      status: 200,
      headers: { 'Content-Type': MIME[ext] || 'application/octet-stream' }
    });
  });

  ipcMain.on('sdc:readSaveSync', (event, key) => {
    try {
      const p = safeSavePath(key);
      event.returnValue = p && fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null;
    } catch {
      event.returnValue = null;
    }
  });

  ipcMain.on('sdc:writeSave', (_event, key, raw) => {
    try {
      const p = safeSavePath(key);
      if (!p || typeof raw !== 'string') return;
      const tmp = p + '.tmp';
      if (fs.existsSync(p)) {
        try { fs.copyFileSync(p, p + '.bak'); } catch {}
      }
      fs.writeFileSync(tmp, raw, 'utf8');
      fs.renameSync(tmp, p);
    } catch {}
  });

  ipcMain.on('sdc:isFullscreenSync', event => {
    event.returnValue = !!(mainWin && mainWin.isFullScreen());
  });

  ipcMain.handle('sdc:toggleFullscreen', () => {
    if (!mainWin) return false;
    const next = !mainWin.isFullScreen();
    mainWin.setFullScreen(next);
    return next;
  });

  ipcMain.on('sdc:openSavesDir', () => {
    shell.openPath(savesDir());
  });

  ipcMain.on('sdc:quit', () => {
    app.quit();
  });

  // Steamworks hook placeholder for future Steam commercialization
  ipcMain.on('sdc:achievement', () => {});

  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
