'use strict';
// U2-G. Views read the live plan. Only the existing expedition and cargo commands
// prepare a different map, accept work, buy intelligence or leave camp.
const U2Gate=(()=>{
 const modesUI={
  expedition:['九境远征','搜刮撤离'],
  abyss:['无尽深渊','逐层下潜'],
  rush:['首领连战','四王擂台']
 };
 const altar=k=>k==='gate'||k==='abyssMenu';
 const planning=()=>modal==='gate'&&gateTab==='expedition'&&exEnabled()&&exMapPanel;
 const active=()=>home&&(altar(modal)||modal==='exOrders');
 let source='',focusCmd='',focusPad=false,scroll=0;
 const btn=(html,action,cls='',attrs='')=>'<button type="button" class="'+cls+'" data-do="'+action+'" '+attrs+'>'+html+'</button>';
 const option=(html,action,on,cls='',attrs='')=>btn(html,action,cls,'aria-pressed="'+on+'" '+attrs);
 const summary=()=>worldTiers[worldTierChoice].short+' · '+modes[modeChoice].name;
 const current=()=>gateTab==='abyss'?'第 '+abyssStartFloor+' 层起点':summary();
 const backName=()=>source==='insure'?'返回巴顿':source==='astrologer'?'返回占星师':source==='camp'?'返回建设':'返回营地';
 const heading=plan=>'<header class="ug-head"><h2><i aria-hidden="true"></i>'+(plan?'规划远征':'出征圣坛')+
  '</h2><span>'+current()+'</span>'+campNav()+btn(U2UI.shortcut('Esc','B')+
   (plan?'返回圣坛':backName()),plan?'exmap-close':'back','u2-close')+'</header>';
 const title=(label,value='')=>'<div class="ug-line"><h3>'+label+'</h3><span>'+value+'</span></div>';
 const tabRow=()=>'<nav class="ug-modes" aria-label="出征模式">'+Object.entries(modesUI).map(([id,[label,tag]])=>
  option('<b>'+label+'</b><span>'+tag+'</span>','monolith-'+id,gateTab===id,'u2-tab')).join('')+'</nav>';
 const go=(label,cmd)=>btn(label,cmd,'ug-go primary');
 const orders=m=>'<div class="ug-job">'+exCargoGate(m)+'</div>';
 const banner=()=>'<div class="ug-banner" aria-hidden="true"></div>';
 function reset(){
  gateTab='expedition';source='';exMapPanel=false;focusCmd='';scroll=0
 }
 function before(next){
  if(!altar(next)&&next!=='exOrders')return;
  const pane=el('panel');
  const wasPad=gpState.focusEl&&pane.contains(gpState.focusEl);
  focusPad=!!wasPad;
  focusCmd=(wasPad?gpState.focusEl:pane.contains(document.activeElement)?document.activeElement:null)?.dataset.do||'';
  if(modal!=='exOrders')scroll=pane.querySelector('.ug-scroll')?.scrollTop||0;
  if(next==='exOrders'){
   if(modal!=='exOrders'&&modal!=='insure')U2Orders.enter();
   return
  }
  const resume=modal==='exOrders'&&exCargoFromGate;
  if(!altar(modal)&&!resume){
   source=modal==='insure'&&U2Strongbox.source()!=='exOrders'?'insure':
    modal==='astrologer'||modal==='camp'?modal:'';
   exMapPanel=false
  }
  if(modal==='insure')gateTab='expedition';
  if(next==='abyssMenu')gateTab='abyss';
  if(!Object.hasOwn(modesUI,gateTab))gateTab='expedition';
  if(gateTab!=='expedition')exMapPanel=false;
  if(resume)focusCmd='exCargo-open'
 }
 function back(){
  const pane=el('panel');
  if(find('exmap-cancel')){exMapCommand('exmap-cancel');return}
  if(pane.classList.contains('ug-expanded')){toggleChart();return}
  const estimate=pane.querySelector('.exRiskQuote[open]');
  if(estimate){estimate.open=false;return}
  if(modal==='exOrders'){el('panel').querySelector('[data-do="exCargo-back"]')?.click();return}
  if(planning()){focus(find('exmap-close'));exMapCommand('exmap-close');return}
  if(source)panel(source,source==='insure'?'resume':undefined);else leavePanel()
 }
 function crowns(){
  if(worldTierChoice===worldTiers.length-1)return '';
  const seals=exProfile.crowns[worldTierChoice];
  const badges=expedition.zones.flatMap(([name,,,,boss],z)=>!boss?[]:
   ['<span class="'+(seals.includes(z)?'lit':'')+'"><i aria-hidden="true"></i>'+name+'</span>']).join('');
  return '<div class="ug-crowns">'+title('四区首领',worldTierChoice<unlockedWorldTier?'下一世界阶已解锁':'升阶进度　'+seals.length+' / 4')+
   '<div aria-label="'+exMapCrowns()+'">'+badges+'</div></div>'
 }
 function settings(m){
  const wt=worldTiers[worldTierChoice],md=modes[modeChoice];
  const tiers=worldTiers.map((w,i)=>option(w.name,'wt-'+i,i===worldTierChoice,'',i>unlockedWorldTier?
   'disabled title="'+w.unlockTip+'"':'title="'+w.name+' · 掉率 ×'+w.luck+'"')).join('');
  const difficulty=modes.map((d,i)=>option(d.name,'mode-'+i,i===modeChoice)).join('');
  const active=gateTab==='expedition'&&worldTierChoice===2;
  const covs=active?title('暗月契约','契约掉率 ×'+Number(covenantMultiplier(covenantChoice).toFixed(2)))+
   '<div class="ug-covs">'+covenantDefs.map(c=>option('<b>'+c.name+'　+'+round(c.bonus*100)+'%</b><small>'+c.desc+'</small>',
    'cov-'+c.id,covenantChoice.includes(c.id))).join('')+'</div>':'';
  const rule=gateTab==='rush'?title('擂台规则')+'<p>'+(modeChoice?'随机挑选四名首领':'依次迎战四位首领')+' · 不启用暗月契约</p>':
   !m?'<p>'+(modeChoice===2?'无光之境 · 闪光卷 ×'+p.bag.filter(o=>o.kind==='flash').reduce((s,o)=>s+o.count,0):
    '4 首领撤离 · 哨塔标首领 '+campBonus().bossReveal+' 位')+'</p>':
   crowns();
  return title('世界阶',gateTab==='rush'?'':(active&&m?exMapCrowns()+'　':'')+'世界掉率 ×'+wt.luck)+'<div class="ug-options">'+tiers+'</div>'+
   title('难度','敌人生命 ×'+md.life+'　攻击 ×'+md.attack)+'<div class="ug-options">'+difficulty+'</div>'+covs+rule
 }
 function checkpoints(){
  const cb=campBonus(),cps=abyssCheckpoints();
  return title('选择起始层','历史最高 · 第 '+(chronicle.abyssBest||0)+' 层')+
   '<div class="ug-floors">'+cps.map(f=>option('第 '+f+' 层','abyssCp-'+f,abyssStartFloor===f)).join('')+'</div>'+
   '<p>每 5 层迎战首领，击败后获得高阶装备并开放下一层起点。</p>'+
   title('深渊祭坛',camp.abyssAltar?'Lv. '+camp.abyssAltar:'未建设')+
   '<p>攻击 +'+pct(cb.abyssPower)+'　奖池 +'+pct(cb.abyssReward)+'</p>'
 }
 const purposeTag={military:'军需',medical:'医疗',magic:'秘法',production:'工坊',living:'生活',treasure:'珍宝'};
 function activeTheater(m){
  if(!m||m.version!==3)return null;
  return m.mapId?exTheater(m.mapId):null
 }
 function formName(m){
  const cfg=exCfg('map');
  if(m.form==='dungeon')return 'B1·B2 纯室内地宫';
  if(m.blueprint&&floorTag[m.mapId])return floorTag[m.mapId]+' 多层地图';
  if(m.blueprint)return (m.floors||[]).map(f=>f.id).join('/')+' 多层地图';
  return cfg.world.names[m.form]||''
 }
 function formTip(m){
  const cfg=exCfg('map');
  if(m.blueprint?.tip)return m.blueprint.tip;
  if(m.form==='dungeon')return 'B1/B2 纯室内咬合地宫 · 铁栅牢房 · 塌方改道 · B2 幽影深窟 +35% 价值';
  return cfg.world.tips?.[m.form]||''
 }
 const floorTag={crossing:'B1·1F·2F',catacombs:'B1·B2 纯室内',ridge:'B1·1F·2F',basin:'B1·1F',citadels:'B1·1F·2F·3F'};
 function mapStrip(m){
  if(!m||gateTab!=='expedition')return '';
  const theaters=exTheaters(),track=exMapTrack(),river=m.version===2;
  const pickCode=exProfile?.cargo?.pick||'',orderZone=pickCode?exCargoZone(pickCode,m):null;
  if(!theaters.length)return '';
  return '<div class="ug-mapstrip" role="group" aria-label="选择出征地图">'+theaters.map(t=>{
   const on=!river&&!m.sample&&m.mapId===t.id;
   const allZ=[...t.coreZones,...t.poolZones];
   const marks=(track?.eligible&&allZ.includes(track.z)?' ◎':'')+(orderZone!=null&&allZ.includes(orderZone)?' ◆':'');
   const fl=floorTag[t.id]||t.tag;
   const loot=t.lootTags.slice(0,2).join('/');
   return option('<div class="ug-ms-top"><b>'+t.name+marks+'</b><em>'+fl+'</em></div><small>'+t.durationLabel+'<span> · '+loot+'</span></small>',
    'exmap-theater-'+t.id,on,'ug-mcard','title="'+U2UI.escape([t.name,fl,t.durationLabel,loot].join('　'))+'"')
  }).join('')+'</div>'
 }
 function routeName(m){
  const cfg=exCfg('map');
  if(m.version===2)return cfg.layout.label;
  const th=activeTheater(m);
  if(th)return th.name+' · '+formName(m);
  return (m.sample?'样图 · ':'')+cfg.sizes[m.size].name+(m.version===3?' · '+formName(m):'')
 }
 const entryName=m=>'入口 '+(m.entryIndex+1)+' · '+exMapSector(m.entries[m.entryIndex].z);
 const destination=m=>activeTheater(m)?.name||(m?.version===2?exCfg('map').layout.label:'九境远征');
 const estimate=()=>M5_ENABLED&&Econ.active?exPriestEstimate():'';
 const restriction=()=>'<p class="'+(modeChoice?'ug-warn':'ug-safe')+'">'+exMapRetreatHint()+'</p>';
 function preview(m){
  if(gateTab==='abyss')return title('逐层累积奖池')+
   '<p class="ug-warn">阵亡或中途退出保留原装备和行囊。奖池仅结算金币和'+catalog.dust[1]+'各 30%。</p><p>'+challengeSaveNote+'</p>';
  if(gateTab==='rush')return title('阵亡无损','最快 · '+(chronicle.bestRushTime?duration(chronicle.bestRushTime):'暂无纪录'))+
   '<p class="ug-safe">连续击败四位首领领取通关奖励。中途退出无损，无通关奖励。</p><p>'+challengeSaveNote+'</p>';
  if(!m)return title('四首领撤离')+'<p class="ug-warn">阵亡损失随身装备和行囊。仓库与保险匣保留。</p>';
  const th=activeTheater(m);
  const tip=m.version===3?formTip(m):'';
  const thLine=th?'<p class="ug-th-brief"><b>'+th.featureTitle+'</b> · '+(floorTag[th.id]||th.tag)+' · '+th.lootTags.join(' / ')+' · 约 '+th.durationLabel+'</p>':'';
  const tipLine=tip?'<p class="ug-ftip">'+tip+'</p>':'';
  const loss=M5_ENABLED&&Econ.active?exRiskText('warning'):'阵亡保留离营穿戴和匣内物，丢失其他随身物与王印。';
  return title(entryName(m),routeName(m))+thLine+tipLine+restriction()+'<p class="ug-warn">'+loss+'</p>'+estimate()
 }
 function altarPage(m){
  const part=gateTab==='abyss',rush=gateTab==='rush',hint=m?exMapTrackHint(m):'',th=activeTheater(m);
  const planSub=th?(th.name+' · '+(floorTag[th.id]||th.tag)):(m?m.zones.length+' 区 · '+m.bosses.length+' 位首领':'');
  const actions=part?go('跃入深渊 · 第 '+abyssStartFloor+' 层','abyssStart'):rush?go('开启首领连战','bossrush'):
   (m?btn('<b>放大蓝图与入口 ›</b><small>'+planSub+'</small>','exmap-open','ug-plan-link')+orders(m):'')+
   go('出发 · '+destination(m),'depart');
  const visual=m?'<div class="ug-mini-chart">'+exMapSketch(m,false)+'</div>':banner();
  return heading(false)+tabRow()+mapStrip(m)+'<div class="ug-panels"><section class="ug-settings ug-scroll">'+(part?checkpoints():settings(m))+
   (hint?'<p class="ug-track">◎ '+hint+'</p>':'')+'</section><section class="ug-preview">'+visual+'<div class="ug-read">'+preview(m)+
   '</div></section></div><footer class="ug-foot">'+actions+'</footer>'
 }
 function options(m){
  const cfg=exCfg('map'),track=exMapTrack(),river=m.version===2,th=activeTheater(m);
  const pickCode=exProfile?.cargo?.pick||'';
  const orderZone=pickCode?exCargoZone(pickCode,m):null;
  const theaters=exTheaters();
  const theaterCards=theaters.length?title('选择远征战区','每次出征随机刷新地形')+
   '<div class="ug-theaters">'+theaters.map(t=>{
    const on=!river&&!m.sample&&m.mapId===t.id;
    const allZ=[...t.coreZones,...t.poolZones];
    const hasTrack=track?.eligible&&allZ.includes(track.z);
    const hasOrder=orderZone!=null&&allZ.includes(orderZone);
    const badges=(hasTrack?' ◎':'')+(hasOrder?' ◆':'');
    return option('<b>'+t.name+badges+'</b><span>'+(floorTag[t.id]||t.tag)+'</span><small>'+t.lootTags.join(' / ')+'</small>',
     'exmap-theater-'+t.id,on,'ug-tcard')
   }).join('')+'</div>':'';
  const thInfo=th&&!river?'<div class="ug-th-box"><div class="ug-th-head"><b>✦ '+th.featureTitle+'</b><span>'+th.indoorLabel+' · 约 '+th.durationLabel+'</span></div><p>'+th.featureDesc+'</p></div>':'';
  const districtTags=!river?'<div class="ug-ztags">'+m.zones.map(z=>{
   const [,kind]=cfg.districts[z]||['','living'];
   return '<span>'+expedition.zones[z][0]+'<i>'+purposeTag[kind]+'</i></span>'
  }).join('')+'</div>':'';
  let recJump='';
  if(!river&&track?.eligible&&!m.zones.includes(track.z)){
   const rec=exTheaterForZone(track.z);
   if(rec&&rec.id!==m.mapId)recJump=btn('◎ 切至推荐战区 · '+rec.name+'（含'+expedition.zones[track.z][0]+'）','exmap-theater-'+rec.id,'ug-rec');
  }
  const sample=cfg.layout?.enabled?option('演练样图 · '+cfg.layout.label,'exmap-river',river,'ug-trial'):'';
  const target=river?'<p>'+cfg.layout.trialDescription+'</p><p class="ug-warn">选择上方战区即可退出演练样图。</p>':'';
  const intel=m.version===1&&cfg.world?.enabled?'<p>保留旧简报 · 选择战区启用随机地形。</p>':exIntelControls(m);
  return theaterCards+thInfo+districtTags+recJump+sample+target+
   (track?'<p class="ug-track">◎ '+exMapTrackHint(m)+'</p>':'')+intel+'<p>'+exMapCrowns()+'</p>'+restriction()+estimate()
 }
 function plan(m){
  const entries=m.entries.map((q,i)=>{
   const intel=exMapIntelligence(m,q.z);
   return option('<b>入口 '+(i+1)+' <span>'+exMapSector(q.z)+'</span></b><small><span>物资 '+intel.loot+'</span><span>守备 '+intel.risk+'</span></small>',
    'exmap-entry-'+i,i===m.entryIndex)
  }).join('');
  const tip=m.version===3?formTip(m):'';
  const stages=exMapStages(m);
  const clockHint=stages?'血月 '+Math.round(stages[1]/60)+'分 / 永夜 '+Math.round(stages[2]/60)+'分':'';
  return heading(true)+'<div class="expeditionPlan"><section class="ug-chart">'+
   title(routeName(m),'<span class="ug-in">● 入口</span>　<span class="ug-safe">◆ 固定出口</span>　'+btn('放大地图','ugZoom','ug-zoom','aria-expanded="false"'))+
   (tip?'<p class="ug-formtip">'+tip+(clockHint?'　·　'+clockHint:'')+'</p>':'')+
   '<div class="ug-sketch">'+exMapSketch(m,m6Active()&&m6ServiceEnabled('intel'))+'</div><div class="ug-entries">'+entries+'</div></section>'+
   '<section class="ug-config ug-scroll">'+options(m)+'</section></div><footer class="ug-foot">'+orders(m)+
   '<span class="ug-route">'+m.zones.length+' 区 · '+m.bosses.length+' 位首领</span>'+go('出发 · '+destination(m)+' · 入口 '+(m.entryIndex+1),'depart')+'</footer>'
 }
 function html(){
  if(planning()&&exMapReview)return exMapReview;
  worldTierChoice=clamp(worldTierChoice,0,unlockedWorldTier);
  const cps=abyssCheckpoints();
  if(!cps.includes(abyssStartFloor))abyssStartFloor=cps[cps.length-1];
  const m=gateTab==='expedition'&&exEnabled()?exMapPreview():null;
  return planning()?plan(m):altarPage(m)
 }
 function find(cmd){return el('panel').querySelector('[data-do="'+cmd+'"]')}
 function focus(next){
  if(!next||next.disabled)return;
  gpSetFocus(next);next.focus({preventScroll:true})
 }
 function after(){
  const pane=el('panel');
  if(modal==='exOrders'){
   fillArt(pane);U2Orders.after();
   return
  }
  pane.querySelector('.ug-banner')?.classList.add('ug-'+gateTab);
  const list=pane.querySelector('.ug-scroll');
  if(list)list.scrollTop=planning()?scroll:0;
  const floors=pane.querySelector('.ug-floors');
  if(floors){
   const selected=floors.querySelector('[aria-pressed=true]');
   floors.scrollTop=selected.offsetTop-floors.offsetTop-(floors.clientHeight-selected.offsetHeight)/2
  }
  const target=find(focusCmd==='exmap-close'?'exmap-open':focusCmd);
  if(focusPad||gpState.connected){
   // Do not land on the irreversible launch command after choosing an entry.
   const anchor=pane.querySelector('.ug-entries [aria-pressed=true],.ug-mapstrip [aria-pressed=true]')||pane.querySelector('.ug-modes [aria-pressed=true]');
   focus(target||anchor||pane.querySelector('.ug-go'))
  }else if(target)target.focus({preventScroll:true});
  else if(planning())pane.querySelector('.ug-entries [aria-pressed=true]')?.focus({preventScroll:true});
  const detail=pane.querySelector('.exRiskQuote');
  if(detail){
   detail.dataset.key=gpState.connected?'X':mobile?'':'R';
   detail.ontoggle=()=>{if(detail.open)detail.scrollIntoView({block:'nearest'})}
  }
 }
 function toggleChart(){
  const zoom=find('ugZoom');
  if(!zoom)return;
  const expanded=el('panel').classList.toggle('ug-expanded');
  zoom.setAttribute('aria-expanded',expanded);
  zoom.textContent=expanded?'返回规划':'放大地图';
  focus(zoom)
 }
 function toggleQuote(){
  if(el('panel').classList.contains('ug-expanded'))return;
  const q=el('panel').querySelector('.exRiskQuote summary');
  if(q){focus(q);q.click()}
 }
 function command(raw){
  if(!active())return false;
  if(raw==='ugZoom'){toggleChart();return true}
  if(raw==='back'){back();return true}
  return false
 }
 function move(dx,dy){
  const pane=el('panel');
  if(pane.classList.contains('ug-expanded'))return;
  const quote=pane.querySelector('.exRiskQuote[open]');
  if(dy&&quote){
   (quote.closest('.ug-read,.ug-scroll')).scrollBy(0,dy*48);return
  }
  if(!pane.contains(gpState.focusEl)&&pane.contains(document.activeElement)&&document.activeElement.matches('button:enabled'))focus(document.activeElement);
  const cur=gpEnsureFocus(),action=cur?.dataset.do;
  if(!cur)return;
  if(dx>0&&action?.startsWith('ugOrder-'))return focus(pane.querySelector('.ugo-action:enabled')||find('exCargo-back'));
  if(dx<0&&cur.classList.contains('ugo-action'))return focus(pane.querySelector('.ugo-body [aria-pressed=true]'));
  if(dy>0&&action?.startsWith('exmap-entry-'))return focus(find('depart'));
  if(dy>0&&cur.closest('.ug-modes')&&pane.querySelector('.ug-mcard'))return focus(pane.querySelector('.ug-mcard[aria-pressed=true]')||pane.querySelector('.ug-mcard'));
  if(dy<0&&action==='depart'&&planning())return focus(pane.querySelector('.ug-entries button:last-child'));
  if(dy<0&&action==='depart'&&find('exmap-open'))return focus(find('exCargo-open'));
  if(dy<0&&action==='exCargo-open'&&!planning()&&find('exmap-open'))return focus(find('exmap-open'));
  U2UI.moveFocus(pane,dx,dy)
 }
 function pad(just,fire,dx,dy){
  if(!active())return false;
  if(just(1)||just(9)){back();return true}
  if(just(2)){toggleQuote();return true}
  if(just(0)&&gpState.focusEl?.matches('summary')&&el('panel').contains(gpState.focusEl)){toggleQuote();return true}
  if(just(0)){gpEnsureFocus()?.click();return true}
  if(fire)move(dx,dy);
  if(!el('panel').classList.contains('ug-expanded')&&(just(4)||just(5))){
   if(altar(modal)&&!planning()){
    const tabs=Object.keys(modesUI);
    find('monolith-'+tabs[(tabs.indexOf(gateTab)+(just(4)?-1:1)+tabs.length)%tabs.length])?.click()
   }else gpCycleTabs(just(4)?-1:1)
  }
  return true
 }
 function key(e){
  if(!active()||e.ctrlKey||e.metaKey||e.altKey)return false;
  if(e.code==='KeyR'&&altar(modal)){if(!e.repeat)toggleQuote();return true}
  if(e.code==='Escape'||e.code==='KeyG'||e.code==='Tab'&&altar(modal)){
   if(!e.repeat)back();return true
  }
  const pane=el('panel');
  if(e.code==='Tab'){
   const list=[...pane.querySelectorAll('button:enabled,summary')],idx=list.indexOf(document.activeElement);
   focus(idx<0?list.at(e.shiftKey?-1:0):list[(idx+(e.shiftKey?-1:1)+list.length)%list.length]);return true
  }
  const dx=Number(e.code==='ArrowRight')-Number(e.code==='ArrowLeft'),dy=Number(e.code==='ArrowDown')-Number(e.code==='ArrowUp');
  if(dx||dy){move(dx,dy);return true}
  if(e.code==='Enter'||e.code==='Space'){
   if(!e.repeat)(pane.contains(document.activeElement)?document.activeElement:gpEnsureFocus())?.click();
   return true
  }
  return false
 }
 return {reset,before,after,html,key,command,pad}
})();
