'use strict';
// U2-H. Paused field menus. Selection and focus never spend, pick up or grant anything.
const U2Field=(()=>{
 const pane=()=>el('panel');
 const iconFor=key=>'<span data-sprite="'+key+'"></span>';
 const selector=(cmd,label,on)=>'<button type="button" class="uhf-option" data-do="'+cmd+'" aria-pressed="'+on+'">'+label+'</button>';
 const section=(i,body)=>'<section class="uhf-preview" data-index="'+i+'"'+(i?' hidden':'')+'>'+body+'</section>';
 const parse=markup=>{const t=document.createElement('template');t.innerHTML=markup;return t.content};
 function head(title,sub,close='继续探索',extra=''){
  const key=gpState.connected?'B':mobile?'':'Esc';
  return '<header class="uhf-head"><h2><i></i>'+title+'</h2><span>'+sub+'</span>'+extra+
   (close?'<button type="button" class="u2-close close" data-do="back">'+(key?'<kbd>'+key+'</kbd>':'')+close+'</button>':'')+'</header>'
 }
 // Ground remains a bag modal. Reuse its cursor, rotation, discard confirmation,
 // stack checks, direct-to-safe transfer and the existing ground-* commands.
 function supply(g){
  if(g.k==='gear')return g.value;
  const coin=g.k==='coin';
  return {key:coin?'coin':'bottle',kind:coin?'currency':'potion',w:1,h:1,grade:0,count:coin?g.value:1}
 }
 function fits(g){return g.k==='flask'&&p.pots<maxPots()||canFitInBag(supply(g))}
 function groundList(list){
  return '<div class="groundList">'+list.map(g=>{
   const o=supply(g),name=g.k==='gear'?itemName(o):g.k==='coin'?'金币':'血瓶';
   return '<button type="button" class="uhf-row'+(selectedDrop===g?' kbFocus':'')+'" aria-pressed="'+(selectedDrop===g)+'" data-cmd="ground-'+drops.indexOf(g)+'">'+
    iconFor(o.key)+'<b style="color:'+(g.k==='gear'?itemColor(o):gold)+'">'+name+(o.count>1?' ×'+Econ.format(o.count):'')+
    '<small>'+o.w+' × '+o.h+(o.kind==='gear'?'　评分 '+gearScore(o)+(isBetterGear(o)?' ↑':''):'')+'</small></b><span>'+(!fits(g)?'待腾格':'可拾')+'</span></button>'
  }).join('')+'</div>'
 }
 function dropInfo(g){
  const o=supply(g),drink=g.k==='flask'&&p.pots<maxPots(),ready=fits(g);
  const title=drink?'可补充快捷血瓶':ready?(stackOf(p.bag,o)?'可叠放至行囊':'行囊有空位'):spaceFailMsg(o);
  return '<p class="uhf-room'+(ready?'':' uhf-risk')+'">'+title+'</p>'+
   (g.k==='gear'?groundInspector(g):'<div class="inspector">'+iconFor(o.key)+'<b>'+(g.k==='coin'?'金币 ×'+Econ.format(g.value):'血瓶')+'</b>'+
    '<div class="caption">'+(drink?'快捷血瓶 '+p.pots+' / '+maxPots():'占用 1 × 1 格')+'</div></div><div class="ops">'+cargoBtn(drink?'补充血瓶':'拾取到行囊','pickGround',false,true)+'</div>')
 }
 function bagInfo(){
  if(!selected)return '<div class="inspector"><span class="uhf-bag-icon"></span><b>整理行囊</b><div class="flavor">'+
   (gpState.connected?'方向键选格，A 抓取或放下，Y 转向。':mobile?'点选物品后可转向，也可拖到其他位置。':'选中物品后按 R 转向，用空格抓取或放下。')+'</div></div>';
  const source=parse(inspection(selected));
  const actions=source.querySelector('.ops');
  const names={equip:'穿戴装备',toggleLock:selected.locked?'解锁':'锁定',toSafe:'存入保险匣',
   dropItem:selected.locked?'已锁定':confirmDropId===selected.id?'确认丢弃':'丢弃',flash:'照明',recall:'回城'};
  for(const b of actions.querySelectorAll('button')){
   const cmd=b.dataset.cmd;
   if(cmd==='turn'||cmd==='leave')b.remove();
   else if(names[cmd])b.textContent=names[cmd]
  }
  return source.querySelector('.inspector').outerHTML+actions.outerHTML
 }
 // U2-X · older expeditions pause combat while searchStep reveals one item
 // at a time. Keep the inventory cursor, both drag surfaces and all commands.
 const hintKey=(keyboard,pad)=>gpState.connected?(pad?'　'+pad:''):mobile?'':'　'+keyText(keyboard);
 function allLabel(complete){
  return (complete?'全部拿取':'拿取已发现')+hintKey('T','RT')
 }
 function chestDetail(ch){
  // Never inspect an unknown item, including while the cursor is over it.
  const o=selected?.known?selected:null,inside=o&&ch.items.includes(o);
  const detail=parse(inspection(o)),actions=detail.querySelector('.ops');
  if(!o)return detail.querySelector('.inspector').outerHTML;
  const labels={
   take:'拿入行囊'+hintKey('F','X'),store:(ch.kind==='corpse'?'放入遗骸':'存入箱中')+hintKey('F','X'),
   equip:'穿戴装备',toggleLock:o.locked?'解锁':'锁定',toSafe:'存入保险匣',
   dropItem:o.locked?'已锁定':confirmDropId===o.id?'确认丢弃':'丢弃',
   flash:'照明',recall:'回城',
   consume:o.kind==='potion'?'补充血瓶':'使用药剂'
  };
  for(const b of actions.querySelectorAll('button')){
   const cmd=b.dataset.cmd;
   if(cmd==='turn')b.remove(); // permanently available beneath the bag
   else if(labels[cmd])b.textContent=labels[cmd]
  }
  const fits=inside&&canFitInBag(o);
  const room=inside?(stackOf(p.bag,o)?'可叠放至行囊':fits?'可放入行囊':spaceFailMsg(o)):'';
  return detail.querySelector('.inspector').outerHTML+
   (room?'<div class="ux-fit'+(fits?'':' uhf-risk')+'">'+room+'</div>':'')+actions.outerHTML
 }
 function chest(){
  const ch=opened,body=ch.kind==='corpse',pad=gpState.connected;
  pane().classList.add('uhf','uhf-chest');
  const source=selected&&ch.items.includes(selected)?(body?'遗骸':'箱中'):selected?'行囊':'';
  const note=pad?'方向键选格　A 抓放　X 存取　LB / RB 切栏':mobile?'双击左栏拿取 · 拖动摆放':
   'WASD 选格　空格抓放　F 存取　Tab 切栏';
  const guide=bagCursor.carry?(pad?'方向键移动　Y 转向　A 放置　B 取消':'WASD 移动　R 转向　空格放置　Esc 取消'):note;
  const feedback=bagCursor.carry&&message.startsWith('已抓取 ')?'已抓取 '+itemName(bagCursor.carry.o):message;
  const title=(text,tag)=>'<div class="ux-section"><h3>'+text+'</h3><span>'+tag+'</span></div>';
  const top=head(body?'尸骸搜寻':'宝箱搜索','战斗已暂停　·　'+expedition.zones[region][0]+'　Lv.'+career.level,'继续探索',purseHTML());
  const left=title(cacheTitle(ch),ch.size+' × '+ch.size)+
   '<div class="ux-board">'+gridHTML(ch.items,ch.size,ch.size,'chestGrid')+'</div>'+
   '<div class="ux-meter"><span id="scanText"></span><div class="scanBar"><div id="scanFill"></div></div></div>'+
   '<div class="ops">'+cargoBtn(allLabel(ch.searched),'all',!ch.items.some(o=>o.known),!selected)+'</div>';
  const middle=title('随身行囊',(BW*BH-bagFreeArea())+' / '+BW*BH+pageBarHTML('bag',bagPage,bagPages()))+
   '<div class="ux-board">'+gridHTML(p.bag,BW,BH,'bagGrid')+'</div>'+
   '<div class="ops">'+cargoBtn('整理','sort')+
    cargoBtn('转向'+hintKey('R','Y'),'turn',!selected||selected.w===selected.h||p.gear.includes(selected))+
    cargoBtn('背包'+hintKey('B',''),'bag')+'</div>';
  return top+'<div class="ux-columns"><section class="ux-source">'+left+'</section><section class="ux-pack">'+middle+
   '</section><section class="ux-detail">'+title('物品详情',source)+chestDetail(ch)+'</section></div>'+
   '<footer class="uhf-foot"><span id="feedback" role="status" class="'+(errorMsg?'bad':'')+'">'+
    U2UI.escape(feedback||'离开后保留搜索进度')+'</span><span class="ux-guide">'+(pad?guide:keyText(guide))+'</span></footer>'
 }
 function ground(){
  const list=sortedGroundDrops(),inBag=bagCursor.area==='bag',busy=!!(bagCursor.carry||drag);
  pane().classList.add('uhf','uhf-ground');
  const switcher=list.length?button((inBag?'查看地面':'整理行囊')+(gpState.connected?'　LB / RB':mobile?'':'　Tab'),'ufSwap',false,busy):'';
  const left=inBag?'<div class="uhf-bagBar">随身行囊　'+(BW*BH-bagFreeArea())+' / '+BW*BH+pageBarHTML('bag',bagPage,bagPages())+'</div>'+
   gridHTML(p.bag,BW,BH,'bagGrid')+'<div class="ops">'+cargoBtn('一键整理','sort')+cargoBtn('转向','turn',!selected||selected.w===selected.h)+'</div>':
   '<div class="uhf-bagBar">身边的物品　'+list.length+' 件</div>'+groundList(list)+
   '<div class="ops">'+cargoBtn('尝试全拾'+(gpState.connected?'　RT':mobile?'':'　T'),'pickAllGround',!list.length)+'</div>';
  return head('地面战利品','战斗已暂停　·　行囊剩余 '+bagFreeArea()+' 格')+
   '<div class="uhf-split"><section class="uhf-stock">'+left+'</section><section class="uhf-inspect">'+
   (selectedDrop?dropInfo(selectedDrop):bagInfo())+'</section></div>'+
   '<footer class="uhf-foot"><span id="feedback" class="'+(errorMsg?'bad':'')+'">'+(message||
    (list.length?'可整理行囊腾出空间，关闭后继续战斗。':'附近已无散落战利品。'))+'</span>'+switcher+'</footer>'
 }
 // The game's renderer owns discovery, surveyed intelligence and map geometry.
 // Keep #legend followed by its hint so gpAtlas and pinMap can restore the text.
 function atlas(){
  const src=parse(mapHTML()),map=route.exMap;
  const heading=src.querySelector('h2'),trail=heading.querySelector('.trailHint');
  if(trail)trail.remove();
  const body=src.querySelector('#mapPane'),legend=src.querySelector('#legend');
  const pins=map?map.exits.map((q,i)=>selector('ufPin-'+i,'<i>◆</i> 固定出口 '+(i+1)+'<span></span>',false)).join(''):'';
  const floorTabs=map&&typeof exFloors==='object'?exFloors.atlasTabsHTML(map):'';
  return head('远征地图',heading.textContent+(map&&typeof exFloors==='object'&&exFloors.hudBadge()?' · '+exFloors.hudBadge():''))+
   '<div class="uhf-chart"><div>'+floorTabs+body.outerHTML+legend.outerHTML+legend.nextElementSibling.outerHTML+'</div>'+
   '<aside><h3>路线标记</h3><p id="uhf-marker" role="status"></p>'+
   (pins?'<div class="uhf-pins">'+pins+'</div><p>沿标记前往出口，到达后仍需守住光圈。</p>':'<p>点击已探索区域标记位置。</p>')+
   (trail?'<p class="uhf-trail">'+trail.textContent+'</p>':'')+
   '<p>再次选择同一位置可取消标记。</p></aside></div>'
 }
 function mark(){
  if(modal!=='map'||!el('uhf-marker'))return;
  let text=waypoint?'已标记位置':'尚未标记';
  pane().querySelectorAll('.uhf-pins button').forEach((b,i)=>{
   const selected=!!waypoint&&range(route.exMap.exits[i],waypoint)<62;
   b.setAttribute('aria-pressed',selected);b.querySelector('span').textContent=selected?'取消':'标记';
   if(selected)text='已标记固定出口 '+(i+1)
  });
  el('uhf-marker').textContent=text
 }
 // Keep already visible labels clear of the player and exits. Never read hidden
 // areas for layout, since even an offset label can give away an unseen object.
 function placeLabels(){
  const map=el('mapPane'),w=map.clientWidth,h=map.clientHeight;
  if(!w||!h)return;
  const used=[p,...(route.exMap?.exits||[])].map(q=>({x:q.x/W*w,y:(q.y-MINY)/(MAXY-MINY)*h,rx:w*.022,ry:w*.022}));
  for(const label of map.querySelectorAll('span:not(#atlasCursor)')){
   const rx=label.offsetWidth/2+2,ry=label.offsetHeight/2+2;
   const x=clamp(label.offsetLeft,rx,w-rx),top=label.offsetTop;
   for(const step of [0,1,-1,2,-2,3,-3]){
    const y=clamp(top+step*ry*2,ry,h-ry);
    if(used.some(o=>abs(x-o.x)<rx+o.rx&&abs(y-o.y)<ry+o.ry))continue;
    used.push({x,y,rx,ry});label.style.left=x/w*100+'%';label.style.top=y/h*100+'%';break
   }
  }
 }
 // Keep the existing event renderer as the authority for costs, disabled states,
 // remaining stock and the confirmation notice for equipment sold in the field.
 const eventNames={altarHp:'血祭求福',altarGold:'献金祈佑',cursedOpen:'破封启匣',riftStart:'激活裂隙',
  survey:'记录调查结果',spring:'饮用泉水',peddlerPot:'浓缩血瓶',peddlerScroll:'回城卷轴',peddlerFlash:'闪光卷轴',
  peddlerFury:'狂怒药剂',peddlerCompass:'寻宝罗盘',peddlerSell:'战利品现场折现'};
 const eventIcons={altarHp:'bottle',altarGold:'coin',cursedOpen:'chalice',riftStart:'home',survey:'scroll',spring:'bottle',
  peddlerPot:'bottle',peddlerScroll:'home',peddlerFlash:'flash',peddlerFury:'furyPot',peddlerCompass:'compassScroll',peddlerSell:'coin'};
 function encounter(){
  const src=parse(eventPanel()),note=src.querySelector('.note'),warning=src.querySelector('.m5Warn');
  const choices=[...src.querySelectorAll('[data-do^="ev-"]')],title=src.querySelector('h2').textContent;
  const kind=activeEvent?.kind,shop=kind==='peddler',single=choices.length===1;
  const quote=kind==='altar'?altarQuote():null;
  if(single)pane().classList.add('uhf-single');
  let menu='',details='';
  for(const [i,b] of choices.entries()){
   const action=b.dataset.do.slice(3),key=exCfg('search').stocks[action]?.[0];
   const name=key?catalog[key][1]:eventNames[action]||b.textContent;
   const icon=key||eventIcons[action]||'scroll';
   let line=b.innerHTML,confirm=shop&&action!=='peddlerSell'?'购买'+name:name;
   if(action==='altarHp'){
    const cost=quote.hpCost;
    line='<strong class="uhf-risk">扣除 '+cost+' 生命</strong><p>生命 '+Math.ceil(p.hp)+' → '+Math.ceil(p.hp-cost)+'</p>'+
     (b.disabled?'生命不足，无法血祭。':'脱战后获得 1 次祝福选择。');
    confirm='献上 '+cost+' 生命'
   }else if(action==='altarGold'){
    const cost=quote.goldCost;
    line='<strong class="uhf-risk">消耗 '+Econ.format(cost)+' 金</strong><p>随身金币 '+Econ.format(p.gold)+(b.disabled?' · 不足':' → '+Econ.format(p.gold-cost))+'</p>'+
     (quote.evolvable.length?'随机进化 1 项祝福。':'脱战后获得 1 次祝福选择。');
    confirm='献上 '+Econ.format(cost)+' 金'
   }else if(action==='survey'){
    const job=trip.ex?.cargo;
    line=job?.code==='survey'?exCargoTarget(job.code,job.zone)+(job.survey?'　·　已记录':job.zone===activeEvent.z?'　·　委托目标':'　·　目标在其他地区'):'未接调查委托，本次仅记录见闻。'
   }else if(action==='spring'){
    line='生命 '+Math.ceil(p.hp)+' / '+stat('hp')+'　　耐力 '+Math.ceil(p.st)+' / '+stamina()+(b.disabled?'　·　状态已满':'')
   }else if(action==='riftStart'&&exActive()){
    const seconds=exCfg('core').riftSeconds;
    line='坚守 '+seconds+' 秒后可免费撤离。离开光圈会中断倒计时。';
    b.disabled||=!!trip.ex.exit
   }
   menu+=single?iconFor(icon):selector('ufEvent-'+i,iconFor(icon)+'<b>'+name+'</b>'+(b.disabled?'<small>不可用</small>':''),i===0);
   details+=section(i,'<div class="uhf-story">'+(single?'':'<h3>'+name+'</h3>')+'<div>'+line+'</div>'+
    (action==='peddlerSell'&&warning?warning.outerHTML:'')+'</div>'+button(confirm,b.dataset.do,true,b.disabled))
  }
  return head(title,shop?'野外补给　·　战斗已暂停':'荒野奇遇　·　战斗已暂停','转身离开')+
   '<div class="uhf-split"><nav>'+menu+'</nav><div class="uhf-read"><div class="uhf-note">'+
   (kind==='rift'&&exActive()?'激活后将引来追兵。':note?.innerHTML||'')+'</div>'+details+'</div></div>'
 }
 function rewards(){
  const eligible=eligiblePerks().length>offers.length;
  let cards='',details='';
  for(const [slot,i] of offers.entries()){
   const row=PERKS[i],n=trip.stacks[i],tag=n?'进化 '+B.tiers[n]+' → '+B.tiers[n+1]:'新祝福 Ⅰ';
   const hint=mobile||gpState.connected?'':'<kbd>'+(slot+1)+'</kbd>';
   cards+='<div class="uhf-card">'+selector('ufChoice-'+slot,'<span>'+tag+'</span>'+art(row.icon)+'<b>'+row.name+'</b>'+trackBadge(row.track),slot===0)+
    button('封印','banish-'+slot,false,!trip.banishesLeft||!eligible)+'</div>';
   const current=Array.from({length:n},(_,j)=>B.tiers[j+1]+'　'+row['t'+(j+1)+'_desc']).join('<br>');
   details+=section(slot,'<div class="uhf-lines"><b>'+row.name+' · '+B.tiers[n+1]+'</b>　'+row['t'+(n+1)+'_desc']+
    (current?'<small>已有　'+current+'</small>':'')+'</div>'+button('选择'+row.name+hint,'pick-'+slot))
  }
  const refresh=trip.freeRerolls?'免费刷新 · 余 '+trip.freeRerolls:'刷新祝福 · '+Econ.format(refreshPrice())+' 金';
  return head('选择一项祝福','待选 '+trip.pending+' 次　·　随身 '+Econ.format(p.gold)+' 金','')+
   '<nav class="uhf-deck">'+cards+'</nav><div class="uhf-choice">'+details+'</div>'+
   '<footer class="uhf-foot"><div><b>第 '+cycle+' 夜 · 击杀 '+trip.kills+'</b>　直接跨夜保留，回营、退出或阵亡清空。'+
   '<div id="feedback" role="status"></div></div><span>本局可封印 '+trip.banishesLeft+' 次　·　本轮可刷新 '+(B.limit-trip.roundRerolls)+' 次</span>'+
   button(refresh,'refresh',false,trip.roundRerolls>=B.limit||p.gold<refreshPrice()||!eligible)+'</footer>'
 }
 function html(k){
  pane().classList.add('uhf','uhf-'+k);
  return k==='map'?atlas():k==='event'?encounter():rewards()
 }
 function after(){
  if(modal==='map'){mark();placeLabels();return}
  if(modal==='ground'){
   const target=pane().querySelector('.uhf-bag-icon');
   if(target){
    const image=slots.bag.querySelector('canvas'),copy=image.cloneNode(false);
    copy.getContext('2d').drawImage(image,0,0);target.replaceWith(copy)
   }
   return
  }
  if(modal==='event')fillArt(pane());
  if(gpState.connected)U2UI.focus(initial())
 }
 function initial(){return pane().querySelector('.uhf-option[aria-pressed=true]')||pane().querySelector('.uhf-preview:not([hidden]) button:enabled')||pane().querySelector('.close')}
 function change(i){
  const buttons=pane().querySelectorAll('.uhf-option');
  if(!buttons[i])return;
  buttons.forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
  pane().querySelectorAll('.uhf-preview').forEach((s,j)=>s.hidden=i!==j);
  if(modal==='event'&&confirmDropId){
   confirmDropId=0;
   const sale=pane().querySelector('[data-do="ev-peddlerSell"]');
   if(sale)sale.textContent=eventNames.peddlerSell
  }
 }
 function command(raw){
  if(!raw?.startsWith('uf'))return false;
  const [cmd,id]=raw.split('-'),i=Number(id);
  if(cmd==='ufSwap'&&modal==='ground')switchBagPanel();
  else if(cmd==='ufPin'&&modal==='map'&&route.exMap?.exits[i]){
   const q=route.exMap.exits[i];
   const cursor=el('atlasCursor');
   if(cursor){cursor.remove();const text=el('legend').nextElementSibling;text.textContent=text.dataset.original}
   el('atlas').gpIndex=i;atlasToggle(q)
  }else if(cmd==='ufEvent'&&modal==='event'||cmd==='ufChoice'&&modal==='reward')change(i);
  return true
 }
 function move(dx,dy){
  const root=pane(),selected=initial();
  const current=root.contains(gpState.focusEl)&&gpState.focusEl.offsetWidth?gpState.focusEl:selected;
  const action=root.querySelector('.uhf-preview:not([hidden]) button:enabled');
  if(!current)return;
  // Horizontally browse peers, never a seal sitting just to the right of a card.
  const card=current.closest('.uhf-card');
  if(card&&dx){
   const selector=current.classList.contains('uhf-option')?'.uhf-option':'[data-do^="banish-"]:enabled';
   const row=[...root.querySelectorAll('.uhf-card '+selector)];
   return U2UI.focus(row[(row.indexOf(current)+dx+row.length)%row.length])
  }
  if(card&&dy>0)U2UI.focus(current.classList.contains('uhf-option')?action:card.querySelector('.uhf-option'));
  else if(modal==='reward'&&dy<0&&current===action)U2UI.focus(selected);
  else if(modal==='event'&&dx>0&&current.classList.contains('uhf-option')&&action)U2UI.focus(action);
  else if(modal==='event'&&dx<0&&current===action)U2UI.focus(selected);
  else {if(current!==gpState.focusEl)U2UI.focus(current);U2UI.moveFocus(root,dx,dy)}
 }
 function confirm(){
  const root=pane(),selected=initial();
  const target=root.contains(gpState.focusEl)&&gpState.focusEl.offsetWidth?gpState.focusEl:selected;
  target?.click();
  if(target?.classList.contains('uhf-option')){
   const action=root.querySelector('.uhf-preview:not([hidden]) button:enabled');
   if(action)U2UI.focus(action)
  }
 }
 function key(e){
  if(e.altKey||e.metaKey||e.ctrlKey||!['reward','event','map'].includes(modal))return false;
  const code=e.code,dx=Number(code==='ArrowRight')-Number(code==='ArrowLeft'),dy=Number(code==='ArrowDown')-Number(code==='ArrowUp');
  if(modal==='map'){
   if(!route.exMap||!dx&&!dy&&code!=='Enter')return false;
   if(!e.repeat||dx||dy)gpAtlas(dx||dy,code==='Enter');
   const text=el('legend').nextElementSibling;text.textContent=text.textContent.replace(' · A ',' · Enter ').replace(' · B 返回',' · Esc 返回');
   return true
  }
  if(dx||dy){move(dx,dy);return true}
  if(code==='Enter'||code==='Space'){if(!e.repeat)confirm();return true}
  return false
 }
 function pad(just,fire,dx,dy){
  if(modal!=='event'&&modal!=='reward')return false;
  if(just(1)||just(9)){if(modal==='event')leavePanel()}
  else if(just(0))confirm();
  else if(fire)move(dx,dy);
  return true
 }
 return {html,after,ground,chest,allLabel,mark,command,key,pad}
})();
