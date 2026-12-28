import ExcelJS from 'exceljs';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const FONT_NAME = 'Microsoft YaHei';
const THIN_BORDER = {
  top: { style: 'thin', color: { argb: 'FFD9D9D9' } },
  left: { style: 'thin', color: { argb: 'FFD9D9D9' } },
  bottom: { style: 'thin', color: { argb: 'FFD9D9D9' } },
  right: { style: 'thin', color: { argb: 'FFD9D9D9' } }
};

function isNumericOrCenterType(typeStr) {
  const base = String(typeStr || '').replace(/\*$/, '').trim();
  return /^(int|float|bool|enum(<[^>]+>)?|ref<[^>]+>)$/.test(base);
}

function estimateWidth(col, rows) {
  let maxLen = Math.max(String(col.zh || '').length * 2, String(col.en || '').length, String(col.type || '').length);
  for (const r of rows) {
    const v = r[col.en];
    if (v === undefined || v === null) continue;
    const s = String(v);
    const lineMax = Math.max(...s.split('\n').map(l => {
      let w = 0;
      for (const ch of l) w += ch.charCodeAt(0) > 127 ? 2 : 1;
      return w;
    }));
    if (lineMax > maxLen) maxLen = lineMax;
  }
  return Math.max(10, Math.min(44, maxLen + 4));
}

/**
 * Create a standardized Excel workbook strictly following SDC Table Spec (Doc 03).
 * @param {string} outPath - Absolute path to target .xlsx file
 * @param {Array<{name: string, columns: Array<{zh:string, en:string, type:string, note?:string, width?:number}>, rows: Array<Record<string, any>>}>} sheets
 */
export async function writeStyledWorkbook(outPath, sheets) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'EmberWatch Table Pipeline';
  wb.created = new Date();
  appendStyledSheets(wb, sheets);
  mkdirSync(dirname(outPath), { recursive: true });
  await wb.xlsx.writeFile(outPath);
  return outPath;
}

// Existing workbooks can gain a sheet without rebuilding their earlier tabs.
export function appendStyledSheets(wb, sheets) {
  for (const spec of sheets) {
    const ws = wb.addWorksheet(spec.name, {
      views: [{ state: 'frozen', xSplit: 1, ySplit: 3 }]
    });

    const cols = spec.columns;
    const rows = spec.rows || [];

    // Row 1: Chinese headers + mandatory comments
    const r1 = ws.addRow(cols.map(c => c.zh));
    r1.height = 26;
    // Row 2: English camelCase field names
    const r2 = ws.addRow(cols.map(c => c.en));
    r2.height = 22;
    // Row 3: Data types
    const r3 = ws.addRow(cols.map(c => c.type));
    r3.height = 21;

    cols.forEach((col, idx) => {
      const cIdx = idx + 1;
      const ignored = String(col.en || '').startsWith('#');

      const cell1 = r1.getCell(cIdx);
      cell1.font = { name: FONT_NAME, size: 11, bold: true, color: { argb: ignored ? 'FF666666' : 'FFFFFFFF' } };
      cell1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ignored ? 'FFEDEDED' : 'FF1F4E78' } };
      cell1.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
      cell1.border = THIN_BORDER;
      if (!ignored) {
        const noteText = col.note || `【作用】${col.zh}\n【备注】请补充取值范围与业务逻辑`;
        cell1.note = { texts: [{ font: { name: FONT_NAME, size: 9 }, text: noteText }] };
      }

      const cell2 = r2.getCell(cIdx);
      cell2.font = { name: FONT_NAME, size: 10.5, bold: true, color: { argb: ignored ? 'FF666666' : 'FF1B2A4A' } };
      cell2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ignored ? 'FFEDEDED' : 'FFD9E1F2' } };
      cell2.alignment = { horizontal: 'center', vertical: 'middle' };
      cell2.border = THIN_BORDER;

      const cell3 = r3.getCell(cIdx);
      cell3.font = { name: FONT_NAME, size: 10, bold: true, color: { argb: ignored ? 'FF666666' : 'FF7F6000' } };
      cell3.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ignored ? 'FFEDEDED' : 'FFFFF2CC' } };
      cell3.alignment = { horizontal: 'center', vertical: 'middle' };
      cell3.border = THIN_BORDER;

      ws.getColumn(cIdx).width = col.width || estimateWidth(col, rows);
    });

    // Data rows (Row 4+)
    rows.forEach((rowObj, rIdx) => {
      const vals = cols.map(c => {
        const v = rowObj[c.en];
        return v === undefined || v === null ? '' : v;
      });
      const row = ws.addRow(vals);
      const isEven = rIdx % 2 === 1;
      let maxLines = 1;

      cols.forEach((col, idx) => {
        const cIdx = idx + 1;
        const ignored = String(col.en || '').startsWith('#');
        const cell = row.getCell(cIdx);
        const centered = !ignored && (col.en === 'id' || isNumericOrCenterType(col.type));
        cell.font = { name: FONT_NAME, size: 10, color: { argb: ignored ? 'FF666666' : 'FF222222' } };
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: ignored ? 'FFEDEDED' : isEven ? 'FFF7F9FC' : 'FFFFFFFF' }
        };
        cell.alignment = {
          horizontal: centered ? 'center' : 'left',
          vertical: 'middle',
          wrapText: !centered
        };
        cell.border = THIN_BORDER;
        const text = String(vals[idx] ?? '');
        if (text.includes('\n')) maxLines = Math.max(maxLines, text.split('\n').length);
      });
      row.height = Math.max(20, maxLines * 16 + 4);
    });
  }
}

// CLI entry: node scripts/init-table.mjs <tableName> [sheetName]
const isMain = process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (isMain) {
  const tableName = process.argv[2];
  const sheetName = process.argv[3] || `${tableName}_base`;
  if (!tableName) {
    console.error('Usage: node scripts/init-table.mjs <tableName> [sheetName]');
    process.exit(1);
  }
  const outPath = resolve(dirname(fileURLToPath(import.meta.url)), '../design/tables', `${tableName}.xlsx`);
  await writeStyledWorkbook(outPath, [{
    name: sheetName,
    columns: [
      { zh: '主键ID', en: 'id', type: 'int*', note: '【作用】表内唯一整型主键\n【范围】正整数，禁止复用废弃ID' },
      { zh: '程序句柄', en: 'code', type: 'string*', note: '【作用】兼容旧代码与旧存档的唯一英文键' },
      { zh: '名称', en: 'name', type: 'string*', note: '【作用】界面显示名称' },
      { zh: '启用状态', en: 'enabled', type: 'bool', note: '【作用】1=启用，0=软删除停用' },
      { zh: '策划备注', en: '#remark', type: 'string' }
    ],
    rows: [
      { id: 1001, code: 'sample', name: '示例条目', enabled: 1, '#remark': '可删除此示例行' }
    ]
  }]);
  console.log(`Initialized standard table: ${outPath}`);
}
