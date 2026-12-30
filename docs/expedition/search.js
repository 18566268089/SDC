// Classic script. The live search cursor is deliberately transient. All durable
// state (original order, locked rolls, elapsed time) travels with the container.
'use strict';
let exSearchState=null,exSearchLuck,exSearchGlow=0,exHoveredBox=null;
function exSearchRestore(raw){
 exSearchStop();exSearchGlow=0;exHoveredBox=null;
 exSearchLuck=raw||{credit:0,epic:0,legend:0,claims:{}}
}
function exSearchLeave(carry=false){
 exSearchStop();
 if(!exSearchLuck)return;
 const s=exSearchLuck,retained=new Map();
 if(carry)for(const o of exItems())for(const lot of o.exLots||[])retained.set(lot.id,(retained.get(lot.id)||0)+lot.n);
 for(const [id,c] of Object.entries(s.claims)){
  const n=c.shown&&min(c.n,retained.get(+id)||0);
  if(n){
   s.credit+=c.held*(1-n/c.n);
   c.held*=n/c.n;c.n=n;continue
  }
  s.credit+=c.held;
  if(!c.shown){s.epic+=c.epic;s.legend+=c.legend}
  delete s.claims[id]
 }
}
// Consume provenance in exactly the same order as a split, sale or use.
// The remaining cost was set aside at roll time. Never debit newer earnings.
function exSearchPaid(o,count=o.count){
 if(!exSearchLuck||count<=0)return;
 for(const lot of o.exLots||[{id:o.id,n:o.count}]){
  const c=exSearchLuck.claims[lot.id],n=min(count,lot.n);
  if(c?.shown){
   if(n>=c.n)delete exSearchLuck.claims[lot.id];
   else{c.held*=1-n/c.n;c.n-=n}
  }
  count-=n;if(count<=0)break
 }
}
function exSearchDiscover(box,o){
 const s=exSearchLuck,c=s.claims[o.id],cfg=exCfg('search'),slot=box.exSearch.slots[o.id];
 const found=o.key===EX_EMBER_HEART_KEY&&exHeartDiscovered(o);
 if(slot.treasure)exLootMark(o.id,'seen');
 if(found)exHeartReveal(box,o);
 if(!slot.earn)return;
 if(c){
  c.shown=true;c.held*=1-cfg.firstShare;c.epic=c.legend=0;
  if(!c.held)delete s.claims[o.id]
 }
 if(slot.epic&&o.grade<2)s.epic++;
 if(slot.legend&&o.grade<3)s.legend++;
 const total=s.credit+Object.values(s.claims).reduce((n,q)=>n+q.held,0);
 s.credit+=max(0,min(cfg.cap-total,cfg.gain/(1+total/cfg.cap)))
}
function exSearchMatches(k,o){
 const [,,w,h]=catalog[k];
 return w===o.w&&h===o.h||w===o.h&&h===o.w
}
// Grade floors fold lower weight into the lowest eligible grade. Redistributing
// missing shapes may never increase the red cap or create a hard mythic roll.
function exSearchGrade(size,legal,slot,shapeOdds){
 const cfg=exCfg('search'),s=exSearchLuck;
 slot.epic=legal[2];slot.legend=legal[3];
 const base=boxWeights[size].slice(),low=boxGradeFloor(size,worldTier);
 base[2]*=1+cfg.soft*min(s.epic,cfg.epic);
 base[3]*=1+cfg.soft*min(s.legend,cfg.legend);
 const luck=calcLuckState().effectiveLuck*(1+cfg.boost*s.credit);
 const row=lootWeights(base,boxRedCap(size),luck);
 if(worldTier>0&&legal[4]&&Math.random()<row[4])return 4;
 if(slot.legend&&s.legend>=cfg.legend)return 3;
 const floorGrade=slot.epic&&s.epic>=cfg.epic?max(low,2):low;
 const weights=row.slice(0,4);
 for(let i=0;i<floorGrade;i++){weights[floorGrade]+=weights[i];weights[i]=0}
 if(shapeOdds)for(let i=floorGrade;i<=3;i++)weights[i]*=shapeOdds[i];
 let roll=Math.random()*totals(weights);
 for(let i=floorGrade;i<=3;i++)if((roll-=weights[i])<0)return i;
 return legal.findIndex((yes,i)=>yes&&i>=low&&i<=3)
}
// P(footprint | grade, district). The original weighted grade draw fixes a
// footprint, not a reward. Condition the later roll on that same local pool.
function exSearchShapeOdds(keys,z){
 return keys.reduce((n,k)=>n+exTreasureWeight(k,z),0)
}
function exSearchLock(box,o){
 const meta=box.exSearch,slot=meta.slots[o.id],s=exSearchLuck,cfg=exCfg('search');
 if(slot.seconds)return slot;
 if(slot.supply){
  const choices=cfg.pools[meta.purpose].filter(k=>catalog[k]&&k!=='coin'&&(mode===0||k!=='home')&&exSearchMatches(k,o));
  const k=pick(choices);
  Object.assign(o,{key:k,name:catalog[k][1],kind:catalog[k][4]})
 }else if(!slot.fixed){
  const relic=o.kind==='relic';
  const pool=relic?relicPools.map(keys=>keys.filter(k=>exSearchMatches(k,o))):
   o.kind==='rune'?tiers.map((_,g)=>runePool().filter(k=>runeDefs[k].grade===g)):null;
  const size=box.kind==='corpse'&&!box.rich?4:box.size;
  const legal=pool?pool.map(keys=>keys.length>0):[true,true,true,true,true];
  const odds=relic?pool.map((keys,i)=>exSearchShapeOdds(keys,meta.zone)/exSearchShapeOdds(relicPools[i],meta.zone)):legal.map(Number);
  const grade=exSearchGrade(size,legal,slot,odds);
  if(grade<0)throw Error('Invalid container footprint');
  const k=relic?pickLocalRelic(pool[grade],meta.zone):pool?pick(pool[grade]):
   o.kind==='gear'?pickEquipment(unlockedGearKeys().filter(k=>exSearchMatches(k,o)),meta.zone):
   o.kind==='plan'?localPick(unlockedPlans().filter(k=>exSearchMatches(k,o)),meta.zone):
   localPick(materials.filter(k=>exSearchMatches(k,o)),meta.zone);
  const fresh=loot(k,grade,o.count,worldTier);
  Object.assign(o,fresh,{id:o.id,gx:o.gx,gy:o.gy,w:o.w,h:o.h,turned:fresh.w!==o.w,known:false});
  if(o.grade>=2){
   const free=o.grade===2&&o.kind==='rune';
   const held=free?0:min(s.credit,cfg.cost[o.grade]);
   const epic=slot.epic?s.epic:0,legend=slot.legend&&o.grade>=3?s.legend:0;
   if(held||epic||legend)s.claims[o.id]={held,epic,legend,n:o.count,shown:false};
   s.credit-=held;s.epic-=epic;s.legend-=legend
  }
 }
 slot.seconds=cfg.times[o.grade]*(meta.quick?cfg.quick:1)/searchSpeedMul();
 return slot
}
function exSearchPrepare(box,{fixed=false,purpose='cargo',zone=zoneAt(box.x,box.y),bonusItem=null,guarantee:required=null,medical=null,treasure=null}={}){
 if(box.exSearch)return box;
 const quick=['medical','key','loose'].includes(purpose)||box.size===3&&purpose!=='corpse';
 const full=!quick&&!['corpse','cargo'].includes(purpose);
 const meta=box.exSearch={purpose,zone,quick,full,locked:purpose==='locked',order:[],slots:{}};
 box.items.sort((a,b)=>a.gy-b.gy||a.gx-b.gx);
 box.total=box.items.length;
 const guarantee=full&&chestGuarantee(box.size,worldTier);
 const reserved=required||full&&guarantee!=null&&box.items.find(o=>o.grade===guarantee&&['relic','material'].includes(o.kind));
 for(const o of box.items){
  o.known=false;o.progress=0;
  if(!o.exLots)exCargoMark(o,'search',zone);
  meta.order.push(o.id);
  const earn=!fixed&&o!==bonusItem&&o!==reserved&&o!==treasure&&purpose!=='key'&&!(purpose==='medical'&&o===(medical||box.items[0]));
  // A former cash slot earns search progress but never another quality roll.
  const filler=o.m6Filler===true;
  delete o.m6Filler;
  const locked=filler||!earn||!['gear','material','relic','rune','plan'].includes(o.kind);
  const supply=!!(!filler&&earn&&locked&&o.kind!=='currency'&&exCfg('search').pools[purpose]?.includes(o.key));
  meta.slots[o.id]={fixed:locked,earn,supply,seconds:0}
 }
 return box
}
function m6Replacement(kind,z){
 const value=m6Config().replacement[kind];
 if(!value)throw Error('未配置实物替换 '+kind);
 const key=value==='material'?localPick(materials.filter(k=>catalog[k][2]===1&&catalog[k][3]===1),z):value;
 return Object.assign(loot(key,0,1),{m6Filler:true})
}
function exSearchSeed(kind,size,z,compact){
 if(kind==='coin'&&m6Active())throw Error('新版搜索池不允许直接金币');
 if(kind==='gear')return loot(pickEquipment(unlockedGearKeys(),z),0,1,worldTier);
 if(kind==='material'){
  const pool=compact?materials.filter(k=>catalog[k][2]===1&&catalog[k][3]===1):materials;
  return loot(localPick(pool,z),0,rndInt(1,2))
 }
 if(kind==='relic'){
  const low=boxGradeFloor(size,worldTier),grade=rollTier(size);
  // A mythic-only footprint would make the red cap impossible to enforce.
  const nonRed=relicPools.slice(low,4).flat();
  const choices=grade===4?relicPools[grade].filter(k=>nonRed.some(key=>exSearchMatches(key,{w:catalog[k][2],h:catalog[k][3]}))):relicPools[grade];
  return loot(pickLocalRelic(choices.length?choices:nonRed,z))
 }
 if(kind==='rune')return loot(pick(runePool()));
 return loot(kind,0,kind==='coin'?Econ.gold(rndInt(6,13)*(rollTier(size)+1)):1)
}
function exSearchSpawn(site){
 let {x,y,z=zoneAt(x,y),kind,size=4,rich=false}=site;
 if(kind==='corpse')return exSearchPrepare(makeCorpse(x,y,rich),{purpose:kind,zone:z});
 const cfg=exCfg('search'),pool=cfg.pools[kind].filter(k=>mode===0||k!=='home');
 if(['medical','key','loose'].includes(kind))size=3;
 const [,lo,hi]=expedition.boxes[size];
 const total=kind==='loose'||kind==='key'?1:kind==='medical'?2:rndInt(lo,hi);
 const box={x,y,chest:true,kind:'chest',prop:true,items:[],total,size,searched:false,revealed:0,id:chests.length};
 const guarantee=chestGuarantee(size,worldTier);
 const reserve=guarantee==null?-1:rndInt(0,total-1);
 for(let i=0;i<total;i++){
  let o,cell;
  for(let j=0;j<=20;j++){
   const required=i===reserve;
   const cat=required||j===20?'material':kind==='medical'&&i===0?'bottle':pick(pool);
   o=cat==='filler'?m6Replacement(kind,z):exSearchSeed(cat,size,z,j===20||required);
   if(required)o.grade=guarantee;
   if(box.items.reduce((n,v)=>n+v.w*v.h,0)+o.w*o.h>size*size-(total-i-1))continue;
   cell=chestSpace(box,o);if(cell)break
  }
  if(!cell)throw Error('Cannot place expedition item');
  box.items.push(Object.assign(o,cell,{known:false}))
 }
 let bonusItem=size>3&&luckPrize(z);
 if(bonusItem){
  let cell=chestSpace(box,bonusItem);
  if(!cell){bonusItem=loot('dust');cell=chestSpace(box,bonusItem)}
  if(cell)box.items.push(Object.assign(bonusItem,cell,{known:false}))
 }
 chests.push(box);
 if(Econ.active&&route?.exMap?.lootVersion===1&&site.tag&&exCfg('treasure').treasureSources.includes(kind)){
  return exLootPack(box,site,reserve<0?null:box.items[reserve],bonusItem)
 }
 return exSearchPrepare(box,{purpose:kind,zone:z,bonusItem})
}
function exSearchNext(box){
 for(const id of box.exSearch.order){
  const o=box.items.find(v=>v.id===id&&!v.known);
  if(o)return o
 }
}
function exSearchStop(){
 if(!exSearchState)return;
 exSearchState=null;radarTime=0;
 exScanHide();el('interact').hidden=true
}
function exSearchNear(box){
 return range(p,box)<=expedition.chestRange&&exTrialVisible(box)&&inSight(box)&&lineClear(p,box)&&combatSight(p,box)
}
function exSearchVisible(b){
 return !!b.items.length&&range(p,b)<=expedition.chestRange*3&&nearScreen(b,0)&&exTrialVisible(b)&&inSight(b)&&lineClear(p,b)&&combatSight(p,b)
}
function exSearchHighlight(){
 if(!chests.some(exSearchVisible))return false;
 exSearchGlow=t+1.6;return true
}
function exSearchOutline(o){
 if(!o.items.length)return;
 const target=exSearchState===o||!exSearchState&&visibleChest===o&&!visibleEvent;
 const hovered=exHoveredBox===o&&mouse.field&&!modal&&!exSearchState&&pointsAtBox(o)&&exSearchVisible(o);
 if(hovered)glow(o.x,o.y-8,35,'#fff2b2',.35);
 if(hovered||target&&exSearchNear(o)||exSearchGlow>t&&exSearchVisible(o)){
  ring(o.x,o.y,26,9,'#fff2b2',0,TAU,2);
  glint(o.x,o.y-33,4+sin(t*6),'#fff3bd')
 }
}
function exSearchRadar(box,ev,trigger,exit){
 if(exSearchState){exSearchPrompt();return}
 if(exit||ev||notice>0||modal||recall)return;
 const prefix=fieldInteractPrefix();
 if(box?.exSearch){
  const action=box.exVault&&!exVaultLock(box)?.opened?'开锁':box.searched?'查看':box.exSearch.purpose==='loose'?'拾取':box.exSearch.locked?'开锁':box.revealed||box.items.some(o=>o.progress)?'继续搜索':'搜索';
  trigger.textContent=prefix+action+'　'+cacheTitle(box)
 }else if(exHoveredBox){
  trigger.hidden=false;trigger.textContent=cacheTitle(exHoveredBox)+'　靠近后按 '+prefix+'交互'
 }else if(!guideTarget&&chests.some(exSearchVisible)){
  trigger.hidden=false;trigger.textContent=prefix+'高亮附近物资'
 }
}
function exSearchCan(box){
 return !home&&p.hp>0&&!recall&&!trip.ex?.exit&&!p.act&&!p.guard&&walkVector().len<=.05&&exSearchNear(box)
}
// The combat scene owns the live view. Keep the cursor, fold state and
// drag gestures out of the save.
const exScan=document.getElementById('exScan');
let exScanCursor=null,exScanPct=-1,exScanCenter=160,exScanBagDirty=false,exScanPick=null;
function exScanClearPick(){
 exScanPick=null;
 exScan.querySelector('.picked')?.classList.remove('picked');
 el('exScanTip').hidden=true;el('exScanTip').replaceChildren()
}
function exScanHide(){
 if(drag?.live)cancelDrag();
 exScanClearPick();
 exScan.hidden=true;stage.classList.remove('exScanning');
 exScanCursor=null;exScanPct=-1
}
function exScanFrame(){
 if(!exScan.hidden&&stage.clientWidth)exScanCenter=round(320*exScan.offsetLeft/stage.clientWidth)
}
function exScanSetPack(expand){
 const toggle=el('exScanBag'),action=expand?'收起背包':'展开背包';
 el('exScanPack').hidden=!expand;exScan.classList.toggle('folded',!expand);
 toggle.setAttribute('aria-expanded',expand);
 toggle.setAttribute('aria-label',action);
 toggle.title=action+(gpState.connected?'　↓':mobile?'':'　'+keyName('KeyB')+' / '+keyName('KeyG'));
 exScanFrame()
}
function exSearchManage(){
 if(!exSearchState||modal)return false;
 if(!exSearchCan(exSearchState)){exSearchStop();return true}
 if(drag?.live)cancelDrag();
 exScanClearPick();exScanSetPack(el('exScanPack').hidden);return true
}
function exScanOpen(box){
 exSearchState=box;bagPage=0;
 exScanSetPack(true);exSearchPrompt()
}
function exScanItem(tile){
 const id=Number(tile?.dataset.item);
 if(!id||!exSearchState||modal)return;
 const o=exSearchState.items.find(q=>q.id===id)||p.bag.find(q=>q.id===id)||safe.items.find(q=>q.id===id);
 return o?.known?o:null
}
function exScanBoard(id,title,items,w,h,current){
 el(id).outerHTML=gridHTML(items,w,h,id);
 const grid=el(id);
 grid.setAttribute('aria-label',title);
 for(const tile of grid.querySelectorAll('.tile')){
  tile.removeAttribute('title');
  if(id==='exScanGrid'){
   const hidden=tile.classList.contains('locked');
   tile.classList.add('exScanTile',hidden?'unknown':'known');
   // Unknown slots expose only their footprint. No hidden name, art or grade.
   if(hidden){
    tile.textContent='?';
    if(Number(tile.dataset.item)===current?.id){
     tile.classList.add('active');tile.setAttribute('role','progressbar');
     tile.setAttribute('aria-label','搜索中')
    }
   }
  }
  if(exScanPick?.o.id===Number(tile.dataset.item))tile.classList.add('picked');
  if(drag?.live&&drag.moved&&drag.o.id===Number(tile.dataset.item))tile.classList.add('holding')
 }
 fillArt(grid)
}
function exScanDrawBag(){
 const used=list=>list.reduce((n,o)=>n+o.w*o.h,0);
 const w=exCargoSafeWidth(),h=safeRows();
 el('exScanSafeCount').textContent=used(safe.items)+'/'+w*h;
 el('exScanCapacity').textContent=used(p.bag)+'/'+BW*BH;
 exScanBoard('exScanSafeGrid','保险匣',safe.items,w,h);
 exScanBoard('exScanBagGrid','背包',p.bag,BW,BH);
 el('exScanPages').innerHTML=pageBarHTML('bag',bagPage,bagPages());
 exScanBagDirty=false
}
function exScanDraw(box,current){
 const initial=exScan.hidden;
 const pair=box.exVault?.other;
 el('exScanTitle').textContent=pair?exVaultText().title:cacheTitle(box);
 const counter=el('exScanCount');
 counter.textContent=pair?(box.exVault.page+1)+'/2':box.revealed+'/'+box.total;
 counter.title=(pair?'展位':'已搜索')+' '+counter.textContent;
 const flip=el('exVaultFlip');
 flip.hidden=!box.exVault?.other?.items.length;
 if(!flip.hidden){
  flip.textContent=(gpState.connected?'← ':'')+exVaultText().other;
  flip.title=exVaultText().other+(gpState.connected?'　←':mobile?'':'　PageDown')
 }
 const take=el('exScanAll');
 take.disabled=!box.items.some(o=>o.known);
 take.textContent=current?'拿取已发现':'全部拿取';
 take.title=take.textContent+(gpState.connected?'　→':mobile?'':'　'+keyName('KeyT'));
 exScanBoard('exScanGrid','容器物品',box.items,box.size,box.size,current);
 if(initial){
  if(!exScan.querySelector('#exScanPack canvas'))exScan.querySelector('#exScanPack header').prepend(icon('bag'));
  exScanDrawBag();exScan.hidden=false;stage.classList.add('exScanning');exScanFrame()
 }
 exScanCursor=current;exScanPct=-1;
 if(drag?.live&&drag.moved)drawDrag(drag.last)
}
function exSearchPrompt(refresh=false){
 const box=exSearchState;
 if(!box||modal)return;
 const o=box.searched?null:exSearchNext(box);
 if(!el('interact').hidden)el('interact').hidden=true;
 if(refresh||exScan.hidden||exScanCursor!==o)exScanDraw(box,o);
 if(refresh||exScanBagDirty)exScanDrawBag();
 if(!o)return;
 const v=floor(unit(o.progress/box.exSearch.slots[o.id].seconds)*100);
 if(exScanPct===v)return;
 exScanPct=v;exScan.style.setProperty('--scanFill',v+'%');
 exScan.querySelector('.active')?.setAttribute('aria-valuenow',v)
}
function exScanCanEdit(){
 if(!exSearchState||modal)return false;
 if(!exSearchCan(exSearchState)){exSearchStop();return false}
 return true
}
function exScanChanged(){
 exScanClearPick();saveSoon();
 if(!exSearchState.items.length){if(!exVaultFlip(exSearchState))exSearchStop();return}
 exSearchPrompt(true)
}
function exScanTake(){
 if(drag||!exScanCanEdit())return;
 const {count,remain}=takeRevealed(exSearchState);
 if(remain)toast('背包空间不足，剩余 '+remain+' 件留在原处');
 if(count)exScanChanged()
}
function exScanTip(tile,o){
 const tip=el('exScanTip'),inBag=p.bag.includes(o);
 const info=o.kind==='gear'?gearStat(o)+' · 评分 '+gearScore(o):itemClass(o);
 const action=inBag?'存入保险匣':'拿入背包';
 tip.innerHTML='<b style="color:'+itemColor(o)+'">'+itemName(o)+(o.count>1?' ×'+o.count:'')+'</b>'+
  info+' · '+o.w+'×'+o.h+' · '+salePrice(o)+
  '<small>'+(inBag&&!exCargoSafe(o)?'无法存入保险匣':'双击'+action)+(o.w!==o.h&&!mobile?' · 右键旋转':'')+'</small>';
 tip.hidden=false;
 // Place the tip on the opposite side of the hovered tile, including in the
 // rotated portrait viewport. All offsets below are local to the game stage.
 const rect=tile.getBoundingClientRect();
 const pt=pointerPos({clientX:rect.left+rect.width/2,clientY:rect.top+rect.height/2});
 const x=pt.x/640*stage.clientWidth-exScan.offsetLeft,y=pt.y/360*stage.clientHeight;
 const gap=tile.offsetHeight/2+6;
 tip.style.left=clamp(x-tip.offsetWidth/2,4-exScan.offsetLeft,exScan.clientWidth-tip.offsetWidth-4)+'px';
 tip.style.top=(y>stage.clientHeight/2?y-gap-tip.offsetHeight:y+gap)-exScan.offsetTop+exScan.offsetHeight*(mobile?0:.5)+'px'
}
exScan.onpointerover=e=>{
 if(drag||e.pointerType==='touch')return;
 const tile=e.target.closest('.tile'),o=exScanItem(tile);
 if(o)exScanTip(tile,o);else el('exScanTip').hidden=true
};
exScan.onpointerleave=e=>{if(e.pointerType!=='touch')el('exScanTip').hidden=true};
exScan.onpointerdown=e=>{
 e.stopPropagation();
 if(e.button!==0||drag||!exScanCanEdit())return;
 const btn=e.target.closest('button');
 if(btn){
  if(e.pointerType==='touch')btn.setPointerCapture(e.pointerId);
  return
 }
 const tile=e.target.closest('.tile'),o=exScanItem(tile),g=gridAt(e);
 if(!o||!g){
  const picked=exScanPick?.o;
  exScanClearPick();
  if(!tile&&picked&&g){
   if(moveTo(picked,{...g,cell:{gx:g.x,gy:g.y}},exSearchState))exScanChanged();
   else toast('该位置无法放下')
  }
  return
 }
 drag={live:true,o,ax:g.x-o.gx,ay:g.y-o.gy,x:e.clientX,y:e.clientY,id:e.pointerId,turn:false,moved:false,last:e,size:g.node.clientWidth/g.w};
 // The current item may be revealed mid-drag. Capture on the stable parent.
 exScan.setPointerCapture(e.pointerId);e.preventDefault()
};
function exScanDrop(e){
 if(!exScanCanEdit()){cancelDrag();return}
 const {o,moved}=drag,box=exSearchState;
 const target=moved&&destination(e);
 cancelDrag();
 if(moved){
  exScanClearPick();
  if(target?.valid&&moveTo(o,target,box))exScanChanged();
  else toast(target?.items===safe.items?'保险匣无法放入，已保留原位':'无法放置，已保留原位');
  return
 }
 const tile=exScan.querySelector('[data-item="'+o.id+'"]');
 if(exScanItem(tile)!==o)return;
 const now=performance.now(),quick=exScanPick?.o===o&&now-exScanPick.at<360;
 exScanClearPick();
 if(quick){
  const inBag=p.bag.includes(o);
  const to=inBag?{items:safe.items,w:exCargoSafeWidth(),h:safeRows()}:{items:p.bag,w:BW,h:BH};
  if(moveTo(o,to,box))exScanChanged();
  else toast(inBag?'保险匣无法放入，已保留原位':spaceFailMsg(o));
  return
 }
 exScanPick={o,at:now};tile.classList.add('picked');exScanTip(tile,o)
}
exScan.onlostpointercapture=e=>{if(drag?.live&&drag.id===e.pointerId)cancelDrag()};
exScan.oncontextmenu=e=>{
 e.preventDefault();
 const o=exScanItem(e.target.closest('.tile')),g=gridAt(e);
 if(!o||!g||drag||!exScanCanEdit()||o.w===o.h)return;
 if(rotateInPlace(o,g.items,g.w,g.h)){sound('arrange');exScanChanged()}
 else toast('转向空间不足')
};
// Browsers can suppress the next compatibility click after a touch drag.
// Accept a release inside the original button, plus keyboard activation.
exScan.onpointerup=e=>{
 if(e.pointerType!=='touch'||drag)return;
 const btn=e.target.closest('button');
 if(btn?.hasPointerCapture(e.pointerId)&&btn.contains(document.elementFromPoint(e.clientX,e.clientY))){
  openingTap=true;exScanAction(btn)
 }
};
exScan.onclick=e=>exScanAction(e.target.closest('button'));
function exScanAction(btn){
 if(!btn||btn.disabled)return;
 if(btn.id==='exScanClose'){exSearchStop();return}
 if(btn.id==='exScanBag'){exSearchManage();return}
 if(drag||!exScanCanEdit())return;
 if(btn.id==='exVaultFlip')exVaultFlip(exSearchState);
 else if(btn.id==='exScanAll')exScanTake();
 else if(btn.id==='exScanSort'){
  if(sortPack()){sound('arrange');exScanChanged()}
  else toast('未找到更紧凑的摆放方式，已保留原位')
 }else if(btn.dataset.cmd==='bagPrev'||btn.dataset.cmd==='bagNext'){
  bagPage=clamp(bagPage+(btn.dataset.cmd==='bagNext'?1:-1),0,bagPages()-1);
  exScanClearPick();exScanDrawBag()
 }
}
function exSearchFinish(box){
 box.searched=true;
 if(Econ.active)exVaultProof(box);
 if(box.exVault&&exVaultCount(box)){saveSoon();return}
 if(box.exSearch.full){
  runStats().chests++;trip.ex.searched++;alchemyRefill();
  if(bonus.scavenger>=3){heal(stat('hp')*perkRate('scavenger','heal'));restoreSt(stamina())}
  advanceContract('chest',1)
 }else if(box.kind==='corpse')advanceContract('corpse',1);
 saveSoon()
}
function exSearchTick(dt){
 const box=exSearchState;
 if(!box||modal||document.hidden)return;
 if(!exSearchCan(box)){exSearchStop();return}
 if(box.searched){exSearchPrompt();return}
 const o=exSearchNext(box),slot=box.exSearch.slots[o.id];
 o.progress=min(slot.seconds,o.progress+dt);
 searchPulse-=dt;
 if(searchPulse<=0){sound('search',p.x,random(.9,1.15));searchPulse=.63}
 if(o.progress>=slot.seconds){
  o.known=true;box.revealed++;box.recent=o;searchPulse=.44;
  exSearchDiscover(box,o);
  sound('uncover'+o.grade,p.x);
  if(o.key!==EX_EMBER_HEART_KEY)label(p.x,p.y-66,'发现 '+o.name,itemColor(o),11);
  const next=exSearchNext(box);
  if(!next){exSearchFinish(box);exSearchPrompt();return}
  exSearchLock(box,next);saveSoon()
 }
 exSearchPrompt()
}
function exSearchLoot(box){
 const o=box.items[0];
 if(!o)return;
 exSearchLock(box,o);
 o.known=true;
 if(!(o.kind==='currency'?exCargoCollectCoin(o):insert(o))){
  o.known=false;toast('行囊空间不足，散落物仍在原处',1.4);return
 }
 box.items.shift();box.revealed++;found++;
 exSearchDiscover(box,o);exSearchFinish(box);
 sound('treasure');toast('已拾取 '+o.name,1.1)
}
function exSearchBegin(box){
 if(modal||!box.items.length||!exSearchNear(box))return;
 if(exSearchState===box){exSearchManage();return}
 exSearchStop();
 const meta=box.exSearch;
 if(!exSearchCan(box)){toast('停下后再搜索',1);return}
 if(box.exVault&&!exVaultOpen(box))return;
 if(box.searched){begin();exScanOpen(box);return}
 if(meta.locked){
  const key=p.bag.find(o=>o.known&&!o.locked&&o.key==='exKey');
  if(!key||!exCargoUse(key)){toast('行囊中需要 '+catalog.exKey[1],1.3);return}
  meta.locked=false
 }
 begin();if(!box.exVault){notice=0;el('toast').hidden=true}
 if(meta.purpose==='loose'){exSearchLoot(box);return}
 if(meta.full&&!box.exVault&&!box.scavenged){
  box.scavenged=true;talentLoot(box);
  if(Math.random()<perkRate('scavenger','chance'))drop(box,'gear',loot('dust'));
  if(Math.random()<perkRate('scavenger','upgrade'))drop(box,'gear',loot(pick(runePool())))
 }
 searchPulse=.32;
 exSearchLock(box,exSearchNext(box));
 sound('unlatch');exScanOpen(box);saveSoon()
}
function exSearchShop(ev){
 return Object.entries(exCfg('search').stocks).map(([cmd,[k,old,start]])=>{
  const cost=Econ.gold(old);
  if(mode!==0&&k==='home')return '';
  const left=ev.exStock?.[cmd]??start;
  return button('购买'+catalog[k][1]+' ×1（'+Econ.format(cost)+' 金）<small>'+(left?'余 '+left+' 件':'售罄')+'</small>','ev-'+cmd,false,!left||p.gold<cost)
 }).join('')
}
function exSearchBuy(ev,act){
 const [key,old,start]=exCfg('search').stocks[act],cost=Econ.gold(old);
 const left=ev.exStock?.[act]??start;
 if(ev.kind!=='peddler'||!left||p.gold<cost||mode!==0&&key==='home')return;
 const pot=key==='bottle'&&p.pots<maxPots();
 if(!pot&&!insert(exCargoMark(loot(key),'buy',ev.z))){toast('行囊空间不足',1.5);return}
 if(pot)p.pots++;
 (ev.exStock??={})[act]=left-1;
 spend(cost,false);exCargoPurchase(cost);
 sound('trade');toast(pot?'已补充快捷血瓶 +1':'已购入 '+catalog[key][1],1.6);panel('event');saveSoon()
}
function exSearchEventPanel(ev){
 const spring=ev.kind==='spring',hp=round(exCfg('search').springHeal*stat('hp'));
 return '<div class="sub">野外探索</div><h2>'+eventTitle(ev)+'</h2><div class="note">'+
  (spring?'泉水可恢复 '+hp+' 点生命并补满耐力，只能饮用一次。':'记录这片区域的见闻。调查无需战斗，完成委托后回营领取报酬。')+
  '</div><div class="eventChoices">'+button(spring?'饮用泉水':'记录调查结果','ev-'+ev.kind,true,spring&&p.hp>=stat('hp')&&p.st>=stamina())+button('离开','back')+'</div>'
}
function exSearchEvent(ev,act){
 if(ev.kind!==act||!exSearchNear(ev))return;
 const survey=act==='survey';
 if(survey)exCargoSurvey(ev.z);
 else{
  if(p.hp>=stat('hp')&&p.st>=stamina())return;
  heal(round(exCfg('search').springHeal*stat('hp')));restoreSt(stamina())
 }
 ev.used=true;leavePanel();sound(act==='survey'?'pack':'potion');
 toast(survey?(trip.ex.cargo.survey?'调查完成 · 撤离后回营领奖':'本区调查已记录'):'已饮用泉水',1.5);saveSoon()
}
function exSearchValid(raw,level,valid,num,int){
 const cfg=exCfg('search'),s=raw.exSearchLuck,hidden=new Map(),dict=v=>v&&typeof v==='object'&&!Array.isArray(v);
 if(!s&&!level?.route?.exMap)return;
 valid(dict(s)&&num(s.credit,0,cfg.cap+.00001)&&int(s.epic,0)&&int(s.legend,0)&&dict(s.claims),'探索记录无效');
 exLootValidate(raw,level,valid,num,int);
 for(const b of exVaultPages(level?.chests||[])){
  const m=b.exSearch;
  if(raw.version===32)valid(b.items.every(o=>o.key!=='coin'),'新版容器不得含金币');
  if(!m&&!level.route?.exMap)continue;
  valid(m&&(Object.hasOwn(cfg.names,m.purpose)||m.purpose==='vault'&&level.route?.exMap?.lootVersion===1)&&int(m.zone,0,8)&&typeof m.full==='boolean'&&typeof m.quick==='boolean'&&typeof m.locked==='boolean','搜索来源无效');
  valid(Array.isArray(m.order)&&int(b.total,1,b.size*b.size)&&m.order.length===b.total&&new Set(m.order).size===b.total&&dict(m.slots)&&Object.keys(m.slots).length===b.total,'搜索顺序无效');
  valid(int(b.revealed,0,b.total)&&b.searched===(b.revealed===b.total)&&(!m.locked||m.purpose==='locked'&&!b.revealed),'搜索标记无效');
  for(const [i,id] of m.order.entries()){
   const slot=m.slots[id],o=b.items.find(q=>q.id===id&&!q.known);
   valid(int(id)&&slot&&typeof slot.fixed==='boolean'&&typeof slot.earn==='boolean'&&typeof slot.supply==='boolean'&&num(slot.seconds,0,60)&&(i<=b.revealed||slot.seconds===0),'搜索计时无效');
   if(i<b.revealed)valid(slot.seconds>0&&!o);
   else{
    valid(o&&num(o.progress,0,slot.seconds)&&(!o.progress||o.progress<slot.seconds),'搜索进度无效');
    if(slot.seconds)hidden.set(id,o)
   }
  }
  valid(b.items.filter(o=>!o.known).length===b.total-b.revealed)
 }
 for(const ev of level?.events||[])if(ev.exStock!==undefined){
  valid(ev.kind==='peddler'&&dict(ev.exStock));
  for(const [key,n] of Object.entries(ev.exStock))valid(Object.hasOwn(cfg.stocks,key)&&int(n,0,cfg.stocks[key][2]))
 }
 let balance=s.credit;
 for(const [id,c] of Object.entries(s.claims)){
  valid(int(+id)&&c&&typeof c.shown==='boolean'&&int(c.epic,0)&&int(c.legend,0)&&int(c.n,1)&&num(c.held,0,cfg.cap),'探索记录无效');
  valid(c.shown?c.epic===0&&c.legend===0:hidden.get(+id)?.count===c.n,'未揭晓物品记录无效');
  balance+=c.held
 }
 valid(balance<=cfg.cap+.00001,'探索累计无效')
}
