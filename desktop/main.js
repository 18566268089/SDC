const { app, BrowserWindow, Menu, ipcMain, protocol, shell, net } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const crypto = require('node:crypto');

const DEFAULT_REMOTE_BASE = 'https://18566268089.github.io/SDC/';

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
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8'
};

let mainWin = null;
const wwwRoot = path.join(__dirname, 'www');

function savesDir() {
  const dir = path.join(app.getPath('userData'), 'saves');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function hotBaseDir() {
  const dir = path.join(app.getPath('userData'), 'hot-update');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function hotActiveDir() {
  return path.join(hotBaseDir(), 'active');
}

function safeSavePath(key) {
  const clean = String(key || '').replace(/[^a-zA-Z0-9._-]/g, '_');
  if (!clean || clean.length > 96) return null;
  return path.join(savesDir(), clean + '.json');
}

function readJsonSafe(filePath) {
  try {
    if (!fs.existsSync(filePath)) return null;
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return null;
  }
}

function bundledManifest() {
  return readJsonSafe(path.join(wwwRoot, 'version.json')) || {
    version: app.getVersion(),
    build: 0,
    notes: '',
    baseUrl: DEFAULT_REMOTE_BASE,
    files: []
  };
}

function activeHotManifest() {
  const act = hotActiveDir();
  const hm = readJsonSafe(path.join(act, 'version.json'));
  const bm = bundledManifest();
  if (!hm || !fs.existsSync(path.join(act, 'index.html'))) return null;
  if ((hm.build || 0) < (bm.build || 0)) return null;
  return hm;
}

function currentVersionInfo() {
  const hm = activeHotManifest();
  const bm = bundledManifest();
  const cur = hm || bm;
  return {
    version: cur.version || app.getVersion(),
    build: cur.build || 0,
    notes: cur.notes || '',
    time: cur.time || '',
    source: hm ? 'hot' : 'bundled',
    bundledVersion: bm.version || app.getVersion(),
    baseUrl: cur.baseUrl || DEFAULT_REMOTE_BASE,
    files: Array.isArray(cur.files) ? cur.files : []
  };
}

function fileSha256(filePath) {
  const buf = fs.readFileSync(filePath);
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function resolveServedFile(rel) {
  const clean = rel.replace(/^\/+/, '');
  if (!clean || clean.includes('..') || clean.includes('\\')) return null;
  const hm = activeHotManifest();
  if (hm) {
    const hotPath = path.resolve(hotActiveDir(), clean);
    if (hotPath.startsWith(hotActiveDir()) && fs.existsSync(hotPath) && !fs.statSync(hotPath).isDirectory()) {
      return hotPath;
    }
  }
  const bundledPath = path.resolve(wwwRoot, clean);
  if (bundledPath.startsWith(wwwRoot) && fs.existsSync(bundledPath) && !fs.statSync(bundledPath).isDirectory()) {
    return bundledPath;
  }
  return null;
}

function safeRelPath(p) {
  return typeof p === 'string' && /^[a-zA-Z0-9._/-]+$/.test(p) && !p.includes('..') && !p.startsWith('/');
}

async function fetchBuffer(url) {
  const res = await net.fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error('HTTP ' + res.status + ' ' + url);
  return Buffer.from(await res.arrayBuffer());
}

async function checkRemoteUpdate(overrideBaseUrl) {
  const local = currentVersionInfo();
  const base = (overrideBaseUrl || local.baseUrl || DEFAULT_REMOTE_BASE).replace(/\/?$/, '/');
  const buf = await fetchBuffer(base + 'version.json?t=' + Date.now());
  const remote = JSON.parse(buf.toString('utf8'));
  if (!remote || typeof remote.version !== 'string' || !Array.isArray(remote.files)) {
    throw new Error('远端版本清单格式无效');
  }
  const localHashes = new Map();
  for (const f of local.files) localHashes.set(f.path, f.sha256);
  const changedFiles = [];
  for (const rf of remote.files) {
    if (!safeRelPath(rf.path)) continue;
    let curHash = localHashes.get(rf.path);
    if (!curHash) {
      const existing = resolveServedFile(rf.path);
      if (existing) curHash = fileSha256(existing);
    }
    if (curHash !== rf.sha256) changedFiles.push(rf);
  }
  const hasUpdate = (remote.build || 0) > (local.build || 0) || (remote.version !== local.version && changedFiles.length > 0);
  const downloadBytes = changedFiles.reduce((s, f) => s + (f.size || 0), 0);
  return { hasUpdate, local, remote, changedFiles, downloadBytes };
}

async function applyRemoteUpdate(overrideBaseUrl) {
  const info = await checkRemoteUpdate(overrideBaseUrl);
  if (!info.hasUpdate && info.changedFiles.length === 0) {
    return { ok: true, alreadyLatest: true, version: info.local.version, downloadedCount: 0 };
  }
  const base = (overrideBaseUrl || info.remote.baseUrl || DEFAULT_REMOTE_BASE).replace(/\/?$/, '/');
  const staging = path.join(hotBaseDir(), 'staging-' + Date.now());
  fs.mkdirSync(staging, { recursive: true });
  try {
    // Preserve previously active hot-updated files that did not change
    const prevAct = hotActiveDir();
    if (activeHotManifest()) {
      for (const f of info.remote.files) {
        if (!safeRelPath(f.path)) continue;
        const src = path.resolve(prevAct, f.path);
        if (src.startsWith(prevAct) && fs.existsSync(src)) {
          const dst = path.resolve(staging, f.path);
          fs.mkdirSync(path.dirname(dst), { recursive: true });
          fs.copyFileSync(src, dst);
        }
      }
    }
    let done = 0;
    const total = info.changedFiles.length;
    for (const rf of info.changedFiles) {
      mainWin?.webContents.send('sdc:updateProgress', { step: done + 1, total, file: rf.path });
      const data = await fetchBuffer(base + rf.path + '?b=' + (info.remote.build || Date.now()));
      const gotHash = crypto.createHash('sha256').update(data).digest('hex');
      if (rf.sha256 && gotHash !== rf.sha256) {
        throw new Error('文件校验失败：' + rf.path);
      }
      const dst = path.resolve(staging, rf.path);
      if (!dst.startsWith(staging)) throw new Error('非法路径：' + rf.path);
      fs.mkdirSync(path.dirname(dst), { recursive: true });
      fs.writeFileSync(dst, data);
      done++;
    }
    // Ensure index.html is always present in active dir for fast check
    const stageIdx = path.join(staging, 'index.html');
    if (!fs.existsSync(stageIdx)) {
      const existingIdx = resolveServedFile('index.html');
      if (existingIdx) fs.copyFileSync(existingIdx, stageIdx);
    }
    fs.writeFileSync(path.join(staging, 'version.json'), JSON.stringify(info.remote, null, 2), 'utf8');

    const backup = path.join(hotBaseDir(), 'prev');
    fs.rmSync(backup, { recursive: true, force: true });
    if (fs.existsSync(prevAct)) fs.renameSync(prevAct, backup);
    fs.renameSync(staging, prevAct);
    fs.rmSync(backup, { recursive: true, force: true });
    return { ok: true, alreadyLatest: false, version: info.remote.version, build: info.remote.build, downloadedCount: done };
  } catch (err) {
    fs.rmSync(staging, { recursive: true, force: true });
    throw err;
  }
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

  mainWin.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11') {
      event.preventDefault();
      mainWin.setFullScreen(!mainWin.isFullScreen());
    } else if (input.key === 'F5' || ((input.control || input.meta) && input.key.toLowerCase() === 'r')) {
      event.preventDefault();
    }
  });

  mainWin.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWin.loadURL('app://ember/index.html');
}

