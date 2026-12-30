// Monster System 2.0 - 5 Defense archetypes, universal posture bar, anti-infinite-flinch,
// elite CC resistance, ecology drop bonus, and 7 elite affixes (2.0) lifecycle.
(function () {
 'use strict';

 const AFFIX_POOL = ['fortified', 'frenzied', 'swift', 'commanding', 'scorching', 'chilling', 'thorns'];

 function recordEliteCCResist(e, act, nextSerial) {
  const tag = act ? (act._cid || (act._cid = nextSerial())) : 0;
  if (!tag || e.lastCtrlId !== tag) {
   e.lastCtrlId = tag;
   const next = (e.ccResist ?? e.poise ?? 0) + 1;
   e.ccResist = next;
   e.poise = next;
   e.poiseDecay = 6;
  }
  return e.ccResist;
 }

 function resetEliteCCResist(e) {
  e.ccResist = 0;
  e.poise = 0;
  e.unstoppable = 0;
  e.counterReady = false;
 }

 function tickEliteCCResist(e, dt) {
  const cur = e.ccResist ?? e.poise ?? 0;
  if (cur > 0 && (e.poiseDecay = (e.poiseDecay || 0) - dt) <= 0) {
   const next = Math.max(0, cur - 1);
   e.ccResist = next;
   e.poise = next;
   e.poiseDecay = 4;
  }
 }

 function ecologyDropBonus(type, bonusFn) {
  if (!type || typeof bonusFn !== 'function') return 0;
  const b = bonusFn(type);
  return Math.max(0, Number(b?.drop) || 0);
 }

 function scaledDropChance(baseChance, ecoDrop) {
  return Math.min(1, Math.max(0, baseChance) * (1 + Math.max(0, ecoDrop || 0)));
 }

 function listAffixes(e) {
  if (!e) return [];
  if (Array.isArray(e.affixes) && e.affixes.length) return e.affixes;
  if (e.affix) return [e.affix];
  return [];
 }

 function hasAffix(e, code) {
  if (!e) return false;
  if (e.affix === code) return true;
  return Array.isArray(e.affixes) && e.affixes.includes(code);
 }

 function setAffixes(e, codes) {
  const uniq = [...new Set((codes || []).filter(c => AFFIX_POOL.includes(c)))].slice(0, 2);
  if (!uniq.length) { delete e.affixes; delete e.affix; return []; }
  e.affixes = uniq;
  e.affix = uniq[0];
  return uniq;
 }

 // Roll elite affixes per 2.0 rules:
 // Normal: 0 (unless eliteSwarm covenant -> 1); Hard: 40% 1 affix; Hell / WT III: 100% 1 affix;
 // Night >= 3 or Abyss floor >= 12 (or doubleAffix mutator): up to 2 unique affixes.
 function rollEliteAffixes(e, ctx) {
  const { mode, worldTier, cycle, abyss, eliteSwarm, pickFn, rng } = ctx;
  const rand = typeof rng === 'function' ? rng : Math.random;
  let count = 0;
  if (abyss && abyss.mutator?.id === 'doubleAffix') count = 2;
  else if (abyss && abyss.floor >= 12) count = rand() < 0.65 ? 2 : 1;
  else if (eliteSwarm) count = (cycle >= 3 && rand() < 0.45) ? 2 : 1;
  else if (mode >= 2 || worldTier >= 2) count = (cycle >= 3 && rand() < 0.5) ? 2 : 1;
  else if (mode === 1) count = rand() < 0.40 ? (cycle >= 3 && rand() < 0.35 ? 2 : 1) : 0;
  else if (cycle >= 3) count = rand() < 0.5 ? 2 : 1;

  if (!count) return [];
  const pool = AFFIX_POOL.slice();
  const chosen = [];
  for (let i = 0; i < count && pool.length; i++) {
   const c = typeof pickFn === 'function' ? pickFn(pool) : pool[Math.floor(rand() * pool.length)];
   chosen.push(c);
   pool.splice(pool.indexOf(c), 1);
  }
  return setAffixes(e, chosen);
 }

 // Initialize 2.0 defense/posture/affix runtime state on spawn/tune.
 function initEnemyDefense(e, worldTierObj, legacy = false) {
  if (!e || e.trainingPost || e.propUnit) return e;
  const def = window.MonsterData?.defOf(e.type);
  e.defArchetype = def?.defArchetype || 'agile';
  if (e.affix && !Array.isArray(e.affixes)) e.affixes = [e.affix];
  const pMax = window.MonsterData?.postureMaxOf(e) || 0;
  e.postureMax = pMax;
  if (!legacy || e.posture == null) e.posture = pMax;
  else e.posture = Math.min(pMax, Math.max(0, e.posture));
  if (e.postureDelay == null) e.postureDelay = 0;
  if (e.postureImmune == null) e.postureImmune = 0;
  if (e.postureBroken == null) e.postureBroken = 0;

  const wMax = window.MonsterData?.wardMaxOf(e) || 0;
  e.wardMax = wMax;
  if (!legacy) e.wardHp = wMax;
  else if (e.wardHp == null) e.wardHp = 0;
  else e.wardHp = Math.min(wMax, Math.max(0, e.wardHp));
  if (e.wardRegenDelay == null) e.wardRegenDelay = 0;
  if (e.wardBreakVuln == null) e.wardBreakVuln = 0;
  if (e.counterVuln == null) e.counterVuln = 0;
  if (e.healBlock == null) e.healBlock = 0;
  if (e.flinchCount == null) e.flinchCount = 0;
  if (e.flinchReset == null) e.flinchReset = 0;
  if (e.flinchHyper == null) e.flinchHyper = 0;
  if (hasAffix(e, 'commanding') && e.cmdTimer == null) e.cmdTimer = 3.5;
  if (hasAffix(e, 'chilling') && e.chillTick == null) e.chillTick = 1.8;
  if (hasAffix(e, 'thorns') && e.thornsCd == null) { e.thornsCd = 4.5; e.thornsActive = 0; }
  if (hasAffix(e, 'swift') && e.swiftCd == null) { e.swiftCd = 0; e.swiftAtkCount = 0; e.swiftHitCount = 0; }
  return e;
 }

 function computeBaseResistance(e, worldTierObj, dmgType) {
  if (!e || e.trainingPost || e.propUnit) return 0;
  const def = window.MonsterData?.defOf(e.type);
  const arch = e.defArchetype || def?.defArchetype || 'agile';
  const tierAdd = worldTierObj?.baseResAdd || 0;
  let base = (def?.baseRes ?? 0) + tierAdd;
  if (arch === 'warded' && (e.wardHp || 0) > 0) base += 0.10;
  if (hasAffix(e, 'fortified') && (e.wardHp || 0) > 0) base += 0.08;
  if (e.type === 'shell' && e.shellOpen > 0) base = -0.10;
  if (e.type === 'colossus' && e.overheat > 0) base = Math.max(0, base - 0.15);
  if (e.type === 'thornTree' && e.thornShell > 0) base += 0.25;
  if (dmgType === 'dot' && arch === 'armored') {
   base = Math.min(base, tierAdd + 0.06);
  }
  return base;
 }

 function archetypeDamageMultiplier(e, dmgType, crit, direct) {
  if (!e || e.trainingPost || e.propUnit) return 1;
  const arch = e.defArchetype || window.MonsterData?.archetypeOf(e) || 'agile';
  if (arch === 'ethereal' && dmgType === 'weapon' && direct && !crit) {
   return 0.80;
  }
  return 1;
 }

 function extraTargetVulnerability(e) {
  if (!e) return 0;
  let v = 0;
  if ((e.postureBroken || 0) > 0) v += (e.abyssFuryPostureVuln || 0.25);
  if ((e.wardBreakVuln || 0) > 0) v += 0.20;
  if ((e.counterVuln || 0) > 0) v += (e.counterVulnVal || 0.20);
  if (hasAffix(e, 'frenzied') && e.frenziedActive) v += 0.15;
  return v;
 }

 function applyWardShield(e, dmg, dmgType, actionTag, callbacks) {
  if (!e || e.trainingPost || e.propUnit || !(e.wardHp > 0) || dmg <= 0) {
   return { hpDmg: dmg, absorbed: 0, broken: false };
  }
  e.wardRegenDelay = 8.0;
  const isBreaker = dmgType === 'arcane' || dmgType === 'extra' || actionTag === 'heavy';
  const mult = isBreaker ? 1.4 : 1.0;
  const shieldDmg = Math.max(1, Math.round(dmg * mult));
  const absorbed = Math.min(e.wardHp, shieldDmg);
  e.wardHp = Math.max(0, e.wardHp - absorbed);
  const leftover = shieldDmg > absorbed ? Math.max(0, Math.round((shieldDmg - absorbed) / mult)) : 0;
  let broken = false;
  if (e.wardHp <= 0) {
   broken = true;
   const stunDur = hasAffix(e, 'fortified') ? 1.0 : 1.2;
   const posturePct = hasAffix(e, 'fortified') ? 0.30 : 0.35;
   e.wardBreakVuln = 3.0;
   e.stun = Math.max(e.stun || 0, stunDur);
   e.cast = null;
   e.lunge = null;
   if (e.postureMax > 0) damagePosture(e, e.postureMax * posturePct, 1, callbacks);
   if (callbacks?.onWardBreak) callbacks.onWardBreak(e, stunDur);
  }
  return { hpDmg: leftover, absorbed, broken };
 }

 function damagePosture(e, amount, poiseMul = 1, callbacks = null) {
  if (!e || !e.alive || e.trainingPost || e.propUnit || !(e.postureMax > 0)) return false;
  if ((e.postureBroken || 0) > 0 || (e.postureImmune || 0) > 0 || (e.phaseLock || 0) > 0) return false;
  const dmg = Math.max(0, amount * Math.max(0.1, poiseMul));
  if (dmg <= 0) return false;
  e.posture = Math.max(0, (e.posture ?? e.postureMax) - dmg);
  e.postureDelay = 4.5;
  if (e.posture <= 0) {
   const dur = e.boss ? 2.0 : 1.6;
   e.posture = 0;
   e.postureBroken = dur;
   e.stun = Math.max(e.stun || 0, dur);
   e.cast = null;
   e.lunge = null;
   e.unstoppable = 0;
   e.counterReady = false;
   if (callbacks?.onPostureBreak) callbacks.onPostureBreak(e, dur);
   return true;
  }
  return false;
 }

 function weaponPostureDamage(actionTag, weaponKey, act) {
  if (actionTag === 'heavy') {
   const heavyWeap = weaponKey === 'axe' || weaponKey === 'tollHammer' || weaponKey === 'moonBow';
   if (act?.chargeFull || act?.perfectRelease) return heavyWeap ? 38 : 30;
   return heavyWeap ? 32 : 24;
  }
  if (actionTag === 'light') return 4;
  return 0;
 }

 function applyNormalFlinch(e, actionTag, isSkill) {
  if (!e || e.boss || e.elite || e.propUnit || e.trainingPost || e.type === 'mimic') return false;
  const arch = e.defArchetype || window.MonsterData?.archetypeOf(e) || 'agile';
  if (actionTag === 'light' && !isSkill) {
   if (arch === 'armored' || (arch === 'warded' && (e.wardHp || 0) > 0)) return false;
   if ((e.flinchHyper || 0) > 0) return false;
   e.flinchCount = (e.flinchCount || 0) + 1;
   e.flinchReset = 1.2;
   if (e.flinchCount >= 3) {
    e.flinchCount = 0;
    e.flinchHyper = 1.0;
    e.wait = Math.min(e.wait || 0, 0.18);
    return false;
   }
   if (!e.cast) {
    e.stun = Math.max(0.12, e.stun || 0);
    return true;
   }
   return false;
  }
  if (!e.cast && e.type !== 'knight') {
   e.stun = Math.max(0.14, e.stun || 0);
   return true;
  }
  return false;
 }

 // Validate safe lateral sidestep/blink target (never cross walls or enter another indoor room!).
 function findSafeLateralSpot(e, dist, ctx) {
  const { p, safeFoot, combatSight, walls, plots, exPlotInside, dir, ahead, range } = ctx;
  const baseA = dir(e, p);
  const startRoom = plots && typeof exPlotInside === 'function' ? exPlotInside(plots, e.x, e.y) : '';
  const sides = Math.random() < 0.5 ? [1, -1] : [-1, 1];
  for (const s of sides) {
   for (const frac of [1, 0.72, 0.5]) {
    const pos = ahead(e, baseA + s * Math.PI * 0.52, dist * frac);
    if (!safeFoot(pos.x, pos.y, Math.min(e.r || 12, 11))) continue;
    if (walls && walls.some(w => range(pos, w) <= (w.r || 10) + (e.r || 10))) continue;
    if (typeof combatSight === 'function' && !combatSight(e, pos)) continue;
    if (plots && typeof exPlotInside === 'function' && exPlotInside(plots, pos.x, pos.y) !== startRoom) continue;
    return pos;
   }
  }
  return null;
 }

 // Handle active hit interactions for thorns, swift, stalker sidestep, duelist riposte, centurion counter.
 function onEnemyDirectHit(e, n, actionTag, isSkill, ctx) {
  if (!e || !e.alive || e.trainingPost || e.propUnit) return n;
  const { p, label, sound, effect, burst, statusCtx, defCbs, poiseMul } = ctx;

  // 1. Thorns affix (棘甲): light hits reflect & deflect (-50% dmg); heavy/skill shatters thorns -> 1.0s stun + 25% posture!
  if ((e.thornsActive || 0) > 0) {
   if (actionTag === 'heavy' || isSkill) {
    e.thornsActive = 0;
    e.thornsCd = 8.0;
    e.stun = Math.max(e.stun || 0, 1.0);
    e.cast = null;
    damagePosture(e, (e.postureMax || 100) * 0.25, poiseMul || 1, defCbs);
    if (sound) sound('shatter', e.x, 1.15);
    if (effect) effect('shockwave', e, 0.36, { r: 46, col: '#c882ff', w: 2.5 });
    if (label) label(e.x, e.y - e.h - 18, '✦ 震碎棘甲', '#e2b2ff', 11);
   } else if (actionTag === 'light') {
    const refl = Math.max(2, Math.round(Math.max(n, e.dmg || 10) * 0.18));
    if (window.MonsterStatus && statusCtx) {
     window.MonsterStatus.applyPlayerAilmentDamage(statusCtx, refl, 'bleed', '棘甲反伤');
    }
    if (sound) sound('guard', e.x, 1.35);
    if (label) label(e.x, e.y - e.h - 14, '棘甲弹刀', '#c882ff', 9);
    n = Math.max(1, Math.round(n * 0.5));
   }
  }

  // 2. Swift affix & Stalker sidestep on 3 light hits
  if (actionTag === 'light' && !isSkill && !e.cast && !e.lunge) {
   if (hasAffix(e, 'swift') && !((e.swiftCd || 0) > 0)) {
    e.swiftHitCount = (e.swiftHitCount || 0) + 1;
    if (e.swiftHitCount >= 3) {
     e.swiftHitCount = 0;
     const spot = findSafeLateralSpot(e, 70, ctx);
     if (spot) {
      if (effect) effect('bladeRay', e, 0.25, { end: spot, w: 10, col: '#74f2d4' });
      e.x = spot.x; e.y = spot.y; e.swiftCd = 5.5;
      if (label) label(e.x, e.y - e.h - 14, '瞬影侧闪', '#74f2d4', 10);
     }
    }
   } else if (e.type === 'stalker' && !((e.sidestepCD || 0) > 0)) {
    e.stalkerHits = (e.stalkerHits || 0) + 1;
    if (e.stalkerHits >= 3) {
     e.stalkerHits = 0;
     const spot = findSafeLateralSpot(e, 64, ctx);
     if (spot) {
      if (effect) effect('bladeRay', e, 0.24, { end: spot, w: 9, col: '#cd83ff' });
      e.x = spot.x; e.y = spot.y; e.sidestepCD = 5.0;
      if (label) label(e.x, e.y - e.h - 14, '虚化脱身', '#cd83ff', 10);
     }
    }
   }
  }

  // 3. Duelist 「看破剑势」: light hit during stage-0 feint triggers fast counter riposte!
  if (e.type === 'duelist' && e.cast?.k === 'duelist' && !e.cast.stage) {
   if (actionTag === 'light' && !isSkill && !e.cast.riposted) {
    e.cast.riposted = true;
    e.cast.age = Math.max(e.cast.age, e.cast.d * 0.85);
    if (sound) sound('guard', e.x, 1.28);
    if (label) label(e.x, e.y - e.h - 14, '看破反挑!', '#ff5661', 10);
   } else if (actionTag === 'heavy' && !e.unstoppable) {
    e.cast = null; e.stun = Math.max(e.stun || 0, 1.0); e.counterVuln = 2.5; e.counterVulnVal = 0.20;
    if (label) label(e.x, e.y - e.h - 14, '破势失衡', '#ffdf78', 10);
   }
  }

  // 4. Centurion 「盾反」: frontal light hit during cast sparks & accelerates follow-up; heavy/flank breaks posture
  if (e.type === 'centurion' && e.cast?.k === 'centurion') {
   const front = ctx.isFrontHit;
   if (actionTag === 'light' && !isSkill && front) {
    e.cast.age = Math.min(e.cast.d * 0.92, e.cast.age + e.cast.d * 0.28);
    if (burst) burst(e.x, e.y - 24, '#ffd984', 6);
    if (label) label(e.x, e.y - e.h - 14, '盾反加速', '#ffb555', 9);
   } else if (actionTag === 'heavy' || !front) {
    damagePosture(e, (e.postureMax || 100) * 0.30, poiseMul || 1, defCbs);
   }
  }

  return n;
 }

 // Per-frame elite affix update (frenzied, commanding, chilling, thorns, swift CD).
 function tickEliteAffixes(e, dt, ctx) {
  if (!e || !e.alive || !e.aggro || e.trainingPost || e.propUnit) return;
  const { p, enemiesUp, sameSquad, range, label, effect, sound, statusCtx } = ctx;

  if ((e.swiftCd || 0) > 0) e.swiftCd = Math.max(0, e.swiftCd - dt);

  // Frenzied (狂血): <50% HP enrage -> +18% speed, +25% atk speed, attacks bleed, self +15% vuln
  if (hasAffix(e, 'frenzied') && !e.frenziedActive && e.hp > 0 && e.hp <= e.max * 0.5) {
   e.frenziedActive = true;
   e.speed *= 1.18;
   e.cd *= 0.75;
   if (effect) effect('crest', e, 0.4, { r: 44, inner: 0, col: '#ff594a' });
   if (label) label(e.x, e.y - e.h - 18, '✦ 狂血狂化', '#ff7a59', 11);
  }

  // Commanding (统御): every 7s grant 15% maxHP ward shield to nearby normal squadmates (non-stacking)
  if (hasAffix(e, 'commanding')) {
   e.cmdTimer = (e.cmdTimer ?? 4.0) - dt;
   if (e.cmdTimer <= 0 && !(e.stun > 0) && !(e.freeze > 0)) {
    e.cmdTimer = 7.0;
    let granted = 0;
    for (const o of enemiesUp()) {
     if (o === e || o.boss || o.elite || o.propUnit || o.summon || (o.wardHp || 0) > 0) continue;
     if (e.squadId != null && !sameSquad(e, o)) continue;
     if (range(e, o) > 150) continue;
     const shield = Math.max(10, Math.round(o.max * 0.15));
     o.wardMax = Math.max(o.wardMax || 0, shield);
     o.wardHp = shield;
     granted++;
     if (label) label(o.x, o.y - o.h - 12, '+统御护盾', '#ffd978', 9);
    }
    if (granted > 0 && effect) effect('crest', e, 0.42, { r: 150, inner: 0, col: '#ffd978' });
   }
  }

  // Chilling (寒域): 95px frost aura applies 1 stack pFrost every 1.8s
  if (hasAffix(e, 'chilling') && p && p.hp > 0) {
   if (range(e, p) <= 95 + e.r) {
    e.chillTick = (e.chillTick ?? 1.8) - dt;
    if (e.chillTick <= 0) {
     e.chillTick = 1.8;
     if (window.MonsterStatus && statusCtx) {
      window.MonsterStatus.applyPlayerStatus(statusCtx, 'frost', 1);
     }
    }
   } else {
    e.chillTick = Math.min(1.8, (e.chillTick ?? 1.8) + dt * 0.5);
   }
  }

  // Thorns (棘甲): every 8s raise 2.2s spike membrane
  if (hasAffix(e, 'thorns')) {
   if ((e.thornsActive || 0) > 0) {
    e.thornsActive = Math.max(0, e.thornsActive - dt);
   } else if (!(e.stun > 0) && !(e.freeze > 0)) {
    e.thornsCd = (e.thornsCd ?? 5.0) - dt;
    if (e.thornsCd <= 0) {
     e.thornsActive = 2.2;
     e.thornsCd = 8.0;
     if (sound) sound('guard', e.x, 1.25);
     if (label) label(e.x, e.y - e.h - 16, '✦ 棘甲展开', '#c882ff', 10);
    }
   }
  }
 }

 function onAffixAttackComplete(e, ctx) {
  if (!e || !e.alive || !hasAffix(e, 'swift') || (e.swiftCd || 0) > 0) return;
  e.swiftAtkCount = (e.swiftAtkCount || 0) + 1;
  if (e.swiftAtkCount >= 2) {
   e.swiftAtkCount = 0;
   const spot = findSafeLateralSpot(e, 70, ctx);
   if (spot) {
    if (ctx.effect) ctx.effect('bladeRay', e, 0.25, { end: spot, w: 10, col: '#74f2d4' });
    e.x = spot.x; e.y = spot.y; e.swiftCd = 5.5;
    if (ctx.label) ctx.label(e.x, e.y - e.h - 14, '瞬影', '#74f2d4', 10);
   }
  }
 }

 function onAffixDefeat(e, ctx) {
  if (!e || !hasAffix(e, 'scorching')) return;
  if (ctx.effect) {
   ctx.effect('scorchingBomb', { x: e.x, y: e.y }, 1.0, { r: 58, dmg: Math.round((e.dmg || 20) * 1.15), ownerName: e.name, done: false });
  }
  if (ctx.label) ctx.label(e.x, e.y - e.h - 14, '蚀火将爆!', '#ff4d5a', 10);
 }

 // Per-frame defense/posture/regeneration tick for each living enemy.
 function tickEnemyDefense(e, dt, ctx) {
  if (!e || !e.alive || e.trainingPost || e.propUnit) return;
  if ((e.wardBreakVuln || 0) > 0) e.wardBreakVuln = Math.max(0, e.wardBreakVuln - dt);
  if ((e.counterVuln || 0) > 0) e.counterVuln = Math.max(0, e.counterVuln - dt);
  if ((e.healBlock || 0) > 0) e.healBlock = Math.max(0, e.healBlock - dt);
  if ((e.shellOpen || 0) > 0) e.shellOpen = Math.max(0, e.shellOpen - dt);
  if ((e.flinchHyper || 0) > 0) e.flinchHyper = Math.max(0, e.flinchHyper - dt);
  if ((e.flinchReset || 0) > 0) {
   e.flinchReset = Math.max(0, e.flinchReset - dt);
   if (e.flinchReset <= 0) e.flinchCount = 0;
  }

  if ((e.postureImmune || 0) > 0) e.postureImmune = Math.max(0, e.postureImmune - dt);
  if ((e.postureBroken || 0) > 0) {
   e.postureBroken = Math.max(0, e.postureBroken - dt);
   if (e.postureBroken <= 0) {
    e.posture = e.postureMax || 0;
    e.postureImmune = 4.0;
   }
  } else if ((e.postureMax || 0) > 0 && (e.posture ?? e.postureMax) < e.postureMax) {
   if ((e.postureDelay || 0) > 0) e.postureDelay = Math.max(0, e.postureDelay - dt);
   else e.posture = Math.min(e.postureMax, (e.posture || 0) + e.postureMax * 0.12 * dt);
  }

  if ((e.wardMax || 0) > 0 && (e.wardHp || 0) < e.wardMax && e.defArchetype === 'warded') {
   if ((e.wardRegenDelay || 0) > 0) e.wardRegenDelay = Math.max(0, e.wardRegenDelay - dt);
   else if (!e.aggro) e.wardHp = Math.min(e.wardMax, (e.wardHp || 0) + e.wardMax * 0.25 * dt);
  }

  const arch = e.defArchetype || window.MonsterData?.archetypeOf(e);
  if (arch === 'flesh' && e.hp > 0 && e.hp < e.max && !((e.healBlock || 0) > 0)) {
   const ailments = typeof ctx?.ailmentCount === 'function' ? ctx.ailmentCount(e) : 0;
   const inFavorable = !!ctx?.inFavorableTerrain?.(e);
   if (ailments === 0 || inFavorable) {
    const baseRate = e.boss ? 0.015 : 0.02;
    const suppress = ailments > 0 ? 0.35 : 1.0;
    e.fleshRegenAcc = (e.fleshRegenAcc || 0) + e.max * baseRate * suppress * dt;
    if (e.fleshRegenAcc >= 1) {
     const amt = Math.floor(e.fleshRegenAcc);
     e.fleshRegenAcc -= amt;
     e.hp = Math.min(e.max, e.hp + amt);
    }
   }
  }
 }

 window.MonsterDefense = {
  AFFIX_POOL,
  recordEliteCCResist,
  resetEliteCCResist,
  tickEliteCCResist,
  ecologyDropBonus,
  scaledDropChance,
  listAffixes,
  hasAffix,
  setAffixes,
  rollEliteAffixes,
  initEnemyDefense,
  computeBaseResistance,
  archetypeDamageMultiplier,
  extraTargetVulnerability,
  applyWardShield,
  damagePosture,
  weaponPostureDamage,
  applyNormalFlinch,
  findSafeLateralSpot,
  onEnemyDirectHit,
  tickEliteAffixes,
  onAffixAttackComplete,
  onAffixDefeat,
  tickEnemyDefense
 };
})();
