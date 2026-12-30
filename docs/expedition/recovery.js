'use strict';
// The v31 reader, priest inventory and recovery transactions stay beta-only.
// Defer missing-script handling to the entry page before the first save read.
const M5_ENABLED=typeof Econ!=='undefined'&&Econ.enabled;
const M6_ENABLED=M5_ENABLED&&window.sdcPlatform?.m6Enabled===true;
// A restored trip retains its reward policy until its home snapshot commits.
let m6LegacyVersion=0;
// Emergency maintenance can pause new departures without disabling the
// v31 reader, settling an existing run twice or stranding priest inventory.
const M5_NEW_RUNS=true;
const EX_RISK_VERSION=1;
function exRiskCashFits(extra){
 return !M5_ENABLED||!exProfile?.priest||Econ.validGold(p.gold+vaultGold()+extra)
}
function exRiskText(code,values={}){
 const row=DB.byCode('ui_text','m5_'+code);
 return row.zh.replace(/\{(\w+)\}/g,(_,key)=>values[key])
}
function exRiskQuote(o){
 const q=Econ.quoteItem(o);
 return {itemId:o.id,fee:q.total,priceVersion:q.version}
}
function exRiskGear(o){return o?.kind==='gear'&&!o.mercy}
function exDepartureQuote(){
 const rows=[...p.gear,...p.bag].filter(exRiskGear).map(exRiskQuote);
 return {rows,total:ecoAmount(rows.reduce((sum,q)=>sum+q.fee,0))}
}
function exRiskPreview(){
 const {rows,total}=exDepartureQuote();
 return exRiskText('estimate',{count:rows.length,fee:Econ.format(total)})
}
function exBeginRisk(x){
 const {rows}=exDepartureQuote();
 // No second, slot-based list. An original that starts in the safe never
 // gains eligibility by moving it into the bag during this trip.
 Object.assign(x,{riskVersion:EX_RISK_VERSION,departureSerial:serial,recoverable:rows,
  safeGear:safe.items.filter(exRiskGear).map(o=>o.id),forfeited:[]})
}
function exReleaseRisk(x,id){
 const index=x.recoverable.findIndex(q=>q.itemId===id);
 if(index<0)return;
 x.recoverable.splice(index,1);
 x.forfeited.push(id)
}
function exRiskLabel(o,inSafe){
 if(inSafe)return trip.ex.safeGear.includes(o.id)?exRiskText('safe_exit'):'◆ 匣内保护';
 if(Econ.mercy(o))return exRiskText('mercy');
 if(exCargoProtected(o))return exRiskText('covered');
 if(trip.ex.forfeited.includes(o.id))return exRiskText('declined');
 return trip.ex.safeGear.includes(o.id)?'离营时在匣内 · 阵亡遗失':exRiskText('unsaved')
}
// Only the money stacks stay exposed after death. Keep their source lots
// until the existing ledger has accounted for every newly earned coin.
function exPlanDeath(x,tripId,bag,gear){
 const eligible=new Map(x.recoverable.map(q=>[q.itemId,q]));
 const coins=[],lost=[],entries=[],held=[];
 let mercyLost=0;
 for(const o of [...bag,...gear.filter(Boolean)]){
  const q=eligible.get(o.id);
  if(o.kind==='currency')coins.push(o);
  else if(Econ.mercy(o))mercyLost++;
  else if(q){
   const {fee,priceVersion}=q;
   const item={...o};
   delete item.exLots;
   entries.push({tripId,item,fee,priceVersion});
   held.push({...exDescribe(o),fee,priceVersion,value:fee})
  }else lost.push(exDescribe(o))
 }
 return {coins,lost,entries,held,heldValue:ecoAmount(exTotal(held)),mercyLost}
}
// Check the actual generated map plus the possible receipt before committing
// a departure or another night. Use the same byte and shape limits as import.
// The extra structures are only a budget probe, never part of the live save.
function exRiskHeadroom(s){
 const {entries,held,coins,lost,heldValue,mercyLost}=exPlanDeath(s.trip.ex,s.trip.id,s.hero.bag,s.hero.gear);
 return {entries,held,heldValue,mercyLost,lost,retained:[...coins,...s.safe.items].map(o=>exDescribe(o))}
}
function exRiskReportLine(r){
 const f=Econ.format;
 return exRiskText('saved')+' '+f(r.gold)+' 金 · '+exRiskText('held')+' '+r.held.length+' 件 / '+f(r.heldValue)+
  ' 金<br>'+exRiskText('lost')+' '+f(r.loss)+' 金 · 未兑现 '+(r.earned-r.spent)+' 印<br>'+
  (r.mercyLost?exRiskText('mercy_lost')+'<br>':'')
}
function exRiskDetails(r){
 return r.held.length?'<details><summary>'+exRiskText('held')+' · '+Econ.format(r.heldValue)+' 金</summary>'+exList(r.held)+'</details>':''
}
// Save gates use the version of the imported record, never the currently
// displayed screen. Old in-flight contracts keep the existing v30 format.
function exRiskSaveVersion(){
 if(!M5_ENABLED)return SAVE_VERSION;
 if(!Econ.active||(!home&&!trip?.ex?.riskVersion&&exProfile.priest===undefined))return 30;
 // M6 is a private v32 laboratory slot. It cannot read or publish v33.
 if(!M6_ENABLED&&exProfile.emberHeart)return 33;
 return m6LegacyVersion?31:SAVE_VERSION
}
function exValidRiskQuote(q,o){
 // The first immutable price revision is the installed 3501 catalogue.
 // When pricing changes, keep its reader before accepting another version.
 if(!q||!exRiskGear(o)||!Econ.validGold(q.fee)||!q.fee)return false;
 const calculated=exRiskQuote(o);
 return q.fee===calculated.fee&&q.priceVersion===calculated.priceVersion
}
function exValidateRisk(s,valid,int,item){
 const a=s.exProfile,x=s.trip?.ex,r=a.last;
 if(s.version<31){
  valid(a.priest===undefined&&x?.riskVersion===undefined&&x?.recoverable===undefined&&
   x?.departureSerial===undefined&&x?.safeGear===undefined&&x?.forfeited===undefined,'旧存档混入赎回记录');
  return
 }
 valid(M5_ENABLED&&s.economyVersion===1&&Array.isArray(a.priest),'牧师保管记录无效');
 const balance=[...s.hero.bag,...s.vault.items].reduce((n,o)=>n+(o.kind==='currency'?o.count:0),0);
 valid(Econ.validGold(balance),'行囊与仓库合计金币超限');
 const receipt=new Map();
 if(Array.isArray(r?.held))for(const line of r.held)receipt.set(line?.itemId,line);
 for(const entry of a.priest){
  valid(entry&&r&&int(entry.tripId,1,r.id),'装备保管趟次无效');
  const o=entry.item;
  item(o);
  valid(o.exLots===undefined&&exValidRiskQuote(entry,o),'装备赎回价格或来源无效');
  // A redeemed item may be absent, but every remaining item of the latest
  // death must agree with the historical receipt for that exact instance.
  if(entry.tripId===r.id){
   const line=receipt.get(o.id);
   valid(line&&line.fee===entry.fee&&line.priceVersion===entry.priceVersion&&
    line.key===o.key&&line.grade===o.grade&&line.name===o.name,'保管原件与战报不一致')
  }
 }
 if(!x)return;
 const cap=GEAR_SLOTS+BW*s.BH,limit=x.departureSerial;
 valid(x.riskVersion===EX_RISK_VERSION&&x.ledgerVersion===1&&x.gear===undefined&&
  int(limit,1,s.serial)&&Array.isArray(x.recoverable)&&Array.isArray(x.safeGear)&&
  Array.isArray(x.forfeited)&&x.recoverable.length+x.forfeited.length<=cap&&
  x.safeGear.length<=exCargoSafeWidthFor(s.safe.level)*(s.safe.level?2:1),'出征原件清单无效');
 const carried=[...s.hero.bag,...s.hero.gear.filter(Boolean),...s.safe.items];
 const live=new Map(carried.map(o=>[o.id,o])),originals=new Set();
 const claim=id=>{
  valid(int(id,1,limit-1)&&!originals.has(id),'出征装备身份重复或越界');
  originals.add(id)
 };
 for(const id of [...x.safeGear,...x.forfeited])claim(id);
 const sent=new Set(x.shipped.map(o=>o.itemId));
 for(const q of x.recoverable){
  claim(q?.itemId);
  const o=live.get(q.itemId),batch=o?.exLots;
  valid(!sent.has(q.itemId)&&exValidRiskQuote(q,o)&&batch?.length===1&&
   batch[0].from==='start'&&batch[0].id===q.itemId,'装备来源或出征报价无效')
 }
 for(const o of carried){
  if(!exRiskGear(o)||o.id>=limit||o.exLots?.[0]?.from!=='start')continue;
  valid(originals.has(o.id),'出征装备去向缺失')
 }
}
function exValidateRiskReport(s,r,valid,int,row){
 if(r.riskVersion===undefined){
  valid(r.held===undefined&&r.heldValue===undefined&&r.mercyLost===undefined,'旧战报混入赎回明细');
  return
 }
 valid(s.version>=31&&r.riskVersion===EX_RISK_VERSION&&r.ledgerVersion===1&&Array.isArray(r.held)&&
  r.held.length<=GEAR_SLOTS+BW*s.BH&&int(r.mercyLost,0,GEAR_SLOTS+BW*s.BH)&&
  r.held.every(o=>row(o)&&catalog[o.key][4]==='gear'&&o.count===1&&o.value===o.fee&&o.fee>0&&
   o.priceVersion===Econ.rule('version'))&&Econ.validGold(r.heldValue)&&r.heldValue===exTotal(r.held)&&
  (r.result==='death'?r.lost.every(o=>o.key!=='coin')&&r.retained.every(o=>o.where==='保险匣'||o.key==='coin'):
   !r.held.length&&!r.mercyLost),'装备保管战报无效')
}
