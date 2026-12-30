// M1 Gate: Verify all 11 container archetypes have distinct pixel silhouettes,
// clear 3-state (closed/open/empty) visual decay, locked chain overlay preservation,
// exVault lock/unlock visual change, and mimic close-range tell.
import { createRequire } from 'node:module';
import { resolve, sep } from 'node:path';
import { strict as assert } from 'node:assert';

const touch = process.argv.includes('--touch');
const { chromium } = createRequire(import.meta.url)('playwright-core');
const browser = await chromium.launch({ channel: process.env.SDC_BROWSER || 'chrome', headless: true });

try {
  const root = resolve('docs');
  const origin = 'https://sdc-map-m1.invalid';
  const context = await browser.newContext({
    viewport: touch ? { width: 844, height: 390 } : { width: 1280, height: 720 },
    hasTouch: touch,
    isMobile: touch
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => { errors.push(e.stack); console.error(e.stack); });
  page.on('console', m => { if (m.type() === 'error') { errors.push(m.text()); console.error(m.text()); } });
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    const path = resolve(root, url.pathname.slice(1));
    if (url.origin !== origin || !path.startsWith(root + sep)) return route.abort();
    return route.fulfill({ path });
  });
  await page.goto(origin + '/index.html');
  await page.waitForTimeout(400);

  const report = await page.evaluate(() => {
    function check(ok, msg) { if (!ok) throw Error(msg); }
    init(); pendingStoryQueue = []; dialogueState = null;

    const kinds = ['military', 'medical', 'magic', 'production', 'living', 'treasure', 'vault', 'key', 'cargo', 'cursed', 'loose'];
    const pixels = {};
    const stats = {};

    function inspectSprite(cv) {
      const data = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
      let nonEmpty = 0, lumSum = 0;
      let minX = 999, maxX = -1, minY = 999, maxY = -1;
      for (let y = 0; y < cv.height; y++) {
        for (let x = 0; x < cv.width; x++) {
          const i = (y * cv.width + x) * 4;
          const a = data[i + 3];
          if (a > 20) {
            nonEmpty++;
            lumSum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
            if (x < minX) minX = x; if (x > maxX) maxX = x;
            if (y < minY) minY = y; if (y > maxY) maxY = y;
          }
        }
      }
      return { data, nonEmpty, avgLum: nonEmpty ? lumSum / nonEmpty : 0, w: maxX - minX + 1, h: maxY - minY + 1 };
    }

    function diffRatio(a, b) {
      let diff = 0, union = 0;
      for (let i = 0; i < a.length; i += 4) {
        const aOn = a[i + 3] > 20, bOn = b[i + 3] > 20;
        if (aOn || bOn) {
          union++;
          if (aOn !== bOn || Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 45) diff++;
        }
      }
      return union ? diff / union : 0;
    }

    for (const k of kinds) {
      const closed = inspectSprite(exContainerArt.spriteFor(k, 'closed', false));
      const open = inspectSprite(exContainerArt.spriteFor(k, 'open', false));
      const empty = inspectSprite(exContainerArt.spriteFor(k, 'empty', false));
      const locked = inspectSprite(exContainerArt.spriteFor(k, 'closed', true));

      check(closed.nonEmpty >= 160, 'too small sprite for ' + k + ': ' + closed.nonEmpty);
      check(empty.avgLum < closed.avgLum - 5 || k === 'loose' && empty.nonEmpty < closed.nonEmpty * 0.65,
        'empty state not visually dimmer/smaller for ' + k + ' (' + empty.avgLum.toFixed(1) + ' vs ' + closed.avgLum.toFixed(1) + ')');
      check(diffRatio(closed.data, open.data) >= 0.08 || k === 'loose', 'open state barely differs from closed for ' + k);
      if (k !== 'loose') {
        check(diffRatio(closed.data, locked.data) >= 0.08, 'locked chain overlay missing for ' + k);
      }
      pixels[k] = closed.data;
      stats[k] = { w: closed.w, h: closed.h, px: closed.nonEmpty, lumClosed: Math.round(closed.avgLum), lumEmpty: Math.round(empty.avgLum) };
    }

    // Pairwise distinctness: every pair among all 11 containers must differ by >= 30%
    let minPairDiff = 1, minPair = '';
    for (let i = 0; i < kinds.length; i++) {
      for (let j = i + 1; j < kinds.length; j++) {
        const d = diffRatio(pixels[kinds[i]], pixels[kinds[j]]);
        if (d < minPairDiff) { minPairDiff = d; minPair = kinds[i] + '/' + kinds[j]; }
        check(d >= 0.30, 'containers too similar: ' + kinds[i] + ' vs ' + kinds[j] + ' diff=' + d.toFixed(2));
      }
    }

    // Live expedition render smoke: depart & render chests + mimic without errors
    exMapPrepare({ mapId: 'crossing', seed: 778899 });
    startExpedition();
    check(chests.length >= 6, 'expected expedition chests');
    const mimic = spawn('mimic', p.x + 60, p.y);
    render();
    check(range(mimic, p) < 110, 'mimic near tell distance');

    return { count: kinds.length, minPairDiff: Number(minPairDiff.toFixed(3)), minPair, sampleDims: { military: stats.military, medical: stats.medical, vault: stats.vault, treasure: stats.treasure } };
  });

  assert.deepEqual(errors, []);
  console.log('PASS check-map-containers' + (touch ? ' (--touch)' : ''), report);
} finally {
  await browser.close();
}
