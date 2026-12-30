// U2-T. Run against local beta assets with a disposable save, no external requests.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {economyTest} from './economy-fixture.mjs';

const out=process.argv.find(s=>s.startsWith('--capture='))?.slice(10);
if(out)await mkdir(out,{recursive:true});

function start(){
 empty();story.stage='S8';story.ravenHalfUsed=true;
 for(const k of REBUILD_KEYS)story.rebuilt[k]=true;
 worldBubbles=[];readyToSave=true;
 // Resolve story-gated weapon gifts before comparing all inventory slots on reload.
 checkWeaponUnlocks(true);p.bag.length=0;vault.items=[];
 check(sdcPlatform.isBeta&&LOCAL_ONLY_SAVES&&!window.sdcCloud,'local beta only');
 check(insert(loot('seal'),vault.items,VW,vaultRows()),'old copy in vault');
 exMapPrepare({size:'large',seed:340803,prefer:7,form:'lake',bonus:true});startExpedition();
 for(const e of enemies)e.delay=100;
 check(!home&&exActive()&&!modal,'expedition started');
 for(const item of [loot('crown'),{...loot('seal'),known:false},{...loot('seal'),looted:true},loot(EX_EMBER_HEART_KEY)])
  celebrateLater(item);
 check(!pendingRelics.length,'unknown, old, lower quality and special items must not queue');
 drops.length=0;
 for(const key of ['seal','sun','seal','feather'])drop(p,'gear',exCargoMark(loot(key),'drop',0));
 panel('ground')
}

// Attach before opening the presentation so the first prompt must refer to a pad.
function padStart(){
 const pad={index:0,connected:true,buttons:Array.from({length:18},()=>({pressed:false})),axes:[0,0,0,0]};
 Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]});
 let now=performance.now();gpState.nextProbe=0;pollGamepad(now);
 window.trophyPress=i=>{
  for(const down of [true,false]){pad.buttons[i].pressed=down;pollGamepad(now+=85)}
 }
}

