// M7.5 H02. Replay the same actual site fixtures in two offline clients.
// The pinned commit is served with git show. Nothing is checked out or published.
import {economyTest} from './economy-fixture.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve,join} from 'node:path';
import assert from 'node:assert/strict';
const ref='4699cf4',dir=resolve('../docs/reviews/C3-M7/part3/return/parity');
const report=process.argv.includes('--report');
const sha=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const cases=[6004,10744,350511,926624,300888,340629,341532].map(seed=>({seed,vault:false}));
cases.push({seed:341532,vault:true});
const loadouts=['plain','ring','ring-credit'];
function install(){
 const key='exUltimateCurio';
 // A fresh fixture-local stream isolates the map and item RNG from UI ticks.
 function rng(seed){
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 }
 function setup(seed,tier,vault,loadout){
  rng(41305);empty();modeChoice=0;worldTierChoice=unlockedWorldTier=tier;
  const cfg=exCfg('treasure');
  check(!cfg.treasureVaultEnabled,'vault default on');
  if(loadout!=='plain'){
   let ring;
   for(let n=0;n<80&&!ring;n++){
    const o=loot('ring',3);
    if(gearMods(o).some(m=>m.key==='luck'))ring=o
   }
   check(ring&&insert(ring)&&equip(ring)&&calcLuckState().playerLuck>0,'missing luck roll')
  }
  if(loadout==='ring-credit')exSearchLuck.credit=10;
  if(seed===350511||seed===340629)exProfile.cargo.pick='relic';
  rng(seed^0x731);
  cfg.treasureVaultEnabled=vault;
  let m;
  try{
   m=exMapPrepare({seed,size:'medium',form:'river',prefer:seed===350511?7:2,
    zonesRequired:seed===926624?[3]:seed===300888?[4]:[]});
   check(!m.lootState,'preview rolled');
   startExpeditionNow()
  }finally{cfg.treasureVaultEnabled=false}
  check(!home&&m===route.exMap&&worldTier===tier&&!!m.lootState,'no live map '+seed);
  check(chests.filter(b=>b.exVault).length===Number(vault),'wrong vault count');
  check((m.lootState.luck>0)===(loadout!=='plain')&&m.lootState.credit===(loadout==='ring-credit'?10:0),'luck setup');
  return m
 }
 function sample({seed,vault},tier,loadout){
  const m=setup(seed,tier,vault,loadout),state=m.lootState;
  const sites=[],hearts=[],order=state.orderTag;
  if(seed===350511||seed===340629)check(order&&trip.ex.cargo.code==='relic','order missing');
  const all=m.sites.map(q=>[q,chests.find(b=>b.exPlace===q.tag)]);
  if(vault){
   const b=chests.find(b=>b.exVault);
   all.push([{tag:b.exPlace,kind:'vault',size:b.size,z:b.exSearch.zone},b])
  }
  for(const [q,b] of all){
   check(b?.items.length,'empty actual site '+q.tag);
   const meta=b.exSearch,protectedBy=[];
   if(q.kind==='medical'){
    check(b.items.some(o=>o.key==='bottle'&&meta.slots[o.id].fixed),'bottle');
    protectedBy.push('bottle')
   }
   if(order===q.tag){
    check(meta.order.some(id=>meta.slots[id].earn&&!meta.slots[id].treasure),'ordinary slot');
    protectedBy.push('order')
   }
   if(tier===2&&q.size===5&&meta.site){
    check(b.items.some(o=>o.grade===3&&o.kind==='material'&&meta.slots[o.id].fixed),'royal');
    protectedBy.push('royal')
   }
   const faces=b.exVault?.other?[b,b.exVault.other]:[b];
   for(const [page,face] of faces.entries()){
    const slots=face.exSearch.slots;
    const rows=face.items.map(o=>{
     const slot=slots[o.id];
     check(!o.known&&fits(face.items,o,o.gx,o.gy,b.size,b.size),'layout');
     if(o.key===key){
      check(slot.treasure&&slot.fixed&&!slot.earn&&!slot.supply&&tier>0&&o.grade===4&&o.count===1&&o.w===1&&o.h===1,'ultimate');
      hearts.push([q.tag,page,q.z,q.kind,face.exSearch.site.source,o.gx,o.gy])
     }
     if(tier===0&&slot.treasure)check(o.grade!==4,'mythic in tier I');
     const entry=[o.key,o.grade,o.count,o.gx,o.gy,o.w,o.h,!!o.turned,!!slot.fixed,!!slot.earn,!!slot.treasure];
     // Exercise the two production calls for every ordinary and reserved slot,
     // including locked boxes, independently of reaching that box in combat.
     const credit=JSON.stringify(exSearchLuck);
     exSearchLock(face,o);o.known=true;exSearchDiscover(face,o);
     if(slot.treasure)check(credit===JSON.stringify(exSearchLuck),'special consumed credit');
     return [...entry,o.key,o.grade,o.count,slot.seconds,exSearchLuck.credit,exSearchLuck.epic,exSearchLuck.legend]
    });
    sites.push({tag:q.tag,page,zone:q.z,kind:q.kind,rich:!!q.rich,size:q.size,x:b.x,y:b.y,protectedBy,rows})
   }
  }
  if(tier===0)check(!hearts.length,'tier I heart');
  else{
   const expected=({6004:1,10744:1,350511:1,926624:2,300888:1,340629:0,341532:vault?1:0})[seed];
   check(hearts.length===expected,'count '+JSON.stringify({seed,vault,tier,loadout,hearts}));
   if(seed===6004)check(hearts[0][4]==='normal','normal target');
   if(seed===10744)check(hearts[0][4]==='rich','high target');
   if(seed===350511)check(hearts[0][0]===order&&hearts[0][3]==='medical','medical order');
   if(vault)check(hearts[0][1]===1&&hearts[0][4]==='vault','extra page')
  }
  return {seed,vault,tier:tier+1,loadout,luck:state.luck,credit:state.credit,order,hearts,sites}
 }
 function begin(b){
  visit(b);p.foot={x:p.x,y:p.y};uncover();exSearchBegin(b);
  check(exSearchState===b,'open '+b.exPlace)
 }
 function interrupt(seed){
  const m=setup(seed,1,seed===341532,'ring-credit');
  const b=chests.find(x=>x.exPlace===(seed===341532?'vault-mural':seed===350511?'plot-6':'plot-2'));
  if(b.exVault){
   const v=exVaultLock(b),proof=chests.find(q=>q.exPlace===v.proof);
   begin(proof);
   for(let j=0;!proof.searched&&j<proof.total;j++)exSearchTick(10);
   exSearchStop();check(v.ready,'permit');
   begin(b);check(exVaultFlip(b),'extra page')
  }else begin(b);
  const o=b.items.find(i=>i.key===key);
  for(let i=0;exSearchNext(b)!==o&&i<b.total;i++)exSearchTick(10);
  check(o&&exSearchNext(b)===o,'no next item');
  exSearchTick(.05);
  const tile=el('exScanGrid').querySelector('[data-item="'+o.id+'"]');
  check(tile?.classList.contains('unknown')&&!tile.querySelector('canvas')&&!o.known&&o.progress>0&&
   ![o.name,key,'13,140,000','烬月之心'].some(s=>el('exScanGrid').outerHTML.includes(s))&&!el('emberHeartReveal'),'premature info');
  exSearchStop();
  // Change real equipment while the item is still unknown and partially scanned.
  const ring=p.gear.find(i=>i?.key==='ring'&&gearMods(i).some(m=>m.key==='luck'));
  const atStart=calcLuckState().playerLuck;
  check(ring&&unequip(ring)&&calcLuckState().playerLuck<atStart,'remove luck ring');
  check(saveGame({verify:true}),'save '+saveError);
  return {seed,id:o.id,tag:b.exPlace,x:o.gx,y:o.gy,elapsed:o.progress,timer:b.exSearch.slots[o.id].seconds,
   ringId:ring.id,atStart,withoutRing:calcLuckState().playerLuck,initialLuck:m.lootState.luck,
   luck:JSON.stringify(exSearchLuck),page:b.exVault?.page??0,siteSeed:m.lootState.seed}
 }
 function resume(r){
  leavePanel();
  const b=chests.find(x=>x.exPlace===r.tag),o=b?.items.find(x=>x.id===r.id);
  check(o&&o.key===key&&!o.known&&o.progress===r.elapsed&&o.gx===r.x&&o.gy===r.y&&b.exSearch.slots[o.id].seconds===r.timer&&
   (b.exVault?.page??0)===r.page&&route.exMap.lootState.seed===r.siteSeed&&r.luck===JSON.stringify(exSearchLuck),'changed on reload');
  check(!exCfg('treasure').treasureVaultEnabled,'permanent vault switch');
  check(route.exMap.lootState.luck===r.initialLuck&&calcLuckState().playerLuck===r.withoutRing,'saved luck');
  const ring=p.bag.find(i=>i.id===r.ringId);
  check(ring&&equip(ring)&&calcLuckState().playerLuck===r.atStart,'restore ring');
  begin(b);
  check(o.key===key&&o.progress===r.elapsed&&b.exSearch.slots[o.id].seconds===r.timer&&!o.known,'rerolled');
  exSearchTick(10);
  check(o.known&&o.key===key&&trip.ex.treasureLog.find(row=>row.id===r.id)?.seen,'not revealed');
  const visual=!!el('emberHeartReveal');
  exSearchStop();
  if(visual)exHeartFrame(emberReveal.at+1501);
  check(!el('emberHeartReveal'),'lingering initial reveal');
  begin(b);check(!el('emberHeartReveal'),'duplicate reveal');exSearchStop();
  return {visual,credit:exSearchLuck.credit}
 }
 window.parityH02={sample,interrupt,resume}
}
async function run(revision){
 return economyTest(async page=>{
  await page.addInitScript(install);await page.evaluate(install);
  const maps=[],resume=[];
  for(const args of cases){
   const diff=await page.evaluate(({args,loadouts})=>{
    const out=[];
    for(const tier of [0,1,2])for(const loadout of loadouts)out.push(parityH02.sample(args,tier,loadout));
    return out
   },{args,loadouts});
   maps.push(...diff);
   console.log(revision||'candidate',args,'maps',diff.length)
  }
  for(const seed of [6004,10744,350511,341532]){
   const partial=await page.evaluate(n=>parityH02.interrupt(n),seed);
   await page.reload();
   const after=await page.evaluate(partial=>parityH02.resume(partial),partial);
   assert.equal(after.visual,!revision);
   resume.push({...partial,credit:after.credit});
   console.log(revision||'candidate','reload',seed,partial.tag)
  }
  return {maps,resume}
 },{revision})
}
const current=await run(null),old=await run(ref);
assert.equal(current.maps.length,72);
const hashGroups=[];
const totals={maps:0,sites:0,faces:0,items:0,hearts:0,normal:0,rich:0,vault:0,order:0,royal:0,bottle:0};
for(const [i,m] of current.maps.entries()){
 const before=old.maps[i],base=current.maps[i-i%loadouts.length];
 assert.deepEqual(m.hearts,base.hearts,'luck changed ultimate '+i);
 assert.deepEqual(m.hearts,before.hearts,'version changed ultimate '+i);
 assert.equal(m.sites.length,before.sites.length);
 const details=m.sites.map((s,j)=>{
  assert.deepEqual(s,before.sites[j],JSON.stringify([m.seed,m.tier,m.loadout,s.tag,s.page]));
  totals.faces++;totals.items+=s.rows.length;
  if(!s.page)totals.sites++;
  for(const p of s.protectedBy)totals[p]++;
  return {tag:s.tag,page:s.page,count:s.rows.length,hash:sha(s)}
 });
 totals.maps++;totals.hearts+=m.hearts.length;
 for(const h of m.hearts)totals[h[4]]++;
 const {sites,...info}=m;
 hashGroups.push({...info,baseline:sha(before),candidate:sha(m),details})
}
assert.deepEqual(current.resume,old.resume);
assert.deepEqual(sha(current.maps),sha(old.maps));
for(const k of Object.keys(totals))assert(totals[k]>0,k);
const summary={reference:ref,totals,baseline:sha(old.maps),candidate:sha(current.maps),partial:current.resume,hashGroups};
if(report){
 mkdirSync(dir,{recursive:true});
 writeFileSync(join(dir,'parity.json'),JSON.stringify(summary,null,2)+'\n')
}
console.log('H02 all rows match',JSON.stringify(totals),summary.candidate)
