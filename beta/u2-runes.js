'use strict';
// U2-D · Inventory rows always point to one real stack. Only the existing
// smith commands spend, roll, insert, remove or save anything.
const U2Runes=(()=>{
 let order,drawer,target,selectedIndex,tab;
 function reset(){
  order='pair';drawer='';target=null;selectedIndex=0;tab=''
 }
 reset();
 const label=k=>runeDefs[k].name.replace(/符文$/,'');
 const icon=k=>'<span data-sprite="'+k+'"></span>';
 const link=(text,cmd)=>'<button type="button" class="ur-link" data-work="'+cmd+'">'+text+'</button>';
 const head=(name,extra='')=>'<div class="ur-head"><strong>'+name+'</strong>'+extra+'</div>';
 const empty=text=>'<div class="ur-empty">'+text+'</div>';
 const hint=(text,kind='')=>'<div class="ur-hint '+kind+'">'+text+'</div>';
 const source=o=>U2Forge.source(o);
 const effect=(k,g)=>runeDefs[k][runeSlotKind(g.type)].txt;
 const grade=i=>'<span style="color:'+tiers[i][1]+'">'+tiers[i][0]+'</span>';
 const currentWord=g=>showAdvancedGear()&&gearRuneword(g);
 const double=(k,g)=>effect(k,g).includes('双嵌');
 function pair(g,kept,k){
  if(!g||!kept)return {priority:0};
  const word=currentWord({...g,runes:[kept,k]});
  if(word)return {priority:2,text:'共鸣 · '+word.name};
  if(k!==kept||!double(k,g))return {priority:0};
  const txt=effect(k,g);
  return {priority:1,text:'双嵌 · '+(runeDefs[k][runeSlotKind(g.type)].proc==='burn'?'增强燃烧':txt.split('双嵌')[1].trim())}
 }
 function inventory(ctx,kept,fuse){
  const {g,runes,recipe}=ctx;
  const rows=runes.map(o=>({o,...(fuse?{}:pair(g,kept,o.key))}));
  if(!fuse&&order==='pair')rows.sort((a,b)=>b.priority-a.priority);
  const items=rows.map(({o,priority,text})=>{
   const used=fuse?recipe.inputs.filter(q=>q===o).length:0;
   const active=fuse?used>0:o===chosenRune,k=o.key;
   const sub=fuse?grade(o.grade)+(used?' · 已选 '+used:''):text||(g?effect(k,g).split(' · 双嵌')[0]:'');
   return '<button type="button" data-work="'+o.id+'" class="ur-row" aria-pressed="'+active+'">'+
    icon(k)+'<span><b style="color:'+runeDefs[k].color+'">'+runeDefs[k].name+'</b><span>'+source(o)+
    '　<span class="'+(priority===2?'ur-cyan':priority===1?'ur-gold':'')+'">'+sub+'</span></span></span><b>×'+o.count+'</b></button>'
  }).join('');
  return head(fuse?'选择符文':'可用符文',fuse?'<span>可重复点选</span>':link((order==='pair'?'搭配优先':'库存顺序')+' ⇄','ur-order'))+
   '<div class="ur-list" data-uw-scroll="runes">'+(items||empty('暂无符文，可先合成。'))+'</div>'
 }
 function book(ctx){
  const {g}=ctx;
  const words=DB.all('runeword_def').map(w=>{
   const keys=[w.runeA,w.runeB],fits=g&&gearRuneword({...g,runes:keys})?.code===w.code;
   const inUse=k=>fits&&g.runes?.includes(k);
   const names=keys.map(k=>{
    const n=ctx.runes.reduce((sum,o)=>sum+(o.key===k?o.count:0),0);
    return label(k)+(inUse(k)?' · 已装':n?' ×'+n:' · 缺少')
   });
   const active=fits&&keys.some(inUse);
   return '<div class="ur-entry"><b class="'+(active?'ur-cyan':'ur-gold')+'">'+
    ['','武器','防具','饰品'][w.slotKind]+' · '+w.name+'</b><div>'+names.join(' ＋ ')+'</div>'+w.desc+'</div>'
  });
  return head('共鸣图鉴',link('返回符文','ur-back'))+'<div class="ur-list">'+words.join('')+'</div>'+hint('双孔组合，镶嵌顺序不限')
 }
 function make(ctx){
  const {coreCount,mats,total}=ctx,hasNight=coreCount('nightCore')>0;
  const core=hasNight?'nightCore':'erodeCore',available=coreCount(core),low=Econ.gold(50),high=Econ.gold(99);
  const n=mats.reduce((s,o)=>s+o.count,0);
  let need=2;
  const names=[];
  for(const m of mats){
   const count=Math.min(need,m.count);
   names.push(gmEsc(m.name)+' ×'+count+' · '+source(m));need-=count;if(!need)break
  }
  return head('合成符文',link('返回符文','ur-back'))+'<div class="ur-list">'+
   '<div class="ur-entry"><b>普通合成　'+grade(2)+' / '+grade(3)+'</b>'+hint('消耗任意材料 ×2'+(need?' · 缺 '+need:''),need?'ur-bad':'')+
   names.join('<br>')+U2Forge.costs([['dust',1],['coin',low]])+
   U2Forge.action('合成随机符文','craftRune',n<2||total<1||campGold()<low,'')+'</div>'+
   '<div class="ur-entry"><b>晶核合成　'+grade(3)+(hasNight?' / '+grade(4):'')+'</b>'+
   hint('优先使用永夜晶核，才有机会获得神话符文')+U2Forge.costs([[core,1],['coin',high]])+
   U2Forge.action('合成高阶符文','craftHiRune',!available||campGold()<high,'')+'</div></div>'
 }
 function extras(ctx){
  if(drawer==='book')return runeBook(ctx.g,ctx.runes);
  if(drawer==='craft')return make(ctx);
  return ''
 }
 function tools(){
  return '<div class="ur-tools">'+(showAdvancedGear()?link('共鸣图鉴 ›','ur-book'):'')+link('合成符文 ›','ur-craft')+'</div>'
 }
 // The original free removal tries a merge or a 1 × 1 placement in this order.
 // Inspect space without minting an item, drawing RNG or touching either grid.
 function destination(k,bag=p.bag,store=vault.items){
  const item={kind:'rune',key:k,grade:runeDefs[k].grade,known:true,w:1,h:1,count:1};
  if(stackOf(bag,item)||locate(bag,item,BW,BH))return '背包';
  if(stackOf(store,item)||locate(store,item,VW,vaultRows()))return '仓库';
  return ''
 }
 // Resolve one 1×1 result after consuming both inputs. Paying off a gold
 // stack can free the only cell. No live object, item ID or RNG is touched.
 function reforgeTarget({inputs,cost},key){
  const used=new Map();
  for(const o of inputs)used.set(o.id,(used.get(o.id)||0)+1);
  if(!Econ.active&&!hasRoomForRunes(used,[key]))return '';
  let fee=cost;
  function remaining(items){
   const draft=[];
   for(const o of items){
    const n=o.kind==='currency'?Math.min(fee,o.count):used.get(o.id)||0;
    if(o.kind==='currency')fee-=n;
    if(n<o.count)draft.push(n?{...o,count:o.count-n}:o)
   }
   return draft
  }
  return destination(key,remaining(p.bag),remaining(vault.items))
 }
 function pickMythic(recipe){
  const panel=el('panel'),opener=panel.querySelector('[data-work=apply]');
  if(panel.querySelector('dialog[open]'))return;
  const {cost,inputs}=recipe,pool=runesOf(4),coins=campGold(),fmt=Econ.format,esc=U2UI.escape;
  const signature=()=>JSON.stringify([runeInputs,runeRecipe().cost,p.bag,vault.items,BH,vaultRows()]);
  const ticket=signature();
  const d=document.createElement('dialog');
  d.className='runePicker';d.setAttribute('aria-labelledby','uv-title');
  let chosen='';
  const menu=pool.map(k=>'<button type="button" class="uv-rune" data-work="selectRune-'+k+'" aria-pressed="false">'+
   icon(k)+'<strong>'+esc(runeDefs[k].name)+'</strong><span>库存 '+countCampItem(k)+'</span></button>').join('');
  const materials=[...new Set(inputs)].map(o=>'<div class="uv-material">'+icon(o.key)+'<div><strong>'+
   esc(runeDefs[o.key].name)+' ×'+inputs.filter(v=>v===o).length+'</strong><span>'+source(o)+'</span></div></div>').join('');
  const fromBag=Math.min(cost,p.gold);
  d.innerHTML='<header><h3 id="uv-title"><i></i>神话符文重铸</h3><span>消耗两颗，任选一颗</span></header>'+
   '<div class="uv-body"><div class="uv-pool" role="group" aria-label="选择成品">'+menu+'</div>'+
    '<div class="uv-preview" aria-live="polite"></div></div>'+
   '<section class="uv-receipt" aria-label="本次消耗"><b>消耗</b>'+materials+
    '<div class="uv-price"><div>'+icon('coin')+'<strong>'+fmt(cost)+' 金</strong></div>'+
    '<span>'+(fromBag?'背包 '+fmt(fromBag):'')+(cost>fromBag?' 仓库 '+fmt(cost-fromBag):'')+'</span></div></section>'+
   '<footer><div class="uv-balance">持有 <b>'+fmt(coins)+'</b> → 余 <b>'+fmt(coins-cost)+'</b> 金</div>'+
    U2Forge.action('取消','cancelRune',false,'')+U2Forge.action('确认重铸','uw-confirm',true)+'</footer>';
  const preview=d.querySelector('.uv-preview'),ok=d.querySelector('[data-work=uw-confirm]');
  const options=[...d.querySelectorAll('.uv-rune')];
  function show(k){
   const rune=runeDefs[k],dest=reforgeTarget(recipe,k);
   const status=!chosen?'效果预览 · 请点选成品':dest?'重铸后放入'+dest:'空间不足，背包和仓库均放不下';
   const effects=['weapon','armor','acc'].map((slot,i)=>'<div class="uv-effect"><span>'+
    ['武器','防具','饰品'][i]+'</span><div>'+esc(rune[slot].txt)+'</div></div>').join('');
   const words=showAdvancedGear()?DB.all('runeword_def').filter(w=>w.runeA===k||w.runeB===k):[];
   const pairs=words.map(w=>'<span>'+label(w.runeA===k?w.runeB:w.runeA)+' · '+esc(w.name)+'</span>').join('');
   preview.innerHTML='<div class="uv-result">'+icon(k)+'<div><strong style="color:'+rune.color+'">'+esc(rune.name)+'</strong>'+
    '<div class="'+(!chosen?'':dest?'uv-dest':'uv-blocked')+'">'+status+'</div></div></div>'+effects+
    (pairs?'<div class="uv-pairs"><b>共鸣搭配</b><div>'+pairs+'</div></div>':'');
   fillArt(preview);
   options.forEach((b,i)=>b.setAttribute('aria-pressed',pool[i]===chosen));
   ok.disabled=!chosen||!dest
  }
  function close(){
   d.close();d.remove();gpClearModalFocus();
   if(gpState.connected)gpSetFocus(opener);
   opener?.focus({preventScroll:true})
  }
  d.addEventListener('cancel',e=>{e.preventDefault();close()});
  d.addEventListener('click',e=>{
   e.stopPropagation();
   const button=e.target.closest('button[data-work]');
   if(!button||button.disabled||!d.open||!d.isConnected)return;
   const cmd=button.dataset.work;
   if(cmd==='cancelRune'){close();return}
   if(!home||modal!=='enchanter'||smithTab!=='fuse'){close();return}
   const live=runeRecipe();
   const invalid=!live.red||!live.full||live.inputs.some(o=>o.grade!==4||o.count<live.inputs.filter(v=>v===o).length);
   if(invalid||ticket!==signature()||live.inputs.some((o,i)=>o!==inputs[i])){
    if(invalid)runeInputs=[];
    close();renderSmith('材料、金币或存放位置已变化，请重新核对。');return
   }
   if(cmd.startsWith('selectRune-')){
    chosen=pool[options.indexOf(button)];show(chosen);return
   }
   if(button!==ok||!chosen||!reforgeTarget(live,chosen))return;
   close();commitRunes(chosen)
  });
  fillArt(d);show(pool[0]);panel.append(d);d.showModal();
  U2UI.focus(d.querySelector('[data-work=cancelRune]'))
 }
 function slot(k,sub,active=false,cmd='',preview=false){
  const tag=cmd?'button':'div';
  return '<'+tag+' class="ur-slot'+(active?' selected':'')+(preview?' preview':'')+'"'+
   (cmd?' type="button" data-work="'+cmd+'" aria-pressed="'+active+'"':'')+'><span class="ur-stone">'+
   (k?icon(k):'')+'</span><span>'+(k?label(k)+' · ':'')+sub+'</span></'+tag+'>'
 }
 function preview(g,next,index,replace){
  const word=currentWord({...g,runes:next});
  const same=next.length===2&&next[0]===next[1],k=next[index]||next[0];
  if(!k)return hint('选择右侧符文，预览镶嵌效果');
  const title=word?word.name:same&&double(k,g)?label(k)+'双嵌':runeDefs[k].name;
  const detail=effect(k,g),text=word?word.desc:detail;
  return '<div class="ur-preview"><strong class="'+(word?'ur-cyan':'ur-gold')+'">'+(replace?'换后 · ':'')+title+'</strong>'+
   '<div>'+text+'</div>'+(word?hint(label(k)+' · '+detail):'')+'</div>'
 }
 function socket(ctx){
  const {g,reason}=ctx,rs=g?.runes||[],count=g?.sockets||0,full=count>0&&rs.length>=count;
  const candidate=ctx.runes.includes(chosenRune)?chosenRune:null;
  const i=full?Math.min(selectedIndex,count-1):rs.length;
  const old=full?rs[i]:rs[0],kept=count===2?rs[full?1-i:0]:null;
  const next=rs.slice();
  if(count&&candidate)next[i]=candidate.key;
  const slots=Array.from({length:count},(_,j)=>{
   const change=j===i&&candidate;
   if(full)return slot(rs[j],i===j?'待卸':'已镶嵌',i===j,'ur-slot-'+j);
   return slot(next[j],change?'预览':rs[j]?'已镶嵌':'空孔',false,change?'ur-cancel':'',!!change)
  });
  const current=currentWord(g),dest=old?destination(old):'';
  const loss=full&&current&&(!candidate||currentWord({...g,runes:next})?.code!==current.code);
  const center=g?'<div class="ur-center"><div class="ur-gear">'+icon(g.key)+
   '<strong style="color:'+itemColor(g)+'">'+gmEsc(g.name)+(g.plus?' +'+g.plus:'')+'</strong>'+
   '<span>'+(g.unique?'暗金':tiers[g.grade][0])+' · '+gearTiers[g.tier||0].label+' · '+source(g)+'</span></div>'+
   (count?'<div class="ur-slots">'+slots.join('')+'</div>'+
    (full&&candidate?hint(label(old)+' → '+label(candidate.key)+'　·　先卸下，再镶嵌','ur-gold'):'')+
    preview(g,next,i,full&&candidate)+
    (full&&count===2&&!candidate?hint('点选孔位，指定要卸下的符文'):''):
    empty('尚未开孔<br>史诗装备有一孔，传说装备强化至 +6 开第二孔，神话自带双孔。'))+
   '</div>'+U2Forge.cross():empty('请先选择装备');
  const unload=old?U2Forge.action('免费卸下'+label(old),'unsocket-'+(full?i:0),!dest,full?'primary':''):'';
  const install=U2Forge.action(candidate?'镶嵌'+runeDefs[candidate.key].name:'镶嵌符文','apply',!!reason||!count||!candidate);
  const recovery=old&&!dest?hint('背包与仓库均已满，腾出一格再卸下','ur-bad'):old?hint(label(old)+'将退回'+dest):'';
  const consume=candidate&&count?hint('镶嵌消耗　'+source(candidate)+' · '+label(candidate.key)+' ×1'):'';
  const actions=full?(loss?hint('卸下将失去「'+current.name+'」','ur-bad'):'')+recovery+unload:
   (old&&!candidate?recovery+unload:'')+(candidate?consume:count?'':hint(g?'当前装备尚未开孔':'请选择装备'))+install;
  return {center,right:extras(ctx)||inventory(ctx,kept,false)+tools()+'<div class="ur-bottom">'+actions+'</div>'}
 }
 function result(k,title){
  const rune=runeDefs[k];
  return '<div class="ur-result">'+icon(k)+'<strong style="color:'+rune.color+'">'+title+rune.name+'</strong>'+
   '<div>'+['weapon','armor','acc'].map((s,i)=>['武器','防具','饰品'][i]+'　'+rune[s].txt).join('<br>')+'</div></div>'
 }
 function fuse(ctx){
  const {recipe,reason}=ctx,{inputs,g,red,full,cost,target:out}=recipe;
  const need=red?2:3;
  const slots=Array.from({length:need},(_,i)=>slot(inputs[i]?.key,inputs[i]?'已选':'待选'));
  const summary=out?result(out,tiers[g+1][0]+' · '):
   forgeResult?.kind==='rune'&&!inputs.length?result(forgeResult.key,'获得 · '):
   full?'<div class="ur-pool"><strong>'+(red?'自选神话符文':'随机获得一颗'+tiers[g+1][0]+'符文')+'</strong>'+
    runesOf(red?4:g+1).map(k=>'<div>'+icon(k)+runeDefs[k].name+'</div>').join('')+'</div>':
   empty('同品同名三颗，定向升品<br>同品混搭三颗，随机升品<br>神话符文两颗，自选重铸');
  const consumed=[...new Set(inputs)].map(o=>'<div class="ur-used">'+icon(o.key)+'<div><b>'+runeDefs[o.key].name+' ×'+
   inputs.filter(q=>q===o).length+'</b><br>'+source(o)+'</div></div>').join('');
  const left=inventory(ctx,null,true)+tools();
  const center=head('符文升品',inputs.length+' / '+need)+'<div class="ur-center"><div class="ur-slots">'+slots.join('')+'</div>'+
   summary+'</div>'+hint(full?'再点符文将重选配方':'改选其他品质将重选配方')+U2Forge.action('清空选择','clearRunes',!inputs.length,'');
  const right=extras(ctx)||head('本次消耗')+'<div class="ur-list">'+(consumed||empty('选择左侧符文，核对来源和消耗'))+
   (inputs.length?U2Forge.costs([['coin',cost]]):'')+'</div>'+
   (red&&full?hint('确认重铸后才消耗符文和金币'):'')+(reason?hint(reason):'')+
   U2Forge.action(red?'选择神话符文':out?'合成'+runeDefs[out].name:full?'随机升品':'合成符文','apply',!full||!!reason);
  return {left,center,right}
 }
 function view(ctx){
  if(tab!==smithTab||target!==ctx.g){drawer='';selectedIndex=0;target=ctx.g;tab=smithTab}
  return smithTab==='fuse'?fuse(ctx):socket(ctx)
 }
 function command(key,ctx){
  if(smithTab!=='fuse'&&smithTab!=='socket')return false;
  if(key==='ur-order')order=order==='pair'?'stock':'pair';
  else if(key==='ur-book'&&showAdvancedGear())drawer='book';
  else if(key==='ur-craft')drawer='craft';
  else if(key==='ur-back')drawer='';
  else if(key==='ur-cancel'||smithTab==='socket'&&chosenRune&&String(chosenRune.id)===key)chosenRune=null;
  else if(/^ur-slot-[01]$/.test(key))selectedIndex=Number(key.at(-1));
  else{
   if(/^\d+$/.test(key)||key==='clearRunes')drawer='';
   return false
  }
  renderSmith();return true
 }
 return {view,command,reset,book,pickMythic}
})();
