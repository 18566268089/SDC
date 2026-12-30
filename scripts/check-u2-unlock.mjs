// U2-T. Exercise real unlock triggers and gift delivery in a disposable local beta.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {m7Test} from './m7-fixture.mjs';

const out=process.argv.find(v=>v.startsWith('--capture='))?.slice(10);
if(out)await mkdir(out,{recursive:true});

function setup(){
 check(sdcPlatform.isBeta&&LOCAL_ONLY_SAVES&&!window.sdcCloud,'local beta');
 window.prepareUnlock=(bag='',bank='')=>{
  empty();worldBubbles=[];story.ravenHalfUsed=true;
  const reserve=(where,w,h,k)=>{
   if(!k)return;
   const [, ,ow,oh]=k==='full'?[null,null,0,0]:catalog[k];
   for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(x>=ow||y>=oh){
    const ring=loot('ring');
    check(ring.w===1&&ring.h===1&&insert(ring,where,w,h,{gx:x,gy:y}),'filler')
   }
  };
  reserve(p.bag,BW,BH,bag);reserve(vault.items,VW,vaultRows(),bank);
  story.rebuilt.enchanter=true;chronicle.bossKills=0;
  check(!checkWeaponUnlocks().length,'before first boss');
  chronicle.bossKills=WR.unlock.arcaneBlade.goal;updateRadar();render();hud()
 };
 window.giftState=()=>{
  const read=items=>items.filter(o=>advancedWeapons.includes(o.key.replace(/^bp_/,''))).map(o=>o.key).sort();
  return [read(p.bag),read(vault.items),read(career.weaponGifts||[])]
 }
}

