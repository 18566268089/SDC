'use strict';
// Common camp trade surface. A view can inspect inventory but only explicit game commands settle a trade.
const U2Trade=(()=>{
 const active=()=>['merchant','antiquary','alchemy','raven'].includes(modal);
 const esc=s=>U2UI.escape(s),fmt=n=>Econ.format(n);
 const icon=k=>'<span class="ue-icon"><span data-sprite="'+esc(k)+'"></span></span>';
 let pending=null,offsets={},previous='',toolsMode=false;
 function balance(fee){
  const gold=campGold(),short=fee>gold,fromBag=min(p.gold,fee),fromVault=min(gold,fee)-fromBag;
  return '<div class="ue-balance"><div><span>实付</span><b>'+fmt(fee)+' 金</b></div>'+
   '<div><span>可用金币</span><span>'+fmt(gold)+(short?'':' → '+fmt(gold-fee))+'</span></div>'+
   (short?'<div class="ue-short">还差 '+fmt(fee-gold)+' 金</div>':fromVault?'<small>背包 '+fmt(fromBag)+'　仓库 '+fmt(fromVault)+'</small>':'')+'</div>'
 }
 function before(k){
  if(k===modal)return;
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
  pane.innerHTML=title+'<nav class="ue-tabs" aria-label="'+esc(v.title)+'">'+v.nav+'</nav>'+
   '<div class="ue-grid"><section class="ue-left">'+v.left+'</section><section class="ue-center">'+v.center+'</section><section class="ue-right">'+v.right+'</section></div>'+
   '<footer class="ue-foot"><span role="status" class="'+(v.bad?'bad':v.note?'ue-result':'')+'" id="feedback">'+esc(v.note||v.tip)+'</span>'+
   '<span>'+(gpState.connected?v.pad||'B 返回':mobile?'':v.keys||'Esc 返回')+'</span></footer>';
  pane.scrollTop=0;fillArt(pane);hud();
  for(const el of pane.querySelectorAll('[data-ue-scroll]'))el.scrollTop=offsets[el.dataset.ueScroll]||0;
  v.mount?.(pane);
  gpClearModalFocus();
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
  else leavePanel()
 }
 function scrollReview(root,dy){
  const list=pending?root.querySelector('.ue-check'):modal==='merchant'&&batch?.review?root.querySelector('.ue-center .umk-list'):null;
  if(!dy||!list||list.scrollHeight<=list.clientHeight)return false;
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
 function key(e){
  if(!active())return false;
  const code=e.code,root=pending?.d||el('panel');
  if(!pending&&normalBag()){
   if(code==='Tab'&&e.shiftKey&&!e.repeat&&!drag&&!bagCursor.carry){
    if(toolsMode)leaveTools();else enterTools(root);return true
   }
   if(!toolsMode){
    if(code==='Tab'&&!e.repeat&&!drag&&!bagCursor.carry){U2Merchant.switchSide();return true}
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
   if(!scrollReview(root,dy)){gpState.focusEl=buttons[at];U2UI.moveFocus(root,(code==='ArrowRight')-(code==='ArrowLeft'),dy)}
   return true
  }
  if(code==='Enter'||code==='Space'){if(!e.repeat)buttons[at]?.click();return true}
  return !!pending||!!batch
 }
 function pad(just,fire,dx,dy){
  if(!active())return false;
  const root=pending?.d||el('panel');
  if(normalBag()&&!pending){
   if(!drag&&!bagCursor.carry&&(just(4)||just(5))){leaveTools();U2Merchant.switchSide();return true}
   if(!toolsMode){
    const edge=bagCursor.area==='shop'||(selected?selected.gx+selected.w>=BW:bagCursor.x===BW-1);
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
  if(fire&&!scrollReview(root,dy))U2UI.moveFocus(root,dx,dy);
  if(just(0))gpState.focusEl?.click();
  return true
 }
 return {icon,balance,before,render,confirm,key,pad}
})();
