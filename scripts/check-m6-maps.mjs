// M6.5 §9.1. Disposable beta profile. All parameters refer to test cases only.
import assert from 'node:assert/strict';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {m6Test} from './m6-fixture.mjs';

const dest='../docs/reviews/C3-M6/part3/maps';
mkdirSync(dest,{recursive:true});
const save=(key,value)=>writeFileSync(dest+'/'+key+'.json',JSON.stringify(value,null,2)+'\n');
const forms=['river','lake','canyon','wild'],sizes=['small','medium','large'];
const maps=[];
const reuse=process.argv.includes('--reuse-maps');
if(reuse){
 for(const form of forms)for(const size of sizes){
  const group=JSON.parse(readFileSync(dest+'/'+form+'-'+size+'.json'));
  assert.equal(group.length,50);
  maps.push(...group)
 }
}
if(!reuse)
await m6Test(async page=>{
 await page.evaluate(()=>{
  const collect=m6GroundCandidates,start=m6GroundStart;
  let pool,placeMs;
  m6GroundCandidates=function(...args){return pool=collect(...args)};
  m6GroundStart=function(...args){
   const t0=performance.now();
   try{return start(...args)}finally{placeMs=performance.now()-t0}
  };
  // Reconstruct the available groups before each pick. Count the actual
  // selections and the expected selections after removing unavailable groups.
  function weights(piles){
   const cfg=m6Config(),zones=new Set(),used=new Set(),result={};
   for(const key of ['small','large']){
    result[key]={available:[0,0,0],hits:[0,0,0],expected:[0,0,0],missing:0};
    for(const q of pool)result[key].available[q[key]]++
   }
   let free=pool;
   Object.assign(result,{cells:pool.length,relaxRange:0,reuse:0,relaxZone:0,relaxSettlement:0});
   for(const v of piles){
    let candidates=free;
    if(!candidates.length){result.relaxRange++;candidates=pool.filter(o=>!used.has(o.cell))}
    if(!candidates.length){result.reuse++;candidates=pool}
    const key=v.large?'large':'small',stats=result[key],w=cfg[key+'Weights'];
    if(v.large){
     const close=candidates.filter(o=>o.settled);
     if(close.length)candidates=close;else result.relaxSettlement++;
     const fresh=candidates.filter(o=>!zones.has(o.z));
     if(fresh.length)candidates=fresh;else result.relaxZone++
    }
    const q=candidates.find(o=>o.cell===v.record[2]);
    check(q,'invalid group or fallback');
    const groups=new Set(candidates.map(o=>o[key])),sum=[...groups].reduce((n,i)=>n+w[i],0);
    if(groups.size<w.length)stats.missing++;
    for(const i of groups)stats.expected[i]+=w[i]/sum;
    stats.hits[q[key]]++;
    if(v.large)zones.add(q.z);
    free=free.filter(o=>range(q,o)>=cfg.minGap);used.add(q.cell)
   }
   return result
  }
  // Independent flood from the true hero position. Use the actual movement and
  // terrain rate on the shortest four-neighbour path to the nearest anchor.
  function path(piles){
   const {cols,free}=nav,head=navCell(p),parent=new Int32Array(free.length).fill(-1);
   const queue=new Int32Array(free.length),goals=new Set(piles.map(v=>navCell(v)));
   check(head>=0&&goals.size===piles.length,'spawn or duplicate cells');
   queue[0]=head;parent[head]=head;
   let end=1,first;
   for(let i=0;i<end&&goals.size;i++){
    const cell=queue[i];
    if(goals.delete(cell))first??=cell;
    for(const next of [cell-cols,cell+cols,cell-1,cell+1]){
     if(!free[next]||parent[next]>=0||Math.abs(next-cell)===1&&Math.floor(cell/cols)!==Math.floor(next/cols))continue;
     parent[next]=cell;queue[end++]=next
    }
   }
   check(!goals.size,'unreachable anchors '+[...goals].join(','));
   const points=[];
   for(let i=first;i!==head;i=parent[i])points.push(navPoint(i));
   points.push(navPoint(head));
   const target=piles.find(q=>navCell(q)===first),walkSpeed=H.speed*stat('move');
   const direct=Math.min(...piles.map(q=>range(p,q)));
   let walked=0,seconds=0,near;
   for(const pt of points.reverse()){
    for(let i=0;range(p,pt)>.01;i++){
     check(i<12,'movement blocked '+JSON.stringify(pt));
     const rate=walkSpeed*terrainRate(p),step=Math.min(rate/60,range(p,pt)),from={x:p.x,y:p.y};
     move(p,dir(p,pt),step);
     seconds+=step/rate;walked+=range(from,p);
     if(!near&&range(p,target)<92&&m6GroundReach(target))near=seconds
    }
   }
   check(near&&m6GroundReach(target),'walking to first pile');
   return {direct,walked,seconds,near,walkSpeed}
  }
  function frame(withPiles){
   const g=trip.ex.ground;
   if(!withPiles)delete trip.ex.ground;
   try{
    const begin=performance.now();
    render();render();
    return (performance.now()-begin)/2
   }finally{trip.ex.ground=g}
  }
  window.auditMap=opts=>{
   empty();readyToSave=true;
   modeChoice=opts.difficulty;worldTierChoice=unlockedWorldTier=opts.tier;
   const m=exMapPrepare(opts),before=JSON.stringify(m.sites);
   check(!trip.ex?.ground&&!m6GroundViews().length&&exMapPreview()===m,'preview');
   const begin=performance.now();
   check(startExpedition()&&exActive(),'start '+saveError);
   const startMs=performance.now()-begin,g=trip.ex.ground,piles=m6GroundViews();
   check(m.form===opts.form&&m.size===opts.size&&m.seed===opts.seed&&mode===opts.difficulty&&worldTier===opts.tier&&
    route.exMap.entryIndex===opts.entryIndex&&before===JSON.stringify(route.exMap.sites),'departure changed');
   const n=({small:1,medium:2,large:3})[m.size];
   check(piles.length>=4+3*n&&piles.length<=8+3*n&&piles.filter(v=>v.large).length===n,'initial count');
   check(g.first===piles.reduce((sum,v)=>sum+v.value,0)&&new Set(piles.map(v=>v.m6Id)).size===piles.length,'identity or amount');
   for(const v of piles){
    check(tileAt(v.x,v.y)===LAND&&safeFoot(v.x,v.y,12)&&navCell(v)===v.record[2]&&nav.free[v.record[2]],'land or collision');
    check(m.entries.concat(m.exits).every(q=>range(q,v)>=184)&&piles.every(q=>q===v||range(q,v)>=92),'gate or pile gap');
    check(!exPlotInside(m.plots,v.x,v.y)&&m.sites.concat(m.special).every(q=>range(q,v)>=42),'indoors or site');
    check(!m.bonus||range(m.bonus,v)>92,'secret pinpoint')
   }
   const gold=p.gold;
   updateDrops(.5);
   check(gold===p.gold&&!g.picked&&!nearbyGroundDrops().some(q=>q.m6Id),'spawn pickup');
   const raw=JSON.stringify(snapshot()),copy=decodeProgress(raw);
   check(JSON.stringify(copy.trip.ex.ground)===JSON.stringify(g)&&!copy.level.drops.some(q=>q.m6Id),'save mutation');
   const noGround=JSON.parse(raw);delete noGround.trip.ex.ground;
   const bytes=s=>new TextEncoder().encode(s).length;
   const result={...opts,secret:m.bonus?.kind||null,count:piles.length,first:g.first,
    weights:weights(piles),bytes:bytes(raw),bytesWithout:bytes(JSON.stringify(noGround)),startMs,placeMs,path:path(piles)};
   render(); // warm the camera, UI and sprite caches once at the same position
   for(const enabled of (opts.seed%2?[true,false]:[false,true]))result[enabled?'frameMs':'frameWithoutMs']=frame(enabled);
   return result
  }
 });
 for(const form of forms)for(const size of sizes){
  const group=[],index=forms.indexOf(form)*3+sizes.indexOf(size);
  for(let i=0;i<50;i++){
   const opts={form,size,seed:650000+index*50+i,entryIndex:i%3,difficulty:Math.floor(i/3)%3,tier:Math.floor(i/9)%3};
   if(i<5)opts.bonus=true;
   try{
    const row=await page.evaluate(o=>auditMap(o),opts);
    group.push(row);maps.push(row)
   }catch(err){save('failure-'+opts.seed,{opts,error:err.message});throw Error(JSON.stringify(opts)+' '+err.message)}
  }
  save(form+'-'+size,group);
  console.log(form,size,group.length,'completed',maps.length)
 }
});
assert.equal(maps.length,600);
assert.equal(new Set(maps.map(q=>q.seed)).size,maps.length);
assert.ok(maps.some(q=>q.secret==='island'));

