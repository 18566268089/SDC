'use strict';
// Quotes are disposable. Only a paid pair of options belongs in a save.
// The original is still owned by the bag, equipped slot or vault until choice.
const m6ReforgeOffers=new WeakMap();
function m6ReforgeOwner(hero,store,id){
 for(const [location,list] of [['gear',hero.gear],['bag',hero.bag],['vault',store.items]]){
  const item=list.find(o=>o?.id===id);
  if(item)return {location,item}
 }
 return {}
}
function m6ReforgeSlots(o,lock){
 if(!o||!o.known||o.kind!=='gear'||Econ.mercy(o)||o.grade<1)return [];
 const mods=gearMods(o);
 if(mods.length<2||lock!==null&&(mods.length<3||![1,2].includes(lock)))return [];
 return [1,2].filter(i=>i<mods.length&&i!==lock)
}
function m6ReforgeCost(lock,forge,bp){
 // Ordinary reforge has already rounded its discounted price. Never apply
 // the discount a second time or multiply the material cost.
 const base=workCost(lock===null?0:1,1-campBonus({forge}).forgeDisc);
 return {gold:Econ.ratio(base.reforgeGold,bp,10000),dust:base.reforgeDust}
}
function m6ReforgePreview(o,lock){
 if(!m6ServiceEnabled('reforge')||!home)return {ok:false,error:'当前无法高级洗练'};
 if(exProfile.reforge)return {ok:false,error:'请先完成上次洗练'};
 if(lock instanceof Set)lock=lock.size>1?-1:lock.size?[...lock][0]:null;
 const {item,location}=m6ReforgeOwner(p,vault,o?.id);
 const change=m6ReforgeSlots(o,lock);
 if(!item||item!==o||!change.length)return {ok:false,error:'需要至少两条词条，三条起可锁一条可变词条'};
 const bp=m6ServiceConfig().advancedReforgeBp,forge=camp.forge||0;
 const {gold,dust}=m6ReforgeCost(lock,forge,bp),available=campGold(),stones=countCampItem('dust');
 const after=available-gold;
 const error=after<0?'还差 '+Econ.format(-after)+' 金':stones<dust?'还差 '+(dust-stones)+' 颗淬火石':'';
 return {ok:!error,error,id:o.id,location,change,lock,gold,dust,available,stones,after,bp,forge}
}
function m6ReforgeQuote(o,lock=reforgeLocks){
 const quote=m6ReforgePreview(o,lock);
 if(quote.ok)m6ReforgeOffers.set(quote,{
  item:o,slot:activeSaveKey(),revision:serial,price:JSON.stringify(quote),source:JSON.stringify(o)
 });
 return quote
}
function m6ReforgeBuy(quote){
 const offer=m6ReforgeOffers.get(quote);
 const stale='装备或费用已变化，请重新确认';
 if(!offer)return {ok:false,error:stale};
 m6ReforgeOffers.delete(quote);
 return m6ServiceCommit(()=>{
  const item=offer.item;
  if(offer.slot!==activeSaveKey()||offer.revision!==serial||offer.price!==JSON.stringify(quote)||
     offer.source!==JSON.stringify(item)||offer.price!==JSON.stringify(m6ReforgePreview(item,quote.lock)))throw Error(stale);
  const {id,location,gold,dust,lock,bp,forge}=quote;
  if(!spend(gold))throw Error('金币不足');
  let left=dust;
  for(const o of [...p.bag,...vault.items])if(left&&o.key==='dust'){
   const n=min(o.count,left);useStack(o,n);left-=n
  }
  if(left)throw Error('淬火石不足');
  const original=structuredClone(item),locks=lock===null?[]:[lock];
  // Migrated items can have fewer affixes than new drops of the same grade.
  // A reforge never opens an extra slot or upgrades the original.
  const roll=()=>rollGearMods(structuredClone(original),locks).slice(0,gearMods(original).length);
  exProfile.reforge={op:serial++,id,location,gold,dust,lock,bp,forge,original,choices:[roll(),roll()]}
 })
}
// Compare parsed saves by value. Storage may reorder object keys.
function m6ReforgeEqual(a,b){
 if(a===b)return true;
 if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
 const keys=Object.keys(a);
 return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&m6ReforgeEqual(a[k],b[k]))
}
function m6ReforgeValidate(s,valid){
 const r=s.exProfile?.reforge;
 if(r===undefined)return;
 const check=ok=>valid(ok,'高级洗练待选记录无效，请检查本机备份');
 check(s.version===32&&s.economyVersion===1&&s.home&&!s.trip?.ex&&r&&typeof r==='object'&&!Array.isArray(r));
 const {item,location}=m6ReforgeOwner(s.hero,s.vault,r.id);
 const change=m6ReforgeSlots(item,r.lock);
 check(change.length>0&&location===r.location&&Number.isSafeInteger(r.op)&&r.op>r.id&&r.op<s.serial&&m6ReforgeEqual(item,r.original));
 // An outstanding offer must remain redeemable if the service is switched
 // off or the current price changes. Use the recorded terms for this receipt.
 // v32 receipts accept both published trial tariffs, as in the table validator.
 check(Number.isInteger(r.forge)&&r.forge>=0&&r.forge<=5&&[15000,20000].includes(r.bp));
 const cost=m6ReforgeCost(r.lock,r.forge,r.bp);
 check(r.gold===cost.gold&&r.dust===cost.dust&&Array.isArray(r.choices)&&r.choices.length===2);
 const before=gearMods(item);
 for(const group of r.choices){
  check(Array.isArray(group)&&group.length===before.length);
  const used=new Set();
  for(const [i,m] of group.entries()){
   const prior=before[i];
   check(m&&Object.hasOwn(affixDefs,m.key)&&!used.has(m.key));
   used.add(m.key);
   if(!change.includes(i)){check(m6ReforgeEqual(m,prior));continue}
   const {key,roll}=m;
   check(Number.isFinite(roll)&&roll>=affixRollFloor(item.grade,!!item.unique,0)&&roll<=1.15);
   const unstarred=roundMod(key,affixBase(key,item.grade,item.tier||0)*roll);
   const expected=updateMod({key,name:affixDefs[key].name,roll,native:false,stars:prior.stars,unstarred});
   check(m6ReforgeEqual(expected,m)&&m.value<=(flatAffixes.has(key)?500:2))
  }
 }
}
function m6ReforgeChoose(index,op=exProfile.reforge?.op){
 if(![0,1].includes(index)||!op||op!==exProfile.reforge?.op)return {ok:false,error:'请选择当前待选的整组词条'};
 return m6ServiceCommit(()=>{
  const receipt=exProfile.reforge;
  if(!receipt||receipt.op!==op)throw Error('待选记录已变化');
  const {item,location}=m6ReforgeOwner(p,vault,receipt.id);
  item.mods=structuredClone(receipt.choices[index]);
  syncLegacyMods(item);
  if(location==='gear')p.hp=min(p.hp,stat('hp'));
  delete exProfile.reforge
 },true)
}
