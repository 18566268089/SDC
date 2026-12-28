// T18. Disposable Chromium profile, no player save or external service.
// The M4 driver is shared, not its observations. Never write its output directory.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve,sep} from 'node:path';
import {m5Test} from './m5-fixture.mjs';
import {exercise,jobs} from './check-economy-routes.mjs';

const root=resolve('../docs/reviews/C3-M5');
const out=resolve(process.argv.find(a=>a.startsWith('--output='))?.slice(9)||resolve(root,'part3/balance'));
assert.ok(out.startsWith(root+sep),'choose a subdirectory under C3-M5');
const quick=process.argv.includes('--quick');
const write=(name,rows)=>{
 if(quick)return;
 mkdirSync(out,{recursive:true});
 writeFileSync(resolve(out,name+'.json'),JSON.stringify(rows,null,2)+'\n')
};
const rank=(values,p=.5)=>values.slice().sort((a,b)=>a-b)[Math.ceil(values.length*p)-1]??null;
const presets=['search','daily','direct','detour','oneKing','fourKings'];

function install(){
 window.advanceFrame=step;step=()=>{};
 window.seedRandom=value=>{
  Math.random=()=>((value=(Math.imul(value,1664525)+1013904223)>>>0)/4294967296)
 };
 window.setup=(tier,cash,full)=>{
  seedRandom(340610);empty();resetInput();
  story.rebuilt.merchant=story.rebuilt.smith=true;story.ravenHalfUsed=true;
  modeChoice=unlockedWorldTier=worldTierChoice=tier;
  if(cash)check(insert(loot('coin',0,cash)),'seed balance');
  const keys=['sword','mail','ring','helm','boots','gloves'].slice(0,full?6:1);
  const items=keys.map(key=>{
   const o=loot(key,[0,2,4][tier],1,tier);
   o.birthQuality=.5;
   check(insert(o)&&equip(o),'equip '+key);
   return o.id
  });
  return {items,weapon:price(p.gear[0]),total:exDepartureQuote().total}
 };
 window.depart=({seed=340809,form='river',size='medium',prefer=0}={})=>{
  seedRandom(seed);exMapPrepare({seed,form,size,prefer,bonus:false,entryIndex:0});
  check(startExpedition()&&!home&&trip.ex.riskVersion===1&&route.exMap.seed===seed&&!gmMode,'departure '+saveError)
 };
 window.settled=()=>{
  check(home&&!exRetry&&modal==='summary','settlement '+modal+' '+saveError);
  const r=exProfile.last;
  check(r.riskVersion===1&&r.net===r.end-r.start&&r.gold===p.gold,'settlement ledger');
  pendingStoryQueue=[];leavePanel();replay();return r
 };
 window.failRun=()=>{p.hp=0;endRun(false);return settled()};
 window.takeBack=id=>{
  const q=exRedeemQuote(id);
  check(q.ok&&exRedeemCommit(q).ok,'redemption '+q.error);
  for(const {itemId} of q.placements){
   const o=p.bag.find(o=>o.id===itemId);
   check(o&&equip(o),'re-equip '+itemId)
  }
  check(campGold()===q.balance-q.total,'wrong payment');return q.total
 };
 window.claimRelief=()=>{
  const q=exMercyQuote();
  check(q.ok&&exMercyCommit(q,'sword').ok&&p.gear[0].mercy,'relief '+q.error)
 };
 window.reserveSword=()=>{
  const o=loot('sword',1,1,1);
  check(insert(o,vault.items,VW,vaultRows()),'reserve sword');
  return o.id
 };
 window.drawReserve=id=>{
  story.rebuilt.vault=true;
  const o=vault.items.find(o=>o.id===id);
  check(!exMercyQuote().ok&&exchange(o,vault.items,p.bag,BW,BH)&&equip(o),'reserve retrieval')
 }
}

