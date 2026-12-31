'use strict';
// Map 3.0 Hand-Crafted Organic Multi-Floor Outdoor Blueprints:
// Replaces the legacy symmetric left/right column grid for all 4 outdoor
// theaters (crossing, ridge, basin, citadels) with genuinely distinct,
// asymmetric geographical layouts, per-run dynamic route twists, and full
// vertical multi-floor structures (B1 / 1F / 2F / 3F).

const exBlueprints=(()=>{
 function hash2(x,y,s){
  let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(s,1442695041);
  n=(n^(n>>>13))*1274126177;
  return ((n^(n>>>16))>>>0)/4294967295
 }
 function vNoise(x,y,s){
  const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi;
  const u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);
  const a=hash2(xi,yi,s),b=hash2(xi+1,yi,s),c=hash2(xi,yi+1,s),d=hash2(xi+1,yi+1,s);
  return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v
 }
 function fbm(x,y,s){
  return vNoise(x,y,s)*.6+vNoise(x*2.13,y*2.13,s+17)*.28+vNoise(x*4.31,y*4.31,s+31)*.12
 }

 // ---- 1. CROSSING: S-Curve River Bend + Central Sandbar Ferry Town (B1 / 1F / 2F) ----
 function crossingSpec(mw,mh,seed,variant){
  const maxY=MINY+mh;
  const riverX=y=>{
   const t=(y-MINY)/mh;
   return Math.round(mw*(.54-.19*Math.sin(t*Math.PI*1.35+.25)+.14*(t-.5)))
  };
  const sandbar={x:Math.round(mw*.50),y:Math.round(MINY+mh*.50),rx:Math.round(mw*.148),ry:Math.round(mh*.175)};
  const northOpen=variant===0,eastOpen=variant===1;
  const bridges=[
   {id:'north',kind:'stone',open:northOpen,a:{x:Math.round(mw*.34),y:Math.round(MINY+mh*.25)},b:{x:Math.round(mw*.46),y:Math.round(MINY+mh*.38)},r:42,label:northOpen?'北石拱桥(通)':'北桥坍塌'},
   {id:'ferry',kind:'wood',open:true,a:{x:Math.round(mw*.61),y:Math.round(MINY+mh*.48)},b:{x:Math.round(mw*.74),y:Math.round(MINY+mh*.42)},r:44,label:'渡口木桥'},
   {id:'ford',kind:'ford',open:true,a:{x:Math.round(mw*.26),y:Math.round(MINY+mh*.68)},b:{x:Math.round(mw*.40),y:Math.round(MINY+mh*.56)},r:48,label:'西砾石浅滩'},
   {id:'east',kind:'wood',open:eastOpen,a:{x:Math.round(mw*.56),y:Math.round(MINY+mh*.64)},b:{x:Math.round(mw*.69),y:Math.round(MINY+mh*.77)},r:42,label:eastOpen?'东浮桥(通)':'东浮桥冲毁'}
  ];
  // Organic landmark anchors (NOT left/right columns!)
  const anchors=[
   {x:Math.round(mw*.19),y:Math.round(MINY+mh*.24),role:'highland',title:'霜林猎户高坡'},
   {x:sandbar.x,y:sandbar.y,role:'sandbar',title:'河心古渡废镇'},
   {x:Math.round(mw*.82),y:Math.round(MINY+mh*.35),role:'camp',title:'东南残垣军营'},
   {x:Math.round(mw*.21),y:Math.round(MINY+mh*.81),role:'shoal',title:'南岸芦苇哨口'}
  ];
  const entries=[
   {x:Math.round(mw*.09),y:Math.round(MINY+mh*.20)},
   {x:Math.round(mw*.10),y:Math.round(MINY+mh*.83)},
   {x:Math.round(mw*.91),y:Math.round(MINY+mh*.34)}
  ];
  const exits=[
   {x:Math.round(mw*.85),y:Math.round(MINY+mh*.84),kind:'fixed'}
  ];
  const roads=[
   [entries[0],anchors[0],bridges[0].a,bridges[0].b,anchors[1],bridges[1].a,bridges[1].b,anchors[2],entries[2]],
   [entries[1],anchors[3],bridges[2].a,bridges[2].b,anchors[1],bridges[3].a,bridges[3].b,exits[0]],
   [anchors[2],{x:Math.round(mw*.84),y:Math.round(MINY+mh*.62)},exits[0]]
  ];
  return {id:'crossing',tex:'groundCrossing',riverX,sandbar,bridges,anchors,entries,exits,roads,
   cliffs:[{x0:0,y0:MINY,x1:Math.round(mw*.31),y1:Math.round(MINY+mh*.42)}],
   tip:northOpen?'北石拱桥畅通 · 东浮桥冲毁 · 河心废镇老驿站藏 B1 河底暗渠':'东浮桥畅通 · 北石桥坍塌 · 河心废镇老驿站藏 B1 河底暗渠',
   landmarks:[
    {kind:'inn',x:sandbar.x,y:sandbar.y-46,w:176,h:146,title:'河心老驿站'},
    {kind:'cabin',x:anchors[0].x-48,y:anchors[0].y-42,w:126,h:104,title:'猎户木屋'},
    {kind:'cabin',x:anchors[0].x+72,y:anchors[0].y-58,w:112,h:92,title:'守林棚'},
    {kind:'arch',x:anchors[2].x-24,y:anchors[2].y-48,w:116,h:96,title:'残垣军营拱门'}
   ],
   subFloors:(m,z0,z1)=>{
    // B1 Dual-exit Smuggling Cellar & Underwater Canal (Sandbar Inn <-> SE Bank!)
    const b1W=1520,b1H=680,y0=MINY+120;
    const b1Rooms=[
     {id:0,theme:'vault',left:110,top:y0,right:510,bottom:y0+420,w:400,h:420,x:310,y:y0+210,title:'B1 驿站走私酒窖'},
     {id:1,theme:'canal',left:542,top:y0+70,right:1018,bottom:y0+350,w:476,h:280,x:780,y:y0+210,title:'B1 暮河底暗渠'},
     {id:2,theme:'armory',left:1050,top:y0,right:1410,bottom:y0+420,w:360,h:420,x:1230,y:y0+210,title:'B1 东岸暗梯库房'}
    ];
    const b1Corrs=[
     {a:0,b:1,ring:true,width:96,pts:[{x:494,y:y0+210},{x:558,y:y0+210}]},
     {a:1,b:2,ring:true,width:96,pts:[{x:1002,y:y0+210},{x:1066,y:y0+210}]}
    ];
    const innSt={x:sandbar.x-54,y:sandbar.y-10};
    const eastSt={x:Math.round(mw*.78),y:Math.round(MINY+mh*.68)};
    // 2F SE Watchtower + One-way window drop
    const f2W=920,f2H=620,fy0=MINY+120;
    const f2Rooms=[{id:0,theme:'armory',left:140,top:fy0,right:780,bottom:fy0+380,w:640,h:380,x:460,y:fy0+190,title:'2F 东南残垣箭楼'}];
    const towerSt={x:anchors[2].x+48,y:anchors[2].y-20};
    const towerDropTo={x:anchors[2].x-78,y:anchors[2].y+54};
    return {
     mainStairs:[
      {id:'cr-b1-inn',x:innSt.x,y:innSt.y,toFloor:'B1',toX:240,toY:y0+210,kind:'down',trapdoor:true,label:'下至 B1 · 走私酒窖暗渠'},
      {id:'cr-b1-east',x:eastSt.x,y:eastSt.y,toFloor:'B1',toX:1290,toY:y0+210,kind:'down',trapdoor:true,label:'下至 B1 · 东岸暗渠口'},
      {id:'cr-2f-up',x:towerSt.x,y:towerSt.y,toFloor:'2F',toX:260,toY:fy0+190,kind:'up',label:'登上 2F · 残垣箭楼'}
     ],
     subs:[
      {id:'B1',label:'B1 走私酒窖与河底暗渠',shortLabel:'河底暗渠',main:false,dark:true,lootBonus:1.2,w:b1W,h:b1H,seedOffset:101,
       rooms:b1Rooms,corridors:b1Corrs,
       stairs:[
        {id:'cr-b1-up-w',x:190,y:y0+210,toFloor:'1F',toX:innSt.x+34,toY:innSt.y+20,kind:'up',label:'返回 1F · 河心老驿站'},
        {id:'cr-b1-up-e',x:1340,y:y0+210,toFloor:'1F',toX:eastSt.x-34,toY:eastSt.y,kind:'up',label:'钻出 1F · 东南河岸(绕桥)'}
       ],
       torches:[{x:520,y:y0+160,col:'gold'},{x:1034,y:y0+160,col:'cyan'}],
       sites:[
        {x:320,y:y0+120,z:z0,kind:'locked',size:4,rich:true,danger:1,tag:'cr-b1-1',title:'走私上锁酒箱'},
        {x:780,y:y0+150,z:z1,kind:'key',size:3,rich:false,danger:1,tag:'cr-b1-2',title:'暗渠钥匙匣'},
        {x:1200,y:y0+120,z:z1,kind:'military',size:4,rich:true,danger:1,tag:'cr-b1-3',title:'暗库军需箱'}
       ],
       enemies:[
        {x:760,y:y0+240,z:z1,elite:true,squad:1},
        {x:1160,y:y0+260,z:z1,elite:false,squad:2}
       ],
       interact:{explosives:[{x:660,y:y0+220,z:z1,art:'cask'}],puddles:[{x:830,y:y0+210,rx:44,ry:20,z:z1}],tallGrass:[],lowCovers:[]}
      },
      {id:'2F',label:'2F 东南残垣箭楼',shortLabel:'残垣箭楼',main:false,dark:false,lootBonus:1.2,w:f2W,h:f2H,seedOffset:102,
       rooms:f2Rooms,corridors:[],
       stairs:[
        {id:'cr-2f-down',x:210,y:fy0+190,toFloor:'1F',toX:towerSt.x-34,toY:towerSt.y+18,kind:'down',label:'下回 1F · 残垣军营'},
        {id:'cr-2f-drop',x:710,y:fy0+190,toFloor:'1F',toX:towerDropTo.x,toY:towerDropTo.y,kind:'drop',oneWay:true,label:'破窗急坠逃生 → 1F'}
       ],
       torches:[{x:460,y:fy0+48,col:'gold'}],
       sites:[
        {x:480,y:fy0+120,z:z1,kind:'military',size:4,rich:true,danger:1,tag:'cr-2f-1',title:'箭楼重装军需箱'},
        {x:580,y:fy0+260,z:z1,kind:'treasure',size:4,rich:true,danger:1,tag:'cr-2f-2',title:'哨塔战利匣'}
       ],
       enemies:[{x:480,y:fy0+210,z:z1,elite:true,squad:1}],
       interact:{explosives:[{x:380,y:fy0+160,z:z1,art:'brazier'}],lowCovers:[{x:520,y:fy0+190,z:z1,art:'wall'}],tallGrass:[],puddles:[]}
      }
     ]
    }
   }
  }
 }

 // ---- 2. RIDGE: Outer-High Terraced Open-Pit Quarry + Cliffside Caves (B1 / 1F / 2F) ----
 function ridgeSpec(mw,mh,seed,variant){
  const tunnelOpen=variant===0;
  const pit={x:Math.round(mw*.48),y:Math.round(MINY+mh*.62),rx:Math.round(mw*.21),ry:Math.round(mh*.24)};
  const caves=[
   {x:Math.round(mw*.85),y:Math.round(MINY+mh*.30),rx:Math.round(mw*.115),ry:Math.round(mh*.155),title:'嵌崖紫晶深窟'},
   {x:Math.round(mw*.84),y:Math.round(MINY+mh*.77),rx:Math.round(mw*.115),ry:Math.round(mh*.145),title:'南崖熔铸矿洞'}
  ];
  const bridges=[
   {id:'shortcut',kind:'gate',open:tunnelOpen,a:{x:Math.round(mw*.52),y:Math.round(MINY+mh*.27)},b:{x:Math.round(mw*.50),y:Math.round(MINY+mh*.43)},r:42,label:tunnelOpen?'穿崖捷径(开)':'穿崖隧道塌方'},
   {id:'eastCave1',kind:'gate',open:true,a:{x:Math.round(mw*.68),y:Math.round(MINY+mh*.34)},b:{x:Math.round(mw*.78),y:Math.round(MINY+mh*.31)},r:52,label:'紫晶洞口'},
   {id:'eastCave2',kind:'gate',open:true,a:{x:Math.round(mw*.66),y:Math.round(MINY+mh*.76)},b:{x:Math.round(mw*.76),y:Math.round(MINY+mh*.77)},r:52,label:'熔铸洞口'}
  ];
  const anchors=[
   {x:Math.round(mw*.20),y:Math.round(MINY+mh*.22),role:'smelter',title:'高崖冶炼厂群'},
   {x:Math.round(mw*.52),y:Math.round(MINY+mh*.19),role:'plateau',title:'北脊矿轨高台'},
   {x:pit.x,y:pit.y,role:'pit',title:'露天沉坑熔炉中枢'},
   {x:caves[0].x,y:caves[0].y,role:'crystalCave',title:'东崖紫晶深窟'},
   {x:Math.round(mw*.19),y:Math.round(MINY+mh*.78),role:'slag',title:'西南焦渣堆场'},
   {x:caves[1].x,y:caves[1].y,role:'forgeCave',title:'南崖熔铸矿洞'}
  ];
  const entries=[
   {x:Math.round(mw*.08),y:Math.round(MINY+mh*.22)},
   {x:Math.round(mw*.09),y:Math.round(MINY+mh*.74)},
   {x:Math.round(mw*.64),y:Math.round(MINY+mh*.13)}
  ];
  const exits=[
   {x:Math.round(mw*.26),y:Math.round(MINY+mh*.91),kind:'fixed'},
   {x:Math.round(mw*.91),y:Math.round(MINY+mh*.33),kind:'fixed'}
  ];
  const roads=[
   [entries[0],anchors[0],anchors[1],{x:Math.round(mw*.66),y:Math.round(MINY+mh*.34)},anchors[3],exits[1]],
   [anchors[0],{x:Math.round(mw*.26),y:Math.round(MINY+mh*.50)},anchors[2],{x:Math.round(mw*.66),y:Math.round(MINY+mh*.76)},anchors[5]],
   [entries[1],anchors[4],exits[0],{x:Math.round(mw*.48),y:Math.round(MINY+mh*.86)},anchors[2]]
  ];
  return {id:'ridge',tex:'groundRidge',pit,caves,bridges,anchors,entries,exits,roads,
   eastWallX:Math.round(mw*.73),
   tip:tunnelOpen?'穿崖捷径隧道畅通 · 露天沉坑与紫晶洞均可下潜 B1 深层矿道':'穿崖隧道塌方 · 沿盘山矿轨绕行 · 沉坑底可下潜 B1 矿道',
   landmarks:[
    {kind:'furnace',x:anchors[0].x-36,y:anchors[0].y-42,w:122,h:122,title:'高崖冶炼炉'},
    {kind:'crag',x:Math.round(mw*.34),y:Math.round(MINY+mh*.38),w:110,h:84,title:'红岩断崖'},
    {kind:'crag',x:Math.round(mw*.62),y:Math.round(MINY+mh*.52),w:106,h:82,title:'矿坑岩壁'},
    {kind:'furnace',x:anchors[5].x-24,y:anchors[5].y-44,w:112,h:112,title:'洞内铸炉'}
   ],
   subFloors:(m,z0,z1)=>{
    const b1W=1680,b1H=940,y0=MINY+100;
    const b1Rooms=[
     {id:0,theme:'crystal',left:110,top:y0,right:660,bottom:y0+400,w:550,h:400,x:385,y:y0+200,title:'B1 沉坑矿井底厅'},
     {id:1,theme:'crystal',left:700,top:y0+40,right:1550,bottom:y0+460,w:850,h:420,x:1125,y:y0+250,title:'B1 深层紫晶矿脉'},
     {id:2,theme:'vault',left:420,top:y0+496,right:1260,bottom:y0+780,w:840,h:284,x:840,y:y0+638,title:'B1 暗矿爆破巷道'}
    ];
    const b1Corrs=[
     {a:0,b:1,ring:true,width:96,pts:[{x:644,y:y0+220},{x:716,y:y0+220}]},
     {a:0,b:2,ring:true,width:96,pts:[{x:520,y:y0+384},{x:520,y:y0+512}]},
     {a:1,b:2,ring:true,width:96,pts:[{x:1120,y:y0+444},{x:1120,y:y0+512}]}
    ];
    const pitSt={x:pit.x-96,y:pit.y-20},caveSt={x:caves[0].x-64,y:caves[0].y+36};
    const f2W=980,f2H=640,fy0=MINY+110;
    const f2Rooms=[{id:0,theme:'armory',left:140,top:fy0,right:840,bottom:fy0+400,w:700,h:400,x:490,y:fy0+200,title:'2F 高崖冶炼炉台'}];
    const f2St={x:anchors[0].x+58,y:anchors[0].y-16},f2Drop={x:anchors[0].x+120,y:anchors[0].y+84};
    return {
     mainStairs:[
      {id:'rg-b1-pit',x:pitSt.x,y:pitSt.y,toFloor:'B1',toX:240,toY:y0+200,kind:'down',label:'下潜 B1 · 深层紫晶矿道'},
      {id:'rg-b1-cave',x:caveSt.x,y:caveSt.y,toFloor:'B1',toX:1410,toY:y0+250,kind:'down',label:'下潜 B1 · 紫晶竖井'},
      {id:'rg-2f-up',x:f2St.x,y:f2St.y,toFloor:'2F',toX:250,toY:fy0+200,kind:'up',label:'登上 2F · 高崖冶炼炉台'}
     ],
     subs:[
      {id:'B1',label:'B1 深层紫晶矿道',shortLabel:'深层矿道',main:false,dark:true,lootBonus:1.25,w:b1W,h:b1H,seedOffset:201,
       rooms:b1Rooms,corridors:b1Corrs,
       stairs:[
        {id:'rg-b1-up1',x:190,y:y0+200,toFloor:'1F',toX:pitSt.x+36,toY:pitSt.y,kind:'up',label:'返回 1F · 露天沉坑'},
        {id:'rg-b1-up2',x:1460,y:y0+250,toFloor:'1F',toX:caveSt.x+36,toY:caveSt.y,kind:'up',label:'返回 1F · 紫晶深窟'}
       ],
       exits:[{x:840,y:y0+690,z:z1,kind:'fixed'}],
       torches:[{x:680,y:y0+180,col:'cyan'},{x:520,y:y0+460,col:'gold'},{x:1120,y:y0+460,col:'cyan'}],
       sites:[
        {x:1120,y:y0+150,z:z1,kind:'production',size:5,rich:true,danger:2,tag:'rg-b1-1',title:'深层晶核料箱'},
        {x:1120,y:y0+340,z:z1,kind:'treasure',size:5,rich:true,danger:2,tag:'rg-b1-2',title:'紫晶脉宝匣'},
        {x:640,y:y0+620,z:z0,kind:'locked',size:4,rich:true,danger:2,tag:'rg-b1-3',title:'矿工封锁箱'}
       ],
       enemies:[
        {x:960,y:y0+250,z:z1,elite:true,squad:1},
        {x:780,y:y0+600,z:z0,elite:false,squad:2}
       ],
       interact:{explosives:[{x:860,y:y0+250,z:z1,art:'cask'},{x:1020,y:y0+250,z:z1,art:'cask'},{x:720,y:y0+640,z:z0,art:'cask'}],lowCovers:[],tallGrass:[],puddles:[]}
      },
      {id:'2F',label:'2F 高崖冶炼炉台',shortLabel:'冶炼炉台',main:false,dark:false,lootBonus:1.2,w:f2W,h:f2H,seedOffset:202,
       rooms:f2Rooms,corridors:[],
       stairs:[
        {id:'rg-2f-down',x:200,y:fy0+200,toFloor:'1F',toX:f2St.x-36,toY:f2St.y+20,kind:'down',label:'下回 1F · 高崖冶炼厂'},
        {id:'rg-2f-drop',x:770,y:fy0+200,toFloor:'1F',toX:f2Drop.x,toY:f2Drop.y,kind:'drop',oneWay:true,label:'断栏急坠逃生 → 1F'}
       ],
       torches:[{x:490,y:fy0+56,col:'gold'}],
       sites:[
        {x:500,y:fy0+130,z:z0,kind:'production',size:5,rich:true,danger:1,tag:'rg-2f-1',title:'炉台淬火料箱'},
        {x:620,y:fy0+280,z:z0,kind:'military',size:4,rich:false,danger:1,tag:'rg-2f-2',title:'工坊铁箱'}
       ],
       enemies:[{x:520,y:fy0+220,z:z0,elite:true,squad:1}],
       interact:{explosives:[{x:420,y:fy0+200,z:z0,art:'brazier'}],lowCovers:[{x:560,y:fy0+200,z:z0,art:'minecart'}],tallGrass:[],puddles:[]}
      }
     ]
    }
   }
  }
 }

 // ---- 3. BASIN: 8 Irregular Marsh Islands + Circular Starlight Colonnade + Tide (B1 / 1F) ----
 function basinSpec(mw,mh,seed,variant){
  const lowTide=variant===0;
  const islands=[
   {id:0,x:Math.round(mw*.17),y:Math.round(MINY+mh*.22),rx:Math.round(mw*.105),ry:Math.round(mh*.135),title:'西北芦苇哨岛'},
   {id:1,x:Math.round(mw*.19),y:Math.round(MINY+mh*.74),rx:Math.round(mw*.135),ry:Math.round(mh*.185),title:'西南古墓梯田岛'},
   {id:2,x:Math.round(mw*.50),y:Math.round(MINY+mh*.34),rx:Math.round(mw*.165),ry:Math.round(mh*.195),title:'沉星环廊神殿岛',circular:true},
   {id:3,x:Math.round(mw*.83),y:Math.round(MINY+mh*.26),rx:Math.round(mw*.115),ry:Math.round(mh*.145),title:'东北迷雾孤岛'},
   {id:4,x:Math.round(mw*.78),y:Math.round(MINY+mh*.76),rx:Math.round(mw*.145),ry:Math.round(mh*.175),title:'萤火沼泽高脚屋'},
   {id:5,x:Math.round(mw*.50),y:Math.round(MINY+mh*.82),rx:Math.round(mw*.11),ry:Math.round(mh*.125),title:'隐藏沉星孤岛',tideSecret:true}
  ];
  const bridges=[
   {id:'nw-mid',kind:'wood',open:true,a:{x:islands[0].x+240,y:islands[0].y+60},b:{x:islands[2].x-420,y:islands[2].y-40},r:44,label:'西北木栈道'},
   {id:'sw-mid',kind:'wood',open:true,a:{x:islands[1].x+300,y:islands[1].y-160},b:{x:islands[2].x-380,y:islands[2].y+160},r:44,label:'古墓木栈桥'},
   {id:'mid-ne',kind:'wood',open:!lowTide,a:{x:islands[2].x+460,y:islands[2].y-60},b:{x:islands[3].x-280,y:islands[3].y+20},r:44,label:lowTide?'东北栈道断裂':'东北木栈道'},
   {id:'mid-se',kind:'ford',open:true,a:{x:islands[2].x+360,y:islands[2].y+210},b:{x:islands[4].x-340,y:islands[4].y-160},r:52,label:'萤火浅滩'},
   {id:'ne-se',kind:'wood',open:true,a:{x:islands[3].x-40,y:islands[3].y+180},b:{x:islands[4].x+120,y:islands[4].y-220},r:44,label:'东侧沼泽栈道'},
   {id:'sw-sec',kind:'ford',open:lowTide,a:{x:islands[1].x+360,y:islands[1].y+80},b:{x:islands[5].x-260,y:islands[5].y},r:50,label:lowTide?'退潮沉星浅滩(通)':'涨潮淹没'},
   {id:'se-sec',kind:'wood',open:true,a:{x:islands[5].x+260,y:islands[5].y},b:{x:islands[4].x-360,y:islands[4].y+60},r:44,label:'南岸栈桥'}
  ];
  const anchors=islands.map(is=>({x:is.x,y:is.y,role:is.circular?'temple':is.tideSecret?'secretIsle':'island',title:is.title}));
  const entries=[
   {x:islands[0].x-140,y:islands[0].y-20},
   {x:islands[1].x-210,y:islands[1].y+90},
   {x:islands[3].x+180,y:islands[3].y-30}
  ];
  const exits=[
   {x:islands[4].x+190,y:islands[4].y+80,kind:'fixed'},
   {x:islands[0].x+120,y:islands[0].y-100,kind:'fixed'}
  ];
  const roads=[
   [entries[0],anchors[0],bridges[0].a,bridges[0].b,anchors[2],bridges[3].a,bridges[3].b,anchors[4],exits[0]],
   [entries[1],anchors[1],bridges[1].a,bridges[1].b,anchors[2]],
   [entries[2],anchors[3],bridges[4].a,bridges[4].b,anchors[4],bridges[6].b,bridges[6].a,anchors[5]]
  ];
  return {id:'basin',tex:'groundBasin',islands,bridges,anchors,entries,exits,roads,lowTide,
   tip:lowTide?'退潮局 · 南侧沉星浅滩显露，可直达隐藏沉星孤岛与 B1 古墓玄室':'涨潮局 · 东北木栈道畅通 · 湿地芦苇高草密集适合潜行偷宝',
   landmarks:[
    {kind:'arch',x:islands[2].x-130,y:islands[2].y-60,w:102,h:90,title:'沉星柱廊'},
    {kind:'arch',x:islands[2].x+130,y:islands[2].y-60,w:102,h:90,title:'沉星残柱'},
    {kind:'cabin',x:islands[4].x-40,y:islands[4].y-44,w:116,h:96,title:'沼泽高脚药棚'},
    {kind:'willow',x:islands[1].x+90,y:islands[1].y-70,w:114,h:112,title:'枯柳古墓'}
   ],
   subFloors:(m,z0,z1)=>{
    const b1W=1640,b1H=860,y0=MINY+110;
    const b1Rooms=[
     {id:0,theme:'crypt',left:110,top:y0,right:660,bottom:y0+540,w:550,h:540,x:385,y:y0+270,title:'B1 古墓石棺玄室'},
     {id:1,theme:'canal',left:692,top:y0+120,right:1010,bottom:y0+420,w:318,h:300,x:851,y:y0+270,title:'B1 水下星纹暗道'},
     {id:2,theme:'vault',left:1042,top:y0,right:1530,bottom:y0+540,w:488,h:540,x:1286,y:y0+270,title:'B1 沉星水下秘库'}
    ];
    const b1Corrs=[
     {a:0,b:1,ring:true,width:96,pts:[{x:644,y:y0+270},{x:708,y:y0+270}]},
     {a:1,b:2,ring:true,width:96,pts:[{x:994,y:y0+270},{x:1058,y:y0+270}]}
    ];
    const swSt={x:islands[1].x-60,y:islands[1].y-40},starSt={x:islands[2].x,y:islands[2].y-96};
    return {
     mainStairs:[
      {id:'bs-b1-sw',x:swSt.x,y:swSt.y,toFloor:'B1',toX:240,toY:y0+270,kind:'down',label:'下至 B1 · 古墓玄室'},
      {id:'bs-b1-star',x:starSt.x,y:starSt.y,toFloor:'B1',toX:1400,toY:y0+270,kind:'down',label:'下至 B1 · 沉星水下地窖'}
     ],
     subs:[
      {id:'B1',label:'B1 古墓玄室与沉星地窖',shortLabel:'沉星玄室',main:false,dark:true,lootBonus:1.25,w:b1W,h:b1H,seedOffset:301,
       rooms:b1Rooms,corridors:b1Corrs,
       stairs:[
        {id:'bs-b1-up1',x:190,y:y0+270,toFloor:'1F',toX:swSt.x+36,toY:swSt.y+20,kind:'up',label:'返回 1F · 古墓梯田岛'},
        {id:'bs-b1-up2',x:1450,y:y0+270,toFloor:'1F',toX:starSt.x,toY:starSt.y+38,kind:'up',label:'返回 1F · 沉星神殿岛'}
       ],
       torches:[{x:676,y:y0+220,col:'cyan'},{x:1026,y:y0+220,col:'cyan'}],
       sites:[
        {x:390,y:y0+150,z:z0,kind:'corpse',size:5,rich:true,danger:2,tag:'bs-b1-1',title:'守墓精锐遗骸'},
        {x:1260,y:y0+140,z:z1,kind:'magic',size:5,rich:true,danger:2,tag:'bs-b1-2',title:'水下星纹秘法柜'},
        {x:1260,y:y0+400,z:z1,kind:'treasure',size:5,rich:true,danger:2,tag:'bs-b1-3',title:'沉星封藏宝匣'}
       ],
       events:[{x:850,y:y0+270,z:z1,kind:'cursed',tag:'bs-b1-cursed'}],
       enemies:[
        {x:420,y:y0+320,z:z0,elite:true,squad:1},
        {x:1220,y:y0+270,z:z1,elite:true,squad:2}
       ],
       interact:{lowCovers:[{x:340,y:y0+270,z:z0,art:'sarcophagus'},{x:1180,y:y0+220,z:z1,art:'bookshelf'}],puddles:[{x:850,y:y0+320,rx:46,ry:20,z:z1}],tallGrass:[{x:500,y:y0+420,rx:38,ry:20,z:z0}],explosives:[]}
      }
     ]
    }
   }
  }
 }

 // ---- 4. CITADELS: West->East 4-Band Progressive Fallen Gothic Capital (B1 / 1F / 2F / 3F) ----
 function citadelsSpec(mw,mh,seed,variant){
  const mainOpen=variant===0;
  const moatX=Math.round(mw*.195),wallX=Math.round(mw*.575);
  const bridges=[
   {id:'moatN',kind:'stone',open:true,a:{x:moatX-90,y:Math.round(MINY+mh*.24)},b:{x:moatX+100,y:Math.round(MINY+mh*.24)},r:46,label:'北护城石桥'},
   {id:'moatC',kind:'stone',open:true,a:{x:moatX-90,y:Math.round(MINY+mh*.52)},b:{x:moatX+100,y:Math.round(MINY+mh*.52)},r:52,label:'主城门石桥'},
   {id:'moatS',kind:'wood',open:true,a:{x:moatX-90,y:Math.round(MINY+mh*.80)},b:{x:moatX+100,y:Math.round(MINY+mh*.80)},r:46,label:'南郊残桥'},
   {id:'gateN',kind:'gate',open:!mainOpen,a:{x:wallX-72,y:Math.round(MINY+mh*.22)},b:{x:wallX+72,y:Math.round(MINY+mh*.22)},r:48,label:mainOpen?'北暗渠塌方':'北暗渠潜入(开)'},
   {id:'gateC',kind:'gate',open:mainOpen,a:{x:wallX-72,y:Math.round(MINY+mh*.52)},b:{x:wallX+72,y:Math.round(MINY+mh*.52)},r:54,label:mainOpen?'内城正门(开)':'正门铁闸封锁'},
   {id:'gateS',kind:'gate',open:true,a:{x:wallX-72,y:Math.round(MINY+mh*.80)},b:{x:wallX+72,y:Math.round(MINY+mh*.80)},r:48,label:'南残墙豁口'}
  ];
  // 9 organic landmarks progressing West -> East across 4 architectural bands!
  const anchors=[
   {x:Math.round(mw*.095),y:Math.round(MINY+mh*.24),role:'outskirt',title:'西郊霜林外围'},
   {x:Math.round(mw*.095),y:Math.round(MINY+mh*.78),role:'outskirt',title:'南郊荒野营地'},
   {x:Math.round(mw*.33),y:Math.round(MINY+mh*.22),role:'ward',title:'下城北区街巷'},
   {x:Math.round(mw*.38),y:Math.round(MINY+mh*.52),role:'market',title:'沦陷集市广场'},
   {x:Math.round(mw*.33),y:Math.round(MINY+mh*.81),role:'crypt',title:'下城教区墓园'},
   {x:Math.round(mw*.49),y:Math.round(MINY+mh*.34),role:'ward',title:'内城前哨兵营'},
   {x:Math.round(mw*.73),y:Math.round(MINY+mh*.24),role:'cloister',title:'王宫北翼回廊'},
   {x:Math.round(mw*.82),y:Math.round(MINY+mh*.52),role:'palace',title:'丧钟王宫十字主殿'}, // Always mapped to zone 7!
   {x:Math.round(mw*.73),y:Math.round(MINY+mh*.81),role:'bell',title:'丧钟南庭广场'}
  ];
  const entries=[
   {x:Math.round(mw*.045),y:Math.round(MINY+mh*.52)},
   {x:Math.round(mw*.05),y:Math.round(MINY+mh*.14)},
   {x:Math.round(mw*.05),y:Math.round(MINY+mh*.88)}
  ];
  const exits=[
   {x:Math.round(mw*.93),y:Math.round(MINY+mh*.22),kind:'fixed'},
   {x:Math.round(mw*.48),y:Math.round(MINY+mh*.90),kind:'fixed'}
  ];
  const roads=[
   [entries[0],bridges[1].a,bridges[1].b,anchors[3],bridges[4].a,bridges[4].b,anchors[7],exits[0]],
   [entries[1],anchors[0],bridges[0].a,bridges[0].b,anchors[2],anchors[5],bridges[3].a,bridges[3].b,anchors[6],anchors[7]],
   [entries[2],anchors[1],bridges[2].a,bridges[2].b,anchors[4],exits[1],bridges[5].a,bridges[5].b,anchors[8],anchors[7]]
  ];
  return {id:'citadels',tex:'groundCitadels',moatX,wallX,bridges,anchors,entries,exits,roads,
   palace:{x:anchors[7].x,y:anchors[7].y,w:560,h:420},
   tip:mainOpen?'内城正门敞开 · 下城集市古井可钻 B1 暗渠直潜王宫 · 王宫可登 2F/3F 钟室':'内城铁闸封锁 · 走北暗渠/南豁口或钻 B1 下水道潜入王宫 · 王宫可登 2F/3F',
   landmarks:[
    {kind:'inn',x:anchors[2].x-40,y:anchors[2].y-48,w:152,h:128,title:'下城破败酒馆'},
    {kind:'cabin',x:anchors[4].x+48,y:anchors[4].y-44,w:116,h:96,title:'守墓礼拜堂'},
    {kind:'arch',x:anchors[3].x-64,y:anchors[3].y-56,w:106,h:94,title:'集市石拱'},
    {kind:'pillar',x:anchors[7].x-140,y:anchors[7].y-90,w:46,h:84,title:'王殿立柱'},
    {kind:'pillar',x:anchors[7].x+140,y:anchors[7].y-90,w:46,h:84,title:'王殿立柱'}
   ],
   subFloors:(m,z0,z7)=>{
    // B1 Underground Sewer & Royal Cellar (bypasses the Inner Curtain Wall!)
    const b1W=1760,b1H=760,y0=MINY+110;
    const b1Rooms=[
     {id:0,theme:'canal',left:100,top:y0+60,right:600,bottom:y0+460,w:500,h:400,x:350,y:y0+260,title:'B1 下城古井暗渠'},
     {id:1,theme:'canal',left:632,top:y0+110,right:1128,bottom:y0+410,w:496,h:300,x:880,y:y0+260,title:'B1 内城墙底密道'},
     {id:2,theme:'vault',left:1160,top:y0+40,right:1650,bottom:y0+480,w:490,h:440,x:1405,y:y0+260,title:'B1 皇室密库地窖'}
    ];
    const b1Corrs=[
     {a:0,b:1,ring:true,width:96,pts:[{x:584,y:y0+260},{x:648,y:y0+260}]},
     {a:1,b:2,ring:true,width:96,pts:[{x:1112,y:y0+260},{x:1176,y:y0+260}]}
    ];
    // 2F Royal Upper Gallery (connects 1F Palace <-> 3F Bell Tower Summit + 2 one-way window drops!)
    const f2W=1440,f2H=880,fy0=MINY+100;
    const f2Rooms=[
     {id:0,theme:'vault',left:120,top:fy0,right:620,bottom:fy0+620,w:500,h:620,x:370,y:fy0+310,title:'2F 王室西回廊'},
     {id:1,theme:'boss',left:652,top:fy0+60,right:1320,bottom:fy0+560,w:668,h:500,x:986,y:fy0+310,title:'2F 王室东观礼厅'}
    ];
    const f2Corrs=[{a:0,b:1,ring:true,width:104,pts:[{x:604,y:fy0+310},{x:668,y:fy0+310}]}];
    // 3F Bell Tower Summit (Climactic Belfry + Grand Vault + one-way balcony drop!)
    const f3W=960,f3H=680,f3y0=MINY+110;
    const f3Rooms=[{id:0,theme:'bell',left:140,top:f3y0,right:820,bottom:f3y0+440,w:680,h:440,x:480,y:f3y0+220,title:'3F 丧钟塔顶钟室'}];

    const wellSt={x:anchors[3].x-64,y:anchors[3].y+42};
    const palB1St={x:anchors[6].x+52,y:anchors[6].y+42};
    const pal2FSt={x:anchors[7].x-130,y:anchors[7].y-78};
    const drop1={x:anchors[7].x-240,y:anchors[7].y+120},drop2={x:anchors[8].x+90,y:anchors[8].y-40};
    return {
     mainStairs:[
      {id:'ct-b1-well',x:wellSt.x,y:wellSt.y,toFloor:'B1',toX:230,toY:y0+260,kind:'down',trapdoor:true,label:'钻入 B1 · 下城暗渠(绕内城墙)'},
      {id:'ct-b1-pal',x:palB1St.x,y:palB1St.y,toFloor:'B1',toX:1520,toY:y0+260,kind:'down',trapdoor:true,label:'下至 B1 · 皇室地窖'},
      {id:'ct-2f-up',x:pal2FSt.x,y:pal2FSt.y,toFloor:'2F',toX:240,toY:fy0+310,kind:'up',label:'登上 2F · 王室回廊'}
     ],
     subs:[
      {id:'B1',label:'B1 王城下水暗渠与皇室地窖',shortLabel:'王城暗渠',main:false,dark:true,lootBonus:1.25,w:b1W,h:b1H,seedOffset:401,
       rooms:b1Rooms,corridors:b1Corrs,
       stairs:[
        {id:'ct-b1-up-w',x:180,y:y0+260,toFloor:'1F',toX:wellSt.x+36,toY:wellSt.y,kind:'up',label:'返回 1F · 下城集市'},
        {id:'ct-b1-up-e',x:1570,y:y0+260,toFloor:'1F',toX:palB1St.x-36,toY:palB1St.y,kind:'up',label:'潜出 1F · 王宫北翼(绕过关隘)'}
       ],
       torches:[{x:616,y:y0+210,col:'gold'},{x:1144,y:y0+210,col:'cyan'}],
       sites:[
        {x:880,y:y0+200,z:z0,kind:'key',size:3,rich:false,danger:2,tag:'ct-b1-1',title:'暗渠铁钥匣'},
        {x:1380,y:y0+150,z:z7,kind:'treasure',size:5,rich:true,danger:2,tag:'ct-b1-2',title:'皇室地窖宝匣'},
        {x:1380,y:y0+370,z:z7,kind:'locked',size:5,rich:true,danger:2,tag:'ct-b1-3',title:'王室封印金箱'}
       ],
       enemies:[{x:880,y:y0+310,z:z0,elite:true,squad:1},{x:1320,y:y0+260,z:z7,elite:true,squad:2}],
       interact:{puddles:[{x:880,y:y0+260,rx:48,ry:22,z:z0}],explosives:[{x:740,y:y0+260,z:z0,art:'cask'}],tallGrass:[],lowCovers:[]}
      },
      {id:'2F',label:'2F 王室回廊',shortLabel:'王室回廊',main:false,dark:false,lootBonus:1.25,w:f2W,h:f2H,seedOffset:402,
       rooms:f2Rooms,corridors:f2Corrs,
       stairs:[
        {id:'ct-2f-down',x:190,y:fy0+310,toFloor:'1F',toX:pal2FSt.x+38,toY:pal2FSt.y+24,kind:'down',label:'下回 1F · 丧钟王宫'},
        {id:'ct-2f-to-3f',x:1220,y:fy0+310,toFloor:'3F',toX:240,toY:f3y0+220,kind:'up',label:'沿螺旋阶梯登顶 3F · 丧钟钟室'},
        {id:'ct-2f-drop1',x:370,y:fy0+560,toFloor:'1F',toX:drop1.x,toY:drop1.y,kind:'drop',oneWay:true,label:'破窗急坠逃生 → 1F 庭院'},
        {id:'ct-2f-drop2',x:986,y:fy0+510,toFloor:'1F',toX:drop2.x,toY:drop2.y,kind:'drop',oneWay:true,label:'破栏急坠逃生 → 1F 钟庭'}
       ],
       torches:[{x:636,y:fy0+260,col:'crimson'},{x:1180,y:fy0+260,col:'gold'}],
       sites:[
        {x:370,y:fy0+130,z:z7,kind:'magic',size:5,rich:true,danger:2,tag:'ct-2f-1',title:'王室秘法柜'},
        {x:960,y:fy0+150,z:z7,kind:'treasure',size:5,rich:true,danger:2,tag:'ct-2f-2',title:'观礼厅鎏金宝匣'}
       ],
       enemies:[{x:940,y:fy0+310,z:z7,elite:true,squad:1},{x:460,y:fy0+320,z:z7,elite:false,squad:2}],
       interact:{lowCovers:[{x:460,y:fy0+220,z:z7,art:'bookshelf'},{x:840,y:fy0+310,z:z7,art:'wall'}],explosives:[{x:780,y:fy0+200,z:z7,art:'brazier'}],tallGrass:[],puddles:[]}
      },
      {id:'3F',label:'3F 丧钟塔顶钟室',shortLabel:'丧钟塔顶',main:false,dark:false,lootBonus:1.35,w:f3W,h:f3H,seedOffset:403,
       rooms:f3Rooms,corridors:[],
       stairs:[
        {id:'ct-3f-down',x:195,y:f3y0+220,toFloor:'2F',toX:1160,toY:fy0+310,kind:'down',label:'下回 2F · 王室回廊'},
        {id:'ct-3f-drop',x:755,y:f3y0+220,toFloor:'1F',toX:drop2.x+40,toY:drop2.y+20,kind:'drop',oneWay:true,label:'钟楼露台急坠逃生 → 1F'}
       ],
       torches:[{x:480,y:f3y0+56,col:'crimson'},{x:480,y:f3y0+384,col:'crimson'}],
       sites:[
        {x:540,y:f3y0+110,z:z7,kind:'treasure',size:5,rich:true,danger:2,tag:'ct-3f-1',title:'丧钟塔顶终极宝匣'},
        {x:540,y:f3y0+330,z:z7,kind:'locked',size:5,rich:true,danger:2,tag:'ct-3f-2',title:'王冠密锁金柜'}
       ],
       enemies:[{x:490,y:f3y0+220,z:z7,elite:true,squad:1}],
       interact:{explosives:[{x:380,y:f3y0+150,z:z7,art:'brazier'},{x:380,y:f3y0+290,z:z7,art:'brazier'}],lowCovers:[],tallGrass:[],puddles:[]}
      }
     ]
    }
   }
  }
 }

 function specFor(mapId,mw,mh,seed){
  const variant=Math.abs(Math.imul(seed^0x45d9f3b,2246822519))%2;
  if(mapId==='crossing')return {...crossingSpec(mw,mh,seed,variant),variant};
  if(mapId==='ridge')return {...ridgeSpec(mw,mh,seed,variant),variant};
  if(mapId==='basin')return {...basinSpec(mw,mh,seed,variant),variant};
  if(mapId==='citadels')return {...citadelsSpec(mw,mh,seed,variant),variant};
  return null
 }

 function build(input,entryIndex){
  const {seed,size,prefer,form,world,attempt,zones,bosses,deposits,order,surveyZone,muralZone,mapId,bounds,stages}=input;
  const mw=bounds?.w||3120,mh=bounds?.h||1480,mMaxY=MINY+mh;
  const sp=specFor(mapId,mw,mh,seed);
  if(!sp)return null;
  const rng=exRiverStream(seed,720+attempt*11);
  const unit=()=>((rng(32767)+32767)/65535);

  // Map input.zones onto our hand-crafted asymmetric landmark anchors (zone 7 always owns Royal Palace in citadels!)
  const pool=sp.anchors.slice();
  const usedIdx=new Set();
  const areas=zones.map((z,i)=>{
   let pickIdx=-1;
   if(mapId==='citadels'&&z===7)pickIdx=7;
   else if(mapId==='ridge'&&z===2)pickIdx=2;
   else if(mapId==='ridge'&&z===8)pickIdx=3;
   else if(mapId==='basin'&&z===4)pickIdx=2;
   else if(mapId==='basin'&&z===3)pickIdx=1;
   else if(mapId==='basin'&&z===6)pickIdx=4;
   if(pickIdx<0||usedIdx.has(pickIdx)){
    for(let k=0;k<pool.length;k++)if(!usedIdx.has(k)){pickIdx=k;break}
   }
   if(pickIdx<0)pickIdx=i%pool.length;
   usedIdx.add(pickIdx);
   const an=pool[pickIdx];
   return {x:an.x,y:an.y,z,theta:an.x<mw/2?Math.PI:0,rich:deposits.includes(z),danger:input.dangers[i],role:an.role,landmarkTitle:an.title}
  });

  const m={version:3,form,size,prefer,seed,sample:false,entryIndex,areas,zones,bosses,deposits,order,input,
   mapId,...(bounds?{bounds}:{}),...(stages?{stages}:{}),
   sites:[],buildings:[],entries:[],exits:[],special:[],scouts:[],discoveries:[],intel:[],scanned:[],paid:[],clock:0,stage:0,moon:false,
   plots:{structures:[],sites:[],walls:[],doors:[]},
   land:{cx:Math.round(mw/2),cy:Math.round(MINY+mh/2),flip:1,spread:400,banks:[],walls:[],
    roadRadius:input.landforms.roadRadius,roadSpeed:input.landforms.roadSpeed},
   passes:[],bonus:null,blueprint:{id:mapId,variant:sp.variant,tex:sp.tex,tip:sp.tip,bridges:sp.bridges,landmarks:sp.landmarks},
   floors:[]};

  const pt=(x,y)=>({x:Math.round(x),y:Math.round(y),z:exWorldZone(m,{x,y})});
  for(const e of sp.entries)m.entries.push(pt(e.x,e.y));
  for(const e of sp.exits.slice(0,Math.max(1,input.exits)))m.exits.push({...pt(e.x,e.y),kind:'fixed'});
  // Ensure required exits count matches spec.exits
  if(m.exits.length<input.exits){
   const alt=pt(Math.round(mw*.88),Math.round(MINY+mh*.18));
   m.exits.push({...alt,kind:'fixed'})
  }

  // Register open horizontal-ish bridges as m.passes so exWorldPasses verifies crossing traversability!
  for(const b of sp.bridges){
   if(!b.open)continue;
   const x0=Math.min(b.a.x,b.b.x),x1=Math.max(b.a.x,b.b.x),my=Math.round((b.a.y+b.b.y)/2);
   if(x1-x0>=60&&Math.abs(b.a.y-b.b.y)<=Math.max(46,b.r*1.2)){
    m.passes.push({kind:b.kind,x:Math.round((x0+x1)/2),y:my,left:x0,right:x1,radius:Math.min(44,b.r-2)});
    if(m.passes.length>=2)break
   }
  }

  // Precompute surface to guarantee every placed point is strictly on dry land & in its Voronoi zone!
  const surf=surface({exMap:m});
  const isDry=(x,y)=>x>=44&&x<=mw-44&&y>=MINY+34&&y<=mMaxY-34&&exLandLane(surf.floorMap,surf.cols,x,y,m);
  const placed=[...m.entries,...m.exits,...areas.filter(a=>expedition.zones[a.z]?.[4]).map(a=>({x:a.x,y:a.y,boss:true}))];

  const spotNear=(base,radMax=190,preferZ=null)=>{
   const tries=[[0,0],[74,24],[-74,24],[0,64],[0,-64],[116,42],[-116,42],[116,-46],[-116,-46],
    [156,0],[-156,0],[0,104],[0,-104],[170,68],[-170,68],[170,-68],[-170,-68],[60,120],[-60,120]];
   for(const [dx,dy] of tries){
    if(Math.hypot(dx,dy)>radMax+20)continue;
    const x=Math.round(base.x+dx),y=Math.round(base.y+dy);
    if(!isDry(x,y))continue;
    if(preferZ!=null&&exWorldZone(m,{x,y})!==preferZ)continue;
    if(placed.some(o=>Math.hypot(o.x-x,(o.y-y)/.63)<(o.boss?122:52)))continue;
    const p0=pt(x,y);placed.push(p0);return p0
   }
   // Expanding radial dry-land search
   for(let r=42;r<=320;r+=24)for(let k=0;k<12;k++){
    const a=k*Math.PI/6,x=Math.round(base.x+Math.cos(a)*r),y=Math.round(base.y+Math.sin(a)*r*.65);
    if(!isDry(x,y))continue;
    if(preferZ!=null&&exWorldZone(m,{x,y})!==preferZ)continue;
    if(placed.some(o=>Math.hypot(o.x-x,(o.y-y)/.63)<44))continue;
    const p0=pt(x,y);placed.push(p0);return p0
   }
   const fb=pt(base.x,base.y);placed.push(fb);return fb
  };

  // Snap entries & exits safely onto dry ground if needed
  for(const e of m.entries)if(!isDry(e.x,e.y))Object.assign(e,spotNear(e,260));
  for(const e of m.exits)if(!isDry(e.x,e.y))Object.assign(e,spotNear(e,260));

  // Place district primary containers, layered secondary caches, and theater-biased sites
  const distMap=input.plots.districts,th=exTheater(mapId),boost=th?.bonusBoost||{};
  for(const [i,a] of areas.entries()){
   const [,kind]=distMap[a.z];
   const p1=spotNear(a,210,a.z);
   m.sites.push({x:p1.x,y:p1.y,z:a.z,kind,size:kind==='medical'?3:a.rich?5:4,rich:a.rich,danger:a.danger,
    tag:'plot-'+a.z,title:input.plots.sourceTitles[a.z]});
   let secKind=['key','locked','corpse','loose'][i%4];
   if(secKind==='loose'&&boost.prodBoost>1)secKind='production';
   else if(secKind==='loose'&&boost.magicBoost>1)secKind='magic';
   const p2=spotNear(a,260,a.z);
   m.sites.push({x:p2.x,y:p2.y,z:a.z,kind:secKind,size:secKind==='corpse'||secKind==='locked'&&a.rich?5:3,
    rich:a.rich,danger:a.danger,tag:'field-'+a.z});
   if(!i){
    const pm=spotNear(a,260,a.z);
    m.sites.push({x:pm.x,y:pm.y,z:a.z,kind:'medical',size:3,rich:false,danger:a.danger,tag:'clinic',title:'战地医柜'})
   }
  }
  // Extra rich secret cache (e.g. Basin sunken star island treasure or Citadels palace secret!)
  if(mapId==='basin'){
   const secIs=sp.islands[5],pSec=spotNear(secIs,140);
   m.sites.push({x:pSec.x,y:pSec.y,z:pSec.z,kind:'treasure',size:5,rich:true,danger:2,tag:'reserve',title:'沉星秘岛宝匣'})
  }
  if(mapId==='citadels'){
   const palA=areas.find(a=>a.z===7)||areas[0],pSec=spotNear({x:palA.x+140,y:palA.y-90},160,palA.z);
   m.sites.push({x:pSec.x,y:pSec.y,z:palA.z,kind:'treasure',size:5,rich:true,danger:2,tag:'palace-secret',title:'王宫纹章暗匣'})
  }

  // Mandatory order & special event anchors
  const areaOf=z=>areas.find(a=>a.z===z)||areas[0];
  m.survey={...spotNear(areaOf(surveyZone),260,surveyZone),kind:'survey',tag:'survey'};
  m.cargo={...spotNear(areaOf(deposits[0]),260,deposits[0]),kind:'liner',size:4,tag:'liner'};
  m.mural={...spotNear(areaOf(muralZone),260,muralZone),kind:'cargo',size:4,tag:'mural'};
  const evKinds=['spring','cursed','peddler',...Array(input.rifts).fill('rift'),'moon'];
  m.special=evKinds.map((kind,i)=>{
   const a=areas[i%areas.length];
   return {...spotNear(a,280,a.z),kind,tag:'event-'+i}
  });
  for(let i=0;i<2;i++){
   const a=areas[i%areas.length];
   const pSc=spotNear(a,250,a.z);
   m.scouts.push({...pSc,kind:'scout',target:zones.find(z=>z!==a.z)??zones[0]})
  }

  // Multi-floor definitions (B1 / 1F / 2F / 3F!)
  const sf=sp.subFloors(m,zones[0],zones.at(-1));
  // Snap mainStairs onto verified dry ground near their planned landmark positions
  const mainStairs=sf.mainStairs.map(st=>{
   const safe=isDry(st.x,st.y)?{x:st.x,y:st.y}:spotNear(st,180);
   return {...st,x:safe.x,y:safe.y}
  });
  // Update sub-floor return stair coordinates to match snapped main-floor stairs
  for(const sub of sf.subs){
   for(const rst of sub.stairs){
    if(rst.toFloor==='1F'&&!rst.oneWay){
     const match=mainStairs.find(ms=>ms.toFloor===sub.id&&Math.hypot(ms.x-rst.toX,ms.y-rst.toY)<240);
     if(match){rst.toX=match.x;rst.toY=match.y}
    }else if(rst.oneWay&&!isDry(rst.toX,rst.toY)){
     const safeD=spotNear({x:rst.toX,y:rst.toY},180);
     rst.toX=safeD.x;rst.toY=safeD.y
    }
   }
  }
  const mainLabels={crossing:'1F 暮河渡口主层',ridge:'1F 露天沉坑与高崖',basin:'1F 沉星碎岛湿地',citadels:'1F 沦陷王城与王宫'};
  m.floors=[
   {id:'1F',label:mainLabels[mapId]||'1F 地面主层',shortLabel:'地面主层',main:true,dark:false,lootBonus:1,w:mw,h:mh,stairs:mainStairs},
   ...sf.subs
  ];
  return m
 }

 function surface(r){
  const m=r.exMap,bp=m.blueprint,mw=exMapW(m),mh=exMapH(m),mMaxY=MINY+mh,s=bankSize;
  const cols=Math.ceil(mw/s),rows=Math.ceil((mMaxY+80)/s),size=cols*rows;
  const floorMap=new Uint8Array(size),roads=new Uint8Array(size);
  const sp=specFor(bp.id,mw,mh,m.seed);

  // Carve organic geographical surface using FBM noise coastlines!
  if(bp.id==='crossing'){
   floorMap.fill(LAND);
   const sb=sp.sandbar;
   for(let rr=0;rr<rows;rr++){
    const y=rr*s,rc=sp.riverX(y);
    for(let cc=0;cc<cols;cc++){
     const x=cc*s;
     const n=fbm(x*.0045,y*.0045,m.seed&4095);
     const dx=(x-sb.x)/sb.rx,dy=(y-sb.y)/sb.ry;
     if(dx*dx+dy*dy+(n-.5)*.42<1)continue; // Irregular central sandbar island!
     const rw=126+Math.sin(y*.006)*26+(n-.5)*68;
     if(Math.abs(x-rc)<rw)floorMap[rr*cols+cc]=RIVER
    }
   }
  }else if(bp.id==='ridge'){
   floorMap.fill(LAND);
   const wallX=sp.eastWallX;
   for(let rr=0;rr<rows;rr++){
    const y=rr*s;
    for(let cc=0;cc<cols;cc++){
     const x=cc*s;
     const n=fbm(x*.0042,y*.0042,m.seed&4095);
     // Eastern mountain rock mass with 2 organic carved semi-indoor caverns!
     if(x>wallX+(n-.5)*90){
      const inCave=sp.caves.some(cv=>{
       const dx=(x-cv.x)/cv.rx,dy=(y-cv.y)/cv.ry;
       return dx*dx+dy*dy+(n-.5)*.35<1
      });
      if(!inCave)floorMap[rr*cols+cc]=ABYSS
     }
     // Small glowing magma fissure strip in the southern pit edge (never blocks main arena!)
     const fy=MINY+mh*.74+Math.sin(x*.009)*36+(n-.5)*30;
     if(x>mw*.36&&x<mw*.58&&Math.abs(y-fy)<22)floorMap[rr*cols+cc]=MAGMA
    }
   }
  }else if(bp.id==='basin'){
   // Expansive dark-teal marshland water with 6-8 noise-warped organic islands!
   floorMap.fill(RIVER);
   for(let rr=0;rr<rows;rr++){
    const y=rr*s;
    for(let cc=0;cc<cols;cc++){
     const x=cc*s;
     const n=fbm(x*.0048,y*.0048,m.seed&4095);
     for(const is of sp.islands){
      const dx=(x-is.x)/is.rx,dy=(y-is.y)/is.ry;
      if(dx*dx+dy*dy+(n-.5)*.45<1){floorMap[rr*cols+cc]=LAND;break}
     }
    }
   }
  }else if(bp.id==='citadels'){
   floorMap.fill(LAND);
   const moatX=sp.moatX,wallX=sp.wallX;
   for(let rr=0;rr<rows;rr++){
    const y=rr*s;
    const mShift=Math.sin(y*.005)*36;
    for(let cc=0;cc<cols;cc++){
     const x=cc*s;
     const n=fbm(x*.005,y*.005,m.seed&4095);
     // West defensive moat (organic waving channel)
     if(Math.abs(x-(moatX+mShift))<56+(n-.5)*22)floorMap[rr*cols+cc]=RIVER;
     // Elevated Inner Curtain Wall separating Lower Ward from Royal Precinct!
     if(Math.abs(x-wallX)<34)floorMap[rr*cols+cc]=ABYSS
    }
   }
  }

  // Stamp open bridges, wooden boardwalks, wading shallows, and wall/cavern breaches cleanly!
  const stampSeg=(a,b,rad,tile)=>{
   const len=Math.max(1,Math.hypot(b.x-a.x,b.y-a.y));
   const steps=Math.ceil(len/8);
   for(let i=0;i<=steps;i++){
    const px=a.x+(b.x-a.x)*i/steps,py=a.y+(b.y-a.y)*i/steps;
    const c0=Math.max(0,Math.floor((px-rad)/s)),c1=Math.min(cols-1,Math.ceil((px+rad)/s));
    const r0=Math.max(0,Math.floor((py-rad*depth)/s)),r1=Math.min(rows-1,Math.ceil((py+rad*depth)/s));
    for(let rr=r0;rr<=r1;rr++){
     for(let cc=c0;cc<=c1;cc++){
      const dx=cc*s-px,dy=(rr*s-py)/depth;
      if(dx*dx+dy*dy<=rad*rad)floorMap[rr*cols+cc]=tile
     }
    }
   }
  };
  for(const br of sp.bridges){
   if(!br.open)continue;
   const tile=br.kind==='ford'?SHALLOW:br.kind==='gate'?LAND:CROSSING;
   stampSeg(br.a,br.b,br.r,tile)
  }

  // Paint organic road speed mask along spline roads (ONLY on existing dry LAND)
  const rad=m.land.roadRadius||36;
  for(const seg of sp.roads){
   for(let k=1;k<seg.length;k++){
    const a=seg[k-1],b=seg[k],steps=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/14));
    for(let i=0;i<=steps;i++){
     const px=a.x+(b.x-a.x)*i/steps,py=a.y+(b.y-a.y)*i/steps;
     const c0=Math.max(0,Math.floor((px-rad)/s)),c1=Math.min(cols-1,Math.ceil((px+rad)/s));
     const r0=Math.max(0,Math.floor((py-rad*depth)/s)),r1=Math.min(rows-1,Math.ceil((py+rad*depth)/s));
     for(let rr=r0;rr<=r1;rr++)for(let cc=c0;cc<=c1;cc++){
      if(floorMap[rr*cols+cc]===LAND)roads[rr*cols+cc]=1
     }
    }
   }
  }
  return {cols,floorMap,roads}
 }

 function makeRoute(m){
  const mw=exMapW(m),mh=exMapH(m),sp=specFor(m.blueprint.id,mw,mh,m.seed);
  const pt=(x,y)=>({x:Math.round(x),y:Math.round(y)}),copy=q=>pt(q.x,q.y);
  const sampleSeg=(nodes,mode)=>{
   const knots=nodes.map(copy),samples=[];
   for(let k=1;k<knots.length;k++){
    const a=knots[k-1],b=knots[k],n=Math.max(1,Math.ceil(range(a,b)/11));
    for(let i=0;i<n;i++)samples.push(pt(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n))
   }
   samples.push(knots.at(-1));
   return {knots,samples,width:mode==='spine'?88:62,mode}
  };
  const all=sp.roads.map((nodes,i)=>sampleSeg(nodes,i===0?'spine':'arm'));
  return {exMap:m,terrainSeed:m.seed,propSeed:m.seed,main:m.areas.map(copy),spine:all[0],arms:all.slice(1),links:[],all,
   hubs:sp.anchors.map(copy),anchors:m.areas.map(a=>({...copy(a),zone:a.z})),crossings:[],
   entry:copy(m.entries[m.entryIndex]),number:0}
 }

 function deploy(m){
  const choose=nightRoster(),cfg=exCfg('map'),rows=DB.all('enemy_spawn');
  const safeEntry=pt=>m.entries.every(e=>range(e,pt)>=expedition.entryClearance);
  function put(q,type,role,angle){
   const u=spawn(type,q.x,q.y);u.exRole=role;u.exHeading=angle;
   if(!safeEntry(u))throw Error('入口不安全 '+u.zone);
   return u
  }
  function walk(q,to,type,role){
   const e=put(q,type,role,dir(q,to));
   if(e.zone===zoneAt(to.x,to.y)&&safeFoot(to.x,to.y,11)&&lineClear(q,to)){
    e.exPatrol={from:{...e.home},to,out:true,wait:role==='patrol'?0:cfg.patrol.turn}
   }else{
    e.exRole='guard'
   }
   return e
  }
  for(const [i,a] of m.areas.entries()){
   const king=expedition.zones[a.z][4];
   if(king)put(a,choose(a,king),'king',Math.PI/2).exSeat=a.z;
   const elite=a.danger===2||hasCovenant('eliteSwarm')&&Math.random()<.35;
   const count=elite?3:2;
   let squadId=null;
   const pack=rollSquad(rows.find(row=>row.zone===a.z),count,+elite,!i||a.danger>0);
   for(let j=0;j<count;j++){
    const ang=(j*1.7+i)*1.1,r0=88+j*24;
    const st=shorePoint(a.x+Math.cos(ang)*r0,a.y+Math.sin(ang)*r0*.65,11);
    if(!safeEntry(st))continue;
    const en=shorePoint(st.x+Math.cos(ang+1.4)*110,st.y+Math.sin(ang+1.4)*70,11);
    const u=walk(st,en,pack?.[j]||choose(st,elite&&!j?'elite':'regular'),'patrol');
    if(!u.boss&&!u.summon&&u.type!=='mimic'){
     if(squadId===null)squadId=enemies.length-1;
     u.squadId=squadId
    }
   }
   const gAt=shorePoint(a.x-62,a.y+42,11);
   if(safeEntry(gAt))put(gAt,choose(gAt,'regular'),'guard',Math.PI/2)
  }
  // Mimic near a rich district
  const rich=m.areas.find(a=>m.deposits.includes(a.z))||m.areas[0];
  const mp=shorePoint(rich.x+78,rich.y-42,12);
  if(safeEntry(mp)&&safeFoot(mp.x,mp.y,12))spawn('mimic',mp.x,mp.y)
 }

 return {specFor,build,surface,makeRoute,deploy,fbm}
})();
function exBlueprintBuild(input,entryIndex){return exBlueprints.build(input,entryIndex)}
function exBlueprintSurface(r){return exBlueprints.surface(r)}
function exBlueprintRoute(m){return exBlueprints.makeRoute(m)}
function exBlueprintDeploy(m){return exBlueprints.deploy(m)}
