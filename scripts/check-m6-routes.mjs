// G24. Replay archived M5 inputs in three isolated clients. Neither the
// historical driver nor its archive is modified by this test.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {beforeM6Test,m6Test,baselineM6} from './m6-fixture.mjs';
import {exercise} from './check-economy-routes.mjs';

const root='../docs/reviews/C3-M6/',out=root+'part3/routes/';
const quick=process.argv.includes('--quick');
function write(name,data){
 if(quick)return;
 mkdirSync(out,{recursive:true});
 writeFileSync(out+name+'.json',JSON.stringify(data,null,2)+'\n')
}
const archive=readFileSync('../docs/reviews/C3-M5/part3/balance/routes.json');
const {rows:history}=JSON.parse(archive);
const baseline=JSON.parse(readFileSync(root+'baseline/summary.json'));
assert.equal(baseline.ref,baselineM6);
assert.equal(createHash('sha256').update(archive).digest('hex'),baseline.routes.sha256);
assert.equal(history.length,136);
const names=[...new Set(history.map(r=>r.options.name))];
const cases=quick?names.map(name=>history.find(r=>r.options.name===name)):history;

// Only expose the existing eight-direction nav path to the sampler. The M4
// optional post-run smith purchase belongs to a separate budget check.
function instrument(){
 let source=exercise.toString();
 function inject(anchor,replacement){
  assert.equal(source.split(anchor).length,2,'route driver changed: '+anchor);
  source=source.replace(anchor,replacement)
 }
 inject('path.reverse();','path.reverse();if(prevCell[t]!==-1)samplePath([...path,b],row,nights);');
 inject('if(testUpgrade){','if(false){');
 return 'window.routeExercise='+source
}
function install(){
 step=()=>{};
 window.samplePath=(path,row,nights)=>{
  if(!trip.ex.ground)return;
  const start={x:p.x,y:p.y},blade=p.gear[0],guard=bonus.goldGuard,sign=services.divination,rng=Math.random;
  // Gold cosmetics consume random numbers. Keep the driver's per-chest and
  // per-kill streams intact, even on the full-rate sensitivity pass.
  let state=route.exMap.seed;
  Math.random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  try{
   if(trace.full){
    p.gear[0]={...blade,type:0,runes:['runeGreed','runeGreed']};
    bonus.goldGuard=4;services.divination={...DB.byCode('divination_pool','star_coin')}
   }
   check(m6BonusBp()===(trace.full?m6Config().capBp:0),'ground boost');
   let time=nights.reduce((s,n)=>s+n.total,0)+row.travel+row.fight+row.search;
   for(const q of path){
    const a={x:p.x,y:p.y},duration=range(a,q)/(H.speed*terrainRate(q));
    const n=Math.ceil(duration*60);
    for(let i=1;i<=n;i++){
     p.x=a.x+(q.x-a.x)*i/n;p.y=a.y+(q.y-a.y)*i/n;
     const g=trip.ex.ground,old=g.picked,bonusBefore=g.bonus;
     m6GroundUpdate(duration/n);time+=duration/n;
     if(g.picked!==old){
      const t=+time.toFixed(3),earned=g.picked+g.bonus;
      const supplies=p.bag.filter(o=>['home','flash'].includes(o.key)).map(o=>[o.key,o.count]);
      trace.income.push({night:cycle,t,base:g.picked-old,bonus:g.bonus-bonusBefore,wallet:p.gold,supplies});
      for(const amount of [18000,26000,28000])if(earned>=amount)trace.threshold[amount]??={t,supplies}
     }
    }
   }
  }finally{
   visit(start);p.gear[0]=blade;bonus.goldGuard=guard;services.divination=sign;Math.random=rng
  }
 }
}
function attempt({options,version}){
 window.trace={full:version==='full',income:[],threshold:{18000:null,26000:null,28000:null}};
 const {layout,nights,metrics,result}=routeExercise({options,candidate:true});
 const r=exProfile.last,cash=campGold(),ground=r.ground||null;
 check(result==='extract'&&cash===metrics.cash&&cash===r.cashDelta,'settlement');
 if(version!=='3502'){
  check(r.goldRules===1&&metrics.combatCash===0&&ground&&m6GroundReportValid(ground),'gold rules');
  check(ground.picked+ground.bonus===trace.income.reduce((s,i)=>s+i.base+i.bonus,0),'ground rollup');
  check(cash===ground.picked+ground.bonus+r.sales-r.cashFlow.paid-r.cashFlow.discarded,'wallet')
 }
 // Only sell fresh, identified, non-special collectibles already in the bag.
 // Shipped goods, equipped items and starting supplies stay out of receipts.
 const fresh=new Set(r.retained.filter(o=>o.fresh===o.count).map(o=>o.itemId));
 const saleItems=p.bag.filter(o=>fresh.has(o.id)&&o.known&&!o.locked&&!Econ.special(o.key)&&
  (o.kind==='relic'||Econ.meta(o.key)?.relic?.large));
 const sold=[];
 if(saleItems.length){
  leavePanel();panel('merchant');
  for(const o of saleItems){
   const quote=price(o),before=campGold(),item=exDescribe(o);
   const ok=commitEconomySale([o],quote),paid=campGold()-before;
   check(paid===(ok?quote:0),'camp receipt');
   sold.push({...item,ok,paid})
  }
  leavePanel();replay()
 }
 const actual=campGold()-cash;
 check(actual===sold.reduce((s,o)=>s+o.paid,0),'sale rollup');
 const unsold=r.retained.filter(o=>o.key!=='coin'&&o.fresh&&!sold.some(v=>v.ok&&v.itemId===o.itemId))
  .reduce((s,o)=>s+Econ.ratio(o.value,o.fresh,o.count),0);
 return {options,version,layout,nights,result,seconds:metrics.elapsedSeconds,net:r.net,cash,
  sold,actual,available:cash+actual,unsold,special:metrics.jackpot,shipped:r.shipped,fees:r.fees,
  loss:r.loss,held:r.heldValue,combatCash:metrics.combatCash,rewards:r.rewards,flow:r.cashFlow,
  ground,income:trace.income,threshold:trace.threshold}
}
const digest=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
async function run(version){
 const test=version==='3502'?beforeM6Test:m6Test;
 const rows=await test(async page=>{
  await page.evaluate(install);
  await page.evaluate(instrument());
  const rows=[];
  for(const {options,metrics} of cases){
   if(quick)console.log('G24 smoke',version,options.name,options.seed);
   let row;
   try{row=await page.evaluate(attempt,{options,version})}
   catch(e){console.error(version,options);throw e}
   if(version==='3502')assert.deepEqual([row.cash,row.net,row.seconds],[metrics.cash,metrics.net,metrics.elapsedSeconds]);
   row.layout=digest(row.layout);
   rows.push(row);
   if(rows.length%12===0){
    console.log('G24',version,rows.length);
    write(version,{complete:false,rows})
   }
  }
  return rows
 });
 write(version,{complete:true,rows});return rows
}
const variants=['3502','plain','full'];
const results=await Promise.all(variants.map(run));
for(const [i,r] of results[0].entries()){
 const plain=results[1][i],full=results[2][i];
 assert.equal(r.layout,plain.layout);assert.equal(plain.layout,full.layout);
 assert.equal(plain.ground.picked,full.ground.picked);
 assert.equal(plain.ground.bonus,0);
 assert.equal(full.ground.bonus,full.ground.picked/2);
}
console.log('G24 paired routes',cases.length,'×',variants.length)