app.whenReady().then(() => {
  protocol.handle('app', req => {
    const u = new URL(req.url);
    const rel = decodeURIComponent(u.pathname).replace(/^\/+/, '') || 'index.html';
    const full = resolveServedFile(rel);
    if (!full) return new Response('Not Found', { status: 404 });
    const ext = path.extname(full).toLowerCase();
    return new Response(fs.readFileSync(full), {
      status: 200,
      headers: {
        'Content-Type': MIME[ext] || 'application/octet-stream',
        'Cache-Control': 'no-store'
      }
    });
  });

  ipcMain.on('sdc:readSaveSync', (event, key) => {
    try {
      const p = safeSavePath(key);
      event.returnValue = p ? fs.readFileSync(p, 'utf8') : '';
    } catch (error) {
      // Only an absent file may create a fresh slot. Signal other I/O failures
      // as an unreadable copy so a beta renderer will suspend disk writes.
      event.returnValue = error.code === 'ENOENT' ? null : '';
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

  ipcMain.on('sdc:getVersionSync', event => {
    event.returnValue = currentVersionInfo();
  });

  ipcMain.handle('sdc:checkUpdate', async (_e, overrideBase) => {
    try {
      return { ok: true, ...(await checkRemoteUpdate(overrideBase)) };
    } catch (err) {
      return { ok: false, error: err?.message || String(err) };
    }
  });

  ipcMain.handle('sdc:applyUpdate', async (_e, overrideBase) => {
    try {
      return await applyRemoteUpdate(overrideBase);
    } catch (err) {
      return { ok: false, error: err?.message || String(err) };
    }
  });

  ipcMain.handle('sdc:resetHotUpdate', () => {
    try {
      fs.rmSync(hotActiveDir(), { recursive: true, force: true });
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err?.message || String(err) };
    }
  });

  ipcMain.on('sdc:reloadApp', () => {
    if (mainWin) mainWin.loadURL('app://ember/index.html');
  });

  ipcMain.on('sdc:openSavesDir', () => {
    shell.openPath(savesDir());
  });

  ipcMain.on('sdc:quit', () => {
    app.quit();
  });

  ipcMain.on('sdc:achievement', () => {});

  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
