'use strict';
// The map still stores pre-C3 units. All other price fields here are final gold.
function m6ServiceConfig(){
 const d=exCfg('map').discoveries;
 return {...m6Config().service,intelGold:Econ.gold(d.price)}
}
function m6ServiceEnabled(key){
 return m6Active()&&m6Config()?.service?.[key]===true&&
  (key!=='intel'||exCfg('map').discoveries?.paid===true)
}
function m6AwaitingChoice(){
 return M6_ENABLED&&home&&!!exProfile?.reforge
}

// Roll back in place. Selection, previews and the equipment screen retain
// references into these trees, including stacks removed by spend().
function m6ServiceCheckpoint(){
 const records=new Map();
 function record(o){
  if(!o||typeof o!=='object'||records.has(o)||Object.isFrozen(o))return;
  const copy=Array.isArray(o)?o.slice():{...o};
  records.set(o,copy);
  for(const v of Object.values(copy))record(v)
 }
 const roots=[p.bag,p.gear,vault.items,safe.items,exProfile,services,discoveredRelics,pendingRelics];
 const before=[serial,p.hp,p.st,found,story.ravenHalfUsed];
 roots.forEach(record);
 return ()=>{
  [p.bag,p.gear,vault.items,safe.items,exProfile,services,discoveredRelics,pendingRelics]=roots;
  [serial,p.hp,p.st,found,story.ravenHalfUsed]=before;
  for(const [o,copy] of records){
   if(Array.isArray(o))o.splice(0,o.length,...copy);
   else{
    for(const key of Object.keys(o))if(!Object.hasOwn(copy,key))delete o[key];
    Object.assign(o,copy)
   }
  }
  hudState=''
 }
}
function m6ServiceCommit(apply,allowPending=false){
 const refuse=error=>({ok:false,error});
 if(!m6Active()||!home||!readyToSave||exBusy||exRetry||saveSuspended())
  return refuse('当前无法办理，请先检查本机存档');
 if(m6AwaitingChoice()!==allowPending)return refuse(allowPending?'该组洗练已处理':'请先完成高级洗练选择');
 const slot=activeSaveKey(),expected=ecoExpected.get(slot);
 let rollback,writing=false;
 exBusy=true;
 try{
  if(!ecoExpected.has(slot)||localStorage.getItem(slot)!==expected){
   readyToSave=false;
   throw Error('存档已变化，请重新读取')
  }
  // Invalid source items and invalid pending orders cannot be laundered by
  // completing a purchase. Validate both sides using the actual save reader.
  decodeProgress(JSON.stringify(snapshot()));
  rollback=m6ServiceCheckpoint();
  if(apply()===false)throw Error('交易条件已变化，请重新确认');
  if(!readyToSave||!home||slot!==activeSaveKey())throw Error('角色已变化，请重新读取存档');
  const data=snapshot(),raw=JSON.stringify(data);
  const verified=decodeProgress(raw);
  writing=true;
  ecoCommit(raw,true);
  rollback=null;
  saveTime=data.time;hudState='';saveNotice();
  if(!gmMode)try{window.sdcCloud?.saved(verified)}catch(e){console.warn('本机已保存，云端同步待重试',e)}
  return {ok:true,error:''}
 }catch(e){
  if(writing){
   // A late read failure can mean the replacement is already durable.
   // Never let the old state overwrite an ambiguous commit.
   let unchanged=false;
   try{unchanged=localStorage.getItem(slot)===expected}catch{}
   if(!unchanged){
    readyToSave=false;
    const error='存档已变化，请重新读取并核对交易结果';
    saveNotice(error);return {ok:false,committed:!rollback,error}
   }
  }
  rollback?.();
  const error=writing?'本机保存失败，交易未完成，请检查空间后重试':e.message||'交易条件已变化，请重新确认';
  if(writing||!readyToSave)saveNotice(error);
  return refuse(error)
 }finally{exBusy=false}
}
