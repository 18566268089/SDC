// Runs in an isolated test page. Only use game artwork, action logic and combat sounds.
// The two pips, golden glint and early return to guard are local preview cues, not P1 rules.
export async function capture({key,title,index,record,rate,fps,frames,row}){
 const quiet=key==='quiet',inputs=[],sounds=[],events=[],track=[];
 const check=(ok,msg)=>{if(!ok)throw Error(key+' '+msg)};
 let seed0=528642;
 Math.random=()=>((seed0=(Math.imul(seed0,1664525)+1013904223)>>>0)/4294967296);
 if(index===0){
  init();readyToSave=true;pendingStoryQueue=[];dialogueState=null;modal=null;
  toggleGMMode();pendingStoryQueue=[];dialogueState=null;phase='play';modal='';
  p.gear.fill(null);p.gear[0]=loot('sword',0);career.weaponXp.sword=mastery.kills[2];career.weaponBranches.sword='A';
  startGMTraining(false)
 }else resetGMTraining();
 check(d3Active()&&b35Image.naturalHeight>row&&weaponBranch()==='A','atlas or branch');
 gfxSettings.quality=quiet?'low':'high';Object.assign(audioSettings,{volume:.65,mute:quiet,music:0,motion:!quiet});
 // One 60 Hz step = five exact Web Audio render quanta. Suspend between steps to
 // schedule on the engine clock. Load combat slices only, never connect the music bus.
 const ac=new OfflineAudioContext(2,frames*rate/fps,rate),out=ac.createGain();
 const bank=await loadAudioBank(),pcm=new Int16Array(Uint8Array.from(atob(bank.pcm),v=>v.charCodeAt(0)).buffer);
 Object.assign(audioEngine,{ac,out,buffers:{},recent:new Map(),playing:new Set()});
 for(const name of new Set(Object.values(mix).flat().map(layer=>layer[0]).concat(['steel','rush','glint','chop','slice','crack']))){
  const [offset,n]=bank.slices[name],b=ac.createBuffer(1,n,24000);
  b.copyToChannel(Float32Array.from(pcm.subarray(offset,offset+n),v=>v/32768),0);audioEngine.buffers[name]=b;
 }
 out.gain.value=audioSettings.volume;out.connect(ac.destination);
 let frame=0;
 window.B35Feedback={active:()=>true,note:(name,s)=>{
  if(name==='sound'&&s.status==='scheduled')sounds.push({frame,cue:s.cue,time:s.audioTime,layers:s.layers})
 }};
 const post=gmTraining.post,dist=key==='air'?160:key==='cover'?129:110;
 const startX=W/2-55;
 p.x=startX;post.home.x=post.x=p.x+dist;
 if(key==='multi'){
  const e=spawn('bone',p.x+74,p.y);
  Object.assign(e,{trainingPost:true,aggro:true,speed:0,r:post.r,h:post.h,delay:0})
 }
 walls=[];sceneryProps=[];
 if(key==='cover'){
  addProp('obelisk',p.x+113,p.y+1,0,12);
  check(walls.length===1,'missing obelisk')
 }
 const film=surface(960,540),g=film.getContext('2d');
 let parry=null,contact=null,targets=[],start=null,returnAt=null,pips=0;
 function button(k,down){
  inputs.push({frame,k,down});
  if(down)controlDown(k,'p0');else controlUp(k,'p0')
 }
 function renderFrame(sample,rows){
  const yellow='#ffdc93',light='#f5efe4',gray='#aab8cb',dark='#0c121d';
  g.imageSmoothingEnabled=false;
  g.drawImage(ctx.canvas,160,106,320,180,0,0,960,540);
  // The GM board is camera-centred and the trial faces right.
  if(start!=null&&frame<start+24&&p.act?.follow){
   const f=sample.cell,xx=(p.x+camera.x-160)*3,yy=(p.y+camera.y-106)*3;
   g.save();g.translate(xx,yy);
   const [tx,ty]=f.tip,[gx,gy]=f.grip;
   if(key!=='cover'||p.x+tx<walls[0].x-walls[0].r){
    g.strokeStyle=yellow;g.lineWidth=3;
    g.beginPath();g.moveTo(gx*3,gy*3);g.lineTo(tx*3,ty*3);g.stroke()
   }
   if(rows.length&&contact&&frame<contact.frame+7){
    const x=(rows[0].x-p.x)*3;
    g.fillStyle='#fff5c6';g.beginPath();
    for(let n=0;n<8;n++){
     const a=n*Math.PI/4,r=n%2?5:quiet?13:27;
     g.lineTo(x+r*Math.cos(a),ty*3+r*Math.sin(a))
    }
    g.closePath();g.fill()
   }
   g.restore()
  }
  g.fillStyle=dark;g.fillRect(0,0,960,75);g.fillRect(0,454,960,86);
  function text(str,x,y,size=18,color=light,align='left'){
   g.font='600 '+size+'px "Microsoft YaHei",sans-serif';g.fillStyle=color;g.textAlign=align;g.fillText(str,x,y)
  }
  text('0'+(index+1)+' / 06',28,47,18,yellow);
  text(title,135,48,27);text('长剑 A　·　P0 视听试样',932,34,18,light,'right');
  text('两势与提前转防仅作演示',932,59,15,gray,'right');
  text('剑势',28,506,20,gray);
  for(let i=0;i<2;i++){
   g.save();g.translate(101+32*i,498);g.rotate(Math.PI/4);g.strokeStyle=gray;
   if(pips>i){g.fillStyle=yellow;g.fillRect(-8,-8,16,16)}else g.strokeRect(-8,-8,16,16);
   g.restore()
  }
  let state='来袭飞弹';
  if(p.guard)state='举盾';
  if(pips===2)state='完美招架   +2';
  if(start!=null)state='决胜直刺';
  if(contact)state=rows.length?'命中 '+rows.length+' 个目标':key==='cover'?'视线受阻':'落空';
  if(key==='cancel'&&frame>=61)state='翻滚取消';
  if(returnAt!=null)state=key==='cancel'?'取消后起防':rows.length?'命中后转防':'收势后举盾';
  text(state,186,507,22,yellow);
  text(sample.phase==='命中'?'刺出':sample.phase,715,506,19,light,'right');
  text('F '+String(frame).padStart(3,'0')+' / '+(frames-1),932,506,18,gray,'right');
  g.fillStyle=yellow;g.fillRect(0,451,960*(frame+1)/frames,3)
 }
 // Launch from the near side of the pillar so it only blocks the return strike.
 const orbX=key==='cover'?48:dist;
 orbs.push({x:p.x+orbX,y:p.y,owner:post,a:PI,v:(orbX-7)*fps/26,r:4,age:0});
 const slices=Array.from({length:frames-1},(_,i)=>ac.suspend((i+1)/fps));
 let renderPromise;
 for(;frame<frames;frame++){
  if(frame)await slices[frame-1];
  const before=gmCombat.events[0];
  check(Math.abs(ac.currentTime-frame/fps)<.003,'audio clock '+ac.currentTime+' frame '+frame);
  if(frame===17)button('guard',true);
  if(frame===39)button('guard',false);
  if(frame===57)button('heavy',true);
  if(frame===60)button('heavy',false);
  if(frame===61&&key==='cancel')button('roll',true);
  if(frame===63&&key==='cancel')button('roll',false);
  if(contact&&targets.some(v=>v.hit)&&p.act?.follow&&p.act.age>=p.act.total*.76){
   // P0 visual experiment, only after a confirmed hit. End recovery and use the real guard input.
   gmActionEnd(p.act,'试样转防');b35End(p.act);p.act=null;button('guard',true)
  }else if(frame===110&&!p.guard)button('guard',true);
  step(1/fps);
  // Suppress the old ground fissure on riposte, which reads as a hit even on a miss.
  if(p.act?.follow)fx=fx.filter(f=>f.k!=='fault');
  render();
  const sample=heroSheetSample();
  if(parry===null&&(trip.flags.swordPower||trip.flags.swordStance)>0){parry=frame;pips=2}
  if(start===null&&p.act?.follow){start=frame;check(pips===2,'missing parry');pips=0}
  if(contact===null&&p.act?.follow&&p.act.hit){
   const move=moveFor(p.act);
   contact={frame,pose:sample.frame,drawnRow:sample.cell.sy,tip:sample.cell.tip,reach:move.reach,foot:p.x-startX};
   targets=enemies.map(e=>({target:e.id,x:e.x,visible:combatSight(p,e),inShape:hitTestShape(p,e,p.act.a,move),
    hit:gmCombat.events.some(v=>v.phase==='命中'&&v.kind==='heavy'&&v.target===e.id)}))
  }
  if(returnAt===null&&start!==null&&p.guard)returnAt=frame;
  const recent=gmCombat.events.slice(0,before?gmCombat.events.indexOf(before):undefined);
  events.push(...recent.reverse().map(e=>({...e,frame})));
  const pose=[sample.clip,sample.frame,Math.round(p.x-startX),pips];
  if(!track.length||pose.some((v,i)=>track.at(-1)[i+1]!==v))track.push([frame,...pose]);
  if(record){
   renderFrame(sample,targets.filter(v=>v.hit));
   await window.saveP0Frame(film.toDataURL('image/png').split(',')[1])
  }
  if(!frame)renderPromise=ac.startRendering();else await ac.resume()
 }
 const wave=await renderPromise;
 const data=new Int16Array(wave.length*2);
 let peak=0;
 for(let j=0;j<2;j++){
  const channel=wave.getChannelData(j);
  for(let i=0;i<wave.length;i++){peak=Math.max(peak,Math.abs(channel[i]));data[2*i+j]=Math.round(channel[i]*32767)}
 }
 audioEngine.ac=audioEngine.out=null;
 let binary='';const bytes=new Uint8Array(data.buffer);
 for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
 return {key,title,inputs,events,sounds,start,parry,contact,targets,returnAt,guarding:p.guard,peak,
  trackLegend:'frame,clip,pose,footX,pips',track,pcm:btoa(binary)}
}

