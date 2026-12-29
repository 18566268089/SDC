'use strict';
// U2-G. Opening a commission only changes the reader's selection.
// Acceptance, cancellation and reward delivery still go through exCargoCommand.
const U2Orders=(()=>{
 const icons={ore:'ore',relic:'chalice',forge:'exEmber',survey:'scroll'};
 const art=k=>'<span data-sprite="'+k+'"></span>';
 const label=code=>exCargoOrder(code)[1];
 let selected='';
 function enter(){
  const profile=exProfile.cargo;
  selected=profile.pending?.code||profile.pick||exCfg('cargo').orders[0][0]
 }
 function gate(m){
  const profile=exProfile.cargo,code=profile.pick;
  const name=profile.pending?'委托可领奖':code?'已接 · '+label(code):'出征委托';
  const brief=profile.pending?'上次委托已核验，先领取报酬':code?exCargoTarget(code,exCargoZone(code,m)):'可选 · 带回实物或调查遗迹';
  const escort=profile.liner&&!profile.linerId?(modeChoice?'内胆在'+expedition.zones[m.cargo.z][0]:'内胆限困难以上'):'';
  return '<button type="button" class="ugo-gate'+(profile.pending?' pending':'')+'" data-do="exCargo-open">'+
   '<span>'+name+' ›</span>'+(escort?'<em>'+escort+'</em>':'')+'<small>'+brief+'</small></button>'
 }
 // Folded orders, wax seal and quill. Pixel coordinates stay fixed at every UI scale.
 const letter='<svg class="ugo-letter" viewBox="0 0 48 40" shape-rendering="crispEdges" aria-hidden="true">'+
  '<path fill="#311829" d="M5 10h30v27H5zM2 11h3v6H2zm0 20h3v5H2z"/>'+
  '<path fill="#a7573f" d="M5 5h30v27H5zM2 6h3v6H2zm0 20h3v6H2z"/>'+
  '<path fill="#df9853" d="M5 5h26v24H5zM3 6h3v5H3zm0 21h3v4H3z"/>'+
  '<path fill="#f6c97c" d="M6 6h25v20H6z"/>'+
  '<path fill="#94533f" d="M10 11h12v2H10zm0 4h16v1H10zm0 3h13v1H10zm0 3h8v1h-8z"/>'+
  '<path fill="#9d2139" d="M22 24h9v2h2v6h-2v2h-9v-2h-2v-6h2zM23 34h3v4h-3zm5 0h3v4h-3z"/>'+
  '<path fill="#e9493a" d="M23 24h7v2h2v5h-2v1h-7v-1h-2v-5h2z"/>'+
  '<path fill="#ffeaa0" d="M25 26h3v1h-2v2h2v1h-3z"/>'+
  '<path fill="#387984" d="M28 18h3v-8h3V7h3V4h6V2h3v9h-2v4h-5v2h3v2h-6v2h-6v2h-2z"/>'+
  '<path fill="#84d8bc" d="M31 11h3V8h3V5h6V3h3v2h-3v3h-4v3h-3v4h-5z"/>'+
  '<path fill="#ffefae" d="M25 22h3v-3h3v-3h3v-3h3v-3h3v-3h3v2h-2v3h-3v3h-3v3h-3v3h-3v2h-4z"/></svg>';
 function detail(row,cfg,profile,map){
  const [code,name,,gold,key,n]=row,waiting=profile.pending?.code===code,active=profile.pick===code;
  const blocked=!!profile.pending&&!waiting;
  // Never project today's map or reward table onto a previously completed order.
  const reward=waiting?profile.pending:{gold:Econ.gold(gold),key,n};
  const target=waiting?'本趟已核验，可领取报酬':exCargoTarget(code,exCargoZone(code,map));
  const source={
   ore:'可在各地区搜刮，也可拾取敌人或首领的掉落。',
   relic:Econ.active?'仅限该区搜出的常规收藏品，带回前需鉴定。':'仅限该区搜出的收藏品，带回前需鉴定。',
   forge:'仅计入目标地区首领掉落的余烬。',
   survey:'到目标地区调查遗迹，无需带回实物。'
  }[code];
  const hint=waiting?'领取后即可接取下一份委托。':blocked?'请先领取'+label(profile.pending.code)+'的报酬。':
   active?'已接取，仍可调整路线。离营后锁定。':'目标地点随出征规划变化，离营后锁定。';
  const action=waiting?'领取报酬':blocked?'先领取'+label(profile.pending.code)+'报酬':active?'取消接取':
   (profile.pick?'改接':'接取')+name+'委托';
  const terms=code==='survey'?'接单后整趟有效。成功撤离后回营领赏。阵亡没有报酬。':cfg.orderPolicy;
  return '<section class="ugo-detail" data-order="'+code+'"><div class="ugo-mission">'+letter+
   '<div><span>'+name+'委托</span><h3>'+target+'</h3></div></div>'+
   '<div class="ugo-terms">'+(waiting?'<strong>奖励由行囊或仓库接收</strong><p>空间不足时，报酬会保留在悬赏板。</p>':
   '<strong>'+source+'</strong><p>'+terms.replace('阵亡没有报酬。','<span>阵亡没有报酬。</span>')+'</p>')+'</div>'+
   '<div class="ugo-pay"><span>委托报酬</span><b>'+art('coin')+Econ.format(reward.gold)+' 金</b><b>'+art(reward.key)+catalog[reward.key][1]+' ×'+reward.n+'</b></div>'+
   '<div class="ugo-hint">'+hint+'</div>'+
   '<button type="button" class="ugo-action" data-do="'+(waiting?'exCargo-claim':'exCargo-order-'+code)+'"'+(blocked?' disabled':'')+'>'+action+'</button></section>'
 }
 function board(){
  const cfg=exCfg('cargo'),profile=exProfile.cargo;
  if(!exCargoOrder(selected))enter();
  const list=cfg.orders.map(([code,name])=>{
   const state=profile.pending?.code===code?'待领':profile.pick===code?'已接取':'';
   return '<button type="button" data-do="ugOrder-'+code+'" aria-pressed="'+(code===selected)+'">'+art(icons[code])+name+(state?'<small>'+state+'</small>':'')+'</button>'
  }).join('');
  const key=gpState.connected?'B':mobile?'':'Esc';
  return '<header class="ugo-head"><h2><i aria-hidden="true"></i>出征委托</h2><span>自选一项</span>'+
   '<button type="button" class="u2-close" data-do="exCargo-back">'+(key?'<kbd>'+key+'</kbd>':'')+
   (exCargoFromGate?(exMapPanel?'返回规划':'返回圣坛'):'返回悬赏板')+'</button></header>'+
   '<div class="ugo-body"><nav aria-label="委托人">'+list+
   '<button type="button" data-do="exCargo-barton">巴顿 · 保险匣押运　›</button></nav>'+
   detail(exCargoOrder(selected),cfg,profile,exMapPreview())+'</div>'
 }
 function command(raw){
  if(modal!=='exOrders'||!raw?.startsWith('ugOrder-'))return false;
  const code=raw.slice('ugOrder-'.length);
  if(!exCargoOrder(code))return false;
  selected=code;panel('exOrders');return true
 }
 function after(){
  const b=el('panel').querySelector('.ugo-body [aria-pressed=true]');
  if(!b)return;
  if(gpState.focusEl)gpSetFocus(b);
  b.focus({preventScroll:true})
 }
 return {enter,gate,board,command,after}
})();
