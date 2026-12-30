'use strict';

// The two sheets follow the stock keys in docs/u2-trade.js, in row-major order.
// One shared ink contour sits outside each 16×16 (or smaller) hand-drawn motif.
const colors = {
  '#':'11071b', W:'fff5dc', C:'ffe4a4', Y:'ffbd49', O:'ef852e', A:'b04c24', B:'76332b', b:'4b2031',
  R:'fb3248', r:'bf1438', m:'780e35', M:'ff89a1',
  I:'f1e8ff', L:'c6b6da', P:'8e7d9f', V:'514067', v:'312440',
  F:'a0ecff', T:'38c8f9', U:'4676d7', D:'2b438f', n:'1a244f',
  G:'b6e866', g:'66af51', J:'338359', j:'164635',
};
const tile = require('./raster.cjs').tile(colors,colors['#']);

// Wax-sealed parchment and two bindings. The relic has a gilded rolled end.
const parchment = `
............CCC.
..........CCCCCY
.......rrrCCCCCY
....CCrrmmrCCCYY
..CCCCmRRRrmYYYO
.CCCCmRRmRrmYOO.
CCCCCMrRrrmmO...
COOOOCmrrrm.....
YBbbOCYmmm......
YbYBOCY#RRm.....
YbBOCYY#RRrm....
YOOYY..RRmrrm...
.YY....rm..rm...
.......r........
`;
const home = tile(parchment);
const scroll = tile(parchment,{C:'ffd16c',Y:'e68628',O:'b14b24'});
const rune = tile(`
............CCC.
.........rWCCCYC
......rrrmWCCCYY
...CCrmrrrmCCYYO
.CCCCmRRRRrmYYY.
CCCCCmRmmRrmOO..
CYYYOmRmrRrm....
YBBBOrmRRrm.....
YbYBOYmrrm......
YbOOYY#RRrm.....
YOOYY..RRmr.....
.YY...RRm#rr....
......rm...r....
`);
const flash = tile(`
..CY........CY.
.CYYCCCCCCCCYYO
.OYYOYYYYYYYYYO
..OA#DDDDDD#OA.
...YDUUUWWDY...
...YUUUWWUDY...
...YUUWWUUDY...
..YUUWWWWWY....
..YUUUUWWDY....
..YUUUWWUDY....
.YUUUWWUUDY....
.YDDDWDDDDY....
.CY#DDDDDD#CY..
CYYCCCCCCCCYYO.
OYYOYYYYYYYYYO.
.OA........OA..
`);
const stones = `
...........CC...
.........CCYY...
.......CCYYYO...
......CYYYOOO...
......YYOOOOA...
......OOOOA.....
...CC.AOA....CC.
..CYYO.....CCYYO
.CYYYO....CYYYOO
YYOOA...CC.OOOOA
OOOA..CCYYO.AA..
AA...CYYYOO.....
.....YYOOOA.....
.....OOOA.......
.....AA.........
`;
const dust = tile(stones);
const ore = tile(stones,{C:'ffc588',Y:'e58450',O:'a4482e',A:'6b2c2c'});
const flask = `
....YYYY....
....OOOO....
...WWWWWW...
....PbBP....
....WbvL....
....LvvL....
...WLvvvL...
..WLPvvvPL..
.WWrrrrrrrL.
.WIIrrrmmmL.
WWIrrmmmmmLL
WrrmmmmmmmmL
LrmmmmmmmmbL
.LrmmmmmmbL.
..LrrrrrrL..
...LLLLLL...
`;
const bottle = tile(flask,{L:'ffe8bd',I:'fff7ea',r:'d90f3e',m:'930c35'});
const furyPot = tile(`
....YYYY....
....OOOO....
...WWWWWW...
....PbBP....
....WbvL....
....LvvL....
...WLvvvL...
..WLPvvvPL..
.WWROYYOORL.
.WCOOWWOOOL.
WWOOOWWOOOYL
WOOCCCCCCOYL
LOOOOWWOOOYL
.LAOOWWOOYL.
..LAYYYYYL..
...LLLLLL...
`,{L:'ffe2b4',R:'cf4c21',O:'fc6e1f'});
const ironBalm = tile(flask,{L:'b3ceff',I:'dbfeff',r:'139bff',m:'163cc3',b:'17236b',Y:'ffb142'});
const whetstone = tile(`
.............CC.
...........CCYY.
.........CCYYYYO
.......CCYYYYOOO
.....CCYYYYOOOOA
....CYYYYOOOOOAA
...CYYYOOOOOAAAB
...YYOOOOOAAABLL
..OOOOOAAABLLLPP
.W#AAAABLLLPPPVV
WWWLLLLLLPPPVVV.
LLLPPPPPPVVV....
PPPPPVVVV.......
VVVVV...........
`);
const compass = tile(`
.........YYYY..
........YO..YY.
........YO..YO.
....CYYYYYOYO..
..CCYODnDOYY...
.CYDDDDDDDnYO..
.YDDDDDDRRDnO..
CYDDDDDRrDDnYA.
YOnDDDRrDDDnOA.
YDnDDCYYDDDnOA.
YOnDWWODDDDdOA.
.YnWIDDDDDdYO..
.OYIDDDDDddOA..
..OYYnnnnYYA...
....YYYYYAA....
.....AAAA......
`,{d:'252453'});
const plague = tile(`
.............CC.
..........jjCCCY
.......jjjYjCCCY
...CCjjjjjjYjYYO
..CCCjjCCCjjjOO.
.CCCCjCCCCCjj...
CYYCCjCjCjCjjYY.
YBBOYjCCCCCjjYYO
YbYOYjjCCCjjjOOO
YbOOYjjjCjjjOAA.
YOOYYjYjjjYY....
.YYOOAjYYY......
..AA............
`);
const ingot = tile(`
............III.
..........IILLII
........IILLLLIP
......IILLLLIIPP
....IILLLLIIPPPP
..IILLLLIIPPPPVP
.IILLLIIPPPPVVVV
.IIIIIPPPPVVVV..
.LPPPLPPVVVV....
LLLPPPVVVV......
LPPPPPVV........
.VVVVV..........
`);
const scale = tile(`
.........JJJJg.
......ggGjjgGJJ
....gGGgjgGGgJj
...gGggJjggJJjg
..gGgJJjgJJjjgg
..JJjjgGjJjgJgJ
.jgggGGgjgggJjJ
.gGGgggjggGJjjj
gGgggJjgGgJjjJ.
JggJjjgGgJjgJ..
JJjjgGggjjgJ...
jjggggJjgJJ....
JggJJJjjj......
jjjjj..........
`);
const token = tile(`
....RrCCrrrCYrr
...RrrCYrrrYYrm
..RrrrYOmrrOYmm
..rrmrrYmmYYmm.
.rrm.mYYYYYYm..
.rm.CCOOOOOOYY.
rm.CYAABBBBAAYO
mm.YABYAYAYABOO
...YAAYYYYYAAOY
..CYAAYYYYYAAAO
..YOAAYYbYYAAAO
...OAAYYbYYAAOO
...OABBBBBBBAYO
....YOAAAAAAOO.
.....YYYYYYY...
`);
const weapon = tile(`
..YYCBBBBBBCYY..
.CYYBCCBBCCBYYO.
.YYABBBCCBBBOYO.
CYOBBCCBBCCBBOYO
YYOBCBBBBBBCBOYO
OOABbbbbbbbbBOOA
bbBbbLLLLLLbbBbb
YYOBBLL##LLBBOYO
YOOABBP#vPPBAOOO
YOOABBPPPPBBAOOO
.bbBBBBBBBBBBbb.
`);
const armor = tile(`
..OOO....OOO...
.YOAAOOOOAAOY..
.YOOOOOOOOOOO..
.OAAOOOOOAAAO..
.OAAAAYYYAAAO..
..BAAOYYYAAAB..
..BbB#####bBO..
.OAB#YYYYY#BAO.
.OAB#YbbbY#BAO.
OOOB#YbbbY#BAAO
OAOB#OOOOO#BAAO
AAOABBbAbbBAAAA
BAAAABOABAAABBB
.BBBBBOABBBB...
......BB.......
`);
const relic = tile(`
...YYZYYYZZZYY..
..YOZZZOYYZZZOY.
.YOZZZZZYYZZZZOY
CYZZZZzzYYzzzzYY
YYYzzzzzZOzzYYYY
YYOzzzzCCCzzOOYY
OOZzzzCYFFYzZZOO
bbBBBBYTFTYBBBbb
ZzZZzzYTTTYzzZzz
zzZZZzYTUOYzZZzz
YYzzzzOOOOzzzzYY
YOYzzzzzzzzzzYOY
OObbbbbbbbbbbbOO
`,{Z:'a73771',z:'642051'});

