'use strict';
// Real-time loot uses the field's own clocks, ownership and movement rules.
// Presentation and per-container fold preferences never enter a save file.
const U2Search=(()=>{
 const openBags=new WeakSet();
 let focusKey='',stick='',repeat=0,placing=false,timer,usingPad=false;
 function fold(box,expand){
  if(!el('exScanSpace')){
   const tools=el('exScanTools'),head=exScan.querySelector('header');
   head.append(el('exScanClose'));
   el('exScanLootActions').before(tools);
   const toggle=el('exScanBag');
   const image=slots.bag.querySelector('canvas'),copy=image.cloneNode(false);
   copy.getContext('2d').drawImage(image,0,0);toggle.append(copy);
   toggle.insertAdjacentHTML('beforeend','<span>背包 <span id="exScanSpace"></span></span><b></b>');
   exScan.insertAdjacentHTML('beforeend','<span id="exScanPadHint" hidden>右摇杆选择 · R3 确认</span>');
   exScan.insertAdjacentHTML('beforeend','<div id="exScanNote" role="status" hidden></div>')
  }
  if(expand)openBags.add(box);else openBags.delete(box);
  el('exScanSpace').hidden=expand;
  el('exScanNote').hidden=true;
  input(exScan.hidden?gpState.connected:usingPad,true)
 }
 function input(pad,force=false){
  if(!force&&usingPad===pad)return;
  usingPad=pad;
  clear();
  const toggle=el('exScanBag');
  toggle.querySelector('b').textContent=(pad?'↓ ':'')+(el('exScanPack').hidden?'展开 ›':'‹ 收起');
  const key=pad?'↓':mobile?'':keyName('KeyB')+' / '+keyName('KeyG');
  toggle.title=toggle.getAttribute('aria-label')+(key?'　'+key:'');
  el('exScanPadHint').hidden=!pad;
  el('exScanAll').dataset.key=pad?'→ ':mobile?'':keyName('KeyT')+' ';
  el('exScanAll').title=el('exScanAll').textContent+'　'+el('exScanAll').dataset.key.trim();
  if(exScanPick&&!drag&&pad)card(exScanPick.o);
  else if(!pad&&el('exScanMove'))el('exScanMove').hidden=true
 }
 function notice(msg){
  const note=el('exScanNote');
  clearTimeout(timer);
  note.textContent=msg;note.hidden=false;
  timer=setTimeout(()=>note.hidden=true,1800)
 }
 function compare(o){
  const cur=p.gear[o.type];
  if(!cur)return '<div>'+gearSlotNames[o.type]+'空槽 · '+gearStat(o)+'</div>';
  const changes=[];
  const delta=(name,d,flat,negative=false)=>{
   const n=flat?round(abs(d)):Number((abs(d)*100).toFixed(1));
   if(!n)return;
   const v=((d>0)!==negative?'+':'−')+n+(flat?'':'%');
   changes.push({name:name.replace(/[%％]$/,'加成'),d,v})
  };
  delta(cfg.gear[o.type][1],o.val-cur.val,isFlatGear(o.type));
  const a=gearAllAffixes(cur),b=gearAllAffixes(o);
  for(const key of new Set([...Object.keys(b),...Object.keys(a)])){
   const row=affixRow(key);
   if(row)delta(row[0],(b[key]||0)-(a[key]||0),flatAffixes.has(key),negAffixes.has(key))
  }
  delta('符文孔',(o.sockets||0)-(cur.sockets||0),true);
  // If both improve and worsen, keep one of each in the two available lines.
  const first=changes[0],second=first&&(changes.find(q=>q.d*first.d<0)||changes[1]);
  const rows=[first,second].filter(Boolean).map(({name,d,v})=>'<div>'+name+
   '<b class="'+(d>0?'uh-up':'uh-down')+'">'+v+(d>0?' ↑':' ↓')+'</b></div>').join('');
  const more=changes.length>2||cur.mythicMod!==o.mythicMod||!!cur.unique!==!!o.unique||
   (cur.runes||[]).join()!==(o.runes||[]).join()||cur.key!==o.key&&(o.unique||cur.unique||o.type===0);
  return (rows||'<div>主属性与词条相同</div>')+'<small>对比当前'+gearSlotNames[o.type]+(more?' · 另有变化':'')+'</small>'
 }
 function safeReason(o){
  if(safe.items.includes(o))return '';
  if(!exCustodySafeType(o))return '此类物品不可入匣';
  const w=exCargoSafeWidth(),h=safeRows();
  if(!(o.w<=w&&o.h<=h||o.h<=w&&o.w<=h))return '超过保险匣尺寸';
  // Merging and automatic rotation must remain available even if no empty
  // cell is immediately visible. Leave the final fit decision to exchange().
  if(!exCargoSafe(o)||Econ.active&&!stackOf(safe.items,o)&&!locate(safe.items,o,w,h))return '保险匣无连续空位';
  return ''
 }
 function shortUse(o){
  const text=exCargoInfo(o)||describe(o)||itemClass(o)||'';
  const line=text.split(/<br\s*\/?>|[。；]/)[0].replace(/<[^>]*>/g,'');
  return '<span class="uh-use">'+line+'</span>'
 }
 function btn(name,label,disabled=false){
  return '<button type="button" id="exScan'+name+'"'+(disabled?' disabled':'')+'>'+label+'</button>'
 }
 function card(o,error=''){
  const tip=el('exScanTip'),picked=exScanPick?.o===o;
  const reason=safeReason(o);
  const ops=(!p.bag.includes(o)?btn('ToBag','拿入背包'):'')+
   (!safe.items.includes(o)?btn('ToSafe','放入保险匣',!!reason):'');
  tip.innerHTML='<header><strong style="color:'+itemColor(o)+'">'+itemName(o)+(o.count>1?' ×'+Econ.format(o.count):'')+'</strong>'+
   '<span>'+o.w+'×'+o.h+'</span></header>'+
   (o.kind==='gear'?compare(o):shortUse(o))+
   (picked?'<span class="uh-reason" role="status">'+(error||reason)+'</span><div class="uh-pick">'+ops+'</div>'+
    '<div class="uh-aux">'+(o.w!==o.h?btn('Turn','转向'):'')+
    (usingPad?btn('Move',placing?'取消移动':'移动'):'')+btn('Dismiss','取消')+'</div>':
    '<small>'+salePrice(o)+'</small>');
  tip.classList.toggle('uh-active',picked);
  tip.setAttribute('role',picked?'group':'tooltip');
  tip.hidden=false
 }
 function clear(){
  placing=false;mark(null)
 }
 function tileFor(o){return exScan.querySelector('.tile[data-item="'+o.id+'"]')}
 function select(o,now){
  exScanClearPick();
  exScanPick={o,at:now};tileFor(o)?.classList.add('picked');
  card(o)
 }
 function sync(){
  if(drag)return;
  const o=exScanPick?.o;
  if(o){
   if(exScanItem(tileFor(o))!==o){exScanClearPick();return}
   tileFor(o).classList.add('picked')
  }else el('exScanTip').hidden=true;
  if(focusKey)mark(exScan.querySelector(focusKey))
 }
 function action(button){
  const id=button.id;
  if(!['exScanDismiss','exScanMove','exScanTurn','exScanToSafe','exScanToBag'].includes(id))return false;
  const o=exScanPick?.o;
  if(!o||exScanItem(tileFor(o))!==o){exScanClearPick();return true}
  const pad=!!focusKey;
  if(id==='exScanDismiss'){
   exScanClearPick();
   if(pad)mark(tileFor(o));
   return true
  }
  if(id==='exScanMove'){
   placing=!placing;card(o);
   if(placing){
    const grid=tileFor(o).closest('.board');
    mark(grid.children[(o.gy%PAGE_ROWS)*Number(grid.style.getPropertyValue('--n'))+o.gx]);
    notice('右摇杆选格 · R3 放下')
   }else mark(el('exScanMove'));
   return true
  }
  const bag={items:p.bag,w:BW,h:BH},insured={items:safe.items,w:exCargoSafeWidth(),h:safeRows()};
  const box=exSearchState;
  if(id==='exScanTurn'){
   const {items,w,h}=p.bag.includes(o)?bag:safe.items.includes(o)?insured:{items:box.items,w:box.size,h:box.size};
   if(rotateInPlace(o,items,w,h)){
    if(items===p.bag)syncPageFor('bag',o.gy);
    sound('arrange');exScanChanged();select(o,0)
   }else card(o,'转向空间不足');
   if(pad)mark(el('exScanTurn'));
   return true
  }
  const toSafe=id==='exScanToSafe';
  if(moveTo(o,toSafe?insured:bag,box))exScanChanged();
  else{
   const reason=safeReason(o);
   card(o,toSafe?reason||'保险匣空间不足':reason?'背包空间不足 · '+reason:spaceFailMsg(o));
   if(pad)mark(el(id))
  }
  return true
 }
 // Use stable item ids across search reveals. A multi-cell tile is one target.
 // Empty cells participate only during explicit placement.
 function mark(node){
  exScan.querySelector('.uh-focus')?.classList.remove('uh-focus');
  focusKey='';
  if(!node||node.disabled||!node.getClientRects().length)return;
  if(node.id)focusKey='#'+node.id;
  else if(node.dataset.item)focusKey='.tile[data-item="'+node.dataset.item+'"]';
  else if(node.dataset.cmd)focusKey='[data-cmd="'+node.dataset.cmd+'"]';
  else if(node.classList.contains('cell'))focusKey='#'+node.parentElement.id+' .cell:nth-child('+([...node.parentElement.children].indexOf(node)+1)+')';
  if(focusKey)node.classList.add('uh-focus')
 }
 function center(n){
  const r=n.getBoundingClientRect();
  return pointerPos({clientX:r.left+r.width/2,clientY:r.top+r.height/2})
 }
 function stepTo(current,dx,dy){
  const from=center(current);
  const query=placing?'.cell:not(.lockedCell),#exScanMove':'button:enabled,.tile:not(.locked)';
  let best=current,cost=Infinity;
  for(const n of exScan.querySelectorAll(query)){
   if(n===current||!n.getClientRects().length)continue;
   const pt=center(n),x=pt.x-from.x,y=pt.y-from.y;
   const along=x*dx+y*dy,across=abs(y*dx-x*dy);
   if(along<1)continue;
   const score=along+across*2+across*across/along;
   if(score<cost){best=n;cost=score}
  }
  if(best===current&&placing)return el('exScanMove');
  return best
 }
 function place(cell){
  const r=cell.getBoundingClientRect(),o=exScanPick?.o;
  const target=gridAt({clientX:r.left+r.width/2,clientY:r.top+r.height/2});
  if(!o||!target)return;
  const {x:gx,y:gy}=target;
  if((!target.paged||!crossesPage(gy,o.h,target.h))&&moveTo(o,{...target,cell:{gx,gy}},exSearchState))exScanChanged();
  else notice('该位置无法放下')
 }
 function pad(g,now,confirm){
  if(!exSearchState||modal||exScan.hidden||drag)return;
  if(g.buttons[13]?.pressed||g.buttons[14]?.pressed||g.buttons[15]?.pressed)input(true);
  const ax=g.axes[2]||0,ay=g.axes[3]||0;
  const dx=abs(ax)>=abs(ay)&&abs(ax)>.58?Math.sign(ax):0;
  const dy=!dx&&abs(ay)>.58?Math.sign(ay):0;
  const dir=dx||dy?dx+','+dy:'';
  const fire=dir&&(dir!==stick||now>=repeat);
  if(fire)repeat=now+(dir===stick?170:305);
  stick=dir;
  if(!(fire||confirm)||!exScanCanEdit())return;
  input(true);
  const focused=focusKey&&exScan.querySelector(focusKey);
  const item=exScanPick?tileFor(exScanPick.o):exScan.querySelector('#exScanGrid .known');
  const cur=focused||item||el('exScanBag');
  // A new direction and a click in the same poll change focus only. Never
  // transfer on the previous button or reuse the R3 that opened this card.
  if(!confirm||fire||!focused&&!item){
   mark(focused?stepTo(cur,dx,dy):cur);return
  }
  if(cur.classList.contains('cell')&&placing){place(cur);return}
  if(cur.tagName==='BUTTON'){exScanAction(cur);return}
  const o=exScanItem(cur);
  if(o){
   select(o,0);
   mark(el('exScanTip').querySelector('button:enabled'))
  }
 }
 document.addEventListener('keydown',()=>{if(exSearchState&&!modal)input(false)},true);
 return {expanded:box=>openBags.has(box),fold,input,notice,card,clear,select,sync,action,pad}
})();
