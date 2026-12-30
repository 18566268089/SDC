// T01. Run from SDC-pages. All edits (including corrupt workbooks) are in a disposable directory.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {copyFileSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import vm from 'node:vm';
import ExcelJS from 'exceljs';
import {exportAllTables} from './export-tables.mjs';
import {validateEconomyTables} from './validate-economy-tables.mjs';
import {economyTest} from './economy-fixture.mjs';
import old from './economy-catalog-3408.json' with {type:'json'};

const data='docs/data';
const read=(dir,name)=>readFileSync(join(dir,name),'utf8');
const json=(dir,name)=>JSON.parse(read(dir,name+'.json'));
const books=Object.fromEntries(json(data,'manifest').tables.map(k=>[k,json(data,k)]));
const offline={window:{}};
vm.runInNewContext(read(data,'bundle.js'),offline);
assert.deepEqual(JSON.parse(JSON.stringify(offline.window.__SDC_DATA__)),books,'离线与网页数据不一致');
assert.deepEqual(validateEconomyTables(books),[]);
const base=books.item.item_base,prev=new Map(old.items.map(x=>[x.code,x]));
const added=base.filter(x=>!prev.has(x.code)).map(x=>x.code);
const resized=base.filter(x=>{const o=prev.get(x.code);return o&&(x.w!==o.w||x.h!==o.h)}).map(x=>x.code).sort();
assert.equal(prev.size,235);
assert.equal(added.length,37);
assert.deepEqual(resized,['exMural','exTapestry']);
assert.equal(base.filter(x=>x.kind==='gear').length,59);
assert.equal(base.filter(x=>x.kind==='plan').length,51);
assert.equal(base.filter(x=>x.kind==='material').length,17);
assert.equal(books.item.relic_rule.filter(x=>x.large).length,38);
assert.equal(books.item.relic_rule.filter(x=>x.setCode).length,75);
const calibration=books.expedition.expedition_rules.find(x=>x.code==='treasureCalibration').settings;
assert(Math.abs(calibration.lambda-.01153862657845)<1e-12&&Math.abs(calibration.alpha-.000238987090825)<1e-12);
for(const [book,sheets] of Object.entries(books)){
  const prior=JSON.parse(execFileSync('git',['show',old.commit+':docs/data/'+book+'.json']));
  for(const [name,rows] of Object.entries(prior)){
    const current=name==='expedition_rules'?sheets[name].filter(x=>!['treasure','gold'].includes(x.section)):sheets[name];
    // The migrated fields are the only changes allowed to the old loot tables.
    const rules=books.expedition.expedition_rules;
    for(const [sheet,id,key,priorValue] of rules.find(r=>r.code==='legacyFields').settings){
      if(sheet===name)assert.deepEqual(rows.find(r=>r.id===id)[key],priorValue,'v31 '+name+' '+key)
    }
    if(name==='expedition_rules'){
      const cfg=key=>rows.find(r=>r.code===key);
      cfg('sealGold').settings=0;
      for(const order of cfg('orders').settings)order[3]=0;
      for(const pool of Object.values(cfg('pools').settings)){
        const i=pool.indexOf('coin');if(i>=0)pool[i]='filler'
      }
      Object.assign(cfg('discoveries').settings,{paid:true,price:12})
    }
    if(name==='blessing_def')rows.find(r=>r.code==='goldGuard').t4_params.chance=0;
    if(name==='ui_text'){
      // All pre-C3 strings still have to match. Only the M5 and M7 suffixes may be new.
      const recovery=["m5_held","m5_saved","m5_lost","m5_forfeit","m5_sell","m5_covered","m5_mercy"].concat(
        ["m5_warning","m5_estimate","m5_past","m5_safe_exit","m5_capacity","m5_mercy_lost","m5_next"],
        ["m5_redeem","m5_relief","m5_visit","m5_empty","m5_keep","m5_loan","m5_coin",
         "m5_old_loss","m5_old_next","m5_classic","m5_classic_knife",
         "m5_mail","m5_cancel_gear","m5_coverage","m5_loan_offer",
         "m5_past_gear","m5_declined","m5_unsaved","m5_rebuild",
         "m5_saved_fee","m5_equipped","m5_cash_hint","m5_recover_all","m5_return_one",
         "m5_review_all","m5_save_failure","m5_paused"],
        ["m7_discover","m7_story","m7_caption","m7_skip","m7_protect","m7_sale","m7_first","m7_again","m7_safe","m7_sent"],
        ["m7_title","m7_title_unlocked","m7_altar","m7_exhibit","m7_replay","m7_zone","m7_trips"],
        ["m7_unknown","m7_legacy","m7_since","m7_times","m7_locked","m7_origin","m7_memorial"],
        ["m7_copies","m7_pending","m7_art_error","m7_sold","m7_preview","m7_book","m7_sets"],
        ["m7_milestones","m7_track","m7_untrack","m7_ready","m7_large","m7_back","m7_mythic"]);
      const added=current.slice(rows.length);
      assert.deepEqual(added.map(o=>o.code),recovery);
      assert(added.every((o,i)=>o.id===rows.at(-1).id+i+1&&o.zh?.trim()));
      assert.deepEqual(current.slice(0,rows.length),rows,'旧子表变化 '+name);
    }else {
      // Explicit new text. No blanket exemption for other rows, IDs or prices.
      const textChanges={
        7105:['mythic_mod','desc','搜箱速度 +10%，寻宝率 +12%'],
        7206:['set_def','b4','闪避后 2.5 秒内暴击 +25%，远征暴击击杀恢复 4 耐力并有 22% 概率追加材料'],
        7307:['rune_def','weaponJson',{proc:'killGold',txt:'露天拾金 +10% · 双嵌共 +17%'}],
        20038:['blessing_def','t4_desc','减伤上限 +30%，露天拾金 +15%'],
        21035:['talent_def','desc','寻宝率每阶 +8%，宝箱与精英额外掉淬火石的概率每阶 +12%'],
        32205:['divination_pool','desc','下次九境远征露天拾金 +18%，只在九境消耗。'],
        32305:['raven_offer','desc','下局攻击 +18%、搜索速度 +20%，生命上限临时 −12%。'],
        600322:['story_dialogue','text','随身剩下的[[gold:金币]]还在。你带出去的装备若落在战场，我会替你收着，按[[gold:营地卖价]]就能赎回。'],
        600323:['story_dialogue','text','手边没武器，就来我这里[[gold:免费挑一把]]。新找到的好东西记得放进保险匣，或趁早寄回。'],
        600712:['story_dialogue','text','贵重物品可以放进[[gold:守夜库房]]。出发前也别忘了整理保险匣，给路上的好东西留点位置。'],
        1003001:['npc_bubble','text','出发前，记得给保险匣留点空位。'],
        1003:['npc_rebuild','desc','修复后库房总管·巴顿入驻，开放安全仓库与保险匣升级。']
      };
      for(const row of rows){
        const edit=textChanges[row.id];
        if(edit?.[0]===name)row[edit[1]]=edit[2];
      }
      assert.deepEqual(current,rows,'旧子表变化 '+name);
    }
  }
}

