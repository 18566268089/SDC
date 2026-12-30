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
 // U2-U. Old four-boss saves have no shipment or cash ledger. Use the
 // original, unscaled values captured before camp migration throughout.
 const legacyNumber=n=>Number(n).toLocaleString('en-US');
 const legacyGold=n=>legacyNumber(n)+' 金';
 const legacyTitle=(title,r)=>heading(title,
  (worldTiers[r.wt]||worldTiers[0]).name+' · '+modes[r.mode].name+(r.covenants?' · '+r.covenants+' 契约':'')+'　 第 '+r.cycle+' 夜','旧版远征');
 const legacyHero=(label,value,color)=>'<div class="ur-big"><span>'+label+'</span><strong class="'+color+
  (String(value).length>12?' ur-wide':'')+'">'+value+'</strong></div>';
 const legacyArt='<div class="ur-art" aria-hidden="true"></div>';
 function retreat(){
  const free=atEntrance(),scroll=p.bag.some(o=>o.kind==='return'),blocked=!free&&!scroll;
  const action=free?'从入口撤离回营':scroll?'使用回城卷轴':'缺少回城卷轴';
  pane().classList.add('ur-report','ur-legacy','ur-retreat');
  return legacyTitle('撤离回营',{wt:worldTier,mode,cycle,covenants:activeCovenants.length})+
   '<main><aside class="ur-side">'+legacyArt+legacyHero('当前位置',free?'远征入口':'远离入口',free?'aqua':'cost')+
    msg(free?'入口可免费撤离，无需卷轴。':blocked?'返回入口可免费撤离。':'也可返回入口免费撤离。')+'</aside>'+
   '<section class="ur-detail">'+group(free?'可立即回营':blocked?'请先返回入口':'使用回城卷轴')+
    (free?'':msg(blocked?'行囊中没有回城卷轴。':'移动、攻击或受击会中断读条，卷轴保留。'))+
    '<div class="ur-rule"><b class="gain">带回营地</b><p>行囊、装备与天赋全部保留。</p></div>'+
    '<div class="ur-rule"><b class="cost">地图关闭</b><p>未拾取的战利品会随本次远征结束而消失。</p></div>'+
    '<div class="ur-rule"><b class="cost">当局祝福</b><p>'+lossNote()+'</p></div></section></main>'+
   '<footer>'+btn('back','继续探索',blocked?'primary':'')+
    (blocked?'<button type="button" data-do="retire" disabled>'+action+'</button>':btn('retire',action,'primary'))+'</footer>'
 }
 function legacyStats(r){
  const s=r.stats,rate=s.hits?pct(s.crits/s.hits):'—';
  const mark=(label,value)=>'<div><span>'+label+'</span><strong>'+value+'</strong></div>';
  return '<div class="ur-marks">'+mark('总造成伤害',legacyNumber(s.dmgDealt))+
   mark('平均秒伤',legacyNumber(round(s.dmgDealt/max(1,r.elapsed)))+'/s')+'</div>'+
   '<div class="ur-numbers">'+
    field(s.maxHitCrit?'最高单次 · 暴击':'最高单次伤害',legacyNumber(s.maxHit),s.maxHitCrit?'gain':'')+field('实战暴击率',rate)+
    field('承受伤害',legacyNumber(s.dmgTaken))+field('护盾吸收',legacyNumber(s.shieldAbs))+
    field('极限招架',s.parries+' 次')+field('极限闪避',s.dodges+' 次')+
    field('技能施放',s.skills+' 次')+field('使用血瓶',s.potions+' 瓶')+
    field('搜寻点',s.chests+' 处')+field('拾取金币','+'+legacyGold(s.gold),'gain')+
   '</div>'+field('击杀 '+legacyNumber(r.kills)+' 名','精英 '+s.elites+'　首领 '+s.bosses)
 }
 function loadout(r,win){
  const gear=win?p.gear.filter(Boolean):[];
  // The original victory panel paints one icon per worn item. Keep those
  // canvases mounted so that tab changes never draw or roll another icon.
  return field(win?'当前配装评分':'结算配装评分',legacyNumber(r.gearScore),'aqua')+
   group('当局祝福',r.boons.length,'种')+
   (r.boons.length?'<ul class="ur-boons">'+r.boons.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul>':msg('未获得祝福'))+
   (win?group('穿戴装备',gear.length,'件')+gear.map(g=>'<article class="ur-worn">'+gearInfo(g)+'</article>').join(''):'')
 }
 function legacy(r,rescued=0){
  const win=r.result==='clear',dead=r.result==='death';
  const box=pane();
  box.classList.add('ur-report','ur-legacy');
  if(win)box.classList.add('ur-win');
  if(dead)box.classList.add('ur-death');
  // lostGroups counts the entire bag plus worn items before salvage.
  // Each rescued piece came from exactly one occupied gear slot.
  const amount=dead?legacyNumber(r.lostGroups-rescued)+' 组':legacyGold(r.lootVal);
  const title=win?'长夜已尽':dead?'远征阵亡':'撤离成功';
  const details=win?
   field('秘境首领',slain+' / 4','aqua')+(record?field('首夜最快通关',duration(record)):'')+
   msg('继续探索或迎战下一夜可保留祝福。'+lossNote()):
   dead?(rescued?field('阵亡时随身物品',r.lostGroups+' 组')+field('本次打捞',rescued+' 件','cost'):'')+
    field('保险匣保留',legacyGold(r.safeVal),'aqua')+
    msg((rescued?'投保装备可在巴顿的旧版打捞邮件中赎回。':'')+'仓库与保险匣完好，血瓶已补充。'):
   field('其中保险匣',legacyGold(r.safeVal),'aqua')+msg('行囊和穿戴装备已带回。估值按旧版价格计算，只含行囊和保险匣。');
  const actions=win?btn('home','回到营地')+btn('roam','继续探索')+btn('continue','迎战第 '+(r.cycle+1)+' 夜','primary'):
   btn('back','返回营地','primary');
  return legacyTitle(title,r)+'<main><aside class="ur-side">'+legacyArt+
   (win?'':'<p class="ur-reason">'+esc(r.reason||(dead?'远征阵亡':'已返回余烬营地'))+'</p>')+
   legacyHero(win?'行囊与保险匣估值':dead?'遗失物品':'带回物品估值',amount,win?'cost':dead?'loss':'gain')+
   field('远征用时',duration(r.elapsed))+details+'</aside>'+
   '<section class="ur-book"><nav aria-label="远征战报">'+select('battle','战绩','battle')+select('kit','配装与祝福','battle')+'</nav>'+
   '<div class="ur-detail" tabindex="0"><section data-page="battle">'+legacyStats(r)+'</section>'+
   '<section data-page="kit" hidden>'+loadout(r,win)+'</section></div></section></main>'+
   '<footer>'+actions+'</footer>'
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
 function active(){return !!modal&&pane().classList.contains('ur-report')&&
  (current()||modal==='chronicle'||pane().classList.contains('ur-legacy'))}
 function after(){
  const box=pane(),detail=box.querySelector('.ur-detail');
  if(box.classList.contains('ur-legacy')){
   if(gpState.connected)U2UI.focus(box.querySelector(modal==='retreat'?'[data-do=back]':'footer .primary'));
   return
  }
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
  if(pane().classList.contains('ur-legacy')){
   if(raw!=='ur-kit'&&raw!=='ur-battle')return false;
   const box=pane();
   for(const page of box.querySelectorAll('[data-page]'))page.hidden=raw!=='ur-'+page.dataset.page;
   for(const tab of box.querySelectorAll('nav button'))tab.setAttribute('aria-pressed',tab.dataset.do===raw);
   box.querySelector('.ur-detail').scrollTop=0;
   if(gpState.connected||box.contains(gpState.focusEl))U2UI.focus(box.querySelector('nav [aria-pressed=true]'));
   return true
  }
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
  if(cur.closest('nav')&&(modal==='chronicle'?dy:dx)){cycleTab(dx||dy);return}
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
   if((modal==='retreat'||modal==='win'&&e.code==='Space')&&!document.activeElement.matches('#panel button'))return true;
   if(modal==='win'&&document.activeElement.matches('.ur-detail'))return true;
   if(!e.repeat)(pane().contains(document.activeElement)&&document.activeElement.matches('button')?document.activeElement:gpEnsureFocus())?.click();
   return true
  }
  return false
 }
 function pad(just,fire,dx,dy){
  if(!active())return false;
  // A newly connected pad must not silently select the irreversible exit.
  if(modal==='retreat'&&(just(0)||fire)&&!pane().contains(gpState.focusEl))U2UI.focus(pane().querySelector('[data-do=back]'));
  if(just(1)||just(9))back();
  else if(just(4)||just(5))cycleTab(just(4)?-1:1);
  else if(just(6)||just(7))scroll(just(6)?-1:1);
  else if(just(0))gpEnsureFocus()?.click();
  else if(fire)move(dx,dy);
  return true
 }
 return {report,legacy,retreat,journal,before,after,command,key,pad,reviewing:()=>review&&current()}
})();
