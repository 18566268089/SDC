'use strict';
// C3 uses the live map, never the briefing. Materialise each eligible site once.
// Only its immutable identity and actual contents survive, not a table of odds.
function exLootBegin(m){
 if(!Econ.active||m.version!==3)return;
 const cfg=exCfg('treasure'),x=trip.ex;
 exTreasureIndex();
 m.lootVersion=1;
 const state=m.lootState={
  seed:Math.floor(exTreasureUnit(m.seed,'treasure',cycle)*4294967296),
  tripId:trip.id,night:cycle,tier:worldTier,rulesRevision:cfg.treasureCalibration.version,
  luck:calcLuckState().playerLuck,credit:exSearchLuck.credit,orderTag:null,vaults:[]
 };
 x.treasureLog??=[];
 if(x.cargo.code==='relic'){
  const zone=x.cargo.bound?x.cargo.zone:m.mural.z;
  // Prefer a public, unlocked container. Protect an ordinary roll, not a
  // guaranteed relic or a second independent jackpot.
  const sites=m.sites.filter(q=>q.z===zone&&!q.secret&&exCfg('search').pools[q.kind]?.includes('relic'));
  const target=sites.find(q=>q.kind!=='locked'&&cfg.treasureSources.includes(q.kind))||sites[0];
  if(!target)throw Error('本图缺少委托搜点');
  state.orderTag=target.tag
 }
}
function exLootContext(site,state,occupied){
 const {z:zone,kind,size,rich,tag}=site,source=kind==='vault'?'vault':rich?'rich':'normal';
 return {zone,tag,kind,size,rich:!!rich,source,tier:state.tier,seed:state.seed,luck:state.luck,credit:state.credit,
  tripId:state.tripId,night:state.night,lootVersion:1,rulesRevision:state.rulesRevision,occupied}
}
function exLootItem(entry,z){
 const {key,grade,gx,gy,w,h,turned}=entry;
 const o=loot(key,grade);
 if(o.grade!==grade||o.w!==(turned?h:w)||o.h!==(turned?w:h))throw Error('珍宝占格与目录不符');
 return exCargoMark(Object.assign(o,{gx,gy,w,h,turned,known:false}),'search',z)
}
function exLootTag(box,ctx,item,removed=[],bonusLost=false){
 const {tag,zone,source,tripId,night,lootVersion,rulesRevision}=ctx;
 const meta=box.exSearch;
 meta.site={tag,zone,source,tripId,night,lootVersion,rulesRevision};
 if(!item)return;
 const {id,key,gx,gy,w,h,turned}=item;
 const slot=meta.slots[id];
 Object.assign(slot,{fixed:true,earn:false,supply:false,treasure:{key,gx,gy,w,h,turned}});
 // The value removed is a comparison against the generated, pre-search
 // contents. Do not roll the replaced ordinary slots or touch exploration credit.
 trip.ex.treasureLog.push({id,key,zone,night,tag,source,seen:false,taken:false,bonusLost,
  removed:removed.length,removedValue:exValue(removed),removedCells:removed.reduce((s,o)=>s+o.w*o.h,0),
  value:price(item),cells:w*h})
}
function exLootMark(id,field){
 const line=trip?.ex?.treasureLog?.find(row=>row.id===id);
 if(line)line[field]=true
}
function exLootPack(box,site,guarantee,bonusItem){
 const state=route.exMap.lootState,z=site.z,medical=site.kind==='medical'?box.items[0]:null;
 const required=medical||guarantee;
 const occupied=required?[{gx:0,gy:0,w:required.w,h:required.h}]:[];
 const order=state.orderTag===site.tag;
 if(order)occupied.push({gx:required?1:0,gy:0,w:1,h:1});
 const ctx=exLootContext(site,state,occupied);
 const {primary}=exTreasureRoll(ctx);
 let treasure,removed=[],bonusLost=false;
 if(primary){
  treasure=exLootItem(primary,z);
  const original=box.items,items=[];
  const place=o=>{
   const dest=locate(items,o,box.size,box.size);
   if(!dest)return false;
   items.push(Object.assign(o,dest));return true
  };
  if(required)items.push(Object.assign(required,{gx:0,gy:0}));
  if(!fits(items,treasure,treasure.gx,treasure.gy,box.size,box.size))throw Error('珍宝与保留物冲突');
  items.push(treasure);
  // Remove one discretionary position. A compact fallback can use a real gap
  // even where the historical skyline packer cannot represent it.
  const flexible=original.filter(o=>o!==required&&o!==bonusItem);
  if(flexible.length>Number(order))removed.push(flexible.pop());
  for(const o of flexible)if(!place(o))removed.push(o);
  if(order&&!items.some(o=>o!==treasure&&o!==required)){
   const compact=exSearchSeed('material',box.size,z,true);
   if(!place(compact))throw Error('委托预留空间不足')
  }
  if(bonusItem&&original.includes(bonusItem)&&!place(bonusItem)){removed.push(bonusItem);bonusLost=true}
  box.items=items
 }
 exSearchPrepare(box,{purpose:site.kind,zone:z,bonusItem,guarantee,medical,treasure});
 exLootTag(box,ctx,treasure,removed,bonusLost);
 return box
}
function exLootCheckOrder(m){
 const tag=m.lootState?.orderTag;
 if(!tag)return;
 const b=chests.find(b=>b.exPlace===tag);
 if(!b||!exCfg('search').pools[b.exSearch.purpose]?.includes('relic')||
    !b.exSearch.order.some(id=>b.exSearch.slots[id].earn))throw Error('委托区域没有普通搜索位')
}
// Preview answers eligibility only. A player's inventory and the map preview
// never consult the site's actual draw.
function exLootCanTrack(a,key,tier){
 const plan=exTreasurePlan({zone:a.z,tier,source:a.rich?'rich':'normal',kind:a.kind,size:a.size});
 return [plan.large,plan.rare,plan.ultimate].some(pool=>pool.some(o=>o.key===key&&o.prob>0))
}
