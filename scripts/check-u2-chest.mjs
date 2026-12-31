// U2-X. Create real unsearched containers with the last v28 writer.
// Replay the same input in the previous beta and today's UI without a user profile.
import {economyTest} from './economy-fixture.mjs';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';

const out=process.argv.find(a=>a.startsWith('--capture='))?.slice(10);
if(out)await mkdir(out,{recursive:true});
const samples=await economyTest(page=>page.evaluate(()=>{
 init();pendingStoryQueue=[];dialogueState=null;
 check(equip(p.bag.find(o=>o.key==='knife'))&&insert(loot('ring'),safe.items,SAFE_W,safeRows()),'initial weapon and safe');
 startExpedition();
 return [chests[8],chests[9]].map(box=>{
  Object.assign(p,{x:box.x,y:box.y,foot:{x:box.x,y:box.y}});uncover();notice=0;
  const raw=JSON.stringify(snapshot());
  check(decodeProgress(raw).version===28,'original schema');
  return {raw,id:box.id,kind:box.kind}
 })
}),{revision:'a2f7a263b887fc23af9df0004c241f48bf11648f'});
assert.deepEqual(samples.map(q=>q.kind),['chest','corpse']);

function prepare(){
 window.requestAnimationFrame=()=>0;
 window.begin=({raw,id,kind})=>{
  readyToSave=false;
  Date.now=()=>JSON.parse(raw).time+1000;
  window.rng=941;
  Math.random=()=>((window.rng=(Math.imul(window.rng,1664525)+1013904223)>>>0)/4294967296);
  init();restoreProgress(decodeProgress(raw));
  check(sdcPlatform.isBeta&&LOCAL_ONLY_SAVES&&!window.sdcCloud,'beta isolation');
  check(modal==='pause'&&!home&&!exActive()&&!Econ.active&&!trip.ex,'legacy restore');
  leavePanel();resetInput();readyToSave=true;openBox(chests.find(o=>o.id===id));
  check(modal==='chest'&&opened.kind===kind&&opened.items.length>=3&&!opened.exSearch,'old search '+kind);
  return opened
 };
 window.action=k=>el('panel').querySelector('[data-cmd="'+k+'"]')
}
function replayBox(sample){
 const box=begin(sample),first=box.items[0],frames=[];
 const capture=event=>{
  check(saveGame({forceDisk:true,verify:true}),event+' save '+saveError);
  frames.push({event,save:JSON.parse(localStorage.getItem(activeSaveKey())),seed:window.rng,modal})
 };
 const click=k=>{const b=action(k);check(b&&!b.disabled,'unavailable '+k);b.click()};
 capture('open');
 searchStep(.1);check(searchNext()===first&&first.progress>0,'partial');
 capture('partial');
 leavePanel();openBox(box);check(searchNext()===first&&first.progress>0,'resume');
 searchStep(10);check(box.revealed===1&&first.known&&!box.searched,'first reveal');
 capture('found');
 focusItemInCursor(first);renderCargo();click('take');
 check(p.bag.includes(first)&&!box.items.includes(first),'single take');
 capture('take');
 focusItemInCursor(first);renderCargo();click('store');
 check(!p.bag.includes(first)&&box.items.includes(first),'put back');
 capture('store');
 click('all');check(p.bag.includes(first)&&box.items.every(o=>!o.known),'only revealed');
 capture('take known');
 for(let i=0;i<box.total&&searchNext();i++)searchStep(10);
 check(box.searched&&!searchNext(),'complete');capture('finish');
 click('all');check(!box.items.length,'take all');capture('empty');
 return frames
}
async function session(revision,fn,touch=false){
 return economyTest(async page=>{
  page.setDefaultTimeout(5000);
  await page.evaluate(prepare);await page.waitForTimeout(100);
  return fn(page)
 },{revision,touch})
}
async function proof(page){
 const result=[];
 for(const sample of samples)result.push(await page.evaluate(replayBox,sample));
 return result
}
// The monster overhaul added saved defence fields after U2-X. Always compare
// whole saves, including those fields, to the release preceding the UI change.
const base=process.argv.find(a=>a.startsWith('--baseline='))?.slice(11)||'9ce9c04c941e9bdd6b89865abf6315dfb57ddbf4';
console.log('Compare to',base);
const baseline=await session(base,proof);
const current=await session(null,proof);
for(const [i,row] of baseline.entries())for(const [j,f] of row.entries())
 assert.deepEqual(current[i][j],f,samples[i].kind+' '+f.event+' saved state, RNG or modal changed');
console.log('v28 parity OK · 2 containers × '+baseline[0].length+' steps · serialized saves + RNG');

