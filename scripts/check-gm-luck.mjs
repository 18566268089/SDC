// Run from SDC-pages with playwright-core on NODE_PATH. No network or player saves.
import {createRequire} from 'node:module';
import {strict as assert} from 'node:assert';
import {resolve,sep} from 'node:path';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const browser=await chromium.launch({channel:process.env.SDC_BROWSER||'chrome',headless:true});
const errors=[],root=resolve('docs'),origin='https://sdc-test.invalid';
async function openGM(touch=false){
 const page=await browser.newPage({viewport:touch?{width:844,height:390}:{width:1280,height:720},hasTouch:touch,isMobile:touch});
 page.setDefaultTimeout(7000);
 page.on('pageerror',e=>{errors.push(e.stack);console.error(e.stack)});
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.route('**/*',route=>{
  const u=new URL(route.request().url()),path=resolve(root,u.pathname.slice(1));
  if(u.origin!==origin||!path.startsWith(root+sep))return route.abort();
  return u.pathname==='/favicon.ico'?route.fulfill({status:204}):route.fulfill({path})
 });
 await page.goto(origin+'/index.html');
 await page.evaluate(()=>{
  init();pendingStoryQueue=[];dialogueState=null;modal='';toggleGMMode();
  pendingStoryQueue=[];dialogueState=null;modal='';panel('gm')
 });
 return page
}
const button=(page,action)=>page.locator('[data-gm="'+action+'"]');
try{
 const page=await openGM();
 await button(page,'tab:luck').click();
 await button(page,'luck:max').click();
 assert.equal(await page.locator('.glCovs :checked').count(),4);
 await page.locator('#glSamples').fill('100000');
 await page.locator('#glLuck').fill('175.25');
 await page.locator('#glSource').selectOption('5');
 await button(page,'luck:run').click();
 assert.equal(await page.locator('#glReport tbody tr').count(),5);
 assert.match(await page.locator('#glReport').innerText(),/100000/);
 const sampled=await page.evaluate(()=>[gmLuckDraft,gmLuckTrial]);
 assert.equal(sampled[0].player,1.7525);
 assert.equal(sampled[0].wt,2);
 assert.equal(sampled[0].md,2);
 assert.equal(sampled[1].counts.reduce((a,b)=>a+b),100000);
 assert.deepEqual(sampled[1].counts.slice(0,2),[0,0]);
 assert.ok(Math.abs(sampled[1].extra-45000)<700);
 assert.equal(sampled[1].unique,0);
 await button(page,'luck:apply').click();
 assert.deepEqual(await page.evaluate(()=>[gmLuckOverride,calcLuckState().playerLuck===playerTreasure()]),[1.7525,true]);
 await button(page,'luck:clear').click();
 assert.equal(await page.evaluate(()=>gmLuckOverride),null);
 await button(page,'luck:zero').click();
 assert.equal(await page.locator('.glCovs :disabled').count(),4);
 await page.locator('#glSource').selectOption('boss');
 await page.locator('#glZone').selectOption('7');
 await button(page,'luck:run').click();
 assert.deepEqual(await page.evaluate(()=>[gmLuckTrial.counts[4],gmLuckTrial.extra,gmLuckTrial.unique]),[0,0,0]);
 await button(page,'luck:live').click();
 assert.equal(await page.evaluate(()=>gmLuckTrial),null);
 // A command must not allow out-of-range or non-finite values.
 const bad=await page.evaluate(()=>{
  return ['sim bogus','sim boss 0','sim 4 100001','sim mob 1.25','sim rich 10 NaN','sim elite 42 5 4','sim 5 1 50 1 0','luck -2','luck Infinity'].map(s=>{
   try{gmLuckCommand(s.split(' '));return false}catch{return true}
  })
 });
 assert.ok(bad.every(Boolean));
 await page.locator('#gmCmdInput').fill('sim boss 100000 90 3 2');
 await page.locator('#gmCmdInput').press('Enter');
 const cli=await page.evaluate(()=>[gmTab,gmLuckDraft.source,gmLuckTrial?.unique,gmLuckTrial?.uniques.reduce((a,b)=>a+b,0)]);
 assert.deepEqual(cli.slice(0,2),['luck','boss']);
 assert.equal(cli[2],cli[3]);
 assert.ok(Math.abs(cli[2]-18000)<600);
 console.log('Desktop controls, presets, validation, CLI and 100k trials',sampled[1],cli);
 const result=await page.evaluate(()=>{
  leavePanel();unlockedWorldTier=worldTierChoice=2;modeChoice=2;
  covenantChoice=covenantDefs.map(c=>c.id);startExpedition();panel('gm');
  const random=Math.random;
  const check=(ok,msg)=>{if(!ok)throw Error(msg)};
  const digest=()=>JSON.stringify([{...snapshot(),time:0},localStorage]);
  const before=digest();
  try{
   Math.random=()=>{throw Error('Simulation consumed live randomness')};
   gmLuckCommand(['sim','boss','100000','150','3','3']);
   const html=gmLuckHTML(),p=gmLuckProfile(gmLuckDraft);
   check(html.includes('100000')&&html.includes('贪婪者')&&html.includes('守夜王冕'),'missing boss preview');
   check(Math.abs(p.envLuck-1.68*1.65*2.5)<1e-12&&p.extra===.45,'covenant / bonus calculation');
   check(p.unique===.18&&p.pool.length===2,'zone pool');
   check(affixRollFloor(3,false,0)===.85&&affixRollFloor(4,true,2)===1.08,'affix floor');
   check(before===digest(),'simulation changed progression, scene, serial, inventory or storage');
   gmLuckCommand(['luck','150']);check(calcLuckState().playerLuck===1.5,'expedition override');
   check(before===digest(),'temporary override persisted or rerolled loot');
   for(const key of ['rush','abyss','normal']){
    bossRush=key==='rush'?{}:null;abyss=key==='abyss'?{}:null;gmMode=key!=='normal';
    check(calcLuckState().playerLuck===playerTreasure(),'override leak '+key);
   }
   gmMode=true;bossRush=abyss=null;
   // Compare each source to the actual game draw, including world gates and grade floors.
   let draws=0,profiles=0;
   for(worldTier=0;worldTier<3;worldTier++)for(mode=0;mode<3;mode++){
    activeCovenants=worldTier===2?[...covenantChoice]:[];
    for(const source of Object.keys(gmLuckSources)){
     const q={...gmLuckLive(),source},p=gmLuckProfile(q),rank=gmLuckSources[source][1];
     check(Math.abs(p.dist.reduce((a,b)=>a+b)-1)<1e-12&&p.dist[4]<=(worldTier?p.cap:0),'cap / normalization '+source);
     const actual=()=>rank>=3?rollTier(rank):tierForEnemy({boss:rank===2,elite:rank===1});
     for(let j=0;j<256;j++){
      const n=(j+.5)/256;Math.random=()=>n;
      let k=0,sum=p.dist[0];while(k<4&&sum<=n)sum+=p.dist[++k];
      check(k===actual(),'real draw mismatch '+[source,q.md,q.wt,j]);draws++
     }
     profiles++
    }
   }
   worldTier=mode=2;
   gmLuckCommand(['luck','off']);check(gmLuckOverride===null,'clear');
   gmLuckCommand(['luck','100']);
   return {profiles,draws}
  }finally{Math.random=random}
 });
 console.log('Live draw parity and isolation',result);
 assert.deepEqual(result,{profiles:72,draws:18432});
 await page.evaluate(()=>toggleGMMode());
 assert.deepEqual(await page.evaluate(()=>[gmMode,gmLuckOverride,gmLuckTrial]),[false,null,null]);
 const touch=await openGM(true);
 await button(touch,'tab:luck').tap();
 await button(touch,'luck:max').tap();
 await button(touch,'luck:run').tap();
 const mobile=await touch.evaluate(()=>{
  const report=el('glReport');
  return [gmLuckTrial?.counts.reduce((a,b)=>a+b,0),report.scrollWidth-report.clientWidth]
 });
 assert.equal(mobile[0],10000);assert.ok(mobile[1]<=1);
 console.log('Touch panel and report overflow in px',mobile);
 assert.deepEqual(errors,[])
}finally{await browser.close()}
