'use strict';
// U2-Q. Only navigation and review state live here. Fees, selection of
// consumables, payment and physical items remain with cargo and the vault.
const U2Strongbox=(()=>{
 const pane=()=>el('panel'),by=cmd=>pane().querySelector('[data-do="'+cmd+'"]');
 const active=()=>modal==='insure'&&pane().classList.contains('uq');
 const mail=()=>services.salvageMail||[],esc=v=>U2UI.escape(v);
 const fmt=n=>Econ.format(n)+' 金',sprite=k=>'<span class="uo-icon"><span data-sprite="'+esc(k)+'"></span></span>';
 const gold=n=>'<span class="uo-gold">'+sprite('coin')+fmt(n)+'</span>';
 const small=(text,tone='')=>'<small class="'+tone+'">'+text+'</small>';
 const quote=()=>Econ.feeRow(exCfg('cargo').upgrade);
 const receipt=()=>mail().find(o=>o.id===itemId);
 const size=()=>exCargoSafeWidth()*safeRows();
 const homeLabels={vault:'返回仓库',inventory:'返回背包',exOrders:'返回委托'};
 let tab='expand',origin='',itemId=0,top=0,review=null,note='',focus='',usingKeys=false;
 function enter(entry){
  if(entry==='resume'&&exEnabled()){focus='exCargo-go';return}
  if(modal==='insure')return;
  origin=exEnabled()&&Object.hasOwn(homeLabels,entry)?entry:'';
  review=null;tab=exEnabled()?'expand':'worn';itemId=0;top=0;note='';focus='';usingKeys=false
 }
 function row(label,value){return '<div class="uq-line"><span>'+label+'</span>'+value+'</div>'}
 const hint=t=>'<p class="uq-sub">'+t+'</p>';
 const heading=(title,body='')=>'<h3>'+title+'</h3>'+body;
 const page=(content,ops='')=>'<section><article>'+content+'</article>'+
  (ops?'<div class="uo-ops">'+ops+'</div>':'')+'</section>';
 const lead=(art,title,caption)=>'<div class="uo-lead">'+art+'<div>'+heading(title)+small(caption)+'</div></div>';
 const location=o=>p.bag.includes(o)?'背包':'仓库';
 const position=o=>location(o)+' · 第 '+(1+Math.floor(o.gy/PAGE_ROWS))+' 页';
 const lineItem=(o,suffix)=>'<div class="uq-piece">'+sprite(o.key)+'<div><b style="color:'+itemColor(o)+'">'+
  esc(itemName(o))+'</b>'+small(position(o)+'　#'+o.id)+'</div><span>'+suffix+'</span></div>';
 const btn=(name,id,disabled=false)=>button(name,id,true,disabled);
 function delivery(){
  const plan=exCargoUpgradePlan(),cfg=quote(),profile=exProfile.cargo;
  const liner=[...p.bag,...vault.items,...exProfile.pending].find(o=>o.id===profile.linerId&&o.key==='exLiner');
  const status=plan.liner?'已带回':liner?.locked?'内胆已锁定':liner?'内胆待取回':profile.liner?'已接取':'未接取';
  const parts=[];
  let need=cfg.count;
  for(const o of plan.metal){
   const n=Math.min(need,o.count);parts.push({o,n});need-=n;
   if(!need)break
  }
  return {...plan,cfg,parts,status,active:!!profile.liner,found:liner}
 }
 // Re-quote by instance, not just by price. Locking a keepsake during review
 // must never let a different copy silently take its place.
 function order(action,d){
  const cash=campGold(),item=receipt();
  const fee=action==='four'?safeUpgradeCost():action==='upgrade'?d.cfg.gold:item&&salvageFee(item);
  // Test a single non-stackable mail item on cloned layouts, including the
  // existing automatic repack when the empty cells are not contiguous.
  const fitsMail=(items,w,h)=>item.kind==='gear'&&item.count===1&&
   exCargoInsert({...item},items.map(o=>({...o})),w,h);
  const dest=action!=='redeem'||!item?'':fitsMail(p.bag,BW,BH)?'背包':fitsMail(vault.items,VW,vaultRows())?'仓库':'';
  const valid=action==='four'?safe.level===0:action==='upgrade'?safe.level===1&&d.ready:
   !!item&&!Econ.mercy(item)&&!!dest;
  const objects=action==='upgrade'?[{o:d.liner,n:1},...d.parts,...d.relics.map(o=>({o,n:1}))]:[];
  const stamp=JSON.stringify([action,safe.level,cash,fee,dest,item?.id,mail().indexOf(item),
   objects.map(({o,n})=>o&&[o.id,o.key,o.grade,position(o),n])]);
  return {action,fee,cash,dest,valid:valid&&cash>=fee,objects,stamp}
 }
 function capacity(){
  const w=exCargoSafeWidth(),h=safeRows(),next=exCargoSafeWidthFor(Math.min(2,safe.level+1));
  const used=safe.items.reduce((n,o)=>n+o.w*o.h,0);
  const cells=Array.from({length:next*2},(_,i)=>{
   const x=i%next,y=Math.floor(i/next),added=x>=w||y>=h;
   return '<i style="grid-area:'+(1+y)+' / '+(1+x)+'"'+(added?' class="uq-plus"':'')+'>'+(added?'＋':'')+'</i>'
  }).join('');
  const goods=safe.items.map(o=>'<span style="grid-area:'+(1+o.gy)+' / '+(1+o.gx)+' / span '+o.h+' / span '+o.w+'">'+
   (o.known?sprite(o.key):'？')+'</span>').join('');
  const plan='<div aria-hidden="true" class="uq-grid" style="--cols:'+next+'">'+cells+goods+'</div>';
  return lead(plan,safe.level===2?'保险匣已满级':'扩容至 '+next+' × 2 格',
   '当前 '+w+' × '+h+'　已用 '+used+' / '+size()+' 格'+(safe.level<2?'　金色为新增格':''))
 }
 function shortage(fee){return fee>campGold()?'还差 '+fmt(fee-campGold()):'支付后余 '+fmt(campGold()-fee)}
 function summary(d){
  const {cfg,liner,status}=d,have=d.relics.length;
  const req=(have,need)=>'<strong class="'+(have>=need?'uq-good':'uo-warn')+'">'+have+' / '+need+'</strong>';
  return '<div class="uq-sum">'+row('押运内胆',small(status,liner?'uq-good':'uo-warn'))+
   row(tiers[cfg.grade][0]+'及以上 · '+catalog[cfg.material][1],req(d.count,cfg.count))+
   row(tiers[cfg.relicGrade][0]+'及以上 · 藏品',req(have,cfg.relicCount))+
   row('交付费用',gold(cfg.gold))+'</div>'
 }
 function action(d){
  if(!safe.level)return btn(safeUpgradeCost()?'核对四格扩容':'核对免费扩容','uq-four',safeUpgradeCost()>campGold());
  if(safe.level===2)return '';
  if(d.liner||d.found||tab==='materials')return btn('核对交付并扩容','uq-upgrade',!d.ready);
  return d.active?btn('前往出征圣坛','exCargo-go'):btn('接取押运挑战','exCargo-liner')
 }
 function expand(d){
  const icon=capacity(),fee=safeUpgradeCost();
  if(!safe.level)return page(icon+'<div class="uq-block">'+heading('四格扩容')+
   '<p>保留匣内物品，增加一行。扩容后可接取六格押运挑战。</p>'+
   row('本次费用',fee?gold(fee):'<b class="uq-good">免费 · 珍藏里程碑</b>')+
   small(fee?shortage(fee):'已获得免费扩容资格，确认后不扣金币。',fee>campGold()?'uo-warn':'')+'</div>',action(d));
  if(safe.level===2)return page(icon+'<div class="uq-block">'+heading('守夜保护')+
   '<p>匣内物品在阵亡后保留。打开背包即可存取，在仓库中也可以展开保险匣。</p>'+
   small('保险匣与背包互转，无法直接与仓库互转。')+'</div>',btn('打开背包','uq-bag'));
  const tip=d.found&&!d.liner?linerHint(d):d.liner?
   d.ready?'材料齐备，核对清单后再交付。':'在「交付材料」查看缺项和将消耗的藏品。':
   '困难或地狱难度，亲自把 3 × 2 的内胆带回营地。';
  return page(icon+summary(d)+hint(tip),action(d))
 }
 function linerHint(d){
  if(!d.found)return '尚未带回内胆';
  if(exProfile.pending.includes(d.found))return '内胆待入仓，请先到仓库领取。';
  return d.found.locked?'内胆已锁定，请在'+location(d.found)+'解锁后交付。':'内胆暂不可交付。'
 }
 function escort(d){
  const done=safe.level===2;
  const intro=done?'已完成六格扩容':!safe.level?'先扩至四格':d.status;
  const steps=[['选择难度','接取后，在出征圣坛选择困难或地狱。'],
   ['搜索高资区','内胆占 3 × 2 格，不能寄送或存入保险匣。'],
   ['带回营地','带着内胆成功撤离。押运失败可重试，交付时才扣款。']];
  const info=d.liner?'内胆在'+position(d.liner):d.found?linerHint(d):done?'押运已结束':'接取不消耗金币或材料';
  return page(lead(sprite('exLiner'),'内胆押运 · '+intro,info)+
   '<div class="uq-steps">'+steps.map(([title,desc],i)=>'<div><b>'+(i+1)+'</b><span>'+title+small(desc)+'</span></div>').join('')+'</div>',
   done?'':!safe.level?btn('查看四格扩容','uq-expand'):d.found?btn('查看交付材料','uq-materials'):action(d))
 }
 function materials(d){
  if(safe.level===2)return page(heading('六格扩容已完成')+hint('已交付内胆、材料和藏品，无需再次交付。')+capacity(),btn('查看保险匣','uq-expand'));
  const list=d.relics.map(o=>lineItem(o,'× 1')).join('');
  const tip=d.found&&!d.liner?linerHint(d):d.cfg.gold>campGold()?shortage(d.cfg.gold):'仅从背包与仓库扣除已揭晓、未锁定的交付物。';
  return page(heading('六格交付清单')+summary(d)+small(tip,'uo-warn')+
   '<div class="uq-pieces"><b>将消耗的藏品</b>'+(list||small('暂无符合条件的未锁定藏品。'))+'</div>',
   !safe.level?btn('查看四格扩容','uq-expand'):!d.liner&&!d.found?btn('查看押运挑战','uq-escort'):action(d))
 }
 function letter(){
  if(!mail().length)return page(heading('没有待取回的旧件')+hint('旧版打捞邮件单独保管。新远征的待赎装备请向牧师查询。'));
  const selected=receipt()||mail()[0];
  itemId=selected.id;
  const list=mail().map(o=>'<button type="button" data-do="uq-mail-'+o.id+'" aria-pressed="'+(itemId===o.id)+'"><b style="color:'+itemColor(o)+'">'+
   esc(itemName(o))+'</b>'+small('原费 '+fmt(salvageFee(o)))+'</button>').join('');
  const fee=salvageFee(selected);
  return '<div class="uo-work"><div class="uo-items" aria-label="旧版打捞邮件">'+list+'</div>'+
   page(lead(sprite(selected.key),esc(itemName(selected)),'旧版打捞件　#'+selected.id)+
   '<p>'+esc(gearStat(selected))+'　评分 '+gearScore(selected)+'</p>'+row('原取回费',gold(fee))+
   small(shortage(fee),fee>campGold()?'uo-warn':'')+hint('优先放入背包，其次放入仓库。未取回时继续保管。'),
   btn('核对取回','uq-redeem',campGold()<fee||Econ.mercy(selected)))+'</div>'
 }
 function confirmation(){
  const {action,cash,fee,dest,objects,valid,cmd}=review;
  const gear=action==='redeem',six=action==='upgrade',item=receipt();
  const name=gear?'核对旧件取回':six?'核对六格交付':'核对四格扩容';
  const prompt=gear?'取回旧件':six?'确认交付并扩容':'确认扩至四格';
  const detail=gear?lead(sprite(item.key),esc(itemName(item)),'旧版打捞件　#'+item.id)+
   (dest?hint('取回后放入'+dest+'。'):small('背包与仓库空间不足，旧件仍会保留。','uo-warn')):
   six?small('以下实物将被消耗。若要保留，请取消后先锁定。','uo-warn')+
    '<div class="uq-check">'+objects.map(({o,n})=>lineItem(o,'× '+n)).join('')+'</div>':
    capacity()+hint('增加两格，保留匣内原有物品。');
  return page(heading(name)+detail+row(gear?'原取回费':'本次费用',fee?gold(fee):'<b class="uq-good">免费</b>')+
   row('支付后余额',gold(cash-fee)),button('取消','uq-cancel')+btn(prompt,cmd,!valid))
 }
 // Classic expeditions insure the actual worn instance. Never consult the
 // modern cargo profile or simulate a repack here: giveCampItem places the
 // returned gear in an empty rectangle before payment frees any gold cells.
 let shown='';
 const oldItems=()=>tab==='worn'?p.gear.filter(Boolean):mail();
 function oldQuote(o){
  const redeem=tab==='rescue',covered=!redeem&&!!services.insuredIds?.includes(o.id);
  const fee=redeem?salvageFee(o):insureFee(o),cash=campGold();
  const dest=!redeem?'':locate(p.bag,o,BW,BH)?'背包':locate(vault.items,o,VW,vaultRows())?'仓库':'';
  const cmd=redeem?'insRedeem-'+mail().indexOf(o):'insBuy-'+o.id;
  const blocked=covered?'已投保':Econ.mercy(o)?'救济装备不可办理':cash<fee?shortage(fee):
   redeem&&!home?'请先回营':redeem&&!dest?'背包与仓库均无空位':'';
  return {redeem,fee,covered,dest,cmd,blocked,stamp:JSON.stringify([cmd,o.id,fee,cash,dest,blocked])}
 }
 function oldPage(){
  const rows=oldItems(),o=rows.find(r=>r.id===itemId)||rows[0];
  shown='';
  if(!o)return page(heading(tab==='worn'?'当前没有穿戴装备':'打捞箱为空')+
   hint(tab==='worn'?'穿戴装备后可逐件投保。':'常规远征阵亡时，仍穿戴的投保装备会送到这里。'));
  itemId=o.id;
  const q=oldQuote(o),tag=q.redeem?'待取回':q.covered?'已投保':'未投保';
  shown=q.stamp;
  const list=rows.map(g=>{
   const status=q.redeem?'取回 '+fmt(salvageFee(g)):services.insuredIds?.includes(g.id)?'已投保':'投保 '+fmt(insureFee(g));
   return '<button type="button" data-do="uq-old-'+g.id+'" aria-pressed="'+(g===o)+'">'+
    sprite(g.key)+'<span><b style="color:'+itemColor(g)+'">'+esc(itemName(g))+'</b>'+small(status)+'</span></button>'
  }).join('');
  const detail=lead(sprite(o.key),esc(itemName(o)),tag+'　#'+o.id)+
   '<p>'+esc(gearStat(o))+'　评分 '+gearScore(o)+'</p>'+
   '<div class="uq-block">'+(q.covered?'<b class="uq-good">已投保 · 无需重复付费</b>':
    row(q.redeem?'取回费':'保费',gold(q.fee))+small(q.blocked||shortage(q.fee),q.blocked?'uo-warn':''))+
   hint(q.redeem?(q.dest?'取回后放入'+q.dest+'。':'请先为这件装备腾出空间。'):
    '常规远征阵亡时，仍穿戴的投保装备会送入打捞箱。')+'</div>';
  return '<div class="uo-work"><div class="uo-items" aria-label="'+(q.redeem?'打捞箱':'当前穿戴')+'">'+list+'</div>'+
   page(detail,btn(q.redeem?'取回装备':q.covered?'已投保':'为此件投保',q.cmd,!!q.blocked))+'</div>'
 }
 function oldCommand(raw){
  if(raw==='back'){leavePanel();return true}
  if(raw==='vault'){panel('vault');return true}
  if(raw.startsWith('uq-tab-')){itemId=top=0;choose(raw.slice(7));return true}
  if(raw.startsWith('uq-old-')){
   itemId=Number(raw.slice(7));note='';paint(raw);return true
  }
  const o=oldItems().find(g=>g.id===itemId),q=o&&oldQuote(o);
  if(!q||raw!==q.cmd||shown!==q.stamp||q.blocked){
   note='装备、费用或存放位置有变化，请重新核对。';paint();return true
  }
  if(q.redeem){
   const i=mail().indexOf(o);
   itemId=mail()[i+1]?.id||mail()[i-1]?.id||0;
   note='已取回至'+q.dest+' · '+itemName(o);
   redeemSalvage(i)
  }else{
   note='已投保 · '+itemName(o);
   insureGear(o.id)
  }
  return true
 }
 function paint(target=''){
  const old=!exEnabled(),d=old?null:delivery(),letters=mail().length;
  const tabs=old?{worn:'当前穿戴',rescue:'尸骸打捞箱'}:{expand:safe.level===2?'守夜保险匣':!safe.level?'四格扩容':'六格扩容',escort:'押运挑战',materials:'交付材料',mail:'旧版打捞邮件'};
  const sub=old?{worn:p.gear.filter(Boolean).length+' 件',rescue:letters+' 件'}:{expand:safe.level===2?'满级':'',escort:safe.level===2?'完成':safe.level===1&&!d.found?d.status:'',
   materials:safe.level===1&&d.ready?'齐备':'',mail:letters?letters+' 件':''};
  const rail=Object.entries(tabs).map(([k,label])=>'<button type="button" data-do="uq-tab-'+k+'" aria-pressed="'+(k===tab)+'"'+(review?' disabled':'')+'>'+
   label+small(sub[k],'uo-blue')+'</button>').join('');
  const back=homeLabels[origin]||(U2Camp.returnService()?'返回目录':'返回营地');
  const body=old?oldPage():review?confirmation():({expand,escort,materials,mail:letter})[tab](d);
  const title=old?'巴顿 · 装备投保':'巴顿 · 守夜保险匣';
  const status=old?(tab==='worn'?'按估值的 15% 投保，最低 '+fmt(Econ.gold(12))+'。':
   '取回费通常为估值的 20%，最低 '+fmt(Econ.gold(16))+'。'):
   review?'确认前不会扣除物品或金币。':tab==='mail'?'旧件与牧师保管的装备分开取回。':'背包和仓库可存取，匣内物品阵亡保留。';
  const panel=pane();
  panel.className='panel uo uq'+(old?' uq-old':'');panel.scrollTop=0;
  panel.innerHTML='<header><h2>'+title+'</h2>'+small(old?'常规远征':'当前 '+size()+' 格')+
   (review?'':campNav()+button(back,'back'))+'</header><main><aside><div class="uo-scene uq-art" aria-hidden="true"></div>'+
   '<nav aria-label="'+title+'">'+rail+
   (old?'<button data-do="vault">返回仓库　›</button>':!review&&origin!=='vault'&&npcRebuilt('vault')?'<button data-do="exCargo-vault">打开仓库　›</button>':'')+'</nav></aside>'+body+'</main>'+
   '<footer><small class="'+(note?'uo-blue':'')+'" role="status">'+esc(note||status)+'</small>'+
   '<span>营地可用　'+gold(campGold())+'</span></footer>';
  fillArt(panel);
  const list=panel.querySelector('.uo-items');
  if(list){list.scrollTop=top;marked()?.scrollIntoView({block:'nearest'})}
  if(review||usingKeys||gpState.connected)U2UI.focus(by(review?'uq-cancel':target)||initial());
  hud()
 }
 const rail=()=>by('uq-tab-'+tab);
 const marked=()=>pane().querySelector('.uo-items [aria-pressed=true]');
 const initial=()=>by('uq-cancel')||marked()||rail();
 const primary=()=>pane().querySelector('.uo-ops .primary:enabled');
 function current(){
  return [document.activeElement,gpState.focusEl].find(b=>pane().contains(b)&&b.matches('button:enabled'))||initial()
 }
 function show(){paint(focus);focus=''}
 function choose(k){
  if(by('uq-tab-'+k)){tab=k;note='';paint('uq-tab-'+tab)}
 }
 function cancel(){
  const target='uq-'+review.action;
  review=null;paint(target)
 }
 function confirm(raw){
  const {action,stamp,valid}=review;
  if(raw==='uq-cancel'||raw==='back'){cancel();return}
  if(!valid||raw!==review.cmd)return;
  review=null;
  const q=order(action,delivery());
  if(!q.valid||stamp!==q.stamp){
   note='交付内容或余额已变化，请重新核对。';paint();return
  }
  if(action==='redeem'){
   const o=receipt(),index=mail().indexOf(o);
   itemId=mail()[index+1]?.id||mail()[index-1]?.id||0;
   note='旧件已取回至'+q.dest+'。';
   redeemSalvage(index);
   if(mail().includes(o)){itemId=o.id;note='未取回，旧件仍保留。';paint()}
   return
  }
  const was=safe.level;
  tab='expand';note=was?'交付成功，已扩至六格。':'已扩至四格，可接取押运挑战。';
  exCargoCommand(raw);
  if(safe.level===was){note='扩容未完成，请重新核对。';paint()}
 }
 function command(raw){
  if(!active())return false;
  usingKeys=gpState.connected||!!document.activeElement?.matches(':focus-visible');
  const list=pane().querySelector('.uo-items');
  if(list)top=list.scrollTop;
  if(pane().classList.contains('uq-old'))return oldCommand(raw);
  if(review){confirm(raw);return true}
  if(raw==='back'){
   if(origin)panel(origin);else leavePanel()
  }else if(raw==='uq-bag')panel('inventory');
  else if(raw.startsWith('uq-tab-'))choose(raw.slice(7));
  else if(raw.startsWith('uq-mail-')){
   itemId=Number(raw.slice(8));note='';paint(raw)
  }else if(['uq-four','uq-upgrade','uq-redeem'].includes(raw)){
   const q=order(raw.slice(3),delivery());
   if(!q.valid&&q.action!=='redeem'){note='条件已变化，请重新核对。';paint();return true}
   q.cmd=q.action==='redeem'?'insRedeem-'+mail().indexOf(receipt()):q.action==='upgrade'?'exCargo-upgrade':'exCargo-four';
   review=q;note='';paint()
  }else if(raw==='exCargo-liner'&&safe.level===1&&!exProfile.cargo.liner){
   note='已接取押运，前往圣坛选择困难或地狱。';focus='exCargo-go';exCargoCommand(raw)
  }else if(raw==='exCargo-go'||raw==='exCargo-vault')exCargoCommand(raw);
  else if(raw.startsWith('uq-'))choose(raw.slice(3));
  return true
 }
 function step(delta){
  const list=U2UI.actions(pane()),i=list.indexOf(current());
  U2UI.focus(list[(i+delta+list.length)%list.length])
 }
 function cycle(dir){
  const nodes=[...pane().querySelectorAll('[data-do^="uq-tab-"]')];
  nodes[(nodes.indexOf(rail())+dir+nodes.length)%nodes.length].click()
 }
 function move(dx,dy){
  const b=current();
  if(review){U2UI.focus(dx>0?primary()||initial():initial());return}
  if(b.closest('aside,.uo-items')){
   if(dy){
    const next=dy<0?b.previousElementSibling:b.nextElementSibling;
    if(!next)U2UI.focus(dy<0?by('back'):primary()||rail());
    else if(next.dataset.do==='exCargo-vault'||next.dataset.do==='vault')U2UI.focus(next);
    else next.click()
   }else if(dx>0)U2UI.focus((b.closest('aside')&&marked())||primary()||by('back'));
   else if(dx<0)U2UI.focus(rail());
   return
  }
  if(dx<0||dy)U2UI.focus(marked()||rail());else step(dx)
 }
 function pageBy(dir){
  const target=pane().querySelector('article');
  target.scrollTop+=dir*target.clientHeight*.8
 }
 function key(e){
  if(!active()||e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return false;
  const k=e.code;usingKeys=true;
  const dx=+(k==='ArrowRight')-+(k==='ArrowLeft'),dy=+(k==='ArrowDown')-+(k==='ArrowUp');
  if(k==='Escape'||logicalKey(k)==='KeyG'){if(!e.repeat)command('back')}
  else if(k==='Tab')step(e.shiftKey?-1:1);
  else if(k==='PageDown'||k==='PageUp')pageBy(k==='PageDown'?1:-1);
  else if(dx||dy)move(dx,dy);
  else if(k==='Enter'||k==='Space'){if(!e.repeat)current().click()}
  else return false;
  return true
 }
 function pad(just,fire,dx,dy){
  if(!active())return false;
  usingKeys=true;
  if(just(1)||just(9))command('back');
  else if(just(0))current().click();
  else if(just(4)||just(5)){if(!review)gpCycleTabs(just(4)?-1:1)}
  else if(just(2)||just(3)){if(!review)cycle(just(2)?-1:1)}
  else if(just(6)||just(7))pageBy(just(6)?-1:1);
  else if(fire)move(dx,dy);
  return true
 }
 return {enter,show,command,key,pad,active,source:()=>origin}
})();
