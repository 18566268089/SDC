'use strict';
// One session for both stations. All item mutations still run in the game's work commands.
const U2Forge=(()=>{
 const titles={craft:'打造',temper:'强化',salvage:'拆解',socket:'镶嵌',fuse:'符文升品',reforge:'洗练',ascend:'装备升阶',inherit:'传承'};
 const smith=['craft','temper','salvage'],station=k=>smith.includes(k)?'smith':'enchanter';
 const esc=v=>U2UI.escape(v),fmt=n=>Econ.format(n);
 const active=()=>modal==='smith'||modal==='enchanter';
 const source=o=>p.gear.includes(o)?'已穿戴':vault.items.includes(o)?'仓库 · 第 '+(1+floor((o.gy||0)/PAGE_ROWS))+' 页':'背包';
 const icon=k=>'<span class="uw-icon"><span data-sprite="'+esc(k)+'"></span></span>';
 const action=(label,cmd='apply',disabled=false,cls='primary')=>'<button type="button" class="u2-btn '+cls+'" data-work="'+esc(cmd)+'"'+(disabled?' disabled':'')+'>'+label+'</button>';
 const missing=()=>gone;
 let gone=false,filter='',menu=false,pending=null,previous=null,prior=null,ctx=null,offsets={},reveal=false,focusKey='';
 function reset(){
  pending=previous=prior=ctx=null;gone=menu=false;filter=focusKey='';offsets={};reveal=true;
  forgeResult=chosenRune=fusionSacrifice=null;runeInputs=[];reforgeLocks.clear();
  U2Temper.reset?.();U2Craft.reset?.();U2Runes.reset?.()
 }
 function before(k){
  if(k!=='smith'&&k!=='enchanter')return;
  const bulk=smithTab==='salvage'&&k==='smith'?bulkSalvageMode:'';
  reset();bulkSalvageMode=bulk
 }
 function lost(){
  chosenGear=forgeResult=fusionSacrifice=prior=previous=null;reforgeLocks.clear();gone=true
 }
 function costs(rows){
  return '<div class="uw-costs">'+rows.filter(([k,n])=>k&&n>0).map(([k,n,stack])=>{
   const coin=k==='coin',has=stack?stack.count:coin?campGold():countCampItem(k);
   const bag=stack?(p.bag.includes(stack)?has:0):coin?p.gold:p.bag.reduce((a,o)=>a+(o.key===k&&!Econ.mercy(o)?o.count:0),0);
   const drawn=min(n,bag),store=min(n,has)-drawn;
   const label=stack?stack.name:coin?'金币':catalog[k]?.[1]||k;
   return '<div class="uw-fee'+(n>has?' short':'')+'">'+icon(k)+'<span>'+esc(label)+'</span><strong>'+fmt(n)+'</strong><span>持有 '+fmt(has)+(n<=has?' → '+fmt(has-n):'')+'</span>'+
    (n>has?'<b>缺 '+fmt(n-has)+'</b>':'')+(store?'<small>背包 '+fmt(drawn)+'　仓库 '+fmt(store)+'</small>':'')+'</div>'
  }).join('')+'</div>'
 }
 function cross(){
  if(!chosenGear)return '';
  return '<div class="uw-cross">'+['temper','reforge','socket'].filter(k=>k!==smithTab).map(k=>{
   const locked=station(k)!==modal&&!npcRebuilt(station(k));
   return action((locked?'待重建 · ':'去')+titles[k],k,locked,'')
  }).join('')+(!p.gear.includes(chosenGear)&&smithTab!=='craft'?action('对比穿戴','uw-compare',false,''):'')+'</div>'
 }
 const category=g=>g.type===0?'w-'+family(g.key):'s-'+g.type;
 const label=k=>!k?'全部装备':k.startsWith('s-')?gearSlotNames[+k.slice(2)]:weaponFamilies[k.slice(2)]?.name||'武器';
 function list(c){
  const groups={'已穿戴':[],'背包':[],'仓库':[]};
  const allowed=smithTab==='salvage'?c.equipment.filter(o=>!p.gear.includes(o)):smithTab==='reforge'?c.reforgeable:smithTab==='ascend'?c.ascendable:
   smithTab==='inherit'?c.equipment.filter(o=>o.grade===4):smithTab==='socket'?c.socketable:c.equipment;
  const items=c.equipment.filter(o=>allowed.includes(o)||o===c.g);
  const cats=['',...new Set(items.map(category))];
  if(!cats.includes(filter))filter='';
  let count=0;
  for(const o of items){
   if(filter&&category(o)!==filter)continue;
   groups[source(o).split(' · ')[0]].push(o);count++
  }
  let html='<div class="uw-tools"><b>选择装备</b>'+action(esc(label(filter))+(menu?' ▴':' ▾'),'uw-filter',false,'')+'</div>';
  if(menu)html+='<div class="uw-menu">'+cats.map(k=>action(esc(label(k)),'uw-cat-'+k,false,k===filter?'on':'')).join('')+'</div>';
  html+='<div data-uw-scroll="equipment" class="uw-list">'+Object.entries(groups).map(([name,rows])=>{
   if(!rows.length)return '';
   return '<div class="uw-group">'+name+'<span>'+rows.length+'</span></div>'+rows.map(o=>{
    const selected=o===c.g&&!bulkSalvageMode,loc=vault.items.includes(o)?'第 '+(1+floor((o.gy||0)/PAGE_ROWS))+' 页 · ':'';
    const meta=smithTab==='socket'?'镶孔 '+(o.runes||[]).length+'/'+(o.sockets||0):'评分 '+gearScore(o);
    return '<button class="uw-row" data-work="'+o.id+'" aria-pressed="'+!!selected+'" type="button">'+icon(o.key)+
     '<span><b style="color:'+itemColor(o)+'">'+esc(itemName(o))+'</b><small>'+loc+esc(gearSlotNames[o.type])+' · '+meta+(o.locked?' · 已锁定':'')+'</small></span></button>'
   }).join('')
  }).join('')+(count?'':'<div class="uw-empty">没有符合条件的装备</div>')+'</div>';
  return html
 }
 const moduleFor=()=>smithTab==='temper'||smithTab==='reforge'?U2Temper:smithTab==='craft'||smithTab==='salvage'?U2Craft:smithTab==='socket'||smithTab==='fuse'?U2Runes:advanced;
 const tips={temper:'强化材料优先从背包扣除，不足时使用仓库。',reforge:'点选想保留的词条，核对费用后再洗练。',socket:'卸下符文免费，符文会退回背包或仓库。',craft:'选定图纸和材料，查看品质概率。',salvage:'锁定和已穿戴的装备不会拆解。',fuse:'同品质符文可以升品，神话符文可以二合一自选。',ascend:'升阶保留强化与符文，折损可前往传承补完。',inherit:'融合消耗祭品，祭品的符文会退回背包或仓库。'};
 function render(state,note){
  const pane=el('panel'),tabs=modal==='smith'?smith:state.enchants,mod=moduleFor();
  const was=pane.contains(document.activeElement),last=focusKey||document.activeElement?.dataset.work;
  focusKey='';
  if(ctx)for(const n of pane.querySelectorAll('[data-uw-scroll]'))offsets[n.dataset.uwScroll]=n.scrollTop;
  if(prior&&state.g?.id===prior.id&&JSON.stringify(state.g)!==JSON.stringify(prior))previous=prior;
  prior=null;
  if(gone&&!state.g&&!bulkSalvageMode&&!['craft','fuse'].includes(smithTab))note=state.reason='原装备已不在此处，请重新选择';
  ctx={...state,note,previous};
  const title=modal==='smith'?'铁匠 · 铁山':'刻纹师 · 卢恩';
  const header='<header class="uc-head"><div><button class="uc-link" type="button" data-u2-services>营地服务</button></div>'+U2UI.heading(title)+
   '<div class="uc-context">'+icon('coin')+'<b>'+fmt(campGold())+'</b>'+U2UI.close(U2Camp.returnService()?'返回目录':'返回营地')+'</div></header>';
  const rail='<nav class="uw-rail" aria-label="'+title+'">'+tabs.map(k=>'<button type="button" class="u2-tab'+(k===smithTab?' on':'')+'" data-work="'+k+'" aria-pressed="'+(k===smithTab)+'">'+titles[k]+'</button>').join('')+'</nav>';
  const v=mod.view(ctx);
  pane.className='panel u2-work';pane.dataset.workTab=smithTab;
  pane.innerHTML=header+rail+'<div class="uw-grid"><section class="uw-left">'+(v.left??list(ctx))+'</section><section class="uw-center">'+v.center+'</section><section class="uw-right">'+v.right+'</section></div>'+
   '<footer class="uw-foot"><span id="feedback" role="status" class="'+(note?'uw-result':'')+'">'+esc(note||tips[smithTab])+'</span>'+U2UI.hint('Esc 返回','LB / RB 切换　B 返回')+'</footer>';
  pane.scrollTop=0;
  fillArt(pane);mod.mount?.(ctx);hud();
  for(const n of pane.querySelectorAll('[data-uw-scroll]'))n.scrollTop=offsets[n.dataset.uwScroll]||0;
  if(reveal)pane.querySelector('.uw-row[aria-pressed=true]')?.scrollIntoView({block:'nearest'});
  reveal=false;
  gpClearModalFocus();
  if(was||gpState.connected){
   const b=U2UI.actions(pane).find(b=>b.dataset.work===last)||pane.querySelector('.uw-rail .on');
   if(gpState.connected)gpSetFocus(b);else b.focus({preventScroll:true})
  }
 }
 function signature(){
  return JSON.stringify([modal,smithTab,chosenGear,chosenRune,fusionSacrifice,bulkSalvageMode,[...reforgeLocks],p.gold,p.bag,p.gear,vault.items,workCost()])
 }
 function review(key,data){
  const d=document.createElement('dialog');
  d.className='uw-review';d.setAttribute('aria-labelledby','uw-confirm-title');
  d.innerHTML='<h3 id="uw-confirm-title">'+esc(data.title)+'</h3><div class="uw-check">'+data.html+'</div><div class="uw-decide">'+
   action(data.label?'取消':'返回','uw-cancel',false,'')+(data.label?action(data.label,'uw-confirm'):'')+'</div>';
  pending={key,signature:signature(),d};
  d.addEventListener('cancel',e=>{e.preventDefault();route('uw-cancel')});
  el('panel').append(d);fillArt(d);d.showModal();U2UI.focus(d.querySelector('[data-work=uw-cancel]'))
 }
 function route(key){
  if(pending){
   if(key!=='uw-cancel'&&key!=='uw-confirm')return;
   const saved=pending;pending=null;saved.d.close();saved.d.remove();gpClearModalFocus();
   const original=el('panel').querySelector('[data-work="'+saved.key+'"]');
   if(key==='uw-cancel'||saved.key==='uw-compare'){original?.focus({preventScroll:true});if(gpState.connected)gpSetFocus(original);return}
   if(saved.signature!==signature()||!original||original.disabled||chosenGear&&![...p.gear,...p.bag,...vault.items].includes(chosenGear)){
    renderSmith('装备或消耗已变化，请重新核对');return
   }
   key=saved.key
  }else{
   if(chosenGear&&![...p.gear,...p.bag,...vault.items].includes(chosenGear)){
    lost();renderSmith('原装备已不在此处，请重新选择');return
   }
   if(key==='uw-compare'&&chosenGear){
    review(key,{title:'对比穿戴',html:'<div class="uf-compare">'+gearCompareHTML(chosenGear)+'</div>'});return
   }
   if(Object.hasOwn(titles,key)){
    const next=station(key);
    if(next!==modal&&!npcRebuilt(next))return;
    if(['ascend','inherit'].includes(key)&&!showAdvancedGear())return;
    const reselect=gone;reset();gone=reselect;bulkSalvageMode='';smithTab=key;
    if(next!==modal)panel(next);else renderSmith();
    sound('pack');return
   }
   if(key==='uw-filter'||key.startsWith('uw-cat-')){
    if(key!=='uw-filter'){filter=key.slice(7);reveal=true;offsets.equipment=0}
    menu=key==='uw-filter'&&!menu;focusKey='uw-filter';renderSmith();return
   }
   const mod=moduleFor();
   if(mod.command?.(key,ctx))return;
   if(/^\d+$/.test(key)&&ctx.equipment.some(o=>o.id===Number(key))){
    gone=menu=false;fusionSacrifice=previous=chosenRune=null;mod.reset?.()
   }
   if(key==='apply'&&ctx.reason&&!(smithTab==='craft'&&forgeResult))return;
   if(key==='apply'||key==='resetTemper'||key==='rerollMythic'){
    const data=mod.review?.(key,ctx);
    if(data){review(key,data);return}
    if(key!=='apply'||['reforge','salvage','inherit'].includes(smithTab))return
   }
  }
  if(key==='apply'||key==='restoreRoll'||key==='resetTemper'||key==='rerollMythic'||key.startsWith('unsocket-')){
   prior=chosenGear?structuredClone(chosenGear):null
  }
  return key
 }
 const surface=()=>el('panel').querySelector('dialog[open]')||el('panel');
 function back(){
  if(pending)route('uw-cancel');
  else if(surface().matches('dialog'))surface().querySelector('[data-work=cancelRune]')?.click();
  else if(menu)route('uw-filter');
  else if(el('panel').querySelector('[data-work=ur-back]'))route('ur-back');
  else leavePanel()
 }
 function key(e){
  if(!active())return false;
  const code=e.code,root=surface();
  if(pending&&['ArrowDown','ArrowUp','PageDown','PageUp'].includes(code)){
   root.querySelector('.uw-check').scrollBy(0,(code.endsWith('Up')?-1:1)*root.clientHeight*.45);return true
  }
  if(code==='Escape'||logicalKey(code)==='KeyG'){if(!e.repeat)back();return true}
  if(code==='Tab'){
   const buttons=U2UI.actions(root),i=buttons.indexOf(document.activeElement);
   buttons[(i<0?0:i+(e.shiftKey?-1:1)+buttons.length)%buttons.length]?.focus();return true
  }
  if(code.startsWith('Arrow')){
   gpState.focusEl=document.activeElement;U2UI.moveFocus(root,(code==='ArrowRight')-(code==='ArrowLeft'),(code==='ArrowDown')-(code==='ArrowUp'));return true
  }
  if((code==='Enter'||code==='Space')&&root.contains(document.activeElement)){
   if(!e.repeat)document.activeElement.click();return true
  }
  return root.matches('dialog')
 }
 function pad(just,fire,dx,dy){
  if(!active())return false;
  const root=surface();
  if(just(1)||just(9)){back();return true}
  if(root===el('panel')&&(just(4)||just(5))){
   const tabs=[...root.querySelectorAll('.uw-rail button')],i=tabs.indexOf(root.querySelector('.uw-rail .on'));
   tabs[(i+tabs.length+(just(4)?-1:1))%tabs.length]?.click();return true
  }
  if(!root.contains(gpState.focusEl))gpSetFocus(root.querySelector('[data-work=uw-cancel],[data-work=cancelRune],.uw-rail .on'));
  if(fire&&dy&&pending)root.querySelector('.uw-check').scrollBy(0,dy*root.clientHeight*.45);
  else if(fire)U2UI.moveFocus(root,dx,dy);
  if(just(0))gpState.focusEl?.click();
  return true
 }
 const name=o=>'<b style="color:'+itemColor(o)+'">'+esc(itemName(o))+'</b>';
 const tag=o=>name(o)+'<small>'+source(o)+' · 评分 '+gearScore(o)+'</small>';
 const info=(title,detail)=>'<div class="uw-line"><span>'+title+'</span><b>'+detail+'</b></div>';
 const change=(a,b)=>a===b?a:a+' → <em>'+b+'</em>';
 const hint=t=>'<p class="uw-hint">'+esc(t)+'</p>';
 function mainGear(g){
  return '<div class="uw-main">'+icon(g.key)+tag(g)+'</div>'+info('主属性',gearStat(g))+info('天然血统',pct(g.origRollRatio))+
   info('当前系数',pct(g.ascendFactor))+'<div class="uw-stats">'+gearMods(g).map(m=>'<div class="uw-line"><span>'+modLine(m)+'</span></div>').join('')+'</div>'+
   info('符文孔 '+g.runes.length+' / '+g.sockets,g.runes.map(r=>esc(runeDefs[r].name)).join(' · ')||'未镶嵌')
 }
 function ascend({g,reason,ascCore,ascCoreNeed,ascGold}){
  const next=structuredClone(g),ok=canAscend(g),tier=gearTiers[g.tier].label;
  if(ok)upgradeTier(next);
  const dest=gearTiers[next.tier].label;
  const detail=ok?'<h3>升阶预览</h3>'+info('装备阶位',change(tier,dest))+info('强化上限',change('+'+gearMaxPlus(g),'+'+gearMaxPlus(next)))+
   info('主属性',change(gearStat(g),gearStat(next)))+info('升阶系数',change(pct(g.ascendFactor),pct(next.ascendFactor)))+
   hint('强化、突破星与镶嵌符文均保留。可在传承中补完至 '+pct(next.ascendCap)+'。')+
   costs([[ascCore,ascCoreNeed],['coin',ascGold]]):'<h3>当前阶位 · '+tier+'</h3>';
  return {center:'<div class="uw-scroll">'+mainGear(g)+'</div>'+cross(),
   right:'<div class="uw-scroll">'+detail+'</div>'+hint(reason)+action(ok?'升至'+dest:'装备升阶','apply',!!reason)}
 }
 const runeReturns=o=>o.runes.length?'返还 '+o.runes.map(r=>esc(runeDefs[r].name)).join('、'):'祭品未镶嵌符文';
 function fusion(g,o){
  const next=structuredClone(g);
  mergeGearStats(next,o);
  return '<div class="uw-pair">'+info('保留主体',tag(g))+info('销毁祭品',tag(o))+'</div>'+
   info('天然血统',change(pct(g.origRollRatio),pct(next.origRollRatio)))+info('原生品质',change(pct(g.mods[0].roll),pct(next.mods[0].roll)))+
   info('主属性',change(gearStat(g),gearStat(next)))+hint(runeReturns(o))
 }
 function blocked(g,o){
  if(!o)return '选择同款祭品';
  if(!canSacrifice(o,g)||!g.mods[0]||!o.mods[0])return '祭品不符合融合条件';
  return hasRoomForRunes([[o.id,1]],o.runes)?'':'背包和仓库没有空间接收返还的符文'
 }
 function inherit({g,offers,ascGold}){
  const ck=coreFor(g),donor=fusionSacrifice,can=canRestore(g);
  const next=pct(restoredFactor(g));
  const restore='<h3>升阶精洗</h3>'+(can?info('系数 · 上限 '+pct(g.ascendCap),change(pct(g.ascendFactor),next))+
   costs([[ck,1],['coin',ascGold]])+action('精洗至 '+next,'restoreRoll',countCampItem(ck)<1||campGold()<ascGold,'uw-restore'):
   hint(g.ascendCount?'已补完至 '+pct(g.ascendCap):'装备升阶后可在这里补完系数。'));
  const pick=offers.map(o=>'<button type="button" class="uw-row" data-work="donor-'+o.id+'" aria-pressed="'+(donor===o)+'">'+icon(o.key)+'<span>'+tag(o)+'</span></button>').join('');
  const locked=blocked(g,donor);
  const summary=donor&&donor.mods[0]&&g.mods[0]?fusion(g,donor):hint('同款、同阶或更高阶，未穿戴且未锁定。融合保留较高血统和原生品质。');
  const center='<div class="uw-scroll">'+mainGear(g)+'</div>'+cross();
  const right='<div class="uw-scroll" data-uw-scroll="inherit">'+restore+'<h3>装备融合</h3>'+summary+
   (pick||hint('没有可选祭品'))+'</div>'+(donor&&locked?hint(locked):'')+action('核对融合','apply',!!locked);
  return {center,right}
 }
 const advanced={
  view(c){
   if(!c.g||smithTab==='inherit'&&c.g.grade!==4)return {center:'<div class="uw-empty">'+esc(c.reason)+'</div>'+cross(),right:''};
   return smithTab==='ascend'?ascend(c):inherit(c)
  },
  review(key,{g}){
   if(smithTab==='inherit'&&key==='apply'&&!blocked(g,fusionSacrifice))return {
    title:'确认融合',html:fusion(g,fusionSacrifice)+hint('融合后祭品永久消失，主体的强化、镶嵌和其他词条不变。'),label:'销毁祭品并融合'}
  }
 };
 return {before,render,route,key,pad,lost,missing,costs,action,source,cross}
})();
