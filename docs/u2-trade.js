'use strict';
// Common camp trade surface. A view can inspect inventory but only explicit game commands settle a trade.
const U2Trade=(()=>{
 const active=()=>['merchant','antiquary','alchemy','raven'].includes(modal);
 const esc=s=>U2UI.escape(s),fmt=n=>Econ.format(n);
 const icon=k=>k==='coin'?'<span class="ue-icon ue-coin" aria-hidden="true"></span>':
  '<span class="ue-icon"><span data-sprite="'+esc(k)+'"></span></span>';
 const price=n=>'<span class="ue-price">'+icon('coin')+fmt(n)+'</span>';
 // The four-column sheets are built by scripts/shop-pixels. Aliases apply only to the display.
 const sprites=new Map();
 function sheet(name,keys){
  const cells=keys.split(' '),rows=cells.length/4;
  cells.forEach((key,i)=>sprites.set(key,'<span class="ue-display ue-'+name+'" style="background-size:400% '+(rows*100)+'%;background-position:'+((i%4)*100/3)+'% '+(Math.floor(i/4)*100/(rows-1))+'%"></span>'))
 }
 sheet('wares','home flash dust bottle furyPot ironBalm whetstone compassScroll tomePlague ingot scale token box_weapon box_armor box_rune box_relic');
 sheet('relics','taboo_blood blueprint scroll coreIron frostWood tomeShield nightCore erodeCore ingotRaw fang silk coal ore wax starSand sinew harmonica quill shell blackMail');
 sheet('equipment','sword spear sabre axe helm plate gauntlets greaves pendant ring uCrowMantle boots prismOre membrane slag chimeOre');
 sheet('arsenal','knife arcaneBlade katana tollHammer moonScythe dualRevolvers moonBow abyssGrimoire eclipseStaff arcaneChakram gem leaf tomeAstral tomeBlood tomeMirror hood');
 // Regional and unique gear may share a silhouette, never its identity or stats.
 const silhouettes=new Map();
 for(const [base,variants] of Object.entries({
  helm:'crownHelm ashVisor frostCrown cinderHelm',plate:'mail cinderMail',
  gauntlets:'gloves bloodGrips cinderGrips raiderGloves runicGloves',greaves:'mossGreaves emberTreads ashBoots',boots:'striders galeBoots'
 }))for(const k of variants.split(' '))silhouettes.set(k,base);
 function art(item){
  const k=typeof item==='object'?item.key:item;
  const key=k.startsWith('bp_')?'blueprint':k;
  return '<span class="ue-art" aria-hidden="true">'+(sprites.get(key)||sprites.get(silhouettes.get(k)||family(k))||icon(k))+'</span>'
 }
 // Never offer an unlabelled price while a sheet is still loading or offline.
 const readySheets=new Set(),loads=new Map();
 function labelUntilReady(pane){
  for(const sprite of pane.querySelectorAll('.ue-stock .ue-display')){
   const url=getComputedStyle(sprite).backgroundImage.match(/url\("([^"]+)"\)/)?.[1];
   if(readySheets.has(url))continue;
   const slot=sprite.closest('.ue-stock'),piece=sprite.closest('.ue-piece');
   const caption=document.createElement('span');
   caption.className='ue-loading';
   caption.textContent=slot.getAttribute('aria-label').split(/[　·]/)[0];
   piece.append(caption);
   if(!url)continue;
   if(!loads.has(url)){
    const image=new Image();image.src=url;
    loads.set(url,image.decode().then(()=>readySheets.add(url),()=>false).finally(()=>loads.delete(url)))
   }
   loads.get(url).then(ok=>{if(ok)caption.remove()})
  }
 }
 let pending=null,offsets={},previous='',toolsMode=false;
 function balance(fee){
  const gold=campGold(),short=fee>gold,fromBag=min(p.gold,fee),fromVault=min(gold,fee)-fromBag;
  return '<div class="ue-balance"><div><span>实付</span><b>'+fmt(fee)+' 金</b></div>'+
   '<div><span>可用金币</span><span>'+fmt(gold)+(short?'':' → '+fmt(gold-fee))+'</span></div>'+
   (short?'<div class="ue-short">还差 '+fmt(fee-gold)+' 金</div>':fromVault?'<small>背包 '+fmt(fromBag)+'　仓库 '+fmt(fromVault)+'</small>':'')+'</div>'
 }
 function before(k){
  if(k===modal||k==='merchant'&&modal==='expand'&&expandModal?.back===k)return;
  if(k==='expand'&&modal==='merchant'){
   for(const el of document.querySelectorAll('#panel [data-ue-scroll]'))offsets[el.dataset.ueScroll]=el.scrollTop;
   return
  }
  if(modal==='merchant'&&Econ.active)Econ.cancelSale();
  if(!active()&&!['merchant','antiquary','alchemy','raven'].includes(k))return;
  pending=null;offsets={};previous='';toolsMode=false;
  if(k==='alchemy'||k==='raven')U2Supply.reset?.();
  if(k==='merchant')U2Merchant.reset()
 }
 const identify=b=>b&&['market','cmd','curio','do'].map(k=>b.dataset[k]).find(Boolean);
 const normalBag=()=>modal==='merchant'&&!batch;
 function render(v){
  const pane=el('panel'),group=modal+'-'+(v.page||''),prior=document.activeElement;
  const was=pane.contains(prior),last=identify(prior);
  const restoreTools=toolsMode&&normalBag()&&!!pane.querySelector('[data-expand]');
  if(previous===group)for(const el of pane.querySelectorAll('[data-ue-scroll]'))offsets[el.dataset.ueScroll]=el.scrollTop;
  else offsets={};
  previous=group;
  const service='<button type="button" class="uc-link" data-u2-services>营地服务</button>';
  const back='<button class="uc-link" data-cmd="batchBack" type="button">'+(batch?.review?'返回调整':'退出批卖')+'</button>';
  const bulk=modal==='merchant'&&!!batch;
  if(bulk)toolsMode=false;
  const title='<header class="uc-head"><div>'+(bulk?back:service)+'</div>'+U2UI.heading(v.title)+
   '<div class="uc-context">'+icon('coin')+'<b>'+fmt(campGold())+'</b>'+(bulk?'':U2UI.close())+'</div></header>';
  pane.className='panel u2-trade';pane.dataset.station=modal;pane.dataset.tradePage=v.page||'';
  const tabs='<nav class="ue-tabs" aria-label="'+esc(v.title)+'">'+v.nav+'</nav>';
  let body;
  if(v.scene){
   pane.dataset.scene=v.scene;
   const head=bulk?back:'<button class="ue-shop" data-u2-services type="button" aria-label="营地服务 · '+esc(v.title)+'" title="营地服务"><i aria-hidden="true"></i>'+esc(v.title)+'</button>';
   body='<header class="ue-bar">'+head+tabs+'<div class="ue-wallet">'+price(campGold())+(bulk?'':U2UI.close().replace('关闭</button>','离开</button>'))+'</div></header>'+
    '<div class="ue-grid"><div class="ue-stage">'+(v.left||'')+(v.center||'')+'</div><section class="ue-right">'+v.right+'</section></div>'
  }else{
   delete pane.dataset.scene;
   body=title+tabs+'<div class="ue-grid"><section class="ue-left">'+v.left+'</section><section class="ue-center">'+v.center+'</section><section class="ue-right">'+v.right+'</section></div>'
  }
  pane.innerHTML=body+
   '<footer class="ue-foot"><span role="status" class="'+(v.bad?'bad':v.note?'ue-result':'')+'" id="feedback">'+esc(v.note||v.tip)+'</span>'+
   '<span>'+(gpState.connected?v.pad||'B 返回':mobile?'':v.keys||'Esc 返回')+'</span></footer>';
  pane.scrollTop=0;fillArt(pane);
  if(v.scene)labelUntilReady(pane);
  hud();
  for(const el of pane.querySelectorAll('[data-ue-scroll]'))el.scrollTop=offsets[el.dataset.ueScroll]||0;
  v.mount?.(pane);
  gpClearModalFocus();
  if(restoreTools){enterTools(pane);return}
  const buttons=U2UI.actions(pane),target=v.focus&&pane.querySelector(v.focus);
  if(target||was||gpState.connected&&(!normalBag()||toolsMode)){
   const b=target||buttons.find(b=>identify(b)===last)||pane.querySelector('.ue-tabs .on')||buttons[0];
   if(gpState.connected&&(!normalBag()||toolsMode))gpSetFocus(b);
   if(target||was)b?.focus({preventScroll:true})
  }
 }
 function confirm({title,html,label,commit}){
  if(pending||!active())return;
  const d=document.createElement('dialog');
  d.className='ue-dialog';d.setAttribute('aria-labelledby','ue-title');
  d.innerHTML='<h3 id="ue-title">'+esc(title)+'</h3><div class="ue-check">'+html+'</div><div class="ue-decide">'+
   '<button type="button" class="u2-btn" data-market="ue-cancel">取消</button><button type="button" class="u2-btn primary" data-market="ue-confirm">'+esc(label)+'</button></div>';
  pending={d,commit,station:modal};
  d.addEventListener('cancel',e=>{e.preventDefault();dismiss(false)});
  el('panel').append(d);fillArt(d);d.showModal();U2UI.focus(d.querySelector('[data-market=ue-cancel]'))
 }
 function dismiss(yes){
  const {d,commit,station}=pending;pending=null;d.close();d.remove();gpClearModalFocus();
  if(yes&&station===modal&&home)commit()
 }
 function route(e){
  const b=e.target.closest('#panel [data-market]');
  if(!b||b.disabled||!home||!active())return;
  const k=b.dataset.market;
  if(pending){if(pending.d.contains(b))dismiss(k==='ue-confirm');return}
  if(modal==='merchant')U2Merchant.command(k);
  else if(modal==='alchemy'||modal==='raven')U2Supply.command(k)
 }
 document.addEventListener('click',route);
 function back(){
  if(pending)dismiss(false);
  else if(modal==='merchant'&&batch)saleCommand('batchBack');
  else if(modal==='antiquary'&&U2Curio.collapse?.())return;
  else if((modal==='alchemy'||modal==='raven')&&U2Supply.collapse?.())return;
  else leavePanel()
 }
 function scrollReview(root,dy){
  const list=pending?root.querySelector('.ue-check'):modal==='merchant'&&batch?.review?root.querySelector('.ue-center .umk-list'):normalBag()?root.querySelector('.umk-detail.open'):null;
  if(!dy||!list||list.scrollHeight<=list.clientHeight)return false;
  if(normalBag()&&!pending&&(dy<0?list.scrollTop<=1:list.scrollTop+list.clientHeight>=list.scrollHeight-1))return false;
  list.scrollBy(0,dy*list.clientHeight*.66);return true
 }
 function enterTools(root){
  toolsMode=true;
  U2UI.focus(root.querySelector('[data-cmd=expand]:enabled,[data-cmd=openExpandBag]:enabled,[data-cmd=batch]:enabled')||root.querySelector('.ue-tabs .on'))
 }
 function leaveTools(){
  toolsMode=false;gpClearModalFocus();
  if(el('panel').contains(document.activeElement))document.activeElement.blur()
 }
 function moveFocus(root,dx,dy){
  if(!pending&&(modal==='alchemy'||modal==='raven')&&U2Supply.move?.(root,dx,dy))return;
  U2UI.moveFocus(root,dx,dy)
 }
 function key(e){
  if(!active())return false;
  const code=e.code,root=pending?.d||el('panel');
  if(!pending&&normalBag()){
   if(code==='Escape'&&U2Merchant.collapse?.()){leaveTools();return true}
   if(code==='Tab'&&e.shiftKey&&!e.repeat&&!drag&&!bagCursor.carry){
    if(toolsMode)leaveTools();else enterTools(root);return true
   }
   if(!toolsMode){
    if(code==='Tab'&&!e.repeat&&!drag&&!bagCursor.carry){U2Merchant.switchSide();return true}
    if(!drag&&bagCursor.area==='shop'&&['ArrowRight','KeyD'].includes(logicalKey(code))){
     if(!U2Merchant.move(1,0))enterTools(root);
     return true
    }
    return false
   }
   if(code==='Escape'){leaveTools();return true}
  }
  if(['Escape','KeyG'].includes(logicalKey(code))||batch&&code==='KeyB'){
   if(!e.repeat)back();return true
  }
  const buttons=U2UI.actions(root),at=buttons.indexOf(document.activeElement);
  if(code==='Tab'){
   buttons[(at<0?0:at+(e.shiftKey?-1:1)+buttons.length)%buttons.length]?.focus();return true
  }
  if(code.startsWith('Arrow')){
   const dy=(code==='ArrowDown')-(code==='ArrowUp');
   if(!scrollReview(root,dy)){gpState.focusEl=buttons[at];moveFocus(root,(code==='ArrowRight')-(code==='ArrowLeft'),dy)}
   return true
  }
  if(code==='Enter'||code==='Space'){if(!e.repeat)buttons[at]?.click();return true}
  return !!pending||!!batch
 }
 function pad(just,fire,dx,dy){
  if(!active())return false;
  const root=pending?.d||el('panel');
  if(normalBag()&&!pending){
   if(just(1)&&U2Merchant.collapse?.()){leaveTools();return true}
   if(!drag&&!bagCursor.carry&&(just(4)||just(5))){leaveTools();U2Merchant.switchSide();return true}
   if(!toolsMode){
    if(!drag&&bagCursor.area==='shop'&&fire){
     if(!U2Merchant.move(dx,dy)&&dx>0)enterTools(root);
     return true
    }
    const edge=selected?selected.gx+selected.w>=BW:bagCursor.x===BW-1;
    if(!drag&&!bagCursor.carry&&edge&&fire&&dx>0){enterTools(root);return true}
    return false
   }
   if(just(1)){leaveTools();return true}
  }
  if(just(1)||just(9)||just(11)){back();return true}
  const tabs=[...root.querySelectorAll('.ue-tabs button.u2-tab:enabled')];
  if(tabs.length>1&&(just(4)||just(5))){
   const at=tabs.findIndex(b=>b.classList.contains('on'));
   tabs[(at+tabs.length+(just(4)?-1:1))%tabs.length].click();return true
  }
  if(!root.contains(gpState.focusEl))gpSetFocus(root.querySelector('.ue-tabs .on')||U2UI.actions(root)[0]);
  // Never activate a newly focused payment action on the same input sample.
  if(fire){
   if(!scrollReview(root,dy))moveFocus(root,dx,dy);
   return true
  }
  if(just(0))gpState.focusEl?.click();
  return true
 }
 return {icon,art,price,balance,before,render,confirm,key,pad}
})();
