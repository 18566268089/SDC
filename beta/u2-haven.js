'use strict';
// U2-N. The story queue, rebuild transactions and facility levels remain in the game.
const U2Haven=(()=>{
 const handles=k=>['dialogue','priest','rebuild','camp'].includes(k);
 const root=()=>el('panel'),esc=s=>U2UI.escape(s),by=k=>root().querySelector('[data-do="'+k+'"]');
 const portraits=['priest','knight','merchant','vault','smith','master','alchemy','enchanter','antiquary','archive','raven','astrologer'];
 const residents=()=>DB.all('npc_base').filter(r=>r.needsRebuild);
 const tierReady=()=>rebuiltCount()>=2||campTotalLevel()>0;
 const portrait=code=>{
  const i=portraits.indexOf(code);
  return i<0?'<span class="un-board" aria-hidden="true"></span>':
   '<span aria-hidden="true" class="un-face" style="background-position:'+i%4*100/3+'% '+Math.floor(i/4)*50+'%"></span>'
 };
 let resident='',facility='',admitted='',fromPriest=false,replay=false,review=null,sources=false,nextFocus='',railTop=0;
 // A material-count prerequisite can cease to hold after a partial payment.
 // Preserve the original open worksite until the player leaves or switches it.
 function selectSite(code){
  rebuildTarget=code;admitted=npcUnlockState(code).ok?code:''
 }
 const viaPriest=()=>modal==='priest'&&(!U2Camp.returnService()||U2Camp.returnService()==='priest');
 function enterSite(code){
  selectSite(code);fromPriest=viaPriest();sources=false;railTop=0
 }
 function before(k){
  if(k===modal||!handles(k))return;
  sources=false;review=null;railTop=0;nextFocus='';
  if(k==='camp'&&modal!=='abyssMenu'&&modal!=='gate'){fromPriest=viaPriest();facility=campDefs[0].id}
  if(k==='priest'){
   if(modal!=='recovery'&&!(fromPriest&&['rebuild','camp'].includes(modal))&&!replay)resident='';
   fromPriest=false
  }
  if(k==='dialogue')replay=modal==='priest'
 }
 function resume(prev){
  if(prev!=='dialogue'||!replay)return false;
  const back=home&&!pendingStoryQueue.length;
  if(back)panel('priest');
  replay=false;return back
 }
 function dialogue(){
  if(!dialogueState)return '';
  const {stage,lines,idx}=dialogueState,line=lines[idx],last=idx===lines.length-1;
  const hint=gpState.connected?'A 继续'+(stage.skippable?'　B 跳过':''):mobile?'':'空格 / Enter 继续';
  return portrait(line.avatar)+'<div class="un-lines" aria-live="polite"><header><h2>'+esc(line.speaker)+
   '</h2><small>'+esc(stage.name)+'　'+(idx+1)+' / '+lines.length+'</small></header>'+
   '<p>'+fmtDialogueText(esc(line.text))+'</p></div><footer><small>'+hint+'</small>'+
   (stage.skippable?button('跳过','dlgSkip'):'')+button(last?'结束对话':'继续　›','dlgNext',true)+'</footer>'
 }
 function header(title,note){
  const back=review?'取消核对':sources?'返回明细':fromPriest&&modal!=='priest'?'返回牧师':
   modal==='camp'&&pausedFromMenu?'返回暂停':U2Camp.returnService()?'返回目录':'返回长街';
  return '<header><h2>'+esc(title)+'</h2><small>'+esc(note)+'</small>'+
   (review?'':campNav())+button(back,'un-back')+'</header>'
 }
 function split(railLabel,items,body,ops,foot){
  return '<main><aside><div class="un-scene"><strong>'+esc(railLabel)+'</strong></div>'+
   '<nav class="un-list" aria-label="'+esc(railLabel)+'">'+items+'</nav></aside>'+
   '<section><article aria-live="polite">'+body+'</article><div class="un-ops">'+ops+
   '</div></section></main><footer>'+foot+'</footer>'
 }
 function entry(action,label,tag,tone,selected){
  return '<button type="button" data-do="'+action+'" aria-pressed="'+selected+'"'+(review?' disabled':'')+'><span>'+
   esc(label)+'</span><small class="'+tone+'">'+esc(tag)+'</small></button>'
 }
 function state(r){
  const built=npcRebuilt(r.code),unlock=built||modal==='rebuild'&&admitted===r.code?{ok:true}:npcUnlockState(r.code);
  const pct=rebuildPct(r.code),progress=pct>0;
  const status=built?'已入驻':!unlock.ok?'尚未解锁':progress?'施工中 '+Math.round(100*pct)+'%':'可修复';
  return {built,unlock,status,tone:built?'un-ok':!unlock.ok?'':progress?'un-blue':'un-gold',req:DB.get('npc_rebuild',r.id)}
 }
 function overview(rows,chosen,isSite){
  return rows.map(r=>{
   const {req,status,tone}=state(r);
   return entry((isSite?'un-site-':'un-resident-')+r.code,req.builtName,status,tone,r===chosen)
  }).join('')
 }
 function identity(r,isSite){
  const {req,tone,status,built}=state(r);
  const line=isSite?req.ruinName+' → '+req.builtName:r.title;
  return '<div class="un-identity">'+portrait(r.code)+'<div><small>'+esc(line)+'</small><h3>'+esc(r.name)+'</h3></div>'+
   '<b class="'+tone+'">'+esc(status)+'</b></div>'+
   '<p>'+esc(built?req.desc.replace(/^修复后/,''):req.desc)+'</p>'
 }
 function gift(r){
  const g=DB.get('npc_gift',r.id);
  return g?'<p class="un-gold">落成赠礼　'+esc(g.giftDesc)+'</p>':''
 }
 function priest(){
  const rows=residents(),r=rows.find(t=>t.code===resident)||rows.find(t=>!npcRebuilt(t.code)&&npcUnlockState(t.code).ok)||rows[0];
  resident=r.code;
  const {built,req,unlock}=state(r),ready=tierReady();
  const body=identity(r,false)+(built?'':gift(r))+(built?'<p class="un-ok">已入驻'+esc(req.builtName)+'，可直接前往。</p>':
   unlock.ok?costs(Econ.feeRow(req),story.contributed[r.code]||{},'preview').html:
   '<p class="un-warn">解锁条件　'+esc(unlock.hint||'继续探索和重建营地')+'</p>');
  const action=built?button('前往'+esc(req.builtName),'pOpen-'+r.panelId,true):
   button(unlock.ok?'前往工地':'尚未解锁','pRebuild-'+r.code,true,!unlock.ok);
  const ops=action+button(ready?'营地建设':'再修复 '+(2-rebuiltCount())+' 处开放建设','camp',false,!ready);
  const foot=exPriestEntry()+button('余烬星盘','tree')+button('回顾序章','replay-S1')+button('回顾引魂','replay-S3B');
  return header('牧师 · 赛拉斯','已入驻 '+rebuiltCount()+' / '+REBUILD_KEYS.length)+
   split('营地居民',overview(rows,r,false),body,ops,foot)
 }

 // Read-only estimates use the same stack order as consumeCampPool and spend.
 function drawFrom(kind,amount,core){
  if(kind==='gold'){
   const bag=Math.min(p.gold,amount);
   return [bag,amount-bag]
  }
  const items=campMaterialPool(o=>kind==='core'?o.kind==='core'&&o.key===core:o.kind===(kind==='dust'?'temper':'material'));
  const counts=[0,0];
  for(const o of items){
   if(!amount)break;
   const n=Math.min(o.count,amount);
   counts[p.bag.includes(o)?0:1]+=n;amount-=n
  }
  return counts
 }
 function costs(req,paid,mode){
  const site=mode!=='camp',work=mode==='site',have=campResourceCounts(),detail=sources||review;
  const fields=[['mats','基础材料'],['dust','淬火石'],['gold','金币']];
  if(req.core&&req.coreN)fields.push(['core',catalog[req.core][1]]);
  let any=false,ready=true,body='';
  for(const [kind,label] of fields){
   const total=kind==='core'?req.coreN:req[kind];
   if(!total)continue;
   const stock=kind==='core'?have.core(req.core):have[kind],used=Math.min(paid[kind]||0,total);
   const need=total-used,take=Math.min(need,stock),short=need-take;
   const fmt=kind==='gold'?n=>Econ.format(n):String;
   any||=take>0;ready&&=!short;
   const [bag,vaultN]=detail?drawFrom(kind,take,req.core):[0,0];
   const state=!need?'已齐':short?'缺 '+fmt(short):'充足';
   body+='<div class="un-cost"><span>'+esc(label)+'</span>'+
    '<span>'+(detail?fmt(take):site?fmt(used)+' / '+fmt(total):fmt(total))+'</span>'+
    '<span>'+(detail?fmt(bag):fmt(stock))+'</span>'+
    (detail?'<span>'+fmt(vaultN)+'</span>':'')+
    '<span class="'+(short?'un-gold':'un-ok')+'">'+state+'</span>'+
    (work&&!detail?button('投入','rb-'+kind,false,!take):'')+'</div>'
  }
  const columns=detail?['物资',work?'本次投入':'预计扣除','背包','仓库','缺口']:
   ['物资',site?'已投 / 所需':'所需','可用','缺口',...(work?['']:[])];
  return {any,ready,html:'<div class="un-costs '+(detail?'un-detail':work?'un-pay':'')+'"><div class="un-cost un-head">'+
   columns.map(s=>'<span>'+s+'</span>').join('')+'</div>'+body+'</div>'}
 }
 const costTitle=label=>'<div class="un-cost-title"><b>'+label+'</b></div>';
 const sourceButton=()=>button(sources?'返回明细':'查看扣除来源','un-sources');
 const policy='低品质材料优先，跳过锁定材料。金币先用背包，再用仓库。';
 function rebuild(){
  const rows=residents().filter(t=>!npcRebuilt(t.code)),r=rows.find(t=>t.code===rebuildTarget);
  if(!r)return header('重建工地','余烬营地')+'<p>该建筑无需修复。</p>';
  const {req,unlock}=state(r),cost=costs(Econ.feeRow(req),story.contributed[r.code]||{},'site');
  const body=identity(r,true)+gift(r)+(unlock.ok?costTitle(sources?'预计投入':'工地物资')+cost.html:
   '<p class="un-warn">解锁条件　'+esc(unlock.hint)+'</p>');
  const label=!unlock.ok?'尚未解锁':!cost.any?'暂无可投入物资':cost.ready?'投入所需物资并完工':'投入可用物资';
  const foot=sources?policy:'可分批投入，已投入的物资在阵亡后保留。';
  return header('重建工地','已重建 '+rebuiltCount()+' / '+REBUILD_KEYS.length)+
   split('待重建',overview(rows,r,true),body,button(label,'rb-all',true,!unlock.ok||!cost.any)+(unlock.ok?sourceButton():''),'<small>'+foot+'</small>')
 }
 function facilities(){
  const d=campDefs.find(t=>t.id===facility)||campDefs[0],level=camp[d.id]||0,maxed=level>=campCosts.length;
  facility=d.id;
  const items=campDefs.map(t=>{
   const lv=camp[t.id]||0;
   return entry('un-facility-'+t.id,t.name,lv===campCosts.length?'已满级':'Lv.'+lv,lv?'un-gold':'',t===d)
  }).join('');
  const effect=(lv,tag)=>'<div class="un-effect"><small>'+tag+' Lv.'+lv+'</small><span>'+esc(lv?d.fx[lv-1]:'尚未获得加成')+'</span></div>';
  let body='<div class="un-name"><h3>'+esc(d.name)+'</h3><small>'+esc(d.tag)+'</small></div>'+
   (review||sources?'':'<p>'+esc(d.desc)+'</p>')+effect(level,'当前');
  let ops=button('已满级','un-review',false,true);
  if(!maxed){
   const cost=costs(Econ.feeRow(campCosts[level]),{},'camp');
   body+=effect(level+1,'升级后')+costTitle(review?'确认扣除':sources?'扣除预览':'升级物资')+cost.html;
   ops=review?button('取消','un-cancel')+button('确认升至 Lv.'+(level+1),'campUp-'+d.id,true,!cost.ready):
    button(cost.ready?'核对升级':'物资不足','un-review',true,!cost.ready)+sourceButton()
  }else{
   const h=campResourceCounts();
   body+='<p class="un-ok">本设施已达到最高等级，永久加成已生效。</p>'+
    '<p>可用物资　基础材料 '+h.mats+'　淬火石 '+h.dust+'　金币 '+Econ.format(h.gold)+
    '<br>侵蚀核 '+h.core('erodeCore')+'　永夜核 '+h.core('nightCore')+'</p>'
  }
  const total=campDefs.length*campCosts.length;
  const foot='<small>'+(review||sources?policy:esc(campRankTitle())+'　·　升级后建筑外观和永久加成同步生效。')+'</small>'+
   (review?'':button('前往无尽深渊','abyssMenu'));
  return header(review?'核对升级':'营地建设','繁荣度 '+campTotalLevel()+' / '+total)+
   split('营地设施',items,body,ops,foot)
 }
 function show(k){
  root().className='panel un un-'+k;
  return k==='dialogue'?dialogue():k==='priest'?priest():k==='rebuild'?rebuild():facilities()
 }
 const active=()=>handles(modal)&&root().classList.contains('un');
 const pick=()=>root().querySelector('.un-list [aria-pressed=true]');
 const current=()=>root().contains(document.activeElement)&&document.activeElement.matches('button:enabled')?document.activeElement:null;
 const initial=()=>by('un-cancel')||by('dlgNext')||pick()||by('un-back');
 function after(){
  const rail=root().querySelector('.un-list');
  if(rail)rail.scrollTop=railTop;
  const b=by(nextFocus)||initial();
  nextFocus='';
  if(b===pick())b?.scrollIntoView({block:'nearest'});
  if(gpState.connected||review||root().matches(':focus-within'))U2UI.focus(b)
 }
 function refresh(focus=''){
  railTop=root().querySelector('.un-list')?.scrollTop||0;
  nextFocus=focus;panel(modal)
 }
 function back(){
  if(modal==='dialogue'){by('dlgSkip')?.click();return}
  if(review){review=null;refresh('un-review');return}
  if(sources){sources=false;refresh('un-sources');return}
  if(fromPriest&&modal!=='priest'){panel('priest');return}
  if(modal==='camp'&&pausedFromMenu){pausedFromMenu=false;panel('pause');return}
  leavePanel()
 }
 function command(raw){
  if(!active())return false;
  if(raw==='un-back'||raw==='back'||raw==='un-cancel'){back();return true}
  if(modal==='dialogue')return raw==='dlgSkip'&&!dialogueState?.stage.skippable;
  if(raw.startsWith('campUp-')){
   if(!review||raw!=='campUp-'+review.id||camp[review.id]!==review.level)return true;
   review=null;sources=false;return false
  }
  if(review)return true;
  if(raw==='un-sources'){sources=!sources;refresh('un-sources');return true}
  if(raw==='un-review'&&modal==='camp'){
   review={id:facility,level:camp[facility]||0};sources=false;refresh('un-cancel');return true
  }
  if(raw.startsWith('un-')){
   const [,action,code]=raw.split('-');
   if(action==='resident')resident=code;
   else if(action==='site'&&rebuildTarget!==code)selectSite(code);
   else if(action==='facility')facility=code;
   else return true;
   sources=false;refresh(raw);return true
  }
  if(modal==='priest'&&raw==='camp'&&!tierReady())return true;
  if(modal==='rebuild'&&raw.startsWith('rb-')){
   if(rebuildTarget!==admitted)return true;
   sources=false;railTop=root().querySelector('.un-list')?.scrollTop||0
  }
  return false
 }
 function cycle(delta){
  const options=[...root().querySelectorAll('.un-list button:enabled')];
  if(!options.length)return;
  const b=options[(options.indexOf(pick())+delta+options.length)%options.length];
  b.click();U2UI.focus(pick())
 }
 function step(delta){
  const list=U2UI.actions(root()),i=list.indexOf(current()||initial());
  if(list.length)U2UI.focus(list[(i+delta+list.length)%list.length])
 }
 function move(dx,dy){
  const b=current()||initial();
  if(review&&dx){U2UI.focus(dx>0?by('campUp-'+facility):by('un-cancel'));return}
  if(b?.closest('.un-list')){
   if(dy){cycle(dy);return}
   if(dx>0){
    U2UI.focus(root().querySelector('article button:enabled,.un-ops button:enabled,footer button:enabled')||by('un-back'));return
   }
  }
  if(dx<0&&b?.closest('article')&&pick()){U2UI.focus(pick());return}
  step(dx||dy)
 }
 function page(delta){
  const box=root().querySelector('article,.un-lines');
  if(box)box.scrollTop+=delta*box.clientHeight*.78
 }
 function key(e){
  if(!active()||e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return false;
  const k=e.code;
  if(k==='Escape'||modal!=='dialogue'&&logicalKey(k)==='KeyG'){if(!e.repeat)back();return true}
  if(k==='Tab'){step(e.shiftKey?-1:1);return true}
  if(k==='Enter'||k==='Space'){if(!e.repeat)(current()||initial())?.click();return true}
  if(k==='PageUp'||k==='PageDown'){page(k==='PageDown'?1:-1);return true}
  const dx=+(k==='ArrowRight')-+(k==='ArrowLeft'),dy=+(k==='ArrowDown')-+(k==='ArrowUp');
  if(dx||dy){move(dx,dy);return true}
  return false
 }
 function pad(just,fire,dx,dy){
  if(!active())return false;
  if(just(1)||just(9))back();
  else if(just(0))(current()||initial())?.click();
  else if(just(4)||just(5))cycle(just(4)?-1:1);
  else if(just(6)||just(7))page(just(6)?-1:1);
  else if(fire)move(dx,dy);
  return true
 }
 return {handles,before,enterSite,resume,show,after,command,key,pad}
})();
