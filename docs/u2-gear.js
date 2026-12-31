// Equipment inspection shares the real inventory objects and their existing commands.
// UI state lives here, separate from the equipped set and the save format.
const U2Gear=(()=>{
 const slots=[3,5,1,2,4,0],numerals=['Ⅰ','Ⅱ','Ⅲ'];
 const slotAt=i=>slots[i],slotPosition=idx=>slots.indexOf(idx);
 let tab='preview',preset=0,confirmPreset=-1,vaultDetails=false;
 let previousItem=null,scroll={};
 const preview=()=>{tab='preview';confirmPreset=-1};
 function reset(){
  preview();preset=0;previousItem=null;vaultDetails=false;scroll={};
  if(cached)cached.img.onload=cached.img.onerror=null;
  cached=null
 }
 function syncItem(){
  if(previousItem!==selected){
   previousItem=selected;vaultDetails=false;confirmPreset=-1;scroll={}
  }
 }
 const sprite=k=>'<span data-sprite="'+k+'"></span>';
 function icon(kind){
  const path={
   eye:'M1 10Q10-3 19 10Q10 23 1 10Z M13 10A3 3 0 1 1 7 10A3 3 0 1 1 13 10Z',
   lock:'M4 8H16V18H4Z M6 8V6A4 4 0 0 1 14 6V8M10 11V15',
   safe:'M2 4L10 1L18 4Q18 14 10 19Q2 14 2 4ZM10 6V13M7 9H13',
   drop:'M2 5H18M5 5V18H15V5M7 4V2H13V4M8 8V15M12 8V15'
  };
  return '<svg aria-hidden="true" class="ug-icon" viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7"><path d="'+path[kind]+'"/></svg>'
 }
 const name=o=>gmEsc(o.name)+(o.plus?' +'+o.plus:'');
 const more=o=>o.count>1?' ×'+o.count:'';
 const size=o=>o.w+' × '+o.h;
 const title=o=>'<b class="ug-name" style="color:'+itemColor(o)+'">'+name(o)+more(o)+'</b>';
 const button=(cmd,label,cls='',disabled=false)=>'<button type="button" data-cmd="'+cmd+'" class="u2-btn '+cls+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
 const localBtn=(action,label,extra='')=>'<button type="button" class="u2-btn" data-ug="'+action+'" '+extra+'>'+label+'</button>';
 const source=o=>p.gear.includes(o)?'已穿戴':safe.items.includes(o)?'保险匣':vault.items.includes(o)?'仓库 · 第 '+(1+floor(o.gy/PAGE_ROWS))+' 页':'背包';
 const quality=o=>o.unique?'暗金':tiers[o.grade][0];
 const statName=s=>gmEsc(s).replace(/[%％]$/,'');
 const line=(a,b,cls='')=>'<div class="ug-line '+cls+'"><span>'+a+'</span><b>'+b+'</b></div>';
 const origin=o=>originText(o.key)?'　产地 · '+originText(o.key):'';
 const priceLine=o=>'<div class="ug-note">'+salePrice(o)+unitPriceText(o)+origin(o)+'</div>';
 function slot(idx){
  const o=p.gear[idx],focus=bagCursor.area==='gear'&&idx===bagCursor.idx;
  const label=gearSlotNames[idx]+(o?' · '+itemName(o)+' · '+gearStat(o)+' · '+gearScore(o)+'分':'（空）');
  const fitting=selected?.kind==='gear'&&selected!==o&&selected.type===idx;
  return '<div class="dollSlot ug-slot'+(o?' filled':'')+(o&&selected===o?' selected':'')+(focus?' kbFocus':'')+(fitting?' ug-target':'')+
   '" data-slot="'+idx+'" title="'+gmEsc(label)+'" aria-label="'+gmEsc(label)+'" '+
   (o?'data-item="'+o.id+'" style="--ug-quality:'+itemColor(o)+'"':'')+'>'+
   (o?sprite(o.key)+(o.tier?'<i class="ug-tier">'+numerals[o.tier]+'</i>':'')+
   (o.plus?'<i class="ug-plus">+'+o.plus+'</i>':''):'<span>'+gearSlotNames[idx]+'</span>')+'</div>'
 }
 function dressed(){
  const o=selected?.kind==='gear'&&!p.gear.includes(selected)?selected:null;
  const active=activeSets(),sets=Object.values(gearSets).filter(s=>active[s.id]>=2)
   .map(s=>'<span style="color:'+s.color+'">'+s.name+' '+active[s.id]+'/4</span>').join('　');
  return '<div class="ug-stage"><div class="ug-moon"></div><figure class="ug-avatar"><canvas id="u2-knight" aria-label="试穿预览" width="144" height="100"></canvas></figure>'+
   slots.map(slot).join('')+'</div><div class="ug-fitting">'+(o?icon('eye')+'试穿中 · '+title(o):'当前穿戴　'+(p.gear[0]?title(p.gear[0]):'备用剑'))+'</div>'+
   (bonusIds.length?'<div class="ug-sets">祝福　'+bonusIds.slice(0,2).map(boonLabel).join(' · ')+(bonusIds.length>2?'…':'')+'　暴伤 '+pct(stat('critDmg'))+'</div>':'')+
   (sets?'<div class="ug-sets">已生效　'+sets+'</div>':'')
 }
 // Never call d3Load for a preview. It would replace the live combat sheet.
 // Retain at most one alternative atlas and tint only its idle cell.
 let cached=null;
 function avatar(cv){
  if(!cv)return;
  const gear=p.gear.slice();
  if(selected?.kind==='gear')gear[selected.type]=selected;
  const familyKey=family(gear[0]?.key)||'sword',kind=family(gear[1]?.key)||'base';
  const book=d3Books[familyKey],f=book?.clips.idle?.frames[0];
  function fallback(){
   if(!cv.isConnected)return;
   dressedView(cv,gear,1,()=>local(65,78,1,()=>paintKnight(gaitPose())))
  }
  function paint(img){
   if(!cv.isConnected||!f||img.naturalWidth!==book.width||img.naturalHeight!==book.height)return fallback();
   const ctx=cv.getContext('2d');
   cv.width=f.w+4;cv.height=f.h+4;ctx.imageSmoothingEnabled=false;
   cv.parentElement.style.aspectRatio=cv.width+'/'+cv.height;
   if(kind!=='base'&&armorMetals[kind]&&clothDyes[kind]){
    const tile=b35Worn(kind,{...f,id:'u2-'+familyKey+'-'+f.id},img);
    ctx.drawImage(tile,2,2)
   }else ctx.drawImage(img,f.sx,f.sy,f.w,f.h,2,2,f.w,f.h)
  }
  if(!f||!D2.enabled){fallback();return}
  if(d3Loaded===familyKey&&b35Image){cached=null;paint(b35Image);return}
  if(cached?.key!==familyKey){
   const img=new Image();
   cached={key:familyKey,img};
   img.src='./assets/b35/'+familyKey+'.png?v=3301'
  }
  const img=cached.img;
  if(img.complete)paint(img);
  else{
   fallback();img.onload=()=>paint(img);img.onerror=fallback
  }
 }
 function rowValue(key,n){
  if(n==null)return '—';
  if(!n)return '0';
  const sign=(n<0)!==negAffixes.has(key)?'−':'+';
  return sign+(flatAffixes.has(key)?round(abs(n)):Number((abs(n)*100).toFixed(1))+'%')
 }
 function weaponDetail(o){
  const k=family(o.key),w=weaponFamilies[k],b=weaponBranch(k),spec=weaponSpec(o.key);
  const rate=stat('speed')-itemAffixVal(p.gear[0],'speed')+itemAffixVal(o,'speed');
  return '<div class="ug-group">'+(!weaponAvailable(k)?'<b class="ug-amber">'+weaponLockHint+'</b>':w?
   '<b>'+w.name+' Lv.'+weaponLevel(k)+' · '+b+' '+w['branch'+b+'Name']+(!home?' · 已锁定':'')+'</b><p>'+weaponBranchSummary(k,b)+'</p>':'')+
   (k==='sabre'&&o===p.gear[0]?'<p>'+sabreBonusLabel(trip?.flags||{},p.act?.moonActive||trip?.flags?.moonLinks>0)+'</p>':'')+
   (k==='spear'?'<p>'+spearLesson(b)+'</p>'+line(spec.tech.slice(0,3).join(' / '),'直刺 / '+WR.spear.sweepArc+'° / '+WR.spear.liftArc+'°'):'')+
   line('轻击 · 每秒 '+weaponRate(spec,rate)+' 次','首击 '+(weaponMove(k,0).reach/10).toFixed(1)+' 米')+
   line(weaponHeavyLabel(k),reachLabel(weaponMove(o.key,3)))+'</div>'
 }
 function traits(o){
  const rank=gearTiers[o.tier||0],imp=gearImplicits[o.key],word=gearRuneword(o);
  let html='<div class="ug-detail-title">'+title(o)+'</div>'+line(gearStat(o),'评分 '+gearScore(o))+
   '<div class="ug-note">'+quality(o)+' · '+rank.name+' · '+gearSlotNames[o.type]+' · 强化上限 +'+rank.maxPlus+'</div>';
  if(imp)html+=line('固有 · '+statName(affixRow(imp.key)?.[0]||imp.key),rowValue(imp.key,imp.val),'ug-implicit');
  for(const mod of gearMods(o)){
   const label=(mod.native?'原生 · ':'')+statName(mod.name)+(mod.stars?' <i>'+'★'.repeat(mod.stars)+'</i>':'');
   const value=(mod.roll>=1.1?'<i title="高品质词条">◆</i> ':'')+rowValue(mod.key,mod.value);
   html+=line(label,value)
  }
  if(o.sockets){
   html+='<div class="ug-group">'+line('镶嵌符文',(o.runes?.length||0)+' / '+o.sockets);
   for(let i=0;i<o.sockets;i++){
    const key=o.runes?.[i],rune=runeDefs[key];
    html+=rune?'<div class="ug-rune">'+sprite(key)+'<span>'+rune.name+'</span><b>'+rune[runeSlotKind(o.type)].txt+'</b></div>':'<div class="ug-note">◇　空符文孔</div>'
   }
   if(showAdvancedGear()&&word)html+='<p class="ug-cyan">共鸣 · '+word.name+'</p><p>'+word.desc+'</p>';
   html+='</div>'
  }
  const mythic=showAdvancedGear()&&mythicMods[o.mythicMod];
  if(mythic)html+='<div class="ug-group"><b class="ug-myth">神话 · '+mythic.name+'</b><p>'+mythic.desc+'</p></div>';
  const effect=traitText(o.key);
  if(effect)html+='<div class="ug-group ug-effect">'+effect+'</div>';
  if(o.type===0)html+=weaponDetail(o);
  const set=gearSets[itemSetMap[o.key]];
  if(set&&!o.unique){
   const count=setCount(set.id);
   html+='<div class="ug-group"><b style="color:'+set.color+'">当前套装 · '+set.name+'　'+count+'/4</b>'+
    [2,4].map(n=>'<p class="'+(count>=n?'ug-cyan':'ug-note')+'">'+n+' 件 · '+set['b'+n]+'</p>').join('')+'</div>'
  }
  const stars=[3,6,9].filter(n=>o['m'+n]).map(n=>'+'+n+' 精铸');
  return html+(stars.length?'<p class="ug-amber">'+stars.join('　')+'</p>':'')+priceLine(o)
 }
 // Both views preview the effects of applyLoadout without moving any items.
 function planChanges(lo){
  const {desired,hint}=resolveLoadoutGear(lo),rows=[];
  const add=(label,before,after)=>rows.push({label,before,after});
  desired.forEach((g,i)=>{
   const worn=p.gear[i];
   if(g!==worn)add(gearSlotNames[i],worn?name(worn):'空槽',g?name(g):'卸下')
  });
  if(lo.skills)for(const slot of skills){
   const id=lo.skills[slot],current=equippedSkill(slot);
   if(id&&skillDefs[id]?.slot===slot&&skillRank(id)>0&&current.id!==id)add('技能',current.name,skillDefs[id].name)
  }
  if(lo.weaponBranches)for(const key of career.unlockedWeapons){
   const w=weaponFamilies[key],b=lo.weaponBranches[key]==='B'&&canUseWeaponB(key)?'B':'A';
   if(w&&b!==weaponBranch(key))add(w.name,w['branch'+weaponBranch(key)+'Name'],w['branch'+b+'Name'])
  }
  if(lo.oath!==undefined&&career.oath!==lo.oath&&(lo.oath===''||career.unlockedOaths.includes(lo.oath)))
   add('誓约',currentOath()?.name||'未立誓',lo.oath?DB.byCode('class_oath',lo.oath)?.name||'未知':'卸下');
  if(lo.glyphs)for(const id of Object.keys(skillDefs)){
   const from=skillGlyph(id),to=lo.glyphs[id]==='B'?'B':'A';
   if(from!==to&&skillRank(id)>=2)add(skillDefs[id].name,skillGlyphs[id][from].name,skillGlyphs[id][to].name)
  }
  if(validTree(lo.ranks,career.level)&&(JSON.stringify(lo.ranks)!==JSON.stringify(career.ranks)||JSON.stringify(lo.cores||[])!==JSON.stringify(career.cores)))add('星盘','当前配置','使用方案配置');
  const missing=desired.map((g,i)=>lo.ids[i]&&g?.id!==lo.ids[i]?gearSlotNames[i]:'').filter(Boolean);
  return {desired,hint:missing.length===1?'缺少'+missing[0]+'，保留现有'+missing[0]:hint,rows}
 }
 function presetPanel(){
  const lo=loadouts[preset],out=['<div class="ug-plans">'];
  numerals.forEach((n,i)=>out.push(localBtn('choose-'+i,'方案 '+n,'aria-pressed="'+(i===preset)+'"')));
  out.push('</div><div class="ug-scroll" data-ug-scroll="plan">');
  if(lo){
   const {hint,rows}=planChanges(lo);
   if(hint)out.push('<p class="ug-amber">'+hint+'</p>');
   out.push(rows.map(r=>line(r.label,r.after)).join('')||'<p class="ug-note">穿戴与构筑无变化</p>')
  }else out.push('<p class="ug-note">空方案 · 可保存当前穿戴与构筑。</p>');
  out.push('</div><div class="ug-plan-actions">');
  // Commands stay on their established data-cmd path: selecting a slot never applies it.
  for(let i=0;i<3;i++)out.push('<div '+(i!==preset?'hidden':'')+'>'+
   (confirmPreset===i?'<p class="ug-amber">原方案 '+numerals[i]+' 将被覆盖</p>'+localBtn('cancel-save','取消')+button('saveLoadout-'+i,'确认覆盖'):
   button('applyLoadout-'+i,'应用方案','primary',!loadouts[i])+(loadouts[i]?localBtn('overwrite','保存到此方案'):button('saveLoadout-'+i,'保存当前')) )+'</div>');
  return out.join('')+'</div>'
 }
 function left(){
  syncItem();
  const attrKey=gpState.connected?'　LB':!mobile&&logicalKey('KeyI')==='KeyI'?'　I':'';
  const o=selected||p.gear[0];
  const detail=tab==='details'&&o?.kind==='gear'?traits(o):'<p class="ug-note">选中装备可查看词条与来源。</p>';
  const label=tab==='plans'?'流派方案':'试穿预览';
  return '<section class="ug-left"><div class="ug-tabs">'+
   [['preview',label],['details','装备详情']].map(([id,txt])=>{
    const active=id===tab||(tab==='plans'&&id==='preview');
    return '<button type="button" class="u2-tab'+(active?' on':'')+'" data-ug="'+id+'" aria-pressed="'+active+'">'+txt+'</button>'
   }).join('')+'</div><div class="ug-view">'+
   (tab==='plans'?'':tab==='details'?'<div class="ug-scroll ug-details" data-ug-scroll="detail">'+detail+'</div>':dressed())+
   (home?'<div class="ug-preset" '+(tab==='plans'?'':'hidden')+'>'+presetPanel()+'</div>':'')+
   '</div><div class="ug-profile"><span>'+sprite('bottle')+' ×'+p.pots+'</span><span>评分 <b>'+totalGearScore()+'</b></span>'+
   '<button type="button" class="u2-btn" data-do="attributes" '+(bagCursor.carry?'disabled':'')+'>角色属性'+attrKey+'</button>'+
   (home?localBtn(tab==='plans'?'preview':'plans',tab==='plans'?'返回':'方案'):'')+'</div></section>'
 }

 function qualityInfo(o){
  if(!o)return '<div class="ug-object ug-empty"><strong>◇</strong><span>当前穿戴</span><b>空槽</b><small>—</small></div>';
  const label=p.gear.includes(o)?'当前穿戴':o.kind==='gear'?'选中装备':'';
  return '<div class="ug-object">'+sprite(o.key)+'<span>'+label+'</span>'+title(o)+
   '<small>'+quality(o)+(o.kind==='gear'?' · '+gearTiers[o.tier||0].label:' · '+itemClass(o))+' · <span class="ug-size">'+size(o)+'</span></small></div>'
 }
 function compare(o){
  const worn=p.gear.includes(o),cur=worn?null:p.gear[o.type];
  const main=n=>n==null?'—':n===0?'0':'+'+(isFlatGear(o.type)?n:Number((100*n).toFixed(1))+'%');
  function row(label,a,b,fmt=String){
   const delta=worn?0:(b??0)-(a??0),dir=delta>1e-5?'better':delta<-1e-5?'worse':'';
   const value=n=>n==null?'—':fmt(n);
   return '<div class="ug-stat"><span>'+label+'</span>'+(worn?'':'<span>'+value(a)+'</span>')+
    '<strong class="'+dir+'">'+value(b)+'<i>'+(dir?delta>0?'↑':'↓':'')+'</i></strong></div>'
  }
  const old=gearAllAffixes(cur),next=gearAllAffixes(o);
  const groups=['<div class="ug-items">'+(worn?'':qualityInfo(cur))+qualityInfo(o)+'</div>',
   '<div class="ug-compare'+(worn?' ug-single':'')+'">',row('评分',cur?gearScore(cur):null,gearScore(o)),
   row(statName(cfg.gear[o.type][1]),cur?.val,o.val,main)];
  const keys=new Set([...Object.keys(next),...Object.keys(old)]);
  for(const key of keys){
   const a=affixRow(key);
   if(a)groups.push(row(statName(a[0]),old[key],next[key],v=>rowValue(key,v)))
  }
  if(!o.type)groups.push(row('武器秒伤',cur?weaponDps(cur):null,weaponDps(o),v=>v.toFixed(1)));
  if(o.sockets||cur?.sockets)groups.push(row('符文孔',cur?.sockets,o.sockets||0));
  groups.push('</div>');
  const myth=o.mythicMod&&showAdvancedGear()&&mythicMods[o.mythicMod],word=showAdvancedGear()&&gearRuneword(o);
  if(myth)groups.push('<p class="ug-myth">神话 · '+myth.name+'</p>');
  if(word)groups.push('<p class="ug-cyan">共鸣 · '+word.name+'</p>');
  if(o.unique||heritage.has(o.key)||extraTraits[o.key])groups.push('<div class="ug-effect">'+traitText(o.key)+'</div>');
  if(!worn&&cur&&(cur.unique||cur.mythicMod&&showAdvancedGear()||heritage.has(cur.key)||extraTraits[cur.key]))
   groups.push('<details><summary>当前穿戴 · 特殊效果</summary>'+traits(cur)+'</details>');
  if(!o.type&&weaponAvailable(o.key)){
   const k=family(o.key),b=weaponBranch(k),w=weaponFamilies[k];
   if(w)groups.push('<p class="ug-note">'+w.name+' Lv.'+weaponLevel(k)+' · '+b+' '+w['branch'+b+'Name']+(!home?' · 已锁定':'')+'</p>')
  }
  return groups.join('')
 }
 function itemInfo(o){
  const desc=o.kind==='currency'&&home?'营地消费优先使用随身金币，不足时再从仓库扣除。':describe(o);
  return '<div class="ug-alone">'+qualityInfo(o)+'</div><div class="ug-description">'+(desc||'')+'</div>'+priceLine(o)
 }
 function protection(o){
  if(safe.items.includes(o))return '<span class="ug-cyan">'+(o.kind==='gear'&&exCargoField()&&trip.ex.riskVersion?exRiskLabel(o,true):'匣内保护 · 阵亡不丢失')+'</span>';
  if(!exCargoField())return '';
  if(o.kind==='currency'&&trip.ex.riskVersion)return exRiskText('coin');
  if(o.kind!=='gear')return '';
  const label=trip.ex.riskVersion?exRiskLabel(o,false):exCargoProtected(o)?'原出征装备 · 受保护':'阵亡将失去此件';
  return '<span class="'+(exCargoProtected(o)?'ug-cyan':'ug-amber')+'">'+label+'</span>'
 }
 function buttons(o,bank){
  const stored=vault.items.includes(o),inSafe=safe.items.includes(o),worn=p.gear.includes(o);
  let main='',notice='',options=[],extras='';
  if(inSafe){
   main=button('fromSafe','取回背包','primary')
  }else if(bank){
   const verb=stored?'取到背包':'存入仓库';
   const items=stored?p.bag:vault.items;
   const free=stored?bagFreeArea():VW*vaultRows()-items.reduce((sum,it)=>sum+it.w*it.h,0);
   // Do not preclude auto-fit/auto-sort where the original transfer may succeed.
   const full=o.kind==='gear'&&free<o.w*o.h;
   main=button('transfer',full?(stored?'背包空间不足':'仓库空间不足'):verb,'primary',full);
   if(o.count>1)options.push(button('half',(stored?'取出 ':'存入 ')+floor(o.count/2)+' 份'));
   if(o.kind==='gear')options.push(localBtn('info',vaultDetails?'查看对比':'装备详情','aria-pressed="'+vaultDetails+'"'));
   extras=U2Vault.actions(o)
  }else if(worn){
   const full=bagFreeArea()<o.w*o.h;
   main=button('remove','卸回背包','primary',full);
   notice=full?'背包空间不足，至少需要 '+size(o)+' 格':'卸下占用 '+size(o)+' 格';
   if(home&&!o.type&&advancedBuild()){
    const ready=canUseWeaponB(family(o.key));
    options.push(button('bagBranch',ready?'切换分支':'精通 Lv.'+mastery.branchLevel+' 解锁分支','',!ready))
   }
  }else if(o.kind==='gear'){
   const old=p.gear[o.type];
   if(!weaponAvailable(o.key))notice=weaponLockHint;
   else if(old&&!locate(p.bag.filter(q=>q!==o),old))notice='旧装备无法放回，请先整理背包';
   main=button('equip','穿戴装备','primary',!!notice)
  }else if(o.kind==='flash'&&dark())main=button('flash','照明','primary');
  else if(o.kind==='return'&&!home)main=button('recall','使用回城卷轴','primary');
  else if(o.kind==='potion')main=button('consume','补充血瓶','primary');
  else if(o.kind==='tonic'&&!home)main=button('consume','使用药剂','primary');
  else if(o.kind==='tome'&&home)main=button('consume','研习技能','primary');
  if(!worn&&!inSafe){
   if(o.kind!=='currency')options.push(button('toggleLock',icon('lock')+(o.locked?'解锁':'锁定'),'ug-lock'+(o.locked?' locked':'')));
   if(!stored&&p.bag.includes(o)&&(!bank||U2Bag.safeOpen())){
    const ok=exCargoSafe(o);
    if(!main&&ok)main=button('toSafe','存入保险匣','primary');
    else options.push(button('toSafe',icon('safe')+'入匣','ug-safe',!ok))
   }
   if(!bank){
    const confirm=confirmDropId===o.id;
    const label=home?(confirm?'确认销毁':'销毁'):(confirm?'确认丢弃':'丢到地上');
    options.push(button('dropItem',icon('drop')+label,'ug-drop',!!o.locked||home&&o.kind==='escort'))
   }
  }
  const tag=protection(o);
  return '<div class="ug-actions">'+extras+
   (tag?'<div class="ug-risk">'+tag+'</div>':'')+(notice?'<div class="ug-notice">'+notice+'</div>':'')+
   (main?'<div class="ug-main">'+main+'</div>':'')+
   (options.length?'<div class="ug-tools">'+options.join('')+'</div>':'')+'</div>'
 }
 function right(){
  syncItem();
  const o=selected,bank=modal==='vault';
  if(!o||!o.known)return '<section class="ug-right ug-idle">'+sprite(bank?'seal':'sword')+'<h3>选中物品查看详情</h3><p>背包剩余 '+bagFreeArea()+' 格</p><p class="ug-note">'+(bank?'选择物品后可在仓库与背包间存取':'选中装备可试穿，确认穿戴后生效')+'</p></section>';
  const gear=o.kind==='gear';
  const src=(o.locked?'已锁定　':'')+(bank&&!safe.items.includes(o)?(vault.items.includes(o)?source(o)+' → 背包':'背包 → 仓库'):source(o));
  const content=gear?(bank&&vaultDetails?traits(o):compare(o)):itemInfo(o);
  return '<section class="ug-right"><div class="ug-source">'+src+'</div>'+
   '<div class="ug-scroll" data-ug-scroll="'+(bank&&vaultDetails?'vaultInfo':'compare')+'">'+content+'</div>'+
   buttons(o,bank)+'</section>'
 }
 function mount(){
  const pane=el('panel');
  pane.querySelectorAll('[data-ug-scroll]').forEach(node=>{
   if(node.closest('[hidden]'))return;
   const id=node.dataset.ugScroll;
   node.scrollTop=scroll[id]||0;
   // A real button keeps clipped facts reachable by controller even on
   // platforms with overlay scrollbars. Keep the primary action first.
   const more=document.createElement('button');
   more.className='ug-flip';more.type='button';
   node.closest('.ug-left,.ug-right').append(more);
   function update(){
    if(!node.isConnected)return;
    scroll[id]=node.scrollTop;
    const end=node.scrollHeight-node.clientHeight;
    const bottom=node.scrollTop>=end-1;
    more.hidden=end<2;
    more.classList.toggle('back',bottom);
    more.title=bottom?'回到顶部':'下翻查看更多';
    more.setAttribute('aria-label',more.title);
    node.classList.toggle('ug-clipped',!bottom)
   }
   more.addEventListener('click',e=>{
    e.stopPropagation();
    node.scrollTop=more.classList.contains('back')?0:node.scrollTop+node.clientHeight*.86;
    update()
   });
   node.addEventListener('scroll',update,{passive:true});
   node.querySelector('details')?.addEventListener('toggle',update);
   update()
  });
  avatar(pane.querySelector('#u2-knight'))
 }
 document.addEventListener('click',e=>{
  const control=e.target.closest('[data-ug],[data-cmd]');
  if(!control||control.disabled||!control.closest('.ug-left,.ug-right'))return;
  const action=control.dataset.ug;
  if(!action){confirmPreset=-1;return}
  e.preventDefault();e.stopPropagation();
  if(drag||!['inventory','vault'].includes(modal))return;
  confirmPreset=-1;
  if(action==='info')vaultDetails=!vaultDetails;
  else if(action==='overwrite')confirmPreset=preset;
  else if(action.startsWith('choose-')){preset=Number(action.slice(7));scroll.plan=0}
  else if(action!=='cancel-save')tab=action;
  const pad=gpState.focusEl===control;
  renderCargo();
  const next=el('panel').querySelector('[data-ug="'+action+'"]')||
    el('panel').querySelector('[data-ug="cancel-save"],[data-ug="overwrite"],[data-ug="preview"]');
  if(next){
   if(pad)gpSetFocus(next);
   else if(!e.detail)next.focus({preventScroll:true})
  }
 },true);
 return {left,right,mount,reset,preview,slotAt,slotPosition,planChanges}
})();
