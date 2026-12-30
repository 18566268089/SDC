// Phase II integration coverage. Run with playwright-core on NODE_PATH and a local Chrome.
import {createRequire} from 'node:module';
import {resolve,sep} from 'node:path';
import {strict as assert} from 'node:assert';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const browser=await chromium.launch({channel:process.env.SDC_BROWSER||'chrome',headless:true});
const root=resolve('docs'),origin='https://sdc-c2.invalid';
try{
 for(const touch of [false,true]){
  const page=await browser.newPage(touch?{viewport:{width:844,height:390},isMobile:true,hasTouch:true}:{viewport:{width:1280,height:720}});
  page.setDefaultTimeout(6000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.stack));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await page.route('**/*',r=>{
   const url=new URL(r.request().url()),path=resolve(root,url.pathname.slice(1));
   if(url.origin!==origin||!path.startsWith(root+sep))return r.abort();
   if(url.pathname==='/favicon.ico')return r.fulfill({status:204});
   return r.fulfill({path})
  });
  await page.goto(origin+'/index.html');
  if(!touch)console.log(await page.evaluate(()=>{
   const check=(v,s)=>{if(!v)throw Error(s)};
   const fresh=()=>{init();pendingStoryQueue=[];modal=null;dialogueState=null};
   const read=()=>decodeProgress(JSON.stringify(snapshot()));
   fresh();Object.assign(chronicle,{bossKills:1,perfectDodges:15,contractsDone:3,abyssBest:3});
   check(!checkWeaponUnlocks().length,'missing stations');
   Object.assign(story.rebuilt,{enchanter:true,master:true,board:true,alchemy:true});
   Object.assign(chronicle,{bossKills:0,perfectDodges:14,contractsDone:2,abyssBest:2});
   check(!checkWeaponUnlocks().length,'conditions below threshold');
   worldTier=worldTierChoice=unlockedWorldTier=1;
   check(checkWeaponUnlocks().length===1&&weaponAvailable('abyssGrimoire'),'tier II alternative');
   chronicle.bossKills=1;checkWeaponUnlocks();
   startExpedition();modal=null;
   recordPerfectDodge();check(weaponAvailable('katana'),'fifteenth perfect dodge');
   contracts=[{...contracts[0],kind:'elite',zone:-1,progress:0,target:1,claimed:false}];
   advanceContract('elite');advanceContract('elite');
   check(chronicle.contractsDone===3&&weaponAvailable('dualRevolvers'),'contract completion counted once');
   const state=read();check(state.career.unlockedWeapons.length===9,'only phase II');
   const bag=[...state.hero.bag,...state.vault.items];
   for(const k of secondWeapons){
    check(bag.filter(g=>g.key===k&&g.grade===1&&g.tier===state.worldTier).length===1,'gift '+k);
    check(workItems().blueprints.some(g=>g.key==='bp_'+k),'unlocked plan '+k);
    check(unlockedGearKeys().includes(k)&&unlockedPlans().includes('bp_'+k),'available pools '+k);
    check(!switchWeaponBranch(k,'B'),'locked in field')
   }
   check(!checkWeaponUnlocks().length,'duplicate reward');
   toCamp();modal=null;
   for(const k of secondWeapons)check(switchWeaponBranch(k,'B'),'immediate branch B '+k);
   saveLoadout(1);switchWeaponBranch('katana','A');
   check(applyLoadout(1)&&weaponBranch('katana')==='B','preset');
   const before=read();init();restoreProgress(before);
   check(read().career.unlockedWeapons.length===9&&!checkWeaponUnlocks().length,'resume');
   fresh();
   const legacy=snapshot();
   delete legacy.playerProjectiles;delete legacy.playerMinions;
   delete legacy.chronicle.perfectDodges;delete legacy.chronicle.contractsDone;
   legacy.story.rebuilt.alchemy=true;legacy.chronicle.abyssBest=3;
   restoreProgress(decodeProgress(JSON.stringify(legacy)));
   check(weaponAvailable('abyssGrimoire')&&!weaponAvailable('katana'),'legacy phase I');
   fresh();
   for(let i=0;i<BW*BH+VW*vaultRows();i++)if(!giveCampItem(loot('ring',0)))break;
   story.rebuilt.enchanter=true;chronicle.bossKills=1;checkWeaponUnlocks();
   check(career.weaponGifts.length===2,'full bag + warehouse');
   const full=read();init();restoreProgress(full);
   p.bag.splice(0,p.bag.length);deliverWeaponGifts();deliverWeaponGifts();
   check(!career.weaponGifts.length&&p.bag.filter(x=>x.key==='arcaneBlade').length===1,'queued gift recovery');
   return '4 unlocks, rewards, full storage, legacy v27, presets and run lock OK'
  }));
  await page.evaluate(()=>{
   init();pendingStoryQueue=[];dialogueState=null;modal=null;
   toggleGMMode();pendingStoryQueue=[];dialogueState=null;modal=null;panel('gm')
  });
  const click=s=>touch?page.locator(s).tap():page.locator(s).click();
  const gm=k=>click('[data-gm="'+k+'"]');
  await gm('tab:weapon');
  assert.equal(await page.locator('.gmWItem').count(),14);
  for(const k of ['arcaneBlade','abyssGrimoire','katana','dualRevolvers']){
   await gm('weapon:select:'+k);
   await gm('weapon:equip');
   for(const b of ['A','B']){
    await gm('cmd:branch '+k+' '+b);
    const result=await page.evaluate(()=>{
     gmCombatAction('clear');gmCombatSample(true);render();hud();
     const validLayout=[...document.querySelectorAll('.gmWList,.gmWItem,.gmBranch')].every(e=>e.scrollWidth<=e.clientWidth+3);
     const snapshotOK=decodeProgress(JSON.stringify(snapshot())).career.unlockedWeapons.includes(currentWeapon());
     const sample=[dummy.dmg===gmCombat.total&&dummy.dmg>0,gmCombat.hits.some(t=>!!t.effect),playerMinions.length,playerProjectiles.length];
     // Camp intentionally hides the combat meter. Check the same loadout in training.
     startGMTraining(false);
     const rail=el('weaponRes'),bar=rail.getBoundingClientRect(),portrait=el('talentPortrait').getBoundingClientRect();
     const validBar=bar.height===6&&bar.width>=60&&bar.left>=portrait.right-1&&bar.top>=el('energy').getBoundingClientRect().bottom-.5;
     const title=rail.title;
     exitGMTraining();
     return [currentWeapon(),weaponBranch(),validBar,validLayout,snapshotOK,...sample,title]
    });
    assert.deepEqual(result.slice(0,9),[k,b,true,true,true,true,true,0,0],JSON.stringify(result))
   }
  }
  const extra=await page.evaluate(()=>{
   const values=[];
   for(const k of ['eclipseStaff','arcaneChakram','sword']){
    p.gear[0]=loot(k);hud();
    values.push(el('weaponRes').hidden?'hidden':el('weaponRes').title)
   }
   return values
  });
  assert.deepEqual(extra,['元素印','旋刃 4 / 4','剑势 0 / 2 · 坠剑']);
  assert.deepEqual(errors,[]);
  console.log(touch?'844x390 touch':'1280x720 mouse','14 GM families, 8 branches, 7 HUD types, isolated dummy and save checks OK');
  await page.close()
 }
}finally{await browser.close()}
