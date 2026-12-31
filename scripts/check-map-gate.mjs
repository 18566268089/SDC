// M2 Gate: Verify 5-theater UI in U2Gate across 4 viewports (667x320, 844x390,
// 1280x720, 1920x1080), theater switching, refreshed landform tactical tip,
// district container tags, tracked relic recommendation jump, and zero overflow.
// Also load a legacy camp plan and use mouse/touch controls through deployment.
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
    page.setDefaultTimeout(6500);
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
    await page.waitForFunction(() => !document.body.inert && DB.ready && readyToSave);

    const pane = page.locator('#panel');
    const press = target => vp.touch ? target.tap() : target.click();
    const action = cmd => pane.locator('[data-do="' + cmd + '"]');
    const card = id => pane.locator('.ug-tcard[data-do="exmap-theater-' + id + '"]');
    await page.evaluate(() => {
      init(); pendingStoryQueue = []; dialogueState = null;
      exMapPrepare({ mapId: 'crossing', seed: 353200 });
      panel('gate');
    });
    assert.match(await pane.innerText(), /水陆通衢/, 'altar preview missing theater feature');
    // Map 3.0: Verify all 5 maps + live organic blueprint SVG are directly selectable on the Gate first screen!
    assert.equal(await pane.locator('.ug-mapstrip .ug-mcard[data-do^="exmap-theater-"]').count(), 5, 'first screen must show all 5 map cards');
    assert.equal(await pane.locator('.ug-mini-chart svg').count(), 1, 'first screen must show live organic blueprint SVG');
    await press(pane.locator('.ug-mcard[data-do="exmap-theater-catacombs"]'));
    assert.equal(await page.evaluate(() => exMapPreview().mapId), 'catacombs', 'first-screen click should switch map immediately');
    await press(pane.locator('.ug-mcard[data-do="exmap-theater-crossing"]'));
    assert.equal(await page.evaluate(() => exMapPreview().mapId), 'crossing');
    await press(action('exmap-open'));
    assert.equal(await pane.locator('[data-do^="exmap-theater-"].ug-tcard').count(), 5);
    assert.equal(await pane.locator('[data-do^="exmap-size-"],[data-do^="exmap-prefer-"]').count(), 0, 'obsolete map controls are still available');
    assert.doesNotMatch(await pane.innerText(), /自由规模|地图规模|指定地区/);

    const theaters = ['crossing', 'catacombs', 'ridge', 'basin', 'citadels'];
    for (const id of theaters) {
      await press(card(id));
      await pane.evaluate((pane, id) => {
        function check(ok, msg) { if (!ok) throw Error(msg); }
        const th = exTheater(id);
        check(exMapPreview().mapId === id, 'wrong active theater for ' + id);
        check(pane.querySelector('.ug-tcard[aria-pressed=true]')?.dataset.do === 'exmap-theater-' + id, 'wrong selected card for ' + id);
        check(pane.querySelector('[data-do="depart"]').innerText.includes(th.name), 'departure missing theater name for ' + id);
        check(pane.innerText.includes(th.featureTitle), 'missing featureTitle for ' + id);
        check(pane.querySelectorAll('.ug-ztags span').length >= 4, 'missing district container tags for ' + id);
        check(!!pane.querySelector('.ug-formtip')?.innerText.trim(), 'missing landform tactical tip for ' + id);
        for (const b of pane.querySelectorAll('button')) {
          if (!b.clientWidth || !b.clientHeight) continue;
          check(b.scrollWidth <= b.clientWidth + 3, 'button width overflow ' + b.dataset.do + ' on ' + id + ': ' + b.scrollWidth + '>' + b.clientWidth);
          check(b.scrollHeight <= b.clientHeight + 3, 'button height overflow ' + b.dataset.do + ' on ' + id + ': ' + b.scrollHeight + '>' + b.clientHeight);
        }
      }, id);
    }

    // Track a Tier-I eligible zone-7 relic (断弦钟槌, 丧钟王庭) while on crossing.
    await page.evaluate(() => setTrackedRelic('mallet'));
    await press(card('crossing'));
    const rec = pane.locator('.ug-rec');
    assert.equal(await rec.getAttribute('data-do'), 'exmap-theater-citadels');
    await press(rec);
    assert.equal(await page.evaluate(() => exMapPreview().mapId), 'citadels');

    // A saved camp briefing predating theater cards must not stay in free-size mode.
    const seed = 340803;
    await page.evaluate(seed => {
      init(); pendingStoryQueue = []; dialogueState = null;
      const save = snapshot();
      save.exProfile.map = { generation: 3, size: 'medium', prefer: 2, seed, entryIndex: 0,
        tracked: '', sample: false, zonesRequired: [], paid: [] };
      restoreProgress(decodeProgress(JSON.stringify(save)));
      panel('gate');
    }, seed);
    assert.match(await action('depart').innerText(), /赤焰矿岭/);
    await press(action('exmap-open'));
    assert.equal(await card('ridge').getAttribute('aria-pressed'), 'true');
    await press(action('exmap-river'));
    assert.equal(await page.evaluate(() => exMapPreview().version), 2);
    await press(card('catacombs'));
    await press(action('exmap-entry-1'));
    await press(action('exmap-close'));
    assert.match(await action('depart').innerText(), /烬月地牢/);
    await press(action('exmap-open'));
    assert.equal(await card('catacombs').getAttribute('aria-pressed'), 'true');
    assert.equal(await action('exmap-entry-1').getAttribute('aria-pressed'), 'true');
    const deployment = () => page.evaluate(() => {
      const m = home ? exMapPreview() : route.exMap;
      return { home, id: m.mapId, seed: m.seed, form: m.form, entry: m.entryIndex };
    });
    const expected = { home: true, id: 'catacombs', seed, form: 'dungeon', entry: 1 };
    assert.deepEqual(await deployment(), expected);
    // Reselecting the same card and stale pre-upgrade commands must not reset the plan.
    await press(card('catacombs'));
    for (const cmd of ['exmap-prefer-3', 'exmap-size-medium']) {
      await page.evaluate(cmd => exMapCommand(cmd), cmd);
      assert.deepEqual(await deployment(), expected, 'unexpected change after ' + cmd);
    }
    await press(action('depart'));
    assert.deepEqual(await deployment(), { ...expected, home: false });

    assert.deepEqual(errors, []);
    summary.push(vp.width + 'x' + vp.height + ' OK (' + theaters.length + ' theaters, legacy → river → dungeon)');
    await context.close();
  }
  console.log('PASS check-map-gate', summary);
} finally {
  await browser.close();
}
