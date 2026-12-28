// T07. Run in SDC-pages with the design fixtures in the parent workspace.
// The reference comes from the frozen design export, not the compiled game data.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {economyTest} from './economy-fixture.mjs';

const fixture=name=>JSON.parse(readFileSync('../docs/design/经济平衡/'+name+'.json','utf8'));
const {maps}=fixture('地图机会样本'),{rules}=fixture('物品定价参数'),relics=fixture('收藏品');
const rare=['voidEye','exFirstFallenStar','exLastKingsThrone'];
const eligible=([kind])=>!['loose','key','corpse'].includes(kind);
const ordinary=relics.filter(x=>x.pool==='常规收藏品'),large=relics.filter(x=>x.pool==='常规大型珍宝');
const byKey=new Map(relics.map(o=>[o.id,o]));
const compare=(a,b,msg)=>assert(Math.abs(a-b)<1e-12,msg+' '+a+' ≠ '+b);
const sum=rows=>rows.reduce((a,b)=>a+b,0);
const mean=rows=>sum(rows)/rows.length;
const noHit=rows=>rows.reduce((a,b)=>a*(1-b),1);
function regionWeight(key,[kind,z,s]){
 const d=byKey.get(key),local=d.zone===rules.Z[z];
 if(!eligible([kind])||d.w>s||d.h>s||kind==='medical'&&d.w*d.h>=s*s||d.scope==='地区独占'&&!local)return 0;
 return local&&d.scope==='地区偏好'?6:1
}
assert.equal(maps.length,108);
const ref=maps.filter(m=>m[1]==='medium').map(m=>m[4].filter(eligible));
assert.equal(ref.length,36);
const W=rare.map(key=>mean(ref.map(sites=>sum(sites.map(k=>regionWeight(key,k))))));
function calibrate(median,weight){
 const target=2**(-1/median);
 let low=0,high=.2;
 const inputs=ref.map(sites=>sites.map(weight));
 for(let j=0;j<65;j++){
  const mid=(low+high)/2;
  if(mean(inputs.map(row=>noHit(row.map(w=>w*mid))))>target)low=mid;
  else high=mid
 }
 return (high+low)/2
}
const lambda=calibrate(60,k=>sum(rare.map((key,i)=>regionWeight(key,k)*rules.shares[i]/W[i])));
const alpha=calibrate(300,k=>rules.areas[k[3]]);
const matrix=[];
for(let zone=0;zone<9;zone++)for(let tier=0;tier<3;tier++){
 for(const [source,sizes] of [['normal',[3,4,5,'medical']],['rich',[3,4,5,'medical']],['vault',[4]]]){
  for(const variant of sizes)matrix.push({zone,tier,source,rich:source==='rich',size:variant==='medical'?3:variant,
   kind:source==='vault'?'vault':variant==='medical'?'medical':'living',seed:340800,tag:'test-'+matrix.length})
 }
}
assert.equal(matrix.length,243);
function checkPlan(ctx,p){
 const {kind,zone:z,tier:t,source,size:s}=ctx,i=['normal','rich','vault'].indexOf(source);
 const k=[kind,z,s,i],lo=i===2?2:s<4?0:Math.min(s-3,t);
 const B=i===2?1:1-(1-rules.rates[i])**(1/rules.baseN);
 const grades=[0,0,0,0,0],group=grades.map((n,g)=>large.filter(d=>g>=lo&&(t||g<4)&&rules.G[g]===d.grade&&regionWeight(d.id,k)));
 for(const [g,n] of rules.mix[i].entries()){
  const candidates=group.map((row,j)=>row.length?j:-1).filter(j=>j>=0);
  let to=candidates.filter(j=>j<=Math.max(lo,g)).at(-1)??candidates.find(j=>j<4);
  assert(to!=null);grades[to]+=n
 }
 const expected=new Map();
 for(const [g,rows] of group.entries()){
  const w=o=>rules.largeWeight[o.id]*regionWeight(o.id,k),total=sum(rows.map(w));
  for(const d of rows)expected.set(d.id,B*grades[g]*w(d)/total)
 }
 const r=rare.map((key,j)=>t?lambda*regionWeight(key,k)*rules.shares[j]/W[j]:0),u=t?alpha*rules.areas[i]:0;
 for(const [j,n] of r.entries())if(n)expected.set(rare[j],n);
 if(u)expected.set('exUltimateCurio',u);
 compare(p.B,B,'large');compare(p.R,sum(r),'rare');compare(p.u,u,'ultimate');
 compare(sum(p.large.map(x=>x.prob)),B,'large components');
 const all=[...p.large,...p.rare,...p.ultimate];
 assert.equal(all.length,expected.size);
 for(const o of all){
  const d=byKey.get(o.key);
  assert.equal(o.pool,d.pool);assert.equal(rules.G[o.grade],d.grade);
  assert.equal(d.w,o.turned?o.h:o.w);assert.equal(d.h,o.turned?o.w:o.h);
  assert(o.gx>=0&&o.gy>=0&&o.gx+o.w<=s&&o.gy+o.h<=s);
  if(kind==='medical'||s===5&&t===2)assert(o.gx>0||o.gy>0,'mandatory item overlap');
  compare(o.prob,expected.get(o.key),o.key);
  expected.delete(o.key)
 }
 assert.equal(expected.size,0)
}

