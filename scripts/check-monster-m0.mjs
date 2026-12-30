// M0 gate: poiseFactor decoupling, ecologyBonus.drop, enemy_def/enemy_affix sync,
// 9x3 rollSquad coverage, legacy specialCast escapeLane, and magmaWyrm burrow feedback.
import { createRequire } from 'node:module';
import { resolve, sep } from 'node:path';
import { strict as assert } from 'node:assert';

const { chromium } = createRequire(import.meta.url)('playwright-core');
const browser = await chromium.launch({ channel: process.env.SDC_BROWSER || 'chrome', headless: true });

try {
 const root = resolve('docs'), origin = 'https://sdc-monster-m0.invalid';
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
   trip.flags = {}; gmCombatReset(); gmCombat.crit = 'off';
   resetHero(W / 2, 340); resetInput();
   Object.assign(p, { hp: stat('hp'), st: stamina(), inv: 0, face: 1, combo: 0, vx: 0, vy: 0, cd: {} });
   updateZone();
  };

  // 1. Unified table sync check
  check(MonsterData.isSynced(), 'MonsterData not synced');
  const allDefs = MonsterData.allDefs();
  const roster = allDefs.filter(r => r.rank !== 4);
  const constructsCount = allDefs.filter(r => r.rank === 4).length;
  check(roster.length === 41 && constructsCount === 5, `def count ${roster.length}/${constructsCount}`);
  check(MonsterData.allAffixes().length === 7, 'affix count !== 7');
  for (const r of roster) {
   check(Object.hasOwn(F, r.code) && foeRoles[r.code] === r.role && foeTips[r.code], 'missing synced roster ' + r.code);
  }
  check(worldTiers[1].eliteBossExtraHp === 1.15 && worldTiers[2].baseResAdd === 0.16, 'world_tier new cols missing');

  // 2. G01 Fix: High poiseFactor must NOT accelerate elite ccResist
  reset();
  const elite = Object.assign(spawn('warden', p.x + 80, p.y), { aggro: true, wait: 10, hp: 5000, max: 5000 });
  // Stack weaponAmp IV + talent(8) + breakDefTime so poiseFactor(elite) > 1.5
  trip.stacks[perkIndex.weaponAmp] = 4;
  bonus = makeBonus(trip.stacks);
  career.ranks[8] = rankLimit(8);
  elite.breakDefTime = 5; elite.breakDefVal = 10;
  const pf = poiseFactor(elite);
  check(pf > 1.4, 'expected high poiseFactor, got ' + pf);
  const act1 = {}, act2 = {};
  check(applyControl(elite, 'stun', 0.4, act1) === true, '1st stun failed');
  check(elite.ccResist === 1 && !(elite.unstoppable > 0), `1st stun should set ccResist=1 without unstoppable, got ccResist=${elite.ccResist}, unstoppable=${elite.unstoppable}`);
  check(applyControl(elite, 'stun', 0.4, act2) === true, '2nd stun failed');
  check(elite.ccResist === 0 && elite.unstoppable > 3, `2nd stun should trigger unstoppable, got ${elite.unstoppable}`);

  // 3. G02 Fix: ecologyBonus.drop increases spoils() drop trigger rate
  reset();
  const sampleDrops = (killsCount) => {
   bestiary.bone = killsCount;
   let s = 123456;
   Math.random = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
   let gearDrops = 0;
   const mob = spawn('bone', p.x + 60, p.y);
   for (let i = 0; i < 600; i++) {
    drops = [];
    spoils(mob);
    gearDrops += drops.filter(d => d.k === 'gear').length;
   }
   return gearDrops;
  };
  const dropsT0 = sampleDrops(0);
  const dropsT3 = sampleDrops(35);
  check(Math.abs(ecologyBonus('bone').drop - 0.3) < 1e-9, 'ecologyBonus tier 3 drop should be 0.3');
  check(dropsT3 > dropsT0 + 20, `ecology drop did not noticeably increase drops: T0=${dropsT0}, T3=${dropsT3}`);

  // 4. 9 zones x 3 difficulties x (2/0, 3/0, 3/1) rollSquad legal templates >= 2
  const rows = DB.all('enemy_spawn');
  check(rows.length === 9, 'enemy_spawn rows !== 9');
  const minPacksPerCase = [];
  for (const r of rows) {
   for (let md = 0; md < 3; md++) {
    mode = md;
    for (const [cnt, el] of [[2, 0], [3, 0], [3, 1]]) {
     const valid = [];
     for (const pack of r.packsJson) {
      let common = cnt - el, rare = el, aid = false;
      const keys = [];
      for (const k of pack) {
       if (!regionalFighter(k, r.zone)) continue;
       if (eliteType(k)) { if (!rare) continue; rare--; }
       else {
        const isAid = escortOnly(k) || k === 'stitch';
        if (!common || (isAid && aid)) continue;
        common--; aid ||= isAid;
       }
       keys.push(k);
      }
      if (keys.length < 2) continue;
      if (keys.includes('standardBearer') && !keys.some(k => SUPPORT.flag.melee.includes(k))) continue;
      valid.push(keys);
     }
     check(valid.length >= 2, `zone ${r.zone} mode ${md} (${cnt}/${el}) only ${valid.length} valid packs`);
     minPacksPerCase.push(valid.length);
    }
   }
  }
  mode = 0;

  // 5. G04 Fix: legacy 16 monster specialCast checks escapeLane when boxed in
  reset();
  // Box player onto a tiny walkable island inside reapArc radius so no escapeLane exists
  relief.fill(RIVER);
  const gx0 = floor(p.x / bankSize), gy0 = floor(p.y / bankSize);
  for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) {
   const ix = gx0 + dx, iy = gy0 + dy;
   if (ix >= 0 && ix < landCols && iy >= 0 && iy * landCols + ix < relief.length) relief[iy * landCols + ix] = LAND;
  }
  const bone = Object.assign(spawn('bone', p.x + 20, p.y), { aggro: true, wait: 0 });
  specialCast(bone);
  check(bone.cast && bone.cast.k === 'slash' && !bone.cast.z, `boxed-in legacy bone should degrade to narrow slash, got ${bone.cast?.k}`);

  // 6. G04 Fix: magmaWyrm burrowed immunity shows explicit feedback label
  reset();
  const wyrm = Object.assign(spawn('magmaWyrm', p.x + 90, p.y), { aggro: true, wait: 0, hp: 2000, max: 2000 });
  frontierCast(wyrm, 0);
  check(wyrm.cast?.k === 'magmaWyrm' && wyrm.cast.stage === 0, 'magmaWyrm stage 0 cast missing');
  labels = [];
  const hpBefore = wyrm.hp;
  damage(wyrm, 2, 0, 0, false, false, 'light');
  check(wyrm.hp === hpBefore, 'burrowed magmaWyrm took direct damage');
  check(labels.some(l => String(l.str).includes('潜地免疫')), 'missing magmaWyrm burrow immune label');

  return {
   defs: allDefs.length,
   affixes: MonsterData.allAffixes().length,
   poiseFactorTested: +pf.toFixed(2),
   dropsT0, dropsT3,
   minValidPacks: Math.min(...minPacksPerCase),
   legacyDegrade: bone.cast.k,
   burrowLabel: labels.find(l => String(l.str).includes('潜地免疫'))?.str
  };
 });

 assert.deepEqual(errors, []);
 console.log('PASS check-monster-m0', report);
} finally {
 await browser.close();
}
