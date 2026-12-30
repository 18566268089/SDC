'use strict';
// U2-R. The offer belongs to this visit. Persistent requirements and actual
// transfers remain with ensureExpandReq, executeExpandContract and spend.
const U2Expand=(()=>{
 const root=()=>el('panel'),active=()=>modal==='expand'&&home&&!!expandModal;
 const by=id=>root().querySelector('[data-expand="'+id+'"]');
 const esc=v=>U2UI.escape(v),money=v=>Econ.format(v)+' 金';
 const art=k=>'<span class="uo-icon"><span data-sprite="'+esc(k)+'"></span></span>';
 const gold=n=>'<span class="uo-gold">'+art('coin')+money(n)+'</span>';
 const btn=(cmd,label,primary=false,off=false)=>'<button type="button" class="btn'+(primary?' primary':'')+'" data-expand="'+cmd+'"'+(off?' disabled':'')+'>'+label+'</button>';
 const note=(msg,cls='')=>'<small class="'+cls+'">'+msg+'</small>';
 const ops=html=>'<div class="uo-ops">'+html+'</div>';
 const level=kind=>kind==='vault'?vault.level:BH;
 const capacity=(kind,lv)=>kind==='vault'?VW*(vaultRules.rows+vaultRules.addRows*lv):BW*lv;
 const fixedName=s=>esc(catalog[s.key][1]);
 const tier=s=>esc(tiers[s.grade][0]);
 const label=s=>s.fixed?fixedName(s):'任选'+tier(s)+'藏品';
 const place=m=>(m.where==='vault'?'仓库':'背包')+' · 第 '+(1+Math.floor(m.o.gy/PAGE_ROWS))+' 页';
 const sourceName={merchant:'杂货铺',inventory:'背包',vault:'仓库'};
 function open(kind,back){
  if(!home||drag||bagCursor.carry||!Object.hasOwn(sourceName,back))return;
  const cash=goldExpansionCost(kind);
  const req=cash?null:ensureExpandReq(kind);
  if(!cash&&!req)return;
  expandModal={kind,back,lv:level(kind),cashOnly:!!cash,picks:req?req.slots.map(()=>0):[],
   slot:0,scroll:[],review:null,steps:false,notice:''};
  panel('expand')
 }
 function leave(msg=''){
  const {back}=expandModal;
  panel(back);
  if(msg)status(msg)
 }
 // Stable ordering is significant: displayed first, then inventory order.
 // Reserve all named requirements before offering any free-choice slot.
 function available(q,i,chosen){
  const slot=q.slots[i],taken=new Set(chosen.map(m=>m?.o.key));
  return q.pool.filter(({o})=>o.grade===slot.grade&&!taken.has(o.key)&&
   (slot.fixed?o.key===slot.key:!q.reserved.has(o.key)))
 }
 function quote(){
  const v=expandModal,{kind,lv,cashOnly}=v;
  if(lv!==level(kind))return null;
  const req=cashOnly?null:ensureExpandReq(kind);
  const fee=cashOnly?goldExpansionCost(kind):req?.spec.gold;
  if(!fee)return null;
  const slots=req?.slots||[],cash=campGold();
  const reserved=new Set(slots.filter(s=>s.fixed).map(s=>s.key));
  const pool=cashOnly?[]:curioPoolAll().sort((a,b)=>Number(discoveredRelics.includes(b.o.key))-Number(discoveredRelics.includes(a.o.key)));
  const q={slots,fee,cash,reserved,pool,from:capacity(kind,lv),to:capacity(kind,lv+1)};
  const chosen=[];
  for(const [i,s] of slots.entries()){
   const m=available(q,i,chosen).find(m=>m.o.id===v.picks[i]);
   v.picks[i]=m?.o.id||0;chosen.push(m)
  }
  const items=chosen.filter(Boolean),missing=slots.length-items.length;
  const warn=undisplayedLastRelics(items.map(m=>m.o));
  const stamp=JSON.stringify([kind,lv,fee,cash,p.gold,slots,warn,
   chosen.map(m=>m&&[m.o.id,m.o.key,m.o.grade,m.where,m.o.gy,m.o.gx,discoveredRelics.includes(m.o.key)])]);
  return {...q,chosen,missing,warn,stamp,ready:cash>=fee&&!missing}
 }
 function scene(){
  return '<div aria-hidden="true" class="uo-scene ur-'+expandModal.kind+'"></div>'
 }
 function sidebar(q){
  const {kind,lv}=expandModal,vault=kind==='vault',cap=vault?VAULT_MAX_LEVEL:BAG_MAX_ROWS;
  const cols=vault?VW:BW,rows=vault?vaultRules.addRows:1;
  return '<aside>'+scene()+'<div class="ur-cap">'+
   note(vault?'仓库 · Lv.'+lv+' → Lv.'+(lv+1):'背包 · '+BW+' × '+(lv+1))+
   '<strong>'+q.from+' <span>→</span> '+q.to+' 格</strong>'+
   '<div class="ur-new" style="--columns:'+cols+'" aria-hidden="true">'+
    '<i>＋</i>'.repeat(cols*rows)+'</div>'+
   '<b>永久增加 '+(q.to-q.from)+' 格</b>'+note('容量上限 '+capacity(kind,cap)+' 格')+
   '</div></aside>'
 }
 function item(m,warn){
  const {o}=m,displayed=discoveredRelics.includes(o.key);
  return art(o.key)+'<span class="ur-desc"><b style="color:'+itemColor(o)+'">'+esc(itemName(o))+'</b>'+
   note(place(m)+'　#'+o.id)+
   note(warn?'未陈列的最后一件':displayed?'已陈列':'未陈列',warn?'uo-warn':displayed?'ur-ok':'')+'</span>'
 }
 function receipt(q){
  const {fee,cash,slots,warn}=q,{cashOnly}=expandModal;
  const due=Math.min(p.gold,fee),enough=cash>=fee;
  const pieces=cashOnly?'<div class="ur-cash"><h3>核对金币扩容</h3><p>只支付金币，原有物品保留在原格。</p></div>':
   '<h3>核对交付 · '+slots.length+' 件藏品</h3>'+
   '<div class="ur-order">'+q.chosen.map(m=>'<div>'+item(m,warn.includes(m.o.key))+'</div>').join('')+'</div>';
  return sidebar(q)+'<section><article>'+pieces+
   '<div class="ur-bill"><div>'+(enough?'本次实付':'所需金币')+gold(fee)+'</div>'+
   (enough?'<div>背包支付'+gold(due)+'</div><div>仓库支付'+gold(fee-due)+'</div>'+
    '<div>支付后剩余'+gold(cash-fee)+'</div>':'<div class="uo-warn">还差'+gold(fee-cash)+'</div>')+'</div>'+
   (cashOnly?'':note(warn.length?'交付后需重新收集才能陈列。':'确认后将消耗以上藏品。',warn.length?'uo-warn':''))+
   '</article>'+ops(btn('cancel','取消')+btn('commit',cashOnly?'确认扩容':'确认交付并扩容',true,!q.ready))+'</section>'
 }
 function slotRow(s,i,m){
  const key=m?.o.key||s.key;
  return '<button data-expand="slot-'+i+'" aria-pressed="'+(expandModal.slot===i)+'">'+
   (key?art(key):'<span class="ur-any" aria-hidden="true">◇</span>')+
   '<span><b style="color:'+tiers[s.grade][1]+'">'+(m?esc(itemName(m.o)):label(s))+'</b>'+
    note((s.fixed?'指定':'任选')+' · '+(m?'已选 #'+m.o.id:'待选'),m?'ur-ok':'')+'</span></button>'
 }
 function picker(q){
  const {slot:i,picks}=expandModal,{slots,chosen,missing,cash,fee}=q,s=slots[i];
  const options=available(q,i,chosen.filter((m,j)=>j!==i));
  const list=options.map(m=>{
   const selected=m.o.id===picks[i];
   return '<button data-expand="pick-'+i+'-'+m.o.id+'" aria-pressed="'+selected+'">'+
    item(m,undisplayedLastRelics([m.o]).length)+
    (selected?'<span class="ur-mark">已选</span>':options.length===1?'<span class="ur-mark">选用此件</span>':'')+'</button>'
  }).join('');
  const tip=s.fixed?'指定 · '+tier(s)+'　产地 · '+esc(originText(s.key)||'全境通用'):'与其他交付藏品不同名，指定品种已预留。';
  const empty='<div class="ur-empty">暂无符合条件的藏品'+note('只列出背包和仓库中已揭晓、未锁定的实物。')+'</div>';
  const reason=cash<fee?'还差 '+money(fee-cash):missing?'还需 '+missing+' 件':'核对交付';
  return '<aside>'+scene()+'<nav aria-label="本阶所需藏品">'+slots.map((s,i)=>slotRow(s,i,chosen[i])).join('')+'</nav></aside>'+
   '<section><div class="ur-select"><div><h3>'+label(s)+'</h3>'+note(tip)+'</div>'+
   '<div class="ur-options">'+(list||empty)+'</div>'+
   '<div class="ur-cost">'+note('已选 '+(slots.length-missing)+' / '+slots.length+' 件')+gold(fee)+'</div></div>'+
   ops(btn('autofill','一键匹配')+btn('review',reason,true,!q.ready))+'</section>'
 }
 function roadmap(q){
  const {kind,lv}=expandModal,vault=kind==='vault';
  const rows=Object.entries(vault?vaultRelicReqs:bagRelicReqs).map(([key,spec])=>{
   const stage=Number(key),now=lv===stage,done=lv>stage;
   const names=spec.slots.map(s=>(s.fixed?'指定':'任选')+tier(s));
   return '<div class="ur-stage'+(now?' ur-current':'')+'"><span>'+note(now?'本阶':done?'已完成':'待解锁')+
    '<b>'+capacity(kind,stage+1)+' 格</b></span><div>'+names.join(' ＋ ')+'</div>'+gold(Econ.gold(spec.gold))+'</div>'
  }).join('');
  return sidebar(q)+'<section><article><h3>藏品扩容阶梯</h3>'+note('同一阶需交付不同名的藏品，指定品种随进度固定。')+
   '<div class="ur-road">'+rows+'</div></article>'+ops(btn('return','返回选材'))+'</section>'
 }
 function paint(q,focus=''){
  const v=expandModal,{review,steps,kind,back,cashOnly}=v,pane=root();
  const sub=review||steps?'':campNav()+btn('steps','扩容阶梯')+btn('back','返回'+sourceName[back]);
  const summary=v.notice||(review?cashOnly?'确认前不会扣除金币。':'确认后交付，原有容量和其余物品保留。':
   steps?'后续各阶在完成前一阶后开放。':q.warn.length?'含未陈列的最后一件，交付前请核对。':'一键匹配优先使用已陈列的藏品。');
  pane.className='panel uo ur';pane.scrollTop=0;
  pane.innerHTML='<header><h2>'+(kind==='vault'?'仓库':'背包')+'扩容</h2>'+
   note(q.from+' 格 → '+q.to+' 格')+sub+'</header><main>'+
   (steps?roadmap(q):review?receipt(q):picker(q))+'</main>'+
   '<footer>'+note(esc(summary),v.notice||!review&&q.warn.length?'uo-warn':'')+
    '<span>营地可用　'+gold(q.cash)+'</span></footer>';
  fillArt(pane);
  const list=pane.querySelector('.ur-options');
  if(list)list.scrollTop=v.scroll[v.slot]||0;
  const target=review?'cancel':steps?'return':focus||'slot-'+v.slot;
  gpClearModalFocus();
  if(list&&(focus==='autofill'||focus.startsWith('slot-')))list.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'});
  if(review||steps||v.useKeys||gpState.connected)U2UI.focus(by(target)||by('slot-'+v.slot));
  hud()
 }
 function show(){
  if(!active())return;
  const q=quote();
  if(!q){leave('扩容条件已变化，请重新查看。');return}
  if(expandModal.review&&expandModal.review!==q.stamp){
   expandModal.review=null;expandModal.notice='余额或交付内容已变化，请重新核对。'
  }
  if(expandModal.cashOnly)expandModal.review=q.stamp;
  paint(q)
 }
 function command(raw){
  if(!active())return;
  const v=expandModal;
  if(raw==='back'||raw==='cancel'&&v.cashOnly){leave();return}
  const list=root().querySelector('.ur-options');
  if(list)v.scroll[v.slot]=list.scrollTop;
  const q=quote();
  if(!q){leave('扩容阶段已变化，请重新查看。');return}
  if(v.review){
   if(raw==='cancel'){v.review=null;v.notice='';paint(q,'review');return}
   if(raw!=='commit')return;
   const same=q.stamp===v.review;
   v.review=null;
   if(same&&q.ready){
    if(v.cashOnly){
     if(payGoldExpansion(v.kind)){leave((v.kind==='vault'?'仓库':'背包')+'已扩容至 '+q.to+' 格');return}
    }else if(executeExpandContract())return
   }
   v.notice='余额或交付内容已变化，请重新核对。';
   if(v.cashOnly)v.review=q.stamp;
   paint(q);return
  }
  if(v.steps){
   if(raw==='return'){v.steps=false;paint(q,'steps')}
   return
  }
  v.notice='';
  const [cmd,n,id]=raw.split('-'),i=Number(n);
  if(cmd==='steps')v.steps=true;
  else if(cmd==='review'&&q.ready)v.review=q.stamp;
  else if(cmd==='slot'&&q.slots[i])v.slot=i;
  else if(cmd==='autofill'){
   const picked=[];
   for(let j=0;j<q.slots.length;j++)picked.push(available(q,j,picked)[0]);
   v.picks=picked.map(m=>m?.o.id||0);v.scroll=[];
   v.notice=picked.some(m=>m&&undisplayedLastRelics([m.o]).length)?'已匹配，含未陈列的最后一件。':'已匹配 '+picked.filter(Boolean).length+' / '+q.slots.length+' 件，优先使用已陈列藏品。';sound('pack')
  }else if(cmd==='pick'&&i===v.slot){
   v.picks[i]=v.picks[i]===Number(id)?0:Number(id)
  }else return;
  paint(quote(),raw)
 }
 function current(){
  return [document.activeElement,gpState.focusEl].find(n=>root().contains(n)&&n.matches('button:enabled'))||
   by(expandModal.review?'cancel':expandModal.steps?'return':'slot-'+expandModal.slot)
 }
 function back(){command(expandModal.steps?'return':expandModal.review?'cancel':'back')}
 function move(dx,dy){
  const v=expandModal,b=current();
  if(v.review){
   U2UI.focus(dx>0&&by('commit').disabled===false?by('commit'):by('cancel'));return
  }
  if(v.steps){root().querySelector('article').scrollBy(0,dy*60);return}
  if(b.closest('nav')){
   if(dy){
    const j=v.slot+dy;
    if(by('slot-'+j))command('slot-'+j);
    else U2UI.focus(by(dy>0?'autofill':'steps'))
   }else U2UI.focus(dx>0?root().querySelector('.ur-options [aria-pressed=true]')||root().querySelector('.ur-options button')||by('autofill'):by('steps'));
   return
  }
  if(b.closest('.ur-options')){
   const entries=[...root().querySelectorAll('.ur-options button')],i=entries.indexOf(b);
   if(dx<0&&i%2===0){U2UI.focus(by('slot-'+v.slot));return}
   U2UI.focus(entries[i+dx+2*dy]||by(dy<0?'back':by('review').disabled?'autofill':'review'));return
  }
  if(b.closest('.uo-ops')&&dy<0){U2UI.focus(by('slot-'+v.slot));return}
  U2UI.moveFocus(root(),dx,dy)
 }
 function key(e){
  if(!active()||e.isComposing)return false;
  expandModal.useKeys=true;
  const k=e.code,dx=+(k==='ArrowRight'||k==='KeyD')-+(k==='ArrowLeft'||k==='KeyA'),
   dy=+(k==='ArrowDown'||k==='KeyS')-+(k==='ArrowUp'||k==='KeyW');
  if(k==='Escape'||logicalKey(k)==='KeyG'){if(!e.repeat)back()}
  else if(k==='Tab'){
   const buttons=U2UI.actions(root()),i=buttons.indexOf(current());
   U2UI.focus(buttons[(i+(e.shiftKey?-1:1)+buttons.length)%buttons.length])
  }else if(dx||dy)move(dx,dy);
  else if(k==='Enter'||k==='Space'){if(!e.repeat)current().click()}
  else if(k==='PageUp'||k==='PageDown')scroll(k==='PageDown'?1:-1);
  else return false;
  return true
 }
 function scroll(dir){
  const list=root().querySelector('article,.ur-options');
  if(list)list.scrollTop+=dir*list.clientHeight*.85
 }
 function pad(just,fire,dx,dy){
  if(!active())return false;
  expandModal.useKeys=true;
  if(just(1)||just(9))back();
  else if(just(0))current().click();
  else if(just(6)||just(7))scroll(just(6)?-1:1);
  else if(just(4)||just(5)){
   if(!expandModal.review&&!expandModal.steps)gpCycleTabs(just(4)?-1:1)
  }else if(fire)move(dx,dy);
  return true
 }
 return {open,show,command,key,pad}
})();
