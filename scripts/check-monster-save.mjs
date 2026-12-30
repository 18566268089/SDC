// M5 gate: Monster 2.0 mid-combat save/restore roundtrip, tamper rejection,
// legacy v0.35.0 save lossless restore, TTK scaling matrix (Tier I-III x 3 modes), and --touch viewport check.
import { createRequire } from 'node:module';
import { resolve, sep } from 'node:path';
import { strict as assert } from 'node:assert';

const { chromium } = createRequire(import.meta.url)('playwright-core');
const touch = process.argv.includes('--touch');
const browser = await chromium.launch({ channel: process.env.SDC_BROWSER || 'chrome', headless: true });

try {
 const root = resolve('docs'), origin = 'https://sdc-monster-m5.invalid';
 const page = await browser.newPage(touch
  ? { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }
  : { viewport: { width: 1280, height: 720 } });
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
  const expectInvalid = (snap, label) => {
   let rejected = false;
   try { decodeProgress(JSON.stringify(snap)); } catch { rejected = true; }
   check(rejected, 'invalid save accepted: ' + label);
  };
  exLegacy = true;
  init(); pendingStoryQueue = []; dialogueState = null; startExpedition(); gmMode = true;

  // 1. Mid-combat roundtrip with active 2.0 states (ailments, trauma, posture, ward, dual affixes, alertMeter, boss P2 + construct)
  phase = 'play'; modal = null; enemies = []; walls = []; relief.fill(LAND); fx = []; orbs = [];
  resetHero(W / 2, 340);
  const elite = Object.assign(spawn('oracle', p.x + 90, p.y), { aggro: true, alertMeter: 0.4 });
  MonsterDefense.setAffixes(elite, ['fortified', 'thorns']);
  MonsterDefense.initEnemyDefense(elite, worldTiers[0], false);
  elite.posture = 55; elite.wardHp = 33; elite.ccResist = 1; elite.poise = 1;
  const boss = Object.assign(spawn('matron', p.x + 150, p.y), { aggro: true });
  triggerBossP2Now(boss); boss.phaseLock = 0; boss.posture = 110;
  MonsterStatus.applyPlayerStatus(playerStatusCtx(), 'frost', 2);
  MonsterStatus.applyPlayerStatus(playerStatusCtx(), 'burn', 1);
  MonsterStatus.applyPlayerStatus(playerStatusCtx(), 'blight', 1);
  MonsterStatus.applyPlayerStatus(playerStatusCtx(), 'bleed', 2);
  MonsterStatus.applyPlayerStatus(playerStatusCtx(), 'trauma', 2);
  MonsterStatus.applyRoot(playerStatusCtx(), 1.5);
  trip.flags.pCCImmunity = 3.5;

  const snap = decodeProgress(JSON.stringify(snapshot()));
  restoreProgress(snap);
  phase = 'play'; modal = null;
  const eRestored = enemies[0], bRestored = enemies[1];
  check(eRestored.posture === 55 && eRestored.wardHp === 33 && eRestored.ccResist === 1 && Math.abs(eRestored.alertMeter - 0.4) < 1e-6, 'elite 2.0 fields lost on restore');
  check(eRestored.affixes?.join(',') === 'fortified,thorns', 'dual affixes lost on restore');
  check(bRestored.phase === 2 && bRestored.posture === 110, 'boss P2 phase/posture lost on restore');
  check(trip.flags.pFrostStacks === 2 && trip.flags.pBurn > 0 && trip.flags.pBlightStacks === 1 && trip.flags.pBleedStacks === 2 && trip.flags.traumaStacks === 2 && trip.flags.pRoot > 0 && trip.flags.pCCImmunity >= 3.4, 'player 2.0 ailments/trauma lost on restore');

  // Render full frame + HUD (verifies desktop & --touch viewport zero errors)
  render(); hud();

  // 2. Strict tamper rejection tests
  const baseSnap = () => decodeProgress(JSON.stringify(snapshot()));
  let bad = baseSnap(); bad.level.enemies[0].posture = -5; expectInvalid(bad, 'negative posture');
  bad = baseSnap(); bad.level.enemies[0].posture = 9999; expectInvalid(bad, 'overflow posture');
  bad = baseSnap(); bad.level.enemies[0].ccResist = 9; expectInvalid(bad, 'overflow ccResist');
  bad = baseSnap(); bad.level.enemies[0].wardHp = -1; expectInvalid(bad, 'negative wardHp');
  bad = baseSnap(); bad.level.enemies[0].affixes = ['fortified', 'fortified']; expectInvalid(bad, 'duplicate affixes');
  bad = baseSnap(); bad.level.enemies[0].affixes = ['fortified', 'thorns', 'swift']; expectInvalid(bad, '3 affixes');
  bad = baseSnap(); bad.level.enemies[0].affixes = ['bogus']; expectInvalid(bad, 'unknown affix');
  bad = baseSnap(); bad.level.enemies[0].phase = 2; expectInvalid(bad, 'phase on non-boss');
  bad = baseSnap(); bad.level.enemies[1].phase = 3; expectInvalid(bad, 'invalid boss phase 3');
  bad = baseSnap(); bad.level.enemies[0].alertMeter = 1.5; expectInvalid(bad, 'alertMeter > 1');
  bad = baseSnap(); bad.trip.flags.traumaStacks = 4; expectInvalid(bad, 'traumaStacks > 3');
  bad = baseSnap(); bad.trip.flags.pBurn = -2; expectInvalid(bad, 'negative pBurn');
  bad = baseSnap(); bad.trip.flags.pCCImmunity = 99; expectInvalid(bad, 'pCCImmunity > 10');

  // 3. Legacy v0.35.0 save lossless restore (missing all 2.0 fields + orphaned construct cleanup)
  const legacySnap = baseSnap();
  for (const e of legacySnap.level.enemies) {
   delete e.posture; delete e.postureMax; delete e.ccResist; delete e.wardHp; delete e.wardMax;
   delete e.affixes; delete e.phase; delete e.alertMeter; delete e.defArchetype;
  }
  legacySnap.level.enemies[1].angry = true; // should map to phase=2
  // Kill master of icePillar in snapshot to verify orphaned construct cleanup
  const pillarIdx = legacySnap.level.enemies.findIndex(e => e.type === 'icePillar');
  if (pillarIdx >= 0) legacySnap.level.enemies[1].alive = false;
  for (const k of ['pFrost', 'pFrostStacks', 'pBurn', 'pBlight', 'pBlightStacks', 'pBleed', 'pBleedStacks', 'traumaStacks', 'traumaTime', 'pRoot', 'pCCImmunity']) {
   delete legacySnap.trip.flags[k];
  }
  restoreProgress(decodeProgress(JSON.stringify(legacySnap)));
  check(enemies[0].posture === enemies[0].postureMax && enemies[0].wardHp === 0, 'legacy enemy defaults wrong (must fill posture, wardHp=0)');
  check(enemies[1].phase === 2, 'legacy angry boss did not map to phase 2');
  if (pillarIdx >= 0) check(!enemies[pillarIdx].alive, 'orphaned boss construct was not cleaned up on restore');

  // 4. TTK Calibration Matrix across World Tiers I/II/III x 3 Modes
  const ttkMatrix = [];
  for (let wt = 0; wt < 3; wt++) {
   for (let md = 0; md < 3; md++) {
    worldTier = wt; mode = md; cycle = 1;
    // Representative on-tier geared weapon baseline DPS (Tier I ~45, Tier II ~135, Tier III ~360)
    const refDps = [45, 135, 360][wt];
    const mob = spawn('bone', p.x + 80, p.y);
    const el = spawn('warden', p.x + 120, p.y);
    const bo = spawn('lord', p.x + 160, p.y);
    const effHp = u => Math.round((u.max + (u.wardMax || 0)) / (1 - Math.min(0.6, enemyResistance(u, 'weapon'))));
    ttkMatrix.push({
     tier: worldTiers[wt].roman,
     mode: modes[md].name,
     mobHp: mob.max,
     eliteHp: el.max,
     bossHp: bo.max,
     bossBaseR: +(enemyResistance(bo, 'weapon') * 100).toFixed(0) + '%',
     estMobTTK: +(effHp(mob) / refDps).toFixed(1),
     estEliteTTK: +(effHp(el) / refDps).toFixed(1),
     estBossTTK: +(effHp(bo) / refDps).toFixed(1)
    });
   }
  }
  worldTier = 0; mode = 0;

  return { touch: innerWidth < 900, ttkMatrix };
 });

 assert.deepEqual(errors, []);
 console.log('PASS check-monster-save' + (touch ? ' (--touch)' : ''));
 console.table(report.ttkMatrix);
} finally {
 await browser.close();
}