// Compare the frozen registration (including equipment slots) with the running historical client.
const raw=await economyTest(p=>p.evaluate(()=>Object.values(catalog)),{history:true});
assert.deepEqual(raw,old.items.map(x=>[x.code,x.name,x.w,x.h,x.kind,x.slotOrBase]));
const standard=await economyTest(p=>p.evaluate(()=>({active:Econ.active,items:Object.values(catalog)})),{legacy:true});
assert.equal(standard.active,false);
assert.deepEqual(standard.items,raw);
const running=await economyTest(p=>p.evaluate(()=>{
  ensure(Econ.active,'missing C3 harness');
  const rows=DB.all('item_base');
  for(const x of rows){
    const [key,name,w,h,kind,slot]=catalog[x.code];
    ensure(key===x.code&&name===x.name&&w===x.w&&h===x.h,'runtime item '+x.code);
    if(x.kind==='gear')ensure(slot===x.slot&&kind==='gear','gear slot '+x.code);
    if(x.kind==='relic'){
      const o=loot(x.code,0);
      ensure(o.grade===x.grade&&Econ.quoteItem(o).base===x.w*x.h*Econ.meta(x.code).relic.unitGold,x.code);
    }
  }
  return {items:Object.keys(catalog).length,normalPool:relicPools.flat().length};
}));
assert.deepEqual(running,{items:272,normalPool:74});
const intact=await economyTest(p=>p.evaluate(()=>({
  blocked:document.documentElement.dataset.incomplete,
  raw:localStorage.getItem('emberWatch.camp.v22.beta')
})),{raw:'do-not-touch',modify:(file,text)=>file==='data/bundle.js'?execFileSync('git',['show',old.commit+':docs/data/bundle.js'],{encoding:'utf8',maxBuffer:16e6}):text});
assert.deepEqual(intact,{blocked:'true',raw:'do-not-touch'});