function summary(rows){
 const sum=fn=>rows.reduce((n,r)=>n+fn(r),0);
 function stats(fn){
  const data=rows.map(fn).sort((a,b)=>a-b);
  const q=p=>data[Math.ceil(p*rows.length)-1];
  return {min:data[0],p10:q(.1),p50:q(.5),p90:q(.9),max:data.at(-1),mean:sum(fn)/rows.length}
 }
 const out={maps:rows.length,piles:sum(q=>q.count),island:sum(q=>+(q.secret==='island')),
  candidates:stats(q=>q.weights.cells),direct:stats(q=>q.path.direct),walked:stats(q=>q.path.walked),
  seconds:stats(q=>q.path.seconds),near:stats(q=>q.path.near),bytes:stats(q=>q.bytes),
  extraBytes:stats(q=>q.bytes-q.bytesWithout),startMs:stats(q=>q.startMs),placeMs:stats(q=>q.placeMs),
  frameMs:stats(q=>q.frameMs),frameWithoutMs:stats(q=>q.frameWithoutMs),deltaMs:stats(q=>q.frameMs-q.frameWithoutMs)};
 for(const key of ['relaxRange','reuse','relaxZone','relaxSettlement'])out[key]=sum(q=>q.weights[key]);
 for(const key of ['small','large']){
  const group=out[key]={missing:sum(q=>q.weights[key].missing)};
  for(const field of ['hits','expected','available'])group[field]=[0,1,2].map(i=>sum(q=>q.weights[key][field][i]))
 }
 return out
}
const result={reusedMaps:reuse,all:summary(maps),groups:{}};
for(const size of sizes)for(const tier of [0,1,2])result.groups[size+'-tier'+tier]=summary(maps.filter(q=>q.size===size&&q.tier===tier));
for(const form of forms)for(const size of sizes){
 const group=maps.filter(q=>q.form===form&&q.size===size);
 assert.equal(new Set(group.map(q=>[q.entryIndex,q.difficulty,q.tier].join())).size,27);
 result.groups[form+'-'+size]=summary(group)
}
save('summary',result);
console.log('matrix',JSON.stringify(result.all));

