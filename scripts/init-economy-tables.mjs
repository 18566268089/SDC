// C3 bootstrap only. After the initial import, edit the Excel workbooks directly.
import ExcelJS from 'exceljs';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,writeFileSync,copyFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve} from 'node:path';
import {appendStyledSheets} from './init-table.mjs';
import old from './economy-catalog-3408.json' with {type:'json'};
import segments from './economy-catalog-ids.json' with {type:'json'};

const source=name=>JSON.parse(readFileSync(resolve('../docs/design/经济平衡',name+'.json'),'utf8'));
const files=['item','expedition'].map(name=>resolve('design/tables',name+'.xlsx'));
const [item,expedition]=await Promise.all(files.map(file=>new ExcelJS.Workbook().xlsx.readFile(file)));
const ex=expedition.getWorksheet('expedition_rules');
const added=['item_base','relic_rule','economy_rule'].filter(name=>item.getWorksheet(name));
const exAdded=ex.getColumn(2).values.includes('treasure');
if(added.length||exAdded){
  if(added.length!==3||!exAdded)throw Error('C3 表不完整，请先还原完整源表');
  console.log('经济表已初始化，不覆盖已有配置');
  process.exit(0);
}
const {rules,items}=source('物品定价参数'),relics=source('收藏品');
const prev=new Map(old.items.map(x=>[x.code,x]));
assert.equal(prev.size,235);
assert.deepEqual(rules.Z,old.zones);
const ids=new Map(Object.entries(segments).flatMap(([start,keys])=>keys.map((code,i)=>[code,Number(start)+i])));
const base=[],list=[];
for(const d of [...items,...relics]){
  const kind=d.k||'relic',ref=prev.get(d.id);
  const slot=kind==='gear'?ref.slotOrBase:null;
  const id=ids.get(d.id);
  assert(id&&ids.delete(d.id),'重复或未登记的标识 '+d.id);
  const priceMode=kind==='escort'?'forbidden':['gear','material','plan','relic','currency'].includes(kind)?kind:'fixed';
  const grade=d.grade==='浮动'?null:rules.G.indexOf(d.grade);
  base.push({id,code:d.id,name:d.name,kind,w:d.w,h:d.h,priceMode,grade,
    fixedGold:['currency','fixed'].includes(priceMode)?d.price:null,band:d.band,matCode:d.mat,slot,category:d.category||d.pool});
  if(kind!=='relic')continue;
  assert.equal(d.w*d.h*d.unit,d.price,d.id);
  const uses=d.use.split('／').filter(x=>!x.startsWith('锻造·抵扣')&&x!=='收藏方式待议');
  list.push({id,itemId:id,pool:d.pool,large:d.large?1:0,unitGold:d.unit,scope:d.scope,
    zone:d.zone==='全境'?null:rules.Z.indexOf(d.zone),weight:rules.largeWeight[d.id]??1,
    setCode:d.set,uses:uses.join('|')});
}

