// Exercise both real 3408 and the current beta, in disposable browser contexts.
import assert from 'node:assert/strict';
import {economyTest} from './economy-fixture.mjs';
const touch=process.argv.includes('--touch');
for(const history of [true,false])await economyTest(async page=>{
 console.log(history?'3408':'beta');
 assert.equal(await page.evaluate(()=>snapshot().version),history?29:30);

 page.setDefaultTimeout(4500);
 const report=await page.evaluate(()=>{
  init();pendingStoryQueue=[];dialogueState=null;leavePanel();
  p.bag=[];safe.items=[];vault.items=[];
  const keys=relicSets.flatMap(s=>s.keys),check=(ok,message)=>{if(!ok)throw Error(message)};
  check(relicSets.length===15&&relicSets.every(s=>s.keys.length===5&&s.story.length>0),'set definitions');
  check(new Set(keys).size===75&&keys.length===75&&keys.every(k=>relicInfo[k]&&catalog[k]),'coverage');
  check(keys.filter(k=>originText(k)).length===48&&keys.filter(k=>!originText(k)).length===27,'origins');
  const pixels=new Set(),shapes=new Set();
  for(const k of keys){
   const icon=treasureIcon(k),data=icon.getContext('2d').getImageData(0,0,32,32).data;
   check(icon.width===32&&icon.height===32&&data.some((x,i)=>i%4===3&&x>=128),'empty sprite '+k);
   pixels.add(data.join());shapes.add(data.filter((_,i)=>i%4===3).map(a=>Number(a>=128)).join(''))
  }
  check(pixels.size===75&&shapes.size===75,'duplicate icons');
  const old=JSON.parse(JSON.stringify(snapshot()));delete old.relicTrack;
  const read=data=>decodeProgress(JSON.stringify(data));
  for(const k of ['__proto__','constructor','<img>',false,1,['lamp']]){
   let rejected=false;try{read({...old,relicTrack:k})}catch{rejected=true}
   check(rejected,'invalid target accepted')
  }
  const withAll={...old,discoveredRelics:keys};
  restoreProgress(read(withAll));
  check(trackedRelicKey()===null&&relicSets.every(relicSetComplete),'legacy completion');
  check(read({...withAll,relicTrack:keys[0]}).relicTrack===null,'stale target');
  check(setTrackedRelic(keys[0])===null,'tracking exhibited relic');
  for(const k of keys){
   const o=loot(k);check(price(o)===(SAVE_VERSION===30&&k==='voidEye'?5000000:Math.round(basePrice(o)*110/100)),'wrong premium '+k)
  }
  panel('gallery');
  check(document.querySelectorAll('.relicIndex button').length===(SAVE_VERSION===30?17:15),'missing group');
  check(document.querySelector('.relicStory').textContent===relicSets[0].story,'missing story');
  const q=s=>document.querySelector(s);
  for(let i=0;i<15;i++){
   q('[data-do=relicGroup-'+i+']').click();
   check(q('.relicStory').textContent===relicSets[i].story,'wrong story');
   check(document.querySelectorAll('.specimen.owned').length===5,'wrong number of exhibits')
  }
  restoreProgress(read(old));
  check(!trackedRelicKey()&&!relicSets.some(relicSetComplete),'legacy empty');
  const set=relicSets[0];discoveredRelics=set.keys.slice(1);
  const first=loot('gateTag');first.locked=true;
  check(insert(first)&&insert(loot('gateTag'),vault.items,VW,vaultRows())&&insert(loot('gateTag'),safe.items,SAFE_W,safeRows()),'fixture space');
  check(price(first)===basePrice(first),'premature premium');
  setTrackedRelic('feather');
  const save=read(snapshot());setTrackedRelic('lamp');restoreProgress(save);
  check(trackedRelicKey()==='feather'&&save.relicTrack==='feather','restore target');
  panel('gallery');
  check(q('.specimen.marked')&&q('.relicTitle strong').textContent===relicSets.at(-1).name,'locate tracked');
  return {sets:relicSets.length,icons:pixels.size,shapes:shapes.size}
 });
 const press=async selector=>{
  const obj=page.locator(selector);
  if(touch)await obj.tap();else await obj.click()
 };
 const cmd=action=>press('[data-do="'+action+'"]');
 await cmd('relicTrack-quill');
 assert.equal(await page.evaluate(()=>trackedRelicKey()),'quill');
 await cmd('relicClear');
 assert.equal(await page.evaluate(()=>trackedRelicKey()),null);
 await cmd('relicView-types');
 assert.equal(await page.locator('.relicIndex button').count(),history?4:6);
 await cmd('relicView-milestones');
 assert.equal(await page.locator('.milestoneBar>div').count(),5);
 await cmd('relicView-sets');
 await cmd('relicGroup-0');
 await cmd('relicFilter-missing');
 assert.equal(await page.locator('.specimen').count(),1);
 await cmd('relicTrack-gateTag');
 await cmd('relicFilter-ready');
 await cmd('donatePick-gateTag');
 assert.equal(await page.locator('.donateCopyRow button:disabled').count(),1);
 if(touch)await cmd('donateCancel');else await page.keyboard.press('Escape');
 assert.equal(await page.evaluate(()=>findRelicCopies('gateTag').length),3);
 await cmd('donatePick-gateTag');
 await press('.donateCopyRow:nth-child(2) button');
 assert.deepEqual(await page.evaluate(()=>[
  trackedRelicKey(),snapshot().relicTrack,discoveredRelics.length,findRelicCopies('gateTag').map(c=>c.where),
  !!document.querySelector('.relicStory'),galleryView,galleryFilter,price(p.bag[0]),price(loot('quill'))===basePrice(loot('quill')),
  el('panel').scrollHeight<=el('panel').clientHeight+2
 ]),[null,null,5,['bag','safe'],true,'sets','all',history?10:4400,true,true]);
 await page.evaluate(()=>{
  restoreProgress(decodeProgress(JSON.stringify(snapshot())));
  if(!relicSetComplete(relicSets[0]))throw Error('lost completion');
  leavePanel();startExpedition();pendingStoryQueue=[];dialogueState=null;pausedFromMenu=true;
  insert(loot('flint'));panel('gallery')
 });
 await cmd('relicGroup-1');
 assert.equal(await page.locator('.relicDonate').count(),0);
 await cmd('relicTrack-compass');
 assert.equal(await page.evaluate(()=>trackedRelicKey()),'compass');
 assert.match(await page.locator('.relicFilters').innerText(),/全境可寻/);
 await press('.relicFoot [data-do="back"]');
 assert.equal(await page.evaluate(()=>modal),'pause');

 console.log({touch,...report,save:history?'v29':'v30',donation:'ok',field:'ok'})
},{history,touch});
