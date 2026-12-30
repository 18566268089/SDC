'use strict';
// U2-O. The desk stores selection and focus only. All purchases, grants,
// title changes and departures stay on the original game commands.
const U2Omens=(()=>{
 const handles=k=>k==='astrologer'||k==='board'||k==='achievements';
 const root=()=>el('panel'),active=()=>handles(modal)&&root().classList.contains('uo');
 const esc=v=>U2UI.escape(v),fmt=n=>Econ.format(n);
 const by=k=>root().querySelector('[data-do="'+k+'"]');
 const sprite=k=>'<span class="uo-icon"><span data-sprite="'+esc(k)+'"></span></span>';
 const gold=n=>'<span class="uo-gold">'+sprite('coin')+fmt(n)+' 金</span>';
 const status={all:'全部悬赏',ready:'可领取',active:'进行中',claimed:'已领取',titles:'称号'};
 const filters=(k=modal)=>k==='board'?['all','ready','active','claimed']:['ready','active','claimed','titles'];
 const tabs=()=>modal==='astrologer'?['uo-stars','uo-world']:filters().map(k=>'uo-filter-'+k);
 let tab='',chosen='',slot=0,review=false,top=0,focusKey='',keys=false;
 function before(k){
  if(!handles(k)||k===modal)return;
  review=false;keys=false;focusKey='';
  if(k==='board'&&modal==='exOrders'&&filters(k).includes(tab)){focusKey='exCargo-open';return}
  if(k==='astrologer'&&['stars','world'].includes(tab)&&(modal==='gate'||modal==='abyssMenu')){
   focusKey='astroGo-'+gateTab;return
  }
  tab=k==='board'?'all':k==='astrologer'?'stars':'';
  chosen='';slot=0;top=0
 }
 function backLabel(){
  const parent=modal==='achievements'&&U2Codex.bookSource();
  if(parent)return parent==='archive'?'返回史官':'返回典籍';
  return U2Camp.returnService()?'返回目录':home?'返回长街':'返回'
 }
 function item(id,label,trailing='',on=false,tone=''){
  return '<button type="button" data-do="'+esc(id)+'" aria-pressed="'+on+'"><span>'+esc(label)+
   '</span>'+(trailing!==''?'<small class="'+tone+'">'+esc(trailing)+'</small>':'')+'</button>'
 }
 function frame(title,note,art,rail,detail,foot){
  return '<header><h2>'+title+'</h2><small>'+note+'</small>'+
   (review?'':campNav())+button(review?'取消重抽':backLabel(),'back')+'</header>'+
   '<main><aside><div aria-hidden="true" class="uo-scene uo-'+art+'"></div><nav aria-label="'+title+'栏目">'+rail+'</nav></aside>'+
   detail+'</main><footer>'+foot+'</footer>'
 }
 function article(content,actions){
  return '<section><article aria-live="polite">'+content+'</article>'+(actions?'<div class="uo-ops">'+actions+'</div>':'')+'</section>'
 }

 // The draw is random. The cost and signature come from the game and its table.
 function stars(){
  const d=services.divination,fee=divinationFee(),balance=campGold(),short=Math.max(0,fee-balance);
  const effects={power:'攻击',armor:'减伤',crit:'暴击',luck:'寻宝',gold:'掉金',cd:'冷却'};
  const badges='<div class="uo-signs">'+DB.all('divination_pool').map(s=>
   '<span class="'+(s.code===d?.code?'uo-lit':'')+'">'+esc(s.name.split(' · ')[0])+
    '<small>'+esc(effects[s.statKey])+'</small></span>').join('')+'</div>';
  let body='<div class="uo-lead"><span class="uo-portrait" aria-hidden="true"></span><div><small>'+
   (d?'当前星签':'星穹观象台')+'</small><h3>'+esc(d?d.name:'尚未求签')+'</h3></div></div>';
  if(d){
   const text=String(d.desc||'').replace(/^本次远征\/深渊/,'');
   const scope=d.statKey==='luck'?'签文中的寻宝加成目前未计入掉落。':
    d.statKey==='gold'?'提高怪物掉金，不影响深渊奖池。':'离营后生效，适用于远征、深渊与首领连战。';
   body+='<p class="uo-sign">'+esc(text)+'</p><p class="'+(d.statKey==='luck'?'uo-warn':'')+'">'+scope+'</p>'
  }else body+='<p>首次免费，随机获得一枚星签。求签后仍可调整配装。</p>'+
   '<p class="uo-warn">寻宝签的加成目前未计入掉落。</p>';
  let actions='';
  if(review){
   body+='<div class="uo-rule"><b>重新求签</b><span>本次支付　'+gold(fee)+'</span></div>'+
    '<p>确认后会替换当前星签，也可能再抽到同一签。</p>'+
    '<p class="uo-blue">支付后剩余　'+fmt(balance-fee)+' 金</p>';
   actions=button('取消','uo-cancel')+button('确认重抽','astroRoll',true,!!short)
  }else{
   body+='<div class="uo-rule"><b>星签一览</b><small>随机求取</small></div>'+badges+
    '<div class="uo-rule"><span>重抽费用　'+gold(fee)+'</span>'+
    (d&&short?'<span class="uo-warn">还缺 '+fmt(short)+' 金</span>':'<small>重抽可能同签</small>')+'</div>';
   actions=d?button(short?'金币不足':'重新求签','uo-redraw',true,!!short):button('免费星象求签','astroRoll',true)
  }
  return article(body,actions)
 }
 function world(){
  const tier=unlockedWorldTier;
  return article('<h3>世界阶级与暗月契约</h3><p>已解锁至 '+esc(worldTiers[tier].name)+'。在出征圣坛选择阶级和契约。</p>'+
   worldTiers.map((w,i)=>'<div class="uo-world-row"><b>'+esc(w.name)+'</b><span>世界掉率 ×'+w.luck+
    '</span><small class="'+(i<=tier?'uo-blue':'')+'">'+(i<=tier?'已解锁':esc(w.unlockTip))+'</small></div>').join('')+
   '<div class="uo-rule"><b>暗月契约</b><small>Ⅲ 阶九境远征可选</small></div>'+
   covenantDefs.map(c=>'<div class="uo-cov"><span>'+esc(c.name)+'</span><small>'+esc(c.desc)+'</small><b>+'+pct(c.bonus)+'</b></div>').join(''),'')
 }
 function astrology(){
  const rail=item('uo-stars','星象求签',services.divination?'已求签':'首次免费',tab==='stars','uo-blue')+
   item('uo-world','世界阶级与契约','',tab==='world')+
   '<div class="uo-divider">前往出征设置</div>'+
   item('astroGo-expedition','九境远征',worldTiers[unlockedWorldTier].short)+
   item('astroGo-abyss','无尽深渊','最高 '+(chronicle.abyssBest||0)+' 层')+
   item('astroGo-rush','首领连战',chronicle.bestRushTime?'最快 '+duration(chronicle.bestRushTime):'暂无纪录');
  const foot=review?'确认后立即支付，取消保留原签。':tab==='stars'?'远征回营后星签消散。挑战结束后保留星签。':'切换出征设置不会立即开战。';
  return frame('占星师 · 瑟琳',review?'核对重抽':'战前求签','stars',rail,tab==='world'?world():stars(),
   '<small>'+foot+'</small><span>营地可用　'+gold(campGold())+'</span>')
 }

 function rewards(){
  if(modal==='board')return contracts.map((c,i)=>({id:String(i),name:c.title,value:c,
   state:c.claimed?'claimed':c.progress>=c.target?'ready':'active'}));
  return achievementDefs.map(a=>({id:a.id,name:a.name,value:a,state:achievements.claimed.includes(a.id)?'claimed':
   achievements.unlocked.includes(a.id)?'ready':'active'}))
 }
 function titleRows(){
  const rows=achievementDefs.filter(a=>a.title&&achievements.unlocked.includes(a.id))
   .map(a=>({id:a.id,name:a.title,source:a.name}));
  const heart=exHeartTitleChoice();
  if(heart)rows.unshift(heart);
  return rows
 }
 function selection(rows){
  if(!rows.length){chosen='';slot=0;return null}
  const at=rows.findIndex(r=>r.id===chosen);
  if(at>=0)slot=at;
  else if(!chosen){
   const first=rows.findIndex(r=>tab==='titles'?r.name===achievements.title:r.state==='ready');
   slot=Math.max(0,first)
  }
  slot=Math.min(slot,rows.length-1);chosen=rows[slot].id;
  return rows[slot]
 }
 function condition(a){
  return a.id==='richRun'?a.desc.replace('1000',fmt(Econ.gold(1000))):a.desc
 }
 // These are readings, never the unlocking test. The game owns a.check().
 function reading(id){
  const stats={
   firstBoss:()=>chronicle.bossKills+' 位',clear4:()=>chronicle.clears+' 次',
   noHitBoss:()=>(achievements.noHitBoss||0)+' 次',crit300:()=>achievements.maxCrit||0,
   parry20:()=>(achievements.parries||0)+' 次',tier2:()=>worldTiers[unlockedWorldTier].short,
   tier3:()=>worldTiers[unlockedWorldTier].short,cov2:()=>(chronicle.maxCovenants||0)+' 条',
   rushWin:()=>(chronicle.rushClears||0)+' 次',riftOut:()=>(chronicle.riftExtracts||0)+' 次',
   richRun:()=>fmt(chronicle.bestLoot||0)+' 金',score2500:totalGearScore,score5000:totalGearScore,
   set4:()=>Math.max(0,...Object.values(activeSets()))+' 件',
   plus9:()=>'+'+Math.max(0,...[...p.gear,...p.bag,...vault.items].filter(o=>o?.kind==='gear').map(o=>o.plus||0)),
   museum12:exCustodyLegacyCount,museum24:exCustodyLegacyCount,museumAll:exCustodyLegacyCount,camp10:campTotalLevel,
   abyss5:()=>chronicle.abyssBest||0,abyss10:()=>chronicle.abyssBest||0,abyss20:()=>chronicle.abyssBest||0
  };
  return stats[id]?.()??'—'
 }
 function rewardDetail(row,board){
  const {value:a,state,id}=row,can=state==='ready',paid=state==='claimed';
  const name=esc(row.name),label=can?'已达成 · 待领取':paid?'已领取':'进行中';
  let body='<div class="uo-tag '+(can?'uo-blue':'')+'">'+label+'</div><h3>'+name+'</h3>'+
   '<p>'+esc(board?a.desc:condition(a))+'</p>';
  if(board){
   const ratio=pct(unit(a.progress/a.target));
   body+='<div class="uo-count">契约进度　<b>'+a.progress+' / '+a.target+'</b></div>'+
    '<div class="uo-meter"><i style="width:'+ratio+'"></i></div>'
  }else if(state==='active')body+='<p class="uo-blue">当前进度　'+esc(reading(id))+'</p>';
  body+='<div class="uo-rule"><b>'+(paid?'已领取':'达成奖励')+'</b>'+gold(board?a.rewardGold:Econ.gold(a.gold))+'</div>';
  if(board)body+='<div class="uo-loot">'+sprite(a.rewardKey)+'<span>'+esc(tiers[a.rewardGrade][0])+' · '+
    esc(catalog[a.rewardKey][1])+' ×'+a.rewardCount+'</span></div>';
  else if(a.title)body+='<p class="uo-unlocks">'+(state==='active'?'解锁称号':'可用称号')+'　'+esc(a.title)+'</p>';
  const cta=paid?'已领取':!can?'未达成':!home?'回营后领取':board?'领取悬赏奖励':'领取成就奖励';
  return article(body,button(cta,can?(board?'claim-':'achClaim-')+id:'noop',can,!(can&&home)))
 }
 function titleDetail(row){
  const equipped=row.name===achievements.title;
  return article('<div class="uo-tag">'+(equipped?'正在佩戴':'已解锁')+'</div><h3>'+esc(row.name)+'</h3>'+
   '<p>来自「'+esc(row.source)+'」</p><div class="uo-rule"><b>当前称号</b><span>'+esc(achievements.title||'未佩戴')+'</span></div>'+
   '<p>更换称号不影响成就加成，也不会领取赏金。</p>',
   button(equipped?'卸下称号':'佩戴称号','achTitle-'+row.id,true))
 }
 function rewardPage(board){
  const rows=rewards(),titles=board?[]:titleRows();
  const counts={all:rows.length,titles:titles.length,claimed:0,ready:0,active:0};
  for(const r of rows)counts[r.state]++;
  if(!tab)tab=counts.ready?'ready':counts.active?'active':'claimed';
  const list=tab==='titles'?titles:rows.filter(r=>tab==='all'||r.state===tab);
  const row=selection(list);
  const rail=filters().map(k=>item('uo-filter-'+k,k==='ready'&&!home?'回营领取':status[k],counts[k],tab===k,k==='ready'&&counts.ready?'uo-blue':'')).join('')+
   (board&&exEnabled()?'<div class="uo-divider">另行接取</div>'+item('exCargo-open','自选出征委托',exProfile.cargo.pending?'待领奖':exProfile.cargo.pick?'已接取':'›',false,'uo-blue'):'');
  const work=list.length?'<div class="uo-work"><div class="uo-items" role="group" aria-label="'+status[tab]+'">'+
   list.map(r=>{
    const sub=tab==='titles'?r.name===achievements.title?'佩戴中':'可佩戴':board?status[r.state]+'　'+r.value.progress+' / '+r.value.target:
     r.state==='active'?condition(r.value):r.state==='ready'?fmt(Econ.gold(r.value.gold))+' 金':'已领取';
    const id=tab==='titles'?'title':board?'contract':'medal';
    return '<button type="button" data-do="uo-'+id+'-'+esc(r.id)+'" aria-pressed="'+(row===r)+'"><b>'+esc(r.name)+'</b>'+
     '<small class="'+(r.state==='ready'||sub==='佩戴中'?'uo-blue':'')+'">'+esc(sub)+'</small></button>'
   }).join('')+'</div>'+(tab==='titles'?titleDetail(row):rewardDetail(row,board))+'</div>':
   '<div class="uo-empty"><h3>'+({active:'没有进行中的项目',claimed:'还没有领取记录',titles:'暂无可用称号',ready:'暂无待领奖励'})[tab]+
   '</h3><p>'+(tab==='titles'?'达成附带称号的成就后，可以在这里佩戴。':'可切换左侧栏目查看其他进度。')+'</p></div>';
  if(board)return frame('守夜悬赏板','待领取 '+counts.ready,'board',rail,work,
   '<small>悬赏随远征自动追踪，达成后回营领取。</small><span>累计完成 '+(chronicle.contractsDone||0)+' 项</span>');
  const ab=achBonus();
  const worn=achievements.title?'　·　'+esc(achievements.title):'';
  return frame('守夜成就','已达成 '+achievements.unlocked.length+' / '+achievementDefs.length+worn,'medals',rail,work,
   '<small>每 3 项永久增加 5 生命与 1% 奥术伤害</small><span>当前　生命 +'+ab.hp+'　奥术伤害 +'+pct(ab.magic)+'</span>')
 }
 function show(k){
  root().className='panel uo uo-'+k;
  return k==='astrologer'?astrology():rewardPage(k==='board')
 }
 const rail=()=>root().querySelector('nav[aria-label$="栏目"]');
 const selected=()=>root().querySelector('.uo-items [aria-pressed=true]');
 const action=()=>root().querySelector('.uo-ops button:enabled');
 const marked=()=>rail().querySelector('[aria-pressed=true]');
 const initial=()=>by('uo-cancel')||selected()||marked()||by('back');
 const current=()=>root().contains(document.activeElement)&&document.activeElement.matches('button:enabled')?document.activeElement:initial();
 function after(){
  const list=root().querySelector('.uo-items');
  if(list){list.scrollTop=top;selected()?.scrollIntoView({block:'nearest'})}
  if(review)rail().querySelectorAll('button').forEach(b=>b.disabled=true);
  fillArt(root());
  const next=by(focusKey);
  if(review||keys||gpState.connected)U2UI.focus(next&&!next.disabled?next:initial());
  focusKey=''
 }
 function refresh(focus=''){
  focusKey=focus;root().innerHTML=show(modal);after()
 }
 function receipt(text,seconds,warning=false){
  toast(text,seconds);
  if(!active())return;
  const line=root().querySelector('footer small');
  line.className='uo-notice '+(warning?'uo-warn':'uo-blue');
  line.setAttribute('role','status');line.textContent=text
 }
 function command(raw){
  if(!active())return false;
  if(review){
   if(raw==='back'||raw==='uo-cancel'){review=false;refresh('uo-redraw');return true}
   if(raw!=='astroRoll')return true;
   review=false;focusKey='uo-stars';return false
  }
  if(raw==='uo-redraw'){
   if(services.divination&&campGold()>=divinationFee()){review=true;refresh('uo-cancel')}
   return true
  }
  if(raw==='astroRoll')return !!services.divination;
  if(raw==='uo-world'||raw==='uo-stars'){tab=raw.slice(3);refresh(raw);return true}
  if(raw.startsWith('uo-filter-')){
   tab=raw.slice(10);chosen='';top=slot=0;refresh(raw);return true
  }
  const list=root().querySelector('.uo-items');
  if(list)top=list.scrollTop;
  if(raw.startsWith('uo-')){
   if(raw===selected()?.dataset.do&&keys&&action()){U2UI.focus(action());return true}
   chosen=raw.split('-')[2];refresh(raw);return true
  }
  return false
 }
 function cycle(delta){
  if(review)return;
  const choices=tabs(),i=choices.indexOf(marked()?.dataset.do);
  const b=by(choices[(i+delta+choices.length)%choices.length]);
  b.click();U2UI.focus(initial())
 }
 function step(delta){
  const a=U2UI.actions(root()),index=a.indexOf(current());
  if(a.length)U2UI.focus(a[(index+delta+a.length)%a.length])
 }
 function move(dx,dy){
  const b=current();
  if(review){if(dx)U2UI.focus(by(dx<0?'uo-cancel':'astroRoll'));else step(dy);return}
  if(b.closest('.uo-items')){
   if(dx<0)U2UI.focus(marked());
   else if(dx>0)U2UI.focus(action()||by('back'));
   else{
    const entries=[...b.parentNode.querySelectorAll('button')];
    const next=entries[entries.indexOf(b)+dy];
    if(next)next.click();else U2UI.focus(dy<0?by('back'):action()||marked())
   }
   return
  }
  if(rail().contains(b)){
   if(dx>0){U2UI.focus(selected()||action()||by('back'));return}
   if(dy){
    const buttons=[...rail().querySelectorAll('button')],next=buttons[buttons.indexOf(b)+dy];
    if(!next){U2UI.focus(dy<0?by('back'):selected()||action()||by('back'));return}
    if(tabs().includes(next.dataset.do))next.click();else U2UI.focus(next);
    return
   }
  }
  if(dx<0&&b.closest('.uo-ops')){U2UI.focus(selected()||marked());return}
  step(dx||dy)
 }
 function page(d){
  const box=root().querySelector('article');
  if(box)box.scrollTop+=d*box.clientHeight*.8
 }
 function key(e){
  if(!active()||e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return false;
  const k=e.code;
  if(k==='Escape'||logicalKey(k)==='KeyG'){if(!e.repeat)by('back').click();return true}
  if(k==='PageUp'||k==='PageDown'){page(k==='PageDown'?1:-1);return true}
  const dx=+(k==='ArrowRight')-+(k==='ArrowLeft'),dy=+(k==='ArrowDown')-+(k==='ArrowUp');
  if(!dx&&!dy&&!['Enter','Space','Tab'].includes(k))return false;
  keys=true;
  if(dx||dy)move(dx,dy);
  else if(k==='Tab')step(e.shiftKey?-1:1);
  else if(!e.repeat)current().click();
  return true
 }
 function pad(just,fire,dx,dy){
  if(!active())return false;
  keys=true;
  if(just(1)||just(9))by('back').click();
  else if(just(0))current().click();
  else if(just(4)||just(5)){
   if(!review&&home)gpCycleTabs(just(4)?-1:1);
   else if(!home)cycle(just(4)?-1:1)
  }
  else if(just(2)||just(3))cycle(just(2)?-1:1);
  else if(just(6)||just(7))page(just(6)?-1:1);
  else if(fire)move(dx,dy);
  return true
 }
 return {handles,before,show,after,command,key,pad,receipt}
})();
