(() => {
  const CHANNEL = 'beta';
  const RELEASE = { version: '0.35.0-beta.1', build: 3501 };
  const CHANNEL_URLS = {
    stable: 'https://18566268089.github.io/SDC/',
    beta: 'https://18566268089.github.io/SDC/beta/'
  };
  const desk = window.sdcDesktop || null;
  const cap = window.Capacitor || null;
  const andUpd = window.sdcAndroidUpdater || null;
  const isDesktop = !!desk;
  const economyEnabled = CHANNEL === 'beta';
  const isAndroid = !!(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform() && cap.getPlatform?.() === 'android');
  const isNative = isDesktop || isAndroid;
  const canUpdate = isDesktop || (isAndroid && !!andUpd);
  // A stale script or misplaced Pages tree must never open a different profile.
  if (document.documentElement.dataset.channel !== CHANNEL ||
      (!isNative && location.hostname === '18566268089.github.io' &&
       (location.pathname.startsWith('/SDC/beta/') !== (CHANNEL === 'beta')))) return;

  let desktopFull = false;
  if (isDesktop && typeof desk.isFullscreenSync === 'function') {
    try { desktopFull = !!desk.isFullscreenSync(); } catch {}
  }
  if (isDesktop && typeof desk.onFullscreenChange === 'function') {
    desk.onFullscreenChange(flag => {
      desktopFull = !!flag;
      document.dispatchEvent(new Event('fullscreenchange'));
    });
  }

  const progressListeners = new Set();
  if (isDesktop && typeof desk.onUpdateProgress === 'function') {
    desk.onUpdateProgress(p => progressListeners.forEach(fn => { try { fn(p); } catch {} }));
  }

  let reqSeq = 0;
  const pendingAndroid = new Map();
  function _resolveAndroid(reqId, result) {
    const fn = pendingAndroid.get(reqId);
    if (fn) { pendingAndroid.delete(reqId); fn(result); }
  }
  function _onAndroidProgress(prog) {
    progressListeners.forEach(fn => { try { fn(prog); } catch {} });
  }

  function parseTime(raw) {
    if (!raw) return 0;
    try { return Number(JSON.parse(raw)?.time) || 0; } catch { return 0; }
  }

  const blockedDisks = new Set();
  function hydrateSave(key) {
    // Keep incompatible files untouched. If this is the only copy, never
    // seed a first-run save over it. A separate valid local copy can continue.
    function keepDisk() {
      if (!economyEnabled) return;
      blockedDisks.add(key);
      return !!localStorage.getItem(key);
    }
    if (isDesktop && typeof desk.readSaveSync === 'function') {
      try {
        const diskRaw = desk.readSaveSync(key);
        if (!diskRaw) return;
        const disk = JSON.parse(diskRaw);
        if ((disk.channel === undefined ? 'stable' : disk.channel) !== CHANNEL || disk.game !== 'ember-watch') return keepDisk();
        const diskTime = parseTime(diskRaw);
        if (!diskTime) return keepDisk();
        const lsRaw = localStorage.getItem(key);
        if (economyEnabled) {
          // Timestamp alone cannot establish which currency a disk file uses.
          // A valid existing slot wins cross-version conflicts, even when older.
          const compatible = data => data.version === 30
            ? data.economyVersion === 0 || data.economyVersion === 1
            : Number.isInteger(data.version) && data.version <= 29 && data.economyVersion === undefined;
          if (!compatible(disk)) return keepDisk();
          if (lsRaw) {
            const current = JSON.parse(lsRaw);
            if (!compatible(current) || current.version !== disk.version ||
                current.economyVersion !== disk.economyVersion ||
                current.channel !== disk.channel) return keepDisk();
          }
          if (typeof decodeProgress !== 'function') return keepDisk();
          decodeProgress(diskRaw);
          blockedDisks.delete(key);
        }
        if (!lsRaw || diskTime > parseTime(lsRaw)) {
          localStorage.setItem(key, diskRaw);
        }
      } catch (e) {
        console.warn('[platform] hydrateSave failed:', e);
        return keepDisk();
      }
    }
  }

  let lastAndroidSaveAt = 0, pendingAndroidSave = null;
  const androidSlots = new Map();
  function writeAndroid({ key, raw }) {
    return cap.Plugins.Filesystem.writeFile({
      path: 'emberwatch/' + key + '.json',
      data: raw,
      directory: 'DATA',
      encoding: 'utf8',
      recursive: true
    });
  }
  // One writer per slot. The newest pending state supersedes older retries.
  function flushAndroidSlot(slot, force) {
    if (!slot.pending) return;
    slot.force ||= force;
    if (slot.writing || !slot.force && performance.now() - slot.at < 15000) return;
    const current = slot.pending;
    slot.pending = null;
    slot.force = false;
    slot.writing = true;
    slot.at = performance.now();
    Promise.resolve().then(() => writeAndroid(current)).then(() => {
      slot.writing = false;
      flushAndroidSlot(slot, false);
    }, error => {
      slot.writing = false;
      console.warn('[platform] 本机已保存，Android 磁盘副本未同步', error);
      if (slot.pending) flushAndroidSlot(slot, false);
      else slot.pending = current;
    });
  }
  function flushAndroidSave(force = false) {
    if (!isAndroid || !cap?.Plugins?.Filesystem) return;
    if (economyEnabled) {
      for (const slot of androidSlots.values()) flushAndroidSlot(slot, force);
      return;
    }
    if (!pendingAndroidSave) return;
    const now = performance.now();
    if (!force && now - lastAndroidSaveAt < 15000) return;
    const current = pendingAndroidSave;
    pendingAndroidSave = null;
    lastAndroidSaveAt = now;
    writeAndroid(current).catch(() => {});
  }

  function saveFile(key, raw, force = false) {
    if (!raw || blockedDisks.has(key)) return;
    if (isDesktop && typeof desk.writeSave === 'function') {
      try { desk.writeSave(key, raw); } catch (e) { console.warn('[platform] writeSave failed:', e); }
    } else if (isAndroid && cap?.Plugins?.Filesystem) {
      if (economyEnabled) {
        if (!androidSlots.has(key)) androidSlots.set(key, { at: 0 });
        const slot = androidSlots.get(key);
        slot.pending = { key, raw };
        flushAndroidSlot(slot, force);
      } else {
        pendingAndroidSave = { key, raw };
        flushAndroidSave(force);
      }
    }
  }

  let lastHaptic = 0;
  function haptic(kind = 'light') {
    if (!isAndroid) return;
    const now = performance.now();
    if (now - lastHaptic < 45) return;
    lastHaptic = now;
    try {
      if (cap?.Plugins?.Haptics?.impact) {
        const style = kind === 'heavy' ? 'HEAVY' : kind === 'medium' ? 'MEDIUM' : 'LIGHT';
        cap.Plugins.Haptics.impact({ style }).catch(() => {});
      } else if (navigator.vibrate) {
        navigator.vibrate(kind === 'heavy' ? 36 : kind === 'medium' ? 20 : 10);
      }
    } catch {}
  }

  async function toggleFullscreen() {
    if (isDesktop && typeof desk.toggleFullscreen === 'function') {
      desktopFull = !!(await desk.toggleFullscreen());
      return desktopFull;
    }
    return null;
  }

  function isFullscreen() {
    return isDesktop ? desktopFull : false;
  }

  function getVersionInfo() {
    try {
      if (isDesktop && typeof desk.getVersionSync === 'function') return desk.getVersionSync();
      if (isAndroid && andUpd && typeof andUpd.getVersionSync === 'function') return JSON.parse(andUpd.getVersionSync());
    } catch {}
    return { ...RELEASE, source: 'web', notes: '' };
  }

  async function nativeCheck(overrideBase) {
    if (isDesktop && typeof desk.checkUpdate === 'function') {
      return desk.checkUpdate(overrideBase || undefined);
    }
    if (isAndroid && andUpd && typeof andUpd.checkUpdateAsync === 'function') {
      return new Promise(resolve => {
        const id = 'chk-' + (++reqSeq);
        pendingAndroid.set(id, resolve);
        andUpd.checkUpdateAsync(id, overrideBase || '');
      });
    }
    return { ok: false, error: '当前环境不支持客户端热更新' };
  }

  async function checkUpdate(target = CHANNEL) {
    if (!Object.hasOwn(CHANNEL_URLS, target)) return { ok: false, error: '未知更新渠道' };
    const base = CHANNEL_URLS[target];
    try {
      const result = await nativeCheck(base);
      if (!result?.ok) return result;
      const m = result.remote;
      if (m?.channel !== target || m.baseUrl !== base || !Number.isSafeInteger(m.build) ||
          typeof m.version !== 'string' || !Array.isArray(m.files) ||
          !['index.html', 'platform.js', 'cloud.js'].every(path => m.files.some(f => f.path === path))) {
        return { ok: false, error: '更新清单与所选渠道不符，请稍后重试' };
      }
      if (target === CHANNEL && m.build <= RELEASE.build) result.hasUpdate = false;
      if (target !== CHANNEL && !result.hasUpdate) return { ok: false, error: '目标渠道暂不可用' };
      return result;
    } catch (e) { return { ok: false, error: e.message }; }
  }

  async function applyUpdate(target = CHANNEL) {
    const checked = await checkUpdate(target);
    if (!checked?.ok) return checked;
    if (!checked.hasUpdate) return { ok: false, error: '当前已是最新版本' };
    const overrideBase = CHANNEL_URLS[target];
    if (isDesktop && typeof desk.applyUpdate === 'function') {
      return desk.applyUpdate(overrideBase || undefined);
    }
    if (isAndroid && andUpd && typeof andUpd.applyUpdateAsync === 'function') {
      return new Promise(resolve => {
        const id = 'upd-' + (++reqSeq);
        pendingAndroid.set(id, resolve);
        andUpd.applyUpdateAsync(id, overrideBase || '');
      });
    }
    return { ok: false, error: '当前环境不支持客户端热更新' };
  }

  async function resetHotUpdate() {
    if (isDesktop && typeof desk.resetHotUpdate === 'function') {
      const r = await desk.resetHotUpdate();
      if (r?.ok) desk.reloadApp?.();
      return r;
    }
    if (isAndroid && andUpd && typeof andUpd.resetHotUpdate === 'function') {
      andUpd.resetHotUpdate();
      return { ok: true };
    }
    return { ok: false };
  }

  function reloadApp() {
    if (isDesktop && typeof desk.reloadApp === 'function') desk.reloadApp();
    else if (isAndroid && andUpd && typeof andUpd.reloadApp === 'function') andUpd.reloadApp();
    else location.reload();
  }

  function onUpdateProgress(fn) {
    progressListeners.add(fn);
    return () => progressListeners.delete(fn);
  }

  function openSavesDir() {
    if (isDesktop && typeof desk.openSavesDir === 'function') desk.openSavesDir();
  }

  function quitApp() {
    if (isDesktop && typeof desk.quit === 'function') desk.quit();
  }

  function reportAchievement(id) {
    if (isDesktop && typeof desk.reportAchievement === 'function') {
      try { desk.reportAchievement(id); } catch {}
    }
  }

  if (isAndroid) {
    document.addEventListener('visibilitychange', () => { if (document.hidden) flushAndroidSave(true); });
    window.addEventListener('pagehide', () => flushAndroidSave(true));
    document.addEventListener('DOMContentLoaded', () => {
      try {
        cap.Plugins?.App?.addListener?.('backButton', () => {
          document.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true }));
        });
      } catch {}
    });
  }

  window.sdcPlatform = {
    channel: CHANNEL,
    isBeta: CHANNEL === 'beta',
    economyVersion: economyEnabled ? 1 : 0,
    otherChannelUrl: CHANNEL_URLS[CHANNEL === 'beta' ? 'stable' : 'beta'],
    env: isDesktop ? 'electron' : isAndroid ? 'android' : 'web',
    isDesktop,
    isAndroid,
    isNative,
    canUpdate,
    hydrateSave,
    saveFile,
    haptic,
    toggleFullscreen,
    isFullscreen,
    getVersionInfo,
    checkUpdate,
    applyUpdate,
    resetHotUpdate,
    reloadApp,
    onUpdateProgress,
    openSavesDir,
    quitApp,
    reportAchievement,
    _resolveAndroid,
    _onAndroidProgress
  };
})();
