'use strict';
// The offer and every selected copy are live game objects. Rendering never
// clones an item with cloneItem(), which would spend a serial number.
const U2Curio=(()=>{
 let preview=null;
 const esc=t=>U2UI.escape(t);
 const fmt=n=>Econ.format(n);
 const title=(label,meta)=>'<div class="uq-title"><strong>'+label+'</strong><span>'+meta+'</span></div>';
 const btn=(text,cmd,disabled=false,cls='')=>'<button type="button" class="u2-btn '+cls+'" data-curio="'+cmd+'"'+(disabled?' disabled':'')+'>'+text+'</button>';
 const name=o=>'<b style="color:'+itemColor(o)+'">'+esc(itemName(o))+(o.count>1?' ×'+o.count:'')+'</b>';
 const tier=n=>['','Ⅰ','Ⅱ','Ⅲ','Ⅳ'][n]+' 档';
 const source=m=>m.where==='vault'?'仓库第 '+(1+floor(m.o.gy/PAGE_ROWS))+' 页':'背包';
 const cell=m=>(m.where==='vault'?m.o.gy%PAGE_ROWS:m.o.gy)+1+' 行 '+(m.o.gx+1)+' 列';
 function shelf({refCost,refreshable}){
  const split=curios.length-4;
  const offers=curios.map((row,i)=>{
   const o=row.o,{have,total,ready}=curioOfferStatus(row);
   const detail=tier(row.tier)+' · '+curioNeedSummary(row)+(o.kind==='gear'?' · 评分 '+gearScore(o):'');
   const flag=row.sold?'已兑换':ready?'可兑换':have+' / '+total;
   const label=esc(itemName(o)+(o.count>1?' ×'+o.count:'')+'　'+detail+'　'+flag);
   return '<button type="button" class="ue-stock uq-offer'+(row.sold?' uq-sold':'')+'" aria-label="'+label+'" title="'+label+'" aria-pressed="'+(i===curioIndex)+'" data-curio="offer-'+i+'">'+
    '<span class="ue-piece">'+U2Trade.art(o)+(o.count>1?'<b>×'+o.count+'</b>':'')+'</span><span class="'+(ready&&!row.sold?'uq-ready':'')+'">'+flag+'</span></button>'
  });
  const left=campGold()-refCost;
  const charge=refCost?U2Trade.price(refCost):'免费';
  const balance=left<0?'还差 '+fmt(-left)+' 金':refCost?'刷新后余 '+fmt(left)+' 金':'博物官 · 本次首刷免费';
  return '<div class="uq-shelf uq-upper">'+offers.slice(0,split).join('')+'</div><div class="uq-shelf uq-lower">'+offers.slice(split).join('')+'</div>'+
   '<div class="uq-tools"><button type="button" data-curio="autofill"'+(curios[curioIndex].sold?' disabled':'')+'>一键匹配</button>'+
   '<button type="button" class="uq-refresh" data-curio="refresh" title="'+balance+'"'+(!refreshable||left<0?' disabled':'')+'>'+
   (refreshable?'刷新未兑单　'+charge:'本批已全部兑换')+'</button>'+
   (refreshable?'<span class="'+(left<0?'uq-risk':'')+'">'+balance+'</span>':'')+'</div>'
 }
 function matches(k,i){
  const exclude=new Set(curioPicks.filter((id,n)=>id&&n!==i));
  return curioSlotMatches(k,exclude)
 }
 function need(k,i,sold,risk){
  const copies=matches(k,i),chosen=copies.find(m=>m.o.id===curioPicks[i]);
  const [grade,color]=tiers[relicInfo[k][0]],label=esc(catalog[k][1]),area=esc(originText(k)||'全境可寻');
  const hint=grade+' · '+label+' · '+area;
  let cmd='',state='',pressed=false,why='';
  if(sold)state='已兑换';
  else if(copies.length){
   const many=copies.length>1;
   cmd=many?'copies-'+i:'slotpick-'+i+'-'+copies[0].o.id;
   state=chosen?source(chosen):many?'选择实物':'选用'+source(copies[0]);
   if(chosen&&copies.some(m=>m!==chosen&&source(m)===source(chosen))){
    const page=chosen.where==='vault'?'仓'+(1+floor(chosen.o.gy/PAGE_ROWS)):'背包';
    state=page+'·'+cell(chosen).replaceAll(' ','')
   }
   if(many)state+=' ›';
   pressed=!!chosen
  }else{
   const held=findRelicCopies(k);
   why=held.some(m=>m.where!=='safe'&&m.o.locked)?'库存已锁定':held.some(m=>m.where==='safe')?'位于保险匣':area;
   if(!discoveredRelics.includes(k)){
    cmd='track-'+i;pressed=trackedRelicKey()===k;
    state=pressed?'取消追踪':'追踪缺件'
   }else state='缺件'
  }
  const attr=cmd?'data-curio="'+cmd+'" aria-pressed="'+pressed+'"':'disabled';
  const wide=catalog[k][2]>catalog[k][3];
  return '<button type="button" class="uq-need'+(wide?' uq-wide':'')+(risk?' uq-precious':'')+'" '+attr+' title="'+hint+'" aria-label="'+hint+' · '+why+' '+state+'">'+
   U2Trade.art(k)+'<b style="color:'+(relicInfo[k][0]?color:'var(--u-ink)')+'">'+label+'</b>'+
   (why?'<span>'+why+'</span>':'')+'<span class="uq-source">'+state+'</span></button>'
 }
 // The counter shows a single identity per required relic. Only open the
 // source list when identical copies could come from different cells.
 function chooseCopy(i){
  const offer=curios[curioIndex],k=offer?.needs[i];
  if(!k||offer.sold)return;
  const list=matches(k,i);
  if(list.length<2){renderAntiquary();return}
  const choices=list.map(m=>{
   const place=source(m)+' · '+cell(m),picked=curioPicks[i]===m.o.id;
   return '<button type="button" data-curio="slotpick-'+i+'-'+m.o.id+'" aria-pressed="'+picked+'" class="u2-btn">'+place+(picked?'　取消选用':'')+'</button>'
  });
  const root=el('panel').querySelector('.uq-inspect'),box=root.querySelector('.uq-picks');
  root.dataset.slot=i;
  box.innerHTML=title('选择实物',btn('返回','close'))+
   '<div class="uq-reward">'+esc(catalog[k][1])+'</div><small>'+tiers[relicInfo[k][0]][0]+' · '+esc(originText(k)||'全境可寻')+'</small>'+
   '<div class="uq-choices">'+choices.join('')+'</div>';
  root.classList.add('choosing');
  U2UI.focus(box.querySelector('.uq-choices [aria-pressed=true]')||box.querySelector('.uq-choices button'))
 }
 function collapse(){
  const root=el('panel').querySelector('.uq-inspect.choosing');
  if(!root)return false;
  root.classList.remove('choosing');
  U2UI.focus(el('panel').querySelector('[data-curio="copies-'+root.dataset.slot+'"]'));
  return true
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
  const sold=offer.sold,full=!sold&&!missingCount&&!fitsReward(item,chosen);
  const missing=offer.needs.length-curioOfferStatus(offer).have;
  const state=sold?'本次回营已兑换':full?'背包空间不足，请先整理':missing?'还缺 '+missing+' 件指定藏品':missingCount?'还需选择 '+missingCount+' 件实物':'';
  const summary=curioResult?'已放入背包':sold?'本单已兑换':'将获得';
  const last=warnKeys.length===1?esc(catalog[warnKeys[0]][1])+'仅剩一件':warnKeys.length+' 种藏品仅剩最后一件';
  const risk=warnKeys.length?'<div class="warnBox">'+last+'<small>尚未陈列，交出后将失去最后一件</small></div>':'';
  const prior=document.activeElement?.dataset?.curio||'';
  const returnTo=prior.startsWith('slotpick-')&&document.activeElement.closest('.uq-picks');
  const focus=returnTo?'[data-curio="copies-'+prior.split('-')[1]+'"]':null;
  const center='<div class="uq-mat" data-count="'+offer.needs.length+'">'+offer.needs.map((k,i)=>need(k,i,sold,warnKeys.length>1&&warnKeys.includes(k))).join('')+'</div>';
  const description=describe(item);
  const right='<div class="uq-inspect"><div class="uq-preview">'+title(summary,tier(offer.tier)+' · '+curioNeedSummary(offer))+
   '<div class="uq-scroll" data-ue-scroll="reward-'+curioIndex+'"><div class="uq-reward">'+name(item)+'</div>'+
   '<small>'+tiers[item.grade][0]+' · '+item.w+' × '+item.h+' 格'+(sold?'':' · 放入背包')+'</small>'+
   '<div class="uq-desc">'+(item.kind==='plan'?description.replace(/<br>(.*)/,'<small>$1</small>'):description)+'</div></div>'+
   '<div class="uq-send">'+(sold?'':'<strong>交出藏品　'+chosen.length+' / '+offer.needs.length+'</strong>')+risk+
   (state?'<span class="'+(full?'uq-risk':'')+'">'+state+'</span>':'')+
   btn(sold?'已兑换':warnKeys.length?'核对兑换':'确认兑换','trade',!!reason||full,'primary')+'</div></div>'+
   '<div class="uq-picks"></div></div>';
  preview={offer,chosen,warnKeys,signature:signature(chosen),enabled:!reason&&!full};
  return {scene:'curio',title:'墨尘的珍藏阁',nav:'<span class="uq-nav">藏品兑换　'+curios.filter(row=>row.sold).length+' / '+curios.length+'</span>',
   left:shelf(c),center,right,tip:'每单限兑一次，回营换新。交出实物后无法取回。',note,mount,focus}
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
  if(key.startsWith('copies-')){chooseCopy(Number(key.split('-')[1]));return true}
  if(key==='close'){collapse();return true}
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
 return {view,command,fitsReward,collapse}
})();
