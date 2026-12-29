// U2-M · Damaged startup data and a real same-origin write while a destructive
// confirmation is already open. Isolated profiles, no live storage or services.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {economyTest} from './economy-fixture.mjs';

const out=process.argv.find(s=>s.startsWith('--capture='))?.slice(10);
if(out)await mkdir(out,{recursive:true});
for(const device of ['desktop','touch','small'])await economyTest(async(page,origin)=>{
 const touch=device!=='desktop';
 if(device==='small')await page.setViewportSize({width:667,height:320});
 page.setDefaultTimeout(8000);
 const unexpected=[];
 page.on('request',req=>{
  const u=new URL(req.url());
  if(u.protocol==='https:'&&(u.origin!==origin||req.method()!=='GET'||/config\.json|supabase/i.test(u.pathname)))unexpected.push(u.pathname)
 });
 const box=page.locator('#panel');
 const button=key=>box.locator('[data-do="'+key+'"]:visible');
 const press=key=>touch?button(key).tap():button(key).click();
 const slot=()=>page.evaluate(()=>[localStorage.getItem(SAVE_KEY),localStorage.getItem(BACKUP_KEY)]);
 const shot=async name=>{
  const issues=await box.evaluate(root=>{
   const bad=[],r=root.getBoundingClientRect();
   if(r.left< -1||r.top< -1||r.right>innerWidth+1||r.bottom>innerHeight+1)bad.push('outside viewport');
   if(!LOCAL_ONLY_SAVES||window.sdcCloud||document.querySelector('#cloudBody,[data-do=cloud],[data-do=github]'))bad.push('online');
   if(root.scrollHeight>root.clientHeight+2||root.scrollWidth>root.clientWidth+2)bad.push('page overflow');
   for(const n of root.querySelectorAll('header,footer,#umBlocked,button')){
    if(!n.clientWidth)continue;
    if(n.scrollWidth>n.clientWidth+2)bad.push('width '+(n.dataset.do||n.id));
    if(n.matches('#umBlocked,button:enabled')){
     const b=n.getBoundingClientRect();
     if(!n.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)))bad.push('covered '+(n.dataset.do||n.id))
    }
   }
   return bad
  });
  if(out)await page.screenshot({path:join(out,device+'-recovery-'+name+'.png'),animations:'disabled'});
  assert.deepEqual(issues,[],device+' '+name)
 };
 const pause=async()=>{
  await page.evaluate(()=>{pendingStoryQueue=[];dialogueState=null;if(modal!=='pause')leavePanel()});
  if(!await page.evaluate(()=>modal))await (touch?page.tap('#pause'):page.click('#pause'));
  await button('pview-settings').waitFor()
 };

 // Generate an actual backup, then truncate only the active slot before boot.
 const [bad,backup]=await page.evaluate(()=>{
  chronicle.runs=17;
  check(home&&phase==='ready'&&saveGame({forceDisk:true}),'initial save');
  const raw=localStorage.getItem(SAVE_KEY),broken=raw.slice(0,-11);
  localStorage.setItem(BACKUP_KEY,raw);
  localStorage.setItem(SAVE_KEY,broken);
  return [broken,raw]
 });
 const file=async()=>{
  const [picker]=await Promise.all([page.waitForEvent('filechooser'),press('import')]);
  await picker.setFiles({name:'camp.json',mimeType:'application/json',buffer:Buffer.from(backup)});
  await button('applysave').waitFor();
  assert.equal(await box.locator('.ul-compare article').count(),2)
 };
 await page.reload();
 await page.waitForFunction(()=>!readyToSave&&saveError&&p);
 assert.equal(await page.evaluate(()=>saveGame({forceDisk:true})),false);
 await pause();await press('uk-sync');
 await page.locator('#panel.uk-conflict.um').waitFor();await shot('startup');
 await press('uk-recover');await box.locator('#ulLocal').waitFor();
 assert.deepEqual(await page.evaluate(()=>[modal,pauseView]),['pause','settings']);
 assert.ok(await button('export').isDisabled(),'startup placeholder must not be exported');
 assert.deepEqual(await slot(),[bad,backup]);
 await file();await press('pause');
 await press('undo');await button('applysave').waitFor();await shot('restore');
 assert.match(await box.innerText(),/备份/);
 assert.deepEqual(await slot(),[bad,backup]);
 await press('applysave');await page.waitForFunction(()=>readyToSave&&!saveError&&chronicle.runs===17);
 const [restored,savedBackup]=await slot();
 assert.equal(JSON.parse(restored).chronicle.runs,17);
 assert.equal(savedBackup,backup,'boot placeholder must never replace the good backup');

 for(const action of ['applysave','reset']){
  await pause();await press('pview-settings');await press('uk-storage');
  if(action==='applysave')await file();else await press('confirm');
  assert.ok(await button(action).isEnabled());
  await button(action).focus();
  const peer=await page.evaluate(()=>{
   const frame=document.createElement('iframe');frame.hidden=true;document.body.append(frame);
   try{
    const data=JSON.parse(localStorage.getItem(SAVE_KEY));data.chronicle.runs+=8;
    const raw=JSON.stringify(data);decodeProgress(raw);
    frame.contentWindow.localStorage.setItem(SAVE_KEY,raw);
    return raw
   }finally{frame.remove()}
  });
  await page.waitForFunction(()=>!readyToSave&&saveError);
  await box.locator('#umBlocked').waitFor();
  assert.ok(await button(action).isDisabled());
  assert.equal(await page.evaluate(()=>document.activeElement?.dataset.do),'pause','focus should return to cancel');
  await shot('blocked-'+action);
  await button(action).evaluate(n=>n.click());
  assert.deepEqual(await slot(),[peer,backup]);
  await press('pause');
  assert.deepEqual(await page.evaluate(()=>[modal,pauseView]),['pause','settings']);
  await press('uk-sync');await page.locator('#panel.uk-conflict.um').waitFor();
  await press('uk-dismiss');
  assert.equal(await page.evaluate(()=>saveGame({forceDisk:true})),false);
  assert.deepEqual(await slot(),[peer,backup]);
  await page.reload();await page.waitForFunction(()=>readyToSave&&p);
  assert.equal(await page.evaluate(()=>chronicle.runs),JSON.parse(peer).chronicle.runs)
 }
 assert.deepEqual(unexpected,[]);
 console.log('U2-M',device,'startup backup restored, stale import/reset blocked, peer progress preserved')
},{touch:device!=='desktop'});
