'use strict';
// Only the two district attributes are conveyed. Never ask the search generator
// to roll a preview. Where the player stands and what they saw belong to this night.
function exSignalDraw(o,m){
 const ruin=o.kind==='outpost',seen=ruin?m.discoveries.includes('outpost'):m.scanned.includes(o.z);
 const color=seen?'#aa997e':'#78ebd1';
 local(o.x,o.y,1,()=>{
  oval(0,1,15,5,'#0a0b15a0');
  for(const dx of [-7,7]){rect(dx-2,-24,4,25,'#231923');rect(dx-1,-22,2,21,'#a76b49')}
  rect(-12,-24,24,5,ink);rect(-11,-23,22,2,'#c9895b');
  if(ruin){
   brick(-16,-10,13,9,'#584858','#a0735d',ink);
   brick(6,-6,10,6,'#575066','#aa9276',ink);
   line(-9,-22,9,-3,'#744636',3);return
  }
  rect(-1,-50,3,27,'#b07b51');poly(color,1,-50,18,-47,12,-42,19,-37,1,-39);
  if(!seen)glow(5,-43,18,color,.35);
  c.save();c.textAlign='center';c.font='bold 10px Microsoft YaHei';
  rect(-23,-65,46,14,'#12141fee');c.fillStyle=color;
  c.fillText(seen?'已侦察':'侦察旗',0,-55);c.restore()
 })
}
function exWorldScout(m){
 const d=exCfg('map').discoveries;
 // Preserve only confirmed sightings in the atlas. Fog uncovering from a
 // watchtower must never mark loot inside a room or through a ridge.
 for(const box of chests){
  if(!box.exSeen&&range(box,p)<244&&inSight(box)&&exWorldVisible(box,m)&&combatSight(p,box))box.exSeen=true
 }
 for(const o of m.scouts){
  if(m.scanned.includes(o.z)||range(o,p)>d.signalRadius||!exWorldReach(p,o,m))continue;
  const target=exMapIntelligence(m,o.target,true).known?
   m.order.find(z=>!exMapIntelligence(m,z,true).known)??o.target:o.target;
  m.scanned.push(o.z);
  if(!m.intel.includes(target))m.intel.push(target);
  const intel=exMapIntelligence(m,target,true);
  toast('侦察 · '+exMapSector(target)+'　物资'+intel.loot+' · 守备'+intel.risk,2.5);saveSoon()
 }
 for(const o of [m.bonus,m.outpost]){
  if(!o||m.discoveries.includes(o.kind))continue;
  const points=o.kind==='island'||o.kind==='tunnel'?[o,{x:o.left,y:o.y},{x:o.right,y:o.y}]:[o];
  if(!points.some(q=>range(q,p)<=d.signalRadius&&exWorldReach(p,q,m)))continue;
  m.discoveries.push(o.kind);
  if(o===m.bonus){bakeMap();fogDirty=true}
  toast('发现'+d.labels[o.kind]+(o.kind==='tunnel'?' · 山道可双向通行':o.kind==='island'?' · 沿浅滩往返':' · 可搜寻遗物'),2.5);
  saveSoon()
 }
}
// Public atlas omits the island, causeway and mine tunnel until the mouth has
// actually been reached. Camp watchtowers can otherwise uncover distant fog.
function exPublicTerrain(m){
 const b=m?.bonus;
 if(!b||m.discoveries.includes(b.kind)||b.kind==='caravan')return null;
 return exLandSurface(route,true)
}
function exIntelTip(m){
 return '<div class="mHint">'+exCfg('map').world.tips[m.form]+' · 靠近侦察旗补全情报</div>'
}
function exIntelControls(m){
 if(m.version!==3)return '';
 const d=exCfg('map').discoveries,tip=m6Active()?'':exIntelTip(m);
 if(!d.paid||m6Active()&&!m6ServiceEnabled('intel'))return tip;
 const ids=m.zones.filter(z=>!exMapIntelligence(m,z).known);
 if(!ids.length)return tip;
 if(m6Active()){
  const price=m6ServiceConfig().intelGold,short=Math.max(0,price-campGold());
  return '<div class="mHint" style="color:#ffd782">点未知区查看物资与守备 · 每区 '+Econ.format(price)+' 金 · 换图失效'+
   (short?' · 还差 '+Econ.format(short)+' 金':'')+'</div><div class="diffRow" style="display:grid;grid-template-columns:repeat(4,1fr)">'+
   ids.map(z=>'<button type="button" data-do="exmap-intel-'+z+'" '+(short?'disabled':'')+'>情报 · '+exMapSector(z)+'</button>').join('')+'</div>'
 }
 return tip+'<div class="mHint">购买本图情报 · 每区 '+Econ.format(Econ.gold(d.price))+' 金，换图失效</div><div class="mCovGrid">'+
  ids.map(z=>button('购买 · '+exMapSector(z),'exmap-intel-'+z,false,campGold()<Econ.gold(d.price))).join('')+'</div>'
}
function exIntelCheck(m,z,price){
 if(!m6ServiceEnabled('intel')||!Number.isSafeInteger(price)||price<=0||price!==m6ServiceConfig().intelGold)return '情报报价已变化，请重新选择';
 if(!home||!exMapPanel||modal!=='gate'||m.version!==3||exMapPreview()!==m||!m.zones.includes(z))return '地图已更换，请重新选择';
 if(exMapIntelligence(m,z).known||exProfile.map.paid.includes(z))return '该区情报已知';
 if(campGold()<price)return '还差 '+Econ.format(price-campGold())+' 金';
 return ''
}
function exIntelBuy(m,z,offer){
 if(m6Active()){
  if(!offer||offer.m!==m||offer.op!=='intel'||Number(offer.value)!==z)return false;
  const result=m6ServiceCommit(()=>{
   const error=exIntelCheck(m,z,offer.price);
   if(error)throw Error(error);
   if(!spend(offer.price))throw Error('金币不足');
   exProfile.map.paid=[...m.paid,z]
  });
  // The generated preview is a cache. Do not reveal a region before the
  // corresponding payment and entitlement have reached local storage.
  if(!result.ok){toast(result.error,2.5);return false}
  m.paid=exProfile.map.paid.slice();
  const info=exMapIntelligence(m,z);
  toast(exMapSector(z)+' · 物资'+info.loot+' · 守备'+info.risk,2.5);
  return true
 }
 const d=exCfg('map').discoveries;
 if(!d.paid||!Number.isSafeInteger(d.price)||d.price<=0||exBusy||!home||m.version!==3||
  exMapPreview()!==m||!m.zones.includes(z)||exMapIntelligence(m,z).known||campGold()<Econ.gold(d.price))return false;
 const before=decodeProgress(JSON.stringify(snapshot()));
 exBusy=true;
 try{
  if(!spend(Econ.gold(d.price)))throw Error('金币不足');
  m.paid.push(z);exProfile.map.paid=m.paid.slice();
  if(!saveGame({forceDisk:true,exCommit:true}))throw Error('情报未保存');
  return true
 }catch{
  restoreProgress(before);exMapCache=null;exMapPanel=true;
  toast('情报未保存 · 本次购买已撤销');return false
 }finally{exBusy=false}
}
function exNearestExit(){
 const m=route.exMap;
 if(m.version===3)return exTravelExit(m);
 return m.exits.slice().sort((a,b)=>range(p,a)-range(p,b))[0]
}
function exExitHint(q){
 if(!q)return '路线未知，请在地图上查看固定出口';
 if(q.cost==null)return '固定出口 · 直线约 '+round(range(p,q)/10)+' 米';
 return (q.kind==='entry'?'原入口 · 只能回营':'固定出口')+' · 沿已知通路约 '+round(q.cost/10)+' 米'
}
function exLocalExitHint(){
 if(!exActive()||route.exMap.version!==3)return '';
 const m=route.exMap;
 if(![...m.exits,...(mode?[]:[route.entry])].some(q=>range(p,q)<200))return '';
 const q=exNearestExit();
 return q&&q.cost<240&&q.cost>0?(q.kind==='entry'?'原入口':'固定出口')+' · 约 '+Math.ceil(q.cost/10)+' 米':''
}
