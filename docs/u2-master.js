'use strict';
// The master owns only the inspected option. Equipping and learning stay in the game.
const U2Master=(()=>{
 const numerals=['Ⅰ','Ⅱ','Ⅲ'];
 let oath='',preset=0,confirming=false,feedback='',bad=false,restore='';
 const esc=value=>U2UI.escape(String(value));
 function reset(){
  oath='';preset=0;confirming=false;feedback='';bad=false;restore=''
 }
 const pick=(cmd,chosen,label,cls='')=>'<button type="button" class="um-pick '+cls+'" aria-pressed="'+chosen+'" data-do="'+cmd+'">'+label+'</button>';
 const action=(cmd,label,disabled=false,style='')=>'<button type="button" class="u2-btn '+style+'" data-do="'+cmd+'"'+(disabled?' disabled':'')+'>'+label+'</button>';
 const icon=k=>'<span class="um-icon"><span data-sprite="'+k+'"></span></span>';
 const progress=ratio=>'<div class="um-track"><i style="width:'+pct(clamp(ratio,0,1))+'"></i></div>';
 const title=(heading,meta='')=>'<div class="um-list-title"><b>'+heading+'</b><span>'+meta+'</span></div>';
 const frame=(left,detail,cls)=>'<div class="um-page um-'+cls+'"><section class="um-list">'+left+'</section><section class="um-detail">'+detail+'</section></div>';
 function weapons(){
  const held=currentWeapon(),keys=playableWeapons().filter(k=>weaponFamilies[k]);
  if(!keys.includes(masterWeapon))masterWeapon=keys.includes(held)?held:keys[0];
  const k=masterWeapon,w=weaponFamilies[k],lv=weaponLevel(k),xp=career.weaponXp[k]||0;
  const limit=mastery.kills[lv],branch=weaponBranch(k),available=weaponAvailable(k),wish=career.weaponWish===k;
  const list=[held,...keys].filter((key,i,a)=>keys.includes(key)&&a.indexOf(key)===i).map(key=>{
   const unlocked=weaponAvailable(key),heldNow=key===held;
   const info=!unlocked?'待解锁':heldNow?'手持':career.weaponWish===key?'心愿':weaponLevel(key)===mastery.kills.length?'大师':'Lv.'+weaponLevel(key);
   return pick((unlocked?'weaponFamily-':'umWeapon-')+key,k===key,icon(key)+'<b>'+weaponFamilies[key].name+'</b><small>'+info+'</small>',!unlocked?'um-locked':heldNow?'um-held':'')
  }).join('');
  const left=title('武器精通',keys.filter(k=>weaponAvailable(k)).length+' / '+keys.length+' 已解锁')+'<div class="um-weapons">'+list+'</div>';
  const [atThree,atFive,typeA,typeB]=mastery.rewards[k]||['专属精通','大师精通','分支 A','分支 B'];
  const head='<div class="um-hero">'+icon(k)+'<div><h3>'+w.name+'<em>'+(available?(limit?'Lv.'+lv:'大师')+'　'+xp+(limit?' / '+limit:'')+' 击杀':'未解锁')+'</em></h3>'+
   (available?progress(limit?xp/limit:1):'')+'</div>'+
   (available?action('weaponWish',wish?'取消心愿':'设为心愿 ×'+WR.wishWeight,!home,'um-wish'):'')+'</div>';
  const open=advancedBuild(),other=branch==='A'?'B':'A',locked=other==='B'&&!canUseWeaponB(k);
  const groups=(open?[branch,other]:['A']).map(b=>{
   const on=available&&branch===b;
   const desc=k==='knife'&&b==='A'&&lv>=3?'穿背 '+WR.knife.capUp+' 层直伤满爆':w['branch'+b+'Desc'];
   return '<section class="um-branch'+(on?' current':'')+'"><header><b>'+(on?'当前':available?'候选':'预览')+' · '+b+'</b><strong>'+w['branch'+b+'Name']+'</strong></header><p>'+desc+'</p><small>'+(b==='A'?typeA:typeB)+'</small></section>'
  }).join('');
  const perks=['攻击 +'+pct(mastery.power[2])+(k==='sword'?'':' · 派生窗口 +'+mastery.window+' 秒'),'耐耗 −'+pct(1-mastery.cost)+' · '+atThree,'攻击升至 +'+pct(mastery.power[4])+' · 重击倍率 +'+pct(mastery.heavy-1),atFive];
  const rewards='<div class="um-rewards">'+perks.map((value,i)=>'<div class="'+(lv>=i+2&&available?'um-on':'')+'"><b>Lv.'+(i+2)+' · '+mastery.kills[i+1]+' 杀</b><span>'+value+'</span></div>').join('')+'</div>';
  const req=available?null:weaponUnlockProgress(k);
  const control=!available?'<span class="um-warning">解锁条件　'+req.building+'　'+req.detail+'</span>':!open?advancedHint:
   action('weaponBranch-'+other,!home?'远征中锁定':locked?'精通 Lv.'+mastery.branchLevel+' 解锁分支 '+other:'免费切换至 '+other+' · '+w['branch'+other+'Name'].split('（')[0],locked||!home,'primary');
  return frame(left,head+'<div class="um-scroll"><p class="um-hook">'+w.hookDesc+'</p><div class="um-branches">'+groups+'</div>'+rewards+'</div>'+
   '<div class="um-controls">'+(available?'<small>设为心愿后，地牢装备与鸦羽武器盲盒<br>中该武器的权重变为 '+WR.wishWeight+' 倍</small>':'')+control+'</div>','weapon')
 }
 function oaths(){
  const all=DB.all('class_oath'),known=career.unlockedOaths;
  if(!all.some(o=>o.code===oath))oath=career.oath||all[0].code;
  const list=all.map(item=>{
   const state=career.oath===item.code?'已立誓':known.includes(item.code)?'已领悟':oathProgress(item.code).ready?'可领悟':'待领悟';
   return pick('umOath-'+item.code,oath===item.code,'<i style="--um-lamp:'+item.color+'"></i><b>'+item.name+'</b><small>'+state+'</small>',career.oath===item.code?'um-held':'')
  }).join('');
  const left=title('职业誓约',known.length+' / '+all.length+' 已领悟')+'<div class="um-oaths">'+list+'</div>';
  const o=DB.byCode('class_oath',oath),has=known.includes(oath),on=career.oath===oath,rule=oathProgress(oath);
  const labels=['','Ⅰ','Ⅱ','Ⅲ'],tier=oathTier();
  const head='<h3><i style="--um-lamp:'+o.color+'"></i>'+o.name+'<em>'+o.role+'</em></h3>';
  const stages=[1,2,3].map(n=>{
   const stage=n>tier?(n===2?'世界 Ⅱ 或 Lv.25':'世界 Ⅲ 或 Lv.45'):on?'生效中':has?'可启用':'待领悟';
   return '<div class="um-stage'+(n<=tier&&on?' um-on':'')+'"><header><b>'+labels[n]+'</b><strong>'+o['t'+n+'Name']+'</strong><span>'+stage+'</span></header><p>'+o['t'+n+'Desc']+'</p></div>'
  }).join('');
  const ruleInfo=has?'当前誓约　'+(currentOath()?.name||'尚未立誓'):rule.hint+progress(rule.progress);
  const recommend='<p class="um-hook">推荐搭配　'+o.weaponHint+' · '+(o.code==='duelist'?'守誓':buildTracks[o.trackColor][2])+'星支 · 同色祝福 '+trackBadge(o.trackColor)+'</p>';
  const button=action('mOath-'+oath,on?'当前誓约':has?'免费切换至'+o.name:rule.ready?'领悟并激活':'尚未解锁',on||!home||!has&&!rule.ready,'primary');
  return frame(left,head+'<div class="um-scroll">'+recommend+stages+'</div><div class="um-controls"><small>'+ruleInfo+'</small>'+button+'</div>','oath')
 }
 function plans(){
  const lo=loadouts[preset],num=numerals[preset];
  const list=numerals.map((n,i)=>{
   const slot=loadouts[i],label=slot?slot.ids.filter(Boolean).length+' 件装备':'空方案';
   return pick('umPlan-'+i,i===preset,'<b>方案 '+n+'</b><small>'+label+'</small>')
  }).join('');
  const left=title('流派方案','与背包共用')+'<div class="um-plans">'+list+'</div>'+
   '<div class="um-summary"><b>当前配装</b><span>'+weaponFamilies[currentWeapon()].name+' · '+weaponBranch()+'　'+(currentOath()?.name||'无誓约')+'</span>'+
    '<span>'+skills.map(slot=>equippedSkill(slot).name).join(' / ')+'</span></div>';
  const titleText='方案 '+num;
  if(confirming&&lo){
   const detail='<h3>覆盖'+titleText+'</h3><div class="um-confirm"><strong>将用当前配装覆盖'+titleText+'</strong><p>原有装备、技能、铭文、星盘、武器分支和誓约记录将被替换。</p><p>取消后可继续查看差异。</p></div>'+
    '<div class="um-controls">'+action('umCancel','取消，保留原记录',false,'um-safe')+action('umConfirm','确认覆盖'+titleText,false,'um-danger')+'</div>';
   return frame(left,detail,'plan')
  }
  const change=lo&&U2Gear.planChanges(lo);
  const note=change?.hint?'<p class="um-warning">'+esc(change.hint)+'</p>':'';
  const summary=lo?(lo.skills?skills.map(slot=>skillDefs[lo.skills[slot]]?.name||'保留现有').join(' / '):'保留现有技能'):'尚未保存';
  const diff=change?.rows.length?'<div class="um-changes"><div><b>将要替换</b><b>当前</b><b>'+titleText+'</b></div>'+
   change.rows.map(r=>'<div><span>'+r.label+'</span><span>'+r.before+'</span><b>'+r.after+'</b></div>').join('')+'</div>':
   '<div class="um-empty">'+(lo?'穿戴与构筑无变化':'保存当前装备、技能、铭文、星盘、武器分支和誓约')+'</div>';
  const detail='<div class="um-comparison npcCard"><h3>'+titleText+'<em>'+summary+'</em></h3>'+note+'<div class="um-scroll">'+diff+'</div>'+
    '<div class="um-feedback'+(bad?' um-warning':'')+'" role="status">'+esc(feedback)+'</div>'+
    '<div class="um-controls">'+action('mSaveBD-'+preset,lo?'保存到此方案':'保存当前配装',!home,lo?'':'primary')+(lo?action('mLoadBD-'+preset,'应用'+titleText,!home,'primary'):'')+'</div></div>';
  return frame(left,detail,'plan')
 }
 function html(){
  if(masterTab!=='presets'){confirming=false;feedback=''}
  return masterTab==='oath'?oaths():masterTab==='presets'?plans():weapons()
 }
 function refresh(focus=''){
  restore=focus;panel('master')
 }
 function cancel(){
  if(!confirming||modal!=='master')return false;
  confirming=false;refresh('umPlan-'+preset);return true
 }
 function command(raw){
  if(modal!=='master')return false;
  const [cmd,value]=raw.split('-'),i=Number(value);
  if(cmd==='umCancel'||confirming&&cmd==='back')return cancel();
  if(cmd==='umWeapon'&&playableWeapons().includes(value)){
   masterWeapon=value;refresh(raw);return true
  }
  if(cmd==='umOath'&&masterTab==='oath'&&DB.byCode('class_oath',value)){
   oath=value;refresh(raw);return true
  }
  if(masterTab!=='presets')return false;
  if(cmd==='umPlan'&&Number.isInteger(i)&&i>=0&&i<3){
   preset=i;confirming=false;feedback='';refresh(raw);return true
  }
  if(['mSaveBD','mLoadBD','umConfirm'].includes(cmd)){
   if(!home||cmd!=='umConfirm'&&i!==preset)return true;
   if(cmd==='umConfirm'&&(!confirming||!loadouts[preset]))return true;
   if(cmd==='mSaveBD'&&loadouts[preset]){
    confirming=true;feedback='';refresh('umCancel');return true
   }
   if(cmd==='mLoadBD'&&(confirming||!loadouts[preset]))return true;
   confirming=false;
   const ok=cmd==='mLoadBD'?applyLoadout(preset):saveLoadout(preset);
   feedback=message;bad=!ok||errorMsg;
   refresh('umPlan-'+preset);return true
  }
  confirming=false;
  return false
 }
 function mount(){
  // Overlay scrollbars are not always visible. Keep the lower rows reachable on a pad.
  const scroll=el('panel').querySelector('.um-scroll');
  if(scroll&&scroll.scrollHeight>scroll.clientHeight+2){
   const more=document.createElement('button');
   more.type='button';more.className='u2-btn um-flip';
   const atEnd=()=>scroll.scrollTop+scroll.clientHeight>=scroll.scrollHeight-2;
   const sync=()=>{
    more.textContent=atEnd()?'回顶部':'下翻';
    more.setAttribute('aria-label',atEnd()?'返回开头':'向下翻页')
   };
   more.addEventListener('click',()=>{
    scroll.scrollTop=atEnd()?0:scroll.scrollTop+Math.max(1,Math.round(scroll.clientHeight*.74));
    sync()
   });
   scroll.addEventListener('scroll',sync,{passive:true});
   el('panel').querySelector('.um-controls').append(more);sync()
  }
  if(!restore)return;
  const btn=el('panel').querySelector('[data-do="'+restore+'"]');
  restore='';
  if(btn){
   if(gpState.connected)U2UI.focus(btn);
   else btn.focus({preventScroll:true})
  }
 }
 return {html,command,mount,reset,cancel}
})();
