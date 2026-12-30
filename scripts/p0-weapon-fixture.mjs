// Install with page.addInitScript. Keep real expedition geometry for snapshots.
export function installWeaponFixture(){
 const mapSeed=528642;
 let seed=mapSeed;
 Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 window.startWeaponTrial=()=>{
  seed=mapSeed;
  exMapPrepare({seed:mapSeed,size:'small',form:'river',entryIndex:0});
  startExpedition();
  const kings=enemies.filter(e=>e.exSeat!==undefined);
  if(route?.exMap?.seed!==mapSeed||route.exMap.version!==3)throw Error('missing seeded expedition');
  if(!kings.length||kings.length!==route.exMap.bosses.length)throw Error('missing expedition kings');
  // Preserve required boss seats. Choose a clear horizontal strip away from
  // them instead of erasing the floor mask, props or saved position.
  let start;
  for(let y=MINY+48;y<MAXY-48&&!start;y+=24){
   for(let x=96;x<W-360;x+=48){
    if(kings.some(e=>range({x:x+144,y},e)<640))continue;
    if(katanaPath({x,y},0,288)===288&&safeFoot(x,y,11)){start={x,y};break}
   }
  }
  if(!start)throw Error('no horizontal combat lane, seed '+route.exMap.seed);
  const reset=()=>{
   enemies=kings.map((e,id)=>({...e,id}));dummy=null;
   trip.flags={};gmCombatReset();gmCombat.crit='off';
   resetHero(start.x,start.y);Object.assign(p,{hp:100,face:1,combo:0,wait:30,inv:0,cd:{}});
   mouse.aim=false;updateZone()
  };
  const foe=(dx,dy=0)=>{
   const e=spawn('bone',p.x+dx,p.y+dy);
   if(abs(e.x-p.x-dx)>.001||abs(e.y-p.y-dy)>.001)throw Error('test target blocked at '+dx+','+dy);
   return Object.assign(e,{hp:100000,max:100000,baseR:0,face:-1,delay:0,r:5,alive:true,stun:50,speed:0})
  };
  // Keep the same base stat roll across A/B and across runs with extra tests.
  const rollWeapon=w=>{
   const previous=seed;
   try{seed=mapSeed;return loot(w,0)}finally{seed=previous}
  };
  return {reset,foe,start,seed:route.exMap.seed,rollWeapon}
 }
}
