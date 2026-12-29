// H14 · Real expedition settlements, no writes to the story queue, report,
// unlocks or counters. m7.start selects World II in a throwaway game.
// defeat() resolves the actual bosses produced on the fixed map.
import {m7Test} from './m7-fixture.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
const out=resolve('../docs/reviews/C3-M7/part3/return/combined'),report=process.argv.includes('--report');
const m6=process.argv.includes('--m6');
const label=m6?'m6':process.argv.includes('--integrated')?'integrated':process.argv.includes('--3512')?'3512':'beta';
if(report)mkdirSync(out,{recursive:true});
const proof=[];
for(const touch of [false,true]){
 const runs=await m7Test(async page=>{
  await page.evaluate(()=>{
   const fixed=13140000;
   window.h14={
    launch(first,take,dead,retry){
     if(first)empty();
     check(!pendingStoryQueue.length&&!dialogueState&&!modal,'stale story');
     const prior=exProfile.emberHeart?.returnTrips||0;
     const ring=dead?loot('ring'):null;
     if(ring)check(insert(ring),'bring ring');
     const seed=first?6004:350511;
     const box=m7.start({seed,fresh:false});
     const item=take?m7.take(box,dead?'safe':'bag'):null;
     if(!take)exSearchStop();
     const seats=first?[0,2,6]:[7];
     for(const seat of seats){
      const boss=enemies.find(o=>o.boss&&o.exSeat===seat);
      check(boss?.alive,'boss '+seat);
      defeat(boss);check(!boss.alive&&boss.exClaimed,'uncredited boss '+seat)
     }
     const expected=first?['moonBow','moonScythe']:['tollHammer'];
     check(achievements.unlocked.includes('firstBoss')&&chronicle.bossKills===(first?3:4),'boss achievement');
     check(!el('weaponUnlock').hidden,'no weapon toast in field');
     const finish=()=>m7.finish(dead?'death':'extract'),auto=!!item&&!prior;
     if(retry){
      m7.rejectWrite(finish);
      check(exRetry&&modal==='summary'&&!exHeartPlaying()&&!exHeartAltar(),'uncommitted award');
      el('panel').querySelector('[data-do="ex-retry"]').click()
     }else finish();
     check(!exRetry,'save failed '+saveError);
     const r=exProfile.last,h=exProfile.emberHeart;
     const txt=el('panel').innerText,storyCodes=first?[dead?'S3B':'S3A','S4']:dead?['S3B']:[];
     check(modal==='summary'&&el('weaponUnlock').hidden&&!dialogueState,'early overlay');
     check(JSON.stringify(pendingStoryQueue)===JSON.stringify(storyCodes),'story '+pendingStoryQueue);
     check(exHeartPlaying()===auto&&document.querySelectorAll('#emberHeartShow').length===Number(auto),'ceremony count');
     check(r.promotion===!first&&r.seats===(first?3:4)&&unlockedWorldTier===(first?1:2),'wrong promotion');
     check(r.unlocked.length===expected.length&&expected.every(k=>r.unlocked.includes(k)&&
      career.unlockedWeapons.includes(k)),'weapon unlock '+r.unlocked);
     const gifts=[...p.bag,...vault.items,...exProfile.pending,...career.weaponGifts];
     for(const k of expected)for(const key of [k,'bp_'+k])check(gifts.filter(g=>g.key===key).length===1,'weapon or plan '+key);
     check(r.earned===seats.length&&r.redeemed===(dead?0:seats.length),'seal settlement');
     check(r.lootVal===r.reward+(item?fixed:0),'duplicated value '+JSON.stringify([r.lootVal,r.reward]));
     check(r.cashDelta===r.rewards.filter(o=>o.key==='coin'&&!o.pending).reduce((n,o)=>n+o.value,0),'cash adjustment');
     check((h?.returnTrips||0)===prior+Number(take),'archive count');
     const highlights=[...el('panel').querySelectorAll('.ur-side .exHighlight,.ur-side .exHeartReturn')].map(n=>n.innerText);
     if(item){
      check(r.retained.some(o=>o.itemId===item.id&&o.fresh===1&&o.value===fixed),'receipt');
      check(h.firstZone===(first||prior?2:6)&&highlights.filter(t=>t.includes('烬月之心')).length===1&&
       highlights.some(t=>t.includes(prior?'再次带回':'首次带回')),'archive label or provenance');
      if(r.highlight==='wealth')check(highlights.includes('千万收获 · 安全撤离'),'lost wealth highlight');
      if(r.highlight==='record')check(highlights.includes('单次带回价值刷新纪录'),'lost record highlight');
     }
     if(dead){
      check(!r.reward&&r.held.some(o=>o.itemId===ring.id)&&exProfile.priest.some(o=>o.item.id===ring.id),'missing ring');
      check(r.held.every(o=>o.key!==m7.key)&&txt.includes('保险匣保住')&&txt.includes('结算时待赎')&&txt.includes('牧师保管中'),'wrong priest');
      if(prior)check(r.lost.some(o=>o.key===m7.key&&o.itemId!==item.id)&&r.loss>=fixed&&txt.includes('真正遗失'),'prior heart loss')
     }
     const data=JSON.parse(localStorage.getItem(SAVE_KEY));
     check(data.exProfile.last.id===r.id&&data.exProfile.last.promotion===r.promotion&&
      (data.exProfile.emberHeart?.returnTrips||0)===(h?.returnTrips||0)&&data.unlockedWorldTier===unlockedWorldTier,'not committed');
     window.receipt14=JSON.stringify([r,h,exProfile.priest,campGold(),career.unlockedWeapons]);
     return {seed,dead,take,prior,retry,auto,storyCodes,highlights,earned:r.earned,unlocked:r.unlocked,world:unlockedWorldTier+1,
      reward:r.reward,loot:r.lootVal,gold:r.cashDelta,held:r.held.length,loss:r.loss,firstZone:h?.firstZone??null,count:h?.returnTrips||0}
    },
    drain(codes,dead){
     check(modal==='summary'&&!exHeartPlaying()&&!el('veil').inert,'skip through');
     const btn=q=>el('panel').querySelector('[data-do="'+q+'"]');
     const r=exProfile.last,heart=exHeartReturnText(r);
     btn('ur-stats').click();
     const stats=el('panel').querySelector('.ur-detail').innerText;
     check(stats.includes('新世界阶已解锁')===!!r.promotion,'promotion absent from stats');
     check(r.unlocked.every(k=>stats.includes(weaponFamilies[k].name)),'weapon absent from stats');
     btn('ur-items').click();
     btn(dead?'m5-open':'back').click();
     const seen=[];
     for(const code of codes){
      check(modal==='dialogue'&&dialogueState?.stage.code===code&&!exHeartPlaying(),'dialogue missing '+code);
      const lines=[];
      while(dialogueState?.stage.code===code&&lines.length<30){
       lines.push(dialogueState.lines[dialogueState.idx].id);btn('dlgNext').click()
      }
      check(lines.length>0&&lines.length===new Set(lines).size,'repeated dialogue');
      if(code==='S3B')check(lines.includes(600322)&&lines.includes(600323),'priest lines missing');
      seen.push([code,lines])
     }
     check(!dialogueState&&!pendingStoryQueue.length&&!exHeartPlaying(),'stale dialogue');
     if(dead){
      check(modal==='recovery'&&exPriestView.source==='summary'&&exPriestView.id,'priest panel missing');
      exPriestBack();check(modal==='summary'&&!exHeartPlaying(),'back replayed ceremony');
      btn('back').click()
     }
     check(!modal,'stale modal');
     panel('chronicle');
     check(btn('ex-review')&&(!heart||el('panel').innerText.includes(heart)),'missing preview');
     btn('ex-review').click();
     check(modal==='summary'&&(!heart||el('panel').innerText.includes(heart))&&!exHeartPlaying(),'review mismatch');
     btn('back').click();check(modal==='chronicle','review exit');btn('back').click();
     check(!modal&&receipt14===JSON.stringify([exProfile.last,exProfile.emberHeart,exProfile.priest,campGold(),career.unlockedWeapons]),'changed ledger');
     return seen
    }
   }
  });
  const rows=[];
  for(const first of [true,false]){
   for(const dead of [true,false]){
    for(const round of [0,1]){
     const setup=!round,acquire=setup?first:true;
     const row=await page.evaluate(a=>h14.launch(...a),[setup,acquire,setup?false:dead,!setup&&dead]);
     if(row.auto){
      if(touch)await page.locator('#emberHeartShow button').tap({timeout:4000});
      else await page.keyboard.press('Escape')
     }
     if(report&&(label==='beta'||label==='3512')&&((!setup&&dead&&!first)||(!setup&&!dead&&first))){
      await page.locator('#b35Death').waitFor({state:'detached',timeout:6500});
      await page.waitForTimeout(320);
      await page.screenshot({path:join(out,(label==='3512'?'3512-':'')+(touch?'touch-':'desktop-')+(dead?'death':'extract')+'.png')})
     }
     row.walked=await page.evaluate(({storyCodes,dead})=>h14.drain(storyCodes,dead),row);rows.push(row)
    }
   }
  }
  const death=await page.evaluate(()=>h14.launch(true,true,true,true));
  if(touch)await page.locator('#emberHeartShow button').tap({timeout:4000});
  else await page.keyboard.press('Escape');
  death.walked=await page.evaluate(a=>h14.drain(a,true),death.storyCodes);rows.push(death);
  return rows
 },{touch,m6});
 proof.push({touch,runs});console.log(label,touch?'touch':'desktop','H14 confirmed',runs.length,'settlements')
}
if(report)writeFileSync(join(out,label+'.json'),JSON.stringify(proof,null,2)+'\n');
