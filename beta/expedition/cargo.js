'use strict';

// Physical items retain an ordered list of quantities from each source. These are
// provenance records, not extra items. Reordering the bag does not touch them.
function exCargoRegister(){
 const rules=exCfg('cargo');
 if(!rules)return;
 for(const row of rules.items)catalog[row[0]]=row;
 Object.assign(kinds,{treasure:'大型珍宝',escort:'特殊押运物',forgemat:'首领锻造材料',key:'钥匙'});
}
function exCargoField(){return !home&&exEnabled()&&!!trip.ex}
function exCargoMark(o,from,zone=-1){
 o.exLots=[{id:o.id,n:o.count,from,zone:zone??-1}];
 return o
}
function exCargoBegin(){
 const profile=exProfile.cargo;
 // The returned liner may have been taken out again and lost in a challenge.
 if(profile.linerId&&![...p.bag,...vault.items,...exProfile.pending].some(o=>o.id===profile.linerId&&o.key==='exLiner'))delete profile.linerId;
 const code=profile.pending?'':profile.pick||'';
 trip.ex.cargo={code,zone:-1,survey:false,liner:!!profile.liner&&!profile.linerId&&safe.level===1&&modeChoice>=1,sales:0,purchases:0,used:0};
 for(const o of exItems())exCargoMark(o,'start');
}
function exCargoFresh(lot){return ['search','drop','boss','reward','coin'].includes(lot.from)}
function exCargoValue(items){
 let value=0;
 for(const o of items){
  if(!o?.known)continue;
  const count=(o.exLots||[]).reduce((s,l)=>s+(exCargoFresh(l)?l.n:0),0);
  if(count)value+=price({...o,count:min(count,o.count)});
 }
 return value
}
function exCargoLots(o,count=o.count,offset=0){
 const out=[];
 for(const lot of o.exLots||[]){
  if(count<=0)break;
  if(offset>=lot.n){offset-=lot.n;continue}
  const n=min(lot.n-offset,count);
  out.push({...lot,n});count-=n;offset=0
 }
 return out
}
function exCargoSlice(o,n,offset=0){
 if(!Number.isInteger(n)||n<=0||offset<0||n+offset>o.count)return null;
 const item={...o,id:serial++,count:n};
 if(o.exLots)item.exLots=exCargoLots(o,n,offset);
 return item
}
function exCargoDebit(o,n){
 if(o.exLots)o.exLots=exCargoLots(o,o.count-n,n);
 o.count-=n
}
function exCargoPaid(o,n){
 if(exCargoField()&&typeof exSearchPaid==='function')exSearchPaid(o,n)
}
function exCargoUse(o,n=1){
 if(!o||n<=0||!Number.isInteger(n)||o.count<n||(!p.bag.includes(o)&&!safe.items.includes(o)))return false;
 if(exCargoField())trip.ex.cargo.used+=price({...o,count:n});
 exCargoPaid(o,n);exCargoDebit(o,n);
 if(!o.count){removeItem(p.bag,o);removeItem(safe.items,o)}
 return true
}
function exCargoPurchase(cost){
 if(exCargoField())trip.ex.cargo.purchases+=cost
}
function exCargoSafeWidth(){return safe.level>=2?3:SAFE_W}
function exCargoLimit(o){return exCfg('cargo')?.stack?.[o.kind]||Infinity}
function exCargoSafe(o){
 if(!o||!o.known)return false;
 if(exEnabled()&&['currency','escort','seal','treasure'].includes(o.kind))return false;
 const w=exCargoSafeWidth(),h=safeRows();
 return o.w<=w&&o.h<=h||o.h<=w&&o.w<=h
}
function exCargoShip(o){return !!o?.known&&!['currency','escort','seal','treasure'].includes(o.kind)}
function exCargoProtected(o){return !!o&&exCargoField()&&trip.ex.gear.includes(o.id)}
function exCargoRelease(o){
 if(exCargoProtected(o))trip.ex.gear=trip.ex.gear.filter(id=>id!==o.id)
}
function exCargoStackable(o){
 return ['currency','material','potion','plan','temper','core','tonic','tome','rune','return','flash','key','forgemat'].includes(o.kind)
}
function exCargoCanStack(a,b){
 return a!==b&&a.known&&a.key===b.key&&(b.kind==='currency'||a.grade===b.grade&&exCargoStackable(b))&&a.count<exCargoLimit(b)
}
function exCargoMergeLots(to,from){
 if(!to.exLots&&!from.exLots)return;
 if(!to.exLots)exCargoMark(to,'start');
 if(!from.exLots)exCargoMark(from,'start');
 for(const lot of from.exLots){
  // Currency has no per-object exploration charge. Other items retain reveal ids.
  const found=to.exLots.find(l=>(from.kind==='currency'||l.id===lot.id)&&l.from===lot.from&&l.zone===lot.zone);
  if(found)found.n+=lot.n;else to.exLots.push({...lot})
 }
 to.exLots.sort((a,b)=>Number(exCargoFresh(b))-Number(exCargoFresh(a)));
}
// Plan partial stacks and every new cell first. Only commit when all the pieces fit.
function exCargoInsert(o,items,width,height,cell){
 if(!o||!o.known||items.includes(o)||!Number.isInteger(o.count)||o.count<1)return false;
 if(items===safe.items){
  if(!exCargoSafe(o))return false;
  width=exCargoSafeWidth();height=safeRows()
 }
 const limit=exCargoLimit(o),merges=[];
 let remaining=o.count;
 if(exCargoStackable(o))for(const target of items){
  if(!exCargoCanStack(target,o))continue;
  if(cell&&items===safe.items&&(target.gx!==cell.gx||target.gy!==cell.gy))continue;
  const n=min(remaining,limit-target.count);
  merges.push({target,n});remaining-=n;
  if(!remaining)break
 }
 const count=Math.ceil(remaining/limit)||Number(remaining>0);
 if(count*o.w*o.h>width*height-items.reduce((s,q)=>s+q.w*q.h,0))return false;
 const parts=[],layout=items.slice();
 let needSort=false;
 for(let i=0;i<count;i++){
  const part={...o,id:i?serial+i-1:o.id,count:min(remaining,limit)};
  const slot=!i&&cell?cell:locate(layout,part,width,height);
  if(!i&&cell&&(!fits(items,part,cell.gx,cell.gy,width,height,typeof cell.turned==='boolean'&&cell.turned!==o.turned)))return false;
  if(slot)Object.assign(part,slot);
  else needSort=true;
  remaining-=part.count;parts.push(part);layout.push(part)
 }
 if(needSort){
  if(cell)return false;
  const plan=layout.map(q=>({...q}));
  if(!sortPack(plan,width,height))return false;
  for(let i=0;i<plan.length;i++)Object.assign(layout[i],plan[i])
 }
 if(exCargoField()&&!o.exLots)exCargoMark(o,'drop');
 let offset=0;
 for(const {target,n} of merges){
  if(exCargoField())exCargoMergeLots(target,{...o,count:n,exLots:exCargoLots(o,n,offset)});
  else delete target.exLots;
  target.count+=n;offset+=n;
  if(o.kind==='currency')target.grade=max(target.grade,o.grade)
 }
 for(const part of parts){
  if(o.exLots)part.exLots=exCargoLots(o,part.count,offset);
  offset+=part.count
 }
 if(parts.length){
  Object.assign(o,parts[0]);items.push(o,...parts.slice(1));serial+=parts.length-1
 }
 return true
}
function exCargoCoinDrop(g){
 const o=loot('coin',0,g.value);
 if(g.exOwn){
  if(g.exLots?.length)o.exLots=g.exLots.map(l=>({...l}));
  else exCargoMark(o,'start');
  o.looted=true
 }
 return o
}
function exCargoCollectCoin(o,own=false){
 // Player drops already participated in a pickup. Never re-roll a merged wallet.
 if(!canFitInBag(o))return false;
 const world=!home&&!own&&!o.looted;
 if(world){
  goldPickup(o);
  if(exCargoField())exCargoMark(o,'coin')
 }
 if(!insert(o))return false;
 if(world)runStats().gold+=o.count;
 o.looted=true;
 return true
}
function exCargoPeddlerItems(){
 return p.bag.filter(o=>o.known&&!o.locked&&!['currency','return','potion','flash','core','tonic','escort','treasure'].includes(o.kind))
}
function exCargoSell(goods,total){
 const protectedItem=goods.find(exCargoProtected);
 if(protectedItem&&confirmDropId!==protectedItem.id){
  // The panel clears this on navigation. Never serialize a pending confirmation.
  confirmDropId=protectedItem.id;
  toast('含出征装备，出售将失去保护。再次点击确认出售',2.5);return false
 }
 confirmDropId=0;
 let fresh=0;
 for(const o of goods){
  fresh+=min(max(1,round(price(o)*.85)),round(exCargoValue([o])*.85));
  exCargoPaid(o,o.count);exCargoRelease(o);removeItem(p.bag,o)
 }
 if(exCargoField())trip.ex.cargo.sales+=total;
 if(fresh)insert(exCargoMark(loot('coin',0,fresh),'coin'));
 if(total>fresh)insert(exCargoMark(loot('coin',0,total-fresh),'start'));
 return true
}

