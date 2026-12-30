'use strict';
// Natural piles are not inventory objects. The only persisted locations are
// [night of issue, ordinal, navigation cell], independent of transient drops.
// The trip id scopes every key. Animation is view-only and never saved.
const m6GroundCache=new WeakMap();

function m6GroundRoll(seed,night,lane){
 // Counter-based random streams. Changing a position never advances a loot roll.
 let x=(seed+Math.imul(night,0x9e3779b1)+Math.imul(lane,0x85ebca6b))>>>0;
 x=Math.imul(x^(x>>>16),0x7feb352d);
 x=Math.imul(x^(x>>>15),0x846ca68b);
 return ((x^(x>>>16))>>>0)/4294967296
}
function m6GroundBatch(seed,size,night,cfg=m6Config()){
 const at=(a,i)=>a[floor(m6GroundRoll(seed,night,i)*a.length)];
 const first=night===1,[base,big]=cfg.sizes[size];
 const small=first?base+at(cfg.smallOffsets,0):at(cfg.nextSmall,0);
 return Array.from({length:small+(first?big:0)},(_,i)=>at(i<small?cfg.smallGold:cfg.largeGold,i+1))
}
function m6GroundPoint(cell){
 // Snapshot validation may run while a completely different map is loaded.
 const cols=Math.ceil(W/11);
 return {x:(cell%cols)*11+5,y:MINY+floor(cell/cols)*7+3}
}
function m6GroundClearance(m,cfg){
 const gates=m.entries.concat(m.exits);
 const props=[...m.special,...m.sites,...(m.scouts||[]),m.survey,m.mural,m.cargo,
  ...(m.plots?.doors||m.mine?.doors||[])];
 const buildings=m.plots?.structures||m.mine?.structures||[];
 return q=>{
  if(q.x<26||q.y<MINY+14||q.x>W-26||q.y>MAXY-14)return false;
  if(gates.some(a=>range(a,q)<cfg.entryGap)||props.some(a=>range(a,q)<42))return false;
  if(buildings.some(a=>q.x>=(a.left??a.x-60)-20&&q.x<=(a.right??a.x+60)+20&&
    q.y>=(a.top??a.y-66)-44&&q.y<a.y+13))return false;
  if(m.buildings?.some(a=>abs(q.x-a.x)<55&&q.y>a.y-118&&q.y<a.y+10))return false;
  if(m.passes?.some(a=>q.x>=a.left&&q.x<=a.right&&abs(q.y-a.y)<=(a.radius||70)))return false;
  return !m.bonus||range(m.bonus,q)>cfg.minGap
 }
}
function m6GroundCandidates(m,cfg){
 // Use final, decorated collision lanes. Only cells in the entry component
 // qualify, even on maps where a disconnected patch itself looks walkable.
 const {free,cols}=nav,seen=new Uint8Array(free.length),queue=new Int32Array(free.length);
 const start=navCell(route.entry),clear=m6GroundClearance(m,cfg);
 if(start<0)throw Error('金币布点入口不可达 '+m.seed);
 queue[0]=start;seen[start]=1;
 let end=1;
 for(let h=0;h<end;h++){
  const i=queue[h];
  for(const n of [i-1,i+1,i-cols,i+cols]){
   if(!free[n]||seen[n]||abs(i-n)===1&&floor(i/cols)!==floor(n/cols))continue;
   seen[n]=1;queue[end++]=n
  }
 }
 const list=[];
 for(let row=1;row<nav.rows;row+=4)for(let column=2;column<nav.cols;column+=4){
  const cell=row*cols+column;
  if(!seen[cell])continue;
  const q=navPoint(cell);
  if(tileAt(q.x,q.y)!==LAND||!clear(q))continue;
  const a=m.areas.reduce((best,item)=>range(q,item)<range(q,best)?item:best);
  // Restrict wild points to the vicinity of active routes and settlements.
  const dist=range(a,q);
  if(dist>490)continue;
  if(sceneryProps.some(o=>o.kind!=='plot'&&abs(o.x-q.x)<36&&o.y-q.y>-10&&o.y-q.y<78))continue;
  const road=route.all.some(seg=>seg.samples.some(point=>abs(point.x-q.x)<28&&abs(point.y-q.y)<17));
  const small=road?0:dist>252?1:2;
  // A rich district is counted only in the rich group, even if dangerous.
  const large=a.rich?0:a.danger===2?1:2;
  list.push({...q,cell,z:a.z,small,large,settled:dist<=252})
 }
 return list
}
function m6GroundPlace(m,rows,cfg){
 const pool=m6GroundCandidates(m,cfg),districts=new Set();
 if(!pool.length)throw Error('没有可达金币布点 '+m.seed);
 // Large piles choose first, preferring distinct districts. Pick a weighted
 // non-empty group, then a cell. Do not give a dense group extra weight.
 const rank=row=>row.large?0:1;
 rows.sort((a,b)=>rank(a)-rank(b));
 let spaced=pool;
 return rows.map((row,index)=>{
  const large=row.large,key=large?'large':'small';
  const weights=large?cfg.largeWeights:cfg.smallWeights;
  let candidates=spaced.length?spaced:pool.filter(q=>!q.used);
  if(!candidates.length)candidates=pool; // A very long trip can share an anchor.
  if(large){
   const close=candidates.filter(q=>q.settled);
   if(close.length)candidates=close;
   const fresh=candidates.filter(q=>!districts.has(q.z));
   if(fresh.length)candidates=fresh
  }
  const groups=weights.map((_,k)=>candidates.filter(q=>q[key]===k));
  const total=groups.reduce((n,g,i)=>n+(g.length?weights[i]:0),0);
  let roll=m6GroundRoll(m.seed,cycle,100+2*index)*total;
  const group=groups.find((g,i)=>g.length&&(roll-=weights[i])<0)||candidates;
  const q=group[floor(m6GroundRoll(m.seed,cycle,101+2*index)*group.length)];
  if(spaced.length)spaced=spaced.filter(a=>range(q,a)>=cfg.minGap);
  q.used=true;
  if(large)districts.add(q.z);
  return [row.night,row.ordinal,q.cell]
 })
}
function m6GroundStart(m){
 if(!m6Active())return;
 const cfg=m6Config(),prev=trip.ex.ground;
 if(prev&&(prev.night!==cycle-1||prev.owner!==trip.id||prev.size!==m.size)||!prev&&cycle!==1)
  throw Error('金币堆与当前夜次不匹配');
 const seed=prev?prev.seed:m.seed,first=m6GroundBatch(seed,m.size,1,cfg);
 const batch=prev?m6GroundBatch(seed,m.size,cycle,cfg):first;
 const row=(night,ordinal)=>({night,ordinal,large:night===1&&ordinal>=first.length-cfg.sizes[m.size][1]});
 const rows=prev?prev.remaining.map(([n,i])=>row(n,i)):[];
 rows.push(...batch.map((v,i)=>row(cycle,i)));
 const total=batch.reduce((n,v)=>n+v,0);
 trip.ex.ground={
  owner:trip.id,seed,size:m.size,night:cycle,
  first:prev?prev.first:total,added:prev?prev.added+total:0,
  picked:prev?.picked||0,bonus:prev?.bonus||0,
  remaining:m6GroundPlace(m,rows,cfg)
 }
}
function m6GroundReport(a){
 const {first,added,picked,bonus}=a;
 return {first,added,picked,bonus,left:first+added-picked}
}
function m6GroundReportValid(g){
 return !!g&&[g.first,g.added,g.picked,g.bonus,g.left].every(v=>Number.isSafeInteger(v)&&v>=0)&&
  g.first>0&&g.first+g.added===g.picked+g.left&&g.bonus<=floor(g.picked*m6Config().capBp/10000)
}
function m6GroundValidate(s,valid){
 const g=s.trip.ex.ground,level=s.level,m=level.route.exMap,cfg=m6Config();
 const ok=(test)=>valid(test,'露天金币与出征记录不一致');
 ok(g&&g.owner===s.trip.id&&g.night===s.cycle&&g.size===m.size&&
  Number.isInteger(g.seed)&&g.seed>=0&&g.seed<=4294967295&&(s.cycle>1||g.seed===m.seed)&&
  Array.isArray(g.remaining)&&m6GroundReportValid(m6GroundReport(g))&&
  s.trip.stats?.gold===g.picked+g.bonus);
 ok(level.drops.every(d=>d.m6Id===undefined&&(d.k!=='coin'||d.exOwn===true&&d.exLots?.length)));
 const first=m6GroundBatch(g.seed,g.size,1,cfg);
 const minNew=Math.min(...cfg.nextSmall)*Math.min(...cfg.smallGold);
 const maxNew=Math.max(...cfg.nextSmall)*Math.max(...cfg.smallGold);
 ok(Number.isSafeInteger(s.cycle)&&s.cycle>0&&first.reduce((n,v)=>n+v,0)===g.first);
 // A remaining pile identifies its entire issue batch, even on very long trips.
 const nights=new Set();
 let issued=0;
 const clear=m6GroundClearance(m,cfg),seen=new Set();
 const mask=m.version===3?exLandSurface(level.route):m.version===2?exTrialSurface(level.route):null;
 const solids=m.version===3?m.plots.walls.concat(m.land.walls||[]):m.mine?.walls||[];
 let left=0;
 for(const record of g.remaining){
  ok(Array.isArray(record)&&record.length===3&&record.every(Number.isSafeInteger));
  const [night,i,cell]=record,key=night+'-'+i;
  ok(night>=1&&night<=s.cycle&&i>=0&&!seen.has(key)&&cell>=0);
  const batch=night===1?first:m6GroundBatch(g.seed,g.size,night,cfg);
  if(night>1&&!nights.has(night)){
   nights.add(night);
   for(const v of batch)issued+=v
  }
  const q=m6GroundPoint(cell);
  ok(i<batch.length&&(q.x-5)/11%4===2&&(q.y-MINY-3)/7%4===1&&
   clear(q)&&m.areas.some(a=>range(q,a)<=490)&&!solids.some(o=>range(q,o)<o.r+15));
  if(mask)ok(mask.floorMap[floor(q.y/bankSize)*mask.cols+floor(q.x/bankSize)]===LAND&&
   (m.version!==3||exLandLane(mask.floorMap,mask.cols,q.x,q.y)));
  seen.add(key);left+=batch[i]
 }
 // Keep exact verification of the opening nights and the current batch.
 // Work is bounded by save size plus the replay budget, never by cycle alone.
 let missing=s.cycle-1-nights.size,budget=4096;
 if(s.cycle>1&&!nights.has(s.cycle)){
  for(const v of m6GroundBatch(g.seed,g.size,s.cycle,cfg))issued+=v;
  missing--
 }
 for(let n=2;missing&&budget&&n<s.cycle;n++){
  if(nights.has(n))continue;
  for(const v of m6GroundBatch(g.seed,g.size,n,cfg))issued+=v;
  budget--;missing--
 }
 const rest=g.added-issued;
 ok(rest>=minNew*missing&&rest<=maxNew*missing&&g.picked+left===g.first+g.added)
}
function m6GroundViews(){
 const g=trip?.ex?.ground;
 if(!g||!exActive()||!m6Active())return [];
 let views=m6GroundCache.get(g);
 if(!views){
  const cfg=m6Config();
  views=g.remaining.map(record=>{
   const [night,i,cell]=record,batch=m6GroundBatch(g.seed,g.size,night,cfg);
   return {...m6GroundPoint(cell),record,m6Id:g.owner+'-'+night+'-'+i,k:'coin',
    value:batch[i],large:night===1&&i>=batch.length-cfg.sizes[g.size][1],age:1,wait:0,pull:0}
  });
  m6GroundCache.set(g,views)
 }
 return views
}
function m6GroundReach(q){
 // v3 uses combatSight for lineClear, older layouts also need the cover test.
 return inSight(q)&&exTrialVisible(q)&&lineClear(p,q)&&(route.exMap.version===3||combatSight(p,q))
}
function m6GroundTake(q){
 const list=m6GroundViews(),idx=list.indexOf(q);
 if(idx<0||q.gone||range(p,q)>140||!m6GroundReach(q))return 0;
 const g=trip.ex.ground;
 if(g.remaining[idx]!==q.record)return 0;
 const [night,i]=q.record,base=m6GroundBatch(g.seed,g.size,night)[i];
 const bonusGold=floor(base*m6BonusBp()/10000),total=base+bonusGold;
 if(!exRiskCashFits(total))return 0;
 const oldSerial=serial,o=exCargoMark(loot('coin',0,total),'coin');
 o.looted=true;
 // exCargoInsert preflights wallet, merges, full stack layout and M5
 // preservation before touching the bag. A refused pickup costs no item id.
 if(!insert(o)){serial=oldSerial;return 0}
 q.gone=true;list.splice(idx,1);g.remaining.splice(idx,1);
 g.picked+=base;g.bonus+=bonusGold;runStats().gold+=total;
 if(bonus.goldGuard)gainShield((trip.flags.shield||0)+perk('goldGuard','flat'));
 if(exSearchState)exScanBagDirty=true;
 label(p.x,p.y-56,'+'+Econ.format(total)+' 金',gold);
 sound('drop',q.x);burst(p.x,p.y-10,gold,3,.5);
 return total
}
function m6GroundUpdate(dt){
 const list=m6GroundViews();
 for(let i=list.length-1;i>=0;i--){
  const q=list[i];
  if(q.wait>0){q.wait-=dt;continue}
  const dist=range(q,p);
  if(dist>=92||!m6GroundReach(q)){q.pull=0;continue}
  q.pull+=342*dt;
  if(dist-q.pull>=10)continue;
  if(!m6GroundTake(q)){
   q.wait=1.8;q.pull=0;
   if(notice<=0)toast('金币未能入袋 · 请检查行囊和持金上限',1.6)
  }
 }
}
function m6GroundDraw(){
 for(const q of m6GroundViews()){
  if(!nearScreen(q)||!exTrialVisible(q)||!inSight(q))continue;
  const f=q.pull?min(1,q.pull/max(1,range(q,p))):0;
  const x=round(q.x+(p.x-q.x)*f),y=round(q.y+(p.y-q.y)*f);
  const count=q.large?6:2;
  glow(x,y-3,q.large?19:10,'#ffbd39',q.large?.5:.24);
  for(let i=0;i<count;i++)drawDrop({k:'coin',age:1,x:x+[0,-5,5,2,-2,0][i],y:y+[1,0,-1,-4,-5,-8][i]});
  const pulse=sin(t*4+q.x);
  if(pulse>.68){
   const top=y-(q.large?16:10);
   rect(x-2,top,5,1,'#fff3af');rect(x,top-3,1,7,white)
  }
 }
}
