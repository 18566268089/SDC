// U2-T · Exercise the real notice and the longest supported saved queue.
// Synthetic queues and gift destinations are confined to the disposable context.
import assert from 'node:assert/strict';
import {economyTest} from './economy-fixture.mjs';

const sizes=[[667,320],[844,390],[920,414],[1024,576],[1170,658],[1280,720],[1366,768],[1920,1080]];
const faults=[];
for(const touch of [true,false])await economyTest(async page=>{
 page.setDefaultTimeout(5000);
 const initial=await page.evaluate(()=>{
  check(LOCAL_ONLY_SAVES&&sdcPlatform.isBeta,'local beta only');
  readyToSave=false;
  return localStorage.getItem(activeSaveKey())
 });
 const views=sizes.filter(([width])=>(width<1024)===touch);
 const close=page.locator('#panel.trophy.ut [data-do=dismiss]');
 async function fit(width,selector,scenario){
  const errors=await page.evaluate(selector=>{
   const root=document.querySelector(selector),bad=[];
   const r=root.getBoundingClientRect();
   if(!r.width||!r.height||r.left< -1||r.top< -1||r.right>innerWidth+1||r.bottom>innerHeight+1)bad.push('viewport');
   if(/NaN|undefined|\[object Object\]/.test(root.innerText))bad.push('invalid content');
   for(const n of [root,...root.querySelectorAll('*')]){
    if(!n.clientWidth||!n.clientHeight||!(n instanceof HTMLElement))continue;
    const style=getComputedStyle(n),dx=n.scrollWidth-n.clientWidth,dy=n.scrollHeight-n.clientHeight;
    const scroll=n.matches('.ut-list')&&['auto','scroll'].includes(style.overflowY);
    if(dx>2||(!scroll&&dy>3))bad.push([n.dataset.do||n.className||n.tagName,dx,dy])
   }
   return bad
  },selector);
  if(errors.length)faults.push([width,scenario,errors.slice(0,6)])
 }
 for(const [width,height] of views){
  await page.setViewportSize({width,height});
  await page.evaluate(()=>{
   empty();story.stage='S8';story.ravenHalfUsed=true;worldBubbles=[];
   for(const k of REBUILD_KEYS)story.rebuilt[k]=true;
   const key='seal';
   check(insert(loot(key))&&insert(loot(key),vault.items,VW,vaultRows())&&insert(loot(key),safe.items,exCargoSafeWidth(),safeRows()),'three locations');
   hud();render()
  });
  for(const count of [1,19,2048]){
   const keys=await page.evaluate(count=>{
    const keys=exCustodyKeys().filter(k=>k!==EX_EMBER_HEART_KEY&&exCustodyInfo(k)?.[0]===4);
    check(keys.length===19,'expected 19 ordinary mythic relics');
    const queue=Array.from({length:count},(_,i)=>count===1?'seal':keys[i%keys.length]);
    panel('inventory');pendingRelics=queue.slice();leavePanel();
    check(modal==='trophy'&&!pendingRelics.length,'queue not consumed');
    return [...new Set(queue)]
   },count);
   await close.waitFor({state:'visible'});
   const visibleKeys=await page.locator('#panel.trophy.ut .ut-relic[data-relic]').evaluateAll(rows=>rows.map(r=>r.dataset.relic));
   assert.deepEqual(visibleKeys.sort(),keys.sort(),width+' grouped queue '+count);
   const copy=await page.locator('.ut-relic[data-relic=seal]').innerText();
   for(const place of ['行囊','仓库','保险匣'])assert.ok(copy.includes(place),width+' '+copy);
   assert.ok((await page.locator('#panel.trophy.ut header').innerText()).includes(String(count)));
   if(count>1)await page.evaluate(()=>{
    const list=el('panel').querySelector('.ut-list');
    list.scrollTop=list.scrollHeight;
    const last=[...list.querySelectorAll('.ut-relic')].at(-1);
    const b=last.getBoundingClientRect(),l=list.getBoundingClientRect();
    check(b.width>0&&b.height>0&&b.top>=l.top-2&&b.bottom<=l.bottom+2,'last relic clipped')
   });
   await fit(width,'#panel.trophy.ut','relics '+count);
   if(touch)await close.tap();else await close.click();
   assert.equal(await page.evaluate(()=>modal),'','dismiss returns to camp')
  }
  // Simulate separate delivery outcomes without creating or moving physical items.
  for(const count of [1,2,3,9]){
   await page.evaluate(count=>{
    check(advancedWeapons.length===9,'expected all advanced weapons');
    const gained=advancedWeapons.slice(0,count),receipt=new Map();
    for(const [i,key] of gained.entries()){
     receipt.set(key,i%2?'仓库':'行囊');
     receipt.set('bp_'+key,i%3?'仓库':'待领')
    }
    showWeaponUnlock(gained,receipt)
   },count);
   await page.locator('#weaponUnlock .ut-destination').first().waitFor({state:'visible'});
   assert.equal(await page.locator('#weaponUnlock [data-weapon]').count(),count);
   const destination=(await page.locator('#weaponUnlock .ut-destination').innerText()).replace(/\s/g,'');
   const labels=count===1?['行囊','待领']:count===9?['行囊5件','仓库10件','待领3件']:['武器·行囊','图纸·待领','武器与图纸·仓库'];
   for(const part of labels)assert.ok(destination.includes(part),destination);
   await fit(width,'#weaponUnlock','weapons '+count);
   const conflict=await page.evaluate(()=>{
    const box=el('weaponUnlock').getBoundingClientRect();
    const zone=stage.getBoundingClientRect();
    check(home&&!modal&&el('veil').hidden,'camp street');
    const blocked=['place','waveNum','heroPanel'].filter(id=>{
     const r=el(id).getBoundingClientRect();
     return r.width>0&&r.height>0&&box.right>r.left&&box.left<r.right&&box.top<r.bottom&&box.bottom>r.top
    });
    if(box.right>zone.left+zone.width*.4)blocked.push('gate');
    return blocked
   });
   if(conflict.length)faults.push([width,count,'camp',conflict]);
  }
 }
 // A field unlock must never intercept a tap or overlap the live boss cues.
 await page.evaluate(()=>{
  clearTimeout(weaponNoticeTimer);el('weaponUnlock').hidden=true;
  exMapPrepare({size:'large',seed:340803,prefer:7,form:'lake',bonus:true});startExpeditionNow();
  enemies=[];orbs=[];events=[];chests=[];p.inv=200;
  const foe=spawn('matron',p.x+82,p.y);
  Object.assign(foe,{x:p.x+82,y:p.y,angry:true,aggro:true,delay:200});
  updateZone();updateRadar();render();hud()
 });
 for(const [width,height] of views){
  await page.setViewportSize({width,height});
  await page.evaluate(()=>{
   showBossBanner('首领狂怒觉醒','攻速与招式强化 · 决战加速','angry');
   const w=advancedWeapons[0];showWeaponUnlock([w],new Map([[w,'仓库'],['bp_'+w,'待领']]))
  });
  await page.waitForTimeout(260);
  const overlap=await page.evaluate(()=>{
   const box=el('weaponUnlock'),s=getComputedStyle(box),b=box.getBoundingClientRect();
   const visible=s.visibility!=='hidden'&&s.display!=='none'&&+s.opacity>0;
   const problems=[];
   if(visible&&s.pointerEvents!=='none')problems.push('pointer events');
   for(const id of ['boss','bossBanner']){
    const n=el(id),r=n.getBoundingClientRect(),style=getComputedStyle(n);
    if(!r.width||!r.height||style.visibility==='hidden'||+style.opacity===0)problems.push('hidden '+id);
    if(visible&&Math.min(r.right,b.right)>Math.max(r.left,b.left)+1&&Math.min(r.bottom,b.bottom)>Math.max(r.top,b.top)+1)problems.push('overlap '+id)
   }
   return problems
  });
  if(overlap.length)faults.push([width,'boss',overlap])
 }
 assert.ok(await page.evaluate(saved=>!readyToSave&&localStorage.getItem(activeSaveKey())===saved,initial),'test fixtures must not be saved')
},{touch});
assert.deepEqual(faults,[],JSON.stringify(faults));
console.log('U2-T layout OK',sizes.length,'sizes · 1/19/2048 finds, 1/2/3/9 weapon unlocks, boss cues');