function repeatDeaths(){
 const cases=[];
 for(const choose of ['exampleB','weapon','full','mercy','stock','mythic']){
  const single=choose==='exampleB',tier=choose==='mythic'?2:1;
  const cash=single?120000:3500000;
  const {items,weapon,total}=setup(tier,cash,!single);
  const spare=choose==='stock'?reserveSword():null;
  const firstWeapon=items[0],oldRows=()=>exProfile.priest.map(q=>q.item.id);
  depart();const first=failRun();
  check(first.heldValue===total&&first.net===-total&&first.loss===0&&first.gold===cash,'first death');
  let paid=0;
  if(choose==='mercy')claimRelief();
  else if(spare)drawReserve(spare);
  else paid=takeBack(single||choose==='weapon'?firstWeapon:'all');
  check(!oldRows().some(id=>p.gear.some(o=>o?.id===id)),'duplicate equipment');
  const balance=campGold(),held=oldRows(),secondBill=exDepartureQuote();
  depart();const second=failRun();
  const ids=oldRows();
  check(ids.length===items.length+Number(!!spare)&&new Set(ids).size===ids.length&&items.every(id=>ids.includes(id)),'duplicate or missing original');
  check(second.gold===balance&&balance===cash-paid&&second.net===-secondBill.total&&second.loss===0&&
   second.held.length===secondBill.rows.length&&second.held.every(o=>!held.includes(o.itemId)),'second death');
  const quote=exRedeemQuote('all');
  if(single){
   check(weapon===60900&&balance===59100&&!quote.ok&&quote.total-balance===1800,'example B');
   claimRelief();check(campGold()===balance,'relief charged')
  }else{
   check(quote.ok&&quote.total===total+(spare?secondBill.total:0),'wrong cumulative bill');
   if(choose==='mythic')check(takeBack('all')===total&&items.every(id=>p.gear.some(o=>o?.id===id)),'second high-value redemption')
  }
  cases.push({choose,cash,items,spare,firstBill:total,paid,balance,heldBeforeSecond:held,secondBill:secondBill.total,
   secondNet:second.net,heldAfterSecond:ids,shortfall:Math.max(0,quote.total-balance),finalCash:campGold()})
 }
 return cases
}

async function routes(){
 const rows=await m5Test(async page=>{
  await page.evaluate(install);
  const prices=await page.evaluate(()=>[0,1,2].map(i=>setup(i,0,true)));
  assert.deepEqual(prices.map(p=>[p.weapon,p.total]),[[15000,83000],[60900,336980],[283500,1568700]]);
  const result=[];
  for(const options of jobs.filter(j=>presets.includes(j.name))){
   const {layout,...row}=await page.evaluate(exercise,{options,candidate:true});
   const {weapon,total}=prices[options.tier],budget=row.metrics.available-row.metrics.supply;
   assert.equal(row.result,'extract');
   assert.equal(layout.length,options.tier===2?3:1);
   result.push({...row,weapon,total,coverWeapon:budget>=weapon,coverAll:budget>=total});
   if(result.length%24===0)console.log('T18 B replays',result.length)
  }
  return result
 });
 assert.equal(rows.length,quick?24:136);
 const summary=presets.map(name=>{
  const a=rows.filter(r=>r.options.name===name);
  assert.equal(new Set(a.map(r=>r.options.form)).size,4);
  return {name,n:a.length,available:rank(a.map(r=>r.metrics.available)),
   sword:a.filter(r=>r.coverWeapon).length,all:a.filter(r=>r.coverAll).length}
 });
 console.table(summary);write('routes',{summary,rows});return summary
}

const ledgers=await m5Test(async page=>{await page.evaluate(install);return page.evaluate(repeatDeaths)});
console.log('T18 A paired deaths',ledgers.length);
write('ledgers',ledgers);
if(!process.argv.includes('--pilot-only'))await routes();

