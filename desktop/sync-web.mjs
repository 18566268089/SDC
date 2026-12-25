import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { exportAllTables } from '../scripts/export-tables.mjs';

await exportAllTables();
const src = resolve('d:/zhouh/SDC/SDC-pages/docs');
const dst = resolve('d:/zhouh/SDC/SDC-pages/desktop/www');
rmSync(dst, { recursive: true, force: true });
mkdirSync(dst, { recursive: true });
cpSync(src, dst, { recursive: true });
console.log('Synced docs -> desktop/www');
