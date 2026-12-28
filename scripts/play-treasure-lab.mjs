// No server, persistent profile, production seed, or access to a player's storage.
import {economyTest} from './economy-fixture.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
const cases={
  normal:'普通远征，无珍宝',
  natural:'医疗柜，实搜大件',
  proof:'普通搜点拿凭据，再前往宝库',
  cargo:'4×3 鎏金方舟，整理背包',
  ultimate:'双展位，搜索终极品',
  death:'寄送后阵亡，回看损失',
  free:'自由出征'
};
const fixtures=process.argv.includes('--fixtures'),smoke=fixtures||process.argv.includes('--smoke'),target=process.argv[2]||'free';
async function open(name){
 if(!Object.hasOwn(cases,name))throw Error('请选择 '+Object.keys(cases).join(' / '));
 const result=await economyTest(async page=>{
  const info=await page.evaluate(({name,title})=>{
   document.title='[C3 · 本地隔离] '+title;
   check(Econ.active&&readyToSave&&!saveError,'C3 载入失败');
   const free=name==='free',normal=name==='normal',trial=['proof','cargo','ultimate'].includes(name);
   if(free||normal){
    init();pendingStoryQueue=[];dialogueState=null;leavePanel();
    story.stage='S7';
    for(const key of ['merchant','smith','board'])story.rebuilt[key]=story.npcIntroSeen[key]=true
   }else empty();
   if(free){
    check(campGold()===120000&&home&&saveGame({verify:true}),'初始营地');
    return {home,amount:campGold()}
   }
   const death=name==='death',seed=name==='natural'?340635:name==='ultimate'?341532:340629;
   if(death){
    story.ravenHalfUsed=true;exProfile.cargo.pick='ore';
    check(insert(loot('coin',0,120000)),'出发金币')
   }
   const cfg=exCfg('treasure');
   check(!cfg.treasureVaultEnabled,'自然投放尚未定稿');
   try{
    if(trial){worldTierChoice=unlockedWorldTier=1;cfg.treasureVaultEnabled=true}
    exMapPrepare({form:'river',size:normal||death?'small':'medium',seed,...(trial?{prefer:2}:{})});
    startExpeditionNow()
   }finally{cfg.treasureVaultEnabled=false}
   check(!home&&route.exMap.lootVersion===1&&route.exMap.seed===seed,'未进入目标地图');
   const at=q=>{visit(q);p.foot={x:q.x,y:q.y};uncover()};
   if(death){
    safe.level=2;
    const add=(key,count=1,secure=false)=>{
     const o=exCargoMark(loot(key,0,count),'search',1);
     check(secure?insert(o,safe.items,exCargoSafeWidth(),safeRows()):insert(o),'装包');
     return o
    };
    const item=add('chess');
    defeat(enemies.find(e=>e.boss));dock();exAction('ex-ship');exAction('ex-pick-'+item.id);exAction('ex-deep');
    check(cycle===2&&trip.ex.fees===16000,'寄送并深入');
    add('chess',1,true);add('ore',2);
    defeat(enemies.find(e=>e.boss));lastHit='狼王';p.hp=0;endRun(false);
    const r=exProfile.last;
    check(home&&r.result==='death'&&r.net===80000&&r.loss===105600&&r.shipped.length===1,'阵亡战报');
    return {home,net:r.net,loss:r.loss}
   }
   let focus=null;
   if(normal)check(!trip.ex.treasureLog.length,'普通对照发生变化');
   else if(trial){
    const b=chests.find(o=>o.exVault),v=exVaultLock(b),proof=chests.find(o=>o.exPlace===v.proof);
    if(name==='proof'){
     at(b);exSearchBegin(b);
     check(v.clue&&!v.ready&&!v.opened,'宝库应保持锁定');
     focus=proof
    }else{
     at(proof);exSearchBegin(proof);
     for(let i=0;i<proof.total&&!proof.searched;i++)exSearchTick(10);
     exSearchStop();
     check(v.ready&&!kills&&!v.opened,'锁外取凭据');
     check(name==='cargo'?b.items[0].key==='exGildedArk'&&!b.exVault.other:b.exVault.other?.items[0].key==='exUltimateCurio','展位种子发生变化');
     focus=b
    }
   }else{
    focus=chests.find(b=>b.exPlace==='plot-6');
    check(focus.items.some(o=>o.key==='exBogAmbergris'),'搜点对照发生变化')
   }
   // Close-up cases begin beside the target. No change to combat, RNG or timers.
   if(focus)at(focus);
   check(saveGame({verify:true}),'样本保存失败');
   pauseView='root';panel('pause');
   return {home,seed,focus:focus?.exPlace||null}
  },{name,title:cases[name]});
  if(!smoke){
   console.log('C3 本地隔离 · '+cases[name]+'。关闭窗口后样本销毁。');
   return page.waitForEvent('close',{timeout:0})
  }
  if(fixtures&&name!=='free'){
   const raw=await page.evaluate(()=>{
    const raw=localStorage.getItem(SAVE_KEY);
    check(decodeProgress(raw).home===home,'导出状态不符');return raw
   });
   const folder='../docs/reviews/C3-M3';
   mkdirSync(folder,{recursive:true});
   writeFileSync(folder+'/sample-'+name+'.json',raw+'\n','utf8')
  }
  await page.reload();
  await page.evaluate(({home:camp,seed,focus})=>{
   check(readyToSave&&!saveError&&home===camp&&Econ.active&&!exCfg('treasure').treasureVaultEnabled,'重载异常');
   if(camp)return;
   check(route.exMap.seed===seed,'地图不一致');
   if(focus){
    leavePanel();
    const box=chests.find(b=>b.exPlace===focus);
    check(exSearchNear(box),'目标不可交互');useNearby();check(exSearchState===box,'搜索失败')
   }
  },info);
  if(name==='natural'){
   // One uninterrupted save with real site generation, a receipt, a sale and a purchase.
   await page.evaluate(()=>{
    const box=exSearchState;
    for(let i=0;!box.searched&&i<box.total;i++)exSearchTick(10);
    exScanTake();exSearchStop();dock();exAction('ex-home');
    check(home&&exProfile.last.net===194000&&!campGold(),'估值提前结成金币');
    const item=p.bag.find(o=>o.key==='exBogAmbergris');
    check(item&&price(item)===188000,'医疗柜收获缺失');
    panel('merchant');focusItemInCursor(item);renderCargo()
   });
   await page.locator('[data-cmd="sell"]').click({timeout:4000});
   await page.evaluate(()=>{
    check(campGold()===188000,'珍宝未正确变现');
    leavePanel();shopIndex=0;panel('merchant')
   });
   await page.locator('[data-cmd="purchase"]').click({timeout:4000});
   await page.evaluate(()=>check(campGold()===170000&&saveGame({verify:true}),'购买回城卷轴'));
   await page.reload();
   info.balance=await page.evaluate(()=>{
    check(home&&campGold()===170000&&exProfile.last.net===194000&&exProfile.returned.includes('exBogAmbergris')&&
      p.bag.some(o=>o.kind==='return')&&!p.bag.some(o=>o.key==='exBogAmbergris'),'交易后读档状态');
    return campGold()
   })
  }
  return info
 },{headed:!smoke,seed:name==='free'?null:41305});
 if(smoke)console.log('M3',name,JSON.stringify(result))
}
for(const k of smoke?Object.keys(cases):[target])await open(k);
