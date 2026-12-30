// M1 gate: tri-color signals, universal posture bar, anti-infinite-flinch,
// 4 player ailments (independent channel + action counters), 4 CC types, 5 defense archetypes.
import { createRequire } from 'node:module';
import { resolve, sep } from 'node:path';
import { strict as assert } from 'node:assert';

const { chromium } = createRequire(import.meta.url)('playwright-core');
const browser = await chromium.launch({ channel: process.env.SDC_BROWSER || 'chrome', headless: true });

try {
 const root = resolve('docs'), origin = 'https://sdc-monster-m1.invalid';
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
  exLegacy = true;
  init(); pendingStoryQueue = []; dialogueState = null; startExpedition(); gmMode = true;

  const reset = (weapon = 'sword') => {
   phase = 'play'; modal = null; enemies = []; walls = []; relief.fill(LAND);
   fx = []; orbs = []; drops = []; particles = []; labels = []; stains = []; dummy = null;
   trip.flags = {}; gmCombatReset(); gmCombat.crit = 'off'; hitstop = 0;
   if (!career.unlockedWeapons.includes(weapon)) career.unlockedWeapons.push(weapon);
   p.gear.fill(null); p.gear[0] = loot(weapon, 0);
   resetHero(W / 2, 340); resetInput();
   Object.assign(p, { hp: stat('hp'), st: stamina(), inv: 0, face: 1, combo: 0, vx: 0, vy: 0, cd: {}, guard: false, parryTime: 0, act: null });
   updateZone();
  };

  // 1. Burn: 1.5x shield damage, 2 rolls extinguish, shallow water extinguishes, independent channel (no p.inv / no parry)
  reset();
  trip.flags.shield = 60;
  p.guard = true; p.parryTime = 0.2;
  const parriesBefore = runStats().parries;
  MonsterStatus.applyPlayerStatus(playerStatusCtx(), 'burn', 1, 10);
  step(0.51);
  check(p.inv === 0, 'burn tick polluted p.inv: ' + p.inv);
  check(runStats().parries === parriesBefore, 'burn tick triggered parry');
  check(trip.flags.shield === 45, 'burn should deal 1.5x (15) to shield, left=' + trip.flags.shield);
  p.guard = false; p.parryTime = 0;
  action('roll', false, { x: 1, y: 0, len: 1, angle: 0 });
  check(trip.flags.pBurn > 0 && trip.flags.burnRollCount === 1, '1st roll should count toward extinguish');
  p.cd.roll = 0; p.act = null;
  action('roll', false, { x: 1, y: 0, len: 1, angle: 0 });
  check(!(trip.flags.pBurn > 0), '2nd roll must extinguish burn');

  // Shallow water extinguish
  reset();
  MonsterStatus.applyPlayerStatus(playerStatusCtx(), 'burn', 1, 10);
  relief.fill(SHALLOW);
  step(0.05);
  check(!(trip.flags.pBurn > 0), 'shallow water must extinguish burn');

  // 2. Bleed: stationary vs moving > 42px doubles tick damage
  reset();
  MonsterStatus.applyPlayerStatus(playerStatusCtx(), 'bleed', 1, 10);
  const hp0 = p.hp;
  step(0.51);
  const stillLoss = hp0 - p.hp;
  const hp1 = p.hp;
  keys.add('KeyD');
  for (let i = 0; i < 32; i++) step(1 / 60);
  keys.clear();
  const moveLoss = hp1 - p.hp;
  check(stillLoss > 0 && moveLoss >= stillLoss * 1.8, `bleed move should ~2x: still=${stillLoss}, move=${moveLoss}`);

  // 3. Frost: 3 stacks -> 12% maxHP burst + 0.7s pMicroCC + 5.0s pCCImmunity (blocks 2nd freeze)
  reset();
  const hpF0 = p.hp;
  MonsterStatus.applyPlayerStatus(playerStatusCtx(), 'frost', 1);
  check(MonsterStatus.frostSpeedMul(trip.flags) < 1 && MonsterStatus.frostStaminaMul(trip.flags) < 1, 'frost should slow move & stamina regen');
  MonsterStatus.applyPlayerStatus(playerStatusCtx(), 'frost', 1);
  MonsterStatus.applyPlayerStatus(playerStatusCtx(), 'frost', 1);
  check(hpF0 - p.hp >= Math.round(stat('hp') * 0.11), 'frost 3-stack shatter damage missing');
  check((trip.flags.pMicroCC || 0) >= 0.65 && (trip.flags.pCCImmunity || 0) >= 4.9, 'frost microCC or 5s immunity missing');
  trip.flags.pMicroCC = 0;
  MonsterStatus.applyPlayerStatus(playerStatusCtx(), 'frost', 3);
  check(!(trip.flags.pMicroCC > 0), '5s CC immunity failed to block repeat freeze');

  // 4. Blight + Poison pool rework (no p.inv / no parry) + Cleanse potion
  reset();
  const slime = Object.assign(spawn('slime', p.x + 20, p.y), { aggro: true, wait: 10 });
  effect('pool', p, 4, { r: 40, col: '#b1f555', owner: slime, tick: 0.01 });
  p.guard = true; p.parryTime = 0.2;
  const parriesPool = runStats().parries;
  step(0.05);
  check(p.inv === 0 && runStats().parries === parriesPool, 'poison pool must not grant p.inv or parry');
  check((trip.flags.pBlightStacks || 0) >= 1, 'poison pool must apply pBlight');
  MonsterStatus.applyPlayerStatus(playerStatusCtx(), 'blight', 2);
  check(Math.abs(MonsterStatus.healMultiplier(trip.flags) - 0.55) < 0.01, '3-stack blight healMul should be 0.55');
  // Cleanse potion clears all ailments & grants immunity
  services.potionMod = 'cleanse';
  p.pots = 2; p.hp = 50;
  MonsterStatus.applyRoot(playerStatusCtx(), 1.8);
  potion();
  check(!(trip.flags.pBlight > 0) && !(trip.flags.pRoot > 0) && (trip.flags.potCleanse || 0) >= 3.5, 'cleanse potion failed');
  check(MonsterStatus.applyPlayerStatus(playerStatusCtx(), 'burn', 1) === false, 'cleanse immunity failed');
  services.potionMod = '';

  // 5. Root control: blocks walk, allows standing attack/guard, roll breaks free (+8 st)
  reset();
  MonsterStatus.applyRoot(playerStatusCtx(), 2.0);
  const rx0 = p.x;
  keys.add('KeyD'); step(0.1); keys.clear();
  check(Math.abs(p.x - rx0) < 0.5, 'root failed to lock walk');
  check(action('light', false, { x: 1, y: 0, len: 1, angle: 0 }) === true, 'root must allow standing attack');
  p.act = null;
  const stBeforeRoll = p.st;
  action('roll', false, { x: 1, y: 0, len: 1, angle: 0 });
  check(!(trip.flags.pRoot > 0) && stBeforeRoll - p.st >= dodgeCost() + 7.5, 'roll should break root with +8 extra stamina');

  // 6. Tri-color signals: crimson guardCrush (2.5x drain -> 0.85s pGuardCrush) & unparryable
  reset();
  const kn = Object.assign(spawn('knight', p.x + 40, p.y), { aggro: true, wait: 10 });
  p.guard = true; p.parryTime = 0; p.st = Math.max(1, guardCost() * 1.5); // enough for normal block, not 2.5x
  hurt(20, PI, kn, false, 'bastion', 'crimson', { guardCrush: true });
  check((trip.flags.pGuardCrush || 0) >= 0.8 && p.st === 0, 'crimson guardCrush did not break guard');

  reset();
  const orc = Object.assign(spawn('oracle', p.x + 60, p.y), { aggro: true, wait: 10 });
  p.guard = true; p.parryTime = 0.2;
  const hpUnp = p.hp;
  hurt(20, PI, orc, false, 'gravity', 'crimson', { unparryable: true });
  check(p.hp < hpUnp, 'unparryable crimson attack should bypass parry & block');

  // 7. 5 Defense Archetypes
  // 7a. Warded (1.4x shield break + stagger + vuln + 35% posture loss)
  reset();
  const oracle = Object.assign(spawn('oracle', p.x + 60, p.y), { aggro: true, wait: 10 });
  check(oracle.defArchetype === 'warded' && oracle.wardHp > 0 && oracle.postureMax === 100, 'oracle warded/posture init');
  const w0 = oracle.wardHp;
  damage(oracle, 0.5, 0, 0, false, false, 'light', null, null, { dmgType: 'weapon', actionTag: 'light' });
  const lightWardLoss = w0 - oracle.wardHp;
  oracle.wardHp = w0;
  damage(oracle, 0.5, 0, 0, true, false, 'dash', null, null, { dmgType: 'arcane', actionTag: 'skillQ' });
  const arcaneWardLoss = w0 - oracle.wardHp;
  check(arcaneWardLoss > lightWardLoss * 1.25, `arcane should break ward faster: light=${lightWardLoss}, arcane=${arcaneWardLoss}`);
  oracle.wardHp = 5;
  damage(oracle, 1.0, 0, 0, false, false, 'heavy', null, null, { dmgType: 'weapon', actionTag: 'heavy' });
  check(oracle.wardHp === 0 && oracle.wardBreakVuln > 0 && oracle.stun >= 1.1 && oracle.posture < 70, 'ward break stagger/vuln/posture failed');

  // 7b. Ethereal (non-crit weapon -20%, crit & arcane & dot bypass)
  reset();
  const wr = Object.assign(spawn('wraith', p.x + 60, p.y), { aggro: true, wait: 10, hp: 5000, max: 5000 });
  const nonCritHit = resolveHit(wr, 1, 'weapon', null, { actionTag: 'light' });
  const dotHit = resolveHit(wr, 1, 'dot', null, {});
  gmCombat.crit = 'on';
  const critHit = resolveHit(wr, 1, 'weapon', null, { actionTag: 'light' });
  gmCombat.crit = 'off';
  check(nonCritHit.n < dotHit.n && critHit.n > nonCritHit.n * 1.5, `ethereal scaling mismatch: nonCrit=${nonCritHit.n}, dot=${dotHit.n}, crit=${critHit.n}`);

  // 7c. Flesh (regen suppressed 65% by ailment)
  reset();
  const toad = Object.assign(spawn('toad', p.x + 60, p.y), { aggro: true, wait: 10 });
  toad.hp = Math.round(toad.max * 0.5);
  const hNoAil = toad.hp;
  for (let i = 0; i < 60; i++) MonsterDefense.tickEnemyDefense(toad, 1 / 60, { ailmentCount });
  const gainClean = toad.hp - hNoAil;
  toad.hp = hNoAil; toad.burn = 5; toad.burnStacks = 1;
  for (let i = 0; i < 60; i++) MonsterDefense.tickEnemyDefense(toad, 1 / 60, { ailmentCount });
  const gainBurn = toad.hp - hNoAil;
  check(gainClean > 0 && gainBurn < gainClean * 0.55, `flesh regen not suppressed: clean=${gainClean}, burn=${gainBurn}`);

  // 8. Universal posture break on Boss (via parry + control conversion) & Normal mob 3-hit flinch guardrail
  reset();
  const boss = Object.assign(spawn('lord', p.x + 60, p.y), { aggro: true, wait: 10 });
  check(boss.postureMax === 180 && boss.posture === 180, 'boss posture init');
  applyControl(boss, 'stun', 0.8);
  check(boss.posture < 180, 'control on boss should convert to posture damage');
  const dmgBeforeBreak = resolveHit(boss, 1, 'weapon', null, { actionTag: 'light' }).n;
  MonsterDefense.damagePosture(boss, 200, 1, monsterDefenseCbs());
  check(boss.postureBroken >= 1.9 && boss.stun >= 1.9, 'boss posture break stagger missing');
  const dmgBroken = resolveHit(boss, 1, 'weapon', null, { actionTag: 'light' }).n;
  check(dmgBroken > dmgBeforeBreak * 1.18, `posture broken +25% vuln missing: before=${dmgBeforeBreak}, broken=${dmgBroken}`);

  reset();
  const hound = Object.assign(spawn('hound', p.x + 50, p.y), { aggro: true, wait: 2, hp: 5000, max: 5000 });
  damage(hound, 0.2, 0, 0, false, false, 'light', null, null, { dmgType: 'weapon', actionTag: 'light' });
  check(hound.stun >= 0.1, '1st light should flinch agile mob');
  hound.stun = 0;
  damage(hound, 0.2, 0, 0, false, false, 'light', null, null, { dmgType: 'weapon', actionTag: 'light' });
  check(hound.stun >= 0.1, '2nd light should flinch agile mob');
  hound.stun = 0;
  damage(hound, 0.2, 0, 0, false, false, 'light', null, null, { dmgType: 'weapon', actionTag: 'light' });
  check(hound.stun === 0 && hound.flinchHyper >= 0.9 && hound.wait <= 0.2, '3rd light must grant flinchHyper & speed up wait');

  // Verify HUD renders active ailment badge strip cleanly
  MonsterStatus.applyPlayerStatus(playerStatusCtx(), 'frost', 2);
  hud();
  const badgeHtml = el('playerAilments').innerHTML;
  check(badgeHtml.includes('霜×2'), 'HUD ailment badge strip missing frost');

  return {
   stillLoss, moveLoss, lightWardLoss, arcaneWardLoss,
   nonCritHit: nonCritHit.n, dotHit: dotHit.n, critHit: critHit.n,
   gainClean, gainBurn, dmgBeforeBreak, dmgBroken
  };
 });

 assert.deepEqual(errors, []);
 console.log('PASS check-monster-combat', report);
} finally {
 await browser.close();
}
