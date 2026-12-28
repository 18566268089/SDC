// Run after table export. No browser or game saves needed for --layout-only.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
const rows=JSON.parse(readFileSync('docs/data/expedition.json','utf8')).expedition_rules;
const cfg=Object.fromEntries(rows.filter(r=>r.section==='map').map(r=>[r.code,r.settings]));
const api=createContext({LAND:0,ABYSS:1,RIVER:2,MAGMA:3,CROSSING:4,SHALLOW:5,bankSize:3,MINY:155,MAXY:1555,
 W:2640,depth:.63,range:(a,b)=>Math.hypot(a.x-b.x,(a.y-b.y)/.63),
 exMapIntelligence:()=>({known:false}),exMapSector:z=>'zone'+z});
for(const n of ['river','landforms','landart'])runInContext(readFileSync('docs/expedition/'+n+'.js','utf8'),api);
function map(seed,size,form,bonus=true){
 const n={small:3,medium:6,large:9}[size],areas=[];
 for(const x of [550,2090]){
  const k=x<1320?Math.floor(n/2):Math.ceil(n/2);
  for(let i=0;i<k;i++)areas.push({x,y:k===1?853:Math.round(362+i*986/(k-1)),z:areas.length})
 }
 const entries=[{x:65,y:areas[0].y},{x:2575,y:areas.at(-1).y},{x:2575,y:areas[Math.floor(n/2)].y}];
 const exits=[{x:875,y:230},{x:1765,y:1480}];
 return api.exLandInit({version:3,size,seed,form,areas,entries,exits,entryIndex:seed%3,input:cfg},cfg.landforms,bonus)
}
runInContext('Math.random=()=>{throw Error("terrain consumed global RNG")}',api);
const passes={river:'wood,stone,ford',lake:'north,bay,south',canyon:'rope,gate,foot',wild:'trade'};
const forms=Object.keys(passes),sizes=['small','medium','large'];
const bonuses={lake:'island',canyon:'tunnel',wild:'caravan'};
const seeds=[0,1,340601,0xffffffff,...Array.from({length:40},(_,i)=>Math.imul(1640531535,i+1)>>>0)];
let cases=0;
function ground(mask,x,y){
 const tile=mask.floorMap[Math.floor(y/3)*mask.cols+Math.floor(x/3)];
 return tile===api.LAND||tile===api.CROSSING||tile===api.SHALLOW
}
function walk(mask,x,y){
 return ground(mask,x,y)&&ground(mask,x-12,y)&&ground(mask,x+12,y)&&ground(mask,x,y-8)&&ground(mask,x,y+8)
}
for(const seed of seeds)for(const size of sizes)for(const form of forms){
 const info=[form,size,seed].join('/'),m=map(seed,size,form),baseline=map(seed,size,form,false);
 const r=api.exLandRoute(m),mask=api.exLandSurface(r),clear=api.exLandSurface(r,true);
 const b=m.bonus;
 assert.equal(m.passes.map(q=>q.kind).join(),passes[form],info);
 assert.equal(b?.kind,bonuses[form],info);
 assert.equal(api.exLandSketch(m),api.exLandSketch(baseline),'secret changed briefing '+info);
 assert.equal(JSON.stringify(r.all),JSON.stringify(api.exLandRoute(baseline).all),'secret changed roads '+info);
 assert(m.land.banks.every((row,i,rows)=>row[1]>=985&&row[2]<=1655&&(!i||rows[i-1][0]<row[0])),info);
 assert(m.land.walls.every(o=>o.x-o.r>=985&&o.x+o.r<=1655),info);
 for(const edge of r.all)for(const q of edge.samples){
  assert(walk(clear,q.x,q.y),'blocked public road '+info+' at '+q.x+','+q.y);
  assert(!m.land.walls.some(o=>api.range(q,o)<o.r+15),'obstruction on road '+info)
 }
 for(const q of m.passes){
  for(let x=q.left-10;x<=q.right+10;x+=5)assert(walk(clear,x,q.y),'closed crossing '+q.kind+' '+info)
 }
 if(b){
  assert(walk(mask,b.x,b.y),'inaccessible secret '+info);
  if(b.kind!=='caravan'){
   assert(!ground(clear,b.x,b.y),'secret visible in public mask '+info);
   for(let x=b.left;x<=b.right;x+=5)assert(walk(mask,x,b.y),'blocked secret approach '+info)
  }
 }
 if(form==='canyon'||form==='river'){
  for(let y=156;y<=(form==='river'?1554:m.land.cy);y+=3){
   if(m.passes.some(q=>Math.abs(q.y-y)<=q.radius))continue;
   const [l,r]=api.exLandBank(m.land,y);
   assert(!ground(clear,(l+r)/2,y),'unmarked crossing '+info)
  }
 }
 cases++
}
assert.throws(()=>api.exLandInit({size:'small',form:'river',seed:1},{...cfg.landforms,passRadius:{wood:1e13}}));
console.log('Verified '+cases+' seeded landforms, public roads, crossing widths and secret approaches.');
if(!process.argv.includes('--layout-only')){
 const {isolated}=await import('./expedition-fixture.mjs');
 await isolated(async page=>{
  await page.evaluate(({forms,sizes,bonuses})=>{
   home=false;
   for(const form of forms)for(const size of sizes){
    const opts={form,size,seed:340601},info=form+'/'+size;
    const normal=exMapPrepare({...opts,bonus:false});
    const m=exMapPrepare({...opts,bonus:true}),r=exLandRoute(m);
    ensure(m.form===form&&m.bonus?.kind===bonuses[form],'fixture mismatch '+info);
    ensure(exLandSketch(m)===exLandSketch(normal),'secret leaked in camp '+info);
    terrain(r);
    ensure(exWorldValidate(JSON.parse(JSON.stringify(r))),'restore mismatch '+info);
    ensure(exWorldPasses(m)&&exMapConnected(m),'unreachable point '+info);
    if(m.bonus?.kind==='tunnel')ensure(exTrialCrossing(m.bonus,m.bonus.radius),'blocked tunnel '+info);
    if(m.bonus)ensure(safeFoot(m.bonus.x,m.bonus.y,12),'blocked secret '+info)
   }
  },{forms,sizes,bonuses})
 });
 console.log('Baked all 12 form / size combinations with live terrain and navigation.')
}
