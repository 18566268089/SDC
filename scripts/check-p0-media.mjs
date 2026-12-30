// P0.5 isolated media rehearsal, from SDC-pages on beta. No writes to docs/ or saves.
// NODE_PATH must resolve playwright-core and pngjs. Set SDC_BROWSER=msedge as needed.
// node scripts/check-p0-media.mjs              (verify and export to a new temp folder)
// node scripts/check-p0-media.mjs --record     (add movie; set FFMPEG executable or use PATH)
// Optional P0_MEDIA_OUT selects a NEW directory for the movie and JSON.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {mkdtempSync, mkdirSync, readFileSync, writeFileSync, unlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve, join, sep} from 'node:path';
import {execFileSync} from 'node:child_process';
import {capture,testLoopExit} from './p0-media-scene.mjs';

const require=createRequire(import.meta.url);
const {chromium}=require('playwright-core'),{PNG}=require('pngjs');
const root=resolve('docs'),assets=join(root,'assets/b35'),origin='https://sdc-p0-media.invalid';
const tmp=mkdtempSync(join(tmpdir(),'sdc-p0-media-'));
const record=process.argv.includes('--record'), ffmpeg=process.env.FFMPEG||'ffmpeg';
const digest=file=>createHash('sha256').update(readFileSync(file)).digest('hex');
if(record)execFileSync(ffmpeg,['-version'],{windowsHide:true});

// Rehearse exporting one clip using the current sword artwork and hand/tip anchors.
// Put the horizontal variant on a fresh row in the temporary atlas. No old build scripts.
const index=join(assets,'frames.js'),source=join(assets,'sword.png');
const raw=readFileSync(index,'utf8'),prefix='window.SDCB35=';
assert.ok(raw.startsWith(prefix));
const original=JSON.parse(raw.slice(prefix.length).trim().replace(/;$/,'')),book=structuredClone(original);
const before=()=>Object.fromEntries(['frames.js',...Object.keys(book).map(w=>w+'.png')].map(f=>[f,digest(join(assets,f))]));
const baseline=before();
const sword=book.sword,atlas=PNG.sync.read(readFileSync(source)),clip=sword.clips.riposte;
assert.deepEqual([atlas.width,atlas.height],[sword.width,sword.height]);
const row=atlas.height+1;
sword.height=row+Math.max(...clip.frames.map(f=>f.h))+1;
const demo=new PNG({width:sword.width,height:sword.height,fill:true});
PNG.bitblt(atlas,demo,0,0,atlas.width,atlas.height,0,0);
let x=1;
for(const f of clip.frames){
 assert.ok(f.sx>=0&&f.sy>=0&&f.sx+f.w<=atlas.width&&f.sy+f.h<=atlas.height);
 assert.ok(x+f.w<demo.width&&f.tip&&f.grip);
 PNG.bitblt(atlas,demo,f.sx,f.sy,f.w,f.h,x,row);
 f.sx=x;f.sy=row;x+=f.w+1;
}
const trial=join(tmp,'sword.png'),trialIndex=join(tmp,'frames.js');
writeFileSync(trial,PNG.sync.write(demo));writeFileSync(trialIndex,prefix+JSON.stringify(book)+';');
const check=PNG.sync.read(readFileSync(trial));
for(const [i,f] of clip.frames.entries()){
 const src=original.sword.clips.riposte.frames[i];
 const pixels=(img,v,y)=>{const k=4*((v.sy+y)*img.width+v.sx);return img.data.subarray(k,k+4*v.w)};
 for(let y=0;y<f.h;y++)assert.deepEqual(pixels(check,f,y),pixels(atlas,src,y));
}
for(const w of Object.keys(book))if(w!=='sword')assert.deepEqual(book[w],original[w]);
assert.equal(Object.keys(book).length,14);
const report={version:JSON.parse(readFileSync(join(root,'version.json'),'utf8')).version,
 gameSHA256:digest(join(root,'index.html')),atlas:{original:baseline,trial:digest(trial),row,frames:clip.frames.length},
 scope:'长剑 A · GM 木桩实战判定。两势标识、金色接触提示与命中后提前转防仅供视听打样。沿用现行伤害与姿态，无新数值。',scenes:[]};
