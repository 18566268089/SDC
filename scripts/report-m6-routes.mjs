// G24. Independent checks on the raw JSON, with nearest-rank percentiles.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
const out='../docs/reviews/C3-M6/part3/routes/';
const read=name=>JSON.parse(readFileSync(out+name+'.json'));
const save=(name,data)=>writeFileSync(out+name+'.json',JSON.stringify(data,null,1)+'\n');
const hash=name=>createHash('sha256').update(readFileSync(out+name+'.json')).digest('hex');
const sum=values=>values.reduce((s,x)=>s+x,0);
function dist(values){
 const v=values.filter(Number.isFinite).sort((a,b)=>a-b),n=v.length;
 const rank=p=>v[Math.ceil(p*n)-1]??null;
 return {n,zero:v.filter(x=>!x).length,p10:rank(.1),p50:rank(.5),p90:rank(.9)}
}
function group(rows,key,fn){
 return Object.fromEntries(Object.entries(Object.groupBy(rows,key)).map(([k,v])=>[k,fn(v)]))
}
const versions=['3502','plain','full'],forms=['river','lake','canyon','wild'];
const historical=JSON.parse(readFileSync('../docs/reviews/C3-M5/part3/balance/routes.json')).rows;
const runs=versions.map(version=>{
 const data=read(version);
 assert.equal(data.complete,true);assert.equal(data.rows.length,136);
 return data.rows
});
const changedTiming=[],missed=[],shipmentChanges=[];
for(const [i,h] of historical.entries()){
 const [old,plain,full]=runs.map(rows=>rows[i]);
 assert.deepEqual([old.cash,old.net,old.seconds],[h.metrics.cash,h.metrics.net,h.metrics.elapsedSeconds]);
 for(const r of [old,plain,full]){
  assert.deepEqual(r.options,h.options);
  assert.equal(r.result,'extract');assert.equal(r.layout,old.layout);
  assert.equal(sum(r.nights.map(n=>n.walkFallback)),0);
  assert.equal(r.actual,sum(r.sold.filter(o=>o.ok).map(o=>o.value)));
  assert.equal(r.available,r.cash+r.actual);
  assert.equal(r.net,r.available+r.unsold+sum(r.shipped.map(s=>s.value))+sum(r.rewards.map(s=>s.value))-sum(r.rewards.filter(s=>s.key==='coin'&&!s.pending).map(s=>s.value)));
  if(r.ground){
   assert.equal(r.combatCash,0);assert.equal(r.ground.picked,sum(r.income.map(o=>o.base)));
   assert.equal(r.ground.bonus,sum(r.income.map(o=>o.bonus)));
   assert.equal(r.cash,r.ground.picked+r.ground.bonus-r.flow.paid-r.flow.discarded);
   assert.equal(r.flow.debug,0)
  }
 }
 assert.equal(plain.ground.bonus,0);assert.equal(full.ground.bonus,full.ground.picked/2);
 assert.equal(plain.ground.picked,full.ground.picked);
 const key=h.options.name+'/'+h.options.seed;
 if(old.seconds!==plain.seconds)changedTiming.push(key);
 if(!plain.ground.picked)missed.push(key);
 if(plain.fees!==full.fees)shipmentChanges.push(key)
}
function archiveSummary(rows){
 const d=fn=>dist(rows.map(fn));
 return {size:rows[0].options.size,tier:rows[0].options.tier,n:rows.length,
  seconds:d(r=>r.seconds),base:d(r=>r.ground?.picked),bonus:d(r=>r.ground?.bonus),cash:d(r=>r.cash),
  sale:d(r=>r.actual),failures:sum(rows.map(r=>r.sold.filter(s=>!s.ok).length)),afterSale:d(r=>r.available),
  unsold:d(r=>r.unsold),shipped:d(r=>sum(r.shipped.map(o=>o.value))),fees:d(r=>r.fees),loss:d(r=>r.loss),
  special:d(r=>r.special),net:d(r=>r.net),netRate:d(r=>Math.round(60*r.net/r.seconds)),
  firstSeconds:Object.fromEntries([18000,26000,28000].map(k=>[k,d(r=>r.threshold[k]?.t)]))}
}
const archived=Object.fromEntries(versions.map((v,i)=>[v,{
 sha256:hash(v),groups:group(runs[i],r=>r.options.name,archiveSummary)
}]));
function pilotSummary(rows){
 const done=rows.filter(r=>r.result!=='unfinished');
 const d=fn=>dist(done.map(fn));
 const seconds=sum(rows.map(r=>r.seconds));
 return {n:rows.length,death:done.filter(r=>r.result==='death').length,extract:done.filter(r=>r.result==='extract').length,
  incomplete:rows.length-done.length,fieldSales:rows.filter(r=>r.fieldSale>0).length,
  seekDeath:rows.filter(r=>r.phase==='seekDeath').length,advanced:rows.filter(r=>r.deep).length,
  campSales:rows.filter(r=>r.campSale>0).length,arrivals:rows.filter(r=>r.arrived).length,
  time:dist(rows.map(r=>r.seconds)),netRate:d(r=>r.netRate),cashRate:d(r=>r.cashRate),
  weightedNetRate:Math.round(sum(done.map(r=>r.net))*60/seconds),
  weightedCashRate:Math.round(sum(done.map(r=>r.final-(r.initial||0)))*60/seconds),
  net:d(r=>r.net),delta:d(r=>r.final-(r.initial||0)),ground:d(r=>r.ground.picked),
  unsold:d(r=>r.unsold),loss:d(r=>r.loss),redeemed:d(r=>r.redeemed||0),
  negative:done.filter(o=>o.net<0).length,zeroSeeds:done.filter(o=>o.net===0).map(o=>o.options.seed),
  unfinishedSeeds:rows.filter(o=>o.result==='unfinished').map(o=>o.options.seed)}
}
function pairSummary(rows){
 const d=fn=>dist(rows.map(fn));
 const byPlan={};
 for(let i=0;i<3;i++){
  const rate=(p,delay=0)=>Math.round(60*p.trials[i].net/(p.trials[i].seconds+delay));
  byPlan[['sellDie','sellExit','direct'][i]]={
   extract:rows.filter(p=>p.trials[i].result==='extract').length,
   cashRate:d(p=>p.trials[i].cashRate),netRate:d(p=>rate(p)),with10s:d(p=>rate(p,10)),
   weightedNetRate:Math.round(sum(rows.map(p=>p.trials[i].net))*60/sum(rows.map(p=>p.trials[i].seconds))),
   deathMinusThis:d(p=>p.trials[0].netRate-rate(p)),deathHigher:rows.filter(p=>p.trials[0].netRate>rate(p)).length}
 }
 return {n:rows.length,byPlan}
}
const summary={},detail={};
for(const prefix of ['','repeat-','paid-','equipped-']){
 const label=prefix?prefix.slice(0,-1):'first';
 const names=forms.map(f=>prefix+'pilot-'+f),files=names.map(read),rows=files.flatMap(f=>f.rows);
 const pairs=read(prefix+'pilot-pairs');
 assert.deepEqual(pairs,files.flatMap(f=>f.pairs));
 for(const r of rows){
  if(r.result==='unfinished')continue;
  assert.equal(r.tier,1);assert.ok(r.ready);
  assert.equal(r.net,r.final-(r.initial||0)+r.unsold+(r.reward||0));
  assert.equal(r.flow.debug,0);
  assert.equal(r.ground.picked,sum(r.income.map(i=>i.base)));
  assert.equal(r.cashDelta,r.ground.picked+r.fieldSale-r.flow.paid-r.flow.discarded);
  assert.equal(r.final,(r.initial||0)+r.cashDelta+r.campSale-(r.redeemed||0));
  assert.equal(r.campSale+r.fieldSale,sum(r.receipts.map(o=>o.paid)));
  assert.equal(r.held,r.redeemed||0);
  if(r.scenario==='absent')assert.equal(r.fieldSale,0);
  if(r.plan==='goldDie')assert.equal(r.fieldSale+r.campSale,0);
  if(r.scenario==='near'){
   const candidates=files.flatMap(f=>f.selection).find(o=>o.sample[0].seed===r.options.seed)?.sample;
   assert.equal(candidates?.length,12);
   assert.equal(r.vendorDistance,Math.min(...candidates.map(o=>o.distance)))
  }
 }
 for(const p of pairs){
  for(const trial of p.trials){
   const row=rows.find(r=>r.options.seed===p.seed&&r.plan===trial.plan&&r.scenario===p.scenario);
   assert.equal(trial.net,row.net);assert.equal(trial.seconds,row.seconds);
   if(trial.plan!=='direct')assert.equal(row.fieldSale,p.sale)
  }
 }
 const total=group(rows,r=>r.scenario+'/'+r.plan,pilotSummary);
 const matched=group(pairs.filter(p=>p.complete),p=>p.scenario,pairSummary);
 const goldVsDirect=group(rows.filter(r=>r.plan==='goldDie'),r=>r.scenario,list=>{
  const delta=list.map(r=>{
   const other=rows.find(o=>o.scenario===r.scenario&&o.options.seed===r.options.seed&&o.plan==='direct');
   assert.ok(other);
   return r.netRate-other.netRate
  });
  return {attempts:list.length,higher:delta.filter(x=>x>0).length,difference:dist(delta)}
 });
 if(label==='paid'){
  assert.deepEqual(pairs.map(p=>[p.seed,p.sale]),read('pilot-pairs').filter(p=>p.scenario==='natural').map(p=>[p.seed,p.sale]));
  assert.ok(rows.every(r=>r.initial===60900&&r.redeemed===(r.result==='death'?60900:0)))
 }
 if(label==='equipped'){
  assert.equal(rows.length,24);
  assert.equal(new Set(rows.filter(r=>r.plan==='deep').map(r=>r.options.form+'/'+r.options.size)).size,12);
  assert.ok(rows.every(r=>!r.deep||r.earned>=1&&r.spent===1))
 }
 summary[label]={n:rows.length,pairs:pairs.length,hashes:Object.fromEntries(names.map(n=>[n,hash(n)])),total,matched,goldVsDirect};
 detail[label]=group(rows,r=>[r.scenario,r.plan,r.options.size,r.tier,r.result].join('/'),pilotSummary);
 console.log(label,rows.length,pairs.length);
 for(const [k,v] of Object.entries(matched)){
  console.log(k,v.n,Object.values(v.byPlan).map(g=>g.netRate.p50),Object.values(v.byPlan).map(g=>g.weightedNetRate))
 }
}
assert.ok(summary.first.matched.natural.n>=30&&summary.repeat.matched.natural.n>=30&&summary.repeat.matched.near.n>=30);
save('summary',{archived,changedTiming,missed,shipmentChanges,pilot:summary});
save('pilot-by-size-result',detail)
