// Monster System 2.0 - Player ailments (pFrost/pBurn/pBlight/pBleed), 4 CC types,
// boss Trauma stacks, independent ailment damage channel, and boss leech soft cap.
(function () {
 'use strict';

 const AILMENT_META = {
  frost: { name: '寒霜', short: '霜', color: '#7beaff', maxStacks: 3, duration: 4.0 },
  burn: { name: '灼烧', short: '灼', color: '#ff773c', maxStacks: 2, duration: 4.0 },
  blight: { name: '腐毒', short: '毒', color: '#7be06b', maxStacks: 3, duration: 4.5 },
  bleed: { name: '流血', short: '血', color: '#ff4d6d', maxStacks: 3, duration: 4.0 },
  trauma: { name: '重创', short: '创', color: '#ff3b5c', maxStacks: 3, duration: 6.0 }
 };

 function ailmentColor(kind) { return AILMENT_META[kind]?.color || '#ff8a7a'; }
 function ailmentLabel(kind) { return AILMENT_META[kind]?.name || '异常'; }

 function healMultiplier(flags) {
  if (!flags) return 1;
  const traumaMul = 1 - Math.min(3, flags.traumaStacks || 0) * 0.25;
  const blightMul = 1 - Math.min(3, flags.pBlightStacks || 0) * 0.15;
  return Math.max(0.2, traumaMul * blightMul);
 }

 function frostSpeedMul(flags) {
  const st = Math.min(3, flags?.pFrostStacks || 0);
  return st > 0 && (flags?.pFrost || 0) > 0 ? Math.max(0.65, 1 - st * 0.10) : 1;
 }

 function frostStaminaMul(flags) {
  const st = Math.min(3, flags?.pFrostStacks || 0);
  return st > 0 && (flags?.pFrost || 0) > 0 ? Math.max(0.5, 1 - st * 0.15) : 1;
 }

 function clearPlayerAilments(flags, grantImmunity = 0) {
  if (!flags) return;
  flags.pFrost = 0; flags.pFrostStacks = 0;
  flags.pBurn = 0; flags.pBurnLv = 0; flags.pBurnTick = 0; flags.burnRollCount = 0;
  flags.pBlight = 0; flags.pBlightStacks = 0; flags.pBlightTick = 0;
  flags.pBleed = 0; flags.pBleedStacks = 0; flags.pBleedTick = 0; flags.bleedMoveDist = 0;
  flags.pRoot = 0;
  delete flags.slow;
  if (grantImmunity > 0) flags.potCleanse = Math.max(flags.potCleanse || 0, grantImmunity);
 }

 // Independent player ailment damage channel: NEVER triggers p.inv, parry, block, or knockback.
 function applyPlayerAilmentDamage(ctx, amount, kind, sourceName) {
  const { p, flags, phase, winDelay, gmMode, gmFlags, runStats, clearPlayerShield, label, onFatal } = ctx;
  if (!p || p.hp <= 0 || phase !== 'play' || winDelay > 0 || (gmMode && gmFlags?.god)) return 0;
  let d = Math.max(1, Math.round(amount));
  if ((flags.shield || 0) > 0) {
   const shieldMul = kind === 'burn' ? 1.5 : 1;
   const shieldDmg = Math.round(d * shieldMul);
   const absorbed = Math.min(shieldDmg, flags.shield);
   flags.shield -= absorbed;
   d = kind === 'burn' ? Math.max(0, d - Math.round(absorbed / 1.5)) : d - absorbed;
   if (flags.shield <= 0 && typeof clearPlayerShield === 'function') clearPlayerShield();
  }
  if (d > 0) {
   p.hp = Math.max(0, p.hp - d);
   if (runStats) runStats.dmgTaken += d;
   if (typeof label === 'function') label(p.x, p.y - 46, '−' + d, ailmentColor(kind), 9);
   if (p.hp <= 0 && typeof onFatal === 'function') onFatal(sourceName || ailmentLabel(kind));
  }
  return d;
 }

 function applyMicroCC(ctx, duration, labelText) {
  const { p, flags, label, sound, effect } = ctx;
  if (!p || !flags) return false;
  if ((flags.pCCImmunity || 0) > 0) {
   if (typeof label === 'function') label(p.x, p.y - 62, '✦ 强控免疫', '#d8f6ff', 10);
   return false;
  }
  const dur = Math.max(0.5, Math.min(0.9, duration || 0.7));
  flags.pMicroCC = Math.max(flags.pMicroCC || 0, dur);
  flags.pCCImmunity = 5.0;
  p.act = null;
  p.guard = false;
  if (typeof effect === 'function') effect('crest', p, 0.4, { r: 32, inner: 0, col: '#9aefff' });
  if (typeof sound === 'function') sound('shatter', p.x, 1.05);
  if (typeof label === 'function') label(p.x, p.y - 60, labelText || '冰封', '#8ef0ff', 11);
  return true;
 }

 function applyRoot(ctx, duration = 1.8) {
  const { p, flags, label } = ctx;
  if (!p || !flags) return false;
  if ((flags.potCleanse || 0) > 0) {
   if (typeof label === 'function') label(p.x, p.y - 58, '净血免疫', '#d4e8ff', 9);
   return false;
  }
  flags.pRoot = Math.max(flags.pRoot || 0, duration);
  flags.slow = Math.max(flags.slow || 0, duration);
  if (typeof label === 'function') label(p.x, p.y - 56, '束缚', '#ffa857', 11);
  return true;
 }

 function applyPlayerStatus(ctx, kind, stacks = 1, power = 0) {
  const { p, flags, maxHp, label, sound, effect, burst } = ctx;
  if (!p || !flags || p.hp <= 0) return false;
  if (kind !== 'trauma' && (flags.potCleanse || 0) > 0) {
   if (typeof label === 'function') label(p.x, p.y - 58, '净血免疫', '#d4e8ff', 9);
   return false;
  }
  const meta = AILMENT_META[kind];
  if (!meta) return false;
  const n = Math.max(1, Math.round(stacks || 1));

  if (kind === 'trauma') {
   flags.traumaStacks = Math.min(3, (flags.traumaStacks || 0) + n);
   flags.traumaTime = meta.duration;
   if (typeof label === 'function') label(p.x, p.y - 66, '重创 ×' + flags.traumaStacks, meta.color, 10);
   return true;
  }

  if (kind === 'frost') {
   flags.pFrost = meta.duration;
   flags.pFrostStacks = Math.min(3, (flags.pFrostStacks || 0) + n);
   if (flags.pFrostStacks >= 3) {
    flags.pFrost = 0;
    flags.pFrostStacks = 0;
    const shatterDmg = Math.max(1, Math.round((maxHp || 100) * 0.12));
    applyPlayerAilmentDamage(ctx, shatterDmg, 'frost', '寒霜碎冰');
    if (p.hp > 0) applyMicroCC(ctx, 0.7, '❄ 碎冰冰封');
    if (typeof burst === 'function') burst(p.x, p.y - 20, '#8ef0ff', 14);
   } else if (typeof label === 'function') {
    label(p.x, p.y - 56, '寒霜 ×' + flags.pFrostStacks, meta.color, 10);
   }
   return true;
  }

  if (kind === 'burn') {
   const prev = flags.pBurn > 0;
   flags.pBurn = meta.duration;
   flags.pBurnLv = Math.min(2, Math.max(flags.pBurnLv || 0, n));
   flags.pBurnDmg = Math.max(flags.pBurnDmg || 0, power || Math.max(3, Math.round((maxHp || 100) * 0.022)));
   if (!prev) { flags.pBurnTick = 0.5; flags.burnRollCount = 0; }
   if (typeof label === 'function') label(p.x, p.y - 56, flags.pBurnLv >= 2 ? '强灼烧' : '灼烧', meta.color, 10);
   return true;
  }

  if (kind === 'blight') {
   const prev = flags.pBlight > 0;
   flags.pBlight = meta.duration;
   flags.pBlightStacks = Math.min(3, (flags.pBlightStacks || 0) + n);
   flags.pBlightDmg = Math.max(flags.pBlightDmg || 0, power || Math.max(2, Math.round((maxHp || 100) * 0.015)));
   if (!prev) flags.pBlightTick = 0.6;
   if (typeof label === 'function') label(p.x, p.y - 56, '腐毒 ×' + flags.pBlightStacks, meta.color, 10);
   return true;
  }

  if (kind === 'bleed') {
   const prev = flags.pBleed > 0;
   flags.pBleed = meta.duration;
   flags.pBleedStacks = Math.min(3, (flags.pBleedStacks || 0) + n);
   flags.pBleedDmg = Math.max(flags.pBleedDmg || 0, power || Math.max(2, Math.round((maxHp || 100) * 0.018)));
   if (!prev) { flags.pBleedTick = 0.5; flags.bleedMoveDist = 0; }
   if (typeof label === 'function') label(p.x, p.y - 56, '流血 ×' + flags.pBleedStacks, meta.color, 10);
   return true;
  }
  return false;
 }

 function extinguishBurn(ctx, reason = '灭火') {
  const { p, flags, label, sound, burst } = ctx;
  if (!flags || !(flags.pBurn > 0)) return false;
  flags.pBurn = 0; flags.pBurnLv = 0; flags.pBurnTick = 0; flags.burnRollCount = 0;
  if (typeof burst === 'function') burst(p.x, p.y - 16, '#dff6ff', 12);
  if (typeof sound === 'function') sound('evade', p.x, 1.25);
  if (typeof label === 'function') label(p.x, p.y - 58, '✦ ' + reason, '#c8f2ff', 10);
  return true;
 }

 function onPlayerRoll(ctx) {
  const { p, flags, label } = ctx;
  if (!flags) return { rootBroken: false, burnExtinguished: false };
  let rootBroken = false, burnExtinguished = false;
  if ((flags.pRoot || 0) > 0) {
   flags.pRoot = 0;
   delete flags.slow;
   rootBroken = true;
   if (typeof label === 'function') label(p.x, p.y - 56, '挣脱束缚', '#ffe39a', 10);
  }
  if ((flags.pBurn || 0) > 0) {
   flags.burnRollCount = (flags.burnRollCount || 0) + 1;
   if (flags.burnRollCount >= 2) {
    burnExtinguished = extinguishBurn(ctx, '翻滚灭火');
   }
  }
  return { rootBroken, burnExtinguished };
 }

 function tickPlayerAilments(ctx, dt) {
  const { p, flags, inShallow, movedDist, maxHp, label } = ctx;
  if (!p || !flags) return;

  if ((flags.pCCImmunity || 0) > 0) flags.pCCImmunity = Math.max(0, flags.pCCImmunity - dt);
  if ((flags.pMicroCC || 0) > 0) flags.pMicroCC = Math.max(0, flags.pMicroCC - dt);
  if ((flags.pGuardCrush || 0) > 0) flags.pGuardCrush = Math.max(0, flags.pGuardCrush - dt);
  if ((flags.pRoot || 0) > 0) {
   flags.pRoot = Math.max(0, flags.pRoot - dt);
   if (flags.pRoot <= 0) delete flags.pRoot;
  }
  if ((flags.traumaTime || 0) > 0) {
   flags.traumaTime = Math.max(0, flags.traumaTime - dt);
   if (flags.traumaTime <= 0) { flags.traumaStacks = 0; flags.traumaTime = 0; }
  }

  // Boss leech 1-second sliding decay window
  if ((flags.bossLeechWin || 0) > 0) {
   flags.bossLeechWin = Math.max(0, flags.bossLeechWin - dt);
   if (flags.bossLeechWin <= 0) { flags.bossLeechUsed = 0; }
  }

  // Frost
  if ((flags.pFrost || 0) > 0) {
   flags.pFrost = Math.max(0, flags.pFrost - dt);
   if (flags.pFrost <= 0) { flags.pFrostStacks = 0; }
  }

  // Burn
  if ((flags.pBurn || 0) > 0) {
   if (inShallow) {
    extinguishBurn(ctx, '浅水灭火');
   } else {
    flags.pBurn = Math.max(0, flags.pBurn - dt);
    flags.pBurnTick = (flags.pBurnTick ?? 0.5) - dt;
    if (flags.pBurnTick <= 1e-8) {
     flags.pBurnTick += 0.5;
     const base = flags.pBurnDmg || Math.max(3, Math.round((maxHp || 100) * 0.022));
     const mult = (flags.pBurnLv || 1) >= 2 ? 1.45 : 1;
     applyPlayerAilmentDamage(ctx, base * mult, 'burn', '灼烧');
    }
    if (flags.pBurn <= 0) { flags.pBurnLv = 0; flags.burnRollCount = 0; }
   }
  }

  // Blight
  if ((flags.pBlight || 0) > 0) {
   flags.pBlight = Math.max(0, flags.pBlight - dt);
   flags.pBlightTick = (flags.pBlightTick ?? 0.6) - dt;
   if (flags.pBlightTick <= 1e-8) {
    flags.pBlightTick += 0.6;
    const st = Math.max(1, flags.pBlightStacks || 1);
    const base = flags.pBlightDmg || Math.max(2, Math.round((maxHp || 100) * 0.015));
    applyPlayerAilmentDamage(ctx, base * (0.7 + st * 0.3), 'blight', '腐毒');
   }
   if (flags.pBlight <= 0) { flags.pBlightStacks = 0; }
  }

  // Bleed (moving > 42px in 0.5s tick window doubles tick damage)
  if ((flags.pBleed || 0) > 0) {
   flags.bleedMoveDist = (flags.bleedMoveDist || 0) + (movedDist || 0);
   flags.pBleed = Math.max(0, flags.pBleed - dt);
   flags.pBleedTick = (flags.pBleedTick ?? 0.5) - dt;
   if (flags.pBleedTick <= 1e-8) {
    flags.pBleedTick += 0.5;
    const st = Math.max(1, flags.pBleedStacks || 1);
    const base = flags.pBleedDmg || Math.max(2, Math.round((maxHp || 100) * 0.018));
    const moving = (flags.bleedMoveDist || 0) > 42;
    const dmg = base * (0.7 + st * 0.3) * (moving ? 2.0 : 1.0);
    flags.bleedMoveDist = 0;
    if (moving && typeof label === 'function') label(p.x, p.y - 62, '流血撕裂 ×2', '#ff4d6d', 9);
    applyPlayerAilmentDamage(ctx, dmg, 'bleed', '流血');
   }
   if (flags.pBleed <= 0) { flags.pBleedStacks = 0; flags.bleedMoveDist = 0; }
  }
 }

 // Boss leech rate soft cap (1-second window) + Trauma/Blight healing penalty.
 function clampBossLeech(flags, rawHeal, targetIsBoss, maxHp, isBloodBuild, logFn) {
  const healMul = healMultiplier(flags);
  const eff = rawHeal * healMul;
  if (!targetIsBoss) return eff;
  const capRate = isBloodBuild ? 0.24 : 0.15;
  const cap = (maxHp || 100) * capRate * healMul;
  if (!((flags.bossLeechWin || 0) > 0)) {
   flags.bossLeechWin = 1.0;
   flags.bossLeechUsed = 0;
  }
  const used = flags.bossLeechUsed || 0;
  const room = Math.max(0, cap - used);
  const granted = eff <= room ? eff : room + (eff - room) * 0.15;
  flags.bossLeechUsed = used + granted;
  if (typeof logFn === 'function') {
   logFn({ raw: rawHeal, eff, cap, granted, clamped: eff > room, trauma: flags.traumaStacks || 0 });
  }
  return granted;
 }

 function activeBadges(flags) {
  if (!flags) return [];
  const out = [];
  if ((flags.traumaStacks || 0) > 0 && (flags.traumaTime || 0) > 0)
   out.push({ k: 'trauma', label: '创', stacks: flags.traumaStacks, left: flags.traumaTime, max: 6.0, color: '#ff3b5c' });
  if ((flags.pFrostStacks || 0) > 0 && (flags.pFrost || 0) > 0)
   out.push({ k: 'frost', label: '霜', stacks: flags.pFrostStacks, left: flags.pFrost, max: 4.0, color: '#7beaff' });
  if ((flags.pBurn || 0) > 0)
   out.push({ k: 'burn', label: '灼', stacks: flags.pBurnLv || 1, left: flags.pBurn, max: 4.0, color: '#ff773c' });
  if ((flags.pBlightStacks || 0) > 0 && (flags.pBlight || 0) > 0)
   out.push({ k: 'blight', label: '毒', stacks: flags.pBlightStacks, left: flags.pBlight, max: 4.5, color: '#7be06b' });
  if ((flags.pBleedStacks || 0) > 0 && (flags.pBleed || 0) > 0)
   out.push({ k: 'bleed', label: '血', stacks: flags.pBleedStacks, left: flags.pBleed, max: 4.0, color: '#ff4d6d' });
  if ((flags.pRoot || 0) > 0)
   out.push({ k: 'root', label: '缚', stacks: 1, left: flags.pRoot, max: 2.2, color: '#ffa857' });
  if ((flags.pCCImmunity || 0) > 0)
   out.push({ k: 'ccImm', label: '免', stacks: 0, left: flags.pCCImmunity, max: 5.0, color: '#e6f7ff' });
  if ((flags.potCleanse || 0) > 0)
   out.push({ k: 'cleanse', label: '净', stacks: 0, left: flags.potCleanse, max: 4.0, color: '#b7f5ff' });
  return out;
 }

 window.MonsterStatus = {
  AILMENT_META,
  ailmentColor,
  ailmentLabel,
  healMultiplier,
  frostSpeedMul,
  frostStaminaMul,
  clearPlayerAilments,
  applyPlayerAilmentDamage,
  applyMicroCC,
  applyRoot,
  applyPlayerStatus,
  extinguishBurn,
  onPlayerRoll,
  tickPlayerAilments,
  clampBossLeech,
  activeBadges
 };
})();
