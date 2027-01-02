// GM training, unchanged shipping renderer, B35 sheets and weapon rules.
// Each scenario gets a fresh browser page, its own storage and a combat-only mix.
export async function capture({key,title,weapon,branch,record,rate,fps,frames,dist,probe}){
 const quiet=key==='quiet',inputs=[],sounds=[],events=[],track=[],effects=[],poses=[];
 const check=(ok,msg)=>{if(!ok)throw Error(key+' '+msg)};
 let seed0=528642;
 Math.random=()=>((seed0=(Math.imul(seed0,1664525)+1013904223)>>>0)/4294967296);
 init();readyToSave=true;pendingStoryQueue=[];dialogueState=null;modal=null;
 toggleGMMode();pendingStoryQueue=[];dialogueState=null;phase='play';modal='';
 p.gear.fill(null);p.gear[0]=loot(weapon,0);
 if(!career.unlockedWeapons.includes(weapon))career.unlockedWeapons.push(weapon);
 career.weaponXp[weapon]=mastery.kills[4];career.weaponBranches[weapon]=branch;
 startGMTraining(false);
 for(let i=0;i<200&&!d3Active();i++)await new Promise(ok=>setTimeout(ok,20));
 check(d3Active()&&weaponBranch()===branch,'atlas or branch');
 gfxSettings.quality=quiet?'low':'high';
 Object.assign(audioSettings,{volume:.65,mute:quiet,music:0,motion:!quiet,rumble:!quiet,halt:key!=='noStop'});
 // Suspend at each 60 Hz boundary, so the game's Web Audio scheduling matches the video.
 const ac=new OfflineAudioContext(2,frames*rate/fps,rate),out=ac.createGain();
 // Listen to native ended events without changing any schedules or level automation.
 let created=0,ended=0,liveMax=0,fxMax=0,voiceMax=0;
 const costs=[],warnings=[];
 const starts=[],stops=[],rumble=[];
 const platform=window.sdcPlatform;
 window.sdcPlatform={...platform,haptic:strength=>rumble.push({frame,strength})};
 for(const key of ['createBufferSource','createOscillator']){
  const make=ac[key].bind(ac);
  ac[key]=(...args)=>{
   const node=make(...args);created++;liveMax=Math.max(liveMax,created-ended);
   node.addEventListener('ended',()=>{ended++;if(node.loop)stops.push(frame)},{once:true});
   const start=node.start.bind(node);
   node.start=(...args)=>{if(node.loop)starts.push(frame);return start(...args)};
   return node
  }
 }
 const bank=await loadAudioBank(),pcm=new Int16Array(Uint8Array.from(atob(bank.pcm),v=>v.charCodeAt(0)).buffer);
 Object.assign(audioEngine,{ac,out,buffers:{},recent:new Map(),playing:new Set()});
 for(const name of new Set(Object.values(mix).flat().map(l=>l[0]).concat(['steel','rush','glint','chop','slice','crack','glass','stepA']))){
  const [offset,n]=bank.slices[name],b=ac.createBuffer(1,n,24000);
  b.copyToChannel(Float32Array.from(pcm.subarray(offset,offset+n),v=>v/32768),0);audioEngine.buffers[name]=b
 }
 out.gain.value=audioSettings.volume;out.connect(ac.destination);
 let frame=0;
 window.B35Feedback={active:()=>true,note:(name,s)=>{
  if(name==='sound'&&s.status==='scheduled'){
   sounds.push({frame,cue:s.cue,time:s.audioTime,layers:s.layers});
   voiceMax=Math.max(voiceMax,s.voices||0)
  }
 }};
 const post=gmTraining.post,startX=W/2-65;
 p.x=startX;post.home.x=post.x=p.x+dist;
 walls=[];sceneryProps=[];
 if(key==='cover')addProp('obelisk',p.x+47,p.y+1,0,13);
 if(['chain','whirl','full','noStop','deflect'].includes(key)){
  const e=spawn('bone',p.x+38,p.y+6);
  Object.assign(e,{trainingPost:true,aggro:true,speed:0,r:post.r,h:post.h,delay:0})
 }
 if(key==='dance'||quiet){trip.flags.moonDance=8;trip.flags.moonTime=2}
 if(key==='blood'){post.bleedStacks=3;post.bleed=4;post.bleedTick=.5}
 if(key==='crowd')for(let i=1;i<8;i++){
  const angle=i*Math.PI/4,e=spawn('bone',p.x+dist*Math.cos(angle),p.y+dist*depth*Math.sin(angle));
  Object.assign(e,{trainingPost:true,aggro:true,speed:0,r:post.r,h:post.h,delay:0})
 }
 const boss=key==='warning'?spawn('matron',p.x-142,p.y-15):null;
 if(boss){buildLanes();Object.assign(boss,{aggro:true,speed:0,cd:60,wait:60})}
 gmFlags.god=false;
 const film=surface(960,540),g=film.getContext('2d');
 const pad=n=>String(n).padStart(3,'0');
 const controls=new Set();
 function button(k,on){
  if(on===controls.has(k))return;
  inputs.push({frame,k,on});
  if(on){controls.add(k);controlDown(k,'p34')}else{controls.delete(k);controlUp(k,'p34')}
 }
 const tap=(k,at,duration)=>{if(frame===at)button(k,true);if(frame===at+duration)button(k,false)};
 function orb(distance,travel){
  orbs.push({x:p.x+distance,y:p.y,owner:post,a:PI,v:(distance-7)*fps/travel,r:4,age:0})
 }
 const resource=()=>weapon==='spear'?branch==='B'?p.act?.spearH||0:trip.flags.spearMark?.layers||0:trip.flags.moonDance||0;
 let stop=0,exitAt=null,maxShake=0,contactAt=-30,contacts=0;
 const seen=new WeakSet();
 const slices=Array.from({length:frames-1},(_,i)=>ac.suspend((i+1)/fps));
 let renderPromise;
 for(;frame<frames;frame++){
  if(frame)await slices[frame-1];
  check(Math.abs(ac.currentTime-frame/fps)<.003,'audio clock '+frame);
  const before=gmCombat.events[0];
  if(key==='dance'||quiet||key==='lights'){
   tap('light',8,62);
   if(p.act?.combo===2)button('light',false);
   if(weapon==='sabre'){
    if(p.act?.combo===0&&p.act.hit)keys.add('KeyS');else if(p.act?.combo===1)keys.delete('KeyS')
   }
  }else if(['inner','mid','tip','cover'].includes(key))tap('light',9,4);
  else if(key==='reverse'){
   tap('roll',8,3);tap('light',40,4)
  }else if(key==='chain'){
   tap('light',8,3);tap('heavy',32,5);tap('light',72,4)
  }else if(['whirl','deflect','dry','cancel','warning','crowd'].includes(key)){
   if(key==='dry'&&frame===8)p.st=heavyStaminaCost()+12;
   tap('heavy',8,key==='whirl'?111:key==='dry'?124:65);
   if(key==='deflect'&&frame===26){orb(95,14);orb(92,13)}
   if(boss&&frame===12)specialCast(boss);
   if(key==='crowd'&&frame===26)for(let i=0;i<10;i++)orb(98+i*2,18+i);
   if(key==='cancel'&&frame===40){
    if(probe==='roll')button('roll',true);
    else if(probe==='mute'){audioSettings.mute=true;updateSound()}
    else if(probe==='scene')resetGMTraining();
    else{resetInput(probe||'blur');controls.clear()}
   }
   if(probe==='roll'&&frame===43)button('roll',false);
  }else if(key==='blood'||key==='return'||key==='step'){
   if(key==='return'&&frame===8)keys.add('KeyS');
   if(frame===10)keys.delete('KeyS');
   tap('heavy',8,key==='return'?3:key==='step'?24:57);
   const kind=sabreExit(trip.flags);
   if(exitAt==null&&kind===(key==='blood'?'chase':key))exitAt=frame;
   if(exitAt!=null){
    if(key==='return'&&frame===exitAt+2)keys.add('KeyW');
    tap('light',exitAt+2,3);
    if(key==='return'&&frame===exitAt+5)keys.delete('KeyW')
   }
  }else tap('heavy',8,4);
  const now=performance.now();
  step(1/fps);render();costs.push(performance.now()-now);
  fxMax=Math.max(fxMax,fx.length);
  if(boss?.cast?.z)warnings.push(frame);
  const sample=heroSheetSample(),a=p.act;
  if(hitstop>0&&audioSettings.halt)stop++;
  maxShake=Math.max(maxShake,shake);
  for(const f of fx)if(!seen.has(f)){
   seen.add(f);
   if(['weapon34','slash','essence'].includes(f.k))
    effects.push({frame,k:f.k,cue:f.cue,reach:f.renderReach??f.r,arc:f.arc,x:f.x,y:f.y,
     active:f.moonActive,beat:f.sabreBeat,phase:f.spearPhase,orb:f.orb,variant:f.sabreVariant});
   if(f.k==='slash')poses.push({frame,clip:sample.clip,pose:sample.frame,phase:sample.phase,tip:sample.cell.tip,
    h:resource(),stop:hitstop,shake,follow:a?.follow})
  }
  const recent=gmCombat.events.slice(0,before?gmCombat.events.indexOf(before):undefined);
  events.push(...recent.reverse().map(e=>({...e,frame})));
  const pose=[sample.clip,sample.frame,Math.round(p.x-startX),Math.round(p.y-post.y),resource(),a?.spearPhase||'',Number(hitstop.toFixed(3))];
  if(!track.length||pose.some((v,i)=>track.at(-1)[i+1]!==v))track.push([frame,...pose]);
  if(record){
   // Only identifiers and observed telemetry in the matte. All action pixels
   // come from the game canvas, including indicators, impacts and occlusion.
   g.imageSmoothingEnabled=false;g.fillStyle='#0d1523';g.fillRect(0,0,960,540);
   g.drawImage(ctx.canvas,80,90,480,208,0,62,960,416);
   const label=(v,x,y,size,col='#eef4ff',right=false)=>{
    g.fillStyle=col;g.font='600 '+size+'px "Microsoft YaHei",sans-serif';
    g.textAlign=right?'right':'left';g.fillText(v,x,y)
   };
   const gold=weapon==='sabre'?'#ff9fbb':branch==='B'?'#82deff':'#ffdc8a';
   label((weapon==='spear'?'长枪':'弯刀')+' '+branch,28,40,23,gold);
   label(title,154,40,24);label('训练场  /  60 FPS',930,40,18,'#aab9cb',true);
   label((weapon==='spear'?branch==='B'?'旋击  ':'刻痕  ':'月舞  ')+resource(),28,518,21,gold);
   label('耐力  '+Math.floor(p.st),162,518,18);
   label(sample.phase==='命中'?'出枪':sample.phase||'',314,518,19,gold);
   if(recent.some(e=>e.phase==='接触')){
    contactAt=frame;contacts=recent.filter(e=>e.phase==='命中'&&e.type==='weapon').length
   }
   if(frame-contactAt<11){
    label('判定 F'+pad(contactAt),520,518,17,gold);
    label(contacts?'命中 '+contacts:'落空',646,518,18,contacts?'#f0d79a':'#bdc5d4')
   }
   label('F '+pad(frame)+'  /  '+pad(frames-1),930,518,18,'#aab9cb',true);
   g.fillStyle=gold;g.fillRect(0,475,960*(frame+1)/frames,3);
   await window.saveP34Frame(film.toDataURL('image/png').split(',')[1])
  }
  if(!frame)renderPromise=ac.startRendering();else await ac.resume()
 }
 const wave=await renderPromise,data=new Int16Array(wave.length*2);
 for(let i=0;i<10&&ended!==created;i++)await new Promise(resolve=>setTimeout(resolve,10));
 let peak=0,tail=0;
 for(let j=0;j<2;j++){
  const channel=wave.getChannelData(j);
  for(let i=0;i<wave.length;i++){
   peak=Math.max(peak,Math.abs(channel[i]));
   if(i>wave.length-rate*.1)tail=Math.max(tail,Math.abs(channel[i]));
   data[2*i+j]=Math.round(channel[i]*32767)
  }
 }
 let binary='';const bytes=new Uint8Array(data.buffer);
 for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
 costs.sort((a,b)=>a-b);
 const measure={ms50:costs[Math.floor(frames*.5)],ms95:costs[Math.floor(frames*.95)],over33:costs.filter(v=>v>33.33).length,
  liveMax,voiceMax,fxMax,atlasRGBA:b35Image.width*b35Image.height*4};
 return {key,title,weapon,branch,frames,inputs,events,sounds,effects,poses,stop,maxShake,exitAt,rumble,peak,created,ended,tail,starts,stops,warnings,measure,
  trackLegend:'frame,clip,pose,footX,footY,resource,spearPhase,hitstop',track,pcm:btoa(binary)}
}
