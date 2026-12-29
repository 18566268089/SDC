// Exercise the real manifest generator on a disposable beta tree only.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdtempSync,readFileSync,readdirSync,copyFileSync,writeFileSync,mkdirSync,rmSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {tmpdir} from 'node:os';
import assert from 'node:assert/strict';

const git=(...a)=>execFileSync('git',a,{encoding:'utf8'}).trim();
const hash=buf=>createHash('sha256').update(buf).digest('hex');
const current=readFileSync('docs/version.json');
// Preserve reproducibility when the live beta branch has moved since the review.
const pinned=process.argv.includes('--3512');
const pagesRef=pinned?'e0bc7e9':'origin/gh-pages';
const channels={};
for(const [channel,ref,dir] of [['beta',pinned?'4699cf4':'origin/beta','beta/'],['stable',pinned?'de68698':'origin/main','']]){
 const source=JSON.parse(git('show',ref+':docs/version.json'));
 const pages=JSON.parse(git('show',pagesRef+':'+dir+'version.json'));
 assert.deepEqual(source,pages);
 assert.equal(source.channel,channel);
 if(channel==='beta')assert.deepEqual(JSON.parse(current),source);
 channels[channel]={revision:git('rev-parse',ref),version:source.version,build:source.build,files:source.files.length};
}
assert.equal(git('rev-parse','HEAD'),channels.beta.revision,'Rebase before running the preflight');
const base=JSON.parse(current);
const build=base.build+1,version=base.version.replace(/-beta\.(\d+)$/,(_,n)=>'-beta.'+(Number(n)+1));
const names=new Set(base.files.map(f=>f.path));
for(const folder of ['expedition','data']){
 for(const path of readdirSync('docs/'+folder,{recursive:true}))
  if(/\.(js|json)$/.test(path))names.add(folder+'/'+path.replaceAll('\\','/'));
}
const extra=[...names].filter(path=>!base.files.some(file=>file.path===path));
assert.equal(extra.length,6);
assert.ok(extra.every(path=>/^expedition\/ember-.*\.js$/.test(path)));
const scratch=mkdtempSync(join(tmpdir(),'sdc-m7-preflight-'));
try{
 execFileSync('git',['init','-q','-b','beta'],{cwd:scratch});
 for(const path of ['scripts/make-manifest.mjs','desktop/make-manifest.mjs','docs/version.json',...[...names].map(path=>'docs/'+path)]){
  const to=join(scratch,path);
  mkdirSync(dirname(to),{recursive:true});copyFileSync(path,to);
 }
 execFileSync(process.execPath,['scripts/make-manifest.mjs',version,String(build),'本地验收专用'],{cwd:scratch});
 const read=rel=>readFileSync(join(scratch,'docs',rel));
 const trial=JSON.parse(read('version.json'));
 assert.equal(trial.channel,'beta');assert.equal(trial.baseUrl,base.baseUrl);
 assert.equal(trial.version,version);assert.equal(trial.build,build);
 assert.deepEqual(new Set(trial.files.map(f=>f.path)),names);
 assert.equal(trial.files.length,names.size);
 for(const file of trial.files){
  const buf=read(file.path);
  assert.equal(buf.byteLength,file.size,file.path);
  assert.equal(hash(buf),file.sha256,file.path);
 }
 const html=read('index.html').toString();
 const refs=[...html.matchAll(/\b(?:src|href)="\.\/([^"?]+\.(?:js|css))([^"]*)"/g)];
 for(const [,path,query] of refs){
  assert.ok(names.has(path),path);
  assert.equal(query,'?v='+build,path);
 }
 for(const file of [...extra,'u2-codex.js','u2-gate.js','u2-hud.js','u2-hud.css','u2-search.js','u2-search.css','u2-field.js','u2-field.css','u2-report.js','u2-report.css','u2-dock.js','u2-dock.css','u2-recovery.css'])
  assert.equal(refs.filter(([,path])=>path===file).length,1,file);
 for(const path of ['codex/reading-room','gate/expedition','gate/abyss','gate/rush'])
  assert.ok(names.has('assets/'+path+'.webp'));
 assert.ok(html.includes('测试版 v'+version+'</title>'));
 assert.ok(read('platform.js').toString().includes("const RELEASE = { version: '"+version+"', build: "+build+" };"));
 assert.deepEqual(readFileSync('docs/version.json'),current);
 const report={channels,pagesRevision:git('rev-parse',pagesRef),localSimulationOnly:true,version,build,
  verifiedFiles:names.size,cacheKeys:refs.length,extra,unchangedSourceManifest:hash(current)};
 if(process.argv.includes('--report')){
  const dir='../docs/reviews/C3-M7/part3/return';
  mkdirSync(dir,{recursive:true});
  writeFileSync(dir+'/package-audit.json',JSON.stringify(report,null,2)+'\n');
 }
 console.log(JSON.stringify(report,null,2));
}finally{rmSync(scratch,{recursive:true,force:true})}
