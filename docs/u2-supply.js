'use strict';
// Supply previews read live recipes and trade pools. Selecting a row never rolls an item.
const U2Supply=(()=>{
 const esc=v=>U2UI.escape(v),fmt=n=>Econ.format(n),icon=k=>U2Trade.icon(k);
 let picks={};
 function reset(){picks={}}
 function command(key){
  if(!key.startsWith('usv-pick-'))return false;
  picks[modal==='raven'?'raven':alchemyTab]=Number(key.slice(9));
  U2Trade.render(view());return true
 }
 const line=(label,value,cls='')=>'<div class="usv-line '+cls+'"><span>'+label+'</span><b>'+value+'</b></div>';
 const note=(value,cls='')=>'<div class="usv-note '+cls+'">'+value+'</div>';
 const head=(title,subtitle='')=>'<div class="usv-head"><b>'+title+'</b><span>'+subtitle+'</span></div>';
 const submit=(cmd,label,disabled)=>'<button class="u2-btn primary usv-go" type="button" data-do="'+cmd+'"'+(disabled?' disabled':'')+'>'+label+'</button>';
 function choice(item,selected,symbol,title,detail,price,help=''){
  return '<button class="usv-choice" type="button" data-market="usv-pick-'+item.id+'" aria-pressed="'+(item===selected)+'"'+(help?' title="'+esc(help)+'"':'')+'>'+
   symbol+'<span><b>'+esc(title)+'</b><small>'+esc(detail)+'</small></span><strong>'+price+'</strong></button>'
 }
 function hero(symbol,title,sub,detail){
  return '<div class="usv-hero">'+symbol+'<strong>'+esc(title)+'</strong><span>'+esc(sub)+'</span></div>'+
   (detail?'<div class="usv-effect">'+esc(detail)+'</div>':'')
 }
 function recipes(){
  const cat=alchemyTab==='brew'?1:2;
  const rows=DB.all('alchemy_recipe').filter(o=>o.category===cat&&(!tomeToSkill[o.outKey]||npcRebuilt('alchemy'))).map(Econ.feeRow);
  const rec=rows.find(o=>o.id===picks[alchemyTab])||rows[0];
  const short=o=>o.name.split(' · ').at(-1);
  const list=rows.map(o=>choice(o,rec,icon(o.outKey),short(o),tomeToSkill[o.outKey]?'直接购买':'材料 ×'+o.needMats+'　产出 ×'+o.outCount,fmt(o.gold))).join('');
  const left=head('炼金配方','费用 · 金币')+'<div class="usv-list" data-ue-scroll="supply-'+alchemyTab+'">'+list+'</div>';
  const {take,remaining}=alchemyInputs(rec),tome=!!tomeToSkill[rec.outKey];
  const product=catalog[rec.outKey][4]==='material'?tiers[rec.outGrade][0]+' · '+catalog[rec.outKey][1]:short(rec);
  const inStock=[...p.bag,...vault.items].filter(o=>o.key===rec.outKey&&o.grade===rec.outGrade).reduce((n,o)=>n+o.count,0);
  const removed=take.reduce((n,[o,q])=>n+(o.key===rec.outKey&&o.grade===rec.outGrade?q:0),0);
  const center=hero(icon(rec.outKey),product+' ×'+rec.outCount,tome?'技能残卷':cat===1?'战前补给':'素材嬗变',cat===2?'':rec.desc)+
   line('成品持有量',inStock+' → '+(inStock+rec.outCount-removed),'usv-gain')+
   note('优先放入背包，空间不足时存入仓库。');
  const mats=take.map(([o,n])=>'<div class="usv-take">'+icon(o.key)+'<span>'+esc(tiers[o.grade][0]+' · '+o.name)+' ×'+n+
    '<small>'+(p.bag.includes(o)?'背包':'仓库 · 第 '+(1+floor(o.gy/PAGE_ROWS))+' 页')+'</small></span><b>'+o.count+' → '+(o.count-n)+'</b></div>').join('');
  const minimum=rec.minMatGrade?tiers[rec.minMatGrade][0]+'及以上':'任意品质';
  const cost=tome?note('购买残卷无需材料。'):head('扣除材料',minimum+' ×'+rec.needMats)+mats+
   (remaining?note('还缺 '+remaining+' 件'+minimum+'材料','usv-bad'):'');
  const action=tome?'购买残卷':cat===1?'酿造一份':'嬗变一次';
  const right='<div class="usv-cost">'+cost+U2Trade.balance(rec.gold)+'</div>'+submit('alcCraft-'+rec.id,action,remaining||campGold()<rec.gold);
  const tip=tome?'在营地背包中使用残卷，购买不会直接研习。':'先扣除较低品质材料，品质相同时先用背包。锁定的材料不会消耗。';
  return {left,center,right,tip}
 }
 function modifier(){
  const rows=DB.all('potion_mod'),cur=rows.find(o=>o.code===services.potionMod),lv=camp.alchemy||0;
  const m=rows.find(o=>o.id===picks.mod)||cur||rows[0],locked=lv<m.reqAlchemyLv,price=Econ.gold(m.gold);
  const list=rows.map(o=>choice(o,m,icon('bottle'),o.name,cur===o?'生效中':lv<o.reqAlchemyLv?'需工坊 Lv.'+o.reqAlchemyLv:'可调制',fmt(Econ.gold(o.gold)))).join('');
  const center=hero(icon('bottle'),m.name,'血瓶副效',m.desc)+line('当前副效',cur?cur.name:'仅基础回血')+
   (cur&&m!==cur?note(cur.desc):'');
  const right='<div class="usv-cost">'+head('调制条件')+line('炼金工坊','Lv.'+lv+' / 需 Lv.'+m.reqAlchemyLv,locked?'usv-bad':'')+
   (cur===m?note('已调制，饮用血瓶时生效。','usv-gain'):U2Trade.balance(price)+(cur?note('调制后替换「'+esc(cur.name)+'」。'):''))
   +'</div>'+submit('alcMod-'+m.code,cur===m?'当前生效':locked?'工坊等级不足':'调制副效',cur===m||locked||campGold()<price);
  return {left:head('血瓶副效','费用 · 金币')+list,center,right,tip:'一次只保留一种血瓶副效，调制不会消耗血瓶。'}
 }
 function alchemy(){
  const nav=[['brew','药剂与残卷'],['mod','血瓶副效'],['trans','素材嬗变']].map(([key,title])=>{
   const on=alchemyTab===key;
   return '<button type="button" class="u2-tab'+(on?' on':'')+'" data-do="alcTab-'+key+'" aria-pressed="'+on+'">'+title+'</button>'
  }).join('');
  const page=alchemyTab==='mod'?modifier():recipes(),stock=campResourceCounts();
  page.left+='<div class="usv-stock">可用材料 '+stock.mats+'　淬火石 '+stock.dust+'</div>';
  return {title:'炼金师 · 薇拉',nav,...page}
 }
 // Purpose-built pixel silhouettes distinguish sealed goods from actual inventory.
 function sealed(o){
  if(o.kind===3)return icon('bottle');
  const shape={
   box_armor:'<path fill="#815042" d="M7 3h10v3h-2v3h3v3h2v8h-2v2H6v-2H4v-8h2V9h3V6H7z"/><path fill="#cf8e56" d="M8 3h3v3H8zm0 8h2v7H7v-5h1z"/><path fill="#eec679" d="M8 6h8v2H8zM7 8h2v2H7zm9 0h2v3h-2z"/>',
   box_rune:'<path fill="#40515e" d="M8 3h8v18H8z"/><path fill="#799399" d="M9 6h2v12H9z"/><path fill="#dfb26e" d="M7 2h10v3H7zm0 17h10v3H7zM8 11h8v2H8z"/><path fill="#b93849" d="M12 10h4v5h-4z"/>',
   box_weapon:'<path fill="#744133" d="M2 6h20v13H2z"/><path fill="#c47a41" d="M2 6h20v2H2zM2 12h20v1H2z"/><path fill="#dfc382" d="M5 6h2v13H5zm12 0h2v13h-2zM10 10h4v5h-4z"/>',
   box_relic:'<path fill="#514063" d="M5 5h14v3h2v12H3V8h2z"/><path fill="#bf9961" d="M5 5h14v2H5zM3 10h18v2H3zm0 8h18v2H3z"/><path fill="#b2d5cc" d="M10 9h4v5h-4z"/>'
  };
  return '<svg class="usv-seal" aria-hidden="true" viewBox="0 0 24 24" shape-rendering="crispEdges">'+shape[o.code]+'</svg>'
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
  const nav='<span class="usv-market">本批货物　·　'+(half?'首次购买享半价':'首购优惠已使用')+'</span>';
  const left=head('限时黑市','实付 · 金币')+'<div class="usv-list" data-ue-scroll="supply-raven">'+rows.map(r=>{
   const sub=r.potion?'下次远征生效':r.o.name.split('（')[1]?.split('）')[0]||'随机物品';
   const help=r.odds.map(a=>tiers[a.grade][0]+' '+a.pct).join(' / ');
   return choice(r.o,current.o,sealed(r.o),boxName(r.o),sub,r.sold?r.potion?'已饮用':'售罄':fmt(r.cost),help)
  }).join('')+'</div>';
  const intro=potion?'下次远征生效':choices.length?'随机开出一件 · '+tiers[choices[0].grade][0]+'起':'当前世界阶暂无货物';
  const rates=odds.map(({grade,pct})=>line('<span style="color:'+tiers[grade][1]+'">'+tiers[grade][0]+'</span>',pct)).join('');
  const center=hero(sealed(o),boxName(o),intro,potion?o.desc:'')+(rates?head('品质概率',gearTiers[unlockedWorldTier].label+'世界')+rates:'')+
   (potion?note('购买时直接饮下，无法存放。'):note('开出物品优先放入背包，空间不足时存入仓库。'));
  const shortage=!potion&&choices.length&&!sold&&Econ.active&&!economyCanOpenRaven(choices);
  const blocked=sold?(potion?'已饮用':'本批售罄'):!potion&&!choices.length?'当前世界阶无货':shortage?'空间不足':'';
  const stock=potion?line('下次远征',sold?'禁忌已生效':'尚未饮用'):
   line('本批剩余',Math.max(0,limit-(exProfile.cargo.raven?.[o.id]||0))+' / '+limit+' 次');
  const price=half?line('原价',fmt(Econ.gold(o.gold))+' 金')+line('首购减免','−'+fmt(Econ.gold(o.gold)-cost)+' 金','usv-gain'):'';
  const reason=sold?note(potion?'下次远征结束后失效。':exCfg('cargo').ravenAllSold):shortage?note('请先腾出能放下任意候选物的空间。','usv-bad'):'';
  const right='<div class="usv-cost">'+head('交易核对')+stock+(sold?reason:price+U2Trade.balance(cost)+reason)+'</div>'+
   submit('rvBuy-'+o.id,blocked||(potion?'购买并饮下':'购买并开启'),blocked||campGold()<cost);
  return {title:'神秘游商 · 鸦羽',left,center,right,nav,tip:'开箱、调查或讨伐后成功撤离可补货。首购优惠仅一次。'}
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
 return {view,command,buy,reset,raven}
})();
