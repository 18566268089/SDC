'use strict';
// Reading position belongs to the current session. Only the game owns tracking,
// returned items, permanent exhibits, rewards and the save format.
const U2Codex=(()=>{
 const books={gallery:'珍藏馆',bestiary:'怪物图鉴',achievements:'守夜成就',chronicle:'远征档案'};
 const sections={sets:'主题套组',types:'分类图鉴',milestones:'陈列里程碑'};
 const isHub=k=>k==='archive'||k==='pause'&&pauseView==='codex'&&!gmTraining;
 const isBook=k=>Object.hasOwn(books,k);
 let section='gallery',parent='',selectedKey='',scroll=null,exhibitFrom='';
 function reset(){
  section='gallery';parent='';selectedKey='';scroll=null;exhibitFrom='';
  galleryPickKey=null;galleryView='sets';galleryFilter='all';galleryGroup=''
 }
 function remember(){
  const pane=el('panel'),rows=pane.querySelector('.relicRows');
  if(rows)scroll={id:rows.dataset.group,key:pane.querySelector('.uRelicDetail').dataset.key,
   top:rows.scrollTop,index:pane.querySelector('.relicIndex').scrollTop}
 }
 function before(next){
  if(modal==='gallery')remember();
  if(next!==modal)exhibitFrom='';
  // Viewing the last receipt is a child of the journal, not a new book.
  if(modal==='chronicle'&&next==='summary'||U2Report.reviewing()&&(next==='chronicle'||next==='summary'))return;
  // The service drawer may briefly restore the archive before switching books.
  // Only a button on the cover can make it a parent.
  if(next!==modal&&(!isBook(next)||parent!==modal))parent=''
 }
 function back(){
  if(modal==='gallery'&&exhibitFrom){
   const origin=exhibitFrom;
   exhibitFrom='';
   if(origin==='altar'){leavePanel();return}
   panel('gallery');
   const source=el('panel').querySelector('[data-do="'+origin+'"]');
   if(source){source.focus({preventScroll:true});if(gpState.connected)gpSetFocus(source)}
   return
  }
  if(modal==='gallery'&&galleryPickKey){galleryPickKey=null;panel('gallery');return}
  const target=parent||(pausedFromMenu?'pause':'');
  pausedFromMenu=false;
  if(target)panel(target);else leavePanel()
 }
 const name=k=>catalog[k][1],origin=k=>originText(k)||'全境可寻';
 const art=k=>'<span data-sprite="'+k+'"></span>';
 const stageArt=k=>'<div class="uf-room" aria-hidden="true">'+art(k)+'</div>';
 const btn=(label,cmd,cls='',attrs='')=>'<button type="button" class="'+cls+'" data-do="'+cmd+'" '+attrs+'>'+label+'</button>';
 const choice=(label,cmd,on,cls='')=>btn(label,cmd,cls,'aria-pressed="'+on+'"');
 const exit=(label,cmd='back')=>btn((mobile&&!gpState.connected?'':'<kbd>'+(gpState.connected?'B':'Esc')+'</kbd>')+label,cmd,'u2-close');
 const title=label=>'<h2><i aria-hidden="true"></i>'+label+'</h2>';
 const stat=(label,value)=>'<span>'+label+' <b>'+value+'</b></span>';
 function inventory(){
  const held=new Map(),pending=new Map(),owned=new Set(discoveredRelics);
  for(const o of [...p.bag,...vault.items,...safe.items])if(o.known&&exCustodyInfo(o.key)){
   const v=held.get(o.key)||{count:0,free:0};
   v.count+=o.count;if(!o.locked)v.free+=o.count;held.set(o.key,v)
  }
  if(Econ.active)for(const o of [...exProfile.pending,...(vault.abyssPending||[])])
   if(o.known&&exCustodyInfo(o.key))pending.set(o.key,(pending.get(o.key)||0)+o.count);
  return {held,pending,owned,returned:new Set(exProfile?.returned||[]),track:trackedRelicKey(),
   ready:k=>exCustodyDisplay(k)&&!owned.has(k)&&held.get(k)?.free}
 }
 function progress(group,inv){
  return group.keys.filter(k=>(group.standalone?inv.returned:inv.owned).has(k)).length
 }
 // The cover and the open book resolve the exact same landing page.
 function locate(inv){
  const tabs=exCustodyTabs(galleryView!=='types');
  const matches=k=>galleryFilter==='ready'?inv.ready(k):galleryFilter==='unreturned'?!inv.returned.has(k):
   galleryFilter==='missing'?!inv.owned.has(k)&&exCustodyDisplay(k):true;
  const shown=tabs.filter(g=>g.keys.some(matches));
  const group=shown.find(g=>g.name===galleryGroup)||shown.find(g=>g.keys.includes(inv.track)&&matches(inv.track))||
   shown.find(g=>g.keys.some(k=>matches(k)&&inv.ready(k)))||
   shown.find(g=>!g.standalone&&progress(g,inv)===g.keys.length-1)||shown[0];
  const keys=group?.keys.filter(matches)||[];
  const key=[selectedKey,inv.track,keys.find(inv.ready),keys.find(k=>!inv.owned.has(k)),keys[0]].find(k=>keys.includes(k));
  return {tabs,shown,group,keys,key}
 }
 const signs={
  gallery:'M4 1h8v2h-1v2h2v2h1v5h-2v2H4v-2H2V7h1V5h2V3H4zM6 3v3H4v2h8V6h-2V3zM4 10v1h2v1h4v-1h2v-1z',
  bestiary:'M1 1h2v2h2v2h6V3h2V1h2v6h-2v5h-2v2H5v-2H3V7H1zM4 7v2h3V8H6V7zM12 7h-2v1H9v1h3zM7 11v2h2v-2z',
  achievements:'M4 1h8v2h3v5h-2v1h-2v1H9v2h3v2H4v-2h3v-2H5V9H3V8H1V3h3zM3 5v2h2V5zM11 5v2h2V5z',
  chronicle:'M2 1h11v1h2v4h-3v7h-1v1H2v-1H1V9h2V3H2zM5 4v1h5V4zM5 7v1h5V7zM3 11v1h6v-1z',
  research:'M1 2h5v1h4V2h5v11h-5v1H6v-1H1zM3 4v7h4V5H6V4zM13 4h-3v1H9v6h4z'
 };
 const sign=id=>'<svg viewBox="0 0 16 16" aria-hidden="true" fill="currentColor" fill-rule="evenodd" shape-rendering="crispEdges"><path d="'+signs[id]+'"/></svg>';
 function research(){
  const rows=Object.keys(F).map(k=>({k,count:bestiary[k]||0,tier:ecologyTier(k)})).filter(e=>e.count).sort((a,b)=>b.count-a.count);
  const info=rows.slice(0,12).map(({k,count,tier})=>'<div><b>'+F[k][0]+' ×'+count+'</b><span>'+
   (tier?['','Ⅰ','Ⅱ','Ⅲ'][tier]+' 阶　伤害 +'+Math.round(ecologyBonus(k).dmg*100)+'%':'再讨伐 '+(5-count)+' 只解锁 Ⅰ 阶')+'</span></div>').join('');
  return '<section class="uf-research"><h3>魔物生态研读　'+rows.filter(e=>e.tier).length+' 种</h3>'+
   '<p>累计讨伐同种魔物 5 / 15 / 30 只，每阶永久提升对该魔物的伤害 6%。</p>'+
   '<div class="uf-studies uf-scroll">'+(info||'尚未记录魔物讨伐数据。')+'</div></section>'
 }
 function featured(inv,ready){
  if(section==='gallery'){
   const {group,key}=locate(inv);
   if(galleryView==='milestones')return ['陈列里程碑','套组藏品已陈列 '+relicMilestones().n+' / '+relicSetFor.size,'仅计入主题套组中的藏品。','crown'];
   if(!group)return ['珍藏馆','当前筛选下没有藏品','打开珍藏馆可切换筛选。','idol'];
   const n=progress(group,inv),status=inv.owned.has(key)?'已陈列':inv.ready(key)?home?'可陈列':'回营可陈列':
    inv.held.has(key)?'已持有':inv.track===key?'追踪中':group.standalone?'查看':'还缺';
   return [group.name,(group.standalone?'已带回 ':'已陈列 ')+n+' / '+group.keys.length,
    status+' · '+name(key)+'　'+origin(key),key]
  }
  if(section==='bestiary')return ['怪物与首领','已记录 '+Object.keys(F).filter(k=>!Object.hasOwn(constructs,k)&&bestiary[k]>0).length+' 种敌人','查询出没地区、战斗职责和讨伐对策。','warHorn'];
  if(section==='achievements')return ['守夜成就','已达成 '+achievements.unlocked.length+' / '+achievementDefs.length,
   ready?(home?'可领取 ':'回营可领取 ')+ready+' 份赏金':'查看达成条件、赏金和已解锁的头衔。','seal'];
  return ['远征档案','出征 '+chronicle.runs+' 次　安全撤离 '+chronicle.extracts+' 次','无尽深渊最高到达第 '+(chronicle.abyssBest||0)+' 层。','scroll']
 }
 function hub(){
  const archive=modal==='archive',inv=inventory(),ready=achievements.unlocked.filter(id=>!achievements.claimed.includes(id)).length;
  const list=archive?{...books,research:'生态研读'}:books;
  if(!Object.hasOwn(list,section))section='gallery';
  const nav=Object.entries(list).map(([id,label])=>choice(sign(id)+label+
   (id==='achievements'&&ready?'<small>'+ready+' 待领</small>':''),'codexSelect-'+id,section===id)).join('');
  let info;
  if(section==='research')info=research();
  else{
   const [topic,summary,hint,key]=featured(inv,ready);
   info='<section class="uf-cover">'+stageArt(key)+
    '<div class="uf-summary"><h3>'+topic+'</h3><strong>'+summary+'</strong></div><p>'+hint+'</p>'+
    btn('查看'+topic,(archive?'arcGo-':'')+section,'uf-action primary')+'</section>'
  }
  return '<header class="uf-head">'+title('守夜典籍')+'<span>'+(archive?'史官 · 艾琳':home?'余烬营地':'远征途中')+'</span>'+
   (archive?campNav():'')+exit(archive?'返回':'返回暂停',archive?'back':'pview-root')+'</header>'+
   '<div class="uf-library"><nav aria-label="典籍分类">'+nav+'</nav>'+info+'</div>'
 }
 function confirm(key,copies){
  const [grade,category]=exCustodyInfo(key);
  const rows=copies.map(({o,label})=>'<div class="donateCopyRow"><div><b>'+label+'</b>　×'+o.count+
   '<small>售价 '+Econ.format(price({...o,count:1}))+' 金 / 件</small></div>'+
   btn(o.locked?'已锁定':'确认陈列','donateConfirm-'+o.id,'uf-action',o.locked?'disabled':'')+'</div>').join('');
  return '<header class="uf-head">'+title('选择陈列物')+exit('返回')+'</header>'+
   '<div class="uf-donate"><section>'+stageArt(key)+'<h3 style="color:'+tiers[grade][1]+'">'+name(key)+'</h3><p>'+tiers[grade][0]+' · '+category+'　'+origin(key)+'</p></section>'+
   '<section><h3>交出 1 件，永久陈列</h3><p>确认后无法取回，不会获得金币。</p><div class="donateCopyList uf-scroll">'+rows+'</div>'+
   btn('取消','donateCancel','uf-cancel primary')+'</section></div>'
 }
 function milestones(){
  const m=relicMilestones(),list=[
   [8,'商路优惠','营地商人购买享 9 折',m.discount],
   [18,'珍品线人','古物商每日额外 +1 笔秘宝单',m.extraBounty],
   [32,'守夜底蕴','最大生命 +15、暴击 +3%',m.heroBoost],
   [48,'秘库传承','回耐 +12%、奥术伤害 +8%、保险匣免费扩至 2×2',m.freeSafe],
   [65,'烬月博物官','攻击 +6%、寻宝 +10%、古物商首刷免费',m.curator]
  ];
  return '<section class="uf-goals"><h3>套组藏品　'+m.n+' / '+relicSetFor.size+'</h3><p>每种套组藏品首次永久陈列时计入进度。齐套解锁故事，'+
   (Econ.active?'该套常规品':'本套藏品')+'售价 +'+relicSetPremium+'%。</p><div class="milestoneBar uf-scroll">'+
   list.map(([n,label,desc,lit])=>'<div class="'+(lit?'lit':'')+'"><b>'+n+' 种　'+label+'</b><span>'+desc+'</span><em>'+(lit?'已生效':'还差 '+(n-m.n)+' 种')+'</em></div>').join('')+'</div></section>'
 }
 function state(k,inv){
  if(inv.owned.has(k))return '已陈列';
  if(!exCustodyDisplay(k))return '不可陈列';
  if(inv.ready(k))return home?'可陈列':'回营可陈列';
  return inv.held.has(k)?'已锁定':'未陈列'
 }
 function record(k,inv){
  const v=inv.held.get(k);
  return [Econ.active?(inv.returned.has(k)?'已带回':'未带回'):'',v?'持有 ×'+v.count:'',inv.pending.has(k)?'待领 ×'+inv.pending.get(k):''].filter(Boolean).join(' · ')
 }
 function specimen(k,inv){
  const active=selectedKey===k,seen=inv.owned.has(k),marked=inv.track===k;
  const badge=marked?'追踪中':state(k,inv);
  const row=art(k)+'<span><b>'+name(k)+'</b><small>'+record(k,inv)+'</small></span>'+
   '<em class="'+(marked?'tracking':seen?'exhibited':inv.ready(k)?'ready':'')+'">'+badge+'</em>';
  const shortcut=active||seen?'':btn('◎','relicTrack-'+k,'uf-quick','aria-label="'+(marked?'取消追踪':'追踪')+name(k)+'" title="'+(marked?'取消追踪':'追踪')+name(k)+'"');
  return '<div class="specimen'+(active?' current':'')+(seen?' owned':marked?' marked':'')+'">'+
   choice(row,'relicSelect-'+k,active,'uf-select')+shortcut+'</div>'
 }
 function detail(k,inv){
  const [grade,category]=exCustodyInfo(k),seen=inv.owned.has(k),display=exCustodyDisplay(k);
  const set=relicSetFor.get(k),pick=home&&inv.ready(k),marked=inv.track===k;
  const fee=price({key:k,grade,count:1,kind:'relic'});
  const note=seen?'已永久陈列，无法取回。':!display?'只记录带回进度，无法陈列。':pick?'选择一件实物，确认后永久陈列。':
   inv.held.has(k)?inv.ready(k)?'回营后可选择实物陈列。':'已锁定，解锁后方可陈列。':
   inv.pending.has(k)?'先在仓库领取，再选择实物陈列。':'追踪仅提示地区，不保证掉落。';
  const heart=k===EX_EMBER_HEART_KEY;
  const primary=heart?btn(exHeartText('exhibit'),'heartDetail','uf-action primary'):
   pick?btn('选择陈列物','donatePick-'+k,'uf-action primary relicDonate'):'';
  const track=seen?'':btn(marked?'取消追踪':pick?'追踪':'追踪'+name(k),marked?'relicClear':'relicTrack-'+k,pick||marked?'uf-cancel':'uf-action primary');
  const related=galleryView==='types'&&set?btn('查看'+set.name+' ›','relicSet-'+k,'uf-link'):'';
  return '<aside class="uRelicDetail" data-key="'+k+'">'+stageArt(k)+
   '<div class="uf-info uf-scroll"><div class="uf-summary"><h3 style="color:'+tiers[grade][1]+'">'+name(k)+'</h3><strong>'+state(k,inv)+'</strong></div>'+
   '<p>'+tiers[grade][0]+' · '+category+'　'+Econ.format(fee)+' 金</p><p class="uf-origin">'+origin(k)+related+'</p>'+
   '<p>'+(heart?exHeartText(exHeartHonored()?'memorial':'locked'):note)+'</p></div><div class="uf-actions">'+primary+track+'</div></aside>'
 }
 function collection(inv){
  const {tabs,shown,group,keys,key}=locate(inv),{track,held}=inv;
  const filters=[['all','全部'],['missing','未陈列'],['ready',home?'可陈列':'回营可陈列']];
  if(Econ.active)filters.push(['unreturned','未带回']);
  const trail=track?btn('◎ '+name(track)+'　'+(held.has(track)?home||!exCustodyDisplay(track)?'已有实物':'回营陈列':origin(track))+' ›','relicLocate','uf-link')+
   (track===key?'':btn('取消追踪','relicClear')):'';
  const filter='<div class="relicFilters"><nav aria-label="筛选">'+filters.map(([id,l])=>choice(l,'relicFilter-'+id,id===galleryFilter)).join('')+'</nav><div>'+trail+'</div></div>';
  if(!group)return filter+'<section class="uf-empty"><h3>'+({ready:'暂无可陈列实物',unreturned:'所有藏品均已带回',missing:'所有可陈列藏品均已陈列'}[galleryFilter])+
   '</h3>'+(galleryFilter==='ready'?'<p>检查实物是否已领取、鉴定和解锁。</p>':'')+btn('查看全部','relicFilter-all','uf-action primary')+'</section>';
  galleryGroup=group.name;selectedKey=key;
  const index=shown.map(g=>{
   const n=progress(g,inv),mark=g.keys.includes(track)?'◎':n===g.keys.length?'◆':g.keys.some(inv.ready)?'＋':'';
   return choice('<b>'+g.name+'</b><i>'+mark+'</i><em>'+n+' / '+g.keys.length+'</em>','relicGroup-'+tabs.indexOf(g),g===group)
  }).join('');
  const total=progress(group,inv),lit=total===group.keys.length,set=galleryView==='sets'&&!group.standalone;
  const extra=group.standalone?'带回记录 · 独立藏品':set?(lit?'已集齐':'集齐解锁故事')+' · '+(Econ.active?'常规品':'本套')+'售价 +'+relicSetPremium+'%':'按品类查找藏品';
  const heading='<div class="relicTitle"><strong>'+group.name+'</strong><span>'+(group.standalone?'带回 ':'陈列 ')+total+' / '+group.keys.length+'</span></div>';
  const story=set&&lit?'<div class="relicStory">'+group.story+'</div>':'';
  return filter+'<div class="uf-spread"><nav class="relicIndex uf-scroll" aria-label="藏品目录">'+index+'</nav>'+
   '<section>'+heading+'<p>'+extra+'</p><div class="relicRows uf-scroll" data-group="'+[galleryView,galleryFilter,tabs.indexOf(group)].join('-')+'">'+
   keys.map(k=>specimen(k,inv)).join('')+'</div>'+story+'</section>'+detail(key,inv)+'</div>'
 }
 function gallery(){
  const inv=inventory(),all=exCustodyKeys();
  if(galleryPickKey){
   const k=galleryPickKey,copies=findRelicCopies(k);
   if(home&&!inv.owned.has(k)&&exCustodyDisplay(k)&&copies.length)return confirm(k,copies);
   galleryPickKey=null
  }
  const tabs=Object.entries(sections).map(([id,label])=>choice(label,'relicView-'+id,id===galleryView,'u2-tab')).join('')+
   (Econ.active?btn(exHeartText('exhibit'),'heartView','u2-tab'):'');
  const head='<header class="uf-head">'+title('珍藏馆')+'<nav aria-label="珍藏馆">'+tabs+'</nav>'+campNav()+'</header>';
  const foot='<footer class="relicFoot">'+(Econ.active?stat('带回',inv.returned.size+' / '+all.length):'')+
   stat('陈列',inv.owned.size+' / '+all.filter(exCustodyDisplay).length)+stat('集齐',relicSets.filter(relicSetComplete).length+' / '+relicSets.length+' 套')+
   '<span>'+(home?'◆ 已集齐　＋ 可陈列　◎ 追踪中':'远征途中仅可追踪，回营后方可陈列。')+'</span>'+
   exit(parent?'返回典籍':pausedFromMenu?'返回暂停':'返回')+'</footer>';
  return head+(galleryView==='milestones'?milestones():collection(inv))+foot
 }
 function render(entry){
  const pane=el('panel'),book=modal==='gallery';
  if(book&&entry==='heart'&&Econ.active&&!galleryPickKey&&!exRetry)exhibitFrom='altar';
  if(book&&exhibitFrom){
   const inv=inventory();
   pane.innerHTML=exHeartGallery(inv.held,inv.pending,inv.track);
   pane.scrollTop=0;fillArt(pane);exHeartMountGallery();hud();return
  }
  const focused=pane.contains(document.activeElement)?document.activeElement:gpState.focusEl;
  const action=focused?.dataset.do;
  pane.className='panel uf-codex'+(book?' uf-gallery':'');
  pane.innerHTML=book?gallery():hub();pane.scrollTop=0;fillArt(pane);
  const rows=pane.querySelector('.relicRows');
  if(rows){
   const index=pane.querySelector('.relicIndex');
   if(scroll){
    index.scrollTop=scroll.index;
    if(rows.dataset.group===scroll.id)rows.scrollTop=scroll.top
   }
   if(rows.dataset.group!==scroll?.id||selectedKey!==scroll?.key){
    index.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'});
    rows.querySelector('.current')?.scrollIntoView({block:'nearest'})
   }
  }
  const buttons=U2UI.actions(pane);
  const next=buttons.find(b=>b.dataset.do===action)||pane.querySelector('.uf-select[aria-pressed=true],.uf-library [aria-pressed=true],.uf-cancel.primary');
  if(next&&action){
   if(focused===gpState.focusEl)gpSetFocus(next);
   next.focus({preventScroll:true})
  }
  hud()
 }
 function command(raw){
  const [cmd,val]=raw.split('-');
  if(isHub(modal)){
   if(cmd==='codexSelect'){
    if(isBook(val)||modal==='archive'&&val==='research'){section=val;panel(modal)}
    return true
   }
   if((modal==='archive'&&cmd==='arcGo')||(modal==='pause'&&isBook(cmd))){
    const target=modal==='archive'?val:cmd;
    if(isBook(target)){section=target;parent=modal;pausedFromMenu=false;panel(target);sound('pack')}
    return true
   }
   return false
  }
  if(!isBook(modal))return false;
  if(cmd==='back'){back();return true}
  if(modal!=='gallery')return false;
  if(galleryPickKey){
   if(cmd==='donateCancel')back();
   else if(cmd==='donateConfirm'&&home)donateRelic(Number(val));
   return true
  }
  if(Econ.active&&['heartView','heartDetail'].includes(cmd)){
   if(!exhibitFrom&&!exRetry){exhibitFrom=cmd;panel('gallery')}
   return true
  }
  if(exhibitFrom){
   if(cmd==='heartReplay'){
    el('heartExhibit').querySelector('[data-do=heartReplay]')?.focus({preventScroll:true});
    if(exHeartHonored())exHeartPlay();
    return true
   }
   if(cmd==='relicTrack'||cmd==='relicClear'){
    setTrackedRelic(cmd==='relicClear'?null:EX_EMBER_HEART_KEY);
    panel('gallery');return true
   }
   exhibitFrom='';selectedKey='';galleryFilter='all';galleryGroup='';
   if(cmd==='heartLarge'||cmd==='relicFilter')galleryView='sets';
   if(cmd==='heartLarge'){
    galleryGroup=exCustodyTabs(true).find(g=>g.standalone&&!g.keys.includes(EX_EMBER_HEART_KEY))?.name||'';
    panel('gallery');return true
   }
   if(cmd==='relicView'&&val==='sets')galleryGroup=relicSets[0].name
  }
  switch(cmd){
   case 'relicView':
    if(!Object.hasOwn(sections,val))return true;
    galleryView=val;
    if(selectedKey&&val!=='milestones')galleryGroup=exCustodyTabs(val==='sets').find(g=>g.keys.includes(selectedKey))?.name||'';
    break;
   case 'relicFilter':galleryFilter=val;break;
   case 'relicGroup':
    galleryGroup=exCustodyTabs(galleryView==='sets')[Number(val)].name;break;
   case 'relicSelect':selectedKey=val;break;
   case 'relicTrack':selectedKey=val;setTrackedRelic(val);break;
   case 'relicClear':setTrackedRelic(null);break;
   case 'relicSet':
   case 'relicLocate':
    selectedKey=cmd==='relicLocate'?trackedRelicKey():val;
    galleryView='sets';galleryFilter='all';
    galleryGroup=exCustodyTabs(true).find(g=>g.keys.includes(selectedKey))?.name||'';break;
   case 'donatePick':
    if(!home||!inventory().ready(val))return true;
    galleryPickKey=val;sound('pack');break;
   default:return false
  }
  panel('gallery');
  if(cmd==='relicLocate'){
   el('panel').querySelector('.relicIndex [aria-pressed=true]')?.scrollIntoView({block:'nearest'});
   el('panel').querySelector('.specimen.current')?.scrollIntoView({block:'nearest'})
  }
  return true
 }
 function key(e){
  if(!isHub(modal)&&!isBook(modal))return false;
  if(e.code==='Escape'&&isBook(modal)){if(!e.repeat)back();return true}
  if(modal==='gallery'&&exhibitFrom){
   if(!e.repeat)exHeartGalleryKey(e);
   return e.defaultPrevented
  }
  const pane=el('panel');
  if(!pane.classList.contains('uf-codex'))return false;
  const dx=Number(e.code==='ArrowRight')-Number(e.code==='ArrowLeft'),dy=Number(e.code==='ArrowDown')-Number(e.code==='ArrowUp');
  if(dx||dy){
   if(pane.contains(document.activeElement))gpState.focusEl=document.activeElement;
   if(!pane.contains(gpState.focusEl))U2UI.focus(pane.querySelector('.current .uf-select,.uf-library [aria-pressed=true],.uf-cancel.primary')||gpEnsureFocus());
   else U2UI.moveFocus(pane,dx,dy);
   return true
  }
  if(e.code==='Tab'){
   const list=U2UI.actions(pane),i=list.indexOf(document.activeElement);
   U2UI.focus(i<0?list.at(e.shiftKey?-1:0):list[(i+(e.shiftKey?-1:1)+list.length)%list.length]);return true
  }
  if(['Space','Enter'].includes(e.code)){
   if(!e.repeat)(pane.contains(document.activeElement)?document.activeElement:gpEnsureFocus())?.click();
   return true
  }
  return false
 }
 return {before,remember,render,command,key,reset,bookSource:()=>parent}
})();
