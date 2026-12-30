// M2 gate: 33 non-boss monsters normal prototypes, counter-bounties, squad synergies,
// 7 elite affixes 2.0 (incl. dual-affix rules), and narrow doorway / room safety.
import { createRequire } from 'node:module';
import { resolve, sep } from 'node:path';
import { strict as assert } from 'node:assert';

const { chromium } = createRequire(import.meta.url)('playwright-core');
const browser = await chromium.launch({ channel: process.env.SDC_BROWSER || 'chrome', headless: true });

try {
 const root = resolve('docs'), origin = 'https://sdc-monster-m2.invalid';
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
   resetHero(W / 2, 340); resetInput();
   Object.assign(p, { hp: stat('hp'), st: stamina(), inv: 0, face: 1, combo: 0, vx: 0, vy: 0, cd: {}, guard: false, parryTime: 0, act: null });
   updateZone();
  };

  // 1. Verify all 33 non-boss monsters exist & dispatch expected normal prototypes
  const nonBoss = MonsterData.allDefs().filter(r => r.rank !== 2 && r.rank !== 4);
  check(nonBoss.length === 33, 'expected 33 non-boss defs, got ' + nonBoss.length);
  const protoCounts = {};
  for (const r of nonBoss) {
   protoCounts[r.normalProto] = (protoCounts[r.normalProto] || 0) + 1;
   if (r.code === 'mimic') continue;
   reset();
   const e = Object.assign(spawn(r.code, p.x + Math.min(r.reach * 0.8, 70), p.y), { aggro: true, wait: 0, seq: 1 });
   // Ensure seq=1 triggers normal attack (not specialCast when seq%3===0)
   if (['hound', 'cult', 'knight'].includes(r.code)) e.seq = 2;
   enemyStep(e, 0.02);
   check(e.cast != null || e.lunge != null, `normal attack failed to trigger for ${r.code}`);
   if (r.code === 'ashSpear') check(e.cast?.k === 'thrust', 'ashSpear must thrust, got ' + e.cast?.k);
   if (r.code === 'oathStatue') check(e.speed < 20 && e.cast?.k === 'repulse', `oathStatue must anchor & repulse, got spd=${e.speed}, k=${e.cast?.k}`);
   if (r.code === 'disc') check(e.cast?.k === 'volley' && e.cast.angles.length === 2, 'disc must fire 2 slow star blades');
  }
  // ThornTree must NEVER leap on normal attack
  reset();
  const tree = Object.assign(spawn('thornTree', p.x + 120, p.y), { aggro: true, wait: 0, seq: 1 });
  enemyStep(tree, 0.02);
  check(tree.cast && tree.cast.k !== 'leap', 'thornTree must not leap, got ' + tree.cast?.k);

  // 2. Counter-bounties across all support & anchor monsters
  // 2a. WarBanner break -> ordered melee stunned + vuln
  reset();
  const bone = Object.assign(spawn('bone', p.x + 80, p.y), { aggro: true, squadId: 0, wait: 10 });
  const bearer = Object.assign(spawn('standardBearer', p.x + 120, p.y), { aggro: true, squadId: 0, wait: 0 });
  specialCast(bearer); attack(bearer);
  const flag = enemies.find(o => o.alive && o.type === 'warBanner');
  check(flag && bone.cast?.orderFlag === flag.id, 'banner did not order charge');
  defeat(flag);
  check(bone.stun >= 1.1 && bone.counterVuln > 0, 'banner break counter-bounty failed');

  // 2b. LampHealer interrupt -> ally healBlock + vuln
  reset();
  const patient = Object.assign(spawn('bone', p.x + 80, p.y), { aggro: true, squadId: 0, wait: 10 });
  patient.hp = Math.round(patient.max * 0.4);
  const healer = Object.assign(spawn('lampHealer', p.x + 120, p.y), { aggro: true, squadId: 0, wait: 0 });
  specialCast(healer);
  check(healer.cast?.allyId === patient.id, 'healer did not target patient');
  applyControl(healer, 'stun', 0.5);
  check(patient.healBlock >= 4.5 && patient.counterVuln > 0, 'lamp interrupt counter-bounty failed');

  // 2c. Stitch defeat -> linked ally stunned + vuln
  reset();
  const linked = Object.assign(spawn('bone', p.x + 80, p.y), { aggro: true, squadId: 0, wait: 10 });
  const stitch = Object.assign(spawn('stitch', p.x + 120, p.y), { aggro: true, squadId: 0, wait: 0 });
  specialCast(stitch); attack(stitch);
  check(stitch.thread === linked.id, 'stitch did not link');
  defeat(stitch);
  check(linked.stun >= 0.9 && linked.counterVuln > 0, 'stitch defeat counter-bounty failed');

  // 2d. OathStatue defeat -> squad ally stunned + vuln
  reset();
  const ally = Object.assign(spawn('bone', p.x + 80, p.y), { aggro: true, squadId: 0, wait: 10 });
  const statue = Object.assign(spawn('oathStatue', p.x + 120, p.y), { aggro: true, squadId: 0, wait: 10 });
  defeat(statue);
  check(ally.stun >= 1.1 && ally.counterVuln > 0, 'statue defeat counter-bounty failed');

  // 2e. Huntsman phantomTree / Priest graveMark / MirrorLord lens counter-bounties
  reset();
  const huntsman = Object.assign(spawn('huntsman', p.x + 140, p.y), { aggro: true, wait: 0 });
  specialCast(huntsman);
  const pTree = enemies.find(o => o.alive && o.type === 'phantomTree');
  check(pTree, 'huntsman missing phantomTree');
  const pBeforeH = huntsman.posture;
  defeat(pTree);
  check(huntsman.posture <= pBeforeH - 24, 'phantomTree break did not cut 25% posture');

  reset();
  const corpse = Object.assign(spawn('bone', p.x + 90, p.y), { alive: false, squadId: 1 });
  const priest = Object.assign(spawn('priest', p.x + 130, p.y), { aggro: true, squadId: 1, wait: 0 });
  specialCast(priest);
  const gMark = enemies.find(o => o.alive && o.type === 'graveMark');
  check(gMark, 'priest missing graveMark');
  defeat(gMark);
  check(priest.posture <= 66 && !priest.cast, 'graveMark break did not cut 35% posture & cancel cast');

  reset();
  const mirror = Object.assign(spawn('mirrorLord', p.x + 140, p.y), { aggro: true, wait: 0 });
  specialCast(mirror);
  const lens = enemies.find(o => o.alive && o.type === 'lens');
  check(lens, 'mirrorLord missing lens');
  defeat(lens);
  check(mirror.stun >= 0.8 && mirror.posture <= 71, 'lens break did not stun & cut 30% posture');

  // 3. All 7 Elite Affixes 2.0 + Dual-Affix rules
  // 3a. Fortified (25% shield -> break cuts 30% posture)
  reset();
  const eFort = Object.assign(spawn('warden', p.x + 80, p.y), { aggro: true, wait: 10 });
  MonsterDefense.setAffixes(eFort, ['fortified']);
  MonsterDefense.initEnemyDefense(eFort, worldTiers[0], false);
  check(eFort.wardHp >= Math.round(eFort.max * 0.24), 'fortified missing 25% ward shield');
  eFort.wardHp = 2;
  damage(eFort, 1, 0, 0, false, false, 'heavy', null, null, { dmgType: 'weapon', actionTag: 'heavy' });
  check(eFort.wardHp === 0 && eFort.stun >= 0.9 && eFort.posture <= 71, 'fortified break penalty failed');

  // 3b. Frenzied (<50% HP enrage + self +15% vuln)
  reset();
  const eFr = Object.assign(spawn('wraith', p.x + 80, p.y), { aggro: true, wait: 10 });
  MonsterDefense.setAffixes(eFr, ['frenzied']);
  const spd0 = eFr.speed;
  eFr.hp = Math.round(eFr.max * 0.4);
  enemyStep(eFr, 0.05);
  check(eFr.frenziedActive && eFr.speed > spd0 * 1.15 && MonsterDefense.extraTargetVulnerability(eFr) >= 0.15, 'frenzied <50% trigger failed');

  // 3c. Swift (3 light hits -> lateral blink)
  reset();
  const eSw = Object.assign(spawn('wraith', p.x + 80, p.y), { aggro: true, wait: 10, hp: 5000, max: 5000 });
  MonsterDefense.setAffixes(eSw, ['swift']);
  MonsterDefense.initEnemyDefense(eSw, worldTiers[0], false);
  const swX0 = eSw.x, swY0 = eSw.y;
  for (let i = 0; i < 3; i++) damage(eSw, 0.1, 0, 0, false, false, 'light', null, null, { dmgType: 'weapon', actionTag: 'light' });
  check(hypot(eSw.x - swX0, eSw.y - swY0) > 25 && eSw.swiftCd > 4, 'swift 3-hit lateral blink failed');

  // 3d. Commanding (grants 15% ward shield to normal squadmate)
  reset();
  const mobCmd = Object.assign(spawn('bone', p.x + 70, p.y), { aggro: true, squadId: 0, wait: 10 });
  const eCmd = Object.assign(spawn('warden', p.x + 110, p.y), { aggro: true, squadId: 0, wait: 10 });
  MonsterDefense.setAffixes(eCmd, ['commanding']);
  eCmd.cmdTimer = 0.01;
  enemyStep(eCmd, 0.05);
  check(mobCmd.wardHp >= Math.round(mobCmd.max * 0.14), 'commanding failed to shield normal squadmate');

  // 3e. Scorching (death drops 1.0s scorchingBomb)
  reset();
  const eSc = Object.assign(spawn('warden', p.x + 80, p.y), { aggro: true, wait: 10 });
  MonsterDefense.setAffixes(eSc, ['scorching']);
  defeat(eSc);
  check(fx.some(f => f.k === 'scorchingBomb'), 'scorching death bomb missing');

  // 3f. Chilling (95px frost aura)
  reset();
  const eCh = Object.assign(spawn('warden', p.x + 50, p.y), { aggro: true, wait: 10 });
  MonsterDefense.setAffixes(eCh, ['chilling']);
  eCh.chillTick = 0.02;
  enemyStep(eCh, 0.05);
  check((trip.flags.pFrostStacks || 0) >= 1, 'chilling aura failed to apply pFrost');

  // 3g. Thorns (light reflects & halves; heavy shatters for 1.0s stun)
  reset();
  const eTh = Object.assign(spawn('warden', p.x + 60, p.y), { aggro: true, wait: 10, hp: 5000, max: 5000 });
  MonsterDefense.setAffixes(eTh, ['thorns']);
  eTh.thornsActive = 2.0;
  const pHpBeforeThorns = p.hp;
  damage(eTh, 0.5, 0, 0, false, false, 'light', null, null, { dmgType: 'weapon', actionTag: 'light' });
  check(p.hp < pHpBeforeThorns && eTh.thornsActive > 0, 'thorns light reflection failed');
  damage(eTh, 1.0, 0, 0, false, false, 'heavy', null, null, { dmgType: 'weapon', actionTag: 'heavy' });
  check(eTh.thornsActive === 0 && eTh.stun >= 0.95, 'thorns heavy shatter failed');

  // 3h. Dual-affix non-duplication check at cycle=3, mode=2
  const dualRolls = [];
  for (let i = 0; i < 30; i++) {
   const dummyE = { elite: true };
   const res = MonsterDefense.rollEliteAffixes(dummyE, { mode: 2, worldTier: 2, cycle: 3, abyss: null, eliteSwarm: false, pickFn: pick });
   check(res.length >= 1 && res.length <= 2 && new Set(res).size === res.length, 'invalid dual affix roll');
   if (res.length === 2) dualRolls.push(res);
  }
  check(dualRolls.length > 0, 'expected dual affixes at cycle 3 mode 2');

  // 4. Narrow doorway warden shield shrink
  reset();
  const wDoor = Object.assign(spawn('warden', p.x + 90, p.y), { aggro: true, wait: 10 });
  wDoor.guardLine = { a: PI, hp: 100, left: 3 };
  const wideW = guardSegment(wDoor, wDoor.guardLine).width;
  walls.push({ x: wDoor.x - 15, y: wDoor.y - 30 * depth, r: 10, kind: 'column', prop: true });
  const narrowW = guardSegment(wDoor, wDoor.guardLine).width;
  check(wideW === 64 && narrowW === 32, `warden doorway shrink failed: wide=${wideW}, narrow=${narrowW}`);

  return {
   nonBossTested: nonBoss.length,
   protoCounts,
   dualAffixSamples: dualRolls.length,
   wardenWidth: [wideW, narrowW]
  };
 });

 assert.deepEqual(errors, []);
 console.log('PASS check-monster-roster', report);
} finally {
 await browser.close();
}
