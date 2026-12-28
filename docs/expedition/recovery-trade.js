'use strict';
// A preview is an in-memory, one-use offer. It is never a save or a second
// owner of the items. Keep the old slot revision out of the public offer.
const exRedeemOffers=new WeakMap();
function exPriestReady(){
 return M5_ENABLED&&Econ.active&&home&&readyToSave&&!saveSuspended()&&!exBusy&&!exRetry&&
  Array.isArray(exProfile?.priest)
}
function exPriestRevision(){
 // Include unsaved inventory edits as well as the active slot's last commit.
 const slot=activeSaveKey();
 return JSON.stringify([slot,serial,BH,npcRebuilt('vault'),vault.level,unlockedWorldTier,career.unlockedWeapons,
  p.gear,p.bag,vault.items,safe.items,exProfile.priest])+'|'+ecoExpected.get(slot)
}
function exPriestPublish(s){
 // Retain existing references used by gear inspectors and camp selections.
 // Only money quantities and the placement of redeemed originals may change.
 if(s.exProfile.priest.length!==exProfile.priest.length){
  const remaining=new Set(s.exProfile.priest.map(q=>q.item.id));
  const returned=new Map(exProfile.priest.filter(q=>!remaining.has(q.item.id)).map(q=>[q.item.id,q.item]));
  for(const [live,draft] of [[p.bag,s.hero.bag],[vault.items,s.vault.items]]){
   const owned=new Map(live.map(o=>[o.id,o]));
   const items=draft.map(o=>{
    if(returned.has(o.id)){
     const {gx,gy,w,h,turned}=o;
     return Object.assign(returned.get(o.id),{gx,gy,w,h,turned})
    }
    const old=owned.get(o.id);
    if(o.kind==='currency'){
     old.count=o.count;
     if(o.exLots)old.exLots=o.exLots
    }
    return old
   });
   live.splice(0,live.length,...items)
  }
  exProfile.priest=exProfile.priest.filter(q=>remaining.has(q.item.id))
 }
 serial=s.serial;
 if(s.hero.gear[0]?.id!==p.gear[0]?.id){
  const weapon=s.hero.gear[0],old=vault.items.find(o=>o.id===weapon.id&&Econ.mercy(o));
  if(old)removeItem(vault.items,old);
  p.gear[0]=old||weapon;
  resetWeaponPose()
 }
 hudState='';saveTime=s.time;saveNotice()
}
function exPriestCommit(mutator){
 if(!exPriestReady())return {ok:false,error:'当前无法办理，请先检查本机存档'};
 const slot=activeSaveKey();
 let committed=false;
 exBusy=true;
 try{
  // Check provenance before removing a receipt. A broken price or duplicate
  // ID must not be made valid by consuming the offending row.
  const s=decodeProgress(JSON.stringify(snapshot()));
  mutator(s);
  const raw=JSON.stringify(s);
  decodeProgress(raw);
  if(slot!==activeSaveKey()||!readyToSave||!home)throw Error('当前角色已变化，请重新选择');
  try{ecoCommit(raw,true);committed=true}
  catch(e){
   // A browser can also throw during the read immediately after setItem.
   // Only a demonstrably unchanged slot allows retrying without a reload.
   try{if(localStorage.getItem(slot)!==ecoExpected.get(slot))readyToSave=false}
   catch{readyToSave=false}
   const error=readyToSave?'本机保存失败，请检查存储空间后重试':'存档已变化，请重新读取并核对交易结果';
   saveNotice(error);
   return {ok:false,error}
  }
  // Publish just the affected camp inventories. A full restore would also
  // clear dialogue, run unlock checks and change the active panel.
  exPriestPublish(s);
  if(!gmMode)try{window.sdcCloud?.saved(s)}catch(e){console.warn('本机交易已完成，云端同步待重试',e)}
  return {ok:true,error:''}
 }catch(e){
  // A UI or pose refresh failure cannot undo the local transaction. Prevent
  // the old in-memory inventory from overwriting the verified save.
  if(committed){
   readyToSave=false;
   return {ok:false,committed:true,error:'本机交易已完成，请重新读取存档以刷新装备'}
  }
  return {ok:false,error:e.message||'交易条件已变化，请重新选择'}
 }finally{exBusy=false}
}

// Only mutate detached containers. The same packing pass runs on the saved
// candidate at confirmation, after the wallet has released any emptied cells.
function exRedeemPlan(id,rows,bag,store){
 const selected=id==='all'?rows.slice():rows.filter(q=>q.item.id===id);
 const result={ok:false,error:'',id,count:selected.length,total:0,balance:campGold(),after:0,
  bagCount:0,vaultCount:0,placements:[]};
 const fail=error=>({...result,error});
 if(!selected.length)return fail('暂无待赎装备');
 if(!Econ.validGold(result.balance))return fail('可用金币异常，请检查存档');
 const ids=new Set();
 for(const entry of selected){
  const o=entry.item;
  if(ids.has(o.id)||!exValidRiskQuote(entry,o))return fail('装备记录或报价已变化，请重新选择');
  ids.add(o.id);
  if(!Econ.validGold(result.total+entry.fee))return fail('总价超过上限，请逐件赎回');
  result.total+=entry.fee
 }
 if(result.total>result.balance)return fail('尚缺 '+Econ.format(result.total-result.balance)+' 金');
 result.after=result.balance-result.total;
 let due=result.total;
 for(const list of [bag,store]){
  for(const o of [...list])if(due&&o.kind==='currency'){
   const amount=min(o.count,due);
   exCargoDebit(o,amount);due-=amount;
   if(!o.count)list.splice(list.indexOf(o),1)
  }
 }
 if(due)return fail('可用金币已变化，请重新选择');
 selected.sort(({item:a},{item:b})=>b.w*b.h-a.w*a.h||a.id-b.id);
 const built=npcRebuilt('vault');
 for(const {item} of selected){
  let cell=locate(bag,item),where='bag';
  if(!cell&&built){cell=locate(store,item,VW,vaultRows());where='vault'}
  if(!cell)return fail(built?'没有足够的连续空间，请整理行囊或仓库':'仓库尚未重建，请先整理行囊');
  const list=where==='bag'?bag:store;
  list.push(Object.assign(item,cell));
  result.placements.push({itemId:item.id,where,...cell});
  if(where==='bag')result.bagCount++;else result.vaultCount++
 }
 result.ok=true;
 return result
}
function exRedeemQuote(id){
 if(!exPriestReady())return {ok:false,error:'当前无法办理，请先检查本机存档'};
 const rows=id==='all'?exProfile.priest:exProfile.priest.filter(q=>q.item.id===id);
 const quote=exRedeemPlan(id,structuredClone(rows),structuredClone(p.bag),structuredClone(vault.items));
 if(quote.ok)exRedeemOffers.set(quote,{revision:exPriestRevision(),plan:JSON.stringify(quote)});
 return quote
}
function exRedeemCommit(quote){
 const offer=exRedeemOffers.get(quote);
 const stale='装备、金币或存放位置已变化，请重新确认';
 if(!offer)return {ok:false,error:stale};
 exRedeemOffers.delete(quote);
 const result=exPriestCommit(s=>{
  if(offer.revision!==exPriestRevision()||offer.plan!==JSON.stringify(quote))throw Error(stale);
  const a=s.exProfile;
  const check=exRedeemPlan(quote.id,a.priest,s.hero.bag,s.vault.items);
  if(offer.plan!==JSON.stringify(check))throw Error(stale);
  a.priest=quote.id==='all'?[]:a.priest.filter(q=>q.item.id!==quote.id)
 });
 return result.ok?quote:result
}
