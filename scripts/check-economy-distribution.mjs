// T11. Run from SDC-pages with the frozen design fixtures in the workspace.
// The oracle never imports game tables, the client sampler never sees the oracle CDF.
import assert from 'node:assert/strict';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {economyTest} from './economy-fixture.mjs';

const fixture=k=>JSON.parse(readFileSync('../docs/design/经济平衡/'+k+'.json','utf8'));
const {maps}=fixture('地图机会样本'),{rules}=fixture('物品定价参数'),relics=fixture('收藏品');
const sizes=['small','medium','large'],eligible=([kind])=>!['loose','key','corpse'].includes(kind);
const sites=size=>maps.filter(m=>m[1]===size).map(m=>m[4].filter(eligible));
const regular=relics.filter(o=>o.pool==='常规大型珍宝'),rare=relics.filter(o=>o.pool==='破格神话');
const ultimate=relics.find(o=>o.pool==='终极收藏品');
const sum=xs=>xs.reduce((s,x)=>s+x,0),mean=xs=>sum(xs)/xs.length;
const any=xs=>1-xs.reduce((s,x)=>s*(1-x),1);
const calibrated=sites('medium');
assert.equal(calibrated.length,36);
function area(d,[kind,z,n]){
 if(Math.max(d.w,d.h)>n||kind==='medical'&&d.w*d.h>=n*n)return 0;
 const local=d.zone===rules.Z[z];
 if(d.scope==='地区独占'&&!local)return 0;
 return d.scope==='地区偏好'&&local?6:1
}
const W=rare.map(d=>mean(calibrated.map(map=>sum(map.map(s=>area(d,s))))));
const share=(s,j)=>area(rare[j],s)*rules.shares[j]/W[j];
function solve(weight,target){
 const m=calibrated.map(sites=>sites.map(weight));
 let a=0,b=.2;
 for(let i=0;i<65;i++){
  const x=(a+b)/2;
  if(mean(m.map(row=>any(row.map(w=>w*x))))<1-2**(-1/target))a=x;else b=x
 }
 return (a+b)/2
}
const lambda=solve(s=>sum(rare.map((_,j)=>share(s,j))),60),alpha=solve(s=>rules.areas[s[3]],300);
// Tier II only, no luck, no impassable region and zero prior exploration credit.
function model(s){
 const source=s[3],floor=source===2?2:Number(s[2]>=4);
 const B=source===2?1:1-(1-rules.rates[source])**(1/rules.baseN);
 const U=alpha*rules.areas[source],R=rare.map((_,j)=>lambda*share(s,j));
 const groups=rules.G.map((grade,j)=>regular.filter(o=>o.grade===grade&&j>=floor&&area(o,s)));
 const mix=groups.map(()=>0),legal=groups.flatMap((g,i)=>g.length?[i]:[]);
 for(const [g,p] of rules.mix[source].entries())mix[legal.filter(j=>j<=Math.max(floor,g)).at(-1)??legal[0]]+=p;
 const large=[];
 for(const [i,rows] of groups.entries()){
  const weight=o=>area(o,s)*rules.largeWeight[o.id],total=sum(rows.map(weight));
  for(const d of rows)large.push({d,w:mix[i]*weight(d)/total})
 }
 assert(Math.abs(sum(large.map(q=>q.w))-1)<1e-12);
 const EV=B*sum(large.map(({d,w})=>w*d.price))+sum(rare.map((o,j)=>o.price*R[j]))+U*ultimate.price;
 return {B,U,R,large,EV}
}
const analytic=plans=>({
 sites:mean(plans.map(m=>m.length)),gross:mean(plans.map(m=>sum(m.map(q=>q.EV)))),
 large:mean(plans.map(m=>any(m.map(q=>q.B)))),
 multiple:mean(plans.map(m=>any(m.map(q=>q.B))-sum(m.map((q,i)=>q.B*(1-any(m.filter((_,j)=>i!==j).map(b=>b.B))))))),
 huge:mean(plans.map(m=>any(m.map(q=>q.B*sum(q.large.map(({d,w})=>d.w*d.h>=12?w:0)))))),
 rare:mean(plans.map(m=>any(m.map(q=>sum(q.R))))),
 ultimate:mean(plans.map(m=>any(m.map(q=>q.U))))
});
const percentile=(xs,ps=[.25,.50,.90,.99])=>{
 xs.sort((a,b)=>a-b);
 return ps.map(p=>xs[Math.ceil(xs.length*p)-1])
};
const fixedSeed=340803;
let state=fixedSeed;
const rng=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
function offline(plans,n){
 const gross=[],counts={large:0,multiple:0,huge:0,rare:0,ultimate:0};
 for(let i=0;i<n;i++){
  let c=0,r=0,u=0,h=0,value=0;
  for(const box of plans[Math.floor(rng()*plans.length)]){
   let a=rng()-box.U;
   if(a<0){u++;value+=ultimate.price;continue}
   const j=box.R.findIndex(p=>(a-=p)<0);
   if(j>=0){r++;value+=rare[j].price;continue}
   if(a>=box.B)continue;
   let b=rng();
   const {d}=box.large.find(o=>(b-=o.w)<0);
   c++;value+=d.price;if(d.w*d.h>=12)h++
  }
  gross.push(value);
  if(c)counts.large++;if(c>1)counts.multiple++;if(h)counts.huge++;if(r)counts.rare++;if(u)counts.ultimate++
 }
 return {n,counts,gross:mean(gross),quantiles:percentile(gross)}
}
const vaultModel=rules.Z.map((_,z)=>model(['vault',z,4,2]));
const expected={},reference={};
for(const size of sizes){
 const plans=sites(size).map(m=>m.map(model));
 expected[size]=analytic(plans);
 reference[size]=offline(plans,200000)
}
assert.equal(Math.round(expected.medium.gross),236741);
for(const [i,key] of ['tenNormal','tenRich'].entries()){
 const plans=[Array.from({length:10},()=>model(['living',0,4,i]))];
 expected[key]=analytic(plans);
 reference[key]=offline(plans,100000)
}
expected.court=analytic([[model(['living',7,4,0])]]);
expected.vault=analytic(vaultModel.map(q=>[q]));
expected.mediumWithVault=analytic(sites('medium').flatMap(m=>vaultModel.map(v=>m.map(model).concat(v))));
console.log('T11 design replay (small / medium / large)',sizes.map(s=>reference[s].counts));

