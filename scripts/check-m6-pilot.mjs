// G24. M5 pilot adapted to v32. Only the decision inputs change. No simulated
// kills, teleporting, synthetic offers, map edits or forced death in these runs.
import assert from 'node:assert/strict';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {m6Test} from './m6-fixture.mjs';

const out='../docs/reviews/C3-M6/part3/routes/';
const quick=process.argv.includes('--quick');
const paid=process.argv.includes('--paid'),repeat=process.argv.includes('--repeat'),equipped=process.argv.includes('--equipped');
assert.ok([paid,repeat,equipped].filter(Boolean).length<=1);
const prefix=paid?'paid-':repeat?'repeat-':equipped?'equipped-':'';
const forms=['river','lake','canyon','wild'],sizes=['small','medium','large'];
function write(name,rows){
 if(quick)return;
 mkdirSync(out,{recursive:true});
 writeFileSync(out+prefix+name+'.json',JSON.stringify(rows,null,2)+'\n')
}
function install(){
 window.advanceFrame=step;step=()=>{};
 window.randSeed=value=>Math.random=()=>((value=(Math.imul(value,1664525)+1013904223)>>>0)/4294967296);
 window.ordinary=q=>!q.secret&&!['locked','key','corpse','loose'].includes(q.kind);
 window.sword=()=>{
  const quote=exMercyQuote();
  check(quote.ok&&exMercyCommit(quote,'sword').ok&&p.gear[0]?.mercy,'relief '+quote.error)
 }
}
// Select by map geometry only, independently of sale outcomes and gold.
function nearestMerchant(options){
 randSeed(340610);empty();resetInput();modeChoice=unlockedWorldTier=worldTierChoice=1;
 const candidates=[];
 for(let i=0;i<12;i++){
  const seed=options.seed+i;
  const m=exMapPrepare({...options,seed,entryIndex:0,bonus:false});
  const origin=m.entries[0],vendor=m.special.find(q=>q.kind==='peddler');
  const cache=m.sites.filter(ordinary).sort((a,b)=>range(origin,a)-range(origin,b))[0];
  candidates.push({seed,distance:Math.round(range(vendor,cache)),target:cache.tag})
 }
 return candidates.sort((a,b)=>a.distance-b.distance)
}
function pilot({options,scenario,plan,paid,equipped}){
 const {seed}=options;
 randSeed(340610);empty();resetInput();
 story.rebuilt.merchant=story.rebuilt.smith=true;story.ravenHalfUsed=true;
 modeChoice=unlockedWorldTier=worldTierChoice=1;
 p.gear.fill(null);
 const originals=[];
 let initial=0;
 if(paid||equipped){
  for(const key of equipped?['sword','mail','ring','helm','boots','gloves']:['sword']){
   const o=loot(key,equipped?4:2,1,1);o.birthQuality=.5;
   check(insert(o)&&equip(o),'reference '+key);originals.push(o.id)
  }
  initial=exDepartureQuote().total;
  check((equipped||initial===60900)&&insert(loot('coin',0,initial)),'redemption reserve')
 }
 check(campGold()===initial&&saveGame({forceDisk:true}),'initial balance '+saveError);
 if(!originals.length)sword();
 exProfile.cargo.pick='survey';
 randSeed(seed);exMapPrepare({...options,entryIndex:0,bonus:false});
 const start=performance.now();
 check(startExpedition()&&exActive()&&route.exMap.seed===seed&&!gmMode,'departure '+saveError);
 begin();
 const departMs=performance.now()-start;
 const map=route.exMap,nearest=list=>list.slice().sort((a,b)=>range(p,a)-range(p,b))[0];
 const box=nearest(chests.filter(b=>map.sites.some(q=>q.tag===b.exPlace&&ordinary(q))));
 const vendor=events.find(e=>e.kind==='peddler');
 check(vendor&&box&&p.gold===initial&&trip.ex.goldRules===1&&m6BonusBp()===0,'fixture mismatch');
 const sample={options,scenario,plan,tier:worldTier,departMs,target:box.exPlace,
  vendorDistance:Math.round(range(box,vendor)),vendorAllowed:scenario!=='absent',
  arrived:false,fieldSale:0,campSale:0,receipts:[],searched:0,phase:'search',deep:false,
  steps:[],income:[],threshold:{18000:null,26000:null,28000:null}};
 let frames=0,returnMs=0,advanceMs=0;
 const stop=()=>{stick.x=stick.y=0};
 const ready=()=>{
  if(modal==='reward')choose(0);
  return !home&&!modal
 };
 function tick(){
  const g=trip.ex.ground,old=g.picked,stamp=performance.now();
  advanceFrame(1/60);frames++;
  if(home)returnMs=performance.now()-stamp;
  if(g.picked!==old){
   const t=frames/60,supplies=p.bag.filter(o=>['home','flash'].includes(o.key)).map(o=>[o.key,o.count]);
   sample.income.push({t,night:g.night,base:g.picked-old,wallet:p.gold,supplies});
   for(const amount of [18000,26000,28000])if(g.picked>=amount)sample.threshold[amount]??={t,supplies}
  }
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
  const at=frames;
  for(let n=0;n<2400&&ready()&&range(p,target)>13;n++){
   while(path.length&&range(p,path.at(-1))<10)path.pop();
   const a=dir(p,path.at(-1)||target);
   stick.x=Math.cos(a);stick.y=Math.sin(a);
   if(p.hp<stat('hp')*.55&&n%15===0)press('potion');
   tick()
  }
  stop();
  const ok=ready()&&range(p,target)<=16;
  sample.steps.push({phase:sample.phase,frames:frames-at,ok});
  return ok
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
  stop()
 }
 function seekDeath(){
  sample.phase='seekDeath';
  const foe=nearest(enemies.filter(e=>e.alive&&!e.propUnit));
  if(foe){walk(foe);fight(foe,false)}
 }
 if(plan==='goldDie'){
  sample.phase='gold';
  const visited=new Set();
  for(let i=0;i<6&&ready();i++){
   camera.x=clamp(320-p.x,640-W,0);camera.y=travelCameraY();
   const target=nearest(m6GroundViews().filter(o=>nearScreen(o,0)&&inSight(o)&&exTrialVisible(o)&&!visited.has(o)))||
    nearest(map.areas.filter(o=>!visited.has(o)));
   if(!target)break;
   visited.add(target);walk(target)
  }
  if(ready())seekDeath()
 }else if(walk(box)){
  exSearchBegin(box);
  for(let i=0;i<1800&&ready()&&exSearchState===box&&!box.searched;i++){
   tick();
   if(ready()&&exSearchState===box&&box.items.some(o=>o.known)){
    const n=box.items.length;
    exScanTake();sample.searched+=n-box.items.length
   }
  }
  if(ready()&&exSearchState===box)exSearchStop()
 }
 if(ready()&&plan.startsWith('sell')){
  sample.phase='vendor';
  if(sample.vendorAllowed&&walk(vendor)){
   useNearby();
   if(modal==='event'&&activeEvent===vendor){
    sample.arrived=true;
    const goods=exCargoPeddlerItems(),before=p.gold;
    for(const o of goods){
     check(exFreshCount(o)===o.count,'resold starting inventory');
     sample.receipts.push({where:'field',...exDescribe(o),kind:o.kind,paid:exPeddlerValue(o)})
    }
    eventCommand('peddlerSell');
    sample.fieldSale=p.gold-before;
    check(sample.fieldSale===sample.receipts.reduce((s,o)=>s+o.paid,0),'offer mismatch');
    leavePanel()
   }
  }
  if(ready()&&sample.fieldSale&&plan==='sellDie')seekDeath()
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
   const t=performance.now();
   check(exAdvance(),'second night '+saveError);
   advanceMs=performance.now()-t;
   sample.deep=true;exit()
  }
  if(modal==='exDock'){
   const t=performance.now();exAction('ex-home');returnMs=performance.now()-t
  }
 }
 check(!exRetry,'failed save '+saveError);
 sample.frameSeconds=frames/60;sample.returnMs=returnMs;
 if(!home)return {...sample,result:'unfinished',seconds:frames/60+departMs/1000,modal,hp:p.hp,kills:trip.kills,wallet:p.gold};
 const stamp=performance.now();
 const r=exProfile.last,ground=r.ground;
 check(modal==='summary'&&r.sales===sample.fieldSale&&r.cashDelta===campGold()-initial,'ledger '+modal);
 check(r.cashDelta===ground.picked+ground.bonus+r.sales-r.cashFlow.paid-r.cashFlow.discarded,'cash drift');
 check(sample.receipts.every(o=>![...r.lost,...r.held,...r.retained].some(e=>e.itemId===o.itemId)),'sale counted twice');
 pendingStoryQueue=[];leavePanel();
 let redeemed=0;
 if(r.result==='death'){
  if(originals.length){
   const q=exRedeemQuote(equipped?'all':originals[0]);
   check(q.ok&&q.total===initial&&exRedeemCommit(q).ok,'redeem original');
   for(const id of originals)check(equip(p.bag.find(o=>o.id===id)),'re-equip original');
   redeemed=q.total
  }else sword()
 }
 if(plan!=='goldDie'&&r.result==='extract'){
  const fresh=new Set(r.retained.filter(o=>o.fresh===o.count).map(o=>o.itemId));
  const goods=exCargoPeddlerItems().filter(o=>fresh.has(o.id));
  if(goods.length){
   panel('merchant');
   for(const o of goods){
    const value=price(o),before=campGold(),entry=exDescribe(o);
    const ok=commitEconomySale([o],value),paid=campGold()-before;
    check(paid===(ok?value:0),'camp quote');
    sample.receipts.push({where:'camp',...entry,kind:o.kind,paid,ok});
    sample.campSale+=paid
   }
   leavePanel()
  }
 }
 const readyAgain=originals.length?originals.every(id=>p.gear.some(o=>o?.id===id)):!!p.gear[0]?.mercy;
 check(campGold()===initial+r.cashDelta+sample.campSale-redeemed&&readyAgain,'recovery balance');
 check(saveGame({forceDisk:true}),'ready to depart '+saveError);
 const recoveryMs=performance.now()-stamp;
 const seconds=frames/60+(departMs+returnMs+advanceMs+recoveryMs)/1000;
 const unsold=r.retained.filter(o=>o.key!=='coin'&&o.fresh&&!sample.receipts.some(v=>v.ok&&v.itemId===o.itemId))
  .reduce((s,o)=>s+Econ.ratio(o.value,o.fresh,o.count),0);
 replay();
 const net=r.net+r.heldValue-redeemed;
 return {...sample,result:r.result,kills:r.kills,seconds,recoveryMs,advanceMs,net,cashDelta:r.cashDelta,ground,
  reward:r.reward,earned:r.earned,spent:r.spent,redeemedSeals:r.redeemed,
  unsold,loss:r.loss,held:r.heldValue,fees:r.fees,flow:r.cashFlow,ready:readyAgain,
  initial,redeemed,reportNet:r.net,final:campGold(),cashRate:Math.round((campGold()-initial)*60/seconds),netRate:Math.round(net*60/seconds)}
}
function pairs(rows){
 const paired=[];
 for(const death of rows.filter(r=>r.plan==='sellDie'&&r.phase==='seekDeath'&&r.result==='death'&&r.fieldSale)){
  const same=k=>rows.find(r=>r.plan===k&&r.options.seed===death.options.seed&&r.scenario===death.scenario);
  const exit=same('sellExit'),direct=same('direct');
  if(!exit||!direct)continue;
  assert.deepEqual(death.receipts,exit.receipts.filter(o=>o.where==='field'));
  assert.equal(death.fieldSale,exit.fieldSale);
  paired.push({seed:death.options.seed,scenario:death.scenario,sale:death.fieldSale,
   complete:exit.result!=='unfinished'&&direct.result!=='unfinished',
   trials:[death,exit,direct].map(({plan,result,net,seconds,final,cashRate,netRate})=>
    ({plan,result,net,seconds,final,cashRate,netRate}))})
 }
 return paired
}
async function testForm(form,f){
 return m6Test(async page=>{
  await page.evaluate(install);
  const rows=[],selection=[];
  const save=()=>write('pilot-'+form,{rows,selection,pairs:pairs(rows)});
  if(paid||equipped){
   const first=JSON.parse(readFileSync(out+'pilot-'+form+'.json')).rows.filter(r=>r.scenario==='natural'&&
    (!equipped||r.options.seed%1000===0&&['direct','deep'].includes(r.plan)));
   for(const {options,scenario,plan} of (quick?first.slice(0,3):first)){
    try{rows.push(await page.evaluate(pilot,{options,scenario,plan,paid,equipped}))}
    catch(e){console.error(options,scenario,plan);throw e}
    if(rows.length%9===0){save();console.log(form,'paid',rows.length)}
   }
   if(equipped)console.log(form,'advanced',rows.filter(r=>r.deep).length,'of',rows.length/2);
   save();return rows
  }
  async function bundle(size,scenario,n){
   const offset=(repeat?410000:370000)+f*10000+sizes.indexOf(size)*1000;
   const options={form,size,prefer:n%9,seed:offset+n};
   if(scenario==='near'){
    const sample=await page.evaluate(nearestMerchant,{...options,seed:offset+500+n*12});
    selection.push({form,size,sample});
    options.seed=sample[0].seed
   }
   const plans=['sellDie','sellExit','direct',...(n===0?['goldDie','deep']:repeat&&scenario==='natural'?['goldDie']:[])];
   for(const plan of plans){
    try{rows.push(await page.evaluate(pilot,{options,scenario,plan,paid}))}
    catch(e){console.error(options,scenario,plan);throw e}
   }
   save();
   if(n===0||n%3===0)console.log(form,size,scenario,n,rows.length,'pairs',pairs(rows).length)
  }
  for(const scenario of (repeat?['natural','near']:['natural','near','absent'])){
   for(const size of (quick?['small']:sizes))await bundle(size,scenario,0);
   if(!quick&&(repeat||scenario==='natural'))for(let n=1;n<=24;n++){
    if(pairs(rows).filter(p=>p.scenario===scenario&&p.complete).length>=8)break;
    for(const size of sizes)await bundle(size,scenario,n)
   }
  }
  return rows
 })
}
const rows=(await Promise.all((quick?['river']:forms).map(testForm))).flat();
const matches=pairs(rows);
console.log('G24 pilot',rows.length,'pairs',matches.length,'complete',matches.filter(p=>p.complete).length);
write('pilot-pairs',matches)
