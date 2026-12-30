// U2-S · Bounds, hit targets and long copy from the real growth tables.
import assert from 'node:assert/strict';
import {economyTest} from './economy-fixture.mjs';

const sizes=[[667,320],[844,390],[920,414],[1024,576],[1170,658],[1280,720],[1366,768],[1920,1080]];
const faults=[];
for(const touch of [true,false])await economyTest(async page=>{
 page.setDefaultTimeout(5000);
 const initial=await page.evaluate(()=>{
  check(LOCAL_ONLY_SAVES&&sdcPlatform.isBeta,'local beta only');
  readyToSave=false;
  return localStorage.getItem(activeSaveKey())
 });
 const hit=target=>touch?target.tap():target.click();
 const action=id=>page.locator('#panel [data-do="'+id+'"]:visible');
 const views=sizes.filter(([width])=>(width<1024)===touch);
 async function fit(width,screen,selected=''){
  const errors=await page.evaluate(({screen,selected})=>{
   const root=el('panel'),r=root.getBoundingClientRect(),bad=[];
   check(modal===screen&&root.matches('.uy'),'expected '+screen+' screen');
   if(!r.width||!r.height||r.left< -1||r.top< -1||r.right>innerWidth+1||r.bottom>innerHeight+1)bad.push('viewport');
   if(/NaN|undefined|\[object Object\]/.test(root.innerText))bad.push('invalid content');
   for(const n of [root,...root.querySelectorAll('*')]){
    if(!n.clientWidth||!n.clientHeight||!(n instanceof HTMLElement))continue;
    const dx=n.scrollWidth-n.clientWidth,dy=n.scrollHeight-n.clientHeight;
    const scroll=n!==root&&!n.matches('button')&&['auto','scroll'].includes(getComputedStyle(n).overflowY);
    if(dx>2||(!scroll&&dy>3))bad.push([n.dataset.do||n.className||n.tagName,dx,dy])
   }
   // Scrolling the list must not push the primary actions off screen.
   for(const cmd of screen==='respec'?['tree','refund']:['back',selected]){
    const n=root.querySelector('[data-do="'+cmd+'"]');
    if(!n||n.disabled){bad.push('unavailable '+cmd);continue}
    const b=n.getBoundingClientRect(),point=document.elementFromPoint(b.left+b.width/2,b.top+b.height/2);
    if(!n.contains(point)||b.left<r.left-2||b.right>r.right+2||b.top<r.top-2||b.bottom>r.bottom+2)bad.push('clipped '+cmd)
   }
   return bad
  },{screen,selected});
  if(errors.length)faults.push([width,screen,selected,errors.slice(0,6)])
 }
 for(const [width,height] of views){
  await page.setViewportSize({width,height});
  await page.evaluate(()=>{
   empty();story.stage='S8';story.ravenHalfUsed=true;worldBubbles=[];
   for(const k of REBUILD_KEYS)story.rebuilt[k]=true;
   unlockedWorldTier=2;career.level=60;career.paragonLevels=136;experienceGoal=experienceFor(60,136);
   for(const base of [0,10,20,30])for(const j of [0,1,3,5])career.ranks[base+j]=rankLimit(base+j);
   career.cores=[5,15,25,35];career.paragon=[35,30,31,33];career.resets=99;
   check(validTree(career.ranks,career.level)&&coreSlotCap()===4&&career.cores.every(i=>isCore(i)&&career.ranks[i]),'four live cores');
   check(insert(loot('coin',0,1250123))&&insert(loot('coin',0,8765432),vault.items,VW,vaultRows()),'split funds');
   check(p.gold<resetFee()&&campGold()>=resetFee()&&treePoints()>0&&paragonPoints()>0,'funds and point pools');
   openGrowthPanel('tree')
  });
  await hit(action('respec'));await fit(width,'respec');
  await hit(action('tree'));assert.equal(await page.evaluate(()=>modal),'tree');
  await hit(action('respec'));await hit(action('refund'));
  assert.deepEqual(await page.evaluate(()=>[modal,career.resets,career.cores.length,treePoints(),paragonPoints()]),['tree',100,0,60,136])
 }
 // Build one expedition per device. The normal departure wrapper requires a disk commit.
 const longest=await page.evaluate(()=>{
  leavePanel();exMapPrepare({size:'large',seed:340803,prefer:7,form:'lake',bonus:true});startExpeditionNow();
  let longest=0,maxLength=0;
  for(const [i,row] of PERKS.entries()){
   let length=0;
   for(let t=1;t<=row.maxTier;t++){
    length+=row['t'+t+'_desc'].length;
    tallyKills(blessingNeed(trip.triggered+1));check(grantPerk(i),row.name);trip.pending--
   }
   if(length>maxLength){longest=i;maxLength=length}
  }
  trip.flags.rescued=true;openGrowthPanel('tree');
  return longest
 });
 const rows=page.locator('#panel .uy-list [data-do^="uy-perk-"]');
 for(const [width,height] of views){
  await page.setViewportSize({width,height});await hit(action('bless'));
  assert.equal(await rows.count(),await page.evaluate(()=>PERKS.length));
  for(const row of [rows.last(),action('uy-perk-'+longest)]){
   const cmd=await row.getAttribute('data-do');
   await hit(row);await fit(width,'bless',cmd);
   const text=(await page.locator('#panel .uy-detail').innerText()).replace(/\s/g,'');
   const expected=await page.evaluate(i=>{
    const perk=PERKS[i];
    return [perk.name,...Array.from({length:perk.maxTier},(_,t)=>perk['t'+(t+1)+'_desc'])]
   },Number(cmd.slice('uy-perk-'.length)));
   for(const part of expected)assert.ok(text.includes(part.replace(/\s/g,'')),width+' '+cmd+' missing '+part)
  }
  await hit(action('back'));assert.equal(await page.evaluate(()=>modal),'tree')
 }
 assert.ok(await page.evaluate(saved=>!readyToSave&&localStorage.getItem(activeSaveKey())===saved,initial),'mock data must not be saved')
},{touch});
assert.deepEqual(faults,[],JSON.stringify(faults));
console.log('U2-S layout OK',sizes.length,'sizes · four cores, split funds, two point pools, last and longest blessings');
