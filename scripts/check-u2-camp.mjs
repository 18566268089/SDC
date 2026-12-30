// U2-B. Run against local files with a disposable, offline browser profile.
// SDC_BROWSER=msedge node scripts/check-u2-camp.mjs [--capture=directory]
import {createRequire} from 'node:module';
import {resolve,sep,join} from 'node:path';
import {mkdir} from 'node:fs/promises';
import {strict as assert} from 'node:assert';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const capture=process.argv.find(v=>v.startsWith('--capture='))?.slice(10);
if(capture)await mkdir(capture,{recursive:true});
const browser=await chromium.launch({channel:process.env.SDC_BROWSER||'msedge'});
try{
 for(const touch of [false,true]){
  const variant=touch?'touch':'desktop',errors=[];
  const root=resolve('docs'),origin='https://sdc-camp.invalid';
  const page=await browser.newPage(touch?{viewport:{width:844,height:390},isMobile:true,hasTouch:true}:{viewport:{width:1280,height:720}});
  page.on('pageerror',e=>errors.push(e.stack));
  await page.route('**/*',route=>{
   const url=new URL(route.request().url()),file=resolve(root,url.pathname.slice(1));
   if(url.origin!==origin||!file.startsWith(root+sep))return route.abort();
   return route.fulfill({path:file})
  });
  await page.goto(origin+'/index.html');
  page.setDefaultTimeout(3600);
  const pic=async name=>{
   if(capture)await page.screenshot({path:join(capture,'camp-'+variant+'-'+name+'.png')})
  };
  const open='[data-dock="services"]',close='#u2Services [data-close]';
  const press=async selector=>{
   const b=page.locator(selector).first();
   await (touch?b.tap():b.click())
  };
  const service=key=>press('#u2Services [data-service="'+key+'"]');
  const esc=()=>page.keyboard.press('Escape');
  const view=()=>page.evaluate(()=>modal);
  const focus=()=>page.evaluate(()=>document.activeElement?.dataset.service);
  const snapshot=()=>page.evaluate(()=>JSON.stringify({bag:p.bag,worn:p.gear,vault,safe,gold:p.gold}));
  await page.waitForSelector('#game.inCamp #campDock');
  assert.deepEqual(await page.locator('#campDock button').evaluateAll(nodes=>nodes.map(n=>n.dataset.dock)),
   ['gate','services','inventory','tree']);
  const initial=await snapshot();
  await pic('new');
  await press(open);
  await pic('new-directory');
  assert.equal(await view(),'u2Services');
  assert.equal(await focus(),'priest');
  assert.equal(await page.locator('[data-service=raven]').count(),0);
  assert.equal(await page.locator('[data-service=camp]').getAttribute('aria-disabled'),'true');
  await page.locator('[data-service=vault]').click({force:true});
  assert.equal(await view(),'u2Services');
  assert.ok(await page.locator('.uCampHelp').innerText());
  await press(close);assert.equal(await view(),'');
  assert.equal(await snapshot(),initial);
  await press(open);await service('priest');
  assert.equal(await view(),'dialogue','目录绕过首次牧师对话');
  await esc();assert.equal(await view(),'u2Services');await esc();
  // Early rebuilding. Selecting a ruin is not the same as using the facility.
  await page.evaluate(()=>{story.stage='S6';story.rebuilt.merchant=true;story.contributed.smith={mats:1,dust:0,gold:0}});
  await press(open);await pic('rebuilding');
  assert.match(await page.locator('[data-service=smith]').innerText(),/施工/);
  await service('smith');assert.equal(await view(),'rebuild');
  assert.equal(await page.evaluate(()=>rebuildTarget),'smith');
  await esc();assert.equal(await focus(),'smith');await esc();
  assert.equal(await snapshot(),initial);
  await page.evaluate(()=>{
   story.stage='S8';for(const k of REBUILD_KEYS)story.rebuilt[k]=true;
   story.ravenPresent=true;worldBubbles=[];updateRadar();render();hud()
  });
  await pic('street');
  const before=await snapshot();
  // Street and directory both reach the same smith. Cancelling the directory
  // from within the smith must leave the exact same workbench in place.
  await page.evaluate(()=>callResident(campResidents().find(a=>a.job==='smith')));
  assert.equal(await view(),'smith');
  await esc();assert.equal(await view(),'');
  await press(open);
  assert.equal(await page.locator('.uCampRow').count(),7);
  assert.equal(await page.locator('[data-service=raven]').count(),1);
  await pic('services');
  await service('smith');
  await press('[data-work=temper]');
  const workState=()=>page.evaluate(()=>[modal,smithTab,chosenGear?.id,el('panel').scrollTop]);
  const state=await workState();
  assert.equal(state[1],'temper');assert.ok(state[2]);
  await press('#panel [data-u2-services]');await press(close);
  assert.deepEqual(await workState(),state,'切换服务后取消未还原');
  await press('#panel [data-u2-services]');await service('merchant');
  assert.equal(await view(),'merchant');await esc();
  assert.equal(await focus(),'merchant','未返回切换后的目录位置');
  await esc();assert.equal(await view(),'');
  assert.equal(await snapshot(),before,'切换服务改变背包、穿戴、仓库或金币');
  // Test each destination including insurance, the trial range and codex.
  await press(open);
  const services=await page.locator('[data-service]').evaluateAll(nodes=>nodes.map(n=>n.dataset.service));
  for(const k of services){
   await service(k);
   assert.equal(await view(),k,'服务未到达 '+k);
   if(k==='exOrders')await press('[data-do=exCargo-back]');
   else await esc();
   assert.equal(await view(),'u2Services','退回来源失败 '+k);
   assert.equal(await focus(),k,'焦点丢失 '+k)
  }
  await esc();
  assert.equal(await view(),'');
  await press('[data-dock=inventory]');assert.equal(await view(),'inventory');
  await press('#panel [data-u2-services]');await service('vault');assert.equal(await view(),'vault');
  await esc();assert.equal(await focus(),'vault');await esc();
  assert.equal(await snapshot(),before,'访问服务改变物品或金币');
  if(!touch){
   await press(open);await page.keyboard.press('ArrowDown');
   assert.equal(await focus(),'master');await page.keyboard.press('ArrowRight');
   assert.equal(await focus(),'arsenal');await page.keyboard.press('Enter');
   assert.equal(await view(),'arsenal');await esc();await esc();
   const chain=await page.evaluate(()=>{
    const result=[],pad={connected:true,index:0,buttons:Array.from({length:18},()=>({pressed:false})),axes:[0,0]};
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]});
    gpState.nextProbe=0;
    let now=performance.now();
    for(const code of [15,14,0,1,5,0,4,5,1,1,1]){
     pad.buttons[code].pressed=true;pollGamepad(now+=40);pad.buttons[code].pressed=false;pollGamepad(now+=40);
     result.push([modal,document.activeElement.dataset.service||''])
    }
    delete navigator.getGamepads;
    return result
   });
   assert.deepEqual(chain.map(c=>c[0]),['u2Services','u2Services','master','u2Services','u2Services','board','u2Services','u2Services','board','u2Services','']);
   assert.deepEqual([chain[4][1],chain[6][1],chain[7][1]],['board','board','archive']);
   assert.equal(chain[1][1],'master');assert.equal(chain[3][1],'master')
  }
  await press('[data-dock=gate]');assert.equal(await view(),'gate');await esc();assert.equal(await view(),'');
  assert.deepEqual(errors,[]);
  console.log(variant+': '+services.length+' services, locked and rebuilding states, focus, cancel and inventory checks passed');
  await page.close()
 }
}finally{await browser.close()}
