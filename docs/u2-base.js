'use strict';
// Shared presentation helpers. These own focus and markup only, never save data.
const U2UI=(()=>{
 const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const seal='<svg class="u2-seal" aria-hidden="true" viewBox="0 0 168 20" fill="currentColor"><path d="M0 10h58v1H0zm110 0h58v1h-58zM44 8h2v5h-2zm78 0h2v5h-2zM84 1a9 9 0 100 18c-9-3-9-15 0-18Z"/><path d="M85 1a9 9 0 010 18q13-8 0-18" fill="#c73645"/></svg>';
 function heading(label){return '<div class="u2-heading">'+seal+'<h2>'+escape(label)+'</h2></div>'}
 function tab(label,cmd,active=false,extra=''){
  return '<button type="button" class="u2-tab'+(active?' on':'')+'" aria-pressed="'+active+'" data-cmd="'+cmd+'" '+extra+'>'+label+'</button>'
 }
 // The most recent device can change while a receipt, a text field or a drag
 // is open. Refresh labels in place, without rebuilding or refocusing the view.
 let lastInput='',connected=false;
 const device=()=>lastInput&&connected===gpState.connected?lastInput:gpState.connected?'pad':mobile?'touch':'keys';
 function hint(keys,pad,touch='',tag='span'){
  const current={keys,pad,touch}[device()];
  return '<'+tag+' data-u-keys="'+escape(keys)+'" data-u-pad="'+escape(pad)+'" data-u-touch="'+escape(touch)+'"'+
   (current?'':' hidden')+'>'+escape(current)+'</'+tag+'>'
 }
 const shortcut=(key='Esc',pad='B')=>hint(key,pad,'','kbd');
 function input(mode){
  if(lastInput===mode&&connected===gpState.connected)return;
  lastInput=mode;connected=gpState.connected;
  const root=el('panel');
  if(!root||el('veil').hidden)return;
  for(const n of root.querySelectorAll('[data-u-keys]')){
   const v=n.getAttribute('data-u-'+mode);
   n.hidden=!v;n.textContent=v
  }
  if(root.classList.contains('u2-bag'))U2Bag.hints()
 }
 window.addEventListener('keydown',e=>{if(!e.isComposing)input('keys')},true);
 window.addEventListener('pointerdown',e=>input(e.pointerType==='touch'?'touch':'keys'),true);
 function close(label='关闭'){
  return '<button class="u2-close" type="button" data-do="back" aria-label="'+escape(label)+'">'+shortcut()+escape(label)+'</button>'
 }
 // Work with the existing grid controller. Enter the surrounding action row
 // explicitly so that moving its focus cannot change the item being inspected.
 function actions(root){
  return [...root.querySelectorAll('button:not(:disabled)')].filter(b=>b.clientWidth&&b.clientHeight&&!b.closest('[hidden],[inert]'))
 }
 function focus(b){
  if(!b)return;
  gpSetFocus(b);b.focus({preventScroll:true})
 }
 function moveFocus(root,dx,dy){
  const all=actions(root),current=all.indexOf(gpState.focusEl);
  if(current===-1)return focus(all[0]);
  const rects=all.map(n=>n.getBoundingClientRect()),r=rects[current];
  let minScore=Infinity,next;
  for(const [i,box] of rects.entries()){
   const x=(box.left+box.right-r.left-r.right)/2,y=(box.top+box.bottom-r.top-r.bottom)/2;
   const along=dx?x*dx:y*dy,across=Math.abs(dx?y:x);
   if(along<4)continue;
   const score=along+across*2.7;
   if(score<minScore){minScore=score;next=all[i]}
  }
  focus(next||all[(current+(dx+dy>0?1:-1)+all.length)%all.length])
 }
 return {escape,heading,tab,close,actions,focus,moveFocus,device,hint,shortcut,input}
})();
