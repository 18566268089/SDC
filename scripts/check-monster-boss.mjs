// M3 gate: Boss Trauma stacks + leech soft cap anti-facetank, 55%/75% phase lock-gate,
// 8-Boss distance-band AI + P2 arena mechanics + counterplay, Boss Rush/Abyss & GM commands.
import { createRequire } from 'node:module';
import { resolve, sep } from 'node:path';
import { strict as assert } from 'node:assert';

const { chromium } = createRequire(import.meta.url)('playwright-core');
const browser = await chromium.launch({ channel: process.env.SDC_BROWSER || 'chrome', headless: true });

try {
 const root = resolve('docs'), origin = 'https://sdc-monster-m3.invalid';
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

  const reset = () => {
   phase = 'play'; modal = null; enemies = []; walls = []; relief.fill(LAND);
   fx = []; orbs = []; drops = []; particles = []; labels = []; stains = []; dummy = null;
   trip.flags = {}; gmCombatReset(); gmCombat.crit = 'off'; hitstop = 0;
   activeCovenants = []; window.gmBossLeechLog = [];
   resetHero(W / 2, 340); resetInput();
   Object.assign(p, { hp: stat('hp'), st: stamina(), inv: 0, face: 1, combo: 0, vx: 0, vy: 0, cd: {}, guard: false, parryTime: 0, act: null });
   updateZone();
  };

  // 1. Anti-facetank: Boss hits stack Trauma (crimson +2, normal +1 -> cap 3 = -75% heal) + Boss leech soft cap
  reset();
  const bossL = Object.assign(spawn('lord', p.x + 70, p.y), { aggro: true, wait: 10 });
  p.hp = stat('hp');
  hurt(15, PI, bossL, false, 'heavySlam', 'crimson', { guardCrush: true });
  check(trip.flags.traumaStacks === 2, 'crimson boss hit should apply 2 Trauma stacks, got ' + trip.flags.traumaStacks);
  p.inv = 0;
  hurt(10, PI, bossL, false, 'slash', 'gold');
  check(trip.flags.traumaStacks === 3, '2nd boss hit should cap Trauma at 3');
  // Blood-leech build trying to facetank at 3 Trauma stacks
  trip.flags.bloodDomain = 8;
  p.hp = Math.round(stat('hp') * 0.3);
  const hpBeforeFacetankLeech = p.hp;
  // Simulate huge leech attempt (raw 500 HP heal in 1s against boss)
  const granted3 = MonsterStatus.clampBossLeech(trip.flags, 500, true, stat('hp'), true, e => window.gmBossLeechLog.push(e));
  check(window.gmBossLeechLog.at(-1)?.clamped === true, 'boss leech soft cap should clamp huge heal');
  // At 3 Trauma (healMul=0.25), cap = maxHp * 0.24 * 0.25 = 0.06 * maxHp; eff = 500*0.25 = 125; granted ~ cap + (125-cap)*0.15 << 500
  check(granted3 < stat('hp') * 0.25, `3-Trauma boss leech too high: ${granted3} vs maxHp ${stat('hp')}`);
  // Dodging cleanly for 6.1s clears Trauma -> normal dodging blood-leech recovers strongly
  for (let i = 0; i < 62; i++) MonsterStatus.tickPlayerAilments(playerStatusCtx(0), 0.1);
  check((trip.flags.traumaStacks || 0) === 0, '6s without boss hit must clear Trauma');
  const granted0 = MonsterStatus.clampBossLeech(trip.flags, stat('hp') * 0.22, true, stat('hp'), true);
  check(Math.abs(granted0 - stat('hp') * 0.22) < 1, `0-Trauma normal blood-leech should not be penalized: ${granted0}`);

  // 2. 55% Phase Lock Gate (prevents 1,000,000 dmg one-shot skip) + phaseLock invulnerability
  reset();
  const bLock = Object.assign(spawn('colossus', p.x + 80, p.y), { aggro: true, wait: 10 });
  const expectedFloor = Math.ceil(bLock.max * 0.55);
  damage(bLock, 50000, 0, 0, false, false, 'heavy');
  check(bLock.hp === expectedFloor && bLock.phase === 2 && bLock.angry && bLock.phaseLock > 0.8,
   `55% lock failed: hp=${bLock.hp}/${expectedFloor}, phase=${bLock.phase}, lock=${bLock.phaseLock}`);
  // Damage during phaseLock must be ignored
  damage(bLock, 5000, 0, 0, false, false, 'heavy');
  check(bLock.hp === expectedFloor, 'boss took damage during phaseLock');
  // BossFury covenant moves threshold to 75%
  reset();
  activeCovenants = ['bossFury'];
  const bFury = Object.assign(spawn('lord', p.x + 80, p.y), { aggro: true, wait: 10 });
  damage(bFury, 50000, 0, 0, false, false, 'heavy');
  check(bFury.hp === Math.ceil(bFury.max * 0.75) && bFury.phase === 2, 'bossFury 75% lock failed');
  activeCovenants = [];

  // 3. All 8 Bosses P1/P2 distance-band AI + Signature Mechanics + Counterplay
  const bossVerified = [];

  // 3a. Matron (icePillar cover vs blizzard + pillar break -35% posture)
  reset();
  const matron = Object.assign(spawn('matron', p.x + 140, p.y), { aggro: true, wait: 0 });
  triggerBossP2Now(matron);
  matron.phaseLock = 0;
  const pillars = enemies.filter(o => o.alive && o.type === 'icePillar');
  check(pillars.length === 2, 'matron P2 should spawn 2 icePillars');
  // Shelter behind pillar during blizzard -> 0 damage & 0 trauma
  p.x = matron.x + (pillars[0].x - matron.x) * 1.4;
  p.y = matron.y + (pillars[0].y - matron.y) * 1.4;
  const hpShelter = p.hp;
  matron.cast = { k: 'blizzard', d: 1.8, age: 1.8, a: dir(matron, p), area: { x: matron.x, y: matron.y, r: 340 }, signal: 'crimson' };
  attack(matron);
  check(p.hp === hpShelter && !(trip.flags.traumaStacks > 0), 'icePillar failed to shelter from blizzard');
  // Breaking icePillar cuts 35% posture
  const mPost0 = matron.posture;
  defeat(pillars[0]);
  check(matron.posture <= mPost0 - matron.postureMax * 0.34, 'icePillar break did not cut 35% posture');
  bossVerified.push('matron');

  // 3b. ThornTree (never leaps; P2 thornShell + 3 thornRoots -> breaking all 3 shatters into 2.2s stagger)
  reset();
  const tree = Object.assign(spawn('thornTree', p.x + 130, p.y), { aggro: true, wait: 0, seq: 1 });
  enemyStep(tree, 0.02);
  check(tree.cast && tree.cast.k === 'thrust' && tree.cast.area?.rootHit, 'thornTree mid-range should cast rooting thrust, got ' + tree.cast?.k);
  triggerBossP2Now(tree); tree.phaseLock = 0;
  const roots = enemies.filter(o => o.alive && o.type === 'thornRoot');
  check(roots.length === 3 && tree.thornShell > 0, 'thornTree P2 should spawn 3 thornRoots & thornShell');
  for (const r of roots) defeat(r);
  check(tree.thornShell === 0 && tree.postureBroken >= 2.1 && tree.stun >= 2.1, 'breaking 3 thornRoots failed to shatter shell');
  bossVerified.push('thornTree');

  // 3c. Colossus (overheat lowers baseRes by 15% + rear hit 2x posture)
  reset();
  const col = Object.assign(spawn('colossus', p.x + 80, p.y), { aggro: true, wait: 10 });
  const rNormal = enemyResistance(col, 'weapon');
  triggerBossP2Now(col); col.phaseLock = 0;
  const rHot = enemyResistance(col, 'weapon');
  check(col.overheat > 0 && rHot < rNormal - 0.14, `colossus overheat res drop failed: ${rNormal} -> ${rHot}`);
  // Move behind colossus (facing left -> player to the right)
  col.face = -1; p.x = col.x + 50; p.y = col.y;
  const cPost0 = col.posture;
  damage(col, 1, PI, 0, false, false, 'heavy', null, null, { dmgType: 'weapon', actionTag: 'heavy' });
  check(cPost0 - col.posture >= 45, 'colossus rear hit during overheat should deal 2x posture');
  bossVerified.push('colossus');

  // 3d. MagmaWyrm (P2 obsidianPillars + burrow collision crashes wyrm stunned 2.0s & -45% posture)
  reset();
  const wyrm = Object.assign(spawn('magmaWyrm', p.x + 120, p.y), { aggro: true, wait: 10 });
  triggerBossP2Now(wyrm); wyrm.phaseLock = 0;
  const obs = enemies.find(o => o.alive && o.type === 'obsidianPillar');
  check(obs, 'magmaWyrm P2 missing obsidianPillar');
  // Aim burrow directly through obsidianPillar
  const aObs = dir(wyrm, obs);
  const wPost0 = wyrm.posture;
  wyrm.cast = { k: 'magmaWyrm', title: '熔痕破土', col: '#ff773c', d: 1, age: 1, a: aObs, stage: 0, steps: 2, z: [{ x: wyrm.x, y: wyrm.y, end: ahead(obs, aObs, 30), w: 22 }], jump: ahead(obs, aObs, 30) };
  frontierRelease(wyrm, wyrm.cast);
  check(!obs.alive && wyrm.stun >= 1.9 && wyrm.posture <= wPost0 - wyrm.postureMax * 0.44, 'wyrm obsidianPillar crash failed');
  bossVerified.push('magmaWyrm');

  // 3e. Alpha (P2 2 one-hit wolfShadows + perfect parry dispels all & cuts 40% posture)
  reset();
  const alpha = Object.assign(spawn('alpha', p.x + 70, p.y), { aggro: true, wait: 10 });
  triggerBossP2Now(alpha); alpha.phaseLock = 0;
  const shadows = enemies.filter(o => o.alive && o.type === 'wolfShadow');
  check(shadows.length === 2 && shadows.every(s => s.max === 1), 'alpha P2 should spawn 2 one-hit wolfShadows');
  p.guard = true; p.parryTime = 0.2;
  const aPost0 = alpha.posture;
  hurt(20, PI, alpha, false, 'wolf', 'crimson');
  check(enemies.filter(o => o.alive && o.type === 'wolfShadow').length === 0 && alpha.posture < aPost0 - alpha.postureMax * 0.35,
   'perfect parry on alpha failed to dispel shadows & cut posture');
  bossVerified.push('alpha');

  // 3f. LanternQueen (P2 spiritLamps boost regen + dodged tongue grab stuns 1.5s & -40% posture)
  reset();
  const lq = Object.assign(spawn('lanternQueen', p.x + 120, p.y), { aggro: true, wait: 10 });
  triggerBossP2Now(lq); lq.phaseLock = 0;
  const lamps = enemies.filter(o => o.alive && o.type === 'spiritLamp');
  check(lamps.length === 3, 'lanternQueen P2 should spawn 3 spiritLamps');
  lq.lights = Array.from({ length: 6 }, (_, j) => ahead(p, j * TAU / 6, 72));
  const lqPost0 = lq.posture;
  // Tongue misses player (aimed far away)
  lq.cast = { k: 'lanternQueen', title: '万灯蛙鸣', col: '#58ffbf', d: 1, age: 1, a: 0, stage: 0, steps: 3, z: [{ x: lq.x, y: lq.y, end: { x: lq.x + 200, y: lq.y }, w: 13 }] };
  p.x = lq.x - 100; p.y = lq.y;
  frontierRelease(lq, lq.cast);
  check(lq.stun >= 1.4 && lq.posture <= lqPost0 - lq.postureMax * 0.39, 'lanternQueen tongue miss stun/posture failed');
  bossVerified.push('lanternQueen');

  // 3g. Lord (bellCount -> 6 triggers bellToll; perfect parry knocks back bellCount & -35% posture)
  reset();
  const lord = Object.assign(spawn('lord', p.x + 70, p.y), { aggro: true, wait: 0, seq: 1 });
  lord.phase = 2; lord.angry = true; lord.bellCount = 4;
  enemyStep(lord, 0.02);
  check(lord.cast?.k === 'bellToll', 'lord bellCount>=6 should trigger bellToll, got ' + lord.cast?.k);
  lord.cast = null; lord.bellCount = 3;
  const lPost0 = lord.posture;
  p.guard = true; p.parryTime = 0.2;
  hurt(20, PI, lord, false, 'heavySlam', 'crimson', { guardCrush: true });
  check(lord.bellCount === 2 && lord.posture < lPost0 - lord.postureMax * 0.34, 'lord parry bell knockback failed');
  bossVerified.push('lord');

  // 3h. BellKeeper (P2 echoLine + exposed bell core 2x posture & shatters echoLines)
  reset();
  const bk = Object.assign(spawn('bellKeeper', p.x + 90, p.y), { aggro: true, wait: 10 });
  triggerBossP2Now(bk); bk.phaseLock = 0;
  bk.cast = { k: 'bellKeeper', title: '暮钟错拍', col: '#ff5661', d: 1, age: 1, a: PI, stage: 2, steps: 3, z: [{ x: bk.x, y: bk.y, end: ahead(bk, PI, 200), w: 20 }] };
  frontierRelease(bk, bk.cast);
  check(bk.bellCoreExposed > 1.5 && fx.some(f => f.k === 'echoLine'), 'bellKeeper P2 echoLine / core exposure missing');
  const bkPost0 = bk.posture;
  damage(bk, 1, 0, 0, false, false, 'heavy', null, null, { dmgType: 'weapon', actionTag: 'heavy' });
  check(!fx.some(f => f.k === 'echoLine') && bkPost0 - bk.posture >= 45, 'hitting exposed bellCore failed to shatter echoLines & 2x posture');
  bossVerified.push('bellKeeper');

  // 4. GM Commands (spawn with affixes, bossphase, ailment, posture) + Boss Rush & Abyss Boss Floor
  reset();
  runGMCommand('spawn warden fortified thorns');
  const gmWarden = enemies.find(o => o.type === 'warden');
  check(gmWarden && gmWarden.affixes?.includes('fortified') && gmWarden.affixes?.includes('thorns'), 'GM spawn affix failed');
  runGMCommand('ailment trauma 2');
  check(trip.flags.traumaStacks === 2, 'GM ailment trauma failed');
  runGMCommand('ailment clear');
  check(!(trip.flags.traumaStacks > 0), 'GM ailment clear failed');
  runGMCommand('spawn lord');
  runGMCommand('bossphase 2');
  const gmLord = enemies.find(o => o.type === 'lord');
  check(gmLord?.phase === 2, 'GM bossphase 2 failed');
  runGMCommand('posture 0');
  check(gmLord?.postureBroken > 0 || gmLord?.posture === 0, 'GM posture 0 failed');

  // Verify Boss Rush & Abyss Floor 5 spawn boss cleanly with phase=1 & postureMax=180
  toCamp(); startBossRush();
  check(enemies.some(e => e.boss && e.phase === 1 && e.postureMax === 180), 'bossRush boss 2.0 init failed');
  exitBossRush(false);
  startAbyss(); abyssSpawnFloor(5);
  check(enemies.some(e => e.boss && e.phase === 1 && e.postureMax === 180), 'abyss floor 5 boss 2.0 init failed');

  // Render while both shadows are alive. The frame loop catches drawing errors before pageerror sees them.
  abyssSpawnFloor(10);
  const abyssWolf = enemies.find(e => e.type === 'alpha');
  check(abyssWolf?.phase === 1, 'abyss floor 10 missing alpha');
  damage(abyssWolf, 50000, 0, 0, false, false, 'heavy');
  check(abyssWolf.phase === 2 && enemies.filter(e => e.alive && e.type === 'wolfShadow').length === 2,
   'abyss floor 10 failed to summon both shadows');
  render(); hud();

  return {
   granted3: Math.round(granted3),
   granted0: Math.round(granted0),
   bossVerifiedCount: bossVerified.length,
   bossVerified
  };
 });

 assert.deepEqual(errors, []);
 console.log('PASS check-monster-boss', report);
} finally {
 await browser.close();
}
