// C-3. Generate v26 with the old program, reload under v27, then test the
// current program via a separate, offline Chromium profile. No user save is read.
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {resolve,sep} from 'node:path';
import {strict as assert} from 'node:assert';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const browser=await chromium.launch({channel:process.env.SDC_BROWSER||'chrome',headless:true});
const origin='https://sdc-c3.invalid',root=resolve('docs');
const latest=['moonBow','eclipseStaff','tollHammer','moonScythe','arcaneChakram'];
try{
 for(const touch of [false,true]){
  const page=await browser.newPage(touch?{viewport:{width:844,height:390},isMobile:true,hasTouch:true}:{viewport:{width:1280,height:720}});
  page.setDefaultTimeout(6000);
  let old=!touch;
  const errors=[];
  page.on('pageerror',e=>errors.push(e.stack));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await page.route('**/*',r=>{
   const url=new URL(r.request().url()),file=url.pathname.slice(1),path=resolve(root,file);
   if(url.origin!==origin||!path.startsWith(root+sep))return r.abort();
   if(file==='favicon.ico')return r.fulfill({status:204});
   if(old&&['index.html','data/bundle.js','cloud.js'].includes(file)){
    return r.fulfill({contentType:file==='index.html'?'text/html; charset=utf-8':'application/javascript; charset=utf-8',
     body:execFileSync('git',['show','ed49da7:docs/'+file],{maxBuffer:8e6})})
   }
   return r.fulfill({path})
  });
  await page.goto(origin+'/index.html');
  if(old){
   const legacy=await page.evaluate(()=>{
    init();modal=null;pendingStoryQueue=[];dialogueState=null;
    if(SAVE_VERSION!==26)throw Error('wrong baseline');
    for(const id of Object.keys(skillDefs))career.skills.owned[id]=3;
    for(let i=0;i<3;i++){
     for(const slot of skills)equipSkill(skillBySlot[slot][i]);
     career.weaponXp.sword=120;switchWeaponBranch('sword',i===1?'B':'A');saveLoadout(i)
    }
    for(const key of REBUILD_KEYS)story.rebuilt[key]=true;
    discoveredRelics=Object.keys(relicInfo).slice(0,8);
    Object.assign(bestiary,{thornTree:2,alpha:1,bellKeeper:1});
    Object.assign(chronicle,{bossKills:4,abyssBest:3});
    worldTier=worldTierChoice=unlockedWorldTier=1;
    for(const c of contracts)c.progress=c.target;
    contracts[0].claimed=true;runStats().dodges=15;
    saveGame();const saved=JSON.parse(localStorage.getItem(SAVE_KEY));
    decodeProgress(JSON.stringify(saved));
    readyToSave=false;return saved
   });
   assert.equal(legacy.version,26);assert.equal(legacy.career.unlockedWeapons.length,5);
   assert.equal(legacy.contracts.length,3);assert.equal(legacy.chronicle.perfectDodges,undefined);
   old=false;await page.reload();
   const disk=await page.evaluate(()=>JSON.parse(localStorage.getItem(SAVE_KEY)));
   assert.equal(disk.version,27);assert.equal(disk.career.unlockedWeapons.length,14);
   await page.reload();
   const stable=await page.evaluate(()=>JSON.parse(localStorage.getItem(SAVE_KEY)));
   assert.deepEqual(stable.hero.bag,disk.hero.bag);
   assert.deepEqual(stable.vault,disk.vault);
   const result=await page.evaluate(()=>{
    if(saveError||!readyToSave)throw Error(saveError||'v26 load failed');
    const state=()=>decodeProgress(JSON.stringify(snapshot()));
    const received=()=>{
     const items=[...p.bag,...vault.items];
     return advancedWeapons.map(k=>[items.filter(o=>o.key===k&&o.tier===1&&o.grade===1).length,
      workItems().blueprints.filter(o=>o.key==='bp_'+k).length,weaponAvailable(k),canUseWeaponB(k)])
    };
    const first=received(),s=state();init();restoreProgress(s);
    return {first,again:received(),quiet:el('weaponUnlock').hidden,version:SAVE_VERSION,
     skills:career.skills,loadouts,keys:career.unlockedWeapons.length,stats:[chronicle.perfectDodges,chronicle.contractsDone]}
   });
   assert.equal(result.version,27);assert.equal(result.keys,14);assert.ok(result.quiet);
   assert.deepEqual(result.stats,[15,3]);
   assert.deepEqual(result.first,Array.from({length:9},()=>[1,1,true,true]));
   assert.deepEqual(result.first,result.again);
   assert.deepEqual(result.skills,{...legacy.career.skills,owned:{...legacy.career.skills.owned,backstepTrap:1},glyphs:{}});
   assert.deepEqual(result.loadouts,legacy.loadouts.map(lo=>({...lo,glyphs:{}})));
   console.log('v26 → v27, 3 presets, 9 retroactive unlocks, 18 unique gifts, silent reload');
   console.log(await page.evaluate(legacy=>{
    const check=(v,msg)=>{if(!v)throw Error(msg)};
    const fresh=()=>{init();pendingStoryQueue=[];dialogueState=null;modal=null};
    const state=()=>decodeProgress(JSON.stringify(snapshot()));
    fresh();
    check(!advancedWeapons.some(k=>unlockedGearKeys().includes(k)||unlockedPlans().includes('bp_'+k)),'leaked weapon or blueprint');
    check(new Set(unlockedGearKeys().filter(k=>catalog[k][5]===0).map(family)).size===5,'starter families');
    for(const k of advancedWeapons)giveCampItem(loot('bp_'+k));
    check(!workItems().blueprints.some(o=>advancedWeapons.includes(o.key.slice(3))),'locked plan appeared');
    const test=structuredClone(legacy);
    test.trip.stats.dodges=14;test.contracts[2].progress=0;
    test.bestiary={huntsman:7,colossus:1};test.discoveredRelics.length=7;
    restoreProgress(decodeProgress(JSON.stringify(test)));
    check(!weaponAvailable('moonBow')&&!weaponAvailable('tollHammer')&&!weaponAvailable('moonScythe')&&!weaponAvailable('katana')&&!weaponAvailable('dualRevolvers')&&!weaponAvailable('arcaneChakram'),'near threshold imported early');
    fresh();
    for(let i=0;i<BW*BH+VW*vaultRows();i++)if(!giveCampItem(loot('ring',0)))break;
    Object.assign(legacy,{hero:{...legacy.hero,bag:p.bag},vault,serial,stock,curios});
    restoreProgress(decodeProgress(JSON.stringify(legacy)));
    check(career.weaponGifts.length===18,'both containers full');
    const blocked=state();fresh();restoreProgress(blocked);
    p.bag=[];vault.items=[];panel('vault');deliverWeaponGifts();
    check(!career.weaponGifts.length&&[...p.bag,...vault.items].length===18&&workItems().blueprints.length===9,'queued gifts');
    fresh();story.rebuilt.antiquary=true;
    discoveredRelics=Object.keys(relicInfo).slice(0,7);
    const key=Object.keys(relicInfo)[7],relic=loot(key);
    giveCampItem(relic);modal='gallery';galleryPickKey=key;
    donateRelic(relic.id);
    check(weaponAvailable('arcaneChakram')&&!el('weaponUnlock').hidden&&el('weaponUnlock').textContent.includes('魔法旋刃'),'museum trigger');
    fresh();story.contributed.astrologer={mats:10,dust:5,gold:199};p.gold=50;
    contributeRebuild('astrologer','gold');
    check(weaponAvailable('eclipseStaff')&&workItems().blueprints.some(r=>r.key==='bp_eclipseStaff'),'station trigger');
    fresh();startExpedition();phase='play';modal=null;
    for(const [w,ids] of [['moonBow',['matron','thornTree']],['moonScythe',['lanternQueen','alpha']],['tollHammer',['lord','bellKeeper']]]){
     for(const id of ids)defeat(spawn(id,p.x+12,p.y));
     check(weaponAvailable(w)&&vault.items.filter(o=>o.key===w).length===1,'boss & vault '+w)
    }
    check(!checkWeaponUnlocks().length,'double award');
    fresh();
    const bad=snapshot();bad.career.weaponWish='moonBow';
    let rejected=false;try{decodeProgress(JSON.stringify(bad))}catch{rejected=true}
    check(rejected,'locked wish');
    return 'Prerequisites, duplicate boss kills, storage recovery, donation, station, pools and wish validation OK'
   },legacy))
  }
  const click=s=>touch?page.locator(s).tap():page.locator(s).click();
  await page.evaluate(()=>{
   init();pendingStoryQueue=[];dialogueState=null;modal=null;
   story.rebuilt.master=true;story.rebuilt.astrologer=true;checkWeaponUnlocks(true);
   masterTab='weapons';panel('master')
  });
  await click('[data-do="weaponFamily-eclipseStaff"]');
  await click('[data-do="weaponWish"]');
  const wish=await page.evaluate(()=>{
   if(career.weaponWish!=='eclipseStaff')throw Error('wish selector');
   const s=decodeProgress(JSON.stringify(snapshot()));
   init();restoreProgress(s);
   const rand=Math.random;let count=0;
   try{
    for(let i=0;i<3500;i++){
     Math.random=()=>(i+.5)/3500;
     if(pickEquipment(['sword','eclipseStaff'])==='eclipseStaff')count++
    }
    const pool=unlockedGearKeys().filter(k=>catalog[k][5]===0);
    const ix=pool.indexOf('eclipseStaff'),mid=(ix+1.25)/(pool.length+1.5);
    Math.random=()=>mid;
    p.gold=2000;
    const n=[...p.bag,...vault.items].filter(o=>o.key==='eclipseStaff').length;
    buyRavenOffer(DB.byCode('raven_offer','box_weapon').id);
    return [count,pickEquipment(pool),[...p.bag,...vault.items].filter(o=>o.key==='eclipseStaff').length-n]
   }finally{Math.random=rand}
  });
  assert.deepEqual(wish,[2500,'eclipseStaff',1]);
  await page.evaluate(()=>{
   init();pendingStoryQueue=[];dialogueState=null;modal=null;
   toggleGMMode();pendingStoryQueue=[];dialogueState=null;modal=null;panel('gm')
  });
  const gm=k=>click('[data-gm="'+k+'"]');
  await gm('tab:weapon');
  assert.equal(await page.locator('.gmWItem').count(),14);
  for(const k of latest){
   await gm('weapon:select:'+k);await gm('weapon:equip');
   for(const b of ['A','B']){
    await gm('cmd:branch '+k+' '+b);
    const result=await page.evaluate(()=>{
     const w=currentWeapon();
     gmCombatAction('clear');gmCombatSample(true);render();hud();
     const rail=el('weaponRes');
     const screen=[...document.querySelectorAll('.gmWList,.gmWItem,.gmBranch')].every(e=>e.scrollWidth<=e.clientWidth+3);
     const valid=decodeProgress(JSON.stringify(snapshot())).career.unlockedWeapons.includes(w);
     const moves=weaponTracks[w].length===4&&[0,1,2,3].every(i=>{
      const a={weapon:w,k:i===3?'heavy':'light',motion:comboNames[i],combo:i,a:.4,face:1};
      return [.2,.3,.5,.8].every(t=>{
       const pose=poseAt(a,t);return [pose.hx,pose.hy,pose.angle,...pose.free].every(Number.isFinite)
      })
     });
     return [w,weaponBranch(),screen,valid,moves,rail.hidden===!weaponSpec(w).resType,
      dummy.dmg===gmCombat.total&&dummy.dmg>0,gmCombat.hits.some(t=>!!t.effect),playerMinions.length,playerProjectiles.length]
    });
    assert.deepEqual(result,[k,b,true,true,true,true,true,true,0,0],JSON.stringify(result))
   }
  }
  await page.evaluate(()=>{panel('arsenal');demo.tab='rehearse';demoPanel()});
  assert.equal(await page.locator('[data-fit="weapon"]').count(),14);
  for(const k of latest){
   await click('[data-choice="'+k+'"]');await click('[data-choice="heavy"]');
   assert.ok(await page.evaluate(()=>{
    const m=weaponMove(demo.weapon,3);
    showDemo(demo.start+(m.contact+.4)*1000);
    const nav=document.querySelector('.armory nav');
    return nav.scrollWidth<=nav.clientWidth+2&&el('beat').textContent==='命中'
   }),k+' rehearsal');
  }
  assert.deepEqual(errors,[]);
  console.log(touch?'844x390 touch':'1280x720 mouse','10 branches, GM, HUD, 20 tracks, rehearsal, wish ratio 2500:1000, raven OK');
  await page.close()
 }
}finally{await browser.close()}
