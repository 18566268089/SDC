'use strict';
// U2-J · Read the live challenge and the actual deliveries. The game owns
// the pot, roll order, boon application and all transitions.
const U2Challenge=(()=>{
 const pane=()=>el('panel');
 const esc=U2UI.escape;
 const on=()=>modal==='abyssChoice'||modal==='abyssEnd'||modal==='rushWin';
 const cmd=name=>pane().querySelector('[data-do="'+name+'"]');
 const sprite=k=>'<span class="uj-icon"><span data-sprite="'+esc(k)+'"></span></span>';
 const row=(label,value,tone='')=>'<div class="uj-pair"><span>'+label+'</span><b class="'+tone+'">'+value+'</b></div>';
 const act=(key,label,disabled=false)=>'<button type="button" data-do="'+key+'"'+(disabled?' disabled':'')+'>'+label+'</button>';
 const tag=(label,tone='')=>'<span class="'+tone+'">'+label+'</span>';
 function frame(title,context,side,body,other,primary,rush=false){
  pane().classList.add('uj');
  return '<header><h2>'+title+'</h2>'+context+(modal!=='abyssChoice'?U2UI.close():'')+'</header>'+
   '<div class="uj-spread"><section class="uj-side"><div class="uj-art'+(rush?' rush':'')+'"></div>'+side+'</section>'+
   '<section class="uj-main">'+body+'</section></div><footer>'+(other||'<span></span>')+primary+'</footer>'
 }
 function line(o,dest=''){
  const details=dest&&o.kind==='gear'?'<div class="uj-mods"><small>'+esc(gearStat(o))+' · 评分 '+gearScore(o)+'</small>'+modInfo(o)+'</div>':'';
  return '<div class="uj-loot">'+sprite(o.key)+'<div><strong style="color:'+itemColor(o)+'">'+esc(itemName(o))+'</strong>'+
   (o.count>1?' ×'+(o.key==='coin'?Econ.format(o.count):o.count):'')+details+'</div>'+
   (dest?tag(dest,dest==='待领取'||dest==='未入库'?'uj-gold':'uj-good'):'')+'</div>'
 }
 function potSide(pot){
  const money=(k,n)=>row(sprite(k)+catalog[k][1],k==='coin'?Econ.format(n):n,k==='coin'?'uj-gold':'');
  return '<h3>当前奖池'+tag('连胜 '+abyss.cleared+' 层','uj-cyan')+'</h3>'+
   '<div class="uj-scroll">'+money('coin',pot.gold)+money('dust',pot.dust)+
   (pot.erodeCore?money('erodeCore',pot.erodeCore):'')+(pot.nightCore?money('nightCore',pot.nightCore):'')+
   (pot.items.length?pot.items.map(o=>line(o)).join(''):'<p>每 5 层击败深渊首领，可得高阶装备与晶核。</p>')+'</div>'
 }
 function retained(pot){
  const due=abyssRecovery(pot);
  return '金币 '+Econ.format(due.gold)+' · 淬火石 '+due.dust
 }
 // Pixel-cut marks for the six boons, in the same order as the game IDs.
 const marks={
  pow:'M13 1h2v4h-2v2h-2v2H9v2H7v2H5v-2H3V9h2V7h2V5h2V3h4zM1 13h2v2H1z',
  hp:'M6 1h4v5h5v4h-5v5H6v-5H1V6h5z',
  crit:'M7 0h2v5h2v2h5v2h-5v2H9v5H7v-5H5V9H0V7h5V5h2zM1 1h2v2H1zm12 12h2v2h-2z',
  cd:'M4 1h10v2h-2v2h-2v2h3v2h-2v2H9v2H7v2H4v-2h1v-2h1V9H2V7h1V5h1z',
  leech:'M7 1h2v3h2v3h2v2h1v4h-2v2H4v-2H2V9h1V7h2V4h2zM4 10v3h3v-1H6v-2z',
  flask:'M5 1h6v2h-1v3h2v2h2v5h-2v2H4v-2H2V8h2V6h2V3H5zM7 4v3H5v2h6V7H9V4z'
 };
 function boon(b,i){
  return '<button type="button" data-do="abyssPick-'+i+'" aria-pressed="'+(abyss.pickedBoon===i)+'">'+
   '<svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor" fill-rule="evenodd" shape-rendering="crispEdges"><path d="'+marks[b.id]+'"/></svg>'+
   '<strong>'+esc(b.name)+'</strong><span>'+esc(b.desc.replace('本次爬塔',''))+'</span><i>'+(i+1)+'</i></button>'
 }
 function choice(){
  if(!abyss)return '';
  const {floor:fl,pot,boonOffers:offers,pickedBoon:pick}=abyss,next=fl+1,boss=next%5===0;
  const need=offers.length&&pick<0;
  const hint=offers.length?(need?'先选一项深渊赐福':'已选 · '+offers[pick].name):'本层无赐福';
  const main='<h3>前往第 '+next+' 层'+tag(hint,need?'uj-gold':'uj-cyan')+'</h3>'+
   '<div class="uj-vitals">生命 '+Math.ceil(p.hp)+' / '+stat('hp')+'　血瓶 ×'+p.pots+'　贪婪 ×'+abyssRiskMul().toFixed(2)+'</div>'+
   (offers.length?'<div class="uj-offers">'+offers.map(boon).join('')+'</div>':
    '<div class="uj-preview">'+row('下一层通关倍率','×'+(abyssRiskMul()+.15).toFixed(2),'uj-gold')+
     row('下一次赐福','第 '+next+' 层通关')+row('下一位深渊首领','第 '+(Math.ceil(next/5)*5)+' 层')+'</div>')+
   '<div class="uj-risk"><b>阵亡或中途退出</b>　仅保留奖池金币与淬火石各 30%，原装保留。'+
   '<small>按当前奖池可保住　'+retained(pot)+'</small></div>';
  return frame('第 '+fl+' 层通关',tag('无尽深渊　/　'+(boss?'下一层有首领':'用时 '+duration(abyss.elapsed)),boss?'uj-gold':''),
   potSide(pot),main,act('abyssCashout','带走全部奖池'),act('abyssNext',need?'选择赐福后下潜':'继续下潜 · 第 '+next+' 层',need))
 }
 function rewards(r,note){
  const pending=r.lines.filter(l=>l.dest==='待领取').length;
  return '<h3>奖励去向'+tag(pending?pending+' 组待领取':r.lines.length+' 组','uj-gold')+'</h3>'+
   '<div class="uj-scroll">'+(r.lines.length?r.lines.map(x=>line(x.item,x.dest)).join(''):'<p>没有可带回的奖池奖励。</p>')+'</div>'+
   (note?'<div class="uj-risk">'+note+'</div>':'')+
   (pending?'<div class="uj-help">腾出空间后，重新打开行囊或仓库即可自动补领。</div>':'')+
   (saveError?'<div class="uj-risk"><b>保存失败</b>　请在营地重试保存。</div>':'')
 }
 function end(r){
  const title=r.cashout?'深渊凯旋':r.fallen?'深渊阵亡':'退出深渊';
  const lost=['金币 '+Econ.format(r.lostGold),'淬火石 '+r.lostDust,r.lostCores&&'晶核 '+r.lostCores,r.lostItems&&'物品 '+r.lostItems+' 组'].filter(Boolean);
  const note=r.cashout?'':'<b>原装备与行囊完好</b>　奖池金币与淬火石各保留 30%。<small>未带回　'+lost.join(' · ')+'</small>';
  const side='<h3>本次连胜</h3><div class="uj-score">'+r.cleared+' 层</div><div class="uj-scroll">'+
   row('挑战用时',duration(r.elapsed))+row('历史最高','第 '+(chronicle.abyssBest||0)+' 层','uj-cyan')+
   row('奖池结算',r.cashout?(r.pending.length?'含待领奖励':'满额兑现'):'部分保留',r.cashout&&!r.pending.length?'uj-good':'uj-gold')+'</div>';
  const span=r.startFloor===r.topFloor?'第 '+r.topFloor+' 层':'第 '+r.startFloor+' 层 至 第 '+r.topFloor+' 层';
  return frame(title,tag('无尽深渊　/　'+span),side,rewards(r,note),
   act('abyssMenu','再次挑战深渊'),act('back','返回营地'))
 }
 function rush(r){
  const side='<h3>本次用时'+(r.record?tag('新纪录','uj-good'):'')+'</h3><div class="uj-score">'+duration(r.elapsed)+'</div>'+
   '<div class="uj-scroll">'+row('历史最快',duration(chronicle.bestRushTime),'uj-cyan')+
   row('击败首领','4 / 4')+row('累计通关',chronicle.rushClears+' 次')+'</div>';
  return frame('擂台制霸',tag('首领连战　/　'+worldTiers[r.wt].name+' · '+modes[r.mode].name),side,rewards(r),'',act('back','返回营地'),true)
 }
 function quit(){
  return '<button type="button" class="gRibbon danger" data-do="'+(abyss?'quitabyss':'quitrush')+'">'+
   (abyss?'退出深渊<small>金币和淬火石各留 30%　'+retained(abyss.pot):'退出擂台<small>阵亡或退出无损 · 无通关奖励')+'</small></button>'
 }
 function pause(){
  const box=pane(),run=abyss||bossRush;
  box.classList.add('uj-pause');
  box.querySelector('.gRibbon.primary').textContent='继续挑战';
  box.querySelector('h2').textContent=abyss?'无尽深渊':'首领连战';
  box.querySelector('.pauseWhisper').textContent=(abyss?'第 '+run.floor+' 层　·　连胜 '+run.cleared+' 层':'已击败 '+run.stage+' / 4')+'　·　用时 '+duration(run.elapsed)
 }
 function progress(){
  const root=el('ujProgress');
  if(!abyss&&!bossRush){if(!root.hidden)root.hidden=true;return}
  if(root.hidden)root.hidden=false;
  const br=bossRush,fl=abyss?.floor;
  const title=br?'首领连战　'+duration(br.elapsed):'深渊　第 '+fl+' 层';
  const detail=br?(br.nextDelay>0?'击败 '+br.stage+' / 4 · 下一位即将现身':worldTiers[br.wt].short+' · 第 '+(br.stage+1)+' / 4 位'):
   '余敌 '+enemies.filter(e=>e.alive).length+' · ×'+abyssRiskMul().toFixed(2)+(abyss.mutator?' · '+abyss.mutator.name:'');
  const text=title+'\n'+detail;
  if(root.textContent!==text)root.textContent=text;
 }
 function after(){
  fillArt(pane());
  for(const box of pane().querySelectorAll('.uj-scroll')){
   const head=box.parentElement.querySelector('h3');
   const update=()=>head.classList.toggle('uj-more',box.scrollTop+box.clientHeight+1<box.scrollHeight);
   box.addEventListener('scroll',update,{passive:true});
   update()
  }
  U2UI.focus(modal==='abyssChoice'?cmd('abyssPick-'+Math.max(0,abyss.pickedBoon))||cmd('abyssNext'):pane().querySelector('footer [data-do=back]'))
 }
 function current(){
  return pane().contains(document.activeElement)&&document.activeElement.matches('button')?document.activeElement:gpEnsureFocus()
 }
 function move(dx,dy){
  if(modal!=='abyssChoice')return U2UI.moveFocus(pane(),dx,dy);
  const from=current()?.dataset.do||'',pick=from.startsWith('abyssPick-'),next=cmd('abyssNext'),cash=cmd('abyssCashout');
  if(dx<0)return U2UI.focus(cash);
  if(dx>0)return U2UI.focus(next.disabled?cmd('abyssPick-0'):next);
  if(pick){
   const i=Number(from.split('-')[1])+dy;
   U2UI.focus(cmd('abyssPick-'+i)||(dy>0&&!next.disabled?next:cash))
  }else U2UI.focus(cmd('abyssPick-'+(dy<0?2:0))||(from==='abyssNext'?cash:next))
 }
 function scroll(dir){
  for(const box of pane().querySelectorAll('.uj-scroll'))box.scrollTop+=dir*box.clientHeight*.8
 }
 function back(){if(modal!=='abyssChoice')cmd('back').click()}
 function key(e){
  if(!on()||e.altKey||e.metaKey||e.ctrlKey)return false;
  const k=e.code;
  if(k==='Escape'||k==='KeyG'){if(!e.repeat)back();return true}
  if(k==='Tab'){
   const all=U2UI.actions(pane()),i=all.indexOf(document.activeElement);
   U2UI.focus(all[(i+(e.shiftKey?-1:1)+all.length)%all.length]);return true
  }
  if(k==='PageUp'||k==='PageDown'){scroll(k==='PageUp'?-1:1);return true}
  const dx=Number(k==='ArrowRight'||k==='KeyD')-Number(k==='ArrowLeft'||k==='KeyA');
  const dy=Number(k==='ArrowDown'||k==='KeyS')-Number(k==='ArrowUp'||k==='KeyW');
  if(dx||dy){move(dx,dy);return true}
  if(k==='Space'||k==='Enter'){if(!e.repeat)current()?.click();return true}
  if(modal==='abyssChoice'&&/^(Digit|Numpad)[123]$/.test(k)){
   if(!e.repeat)cmd('abyssPick-'+(Number(k.at(-1))-1))?.click();
   return true
  }
  return false
 }
 function pad(just,fire,dx,dy){
  if(!on())return false;
  if(just(1)||just(9))back();
  else if(just(6)||just(7))scroll(just(6)?-1:1);
  else if(just(0))current()?.click();
  else if(fire)move(dx,dy);
  return true
 }
 return {choice,end,rush,after,quit,pause,progress,key,pad}
})();
