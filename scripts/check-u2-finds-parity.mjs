// Compare U2-S and U2-T in temporary browsers. Load a real pre-unlock v26
// save to verify the current v31 silent migration as well as live awards.
import assert from 'node:assert/strict';
import {economyTest} from './economy-fixture.mjs';
const legacy=await economyTest(page=>page.evaluate(()=>{
 init();modal=null;pendingStoryQueue=[];dialogueState=null;
 for(const key of REBUILD_KEYS)story.rebuilt[key]=true;
 discoveredRelics=Object.keys(relicInfo).slice(0,8);
 Object.assign(bestiary,{thornTree:2,alpha:1,bellKeeper:1});
 Object.assign(chronicle,{bossKills:4,abyssBest:3});
 worldTier=worldTierChoice=unlockedWorldTier=1;
 for(const c of contracts)c.progress=c.target;
 contracts[0].claimed=true;runStats().dodges=15;
 const data=snapshot();decodeProgress(JSON.stringify(data));readyToSave=false;
 return data
}),{revision:'ed49da7'});
assert.equal(legacy.version,26);assert.equal(legacy.career.unlockedWeapons.length,5);

function scenario(old){
 empty();
 const read=()=>({
  keys:career.unlockedWeapons.slice(),items:[...p.bag,...vault.items].map(o=>[o.key,o.grade,o.tier,o.count,o.gx,o.gy,o.id]),
  plans:workItems().blueprints.map(o=>o.key),pending:structuredClone(career.weaponGifts||[]),
  level:career.level,xp,serial,stats:['hp','power','crit','armor'].map(k=>stat(k)),coin:[p.gold,vaultGold()]
 });
 restoreProgress(decodeProgress(JSON.stringify(old)));
 const first=read();check(first.keys.length===14&&el('weaponUnlock').hidden,'silent restore');
 for(const k of advancedWeapons){
  check(first.items.filter(v=>v[0]===k&&v[1]===1&&v[2]===1).length===1,'weapon '+k);
  check(first.plans.filter(v=>v==='bp_'+k).length===1,'plan '+k)
 }
 const s=replay();empty();restoreProgress(s);const second=read();
 check(!checkWeaponUnlocks().length&&el('weaponUnlock').hidden,'duplicate unlock');
 empty();readyToSave=false;
 for(const key of REBUILD_KEYS)story.rebuilt[key]=true;
 discoveredRelics=Object.keys(relicInfo).slice(0,8);
 Object.assign(bestiary,{thornTree:2,alpha:1,bellKeeper:1});
 Object.assign(chronicle,{bossKills:4,abyssBest:3,contractsDone:3,perfectDodges:15});
 worldTier=worldTierChoice=unlockedWorldTier=1;
 let seed=71723;
 Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const gained=checkWeaponUnlocks(),live=read();
 check(gained.length===9&&!checkWeaponUnlocks().length,'nine live unlocks');
 const rngAfterUnlock=seed;
 p.bag.length=0;vault.items=[];
 const keys=exCustodyKeys().filter(k=>k!==EX_EMBER_HEART_KEY&&exCustodyInfo(k)?.[0]===4);
 const {count,remain}=takeRevealed({items:keys.slice(0,6).map(k=>loot(k))});
 check(count===6&&!remain&&pendingRelics.length===6,'six real finds');
 panel('inventory');leavePanel();
 check(modal==='trophy'&&!pendingRelics.length,'presentation');
 prizeFrame(revealTime+5650);
 check(!modal&&!celebrating,'auto close');
 return {version:SAVE_VERSION,first,second,gained,live,rngAfterUnlock,after:read(),found,discoveredRelics}
}
let prior;
for(const revision of ['2b142990192a1c5d10d5032b8fcbb2626e080633',null]){
 const result=await economyTest(page=>page.evaluate(scenario,legacy),{revision});
 assert.equal(result.version,31);assert.deepEqual(result.first,result.second);
 console.log(revision||'local',result.version,result.gained.length,result.live.plans.length,result.found);
 if(prior)assert.deepEqual(result,prior);
 prior=result
}
console.log('U2-T parity OK · migration, unlocks, nine pairs of gifts, RNG, six pickups and hero stats');
