// Real pre-M7 (--3512 selects 4699cf4) and M7 clients, isolated browser profiles. All requests are served
// locally. The two in-memory transports model revision/SHA conflicts; database
// migration tests exercise the SQL independently.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {resolve,sep} from 'node:path';
import {baseBuild,baseline,audit} from './m7-fixture.mjs';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const browser=await chromium.launch({channel:process.env.SDC_BROWSER||'chrome'});
const root=resolve('docs'),origin='https://sdc-m7-cloud.invalid',profile='emberWatch.camp.v22.beta';
const repo='18566268089/SDC_backup',gitPath='saves/github-beta-v31.json';
const errors=[],history=new Map(),writes=[],calls=[],reads=[];
const sdk=`
 window.supabase={createClient(url,key,{auth}){
  if(auth.storageKey!=='sdc.pages.auth.v1.beta')throw Error('wrong auth slot');
  return {
   auth:{getSession:async()=>({data:{session:{user:{id:'fixture'}}}}),onAuthStateChange(){}},
   from(table){
    if(table!=='sdc_beta_saves')throw Error('wrong table');
    return {select(){return this},eq(){return this},maybeSingle:()=>fixtureMail('read')}
   },
   rpc:(fn,args)=>fixtureMail(fn,args)
  }
 }};`;
