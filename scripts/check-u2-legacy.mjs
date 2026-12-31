// U2-U. Exercise the original v28 writer, the current reader, keyboard,
// touch and gamepad without putting a preview command in the game.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {economyTest} from './economy-fixture.mjs';

const out=process.argv.find(a=>a.startsWith('--capture='))?.slice(10);
if(out)await mkdir(out,{recursive:true});
const raw=await economyTest(page=>page.evaluate(()=>{
 init();pendingStoryQueue=[];dialogueState=null;
 const w=p.bag.find(o=>o.key==='knife');
 check(equip(w)&&insert(loot('ring'),safe.items,SAFE_W,safeRows()),'equipment');
 services.insuredIds=[w.id];startExpedition();
 grantPerk(0);grantPerk(1);trip.triggered=2;
 const saved=JSON.stringify(snapshot());
 check(decodeProgress(saved).version===28,'old save');
 return saved
}),{revision:'a2f7a26'});
const faults=[];
for(const touch of [true,false])await economyTest(async page=>{
 page.setDefaultTimeout(6000);
 const root=page.locator('#panel.ur-legacy');
 const press=cmd=>touch?root.locator('[data-do="'+cmd+'"]').tap():root.locator('[data-do="'+cmd+'"]').click();
 const setup=name=>page.evaluate(([name,raw])=>{
  readyToSave=false;
  init();restoreProgress(decodeProgress(raw));
  check(LOCAL_ONLY_SAVES&&!window.sdcCloud&&!Econ.active&&modal==='pause'&&!trip.ex,'v28 legacy run');
  if(name==='entry'||name==='missing'||name==='scroll'){
   if(name!=='entry')visit(route.spine.samples.find(q=>range(q,route.entry)>350));
   if(name==='missing')p.bag=p.bag.filter(o=>o.kind!=='return');
   el('panel').querySelector('[data-do=retreat]').click();return
  }
  leavePanel();
  if(name==='death'){
   lastHit='钟楼守卫';endRun(false);return
  }
  for(const e of enemies.filter(e=>e.boss&&e.alive)){
   // The current boss must finish its phase transition before the killing
   // blow. Drive the real damage and lock timer instead of forcing a win.
   if(typeof triggerBossP2Now==='function'){
    const here={x:p.x,y:p.y};visit(e);
    e.aggro=true;damage(e,50000,0,0,false,false,'heavy');
    check(e.alive&&e.phase===2&&e.phaseLock>0,'boss phase threshold');
    for(let n=0;n<360&&e.phaseLock>0;n++)enemyStep(e,1/120);
    check(!e.phaseLock,'end phase lock');visit(here)
   }
   e.hp=1;damage(e,8,0,0,false,false,'light')
  }
  for(let i=0;i<240&&!modal;i++)step(1/120);
  check(modal==='win'&&finished&&slain===4,'real victory');
  if(name==='long'){
   for(let i=2;i<PERKS.length;i++)grantPerk(i);
   trip.triggered=bonusIds.length;
   Object.assign(runStats(),{dmgDealt:123456789012,dmgTaken:1000000,maxHit:123456789,maxHitCrit:true,shieldAbs:60000,gold:1234567890});
   panel('win')
  }
 },[name,raw]);
 const checkView=async(width,name)=>{
  const bad=await root.evaluate(el=>{
   const issues=[],r=el.getBoundingClientRect();
   if(r.left< -1||r.top< -1||r.right>innerWidth+1||r.bottom>innerHeight+1)issues.push('outside viewport');
   if(/undefined|NaN|\[object Object\]|王印|寄送|净收益|已保存/.test(el.innerText))issues.push('wrong ledger');
   for(const child of [el,...el.querySelectorAll('*')]){
    if(!child.clientWidth||!child.clientHeight)continue;
    const dx=child.scrollWidth-child.clientWidth,dy=child.scrollHeight-child.clientHeight;
    if(dx>2||dy>3&&!child.matches('.ur-detail'))issues.push([child.dataset.do||child.className||child.tagName,dx,dy]);
    if(child.matches('button')){
     const p=child.getBoundingClientRect();
     if(!child.contains(document.elementFromPoint(p.x+p.width/2,p.y+p.height/2)))issues.push(['blocked',child.dataset.do])
    }
   }
   return issues
  });
  if(bad.length)faults.push([width,name,bad.slice(0,6)]);
  if(out&&[667,844,1280].includes(width)){
   await root.evaluate(async el=>{
    const art=el.querySelector('.ur-art');
    if(art.clientHeight){const img=new Image();img.src=getComputedStyle(art).backgroundImage.split('"')[1];await img.decode()}
   });
   await page.screenshot({path:join(out,width+'-'+name+'.png'),animations:'disabled'})
  }
 };
 const sizes=touch?[[667,320],[844,390],[920,414]]:[[1024,576],[1170,658],[1280,720],[1366,768],[1920,1080]];
 for(const [width,height] of sizes){
  await page.setViewportSize({width,height});
  for(const key of ['entry','scroll','missing','death','win','long']){
   await setup(key);
   // Defeat is intentionally a blocking canvas until the last animation frame.
   if(key==='death')await page.locator('#b35Death').waitFor({state:'detached'});
   await checkView(width,key);
   if(['entry','scroll','missing'].includes(key)){
    assert.equal(await root.locator('[data-do=retire]').isDisabled(),key==='missing');
    if(key==='entry'){
     await press('retire');await checkView(width,'success');
     assert.match(await root.innerText(),/从远征入口/);
    }else{
     await press('back');assert.equal(await page.evaluate(()=>!modal&&!home&&!recall),true);continue
    }
   }
   if(key==='death'){
    assert.match(await root.innerText(),/打捞/);
    assert.equal(await root.locator('.ur-big strong').innerText(),await page.evaluate(()=>(lastRunSummary.lostGroups-1)+' 组'));
    assert.equal(await page.evaluate(()=>services.salvageMail.length),1)
   }
   const before=await page.evaluate(()=>JSON.stringify([lastRunSummary,chronicle.logs,record]));
   await press('ur-kit');await checkView(width,key+'-kit');
   assert.equal(await root.locator('.ur-boons li').count(),key==='long'?await page.evaluate(()=>bonusIds.length):2);
   if(key==='win'||key==='long')assert.ok(await root.locator('.ur-worn canvas').count()>0);
   if(key==='long'&&!touch){
    await page.keyboard.press('PageDown');
    assert.ok(await root.locator('.ur-detail').evaluate(n=>n.scrollTop)>0)
   }
   await press('ur-battle');
   assert.equal(await page.evaluate(()=>JSON.stringify([lastRunSummary,chronicle.logs,record])),before);
   assert.equal(await root.locator('.ur-detail').evaluate(n=>n.scrollTop),0)
  }
  console.log(width+'x'+height,'all outcomes')
 }
 if(!touch){
  await setup('entry');
  await page.evaluate(()=>{
   const i=bonusIds.find(i=>trip.stacks[i]<PERKS[i].maxTier);
   check(grantPerk(i),'stack a second rank');
   trip.retired=2;trip.pending=1;trip.triggered=totals(trip.stacks)+trip.retired+trip.pending;
   panel('retreat')
  });
  assert.match(await root.innerText(),/已获 2 种祝福、待选 1 次/);
  await page.keyboard.press('Enter');assert.equal(await page.evaluate(()=>modal),'retreat');
  await page.keyboard.press('Escape');assert.equal(await page.evaluate(()=>!modal&&!home),true);
  await setup('win');
  await page.keyboard.press('Escape');await page.keyboard.press('Space');
  assert.equal(await page.evaluate(()=>modal),'win');
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(()=>cycle===2&&!home&&!modal&&!trip.ex),true);
  await setup('death');await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(()=>dialogueState?.stage.code),'S3B');
  await setup('long');
  await page.evaluate(()=>{
   const gp={connected:true,index:0,buttons:Array.from({length:18},()=>({pressed:false})),axes:[0,0,0,0]};
   Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[gp]});
   gpState.nextProbe=0;
   const hit=i=>{gp.buttons[i].pressed=true;pollGamepad(performance.now());gp.buttons[i].pressed=false;pollGamepad(performance.now())};
   hit(5);check(!document.querySelector('[data-page=kit]').hidden,'RB');
   hit(7);check(document.querySelector('.ur-detail').scrollTop>0,'RT');
   hit(4);check(!document.querySelector('[data-page=battle]').hidden,'LB');
   hit(1);check(modal==='win','win requires a choice');
   hit(13);hit(0);check(modal!=='win','choose using A')
  });
  await setup('entry');
  await page.evaluate(()=>{
   gpClearModalFocus();
   const a=navigator.getGamepads()[0].buttons[0];
   a.pressed=true;pollGamepad(performance.now());a.pressed=false;pollGamepad(performance.now());
   check(!home&&!modal&&!recall,'pad connected after opening must keep exploring')
  })
 }
},{touch});
assert.deepEqual(faults,[]);
console.log('U2-U layout, mouse, touch, keyboard and pad OK');
