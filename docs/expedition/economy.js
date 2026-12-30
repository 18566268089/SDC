'use strict';
// The release channel selects the writer. Legacy runs keep their original
// prices until settlement, even in a beta build with the new writer.
const Econ=(()=>{
 const enabled=window.sdcPlatform?.channel==='beta';
 let active=enabled,legacyCatalog,legacyPools,rows,rules,version,legacySets;
 const textUnits=[];
 function registerUnit(row,key,step){
  textUnits.push({row,key,step,text:row[key]})
 }
 const validGold=n=>Number.isSafeInteger(n)&&n>=0&&n<1e15;
 function money(n){
  if(!validGold(n))throw RangeError('金币金额超出安全范围');
  return n;
 }
 function rule(k){
  if(!rules||!Object.hasOwn(rules,k))throw Error('缺少经济参数 '+k);
  return rules[k]
 }
 function gold(old){return active?money(old*rule('scale')):old}
 function feeRow(row){return active&&row?{...row,gold:gold(row.gold)}:row}
 function format(n){return active?Number(n).toLocaleString('en-US'):String(n)}
 // Exact integer division for fees and payouts. Fast path for ordinary wallet sizes.
 function ratio(n,a,b,up=false){
  money(n);
  if(!Number.isSafeInteger(a)||a<0||!Number.isSafeInteger(b)||b<1)throw RangeError('非法费率');
  const delta=up?b-1:Math.floor(b/2);
  if(Number.isSafeInteger(n*a+delta))return money(Math.floor((n*a+delta)/b));
  return money(Number((BigInt(n)*BigInt(a)+BigInt(delta))/BigInt(b)))
 }
 const scaleRate=(n,rate,up=false)=>ratio(n,Math.round(rate*1e6),1e6,up);
 function validate(data){
  const t=data?.item,config=t?.economy_rule;
  if(!Array.isArray(config)||t.item_base?.length!==272||t.relic_rule?.length!==114)return false;
  const p=Object.fromEntries(config.map(r=>[r.code,r.settings]));
  return p.version===1&&p.scale===1000&&p.base?.length===5&&p.tier?.length===3&&p.rollFloors?.length===3&&
   p.salvRange?.length===2&&p.matQty?.length===5&&p.dustQty?.length===5&&p.planPrices?.length===5&&
   p.matPrices?.length===3&&p.shopRatio>=1&&p.salv>=p.salvRange[0]&&p.salv<=p.salvRange[1]&&
   typeof exTreasureConfigComplete==='function'&&exTreasureConfigComplete(data.expedition?.expedition_rules)
 }
 function install(){
  if(!enabled)return;
  if(!validate(window.__SDC_DATA__))throw Error('经济数据版本不完整');
  rules=Object.fromEntries(DB.all('economy_rule').map(x=>[x.code,x.settings]));
  version=rule('version');
  registerUnit(DB.byCode('runeword_def','treasury'),'desc',500);
  const guard=DB.byCode('blessing_def','goldGuard');
  registerUnit(guard,'t1_desc',guard.t1_params.step);
  for(const skill of Object.values(skillDefs))if(skill.goldUnlock)registerUnit(skill,'unlockTip',skill.goldUnlock);
  const relics=new Map(DB.all('relic_rule').map(x=>[x.itemId,x]));
  rows=new Map();legacyCatalog=new Map(Object.entries(catalog));legacyPools=relicPools.map(a=>a.slice());
  legacySets=new Set(Object.keys(relicInfo));
  for(const row of DB.all('item_base')){
   const old=legacyCatalog.get(row.code),rel=relics.get(row.id),kind=old?old[4]:'treasure';
   if(rows.has(row.code)||(!old&&!rel)||!!rel!==(row.priceMode==='relic')||
    !Number.isInteger(row.w)||!Number.isInteger(row.h)||row.w<1||row.h<1||
    (old&&old[1]!==row.name)||(kind==='gear'&&row.slot!==old[5])||
    (rel&&(!validGold(rel.unitGold)||!rel.unitGold||!Number.isInteger(row.grade))))throw Error('物品表与当前目录不匹配 '+row.code);
   rows.set(row.code,Object.freeze({...row,kind,relic:rel||null}))
  }
  if(legacyCatalog.size!==235||rows.size!==272||relics.size!==114||
    [...legacyCatalog.keys()].some(k=>!rows.has(k))||[...rows.values()].some(m=>m.priceMode==='gear'&&rows.get(m.matCode)?.kind!=='material'))
   throw Error('经济目录缺少物品或材料');
  const ordinary=exTreasureIndex().normal;
  if(ordinary.some(d=>!legacyPools[d.grade]?.includes(d.code)))throw Error('常规藏品池与原目录不符');
  switchMode(active)
 }
 function switchMode(on,quiet=false){
  if(on&&!enabled)throw Error('当前渠道未启用新经济');
  active=!!on;
  if(!rows)return;
  for(const {row,key,step,text} of textUnits)row[key]=active?text.replace(step+' 金',format(gold(step))+' 金'):text;
  for(const [code,row] of rows){
   const old=legacyCatalog.get(code);
   if(!active){
    if(old)catalog[code]=old;else delete catalog[code];
   }else{
    catalog[code]=[code,row.name,row.w,row.h,row.kind,old?.[5]??0]
   }
  }
  // Preserve the original order for replay. Ordinary rewards never draw a
  // special collectible or a large item, even if it belongs to a legacy set.
  for(const [grade,keys] of legacyPools.entries())
   relicPools[grade]=active?keys.filter(k=>rows.get(k)?.relic?.pool==='常规收藏品'):keys.slice();
  if(!quiet)pendingSale=null
 }
 function meta(key){return rows?.get(key)}
 function special(key){
  const pool=meta(key)?.relic?.pool;
  return active&&(pool==='破格神话'||pool==='终极收藏品')
 }
 function legacyPrice(o){
  if(o.kind==='currency')return o.count;
  const row=legacyCatalog?.get(o.key)||catalog[o.key];
  const tierMul=o.kind==='gear'?[1,1.45,2.1][clamp(o.tier||0,0,2)]*(o.unique?1.5:1):1;
  return Math.max(o.legacyPrice||0,Math.round((o.kind==='gear'?8:row[5])*[1,1.6,2.8,5,9][o.grade]*tierMul)*o.count)
 }
 function freeze(o,force=false){
  if(!active||o.kind!=='gear'||(!force&&o.birthQuality!==undefined))return o;
  const clamp01=x=>Math.max(0,Math.min(1,x));
  const mods=o.mods||[],m=o.origRollRatio;
  if(!Number.isFinite(m)||mods.some(a=>!Number.isFinite(a.roll))){
   o.birthQuality=rule('neutral');o.birthLegacy=true;return o
  }
  const lo=rule('rollFloors')[o.unique?2:o.grade>=4?1:0],hi=rule('rollMax');
  const a=mods.length?mods.reduce((sum,x)=>sum+clamp01((x.roll-lo)/(hi-lo)),0)/mods.length:clamp01(m);
  o.birthQuality=(clamp01(m)+a)/2;
  delete o.birthLegacy;
  return o
 }
 function unitPrice(d,g,t,q){
  switch(d.priceMode){
   case 'currency':return 1;
   case 'forbidden':return 0;
   case 'relic':return d.w*d.h*d.relic.unitGold;
   case 'material':return rule('matPrices')[d.band][g];
   case 'plan':return rule('planPrices')[g];
   case 'fixed':return d.fixedGold;
   case 'gear':{
    const unique=d.category==='暗金',quality=q??rule('neutral');
    if(!Number.isFinite(quality)||quality<0||quality>1)throw Error('无效装备成色');
    const rate=rule('tier')[t]*rule('area')[d.w*d.h]*(unique?rule('unique'):1);
    const amount=rule('base')[unique?4:g]*rate*(1+rule('roll')*quality);
    return Math.round(amount+Number.EPSILON*amount*2)
   }
   default:throw Error('未知定价方式 '+d.code)
  }
 }
 // The priest lends a usable starter blade. It is not a source of coins or materials.
 const mercy=o=>active&&o?.mercy===true;
 function quoteItem(o){
  const d=meta(o.key),n=o.count??1;
  if(!d||!Number.isSafeInteger(n)||n<1)throw Error('无法报价 '+o.key);
  if(mercy(o))return {base:0,premium:0,total:0,unit:0,sellable:false,reason:'救济装备',version};
  const unit=money(unitPrice(d,o.grade,o.tier??0,o.birthQuality));
  const base=money(Math.max(o.legacyPrice||0,unit*n));
  const set=legacySets.has(o.key)&&!special(o.key)&&relicSetFor.get(o.key);
  const premium=set&&relicSetComplete(set)?ratio(base,relicSetPremium,100):0;
  const reason=d.priceMode==='currency'?'货币':d.priceMode==='forbidden'?'押运物':o.locked?'已锁定':'';
  return {base,premium,total:money(base+premium),unit,sellable:!reason,reason,version}
 }
 function salvage(o){
  const d=meta(o.key),g=o.grade,t=o.tier||0;
  if(d?.priceMode!=='gear')throw Error('非装备不可拆解');
  if(mercy(o))return {matKey:d.matCode,matGrade:g,matCount:0,dustCount:0,coinCount:0,coreKey:null,runes:[],materialGold:0,budget:0};
  const matKey=d.matCode,matCount=rule('matQty')[g],stones=rule('dustQty')[g];
  const coreKey=t>=1&&g>=3?gearTiers[t].core:null;
  const materialGold=money(unitPrice(meta(matKey),g)*matCount+unitPrice(meta('dust'))*stones+
   (coreKey?unitPrice(meta(coreKey)):0));
  const p=quoteItem(o).total,physical=m6Active();
  const budget=physical?materialGold:scaleRate(p,rule('salv')),coinCount=budget-materialGold;
  const [low,high]=rule('salvRange');
  if(physical?materialGold>p:coinCount<0||budget<p*low||budget>p*high)throw Error('拆解预算越界 '+o.key);
  return {matKey,matGrade:g,matCount,dustCount:stones+Math.floor((o.plus||0)/2),coinCount,coreKey,
   runes:(o.runes||[]).slice(),materialGold,budget}
 }
 function shopPrice(old,amount){return active?Math.max(gold(old),scaleRate(amount,rule('shopRatio'),true)):old}
 function shopCost(cost,amount){return active?money(Math.max(amount+1,cost)):cost}
 let pendingSale=null;
 function confirmSale(o,total){
  if(!special(o.key)&&!o.runes?.length)return true;
  if(pendingSale?.item===o&&pendingSale.total===total&&performance.now()<pendingSale.until){pendingSale=null;return true}
  pendingSale={item:o,total,until:performance.now()+5000};
  if(o.key===EX_EMBER_HEART_KEY)toast(o.name+' · '+format(total)+' 金。'+exHeartText('sale'),4.8);
  else toast(o.name+' ×'+o.count+' · '+format(total)+' 金'+(o.runes?.length?'，仍有符文，建议先卸下':'，珍藏原件将被移除')+'。再次点击确认出售',4.8);
  return false
 }
 return Object.freeze({enabled,get active(){return active},install,switchMode,validate,meta,rule,gold,feeRow,format,ratio,scaleRate,validGold,
  quoteItem,legacyPrice,special,mercy,freeze,salvage,shopPrice,shopCost,confirmSale,cancelSale(){pendingSale=null}})
})();
