// M0 Gate: 5 theaters table integrity, wide dynamic bounds (3120..3840),
// 4 outdoor theaters x 30 seeds = 120 maps preflight + reachability,
// dynamic landform refresh, stage clocks, and legacy v31/v33 save compatibility.
import { createRequire } from 'node:module';
import { resolve, sep } from 'node:path';
import { strict as assert } from 'node:assert';

const { chromium } = createRequire(import.meta.url)('playwright-core');
const browser = await chromium.launch({ channel: process.env.SDC_BROWSER || 'chrome', headless: true });

try {
  const root = resolve('docs');
  const origin = 'https://sdc-map-m0.invalid';
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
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

    // 1. Verify 5 theaters cover all 9 zones & all 4 boss zones
    const theaters = exTheaters();
    check(theaters.length === 5, 'expected 5 theaters, got ' + theaters.length);
    const allZ = new Set(), allBoss = new Set();
    for (const th of theaters) {
      check(th.bounds[0] >= 2640 && th.bounds[0] <= 3840 && th.bounds[1] >= 1398 && th.bounds[1] <= 1920, 'bounds ' + th.id);
      check(th.stages.length === 3 && th.stages[0] < th.stages[1] && th.stages[1] < th.stages[2], 'stages ' + th.id);
      for (const z of [...th.coreZones, ...th.poolZones]) {
        allZ.add(z);
        if ([0, 2, 6, 7].includes(z)) allBoss.add(z);
      }
    }
    check(allZ.size === 9, '9 zones coverage: ' + allZ.size);
    check(allBoss.size === 4, '4 boss zones coverage: ' + allBoss.size);

    // 2. Verify 4 outdoor/semi-indoor theaters x 30 seeds = 120 maps preflight & dynamic refresh
    const outdoorIds = ['crossing', 'ridge', 'basin', 'citadels'];
    const summary = {};
    for (const id of outdoorIds) {
      const th = exTheater(id);
      const formsSeen = new Set();
      let passed = 0;
      for (let i = 0; i < 30; i++) {
        const seed = (353100 + i * 7919 + id.charCodeAt(0) * 131) >>> 0;
        const m = exMapPrepare({ mapId: id, seed });
        check(m.mapId === id, 'mapId mismatch ' + id);
        check(m.bounds.w === th.bounds[0] && m.bounds.h === th.bounds[1], 'bounds mismatch ' + id);
        check(JSON.stringify(exMapStages(m)) === JSON.stringify(th.stages), 'stages mismatch ' + id);
        check(th.coreZones.every(z => m.zones.includes(z)), 'missing coreZones in ' + id);
        check(exWorldPreflight(m), 'preflight failed ' + id + ' seed ' + seed);
        formsSeen.add(m.form);
        passed++;
      }
      // Verify determinism on seed 0
      const a = exMapPrepare({ mapId: id, seed: 353100 });
      const b = exMapPrepare({ mapId: id, seed: 353100 });
      check(a.form === b.form && JSON.stringify(a.zones) === JSON.stringify(b.zones) && a.areas[0].x === b.areas[0].x, 'determinism failed ' + id);
      check(formsSeen.size >= 2, 'expected >=2 refreshed forms for ' + id + ', got ' + [...formsSeen]);
      summary[id] = { passed, bounds: th.bounds, stages: th.stages, forms: [...formsSeen] };
    }

    // 3. Depart into widest theater (citadels 3840x1880), verify W/MAXY/world resize, stage clock, save/reload roundtrip
    exMapPrepare({ mapId: 'citadels', seed: 912345 });
    startExpedition();
    check(W === 3840 && MAXY === MINY + 1880, 'expected W=3840 MAXY=' + (MINY + 1880) + ', got ' + W + '/' + MAXY);
    check(world.width === 3840 && world.height === MAXY + 80, 'world canvas size mismatch ' + world.width + 'x' + world.height);
    check(exMapStages(route.exMap)[1] === 870, 'citadels blood moon should be 870s');
    // Check stage does NOT advance to dusk at old 200s mark, DOES advance at 480s
    exMapTick(210);
    check(route.exMap.stage === 0, 'citadels should still be stage 0 at 210s, got ' + route.exMap.stage);
    exMapTick(280);
    check(route.exMap.stage === 1, 'citadels should be stage 1 at 490s, got ' + route.exMap.stage);

    // Save wide expedition, return to camp (W resets to 2640), then decode & restore wide save!
    const wideSnap = JSON.stringify(snapshot());
    home = true; setMapBounds();
    check(W === BASE_W && world.width === BASE_W, 'camp should reset W to BASE_W');
    const decodedWide = decodeProgress(wideSnap);
    check(decodedWide.level.route.exMap.mapId === 'citadels' && decodedWide.level.route.exMap.bounds.w === 3840, 'decoded wide map metadata');
    restoreProgress(decodedWide);
    check(!home && W === 3840 && MAXY === MINY + 1880, 'restored wide expedition bounds');

    // 4. Verify legacy camp & in-flight saves without mapId/bounds still decode cleanly & infer mapId
    init(); pendingStoryQueue = []; dialogueState = null;
    exMapPrepare({ size: 'medium', prefer: 2, seed: 340803 });
    check(exInferMapId(exProfile.map) === 'ridge', 'infer ridge from medium+prefer2');
    startExpedition();
    check(W === 2640 && MAXY === MINY + 1398, 'legacy prepare without mapId stays 2640x1398');
    const legacySnap = JSON.stringify(snapshot());
    const decodedLegacy = decodeProgress(legacySnap);
    restoreProgress(decodedLegacy);
    check(!home && W === 2640, 'restored legacy 2640 expedition');

    // 5. Verify catacombs table & safe fallback in M0
    const cat = exMapPrepare({ mapId: 'catacombs', seed: 445566 });
    check(cat.mapId === 'catacombs' && cat.bounds.w === 3280 && cat.bounds.h === 1560, 'catacombs bounds');

    return { theaters: theaters.length, summary, wideCanvas: [3840, MINY + 1880 + 80] };
  });

  assert.deepEqual(errors, []);
  console.log('PASS check-map-m0', report);
} finally {
  await browser.close();
}
