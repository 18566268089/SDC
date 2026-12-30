'use strict';

// UI state stays out of save data. The inventory still owns all item objects,
// their positions, and the ordinary transfer command.
const U2Vault=(()=>{
 if(typeof U2UI==='undefined')return null;
 const categories=[
  ['materials','材料',['material','temper','forgemat']],
  ['gear','装备',['gear']],['rune','符文',['rune']],['core','晶核',['core']],
  ['supply','补给与药剂',['potion','tonic']],['return','回城卷轴',['return']],
  ['flash','照明',['flash']],['plan','图纸',['plan']],['tome','技能残卷',['tome']],
  ['relic','藏品与珍宝',['relic','treasure']],['key','钥匙',['key']]
 ];
 const matches=(o,key)=>{
  if(!key)return true;
  if(key.startsWith('w-'))return o.kind==='gear'&&o.type===0&&family(o.key)===key.slice(2);
  if(key==='weapons')return o.kind==='gear'&&o.type===0;
  if(key==='rest')return o.kind!=='gear'&&!['materials','rune'].some(k=>matches(o,k));
  return !!categories.find(c=>c[0]===key)?.[2].includes(o.kind)
 };
 const pages=o=>Math.floor(o.gy/PAGE_ROWS)+1;
 const ordered=()=>vault.items.filter(o=>o.known&&matches(o,search.filter))
  .sort((a,b)=>a.gy-b.gy||a.gx-b.gx);
 const {escape:esc}=U2UI;
 const button=(cmd,text,cls='',attrs='')=>'<button type="button" class="u2-btn '+cls+'" data-cmd="'+cmd+'" '+attrs+'>'+text+'</button>';
 const pressed=b=>'aria-pressed="'+b+'"';
 let search=null,bulk=null,pendingScroll=false,recentSwap=null;
 const searching=()=>!!search;
 function reset(){
  search=null;bulk=null;pendingScroll=false;recentSwap=null;
  if(bagCursor.area==='uvResults')bagCursor.area='vault'
 }

 // Check both orientations in the freed slot before searching the remaining
 // cells. The plan is read-only. Never auto-sort either inventory on failure.
 function plan(o){
  if(o?.kind!=='gear'||!o.known||!vault.items.includes(o)||!Number.isInteger(o.type)||o.type<0||o.type>=GEAR_SLOTS)
   return {error:'请选择仓库中的装备'};
  if(p.gear.includes(o)||p.bag.includes(o)||safe.items.includes(o))return {error:'装备状态已更新，请重新选择'};
  if(!weaponAvailable(o.key))return {error:weaponLockHint};
  const old=p.gear[o.type];
  if(old&&(vault.items.includes(old)||p.bag.includes(old)||safe.items.includes(old)))return {error:'请核对旧件位置'};
  if(!old)return {old:null};
  const rest=vault.items.filter(v=>v!==o);
  for(const turn of [false,true]){
   if(fits(rest,old,o.gx,o.gy,VW,vaultRows(),turn))
    return {old,cell:{gx:o.gx,gy:o.gy,...shape(old,turn)}}
  }
  const cell=locate(rest,old,VW,vaultRows());
  return cell?{old,cell}:{error:'仓库放不下旧件，穿戴和仓位保持原样'}
 }
 function destinationLabel({old,cell,error}){
  if(error)return error;
  if(!old)return '当前为空槽，穿戴后腾出仓位';
  return old.name+' 回仓 · 第 '+pages(cell)+' 页 '+(cell.gy%PAGE_ROWS+1)+' 行 '+(cell.gx+1)+' 列'
 }
 function wear(o){
  if(recentSwap?.item===o&&performance.now()-recentSwap.time<360)return;
  const result=plan(o),{old,cell,error}=result;
  if(error){status(error,true);return}
  const index=vault.items.indexOf(o);
  if(old)vault.items[index]=Object.assign(old,cell);
  else vault.items.splice(index,1);
  finishEquip(o,old);
  recentSwap={item:old,time:performance.now()};lastPick=0;
  if(search){search.id=null;bagCursor.area='uvResults'}
  selected=null;
  status('已穿戴 '+itemName(o)+(old?' · '+destinationLabel(result):''));
  saveSoon();renderCargo()
 }
 function actions(o){
  if(!o||!vault.items.includes(o))return '';
  const locateButton=search?button('uv-locate-'+o.id,'定位 · 第 '+pages(o)+' 页'):'';
  if(o.kind!=='gear')return locateButton?'<div class="uv-actions">'+locateButton+'</div>':'';
  const proposal=plan(o);
  return '<div class="uv-actions">'+locateButton+button('uv-equip-'+o.id,'直接穿戴','uv-equip',proposal.error?'disabled':'')+
   '<small class="'+(proposal.error?'uv-error':'')+'">'+esc(destinationLabel(proposal))+'</small></div>'
 }

 function findButton(){
  return button('uv-find',search?'返回格区':'查找','uv-toggle',pressed(!!search))
 }
 function sync(){
  if(!search||bagCursor.carry)return false;
  if(bagCursor.area==='vault')bagCursor.area='uvResults';
  if(bagCursor.area!=='uvResults')return false;
  selected=vault.items.find(o=>o.id===search.id&&o.known&&matches(o,search.filter))||null;
  if(!selected)search.id=null;
  selectedDrop=null;return true
 }
 function openSearch(){
  const {area,x,y,idx}=bagCursor;
  search={filter:'',types:false,id:vault.items.includes(selected)?selected.id:null,
   prev:{area,x,y,idx},old:selected,page:vaultPage,scroll:0};
  bagCursor.area='uvResults';pendingScroll=true;lastPick=0;
  status('查找全仓 · 选中查看，定位回到真实仓位');renderCargo()
 }
 function closeSearch(){
  const {prev,old,page}=search;
  search=null;pendingScroll=false;lastPick=0;vaultPage=page;
  Object.assign(bagCursor,prev);
  if(old&&(vault.items.includes(old)||p.bag.includes(old)||safe.items.includes(old))&&itemAtCell(gridMeta(prev.area)?.items||[],prev.x,prev.y)!==old)focusItemInCursor(old);
  status('已返回格区');renderCargo()
 }
 function choose(o){
  search.id=o?.id??null;pendingScroll=true;bagCursor.area='uvResults';
  status(o?'已选中 '+itemName(o)+' · 仓库第 '+pages(o)+' 页':'暂无匹配物品，可切换分类');
  renderCargo()
 }
 function locateResult(o){
  search=null;pendingScroll=false;lastPick=0;
  focusItemInCursor(o);
  status('仓库第 '+pages(o)+' 页 · '+itemName(o));
  renderCargo()
 }
 function filterButton(key,label,on=search.filter===key){
  return button('uv-filter-'+key,label,'uv-filter',pressed(on))
 }
 function rememberScroll(){
  const prev=el('panel').querySelector('.uv-list');
  if(search&&prev)search.scroll=prev.scrollTop
 }
 function results(){
  if(!search)return '';
  rememberScroll();
  const list=ordered(),weapons=search.filter==='weapons'||search.filter.startsWith('w-');
  const tabs=filterButton('','全部')+filterButton('weapons','武器',weapons||search.types)+filterButton('gear','装备')+
   filterButton('materials','材料')+filterButton('rune','符文')+filterButton('rest','其他');
  const familyName=key=>({spear:'长枪',axe:'巨斧'})[key]||weaponFamilies[key]?.name||'全部武器';
  const label=weapons?esc(familyName(search.filter.slice(2)))+' · ':'';
  if(search.types)return '<div class="uv-find"><div class="uv-tabs">'+tabs+'</div><div class="uv-types">'+
   filterButton('w-all','全部武器',search.filter==='weapons')+Object.keys(weaponFamilies).map(k=>
    filterButton('w-'+k,esc(familyName(k)))).join('')+'</div></div>';
  const content=list.map(o=>{
   const meta=o.kind==='gear'?gearSlotNames[o.type]+' · 评分 '+gearScore(o):itemClass(o)+' ×'+o.count;
   return button('uv-row-'+o.id,'<span class="uv-icon"><span data-sprite="'+o.key+'"></span></span>'+
    '<span class="uv-info"><b style="color:'+itemColor(o)+'">'+esc(itemName(o))+'</b><small>'+esc(meta)+(o.locked?' · 已锁定':'')+
    '</small></span><span class="uv-page">第 '+pages(o)+' 页</span>','uv-result',pressed(selected===o))
  }).join('');
  return '<div class="uv-find"><div class="uv-tabs">'+tabs+'</div>'+
   '<div class="uv-count">'+label+'全仓匹配 · '+list.length+' 组</div><div class="uv-list">'+
   (content||'<div class="uv-empty">暂无匹配物品'+(search.filter?filterButton('','清除条件'):'')+'</div>')+'</div></div>'
 }
 function afterRender(){
  const panel=el('panel');
  const list=panel.querySelector('.uv-list');
  if(search&&list){
   list.scrollTop=search.scroll;
   if(pendingScroll){
    pendingScroll=false;
    const row=list.querySelector('[aria-pressed="true"]');
    if(row)row.scrollIntoView({block:'nearest',inline:'nearest'});else list.scrollTop=0
   }
  }
  if(search?.types){
   const active=panel.querySelector('.uv-types [aria-pressed="true"]')||panel.querySelector('.uv-types button');
   active?.classList.add('uv-focus')
  }
  if(bulk){
   // gridAt uses screen coordinates. Do not let taps on the sheet move
   // selected items into a grid that happens to be under the pointer.
   panel.querySelector('.uv-sheet')?.addEventListener('pointerdown',e=>e.stopPropagation());
   const buttons=bulkButtons();
   const item=buttons.find(b=>b.dataset.cmd===bulk.focus)||buttons[0];
   if(item){bulk.focus=item.dataset.cmd;item.classList.add('uv-focus');item.scrollIntoView({block:'nearest'})}
  }
 }

 function storeButtons(){
  return '<span class="uv-store">'+button('uv-materials','存材料')+button('uv-more','▾','uv-more','aria-label="更多存入方式" aria-expanded="'+!!bulk+'"')+'</span>'
 }
 const bulkButtons=()=>Array.from(el('panel').querySelectorAll('.uv-sheet .uv-choose button:not(:disabled)'));
 function morePanel(){
  if(!bulk)return '';
  const rows=categories.map(([key,label])=>{
   const count=p.bag.filter(o=>!o.locked&&matches(o,key)).length;
   const on=bulk.keys.has(key);
   return button('uv-mark-'+key,'<span>'+(on?'✓':'')+'</span>'+label+'<small>'+count+'</small>','uv-category',pressed(on)+(!count?' disabled':''))
  }).join('');
  const n=p.bag.filter(o=>!o.locked&&[...bulk.keys].some(k=>matches(o,k))).length;
  return '<div class="uv-sheet"><button class="uv-backdrop" data-cmd="uv-cancel" aria-label="取消存入" tabindex="-1"></button>'+
   '<section class="uv-choose" role="dialog" aria-modal="true" aria-label="按类别存入">'+
   '<header>按类别存入'+button('uv-cancel','取消')+'</header>'+
   '<p>仅背包内未锁定物品 · 按组计数</p><div class="uv-groups">'+rows+'</div>'+
   '<p>材料包含普通材料、强化材料和首领锻造材料。</p>'+
   button('uv-submit','存入所选 '+n+' 组','primary uv-submit',n?'':'disabled')+
   '<footer>'+button('depositAll','存入全部非金币','',p.bag.some(o=>o.kind!=='currency')?'':'disabled')+
   '<span>含补给和锁定物</span></footer></section></div>'
 }
 function deposit(keys){
  const pile=p.bag.filter(o=>o.kind!=='currency'&&[...keys].some(k=>matches(o,k)))
   .sort((a,b)=>b.w*b.h-a.w*a.h);
  let n=0,skip=0,failed=0;
  for(const o of pile){
   if(o.locked)skip++;
   else if(vaultTransfer(o))n++;
   else failed++
  }
  bulk=null;lastPick=0;
  const parts=pile.length?['已存 '+n+' 组']:['背包没有符合条件的物品'];
  if(failed)parts.push(failed+' 组空间不足');
  if(skip)parts.push(skip+' 组已锁定');
  status(parts.join(' · '),!!failed||!n);
  if(n)saveSoon();
  renderCargo()
 }
 function dispatch(cmd){
  if(!home||modal!=='vault')return false;
  const own=cmd.startsWith('uv-');
  if(!own&&!bulk){
   if(search&&bagCursor.area==='uvResults'&&cmd==='turn'){status('请先定位到仓库格区再转向');return true}
   return false
  }
  if(!npcRebuilt('vault')||drag||bagCursor.carry){status('请先放下物品或取消抓取');return true}
  if(bulk){
   if(cmd==='uv-cancel'){bulk=null;renderCargo()}
   else if(cmd==='depositAll'){bulk=null;lastPick=0;return false}
   else if(cmd==='uv-submit'){deposit(bulk.keys)}
   else if(cmd.startsWith('uv-mark-')){
    const k=cmd.slice(8);
    if(categories.some(c=>c[0]===k)){
     if(!bulk.keys.delete(k))bulk.keys.add(k);
     bulk.focus=cmd;renderCargo()
    }
   }
   return true
  }
  if(cmd==='uv-more'){
   bulk={keys:new Set(['materials']),focus:'uv-cancel'};
   lastPick=0;renderCargo()
  }else if(cmd==='uv-materials')deposit(new Set(['materials']));
  else if(cmd==='uv-find'){if(search)closeSearch();else openSearch()}
  else if(cmd.startsWith('uv-equip-')){
   if(selected?.id===Number(cmd.slice(9)))wear(selected)
  }else if(search){
   if(cmd.startsWith('uv-filter-')){
    const key=cmd.slice(10);
    if(key==='weapons'){
     search.types=!search.types;renderCargo()
    }else{
     search.types=false;search.filter=key==='w-all'?'weapons':key;
     lastPick=0;choose(ordered()[0])
    }
   }else if(cmd.startsWith('uv-row-')){
    const o=ordered().find(o=>o.id===Number(cmd.slice(7)));
    if(o){
     const now=performance.now();
     if(selected===o&&lastPick===o.id&&now-lastPickAt<360){
      lastPick=0;command('transfer')
     }else{lastPick=o.id;lastPickAt=now;choose(o)}
    }
   }else if(cmd.startsWith('uv-locate-')&&selected?.id===Number(cmd.slice(10))&&vault.items.includes(selected))locateResult(selected)
  }
  return true
 }
 function input(action){
  if(modal!=='vault'||!home||drag||bagCursor.carry)return false;
  if(bulk){
   const buttons=bulkButtons(),current=buttons.findIndex(b=>b.dataset.cmd===bulk.focus);
   if(action==='back')command('uv-cancel');
   else if(action==='ok')buttons[current]?.click();
   else if(['up','down','left','right','tab'].includes(action)){
    const dir=action==='up'||action==='left'?-1:1;
    const next=buttons[(Math.max(0,current)+dir+buttons.length)%buttons.length];
    if(next){
     buttons[current]?.classList.remove('uv-focus');
     bulk.focus=next.dataset.cmd;next.classList.add('uv-focus');
     next.scrollIntoView({block:'nearest'})
    }
   }
   return true
  }
  if(!search)return false;
  if(action==='back'){
   if(search.types){search.types=false;renderCargo()}
   else closeSearch();
   return true
  }
  if(search.types){
   const buttons=Array.from(el('panel').querySelectorAll('.uv-types button'));
   const pos=Math.max(0,buttons.findIndex(b=>b.classList.contains('uv-focus')));
   const delta={up:-4,down:4,left:-1,right:1,tab:1}[action];
   if(action==='ok')buttons[pos]?.click();
   else if(delta){
    const next=buttons[(pos+delta+buttons.length)%buttons.length];
    buttons[pos]?.classList.remove('uv-focus');next?.classList.add('uv-focus');
    next?.scrollIntoView({block:'nearest'})
   }
   return true
  }
  if(bagCursor.area!=='uvResults')return false;
  if(action==='up'||action==='down'){
   const list=ordered(),pos=list.indexOf(selected);
   if(!list.length||action==='up'&&pos<=0)return false;
   lastPick=0;choose(list[Math.max(0,Math.min(list.length-1,pos+(action==='up'?-1:1)))])
  }else if(action==='quick'){if(selected)command('transfer');else status('请先选中一件物品')}
  else if(action==='ok'){if(selected)locateResult(selected)}
  else if(action==='rotate')status('请先定位到仓库格区再转向');
  else if(action==='sort')command('arrangeVault');
  else if(action==='tab'||action==='right'){
   bagCursor.area='bag';bagCursor.x=0;bagCursor.y=bagPage*PAGE_ROWS;
   renderCargo()
  }else return false;
  return true
 }
 return {findButton,results,rememberScroll,actions,storeButtons,morePanel,command:dispatch,reset,input,sync,afterRender,searching}
})();
