// Test final compositing, not just canvas pixels. The stamina shadow scales with window width.
import {createRequire} from 'node:module';
import {resolve,sep} from 'node:path';
import {strict as assert} from 'node:assert';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const root=resolve('docs'),origin='https://sdc-hud.invalid';
const browser=await chromium.launch({channel:process.env.SDC_BROWSER||'chrome'});
try{
 for(const [width,height,touch] of [[960,560],[1280,720],[1920,1080],[2560,1440],[3840,2160],[844,390,true],[667,320,true]]){
  const page=await browser.newPage({viewport:{width,height},isMobile:!!touch,hasTouch:!!touch,reducedMotion:'no-preference'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.stack));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await page.route('**/*',route=>{
   const url=new URL(route.request().url()),path=resolve(root,url.pathname.slice(1));
   if(url.origin!==origin||!path.startsWith(root+sep))return route.abort();
   return route.fulfill({path})
  });
  await page.goto(origin+'/index.html');
  await page.evaluate(()=>{
   toggleGMMode();panel('gm');career.unlockedWeapons=playableWeapons();
   p.gear[0]=loot('katana',0);resetWeaponState();startGMTraining(false);
  });
  const intent=()=>page.locator('#weaponRes').getAttribute('aria-label');
  const ready=()=>page.locator('#weaponMeter').evaluate(m=>m.classList.contains('iaiReady'));
  assert.equal(await page.locator('#weaponMeter').innerText(),'');
  assert.equal(await ready(),false);
  assert.equal(await intent(),'刀意 0 / 10');
  await page.evaluate(()=>{triggerWeaponEmpower();hud()});
  assert.equal(await intent(),'刀意 4 / 10');
  assert.equal(await page.locator('#weaponCount').getAttribute('data-count'),'4/10');
  const box=await page.locator('#weaponRes').boundingBox();
  assert.equal(box.height,6);assert.ok(box.width>=60);
  const clip={x:Math.floor(box.x),y:Math.floor(box.y),width:Math.ceil(box.width)+1,height:8};
  const png=await page.screenshot({clip});
  const lit=await page.evaluate(async ({source,box,clip})=>{
   const bitmap=await createImageBitmap(new Blob([Uint8Array.from(atob(source),x=>x.charCodeAt(0))],{type:'image/png'}));
   const g=new OffscreenCanvas(bitmap.width,bitmap.height).getContext('2d');
   g.drawImage(bitmap,0,0);
   return Array.from({length:10},(_,i)=>{
    const x=Math.floor(box.x-clip.x+(i+.5)*box.width/10),y=Math.floor(box.y-clip.y+3);
    return g.getImageData(x,y,1,1).data[0]>200
   })
  },{source:png.toString('base64'),box,clip});
  assert.deepEqual(lit,[true,true,true,true,false,false,false,false,false,false],width+'px shadow occlusion');
  const effect=await page.evaluate(()=>{
   const meter=el('weaponMeter'),state=()=>meter.classList.contains('iaiReady');
   gainKatana(trip.flags,5);hud();
   const nine=state();
   gainKatana(trip.flags,1);hud();
   const once=meter.getAnimations({subtree:true}).find(a=>a.animationName==='iaiSweep');
   gainKatana(trip.flags,1);hud();
   const again=meter.getAnimations({subtree:true}).find(a=>a.animationName==='iaiSweep');
   return [nine,state(),!!once&&once===again,getComputedStyle(meter,'::before').animationName,
    meter.innerText,labels.some(l=>l.str.includes('刀意满'))]
  });
  assert.deepEqual(effect,[false,true,true,'iaiGlow','',false]);
  assert.equal(await intent(),'刀意 10 / 10 · 可居合');
  const rect=id=>page.locator('#'+id).boundingBox();
  const meter=await rect('weaponMeter'),bar=await rect('trainingBar'),energy=await rect('energy'),portrait=await rect('talentPortrait'),count=await rect('weaponCount');
  assert.ok(count.width>0&&count.x>meter.x+meter.width&&count.x+count.width<=bar.x&&meter.y>=energy.y+energy.height&&box.x>portrait.x+portrait.width-1,'meter overlap '+JSON.stringify({width,meter,count,bar}));
  const flow=await page.evaluate(()=>{
   const state=()=>{hud();return el('weaponMeter').classList.contains('iaiReady')};
   const hold=()=>{keys.add('KeyK');setAttack('heavy',0);for(let n=0;n<30;n++)heroStep(1/120)};
   hold();hud();
   const cue=()=>slots.heavy.querySelector('.uh-next').textContent;
   const progress=cue()===floor(p.act.charge*100)+'%';
   const obstacle={...ahead(p,p.act.a,25),kind:'column',r:10};
   walls.push(obstacle);hud();const blocked=cue()==='受阻';walls.pop();
   press('roll');heroStep(1/120);
   const cancelled=p.act?.k==='roll'&&state();
   resetGMTraining();gainKatana(trip.flags,KR.cap);hold();keys.delete('KeyK');heroStep(1/120);
   const spent=p.act?.iaiDash&&!state()&&trip.flags.katanaIntent===0;
   resetGMTraining();gainKatana(trip.flags,KR.cap);hud();stepKatana(KR.idle+KR.decay,trip.flags);
   return [progress,blocked,cancelled,spent,!state()&&trip.flags.katanaIntent===KR.cap-1]
  });
  assert.deepEqual(flow,[true,true,true,true,true]);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.evaluate(()=>{gainKatana(trip.flags,1);hud()});
  assert.equal(await ready(),true);
  assert.equal(await page.locator('#weaponMeter').evaluate(m=>m.getAnimations({subtree:true}).length),0);
  await page.evaluate(()=>{resetGMTraining();press('light')});
  await page.waitForFunction(()=>el('weaponRes').title==='刀意 1 / 10',null,{timeout:4500});
  const resources=await page.evaluate(()=>{
   const list=[];gainKatana(trip.flags,KR.cap);hud();
   for(const key of ['dualRevolvers','arcaneBlade','eclipseStaff','abyssGrimoire','arcaneChakram','sword']){
    p.gear[0]=loot(key,0);resetWeaponState();hud();
    const meter=el('weaponMeter');
    if(meter.innerText||meter.classList.contains('iaiReady'))throw Error('text or stale katana effect: '+key);
    list.push(meter.hidden?'':el('weaponRes').title)
   }
   return list
  });
  assert.deepEqual(resources.map(t=>t.split(' ')[0]),['双轮弹巢','悬浮剑印','元素印','触手','旋刃','剑势']);
  const marks=await page.evaluate(()=>{
   const f=trip.flags,c=el('weaponRes'),g=c.getContext('2d');
   const read=()=>{
    hud();
    const lit=[.25,.75].map(u=>g.getImageData(Math.floor(c.width*u),6,1,1).data[0]>200);
    return [el('weaponCount').dataset.count,...lit,slots.heavy.querySelector('.uh-next').textContent]
   };
   const empty=read();gainSwordPower(f,1);
   const one=read();gainSwordPower(f,1);
   return [empty,one,read()]
  });
  assert.deepEqual(marks,[['0/2',false,false,''],['1/2',true,false,'直刺'],['2/2',true,true,'决']]);
  const badge=page.locator('#hud .uh-next:not([hidden])');
  assert.equal(await badge.innerText(),'决');
  assert.equal(await badge.evaluate(n=>{
   const r=n.getBoundingClientRect(),s=n.closest('.slot').getBoundingClientRect();
   return !!r.width&&!!r.height&&(!stage.classList.contains('touchPlay')||r.top>=s.top-1&&r.bottom<=s.bottom+1)
  }),true,'visible badge '+width);
  assert.deepEqual(errors,[]);
  console.log(width+'x'+height,'4/10 pixels, full cue, roll, release, decay, reduced motion, swap OK');
  await page.close()
 }
}finally{await browser.close()}
