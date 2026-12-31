// Nine-region expeditions. Classic script, intentionally shares the game's single simulation.
let exProfile, exLegacy=false, exDock=null, exBusy=false, exRetry=false;
const exConfigCache=new Map();
// The rule set belongs to the loaded expedition, including every later night.
function m6Active(){return M6_ENABLED&&Econ.active&&!m6LegacyVersion}
function m6Config(){return exCfg('gold')}
let m6CurrentFields;
function m6SyncTables(){
 const policy=m6Config();
 if(!policy)return;
 const old=policy.legacyFields;
 // The equipment registries keep a mixture of shared rows and shallow copies.
 m6CurrentFields??=old.map(([t,id,k])=>[t,id,k,DB.get(t,id)[k]]);
 for(const [t,id,k,v] of m6Active()?m6CurrentFields:old){
  const row=DB.get(t,id);
  row[k]=v;
  if(t==='set_def')gearSets[row.code][k]=v;
  if(t==='rune_def')runeDefs[row.code].weapon=runeDefs[row.code].weaponJson=v;
 }
 if(services?.divination?.code==='star_coin'){
  const {desc,statKey,val}=DB.byCode('divination_pool','star_coin');
  Object.assign(services.divination,{desc,statKey,val})
 }
}
function exCfg(key){
 const rows=window.__SDC_DATA__?.expedition?.expedition_rules;
 if(!rows)return null;
 const legacy=(key==='search'||key==='cargo'||key==='core'||key==='map')&&!m6Active(),cacheKey=legacy?'old:'+key:key;
 if(exConfigCache.get(cacheKey)?.rows===rows)return exConfigCache.get(cacheKey).config;
 const group=rows.filter(row=>row.section===key);
 const config=group.length?Object.fromEntries(group.map(row=>[row.code,row.settings])):null;
 if(key==='gold'&&config)config.sizes=config.goldSizes; // "sizes" is already the map table handle.
 if(legacy&&config&&m6Config()){
  const {legacySeal,legacyOrderGold}=m6Config();
  if(key==='core')config.sealGold=legacySeal;
  if(key==='map'&&config.discoveries)config.discoveries={...config.discoveries,paid:false,price:0};
  if(key==='cargo')config.orders=config.orders.map(row=>{const r=row.slice();r[3]=legacyOrderGold[r[0]];return r});
  if(key==='search')config.pools=Object.fromEntries(Object.entries(config.pools).map(([k,a])=>[k,a.map(x=>x==='filler'?'coin':x)]))
 }
 exConfigCache.set(cacheKey,{rows,config});
 return config
}
function exBlank(){return {map:{},cargo:{},crowns:[[],[],[]],pending:[],bestNet:0,last:null}}
function exReset(){
 exDock=null;exRetry=false;
 exProfile=exBlank();
 if(M5_ENABLED&&Econ.active)exProfile.priest=[];
 if(typeof exSearchRestore==='function')exSearchRestore(null);
}
function exEnabled(){return !exLegacy&&!bossRush&&!abyss&&!gmTraining&&(home?!!exCfg('core')?.enabled:!!trip?.ex)}
function exActive(){return !home&&exEnabled()&&!!route?.exMap}
function exItems(){return [...p.bag,...p.gear.filter(Boolean),...safe.items]}
function exValue(items){return items.reduce((n,o)=>n+price(o),0)}
function exBegin(){
 trip.id=max(trip.id,(exProfile.last?.id||0)+1);
 trip.ex={start:exValue(exItems()),cargo:{},seals:0,earned:0,spent:0,highest:unlockedWorldTier,fees:0,shipped:[],exit:null,areas:[],
  xp:0,regular:0,elite:0,seconds:0,searched:0,mastery:exMastery(),weapons:career.unlockedWeapons.slice(),gold:p.gold};
 if(M5_ENABLED&&Econ.active)exBeginRisk(trip.ex);
 else trip.ex.gear=p.gear.filter(Boolean).map(o=>o.id);
 if(Econ.active)trip.ex.ledgerVersion=1;
 if(m6Active()){
  trip.ex.goldRules=1;
  trip.ex.cashFlow={paid:0,discarded:0,debug:0}
 }
 if(typeof exCargoBegin==='function')exCargoBegin();
}
function exStartMap(){
 exDock=null;
 trip.ex.exit=null;
 if(typeof exCargoMap==='function')exCargoMap();
}
function exMastery(){return Object.values(career.weaponXp).reduce((s,n)=>s+n,0)}
function m6Balanced(flow,ground,delta,sales,purchases,fees){
 return !!flow&&[flow.paid,flow.discarded,flow.debug].every(Econ.validGold)&&
  flow.paid>=purchases+fees&&delta===ground.picked+ground.bonus+sales+flow.debug-flow.paid-flow.discarded
}
function exNightLoot(){const cfg=exCfg('core');return min(cfg.maxNightLoot,1+cfg.nightLootStep*(cycle-1))}
function exDefeat(e){
 const z=e.exSeat;
 if(e.gmSpawn||e.exClaimed||!enemies.includes(e)||!route.exMap.bosses.includes(z))return;
 e.exClaimed=true;
 const x=trip.ex,seats=exProfile.crowns[worldTier];
 x.seals++;x.earned++;slain++;
 if(!seats.includes(z))seats.push(z);
 let hint='区域首领 '+seats.length+'/4 · 王印 '+x.seals;
 if(seats.length===4&&worldTier===unlockedWorldTier&&worldTier<worldTiers.length-1){
  unlockedWorldTier++;checkWeaponUnlocks();
  hint='已解锁 '+worldTiers[unlockedWorldTier].name+' · 回营后可选'
 }
 if(slain===4){
  chronicle.clears++;chronicle.modeClears[mode]=(chronicle.modeClears[mode]||0)+1;
  chronicle.maxCovenants=max(chronicle.maxCovenants||0,activeCovenants.length);
  showBossBanner('一夜四王','可继续探索，前往出口兑现王印')
 }
 exCargoBoss(e);checkAchievements();p.inv=max(1,p.inv);heal(stat('hp')*.28);
 const clue=Econ.active&&exVaultHint(route.exMap);
 toast(e.name+' 已击败 · '+hint+(clue?' · '+clue:''),clue?5:3);saveSoon()
}
function exExitAt(){
 if(!exActive())return null;
 if(typeof exFloors==='object'&&exFloors.isSubFloor()){
  const sf=exFloors.floorExitAt();
  if(sf)return {kind:'fixed',x:sf.x,y:sf.y};
  const ev=events.find(o=>o.kind==='rift'&&o.exReady&&range(p,o)<=exCfg('core').exitRadius&&exTrialReach(o));
  return ev?{kind:'rift',x:ev.x,y:ev.y}:null
 }
 const rad=exCfg('core').exitRadius;
 const q=route.exMap.exits.find(v=>range(p,v)<=rad&&exTrialReach(v));
 if(q)return {kind:'fixed',x:q.x,y:q.y};
 if(!mode&&range(p,route.entry)<=rad&&exTrialReach(route.entry))return {kind:'entry',x:route.entry.x,y:route.entry.y};
 const ev=events.find(o=>o.kind==='rift'&&o.exReady&&range(p,o)<=rad&&exTrialReach(o));
 return ev?{kind:'rift',x:ev.x,y:ev.y}:null
}
function exUseExit(){
 const q=exExitAt();
 if(!q||activeRift||recall)return false;
 if(trip.ex.exit)return true;
 if(q.kind==='rift')exOpenDock(q.kind);
 else{
  trip.ex.exit={...q,left:exCfg('core').exitSeconds[mode]};
  toast('留在光圈内 · 可以战斗，离开即取消',1.5);saveSoon()
 }
 return true
}
function exExitTick(dt){
 const q=trip.ex.exit;
 if(!q)return false;
 if(range(p,q)>exCfg('core').exitRadius||!exTrialReach(q)){
  trip.ex.exit=null;toast('已离开撤离范围 · 读秒取消',1.5);return false
 }
 q.left-=dt;
 if(q.left>0)return false;
 trip.ex.exit=null;
 if(q.kind==='entry')exFinish(true,'原入口');
 else exOpenDock('fixed');
 return true
}
function exDrawExits(){
 const rad=exCfg('core').exitRadius;
 for(const q of [...route.exMap.exits,...(mode?[]:[route.entry])]){
  if(!nearScreen(q,rad+24))continue;
  const entry=q===route.entry,inside=range(q,p)<=rad&&exTrialReach(q),active=trip.ex.exit;
  const col=entry?'#ffd588':'#8bffdc';
  oval(q.x,q.y,rad,rad*depth,inside?'#65edc730':'#65edc714');
  ring(q.x,q.y,rad,rad*depth,col);
  c.save();c.textAlign='center';c.font='bold 10px sans-serif';
  const str=active&&inside?'坚守 '+Math.ceil(active.left)+' 秒':(inside?'交互 · ':'')+(entry?'原路回营':'撤离 / 深入');
  const y=q.y-19,w=c.measureText(str).width;
  rect(q.x-w/2-4,y-10,w+8,14,'#0b182cdb');c.fillStyle=col;c.fillText(str,q.x,y);c.restore()
 }
}
function exOpenDock(kind){
 exDock={kind,ids:[],shipping:false};panel('exDock')
}
function exPack(items,layout=null){
 const {shipWidth:w,shipHeight:h}=exCfg('core');
 // Tiny hold: exact fit with both orientations. Never rotate actual cargo here.
 const place=(i,mask)=>{
  if(i===items.length)return true;
  const a=items[i];
  for(const [u,v] of [[a.w,a.h],[a.h,a.w]])for(let y=0;y<=h-v;y++)for(let x=0;x<=w-u;x++){
   let m=0;
   for(let j=0;j<v;j++)m|=((1<<u)-1)<<((y+j)*w+x);
   if(!(mask&m)&&place(i+1,mask|m)){
    if(layout)layout[i]={x,y,w:u,h:v};
    return true
   }
  }
  return false
 };
 return items.reduce((n,o)=>n+o.w*o.h,0)<=w*h&&place(0,0)
}
function exQuote(){
 const cfg=exCfg('core'),items=p.bag.filter(o=>exDock.ids.includes(o.id)),value=exValue(items);
 const fee=items.length?max(Econ.gold(cfg.shipMin),Econ.active?Econ.scaleRate(value,cfg.shipRate,true):Math.ceil(value*cfg.shipRate)):0;
 return {items,value,fee,valid:items.length===exDock.ids.length&&items.every(exCargoShip)&&exPack(items)&&p.gold>=fee}
}
function exDescribe(o,n=o.count){
 return exHeartReceipt(o,{name:o.name,key:o.key,grade:o.grade,count:n,value:price({...o,count:n}),...(Econ.active?{itemId:o.id}:{})})
}
function exTotal(rows){return rows.reduce((n,row)=>n+row.value,0)}
function exDeposit(o){
 if(insert(o,vault.items,VW,vaultRows()))return true;
 exProfile.pending.push(o);return false
}
function exClaim(){
 if(!home||exRetry||!exProfile.pending.length)return;
 const n=exProfile.pending.length;
 exProfile.pending=exProfile.pending.filter(o=>{
  const cap=exCargoLimit(o);
  while(o.count>cap){
   const part=exCargoSlice(o,cap);
   if(!insert(part,vault.items,VW,vaultRows()))return true;
   exCargoDebit(o,cap)
  }
  return !insert(o,vault.items,VW,vaultRows())
 });
 saveGame({forceDisk:true});
 if(modal==='vault')renderCargo();else if(modal==='summary')panel('summary');
 toast('已入仓 '+(n-exProfile.pending.length)+' 组'+(exProfile.pending.length?' · 请腾出空间再领':''),2)
}
function exAccumulate(){
 const x=trip.ex;
 x.areas=[...new Set(x.areas.concat([...visited]))];
 // The gameplay counter excludes quick medical boxes. Show all searched
 // containers in the receipt without changing the bounty or luck triggers.
 if(x.ledgerVersion===1)x.opened=(x.opened||0)+chests.filter(b=>b.kind!=='corpse'&&b.exSearch?.purpose!=='loose'&&
  (b.searched||b.exVault?.other?.searched)).length;
 x.seconds+=route.exMap.clock;
}
// Simulation is single threaded. Hold writes until the new map and all assets
// have passed the same decoder used at boot. On failure restore the old state.
function exAdvance(){
 if(exBusy||!exActive()||!exDock||modal!=='exDock'||!trip.ex.seals||p.hp<=0)return false;
 const q=exQuote(),x=trip.ex,dock=exDock;
 if(!q.valid||dock.shipping!==!!q.items.length)return false;
 const before=JSON.stringify(snapshot());
 let rollback;
 exBusy=true;
 try{
  rollback=decodeProgress(before);
  const next=exMapPrepare({size:route.exMap.size,...(route.exMap.mapId?{mapId:route.exMap.mapId}:{})});
  if(!next?.exits?.length)throw Error('下一夜无出口');
  if(q.fee&&!spend(q.fee,false))throw Error('随身金币不足');
  for(const o of q.items){
   const line=exDescribe(o);
   if(x.ledgerVersion===1){
    line.freshCount=exFreshCount(o);
    line.fresh=Econ.ratio(line.value,line.freshCount,line.count)
   }else line.fresh=exCargoValue([o]);
   x.shipped.push(line);
   if(x.riskVersion)exReleaseRisk(x,o.id);
   exSearchPaid(o,o.count);removeItem(p.bag,o);exDeposit(o)
  }
  x.fees+=q.fee;x.seals--;x.spent++;exAccumulate();exSearchLeave(true);
  finished=true;leavePanel();startExpedition();
  if(!saveGame({forceDisk:true,exCommit:true}))throw Error('写入失败');
  toast('第 '+cycle+' 夜 · 已花费 1 王印'+(q.fee?'，寄送 '+q.items.length+' 组':''),2.4);
  return true
 }catch(err){
  console.warn('未提交深入',err);
  if(rollback)restoreProgress(rollback);exDock=dock;panel('exDock');
  toast('未能深入 · 本夜已保留，请检查存档空间',3);return false
 }finally{exBusy=false}
}
function exSealRewards(count){
 const cfg=exCfg('core'),rows=[];
 const grant=(o,milestone=0)=>{
  const line={...exDescribe(o),milestone},paid=exDeposit(o);
  if(Econ.active)line.pending=!paid;
  rows.push(line)
 };
 if(count){
  if(!m6Active()&&cfg.sealGold)grant(loot('coin',0,Econ.gold(cfg.sealGold*count)));
  for(let i=0;i<count;i++)grant(loot('dust',0,1+worldTier));
  for(const [need,key,n] of cfg.steps)if(count>=need)grant(loot(key,0,n),need)
 }
 return rows
}
function exFreshCount(o){
 return min(o.count,(o.exLots||[]).reduce((n,l)=>n+(exCargoFresh(l)?l.n:0),0))
}
// Read only the retained and shipped portions of each mixed stack. The value
// on a shipment is final even if the vault later merges it or holds it for pickup.
function exFreshTotal(retained,shipped){
 return retained.reduce((n,o)=>n+Econ.ratio(o.value,o.fresh,o.count),0)+shipped.reduce((n,o)=>n+o.fresh,0)
}
function exTreasureOutcomes(log,r){
 // Internal diagnostics only. Removed items have not gone through the normal
 // reveal rolls. Their initial value must never enter the player's ledger.
 const kept=new Map([...r.retained,...r.shipped].map(o=>[o.heartSourceId??o.itemId,o.value]));
 const lost=new Set(r.lost.map(o=>o.heartSourceId??o.itemId));
 const counts={unseen:0,passed:0,abandoned:0,lost:0,kept:0,bonusLost:0,
  removed:0,removedInitialValue:0,removedCells:0,placedValue:0,placedCells:0,keptValue:0,keptCells:0};
 for(const row of log||[]){
  const status=kept.has(row.id)?'kept':lost.has(row.id)?'lost':row.taken?'abandoned':row.seen?'passed':'unseen';
  counts[status]++;
  if(row.bonusLost)counts.bonusLost++;
  counts.removed+=row.removed;counts.removedInitialValue+=row.removedValue;counts.removedCells+=row.removedCells;
  counts.placedValue+=row.value;counts.placedCells+=row.cells;
  if(status==='kept'){counts.keptValue+=kept.get(row.id);counts.keptCells+=row.cells}
 }
 return counts
}
function exSettleLedger(r,x,order,first){
 // A later claim must not retroactively turn a full vault into a direct delivery.
 const waiting=new Set(exProfile.pending.map(o=>o.id));
 r.shipped=r.shipped.map(o=>({...o,pending:waiting.has(o.itemId)}));
 // Contract rewards are receivables. A seal's coins become spendable only
 // when deposited. Later claims, sales and vault transfers never rewrite this report.
 const credited=r.rewards.reduce((n,o)=>n+(o.key==='coin'&&!o.pending?o.count:0),0);
 const win=r.result==='extract',orderValue=win?order.reward||0:0;
 const firstSpecial=win&&first.find(k=>Econ.special(k))||'';
 const highlight=!win?'':firstSpecial?'first':r.lootVal>=exCfg('treasure').treasureHighlightGold?'wealth':
  r.lootVal>chronicle.bestLoot?'record':'';
 Object.assign(r,{ledgerVersion:1,credited,cashDelta:r.gold-r.initialGold+credited,orderValue,
  orderGold:orderValue?exProfile.cargo.pending.gold:0,firstSpecial,highlight,treasures:exTreasureOutcomes(x.treasureLog,r)})
}
function exSettle(win,reason){
 const x=trip.ex;
 exAccumulate();
 const recovery=!win&&x.riskVersion?exPlanDeath(x,trip.id,p.bag,p.gear):null;
 const keep=new Set(x.gear),lost=recovery?.lost||[],retained=[],order=exCargoOutcome(win);
 const memo=(o,where)=>{
  retained.push({...exDescribe(o),where,fresh:exFreshCount(o)});
  exSearchPaid(o,o.count)
 };
 if(recovery){
  p.bag=recovery.coins;p.gear.fill(null);p.new=0;p.pots=0;
  exProfile.priest.push(...recovery.entries);
  pendingRelics=[]
 }else if(!win){
  const exposed=[...p.bag,...p.gear.filter(Boolean)];
  p.bag=[];p.gear.fill(null);p.new=0;p.pots=0;
  for(const o of exposed){
   if(keep.has(o.id)&&o.kind==='gear')p.gear[o.type]=o;
   else lost.push(exDescribe(o))
  }
  pendingRelics=[]
 }
 for(const o of exItems())memo(o,safe.items.includes(o)?'保险匣':p.gear.includes(o)?'穿戴':'行囊');
 const value=exTotal(retained),shipped=exTotal(x.shipped);
 const first=exCustodyRecord(retained,x.shipped);
 const eligible=win&&retained.some(o=>o.fresh&&exCustodyOrder(o.key));
 if(eligible)advanceContract('extractRelic',1);
 exSearchLeave();
 const redeemed=win?x.seals:0,rewards=exSealRewards(redeemed),reward=exTotal(rewards)+(win?order.reward||0:0);
 const end=value+shipped+reward,net=end-x.start;
 const lootVal=(x.ledgerVersion===1?exFreshTotal(retained,x.shipped):
  exCargoValue(exItems())+x.shipped.reduce((n,o)=>n+o.fresh,0))+reward;
 const result=win?'extract':'death',st=runStats();
 const r={ex:true,id:trip.id,result,reason,zone:zoneAt(p.x,p.y),stage:exMapStageName(),cycle,mode,wt:worldTier,
  elapsed:round(x.seconds),areas:x.areas,searched:x.opened??(st.chests||0),kills:trip.kills,elite:x.elite,regular:x.regular,
  start:x.start,end,net,lost,loss:exTotal(lost),retained,value,shipped:x.shipped,fees:x.fees,lootVal,
  gold:p.gold,initialGold:x.gold,earned:x.earned,spent:x.spent,redeemed,rewards,reward,order:order.text||'',
  used:x.cargo.used||0,sales:x.cargo.sales||0,purchases:x.cargo.purchases||0,xp:x.xp,mastery:exMastery()-x.mastery,
  unlocked:career.unlockedWeapons.filter(k=>!x.weapons.includes(k)),seats:exProfile.crowns[worldTier].length,
  promotion:unlockedWorldTier>x.highest,protected:exItems().filter(o=>keep.has(o.id)).length};
 if(x.riskVersion)Object.assign(r,{riskVersion:x.riskVersion,held:recovery?.held||[],
  heldValue:recovery?.heldValue||0,mercyLost:recovery?.mercyLost||0});
 if(x.ledgerVersion===1)exSettleLedger(r,x,order,first);
 if(x.goldRules===1){
  exProfile.goldIntroSeen=true;
  r.goldRules=1;r.ground=m6GroundReport(x.ground);r.cashFlow={...x.cashFlow}
 }
 exHeartRecord(x,r,first);
 exProfile.bestNet=max(exProfile.bestNet,net);
 recordRun(result,lootVal,r.elapsed);checkAchievements();
 exProfile.last=lastRunSummary=r;
 for(const o of [...exItems(),...vault.items,...exProfile.pending])delete o.exLots;
 toCamp(result)
}
function exCommitSummary(){
 exRetry=!saveGame({forceDisk:true,exCommit:true});
 if(exProfile.last?.ledgerVersion===1)el('weaponUnlock').hidden=true; // unlocks are listed on the report
 panel('summary');
 if(!exRetry)exHeartCommitted(exProfile.last);
 return !exRetry
}
function exFinish(win,reason){
 if(exBusy||!exActive()||win&&p.hp<=0||exProfile.last?.id===trip.id)return false;
 exBusy=true;exDock=null;
 try{
  exSettle(win,reason);
  return exCommitSummary()
 }finally{exBusy=false}
}

