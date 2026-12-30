// Reproduce the old repeatable cash paths in a disposable, pinned 3502 client.
import {baselineM6,beforeM6Test} from './m6-fixture.mjs';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const git=file=>execFileSync('git',['show',baselineM6+':'+file],{maxBuffer:32e6});
const sha=b=>createHash('sha256').update(b).digest('hex');
const {build,version,files}=JSON.parse(git('docs/version.json'));
assert.equal(build,3502);
const hashes={};
for(const f of files.filter(f=>f.path==='index.html'||f.path.startsWith('expedition/')||f.path==='data/bundle.js')){
 hashes[f.path]=sha(git('docs/'+f.path));assert.equal(hashes[f.path],f.sha256)
}
const routes=readFileSync('../docs/reviews/C3-M5/part3/balance/routes.json');
const {rows}=JSON.parse(routes);assert.equal(rows.length,136);
const out='../docs/reviews/C3-M6/baseline/';
const result=await beforeM6Test(page=>page.evaluate(()=>{
 const fresh=()=>{empty();exMapPrepare({form:'river',size:'small',prefer:2,seed:340629,entryIndex:0});startExpedition();check(exActive(),'start')};
 const wallet=()=>drops.filter(d=>d.k==='coin'&&!d.gone);
 init();const starter=campGold();fresh();
 const initial=snapshot(),seal=exCfg('core').sealGold,order=exCfg('cargo').orders;
 const regular=enemies.find(e=>e.alive&&!rankOf(e)&&!e.summon&&!e.propUnit&&e.type!=='mimic');
 defeat(regular);
 const kill=wallet().map(d=>d.value);for(const d of wallet())gather(d);
 const sources=Object.entries(exCfg('search').pools).filter(([,v])=>v.includes('coin')).map(([k])=>k);
 const salvage=Econ.salvage({...loot('sword',0),birthQuality:.5});
 const oldBoard=rollContracts().map(o=>o.rewardGold);
 empty();startAbyss(1);settleAbyssFloor();const abyssPool=abyss.pot.gold;exitAbyss(true);
 empty();startBossRush();exitBossRush(true);const rush=rushResult.gold;
 return {initial,starter,kill,sources,seal:Econ.gold(seal),orders:order.map(r=>Econ.gold(r[3])),oldBoard,salvage:salvage.coinCount,rush,abyssPool}
}));
const {initial,...income}=result;
assert.equal(initial.version,31);assert.equal(income.starter,120000);
assert.equal(income.kill.length,3);assert.equal(income.sources.length,4);
assert.equal(income.salvage,9500);assert.equal(income.rush,120000);assert.equal(income.seal,18000);
assert([...income.kill,...income.orders,...income.oldBoard,income.abyssPool].every(n=>n>0));
const summary={ref:baselineM6,version,build,node:process.version,hashes,routes:{count:rows.length,sha256:sha(routes)},income};
mkdirSync(out,{recursive:true});
writeFileSync(out+'summary.json',JSON.stringify(summary,null,2)+'\n');
writeFileSync(out+'v31-remote.json',JSON.stringify(initial)+'\n');
console.log('3502 reference',income,'and',rows.length,'route samples');
