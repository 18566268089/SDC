// Read only generated 3408 examples. Produce a row-level comparison in the non-release workspace.
import {economyTest,legacySnapshot} from './economy-fixture.mjs';
import {migrationSample} from './check-economy-migration.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const raw=await legacySnapshot(migrationSample);
const old=JSON.parse(raw);
const fresh=await economyTest(page=>page.evaluate(bytes=>{
 check(readyToSave&&Econ.active&&localStorage.getItem(SAVE_KEY+'.beforeEconomy')===bytes,'backup');
 const original=localStorage.getItem(SAVE_KEY);
 const previous=decodeProgress(bytes);
 const encoded=structuredClone(previous);
 encoded.version=30;encoded.economyVersion=0;
 const preview=ecoUpgradeCamp(encoded);
 const actual=decodeProgress(original);
 check(original===localStorage.getItem(SAVE_KEY),'preview wrote save');
 return {preview,actual}
},raw),{raw});
const {preview,actual}=fresh;
const all=[
 'hero.bag','hero.gear','safe.items','vault.items','vault.abyssPending','exProfile.pending','services.salvageMail',
 'stock','curios'
];
const field=(o,path)=>path.split('.').reduce((x,key)=>x?.[key],o);
const goods=[];
for(const path of all){
 const rows=s=>(field(s,path)||[]).filter(Boolean).map(x=>x.o||x);
 const next=rows(actual),byId=new Map(next.map(o=>[o.id,o]));
 assert.equal(rows(old).length,next.length,path);
 for(const x of rows(old)){
  const y=byId.get(x.id);assert.equal(y?.key,x.key,path);
  assert.equal(y.count,x.kind==='currency'?1000*x.count:x.count,path);
  assert.deepEqual(y,rows(preview).find(o=>o.id===x.id),path);
  const simple=o=>[o.count,o.grade,o.w,o.h,!!o.turned,!!o.locked,o.legacyPrice??null,o.legacyRecoveryFee??null,o.birthQuality??null];
  goods.push({path,id:x.id,key:x.key,before:simple(x),after:simple(y)})
 }
}
const fields={};
for(const path of ['hero.bag.0.count','hero.bag.0.exLots','story.contributed.merchant','story.ravenHalfUsed',
 'contracts.0.rewardGold','exProfile.cargo.pending','stock.2.sold','curios.0.needs','trip.stats.gold',
 'chronicle.bestLoot','chronicle.logs.0.value','exProfile.bestNet','exProfile.last','serial']){
 const after=field(actual,path);
 assert.deepEqual(field(preview,path),after,path);
 fields[path]={before:field(old,path),after}
}
const ledger={source:'3408 · T02 synthetic camp',from:old.version,to:actual.version,economyVersion:actual.economyVersion,
 columns:['count','grade','width','height','turned','locked','legacyPrice','legacyRecoveryFee','birthQuality'],goods,fields};
const dir='../docs/reviews/C3-M0-M2';
mkdirSync(dir,{recursive:true});
writeFileSync(dir+'/ledger.json',JSON.stringify(ledger,null,2)+'\n');
console.log('C3 preview equals committed sample',{goods:goods.length,fields:Object.keys(fields).length});
