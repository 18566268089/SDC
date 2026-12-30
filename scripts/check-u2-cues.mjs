// U2-W · live prompts on top of the existing combat scene. Use disposable profiles.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {economyTest} from './economy-fixture.mjs';

const out=process.argv.find(x=>x.startsWith('--capture='))?.slice(10);
if(out)await mkdir(out,{recursive:true});
const issues=[];
const sizes=[[568,320],[667,320],[740,360],[844,390],[915,412],[1024,768],[960,540],[1280,720],[1366,768],[1920,1080]];
function geometry(){
 const stageBox=stage.getBoundingClientRect(),faults=[];
 const list=['interact','groundBtn','toast','tip','hint'].map(el);
 const anchors=[...Object.values(slots),el('stick'),el('uhClock'),el('campDock')];
 const on=n=>n.offsetWidth&&getComputedStyle(n).visibility!=='hidden';
 for(const a of list){
  if(!on(a))continue;
  const r=a.getBoundingClientRect();
  if(r.x<stageBox.x-1||r.right>stageBox.right+1||r.y<stageBox.y-1||r.bottom>stageBox.bottom+1)faults.push(a.id+' outside');
  if(a.scrollHeight>a.clientHeight+2||a.scrollWidth>a.clientWidth+2)faults.push([a.id,'overflow',a.scrollWidth-a.clientWidth,a.scrollHeight-a.clientHeight]);
  if(/undefined|NaN|\[object Object\]/.test(a.innerText))faults.push(a.id+' content');
  if(a.tagName==='BUTTON'&&!a.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))faults.push(a.id+' covered');
  for(const b of [...list.slice(list.indexOf(a)+1),...anchors]){
   if(!on(b))continue;
   const v=b.getBoundingClientRect(),dx=Math.min(r.right,v.right)-Math.max(r.x,v.x),dy=Math.min(r.bottom,v.bottom)-Math.max(r.y,v.y);
   if(dx>1&&dy>1)faults.push([a.id,b.id||b.dataset.pad,Math.round(dx),Math.round(dy)])
  }
 }
 return faults
}
function setup(){
 readyToSave=false;empty();story.stage='S8';begin();resetInput();worldBubbles=[];
 check(LOCAL_ONLY_SAVES&&!window.sdcCloud,'only local');
 window.moveToCue=o=>{visit(o);p.foot={x:p.x,y:p.y};if(!home)uncover();updateZone();updateRadar();hud();render()};
 toast('已在营地');moveToCue(campResidents().find(r=>r.job==='gate'));
 check(guideTarget.job==='gate'&&!el('interact').hidden,'camp')
}
function field(){
 readyToSave=true;
 exMapPrepare({size:'large',seed:340803,prefer:7,form:'lake',bonus:true});
 check(startExpedition()&&exActive(),'start');
 readyToSave=false;
 for(const e of enemies)e.delay=180;
 resetInput();mouse.field=false;
 window.sample=chests.find(b=>b.exSearch?.full&&!b.exSearch.locked&&!b.exVault&&b.items.length>=2&&!b.exSearch.secret);
 check(sample,'sample');moveToCue(sample);
 drop(p,'gear',loot('ring',2));drops.at(-1).wait=1;
 toast('已抵达路标');moveToCue(sample);
 check(visibleChest===sample&&!visibleEvent&&!exExitAt()&&!el('interact').hidden&&!el('groundBtn').hidden,'available');
 check(!el('toast').hidden&&notice===1.5,'message')
}
for(const touch of [true,false])await economyTest(async page=>{
 await page.evaluate(()=>{window.requestAnimationFrame=()=>0});
 await page.waitForTimeout(120);
 const label=id=>page.locator('#'+id).innerText();
 const shot=async (name,w)=>{
  const result=await page.evaluate(geometry);
  if(result.length)issues.push([w,name,result]);
  if(out&&[667,844,1280].includes(w))await page.screenshot({path:join(out,w+'-'+name+'.png'),animations:'disabled'})
 };
 for(const [width,height] of sizes.filter(([w])=>touch===(w<=1024&&w!==960))){
  await page.setViewportSize({width,height});
  await page.evaluate(()=>{resize();mouse.field=false;gpState.connected=false;layout=defaultLayout();padPrefs=defaultPads();redrawPads()});
  await page.evaluate(setup);await shot('camp',width);
  await page.evaluate(()=>{
   gpState.connected=true;stage.classList.remove('gpUsing');updateRadar();
   check(el('interact').querySelector('kbd')?.textContent==='A','camp pad before first press');
   gpState.connected=false;updateRadar();
   check(mobile?!el('interact').querySelector('kbd'):el('interact').querySelector('kbd')?.textContent==='G','disconnect')
  });
  await page.evaluate(field);
  await shot('search',width);
  assert.match(await label('interact'),/搜索/);
  assert.match(await label('groundBtn'),/地面战利品/);
  assert.equal(await label('toast'),'已抵达路标');
  if(touch){
   assert.doesNotMatch(await label('interact'),/中键|G/);
   assert.doesNotMatch(await label('groundBtn'),/Z/);
   await page.evaluate(()=>{padPrefs.mirror=true;redrawPads();sample.exSearch.locked=true;updateRadar()});
   assert.match(await label('interact'),/开锁/);
   await shot('lock',width);
   await page.evaluate(()=>{
    padPrefs.mirror=false;padPrefs.items={interact:{x:.5,y:.79,s:85},run:{x:.09,y:.53,s:115}};
    redrawPads();updateRadar()
   });
   await shot('custom',width);
   await page.evaluate(()=>{sample.exSearch.locked=false;padPrefs=defaultPads();redrawPads();updateRadar()})
  }else{
   await page.evaluate(()=>{layout.KeyG='KeyU';layout.KeyF='KeyZ';updateKeys();updateRadar()});
   assert.match(await label('interact'),/U.*中键/);
   assert.doesNotMatch(await label('groundBtn'),/Z/);
   await page.evaluate(()=>{gpState.connected=true;mouse.field=false;updateRadar()});
   assert.match(await label('interact'),/↓/);assert.match(await label('groundBtn'),/→/);
   await shot('pad',width);
   await page.evaluate(()=>{gpState.connected=false;layout=defaultLayout();updateKeys();updateRadar()});
   for(const k of ['light','heavy','wheel','potion','bag']){
    await page.evaluate(k=>slots[k].dispatchEvent(new PointerEvent('pointerenter',{pointerType:'mouse'})),k);
    assert.ok((await label('tip')).length>4);
    await page.evaluate(k=>{
     const tip=el('tip').textContent;
     if(k==='heavy'||k==='light'){
      const m=weaponMove(currentWeapon(),k==='heavy'?3:0);
      check(tip.includes(reachLabel(m)),'weapon range');
      check(tip.includes(k==='heavy'?(m.contact/stat('speed')).toFixed(2):weaponRate(weaponSpec(currentWeapon()))),'timing')
     }
     if(k==='wheel')check(tip.includes(equippedSkill(k).t1)&&tip.includes((skillBaseCD(k)*stat('cd')).toFixed(1)),'skill details')
    },k);
    await shot(k,width);
    await page.evaluate(k=>slots[k].dispatchEvent(new PointerEvent('pointerleave',{pointerType:'mouse'})),k)
   }
  }
  await page.evaluate(()=>{
   toast('行囊中需要 '+catalog.exKey[1]);sample.items[0].progress=.15;updateRadar();
   check(el('interact').textContent.includes('继续搜索'),'resume')
  });await shot('resume',width);
  await page.evaluate(()=>{
   sample.items[0].progress=0;useNearby();
   check(exSearchState===sample&&el('interact').hidden,'live search');
   toast('行囊空间不足，散落物仍在原处');updateRadar();hud()
  });
  await shot('live',width);
  await page.evaluate(()=>{
   exSearchStop();moveToCue(route.exMap.exits[0]);
   toast('已抵达路标');updateRadar();
   check(!el('interact').hidden&&el('interact').dataset.kind==='exit','exit');
  });await shot('exit',width);
  await page.evaluate(()=>{
   useNearby();check(trip.ex.exit,'countdown');
   toast('已抵达路标');updateZone();updateRadar();hud();
   check(el('interact').hidden&&!el('uhClock').hidden,'exit in progress');
  });await shot('countdown',width);
  console.log(width+'x'+height)
 }
},{touch});
if(issues.length)throw Error(JSON.stringify(issues));
console.log('U2-W layout, bound keys, touch, mirrored pads, gamepad labels, tips, live search and countdown passed');
