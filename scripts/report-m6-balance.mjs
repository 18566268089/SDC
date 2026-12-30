// G24. Pure reader: use committed wallet movements, not the game's estimate.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const dir=process.env.SDC_M6_REPORT||'../docs/reviews/C3-M6/part3';
const read=file=>JSON.parse(readFileSync(dir+'/'+file+'.json','utf8'));
const base=read('../baseline/summary');
for(const [file,expected] of Object.entries(base.hashes)){
 const data=execFileSync('git',['show',base.ref+':docs/'+file],{maxBuffer:24e6});
 assert.equal(createHash('sha256').update(data).digest('hex'),expected,file)
}
const sum=a=>a.reduce((v,n)=>v+n,0);
function pct(a){
 const sorted=a.slice().sort((a,b)=>a-b);
 return [.1,.5,.9].map(p=>sorted[Math.ceil(p*sorted.length)-1]??null)
}
const group=(rows,by,calc)=>Object.fromEntries(Object.entries(Object.groupBy(rows,by)).map(([k,v])=>[k,calc(v)]));
const sales=(r,kind)=>sum(r.ops.filter(o=>o.kind===kind).map(o=>o.delta));
const count=(a,fn)=>a.filter(fn).length;
const scenarios=[],roles=['new','relief','growth','endgame'];
let movements=0,transactions=0;
for(const [groupId,role] of roles.entries())for(let index=0;index<10;index++){
 const trials=read('campaign/'+role+'-'+index);
 assert.equal(trials.length,7);
 assert.equal(new Set(trials.map(t=>t.variant)).size,7);
 for(const t of trials){
  assert.equal(t.index,index);assert.equal(t.group,groupId);assert.equal(t.rows.length,30);
  let balance=t.initial;
  for(const [i,r] of t.rows.entries()){
   const ref=trials[0].rows[i];
   for(const k of ['seed','size','form','die','base','first','tier'])assert.equal(r[k],ref[k],k+' '+r.seed);
   assert.deepEqual(r.stops,ref.stops);
   assert.equal(r.seed,t.start+i+1);
   assert.equal(r.before,balance);
   for(const op of r.ops){
    movements++;balance+=op.delta;assert.ok(balance>=0&&Number.isSafeInteger(balance));
    if(op.kind==='sales'){
     transactions++;assert.equal(op.delta,sum(op.lines.map(l=>l[3])));
     assert.ok(op.lines.every(l=>!l[4]))
    }
   }
   assert.equal(r.after,balance);assert.equal(r.base+r.bonus,sales(r,'ground'))
  }
  scenarios.push({...t,role})
 }
}
function profile(trials){
 const rows=trials.flatMap(t=>t.rows),ops=rows.flatMap(r=>r.ops);
 const net=t=>t.rows.at(-1).after-t.initial;
 const asset=t=>t.rows.at(-1).asset-t.startAsset;
 const totals=kind=>pct(trials.map(t=>sum(t.rows.map(r=>sales(r,kind)))));
 const first=key=>trials.map(t=>t.rows.find(r=>r[key])?.day??null);
 const exceptional=t=>sum(t.rows.at(-1).exceptional.map(o=>o[1]));
 const split=rs=>({n:rs.length,zero:count(rs,r=>!r.base&&!sales(r,'sales')),receipt:pct(rs.map(r=>r.base+r.bonus+sales(r,'sales'))),
  ground:pct(rs.map(r=>r.base)),net:pct(rs.map(r=>r.after-r.before)),seedsWithoutGround:rs.filter(r=>!r.base).map(r=>r.seed)});
 return {n:trials.length,wallet:pct(trials.map(net)),assets:pct(trials.map(asset)),
  assetsExcludingGiftsAndSpecial:pct(trials.map(t=>asset(t)-exceptional(t))),positive:count(trials,t=>net(t)>0),
  heldAtEnd:pct(trials.map(t=>t.rows.at(-1).held)),overflow:count(rows,r=>r.overflow>0),noSpace:count(rows,r=>r.full!==null),
  daysToWeapon:first('weapon'),daysToSet:first('fullSet'),early:count(first('weapon'),v=>v&&v<=3),
  equippedAtEnd:count(trials,t=>t.rows.at(-1).weapon),setAtEnd:count(trials,t=>t.rows.at(-1).fullSet),
  paidSupply:count(ops,o=>o.kind==='supply'&&o.state==='paid'),sales:totals('sales'),redeem:totals('redeem'),ground:totals('ground'),
  aid:sum(rows.map(r=>r.aid)),meanSeconds:sum(rows.map(r=>r.seconds))/rows.length,
  operations:group(ops,o=>o.kind,a=>({n:a.length,total:sum(a.map(o=>o.delta)),states:group(a,o=>o.state,g=>g.length)})),
  outcomes:group(rows,r=>r.size+'-T'+(r.tier+1)+'-'+(r.die?'death':'extract'),split)}
}
const result={baseline:{ref:base.ref,hashes:Object.keys(base.hashes).length},trips:scenarios.length*30,movements,transactions,
 profiles:group(scenarios,t=>t.role,ts=>group(ts,t=>t.variant,profile))};
const routes=read('supply/trips');
assert.equal(routes.length,480);
result.supplies=group(routes,r=>r.style,rs=>group(rs,r=>r.size,g=>{
 const eligible=r=>r.style==='rush'?r.stops.length===1:r.style==='deep'?r.rich>0&&r.regions>r.districts/2:r.regions>=2&&r.stops.length===3;
 assert.ok(g.every(eligible));
 return {n:g.length,ground:pct(g.map(r=>r.base)),zero:count(g,r=>!r.base),seconds:pct(g.map(r=>r.seconds)),
  thresholds:[18000,26000,28000].map(v=>({v,n:count(g,r=>!!r.hits[v]),time:pct(g.filter(r=>r.hits[v]).map(r=>r.hits[v].s))}))}
}));
const modes=read('modes/cases');
assert.equal(modes.length,144);
for(const r of modes){
 assert.equal(r.direct,0);
 assert.equal(r.repeat,sum(r.lootRows.filter(o=>o.sold&&!o.gift).map(o=>o.quote)));
 if(r.scenario==='rushFirst')assert.equal(r.repeat,0)
}
result.modes=group(modes,r=>r.scenario+'-'+r.tier,g=>({n:g.length,
 gross:pct(g.map(r=>r.sale)),repeat:pct(g.map(r=>r.repeat)),gifts:pct(g.map(r=>r.oneTime)),rate:pct(g.map(r=>r.rate))}));
writeFileSync(dir+'/summary.json',JSON.stringify(result,null,2)+'\n');
console.log(result.baseline,'trips',result.trips,'entries',movements,'sales',transactions);
for(const role of roles){
 const v=result.profiles[role],r=v['middle-need'];
 console.log(role,'median net in source order',Object.values(v).map(q=>q.wallet[1]).join(),
  'need: recovery by 3, final set, supplies, gross sales, asset, overflow',r.early,r.setAtEnd,r.paidSupply,r.sales[1],r.assets[1],r.overflow)
}