for(const [device,width,height] of [['desktop',1280,720],['touch',844,390],['small',667,320]]){
 const touch=device!=='desktop';
 await economyTest(async page=>{
  await page.setViewportSize({width,height});
  page.setDefaultTimeout(5500);
  const hit=locator=>touch?locator.tap():locator.click();
  const press=(name,key='do')=>hit(page.locator('#panel [data-'+key+'="'+name+'"]:visible'));
  const pane=page.locator('#panel.trophy.ut'),button=pane.locator('[data-do=dismiss]');
  const rows=pane.locator('.ut-relic[data-relic]');
  const assertView=async name=>assert.equal(await page.evaluate(()=>modal),name,device+' expected '+name);
  const goods=()=>page.evaluate(()=>({
   bag:p.bag.map(o=>[o.id,o.key,o.count]),safe:safe.items.map(o=>[o.id,o.key,o.count]),
   vault:vault.items.map(o=>[o.id,o.key,o.count]),gear:p.gear.map(o=>o?.id),
   found,gold:p.gold,bank:vaultGold(),displayed:discoveredRelics,returned:exProfile.returned||[]
  }));
  const shot=async name=>{
   if(!out)return;
   await pane.locator('.ut-niche').evaluate(async n=>{
    const img=new Image();
    img.src=getComputedStyle(n).backgroundImage.slice(5,-2);await img.decode();
    check(img.naturalWidth===160&&img.naturalHeight===112,'relic background')
   });
   await page.screenshot({path:join(out,device+'-'+name+'.png'),animations:'disabled'})
  };
  await page.evaluate(start);
  await press('ground-0','cmd');await press('pickGroundSafe','cmd');await press('pickAllGround','cmd');
  const before=await goods();
  assert.deepEqual(before.safe.map(o=>o[1]),['seal']);
  assert.deepEqual(before.bag.map(o=>o[1]).sort(),['feather','seal','sun']);
  await page.evaluate(()=>{
   check(pendingRelics.length===4&&pendingRelics.filter(k=>k==='seal').length===2,'pickup count');
   check(replay().pendingRelics.join(',')===pendingRelics.join(','),'queue saved');
   pendingRelics.unshift(EX_EMBER_HEART_KEY)
  });
  await press('back');await assertView('trophy');
  assert.deepEqual(await page.evaluate(()=>[celebrating,pendingRelics.length,replay().pendingRelics.length]),[true,0,0]);
  assert.equal(await rows.count(),3);
  const contents=await pane.innerText();
  assert.match(contents,/4\s*件\s*\/\s*3\s*种/);
  assert.doesNotMatch(contents,/烬月之心|undefined|NaN/);
  const same=await pane.locator('[data-relic=seal]').innerText();
  for(const part of ['绯月印玺×2','行囊×1','仓库×1','保险匣×1'])assert.ok(same.replace(/\s/g,'').includes(part),part+' '+same);
  assert.equal(await pane.locator('.ut-niche canvas').count(),1);
  if(touch)assert.doesNotMatch(await button.innerText(),/Esc|Enter|Space/);
  else assert.match(await button.innerText(),/Esc/);
  const time=await page.evaluate(()=>[elapsed,route.exMap.clock]);
  await page.waitForTimeout(230);
  await shot('multiple');
  assert.deepEqual(await page.evaluate(()=>[elapsed,route.exMap.clock]),time,'must pause combat and exploration');
  assert.deepEqual(await goods(),before);
  await press('dismiss');await assertView('');
  assert.deepEqual(await goods(),before);
  await page.evaluate(()=>{
   check(!celebrating&&!audioEngine.fanfare,'presentation still active');
   panel('inventory');leavePanel();check(!modal,'duplicate presentation');
   check(saveGame({forceDisk:true}),'save after dismiss')
  });
  await page.reload();await page.waitForFunction(()=>readyToSave&&p&&!home);
  assert.deepEqual(await goods(),before,'real items persisted after dismissal');
  assert.deepEqual(await page.evaluate(()=>pendingRelics),[]);

  // Queue real field pickups. Closing a bag opened from pause must return to pause.
  await page.evaluate(()=>{
   if(modal)leavePanel();
   for(const e of enemies)e.delay=100;
   const item=exCargoMark(loot('voidEye'),'drop',0);
   gather({k:'gear',value:item,x:p.x});
   check(item.looted&&p.bag.includes(item)&&pendingRelics[0]==='voidEye','ground pickup');
   panel('pause')
  });
  await press('inventory');await press('back');await assertView('trophy');
  assert.equal(await rows.count(),1);
  assert.match(await rows.innerText(),/深空凝视/);
  assert.match(await button.innerText(),/返回暂停/);
  await page.waitForTimeout(250);await shot('single');
  if(touch)await press('dismiss');else await page.keyboard.press('Escape');
  await assertView('pause');
  await page.emulateMedia({reducedMotion:'reduce'});
  const still=await goods();
  await page.evaluate(()=>{
   // Legacy queues contain keys only. Some items have already been moved or consumed.
   panel('inventory');pendingRelics=[EX_EMBER_HEART_KEY,'exLastKingsThrone'];
   audioSettings.mute=true;leavePanel()
  });
  await assertView('trophy');
  assert.ok(await pane.evaluate(node=>node.classList.contains('ut-still')));
  assert.match(await rows.innerText(),/当前未持有/);
  assert.equal(await page.evaluate(()=>!!audioEngine.fanfare),false);
  await shot('still');
  assert.deepEqual(await page.evaluate(()=>{
   prizeFrame(revealTime+5649);const before=modal;
   prizeFrame(revealTime+5650);
   return [before,modal,celebrating,pendingRelics.length]
  }),['trophy','',false,0]);
  assert.deepEqual(await goods(),still);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.evaluate(()=>{
   panel('inventory');pendingRelics=[EX_EMBER_HEART_KEY];leavePanel();
   check(!modal&&!pendingRelics.length,'heart only must not open normal trophy');
   window.openTrophyForTest=()=>{
    panel('inventory');
    pendingRelics=exCustodyKeys().filter(k=>exCustodyInfo(k)[0]===4);
    leavePanel()
   }
  });
  if(!touch){
   for(const key of ['Enter','Space','b']){
    await page.evaluate(()=>openTrophyForTest());await assertView('trophy');
    if(key==='Enter'){
     const keys=await page.evaluate(()=>exCustodyKeys().filter(k=>exCustodyInfo(k)[0]===4&&k!==EX_EMBER_HEART_KEY));
     assert.deepEqual(await rows.evaluateAll(list=>list.map(n=>n.dataset.relic)),keys);
     await page.keyboard.press('m');
     assert.equal(await page.evaluate(()=>audioSettings.mute),false);
     await page.keyboard.press('m');
     assert.equal(await page.evaluate(()=>audioSettings.mute),true);
     await page.keyboard.press('ArrowDown');
     const list=pane.locator('.ut-list');
     await page.waitForFunction(()=>document.querySelector('.ut-list')?.scrollTop>0);
     await page.waitForFunction(()=>{
      const active=document.querySelector('.ut-featured');
      return active===document.querySelector('.ut-list').children[1]&&
       active.querySelector('canvas').toDataURL()===document.querySelector('.ut-niche canvas').toDataURL()
     });
     await shot('scrolled');await page.keyboard.press('ArrowUp');
     await page.waitForFunction(()=>document.querySelector('.ut-list')?.scrollTop===0);
     assert.ok(await list.isVisible())
    }
    await page.keyboard.press(key);await assertView('')
   }
   await page.evaluate(padStart);
   for(const key of [0,1,9]){
    await page.evaluate(()=>panel('pause'));
    await press('inventory');
    await page.evaluate(()=>{
     pendingRelics=exCustodyKeys().filter(k=>exCustodyInfo(k)[0]===4);
     leavePanel()
    });
    await assertView('trophy');assert.match(await button.innerText(),/A/);
    if(key===0){
     await page.evaluate(()=>trophyPress(13));
     await page.waitForFunction(()=>document.querySelector('.ut-list')?.scrollTop>0);
     await page.evaluate(()=>trophyPress(12));
     await page.waitForFunction(()=>document.querySelector('.ut-list')?.scrollTop===0)
    }
    await page.evaluate(k=>trophyPress(k),key);await assertView('pause')
   }
   assert.deepEqual(await goods(),still)
  }
  console.log('U2-T trophy',device,'pickup, custody, persistence, dismissal, reduced motion, 5650 ms OK')
 },{touch})
}
