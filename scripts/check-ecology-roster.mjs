// Run from SDC-pages with playwright-core on NODE_PATH. No live saves or network.
import { createRequire } from 'node:module';
import { resolve, sep } from 'node:path';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright-core');
const browser = await chromium.launch({ channel: process.env.SDC_BROWSER || 'chrome' });
try {
 const root = resolve('docs'), origin = 'https://sdc-encounters.invalid', errors = [];
 const page = await browser.newPage();
 page.on('pageerror', e => errors.push(e.stack));
 await page.route('**/*', route => {
  const url = new URL(route.request().url()), path = resolve(root,url.pathname.slice(1));
  if (url.origin !== origin || !path.startsWith(root+sep)) return route.abort();
  return route.fulfill({path});
 });
 await page.goto(origin+'/index.html');
 const result = await page.evaluate(samples => {
  const check = (ok,msg) => { if(!ok)throw Error(msg) };
  const rows=DB.all('enemy_spawn');
  check(rows.length===9,'缺少九境编队表');
  for(const r of rows){
   check(r.name===expedition.zones[r.zone][0],'区域索引错位 '+r.name);
   for(const keys of r.packsJson){
    check(keys.filter(k=>escortOnly(k)||k==='stitch').length<=1,'辅助重叠 '+keys);
    check(keys.filter(eliteType).length<=1,'精英超额 '+keys);
    for(const k of keys){
     const region=frontier[k]?.[0].includes(r.zone)??expedition.zones[r.zone].slice(5,8).includes(k);
     check(Object.hasOwn(F,k)&&region&&!bossType(k)&&k!=='mimic'&&!Object.hasOwn(constructs,k),'非法成员 '+r.name+' '+k)
    }
   }
  }
  let seed;
  Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const groups = dungeon => {
   const squads=new Map();
   for(const [i,e] of enemies.entries()){
    check(e.id===i&&!Object.hasOwn(constructs,e.type),'编号或造物异常 '+e.type);
    check(!frontier[e.type]||frontier[e.type][1]<=mode,'最低难度异常 '+e.type);
    if(!dungeon){
     check(safeFoot(e.x,e.y,min(e.r,11)),'落点不可走 '+e.type);
     check(range(e,route.entry)>=expedition.entryClearance,'侵入入口安全区 '+e.type+' '+range(e,route.entry));
     if(!e.boss&&e.type!=='mimic')check(regionalFighter(e.type,e.zone),'区域异常 '+e.type+' '+e.zone)
    }
    if(e.squadId==null){
     check(!escortOnly(e.type),'新增辅助落单 '+e.type);continue
    }
    check(!e.boss&&e.type!=='mimic'&&enemies[e.squadId]?.squadId===e.squadId,'非法小队号 '+e.type);
    if(!squads.has(e.squadId))squads.set(e.squadId,[]);
    squads.get(e.squadId).push(e)
   }
   for(const [id,members] of squads){
    check(members[0].id===id&&members.length>=2&&members.length<=3,'编队人数异常 '+id);
    check(members.filter(e=>escortOnly(e.type)||e.type==='stitch').length<=1,'同队多辅助');
    check(members.filter(e=>e.elite).length<=1,'同队多精英');
    check(members.every(e=>sameSquad(e,members[0])&&(dungeon||e.zone===members[0].zone)),'跨区混编');
    check(members.every(a=>members.every(b=>range(a,b)<=encounterRules.alertRadius)),'成员过于分散 '+id);
   }
   return squads
  };
  const reports=[];
  for(let md=0;md<3;md++){
   let nodes=0,teams=0,opening=0,members=0,total=0,reserves=0,hunts=0;
   const seen=new Set(),districts=new Set();
   for(let n=0;n<samples;n++){
    seed=4101+1009*n;
    init();pendingStoryQueue=[];dialogueState=null;leavePanel();
    // Replay the legacy 4-king topology. New variable rosters are exercised in check-expedition-map.
    exLegacy=true;modeChoice=md;unlockedWorldTier=worldTierChoice=n%3;
    startExpedition();
    const arms=route.arms.length,base=23+6*arms+route.links.length,
     extra=Math.min(19+5*arms,Math.ceil(base*modes[md].extra)),mimics=md?2:1;
    const ctx='难度 '+md+' 样本 '+n+' ';
    check(enemies.length===base+extra+mimics,ctx+'数量不符');
    check(enemies.filter(e=>e.boss).length===4&&enemies.filter(e=>e.type==='mimic').length===mimics,ctx+'首领或宝箱怪异常');
    check(enemies.slice(0,base).filter(e=>e.elite).length===arms+route.links.length,ctx+'精英数量不符');
    let squads;
    try { squads=groups(false) } catch(e) { throw Error(ctx+e.message) }
    nodes+=11+2*arms+(arms-3);teams+=squads.size;
    opening+=Number(squads.has(0));
    total+=enemies.length-4-mimics;
    for(const group of squads.values()){
     members+=group.length;districts.add(group[0].zone);
     reserves+=group.filter(e=>e.id>=base).length;
     if(['knight','hound','trapper'].every(k=>group.some(e=>e.type===k)))hunts++;
     for(const e of group)seen.add(e.type)
    }
    if(n===0){
     const expected=enemies.map(e=>e.squadId),raw=JSON.stringify(snapshot());
     restoreProgress(decodeProgress(raw));
     check(enemies.every((e,i)=>e.squadId===expected[i]),ctx+'重载重组');
     const legacy=JSON.parse(raw);
     for(const e of legacy.level.enemies)delete e.squadId;
     restoreProgress(decodeProgress(JSON.stringify(legacy)));
     check(enemies.every(e=>e.squadId==null),ctx+'旧图被补刷')
    }
   }
   check(teams/nodes>.5&&opening/samples>.8&&districts.size===9,'编队覆盖不足 '+md+' '+[teams,nodes,opening,districts.size]);
   check(seen.has('standardBearer')&&seen.has('lampHealer')===!!md&&seen.has('oathStatue')===!!md,'新怪出场不符 '+md);
   check(md?reserves>0:reserves===0,'增量怪入队异常 '+md);
   if(md&&samples>=12)check(hunts>0,'未见卫士加入围猎阵 '+md);
   reports.push({mode:modes[md].name,samples,opening,teams,nodes,ratio:+(teams/nodes).toFixed(3),members,total,memberRatio:+(members/total).toFixed(3),reserves,hunts})
  }
  for(let md=0;md<3;md++){
   init();pendingStoryQueue=[];dialogueState=null;leavePanel();
   exLegacy=true;modeChoice=md;unlockedWorldTier=worldTierChoice=2;covenantChoice=['eliteSwarm'];
   startExpedition();groups(false);
   const base=23+6*route.arms.length+route.links.length;
   const regular=enemies.slice(0,base).filter(e=>!e.elite&&!e.boss).length;
   check(enemies.length===base+Math.min(regular,Math.ceil(base*modes[md].extra))+(md?2:1),'精英潮契约额外增员')
  }
  init();pendingStoryQueue=[];dialogueState=null;startAbyss();
  const all=abyssMutators.slice();
  let floors=0;
  for(const mutator of all){
   abyssMutators.splice(0,abyssMutators.length,mutator);
   for(let fl=1;fl<=20;fl++){
    abyssSpawnFloor(fl);floors++;
    const squads=groups(true),boss=fl%5===0,extra=fl>=3&&mutator.id==='rich'?1:0;
    const count=boss?(fl>=10?2:1):3+Math.min(5,Math.floor(fl/2));
    const elite=boss?+(fl>=10):fl>=2?Math.min(2,Math.floor(fl/3)+(fl>=3&&mutator.id==='eliteWave'?1:0)):0;
    check(enemies.length===count+extra&&enemies.filter(e=>e.elite).length===elite+extra,'深渊预算异常 '+fl);
    check(enemies.filter(e=>e.boss).length===+boss&&enemies.filter(e=>e.type==='mimic').length===extra,'深渊特殊单位异常 '+fl);
    check(boss?squads.size===0:enemies.every(e=>e.type==='mimic'||e.squadId!=null),'深渊队伍异常 '+fl)
   }
  }
  return {reports,floors}
 },Number(process.env.SDC_ROSTER_SAMPLES||12));
 assert.deepEqual(errors,[]);
 console.table(result.reports);
 console.log('深渊异变与层数交叉检查',result.floors,'层');
} finally { await browser.close() }