// Cap the repeatable box's expected resale at the best possible set premium.
// The first purchase discount is a one-time gift, never a replenishing price.
function exCargoRavenChoices(off){
 const cfg=exCfg('cargo').raven,code=off.code;
 const eligible=k=>!cfg.excluded.includes(k)&&!uniqueDefs[k];
 const keys=code==='box_weapon'?unlockedGearKeys().filter(k=>catalog[k][5]===0):
            code==='box_armor'?gearKeys.filter(k=>catalog[k][5]>0):null;
 const weights=code==='box_rune'?cfg.runeWeights:cfg.weights;
 const choices=[];
 for(const [i,weight] of weights.entries()){
  const grade=i+2;
  if(grade<off.minGrade||(!unlockedWorldTier&&grade===4)||!weight)continue;
  const pool=(keys||(code==='box_rune'?runesOf(grade):relicPools[grade])).filter(eligible);
  if(!pool.length)continue;
  const value=pool.reduce((sum,key)=>{
   const o={key,kind:catalog[key][4],tier:unlockedWorldTier,count:1,grade};
   const price=basePrice(o);
   return sum+(o.kind==='relic'?round(price*(100+relicSetPremium)/100):price)
  },0)/pool.length;
  choices.push({grade,keys:pool,weight,value})
 }
 if(!choices.length)return [];
 const budget=off.gold/cfg.relicMargin;
 const low=choices.reduce((a,b)=>a.value<b.value?a:b);
 if(low.value>=budget)return [];
 const excess=choices.reduce((v,c)=>v+(c.value-budget)*c.weight,0);
 if(excess>0)low.weight+=excess/(budget-low.value);
 return choices
}
function exCargoRavenSold(off){
 return (exProfile.cargo.raven?.[off.id]||0)>=exCfg('cargo').raven.limit
}
function exCargoRavenBuy(off,cost){
 if(exCargoRavenSold(off))return;
 const choices=exCargoRavenChoices(off);
 if(!choices.length){toast('当前世界阶暂无可售商品',1.6);return}
 if(campGold()<cost){toast('金币不足（需 '+cost+' 金）',1.4);return}
 let r=random(0,choices.reduce((s,c)=>s+c.weight,0));
 const choice=choices.find(c=>(r-=c.weight)<0)||choices.at(-1);
 const key=off.code==='box_weapon'?pickEquipment(choice.keys):pick(choice.keys);
 const item=loot(key,choice.grade,1,unlockedWorldTier);
 const dest=giveCampItem(item);
 if(!dest){toast('行囊与仓库均已满，未扣费',1.8);return}
 spend(cost);
 const stock=exProfile.cargo.raven??={};
 stock[off.id]=(stock[off.id]||0)+1;
 story.ravenHalfUsed=true;
 sound('uncover'+item.grade);saveGame();panel('raven');
 toast('盲盒开启 · '+itemName(item)+' → '+dest,3)
}