// Independent reference from the signed-off denomination table, inclusive
// min/max counts and mixtures. No game RNG or runtime formula is used here.
function reference(minSmall,maxSmall,big){
 const sums={};
 for(let count=minSmall;count<=maxSmall;count++){
  let p={0:1/(maxSmall-minSmall+1)};
  for(let i=0;i<count+big;i++){
   const next={},amounts=i<count?[2000,3000,4000]:[6000,7000,8000,9000,10000];
   for(const [a,b] of Object.entries(p))for(const v of amounts)next[+a+v]=(next[+a+v]||0)+b/amounts.length;
   p=next
  }
  for(const [a,b] of Object.entries(p))sums[a]=(sums[a]||0)+b
 }
 return sums
}
const distributions={small:reference(6,10,1),medium:reference(8,12,2),large:reference(10,14,3),later:reference(2,3,0)};
await m6Test(async page=>{
 const samples=await page.evaluate(()=>{
  const n=100000,cfg=m6Config(),sum=batch=>batch.reduce((a,b)=>a+b,0),out={};
  for(const [size,base,big] of [['small',8,1],['medium',10,2],['large',12,3],['later',2,0]]){
   const run=seed=>m6GroundBatch(seed,big?size:'large',big?1:2,cfg);
   const hist={},counts=big?[0,0,0,0,0]:[0,0],smallHits=[0,0,0],bigHits=[0,0,0,0,0];
   let total=0;
   for(let seed=0;seed<n;seed++){
    const batch=run(seed),amount=sum(batch),small=batch.length-big,k=small-base+(big?2:0);
    check(k in counts,'count range');counts[k]++;
    for(let i=0;i<batch.length;i++){
     const bins=i<small?smallHits:bigHits,j=batch[i]/1000-(i<small?2:6);
     check(j in bins,'denomination');bins[j]++
    }
    total+=amount;hist[amount]=(hist[amount]||0)+1
   }
   const original=m6GroundRoll;
   let limits;
   try{limits=[0,1-2**-32].map(r=>{m6GroundRoll=()=>r;return run(0)})}finally{m6GroundRoll=original}
   out[size]={n,mean:total/n,counts,smallHits,bigHits,hist,limits}
  }
  return out
 });
 for(const [key,pmf] of Object.entries(distributions)){
  const sample=samples[key],range=Object.keys(pmf).map(Number),sum=(a,b)=>a+b;
  sample.reference=pmf;
  const mean=range.map(x=>x*pmf[x]).reduce(sum,0),target=({small:32000,medium:46000,large:60000,later:7500})[key];
  assert.ok(Math.abs(mean-target)<1e-6&&Math.abs(sample.mean-target)<target*.01);
  assert.deepEqual(sample.limits.map(arr=>arr.reduce(sum,0)),[Math.min(...range),Math.max(...range)]);
  assert.ok(Object.keys(sample.hist).every(x=>x in pmf));
  sample.maxBinDelta=Math.max(...range.map(x=>Math.abs((sample.hist[x]||0)/sample.n-pmf[x])));
  assert.ok(sample.maxBinDelta<.01);
  for(const bins of [sample.counts,sample.smallHits,sample.bigHits]){
   const n=bins.reduce(sum,0);
   if(n)assert.ok(bins.every(v=>Math.abs(v/n-1/bins.length)<.01))
  }
 }
 save('distribution',samples);
 console.log('means',Object.values(samples).map(o=>o.mean));
 const stress=await page.evaluate(()=>{
  const out={},cfg=m6Config(),bytes=raw=>new TextEncoder().encode(raw).length;
  function reset(seed=650150){
   empty();readyToSave=true;
   exMapPrepare({form:'lake',size:'small',seed,bonus:true});
   check(startExpedition()&&exActive()&&route.exMap.bonus?.kind==='island','island fixture '+saveError)
  }
  reset();
  const m=route.exMap,candidates=m6GroundCandidates(m,cfg),rows=m6GroundViews();
  // Use two actual nearby candidate cells. Restrict only the test fixture,
  // leaving the production sorter, eligibility checks and cash rules intact.
  const a=candidates.find(o=>o.settled),b=candidates.find(o=>o!==a&&range(o,a)<cfg.minGap&&o.z===a.z);
  check(a&&b,'pressure fixture');
  const collect=m6GroundCandidates;
  try{
   m6GroundCandidates=()=>[a,b];
   const compact=m6GroundPlace(m,rows.map(q=>({night:q.record[0],ordinal:q.record[1],large:q.large})),cfg);
   check(compact.length===rows.length&&compact[0][2]!==compact[1][2]&&new Set(compact.map(r=>r[2])).size===2,'anchor fallback');
   trip.ex.ground={...trip.ex.ground,remaining:compact};
   const g=trip.ex.ground;
   replay();
   for(const q of m6GroundViews().slice()){
    visit(q);check(m6GroundTake(q)===q.value&&!m6GroundTake(q),'shared anchor duplicate')
   }
   check(!g.remaining.length&&g.first===p.gold,'shared anchor ledger');
   out.pressure={seed:m.seed,candidates:2,gap:range(a,b),piles:rows.length,base:g.first,picked:p.gold}
  }finally{m6GroundCandidates=collect}
  reset();
  const pile=m6GroundViews()[0],gold=p.gold;
  visit({x:pile.x-50,y:pile.y});
  walls.push({x:pile.x-25,y:pile.y,r:8,kind:'tree'});
  try{
   check(!m6GroundReach(pile)&&!nearbyGroundDrops().includes(pile)&&!m6GroundTake(pile),'cover');
   updateDrops(.5);check(!pile.pull&&p.gold===gold&&!pile.gone,'auto through cover')
  }finally{walls.pop()}
  visit(pile);
  check(m6GroundTake(pile)===pile.value&&p.gold===pile.value,'cover exit');
  out.cover={seed:route.exMap.seed,manual:false,auto:false,after:p.gold};
  for(const kind of ['none','partial','all']){
   reset();
   const journey=out[kind]=[];
   for(let night=1;night<=8;night++){
    const batch=m6GroundViews().slice();
    for(const v of batch.slice(0,kind==='none'?0:kind==='all'?batch.length:Math.floor(batch.length/2))){
     visit(v);check(m6GroundTake(v)===v.value,'pickup')
    }
    const old=m6GroundViews().map(v=>[v.m6Id,v.value]),g=trip.ex.ground;
    check(g.first+g.added===p.gold+old.reduce((n,[,v])=>n+v,0),'cash drift');
    journey.push({night,seed:route.exMap.seed,carry:old.length,first:g.first,added:g.added,gold:p.gold});
    if(night===8)break;
    defeat(enemies.find(e=>e.boss));leavePanel();dock();
    check(exAdvance()&&cycle===night+1&&!exAdvance(),'night charge '+saveError);
    const live=m6GroundViews(),fresh=live.filter(v=>v.record[0]===cycle);
    check(old.every(([id,value])=>live.some(v=>v.m6Id===id&&v.value===value))&&
     [2,3].includes(fresh.length)&&fresh.length+old.length===live.length&&fresh.every(v=>!v.large),'night identity');
    const extra=trip.ex.ground.added-g.added;
    check(extra>=4000&&extra<=12000&&fresh.reduce((n,v)=>n+v.value,0)===extra,'night amount');
    replay()
   }
   const final=p.gold;
   dock();exAction('ex-home');
   check(home&&!exRetry&&p.gold===final&&exProfile.last.ground.left===journey.at(-1).first+journey.at(-1).added-final,'settlement');
   replay()
  }
  // Synthetic untouched carry-over larger than the legacy 4,000-drop cap.
  // Use the runtime batches for the skipped nights and actual placement,
  // encode/decode, advance and settlement for the final two nights.
  function longFixture(n){
   reset();
   const g=trip.ex.ground,x=trip.ex;
   for(let night=2;night<n;night++){
    const values=m6GroundBatch(g.seed,g.size,night,cfg);
    values.forEach((v,i)=>{g.remaining.push([night,i,0]);g.added+=v})
   }
   g.night=cycle=n-1;x.spent=x.earned=cycle;
   exMapPrepare({size:g.size,form:'lake',seed:g.seed,bonus:true});
   exSearchLeave(true);finished=true;leavePanel();startExpedition();
   check(cycle===n,'long fixture departure');
   return JSON.stringify(snapshot())
  }
  const raw=longFixture(1651),before=m6GroundViews(),base=trip.ex.ground.first+trip.ex.ground.added;
  check(before.length>4000&&bytes(raw)<MAX_SAVE_BYTES,'long fixture');
  check(saveGame({forceDisk:true}),'long save '+saveError);
  const padded=raw+' '.repeat(MAX_SAVE_BYTES-bytes(raw)-1);
  const saved=localStorage.getItem(SAVE_KEY);
  let rejectedReserve=false,rejectedSize=false;
  try{decodeProgress(padded,true)}catch(e){rejectedReserve=e.message===exRiskText('capacity')}
  try{decodeProgress(padded+'  ')}catch(e){rejectedSize=e.message.includes('大小限制')}
  check(rejectedReserve&&rejectedSize&&saved===localStorage.getItem(SAVE_KEY),'size or headroom rejection');
  out.capacity={bytes:bytes(padded),rejectedReserve,rejectedSize};
  restoreProgress(decodeProgress(padded));leavePanel();
  check(m6GroundViews().length===before.length,'long restore');
  const ids=new Map(before.map(q=>[q.m6Id,q.value]));
  defeat(enemies.find(e=>e.boss));leavePanel();dock();
  check(exAdvance()&&cycle===1652,'long advance '+saveError);
  const list=m6GroundViews();
  check(list.filter(q=>ids.get(q.m6Id)===q.value).length===ids.size&&[2,3].includes(list.length-ids.size),'long carry');
  const left=list.reduce((n,v)=>n+v.value,0);
  out.long={seed:trip.ex.ground.seed,night:cycle,stacked:list.length-new Set(list.map(q=>q.record[2])).size,
   piles:ids.size,after:list.length,bytes:bytes(raw),added:left-base,base,left};
  dock();exAction('ex-home');
  check(home&&!exRetry&&!p.gold&&exProfile.last.ground.left===left,'long exit '+saveError);
  replay();
  const late=decodeProgress(longFixture(4097)),ground=late.trip.ex.ground;
  const batch=m6GroundBatch(ground.seed,ground.size,late.cycle,cfg);
  const amount=batch.reduce((a,b)=>a+b,0);
  check(amount<=11000,'late night fixture');
  const prior=localStorage.getItem(SAVE_KEY);
  // All records still exist. An additional claimed pick is impossible even
  // if both the cash ledger and the stats were edited to balance it out.
  ground.added+=1000;ground.picked+=1000;
  late.trip.stats.gold+=1000;late.trip.ex.cashFlow.discarded+=1000;
  let rejected=false;
  try{decodeProgress(JSON.stringify(late))}catch(e){rejected=e.message.includes('露天金币')}
  check(prior===localStorage.getItem(SAVE_KEY),'late save altered');
  out.counterfeit={seed:ground.seed,night:late.cycle,piles:ground.remaining.length,batch,delta:1000,rejected};
  return out
 });
 save('stress',stress);
 assert.ok(stress.counterfeit.rejected,'accepted forged 4097th night income');
 console.log('stress',JSON.stringify(stress.long))
});
