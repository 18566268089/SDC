'use strict';
// U2-T. Receipts describe the original delivery. Relic events only carry a
// catalogue key, so show the current known copies separately from the find.
const U2Finds=(()=>{
 const esc=s=>U2UI.escape(s);
 const sprite=k=>'<span class="ut-sprite" aria-hidden="true"><span data-sprite="'+esc(k)+'"></span></span>';
 const still=()=>!audioSettings.motion||gfxSettings.quality==='low'||matchMedia('(prefers-reduced-motion: reduce)').matches;
 function unlock(box,keys,receipt,duration){
  const many=keys.length>3,counts=new Map();
  const items=keys.map(k=>{
   const weapon=receipt.get(k),plan=receipt.get('bp_'+k);
   for(const dest of [weapon,plan])counts.set(dest,(counts.get(dest)||0)+1);
   const label='<span data-weapon="'+esc(k)+'">'+sprite(k)+'<b>'+esc(weaponFamilies[k].name)+'</b></span>';
   if(many||keys.length===1)return label;
   const places=weapon===plan?'武器与图纸 · '+weapon:'武器 · '+weapon+'　图纸 · '+plan;
   return '<div class="ut-pair">'+label+'<span>'+esc(places)+'</span></div>'
  }).join('');
  const title='<strong>解锁进阶武器</strong>';
  const pending=counts.has('待领')?'<small>腾出空间后，'+(home?'':'回营')+'打开背包或仓库补领</small>':'';
  box.classList.toggle('ut-many',many);
  if(keys.length===1||many){
   const locations=many?'武器与图纸　'+[...counts].map(([place,n])=>place+' '+n+' 件').join('　'):
    '精良武器 · '+receipt.get(keys[0])+'　铁匠图纸 · '+receipt.get('bp_'+keys[0]);
   box.innerHTML='<div class="ut-gifts">'+title+items+'</div><div class="ut-destination">'+esc(locations)+pending+'</div>'
  }else box.innerHTML=title+'<div class="ut-destination">'+items+pending+'</div>';
  fillArt(box);box.hidden=false;
  for(const anim of box.getAnimations())anim.cancel();
  if(!still())box.animate([{opacity:0},{opacity:1,offset:.08},{opacity:1,offset:.9},{opacity:0}],duration)
 }
 function copies(k){
  const places=new Map();
  for(const {o,where} of findRelicCopies(k))places.set(where,(places.get(where)||0)+o.count);
  const names={bag:'行囊',vault:'仓库',safe:'保险匣'};
  return places.size?'当前持有　'+[...places].map(([where,n])=>names[where]+' ×'+n).join('　'):'当前未持有'
 }
 function relic(k,n,single){
  const set=relicSetFor.get(k),type=exCustodyInfo(k)[1],shown=discoveredRelics.includes(k);
  const note=shown?'已陈列':exCustodyDisplay(k)?'尚未陈列':'独立藏品';
  const title='<h3>'+esc(catalog[k][1])+(n>1?' <strong>×'+n+'</strong>':'')+'</h3>';
  return '<div class="ut-relic" data-relic="'+esc(k)+'">'+(single?'':sprite(k))+
   '<div>'+(single?'<small>'+esc(type)+(set?'　/　'+esc(set.name):'')+'</small>':'')+
   '<div class="ut-name">'+title+'<small class="'+(shown?'ut-lit':'')+'">'+note+'</small></div>'+
   '<p>'+copies(k)+'</p></div></div>'
 }
 // Keep the display stand in step with the first legible row when the list moves.
 function followList(root){
  const list=root.querySelector('.ut-list'),hero=root.querySelector('.ut-niche canvas');
  let current=list.firstElementChild;
  current.classList.add('ut-featured');
  list.addEventListener('scroll',()=>{
   const top=list.getBoundingClientRect().top;
   const row=[...list.children].find(n=>{
    const r=n.getBoundingClientRect();return r.top+r.height*.5>top
   });
   if(!row||row===current)return;
   current.classList.remove('ut-featured');current=row;row.classList.add('ut-featured');
   const ctx=hero.getContext('2d');ctx.clearRect(0,0,hero.width,hero.height);
   ctx.drawImage(row.querySelector('canvas'),0,0)
  })
 }
 function hint(){return gpState.connected?'A':mobile?'':'Esc'}
 function reveal(node,keys,pause){
  const groups=new Map();
  for(const k of keys)groups.set(k,(groups.get(k)||0)+1);
  const single=groups.size===1,first=keys[0];
  gpClearModalFocus();
  node.className='panel trophy ut'+(single?' ut-single':'')+(still()?' ut-still':'');
  node.innerHTML='<header><h2>神话收藏</h2><span>本次获得　<b>'+keys.length+' 件</b>'+(single?'':'　/　'+groups.size+' 种')+'</span></header>'+
   '<main><div class="ut-niche" aria-hidden="true">'+sprite(first)+'</div>'+
   '<section class="ut-list" aria-label="本次获得的神话收藏">'+[...groups].map(([k,n])=>relic(k,n,single)).join('')+'</section></main>'+
   '<footer><small>回营后可在珍藏馆查看陈列</small><button type="button" class="btn primary" data-do="dismiss">'+
   '<kbd>'+hint()+'</kbd>'+(pause?'返回暂停':'继续')+'</button></footer><div class="ut-time" aria-hidden="true"><i></i></div>';
  node.scrollTop=0;fillArt(node);
  if(!single)followList(node);
  const dismiss=node.querySelector('[data-do=dismiss]');
  if(gpState.connected)U2UI.focus(dismiss);else dismiss.focus({preventScroll:true})
 }
 function frame(remaining){
  const root=el('panel'),kbd=root.querySelector('kbd'),next=hint();
  if(kbd.textContent!==next)kbd.textContent=next;
  if(!root.classList.contains('ut-still'))root.querySelector('.ut-time i').style.transform='scaleX('+remaining+')'
 }
 function scroll(dir,page=false){
  const list=el('panel').querySelector('.ut-list');
  list.scrollTop+=dir*(page?list.clientHeight*.85:list.firstElementChild.offsetHeight)
 }
 function key(code,repeat){
  if(code==='ArrowDown'||code==='ArrowUp')scroll(code==='ArrowDown'?1:-1);
  if(code==='PageDown'||code==='PageUp')scroll(code==='PageDown'?1:-1,true);
  if(repeat)return;
  if(code==='KeyM')toggleSound();
  if(['Escape','Space','Enter','KeyB'].includes(code))finishCelebration()
 }
 return {reveal,frame,scroll,key,unlock}
})();