const wares = [
  home, flash, dust, bottle,
  furyPot, ironBalm, whetstone, compass,
  plague, ingot, scale, token,
  weapon, armor, rune, relic,
];

const taboo = tile(`
......YYY.......
......OOO.......
.....WWWWW......
......PbP.......
......LvL.......
.....LvvvL......
...LLLvvvLLL....
..WMPmmmmmmPL...
.WWImmmmmmmmrL..
.WWIRRRRRRRRrL..
YYRRrrrrrrrrrYY.
OArrrmmmmmmmmOA.
.LrmmmmmmmmmbL..
..LrrrrrrmmmL...
...LLLYYYLLL....
......OOO.......
`);
const blueprint = tile(`
.YY.......YY.
OYYCCCCCCCYYO
OOYYYYYYYYYOO
..DDDDDDDDD..
..DUUCWWUUD..
..DUCWUUWUD..
..DUCWUYWUD..
..DUUCCWUUD..
..DUUUFZUUD..
..DUUFZZZUD..
..DUUUZzUUD..
..DUUUUzUUD..
..DDDDDDDDD..
.CCCCCCCCCCC.
.YYYYYYYYYYY.
.OA.......OA.
`,{Z:'ee8dff',z:'ad5be8',U:'498cce',D:'3459a0'});
const coreIron = tile(`
....YYOOOOOOYY.
...COYYYYYYYYYO
..YOABBBBBBBOOA
..YABBBAAYBBBOA
..YBBBBOYYBBOOA
.OYBBAOYCBBBOA.
.YABAYYCBAYBOA.
.YBAYYCAOYYBOA.
.YBAYAAOYCBOA..
OYBAABOYYBBOA..
OABBBAYYBBBOA..
OYBBBBYBBBOA...
YYYOOOOOOYOA...
AOYYYYYYYYA....
.AAAAAAAAA.....
`);
const frostWood = tile(`
........FTTTFF..
......FFTTjFTTF.
.....FFTJjFTTTJ.
....FFTTjFTTJjJF
...CYYTJFTJjjFTJ
..CCOOYYTJjjFTJj
..YOAACCOYjFTJj.
..AOYCYAOOTJjj..
..FFFTTYYAOjj...
.FFTjFTTJYOA....
FFTjFTTJjTAO....
WFTFTTJjFTjA....
FjWWFFjFTJA.....
.jFTjWFTJj......
..jjjTFJ........
.....jj.........
`,{F:'a9ffed',T:'50b9b9',J:'286878',j:'224152'});
const shield = tile(`
...CCYYYYYYYYCY.
..CYYOOOOOOOOYOY
..OOjjjjjjjjjYOA
...YjjjYYjjjjO..
...YjYYCCYYjjO..
..YjYCCCGjjYjO..
..YjYCCGjjjYO...
..YjYCGjjjYYO...
..YjjYCjjjYjO...
.YjjjYCjjYjjO...
.YjjjjYjYjjO....
.YjjjjjYjjjO....
CCjjjjjjjjjCY...
CYYYYYYYYYYYOO..
.OOOOOOOOOOOA...
`,{j:'175556',G:'7bb489'});
const nightCore = tile(`
.........zzZ...
......zzZIHHz..
.....zZHzzIZzv.
...zzZzzzvIZvv.
..zZIHHzzZvvvV.
..ZzzHHIzzvvVv.
..zvvvHZVVVvzZ.
.VvzvzZvvvVzZIv
.ZzzzzZvvzZIzvv
ZzzzvvZzZIzzzvv
VzvvvzHIzzzvvv.
VvvvzZHzzvvv...
.vvzZHzvvv.....
..vZZvvv.......
`,{Z:'c446ff',z:'69208b',H:'ec92fa',v:'361a55'});
const erosion = tile(`
.....YYOOO.....
...YYOOOOYYO...
..YCOOOOOYCYO..
.YCCYOOOYYAAAO.
.YCWWYYYOOAAAO.
OCCWWYAAAAOOAYO
OYCCYOOAAAAOOYO
AOYYOOOAAAOYYOA
AOOYOOOAOYYCYOA
.AAOYOOOYYCOOA.
.AAAAYYYCCOOOA.
..AOAOYYCOOOA..
...OOOOYOOOA...
.....AAAAA.....
`,{A:'a8351d',O:'f5680f',Y:'ffae22'});
const rawIron = tile(`
...........LLL..
.........LLPPPL.
.......LLPPPPLI.
.....LLPPPPPLIIV
...LLPPPPPPLIPVV
..LLPPPPPLLIPVVV
..ILPPPLLIPVVVPV
.IPIILLIIPVVVVP.
.PLPPILPVVVVPP..
LPPPLIIPVVVP....
IPPLIIPVVVP.....
IIPLIPVVVP......
.LILPVVP........
..VVVV..........
`,{L:'d3a7e5',P:'9b719d',V:'59375e'});
const fang = tile(`
..........CCC..
.........CYYYO.
........YYOOAAC
.......OOBAAAAO
.......BYOOABBA
.......WYOOOBB.
......WWCYYAB..
......WCCCYO...
.....WWCCYO....
....WWCCYYO....
...WWCCYYO.....
..WWCCYY.......
.WCCYY.........
CCC............
`,{C:'ffe3b3',Y:'e0a96e',O:'af6337'});
const thread = `
..........CCCC..
........CCCYCCY.
.......CCYYCCYYO
......CCYOCCOOYO
.....CZYYYCCOYYO
....ZZZZzCOOYYO.
...CCYzZZzYYYO..
..CCYCOYZzOO....
.CCYCCYOYz......
CCYCCYOYOz......
CYCCYOYYO.......
YCCYOYYO........
.CYOYYO.........
..YYOO..........
`;
const silk = tile(thread,{Y:'d6ae93',C:'fff0ce',O:'996e60',Z:'a53dab',z:'65236f'});
const coal = tile(`
........PPV.....
......PPLVVv....
.....PPVVVvv....
....PPVVVvvv#PP.
...PPVVVvvv#PPV.
..PPVVVvvv#PPVVv
..VVVVvvv#PPVVVv
..vVVvvv#PPVVVvv
.PPP#vvv#VVVVvv.
PPVVv#vPPVvvv...
VVVvv#PPVVvv....
vvvv.VVVVvv.....
.....vvvv.......
`,{V:'3e3451',v:'251c36',L:'b4a2bb',P:'776982'});
const wax = tile(`
........YYY....
.....YYYCCCYY..
...YYCCCCYYYCC.
.YYCCCYYYYYYOYY
CYCCYYYYYOOOOYO
CYYYYYCOOOOOOAO
OYCYYOOOYAOYOAO
OYOOYAOYYAOYOAA
AYOAYAOYOAOYOAA
AYOAAAAYAAYOAAA
AAAAAAYYAAAAAO.
AAAAAAYAAAOO...
.OOOOOOOYY.....
....YYYY.......
`,{C:'fff59d',Y:'ffc443',O:'ea8c1d',A:'b05713'});
const starSand = tile(`
...........F....
..........FFF...
....T......F....
...TFT..FT......
....T..FTT...T..
......FTTTU.TFT.
.....FTTUUTU.T..
....FTTUUTTUU...
...FTTFUTTUUUD..
..FTTFFFTUUUUDD.
.UTTUUFTUDUUDDUD
TDUUUDTUDDUDDDnT
..DTUDDUDDDnDU..
....DnnnnnD.....
`,{T:'52caff',U:'2263c0',D:'253e8e'});
const sinew = tile(thread,{C:'ea9850',Y:'ad5534',O:'6a2d2a',Z:'ffce7e',z:'e09456'});

