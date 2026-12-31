// The directory pauses input without rebuilding its source panel. Only a
// confirmed switch routes to a service, using the same panels as the street.
window.U2Camp=(()=>{
 'use strict';
 const routes={
  gate:'出征',services:'营地服务',inventory:'背包',tree:'星盘与技能'
 };
 const signs={
  gate:'M2 2h3l12 12 2-2 2 2-2 2 3 3v3h-3l-3-3-2 2-2-2 2-2L2 5zm20 0v3l-7 7-3-3 7-7zM9 13l2 2-2 2 2 2-2 2-2-2-3 3H2v-3l3-3-2-2 2-2 2 2z',
  services:'M3 20V9h4v11h10V9h4v11h2v2H1v-2zM1 8l4-6 4 6zm14 0 4-6 4 6zM8 16v-5l4-5 4 5v5h-2v-3h-4v3zM11 17h2v3h-2z',
  inventory:'M8 1h8v3h2v2h2v4h2v11H2V10h2V6h2V4h2zm2 2v1h4V3zm-4 3v13h12V6zm2 2h8v4H8zm0 6h8v4H8z',
  tree:'M12 0l1 4 4 1-4 1-1 4-1-4-4-1 4-1zM4 9l1 3 3 1-3 1-1 3-1-3-3-1 3-1zm16 0 1 3 3 1-3 1-1 3-1-3-3-1 3-1zM12 14l1 4 4 1-4 1-1 4-1-4-4-1 4-1zM6 9l2-2h2l-4 4zm8-2h2l2 2v2zm-8 8 4 3H8l-2-1zm8 3 4-3v2l-2 1z'
 };
 const names={priest:'牧师',camp:'营地建设',smith:'铁匠',enchanter:'刻纹师',merchant:'商人',alchemy:'炼金师',
  antiquary:'古物商',raven:'游商',vault:'仓库',insure:'保险匣',master:'宗师',arsenal:'试武台',board:'悬赏板',
  exOrders:'出征委托',astrologer:'占星师',archive:'史官',gallery:'珍藏馆',achievements:'成就',bestiary:'怪物图鉴',chronicle:'远征档案'};
 const groups=[
  ['重建与建设','priest','camp'],['锻造与刻纹','smith','enchanter'],
  ['补给与交易','merchant','alchemy','antiquary','raven'],['仓储与保管','vault','insure'],
  ['流派与试武','master','arsenal'],['委托与占星','board','exOrders','astrologer'],
  ['守夜典籍','archive','gallery','achievements','bestiary','chronicle']
 ];
 const owner=k=>({insure:'vault',arsenal:'master'})[k]||k;
 let drawer,options,status,backTo='',source=null,focusKey='',focusNode=null;
 const active=()=>modal==='u2Services';
 function mount(){
  const dock=el('campDock'),badges={services:'uServiceDot',tree:'dockTalentDot',inventory:'uBagDot'};
  dock.innerHTML=Object.entries(routes).map(([k,title])=>
   '<button type="button" data-dock="'+k+'"'+(k==='services'?' aria-haspopup="dialog" aria-expanded="false" aria-controls="u2Services"':'')+'>'+
   '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="'+signs[k]+'"/></svg>'+
   '<span>'+title+'</span>'+(badges[k]?'<i class="uCampSignal" id="'+badges[k]+'" hidden></i>':'')+'</button>').join('');
  dock.onclick=e=>{
   const k=e.target.closest('[data-dock]')?.dataset.dock;
   if(!k||modal||!home)return;
   if(k==='services')open();
   else if(k==='tree')openGrowthPanel('tree');
   else{panel(k);sound('pack')}
  };
  drawer=document.createElement('section');
  drawer.id='u2Services';drawer.setAttribute('role','dialog');drawer.setAttribute('aria-modal','true');
  drawer.setAttribute('aria-labelledby','uCampTitle');drawer.hidden=true;
  drawer.innerHTML='<div class="uCampSheet"><header><h2 id="uCampTitle">营地服务</h2><button type="button" data-close aria-label="关闭营地服务">×</button></header>'+
    '<div class="uCampList"></div><div class="uCampHelp" role="status"></div></div>';
  stage.append(drawer);options=drawer.querySelector('.uCampList');status=drawer.querySelector('.uCampHelp');
  drawer.addEventListener('click',e=>{
   if(e.target===drawer||e.target.closest('[data-close]')){cancel();return}
   const b=e.target.closest('[data-service]');
   if(b){focus(b);choose(b.dataset.service)}
  });
  drawer.addEventListener('focusin',e=>{if(e.target.dataset.service)describe(e.target)});
  document.addEventListener('click',routeClicks,true);
  document.addEventListener('keydown',keysInCamp,true);
 }
 function dock(){
  const svc=el('uServiceDot'),bag=el('uBagDot');
  const due=(exProfile?.pending?.length||0)+(exProfile?.cargo?.pending?1:0);
  const marker=story.ravenPresent?'游商':due?'待领 '+due:'';
  if(svc.textContent!==marker){svc.textContent=marker;svc.hidden=!marker}
  const n=p.new?'+'+p.new:'';
  if(bag.textContent!==n){bag.textContent=n;bag.hidden=!n}
 }
 function nav(){
  const related=modal==='enchanter'&&npcRebuilt('smith')?['smith','铁匠']:null;
  return '<nav class="campNavWrap uCampSwitch" aria-label="营地服务">'+
   '<button type="button" data-u2-services aria-haspopup="dialog" aria-controls="u2Services">营地服务</button>'+
   (related?'<button type="button" data-nav="'+related[0]+'">'+related[1]+'</button>':'')+'</nav>'
 }
 function labels(list,z,dx,dy,drawPill){
  if(active())return;
  const visible=[];
  for(const actor of list){
   const isGate=actor.job==='gate',near=guideTarget?.job===actor.job;
   const x=actor.x+dx,y=actor.y+dy+(isGate?-94:18);
   const hover=mouse.field&&Math.abs(x-mouse.x)<36&&Math.abs(actor.y+dy-15-mouse.y)<42;
   if(!near&&!hover&&!isGate&&!actor.built&&!actor.unlocked)continue;
   const text=isGate?'远征之门':actor.built?(near||hover?actor.name:names[actor.job]):actor.unlocked?
     (rebuildPct(actor.job)>0?'施工 · ':'修复 · ')+names[actor.job]:actor.name;
   visible.push({x,y,text,rank:near?4:hover?3:isGate?2:actor.built?1:0,color:isGate?'#85eeee':near?'#fff4ce':actor.tone});
  }
  const drawn=[];
  z.save();z.textAlign='center';z.font='bold 8.6px "Microsoft YaHei"';
  for(const {x,y,text,color,rank} of visible.sort((a,b)=>b.rank-a.rank)){
   const w=z.measureText(text).width+16;
   if(x-w/2<2||x+w/2>638||drawn.some(a=>Math.abs(a.y-y)<17&&Math.abs(a.x-x)<(a.w+w)/2+2))continue;
   drawPill(x,y-2.5,w,15,'#0b0919ed',rank>1?color:'#726259',2.6);
   z.fillStyle=color;z.fillText(text,x,y+.5);drawn.push({x,y,w})
  }
  z.restore()
 }
 function describeService(k){
  if(k==='camp'){
   const lv=campTotalLevel();
   return rebuiltCount()>=2||lv>0?{desc:'营地设施 · 总等级 '+lv}:
    {locked:true,desc:'再完成 '+(2-rebuiltCount())+' 处重建，开放营地建设'}
  }
  if(k==='exOrders'){
   const due=exProfile?.cargo?.pending;
   return {badge:due?'待领奖':'',desc:'核对本次远征委托和奖励'}
  }
  const code=owner(k);
  if(REBUILD_KEYS.includes(code)&&!npcRebuilt(code)){
   const state=npcUnlockState(code);
   if(!state.ok)return {locked:true,desc:state.hint||'先修复相关设施'};
   const pct=Math.round(rebuildPct(code)*100);
   return {build:code,badge:pct?'施工 '+pct+'%':'修复',desc:'前往'+names[code]+'工地，查看剩余材料和投入进度'}
  }
  const due=k==='vault'?exProfile?.pending?.length:k==='achievements'?achievements.unlocked.filter(id=>!achievements.claimed.includes(id)).length:
   k==='board'?contracts.filter(c=>!c.claimed&&c.progress>=c.target).length:0;
  const desc={priest:'查看重建进度 · 已修复 '+rebuiltCount()+' / '+REBUILD_KEYS.length,vault:'存取物品与装备',insure:'巴顿 · 保险匣扩容与旧件',arsenal:'试用武器与木桩测伤',raven:'神秘游商 · 本次到访',master:'武器精通、职业誓约和流派方案'};
  return {desc:desc[k]||DB.byCode('npc_base',code)?.name||names[k],badge:due?'待领 '+due:k==='raven'?'到访':''}
 }
 function shown(k){
  if(k==='raven')return !!story.ravenPresent;
  if(k==='exOrders')return exEnabled();
  if(k==='arsenal'||k==='insure')return npcRebuilt(owner(k));
  return true
 }
 function paint(){
  options.replaceChildren();
  for(const [title,...list] of groups){
   const row=document.createElement('div'),label=document.createElement('h3'),links=document.createElement('div');
   row.className='uCampRow';label.textContent=title;row.append(label,links);
   for(const key of list.filter(shown)){
    const info=describeService(key),b=document.createElement('button');
    b.type='button';b.dataset.service=key;b.textContent=names[key];b.title=info.desc;
    if(info.locked)b.setAttribute('aria-disabled','true');
    if(info.badge){const tag=document.createElement('small');tag.textContent=info.badge;b.append(tag)}
    links.append(b)
   }
   options.append(row)
  }
 }
 function describe(b){
  if(focusNode)focusNode.classList.remove('uFocus');
  focusNode=b;focusKey=b.dataset.service;b.classList.add('uFocus');
  const state=describeService(focusKey);
  status.textContent=state.locked?names[focusKey]+' · '+state.desc:state.desc;
  status.classList.toggle('locked',!!state.locked);
 }
 function focus(b){
  if(!b)return;
  if(document.activeElement===b&&b.dataset.service)describe(b);else b.focus({preventScroll:true});
  b.scrollIntoView({block:'nearest',inline:'nearest'})
 }
 function open(key){
  if(!home||active()||!drawer||draftPads||gmTraining)return;
  if(batch||drag||galleryPickKey||bagCursor.carry||confirmDropId||document.querySelector('dialog[open]')){
   toast('请先完成或取消当前操作');return
  }
  source={panel:modal,focus:document.activeElement};
  resetInput();modal='u2Services';syncMusicState();
  stage.classList.add('uCampOpen');drawer.hidden=false;el('tip').hidden=true;
  el('hud').inert=true;el('veil').inert=true;
  $('[data-dock="services"]').setAttribute('aria-expanded','true');
  paint();
  const preferred=key||source.panel||focusKey;
  focus([...options.querySelectorAll('button')].find(b=>b.dataset.service===preferred)||options.querySelector('button'));
  sound('pack')
 }
 function hide(){
  if(!source)return;
  modal=source.panel;source=null;
  stage.classList.remove('uCampOpen');drawer.hidden=true;
  el('hud').inert=false;el('veil').inert=false;
  $('[data-dock="services"]').setAttribute('aria-expanded','false');
  resetInput();syncMusicState();last=performance.now()
 }
 function cancel(){
  const original=source?.focus;hide();
  if(original?.isConnected)original.focus({preventScroll:true});
  if(!modal)backTo=''
 }
 function choose(k){
  if(!home||!shown(k))return;
  const info=describeService(k);if(info.locked)return;
  if(source?.panel===k){cancel();return}
  hide();
  pausedFromMenu=false;backTo=k;
  if(Econ.active)Econ.cancelSale();
  reforgeLocks.clear();bulkSalvageMode='';galleryPickKey=null;chosenRune=null;
  if(info.build){openRebuild(info.build);sound('pack');return}
  const actor=campResidents().find(a=>a.job===k);
  if(actor){
   if(!actor.built){backTo='';return}
   visitCampResident(actor);return
  }
  if(k==='exOrders')exCargoFromGate=false;
  panel(k);sound('pack')
 }
 function orders(html){
  return backTo==='exOrders'?html.replace('返回悬赏板','返回营地服务'):html
 }
 function beforePanel(k){
  if(active())hide();
  // The last receipt is a child of the journal, including tab changes.
  const replay=k==='summary'&&(modal==='chronicle'||U2Report.reviewing());
  if(!home||!replay&&['pause','gm','summary','win','update'].includes(k))backTo='';
  // Priest → facilities → abyss preview still belongs to the same service visit.
  if(['gate','abyssMenu'].includes(k)&&!['astrologer','camp','priest','insure'].includes(backTo))backTo=''
 }
 function resume(prev){
  if(active())hide();
  if(!home||prev==='gate'||prev==='abyssMenu'){backTo='';return false}
  if(!backTo||prev==='dialogue'&&pendingStoryQueue.length)return false;
  const key=backTo;backTo='';open(key);return active()
 }
 function routeClicks(e){
  if(!home||active()||!modal||!e.target.closest('#panel'))return;
  if(e.target.closest('[data-u2-services]')){
   e.preventDefault();e.stopImmediatePropagation();open();return
  }
  if(modal==='exOrders'&&backTo==='exOrders'&&e.target.closest('[data-do="exCargo-back"]')){
   e.preventDefault();e.stopImmediatePropagation();leavePanel()
  }
 }
 function move(dx,dy){
  const rows=[...options.querySelectorAll('.uCampRow')].map(r=>[...r.querySelectorAll('button')]);
  const i=rows.findIndex(r=>r.includes(focusNode));
  if(i<0){focus(rows[0][0]);return}
  const j=rows[i].indexOf(focusNode),next=rows[(i+dy+rows.length)%rows.length];
  focus(next[dy?Math.min(j,next.length-1):(j+dx+next.length)%next.length])
 }
 function keysInCamp(e){
  if(!home||!p||e.ctrlKey||e.altKey||e.metaKey)return;
  if(!active()){
   if(backTo&&e.code==='Escape'&&(modal==='insure'&&!U2Strongbox.active()||modal==='exOrders'&&backTo==='exOrders')){
    e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)leavePanel()
   }
   return
  }
  e.stopImmediatePropagation();e.preventDefault();
  const code=logicalKey(e.code);
  const dx=Number(['ArrowRight','KeyD'].includes(code))-Number(['ArrowLeft','KeyA'].includes(code));
  const dy=Number(['ArrowDown','KeyS'].includes(code))-Number(['ArrowUp','KeyW'].includes(code));
  if(dx||dy){move(dx,dy);return}
  if(e.code==='Tab'){
   const list=[...drawer.querySelectorAll('button')];focus(list[(list.indexOf(document.activeElement)+(e.shiftKey?-1:1)+list.length)%list.length]);return
  }
  if(e.repeat)return;
  if(e.code==='Escape')cancel();
  else if(['Enter','Space'].includes(e.code)||logicalKey(e.code)==='KeyG')document.activeElement?.closest('#u2Services button')?.click()
 }
 function gamepad(now,cur,just,x,y){
  const dx=(cur[15]||x>.52)?1:(cur[14]||x<-.52)?-1:0;
  const dy=(cur[13]||y>.52)?1:(cur[12]||y<-.52)?-1:0;
  const dir=dx+','+dy;
  if(just(1)||just(9)){cancel();return}
  if(just(0)){(document.activeElement?.closest('#u2Services button')||focusNode)?.click();return}
  if(just(4)||just(5)){move(0,just(4)?-1:1);return}
  if(!dx&&!dy){gpState.dirKey='';return}
  if(gpState.dirKey!==dir||now>=gpState.dirNextAt){
   gpState.dirNextAt=now+(gpState.dirKey!==dir?255:155);gpState.dirKey=dir;
   move(dx,dy)
  }
 }
 return {mount,nav,labels,dock,open,beforePanel,resume,gamepad,orders,returnService:()=>backTo}
})();
