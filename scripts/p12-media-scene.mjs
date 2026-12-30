// GM training, unchanged shipping renderer, B35 sheets and weapon rules.
// Each scenario gets a fresh browser page, its own storage and a combat-only mix.
export async function capture({key,title,weapon,branch,record,rate,fps,frames,dist}){
 const quiet=key==='quiet',inputs=[],sounds=[],events=[],track=[],effects=[],poses=[];
 const check=(ok,msg)=>{if(!ok)throw Error(key+' '+msg)};
 let seed0=528642;
 Math.random=()=>((seed0=(Math.imul(seed0,1664525)+1013904223)>>>0)/4294967296);
 init();readyToSave=true;pendingStoryQueue=[];dialogueState=null;modal=null;
 toggleGMMode();pendingStoryQueue=[];dialogueState=null;phase='play';modal='';
 p.gear.fill(null);p.gear[0]=loot(weapon,0);
 if(!career.unlockedWeapons.includes(weapon))career.unlockedWeapons.push(weapon);
 career.weaponXp[weapon]=mastery.kills[2];career.weaponBranches[weapon]=branch;
 startGMTraining(false);
 if(key==='auto'){career.skills.owned.shieldCharge=3;career.skills.equipped.dash='shieldCharge'}
 for(let i=0;i<200&&!d3Active();i++)await new Promise(ok=>setTimeout(ok,20));
 check(d3Active()&&weaponBranch()===branch,'atlas or branch');
 gfxSettings.quality=quiet?'low':'high';
 Object.assign(audioSettings,{volume:.65,mute:quiet,music:0,motion:!quiet,rumble:!quiet,halt:key!=='noStop'});
 // Suspend at each 60 Hz boundary, so the game's Web Audio scheduling matches the video.
 const ac=new OfflineAudioContext(2,frames*rate/fps,rate),out=ac.createGain();
 // Listen to native ended events without changing any schedules or level automation.
 let created=0,ended=0;
 for(const key of ['createBufferSource','createOscillator']){
  const make=ac[key].bind(ac);
  ac[key]=(...args)=>{
   const node=make(...args);created++;
   node.addEventListener('ended',()=>ended++,{once:true});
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
  if(name==='sound'&&s.status==='scheduled')sounds.push({frame,cue:s.cue,time:s.audioTime,layers:s.layers})
 }};
 const post=gmTraining.post,startX=W/2-65;
 p.x=startX;post.home.x=post.x=p.x+dist;
 walls=[];sceneryProps=[];
 if(key==='cover'||key==='blocked'){
  addProp('obelisk',p.x+(key==='blocked'?47:74),p.y+1,0,13);
  check(walls.length===1,'missing obelisk')
 }
 if(key==='multi'||key==='wind'||key==='moon'){
  const e=spawn('bone',p.x+70,p.y);
  Object.assign(e,{trainingPost:true,aggro:true,speed:0,r:post.r,h:post.h,delay:0})
 }
 const film=surface(960,540),g=film.getContext('2d');
 const pad=n=>String(n).padStart(3,'0');
 const controls=new Set();
 function button(k,on){
  if(on===controls.has(k))return;
  inputs.push({frame,k,on});
  if(on){controls.add(k);controlDown(k,'p12')}else{controls.delete(k);controlUp(k,'p12')}
 }
 const tap=(k,at,duration)=>{if(frame===at)button(k,true);if(frame===at+duration)button(k,false)};
 function orb(distance,travel){
  orbs.push({x:p.x+distance,y:p.y,owner:post,a:PI,v:(distance-7)*fps/travel,r:4,age:0})
 }
 const resource=()=>weapon==='sword'?trip.flags.swordPower||0:trip.flags.katanaIntent||0;
 const defense=['parry','multi','quiet','noStop','block','break'].includes(key);
 const iai=['chain','sakura','moon','backstep','blocked'].includes(key);
 if(iai)trip.flags.katanaIntent=key==='chain'?6:10;
 if(defense)orb(55,key==='block'||key==='break'?40:26);
 if(key==='dodge')orb(85,23);
 let stop=0,readyAt=null,releaseAt=null,counterAt=null,guardAt=null;
 const seen=new WeakSet(),touched=new WeakSet();
 const slices=Array.from({length:frames-1},(_,i)=>ac.suspend((i+1)/fps));
 let renderPromise;
 for(;frame<frames;frame++){
  if(frame)await slices[frame-1];
  check(Math.abs(ac.currentTime-frame/fps)<.003,'audio clock '+frame);
  const before=gmCombat.events[0];
  if(key==='block'||key==='break'){
   tap('guard',4,57);if(key==='break'&&frame===31)p.st=1
  }else if(key==='auto')tap('dash',8,4);
  else if(defense){
   tap('guard',17,22);tap('heavy',57,4);
   if(p.act?.swordTier&&p.act.hit)button('guard',true)
  }else if(['single','slam','miss','cancel','wind'].includes(key)){
   if(frame===6&&['single','cancel','wind'].includes(key))triggerWeaponEmpower('gm');
   if(frame===14&&key==='cancel')triggerWeaponEmpower('gm');
   tap('heavy',23,4);if(key==='cancel')tap('roll',28,2)
  }else if(iai){
   if(frame===8)button('heavy',true);
   if(p.act?.chargeFull&&readyAt==null)readyAt=frame;
   if(readyAt!=null&&frame===readyAt+10){button('heavy',false);releaseAt=frame}
   if(key==='backstep')tap('light',91,3);
   if(p.act?.iaiDash&&counterAt==null&&['sakura','moon','backstep'].includes(key)){
    orb(38,3);counterAt=frame
   }
  }else if(key==='dodge'){
   tap('roll',14,2);tap('light',47,5)
  }else{
   tap('light',8,key==='cycle'?115:55);
   if(key==='lights'&&p.act?.combo===2&&p.act.hit){button('light',false);button('guard',true)}
  }
  step(1/fps);render();
  const sample=heroSheetSample(),a=p.act;
  if(hitstop>0&&audioSettings.halt)stop++;
  if(p.guard&&frame>=57&&guardAt==null)guardAt=frame;
  if(a?.hit&&['light','heavy'].includes(a.k)&&!touched.has(a)){
   touched.add(a);
   poses.push({frame,clip:sample.clip,pose:sample.frame,contact:b35Contact(sample.clip,sample.d),tip:sample.cell.tip,
    tier:a.swordTier,wave:a.swordWave,follow:a.follow,backstep:a.backStep,iai:a.iaiDash,reach:moveFor(a)?.reach})
  }
  for(const f of fx)if(!seen.has(f)){
   seen.add(f);
   if(['weaponCue','katanaBloom','fault','parry','slash'].includes(f.k))
    effects.push({frame,k:f.k,cue:f.cue,level:f.level,reach:f.reach,width:f.width,x:f.x,y:f.y})
  }
  const recent=gmCombat.events.slice(0,before?gmCombat.events.indexOf(before):undefined);
  events.push(...recent.reverse().map(e=>({...e,frame})));
  const pose=[sample.clip,sample.frame,Math.round(p.x-startX),resource(),p.guard,Number(hitstop.toFixed(3))];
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
   const gold=weapon==='katana'?'#ff9fbb':branch==='B'?'#82deff':'#ffdc8a';
   label((weapon==='sword'?'长剑':'太刀')+' '+branch,28,40,23,gold);
   label(title,154,40,24);label('训练场  /  60 FPS',930,40,18,'#aab9cb',true);
   label((weapon==='sword'?'剑势  ':'刀意  ')+resource(),28,518,21,gold);
   label('耐力  '+Math.floor(p.st),162,518,18);
   label('F '+pad(frame)+'  /  '+pad(frames-1),930,518,18,'#aab9cb',true);
   g.fillStyle=gold;g.fillRect(0,475,960*(frame+1)/frames,3);
   await window.saveP12Frame(film.toDataURL('image/png').split(',')[1])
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
 return {key,title,weapon,branch,frames,inputs,events,sounds,effects,poses,readyAt,releaseAt,guardAt,stop,peak,created,ended,tail,
  trackLegend:'frame,clip,pose,footX,resource,guard,hitstop',track,pcm:btoa(binary)}
}
