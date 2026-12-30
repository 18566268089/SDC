'use strict';
// Only weapons the player can equip now prevent relief. Do not use
// currentWeapon(): combat has a fallback family even with an empty slot.
function exMercyWeapon(){
 const sources=[['穿戴',p.gear],['行囊',p.bag],['保险匣',safe.items]];
 if(npcRebuilt('vault'))sources.push(['仓库',vault.items]);
 for(const [where,items] of sources){
  const item=items.find(o=>o?.known&&o.kind==='gear'&&o.type===0&&weaponAvailable(o.key));
  if(item)return {where,item}
 }
 return null
}
function exMercyHasWeapon(){return !!exMercyWeapon()}
function exMercyKeys(owner){
 return playableWeapons().filter(key=>Array.isArray(owner?.unlockedWeapons)&&owner.unlockedWeapons.includes(key)&&
  catalog[key]?.[4]==='gear'&&catalog[key][5]===0&&!uniqueDefs[key]&&family(key)===key)
}
const exMercyOffers=new WeakMap();
function exMercyQuote(){
 const tier=unlockedWorldTier;
 const reject=error=>({ok:false,error,keys:[],tier});
 if(!exPriestReady())return reject('请先回营并确认进度已保存。');
 const held=exMercyWeapon();
 if(held)return reject('已有可用武器 · '+held.where+' · '+itemName(held.item));
 if(p.gear[0])return reject('武器位被占用，请先在行囊中卸下。');
 // Older presets could silently store a relief blade in an unopened vault.
 // Offer retrieval of that exact blade before considering a new grant.
 const old=!npcRebuilt('vault')&&vault.items.find(Econ.mercy);
 const keys=old?[old.key]:exMercyKeys(career);
 if(!keys.length)return reject('没有已解锁的基础武器。');
 const offer={ok:true,error:'',keys,tier:old?old.tier:tier,reclaimId:old?old.id:null};
 exMercyOffers.set(offer,exPriestRevision());
 return offer
}
function exMercyCommit(quote,key){
 const revision=exMercyOffers.get(quote),stale='可领取的武器已变化，请重新选择。';
 if(!revision)return {ok:false,error:stale};
 exMercyOffers.delete(quote);
 return exPriestCommit(s=>{
  const old=!npcRebuilt('vault')&&s.vault.items.find(Econ.mercy);
  if(revision!==exPriestRevision()||s.hero.gear[0]||exMercyHasWeapon()||
    (old?old.tier:s.unlockedWorldTier)!==quote.tier||!exMercyKeys(s.career).includes(key))throw Error(stale);
  if(old){
   if(old.id!==quote.reclaimId||old.key!==key)throw Error(stale);
   removeItem(s.vault.items,old);
   s.hero.gear[0]=old;
   return
  }
  // loot() advances the live ID counter. Keep it private until the entire
  // draft is durably committed, including on a quota or validation failure.
  const before=serial;
  try{
   const weapon=loot(key,0,1,quote.tier);
   weapon.mercy=true;
   s.hero.gear[0]=weapon;
   s.serial=serial
  }finally{serial=before}
 })
}
function exValidMercy(s,o){
 if(o.mercy!==true||o.grade!==0||o.plus||o.runes?.length)return false;
 if(s.version===30)return o.key==='knife';
 if(!(exRecoveryVersion(s)||M6_ENABLED&&s.version===32)||!exMercyKeys(s.career).includes(o.key)||
    s.services.salvageMail.includes(o)||s.exProfile?.pending?.includes(o)||
    s.vault.abyssPending?.includes(o)||s.stock.some(row=>row.o===o)||s.curios.some(row=>row.o===o)||
    !Number.isInteger(o.tier)||o.tier<0||o.tier>s.unlockedWorldTier||
    o.mod||o.mod2||o.mods?.length||o.mythicMod||o.sockets||o.unique||
    o.ascendCount||o.m3||o.m6||o.m9||o.legacyRecoveryFee!==undefined||
    o.birthLegacy||o.birthQuality!==o.origRollRatio||o.rollRatio!==o.origRollRatio)return false;
 // A legal blade has its original ordinary roll even after the player
 // unlocks a higher world tier. No GM or workshop edits may persist.
 const original={...o};
 rebuildMain(original);
 return o.val===original.val&&o.baseVal===original.baseVal
}