for(const module of ['platform','economy']){
 const result=await economyTest(p=>p.evaluate(()=>({
  blocked:document.documentElement.dataset.incomplete,raw:localStorage.getItem('emberWatch.camp.v22.beta')
 })),{raw:'keep-original',modify:(file,src)=>module==='platform'&&file==='platform.js'?
  src.replace('economyVersion: economyEnabled ? 1 : 0','economyVersion: 0'):
  module==='economy'&&file==='expedition/economy.js'?src.replace("const enabled=window.sdcPlatform?.channel==='beta';",'const enabled=false;'):src});
 assert.deepEqual(result,{blocked:'true',raw:'keep-original'})
}
const missing=['economy','economy-save','economy-trade','custody','treasure','treasure-sites','treasure-vault','treasure-validation']
 .map(name=>'expedition/'+name+'.js');
for(const script of missing){
 const result=await economyTest(p=>p.evaluate(()=>({
   stopped:document.documentElement.dataset.incomplete,raw:localStorage.getItem('emberWatch.camp.v22.beta'),
   retry:!!document.querySelector('#resourceError button')
 })),{raw:'preserve',modify:(file,text)=>file===script?'':text});
 assert.deepEqual(result,{stopped:'true',raw:'preserve',retry:true},script)
}
// M2 has the same 272 entries as M3. An item count alone cannot distinguish
// those builds. Exercise the actual startup path with 3408, M2 and partial M3.
const stale=[
 rows=>rows.filter(x=>!['treasureHighlightGold','treasureVault'].includes(x.code)),
 rows=>rows.filter(x=>x.code!=='treasureVaultEnabled'),
 rows=>{rows.find(x=>x.code==='treasureVault').settings.side=5;return rows},
 rows=>{rows.find(x=>x.code==='treasureCalibration').settings.W[2]=0;return rows}
];
for(const mutate of stale){
 const variant=structuredClone(books);
 variant.expedition.expedition_rules=mutate(variant.expedition.expedition_rules);
 const outcome=await economyTest(p=>p.evaluate(()=>({
   stopped:document.documentElement.dataset.incomplete,raw:localStorage.getItem('emberWatch.camp.v22.beta'),
   retry:!!document.querySelector('#resourceError button')
 })),{raw:'preserve',modify:(file,text)=>file==='data/bundle.js'?'window.__SDC_DATA__='+JSON.stringify(variant)+';':text});
 assert.deepEqual(outcome,{stopped:'true',raw:'preserve',retry:true})
}
const invalid=[
  [w=>delete w.item.relic_rule,/relic_rule/],
  [w=>w.item.item_base.find(x=>x.code==='coin').code='lost',/缺少物品 coin/],
  [w=>w.item.item_base.find(x=>x.code==='sword').id=119999,/原有编号/],
  [w=>w.item.item_base.find(x=>x.code==='exGildedArk').code='lost',/缺少物品 exGildedArk/],
  [w=>w.expedition.expedition_rules.find(x=>x.code==='orders').settings[0][3]=1e15,/旧金币金额超限/],
  [w=>w.camp.raven_offer[0].gold=-1,/旧金币金额超限/],
  [w=>w.item.item_base[1].matCode='coin',/matCode/],
  [w=>w.item.item_base[1].slot=5,/slot/],
  [w=>w.item.item_base[0].grade=7,/grade/],
  [w=>w.item.item_base[0].fixedGold=Number.MAX_SAFE_INTEGER,/fixedGold/],
  [w=>w.item.relic_rule[0].uses=['错误用途'],/uses/],
  [w=>w.item.relic_rule[0].pool='破格神话',/pool/],
  [w=>w.item.relic_rule[0].zone=9,/zone/],
  [w=>w.item.item_base.find(x=>x.code==='exGildedArk').grade=2,/itemId/],
  [w=>w.item.economy_rule.find(x=>x.code==='tier').settings.pop(),/tier/],
  [w=>w.item.economy_rule.find(x=>x.code==='matPrices').settings[1][0]=1e8,/拆解返现为负/],
  [w=>w.expedition.expedition_rules.find(x=>x.code==='treasureMix').settings[2][0]=.1,/treasureMix/],
  [w=>w.expedition.expedition_rules.find(x=>x.code==='treasureCalibration').settings.W[0]=.00001,/概率溢出/]
];
for(const [mutate,expected] of invalid){
  const copy=structuredClone(books);
  mutate(copy);
  assert.match(validateEconomyTables(copy).join('\n'),expected);
}

