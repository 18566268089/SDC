// U2-L · Serve the current UI as a stable-channel simulation in a disposable
// profile. No request can reach a real provider or use the user's credentials.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir,readFile} from 'node:fs/promises';
import {join,resolve,sep} from 'node:path';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const out=process.argv.find(s=>s.startsWith('--capture='))?.slice(10);
if(out)await mkdir(out,{recursive:true});
const root=resolve('docs'),origin='https://sdc-cloud-ui.invalid';
const html=(await readFile(join(root,'index.html'),'utf8')).replace(/data-channel="(stable|beta)"/,'data-channel="stable"');
const platform=(await readFile(join(root,'platform.js'),'utf8')).replace(/const CHANNEL = '(stable|beta)'/,"const CHANNEL = 'stable'");
const sdk=`
 window.receipts=[];
 window.supabase={createClient:()=>({
  auth:{
   getSession:async()=>({data:{session:null}}),onAuthStateChange(){},
   signInWithPassword:async({email})=>({data:{session:{user:{id:'test-user',email}}}})
  },
  from(table){
   if(table!=='sdc_saves')throw Error('wrong table');
   return {select(){return this},eq(){return this},async maybeSingle(){
    return {data:structuredClone(window.emailRow)}
   }}
  },
  async rpc(name,{p_expected,p_payload}){
   receipts.push([name,p_expected,JSON.parse(p_payload).chronicle.runs]);
   window.emailRow={revision:p_expected+1,updated_at:new Date().toISOString(),payload:p_payload};
   return {data:[emailRow]}
  }
 })};`;
