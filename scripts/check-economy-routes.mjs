// C3 T12. Paired economic replays. Live clients allocate, reveal, pick up,
// transfer and settle. No synthetic combat hits are counted as player telemetry.
import {economyTest} from './economy-fixture.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const quick=process.argv.includes('--quick'),base=340800;
const directory='../docs/reviews/C3-M4';
const forms=['river','lake','canyon','wild'];
const plans=[
 // Shared time caps, in seconds per night. Additional stops spend slack.
 ['search',0,0,'small',180,9],['daily',0,0,'small',180,9],['coins',0,0,'small',180,4],
 ['direct',1,1,'medium',360,6],['detour',1,1,'medium',360,6],
 ['oneKing',2,2,'small',240,2],['fourKings',2,2,'large',900,2],
 ['lost',1,1,'medium',360,1]
];
const jobs=[];
for(const [name,tier,mode,size,cap,repeats] of plans)for(const [f,form] of forms.entries()){
 for(let k=0;k<(quick?1:repeats);k++){
  const prefer=k,seed=base+27*f+9*['small','medium','large'].indexOf(size)+k;
  jobs.push({name,tier,mode,size,cap,form,prefer,seed})
 }
}
// This function is serialised into both the 3408 client and the candidate.
// Same map keys on each successive night, independent draws per chest or victim.
function exercise({options,candidate,sweep=false}){
 const {name,tier,mode:level,size,cap,form,seed,prefer}=options;
 const short=name==='search'||name==='daily',coinOnly=name==='coins',long=tier===2,death=name==='lost';
 const scale=candidate?1000:1;
 const prefix=name+' '+seed+' '+(candidate?'C3':'3408')+' ';
 const test=(yes,what)=>check(yes,prefix+what);
 function random(id){
  let state=seed;
  for(const ch of String(id))state=Math.imul(state^ch.charCodeAt(0),16777619)>>>0;
  Math.random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
 }
 const money=arr=>arr.reduce((a,o)=>a+price(o),0);
 const rnd=n=>Math.round(n*100)/100;
 const rare=o=>['voidEye','exFirstFallenStar','exLastKingsThrone','exUltimateCurio'].includes(o.key);
 const big=o=>candidate?!!Econ.meta(o.key)?.relic?.large:o.kind==='treasure';
 const regular=o=>o.kind==='relic'&&!rare(o)&&!big(o);
 const cargo=()=>[...p.bag,...safe.items,...vault.items];
 const prep=exMapPrepare;
 const original=Math.random;
 try{
  random('new');
  empty();story.rebuilt.merchant=story.rebuilt.smith=true;story.ravenHalfUsed=true;
  modeChoice=level;unlockedWorldTier=worldTierChoice=tier;
  if(tier)p.gear[0]=loot('sword',2,1,tier); // identical equipped gear on paired medium runs
  let day=0;
  exMapPrepare=()=>{
   const key=seed+10000*day++;
   random('map'+key);
   return prep({form,size,prefer,seed:key,entryIndex:0,bonus:false})
  };
  exMapPrepare();startExpeditionNow();
  const nights=[],layout=[],picks=[],takenBig=[],leftBig=[];
  let combatCash=0,opened=0,boxed=0,largeSeen=0,living=0,preSearch=0;
  let foundRegular=false;
  for(let night=1;night<=(long?3:1);night++){
   const m=route.exMap;
   test(exActive()&&m.seed===seed+10000*(night-1)&&mode===level&&worldTier===tier&&cycle===night,'map or tier changed');
   test(!candidate||m.lootVersion===1&&!m.lootState.vaults.length,'not ordinary C3');
   layout.push([m.seed,m.form,m.entryIndex,route.entry.x,route.entry.y,
     ...m.sites.map(q=>[q.x,q.y,q.z,q.kind,q.size,!!q.rich]),...m.exits.map(q=>[q.x,q.y])]);
   const row={night,seed:m.seed,form:m.form,search:0,travel:0,fight:0,exit:exCfg('core').exitSeconds[level],tags:[],rich:0,skipped:[],walkFallback:0};
   const used=()=>row.travel+row.fight+row.search+row.exit;
   const dest=m.exits[0];
   const walk=(a,b)=>{
    // The live AI's capped findDetour drops long paths. Reconstruct a complete
    // eight-direction route over the same nav cells without crossing corners.
    const {free,cols}=nav,s=navCell(a),t=navCell(b),path=[];
    test(s>=0&&t>=0,'unmapped navigation endpoint');
    const prevCell=new Int32Array(free.length).fill(-1),queue=new Int32Array(free.length);
    const offsets=[-1,1,-cols,cols,-cols-1,-cols+1,cols-1,cols+1];
    queue[0]=s;prevCell[s]=s;
    for(let head=0,n=1;head<n&&prevCell[t]===-1;head++){
     const i=queue[head];
     for(const d of offsets){
      const j=i+d;
      if(!free[j]||prevCell[j]!==-1||Math.abs(j%cols-i%cols)>1)continue;
      const dy=d>0?cols:-cols;
      if(Math.abs(d)>1&&Math.abs(d)!==cols&&(!free[i+dy]||!free[j-dy]))continue;
      prevCell[j]=i;queue[n++]=j
     }
    }
    if(prevCell[t]===-1)row.walkFallback++;
    else for(let i=t;i!==s;i=prevCell[i])path.push(navPoint(i));
    path.reverse();
    let prev=a,value=0;
    for(const q of [...path,b]){
     value+=range(prev,q)/(H.speed*terrainRate(q));
     prev=q
    }
    return value
   };
   const at=q=>{row.travel+=walk(p,q);visit(q);p.foot={x:q.x,y:q.y};uncover()};
   const normal=enemies.filter(e=>e.alive&&!rankOf(e)&&!e.summon&&!e.propUnit&&e.type!=='mimic');
   const elite=enemies.filter(e=>e.alive&&e.elite&&!e.boss&&!e.summon&&e.type!=='mimic');
   const kings=enemies.filter(e=>e.alive&&e.boss);
   const victims=name==='daily'?normal.slice(0,6):short?[]:coinOnly?normal.slice(0,12):long?kings.slice(0,name==='oneKing'?1:4):[...normal.slice(0,12),...elite.slice(0,1)];
   if(coinOnly)test(victims.length>0,'no ordinary enemies');
   if(long)test(victims.length===(name==='oneKing'?1:4),'boss count');
   row.fights=victims.length;
   row.cashStart=p.gold;row.carryStart=exValue(exItems());
   let kill=0;
   // A timed, isolated combat packet; we model fight length, not dodges or pathing to mobs.
   for(const enemy of victims){
    if(enemy.boss)at(enemy);
    row.fight+=enemy.boss?35:enemy.elite?10:4;
    random(night+' combat '+kill++);
    const n=drops.length;defeat(enemy);leavePanel();
    const pile=drops.slice(n);
    for(const g of pile.filter(g=>g.k==='coin')){
     gather(g);test(g.gone,'wallet rejected coin');combatCash+=g.value
    }
    if(!coinOnly)for(const g of pile.filter(g=>g.k==='gear'))gather(g)
   }
   drops=drops.filter(o=>!o.gone); // same boundary as updateDrops, before any save
   const already=new Set();
   const usable=q=>!q.secret&&!['locked','key','corpse','loose'].includes(q.kind);
   const plain=m.sites.filter(q=>usable(q)&&!q.rich);
   const rich=m.sites.filter(q=>usable(q)&&q.rich);
   function ordered(list,from=p){
    const sorted=[],pending=[...list];
    let next=from;
    while(pending.length){
     pending.sort((a,b)=>range(a,next)-range(b,next));
     sorted.push(next=pending.shift())
    }
    return sorted
   }
   const near=ordered(plain);
   let stops=[];
   if(short){
    const houses=near.filter(q=>q.kind==='living');
    const other=near.filter(q=>q.kind!=='living'&&q.kind!=='medical');
    stops=[...houses,...other,...near.filter(q=>q.kind==='medical')]
   }else if(!coinOnly&&!long){
    stops=near.slice(0,3);
    if(name!=='direct')stops.push(...ordered(rich,stops.at(-1)||p).slice(0,2))
   }else if(long){
    const eligible=m.sites.filter(q=>!q.secret&&q.kind!=='loose'&&q.kind!=='locked');
    stops=name==='oneKing'?ordered(eligible.filter(usable)).slice(0,2):[
     ...ordered(eligible),...m.sites.filter(q=>!q.secret&&q.kind==='locked')
    ];
    if(name==='fourKings'&&!candidate)stops.push(m.mural)
   }
   for(const q of stops){
    if(already.has(q.tag))continue;
    already.add(q.tag);
    const b=chests.find(o=>o.exPlace===q.tag);
    test(b,'missing '+q.tag);
    if(b.exSearch.locked&&!p.bag.some(o=>o.key==='exKey')){row.skipped.push(q.tag+' no key');continue}
    if(used()+range(p,b)/H.speed+range(b,dest)/H.speed+4>cap){row.skipped.push(q.tag+' budget');continue}
    if(q.kind==='living')living++;
    random(night+' search '+q.tag);
    at(b);exSearchBegin(b);
    test(exSearchState===b,'cannot search '+q.tag+' '+modal);
    row.tags.push(q.tag);if(q.rich)row.rich++;
    for(let j=0;!b.searched&&j<b.total;j++)exSearchTick(10);
    test(b.searched,'interrupted '+q.tag);
    row.search+=Object.values(b.exSearch.slots).reduce((s,x)=>s+x.seconds,0);
    for(const o of b.items)if(big(o))largeSeen++;
    const orderedItems=b.items.slice().sort((a,b)=>Number(big(b))-Number(big(a))||price(b)-price(a));
    for(const o of orderedItems){
     if(!o.known)continue;
     if(short&&!sweep&&regular(o)&&foundRegular)continue;
     const isBig=big(o),isOrdinary=regular(o),amount=price(o);
     if(exchange(o,b.items,p.bag,BW,BH,null,b)){
      boxed+=amount;
      if(isBig)takenBig.push(o.key);
      if(isOrdinary){foundRegular=true;picks.push(o.key)}
     }else if(isBig)leftBig.push(o.key)
    }
    if(short&&opened===0)preSearch=boxed;
    exSearchStop();opened++;
    if(short&&!sweep&&foundRegular)break
   }
   at(dest);leavePanel();
   row.travel=rnd(row.travel);row.fight=rnd(row.fight);row.search=rnd(row.search);
   row.total=rnd(used());row.budget=cap;row.seals=trip.ex.seals;
   row.cashAtExit=p.gold;row.carryAtExit=exValue(exItems());
   m.clock=row.total; // only the report clock, never map rewards
   nights.push(row);
   if(death){p.hp=0;endRun(false);break}
   dock();
   if(long&&night<3){
    const send=p.bag.filter(o=>exCargoShip(o)&&o.kind!=='gear'&&o.w*o.h<=6).sort((a,b)=>price(b)-price(a));
    for(const o of send){
     exDock.shipping=true;exDock.ids=[o.id];
     const q=exQuote();if(!q.valid)continue;
     row.shipped=o.key;row.shipFee=q.fee;break
    }
    if(!row.shipped){exDock.shipping=false;exDock.ids=[]}
    replay();test(exAdvance(),'advance '+night+' '+el('toast').textContent);
   }else exAction('ex-home')
  }
  const r=exProfile.last;
  test(home&&!exRetry&&r.result===(death?'death':'extract'),'no settlement '+modal+' '+saveError);
  test(r.net===r.end-r.start&&r.end===r.value+r.reward+r.shipped.reduce((s,o)=>s+o.value,0),'ledger');
  if(long)test(r.redeemed===(name==='oneKing'?1:10)&&r.spent===2,'seal ledger');
  if(coinOnly)test(combatCash>=4*scale*nights[0].fights&&combatCash<=9*scale*nights[0].fights&&r.net===combatCash&&r.regular===nights[0].fights,'coin payout');
  const cash=campGold();
  if(candidate)test(cash===r.cashDelta,'cash drift '+cash+' '+r.cashDelta);
  const goods=cargo();
  const forSale=goods.filter(o=>regular(o)||big(o)&&!rare(o));
  const special=goods.filter(rare);
  const large=goods.filter(big);
  const sales=money(forSale),jackpot=money(special),largeValue=money(large);
  const available=cash+sales;
  // Sensitivity only. Liquidating all ordinary goods sacrifices crafting stock.
  const sellable=goods.filter(o=>!o.locked&&!o.runes?.length&&!rare(o)&&!['currency','escort'].includes(o.kind));
  const liquidate=cash+money(sellable),sellSurplus=available+money(sellable.filter(o=>!forSale.includes(o)&&['material','gear','rune'].includes(o.kind)));
  const extraMaterial=sellable.filter(o=>o.kind==='material').filter(o=>o.count>2).reduce((s,o)=>s+price({...o,count:o.count-2}),0);
  const withMaterial=available+money(sellable.filter(o=>o.kind==='material'));
  const supplement=goods.filter(o=>o.key==='home'||o.key==='flash');
  const onHand=stock.slice(0,2).reduce((s,q)=>s+(supplement.some(o=>o.key===q.o.key)?shopPrice(q.cost,q.o):0),0);
  const supply=stock.slice(0,2).reduce((s,q)=>s+shopPrice(q.cost,q.o),0);
  test(supply===44*scale,'two scroll cost '+supply);
  const w=workItems(),cost=workCost();
  test(cost.gold===20*scale&&cost.dust===1,'first temper quote');
  const wallet=available-supply;
  const elapsedSeconds=nights.reduce((s,n)=>s+n.total,0);
  const growth={cashGap:Math.max(0,cost.gold-wallet),dustGap:Math.max(0,1-w.total),
   planGap:Number(!w.blueprints.length),pairGap:Math.max(0,2-Math.max(0,...w.mats.map(o=>o.count))),
   coreGap:tier?Math.max(0,1-w.coreCount(gearTiers[tier].core)):0,craftGap:Math.max(0,gearTiers[tier].craftGold*scale-wallet)};
  const testUpgrade=tier===1&&!death&&cash>=supply+cost.gold&&w.total>0;
  if(testUpgrade){
   leavePanel();panel('merchant');
   for(const i of [0,1]){shopIndex=i;shopCommand('purchase')}
   test(campGold()===cash-supply,'restock');
   leavePanel();smithTab='temper';chosenGear=p.gear[0];panel('smith');smithAction();
   test(p.gear[0].plus===1&&campGold()===cash-supply-cost.gold,'temper');
  }
  replay();
  return {layout,options,nights,metrics:{net:r.net,newGoods:r.lootVal,cash,sales,available,availableWithSpecial:available+jackpot,
   afterSupply:wallet,supply,liquidate,sellSurplus,onHand,withMaterial,spareMaterial:available+extraMaterial,personalGap:Math.max(0,-wallet),combatCash,boxed,firstBox:preSearch,fee:r.fees,loss:r.loss,largeValue,jackpot,
   redeemed:r.redeemed,spent:r.spent,opened,living,foundRegular,largeSeen,bigKept:takenBig.length,bigLeft:leftBig.length,
   elapsedSeconds:rnd(elapsedSeconds),budget:nights.length*cap,testUpgrade,...growth},
   relics:picks,large:takenBig,left:leftBig,special:special.map(o=>o.key),result:r.result}
 }finally{exMapPrepare=prep;Math.random=original}
}
// M5 replays this same route without running the M4 CLI or touching its archive.
export {exercise,jobs};
if(import.meta.main){
async function sweep(){
 return economyTest(async page=>{
  await page.evaluate(()=>{step=()=>{}});
  const out=[];
  for(const options of jobs.filter(o=>['search','daily'].includes(o.name))){
   const fast=await page.evaluate(exercise,{candidate:true,options});
   const full=await page.evaluate(exercise,{candidate:true,options,sweep:true});
   assert.deepEqual(fast.layout,full.layout);
   assert.equal(fast.metrics.combatCash,full.metrics.combatCash);
   out.push({fast:view(fast),full:view(full)})
  }
  return out
 })
}
if(process.argv.includes('--sweep')){
 const rows=await sweep();
 mkdirSync(directory,{recursive:true});
 if(!quick)writeFileSync(directory+'/route-sweep.json',JSON.stringify(rows)+'\n');
 console.log('T12 C3 early return vs sweep',rows.length);
 process.exit(0)
}
const asKey=({name,seed})=>name+'-'+seed;
async function run(candidate){
 return economyTest(async page=>{
  page.on('console',async m=>{if(m.type()==='warning'&&m.text().includes('深入'))console.warn(m.text(),await m.args()[1]?.evaluate(e=>e.stack))});
  await page.evaluate(()=>{step=()=>{}});
  const rows=[];
  for(const options of jobs){
   const row=await page.evaluate(exercise,{candidate,options});
   rows.push(row);
   if(quick||rows.length%12===0||rows.length===jobs.length)
    console.log(candidate?'C3':'3408',rows.length,jobs.length,asKey(options),row.metrics.net,row.metrics.cash)
  }
  return rows
 },{history:!candidate})
}
mkdirSync(directory,{recursive:true});
const current=await run(true),legacy=await run(false);

// The only-unit-change counterfactual uses the very same observed old items,
// elapsed times and purchases. Repricing those items would conflate two changes.
const moneyKeys=['net','newGoods','cash','sales','available','availableWithSpecial','afterSupply','supply','personalGap',
 'combatCash','liquidate','sellSurplus','onHand','withMaterial','spareMaterial','boxed','firstBox','fee','loss','largeValue','jackpot','cashGap','craftGap'];
const units=legacy.map(row=>{
 const metrics={...row.metrics};
 for(const key of moneyKeys)metrics[key]*=1000;
 assert.equal(metrics.available/metrics.supply,row.metrics.available/row.metrics.supply);
 assert.equal(Math.floor(metrics.cash/44000),Math.floor(row.metrics.cash/44));
 return {...row,metrics}
});
assert.equal(current.length,jobs.length);
for(const [i,row] of current.entries()){
 const baseRow=legacy[i],m=row.metrics;
 assert.deepEqual(row.layout,baseRow.layout,asKey(row.options)+' client maps or entry mismatch');
 assert.equal(m.budget,baseRow.metrics.budget);
 if(row.options.name==='coins'){
  assert.equal(m.cash,units[i].metrics.cash,'same basic coin stream');
  if(row.nights[0].fights===12)assert(m.cash>=48000&&m.cash<=108000&&m.afterSupply>=4000)
 }
 if(['oneKing','fourKings'].includes(row.options.name)){
  assert.equal(m.spent,2);
  assert.equal(m.redeemed,row.options.name==='oneKing'?1:10)
 }
 if(row.options.name==='lost')assert.equal(m.redeemed,0)
}
const rounded=n=>Math.round(n*100)/100;
function spread(values){
 const sorted=values.slice().sort((a,b)=>a-b);
 if(!sorted.length)return null;
 const q=[.25,.5,.9,.99].map(p=>sorted[Math.ceil(sorted.length*p)-1]);
 return {p25:q[0],p50:q[1],p90:q[2],p99:q[3],mean:rounded(sorted.reduce((s,n)=>s+n,0)/sorted.length)}
}
function summarize(rows){
 if(!rows.length)return {n:0};
 const count=fn=>rows.filter(o=>fn(o.metrics,o)).length;
 const share=fn=>rounded(100*count(fn)/rows.length);
 const stats=fn=>spread(rows.map(o=>fn(o.metrics,o)));
 const num=k=>rows.reduce((s,o)=>s+o.metrics[k],0);
 const fields='net newGoods cash sales available availableWithSpecial afterSupply liquidate sellSurplus onHand personalGap firstBox fee loss largeValue jackpot elapsedSeconds cashGap craftGap dustGap planGap pairGap coreGap'.split(' ');
 const big=num('largeSeen');
 return {n:rows.length,
  ...Object.fromEntries(fields.map(k=>[k,stats(m=>m[k])])),
  perMinute:stats(m=>rounded(m.net*60/m.elapsedSeconds)),perBudgetMinute:stats(m=>rounded(m.net*60/m.budget)),
  zeroLiquidPct:share(m=>m.available<=0),negativeNetPct:share(m=>m.net<0),cashCoverPct:share(m=>m.cash>=m.supply),
  supplyCoverPct:share(m=>m.available>=m.supply),supplyWithOwnedPct:share(m=>m.available+m.onHand>=m.supply),
  surplusCoverPct:share(m=>m.sellSurplus>=m.supply),liquidateCoverPct:share(m=>m.liquidate>=m.supply),temperMoneyCoverPct:share(m=>!m.cashGap),
  temperMoneyAndDustPct:share(m=>!m.cashGap&&!m.dustGap),actualTemper:count(m=>m.testUpgrade),
  craftAllPct:share(m=>!(m.craftGap||m.coreGap||m.planGap||m.pairGap)),
  ordinaryFound:count(m=>m.foundRegular),pickedBig:num('bigKept'),bigSeen:big,leftBig:num('bigLeft'),
  spaceRefusalPct:big?rounded(100*num('bigLeft')/big):null,overBudget:count((m,o)=>o.nights.some(n=>n.total>n.budget)),
  lateOrMissing:nights(rows).reduce((n,o)=>n+o.skipped.length,0),
  fallbackLegs:nights(rows).reduce((n,o)=>n+o.walkFallback,0),
  withShipment:count(m=>m.fee>0),withSpecial:count(m=>m.jackpot>0)}
}
function nights(rows){return rows.flatMap(o=>o.nights)}
function cohorts(rows){
 const groups=Object.fromEntries(plans.map(([k])=>[k,rows.filter(r=>r.options.name===k)]));
 groups.coins12=groups.coins.filter(r=>r.nights[0].fights===12);
 groups.coinsLimited=groups.coins.filter(r=>r.nights[0].fights<12);
 groups.searchLiving=groups.search.filter(r=>r.metrics.living);
 groups.searchWithRelic=groups.search.filter(r=>r.metrics.foundRegular);
 groups.searchNoLarge=groups.search.filter(r=>!r.metrics.largeValue&&!r.metrics.jackpot);
 groups.earlySupply=groups.search.concat(groups.coins12).filter(r=>!r.metrics.jackpot);
 return Object.fromEntries(Object.entries(groups).map(([k,group])=>[k,summarize(group)]))
}
function pairs(rows){
 const a=rows.filter(r=>r.options.name==='direct'),b=rows.filter(r=>r.options.name==='detour');
 const matches=a.map((r,i)=>{
  const o=b[i];
  assert.deepEqual(r.layout,o.layout);
  assert.deepEqual(r.nights[0].tags,o.nights[0].tags.slice(0,r.nights[0].tags.length));
  assert.equal(r.metrics.combatCash,o.metrics.combatCash);
  return {seed:r.options.seed,addedRich:o.nights[0].rich,timeDelta:rounded(o.metrics.elapsedSeconds-r.metrics.elapsedSeconds),
   netDelta:o.metrics.net-r.metrics.net,cashDelta:o.metrics.cash-r.metrics.cash,
   availableDelta:o.metrics.available-r.metrics.available}
 });
 const dist=k=>spread(matches.map(m=>m[k]));
 return {n:a.length,addedRich:dist('addedRich'),timeDelta:dist('timeDelta'),netDelta:dist('netDelta'),
  cashDelta:dist('cashDelta'),availableDelta:dist('availableDelta'),matches}
}
function view(row){
 const {layout,...rest}=row;
 return rest
}
const stats={history:cohorts(legacy),unitsOnly:cohorts(units),candidate:cohorts(current)};
const split={};
for(const [name] of plans){
 const rows=current.filter(o=>o.options.name===name);
 split[name]={
  noSpecial:summarize(rows.filter(r=>r.metrics.jackpot===0)),
  withSpecial:summarize(rows.filter(r=>r.metrics.jackpot>0)),
  noLargeOrSpecial:summarize(rows.filter(r=>!r.metrics.jackpot&&!r.metrics.largeValue)),
  byForm:Object.fromEntries(forms.map(form=>[form,summarize(rows.filter(r=>r.options.form===form))])),
  byNight:[1,2,3].filter(k=>rows.some(r=>r.nights.length>=k)).map(night=>{
   const a=nights(rows).filter(n=>n.night===night);
   return {night,n:a.length,elapsed:spread(a.map(n=>n.total)),rich:spread(a.map(n=>n.rich)),
    seals:spread(a.map(n=>n.seals)),carriedDelta:spread(a.map(n=>n.carryAtExit-n.carryStart)),cashDelta:spread(a.map(n=>n.cashAtExit-n.cashStart)),search:spread(a.map(n=>n.search)),shipped:a.filter(n=>!!n.shipped).length}
  })
 }
}
const report={
 baseline:'d5eae60',pairedLayouts:jobs.length,unitParity:units.length,
 methods:['fixed map seed, form, entry, time cap per night; 3408 live historical scripts versus candidate',
 'unitsOnly = historical observations rebased x1000 including costs. No item changed.',
 'client combat payout, item reveal, pickup, courier, fixed exit, ledger, cash, scroll purchase and sword temper',
 'simulated fights 4/10/35s, direct reposition, estimated walking on the live navigation grid, no player survival, voluntary refusal or real-time metrics',
 'cash plus willingness to sell ordinary relics and nonspecial large finds. No automatic sale assumed or executed.',
 'only new earnings, no starting cash. Each route uses a separate test profile with no consumables.',
 'withSpecial counts carried break-grade or ultimate. No natural observations means n=0. No imputation.',
 'p25/p50/p90/p99 are nearest rank. Percentages are 0..100. Night details and estimates are retained.'],
 plans,stats,split,comparisons:{old:pairs(legacy),candidate:pairs(current)},
 rows:{history:legacy.map(view),candidate:current.map(view)}};
if(!quick)writeFileSync(directory+'/routes.json',JSON.stringify(report)+'\n');
console.table(Object.fromEntries(Object.entries(stats.candidate).map(([k,g])=>[k,{n:g.n,net:g.net?.p50,cash:g.cash?.p50,
 funds:g.available?.p50,cover:g.supplyCoverPct,sec:g.elapsedSeconds?.p50,over:g.overBudget,walk:g.fallbackLegs}])));
console.log('T12 paired',report.pairedLayouts,'unit parity',report.unitParity,'detour median',report.comparisons.candidate.netDelta.p50);
}
