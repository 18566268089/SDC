// From SDC-pages run node scripts/check-p34-media.mjs [--record].
// NODE_PATH must resolve playwright-core. SDC_BROWSER, FFMPEG and P34_MEDIA_OUT are optional.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,unlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,join,sep} from 'node:path';
import {execFileSync} from 'node:child_process';
import {capture} from './p34-media-scene.mjs';

const {chromium}=createRequire(import.meta.url)('playwright-core');
const root=resolve('docs'),origin='https://sdc-p34-media.invalid';
const tmp=mkdtempSync(join(tmpdir(),'sdc-p34-media-'));
const record=process.argv.includes('--record'),ffmpeg=process.env.FFMPEG||'ffmpeg';
// Pin the exact bytes of each file at first load for the entire recording.
const files=new Map();
const fps=60,rate=38400,report={fps,rate,assets:{},scenes:[],interrupts:[]};
const cases=[
 ['dance','sabre','A',42,126,'撩月、换位与回身切'],
 ['quiet','sabre','A',42,126,'静音、低动态与低画质'],
 ['full','sabre','A',49,109,'原地满月回旋与双目标回耐'],
 ['return','sabre','A',45,134,'侧向回旋接折返斩'],
 ['blood','sabre','B',43,139,'血月四拍与追斩'],
 ['step','sabre','B',43,100,'乱舞提前转错步'],
 ['early','sabre','B',43,92,'轻点重击只出首拍'],
 ['empty','sabre','A',184,92,'回旋落空'],
 ['noStop','sabre','A',49,109,'关闭顿帧'],
 ['lights','spear','A',78,135,'快刺、横扫与上挑'],
 ['inner','spear','A',22,76,'贴身命中'],
 ['mid','spear','A',55,76,'中段命中'],
 ['tip','spear','A',84,76,'枪尖命中'],
 ['cover','spear','A',85,76,'高掩体截断'],
 ['chain','spear','A',80,138,'贯穿与转腰接扫'],
 ['reverse','spear','A',105,102,'闪避接回马枪'],
 ['tap','spear','B',52,98,'点按旋枪与终结横扫'],
 ['whirl','spear','B',47,186,'双目标旋枪、积满与松手'],
 ['deflect','spear','B',86,150,'拦弹与整圈枪尖'],
 ['crowd','spear','B',54,150,'八目标与多枚飞弹'],
 ['warning','spear','B',45,226,'首领预警与旋枪'],
 ['dry','spear','B',48,156,'低耐提示与耗尽收势'],
 ['cancel','spear','B',48,111,'失焦打断旋枪'],
 ['miss','spear','B',190,108,'旋枪落空']
];
// Run the remaining exit paths separately, keeping the film at normal speed.
const interrupts=['roll','mute','scene','disconnect','pointercancel'].map(probe=>['cancel','spear','B',48,134,probe,probe]);
const browser=await chromium.launch({channel:process.env.SDC_BROWSER||'chrome',headless:true});
const errors=[],audio=[];
let count=0;
try{
 if(record)execFileSync(ffmpeg,['-version'],{windowsHide:true});
 for(const [key,weapon,branch,dist,frames,title,probe] of cases.concat(interrupts)){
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
  if(record)await page.exposeFunction('saveP34Frame',data=>{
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
  const {pcm,...scene}=await page.evaluate(capture,{key,title,weapon,branch,dist,frames,record:record&&!probe,rate,fps,probe});
  if(probe){
   const {created,ended,tail,starts,stops,effects}=scene;
   assert.equal(created,ended,probe+' source cleanup');assert.equal(tail,0,probe+' PCM tail');
   assert.equal(starts.length,1);assert.equal(stops.length,1);
   assert.ok(starts[0]<40&&stops[0]>=40&&stops[0]<=43,probe+' loop cutoff');
   if(probe!=='mute')assert.ok(!effects.some(e=>e.phase==='finish'),probe+' accidental finisher');
   report.interrupts.push({probe,interruptFrame:40,starts,stops,created,ended,tail});
   await page.close();assert.deepEqual(errors,[]);continue
  }
  console.log(key,scene.peak.toFixed(3),scene.stop,scene.starts,scene.stops,
   scene.sounds.map(s=>s.cue.split('/').at(-1)+'@'+s.frame).join(','),
   scene.poses.map(s=>s.clip+'('+s.pose+'/'+s.phase+')').join(','),
   scene.effects.map(v=>v.cue||v.k).join(','));
  report.scenes.push(scene);audio.push(Buffer.from(pcm,'base64'));
  await page.close();
  assert.deepEqual(errors,[]);
 }
}finally{await browser.close()}
const out=process.env.P34_MEDIA_OUT?resolve(process.env.P34_MEDIA_OUT):tmp;
if(out!==tmp)mkdirSync(out);
writeFileSync(join(out,'p34.json'),JSON.stringify(report,null,2)+'\n');
console.log({out,tmp,record});
for(const s of report.scenes){
 const {key,peak,sounds,effects,events,poses,track,rumble}=s;
 const frames=name=>sounds.filter(x=>x.cue.endsWith('/'+name)).map(x=>x.frame);
 const hits=events.filter(x=>x.phase==='命中');
 const count=(k,n)=>assert.equal(frames(k).length,n,key+' '+k);
 assert.ok(key==='quiet'?peak===0&&!sounds.length:peak>0&&peak<1,key+' PCM');
 assert.equal(s.ended,s.created,key+' audio source cleanup');
 assert.equal(s.tail,0,key+' last 100 ms PCM');
 assert.equal(s.starts.length,s.stops.length,key+' lingering wind');
 assert.ok(frames('damage').every(f=>hits.some(e=>e.frame===f)),key+' contact audio');
 assert.ok(s.measure.voiceMax<=26,key+' D5 budget');
 const cue=k=>effects.filter(e=>e.cue===k),slashes=effects.filter(e=>e.k==='slash');
 for(const slash of slashes)assert.ok(events.some(e=>e.phase==='接触'&&e.frame===slash.frame),key+' GM contact');
 if(key==='quiet'){
  const normal=report.scenes.find(s=>s.key==='dance');
  assert.deepEqual(track,normal.track);assert.deepEqual(events,normal.events);
  assert.equal(rumble.length,0);assert.equal(s.maxShake,0);
  assert.equal(cue('dance').length,1)
 }
 if(key==='dance'){
  assert.deepEqual(slashes.map(f=>f.active),[false,true,true]);
  assert.equal(cue('dance')[0].orb,true);
  assert.equal(effects.filter(f=>f.k==='essence').length,1);
  count('dance',1);count('slide',1);count('crescent',0);count('damage',3);
  assert.equal(rumble[0].frame,slashes[2].frame)
 }
 if(key==='blood'){
  assert.deepEqual(slashes.slice(0,4).map(s=>s.beat),[0,1,2,3]);
  assert.ok(slashes.slice(0,3).every(f=>f.arc<Math.PI));assert.equal(slashes[3].arc,Math.PI);
  assert.equal(slashes[4].variant,'chase');count('pursue',1);count('damage',5);
  assert.deepEqual(rumble.map(r=>r.frame),[slashes[3].frame]);
  assert.ok(poses.slice(0,3).every(p=>p.stop<poses[3].stop))
 }
 if(key==='step'||key==='early'){
  assert.ok(slashes.every(f=>f.arc<Math.PI));
  assert.equal(rumble.length,0);count('pursue',0);
  if(key==='step')assert.equal(slashes.at(-1).variant,'step');
  else {count('release',1);assert.equal(poses[0].clip,'slash1')}
 }
 if(key==='full'||key==='noStop'){
  count('repay',1);count('damage',1);
  assert.equal(hits.length,2);assert.equal(rumble.length,1);
  assert.equal(s.stop===0,key==='noStop')
 }
 if(key==='return'){count('reprise',1);count('slide',2);assert.equal(slashes[1].variant,'return')}
 if(key==='lights'){
  assert.deepEqual(poses.map(p=>p.clip),['slash1','spin','slash3']);
  assert.deepEqual(poses.map(p=>p.h),[1,1,2]);count('damage',3)
 }
 if(['tip','mid','inner'].includes(key)){assert.equal(cue(key).length,1);count('damage',1)}
 if(key==='chain'){
  count('damage',3);assert.equal(hits.length,6);assert.equal(rumble.filter(r=>r.strength==='heavy').length,1);
  assert.equal(poses[2].phase,'横扫')
 }
 if(key==='reverse'){count('reverse',1);assert.equal(cue('tip').length,1);assert.ok(poses[0].follow)}
 if(key==='cover')assert.ok(slashes[0].reach<47);
 if(['cover','empty','miss'].includes(key)){
  count('damage',0);assert.equal(s.stop,0);assert.equal(s.maxShake,0);assert.equal(rumble.length,0)
 }
 if(s.weapon==='spear'&&s.branch==='B'){
  const finish=slashes.filter(f=>f.phase==='finish'),held=!['tap','miss'].includes(key);
  count('whirl',Number(held));assert.equal(s.starts.length,Number(held));
  if(key==='cancel'){
   assert.equal(finish.length,0);assert.ok(s.stops[0]<=43);assert.equal(rumble.length,0)
  }else{
   assert.equal(finish.length,1);assert.ok(finish[0].reach>slashes[0].reach);
   if(held)assert.ok(s.stops[0]<finish[0].frame,key+' wind before contact')
  }
 }
 if(key==='whirl'){
  assert.ok(poses.length>7&&poses.slice(0,-1).every(p=>p.stop===0));
  count('crest',1);count('damage',poses.length);
  assert.equal(cue('tip').length,2);assert.equal(rumble.length,1)
 }
 if(key==='deflect'){
  count('deflect',1);assert.equal(cue('deflect').length,2);
  assert.equal(rumble.filter(v=>v.strength==='light').length,1)
 }
 if(key==='crowd'){assert.ok(cue('deflect').length>=8);assert.ok(hits.length>=8*slashes.length)}
 if(key==='warning')assert.ok(slashes.some(f=>s.warnings.includes(f.frame)));
 if(key==='dry'){count('reserve',1);assert.ok(s.stops[0]<s.inputs.find(v=>!v.on).frame)}
}
for(const key of ['index.html','assets/b35/frames.js','assets/b35/spear.png','assets/b35/sabre.png'])assert.ok(report.assets[key],key);
if(record){
 assert.equal(count,cases.reduce((sum,item)=>sum+item[4],0));
 const stereo=Buffer.concat(audio);
 assert.equal(stereo.length,4*count*rate/fps);
 const audioFile=join(tmp,'sfx.pcm');
 writeFileSync(audioFile,stereo);
 execFileSync(ffmpeg,['-nostdin','-v','error','-framerate',String(fps),'-i',join(tmp,'f%d.png'),'-f','s16le','-ar',String(rate),'-ac','2','-i',audioFile,
  '-c:v','libx264','-crf','19','-pix_fmt','yuv420p','-c:a','aac','-ar','48000','-b:a','160k','-movflags','+faststart',join(out,'p34.mp4')],{windowsHide:true});
 for(let i=0;i<count;i++)unlinkSync(join(tmp,'f'+i+'.png'));
 unlinkSync(audioFile)
}
