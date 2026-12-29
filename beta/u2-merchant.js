'use strict';
// Direction is derived from the existing bag cursor. Switching never submits a sale or purchase.
const U2Merchant=(()=>{
 const esc=v=>U2UI.escape(v),fmt=n=>Econ.format(n),icon=k=>U2Trade.icon(k);
 const head=(name,sub='')=>'<div class="umk-head"><b>'+name+'</b><span>'+sub+'</span></div>';
 const row=(label,value,cls='')=>'<div class="umk-line '+cls+'"><span>'+label+'</span><b>'+value+'</b></div>';
 const tip=(s,cls='')=>'<div class="umk-hint '+cls+'">'+s+'</div>';
 const btn=(cmd,label,disabled=false,cls='',kind='cmd')=>'<button type="button" class="u2-btn '+cls+'" data-'+kind+'="'+cmd+'"'+(disabled?' disabled':'')+'>'+label+'</button>';
 const name=o=>'<b style="color:'+itemColor(o)+'">'+esc(itemName(o))+'</b>';
 const title='绫的杂货铺';
 let last=null,sellCell=null,reviewing=false,more=null;
 function reset(){last=sellCell=more=null;reviewing=false}
 function collapse(){
  if(!more)return false;
  more=null;renderCargo();return true
 }
 // The two shelves are staggered. Keep the player's hand over the nearest item vertically.
 const shelfColumns=4;
 function move(dx,dy){
  if(modal!=='merchant'||batch||bagCursor.area!=='shop'||drag||bagCursor.carry)return false;
  const start=shopIndex<shelfColumns?0:shelfColumns;
  const length=start?stock.length-start:min(shelfColumns,stock.length);
  const col=shopIndex-start;
  if(dx>0&&col===length-1)return false;
  let next=shopIndex;
  if(dx)next=start+clamp(col+dx,0,length-1);
  else if((dy>0&&!start||dy<0&&start)&&stock.length>shelfColumns){
   const other=stock.length-length;
   next=(start?0:shelfColumns)+floor((col+.5)*other/length)
  }
  if(next!==shopIndex)shopCommand('stock-'+next);
  return true
 }
 function switchSide(){
  if(batch||drag||bagCursor.carry)return;
  if(bagCursor.area==='shop'){
   const first=p.bag.find(o=>o.kind!=='currency'&&o.known)||p.bag[0];
   bagCursor.area='bag';bagCursor.x=sellCell?.x??first?.gx??0;bagCursor.y=sellCell?.y??first?.gy??0
  }else{
   sellCell={x:bagCursor.x,y:bagCursor.y};bagCursor.area='shop';bagCursor.idx=shopIndex
  }
  lastPick=confirmDropId=0;status('');sound('pack');renderCargo()
 }
 function nav(mode){
  if(batch)return '<span>售出</span><span class="umk-step">／</span><b>'+(batch.review?'核对出售清单':'批量勾选')+'</b>';
  return [['buy','买入'],['sell','售出']].map(([k,label])=>'<button type="button" class="u2-tab'+(k===mode?' on':'')+'" data-market="umk-'+k+'" aria-pressed="'+(k===mode)+'"'+(bagCursor.carry?' disabled':'')+'>'+label+'</button>').join('')
 }
 function expand(){
  const fee=Econ.gold(market.expansion[BH-6]||0);
  return fee?btn('expand','扩容 '+BW+' 格 · '+fmt(fee)+' 金',campGold()<fee):
   BH<BAG_MAX_ROWS?btn('openExpandBag','藏品扩包 · '+BW*(BH+1)+' 格'):tip('背包容量已达上限')
 }
 const space=()=>p.bag.reduce((s,o)=>s+o.w*o.h,0)+' / '+(BW*BH)+' 格';
 function detail(o,extra=''){
  const gear=o.kind==='gear',sub=(o.unique?'暗金':tiers[o.grade][0])+' · '+esc(itemClass(o))+' · '+o.w+' × '+o.h+' 格';
  const desc=describe(o),origin=originText(o.key);
  let weapon='';
  const expanded=more===o;
  if(expanded&&gear&&!o.type){
   const k=family(o.key),w=weaponFamilies[k],spec=weaponSpec(o.key);
   const rate=stat('speed')-itemAffixVal(p.gear[0],'speed')+itemAffixVal(o,'speed'),branch=weaponBranch(k);
   weapon=tip(!weaponAvailable(o.key)?esc(weaponLockHint):w?esc(w.name+' Lv.'+weaponLevel(k)+' · '+branch+' '+w['branch'+branch+'Name'])+'<br>'+esc(w.hookDesc):'')+
    tip('轻击 '+weaponRate(spec,rate)+' 次/秒　首击 '+(spec.moves[0][2]/10)+' 米<br>'+esc(spec.tech[3])+'　'+reachLabel(weaponMove(o.key,3)))
  }
  const brief=o.kind==='return'&&!expanded?'引导 '+market.castTime+' 秒安全撤回营地。<br>移动、出招或受击会打断。<br><small>'+(!mobile&&!gpState.connected?'远征中按 V 使用。':'')+'撤离后无法返回原地图。</small>':desc;
  const info=gear?(!expanded?tip(sub)+'<div class="umk-desc">'+gearStat(o)+'</div>':'')+gearCompareHTML(o):
   '<div class="umk-desc">'+keyText(brief||'')+'</div>';
  return '<div class="umk-detail uf-compare'+(expanded?' open':'')+'" data-ue-scroll="detail-'+o.id+'-'+expanded+'">'+
   '<div class="umk-hero">'+(gear||o.grade?name(o):esc(itemName(o)))+(o.count>1?' ×'+o.count:'')+'</div>'+
   (expanded?tip(sub)+extra:'')+info+
   (expanded?(gear?'<div class="umk-desc">'+keyText(desc||'')+'</div>'+weapon:'')+(origin?tip('产地 · '+esc(origin)):''):'')+'</div>'
 }
 function details(o,text){
  return btn('umk-more',more===o?'收起明细 ↑':text+'  ›',false,'umk-link','market')
 }
 function buy(){
  const slots=stock.map(({o,cost,sold},i)=>{
   const qty=o.count>1?' ×'+o.count:'',fee=shopPrice(cost,o);
   const meta=(o.kind==='gear'?'评分 '+gearScore(o)+(isBetterGear(o)?' ↑':'')+' · ':'')+(i<2?'常备':'限购 1 组');
   const label=esc(itemName(o))+qty+' · '+meta+' · '+(sold?'售罄':fmt(fee)+' 金');
   return '<button type="button" data-cmd="stock-'+i+'" class="ue-stock umk-slot'+(sold?' umk-sold':'')+'" aria-label="'+label+'" aria-pressed="'+(i===shopIndex)+'">'+
    '<span class="ue-piece">'+U2Trade.art(o)+(qty?'<b class="umk-qty">'+qty+'</b>':'')+'</span>'+
    (sold?'<span class="umk-out">售罄</span>':U2Trade.price(fee))+
    (!sold&&fee<cost?'<span class="umk-discount">优惠</span>':'')+
    '<span class="umk-hover">'+name(o)+'<small>'+meta+'</small></span></button>'
  });
  const left='<div class="umk-shelf">'+slots.slice(0,shelfColumns).join('')+'</div>'+
   '<div class="umk-shelf lower">'+slots.slice(shelfColumns).join('')+'</div>'+
   '<div class="umk-capacity">背包 '+space()+expand()+'</div>';
  const {o,cost,sold}=stock[shopIndex],fee=shopPrice(cost,o),gold=campGold(),short=fee>gold;
  const owned=p.bag.filter(x=>x.key===o.key&&x.grade===o.grade&&(x.tier||0)===(o.tier||0)).reduce((n,x)=>n+x.count,0);
  const extra=row('整组回收价',fmt(price(o))+' 金')+(sold?'':(fee<cost?row('原价',fmt(cost)+' 金')+
   row('图鉴减免','−'+fmt(cost-fee)+' 金','umk-gain'):'')+U2Trade.balance(fee));
  const receipt=more===o&&!sold?'':'<div class="umk-stocknote">背包已有 '+owned+' 件　·　'+(shopIndex<2?'常备':'限购 1 组')+'</div>'+
   (sold?tip('已售罄，下次回营时补货。'):short?tip('还差 '+fmt(fee-gold)+' 金','umk-warn'):
    '<div class="umk-after">购买后剩余　<b>'+fmt(gold-fee)+'</b></div>'+
    (fee>p.gold?'<div class="umk-funds">含仓库 '+fmt(fee-p.gold)+' 金</div>':''));
  const right=detail(o,extra)+(receipt?'<div class="umk-quote">'+receipt+'</div>':'')+'<div class="umk-end">'+
   btn('purchase',sold?'已售罄':'买入　'+U2Trade.price(fee),sold||short,'primary')+
   details(o,sold?'物品详情':o.kind==='gear'?'词条与付款明细':'付款明细')+'</div>';
  return {scene:'buy',left,right,tip:'购买的物品放入背包，放不下时不扣款。',keys:'方向键 选货　F 买入　Tab 售出　Shift+Tab 更多',pad:'A 买入　LB / RB 售出　右移出货架查看更多'}
 }
 const rare=o=>Econ.active&&(Econ.special(o.key)||o.runes?.length);
 const unsellable=o=>!o?'请选择背包物品':!o.known?'尚未鉴定':o.kind==='currency'?'金币不可出售':o.kind==='escort'?'任务物品不可出售':Econ.mercy(o)?'救济装备不可出售':o.locked?'已锁定，解锁后可出售':'';
 function warning(items){
  const keys=undisplayedLastRelics(items);
  return keys.length?tip('未陈列的最后一件 · '+keys.map(k=>esc(catalog[k][1])).join('、')+'。售出后需重新收集才能陈列。','umk-warn'):''
 }
 function gain(n,label='售出后持有'){
  return '<div class="umk-gain">获得　+'+fmt(n)+' 金</div><div class="umk-after">'+label+'　<b>'+fmt(campGold()+n)+'</b></div>'
 }
 function pack(o,all){
  const carry=bagCursor.carry,bar=pageBarHTML('bag',bagPage,bagPages());
  const paging=batch?bar.replaceAll('data-cmd="bag','data-market="umk-bag'):bar;
  const tools=batch?
   btn('mark-all','全部加选',!all.length)+btn('clearMarks','清空选择',!batch.ids.size):
   btn('sort','一键整理',!!carry)+btn('turn','转向',!!carry||!o||o.w===o.h)+btn('batch','批量出售',!!carry||!eligibleGoods().length);
  return '<div class="umk-pack">'+head('随行背包',space()+paging)+gridHTML(p.bag,BW,BH,'bagGrid')+
   '<div class="umk-tools">'+tools+'</div></div>'
 }
 function counter(items,offer){
  if(!items.length)return '';
  return '<div class="umk-counter'+(items.length>1?' umk-many':'')+'" aria-hidden="true">'+items.slice(-3).map(o=>U2Trade.art(o)).join('')+'</div>'+
   (offer?'<div class="umk-coins" aria-hidden="true">'+icon('coin')+icon('coin')+icon('coin')+'</div>':'')
 }
 function sell(){
  const o=selected,carry=bagCursor.carry,reason=unsellable(o);
  const left=pack(o)+counter(o?[o]:[],!reason);
  let actions='',quote='',submit='',extra='';
  if(o){
   if(o.kind==='gear')actions+=btn('equip','穿戴装备',!!carry);
   if(o.kind==='potion')actions+=btn('consume','补充血瓶',!!carry);
   if(o.kind==='tome')actions+=btn('consume','研习技能',!!carry);
   if(o.kind!=='currency')actions+=btn('toggleLock',o.locked?'解锁':'锁定',!!carry);
   if(!['currency','escort'].includes(o.kind)&&!Econ.mercy(o)){
    const value=price(o),premium=Econ.active?Econ.quoteItem(o).premium:0;
    extra=row('整组数量',o.count+' 件')+row('每格价值',fmt(round(value/(o.w*o.h)))+' 金');
    quote=(premium?tip('含套组加成 +'+fmt(premium)+' 金'):'')+gain(value)+warning([o]);
    if(rare(o))quote+=tip(o.runes?.length?'镶嵌符文将一并售出，建议先卸下。5 秒内再次点击才会成交。':'特殊珍品需在 5 秒内再次点击确认出售。','umk-warn');
    submit=btn('sell','售出'+esc(o.name)+' ×'+o.count,!!reason||!!carry,'primary')
   }
   if(!carry)actions=details(o,o.kind==='gear'?'装备详情':'物品详情')+actions
  }
  const right=o?'<div class="umk-origin">来自背包</div>'+detail(o,extra)+
   '<div class="umk-quote">'+quote+(reason?tip(reason,'umk-warn'):'')+'</div>'+
   '<div class="umk-end">'+(carry?tip('请先放下物品。'):submit||tip('仓库与保险匣中的物品不会被出售。'))+
   '<div class="umk-tools">'+actions+'</div></div>':'<div class="umk-blank">选中背包内的物品查看报价</div>';
  return {left,right,scene:'sell',tip:'整组出售，双击装备可穿戴。',keys:'F 售出　空格 抓取　Tab 买入　Esc 返回',pad:'X 售出　A 抓取　L3 锁定　右移出格查看更多'}
 }
 const groups=[['common','普通'],['fine','精良'],['relic','收藏品'],['gear','装备'],['material','材料'],['potion','补给'],['plan','图纸'],['temper','淬火石'],['return','卷轴']];
 function bulk(){
  const {goods,total,count}=saleSummary(),all=eligibleGoods(),qty=goods.length+' 组 · '+count+' 件';
  const focus=batch.review&&!reviewing?'[data-cmd=batchBack]':null;
  reviewing=batch.review;
  const common={focus,keys:'方向键 选物　Enter 确认　Esc 返回',pad:'A 选择　B 返回'};
  if(!batch.review){
   const left=pack(null,all)+counter(goods)+(goods.length?'<div class="umk-subtotal">'+goods.length+' 组　'+U2Trade.price(total)+'</div>':'');
   const filters='<div class="umk-filter">'+groups.map(([k,t])=>btn('mark-'+k,t,!all.some(o=>matchesSale(o,k)))).join('')+'</div>';
   const right='<div class="umk-quote">'+head('按类别加选',all.length+' 组可卖')+filters+
    tip('已跳过锁定物、金币、救济装备、特殊珍品、已镶符文装备和任务物品。')+warning(goods)+'</div>'+
    '<div class="umk-end">'+head('已勾选',qty)+gain(total)+btn('review','核对清单',!goods.length,'primary')+'</div>';
   // Make the normal bag tiles actual buttons only in mark mode. The grid's pointer-down
   // handler skips buttons, so keyboard, controller and tap all toggle via one click.
   function mount(pane){
    const ids=new Set(all.map(o=>o.id));
    for(const tile of pane.querySelectorAll('#bagGrid [data-item]')){
     const id=Number(tile.dataset.item),b=document.createElement('button');
     for(const a of tile.attributes)b.setAttribute(a.name,a.value);
     b.type='button';b.disabled=!ids.has(id);b.dataset.market='umk-pick-'+id;
     b.setAttribute('aria-pressed',String(!b.disabled&&batch.ids.has(id)));
     if(b.disabled)b.title='不参与批量出售 · '+b.title;
     b.append(...tile.childNodes);tile.replaceWith(b)
    }
   }
   return {...common,scene:'sell',left,right,mount,tip:'直接勾选背包物品，仓库不参与。'}
  }
  const lines=goods.map(o=>'<div class="umk-entry">'+icon(o.key)+'<span>'+name(o)+' ×'+o.count+'</span><b>'+fmt(price(o))+' 金</b></div>').join('');
  const center=head('本次出售',qty)+'<div class="umk-list" data-ue-scroll="receipt">'+lines+'</div>';
  const right='<div class="umk-quote">'+head('出售核对','仅限背包')+tip('仓库、保险匣与已穿戴装备不参与。')+warning(goods)+'</div>'+
   '<div class="umk-end">'+gain(total)+btn('review','确认出售 '+count+' 件',!goods.length,'primary')+tip('整组出售后无法撤销。','umk-warn')+'</div>';
  return {...common,left:'',center,right,tip:'核对数量和售价，确认后无法撤销。'}
 }
 function view(){
  const page=batch?(batch.review?'verify':'bulk'):bagCursor.area==='shop'?'buy':'sell';
  if(more!==(page==='buy'?stock[shopIndex]?.o:selected)||batch||bagCursor.carry)more=null;
  if(last!==selected||batch||selected?.locked){
   if(Econ.active)Econ.cancelSale();
   last=selected
  }
  if(!batch)reviewing=false;
  const v=batch?bulk():page==='buy'?buy():sell();
  if(more)v.mount=pane=>{
   const list=pane.querySelector('.umk-detail.open');
   const mark=()=>list.classList.toggle('umk-below',list.scrollHeight-list.scrollTop-list.clientHeight>2);
   list.addEventListener('scroll',mark);mark()
  };
  return {title,page,nav:nav(page),note:message,bad:errorMsg,center:'',...v,keys:keyText(v.keys)}
 }
 function command(k){
  if(drag||bagCursor.carry)return;
  if(batch){
   if(!batch.review&&['umk-bagPrev','umk-bagNext'].includes(k)){
    bagPage=clamp(bagPage+(k==='umk-bagNext'?1:-1),0,bagPages()-1);
    sound('pack');renderCargo();return
   }
   if(!batch.review&&k.startsWith('umk-pick-')){
    const item=eligibleGoods().find(o=>o.id===Number(k.slice(9)));
    if(!item){status('背包已变化，请重新勾选。',true);renderCargo();return}
    if(!batch.ids.delete(item.id))batch.ids.add(item.id);
    status('已勾选 '+batch.ids.size+' 组 · 仓库不参与');renderCargo()
   }
   return
  }
  if(k==='umk-more'){
   more=more?null:bagCursor.area==='shop'?stock[shopIndex]?.o:selected;
   renderCargo();return
  }
  if(['umk-buy','umk-sell'].includes(k)&&(k==='umk-buy')!==(bagCursor.area==='shop'))switchSide()
 }
 function preflight(cmd,o){
  if(cmd!=='sell'&&Econ.active)Econ.cancelSale();
  if(cmd==='expand'){
   const rows=BH,cost=Econ.gold(market.expansion[BH-6]||0);
   if(cost&&cost<=campGold())U2Trade.confirm({title:'扩充背包',html:row('背包容量',BW*BH+' → '+BW*(BH+1)+' 格')+U2Trade.balance(cost),
    label:'确认扩容',commit:()=>{if(rows===BH&&cost===Econ.gold(market.expansion[BH-6]||0))shopCommand('expand')}});
   return true
  }
  if(cmd==='sell'&&o&&!unsellable(o)&&!rare(o)&&undisplayedLastRelics([o]).length){
   const total=price(o),count=o.count;
   U2Trade.confirm({title:'出售最后一件藏品',html:row(esc(itemName(o))+' ×'+count,fmt(total)+' 金')+warning([o]),
    label:'确认出售',commit:()=>{
     if(o===selected&&count===o.count&&price(o)===total&&sellItem(o)){
      selected=null;status('已出售 '+o.name+' · 金币 +'+fmt(total));saveSoon()
     }else status('库存、售价或存放空间有变化，已保留物品。',true);
     renderCargo()
    }});
   return true
  }
  return false
 }
 return {view,reset,switchSide,command,preflight,move,collapse}
})();
