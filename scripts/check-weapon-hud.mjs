// Test final compositing, not just canvas pixels. The stamina shadow scales with window width.
import {createRequire} from 'node:module';
import {resolve,sep} from 'node:path';
import {strict as assert} from 'node:assert';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const root=resolve('docs'),origin='https://sdc-hud.invalid';
const browser=await chromium.launch({channel:process.env.SDC_BROWSER||'chrome'});
try{
 for(const [width,height,touch] of [[960,560],[1280,720],[1920,1080],[2560,1440],[3840,2160],[844,390,true],[667,320,true]]){
  const page=await browser.newPage({viewport:{width,height},isMobile:!!touch,hasTouch:!!touch});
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
  const label=page.locator('#weaponReadout');
  assert.equal(await label.innerText(),'刀意 0/10');
  await page.evaluate(()=>{triggerWeaponEmpower();hud()});
  assert.equal(await label.innerText(),'刀意 4/10');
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
  await page.evaluate(()=>{gainKatana(trip.flags,6);hud()});
  assert.equal(await label.innerText(),'刀意 10/10 可居合');
  const rect=id=>page.locator('#'+id).boundingBox();
  const readout=await rect('weaponReadout'),bar=await rect('trainingBar'),energy=await rect('energy'),portrait=await rect('talentPortrait');
  assert.ok(readout&&readout.height>=12&&readout.x+readout.width<=bar.x&&readout.y>=energy.y+energy.height&&box.x>portrait.x+portrait.width-1,'readout overlap '+width);
  await page.evaluate(()=>{resetGMTraining();press('light')});
  await page.waitForFunction(()=>el('weaponReadout').textContent==='刀意 1/10',null,{timeout:4500});
  const resources=await page.evaluate(()=>{
   const list=[];
   for(const key of ['dualRevolvers','arcaneBlade','eclipseStaff','abyssGrimoire','arcaneChakram','sword']){
    p.gear[0]=loot(key,0);resetWeaponState();hud();
    const text=el('weaponReadout');
    list.push(text.getClientRects().length?text.textContent:'')
   }
   return list
  });
  assert.deepEqual(resources.map(t=>t.split(' ')[0]),['双轮弹巢','悬浮剑印','元素印','触手','旋刃','']);
  assert.deepEqual(errors,[]);
  console.log(width+'x'+height,'katana 0 → 4 → 10 → reset → light hit 1, composited 4/10, swap OK');
  await page.close()
 }
}finally{await browser.close()}
