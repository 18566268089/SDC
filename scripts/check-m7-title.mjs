// M7.4 H12, H15, H16. Use actual map rolls and the normal achievement
// commands. The existing title is a controlled, already-earned prerequisite.
import {m7Test} from './m7-fixture.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const report=process.argv.includes('--report'),m6=process.argv.includes('--m6');
const dir=resolve('../docs/reviews/C3-M7/part3/return/exhibit');
if(report)mkdirSync(dir,{recursive:true});
const out=[];
for(const touch of [false,true]){
 out.push(await m7Test(async page=>{
  const shot=async label=>{
   if(report&&!m6)await page.screenshot({path:resolve(dir,'title-'+(touch?'touch':'desktop')+'-'+label+'.png')})
  };
  const result=await page.evaluate(()=>{
   empty();panel('achievements');el('panel').querySelector('[data-do=uo-filter-titles]').click();
   check(!el('panel').querySelector('[data-do=uo-title-exUltimateCurio]'),'premature title row');
   const button='[data-do="achTitle-exUltimateCurio"]';
   check(!document.querySelector(button),'premature title');
   const ac=JSON.parse(JSON.stringify(replay()));
   ac.achievements.title='执月者';
   let err='';
   try{decodeProgress(JSON.stringify(ac))}catch(e){err=e.message}
   check(err.includes('头衔'),'unearned title accepted');
   leavePanel();
   // Real search, full write refusal, then a successful retry.
   m7.take(m7.start({seed:6004}),'safe');
   m7.rejectWrite(()=>m7.finish('death'));
   hudState='';hud();
   check(exRetry&&!exHeartWearsTitle()&&!el('level').textContent.includes('执月者'),'uncommitted title exposed');
   exAction('ex-retry');
   check(!exRetry&&exHeartPlaying()&&exHeartWearsTitle()&&achievements.title==='执月者','first title');
   check(JSON.parse(localStorage.getItem(SAVE_KEY)).achievements.title==='执月者','title not committed');
   exHeartDismiss();pendingStoryQueue=[];dialogueState=null;leavePanel();hudState='';hud();render();
   check(el('level').textContent.includes('执月者'),'HUD missing title');
   window.titleFacts=()=>JSON.stringify({defs:achievementDefs.length,claimed:achievements.claimed,
    unlocked:achievements.unlocked,bonus:achBonus(),hp:stat('hp'),gold:campGold(),archive:exProfile.emberHeart,
    museum:exCustodyLegacyCount(),sets:relicMilestones()});
   check(!achievementDefs.some(a=>a.id===m7.key||a.title==='执月者'),'reward definition added');
   window.titleBefore=titleFacts();
   return {touch:mobile,first:achievements.title,rejected:true,retry:true}
  });
  await page.locator('#b35Death').waitFor({state:'detached'});
  await page.evaluate(()=>{worldBubbles=[];render()});
  await shot('camp');
  await page.evaluate(()=>{
   panel('achievements');claimAchievement(m7.key);
   el('panel').querySelector('[data-do=uo-filter-titles]').click();
   check(titleBefore===titleFacts(),'title paid an achievement');
  });
  if(report&&!m6)await page.waitForTimeout(350);
  await shot('picker');
  const toggle=async id=>{
   const tab=page.locator('[data-do="uo-filter-titles"]');
   if(await tab.getAttribute('aria-pressed')!=='true')await (touch?tab.tap():tab.click());
   const row=page.locator('[data-do="uo-title-'+id+'"]');
   await (touch?row.tap():row.click());
   const el=page.locator('[data-do="achTitle-'+id+'"]');
   if(touch)await el.tap();else await el.click()
  };
  await toggle('exUltimateCurio');
  Object.assign(result,await page.evaluate(()=>{
   check(!achievements.title&&!exHeartWearsTitle()&&exHeartHonored()&&titleBefore===titleFacts(),'unequip');
   check(saveGame()&&!replay().achievements.title,'unequip lost');
   leavePanel();
   m7.take(m7.start({seed:10744,fresh:false}));m7.finish();
   check(!achievements.title&&!exHeartPlaying()&&exProfile.emberHeart.returnTrips===2,'re-equipped on repeat');
   // An old title and a second achievement put the counter one below a bonus tier.
   const b=m7.start({seed:6004});
   // The tier II fixture and 13,140,000 extraction normally unlock
   // tier2 and richRun. Count both up front, wear the latter's title.
   achievements.unlocked=['tier2','richRun'];achievements.title='烬月大亨';
   m7.take(b);m7.finish();
   check(exHeartPlaying()&&achievements.title==='烬月大亨','old title replaced');
   exHeartDismiss();
   check(el('panel').innerText.includes('已解锁称号 · 执月者'),'missing title notification');
   pendingStoryQueue=[];dialogueState=null;leavePanel();panel('achievements');
   check(achievements.unlocked.length===2&&achBonus().hp===0&&achBonus().magic===0,'extra achievement '+achievements.unlocked);
   titleBefore=titleFacts();
   return {repeatUnworn:true,kept:achievements.title,achievements:achievements.unlocked.length}
  }));
  await toggle('exUltimateCurio');
  await page.evaluate(()=>check(exHeartWearsTitle()&&titleFacts()===titleBefore,'manual wear'));
  await toggle('richRun');
  await page.evaluate(()=>check(achievements.title==='烬月大亨'&&titleFacts()===titleBefore,'switch back'));
  await toggle('exUltimateCurio');
  Object.assign(result,await page.evaluate(()=>{
   check(exHeartWearsTitle()&&titleFacts()===titleBefore,'switch again');
   // Remove M7-specific data to reproduce the v31 migration boundary.
   const standard=typeof M6_ENABLED==='undefined'||!M6_ENABLED;
   if(standard){
    const prior=replay();prior.version=31;delete prior.exProfile.emberHeart;
    for(const title of ['','烬月大亨']){
     prior.achievements.title=title;
     const restored=decodeProgress(JSON.stringify(prior));
     check(restored.exProfile.emberHeart.legacy&&restored.achievements.title===(title||'执月者'),'legacy title');
    }
   }
   check(saveGame(),'cannot save equipped title');
   return {migrated:standard,bonus:achBonus(),gold:campGold()}
  }));
  await page.reload();
  assert.equal(await page.evaluate(()=>exHeartWearsTitle()&&achievements.title==='执月者'&&exProfile.emberHeart.returnTrips===1),true);
  return {...result,reloaded:true}
 },{touch,m6}))
}
if(report)writeFileSync(resolve(dir,'m7-title'+(m6?'-m6':'')+'.json'),JSON.stringify(out,null,2)+'\n');
console.log('M7.4 title',out);
