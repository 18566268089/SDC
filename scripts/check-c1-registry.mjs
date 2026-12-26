// From SDC-pages with playwright-core on NODE_PATH. All storage and assets use a private offline test origin.
import {strict as assert} from 'node:assert';
import {createRequire} from 'node:module';
import {resolve,sep} from 'node:path';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const browser=await chromium.launch({channel:process.env.SDC_BROWSER||'chrome',headless:true});
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 const errors=[],root=resolve('docs'),origin='https://sdc-registry.invalid';
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
 await page.route('**/*',route=>{
  const url=new URL(route.request().url()),path=resolve(root,url.pathname.slice(1));
  if(url.origin!==origin||!path.startsWith(root+sep))return route.abort();
  if(url.pathname==='/favicon.ico')return route.fulfill({status:204});
  return route.fulfill({path})
 });
 await page.goto(origin+'/index.html');
 page.setDefaultTimeout(4000);
 const result=await page.evaluate(()=>{
  const check=(pass,msg)=>{if(!pass)throw Error(msg)};
  init();pendingStoryQueue=[];dialogueState=null;
  toggleGMMode();panel('gm');
  const all=DB.all('weapon_family'),families=all.filter(w=>w.tierGroup===2);
  check(families.length===9&&baseWeapons().length===5,'family table');
  check(career.unlockedWeapons.join()===baseWeapons().join(),'C-1 cannot grant advanced weapons');
  const icons=new Set(),ranges={},guarded=[];
  let variants=0;
  for(const row of families){
   const k=row.code,bp='bp_'+k,spec=cfg.weapons[k],imp=gearImplicits[k];
   check(catalog[k]?.[5]===0&&catalog[k]?.[4]==='gear'&&catalog[bp]?.[4]==='plan','catalog '+k);
   check(!weaponAvailable(k)&&!weaponAvailable(bp)&&!unlockedGearKeys().includes(k)&&!unlockedPlans().includes(bp),'locked '+k);
   check(affixDefs[imp.key]&&imp.val>0&&spec.title===row.name&&spec.moves.length===4&&spec.clips.length===6,'assets '+k);
   check(weaponMove(k,0).reach===row.baseReach&&weaponMove(k,0).shape===row.lightShape&&weaponMove(k,3).shape===row.heavyShape,'move '+k);
   const icon=treasureIcon(k),alpha=icon.getContext('2d').getImageData(0,0,32,32).data;
   check(alpha.filter((n,i)=>i%4===3&&n>0).length>50,'empty icon '+k);
   icons.add(icon.toDataURL());
   const draft=gmGearNew(k,2,4,9);
   check(gmGearPreview(draft).includes(weaponLockHint)&&gearScore(draft)>0,'GM preview '+k);
   const before=p.gear[0];
   runGMCommand('forgegear '+k);
   check(gmLogs.at(-1).cls==='err'&&p.gear[0]===before,'GM blocked wear '+k);
   runGMCommand('give '+k);
   const delivered=p.bag.find(o=>o.key===k);
   check(delivered&&!equip(delivered),'GM locked inventory '+k);
   removeItem(p.bag,delivered)
  }
  check(icons.size===families.length,'shared icons');
  leavePanel();
  // Fixture-only unlock tests the reserved paths without implementing C-2/C-3.
  for(const row of families){
   const k=row.code,bp='bp_'+k;
   init();pendingStoryQueue=[];dialogueState=null;modal='';career.unlockedWeapons.push(k);
   check(unlockedGearKeys().includes(k)&&unlockedPlans().includes(bp),'dynamic filtering '+k);
   const g=loot(k),plan=loot(bp,2);
   check(insert(g)&&insert(plan)&&equip(g),'wear '+k);
   check(gearScore(g)>0&&currentWeapon()===k,'family '+k);
   for(const kind of ['light','heavy']){
    p.act=null;p.combo=0;
    setAttack(kind,0);render();
    const copy=decodeProgress(JSON.stringify(snapshot()));
    check(copy.hero.act.weapon===k&&copy.hero.gear[0].key===k&&copy.hero.bag.some(o=>o.key===bp),'action roundtrip '+k);
    const pose=poseAt(p.act,.35);
    check([pose.hx,pose.hy,pose.len,pose.angle].every(Number.isFinite),'pose '+k);
    variants++
   }
   p.act=null;p.guard=false;p.inv=0;p.st=stamina();p.hp=stat('hp');
   press('guard');
   if(row.rangeTier>=6){
    check(p.parryTime===0,'ranged parry window '+k);
    p.guard=true;p.parryTime=1; // a lingering parry from before an equipment change
    const hp=p.hp,st=p.st;
    hurt(100,0,{type:'bone',name:'test',x:p.x+12,y:p.y,alive:true});
    check(hp-p.hp===65&&p.st<st&&!fx.some(o=>o.k==='parry')&&!achievements.parries,'ranged block '+k);
    check(!dummyHit('parry'),'dummy parry '+k);
    p.guard=false;p.vx=p.vy=0;p.wait=0;p.act=null;
    const dt=.01,start=p.x,expected=k==='dualRevolvers'?.85:.65;
    keys.add('KeyD');setAttack('light',0);
    const full=H.speed*stat('move')*dt*terrainRate(p);
    heroStep(dt);keys.delete('KeyD');
    check(abs((p.x-start)/full-expected)<1e-5,'ranged walk '+k);
    const charge=attackWalkFactor({weapon:k,k:'heavy',charging:true});
    check(charge===(k==='moonBow'?.25:expected),'ranged charge '+k);
    ranges[k]=[expected,charge];guarded.push(k)
   }else{
    check(p.parryTime>0,'melee parry window '+k);
    p.guard=true;
    const hp=p.hp;hurt(30,0,{type:'bone',name:'test',x:p.x+12,y:p.y});
    check(hp===p.hp&&fx.some(o=>o.k==='parry'),'melee parry '+k)
   }
  }
  return {icons:icons.size,variants,guarded,ranges}
 });
 assert.deepEqual(errors,[]);
 assert.equal(result.variants,18);assert.equal(result.guarded.length,5);
 console.log('C-1 weapon registration and ranged safeguards',result)
}finally{await browser.close()}
