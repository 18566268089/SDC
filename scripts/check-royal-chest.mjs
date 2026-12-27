// Run from SDC-pages with playwright-core on NODE_PATH. No network or player saves.
import {createRequire} from 'node:module';
import {resolve,sep} from 'node:path';
import {strict as assert} from 'node:assert';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const browser=await chromium.launch({channel:process.env.SDC_BROWSER||'chrome'});
const root=resolve('docs'),origin='https://sdc-chest.invalid',errors=[];
try{
 const page=await browser.newPage();
 page.on('pageerror',e=>errors.push(e.stack));
 await page.route('**/*',r=>{
  const url=new URL(r.request().url()),path=resolve(root,url.pathname.slice(1));
  if(url.origin!==origin||!path.startsWith(root+sep))return r.abort();
  return r.fulfill({path})
 });
 await page.goto(origin+'/index.html');
 const report=await page.evaluate(()=>{
  const check=(ok,msg)=>{if(!ok)throw Error(msg+' (world '+(worldTier+1)+', difficulty '+(mode+1)+')')};
  const gold=o=>o.grade===3&&(o.kind==='material'||o.kind==='relic');
  const inspect=box=>{
   const cells=new Set();
   check(box.total===box.items.length,'search count');
   for(const o of box.items){
    const [,name,w,h,kind]=catalog[o.key];
    check(kind===o.kind&&o.name===name&&o.known===false&&w===(o.turned?o.h:o.w)&&h===(o.turned?o.w:o.h),'item '+name);
    if(kind==='relic')check(o.grade===relicInfo[o.key][0],'changed relic grade '+name);
    if(kind==='rune')check(o.grade===runeDefs[o.key].grade,'changed rune grade '+name);
    for(let y=o.gy;y<o.gy+o.h;y++)for(let x=o.gx;x<o.gx+o.w;x++){
     const i=y*box.size+x;
     check(x>=0&&x<box.size&&y>=0&&y<box.size&&!cells.has(i),'invalid layout '+name);
     cells.add(i)
    }
   }
   check(!box.items.some(o=>o.kind==='gear'),'gear in treasure pool');
   if(worldTier===2&&box.size===5)check(box.items.some(gold),'missing legendary material or relic');
   return box.items
  };
  home=false;gmMode=true;bossRush=abyss=null;
  const original=Math.random,kinds=chestLootKinds.slice();
  let seed=2077,royal=0,other=0,profiles=0;
  const next=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  // Legacy v0.32.4 individual draws, shared with corpse equipment.
  const base={3:[600,290,92,16,2],4:[460,355,145,34,6],5:[300,360,240,82,18]};
  try{
   for(worldTier=0;worldTier<3;worldTier++)for(mode=0;mode<3;mode++)for(const luck of [0,.25,1.5]){
    gmLuckOverride=luck;activeCovenants=worldTier===2&&luck===1.5?covenantDefs.map(c=>c.id):[];
    const live=gmLuckLive();
    for(const source of ['3','4','5','corpse','rich']){
     const size=source==='corpse'?4:source==='rich'?5:Number(source);
     const query={...live,source},p=gmLuckProfile(query);
     check(gmLuckReport(query).includes('至少 1 件传说材料或收藏品')===(worldTier===2&&source==='5'),'GM guarantee '+source);
     const raw=base[size].map((w,i)=>w*p.effectiveLuck**(i===4?.85:.52*i));
     const sum=raw.reduce((a,b)=>a+b),red=worldTier?Math.min(size===5?.12:.04,raw[4]/sum):0;
     const old=raw.map((w,i)=>i===4?red:w/(sum-raw[4])*(1-red));
     check(p.row.every((v,i)=>Math.abs(v-old[i])<1e-12),'base odds '+source);
     const boundary=1-red;
     Math.random=()=>boundary-1e-8;check(rollTier(size)!==4,'red chance increased');
     if(red){Math.random=()=>boundary+1e-8;check(rollTier(size)===4,'red chance decreased')}
     profiles++
    }
    Math.random=next;
    for(const size of [3,4,5]){
     let misses=0;
     for(let n=0;n<360;n++){
      route={anchors:[{x:10,y:10,zone:n%9}]};
      if(!inspect(makeChest(10,10,size)).some(gold))misses++;
      chests.pop()
     }
     if(worldTier===2&&size===5)royal+=360;
     else{check(misses>0,'guarantee leaked to size '+size);other+=360}
    }
    for(const rich of [false,true]){
     const body=makeCorpse(10,10,rich);chests.pop();
     check(!body.items.some(gold)&&body.items.some(o=>o.kind==='gear'),'corpse loot')
    }
   }
   worldTier=mode=2;gmLuckOverride=0;activeCovenants=[];
   // Four reds must survive, even with bulky relics. Gold runes cannot satisfy the guarantee.
   for(const [kind,roll] of [['material',.99],['relic',.99],['rune',.99],['rune',.5],['material',.90]]){
    chestLootKinds.fill(kind);Math.random=()=>roll;
    const items=inspect(makeChest(10,10,5));chests.pop();
    if(roll===.99)check(items.filter(o=>o.grade===4).length===4,'lost red '+kind);
    if(roll===.90)check(items.length===4&&items.every(gold),'duplicate guarantee')
   }
   return {royal,other,profiles}
  }finally{Math.random=original;chestLootKinds.splice(0,chestLootKinds.length,...kinds)}
 });
 const expedition=await page.evaluate(()=>{
  init();pendingStoryQueue=[];dialogueState=null;modal='';
  unlockedWorldTier=worldTierChoice=2;modeChoice=2;startExpedition();
  const gold=o=>o.grade===3&&['material','relic'].includes(o.kind);
  const boxes=chests.filter(c=>c.kind==='chest'&&c.size===5);
  if(!boxes.length||!boxes.every(c=>c.items.some(gold)))throw Error('expedition chest');
  const before=chests.length;
  activeEvent={kind:'cursed',used:false,x:boxes[0].x,y:boxes[0].y};
  eventCommand('cursedOpen');
  if(chests.length!==before+1||!chests.at(-1).items.some(gold))throw Error('cursed chest');
  const contents=()=>JSON.stringify(chests.map(c=>c.items));
  const stored=contents();
  restoreProgress(decodeProgress(JSON.stringify(snapshot())));
  if(contents()!==stored)throw Error('chest items changed on reload');
  return {royal:boxes.length,cursed:1,reloaded:chests.length}
 });
 const search=await page.evaluate(()=>{
  leavePanel();
  const durations=tiers.map(row=>row[2]);
  function timedBox(kind,grades,multiplier){
   const items=grades.map((g,gx)=>Object.assign(loot(kind==='corpse'?'ring':'leaf',g),{gx,known:false}));
   const box={x:p.x,y:p.y,kind,size:5,chest:true,items,revealed:0,total:items.length,searched:false};
   openBox(box);
   if(opened!==box||Math.abs(searchSpeedMul()-multiplier)>1e-9)throw Error('search setup '+kind);
   for(const [i,item] of items.entries()){
    const seconds=durations[item.grade]/multiplier;
    // Sample inside the 50% display interval to avoid rounding at its lower boundary.
    searchStep(seconds*.505);
    if(!el('scanText').textContent.endsWith('50%'))throw Error('progress '+item.grade);
    searchStep(seconds*.495-.001);
    if(item.known||box.revealed!==i)throw Error('early reveal '+item.grade);
    searchStep(.002);
    if(!item.known||box.revealed!==i+1)throw Error('late reveal '+item.grade)
   }
   if(!box.searched||searchNext())throw Error('search completion');
   leavePanel()
  }
  timedBox('chest',[0,1,2,3,4],1);
  timedBox('corpse',[3,4],1);
  camp.watchtower=5;
  timedBox('chest',[2,2,3,4],1.55);
  bonus.scavenger=1;
  timedBox('corpse',[3,4],1.8);
  return durations
 });
 assert.deepEqual(errors,[]);
 console.log('Royal chest guarantee, control chests and base odds',report,expedition);
 console.log('Search duration in seconds, corpse and speed bonuses OK',search)
}finally{await browser.close()}
