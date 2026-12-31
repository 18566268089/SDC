'use strict';
// Study navigation has two peer pages and transient views, never a growing history.
// Keep selection in the existing career UI variables, not in the save.
const U2Study=(()=>{
 let root='',source='',practice='',blessFromTree=false,character=null,focusMark='',restoreMark='',lastView='';
 const study=k=>k==='tree'||k==='master';
 const pages=k=>study(k)||k==='arsenal';
 function before(k){
  const original=modal;
  if(character!==career&&study(k)){
   character=career;focusedTalent=0;focusedSkill=career.skills.equipped.dash;
   U2Stars.reset();U2Skills.reset();U2Master.reset();
   root=source=practice=lastView=focusMark=restoreMark=''
  }
  if(study(k)){
   if(!root||(!study(original)&&!['respec','bless'].includes(original)&&!(original==='arsenal'&&practice))){
    root=k;source=original==='pause'?'pause':'camp';practice='';lastView='';
    if(k==='master')U2Master.reset()
   }
   if(k==='master'&&original!=='master'&&original!=='arsenal'&&original!=='tree')masterWeapon=currentWeapon();
   if(k==='tree'&&original!=='tree')skillNote='';
   if(k==='tree'&&(original==='bless'||original==='respec')){restoreMark=original;blessFromTree=false}
  }else if(k==='bless'){if(original!=='bless')blessFromTree=original==='tree'}
  else if(k!=='respec'&&!(k==='arsenal'&&practice)){
   root=source=practice=lastView=restoreMark=focusMark='';blessFromTree=false
  }
 }
 function goPractice(){
  if(!home||!study(modal))return;
  practice=modal;
  focusMark=document.activeElement?.dataset?.do||'';
  panel('arsenal')
 }
 function leavePractice(){
  if(modal!=='arsenal'||!practice)return false;
  const k=practice;restoreMark=focusMark;panel(k);practice=focusMark='';return true
 }
 function back(){
  if(modal==='arsenal'){leavePanel();return}
  if(modal==='bless'&&blessFromTree){panel('tree');return}
  if(modal==='master'&&U2Master.cancel())return;
  if(study(modal)&&root&&root!==modal){panel(root);return}
  const pause=source==='pause';
  root=source=lastView=restoreMark=focusMark='';
  if(pause)panel('pause');else leavePanel()
 }
 function command(raw){
  if(!study(modal))return false;
  if(raw==='back'||raw==='pause'){back();return true}
  if(modal==='master'){
   if(U2Master.command(raw))return true;
   if(raw==='mTree'||raw==='mSkills'){openGrowthPanel('tree',raw==='mSkills'?'skills':'tree');return true}
  }else{
   if(raw==='ucMaster'){
    if(home&&npcRebuilt('master')){masterTab='weapons';masterWeapon=currentWeapon();panel('master')}
    return true
   }
   if((growthTab==='skills'?U2Skills:U2Stars).command(raw))return true
  }
  if(['mDummy','weaponDummy','skDummy'].includes(raw)){goPractice();return true}
  return false
 }
 const action=(name,doKey,extra='')=>'<button class="uc-link" type="button" data-do="'+doKey+'" '+extra+'>'+name+'</button>';
 function tabs(list,active,prefix){
  return '<nav class="uc-tabs" aria-label="切换内容">'+list.map(([key,name])=>'<button type="button" data-do="'+prefix+'-'+key+'" class="u2-tab'+(key===active?' on':'')+'" aria-pressed="'+(key===active)+'">'+name+'</button>').join('')+'</nav>'
 }
 function close(name){
  return '<button type="button" class="close uc-back" data-do="back" aria-label="'+name+'">'+(gpState.connected?'<kbd>B</kbd>':mobile?'':'<kbd>Esc</kbd>')+name+'</button>'
 }
 function header(master){
  const list=master?[['weapons','武器精通'],...(advancedBuild()?[['oath','职业誓约']]:[]),['presets','流派方案']]:[['tree','星盘'],['skills','技能']];
  const returnTo=root!==modal?(root==='master'?'返回宗师':growthTab==='skills'?'返回技能':'返回星盘'):source==='pause'?'返回暂停':'返回';
  return '<header class="uc-head">'+tabs(list,master?masterTab:growthTab,master?'mTab':'gtab')+
   U2UI.heading(master?'宗师 · 格雷':'星盘与技能')+
   '<div class="uc-context">'+(home?'<button type="button" class="uc-link" data-u2-services>营地服务</button>':'<span>远征暂停</span>')+close(returnTo)+'</div></header>'
 }
 function footer(master){
  const weapon=weaponFamilies[currentWeapon()].name;
  const link=master?action('星盘','mTree')+action('技能','mSkills'):
   !home?'':npcRebuilt('master')?action(weapon+'精通','ucMaster'):'<span class="uc-muted">宗师尚未入驻</span>';
  const skill=!master&&growthTab==='skills'&&skillDefs[focusedSkill];
  const subject=skill?equippedSkill(skill.slot).name:weapon;
  const entry=master?masterTab==='weapons'?'weaponDummy':'mDummy':'skDummy';
  const test=home&&(master||skill)?'<div class="uc-test"><span>实测 <b>'+subject+'</b></span>'+action('用当前配装测伤　›',entry)+'</div>':'';
  const hint=!home?(skill?'远征中仅可查看技能与铭文':'远征中可投入点数，回营后可重置'):!test?(gpState.connected?'方向键选择　A 确认　LB / RB 切页':mobile?'点选节点查看收益':'方向键选择节点　Tab 切换操作'):'';
  return '<footer class="uc-foot"><div class="uc-path">'+link+'</div>'+test+'<span class="uc-muted">'+hint+'</span></footer>'
 }
 function render(){
  const master=modal==='master',pane=el('panel');
  if(master){syncOaths(false);if(masterTab==='oath'&&!advancedBuild())masterTab='weapons'}
  const part=master?U2Master:growthTab==='skills'?U2Skills:U2Stars;
  const view=master?masterTab:growthTab;
  const prev=restoreMark||(view===lastView?document.activeElement?.dataset?.do||gpState.focusEl?.dataset?.do:'');
  restoreMark='';lastView=view;
  const body=part.html();
  pane.className='panel u2-study uc-'+view;
  pane.innerHTML=header(master)+'<div class="uc-body">'+body+'</div>'+footer(master);
  pane.scrollTop=0;fillArt(pane);gpClearModalFocus();
  pane.querySelectorAll('[data-art]').forEach(v=>v.replaceWith(icon(v.dataset.art)));
  const focus=prev&&[...pane.querySelectorAll('button[data-do]:enabled')].find(b=>b.dataset.do===prev);
  if(focus&&focus.offsetWidth&&(gpState.connected||!mobile&&document.body.matches(':focus-within')||restoreKeyboard)){
   if(gpState.connected)gpSetFocus(focus);else focus.focus({preventScroll:true})
  }
  part.mount?.();
  if(gpState.connected&&!pane.contains(gpState.focusEl))gpSetFocus(defaultButton())
 }
 function defaultButton(){
  const pane=el('panel');
  if(modal==='arsenal')return pane.querySelector('[data-dummy="light"],[data-fit="weapon"][aria-pressed=true]');
  const cmd=modal==='master'?'weaponFamily-'+masterWeapon:growthTab==='tree'?'node-'+focusedTalent:'skPick-'+focusedSkill;
  return pane.querySelector('.uc-body button[data-do="'+cmd+'"]:enabled')||pane.querySelector('.uc-body button[aria-pressed=true]:enabled')||pane.querySelector('.uc-tabs .on')
 }
 let restoreKeyboard=false;
 document.addEventListener('pointerdown',()=>{restoreKeyboard=false},true);
 function key(e){
  if(!pages(modal))return false;
  const code=e.code;
  restoreKeyboard=true;
  if(code==='Escape'||logicalKey(code)==='KeyG'&&modal!=='tree'){
   if(!e.repeat)back();return true
  }
  const buttons=U2UI.actions(el('panel')),current=buttons.indexOf(document.activeElement);
  if(code==='Tab'){
   const i=current===-1?(e.shiftKey?buttons.length-1:0):(current+(e.shiftKey?-1:1)+buttons.length)%buttons.length;
   buttons[i]?.focus();return true
  }
  if(!code.startsWith('Arrow'))return false;
  const dx=(code==='ArrowRight')-(code==='ArrowLeft'),dy=(code==='ArrowDown')-(code==='ArrowUp');
  const active=document.activeElement?.dataset?.do||'';
  if(modal==='tree'&&growthTab==='tree'&&(current===-1||active.startsWith('node-'))&&U2Stars.move(dx,dy)){
   el('panel').querySelector('.us-star[aria-pressed=true]')?.focus();return true
  }
  if(modal==='tree'&&growthTab==='skills'&&(current===-1||active.startsWith('skPick-'))){
   const slot=skillDefs[focusedSkill].slot,group=skills[(skills.indexOf(slot)+dx+skills.length)%skills.length];
   const ids=skillBySlot[group],n=skillBySlot[slot].indexOf(focusedSkill);
   focusedSkill=ids[(n+dy+ids.length)%ids.length];skillNote='';panel('tree');
   defaultButton()?.focus();return true
  }
  if(current===-1)defaultButton()?.focus();
  else{gpSetFocus(buttons[current]);gpMoveModalFocus(dx,dy);gpState.focusEl?.focus({preventScroll:true})}
  return true
 }
 function pad(just,fire,dx,dy){
  if(!pages(modal))return false;
  if(just(1)||just(9)){back();return true}
  const pane=el('panel');
  if(just(4)||just(5)){
   const list=[...pane.querySelectorAll(modal==='arsenal'?'[data-fit=tab]':'.uc-tabs button')];
   const index=list.findIndex(b=>b.getAttribute('aria-pressed')==='true');
   list[(index+(just(5)?1:-1)+list.length)%list.length]?.click();return true
  }
  if(!pane.contains(gpState.focusEl)||gpState.focusEl.disabled)gpSetFocus(defaultButton());
  if(fire)gpMoveModalFocus(dx,dy);
  if(just(0))gpState.focusEl?.click();
  return true
 }
 function options(kind,keys,labels){
  return keys.map((k,i)=>'<button type="button" class="'+(kind==='tab'?'u2-tab':'u2-btn')+'" data-fit="'+kind+'" data-choice="'+k+'" aria-pressed="'+(demo[kind]===k)+'">'+
   (kind==='weapon'?'<span data-sprite="'+k+'"></span>':'')+(labels?labels[i]:weaponFamilies[k].name)+'</button>').join('')
 }
 function measured(){
  const k=currentWeapon(),w=weaponFamilies[k],branch=weaponBranch();
  const candidate=practice==='tree'&&growthTab==='skills'?skillDefs[focusedSkill]:null;
  const loaded=candidate?equippedSkill(candidate.slot):null;
  const compare=loaded&&candidate.id!==loaded.id?'<div class="uc-wait">'+candidate.name+' 未装配，不参与本次测伤</div>':
   practice==='master'&&masterWeapon!==k&&masterTab==='weapons'?'<div class="uc-wait">浏览中的'+weaponFamilies[masterWeapon].name+'未穿戴</div>':'';
  const sets=activeSets(),names=Object.values(gearSets).filter(s=>sets[s.id]>=2).map(s=>s.name+' ('+sets[s.id]+'/4)').join(' · ');
  const stats=['<b id="dmDps">0</b>每秒伤害','<b id="dmTotal">0</b>累计伤害','<b id="dmMax">0</b>最高单击','<b id="dmCrit">0%</b>暴击率'];
  const report=k==='spear'||k==='sabre',inspect=report&&dummy.details;
  const flip=report?'<button data-dummy="details" class="uc-inspect" aria-pressed="'+!!inspect+'">'+(inspect?'统计总览':'逐段明细')+'</button>':'';
  const title='<h3>实测　'+w.name+'<small>Lv.'+weaponLevel()+'　'+branch+' · '+w['branch'+branch+'Name']+'</small>'+flip+'</h3>';
  if(inspect)return '<div class="uc-reading uc-inspecting">'+title+'<div id="dmDetails" tabindex="0"></div></div>';
  return '<div class="uc-reading">'+title+
   '<div class="uc-kit">当前技能　'+skills.map(id=>'<strong class="'+(candidate?.slot===id?'uc-lit':'')+'">'+equippedSkill(id).name+'</strong>').join('')+'</div>'+compare+
   '<div class="uc-metrics">'+stats.map(s=>'<div>'+s+'</div>').join('')+'</div>'+
   '<div class="uc-bars">'+Object.keys(dummy.dummyStats).map((key,i)=>'<div style="--bar:'+damagePalette[key]+'"><strong id="dmShare-'+key+'">0%</strong>'+['武器','奥术','持续','追加'][i]+'<i><b id="dmBar-'+key+'"></b></i></div>').join('')+'</div>'+
   '<div class="uc-values">评分 '+totalGearScore()+'　吸血 <span id="dmHeal">0</span>　'+(names||'未激活套装')+'</div><div id="dmWeapon">'+dummyWeaponInfo()+'</div></div>'
 }
 // The practice room resolves a whole attack on press. Render the frozen hit
 // log once per attack without resetting scroll while timers keep advancing.
 function readHits(){
  const node=el('dmDetails');
  if(!node)return;
  const spear=currentWeapon()==='spear',r=spear?dummy.spearReport:dummy.sabreReport;
  if(!r){
   if(!node.textContent)node.textContent=spear?'轻击或重击后查看逐段命中与耐力。':'轻击或重击后查看换位、伤害和吸血。';
   return
  }
  if(node.report===r)return;
  node.report=r;
  const lines=[],num=n=>Number(n.toFixed(2));
  if(spear){
   const spin=r.rows.some(hit=>hit.beat==='终结'),counts={};
   for(const hit of r.rows)if(typeof hit.beat==='number')counts[hit.target]=(counts[hit.target]||0)+(hit.damage>0?1:0);
   const mode=r.moving?'距离模拟':r.rows.some(hit=>hit.type==='miss')?'静止测距':'静止全中';
   lines.push(mode+' · '+(spin?'维持 '+num(r.seconds)+' 秒 · 旋击 '+r.beats+' 段 · 积累 '+r.h+'/'+WR.spear.hCap:r.rows[0].source),
    '耗耐 '+num(r.paid)+' · 回耐 '+num(r.refund)+' · 净耗 '+num(r.paid-r.refund)+' · 木桩半径 '+practicePostRadius+' px');
   lines.push(Object.entries(counts).map(([id,n])=>'目标 '+id+' 命中 '+n+'/'+r.beats+' 段').join(' · '));
   for(const hit of r.rows){
    const prefix=hit.beat+' · 目标 '+hit.target+' · '+num(hit.distance)+' px'+
     (hit.projected?'（击退后约 '+num(hit.projected)+' px）':'')+' · ';
    lines.push(prefix+(hit.damage?gmHitTypes[hit.type]+' '+hit.damage:'未命中')+
     (hit.damage&&hit.type==='weapon'?' · '+(hit.tip?'枪尖（'+hit.tip+'）':'普通')+(spin?' · 积累 '+hit.h:'')+
      (hit.chain?' · 串敌 '+hit.chain+' 层':'')+' · 暴伤 +'+gmPercent(hit.critBonus)+' · 剩余减伤 '+gmPercent(hit.rFinal):''))
   }
  }else{
   const a=r.act;
   lines.push('静止全中 · '+(a.spin?'理论四拍 · 已出 '+r.rows.length+' 拍':moveFor(a).name)+' · 命中 '+r.rows.length+' 次',
    a.moonReason+' · 移动 '+num(a.sabreTravel)+' px · 净侧移 '+num(a.sabreLateral)+' px',
    '木桩不扣耐。远征与训练场按击退后实际接触结算。');
   for(const hit of r.rows)lines.push((hit.beat?'第 '+hit.beat+' 拍 · ':'')+gmHitTypes[hit.type]+' '+hit.damage+' · '+(hit.active?'高层激活':'常驻')+
    ' +'+gmPercent(hit.bonus)+' · 吸血 '+num(hit.leeched))
  }
  node.textContent=lines.join('\n')
 }
 function lesson(){
  const k=demo.weapon,w=weaponSpec(k),heavy=weaponMove(k,3),branch=weaponBranch(k);
  const detail=['sword','katana','spear','sabre'].includes(k)?branch+' · '+weaponFamilies[k]['branch'+branch+'Desc']:w.style;
  const row=(key,value)=>'<div class="uc-value">'+key+'<b>'+value+'</b></div>';
  const spin=branch==='B',s=WR.spear;
  const timing=k==='spear'&&spin?row('每段 / 横扫倍率','× '+(s.spinBase*s.spinMul).toFixed(2)+' / × '+(s.spinBase*s.finishMul).toFixed(2)):
   k==='sabre'&&spin?row('四拍倍率',WR.sabre.spinWeights.map(v=>'×'+(heavy.mul*v).toFixed(2)).join(' / ')):
   row('出手 / 全程',heavy.contact.toFixed(2)+' / '+heavy.duration.toFixed(2)+' 秒')+
   row(k==='sword'||k==='katana'?'基础直击倍率':'伤害倍率','× '+heavy.mul.toFixed(2));
  const plan=k==='spear'?spearLesson(branch):k==='sabre'?'侧移够远并命中，换向激活高层。接两轻或直接重击。':'';
  const scope=heavy.plant?row('三段射程',[0,1,2].map(i=>weaponMove(k,i).reach/10).join(' / ')+' 米'):row('首击范围',reachLabel(weaponMove(k,0)));
  const note=heavy.plant?'普通攻击不自动前移，按方向走砍。':'基础数值，不含移步与攻速加成';
  const light=k==='spear'?'快刺 · 横扫 '+s.sweepArc+'° · 上挑 '+s.liftArc+'°':w.tech.slice(0,3).join(' · ');
  return '<div class="uc-reading"><h3>'+w.title+'</h3><div class="uc-kit">'+detail+'</div>'+
   '<h4>轻击　'+light+'</h4>'+row('连击攻速',weaponRate(w,1)+' 次 / 秒')+scope+
   '<h4>重击　'+weaponHeavyLabel(k)+'</h4>'+timing+row('重击范围',reachLabel(heavy))+'<small>'+note+plan+'</small></div>'
 }
 function training(){
  const live=demo.tab==='dummy';
  const backLabel=practice==='master'?'返回宗师':practice==='tree'?'返回技能':'返回';
  const head='<header class="uc-head"><div class="uc-tabs">'+options('tab',['rehearse','dummy'],['招式演武','木桩测伤'])+'</div>'+U2UI.heading('试武台')+
   '<div class="uc-context"><span>'+(live?'使用当前配装':'仅预览，不换装')+'</span>'+close(backLabel)+'</div></header>';
  const nav=live?'':'<nav aria-label="查看武器招式">'+options('weapon',demoWeapons)+'</nav>';
  const stage='<div class="uc-room"><div class="uc-actor"><canvas id="exhibit" width="300" height="162"></canvas>'+
   '<div class="cue"><b id="actionLabel">'+(live?'实时测伤':'')+'</b><div id="tempo"><span></span><i></i></div><em id="beat"></em></div></div>'+
   (live?measured():lesson())+'</div>';
  const moves=live?'<div class="uc-hits"><button data-dummy="light">轻击</button><button data-dummy="heavy">重击</button>'+
    skills.map(k=>'<button data-dummy="'+k+'">'+equippedSkill(k).name+'</button>').join('')+'<button data-dummy="parry">弹反</button>'+
    '<button data-dummy="auto" class="'+(dummy.auto?'on':'')+'">'+(dummy.auto?'停止连招':'自动连招')+'</button></div>':'';
  const controls=live?dummyControls()+'<button data-dummy="reset">重置统计</button>':
   options('mode',['light','heavy'],['三段轻击','重击'])+options('speed',['half','full'],['慢放 ×0.5','原速 ×1'])+
   '<span>上衣</span>'+options('armor',['base','mail','plate','robe'],['无','胸甲','重铠','星袍'])+
   '<span>饰品</span>'+options('accessory',['base','ring','pendant','brace'],['无','指环','日蚀坠','臂环']);
  return head+'<div class="uc-training-body">'+nav+stage+moves+'</div><div class="uc-toggles">'+controls+'</div>'
 }
 return {before,render,back,command,key,pad,training,readHits,leavePractice,from:()=>practice,parentBless:()=>blessFromTree}
})();
