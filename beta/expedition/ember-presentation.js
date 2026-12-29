'use strict';
// A reveal belongs to a visible slot. A ceremony belongs to a committed
// settlement. Neither animation changes inventory, clocks or the save.
let emberReveal=null,emberShow=null,emberFocus=null,emberFocusAt=0;
const emberHeld=new Set();
const exHeartText=k=>DB.byCode('ui_text','m7_'+k).zh;
const exHeartReduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const exHeartPlaying=()=>!!emberShow;
function exHeartValue(){return Econ.format(Econ.meta(EX_EMBER_HEART_KEY).relic.unitGold)}
function exHeartTitleChoice(){
 if(exRetry||!exHeartHonored())return '';
 const title=exHeartText('title'),equipped=exHeartWearsTitle();
 return '<div class="note" style="background:#39101e;border:1px solid #ab7348;color:#ffda84;padding:.3cqw">'+
  catalog[EX_EMBER_HEART_KEY][1]+' · '+title+'　'+
  button(equipped?'卸下头衔':'佩戴「'+title+'」','achTitle-'+EX_EMBER_HEART_KEY)+'</div>'
}
// Logical 640×360 coordinates. Keep the silhouette separate from the hero
// and lift it out of captions that have already claimed screen space.
function exHeartDrawTitle(z,px,py,labels){
 const x=Math.round(Math.max(37,Math.min(603,px)));
 let y=Math.round(py)-94;
 while(y>=67&&labels.some(r=>Math.abs(r.cx-x)<38+r.w/2&&Math.abs(r.cy-y-12)<13+r.h/2))y-=2;
 if(y<67)return;
 let plate=exHeartDrawTitle.plate;
 if(!plate){
  plate=surface(73,24);
  const g=plate.getContext('2d');
  function box(x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h)}
  // Leave the hero's existing animated pointer and plume fully visible.
  for(let row=0;row<24;row++){
   const d=Math.min(row,23-row),inset=12-d;
   box(inset,row,73-2*inset,1,'#21081b');
   if(d>0)box(inset+1,row,71-2*inset,1,row<12?'#ffdf68':'#d89136');
   if(d>1)box(inset+3,row,67-2*inset,1,row<12?'#9b0e28':'#690d22');
   if(d>2)box(inset+5,row,63-2*inset,1,row<12?'#740a26':'#4d1021')
  }
  for(const xx of [7,65]){
   box(xx-2,11,5,2,'#f8b92f');box(xx-1,10,3,4,'#ffdc62');box(xx,11,1,2,'#fff8a0')
  }
  g.textAlign='center';g.font='bold 14px "Microsoft YaHei",sans-serif';
  g.fillStyle='#33051a';g.fillText(exHeartText('title'),36,18,44);
  g.fillStyle='#ffe882';g.fillText(exHeartText('title'),36,17,44);
  exHeartDrawTitle.plate=plate
 }
 z.save();z.imageSmoothingEnabled=false;z.drawImage(plate,x-36,y);z.restore()
}
function exHeartDrawIcon(ctx,t=0){
 if(typeof exHeartIcon==='function'){
  try{exHeartIcon(ctx,t);return}catch{}
 }
 // Offline fallback when an optional art file did not arrive.
 ctx.save();ctx.fillStyle='#200f20';ctx.fillRect(0,0,32,32);
 ctx.fillStyle='#c5203b';
 for(let y=2;y<=30;y++){const n=Math.floor((14-Math.abs(16-y))*.67);ctx.fillRect(16-n,y,1+2*n,1)}
 ctx.fillStyle='#ff6748';ctx.fillRect(12,12,9,9);ctx.fillStyle='#ffda69';
 for(let x=3;x<30;x++)ctx.fillRect(x,27-(x>>1),1,2);
 ctx.restore()
}
function exHeartReset(){
 if(emberReveal){emberReveal.node.remove();emberReveal=null}
 if(emberShow)exHeartDismiss(false);
 emberFocus=null
}
function exHeartReveal(box,o){
 if(emberReveal)emberReveal.node.remove();
 const node=document.createElement('div'),cv=surface(96,96),text=document.createElement('div');
 node.id='emberHeartReveal';node.setAttribute('role','status');
 text.innerHTML='<b></b> <strong></strong><small></small>';
 text.firstElementChild.textContent=exHeartText('discover');
 text.querySelector('strong').textContent=catalog[o.key][1];
 text.lastElementChild.textContent=exHeartValue();
 node.append(cv,text);stage.append(node);
 emberReveal={box,o,node,cv,at:performance.now(),reduced:exHeartReduced(),last:-1}
}
function exHeartRevealFrame(now){
 const r=emberReveal,t=(now-r.at)/1000;
 if(t>=1.5||modal||home||!r.box.items.includes(r.o)||exSearchState!==r.box){
  r.node.remove();emberReveal=null;return
 }
 if(t<0||r.last===Math.floor(t*30))return;
 r.last=Math.floor(t*30);
 const target=exScan.hidden?null:exScan.querySelector('#exScanGrid .known[data-item="'+r.o.id+'"]');
 const alpha=Math.max(0,Math.min(1,(1.5-t)*4));
 r.node.style.opacity=alpha;
 r.cv.hidden=!target||r.reduced||typeof exHeartBurst!=='function';
 if(!r.cv.hidden){
  // The scan dock translates vertically. Map its centre through the same
  // rotated coordinate system as the mobile controls.
  const b=target.getBoundingClientRect(),w=target.offsetWidth,h=target.offsetHeight;
  const {x,y}=padPoint({clientX:b.left+b.width/2,clientY:b.top+b.height/2});
  Object.assign(r.cv.style,{width:3*w+'px',height:3*h+'px',left:x-1.5*w+'px',top:y-1.5*h+'px'});
  const ctx=r.cv.getContext('2d');ctx.clearRect(0,0,96,96);
  try{exHeartBurst(ctx,t)}catch{r.cv.hidden=true}
 }
}
function exHeartDismiss(restore=true){
 const show=emberShow;if(!show)return;
 emberShow=null;show.node.remove();
 show.veil.inert=show.inert;
 if(restore&&show.focus?.isConnected)show.focus.focus({preventScroll:true})
}
function exHeartSkipHint(pad){
 if(!emberShow)return;
 const label=(pad?'A　':mobile?'':'Esc　')+exHeartText('skip');
 if(emberShow.btn.textContent!==label)emberShow.btn.textContent=label
}
// The caller owns the underlying panel. Replay can use this same renderer.
function exHeartPlay(){
 if(emberShow||exRetry||(!home&&modal!=='gallery')||!exProfile?.emberHeart||!exHeartHonored())return false;
 exHeartReset();
 const node=document.createElement('div'),cv=surface(384,216),veil=el('veil');
 node.id='emberHeartShow';node.setAttribute('role','dialog');node.setAttribute('aria-modal','true');
 node.setAttribute('aria-label',catalog[EX_EMBER_HEART_KEY][1]);
 node.innerHTML='<div class="emberInscription"><strong></strong><span></span><b></b></div><button type="button"></button>';
 node.querySelector('strong').textContent=catalog[EX_EMBER_HEART_KEY][1];
 node.querySelector('span').textContent=exHeartText('caption');
 node.querySelector('b').textContent=exHeartValue()+' 金';
 const btn=node.querySelector('button');
 node.prepend(cv);
 const info=emberShow={node,cv,btn,veil,focus:document.activeElement,inert:veil.inert,
  reduced:exHeartReduced(),at:performance.now(),last:-1};
 try{
  stage.append(node);veil.inert=true;
  exHeartSkipHint(gpState.connected);resetInput();
  btn.addEventListener('click',e=>{e.stopPropagation();exHeartDismiss()});
  node.addEventListener('pointerdown',e=>e.stopPropagation());
  node.addEventListener('pointerup',e=>e.stopPropagation());
  btn.focus({preventScroll:true});
  exHeartShowFrame(info.at);return true
 }catch(error){
  exHeartDismiss();console.warn('烬月之心演出已跳过',error);return false
 }
}
function exHeartShowFrame(now){
 const s=emberShow,t=Math.max(0,(now-s.at)/1000);
 if(t>=5){exHeartDismiss();return}
 if(s.static||s.last===Math.floor(t*24))return;
 s.last=Math.floor(t*24);
 const play=s.reduced?3:t;
 try{
  const aspect=stage.clientWidth&&stage.clientHeight?stage.clientHeight*16/(stage.clientWidth*9):1;
  exHeartScene(s.cv.getContext('2d'),play,aspect);
  s.node.style.setProperty('--title',Math.min(1,Math.max(0,(play-1)*3)));
  s.node.style.setProperty('--inscription',Math.min(1,Math.max(0,(play-1.4)*3)));
  if(s.reduced)s.static=true
 }catch{
  s.static=true;s.cv.width=s.cv.height=32;s.node.classList.add('emberStill');
  s.node.style.setProperty('--title',1);s.node.style.setProperty('--inscription',1);
  exHeartDrawIcon(s.cv.getContext('2d'))
 }
}
function exHeartFrame(now){
 if(emberShow)exHeartShowFrame(now);
 if(emberReveal)exHeartRevealFrame(now);
 if(now-emberFocusAt<90||(!modal&&!emberFocus&&!exSearchState))return;
 emberFocusAt=now;
 if(!emberFocus&&!stage.getElementsByClassName('emberHeartIcon').length)return;
 const next=emberShow?null:stage.querySelector('.tile:is(:hover,.picked,.kbFocus,.gpFocus) canvas.emberHeartIcon');
 if(emberFocus&&emberFocus!==next&&emberFocus.isConnected)exHeartDrawIcon(emberFocus.getContext('2d'));
 emberFocus=next;
 if(next&&!exHeartReduced())exHeartDrawIcon(next.getContext('2d'),now/1000)
}
function exHeartGamepad(cur,just){
 if(!emberShow)return false;
 if(cur.some(Boolean))exHeartSkipHint(true);
 if(just(0)||just(1)||just(9))exHeartDismiss();
 return true
}
// Consume the complete press (including auto-repeat) before other shortcuts.
window.addEventListener('keydown',e=>{
 if(!emberShow&&!emberHeld.has(e.code))return;
 e.preventDefault();e.stopImmediatePropagation();emberHeld.add(e.code);
 if(!emberShow)return;
 exHeartSkipHint(false);
 if(!e.repeat&&['Escape','Enter','Space','NumpadEnter'].includes(e.code))exHeartDismiss()
},true);
window.addEventListener('keyup',e=>{
 if(emberHeld.delete(e.code)){e.preventDefault();e.stopImmediatePropagation()}
},true);
window.addEventListener('blur',()=>emberHeld.clear());
