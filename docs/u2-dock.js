'use strict';
// U2-I · The dock owns navigation only. The simulation rechecks every quote and
// remains the only place where a payment, deposit or change of night can occur.
const U2Dock=(()=>{
 const pane=()=>el('panel');
 const active=()=>modal==='exDock'||modal==='retreat'&&exActive();
 const fmt=n=>Econ.format(n)+' 金';
 const sprite=key=>'<span data-sprite="'+key+'"></span>';
 const find=cmd=>pane().querySelector('[data-do="'+cmd+'"]');
 const hint=(key,pad)=>mobile&&!gpState.connected?'':'<kbd>'+(gpState.connected?pad:key)+'</kbd>';
 const gold=s=>'<strong class="ud-gold">'+s+'</strong>';
 const safe=s=>'<strong class="ud-safe">'+s+'</strong>';
 const danger=s=>'<strong class="ud-danger">'+s+'</strong>';
 let owner=null,choice='',itemCmd='',scroll=0,usingKeys=false;
 // Small pixel silhouettes for route choices. Items themselves use inventory art.
 const paths={
  home:['M1 13h14v2H1zM2 7h12v6H2zM1 5h14v2H1zM3 3h10v2H3zM5 1h6v2H5z','M5 13V9h1V8h4v1h1v4zM3 5h10v1H3z'],
  deep:['M2 2h12v3H2zM4 6h10v3H4zM6 10h8v3H6z','M3 2h11v1H3zM5 6h9v1H5zM7 10h7v1H7zM10 14h5v1h-5z'],
  ship:['M1 6h14v8H1zM2 3h12v3H2zM3 2h10v1H3z','M2 4h12v1H2zM1 7h14v1H1zM7 6h2v4H7zM2 11h1v2H2zM13 11h1v2h-1z'],
  cancel:['M6 2h4v2H6zM4 4h8v2H4zM2 6h12v4H2zM4 10h8v2H4zM6 12h4v2H6z','M8 3h2v3H8zM7 6h2v4H7zM6 10h2v3H6z'],
  pin:['M3 2h10v7H3zM5 9h6v2H5zM6 11h4v2H6zM7 13h2v2H7z','M6 4h4v3H6z'],
  start:['M6 1h4v2H6zM4 3h8v2H4zM2 5h12v6H2zM4 11h8v2H4zM6 13h4v2H6z','M6 5h4v6H6zM4 7h8v2H4z'],
  crown:['M1 4h2v2h2v2h1V5h1V3h2v2h1v3h1V6h2V4h2v7H1zM2 12h12v2H2z','M2 9h12v2H2zM7 7h2v2H7z']
 };
 function art(key){
  if(key==='scroll')return sprite('home');
  const [ink,light]=paths[key];
  return '<svg aria-hidden="true" viewBox="0 0 16 16" shape-rendering="crispEdges" class="ud-'+key+'"><path fill="currentColor" d="'+ink+'"/><path fill="'+(key==='cancel'||key==='pin'||key==='start'?'#1d2234':'#ffe8ac')+'" d="'+light+'"/></svg>'
 }
 function head(title,context,back=''){
  return '<header class="ud-head"><h2><i></i>'+title+'</h2><span>'+context+' · 第 '+cycle+' 夜</span>'+
   '<b>'+art('crown')+'王印 '+trip.ex.seals+'</b>'+
   (back?'<button type="button" class="u2-close" data-do="'+back+'">'+hint('Esc','B')+(back==='ex-reset'?'取消寄送':U2Pause.fromPause()?'返回暂停':'继续探索')+'</button>':'')+'</header>'
 }
 function preview(rows){
  let nav='',pages='';
  for(const [cmd,name,tag,title,copy,label,disabled] of rows){
   const on=choice===cmd;
   nav+='<button type="button" data-do="ud-'+cmd+'" aria-pressed="'+on+'">'+art(cmd)+'<span>'+name+'</span><small>'+tag+'</small></button>';
   pages+='<section class="ud-preview" data-page="'+cmd+'"'+(on?'':' hidden')+'>'+
    '<div class="ud-cover"><h3>'+title+'</h3></div><div class="ud-lines">'+copy.map(s=>'<p>'+s+'</p>').join('')+'</div>'+
    button(label,'ex-'+cmd,true,disabled)+'</section>'
  }
  return '<div class="ud-split"><nav class="ud-menu" aria-label="选择去向">'+nav+'</nav><div class="ud-right" aria-live="polite">'+pages+'</div></div>'
 }
 function guide(){
  pane().classList.add('ud','ud-guide');
  const q=exExitAt(),near=exNearestExit(),seconds=exCfg('core').exitSeconds[mode];
  const scroll=p.bag.some(o=>o.kind==='return');
  const blocked=activeRift||trip.ex.exit;
  const rules=mode?gold('此难度无法原路返回或使用回城卷轴。'):'原入口和回城卷轴只能回营。';
  const hold='守住光圈 '+seconds+' 秒，离开光圈取消读秒。';
  const rows=[['pin','标记出口',near?.kind==='entry'?'原入口':'最近',exExitHint(near),
   ['抵达固定出口后'+hold,safe('守圈成功或抵御追兵稳定裂隙后，可回营或深入。'),rules],
   '标记最近出口',!near]];
  if(q){
   const entry=q.kind==='entry',rift=q.kind==='rift';
   rows.unshift(['start',rift?'稳定裂隙':entry?'原路回营':'启动撤离','当前位置',rift?'裂隙已稳定':entry?'已到达原入口':'已到达固定出口',
    [activeRift?danger('正在抵御追兵，暂时无法撤离。'):rift?'已抵御追兵，可以选择去向。':hold,
     entry?gold('读秒完成后直接回营，无法深入。'):safe('回营带回战利品，深入消耗 1 枚王印。'),
     entry?'想去下一夜，请前往固定出口或撤离裂隙。':rules],
    rift?'选择去向':trip.ex.exit?'继续守圈':entry?'启动读秒 · 回营':'启动撤离',!!activeRift])
  }
  if(!mode)rows.push(['scroll','回城卷轴',scroll?'背包持有':'未携带','使用卷轴直接回营',
   ['原地施法 '+market.castTime+' 秒，完成后结束本次远征。','移动、出招或受击会中断施法，卷轴保留。',
    blocked?danger('正在撤离，暂时无法使用。'):!scroll?gold('背包里没有回城卷轴。'):gold('本图未取物品将留下。')],
   '使用回城卷轴',!!blocked||!scroll]);
  choice=rows[0][0];
  return head('撤离方式',modes[mode].name,'back')+preview(rows)
 }
 function html(){
  if(owner!==exDock){
   owner=exDock;choice='home';itemCmd='';scroll=0;usingKeys=false
  }
  const shipping=exDock.shipping;
  pane().classList.add('ud',shipping?'ud-shipping':'ud-route');
  const flag=exDock.kind==='rift'?'裂隙稳定':'出口安全';
  const error=exBusy?'<p class="ud-alert" role="alert">未能深入 · 保留本夜和原物，请检查存档空间后重试。</p>':'';
  if(shipping)return head('寄送至营地',flag,'ex-reset')+error+shipment();
  const n=trip.ex.seals,night=cycle+1,seal=n?'1 王印':gold('缺 1 王印');
  const advance='第 '+night+' 夜 · 敌人更强，收益更高。';
  const price=n?gold('消耗 1 枚王印，剩余 '+(n-1)+' 枚。'):danger('还差 1 枚王印，可击败区域首领获取。');
  const lost=gold('本图未取物品将留下。');
  return head('回营还是深入',flag)+error+preview([
   ['home','带回战利品','回营','返回余烬营地',[safe('保留装备、背包和保险匣物品。'),
    n?'兑现 '+n+' 枚王印，本次祝福结束。':'本次祝福结束，无需王印即可回营。',lost],'带回战利品 · 回营'],
   ['deep','直接深入',seal,'前往第 '+night+' 夜',[advance,safe('保留祝福与随身物品。'),price,lost],'直接深入 · 1 王印',!n],
   ['ship','寄送后深入',seal,'先寄回，再深入',[advance,safe('保留祝福，其余随身物品带入下一夜。'),price,lost],'选择寄送物品',!n],
   ['cancel','留下探索',hint('Esc','B'),'留在第 '+cycle+' 夜',['回到当前区域，继续搜刮或战斗。',safe('不花费王印，保留当前祝福。'),
    '之后可再次选择撤离。'],'继续探索']
  ])
 }
 function hold(items,w,h){
  const layout=[];
  if(!exPack(items,layout))return danger('寄送格放不下，请取消部分物品。');
  return '<div class="ud-hold" style="--cols:'+w+';--rows:'+h+'">'+
   items.map((o,i)=>{
    const pos=layout[i],turned=(pos.w!==o.w)!==o.turned,label=U2UI.escape(itemName(o))+' ×'+o.count;
    return '<span data-item="'+o.id+'" class="'+(turned?'ud-turn':'')+'" role="img" title="'+label+'" aria-label="'+label+'" style="grid-column:'+(pos.x+1)+' / span '+pos.w+';grid-row:'+(pos.y+1)+' / span '+pos.h+'">'+sprite(o.key)+'</span>'
   }).join('')+'</div>'
 }
 function shipment(){
  const {shipWidth:w,shipHeight:h}=exCfg('core'),q=exQuote(),rest=p.gold-q.fee;
  const rows=p.bag.filter(exCargoShip).map(o=>{
   const selected=q.items.includes(o),blocked=!selected&&!exPack(q.items.concat(o));
   const warning=exCargoBeforeShip(o);
   const item=U2UI.escape(itemName(o))+' ×'+o.count;
   return '<button type="button" class="ud-pick" aria-pressed="'+selected+'" data-do="ex-pick-'+o.id+'"'+(blocked?' disabled':'')+'>'+
    sprite(o.key)+'<span><b'+(o.grade?' style="color:'+itemColor(o)+'"':'')+'>'+item+'</b><small>'+o.w+'×'+o.h+'　估值 '+fmt(price(o))+(o.locked?' · 已锁定':'')+'</small>'+
    (warning?'<small class="ud-gold">'+warning+'</small>':'')+'</span>'+
    '<em>'+(blocked?'放不下':selected?'已选':'选入')+'</em></button>'
  }).join('');
  const count=q.items.length,space=q.items.reduce((n,o)=>n+o.w*o.h,0);
  const title=count===1?U2UI.escape(itemName(q.items[0]))+' ×'+q.items[0].count:'寄送格';
  const warn=rest<0?danger('还差 '+fmt(-rest)):count?'付款后余 '+fmt(rest):'随身 '+fmt(p.gold);
  const cost=trip.ex.seals?'王印 '+trip.ex.seals+' → '+(trip.ex.seals-1):danger('还差 1 枚王印');
  const line=(label,sum)=>'<p><span>'+label+'</span><b>'+sum+'</b></p>';
  return '<div class="ud-split"><div class="ud-stock"><h3>背包内可寄送<small>已选 '+count+' 组</small></h3>'+
   '<nav class="ud-menu" aria-label="勾选寄送物品">'+(rows||'<p>背包内没有可寄送的物品。</p>')+'</nav></div>'+
   '<div class="ud-bill"><div class="ud-lines" aria-live="polite"><div class="ud-space">'+hold(q.items,w,h)+
   '<div><h3>'+title+'</h3><p>'+w+'×'+h+'　占用 '+space+' / '+w*h+' 格</p><p>'+gold('仓满时转为待领')+'</p></div></div>'+
   line('寄送估值',fmt(q.value))+line('运费',q.fee?danger(fmt(q.fee)):fmt(0))+
   '<div class="ud-balance"><b>'+warn+'</b><span>'+cost+'</span></div>'+
   '<small>寄出后不计入随身带回委托。确认时才扣费并进入第 '+(cycle+1)+' 夜。</small></div>'+
   button('寄送并深入 · 1 王印','ex-deep',true,!q.valid||!count||!trip.ex.seals)+'</div></div>'
 }
 function first(){
  return pane().querySelector('.ud-menu button[aria-pressed=true]:enabled')||pane().querySelector('.ud-menu button:enabled')||pane().querySelector('.u2-close')
 }
 function after(k){
  if(k!=='exDock'&&k!=='retreat'||!pane().classList.contains('ud'))return;
  fillArt(pane());
  const shipping=k==='exDock'&&exDock.shipping;
  if(shipping)pane().querySelector('.ud-menu').scrollTop=scroll;
  const picked=shipping&&itemCmd&&find(itemCmd);
  if(gpState.connected||usingKeys&&k==='exDock')U2UI.focus(picked&&!picked.disabled?picked:first())
 }
 function select(command){
  choice=command.slice(3);
  pane().querySelectorAll('.ud-menu button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.do===command));
  pane().querySelectorAll('.ud-preview').forEach(s=>s.hidden=s.dataset.page!==choice)
 }
 function action(cmd){
  if(!active())return false;
  if(modal==='retreat'&&cmd==='back'&&U2Pause.fromPause()){back();return true}
  if(cmd.startsWith('ud-')){select(cmd);return true}
  if(modal==='exDock'){
   if(cmd.startsWith('ex-pick-')){
    itemCmd=cmd;
    scroll=pane().querySelector('.ud-menu').scrollTop
   }
   if(cmd==='ex-reset'){choice='ship';itemCmd='';scroll=0}
  }
  return false
 }
 function current(){
  const b=document.activeElement;
  return pane().contains(b)&&b.matches('button:enabled')&&b.offsetWidth?b:first()
 }
 function move(dx,dy){
  const root=pane(),list=[...root.querySelectorAll('.ud-menu button:enabled')],b=current();
  const go=root.querySelector('.ud-preview:not([hidden]) .btn:enabled,.ud-bill .btn:enabled');
  const back=root.querySelector('.u2-close'),selected=first();
  const target=exDock?.shipping&&itemCmd?find(itemCmd):null;
  if(dx>0)return U2UI.focus(go||back||selected);
  if(dx<0)return U2UI.focus(target&&!target.disabled?target:selected);
  if(!dy)return;
  if(b===go||b===back)return U2UI.focus(dy<0&&b===go&&back?back:dy>0&&b===back&&go?go:selected);
  if(!list.length)return;
  const next=list[(list.indexOf(b)+dy+list.length)%list.length];
  if(next.dataset.do.startsWith('ud-'))select(next.dataset.do);
  U2UI.focus(next)
 }
 function confirm(){
  const b=current();
  b?.click();
  if(b?.dataset.do.startsWith('ud-'))U2UI.focus(pane().querySelector('.ud-preview:not([hidden]) .btn:enabled'))
 }
 function key(e){
  if(!active()||e.altKey||e.ctrlKey||e.metaKey)return false;
  const code=e.code,dx=Number(code==='ArrowRight')-Number(code==='ArrowLeft'),dy=Number(code==='ArrowDown')-Number(code==='ArrowUp');
  if(!dx&&!dy&&!['Enter','Space','Tab','Escape'].includes(code))return false;
  usingKeys=true;
  if(dx||dy)move(dx,dy);
  else if(code==='Tab'){
   const all=U2UI.actions(pane()),b=all[(all.indexOf(current())+(e.shiftKey?-1:1)+all.length)%all.length];
   if(b?.dataset.do.startsWith('ud-'))select(b.dataset.do);
   U2UI.focus(b)
  }else if(!e.repeat){
   if(code==='Escape')back();else confirm()
  }
  return true
 }
 function back(){
  if(modal==='exDock')exAction(exDock.shipping?'ex-reset':'ex-cancel');
  else if(U2Pause.fromPause())panel('pause');
  else leavePanel()
 }
 function pad(just,fire,dx,dy){
  if(!active())return false;
  if(just(1)||just(9))back();
  else if(just(0))confirm();
  else if(fire)move(dx,dy);
  return true
 }
 return {html,guide,after,action,move,key,pad}
})();
