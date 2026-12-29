'use strict';
// The offer and every selected copy are live game objects. Rendering never
// clones an item with cloneItem(), which would spend a serial number.
const U2Curio=(()=>{
 let preview=null;
 const esc=t=>U2UI.escape(t);
 const fmt=n=>Econ.format(n);
 const icon=k=>U2Trade.icon(k);
 const title=(label,meta)=>'<div class="uq-title"><strong>'+label+'</strong><span>'+meta+'</span></div>';
 const btn=(text,cmd,disabled=false,cls='')=>'<button type="button" class="u2-btn '+cls+'" data-curio="'+cmd+'"'+(disabled?' disabled':'')+'>'+text+'</button>';
 const name=o=>'<b style="color:'+itemColor(o)+'">'+esc(itemName(o))+(o.count>1?' ×'+o.count:'')+'</b>';
 const tier=n=>['','Ⅰ','Ⅱ','Ⅲ','Ⅳ'][n]+' 档';
 const source=m=>m.where==='vault'?'仓库第 '+(1+floor(m.o.gy/PAGE_ROWS))+' 页':'背包';
 const cell=m=>(m.where==='vault'?m.o.gy%PAGE_ROWS:m.o.gy)+1+' 行 '+(m.o.gx+1)+' 列';
 function shelf({refCost,refreshable}){
  const rows=curios.map((row,i)=>{
   const o=row.o,{have,total,ready}=curioOfferStatus(row);
   const detail=tier(row.tier)+' · '+curioNeedSummary(row)+(o.kind==='gear'?' · 评分 '+gearScore(o):'');
   const flag=row.sold?'已兑换':ready?'可兑换':have+' / '+total;
   return '<button type="button" class="uq-offer" aria-pressed="'+(i===curioIndex)+'" data-curio="offer-'+i+'">'+
    icon(o.key)+'<span>'+name(o)+'<small>'+detail+'</small></span><span class="'+(ready&&!row.sold?'uq-ready':'')+'">'+flag+'</span></button>'
  }).join('');
  const left=campGold()-refCost;
  const charge=refCost?fmt(refCost)+' 金':'免费';
  const balance=left<0?'还差 '+fmt(-left)+' 金':refCost?'刷新后余 '+fmt(left)+' 金':'博物官 · 本次首刷免费';
  return title('本次货单','已兑 '+curios.filter(row=>row.sold).length+' / '+curios.length)+
   '<div class="uq-scroll" data-ue-scroll="orders">'+rows+'</div>'+
   '<div class="uq-refresh">'+(refreshable?'<span class="'+(left<0?'uq-risk':'')+'">'+balance+'</span>':'')+
   btn(refreshable?'刷新未兑单 · '+charge:'本批已全部兑换','refresh',!refreshable||left<0)+'</div>'
 }
 function need(k,i,sold){
  const exclude=new Set(curioPicks.filter((id,n)=>id&&n!==i));
  const copies=curioSlotMatches(k,exclude),picked=curioPicks[i],tracked=trackedRelicKey()===k;
  const grade=relicInfo[k][0],label=esc(catalog[k][1]);
  const state=sold?'已兑换':picked?'已选':copies.length?'待选':'缺件';
  let controls='';
  if(!sold&&copies.length){
   controls=copies.map(m=>{
    const chosen=picked===m.o.id;
    const place=source(m)+(copies.filter(n=>source(n)===source(m)).length>1?' · '+cell(m):'');
    return '<button type="button" data-curio="slotpick-'+i+'-'+m.o.id+'" aria-pressed="'+chosen+'" class="u2-btn" aria-label="'+label+' · '+place+'">'+place+'</button>'
   }).join('')
  }else if(!sold){
   const held=findRelicCopies(k),locked=held.some(m=>m.where!=='safe'&&m.o.locked);
   const why=locked?'库存已锁定':held.some(m=>m.where==='safe')?'位于保险匣':'暂无可交实物';
   const follow=discoveredRelics.includes(k)?'':'<button type="button" data-curio="track-'+i+'" aria-pressed="'+tracked+'" class="u2-btn" aria-label="'+(tracked?'取消追踪':'追踪')+label+'">'+(tracked?'取消追踪':'追踪缺件')+'</button>';
   controls='<span>'+why+'</span>'+follow
  }
  return '<div class="uq-need">'+icon(k)+'<div><div class="uq-label"><b style="color:'+tiers[grade][1]+'">'+tiers[grade][0]+' · '+label+'</b>'+
   '<span class="'+(picked?'uq-ready':'')+'">'+state+'</span></div><small>'+esc(originText(k)||'全境可寻')+'</small>'+
   (controls?'<div class="uq-picks">'+controls+'</div>':'')+'</div></div>'
 }
 function receipt(chosen,warnKeys){
  const rows=chosen.map(m=>'<div class="uq-label"><span>'+esc(itemName(m.o))+'</span><span>'+source(m)+' · '+cell(m)+'</span></div>').join('');
  const warn=warnKeys.length?'<div class="warnBox">以下藏品尚未陈列，交出后将失去最后一件<br>'+warnKeys.map(k=>esc(catalog[k][1])).join('、')+'</div>':'';
  return '<div class="uq-receipt">'+title('将交出',chosen.length+' 件')+rows+warn+'</div>'
 }
 function fitsReward(o,chosen){
  // Only payments from the backpack free up space there. A partially
  // filled tonic stack may accept just one of a two-bottle reward.
  const payment=new Set(chosen.filter(m=>m.where==='bag').map(m=>m.o));
  const left=p.bag.filter(o=>!payment.has(o));
  if(!exEnabled())return !!(stackOf(left,o)||locate(left,o));
  if(!exCargoStackable(o))return !!locate(left,o);
  let n=o.count;
  const limit=exCargoLimit(o);
  for(const it of left)if(exCargoCanStack(it,o))n-=min(n,limit-it.count);
  if(!n)return true;
  const cells=Math.ceil(n/limit)||1;
  return cells===1?!!locate(left,o):o.w===1&&o.h===1&&cells<=BW*BH-left.reduce((s,it)=>s+it.w*it.h,0)
 }
 function mount(pane){
  // The reward can include long gear affixes. Provide a gamepad-accessible
  // way to inspect them without moving the order or the submit button.
  const box=pane.querySelector('.ue-right .uq-scroll');
  if(box.scrollHeight<=box.clientHeight+2)return;
  const jump=document.createElement('button');
  jump.className='uq-jump';jump.type='button';
  const sync=()=>{jump.textContent=box.scrollTop+box.clientHeight>=box.scrollHeight-2?'回到顶部':'继续查看'};
  jump.addEventListener('click',()=>{
   box.scrollTop=box.scrollTop+box.clientHeight>=box.scrollHeight-2?0:box.scrollTop+box.clientHeight*.78;
   sync()
  });
  box.addEventListener('scroll',sync);
  pane.querySelector('.ue-right .uq-title').append(jump);sync()
 }
 function view(c){
  const {offer,chosen,item,warnKeys,missingCount,reason,note}=c;
  const sold=offer.sold;
  const center=title('指定藏品',sold?'本单已兑':'已选 '+chosen.length+' / '+offer.needs.length)+
   '<div class="uq-scroll" data-ue-scroll="needs-'+curioIndex+'">'+offer.needs.map((k,i)=>need(k,i,sold)).join('')+'</div>'+
   '<div class="uq-match">'+btn('一键匹配库存藏品','autofill',sold)+'</div>';
  const full=!sold&&!missingCount&&!fitsReward(item,chosen);
  const missing=offer.needs.length-curioOfferStatus(offer).have;
  const state=sold?'本次回营已兑换':full?'背包空间不足，请先整理':missing?'还缺 '+missing+' 件指定藏品':missingCount?'还需选择 '+missingCount+' 件实物':'';
  const summary=curioResult?'已放入背包':sold?'本单已兑换':'将放入背包';
  const right=title(sold?'兑换记录':'兑换预览',summary)+
   '<div class="uq-scroll" data-ue-scroll="reward-'+curioIndex+'"><div class="uq-reward">'+icon(item.key)+
   '<div>'+name(item)+'<small>'+tiers[item.grade][0]+' · '+item.w+' × '+item.h+' 格</small></div></div>'+
   (chosen.length?receipt(chosen,warnKeys):'')+'<div class="uq-desc">'+describe(item)+'</div></div>'+
   '<div class="uq-send">'+(state?'<span class="'+(full?'uq-risk':'')+'">'+state+'</span>':'')+
   btn(sold?'已兑换':warnKeys.length?'核对兑换':'确认兑换','trade',!!reason||full,'primary')+'</div>';
  preview={offer,chosen,warnKeys,signature:signature(chosen),enabled:!reason&&!full};
  return {title:'古物商 · 墨尘',nav:'<span class="uq-nav">藏品兑换　·　每单限兑一次　·　回营换新</span>',
   left:shelf(c),center,right,tip:'交出实物后无法取回。只使用背包和仓库中的未锁定藏品。',note,mount}
 }
 function signature(chosen){
  return JSON.stringify([curios[curioIndex],curioPicks,chosen.map(m=>[m.o.key,m.o.gx,m.o.gy])])
 }
 function valid(v){
  if(!v||preview!==v||!v.enabled||curios[curioIndex]!==v.offer||signature(v.chosen)!==v.signature)return false;
  const pool=curioTradePool();
  if(!v.chosen.every(m=>pool.some(n=>n.o===m.o&&n.where===m.where)))return false;
  return JSON.stringify(undisplayedLastRelics(v.chosen.map(m=>m.o)))===JSON.stringify(v.warnKeys)
 }
 function command(key){
  if(key!=='trade')return false;
  const v=preview;
  const changed=()=>renderAntiquary('货单或藏品状态已变化，请重新核对。');
  if(!valid(v)){changed();return true}
  if(v.warnKeys.length){
   U2Trade.confirm({title:'核对藏品兑换',html:receipt(v.chosen,v.warnKeys)+
    '<div class="uq-label"><span>背包将获得</span>'+name(v.offer.o)+'</div>',
    label:'交出并兑换',commit:()=>{if(valid(v))curioAction();else changed()}})
  }else curioAction();
  return true
 }
 return {view,command,fitsReward}
})();
