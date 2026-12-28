// Local C3 comparisons. Only generated fixtures, no access to existing user storage.
import {economyTest,legacySnapshot} from './economy-fixture.mjs';
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import assert from 'node:assert/strict';

const args=process.argv.slice(2),smoke=args.includes('--smoke'),publishFixtures=args.includes('--fixtures');
const folder=resolve('../docs/reviews/C3-M0-M2'),cases=['starter','sale','salvage','field','old'];
const title={starter:'补给',sale:'直售',salvage:'拆解',field:'旧局撤离',old:'3408 补给对照'};
const name=args.find(a=>!a.startsWith('--'))||'starter';
if(!cases.includes(name))throw Error('请选择 '+cases.join(' / '));
const file=k=>join(folder,'sample-'+k+'.json');
const read=k=>readFileSync(file(k),'utf8');
function save(k,obj){
 mkdirSync(folder,{recursive:true});
 writeFileSync(file(k),JSON.stringify(obj)+'\n','utf8')
}
async function generate(){
 // Both camp samples start from the same real 3408 writer and pass migration.
 const camp=await legacySnapshot(()=>{
  init();leavePanel();pendingStoryQueue=[];dialogueState=null;
  story.stage='S7';
  for(const code of ['merchant','smith','board'])story.rebuilt[code]=story.npcIntroSeen[code]=true;
  return snapshot()
 });
 save('starter',camp);
 const sword=await economyTest(page=>page.evaluate(()=>{
  check(Econ.active&&home&&campGold()===120000,'initial camp');
  pendingStoryQueue=[];dialogueState=null;leavePanel();
  p.bag.length=0;vault.items=[];safe.items=[];discoveredRelics=[];
  const o=loot('sword',3,1,2);
  // Inject the lower bound explicitly. No natural-drop statistics use these samples.
  o.origRollRatio=0;rebuildMain(o);
  for(const m of o.mods)m.roll=Econ.rule('rollFloors')[0];
  syncLegacyMods(o);Econ.freeze(o,true);
  check(o.birthQuality===0&&price(o)===126000&&insert(o),'lower bound sword');
  const s=snapshot();decodeProgress(JSON.stringify(s));return s
 }),{raw:camp});
 save('sword',sword);
 const field=await legacySnapshot(()=>{
  // Select a natural mural using the historical loot and map pickers.
  for(let i=0;i<20;i++){
   init();leavePanel();pendingStoryQueue=[];dialogueState=null;
   story.stage='S7';story.rebuilt.merchant=story.rebuilt.smith=story.rebuilt.board=true;
   exProfile.cargo.pick='survey';
   exMapPrepare({form:'river',size:'medium',prefer:2,seed:340629+i,entryIndex:0});
   startExpedition();
   const box=chests.find(o=>o.exPlace==='mural'),item=box.items[0];
   visit(box);uncover();exSearchBegin(box);exSearchTick(12);exScanTake();exSearchStop();
   visit(route.exMap.exits[0]);p.foot={x:p.x,y:p.y};uncover();
   replay();
   if(item.key==='exMural'&&p.bag.includes(item)&&item.w===4&&item.h===2&&!trip.ex.cargo.survey)return snapshot()
  }
  throw Error('未找到含壁画的旧局样本')
 });
 save('field',field)
}
if(publishFixtures||!['starter','sword','field'].every(k=>existsSync(file(k))))await generate();

async function open(k){
 const raw=read(k==='old'?'starter':['sale','salvage'].includes(k)?'sword':k);
 await economyTest(async page=>{
  const info=await page.evaluate(({k,label})=>{
   check(readyToSave&&!saveError,'sample rejected '+saveError);
   pendingStoryQueue=[];dialogueState=null;leavePanel();
   document.title='[C3 隔离样本 · '+label+'] '+document.title;
   if(k==='field'){
    const m=p.bag.find(o=>o.key==='exMural');
    check(!home&&!Econ.active&&p.gold===120&&m?.w===4&&m.h===2&&trip.ex.cargo.code==='survey'&&!trip.ex.cargo.survey,'field');
    useNearby();check(trip.ex.exit,'not at exit');exExitTick(7);
    check(modal==='exDock','no dock');
    return {seed:route.exMap.seed,muralId:m.id,contract:trip.ex.cargo.code}
   }
   check(home&&(k==='old'||Econ.active),'camp');
   if(k==='salvage'||k==='sale'){
    const o=p.bag.find(o=>o.key==='sword');
    check(o?.birthQuality===0&&price(o)===126000&&campGold()===0,'bad sword');
    if(k==='salvage'){smithTab='salvage';chosenGear=o;panel('smith')}
    else{panel('merchant');focusItemInCursor(o);renderCargo()}
    return {id:o.id,price:price(o),q:o.birthQuality}
   }
   shopIndex=0;panel('merchant');
   const scale=k==='old'?1:1000;
   check(campGold()===120*scale&&shopPrice(stock[0].cost,stock[0].o)===18*scale&&shopPrice(stock[1].cost,stock[1].o)===26*scale,'wrong rates');
   return {cash:campGold()}
  },{k,label:title[k]});
  if(!smoke){
   console.log('C3 本地隔离样本 · '+title[k]+'。关闭游戏窗口后退出，操作不会写入个人存档。');
   return page.waitForEvent('close',{timeout:0})
  }
  const capture=async id=>{
   if(!publishFixtures)return;
   await page.locator('#panel').waitFor({state:'visible'});
   await page.screenshot({path:join(folder,id+'.png'),animations:'disabled'})
  };
  await capture(k);
  if(k==='field'){
   await page.locator('[data-do="ex-home"]').click();
   const camp=await page.evaluate(id=>{
    const m=p.bag.find(o=>o.id===id),r=exProfile.last;
    check(home&&Econ.active&&p.gold===120000&&m?.w===3&&m.h===2&&r.reward===0,'mural or order payout');
    return [r.id,r.net,chronicle.runs]
   },info.muralId);
   await capture('settled');
   await page.reload();
   assert.deepEqual(await page.evaluate(()=>[exProfile.last.id,exProfile.last.net,chronicle.runs]),camp);
   const death=await page.evaluate(raw=>{
    showImport(raw,'file');check(installSave()&&!Econ.active&&!home,'old import');
    leavePanel();check(exFinish(false,'阵亡')&&home&&Econ.active,'old death');
    check(!p.bag.some(o=>o.key==='exMural')&&!exProfile.last.reward,'lost mural duplicated');
    return [exProfile.last.result,exProfile.last.net,chronicle.runs]
   },raw);
   await page.reload();
   assert.deepEqual(await page.evaluate(()=>[exProfile.last.result,exProfile.last.net,chronicle.runs]),death);
   console.log(k,info,{camp,death});return
  }
  if(k==='salvage')await page.locator('[data-work="apply"]').click();
  else if(k==='sale')await page.locator('[data-cmd="sell"]').click();
  else{
   for(const sel of ['purchase','stock-1','purchase'])await page.locator('[data-cmd="'+sel+'"]').click()
  }
  const balance=await page.evaluate(()=>{check(saveGame({verify:true}),'save');return campGold()});
  if(k==='starter')await capture('purchased');
  assert.equal(balance,{old:76,starter:76000,sale:126000,salvage:42200}[k]);
  await page.reload();assert.equal(await page.evaluate(()=>campGold()),balance);
  console.log(k,info,{balance})
 },{raw,headed:!smoke,history:k==='old'})
}
for(const k of smoke?cases:[name])await open(k);
