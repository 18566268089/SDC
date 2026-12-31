'use strict';
// Always validate the incoming route. Never roll replacements when loading an
// old rule revision. Unseen items must still match the shape and site stamped
// at creation. Revealed items may have been moved, rotated or left behind.
function exLootValidate(raw,level,valid,num,int){
 const m=level?.route?.exMap,x=raw.trip?.ex;
 const onSub=!!(x?.curFloor&&typeof exFloors==='object'&&m?.floors?.length&&x.curFloor!==exFloors.mainFloorId(m));
 const boxes=(onSub?x.floorCache?.[exFloors.mainFloorId(m)]?.chests:level?.chests)||[];
 if(!m?.lootVersion){
  valid(m?.lootVersion===undefined&&m?.lootState===undefined&&!x?.treasureLog&&
    boxes.every(b=>!b.exVault&&!b.exSearch?.site&&b.exSearch?.purpose!=='vault'),'珍宝版本缺失');
  return
 }
 const state=m.lootState,log=x?.treasureLog,cfg=exCfg('treasure');
 valid(Econ.active&&m.version===3&&m.lootVersion===1&&state&&state.night===raw.cycle&&state.tier===raw.worldTier&&
  state.tripId===raw.trip.id&&int(state.seed,0,4294967295)&&int(state.rulesRevision,1)&&
  num(state.luck,0,1e6)&&num(state.credit,0,exCfg('search').cap+.00001)&&Array.isArray(state.vaults)&&
  Array.isArray(log),'珍宝地图记录无效');
 const journal=new Map(),seenSlots=new Set(),places=new Set();
 for(const row of log){
  const d=Econ.meta(row?.key);
  valid(d?.relic&&d.relic.pool!=='常规收藏品'&&int(row.id,1,raw.serial-1)&&!journal.has(row.id)&&
   int(row.zone,0,8)&&int(row.night,1,raw.cycle)&&typeof row.tag==='string'&&
   ['normal','rich','vault'].includes(row.source)&&['seen','taken','bonusLost'].every(k=>typeof row[k]==='boolean')&&
   (!row.taken||row.seen)&&[row.value,row.cells,row.removed,row.removedCells,row.removedValue].every(Econ.validGold),'珍宝收获记录无效');
  journal.set(row.id,row)
 }
 if(x.cargo.code==='relic'){
  const q=m.sites.find(a=>a.tag===state.orderTag);
  valid(q&&q.z===x.cargo.zone&&exCfg('search').pools[q.kind]?.includes('relic'),'藏品委托位置无效')
 }else valid(state.orderTag===null,'异常的委托保留位');
 const checkFace=(b,q,source,page)=>{
  const a=b.exSearch,stamp=a?.site,vault=source==='vault';
  valid(a&&stamp&&stamp.tag===q.tag&&stamp.zone===q.z&&stamp.tripId===state.tripId&&stamp.night===state.night&&
   stamp.source===source&&stamp.lootVersion===1&&stamp.rulesRevision===state.rulesRevision&&
   a.zone===q.z&&a.purpose===q.kind&&b.size===q.size&&Array.isArray(a.order)&&a.slots,'容器来源与地点不符');
  let count=0;
  for(const [i,id] of a.order.entries()){
   const s=a.slots[id],t=s?.treasure;
   if(!t)continue;
   const d=Econ.meta(t.key),row=journal.get(id),o=b.items.find(v=>v.id===id),known=i<b.revealed;
   const common=d?.relic?.pool==='常规大型珍宝';
   valid(row&&row.night===state.night&&row.key===t.key&&row.zone===q.z&&row.tag===q.tag&&row.source===source&&
    !seenSlots.has(id)&&row.seen===known&&s.fixed===true&&!s.earn&&!s.supply&&!raw.exSearchLuck.claims[id]&&
    (state.tier||d.grade<4)&&(!common||d.grade>=(vault?2:boxGradeFloor(q.size,state.tier)))&&
    (!vault||common===(page===0))&&exTreasureWeight(t.key,q.z)>0,'专用槽内容或资格无效');
   valid(typeof t.turned==='boolean'&&t.w===(t.turned?d.h:d.w)&&t.h===(t.turned?d.w:d.h)&&
    int(t.gx,0,q.size-t.w)&&int(t.gy,0,q.size-t.h),'珍宝原占格无效');
   if(o)valid(o.key===t.key&&o.grade===d.grade&&o.known===known&&o.count===1&&
    (known||['gx','gy','w','h','turned'].every(k=>o[k]===t[k]))&&
    o.exLots?.length===1&&o.exLots[0].id===id&&o.exLots[0].from==='search'&&o.exLots[0].zone===q.z,'珍宝实例与锁槽不符');
   else valid(known&&row.taken,'珍宝在取走前消失');
   seenSlots.add(id);count++
  }
  valid(vault?count===1&&b.total===1&&a.full&&!a.quick&&!a.locked:count<=1,'珍宝位数量无效');
  if(state.orderTag===q.tag)valid(a.order.some(id=>a.slots[id]?.earn),'藏品委托搜点已被覆盖')
 };
 for(const q of m.sites){
  const b=boxes.find(o=>o.exPlace===q.tag);
  valid(b&&!b.exVault,'普通搜点被错误替换');
  if(cfg.treasureSources.includes(q.kind))checkFace(b,q,q.rich?'rich':'normal',0);
  else valid(!b.exSearch?.site,'禁止在此处生成珍宝')
 }
 const permissions=new Set();
 for(const v of state.vaults){
  const source=boxes.find(o=>o.exPlace===v.proof),q=m.mural;
  const b=boxes.find(o=>o.exPlace===v.tag),a=b?.exVault;
  valid(q&&v.tag==='vault-'+q.tag&&b&&a&&b.x===q.x&&b.y===q.y&&b.z===q.z&&!places.has(v.tag)&&
   source?.exSearch?.site&&!source.exSearch.locked&&!permissions.has(v.proof)&&
   m.sites.some(o=>o.tag===v.proof&&!o.secret&&o.kind!=='locked')&&
   ['clue','ready','opened','counted'].every(k=>typeof v[k]==='boolean')&&
   !(v.ready&&v.opened)&&(v.ready||v.opened)===source.searched,'宝库凭据或位置无效');
  places.add(v.tag);permissions.add(v.proof);
  valid(int(a.page,0,a.other?1:0)&&v.counted===(b.searched||!!a.other?.searched)&&
   (v.opened||!a.page&&!v.counted&&[b,a.other].filter(Boolean).every(p=>p.exSearch.order.every(id=>p.exSearch.slots[id].seconds===0))),
   '宝库展位状态无效');
  const site={...q,tag:v.tag,size:exVaultText().side,kind:'vault'};
  checkFace(b,site,'vault',a.page);
  if(a.other)checkFace(a.other,site,'vault',1-a.page)
 }
 for(const b of boxes){
  valid(!b.exVault||places.has(b.exPlace),'宝库缺少主记录');
  if(!b.exPlace)valid(!b.exVault&&!b.exSearch?.site&&b.exSearch?.purpose==='cursed','未登记的地图搜点');
  if(!b.exVault)valid(b.exSearch?.purpose!=='vault','宝库未关联入口')
 }
 for(const b of exVaultPages(boxes))for(const o of b.items){
  const special=Econ.meta(o.key)?.relic;
  if(!o.known&&special&&special.pool!=='常规收藏品')valid(b.exSearch.slots[o.id]?.treasure&&seenSlots.has(o.id),'新增珍宝进入普通槽')
 }
 if(Array.isArray(m.floors)){
  for(const f of m.floors){
   if(f.main)continue;
   const subBoxes=onSub&&x.curFloor===f.id?level?.chests:x?.floorCache?.[f.id]?.chests;
   if(!Array.isArray(subBoxes)||!subBoxes.length)continue;
   const lb=f.lootBonus||1;
   for(const q of f.sites||[]){
    const b=subBoxes.find(o=>o.exPlace===q.tag);
    if(!b)continue;
    const sz=Math.min(5,(q.size||4)+(lb>=1.3&&q.kind!=='medical'&&q.kind!=='key'?1:0));
    const rich=!!(q.rich||lb>=1.2);
    if(cfg.treasureSources.includes(q.kind))checkFace(b,{...q,size:sz,rich},rich?'rich':'normal',0);
    else valid(!b.exSearch?.site,'禁止在多层搜点生成珍宝')
   }
  }
 }
 valid(log.every(row=>row.night!==state.night||seenSlots.has(row.id)),'宝库或珍宝记录不完整')
}