const harmonica = tile(`
.YYYYYYYYYYYYYY.
YCCCCCCCCCCCCCCO
YABBBABBABBABBBO
YBvIBvIBvIBvIBbO
YBvIBvIBvIBvIBbO
YBvIBvIBvIBvIBbO
YOAAAAAAAAAAAAAO
.BBBBBBBBBBBBBB.
`);
const quill = tile(`
............CCC
..........CCCWW
........CCCCWWC
.......CCCIWWC.
......CCCIWWLC.
.....C.CIWWLLC.
.....CCPWWLLC..
....CCPWWLLC...
....CPWWL......
...CPWWLLC.....
...PYLLCC......
..PYLL.........
..Y............
.O.............
O..............
`);
const shell = tile(`
.....CCCCCC.....
...CCWWYYWWCC...
.CCWWCYYYYCWWCC.
CWCCCWCYYCWCCCWC
CYCWCWCYYCWCWCYC
CYOCWCYYYYCWCOYC
.CYOCYCYYCYCOYC.
..CYOCYYYYCOYC..
...CYOCYYCOYC...
....COCYYCOC....
.....COYYOC.....
.....CYYYYC.....
....OCCCCCCO....
....AAAAAAAA....
`);
const blackMail = tile(`
YYYYYYYYYYYYYYYY
OOCVVVVVVVVVVCOO
OVOCVVVVVVVVCOVO
OVVOCVVVVVVCOVVO
OVVVOOrrrrOOVVVO
OVVVVrMRRrmVVVVO
OVVVOrrRrrmOVVVO
OVOOVVmmmmVVOOVO
OOVVVVVVVVVVVVOO
YOOOOOOOOOOOOOOY
`);
const relics = [
  taboo, blueprint, scroll, coreIron,
  frostWood, shield, nightCore, erosion,
  rawIron, fang, silk, coal,
  ore, wax, starSand, sinew,
  harmonica, quill, shell, blackMail,
];
module.exports = {wares, relics};