const cases=[
 ['hit','决胜直刺',1],['multi','贯穿双目标',2],['air','距离不足',0],
 ['cover','石柱阻挡',0],['cancel','翻滚取消',0],['quiet','静音与低动态',1]
];
const rate=38400,fps=60,frames=144;
const browser=await chromium.launch({channel:process.env.SDC_BROWSER||'chrome',headless:true});
const errors=[],audio=[];
let count=0;
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 page.on('pageerror',err=>errors.push(err.stack));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.addInitScript(()=>{window.requestAnimationFrame=()=>0});
 await page.route('**/*',route=>{
  const url=new URL(route.request().url()),name=url.pathname.slice(1),path=resolve(root,name);
  if(url.origin!==origin||!path.startsWith(root+sep))return route.abort();
  if(name==='favicon.ico')return route.fulfill({status:204});
  const variant={'assets/b35/frames.js':trialIndex,'assets/b35/sword.png':trial};
  return route.fulfill({path:variant[name]||path});
 });
 if(record)await page.exposeFunction('saveP0Frame',data=>{
  writeFileSync(join(tmp,'f'+count+'.png'),Buffer.from(data,'base64'));count++;
 });
 await page.goto(origin+'/index.html');
 await page.waitForFunction(()=>d3Active(),null,{polling:50,timeout:10000});
 for(const [index,[key,title,expected]] of cases.entries()){
  const {pcm,...scene}=await page.evaluate(capture,{key,title,index,record,rate,fps,frames,row});
  const {events,sounds,peak,contact,targets}=scene;
  const hits=events.filter(e=>e.phase==='命中'&&e.kind==='heavy');
  console.log(key,{hits:hits.length,peak,frame:contact?.frame,sounds:sounds.map(s=>s.cue)});
  assert.ok(scene.parry!=null&&scene.start>scene.parry&&scene.returnAt>scene.start);
  assert.equal(hits.length,expected,key+' GM hits');
  assert.equal(new Set(hits.map(e=>e.target)).size,expected);
  assert.equal(events.filter(e=>e.phase==='起手'&&e.kind==='heavy').length,1);
  if(key==='cancel'){
   assert.equal(contact,null);assert.ok(events.some(e=>e.phase==='取消'&&e.kind==='heavy'));
  }else{
   assert.ok(contact);assert.equal(contact.pose,clip.active[0]);
   assert.ok(Math.abs(contact.reach-contact.tip[0])<=1,key+' sword alignment');
   assert.equal(contact.drawnRow,row);
   assert.equal(targets.filter(v=>v.inShape&&v.visible).length,expected);
   if(key==='cover')assert.ok(targets.some(v=>v.inShape&&!v.visible));
   if(key==='air')assert.ok(targets.every(v=>!v.inShape));
   assert.ok(hits.every(v=>v.frame===contact.frame));
  }
  if(key==='quiet'){
   assert.equal(peak,0);assert.equal(sounds.length,0);
   assert.deepEqual(events.map(e=>[e.phase,e.frame,e.paid,e.refunded]),report.scenes[0].events.map(e=>[e.phase,e.frame,e.paid,e.refunded]));
  }else{
   assert.ok(peak>0&&peak<1,key+' PCM peak');
   assert.equal(sounds.find(s=>s.cue.endsWith('/parry'))?.frame,scene.parry);
   assert.equal(sounds.filter(s=>s.cue.endsWith('/release')).length,key==='cancel'?0:1);
   const strike=sounds.filter(s=>s.cue.endsWith('/damage')&&s.frame>=scene.start);
   assert.equal(strike.length,expected?1:0,key+' main sound');
   if(expected)assert.equal(strike[0].frame,contact.frame);
  }
  assert.equal(events.some(e=>e.phase==='试样转防'),!!expected);
  assert.ok(scene.guarding);
  report.scenes.push(scene);audio.push(Buffer.from(pcm,'base64'));
 }
 report.windTrial=await page.evaluate(testLoopExit);
 for(const result of report.windTrial){
  assert.ok(result.heldPeak>0&&result.tailPeak===0&&result.ends===1,JSON.stringify(result))
 }
 console.log('loop exit',report.windTrial.map(v=>v.reason));
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
assert.deepEqual(before(),baseline);
const out=process.env.P0_MEDIA_OUT?resolve(process.env.P0_MEDIA_OUT):tmp;
if(out!==tmp)mkdirSync(out);
writeFileSync(join(out,'longsword.json'),JSON.stringify({fps,framesPerScene:frames,...report},null,2)+'\n');
if(record){
 assert.equal(count,frames*cases.length);
 const stereo=Buffer.concat(audio);
 assert.equal(stereo.length,4*count*rate/fps);
 const audioFile=join(tmp,'sfx.pcm');
 writeFileSync(audioFile,stereo);
 execFileSync(ffmpeg,['-nostdin','-v','error','-framerate',String(fps),'-i',join(tmp,'f%d.png'),'-f','s16le','-ar',String(rate),'-ac','2','-i',audioFile,
  '-c:v','libx264','-crf','19','-pix_fmt','yuv420p','-af','volume=6dB','-c:a','aac','-ar','48000','-b:a','160k','-movflags','+faststart',join(out,'longsword.mp4')],{windowsHide:true});
 for(let i=0;i<count;i++)unlinkSync(join(tmp,'f'+i+'.png'));
 unlinkSync(audioFile);
}
console.log({out,tmp,record,unchanged:Object.keys(baseline).length});
