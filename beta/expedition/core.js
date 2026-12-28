// Nine-region expeditions. Classic script, intentionally shares the game's single simulation.
let exProfile, exLegacy=false, exDock=null, exBusy=false, exRetry=false;
const exConfigCache=new Map();
function exCfg(key){
 const rows=window.__SDC_DATA__?.expedition?.expedition_rules;
 if(!rows)return null;
 if(exConfigCache.get(key)?.rows===rows)return exConfigCache.get(key).config;
 const group=rows.filter(row=>row.section===key);
 const config=group.length?Object.fromEntries(group.map(row=>[row.code,row.settings])):null;
 exConfigCache.set(key,{rows,config});
 return config
}
function exBlank(){return {map:{},cargo:{},crowns:[[],[],[]],pending:[],bestNet:0,last:null}}
function exReset(){
 exDock=null;exRetry=false;
 exProfile=exBlank();
 if(typeof exSearchRestore==='function')exSearchRestore(null);
}
function exEnabled(){return !exLegacy&&!bossRush&&!abyss&&!gmTraining&&(home?!!exCfg('core')?.enabled:!!trip?.ex)}
function exActive(){return !home&&exEnabled()&&!!route?.exMap}
function exItems(){return [...p.bag,...p.gear.filter(Boolean),...safe.items]}
function exValue(items){return items.reduce((n,o)=>n+price(o),0)}
function exBegin(){
 trip.id=max(trip.id,(exProfile.last?.id||0)+1);
 trip.ex={gear:p.gear.filter(Boolean).map(o=>o.id),start:exValue(exItems()),cargo:{},seals:0,earned:0,spent:0,highest:unlockedWorldTier,fees:0,shipped:[],exit:null,areas:[],
  xp:0,regular:0,elite:0,seconds:0,searched:0,mastery:exMastery(),weapons:career.unlockedWeapons.slice(),gold:p.gold};
 if(typeof exCargoBegin==='function')exCargoBegin();
}
function exStartMap(){
 exDock=null;
 trip.ex.exit=null;
 if(typeof exCargoMap==='function')exCargoMap();
}
function exMastery(){return Object.values(career.weaponXp).reduce((s,n)=>s+n,0)}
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
 toast(e.name+' 已击败 · '+hint,3);saveSoon()
}
function exExitAt(){
 if(!exActive())return null;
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
function exRetreatHTML(){
 const q=exExitAt(),near=exNearestExit();
 const scroll=!mode&&p.bag.some(o=>o.kind==='return');
 return '<div class="sub">第 '+cycle+' 夜　 / 　王印 '+trip.ex.seals+'</div><h2>选择撤离方式</h2>'+
  '<div class="note">'+exExitHint(near)+'。守住光圈 '+exCfg('core').exitSeconds[mode]+' 秒后可以回营或深入。裂隙需抵御追兵。<br>'+
  (mode?'困难和地狱不能原路返回或使用回城卷轴。':'原入口读秒后直接回营。卷轴施法时移动或受击会中断。')+'</div>'+
  button('标记最近出口','ex-pin',!q)+(q?button('启动撤离','ex-start',true,!!activeRift):'')+
  (!mode?button('使用回城卷轴','ex-scroll',false,!scroll||!!activeRift||!!trip.ex.exit):'')+button('继续探索','back')
}
function exOpenDock(kind){
 exDock={kind,ids:[],shipping:false};panel('exDock')
}
function exPack(items){
 const {shipWidth:w,shipHeight:h}=exCfg('core');
 // Tiny hold: exact fit with both orientations. Never rotate actual cargo here.
 const place=(i,mask)=>{
  if(i===items.length)return true;
  const a=items[i];
  for(const [u,v] of [[a.w,a.h],[a.h,a.w]])for(let y=0;y<=h-v;y++)for(let x=0;x<=w-u;x++){
   let m=0;
   for(let j=0;j<v;j++)m|=((1<<u)-1)<<((y+j)*w+x);
   if(!(mask&m)&&place(i+1,mask|m))return true
  }
  return false
 };
 return items.reduce((n,o)=>n+o.w*o.h,0)<=w*h&&place(0,0)
}
function exQuote(){
 const cfg=exCfg('core'),items=p.bag.filter(o=>exDock.ids.includes(o.id)),value=exValue(items);
 const fee=items.length?max(cfg.shipMin,Math.ceil(value*cfg.shipRate)):0;
 return {items,value,fee,valid:items.length===exDock.ids.length&&items.every(exCargoShip)&&exPack(items)&&p.gold>=fee}
}
function exDockHTML(){
 const x=trip.ex,cfg=exCfg('core'),q=exQuote();
 const title='<div class="sub">'+(exDock.kind==='rift'?'裂隙稳定':'出口安全')+'　 / 　第 '+cycle+' 夜　 · 　王印 '+x.seals+'</div>';
 if(!exDock.shipping)return title+'<h2>此刻回营，还是再走一夜？</h2>'+
  '<div class="note">回营可兑现 '+x.seals+' 枚王印。深入保留祝福与随身物品，下一夜敌人更强，收益提高。两种选择都会留下本图未取物品。</div>'+
  button('带回战利品 · 回营','ex-home',true)+button('直接深入 · 1 王印','ex-deep',false,!x.seals)+
  button('选择寄送后深入 · 1 王印','ex-ship',false,!x.seals)+button('留下探索','ex-cancel');
 const rows=p.bag.filter(exCargoShip).map(o=>{
  const sel=q.items.includes(o),warn=exCargoBeforeShip(o);
  return button((sel?'✓ ':'')+o.name+' ×'+o.count+'　'+o.w+'×'+o.h+'　估值 '+price(o)+(warn?'<small>'+warn+'</small>':''),'ex-pick-'+o.id,sel,!sel&&!exPack(q.items.concat(o)))
 }).join('');
 return title+'<h2>寄送至营地 · '+cfg.shipWidth+'×'+cfg.shipHeight+'</h2><div class="note">仅可寄送行囊内合规物品，寄走后不计随身带回。仓满转待领。<br>已选 '+q.items.length+' 组 · 估值 '+q.value+' · 运费 '+q.fee+' 金 · 余 '+(p.gold-q.fee)+' 金</div>'+
  button('确认寄送并深入 · 1 王印','ex-deep',true,!q.valid||!q.items.length)+button('取消寄送','ex-reset')+
  '<div class="eventChoices">'+(rows||'没有可寄送物品')+'</div>'
}
function exDescribe(o,n=o.count){
 return {name:o.name,key:o.key,grade:o.grade,count:n,value:price({...o,count:n})}
}
function exTotal(rows){return rows.reduce((n,row)=>n+row.value,0)}
function exDeposit(o){
 if(!insert(o,vault.items,VW,vaultRows()))exProfile.pending.push(o)
}
function exClaim(){
 if(!home||!exProfile.pending.length)return;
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
  const next=exMapPrepare({size:route.exMap.size});
  if(!next?.exits?.length)throw Error('下一夜无出口');
  if(q.fee&&!spend(q.fee,false))throw Error('随身金币不足');
  for(const o of q.items){
   const line=exDescribe(o);line.fresh=exCargoValue([o]);x.shipped.push(line);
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
 const grant=(o,milestone=0)=>{rows.push({...exDescribe(o),milestone});exDeposit(o)};
 if(count){
  grant(loot('coin',0,cfg.sealGold*count));
  for(let i=0;i<count;i++)grant(loot('dust',0,1+worldTier));
  for(const [need,key,n] of cfg.steps)if(count>=need)grant(loot(key,0,n),need)
 }
 return rows
}
function exSettle(win,reason){
 const x=trip.ex;
 exAccumulate();
 const keep=new Set(x.gear),lost=[],retained=[],order=exCargoOutcome(win);
 const memo=(o,where)=>{
  const fresh=(o.exLots||[]).filter(exCargoFresh).reduce((s,l)=>s+l.n,0);
  retained.push({...exDescribe(o),where,fresh:min(o.count,fresh)});
  exSearchPaid(o,o.count)
 };
 if(!win){
  const exposed=[...p.bag,...p.gear.filter(Boolean)];
  p.bag=[];p.gear.fill(null);p.new=0;p.pots=0;
  for(const o of exposed){
   if(keep.has(o.id)&&o.kind==='gear')p.gear[o.type]=o;
   else lost.push(exDescribe(o))
  }
  pendingRelics=[]
 }
 for(const o of exItems())memo(o,safe.items.includes(o)?'保险匣':p.gear.includes(o)?'穿戴':'行囊');
 const value=exValue(exItems()),fresh=exCargoValue(exItems()),shipped=exTotal(x.shipped);
 const eligible=win&&retained.some(o=>o.fresh&&relicInfo[o.key]);
 if(eligible)advanceContract('extractRelic',1);
 exSearchLeave();
 const redeemed=win?x.seals:0,rewards=exSealRewards(redeemed),reward=exTotal(rewards)+(win?order.reward||0:0);
 const end=value+shipped+reward,net=end-x.start;
 const lootVal=fresh+x.shipped.reduce((n,o)=>n+o.fresh,0)+reward;
 const result=win?'extract':'death',st=runStats();
 const r={ex:true,id:trip.id,result,reason,zone:zoneAt(p.x,p.y),stage:exMapStageName(),cycle,mode,wt:worldTier,
  elapsed:round(x.seconds),areas:x.areas,searched:st.chests||0,kills:trip.kills,elite:x.elite,regular:x.regular,
  start:x.start,end,net,lost,loss:exTotal(lost),retained,value,shipped:x.shipped,fees:x.fees,lootVal,
  gold:p.gold,initialGold:x.gold,earned:x.earned,spent:x.spent,redeemed,rewards,reward,order:order.text||'',
  used:x.cargo.used||0,sales:x.cargo.sales||0,purchases:x.cargo.purchases||0,xp:x.xp,mastery:exMastery()-x.mastery,
  unlocked:career.unlockedWeapons.filter(k=>!x.weapons.includes(k)),seats:exProfile.crowns[worldTier].length,
  promotion:unlockedWorldTier>x.highest,protected:exItems().filter(o=>keep.has(o.id)).length};
 exProfile.bestNet=max(exProfile.bestNet,net);
 recordRun(result,lootVal,r.elapsed);checkAchievements();
 exProfile.last=lastRunSummary=r;
 for(const o of [...exItems(),...vault.items,...exProfile.pending])delete o.exLots;
 toCamp(result)
}
function exFinish(win,reason){
 if(exBusy||!exActive()||win&&p.hp<=0||exProfile.last?.id===trip.id)return false;
 exBusy=true;exDock=null;
 try{
  exSettle(win,reason);
  exRetry=!saveGame({forceDisk:true,exCommit:true});
  panel('summary');return !exRetry
 }finally{exBusy=false}
}
function exList(rows,format){
 return rows.slice().sort((a,b)=>b.grade-a.grade||b.value-a.value).map(o=>(format?format(o):'')+o.name+' ×'+o.count+'　'+o.value+' 金').join('<br>')||'无'
}
function exSummaryHTML(r){
 const dead=r.result==='death',net=(r.net>0?'+':'')+r.net;
 if(exRetry)return '<h2>结算已生成 · 尚未写入</h2><div class="note">请保留本页并释放存储空间。重试只保存本次结果，不会重复发奖。</div>'+button('重试保存','ex-retry',true)+button('导出当前进度','ex-download');
 const best=[...r.retained.filter(o=>o.fresh),...r.shipped.filter(o=>o.fresh)].sort((a,b)=>b.value-a.value)[0];
 const pending=exProfile.pending.length;
 return '<div class="sub">'+worldTiers[r.wt].short+' · '+modes[r.mode].name+'　 / 　第 '+r.cycle+' 夜　'+r.stage+' · '+expedition.zones[r.zone][0]+'</div>'+
  '<h2>'+(dead?'阵亡 · '+r.reason:r.reason+' · 撤离成功')+'</h2>'+
  '<div class="note"><strong style="color:'+(r.net<0?'#ffa48c':'#94f3c3')+'">净收益 '+net+' 金</strong>　最高 +'+exProfile.bestNet+'　·　新收获估值 '+r.lootVal+'<br>'+
  (dead?'丢失 '+r.loss+' 金 · 未兑现 '+(r.earned-r.spent)+' 印 · 保住原装 '+r.protected+' 件<br>':'')+
  '随身 '+r.value+' ＋ 已寄 '+exTotal(r.shipped)+' ＋ 奖励 '+r.reward+' − 出发 '+r.start+'<br>'+
  '王印　获得 '+r.earned+'　深入 −'+r.spent+'　兑现 '+r.redeemed+'　·　区域首领 '+r.seats+'/4'+(r.promotion?' · 新世界阶已解锁':'')+'<br>'+r.order+'</div>'+
  button('回到营地','back',true)+button('再次出征','ex-again')+(pending?button('入仓待领 ×'+pending,'ex-claim'):'')+
  '<div class="note">'+duration(r.elapsed)+' · 探索 '+r.areas.length+' 区 · 搜索 '+r.searched+' 箱 · 普通 '+r.regular+' / 精英 '+r.elite+' / 首领 '+r.earned+
  '<br>经验 +'+r.xp+' · 武器熟练 +'+r.mastery+(r.unlocked.length?' · 解锁 '+r.unlocked.map(k=>weaponFamilies[k].name).join('、'):'')+
  (best?'<br>最高价值收获 · '+best.name+'　'+best.value+' 金':'')+
  (dead?'<details open><summary>实际损失 · '+r.loss+' 金</summary>'+exList(r.lost)+'</details>':'')+
  '<details><summary>保留资产 · 穿戴、行囊与保险匣</summary>'+exList(r.retained,o=>o.where+(o.fresh?' · 新 '+o.fresh:'')+'　')+'</details>'+
  '<details><summary>寄送、王印与收支明细</summary>随身金币 '+r.initialGold+' → '+r.gold+' · 售出 '+r.sales+' · 购入 '+r.purchases+' · 消耗估值 '+r.used+' · 寄费 '+r.fees+
  '<br>寄送<br>'+exList(r.shipped)+'<br>王印奖励<br>'+exList(r.rewards,o=>o.milestone?o.milestone+' 印档 · ':'基础 · ')+'</details></div>'
}
function exAction(raw){
 if(!raw.startsWith('ex-'))return false;
 if(exBusy)return true;
 if(raw==='ex-claim'){exClaim();return true}
 if(raw==='ex-review'&&home&&exProfile.last){lastRunSummary=exProfile.last;panel('summary');return true}
 if(home&&modal==='summary'){
  if(raw==='ex-download')downloadProgress();
  if(raw==='ex-retry'&&exRetry){exRetry=!saveGame({forceDisk:true});panel('summary')}
  if(raw==='ex-again'&&!exRetry){pendingStoryQueue=[];leavePanel();useGate()}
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
 const fields=(o,names)=>names.every(k=>int(o[k],0,1e14));
 const row=o=>object(o)&&typeof o.name==='string'&&Object.hasOwn(catalog,o.key)&&int(o.grade,0,4)&&int(o.count,1)&&int(o.value,0,1e14);
 if(s.version<29){
  valid(!x&&!m);s.exProfile=exBlank();delete s.exSearchLuck;return
 }
 const a=s.exProfile;
 valid(object(a)&&object(a.map)&&int(a.bestNet,0,1e14)&&a.crowns?.length===3&&list(a.crowns,l=>distinct(l,z=>[0,2,6,7].includes(z))),'区域首领进度无效');
 valid(a.map.river===undefined||a.map.river===true&&a.map.size==='medium'&&a.map.sample===false&&int(a.map.returnSeed,0,4294967295)&&a.map.seed!==undefined,'河流样图选择无效');
 if(a.map.generation!==undefined)valid(a.map.generation===3&&!a.map.sample&&!a.map.river&&a.map.seed!==undefined&&
  distinct(a.map.paid,zone)&&(a.map.form===undefined||exForms.includes(a.map.form))&&
  (a.map.bonus===undefined||typeof a.map.bonus==='boolean'),'地形或情报选择无效');
 valid(a.map.size===undefined||['small','medium','large'].includes(a.map.size));
 if(a.map.seed!==undefined)valid(int(a.map.seed,0,4294967295)&&int(a.map.entryIndex,0,2)&&int(a.map.prefer,-1,8)&&
  distinct(a.map.zonesRequired,zone)&&a.map.zonesRequired.length<=1&&[a.map.orderSurvey,a.map.orderRelic,a.map.bossRequired].every(z=>z==null||zone(z)),'出征准备无效');
 valid(Array.isArray(a.pending)&&exCargoValidateProfile(a.cargo,x?.cargo),'待领或委托记录无效');
 for(const o of a.pending){item(o);valid(o.exLots===undefined||exCargoValidate(o))}
 if(a.last){
  const r=a.last;
  valid(r.ex===true&&['death','extract'].includes(r.result)&&int(r.id,0,1e14)&&zone(r.zone)&&int(r.wt,0,2)&&int(r.mode,0,2)&&
   list(r.unlocked,k=>Object.hasOwn(weaponFamilies,k))&&list(r.areas,zone)&&[r.lost,r.retained,r.rewards,r.shipped].every(arr=>list(arr,row))&&
   fields(r,['initialGold','gold','start','end','value','reward','loss','lootVal','cycle','elapsed','earned','spent','redeemed'])&&
   r.end-r.start===r.net&&r.value+exTotal(r.shipped)+r.reward===r.end&&r.loss===exTotal(r.lost),'远征战报不平衡')
 }
 valid(!!x===!!m&&!(s.home&&x),'远征状态与地图不一致');
 if(s.home||x){
  valid([...s.hero.bag,...s.hero.gear.filter(Boolean),...s.safe.items,...s.vault.items].every(exCargoValidate),'物品来源或堆叠数量无效');
  valid(s.safe.items.every(o=>!['currency','treasure','escort','seal'].includes(o.kind)),'保险匣内存在禁存物品')
 }
 if(x){
  valid(fields(x,['start','gold','fees','earned','spent','seals','mastery','xp','regular','elite','searched'])&&
   num(x.seconds,0,1e12)&&int(x.highest,0,s.unlockedWorldTier)&&x.seals+x.spent===x.earned&&x.spent===s.cycle-1&&
   list(x.shipped,o=>row(o)&&int(o.fresh,0,1e14))&&distinct(x.areas,zone)&&distinct(x.weapons,k=>Object.hasOwn(weaponFamilies,k))&&
   distinct(x.gear,k=>int(k,1,s.serial-1))&&x.gear.length<=GEAR_SLOTS&&x.cargo,'王印或出征清单无效');
  if(m.version===3){
   valid(exWorldEntities(s.level),'地块物资或事件异常');
   valid(exWorldPosition(s.level,s.hero),'角色位置与地形或在途记录不符')
  }
  if(m.version===2)valid(exTrialEntities(s.level),'矿区物资或室内状态无效');
  valid(exMapValidatePatrol(s.level.enemies),'巡逻状态无效');
  const bosses=s.level.enemies.filter(e=>e.exSeat!==undefined);
  valid(bosses.length===m.bosses.length&&distinct(bosses.map(e=>e.exSeat),z=>m.bosses.includes(z))&&
   bosses.every(e=>e.boss&&e.zone===e.exSeat)&&bosses.filter(e=>e.exClaimed).length===s.slain,'区域首领状态无效');
  if(x.exit){
   const q=x.exit;
   valid(!s.rift&&!s.recall&&num(q.left,0,exCfg('core').exitSeconds[s.mode])&&
    (q.kind==='entry'&&!s.mode&&range(q,s.level.route.entry)<1||q.kind==='fixed'&&m.exits.some(v=>range(q,v)<1)),'撤离点无效')
  }
  valid(!s.recall||!s.mode,'当前难度禁用回城卷轴')
 }
 exSearchValid(s,s.level,valid,num,int)
}