assert.equal(ids.size,0,'输入清单缺失物品');
const col=(zh,en,type,note,width)=>({zh,en,type,note,width});
const idCol=col('编号','id','int*','唯一正整数，分段稳定主键。旧编号不可复用。');
const economy={
  version:1,scale:1000,shopRatio:1.71,neutral:0.5,rollFloors:[0.85,0.95,1],rollMax:1.15,salvRange:[0.6,0.8],
  ...Object.fromEntries(['G','Z','H','base','tier','area','unique','roll','salv','matQty','dustQty','matPrices','planPrices'].map(key=>[key,rules[key]])),
  columns:{
    oldGold:['gear_tier.craftGold','camp_level.gold','alchemy_recipe.gold','potion_mod.gold','raven_offer.gold',
      'npc_rebuild.gold','skill_base.goldUnlock','achievement.gold','core.shipMin','core.sealGold',
      'cargo.upgrade.gold','cargo.orders[*][3]','search.stocks.*[1]','map.discoveries.price'],
    newGold:['item_base.fixedGold','relic_rule.unitGold','economy_rule.base','economy_rule.matPrices','economy_rule.planPrices','gold.smallGold','gold.largeGold','gold.service.ravenExtraGold'],
    ratio:['core.shipRate','cargo.raven.relicMargin','economy_rule.shopRatio','economy_rule.salv','gold.service.advancedReforgeBp'],
    quantity:['cargo.upgrade.count','cargo.orders[*][2]','cargo.orders[*][5]','search.stocks.*[2]','gold.service.ravenExtraLimit'],
    progress:['cargo.upgrade.grade','map.intel']
  }
};
const notes={
  version:'经济版本，独立于存档结构',scale:'旧金转新金倍数',shopRatio:'随机货架与可售额最低倍率',
  neutral:'旧装中性分位',rollFloors:'普通、神话、暗金词条下限',rollMax:'词条归一化上限',
  salvRange:'允许的基础回收占比区间',G:'品级顺序 0–4',Z:'地区索引 0–8',H:'装备阶位顺序 0–2',
  base:'五档装备基价，新金',tier:'三阶售价系数',area:'装备面积到售价系数',unique:'暗金售价系数',
  roll:'满成色的额外售价比例',salv:'基础回收目标占比',matQty:'五档返还基材件数',dustQty:'五档基础返石数',
  matPrices:'材料档 0–2 各五档，新金',planPrices:'五档图纸回收价，新金',columns:'既有金额列与嵌套字段的单位登记'
};
appendStyledSheets(item,[
  {name:'item_base',columns:[
    idCol,col('物品键','code','string*','原存档 code，区分大小写，禁止修改'),
    col('名称','name','string*','物品基础名称，与目录一致'),
    col('类型','kind','string*','原物品类型。所有收藏品含大件统一为 relic，押运品为 escort'),
    col('宽','w','int*','基础朝向宽 1–4'),col('高','h','int*','基础朝向高 1–4'),
    col('定价方式','priceMode','string*','currency 面值、gear 装备、material 材料、plan 图纸、fixed 固定、relic 单格、forbidden 禁售'),
    col('品质','grade','int','0 普通、1 精良、2 史诗、3 传说、4 神话。浮动留空'),
    col('固定价','fixedGold','int','新金币，只有 fixed、currency 填写，按件计'),
    col('材料档','band','int','仅材料填 0、1、2 表示甲乙丙档'),
    col('拆解材料','matCode','string','仅装备填物品目录中材料的 code'),
    col('装备槽','slot','int','仅装备填 0 武器、1 胸甲、2 饰品、3 头盔、4 战靴、5 护手'),
    col('分类','category','string*','物品中文大类，暗金标记为暗金，收藏品与产出渠道一致')
  ],rows:base},
  {name:'relic_rule',columns:[
    idCol,col('物品编号','itemId','ref<item_base>*','一对一引用 item_base.id，必须属于 relic'),
    col('渠道','pool','string*','常规收藏品、常规大型珍宝、破格神话、终极收藏品四选一'),
    col('大件','large','bool*','1 大件禁寄，0 非大件'),col('单格价值','unitGold','int*','每格新金币，总价由宽高乘积派生'),
    col('地区范围','scope','string*','全境通用、地区偏好、地区独占'),
    col('地区','zone','int','0–8 见 economy_rule.Z，全境留空'),
    col('基础权重','weight','int*','正整数 1–4，仅用于合法同档候选；特殊池使用独立分配'),
    col('套组','setCode','string','原 15 套展示名，无套组留空'),
    col('用途','uses','string[]*','用 | 分隔，按用途登记。未接入的委托和配方不自动生效。',45)
  ],rows:list},
  {name:'economy_rule',columns:[idCol,col('参数键','code','string*','经济参数名，须唯一'),
    col('参数值','settings','json*','JSON 结构，金额仅用整数，倍率与比例均为小数',80),
    col('说明','#note','string','单位和适用范围，供配表人员阅读',32)
  ],rows:Object.entries(economy).map(([code,value],n)=>({id:850001+n,code,settings:JSON.stringify(value),'#note':notes[code]}))}
]);
for(const ws of item.worksheets.slice(-3)){
  for(let r=4;r<=ws.rowCount;r++){
    const row=ws.getRow(r);
    if(ws.name==='economy_rule')row.height=Math.max(24,17*Math.ceil(row.getCell(3).text.length/64));
  }
}
const opportunities=source('地图机会样本');
assert.deepEqual(opportunities.zones,rules.Z);
const eligible=['living','production','medical','military','magic','treasure','locked'];
const rare=['voidEye','exFirstFallenStar','exLastKingsThrone'].map(k=>relics.find(d=>d.id===k));
const maps=opportunities.maps.filter(m=>m[1]==='medium').map(m=>m[4].filter(([k])=>eligible.includes(k)));
assert.equal(maps.length,36);
const sum=xs=>xs.reduce((a,b)=>a+b,0);
const average=f=>sum(maps.map(f))/maps.length;
function opportunity(d,[kind,z,s]){
  if(d.w>s||d.h>s||(kind==='medical'&&d.w*d.h>=s*s))return 0;
  if(d.scope==='地区独占'&&rules.Z[z]!==d.zone)return 0;
  return d.scope==='地区偏好'&&rules.Z[z]===d.zone?6:1;
}
const W=rare.map(d=>average(m=>sum(m.map(b=>opportunity(d,b)))));
function solve(rate,median){
  let low=0,high=.2;
  for(let step=0;step<65;step++){
    const x=(low+high)/2;
    const p=1-average(m=>m.reduce((prob,b)=>prob*(1-x*rate(b)),1));
    if(p<1-Math.pow(2,-1/median))low=x;
    else high=x;
  }
  return (low+high)/2;
}
const lambda=solve(b=>sum(rare.map((d,i)=>rules.shares[i]*opportunity(d,b)/W[i])),rules.median[0]);
const alpha=solve(b=>rules.areas[b[3]],rules.median[1]);
const treasure={
  treasureSources:eligible,treasureRates:rules.rates,treasureBaseN:rules.baseN,treasureMix:rules.mix,
  treasureShares:rules.shares,treasureMedian:rules.median,treasureAreas:rules.areas,
  treasurePreference:6,treasureRare:rare.map(d=>d.id),treasureLuckCap:.5,treasureCreditStep:.015,
  treasureCalibration:{version:3408,W,lambda,alpha},treasureVaultEnabled:false,
  treasureHighlightGold:10000000,
  treasureVault:{side:4,title:'特殊宝库',proof:'宝库凭据',other:'切换展位',locked:'需找到本图凭据',hint:'宝库凭据藏在',found:'取得宝库凭据，地图已标出入口',opened:'已开启宝库，凭据已使用',blocked:'宝库尚未解锁，请先搜索凭据标记处'}
};
assert.deepEqual(ex.getRow(2).values.slice(1),['id','section','code','settings']);
const template=ex.getRow(ex.rowCount);
for(const [i,[code,value]] of Object.entries(treasure).entries()){
  const row=ex.addRow([844001+i,'treasure',code,JSON.stringify(value)]);
  row.eachCell((cell,index)=>{cell.style=template.getCell(index).style});
  row.height=20*Math.ceil(row.getCell(4).text.length/70);
}
ex.getCell('B1').note='core 结算、cargo 物资、map 地图、search 搜索、treasure 经济新版珍宝。';
const backup=mkdtempSync(resolve(tmpdir(),'sdc-c3-before-'));
const buffers=await Promise.all([item,expedition].map(wb=>wb.xlsx.writeBuffer()));
const backups=files.map((file,i)=>resolve(backup,i?'expedition.xlsx':'item.xlsx'));
files.forEach((file,i)=>copyFileSync(file,backups[i]));
try{
  files.forEach((file,i)=>writeFileSync(file,buffers[i]));
}catch(error){
  files.forEach((file,i)=>copyFileSync(backups[i],file));
  throw error;
}
console.log({backup,items:base.length,relics:list.length,economy:Object.keys(economy).length,treasure:Object.keys(treasure).length,lambda,alpha});
