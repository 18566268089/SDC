'use strict';
// Review is intentionally ephemeral. Once paid, the saved order is the only
// source of the two sets. Reopening a comparison never rolls new attributes.
let m6ForgeReview=null,m6ForgePick=null;
function m6ForgeButtons(gear,ordinary,reason){
 const q=m6ReforgePreview(gear,reforgeLocks);
 const base=workBtn(reason||'普通洗练 · '+Econ.format(ordinary)+' 金','apply',true,!!reason);
 return '<div class="m6ForgeButtons">'+base+workBtn('高级洗练 · 二选一','advanced',false,!gear)+
  '<span>'+(q.ok?'高级洗练需 '+Econ.format(q.gold)+' 金和 '+q.dust+' 颗淬火石':'高级洗练 · '+q.error)+'</span></div>'
}
function m6ForgeOpen(){
 if(modal!=='enchanter'||smithTab!=='reforge'||!m6ServiceEnabled('reforge'))return;
 const quote=m6ReforgeQuote(chosenGear,reforgeLocks);
 if(!quote.ok){renderSmith(quote.error);return}
 m6ForgeReview=quote;m6ForgePick=null;
 panel('m6Forge')
}
function m6ForgeResume(){
 if(!m6AwaitingChoice())return false;
 m6ForgeReview=null;m6ForgePick=null;panel('m6Forge');
 return true
}
function m6ForgeRender(message=''){
 const pane=el('panel'),r=exProfile.reforge,q=r||m6ForgeReview;
 const gear=r?r.original:chosenGear;
 const mods=gearMods(gear),name=itemName(gear);
 const line=(m,i)=>{
  const badge=!i?'原生':i===q.lock?'锁定':i>2?'固定':r?'可变':'重洗';
  return '<div class="m6Affix"><small>'+badge+'</small><span>'+modLine({...m,native:false,name:affixDefs[m.key].name})+'</span></div>'
 };
 const card=(title,rows,i)=>'<section class="'+(i===m6ForgePick?'chosen':'')+'"><h3>'+title+'</h3>'+
  rows.map(line).join('')+(i>=0?button((i===m6ForgePick?'已选':'选择')+(i?'乙组':'甲组'),'m6pick-'+i,i===m6ForgePick):'')+'</section>';
 const bill=Econ.format(q.gold)+' 金 · '+q.dust+' 颗淬火石';
 const header='<header><strong>高级洗练 · '+(r?'选择整组词条':'确认费用')+'</strong><span data-sprite="'+gear.key+'"></span><b style="color:'+itemColor(gear)+'">'+name+'</b></header>';
 const review=r?
  '<div class="m6Compare">'+card('原词条 · 仅对照',mods,-1)+card('甲组',r.choices[0],0)+card('乙组',r.choices[1],1)+'</div>':
  '<div class="m6Compare review">'+card('当前词条',mods,-1)+'<section><h3>生成两组，保留一组</h3>'+
  '<p>原生和锁定词条不变。每个位置保留精铸星级。</p>'+
  '<p>付款后必须整组选甲或乙，不能保留原组。关闭后可继续选择。</p>'+
  '<p>费用 <b>'+bill+'</b><br>付款后剩余 <b>'+Econ.format(q.after)+' 金 · '+(q.stones-q.dust)+' 颗淬火石</b></p></section></div>';
 const hint=r?'已付 '+bill+'，选择时不再扣费。':'取消不扣费。';
 const controls=r?button('稍后选择','back')+button(m6ForgePick===null?'请先选择一组':'确认应用'+(m6ForgePick?'乙组':'甲组'),'m6apply-'+r.op,true,m6ForgePick===null):
  button('取消','back')+button('支付 '+Econ.format(q.gold)+' 金并洗练','m6pay',true);
 pane.className='panel m6Forge';
 pane.innerHTML=header+review+'<footer><div role="status"></div>'+controls+'</footer>';
 const status=pane.querySelector('[role=status]');status.textContent=message||hint;
 if(message)status.classList.add('m6Problem');
 fillArt(pane);
 const focus=r?m6ForgePick===null?'m6pick-0':'m6apply-'+r.op:'back';
 gpSetFocus(pane.querySelector('[data-do="'+focus+'"]'));
 gpState.focusEl?.focus({preventScroll:true});
 hud()
}
function m6ForgeBack(){
 if(m6AwaitingChoice()){
  m6ForgePick=null;
  toast('选择已保留 · 下次整备或出征时继续',2.5);
  return false
 }
 m6ForgeReview=null;panel('enchanter');return true
}
function m6ForgeAction(cmd){
 if(cmd==='back'){leavePanel();return}
 const r=exProfile.reforge;
 if(cmd==='m6pay'&&!r){
  const q=m6ForgeReview;
  const lock=reforgeLocks.size===0?null:[...reforgeLocks][0];
  m6ForgeReview=null;
  const result=q&&chosenGear?.id===q.id&&q.lock===lock&&reforgeLocks.size<=1&&smithTab==='reforge'?
   m6ReforgeBuy(q):{ok:false,error:'装备或锁定位置已改变，请重新确认'};
  if(!result.ok){
   if(m6AwaitingChoice())m6ForgeRender(result.error);
   else{panel('enchanter');renderSmith(result.error)}
   return
  }
  sound('anvil');m6ForgeResume();return
 }
 if(!r)return;
 if(cmd==='m6pick-0'||cmd==='m6pick-1'){m6ForgePick=Number(cmd.at(-1));m6ForgeRender();return}
 if(cmd!=='m6apply-'+r.op||m6ForgePick===null)return;
 const result=m6ReforgeChoose(m6ForgePick,r.op);
 if(!result.ok){
  if(m6AwaitingChoice())m6ForgeRender(result.error);
  else{leavePanel();toast(result.error,3)}
  return
 }
 chosenGear=m6ReforgeOwner(p,vault,r.id).item;
 forgeResult=chosenGear;smithTab='reforge';reforgeLocks.clear();
 const text='已应用'+(m6ForgePick?'乙组':'甲组')+' · '+itemName(chosenGear)+' · 剩余 '+Econ.format(campGold())+' 金';
 m6ForgePick=null;sound('anvil');panel('enchanter');renderSmith(text)
}
function m6ServiceKey(e,code){
 if(!m6Active()||!['gate','raven','enchanter','m6Forge'].includes(modal))return false;
 if(code==='Escape'||code==='KeyG'){
  if(e.repeat)return true;
  if(modal==='gate'&&el('panel').querySelector('[data-do^="exmap-confirm-"]'))exMapCommand('exmap-cancel');
  else if(modal==='raven'&&m6RavenPending)panel('raven');
  else if(modal==='m6Forge')leavePanel();
  else return false;
  e.preventDefault();return true
 }
 const move=motionKeys.includes(code);
 if(!move&&!['Tab','Space','Enter'].includes(e.code))return false;
 e.preventDefault();
 if(e.repeat&&!move)return true;
 if(e.code==='Tab'){
  const buttons=gpModalButtons(),i=buttons.indexOf(document.activeElement);
  gpSetFocus(buttons[(i+(e.shiftKey?-1:1)+buttons.length)%buttons.length])
 }else if(move){
  gpMoveModalFocus(Number(['ArrowRight','KeyD'].includes(code))-Number(['ArrowLeft','KeyA'].includes(code)),
   Number(['ArrowDown','KeyS'].includes(code))-Number(['ArrowUp','KeyW'].includes(code)))
 }else{
  const b=gpModalButtons().includes(document.activeElement)?document.activeElement:gpEnsureFocus();
  b?.click();return true
 }
 gpState.focusEl?.focus({preventScroll:true});return true
}
