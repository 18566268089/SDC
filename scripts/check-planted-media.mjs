// Run node scripts/check-planted-media.mjs with playwright-core and SDC_BROWSER.
// Probe actual atlas sockets, the skeletal fallback and a rendered Web Audio mix.
import {isolated} from './expedition-fixture.mjs';
import {installWeaponFixture} from './p0-weapon-fixture.mjs';

await isolated(async page=>{
 await page.evaluate(installWeaponFixture);
 const report=await page.evaluate(async()=>{
  window.requestAnimationFrame=()=>0;
  init();pendingStoryQueue=[];dialogueState=null;phase='play';modal='';
  const arena=startWeaponTrial(),bank=await loadAudioBank();
  const pcm=new Int16Array(Uint8Array.from(atob(bank.pcm),v=>v.charCodeAt(0)).buffer);
  const buffers={},rate=24000,tile=surface(300,190);
  for(const [name,[offset,n]] of Object.entries(bank.slices)){
   const b=new AudioBuffer({numberOfChannels:1,length:n,sampleRate:rate});
   b.copyToChannel(Float32Array.from(pcm.subarray(offset,offset+n),v=>v/32768),0);
   buffers[name]=b
  }
  const report={frames:0,voices:0,ended:0,cues:[],peak:0};
  const zero=()=>Object.assign(audioEngine,{ac:null,out:null});
  const render=(a,s)=>{
   drawTo(tile,()=>{
    c.clearRect(0,0,tile.width,tile.height);
    local(150,125,a.face,()=>paintSheetKnight(s));
    local(150,125,a.face,()=>paintKnight(poseAt(a,motionTime(a))))
   });
   report.frames++
  };
  for(const w of ['sword','katana','spear','sabre']){
   if(!career.unlockedWeapons.includes(w))career.unlockedWeapons.push(w);
   p.gear.fill(null);p.gear[0]=arena.rollWeapon(w);
   career.weaponXp[w]=mastery.kills[2];career.weaponBranches[w]='A';
   for(let n=0;n<200&&!d3Active();n++)await new Promise(resolve=>setTimeout(resolve,15));
   ensure(d3Active()&&currentWeapon()===w,w+' missing sheet');
   for(const i of [0,1,2,3,...(w==='spear'?['mute','cancel','resume','rollBack','lag','follow']:[])]){
    zero();arena.reset();keys.clear();
    const quiet=i==='mute',key=typeof i==='number'?i:0,tag=w+' '+i;
    Object.assign(audioSettings,{volume:.65,mute:quiet,motion:!quiet,music:0});
    gfxSettings.quality=quiet?'low':'high';
    const ac=new OfflineAudioContext(2,rate*.55,rate),out=ac.createGain(),played=[];
    out.gain.value=audioSettings.volume;out.connect(ac.destination);
    Object.assign(audioEngine,{ac,out,buffers,recent:new Map(),playing:new Set()});
    for(const name of ['createBufferSource','createOscillator']){
     const make=ac[name].bind(ac);
     ac[name]=(...xs)=>{
      const node=make(...xs);report.voices++;
      node.addEventListener('ended',()=>report.ended++);return node
     }
    }
    window.B35Feedback={active:()=>true,note:(name,d)=>{
     if(name==='sound'&&d.status==='scheduled')played.push(d)
    }};
    const x=p.x,y=p.y;
    camera.x=320-x;
    p.combo=(key+2)%3;p.link=.6;
    if(i==='follow')trip.flags.returnThrust=.5;
    action(key===3?'heavy':'light',false,{len:0,angle:0});
    const a=p.act,m=moveFor(a),at=a.hitAt;
    const plain=!(w==='sabre'&&i===1||i==='follow');
    ensure((m.plant>0)===plain,tag+' wrong move');
    const plants=()=>played.filter(e=>e.cue==='d5/'+w+'/plant');
    if(i==='lag')playAction(a,a.total);
    else{
     playAction(a,at*.6);
     ensure(!plants().length,tag+' early sound');
     if(i==='cancel'){p.act=null;heroStep(.1)}
     else{
      if(i==='resume')a.age=at*.82;
      if(i==='rollBack')a.advance=2;
      if(i!=='resume')playAction(a,at*.22);
      ensure(!played.some(e=>e.cue.endsWith('/release')),tag+' premature release');
      playAction(a,at*.21);
      ensure(a.hit,tag+' missed beat');
      const hit=heroSheetSample(a,false);
      ensure(!!hit.plant===plain,tag+' pose crossover');
      if(w==='spear'&&plain&&(key===0||key===3)){
       const raw=hit.at(hit.frame);
       ensure(hit.shaft&&hit.cell.tip[0]>raw.tip[0],tag+' point not extended');
       ensure(hit.cell.grip===raw.grip&&hit.cell.tip!==raw.tip,tag+' grip or shared socket changed');
       ensure(hit.shaft.add<=moveFor(a).plant,tag+' extension doubled')
      }
      playAction(a,a.total);
      ensure(!heroSheetSample(a,false)?.shaft,tag+' did not retract')
     }
    }
    ensure(p.x===x&&p.y===y,tag+' player moved');
    const expect=plain&&!quiet&&i!=='cancel'&&i!=='resume';
    ensure(plants().length===Number(expect),tag+' plant count '+plants().length);
    ensure(!played.some(e=>e.group==='foot'||e.cue.endsWith('/damage')),tag+' false footstep or impact');
    ensure(played.some(e=>e.cue==='d5/'+w+'/release')===(!quiet&&i!=='cancel'),tag+' swing count');
    if(expect)report.cues.push([tag,plants()[0].texture]);
    const mixed=await ac.startRendering();
    let peak=0;
    for(let ch=0;ch<2;ch++)for(const sample of mixed.getChannelData(ch))peak=max(peak,abs(sample));
    // Cancelling after the load may already have sounded the initial swish.
    ensure(peak<1&&(quiet?peak===0:peak>0),tag+' audio level '+peak);
    report.peak=max(report.peak,peak);
    if(i!=='cancel'){
     const copy={...a,hit:false};
     for(const angle of [0,Math.PI,-Math.PI/4,Math.PI/2]){
      copy.a=angle;copy.face=cos(angle)<0?-1:1;
      for(let j=0;j<=18;j++){
       copy.age=copy.total*j/18;copy.hit=copy.age>=at;
       const frame=heroSheetSample(copy,false);
       ensure(frame?.cell?.tip?.every(Number.isFinite),tag+' invalid sample');
       render(copy,frame)
      }
     }
    }
   }
  }
  zero();
  for(let i=0;i<50&&report.voices!==report.ended;i++)await new Promise(resolve=>setTimeout(resolve,10));
  ensure(report.ended===report.voices,'leaked sources');
  return report
 });
 console.log(report)
});
