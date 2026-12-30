// M6.2 G08-G12/G18. Real isolated beta assets; no customer profile, backend or remote writes.
import assert from 'node:assert/strict';
import {m6Test} from './m6-fixture.mjs';

const totals=await m6Test(async page=>{
 const stats=await page.evaluate(()=>{
  const small=[2000,3000,4000],big=[6000,7000,8000,9000,10000];
  const cfg=m6Config(),result={};
  const uniform=(bins,n)=>bins.every(v=>Math.abs(v/n-1/bins.length)<.01);
  for(const [size,count,large,expected] of [['small',8,1,32000],['medium',10,2,46000],['large',12,3,60000]]){
   const offsets=[0,0,0,0,0],amounts=[0,0,0],largeCounts=[0,0,0,0,0],nextCounts=[0,0];
   const n=100000;
   let total=0,added=0;
   for(let i=0;i<n;i++){
    const values=m6GroundBatch(i,size,1,cfg),next=m6GroundBatch(i,size,2,cfg);
    const smallCount=values.length-large,index=smallCount-count+2;
    check(index>=0&&index<=4,'small count range');offsets[index]++;
    for(const [j,gold] of values.entries()){
     const k=(j<smallCount?small:big).indexOf(gold);
     check(k>=0,'amount or large count');
     (j<smallCount?amounts:largeCounts)[k]++;total+=gold
    }
    check(next.length===2||next.length===3,'advance count');nextCounts[next.length-2]++;
    for(const value of next){check(small.includes(value),'large on later night');added+=value}
   }
   check([offsets,amounts,largeCounts,nextCounts].every(list=>uniform(list,list.reduce((a,b)=>a+b,0))),'uniformity');
   check(Math.abs(total/n-expected)<expected*.01&&Math.abs(added/n-7500)<75,'expected values');
   result[size]={n,average:total/n,added:added/n,offsets,amounts,largeCounts,nextCounts}
  }
  return result
 });
 const layouts=await page.evaluate(()=>{
  const result={maps:0,piles:0,large:0,layouts:[],maxBytes:0,maxMillis:0};
  const seenAt=q=>navCell(q);
  // Independent four-neighbour flood. Do not ask the candidate picker to
  // prove its own reachability.
  function audit(form,size){
   const m=route.exMap,g=trip.ex.ground,piles=m6GroundViews();
   const {cols,free}=nav,q=[seenAt(p)],seen=new Set(q);
   for(let n=0;n<q.length;n++){
    const i=q[n];
    for(const next of [i-cols,i+cols,i-1,i+1]){
     if(!free[next]||seen.has(next)||Math.abs(next-i)===1&&Math.floor(next/cols)!==Math.floor(i/cols))continue;
     q.push(next);seen.add(next)
    }
   }
   const large=({small:1,medium:2,large:3})[size];
   check(piles.filter(v=>v.large).length===large,'large count '+size);
   check(piles.length>=4+3*large&&piles.length<=8+3*large,'total count');
   check(g.first===piles.reduce((n,v)=>n+v.value,0)&&!g.picked&&!g.added&&!g.bonus,'initial budget');
   check(new Set(piles.map(v=>v.m6Id)).size===piles.length,'unique pile identity');
   for(const v of piles){
    check(seen.has(seenAt(v))&&tileAt(v.x,v.y)===LAND&&safeFoot(v.x,v.y,12),'not reachable');
    check(m.entries.concat(m.exits).every(a=>range(a,v)>=184),'entry/exit margin');
    check(piles.every(o=>v===o||range(o,v)>=92),'adjacent piles');
    check(!exPlotInside(m.plots,v.x,v.y),'indoors');
    check(m.sites.concat(m.special).every(a=>range(a,v)>=42),'blocking interactions')
   }
   const raw=JSON.stringify(snapshot()),copy=decodeProgress(raw);
   check(!copy.level.drops.some(v=>v.m6Id||v.k==='coin'),'duplicate natural pile source');
   check(JSON.stringify(copy.trip.ex.ground)===JSON.stringify(g),'save mutates pile state');
   result.maxBytes=Math.max(result.maxBytes,new TextEncoder().encode(raw).length);
   const gold=p.gold;
   updateDrops(.5);check(p.gold===gold&&!g.picked,'spawn autopick');
   result.maps++;result.piles+=piles.length;result.large+=large;
   result.layouts.push([form,size,m.seed,g.first])
  }
  for(let offset=0;offset<3;offset++)for(const form of ['river','lake','canyon','wild'])for(const size of ['small','medium','large']){
   empty();readyToSave=true;
   const index=(result.maps+offset)%3;modeChoice=index;worldTierChoice=unlockedWorldTier=index;
   const m=exMapPrepare({form,size,seed:67340+result.maps,bonus:true,entryIndex:index});
   const before=JSON.stringify(m.sites);
   check(!trip.ex?.ground&&!m6GroundViews().length,'preview created piles');
   check(exMapPreview()===m,'preview reroll');
   const start=performance.now();
   check(startExpedition()&&exActive(),'map departure '+form+' '+size+' '+saveError);
   result.maxMillis=Math.max(result.maxMillis,Math.round(performance.now()-start));
   check(route.exMap.form===form&&before===JSON.stringify(route.exMap.sites),'map sites changed');
   audit(form,size)
  }
  for(const [opts,size] of [[{sample:true},'small'],[{river:true},'medium']]){
   empty();readyToSave=true;
   exMapPrepare(opts);check(startExpedition()&&exActive(),'older preview '+saveError);
   audit('v'+route.exMap.version,size)
  }
  return result
 });
 const evidence=await page.evaluate(()=>{
  const reset=(seed=53,size='medium')=>{
   empty();readyToSave=true;
   exMapPrepare({form:'river',size,seed});
   check(startExpedition()&&exActive(),'new departure '+saveError)
  };
  reset();
  let bad=0;
  const invalid=change=>{
   const s=replay();
   change(s.trip.ex.ground,s);
   let rejected=false;
   try{decodeProgress(JSON.stringify(s))}catch{rejected=true}
   check(rejected,'accepted corrupted ground '+bad);bad++
  };
  invalid((g,s)=>delete s.trip.ex.ground);
  invalid(g=>g.owner++);
  invalid(g=>g.seed++);
  invalid(g=>g.first+=1000);
  invalid(g=>g.remaining[0][0]++);
  invalid(g=>g.remaining[0][1]=200);
  invalid(g=>g.remaining[0][2]=0);
  invalid(g=>g.remaining[0][2]++);
  invalid(g=>g.remaining.push(g.remaining[0]));
  invalid(g=>g.remaining.pop());
  invalid(g=>g.bonus+=100);
  invalid((g,s)=>s.trip.stats.gold++);
  invalid((g,s)=>s.level.drops.push({k:'coin',value:2000,x:p.x,y:p.y}));
  invalid((g,s)=>{
   const box=s.level.chests.find(b=>b.exSearch);
   box.items.push({...loot('coin',0,2000),known:true})
  });
  // Cross a wall near a pile. Neither automated nor manual access is legal.
  const first=m6GroundViews()[0];
  p.x=first.x-46;p.y=first.y;
  const barrier={x:first.x-23,y:first.y,kind:'tent',r:10};
  walls.push(barrier);
  check(!m6GroundTake(first)&&!nearbyGroundDrops().includes(first),'through wall');
  updateDrops(.4);walls.pop();check(!p.gold,'autopick through wall');
  // Both full inventory and shared cash ceiling leave the ID and all effects intact.
  visit(first);bonus.goldGuard=4;
  for(let i=0;i<BW*BH;i++)p.bag.push({...loot('ore'),gx:i%BW,gy:Math.floor(i/BW)});
  const before=serial;
  check(!m6GroundTake(first)&&serial===before&&!trip.flags.shield&&!runStats().gold&&!first.gone,'full bag consumed');
  p.bag=[];vault.items.push(loot('coin',0,ECO_GOLD_LIMIT));const after=serial;
  check(!m6GroundTake(first)&&serial===after&&!trip.flags.shield&&!runStats().gold&&!first.gone,'overflow consumed');
  vault.items=[];
  const initial=first.value;
  first.value=1000000; // Tampering with a transient view cannot change its source amount.
  updateDrops(.04);
  const actual=initial*115/100;
  check(first.gone&&p.gold===actual&&runStats().gold===actual&&trip.flags.shield===2,'autopick or shield');
  check(!m6GroundTake(first)&&!gather(first)&&p.gold===actual&&trip.flags.shield===2,'duplicate');
  panel('inventory');selected=p.bag.find(o=>o.key==='coin');command('dropItem');
  const own=drops.at(-1);
  check(own.exOwn&&own.value===actual&&!p.gold,'drop wallet');
  leavePanel();gather(own);
  check(own.gone&&p.gold===actual&&runStats().gold===actual&&trip.flags.shield===2,'wallet repick minted');
  const single=m6GroundViews()[0];visit(single);panel('ground');
  command('ground-pile-'+single.m6Id);
  check(selectedDrop===single,'ground selection');
  command('pickGround');command('pickGround');
  check(single.gone&&p.gold===actual+single.value*115/100,'single pickup');
  leavePanel();
  const next=m6GroundViews()[0];visit(next);panel('ground');
  const all=nearbyGroundDrops().filter(a=>a.m6Id),post=p.gold+all.reduce((n,v)=>n+v.value*115/100,0);
  command('pickAllGround');command('pickAllGround');
  check(all.length&&all.every(v=>v.gone)&&post===p.gold&&runStats().gold===post,'all pickup or duplicate');
  leavePanel();
  return {bad,first:actual,groundPanel:post}
 });
 const partial=await page.evaluate(()=>{
  empty();readyToSave=true;exMapPrepare({form:'lake',size:'medium',seed:53,bonus:true});
  check(insert(loot('ore')),'shipping fixture');
  check(startExpedition()&&exActive(),'start cross-night sample '+saveError);
  const first=m6GroundViews().slice().sort((a,b)=>a.record[1]-b.record[1]);
  check(first.map(v=>v.value).join()==='4000,4000,2000,4000,2000,2000,2000,2000,4000,3000,10000,7000','first night reference');
  for(const v of first.slice(0,9)){visit(v);check(m6GroundTake(v)===v.value,'partial pickup')}
  check(p.gold===26000,'partial amount');
  visit(route.entry);check(saveGame({forceDisk:true}),'save partial '+saveError);
  return {state:JSON.stringify(trip.ex.ground),ids:m6GroundViews().map(o=>[o.m6Id,o.value])}
 });
 await page.reload();
 const journey=await page.evaluate(({state,ids})=>{
  check(exActive()&&p.gold===26000&&JSON.stringify(trip.ex.ground)===state,'partial reload');
  leavePanel();defeat(enemies.find(e=>e.boss));leavePanel();dock();
  exAction('ex-ship');exAction('ex-pick-'+p.bag.find(o=>o.key==='ore').id);
  check(exQuote().fee===8000&&trip.ex.seals===1&&p.gold===26000,'shipping preconditions');
  const raw=localStorage.getItem(SAVE_KEY),write=Storage.prototype.setItem;
  try{
   Storage.prototype.setItem=function(k,v){if(k===SAVE_KEY)throw Error('Injected storage refusal');return write.call(this,k,v)};
   check(!exAdvance(),'rejected advance returned success')
  }finally{Storage.prototype.setItem=write}
  check(cycle===1&&trip.ex.seals===1&&!trip.ex.shipped.length&&p.gold===26000&&
   p.bag.some(o=>o.key==='ore')&&JSON.stringify(trip.ex.ground)===state&&localStorage.getItem(SAVE_KEY)===raw,
   'failed advance did not restore first night');
  check(exAdvance()&&cycle===2&&trip.ex.seals===0&&trip.ex.shipped.length===1&&p.gold===18000,'retry '+saveError);
  const list=m6GroundViews(),left=list.filter(v=>v.record[0]===1),fresh=list.filter(v=>v.record[0]===2);
  check(left.length===ids.length&&ids.every(([id,value])=>left.some(v=>v.m6Id===id&&v.value===value)),'old pile or amount lost');
  check(fresh.map(v=>v.value).join()==='2000,4000'&&fresh.every(v=>!v.large),'second night reference');
  check(trip.ex.ground.added===6000&&!exAdvance(),'second charge or reroll');
  const counterfeit=replay();
  counterfeit.trip.ex.ground.added+=1000;counterfeit.trip.ex.ground.picked+=1000;
  counterfeit.trip.stats.gold+=1000;counterfeit.trip.ex.cashFlow.discarded+=1000;
  let denied=false;try{decodeProgress(JSON.stringify(counterfeit))}catch{denied=true}
  check(denied,'forged second night passed');
  services.divination={...DB.byCode('divination_pool','star_coin')};
  check(m6BonusBp()===1800,'sign');
  for(const v of [...list]){visit(v);check(m6GroundTake(v)===v.value*118/100,'bonus applied once')}
  const g=trip.ex.ground;
  check(!m6GroundViews().length&&g.picked===52000&&g.bonus===4680&&p.gold===48680,'two-night ledger');
  const settled=JSON.stringify(g);
  restoreProgress(replay());
  check(!m6GroundViews().length&&JSON.stringify(trip.ex.ground)===settled,'empty list repopulated');
  p.hp=0;endRun(false);
  const r=exProfile.last;
  check(home&&!exRetry&&r.result==='death'&&r.ground.left===0&&r.ground.picked+r.ground.bonus===56680&&
   r.gold===48680&&r.fees===8000,'death retained wallet '+saveError);
  replay();
  return {ground:r.ground,wallet:r.gold,shipping:r.fees}
 },partial);
 const cycles=await page.evaluate(()=>{
  empty();readyToSave=true;
  exMapPrepare({size:'small',form:'canyon',seed:7621});
  check(startExpedition()&&exActive(),'zero pickup departure');
  const n=m6GroundViews().length;
  defeat(enemies.find(e=>e.boss));leavePanel();dock();exAction('ex-deep');
  check(cycle===2&&m6GroundViews().length>=n+2&&m6GroundViews().length<=n+3,'zero pickup carry');
  for(const v of [...m6GroundViews()]){visit(v);m6GroundTake(v)}
  const amount=p.gold;
  defeat(enemies.find(e=>e.boss));leavePanel();dock();exAction('ex-deep');
  const live=m6GroundViews();
  check(cycle===3&&[2,3].includes(live.length)&&live.every(o=>o.record[0]===3&&!o.large),'all picked before advance');
  const left=live.reduce((a,o)=>a+o.value,0);
  dock();exAction('ex-home');
  const r=exProfile.last;
  check(home&&!exRetry&&r.ground.left===left&&left>0&&r.gold===amount&&p.gold===amount,'unpicked credited on exit');
  replay();
  return {nights:r.cycle,wallet:r.gold,left:r.ground.left}
 });
 const payouts=await page.evaluate(()=>{
  let seed=1;
  while(seed<1000&&m6GroundBatch(seed,'small',1).at(-1)!==8000)seed++;
  check(seed<1000,'no 8k seed');
  const result=[];
  for(const [runes,guard,sign,expected] of [[1,0,0,8800],[2,0,0,9360],[0,0,.18,9440],[2,4,.18,12000],[2,4,1,12000]]){
   empty();readyToSave=true;exMapPrepare({form:'river',size:'small',seed});
   check(startExpedition()&&exActive(),'8k fixture '+saveError);
   const q=m6GroundViews().find(v=>v.large);
   check(q.value===8000,'bad seed');
   p.gear[0]=loot('sword',4);p.gear[0].runes=Array(runes).fill('runeGreed');
   bonus.goldGuard=guard;services.divination=sign?{...DB.byCode('divination_pool','star_coin'),val:sign}:null;
   visit(q);const actual=m6GroundTake(q);
   check(actual===expected&&p.gold===expected&&trip.ex.ground.bonus===expected-8000,'8k payout '+actual+' / '+expected);
   result.push(actual)
  }
  return {seed,result}
 });
 return {stats,layouts,evidence,journey,cycles,payouts}
});
assert.equal(totals.layouts.maps,38);
assert.equal(totals.journey.wallet,48680);
console.log('M6.2 G08-G12 G18',JSON.stringify(totals,null,2));
