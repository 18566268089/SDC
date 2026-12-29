'use strict';
// The original item is sold like before. Only fresh, protected search lots
// enter the return history. A ceremony belongs to one in-memory settlement.
const EX_EMBER_HEART_KEY='exUltimateCurio';
const exHeartPending=new WeakSet();

// A cosmetic choice in the existing slot. Never append a reward-bearing
// achievement to the counter, and never re-equip on a repeat visit.
function exHeartWearsTitle(){
 return !exRetry&&achievements.title===exHeartText('title')&&exHeartHonored()
}
function exHeartEquipEmpty(ac){
 if(!ac.title)ac.title=exHeartText('title')
}

function exHeartDiscovered(o){
 if(!Econ.active||!o.known||o.key!==EX_EMBER_HEART_KEY)return false;
 const x=trip?.ex,line=x?.treasureLog?.find(v=>v.id===o.id&&v.key===o.key);
 if(!line||line.seen)return false;
 const order=x.emberHeartOrder??=[];
 if(order.includes(o.id))return false;
 order.push(o.id);
 return true
}

// Capture provenance before a shipment moves to the vault or exLots is removed.
// Ordinary unsplit treasures retain their original id. A generated gift/drop
// must never grant this honour, even though it can have economic value.
function exHeartReceipt(o,row){
 if(o.key===EX_EMBER_HEART_KEY&&o.exLots?.some(exCargoFresh)){
  const source=o.exLots.find(l=>l.from==='search');
  if(source?.id!==o.id)row.heartSourceId=source?.id??null
 }
 return row
}
function exHeartKept(o){
 return o.key===EX_EMBER_HEART_KEY&&o.heartSourceId!==null&&(o.freshCount??o.fresh)>0
}
function exHeartRows(retained,shipped){
 return [...(retained||[]).filter(exHeartKept),...(shipped||[]).filter(exHeartKept)]
}
function exHeartFirstZone(x,rows){
 const ids=new Set(rows.map(o=>o.heartSourceId??o.itemId));
 const matches=(x.treasureLog||[]).filter(o=>o.key===EX_EMBER_HEART_KEY&&o.seen&&ids.has(o.id));
 if(!matches.length)return null;
 // An in-flight pre-M7 save can contain several already revealed objects.
 // Earlier nights come first. Within one night, unknown order stays unknown.
 const night=matches.reduce((n,o)=>Math.min(n,o.night),Infinity);
 const group=matches.filter(o=>o.night===night);
 const ranks=new Map((x.emberHeartOrder||[]).map((id,i)=>[id,i]));
 const older=group.filter(o=>!ranks.has(o.id));
 if(older.length)return older.every(o=>o.zone===older[0].zone)?older[0].zone:null;
 return group.reduce((a,b)=>ranks.get(a.id)<ranks.get(b.id)?a:b).zone
}
function exHeartLegacy(){
 return {v:1,legacy:true,firstDay:null,firstZone:null,returnTrips:0,lastTripId:null}
}
function exHeartRecord(x,r,first){
 if(!Econ.active)return;
 const rows=exHeartRows(r.retained,r.shipped);
 if(!rows.length)return;
 let h=exProfile.emberHeart;
 if(h?.lastTripId!=null&&r.id<=h.lastTripId)return;
 if(first.includes(EX_EMBER_HEART_KEY)){
  const now=new Date(),pad=n=>String(n).padStart(2,'0');
  const firstDay=String(now.getFullYear()).padStart(4,'0')+'-'+pad(now.getMonth()+1)+'-'+pad(now.getDate());
  h={v:1,legacy:false,firstDay,firstZone:exHeartFirstZone(x,rows),returnTrips:0,lastTripId:null};
  exHeartEquipEmpty(achievements);
  exHeartPending.add(r)
 }
 h??=exHeartLegacy();
 h.returnTrips++;
 h.lastTripId=r.id;
 exProfile.emberHeart=h
}
function exHeartCommitted(r){
 if(!exHeartPending.delete(r))return;
 try{exHeartPlay()}catch(err){console.warn('首获演出未能播放',err)}
}
function exHeartReturnText(r){
 const h=exProfile.emberHeart;
 if(!h||h.lastTripId!==r.id)return '';
 const rows=exHeartRows(r.retained,r.shipped);
 if(!rows.length)return '';
 const labels=[exHeartText(!h.legacy&&h.returnTrips===1?'first':'again'),catalog[EX_EMBER_HEART_KEY][1]];
 if(rows.some(o=>o.where==='保险匣'))labels.push(exHeartText('safe'));
 if(rows.some(o=>r.shipped.includes(o)))labels.push(exHeartText('sent'));
 if(!h.legacy&&h.returnTrips===1)labels.push(exHeartText('title_unlocked'));
 return labels.join(' · ')
}

