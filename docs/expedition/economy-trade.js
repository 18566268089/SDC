// Synchronous camp exchanges. Inputs are live objects; build and validate a
// complete placement on private inventory lists before publishing any changes.
function economyTrade({take=[],fee=0,make,bagOnly=false,persist=false}){
 if(m6AwaitingChoice()&&take.some(([o])=>o?.id===exProfile.reforge.id))return null;
 if(!Econ.active||!home||!Number.isSafeInteger(fee)||fee<0||campGold()<fee)return null;
 const original=[p.bag,vault.items],firstId=serial;
 const all=new Map(original.flat().map(o=>[o.id,o])),counts=new Map();
 for(const [o,n] of take){
  if(!o||all.get(o.id)!==o||!o.known||Econ.mercy(o)||!Number.isSafeInteger(n)||n<=0)return null;
  const total=(counts.get(o.id)||0)+n;
  if(total>o.count)return null;
  counts.set(o.id,total)
 }
 const [bag,store]=original.map(items=>items.map(o=>({...o})));
 const insured=services.insuredIds;
 let published=false;
 try{
  // Reuse normal stack caps, page geometry, rotations and vault spending.
  // The placement helpers only change top-level inventory fields.
  p.bag=bag;vault.items=store;
  for(const o of [...bag,...store])if(counts.has(o.id))useStack(o,counts.get(o.id));
  if(fee&&!spend(fee))return null;
  const goods=make(),dest=[];
  if(!goods.length)return null;
  for(const item of goods){
   if(!item||!Number.isSafeInteger(item.count)||item.count<=0)return null;
   const place=bagOnly?(insert(item)?'行囊':''):giveCampItem(item);
   if(!place)return null;
   dest.push(place)
  }
  if(!Econ.validGold(campGold()))return null;
  if(counts.size&&insured?.length)services.insuredIds=insured.filter(id=>!counts.has(id)||bag.some(o=>o.id===id)||store.some(o=>o.id===id));
  // Persist the detached inventory, so a failed salvage never consumes gear.
  if(persist&&!saveGame({forceDisk:true,exCommit:true}))return null;
  for(const [i,draft] of [bag,store].entries()){
   // Retain references used by the current selection, equipment and tooltips.
   const committed=draft.map(o=>{
    const live=all.get(o.id);
    if(!live)return o;
    if(!o.exLots)delete live.exLots;
    return Object.assign(live,o)
   });
   original[i].splice(0,original[i].length,...committed)
  }
  published=true;return {goods,dest}
 }finally{
  [p.bag,vault.items]=original;
  if(!published){serial=firstId;services.insuredIds=insured}
 }
}
function commitEconomySale(items,total){
 if(modal!=='merchant'||!items.length||new Set(items).size!==items.length||
    items.some(o=>!p.bag.includes(o)||!o.known||o.locked||Econ.mercy(o)||['currency','escort'].includes(o.kind)||
       (items.length>1&&(Econ.special(o.key)||o.runes?.length))))return false;
 if(!Number.isSafeInteger(total)||total<=0||items.reduce((a,o)=>a+price(o),0)!==total)return false;
 return !!economyTrade({take:items.map(o=>[o,o.count]),bagOnly:true,make:()=>[loot('coin',0,total)]})
}
function commitEconomySalvage(items){
 if(!items.length||new Set(items).size!==items.length||
    items.some(o=>o?.kind!=='gear'||o.locked||Econ.mercy(o)||o.count!==1||p.gear.includes(o)||(!p.bag.includes(o)&&!vault.items.includes(o))))return null;
 const totals=bulkSalvageTotals(items);
 if(totals.runes.some(k=>!runeDefs[k]))return null;
 const result=economyTrade({take:items.map(o=>[o,1]),persist:m6Active(),make:()=>{
  const goods=totals.runes.map(k=>loot(k));
  for(const m of totals.mats)goods.push(loot(m.key,m.grade,m.count));
  if(totals.dust)goods.push(loot('dust',0,totals.dust));
  for(const [k,n] of Object.entries(totals.cores))goods.push(loot(k,0,n));
  if(totals.coin)goods.push(loot('coin',0,totals.coin));
  return goods
 }});
 return result?totals:null
}
function economyRuneCraft(high){
 const {stones,mats,cores,coreCount}=workItems(),take=[];
 const night=high&&coreCount('nightCore')>0;
 if(high){
  const core=cores.find(o=>o.key===(night?'nightCore':'erodeCore'));
  if(!core)return null;
  take.push([core,1])
 }else{
  let need=2;
  for(const m of mats){
   const n=min(need,m.count);take.push([m,n]);need-=n;
   if(!need)break
  }
  if(need||!stones.length)return null;
  take.push([stones[0],1])
 }
 return economyTrade({take,fee:Econ.gold(high?99:50),make:()=>{
  const grade=high?(night&&Math.random()<.45?4:3):(Math.random()<.28?3:2);
  return [loot(pick(runesOf(grade)))]
 }})
}
// The same weighted picker is used by the real box. New gear rolls its main
// stat uniformly, and each secondary roll uniformly above the luck floor.
function economyRavenExpected(code,keys,grade){
 const weights=code==='box_weapon'?gearOdds(keys):keys.map(()=>1/keys.length);
 const top=Econ.rule('rollMax'),minRoll=affixRollFloor(grade,false,0);
 const luckyFloor=affixRollFloor(grade,false,calcLuckState().playerLuck);
 const meanAffix=((top+luckyFloor)/2-minRoll)/(top-minRoll);
 const q=(Econ.rule('neutral')+meanAffix)/2;
 return keys.reduce((total,key,i)=>{
  const o={key,kind:catalog[key][4],tier:unlockedWorldTier,count:1,grade,birthQuality:q};
  let v=basePrice(o);
  if(o.kind==='gear')v+=1; // Conservative bound for both price roundings.
  if(o.kind==='relic')v=round(v*(100+relicSetPremium)/100);
  return total+weights[i]*v
 },0)
}
// Space must not turn the random offer into a filter that only accepts
// valuable shapes. Confirm that every eligible outcome can be placed.
function economyCanOpenRaven(choices){
 const checked=new Set();
 for(const c of choices)for(const key of c.keys){
  const [,,w,h,kind]=catalog[key];
  const sig=kind==='rune'?key:w+'x'+h;
  if(checked.has(sig))continue;
  checked.add(sig);
  const o={key,kind,w,h,id:serial,turned:false,count:1,known:true,grade:c.grade};
  if(!exCargoInsert(o,p.bag.map(x=>({...x})),BW,BH)&&!exCargoInsert(o,vault.items.map(x=>({...x})),VW,vaultRows()))return false
 }
 return true
}
