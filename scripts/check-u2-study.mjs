// Exercise real entry points and UI selections using a disposable local character.
import {economyTest} from './economy-fixture.mjs';
import {strict as assert} from 'node:assert';
import {join} from 'node:path';
import {mkdir} from 'node:fs/promises';
const out=process.argv.find(a=>a.startsWith('--capture='))?.slice(10);
if(out)await mkdir(out,{recursive:true});
for(const touch of [false,true]){
 const type=touch?'touch':'desktop';
 await economyTest(async page=>{
  page.setDefaultTimeout(5200);
  const act=async selector=>{
   const item=page.locator(selector).first();
   await(touch?item.tap():item.click())
  };
  const hit=k=>act('#panel [data-do="'+k+'"]');
  const shot=async name=>{if(out)await page.screenshot({path:join(out,type+'-'+name+'.png'),animations:'disabled'})};
  const esc=()=>page.keyboard.press('Escape');
  const view=()=>page.evaluate(()=>modal);
  const state=()=>page.evaluate(()=>JSON.stringify([p.bag,p.gear,p.hp,p.st,p.gold,vault.items,career.skills,career.weaponBranches,career.ranks,career.oath]));
  const fit=async name=>{
   const bad=await page.evaluate(()=>{
    const pane=el('panel'),box=pane.getBoundingClientRect(),bad=[];
    const fields='#panel,.uc-head,.uc-room,.uc-reading,.uc-kit,.uc-training-body,.uc-hits,.uc-toggles,.uc-training button,.uc-training nav,.uc-foot,.uc-context,.uc-actor,.uc-value,.uc-tabs,.uc-bars,.uc-metrics';
    if(/undefined|NaN/.test(pane.textContent))bad.push('missing value');
    for(const n of document.querySelectorAll(fields)){
     const r=n.getBoundingClientRect(),tag=n.className||n.id||n.textContent.slice(0,14);
     if(!r.width||r.right>box.right+2||r.left<box.left-2||r.top<box.top-2||r.bottom>box.bottom+2)bad.push([tag,'outside']);
     const dw=n.scrollWidth-n.clientWidth,dh=n.scrollHeight-n.clientHeight;
     if(dw>3||dh>3)bad.push([tag,dw,dh])
    }
    return bad
   });
   assert.deepEqual(bad,[],type+' '+name+' '+JSON.stringify(bad))
  };
  await page.evaluate(()=>{
   empty();career.level=25;career.unlockedWeapons=playableWeapons();career.weaponXp.spear=120;
   story.stage='S8';story.rebuilt.master=false;
   career.skills=newSkillState();for(const k of Object.keys(skillDefs))career.skills.owned[k]=2;
   p.gear[0]=loot('spear',2);p.bag.push(Object.assign(loot('axe',3),{gx:0,gy:0}));
   render();hud()
  });
  await act('#campDock [data-dock=inventory]');
  await act('#bagGrid [data-item]');await hit('attributes');
  assert.match(await page.locator('.attrWeaponName').innerText(),/枪/);await shot('attributes');
  await hit('back');assert.equal(await page.evaluate(()=>selected?.key),'axe');
  await esc();await act('#campDock [data-dock=tree]');await hit('node-2');await hit('gtab-skills');
  assert.equal(await page.locator('[data-do=ucMaster]').count(),0);
  await hit('ukSlot-wheel');await hit('skPick-thunderChain');await hit('ukView-glyphs');await hit('ukGlyph-B');
  const initial=await state();
  assert.match(await page.locator('.uc-test').innerText(),/焚环/);
  await hit('skDummy');assert.equal(await view(),'arsenal');
  assert.match(await page.locator('.uc-lit').innerText(),/焚环/);
  assert.match(await page.locator('.uc-wait').innerText(),/雷霆锁链/);
  await act('[data-dummy="wheel"]');await page.waitForTimeout(360);
  await shot('dummy');await fit('practice');
  await act('[data-dummy="reset"]');assert.equal(await page.evaluate(()=>dummy.dmg),0);
  await act('[data-fit="tab"][data-choice="rehearse"]');
  await shot('rehearse');await fit('rehearse');
  assert.equal(await page.locator('[data-fit=weapon]').count(),14);
  await act('[data-choice="katana"]');await act('[data-choice="heavy"]');
  await page.evaluate(()=>{const m=weaponMove(demo.weapon,3);showDemo(demo.start+(m.contact+.4)*1000);check(el('beat').textContent==='命中','heavy rehearsal')});
  await act('[data-choice="dummy"]');assert.equal(await page.evaluate(()=>currentWeapon()),'spear');
  await hit('back');assert.equal(await view(),'tree');
  assert.equal(await page.evaluate(()=>focusedSkill),'thunderChain');
  assert.equal(await page.locator('[data-do="ukGlyph-B"]').getAttribute('aria-pressed'),'true');
  assert.equal(await state(),initial,'browsing or training modified the character');
  await hit('skEquip-thunderChain');await hit('skDummy');
  assert.match(await page.locator('.uc-lit').innerText(),/雷霆锁链/);
  assert.equal(await page.locator('.uc-wait').count(),0);
  await esc();await hit('gtab-tree');assert.equal(await page.evaluate(()=>focusedTalent),2);
  await esc();await page.evaluate(()=>{story.rebuilt.master=true;render();hud()});
  await act('#campDock [data-dock=tree]');
  assert.equal(await page.evaluate(()=>focusedTalent),2);
  await hit('gtab-skills');await hit('ucMaster');
  assert.deepEqual(await page.evaluate(()=>[modal,masterTab,masterWeapon]),['master','weapons','spear']);
  await hit('weaponFamily-axe');await hit('weaponDummy');await fit('tested held');
  assert.match(await page.locator('.uc-reading h3').innerText(),/枪/);
  await esc();assert.deepEqual(await page.evaluate(()=>[modal,masterWeapon]),['master','axe']);
  await hit('back');assert.deepEqual(await page.evaluate(()=>[modal,growthTab,focusedSkill]),['tree','skills','thunderChain']);
  await esc();assert.equal(await view(),'');
  await act('#campDock [data-dock=services]');await act('[data-service=master]');
  assert.deepEqual(await page.evaluate(()=>[masterWeapon,masterTab]),['spear','weapons']);
  await hit('mTab-presets');await hit('mSkills');await hit('skDummy');await esc();await esc();
  assert.deepEqual(await page.evaluate(()=>[modal,masterTab]),['master','presets']);
  await esc();assert.equal(await view(),'u2Services');await esc();
  await page.evaluate(()=>{pauseView='root';panel('pause')});await hit('tree');await hit('ucMaster');
  await esc();await esc();assert.equal(await view(),'pause');
  await page.evaluate(()=>{leavePanel();openGrowthPanel('tree','skills')});
  if(!touch){
   await hit('ukSlot-dash');await page.keyboard.press('ArrowDown');
   assert.equal(await page.evaluate(()=>focusedSkill),'shadowStep');
   await page.keyboard.press('ArrowRight');
   assert.equal(await page.evaluate(()=>focusedSkill),'bloodCleave');
   await page.evaluate(()=>{
    const g={connected:true,index:0,buttons:Array.from({length:18},()=>({pressed:false})),axes:[0,0,0,0]};
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[g]});gpState.nextProbe=0;
    let t=performance.now()+500;const step=()=>pollGamepad(t+=300);
    function tap(n){g.buttons[n].pressed=true;step();g.buttons[n].pressed=false;step()}
    step();tap(5);check(growthTab==='tree','RB to chart');tap(4);check(growthTab==='skills','LB to skills');
    tap(13);check(el('panel').contains(gpState.focusEl),'direction focus');
    tap(1);check(!modal,'B to camp');
    delete navigator.getGamepads;step()
   })
  }else await esc();
  const weapons=await page.evaluate(()=>playableWeapons());
  const dummyAction=id=>act('[data-dummy="'+id+'"]');
  for(const k of weapons){
   await page.evaluate(key=>{p.gear[0]=loot(key,2);openGrowthPanel('tree','skills');el('panel').querySelector('[data-do="skDummy"]').click()},k);
   if(k==='sword'){
    const before=await state();
    await dummyAction('swordPower');assert.match(await page.locator('#dmWeapon').innerText(),/剑势 1 \/ 2 · 破绽直刺/);
    await dummyAction('swordPower');assert.match(await page.locator('#dmWeapon').innerText(),/直刺·决/);
    await dummyAction('heavy');assert.equal(await page.evaluate(()=>dummy.swordPower),0);
    await dummyAction('parry');assert.equal(await page.evaluate(()=>dummy.swordPower),2);
    assert.equal(await state(),before,'sword dummy changes player');
    await page.evaluate(()=>{career.weaponXp.sword=120;career.weaponBranches.sword='B';resetDummy();demoPanel()});
    await dummyAction('swordFar');
    for(let i=0;i<3;i++)await dummyAction('light');
    assert.deepEqual(await page.evaluate(()=>[dummy.swordPower,dummy.dummyStats.weapon,dummy.dummyStats.extra>0]),[2,0,true]);
    await dummyAction('heavy');assert.equal(await page.evaluate(()=>dummy.swordPower),2);
    await fit('sword B');await shot('sword-wind');
    await act('[data-choice="rehearse"]');await act('[data-choice="heavy"]');
    await page.evaluate(()=>{
     const m=weaponMove('sword',3);
     showDemo(demo.start+(m.contact+.4)*1000);
     check(el('actionLabel').textContent==='御风重击','sword B preview')
    });
    await fit('sword B rehearsal');await act('[data-choice="dummy"]')
   }
   if(k==='katana'){
    const before=await state();
    await dummyAction('katanaCounter');await dummyAction('katanaIntent');
    assert.match(await page.locator('#dmWeapon').innerText(),/刀意 10 \/ 10 · 居合见切/);
    await dummyAction('heavy');
    assert.equal(await page.evaluate(()=>dummy.katanaIntent),5);
    await page.waitForFunction(()=>dummy.dummyStats.dot>0);
    await shot('katana-bleed');
    await dummyAction('reset');
    assert.equal(await page.evaluate(()=>!!(dummy.katanaCounter||dummy.katanaIntent)),false);
    assert.equal(await state(),before,'katana dummy changes player')
   }
   await fit(k);await esc();await esc()
  }
  await page.evaluate(()=>{home=false;openGrowthPanel('tree','skills')});
  assert.equal(await page.locator('#panel [data-do=skDummy],#panel [data-u2-services],#panel [data-do=ucMaster]').count(),0);
  console.log(type,'navigation, locked and resident, pause, rehearsal, dummy, equipment, 14 weapon layouts OK')
 },{touch})
}
