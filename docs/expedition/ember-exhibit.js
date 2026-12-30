'use strict';
// One source of truth for the title, the altar and the exhibit. Owning a
// copy alone (including an unclaimed shipment) does not unlock anything.
function exHeartHonored(){
 return !!(Econ.active&&exProfile?.returned?.includes(EX_EMBER_HEART_KEY))
}

// Both routes stay inside the normal gallery modal. Its existing back handler
// knows whether to resume the service directory, the pause menu or the street.
function exHeartOpenExhibit(){
 if(!exHeartAltarAvailable())return false;
 pausedFromMenu=false;
 panel('gallery','heart');
 return true
}
function exHeartChooseGroup(heart){
 galleryPickKey=null;galleryFilter='all';
 if(galleryView==='milestones')galleryView='sets';
 const groups=exCustodyTabs(galleryView==='sets');
 galleryGroup=groups.find(g=>g.standalone&&g.keys.includes(EX_EMBER_HEART_KEY)===heart)?.name||''
}
function exHeartGalleryCommand(cmd,btn){
 if(!Econ.active)return false;
 if(cmd==='heartView'||cmd==='heartLarge'){
  exHeartChooseGroup(cmd==='heartView');refreshRelicGallery();return true
 }
 if(!el('heartExhibit'))return false;
 if(cmd==='heartReplay'){
  btn.focus({preventScroll:true});
  if(exHeartHonored()&&!exRetry)exHeartPlay();
  return true
 }
 if(cmd==='relicView'||cmd==='relicFilter'){
  galleryFilter='all';galleryGroup='';
  // Open the actual first group, even when the heart is the tracked item.
  if(btn.dataset.do==='relicView-sets'){
   galleryView='sets';galleryGroup=relicSets[0].name;refreshRelicGallery();return true
  }
 }
 return false
}
function exHeartGallery(held,pending,track){
 const txt=exHeartText,k=EX_EMBER_HEART_KEY;
 const h=exHeartHonored()&&!exRetry?exProfile.emberHeart:null;
 const number=(code,n)=>txt(code).replace('{n}',n);
 const owned=held.get(k)?.count||0,waiting=pending.get(k)||0;
 const line=(key,value)=>'<div><dt>'+txt(key)+'</dt><dd>'+value+'</dd></div>';
 const section=(key,action,icon,current=false)=>
  '<button type="button" data-do="'+action+'"'+(current?' aria-pressed="true"':'')+'>'+icon+txt(key)+'</button>';
 const marker=id=>'<canvas class="heartGlyph" data-symbol="'+id+'" width="18" height="16" aria-hidden="true"></canvas>';
 const menu=section('sets','relicView-sets',marker('books'))+section('large','heartLarge',marker('chest'))+
  section('exhibit','heartView','<span class="specimen"><span data-sprite="'+k+'"></span></span>',true)+
  section('milestones','relicView-milestones',marker('cup'));
 const data=h?'<dl>'+
   line('first',h.firstDay?.replaceAll('-','.')||txt('unknown'))+
   line('zone',h.firstZone==null?txt('unknown'):expedition.zones[h.firstZone][0])+
   line('trips',h.legacy?(h.returnTrips?number('since',h.returnTrips):txt('legacy')):number('times',h.returnTrips))+
   '</dl>':'<div class="heartLock"><strong>'+txt('locked')+'</strong>'+txt('origin')+'<br>'+txt('preview')+'</div>';
 const find=track===k?['untrack','relicClear']:['track','relicTrack-'+k];
 const trackButton='<button type="button" data-do="'+find[1]+'">'+txt(find[0])+'</button>';
 const replay=h?'<button type="button" data-do="heartReplay" class="primary"><i></i>'+txt('replay')+'</button>':'';
 const hint=h?txt(!owned&&!waiting?'sold':'memorial'):'';
 return '<div id="heartExhibit" class="'+(h?'lit':'unlit')+'">'+
  '<header>'+marker('book')+'<h2>'+txt('book')+'</h2></header>'+
  '<div class="heartRoom"><div class="heartMenu">'+menu+
  '<div class="heartLinks"><button type="button" data-do="relicFilter-ready">'+txt('ready')+'</button>'+trackButton+'</div></div>'+
  '<div class="heartArch"><canvas id="heartStage" width="192" height="160" aria-label="'+txt('exhibit')+'"></canvas><small hidden>'+txt('art_error')+'</small></div>'+
  '<section><h3>'+catalog[k][1]+'</h3><div class="heartPrice"><b>'+txt('mythic')+'</b><i></i>'+exHeartValue()+'</div>'+
   data+'<div class="heartStock">'+number('copies',owned)+'　·　'+number('pending',waiting)+'</div>'+
   (hint?'<div class="heartHint">'+hint+'</div>':'')+replay+'</section></div></div>'
}

