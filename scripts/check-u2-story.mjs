// U2-N. Disposable offline profiles. Use real story callbacks and camp panels.
// SDC_BROWSER=msedge node scripts/check-u2-story.mjs [--capture=directory]
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {economyTest} from './economy-fixture.mjs';

const out=process.argv.find(a=>a.startsWith('--capture='))?.slice(10);
if(out)await mkdir(out,{recursive:true});
for(const device of ['desktop','touch','small'])await economyTest(async(page,origin)=>{
 const touch=device!=='desktop',unexpected=[];
 page.setDefaultTimeout(6500);
 page.on('request',req=>{
  const u=new URL(req.url());
  if(['data:','blob:'].includes(u.protocol))return;
  if(u.origin!==origin||req.method()!=='GET'||/supabase|config\.json/i.test(u.pathname))unexpected.push(u.pathname)
 });
 if(device==='small')await page.setViewportSize({width:667,height:320});
 await page.reload();
 const box=page.locator('#panel');
 const button=key=>box.locator('[data-do="'+key+'"]:visible');
 const click=n=>touch?n.tap():n.click();
 const hit=key=>click(button(key));
 const esc=()=>page.keyboard.press('Escape');
 const visitNPC=code=>page.evaluate(k=>callResident(campResidents().find(a=>a.job===k)),code);
 const modalIs=async key=>assert.equal(await page.evaluate(()=>modal),key,device+' expected '+key);
 const checkLayout=async name=>{
  const issues=await box.evaluate(root=>{
   const rect=root.getBoundingClientRect(),bad=[];
   if(!root.matches('.un.un-'+modal))bad.push('missing U2-N panel '+modal);
   if(!rect.width||rect.top< -1||rect.left< -1||rect.bottom>innerHeight+1||rect.right>innerWidth+1)bad.push('bounds');
   if(root.scrollHeight>root.clientHeight+2)bad.push('page scroll');
   if(/NaN|undefined|\[object Object\]|\[\[(gold|red):/.test(root.innerText))bad.push('text');
   if(!LOCAL_ONLY_SAVES||window.sdcCloud||document.querySelector('#cloudBody,[data-do=cloud],[data-do=github]'))bad.push('online');
   for(const n of [root,...root.querySelectorAll('header,section,aside,main,article,footer,nav,p,button')]){
    if(!n.clientWidth||!n.clientHeight)continue;
    const id=n.dataset.do||n.className||n.tagName;
    if(n.scrollWidth>n.clientWidth+2)bad.push(['width',id,n.scrollWidth,n.clientWidth]);
    if(n.scrollHeight>n.clientHeight+3&&!/auto|scroll/.test(getComputedStyle(n).overflowY))bad.push(['height',id,n.scrollHeight,n.clientHeight]);
    if(!n.matches('button:enabled'))continue;
    const r=n.getBoundingClientRect(),x=(r.left+r.right)/2,y=(r.top+r.bottom)/2;
    let scrolled=false;
    for(let p=n.parentElement;p!==root;p=p.parentElement){
     if(!/auto|scroll/.test(getComputedStyle(p).overflowY))continue;
     const a=p.getBoundingClientRect();
     if(y<a.top||y>a.bottom){scrolled=true;break}
    }
    if(!scrolled&&!n.contains(document.elementFromPoint(x,y)))bad.push(['covered',n.dataset.do||n.className])
   }
   return bad
  });
  if(out&&name)await page.screenshot({path:join(out,device+'-story-'+name+'.png'),animations:'disabled'});
  assert.deepEqual(issues,[],device+' '+name+' '+JSON.stringify(issues))
 };
 const line=async(code,idx,shot)=>{
  await box.evaluate((root,[code,idx])=>{
   const d=dialogueState;
   check(modal==='dialogue'&&d?.stage.code===code&&d.idx===idx,'story '+code+' line '+idx);
   const l=d.lines[idx],text=l.text.replace(/\[\[(gold|red):([^\]]+)\]\]/g,'$2').replace(/\s/g,'');
   const shown=root.innerText.replace(/\s/g,'');
   check(root.innerText.includes(l.speaker)&&shown.includes(text)&&shown.includes((idx+1)+'/'+d.lines.length),'missing '+l.id)
  },[code,idx]);
  await checkLayout(shot)
 };
 const pad=i=>page.evaluate(i=>{
  const g={connected:true,index:0,buttons:Array.from({length:18},()=>({pressed:false})),axes:[0,0,0,0]};
  Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[g]});
  gpState.nextProbe=0;pollGamepad(performance.now());
  for(const pressed of [true,false]){g.buttons[i].pressed=pressed;pollGamepad(performance.now())}
  delete navigator.getGamepads;gpState.nextProbe=0;pollGamepad(performance.now())
 },i);

 // A first conversation started in the directory must resume that directory.
 await page.evaluate(()=>{empty();render();hud()});
 await click(page.locator('[data-dock=services]'));
 await click(page.locator('[data-service=priest]'));
 await line('S1',0,'prologue');
 if(touch)await hit('dlgNext');else await page.keyboard.press('Space');
 await line('S1',1);
 if(touch)await hit('dlgNext');else await page.keyboard.press('Enter');
 await line('S1',2);
 await hit('dlgNext');await modalIs('u2Services');
 assert.deepEqual(await page.evaluate(()=>[document.activeElement.dataset.service,story.stage,replay().story.stage]),['priest','S2','S2']);
 await click(page.locator('#u2Services [data-close]'));await modalIs('');
 await visitNPC('priest');await modalIs('priest');
 await esc();await modalIs('');

 // Starting at the gate resumes that gate after skipping. The pad must
 // confirm the next line by default, without skipping the whole prologue.
 await page.evaluate(()=>empty());await visitNPC('gate');await line('S1',0);
 if(!touch){await pad(0);await line('S1',1);await pad(1)}else await hit('dlgSkip');
 await modalIs('gate');
 assert.deepEqual(await page.evaluate(()=>[story.stage,dialogueState]),['S2',null]);
 await esc();await modalIs('');

 // The first death queues S3B then S4. Use the actual report action to
 // drain the queue and return to recovery, leaving the item untouched.
 await page.evaluate(()=>{
  empty();const sword=loot('sword',2);
  check(insert(sword)&&equip(sword)&&insert(loot('coin',0,120000)),'gear setup');
  exMapPrepare({size:'small',form:'river',seed:340651});startExpedition();
  check(!home&&trip.ex.riskVersion,'departure');
  lastHit='狼王';p.hp=0;endRun(false)
 });
 const death=page.locator('#b35Death');
 if(await death.count())await death.dispatchEvent('pointerdown');
 await hit('m5-open');await line('S3B',0);
 await hit('dlgNext');await line('S3B',1,'recovery');
 assert.match(await box.innerText(),/营地卖价/);
 await hit('dlgNext');await line('S3B',2);
 await hit('dlgNext');await line('S4',0);
 await hit('dlgSkip');await modalIs('recovery');
 assert.deepEqual(await page.evaluate(()=>[pendingStoryQueue,story.stage,story.deathStorySeen,exProfile.priest.length,exPriestView.source]),[[],'S5',true,1,'summary']);
 await hit('back');await modalIs('summary');
 await hit('m5-open');await modalIs('recovery');
 await hit('back');await modalIs('summary');
 await hit('back');await modalIs('');

 // Lost gear stays in custody when opening and leaving the priest service.
 await visitNPC('priest');await modalIs('priest');
 await hit('m5-open');await modalIs('recovery');
 await hit('back');await modalIs('priest');
 assert.deepEqual(await page.evaluate(()=>[exPriestView,exProfile.priest.length,story.stage]),[null,1,'S5']);
 const choose=code=>hit('un-resident-'+code);
 await choose('merchant');assert.ok(await button('pRebuild-merchant').isEnabled());
 assert.equal(await button('camp').isEnabled(),false);
 await hit('un-back');await modalIs('');

 // One resident, one construction site and a locked prerequisite. Browsing
 // and reviewing the story must not change equipment, balances or progress.
 await page.evaluate(()=>{
  empty();story.stage='S6';story.rebuilt.merchant=true;
  story.contributed.smith={mats:2,dust:1,gold:0};
  p.gear.fill(null);check(saveGame({forceDisk:true}),'seed '+saveError);
  updateRadar();render();hud()
 });
 const state=()=>page.evaluate(()=>JSON.stringify({story,camp,gear:p.gear,bag:p.bag,vault,safe,gold:p.gold}));
 const before=await state();
 await visitNPC('priest');
 const residents=await page.evaluate(()=>DB.all('npc_base').filter(r=>r.needsRebuild).map(r=>[r.code,r.name,r.panelId]));
 assert.equal(await box.locator('[data-do^="un-resident-"]').count(),residents.length);
 for(const [code,status] of [['merchant','已入驻'],['vault','可修复'],['smith','施工中'],['master','尚未解锁']])
  assert.ok((await button('un-resident-'+code).innerText()).includes(status),code+' '+status);
 await choose('master');await modalIs('priest');
 assert.ok((await box.innerText()).includes(await page.evaluate(()=>npcUnlockState('master').hint)));
 assert.equal(await box.locator('[data-do^=pRebuild]:enabled,[data-do^=pOpen]:enabled').count(),0);
 await checkLayout('locked');
 await choose('smith');await checkLayout('priest');
 await hit('pRebuild-smith');await modalIs('rebuild');
 assert.equal(await page.evaluate(()=>rebuildTarget),'smith');
 await hit('un-back');await modalIs('priest');
 assert.equal(await button('pRebuild-smith').count(),1);
 await hit('m5-loan');await modalIs('recovery');
 assert.equal(await page.evaluate(()=>exPriestView.tab),'loan');
 assert.ok(await button('m5-take').isEnabled());
 await hit('back');await modalIs('priest');
 await hit('replay-S1');await line('S1',0);
 if(touch)await hit('dlgSkip');else await esc();
 await modalIs('priest');
 await hit('replay-S3B');await line('S3B',0);
 for(let i=0;i<3;i++)await hit('dlgNext');
 await modalIs('priest');
 assert.equal(await state(),before);
 await choose('merchant');await checkLayout('resident');
 await hit('pOpen-merchant');await modalIs('merchant');await esc();await modalIs('');

 await page.evaluate(()=>{story.stage='S7';story.rebuilt.vault=true});
 await click(page.locator('[data-dock=services]'));
 await click(page.locator('[data-service=priest]'));
 await hit('camp');await modalIs('camp');
 await hit('un-facility-forge');
 await hit('abyssMenu');await modalIs('abyssMenu');
 await hit('back');await modalIs('camp');
 assert.equal(await button('un-facility-forge').getAttribute('aria-pressed'),'true');
 await hit('un-back');await modalIs('priest');
 await choose('merchant');await hit('pOpen-merchant');await modalIs('merchant');
 await esc();await modalIs('u2Services');
 assert.equal(await page.evaluate(()=>document.activeElement.dataset.service),'priest');
 await click(page.locator('#u2Services [data-close]'));
 if(!touch){
  await visitNPC('priest');await pad(13);
  assert.match(await page.evaluate(()=>gpState.focusEl?.dataset.do),/^un-resident-/);
  await pad(0);await modalIs('priest');await pad(1);await modalIs('')
 }
 // Scroll through the entire directory. Each selected row must reveal the
 // correct service even if it started below the fold on a short display.
 await page.evaluate(()=>{story.stage='S8';for(const k of REBUILD_KEYS)story.rebuilt[k]=true});
 await visitNPC('priest');
 for(const [code,name,panel] of residents){
  await choose(code);
  assert.equal(await button('un-resident-'+code).getAttribute('aria-pressed'),'true');
  assert.equal(await box.locator('article h3').innerText(),name);
  assert.ok(await button('pOpen-'+panel).isEnabled());
  await checkLayout()
 }
 await hit('tree');await modalIs('tree');await esc();await modalIs('');

 // Cover every speaking stage, including the longest lines on small screens.
 // Use a counting continuation to detect a duplicate or prematurely fired callback.
 const stages=await page.evaluate(()=>{
  story.stage='S8';story.campTier2Seen=false;
  return DB.all('story_stage').map(s=>[s.code,DB.all('story_dialogue').filter(l=>l.stageId===s.id).length]).filter(([,n])=>n)
 });
 for(const [code,n] of stages){
  await page.evaluate(k=>{window.resumes=0;startDialogue(k,()=>window.resumes++)},code);
  for(let i=0;i<n;i++){
   await line(code,i);
   assert.equal(await page.evaluate(()=>window.resumes),0);
   await hit('dlgNext')
  }
  await modalIs('');
  assert.deepEqual(await page.evaluate(()=>{
   advanceDialogue(true);
   return [window.resumes,story.stage,dialogueState]
  }),[1,'S8',null],code)
 }
 assert.equal(await page.evaluate(()=>replay().story.campTier2Seen),true);
 assert.deepEqual(unexpected,[]);
 console.log(device+' U2-N '+stages.length+' stages, '+stages.reduce((sum,[,n])=>sum+n,0)+' lines, '+residents.length+' residents, returns, local-only and layout OK')
},{touch:device!=='desktop'});
