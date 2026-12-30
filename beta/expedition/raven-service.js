'use strict';
// The quote owns no inventory or pre-rolled item. One paid opening per
// natural shipment, shared by every eligible sold-out category.
let m6RavenPending=null,m6RavenSequence=0;
function m6RavenEligible(off){
 return m6Active()&&m6ServiceEnabled('raven')&&home&&story.ravenPresent&&
  !!off&&m6ServiceConfig().ravenIds.includes(off.id)&&exCargoRavenSold(off)
}
function m6RavenTerms(off){
 const cfg=m6ServiceConfig(),cargo=exProfile.cargo;
 const left=cfg.ravenExtraLimit-Number(cargo.ravenExtra!==undefined);
 const base=Econ.gold(off.gold),fee=cfg.ravenExtraGold,total=base+fee;
 const choices=exCargoRavenChoices(off),weight=choices.reduce((n,c)=>n+c.weight,0);
 const odds=choices.map(c=>tiers[c.grade][0]+' '+(100*c.weight/weight).toFixed(2)+'%').join(' / ');
 const cost='原价 '+Econ.format(base)+' ＋ 补货费 '+Econ.format(fee)+' 金';
 return {left,total,cost,choices,odds}
}
function m6RavenCard(off){
 const q=m6RavenTerms(off);
 const unavailable=!q.left?'本批补购已用完':!q.choices.length?'暂无可售商品':'';
 const gap=unavailable?'':m6RavenGap(q.total);
 return '<div class="npcCard"><div><h4 style="color:#ff94a8">'+off.name+'</h4>'+
  '<p>已售罄 · 三类共享补购 '+q.left+' 次'+gap+'<br>'+q.cost+'<br>'+q.odds+'</p></div>'+
  button(unavailable||'补购 · '+Econ.format(q.total)+' 金','rvExtra-'+off.id,true,!!unavailable||campGold()<q.total)+'</div>'
}
function m6RavenGap(cost){
 const gap=cost-campGold();
 return gap>0?'<b style="color:#ffbe8c"> · 还差 '+Econ.format(gap)+' 金</b>':''
}
function m6RavenReview(id){
 const off=DB.get('raven_offer',id);
 if(modal!=='raven'||!m6RavenEligible(off))throw Error('补购条件已变化，请重新查看黑市');
 const q=m6RavenTerms(off);
 if(q.left<=0)throw Error('本批已补购，请等下批到货');
 if(!q.choices.length)throw Error('当前世界阶暂无可售商品');
 if(!Econ.validGold(q.total))throw Error('报价异常，请重新查看黑市');
 if(campGold()<q.total)throw Error('补购还差 '+Econ.format(q.total-campGold())+' 金');
 if(!economyCanOpenRaven(q.choices))throw Error('请先腾出能放下任意候选物的空位，未扣费');
 // Changes to wishes, world tier or luck can affect the draw even if the
 // displayed total hasn't changed. Recheck exact choices, not rounded odds.
 const revision=JSON.stringify([activeSaveKey(),id,q.total,q.cost,unlockedWorldTier,career.weaponWish,
  q.choices,campGold(),serial,story.ravenHalfUsed,exProfile.cargo.raven,trip.id]);
 return {off,q,revision}
}
function m6RavenPreview(id){
 if(m6RavenPending)return;
 try{
  const {off,q,revision}=m6RavenReview(id);
  const token=++m6RavenSequence;
  m6RavenPending={id,revision,token};
  const pane=el('panel');
  pane.innerHTML='<div class="sub">鸦羽黑市 · 确认补购</div><h2>'+off.name+'</h2><div class="gOrnament"></div>'+
   '<div class="note">随机开出一件 · '+q.odds+'<br>本批三类共享补购剩余 '+q.left+' 次，购买后用尽。下批到货时恢复。'+(story.ravenHalfUsed?'':'补购不享受也不消耗首次半价。')+'</div>'+
   '<div class="note">'+q.cost+'<br>共付 <b>'+Econ.format(q.total)+' 金</b> · 付款后剩余 '+Econ.format(campGold()-q.total)+' 金</div>'+
   button('取消','rvCancel')+button('确认补购 · '+Econ.format(q.total)+' 金','rvConfirm-'+token,true);
  pane.scrollTop=0;
  gpSetFocus(pane.querySelector('[data-do="rvCancel"]'))
 }catch(error){toast(error.message,2.5)}
}
function m6RavenConfirm(token){
 const quote=m6RavenPending;
 if(!quote||quote.token!==token||modal!=='raven'){toast('补购确认已失效，请重新选择',1.8);return false}
 m6RavenPending=null;
 let delivery;
 const result=m6ServiceCommit(()=>{
  const {off,q,revision}=m6RavenReview(quote.id);
  if(quote.revision!==revision)throw Error('报价或候选已变化，请重新确认');
  delivery=economyTrade({fee:q.total,make:()=>[exCargoRavenDraw(off,q.choices)]});
  if(!delivery)throw Error('补购失败，未扣费');
  exProfile.cargo.ravenExtra=off.id
 });
 panel('raven');
 if(!result.ok){toast(result.error,2.5);return false}
 const item=delivery.goods[0];
 sound('uncover'+item.grade);
 toast('补购成功 · '+itemName(item)+' → '+delivery.dest[0],3);
 return true
}
function m6RavenAction(cmd,i){
 if(cmd==='rvConfirm'){m6RavenConfirm(i);return true}
 if(cmd==='rvExtra'){m6RavenPreview(i);return true}
 if(m6RavenPending&&(cmd==='rvCancel'||cmd==='back')){panel('raven');return true}
 return false
}