const browser=await chromium.launch({channel:process.env.SDC_BROWSER||'msedge',headless:true});
try{
 for(const [device,width,height] of [['desktop',1280,720],['touch',844,390],['small',667,320]]){
  const touch=device!=='desktop',context=await browser.newContext({
   viewport:{width,height},isMobile:touch,hasTouch:touch,serviceWorkers:'block'
  });
  const errors=[],unexpected=[],writes=[];
  const repo='18566268089/SDC_backup',prefix='/repos/'+repo,file='saves/github.json';
  function record(data,digit){
   const bytes=Buffer.from(JSON.stringify(data));
   return {path:file,type:'file',encoding:'base64',content:bytes.toString('base64'),size:bytes.length,sha:digit.repeat(40)}
  }
  let github;
  await context.route('**/*',async route=>{
   const req=route.request(),url=new URL(req.url()),method=req.method();
   if(url.origin==='https://api.github.com'){
    if(method==='GET'&&url.pathname===prefix)return route.fulfill({json:{id:1510582865,full_name:repo,private:true}});
    if(url.pathname===prefix+'/contents/'+file){
     if(method==='GET')return route.fulfill({json:github});
     if(method==='PUT'){
      const body=req.postDataJSON(),data=JSON.parse(Buffer.from(body.content,'base64').toString());
      writes.push([body.sha,body.branch,data.chronicle.runs]);
      github=record(data,'d');return route.fulfill({json:{content:github}})
     }
    }
   }
   const path=resolve(root,url.pathname.slice(1));
   if(url.origin!==origin||!path.startsWith(root+sep)||method!=='GET'){
    unexpected.push([method,url.origin,url.pathname]);return route.abort()
   }
   if(url.pathname==='/index.html')return route.fulfill({contentType:'text/html; charset=utf-8',body:html});
   if(url.pathname==='/platform.js')return route.fulfill({contentType:'text/javascript',body:platform});
   if(url.pathname==='/supabase-2.121.0.js')return route.fulfill({contentType:'text/javascript',body:sdk});
   if(url.pathname==='/config.json')return route.fulfill({json:{
    supabaseUrl:'https://'+'a'.repeat(20)+'.supabase.co',publishableKey:'sb_publishable_fixture',syncSeconds:300
   }});
   if(url.pathname==='/favicon.ico')return route.fulfill({status:204});
   return route.fulfill({path})
  });
  await context.routeWebSocket('**/*',ws=>{unexpected.push('websocket');ws.close()});
  const page=await context.newPage();
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(8500);
  const box=page.locator('#panel'),body=box.locator('#cloudBody');
  const hit=n=>touch?n.tap():n.click();
  const cmd=k=>hit(box.locator('[data-do="'+k+'"]:visible'));
  const button=name=>body.getByRole('button',{name,exact:true});
  const act=name=>hit(button(name));
  const status=text=>body.locator('[role=status]').filter({hasText:text}).waitFor();
  const local=()=>page.evaluate(()=>JSON.parse(localStorage.getItem(SAVE_KEY)).chronicle.runs);
  const backup=()=>page.evaluate(()=>JSON.parse(localStorage.getItem(BACKUP_KEY))?.chronicle.runs);
  const shot=async name=>{
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   const issues=await box.evaluate(node=>{
    const r=node.getBoundingClientRect(),bad=[];
    if(!node.matches('.ul'))bad.push('wrong panel');
    if(/undefined|NaN|\[object Object\]|fixture-only/.test(node.innerText))bad.push('invalid text');
    if(r.left< -1||r.top< -1||r.right>innerWidth+1||r.bottom>innerHeight+1)bad.push('viewport');
    if(node.scrollHeight>node.clientHeight+2)bad.push('whole panel scroll');
    for(const n of [node,...node.querySelectorAll('#cloudBody,nav,footer,button,input,.cloudSlot')]){
     if(!n.clientWidth)continue;
     if(n.scrollWidth>n.clientWidth+2)bad.push(['width',n.className,n.textContent.slice(0,14)]);
     if(!n.matches('button:enabled,input:enabled'))continue;
     const b=n.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2;
     let clipped=false;
     for(let p=n.parentElement;p&&p!==node;p=p.parentElement){
      if(!['auto','scroll'].includes(getComputedStyle(p).overflowY))continue;
      const area=p.getBoundingClientRect();if(y<area.top||y>area.bottom)clipped=true
     }
     const top=document.elementFromPoint(x,y);
     if(!clipped&&!n.contains(top))bad.push(['covered',n.textContent||n.name,top?.className])
    }
    return bad
   });
   if(out)await page.screenshot({path:join(out,device+'-mock-'+name+'.png'),animations:'disabled'});
   assert.deepEqual(issues,[],device+' '+name+' '+JSON.stringify(issues))
  };
  const compare=async(label,kills)=>{
   const rows=await body.locator('.cloudSlot').allInnerTexts();
   assert.equal(rows.length,2);assert.match(rows[0],/本机/);assert.ok(rows[1].includes(label));
   for(const row of rows)assert.match(row,/击杀\s*\d+[\s\S]*仓库[\s\S]*金币/);
   assert.ok(rows[1].includes('击杀 '+kills))
  };
  const confirm=async(from,to)=>{
   const accept=button(to==='本机'?'确认读取':'确认上传');
   await accept.waitFor();
   const risk=await body.locator('.ul-risk').innerText();
   assert.ok(risk.includes(from+' → '+to),risk);
   assert.match(risk,to==='本机'?/备份/:/覆盖/);
   assert.equal(await box.locator('nav button:enabled').count(),0);
   if(!touch){
    const focused=n=>n.evaluate(el=>document.activeElement===el);
    assert.ok(await focused(button('取消')),'Default to cancel');
    await page.keyboard.press('ArrowLeft');assert.ok(await focused(accept),'Left selects the confirmation');
    await page.keyboard.press('ArrowRight');assert.ok(await focused(button('取消')),'Right returns to cancel')
   }
  };
  await page.goto(origin+'/index.html');
  await page.waitForFunction(()=>readyToSave&&window.sdcCloud&&window.receipts);
  const base=await page.evaluate(()=>{
   if(BETA_SAVES||LOCAL_ONLY_SAVES||GM_ENABLED)throw Error('not the isolated stable simulation');
   pendingStoryQueue=[];dialogueState=null;leavePanel();chronicle.runs=17;
   if(!saveGame({forceDisk:true}))throw Error(saveError);
   const copy=JSON.parse(localStorage.getItem(SAVE_KEY));copy.chronicle.runs=32;copy.kills=43;copy.time-=7200000;
   window.emailRow={revision:5,updated_at:new Date(copy.time).toISOString(),payload:JSON.stringify(copy)};
   return copy
  });
  base.chronicle.runs=48;base.kills=65;github=record(base,'a');
  await hit(page.locator('#pause'));await cmd('pview-settings');await cmd('uk-storage');await cmd('cloud');
  const email=body.locator('input[name=email]'),password=body.locator('input[name=password]');
  await email.waitFor();await shot('email-login');
  await email.fill('review@example.invalid');await password.fill('fixture-only');
  await act('登录');await button('读取云端').waitFor();await compare('云端',43);await shot('email-compare');
  await act('使用本机进度');await confirm('本机','云端');await shot('email-upload');
  if(!touch)await page.keyboard.press('Escape');
  else if(device==='small')await cmd('back');
  else await act('取消');
  await button('读取云端').waitFor();
  assert.equal(await local(),17);assert.deepEqual(await page.evaluate(()=>receipts),[]);
  await act('读取云端');await confirm('云端','本机');await shot('email-read');
  await page.evaluate(()=>window.emailRow.revision++);
  await act('确认读取');await status('重新确认');
  assert.equal(await local(),17);assert.equal(await backup(),undefined);
  await act('使用本机进度');await act('确认上传');await status('已同步');
  assert.deepEqual(await page.evaluate(()=>receipts),[['sdc_commit',6,17]]);
  if(!touch){
   // The account is now linked. A remote change must stay a preview when
   // explicitly refreshing the page or reopening it from pause.
   for(const [entry,kills] of [['refresh',951],['reopen',952]]){
    await page.evaluate(kills=>{
     const data=JSON.parse(emailRow.payload);data.kills=kills;data.chronicle.runs=73;
     window.emailRow={revision:emailRow.revision+1,updated_at:new Date().toISOString(),payload:JSON.stringify(data)}
    },kills);
    if(entry==='refresh')await act('刷新');
    else{await cmd('back');await cmd('cloud')}
    await body.locator('.cloudSlot').nth(1).filter({hasText:String(kills)}).waitFor();
    assert.equal(await local(),17);assert.equal(await backup(),undefined);
    assert.deepEqual(await page.evaluate(()=>receipts),[['sdc_commit',6,17]])
   }
  }
  await cmd('github');const credential=page.locator('#githubCredential');await credential.waitFor();
  await shot('github-connect');assert.equal(await credential.getAttribute('type'),'password');
  await credential.fill('fixture-only');await act('连接仓库');await button('读取 GitHub').waitFor();
  await compare('GitHub',65);await shot('github-compare');
  await act('上传本机进度');await confirm('本机','GitHub');await shot('github-upload');
  if(!touch){
   await page.evaluate(()=>{
    const g={connected:true,index:0,buttons:Array.from({length:18},()=>({pressed:false})),axes:[0,0,0,0]};
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[g]});
    gpState.nextProbe=0;pollGamepad(performance.now());
    g.buttons[1].pressed=true;pollGamepad(performance.now());
    g.buttons[1].pressed=false;pollGamepad(performance.now());
    delete navigator.getGamepads;gpState.nextProbe=0;pollGamepad(performance.now())
   })
  }else await act('取消');
  await button('读取 GitHub').waitFor();assert.deepEqual(writes,[]);
  await act('读取 GitHub');await confirm('GitHub','本机');await shot('github-read');
  github=record(base,'b');await act('确认读取');await status('重新选择');
  assert.equal(await local(),17);assert.equal(await backup(),undefined);
  if(device==='touch'){
   await act('上传本机进度');await act('确认上传');await status('已上传到 GitHub');
   assert.deepEqual(writes,[['b'.repeat(40),'main',17]]);
   await cmd('back');assert.deepEqual(await page.evaluate(()=>[modal,pauseView]),['pause','settings'])
  }else{
   await act('读取 GitHub');await act('确认读取');
   await page.waitForFunction(()=>readyToSave&&chronicle.runs===48);
   assert.equal(await local(),48);assert.equal(await backup(),17);assert.deepEqual(writes,[])
  }
  assert.deepEqual(errors,[]);assert.deepEqual(unexpected,[]);
  console.log('U2-L simulated stable',device,{local:await local(),repoWrites:writes.length,backup:await backup(),externalRequests:0});
  await context.close()
 }
}finally{await browser.close()}
