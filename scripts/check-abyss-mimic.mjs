// 在 SDC-pages 运行，NODE_PATH 需包含 playwright-core。浏览器使用隔离存档，只加载本地文件。
import {createRequire} from 'node:module';
import {resolve,sep} from 'node:path';
import {strict as assert} from 'node:assert';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const browser=await chromium.launch({channel:process.env.SDC_BROWSER||'chrome'});
try{
 const root=resolve('docs'),origin='https://sdc-abyss.invalid',errors=[];
 const page=await browser.newPage();
 page.on('pageerror',e=>errors.push(e.stack));
 await page.route('**/*',route=>{
  const url=new URL(route.request().url()),path=resolve(root,url.pathname.slice(1));
  if(url.origin!==origin||!path.startsWith(root+sep))return route.abort();
  return route.fulfill({path})
 });
 await page.goto(origin+'/index.html');
 await page.evaluate(()=>{
  const check=(ok,msg)=>{if(!ok)throw Error(msg)};
  const tick=frames=>{for(let i=0;i<frames;i++)step(1/120)};
  let seed=941;
  Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  init();pendingStoryQueue=[];dialogueState=null;
  p.gear[0]=loot('sword',0);
  startAbyss();
  const rich=abyssMutators.find(m=>m.id==='rich');
  const pool=abyssMutators.splice(0,abyssMutators.length,rich);
  const paint=mimicArt;
  let drawn;
  mimicArt=e=>{drawn=e;paint(e)};
  for(const floor of [3,5]){
   abyssSpawnFloor(floor);
   const m=enemies.find(e=>e.type==='mimic');
   check(m&&enemies.some(e=>e.boss)===(floor===5),'第 '+floor+' 层怪物构成不符');
   // 模拟其他敌人已清空，宝箱怪从出场前到被击杀都应计入本层。
   for(const e of enemies)if(e!==m)e.alive=false;
   drawn=null;tick(24);render();
   check(!drawn&&!enemiesUp().includes(m),'宝箱怪提前出场');
   tick(12);render();
   check(drawn===m&&enemiesUp().includes(m),'出场后未绘制或无法选中宝箱怪，剩余延迟 '+m.delay);
   tick(90);
   check(!abyss.floorDone&&!modal,'宝箱怪存活时提前结算');
   // 每次追击前将角色放到近战距离，保留宝箱怪原始血量和逃跑逻辑。
   for(let i=0;i<60&&m.alive;i++){
    const pos=shorePoint(m.x-24,m.y,8);
    resetHero(pos.x,pos.y);
    if(!i)check(closest(p)===m,'无法锁定宝箱怪');
    press('light');tick(60);
    if(!i)check(m.hp<m.max&&m.flee>0,'轻击未使宝箱怪受伤逃跑')
   }
   tick(120);
   check(!m.alive&&modal==='abyssChoice'&&abyss.floorDone,'轻击收尾后未结算第 '+floor+' 层');
   el('panel').querySelector('[data-do="abyssNext"]').click();
   check(!modal&&abyss.floor===floor+1&&!abyss.floorDone,'第 '+floor+' 层无法继续下潜')
  }
  mimicArt=paint;
  abyssMutators.splice(0,abyssMutators.length,...pool);
  // 旧路线保证生成宝箱怪。v3 地图按种子布怪，用实际生成入口单独检验交互。
  init();exLegacy=true;startExpedition();
  const normal=enemies.find(e=>e.type==='mimic');
  check(normal&&enemiesUp().includes(normal),'普通远征宝箱怪未立即出场');
  damage(normal,1,0,0);
  const flee=normal.flee;
  enemyStep(normal,1/120);
  check(normal.alive&&normal.flee>0&&normal.flee<flee,'普通远征宝箱怪受击后未逃跑');
  init();exLegacy=false;
  exMapPrepare({size:'medium',form:'river',seed:340629});startExpedition();
  check(route.exMap?.version===3,'未进入常规 v3 地图');
  const anchor=enemies.find(e=>!e.boss&&!e.elite),wild=spawn('mimic',anchor.x,anchor.y);
  check(enemiesUp().includes(wild),'v3 宝箱怪未立即出场');
  damage(wild,1,0,0);
  const before=wild.flee;
  enemyStep(wild,1/120);
  check(wild.hp<wild.max&&wild.flee>0&&wild.flee<before,'v3 宝箱怪受击或逃跑异常');
  const goods=drops.length;
  defeat(wild);check(!wild.alive&&drops.length>goods,'v3 宝箱怪击杀后未掉落')
 });
 assert.deepEqual(errors,[]);
 console.log('深渊第 3、5 层出场、锁定、轻击、逃跑、结算与继续下潜正常，普通远征宝箱怪正常。')
}finally{await browser.close()}
