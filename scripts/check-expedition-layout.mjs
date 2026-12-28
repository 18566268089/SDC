// Run from SDC-pages. --layout-only skips the in-browser travel-cost audit.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';

const rows=JSON.parse(readFileSync('docs/data/expedition.json','utf8')).expedition_rules;
const config=Object.fromEntries(rows.filter(r=>r.section==='map').map(r=>[r.code,r.settings]));
const range=(a,b)=>Math.hypot(a.x-b.x,(a.y-b.y)/.63);
const api=createContext({exCfg:section=>{assert.equal(section,'map');return config},range});
runInContext('Math.random=()=>{throw Error("trial consumed loot RNG")}',api);
for(const name of ['mine','river']){
 const filename='docs/expedition/'+name+'.js';
 runInContext(readFileSync(filename,'utf8'),api,{filename})
}
const {exRiverPlan,exRiverBand,exRiverRoute,exRiverIssues,exRiverValidate}=api;
const seeds=new Set([0,1,config.layout.trialSeed,330615,330341,0xffffffff]);
for(let i=1;i<=128;i++)seeds.add(Math.imul(i,0xf852ae9b)>>>0);
const corruptions=[
 r=>r.entry.x++,r=>r.exMap.mine.doors.pop(),r=>r.exMap.cargo.x++,r=>r.exMap.entryIndex=2,
 r=>r.exMap.stage=-1,r=>r.exMap.survey.z=2,r=>r.exMap.passes[0].right++,r=>r.exMap.exits=[],
 r=>r.exMap.mine.walls.reverse(),r=>r.all[0].samples[0].x++,r=>r.exMap.river.passRadius[0]=1,
 r=>r.exMap.river.banks[2][1]++,r=>r.exMap.mine.path[0].x++
];
let cases=0,rejected=0,largestRouteBytes=0;
const seen=new Set();
for(const seed of seeds){
 let before;
 for(const entryIndex of [0,1,2]){
  const context='seed='+seed+' entry='+entryIndex;
  const m=exRiverPlan({seed,entryIndex}),r=exRiverRoute(m),json=JSON.stringify(r);
  const restored=JSON.parse(json),layout=JSON.stringify({...m,entryIndex:0});
  if(!entryIndex){before=layout;seen.add(JSON.stringify(m.river.banks))}
  else assert.equal(layout,before,'entry selection rerolled '+context);
  largestRouteBytes=Math.max(largestRouteBytes,Buffer.byteLength(json));
  const issues=exRiverIssues(restored);
  assert.equal(issues.length,0,context+' '+issues.join(','));
  assert.equal(m.passes.map(q=>q.kind).join(),'wood,stone,ford');
  assert.equal(m.exits.length,config.sizes.medium.exits);
  assert.equal(m.deposits.length,config.sizes.medium.rich);
  for(const source of ['key','locked','medical'])assert(m.sites.some(q=>q.kind===source),context+' '+source);
  for(const event of ['moon','rift','spring','cursed','peddler'])assert(m.special.some(q=>q.kind===event),context+' '+event);
  const zoneAt=q=>{
   const d=a=>(a.x-q.x)**2+((a.y-q.y)*1.3)**2;
   return m.areas.reduce((a,b)=>d(a)<=d(b)?a:b).z
  };
  for(const q of [...m.entries,...m.exits,...m.special,...m.sites,...m.buildings,m.mural,m.survey,m.cargo]){
   assert.equal(zoneAt(q),q.z,context+' district '+JSON.stringify(q));
   const b=exRiverBand(m,q.y);
   assert(q.x<b.left||q.x>b.right,context+' point in river')
  }
  for(const [i,q] of m.passes.entries()){
   const radius=m.river.passRadius[i];
   for(let y=q.y-radius;y<=q.y+radius;y++){
    const b=exRiverBand(m,y);
    assert(q.left<b.left&&q.right>b.right,context+' disconnected '+q.kind)
   }
  }
  for(const edge of r.all)for(const q of edge.samples){
   const b=exRiverBand(m,q.y);
   if(q.x>=b.left&&q.x<=b.right)assert(m.passes.some(p=>q.y===p.y),context+' road on water')
  }
  for(const q of m.mine.path)assert.equal(zoneAt(q),2,context+' bypass left mine');
  for(const a of m.areas)for(const q of m.entries)assert(range(a,q)>=230,context+' spawn');
  if(entryIndex===1)for(const change of corruptions){
   const bad=JSON.parse(json);change(bad);
   assert(!exRiverValidate(bad),context+' accepted '+change);rejected++
  }
  cases++
 }
}
assert(seen.size>1,'all seeds generated the same river');
console.log('river layout',{seeds:seeds.size,bankShapes:seen.size,cases,rejected,largestRouteBytes});

