// Structural and cross-sheet checks. No runtime values are loaded from this file.
import old from './economy-catalog-3408.json' with {type:'json'};
import segments from './economy-catalog-ids.json' with {type:'json'};

// Append-only compatibility index for the first published IDs. Row sorting in
// the spreadsheet must not change the identity of an item or a stored reference.
const itemIds=new Map(Object.entries(segments).flatMap(([start,keys])=>keys.map((code,i)=>[code,Number(start)+i])));
const legacy=new Map(old.items.map(x=>[x.code,x]));
const pools=['常规收藏品','常规大型珍宝','破格神话','终极收藏品'];
const rare=['voidEye','exFirstFallenStar','exLastKingsThrone'];
const terminal='exUltimateCurio';
const supported=new Set(['出售','陈列','合规配方','委托·史官复原龙骨','锻造·回收锻造用铁料','委托·史官复原旧城门',
  '锻造·切磨成淬火石','委托·史官校勘旧星图','委托·商人筹措渡口药材','委托·古物商配制防蛀香']);
const positive=n=>Number.isFinite(n)&&n>0;
const gold=n=>Number.isSafeInteger(n)&&n>0&&n<1e15;
const probability=n=>Number.isFinite(n)&&n>=0&&n<=1;
const vector=(v,n,test)=>Array.isArray(v)&&v.length===n&&v.every(test);
const sumsToOne=v=>Math.abs(v.reduce((s,x)=>s+x,0)-1)<1e-9;
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const inRange=(v,lo,hi)=>Number.isInteger(v)&&v>=lo&&v<=hi;
const knownMode=kind=>kind==='escort'?'forbidden':['gear','material','plan','relic','currency'].includes(kind)?kind:'fixed';