const root=mkdtempSync(join(tmpdir(),'sdc-catalog-test-'));
try{
  const tablesDir=join(root,'tables'),dataDir=join(root,'data');
  mkdirSync(tablesDir);
  for(const k of Object.keys(books))copyFileSync('design/tables/'+k+'.xlsx',join(tablesDir,k+'.xlsx'));
  const verify=()=>{
    for(const file of readdirSync(dataDir))assert.equal(read(dataDir,file),read(data,file),file+' diverged from committed data');
  };
  for(let pass=0;pass<2;pass++){await exportAllTables({tablesDir,dataDir});verify()}
  const path=join(tablesDir,'item.xlsx'),wb=await new ExcelJS.Workbook().xlsx.readFile(path);
  for(const sheet of ['item_base','relic_rule','economy_rule']){
    const ws=wb.getWorksheet(sheet),view=ws.views[0];
    assert.equal(view.xSplit,1);assert.equal(view.ySplit,3);
    ws.getRow(1).eachCell((cell,n)=>{if(!String(ws.getCell(2,n).value).startsWith('#'))assert(cell.note,sheet+' header '+n)});
  }
  const item=wb.getWorksheet('item_base');
  item.getCell('B5').value='coin';
  await wb.xlsx.writeFile(path);
  await assert.rejects(exportAllTables({tablesDir,dataDir}),/句柄重复.*coin/);
  verify();
  item.getCell('B5').value='sword';
  item.getCell('K5').value='coin';
  await wb.xlsx.writeFile(path);
  await assert.rejects(exportAllTables({tablesDir,dataDir}),/Row 5 .*matCode.*sword/);
  verify();
}finally{rmSync(root,{recursive:true,force:true})}
console.log('T01',JSON.stringify({legacy:prev.size,retained:prev.size-resized.length-1,resized,
  channelChanged:['voidEye'],added,invalid:invalid.length+2,mixedVersionBlocked:true,mixedScripts:2,staleBundles:stale.length+1,blockedMissingModules:missing.length,stableExports:2,...running}));
