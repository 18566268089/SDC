// C3-M7.4 · C1, C2. Disposable browser saves only, real map rolls.
// --report captures UI directly. Never save test archives with the screenshots.
import {m7Test} from './m7-fixture.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';

const report=process.argv.includes('--report'),m6=process.argv.includes('--m6');
const dir=resolve('../docs/reviews/C3-M7/part3/return/exhibit');
if(report)mkdirSync(dir,{recursive:true});
const result=[];
for(const touch of [false,true]){
 const entry=await m7Test(async page=>{
  const pick=async action=>{
   const b=page.locator('#panel [data-do="'+action+'"]').first();
   if(touch)await b.tap({timeout:4000});else await b.click({timeout:4000})
  };
  const shot=async label=>{
   await page.locator('#b35Death').waitFor({state:'detached',timeout:6000});
   await page.waitForTimeout(450);
   if(report&&!m6)await page.screenshot({path:resolve(dir,(touch?'touch':'desktop')+'-'+label+'.png')})
  };
  await page.evaluate(()=>{
   empty();
   window.roomFacts=()=>JSON.stringify({
    profile:exProfile,held:[p.bag,vault.items,safe.items,vault.abyssPending],cash:campGold(),
    milestone:relicMilestones(),tracked:relicTrack,displayed:discoveredRelics,
    prestige:achievements,bonus:achBonus(),discount:price({key:'flint',count:1,grade:0,kind:'relic'}),hp:stat('hp')
   });
   window.roomCheck=()=>{
    const pane=el('panel'),root=el('heartExhibit');
    check(root&&modal==='gallery'&&root.textContent.includes('烬月之心')&&
     root.textContent.includes('13,140,000')&&root.textContent.includes('神话'),'missing gallery');
    check(!pane.querySelector('[data-do^=donate]')&&!pane.querySelector('[data-do=ex-claim]'),'display copies');
    for(const n of [pane,root,root.querySelector('section'),root.querySelector('.heartRoom'),...root.querySelectorAll('button')]){
     check(n.scrollWidth<=n.clientWidth+2&&n.scrollHeight<=n.clientHeight+2,
      'overflow '+n.tagName+' '+n.className+' '+[n.scrollWidth,n.clientWidth,n.scrollHeight,n.clientHeight])
    }
    for(const btn of root.querySelectorAll('button')){
     const b=btn.getBoundingClientRect();
     check(b.left>=0&&b.right<=innerWidth+1&&b.top>=0&&b.bottom<=innerHeight+1,'button clipped '+btn.dataset.do)
    }
    const cv=el('heartStage');
    check(!cv.hidden&&cv.width===192&&cv.height===160&&
      cv.getContext('2d').getImageData(0,0,192,160).data.some(v=>v),'empty exhibit');
    return root.innerText
   };
   check(!exHeartAltar()&&!exHeartOpenExhibit(),'premature altar');
   const old=loot(m7.key);check(insert(old),'old stock');
   panel('gallery')
  });
  await shot('index');
  await pick('relicView-types');await pick('relicGroup-5');
  await pick('heartDetail');await pick('back');
  await page.evaluate(()=>check(modal==='gallery'&&document.activeElement.dataset.do==='heartDetail'&&
   galleryView==='types'&&el('panel').querySelector('.uRelicDetail').dataset.key===m7.key,'lost catalogue page'));
  await pick('heartDetail');
  await page.evaluate(()=>{
   const text=roomCheck();
   check(text.includes('首次带回后永久点亮')&&text.includes('持有 ×1')&&
    !el('heartExhibit').querySelector('dl,[data-do=heartReplay]')&&!exHeartPlay(),'locked exhibition')
  });
  await shot('locked');
  await pick('relicTrack-exUltimateCurio');await pick('relicClear');
  await pick('heartLarge');
  await page.evaluate(()=>check(document.querySelectorAll('.specimen').length===38,'large treasure list'));
  await pick('heartView');await pick('relicView-milestones');
  await page.evaluate(()=>check(document.querySelector('.milestoneBar')&&relicMilestones().n===0,'milestone changed'));
  await pick('heartView');await pick('relicView-sets');
  await page.evaluate(()=>check(document.querySelector('.relicRows')&&galleryView==='sets','set nav'));
  await pick('back');
  await page.evaluate(()=>{
   m7.take(m7.start({seed:6004,cash:1}));
   m7.rejectWrite(()=>m7.finish());
   check(exRetry&&!exHeartAltar()&&!exHeartOpenExhibit(),'failed write grants entry');
   exAction('ex-retry');check(!exRetry&&exHeartPlaying(),'retry ceremony');
   exHeartDismiss();pendingStoryQueue=[];dialogueState=null;leavePanel();
   story.stage='S8';for(const k of REBUILD_KEYS)story.rebuilt[k]=true;
   check(!!exHeartAltar()&&exProfile.emberHeart.firstZone===2,'bad archive');
   hudState='';updateRadar();hud();render()
  });
  await shot('camp');
  await page.evaluate(()=>{
   for(const [x,job] of [[220,'smith'],[305,'enchanter']]){
    p.x=W/2+x;p.y=231;updateRadar();
    check(guideTarget?.job===job,'lost adjacent '+job+' to '+guideTarget?.job)
   }
   begin();p.x=W/2+258;p.y=266;updateRadar();
   check(guideTarget?.job!=='emberAltar','altar should be out of reach');
   p.y=245;updateRadar();hudState='';hud();render();
   check(guideTarget?.job==='emberAltar'&&el('interact').textContent.includes('血月圣坛'),'no proximity action');
   window.placeBefore=[p.x,p.y].join();
  });
  await page.locator('#interact').waitFor({state:'visible',timeout:5500});
  await shot('near');
  await page.evaluate(()=>{relicTrack='flint'});
  if(touch)await page.locator('#interact').tap({timeout:4000});else await page.keyboard.press('g');
  const summary=await page.evaluate(()=>{
   const display=roomCheck(),d=exProfile.emberHeart.firstDay.replaceAll('-','.');
   check(display.includes('赤焰矿坑')&&display.includes(d)&&display.includes('1 次')&&
    display.includes('持有 ×1')&&display.includes('待领 ×0'),'wrong player record '+display);
   check(!!document.activeElement.matches('[data-do=heartReplay]'),'entry focus');
   window.keepBefore=roomFacts();return {size:[innerWidth,innerHeight],date:d,zone:'赤焰矿坑'}
  });
  await shot('exhibit');
  if(touch)await pick('heartReplay');else await page.keyboard.press('Enter');
  await page.evaluate(()=>check(exHeartPlaying()&&el('veil').inert,'not replaying'));
  if(touch)await page.locator('#emberHeartShow button').tap();else await page.keyboard.press('Escape');
  await page.evaluate(()=>{
   check(!exHeartPlaying()&&modal==='gallery'&&document.activeElement.matches('[data-do=heartReplay]')&&
    !el('veil').inert,'focus leaked');
   const btn=document.activeElement,root=el('panel');
   for(let i=0;i<3;i++){
    const top=root.scrollTop;btn.click();exHeartFrame(emberShow.at+5001);
    check(roomFacts()===keepBefore&&btn===document.activeElement&&top===root.scrollTop,'replay effects')
   }
   check(relicTrack==='flint','existing track lost')
  });
  await pick('back');
  await page.evaluate(()=>{
   check(!modal&&placeBefore===[p.x,p.y].join(),'altar closed to wrong destination');
   if(typeof M6_ENABLED!=='undefined'&&M6_ENABLED){
    const saved=exProfile.reforge;
    try{
     exProfile.reforge={id:1};
     check(m6AwaitingChoice()&&!exHeartAltarAvailable()&&!exHeartOpenExhibit(),'pending forge bypass')
    }finally{exProfile.reforge=saved}
   }
   const prior=layout.KeyG;
   layout.KeyG='KeyU';updateRadar();
   check(keyName('KeyG')==='U'&&(mobile||el('interact').textContent.includes('U')),'interaction binding');
   layout.KeyG=prior;
   const pad={index:0,connected:true,buttons:Array.from({length:18},()=>({pressed:false})),axes:[0,0]};
   const press=(n,value)=>{pad.buttons[n].pressed=value;pollGamepad(performance.now())};
   Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]});
   try{
    gpState.nextProbe=0;press(0,false);updateRadar();
    check(guideTarget?.job==='emberAltar'&&el('interact').textContent.includes('A'),'gamepad hint');
    press(0,true);press(0,true);check(!!el('heartExhibit')&&!exHeartPlaying(),'held press entered replay');
    press(0,false);press(0,true);press(0,true);check(exHeartPlaying(),'pad did not start replay');
    press(0,false);press(1,true);press(1,true);check(!exHeartPlaying()&&modal==='gallery','skip closed exhibit');
    press(1,false);press(1,true);press(1,false);check(!modal,'pad did not close');
   }finally{delete navigator.getGamepads;gpState.nextProbe=0;pollGamepad(performance.now())}
   if(window.U2Camp){
    U2Camp.open('gallery');document.querySelector('[data-service="gallery"]').click();
    check(modal==='gallery','U2 did not open gallery');
    el('panel').querySelector('[data-do=heartView]').click();
    el('heartExhibit').querySelector('[data-do=back]').click();
    check(modal==='gallery'&&document.activeElement.dataset.do==='heartView','lost original book');
    el('panel').querySelector('[data-do=back]').click();
    check(modal==='u2Services','did not return to service directory');
    document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',code:'Escape',bubbles:true}));
    check(!modal,'service drawer still open')
   }
   updateRadar();useNearby();check(!!el('heartExhibit'),'altar after service');
   el('heartExhibit').querySelector('[data-do=back]').click();
   check(!modal,'stale service origin');
   const o=findRelicCopies(m7.key)[0].o;panel('merchant');
   check(!sellItem(o)&&sellItem(o)&&campGold()===13140001&&saveGame({verify:true}),'sale');
  });
  await page.reload();
  await page.evaluate(()=>{
   check(home&&campGold()===13140001&&exProfile.emberHeart.returnTrips===1&&
    !findRelicCopies(m7.key).length&&!!exHeartAltar()&&!exHeartPlaying(),'sold history lost');
   pendingStoryQueue=[];dialogueState=null;leavePanel();panel('gallery')
  });
  await pick('heartView');
  await shot('sold');
  await page.evaluate(()=>{
   check(el('heartExhibit').innerText.includes('持有 ×0')&&el('heartExhibit').innerText.includes('待领 ×0')&&
    el('heartExhibit').innerText.includes('纪念永久保留'),'sold copy details');
   // snapshot() stamps the time of export. Compare all other fields.
   const save=()=>JSON.stringify({...snapshot(),time:0});
   const before=save();
   el('panel').querySelector('[data-do=heartReplay]').click();
   check(exHeartPlaying(),'sold replay');exHeartDismiss();
   check(save()===before,'sold replay side effect');
   const draw=exHeartDrawExhibit;
   try{
    exHeartDrawExhibit=()=>{throw Error('test art load')};panel('gallery');
    check(el('heartStage').hidden&&el('heartExhibit').innerText.includes('展台暂未载入')&&
     el('heartExhibit').innerText.includes('赤焰矿坑'),'no fallback')
   }finally{exHeartDrawExhibit=draw}
  });
  await pick('back');
  if(!touch){
   await page.evaluate(()=>{
    const legacy=snapshot();
    delete legacy.exProfile.emberHeart;if(legacy.version===33)legacy.version=31;legacy.achievements.title='';
    restoreProgress(decodeProgress(JSON.stringify(legacy)));pendingStoryQueue=[];dialogueState=null;leavePanel();
    panel('gallery','heart');
    const txt=el('heartExhibit').innerText;
    check((txt.match(/未记录/g)||[]).length===2&&txt.includes('旧档已带回')&&!exHeartPlaying(),'legacy date invented '+txt)
   });
   await shot('legacy');
   await page.evaluate(()=>{
    leavePanel();m7.take(m7.start({seed:10744,fresh:false}));m7.finish();
    check(!exHeartPlaying(),'old first ceremony');pendingStoryQueue=[];dialogueState=null;leavePanel();
    panel('gallery','heart');
    check(el('heartExhibit').innerText.includes('更新后 1 次'),'legacy counter');
    leavePanel();
    const o=m7.take(m7.start({seed:6004,cash:3000000,full:true}));
    m7.ship(o);exAction('ex-deep');m7.finish('death');
    exHeartDismiss();pendingStoryQueue=[];dialogueState=null;leavePanel();
    panel('gallery','heart');
    const txt=el('heartExhibit').innerText;
    check(txt.includes('持有 ×0')&&txt.includes('待领 ×1')&&exProfile.emberHeart.returnTrips===1,'pending copied '+txt)
   });
   await shot('pending')
  }
  return {...summary,controls:touch?'touch':'keyboard',pad:'simulated',afterSale:13140001,
   overlap:false,replays:4,legacy:!touch,pending:!touch,forgeGuard:m6,serviceDirectory:await page.evaluate(()=>!!window.U2Camp)}
 },{touch,m6});
 assert.equal(entry.size[0],touch?844:1280);
 result.push(entry)
}
if(report)writeFileSync(resolve(dir,'exhibit'+(m6?'-m6':'')+'.json'),JSON.stringify(result,null,2)+'\n');
console.log('M7.4 · gallery and altar',result);