for(const device of ['desktop','touch','small']){
 const touch=device!=='desktop';
 await m7Test(async page=>{
  if(device==='small')await page.setViewportSize({width:667,height:320});
  page.setDefaultTimeout(6500);
  await page.evaluate(setup);
  const shot=async name=>{
   if(!out)return;
   await page.waitForTimeout(240);
   await page.screenshot({path:join(out,device+'-'+name+'.png'),animations:'disabled'})
  };
  const state=()=>page.evaluate(()=>giftState());
  const inspect=async(keys,labels,name)=>{
   const text=await page.evaluate(keys=>{
    const elmt=el('weaponUnlock'),rect=elmt.getBoundingClientRect();
    check(!elmt.hidden&&elmt.getAttribute('role')==='status','missing live status');
    if(!audioSettings.motion)check(!elmt.getAnimations().length,'animation despite reduced motion');
    check(rect.width>0&&rect.height>0&&getComputedStyle(elmt).pointerEvents==='none','blocking game');
    check(rect.top>=0&&rect.left>=0&&rect.right<=innerWidth+1&&rect.bottom<=innerHeight+1,'notice cropped');
    check(elmt.scrollWidth<=elmt.clientWidth+1&&elmt.scrollHeight<=elmt.clientHeight+1,'notice overflow');
    const old=JSON.stringify(giftState());
    for(const k of keys){
     check(elmt.querySelector('[data-weapon="'+k+'"] canvas')&&elmt.innerText.includes(weaponFamilies[k].name),'icon or label '+k);
     check(weaponAvailable(k)&&unlockedGearKeys().includes(k)&&unlockedPlans().includes('bp_'+k),'unlock pools '+k)
    }
    check(!checkWeaponUnlocks().length&&JSON.stringify(giftState())===old,'duplicate reward');
    return elmt.querySelector('.ut-destination').innerText
   },keys);
   for(const label of labels)assert.ok(text.includes(label),name+' '+text);
   await shot(name)
  };
  const pair=['arcaneBlade','bp_arcaneBlade'];
  // A visible grant, exactly once, at the original 3.4 s notice lifetime.
  await page.evaluate(()=>{
   prepareUnlock();
   const box=el('weaponUnlock'),before=performance.now();
   check(checkWeaponUnlocks().length===1,'first unlock');
   check(!modal&&p.bag.some(o=>o.key==='arcaneBlade'&&o.grade===1&&o.tier===worldTier),'wrong weapon');
   window.noticeDuration=new Promise(resolve=>{
    const observer=new MutationObserver(()=>{
     if(box.hidden){observer.disconnect();resolve(performance.now()-before)}
    });
    observer.observe(box,{attributes:true,attributeFilter:['hidden']})
   })
  });
  await inspect(['arcaneBlade'],['行囊'],'camp');
  assert.deepEqual(await state(),[pair,[],[]]);
  const duration=await page.evaluate(()=>Promise.race([noticeDuration,new Promise(resolve=>setTimeout(()=>resolve(-1),5000))]));
  assert.ok(duration>=3350&&duration<4800,'hide time '+duration);
  assert.deepEqual(await state(),[pair,[],[]]);

  await page.evaluate(()=>{
   prepareUnlock('full');
   const prev=audioSettings.motion;
   audioSettings.motion=false;
   try{
    checkWeaponUnlocks();
    check(!el('weaponUnlock').getAnimations().length,'reduced motion animation')
   }finally{audioSettings.motion=prev}
  });
  assert.deepEqual(await state(),[[],pair,[]]);
  await inspect(['arcaneBlade'],['仓库'],'warehouse');

  // Leave just enough room for a blade and a blueprint in separate containers.
  await page.evaluate(()=>{
   prepareUnlock('arcaneBlade','bp_arcaneBlade');story.rebuilt.astrologer=true;
   check(checkWeaponUnlocks().length===2,'concurrent station and milestone')
  });
  assert.deepEqual(await state(),[['arcaneBlade'],['bp_arcaneBlade'],['bp_eclipseStaff','eclipseStaff']]);
  await inspect(['arcaneBlade','eclipseStaff'],['武器 · 行囊','图纸 · 仓库','武器与图纸 · 待领'],'split');
  const pairText=await page.locator('.ut-pair').allInnerTexts();
  assert.ok(pairText.some(t=>/魔能剑.*武器 · 行囊.*图纸 · 仓库/s.test(t)));
  assert.ok(pairText.some(t=>/星蚀权杖.*武器与图纸 · 待领/s.test(t)));
  await page.evaluate(()=>{
   p.bag.length=0;panel('inventory');leavePanel();panel('vault');leavePanel()
  });
  assert.deepEqual(await state(),[['bp_eclipseStaff','eclipseStaff'],['bp_arcaneBlade'],[]]);

  // Pending items are still queued after a restore. Opening a service retries once.
  await page.evaluate(()=>{
   prepareUnlock('full','full');checkWeaponUnlocks()
  });
  assert.deepEqual(await state(),[[],[],pair]);
  await inspect(['arcaneBlade'],['待领'],'pending');
  await page.evaluate(()=>{
   const s=replay();empty();restoreProgress(s);
   check(el('weaponUnlock').hidden&&!checkWeaponUnlocks().length,'replayed notice')
  });
  assert.deepEqual(await state(),[[],[],pair]);
  await page.evaluate(()=>{
   vault.items.length=0;panel('vault');leavePanel();panel('inventory');leavePanel()
  });
  assert.deepEqual(await state(),[[],pair,[]]);

  // Restore a character whose unlock condition has just become valid.
  await page.evaluate(()=>{
   prepareUnlock();const s=replay();empty();restoreProgress(s);
   check(weaponAvailable('arcaneBlade')&&el('weaponUnlock').hidden,'silent catch-up')
  });
  assert.deepEqual(await state(),[pair,[],[]]);

  // A real first kill must never put an unlock reward in the exposed backpack.
  await page.evaluate(()=>{
   m7.start({seed:6004});exSearchStop();
   for(const e of enemies)e.delay=100;
   const boss=enemies.find(o=>o.boss&&o.exSeat===0);check(boss?.alive,'field boss');
   defeat(boss);check(!boss.alive&&boss.exClaimed,'boss credit');hud();
   check(vault.items.some(o=>o.key==='moonBow'&&o.grade===1&&o.tier===worldTier),'field tier')
  });
  const field=['bp_moonBow','moonBow'];
  assert.deepEqual(await state(),[[],field,[]]);
  await inspect(['moonBow'],['仓库'],'field');
  await page.evaluate(()=>{
   const r=m7.finish('death');
   check(modal==='summary'&&!exRetry&&r.unlocked.includes('moonBow'),'unlock not on report');
   check(el('weaponUnlock').hidden,'notice covers report')
  });
  const stats=page.locator('#panel [data-do="ur-stats"]');
  if(touch)await stats.tap();else await stats.click();
  assert.ok(await page.evaluate(()=>el('panel').innerText.includes(weaponFamilies.moonBow.name)),'unlock missing on stats tab');
  assert.deepEqual(await state(),[[],field,[]]);
  await shot('report');
  console.log('U2-T',device,'unlock delivery, pending, retry, silent restore, field, death report, duration',Math.round(duration))
 },{touch})
}
