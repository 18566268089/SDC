// C3-M7.0. Real, reproducible map rolls in a disposable economy-fixture client.
// No runtime distribution hooks, player files, GM commands or cloud traffic.
import {economyTest} from './economy-fixture.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

const versions={'3508':'758ed24','3510':'eb09e7a','3511':'bfc43d9','3512':'4699cf4'};
const requested=Object.keys(versions).filter(build=>process.argv.includes('--'+build));
assert(requested.length<=1,'select one source build');
export const baseBuild=requested[0]??'3508';
export const baseline=versions[baseBuild];
export const auditDir=resolve('../docs/reviews/C3-M7/part3/return',baseBuild==='3508'?'core':'upgrade-'+baseBuild);
export function audit(file,record){
 if(!process.argv.includes('--report'))return;
 mkdirSync(auditDir,{recursive:true});
 writeFileSync(resolve(auditDir,file),JSON.stringify(record,null,2)+'\n')
}

function fixture(){
 const key='exUltimateCurio',value=13140000;
 function enter(tag){
  const b=chests.find(o=>o.exPlace===tag);
  check(b?.items.length,'missing site '+tag);
  visit(b);p.foot={x:p.x,y:p.y};uncover();useNearby();
  check(exSearchState===b,'site inactive '+tag+' '+modal);
  return b
 }
 function start({seed=350511,fresh=true,cash=0,full=false,tier=1,tag}={}){
  if(fresh)empty();
  else{pendingStoryQueue=[];dialogueState=null;leavePanel()}
  unlockedWorldTier=worldTierChoice=tier;
  if(cash)check(insert(loot('coin',0,cash)),'wallet');
  if(full)for(let y=0;y<vaultRows();y++)for(let x=0;x<VW;x++)vault.items.push({...loot('ring'),gx:x,gy:y});
  const z=({926624:3,300888:4})[seed],prefer=seed===350511?7:2;
  exMapPrepare({seed,size:'medium',form:'river',prefer,zonesRequired:z==null?[]:[z]});
  startExpeditionNow();
  check(!home&&worldTier===tier&&route.exMap.seed===seed,'map generation '+seed+' '+saveError);
  return enter(tag||'plot-'+(prefer===7?6:2))
 }
 function reveal(b,k=key){
  const o=b.items.find(i=>i.key===k);
  check(o,'site has no '+k);
  for(let i=0;i<=b.total&&!o.known;i++)exSearchTick(12);
  check(o.known&&trip.ex.treasureLog.some(l=>l.id===o.id&&l.seen),'unrevealed '+k);
  return o
 }
 function take(b,dest='bag',k=key){
  const o=reveal(b,k),[bag,w,h]=dest==='safe'?[safe.items,exCargoSafeWidth(),safeRows()]:[p.bag,BW,BH];
  check(exchange(o,b.items,bag,w,h,null,b),'move '+k+' to '+dest);
  exSearchStop();
  check(bag.includes(o)&&trip.ex.treasureLog.some(l=>l.id===o.id&&l.taken),'lost custody '+k);
  return o
 }
 function finish(how='extract'){
  exSearchStop();
  if(how==='death'){p.hp=0;endRun(false)}
  else{dock();exAction('ex-home')}
  check(home&&exProfile.last?.result===how,'finish '+how+' '+saveError);
  return exProfile.last
 }
 function ship(o){
  defeat(enemies.find(e=>e.boss));dock();exAction('ex-ship');exAction('ex-pick-'+o.id);
  const q=exQuote();
  check(q.valid&&q.value===value&&q.items[0]===o,'ship quote');
  return q.fee
 }
 function rejectWrite(action){
  const put=Storage.prototype.setItem;let refused=0;
  Storage.prototype.setItem=function(k,v){
   if(k===SAVE_KEY){refused++;throw new DOMException('M7 test quota','QuotaExceededError')}
   return put.call(this,k,v)
  };
  try{action()}finally{Storage.prototype.setItem=put}
  check(refused>0,'save failure was not exercised')
 }
 window.m7={key,value,start,enter,reveal,take,finish,ship,rejectWrite};
}
export function m7Test(fn,opts={}){
 return economyTest(async(page,origin)=>{
  await page.addInitScript(fixture);
  await page.evaluate(fixture);
  return fn(page,origin)
 },opts)
}

// Only the redacted, inspectable facts below go into a report. Full source
// snapshots remain in memory for the live upgrade probes in check-m7-save.
export function referenceSamples(page){
 return page.evaluate(()=>{
  const {key,start,reveal,take,finish,enter,ship}=m7;
  const facts={},raw={},capture=k=>{raw[k]=JSON.stringify(replay())};
  const box=start(),item=box.items.find(o=>o.key===key);
  check(!item.known,'fixture starts revealed');
  facts.hidden={version:snapshot().version,seed:route.exMap.seed,tag:box.exPlace,known:item.known,source:box.exSearch.site.source,
   zone:box.exSearch.site.zone,nominal:price(item),spare:box.items.filter(o=>o!==item).map(o=>o.key)};
  capture('hidden');reveal(box);capture('revealed');
  facts.revealed={id:item.id,known:item.known,grade:item.grade,price:price(item),size:[item.w,item.h]};
  take(box);const r=finish();
  facts.extract={net:r.net,lootVal:r.lootVal,cash:r.cashDelta,history:exProfile.returned.slice()};capture('held');
  pendingStoryQueue=[];dialogueState=null;leavePanel();panel('merchant');
  check(!sellItem(item)&&sellItem(item)&&campGold()===13140000,'sell on baseline');
  facts.sold={cash:campGold(),history:exProfile.returned.slice()};capture('sold');
  empty();check(insert(loot(key)),'inventory only');capture('inventory');
  for(const dest of ['safe','bag']){
   const b=start({seed:10744});take(b,dest);const d=finish('death');
   facts[dest]={result:d.result,kept:d.treasures.kept,lost:d.treasures.lost,history:exProfile.returned.slice()};capture(dest)
  }
  const cargo=take(start({seed:10744,cash:3000000,full:true})),fee=ship(cargo);exAction('ex-deep');
  check(cycle===2&&trip.ex.shipped.length===1,'baseline ship');
  facts.shipped={fee,pending:exProfile.pending.some(o=>o.key===key),history:[...(exProfile.returned||[])]};capture('shipped');
  for(const [seed,other] of [[926624,3],[300888,4]]){
   const b=start({seed,tag:'plot-'+other});
   const entries=trip.ex.treasureLog.map(o=>[o.zone,o.key]);
   take(b,'bag',other===3?key:'voidEye');take(enter('plot-2'));
   const row=finish();
   facts[seed]={entries,lootVal:row.lootVal,cash:row.cashDelta,history:exProfile.returned.slice()};
   capture('multi'+seed)
  }
  return {facts,raw}
 })
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const {facts}=await m7Test(referenceSamples,{revision:baseline});
 assert.equal(facts.hidden.version,31);
 assert.equal(facts.safe.kept,1);
 assert.equal(facts.bag.lost,1);
 assert.equal(facts[926624].lootVal,26280000);
 assert.equal(facts.shipped.pending,true);
 audit('m7-baseline-'+baseBuild+'.json',{revision:baseline,source:'isolated synthetic runs',facts});
 console.log('M7.0',baseline,JSON.stringify(facts));
}
