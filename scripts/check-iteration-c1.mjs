// Run from SDC-pages with playwright-core on NODE_PATH. Chrome or SDC_BROWSER=msedge.
// The v26 baseline is served from git to an isolated test profile, never a live save.
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {resolve,sep} from 'node:path';
import {strict as assert} from 'node:assert';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const growth=JSON.parse(readFileSync('docs/data/growth.json','utf8'));
const slots={
 dash:['dash','shadowStep','shieldCharge','backstepTrap'],
 wheel:['wheel','bloodCleave','thunderChain','plagueNova'],
 star:['star','astralBarrage','bloodDomain','mirrorEcho']
};
assert.equal(growth.skill_base.length,12);assert.equal(growth.skill_glyph.length,24);
assert.equal(new Set(growth.skill_glyph.map(g=>g.code)).size,24);
for(const [i,sk] of growth.skill_base.entries()){
 assert.equal(sk.id,10101+Math.floor(i/4)*100+i%4);
 assert.equal(sk.code,slots[sk.slot][i%4]);assert.ok([2,3,4].includes(sk.dmgType));
 assert.equal(typeof sk.goldUnlock,'number');assert.equal(typeof sk.tomeKey,'string');
 for(const branch of [1,2]){
  const g=growth.skill_glyph[2*i+branch-1];
  assert.deepEqual([g.id,g.skillId,g.skillCode,g.branch],[10500+2*i+branch,sk.id,sk.code,branch]);
  assert.ok(g.name&&g.desc&&g.tag)
 }
}
const browser=await chromium.launch({channel:process.env.SDC_BROWSER||'chrome',headless:true});
const origin='https://c1.local.invalid',root=resolve('docs'),baseline='ed49da7';
try{
 for(const touch of [false,true]){
  const page=await browser.newPage(touch?{viewport:{width:844,height:390},isMobile:true,hasTouch:true}:{viewport:{width:1280,height:720}});
  let previous=!touch;
  const errors=[];
  page.setDefaultTimeout(5000);
  page.on('pageerror',e=>{errors.push(e.stack);console.error(e.message)});
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await page.route('**/*',r=>{
   const url=new URL(r.request().url()),file=url.pathname.slice(1),path=resolve(root,file);
   if(url.origin!==origin||!path.startsWith(root+sep))return r.abort();
   if(file==='favicon.ico')return r.fulfill({status:204});
   if(previous&&['index.html','data/bundle.js','cloud.js'].includes(file)){
    return r.fulfill({contentType:file==='index.html'?'text/html; charset=utf-8':'application/javascript; charset=utf-8',
     body:execFileSync('git',['show',baseline+':docs/'+file],{maxBuffer:8e6})})
   }
   return r.fulfill({path})
  });
  await page.goto(origin+'/index.html');
  if(previous){
   const {old,active}=await page.evaluate(()=>{
    init();pendingStoryQueue=[];dialogueState=null;
    if(SAVE_VERSION!==26)throw Error('Expected v26 baseline');
    for(const id of Object.keys(skillDefs))career.skills.owned[id]=3;
    for(let i=0;i<3;i++){
     for(const sl of skills)equipSkill(skillBySlot[sl][i]);
     career.weaponXp.sword=120;switchWeaponBranch('sword',i===1?'B':'A');saveLoadout(i)
    }
    saveGame();const raw=localStorage.getItem(SAVE_KEY);
    // Capture another genuine v26 save in the middle of a cast, then boot v27 from camp.
    equipSkill('astralBarrage');startExpedition();modal=null;setAttack('star',0);
    const active=JSON.stringify(snapshot());
    readyToSave=false;localStorage.setItem(SAVE_KEY,raw);
    return {old:JSON.parse(raw),active}
   });
   previous=false;await page.reload();
   const now=await page.evaluate(()=>{
    if(!readyToSave||saveError)throw Error(saveError||'old save was rejected');
    saveGame();return JSON.parse(localStorage.getItem(SAVE_KEY))
   });
   assert.equal(now.version,27);
   assert.deepEqual(now.career.skills,{...old.career.skills,glyphs:{}});
   assert.deepEqual(now.loadouts,old.loadouts.map(lo=>({...lo,glyphs:{}})));
   assert.deepEqual(now.hero.bag,old.hero.bag);
   const resumed=await page.evaluate(raw=>{
    init();restoreProgress(decodeProgress(raw));
    const field=fx.find(f=>f.k==='astralField'),id=p.act?.skId;
    modal=null;step(.09);render();
    const copy=decodeProgress(JSON.stringify(snapshot()));
    return [id,field?.left,copy.version,copy.home,copy.effects.some(f=>f.k==='astralField')]
   },active);
   assert.deepEqual(resumed,['astralBarrage',9,27,false,true]);
   console.log('v26 → v27 · equipped skills, 3 presets, branches and inventory retained, mid-cast expedition resumed')
  }
  const prep=await page.evaluate(()=>{
   init();dialogueState=null;pendingStoryQueue=[];story.rebuilt.master=true;
   giveCampItem(loot('coin',0,2200));giveCampItem(loot('dust',0,40));
   giveCampItem(loot('erodeCore',2,8));giveCampItem(loot('nightCore',3,3));
   const money=campGold();alchemyCraft(32009);
   if(campGold()!==money||countCampItem('tomePlague'))throw Error('purchase before rebuild');
   story.rebuilt.alchemy=true;alchemyTab='brew';panel('alchemy');
   return [skillBySlot,highTomes,skillGlyph('dash'),activeSkillGlyph('dash'),money]
  });
  assert.deepEqual(prep.slice(0,4),[slots,['tomePlague','tomeAstral','tomeBlood','tomeMirror'],'A','']);
  const press=selector=>touch?page.locator(selector).tap():page.locator(selector).click();
  const hit=action=>press('[data-do="'+action+'"]');
  await hit('alcCraft-32009');
  assert.deepEqual(await page.evaluate(()=>[countCampItem('tomePlague'),campGold()]),[1,prep[4]-180]);
  await page.evaluate(()=>{
   // Open the glyph tab by level. A boss kill would also grant backstepTrap,
   // changing the paid skill acquisition fixture below.
   career.level=10;experienceGoal=experienceFor(career.level);
   giveCampItem(loot('tomeMirror',3,3));panel('master')
  });
  await hit('mSkills');
  assert.equal(await page.locator('.uk-slot').count(),3);
  const equipped=()=>page.evaluate(()=>({...career.skills.equipped}));
  const originals=await equipped();
  for(const [slot,ids] of Object.entries(slots)){
   await hit('ukSlot-'+slot);
   assert.deepEqual(await page.locator('.uk-choice').evaluateAll(nodes=>nodes.map(n=>n.dataset.do)),ids.map(id=>'skPick-'+id))
  }
  assert.deepEqual(await equipped(),originals);
  const lockedGlyphs=async()=>{
   await hit('ukView-glyphs');
   assert.equal(await page.locator('.uk-glyph').count(),2);
   assert.match(await page.locator('.uk-glyph-action').textContent(),/Ⅱ 阶/);
   for(const branch of ['A','B']){
    await hit('ukGlyph-'+branch);
    assert.equal(await page.locator('[data-do^="skGlyph-"]:enabled').count(),0)
   }
  };
  const activate=async(id,branch)=>{
   const before=await page.evaluate(id=>[activeSkillGlyph(id),campGold(),career.skills.equipped],id);
   await hit('ukView-glyphs');await hit('ukGlyph-'+branch);
   assert.deepEqual(await page.evaluate(id=>[activeSkillGlyph(id),campGold(),career.skills.equipped],id),before);
   await hit('skGlyph-'+branch);
   assert.deepEqual(await page.evaluate(id=>[activeSkillGlyph(id),campGold(),career.skills.equipped],id),[branch,before[1],before[2]])
  };
  await hit('ukSlot-dash');await lockedGlyphs();
  assert.equal(await page.evaluate(()=>switchSkillGlyph('dash','B')),false);
  if(!touch){
   await page.locator('[data-do=skPick-dash]').focus();
   await page.keyboard.press('ArrowDown');
   assert.equal(await page.evaluate(()=>focusedSkill),'shadowStep');
   await page.keyboard.press('ArrowRight');
   assert.equal(await page.evaluate(()=>document.activeElement.dataset.do),'skPick-bloodCleave');
  }
  for(const [slot,id] of [['dash','backstepTrap'],['wheel','plagueNova'],['star','mirrorEcho']]){
   await hit('ukSlot-'+slot);
   await hit('skPick-'+id);const before=await page.evaluate(()=>campGold());
   await hit('skUp-'+id);
   assert.equal(await page.evaluate(()=>campGold()),before-(slot==='dash'?150:0));
   await lockedGlyphs();assert.equal((await equipped())[slot],originals[slot]);
   await hit('skEquip-'+id);await hit('skUp-'+id);
   assert.deepEqual(await page.evaluate(s=>[equippedSkill(s).id,slotSkillRank(s),activeSkillGlyph(equippedSkill(s).id)],slot),[id,2,'A']);
   const coins=await page.evaluate(()=>campGold());
   await activate(id,'B');assert.equal(await page.evaluate(()=>campGold()),coins);
   await hit('skUp-'+id);
   assert.deepEqual(await page.evaluate(k=>[skillRank(k),skillGlyph(k)],id),[3,'B']);
   assert.equal(await page.evaluate(()=>['.uk-slots','.uk-list','.uk-book','.uk-inspect','.uk-rows','#panel'].every(sel=>{
    const e=document.querySelector(sel);return e&&e.clientWidth>0&&e.scrollWidth<=e.clientWidth+1
   })),true)
  }
  assert.deepEqual(await page.evaluate(()=>[countCampItem('tomePlague'),countCampItem('tomeMirror')]),[0,0]);
  await press('.uc-head [data-do="back"]');
  assert.equal(await page.evaluate(()=>modal),'master');
  await hit('mTab-presets');await hit('mSaveBD-0');await hit('mSkills');
  await hit('ukSlot-star');await activate('mirrorEcho','A');
  await press('.uc-head [data-do="back"]');await hit('mLoadBD-0');
  assert.equal(await page.evaluate(()=>skillGlyph('mirrorEcho')),'B');
  const result=await page.evaluate(()=>{
   const check=(ok,name)=>{if(!ok)throw Error(name)};
   const glyphs=()=>JSON.stringify(career.skills.glyphs);
   const keys=['backstepTrap','plagueNova','mirrorEcho'];
   const copy=()=>JSON.parse(JSON.stringify(snapshot()));
   const read=s=>decodeProgress(JSON.stringify(s));
   const configs=[];
   for(let i=0;i<3;i++){
    for(let j=0;j<3;j++)switchSkillGlyph(keys[j],i===j?'B':'A');
    saveLoadout(i);configs.push(glyphs())
   }
   for(let i=0;i<3;i++){
    check(applyLoadout(i)&&glyphs()===configs[i],'preset '+i);
    switchSkillGlyph('mirrorEcho',i===2?'A':'B');
    check(JSON.stringify(loadouts[i].glyphs)===configs[i],'alias '+i)
   }
   giveCampItem(loot('tomeMirror'));giveCampItem(loot('tomePlague'));
   const roundTrip=read(copy());
   check(roundTrip.version===27&&JSON.stringify(roundTrip.loadouts)===JSON.stringify(loadouts),'round-trip');
   for(const mutate of [
    s=>s.career.skills.glyphs.dash='B',s=>s.career.skills.glyphs.plagueNova='C',
    s=>s.career.skills.glyphs=[],s=>s.loadouts[0].glyphs.dark='A',s=>s.loadouts[2].glyphs.mirrorEcho=3,
    s=>s.career.skills.equipped.wheel='mirrorEcho',s=>s.career.skills.owned.warCry=1,s=>s.loadouts[1].skills.star='emberStorm'
   ]){
    const bad=copy();mutate(bad);
    let rejected=false;try{read(bad)}catch{rejected=true}check(rejected,'invalid save accepted '+mutate)
   }
   leavePanel();startExpedition();openGrowthPanel('tree','skills');const initial=glyphs();
   check(!home&&!switchSkillGlyph('mirrorEcho','A')&&!applyLoadout(0)&&!equipSkill('star')&&!upgradeSkill('dash').ok,'field guard');
   const pane=el('panel');pane.querySelector('[data-do=ukView-glyphs]').click();
   check(pane.querySelectorAll('.uk-glyph').length===2,'field glyph previews');
   for(const b of ['A','B']){
    pane.querySelector('[data-do="ukGlyph-'+b+'"]').click();
    check(initial===glyphs()&&!pane.querySelector('[data-do^="skGlyph-"]:enabled,[data-do^="skEquip-"]:enabled,[data-do^="skUp-"]:enabled'),'field UI guard')
   }
   return [currentWeapon(),SAVE_VERSION]
  });
  assert.equal(result[1],27);
  if(!touch){
   const channels=await page.evaluate(()=>{
    init();chronicle.bossKills=1;syncTalentSkills(false);
    if(skillRank('backstepTrap')!==1)throw Error('first boss unlock');
    const shop=[],boss=[],random=Math.random;
    try{
     Math.random=()=>.01;
     for(const sought of ['tomePlague','tomeMirror']){
      highTomes.forEach(k=>career.skills.owned[tomeToSkill[k]]=k===sought?1:3);
      shop.push(curioRoll().some(c=>c.o.key===sought));
      drops=[];worldTier=1;spoils({type:'lord',zone:0,boss:true,x:p.x,y:p.y,home:p});
      boss.push(drops.some(d=>d.value?.key===sought));
      drops=[];worldTier=0;spoils({type:'lord',zone:0,boss:true,x:p.x,y:p.y,home:p});
      if(drops.some(d=>d.value?.kind==='tome'))throw Error('tier I tome')
     }
    }finally{Math.random=random}
    toggleGMMode();runGMCommand('skills');panel('gm');
    return [shop,boss,Object.keys(career.skills.owned).length,Object.keys(skillDefs).every(id=>skillRank(id)===3)]
   });
   assert.deepEqual(channels,[[true,true],[true,true],12,true])
  }
  assert.deepEqual(errors,[]);
  console.log(touch?'844x390 touch':'1280x720 desktop','· acquisition, 3 unlocks, upgrades, A/B, presets, validation, field lock OK');
  await page.close()
 }
}finally{await browser.close()}
