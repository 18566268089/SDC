'use strict';
// C3. The original 75 entries stay the only set, milestone and unlock roster.
// Use the catalogue for carry/return rules regardless of the historical item kind.
function exCustodyInfo(key){
 if(typeof key!=='string'||!key)return null;
 if(!Econ.active)return Object.hasOwn(relicInfo,key)?relicInfo[key]:null;
 const d=Econ.meta(key);
 return d?.relic?[d.grade,relicInfo[key]?.[1]||d.relic.pool]:null
}
function exCustodyZone(key){
 return Econ.active?Econ.meta(key)?.relic?.zone??null:province.get(key)
}
function exCustodyOrigin(key){
 const d=Econ.meta(key)?.relic;
 if(d?.zone==null)return '';
 return expedition.zones[d.zone][0]+(d.scope==='地区独占'?' · 独占':' · 偏好')
}
function exCustodyOrder(key){
 if(typeof key!=='string')return false;
 return Econ.active?Econ.meta(key)?.relic?.pool==='常规收藏品':Object.hasOwn(relicInfo,key)
}
function exCustodySafeType(o){
 return !['currency','escort','seal'].includes(o.kind)&&(o.kind!=='treasure'||Econ.active&&!!Econ.meta(o.key)?.relic)
}
function exCustodyDisplay(key){
 if(typeof key!=='string')return false;
 return Econ.active?!!Econ.meta(key)?.relic?.uses.includes('陈列'):Object.hasOwn(relicInfo,key)
}
function exCustodyLegacyCount(){
 return Econ.active?discoveredRelics.reduce((n,k)=>n+Number(relicSetFor.has(k)),0):discoveredRelics.length
}
function exCustodyKeys(){
 return Econ.active?DB.all('item_base').filter(r=>r.kind==='relic').map(r=>r.code):Object.keys(relicInfo)
}
function exCustodyTabs(sets){
 const tabs=sets?relicSets:relicCategories;
 if(!Econ.active)return tabs;
 const extra=exCustodyKeys().filter(key=>!relicSetFor.has(key));
 return tabs.concat([
  {name:'大型珍宝',standalone:true,keys:extra.filter(key=>Econ.meta(key).relic.large)},
  {name:exHeartText('exhibit'),standalone:true,keys:extra.filter(key=>!Econ.meta(key).relic.large)}
 ])
}
function exCustodyValidate(s,valid){
 const a=s.exProfile;
 if(!Econ.active){
  valid(a?.emberHeart===undefined&&s.version!==33,'旧经济存档混入烬月之心记录');
  if(a)delete a.returned;
  return
 }
 if(s.version===33||a.emberHeart!==undefined)valid(a.returned!==undefined,'烬月之心带回记录缺失');
 if(a.returned===undefined)a.returned=exCustodyReturned(a.last?.retained,a.last?.shipped);
 valid(Array.isArray(a.returned)&&a.returned.every(k=>typeof k==='string'&&exCustodyInfo(k))&&
  new Set(a.returned).size===a.returned.length,'带回记录无效');
 exHeartValidate(s,valid);
 valid(s.safe.items.every(exCustodySafeType),'保险匣内存在禁存物品');
 valid(s.curios.every(row=>row.sold||row.needs.every(exCustodyOrder))&&
  [s.vault.req,s.bagReq].every(req=>!req||req.keys.every(exCustodyOrder)),'普通订单不可索取特殊藏品')
}
// Existing v29 and early v30 samples have no permanent return history.
// Only explicitly recorded new goods on a settled report are evidence.
function exCustodyReturned(retained,shipped){
 return [...new Set([...(retained||[]),...(shipped||[])].filter(o=>o?.key===EX_EMBER_HEART_KEY?
  exHeartKept(o):o?.fresh>0&&exCustodyInfo(o.key)).map(o=>o.key))]
}
function exCustodyRecord(retained,shipped){
 if(!Econ.active)return [];
 const history=exProfile.returned??=[];
 const first=exCustodyReturned(retained,shipped).filter(k=>!history.includes(k));
 history.push(...first);
 return first
}
