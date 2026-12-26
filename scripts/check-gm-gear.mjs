// From SDC-pages with playwright-core on NODE_PATH. All storage and assets use a private offline test origin.
import {strict as assert} from 'node:assert';
import {createRequire} from 'node:module';
import {resolve,sep} from 'node:path';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const browser=await chromium.launch({channel:process.env.SDC_BROWSER||'chrome',headless:true});
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 const errors=[],root=resolve('docs'),origin='https://sdc-gear.invalid';
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',route=>{
  const url=new URL(route.request().url()),path=resolve(root,url.pathname.slice(1));
  if(url.origin!==origin||!path.startsWith(root+sep))return route.abort();
  if(url.pathname==='/favicon.ico')return route.fulfill({status:204});
  return route.fulfill({path})
 });
 await page.goto(origin+'/index.html');
 page.setDefaultTimeout(4000);
 const normal=await page.evaluate(()=>{
  init();pendingStoryQueue=[];dialogueState=null;modal='';home=true;readyToSave=true;
  toggleGMMode();pendingStoryQueue=[];dialogueState=null;panel('gm');
  return localStorage.getItem(SAVE_KEY)
 });
 assert(normal);
 await page.locator('[data-gm="tab:gear"]').click();
 const control=k=>page.locator('[data-gme="'+k+'"]');
 const select=(k,v)=>control(k).selectOption(String(v));
 const action=k=>page.locator('[data-gm="gear:'+k+'"]').click();
 const gear=()=>page.evaluate(()=>p.gear[0]);
 const inventory=()=>page.evaluate(()=>JSON.stringify([p.gear,p.bag,vault.items,serial]));
 const original=await gear();
 const before=await inventory();
 const profiles=await page.evaluate(()=>{
  let count=0;
  const source=JSON.stringify(snapshot());
  for(const key of [...gearKeys,...uniqueKeys]){
   for(const {id:tier,maxPlus} of gearTiers){
    for(const grade of uniqueDefs[key]?[4]:[0,1,2,3,4]){
     const draft=gmGearNew(key,tier,grade,maxPlus);
     draft.origRollRatio=1;
     if(grade===4)gmGearAdjust(draft,'ascendCount',tier);
     for(const m of draft.mods)m.roll=1.15;
     const item=gmGearBuild(draft),s=JSON.parse(source);
     item.id=s.serial++;s.hero.gear[item.type]=item;
     try{decodeProgress(JSON.stringify(s))}
     catch(e){throw Error([key,tier,grade,e.message].join(' · '))}
     count++
    }
   }
  }
  return count
 });
 assert(profiles>0);
 await select('base','sword');await select('tier',2);await select('grade',4);
 await select('plus',9);await select('ascendCount',2);
 await control('origRollRatio').fill('0.79');
 await control('ascendFactor').fill('0.85');
 for(let i=0;i<3;i++){await select('stars'+i,0);await select('key'+i,['crit','haste','magic'][i])}
 await select('stars1',3);
 await control('roll1').fill('1.13');
 const myth=await page.evaluate(()=>Object.keys(mythicMods).find(k=>k!==gmGearDraft.mythicMod));
 await select('mythicMod',myth);
 assert.equal(await control('rune0').locator('option').count(),13);
 await page.locator('[data-gm^="gear:word-"]').first().click();
 assert.match(await page.locator('#gmGearPreview').innerText(),/符文共鸣/);
 assert.equal(await inventory(),before,'editing a draft mutated live data');
 await action('wear');
 const sword=await gear();
 assert.equal(sword.key,'sword');assert.equal(sword.mythicMod,myth);
 assert.equal(sword.ascendCount,2);assert.equal(sword.ascendCap,.9);
 assert.equal(sword.rollRatio,.79*.85);assert.equal(sword.runes.length,2);
 assert.equal(sword.mods[0].native,true);assert.equal(sword.mods[1].roll,1.13);
 assert.equal(sword.mods[1].stars,3);assert(sword.m3&&sword.m6&&sword.m9);
 assert.deepEqual(sword.mod2,sword.mods[1]);
 if(original)assert(await page.evaluate(id=>[...p.bag,...vault.items].some(o=>o.id===id),original.id));
 const pristine=await inventory();
 await select('key2','crit');await action('apply');
 assert.equal(await inventory(),pristine,'accepted duplicate affixes');
 await action('reload');await select('stars0',1);await action('apply');
 assert.equal(await inventory(),pristine,'accepted too many stars');
 await action('reload');await control('origRollRatio').fill('1.5');await action('apply');
 assert.equal(await inventory(),pristine,'accepted invalid roll');
 await action('reload');await action('max');
 const returned=()=>page.evaluate(k=>totals([...p.bag,...vault.items].filter(o=>o.key===k).map(o=>o.count)),sword.runes[0]);
 const prior=await returned();
 await select('rune0','');await action('apply');
 const edited=await gear();
 assert.equal(edited.id,sword.id);assert.equal(edited.mods[1].roll,1.15);
 assert.equal(edited.runes.length,1);assert.equal(await returned(),prior+1);
 await action('grant');
 const copy=await page.evaluate(()=>p.bag.find(o=>o.key==='sword'&&o.id===gmGearDraft.id));
 assert(copy&&copy.id!==sword.id);
 await page.evaluate(()=>{
  const copy=p.bag.find(o=>o.id===gmGearDraft.id);
  removeItem(p.bag,copy);if(!insert(copy,vault.items,VW,vaultRows()))throw Error('test vault full');
  renderGM()
 });
 await select('read',sword.id);await select('read',copy.id);
 await select('grade',3);await select('plus',6);await action('apply');
 const inVault=await page.evaluate(id=>vault.items.find(o=>o.id===id),copy.id);
 assert.equal(inVault.grade,3);assert.equal(inVault.sockets,2);assert.equal(inVault.mythicMod,null);
 await page.evaluate(id=>{vault.items.find(o=>o.id===id).locked=true},copy.id);
 const locked=await inventory();
 await select('plus',1);await action('apply');
 assert.equal(await inventory(),locked,'a stale draft overwrote its source');
 await action('reload');assert(await page.locator('[data-gm="gear:apply"]').isDisabled());
 await select('base','uEmberBlade');await action('wear');
 assert.equal((await gear()).unique,true);
 await select('pity',5);assert.equal(await page.evaluate(()=>career.forgePity),5);
 const sets=await page.evaluate(()=>{runGMCommand('expand');return Object.keys(gearSets)});
 assert.equal(sets.length,6);
 for(const k of sets){
  await action('set-'+k);
  assert.equal(await page.evaluate(id=>setCount(id),k),5)
 }
 await action('station-craft');
 assert.equal(await page.evaluate(()=>modal),'gm','unrepaired building opened');
 await page.evaluate(()=>runGMCommand('story rebuild all'));
 for(const tab of ['craft','temper','salvage','ascend','inherit','socket','reforge','fuse']){
  await action('station-'+tab);
  const kind=['craft','temper','salvage'].includes(tab)?'smith':'enchanter';
  assert.deepEqual(await page.evaluate(()=>[modal,smithTab]),[kind,tab]);
  await page.evaluate(()=>leavePanel());
  assert.deepEqual(await page.evaluate(()=>[modal,gmTab]),['gm','gear'])
 }
 const saved=await page.evaluate(normal=>{
  runGMCommand('forgegear spear 2 4 9');runGMCommand('forgepity 4');runGMCommand('wearset watch 2 4');
  saveGame();
  const data=decodeProgress(localStorage.getItem(GM_SAVE_KEY));
  return [data.hero.gear[0].key,data.hero.gear[0].plus,data.career.forgePity,setCount('watch'),localStorage.getItem(SAVE_KEY)===normal]
 },normal);
 assert.deepEqual(saved,['spear',9,4,5,true]);
 assert(await page.evaluate(()=>{
  const bag=p.bag,store=vault.items;
  const full=(w,h)=>Array.from({length:w*h},(_,i)=>({gx:i%w,gy:floor(i/w),w:1,h:1,kind:'gear',id:100000+i}));
  p.bag=full(BW,BH);vault.items=full(VW,vaultRows());
  const old=JSON.stringify([serial,p.gear,p.bag,vault.items]);
  try{gmGearWear(['axe'],2,4);return false}
  catch(e){return e.message.includes('空间不足')&&old===JSON.stringify([serial,p.gear,p.bag,vault.items])}
  finally{p.bag=bag;vault.items=store}
 }),'full inventory must reject replacement atomically');
 assert(await page.evaluate(()=>{
  toggleGMMode();
  const old=JSON.stringify(p.gear);
  try{gmGearWear(['axe'],2,4);return false}
  catch{return !gmMode&&old===JSON.stringify(p.gear)&&!gmGearCommand(['forgepity','5'])}
 }));
 assert.deepEqual(await page.evaluate(()=>{
  toggleGMMode();
  return [gmMode,p.gear[0]?.key,p.gear[0]?.plus,setCount('watch'),career.forgePity,gmGearDraft]
 }),[true,'spear',9,5,4,null]);
 assert.deepEqual(errors,[]);
 console.log('GM gear OK · '+profiles+' profiles, wear, edits, refund, vault, stale/invalid, full, 6 sets, unique, pity, 8 workshop tabs, commands, save round-trip and isolation');
}finally{await browser.close()}
