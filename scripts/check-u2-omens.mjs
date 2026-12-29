// U2-O. All actions run against a temporary, fully intercepted beta browser profile.
// SDC_BROWSER=msedge node scripts/check-u2-omens.mjs [--capture=directory]
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {economyTest} from './economy-fixture.mjs';

const out=process.argv.find(a=>a.startsWith('--capture='))?.slice(10);
if(out)await mkdir(out,{recursive:true});

for(const device of ['desktop','touch','small']){
 const touch=device!=='desktop';
 await economyTest(async(page,origin)=>{
  const unexpected=[],box=page.locator('#panel');
  page.setDefaultTimeout(7000);
  page.on('request',r=>{
   const u=new URL(r.url());
   if(!['data:','blob:'].includes(u.protocol)&&(u.origin!==origin||r.method()!=='GET'||/supabase|config\.json/i.test(u.pathname)))unexpected.push(u.pathname)
  });
  if(device==='small')await page.setViewportSize({width:667,height:320});
  await page.reload();
  const click=node=>touch?node.tap():node.click();
  const btn=cmd=>box.locator('[data-do="'+cmd+'"]:visible');
  const hit=cmd=>click(btn(cmd));
  const marked=async cmd=>assert.equal(await btn(cmd).getAttribute('aria-pressed'),'true',device+' '+cmd);
  const modalIs=async key=>assert.equal(await page.evaluate(()=>modal),key);
  const status=()=>page.evaluate(()=>[p.gold,vaultGold(),services.divination]);
  const visit=()=>page.evaluate(()=>callResident(campResidents().find(n=>n.job==='astrologer')));
  const pad=(...keys)=>page.evaluate(keys=>{
   const g={index:0,connected:true,buttons:Array.from({length:18},()=>({pressed:false})),axes:[0,0,0,0]};
   Object.defineProperty(navigator,'getGamepads',{value:()=>[g],configurable:true});
   let time=performance.now();gpState.nextProbe=0;pollGamepad(time);
   const result=[];
   for(const key of keys){
    for(const down of [true,false]){g.buttons[key].pressed=down;pollGamepad(time+=80)}
    result.push([modal,document.activeElement.dataset.do])
   }
   delete navigator.getGamepads;gpState.nextProbe=0;pollGamepad(time+100);
   return result
  },keys);
  const checkPage=async name=>{
   const issues=await box.evaluate(panel=>{
    const rect=panel.getBoundingClientRect(),bad=[];
    if(!panel.matches('.uo.uo-astrologer')||!home||modal!=='astrologer')bad.push('wrong page');
    if(!rect.width||rect.left< -1||rect.top< -1||rect.right>innerWidth+1||rect.bottom>innerHeight+1)bad.push('bounds');
    if(!LOCAL_ONLY_SAVES||activeSaveKey()!=='emberWatch.camp.v22.beta'||window.sdcCloud||document.querySelector('#cloudBody,[data-do=cloud],[data-do=github]'))bad.push('online');
    if(/undefined|NaN|\[object Object\]/.test(panel.innerText))bad.push('invalid text');
    for(const node of [panel,...panel.querySelectorAll('header,aside,nav,main,section,article,footer,button,p')]){
     if(!node.clientWidth||!node.clientHeight)continue;
     const label=node.dataset.do||node.className||node.tagName;
     if(node.scrollWidth>node.clientWidth+2)bad.push([label,'width',node.clientWidth,node.scrollWidth]);
     if(node.scrollHeight>node.clientHeight+3&&(node===panel||!/auto|scroll/.test(getComputedStyle(node).overflowY)))bad.push([label,'height',node.clientHeight,node.scrollHeight]);
     if(!node.matches('button:enabled'))continue;
     const r=node.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
     let clipped=false;
     for(let p=node.parentElement;p!==panel;p=p.parentElement){
      if(!/scroll|auto/.test(getComputedStyle(p).overflowY))continue;
      const b=p.getBoundingClientRect();if(y<b.top||y>b.bottom){clipped=true;break}
     }
     if(!clipped&&!node.contains(document.elementFromPoint(x,y)))bad.push([label,'covered'])
    }
    return bad
   });
   if(out&&name)await page.screenshot({path:join(out,device+'-omen-'+name+'.png'),animations:'disabled'});
   assert.deepEqual(issues,[],device+' '+name+' '+JSON.stringify(issues))
  };

  // The first draw is free. Do not assume a reroll must be a different sign.
  const pool=await page.evaluate(()=>{
   empty();story.stage='S8';for(const k of REBUILD_KEYS)story.rebuilt[k]=true;
   check(Econ.gold(35)===35000,'fee drift');
   check(insert(loot('coin',0,13000))&&insert(loot('coin',0,26000),vault.items,VW,vaultRows()),'funding');
   worldBubbles=[];updateRadar();render();hud();
   return DB.all('divination_pool').map(({code,name,statKey,val,desc})=>({code,name,statKey,val,desc}))
  });
  assert.equal(pool.length,6);
  await click(page.locator('[data-dock=services]'));
  await click(page.locator('#u2Services [data-service=astrologer]'));
  await marked('uo-stars');await checkPage('free');
  assert.deepEqual(await status(),[13000,26000,null]);
  assert.match(await btn('astroRoll').innerText(),/免费/);
  await hit('astroRoll');await checkPage('drawn');
  const first=await status();
  assert.deepEqual(first.slice(0,2),[13000,26000]);
  assert.ok(pool.some(t=>t.code===first[2].code));
  assert.deepEqual(first[2],pool.find(t=>t.code===first[2].code));
  assert.ok((await box.innerText()).includes(first[2].name));
  assert.equal(await btn('astroRoll').count(),0);
  assert.match(await box.innerText(),/35,000/);

  // Reviewing a replacement must not change the draw or consume gold.
  await hit('uo-redraw');await checkPage('confirm');
  assert.deepEqual(await status(),first);
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.do),'uo-cancel');
  if(touch)await hit('uo-cancel');
  else{
   const trace=await pad(15,14,1);
   assert.deepEqual(trace.slice(0,2),[['astrologer','astroRoll'],['astrologer','uo-cancel']]);
   await modalIs('astrologer')
  }
  assert.deepEqual(await status(),first);
  await hit('uo-redraw');await page.keyboard.press('Escape');
  await modalIs('astrologer');assert.deepEqual(await status(),first);

  // A mode shortcut enters settings. Only the altar can launch the run.
  await hit('uo-world');await marked('uo-world');await checkPage('world');
  assert.ok(await box.evaluate(el=>worldTiers.every(t=>el.innerText.includes(t.name))&&
   covenantDefs.every(c=>el.innerText.includes(c.name)&&el.innerText.includes(c.desc))));
  for(const [name,start] of [['expedition','depart'],['abyss','abyssStart'],['rush','bossrush']]){
   await hit('astroGo-'+name);await marked('monolith-'+name);
   assert.deepEqual(await page.evaluate(()=>[gateTab,home,!!abyss,!!bossRush,chronicle.runs]),[name,true,false,false,0]);
   assert.equal(await btn(start).count(),1);
   if(touch)await hit('back');else await page.keyboard.press('Escape');
   await modalIs('astrologer');await marked('uo-world');assert.deepEqual(await status(),first)
  }
  await hit('uo-stars');await hit('back');await modalIs('u2Services');
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.service),'astrologer');
  await click(page.locator('#u2Services [data-close]'));await modalIs('');

  await visit();await marked('uo-stars');
  if(!touch){
   const trace=await pad(13,2,3,2,15,0);
   assert.deepEqual(trace.map(([,cmd])=>cmd),['uo-world','uo-stars','uo-world','uo-stars','uo-redraw','uo-cancel']);
   await pad(15,0)
  }else{await hit('uo-redraw');await hit('astroRoll')}
  const second=await status();
  assert.deepEqual(second.slice(0,2),[0,4000]);
  assert.ok(pool.some(t=>t.code===second[2].code));
  assert.deepEqual(second[2],pool.find(t=>t.code===second[2].code));
  assert.ok((await box.innerText()).includes(second[2].name));
  assert.equal(await btn('astroRoll').count(),0);
  assert.ok(await btn('uo-redraw').isDisabled());await checkPage('short');
  await hit('back');await modalIs('');
  // Rely on the original draw's save, without an extra test-only save.
  await page.reload();await page.waitForSelector('#game.inCamp #campDock');
  assert.deepEqual(await status(),second);
  for(const sign of pool){
   await page.evaluate(sign=>{services.divination=sign},sign);
   await visit();await marked('uo-stars');await checkPage(sign.statKey==='luck'?'treasure':'');
   const text=await box.innerText();
   assert.ok(text.includes(sign.name));
   assert.ok(text.includes(sign.desc.replace(/^本次远征\/深渊/,'')));
   if(sign.statKey==='luck')assert.match(text,/未计入掉落/);
   if(sign.statKey==='gold')assert.match(text,/不影响深渊奖池/);
   await hit('back')
  }
  if(!touch){
   // With exactly the fee, the final pool entry can still land twice.
   // A second click on the detached confirmation must never charge again.
   const repeated=await page.evaluate(()=>{
    empty();const cost=Econ.gold(35),rows=DB.all('divination_pool');
    check(insert(loot('coin',0,cost)),'exact cost');
    story.stage='S8';for(const k of REBUILD_KEYS)story.rebuilt[k]=true;
    panel('astrologer');
    const act=k=>el('panel').querySelector('[data-do="'+k+'"]:enabled'),random=Math.random;
    try{
     Math.random=()=>.999;
     act('astroRoll').click();
     const first=services.divination.code;
     act('uo-redraw').click();
     const confirm=act('astroRoll');
     confirm.click();confirm.click();
     return [first,services.divination.code,rows[rows.length-1].code,campGold(),!!act('uo-redraw')]
    }finally{Math.random=random}
   });
   assert.deepEqual(repeated,[repeated[2],repeated[2],repeated[2],0,false]);
   await verifyChallengeRules(page)
  }
  assert.deepEqual(unexpected,[]);
  console.log('U2-O omens',device,'free, cancel, paid, low funds, six signs, three routes and reload passed')
 },{touch})
}

