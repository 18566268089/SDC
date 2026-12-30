// M4 gate: Nine Realms squad linking (patrol/guard/bridge/blood moon), 0.55s stealth alert gauge + cover decay,
// 140px combat noise alert, Blood Moon hunting squad, mimic return, district clear secret reveal, and 10 abyss mutators.
import { createRequire } from 'node:module';
import { resolve, sep } from 'node:path';
import { strict as assert } from 'node:assert';

const { chromium } = createRequire(import.meta.url)('playwright-core');
const browser = await chromium.launch({ channel: process.env.SDC_BROWSER || 'chrome', headless: true });

try {
 const root = resolve('docs'), origin = 'https://sdc-monster-m4.invalid';
 const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
 const errors = [];
 page.on('pageerror', e => { errors.push(e.stack || e.message); console.error(e.stack); });
 await page.route('**/*', route => {
  const url = new URL(route.request().url()), path = resolve(root, url.pathname.slice(1));
  if (url.origin !== origin || !path.startsWith(root + sep)) return route.abort();
  if (url.pathname === '/favicon.ico') return route.fulfill({ status: 204 });
  return route.fulfill({ path });
 });
 await page.goto(origin + '/index.html');

 const report = await page.evaluate(() => {
  const check = (ok, msg) => { if (!ok) throw Error(msg); };
  let seed = 42026;
  Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);

  // 1. Launch modern v3 Nine Realms large expedition (mode 1) and verify squad linking + mimic
  init(); pendingStoryQueue = []; dialogueState = null; leavePanel();
  exLegacy = false; modeChoice = 1; unlockedWorldTier = worldTierChoice = 1;
  exMapPrepare({ size: 'large', prefer: -1, seed: 42026 });
  startExpedition();
  const m = route.exMap;
  check(m && m.version === 3, 'expected v3 world map');

  const patrols = enemies.filter(e => e.exRole === 'patrol');
  const wanders = enemies.filter(e => e.exRole === 'wander');
  const mimics = enemies.filter(e => e.type === 'mimic');
  check(patrols.length > 0 && patrols.every(e => e.squadId != null), 'all patrol members must have squadId');
  check(wanders.length > 0 && wanders.every(e => e.squadId == null), 'wanders must remain lone targets without squadId');
  check(mimics.length >= 1, 'mimic must spawn in large Nine Realms expedition');
  // Hit mimic -> grants gold or drops supply cleanly
  const goldBefore = p.gold, dropsBefore = drops.length;
  damage(mimics[0], 0.5, 0, 0, false, false, 'light');
  check(p.gold > goldBefore || drops.length > dropsBefore, 'mimic hit should yield gold or tactical supply');

  // Verify bridge/guard squads link on alert
  const linkedGuards = enemies.filter(e => e.exRole === 'guard' && e.squadId != null);
  check(linkedGuards.length >= 2, 'expected linked settlement/bridge guards with squadId');

  // 2. Stealth 0.55s yellow '?' alert gauge + cover decay
  const openArea = m.areas.find(a => range(a, route.entry) > 260) || m.areas[0];
  const savedWalls = walls; walls = [];
  const oldP = { x: p.x, y: p.y };
  p.x = openArea.x; p.y = openArea.y;
  const g0 = Object.assign(spawn('bone', p.x + 110, p.y), { exRole: 'guard', exHeading: PI, aggro: false, alertMeter: 0, wait: 1 });
  g0.x = p.x + 110; g0.y = p.y; g0.home = { x: g0.x, y: g0.y };
  // Tick 0.20s -> yellow alert fills partially, NOT yet aggro!
  for (let i = 0; i < 12; i++) enemyStep(g0, 1 / 60);
  check(!g0.aggro && g0.alertMeter > 0.2 && g0.alertMeter < 0.9, `expected partial alertMeter, got ${g0.alertMeter}, aggro=${g0.aggro}`);
  // Duck behind pillar -> alertMeter decays back down
  walls = [{ x: p.x + 55, y: p.y, r: 16, kind: 'column', prop: true }];
  const meterPeak = g0.alertMeter;
  for (let i = 0; i < 20; i++) enemyStep(g0, 1 / 60);
  check(!g0.aggro && g0.alertMeter < meterPeak, 'cover did not decay alertMeter');
  // Step out of cover for 0.65s -> triggers full '!' aggro
  walls = [];
  for (let i = 0; i < 45; i++) enemyStep(g0, 1 / 60);
  check(g0.aggro === true, 'full alertMeter failed to trigger aggro');

  // 3. 140px combat noise alerts facing-away guard (unobstructed), does NOT alert through wall or >140px
  const backGuard = Object.assign(spawn('bone', p.x + 100, p.y), { exRole: 'guard', exHeading: 0, aggro: false, alertMeter: 0 });
  const farGuard = Object.assign(spawn('bone', p.x + 200, p.y), { exRole: 'guard', exHeading: 0, aggro: false, alertMeter: 0 });
  const wallGuard = Object.assign(spawn('bone', p.x - 95, p.y), { exRole: 'guard', exHeading: PI, aggro: false, alertMeter: 0 });
  walls = [{ x: p.x - 45, y: p.y, r: 16, kind: 'column', prop: true }];
  exAlertCombatNoise(p);
  check((backGuard.alertMeter || 0) >= 0.45 && Math.abs(Math.cos(backGuard.exHeading - dir(backGuard, p)) - 1) < 0.05, '140px combat noise did not alert & turn facing-away guard');
  check(!(farGuard.alertMeter > 0), '>140px guard should not hear noise');
  check(!(wallGuard.alertMeter > 0), 'walled guard should not hear noise');
  walls = savedWalls; p.x = oldP.x; p.y = oldP.y;

  // 4. Blood Moon stage 2 -> linked cursed chest guards + Blood Moon Hunting Squad + radar marker
  const times = exCfg('map').sizes[m.size].stages;
  exMapTick(times[1] + 1);
  check(m.stage === 2 && m.moon, 'failed to reach Blood Moon stage 2');
  const moonGuards = enemies.filter(e => e.exMapMoon);
  const hunters = enemies.filter(e => e.exBloodHunt);
  check(moonGuards.length >= 3 && moonGuards.every(e => e.squadId != null && e.squadId === moonGuards[0].squadId), 'blood moon cursed guards missing shared squadId');
  check(hunters.length >= 2 && hunters.every(e => e.squadId != null && e.squadId === hunters[0].squadId), 'blood moon hunting squad missing or unlinked');
  check(exMapTargets().some(t => t.title === '猎杀'), 'blood moon hunting squad radar marker missing');

  // 5. District clear reward reveals hidden/locked chests in that zone
  const targetZone = m.areas[0].z;
  const hiddenBox = chests.find(b => zoneAt(b.x, b.y) === targetZone);
  if (hiddenBox) hiddenBox.exSeen = false;
  const zoneEnemies = enemies.filter(o => o.alive && !o.boss && !o.summon && !o.propUnit && o.type !== 'mimic' && o.zone === targetZone && o.exRole !== 'wander');
  check(zoneEnemies.length > 0, 'no zone enemies to clear');
  for (const u of zoneEnemies) defeat(u);
  check((trip.flags.clearedZones || []).includes(targetZone), 'district clear not recorded');
  if (hiddenBox) check(hiddenBox.exSeen === true, 'district clear did not reveal zone chest');

  // 6. Abyss 10 Mutators verification
  check(abyssMutators.length === 10, 'expected 10 abyss mutators, got ' + abyssMutators.length);
  const newIds = ['frostTide', 'arcaneOverload', 'doubleAffix', 'blightMoon', 'bossFuryTrial'];
  for (const id of newIds) check(abyssMutators.some(x => x.id === id), 'missing abyss mutator ' + id);
  // Test arcaneOverload & doubleAffix & bossFuryTrial on real abyss floors
  toCamp(); startAbyss();
  const savedMutators = abyssMutators.slice();
  abyssMutators.splice(0, abyssMutators.length, savedMutators.find(x => x.id === 'arcaneOverload'));
  abyssSpawnFloor(4);
  check(enemies.every(e => e.boss || e.type === 'mimic' || (e.wardHp > 0 && e.abyssArcaneExplode)), 'arcaneOverload failed');
  abyssMutators.splice(0, abyssMutators.length, savedMutators.find(x => x.id === 'doubleAffix'));
  abyssSpawnFloor(12);
  const abElites = enemies.filter(e => isPoiseElite(e));
  check(abElites.length > 0 && abElites.every(e => e.affixes?.length === 2), 'doubleAffix failed on floor 12');
  abyssMutators.splice(0, abyssMutators.length, savedMutators.find(x => x.id === 'bossFuryTrial'));
  abyssSpawnFloor(5);
  const abBoss = enemies.find(e => e.boss);
  check(abBoss?.abyssFuryPhase === 0.65 && abBoss?.abyssFuryPostureVuln === 0.35, 'bossFuryTrial failed');
  abyssMutators.splice(0, abyssMutators.length, ...savedMutators);

  return {
   patrols: patrols.length,
   linkedGuards: linkedGuards.length,
   mimics: mimics.length,
   moonGuards: moonGuards.length,
   hunters: hunters.length,
   clearedZone: targetZone,
   abyssMutators: abyssMutators.length
  };
 });

 assert.deepEqual(errors, []);
 console.log('PASS check-monster-expedition', report);
} finally {
 await browser.close();
}
