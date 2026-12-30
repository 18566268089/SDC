// U2-J · Exercise the real altar, challenge commands, disposition of prizes and
// one-time camp delivery. Only enemies, clocks and inventory are staged.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {economyTest} from './economy-fixture.mjs';

const out=process.argv.find(s=>s.startsWith('--capture='))?.slice(10);
if(out)await mkdir(out,{recursive:true});
for(const device of ['desktop','touch','small'])await economyTest(async page=>{
 const touch=device!=='desktop';
 page.setDefaultTimeout(6000);
 if(device==='small')await page.setViewportSize({width:667,height:320});
 const pane=page.locator('#panel');
 const hit=target=>touch?target.tap():target.click();
 const button=cmd=>pane.locator('[data-do="'+cmd+'"]:visible').first();
 const press=cmd=>hit(button(cmd));
 const modalIs=async k=>assert.equal(await page.evaluate(()=>modal),k);
 const shot=async name=>{
  if(!name.startsWith('hud')){
   const issues=await pane.evaluate(root=>{
    const r=root.getBoundingClientRect(),bad=[];
    const banner=document.querySelector('#bossBanner.show');
    if(banner?.clientHeight&&getComputedStyle(banner).visibility!=='hidden'&&
     +getComputedStyle(banner).zIndex>+getComputedStyle(el('veil')).zIndex)bad.push('boss banner covers panel');
    if(modal!=='pause'&&!root.matches('.uj'))bad.push('wrong panel');
    if(modal==='abyssEnd'||modal==='rushWin'){
     const result=modal==='rushWin'?rushResult:abyssResult;
     const loot=root.querySelectorAll('.uj-main .uj-loot');
     if(loot.length!==result.lines.length)bad.push('missing reward rows');
     result.lines.forEach(({item,dest},i)=>{
      const text=loot[i]?.textContent||'',count=item.key==='coin'?Econ.format(item.count):item.count;
      if(!text.includes(itemName(item))||!text.includes(dest)||item.count>1&&!text.includes(String(count)))
       bad.push(['reward',item.key,count,dest])
     })
    }
    if(r.left< -1||r.top< -1||r.right>innerWidth+1||r.bottom>innerHeight+1)bad.push('viewport');
    if(/NaN|undefined|\[object Object\]/.test(root.innerText))bad.push('text');
    if(modal!=='pause'&&root.scrollHeight>root.clientHeight+2)bad.push('whole panel scroll');
    for(const n of [root,...root.querySelectorAll('nav,header,.uj-side,.uj-main,.uj-risk,.uj-scroll,footer,button')]){
     if(!n.clientWidth)continue;
     if(n.scrollWidth>n.clientWidth+2)bad.push(['width',n.dataset.do||n.className,n.scrollWidth,n.clientWidth]);
     if(n.tagName!=='BUTTON'||modal==='pause')continue;
     const b=n.getBoundingClientRect();
     if(b.bottom>r.bottom+2||b.right>r.right+2||b.left<r.left-2||b.top<r.top-2)bad.push(['bounds',n.dataset.do]);
     const top=document.elementFromPoint(b.left+b.width/2,b.top+b.height/2);
     if(!n.disabled&&top&&!n.contains(top))bad.push(['covered',n.dataset.do,top.id||top.className])
    }
    return bad
   });
   if(out)await pane.evaluate(async root=>{
    if(!root.querySelector('.uj-art')?.clientWidth)return;
    const img=new Image();img.src='assets/gate/'+(modal==='rushWin'?'rush':'abyss')+'.webp';await img.decode()
   });
   if(out)await page.screenshot({path:join(out,device+'-challenge-'+name+'.png'),animations:'disabled'});
   assert.deepEqual(issues,[],device+' '+name+' '+JSON.stringify(issues))
  }else{
   const progress=page.locator('#ujProgress');
   await progress.waitFor({state:'visible'});
   assert.match(await progress.innerText(),name==='hud-abyss'?/深渊.*第 1 层/:/首领连战[\s\S]*1 \/ 4/);
   if(out)await page.screenshot({path:join(out,device+'-challenge-'+name+'.png'),animations:'disabled'})
  }
 };
 const launch=async (kind,full=false)=>{
  await page.evaluate(({kind,full,small})=>{
   empty();story.ravenHalfUsed=true;readyToSave=true;
   check(insert(loot('sword',1))&&equip(p.bag[0]),'original sword');
   const old=loot('ring');check(insert(old),'spare ring');
   window.originals=()=>p.gear[0]?.key==='sword'&&p.bag.includes(old);
   for(const [list,w,h] of [[p.bag,BW,BH],[vault.items,VW,vaultRows()]]){
    if(!full&&!(small&&kind==='abyss'&&list===p.bag))continue;
    while(locate(list,{w:1,h:1},w,h))check(insert(loot('ring'),list,w,h),'fill')
   }
   if(kind==='rush'){unlockedWorldTier=worldTierChoice=2;chronicle.bestRushTime=small?201:167}
   check(saveGame({forceDisk:true}),'camp save '+saveError)
  },{kind,full,small:device==='small'});
  await hit(page.locator('[data-dock="gate"]'));await press('monolith-'+kind);
  assert.match(await pane.innerText(),/无法保存/);
  await press(kind==='rush'?'bossrush':'abyssStart');
  await page.evaluate(()=>{
   check(!home&&saveSuspended()&&!trip.ex&&!exActive()&&!modal,'wrong challenge entry');
   const campBefore=localStorage.getItem(SAVE_KEY);
   check(!saveGame()&&campBefore===localStorage.getItem(SAVE_KEY),'unsafe challenge save');
   for(const e of enemies)e.delay=60;
   updateRadar();render();hud()
  })
 };
 const clear=async fl=>{
  await page.evaluate(fl=>{
   check(abyss.floor===fl&&!abyss.floorDone&&!modal,'wrong floor');
   if(fl%2===0){p.hp=stat('hp')*.4;p.pots=0}
   for(const e of enemies)e.alive=false;
   for(let t=0;t<85&&!modal;t++)step(.01);
   check(abyss.floorDone&&abyss.cleared===fl&&modal==='abyssChoice','missing choice');
   check(abyss.boonOffers.length===(fl%2?0:3),'boon frequency')
  },fl);
  assert.equal(await button('abyssNext').isDisabled(),fl%2===0);
  if(!touch)assert.equal(await page.evaluate(()=>document.activeElement?.dataset.do),fl%2?'abyssNext':'abyssPick-0');
  assert.ok(await button('abyssCashout').isEnabled())
 };
 const pause=async kind=>{
  await hit(page.locator('#pause'));await modalIs('pause');
  assert.match(await pane.innerText(),/无法保存/);
  const progress=pane.locator('.pauseWhisper');
  assert.ok(await progress.isVisible());
  assert.match(await progress.innerText(),kind==='rush'?/已击败 0 \/ 4.*用时/:/第 1 层.*连胜 0 层.*用时/);
  assert.ok(await button('save').isDisabled());
  assert.equal(await button('retreat').count(),0);
  assert.match(await button('quit'+kind).innerText(),kind==='rush'?/无通关奖励/:/30%.*淬火石 5/);
  await shot('pause-'+kind);await press('quit'+kind)
 };
 const die=async()=>{
  await page.evaluate(()=>{p.hp=0;endRun(false)});
  const layer=page.locator('#b35Death');
  if(await layer.count())await layer.dispatchEvent('pointerdown')
 };
 const controller=async()=>page.evaluate(()=>{
  const g={connected:true,index:0,buttons:Array.from({length:18},()=>({pressed:false})),axes:[0,0,0,0]};
  Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[g]});
  gpState.nextProbe=0;
  window.padPress=i=>{
   g.buttons[i].pressed=true;pollGamepad(performance.now());
   g.buttons[i].pressed=false;pollGamepad(performance.now())
  };
  pollGamepad(performance.now())
 });
 const pad=i=>page.evaluate(i=>padPress(i),i);
 const assertCamp=async()=>page.evaluate(()=>{
  check(home&&!saveSuspended()&&originals()&&!exProfile.last&&!chronicle.extracts&&!chronicle.deaths,'changed originals or expedition record')
 });
 await launch('abyss');await shot('hud-abyss');
 for(let fl=1;fl<=5;fl++){
  const gamepad=!touch&&fl===4;
  if(gamepad)await controller();
  await clear(fl);
  if(fl===5)break;
  if(fl%2){if(fl===1)await shot('choice');await press('abyssNext');continue}
  const before=await page.evaluate(()=>JSON.stringify([abyss.boons,abyss.pot,p.hp,p.pots]));
  if(gamepad)await pad(1);else await page.keyboard.press('Escape');
  await modalIs('abyssChoice');
  assert.ok(await button('abyssNext').isDisabled());
  if(fl===4)await shot('boss-next');
  if(touch)await press('abyssPick-1');
  else if(gamepad){await pad(13);await pad(0)}
  else{await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter')}
  assert.equal(await button('abyssPick-1').getAttribute('aria-pressed'),'true');
  if(!touch&&!gamepad){
   await page.keyboard.press('Digit3');
   assert.equal(await button('abyssPick-2').getAttribute('aria-pressed'),'true');
   await page.keyboard.press('Digit2')
  }
  assert.equal(await page.evaluate(()=>JSON.stringify([abyss.boons,abyss.pot,p.hp,p.pots])),before);
  const choice=await page.evaluate(()=>abyss.boonOffers[abyss.pickedBoon].id);
  assert.ok(await button('abyssNext').isEnabled());
  if(!touch||fl===2)await shot(gamepad?'pad':'boon');
  if(touch)await press('abyssNext');
  else if(gamepad){await pad(15);await pad(0)}
  else{await page.keyboard.press('ArrowRight');await page.keyboard.press('Enter')}
  await modalIs('');
  await page.evaluate(({fl,choice,before})=>{
   check(abyss.floor===fl+1&&abyss.pickedBoon===-1&&!abyss.boonOffers.length,'not advanced');
   const [expected]=JSON.parse(before);
   if(choice==='flask')check(p.hp===stat('hp')&&p.pots===min(maxPots(),2),'flask missed');
   else expected[choice==='pow'?'power':choice]+={pow:.12,hp:28,crit:.08,cd:.1,leech:.04}[choice];
   check(JSON.stringify(expected)===JSON.stringify(abyss.boons),'wrong boon '+choice)
  },{fl,choice,before})
 }
 if(!touch)await page.evaluate(()=>{delete navigator.getGamepads;gpState.nextProbe=0;pollGamepad(performance.now())});
 await shot('boss-clear');
 const pot=await page.evaluate(()=>abyss.pot);
 assert.ok(pot.erodeCore===1&&pot.items.length>0);
 await press('abyssCashout');await modalIs('abyssEnd');await assertCamp();await shot('cashout');
 await page.keyboard.press('PageDown');
 assert.ok(await pane.locator('.uj-main .uj-scroll').evaluate(n=>n.scrollTop>0||n.clientHeight>=n.scrollHeight));
 await page.evaluate(({pot,dest})=>{
  const r=abyssResult;
  check(r.cashout&&r.gold===pot.gold&&r.dust===pot.dust&&r.erodeCore===1&&!r.pending.length,'partial reward');
  check(campGold()===pot.gold&&r.lines.length===3+pot.items.length&&r.lines.every(l=>l.dest===dest),'missing disposition');
  check(pot.items.every(o=>r.keptItems.some(l=>l.item.id===o.id)),'lost prize');
  const before=campGold();exitAbyss(true);check(campGold()===before,'double cashout')
 },{pot,dest:device==='small'?'仓库':'行囊'});
 await press('abyssMenu');await modalIs('abyssMenu');await press('abyssCp-6');await press('abyssStart');
 await page.evaluate(()=>{
  check(abyss.floor===6,'checkpoint');settleAbyssFloor();
  check(abyss.boonOffers.length===3&&abyss.pickedBoon===-1,'no free cashout')
 });
 await press('abyssCashout');await modalIs('abyssEnd');
 await hit(pane.locator('footer [data-do=back]'));await modalIs('');

 // Identical prize pool for both forfeiture routes. Rounding is in old
 // currency units, before conversion to the live balance.
 await launch('abyss');
 await page.evaluate(()=>{abyss.pot={gold:101000,dust:17,erodeCore:2,nightCore:3,items:[loot('sword',4)]}});
 if(touch)await die();else await pause('abyss');
 await modalIs('abyssEnd');await assertCamp();await shot(touch?'death':'quit');
 assert.match(await pane.innerText(),touch?/深渊阵亡/:/退出深渊/);
 assert.deepEqual(await page.evaluate(()=>[abyssResult.cashout,abyssResult.gold,abyssResult.dust,abyssResult.lostGold,
  abyssResult.erodeCore,abyssResult.nightCore,abyssResult.keptItems.length,campGold(),abyssResult.fallen,
  abyssResult.lostDust,abyssResult.lostCores,abyssResult.lostItems]),[false,30000,5,71000,0,0,0,30000,touch,12,5,1]);
 await press('back');
 await launch('rush');
 if(touch)await pause('rush');else await die();
 await modalIs('');await assertCamp();
 assert.match(await page.locator('#toast').innerText(),touch?/退出首领连战/:/连战阵亡/);
 assert.deepEqual(await page.evaluate(()=>[chronicle.rushClears||0,campGold(),vault.abyssPending?.length||0]),[0,0,0]);

 const full=device==='touch';
 await launch('rush',full);await shot('hud-rush');
 await page.evaluate(()=>{
  check(bossRush.wt===2&&bossRush.roster.length===4,'wrong tier or roster');
  for(let i=0;i<4;i++){
   check(bossRush.stage===i&&!modal,'stage mismatch '+i);
   const boss=enemies.find(e=>e.alive&&e.boss);
   check(boss?.type===bossRush.roster[i],'wrong boss '+i);
   if(i===3)bossRush.elapsed=192;
   defeat(boss);
   if(i<3){
    check(bossRush.nextDelay>0,'no intermission');
    bossRush.nextDelay=.005;hitstop=0;step(.01);updateZone();
    check(!el('ujProgress').hidden&&el('ujProgress').textContent.includes('第 '+(i+2)+' / 4 位'),'stage HUD '+i)
   }
  }
 });
 await modalIs('rushWin');await assertCamp();await shot(full?'rush-pending':'rush-win');
 assert.match(await pane.innerText(),full?/4 组待领取/:/行囊/);
 const gear=await page.evaluate(({full,record})=>{
  const r=rushResult;
  check(chronicle.rushClears===1&&r.elapsed===192&&r.record===record&&chronicle.bestRushTime===(record?192:167),'wrong record');
  check(r.lines.length===4&&r.gold===300000&&r.dust===7&&r.coreKey==='nightCore','tier prize');
  check(r.pending===(full?4:0)&&campGold()===(full?0:300000),'wrong delivery');
  check(r.lines.every(l=>l.dest===(full?'待领取':'行囊')),'wrong destination');
  exitBossRush(true);check(chronicle.rushClears===1,'double win');
  return r.gear.id
 },{full,record:device==='small'});
 if(touch)await hit(pane.locator('footer [data-do=back]'));else await page.keyboard.press('Escape');
 await modalIs('');
 if(full){
  await page.reload();
  await page.evaluate(gear=>{
   check(readyToSave&&home&&vault.abyssPending?.length===4&&vault.abyssPending.some(o=>o.id===gear),'lost after reload');
   p.bag.length=0;panel('inventory');leavePanel();panel('vault');leavePanel();
   check(!vault.abyssPending.length&&campGold()===300000&&p.bag.filter(o=>o.id===gear).length===1,'late delivery');
   check(p.bag.find(o=>o.key==='dust')?.count===7&&p.bag.find(o=>o.key==='nightCore')?.count===2,'late grant counts')
  },gear)
 }
 console.log('U2-J',device,{gold:pot.gold,cleared:5,checkpoint:6,consolation:30000,rush:full?'reloaded, paid once':'delivered',gear})
},{touch:device!=='desktop'});
