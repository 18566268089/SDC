// From SDC-pages run node scripts/check-p12-media.mjs [--record].
// NODE_PATH must resolve playwright-core. SDC_BROWSER, FFMPEG and P12_MEDIA_OUT are optional.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,unlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,join,sep} from 'node:path';
import {execFileSync} from 'node:child_process';
import {capture} from './p12-media-scene.mjs';

const {chromium}=createRequire(import.meta.url)('playwright-core');
const root=resolve('docs'),origin='https://sdc-p12-media.invalid';
const tmp=mkdtempSync(join(tmpdir(),'sdc-p12-media-'));
const record=process.argv.includes('--record'),ffmpeg=process.env.FFMPEG||'ffmpeg';
// Pin the exact bytes of each file at first load for the entire recording.
const files=new Map();
const fps=60,rate=38400,report={fps,rate,assets:{},scenes:[]};
const cases=[
 ['lights','sword','A',53,115,'三轻转防'],
 ['slam','sword','A',61,91,'坠剑'],
 ['block','sword','A',65,87,'普通格挡'],
 ['break','sword','A',65,87,'耐力不足'],
 ['auto','sword','A',115,88,'铁壁冲锋自动防御'],
 ['parry','sword','A',93,128,'手动招架与决胜直刺'],
 ['multi','sword','A',95,128,'多目标贯穿'],
 ['single','sword','A',72,88,'一势直刺'],
 ['miss','sword','A',192,87,'重击落空'],
 ['cancel','sword','A',104,87,'判定前翻滚'],
 ['cycle','sword','B',60,170,'第三剑回势与小剑气'],
 // Full wave from a stationary combo, 128 + 9 px of extension + 14 px post.
 ['far','sword','B',151,112,'远距剑气'],
 ['cover','sword','B',122,112,'障碍截断'],
 ['wind','sword','B',92,96,'御风重击'],
 ['circle','katana','A',49,111,'三轻圆切'],
 ['chain','katana','A',56,180,'普通重击转居合'],
 ['sakura','katana','A',105,157,'樱花见切与派生流血'],
 ['moon','katana','B',195,153,'绯月见切与回斩'],
 ['blocked','katana','B',118,134,'路径受阻收刀'],
 ['dodge','katana','A',45,116,'极闪接疾刺'],
 ['backstep','katana','A',32,143,'居合见切与回身疾刺'],
 ['quiet','sword','A',93,128,'静音与低动态'],
 ['noStop','sword','A',93,128,'关闭顿帧']
];
const browser=await chromium.launch({channel:process.env.SDC_BROWSER||'chrome',headless:true});
const errors=[],audio=[];
let count=0;
try{
 if(record)execFileSync(ffmpeg,['-version'],{windowsHide:true});
 for(const [key,weapon,branch,dist,frames,title] of cases){
  const page=await browser.newPage({viewport:{width:1280,height:720}});
  page.on('pageerror',err=>errors.push(err.stack));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await page.addInitScript(()=>{window.requestAnimationFrame=()=>0});
  await page.route('**/*',route=>{
   const url=new URL(route.request().url()),name=url.pathname.slice(1),path=resolve(root,name);
   if(url.origin!==origin||!path.startsWith(root+sep))return route.abort();
   if(name==='favicon.ico')return route.fulfill({status:204});
   if(!files.has(name)){
    const bytes=readFileSync(path);
    report.assets[name]=createHash('sha256').update(bytes).digest('hex');
    files.set(name,bytes)
   }
   return route.fulfill({path,body:files.get(name)})
  });
  if(record)await page.exposeFunction('saveP12Frame',data=>{
   writeFileSync(join(tmp,'f'+count+'.png'),Buffer.from(data,'base64'));count++
  });
  await page.goto(origin+'/index.html');
  assert.deepEqual(errors,[]);
  if(key==='noStop'){
   const settings=[];
   for(const enable of [false,true]){
    await page.evaluate(enable=>{
     init();pendingStoryQueue=[];dialogueState=null;phase='play';modal='';
     pauseView='settings';panel('pause');
     for(const id of ['vibrate','halt','rumble']){
      const checkbox=document.getElementById(id);
      if(!checkbox||!checkbox.getBoundingClientRect().width)throw Error('setting '+id+' not visible');
      if(checkbox.checked!==enable)checkbox.click()
     }
    },enable);
    await page.reload();
    const values=await page.evaluate(()=>[audioSettings.motion,audioSettings.halt,audioSettings.rumble]);
    assert.deepEqual(values,[enable,enable,enable]);settings.push(values)
   }
   report.reloadedSettings=settings
  }
  await page.waitForFunction(()=>d3Active(),null,{polling:50,timeout:10000});
  const {pcm,...scene}=await page.evaluate(capture,{key,title,weapon,branch,dist,frames,record,rate,fps});
  console.log(key,scene.peak.toFixed(3),scene.stop,scene.guardAt,
   scene.sounds.map(s=>s.cue.split('/').at(-1)+'@'+s.frame).join(','),
   scene.poses.map(s=>s.clip+'('+s.pose+'/'+s.contact+')').join(','),
   scene.effects.map(v=>v.cue||v.k).join(','));
  report.scenes.push(scene);audio.push(Buffer.from(pcm,'base64'));
  await page.close();
  assert.deepEqual(errors,[]);
 }
}finally{await browser.close()}
const out=process.env.P12_MEDIA_OUT?resolve(process.env.P12_MEDIA_OUT):tmp;
if(out!==tmp)mkdirSync(out);
writeFileSync(join(out,'p12.json'),JSON.stringify(report,null,2)+'\n');
console.log({out,tmp,record});
for(const s of report.scenes){
 const {key,peak,sounds,effects,events,poses,track}=s;
 const frames=name=>sounds.filter(x=>x.cue.endsWith('/'+name)).map(x=>x.frame);
 const cues=name=>effects.filter(x=>x.cue===name);
 const hits=events.filter(x=>x.phase==='命中');
 const count=(k,n)=>assert.equal(frames(k).length,n,key+' '+k);
 const last=track.at(-1)[4];
 assert.ok(key==='quiet'?peak===0&&!sounds.length:peak>0&&peak<1,key+' PCM');
 assert.equal(s.ended,s.created,key+' audio source cleanup');
 assert.equal(s.tail,0,key+' last 100 ms PCM');
 if(key==='quiet'){
  const normal=report.scenes.find(v=>v.key==='parry');
  assert.deepEqual(s.track,normal.track,'reduced motion timing');
  assert.deepEqual(s.events,normal.events,'muted combat results')
 }
 for(const pose of poses){
  assert.equal(pose.pose,pose.contact,key+' contact pose');
  assert.ok(events.some(e=>e.phase==='接触'&&e.frame===pose.frame),key+' GM contact');
 }
 assert.ok(frames('damage').every(f=>hits.some(e=>e.frame===f)),key+' contact audio');
 if(key==='lights'){count('release',3);assert.ok(s.guardAt>poses[2].frame)}
 if(key==='slam')assert.ok(effects.some(e=>e.k==='fault'&&e.frame===hits[0].frame));
 if(key==='block'){count('block',1);count('parry',0)}
 if(key==='break'){count('block',0);count('hurt',1);assert.equal(cues('shards').length,1)}
 if(key==='auto'){count('parry',0);count('power',0);assert.equal(cues('auto').length,1)}
 if(['parry','multi','noStop','quiet'].includes(key)){
  assert.equal(poses[0].tier,2);assert.equal(cues('decisive').length,1);
  assert.ok(s.guardAt>poses[0].frame);assert.equal(hits.length,key==='multi'?2:1);
  if(key!=='quiet'){count('parry',1);count('power',1);count('damage',1);count('release',1)}
  assert.equal(s.stop===0,key==='noStop')
 }
 if(key==='single'){assert.equal(poses[0].tier,1);assert.equal(cues('decisive').length,0)}
 if(['cover','miss','blocked','cancel'].includes(key)){
  count('damage',0);assert.equal(s.stop,0);assert.equal(hits.length,0);
  assert.ok(!effects.some(f=>f.k==='fault'||f.cue==='decisive'))
 }
 if(key==='cancel'){count('prime',1);count('roll',1);count('release',0)}
 if(key==='cycle'){
  assert.deepEqual(cues('wave').map(x=>x.level),[2,1,1,2]);count('power',2);count('damage',6)
 }
 if(key==='far'){assert.deepEqual(hits.map(x=>x.source),['剑气']);count('power',1);count('damage',1)}
 if(key==='cover'){
  count('power',0);assert.ok(cues('wave')[0].reach<report.scenes.find(v=>v.key==='far').effects.find(e=>e.cue==='wave').reach)
 }
 if(key==='wind'){
  count('damage',1);assert.equal(hits.length,4);assert.equal(last,1);
  assert.equal(poses[0].clip,'slash3');assert.equal(cues('wave')[0].level,3)
 }
 if(key==='circle'){count('circle',1);assert.equal(last,5)}
 if(key==='chain'){
  count('full',1);count('charged',1);count('chain',1);count('release',2);
  assert.ok(frames('full')[0]<frames('chain')[0]&&frames('chain')[0]<frames('charged')[0]);
  assert.equal(frames('release')[1],s.releaseAt)
 }
 if(key==='sakura'){
  count('counter',1);count('bloom',1);assert.equal(cues('gather').length,1);
  const flowers=hits.filter(e=>e.source==='见切刀花');
  assert.ok(flowers.length>1&&flowers.every(e=>e.frame===frames('bloom')[0]));
  assert.ok(events.some(e=>e.phase==='刀花流血'))
 }
 if(key==='moon'){
  count('counter',1);count('return',1);count('moon',1);count('damage',1);
  assert.equal(hits.filter(e=>e.source==='绯月回斩').length,2);
  const foot=track.filter(row=>row[0]>=frames('return')[0]);
  assert.equal(new Set(foot.map(row=>row[3])).size,1)
 }
 if(key==='blocked'){count('blocked',1);count('counter',0);count('release',0);assert.equal(last,10)}
 if(key==='dodge'||key==='backstep'){
  assert.ok(poses.at(-1).follow);count('ready',1);
  if(key==='backstep'){assert.ok(poses.at(-1).backstep>0);count('backstep',1)}
 }
}
for(const key of ['index.html','assets/b35/frames.js','assets/b35/sword.png','assets/b35/katana.png'])assert.ok(report.assets[key],key);
if(record){
 assert.equal(count,cases.reduce((sum,item)=>sum+item[4],0));
 const stereo=Buffer.concat(audio);
 assert.equal(stereo.length,4*count*rate/fps);
 const audioFile=join(tmp,'sfx.pcm');
 writeFileSync(audioFile,stereo);
 execFileSync(ffmpeg,['-nostdin','-v','error','-framerate',String(fps),'-i',join(tmp,'f%d.png'),'-f','s16le','-ar',String(rate),'-ac','2','-i',audioFile,
  '-c:v','libx264','-crf','19','-pix_fmt','yuv420p','-c:a','aac','-ar','48000','-b:a','160k','-movflags','+faststart',join(out,'p12.mp4')],{windowsHide:true});
 for(let i=0;i<count;i++)unlinkSync(join(tmp,'f'+i+'.png'));
 unlinkSync(audioFile)
}
