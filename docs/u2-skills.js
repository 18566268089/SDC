'use strict';
// Selection and glyph inspection are local to the book. Only the existing
// skEquip, skGlyph and skUp commands change the character or spend resources.
const U2Skills=(()=>{
 const rank=['未习得','Ⅰ 阶','Ⅱ 阶','Ⅲ 阶'];
 const slotName={dash:'位移',wheel:'核心',star:'终结'};
 const padKey={dash:'RB',wheel:'LT',star:'RT'};
 const key=k=>gpState.connected?padKey[k]:mobile?slotName[k]:keyName(primaryKey[k]);
 const bindings=text=>text.replace(/\b[QER]\b/g,ch=>key(({Q:'dash',E:'wheel',R:'star'})[ch]));
 let glyphView=false,preview='',previous='';
 function reset(){glyphView=false;preview='';previous=''}
 function command(cmd){
  const [action,arg]=cmd.split('-');
  if(action==='ukSlot'&&skills.includes(arg)){
   focusedSkill=equippedSkill(arg).id;skillNote='';reset()
  }else if(action==='ukView'&&['ranks','glyphs'].includes(arg)){
   glyphView=arg==='glyphs';skillNote=''
  }else if(action==='ukGlyph'&&['A','B'].includes(arg)){
   preview=arg;skillNote=''
  }else if(action==='ukMore'){
   const pane=el('panel').querySelector('.uk-rows');
   if(pane)pane.scrollTop=pane.scrollTop+pane.clientHeight>=pane.scrollHeight-1?0:pane.scrollTop+pane.clientHeight*.85;
   return true
  }else return false;
  panel('tree');return true
 }
 const pick=(cmd,css,on,text)=>'<button type="button" class="'+css+'" data-do="'+cmd+'" aria-pressed="'+on+'">'+text+'</button>';
 const act=(cmd,text,on,disabled)=>'<button type="button" class="u2-btn'+(on?' primary':'')+'" data-do="'+cmd+'"'+(disabled?' disabled':'')+'>'+text+'</button>';
 const glyphName=sk=>skillGlyphs[sk.id][activeSkillGlyph(sk.id)]?.name||'';
 function slotBar(slot){
  return '<div class="uk-slots" role="group" aria-label="已装配技能">'+skills.map(k=>{
   const sk=equippedSkill(k),glyph=advancedBuild()&&glyphName(sk);
   return pick('ukSlot-'+k,'uk-slot',k===slot,
    '<span class="uk-key">'+key(k)+'</span>'+art(sk.id)+'<b>'+sk.name+'</b><span class="uk-loaded">已装　'+rank[skillRank(sk.id)]+'</span>'+
    (glyph?'<small>'+glyph+'</small>':''))
  }).join('')+'</div>'
 }
 function choices(sk){
  const current=equippedSkill(sk.slot);
  return '<div class="uk-list"><div class="uk-list-head"><strong>'+key(sk.slot)+' 槽</strong><span>已习得 '+skillBySlot[sk.slot].filter(id=>skillRank(id)>0).length+' / '+skillBySlot[sk.slot].length+'</span></div>'+
   skillBySlot[sk.slot].map(id=>{
    const row=skillDefs[id],r=skillRank(id),installed=current.id===id;
    return pick('skPick-'+id,'uk-choice'+(!r?' uk-unlearned':''),sk.id===id,art(id)+
     '<span><b>'+row.name+'</b><small>'+row.tag+'</small></span><span class="uk-state'+(installed?' uk-on':'')+'">'+(installed?'已装配':rank[r])+'</span>')
   }).join('')+'</div>'
 }
 function summary(sk,label){
  const r=skillRank(sk.id),glyph=advancedBuild()&&glyphName(sk);
  const base=sk.cd.toFixed(1),cd=((sk.cd-(sk.id==='dash'&&r>=2?GR.dash.cd:0))*stat('cd')).toFixed(1);
  return '<div class="uk-summary"><div class="uk-title"><span>'+label+'</span><strong>'+sk.name+'</strong><span>'+rank[r]+'</span>'+trackBadge(sk.trackColor)+'</div>'+
   '<div class="uk-meta">'+(base===cd?'冷却 ':'基础冷却 '+base+' → ')+'<b>'+cd+' 秒</b>'+(glyph?'<span>已启用 · '+glyph+'</span>':'<span>'+sk.tag+'</span>')+'</div></div>'
 }
 function tiers(sk){
  return '<div class="uk-tiers">'+[1,2,3].map(n=>'<div class="uk-tier'+(skillRank(sk.id)>=n?' uk-learned':'')+'"><span>'+rank[n]+'</span><div>'+bindings(sk['t'+n])+'</div></div>').join('')+'</div>'
 }
 function glyphs(sk){
  const active=activeSkillGlyph(sk.id);
  const pair=['A','B'].map(b=>{
   const g=skillGlyphs[sk.id][b];
   return pick('ukGlyph-'+b,'uk-glyph',b===preview,'<span class="uk-title"><strong>'+g.name+'</strong><span>'+g.tag+'</span>'+
    (active===b?'<em>已启用</em>':'')+'</span><span>'+bindings(g.desc)+'</span>')
  }).join('');
  const hint=!home?'远征中仅可查看':!active?'技能达到 Ⅱ 阶后可切换铭文':
   '切换铭文不消耗金币'+(sk.id!==equippedSkill(sk.slot).id?'，不会装配此技能':'');
  return '<div class="uk-pair">'+pair+'</div><div class="uk-glyph-action"><span>'+hint+'</span>'+
   (active&&home?act('skGlyph-'+preview,active===preview?'当前已启用':'启用「'+skillGlyphs[sk.id][preview].name+'」',false,active===preview):'')+'</div>'
 }
 function actions(sk,installed){
  const r=skillRank(sk.id),tome=sk.tomeKey&&countCampItem(sk.tomeKey)>0;
  let cost='',buttons='';
  if(!home){
   cost='远征中仅可查看，回营后可研习和装配。'
  }else if(!r){
   cost=tome?'消耗「'+catalog[sk.tomeKey][1]+'」 ×1':sk.unlockTip;
   if(tome||sk.goldUnlock)buttons=act('skUp-'+sk.id,tome?'使用残卷习得':'习得 · '+Econ.format(Econ.gold(sk.goldUnlock))+' 金',true,!tome&&campGold()<Econ.gold(sk.goldUnlock))
  }else if(r<3){
   const up=skillUpgradeCost(sk.id),items=[['dust',up.dust],['erodeCore',up.erode],['nightCore',up.night]].filter(([,n])=>n);
   const price=(text,ok)=>ok?text:'<span class="uk-short">'+text+'</span>';
   const canPay=campGold()>=up.gold&&items.every(([k,n])=>countCampItem(k)>=n);
   cost=tome?'消耗「'+catalog[sk.tomeKey][1]+'」 ×1，免除其他消耗':
    [price(Econ.format(up.gold)+' 金',campGold()>=up.gold),...items.map(([k,n])=>price(catalog[k][1]+' ×'+n,countCampItem(k)>=n))].join(' · ');
   buttons=act('skUp-'+sk.id,'研习至 '+rank[r+1],installed,!canPay&&!tome)
  }else cost='已达 Ⅲ 阶';
  if(home&&r&&!installed)buttons+=act('skEquip-'+sk.id,'装配'+sk.name,true,false);
  return '<div class="uk-actions"><div class="uk-cost">'+(skillNote?'<div class="uk-notice" role="status">'+U2UI.escape(skillNote)+'</div>':'')+
   (cost?(home&&r>0&&r<3?'研习消耗　':'')+cost:'')+'</div>'+buttons+'</div>'
 }
 function html(){
  const sk=skillDefs[focusedSkill]||equippedSkill(skills[0]),current=equippedSkill(sk.slot),same=sk.id===current.id;
  if(previous!==sk.id){previous=sk.id;preview=skillGlyph(sk.id);glyphView=false}
  const available=advancedBuild(),show=available&&glyphView;
  const tabs=pick('ukView-ranks','u2-tab',!show,same?'招式效果':'效果对比')+
    (available?pick('ukView-glyphs','u2-tab',show,sk.name+' · 铭文'):'<span class="uk-hint">'+advancedHint+'</span>');
  return '<section class="uk-book">'+slotBar(sk.slot)+'<div class="uk-main">'+choices(sk)+'<div class="uk-inspect">'+
   '<div class="uk-compare'+(same?' uk-single':'')+'">'+summary(current,'已装配')+(same?'':summary(sk,'候选'))+'</div>'+
   '<div class="uk-tabs">'+tabs+'<button type="button" hidden class="uk-more" data-do="ukMore">下翻 ▾</button></div>'+
   '<div class="uk-rows">'+(show?glyphs(sk):'<div class="uk-compare'+(same?' uk-single':'')+'">'+tiers(current)+(same?'':tiers(sk))+'</div>')+'</div>'+
   actions(sk,same)+'</div></div></section>'
 }
 function mount(){
  const node=el('panel').querySelector('.uk-rows'),btn=el('panel').querySelector('.uk-more');
  if(!node||!btn)return;
  function refresh(){
   btn.hidden=node.scrollHeight<=node.clientHeight+1;
   btn.textContent=node.scrollTop+node.clientHeight>=node.scrollHeight-1?'回顶 ▴':'下翻 ▾'
  }
  node.addEventListener('scroll',refresh,{passive:true});
  refresh()
 }
 return {html,command,mount,reset,key}
})();
