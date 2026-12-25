(() => {
  const desk = window.sdcDesktop || null;
  const cap = window.Capacitor || null;
  const isDesktop = !!desk;
  const isAndroid = !!(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform() && cap.getPlatform?.() === 'android');
  const isNative = isDesktop || isAndroid;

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

  function parseTime(raw) {
    if (!raw) return 0;
    try { return Number(JSON.parse(raw)?.time) || 0; } catch { return 0; }
  }

  function hydrateSave(key) {
    if (isDesktop && typeof desk.readSaveSync === 'function') {
      try {
        const diskRaw = desk.readSaveSync(key);
        if (!diskRaw) return;
        const lsRaw = localStorage.getItem(key);
        if (!lsRaw || parseTime(diskRaw) > parseTime(lsRaw)) {
          localStorage.setItem(key, diskRaw);
        }
      } catch (e) {
        console.warn('[platform] hydrateSave failed:', e);
      }
    }
  }

  function saveFile(key, raw) {
    if (!raw) return;
    if (isDesktop && typeof desk.writeSave === 'function') {
      try { desk.writeSave(key, raw); } catch (e) { console.warn('[platform] writeSave failed:', e); }
    } else if (isAndroid && cap?.Plugins?.Filesystem) {
      cap.Plugins.Filesystem.writeFile({
        path: 'emberwatch/' + key + '.json',
        data: raw,
        directory: 'DATA',
        encoding: 'utf8',
        recursive: true
      }).catch(() => {});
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

  // Android native immersive mode & hardware back button -> Escape
  if (isAndroid) {
    document.addEventListener('DOMContentLoaded', () => {
      try { cap.Plugins?.StatusBar?.hide?.().catch?.(() => {}); } catch {}
      try {
        cap.Plugins?.App?.addListener?.('backButton', () => {
          document.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true }));
        });
      } catch {}
    });
  }

  window.sdcPlatform = {
    env: isDesktop ? 'electron' : isAndroid ? 'android' : 'web',
    isDesktop,
    isAndroid,
    isNative,
    hydrateSave,
    saveFile,
    haptic,
    toggleFullscreen,
    isFullscreen,
    openSavesDir,
    quitApp,
    reportAchievement
  };
})();