// New opt-in assignments have their own lifetime. They never increment the
// original board's completion counter or grant its weapon progression.
function exCargoOrder(code){return exCfg('cargo').orders.find(row=>row[0]===code)}
function exCargoZone(code,m){
 if(code==='forge')return m.bosses[0];
 if(code==='survey')return m.survey.z;
 if(code==='relic')return m.mural.z;
 return -1
}
function exCargoBind(m){
 const state=trip.ex.cargo;
 if(!state.bound){
  state.zone=exCargoZone(state.code,m);
  state.bound=true
 }
}
function exCargoTarget(code,z){
 const name=expedition.zones[z]?.[0]||'本次远征';
 if(code==='forge')return name+' · 击败首领并带回锻造余烬';
 if(code==='relic')return name+' · 搜出并带回一件收藏品';
 if(code==='survey')return name+' · 调查遗迹后撤离';
 if(code==='ore')return '带回新获得的赤铜矿 ×'+exCargoOrder(code)[2];
 return '自由探索'
}
function exCargoMap(){
 const m=route?.exMap;
 if(!m||!m.survey||!m.mural||!m.cargo)return;
 exCargoBind(m);
 const cfg=exCfg('cargo'),state=trip.ex.cargo;
 events.push({...m.survey,kind:'survey',id:events.length,used:false,prop:true,event:true});
 const box=(pos,key,grade)=>{
  const o=exCargoMark(loot(key,grade),'search',pos.z);
  o.known=false;
  const c={x:pos.x,y:pos.y,z:pos.z,chest:true,kind:'chest',prop:true,items:[o],total:1,size:cfg.largeBox,searched:false,revealed:0,id:chests.length};
  if(typeof exSearchPrepare==='function')exSearchPrepare(c,{fixed:true,purpose:'cargo'});
  if(m.version===3)c.exPlace=pos.tag;
  chests.push(c)
 };
 const mural=m.size==='sample'||m.sample||Math.random()<cfg.muralChance;
 box(m.mural,mural?'exMural':'exTapestry',mural?cfg.muralGrade:0);
 if(state.liner&&mode>=1&&!p.bag.some(o=>o.key==='exLiner'))box(m.cargo,'exLiner',0)
}
function exCargoBoss(e){
 if(!exCargoField()||!e?.boss||e.exCargoDropped)return;
 e.exCargoDropped=true;
 const o=exCargoMark(loot('exEmber',exCfg('cargo').emberGrade),'boss',e.zone);
 drop(e,'gear',o)
}
function exCargoSurvey(zone){
 const state=trip.ex?.cargo;
 if(!state||state.code!=='survey'||state.zone!==zone||state.survey)return false;
 state.survey=true;
 toast('遗迹已调查 · 撤离后可到悬赏板领奖',2);
 return true
}
function exCargoCount(o,state=trip.ex?.cargo){
 if(!state||!o?.known)return 0;
 return (o.exLots||[]).reduce((s,l)=>{
  const eligible=state.code==='ore'?o.key==='ore'&&['drop','search','boss'].includes(l.from):
   state.code==='relic'?o.kind==='relic'&&l.from==='search'&&l.zone===state.zone:
   state.code==='forge'&&o.key==='exEmber'&&l.from==='boss'&&l.zone===state.zone;
  return s+(eligible?l.n:0)
 },0)
}
function exCargoBeforeShip(o){
 return exCargoCount(o)?'寄送可保住该物品，但不计入随身带回委托。':''
}
function exCargoProgress(){
 const state=trip.ex?.cargo,row=state&&exCargoOrder(state.code);
 if(!row)return {count:0,done:false,total:0};
 const count=state.code==='survey'?Number(state.survey):[...p.bag,...safe.items].reduce((n,o)=>n+exCargoCount(o,state),0);
 return {count,done:count>=row[2],total:row[2]}
}
function exCargoBadge(){
 if(!exCargoField())return '';
 const st=trip.ex.cargo,pr=exCargoProgress(),parts=[];
 if(st.code)parts.push(pr.done?'委托达标 · 待撤离':exCargoTarget(st.code,st.zone)+' '+pr.count+'/'+pr.total);
 if(st.liner)parts.push(p.bag.some(o=>o.key==='exLiner')?'内胆在包 · 待撤离':'押运 · '+(expedition.zones[route?.exMap?.cargo?.z]?.[0]||'高资点'));
 return parts.join('　')
}
function exCargoOutcome(win){
 const c=trip.ex.cargo,profile=exProfile.cargo;
 if(c.result)return c.result;
 const row=exCargoOrder(c.code),status=exCargoProgress();
 const parts=[];
 let reward=0;
 if(row){
  if(win&&status.done&&!profile.pending){
   const [,name,,gold,key,n]=row;
   profile.pending={code:c.code,gold,key,n};
   reward=gold+basePrice({kind:catalog[key][4],grade:0,key,count:n});
   parts.push(name+'委托达成 · 回悬赏板领取 '+gold+' 金及'+catalog[key][1]+' ×'+n)
  }else parts.push(win?'未带回目标或未完成调查':'委托因阵亡失效')
 }
 if(win&&(trip.ex.earned||trip.kills||runStats().chests||status.done))profile.raven={};
 if(profile.linerId&&!vault.items.some(o=>o.id===profile.linerId)&&!(win&&p.bag.some(o=>o.id===profile.linerId))){
  delete profile.linerId;
  parts.push('押运内胆已丢失 · 可重试')
 }
 if(c.liner){
  const liner=p.bag.find(o=>o.key==='exLiner'&&o.exLots?.some(l=>l.from==='search'));
  if(win&&liner&&mode>=1){
   profile.linerId=liner.id;
   parts.push('内胆已护送回营 · 可向巴顿交付')
  }else parts.push('内胆押运未完成 · 可重试')
 }
 if(win&&status.done)profile.pick='';
 c.result={text:parts.join('　'),reward};
 return c.result
}
// A failed two-part payment must not leave the item, part of a stack or its
// changed position behind. Use layout copies until both rewards have a home.
function exCargoClaim(){
 const pending=exProfile.cargo.pending;
 if(!home||!pending)return false;
 const originalBag=p.bag,originalVault=vault.items,oldSerial=serial;
 p.bag=originalBag.map(o=>({...o}));vault.items=originalVault.map(o=>({...o}));
 const reward=loot(pending.key,0,pending.n),coins=loot('coin',0,pending.gold);
 if(!giveCampItem(reward)||!giveCampItem(coins)){
  p.bag=originalBag;vault.items=originalVault;serial=oldSerial;
  toast('行囊和仓库空间不足，奖励仍在悬赏板',2);
  return false
 }
 delete exProfile.cargo.pending;
 sound('trade');saveGame();
 toast('已领委托报酬 · '+pending.gold+' 金与'+reward.name+' ×'+pending.n,2);
 return true
}
function exCargoUpgradePlan(){
 const cfg=exCfg('cargo').upgrade;
 const all=[...p.bag,...vault.items].filter(o=>o.known&&!o.locked);
 const liner=all.find(o=>o.id===exProfile.cargo.linerId&&o.key==='exLiner');
 const sorted=all.sort((a,b)=>a.grade-b.grade||a.id-b.id);
 const metal=sorted.filter(o=>o.key===cfg.material&&o.grade>=cfg.grade);
 const relics=sorted.filter(o=>o.kind==='relic'&&o.grade>=cfg.relicGrade).slice(0,cfg.relicCount);
 const count=metal.reduce((n,o)=>n+o.count,0);
 return {liner,metal,relics,count,ready:!!liner&&count>=cfg.count&&relics.length===cfg.relicCount&&campGold()>=cfg.gold}
}
function exCargoUpgrade(){
 if(!home||safe.level!==1)return false;
 const cfg=exCfg('cargo').upgrade,{liner,metal,relics,ready}=exCargoUpgradePlan();
 if(!ready||!spend(cfg.gold))return false;
 let need=cfg.count;
 for(const o of metal){
  const n=min(need,o.count);useStack(o,n);need-=n;
  if(!need)break
 }
 for(const o of [liner,...relics])useStack(o,1);
 delete exProfile.cargo.linerId;delete exProfile.cargo.liner;
 safe.level=2;sound('trade');saveGame();toast('守夜保险匣已扩容至 3 × 2',2);
 return true
}
function exCargoValidate(o){
 if(!o||!Number.isSafeInteger(o.count)||o.count<1||o.count>exCargoLimit(o))return false;
 if(o.exLots===undefined)return true;
 return Array.isArray(o.exLots)&&o.exLots.every(l=>l&&Number.isSafeInteger(l.id)&&l.id>0&&Number.isSafeInteger(l.n)&&l.n>0&&
  ['start','search','drop','boss','buy','coin','reward'].includes(l.from)&&Number.isInteger(l.zone)&&l.zone>=-1&&l.zone<9)&&
  o.exLots.reduce((s,l)=>s+l.n,0)===o.count
}
function exCargoValidateProfile(profile,current){
 const num=v=>Number.isSafeInteger(v)&&v>=0;
 if(!profile||typeof profile!=='object'||Array.isArray(profile))return false;
 if(profile.pick&&!exCargoOrder(profile.pick))return false;
 if(profile.linerId!=null&&(!num(profile.linerId)||!profile.linerId))return false;
 if(profile.liner!=null&&typeof profile.liner!=='boolean')return false;
 const pending=profile.pending;
 if(pending&&(!exCargoOrder(pending.code)||!num(pending.gold)||!pending.gold||!num(pending.n)||!pending.n||!Object.hasOwn(catalog,pending.key)))return false;
 if(profile.raven&&!Object.values(profile.raven).every(num))return false;
 if(!current)return true;
 return (!current.code||!!exCargoOrder(current.code))&&Number.isInteger(current.zone)&&current.zone>=-1&&current.zone<9&&
  typeof current.survey==='boolean'&&typeof current.liner==='boolean'&&[current.sales,current.purchases,current.used].every(num)
}

