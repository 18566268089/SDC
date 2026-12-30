// U2-G. Exercise the actual doors, planning and assignment actions in a disposable game.
// SDC_BROWSER=msedge node scripts/check-u2-gate.mjs [--capture=directory]
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {economyTest} from './economy-fixture.mjs';

const capture=process.argv.find(a=>a.startsWith('--capture='))?.slice(10);
if(capture)await mkdir(capture,{recursive:true});

for(const touch of [false,true])await economyTest(async page=>{
 const device=touch?'touch':'desktop',pane=page.locator('#panel');
 page.setDefaultTimeout(6500);
 const hit=b=>touch?b.tap():b.click();
 const button=cmd=>pane.locator('[data-do="'+cmd+'"]:visible');
 const press=cmd=>hit(button(cmd).last());
 const esc=()=>page.keyboard.press('Escape');
 const back=(cmd='back')=>touch?press(cmd):esc();
 const dock=key=>hit(page.locator('[data-dock="'+key+'"]'));
 const service=key=>hit(page.locator('#u2Services [data-service="'+key+'"]'));
 const order=code=>press('ugOrder-'+code);
 const pick=()=>page.evaluate(()=>exProfile.cargo.pick||'');
 const view=async expected=>assert.equal(await page.evaluate(()=>modal),expected,device+' → '+expected);
 const inventory=()=>page.evaluate(()=>JSON.stringify([p.bag,p.gear,vault,safe,campGold(),serial,chronicle.runs]));
 const marked=async cmd=>assert.equal(await button(cmd).getAttribute('aria-pressed'),'true',cmd);
 const map=()=>page.evaluate(()=>{
  const m=exMapPreview();
  return {version:m.version,seed:m.seed,mapId:m.mapId,form:m.form,size:m.size,prefer:m.prefer,entry:m.entryIndex,
   zones:m.zones.slice(),survey:m.survey.z,entries:m.entries.map(q=>[q.x,q.y,q.z]),exits:m.exits.map(q=>[q.x,q.y,q.z])}
 });
 const gate=async (tab,launch)=>{
  assert.deepEqual(await page.evaluate(()=>[home,gateTab,!!abyss,!!bossRush]),[true,tab,false,false]);
  await marked('monolith-'+tab);
  assert.equal(await pane.locator('[data-do^="monolith-"]:visible').count(),3);
  const departures=await pane.locator('[data-do=depart]:visible,[data-do=abyssStart]:visible,[data-do=bossrush]:visible')
   .evaluateAll(nodes=>nodes.map(n=>n.dataset.do));
  assert.deepEqual(departures,[launch],device+' '+tab+' should have exactly one departure command')
 };
 const inspect=async name=>{
  assert.equal(await page.evaluate(()=>home),true,name+' left camp');
  const failures=await pane.evaluate(async panel=>{
   await Promise.all(panel.getAnimations().filter(a=>a.effect.getTiming().iterations===1).map(a=>a.finished));
   const r=panel.getBoundingClientRect(),bad=[];
   const banner=panel.querySelector('.ug-banner');
   if(banner){
    const img=new Image(),url=getComputedStyle(banner).backgroundImage.match(/url\("([^"]+)"\)/)?.[1];
    if(!url?.includes('/gate/'+gateTab+'.webp'))bad.push(['banner',url]);
    else{
     img.src=url;await img.decode();
     if(img.naturalWidth!==216||img.naturalHeight!==80)bad.push(['size',img.naturalWidth,img.naturalHeight])
    }
   }
   if(r.left< -1||r.top< -1||r.right>innerWidth+1||r.bottom>innerHeight+1)bad.push(['bounds',r.toJSON()]);
   if(panel.scrollHeight>panel.clientHeight+3)bad.push(['page scroll',panel.clientHeight,panel.scrollHeight]);
   for(const el of [panel,...panel.querySelectorAll('button,.expeditionPlan,.ugo-detail')]){
    if(!el.clientWidth||!el.clientHeight)continue;
    if(el.scrollWidth>el.clientWidth+3)bad.push([el.dataset.do||el.className,'width',el.clientWidth,el.scrollWidth]);
    if(el.tagName==='BUTTON'&&el.scrollHeight>el.clientHeight+3)bad.push([el.dataset.do,'height',el.clientHeight,el.scrollHeight])
   }
   if(/undefined|NaN|\[object Object\]/.test(panel.innerText))bad.push(['invalid text']);
   return bad
  });
  if(capture)await page.screenshot({path:join(capture,device+'-'+name+'.png'),animations:'disabled'});
  assert.deepEqual(failures,[],device+' '+name+' '+JSON.stringify(failures))
 };
 const fresh=()=>page.evaluate(()=>{
  empty();worldBubbles=[];readyToSave=true;
  exMapPrepare({mapId:'citadels',seed:340803,form:'lake',bonus:true});
  updateRadar();render();hud()
 });

 // A new camp should never be able to select a locked world tier.
 await fresh();
 if(touch)await dock('gate');else await page.keyboard.press('Tab');
 await gate('expedition','depart');
 assert.ok(await button('wt-1').isDisabled()&&await button('wt-2').isDisabled());
 assert.equal(await pane.locator('[data-do^="cov-"]:visible').count(),0);
 assert.match(await pane.innerText(),/原路返回/);
 assert.ok((await pane.innerText()).includes(await page.evaluate(()=>exRiskText('warning'))));
 await inspect('altar');
 const quote=pane.locator('.exRiskQuote summary');
 assert.equal(await quote.textContent(),await page.evaluate(()=>exRiskPreview()));
 await hit(quote);
 assert.ok(await pane.locator('.exRiskQuote[open] small').isVisible());
 await hit(quote);
 if(!touch){
  await page.keyboard.press('r');assert.ok(await pane.locator('.exRiskQuote[open]').count());
  await esc();await view('gate');assert.equal(await pane.locator('.exRiskQuote[open]').count(),0)
 }
 await press('mode-1');await marked('mode-1');
 assert.match(await pane.innerText(),/不可原路返回|禁止原路返回|不能原路返回/);
 await back();await view('');

 // Sample progress only. Use the game's tier, contract and checkpoint rules.
 await page.evaluate(()=>{
  unlockedWorldTier=2;chronicle.abyssBest=150;abyssStartFloor=999;camp.abyssAltar=2;
  story.stage='S8';for(const k of REBUILD_KEYS)story.rebuilt[k]=true;
  updateRadar();render();hud()
 });
 const original=await inventory();
 await dock('gate');await press('wt-2');await marked('wt-2');
 const covenants=await page.evaluate(()=>covenantDefs.map(c=>c.id));
 assert.equal(await pane.locator('[data-do^="cov-"]:visible').count(),covenants.length);
 await press('cov-dryFlask');await marked('cov-dryFlask');await press('cov-bossFury');
 assert.equal(await pane.locator('.ug-settings').evaluate(n=>n.scrollTop),0);
 await inspect('covenants');
 await press('wt-1');assert.equal(await pane.locator('[data-do^="cov-"]:visible').count(),0);
 await press('wt-2');await marked('cov-dryFlask');
 await press('monolith-abyss');await gate('abyss','abyssStart');
 assert.equal(await page.evaluate(()=>abyssStartFloor),151);
 await press('abyssCp-151');await marked('abyssCp-151');
 assert.ok(await button('abyssCp-151').evaluate(n=>{
  const b=n.getBoundingClientRect(),list=n.parentElement.getBoundingClientRect();
  return b.top>=list.top-1&&b.bottom<=list.bottom+1
 }),'last checkpoint not visible after selection');
 await press('abyssCp-6');await marked('abyssCp-6');
 assert.match(await pane.innerText(),/奖池/);
 assert.match(await pane.innerText(),/保存/);
 await inspect('abyss');
 await back();await view('');await dock('gate');
 await gate('abyss','abyssStart');await marked('abyssCp-6');
 await press('monolith-rush');await gate('rush','bossrush');
 assert.match(await pane.innerText(),/保存/);
 assert.match(await pane.innerText(),/无损/);
 assert.equal(await pane.locator('[data-do^="cov-"]:visible').count(),0);
 await inspect('rush');
 await press('monolith-expedition');await marked('wt-2');await marked('mode-1');
 assert.equal(await inventory(),original);

 // Open from the altar itself. Preview all issuers without accepting.
 await press('exCargo-open');await view('exOrders');
 assert.match(await button('exCargo-back').innerText(),/返回圣坛/);
 assert.equal(await pick(),'');
 for(const code of ['relic','forge','survey','ore']){
  await order(code);await marked('ugOrder-'+code);
  assert.equal(await pick(),'');
  const target=await page.evaluate(k=>exCargoTarget(k,exCargoZone(k,exMapPreview())),code);
  assert.equal(await pane.locator('.ugo-mission h3').textContent(),target);
  assert.ok(await button('exCargo-order-'+code).isEnabled());
  assert.equal(await pane.locator('.ugo-action:visible').count(),1)
 }
 await inspect('orders');
 await press('exCargo-order-ore');assert.equal(await pick(),'ore');
 await press('exCargo-order-ore');assert.equal(await pick(),'');
 await back('exCargo-back');await gate('expedition','depart');
 await press('exmap-open');assert.ok(await pane.locator('.expeditionPlan').isVisible());
 assert.match(await pane.innerText(),/固定出口/);
 assert.equal(await pane.locator('.ug-tcard[aria-pressed=true]').count(),1);
 await marked('exmap-theater-citadels');
 assert.equal(await pane.locator('[data-do^="exmap-size-"],[data-do^="exmap-prefer-"]').count(),0);
 assert.equal(await pane.locator('[data-do^="exmap-intel-"]').count(),0,'unapproved paid intel');
 await press('exmap-theater-crossing');await marked('exmap-theater-crossing');
 assert.equal((await map()).size,'small');
 if(!touch){
  // Keyboard and controller navigation must select a card without launching the trip.
  await page.evaluate(()=>U2UI.focus(document.querySelector('[data-do="exmap-theater-crossing"]')));
  await page.keyboard.press('ArrowRight');await page.keyboard.press('Enter');
  await marked('exmap-theater-catacombs');
  assert.equal((await map()).form,'dungeon');
  const result=await page.evaluate(()=>{
   const pad={connected:true,index:0,buttons:Array.from({length:18},()=>({pressed:false})),axes:[0,0]};
   Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]});
   let now=performance.now();gpState.nextProbe=0;
   try{
    for(const code of [13,0]){
     pad.buttons[code].pressed=true;pollGamepad(now+=40);pad.buttons[code].pressed=false;pollGamepad(now+=40)
    }
    return [home,exMapPreview().mapId,gpState.focusEl?.dataset.do]
   }finally{delete navigator.getGamepads;gpState.nextProbe=0;pollGamepad(now+100)}
  });
  assert.deepEqual(result,[true,'basin','exmap-theater-basin'])
 }else await press('exmap-theater-basin');
 await marked('exmap-theater-basin');
 const target=await map();
 assert.equal(target.mapId,'basin');assert.ok([3,4,6].every(z=>target.zones.includes(z)));
 await press('exmap-entry-1');assert.deepEqual(await map(),{...target,entry:1});
 const reports=await page.evaluate(()=>{
  const m=exMapPreview();
  return m.entries.map(q=>exMapIntelligence(m,q.z))
 });
 for(const [i,{loot,risk}] of reports.entries()){
  const words=await button('exmap-entry-'+i).innerText();
  assert.ok(words.includes(loot)&&words.includes(risk),'entry #'+i+' intelligence');
 }
 await inspect('plan');
 await press('ugZoom');assert.equal(await button('depart').count(),0);
 if(!touch){
  await page.keyboard.press('r');
  assert.equal(await pane.locator('.exRiskQuote[open]').count(),0)
 }
 await inspect('zoom');await back('ugZoom');
 assert.deepEqual(await map(),{...target,entry:1});
 await press('exCargo-open');await order('survey');await press('exCargo-order-survey');
 assert.match(await button('exCargo-back').innerText(),/返回规划/);
 assert.equal(await pick(),'survey');await inspect('accepted');
 await press('exCargo-back');await view('gate');
 assert.ok(await pane.locator('.expeditionPlan').isVisible());
 assert.deepEqual(await map(),{...target,entry:1});
 await press('exmap-river');await press('exmap-entry-2');
 const river=await map();assert.equal(river.version,2);assert.equal(river.entry,2);
 assert.equal(await pick(),'survey');
 await inspect('river');
 await press('exmap-theater-citadels');await marked('exmap-theater-citadels');
 const restored=await map();
 assert.equal(restored.mapId,'citadels');assert.equal(restored.size,'large');assert.equal(restored.seed,target.seed);
 await back('exmap-close');await gate('expedition','depart');
 await back();await view('');
 assert.equal(await inventory(),original,'browsing consumed inventory or started a trip');

 // The bounty board and service directory have their own return paths.
 await dock('services');await service('board');await view('board');
 await press('exCargo-open');await order('survey');
 assert.match(await button('exCargo-back').innerText(),/返回悬赏板/);
 assert.equal(await pick(),'survey');await press('exCargo-order-survey');
 assert.equal(await pick(),'');
 await press('exCargo-back');await view('board');
 await esc();await view('u2Services');
 const reward=await page.evaluate(()=>{
  const [code,,,value,key,n]=exCargoOrder('ore');
  exProfile.cargo.pending={code,gold:Econ.gold(value),key,n};
  return {before:campGold(),gold:Econ.gold(value),key,n}
 });
 await service('exOrders');await view('exOrders');
 assert.match(await button('exCargo-back').innerText(),/返回营地服务/);
 assert.ok(await button('exCargo-claim').isEnabled());await inspect('claim');
 await order('forge');assert.ok(await pane.locator('.ugo-action:visible').isDisabled());
 await order('ore');await press('exCargo-claim');
 assert.deepEqual(await page.evaluate(key=>[
  !!exProfile.cargo.pending,campGold(),[...p.bag,...vault.items].filter(o=>o.key===key).reduce((s,o)=>s+o.count,0)
 ],reward.key),[false,reward.before+reward.gold,reward.n]);
 assert.equal(await button('exCargo-claim').count(),0);
 await back('exCargo-back');await view('u2Services');
 assert.equal(await page.evaluate(()=>document.activeElement.dataset.service),'exOrders');
 await service('astrologer');await view('astrologer');
 await press('astroGo-abyss');await gate('abyss','abyssStart');
 await back();await view('astrologer');
 await esc();await view('u2Services');await esc();await view('');

 // Only the respective launch control starts a run. Challenges suspend saves
 // and must not inherit the expedition's optional covenants.
 await dock('gate');await press('monolith-rush');await press('bossrush');
 assert.deepEqual(await page.evaluate(()=>[
  home,bossRush?.roster.length,bossRush?.wt,bossRush?.mode,saveSuspended(),activeCovenants
 ]),[false,4,2,1,true,[]]);
 await fresh();
 await page.evaluate(()=>{chronicle.abyssBest=10});
 await dock('gate');await press('monolith-abyss');await press('abyssCp-6');await press('abyssStart');
 assert.deepEqual(await page.evaluate(()=>[
  home,abyss?.startFloor,abyss?.floor,saveSuspended(),activeCovenants
 ]),[false,6,6,true,[]]);

 // Start on the final reviewed route after revisiting the issuer and switching entry.
 await fresh();
 await page.evaluate(()=>{unlockedWorldTier=2});
 await dock('gate');await press('monolith-expedition');await press('wt-2');await press('mode-1');
 await press('cov-bossFury');await press('exmap-open');
 await press('exmap-theater-ridge');
 await press('exCargo-open');await order('survey');await press('exCargo-order-survey');
 await press('exCargo-back');await press('exmap-entry-2');
 const plan=await map();
 assert.equal(plan.mapId,'ridge');assert.equal(plan.entry,2);
 assert.match(await button('depart').innerText(),/赤焰矿岭.*入口\s*3/s);
 await press('depart');
 const actual=await page.evaluate(()=>({
  playing:!home&&!!exActive(),mode,worldTier,contracts:activeCovenants,
  mapId:route?.exMap?.mapId,form:route?.exMap?.form,entry:route?.exMap?.entryIndex,seed:route?.exMap?.seed,order:trip.ex?.cargo?.code,
  bound:trip.ex?.cargo?.bound,zone:trip.ex?.cargo?.zone,suspended:saveSuspended()
 }));
 assert.deepEqual(actual,{playing:true,mode:1,worldTier:2,contracts:['bossFury'],
  mapId:plan.mapId,form:plan.form,entry:plan.entry,seed:plan.seed,order:'survey',bound:true,zone:plan.survey,suspended:false});
 console.log('U2-G',device,{altar:true,orders:true,checkpoints:31,river:river.seed,actual})
},{touch});
