'use strict';
// A stale M0–M2 bundle has a valid price table but no vault or highlight
// settings. Reject partial upgrades before opening a slot, including on retry.
function exTreasureConfigComplete(rows){
 if(!Array.isArray(rows))return false;
 const group=rows.filter(r=>r?.section==='treasure');
 const t=Object.fromEntries(group.map(r=>[r.code,r.settings]));
 const positive=n=>Number.isFinite(n)&&n>0,prob=n=>Number.isFinite(n)&&n>=0&&n<=1;
 const vector=(v,len,fn)=>Array.isArray(v)&&v.length===len&&v.every(fn);
 const unit=v=>Math.abs(v.reduce((a,b)=>a+b,0)-1)<1e-12;
 const v=t.treasureVault,c=t.treasureCalibration;
 return Object.keys(t).length===group.length&&
  typeof t.treasureVaultEnabled==='boolean'&&v?.side===4&&
  ['title','proof','other','locked','hint','found','opened','blocked'].every(k=>typeof v[k]==='string'&&v[k]&&!/[<>]/.test(v[k]))&&
  Number.isSafeInteger(t.treasureHighlightGold)&&t.treasureHighlightGold>0&&
  Number.isSafeInteger(c?.version)&&c.version>0&&positive(c.lambda)&&positive(c.alpha)&&vector(c.W,3,positive)&&
  vector(t.treasureSources,7,k=>['living','production','medical','military','magic','treasure','locked'].includes(k))&&
  new Set(t.treasureSources).size===7&&vector(t.treasureRates,2,prob)&&positive(t.treasureBaseN)&&
  vector(t.treasureMix,3,row=>vector(row,5,prob)&&unit(row))&&!t.treasureMix[2][0]&&!t.treasureMix[2][1]&&
  vector(t.treasureRare,3,k=>typeof k==='string')&&vector(t.treasureShares,3,positive)&&unit(t.treasureShares)&&
  vector(t.treasureAreas,3,positive)&&positive(t.treasurePreference)&&prob(t.treasureLuckCap)&&prob(t.treasureCreditStep)
}
// C3. Build once from the compiled catalogue, independent of the historical album.
// The old 75-member index remains authoritative only for sets and achievements.
let exTreasureData;
function exTreasureIndex(){
 if(exTreasureData)return exTreasureData;
 const cfg=exCfg('treasure'),byPool=new Map();
 for(const row of DB.all('item_base')){
  const d=Econ.meta(row.code);
  if(!d?.relic)continue;
  const pool=d.relic.pool;
  if(!byPool.has(pool))byPool.set(pool,[]);
  byPool.get(pool).push(d)
 }
 const normal=byPool.get('常规收藏品'),large=byPool.get('常规大型珍宝'),
       rare=byPool.get('破格神话'),ultimate=byPool.get('终极收藏品');
 if(normal?.length!==74||large?.length!==36||rare?.length!==3||ultimate?.length!==1||
    !rare.every(d=>cfg.treasureRare.includes(d.code)))
  throw Error('珍宝目录或校准样本缺失');
 return exTreasureData={normal,large,rare,ultimate}
}
function exTreasureWeight(key,zone){
 if(!Econ.active)return province.get(key)===zone?J.localRelicWeight:1;
 const q=Econ.meta(key)?.relic;
 if(!q||q.scope==='地区独占'&&q.zone!==zone)return 0;
 return q.scope==='地区偏好'&&q.zone===zone?exCfg('treasure').treasurePreference:1
}
// Ordinary selection consumes exactly the legacy pair of random draws. When
// district preferences match 3408, retaining this split preserves the replay.
function exTreasureOrdinary(pool,z,roll,index){
 const keys=pool.filter(k=>Econ.meta(k)?.relic?.pool==='常规收藏品'&&exTreasureWeight(k,z)>0);
 if(!keys.length)throw Error('普通藏品缺少合法候选');
 const preference=exCfg('treasure').treasurePreference;
 const favored=keys.filter(k=>exTreasureWeight(k,z)>Math.min(1,preference));
 const extra=favored.length*(Math.max(preference,1/preference)-1);
 const choices=roll*(keys.length+extra)<extra?favored:keys;
 return choices[Math.floor(index*choices.length)]
}
// Do not move or merge existing items. The candidate already includes its
// final footprint. No game item, serial number or random draw is allocated here.
function exTreasureFit(d,size,busy){
 for(const turned of [false,true]){
  const w=turned?d.h:d.w,h=turned?d.w:d.h;
  for(let gy=0;gy+h<=size;gy++)for(let gx=0;gx+w<=size;gx++){
   if(!busy.some(o=>gx<o.gx+o.w&&gx+w>o.gx&&gy<o.gy+o.h&&gy+h>o.gy))
    return {key:d.code,grade:d.grade,pool:d.relic.pool,gx,gy,w,h,turned}
  }
  if(w===h)break
 }
 return null
}
function exTreasurePlan(ctx){
 const out={B:0,R:0,u:0,large:[],rare:[],ultimate:[]};
 if(!Econ.active)return out;
 const cfg=exCfg('treasure'),{kind,size,tier,zone}=ctx;
 const vault=ctx.source==='vault';
 if(!Number.isInteger(tier)||tier<0||tier>=worldTiers.length||
    !Number.isInteger(zone)||zone<0||zone>=expedition.zones.length||
    !(vault?kind==='vault'&&size===cfg.treasureVault.side:
      ['normal','rich'].includes(ctx.source)&&cfg.treasureSources.includes(kind)&&
      (kind==='medical'?size===3:[3,4,5].includes(size))))return out;
 const index=exTreasureIndex(),category=vault?2:ctx.source==='rich'?1:0;
 const floor=Math.max(ctx.floor??0,vault?2:boxGradeFloor(size,tier));
 const reserved=kind==='medical'||chestGuarantee(size,tier)!=null;
 const busy=ctx.occupied?.length?ctx.occupied:reserved?[{gx:0,gy:0,w:1,h:1}]:[];
 const cost=cfg.treasureCalibration;
 const groups=cfg.treasureMix[category].map(()=>[]);
 for(const d of index.large){
  const factor=exTreasureWeight(d.code,zone);
  if(!factor||d.grade<floor||!tier&&d.grade===4)continue;
  const slot=exTreasureFit(d,size,busy);
  if(slot)groups[d.grade].push({...slot,weight:d.relic.weight*factor})
 }
 const mix=groups.map(()=>0);
 for(const [i,p] of cfg.treasureMix[category].entries()){
  if(!p)continue;
  let grade=Math.max(i,floor);
  while(grade>=floor&&!groups[grade]?.length)grade--;
  if(grade<floor)grade=groups.findIndex((g,j)=>j<4&&g.length);
  if(grade>=0)mix[grade]+=p
 }
 // A fragmented box must not turn the sole remaining mythical shape into
 // a guaranteed 100% mythical item. Leave its ordinary reward untouched.
 if(mix.reduce((s,n)=>s+n,0)>1-1e-12){
  out.B=vault?1:1-(1-cfg.treasureRates[category])**(1/cfg.treasureBaseN);
  for(const [g,rows] of groups.entries()){
   const weight=rows.reduce((n,r)=>n+r.weight,0);
   if(mix[g])for(const row of rows)out.large.push({...row,prob:out.B*mix[g]*row.weight/weight})
  }
 }
 if(tier>0){
  const L=1+Math.min(cfg.treasureLuckCap,Math.max(0,ctx.luck??0)+Math.max(0,ctx.credit??0)*cfg.treasureCreditStep);
  // A special vault has one additional, independent display. Ordinary boxes
  // share their space and a single mutually exclusive draw.
  const occupied=vault?[]:busy;
  for(const d of index.rare){
   const i=cfg.treasureRare.indexOf(d.code),weight=exTreasureWeight(d.code,zone);
   const slot=weight&&exTreasureFit(d,size,occupied);
   if(!slot)continue;
   const prob=cost.lambda*cfg.treasureShares[i]*weight/cost.W[i]*L;
   out.rare.push({...slot,weight,prob});out.R+=prob
  }
  const slot=exTreasureFit(index.ultimate[0],size,occupied);
  if(slot){
   out.u=cost.alpha*cfg.treasureAreas[category];
   out.ultimate.push({...slot,weight:1,prob:out.u})
  }
 }
 const total=out.u+out.R+(vault?0:out.B);
 if(!Number.isFinite(total)||total>1||out.R<0||out.u<0||out.B<0)throw Error('珍宝机会总和非法');
 return out
}
// A deterministic per-site stream. Independent of global combat RNG, entry,
// search order, UI previews and the number of slots in other sites.
function exTreasureUnit(seed,tag,lane){
 let n=seed>>>0;
 for(const ch of String(tag))n=Math.imul(n^ch.charCodeAt(0),16777619);
 n=(n+Math.imul(lane+1,0x9e3779b9))>>>0;
 n=Math.imul(n^(n>>>16),0x7feb352d);
 n=Math.imul(n^(n>>>15),0x846ca68b);
 return ((n^(n>>>16))>>>0)/4294967296
}
function exTreasureRoll(ctx){
 const {large,rare,ultimate}=exTreasurePlan(ctx);
 if((large.length||rare.length||ultimate.length)&&(!Number.isInteger(ctx.seed)||ctx.seed<0||ctx.seed>0xffffffff||
   typeof ctx.tag!=='string'||!ctx.tag))throw Error('珍宝站点或随机标识丢失');
 const draw=(rows,lane)=>{
  let n=exTreasureUnit(ctx.seed,ctx.tag,lane);
  for(const row of rows)if((n-=row.prob)<0)return row;
  return null
 };
 if(ctx.source==='vault'){
  const primary=draw(large,1);
  return {primary,extra:primary?draw([...ultimate,...rare],0):null}
 }
 return {primary:draw([...ultimate,...rare,...large],0),extra:null}
}
