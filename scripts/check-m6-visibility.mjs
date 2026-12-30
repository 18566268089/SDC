// G24. Observe ordinary route ticks, without showing any gold locations to the planner.
// "Visible" means projected onto the unobstructed play viewport; this does not
// measure what a person notices. Never change the pickup radius or award money.
import assert from 'node:assert/strict';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {m6Test} from './m6-fixture.mjs';
import {installJourney} from './m6-journey.mjs';
const root=process.env.SDC_M6_REPORT||'../docs/reviews/C3-M6/part3';
const ref=JSON.parse(readFileSync(root+'/supply/trips.json')).filter(r=>r.style==='normal');
assert.equal(ref.length,120);
const out=root+'/visibility',rows=[];
mkdirSync(out,{recursive:true});
await m6Test(async page=>{
 await page.evaluate(installJourney);
 for(const [index,r] of ref.entries()){
  const i=index%10;
  const row=await page.evaluate(opts=>{
   seedRun(opts.seed);empty();resetInput();modeChoice=unlockedWorldTier=worldTierChoice=0;
   exMapPrepare(opts);startExpeditionNow();
   const entries=m6GroundViews().map(q=>({q,large:q.large,value:q.value,id:q.m6Id,
    distance:Infinity,visible:false,within:false,clear:false,clear140:false}));
   const update=m6GroundUpdate;
   m6GroundUpdate=dt=>{
    const center=exSearchState?exScanCenter:320;
    const dx=round(clamp(center-p.x,2*center-W,0)),dy=round(travelCameraY());
    for(const a of entries){
     const q=a.q;if(q.gone)continue;
     const d=range(p,q);a.distance=Math.min(d,a.distance);
     if(d<92)a.within=true;
     if(d<140&&m6GroundReach(q)){a.clear140=true;if(d<92)a.clear=true}
     if(!a.visible&&q.x+dx>=0&&q.x+dx<2*center&&q.y+dy>=0&&q.y+dy<360&&exTrialVisible(q)&&inSight(q))a.visible=true
    }
    update(dt)
   };
   try{
    const r=journey(opts.seed,'normal');
    const piles=entries.map(({q,...a})=>({...a,distance:+a.distance.toFixed(2),
     status:q.gone?'picked':a.clear?'missed':a.within?'blocked':a.visible?'onScreen':'outside'}));
    check(piles.filter(a=>a.status==='picked').reduce((s,a)=>s+a.value,0)===r.base&&r.base===campGold(),'cash');
    check(piles.reduce((s,a)=>s+a.value,0)===r.first,'available');
    return {...r,piles}
   }finally{m6GroundUpdate=update}
  },{size:r.size,form:r.form,seed:r.seed,entryIndex:i%3,prefer:i%9,bonus:false});
  for(const k of ['base','first','stops','picked','seconds'])assert.deepEqual(row[k],r[k],'paired '+r.seed+' '+k);
  rows.push(row);
  if(rows.length%40===0)console.log('Paired',rows.length)
 }
});
const sum=xs=>xs.reduce((s,a)=>s+a.value,0);
const summary={};
for(const size of ['all','small','medium','large']){
 const group=rows.filter(r=>size==='all'||r.size===size);
 const stats=summary[size]={n:group.length};
 for(const [k,cond] of Object.entries({actual:q=>q.status==='picked',instant:q=>q.clear,allNear:q=>q.within,
   clear140:q=>q.clear140,onScreen:q=>q.visible||q.status==='picked'})){
  const totals=group.map(r=>sum(r.piles.filter(cond))).sort((a,b)=>a-b);
  stats[k]={q:[.1,.5,.9].map(p=>totals[Math.ceil(p*totals.length)-1]),enough:[18000,26000,28000].map(n=>totals.filter(v=>v>=n).length)}
 }
 for(const [name,filter] of Object.entries({allPiles:()=>true,big:q=>q.large,small:q=>!q.large})){
  const piles=group.flatMap(r=>r.piles).filter(filter);
  const by=stats[name]={count:piles.length,gold:sum(piles)};
  for(const key of ['picked','missed','blocked','onScreen','outside','visible']){
   const list=piles.filter(q=>key==='visible'?q.visible:q.status===key);
   by[key]=[list.length,sum(list)]
  }
 }
}
writeFileSync(out+'/routes.json',JSON.stringify(rows)+'\n');
writeFileSync(out+'/summary.json',JSON.stringify(summary,null,2)+'\n');
console.log(JSON.stringify(summary.all))
