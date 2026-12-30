// U2-O · Achievements, claims, titles and return paths using a disposable save.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {economyTest} from './economy-fixture.mjs';

const out=process.argv.find(a=>a.startsWith('--capture='))?.slice(10);
if(out)await mkdir(out,{recursive:true});
for(const device of ['desktop','touch','small']){
 const touch=device!=='desktop';
 await economyTest(async(page,origin)=>{
  if(device==='small')await page.setViewportSize({width:667,height:320});
  page.setDefaultTimeout(6000);
  const external=[];
  page.on('request',r=>{
   const u=new URL(r.url());
   if(!['data:','blob:'].includes(u.protocol)&&(u.origin!==origin||r.method()!=='GET'||/supabase|config\.json/i.test(u.pathname)))external.push(u.pathname)
  });
  await page.reload();
  const box=page.locator('#panel'),button=id=>box.locator('[data-do="'+id+'"]');
  const hit=b=>touch?b.tap():b.click(),press=id=>hit(button(id));
  const filter=id=>press('uo-filter-'+id),row=id=>'uo-medal-'+id;
  const marked=async id=>assert.equal(await button(id).getAttribute('aria-pressed'),'true',id);
  const view=async k=>assert.equal(await page.evaluate(()=>modal),k);
  const funds=()=>page.evaluate(()=>[campGold(),achievements.claimed,achievements.title,achBonus()]);
  const shot=async name=>{
   const bad=await box.evaluate(root=>{
    const r=root.getBoundingClientRect(),fail=[];
    if(!root.matches('.uo.uo-achievements')||!LOCAL_ONLY_SAVES||window.sdcCloud)fail.push('entry or channel');
    if(r.left< -1||r.top< -1||r.right>innerWidth+1||r.bottom>innerHeight+1)fail.push('panel');
    if(/undefined|NaN|\[object Object\]/.test(root.innerText))fail.push('text');
    for(const n of [root,...root.querySelectorAll('header,section,article,footer,nav,button,aside,main,.uo-work,.uo-items')]){
     if(!n.clientWidth)continue;
     const id=n.dataset.do||n.className||n.tagName;
     if(n.scrollWidth>n.clientWidth+2)fail.push([id,'width',n.scrollWidth,n.clientWidth]);
     if(n.scrollHeight>n.clientHeight+2&&!['auto','scroll'].includes(getComputedStyle(n).overflowY))fail.push([id,'height']);
     if(!n.matches('button:enabled'))continue;
     const b=n.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2;
     let clipped=false;
     for(let a=n.parentElement;a!==root;a=a.parentElement){
      if(!['auto','scroll'].includes(getComputedStyle(a).overflowY))continue;
      const z=a.getBoundingClientRect();
      if(y<z.top||y>z.bottom){clipped=true;break}
     }
     if(!clipped&&!n.contains(document.elementFromPoint(x,y)))fail.push([id,'covered'])
    }
    return fail
   });
   if(name&&out)await page.screenshot({path:join(out,device+'-medals-'+name+'.png'),animations:'disabled'});
   assert.deepEqual(bad,[],device+' '+name+' '+JSON.stringify(bad))
  };
  const open=async()=>{
   await hit(page.locator('[data-dock=services]'));await hit(page.locator('[data-service=achievements]'));await view('achievements')
  };
  // Fresh save. Read every condition and verify the two different money scales.
  const defs=await page.evaluate(()=>{
   empty();story.stage='S8';worldBubbles=[];for(const k of REBUILD_KEYS)story.rebuilt[k]=true;
   updateRadar();hud();render();return achievementDefs.map(a=>[a.id,a.name,a.title])
  });
  await open();await marked('uo-filter-active');
  assert.equal(await box.locator('[data-do^=uo-medal-]').count(),defs.length);
  for(const [id,name] of defs){
   await press(row(id));await marked(row(id));
   assert.equal(await box.locator('article h3').innerText(),name);
   assert.equal(await box.locator('[data-do^=achClaim-]').count(),0);
   if(id==='richRun')assert.match(await box.locator('article').innerText(),/1,000,000/);
   await shot(id==='richRun'?'progress':'')
  }
  await filter('titles');assert.equal(await box.locator('[data-do^=achTitle-]').count(),0);
  await press('back');await view('u2Services');
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.service),'achievements');
  await hit(page.locator('#u2Services [data-close]'));

  // Three real unlocks add one permanent bonus. Previewing or equipping titles
  // cannot grant the coins, and claiming a medal cannot change the worn title.
  await page.evaluate(()=>{
   chronicle.bossKills=1;achievements.parries=20;achievements.maxCrit=315;
   checkAchievements();check(saveGame({forceDisk:true}),'initial save')
  });
  await open();await marked('uo-filter-ready');await marked(row('firstBoss'));await shot('ready');
  const bonus={hp:5,magic:.01};
  assert.deepEqual(await funds(),[0,[],'',bonus]);
  await filter('titles');await press('uo-title-parry20');await shot('titles');
  assert.deepEqual(await funds(),[0,[],'',bonus]);
  await press('achTitle-parry20');await shot('wear');
  assert.deepEqual(await funds(),[0,[],'招架宗师',bonus]);
  await filter('ready');await press(row('crit300'));await press('achClaim-crit300');
  await marked(row('parry20'));
  assert.deepEqual(await funds(),[80000,['crit300'],'招架宗师',bonus]);
  await page.evaluate(()=>claimAchievement('crit300'));
  assert.deepEqual(await funds(),[80000,['crit300'],'招架宗师',bonus]);
  await press('achClaim-parry20');await press('achClaim-firstBoss');await shot('empty');
  assert.equal(await box.locator('[data-do^=achClaim-]').count(),0);
  await filter('claimed');await shot('claimed');
  const expected=[210000,['crit300','parry20','firstBoss'],'招架宗师',bonus];
  assert.deepEqual(await funds(),expected);
  await page.reload();await page.waitForSelector('#campDock:visible');
  assert.deepEqual(await funds(),expected);
  await open();await filter('titles');await marked('uo-title-parry20');
  await press('achTitle-parry20');assert.deepEqual(await funds(),[210000,expected[1],'',bonus]);
  await press('back');await view('u2Services');await hit(page.locator('#u2Services [data-close]'));

  // Field visits through the actual pause cover still allow inspection.
  await page.evaluate(()=>{
   empty();chronicle.bossKills=1;checkAchievements();
   exMapPrepare({size:'small',form:'river',seed:340651});startExpedition();
   check(!home&&exActive(),'actual departure')
  });
  await hit(page.locator('#pause'));await press('pview-codex');
  await press('codexSelect-achievements');await press('achievements');
  await marked('uo-filter-ready');await shot('field');
  assert.ok(await button('achClaim-firstBoss').isDisabled());
  const before=await funds();await page.evaluate(()=>claimAchievement('firstBoss'));assert.deepEqual(await funds(),before);
  await press('back');await view('pause');assert.equal(await page.evaluate(()=>pauseView),'codex');
  await page.keyboard.press('Escape');await page.keyboard.press('Escape');await view('');

  // Failed receipt leaves the reward available. A later retry pays exactly once.
  await page.evaluate(()=>{
   empty();chronicle.bossKills=1;checkAchievements();
   for(const [bag,w,h] of [[p.bag,BW,BH],[vault.items,VW,vaultRows()]])
    while(locate(bag,{w:1,h:1,turned:false},w,h))check(insert(loot('uGreedRing',4,1,2),bag,w,h),'fill');
   panel('achievements')
  });
  const full=await funds();await press('achClaim-firstBoss');
  assert.deepEqual(await funds(),full);assert.match(await box.locator('.uo-notice').innerText(),/空间/);await shot('full');
  await page.evaluate(()=>vault.items.pop());await press('achClaim-firstBoss');
  assert.deepEqual(await funds(),[40000,['firstBoss'],'',{hp:0,magic:0}]);
  assert.deepEqual(external,[]);
  console.log(device,defs.length+' medals, progress, equipment, claims, local reload, field and full storage OK')
 },{touch})
}