// Original 18 × 16 menu glyphs. The heart itself uses the real inventory icon.
function exHeartGlyph(canvas){
 const g=canvas.getContext('2d'),id=canvas.dataset.symbol;
 const ink='#210a19',shade='#af4d26',gold='#ffb538',light='#fff09a',red='#d62940';
 const box=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
 if(id==='book'){
  box(0,2,18,13,ink);box(1,3,16,11,red);box(8,12,2,4,gold);
  for(const x of [2,10]){
   box(x,1,6,11,gold);box(x,1,5,10,light);box(x+1,3,4,1,shade);box(x+1,6,3,1,shade);box(x+1,8,4,1,shade)
  }
 }else if(id==='books'){
  for(let i=0;i<3;i++){
   const x=i===1?4:1,y=10-4*i;
   box(x,y,13,5,ink);box(x+1,y+1,11,3,i===1?shade:red);box(x+3,y+2,9,2,gold);box(x+4,y+2,7,1,light)
  }
 }else if(id==='chest'){
  box(1,3,16,11,shade);box(2,2,14,1,gold);box(2,4,14,2,red);
  for(const x of [2,14])box(x,3,2,11,gold);
  box(0,7,18,2,ink);box(1,7,16,1,gold);box(7,7,4,4,light);box(8,8,2,2,shade)
 }else{
  box(0,3,18,5,gold);box(1,4,16,3,ink);box(2,8,14,1,gold);box(4,2,10,7,gold);
  box(6,8,6,3,gold);box(8,11,2,3,shade);box(5,13,8,2,gold);box(5,3,2,4,light);box(4,2,10,1,light)
 }
}
function exHeartMountGallery(){
 const root=el('heartExhibit');if(!root)return;
 const pane=el('panel'),close=pane.querySelector('.close');
 pane.className='panel gallery heartBook';
 close.setAttribute('aria-label',exHeartText('back'));
 root.querySelector('header').append(close);
 root.querySelectorAll('[data-symbol]').forEach(exHeartGlyph);
 const target=root.querySelector('[data-do=heartReplay]')||root.querySelector('[data-do^=relicTrack]')||root.querySelector('[data-do=relicClear]');
 target?.focus({preventScroll:true});
 exHeartGalleryFrame(performance.now())
}
function exHeartGalleryFrame(now){
 const cv=el('heartStage');
 if(!cv||cv.hidden||exHeartPlaying())return;
 const lit=cv.closest('.lit')!==null;
 const frame=lit&&audioSettings.motion&&gfxSettings.quality!=='low'&&!exHeartReduced()?Math.floor(now*.024):0;
 if(cv.heartFrame===frame)return;
 cv.heartFrame=frame;
 try{exHeartDrawExhibit(cv.getContext('2d'),frame/24,lit)}
 catch{cv.hidden=true;cv.nextElementSibling.hidden=false}
}
function exHeartGalleryKey(e){
 const root=el('heartExhibit');if(!root)return;
 if(e.code==='Tab'||motionKeys.includes(e.code)){
  e.preventDefault();
  const controls=Array.from(root.querySelectorAll('button'));
  const delta=e.shiftKey||['KeyA','ArrowLeft','KeyW','ArrowUp'].includes(e.code)?-1:1;
  controls[(controls.indexOf(document.activeElement)+controls.length+delta)%controls.length].focus({preventScroll:true})
 }else if(['Enter','Space','NumpadEnter'].includes(e.code)){
  e.preventDefault();
  if(!e.repeat&&root.contains(document.activeElement))document.activeElement.click()
 }
}
