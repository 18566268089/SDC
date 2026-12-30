'use strict';
// U2-H. Read live combat state only. Never start an action, advance a timer or
// mutate the world's visibility, random seed or input buffer while painting.
const U2Hud=(()=>{
 const padKeys={light:'X',heavy:'Y',dash:'RB',wheel:'LT',star:'RT',potion:'↑',bag:'R3',roll:'A',run:'LB',guard:'B'};
 const follow={
  sword:['swordStance','直刺','heavy'],knife:['shadowStab','双刺','light'],
  spear:['returnThrust','回马','light'],axe:['axeCounter','反震','heavy'],sabre:['stepCut','回旋','light']
 };
 const short={arcaneBlade:'回闪',abyssGrimoire:'汲步',katana:'见切',moonBow:'瞬矢',eclipseStaff:'星弹',tollHammer:'敲钟',moonScythe:'勾割'};
 const setText=(node,text)=>{if(node.textContent!==text)node.textContent=text};
 function mount(){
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
  if(p.cd[k]>0||!weaponAttackReady(w,k,f)||!canStart(k))return '';
  if(k==='heavy'&&!(gmMode&&gmFlags.god)&&p.st+.01<heavyStaminaCost())return '';
  if(w==='katana'&&k==='heavy'&&f.katanaIntent===KR.cap)return '长按·居合';
  const row=follow[w]||d4Follow[w];
  if(!row||row[2]!==k||((w==='sword'||w==='axe')&&weaponBranch(w)==='B'))return '';
  return f[row[0]]>0||w==='sabre'&&p.running?short[w]||row[1]:''
 }
 // Expiring follow-up windows are not part of the slower equipment/HUD cache.
 function frame(){
  const field=!home&&!draftPads&&!gmTraining;
  if(field!==stage.classList.contains('uh-field')){
   stage.classList.toggle('uh-field',field);
   // Put the numeric readout in the same flex row as the level. Long oath
   // and title strings yield to HP and shield without moving the meters.
   (field?el('heroName'):el('hp').parentElement).append(el('hpText'))
  }
  stage.classList.toggle('uh-challenge',!!(abyss||bossRush));
  stage.classList.toggle('uh-pad',gpState.connected);
  if(!slots.light)return;
  const f=trip.flags,w=currentWeapon();
  for(const k of ['light','heavy']){
   const node=slots[k].querySelector('.uh-next'),txt=home||modal||gmTraining?'':cue(w,k,f);
   if(node){setText(node,txt);if(node.hidden!==!txt)node.hidden=!txt}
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
 return {mount,zone,frame,warnings,occluded}
})();
