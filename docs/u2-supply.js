'use strict';
// Previews only. Alchemy and the travelling shop still settle through the existing game commands.
const U2Supply=(()=>{
 const esc=v=>U2UI.escape(v),fmt=n=>Econ.format(n),icon=k=>U2Trade.icon(k);
 let picks={},details='';
 const currentPage=()=>modal==='raven'?'raven':alchemyTab;
 function reset(){picks={};details=''}
 function collapse(){
  if(!details)return false;
  details='';U2Trade.render(view());return true
 }
 function command(key){
  if(key==='usv-detail')details=details?'':currentPage();
  else if(key.startsWith('usv-pick-')){
   picks[currentPage()]=Number(key.slice(9));details=''
  }else return false;
  U2Trade.render(view());return true
 }
 const note=(value,cls='')=>'<div class="usv-note '+cls+'">'+value+'</div>';
 const line=(label,value)=>'<div class="usv-line"><span>'+label+'</span><b>'+value+'</b></div>';
 const hero=title=>'<div class="usv-hero">'+esc(title)+'</div>';
 const effect=desc=>'<div class="usv-effect">'+esc(desc).replace(/\+?\d+%/g,n=>'<strong>'+n+'</strong>').replace('</strong>，','</strong><br>')+'</div>';
 function remainingGold(fee,action){
  const gold=campGold();
  return gold<fee?note('还差 '+fmt(fee-gold)+' 金','usv-bad'):
   '<div class="usv-after">'+action+'后剩余 <b>'+fmt(gold-fee)+'</b></div>'
 }
 function quote({title,body,more,link,cmd,label,fee,blocked}){
  if(!more)details='';
  const expanded=more&&details===currentPage();
  const button='<button class="u2-btn primary usv-go" type="button" data-do="'+cmd+'"'+(blocked||fee>campGold()?' disabled':'')+'>'+
   label+(fee==null?'':' <span>'+icon('coin')+fmt(fee)+'</span>')+'</button>';
  const detail=more?'<button type="button" class="usv-detail" aria-expanded="'+!!expanded+'" data-market="usv-detail">'+
   (expanded?'‹ 返回预览':link+' ›')+'</button>':'';
  return '<div class="usv-quote"><div class="usv-preview">'+hero(title)+'<div class="usv-body'+(expanded?' usv-open':'')+'">'+
   (expanded?more:body)+'</div></div>'+button+detail+'</div>'
 }
 // The visible shelf places the real offer and its price in one touch target.
 const art=k=>U2Trade.art(k);
 function shelf(goods,selected){
  return '<div class="usv-shelf" data-count="'+goods.length+'">'+goods.map(({row,key,name,fee,help,sold,sub},i)=>{
   const cost=sold||fmt(fee)+' 金';
   const label=esc([name,cost,help].filter(Boolean).join(' · '));
   const tag=sub?'<strong class="usv-label">'+esc(sub)+'</strong>':'';
   return '<button class="ue-stock usv-choice'+(sold?' usv-sold':'')+'" data-idx="'+i+'" type="button" data-market="usv-pick-'+row.id+'" '+
    'aria-pressed="'+(row===selected)+'" aria-label="'+label+'" title="'+label+'">'+
    '<span class="ue-piece">'+art(key)+tag+'</span>'+
    '<span class="usv-price">'+(sold||U2Trade.price(fee))+'</span></button>'
  }).join('')+'</div>'
 }
 // The bench separates the products from the action. Pure nearest-button navigation
 // would jump back to the tabs instead of crossing it. Never spend on movement.
 function move(root,dx,dy){
  if(!(dx||dy))return false;
  const slots=[...root.querySelectorAll('.usv-choice')],from=gpState.focusEl;
  if(!slots.length)return false;
  const at=slots.indexOf(from),selected=slots.find(b=>b.getAttribute('aria-pressed')==='true');
  const inspect=b=>{
   U2UI.focus(b);
   if(b!==selected||details)command(b.dataset.market)
   return true
  };
  if(at<0){
   if(!from||(dy>0&&from.closest('.ue-bar'))||(dx<0&&from.closest('.ue-right')))return inspect(selected);
   return false
  }
  const firstRow=Math.ceil(slots.length/2),upper=at<firstRow;
  if(dx<0)return inspect(slots[at>(upper?0:firstRow)?at-1:at]);
  if(dx>0&&at+1<(upper?firstRow:slots.length))return inspect(slots[at+1]);
  if(!dx&&((upper&&dy>0)||(!upper&&dy<0))){
   const row=upper?slots.slice(firstRow):slots.slice(0,firstRow);
   const distance=b=>Math.abs(b.offsetLeft+b.offsetWidth/2-from.offsetLeft-from.offsetWidth/2);
   return inspect(row.reduce((l,r)=>distance(l)<=distance(r)?l:r))
  }
  if(dy<0){U2UI.focus(root.querySelector('.ue-tabs .on')||root.querySelector('.ue-shop'));return true}
  if(from!==selected)return inspect(from);
  U2UI.focus(root.querySelector('.usv-go:enabled,.usv-detail')||from);return true
 }
 function origin(o){return p.bag.includes(o)?'背包':'仓库第 '+(1+floor(o.gy/PAGE_ROWS))+' 页'}
 function bench(take,empty){
  if(!take.length)return '<div class="usv-empty">'+empty+'</div>';
  return '<div class="usv-bench">'+take.map(([o,n])=>
   '<div class="usv-take">'+art(o.key)+'<strong style="color:'+tiers[o.grade][1]+'">'+esc(o.name)+' ×'+n+
   '</strong><small>'+origin(o)+'</small></div>').join('')+'</div>'
 }
 function resources(){
  const stock=campResourceCounts();
  return '可用材料 '+stock.mats+'　淬火石 '+stock.dust
 }
 function recipes(){
  const brew=alchemyTab==='brew';
  const rows=DB.all('alchemy_recipe').filter(o=>o.category===(brew?1:2)&&(!tomeToSkill[o.outKey]||npcRebuilt('alchemy'))).map(Econ.feeRow);
  const rec=rows.find(o=>o.id===picks[alchemyTab])||rows[0];
  const short=o=>o.name.split(' · ').at(-1);
  const {take,remaining}=alchemyInputs(rec),tome=!!tomeToSkill[rec.outKey];
  const product=catalog[rec.outKey][4]==='material'?tiers[rec.outGrade][0]+' · '+catalog[rec.outKey][1]:short(rec);
  const inStock=[...p.bag,...vault.items].filter(o=>o.key===rec.outKey&&o.grade===rec.outGrade).reduce((n,o)=>n+o.count,0);
  const removed=take.reduce((n,[o,q])=>n+(o.key===rec.outKey&&o.grade===rec.outGrade?q:0),0);
  const minimum=rec.minMatGrade?tiers[rec.minMatGrade][0]+'及以上':'任意品质';
  const left=shelf(rows.map(o=>({row:o,key:o.outKey,name:short(o),fee:o.gold,
   sub:!brew?short(o):'',help:tomeToSkill[o.outKey]?'直接购买':'材料 ×'+o.needMats+'　产出 ×'+o.outCount})),rec)+
   bench(take,tome?'直接购买，无需扣料':'等待备料');
  const shortage=remaining?note('还缺 '+remaining+' 件'+minimum+'材料','usv-bad'):'';
  const action=tome?'购买':brew?'酿造':'嬗变';
  const cost=tome?'在营地背包中使用残卷。':'消耗 '+rec.needMats+' 份材料';
  const body=(brew?effect(rec.desc)+note(cost):note('消耗 '+rec.needMats+' 份'+minimum+'材料')+note('成品持有量　'+inStock+' → '+(inStock+rec.outCount-removed)))+
   shortage+remainingGold(rec.gold,action);
  const materials=take.map(([o,n])=>line(esc(tiers[o.grade][0]+' · '+o.name)+' ×'+n+'　'+origin(o),o.count+' → '+(o.count-n))).join('');
  const more=(tome?'':line(minimum+'材料 ×'+rec.needMats,resources())+materials+shortage)+
   line('成品持有量',inStock+' → '+(inStock+rec.outCount-removed))+note('优先放入背包，空间不足时存入仓库。')+U2Trade.balance(rec.gold);
  const right=quote({title:product+' ×'+rec.outCount,body,more,link:tome?'付款明细':'扣料明细',
   cmd:'alcCraft-'+rec.id,label:tome?'购买残卷':brew?'酿造一份':'嬗变一次',fee:rec.gold,blocked:remaining});
  const tip=tome?'在营地背包中使用残卷，购买不会直接研习。':'先扣除较低品质材料，品质相同时先用背包。锁定的材料不会消耗。';
  return {left,right,tip}
 }
 function modifier(){
  const rows=DB.all('potion_mod'),cur=rows.find(o=>o.code===services.potionMod),lv=camp.alchemy||0;
  const m=rows.find(o=>o.id===picks.mod)||cur||rows[0],locked=lv<m.reqAlchemyLv,price=Econ.gold(m.gold);
  const left=shelf(rows.map(o=>({row:o,key:'bottle',name:o.name,sub:o.name,fee:Econ.gold(o.gold),
   help:cur===o?'生效中':lv<o.reqAlchemyLv?'需工坊 Lv.'+o.reqAlchemyLv:'可调制'})),m)+
   '<div class="usv-empty">当前副效　'+(cur?esc(cur.name):'仅基础回血')+'</div>';
  const body=effect(m.desc)+note('工坊 Lv.'+lv+'　需要 Lv.'+m.reqAlchemyLv,locked?'usv-bad':'')+
   (cur===m?note('已调制，饮用血瓶时生效。','usv-gain'):(cur?note('调制后替换「'+esc(cur.name)+'」。'):'')+remainingGold(price,'调制'));
  const more=cur===m?'':(cur?line('当前副效',esc(cur.name))+note(esc(cur.desc)):'')+U2Trade.balance(price);
  const right=quote({title:m.name,body,more,link:'调制明细',cmd:'alcMod-'+m.code,fee:cur===m?null:price,
   label:cur===m?'当前生效':locked?'等级不足':'调制副效',blocked:cur===m||locked});
  return {left,right,tip:'一次只保留一种血瓶副效，调制不会消耗血瓶。'}
 }
 function alchemy(){
  if(details!==alchemyTab)details='';
  const nav=[['brew','药剂与残卷'],['mod','血瓶副效'],['trans','素材嬗变']].map(([key,title])=>{
   const on=alchemyTab===key;
   return '<button type="button" class="u2-tab'+(on?' on':'')+'" data-do="alcTab-'+key+'" aria-pressed="'+on+'">'+title+'</button>'
  }).join('');
  return {title:'薇拉的炼金室',scene:'alchemy',page:alchemyTab,nav,center:'',...(alchemyTab==='mod'?modifier():recipes())}
 }
 const boxName=o=>o.name.split('（')[0];
 function offer(o){
  const potion=o.kind===3,choices=potion?[]:exCargoRavenChoices(o),total=choices.reduce((a,c)=>a+c.weight,0);
  const odds=choices.map(c=>({grade:c.grade,pct:(100*c.weight/total).toFixed(2)+'%'}));
  return {o,potion,choices,odds,cost:ravenCost(o),sold:potion?services.tabooRun:exCargoRavenSold(o)}
 }
 function raven(){
  const rows=DB.all('raven_offer').map(offer),current=rows.find(r=>r.o.id===picks.raven)||rows[0];
  const {o,potion,choices,odds,sold,cost}=current,half=!story.ravenHalfUsed,limit=exCfg('cargo').raven.limit;
  const nav='<span class="usv-market">本次到访　'+(half?'首购半价':'首购优惠已使用')+'</span>';
  const kind=o=>o.name.split('（')[1]?.split('）')[0]||'随机物品';
  // Never roll a reward in the view. Prices, unopened odds and stock come from the same offer.
  const left=shelf(rows.map(r=>({row:r.o,key:r.o.code,name:boxName(r.o),fee:r.cost,sold:r.sold?(r.potion?'已饮用':'售罄'):'',
   help:r.potion?'下次远征生效':kind(r.o)+'　'+r.odds.map(a=>tiers[a.grade][0]+' '+a.pct).join(' / ')})),o);
  const shortage=!potion&&choices.length&&!sold&&Econ.active&&!economyCanOpenRaven(choices);
  const blocked=sold?(potion?'已饮用':'本批售罄'):!potion&&!choices.length?'当前世界阶无货':shortage?'空间不足':'';
  const remaining=Math.max(0,limit-(exProfile.cargo.raven?.[o.id]||0));
  const stock=potion?note(sold?'下次远征已生效':'购买时直接饮下，无法存放。'):
   note(kind(o)+' ×1　·　剩余 '+remaining+' / '+limit+' 次');
  const rates=odds.length?'<div class="usv-odds">'+odds.map(({grade,pct})=>
   '<span style="color:'+tiers[grade][1]+'">'+tiers[grade][0]+'<b>'+pct.replace('.00%','%')+'</b></span>').join('')+'</div>':'';
  const price=half?note('原价 <s>'+fmt(Econ.gold(o.gold))+'</s>','usv-original'):'';
  const reason=sold?note(potion?'下次远征结束后失效。':esc(exCfg('cargo').ravenAllSold)):shortage?note('请先腾出能放下任意候选物的空间。','usv-bad'):'';
  const body=stock+(potion?note(esc(o.desc),'usv-bad'):rates)+reason+(sold?'':price+remainingGold(cost,'购买'));
  const more=sold?'':(potion?note(esc(o.desc),'usv-bad'):note(gearTiers[unlockedWorldTier].label+'世界 · 开出物品优先放入背包，空间不足时存入仓库。'))+
   (half?line('原价',fmt(Econ.gold(o.gold))+' 金')+line('首购减免','−'+fmt(Econ.gold(o.gold)-cost)+' 金'):'')+U2Trade.balance(cost);
  const right=quote({title:boxName(o),body,more,link:'付款明细',cmd:'rvBuy-'+o.id,
   label:blocked||(potion?'购买并饮下':'购买并开启'),fee:blocked?null:cost,blocked});
  return {title:'鸦羽的黑市',scene:'raven',left,right,center:'',nav,tip:'开箱、调查或讨伐后成功撤离可补货。首购优惠仅一次。'}
 }
 function buy(id){
  const o=DB.get('raven_offer',id);
  if(!o||!home||modal!=='raven')return;
  if(o.kind!==3)return buyRavenOffer(id);
  if(services.tabooRun)return;
  const cost=ravenCost(o);
  U2Trade.confirm({title:'饮下'+o.name+'？',html:note(esc(o.desc),'usv-bad')+U2Trade.balance(cost),label:'购买并饮下',
   commit:()=>{
    if(modal!=='raven'||!home)return;
    if(cost!==ravenCost(o)||services.tabooRun){U2Trade.render(view());return}
    buyRavenOffer(id)
   }})
 }
 const view=()=>modal==='raven'?raven():alchemy();
 return {view,command,buy,reset,raven,collapse,move}
})();
