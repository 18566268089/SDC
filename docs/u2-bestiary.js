'use strict';
// U2-P. Reading positions are temporary and independent of bestiary kill counts.
// The same entries are used by the camp, the pause menu and the archivist.
const U2Bestiary=(()=>{
 const root=()=>el('panel'),esc=v=>U2UI.escape(v);
 const kinds={common:'普通敌人',elite:'精英与宝箱怪',boss:'秘境首领',unseen:'未击败'};
 const tierName=['未入阶','Ⅰ 阶','Ⅱ 阶','Ⅲ 阶'];
 const all=()=>Object.keys(F).filter(k=>!Object.hasOwn(constructs,k));
 const count=k=>bestiary[k]||0,seen=k=>count(k)>0;
 const recorded=()=>all().filter(seen);
 const kind=k=>bossType(k)?'boss':eliteType(k)?'elite':'common';
 const zoneIds=k=>frontier[k]?.[0]??expedition.zones.flatMap((row,i)=>row.slice(4).includes(k)?[i]:[]);
 const names=ids=>ids.map(id=>expedition.zones[id][0]).join('、')||'荒野各境';
 const btn=(cmd,label,on)=>'<button type="button" data-do="'+cmd+'" aria-pressed="'+on+'">'+label+'</button>';
 const stat=(text,tone='')=>'<small class="'+tone+'">'+text+'</small>';
 const fmt=n=>Econ.format(n);
 const active=()=>modal==='bestiary'||modal==='archive'&&!!root().querySelector('.up-study');
 const by=cmd=>root().querySelector('[data-do="'+cmd+'"]');
 const selected=()=>root().querySelector('.up-list [aria-pressed=true]');
 const current=()=>[document.activeElement,gpState.focusEl].find(b=>root().contains(b)&&b?.matches('button'))||selected()||by('up-inspect')||marked();
 const marked=()=>root().querySelector('.up-groups [aria-pressed=true],.uf-library nav [aria-pressed=true]');
 const slots=new Map();
 let mode,group,zone,studyReturn;
 const pageId=()=>mode==='kind'?group:'zone-'+zone;
 function slot(id){
  if(!slots.has(id))slots.set(id,{key:'',top:0,rail:0});
  return slots.get(id)
 }
 function reset(){
  slots.clear();mode='kind';group='common';zone=0;studyReturn=false
 }
 reset();
 function remember(next){
  if(modal==='bestiary'&&next!==undefined&&next!=='archive'&&next!=='bestiary')studyReturn=false;
  const list=root().querySelector('.up-list');
  if(!list)return;
  const pos=slot(list.dataset.page);
  pos.top=list.scrollTop;
  pos.rail=root().querySelector('.up-groups')?.scrollTop||0
 }
 function inspect(){
  remember();
  const k=slot('research').key;
  if(k&&seen(k)){
   mode='kind';group=kind(k);slot(group).key=k
  }
  studyReturn=true
 }
 function progress(k,full){
  const n=count(k),tier=ecologyTier(k),active=npcRebuilt('archive');
  const effect=!active?'史官重建后生效':tier?'对其伤害 +'+Math.round(ecologyBonus(k).dmg*100)+'%':'尚无伤害加成';
  const goal=ecologySteps[tier],next=goal?'再击败 '+(goal-n)+' 次升至 '+tierName[tier+1]:'已达最高阶';
  const track=ecologySteps.map((step,i)=>{
   const start=ecologySteps[i-1]||0;
   const width=Math.min(1,Math.max(0,(n-start)/(step-start)))*100;
   return '<div class="'+(n>=step?'done':'')+'"><i style="--progress:'+width+'%"></i>'+
    (full?stat(tierName[i+1]+' · '+step+' 次')+'<strong>+'+Math.round(ecologyDamage(i+1)*100)+'%</strong>':'')+'</div>'
  }).join('');
  return '<section class="up-progress"><div><b>生态研读 · '+tierName[tier]+'</b><span class="up-effect'+(active&&tier?' lit':'')+'">'+effect+'</span></div>'+
   '<div class="up-track" aria-hidden="'+!full+'">'+track+'</div>'+stat(next)+'</section>'
 }
 function detail(k,study){
  if(!k)return '<div class="up-empty"><b>'+(study?'尚无讨伐记录':'全部敌人均已击败')+'</b><p>'+
   (study?'首次击败敌人后，可在这里跟踪研读进度。':'切换类别或地区，查看已解锁的对策。')+'</p></div>';
  const ids=zoneIds(k),source=k==='mimic'?'全境随机':names(ids);
  const rare=bossType(k)?zoneUniques(ids[0]):[];
  const difficulty=modes[frontier[k]?.[1]??0].name;
  const move=expedition.techniques[k]?.[1];
  const head='<div class="up-lead"><canvas data-enemy="'+k+'" aria-hidden="true"></canvas><div>'+
   stat(foeRoles[k]+'　·　'+difficulty+'难度起')+'<h3>'+esc(F[k][0])+'</h3>'+
   '<span>'+(seen(k)?'已击败 '+fmt(count(k))+' 次':'尚未击败')+'</span></div></div>';
  if(study)return head+progress(k,true);
  return head+'<div class="up-range">'+stat('出没')+'<span>'+esc(source)+'</span></div>'+
   '<section class="up-tip"><b>'+(seen(k)&&move?'招式 · '+esc(move):'应对方式')+'</b>'+
   '<p>'+(seen(k)?esc(foeTips[k]||'观察预警招架与走位反击'):'击败后解锁对策')+'</p></section>'+
   (rare.length?'<div class="up-loot">'+stat('远征世界 Ⅱ 阶起 · 可能掉落专属暗金')+
    '<span>'+rare.map(id=>esc(catalog[id][1])).join('、')+'</span></div>':'')+
   progress(k,false)
 }
 function entries(keys,id,study){
  const pos=slot(id);
  if(!keys.includes(pos.key)){pos.key=keys[0]||'';pos.top=0}
  const rows=keys.map(k=>{
   const n=count(k);
   return btn('up-'+(study?'study':'foe')+'-'+k,'<b>'+esc(F[k][0])+'</b>'+
    stat(n?fmt(n)+' 次':'未击败',n>999999?'up-known up-long':n?'up-known':''),k===pos.key)
  }).join('');
  return '<div class="up-items"><div class="up-label"><span>'+(study?'讨伐记录':'敌人')+'</span><span>击败次数</span></div>'+
   '<div class="up-list uf-scroll" data-page="'+id+'">'+(rows||'<p>暂无记录</p>')+'</div></div>'+
   '<div class="up-page"><article class="up-detail uf-scroll" aria-live="polite">'+detail(pos.key,study)+'</article>'+
   (study?'<button class="uf-action primary" type="button" data-do="up-inspect">打开怪物图鉴</button>':'')+'</div>'
 }
 function research(){
  const rows=recorded().sort((a,b)=>count(b)-count(a));
  const label=rows.length?'已入阶 '+rows.filter(k=>ecologyTier(k)).length+' / '+rows.length+' 种':'尚未入阶';
  return '<section class="up-study"><div class="up-summary"><b>生态研读</b><span>'+
   stat('按击败次数排列')+label+'</span></div><div class="up-spread">'+entries(rows,'research',true)+'</div></section>'
 }
 function book(){
  const keys=all(),zones=mode==='zone',id=pageId();
  const groups=zones?expedition.zones.map(([name],z)=>['zone-'+z,name,keys.filter(k=>k==='mimic'||zoneIds(k).includes(z))]):
   Object.entries(kinds).map(([g,name])=>[g,name,keys.filter(k=>g==='unseen'?!seen(k):kind(k)===g)]);
  const rail=groups.map(([g,name,rows])=>btn('up-'+(zones?'':'group-')+g,esc(name)+
   stat(g==='unseen'?rows.length:rows.filter(seen).length+' / '+rows.length),g===id)).join('');
  const parent=U2Codex.bookSource();
  const back=parent==='archive'?(studyReturn?'返回研读':'返回史官'):parent==='pause'?'返回典籍':U2Camp.returnService()?'返回目录':'返回';
  return '<header class="uf-head"><h2><i aria-hidden="true"></i>怪物图鉴</h2><span>已记录 '+keys.filter(seen).length+' / '+keys.length+
   ' 种敌人</span>'+campNav()+'<button class="u2-close" data-do="back" type="button">'+back+'</button></header>'+
   '<main class="up-spread"><aside class="up-rail">'+
   '<div class="up-modes">'+btn('up-mode-kind','按类别',!zones)+btn('up-mode-zone','按地区',zones)+'</div>'+
   '<nav class="up-groups uf-scroll" aria-label="图鉴分类">'+rail+'</nav></aside>'+
   entries(groups.find(([g])=>g===id)[2],id,false)+'</main>'+
   '<footer class="up-foot"><span>'+(zones?'宝箱怪可能在全境随机出现。':'首次击败后，图鉴会记录应对方式。')+'</span>'+
   '<span>'+(gpState.connected?'X / Y 切换　LT / RT 翻阅':'生态研读　'+ecologySteps.join(' / ')+' 次')+'</span></footer>'
 }
 function mount(){
  const list=root().querySelector('.up-list');
  if(!list)return;
  const pos=slot(list.dataset.page),nav=root().querySelector('.up-groups');
  list.scrollTop=pos.top;
  if(nav){nav.scrollTop=pos.rail;marked()?.scrollIntoView({block:'nearest'})}
  selected()?.scrollIntoView({block:'nearest'});
  const canvas=root().querySelector('[data-enemy]');
  if(canvas)U2Specimens.draw(canvas,canvas.dataset.enemy);
  if(modal==='archive'&&studyReturn){
   studyReturn=false;
   const target=by('up-inspect');
   if(gpState.connected)U2UI.focus(target);else target.focus({preventScroll:true})
  }else if(gpState.connected)U2UI.focus(selected()||marked())
 }
 function render(){
  const pane=root();
  pane.className='panel uf-codex up-book';
  pane.innerHTML=bestiaryPanel();pane.scrollTop=0;mount();hud()
 }
 function command(raw){
  if(!active()||!raw.startsWith('up-'))return false;
  const [,act,key]=raw.split('-');
  const keys=gpState.connected||document.activeElement?.matches(':focus-visible');
  remember();
  if(act==='foe'||act==='study'){
   const list=root().querySelector('.up-list'),b=by(raw);
   if(!list.contains(b))return true;
   const pos=slot(list.dataset.page);
   list.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed','false');
   b.setAttribute('aria-pressed','true');pos.key=key;
   const page=root().querySelector('.up-detail');
   page.innerHTML=detail(key,act==='study');page.scrollTop=0;
   U2Specimens.draw(page.querySelector('canvas'),key);
   if(keys)U2UI.focus(b);
   return true
  }
  if(modal!=='bestiary'||!by(raw))return false;
  if(act==='group')group=key;
  else if(act==='zone')zone=Number(key);
  else if(act==='mode')mode=key;
  else return false;
  render();
  if(keys)U2UI.focus(by(raw));
  return true
 }
 function cycle(delta){
  const tabs=[...root().querySelectorAll('.up-groups button')];
  if(!tabs.length)return;
  tabs[(tabs.indexOf(marked())+delta+tabs.length)%tabs.length].click();
  U2UI.focus(selected()||marked())
 }
 function step(delta){
  const buttons=U2UI.actions(root()),i=buttons.indexOf(current());
  U2UI.focus(buttons[(i+delta+buttons.length)%buttons.length])
 }
 function move(dx,dy){
  const b=current(),study=modal==='archive';
  if(!b)return;
  if(b.closest('.up-list')){
   if(dx<0){U2UI.focus(marked());return}
   if(dx>0){U2UI.focus(study?by('up-inspect'):by('back'));return}
   const next=dy<0?b.previousElementSibling:b.nextElementSibling;
   if(next){next.click();U2UI.focus(next)}
   else if(!study&&dy<0)U2UI.focus(by('up-mode-'+mode));
   else if(study&&dy>0)U2UI.focus(by('up-inspect'));
   return
  }
  if(b.closest('.up-groups,.uf-library nav')){
   if(dx>0){U2UI.focus(selected()||by('up-inspect')||by('back'));return}
   if(dy){
    const next=dy<0?b.previousElementSibling:b.nextElementSibling;
    if(!next)U2UI.focus(by('up-mode-'+mode)||by('back'));
    else if(study)U2UI.focus(next);
    else{const cmd=next.dataset.do;next.click();U2UI.focus(by(cmd))}
   }
   return
  }
  if(b.closest('.up-modes')){
   if(dx){const cmd='up-mode-'+(dx>0?'zone':'kind');by(cmd).click();U2UI.focus(by(cmd))}
   else U2UI.focus(dy>0?marked():by('back'));
   return
  }
  if(dx<0||dy){U2UI.focus(selected()||marked());return}
  step(dx)
 }
 function scroll(dir){
  const pane=root().querySelector('.up-detail');
  if(pane)pane.scrollTop+=dir*pane.clientHeight*.8
 }
 function key(e){
  if(!active()||e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return false;
  const k=e.code,dx=+(k==='ArrowRight')-+(k==='ArrowLeft'),dy=+(k==='ArrowDown')-+(k==='ArrowUp');
  if(dx||dy)move(dx,dy);
  else if(k==='Tab')step(e.shiftKey?-1:1);
  else if(k==='PageUp'||k==='PageDown')scroll(k==='PageUp'?-1:1);
  else if(k==='Enter'||k==='Space'){if(!e.repeat)current()?.click()}
  else return false;
  return true
 }
 function pad(just,fire,dx,dy){
  if(!active())return false;
  if(just(1)||just(9))by('back').click();
  else if(just(0))current()?.click();
  else if(just(4)||just(5)){
   if(home)gpCycleTabs(just(4)?-1:1);
   else cycle(just(4)?-1:1)
  }else if(just(2)||just(3))cycle(just(2)?-1:1);
  else if(just(6)||just(7))scroll(just(6)?-1:1);
  else if(fire)move(dx,dy);
  return true
 }
 return {reset,remember,recorded,render,book,research,inspect,mount,command,key,pad}
})();
