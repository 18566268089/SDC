// Exercise the actual quote, next night, camp queue and serialized receipt.
// The browser is isolated. Cash, drops, boss defeat and storage failure are staged.
import {economyTest} from './economy-fixture.mjs';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';

const out=process.argv.find(a=>a.startsWith('--capture='))?.slice(10);
if(out)await mkdir(out,{recursive:true});
for(const device of ['desktop','touch','small'])await economyTest(async page=>{
 const touch=device!=='desktop';
 page.setDefaultTimeout(5500);
 if(device==='small')await page.setViewportSize({width:667,height:320});
 const box=page.locator('#panel');
 const button=cmd=>box.locator('[data-do="'+cmd+'"]:visible').first();
 const hit=cmd=>touch?button(cmd).tap():button(cmd).click();
 const shot=async name=>{
  if(out)await box.evaluate(async root=>{
   const art=root.querySelector('.ur-art');
   if(!art||!art.clientHeight)return;
   const img=new Image();
   img.src=getComputedStyle(art).backgroundImage.split('"')[1];await img.decode()
  });
  const issues=await box.evaluate(el=>{
   const bad=[],r=el.getBoundingClientRect();
   if(r.top< -1||r.left< -1||r.right>innerWidth+1||r.bottom>innerHeight+1)bad.push('bounds');
   if(el.scrollHeight>el.clientHeight+2)bad.push('page overflow');
   if(/undefined|NaN|\[object Object\]/.test(el.innerText))bad.push('bad text');
   for(const n of [el,...el.querySelectorAll('.ur-detail,.ur-side,.ur-field,.ur-book,.ur-head,footer,nav,button')]){
    if(n.scrollWidth>n.clientWidth+2)bad.push([n.tagName,n.className,n.scrollWidth,n.clientWidth]);
    if(n.tagName==='BUTTON'&&!n.closest('.ur-detail')){
     const b=n.getBoundingClientRect();
     if(b.width&&(b.bottom>r.bottom+1||b.top<r.top-1||b.left<r.left-1||b.right>r.right+1))bad.push(n.dataset.do)
    }
   }
   return bad
  });
  if(out)await page.screenshot({path:join(out,device+'-report-'+name+'.png'),animations:'disabled'});
  assert.deepEqual(issues,[],name+' '+device+' '+JSON.stringify(issues))
 };
 const modalIs=async k=>assert.equal(await page.evaluate(()=>modal),k);
 const read=()=>page.evaluate(()=>JSON.stringify(exProfile.last));
 const id=await page.evaluate(()=>{
  empty();story.ravenHalfUsed=true;
  check(insert(loot('coin',0,120000)),'wallet');
  for(let gy=0;gy<vaultRows();gy++)for(let gx=0;gx<VW;gx++)vault.items.push({...loot('ring'),gx,gy});
  exMapPrepare({size:'small',form:'river',seed:340629});startExpedition();
  const o=exCargoMark(loot('chess'),'search',1);
  check(insert(o),'shipment');defeat(enemies.find(e=>e.boss));dock();
  exAction('ex-ship');exAction('ex-pick-'+o.id);exAction('ex-deep');
  check(cycle===2&&trip.ex.fees===16000&&exProfile.pending[0].id===o.id,'full warehouse');
  dock();return o.id
 });
 await hit('ex-home');await modalIs('summary');
 const original=await read(),r=JSON.parse(original);
 assert.deepEqual([r.result,r.net,r.cashDelta,r.fees,r.shipped[0].pending,r.shipped[0].itemId],['extract',84000,-16000,16000,true,id]);
 await shot('win');assert.match(await box.innerText(),/结算时仓满/);
 await hit('ur-account');await shot('cash');
 assert.match(await box.innerText(),/− 出发时资产/);
 await page.keyboard.press('PageDown');
 assert.ok(await box.locator('.ur-detail').evaluate(n=>n.scrollTop>0||n.clientHeight===n.scrollHeight));
 await hit('ur-stats');await shot('stats');
 await hit('ur-pending');await shot('pending');await hit('ex-claim');
 assert.equal(await page.evaluate(()=>exProfile.pending.length),1);
 await page.evaluate(()=>{vault.items.length=0});
 await hit('ex-claim');await shot('claimed');
 assert.equal(await read(),original);
 assert.deepEqual(await page.evaluate(id=>[exProfile.pending.length,vault.items.filter(o=>o.id===id).length],id),[0,1]);
 await page.reload();
 await page.evaluate(()=>{check(home&&readyToSave,'restore');pendingStoryQueue=[];dialogueState=null;leavePanel();panel('archive')});
 await hit('codexSelect-chronicle');await hit('arcGo-chronicle');await shot('journal');
 await hit('ur-career');await shot('career');await hit('ur-history');await shot('history');
 await hit('ur-latest');await hit('ex-review');await shot('review');
 assert.match(await box.innerText(),/结算时仓满/);
 assert.equal(await read(),original);
 assert.equal(await page.evaluate(()=>chronicle.extracts),1);
 await page.keyboard.press('Escape');await modalIs('chronicle');
 await hit('back');await modalIs('archive');
 // An archived report must not pay out, settle, or leave camp on its own.
 await page.evaluate(()=>{
  story.stage='S8';story.rebuilt.archive=story.rebuilt.vault=true;
  leavePanel();exProfile.pending.push(loot('ring'));updateRadar();render();hud()
 });
 const visit=async (key,scope=page)=>touch?scope.locator(key).tap():scope.locator(key).click();
 await visit('[data-dock=services]');await visit('[data-service=archive]');
 await hit('codexSelect-chronicle');await hit('arcGo-chronicle');await hit('ex-review');await hit('ur-pending');
 assert.equal(await box.locator('[data-do=ex-claim],[data-do=ex-again],[data-do^="m5-"]').count(),0);
 await shot('history-pending');await hit('ur-vault');await modalIs('u2Services');
 assert.equal(await page.evaluate(()=>document.activeElement.dataset.service),'vault');
 await visit('#u2Services [data-close]');await modalIs('summary');
 await hit('back');await modalIs('chronicle');await hit('back');await modalIs('archive');await hit('back');
 await modalIs('u2Services');assert.equal(await page.evaluate(()=>document.activeElement.dataset.service),'archive');
 await visit('#u2Services [data-close]');
 assert.equal(await page.evaluate(()=>exProfile.pending.length),1);
 assert.equal(await read(),original);
 await page.evaluate(()=>exProfile.pending.pop());
 await page.evaluate(()=>{
  const old=snapshot();old.exProfile=structuredClone(exProfile);
  delete old.exProfile.last.shipped[0].pending;
  restoreProgress(decodeProgress(JSON.stringify(old)));exAction('ex-review')
 });
 assert.match(await box.innerText(),/旧记录未分仓位/);
 await page.evaluate(()=>{
  empty();story.ravenHalfUsed=true;
  const staff=loot('spear',2),armor=loot('ring',1);
  check(insert(staff)&&equip(staff)&&insert(armor)&&insert(loot('coin',0,120000)),'gear');
  exMapPrepare({size:'small',form:'river',seed:340651});startExpedition();
  check(insert(exCargoMark(loot('ore',0,2),'search',1)),'ore');
  const write=Storage.prototype.setItem;
  Storage.prototype.setItem=function(k,v){if(k===SAVE_KEY)throw Error('quota');return write.call(this,k,v)};
  try{lastHit='霜冕女王';p.hp=0;endRun(false)}finally{Storage.prototype.setItem=write}
  check(exRetry&&modal==='summary','expected blocked report')
 });
 if(await page.locator('#b35Death').count())await page.locator('#b35Death').dispatchEvent('pointerdown');
 await shot('retry');await page.keyboard.press('Escape');await modalIs('summary');
 assert.equal(await box.locator('button').count(),2);
 await hit('ex-retry');await shot('death');
 const loss=JSON.parse(await read());
 assert.deepEqual([loss.gold,loss.held.length,loss.lost.length,loss.loss],[120000,2,1,1600]);
 assert.match(await box.innerText(),/牧师保管中/);
 assert.equal(await page.evaluate(()=>chronicle.deaths),1);
 if(!touch)await page.evaluate(()=>{
  const gp={connected:true,index:0,buttons:Array.from({length:18},()=>({pressed:false})),axes:[0,0,0,0]};
  Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[gp]});
  gpState.nextProbe=0;
  const press=i=>{gp.buttons[i].pressed=true;pollGamepad(performance.now());gp.buttons[i].pressed=false;pollGamepad(performance.now())};
  press(5);check(el('panel').querySelector('[data-do=ur-account]').getAttribute('aria-pressed')==='true','RB');
  press(4);check(el('panel').querySelector('[data-do=ur-items]').getAttribute('aria-pressed')==='true','LB');
  press(1);check(modal!=='summary','B')
 });
 console.log(device,{net:r.net,cash:r.cashDelta,loss:loss.loss,held:loss.held.length,replay:'unchanged',retry:'once'})
},{touch:device!=='desktop'});
