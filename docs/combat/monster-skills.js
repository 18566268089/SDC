// Monster System 2.0 - Tri-color signals, 6 normal attack prototypes,
// counter-bounty helpers, escapeLane guard, and 8-Boss 2.0 three-phase & distance-band AI.
(function () {
 'use strict';

 const SIGNAL_PALETTE = {
  gold: { col: '#ffcf6e', fill: '#ffcf6e', edge: '#ffe8a8', name: '常规招' },
  crimson: { col: '#ff4d5a', fill: '#ff4d5a', edge: '#ff9ca3', name: '破防重招' },
  cyan: { col: '#63e6ff', fill: '#63e6ff', edge: '#c4f8ff', name: '可打断' }
 };

 const CRIMSON_SKILLS = new Set([
  'bastion', 'ritual', 'tremor', 'gravity', 'miner', 'trapper', 'centurion', 'overseer',
  'mireMother', 'hail', 'melt', 'wolf', 'judgment', 'thornTree', 'magmaWyrm', 'lanternQueen', 'bellKeeper',
  'blizzard', 'magmaErupt', 'heavySlam', 'bellToll'
 ]);

 const CYAN_SKILLS = new Set([
  'standardBearer', 'lampHealer', 'oathStatue', 'stitch', 'huntsman', 'priest', 'mirrorLord',
  'thornShellCast'
 ]);

 const GUARD_CRUSH_SKILLS = new Set([
  'bastion', 'tremor', 'miner', 'centurion', 'overseer', 'slam', 'heavySlam', 'colossus', 'melt', 'lord', 'judgment', 'bellKeeper'
 ]);

 const UNPARRYABLE_SKILLS = new Set([
  'gravity', 'ritual', 'mireMother', 'blizzard', 'magmaErupt', 'bellToll'
 ]);

 const BOSS_CONSTRUCT_SPECS = {
  icePillar: ['冰棱柱', 65],
  thornRoot: ['供能主根', 55],
  obsidianPillar: ['黑曜岩柱', 120],
  spiritLamp: ['幽魂灯', 40],
  wolfShadow: ['月影分身', 1]
 };

 function resolveSignal(e, castOrKind) {
  const k = typeof castOrKind === 'string' ? castOrKind : castOrKind?.k;
  if (typeof castOrKind === 'object' && castOrKind?.signal) return castOrKind.signal;
  if (k && CYAN_SKILLS.has(k)) return 'cyan';
  if (k && CRIMSON_SKILLS.has(k)) return 'crimson';
  if (e?.type) {
   const s = window.MonsterData?.signalOf(e.type);
   if (s && k && k === window.MonsterData?.techOf(e.type)?.k) return s;
  }
  return 'gold';
 }

 function signalColor(signal, fallback) {
  return SIGNAL_PALETTE[signal]?.col || fallback || '#ffcf6e';
 }

 function hitFlagsFor(e, attackKind, explicitSignal, extra) {
  const signal = explicitSignal || resolveSignal(e, attackKind);
  const tech = e?.type ? window.MonsterData?.techOf(e.type) : null;
  const unparryable = !!(extra?.unparryable || (signal === 'crimson' && UNPARRYABLE_SKILLS.has(attackKind)));
  const guardCrush = !!(extra?.guardCrush || (signal === 'crimson' && !unparryable && (GUARD_CRUSH_SKILLS.has(attackKind) || tech?.control === 'guardCrush')));
  let ailment = extra?.ailment ?? (tech && tech.k === attackKind ? tech.ailment : '');
  if (!ailment && e) {
   if (window.MonsterDefense?.hasAffix(e, 'scorching')) ailment = 'burn';
   else if (window.MonsterDefense?.hasAffix(e, 'frenzied') && e.frenziedActive) ailment = 'bleed';
   else if (e.type === 'stag' && attackKind === 'leap') ailment = 'frost';
   else if (e.type === 'hound' && attackKind === 'leap') ailment = 'bleed';
   else if (e.type === 'emberLizard' && attackKind === 'leap') ailment = 'burn';
   else if (e.type === 'toad' && attackKind === 'leap') ailment = 'blight';
   else if (e.type === 'duelist' && attackKind === 'slash') ailment = 'bleed';
   else if (e.type === 'stalker' && attackKind === 'leap') ailment = 'bleed';
   else if (e.type === 'matron') ailment = 'frost';
   else if (e.type === 'colossus' && e.overheat > 0) ailment = 'burn';
   else if (e.type === 'magmaWyrm') ailment = 'burn';
   else if (e.type === 'alpha') ailment = 'bleed';
   else if (e.type === 'lanternQueen') ailment = 'blight';
  }
  const control = extra?.control ?? (tech && tech.k === attackKind ? tech.control : '');
  return { signal, unparryable, guardCrush, ailment, control };
 }

 function ensureEscapeLane(z, d, escapeLaneFn) {
  if (!Array.isArray(z) || !z.length || typeof escapeLaneFn !== 'function') return true;
  return escapeLaneFn(z, d);
 }

 function checkMagmaWyrmImmune(e, dotHit, onFeedback) {
  if (!e || e.type !== 'magmaWyrm' || e.cast?.k !== 'magmaWyrm' || e.cast.stage || dotHit) {
   return false;
  }
  if (!((e.immuneMsg || 0) > 0)) {
   e.immuneMsg = 0.55;
   if (typeof onFeedback === 'function') onFeedback(e);
  }
  return true;
 }

 // Safe arena point for boss constructs (respects shorePoint + wall clearance).
 function safeArenaPoint(center, angle, dist, ctx) {
  const { ahead, shorePoint, walls, range } = ctx;
  for (const frac of [1, 0.75, 0.5]) {
   const raw = ahead(center, angle, dist * frac);
   const pt = shorePoint(raw.x, raw.y, 12);
   if (!walls || walls.every(w => range(pt, w) > (w.r || 10) + 14)) return pt;
  }
  return shorePoint(center.x, center.y, 12);
 }

 // Boss P1 -> P2 transition (0.9s invincible lock, posture reset, 1.20x speed, signature arena setup).
 function triggerBossPhase2(e, ctx) {
  if (!e || !e.boss || e.phase === 2) return false;
  const { p, conjure, effect, showBossBanner, sound, zoomPunch, flashScreen, jolt, burst, burstSparks, syncMusicState, hasCovenant, move, dir, range, ahead, shorePoint, walls } = ctx;
  e.phase = 2;
  e.angry = true;
  e.phaseLock = 0.9;
  e.cast = null;
  e.lunge = null;
  e.stun = 0;
  e.freeze = 0;
  e.postureBroken = 0;
  e.posture = e.postureMax || 180;
  e.speed *= 1.20;
  if (hasCovenant && hasCovenant('bossFury')) {
   e.dmg = Math.round(e.dmg * 1.15);
   e.cd *= 0.85;
  }
  // Gentle pushback if player is hugging the boss during transition
  if (p && range(e, p) < 92) move(p, dir(e, p), 92 - range(e, p));

  if (showBossBanner) showBossBanner('🔥 ' + e.name + ' · 二阶段觉醒 🔥', '主场机制展开 · 架势重置', 'angry');
  if (sound) sound('bossEnrage', e.x);
  if (zoomPunch) zoomPunch(0.055);
  if (flashScreen) flashScreen('#ff2a38', 0.20);
  if (jolt) jolt(4.8);
  if (effect) effect('shockwave', e, 0.55, { r: 165, col: '#ff4938', w: 4 });
  if (burst) burst(e.x, e.y - 43, '#ff552b', 28);
  if (burstSparks) burstSparks(e.x, e.y - 36, 0, '#ff7744', 14);
  if (syncMusicState) syncMusicState();

  // Signature P2 arena constructs (NO generic filler minions for old 4 bosses!)
  const ptCtx = { ahead, shorePoint, walls, range };
  if (e.type === 'matron') {
   for (const ang of [-Math.PI * 0.65, Math.PI * 0.65]) {
    const pos = safeArenaPoint(e, ang, 105, ptCtx);
    conjure('icePillar', pos, 22, e);
   }
  } else if (e.type === 'thornTree') {
   e.thornShell = 14.0;
   for (let i = 0; i < 3; i++) {
    const pos = safeArenaPoint(e, i * Math.PI * 2 / 3 + 0.4, 96, ptCtx);
    conjure('thornRoot', pos, 16, e);
   }
  } else if (e.type === 'colossus') {
   e.heat = 0;
   e.overheat = 6.5;
   for (let i = 0; i < 3; i++) {
    const pos = safeArenaPoint(e, i * Math.PI * 2 / 3, 86, ptCtx);
    if (effect) effect('emberZone', pos, 5.0, { r: 42, tick: 0.55, owner: e });
   }
  } else if (e.type === 'magmaWyrm') {
   for (const ang of [-Math.PI * 0.5, Math.PI * 0.5]) {
    const pos = safeArenaPoint(e, ang, 110, ptCtx);
    conjure('obsidianPillar', pos, 24, e);
   }
  } else if (e.type === 'alpha') {
   for (const s of [-1, 1]) {
    const pos = safeArenaPoint(e, s * Math.PI * 0.5, 110, ptCtx);
    const sh = conjure('wolfShadow', pos, 14, e);
    sh.propUnit = false; sh.hp = 1; sh.max = 1; sh.speed = e.speed * 0.9;
   }
  } else if (e.type === 'lanternQueen') {
   for (let i = 0; i < 3; i++) {
    const pos = safeArenaPoint(e, i * Math.PI * 2 / 3, 98, ptCtx);
    conjure('spiritLamp', pos, 24, e);
   }
  } else if (e.type === 'lord') {
   e.bellCount = (e.bellCount || 0) + 1;
   if (effect) effect('shockwave', e, 0.5, { r: 150, col: '#ff535b', w: 3.5 });
  } else if (e.type === 'bellKeeper') {
   e.bellCoreExposed = 0;
  }
  return true;
 }

 // Distance-band AI for all 8 bosses (<75px close / 75~185px mid / >185px far) + P2 signature moves.
 function dispatchBossAI(e, turn, d, a, scale, ctx) {
  const { p, windup, ahead, lungeZone, combatRayEnd, rain, conjure, enemies, fx, effect, label, shorePoint, walls, range } = ctx;
  const band = d < 75 ? 'close' : d <= 185 ? 'mid' : 'far';
  const ptCtx = { ahead, shorePoint, walls, range };
  const liveOf = type => enemies.filter(o => o.alive && o.summon && o.type === type && o.master === e.id);

  switch (e.type) {
   case 'matron': {
    // P2 Eternal Blizzard every 3rd turn when phase === 2
    if (e.phase === 2 && turn % 3 === 0) {
     if (liveOf('icePillar').length < 2) {
      conjure('icePillar', safeArenaPoint(e, a + Math.PI * 0.45, 95, ptCtx), 20, e);
      conjure('icePillar', safeArenaPoint(e, a - Math.PI * 0.45, 95, ptCtx), 20, e);
     }
     windup(e, 'blizzard', 1.8, a, { x: e.x, y: e.y, r: 340 }, 'crimson');
     if (label) label(e.x, e.y - e.h - 20, '❄ 永冬暴雪 · 躲至冰柱后!', '#ff4d5a', 11);
     return true;
    }
    if (band === 'close') windup(e, 'repulse', 0.85 * scale, a, { x: e.x, y: e.y, r: 92 }, 'gold');
    else if (band === 'mid') windup(e, 'volley', 0.86 * scale, a, null, 'gold');
    else rain(5, 36, 1.02, true);
    return true;
   }
   case 'thornTree': {
    // Never leaps! Close: heavy root sweep; Mid: straight root spike (Root); Far: thorn rain
    if (e.phase === 2 && turn % 4 === 0 && liveOf('thornRoot').length === 0) {
     e.thornShell = 12.0;
     for (let i = 0; i < 3; i++) conjure('thornRoot', safeArenaPoint(e, i * Math.PI * 2 / 3 + 0.3, 94, ptCtx), 16, e);
     if (label) label(e.x, e.y - e.h - 20, '✦ 枯荣荆壳 · 斩断主根!', '#63e6ff', 11);
    }
    if (band === 'close') windup(e, 'heavySlam', 0.96 * scale, a, { ...ahead(e, a, 46), r: 78 }, 'crimson');
    else if (band === 'mid') windup(e, 'thrust', 0.88 * scale, a, { x: e.x, y: e.y, end: combatRayEnd(e, a, 175), w: 14, angle: a, rootHit: true }, 'gold');
    else rain(3, 38, 1.04, false);
    return true;
   }
   case 'colossus': {
    e.heat = (e.heat || 0) + 1;
    if (e.heat >= 3 && !(e.overheat > 0)) {
     e.heat = 0; e.overheat = 6.5;
     if (label) label(e.x, e.y - e.h - 20, '🔥 炉温过载 · 背甲开启', '#ff742e', 11);
     if (e.phase === 2 && fx) {
      for (const z of fx) if (z.k === 'emberZone') {
       if (effect) effect('crest', z, 0.45, { r: z.r + 18, inner: 0, col: '#ff4d5a' });
       z.age = z.d;
      }
     }
    }
    if (band === 'close') windup(e, 'heavySlam', 1.04 * scale, a, { x: e.x, y: e.y, r: 96 }, 'crimson');
    else if (band === 'mid') windup(e, 'heavySlam', 0.96 * scale, a, { ...ahead(e, a, 52), r: 74 }, e.overheat > 0 ? 'crimson' : 'gold');
    else rain(4, 46, 1.1, false);
    return true;
   }
   case 'magmaWyrm': {
    if (e.phase === 2 && turn % 4 === 0 && liveOf('obsidianPillar').length === 0) {
     conjure('obsidianPillar', safeArenaPoint(e, a + Math.PI * 0.5, 105, ptCtx), 22, e);
     conjure('obsidianPillar', safeArenaPoint(e, a - Math.PI * 0.5, 105, ptCtx), 22, e);
    }
    if (band === 'close') windup(e, 'slash', 0.88 * scale, a, { ...ahead(e, a, 46), r: 76 }, 'gold');
    else if (band === 'mid') windup(e, 'volley', 0.9 * scale, a, null, 'gold');
    else windup(e, 'leap', 0.92 * scale, a, lungeZone(e, a, Math.min(210, d + 20), 22), 'gold');
    return true;
   }
   case 'alpha': {
    if (e.phase === 2 && turn % 4 === 0 && liveOf('wolfShadow').length === 0) {
     for (const s of [-1, 1]) {
      const sh = conjure('wolfShadow', safeArenaPoint(e, a + s * Math.PI * 0.5, 105, ptCtx), 12, e);
      sh.propUnit = false; sh.hp = 1; sh.max = 1; sh.speed = e.speed * 0.9;
     }
    }
    if (band === 'close') windup(e, 'slash', 0.72 * scale, a, { ...ahead(e, a, 44), r: 68 }, 'gold');
    else if (band === 'mid') windup(e, 'thrust', 0.74 * scale, a, { x: e.x, y: e.y, end: combatRayEnd(e, a, 155), w: 16, angle: a }, 'gold');
    else windup(e, 'leap', (turn % 2 ? 0.54 : 0.76) * scale, a, lungeZone(e, a, Math.min(255, d + 26), e.phase === 2 ? 26 : 21), 'gold');
    return true;
   }
   case 'lanternQueen': {
    if (e.phase === 2 && turn % 4 === 0 && liveOf('spiritLamp').length < 2) {
     conjure('spiritLamp', safeArenaPoint(e, a + Math.PI * 0.45, 96, ptCtx), 22, e);
    }
    if (band === 'close') windup(e, 'repulse', 0.86 * scale, a, { x: e.x, y: e.y, r: 88 }, 'gold');
    else if (band === 'mid') windup(e, 'volley', 0.88 * scale, a, null, 'gold');
    else rain(2, 42, 0.98, false);
    return true;
   }
   case 'lord': {
    e.bellCount = (e.bellCount || 0) + (e.phase === 2 ? 2 : 1);
    if (e.bellCount >= 6) {
     e.bellCount = 0;
     windup(e, 'bellToll', 1.25, a, { x: e.x, y: e.y, r: 290 }, 'crimson');
     if (label) label(e.x, e.y - e.h - 22, '🔔 十二响丧钟 · 震荡!', '#ff535b', 12);
     return true;
    }
    if (band === 'close') windup(e, 'heavySlam', 0.9 * scale, a, { ...ahead(e, a, 46), r: 78 }, 'crimson');
    else if (band === 'mid') windup(e, 'volley', 0.84 * scale, a, null, 'gold');
    else windup(e, 'thrust', 0.88 * scale, a, { x: e.x, y: e.y, end: combatRayEnd(e, a, 210), w: 18, angle: a }, 'crimson');
    return true;
   }
   case 'bellKeeper': {
    if (band === 'close') windup(e, 'repulse', 0.86 * scale, a, { x: e.x, y: e.y, r: 86 }, 'gold');
    else if (band === 'mid') windup(e, 'heavySlam', 0.98 * scale, a, { ...ahead(e, a, 52), r: 76 }, 'crimson');
    else rain(3, 40, 1.0, false);
    return true;
   }
  }
  return false;
 }

 // Check if player is sheltered behind any living icePillar from matron's blizzard.
 function shelteredByIcePillar(matron, p, enemies, dir, range) {
  const aP = dir(matron, p), dP = range(matron, p);
  return enemies.some(o => {
   if (!o.alive || o.type !== 'icePillar') return false;
   const dO = range(matron, o);
   if (dO >= dP) return false;
   const diff = Math.abs(Math.atan2(Math.sin(dir(matron, o) - aP), Math.cos(dir(matron, o) - aP)));
   return diff < 0.38 && range(o, p) < 130;
  });
 }

 // Handle boss construct destruction counterplay.
 function onBossConstructDefeat(c, master, enemies, ctx) {
  if (!c || !master || !master.alive) return;
  const { label, sound, effect, defCbs } = ctx;
  if (c.type === 'icePillar' && master.type === 'matron') {
   window.MonsterDefense?.damagePosture(master, (master.postureMax || 180) * 0.35, 1, defCbs);
   if (label) label(master.x, master.y - master.h - 18, '✦ 碎柱反噬 −35%', '#63e6ff', 11);
  } else if (c.type === 'thornRoot' && master.type === 'thornTree') {
   const left = enemies.filter(o => o.alive && o !== c && o.type === 'thornRoot' && o.master === master.id).length;
   if (left === 0 && (master.thornShell || 0) > 0) {
    master.thornShell = 0;
    master.postureBroken = 2.2;
    master.posture = 0;
    master.stun = Math.max(master.stun || 0, 2.2);
    master.cast = null;
    if (sound) sound('shatter', master.x, 0.9);
    if (effect) effect('shockwave', master, 0.55, { r: 120, col: '#63e6ff', w: 3.5 });
    if (label) label(master.x, master.y - master.h - 22, '✦ 断根破壳 · 瘫痪!', '#63e6ff', 12);
   }
  } else if (c.type === 'spiritLamp' && master.type === 'lanternQueen') {
   if (label) label(c.x, c.y - 24, '幽灯熄灭', '#58ffbf', 10);
  }
 }

 // 6 Lightweight Normal Attack Prototypes for non-boss frontier monsters.
 function dispatchNormalProto(e, turn, d, a, scale, ctx) {
  const { windup, ahead, lungeZone, combatRayEnd } = ctx;
  const proto = window.MonsterData?.normalProtoOf(e) || 'legacy';

  if (proto === 'melee_slash') {
   const w = e.type === 'duelist' ? e.wind * 0.85 : e.wind;
   windup(e, 'slash', w * scale, a, { ...ahead(e, a, e.reach * 0.64), r: e.reach * 0.69 + 7 }, 'gold');
   return true;
  }
  if (proto === 'melee_thrust') {
   const len = Math.max(e.reach + 22, 68);
   const end = combatRayEnd(e, a, len);
   windup(e, 'thrust', e.wind * scale, a, { x: e.x, y: e.y, end, w: 11, angle: a }, 'gold');
   return true;
  }
  if (proto === 'melee_heavy') {
   const isHeavy = turn % 2 === 1;
   const rad = Math.min(76, e.reach + 14);
   windup(e, isHeavy ? 'heavySlam' : 'slam', e.wind * (isHeavy ? 1.12 : 1.0) * scale, a,
    { ...ahead(e, a, e.reach * 0.45), r: rad }, isHeavy ? 'crimson' : 'gold');
   return true;
  }
  if (proto === 'melee_pounce') {
   const len = Math.min(e.reach + 28, d + 24);
   windup(e, 'leap', e.wind * scale, a, lungeZone(e, a, len, e.type === 'bat' ? 10 : 13), 'gold');
   return true;
  }
  if (proto === 'ranged_shot') {
   windup(e, 'volley', e.wind * scale, a, null, 'gold');
   return true;
  }
  if (proto === 'support_post') {
   if (d < 82 || e.type === 'oathStatue') {
    windup(e, 'repulse', e.wind * 0.92 * scale, a, { x: e.x, y: e.y, r: 74 }, 'gold');
   } else {
    windup(e, 'volley', e.wind * scale, a, null, 'gold');
   }
   return true;
  }
  return false;
 }

 function triggerCounterBounty(kind, sourceOrMaster, targetOrList, ctx) {
  const { label, sound, effect, defCbs } = ctx;
  const flash = (u, text, col = '#63e6ff') => {
   if (!u || !u.alive) return;
   if (effect) effect('shockwave', u, 0.38, { r: Math.max(44, (u.r || 12) * 2.6), col, w: 2.5 });
   if (sound) sound('shatter', u.x, 1.08);
   if (label) label(u.x, u.y - u.h - 16, text, col, 11);
  };
  if (kind === 'bannerBreak') {
   for (const ally of (targetOrList || [])) {
    if (!ally?.alive) continue;
    ally.stun = Math.max(ally.stun || 0, 1.2);
    ally.counterVuln = 3.5; ally.counterVulnVal = 0.20;
    flash(ally, '✦ 断旗失衡 · 易伤');
   }
  } else if (kind === 'lampInterrupt' && targetOrList?.alive) {
   targetOrList.healBlock = 5.0;
   targetOrList.counterVuln = 4.0; targetOrList.counterVulnVal = 0.15;
   flash(targetOrList, '✦ 断灯禁疗 · 易伤');
  } else if (kind === 'stitchBreak' && targetOrList?.alive) {
   targetOrList.stun = Math.max(targetOrList.stun || 0, 1.0);
   targetOrList.counterVuln = 3.5; targetOrList.counterVulnVal = 0.20;
   flash(targetOrList, '✦ 断丝反噬 · 易伤');
  } else if (kind === 'statueBreak') {
   for (const ally of (targetOrList || [])) {
    if (!ally?.alive) continue;
    ally.stun = Math.max(ally.stun || 0, 1.2);
    ally.counterVuln = 3.5; ally.counterVulnVal = 0.20;
    flash(ally, '✦ 律令反噬 · 易伤');
   }
  } else if (kind === 'phantomTreeBreak' && sourceOrMaster?.alive) {
   window.MonsterDefense?.damagePosture(sourceOrMaster, (sourceOrMaster.postureMax || 100) * 0.25, 1, defCbs);
   flash(sourceOrMaster, '✦ 破树削韧 −25%');
  } else if (kind === 'graveMarkBreak' && sourceOrMaster?.alive) {
   window.MonsterDefense?.damagePosture(sourceOrMaster, (sourceOrMaster.postureMax || 100) * 0.35, 1, defCbs);
   sourceOrMaster.cast = null; sourceOrMaster.wait = Math.max(sourceOrMaster.wait || 0, 1.4);
   flash(sourceOrMaster, '✦ 碎碑反噬 −35%');
  } else if (kind === 'lensBreak' && sourceOrMaster?.alive) {
   sourceOrMaster.stun = Math.max(sourceOrMaster.stun || 0, 0.9);
   window.MonsterDefense?.damagePosture(sourceOrMaster, (sourceOrMaster.postureMax || 100) * 0.30, 1, defCbs);
   flash(sourceOrMaster, '✦ 碎镜失衡 −30%');
  }
 }

 window.MonsterSkills = {
  SIGNAL_PALETTE,
  CRIMSON_SKILLS,
  CYAN_SKILLS,
  GUARD_CRUSH_SKILLS,
  UNPARRYABLE_SKILLS,
  BOSS_CONSTRUCT_SPECS,
  resolveSignal,
  signalColor,
  hitFlagsFor,
  ensureEscapeLane,
  checkMagmaWyrmImmune,
  safeArenaPoint,
  triggerBossPhase2,
  dispatchBossAI,
  shelteredByIcePillar,
  onBossConstructDefeat,
  dispatchNormalProto,
  triggerCounterBounty
 };
})();