// Dedicated loop teardown rehearsal. Use the game's rush slice and real logical
// input edges, never a live speaker or the as-yet unimplemented P3 spin state.
export async function testLoopExit(){
 const cases=[];
 for(const reason of ['release','lostpointercapture','blur']){
  resetInput();controlDown('heavy',1);controlDown('heavy',2);
  const ac=new OfflineAudioContext(1,12000,24000);
  const wind=ac.createBufferSource(),gain=ac.createGain();
  wind.buffer=audioEngine.buffers.rush;wind.loop=true;wind.connect(gain);gain.connect(ac.destination);
  let stopped=false,ends=0;
  wind.onended=()=>ends++;
  function sync(){
   if(stopped||heavyHeld())return;
   stopped=true;
   const at=ac.currentTime;
   gain.gain.setValueAtTime(1,at);
   gain.gain.linearRampToValueAtTime(0,at+.01);
   wind.stop(at+.012)
  }
  wind.start();
  const first=ac.suspend(.1),last=ac.suspend(.25),done=ac.startRendering();
  await first;controlUp('heavy',1);sync();
  if(stopped)throw Error('first release ended held wind');
  await ac.resume();await last;
  if(reason==='blur')resetInput(reason);else controlUp('heavy',2,reason==='release'?'':reason);
  sync();sync();await ac.resume();
  const wave=(await done).getChannelData(0);
  const peak=(from,to)=>wave.slice(from,to).reduce((m,v)=>Math.max(m,Math.abs(v)),0);
  cases.push({reason,ends,heldPeak:peak(2600,5800),tailPeak:peak(7000,12000)});
  wind.disconnect();gain.disconnect()
 }
 return cases
}
