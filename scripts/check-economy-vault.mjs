// C3 / T08. Natural interval hits on deterministic seeds, without boosting any rate.
// Only enable the single directed trial socket in disposable browser contexts.
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {economyTest} from './economy-fixture.mjs';
const savePictures=process.argv.includes('--pictures');
const folder='../docs/reviews/C3-M3';
if(savePictures)mkdirSync(folder,{recursive:true});
const one=await economyTest(page=>page.evaluate(()=>{
 empty();
 check(Econ.active&&!exCfg('treasure').treasureVaultEnabled,'trial enabled by default');
 const begin=on=>{
  empty();worldTierChoice=unlockedWorldTier=1;
  exCfg('treasure').treasureVaultEnabled=on;
  const m=exMapPrepare({form:'river',size:'medium',seed:340629,prefer:2});
  check(!m.lootState&&!m.lootVersion,'preview created actual loot');
  startExpeditionNow();
  check(!chests.some(b=>b.exPlace==='mural'),'old cargo doubled');
  const sites=m.sites.map(q=>[q.tag,q.x,q.y,q.kind,q.z,q.size]);
  return {sites,boxes:chests.length,seed:m.lootState.seed}
 };
 const base=begin(false);
 check(!chests.some(b=>b.exVault)&&replay().level.route.exMap.lootState.vaults.length===0,'ordinary vault');
 const paired=begin(true);
 check(JSON.stringify(base.sites)===JSON.stringify(paired.sites)&&base.seed===paired.seed&&paired.boxes===base.boxes+1,'other sites moved');
 const m=route.exMap,b=chests.find(b=>b.exVault),v=exVaultLock(b);
 check(!b.exVault.other&&b.items[0].grade>=2&&!v.ready,'unexpected extra');
 const key=loot('exKey');check(insert(key),'ordinary key');
 const search=box=>{visit(box);p.foot={x:p.x,y:p.y};uncover();exSearchBegin(box)};
 search(b);check(!v.opened&&!exSearchState&&p.bag.includes(key)&&v.clue,'ordinary key opened vault');
 const c=chests.find(o=>o.exPlace===v.proof);
 search(c);
 for(let i=0;!c.searched&&i<c.total;i++)exSearchTick(10);
 check(!kills&&v.ready&&!v.opened,'permit not found');
 exSearchStop();
 const locked=chests.find(o=>o.exSearch.purpose==='locked');
 search(locked);check(!p.bag.includes(key)&&v.ready&&!locked.exSearch.locked,'vault and normal locks shared keys');
 exSearchStop();search(b);
 check(v.opened&&!v.ready&&el('exVaultFlip').hidden,'vault not open or empty page shown');
 exSearchTick(10);exScanTake();exSearchStop();check(!b.items.length&&v.counted,'single display');
 const good=replay();
 const fail=f=>{
  const s=structuredClone(good),m=s.level.route.exMap,q=s.level.chests.find(b=>b.exVault);
  f(s,m,q);
  let reason='';
  try{decodeProgress(JSON.stringify(s))}catch(e){reason=e.message}
  check(reason,'invalid vault accepted')
 };
 fail((s,m)=>{delete m.mural});
 fail((s,m)=>{m.lootState.vaults[0].proof='vault-mural'});
 fail((s,m,b)=>{b.x++});
 fail((s,m)=>{m.lootState.vaults[0].ready=true});
 fail((s,m,b)=>{b.exVault.page=1});
 fail((s,m,b)=>{s.level.chests.splice(s.level.chests.indexOf(b),1)});
 return {sites:base.sites.length,ordinary:base.boxes,trial:paired.boxes,blocked:6,kills,proof:v.proof}
}));
assert.equal(one.kills,0);
console.log('T08 one display',one);
for(const touch of [false,true]){
 const tested=await economyTest(async page=>{
  const capture=async key=>{
   if(savePictures)await page.screenshot({path:folder+'/'+key+(touch?'-touch':'')+'.png',animations:'disabled'})
  };
  const click=async id=>{
   const btn=page.locator('#'+id);
   if(touch)await btn.tap();else await btn.click()
  };
  const info=await page.evaluate(()=>{
   // Freeze the simulation clock for between-frame pointer and reload assertions.
   step=()=>{};
   empty();worldTierChoice=unlockedWorldTier=1;
   exCfg('treasure').treasureVaultEnabled=true;
   const m=exMapPrepare({form:'river',size:'medium',seed:341532,prefer:2});
   startExpeditionNow();
   const b=chests.find(b=>b.exVault),v=exVaultLock(b);
   check(b.items[0].key==='exFossilVein'&&b.exVault.other.items[0].key==='exUltimateCurio','fixture changed');
   const boss=enemies.find(e=>e.boss);
   defeat(boss);
   check(v.clue&&!v.ready&&!v.opened&&exMapTargets().some(q=>q.title===exVaultText().proof),'boss failed to give only a lead');
   check(el('toast').textContent.includes(exVaultText().hint),'boss toast lost lead');
   const verifyMarker=target=>{
    const pin=exMapTargets().find(q=>q.vaultMarker&&range(q,target)<2);
    check(pin,'public marker missing');
    panel('map');
    const rect=el('atlas').getBoundingClientRect();
    pinMap({clientX:rect.left+rect.width*pin.x/W,clientY:rect.top+rect.height*(pin.y-MINY)/(MAXY-MINY)});
    check(waypoint&&range(waypoint,pin)<1,'marker not selectable');
    gpAtlas(0,true);check(!waypoint,'controller missed marker');leavePanel()
   };
   const c=chests.find(o=>o.exPlace===v.proof);
   verifyMarker(c);
   visit(c);uncover();exSearchBegin(c);
   for(let i=0;!c.searched&&i<c.total;i++)exSearchTick(10);
   exSearchStop();check(v.ready&&exMapTargets().some(q=>q.title===exVaultText().title),'missing vault marker');
   verifyMarker(b);
   check(!v.opened&&cacheTitle(b)===exVaultText().title,'extra page leaked before unlocking');
   visit(b);p.foot={x:p.x,y:p.y};uncover();exSearchBegin(b);exSearchTick(.12);
   const expected=b.items[0].progress;
   const title=el('exScanTitle');
   check(title.scrollWidth<=title.clientWidth&&el('exScanCount').textContent==='1/2','title clipped or missing page');
   check(el('exScanPack').hidden,'first open must keep bag folded');
   el('exScanBag').click();
   const bag=el('exScanBagGrid').getBoundingClientRect();
   check(bag.width>0&&bag.height>0,'missing expanded bag');
   for(const name of ['exScanGrid','exScanSafe','exVaultFlip','exScanCount']){
    const rect=el(name).getBoundingClientRect();
    check(rect.width>0&&rect.right<=bag.left,'overlap '+name+' '+rect.right+' > '+bag.left)
   }
   check(expected===.12&&v.opened&&!v.ready&&!v.counted&&!el('exVaultFlip').hidden,'partial primary');
   const expired=replay();expired.level.chests.find(b=>b.exVault).exVault.other.items[0].id=b.items[0].id;
   let failed=false;
   try{decodeProgress(JSON.stringify(expired))}catch{failed=true}
   check(failed,'duplicate item accepted');
   return {initial:trip.ex.searched,ids:[b.items[0].id,b.exVault.other.items[0].id],luck:JSON.stringify(exSearchLuck)}
  });
  if(!touch){
   await page.keyboard.press('PageDown');
   await page.evaluate(()=>{
    check(exSearchState.exVault.page===1,'keyboard missed extra');
    const pad={connected:true,index:0,buttons:Array.from({length:18},()=>({pressed:false})),axes:[0,0]};
    Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]});gpState.nextProbe=0;
    pad.buttons[14].pressed=true;pollGamepad(performance.now());
    pad.buttons[14].pressed=false;pollGamepad(performance.now());
    check(exSearchState.exVault.page===0&&!recall&&exSearchState.items[0].progress===.12,'gamepad consumed scroll or lost primary')
   })
  }
  await click('exVaultFlip');
  const raw=await page.evaluate(()=>{
   const b=exSearchState;
   check(b.exVault.page===1&&b.items[0].key==='exUltimateCurio','did not switch');
   exSearchTick(.09);
   const html=el('exScanGrid').outerHTML;
   check(!html.includes('exUltimateCurio')&&!html.includes(b.items[0].name)&&!html.includes('13,140,000'),'hidden item leaked');
   exSearchStop();check(saveGame({verify:true}),'interrupted save');
   return localStorage.getItem(SAVE_KEY)
  });
  await page.reload();
  const reveal=await page.evaluate(()=>{
   step=()=>{};
   const b=chests.find(b=>b.exVault);
   check(!exCfg('treasure').treasureVaultEnabled&&b.exVault.page===1&&b.items[0].progress===.09,'current page lost on reload');
   check(b.exVault.other.items[0].progress===.12&&exVaultLock(b).opened&&!exVaultLock(b).ready,'other page lost or relocked');
   leavePanel();visit(b);uncover();exSearchBegin(b);
   exSearchTick(10);
   return [b.items[0].known,b.revealed,trip.ex.searched]
  });
  assert.deepEqual(reveal,[true,1,info.initial+1]);
  await capture('vault');
  await click('exScanAll');
  await page.evaluate(()=>{
   const b=exSearchState;
   check(b.exVault.page===0&&b.items[0].progress===.12,'auto flip after taking last item');
   labels.length=0; // The frozen test clock would keep the previous reveal label on screen.
   exSearchTick(10);check(el('exVaultFlip').hidden,'empty extra shown')
  });
  await capture('vault-main');
  await click('exScanAll');
  const extract=await page.evaluate(({info,raw})=>{
   const owned=()=>p.bag.filter(o=>info.ids.includes(o.id)).length;
   check(owned()===2&&!exSearchState&&trip.ex.searched===info.initial+1&&JSON.stringify(exSearchLuck)===info.luck,'duplicate count or exploration pool changed');
   const log=trip.ex.treasureLog.filter(o=>info.ids.includes(o.id));
   check(log.length===2&&log.every(o=>o.taken&&o.seen),'missing display claim');
   check(saveGame({verify:true}),'after take');
   showImport(raw,'file');check(installSave()&&!owned(),'replaying merged items');
   const b=chests.find(b=>b.exVault);
   leavePanel();visit(b);uncover();exSearchBegin(b);
   for(let i=0;i<2;i++){exSearchTick(10);exScanTake()}
   check(owned()===2&&trip.ex.searched===info.initial+1,'replay claimed twice');
   dock();
   const put=Storage.prototype.setItem;
   Storage.prototype.setItem=function(k,v){
    if(k===SAVE_KEY&&JSON.parse(v).cycle===2)throw Error('simulated full disk');
    return put.call(this,k,v)
   };
   try{check(!exAdvance(),'failed advance accepted')}finally{Storage.prototype.setItem=put}
   check(cycle===1&&owned()===2&&chests.find(b=>b.exVault).items.length===0,'failed advance duplicated loot');
   check(exFinish(true,'撤离')&&home&&owned()===2,'extraction');
   const r=exProfile.last;
   check(!exFinish(true,'撤离')&&r.treasures.kept===2&&r.firstSpecial==='exUltimateCurio','duplicate reward or highlight missing');
   return {kept:r.treasures.kept,net:r.net,amount:campGold(),highlight:r.highlight}
  },{info,raw});
  await page.reload();
  assert.equal(await page.evaluate(()=>p.bag.filter(o=>['exFossilVein','exUltimateCurio'].includes(o.key)).length),2);
  // Fork the interrupted save. Secure only the one-cell item and risk the other
  // through a successful night transition, then die on the second map.
  if(!touch){
   await page.evaluate(raw=>{
    step=()=>{};showImport(raw,'file');check(installSave(),'second branch import');
    leavePanel();const b=chests.find(b=>b.exVault);
    visit(b);uncover();exSearchBegin(b);exSearchTick(10);
    const ultimate=b.items[0];
    check(ultimate.key==='exUltimateCurio'&&exCargoSafe(ultimate)&&
     exchange(ultimate,b.items,safe.items,exCargoSafeWidth(),safeRows(),null,b),'secure ultimate');
    exScanChanged();exSearchTick(10);exScanTake();
    check(!exSearchState&&p.bag.some(o=>o.key==='exFossilVein'),'primary lost');
    dock();check(exAdvance()&&cycle===2&&trip.ex.treasureLog.filter(o=>o.taken).length===2,'cross-night loot');
    check(saveGame({verify:true}),'new map save')
   },raw);
   await page.reload();
   extract.secondNight=await page.evaluate(()=>{
    check(cycle===2&&!chests.some(b=>b.exVault)&&exFinish(false,'阵亡'),'second map death');
    const r=exProfile.last;
    check(r.result==='death'&&!r.reward&&!r.redeemed&&!r.highlight&&
      r.treasures.kept===1&&r.treasures.lost===1&&r.loss===240000&&r.net===13140000&&
      safe.items.some(o=>o.key==='exUltimateCurio')&&exProfile.returned.includes('exUltimateCurio')&&
      !exProfile.returned.includes('exFossilVein'),'second night loss or return mismatch');
    replay();return [r.net,r.loss]
   })
  }
  return extract
 },{touch});
 console.log('T08',touch?'touch':'desktop',tested)
}