// T18 C supplement. No synthetic kills or teleports in the measured attempts.
// The first death creates the recovery state. The pilot then only walks, fights,
// searches, trades and interacts with exits. Real player times remain unmeasured.
function pilot({options,arm,plan}){
 const savings=arm==='empty'?0:arm==='full'?336980:60900;
 const {items,weapon,total}=setup(1,savings,true),spare=reserveSword();
 depart(options);failRun();
 const sample={seed:options.seed,form:options.form,arm,plan,savings,weapon,total,mercy:false,
  initialCost:0,restockCost:0,subsequentCost:0,sale:0,sold:[],searched:0,atVendor:false,deep:false,
  firstSword:null,firstSet:null};
 if(arm==='full'){
  sample.initialCost=takeBack('all');sample.firstSet=sample.firstSword={trips:0,seconds:0}
 }else if(arm==='original'){
  sample.initialCost=takeBack(items[0]);sample.firstSword={trips:0,seconds:0}
 }else if(arm==='stock')drawReserve(spare);
 else{claimRelief();sample.mercy=true}
 exProfile.cargo.pick='survey';
 depart(options);begin();
 const map=route.exMap;
 sample.startGold=p.gold;sample.startHp=p.hp;
 const nearest=list=>list.slice().sort((a,b)=>range(p,a)-range(p,b))[0];
 const vendor=events.find(e=>e.kind==='peddler');
 const box=nearest(chests.filter(b=>map.sites.some(q=>q.tag===b.exPlace&&!q.secret&&!['locked','key','corpse','loose'].includes(q.kind))));
 check(box,'no cache');
 sample.target=box.exPlace;
 sample.vendor=!!vendor;
 let frames=0;
 const stop=()=>{stick.x=stick.y=0};
 const ready=()=>{
  if(modal==='reward')choose(0);
  return !home&&!modal
 };
 function tick(){
  advanceFrame(1/60);frames++
 }
 function walk(target){
  if(!ready()||!target)return false;
  const {cols,free}=nav,start=navCell(p),dest=navCell(target),seen=new Int32Array(free.length).fill(-1);
  if(start<0||dest<0)return false;
  const q=[start];seen[start]=start;
  for(let i=0;i<q.length&&seen[dest]<0;i++){
   const x=q[i];
   for(const j of [x+cols,x-cols,x-1,x+1]){
    if(!free[j]||seen[j]>=0||Math.abs(x%cols-j%cols)>1)continue;
    q.push(j);seen[j]=x
   }
  }
  if(seen[dest]<0)return false;
  const path=[];
  for(let i=dest;i!==start;i=seen[i])path.push(navPoint(i));
  for(let n=0;n<2400&&ready()&&range(p,target)>13;n++){
   while(path.length&&range(p,path.at(-1))<10)path.pop();
   const a=dir(p,path.at(-1)||target);
   stick.x=Math.cos(a);stick.y=Math.sin(a);
   if(p.hp<stat('hp')*.55&&n%15===0)press('potion');
   tick()
  }
  stop();return ready()&&range(p,target)<=16
 }
 function fight(foe,retaliate){
  for(let i=0;i<1800&&ready()&&foe?.alive;i++){
   const a=dir(p,foe),forward=Number(range(p,foe)>36);
   stick.x=Math.cos(a)*forward;stick.y=Math.sin(a)*forward;
   if(retaliate&&i%6===0){
    if(p.hp<stat('hp')*.55)press('potion');
    press(['star','wheel','dash'].find(k=>!p.cd[k])||'light')
   }
   tick()
  }
  stop();return ready()&&!foe.alive
 }
 sample.phase='search';
 if(walk(box)){
  sample.searchAllowed=exSearchCan(box);
  exSearchBegin(box);
  for(let i=0;i<1800&&ready()&&exSearchState===box&&!box.searched;i++){
   tick();
   if(ready()&&exSearchState===box&&box.items.some(o=>o.known)){
    const n=box.items.length;
    exScanTake();sample.searched+=n-box.items.length
   }
  }
  sample.revealed=box.revealed;
  if(ready()&&exSearchState===box)exSearchStop()
 }
 if(ready()&&plan.startsWith('sell')){
  sample.phase='vendor';
  if(vendor&&walk(vendor)){
   useNearby();
   if(modal==='event'&&activeEvent===vendor){
    sample.atVendor=true;
    const goods=exCargoPeddlerItems(),before=p.gold;
    sample.sold=goods.map(o=>({id:o.id,key:o.key,price:price(o),offer:exPeddlerValue(o)}));
    eventCommand('peddlerSell');
    sample.sale=p.gold-before;
    check(sample.sale===sample.sold.reduce((s,o)=>s+o.offer,0),'offer mismatch');
    leavePanel()
   }
  }
  if(ready()&&sample.sale&&plan==='sellDie'){
   sample.phase='seekDeath';
   const e=nearest(enemies.filter(e=>e.alive&&!e.propUnit));
   if(e){walk(e);fight(e,false)}
  }
 }
 if(ready()&&plan==='deep'){
  sample.phase='boss';
  const king=nearest(enemies.filter(e=>e.alive&&e.boss));
  if(king){walk(king);fight(king,true)}
 }
 function exit(){
  if(!ready())return;
  sample.phase='exit';
  if(!walk(nearest(route.exMap.exits)))return;
  useNearby();
  for(let i=0;i<600&&ready()&&trip.ex.exit;i++)tick()
 }
 if(sample.phase!=='seekDeath'){
  exit();
  if(plan==='deep'&&modal==='exDock'&&trip.ex.seals){
   check(exAdvance(),'second night '+saveError);
   sample.deep=true;exit()
  }
  if(modal==='exDock')exAction('ex-home')
 }
 sample.seconds=Number((frames/60).toFixed(3));
 if(!home){
  check(!exRetry,'failed save');
  return {...sample,result:'unfinished',modal,hp:p.hp,kills:trip.kills,wallet:p.gold}
 }
 const r=settled();
 check(r.sales===sample.sale&&r.cashDelta===campGold()-sample.startGold,'cash drift');
 check(sample.sold.every(o=>![...r.lost,...r.held,...r.retained].some(e=>e.itemId===o.id)),'sale counted twice');
 Object.assign(sample,{result:r.result,kills:r.kills,net:r.net,cashDelta:r.cashDelta,loot:r.lootVal,
  cashRate:Math.round(r.cashDelta*60/sample.seconds),netRate:Math.round(r.net*60/sample.seconds),
  sealsLost:r.earned-r.spent-r.redeemed,order:r.order,lost:r.loss,held:r.heldValue,
  lostItems:r.lost.map(o=>o.key),heldItems:r.held.map(o=>o.key),balance:campGold()});
 const stamp={trips:1,seconds:sample.seconds};
 for(const id of [items[0],'all']){
  const quote=exRedeemQuote(id);
  if(quote.ok&&quote.vaultCount===0)sample.subsequentCost+=takeBack(id)
 }
 if(p.gear[0]?.id===items[0])sample.firstSword??=stamp;
 if(items.every(id=>p.gear.some(o=>o?.id===id)))sample.firstSet??=stamp;
 sample.finalBalance=campGold();
 check(sample.finalBalance===sample.balance-sample.subsequentCost,'unexpected spend');
 sample.fundsShort=exProfile.priest.filter(q=>items.includes(q.item.id)).reduce((s,q)=>s+q.fee,0)>campGold();
 replay();
 return sample
}
const arms=['original','mercy','stock','empty','full'];
const pilots=await m5Test(async page=>{
 await page.evaluate(install);
 const rows=[];
 // Closest vendor to the nearest openable ordinary cache per form, preselected
 // using layout alone. Keep all attempts including no sale, deaths and timeouts.
 for(const seed of (quick?[340864]:[340814,340841,340864,340892])){
  const options=jobs.find(j=>j.name==='direct'&&j.seed===seed)||
   (quick&&{form:'canyon',size:'medium',prefer:1,seed});
  assert.ok(options);
  for(const arm of arms)for(const plan of ['direct','sellDie','sellExit','deep']){
   const row=await page.evaluate(pilot,{options,arm,plan});
   rows.push(row);
   if(quick||rows.length%8===0)console.log('T18 pilot',rows.length,seed,arm,plan,row.result,row.sale,row.seconds)
  }
 }
 return rows
});
const summary=[];
for(const arm of arms){
 const runs=pilots.filter(r=>r.arm===arm),returns=runs.filter(r=>r.result==='extract');
 const timing=key=>{
  const recovered=runs.filter(r=>r[key]),seconds=recovered.map(r=>r[key].seconds);
  return {n:recovered.length,missing:runs.length-recovered.length,p50:rank(seconds),p95:rank(seconds,.95)}
 };
 summary.push({arm,n:runs.length,extract:returns.length,death:runs.filter(r=>r.result==='death').length,
  unfinished:runs.filter(r=>r.result==='unfinished').length,sales:runs.filter(r=>r.sale).length,
  sword:timing('firstSword'),set:timing('firstSet')})
}
const pairs=[];
for(const death of pilots.filter(r=>r.phase==='seekDeath'&&r.result==='death'&&r.sale)){
 const match=plan=>pilots.find(r=>r.seed===death.seed&&r.arm===death.arm&&r.plan===plan);
 const peer=match('sellExit'),direct=match('direct');
 assert.deepEqual(peer.sold,death.sold);
 assert.equal(death.sale,peer.sale);
 pairs.push({seed:death.seed,arm:death.arm,sale:death.sale,
  trials:[death,peer,direct].map(({plan,result,net,seconds,cashDelta,cashRate,netRate})=>
   ({plan,result,net,seconds,cashDelta,cashRate,netRate}))})
}
assert.ok(pairs.some(p=>p.arm==='mercy'&&p.trials.every(t=>t.result!=='unfinished')),'no matched mercy sale + death');
assert.ok(pilots.some(p=>p.kills>0)&&pilots.some(p=>p.result==='extract'),'no live combat or extraction');
console.log('T18 C automated pilot',JSON.stringify(summary));
write('pilot',{summary,pairs,rows:pilots});
