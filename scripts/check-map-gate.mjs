// M2 Gate: Verify 5-theater UI in U2Gate across 4 viewports (667x320, 844x390,
// 1280x720, 1920x1080), theater switching, refreshed landform tactical tip,
// district container tags, tracked relic recommendation jump, and zero overflow.
import { createRequire } from 'node:module';
import { resolve, sep } from 'node:path';
import { strict as assert } from 'node:assert';

const { chromium } = createRequire(import.meta.url)('playwright-core');
const browser = await chromium.launch({ channel: process.env.SDC_BROWSER || 'chrome', headless: true });

try {
  const root = resolve('docs');
  const origin = 'https://sdc-map-m2.invalid';
  const viewports = [
    { width: 667, height: 320, touch: true },
    { width: 844, height: 390, touch: true },
    { width: 1280, height: 720, touch: false },
    { width: 1920, height: 1080, touch: false }
  ];

  const summary = [];
  for (const vp of viewports) {
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      hasTouch: vp.touch,
      isMobile: vp.touch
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
    await page.waitForTimeout(350);

    const res = await page.evaluate(() => {
      function check(ok, msg) { if (!ok) throw Error(msg); }
      init(); pendingStoryQueue = []; dialogueState = null;
      exMapPrepare({ mapId: 'crossing', seed: 353200 });
      panel('gate');
      const pane = el('panel');
      check(pane.innerText.includes('水陆通衢'), 'altar preview missing theater feature');

      // Open planning view
      pane.querySelector('[data-do="exmap-open"]').click();
      const cards = [...pane.querySelectorAll('[data-do^="exmap-theater-"].ug-tcard')];
      check(cards.length === 5, 'expected 5 theater cards, got ' + cards.length);

      // Cycle through all 5 theaters and check zero button overflow + info updates
      const seenTitles = [];
      for (const id of ['crossing', 'catacombs', 'ridge', 'basin', 'citadels']) {
        const btn = pane.querySelector('[data-do="exmap-theater-' + id + '"]');
        check(btn, 'missing card ' + id);
        btn.click();
        const th = exTheater(id);
        check(pane.innerText.includes(th.featureTitle), 'missing featureTitle for ' + id);
        check(pane.querySelectorAll('.ug-ztags span').length >= 4, 'missing district container tags for ' + id);
        check(!!pane.querySelector('.ug-formtip')?.innerText.trim(), 'missing landform tactical tip for ' + id);
        for (const b of pane.querySelectorAll('button')) {
          if (!b.clientWidth || !b.clientHeight) continue;
          check(b.scrollWidth <= b.clientWidth + 3, 'button width overflow ' + b.dataset.do + ' on ' + id + ': ' + b.scrollWidth + '>' + b.clientWidth);
          check(b.scrollHeight <= b.clientHeight + 3, 'button height overflow ' + b.dataset.do + ' on ' + id + ': ' + b.scrollHeight + '>' + b.clientHeight);
        }
        seenTitles.push(th.name);
      }

      // Track a Tier-I eligible zone-7 relic (断弦钟槌, 丧钟王庭) while on crossing -> recommend citadels button appears & switches
      setTrackedRelic('mallet');
      pane.querySelector('[data-do="exmap-theater-crossing"]').click();
      const rec = pane.querySelector('.ug-rec');
      check(rec && rec.dataset.do === 'exmap-theater-citadels', 'expected citadels recommendation for zone-7 relic');
      rec.click();
      check(exMapPreview().mapId === 'citadels', 'one-click recommended theater jump failed');

      return { seenTitles: seenTitles.length, finalTheater: exMapPreview().mapId };
    });

    assert.deepEqual(errors, []);
    summary.push(vp.width + 'x' + vp.height + ' OK (' + res.seenTitles + ' theaters)');
    await context.close();
  }
  console.log('PASS check-map-gate', summary);
} finally {
  await browser.close();
}
