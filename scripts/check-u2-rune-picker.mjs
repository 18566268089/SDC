// U2-V. All inventory, controller and save state is isolated in economyTest.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {economyTest} from './economy-fixture.mjs';

const out=process.argv.find(s=>s.startsWith('--capture='))?.slice(10);
if(out)await mkdir(out,{recursive:true});
const sizes=[[667,320],[740,360],[844,390],[920,414],[1024,576],[1280,720],[1366,768],[1920,1080]];
const faults=[];
function prepare(mode){
 readyToSave=false;empty();
 story.stage='S8';story.rebuilt.enchanter=true;unlockedWorldTier=mode==='basic'?0:1;
 check(LOCAL_ONLY_SAVES&&!window.sdcCloud&&sdcPlatform.isBeta,'beta only');
 const item=(key,n,store=false)=>{
  const q=loot(key,0,n);
  check(store?insert(q,vault.items,VW,vaultRows()):insert(q),key);
  return q
 };
 item('coin',mode==='full'?200000:120000);item('coin',600000,true);
 const a=item('runeAegis',4),b=mode==='stack'?a:item('runePlague',4,true);
 if(mode==='full'){
  for(const [items,w,h] of [[p.bag,BW,BH],[vault.items,VW,vaultRows()]]){
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    if(items.some(o=>o.gx===x&&o.gy===y))continue;
    check(insert(loot('ring'),items,w,h,{gx:x,gy:y}),'fill')
   }
  }
 }
 smithTab='fuse';panel('enchanter');
 const hit=k=>el('panel').querySelector('[data-work="'+k+'"]').click();
 hit(a.id);hit(b.id);
 return runesOf(4)
}
for(const touch of [true,false])await economyTest(async page=>{
 page.setDefaultTimeout(7000);
 const dial=page.locator('dialog.runePicker[open]');
 const button=cmd=>page.locator('#panel [data-work="'+cmd+'"]');
 const hit=cmd=>touch?button(cmd).tap():button(cmd).click();
 const state=()=>page.evaluate(()=>JSON.stringify([serial,p.bag,vault.items,runeInputs,campGold(),localStorage.getItem(activeSaveKey())]));
 const focus=()=>page.evaluate(()=>document.activeElement?.dataset.work);
 const snap=async(name,width)=>{
  const bad=await dial.evaluate(d=>{
   const issues=[],r=d.getBoundingClientRect();
   if(r.left< -1||r.top< -1||r.right>innerWidth+1||r.bottom>innerHeight+1)issues.push('viewport');
   if(/NaN|undefined|\[object Object\]/.test(d.innerText))issues.push('invalid text');
   for(const e of [d,...d.querySelectorAll('*')]){
    if(!e.clientWidth||!e.clientHeight)continue;
    const dx=e.scrollWidth-e.clientWidth,dy=e.scrollHeight-e.clientHeight;
    if(dx>2||dy>2)issues.push([e.dataset.work||e.className||e.tagName,dx,dy]);
    const b=e.getBoundingClientRect();
    if(b.top<r.top-1||b.bottom>r.bottom+1||b.left<r.left-1||b.right>r.right+1)issues.push(['clipped',e.className]);
    if(e.matches('button')&&(!e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))||b.height<34))issues.push(['button',e.dataset.work,b.height])
   }
   return issues
  });
  if(bad.length)faults.push([name,width,bad.slice(0,5)]);
  if(out&&[667,844,1280].includes(width))await page.screenshot({path:join(out,width+'-'+name+'.png'),animations:'disabled'})
 };
 for(const [width,height] of sizes.filter(([w])=>touch===(w<1000))){
  await page.setViewportSize({width,height});
  const keys=await page.evaluate(prepare,'dual');
  const before=await state();
  await hit('apply');
  assert.equal(await focus(),'cancelRune');
  assert.ok(await button('uw-confirm').isDisabled());
  await snap('initial',width);
  assert.match(await dial.innerText(),/130,000/);
  assert.match(await dial.innerText(),/590,000/);
  assert.equal(await dial.locator('.uv-material').count(),2);
  for(const key of keys){
   await hit('selectRune-'+key);
   await snap(key,width);
   assert.equal(await state(),before);
   assert.ok(await button('uw-confirm').isEnabled());
   await page.evaluate(key=>{
    const d=el('panel').querySelector('.runePicker'),r=runeDefs[key];
    check(d.querySelector('.uv-rune[aria-pressed=true]').dataset.work==='selectRune-'+key,'selection');
    check(['weapon','armor','acc'].every(k=>d.querySelector('.uv-preview').textContent.includes(r[k].txt)),'slot text');
    const pairs=DB.all('runeword_def').filter(w=>w.runeA===key||w.runeB===key);
    check(pairs.every(w=>d.querySelector('.uv-pairs').textContent.includes(w.name)),'advanced');
   },key)
  }
  await hit('cancelRune');
  assert.equal(await focus(),'apply');
  assert.equal(await state(),before);
  await page.evaluate(prepare,'full');await hit('apply');await hit('selectRune-runeThunder');
  await snap('no-space',width);
  assert.ok(await button('uw-confirm').isDisabled());
  assert.match(await dial.innerText(),/空间不足/);
  await hit('selectRune-runeAegis');
  assert.ok(await button('uw-confirm').isEnabled());
  await hit('cancelRune');
  await page.evaluate(prepare,'stack');await hit('apply');
  assert.equal(await dial.locator('.uv-material').count(),1);
  assert.match(await dial.innerText(),/不朽符文 ×2/);
  await hit('selectRune-runePlague');await snap('stack',width);
  await hit('uw-confirm');
  assert.deepEqual(await page.evaluate(()=>[campGold(),countCampItem('runePlague'),countCampItem('runeAegis')]),[590000,1,2]);
  console.log(width+'x'+height,'OK')
 }
 await page.evaluate(prepare,'basic');await hit('apply');await hit('selectRune-runeEclipse');
 assert.equal(await dial.locator('.uv-pairs').count(),0);
 await page.evaluate(()=>{camp.forge=5});
 await hit('uw-confirm');
 assert.equal(await dial.count(),0);
 assert.match(await page.locator('#feedback').innerText(),/重新核对/);
 assert.deepEqual(await page.evaluate(()=>[campGold(),countCampItem('runeEclipse')]),[720000,0]);
 await page.evaluate(prepare,'stack');await hit('apply');await hit('selectRune-runeEclipse');
 await page.evaluate(()=>{recipeRunes()[0].count=1});
 await hit('uw-confirm');
 assert.equal(await dial.count(),0);
 assert.ok(await button('apply').isDisabled());
 assert.deepEqual(await page.evaluate(()=>[campGold(),countCampItem('runeAegis'),countCampItem('runeEclipse')]),[720000,1,0]);
 if(touch)return;
 await page.evaluate(prepare,'dual');
 const before=await state();
 await hit('apply');
 const key=code=>page.keyboard.press(code);
 await key('Tab');await key('Enter');
 assert.equal(await button('selectRune-runeEclipse').getAttribute('aria-pressed'),'true');
 await key('ArrowRight');await key('Space');
 assert.equal(await button('selectRune-runeThunder').getAttribute('aria-pressed'),'true');
 await key('Escape');assert.equal(await focus(),'apply');assert.equal(await state(),before);
 await key('Enter');assert.equal(await dial.count(),1);
 await page.evaluate(()=>{
  const g={index:0,connected:true,axes:[0,0,0,0],buttons:Array.from({length:18},()=>({pressed:false}))};
  Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[g]});
  gpState.nextProbe=0;
  const press=i=>{g.buttons[i].pressed=true;pollGamepad(performance.now());g.buttons[i].pressed=false;pollGamepad(performance.now())};
  const open=()=>el('panel').querySelector('.runePicker[open]');
  press(12);press(0);
  check(open()?.querySelector('.uv-rune[aria-pressed=true]'),'pad selection');
  press(1);
  check(!open()&&runeInputs.length===2&&campGold()===720000&&gpState.focusEl?.dataset.work==='apply','pad cancel');
  press(0);press(12);press(0);
  check(open()?.querySelector('.uv-rune[aria-pressed=true]'),'pad second preview');
  press(13);press(15);
  check(gpState.focusEl.dataset.work==='uw-confirm','pad confirm reachable');
  press(0);
  check(!open()&&campGold()===590000&&forgeResult?.grade===4,'pad confirmed');
 });
 await page.evaluate(prepare,'dual');await hit('apply');await hit('selectRune-runeThunder');
 await page.evaluate(()=>{
  const b=el('panel').querySelector('[data-work=uw-confirm]');
  b.click();b.click();
  check(campGold()===590000&&countCampItem('runeThunder')===1&&countCampItem('runeAegis')===3,'single commit')
 })
},{touch});
assert.deepEqual(faults,[]);
console.log('U2-V picker · layout, real controls, cancel, stale quote and single commit passed');