function geometry(){
 const root=el('panel'),rect=e=>e.getBoundingClientRect(),box=rect(root);
 const bad=[],q=s=>root.querySelector(s);
 for(const e of root.querySelectorAll('.board,.ops button,.pageBar button,.ux-section,.inspector,.ux-meter,.ux-fit,.uhf-foot,.uhf-head,.close')){
  const r=rect(e),col=e.closest('section'),bounds=col?rect(col):box;
  if(r.width<10||r.height<10||r.left<bounds.left-1||r.right>bounds.right+1||r.top<bounds.top-1||r.bottom>bounds.bottom+1||
     e.scrollWidth>e.clientWidth+2||(!e.matches('.inspector')&&e.scrollHeight>e.clientHeight+2))bad.push([e.id||e.className,e.textContent.slice(0,16),'bounds',r.width,r.height,e.scrollWidth,e.scrollHeight])
 }
 for(const s of ['.ux-source','.ux-pack','.ux-detail']){
  let bottom=0;
  for(const e of q(s).children){
   const t=e.matches('.ux-board')?e.firstElementChild:e,r=rect(t);
   if(r.top+1<bottom)bad.push([s,t.id||t.className,'overlap',r.top,bottom]);
   bottom=r.bottom
  }
 }
 if(box.left<0||box.top<0||box.bottom>innerHeight||box.right>innerWidth)bad.push('outside viewport');
 return bad
}
for(const touch of [false,true])await session(null,async page=>{
 const hit=css=>touch?page.locator(css).tap():page.locator(css).click();
 const cmd=k=>hit('#panel [data-cmd="'+k+'"]');
 const sizes=touch?[[568,320],[667,320],[844,390],[1024,768]]:[[960,540],[1280,720],[1920,1080]];
 for(const [width,height] of sizes){
  await page.setViewportSize({width,height});
  await page.evaluate(s=>{
   const box=begin(s);
   check(el('panel').classList.contains('uhf-chest')&&box.size===5,'largest chest');
   check(action('all').disabled&&!action('take'),'hidden actions');
   check(!document.querySelector('.tile.locked canvas')&&!el('panel').textContent.includes(searchNext().name),'undiscovered info leaked');
   searchStep(.05);check(el('scanText').textContent.includes('%')&&parseFloat(el('scanFill').style.width)>0,'meter')
  },samples[0]);
  await page.waitForTimeout(320);
  const verify=async name=>{
   if(out)await page.screenshot({path:join(out,width+'-'+name+'.png')});
   assert.deepEqual(await page.evaluate(geometry),[],width+' '+name)
  };
  await verify('hidden');
  await page.evaluate(()=>{searchStep(10);check(action('take')&&!action('all').disabled,'take available')});
  await verify('found');
  if(!touch){
   await page.keyboard.press('Space');
   await page.evaluate(()=>check(bagCursor.carry&&document.querySelector('.kbCursor.carry'),'keyboard grab'));
   await verify('carry');
   await page.keyboard.press('Escape');
   await page.evaluate(()=>check(!bagCursor.carry&&modal==='chest','cancel grab'));
   await page.keyboard.press('f')
  }else await cmd('take');
  const id=await page.evaluate(()=>{check(p.bag.includes(opened.recent),'taken');return opened.recent.id});
  await hit('#bagGrid [data-item="'+id+'"]');
  await verify('bag');
  await cmd('toggleLock');
  await page.evaluate(()=>check(selected.locked&&action('dropItem').disabled,'lock'));
  await cmd('toggleLock');await cmd('store');
  await page.evaluate(()=>{
   check(opened.items.includes(opened.recent),'stored');
   BH=BAG_MAX_ROWS;renderCargo()
  });
  await cmd('bagNext');await verify('expanded');
  await cmd('bagPrev');
  await page.evaluate(()=>{
   BH=6;p.bag=[];
   for(let i=0;i<BW*BH;i++)check(insert(loot('ring')),'fill');
   focusItemInCursor(opened.recent);renderCargo();
   check(document.querySelector('.ux-fit.uhf-risk'),'no room')
  });
  await cmd('take');await verify('full');
  await page.evaluate(()=>check(opened.items.includes(opened.recent)&&errorMsg,'failed take mutated inventory'));
  await hit('#panel .close');
  await page.evaluate(s=>{
   check(!modal,'return');
   begin(s);searchStep(10);check(el('tryOn'),'equipment preview')
  },samples[1]);
  await page.waitForTimeout(350);await verify('corpse');
  await page.evaluate(()=>{
   const info=document.querySelector('#panel .inspector');
   info.scrollTop=info.scrollHeight;
   check(info.scrollTop+info.clientHeight>=info.scrollHeight-1,'details scroll')
  });
  await page.evaluate(()=>{gpState.connected=true;renderCargo();while(searchNext())searchStep(10);
   check(action('all').textContent.includes('RT')&&action('take').textContent.includes('X'),'gamepad hints')
  });
  await verify('pad');
  await page.evaluate(()=>{gpState.connected=false;layout.KeyT='KeyJ';renderCargo();
   check(mobile?action('all').textContent==='全部拿取':action('all').textContent.endsWith('J'),'touch or rebound key');
   layout.KeyT='KeyT'
  });
  console.log(width+'×'+height,'grid, selection, pagination, overflow, full inventory, corpse, input hints OK')
 }
},touch);
