import {economyTest} from './economy-fixture.mjs';
import {mkdir} from 'node:fs/promises';
const root=process.argv.find(x=>x.startsWith('--capture='))?.slice(10);
if(root)await mkdir(root,{recursive:true});
function setup(){
 readyToSave=false;empty();story.stage='S8';begin();resetInput();worldBubbles=[];
 readyToSave=true;exMapPrepare({size:'large',seed:340803,prefer:7,form:'lake',bonus:true});
 check(startExpedition()&&exActive(),'start');readyToSave=false;
 for(const e of enemies)e.delay=180;
 resetInput();mouse.field=false;
 window.frameShow=()=>{uncover();updateZone();updateRadar();hud();render()};
 window.sample=chests.find(b=>b.exSearch?.full&&!b.exSearch.locked&&!b.exVault&&b.items.length>=2&&!b.exSearch.secret);
 check(sample,'sample');visit(sample);p.foot={x:p.x,y:p.y};frameShow();
 notice=0;el('toast').hidden=true;el('hint').hidden=true;
 p.gear[0]=loot('spear',1);resetWeaponState();career.weaponXp.spear=120;
 safe.level=2;BH=11;
 window.overflow=()=>{
    return [...exScan.querySelectorAll('button,strong,header,.pageBar,#exScanSpace,#exScanCount,#exScanCapacity,#exScanTip,.uh-pick,.uh-aux')].filter(e=>e.clientWidth>0&&(e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1)).map(e=>[e.id||e.tagName,e.scrollWidth-e.clientWidth,e.scrollHeight-e.clientHeight]);
 };
 window.spearBadges=()=>{trip.flags.returnThrust=1;trip.flags.empowerSpear=2.5;career.weaponBranches.spear='B';p.st=stamina();frameShow()};
 window.noCollision=(a,b)=>{
  if(!(a?.offsetWidth&&b?.offsetWidth))return;
  const r=a.getBoundingClientRect(),v=b.getBoundingClientRect();
  check(Math.min(r.right,v.right)<=Math.max(r.x,v.x)+1||Math.min(r.bottom,v.bottom)<=Math.max(r.y,v.y)+1,
   'overlap '+(a.id||a.textContent)+' '+(b.id||b.textContent))
 };
}
function checkFight(){
 gpState.connected=false;padPrefs=defaultPads();resize();redrawPads();spearBadges();
 const a=slots.light.querySelector('.uh-next'),b=slots.heavy.querySelector('.uh-next');
 check(a.textContent==='回马'&&b.textContent==='按住旋枪'&&!el('interact').hidden,'live branch cues');
 noCollision(a,b);noCollision(a,el('interact'));noCollision(b,el('interact'))
}
function checkSearch(pad){
 if(!pad){
  exSearchBegin(sample);
  for(let i=0;i<=sample.total&&!sample.searched;i++)exSearchTick(90);
  if(el('exScanPack').hidden)exSearchManage();
  exSearchPrompt(true);U2Search.select(sample.items[0],0)
 }
 gpState.connected=pad;
 if(mobile){padPrefs.mirror=pad;redrawPads()}
 stage.classList.toggle('gpUsing',pad);U2Search.input(pad);exScanFrame();frameShow();
 const issues=overflow();check(!issues.length,JSON.stringify(issues));
 check(!el('exScanTip').hidden&&!el('exScanPack').hidden,'expanded selection');
 const raw=JSON.stringify(trip.flags);
 check(slots.bag.getAttribute('aria-label')==='收起背包'+(pad?' ↓':mobile?'':' B'),'current fold hint');
 check(slots.wheel.getAttribute('aria-label').startsWith(equippedSkill('wheel').name+(pad?' LT':mobile?'':' E')),'skill hint');
 if(pad)check(el('exScanBag').title.includes('↓')&&el('exScanAll').title.includes('→'),'pad equip');
 if(!mobile)for(const badge of document.querySelectorAll('.uh-next'))noCollision(badge,exScan);
 U2Hud.frame();check(JSON.stringify(trip.flags)===raw,'HUD must not mutate combat state')
}
for(const touch of [true,false])await economyTest(async page=>{
 await page.evaluate(()=>window.requestAnimationFrame=()=>0);await page.waitForTimeout(110);
 await page.evaluate(setup);
 for(const [w,h] of [[568,320],[667,320],[844,390],...(touch?[]:[[960,540],[1280,720]])]){
  await page.setViewportSize({width:w,height:h});await page.waitForTimeout(120);
  const snap=async k=>{if(root)await page.screenshot({path:root+'/'+w+'-'+(touch?'touch':'keys')+'-'+k+'.png',animations:'disabled'})};
  await page.evaluate(checkFight);await snap('fight');
  await page.evaluate(checkSearch,false);await snap('bag');
  await page.evaluate(checkSearch,true);await snap('pad');
  await page.evaluate(()=>{exSearchStop();frameShow();check(slots.bag.getAttribute('aria-label').endsWith(' R3'),'controller bag restored')});
  console.log(w,h,touch?'touch':'keyboard','adjacent cues, search, controller labels OK')
 }
},{touch})
