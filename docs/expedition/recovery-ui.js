'use strict';
// Transient, never serialized. Only the transaction layer can move an item.
let exPriestView=null;
const EX_PRIEST_PAGE=12;
function exPriestEnabled(){
 return M5_ENABLED&&home&&Econ.active&&Array.isArray(exProfile?.priest)
}
function exPriestSaleNotice(items){
 const rows=items.filter(exCargoProtected).map(o=>itemName(o)+' #'+o.id);
 return rows.length?'<div class="m5Warn">'+exRiskText('cancel_gear')+'<br>'+rows.join('、')+'</div>':''
}
function exPriestEstimate(){
 const gear=[...p.gear,...p.bag].filter(exRiskGear);
 const rows=gear.map(o=>'<div>'+(p.gear.includes(o)?'穿戴':'备用')+' · '+itemName(o)+' #'+o.id+'　'+Econ.format(exRiskQuote(o).fee)+' 金</div>');
 return '<details class="mHint exRiskQuote"><summary>'+exRiskPreview()+'</summary>'+
  rows.join('')+'<small>'+exRiskText('coverage')+'</small></details>'
}
function exPriestEntry(){
 if(!exPriestEnabled())return '';
 const n=exProfile.priest.length;
 return '<div class="m5Entry">'+button(exRiskText('redeem')+' · '+n+' 件','m5-open',n>0)+
  button(exRiskText('relief'),'m5-loan',!n&&!exMercyHasWeapon())+'</div>'
}
// Drain the existing story chain once. The callback belongs to these dialogues
// alone, so opening another panel or changing character cannot replay the jump.
function exAfterSummary(next){
 const queue=pendingStoryQueue.splice(0),slot=activeSaveKey(),run=exProfile.last?.id;
 leavePanel();
 function resume(){
  if(!home||exRetry||slot!==activeSaveKey()||run!==exProfile.last?.id)return;
  if(queue.length)startDialogue(queue.shift(),resume);
  else next()
 }
 resume()
}
function exPriestLines(lines){
 return lines.map(line=>{
  if(line.id!==600322&&line.id!==600323)return line;
  const first=line.id===600322;
  if(!exPriestEnabled())return {...line,text:exRiskText(first?'classic':'classic_knife')};
  if(exProfile.last?.result==='death'&&!exProfile.last.riskVersion)
   return {...line,text:exRiskText(first?'old_loss':'old_next')};
  return line
 })
}
function exPriestRows(){
 return exProfile.priest.slice().sort((a,b)=>b.tripId-a.tripId||a.item.id-b.item.id)
}
function exPriestOpen(tab,source){
 if(!exPriestEnabled()||exRetry||exBusy)return;
 const rows=exPriestRows();
 const current=source==='summary'&&rows.find(o=>o.tripId===exProfile.last?.id);
 exPriestView={source,tab,id:(current||rows[0])?.item.id,key:null,review:null,notice:'',error:false};
 panel('recovery')
}
function exPriestDestination(q){
 const parts=[];
 if(q.bagCount)parts.push('行囊 '+q.bagCount+' 件');
 if(q.vaultCount)parts.push('仓库 '+q.vaultCount+' 件');
 return parts.join(' · ')
}
function exPriestItem(o,tag){
 return '<div class="m5Title"><span data-sprite="'+o.key+'"></span><div><strong style="color:'+itemColor(o)+'">'+U2UI.escape(itemName(o))+'</strong>'+
  '<small>'+tag+' · '+gearTiers[o.tier||0].label+' · '+tiers[o.grade][0]+(o.unique?' · 暗金':'')+(o.locked?' · 已锁定':'')+' · #'+o.id+'</small></div></div>'+
  '<div class="m5Stats">'+gearStat(o)+'　评分 '+gearScore(o)+'　'+o.w+' × '+o.h+' 格'+modInfo(o)+'</div>'
}
function exPriestTabs(view){
 const tab=(key,name)=>'<button type="button" class="u2-tab" data-do="m5-'+key+'" aria-pressed="'+(key===view.tab)+'">'+exRiskText(name)+'</button>';
 return '<header>'+U2UI.heading('牧师 · 赛拉斯')+'<nav>'+tab('open','redeem')+tab('loan','relief')+tab('build','rebuild')+'</nav>'+
  '<span>可用金币　<b>'+Econ.format(campGold())+'</b></span></header>'
}
function exPriestBill(q){
 return '<div class="m5Bill">'+(q.ok?'<div>支付 <b>'+Econ.format(q.total)+' 金</b></div><div>支付后余 <b>'+Econ.format(q.after)+' 金</b></div>'+
  '<div class="m5Dest">放入 <b>'+exPriestDestination(q)+'</b></div>':
  '<span class="m5Warn">'+q.error+'</span>')+'</div>'
}
function exPriestList(view){
 const rows=exPriestRows(),n=rows.length;
 if(!n)return '<div class="m5Empty"><strong>'+exRiskText('empty')+'</strong><p>'+exRiskText('keep')+'</p>'+
   (!exMercyHasWeapon()?button(exRiskText('relief'),'m5-loan',true):'')+'</div>';
 const index=max(0,rows.findIndex(r=>r.item.id===view.id)),start=floor(index/EX_PRIEST_PAGE)*EX_PRIEST_PAGE;
 const selected=rows[index],o=selected.item;
 view.id=o.id;
 const trips=new Map();
 let total=0;
 for(const r of rows){
  if(!trips.has(r.tripId))trips.set(r.tripId,trips.size+1);
  if(total!==null)total=Econ.validGold(total+r.fee)?total+r.fee:null
 }
 const label=r=>r.tripId===exProfile.last?.id?'本趟':'往期 · 第 '+(trips.size+1-trips.get(r.tripId))+' 批';
 const list=rows.slice(start,start+EX_PRIEST_PAGE).map(r=>{
  const g=r.item;
  return '<button type="button" data-do="m5-item-'+g.id+'" aria-pressed="'+(o.id===g.id)+'"><span data-sprite="'+g.key+'"></span>'+
   '<span><b style="color:'+itemColor(g)+'">'+U2UI.escape(itemName(g))+'</b><small>'+label(r)+' · 评分 '+gearScore(g)+' · #'+g.id+'</small></span>'+
   '<em>'+Econ.format(r.fee)+' 金</em></button>'
 }).join('');
 const pages=n>EX_PRIEST_PAGE?'<div class="m5Pages">'+button('上一页','m5-prev',false,!start)+
  (1+start/EX_PRIEST_PAGE)+' / '+Math.ceil(n/EX_PRIEST_PAGE)+button('下一页','m5-next',false,start+EX_PRIEST_PAGE>=n)+'</div>':'';
 const q=exRedeemQuote(o.id),shortfall=total!==null&&total>campGold()?total-campGold():0;
 return '<div class="m5Columns"><section><div class="m5List">'+list+'</div>'+pages+'</section>'+
  '<section><div class="m5Detail">'+exPriestItem(o,label(selected))+'</div>'+
   exPriestBill(q)+button(exRiskText('return_one'),'m5-one',true,!q.ok)+'</section></div>'+
  '<div class="m5All"><span>历次待赎 <b>'+n+' 件</b>　'+(total===null?'请分件赎回':'合计 <b>'+Econ.format(total)+' 金</b>')+
   (shortfall?'　<span class="m5Warn">还差 '+Econ.format(shortfall)+' 金</span>':'')+'</span>'+
   button(exRiskText('recover_all')+' · '+n+' 件','m5-all',false,total===null||!!shortfall)+'</div>'
}
function exPriestLoans(view){
 const q=exMercyQuote();
 if(!q.ok)return '<div class="m5Empty"><strong>'+U2UI.escape(q.error)+'</strong><p>'+exRiskText('loan')+'</p>'+
  button('查看行囊','m5-bag',true)+(npcRebuilt('vault')?button('前往仓库','m5-vault'):'')+'</div>';
 if(!q.keys.includes(view.key))view.key=q.keys[0];
 const list=q.keys.map(k=>'<button type="button" data-do="m5-pick-'+k+'" aria-pressed="'+(view.key===k)+'">'+
  '<span data-sprite="'+k+'"></span><span><b>'+weaponFamilies[k].name+'</b><small>'+weaponFamilies[k]['branch'+weaponBranch(k)+'Name']+'</small></span></button>').join('');
 const w=weaponFamilies[view.key];
 return '<div class="m5Columns"><section><div class="m5List m5Weapons">'+list+'</div></section><section>'+
  '<div class="m5Detail"><div class="m5Title"><span data-sprite="'+view.key+'"></span><div><strong>'+catalog[view.key][1]+
  '</strong><small>'+(q.reclaimId?'取回原件 · 未开放仓库':'最高已解锁')+' · '+worldTiers[q.tier].short+' · 普通</small></div></div><p>'+w.hookDesc+'</p><p>'+exRiskText('loan')+'</p></div>'+
  '<div class="m5Bill">免费 · 不消耗金币或待赎装备</div>'+button((q.reclaimId?'取回':'领取')+w.name,'m5-take',true)+'</section></div>'
}
// Read the exact one-use offer. Never recompute its placements or issue another quote here.
function exPriestManifest(q){
 const byId=new Map(exProfile.priest.map(r=>[r.item.id,r]));
 return '<strong>历次共 '+q.count+' 件</strong><div class="m5Manifest">'+q.placements.map(({itemId,where})=>{
  const entry=byId.get(itemId);
  return '<div><span>'+U2UI.escape(itemName(entry.item))+' · #'+itemId+'</span><b>'+Econ.format(entry.fee)+' 金</b><em>'+
   (where==='bag'?'行囊':'仓库')+'</em></div>'
 }).join('')+'</div>'
}
function exPriestReview(review){
 const q=review.quote,key=review.weapon,all=q.id==='all';
 const title=key?(q.reclaimId?'取回原有救济武器':'确认领取救济武器'):all?exRiskText('review_all'):'确认赎回原件';
 const id=key?q.reclaimId:q.id;
 const subject=all?exPriestManifest(q):'<span data-sprite="'+(key||review.item.key)+'"></span><strong>'+
  U2UI.escape(key?catalog[key][1]:itemName(review.item))+'</strong><small>'+
  (key?worldTiers[q.tier].short+' · 普通':'牧师保管')+(id?' · 原件编号 #'+id:'')+'</small>';
 const info=key?'<b>免费 · 直接装备</b><p>'+exRiskText('loan')+'</p>':
  exPriestBill(q)+'<p>'+exRiskText('cash_hint')+'<br>取回后不会自动替换现有穿戴。</p>';
 return '<header>'+U2UI.heading(title)+'<span>牧师 · 赛拉斯</span></header>'+
  '<div class="m5Columns m5Confirm"><section>'+subject+'</section><section>'+info+'</section></div>'+
  '<footer>'+button('取消','m5-cancel')+
  button(key?(q.reclaimId?'免费取回并装备':'免费领取并装备'):'确认支付 '+Econ.format(q.total)+' 金','m5-confirm',true)+'</footer>'
}
function exPriestHTML(){
 const v=exPriestView;
 if(!readyToSave)return '<div class="m5Empty"><strong>已暂停办理</strong><p class="m5Warn">'+(v.error&&v.notice||exRiskText('save_failure'))+'</p>'+button('返回','back')+'</div>';
 if(v.review)return exPriestReview(v.review);
 const hint=v.tab==='loan'?'有可用武器时无法重复领取。':exProfile.priest.length?exRiskText('keep'):exMercyHasWeapon()?exRiskText('cash_hint'):exRiskText('loan_offer');
 return exPriestTabs(v)+(v.tab==='loan'?exPriestLoans(v):exPriestList(v))+
  '<footer><div role="status" class="'+(v.error?'m5Warn':'')+'">'+(v.notice||hint)+'</div>'+
  (v.tab==='loan'&&exMercyHasWeapon()?'':button('整理行囊','m5-bag'))+button(v.source==='summary'?'返回战报':'返回牧师','back')+'</footer>'
}
function exPriestPaint(focus=''){
 const node=el('panel');
 fillArt(node);
 const selected=node.querySelector('.m5List [aria-pressed=true]');
 const target=(focus&&node.querySelector('[data-do="'+focus+'"]'))||node.querySelector('[data-do="m5-cancel"]')||selected||node.querySelector('.primary:not(:disabled)');
 if(selected)selected.scrollIntoView({block:'nearest'});
 if(target&&(gpState.connected||focus||gpState.focusEl||exPriestView?.review)){
  gpSetFocus(target);target.focus({preventScroll:true})
 }
}
function exPriestRefresh(focus=''){
 const node=el('panel');
 node.innerHTML=exPriestHTML();
 exPriestPaint(focus)
}
// The selected row and its action stay adjacent for keyboard and pad,
// even when a nearby header tab is a shorter screen-space jump.
function exPriestMove(dx,dy){
 if(dy&&exPriestView?.review){
  const list=el('panel').querySelector('.m5Manifest');
  if(list&&list.scrollHeight>list.clientHeight){
   list.scrollTop+=dy*list.clientHeight*.7;
   return true
  }
 }
 if(!dx||dy||exPriestView?.review)return false;
 const node=el('panel'),row=node.querySelector('.m5List [aria-pressed=true]');
 const action=node.querySelector('.m5Columns .btn.primary:enabled');
 if(!row||!action)return false;
 const current=gpEnsureFocus();
 if(dx>0&&current===row)gpSetFocus(action);
 else if(dx<0&&current===action)gpSetFocus(row);
 else return false;
 return true
}
function exPriestBack(){
 const v=exPriestView;
 if(v?.review){
  v.review=null;exPriestRefresh(v.tab==='loan'?'m5-pick-'+v.key:'m5-item-'+v.id);return
 }
 panel(v?.source==='summary'?'summary':'priest')
}
function exPriestAction(raw){
 if(!raw.startsWith('m5-')||!exPriestEnabled())return false;
 if(exRetry||exBusy)return true;
 const [,action,arg]=raw.split('-'),source=modal;
 if((source==='summary'||source==='priest')&&['open','loan'].includes(action)){
  const open=()=>exPriestOpen(action,source);
  if(source==='summary')exAfterSummary(open);else open();
  return true
 }
 const v=exPriestView;
 if(source!=='recovery'||!v)return true;
 if(action==='cancel'){exPriestBack();return true}
 if(v.review){
  if(action!=='confirm')return true;
  const {quote:q,weapon:key}=v.review;
  v.review=null;
  const rows=key?[]:exPriestRows(),i=rows.findIndex(r=>r.item.id===v.id);
  const result=key?exMercyCommit(q,key):exRedeemCommit(q);
  v.error=!result.ok;
  if(v.error)v.notice=result.error;
  else{
   v.notice=key?exRiskText('equipped',{weapon:catalog[key][1]}):
    exRiskText('saved_fee',{count:q.count,fee:Econ.format(q.total),dest:exPriestDestination(q)});
   if(!key)v.id=(rows[i+1]||rows[i-1])?.item.id;
   sound(key?'pack':'trade')
  }
  exPriestRefresh();return true
 }
 if(action==='confirm')return true;
 v.notice='';v.error=false;
 if(action==='build'){panel('priest');return true}
 if(action==='bag'||action==='vault'){
  if(action==='bag'||npcRebuilt('vault'))panel(action==='bag'?'inventory':'vault');
  return true
 }
 if(action==='open'||action==='loan')v.tab=action;
 else if(action==='pick')v.key=arg;
 else if(action==='item')v.id=Number(arg);
 else if(action==='prev'||action==='next'){
  const rows=exPriestRows(),pos=rows.findIndex(r=>r.item.id===v.id);
  v.id=rows[(floor(pos/EX_PRIEST_PAGE)+(action==='next'?1:-1))*EX_PRIEST_PAGE]?.item.id||v.id
 }else if(action==='one'||action==='all'||action==='take'){
  const loan=action==='take';
  if(loan!==(v.tab==='loan'))return true;
  const q=loan?exMercyQuote():exRedeemQuote(action==='one'?v.id:'all');
  if(!q.ok){v.error=true;v.notice=q.error}
  else v.review={quote:q,weapon:loan?v.key:null,item:loan?null:exProfile.priest.find(r=>r.item.id===v.id)?.item}
 }
 exPriestRefresh(v.review?'m5-cancel':'');
 return true
}
function exPriestKey(e,code){
 if(!exPriestEnabled()||!['priest','summary','recovery'].includes(modal))return false;
 const move=motionKeys.includes(code);
 if(!move&&!['Tab','Space','Enter'].includes(e.code))return false;
 e.preventDefault();
 if(e.repeat&&!move)return true;
 if(e.code==='Tab'){
  const buttons=gpModalButtons(),i=buttons.indexOf(gpState.focusEl||document.activeElement);
  gpSetFocus(buttons[(i+(e.shiftKey?-1:1)+buttons.length)%buttons.length])
 }else if(move){
  gpMoveModalFocus(Number(['ArrowRight','KeyD'].includes(code))-Number(['ArrowLeft','KeyA'].includes(code)),
   Number(['ArrowDown','KeyS'].includes(code))-Number(['ArrowUp','KeyW'].includes(code)))
 }else {gpEnsureFocus()?.click();return true}
 gpState.focusEl?.focus({preventScroll:true});
 return true
}
