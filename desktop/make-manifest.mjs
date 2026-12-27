import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const docsDir = fileURLToPath(new URL('../docs/', import.meta.url));
const manifestPath = resolve(docsDir, 'version.json');
const rootTracked = [
  'index.html',
  'platform.js',
  'cloud.js',
  'cloud.css',
  'config.json',
  'recordings.json',
  'supabase-2.121.0.js'
];

function collectDataFiles(baseDir, prefix = 'data') {
  const dir = resolve(baseDir, prefix);
  if (!existsSync(dir)) return [];
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const rel = `${prefix}/${entry.name}`;
    if (entry.isDirectory()) out.push(...collectDataFiles(baseDir, rel));
    else if (entry.name.endsWith('.json') || entry.name.endsWith('.js')) out.push(rel);
  }
  return out;
}

const heroAssets = ['png','json','js'].map(ext => 'assets/hero/hero_sheet.'+ext);
for (const name of heroAssets) {
  if (!existsSync(resolve(docsDir,name))) throw Error('Missing ' + name + '. Run node scripts/install-hero.mjs first.');
}
const b35Assets = ['frames.js', ...['sword','knife','sabre','spear','axe','arcaneBlade',
  'katana','tollHammer','moonScythe','dualRevolvers','moonBow','abyssGrimoire',
  'eclipseStaff','arcaneChakram'].map(w => w+'.png')].map(name => 'assets/b35/'+name);
for (const name of b35Assets) {
  if (!existsSync(resolve(docsDir, name))) throw Error('Missing '+name);
}
const tracked = [...rootTracked, ...collectDataFiles(docsDir), ...collectDataFiles(docsDir,'expedition'), ...heroAssets, ...b35Assets];

let prev = { version: '0.28.1', build: 2801, notes: '版本更新' };
if (existsSync(manifestPath)) {
  try { prev = { ...prev, ...JSON.parse(readFileSync(manifestPath, 'utf8')) }; } catch {}
}

const version = process.argv[2] || prev.version || '0.28.1';
const build = Number(process.argv[3] || prev.build || 2801);
const notes = process.argv[4] || prev.notes || '版本更新';

const files = [];
for (const rel of tracked) {
  const full = resolve(docsDir, rel);
  if (!existsSync(full)) continue;
  const buf = readFileSync(full);
  const sha256 = createHash('sha256').update(buf).digest('hex');
  files.push({ path: rel, sha256, size: statSync(full).size });
}

const manifest = {
  version,
  build,
  time: new Date().toISOString(),
  notes,
  baseUrl: 'https://18566268089.github.io/SDC/',
  files
};

writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
console.log(`Generated docs/version.json: v${version} (build ${build}), ${files.length} files.`);
