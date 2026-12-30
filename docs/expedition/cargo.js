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
function exCargoSafeWidthFor(level){return level>=2?3:SAFE_W}
function exCargoSafeWidth(){return exCargoSafeWidthFor(safe.level)}
function exCargoLimit(o){return exCfg('cargo')?.stack?.[o.kind]||Infinity}
function exCargoSafe(o){
 if(!o||!o.known)return false;
 if((Econ.active||exEnabled())&&!exCustodySafeType(o))return false;
 const w=exCargoSafeWidth(),h=safeRows();
 if(Econ.active&&Econ.meta(o.key)?.relic&&!safe.items.includes(o))return !!locate(safe.items,o,w,h);
 return o.w<=w&&o.h<=h||o.h<=w&&o.w<=h
}
function exCargoShip(o){
 return !!o?.known&&!Econ.mercy(o)&&!['currency','escort','seal'].includes(o.kind)&&
  (Econ.active?!Econ.meta(o.key)?.relic?.large:o.kind!=='treasure')
}
function exCargoProtected(o){
 if(!o||!exCargoField())return false;
 const x=trip.ex;
 return x.riskVersion?x.recoverable.some(q=>q.itemId===o.id):x.gear.includes(o.id)
}
function exCargoRelease(o){
 if(!exCargoProtected(o))return;
 if(trip.ex.riskVersion)exReleaseRisk(trip.ex,o.id);
 else trip.ex.gear=trip.ex.gear.filter(id=>id!==o.id)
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
 if(Econ.active&&o.kind==='currency'){
  if(!Econ.validGold(items.reduce((n,it)=>n+(it.kind==='currency'?it.count:0),o.count)))return false;
  if((items===p.bag||items===vault.items)&&!p.bag.includes(o)&&!vault.items.includes(o)&&!exRiskCashFits(o.count))return false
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
  if(cell||Econ.active&&items===safe.items)return false;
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
 if(m6Active()&&!home&&(!own||!trip?.ex?.cashFlow||o.count>trip.ex.cashFlow.discarded))return false;
 if(!canFitInBag(o))return false;
 const world=!home&&!own&&!o.looted;
 if(world){
  goldPickup(o);
  if(exCargoField())exCargoMark(o,'coin')
 }
 if(!insert(o))return false;
 if(own&&trip?.ex?.cashFlow)trip.ex.cashFlow.discarded-=o.count;
 if(world)runStats().gold+=o.count;
 o.looted=true;
 return true
}
function exPeddlerValue(o){
 const p=price(o);
 return Econ.active?min(p,max(Econ.gold(1),Econ.ratio(p,85,100))):max(1,round(p*.85))
}
function exCargoPeddlerItems(){
 return p.bag.filter(o=>o.known&&!o.locked&&!Econ.mercy(o)&&!Econ.special(o.key)&&!(Econ.active&&(Econ.meta(o.key)?.relic?.large||o.runes?.length))&&!['currency','return','potion','flash','core','tonic','escort','treasure'].includes(o.kind))
}
function exCargoSell(goods,total){
 if(Econ.active){
  const eligible=exCargoPeddlerItems();
  if(!goods.length||new Set(goods).size!==goods.length||goods.some(o=>!eligible.includes(o))||
    !exRiskCashFits(total)||!Econ.validGold(total+p.gold)||total!==goods.reduce((n,o)=>n+exPeddlerValue(o),0)){
   confirmDropId=0;
   return false
  }
 }
 const originals=goods.filter(exCargoProtected);
 if(originals.length){
  // Scope the confirmation to the whole offer. A pending drop is never a sale.
  const risk=trip.ex.riskVersion;
  const key=risk?'sell:'+trip.id+':'+total+':'+goods.map(o=>o.id+'/'+o.count).join(','):originals[0].id;
  if(confirmDropId!==key){
   confirmDropId=key;
   toast(risk?exRiskText('sell',{count:originals.length}):'含出征装备，出售将失去保护。再次点击确认出售',2.5);
   return false
  }
 }
 confirmDropId=0;
 let fresh=0;
 for(const o of goods){
  if(Econ.active){
   const n=(o.exLots||[]).reduce((a,l)=>a+(exCargoFresh(l)?l.n:0),0);
   fresh+=Econ.ratio(exPeddlerValue(o),min(n,o.count),o.count)
  }else fresh+=min(max(1,round(price(o)*.85)),round(exCargoValue([o])*.85));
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
 const eligible=k=>!cfg.excluded.includes(k)&&!uniqueDefs[k]&&(!Econ.active||(!Econ.special(k)&&catalog[k][4]!=='treasure'));
 const keys=code==='box_weapon'?unlockedGearKeys().filter(k=>catalog[k][5]===0):
            code==='box_armor'?gearKeys.filter(k=>catalog[k][5]>0):null;
 const weights=code==='box_rune'?cfg.runeWeights:cfg.weights;
 const choices=[];
 for(const [i,weight] of weights.entries()){
  const grade=i+2;
  if(grade<off.minGrade||(!unlockedWorldTier&&grade===4)||!weight)continue;
  const pool=(keys||(code==='box_rune'?runesOf(grade):relicPools[grade])).filter(eligible);
  if(!pool.length)continue;
  const value=Econ.active?economyRavenExpected(code,pool,grade):pool.reduce((sum,key)=>{
   const o={key,kind:catalog[key][4],tier:unlockedWorldTier,count:1,grade};
   const price=basePrice(o);
   return sum+(o.kind==='relic'?round(price*(100+relicSetPremium)/100):price)
  },0)/pool.length;
  choices.push({grade,keys:pool,weight,value})
 }
 if(!choices.length)return [];
 const budget=Econ.gold(off.gold)/cfg.relicMargin;
 const low=choices.reduce((a,b)=>a.value<b.value?a:b);
 if(low.value>=budget)return [];
 const excess=choices.reduce((v,c)=>v+(c.value-budget)*c.weight,0);
 if(excess>0)low.weight+=excess/(budget-low.value);
 return choices
}
function exCargoRavenSold(off){
 return (exProfile.cargo.raven?.[off.id]||0)>=exCfg('cargo').raven.limit
}
function exCargoRavenDraw(off,choices){
 let r=random(0,choices.reduce((s,c)=>s+c.weight,0));
 const choice=choices.find(c=>(r-=c.weight)<0)||choices.at(-1);
 const key=off.code==='box_weapon'?pickEquipment(choice.keys):pick(choice.keys);
 return loot(key,choice.grade,1,unlockedWorldTier)
}
function exCargoRavenBuy(off,cost){
 if(m6Active()&&(!home||!story.ravenPresent||modal!=='raven'||m6RavenPending))return;
 if(exCargoRavenSold(off))return;
 const choices=exCargoRavenChoices(off);
 if(!choices.length){toast('当前世界阶暂无可售商品',1.6);return}
 if(Econ.active&&cost!==Econ.gold(story.ravenHalfUsed?off.gold:max(1,round(off.gold*.5))))return;
 if(campGold()<cost){toast('金币不足（需 '+Econ.format(cost)+' 金）',1.4);return}
 if(Econ.active&&!economyCanOpenRaven(choices)){toast('请先腾出能放下任意候选物的空位，未扣费',1.8);return}
 if(m6Active()){
  // A paid refill depends on a durable original sale. Record the regular
  // opening, first-time discount and sold flag at the same commit point.
  let delivery;
  const result=m6ServiceCommit(()=>{
   delivery=economyTrade({fee:cost,make:()=>[exCargoRavenDraw(off,choices)]});
   if(!delivery)throw Error('交易未完成，未扣费');
   const stock=exProfile.cargo.raven??={};
   stock[off.id]=(stock[off.id]||0)+1;
   story.ravenHalfUsed=true
  });
  if(!result.ok){toast(result.error,2.5);return}
  const item=delivery.goods[0];
  sound('uncover'+item.grade);panel('raven');
  toast('盲盒开启 · '+itemName(item)+' → '+delivery.dest[0],3);
  return
 }
 let item,dest;
 if(Econ.active){
  const tr=economyTrade({fee:cost,make:()=>[exCargoRavenDraw(off,choices)]});
  if(!tr){toast('交易未完成，未扣费',1.8);return}
  item=tr.goods[0];dest=tr.dest[0]
 }else{
  item=exCargoRavenDraw(off,choices);
  dest=giveCampItem(item);
  if(!dest){toast('行囊与仓库均已满，未扣费',1.8);return}
  spend(cost)
 }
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
 if(m.lootVersion===1)exVaultCreate(m);
 else{
  const mural=m.size==='sample'||m.sample||Math.random()<cfg.muralChance;
  box(m.mural,mural?'exMural':'exTapestry',mural?cfg.muralGrade:0)
 }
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
   state.code==='relic'?exCustodyOrder(o.key)&&l.from==='search'&&l.zone===state.zone:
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
   const [,name,,oldGold,key,n]=row,gold=Econ.gold(oldGold);
   profile.pending={code:c.code,gold,key,n};
   if(m6Active())profile.pending.goldRules=1;
   reward=gold+basePrice({kind:catalog[key][4],grade:0,key,count:n});
   parts.push(name+'委托达成 · 回悬赏板领取 '+(gold?Econ.format(gold)+' 金及':'')+catalog[key][1]+' ×'+n)
  }else parts.push(win?'未带回目标或未完成调查':'委托因阵亡失效')
 }
 if(win&&(trip.ex.earned||trip.kills||runStats().chests||status.done)){
  profile.raven={};
  delete profile.ravenExtra
 }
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
 const reward=loot(pending.key,0,pending.n),coins=pending.gold?loot('coin',0,pending.gold):null;
 if(!giveCampItem(reward)||coins&&!giveCampItem(coins)){
  p.bag=originalBag;vault.items=originalVault;serial=oldSerial;
  toast('行囊和仓库空间不足，奖励仍在悬赏板',2);
  return false
 }
 delete exProfile.cargo.pending;
 if(m6Active()&&!saveGame({forceDisk:true,exCommit:true})){
  p.bag=originalBag;vault.items=originalVault;serial=oldSerial;
  exProfile.cargo.pending=pending;
  toast('委托未能保存，报酬仍在悬赏板',2);return false
 }
 sound('trade');if(!m6Active())saveGame();
 toast('已领委托报酬 · '+(pending.gold?Econ.format(pending.gold)+' 金与':'')+reward.name+' ×'+pending.n,2);
 return true
}
function exCargoUpgradePlan(){
 const cfg=Econ.feeRow(exCfg('cargo').upgrade);
 const all=[...p.bag,...vault.items].filter(o=>o.known&&!o.locked);
 const liner=all.find(o=>o.id===exProfile.cargo.linerId&&o.key==='exLiner');
 const sorted=all.sort((a,b)=>a.grade-b.grade||a.id-b.id);
 const metal=sorted.filter(o=>o.key===cfg.material&&o.grade>=cfg.grade);
 const relics=sorted.filter(o=>exCustodyOrder(o.key)&&o.grade>=cfg.relicGrade).slice(0,cfg.relicCount);
 const count=metal.reduce((n,o)=>n+o.count,0);
 return {liner,metal,relics,count,ready:!!liner&&count>=cfg.count&&relics.length===cfg.relicCount&&campGold()>=cfg.gold}
}
function exCargoUpgrade(){
 if(!home||safe.level!==1)return false;
 const cfg=Econ.feeRow(exCfg('cargo').upgrade),{liner,metal,relics,ready}=exCargoUpgradePlan();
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
function exCargoValidateProfile(profile,current,version){
 const num=v=>Number.isSafeInteger(v)&&v>=0;
 if(!profile||typeof profile!=='object'||Array.isArray(profile))return false;
 if(profile.pick&&!exCargoOrder(profile.pick))return false;
 if(profile.linerId!=null&&(!num(profile.linerId)||!profile.linerId))return false;
 if(profile.liner!=null&&typeof profile.liner!=='boolean')return false;
 const pending=profile.pending;
 if(pending){
  const row=exCargoOrder(pending.code);
  if(!row||!num(pending.gold)||!num(pending.n)||!pending.n||!Object.hasOwn(catalog,pending.key)||pending.key==='coin')return false;
  if(version===32){
   if(pending.goldRules===1){
    if(pending.gold!==0||pending.key!==row[4]||pending.n!==row[5])return false
   }else if(pending.goldRules!==0||!pending.gold||pending.key!==row[4])return false
  }else if(!pending.gold||pending.goldRules!==undefined)return false
 }
 if(profile.raven&&!Object.values(profile.raven).every(num))return false;
 if(version===32&&profile.raven!==undefined){
  if(!profile.raven||typeof profile.raven!=='object'||Array.isArray(profile.raven))return false;
  const limit=exCfg('cargo').raven.limit;
  if(Object.entries(profile.raven).some(([id,n])=>!DB.all('raven_offer').some(o=>o.kind!==3&&String(o.id)===id)||n>limit))return false
 }
 if(profile.ravenExtra!==undefined){
  const id=profile.ravenExtra;
  if(version!==32||!m6ServiceConfig().ravenIds.includes(id)||profile.raven?.[id]!==exCfg('cargo').raven.limit)return false
 }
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
  const reward=waiting?profile.pending:{gold:Econ.gold(gold),key,n};
  return '<div class="npcCard'+(active||waiting?' active':'')+'"><div><h4>'+name+'</h4><p>'+title+'<br><span style="color:#ffd174">'+(reward.gold?Econ.format(reward.gold)+' 金 · ':'')+catalog[reward.key][1]+' ×'+reward.n+'</span></p></div>'+
   button(label,waiting?'exCargo-claim':'exCargo-order-'+code,active||waiting,!waiting&&!!profile.pending)+'</div>'
 }).join('');
 return '<div class="sub">守夜悬赏板　/　自选一项</div><h2>出征委托</h2><div class="note">'+cfg.orderPolicy+' 目标地点随出征预览变化，离营后锁定。</div><div class="npcGrid4">'+cards+'</div>'+
  button(exCargoFromGate?'返回出征':'返回悬赏板','exCargo-back',true)+button('巴顿 · 保险匣押运','exCargo-barton')
}
function exCargoBarton(mailCards){
 const cfg=exCfg('cargo'),cost=Econ.feeRow(cfg.upgrade),profile=exProfile.cargo;
 const plan=exCargoUpgradePlan();
 const active=!!profile.liner;
 const requirements=tiers[cost.grade][0]+'以上'+catalog[cost.material][1]+' ×'+cost.count+'、'+tiers[cost.relicGrade][0]+'以上收藏品 ×'+cost.relicCount+'、'+Econ.format(cost.gold)+' 金';
 const deliver=plan.liner?'<div class="note">将交付 '+plan.liner.name+'、'+catalog[cost.material][1]+' ×'+cost.count+' 和 '+Econ.format(cost.gold)+' 金。将消耗的未锁定藏品为 <b>'+((plan.relics.map(itemName).join('、'))||'暂无')+'</b>。锁定要保留的物品后再确认。</div>'+
  button('确认交付并扩容','exCargo-upgrade',true,!plan.ready):button(active?'已接取 · 前往远征碑':'接取押运挑战',active?'exCargo-go':'exCargo-liner',true);
 const expand=safe.level===2?'<div class="note">守夜保险匣已扩至 3 × 2 格。</div>':safe.level===0?
  button(safeUpgradeCost()?'先扩至四格 · '+Econ.format(safeUpgradeCost())+' 金':'先免费扩至四格','exCargo-four',true,campGold()<safeUpgradeCost()):deliver;
 return campNav()+'<div class="sub">库房总管 · 巴顿</div><h2>守夜保险匣</h2><div class="note">'+cfg.linerPolicy+'<br>交付需要 '+requirements+'。</div>'+expand+
  ((services.salvageMail?.length||0)?'<h3>旧版打捞邮件</h3><div class="note">'+(exPriestEnabled()?exRiskText('mail'):'旧件仍可按原费用取回。新远征保护离营时穿戴的原件，无需投保。')+'</div><div class="npcGrid3">'+mailCards+'</div>':'')+button('返回库房','exCargo-vault')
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
 if(Econ.active&&Econ.meta(o.key)?.relic){
  const d=Econ.meta(o.key).relic;
  if(o.key===EX_EMBER_HEART_KEY)return exHeartText('story')+'<br>'+exHeartText('protect');
  const actions=exCustodyDisplay(o.key)?'可出售或永久陈列':'可出售，不可陈列';
  const special=Econ.special(o.key)?' · 批量出售跳过，单卖需确认':'';
  if(d.large||special)return actions+special+'<br>'+(d.large?'不可寄送或现场折现':'可寄送，不可现场折现')+
   ' · '+(max(o.w,o.h)>3||min(o.w,o.h)>2?'超过满级保险匣尺寸':'保险匣需连续空位，可转向')
 }
 if(o.kind==='treasure')return '大型珍宝 · 需要完整连续空间。不可寄送或存入保险匣，撤离后可出售。';
 if(o.kind==='key')return '打开普通锁具。成功开锁消耗一把。';
 if(o.kind==='forgemat')return '击败区域首领所得，可用于铁匠带回委托。';
 return ''
}
// Newly introduced pieces use the same 32px drawing primitives as provinceIcon.
// No icon here is sourced from another collectible's key.
function exTreasureIcon(key){
 const dark='#48304b',mint='#6dcfaf',blue='#376196',aqua='#92fffc',violet='#936997',lilac='#d7b2ff',flame='#ff9134';
 const bar=(x,y,X,Y,col=gold,w=3)=>{line(x,y,X,Y,ink,w+2);line(x,y,X,Y,col,w);line(x,y-1,X,Y-1,cream)};
 const plinth=(x,y,w,h,col=steel)=>{rect(x-1,y-1,w+2,h+2,ink);rect(x,y,w,h,col);rect(x,y,w,1,col===steel?ice:cream)};
 const gem=(x,y,r,col)=>{poly(col,x,y-r,x+r*.72,y,x,y+r,x-r*.72,y);poly(cream,x,y-r,x,y,x-r*.72,y);poly(dark,x,y,x+r*.72,y,x,y+r)};
 const wheel=(x,y,r)=>{oval(x,y,r,r,dark);ring(x,y,r,r,gold,0,TAU,2);line(x-r,y,x+r,y,gold);line(x,y-r,x,y+r,gold);oval(x,y,2,2,cream)};
 const mirror=f=>{c.save();try{f();c.translate(32,0);c.scale(-1,1);f()}finally{c.restore()}};
 switch(key){
  case 'exGuildScale':
   plinth(10,25,12,3,rust);bar(16,4,16,25);bar(4,9,28,7);
   for(const [x,y] of [[7,9],[25,7]]){
    path(pale,x-5,y+10,x,y,x+5,y+10);oval(x,y+10,6,4,rust);rect(x-6,y+9,12,2,gold);rect(x-4,y+9,6,1,cream)
   }
   oval(16,8,4,4,dark);gem(16,8,4,mint);break;
  case 'exBanquetPlatter':
   for(let i=0;i<8;i++)oval(16+10*cos(i*PI/4),16+10*sin(i*PI/4),5,5,i<4?steel:ice);
   oval(16,16,11,11,shade);ring(16,16,10,10,white);oval(16,16,9,9,steel);
   poly(ice,6,17,12,16,9,9,17,15,23,11,20,17,16,19,11,23,12,19);oval(21,16,2,2,red);break;
  case 'exClockworkStage':
   rect(3,6,24,20,dark);plinth(2,4,26,3,gold);plinth(2,24,26,4,rust);
   mirror(()=>{poly(red,3,7,16,7,11,13,7,15,10,24,3,24);path(flame,4,13,9,10,11,7);rect(3,14,5,2,gold)});
   rect(10,17,4,6,gold);poly(cream,9,13,11,15,12,12,13,15,15,13,14,17,10,17);
   rect(18,17,4,6,steel);oval(20,15,2,2,ice);line(16,15,16,22,ice);
   ring(28,17,2,3,gold,0,TAU,2);rect(25,19,5,2,gold);break;
  case 'exKnightStatue':
   poly(shade,8,9,23,9,27,26,4,26);poly(steel,7,12,13,9,19,9,25,12,20,19,22,25,10,25,12,19);
   rect(12,4,8,6,steel);rect(11,5,10,2,ice);rect(13,7,6,1,ink);rect(15,6,2,4,ice);
   path(ice,7,12,12,11,16,15,20,11,25,12);
   rect(14,16,4,10,shade);rect(15,13,2,12,white);rect(11,17,10,2,gold);
   mirror(()=>{line(8,14,14,17,shade,3);line(8,13,14,16,ice);rect(13,15,2,3,pale)});
   plinth(5,26,22,4);break;
  case 'exDragonSkull':
   mirror(()=>{poly(pale,2,2,7,7,14,9,10,17,5,13);poly(rust,3,5,7,12,10,13,8,15,5,13)});
   poly(pale,6,12,16,7,26,12,25,21,21,20,19,29,13,29,11,20,7,21);
   mirror(()=>{poly(ink,7,13,14,16,12,20,9,19);poly(white,8,19,11,21,9,26);rect(13,24,2,3,dark)});
   poly(white,12,10,16,8,20,10,16,19);line(19,15,27,6,rust,2);line(24,6,28,9,red,2);break;
  case 'exRoyalCoffer':
   oval(16,14,13,10,rust);rect(3,14,26,13,dark);rect(4,16,24,9,rust);
   for(const x of [6,15,24]){rect(x,7,3,20,gold);rect(x,7,1,19,cream)}
   plinth(2,13,28,3,gold);rect(3,25,26,2,gold);oval(16,16,5,5,dark);gem(16,16,5,red);break;
  case 'exRoyalFalconStaff':
   bar(16,10,16,30,pale);rect(13,16,6,3,rust);
   mirror(()=>{poly(gold,2,3,13,7,16,12,13,16,6,13,9,12,3,9,7,9);line(3,4,12,7,cream)});
   poly(cream,13,7,16,4,22,7,18,8,16,16);dot(16,6,ink);gem(20,20,4,red);break;
  case 'exPineSled':
   for(const x of [8,21])bar(x,17,x+3,25,rust);
   bar(2,25,26,25);path(cream,25,24,29,21,29,18,26,18);line(26,25,29,21,gold,3);
   plinth(3,16,22,3,rust);rect(5,7,16,9,blue);oval(21,12,5,5,blue);ring(21,12,3,3,ice);
   rect(5,7,16,2,steel);for(const x of [8,14])rect(x,7,2,9,gold);break;
  case 'exBeastAntlers':
   mirror(()=>{poly(pale,14,13,6,16,3,10,7,2,1,7,1,16,6,21,15,19);line(3,9,4,15,cream,2)});
   rect(24,5,4,3,gold);poly(rust,8,11,16,7,24,11,23,23,16,29,9,23);
   path(gold,8,11,16,8,23,11,22,22,16,28,10,22,8,11);
   mirror(()=>{poly(pale,10,12,16,19,11,17);dot(13,16,ink)});poly(ink,13,20,19,20,16,24);break;
  case 'exWhiteStagBough':
   mirror(()=>{line(14,25,6,15,ice,3);line(6,15,3,5,ice,2);path(white,3,13,8,16,10,6);path(ice,4,20,11,21,13,16)});
   oval(16,9,5,6,aqua);oval(18,7,4,5,night);gem(16,25,6,blue);glint(11,24,2,aqua);break;
  case 'exGateWinch':
   plinth(4,24,23,4,rust);wheel(14,14,11);
   for(let i=0;i<5;i++)ring(5+i*4,12+i,3,2,steel,0,TAU,2);
   bar(14,14,25,21,rust);bar(25,21,28,13);rect(26,10,5,6,rust);rect(26,11,4,1,cream);break;
  case 'exLionKnockers':
   mirror(()=>{oval(9,11,7,9,rust);poly(gold,3,5,9,7,15,5,13,15,9,18,5,15);
    rect(5,10,3,2,ink);rect(10,10,3,2,ink);rect(8,13,3,2,rust);
    ring(9,21,6,7,gold,0,TAU,3);path(cream,4,20,6,16,10,15);rect(7,14,4,4,pale)});
   rect(10,15,2,3,rust);break;
  case 'exEmberGateRelief':
   oval(16,10,8,8,red);rect(5,12,22,15,shade);oval(16,15,10,8,steel);
   mirror(()=>{plinth(3,9,6,18);rect(3,5,3,5,steel);rect(7,6,2,4,steel);rect(3,18,6,2,shade)});
   oval(16,17,6,6,ink);rect(10,17,12,11,ink);poly(gold,16,11,18,26,14,26);plinth(2,26,28,3);break;
  case 'exFossilVein':
   poly(shade,3,10,10,3,25,5,30,20,22,28,5,26);poly(steel,4,10,10,4,25,6,15,8,8,17);
   path(mint,4,24,11,17,21,16,26,9);path(ice,12,17,18,20,24,25);
   ring(16,16,9,9,gold,.5,TAU,3);ring(17,16,5,5,cream,-PI,PI*.65,2);oval(15,17,2,2,gold);break;
  case 'exRawAmethyst':
   poly(shade,2,23,10,16,23,14,30,24,24,29,6,27);
   for(const [x,y,h] of [[7,10,12],[15,2,24],[24,8,13]]){
    poly(violet,x,y,x+4,y+5,x+3,y+h,x-4,y+h,x-4,y+6);poly(lilac,x,y,x+1,y+h-2,x-4,y+6);line(x-3,y+6,x+3,y+5,white)
   }
   path(dark,12,13,18,12,15,12,14,9,15,15);glint(20,8,2,lilac);break;
  case 'exMoltenHeart':
   poly(shade,1,13,7,4,16,8,23,3,31,12,27,22,16,30,3,21);
   poly(red,3,12,10,6,16,11,23,6,29,13,16,28);
   poly(flame,6,13,10,9,16,15,22,9,26,14,16,25);
   path(ink,2,11,10,15,8,18,16,21,24,14,22,12,30,9);gem(16,19,6,gold);glint(17,17,3,flame);break;
  case 'exFuneralCandelabrum':
   plinth(7,26,18,3);bar(16,13,16,26,steel);
   ring(16,13,10,8,steel,0,PI,3);
   for(const [x,y] of [[6,9],[16,5],[26,9]]){
    rect(x-2,y,4,7,violet);rect(x-2,y,1,8,lilac);rect(x-3,y+6,6,2,ice);
    poly(gold,x-2,y-1,x+1,y-4,x+2,y-1,x,y);dot(x,y-1,white)
   }break;
  case 'exAncientSarcophagus':
   plinth(4,24,24,5);rect(5,26,22,1,mint);
   poly(steel,6,8,11,2,21,2,26,8,22,24,10,24);poly(shade,9,8,13,4,19,4,23,8,20,23,12,23);
   oval(16,9,4,5,steel);rect(13,8,6,2,mint);rect(15,8,2,2,shade);bar(10,13,20,20,steel);bar(22,13,12,20,steel);break;
  case 'exNamelessWings':
   oval(16,11,3,3,aqua);poly(mint,16,13,21,20,16,28,11,20);
   mirror(()=>{poly(steel,2,2,11,9,13,15,8,27,4,29,6,22,2,25,5,16,2,18);
    poly(ice,2,2,11,9,12,15,7,11);path(white,2,10,8,16,5,20);line(12,14,9,23,aqua)});break;
  case 'exStarPlate':
   plinth(3,6,26,20,rust);rect(5,8,22,16,blue);path(ice,6,21,10,11,15,18,23,12,24,21);
   for(const [x,y] of [[6,21],[10,11],[15,18],[23,12],[24,21]])rect(x-1,y-1,3,3,cream);
   glint(16,18,3,aqua);for(const x of [3,27])rect(x,9,2,12,gold);break;
  case 'exTwinTelescope':
   ring(16,12,12,12,gold,.3,PI*.92,2);bar(11,29,16,21);bar(16,21,23,29);
   for(const [x,y] of [[4,18],[13,20]]){
    bar(x,y,x+11,y-11,blue,6);line(x+5,y-2,x+2,y-6,gold,3);oval(x+11,y-11,5,5,gold);oval(x+11,y-11,3,3,ice);
    rect(x+10,y-13,2,2,white)
   }break;
  case 'exFirstFallenStar':
   ring(16,14,11,11,steel,0,TAU,3);ring(16,14,12,12,ice,PI,PI*1.6);
   poly(ice,13,14,19,14,12,30,13,22,7,28);
   poly(gold,16,2,19,11,29,14,19,17,16,26,13,17,3,14,13,11);glint(16,14,5,cream);break;
  case 'exCaravanPanniers':
   bar(2,9,30,9,rust);
   mirror(()=>{plinth(3,11,11,15,rust);rect(4,19,9,2,dark);rect(7,7,3,17,dark);rect(6,16,5,5,gold);rect(7,17,3,2,ink);rect(3,23,3,3,gold)});break;
  case 'exDuneDrum':
   rect(5,11,22,13,rust);oval(16,23,11,5,rust);ring(16,22,11,4,gold,0,PI,2);
   path(pale,5,13,9,24,12,16,16,25,20,16,23,24,27,13);
   oval(16,12,12,6,gold);oval(16,12,10,5,red);bar(6,4,23,16);bar(26,4,9,16);
   mirror(()=>{oval(6,4,3,3,pale);poly(red,5,14,2,26,6,24)});break;
  case 'exHomewardVane':
   bar(16,14,16,29);plinth(9,27,14,3,gold);line(3,20,30,20,cream,2);poly(gold,25,16,31,20,25,24);
   poly(red,10,8,2,4,4,9,1,12,9,11);poly(gold,6,12,10,7,18,9,22,3,24,6,29,8,28,11,24,10,20,14,26,14,26,17,18,15,12,14,6,18,10,13);
   path(cream,7,11,10,8,18,10,22,5);dot(24,7,ink);break;
  case 'exFerryApothecary':
   plinth(4,5,24,13,rust);rect(6,7,20,8,dark);path(mint,8,12,23,8,18,11,12,9,15,12);
   for(const x of [8,16,24]){rect(x-2,12,4,4,mint);rect(x-3,16,6,6,mint);rect(x-2,12,4,2,cream);rect(x-2,17,2,4,ice)}
   plinth(3,21,26,7,rust);rect(13,22,6,4,gold);rect(14,23,4,1,ink);break;
  case 'exBogAmbergris':
   poly(rust,2,15,10,6,21,4,29,13,27,23,10,25);poly(gold,4,14,11,7,20,5,27,13,20,20,8,20);
   for(const x of [5,12,19]){line(x,11,x+7,22,dark);line(x+8,9,x,21,pale)}
   path(mint,4,17,13,25,22,22,20,29,25,25,29,27);glint(11,12,3,cream);break;
  case 'exLanternLotus':
   line(14,21,19,30,mint,3);poly(mint,3,12,29,12,24,20,16,25,8,21);
   oval(16,12,14,9,blue);ring(16,12,14,9,mint,0,TAU,2);
   for(const [x,y] of [[8,11],[14,8],[22,9],[24,14],[16,16],[10,15]]){oval(x,y,2,2,gold);rect(x-1,y-1,2,2,white)}
   glint(16,15,3,cream);break;
  case 'exGoldServingCart':
   line(25,21,28,10,gold,2);rect(26,8,5,3,red);oval(14,8,3,3,gold);
   poly(gold,3,18,5,13,10,9,14,8,18,9,23,13,25,18);
   for(const x of [9,22])wheel(x,25,4);
   plinth(2,18,25,3,gold);
   path(cream,5,16,9,11,13,10);path(rust,14,9,19,12,21,17);break;
  case 'exRoyalHarp':
   for(let x=9;x<23;x+=3)line(x,10,x,29-x*.6,ice);
   bar(5,27,25,14);bar(5,27,5,6);line(5,8,22,12,gold,3);
   path(cream,6,6,17,10,23,10,25,6,22,4,19,5);oval(23,6,3,3,white);dot(22,5,ink);poly(gold,20,4,20,7,15,7);
   plinth(3,27,11,3,gold);break;
  case 'exLastKingsThrone':
   poly(gold,5,4,11,7,16,1,21,7,27,4,24,22,8,22);rect(9,9,14,11,red);
   poly(ink,16,2,19,9,16,12,18,18,14,14,16,10,14,8);plinth(4,20,24,6,rust);rect(6,20,20,3,red);
   mirror(()=>{plinth(4,17,4,13,gold);oval(6,16,4,4,gold);gem(6,16,3,red)});glint(24,7,2,cream);break;
  case 'exCrystalSaw':
   poly(steel,4,18,26,6,28,12,7,25);line(4,18,26,6,ice,2);
   for(let x=9;x<27;x+=4){let y=26-x*.55;poly(lilac,x,y-2,x+4,y-4,x+4,y+1)}
   for(const [x,y] of [[4,18],[25,6]]){bar(x-2,y-2,x+3,y+8,rust,4);line(x-1,y+1,x+2,y-1,gold,2)}break;
  case 'exRiftTuningFork':
   bar(16,20,16,30,rust,5);mirror(()=>{bar(8,3,8,16,steel);bar(8,16,16,21,ice)});
   plinth(12,20,8,4,gold);gem(16,10,7,violet);glint(15,8,2,lilac);break;
  case 'exInvertedCrystalCity':
   poly(shade,2,6,11,3,22,5,30,3,28,11,16,15,4,12);path(steel,2,6,12,4,21,6,29,4);
   for(const [x,h] of [[7,20],[11,25],[21,22],[25,17],[16,30]]){
    poly(violet,x-3,10,x+3,10,x+2,h-6,x,h,x-3,h-6);poly(lilac,x,10,x+3,10,x,h);rect(x-2,12,2,2,ice)
   }glint(16,25,2,ice);break;
  case 'exGildedArk':
   poly(gold,1,12,8,18,23,18,31,10,27,23,21,27,8,27);poly(rust,4,18,12,23,25,21,20,25,10,25);
   plinth(8,11,16,8,rust);poly(gold,5,11,16,3,27,11);path(cream,6,11,16,4,26,11);rect(14,13,4,6,ink);
   for(const x of [8,21])rect(x,11,2,8,cream);glint(15,9,3,cream);break;
  case 'exDaylightTree':
   oval(16,13,13,12,flame);oval(16,12,11,10,gold);
   for(const [x,y] of [[7,14],[10,9],[17,6],[23,10],[24,16]])oval(x,y,5,4,cream);
   poly(rust,4,30,13,25,15,15,9,8,17,15,24,10,18,17,19,25,28,30,17,28);path(white,16,27,16,17,11,13);
   path(rust,3,15,12,21,16,22,24,20,27,16);glint(21,7,3,white);break;
  case 'exUltimateCurio':
   exHeartDrawIcon(c);break
 }
}
function exCargoIcon(key){
 if(key==='exMural'||key==='exTapestry'){
  const fabric=key==='exMural'?'#42738a':'#923d40';
  rect(1,5,30,22,ink);rect(3,7,26,18,gold);rect(4,8,24,16,fabric);
  oval(21,13,4,4,cream);poly('#192c48',4,22,12,11,19,19,22,16,28,23,4,23);
  poly('#dbddcf',9,15,12,11,15,15,12,14);
  for(const x of [2,28]){rect(x,4,2,24,rust);rect(x,4,2,3,cream);rect(x,25,2,3,gold)}
 }else if(Econ.active&&Econ.meta(key)?.relic){
  exTreasureIcon(key)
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