function exHeartValidDay(day){
 if(typeof day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(day)||day.startsWith('0000'))return false;
 const date=new Date(day+'T00:00:00Z');
 return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===day
}
function exHeartValidate(s,valid){
 const a=s.exProfile,x=s.trip?.ex,r=a.last;
 const isId=id=>Number.isSafeInteger(id)&&id>0;
 const order=x?.emberHeartOrder;
 if(order!==undefined){
  const seen=new Set((x.treasureLog||[]).filter(o=>o.key===EX_EMBER_HEART_KEY&&o.seen).map(o=>o.id));
  valid(Array.isArray(order)&&order.length<=seen.size&&order.every(id=>seen.delete(id)),'烬月之心揭晓记录无效')
 }
 // A retained line records a count in fresh. A shipment uses fresh for
 // value and freshCount for quantity. No single source can fund two lines.
 function sources(retained,shipped,lost){
  const used=new Set();
  for(const list of [retained,shipped,lost])for(const line of list||[]){
   const ref=line.heartSourceId;
   if(ref!==undefined)valid(line.key===EX_EMBER_HEART_KEY&&
    (ref===null||isId(ref)&&ref<s.serial&&ref!==line.itemId),'烬月之心来源无效');
   if(line.key!==EX_EMBER_HEART_KEY)continue;
   valid(list===shipped||line.freshCount===undefined,'烬月之心新获数量无效');
   const id=ref??line.itemId;
   if(id===undefined)continue; // A pre-ledger record can lack an instance id.
   valid(!used.has(id),'烬月之心来源重复');
   used.add(id)
  }
 }
 if(x)sources(null,x.shipped,null);
 if(r)sources(r.retained,r.shipped,r.lost);
 const returned=a.returned.includes(EX_EMBER_HEART_KEY);
 const latest=r&&exHeartRows(r.retained,r.shipped).length>0;
 if(!returned){
  valid(s.version!==33&&a.emberHeart===undefined&&!latest,'烬月之心带回证据不一致');
  return
 }
 if(a.emberHeart===undefined&&s.version!==33){
  a.emberHeart=exHeartLegacy();
  exHeartEquipEmpty(s.achievements)
 }
 const h=a.emberHeart;
 valid(h&&typeof h==='object'&&!Array.isArray(h)&&h.v===1&&typeof h.legacy==='boolean'&&
  Number.isSafeInteger(h.returnTrips)&&h.returnTrips>=0,'烬月之心纪念记录无效');
 valid(h.legacy?h.firstDay===null&&h.firstZone===null:
  h.returnTrips>0&&exHeartValidDay(h.firstDay)&&(h.firstZone===null||
   Number.isInteger(h.firstZone)&&h.firstZone>=0&&h.firstZone<expedition.zones.length),'烬月之心首次带回资料无效');
 valid(h.returnTrips===0?h.lastTripId===null:r&&isId(h.lastTripId)&&h.returnTrips<=h.lastTripId&&
  h.lastTripId<=r.id&&(h.lastTripId===r.id)===latest,'烬月之心带回趟次无效')
}