const row=(data,revision)=>({revision,payload:JSON.stringify(data),updated_at:new Date().toISOString()});
let remote=null,gitFile=null,missing=false,race=false,gitRace=false;
function mail(fn,args){
 if(fn==='read')return {data:remote};
 const data=JSON.parse(args.p_payload),version=data.version;
 assert.equal(data.channel,'beta');
 assert.equal(fn,'sdc_beta_commit_v'+version);
 calls.push({fn,version,expected:args.p_expected});
 if(missing)return {error:{code:'PGRST202'}};
 if(version===31&&remote&&JSON.parse(remote.payload).version===33)return {error:{message:'beta save downgrade'}};
 if(race){remote.revision++;race=false}
 if(args.p_expected!==(remote?.revision||0))return {data:[]};
 remote={...row(data,args.p_expected+1),request_id:args.p_request};
 return {data:[{revision:remote.revision,updated_at:remote.updated_at}]}
}
function putGit(data){
 const text=JSON.stringify(data);
 gitFile={type:'file',encoding:'base64',path:gitPath,content:Buffer.from(text).toString('base64'),
  size:Buffer.byteLength(text),sha:(parseInt(gitFile?.sha||'0',16)+1).toString(16).padStart(40,'0')}
}
function git(route,url){
 const req=route.request(),prefix='/repos/'+repo;
 if(url.pathname===prefix)return route.fulfill({json:{id:1510582865,full_name:repo,private:true}});
 if(url.pathname===prefix+'/branches/main')return route.fulfill({json:{name:'main'}});
 assert.ok(url.pathname.startsWith(prefix+'/contents/'));
 const file=url.pathname.slice((prefix+'/contents/').length);
 if(req.method()==='PUT'){
  assert.equal(file,gitPath);
  const body=req.postDataJSON();assert.equal(body.branch,'main');
  if(body.sha!==gitFile?.sha)return route.fulfill({status:409});
  const data=JSON.parse(Buffer.from(body.content,'base64'));
  assert.equal(data.channel,'beta');writes.push(data.version);putGit(data);
  return route.fulfill({json:{content:gitFile}})
 }
 assert.equal(req.method(),'GET');reads.push(file);
 if(gitRace&&file===gitPath){putGit(JSON.parse(Buffer.from(gitFile.content,'base64')));gitRace=false}
 return file===gitPath&&gitFile?route.fulfill({json:gitFile}):route.fulfill({status:404})
}
function serve(route,old){
 const url=new URL(route.request().url());
 if(url.origin==='https://api.github.com')return git(route,url);
 const rel=decodeURIComponent(url.pathname.replace(/^\/beta\//,''));
 const path=resolve(root,rel);
 if(url.origin!==origin||!path.startsWith(root+sep))return route.abort();
 if(rel==='config.json')return route.fulfill({json:{supabaseUrl:'https://'+'a'.repeat(20)+'.supabase.co',
  publishableKey:'sb_publishable_fixture',syncSeconds:300}});
 if(rel==='supabase-2.121.0.js')return route.fulfill({contentType:'text/javascript',body:sdk});
 const type={js:'text/javascript',html:'text/html',css:'text/css',json:'application/json'}[rel.split('.').pop()];
 if(!type)return route.fulfill({path});
 if(old&&!history.has(rel))history.set(rel,execFileSync('git',['show',baseline+':docs/'+rel],{maxBuffer:16000000}));
 // Only this intercepted fixture enables the dormant beta transports.
 if(!old&&rel==='platform.js')return route.fulfill({contentType:type,body:readFileSync(path,'utf8')+'\nwindow.sdcPlatform.localOnly=false;'});
 return route.fulfill({contentType:type+'; charset=utf-8',body:old?history.get(rel):readFileSync(path)})
}
async function device({old=false,data,revision}={}){
 const page=await browser.newPage({serviceWorkers:'block'});
 page.setDefaultTimeout(10000);
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',async route=>{
  try{await serve(route,old)}catch(e){errors.push(e.message);await route.abort()}
 });
 await page.exposeFunction('fixtureMail',mail);
 if(data)await page.addInitScript(({profile,data,revision})=>{
  localStorage.setItem(profile,JSON.stringify(data));
  localStorage.setItem('sdc.pages.sync.v1.beta',JSON.stringify({user:'fixture',revision,dirty:true,time:data.time}))
 },{profile,data,revision});
 await page.goto(origin+'/beta/index.html');
 await page.waitForFunction(()=>!!window.sdcCloud);
 const button=name=>page.getByRole('button',{name,exact:true});
 const click=name=>button(name).click();
 const status=async text=>{
  const hint=page.locator('#cloudBody [role=status]');
  try{await hint.filter({hasText:text}).waitFor()}
  catch(e){throw Error('expected '+text+'; visible: '+await hint.textContent({timeout:500}).catch(()=>'(panel closed)'),{cause:e})}
 };
 const open=k=>page.evaluate(k=>panel(k),k);
 const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem(SAVE_KEY)));
 const confirm=async (name,verb='上传')=>{await click(name);await click('确认'+verb)};
 async function download(label){
  await confirm(label,'读取');
  await page.waitForFunction(()=>home&&!['cloud','github','import'].includes(modal)&&exProfile.emberHeart);
  assert.equal(await page.evaluate(()=>exHeartPlaying()),false,'load replayed ceremony');
  assert.deepEqual((await read()).exProfile.emberHeart,expected)
 }
 async function connect(){
  await open('github');
  await page.locator('#githubCredential').fill('fixture-only');
  await click('连接仓库');await status('已连接')
 }
 await open('cloud');
 return {page,button,click,status,open,read,confirm,download,connect}
}
let expected;
try{
 // An authentic old client stays signed in while another device upgrades.
 const old=await device({old:true});
 await old.confirm('使用本机进度');await old.status('已同步');
 const fresh=await old.read();assert.equal(fresh.version,31);
 await old.connect();await old.confirm('上传本机进度');await old.status('已上传到 GitHub');
 assert.deepEqual(writes,[31]);
 const live=await device();
 await live.confirm('读取云端','读取');
 await live.page.waitForFunction(()=>!['cloud','import'].includes(modal));
 assert.equal((await live.read()).version,31);
 // Play the real deterministic site, so the sync test never constructs a fake
 // v33 unlock. Its three key fields survive both providers and an empty device.
 expected=await live.page.evaluate(()=>{
  pendingStoryQueue=[];dialogueState=null;leavePanel();
  p.bag.length=0;vault.items=[];safe.items=[];worldTierChoice=unlockedWorldTier=1;
  exMapPrepare({seed:350511,size:'medium',form:'river',prefer:7});startExpeditionNow();
  const b=chests.find(box=>box.exPlace==='plot-6');
  p.x=b.x;p.y=b.y;p.foot={x:p.x,y:p.y};uncover();useNearby();
  for(let i=0;i<b.total&&!b.searched;i++)exSearchTick(12);
  const o=b.items.find(i=>i.key==='exUltimateCurio');
  if(!o?.known||!exchange(o,b.items,safe.items,exCargoSafeWidth(),safeRows(),null,b))throw Error('real site failed');
  exSearchStop();p.hp=0;endRun(false);
  if(!exHeartPlaying()||exRetry)throw Error('first return not committed '+saveError);
  exHeartDismiss();return exProfile.emberHeart
 });
 assert.equal(expected.returnTrips,1);assert.equal((await live.read()).version,33);
 await live.open('cloud');missing=true;
 await live.page.evaluate(()=>sdcCloud.check());await live.status('自动写入已暂停');
 assert.equal(JSON.parse(remote.payload).version,31);assert.equal(calls.at(-1).version,33);
 assert.deepEqual((await live.read()).exProfile.emberHeart,expected);
 missing=false;await live.page.evaluate(()=>sdcCloud.check());await live.status('已同步');
 assert.equal(JSON.parse(remote.payload).version,33);
 assert.deepEqual(JSON.parse(remote.payload).exProfile.emberHeart,expected);
 assert.deepEqual(calls.map(q=>q.version),[31,33,33]);
 await live.connect();await live.confirm('上传本机进度');await live.status('已上传到 GitHub');
 assert.deepEqual(writes,[31,33]);
 assert.deepEqual(JSON.parse(Buffer.from(gitFile.content,'base64')).exProfile.emberHeart,expected);
 const protectedFile=gitFile.content,protectedMail=remote.payload;
 // Offline v31 with an already-linked account tries a dirty background write,
 // then attempts a manual GitHub write from its previously valid preview.
 await old.confirm('上传本机进度');await old.status('已停止覆盖');
 assert.equal(gitFile.content,protectedFile);
 await old.open('cloud');
 await old.page.evaluate(async()=>{
  chronicle.runs++;if(!saveGame())throw Error('old local write');
  await sdcCloud.check(false)
 });
 await old.status('已停止旧版覆盖');assert.equal(calls.at(-1).version,31);
 await old.page.evaluate(()=>sdcCloud.check());await old.status('已暂停同步');
 assert.equal(await old.button('使用本机进度').count(),0);
 assert.equal(remote.payload,protectedMail);await old.page.close();

 const blank=await device();
 await blank.status('请比较本机与云端存档');assert.equal((await blank.read()).version,31);
 await blank.confirm('使用本机进度');await blank.status(/已(停止|阻止)旧版覆盖/);
 assert.equal(remote.payload,protectedMail);
 await blank.download('读取云端');
 // A concurrent change between read and commit must not merge or lose records.
 await blank.open('cloud');race=true;
 await blank.page.evaluate(async()=>{
  chronicle.runs++;if(!saveGame())throw Error('dirty local write');
  await sdcCloud.check()
 });
 await blank.status('另一设备已经保存');assert.equal(remote.payload,protectedMail);
 await blank.download('读取云端');await blank.page.close();
 const gitOnly=await device();
 await gitOnly.status('请比较本机与云端存档');await gitOnly.connect();
 await gitOnly.confirm('上传本机进度');await gitOnly.status(/已(停止|阻止)旧版覆盖/);
 assert.equal(gitFile.content,protectedFile);
 gitRace=true;await gitOnly.confirm('读取 GitHub','读取');await gitOnly.status('刚刚发生变化');
 assert.equal((await gitOnly.read()).version,31);
 await gitOnly.download('读取 GitHub');
 assert.deepEqual(writes,[31,33]);assert.equal(gitFile.content,protectedFile);
 await gitOnly.page.close();await live.page.close();

 // A migrated, sold-out archive may have no trophies, inventory or run stats.
 // On a changed revision a dirty archive must require a choice. A genuinely
 // new profile in the same situation can recover its same-version cloud row.
 const retired=structuredClone(fresh);
 retired.version=33;retired.exProfile.returned=['exUltimateCurio'];
 retired.exProfile.emberHeart={v:1,legacy:true,firstDay:null,firstZone:null,returnTrips:0,lastTripId:null};
 const legacy=await device({data:retired,revision:remote.revision-1});
 await legacy.click('刷新');await legacy.status('云端版本已变化');
 assert.deepEqual((await legacy.read()).exProfile.emberHeart,retired.exProfile.emberHeart);
 assert.equal(remote.payload,protectedMail);
 await legacy.download('读取云端');await legacy.page.close();
 const progressed=structuredClone(fresh);progressed.chronicle.runs=7;
 remote=row(progressed,9);
 const restore=await device({data:fresh,revision:8});
 await restore.page.evaluate(()=>sdcCloud.check());
 await restore.page.waitForFunction(()=>chronicle.runs===7);
 assert.equal((await restore.read()).chronicle.runs,7);
 assert.equal(remote.revision,9);assert.deepEqual(errors,[]);
 const result={baseBuild,baseline,mode:'mock-transports',calls,gitWrites:writes,gitReads:reads,
  readback:{version:33,firstZone:expected.firstZone,returnTrips:expected.returnTrips},
  oldClientBlocked:true,missingRpcBlocked:true,revisionConflict:true,shaConflict:true,
  retiredArchiveProtected:true,blankRecovered:true};
 audit('m7-sync.json',result);
 console.log('M7 H18',JSON.stringify(result))
}finally{await browser.close()}
