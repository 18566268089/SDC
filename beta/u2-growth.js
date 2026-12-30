'use strict';
// U2-S. A quote is valid for the displayed allocation and wallet only.
// The book never grants, queues, rerolls or consumes a reward.
const U2Growth=(()=>{
 const pane=()=>el('panel'),find=selector=>pane().querySelector(selector);
 const active=()=>modal==='respec'||modal==='bless';
 const esc=v=>U2UI.escape(v),money=n=>Econ.format(n)+' 金';
 const scene='<div class="uo-scene uo-stars" aria-hidden="true"></div>';
 const banner=()=>'<div class="ug-banner ug-'+(abyss?'abyss':bossRush?'rush':'expedition')+'" aria-hidden="true"></div>';
 const heading=(title,sub,tag)=>'<header><h2>'+title+'</h2><small>'+sub+'</small>'+tag+'</header>';
 const detail=html=>'<section><article class="uy-detail" aria-live="polite">'+html+'</article></section>';
 const line=(label,value)=>'<div class="uy-line"><span>'+label+'</span><b>'+value+'</b></div>';
 let quote='';
 function fingerprint(){
  return JSON.stringify([home,career.level,career.paragonLevels,career.ranks,career.paragon,career.cores,
   career.embers,career.resets,resetFee(),p.gold,vaultGold()])
 }
 function resetSheet(changed){
  quote=fingerprint();
  const ordinary=totals(career.ranks),extra=totals(career.paragon),fee=resetFee(),balance=campGold();
  const debit=min(fee,p.gold),short=fee>balance,locked=!home||!(ordinary||extra)||short;
  const branches=J.branches.map((name,i)=>{
   const used=branchTotals(i);
   return '<div class="uy-branch">'+line(esc(name),used+' 点')+
    '<div aria-hidden="true"><i style="width:'+pct(used/totals(J.ranks))+'"></i></div></div>'
  }).join('');
  const pool=(label,free,used)=>'<div class="uy-pool"><span>'+label+'</span><strong>'+free+
   ' <small>→</small> <b>'+(free+used)+'</b></strong><small>返还 '+used+' 点</small></div>';
  const paragon=paragonUnlocked()||extra?pool('巅峰点',paragonPoints(),extra):
   '<div class="uy-pool"><span>巅峰点</span><small>Lv.'+gearTiers.at(-1).levelCap+' 解锁</small></div>';
  const cores=career.cores.map(id=>esc(J.talents[id][0])).join('、');
  const cost='<span class="uo-gold"><span class="uo-icon"><span data-sprite="coin"></span></span>'+money(fee)+'</span>';
  const summary=short?'还差 '+money(fee-balance):'扣款后剩余 '+money(balance-fee);
  const note=changed?'点数或余额已变化，请重新核对。':'重置后需重新分配，角色等级和已学技能保留。';
  return heading('天赋重置','星盘　/　第 '+(career.resets+1)+' 次','Lv. '+career.level)+
   '<main><aside>'+scene+'<div class="uy-branches">'+line('已投天赋',ordinary+' 点')+branches+'</div></aside>'+
   detail('<h3>重置后可用点数</h3><div class="uy-pools">'+pool('天赋点',treePoints(),ordinary)+
    paragon+'</div>'+
    '<p class="uy-cores">'+(cores?'将解除星核　<b>'+cores+'</b>':'当前没有激活的星核')+'</p>'+
    '<div class="uy-fee">'+line('本次费用',cost)+'</div>'+
    line('可用金币',money(balance))+
    '<small>行囊 '+money(p.gold)+'　/　仓库 '+money(vaultGold())+'</small>'+
    (short?'':'<p>先扣行囊 '+money(debit)+(fee>debit?'，再扣仓库 '+money(fee-debit):'')+'</p>')+
    '<div class="uy-after"><b class="'+(short?'uy-short':'')+'">'+summary+'</b>'+
    '<small>下次重置 '+money(fee+Econ.gold(J.reset[1]))+'</small></div>')+'</main>'+
   '<footer><span role="status" class="'+(changed?'uo-warn':'')+'">'+note+'</span>'+
   button('取消','tree')+button(short?'金币不足':'确认重置','refund',true,locked)+'</footer>'
 }
 const emblem=i=>'<span class="uo-icon">'+art(PERKS[i].icon)+'</span>';
 function tiers(i){
  const row=PERKS[i],n=trip.stacks[i],full=n===row.maxTier;
  const tracks=row.track.split(',').filter(k=>Object.hasOwn(buildTracks,k)).map(k=>buildTracks[k][0]).join(' / ');
  const history=Array.from({length:min(row.maxTier,n+1)},(_,j)=>{
   const rank=j+1,at=rank===n,next=rank>n;
   return '<div class="uy-tier'+(at?' uy-current':next?' uy-next':'')+'"><b>'+B.tiers[rank]+
    '</b><span>'+esc(row['t'+rank+'_desc'])+'</span><small>'+(at?'当前':next?'下阶':'')+'</small></div>'
  }).join('');
  return '<div class="uy-title">'+emblem(i)+'<div><small>'+esc(tracks||'当局祝福')+'</small><h3>'+esc(boonLabel(i))+'</h3></div>'+
   (full?'<b class="uo-lit">已满阶</b>':'')+'</div>'+history+
   (full?'<p>已满阶，本次远征不再出现这项祝福。</p>':'')
 }
 function progress(){
  const pending=trip.pending,goal=blessingNeed(trip.triggered+1);
  return '<div class="uy-progress">'+line('击杀进度',boonMeter())+
   '<div class="uo-meter"><i style="width:'+pct(min(1,trip.progress/goal))+'"></i></div>'+
   '<small class="'+(pending?'uo-lit':'')+'">'+(pending?'待选 '+pending+' 次，返回游戏后脱战选择':
    trip.triggered?'下一次祝福　·　第 '+(trip.triggered+1)+' 次':'脱战后选择首次祝福')+'</small></div>'
 }
 function book(){
  const label=U2Study.parentBless()?'返回星盘':growthFromHUD?'返回游戏':growthFromMaster?'返回宗师':'返回暂停';
  const back=button(label,'back'),rescue=trip.flags.rescued?'<b class="uo-lit">送魂披甲 · 已触发</b>':'';
  if(abyss)return abyssBook(back,rescue);
  const list=bonusIds.map((id,j)=>'<button type="button" data-do="uy-perk-'+id+'" aria-pressed="'+(j===0)+'">'+
   emblem(id)+'<span>'+esc(PERKS[id].name)+'</span><b>'+B.tiers[trip.stacks[id]]+'</b></button>').join('');
  const empty=home?'出发后开始累计击杀。':trip.pending?'已有待选祝福。返回游戏，脱战后即可选择。':
   '击杀 '+blessingNeed(trip.triggered+1)+' 名敌人后，脱战即可选择祝福。';
  const footer=bossRush?'仅在本次首领连战中生效。':'直接进入下一夜会保留祝福与进度，回营或阵亡后清空。';
  return heading('当局祝福',bossRush?'首领连战':home?'营地':'连续远征　/　第 '+cycle+' 夜','已获 '+bonusIds.length+' 种')+
   '<main><aside>'+(!home?progress():scene)+'<nav class="uy-list" aria-label="已获祝福">'+list+'</nav></aside>'+
   detail(list?tiers(bonusIds[0]):'<div class="uy-empty">'+banner()+'<h3>尚未获得祝福</h3><p>'+empty+'</p></div>')+
   '</main><footer><span>'+footer+'</span>'+rescue+back+'</footer>'
 }
 // Floor rewards have their own state. Only cumulative, lasting bonuses are recorded.
 function abyssBook(back,rescue){
  const b=abyss.boons,rows={pow:['攻击力',b.power],hp:['最大生命',b.hp],crit:['暴击率',b.crit],cd:['技能冷却',b.cd],leech:['攻击吸血',b.leech]};
  const gains=abyssBoonPool.map(({id,name})=>{
   const [label,value]=rows[id]||[];
   return value?line(esc(name),label+' '+(id==='cd'?'−':'+')+(id==='hp'?value:pct(value))):''
  }).join('');
  return heading('当局祝福','无尽深渊','第 '+abyss.floor+' 层')+'<main><aside>'+banner()+
   '<div><h3>深渊祝福</h3><p>每通过一个偶数层，可在结算时选择一项祝福。</p></div></aside>'+
   detail('<h3>本次爬塔累计加成</h3><div class="uy-gains">'+(gains||'<p>尚未获得持续加成。</p>')+'</div>'+
    '<small>炼金补给即时生效，不计入持续加成。</small>')+'</main>'+
   '<footer><span>离开深渊后清空。</span>'+rescue+back+'</footer>'
 }
 function icons(root){
  root.querySelectorAll('[data-art]').forEach(v=>v.replaceWith(icon(v.dataset.art)))
 }
 function show(changed=false){
  const reset=modal==='respec',root=pane();
  gpClearModalFocus();root.className='panel uo uy '+(reset?'uy-reset':'uy-book');
  root.innerHTML=reset?resetSheet(changed):book();
  root.scrollTop=0;fillArt(root);icons(root);
  U2UI.focus(initial())
 }
 const initial=()=>find('.uy-list [aria-pressed=true]')||find('button:enabled');
 const current=()=>[document.activeElement,gpState.focusEl].find(b=>b?.matches('button:enabled')&&pane().contains(b))||initial();
 function select(b){
  if(b.closest('.uy-list')&&b.getAttribute('aria-pressed')!=='true'){
   const i=Number(b.dataset.do.slice('uy-perk-'.length)),box=find('.uy-detail');
   find('.uy-list [aria-pressed=true]').setAttribute('aria-pressed','false');
   b.setAttribute('aria-pressed','true');box.innerHTML=tiers(i);icons(box);box.scrollTop=0
  }
  U2UI.focus(b)
 }
 function command(raw){
  if(!active())return false;
  if(raw==='back'||raw==='tree')closeGrowthPanel();
  else if(modal==='respec'&&raw==='refund'){
   if(quote!==fingerprint())show(true);
   else if(find('[data-do=refund]:enabled'))respec()
  }else if(modal==='bless'&&/^uy-perk-\d+$/.test(raw)){
   const b=find('[data-do="'+raw+'"]');if(b)select(b)
  }
  return true
 }
 function move(dx,dy,tab=false){
  const buttons=U2UI.actions(pane()),index=buttons.indexOf(current()),count=buttons.length;
  if(tab){select(buttons[(index+dx+count)%count]);return}
  if(modal==='respec'){U2UI.focus(dx>0||dy>0?buttons.at(-1):buttons[0]);return}
  if(dx){U2UI.focus(dx>0?buttons.at(-1):initial());return}
  if(count>1)select(buttons[index===count-1?(dy<0?count-2:0):(index+dy+count-1)%(count-1)])
 }
 function scroll(dir){
  const box=find('.uy-detail');box.scrollTop+=dir*box.clientHeight*.8
 }
 function key(e){
  if(!active()||e.isComposing)return false;
  const k=e.code,dx=+(k==='ArrowRight')-+(k==='ArrowLeft'),dy=+(k==='ArrowDown')-+(k==='ArrowUp');
  if(k==='Escape'){if(!e.repeat)closeGrowthPanel()}
  else if(k==='Tab')move(e.shiftKey?-1:1,0,true);
  else if(k==='PageUp'||k==='PageDown')scroll(k==='PageUp'?-1:1);
  else if(dx||dy)move(dx,dy);
  else if(k==='Enter'||k==='Space'){if(!e.repeat)current().click()}
  else return false;
  return true
 }
 function pad(just,fire,dx,dy){
  if(!active())return false;
  if(just(1)||just(9))closeGrowthPanel();
  else if(just(0))current().click();
  else if(just(6)||just(7))scroll(just(6)?-1:1);
  else if(fire)move(dx,dy);
  return true
 }
 return {show,command,key,pad}
})();