function exAction(raw){
 if(!raw.startsWith('ex-'))return false;
 if(exBusy||exRetry&&raw!=='ex-retry'&&raw!=='ex-download')return true;
 if(raw==='ex-claim'){exClaim();return true}
 if(raw==='ex-review'&&home&&exProfile.last){lastRunSummary=exProfile.last;panel('summary');return true}
 if(home&&modal==='summary'){
  if(raw==='ex-download')downloadProgress();
  if(raw==='ex-retry'&&exRetry)exCommitSummary();
  if(raw==='ex-again'&&!exRetry){
   if(exPriestEnabled())exAfterSummary(useGate);
   else{pendingStoryQueue=[];leavePanel();useGate()}
  }
 }else if(exActive()&&modal==='retreat'){
  if(raw==='ex-pin'){const v=exNearestExit();if(v)waypoint={x:v.x,y:v.y};leavePanel();updateRadar();if(!v)toast('暂无法估算路线，请查看地图')}
  if(raw==='ex-scroll')readScroll();
  if(raw==='ex-start'){leavePanel();exUseExit()}
 }else if(exActive()&&modal==='exDock'&&exDock){
  if(raw==='ex-cancel'){exDock=null;leavePanel();return true}
  if(raw==='ex-home'&&!exDock.shipping){
   if(exDock.kind==='rift')chronicle.riftExtracts=(chronicle.riftExtracts||0)+1;
   exFinish(true,exDock.kind==='rift'?'撤离裂隙':'固定出口');return true
  }
  if(raw==='ex-deep'){exAdvance();return true}
  if(raw==='ex-reset'){exDock.shipping=false;exDock.ids=[]}
  if(raw==='ex-ship'&&trip.ex.seals)exDock.shipping=true;
  if(raw.startsWith('ex-pick-')&&exDock.shipping){
   const id=Number(raw.slice(8)),o=p.bag.find(a=>a.id===id);
   if(exDock.ids.includes(id))exDock.ids=exDock.ids.filter(n=>n!==id);
   else if(exCargoShip(o)&&exPack(exQuote().items.concat(o)))exDock.ids.push(id)
  }
  panel('exDock')
 }
 return true
}
// New limits apply to old expeditions only once they return. Excess never
// disappears: keep the first legal stack and queue the remainder in camp.
function exMigrateAssets(){
 if(!home||!exProfile||!safe||!vault)return;
 for(const o of [...safe.items])if(!exCargoSafe(o)){
  removeItem(safe.items,o);exProfile.pending.push(o)
 }
 for(const o of [...p.bag,...vault.items,...safe.items]){
  const limit=exCargoLimit(o);
  if(o.count>limit){
   exProfile.pending.push({...o,id:serial++,count:o.count-limit});
   o.count=limit
  }
 }
}
function exValidate(s,valid,num,int,item){
 const m=s.level?.route?.exMap,x=s.trip?.ex;
 const object=o=>o&&typeof o==='object'&&!Array.isArray(o);
 const list=(a,test)=>Array.isArray(a)&&a.every(test);
 const distinct=(a,test)=>list(a,test)&&new Set(a).size===a.length;
 const zone=z=>int(z,0,8);
 const modern=ecoModeFor(s);
 const moneyMax=modern?ECO_GOLD_LIMIT:1e14;
 const fields=(o,names)=>names.every(k=>int(o[k],0,1e14));
 const funds=(o,names)=>names.every(k=>int(o[k],0,moneyMax));
 const row=o=>object(o)&&typeof o.name==='string'&&Object.hasOwn(catalog,o.key)&&int(o.grade,0,4)&&
  int(o.count,1,modern&&o.key==='coin'?moneyMax:1e10)&&int(o.value,0,moneyMax);
 const ids=lines=>distinct(lines.map(o=>o.itemId),id=>int(id,1,s.serial-1));
 const shipment=o=>o.key!=='coin'&&int(o.freshCount,0,o.count)&&o.fresh===Econ.ratio(o.value,o.freshCount,o.count);
 if(s.version<29){
  valid(!x&&!m);s.exProfile=exBlank();delete s.exSearchLuck;return
 }
 const a=s.exProfile;
 valid(object(a)&&object(a.map)&&int(a.bestNet,0,moneyMax)&&a.crowns?.length===3&&list(a.crowns,l=>distinct(l,z=>[0,2,6,7].includes(z))),'区域首领进度无效');
 valid(a.map.river===undefined||a.map.river===true&&a.map.size==='medium'&&a.map.sample===false&&int(a.map.returnSeed,0,4294967295)&&a.map.seed!==undefined,'河流样图选择无效');
 if(a.map.generation!==undefined)valid(a.map.generation===3&&!a.map.sample&&!a.map.river&&a.map.seed!==undefined&&
  distinct(a.map.paid,zone)&&(a.map.form===undefined||exAllForms.includes(a.map.form))&&
  (a.map.mapId===undefined||!!exTheater(a.map.mapId))&&
  (a.map.bounds===undefined||object(a.map.bounds)&&int(a.map.bounds.w,2640,3840)&&int(a.map.bounds.h,1398,1920))&&
  (a.map.bonus===undefined||typeof a.map.bonus==='boolean'),'地形或情报选择无效');
 valid(a.map.size===undefined||['small','medium','large'].includes(a.map.size));
 if(a.map.seed!==undefined)valid(int(a.map.seed,0,4294967295)&&int(a.map.entryIndex,0,2)&&int(a.map.prefer,-1,8)&&
  distinct(a.map.zonesRequired,zone)&&a.map.zonesRequired.length<=1&&[a.map.orderSurvey,a.map.orderRelic,a.map.bossRequired].every(z=>z==null||zone(z)),'出征准备无效');
 valid(Array.isArray(a.pending)&&exCargoValidateProfile(a.cargo,x?.cargo,s.version),'待领或委托记录无效');
 for(const o of a.pending){item(o);valid(o.exLots===undefined||exCargoValidate(o))}
 exValidateRisk(s,valid,int,item);
 valid(a.goldIntroSeen===undefined||s.version===32&&a.goldIntroSeen===true&&a.last?.goldRules===1,'首次拾金提示与最近战报不符');
 if(a.last){
  const r=a.last;
  if(r.goldRules!==undefined||r.ground!==undefined||r.cashFlow!==undefined){
   valid(s.version===32&&a.goldIntroSeen===true&&r.goldRules===1&&r.ledgerVersion===1&&m6GroundReportValid(r.ground)&&
    m6Balanced(r.cashFlow,r.ground,r.cashDelta,r.sales,r.purchases,r.fees)&&
    r.credited===0&&r.orderGold===0&&Array.isArray(r.rewards)&&r.rewards.every(o=>o.key!=='coin'),'露天金币战报无效')
  }
  exValidateRiskReport(s,r,valid,int,row);
  valid(r.ex===true&&['death','extract'].includes(r.result)&&int(r.id,0,1e14)&&zone(r.zone)&&int(r.wt,0,2)&&int(r.mode,0,2)&&
   list(r.unlocked,k=>Object.hasOwn(weaponFamilies,k))&&list(r.areas,zone)&&[r.lost,r.retained,r.rewards,r.shipped].every(arr=>list(arr,row))&&
   funds(r,['initialGold','gold','start','end','value','reward','loss','lootVal'])&&fields(r,['cycle','elapsed','earned','spent','redeemed'])&&
   (!modern||int(r.net,-moneyMax,moneyMax)&&['fees','sales','purchases','used'].every(k=>r[k]===undefined||int(r[k],0,moneyMax))&&
    r.shipped.every(line=>line.fresh===undefined||int(line.fresh,0,line.value))&&
    r.retained.every(line=>line.fresh===undefined||int(line.fresh,0,line.count)))&&
   r.end-r.start===r.net&&r.value+exTotal(r.shipped)+r.reward===r.end&&r.loss===exTotal(r.lost),'远征战报不平衡')
  // Pre-C3 reports and the first local M2 samples lack the cash ledger.
  // Never re-price those snapshots from the current item definitions.
  if(r.ledgerVersion!==undefined||r.cashDelta!==undefined){
   const lines=[...r.retained,...r.shipped,...r.lost,...r.rewards,...(r.held||[])],win=r.result==='extract';
   valid(modern&&r.ledgerVersion===1&&ids(lines)&&lines.every(o=>o.key!=='coin'||o.count===o.value)&&
    r.shipped.every(o=>shipment(o)&&(o.pending===undefined||typeof o.pending==='boolean'))&&
    r.retained.every(o=>int(o.fresh,0,o.count)&&['保险匣','穿戴','行囊'].includes(o.where))&&
    r.rewards.every(o=>typeof o.pending==='boolean')&&funds(r,['orderValue','orderGold','credited','fees','sales','purchases','used'])&&
    int(r.cashDelta,-moneyMax,moneyMax)&&r.orderGold<=r.orderValue&&
    r.value===exTotal(r.retained)&&r.reward===exTotal(r.rewards)+r.orderValue&&
    r.lootVal===exFreshTotal(r.retained,r.shipped)+r.reward&&
    r.gold===exTotal(r.retained.filter(o=>o.key==='coin'))&&r.initialGold<=r.start&&
    r.credited===exTotal(r.rewards.filter(o=>o.key==='coin'&&!o.pending))&&
    r.cashDelta===r.gold-r.initialGold+r.credited&&r.spent===r.cycle-1&&r.earned>=r.spent&&
    (win?r.redeemed===r.earned-r.spent&&!r.lost.length:!r.redeemed&&!r.reward&&(r.riskVersion===EX_RISK_VERSION||!r.gold)&&!r.highlight),
    '战报的实物、现金或奖励明细不一致');
   valid(['','first','wealth','record'].includes(r.highlight)&&
    (r.highlight==='first'?Econ.special(r.firstSpecial)&&[...r.retained,...r.shipped].some(o=>o.key===r.firstSpecial&&o.fresh):r.firstSpecial==='')&&
    object(r.treasures)&&fields(r.treasures,['unseen','passed','abandoned','lost','kept','bonusLost','removed','removedCells','placedCells','keptCells'])&&
    funds(r.treasures,['removedInitialValue','placedValue','keptValue'])&&r.treasures.keptCells<=r.treasures.placedCells,'战报发现记录无效')
  }
 }
 valid(!!x===!!m&&!(s.home&&x)&&(s.version!==32||s.home||!!x),'远征状态与地图不一致');
 if(s.home||x){
  valid([...s.hero.bag,...s.hero.gear.filter(Boolean),...s.safe.items,...s.vault.items].every(exCargoValidate),'物品来源或堆叠数量无效');
  valid(s.safe.items.every(exCustodySafeType),'保险匣内存在禁存物品')
 }
 if(x){
  if(s.version===32){
   valid(x.goldRules===1&&x.ledgerVersion===1,'金币规则缺失');
   m6GroundValidate(s,valid)
   const wallet=s.hero.bag.reduce((n,o)=>n+(o.key==='coin'?o.count:0),0);
   valid(m6Balanced(x.cashFlow,x.ground,wallet-x.gold,x.cargo.sales,x.cargo.purchases,x.fees),'随身现金与拾金、交易或支出记录不符')
  }else valid(x.goldRules===undefined&&x.ground===undefined&&x.cashFlow===undefined,'旧局不得包含露天金币记录');
  valid(funds(x,['start','gold','fees'])&&fields(x,['earned','spent','seals','mastery','xp','regular','elite','searched'])&&
   num(x.seconds,0,1e12)&&int(x.highest,0,s.unlockedWorldTier)&&x.seals+x.spent===x.earned&&x.spent===s.cycle-1&&
   list(x.shipped,o=>row(o)&&int(o.fresh,0,moneyMax))&&distinct(x.areas,zone)&&distinct(x.weapons,k=>Object.hasOwn(weaponFamilies,k))&&
   (exRecoveryVersion(s)||M6_ENABLED&&s.version===32||distinct(x.gear,k=>int(k,1,s.serial-1))&&x.gear.length<=GEAR_SLOTS)&&x.cargo,'王印或出征清单无效');
  if(x.brokenProps!==undefined)valid(distinct(x.brokenProps,n=>int(n,0,500)),'交互地物状态无效');
  if(typeof exFloors==='object')valid(exFloors.validateState(x),'楼层存档状态无效');
  if(x.ledgerVersion!==undefined)valid(modern&&x.ledgerVersion===1&&!x.cargo.result&&int(x.opened??0,0,1e10)&&
   ids(x.shipped)&&x.shipped.every(shipment)&&x.gold<=x.start,'在途寄送账本不一致');
  const onSub=!!(x.curFloor&&typeof exFloors==='object'&&m.floors?.length&&x.curFloor!==exFloors.mainFloorId(m));
  if(m.version===3){
   if(onSub){
    const sf=exFloors.byId(m,x.curFloor);
    valid(!!sf&&num(s.hero.x,18,sf.w-18)&&num(s.hero.y,MINY,MINY+sf.h),'子层位置与楼层定义不符')
   }else{
    valid(exWorldEntities(s.level),'地块物资或事件异常');
    valid(exWorldPosition(s.level,s.hero),'角色位置与地形或在途记录不符')
   }
  }
  if(m.version===2)valid(exTrialEntities(s.level),'矿区物资或室内状态无效');
  if(!onSub){
   valid(exMapValidatePatrol(s.level.enemies,m),'巡逻状态无效');
   const bosses=s.level.enemies.filter(e=>e.exSeat!==undefined);
   valid(bosses.length===m.bosses.length&&distinct(bosses.map(e=>e.exSeat),z=>m.bosses.includes(z))&&
    bosses.every(e=>e.boss&&e.zone===e.exSeat)&&bosses.filter(e=>e.exClaimed).length===s.slain,'区域首领状态无效')
  }
  if(x.exit){
   const q=x.exit,subExits=onSub?(exFloors.byId(m,x.curFloor)?.exits||[]):[];
   valid(!s.rift&&!s.recall&&num(q.left,0,exCfg('core').exitSeconds[s.mode])&&
    (q.kind==='entry'&&!s.mode&&range(q,s.level.route.entry)<1||q.kind==='fixed'&&(m.exits.some(v=>range(q,v)<1)||subExits.some(v=>range(q,v)<1))),'撤离点无效')
  }
  valid(!s.recall||!s.mode,'当前难度禁用回城卷轴')
 }
 exSearchValid(s,s.level,valid,num,int)
}
