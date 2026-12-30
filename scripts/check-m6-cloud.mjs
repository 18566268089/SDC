// Local-only Edge + PGlite integration. Supply playwright-core and
// @electric-sql/pglite via NODE_PATH. No live tokens, accounts or hosts.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {resolve,sep} from 'node:path';
import {randomUUID} from 'node:crypto';
const require=createRequire(import.meta.url),{chromium}=require('playwright-core');
const {PGlite}=require('@electric-sql/pglite');
const db=new PGlite(),root=resolve('docs'),origin='https://sdc-cloud.invalid';
const actor='00000000-0000-0000-0000-000000000001',other='00000000-0000-0000-0000-000000000002';
const sql=name=>db.exec(readFileSync('supabase/migrations/'+name+'.sql','utf8'));
const actorAs=async id=>db.query("select set_config('test.actor',$1,false)",[id]);
const read=async()=>(await db.query('select revision::int,request_id,updated_at,payload from public.sdc_beta_saves')).rows[0]||null;
async function send(fn,revision,raw,id=randomUUID()){
 assert.match(fn,/^sdc_beta_(commit(_v3[012])?|store)$/);
 const query='select revision::int,updated_at from public.'+fn+'($1,$2,$3)';
 return (await db.query(query,[revision,id,raw])).rows
}
const fn='sdc_beta_commit_v32',oldFn='sdc_beta_commit_v31';
const v32='saves/github-beta-v32.json',v31='saves/github-beta-v31.json',v30='saves/github-beta-v30.json',legacy='saves/github-beta.json';
const browser=await chromium.launch({channel:process.env.SDC_BROWSER||'chrome'});
const requests=[],calls=[],files=new Map(),errors=[];
let response=0,branchStatus=200;
function storeFile(path,raw,sha='b'.repeat(40)){
 files.set(path,{path,sha,size:Buffer.byteLength(raw),type:'file',encoding:'base64',content:Buffer.from(raw).toString('base64')})
}
async function routeAll(route){
 const req=route.request(),url=new URL(req.url()),repo='18566268089/SDC_backup',prefix='/repos/'+repo;
 if(url.origin==='https://api.github.com'){
  if(url.pathname===prefix)return route.fulfill({json:{id:1510582865,full_name:repo,private:true}});
  if(url.pathname===prefix+'/branches/main')return route.fulfill({status:branchStatus,json:{name:'main'}});
  if(!url.pathname.startsWith(prefix+'/contents/'))return route.abort();
  const path=url.pathname.slice(prefix.length+'/contents/'.length);
  requests.push([req.method(),path]);
  if(req.method()==='PUT'){
   const {content,sha}=req.postDataJSON();
   if(sha!==files.get(path)?.sha)return route.fulfill({status:409});
   storeFile(path,Buffer.from(content,'base64').toString(),'a'.repeat(40));
   return route.fulfill({json:{content:files.get(path)}})
  }
  if(response)return response==='abort'?route.abort():route.fulfill({status:response});
  return files.has(path)?route.fulfill({json:files.get(path)}):route.fulfill({status:404})
 }
 const rel=url.pathname.slice(1),path=resolve(root,rel);
 if(url.origin!==origin||!path.startsWith(root+sep))return route.abort();
 if(rel==='config.json')return route.fulfill({json:{
  supabaseUrl:'https://'+'a'.repeat(20)+'.supabase.co',publishableKey:'sb_publishable_fixture'}});
 if(rel==='supabase-2.121.0.js')return route.fulfill({contentType:'text/javascript',body:`
 window.supabase={createClient(url,key,{auth}){
  return {
   auth:{getSession:async()=>({data:{session:{user:{id:'${actor}'}}}}),onAuthStateChange(){}},
   from(table){
    if(table!=='sdc_beta_saves')throw Error('wrong table');
    return {select(){return this},eq(){return this},async maybeSingle(){return {data:await readRow()}}}
   },
   rpc:window.putRow
  }
 }};`});
 return route.fulfill({path})
}
const slot='emberWatch.camp.v22.beta';
async function open({candidate=true,native='',disk=null,local=null}={}){
 const p=await browser.newPage({serviceWorkers:'block'});
 p.setDefaultTimeout(12000);
 p.on('pageerror',e=>errors.push(e.stack));
 await p.route('**/*',routeAll);
 await p.exposeFunction('readRow',read);
 await p.exposeFunction('putRow',async(name,args)=>{
  calls.push(name);
  try{return {data:await send(name,args.p_expected,args.p_payload,args.p_request)}}
  catch(e){if(e.code!=='42883')errors.push(e.message);return {error:{code:e.code==='42883'?'PGRST202':e.code,message:e.message}}}
 });
 await p.addInitScript(({candidate,native,disk,local,slot})=>{
  window.SDC_M6_SYNC_TEST=candidate;
  const key=slot+(candidate?'.m6':'');
  if(local)localStorage.setItem(key,local);
  window.writes=[];window.reads=[];
  if(native==='desktop')window.sdcDesktop={
   readSaveSync(k){reads.push(k);return k===key?disk:null},writeSave(k,raw){writes.push([k,raw])}
  };
  if(native==='android')window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',Plugins:{Filesystem:{
   async readFile({path}){reads.push(path);if(path==='emberwatch/'+key+'.json'&&disk)return {data:disk};throw {code:'OS-PLUG-FILE-0008'}},
   async writeFile({path,data}){writes.push([path,data])}
  }}};
  let seed=41305;
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 },{candidate,native,disk,local,slot});
 await p.goto(origin+'/index.html');
 await p.waitForFunction(()=>!!window.sdcCloud);
 assert.deepEqual(await p.evaluate(()=>[sdcPlatform.saveVersion,SAVE_KEY]),[candidate?32:31,slot+(candidate?'.m6':'')]);
 return p
}
async function priorStable(){
 const p=await browser.newPage({serviceWorkers:'block'});
 p.on('pageerror',e=>errors.push(e.stack));
 await p.addInitScript(()=>{window.SDC_M6_SYNC_TEST=true});
 await p.route('**/*',route=>{
  const url=new URL(route.request().url());
  if(url.origin!==origin)return route.abort();
  if(url.pathname==='/config.json')return route.fulfill({json:{}});
  if(url.pathname==='/index.html')return route.fulfill({contentType:'text/html; charset=utf-8',
   body:readFileSync('docs/index.html','utf8').replace('data-channel="beta"','data-channel="stable"')});
  if(url.pathname==='/platform.js')return route.fulfill({contentType:'text/javascript',
   body:readFileSync('docs/platform.js','utf8').replace("const CHANNEL = 'beta'","const CHANNEL = 'stable'")});
  return routeAll(route)
 });
 await p.goto(origin+'/index.html');
 const data=await p.evaluate(()=>snapshot());
 assert.equal(data.version,29);assert.equal(data.channel,undefined);
 await p.close();
 return JSON.stringify({...data,channel:'beta'})
}
function makeField(){
 leavePanel();pendingStoryQueue=[];dialogueState=null;
 exMapPrepare({size:'small',form:'river',seed:340629});startExpedition();
 if(home||!saveGame())throw Error(saveError||'departure failed');
 return localStorage.getItem(SAVE_KEY)
}
function buyServices(){
 init();pendingStoryQueue=[];dialogueState=null;leavePanel();p.bag.length=0;vault.items=[];safe.items=[];exLegacy=false;
 camp.forge=0;story.ravenPresent=true;story.ravenHalfUsed=false;
 const sword=loot('sword',3);
 if(!(insert(sword)&&insert(loot('dust',0,4))&&insert(loot('coin',0,500000))))throw Error('seed');
 modeChoice=2;
 const m=exMapPrepare({form:'lake',size:'large',seed:340727}),zone=m.order.at(-1);
 if(!saveGame({forceDisk:true}))throw Error(saveError);
 panel('raven');buyRavenOffer(32301);m6RavenPreview(32301);
 if(!m6RavenConfirm(m6RavenPending.token))throw Error('refill');
 panel('gate');exMapCommand('exmap-open');exMapCommand('exmap-intel-'+zone);
 exMapCommand(el('panel').querySelector('[data-do^="exmap-confirm-"]').dataset.do);
 if(!m.paid.includes(zone))throw Error('intel');
 chosenGear=sword;smithTab='reforge';panel('enchanter');m6ForgeOpen();m6ForgeAction('m6pay');
 if(!exProfile.reforge||campGold()!==193000)throw Error('reforge');
 return localStorage.getItem(SAVE_KEY)
}
async function checkDb({paid,field,old,oldField}){
 const rev=(await read()).revision;
 const put=(raw,id)=>send(fn,rev,raw,id);
 const changed=(raw,f)=>{const d=JSON.parse(raw);f(d);return JSON.stringify(d)};
 await assert.rejects(send('sdc_beta_store',rev,paid),/permission denied/);
 await assert.rejects(send('sdc_beta_commit',rev,paid),/unsupported economy version/);
 await assert.rejects(send(oldFn,rev,oldField),/beta save downgrade/);
 await assert.rejects(send('sdc_beta_commit',rev,old),/beta save downgrade/);
 const v30=changed(old,d=>{d.version=30;delete d.exProfile.priest});
 await assert.rejects(send('sdc_beta_commit_v30',rev,v30),/beta save downgrade/);
 await assert.rejects(put(old),/invalid beta version/);
 await assert.rejects(put(changed(paid,d=>d.channel='stable')),/invalid save format/);
 await assert.rejects(put(changed(paid,d=>d.version='32')),/invalid beta version/);
 await assert.rejects(put(changed(paid,d=>d.economyVersion=0)),/invalid beta gold/);
 await assert.rejects(put(changed(paid,d=>delete d.exProfile.priest)),/invalid beta gold/);
 await assert.rejects(put(changed(paid,d=>d.hero.bag.find(o=>o.key==='coin').count=1e15)),/invalid beta wallet/);
 await assert.rejects(put(changed(paid,d=>delete d.exProfile.cargo.raven)),/invalid beta refill/);
 await assert.rejects(put(changed(paid,d=>d.exProfile.reforge.choices.pop())),/invalid beta reforge/);
 await assert.rejects(put(changed(paid,d=>d.trip.ex={})),/invalid beta camp/);
 await assert.rejects(put(changed(field,d=>delete d.trip.ex.ground)),/invalid beta field/);
 await assert.rejects(put(changed(field,d=>d.trip.ex.cashFlow.paid++)),/invalid beta cash flow/);
 await assert.rejects(put(changed(field,d=>{const a=d.trip.ex.ground.remaining;a.push(a[0])})),/invalid beta deposit/);
 await assert.rejects(put('x'.repeat(3200001)),/invalid beta version/);
 await assert.rejects(db.query('update public.sdc_beta_saves set payload=$1',[old]),/permission denied/);
 await db.exec('set role anon');
 await assert.rejects(put(paid),/permission denied/);
 await db.exec('set role authenticated');
 await actorAs(other);
 assert.equal(await read(),null);
 assert.deepEqual(await put(field),[]);
 await actorAs(actor);
 assert.deepEqual(await send(fn,rev-1,paid),[]);
 assert.equal((await read()).revision,rev);
 const id=randomUUID();
 assert.equal((await put(field,id))[0].revision,rev+1);
 assert.equal((await put(field,id))[0].revision,rev+1);
 assert.deepEqual(await put(paid,id),[]);
 assert.equal((await read()).payload,field);
 console.log('PGlite: owner and RLS, obsolete writers, byte limit, bad field/camp/wallet/refill/receipt, wrong revision, idempotent retry passed at revision',rev+1);
}
try{
 await db.exec(`create role authenticated;create role anon;create role service_role;create schema auth;
 create table auth.users(id uuid primary key);
 insert into auth.users values('${actor}'),('${other}');
 create function auth.uid() returns uuid language sql as $$select current_setting('test.actor')::uuid$$;`);
 await actorAs(actor);
 await sql('202612280001_sdc_beta_saves');await sql('202612280002_sdc_beta_economy');await sql('202612290001_sdc_beta_recovery');
 await db.exec('set role authenticated');
 const v29=await priorStable();
 const prior=await open({candidate:false});
 const old=await prior.evaluate(()=>localStorage.getItem(SAVE_KEY)),oldField=await prior.evaluate(makeField);
 assert.equal(JSON.parse(old).version,31);
 await prior.close();
 assert.equal((await send(oldFn,0,old))[0].revision,1);
 const page=await open();
 const button=name=>page.getByRole('button',{name,exact:true});
 const status=text=>page.locator('#cloudBody [role=status]').filter({hasText:text}).waitFor();
 const choose=async(label,confirm)=>{await button(label).click();await button(confirm).click()};
 const raw=()=>page.evaluate(()=>localStorage.getItem(SAVE_KEY));
 await page.evaluate(()=>panel('cloud'));
 await choose('使用本机进度','确认上传');await status('新版保护');
 assert.deepEqual(calls,[fn]);assert.equal((await read()).payload,old);
 await db.exec('reset role');
 for(let i=0;i<2;i++)await sql('202612290002_sdc_beta_gold');
 await db.exec('set role authenticated');
 const field=await page.evaluate(makeField);
 assert.ok(JSON.parse(field).trip.ex.ground.remaining.length>0);
 const paid=await page.evaluate(buyServices),profile=JSON.parse(paid).exProfile;
 assert.equal(profile.cargo.ravenExtra,32301);assert.equal(profile.map.paid.length,1);
 assert.equal(profile.reforge.choices.length,2);
 const paidState=async()=>page.evaluate(()=>[campGold(),exProfile.reforge,exProfile.cargo.ravenExtra,exProfile.map.paid]);
 const expected=[193000,profile.reforge,32301,profile.map.paid];
 await page.evaluate(()=>panel('cloud'));
 await choose('使用本机进度','确认上传');await status('已同步');
 assert.equal((await read()).revision,2);
 assert.deepEqual(JSON.parse((await read()).payload).exProfile.reforge,profile.reforge);
 await checkDb({paid,field,old,oldField});
 await page.evaluate(async()=>await sdcCloud.check());await status('核对两份进度');
 assert.deepEqual(await paidState(),expected);
 await choose('读取云端','确认读取');
 await page.waitForFunction(()=>!home&&modal!=='import');
 assert.deepEqual(await page.evaluate(()=>trip.ex.ground),JSON.parse(field).trip.ex.ground);
 assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem(BACKUP_KEY)).exProfile.reforge),profile.reforge);
 assert.equal((await send(fn,3,paid))[0].revision,4);
 await page.evaluate(async()=>{panel('cloud');await sdcCloud.check()});await status('核对两份进度');
 await choose('读取云端','确认读取');await page.waitForFunction(()=>modal==='m6Forge');
 assert.deepEqual(await paidState(),expected);
 assert.deepEqual(await page.evaluate(()=>{
  toggleGMMode();panel('cloud');const a=modal!=='cloud';panel('github');const b=modal!=='github';
  const gm=gmMode;toggleGMMode();return [gm,a,b,!gmMode]
 }),[true,true,true,true]);
 assert.deepEqual(await paidState(),expected);
 console.log('Email: missing v32 RPC retained the v31 row. Real refill, paid intel, reforge pair and field deposits survived conflicts, explicit choice, backup and GM isolation.');
 // A local v31 expedition may still be resumed, never sent as v32.
 await page.evaluate(src=>{leavePanel();const current=exProfile.reforge;m6ReforgeChoose(0,current.op);showImport(src,'file');if(!installSave())throw Error('v31 import')},oldField);
 assert.equal(JSON.parse(await raw()).version,31);
 await page.evaluate(async()=>{panel('cloud');await sdcCloud.check()});
 const count=calls.length;
 await choose('使用本机进度','确认上传');await status('本局沿用旧版存档');
 assert.equal(calls.length,count);assert.equal((await read()).payload,paid);
 await page.evaluate(()=>panel('github'));
 await page.locator('#githubCredential').fill('fixture-only');
 storeFile(v32,paid);await button('连接仓库').click();await status('已连接');
 await choose('上传本机进度','确认上传');await status('本局沿用旧版存档');
 assert.ok(requests.every(([op])=>op==='GET'));
 await choose('读取 GitHub','确认读取');await page.waitForFunction(()=>modal==='m6Forge');
 assert.deepEqual(await paidState(),expected);
 const refresh=async text=>{requests.length=0;await button('刷新').click();await status(text)};
 await page.evaluate(()=>panel('github'));await status('已连接');
 const c3=JSON.parse(old);c3.version=30;delete c3.exProfile.priest;
 storeFile(v31,old);storeFile(v30,JSON.stringify(c3));storeFile(legacy,v29);
 const damaged=JSON.parse(paid);damaged.exProfile.reforge.choices.pop();
 for(const bad of [old,'{bad json',JSON.stringify(damaged),JSON.stringify({...JSON.parse(paid),channel:'stable'})]){
  storeFile(v32,bad);await refresh('已停止覆盖');
  assert.deepEqual(requests,[['GET',v32]]);assert.equal(await button('读取 GitHub').count(),0)
 }
 files.delete(v32);
 for(const code of [403,500,'abort']){
  response=code;await refresh(code===403?'访问受限':'无法确认操作结果');
  assert.deepEqual(requests,[['GET',v32]])
 }
 response=0;branchStatus=404;await refresh('无法访问');assert.deepEqual(requests,[['GET',v32]]);
 branchStatus=200;await refresh('已连接');assert.deepEqual(requests,[['GET',v32],['GET',v31]]);
 files.delete(v31);await refresh('已连接');assert.deepEqual(requests,[['GET',v32],['GET',v31],['GET',v30]]);
 files.delete(v30);await refresh('已连接');assert.deepEqual(requests.map(r=>r[1]),[v32,v31,v30,legacy]);
 storeFile(v31,old);await refresh('已连接');
 await choose('上传本机进度','确认上传');await status('已上传到 GitHub');
 assert.deepEqual(requests.filter(([op])=>op==='PUT'),[['PUT',v32]]);
 assert.equal(Buffer.from(files.get(v31).content,'base64').toString(),old);
 assert.deepEqual(JSON.parse(Buffer.from(files.get(v32).content,'base64')).exProfile.reforge,profile.reforge);
 await button('读取 GitHub').click();
 storeFile(v32,field,'e'.repeat(40));
 await button('确认读取').click();await status('重新选择');assert.deepEqual(await paidState(),expected);
 await choose('读取 GitHub','确认读取');await page.waitForFunction(()=>!home&&modal!=='import');
 assert.deepEqual(await page.evaluate(()=>trip.ex.ground),JSON.parse(field).trip.ex.ground);
 // Turning off paid services prevents new purchases, not redemption.
 await page.evaluate(()=>{Object.assign(m6Config().service,{intel:false,raven:false,reforge:false});panel('github')});
 await status('已连接');storeFile(v32,paid);await refresh('已连接');
 await choose('读取 GitHub','确认读取');await page.waitForFunction(()=>modal==='m6Forge');
 assert.deepEqual(await paidState(),expected);
 assert.deepEqual(await page.evaluate(()=>{
  const {id,op,choices}=exProfile.reforge;
  const chosen=m6ReforgeChoose(1,op),repeat=m6ReforgeChoose(1,op);
  return [chosen.ok,repeat.ok,m6ReforgeEqual(m6ReforgeOwner(p,vault,id).item.mods,choices[1]),
   campGold(),exProfile.cargo.ravenExtra,exProfile.map.paid]
 }),[true,false,true,193000,32301,profile.map.paid]);
 console.log('Service shutdown: paid pair loaded and redeemed once. Wallet 193000, refill 32301 and purchased zone remained unchanged.');
 console.log('GitHub: v32 only PUT, v31/v30/legacy precedence, branch denial, bad files, permission and network failures, changed SHA and explicit choice passed. Both providers blocked the v31 trip.');
 await page.close();
 await nativeChecks({old,oldField,paid,field});
 assert.deepEqual(errors,[]);
 console.log('OK: offline v32 integration, no external service used.')
}finally{await browser.close();await db.close()}
async function nativeChecks({old,oldField,paid,field}){
 for(const native of ['desktop','android']){
  const key=native==='desktop'?slot+'.m6':'emberwatch/'+slot+'.m6.json';
  for(const disk of [paid,field,old,oldField]){
   const p=await open({disk,native});
   const state=await p.evaluate(()=>[readyToSave,saveError,saveGame({forceDisk:true}),reads]);
   assert.deepEqual(state.slice(0,3),[true,'',true]);assert.ok(state[3].includes(key));
   await p.waitForFunction(()=>writes.length>0);
   const [path,out]=await p.evaluate(()=>writes.at(-1));assert.equal(path,key);
   const s=JSON.parse(out);
   if(disk===paid)assert.deepEqual(s.exProfile.reforge,JSON.parse(paid).exProfile.reforge);
   if(disk===field)assert.deepEqual(s.trip.ex.ground,JSON.parse(field).trip.ex.ground);
   if(disk===old||disk===oldField)assert.equal(await p.evaluate(()=>localStorage.getItem(SAVE_KEY+'.beforeM6')),disk);
   assert.equal(s.version,disk===oldField?31:32);
   await p.close()
  }
  const bad=JSON.parse(field);bad.trip.ex.ground.remaining.push(bad.trip.ex.ground.remaining[0]);
  for(const [candidate,disk] of [[false,paid],[true,JSON.stringify(bad)],[true,'invalid']]){
   const p=await open({native,disk,candidate});
   assert.deepEqual(await p.evaluate(()=>[readyToSave,saveGame({forceDisk:true}),writes.length,localStorage.getItem(SAVE_KEY)]),[false,false,0,null]);
   await p.close()
  }
  const p=await open({native,local:paid,disk:old});
  assert.deepEqual(await p.evaluate(()=>[readyToSave,campGold(),saveGame({forceDisk:true})]),[true,193000,true]);
  assert.equal(await p.evaluate(()=>writes.length),0);
  await p.close();
  console.log(native,'mock bridge: v32 paid + field read/write, v31 camp migration + trip passthrough, incompatible/duplicate/unreadable disk and cross-format protection passed.')
 }
}
