import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {resolve,sep} from 'node:path';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright-core');
export async function isolated(test,touch=false,revision=null){
 const browser=await chromium.launch({channel:process.env.SDC_BROWSER||'chrome'});
 try{
  const root=resolve('docs'),origin='https://sdc-ex-test.invalid',errors=[];
  const page=await browser.newPage({viewport:touch?{width:844,height:390}:{width:1280,height:720},hasTouch:touch,isMobile:touch});
  page.on('pageerror',e=>errors.push(e.stack));
  page.on('console',m=>{if(m.type()==='warning')console.warn(m.text().slice(0,250))});
  await page.route('**/*',route=>{
   const url=new URL(route.request().url()),path=resolve(root,url.pathname.slice(1));
   if(url.origin!==origin||!path.startsWith(root+sep))return route.abort();
   if(revision&&/\.(js|html|json)$/.test(path)){
    const body=execFileSync('git',['show',revision+':docs/'+url.pathname.slice(1)],{maxBuffer:16e6});
    return route.fulfill({body,contentType:path.endsWith('.js')?'application/javascript':path.endsWith('.html')?'text/html':'application/json'})
   }
   return route.fulfill({path})
  });
  await page.addInitScript(()=>{
   let seed=528642;
   Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
   window.ensure=(ok,msg)=>{if(!ok)throw new Error(msg)};
   window.replay=()=>decodeProgress(JSON.stringify(snapshot()));
   window.visit=q=>{p.x=q.x;p.y=q.y};
   window.dock=()=>{
    visit(route.exMap.exits[0]);useNearby();
    ensure(trip.ex.exit,'fixed exit did not start');
    exExitTick(7);ensure(modal==='exDock','exit did not reach decision')
   };
   window.defeat=e=>{e.hp=0;e.alive=false;gainXP(e)};
   window.commandClick=cmd=>{
    const el=document.querySelector('#panel [data-do="'+cmd+'"]');
    ensure(el&&!el.disabled,'missing or disabled '+cmd);el.click()
   }
  });
  await page.goto(origin+'/index.html');
  await test(page,origin);
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
