import {testExpedition} from './check-expedition-economy.mjs';
for(const touch of [false,true])await testExpedition(touch=>{
 const map={zones:[1,2,3],bosses:[2],survey:{x:100,y:110,z:3},mural:{x:300,y:120,z:1},cargo:{x:200,y:115,z:2}};
 function depart(code='ore'){
  exProfile.cargo.pick=code;exBegin();home=false;route={exMap:structuredClone(map)};
  for(const o of exItems())check(o.exLots?.[0]?.from==='start','departure source');
  exCargoBind(route.exMap);
 }
 empty();safe.level=2;
 const sword=loot('sword');p.gear[0]=sword;
 insert(loot('ore',0,3));depart();
 const painting=loot('exMural',2);
 for(const turn of [false,true]){
  Object.assign(painting,shape(painting,turn));
  check(!exCargoShip(painting),'large item shipped');
  if(Econ.active){
   check(insert(painting,safe.items,3,2)&&painting.w===3&&painting.h===2,'new mural must fit after rotation');
   safe.items.length=0
  }else check(!insert(painting,safe.items,3,2),'old large item bypass');
 }
 for(const key of ['coin','exLiner']){
  const o=loot(key);check(!insert(o,safe.items,3,2)&&!exCargoShip(o),'forbidden item '+key);
 }
 check(insert(painting),'cannot store mural');
 check(insert(loot('bottle',0,7)),'split potions');
 const stacks=p.bag.filter(o=>o.key==='bottle');
 check(stacks.length>1&&stacks.every(o=>o.count<=exCargoLimit(o))&&stacks.reduce((n,o)=>n+o.count,0)===7,'stacking');
 const other=loot('knife');insert(other);check(equip(other)&&(trip.ex.riskVersion?
  trip.ex.recoverable.length===1&&trip.ex.recoverable[0].itemId===sword.id:
  trip.ex.gear.includes(sword.id)&&!trip.ex.gear.includes(other.id)),'swap leaked protection');
 const ore=p.bag.find(o=>o.key==='ore');
 check(!exCargoProgress().done,'old items counted');
 insert(exCargoMark(loot('ore',0,2),'search',1));
 check(ore.count===5&&exCargoProgress().count===2,'mixed ore stack');
 const part=exCargoSlice(ore,1);exCargoUse(ore,1);
 check(exCargoProgress().count===1&&part.exLots[0].n===1,'partial stack debit');
 insert(part);check(exCargoProgress().done,'restore split stack');
 const before=chronicle.contractsDone;
 const result=exCargoOutcome(true);check(result.reward>0&&exProfile.cargo.pending&&chronicle.contractsDone===before,'award or legacy contract');
 const frozen=JSON.stringify(exProfile.cargo.pending);
 exCargoOutcome(true);check(JSON.stringify(exProfile.cargo.pending)===frozen,'repeat outcome');
 home=true;p.bag.length=0;vault.items.length=0;
 const fill=(list,w,h)=>{for(let i=0;i<w*h;i++)list.push({...loot('wraps'),gx:i%w,gy:floor(i/w)})};
 fill(p.bag,BW,BH);fill(vault.items,VW,vaultRows());
 const prior=JSON.stringify(p.bag);
 check(!insert(loot('exMural',2))&&prior===JSON.stringify(p.bag),'failed reflow mutated bag');
 check(!exCargoClaim()&&exProfile.cargo.pending,'failed full award lost');
 p.bag.length=0;
 check(exCargoClaim()&&!exCargoClaim(),'claim not exactly once');
 empty();
 for(let y=0;y<BH;y++)for(let x=0;x<BW;x++)if((x+y)%2)p.bag.push({...loot('wraps'),gx:x,gy:y});
 const fragmented=loot('exMural',2),beforeSort=p.bag.length;
 check(!locate(p.bag,fragmented)&&insert(fragmented)&&p.bag.length===beforeSort+1,'failed to reflow fragmented inventory');
 check(p.bag.every(o=>fits(p.bag,o,o.gx,o.gy,BW,BH)),'reflow overlapped items');
 empty();const original=loot('sword');p.gear[0]=original;depart();
 check(unequip(original),'could not unequip');
 panel('inventory');selected=original;command('dropItem');
 check(exCargoProtected(original)&&p.bag.includes(original),'lost gear without confirmation');
 command('dropItem');selectedDrop=drops.find(d=>d.value===original);command('pickGround');
 check(p.bag.includes(original)&&!exCargoProtected(original)&&!exCargoValue([original]),'dropped gear reclassified after pickup');
 empty();depart('survey');
 check(!exCargoSurvey(1)&&exCargoSurvey(3),'wrong survey area');
 check(exCargoProgress().done,'missing survey result');
 check(!exCargoOutcome(false).reward&&!exProfile.cargo.pending,'survey paid on death');
 empty();depart('relic');const zone=trip.ex.cargo.zone;
 const relic=exCargoMark(loot('scroll'),'search',(zone+1)%9);
 insert(relic);check(!exCargoProgress().done,'wrong relic area');
 const valid=exCargoMark(loot('scroll'),'search',zone);
 check(insert(valid,safe.items,2,1)&&exCargoProgress().done,'safe relic missed');
 check(!exCargoOutcome(false).reward&&safe.items.includes(valid),'safe death award');
 empty();depart('forge');
 insert(exCargoMark(loot('exEmber',2),'buy',2));check(!exCargoProgress().done,'purchased counterfeit');
 insert(exCargoMark(loot('exEmber',2),'boss',2));check(exCargoProgress().done,'boss source not credited');
 empty();safe.level=1;exProfile.cargo.liner=true;modeChoice=1;depart();mode=1;
 const liner=exCargoMark(loot('exLiner'),'search',2);
 insert(liner);exCargoOutcome(true);home=true;
 const cost=exCfg('cargo').upgrade;
 check(!exCargoUpgrade(),'upgrade without payment');
 insert(loot('coin',0,cost.gold*(Econ.active?1000:1)));insert(loot(cost.material,cost.grade,cost.count));
 for(let i=0;i<cost.relicCount;i++)insert(loot(relicPools[cost.relicGrade][i]));
 check(exCargoUpgrade()&&safe.level===2&&p.gold===0&&!exCargoUpgrade(),'upgrade not unique');
 const capacity=exCargoSafeWidth()*safeRows();
 empty();safe.level=1;exProfile.cargo.liner=true;modeChoice=1;depart();mode=1;
 insert(exCargoMark(loot('exLiner'),'search',2));exCargoOutcome(true);
 depart();check(!trip.ex.cargo.liner,'second liner spawned while first in bag');
 exCargoOutcome(false);p.bag.length=0;depart();
 check(trip.ex.cargo.liner&&!exProfile.cargo.linerId,'previously returned liner cannot be replaced');
 // UI route: accept in Barton's vault + gate, search both objects, record the
 // actual survey event, and visit a fixed exit. Move to fixtures to avoid AI noise.
 empty();story.stage='S8';for(const k in story.rebuilt)story.rebuilt[k]=true;
 safe.level=1;panel('vault');
 const click=(cmd,attr='do')=>{
  const b=el('panel').querySelector('[data-'+attr+'="'+cmd+'"]');
  check(b&&!b.disabled,'missing '+cmd+' in '+modal);b.click()
 };
 click('goInsure','cmd');click('exCargo-liner');check(exProfile.cargo.liner,'missing escort');
 click('exCargo-go');exMapPrepare({sample:true});modeChoice=1;panel('gate');
 click('exCargo-open');click('ugOrder-survey');click('exCargo-order-survey');click('exCargo-back');click('depart');
 const replay=()=>decodeProgress(JSON.stringify(snapshot()));
 const start=replay(),visit=target=>{p.x=target.x;p.y=target.y};
 check(start.trip.ex.cargo.liner&&start.trip.ex.cargo.code==='survey','gate assignment');
 for(const key of ['exLiner','exMural']){
  const box=chests.find(c=>c.items.some(o=>o.key===key));check(box,'no '+key);
  visit(box);exSearchBegin(box);exSearchTick(10);
  check(box.items[0].known,'unknown '+key);
  check(!modal&&exSearchState===box&&!el('exScan').hidden,'live inventory '+key);
  el('exScanAll').click();
  check(!box.items.length&&!exSearchState&&!modal&&p.bag.some(o=>o.key===key),'take cargo '+key)
 }
 check(replay().hero.bag.filter(o=>['exLiner','exMural'].includes(o.key)).length===2,'lost cargo in transit');
 const ev=events.find(e=>e.kind==='survey');visit(ev);useNearby();click('ev-survey');
 check(trip.ex.cargo.survey&&!exProfile.cargo.pending,'survey paid in field');
 if(!touch){
  const king=enemies.find(e=>e.exSeat!==undefined);king.hp=0;king.alive=false;gainXP(king);
  visit(route.exMap.exits[0]);useNearby();exExitTick(10);click('ex-deep');
  check(cycle===2&&exActive()&&trip.ex.cargo.survey,'failed night change');
  check(chests.every(b=>b.items.every(o=>o.key!=='exLiner'))&&p.bag.some(o=>o.key==='exMural'),'duplicate liner or lost mural');
 }
 visit(route.exMap.exits[0]);useNearby();exExitTick(10);click('ex-home');
 const end=replay(),saved=JSON.stringify(end.exProfile.last),payout=end.exProfile.cargo.pending;
 check(payout?.code==='survey'&&end.exProfile.cargo.linerId&&end.exProfile.last.cycle===(touch?1:2),'assignment payout');
 check(!touch||!end.exProfile.last.kills,'zero kill route');
 restoreProgress(end);panel('board');click('exCargo-open');click('exCargo-claim');
 check(!exProfile.cargo.pending&&p.gold===payout.gold&&JSON.stringify(exProfile.last)===saved,'claim changed summary');
 const claimed=replay();restoreProgress(claimed);check(!exCargoClaim()&&p.gold===payout.gold,'duplicate after restore');
 return {treasure:painting.name,orders:4,stackSizes:stacks.map(o=>o.count),safe:capacity,nights:exProfile.last.cycle,net:exProfile.last.net};
},touch);