export function validateEconomyTables(books,sourceRows=new Map()){
  const errors=[];
  const {item_base:base,relic_rule:relic,economy_rule:catalog,unique_def:uniques,rune_def:runes}=books.item||{};
  const expedition=books.expedition?.expedition_rules;
  for(const [key,rows] of Object.entries({item_base:base,relic_rule:relic,economy_rule:catalog,expedition_rules:expedition,unique_def:uniques,rune_def:runes})){
    if(!Array.isArray(rows)||!rows.length)errors.push('['+(key==='expedition_rules'?'expedition':'item')+'.xlsx / '+key+'] 缺少 C3 必需表');
  }
  if(errors.length)return errors;
  const byCode=new Map(base.map(x=>[x.code,x])),byId=new Map(base.map(x=>[x.id,x]));
  function report(sheet,rows){
    const wb=sheet==='expedition_rules'?'expedition':'item';
    return (row,field,why)=>{
      const code=row?.code||byId.get(row?.itemId)?.code||row?.itemId||'—';
      const i=sourceRows.get(row)??(row?rows.indexOf(row)+4:'—');
      errors.push('['+wb+'.xlsx / '+sheet+' / Row '+i+' / '+field+' / '+code+'] '+why+' ('+JSON.stringify(row?.[field])+')');
    };
  }
  const itemError=report('item_base',base),relicError=report('relic_rule',relic);
  const econError=report('economy_rule',catalog),dropError=report('expedition_rules',expedition);
  function params(rows,checks,fail){
    const byName=new Map(rows.map(x=>[x.code,x]));
    for(const [code,valid] of Object.entries(checks)){
      const row=byName.get(code);
      if(!row||!valid(row.settings))fail(row,'settings','缺失或非法配置 '+code);
    }
    return Object.fromEntries(rows.map(x=>[x.code,x.settings]));
  }
  const r=params(catalog,{
    version:n=>n===1,scale:n=>n===1000,G:g=>same(g,['普通','精良','史诗','传说','神话']),
    H:h=>same(h,['Ⅰ','Ⅱ','Ⅲ']),Z:z=>same(z,old.zones),
    shopRatio:n=>positive(n)&&n>1,neutral:probability,rollFloors:a=>vector(a,3,positive),rollMax:positive,
    salvRange:a=>vector(a,2,probability)&&a[0]>=.6&&a[1]<=.8&&a[0]<=a[1],
    base:a=>vector(a,5,gold),tier:a=>vector(a,3,positive),area:o=>[1,2,3,4,6].every(k=>positive(o?.[k])),
    unique:positive,roll:n=>probability(n)&&n<=.5,salv:n=>probability(n)&&n>=.6&&n<=.8,
    matQty:a=>vector(a,5,gold),dustQty:a=>vector(a,5,n=>n===0||gold(n)),
    matPrices:a=>vector(a,3,row=>vector(row,5,gold)),planPrices:a=>vector(a,5,gold),
    columns:v=>v&&Object.keys(v).length===5&&['oldGold','newGold','ratio','quantity','progress'].every(k=>
      Array.isArray(v[k])&&v[k].length>0&&v[k].every(x=>typeof x==='string'&&x.includes('.')))
  },econError);
  const t=params(expedition.filter(x=>x.section==='treasure'),{
    treasureSources:v=>Array.isArray(v)&&same(v.slice().sort(),['living','locked','magic','medical','military','production','treasure']),
    treasureRates:v=>vector(v,2,probability)&&v[0]<v[1],treasureBaseN:gold,
    treasureMix:v=>vector(v,3,a=>vector(a,5,probability)&&sumsToOne(a))&&!v[2][0]&&!v[2][1],
    treasureRare:v=>same(v,rare),treasureShares:v=>vector(v,3,positive)&&sumsToOne(v),
    treasureMedian:v=>vector(v,2,gold),treasureAreas:v=>vector(v,3,positive),
    treasurePreference:positive,treasureLuckCap:probability,treasureCreditStep:probability,
    treasureCalibration:v=>gold(v?.version)&&positive(v.lambda)&&positive(v.alpha)&&vector(v.W,3,positive),
    treasureVaultEnabled:v=>typeof v==='boolean',treasureHighlightGold:gold,
    treasureVault:v=>v?.side===4&&['title','proof','other','locked','hint','found','opened','blocked'].every(k=>
      typeof v[k]==='string'&&v[k].length>0&&v[k].length<=40&&!/[<>]/.test(v[k]))
  },dropError);
  const weights=a=>vector(a,3,v=>Number.isSafeInteger(v)&&v>=0)&&a.reduce((s,n)=>s+n,0)===100;
  const amounts=a=>Array.isArray(a)&&a.length>0&&a.every((n,i)=>gold(n)&&n%1000===0&&(!i||n>a[i-1]));
  const sources=['living','production','treasure','loose'];
  const g=params(expedition.filter(x=>x.section==='gold'),{
    goldSizes:v=>['small','medium','large'].every(k=>vector(v?.[k],2,n=>inRange(n,1,100))),
    smallOffsets:v=>same(v,[-2,-1,0,1,2]),nextSmall:v=>same(v,[2,3]),
    smallGold:amounts,largeGold:amounts,smallWeights:weights,largeWeights:weights,
    minGap:gold,entryGap:gold,capBp:v=>inRange(v,1,10000),
    greedBp:v=>vector(v,2,x=>inRange(x,0,10000))&&v[1]>=v[0],
    guardBp:v=>inRange(v,0,10000),bladeSearch:probability,tabooSearch:probability,raiderSt:gold,
    replacement:v=>[...sources,'corpse','legacy','cursed'].every(k=>['bottle','dust','material'].includes(v?.[k])),
    legacySeal:gold,legacyOrderGold:v=>['ore','relic','forge','survey'].every(k=>gold(v?.[k])),
    legacyFields:v=>vector(v,8,a=>Array.isArray(a)&&a.length===4&&Object.values(books).some(w=>
      w[a[0]]?.some?.(r=>r.id===a[1]&&Object.hasOwn(r,a[2])))),
    intro:v=>typeof v==='string'&&v.length>0,
    service:v=>['intel','reforge','raven'].every(k=>typeof v?.[k]==='boolean')&&
      [15000,20000].includes(v.advancedReforgeBp)&&[25000,40000].includes(v.ravenExtraGold)&&
      v.ravenExtraLimit===1&&same(v.ravenIds,[32301,32302,32303])&&
      v.ravenIds.every(id=>books.camp?.raven_offer?.some(row=>row.id===id))
  },dropError);
  if(errors.length)return errors;
  // Report invalid refill prices at the editable source, not on the service switch.
  for(const row of books.camp.raven_offer){
    if(g.service.ravenIds.includes(row.id)&&!gold(row.gold))
      errors.push('[camp.xlsx / raven_offer / '+row.id+' / gold] 旧金币金额超限或缺失，补购原价须为正整数')
  }
  if(g.smallGold.at(-1)>=g.largeGold[0]||Object.values(g.goldSizes).some(row=>row[0]+g.smallOffsets[0]<1)||
     ['gold.smallGold','gold.largeGold'].some(key=>!r.columns.newGold.includes(key)))
    errors.push('[expedition.xlsx / gold] 堆额、数量或金币单位分类错误');
  if(r.salv<r.salvRange[0]||r.salv>r.salvRange[1])econError(catalog.find(x=>x.code==='salv'),'settings','拆解比例超出返还上下限');
  if(r.rollFloors.some(x=>x>=r.rollMax))econError(catalog.find(x=>x.code==='rollFloors'),'settings','词条下限不得达到上限');
  const seen=new Set();
  const ex=Object.fromEntries(expedition.map(x=>[x.section+'.'+x.code,x.settings]));
  const intel=ex['map.discoveries'];
  if(typeof intel?.paid!=='boolean'||![8,12].includes(intel.price)||
     !r.columns.oldGold.includes('map.discoveries.price')||!r.columns.newGold.includes('gold.service.ravenExtraGold')||
     !r.columns.ratio?.includes('gold.service.advancedReforgeBp')||!r.columns.quantity?.includes('gold.service.ravenExtraLimit'))
    errors.push('[expedition.xlsx / gold.service] 情报价、服务开关或计量单位错误');
  if(ex['core.sealGold']!==0||!vector(ex['cargo.orders'],4,row=>row[3]===0&&row[4]==='dust'&&gold(row[5])))
    errors.push('[expedition.xlsx] 王印与出征委托只能发放实物');
  if(Object.entries(ex['search.pools']||{}).some(([k,a])=>!Array.isArray(a)||a.includes('coin')||
      a.filter(x=>x==='filler').length!==Number(sources.includes(k)))||sources.some(k=>!ex['search.pools']?.[k]))
    errors.push('[expedition.xlsx / search.pools] 搜索禁止金币，原金币位需替换为一件实物');
  for(const key of t.treasureSources){
    if(!ex['search.pools']?.[key]?.length)errors.push('[expedition.xlsx / search.pools] 缺失来源 '+key);
  }
  function checkOldGold(key,value){
    if(!Number.isSafeInteger(value)||value<0||value*r.scale>=1e15)errors.push('['+key+'] 旧金币金额超限或缺失');
  }
  for(const [unit,columns] of Object.entries(r.columns)){
    for(const key of columns){
      if(seen.has(key))econError(catalog.find(x=>x.code==='columns'),'settings','重复金额来源 '+key);
      seen.add(key);
      if(unit!=='oldGold')continue;
      const [sheet,col]=key.split('.');
      const table=Object.values(books).find(w=>w[sheet])?.[sheet];
      if(table){
        for(const row of table)checkOldGold(key+' / '+row.id,row[col]);
      }else if(key==='map.discoveries.price')checkOldGold(key,intel?.price);
      else if(key==='cargo.upgrade.gold')checkOldGold(key,ex['cargo.upgrade']?.gold);
      else if(key==='cargo.orders[*][3]'||key==='search.stocks.*[1]'){
        const orders=key.startsWith('cargo'),rows=Object.values(ex[orders?'cargo.orders':'search.stocks']||{});
        if(!rows.length)errors.push('['+key+'] 缺少旧制货品');
        for(const row of rows)checkOldGold(key,row?.[orders?3:1]);
      }else checkOldGold(key,ex[key]);
    }
  }
  if(base.length!==272||byId.size!==272||byCode.size!==272)itemError(null,'code','预期 272 个唯一标识');
  for(const code of itemIds.keys())if(!byCode.has(code))itemError(null,'code','缺少物品 '+code);
  for(const x of base){
    const o=legacy.get(x.code);
    if(!inRange(x.id,100001,599999)||x.id!==itemIds.get(x.code))itemError(x,'id','未登记的键或原有编号被修改');
    if(!inRange(x.w,1,4)||!inRange(x.h,1,4))itemError(x,'w','宽高须在 1–4 格内');
    if(o){
      const oldLarge=o.kind==='treasure';
      if(x.kind!==(oldLarge?'relic':o.kind))itemError(x,'kind','旧类型不匹配 '+o.kind);
      if(o.name!==x.name)itemError(x,'name','旧名称不匹配 '+o.name);
      if((oldLarge?3:o.w)!==x.w||(oldLarge?2:o.h)!==x.h)itemError(x,'w','与原目录尺寸或大件迁移规则不符');
    }else if(x.kind!=='relic')itemError(x,'kind','新增项目必须是收藏品');
    if(x.priceMode!==knownMode(x.kind))itemError(x,'priceMode','定价类型不匹配');
    if(x.priceMode==='fixed'?!gold(x.fixedGold):x.fixedGold!==(x.kind==='currency'?1:0))itemError(x,'fixedGold','固定金额错误，其他项须留空');
    const unique=uniques.some(d=>d.code===x.code),gear=x.kind==='gear',material=x.kind==='material';
    const variable=material||x.kind==='plan'||gear&&!unique;
    if(variable?x.grade!==null:!inRange(x.grade,0,4))itemError(x,'grade','固定品质须为 0–4，浮动品质留空');
    if((x.category==='暗金')!==unique||unique&&x.grade!==4)itemError(x,'category','暗金应与 unique_def 一致且品级固定神话');
    if(x.kind==='rune'&&x.grade!==runes.find(d=>d.code===x.code)?.grade)itemError(x,'grade','符文与 rune_def 品级不一致');
    if(material?!inRange(x.band,0,2):x.band!==null)itemError(x,'band','材料档错误');
    if(gear?x.slot!==o?.slotOrBase||!inRange(x.slot,0,5):x.slot!==null)itemError(x,'slot','装备槽位与 3408 不符');
    if(gear?x.matCode!==o?.matCode||byCode.get(x.matCode)?.kind!=='material':x.matCode!=='')itemError(x,'matCode','无效拆解材料');
  }
  const ids=new Set(),counts=[0,0,0,0],byRelic=new Map();
  for(const q of relic){
    const x=byId.get(q.itemId);
    if(!x||x.kind!=='relic'||ids.has(x.id)||q.id!==q.itemId){relicError(q,'itemId','须一对一引用收藏品');continue}
    ids.add(x.id);
    byRelic.set(x.code,q);
    const prior=legacy.get(x.code);
    const large=prior?.kind!=='relic'&&x.code!==terminal;
    const pool=x.code===terminal?3:rare.includes(x.code)?2:large?1:0;
    counts[pool]++;
    if(q.pool!==pools[pool]||x.category!==q.pool||q.large!==large)relicError(q,'pool','渠道或大件标签与物品不符');
    if(q.setCode!==(prior?.setCode||''))relicError(q,'setCode','不得改变原套组');
    if(!Array.isArray(q.uses)||!q.uses.includes('出售')||q.uses.some(u=>!supported.has(u)))relicError(q,'uses','未知或未开放的用途');
    if(!inRange(q.weight,1,4))relicError(q,'weight','权重应为 1–4');
    if(!['地区独占','地区偏好','全境通用'].includes(q.scope)||(q.scope==='全境通用'?q.zone!==null:!inRange(q.zone,0,8)))relicError(q,'zone','非法地区范围');
    const area=x.w*x.h;
    if(x.grade!==(prior?.grade??x.grade)||area>[6,6,6,9,16][x.grade]||pool>=2&&x.grade!==4)
      relicError(q,'itemId','藏品品级或面积错误');
    const band=pool===3?[13140000,13140000]:pool===2?[800000,3000000]:[[2000,5000],[8000,15000],[25000,50000],[80000,150000],[200000,500000]][x.grade];
    if(!band||!gold(q.unitGold)||q.unitGold<band[0]||q.unitGold>band[1]||pool===3&&area!==1)
      relicError(q,'unitGold','单格价值越界或终极品非单格');
    if((pool===2&&q.zone!==[8,4,7][rare.indexOf(x.code)])||
      (pool===2&&q.scope!==(x.code==='voidEye'?'地区偏好':'地区独占'))||pool===3&&q.scope!=='全境通用')
      relicError(q,'zone','稀有藏品的合法地区或范围不符');
  }
  if(!same(counts,[74,36,3,1])||relic.length!==114)relicError(null,'pool','渠道数量须为 74/36/3/1');
  if(errors.length)return errors;

  // Inspect actual eligible options after dimensional and geographic filtering.
  for(let z=0;z<9;z++){
    const local=relic.filter(q=>q.large&&q.zone===z);
    if(local.filter(q=>q.scope==='地区独占').length!==1||local.filter(q=>q.scope==='地区偏好').length!==2)
      relicError(local[0],'zone','每个地区大件需 1 独占、2 偏好，地区 '+z);
    const available=relic.filter(q=>q.pool===pools[1]&&(q.scope!=='地区独占'||q.zone===z)).map(q=>byId.get(q.itemId));
    if(![2,3,4].every(g=>available.some(x=>x.grade===g)))relicError(null,'pool','特殊宝库缺少合法保底档，地区 '+z);
    if(!available.some(x=>x.grade<4&&x.w<=3&&x.h<=3&&x.w*x.h<9))relicError(null,'pool','医疗柜无合法大件，地区 '+z);
    const c=t.treasureCalibration;
    const total=rare.reduce((s,code,i)=>{
      const q=byRelic.get(code);
      const w=q.zone===z&&q.scope==='地区偏好'?t.treasurePreference:q.scope==='地区独占'&&q.zone!==z?0:1;
      return s+c.lambda*t.treasureShares[i]*w/c.W[i];
    },0)*(1+t.treasureLuckCap);
    t.treasureAreas.forEach((value,i)=>{
      const B=i===2?0:1-Math.pow(1-t.treasureRates[i],1/t.treasureBaseN);
      if(total+B+c.alpha*value>1)dropError(expedition.find(x=>x.code==='treasureCalibration'),'settings','同一位置概率溢出，地区 '+z);
    });
  }
  // The material cost has to fit even the lowest possible sale price.
  for(const x of base.filter(x=>x.kind==='gear')){
    const mat=byCode.get(x.matCode),unique=x.category==='暗金';
    for(const [i,tier] of r.tier.entries())for(let g=unique?4:0;g<5;g++){
      const min=r.base[g]*tier*r.area[x.w*x.h]*(unique?r.unique:1);
      const max=min*(1+r.roll);
      const value=r.matPrices[mat.band][g]*r.matQty[g]+byCode.get('dust').fixedGold*r.dustQty[g]+
        (g>=3&&i>0?byCode.get(i===1?'erodeCore':'nightCore').fixedGold:0);
      if(!gold(Math.round(max))||!gold(Math.round(min))||!Number.isSafeInteger(value)||value>Math.round(Math.round(min)*r.salv)){
        itemError(x,'matCode','金额越界或拆解返现为负，品质 '+g+'，阶位 '+i);
        break;
      }
    }
  }
  return errors;
}
