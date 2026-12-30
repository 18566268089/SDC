// U2-M: exercise the actual save command and settlement transaction in isolated
// browser profiles. Only the starting inventory, quota fault and pad are staged.
import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {economyTest} from './economy-fixture.mjs';

const out=process.argv.find(a=>a.startsWith('--capture='))?.slice(10);
if(out)await mkdir(out,{recursive:true});
for(const device of ['desktop','touch','small'])await economyTest(async(page,origin)=>{
 const touch=device!=='desktop';
 if(device==='small')await page.setViewportSize({width:667,height:320});
 page.setDefaultTimeout(7000);
 const unexpected=[];
 page.on('request',req=>{
  const u=new URL(req.url());
  if(u.protocol==='blob:'||u.protocol==='data:')return;
  if(u.origin!==origin||req.method()!=='GET'||/config\.json|supabase/i.test(u.pathname))unexpected.push(u.pathname)
 });
 const box=page.locator('#panel');
 const button=key=>box.locator('[data-do="'+key+'"]:visible');
 const click=node=>touch?node.tap():node.click();
 const press=key=>click(button(key));
 const modalIs=async name=>assert.equal(await page.evaluate(()=>modal),name);
 const focus=()=>page.evaluate(()=>document.activeElement?.dataset.do);
 const slot=()=>page.evaluate(()=>localStorage.getItem(SAVE_KEY));
 const shot=async name=>{
  const issues=await box.evaluate(root=>{
   const rect=root.getBoundingClientRect(),bad=[];
   if(rect.left< -1||rect.top< -1||rect.bottom>innerHeight+1||rect.right>innerWidth+1)bad.push('bounds');
   if(root.scrollHeight>root.clientHeight+2)bad.push('page scroll');
   if(/NaN|undefined|\[object Object\]/.test(root.innerText))bad.push('data');
   if(!LOCAL_ONLY_SAVES||window.sdcCloud||document.querySelector('#cloudBody,[data-do=cloud],[data-do=github]'))bad.push('online');
   for(const n of [root,...root.querySelectorAll('header,footer,section,[role=alert],button')]){
    if(!n.clientWidth)continue;
    if(n.scrollWidth>n.clientWidth+2)bad.push(['overflow',n.dataset.do||n.className]);
    if(root.classList.contains('um')&&n.tagName==='BUTTON'){
     const text=document.createRange();text.selectNodeContents(n);
     const tops=Array.from(text.getClientRects(),r=>r.top);
     if(Math.max(...tops)-Math.min(...tops)>parseFloat(getComputedStyle(n).fontSize)*.75)bad.push(['wrap',n.dataset.do])
    }
    if(!n.matches('button:enabled'))continue;
    const r=n.getBoundingClientRect(),x=(r.left+r.right)/2,y=(r.top+r.bottom)/2;
    if(!n.contains(document.elementFromPoint(x,y)))bad.push(['covered',n.dataset.do])
   }
   return bad
  });
  if(out)await page.screenshot({path:join(out,device+'-failure-'+name+'.png'),animations:'disabled'});
  assert.deepEqual(issues,[],device+' '+name+' '+JSON.stringify(issues))
 };
 const download=async key=>{
  const [file]=await Promise.all([page.waitForEvent('download'),press(key)]);
  const raw=await readFile(await file.path(),'utf8'),data=JSON.parse(raw);
  assert.equal(data.game,'ember-watch-beta');assert.equal(data.channel,'beta');
  return page.evaluate(text=>decodeProgress(text),raw)
 };
 const fresh=()=>page.evaluate(()=>{
  empty();story.ravenHalfUsed=true;
  const weapon=loot('spear',2);
  check(insert(weapon)&&equip(weapon)&&insert(loot('ring',1))&&insert(loot('coin',0,120000)),'setup');
  check(saveGame({forceDisk:true}),'seed '+saveError);
  updateRadar();render();hud()
 });
 const quota=()=>page.evaluate(()=>{
  const write=Storage.prototype.setItem;
  window.fault={fails:0};
  Storage.prototype.setItem=function(k,v){
   if(k===SAVE_KEY){
    fault.fails++;
    throw new DOMException('Storage full','QuotaExceededError')
   }
   return write.call(this,k,v)
  };
  window.releaseQuota=()=>{Storage.prototype.setItem=write}
 });
 const recover=()=>page.evaluate(()=>releaseQuota());
 const locked=async()=>{
  const profile=await page.evaluate(()=>[gmMode,activeSaveKey()]);
  await page.keyboard.press('Escape');await modalIs('summary');
  await page.keyboard.press('F8');await modalIs('summary');
  await page.evaluate(()=>panel('pause'));await modalIs('summary');
  assert.deepEqual(await page.evaluate(()=>[gmMode,activeSaveKey()]),profile);
  if(!touch){
   await page.evaluate(()=>{
    const g={connected:true,index:0,buttons:Array.from({length:18},()=>({pressed:false})),axes:[0,0,0,0]};
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[g]});
    gpState.nextProbe=0;pollGamepad(performance.now());
    for(const pressed of [true,false]){g.buttons[1].pressed=pressed;pollGamepad(performance.now())}
    delete navigator.getGamepads;gpState.nextProbe=0;pollGamepad(performance.now())
   });
   await modalIs('summary')
  }
 };
 // A different same-origin document performs a real localStorage write.
 const overwrite=async()=>{
  const raw=await page.evaluate(()=>{
   const other=JSON.parse(localStorage.getItem(SAVE_KEY));
   other.chronicle.runs+=12;other.time+=500;
   const text=JSON.stringify(other);decodeProgress(text);
   const frame=document.createElement('iframe');frame.hidden=true;document.body.append(frame);
   frame.contentWindow.localStorage.setItem(SAVE_KEY,text);frame.remove();
   return text
  });
  await page.waitForFunction(()=>!readyToSave&&saveError);
  return raw
 };
 const reload=async expected=>{
  await page.reload();await page.waitForFunction(()=>readyToSave&&p);
  assert.equal(await page.evaluate(()=>chronicle.runs),JSON.parse(expected).chronicle.runs)
 };
 const failedRun=async extract=>{
  await fresh();
  await page.evaluate(extract=>{
   exMapPrepare({size:'small',form:'river',seed:340651});startExpedition();
   check(exActive()&&insert(exCargoMark(loot('ore',0,2),'search',1)),'trip');
   for(const e of enemies)e.delay=60;
   if(extract){defeat(enemies.find(e=>e.boss));dock()}
   check(saveGame({forceDisk:true}),'field '+saveError)
  },extract);
  await quota();
  const prior=await page.evaluate(()=>{
   const before=localStorage.getItem(SAVE_KEY);
   if(modal==='exDock')exAction('ex-home');
   else{lastHit='霜冕女王';p.hp=0;endRun(false)}
   check(exRetry&&modal==='summary'&&fault.fails===1,'expected failed commit');
   return before
  });
  const layer=page.locator('#b35Death');
  if(await layer.count())await layer.dispatchEvent('pointerdown');
  assert.equal(await slot(),prior);
  assert.ok(await page.locator('#panel.ur-retry.um').isVisible());
  assert.equal(await focus(),'ex-retry');
  assert.equal(await button('ex-again').count(),0);assert.equal(await button('back').count(),0);
  return prior
 };
 const fromSave=({exProfile,chronicle,vault})=>({last:exProfile.last,extracts:chronicle.extracts,deaths:chronicle.deaths,
  priest:exProfile.priest,pending:exProfile.pending,vault:vault.items});
 const receipt=async()=>fromSave(await page.evaluate(()=>JSON.parse(JSON.stringify({exProfile,chronicle,vault}))));

 // A normal failed save can be exported and retried without leaving pause.
 await fresh();await click(page.locator('#pause'));await modalIs('pause');
 const before=await slot();
 await page.evaluate(()=>chronicle.runs+=5);await quota();await press('save');
 assert.equal(await slot(),before);await shot('local');
 await press('uk-sync');assert.ok(await page.locator('#panel.uk-conflict.um').isVisible());
 await shot('local-detail');
 const copy=await download('export');assert.equal(copy.chronicle.runs,JSON.parse(before).chronicle.runs+5);
 assert.equal(await slot(),before);
 await recover();await press('save');await modalIs('pause');
 assert.equal(await page.locator('#panel.um').count(),0);
 assert.equal(JSON.parse(await slot()).chronicle.runs,copy.chronicle.runs);
 assert.equal(await page.evaluate(()=>saveError),'');
 await press('back');

 // A failed settlement is retained in memory. Keep the fault through a
 // second attempt and compare the download and final slot to the first receipt.
 const prior=await failedRun(true),first=await receipt();
 assert.equal(first.extracts,JSON.parse(prior).chronicle.extracts+1);
 assert.ok(first.last.credited>0&&first.vault.some(o=>o.key==='coin'&&o.count===first.last.credited));
 await shot('settlement');await locked();
 assert.deepEqual(fromSave(await download('ex-download')),first);
 assert.equal(await slot(),prior);await modalIs('summary');
 await press('ex-retry');await modalIs('summary');
 assert.equal(await page.evaluate(()=>exRetry&&fault.fails),2);
 assert.deepEqual(await receipt(),first);assert.equal(await slot(),prior);
 await shot('repeat');await recover();await press('ex-retry');
 assert.equal(await page.evaluate(()=>exRetry),false);
 assert.deepEqual(await receipt(),first);assert.deepEqual(fromSave(JSON.parse(await slot())),first);
 assert.equal(await button('ex-retry').count(),0);
 await shot('saved');

 // A newer local slot must survive viewing the warning and returning.
 await fresh();await click(page.locator('#pause'));const other=await overwrite();
 await modalIs('pause');await shot('conflict');assert.ok(await button('save').isDisabled());
 await press('uk-sync');await shot('conflict-detail');
 assert.ok(await page.locator('#panel.uk-conflict.um').isVisible());
 assert.match(await box.innerText(),/刷新/);assert.equal(await button('save').count(),0);
 assert.equal(await box.getByRole('button',{name:/刷新/}).count(),0);
 await press('uk-dismiss');await modalIs('pause');
 assert.ok(await button('save').isDisabled());
 assert.equal(await page.evaluate(()=>saveGame()),false);assert.equal(await slot(),other);
 await reload(other);

 // A second writer may win before its storage event reaches this window.
 // The writer's synchronous comparison must lead to the same stopped state.
 if(!touch){
  await fresh();await click(page.locator('#pause'));
  const peer=await page.evaluate(()=>{
   const data=JSON.parse(localStorage.getItem(SAVE_KEY));
   data.chronicle.runs++;const text=JSON.stringify(data);
   localStorage.setItem(SAVE_KEY,text);
   check(!saveGame()&&!readyToSave,'stale writer before storage event');
   return text
  });
  await press('uk-sync');assert.match(await box.innerText(),/另一页/);
  assert.equal(await slot(),peer);await reload(peer)
 }

 // If the user is already selecting "confirm switch", a new slot invalidates
 // that confirmation, including the keyboard/controller activation target.
 await fresh();await click(page.locator('#pause'));
 await press('pview-settings');await press('checkupdate');await press('updSwitch');
 assert.equal(await focus(),'updCancel');
 await page.keyboard.press('ArrowRight');assert.equal(await focus(),'updConfirm');
 const switched=await overwrite();
 await modalIs('update');await shot('switch-conflict');
 assert.ok(await button('updConfirm').isDisabled());assert.equal(await focus(),'updCancel');
 assert.match(await box.locator('#umBlocked').innerText(),/另一页/);
 await press('updCancel');await modalIs('update');
 assert.ok(await button('updSwitch').isDisabled());assert.ok(await button('updReload').isDisabled());
 assert.equal(await slot(),switched);await reload(switched);

 // An independent write arriving on the locked report is a conflict now.
 // The only safe action is exporting the pending result. Never overwrite the winner.
 await failedRun(false);const pending=await receipt();assert.equal(pending.last.held.length,2);
 await recover();const newer=await overwrite();
 await modalIs('summary');await shot('settlement-conflict');
 assert.match(await box.innerText(),/另一页/);assert.ok(await button('ex-retry').isDisabled());
 assert.equal(await focus(),'ex-download');await locked();
 assert.deepEqual(fromSave(await download('ex-download')),pending);
 await modalIs('summary');assert.equal(await slot(),newer);assert.deepEqual(await receipt(),pending);
 assert.deepEqual(unexpected,[]);
 console.log('U2-M',device,{localRetry:true,settlement:'two failures, one result',export:true,
  otherSlot:'retained',channelSwitch:'blocked',reportLocked:true,cloudRequests:0})
},{touch:device!=='desktop'});
