'use strict';
// The editable objects are the real HUD controls. Only the toolbar lives
// outside #panel. Keep its focus local while the game owns draftPads.
const U2Layout=(()=>{
 const tools=()=>el('layoutStudio');
 const actions=()=>[...tools().querySelectorAll('button,input')].filter(n=>!n.disabled&&n.clientWidth&&n.clientHeight);
 function selectPad(e){
  if(e.target.closest('[data-pad]'))focus(tools())
 }
 function open(){
  const root=tools();
  root.tabIndex=-1;
  root.focus({preventScroll:true});
  stage.addEventListener('pointerdown',selectPad,true);
  el('padItem').setAttribute('aria-live','polite');
  el('padAdvice').title='方向键微调位置，按住 Shift 加大步幅。方括号切换按键。';
  if(gpState.connected)focus(el('padSize'))
 }
 function close(){
  stage.removeEventListener('pointerdown',selectPad,true);
  if(tools().contains(document.activeElement))document.activeElement.blur()
 }
 function focus(node){
  if(node)node.focus({preventScroll:true})
 }
 function cycle(step){
  choosePad(padIds[(padIds.indexOf(padFocus)+step+padIds.length)%padIds.length])
 }
 function stepTool(step){
  const all=actions(),i=all.indexOf(document.activeElement);
  focus(i<0?(step>0?all[0]:all.at(-1)):all[(i+step+all.length)%all.length])
 }
 function key(e){
  if(!draftPads||e.ctrlKey||e.metaKey||e.altKey)return false;
  if(e.code==='Tab'){stepTool(e.shiftKey?-1:1);return true}
  if(e.code==='BracketLeft'||e.code==='BracketRight'){
   if(!padDrag)cycle(e.code==='BracketLeft'?-1:1);
   return true
  }
  if(e.target?.type==='range')return false;
  const dx=Number(e.code==='ArrowRight')-Number(e.code==='ArrowLeft');
  const dy=Number(e.code==='ArrowDown')-Number(e.code==='ArrowUp');
  if(!dx&&!dy)return false;
  if(!padDrag){
   const q=boxes[padFocus],step=e.shiftKey?8:1;
   moveFree(boundPad({...q,x:q.x+dx*step,y:q.y+dy*step},lastPadView))
  }
  return true
 }
 function pad(just,fire,dx,dy){
  if(modal!=='pads'||!draftPads)return false;
  const cur=document.activeElement;
  if(just(1)||just(9))closePads(false);
  else if(padDrag)return true;
  else if(just(4)||just(5))cycle(just(4)?-1:1);
  else if(!tools().contains(cur)||cur===tools())focus(el('padSize'));
  else if(just(0)&&cur.matches('button'))cur.click();
  else if(fire){
   if(dx&&cur.type==='range'){
    if(dx<0)cur.stepDown();else cur.stepUp();
    cur.dispatchEvent(new Event('input',{bubbles:true}))
   }else if(dx||dy)stepTool(dx||dy)
  }
  return true
 }
 return {open,close,key,pad}
})();
