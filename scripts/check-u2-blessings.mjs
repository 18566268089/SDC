// U2-S blessing reader. Local beta files, disposable saves, no live endpoints.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {economyTest} from './economy-fixture.mjs';

const out=process.argv.find(a=>a.startsWith('--capture='))?.slice(10);
if(out)await mkdir(out,{recursive:true});
process.env.SDC_BROWSER||='msedge';

for(const [device,width,height] of [['desktop',1280,720],['touch',844,390],['small',667,320]]){
 const touch=device!=='desktop';
 await economyTest(async page=>{
  await page.setViewportSize({width,height});
  page.setDefaultTimeout(5000);
  const box=page.locator('#panel'),rows=box.locator('.uy-list [data-do^="uy-perk-"]');
  const action=cmd=>box.locator('[data-do="'+cmd+'"]:visible');
  const hit=node=>touch?node.tap():node.click();
  const press=cmd=>hit(action(cmd));
  const expectModal=async key=>assert.equal(await page.evaluate(()=>modal),key,device+' expected '+key);
  const escape=()=>page.keyboard.press('Escape');
  const snapshot=()=>page.evaluate(()=>({
   elapsed,cycle,trip,bonusIds,bonus,offers,health:p.hp,gold:p.gold,pots:p.pots,spent:career.ranks,
   abyssRun:abyss&&{elapsed:abyss.elapsed,boons:abyss.boons,floor:abyss.floor}
  }));
  const pad=key=>page.evaluate(i=>{
   const gp={connected:true,index:0,buttons:Array.from({length:18},()=>({pressed:false})),axes:[0,0]};
   Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[gp]});
   gpState.nextProbe=0;pollGamepad(performance.now());
   for(const pressed of [true,false]){gp.buttons[i].pressed=pressed;pollGamepad(performance.now())}
   delete navigator.getGamepads;gpState.nextProbe=0;pollGamepad(performance.now())
  },key);
  const shot=async name=>{
   if(!out)return;
   await box.locator('.ug-banner').evaluateAll(banners=>Promise.all(banners.map(node=>{
    const image=new Image();image.src=getComputedStyle(node).backgroundImage.slice(5,-2);
    return image.decode()
   })));
   await page.screenshot({path:join(out,device+'-'+name+'.png'),animations:'disabled'})
  };
  const checkReader=async name=>{
   await expectModal('bless');
   const result=await box.evaluate(root=>{
    const errors=[],r=root.getBoundingClientRect(),text=root.innerText;
    if(!root.matches('.uy')||!text.includes('当局祝福')||/NaN|undefined|\[object Object\]/.test(text))errors.push('wrong content');
    if(r.left< -1||r.top< -1||r.right>innerWidth+1||r.bottom>innerHeight+1)errors.push('viewport');
    if(root.scrollWidth>root.clientWidth+2||root.scrollHeight>root.clientHeight+2)errors.push('panel overflow');
    const back=root.querySelectorAll('[data-do="back"]');
    if(back.length!==1||!back[0].clientWidth)errors.push('missing single return');
    for(const el of root.querySelectorAll('button,.uy-list,.uy-detail')){
     if(!el.clientWidth)continue;
     if(el.matches('button')&&!/^(back|uy-perk-\d+)$/.test(el.dataset.do))errors.push('unexpected '+el.dataset.do);
     const rect=el.getBoundingClientRect();
     if(rect.left<r.left-2||rect.right>r.right+2||el.scrollWidth>el.clientWidth+2||
        el.matches('button')&&el.scrollHeight>el.clientHeight+2)errors.push('overflow '+(el.dataset.do||el.className))
    }
    if(!text.replace(/\s/g,'').includes(boonMeter().replace(/\s/g,'')))errors.push('progress '+boonMeter());
    return {errors,text,count:bonusIds.length}
   });
   await shot(name);
   assert.deepEqual(result.errors,[],device+' '+name+' '+JSON.stringify(result.errors));
   assert.equal(await rows.count(),result.count);
   return result.text
  };
  const detail=async index=>{
   assert.equal(await action('uy-perk-'+index).getAttribute('aria-pressed'),'true');
   const expected=await page.evaluate(i=>{
    const row=PERKS[i],rank=trip.stacks[i],full=rank===row.maxTier;
    return {full,parts:[row.name,...Array.from({length:rank+(full?0:1)},(_,j)=>row['t'+(j+1)+'_desc'])]}
   },index);
   const text=(await box.locator('.uy-detail').innerText()).replace(/\s/g,'');
   for(const part of expected.parts)assert.ok(text.includes(part.replace(/\s/g,'')),device+' missing '+part+' in '+text);
   assert.match(text,expected.full?/满阶/:/下阶/);
   if(expected.full)assert.doesNotMatch(text,/下阶/)
  };
  await page.evaluate(()=>{
   ensure(sdcPlatform.isBeta&&sdcPlatform.localOnly,'expected local beta');
   empty();readyToSave=true;
   exMapPrepare({size:'large',seed:340803,prefer:7,form:'lake',bonus:true});startExpedition();
   for(const e of enemies)e.delay=100;
   updateRadar();render();hud()
  });
  await expectModal('');
  const meter=page.locator('#blessingMeter');
  await hit(meter);
  const emptyState=await snapshot();
  assert.equal(emptyState.bonusIds.length,0);
  assert.match(await checkReader('empty'),/首次|击杀/);
  await page.waitForTimeout(180);
  assert.deepEqual(await snapshot(),emptyState);
  await press('back');await expectModal('');

  // The pause menu reaches blessings through the talent tree.
  await hit(page.locator('#pause'));await expectModal('pause');
  await press('tree');await expectModal('tree');
  await page.keyboard.press('ArrowDown');
  const selected=await page.evaluate(()=>focusedTalent);
  await press('bless');await expectModal('bless');
  await page.evaluate(()=>window.dispatchEvent(new Event('resize')));
  await press('back');await expectModal('tree');
  assert.equal(await page.evaluate(()=>focusedTalent),selected);
  await escape();await expectModal('pause');
  await press('uk-resume');await expectModal('');
  await hit(page.locator('#talentPortrait'));await expectModal('tree');
  await press('bless');await expectModal('bless');
  await escape();await expectModal('tree');await escape();await expectModal('');

  // Open the meter synchronously at the threshold, before the next safe-frame reward check.
  await page.evaluate(()=>{tallyKills(blessingNeed(1));hud();el('blessingMeter').click()});
  const pending=await snapshot();
  assert.equal(pending.trip.pending,1);
  assert.match(await checkReader('pending'),/待选/);
  await page.keyboard.press('Digit1');
  await expectModal('bless');assert.deepEqual(await snapshot(),pending);
  await press('back');
  await page.waitForFunction(()=>modal==='reward');
  const forced=await snapshot();
  assert.equal(forced.offers.length,3);
  assert.equal(await action('bless').count(),0);
  await page.evaluate(()=>{el('blessingMeter').click();el('talentPortrait').click()});
  await escape();await expectModal('reward');
  if(!touch){await pad(1);await expectModal('reward')}
  await press('ufChoice-1');await expectModal('reward');
  assert.deepEqual(await snapshot(),forced);
  await shot('reward');
  await press('pick-1');await expectModal('');
  const picked=forced.offers[1];
  assert.equal(await page.evaluate(i=>trip.stacks[i],picked),1);
  assert.equal(await page.evaluate(()=>trip.pending),0);
  await hit(meter);await checkReader('next');await detail(picked);
  await press('back');await expectModal('');

  // Entering the next night directly retains the current run, including its partial meter.
  const next=await page.evaluate(()=>{
   tallyKills(1);
   const read=()=>[bonusIds.slice(),trip.stacks.slice(),trip.pending,trip.progress,trip.triggered];
   const before=read(),night=cycle;
   finished=true;startExpeditionNow();
   for(const e of enemies)e.delay=100;
   updateRadar();render();hud();
   return [before,read(),cycle-night]
  });
  assert.deepEqual(next[1],next[0]);assert.equal(next[2],1);
  await hit(meter);await detail(picked);await press('back');

  // Fill a large list via the game's own grants and level thresholds.
  const full=await page.evaluate(()=>{
   const ids=PERKS.map((_,i)=>i).filter(i=>!trip.stacks[i]);
   for(const [pos,i] of ids.entries()){
    const n=pos===0?PERKS[i].maxTier:Math.min(2,PERKS[i].maxTier);
    for(let j=0;j<n;j++){
     tallyKills(blessingNeed(trip.triggered+1));
     ensure(grantPerk(i),'grant '+i);trip.pending--
    }
   }
   tallyKills(1);trip.flags.rescued=true;hud();
   return ids[0]
  });
  await hit(meter);
  const readOnly=await snapshot();
  await press('uy-perk-'+full);await detail(full);
  assert.match(await checkReader('full'),/送魂披甲[\s\S]*已触发/);
  const ids=await rows.evaluateAll(list=>list.map(row=>Number(row.dataset.do.slice('uy-perk-'.length))));
  assert.deepEqual([...ids].sort((a,b)=>a-b),[...readOnly.bonusIds].sort((a,b)=>a-b));
  await hit(rows.last());await detail(ids.at(-1));await checkReader('last');
  await hit(rows.first());await detail(ids[0]);
  await page.keyboard.press('ArrowDown');await detail(ids[1]);
  await page.keyboard.press('ArrowUp');await detail(ids[0]);
  if(!touch){
   await pad(13);await detail(ids[1]);
   await pad(12);await detail(ids[0]);
  }
  await page.waitForTimeout(180);
  assert.deepEqual(await snapshot(),readOnly);
  if(touch)await press('back');else await pad(1);
  await expectModal('');

  await page.evaluate(()=>{
   empty();readyToSave=true;startBossRush();
   for(const e of enemies)e.delay=100;
   updateRadar();render();hud()
  });
  await hit(meter);await expectModal('bless');
  const rushText=await box.innerText();
  assert.match(rushText,/首领连战/);assert.doesNotMatch(rushText,/下一夜/);
  await press('back');await expectModal('');

  // Abyss boons are independent. Even a pending ordinary reward must not leak into this view.
  await page.evaluate(()=>{
   empty();readyToSave=true;startAbyss(1);
   abyss.cleared=14;
   for(const boon of abyssBoonPool)boon.apply(abyss.boons);
   abyssBoonPool[0].apply(abyss.boons);abyssSpawnFloor(15);
   for(const e of enemies)e.delay=100;
   tallyKills(blessingNeed(1));
   updateRadar();render();hud()
  });
  assert.match(await meter.innerText(),/深渊祝福/);
  assert.doesNotMatch(await meter.innerText(),/待选/);
  await hit(meter);await expectModal('bless');
  const inAbyss=await snapshot();
  assert.equal(inAbyss.trip.pending,1);
  const abyssText=await box.innerText();
  assert.ok(!await page.evaluate(()=>stage.classList.contains('uh-pending')));
  for(const stat of ['攻击力+24%','最大生命+28','暴击率+8%','技能冷却−10%','攻击吸血+4%'])
   assert.ok(abyssText.replace(/\s/g,'').includes(stat),stat+' '+abyssText);
  assert.match(abyssText,/深渊/);
  assert.ok(abyssText.includes(await page.evaluate(()=>abyssBoonPool[0].name)));
  assert.ok(abyssText.includes(await page.evaluate(()=>pct(abyss.boons.power))));
  assert.doesNotMatch(abyssText,/待选|脱战|击杀进度/);
  assert.equal(await rows.count(),0);
  await shot('abyss');
  await page.waitForTimeout(180);
  assert.deepEqual(await snapshot(),inAbyss);
  await press('back');await expectModal('');
  console.log('U2-S blessings',device,{picked,full,rows:ids.length,localOnly:true})
 },{touch})
}
