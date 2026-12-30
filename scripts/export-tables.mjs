import ExcelJS from 'exceljs';
import { existsSync, mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import {validateEconomyTables} from './validate-economy-tables.mjs';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const TABLES_DIR = resolve(ROOT, 'design/tables');
const DATA_DIR = resolve(ROOT, 'docs/data');

const VALID_TYPE_RE = /^(int|float|string|bool|enum(?:<[A-Za-z0-9_]+>)?|int\[\]|float\[\]|string\[\]|pair\[\]|ref<[a-z][a-z0-9_]*>(?:\[\])?|json)\*?$/;
const CAMEL_RE = /^[a-z][A-Za-z0-9_]*$/;
// 0 is a real grade, material band, slot and province. Preserve intentional
// blanks in the new tables without changing the defaults of any old sheets.
const nullableInts = new Set(['item_base.grade','item_base.band','item_base.slot','relic_rule.zone']);

function cellText(cell) {
  if (!cell || cell.value === null || cell.value === undefined) return '';
  const v = cell.value;
  if (typeof v === 'object') {
    if (Array.isArray(v.richText)) return v.richText.map(t => t.text || '').join('');
    if ('result' in v && v.result !== undefined && v.result !== null) return String(v.result);
    if ('text' in v && v.text !== undefined) return String(v.text);
    return '';
  }
  return String(v);
}

function noteText(cell) {
  if (!cell || !cell.note) return '';
  if (typeof cell.note === 'string') return cell.note.trim();
  if (Array.isArray(cell.note.texts)) return cell.note.texts.map(t => t.text || '').join('').trim();
  return '';
}

function parseEnumAllowed(comment) {
  const allowed = new Set();
  const lines = String(comment || '').split(/\r?\n/);
  for (const line of lines) {
    const m = line.match(/^\s*(-?\d+)\s*[=＝:：]/);
    if (m) allowed.add(Number(m[1]));
  }
  return allowed;
}

function parseCellValue(raw, typeSpec, enumAllowed, ctx) {
  const required = typeSpec.endsWith('*');
  const base = required ? typeSpec.slice(0, -1) : typeSpec;
  const trimmed = raw.trim();

  if (trimmed === '') {
    if (required) throw new Error(`${ctx} 必填字段为空 (类型 ${typeSpec})`);
    if (base === 'int' || base === 'float' || base.startsWith('enum') || (base.startsWith('ref<') && !base.endsWith('[]'))) return 0;
    if (base === 'bool') return false;
    if (base === 'string') return '';
    if (base.endsWith('[]')) return [];
    if (base === 'json') return null;
  }

  if (base === 'int' || (base.startsWith('ref<') && !base.endsWith('[]'))) {
    if (!/^-?\d+$/.test(trimmed)) throw new Error(`${ctx} 期望整数，实际为 "${trimmed}"`);
    return Number(trimmed);
  }
  if (base === 'float') {
    const n = Number(trimmed);
    if (!Number.isFinite(n)) throw new Error(`${ctx} 期望浮点数，实际为 "${trimmed}"`);
    return n;
  }
  if (base === 'string') {
    return raw.replace(/\\n/g, '\n');
  }
  if (base === 'bool') {
    const lo = trimmed.toLowerCase();
    if (lo === '1' || lo === 'true' || lo === 'yes') return true;
    if (lo === '0' || lo === 'false' || lo === 'no') return false;
    throw new Error(`${ctx} 期望布尔值(1/0/true/false)，实际为 "${trimmed}"`);
  }
  if (base.startsWith('enum')) {
    if (!/^-?\d+$/.test(trimmed)) throw new Error(`${ctx} 期望枚举整数码，实际为 "${trimmed}"`);
    const n = Number(trimmed);
    if (enumAllowed && enumAllowed.size > 0 && !enumAllowed.has(n)) {
      throw new Error(`${ctx} 非法枚举值 ${n}，允许值: [${[...enumAllowed].join(', ')}]`);
    }
    return n;
  }
  if (base === 'int[]' || (base.startsWith('ref<') && base.endsWith('[]'))) {
    return trimmed.split(',').map(s => s.trim()).filter(Boolean).map(tok => {
      if (!/^-?\d+$/.test(tok)) throw new Error(`${ctx} 数组元素 "${tok}" 不是整数`);
      return Number(tok);
    });
  }
  if (base === 'float[]') {
    return trimmed.split(',').map(s => s.trim()).filter(Boolean).map(tok => {
      const n = Number(tok);
      if (!Number.isFinite(n)) throw new Error(`${ctx} 数组元素 "${tok}" 不是浮点数`);
      return n;
    });
  }
  if (base === 'string[]') {
    return raw.split('|').map(s => s.replace(/\\n/g, '\n').trim()).filter(Boolean);
  }
  if (base === 'pair[]') {
    return trimmed.split('|').map(s => s.trim()).filter(Boolean).map(tok => {
      const parts = tok.split(':').map(x => x.trim());
      if (parts.length !== 2 || !/^-?\d+$/.test(parts[0]) || !Number.isFinite(Number(parts[1]))) {
        throw new Error(`${ctx} pair[] 格式非法 "${tok}"，期望 id:count`);
      }
      return { id: Number(parts[0]), count: Number(parts[1]) };
    });
  }
  if (base === 'json') {
    try { return JSON.parse(trimmed); } catch (e) {
      throw new Error(`${ctx} JSON 解析失败: ${e.message}`);
    }
  }
  throw new Error(`${ctx} 未知类型 ${typeSpec}`);
}

export async function exportAllTables({tablesDir=TABLES_DIR,dataDir=DATA_DIR}={}) {
  if (!existsSync(tablesDir)) throw Error('缺少配表源目录 '+tablesDir);

  const files = readdirSync(tablesDir)
    .filter(f => f.endsWith('.xlsx') && !f.startsWith('~$') && !f.startsWith('_'))
    .sort();

  const errors = [];
  const sourceRows = new Map();
  const allSheets = new Map();       // sheetName -> { file, rows, idSet, cols }
  const workbookOutputs = new Map(); // wbName -> { sheetName: rows }
  const fkChecks = [];               // { targetTable, value, ctx }

  for (const file of files) {
    const wbName = basename(file, '.xlsx');
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.readFile(resolve(tablesDir, file));
    const wbData = {};

    for (const ws of wb.worksheets) {
      const sheetName = ws.name.trim();
      if (sheetName.startsWith('#') || sheetName.startsWith('_')) continue;
      if (!/^[a-z][a-z0-9_]*$/.test(sheetName)) {
        errors.push(`[${file} / ${sheetName}] 导出子表名必须为 snake_case 英文名（忽略辅助表请以 # 或 _ 开头）`);
        continue;
      }
      if (allSheets.has(sheetName)) {
        errors.push(`[${file} / ${sheetName}] 与 ${allSheets.get(sheetName).file} 中子表重名`);
        continue;
      }

      const r1 = ws.getRow(1);
      const r2 = ws.getRow(2);
      const r3 = ws.getRow(3);
      const colCount = Math.max(r1.cellCount, r2.cellCount, r3.cellCount);

      const cols = [];
      const seenEn = new Set();

      for (let c = 1; c <= colCount; c++) {
        const zh = cellText(r1.getCell(c)).trim();
        const en = cellText(r2.getCell(c)).trim();
        const type = cellText(r3.getCell(c)).trim();
        if (!zh && !en && !type) continue;
        if (en.startsWith('#')) continue;

        const ctx = `[${file} / ${sheetName} / Row 1-3 / Col ${c}(${en || zh})]`;
        if (!zh) errors.push(`${ctx} 第 1 行中文表头为空`);
        if (!en || !CAMEL_RE.test(en)) errors.push(`${ctx} 第 2 行英文表头 "${en}" 非法（需 camelCase）`);
        if (seenEn.has(en)) errors.push(`${ctx} 英文表头 "${en}" 重复`);
        seenEn.add(en);

        const note = noteText(r1.getCell(c));
        if (!note) errors.push(`${ctx} 第 1 行中文表头 "${zh}" 缺失批注(Comment)`);

        if (!type || !VALID_TYPE_RE.test(type)) {
          errors.push(`${ctx} 第 3 行数据类型 "${type}" 不在标准类型词典中`);
        }

        const baseType = type.replace(/\*$/, '');
        const enumAllowed = baseType.startsWith('enum') ? parseEnumAllowed(note) : null;
        if (baseType.startsWith('enum') && (!enumAllowed || enumAllowed.size === 0)) {
          errors.push(`${ctx} 枚举列批注未列出 "整数 = 含义" 清单`);
        }

        const refMatch = baseType.match(/^ref<([a-z][a-z0-9_]*)>(\[\])?$/);
        cols.push({
          c, zh, en, type, baseType, enumAllowed,
          refTarget: refMatch ? refMatch[1] : null,
          refArray: Boolean(refMatch && refMatch[2])
        });
      }

      if (!cols.length) {
        errors.push(`[${file} / ${sheetName}] 未找到有效导出列`);
        continue;
      }
      if (cols[0].en !== 'id' || cols[0].type !== 'int*') {
        errors.push(`[${file} / ${sheetName}] 第 1 列主键必须为 id (int*)，当前为 ${cols[0].en} (${cols[0].type})`);
      }

      const rows = [];
      const idSet = new Set();
      const codeSet = new Set();

      for (let r = 4; r <= ws.rowCount; r++) {
        const row = ws.getRow(r);
        // Skip fully blank rows
        const hasAny = cols.some(col => cellText(row.getCell(col.c)).trim() !== '');
        if (!hasAny) continue;

        const obj = {};
        for (const col of cols) {
          const raw = cellText(row.getCell(col.c));
          const ctx = `[${file} / ${sheetName} / Row ${r} / ${col.en}]`;
          try {
            const val = col.type === 'int' && !raw.trim() && nullableInts.has(sheetName+'.'+col.en)
              ? null : parseCellValue(raw, col.type, col.enumAllowed, ctx);
            obj[col.en] = val;
            if (col.refTarget) {
              if (col.refArray) {
                for (const idVal of val) {
                  if (idVal !== 0) fkChecks.push({ targetTable: col.refTarget, value: idVal, ctx });
                }
              } else if (val !== 0) {
                fkChecks.push({ targetTable: col.refTarget, value: val, ctx });
              }
            }
          } catch (e) {
            errors.push(e.message);
          }
        }

        if (typeof obj.id === 'number') {
          if (obj.id <= 0) errors.push(`[${file} / ${sheetName} / Row ${r} / id] 主键必须为正整数，当前为 ${obj.id}`);
          if (idSet.has(obj.id)) errors.push(`[${file} / ${sheetName} / Row ${r} / id] 主键重复: ${obj.id}`);
          idSet.add(obj.id);
        }
        if (typeof obj.code === 'string' && obj.code) {
          if (codeSet.has(obj.code)) errors.push(`[${file} / ${sheetName} / Row ${r} / code] 句柄重复: "${obj.code}"`);
          codeSet.add(obj.code);
        }
        rows.push(obj);
        sourceRows.set(obj,r);
      }

      allSheets.set(sheetName, { file, rows, idSet, cols });
      wbData[sheetName] = rows;
    }

    if (Object.keys(wbData).length > 0) {
      workbookOutputs.set(wbName, wbData);
    }
  }

  // Cross-table foreign key validation
  for (const fk of fkChecks) {
    const target = allSheets.get(fk.targetTable);
    if (!target) {
      errors.push(`${fk.ctx} 外键引用目标表 "${fk.targetTable}" 不存在`);
    } else if (!target.idSet.has(fk.value)) {
      errors.push(`${fk.ctx} 外键 ${fk.targetTable}.id = ${fk.value} 不存在`);
    }
  }

  if (allSheets.has('enemy_def')) {
    const validArch = new Set(['agile', 'armored', 'warded', 'ethereal', 'flesh']);
    const validProto = new Set(['melee_slash', 'melee_thrust', 'melee_heavy', 'melee_pounce', 'ranged_shot', 'support_post', 'boss_custom', 'legacy']);
    const validRoles = new Set(['强攻', '火力', '突袭', '防御', '控场', '辅助', '寻宝', '造物']);
    const rows = allSheets.get('enemy_def').rows;
    let rosterCount = 0;
    for (const r of rows) {
      const ctx = `[enemy_def / ${r.id} / ${r.code}]`;
      if (!validArch.has(r.defArchetype)) errors.push(`${ctx} 非法防御原型 "${r.defArchetype}"`);
      if (!validProto.has(r.normalProto)) errors.push(`${ctx} 非法普攻原型 "${r.normalProto}"`);
      if (!validRoles.has(r.role)) errors.push(`${ctx} 非法战术定位 "${r.role}"`);
      if (!(r.hp > 0) || !(r.wind > 0) || !(r.cd > 0) || !(r.radius > 0) || !(r.height > 0)) {
        errors.push(`${ctx} 基础五维 hp/wind/cd/radius/height 须 > 0`);
      }
      if (r.code !== 'mimic' && !(r.dmg > 0)) errors.push(`${ctx} 非宝箱怪 dmg 须 > 0`);
      if (r.baseRes < 0 || r.baseRes > 0.35) errors.push(`${ctx} baseRes 须在 0~0.35`);
      if (r.wardRate < 0 || r.wardRate > 0.45) errors.push(`${ctx} wardRate 须在 0~0.45`);
      if (r.rank !== 4) {
        rosterCount++;
        if (!r.tip || !r.tip.trim()) errors.push(`${ctx} 非造物图鉴对策 tip 必填`);
      }
      if (Array.isArray(r.zones) && r.zones.some(z => z < 0 || z > 8)) {
        errors.push(`${ctx} zones 元素须在 0~8`);
      }
    }
    if (rosterCount !== 41) errors.push(`[enemy_def] 非造物图鉴目标须恰好 41 种，当前为 ${rosterCount}`);
  }

  if (allSheets.has('enemy_affix')) {
    const expectedCodes = ['fortified', 'frenzied', 'swift', 'commanding', 'scorching', 'chilling', 'thorns'];
    const rows = allSheets.get('enemy_affix').rows;
    const seen = new Set(rows.map(r => r.code));
    for (const c of expectedCodes) {
      if (!seen.has(c)) errors.push(`[enemy_affix] 缺少必需精英词缀 "${c}"`);
    }
  }

  if (allSheets.has('expedition_rules')) {
    const erows = allSheets.get('expedition_rules').rows;
    const bySecCode = new Map(erows.map(r => [r.section + '.' + r.code, r.settings]));
    const theaters = bySecCode.get('map.theaters');
    const sizes = bySecCode.get('map.sizes');
    if (Array.isArray(theaters)) {
      const validForms = new Set(['river', 'lake', 'canyon', 'wild', 'dungeon']);
      const coveredZones = new Set();
      const coveredBosses = new Set();
      const bossZones = new Set([0, 2, 6, 7]);
      const tIds = new Set();
      for (const th of theaters) {
        const ctx = `[expedition_rules / map.theaters / ${th?.id}]`;
        if (!th || typeof th.id !== 'string' || !th.name || tIds.has(th.id)) {
          errors.push(`${ctx} 战区 id 缺失或重复`); continue;
        }
        tIds.add(th.id);
        if (!sizes || !Object.hasOwn(sizes, th.size)) errors.push(`${ctx} size "${th.size}" 不在 map.sizes`);
        if (!Array.isArray(th.bounds) || th.bounds.length !== 2 ||
            !Number.isInteger(th.bounds[0]) || th.bounds[0] < 2640 || th.bounds[0] > 3840 ||
            !Number.isInteger(th.bounds[1]) || th.bounds[1] < 1398 || th.bounds[1] > 1920) {
          errors.push(`${ctx} bounds 须在 [2640..3840, 1398..1920]`);
        }
        if (!Array.isArray(th.stages) || th.stages.length !== 3 ||
            !(th.stages[0] > 0 && th.stages[1] > th.stages[0] && th.stages[2] > th.stages[1])) {
          errors.push(`${ctx} stages 须为 3 段严格递增正数`);
        }
        if (!th.formWeights || typeof th.formWeights !== 'object' || !Object.keys(th.formWeights).length ||
            Object.entries(th.formWeights).some(([k, v]) => !validForms.has(k) || !(v > 0))) {
          errors.push(`${ctx} formWeights 包含非法地貌或非正权重`);
        }
        for (const z of [...(th.coreZones || []), ...(th.poolZones || [])]) {
          if (!Number.isInteger(z) || z < 0 || z > 8) errors.push(`${ctx} 非法地区索引 ${z}`);
          else {
            coveredZones.add(z);
            if (bossZones.has(z)) coveredBosses.add(z);
          }
        }
      }
      if (theaters.length !== 5) errors.push(`[expedition_rules / map.theaters] 须定义 5 张战区地图，当前 ${theaters.length}`);
      if (coveredZones.size !== 9) errors.push(`[expedition_rules / map.theaters] 战区并集须覆盖全部 9 境，当前仅 ${coveredZones.size}`);
      if (coveredBosses.size !== 4) errors.push(`[expedition_rules / map.theaters] 战区并集须覆盖全部 4 位区域首领，当前仅 ${coveredBosses.size}`);
    }
    const dg = bySecCode.get('map.dungeon');
    if (dg) {
      if (!Array.isArray(dg.rooms) || dg.rooms[0] < 6 || dg.rooms[1] > 10 || dg.mainCorridor < 80 || dg.sideCorridor < 70 || dg.bossClearRadius < 150) {
        errors.push('[expedition_rules / map.dungeon] 地宫房数/廊宽/首领区安全半径低于红线');
      }
    }
    const bs = bySecCode.get('map.biomeScenery');
    if (bs) {
      if (!Array.isArray(bs.decals) || bs.decals.length !== 9 || !Array.isArray(bs.particles) || bs.particles.length !== 9) {
        errors.push('[expedition_rules / map.biomeScenery] decals 与 particles 须恰好 9 境');
      }
    }
    const ti = bySecCode.get('map.terrainInteract');
    if (ti) {
      if (!(ti.tallGrass?.alertMul >= 0.2 && ti.tallGrass?.alertMul <= 0.8) ||
          !(ti.explosiveProp?.playerDmgCapPct > 0 && ti.explosiveProp?.playerDmgCapPct <= 0.08)) {
        errors.push('[expedition_rules / map.terrainInteract] 高草减警或火盆防误伤参数越界');
      }
    }
    const cs = bySecCode.get('search.containerStyles');
    const sNames = bySecCode.get('search.names');
    if (cs && sNames) {
      for (const k of [...Object.keys(sNames), 'vault']) {
        if (!cs[k] || !cs[k].shape) errors.push(`[expedition_rules / search.containerStyles] 缺少容器样式 "${k}"`);
      }
    }
  }

  if (allSheets.has('enemy_spawn')) {
    const defMap = allSheets.has('enemy_def')
      ? new Map(allSheets.get('enemy_def').rows.map(r => [r.code, r]))
      : null;
    const frontRoles = new Set(['防御', '强攻', '突袭']);
    const flagMelee = new Set(['bone', 'ashSpear', 'knight', 'hound', 'miner', 'duelist', 'stag', 'shell', 'stalker', 'emberLizard']);
    const zones = new Set();
    for (const { id, zone, chances, packsJson } of allSheets.get('enemy_spawn').rows) {
      const ctx = `[enemy_spawn / ${id} / zone ${zone}]`;
      if (!Number.isInteger(zone) || zone < 0 || zone > 8 || zones.has(zone)) errors.push(ctx + ' 区域索引须为不重复的 0~8');
      zones.add(zone);
      if (chances?.length !== 3 || chances.some((p, i) => p < 0 || p > 1 || i > 0 && p < chances[i - 1])) {
        errors.push(ctx + ' 普通、困难、地狱的编队率应在 0~1 内且不递减');
      }
      if (!Array.isArray(packsJson) || !packsJson.length || !packsJson.every(pack =>
        Array.isArray(pack) && pack.length >= 2 && pack.length <= 3 &&
        new Set(pack).size === pack.length && pack.every(k => typeof k === 'string' && k.trim())
      )) {
        errors.push(ctx + ' 队形应为二维数组，每组 2~3 个不同的敌人键');
        continue;
      }
      if (defMap) {
        for (const pack of packsJson) {
          let supportCount = 0, eliteCount = 0;
          for (const k of pack) {
            const d = defMap.get(k);
            if (!d) { errors.push(`${ctx} 引用未定义敌人 "${k}"`); continue; }
            if (d.rank === 2 || d.rank === 3 || d.rank === 4) errors.push(`${ctx} 队形禁止出现首领/宝箱怪/造物 "${k}"`);
            if (!Array.isArray(d.zones) || !d.zones.includes(zone)) errors.push(`${ctx} 敌人 "${k}" 不归属区域 ${zone}`);
            if (d.escortOnly || k === 'stitch') supportCount++;
            if (d.rank === 1) eliteCount++;
          }
          if (supportCount > 1) errors.push(`${ctx} 队形辅助重叠: ${JSON.stringify(pack)}`);
          if (eliteCount > 1) errors.push(`${ctx} 队形精英超额: ${JSON.stringify(pack)}`);
          const first = defMap.get(pack[0]);
          const allRangedException = zone === 4 && pack.every(k => defMap.get(k)?.role === '火力');
          if (first && !frontRoles.has(first.role) && !allRangedException) {
            errors.push(`${ctx} 首槽位 "${pack[0]}"(${first.role}) 不得为纯辅助或脆皮后排: ${JSON.stringify(pack)}`);
          }
        }
        // Exhaustive rollSquad simulation across all 3 difficulties x 2-unit & 3-unit squads
        for (const md of [0, 1, 2]) {
          for (const [count, elites] of [[2, 0], [3, 0], [3, 1]]) {
            let validPlans = 0;
            for (const pack of packsJson) {
              let common = count - elites, rare = elites, hasAid = false;
              const keys = [];
              for (const k of pack) {
                const d = defMap.get(k);
                if (!d || d.minMode > md || d.rank >= 2) continue;
                if (d.rank === 1) {
                  if (!rare) continue;
                  rare--;
                } else {
                  const aid = d.escortOnly || k === 'stitch';
                  if (!common || (aid && hasAid)) continue;
                  common--;
                  hasAid = hasAid || aid;
                }
                keys.push(k);
              }
              if (keys.length < 2) continue;
              if (keys.includes('standardBearer') && !keys.some(k => flagMelee.has(k))) continue;
              validPlans++;
            }
            if (validPlans < 2) {
              errors.push(`${ctx} 难度 ${md} (${count}人/${elites}精英) 合法编队仅 ${validPlans} 套，须至少 2 套`);
            }
          }
        }
      }
    }
    if (zones.size !== 9) errors.push('[enemy_spawn] 九境均须定义遭遇配置');
  }

  // DAG cycle validation on npc_unlock (if present)
  if (allSheets.has('npc_unlock')) {
    const unlockRows = allSheets.get('npc_unlock').rows;
    const adj = new Map();
    for (const row of unlockRows) {
      const nodeId = row.npcId || row.id;
      const deps = Array.isArray(row.prereqNpcIds) ? row.prereqNpcIds : [];
      adj.set(nodeId, deps.filter(d => d > 0));
    }
    const state = new Map(); // 0=unvisited, 1=visiting, 2=done
    const dfs = (u, path) => {
      state.set(u, 1);
      for (const v of (adj.get(u) || [])) {
        if (state.get(v) === 1) {
          errors.push(`[npc_unlock DAG] 检测到循环依赖: ${[...path, v].join(' -> ')}`);
          return;
        }
        if (!state.get(v) && adj.has(v)) dfs(v, [...path, v]);
      }
      state.set(u, 2);
    };
    for (const node of adj.keys()) {
      if (!state.get(node)) dfs(node, [node]);
    }
  }

  if (!errors.length) errors.push(...validateEconomyTables(Object.fromEntries(workbookOutputs),sourceRows));
  if (errors.length) throw Error(`导表校验失败，共 ${errors.length} 处错误\n  - `+errors.join('\n  - '));

  mkdirSync(dataDir, { recursive: true });
  const output = new Map();
  const exportedNames = [];
  const bundleObj = {};
  let totalRows = 0;

  for (const [wbName, wbData] of workbookOutputs.entries()) {
    output.set(wbName+'.json',JSON.stringify(wbData));
    exportedNames.push(wbName);
    bundleObj[wbName] = wbData;
    for (const arr of Object.values(wbData)) totalRows += arr.length;
  }

  output.set('manifest.json', JSON.stringify({ tables: exportedNames }));
  output.set('bundle.js', `window.__SDC_DATA__=${JSON.stringify(bundleObj)};\n`);
  // Complete all validation and serialization before touching the last valid export.
  const changed = [];
  try {
    for (const [name,text] of output) {
      const path=resolve(dataDir,name), before=existsSync(path)?readFileSync(path):null;
      if (before?.equals(Buffer.from(text))) continue;
      changed.push({path,before});
      writeFileSync(path,text,'utf8');
    }
  } catch (error) {
    for (const {path,before} of changed.reverse()) {
      if (before) writeFileSync(path,before);
      else if (existsSync(path)) unlinkSync(path);
    }
    throw error;
  }

  console.log(`✅ 导表校验通过：${exportedNames.length} 个工作簿（${allSheets.size} 张子表，共 ${totalRows} 行）-> docs/data/`);
  return { workbooks: exportedNames, totalRows };
}

const isMain = process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (isMain) {
  try { await exportAllTables(); }
  catch (error) { console.error(error.message); process.exitCode=1; }
}
