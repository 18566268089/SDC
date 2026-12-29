'use strict';
// U1-B §09. Preview deterministic changes on a copy. Only smithAction rolls a breakthrough or a new affix.
const U2Temper=(()=>{
 const stat=s=>gmEsc(s).replace(/[%％]$/,'');
 const value=(key,n)=>(negAffixes.has(key)?'−':'+')+(flatAffixes.has(key)?round(n):Number((n*100).toFixed(1))+'%');
 const main=o=>isFlatGear(o.type)?o.val:pct(o.val);
 const mark=m=>m.stars?'<span class="ut-stars" aria-label="突破 '+m.stars+' 次">'+'★'.repeat(m.stars)+'</span>':'';
 const quality=m=>m.roll>=1.10?'<span class="ut-gem" title="高品质词条">◆</span> ':'';
 const title=o=>gmEsc(o.name)+' +'+(o.plus||0);
 const row=(name,num,tail='',cls='')=>'<div class="ut-line '+cls+'"><span>'+name+'</span><b>'+num+'</b>'+tail+'</div>';
 const fixed='<span class="ut-flag">固定</span>';
 const mutable=i=>i===1||i===2;
 const resetCost=()=>Econ.gold(market.temperCost);
 const mythCost=()=>Econ.gold(72);
 function next(g){
  if((g.plus||0)>=gearMaxPlus(g))return null;
  const o={...g};
  setTemper(o,(g.plus||0)+1);
  if(o.plus===6&&g.grade===3&&g.sockets<2)o.sockets=2;
  return o
 }
 function delta(a,b,up){
  if(a===b)return b;
  return '<span class="ut-old">'+a+' → </span><span class="'+(up?'ut-up':'ut-down')+'">'+b+(up?' ↑':' ↓')+'</span>'
 }
 function flag(i,canLock,label){
  if(!mutable(i))return fixed;
  const held=reforgeLocks.has(i);
  if(!held&&(!canLock||reforgeLocks.size))return '<span class="ut-flag ut-roll">将重洗</span>';
  const lock='<svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 8H16V18H4Z M6 8V6A4 4 0 0 1 14 6V8M10 11V15"/></svg>';
  return '<button class="u2-btn ut-flag" data-work="lock-'+i+'" aria-label="保留'+label+'" aria-pressed="'+held+'">'+(held?lock+'已保留':'保留')+'</button>'
 }
 function affix(m,i,before,wash,canLock){
  const name=(i?'':'原生 · ')+stat(m.name),v=value(m.key,m.value),tail=wash?flag(i,canLock,name):'';
  const changed=before&&before.key!==m.key;
  if(changed){
   return row('<span class="ut-was">'+stat(before.name)+' '+value(before.key,before.value)+' →</span>'+name,
     quality(m)+v+mark(m),tail,'ut-changed')
  }
  const diff=before&&before.value!==m.value;
  return row(name,quality(m)+(diff?delta(value(m.key,before.value),v,m.value>before.value):v)+mark(m),tail,
   (i?'':'ut-native ')+(diff?'ut-changed':''))
 }
 function feedback(g,previous,preview,wash,mods){
  if(wash){
   if(mods.length<=1)return '原生词条固定，暂无可洗练词条';
   return (mods.length>=3?'最多保留一条':'仅一条可洗练，无法保留')+' · 重洗保留该位置的星数'
  }
  if(previous){
   if(g.plus===0)return '已重置至 +0 · 突破星已清除';
   const old=gearMods(previous);
   const up=mods.find((m,i)=>m.stars>(old[i]?.stars||0));
   if(up)return '突破成功 · '+stat(up.name)+'提升';
   return '强化成功 · 当前 +'+g.plus
  }
  if(!preview)return '已达本阶强化上限 +'+gearMaxPlus(g);
  const milestone=[3,6,9].find(n=>n>=preview.plus&&n<=gearMaxPlus(g));
  if(!milestone||!mods.length)return '本阶强化上限 +'+gearMaxPlus(g);
  return '+'+milestone+' 突破 · 随机提升一条已有词条'
 }
 function details({g,previous},wash,preview){
  const mods=gearMods(g),old=gearMods(previous),imp=gearImplicits[g.key];
  const from=previous||g,to=previous?g:preview||g;
  const who=(g.unique?'暗金':tiers[g.grade][0])+' · '+gearTiers[g.tier||0].label+' · '+U2Forge.source(g);
  let lines=row(stat(cfg.gear[g.type][1]),delta(main(from),main(to),to.val>from.val),'','ut-main');
  if(from.sockets||to.sockets)lines+=row('符文孔',delta(from.sockets||0,to.sockets||0,true));
  if(imp)lines+=row('固有 · '+stat(affixRow(imp.key)?.[0]||imp.key),value(imp.key,imp.val),wash?fixed:'');
  const changes=mods.map((m,i)=>affix(m,i,old[i],wash,mods.length>=3)).join('');
  const myth=showAdvancedGear()&&mythicMods[g.mythicMod];
  const last=previous&&mythicMods[previous.mythicMod];
  let extra='';
  if(myth)extra+='<div><b>神话 · '+(last&&last!==myth?'<span class="ut-old">'+last.name+' → </span>':'')+myth.name+'</b>　'+myth.desc+'</div>';
  if(g.runes?.length)extra+=runeSummaryHTML(g);
  const effect=traitText(g.key);
  if(effect)extra+='<div>'+effect+'</div>';
  return '<div class="ut-details" data-uw-scroll="stats-'+g.id+'">'+
   '<div class="ut-hero"><div class="ut-icon'+(g.type===0?' ut-weapon':'')+'"><span data-sprite="'+g.key+'"></span></div>'+
   '<strong style="color:'+itemColor(g)+'">'+title(g)+'</strong><div>'+who+' · 评分 '+gearScore(g)+'</div></div>'+
   '<div class="ut-stats">'+lines+'</div>'+
   (changes?'<div class="ut-stats">'+changes+'</div>':'')+
   '<div class="ut-info">'+feedback(g,previous,preview,wash,mods)+'</div>'+
   (extra?'<div class="ut-extra">'+extra+'</div>':'')+
   '</div>'+U2Forge.cross()
 }
 function quote(ctx,wash){
  const {dust,coreKey,coreNeed,reforgeDust,reforgeCore,reforgeCoreNeed,cost}=ctx;
  const items=wash?[['dust',reforgeDust],[reforgeCore,reforgeCoreNeed]]:[['dust',dust],[coreKey,coreNeed]];
  return U2Forge.costs([...items.filter(([,n])=>n),['coin',cost]])
 }
 function secondary(ctx,wash){
  const {g,total,coreCount}=ctx;
  if(wash?g.grade!==4:!g.plus)return '';
  const key=wash?coreFor(g):'dust',cost=wash?mythCost():resetCost();
  const disabled=campGold()<cost||(wash?!coreCount(key):total<1);
  return '<div class="ut-other">'+U2Forge.action(wash?'神话重铸':'重置至 +0',wash?'rerollMythic':'resetTemper',disabled,'ut-minor')+
   '<span>'+catalog[key][1]+' ×1 · '+Econ.format(cost)+' 金币</span></div>'
 }
 function offer(ctx,wash,preview){
  const {g,previous,reason,reforgeGold,reforgeDust}=ctx;
  const available=wash?gearMods(g).length>1:!!preview;
  let hint='';
  if(wash&&reforgeLocks.size){
   const base=workCost(0);
   hint='含保留加价 · 淬火石 +'+(reforgeDust-base.reforgeDust)+'<br>金币 +'+Econ.format(reforgeGold-base.reforgeGold)
  }else if(wash&&available)hint='未保留的可洗练词条将全部重洗';
  else if(preview){
   const milestone=[3,6,9].includes(preview.plus)&&gearMods(g).length;
   if(previous)hint='下一级 · '+stat(cfg.gear[g.type][1])+' '+main(preview)+(preview.sockets>g.sockets?' · 开启第二孔':'');
   if(milestone)hint+=(hint?'<br>':'')+'随机一条词条获得 1 星 · 基值 +25%';
   else if(!previous)hint='下一级评分约 '+gearScore(preview)+' · 本阶上限 +'+ctx.maxP
  }
  const label=wash?'核对洗练':preview?'强化至 +'+preview.plus:'已达上限';
  return '<div class="ut-quote" data-uw-scroll="price-'+g.id+'"><div class="ut-heading">'+(previous?'下次消耗':'本次消耗')+'</div>'+
   (available?quote(ctx,wash):'<div class="ut-info">'+reason+'</div>')+
   (hint?'<div class="ut-hint">'+hint+'</div>':'')+'</div>'+
   '<div class="ut-actions">'+U2Forge.action(label,'apply',!!reason)+secondary(ctx,wash)+'</div>'
 }
 function review(key,ctx){
  const {g}=ctx;
  if(!g)return null;
  const heading='<div class="ut-review-title">'+title(g)+' · '+U2Forge.source(g)+'</div>';
  if(key==='resetTemper'&&smithTab==='temper'&&g.plus){
   return {title:'重置强化',html:heading+'强化等级 +'+g.plus+' → +0，清除全部突破星。符文和孔位保留。'+
    U2Forge.costs([['dust',1],['coin',resetCost()]]),label:'确认重置'}
  }
  if(key==='rerollMythic'&&smithTab==='reforge'&&g.grade===4){
   const myth=showAdvancedGear()&&mythicMods[g.mythicMod];
   return {title:'神话重铸',html:heading+'随机替换神话词条'+(myth?'「'+myth.name+'」':'')+'，普通词条不变。结果直接生效。'+
    U2Forge.costs([[coreFor(g),1],['coin',mythCost()]]),label:'确认重铸'}
  }
  if(key!=='apply'||smithTab!=='reforge'||ctx.reason)return null;
  const keep=[],reroll=[];
  gearMods(g).forEach((m,i)=>{
   if(mutable(i))(reforgeLocks.has(i)?keep:reroll).push(stat(m.name)+' '+value(m.key,m.value)+mark(m))
  });
  return {title:'核对洗练',html:heading+
   '<div>保留　'+(keep.join('、')||'无手动保留')+'</div><div>重洗　'+reroll.join('、')+'</div>'+
   '<div class="ut-risk">结果直接生效，无法退回旧词条。突破星留在原位置。</div>'+
   quote(ctx,true),label:'确认洗练'}
 }
 function view(ctx){
  const wash=smithTab==='reforge';
  if(!ctx.g)return {center:'<div class="ut-info">'+ctx.reason+'</div>',right:''};
  const preview=wash?null:next(ctx.g);
  return {center:details(ctx,wash,preview),right:offer(ctx,wash,preview)}
 }
 return {view,review}
})();
