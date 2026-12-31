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
  assert.match(await page.locator('.uc-reading').innerText(),/10\.8 \/ 11 \/ 11\.7 米[\s\S]*枪尖起点/);
  // Sample the actor's origin in the rehearsal, including prior beats. A
  // single default pose cannot catch a preview that still adds old strides.
  await page.evaluate(()=>{
   const draw=heroMotion,weapon=demo.weapon;
   try{
    const roots=[];
    heroMotion=(...args)=>{roots.push(p.x);return draw(...args)};
    for(const key of ['sword','katana','spear','sabre']){
     demo.weapon=key;
     let time=.36;
     for(const [duration,contact] of weaponSpec(key).moves.slice(0,3)){
      showDemo(demo.start+(time+contact+.01)*1000);time+=duration
     }
    }
    check(roots.length===12&&new Set(roots).size===1,'rehearsal actor moved '+roots)
   }finally{heroMotion=draw;demo.weapon=weapon}
  });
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
  const dummyAction=async id=>{
   await act('[data-dummy="'+id+'"]');
   if(id==='light'||id==='heavy')await page.waitForFunction(()=>dummy.details?
    el('dmDetails').report===(currentWeapon()==='spear'?dummy.spearReport:dummy.sabreReport):
    el('dmWeapon').textContent===dummyWeaponInfo())
  };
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
    assert.match(await page.locator('.uc-reading').innerText(),/剑刃 9 米 · 剑气 16\.7 米/);
    await page.evaluate(()=>{
     const m=weaponMove('sword',3);
     showDemo(demo.start+(m.contact+.4)*1000);
     check(el('actionLabel').textContent==='御风重击','sword B preview')
    });
    await fit('sword B rehearsal');await act('[data-choice="dummy"]')
   }
   if(k==='sabre'||k==='spear'){
    await page.evaluate(key=>{
     career.weaponXp[key]=120;career.weaponBranches[key]='A';resetDummy();demoPanel()
    },k);
    if(k==='sabre'){
     assert.equal(await page.evaluate(()=>reachLabel(weaponMove('sabre',3))),'原地 7.4 米 · 弧步 6.8 米');
     await dummyAction('sabreSide');await dummyAction('light');await dummyAction('light');
     assert.match(await page.locator('#dmWeapon').innerText(),/逆时针.*外部移速.*月舞移速.*转伤/);
     await dummyAction('details');assert.match(await page.locator('#dmDetails').innerText(),/有效换位.*净侧移/);
     await dummyAction('heavy');assert.match(await page.locator('#dmDetails').innerText(),/满月回旋/)
    }else{
     await dummyAction('distance');
     assert.match(await page.locator('[data-dummy=distance]').innerText(),/113px/);
     for(const name of ['快刺','横扫','上挑','贯穿']){
      await dummyAction(name==='贯穿'?'heavy':'light');
      assert.deepEqual(await page.evaluate(()=>{
       const row=dummy.spearReport.rows[0];
       return [row.source,row.distance,row.damage>0]
      }),[name,113,true])
     }
     for(let i=0;i<4;i++)await dummyAction('distance');
     await dummyAction('heavy');await dummyAction('details');
     assert.match(await page.locator('#dmDetails').innerText(),/静止测距[\s\S]*144 px.*未命中/);
     await dummyAction('reset');
     await dummyAction('spearMulti');await dummyAction('light');await dummyAction('heavy');await dummyAction('details');
     assert.match(await page.locator('#dmDetails').innerText(),/目标 2[\s\S]*串敌/);
     await dummyAction('spearPerfectInput');await dummyAction('evade');await dummyAction('light');
     assert.match(await page.locator('#dmDetails').innerText(),/极闪回马枪/)
    }
    await fit(k+' A detail');
    await page.evaluate(key=>{career.weaponBranches[key]='B';resetDummy();demoPanel()},k);
    const before=await state();
    if(k==='spear'){
     await dummyAction('spearDeflect');await dummyAction('spearMulti');await dummyAction('heavy');await dummyAction('details');
     const report=await page.locator('#dmDetails').innerText();
     assert.match(report,/静止全中.*旋击 5 段/);assert.match(report,/目标 2 命中 5\/5/);assert.match(report,/弹返[\s\S]*终结.*拦弹/);
     await dummyAction('spearMotion');await dummyAction('spearHold');await dummyAction('heavy');
     assert.match(await page.locator('#dmDetails').innerText(),/距离模拟[\s\S]*未命中/)
    }else{
     assert.equal(await page.evaluate(()=>reachLabel(weaponMove('sabre',3))),'6.8 米 · 四拍收圆');
     await dummyAction('heavy');await dummyAction('details');
     assert.match(await page.locator('#dmDetails').innerText(),/理论四拍[\s\S]*第 4 拍.*吸血/);
     await dummyAction('sabreBeats');await dummyAction('heavy');
     assert.match(await page.locator('#dmDetails').innerText(),/已出 1 拍/)
    }
    await fit(k+' B detail');await shot(k+'-hits');
    await dummyAction('details');await fit(k+' B summary');
    assert.equal(await state(),before,k+' dummy changes player');
    await act('[data-choice="rehearse"]');await act('[data-choice="'+k+'"]');await act('[data-choice="heavy"]');
    await page.evaluate(key=>{
     demo.speed='full';
     const seek=q=>{showDemo(demo.start+(q+.36)*1000);return el('actionLabel').textContent};
     if(key==='spear'){
      check(seek(WR.spear.first+.05)==='旋枪','held spear');
      check(seek(WR.spear.first+3*WR.spear.interval+.05)==='强力横扫','released spear')
     }else for(const [i,q] of WR.spin.beats.entries())check(seek(q*WR.spin.duration+.01).startsWith(i+1+''),'sabre beat '+i)
    },k);
    await fit(k+' B rehearsal');await shot(k+'-rehearsal');await act('[data-choice="dummy"]')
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
