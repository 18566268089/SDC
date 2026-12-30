// Seed a fresh workbook only. Normal balance edits belong in the workbook.
import {readFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {writeStyledWorkbook} from './init-table.mjs';
const file=resolve('design/tables/expedition.xlsx');
if(existsSync(file)&&!process.argv.includes('--replace-seed'))throw Error('已有远征源表，请直接维护 Excel');
const rows=[];
for(const [i,section] of ['core','cargo','map','search',null,'gold'].entries()){
 if(!section)continue; // 844xxx is reserved for treasure tables.
 const path=resolve('scripts/expedition-'+section+'.json');
 if(!existsSync(path)&&process.argv.includes('--partial'))continue;
 const settings=JSON.parse(readFileSync(path,'utf8'));
 let id=840000+i*1000;
 for(const [code,value] of Object.entries(settings)){
  rows.push({id:++id,section,code,settings:JSON.stringify(value)});
 }
}
await writeStyledWorkbook(file,[{name:'expedition_rules',columns:[
 {zh:'配置编号',en:'id',type:'int*',note:'远征配置唯一编号，按模块分段'},
 {zh:'适用模块',en:'section',type:'string*',note:'core 结算，cargo 物资，map 地图，search 搜索'},
 {zh:'参数',en:'code',type:'string*',note:'模块内唯一参数名'},
 {zh:'参数值',en:'settings',type:'json*',width:76,note:'JSON 值。时间单位为秒，半径为世界像素，比例为小数，格数与数量均为整数。'}
],rows}]);
