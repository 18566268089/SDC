'use strict';
// The two full-screen inventory views share one grid and cursor. The search
// overlay, merchant, ground loot and chests keep their own entry points.
const U2Bag=(()=>{
 if(typeof U2UI==='undefined')return null;
 const {escape,tab,heading,close:closeButton}=U2UI;
 const active=()=>modal==='inventory'||modal==='vault';
 const safeOpen=()=>modal==='inventory'||modal==='vault'&&showSafe;
 const occupied=list=>list.reduce((sum,o)=>sum+o.w*o.h,0);
 const capacity=(list,maxSize)=>{
  const size=occupied(list);
  return '<span class="u2-count'+(size>=maxSize?' full':'')+'">'+size+' / '+maxSize+'</span>'
 };
 let showSafe=false,locked=false,focused=false,nextStick=0,arrival=null;
 let saved={},shared=null,pages=null;
 function blur(){
  if(focused){
   focused=false;gpClearModalFocus();
   if(document.activeElement?.closest('.u2-bag'))document.activeElement.blur()
  }
 }
 function close(){
  blur();locked=false;showSafe=false;arrival=null;shared=null;saved={};pages=null;
  U2Vault.reset();U2Gear.reset()
 }
 function beforePanel(k){
  if(modal==='expand'&&expandModal?.back===k)return;
  if(modal==='insure'&&k===U2Strongbox.source()&&U2Strongbox.active())return;
  if(active()&&(k==='inventory'||k==='vault'||k==='expand'||k==='insure'&&exEnabled())){
   pages={bagPage,vaultPage};
   saved[modal]={area:bagCursor.area,x:bagCursor.x,y:bagCursor.y,idx:bagCursor.idx,id:selected?.id};
   if(bagCursor.area==='bag')shared=saved[modal];
   if(modal==='vault'){
    // Expansion and the strongbox are return trips. Keep the matching list,
    // including a selection on a different page, until the player leaves it.
    if(k==='expand'||k==='insure'&&U2Strongbox.source()==='vault')U2Vault.rememberScroll();else U2Vault.reset()
   }
   locked=false;blur()
  }else if(active()||k==='inventory'||k==='vault')close()
 }
 function restore(k){
  if(!active())return;
  if(pages){bagPage=pages.bagPage;vaultPage=pages.vaultPage;pages=null}
  const prev=shared||saved[k];
  shared=null;
  if(!prev)return;
  const o=prev.id&&findById(prev.id);
  if(k==='vault'&&prev.area==='uvResults'&&U2Vault.searching()){
   Object.assign(bagCursor,prev)
  }else if(o&&(p.bag.includes(o)||k==='vault'&&vault.items.includes(o)||k==='inventory'&&p.gear.includes(o)||safeOpen()&&safe.items.includes(o))){
   focusItemInCursor(o)
  }else if(prev.area!=='uvResults'){
   Object.assign(bagCursor,prev)
  }
  syncCursorSelection()
 }
 function routeAllowed(o,to){
  if(modal!=='vault')return true;
  if(!home)return false;
  if(to===vault.items&&(safe.items.includes(o)||U2Vault.searching()))return false;
  if(to===safe.items&&(!showSafe||vault.items.includes(o)))return false;
  return true
 }
 function safeCommand(cmd){
  return home&&safeOpen()&&(
   cmd==='toSafe'&&p.bag.includes(selected)||cmd==='fromSafe'&&safe.items.includes(selected)||
   (cmd==='turn'||cmd==='toggleLock')&&safe.items.includes(selected))
 }
 function jumpTo(o){
  if(!o||!active())return;
  if(vault.items.includes(o)&&modal==='vault'&&U2Vault.searching())U2Vault.reset();
  focusItemInCursor(o);bagCursor.scrollPending=true;lastPick=0
 }
 function arrived(o,n){
  const bank=vault.items.includes(o),area=bank?'仓库':'背包';
  arrival={id:o.id,bank};
  const pos='第 '+(1+floor(o.gy/PAGE_ROWS))+' 页 '+(o.gy%PAGE_ROWS+1)+' 行 '+(o.gx+1)+' 列';
  status(itemName(o)+' ×'+n+' 已放入'+area+' · '+pos)
 }
 function command(cmd){
  // Exit transient focus before running an action. A held item cannot be
  // committed by a secondary action or moved into another view by accident.
  blur();lastPick=0;
  if(bagCursor.carry&&!['leave','u2-cancel','bagNext','bagPrev','vaultPrev','vaultNext'].includes(cmd)){
   status('请先放置物品或取消抓取',true);return true
  }
  if(cmd==='u2-locate'){
   const target=arrival&&findById(arrival.id);
   if(target){jumpTo(target);status('已定位 '+itemName(target))}
   arrival=null;renderCargo();return true
  }
  arrival=null;
  if(cmd==='u2-bag'||cmd==='u2-vault'){
   if(!home)return true;
   const k=cmd==='u2-bag'?'inventory':'vault';
   if(k==='vault'&&!npcRebuilt('vault')){
    locked=!locked;renderCargo();return true
   }
   if(k!==modal)panel(k);
   else if(locked){locked=false;renderCargo()}
   return true
  }
  if(cmd==='u2-rebuild'){
   if(home&&locked&&npcUnlockState('vault').ok)openRebuild('vault');
   return true
  }
  if(cmd==='u2-safe'&&modal==='vault'){
   showSafe=!showSafe;
   if(!showSafe&&bagCursor.area==='safe')Object.assign(bagCursor,{area:'bag',x:0,y:bagPage*PAGE_ROWS});
   lastPick=0;renderCargo();return true
  }
  if(cmd==='u2-cancel'){
   bagCursor.carry=null;locked=false;status('已取消');renderCargo();return true
  }
  return false
 }
 function cycleArea(){
  if(!showSafe||U2Vault.searching())return false;
  const held=bagCursor.carry;
  const order=['vault','bag','safe'].filter(a=>!held||
    (routeAllowed(held.o,gridMeta(a).items)&&(a!=='safe'||canCarryInSafe(held.o))));
  const area=order[(order.indexOf(bagCursor.area)+1)%order.length];
  Object.assign(bagCursor,{area,x:0,y:area==='bag'?bagPage*PAGE_ROWS:area==='vault'?vaultPage*PAGE_ROWS:0,scrollPending:true});
  if(held&&area==='safe'){
   const current=shape(held.o,held.turn);
   if(current.w>exCargoSafeWidth()||current.h>safeRows())held.turn=!held.turn
  }
  syncCursorSelection();renderCargo();return true
 }
 function safeHTML(){
  const rows=safeRows(),w=exCargoSafeWidth(),bank=modal==='vault';
  const price=safeUpgradeCost();
  const expand=home&&!bank&&safe.level<1?cargoBtn(price?'扩容 · '+Econ.format(price)+' 金':'免费扩容',exEnabled()?'goInsure':'upgradeSafe',campGold()<price):
    home&&exEnabled()&&(bank||safe.level===1)?cargoBtn('巴顿'+(services.salvageMail?.length?' · 旧邮件 '+services.salvageMail.length:safe.level<2?' · 扩容':''),'goInsure'):
    home&&bank&&!exEnabled()&&(chronicle?.bossKills||services.salvageMail?.length||services.insuredIds?.length)?cargoBtn('投保与打捞','goInsure'):'';
  const title='保险匣 '+capacity(safe.items,w*rows);
  const label=bank?'<button type="button" aria-expanded="'+showSafe+'" data-cmd="u2-safe">'+title+(showSafe?'  ▴':'  ▾')+'</button>':'<strong>守夜保险匣</strong>';
  return '<section class="u2-safe'+(safeOpen()?' expanded':'')+'"><div>'+label+
   (safeOpen()?'<small>阵亡保留</small>':'')+'</div>'+
   (safeOpen()?gridHTML(safe.items,w,rows,'safeGrid'):'')+expand+'</section>'
 }
 function grid(bank){
  const w=bank?VW:BW,h=bank?vaultRows():BH,items=bank?vault.items:p.bag;
  const bar=bank?pageBarHTML('vault',vaultPage,vaultPages()):pageBarHTML('bag',bagPage,bagPages());
  const results=bank&&U2Vault.results();
  let tools='';
  if(bank){
   const price=goldExpansionCost('vault');
   const expand=price?cargoBtn('扩容 '+VW*vaultRules.addRows+' 格 · '+Econ.format(price)+' 金','upgradeVault'):vault.level<VAULT_MAX_LEVEL?cargoBtn('藏品扩仓 · Lv.'+(vault.level+1),'openExpandVault'):cargoBtn('容量已满级','upgradeVault',true);
   tools=cargoBtn('整理仓库','arrangeVault')+expand;
  }else{
   tools=cargoBtn('整理背包','sort')+cargoBtn('转向','turn',!selected||selected.w===selected.h||p.gear.includes(selected)||bagCursor.area==='uvResults');
   if(modal==='vault')tools+=U2Vault.storeButtons();
   else if(home&&BH>=8&&BH<BAG_MAX_ROWS)tools+=cargoBtn('藏品扩包','openExpandBag')
  }
  return '<section class="u2-field '+(bank?'u2-vault':'u2-pack')+'"><div class="u2-field-head"><strong>'+(bank?'仓库':'行囊')+'</strong>'+capacity(items,w*h)+
   (results?'':bar)+(bank?U2Vault.findButton():'')+'</div><div class="u2-grid-area">'+
   (results||gridHTML(items,w,h,bank?'vaultGrid':'bagGrid'))+'</div>'+
   '<div class="u2-row">'+tools+'</div>'+
   (bank?(bulkSalvageList('purple').length?'<div class="u2-row">'+cargoBtn('批量拆解','goSalvage')+'</div>':''):
     modal==='vault'?safeHTML():home&&bulkSalvageList('purple').length?'<div class="u2-row">'+cargoBtn('批量拆解','goSalvage')+'</div>':'')+'</section>'
 }
 function page(){
  const bank=modal==='vault',sealed=home&&!bank&&!npcRebuilt('vault'),u=sealed&&npcUnlockState('vault');
  const choose=home?tab('背包','u2-bag',!bank)+tab('仓库','u2-vault',bank,sealed?'title="库房尚未修复"':'')+
    '<button class="u2-tab u2-directory" type="button" data-u2-services>营地服务</button>':'<span class="u2-paused">战斗暂停</span>';
  const pending=bank&&exProfile.pending?.length?cargoBtn('待领 ×'+exProfile.pending.length,'ex-claim',false,true):'';
  const locate=arrival&&findById(arrival.id)?cargoBtn('定位','u2-locate'):'';
  const hint=bagCursor.carry?cargoBtn('取消抓取','u2-cancel'):'';
  const empty=selected?'':bank?'选中物品后可存取':'选中物品查看详情';
  return '<header class="u2-top"><nav>'+choose+'</nav>'+heading(bank?'守夜库房':'随行背包')+
   '<div class="u2-money">'+pending+purseHTML(home&&npcRebuilt('vault'))+closeButton()+'</div></header>'+
   '<div class="u2-layout">'+(bank?grid(true):'<div class="u2-left"><div class="u2-person">'+U2Gear.left()+'</div>'+safeHTML()+'</div>')+
   grid(false)+'<div class="u2-aside">'+U2Gear.right()+'</div></div>'+
   '<footer class="u2-foot"><span id="feedback" role="status" class="'+(errorMsg?'bad':'')+'">'+escape(message||empty)+'</span>'+locate+'<span class="u2-hints">'+hint+'</span></footer>'+
   (locked&&sealed?'<div class="u2-locknote" role="status">库房尚未修复　'+(u.ok?cargoBtn('前往重建','u2-rebuild'):escape(u.hint))+cargoBtn('返回','u2-bag')+'</div>':'')+
   (bank?U2Vault.morePanel():'')
 }
 // renderCargo maps keyboard labels in the full panel. Set the actual input
 // hints afterwards so remapping keyboard B or X cannot rename a pad button.
 function hints(){
  const pane=el('panel'),pad=U2UI.device()==='pad',keys=U2UI.device()==='keys';
  if(!active()||!pane.classList.contains('u2-bag'))return;
  const back=pane.querySelector('.u2-close'),guide=pane.querySelector('.u2-hints');
  if(!back||!guide)return;
  const label=U2Camp.returnService()?'返回目录':home?'返回营地':'继续探索';
  const kbd=back.querySelector('kbd');
  if(pad&&kbd)kbd.textContent='B';
  back.lastChild.textContent=label;back.setAttribute('aria-label',label);
  if(bagCursor.carry)return;
  const list=bagCursor.area==='uvResults',bank=modal==='vault';
  const sort=bank&&(bagCursor.area==='vault'||list)?'arrangeVault':'sort';
  for(const cmd of ['sort','arrangeVault','turn']){
   const b=pane.querySelector('[data-cmd="'+cmd+'"]');
   if(!b)continue;
   b.dataset.label??=b.textContent;
   const show=cmd==='turn'?!list:cmd===sort;
   const key=pad?(cmd==='turn'?'Y':'RT'):keys?keyName(cmd==='turn'?'KeyR':'KeyT'):'';
   b.textContent=b.dataset.label+(show&&key?' '+key:'')
  }
  const quick=bank?(bagCursor.area==='safe'?'取回':'存取'):'快捷';
  const hint=pane.querySelector('.uv-types')?(pad?'方向键选武器　A 确定　B 返回':keys?'方向键选武器　Enter 确定　Esc 返回':'点选武器类型'):
   list?(pad?'方向键选物　A 定位　X 取回　B 返回格区':keys?'↑ ↓ 选物　Enter 定位　F 取回　Esc 返回格区':'点选比较 · 双击取回 · 定位回到格区'):
   pad?'左摇杆选物　X '+quick+'　右摇杆选按钮':keys?'WASD 选格　空格抓取　F '+quick+'　Tab 切栏　F2 按钮':'点选物品后可拖放或点空格移动';
  guide.textContent=keys?keyText(hint):hint
 }
 function mount(){
  hints();
  U2Gear.mount();
  if(arrival){
   const n=el('panel').querySelector('.board [data-item="'+arrival.id+'"]');if(n)n.classList.add('u2-arrival')
  }
  if(focused&&!el('panel').contains(gpState.focusEl))blur()
 }
 const dirs={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]};
 function input(action){
  if(!action||drag)return false;
  if(locked&&action==='back'){locked=false;renderCargo();return true}
  if(focused){
   const scope=el('panel').querySelector('.u2-locknote')||el('panel');
   if(action==='ok'){
    const btn=gpState.focusEl;blur();
    if(btn?.isConnected&&!btn.disabled)btn.click()
   }else if(action==='back'||action==='focus')blur();
   else if(dirs[action])U2UI.moveFocus(scope,...dirs[action]);
   else if(action==='tab'){
    const all=U2UI.actions(scope);U2UI.focus(all[(all.indexOf(gpState.focusEl)+1)%all.length])
   }
   return true
  }
  if(modal==='vault'&&U2Vault.input(action))return true;
  if(bagCursor.carry)return false;
  const atTop=bagCursor.area==='uvResults'||(bagCursor.area==='bag'||bagCursor.area==='vault')&&!bagCursor.y;
  if(action==='focus'||action==='up'&&atTop||locked&&action==='ok'){
   const node=el('panel').querySelector('.u2-locknote button:enabled')||
    el('panel').querySelector(action==='up'?'.u2-top [aria-pressed="true"]':'.u2-aside button:enabled:not([hidden])');
   const buttons=U2UI.actions(el('panel'));
   focused=true;U2UI.focus(buttons.includes(node)?node:buttons[0]);return true
  }
  if(action==='safe'&&modal==='vault'&&showSafe&&selected){
   if(safe.items.includes(selected))window.command('fromSafe');
   else if(p.bag.includes(selected))window.command('toSafe');
   else status('请先将仓库物品取到背包');
   return true
  }
  return false
 }
 const mapping={KeyA:'left',KeyD:'right',KeyW:'up',KeyS:'down',ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',
  Enter:'ok',Space:'ok',KeyB:'back',Escape:'back',Tab:'tab',KeyF:'quick',KeyU:'safe',KeyL:'lock',KeyR:'rotate',KeyT:'sort',F2:'focus'};
 function key(e,code){
  const a=mapping[code]||mapping[e.code];
  if(e.repeat&&!dirs[a])return true;
  if(a&&input(a))return true;
  return !!el('panel').querySelector('.uv-sheet')
 }
 function pad(g,just,fire,dx,dy,now){
  const rx=g.axes[2]||0,ry=g.axes[3]||0;
  const dir=(x,y)=>abs(x)>abs(y)?(x>0?'right':'left'):(y>0?'down':'up');
  const stick=max(abs(rx),abs(ry))>.62;
  if(!stick)nextStick=0;
  if(stick&&now>=nextStick&&!bagCursor.carry){
   nextStick=now+225;
   return input(focused?dir(rx,ry):'focus')
  }
  const a=just(1)||just(9)||just(11)?'back':just(0)?'ok':just(2)?'quick':just(3)?'rotate':just(5)?'tab':just(6)?'safe':just(7)?'sort':just(10)?'lock':fire?dir(dx,dy):'';
  return input(a)||focused||!!el('panel').querySelector('.uv-sheet')
 }
 document.addEventListener('pointerdown',()=>{if(focused)blur()},true);
 return {page,mount,hints,active,beforePanel,restore,close,command,arrived,routeAllowed,safeOpen,safeCommand,cycleArea,key,pad}
})();
