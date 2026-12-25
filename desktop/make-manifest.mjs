import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const docsDir = resolve('d:/zhouh/SDC/SDC-pages/docs');
const manifestPath = resolve(docsDir, 'version.json');
const tracked = [
  'index.html',
  'platform.js',
  'cloud.js',
  'cloud.css',
  'config.json',
  'recordings.json',
  'supabase-2.121.0.js'
];

let prev = { version: '0.23.2', build: 2302, notes: '支持客户端在线检查并拉取热更新（Windows / Android 免重装更新）' };
if (existsSync(manifestPath)) {
  try { prev = { ...prev, ...JSON.parse(readFileSync(manifestPath, 'utf8')) }; } catch {}
}

const version = process.argv[2] || prev.version || '0.23.2';
const build = Number(process.argv[3] || prev.build || 2302);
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
