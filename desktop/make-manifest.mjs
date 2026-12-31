import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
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
  ...['base','vault','gear','bag','camp','study','stars','skills','master','forge','craft','temper','runes','trade','merchant','supply','curio','codex','gate','orders','hud','search','field','dock','report','challenge','pause','layout','system','failures','haven','omens'].flatMap(name => ['js','css'].map(ext => 'u2-'+name+'.'+ext)),
  'u2-recovery.css',
  'u2-gm.css',
  'u2-bestiary.js','u2-bestiary.css','u2-specimens.js',
  'u2-strongbox.js','u2-strongbox.css','assets/camp/strongbox.webp',
  'u2-expand.js','u2-expand.css','assets/camp/expand-bag.webp','assets/camp/expand-vault.webp',
  'u2-growth.js','u2-growth.css',
  'u2-finds.js','u2-finds.css','assets/codex/relic-niche.webp',
  ...['expedition','abyss','rush'].map(name => 'assets/gate/'+name+'.webp'),
  'assets/codex/reading-room.webp',
  ...['stars','board','medals'].map(name => 'assets/omens/'+name+'.webp'),
  'assets/camp/ramparts.webp', 'assets/camp/portraits.webp',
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
const shopAssets = ['buy','sell','alchemy','curio','raven','wares','relics','equipment','arsenal'].map(name => 'assets/shops/'+name+'.webp');
function collectWebpAssets(baseDir, prefix) {
  const dir = resolve(baseDir, prefix);
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter(e => !e.isDirectory() && (e.name.endsWith('.webp') || e.name.endsWith('.png')))
    .sort((a, b) => a.name.localeCompare(b.name))
    .map(e => `${prefix}/${e.name}`);
}
const mapAssets = collectWebpAssets(docsDir, 'assets/maps');
const tracked = [...rootTracked, ...collectDataFiles(docsDir), ...collectDataFiles(docsDir,'expedition'), ...collectDataFiles(docsDir,'combat'), ...heroAssets, ...b35Assets, ...shopAssets, ...mapAssets];

let prev = { version: '0.28.1', build: 2801, notes: '版本更新' };
if (existsSync(manifestPath)) {
  try { prev = { ...prev, ...JSON.parse(readFileSync(manifestPath, 'utf8')) }; } catch {}
}

const args = process.argv.slice(2);
const stable = args.at(-1) === '--stable';
if (stable) args.pop();
const channel = stable ? 'stable' : 'beta';
const branch = execFileSync('git', ['branch', '--show-current'], {cwd: docsDir, encoding:'utf8'}).trim();
if (branch !== (stable ? 'main' : 'beta')) throw Error('默认只在 beta 生成测试版。正式版需在 main 明确使用 --stable。');
const version = args[0] || prev.version;
const build = Number(args[1] || prev.build);
const notes = args[2] || prev.notes;
if (args.length > 3 || !(stable ? /^\d+\.\d+\.\d+$/ : /^\d+\.\d+\.\d+-beta\.\d+$/).test(version)
    || !Number.isSafeInteger(build) || build <= 0)
  throw Error('用法 node scripts/make-manifest.mjs <x.y.z-beta.N 或 x.y.z> <构建号> "更新说明" [--stable]');
for (const name of tracked) if (!existsSync(resolve(docsDir,name))) throw Error('Missing '+name);

// Stamp the runtime, web title, cache keys and manifest from the same release.
function replaceOnce(text, re, value) {
  if (!re.test(text)) throw Error('Missing release marker: ' + re);
  return text.replace(re, value);
}
const platformPath = resolve(docsDir,'platform.js'), htmlPath = resolve(docsDir,'index.html');
let platform = readFileSync(platformPath,'utf8'), html = readFileSync(htmlPath,'utf8');
platform = replaceOnce(platform,/const CHANNEL = '(stable|beta)';/, "const CHANNEL = '" + channel + "';");
platform = replaceOnce(platform,/const RELEASE = \{ version: '[^']+', build: \d+ \};/,
  "const RELEASE = { version: '" + version + "', build: " + build + " };");
// Ship a small, channel-local release history. No network read when inspecting a version.
const time = new Date().toISOString();
platform = replaceOnce(platform,/const RELEASE_LOG = (\[.*\]);/, (_, json) => {
  const log = [], seen = new Set();
  for (const item of [{channel,version,build,time,notes},prev,...JSON.parse(json)]) {
    if (item.channel !== channel || item.build > build || seen.has(item.build)) continue;
    seen.add(item.build);
    log.push({ channel, version:item.version, build:item.build, time:item.time, notes:item.notes });
    if (log.length === 5) break;
  }
  return 'const RELEASE_LOG = ' + JSON.stringify(log) + ';';
});
html = replaceOnce(html,/data-channel="(stable|beta)"/,'data-channel="'+channel+'"');
html = replaceOnce(html,/ ｜ [^<]*<\/title>/,' ｜ '+(stable?'正式版':'测试版')+' v'+version+'</title>');
html = html.replace(/((?:src|href)="\.\/[^"?]+\.(?:js|css)\?v=)\d+"/g,(_,url)=>url+build+'"');
writeFileSync(platformPath, platform);
writeFileSync(htmlPath, html);

const files = [];
for (const rel of tracked) {
  const full = resolve(docsDir, rel);
  const buf = readFileSync(full);
  const sha256 = createHash('sha256').update(buf).digest('hex');
  files.push({ path: rel, sha256, size: statSync(full).size });
}

const manifest = {
  channel,
  version,
  build,
  time,
  notes,
  baseUrl: 'https://18566268089.github.io/SDC/' + (stable ? '' : 'beta/'),
  files
};

writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
console.log(`Generated docs/version.json: v${version} (build ${build}), ${files.length} files.`);
