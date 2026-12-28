// C3-M5.4 T14. Disposable saves and UI events, no live services.
// Optional SDC_M5_SHOTS directory receives fresh desktop / touch captures.
import {m5Test,beforeM5Test} from './m5-fixture.mjs';
import assert from 'node:assert/strict';
import {join} from 'node:path';

for(const touch of [false,true])await m5Test(async page=>{
 page.setDefaultTimeout(6500);
 const node=act=>page.locator('#panel [data-do="'+act+'"]').first();
 const click=async act=>touch?node(act).tap():node(act).click();
 const panel=page.locator('#panel');
 const shot=async name=>{
  const dir=process.env.SDC_M5_SHOTS;
  if(dir)await page.screenshot({animations:'disabled',path:join(dir,(touch?'touch':'desktop')+'-'+name+'.png')})
 };
 const snapshot=()=>page.evaluate(()=>[modal,p.gold,p.gear[0]?.key||'',exProfile.priest.length,serial]);
 const bounds=async()=>{
  const layout=await panel.evaluate(n=>{
   const rect=n.getBoundingClientRect(),clipped=[...n.querySelectorAll('button')].filter(b=>{
    if(b.closest('.m5List'))return false;
    const r=b.getBoundingClientRect();
    return r.bottom>rect.bottom+1||r.top<rect.top-1||r.right>rect.right+1||r.left<rect.left-1
   });
   return {x:n.scrollWidth-n.clientWidth,y:n.scrollHeight-n.clientHeight,clipped:clipped.map(b=>b.outerHTML)}
  });
  assert.ok(layout.x<=1&&layout.y<=1&&!layout.clipped.length,JSON.stringify(layout))
 };
 const die=async()=>{
  await page.evaluate(()=>{
   check(!home&&trip.ex.riskVersion,'no eligible departure');
   lastHit='狼王';p.hp=0;endRun(false);
   document.getElementById('b35Death')?.click()
  });
  await page.locator('#b35Death').waitFor({state:'hidden'});
  await node('m5-open').waitFor()
 };
 const [a,b,sum,fee]=await page.evaluate(()=>{
  empty();
  const sword=loot('sword',2),spare=loot('knife',1);
  check(insert(sword)&&equip(sword)&&insert(spare)&&insert(loot('coin',0,120000)),'departure fixture');
  exMapPrepare({form:'river',size:'small',seed:340651});
  panel('gate');
  return [sword.id,spare.id,price(sword)+price(spare),price(sword)]
 });
 const details=panel.locator('.exRiskQuote');
 await details.locator('summary').click();
 assert.match(await details.innerText(),/穿戴.*\n备用/);
 await details.locator('summary').click();
 await click('depart');await die();
 await shot('summary');
 assert.deepEqual((await snapshot()).slice(0,4),['summary',120000,'',2]);
 await click('m5-open');
 await click('dlgNext');assert.match(await panel.innerText(),/金币.*营地卖价/);
 await click('dlgNext');assert.match(await panel.innerText(),/免费挑一把/);
 await click('dlgNext');
 assert.equal(await page.evaluate(()=>dialogueState.stage.code),'S4');
 await click('dlgSkip');await node('m5-one').waitFor();
 const before=await snapshot();
 assert.equal(before[0],'recovery');
 await shot('list');await bounds();
 await click('m5-item-'+b);
 await click('m5-all');await shot('bill');await bounds();
 assert.ok((await panel.innerText()).includes(sum.toLocaleString('en-US')));
 await click('m5-cancel');
 assert.equal(await node('m5-item-'+b).getAttribute('aria-pressed'),'true');
 assert.deepEqual(await snapshot(),before);
 await click('m5-item-'+a);
 await click('m5-one');
 await page.waitForTimeout(150);
 if(touch)await click('m5-confirm');
 else{
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.evaluate(()=>gpState.focusEl?.dataset.do),'m5-confirm');
  await page.keyboard.press('Enter')
 }
 assert.equal(await page.evaluate(()=>el('panel').querySelector('[role=status]').innerText.includes('已赎回')),true,await panel.innerText());
 assert.deepEqual(await snapshot(),['recovery',120000-fee,'',1,before[4]]);
 await click('m5-loan');
 assert.match(await panel.innerText(),/已有可用武器.*行囊/);
 await click('back');
 assert.equal(await page.evaluate(()=>exProfile.last.heldValue),sum);
 await click('back');await page.reload();
 await page.evaluate(()=>{check(home&&readyToSave&&exProfile.priest.length===1,'missing remainder');leavePanel();panel('priest')});
 await click('m5-open');await click('m5-all');await click('m5-confirm');
 assert.equal(await page.evaluate(()=>exProfile.priest.length),0,await panel.innerText());
 assert.equal((await snapshot())[1],120000-sum);
 await click('back');assert.equal((await snapshot())[0],'priest');
 // With the weapons in the bag, a second death should allow a free choice.
 await page.evaluate(()=>{panel('gate')});
 await click('depart');await die();await click('m5-loan');
 await click('m5-pick-spear');await shot('relief');await bounds();
 const loan=await snapshot();
 await click('m5-take');await shot('take');await bounds();
 if(touch)await click('m5-cancel');else await page.keyboard.press('Escape');
 assert.deepEqual(await snapshot(),loan);
 if(touch){await click('m5-take');await click('m5-confirm')}
 else{
  // Exercise the actual gamepad polling path, including safe default focus.
  const focus=await page.evaluate(()=>{
   const pad={connected:true,index:0,axes:[0,0],buttons:Array.from({length:18},()=>({pressed:false,value:0}))};
   const old=Object.getOwnPropertyDescriptor(navigator,'getGamepads');
   Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]});
   gpState.nextProbe=0;
   const hit=i=>{pad.buttons[i].pressed=true;pollGamepad(performance.now());pad.buttons[i].pressed=false;pollGamepad(performance.now())};
   try{
    hit(15);
    const a=gpState.focusEl?.dataset.do;
    hit(0);const b=gpState.focusEl?.dataset.do;
    hit(15);const c=gpState.focusEl?.dataset.do;hit(0);
    return [a,b,c]
   }finally{if(old)Object.defineProperty(navigator,'getGamepads',old);else delete navigator.getGamepads}
  });
  assert.deepEqual(focus,['m5-take','m5-cancel','m5-confirm'])
 }
 assert.deepEqual(await snapshot(),['recovery',loan[1],'spear',2,loan[4]+1],await panel.innerText());
 await page.reload();
 assert.equal(await page.evaluate(()=>p.gear[0]?.mercy&&p.gear[0]?.key),'spear');
 const long=await page.evaluate(()=>{
  // Add prior batches for scrolling. Use real copies with independent IDs.
  leavePanel();
  const source=exProfile.priest[0];
  const rows=Array.from({length:26},(_,i)=>{
   const row=structuredClone(source);
   row.item.id=serial++;row.tripId=i+1;return row
  });
  exProfile.priest.unshift(...rows);
  check(insert(loot('coin',0,5000000))&&saveGame({forceDisk:true}),'long list fixture');
  panel('priest');return exProfile.priest.length
 });
 assert.equal(long,28);
 await click('m5-open');await shot('long');await bounds();
 await click('m5-next');await click('m5-next');await bounds();
 await click('m5-all');
 assert.match(await panel.innerText(),/仓库尚未重建/);
 assert.equal(await page.evaluate(()=>exProfile.priest.length),28);
 await page.evaluate(()=>{story.rebuilt.vault=true;vault.level=VAULT_MAX_LEVEL});
 await click('m5-all');
 assert.match(await panel.innerText(),/历次共 28 件/);
 await click('m5-cancel');await click('m5-prev');
 assert.match(await panel.innerText(),/2 \/ 3/);
 console.log(JSON.stringify({touch,ids:[a,b],total:sum,first:fee,after:120000-sum,loan:'spear',held:2,long,inputs:touch?'tap':'mouse, keyboard and simulated pad'}))
},{touch});

// The historical beta and current stable policy must hide the service.
for(const legacy of [false,true])await beforeM5Test(async page=>{
 const v=await page.evaluate(()=>{
  empty();panel('priest');check(!el('panel').querySelector('[data-do="m5-open"]'),'exposed unfinished service');
  startDialogue('S3B');
  const text=dialogueState.lines.map(o=>o.text).join('');
  check(!text.includes('营地卖价')&&!text.includes('免费挑一把'),'unavailable recovery story');
  return snapshot().version
 });
 assert.equal(v,legacy?29:30);
 console.log('ordinary channel',v)
},{legacy})