// Small, shared surfaces in the gate, bounty board, backpack and quartermaster.
function exCargoGate(m){
 if(!exEnabled())return '';
 const profile=exProfile.cargo,code=profile.pick;
 const label=profile.pending?'委托可领奖':code?'已接 · '+exCargoOrder(code)[1]:'出征委托';
 let brief=profile.pending?'上次任务已核验，先领取报酬':code?exCargoTarget(code,exCargoZone(code,m)):'可选 · 带回实物或调查遗迹';
 if(profile.liner&&!profile.linerId)brief+=' · '+(modeChoice?'内胆在'+expedition.zones[m.cargo.z][0]:'内胆限困难以上');
 return button(label,'exCargo-open',!!profile.pending)+'<small>'+brief+'</small>'
}
let exCargoFromGate=false;
function exCargoBoard(){
 const cfg=exCfg('cargo'),m=exMapPreview(),profile=exProfile.cargo;
 const cards=cfg.orders.map(([code,name,count,gold,key,n])=>{
  const z=exCargoZone(code,m),active=profile.pick===code,waiting=profile.pending?.code===code;
  const title=waiting?'本趟已核验，可领取报酬':exCargoTarget(code,z);
  const label=waiting?'领取报酬':active?'取消接取':'接取';
  const reward=waiting?profile.pending:{gold,key,n};
  return '<div class="npcCard'+(active||waiting?' active':'')+'"><div><h4>'+name+'</h4><p>'+title+'<br><span style="color:#ffd174">'+reward.gold+' 金 · '+catalog[reward.key][1]+' ×'+reward.n+'</span></p></div>'+
   button(label,waiting?'exCargo-claim':'exCargo-order-'+code,active||waiting,!waiting&&!!profile.pending)+'</div>'
 }).join('');
 return '<div class="sub">守夜悬赏板　/　自选一项</div><h2>出征委托</h2><div class="note">'+cfg.orderPolicy+' 目标地点随出征预览变化，离营后锁定。</div><div class="npcGrid4">'+cards+'</div>'+
  button(exCargoFromGate?'返回出征':'返回悬赏板','exCargo-back',true)+button('巴顿 · 保险匣押运','exCargo-barton')
}
function exCargoBarton(mailCards){
 const cfg=exCfg('cargo'),cost=cfg.upgrade,profile=exProfile.cargo;
 const plan=exCargoUpgradePlan();
 const active=!!profile.liner;
 const requirements=tiers[cost.grade][0]+'以上'+catalog[cost.material][1]+' ×'+cost.count+'、'+tiers[cost.relicGrade][0]+'以上收藏品 ×'+cost.relicCount+'、'+cost.gold+' 金';
 const deliver=plan.liner?'<div class="note">将交付 '+plan.liner.name+'、'+catalog[cost.material][1]+' ×'+cost.count+' 和 '+cost.gold+' 金。将消耗的未锁定藏品为 <b>'+((plan.relics.map(itemName).join('、'))||'暂无')+'</b>。锁定要保留的物品后再确认。</div>'+
  button('确认交付并扩容','exCargo-upgrade',true,!plan.ready):button(active?'已接取 · 前往远征碑':'接取押运挑战',active?'exCargo-go':'exCargo-liner',true);
 const expand=safe.level===2?'<div class="note">守夜保险匣已扩至 3 × 2 格。</div>':safe.level===0?
  button(safeUpgradeCost()?'先扩至四格 · '+safeUpgradeCost()+' 金':'先免费扩至四格','exCargo-four',true,campGold()<safeUpgradeCost()):deliver;
 return campNav()+'<div class="sub">库房总管 · 巴顿</div><h2>守夜保险匣</h2><div class="note">'+cfg.linerPolicy+'<br>交付需要 '+requirements+'。</div>'+expand+
  ((services.salvageMail?.length||0)?'<h3>旧版打捞邮件</h3><div class="note">旧件仍可按原费用取回。新远征保护离营时穿戴的原件，无需投保。</div><div class="npcGrid3">'+mailCards+'</div>':'')+button('返回库房','exCargo-vault')
}
function exCargoCommand(raw){
 if(!raw?.startsWith('exCargo-')||!home||!exEnabled())return false;
 const [,action,code]=raw.split('-'),profile=exProfile.cargo;
 if(action==='open'){
  exCargoFromGate=modal==='gate';
  panel('exOrders')
 }else if(action==='order'&&modal==='exOrders'&&!profile.pending&&exCargoOrder(code)){
  profile.pick=profile.pick===code?'':code;saveGame();panel('exOrders')
 }else if(action==='claim'&&modal==='exOrders'){
  exCargoClaim();panel('exOrders')
 }else if(action==='back')panel(exCargoFromGate?'gate':'board');
 else if(action==='barton')panel('insure');
 else if(action==='vault')panel('vault');
 else if(action==='go')panel('gate');
 else if(action==='four'&&modal==='insure'&&safe.level===0){
  if(spend(safeUpgradeCost())){safe.level=1;saveGame();panel('insure')}
 }else if(action==='liner'&&modal==='insure'&&safe.level===1){
  profile.liner=true;saveGame();panel('insure')
 }else if(action==='upgrade'&&modal==='insure'){exCargoUpgrade();panel('insure')}
 return true
}
function exCargoInfo(o){
 if(o.kind==='escort')return '押运内胆 · 不可出售、寄送或存入保险匣。成功带回后交给巴顿。';
 if(o.kind==='treasure')return '大型珍宝 · 需要完整连续空间。不可寄送或存入保险匣，撤离后可出售。';
 if(o.kind==='key')return '打开普通锁具。成功开锁消耗一把。';
 if(o.kind==='forgemat')return '击败区域首领所得，可用于铁匠带回委托。';
 return ''
}
function exCargoIcon(key){
 if(key==='exMural'||key==='exTapestry'){
  const fabric=key==='exMural'?'#42738a':'#923d40';
  rect(1,5,30,22,ink);rect(3,7,26,18,gold);rect(4,8,24,16,fabric);
  oval(21,13,4,4,cream);poly('#192c48',4,22,12,11,19,19,22,16,28,23,4,23);
  poly('#dbddcf',9,15,12,11,15,15,12,14);
  for(const x of [2,28]){rect(x,4,2,24,rust);rect(x,4,2,3,cream);rect(x,25,2,3,gold)}
 }else if(key==='exLiner'){
  rect(3,6,26,21,ink);rect(5,8,22,17,gold);rect(7,10,18,12,'#285764');
  rect(4,14,24,3,rust);rect(13,12,6,8,gold);rect(15,14,2,4,ink);glint(23,9,3,cream)
 }else if(key==='exKey'){
  ring(11,11,7,7,rust,0,TAU,4);ring(11,11,6,6,gold,0,TAU,3);
  line(15,15,27,27,rust,5);line(15,15,27,27,gold,3);line(24,24,20,28,gold,3);glint(8,6,3,cream)
 }else if(key==='exEmber'){
  poly('#ab3421',5,19,12,4,15,13,22,5,28,20,23,26,12,28);
  poly(gold,10,21,16,12,18,17,22,14,23,24,16,27);glint(17,21,5,cream)
 }
}
