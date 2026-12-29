'use strict';
// Direction is derived from the existing bag cursor. Switching never submits a sale or purchase.
const U2Merchant=(()=>{
 const esc=v=>U2UI.escape(v),fmt=n=>Econ.format(n),icon=k=>U2Trade.icon(k);
 const head=(name,sub='')=>'<div class="umk-head"><b>'+name+'</b><span>'+sub+'</span></div>';
 const row=(label,value,cls='')=>'<div class="umk-line '+cls+'"><span>'+label+'</span><b>'+value+'</b></div>';
 const tip=(s,cls='')=>'<div class="umk-hint '+cls+'">'+s+'</div>';
 const btn=(cmd,label,disabled=false,cls='',kind='cmd')=>'<button type="button" class="u2-btn '+cls+'" data-'+kind+'="'+cmd+'"'+(disabled?' disabled':'')+'>'+label+'</button>';
 const name=o=>'<b style="color:'+itemColor(o)+'">'+esc(itemName(o))+'</b>';
 const title='商人 · 绫';
 let last=null,sellCell=null,reviewing=false;
 function reset(){last=sellCell=null;reviewing=false}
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
 function detail(o){
  const gear=o.kind==='gear',sub=(o.unique?'暗金':tiers[o.grade][0])+' · '+esc(itemClass(o))+' · '+o.w+' × '+o.h+' 格';
  const desc=describe(o),origin=originText(o.key);
  let weapon='';
  if(gear&&!o.type){
   const k=family(o.key),w=weaponFamilies[k],spec=weaponSpec(o.key);
   const rate=stat('speed')-itemAffixVal(p.gear[0],'speed')+itemAffixVal(o,'speed'),branch=weaponBranch(k);
   weapon=tip(!weaponAvailable(o.key)?esc(weaponLockHint):w?esc(w.name+' Lv.'+weaponLevel(k)+' · '+branch+' '+w['branch'+branch+'Name'])+'<br>'+esc(w.hookDesc):'')+
    tip('轻击 '+weaponRate(spec,rate)+' 次/秒　首击 '+(spec.moves[0][2]/10)+' 米<br>'+esc(spec.tech[3])+'　'+reachLabel(weaponMove(o.key,3)))
  }
  return '<div class="umk-detail uf-compare" data-ue-scroll="detail-'+o.id+'"><div class="umk-hero">'+icon(o.key)+
   '<div>'+name(o)+(o.count>1?' ×'+o.count:'')+'</div><small>'+sub+'</small></div>'+
   '<div class="umk-desc">'+keyText(desc||'')+'</div>'+weapon+(origin?tip('产地 · '+esc(origin)):'')+(gear?gearCompareHTML(o):'')+'</div>'
 }
 function buy(){
  const slots=stock.map(({o,cost,sold},i)=>{
   const qty=o.count>1?' ×'+o.count:'',meta=o.kind==='gear'?'评分 '+gearScore(o)+(isBetterGear(o)?' · 提升':''):i<2?'常备':'限购 1 组';
   return '<button type="button" data-cmd="stock-'+i+'" class="umk-slot'+(i===shopIndex?' kbFocus':'')+'" aria-pressed="'+(i===shopIndex)+'">'+icon(o.key)+
    '<span>'+name(o)+qty+'<small>'+meta+'</small></span><span class="'+(sold?'umk-muted':'umk-price')+'">'+(sold?'售罄':fmt(shopPrice(cost,o))+' 金')+'</span></button>'
  }).join('');
  const {o,cost,sold}=stock[shopIndex],fee=shopPrice(cost,o);
  const owned=p.bag.filter(x=>x.key===o.key&&x.grade===o.grade&&(x.tier||0)===(o.tier||0)).reduce((n,x)=>n+x.count,0);
  const left=head('今日货架','回营补货')+'<div class="umk-list" data-ue-scroll="stock">'+slots+'</div>';
  const center=detail(o)+'<div class="umk-bottom">'+row('整组回收价',fmt(price(o))+' 金')+'</div>';
  const receipt=head('买入核对',shopIndex<2?'常备 · 不限购':'本次回营限购 1 组')+row('放入背包',esc(o.name)+' ×'+o.count)+
   row('背包已有',owned+' 件')+row('背包占用',space())+
   '<div class="umk-rule"></div>'+(sold?tip('本组已售罄，下次回营时补货。'):
   (fee<cost?row('原价',fmt(cost)+' 金')+row('图鉴减免','−'+fmt(cost-fee)+' 金','umk-gain'):'')+U2Trade.balance(fee));
  const right='<div class="umk-quote">'+receipt+'</div><div class="umk-end">'+expand()+
   btn('purchase',sold?'已售罄':'买入'+esc(o.name)+(o.count>1?' ×'+o.count:''),sold||fee>campGold(),'primary')+'</div>';
  return {left,center,right,tip:'购买的物品放入背包，放不下时不扣款。',keys:'↑ ↓ 选货　F 买入　Tab 售出　Esc 返回',pad:'A 买入　LB / RB 售出　→ 更多'}
 }
 const rare=o=>Econ.active&&(Econ.special(o.key)||o.runes?.length);
 const unsellable=o=>!o?'请选择背包物品':!o.known?'尚未鉴定':o.kind==='currency'?'金币不可出售':o.kind==='escort'?'任务物品不可出售':Econ.mercy(o)?'救济装备不可出售':o.locked?'已锁定，解锁后可出售':'';
 function warning(items){
  const keys=undisplayedLastRelics(items);
  return keys.length?tip('未陈列的最后一件 · '+keys.map(k=>esc(catalog[k][1])).join('、')+'。售出后需重新收集才能陈列。','umk-warn'):''
 }
 function gain(n){
  return '<div class="umk-rule"></div>'+row('获得','+'+fmt(n)+' 金','umk-gain')+row('可用金币',fmt(campGold())+' → '+fmt(campGold()+n))
 }
 function sell(){
  const o=selected,carry=bagCursor.carry,reason=unsellable(o);
  const left=head('随行背包',space()+pageBarHTML('bag',bagPage,bagPages()))+gridHTML(p.bag,BW,BH,'bagGrid')+
   '<div class="umk-tools">'+btn('sort','一键整理',!!carry)+btn('turn','转向',!!carry||!o||o.w===o.h)+btn('batch','批量出售',!!carry||!eligibleGoods().length)+'</div>';
  let actions='',quote='',submit='';
  if(o){
   if(o.kind==='gear')actions+=btn('equip','穿戴装备',!!carry);
   if(o.kind==='potion')actions+=btn('consume','补充血瓶',!!carry);
   if(o.kind==='tome')actions+=btn('consume','研习技能',!!carry);
   if(o.kind!=='currency')actions+=btn('toggleLock',o.locked?'解锁':'锁定',!!carry);
   if(!['currency','escort'].includes(o.kind)&&!Econ.mercy(o)){
    const value=price(o),premium=Econ.active?Econ.quoteItem(o).premium:0;
    quote=row('来自背包',esc(itemName(o)))+row('整组数量',o.count+' 件')+row('每格价值',fmt(round(value/(o.w*o.h)))+' 金')+
     (premium?row('含套组加成','+'+fmt(premium)+' 金','umk-gain'):'')+gain(value)+warning([o]);
    if(rare(o))quote+=tip(o.runes?.length?'镶嵌符文将一并售出，建议先卸下。5 秒内再次点击才会成交。':'特殊珍品需在 5 秒内再次点击确认出售。','umk-warn');
    submit=btn('sell','售出'+esc(o.name)+' ×'+o.count,!!reason||!!carry,'primary')
   }
  }
  const center=(o?detail(o):'<div class="umk-blank">选中背包内的物品查看详情</div>')+(actions?'<div class="umk-tools">'+actions+'</div>':'');
  const right='<div class="umk-quote">'+head('售出核对','仅限背包')+quote+(reason?tip(reason,'umk-warn'):'')+'</div>'+
   '<div class="umk-end">'+(carry?tip('请先放下物品。'):submit||tip('仓库与保险匣中的物品不会被出售。'))+'</div>';
  return {left,center,right,tip:'整组出售，双击装备可穿戴。',keys:'F 售出　空格 抓取　Tab 买入　Esc 返回',pad:'X 售出　A 抓取　L3 锁定　右移出格查看更多'}
 }
 const groups=[['common','普通'],['fine','精良'],['relic','收藏品'],['gear','装备'],['material','材料'],['potion','补给'],['plan','图纸'],['temper','淬火石'],['return','卷轴']];
 function bulk(){
  const {goods,total,count}=saleSummary(),all=eligibleGoods(),check=batch.review;
  const rows=all.map(o=>{
   const on=batch.ids.has(o.id);
   return '<button type="button" class="umk-slot" data-market="umk-pick-'+o.id+'" aria-pressed="'+on+'">'+icon(o.key)+
    '<span>'+name(o)+' ×'+o.count+'<small>背包 · 第 '+(floor(o.gy/PAGE_ROWS)+1)+' 页　'+fmt(price(o))+' 金</small></span><span class="umk-tick">'+(on?'已选':'选择')+'</span></button>'
  }).join('');
  const left=check?'':head('随行背包',all.length+' 组可卖')+'<div class="umk-list" data-ue-scroll="eligible">'+(rows||tip('暂无可批卖的物品。'))+'</div>';
  const lines=goods.map(o=>'<div class="umk-entry">'+icon(o.key)+'<span>'+name(o)+' ×'+o.count+'</span><b>'+fmt(price(o))+' 金</b></div>').join('');
  const center=head('本次出售',goods.length+' 组 · '+count+' 件')+'<div class="umk-list" data-ue-scroll="receipt">'+(lines||tip('点左侧物品逐组勾选，或从右侧按类别加选。再次点选可移出清单。'))+'</div>';
  const filters='<div class="umk-filter">'+groups.map(([k,t])=>btn('mark-'+k,t,!all.some(o=>matchesSale(o,k)))).join('')+
   btn('mark-all','全部加选',!all.length)+btn('clearMarks','清空选择',!goods.length)+'</div>';
  const right='<div class="umk-quote">'+head(check?'出售核对':'按类别加选')+(check?row('仅限背包',goods.length+' 组 · '+count+' 件')+
   tip('仓库、保险匣与已穿戴装备不参与。')+warning(goods):filters+warning(goods))+
   (check?'':tip('锁定物、金币、救济装备、特殊珍品、已镶符文装备和任务物品均跳过。'))+'</div>'+
   '<div class="umk-end">'+gain(total)+btn('review',check?'确认出售 '+count+' 件':'核对清单',!goods.length,'primary')+
    (check?tip('整组出售后无法撤销。','umk-warn'):'')+'</div>';
  const focus=check&&!reviewing?'[data-cmd=batchBack]':null;reviewing=check;
  return {left,center,right,focus,tip:check?'核对数量和售价，确认后无法撤销。':'仅勾选背包物品，仓库不参与。',keys:'方向键 选物　Enter 确认　Esc 返回',pad:'A 选择　B 返回'}
 }
 function view(){
  const page=batch?(batch.review?'verify':'bulk'):bagCursor.area==='shop'?'buy':'sell';
  if(last!==selected||batch||selected?.locked){
   if(Econ.active)Econ.cancelSale();
   last=selected
  }
  if(!batch)reviewing=false;
  const v=batch?bulk():page==='buy'?buy():sell();
  return {title,page,nav:nav(page),note:message,bad:errorMsg,...v,keys:keyText(v.keys)}
 }
 function command(k){
  if(drag||bagCursor.carry)return;
  if(batch){
   if(!batch.review&&k.startsWith('umk-pick-')){
    const item=eligibleGoods().find(o=>o.id===Number(k.slice(9)));
    if(!item){status('背包已变化，请重新勾选。',true);renderCargo();return}
    if(!batch.ids.delete(item.id))batch.ids.add(item.id);
    status('已勾选 '+batch.ids.size+' 组 · 仓库不参与');renderCargo()
   }
   return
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
 return {view,reset,switchSide,command,preflight}
})();