// Compare drop branches with the historical writer, keeping grade, key of
// non-relic goods, units and counts. Only the ordinary relic identity may vary.
function replayOrdinary(scale){
 empty();
 const oldRandom=Math.random,totals={},groups={};
 let seed=908322,draws=0,samples=0,eye=0;
 Math.random=()=>{draws++;return (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296};
 for(const tier of [0,1,2])for(const md of [0,1,2])for(const type of ['normal','elite','boss','mimic']){
  const stats=groups[[tier,md,type]]={};worldTier=tier;mode=md;
  for(let i=0;i<90;i++){
   const zone=i%9;bonus.scavenger=i%2?4:0;
   const actor={x:p.x,y:p.y,zone,type,elite:type==='elite',boss:type==='boss'};
   drops=[];spoils(actor);samples++;
   check(drops.filter(o=>o.k==='coin').length===3,'coin split');
   for(const g of drops){
    const o=g.value;
    if(g.k==='coin'){stats.cash=(stats.cash||0)+o/scale;continue}
    const id=o.kind==='relic'?'relic':o.key,attr=id+'/'+o.grade;
    stats[attr]=(stats[attr]||0)+o.count;
    totals[o.kind]=(totals[o.kind]||0)+o.count;
    if(o.key==='voidEye')eye++;
    check(o.kind!=='treasure'&&(!o.kind||o.kind!=='relic'||tier||o.grade<4),'invalid enemy reward')
   }
  }
 }
 Math.random=oldRandom;
 return {groups,draws,totals,samples,eye}
}
const before=await economyTest(page=>page.evaluate(replayOrdinary,1),{history:true});
const after=await economyTest(page=>page.evaluate(replayOrdinary,1000));
assert.deepEqual(after.groups,before.groups,'ordinary monster outputs changed');
assert.equal(after.draws,before.draws);
assert.equal(after.eye,0);assert(before.eye>0);
console.log('T07 combat',after.samples,'drops',after.totals,'old voidEye',before.eye,'new',after.eye);

await economyTest(async page=>{
 const study=await page.evaluate(matrix=>{
  empty();
  const next=serial,hidden=JSON.stringify(exSearchLuck),orig=Math.random;
  let plans=[];
  try{
   Math.random=()=>{throw Error('planner changed global RNG')};
   for(const ctx of matrix){
    const plan=exTreasurePlan(ctx),maxed=exTreasurePlan({...ctx,luck:2,credit:1000});
    check(Math.abs(maxed.R-1.5*plan.R)<1e-12&&maxed.u===plan.u&&maxed.B===plan.B,'luck cap');
    const partial=exTreasurePlan({...ctx,luck:.2,credit:10});
    check(Math.abs(partial.R-1.35*plan.R)<1e-12&&partial.u===plan.u,'luck units');
    const x=exTreasureRoll(ctx),y=exTreasureRoll(ctx);
    check(JSON.stringify(x)===JSON.stringify(y),'unstable site stream');
    check(ctx.source==='vault'?x.primary?.grade>=2:x.extra===null,'conflict');
    plans.push(plan)
   }
   check(next===serial&&JSON.stringify(exSearchLuck)===hidden,'planning mutated state')
  }finally{Math.random=orig}
  const base={...matrix[0],tier:1,zone:7,size:4,kind:'living'};
  for(const kind of ['cargo','key','loose','corpse','cursed','tutorial','survey','liner','vault','bad']){
   const p=exTreasurePlan({...base,kind});check(!p.B&&!p.R&&!p.u,'wrong source '+kind)
  }
  for(const kind of exCfg('treasure').treasureSources)check(exTreasurePlan({...base,kind,size:3}).B>0,'excluded source '+kind);
  const full=exTreasurePlan({...base,occupied:[{gx:0,gy:0,w:4,h:4}]});
  check(!full.B&&!full.R&&!full.u,'full container');
  const fragmented=[];
  for(let i=0;i<16;i++)if((i%4+(i>>2))%2)fragmented.push({gx:i%4,gy:i>>2,w:1,h:1});
  const scattered=exTreasurePlan({...base,occupied:fragmented});
  check(!scattered.B&&!scattered.R&&scattered.u>0,'non-contiguous space accepted');
  const rotated=exTreasurePlan({...base,occupied:[{gx:0,gy:0,w:4,h:2},{gx:3,gy:2,w:1,h:2}]});
  const knight=rotated.large.find(o=>o.key==='exKnightStatue');
  check(knight?.turned&&knight.gx===0&&knight.gy===2&&knight.w===3&&knight.h===2,'rotation lost');
  const test=exTreasurePlan({...base,occupied:[{gx:0,gy:0,w:3,h:4}]});
  check(test.B>0&&test.large.every(o=>o.w===1&&o.grade>=1&&o.grade<=3)&&
   Math.abs(test.large.filter(o=>o.grade===3).reduce((s,o)=>s+o.prob,0)/test.B-.15)<1e-12,'missing quality fallback');
  const normal=relicPools.flat();
  check(!normal.includes('voidEye')&&normal.length===74,'ordinary catalogue');
  const freq=normal.map(k=>Array.from({length:9},(_,z)=>exTreasureWeight(k,z)));
  return {plans,normal,freq,calibration:exCfg('treasure').treasureCalibration}
 },matrix);
 const selected=new Set();
 for(const [i,p] of study.plans.entries()){
  checkPlan(matrix[i],p);
  for(const x of [...p.large,...p.rare,...p.ultimate])selected.add(x.key)
 }
 assert.equal(selected.size,40);
 assert.deepEqual(study.normal.slice().sort(),ordinary.map(d=>d.id).sort());
 for(const [i,key] of study.normal.entries())for(let z=0;z<9;z++)assert.equal(study.freq[i][z],regionWeight(key,['living',z,5]));
 compare(study.calibration.alpha,alpha,'alpha');compare(study.calibration.lambda,lambda,'lambda');
 W.forEach((w,i)=>compare(w,study.calibration.W[i],'W'));
 console.log('T07 legality',{groups:matrix.length,reachable:selected.size,normal:ordinary.length,W,lambda,alpha});
 const layout=await page.evaluate(rows=>{
  empty();modeChoice=0;unlockedWorldTier=worldTierChoice=1;
  const result=[];
  for(const [form,size,prefer,seed] of rows){
   const m=exMapPrepare({form,size,prefer,seed,bonus:false});
   result.push([m.form,m.size,m.prefer,m.seed,m.sites.map(s=>[s.kind,s.z,s.size,Number(s.rich)])])
  }
  return result
 },maps);
 for(const [i,m] of maps.entries())assert.deepEqual(layout[i],m,'map changed '+m[3]);
 console.log('T07 replayed',layout.length,'maps, seeds',maps[0][3],maps.at(-1)[3]);
 const real=await page.evaluate(()=>{
  let boxes=0,loot=0,medical=0,royal=0,mapCount=0,orderSites=0;
  for(const form of ['river','lake','canyon','wild'])for(const size of ['small','medium','large'])for(const t of [0,1,2]){
   empty();modeChoice=t;worldTierChoice=unlockedWorldTier=t;
   exProfile.cargo.pick='relic';
   const m=exMapPrepare({form,size,seed:340800+mapCount,prefer:mapCount%9,bonus:false});
   check(!m.lootVersion&&startExpedition(),'departure '+m.seed);
   check(m.lootVersion===1&&!chests.some(b=>b.exPlace==='mural'),'legacy reward stacked '+m.seed);
   check(m.lootState.orderTag&&trip.ex.cargo.code==='relic','order missing');
   for(const q of m.sites){
    const b=chests.find(o=>o.exPlace===q.tag),meta=b?.exSearch;
    check(b?.items.length&&b.total===b.items.length&&meta.purpose===q.kind,'site '+q.tag);
    if(m.lootState.orderTag===q.tag){
     check(q.z===trip.ex.cargo.zone&&meta.order.some(id=>meta.slots[id].earn),'no ordinary slot');
     orderSites++
    }
    check(!!meta.site===exCfg('treasure').treasureSources.includes(q.kind),'source mismatch');
    if(q.kind==='medical'){
     check(b.items.some(o=>o.key==='bottle'&&meta.slots[o.id].fixed),'medical');medical++
    }
    if(q.kind==='key')check(b.total===1&&b.items[0].key==='exKey','key missing');
    if(q.kind==='corpse')check(b.items.some(o=>o.kind==='gear')&&!meta.site,'corpse changed');
    if(t===2&&q.size===5&&meta.site){
     check(b.items.some(o=>o.grade===3&&o.kind==='material'&&meta.slots[o.id].fixed),'royal');royal++
    }
    const dedicated=b.items.filter(o=>meta.slots[o.id].treasure);
    check(dedicated.length<=1,'multiple treasure slots');
    for(const o of b.items){
     check(fits(b.items,o,o.gx,o.gy,b.size,b.size),'overlap');
     if(meta.slots[o.id].treasure)check(o.grade<4||t>0,'tier I mythic');
     else if(Econ.meta(o.key)?.relic)check(Econ.meta(o.key).relic.pool==='常规收藏品','unauthorised reward')
    }
    boxes++;loot+=dedicated.length
   }
   check(replay().level.route.exMap.lootState.seed===m.lootState.seed,'unreadable map '+m.seed);
   mapCount++
  }
  return {mapCount,boxes,loot,medical,royal,orderSites}
 });
 console.log('T07 live expedition',real);

 const forced=await page.evaluate(matrix=>{
  empty();unlockedWorldTier=worldTierChoice=2;
  exMapPrepare({form:'river',size:'medium',prefer:2,seed:340629,bonus:false});startExpedition();
  const state=route.exMap.lootState,initial=exTreasureUnit;
  const keys=new Set();let packed=0,solo=0;
  try{
   // Iterate the actual interval of each possible reward. Test-only draws
   // drive the real packer; seeds outside this page retain their own stream.
   state.credit=state.luck=0;
   for(const ctx of matrix){
    if(ctx.kind==='vault')continue;
    state.tier=worldTier=ctx.tier;
    const site={x:p.x,y:p.y,z:ctx.zone,size:ctx.size,rich:ctx.rich,kind:ctx.kind,tag:ctx.tag};
    const plan=exTreasurePlan(ctx);
    let edge=0;
    for(const row of [...plan.ultimate,...plan.rare,...plan.large]){
     const sample=edge+row.prob/2;edge+=row.prob;
     if(keys.has(row.key)&&!(ctx.kind==='medical'||ctx.tier===2&&ctx.size===5))continue;
     exTreasureUnit=(seed,tag,lane)=>tag===site.tag?sample:initial(seed,tag,lane);
     const b=exSearchSpawn(site),info=b.exSearch;
     const prize=b.items.filter(o=>info.slots[o.id].treasure);
     check(prize.length===1&&prize[0].key===row.key,'unreachable '+row.key);
     const o=prize[0],slot=info.slots[o.id],prior=JSON.stringify(exSearchLuck);
     check(slot.fixed&&!slot.earn&&!slot.supply&&!o.known,'unlocked prize');
     check(b.items.every(v=>fits(b.items,v,v.gx,v.gy,b.size,b.size)),'overlap '+row.key);
     if(ctx.kind==='medical')check(b.items.find(v=>v.key==='bottle'&&!info.slots[v.id].earn),'bottle replaced');
     if(ctx.tier===2&&ctx.size===5)check(b.items.find(v=>v.grade===3&&v.kind==='material'&&info.slots[v.id].fixed),'royal lost');
     if(o.w*o.h===b.size*b.size){check(b.total===1,'full footprint has extra loot');solo++}
     exSearchLock(b,o);exSearchDiscover(b,o);
     check(slot.seconds>0&&o.key===row.key&&JSON.stringify(exSearchLuck)===prior,'reroll or hidden credit consumed');
     keys.add(row.key);packed++;
     chests.pop();trip.ex.treasureLog.pop()
    }
   }
  }finally{exTreasureUnit=initial}
  check(keys.size===40&&solo>0,'physical rewards incomplete');
  return {packed,unique:keys.size,solo}
 },matrix);
 console.log('T07 directed placements',forced);

 const progress=await page.evaluate(()=>{
  empty();worldTierChoice=unlockedWorldTier=1;
  const m=exMapPrepare({form:'river',size:'medium',prefer:2,seed:340629,bonus:false});
  const site=m.sites.find(s=>s.kind==='production'),initial=exTreasureUnit;
  try{
   exTreasureUnit=(seed,tag,lane)=>tag===site.tag?0:initial(seed,tag,lane);
   startExpedition()
  }finally{exTreasureUnit=initial}
  const b=chests.find(x=>x.exPlace===site.tag),o=b.items.find(x=>x.key==='exUltimateCurio');
  check(o&&exSearchNext(b)===o,'directed first slot');
  visit(b);uncover();exSearchBegin(b);exSearchTick(.05);
  const tile=el('exScanGrid').querySelector('[data-item="'+o.id+'"]');
  check(tile?.classList.contains('unknown')&&!tile.innerHTML.includes(o.name)&&!tile.querySelector('canvas'),'preview leaked');
  exSearchStop();
  check(o.progress>0&&!o.known&&saveGame({verify:true}),'interrupted scan');
  const saved=replay();
  const corrupt=fn=>{
   const s=structuredClone(saved),target=s.level.chests.find(x=>x.exPlace===site.tag);
   fn(target,target.exSearch.slots[o.id]);let caught=false;
   try{decodeProgress(JSON.stringify(s))}catch{caught=true}
   check(caught,'invalid item passed decoder')
  };
  corrupt((b,s)=>s.earn=true);corrupt((b,s)=>s.treasure.turned=!s.treasure.turned);
  corrupt(b=>b.exSearch.site.zone=(site.z+1)%9);corrupt(b=>b.items=b.items.filter(it=>it.id!==o.id));
  return {id:o.id,tag:b.exPlace,elapsed:o.progress}
 });
 await page.reload();
 await page.evaluate(({id,tag,elapsed})=>{
  leavePanel();
  const b=chests.find(x=>x.exPlace===tag),o=b.items.find(x=>x.id===id);
  check(o.progress===elapsed&&o.key==='exUltimateCurio'&&!o.known,'changed on reload');
  visit(b);uncover();exSearchBegin(b);exSearchTick(20);
  check(o.known&&trip.ex.treasureLog.find(x=>x.id===id).seen,'unrevealed');
  exScanTake();exSearchStop();
  check(p.bag.some(y=>y.id===id)&&trip.ex.treasureLog.find(x=>x.id===id).taken,'not marked taken');
  const s=replay();
  check(s.hero.bag.filter(y=>y.id===id).length===1&&!s.level.chests.find(q=>q.exPlace===tag).items.some(y=>y.id===id),'cloned')
 },progress);
 console.log('T07 lock / reload / take',progress);
 const other=await page.evaluate(()=>{
  let eventsChecked=0,abyssRewards=0;
  for(const t of [0,1,2]){
   empty();worldTierChoice=unlockedWorldTier=t;
   check(story.stage==='S0','intro skipped');
   exMapPrepare({form:'river',size:'medium',prefer:2,seed:340629,bonus:false});
   startExpedition();
   activeEvent=events.find(e=>e.kind==='cursed');
   const count=chests.length;
   eventCommand('cursedOpen');
   const b=chests.at(-1);
   check(chests.length===count+1&&b.exSearch.purpose==='cursed'&&!b.exSearch.site,'cursed turned into vault');
   check(b.items.some(o=>o.kind==='relic'&&o.grade>=2)&&b.items.some(o=>o.kind==='rune'),'event rewards missing');
   check(b.items.every(o=>!Econ.meta(o.key)?.relic||Econ.meta(o.key).relic.pool==='常规收藏品'),'special event relic');
   check(b.items.every(o=>b.exSearch.slots[o.id].fixed)&&replay().level.chests.at(-1).total===b.total,'event persistence');
   leavePanel();dock();exAction('ex-home');
   check(home&&story.stage==='S4'&&pendingStoryQueue.join()==='S3A,S4'&&replay().story.stage==='S4','first return story');
   eventsChecked++;
  }
  for(const fl of [5,10,15]){
   empty();startAbyss();abyssSpawnFloor(fl);
   const saved=Math.random;
   try{
    Math.random=()=>.1;
    settleAbyssFloor();settleAbyssFloor()
   }finally{Math.random=saved}
   const loot=abyss.pot.items,grade=fl===5?3:4;
   check(loot.length===2&&loot[0].kind==='gear'&&loot[1].grade===grade&&
    Econ.meta(loot[1].key).relic?.pool==='常规收藏品','abyss reward '+fl);
   abyssRewards++
  }
  return {eventsChecked,abyssRewards}
 });
 console.log('T07 cursed, first return and abyss',other);
});
