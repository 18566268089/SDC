'use strict';
// U2-I. The receipt is a historical snapshot. A claim or redemption only
// changes the current camp queues, never the prices or balances on the receipt.
const U2Report=(()=>{
 const pane=()=>el('panel'),esc=s=>U2UI.escape(s),fmt=n=>Econ.format(n??0);
 const money=n=>fmt(n)+' 金',sign=n=>(n>0?'+':'')+money(n);
 const tone=n=>n>0?'gain':n<0?'loss':'';
 const btn=(cmd,label,cls='')=>'<button type="button" data-do="'+cmd+'" class="'+cls+'">'+label+'</button>';
 const field=(key,value,cls='')=>'<div class="ur-field"><span>'+key+'</span><b class="'+cls+'">'+value+'</b></div>';
 const group=(label,n,unit='组')=>'<h3>'+label+(n==null?'':'<span>'+n+' '+unit+'</span>')+'</h3>';
 const msg=s=>'<p class="ur-msg">'+s+'</p>';
 const itemIcon=k=>Object.hasOwn(catalog,k)?'<span data-sprite="'+esc(k)+'"></span>':'';
 const current=()=>modal==='summary'&&lastRunSummary?.ex;
 let tab='',archive='',review=false,receipt=null,focus='',pos=0;
 function before(next){
  if(next==='chronicle'&&modal!=='chronicle'){
   archive=home&&exProfile.last?'latest':'career'
  }
  if(next!=='summary'||!lastRunSummary?.ex)return;
  if(modal!=='summary'&&(modal!=='recovery'||receipt!==lastRunSummary)){
   review=modal==='chronicle';
   tab='items'
  }
  receipt=lastRunSummary;
  focus=current()&&pane().contains(gpState.focusEl)?gpState.focusEl.dataset.do:'';
  pos=current()?pane().querySelector('.ur-detail')?.scrollTop||0:0
 }
 function heading(title,context,state){
  return '<header class="ur-head"><h2><i></i>'+title+'</h2><span>'+context+'</span><b>'+state+'</b></header>'
 }
 function subject(r){
  return worldTiers[r.wt].short+' · '+modes[r.mode].name+'　 第 '+r.cycle+' 夜　'+esc(r.stage)+' · '+expedition.zones[r.zone][0]
 }
 function bestItem(r){
  // Retained fresh is a quantity. Shipped fresh is already a monetary amount.
  const ledger=r.ledgerVersion===1;
  const lines=r.retained.filter(o=>o.fresh).map(o=>({...o,value:ledger?Econ.ratio(o.value,o.fresh,o.count):o.value}))
   .concat(r.shipped.filter(o=>o.fresh).map(o=>({...o,value:ledger?o.fresh:o.value,where:'已寄送'})));
  const best=lines.filter(o=>(!ledger||o.key!=='coin')&&o.value>0).sort((a,b)=>b.value-a.value)[0];
  if(!best)return '';
  return '<div class="ur-best">'+itemIcon(best.key)+'<div><small>'+(ledger?'最高价值实物':'最高价值收获')+'</small><strong>'+
   esc(best.name)+'</strong><span>'+money(best.value)+'　·　'+esc(best.where)+'</span></div></div>'
 }
 function highlights(r){
  const heart=exHeartReturnText(r);
  const badge=r.highlight==='first'&&heart&&r.firstSpecial===EX_EMBER_HEART_KEY?heart:
   r.highlight==='first'?'首次带回 · '+catalog[r.firstSpecial][1]:r.highlight==='wealth'?'千万收获 · 安全撤离':
   r.highlight==='record'?'单次带回价值刷新纪录':'';
  return (badge?'<strong class="exHighlight">'+esc(badge)+'</strong>':'')+
   (heart&&heart!==badge?'<strong class="exHeartReturn">'+esc(heart)+'</strong>':'')
 }
 function left(r){
  const dead=r.result==='death',ledger=r.ledgerVersion===1;
  const loss=r.riskVersion?'真正遗失 · 估值':'实际损失 · 估值';
  return '<aside class="ur-side exLedger"><div class="ur-art"></div><div class="ur-totals exIncome">'+
   '<div class="ur-big"><span>'+(dead?loss:'净收益 · 含物品估值')+'</span><strong class="'+tone(dead?-r.loss:r.net)+
   (fmt(dead?r.loss:r.net).length>10?' ur-wide':'')+'">'+
   (dead?fmt(r.loss):(r.net>0?'+':'')+fmt(r.net))+' <small>金</small></strong></div>'+
   (dead&&r.riskVersion?field('结算时待赎 · '+r.held.length+' 件',money(r.heldValue),'cost')+field('保留金币',money(r.gold),'aqua'):'')+
   (dead&&!r.riskVersion?field('原规则保留装备',(r.protected||0)+' 件','aqua'):'')+
   (dead?field('净收益',sign(r.net),tone(r.net)):'')+
   (ledger?field('可用金币变化',sign(r.cashDelta),tone(r.cashDelta)):msg('旧战报未单列可用金币变化。'))+
   field(dead?'保住的新收获估值':'新收获估值',money(r.lootVal))+
   (dead?field('未兑现王印',(r.earned-r.spent)+' 枚','cost'):field('寄送运费',money(r.fees),r.fees?'cost':''))+
   highlights(r)+
   (!dead?bestItem(r):'')+'</div></aside>'
 }
 function line(o,where,style='',priceTag=''){
  const qty=(o.key==='coin'&&Econ.active?'':' ×'+fmt(o.count));
  return '<div class="ur-line">'+itemIcon(o.key)+'<div><strong style="color:'+tiers[o.grade][1]+'">'+esc(o.name)+qty+
   '</strong><small class="'+style+'">'+where+'</small></div><span>'+priceTag+money(o.value)+'</span></div>'
 }
 const sorted=rows=>rows.slice().sort((a,b)=>b.grade-a.grade||b.value-a.value);
 function arrivals(r){
  const q=exProfile.pending;
  const shipped=new Set(r.shipped.map(o=>o.itemId)),seals=new Set(r.rewards.map(o=>o.itemId));
  const old=services.salvageMail?.length;
  return '<div class="ur-claim"><div><b>当前入仓待领 · '+q.length+' 组</b><small>'+
   (q.length?'含历次物品，仓位不足的部分继续待领。':'目前没有待领物品。结算时的去向保留在战报中。')+'</small></div>'+
   (q.length?(review?btn('ur-vault','定位仓库','ur-take'):btn('ex-claim','领取入仓','ur-take')):'')+'</div>'+
   q.map(o=>line({...o,value:price(o)},shipped.has(o.id)?'本趟寄送':seals.has(o.id)?'本趟王印奖励':'营地待领','cost','估值 ')).join('')+
   (exProfile.cargo?.pending?msg('委托奖励请到出征委托领取。'):'')+
   (old?msg('巴顿另存有 '+old+' 件旧打捞邮件，按原费用办理。'):'')
 }
 function items(r){
  const dead=r.result==='death',held=r.held||[],live=exProfile.priest||[];
  const shipment=o=>o.pending===true?'结算时仓满 · 待领':o.pending===false?'结算时已入仓':'已寄送 · 旧记录未分仓位';
  const risk=dead&&r.riskVersion;
  return (risk?group('结算时待赎',held.length,'件')+
   (held.length?sorted(held).map(o=>{
    const now=live.some(v=>v.tripId===r.id&&v.item.id===o.itemId);
    return line(o,'原件 #'+o.itemId+' · '+(now?'牧师保管中':'已不在待赎清单'),now?'cost':'aqua','赎价 ')
   }).join(''):msg('本趟没有装备交由牧师保管。')):'')+
   (dead?group(risk?'真正遗失':'实际损失',r.lost.length)+
    sorted(r.lost).map(o=>line(o,'阵亡遗失','loss')).join('')+
    (r.mercyLost?msg(esc(exRiskText('mercy_lost'))):''):'')+
   (r.shipped.length?group('已寄送',r.shipped.length)+sorted(r.shipped).map(o=>line(o,shipment(o),o.pending?'cost':'aqua')).join(''):'')+
   group('随身保留',r.retained.length)+sorted(r.retained).map(o=>line(o,esc(o.where)+(o.fresh?' · 新 '+fmt(o.fresh):''),'aqua')).join('')+
   (r.rewards.length?group('王印奖励',r.rewards.length)+sorted(r.rewards).map(o=>line(o,(o.milestone?o.milestone+' 印档':'基础')+
     (o.pending?' · 结算时待领':o.pending===false?' · 结算时已入仓':''),o.pending?'cost':'aqua')).join(''):'')+
   (r.order?msg(esc(r.order)):'')
 }
 function account(r){
  const ledger=r.ledgerVersion===1;
  return group('净收益 · 按结算时估值')+
   field('随身保留',money(r.value))+field('＋ 已寄送',money(exTotal(r.shipped)))+
   field('＋ 王印与委托奖励',money(r.reward))+field('− 出发时资产',money(r.start))+
   field('净收益',sign(r.net),tone(r.net))+
   (ledger?group('可用金币变化')+
    field('随身金币',fmt(r.initialGold)+' → '+money(r.gold))+
    field('王印金币已入仓',money(r.credited))+
    field('实际变化',sign(r.cashDelta),tone(r.cashDelta))+
    (r.orderValue?field('结算时委托待领估值',money(r.orderValue))+field('其中待领金币',money(r.orderGold)):'')+
    msg('物品估值和待领金币不计入当时可用金币。'):'')+
   group('途中收支')+field('售出 / 购入',fmt(r.sales)+' / '+money(r.purchases))+
   field('消耗估值 / 寄送运费',fmt(r.used)+' / '+money(r.fees))+
   (ledger?field('寄送中的新收获',money(r.shipped.reduce((n,o)=>n+o.fresh,0))):'')+
   (r.result==='death'&&r.riskVersion?msg('待赎原件未算入随身资产。赎价与真正遗失分开记录。'):'')
 }
 function stats(r){
  return group('本趟远征')+field('用时 / 探索',duration(r.elapsed)+' · '+r.areas.length+' 区')+
   field('搜索 / 击杀',fmt(r.searched)+' 箱 · '+fmt(r.kills)+' 敌')+field('普通 / 精英 / 首领',fmt(r.regular)+' / '+fmt(r.elite)+' / '+r.earned)+
   field('经验 / 武器熟练','+'+fmt(r.xp)+' / +'+fmt(r.mastery),'gain')+
   (r.unlocked.length?msg('已解锁 '+r.unlocked.map(k=>weaponFamilies[k].name).join('、')):'')+
   field('王印获得 / 深入消耗 / 兑现',r.earned+' / '+r.spent+' / '+r.redeemed)+field('区域首领',esc(r.seats)+' / 4')+
   (r.promotion?msg('新世界阶已解锁'):'')+(r.order?msg(esc(r.order)):'')+
   field('历史最高净收益',money(exProfile.bestNet))+
   (r.result==='death'?bestItem(r):'')
 }
 function select(key,label,chosen){
  return '<button type="button" data-do="ur-'+key+'" aria-pressed="'+(key===chosen)+'">'+label+'</button>'
 }
 function again(){
  const wt=min(worldTierChoice,unlockedWorldTier);
  const count=wt>=2?covenantChoice.filter(id=>covenantDefs.some(c=>c.id===id)).length:0;
  const risk=M5_ENABLED&&Econ.active?exRiskPreview():'';
  return '<div class="ur-again">'+btn('ex-again','再次出征 →')+'<div>直接出发 · '+worldTiers[wt].short+' · '+modes[modeChoice].name+
   (count?' · '+count+' 契约':'')+(risk?'<small>'+esc(risk)+'</small>':'')+'</div></div>'
 }
 function report(r){
  const dead=r.result==='death',offer=exPriestEnabled()&&dead,n=exProfile.pending.length;
  pane().classList.add('ur-report');
  if(dead)pane().classList.add('ur-death');
  if(exRetry)return U2Failures.receipt(r);
  const historical=!r.riskVersion&&M5_ENABLED&&Econ.active;
  const tabs={items:dead?'遗失与保留':'物品去向',account:'收支明细',stats:'战绩',pending:'当前待领'+(n?' · '+n:'')};
  const read={items,account,stats,pending:arrivals};
  if(!Object.hasOwn(tabs,tab))tab='items';
  return heading((dead?'阵亡':'撤离成功')+'<em>'+esc(r.reason)+'</em>',subject(r),review?'档案回看':'已保存')+
   '<main>'+left(r)+'<section class="ur-book"><nav aria-label="战报明细">'+
    Object.keys(tabs).map(k=>select(k,tabs[k],tab)).join('')+'</nav>'+
    '<div class="ur-detail" tabindex="0">'+
    (tab==='items'&&historical?msg(esc(exRiskText('past'))+' · '+esc(exRiskText('next'))):'')+
    (tab==='items'&&n?btn('ur-pending','入仓待领 '+n+' 组　查看当前清单 →','ur-alert'):'')+
    read[tab](r)+'</div></section></main>'+
   '<footer>'+(review?
    (offer?btn('ur-priest','定位牧师'):'')+btn('ur-services','营地服务')+btn('back','返回档案','primary'):
    again()+(offer&&!exMercyHasWeapon()?btn('m5-loan',exRiskText('relief')):'')+
    (offer?btn('m5-open',exRiskText('visit'),'primary'):'')+btn('back','回到营地',offer?'':'primary'))+'</footer>'
 }
 function journal(){
  const c=chronicle,r=home&&exProfile.last;
  pane().classList.add('ur-report','ur-archive');
  if(!archive||!r&&archive==='latest')archive='career';
  let body='';
  if(archive==='latest'){
   const item=bestItem(r),flag=r.result==='death';
   body=group('第 '+r.cycle+' 夜 · '+(flag?'阵亡':'撤离成功'))+msg(subject(r))+
    field('净收益',sign(r.net),tone(r.net))+
    (r.ledgerVersion===1?field('可用金币变化',sign(r.cashDelta),tone(r.cashDelta)):'')+
    (flag?field('实际损失',money(r.loss),'loss'):field('新收获估值',money(r.lootVal)))+
    highlights(r)+(r.held?.length?field('结算时待赎',r.held.length+' 件','cost'):item)+
    msg('回看保留结算时的记录，不会重复发奖。')
  }else if(archive==='career'){
   body=group('生涯战绩')+field('总出发次数 / 安全撤离率',fmt(c.runs)+' / '+(c.runs?pct(c.extracts/c.runs):'—'))+
    field('四首领通关 / 阵亡次数',c.clears+' / '+c.deaths)+field('讨伐首领总计',fmt(c.bossKills))+
    field('单局最高带出',money(c.bestLoot),'gain')+
    field('珍藏馆陈列',discoveredRelics.length+' / '+exCustodyKeys().filter(exCustodyDisplay).length)+
    field('敌群图鉴',U2Bestiary.recorded().length+' 种')+
    field('最高世界阶 / 连续远征',worldTiers[unlockedWorldTier].name+' · 第 '+(c.maxCycle||1)+' 夜')+
    field('最高契约 / 无尽深渊',(c.maxCovenants||0)+' 星 · 第 '+(c.abyssBest||0)+' 层')+
    field('首领连战',(c.rushClears||0)+' 胜'+(c.bestRushTime?' · 最快 '+duration(c.bestRushTime):''))
  }else{
   body=c.logs.map(l=>{
    const dead=l.result==='death';
    return '<article>'+field(l.result==='clear'?'四首领通关':dead?'阵亡回营':'安全撤离',
     (worldTiers[l.wt||0]||worldTiers[0]).short+' · '+modes[l.mode].name+' · 第 '+l.cycle+' 夜',dead?'loss':'gain')+
     msg('击杀 '+l.kills+(l.dps?' · DPS '+l.dps:'')+(l.parries?' · 招架 '+l.parries:'')+
      ' · '+(dead?'保留收获 ':'带出价值 ')+money(l.value))+'<small>'+new Date(l.time).toLocaleString('zh-CN',{hour12:false})+'</small></article>'
   }).join('')||msg('暂无远征记录。')
  }
  return heading('远征档案','守夜典籍','安全撤离 '+c.extracts+' 次')+
   '<main><aside class="ur-side"><div class="ur-art"></div><nav>'+
    (r?select('latest','最近战报',archive):'')+select('career','生涯战绩',archive)+select('history','历史记录',archive)+'</nav></aside>'+
   '<div class="ur-detail" tabindex="0">'+body+'</div></main>'+
   '<footer>'+btn('back','返回')+(archive==='latest'?btn('ex-review','回看最近战报','primary'):'')+'</footer>'
 }
 function active(){return (current()||modal==='chronicle')&&pane().classList.contains('ur-report')}
 function after(){
  const box=pane(),detail=box.querySelector('.ur-detail');
  if(box.classList.contains('ur-retry')){
   focus='';pos=0;U2UI.focus(box.querySelector('.primary:enabled'));return
  }
  fillArt(box);
  if(detail)detail.scrollTop=pos;
  const previous=focus&&[...box.querySelectorAll('[data-do]')].find(b=>b.dataset.do===focus);
  if(previous||gpState.connected)U2UI.focus(previous||box.querySelector('[aria-pressed=true],.ur-retry .primary'));
  focus='';pos=0
 }
 function command(raw){
  if(!active())return false;
  if(exRetry)return !['ex-retry','ex-download'].includes(raw);
  if(current()&&review){
   if(raw==='back'){panel('chronicle');return true}
   if(['ur-vault','ur-priest','ur-services'].includes(raw)){
    U2Camp.open(raw==='ur-services'?'chronicle':raw.slice(3));return true
   }
  }
  if(!raw.startsWith('ur-'))return false;
  const target=raw.slice(3);
  if(current())tab=target;else archive=target;
  const keep=gpState.connected||pane().contains(gpState.focusEl)||document.activeElement?.matches(':focus-visible');
  panel(modal);
  const box=pane();
  box.querySelector('.ur-detail').scrollTop=0;
  if(keep)U2UI.focus(box.querySelector('nav [aria-pressed=true]'));
  return true
 }
 function back(){
  if(!exRetry)pane().querySelector('[data-do=back]')?.click()
 }
 function cycleTab(dir){
  const options=[...pane().querySelectorAll('nav button')];
  if(!options.length)return;
  const i=options.findIndex(b=>b.getAttribute('aria-pressed')==='true');
  options[(i+dir+options.length)%options.length].click()
 }
 function move(dx,dy){
  const box=pane(),cur=gpState.focusEl;
  if(!cur||!box.contains(cur)){U2UI.focus(box.querySelector('nav [aria-pressed=true]')||gpEnsureFocus());return}
  if(cur.closest('nav')&&(current()?dx:dy)){cycleTab(dx||dy);return}
  U2UI.moveFocus(box,dx,dy)
 }
 function scroll(dir){
  const area=pane().querySelector('.ur-detail');
  if(area)area.scrollTop+=dir*area.clientHeight*.8
 }
 function key(e){
  if(!active()||e.altKey||e.ctrlKey||e.metaKey)return false;
  if(e.code==='Escape'||e.code==='KeyG'){if(!e.repeat)back();return true}
  if(e.code==='Tab'){
   const list=U2UI.actions(pane()),i=list.indexOf(document.activeElement);
   U2UI.focus(i<0?list.at(e.shiftKey?-1:0):list[(i+(e.shiftKey?-1:1)+list.length)%list.length]);return true
  }
  if(['PageUp','PageDown'].includes(e.code)){scroll(e.code==='PageUp'?-1:1);return true}
  const dx=Number(['ArrowRight','KeyD'].includes(e.code))-Number(['ArrowLeft','KeyA'].includes(e.code));
  const dy=Number(['ArrowDown','KeyS'].includes(e.code))-Number(['ArrowUp','KeyW'].includes(e.code));
  if(dx||dy){move(dx,dy);return true}
  if(['Space','Enter'].includes(e.code)){
   if(!e.repeat)(pane().contains(document.activeElement)&&document.activeElement.matches('button')?document.activeElement:gpEnsureFocus())?.click();
   return true
  }
  return false
 }
 function pad(just,fire,dx,dy){
  if(!active())return false;
  if(just(1)||just(9))back();
  else if(just(4)||just(5))cycleTab(just(4)?-1:1);
  else if(just(6)||just(7))scroll(just(6)?-1:1);
  else if(just(0))gpEnsureFocus()?.click();
  else if(fire)move(dx,dy);
  return true
 }
 return {report,journal,before,after,command,key,pad,reviewing:()=>review&&current()}
})();
