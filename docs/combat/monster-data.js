// Monster System 2.0 - Unified runtime data index (pure data, no DOM/Canvas).
(function () {
 'use strict';
 const byCode = Object.create(null);
 const affixByCode = Object.create(null);
 let defs = [];
 let affixes = [];
 let synced = false;

 const LEGACY_CODES = new Set([
  'mimic', 'bone', 'cult', 'hound', 'knight', 'bat', 'slime', 'eye', 'archer',
  'warden', 'wraith', 'oracle', 'matron', 'colossus', 'alpha', 'lord'
 ]);

 function readTables() {
  const data = window.__SDC_DATA__?.world;
  const dbDefs = (typeof DB !== 'undefined' && DB.ready) ? DB.all('enemy_def') : data?.enemy_def;
  const dbAffixes = (typeof DB !== 'undefined' && DB.ready) ? DB.all('enemy_affix') : data?.enemy_affix;
  const dbTiers = (typeof DB !== 'undefined' && DB.ready) ? DB.all('world_tier') : data?.world_tier;
  return {
   defs: Array.isArray(dbDefs) ? dbDefs : [],
   affixes: Array.isArray(dbAffixes) ? dbAffixes : [],
   tiers: Array.isArray(dbTiers) ? dbTiers : []
  };
 }

 function sync(ctx) {
  const { defs: rawDefs, affixes: rawAffixes, tiers: rawTiers } = readTables();
  if (!rawDefs.length) return false;
  defs = rawDefs.slice().sort((a, b) => a.id - b.id);
  affixes = rawAffixes.slice().sort((a, b) => a.id - b.id);
  for (const k of Object.keys(byCode)) delete byCode[k];
  for (const k of Object.keys(affixByCode)) delete affixByCode[k];

  const { F, frontier, expedition, foeRoles, foeTips, eliteAffixes, worldTiers } = ctx || {};

  for (const row of defs) {
   byCode[row.code] = row;
   const statRow = [row.name, row.hp, row.dmg, row.speed, row.reach, row.wind, row.cd, row.radius, row.height];
   if (F) F[row.code] = statRow;
   if (row.rank !== 4) {
    if (foeRoles) foeRoles[row.code] = row.role;
    if (foeTips && row.code !== 'mimic' && row.tip) foeTips[row.code] = row.tip;
   }
   const t = row.techJson;
   if (t && expedition?.techniques) {
    const col = t.col || (row.zones?.length ? expedition.zones[row.zones[0]]?.[3] : '#ffcf6e') || '#ffcf6e';
    expedition.techniques[row.code] = [t.k, t.title, col, t.wind, t.steps, t.reach];
   }
   if (frontier && row.rank !== 4 && !LEGACY_CODES.has(row.code)) {
    frontier[row.code] = [
     Array.isArray(row.zones) ? row.zones.slice() : [],
     row.minMode || 0,
     row.rank,
     statRow,
     t?.title || row.name,
     t?.wind || row.wind,
     t?.steps || 1,
     t?.reach || row.reach
    ];
   }
  }

  for (const af of affixes) {
   affixByCode[af.code] = af;
   if (eliteAffixes) {
    const p = af.paramsJson || {};
    eliteAffixes[af.code] = {
     code: af.code,
     name: af.name,
     color: af.color,
     minMode: af.minMode ?? 1,
     speed: p.speed ?? 1,
     cd: p.cd ?? 1,
     params: p,
     desc: af.desc || ''
    };
   }
  }

  if (worldTiers && rawTiers.length) {
   for (const wt of rawTiers) {
    if (worldTiers[wt.tierIdx]) {
     Object.assign(worldTiers[wt.tierIdx], {
      eliteBossExtraHp: wt.eliteBossExtraHp ?? 1,
      baseResAdd: wt.baseResAdd ?? 0
     });
    }
   }
  }
  synced = true;
  return true;
 }

 function defOf(code) { return byCode[code] || null; }
 function affixOf(code) { return affixByCode[code] || null; }
 function allDefs() { return defs; }
 function allAffixes() { return affixes; }
 function isSynced() { return synced; }
 function archetypeOf(e) {
  const code = typeof e === 'string' ? e : e?.type;
  return byCode[code]?.defArchetype || 'agile';
 }
 function normalProtoOf(e) {
  const code = typeof e === 'string' ? e : e?.type;
  return byCode[code]?.normalProto || 'legacy';
 }
 function postureMaxOf(e) {
  if (!e || e.type === 'mimic' || e.summon || e.propUnit) return 0;
  const d = byCode[e.type];
  if (d && d.postureMax > 0) return d.postureMax;
  if (e.boss) return 180;
  if (e.elite) return 100;
  return 0;
 }
 function wardMaxOf(e) {
  if (!e || e.summon || e.propUnit) return 0;
  const d = byCode[e.type];
  const rate = d?.wardRate || 0;
  const baseWard = rate > 0 ? Math.round((e.max || 0) * rate) : 0;
  const hasFortified = e.affix === 'fortified' || (Array.isArray(e.affixes) && e.affixes.includes('fortified'));
  const fortRate = hasFortified ? (affixByCode.fortified?.paramsJson?.shieldRate ?? 0.25) : 0;
  const fortWard = fortRate > 0 ? Math.round((e.max || 0) * fortRate) : 0;
  return Math.max(baseWard, fortWard);
 }
 function techOf(code) { return byCode[code]?.techJson || null; }
 function signalOf(code) { return byCode[code]?.techJson?.signal || 'gold'; }

 window.MonsterData = {
  sync,
  defOf,
  affixOf,
  allDefs,
  allAffixes,
  isSynced,
  archetypeOf,
  normalProtoOf,
  postureMaxOf,
  wardMaxOf,
  techOf,
  signalOf,
  LEGACY_CODES
 };
})();
