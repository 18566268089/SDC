'use strict';
// U2-H. Read live combat state only. Never start an action, advance a timer or
// mutate the world's visibility, random seed or input buffer while painting.
const U2Hud=(()=>{
 const padKeys={light:'X',heavy:'Y',dash:'RB',wheel:'LT',star:'RT',potion:'↑',bag:'R3',roll:'A',run:'LB',guard:'B'};
 const follow={
  knife:['shadowStab','双刺','light'],
  spear:['returnThrust','回马','light'],axe:['axeCounter','反震','heavy'],sabre:['stepCut','回旋','light']
 };
 const short={arcaneBlade:'回闪',abyssGrimoire:'汲步',katana:'疾刺',moonBow:'瞬矢',eclipseStaff:'星弹',tollHammer:'敲钟',moonScythe:'勾割'};
 const setText=(node,text)=>{if(node.textContent!==text)node.textContent=text};
 function mount(){
  el('toast').setAttribute('role','status');
  el('toast').setAttribute('aria-atomic','true');
  el('tip').setAttribute('role','tooltip');
  helm(el('uhHelm').getContext('2d'));
  for(const [k,btn] of Object.entries(slots)){
   const key=btn.querySelector('.key');
   key.dataset.padKey=padKeys[k];
   if(k==='light'||k==='heavy'){
    const tag=document.createElement('span');tag.className='uh-next';tag.hidden=true;
    btn.firstChild.append(tag)
   }
  }
 }
 // U2-W. The radar has already resolved distance, visibility and event ties.
 // Reuse the same physical buttons. Avoid rewriting their children every tick.
 const marks={
  cache:'M2 3h10v1H2zM1 4h2v3H1zm10 0h2v3h-2zM1 7h12v1H1zm0 2h2v2h8V9h2v3H1zm5-3h2v4H6z',
  lock:'M5 1h4v2H5zM3 3h2v3H3zm6 0h2v3H9zM2 6h10v7H2zm4 2v3h2V8z',
  camp:'M3 2h8v2H3zM2 4h10v2H2zM1 6h12v2H1zm2 2h2v3h4V8h2v3h1v2H2v-2h1z',
  event:'M6 1h2v2H6zM4 3h2v2H4zm4 0h2v2H8zM2 5h2v4H2zm8 0h2v4h-2zM4 9h2v2H4zm4 0h2v2H8zm-2 2h2v2H6zM6 6h2v2H6z',
  exit:'M1 2h6v2H3v6h4v2H1zm4 4h6v2H5zm4-4h2v2H9zm2 2h2v6h-2zM9 10h2v2H9z',
  far:'M5 1h4v2H5zM3 3h2v2H3zm6 0h2v2H9zM2 5h2v4H2zm8 0h2v4h-2zM3 9h2v2H3zm6 0h2v2H9zm-4 2h4v2H5zM6 6h2v2H6z',
  ground:'M6 1h2v5h3v2H9v2H5V8H3V6h3zM1 9h2v2h8V9h2v4H1z'
 };
 const esc=U2UI.escape;
 function input(){
  if(!home&&mouse.field)return 'keyboard';
  // Camp already accepts A as soon as a pad connects, before the first press.
  if(gpState.connected&&(home||!mobile||stage.classList.contains('gpUsing')))return 'pad';
  return mobile?'touch':'keyboard'
 }
 function nearbyHint(){
  const device=input(),what=home?'摊位或传送门':'宝箱、尸骸、奇遇或入口';
  return '靠近'+what+'后'+(device==='touch'?'点按交互':'按 '+(device==='pad'?(home?'A':'↓'):keyName('KeyG'))+' 交互')
 }
 let lastInput='';
 function readyHint(){
  lastInput=input();
  const k=x=>'<kbd>'+esc(x)+'</kbd>';
  let hint;
  if(lastInput==='touch')hint=home?'拖动摇杆移动，点选摊位或传送门':'拖动摇杆移动，靠近目标后点按交互';
  else if(lastInput==='pad')hint=home?k('左摇杆')+'移动　'+k('A')+'靠近后交互　'+k('→')+'营地服务':
   k('左摇杆')+'移动　'+k('↓')+'交互　'+k('R3')+'背包';
  else hint=home?k(keyText('WASD'))+'移动　·　点击摊位或靠近按 '+k(keyName('KeyG'))+'交互':
   k(keyName('Tab'))+'地图　·　'+k(keyName('KeyB'))+'背包　·　'+k(keyName('KeyV'))+'回城';
  el('hint').innerHTML=hint
 }
 function label(button,kind,action,title,key){
  const stamp=[kind,action,title,key].join('|');
  if(button.dataset.cue===stamp&&button.firstElementChild)return;
  button.dataset.cue=stamp;button.dataset.kind=kind;
  button.innerHTML='<svg viewBox="0 0 14 14" aria-hidden="true" shape-rendering="crispEdges"><path fill="currentColor" fill-rule="evenodd" d="'+marks[kind]+'"/></svg>'+
   '<span class="uh-command">'+(key?'<kbd>'+esc(key)+'</kbd>':'')+
   '<b>'+esc(action)+'</b>'+(title?'<span class="uh-object">'+esc(title)+'</span>':'')+'</span>'
 }
 function target(box,ev,exit){
  const btn=el('interact');
  btn.classList.toggle('expeditionAction',exActive());
  if(modal||recall||home&&phase==='ready'||exSearchState){btn.hidden=true;return}
  let prompt;
  if(exit&&!activeRift){
   if(!trip.ex.exit)prompt={action:exit.kind==='entry'?'原路回营':exit.kind==='rift'?'通过裂隙':'启动撤离',kind:'exit'}
  }else if(ev)prompt={action:'交互',title:eventTitle(ev),kind:'event'};
  else if(guideTarget)prompt={action:guideTarget.name,kind:home?'camp':'exit'};
  else if(exActive()&&!exit&&(!box||box.exSearch))prompt=exSearchRadar(box);
  else if(box){
   const action=box.searched?(box.items.length?'查看':box.kind==='corpse'?'已搜空':'空箱'):box.revealed?'继续搜索':'搜索';
   prompt={action,title:cacheTitle(box)+' · '+box.size+'×'+box.size,kind:'cache'}
  }
  btn.hidden=!prompt;
  if(!prompt)return;
  const device=input();
  const key=device==='keyboard'?keyName('KeyG')+(home?'':' / 中键'):device==='pad'?(home?'A':'↓'):'';
  label(btn,prompt.kind,prompt.action,prompt.title,key)
 }
 function ground(btn,n){
  const device=input();
  const key=device==='pad'?'→':device==='keyboard'&&logicalKey('KeyZ')==='KeyZ'?'Z':'';
  label(btn,'ground','地面战利品','×'+n,key)
 }
 // Reflow on a layout change, never in the radar tick. Coordinates are in
 // the safe landscape frame even when the browser is rotated.
 function placeMessages(view,pads,prefs){
  const {x,y,w,h}=view,style=stage.style;
  style.removeProperty('--uh-ground');
  style.removeProperty('--uh-notice');
  if(!Object.keys(prefs.items).length)return;
  const taken=Object.values(pads);
  const free=(cx,bottom,width,height)=>taken.every(pad=>
   Math.abs(cx-pad.x)>(width+pad.w)/2+2||Math.abs(y+h-bottom-height/2-pad.y)>(height+Math.max(34,pad.h))/2+2);
  const span=Math.max(122,w*.2),edge=w*.022+span/2;
  const side=x+(prefs.mirror?w-edge:edge);
  const drop=[.41,.54,.28,.15,.02,.63].find(b=>free(side,h*b,span,Math.max(38,w*.04)));
  if(drop!=null)style.setProperty('--uh-ground',h*drop+'px');
  const toast=[.164,.024,.27,.35].find(b=>free(x+w/2,h*b,w*.27,Math.max(36,w*.043)));
  if(toast!=null)style.setProperty('--uh-notice',h*toast+'px')
 }
 function glyph(sk){
  const branch=activeSkillGlyph(sk.id);
  return branch?'铭文 '+branch+' '+skillGlyphs[sk.id][branch].name:''
 }
 function slotKey(k,device){
  if(device==='touch')return '';
  if(device==='pad')return k==='bag'&&exSearchState?'↓':padKeys[k];
  return keyName(primaryKey[k])
 }
 function skillLabel(btn,k,sk){
  const mark=glyph(sk);
  btn.setAttribute('aria-label',[sk.name,slotKey(k,input())].filter(Boolean).join(' ')+(mark?' · '+mark:''))
 }
 function describeSlot(btn,k,title,info,main){
  const tip=el('tip'),key=slotKey(k,input());
  let head=title,detail=esc(info),statLine='';
  if(k==='bag'&&exSearchState){
   head=el('exScanBag').getAttribute('aria-label');
   detail='收展背包时搜索继续，移动或战斗会收起搜刮栏。'
  }else if(main){
   const sk=equippedSkill(k),rank=slotSkillRank(k);
   head=sk.name+' '+['','Ⅰ','Ⅱ','Ⅲ'][rank];
   statLine=['冷却 '+(skillBaseCD(k)*stat('cd')).toFixed(1)+' 秒',glyph(sk)].filter(Boolean).join('　');
   detail=esc(sk.t1)+(rank>=2?'<div class="uh-rank">Ⅱ　'+esc(sk.t2)+'</div>':'')+
    (rank>=3?'<div class="uh-rank">Ⅲ　'+esc(sk.t3)+'</div>':'')
  }else if(k==='light'||k==='heavy'){
   const weapon=currentWeapon(),spec=weaponSpec(weapon),heavy=k==='heavy',m=weaponMove(weapon,heavy?3:0);
   head=(p.gear[0]?spec.title:'备用剑')+' · '+(heavy?'重击':'轻击');
   detail=heavy?esc(m.name)+'　'+esc(spec.style):esc(spec.tech.slice(0,3).join(' / '));
   statLine=(heavy?'出手 '+(m.contact/stat('speed')).toFixed(2)+' 秒':'连击 '+weaponRate(spec)+' 次/秒　首击')+'　'+reachLabel(m)
   if(weapon==='sword'){
    const wind=weaponBranch()==='B';
    if(heavy){
     detail=wind?'御风重击释放大型剑气，不消耗剑势。':'无势时坠剑，一势时破绽直刺，二势时决胜。直刺消耗全部剑势，首次命中回耐。';
     statLine+='　剑势 '+(trip.flags.swordPower||0)+'/'+WR.sword.powerCap+'　重击耗耐 '+Number(heavyStaminaCost().toFixed(1))
    }else detail+=wind?'。第三剑的剑刃或剑气命中回两势，前两剑各可耗一势追加小剑气。':'。手动完美招架得两势，瞬充得一势。'
   }else if(weapon==='katana'){
    if(heavy){
     detail='普通重击命中得 '+KR.heavy+' 刀意。补满时继续按住可再付耐力蓄力居合，满蓄松开穿刺。';
     statLine+='　刀意 '+(trip.flags.katanaIntent||0)+'/'+KR.cap+'　每次耗耐 '+Number(heavyStaminaCost().toFixed(1))
    }else detail+='。命中依次得 '+KR.light+' / '+KR.light+' / '+KR.finisher+' 刀意，极限闪避后轻击可疾刺见切。'
   }else if(weapon==='spear'){
    if(heavy&&weaponBranch()==='B'){
     const s=spearTiming();
     detail='按住旋枪，每次命中一段点亮一格。松开或耐力耗尽时横扫。拦弹后整圈按枪尖结算。';
     statLine+='　起手 '+Number(s.cost.toFixed(1))+' 耐，每秒 '+Number(s.drain.toFixed(1))+' 耐'
    }else if(heavy)detail='原地贯穿。枪尖命中刻痕目标时，按刻痕和串敌层数中较高的一项增伤。'
    else detail+='。翻滚后轻击回马，极限闪避再强化。枪尖命中穿透 '+pct(WR.spear.pierce)+'。'
   }else if(weapon==='sabre'){
    if(heavy){
     detail=weaponBranch()==='B'?'按住打出四拍，松开收刀。看见错步或追斩时重新按下轻击。':esc(weaponFamilies.sabre.branchADesc);
     statLine+='　起手耗耐 '+Number(heavyStaminaCost().toFixed(1))
    }else detail+='。错步命中时交替换向可激活高层月舞，接两轻或直接重击。'
   }
  }
  tip.dataset.side=btn.getBoundingClientRect().left<stage.getBoundingClientRect().left+stage.clientWidth/2?'left':'right';
  tip.innerHTML='<strong>'+(key?'<kbd>'+esc(key)+'</kbd>':'')+esc(head)+'</strong><div>'+detail+'</div>'+
   (statLine?'<div class="uh-values">'+esc(statLine)+'</div>':'');
  tip.hidden=false
 }
 function visible(e){
  return e.alive&&!(e.delay>0)&&nearScreen(e,0)&&inSight(e)&&exTrialVisible(e)&&
   (!exActive()||discovered(e))&&combatSight(p,e)
 }
 function zone(boss,active){
  const exit=exActive()&&trip.ex.exit;
  const danger=!home&&(!!boss||!!activeRift||!!exit||!!p.act||p.guard||
   enemies.some(e=>(e.aggro||e.cast)&&visible(e)));
  stage.classList.toggle('uh-fighting',!!danger);
  stage.classList.toggle('uh-boss',!!boss);
  stage.classList.toggle('uh-pending',!abyss&&!!trip.pending);
  const clock=el('uhClock'),timer=exit||activeRift;
  clock.hidden=home||!timer;
  stage.classList.toggle('uh-timed',!clock.hidden);
  if(!clock.hidden)setText(clock,(exit?'撤离倒计时':'裂隙坚守')+'  '+Math.ceil(timer.left)+' 秒 · 留在圈内');
  const job=!danger&&exActive()&&!exExitAt()?exCargoBadge():'';
  setText(el('blessingStatus'),home?'':[active,job].filter(Boolean).join(' · '))
 }
 function cue(w,k,f){
  const heavy=k==='heavy',low=heavy&&missingHeavyStamina(),act=p.act;
  if(w==='spear'&&heavy&&act?.spearPhase){
   if(act.spearPhase==='finish')return '横扫';
   const reserveCost=rollStaminaCost();
   return reserveCost>0&&p.st<=reserveCost?'低耐·松手':'松开横扫'
  }
  if(w==='sabre'&&!heavy&&!f.pMicroCC&&!f.pGuardCrush){
   const next=sabreExit(f);
   if(next)return ({return:'回拉折返',chase:'追斩',step:'错步'})[next]
  }
  if(w==='katana'){
   if(heavy&&act?.iai&&act.charging)return katanaPreview(act).blocked?'受阻':act.chargeFull?'满蓄':floor(act.charge*100)+'%';
   if(heavy&&act?.katanaChain&&heavyHeld(act)&&!buffer&&!low&&f.katanaIntent===KR.cap&&p.cd.heavy<=0)
    return input()==='touch'?'按住蓄力':'继续按住蓄力';
   if(!heavy&&f.katanaPending)return '待追'
  }
  if(p.cd[k]>0||!weaponAttackReady(w,k,f)||!canStart(k))return '';
  if(low)return w==='sword'||w==='katana'||w==='spear'||w==='sabre'?'缺耐':'';
  if(w==='spear'&&heavy)return weaponBranch(w)==='B'?'按住旋枪':f.spearMark?.left>0?'贯穿':'';
  if(w==='spear'&&spearLink(act))return '横扫';
  if(w==='sabre'){
   if(heavy)return f.moonLinks===2?(weaponBranch(w)==='B'?'乱舞':'满月'):'';
   if(!p.running&&!f.stepCut&&p.link>0&&p.combo===0)return '错步'
  }
  if(w==='sword'){
   if(weaponBranch(w)==='A')return heavy&&f.swordPower?(f.swordPower===2?'决':'直刺'):'';
   if(heavy)return '御风';
   if((p.link>0&&p.combo===1)||(f.finisher&&wearing('wallSword')))return '完整剑气';
   return f.swordPower?'小剑气':''
  }
  if(w==='katana'&&heavy&&f.katanaIntent===KR.cap)return '长按·居合';
  const row=follow[w]||d4Follow[w];
  if(!row||row[2]!==k||(w==='axe'&&weaponBranch(w)==='B'))return '';
  return f[row[0]]>0||w==='sabre'&&p.running?short[w]||row[1]:''
 }
 // Only the held spear owns these indicators. Keep the reserve aligned with
 // the actual stamina meter, including changes to the cost of a dodge.
 let ring,reserve,prime;
 function spearHints(show,f){
  const act=show&&p.act?.spearPhase?p.act:null;
  if(act&&!ring){
   ring=document.createElement('span');ring.className='uh-spin';
   for(let i=0;i<WR.spear.hCap;i++){
    const mark=document.createElement('i');
    mark.style.transform='rotate('+((i+.5)*360/WR.spear.hCap)+'deg)';
    ring.append(mark)
   }
   slots.heavy.firstChild.append(ring);
   reserve=document.createElement('span');reserve.className='uh-reserve';el('energy').append(reserve)
  }
  if(ring){
   const count=act?.spearH||0,seen=ring.dataset.h;
   if(ring.hidden===!!act)ring.hidden=!act;
   if(act&&seen!==String(count)){
    ring.dataset.h=count;
    ring.classList.toggle('full',count>=WR.spear.hCap);
    Array.from(ring.children).forEach((tick,i)=>tick.classList.toggle('lit',i<count))
   }
   ring.classList.toggle('deflected',!!act?.spearDeflect);
   const cost=act&&act.spearPhase!=='finish'?rollStaminaCost():0;
   if(reserve.hidden===!!cost)reserve.hidden=!cost;
   if(cost)reserve.style.left=pct(unit(cost/stamina()))
  }
  if(show&&f.empowerSpear>0){
   if(!prime){
    prime=document.createElement('span');prime.className='uh-prime';slots.light.firstChild.append(prime)
   }
   setText(prime,'瞬充 '+f.empowerSpear.toFixed(1)+'s');if(prime.hidden)prime.hidden=false
  }else if(prime&&!prime.hidden)prime.hidden=true
 }
 let lastSlotInput='',lastFold='';
 // Expiring follow-up windows are not part of the slower equipment/HUD cache.
 function frame(){
  if(phase==='ready'&&!draftPads&&lastInput!==input())readyHint();
  const field=!home&&!draftPads&&!gmTraining;
  if(field!==stage.classList.contains('uh-field')){
   stage.classList.toggle('uh-field',field);
   // Put the numeric readout in the same flex row as the level. Long oath
   // and title strings yield to HP and shield without moving the meters.
   (field?el('heroName'):el('hp').parentElement).append(el('hpText'))
  }
  stage.classList.toggle('uh-challenge',!!(abyss||bossRush));
  const device=input();
  stage.classList.toggle('uh-pad',device==='pad');
  if(!slots.light)return;
  const fold=exSearchState&&!exScan.hidden?el('exScanBag').getAttribute('aria-label'):'';
  if(device!==lastSlotInput||fold!==lastFold){
   for(const k of ['dash','wheel','star'])skillLabel(slots[k],k,equippedSkill(k));
   for(const k of ['potion','roll','guard','run','bag']){
    const title=k==='bag'&&fold?fold:A[k][0];
    slots[k].setAttribute('aria-label',[title,slotKey(k,device)].filter(Boolean).join(' '))
   }
   lastSlotInput=device;lastFold=fold
  }
  const f=trip.flags,w=currentWeapon(),hide=home||modal||gmTraining&&w!=='sword'&&w!=='katana'&&w!=='spear'&&w!=='sabre';
  spearHints(!hide&&w==='spear',f);
  for(const k of ['light','heavy']){
   const btn=slots[k],node=btn.querySelector('.uh-next'),txt=hide?'':cue(w,k,f);
   if(!node)continue;
   const tone=txt==='缺耐'||txt==='受阻'||txt==='低耐·松手'?'low':txt==='待追'?'wait':txt==='追斩'?'blood':
    w==='sword'&&weaponBranch()==='A'||txt==='回马'&&f.spearPerfect||txt==='贯穿'||w==='sabre'&&k==='heavy'?'gold':w==='katana'?'red':'';
   if(node.dataset.tone!==tone)node.dataset.tone=tone;
   setText(node,txt);if(node.hidden!==!txt)node.hidden=!txt;
   const remain=txt==='疾刺'?pct(unit(f.katanaWindow/stanceDuration(w))):txt==='回马'?pct(unit(f.returnThrust/stanceDuration(w))):'';
   if(node.style.getPropertyValue('--remain')!==remain)node.style.setProperty('--remain',remain);
   const key=slotKey(k,device);
   const spin=txt&&w==='spear'&&k==='heavy'&&p.act?.spearPhase;
   const label=[A[k][0],key,txt,spin?(p.act.spearH||0)+'/'+WR.spear.hCap+(p.act.spearDeflect?' 全圈枪尖':''):''].filter(Boolean).join(' ');
   if(btn.getAttribute('aria-label')!==label)btn.setAttribute('aria-label',label)
  }
 }
 let pane=null;
 function warnings(){
  pane=null;
  const arrow=el('uhDanger');
  if(!arrow.hidden)arrow.hidden=true
 }
 function occluded(e){
  if(modal||exScan.hidden||pane&&!pane.arrow.hidden||aidChannel(e.cast.k)||!visible(e))return;
  // Read geometry only for a visible cast, once per rendered frame.
  if(!pane){
   const sx=stage.clientWidth/640,sy=stage.clientHeight/360;
   if(!sx||!sy)return;
   pane={left:exScan.offsetLeft,right:exScan.offsetLeft+exScan.offsetWidth,top:exScan.offsetTop,bottom:exScan.offsetTop+exScan.offsetHeight,sx,sy,arrow:el('uhDanger')}
  }
  const {left,right,top,bottom,sx,sy,arrow}=pane;
  const x=(e.x+camera.x)*sx,y=(e.y+camera.y)*sy;
  // Only restore an existing wind-up concealed by the panel. A nearby idle
  // enemy, a false telegraph or an attack behind cover carries no cue.
  if(e.cast.z&&!e.cast.z.some(activeShape))return;
  const tip=el('exScanTip');
  const atCard=!tip.hidden&&y>=top+tip.offsetTop&&y<=top+tip.offsetTop+tip.offsetHeight;
  const overCard=atCard&&x>=left+tip.offsetLeft&&x<=left+tip.offsetLeft+tip.offsetWidth;
  if(!overCard&&(x<left||x>right||y<top||y>bottom))return;
  const edge=atCard?Math.max(right,left+tip.offsetLeft+tip.offsetWidth):right;
  arrow.style.left=edge+'px';arrow.style.top=y+'px';arrow.hidden=false
 }
 // Pixel silhouette with a split scarlet plume, a steel bevor and an amber slit.
 // Scanline fill keeps the little cuts sharp at the native 48 px resolution.
 function helm(g){
  const ink='#100d1a',shade='#322839',steel='#62586a',silver='#aba5a4',glint='#f4d9aa',
   plum='#4e142d',wine='#8b1d38',red='#c53043',scarlet='#f45651';
  function fill(color,...pts){
   g.fillStyle=color;
   for(let y=0;y<48;y++){
    const hits=[];
    for(let i=0,j=pts.length-2;i<pts.length;j=i,i+=2){
     const a=pts[i+1],b=pts[j+1];
     if((a>y)!==(b>y))hits.push(Math.round(pts[i]+(pts[j]-pts[i])*(y-a)/(b-a)))
    }
    hits.sort((a,b)=>a-b);
    for(let i=0;i<hits.length;i+=2)g.fillRect(hits[i],y,hits[i+1]-hits[i],1)
   }
  }
  const dot=(color,x,y,w=1,h=1)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
  fill(ink,1,21,3,12,7,7,15,2,25,1,33,5,36,13,33,18,21,14,10,24,9,20,1,29);
  fill(plum,2,25,5,13,12,6,25,3,33,7,34,14,24,12,13,18,14,14);
  fill(wine,2,19,5,11,11,7,8,7,18,2,26,2,32,6,34,12,22,9,12,15,15,10,5,19,3,25);
  fill(red,2,18,6,10,14,6,10,6,20,2,26,3,32,7,33,11,27,7,28,9,21,7,11,11,14,8,7,12);
  fill(scarlet,8,8,18,3,23,3,29,6,22,5,15,7,16,6);
  fill(wine,2,30,4,23,11,17,18,14,12,20,8,22,8,25);
  dot(scarlet,4,14,2);dot(red,18,10,2);dot(plum,6,27,2);
  fill(ink,4,40,11,34,18,30,25,29,39,36,43,47,32,44,15,44,10,46);
  fill(plum,5,40,19,31,34,36,40,46,24,43,14,43,9,45);
  fill(wine,5,39,17,32,32,38,38,44,25,40,17,40,10,43,12,39);
  fill(red,8,37,17,32,26,36,19,35,13,38,14,36);
  fill(ink,11,33,12,22,18,15,23,13,23,10,31,10,32,14,39,18,42,23,46,25,43,30,44,42,33,40,29,42,23,38);
  dot(steel,24,11,7,3);dot(glint,26,11,4);dot(shade,25,13,5);
  fill(steel,13,32,14,23,21,16,29,14,37,18,41,24,25,26,23,36);
  fill(silver,14,25,20,17,29,15,36,18,39,22,29,18,22,20,18,24);
  fill(shade,13,32,15,25,21,23,18,28,22,34,28,39,20,36);
  fill(glint,21,18,26,15,31,16,24,17);
  fill(ink,21,25,33,22,44,24,42,28,26,30,24,38,20,34);
  fill(steel,24,25,36,21,45,24,45,26,36,24,24,27);
  dot(silver,32,22,6);dot(glint,37,22,3);dot(silver,40,23,3);dot(glint,23,26,2,2);
  fill('#df713b',28,27,40,26,38,29,34,29);
  dot('#ffed93',34,27,5);dot('#fff3cb',37,28,1);
  fill(steel,24,29,30,31,40,29,43,31,43,40,34,38,30,40,24,35);
  fill(shade,24,30,33,33,39,38,33,37,30,39,25,35);
  fill(silver,29,31,40,29,43,31,35,32);
  dot(glint,40,30,2);dot(silver,42,31,1,8);
  for(let j=0;j<3;j++)dot(ink,34+3*j,33,1,3+j);
  dot(silver,24,31,1,4);dot(glint,25,35,2);dot(shade,29,19,2);dot(ink,18,26,2,2)
 }
 return {mount,zone,frame,warnings,occluded,target,ground,nearbyHint,readyHint,skillLabel,describeSlot,placeMessages}
})();
