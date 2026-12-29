'use strict';
// U2-D · The anvil and furnace share inventory and commit logic with smithAction.
const U2Craft=(()=>{
 const esc=v=>U2UI.escape(v);
 const sprite=key=>`<span data-sprite="${esc(key)}"></span>`;
 const nameOf=o=>esc(itemName(o));
 const heading=(title,detail='')=>`<div class="uf-heading"><b>${title}</b><span>${detail}</span></div>`;
 const empty=msg=>`<div class="uf-empty">${msg}</div>`;
 const grade=g=>g.unique?'暗金':tiers[g.grade][0];
 const fmt=n=>Econ.format(n);
 function picker(rows,sel,plan){
  const title=plan?'图纸':'材料';
  const buttons=rows.map(o=>{
   const active=o===sel,short=!plan&&o.count<2;
   return `<button type="button" class="uf-entry" data-work="${o.id}" aria-pressed="${active}">
    ${sprite(o.key)}<span><b style="color:${itemColor(o)}">${nameOf(o)}</b>
    <small>${plan?'':grade(o)+' · '}${U2Forge.source(o)}</small></span>
    <strong class="${short?'uf-warn':''}">×${o.count}</strong></button>`
  }).join('');
  return heading(title,plan?'每次 1 张':'同一组取 2 件')+
   `<div class="uf-scroll uf-list" data-uw-scroll="${plan?'plans':'mats'}" aria-label="${title}">${buttons||empty(plan?'暂无图纸，可向古物商购买或搜索尸骸。':'暂无材料，可拆解闲置装备获取。')}</div>`
 }
 function gear(g){
  return `<div class="uf-gear">
   <div class="uf-display">${sprite(g.key)}<div><b style="color:${itemColor(g)}">${nameOf(g)}</b>
   <small>${grade(g)} · 评分 ${gearScore(g)} · ${gearStat(g)}</small></div></div>
   ${modInfo(g)}${traitText(g.key)}</div>`
 }
 function preview(gt){
  const key=chosenPlan?.key.slice(3),mat=chosenMat;
  const tierTabs=gearTiers.map((t,i)=>{
   const locked=i>unlockedWorldTier;
   return `<button class="u2-btn" data-work="tier-${i}" aria-pressed="${i===smithTier}" ${locked?'disabled':''}>${t.label}${locked?' · 锁定':''}</button>`
  }).join('');
  const pity=smithTier>0&&career.forgePity>=5;
  const odds=mat?(pity?[0,0,0,0,100]:craftOddsFor(mat.grade,smithTier)):null;
  const cells=tiers.map(([name,color],i)=>`<div style="color:${color}">${name}<b>${odds?odds[i]+'%':'—'}</b></div>`).join('');
  let match='';
  if(heritage.has(key)){
   const row=heritage.get(key),matched=affinity(key,mat);
   const affix=affixRow(migratedAffixKey(legacyAffixes[row[4]][1]))[0];
   match=`<div class="uf-match"><b>${matched?'已匹配':'搭配'} ${row[1][1]}</b> · 史诗及以上原生词条锁定「${affix}」</div>`
  }
  return `<div class="uf-preview uf-scroll">
   ${heading('打造预览',unlockedWorldTier<gearTiers.length-1?'随世界阶位解锁':'')}
   <div class="uf-tiers">${tierTabs}</div>
   <div class="uf-product">${key?sprite(key):''}<b>${key?catalog[key][1]:'请选择图纸'}</b>
   <span>${gt.name} · 强化上限 +${gt.maxPlus}</span></div>
   ${heading('品质概率',mat?grade(mat)+' · '+esc(mat.name):'请选择材料')}
   <div class="uf-odds">${cells}</div>
   <div class="uf-terms">
    ${smithTier===0?'Ⅰ 阶最高可出传说，Ⅱ、Ⅲ 阶可出神话。':
     `<b>神话保底 · ${pity?'本次必出神话':career.forgePity+' / 5'}</b>${pity?'':'　连续五次未出神话，下次必出。'}`}
    ${match}
   </div></div>`
 }
 function craft({blueprints,mats,cost,gt,reason}){
  const result=forgeResult;
  const inputs=[];
  if(chosenPlan)inputs.push([chosenPlan.key,1,chosenPlan]);
  if(chosenMat)inputs.push([chosenMat.key,2,chosenMat]);
  if(gt.core)inputs.push([gt.core,1]);
  inputs.push(['coin',cost]);
  const left=`<div class="uf-picker">${picker(blueprints,chosenPlan,true)}${picker(mats,chosenMat,false)}</div>`;
  const center=result?`<div class="uf-scroll">${heading('打造完成','已放入'+U2Forge.source(result))}${gear(result)}${U2Forge.cross()}</div>`:preview(gt);
  const quote=result?`<div class="uf-scroll uf-compare">${heading('成品对比')}${gearCompareHTML(result)}
    <div class="uf-note">继续选材时沿用仍有库存的图纸和材料。</div></div>`:
   `<div class="uf-scroll">${heading('本次消耗',gt.label)}${U2Forge.costs(inputs)}
    <div class="uf-note">${gt.core?'按装备部位，从 '+cfg.affixes.length+' 种词条中随机抽取。':'品质与词条在打造时抽取。'}成品优先放入背包，放不下时存入仓库。</div></div>`;
  const action=result?U2Forge.action('继续选材'):U2Forge.action('打造 · '+fmt(cost)+' 金','apply',!!reason);
  const right=`<div class="uf-rail">${quote}<div class="uf-submit">${reason&&!result?`<span class="uf-warn">${reason}</span>`:''}${action}</div></div>`;
  return {left,center,right}
 }
 function targets({bulkItems,g}){
  return bulkSalvageMode?bulkItems:g?[g]:[]
 }
 function modes(){
  const buttons=bulkSalvageDefs.map(([key,label,desc])=>{
   const n=bulkSalvageList(key).length;
   return `<button class="u2-btn" data-work="bulk-${key}" title="${desc}" aria-pressed="${bulkSalvageMode===key}" ${n?'':'disabled'}>${label} <b>${n}</b></button>`
  }).join('');
  return `<div class="uf-modes">${heading('批量筛选',bulkSalvageMode?U2Forge.action('返回单件','salvage',false,''):'背包和仓库')}
    <div class="uf-filters">${buttons}</div>
    <div class="uf-note">跳过穿戴、锁定、暗金、传说和神话装备。${bulkSalvageMode==='lower'?'仅计入比已穿同部位评分低的装备。':''}</div></div>`
 }
 function loss(items){
  // List every target, including gear on other pages, in the same order as the original source.
  const groups=new Map();
  for(const o of items){
   const src=U2Forge.source(o);
   if(!groups.has(src))groups.set(src,[]);
   groups.get(src).push(o)
  }
  return Array.from(groups,([src,rows])=>
   `<div class="uf-group">${heading(src,rows.length+' 件')}${rows.map(o=>
    `<div class="uf-loss" data-uf-loss="${o.id}">${sprite(o.key)}
     <span style="color:${itemColor(o)}">${grade(o)} · ${nameOf(o)}</span>
     <span>评分 ${gearScore(o)}</span></div>`).join('')}</div>`
  ).join('')
 }
 function rewards(items){
  const {mats,cores,runes,dust,coin}=bulkSalvageTotals(items);
  function row(key,name,n,color='var(--u-ink)'){
   return `<div class="uf-reward">${sprite(key)}<span style="color:${color}">${name}</span><b>+${fmt(n)}</b></div>`
  }
  const counts=new Map();
  for(const key of runes)counts.set(key,(counts.get(key)||0)+1);
  return `<div class="uf-rewards">
   ${row('coin','金币',coin,'var(--u-gold)')}
   ${mats.map(m=>row(m.key,tiers[m.grade][0]+' · '+catalog[m.key][1],m.count,tiers[m.grade][1])).join('')}
   ${dust?row('dust',catalog.dust[1],dust):''}
   ${Object.entries(cores).map(([key,n])=>row(key,catalog[key][1],n)).join('')}
   ${Array.from(counts,([key,n])=>row(key,'退回 · '+(runeDefs[key]?.name||key),n,runeDefs[key]?.color)).join('')}
   </div>`
 }
 function valuation(items){
  if(!Econ.active)return '';
  const sale=items.reduce((n,g)=>n+price(g),0);
  const breakdown=items.map(salvageYield),sum=k=>breakdown.reduce((n,y)=>n+y[k],0);
  const extra=items.some(o=>o.plus>=2||o.runes?.length);
  return `<div class="salvageQuote">
   <div>直接出售<b>${fmt(sale)} 金</b></div>
   <div>拆解基础价值<b>${fmt(sum('budget'))} 金</b></div>
   <small>现金 ${fmt(sum('coinCount'))} ＋ 材料估值 ${fmt(sum('materialGold'))}</small>
   ${extra?'<small>不含退回的强化用石与符文。</small>':''}</div>`
 }
 function salvage(ctx){
  const items=targets(ctx),n=items.length,bulk=!!bulkSalvageMode;
  const name=bulk?bulkSalvageDefs.find(d=>d[0]===bulkSalvageMode)[1]:'单件拆解';
  const center=`<div class="uf-rail">${modes()}<div class="uf-scroll uf-compare">
   ${heading(name,bulk?n+' 件':n?U2Forge.source(ctx.g):'')}
   ${bulk?loss(items):n?gear(ctx.g)+gearCompareHTML(ctx.g):empty('仅可拆解未穿戴、未锁定的闲置装备。')}</div></div>`;
  const action=U2Forge.action(bulk?'核对拆解 · '+n+' 件':'核对拆解','apply',!!ctx.reason||!n);
  const right=`<div class="uf-rail"><div class="uf-scroll">
   ${heading('预计返还',ctx.reason?'':n?'共拆解 '+n+' 件':'')}
   ${n?valuation(items)+rewards(items):empty('选择装备后查看返还。')}</div>
   <div class="uf-submit"><span class="${n?'uf-warn':''}">${ctx.reason||'拆解将永久销毁所选装备。'}</span>${action}</div></div>`;
  return {center,right}
 }
 function review(key,ctx){
  if(smithTab!=='salvage'||key!=='apply'||ctx.reason)return null;
  const items=targets(ctx);
  if(!items.length)return null;
  const n=items.length,bag=items.filter(o=>p.bag.includes(o)).length;
  return {title:`确认拆解 ${n} 件装备？`,label:`拆解 ${n} 件`,
   html:`<div class="uf-review"><div class="uf-warn">背包 ${bag} 件 · 仓库 ${n-bag} 件　拆解后无法恢复。</div>
    <div class="uf-columns"><div>${loss(items)}</div><div>${heading('预计返还')}${rewards(items)}</div></div></div>`}
 }
 function view(ctx){
  return smithTab==='craft'?craft(ctx):salvage(ctx)
 }
 return {view,review}
})();
