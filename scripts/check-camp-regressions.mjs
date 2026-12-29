// 从 SDC-pages 运行。NODE_PATH 需包含 playwright-core，--touch 使用横屏触控环境。
import {createRequire} from 'node:module';
import {resolve,sep} from 'node:path';
import {strict as assert} from 'node:assert';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const browser=await chromium.launch({channel:process.env.SDC_BROWSER||'chrome'});
try{
 const touch=process.argv.includes('--touch'),errors=[];
 const root=resolve('docs'),origin='https://sdc-camp.invalid';
 const page=await browser.newPage(touch?{viewport:{width:844,height:390},isMobile:true,hasTouch:true}:{viewport:{width:1280,height:720}});
 page.on('pageerror',e=>errors.push(e.stack));
 await page.route('**/*',route=>{
  const url=new URL(route.request().url()),path=resolve(root,url.pathname.slice(1));
  if(url.origin!==origin||!path.startsWith(root+sep))return route.abort();
  return route.fulfill({path})
 });
 await page.goto(origin+'/index.html');
 const sword=await page.evaluate(()=>{
  const check=(ok,msg)=>{if(!ok)throw Error(msg)};
  const tick=frames=>{for(let i=0;i<frames;i++)step(1/120)};
  const read=()=>localStorage.getItem(activeSaveKey());
  const fresh=()=>{init();check(!story.deathStorySeen&&!pendingStoryQueue.length,'新档误入阵亡剧情')};
  const buttonFor=(action,attr='do')=>el('panel').querySelector('[data-'+attr+'="'+action+'"]');
  const click=(action,attr='do')=>{
   const b=buttonFor(action,attr);
   check(b&&!b.disabled,modal+' 按钮不可用 '+action);b.click()
  };
  let seed=941;
  Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);

  // 保存过的武器丢失，护甲还在仓库。缺件应保留替补，其他槽仍要切换。
  for(const master of [false,true]){
   fresh();story.rebuilt.master=true;
   const old=loot('sword',0),armor=loot('mail',0),spare=p.bag.find(o=>o.key==='knife');
   saveLoadout(1);p.gear[0]=old;p.gear[1]=armor;saveLoadout(0);
   p.gear.fill(null);
   check(insert(armor,vault.items,VW,vaultRows())&&equip(spare),'配装准备失败');
   if(master){
    panel('master');click('mTab-presets');
    check(buttonFor('mLoadBD-0').closest('.npcCard').textContent.includes('缺少'),'宗师缺件提示缺失');
    click('mLoadBD-0')
   }else{
    panel('inventory');click('applyLoadout-0','cmd');
    check(el('feedback').textContent.includes('缺少'),'背包缺件提示缺失')
   }
   check(p.gear[0]===spare&&p.gear[1]===armor&&loadouts[0].ids[0]===old.id,'缺件时误卸替补、跳过护甲或覆盖原方案');
   check(![...p.bag,...vault.items].some(o=>o===spare||o===armor),'换装后物品重复');
   if(master){click('umPlan-1');click('mLoadBD-1')}else click('applyLoadout-1','cmd');
   check(!p.gear[0]&&[...p.bag,...vault.items].includes(spare),'方案主动留空未卸下武器')
  }

  // 使用可区分的时间，避免同一毫秒内连续点击造成假阴性。
  const write=()=>{
   const before=saveTime,now=Date.now;
   try{Date.now=()=>before+1000;click('save')}finally{Date.now=now}
   const saved=JSON.parse(read());
   check(saveTime>before&&saved.time===saveTime&&saved.home===home&&el('panel').textContent.includes('已保存'),'手动保存提示与实际写入不符')
  };
  fresh();el('pause').click();write();
  const setItem=Storage.prototype.setItem,previous=read(),before=saveTime;
  try{
   Storage.prototype.setItem=function(key,value){
    if(key===activeSaveKey())throw new DOMException('模拟满盘','QuotaExceededError');
    return setItem.call(this,key,value)
   };
   click('save');
   check(saveError&&read()===previous&&saveTime===before&&!el('panel').textContent.includes('进度已保存'),'写入失败仍显示成功或覆盖旧档')
  }finally{Storage.prototype.setItem=setItem}
  write();click('back');startExpedition();el('pause').click();click('pview-settings');
  click('uk-storage');
  check(!buttonFor('save')&&buttonFor('export')&&!buttonFor('export').disabled,'设置页的存档操作有误');
  click('pview-root');write();
  localStorage.setItem(BACKUP_KEY,read());
  for(const enter of [startAbyss,startBossRush]){
   fresh();enter();el('pause').click();
   const raw=read(),time=saveTime;
   for(const settings of [false,true]){
    if(settings){click('pview-settings');click('uk-storage')}
    const save=buttonFor('save');
    check((settings?!save:save?.disabled)&&el('panel').textContent.includes('无法保存'),enter.name+' 未禁用保存或未说明原因');
    check((LOCAL_ONLY_SAVES?!buttonFor('cloud'):buttonFor('cloud')?.disabled)&&
     (!settings||['export','import','undo'].every(k=>buttonFor(k).disabled)),'特殊挑战仍可生成无效存档或备份');
    if(save)save.click();
    check(saveGame()===false&&read()===raw&&saveTime===time&&!el('panel').textContent.includes('进度已保存'),enter.name+' 误写存档或误报成功')
   }
   click('pview-root');click('back');
   const quit=abyss?'quitabyss':'quitrush',scroll=p.bag.find(o=>o.kind==='return');
   readScroll(scroll);
   check(!recall&&buttonFor(quit)&&p.bag.includes(scroll),'挑战中卷轴绕过了结算流程');
   click('back');Object.assign(p,{x:route.entry.x-53,y:route.entry.y});useNearby();
   check(buttonFor(quit),'挑战中入口绕过了结算流程');click(quit);
   if(modal==='abyssEnd')click('back');
   el('pause').click();write()
  }

  const dialogue=code=>modal==='dialogue'&&dialogueState?.stage.code===code;
  const sceneGate=()=>{
   fresh();callResident(campResidents().find(a=>a.job==='gate'));
   check(dialogue('S1'),'场景门未触发序章');click('dlgSkip');click('depart');
   check(!home&&story.stage==='S2','首夜出征阶段错误')
  };
  const clearNight=()=>{
   const bosses=enemies.filter(e=>e.boss&&e.alive);
   check(bosses.length===4,'首夜未生成四王');
   for(const e of bosses){e.hp=1;damage(e,8,0,0,false,false,'light')}
   tick(240);
   check(modal==='win'&&finished&&chronicle.bossKills===4,'四王击败后未进入胜利面板');
   click('home');
   check(home&&!story.deathStorySeen&&!JSON.parse(read()).story.deathStorySeen&&!pendingStoryQueue.includes('S3B'),'胜利回营写入首死标记或排入引魂剧情');
   check(chronicle.clears===1&&chronicle.extracts===1&&chronicle.deaths===0&&chronicle.logs.length===1&&chronicle.logs[0].result==='clear','通关统计重复或结果错误')
  };
  // New expeditions count a return only once, even when no king was killed.
  sceneGate();
  check(exActive()&&exUseExit()&&trip.ex.exit?.kind==='entry','新远征入口不可用');
  exExitTick(exCfg('core').exitSeconds[0]);
  check(home&&modal==='summary'&&!chronicle.deaths&&chronicle.extracts===1&&!chronicle.clears&&exProfile.last.net===0,'新远征空撤误算收益或战绩');
  click('back');
  check(dialogue('S3A')&&!story.deathStorySeen,'新远征零杀撤离未进入凯旋剧情');

  // Existing saves without a departure snapshot use the original four-king flow.
  exLegacy=true;sceneGate();clearNight();
  check(dialogue('S3A'),'首夜胜利回营缺少凯旋疗伤');click('dlgSkip');
  check(dialogue('S4'),'凯旋后未揭示废墟');click('dlgSkip');
  check(story.stage==='S5'&&!pendingStoryQueue.length,'凯旋剧情未结束');
  startExpedition();p.inv=0;hurt(stat('hp')*10,0,enemies.find(e=>e.alive));
  check(home&&modal==='summary'&&chronicle.deaths===1,'首次阵亡未结算');click('back');
  check(dialogue('S3B')&&story.deathStorySeen,'胜利后首次阵亡未触发引魂');
  fresh();document.querySelector('[data-dock="gate"]').click();
  if(dialogue('S1'))click('dlgSkip');
  click('depart');clearNight();
  check(dialogue('S3A')&&decodeProgress(read()).story.stage==='S4','快捷出征胜利后未推进重建剧情');
  sceneGate();el('pause').click();click('retreat');click('retire');click('back');
  check(home&&dialogue('S3A')&&!story.deathStorySeen&&chronicle.extracts===1&&chronicle.clears===0,'入口撤离剧情或统计错误');

  exLegacy=false;
  function fillPacks(){
   p.bag.length=vault.items.length=0;
   for(const [items,w,h] of [[p.bag,BW,BH],[vault.items,VW,vaultRows()]]){
    for(let i=0;i<w*h/2;i++)check(insert(loot('knife'),items,w,h),'满仓布置失败');
    check(!locate(items,loot('coin'),w,h),'测试仓库未满')
   }
  }
  function cashout(){
   startAbyss();settleAbyssFloor();
   const weapon=loot('sword',4,1,2);
   abyss.pot={gold:100,dust:2,erodeCore:1,nightCore:0,items:[weapon]};
   panel('abyssChoice');click('abyssCashout');
   check(modal==='abyssEnd'&&home,'未进入深渊结算');return weapon
  }
  fresh();
  const money=campGold(),gear=cashout();
  check(abyssResult.keptItems[0].item.id===gear.id&&campGold()===money+100&&
   abyssResult.gold===100&&abyssResult.dust===2&&abyssResult.erodeCore===1&&
   !abyssResult.pending.length&&el('panel').textContent.includes('满额兑现'),'正常兑现结果不符');
  fresh();fillPacks();
  // 仓库有金币堆但没有空格，允许堆叠，其他奖励必须暂存。
  vault.items.shift();
  for(const key of ['coin','home'])check(insert(loot(key),vault.items,VW,vaultRows()),'堆叠准备失败');
  cashout();
  check(campGold()===101&&abyssResult.gold===100&&!abyssResult.dust&&!abyssResult.erodeCore&&
   vault.abyssPending.length===3&&!vault.abyssPending.some(o=>o.key==='coin'),'部分到账和待领不符');
  fresh();fillPacks();startAbyss();
  const unit=Econ.active?1000:1;
  abyss.pot={gold:101*unit,dust:17,erodeCore:2,nightCore:3,items:[loot('sword',4)]};
  endRun(false);
  const consolation=decodeProgress(read()).vault.abyssPending;
  check(consolation.length===2&&consolation.find(o=>o.key==='coin')?.count===30*unit&&
   consolation.find(o=>o.key==='dust')?.count===5&&abyssResult.lostGold===71*unit,'阵亡保底与丢失部分混淆');

  fresh();fillPacks();
  const weapon=cashout(),raw=read(),saved=decodeProgress(raw);
  check(!campGold()&&!abyssResult.gold&&!abyssResult.erodeCore&&!abyssResult.dust&&!abyssResult.keptItems.length,'满仓虚报入库');
  check(saved.vault.abyssPending.length===4&&el('panel').textContent.includes('待领取')&&
   !/满额兑现|全部存入/.test(el('panel').textContent),'满仓奖励遗漏或提示全部到账');
  saved.vault.abyssPending.push(saved.hero.bag[0]);
  let rejected=false;
  try{decodeProgress(JSON.stringify(saved))}catch{rejected=true}
  check(rejected,'读档允许待领奖励与现有物品重复');
  return {id:weapon.id,roll:weapon.origRollRatio,mods:weapon.mods}
 });
 await page.reload();
 await page.evaluate(()=>{
  if(!readyToSave||!home||vault.abyssPending?.length!==4)throw Error('重读后奖励丢失');
  panel('inventory');
  if(!el('feedback').textContent.includes('待领')||vault.abyssPending.length!==4)throw Error('仍然满仓时误领');
  p.bag.shift();leavePanel();panel('inventory');
  const saved=decodeProgress(localStorage.getItem(SAVE_KEY));
  if(campGold()!==100||p.bag.find(o=>o.key==='dust')?.count!==2||saved.vault.abyssPending.length!==2)throw Error('腾出两格后未分批发放');
 });
 await page.reload();
 await page.evaluate(()=>{
  if(vault.abyssPending?.length!==2)throw Error('分批领取没有保存');
  vault.items.splice(0,8);panel('vault');
  if(!el('feedback').textContent.includes('已补领')||vault.abyssPending.length)throw Error('仓库补领失败')
 });
 await page.reload();
 const actual=await page.evaluate(()=>{
  panel('vault');panel('inventory');
  const items=[...p.bag,...vault.items],total=key=>items.filter(o=>o.key===key).reduce((n,o)=>n+o.count,0);
  return {gold:campGold(),dust:total('dust'),cores:total('erodeCore'),swords:items.filter(o=>o.key==='sword').map(o=>({id:o.id,roll:o.origRollRatio,mods:o.mods})),pending:vault.abyssPending?.length||0}
 });
 assert.deepEqual(actual,{gold:100,dust:2,cores:1,swords:[sword],pending:0});
 assert.deepEqual(errors,[]);
 console.log((touch?'触控':'桌面')+' · 配装、手动保存、首夜回营、深渊兑现与跨读档补领回归检查通过。')
}finally{await browser.close()}