if(!process.argv.includes('--layout-only')){
 const {isolated}=await import('./expedition-fixture.mjs');
 await isolated(async page=>{
  const rows=await page.evaluate(auditCosts,[...seeds]);
  assert.equal(rows.length,12);
  console.log('preflight masks',seeds.size);
  console.table(rows);
  for(const policy of ['ordinary','fixedOnly']){
   const [best]=rows.filter(row=>row.policy===policy).sort((a,b)=>a.total-b.total);
   console.log('shortest combination',best)
  }
 })
}

// Weighted shortest paths on the final navigation mesh, in equivalent normal
// ground units. No equipment, fight time, chest timer or exit timer included.
function auditCosts(seeds){
 init();pendingStoryQueue=[];dialogueState=null;leavePanel();
 for(const seed of seeds)exTrialPlan({seed,entryIndex:seed%3});
 exMapPrepare({river:true,entryIndex:0});startExpedition();
 const m=route.exMap;
 ensure(m.version===2,'trial unavailable');
 const {cols,free}=nav,n=free.length,points=Array.from({length:n},(_,i)=>navPoint(i));
 const rate=points.map(q=>terrainRate(q));
 // Use eight directions. A diagonal is possible only when both cardinal
 // neighbours are clear. Equal footpoint distances cost more in shallows.
 const edges=points.map((q,i)=>{
  const adjacent=[];
  if(free[i])for(const dy of [-cols,0,cols])for(const dx of [-1,0,1]){
   const j=i+dx+dy;
   if(!free[j]||i===j||!free[i+dx]||!free[i+dy]||Math.abs(j%cols-i%cols)>1)continue;
   adjacent.push([j,range(q,points[j])*(1/rate[i]+1/rate[j])/2])
  }
  return adjacent
 });
 function distances(starts){
  const cost=new Float64Array(n).fill(Infinity),parent=new Int32Array(n).fill(-1),heap=[];
  function push(i,d,prev){
   cost[i]=d;parent[i]=prev;
   let at=heap.length;
   while(at>0&&heap[(at-1)>>1][1]>d){heap[at]=heap[(at-1)>>1];at=(at-1)>>1}
   heap[at]=[i,d]
  }
  for(const i of starts)push(i,0,-1);
  while(heap.length){
   const [i,d]=heap[0],tail=heap.pop();
   if(heap.length){
    let at=0;
    while(at*2+1<heap.length){
     let next=at*2+1;
     if(next+1<heap.length&&heap[next+1][1]<heap[next][1])next++;
     if(heap[next][1]>=tail[1])break;
     heap[at]=heap[next];at=next
    }
    heap[at]=tail
   }
   if(d>cost[i])continue;
   for(const [j,w] of edges[i])if(d+w<cost[j])push(j,d+w,i)
  }
  return {cost,path:i=>{
   const line=[];
   for(let j=i;j!==-1;j=parent[j])line.push(points[j]);
   return line
  }}
 }
 const cells=(target,radius,predicate)=>{
  const legal=[];
  points.forEach((q,i)=>{
   if(!free[i]||range(q,target)>radius)return;
   Object.assign(p,q);
   if(predicate(target))legal.push(i)
  });
  ensure(legal.length,'no legal standing point '+JSON.stringify(target));
  return legal
 };
 const exits=q=>distances(cells(q,exCfg('core').exitRadius,exTrialReach));
 const fixed=m.exits.map(exits),results=[];
 const sources=[m.sites.find(q=>q.z===1&&q.kind==='military'),m.sites.find(q=>q.tag==='warehouse')];
 const targets=sources.map(q=>cells(chests.find(b=>b.x===q.x&&b.y===q.y),expedition.chestRange,exSearchNear));
 for(const [index,entry] of m.entries.entries()){
  const start=navCell(entry),out=distances([start]),origin=exits(entry);
  const first=range(points[start],entry)/terrainRate(entry);
  for(const [j,stands] of targets.entries())for(const policy of ['ordinary','fixedOnly']){
   const options=policy==='ordinary'?[...fixed,origin]:fixed;
   let best;
   for(const i of stands)for(const [k,back] of options.entries()){
    const go=first+out.cost[i],ret=back.cost[i],total=go+ret;
    if(Number.isFinite(total)&&(!best||total<best.total))best={i,k,go,ret,total}
   }
   ensure(best,'no valid round trip '+index+'/'+j+'/'+policy);
   const {i,k,go,ret,total}=best;
   // Replay the selected path with the actual collision resolver. The
   // outbound endpoint is also the return origin, even with two doors.
   const actor={...entry,r:p.r,foot:{...entry}};
   for(const q of [...out.path(i).reverse(),...options[k].path(i).slice(1)]){
    const d=range(actor,q);
    ensure(d<18,'jump in path');if(d)move(actor,dir(actor,q),d);
    ensure(range(actor,q)<1,'collision '+JSON.stringify(q))
   }
   results.push({entry:index+1,site:j?'warehouse':'armory',policy,exit:k===2?'origin':k+1,
    go:Math.round(go),ret:Math.round(ret),total:Math.round(total)})
  }
 }
 return results
}