// Two separate sources of randomness. The old map corpus fixes ecology, not each
// iteration's draw. Sample a layout, then derive the client loot seed from a fresh
// 32-bit map key in the same way as exLootBegin on night 1.
const client=await economyTest(page=>page.evaluate(({maps,sizes,seed})=>{
 empty();modeChoice=0;worldTierChoice=unlockedWorldTier=1;
 const layouts={small:[],medium:[],large:[]};
 const boxCtx=(kind,zone,size,rich,tag)=>({kind,zone,size,source:kind==='vault'?'vault':rich?'rich':'normal',
  tag,tier:1,luck:0,credit:0,seed:0});
 for(const [form,size,prefer,seed,rows] of maps){
  const m=exMapPrepare({form,size,prefer,seed,bonus:false});
  check(JSON.stringify(rows)===JSON.stringify(m.sites.map(q=>[q.kind,q.z,q.size,Number(q.rich)])),'map changed '+seed);
  layouts[size].push({form,seed,boxes:m.sites.filter(o=>!['loose','key','corpse'].includes(o.kind))
   .map(q=>boxCtx(q.kind,q.z,q.size,q.rich,q.tag))})
 }
 exMapPrepare({form:'river',size:'medium',prefer:2,seed:340629,bonus:false});startExpeditionNow();
 const state=route.exMap.lootState;
 state.luck=state.credit=0;state.orderTag=null;
 check(state.tier===1&&!exCfg('treasure').treasureVaultEnabled,'trial must be off by default');
 const packing={checked:0,dedicated:0,medical:0,removed:0,removedCells:0,removedInitialValue:0,bonusLost:0,packedValue:0};
 const prices=new Map();
 const rawPlan=exTreasurePlan,cache=new Map();
 function prepare(ctx){
  if(cache.has(ctx))return;
  const plan=rawPlan(ctx);
  ctx.low=ctx.source==='vault'?2:+(ctx.size>=4);
  ctx.candidates=plan.large.length+plan.rare.length+plan.ultimate.length;
  cache.set(ctx,plan)
 }
 // Only memoise the immutable opportunity table. Use live exTreasureRoll and its
 // unchanged interval order, tags, per-site RNG and seeds. Real box spawns below
 // get distinct context objects and always execute the original plan and packer.
 exTreasurePlan=ctx=>cache.get(ctx)||rawPlan(ctx);
 function pack(ctx,key,trace){
  state.seed=ctx.seed;
  const before=trip.ex.treasureLog.length;
  const box=exSearchSpawn({x:p.x,y:p.y,z:ctx.zone,size:ctx.size,kind:ctx.kind,tag:ctx.tag,rich:ctx.source==='rich'});
  const prizes=box.items.filter(o=>box.exSearch.slots[o.id].treasure);
  check(prizes.length===Number(!!key)&&prizes[0]?.key===key,'pack mismatch '+trace);
  check(box.items.length&&box.items.every(o=>fits(box.items,o,o.gx,o.gy,box.size,box.size)),'invalid packing '+trace);
  if(ctx.kind==='medical'){packing.medical++;check(box.items.some(o=>o.key==='bottle'),'no bottle '+trace)}
  if(key){
   const row=trip.ex.treasureLog.pop();
   check(row.key===key&&row.value===price(prizes[0]),'wrong log '+trace);
   packing.dedicated++;
   packing.packedValue+=row.value;packing.removed+=row.removed;
   packing.removedCells+=row.removedCells;packing.removedInitialValue+=row.removedValue;
   packing.bonusLost+=Number(row.bonusLost)
  }
  check(trip.ex.treasureLog.length===before&&chests.pop()===box,'pack cleanup')
  packing.checked++
 }
 const make=(tag,...boxes)=>({form:tag,seed:null,boxes});
 const standard=rich=>[make('ten',...Array.from({length:10},(_,i)=>boxCtx('living',0,4,rich,'plot-'+i)))];
 const vaults=Array.from({length:9},(_,z)=>make('vault',boxCtx('vault',z,4,false,'vault-mural')));
 const court=[make('court',boxCtx('living',7,4,false,'plot-0'))];
 const buckets=()=>({sites:0,large:0,rare:0,ultimate:0});
 const all={};
 let vz=0x2386f6;
 // Independent stream for layout selection. Loot uses a disjoint permutation of
 // 32-bit keys per route rather than repeatedly drawing the same 36 map seeds.
 let x=seed,idx=0;
 const next=()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296};
 function series(name,plans,n,verify=false,paired=false){
  const counts={large:0,multiple:0,huge:0,rare:0,ultimate:0},bySource={},byZone={},byFloor={},byItem={},byForm={};
  const grade=[0,0,0,0,0],first={},last={large:0,rare:0,ultimate:0},gaps={large:[],rare:[],ultimate:[]};
  let total=0,firstShape,shapes=0,items=0;
  const values=new Float64Array(n);
  const quantiles=a=>{
   a.sort((a,b)=>a-b);
   return [.25,.5,.90,.99].map(q=>a[Math.ceil(a.length*q)-1])
  };
  for(const m of plans)for(const q of m.boxes)prepare(q);
  const startKey=idx;
  for(let i=1;i<=n;i++){
   const layout=plans[Math.floor(next()*plans.length)],mapKey=(seed+Math.imul(++idx,0x9e3779b9))>>>0;
   const lootSeed=Math.floor(exTreasureUnit(mapKey,'treasure',1)*4294967296);
   let c=0,r=0,u=0,h=0,value=0;
   const form=byForm[layout.form]??={runs:0,large:0,rare:0,ultimate:0};form.runs++;
   let extraBoxes=[];
   if(paired){
    vz=(Math.imul(vz,1664525)+1013904223)>>>0;
    extraBoxes=vaults[Math.floor(vz*9/4294967296)].boxes
   }
   for(const q of paired?layout.boxes.concat(extraBoxes):layout.boxes){
    q.seed=lootSeed;
    const src=bySource[q.source]??=buckets(),zone=byZone[q.zone]??=buckets(),low=byFloor[q.low]??=buckets();
    src.sites++;zone.sites++;low.sites++;
    const {primary,extra}=exTreasureRoll(q);
    const detail=()=>({trip:i,mapKey,lootSeed,layoutSeed:layout.seed,tag:q.tag,source:q.source,zone:q.zone,side:q.size,floor:q.low,candidates:q.candidates});
    if(verify&&i<=500)pack(q,primary?.key,JSON.stringify(detail()));
    if(q.source==='vault'){
     if(!primary||primary.grade<2||primary.pool!=='常规大型珍宝'||extra?.pool==='常规大型珍宝')throw Error('vault '+JSON.stringify(detail()))
    }else if(extra)throw Error('double '+JSON.stringify(detail()));
    if(!primary)continue;
    for(const item of extra?[primary,extra]:[primary]){
     const key=item.key,d=Econ.meta(key),kind=item.pool==='常规大型珍宝'?'large':item.pool==='破格神话'?'rare':'ultimate';
     if(item.grade<q.low||d.relic.scope==='地区独占'&&d.relic.zone!==q.zone||item.w>q.size||item.h>q.size)
      throw Error('eligibility '+key+' '+JSON.stringify(detail()));
     if(kind==='large'){c++;grade[item.grade]++;if(item.w*item.h>=12)h++}
     else if(kind==='rare')r++;else u++;
     if(item.w*item.h===16){shapes++;firstShape??={...detail(),key}}
     if(!first[kind])first[kind]={...detail(),key};
     src[kind]++;zone[kind]++;low[kind]++;
     byItem[key]=(byItem[key]||0)+1;
     if(!prices.has(key))prices.set(key,price({key,grade:item.grade,count:1}));
     value+=prices.get(key);items++
    }
   }
   for(const kind of ['large','rare','ultimate'])if(kind==='large'?c:kind==='rare'?r:u){
    form[kind]++;counts[kind]++;gaps[kind].push(i-last[kind]);last[kind]=i
   }
   if(c>1)counts.multiple++;if(h)counts.huge++;
   values[i-1]=value;total+=value
  }
  for(const kind of Object.keys(gaps))gaps[kind]=quantiles(gaps[kind]);
  check(Number.isFinite(total),'missing price');
  all[name]={n,startKey,counts,items,shapes,grade,bySource,byFloor,byItem,byZone,byForm,gross:total/n,
   quantiles:quantiles(values),first,gaps,firstShape}
 }
 try{
  series('tenNormal',standard(false),100000);
  series('tenRich',standard(true),100000);
  series('small',layouts.small,200000,true);
  const pairX=x,pairStart=idx;
  series('medium',layouts.medium,200000,true);
  series('large',layouts.large,200000,true);
  series('court',court,500000);
  series('vault',vaults,300000);
  x=pairX;idx=pairStart;
  series('mediumWithVault',layouts.medium,200000,false,true)
 }finally{exTreasurePlan=rawPlan}
 return {revision:state.rulesRevision,all,packing}
},{maps,sizes,seed:7042026}));
const checks=[],failures=[];
function verify(path,count,n,p){
 const rate=count/n,se=Math.sqrt(p*(1-p)/n);
 const z=se?(rate-p)/se:0;
 const passed=Math.abs(rate-p)<=3*se+1e-12;
 const row={path,n,count,rate,p,z,limit:3*se,passed};
 checks.push(row);if(!passed)failures.push(row)
}
for(const [part,sets] of [['offline',reference],['client',client.all]]){
 for(const [name,result] of Object.entries(sets)){
  for(const [kind,count] of Object.entries(result.counts))verify(part+'.'+name+'.'+kind,count,result.n,expected[name][kind]);
 }
}
const {tenNormal,tenRich,medium,mediumWithVault:paired,court,vault}=client.all;
assert(Math.abs(expected.tenNormal.large-.25)<1e-12&&Math.abs(expected.tenRich.large-.35)<1e-12);
assert.deepEqual(paired.bySource.normal,medium.bySource.normal);
assert.deepEqual(paired.bySource.rich,medium.bySource.rich);
assert.equal(paired.counts.large,paired.n);
assert.equal(paired.counts.multiple,medium.counts.large);
assert.equal(vault.counts.large,vault.n);
assert.deepEqual(vault.grade.slice(0,2),[0,0]);
assert(client.packing.checked>=10000&&client.packing.dedicated>=300&&client.packing.medical>0);
const throne=lambda*rules.shares[2]/W[2],tree=(1-.75**.1)*.03/2;
verify('client.court.throne',court.byItem.exLastKingsThrone,court.n,throne);
verify('client.court.throneGivenShape',court.byItem.exLastKingsThrone,court.shapes,throne/(throne+tree));
const firstSeen={};
for(const [k,item] of rare.entries()){
 const rate=mean(calibrated.map(m=>any(m.map(s=>lambda*share(s,k)))));
 firstSeen[item.id]={expectedOccurrences:lambda*rules.shares[k]*medium.n,observed:medium.byItem[item.id],
  visitsToHalf:Math.log(.5)/Math.log(1-rate)};
}
const courtSummary={throne,tree,throneGivenShape:throne/(throne+tree),actual:court.byItem.exLastKingsThrone/court.shapes};
const content={
 basis:'T11. Tier II, normal difficulty, first night, all eligible boxes including locked, no cargo, no luck, no extra vault except named trials. Gross of dedicated slots only. No assumption about actual extraction.',
 seeds:{offline:fixedSeed,client:7042026,pairedVaultArea:0x2386f6,layouts:[340800,340907]},
 legend:'quantiles/gaps P25 P50 P90 P99. gaps count completed inter-arrival intervals, including first, omitting unfinished final interval. bySource/byZone/byFloor count per site, byForm per route. mediumWithVault uses identical medium keys plus one uniform-zone vault. packing checks first 500 runs per size without plan memoisation.',
 W,alpha,lambda,expected,reference,client,firstSeen,courtSummary,checks,failures
};
const path=process.argv.includes('--m75')?'../docs/reviews/C3-M7/part3/return':process.argv.includes('--m7')?'../docs/reviews/C3-M7/part1':process.env.SDC_M6_REPORT?process.env.SDC_M6_REPORT+'/legacy':'../docs/reviews/C3-M4';
mkdirSync(path,{recursive:true});
writeFileSync(path+'/distribution.json',JSON.stringify(content,null,2)+'\n');
console.log('T11 client counts',Object.fromEntries(Object.entries(client.all).map(([k,v])=>[k,v.counts])));
console.log('T11 median gaps',medium.gaps,'gross',medium.gross,'vault paired delta',paired.gross-medium.gross,'court',courtSummary,'packing',client.packing);
console.log('T11 distribution intervals',checks.length,'outliers',failures);
assert.equal(failures.length,0,'Investigate fixed inputs and retain run before adjusting any checks');