// Confirm the existing 3518 scope. A challenge uses combat signs without
// clearing them. Ordinary expedition settlement clears the current draw.
async function verifyChallengeRules(page){
 const result=await page.evaluate(()=>{
  empty();story.stage='S8';for(const k of REBUILD_KEYS)story.rebuilt[k]=true;
  function stats(){
   const set=k=>services.divination=DB.all('divination_pool').find(x=>x.statKey===k);
   const read=k=>k==='luck'?calcLuckState().effectiveLuck:stat(k),values={};
   for(const k of ['power','armor','crit','cd','luck']){
    services.divination=null;const base=read(k);set(k);values[k]=[base,read(k)]
   }
   // Same random draw as in the 3518 baseline. The abyss skips spoils().
   const dropsWithSign=k=>{
    const random=Math.random,i=drops.length;
    if(k)set(k);else services.divination=null;
    try{
     Math.random=()=>.96;
     spoils({boss:!!bossRush,zone:0,x:p.x,y:p.y});
     return drops.slice(i).filter(d=>d.k==='coin').reduce((s,d)=>s+d.value,0)
    }finally{Math.random=random;drops.length=i}
   };
   if(!home)values.gold=[dropsWithSign(),dropsWithSign('gold')];
   set('power');return values
  }
  const retained=()=>home&&services.divination?.code==='star_blade';
  const campStats=stats();startBossRush();const rush=stats();exitBossRush();const keepRush=retained();
  leavePanel();startAbyss();const deep=stats();exitAbyss();const keepDeep=retained();
  leavePanel();exMapPrepare({size:'small',form:'river',seed:340651});startExpedition();
  const expedition=stats();lastHit='狼王';p.hp=0;endRun(false);
  return {campStats,rush,deep,expedition,keepRush,keepDeep,cleared:home&&services.divination===null}
 });
 for(const values of Object.values(result.campStats))assert.equal(values[0],values[1]);
 for(const [area,gold] of Object.entries({rush:[99000,117000],deep:[0,0],expedition:[9000,11000]})){
  assert.deepEqual(result[area],{power:[20,21.6],armor:[0,.07],crit:[.12,.19],cd:[1,.92],luck:[1,1],gold},area)
 }
 assert.ok(result.keepRush&&result.keepDeep&&result.cleared)
}
