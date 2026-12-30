import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeStyledWorkbook } from './init-table.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const TABLES = resolve(ROOT, 'design/tables');

// 1. story.xlsx
await writeStyledWorkbook(resolve(TABLES, 'story.xlsx'), [
  {
    name: 'story_stage',
    columns: [
      { zh: '阶段ID', en: 'id', type: 'int*', note: '【作用】剧情阶段6位整型主键\n【范围】600100~609999' },
      { zh: '阶段句柄', en: 'code', type: 'string*', note: '【作用】逻辑状态码（如 S0/S1/S6/vault_intro）' },
      { zh: '阶段名称', en: 'name', type: 'string*', note: '【作用】主线与事件展示标题' },
      { zh: '类型', en: 'kind', type: 'enum*', note: '【作用】剧情节点分类\n【枚举说明】\n1 = 主线序章阶段\n2 = NPC入驻剧情\n3 = 系统里程碑引导\n4 = 特殊事件（首死/游商）' },
      { zh: '可跳过', en: 'skippable', type: 'bool', note: '【作用】1=允许右上角跳过，0=不可跳过' },
      { zh: '推进后状态', en: 'nextCode', type: 'string', note: '【作用】播完后自动推进的 story.stage 句柄，留空不改变主线阶段' }
    ],
    rows: [
      { id: 600100, code: 'S0', name: '营地苏醒', kind: 1, skippable: 1, nextCode: 'S1' },
      { id: 600101, code: 'S1', name: '牧师劝阻', kind: 1, skippable: 1, nextCode: 'S2' },
      { id: 600200, code: 'S2', name: '首次入城侦察', kind: 1, skippable: 1, nextCode: '' },
      { id: 600301, code: 'S3A', name: '凯旋疗伤', kind: 1, skippable: 1, nextCode: 'S4' },
      { id: 600302, code: 'S3B', name: '地狱引魂', kind: 4, skippable: 1, nextCode: '' },
      { id: 600400, code: 'S4', name: '揭示废墟', kind: 1, skippable: 1, nextCode: 'S5' },
      { id: 600500, code: 'S5', name: '筹材修铺', kind: 1, skippable: 1, nextCode: '' },
      { id: 600600, code: 'S6', name: '商铺落成与绫入驻', kind: 2, skippable: 1, nextCode: 'S7' },
      { id: 600701, code: 'vault_intro', name: '守夜库房落成', kind: 2, skippable: 1, nextCode: '' },
      { id: 600702, code: 'smith_intro', name: '铁山锻炉重燃', kind: 2, skippable: 1, nextCode: '' },
      { id: 600703, code: 'master_intro', name: '演武传道堂开馆', kind: 2, skippable: 1, nextCode: '' },
      { id: 600704, code: 'alchemy_intro', name: '血棘炼金台落成', kind: 2, skippable: 1, nextCode: '' },
      { id: 600705, code: 'board_intro', name: '守夜悬赏板竖起', kind: 2, skippable: 1, nextCode: '' },
      { id: 600706, code: 'enchanter_intro', name: '秘法刻纹台落成', kind: 2, skippable: 1, nextCode: '' },
      { id: 600707, code: 'antiquary_intro', name: '古物珍藏阁开张', kind: 2, skippable: 1, nextCode: '' },
      { id: 600708, code: 'archive_intro', name: '守夜档案馆启用', kind: 2, skippable: 1, nextCode: '' },
      { id: 600801, code: 'raven_intro', name: '无面渡鸦现身', kind: 4, skippable: 1, nextCode: '' },
      { id: 600802, code: 'astrologer_intro', name: '星穹观象台点亮', kind: 2, skippable: 1, nextCode: '' },
      { id: 600890, code: 'camp_tier2', name: '余烬据点复兴', kind: 3, skippable: 1, nextCode: '' },
      { id: 600900, code: 'S8', name: '烬月长街重明', kind: 1, skippable: 1, nextCode: '' }
    ]
  },
  {
    name: 'story_dialogue',
    columns: [
      { zh: '台词ID', en: 'id', type: 'int*', note: '【作用】台词6位唯一主键' },
      { zh: '所属阶段ID', en: 'stageId', type: 'ref<story_stage>*', note: '【作用】外键引用 story_stage.id' },
      { zh: '句序', en: 'seq', type: 'int*', note: '【作用】同一阶段内播放顺序（从1递增）' },
      { zh: '说话人', en: 'speaker', type: 'string*', note: '【作用】对话框显示的说话人姓名' },
      { zh: '头像标识', en: 'avatar', type: 'string*', note: '【作用】像素立绘/图标标识（knight/priest/merchant/vault/smith/master/alchemy/enchanter/antiquary/archive/raven/astrologer/board）' },
      { zh: '正文台词', en: 'text', type: 'string*', note: '【作用】支持 [[gold:...]] 与 [[red:...]] 高亮标签' }
    ],
    rows: [
      { id: 600111, stageId: 600101, seq: 1, speaker: '牧师 · 赛拉斯', avatar: 'priest', text: '停步吧，年轻的骑士。这片被长夜吞噬的[[red:烬月城]]早已归于魔物，趁夜色尚未合拢，快离开这里。' },
      { id: 600112, stageId: 600101, seq: 2, speaker: '守夜骑士', avatar: 'knight', text: '我奉王命而来，誓要驱逐盘踞此地的妖魔，让烬月城重见天日。' },
      { id: 600113, stageId: 600101, seq: 3, speaker: '牧师 · 赛拉斯', avatar: 'priest', text: '……真是执拗的眼神。若你执意试探这片死地，便穿过前方的[[gold:远征之门]]吧。击杀魔物或搜刮物资后，可随时从入口安全折返。' },

      { id: 600311, stageId: 600301, seq: 1, speaker: '牧师 · 赛拉斯', avatar: 'priest', text: '你竟然真的带着战利品活着回来了……来，别动，让余烬圣光替你抚平伤口。' },
      { id: 600312, stageId: 600301, seq: 2, speaker: '牧师 · 赛拉斯', avatar: 'priest', text: '看来王室这次没有派错人。我决定留下助你一臂之力。' },

      { id: 600321, stageId: 600302, seq: 1, speaker: '牧师 · 赛拉斯', avatar: 'priest', text: '醒醒，骑士！只要篝火未熄，我的引魂术便会一次次把你的灵魂从地狱拉回。' },
      { id: 600322, stageId: 600302, seq: 2, speaker: '牧师 · 赛拉斯', avatar: 'priest', text: '随身剩下的[[gold:金币]]还在。你带出去的装备若落在战场，我会替你收着，按[[gold:营地卖价]]就能赎回。' },
      { id: 600323, stageId: 600302, seq: 3, speaker: '牧师 · 赛拉斯', avatar: 'priest', text: '手边没武器，就来我这里[[gold:免费挑一把]]。新找到的好东西记得放进保险匣，或趁早寄回。' },

      { id: 600401, stageId: 600400, seq: 1, speaker: '牧师 · 赛拉斯', avatar: 'priest', text: '单凭一柄剑无法夺回整座城池。看篝火东西两侧——暗雾之下，昔日[[gold:烬月城长街]]的商铺与工坊废墟仍在。' },
      { id: 600402, stageId: 600400, seq: 2, speaker: '牧师 · 赛拉斯', avatar: 'priest', text: '先去西侧修复那座[[gold:行商货棚废墟]]吧！材料可以[[gold:分批投入工地]]，已捐献的物资即使阵亡也不会丢失。' },

      { id: 600601, stageId: 600600, seq: 1, speaker: '商人 · 绫', avatar: 'merchant', text: '哎呀，烬月城居然真有人重新点起了灯火？这处货棚修得真结实，那我便在此落脚了。' },
      { id: 600602, stageId: 600600, seq: 2, speaker: '商人 · 绫', avatar: 'merchant', text: '以后地下城搜来的战利品尽管卖给我！这里常备[[gold:回城卷轴、闪光卷轴与行囊扩容]]，先送你两张回城卷轴和一瓶血瓶当见面礼。' },
      { id: 600603, stageId: 600600, seq: 3, speaker: '牧师 · 赛拉斯', avatar: 'priest', text: '商路一通，长街便有了生机。接下来你可以自由选择先修复西街的[[gold:守夜库房]]保住家当，或东街的[[gold:铁山锻炉]]强化战力！' },

      { id: 600711, stageId: 600701, seq: 1, speaker: '库房总管 · 巴顿', avatar: 'vault', text: '王室军需官巴顿前来报到！这间地窖加固后滴水不漏，存入[[gold:守夜库房]]的装备、材料与金币在阵亡时绝对安全。' },
      { id: 600712, stageId: 600701, seq: 2, speaker: '库房总管 · 巴顿', avatar: 'vault', text: '贵重物品可以放进[[gold:守夜库房]]。出发前也别忘了整理保险匣，给路上的好东西留点位置。' },

      { id: 600721, stageId: 600702, seq: 1, speaker: '铁匠 · 铁山', avatar: 'smith', text: '哈哈！熄了十年的炉火终于重新烧旺了！我是铁山，打铁、淬火强化和拆解废装都包在我身上。' },
      { id: 600722, stageId: 600702, seq: 2, speaker: '铁匠 · 铁山', avatar: 'smith', text: '收下这份[[gold:精良长剑图纸与淬火石×2]]，这就试试亲手锻造与强化吧！' },

      { id: 600731, stageId: 600703, seq: 1, speaker: '宗师 · 格雷', avatar: 'master', text: '演武传道堂已成。真正的守夜人不仅靠蛮力挥剑，更需以[[gold:职业誓约、主动技能与星盘天赋]]铸就流派。' },
      { id: 600732, stageId: 600703, seq: 2, speaker: '宗师 · 格雷', avatar: 'master', text: '今日我赠你[[gold:首个职业誓约]]。往后你可以在此自由研习技能、切换一站式 BD 方案，并在木桩前演练招式！' },

      { id: 600741, stageId: 600704, seq: 1, speaker: '炼金师 · 薇拉', avatar: 'alchemy', text: '嗅到血棘草的清香了吗？药锅已经沸腾了。以后战前[[gold:狂怒药剂、铁壁药膏、附魔磨刀石]]由我定向酿造。' },
      { id: 600742, stageId: 600704, seq: 2, speaker: '炼金师 · 薇拉', avatar: 'alchemy', text: '我还能为你的战斗血瓶调制[[gold:专属副效]]，并把多余低阶材料嬗变为高阶物资。这两瓶药剂算作开业赠礼！' },

      { id: 600751, stageId: 600705, seq: 1, speaker: '牧师 · 赛拉斯', avatar: 'priest', text: '守夜悬赏板竖起来了。每次远征前记得来看看[[gold:悬赏契约]]，完成目标能带回丰厚赏金与淬火石。' },

      { id: 600761, stageId: 600706, seq: 1, speaker: '刻纹师 · 卢恩', avatar: 'enchanter', text: '铁山那粗笨锤子只适合打铁，精密的[[gold:符文铭刻、词条洗练与晶核升阶]]还是交给我卢恩吧。' },
      { id: 600762, stageId: 600706, seq: 2, speaker: '刻纹师 · 卢恩', avatar: 'enchanter', text: '收下这枚[[gold:基础符文]]。三枚同阶符文还可以在我这里三合一升品，随时免费拔插！' },

      { id: 600771, stageId: 600707, seq: 1, speaker: '古物商 · 墨尘', avatar: 'antiquary', text: '妙哉，妙哉！烬月城深处埋藏着无数旧日珍宝。带回来的[[gold:收藏品]]千万别随便贱卖，拿来我这里换图纸、神装与技能残卷！' },

      { id: 600781, stageId: 600708, seq: 1, speaker: '史官 · 艾琳', avatar: 'archive', text: '守夜档案馆正式落成。我会为你整理[[gold:珍藏馆、守夜成就、怪物图鉴与远征档案]]。' },
      { id: 600782, stageId: 600708, seq: 2, speaker: '史官 · 艾琳', avatar: 'archive', text: '只要你在图鉴中累计讨伐同类魔物达标，还能在我这里激活[[gold:魔物生态研读]]，获得永久对怪增伤与掉率加成！' },

      { id: 600811, stageId: 600801, seq: 1, speaker: '神秘游商 · 鸦羽', avatar: 'raven', text: '嘘……别声张。我是无面渡鸦，只在染过首领之血的夜里顺路停泊在西街暗角。' },
      { id: 600812, stageId: 600801, seq: 2, speaker: '神秘游商 · 鸦羽', avatar: 'raven', text: '想要一夜暴富的[[gold:未鉴定神装盲盒]]还是双刃剑禁忌秘药？初次见面，头一回盲盒给你打个对折。' },

      { id: 600821, stageId: 600802, seq: 1, speaker: '占星师 · 瑟琳', avatar: 'astrologer', text: '星轨因你的胜利而震颤……骑士，你已踏破首夜，但真正的长夜才刚刚揭幕。' },
      { id: 600822, stageId: 600802, seq: 2, speaker: '占星师 · 瑟琳', avatar: 'astrologer', text: '我驻守在远征之门侧，为你指引[[gold:世界阶级晋升、暗月契约、首领连战与无尽深渊]]。出征前，不妨先免费求一签[[gold:战前星象占卜]]。' },

      { id: 600891, stageId: 600890, seq: 1, speaker: '牧师 · 赛拉斯', avatar: 'priest', text: '两座据点已经亮起灯火！现在我可以为你开启[[gold:营地进阶建设]]——升级篝火、锻炉、工坊、哨塔与祭坛，将永久强化整座城邦！' }
    ]
  },
  {
    name: 'npc_bubble',
    columns: [
      { zh: '气泡ID', en: 'id', type: 'int*', note: '【作用】日常气泡7位唯一主键' },
      { zh: 'NPC句柄', en: 'npcCode', type: 'string*', note: '【作用】对应 npc_base.code' },
      { zh: '场景标签', en: 'trigger', type: 'string*', note: '【作用】heal=回营疗伤 / mercy=破产保底 / idle=日常问候' },
      { zh: '气泡台词', en: 'text', type: 'string*', note: '【作用】头顶自动飘出的简短气泡文本' }
    ],
    rows: [
      { id: 1001001, npcCode: 'priest', trigger: 'heal', text: '又是一身伤……余烬圣光会抚平它们。' },
      { id: 1001002, npcCode: 'priest', trigger: 'mercy', text: '至少别赤手空拳走进长夜。' },
      { id: 1001003, npcCode: 'priest', trigger: 'idle', text: '灯火越旺，长街越暖。' },
      { id: 1002001, npcCode: 'merchant', trigger: 'idle', text: '今天带回什么好货了？' },
      { id: 1003001, npcCode: 'vault', trigger: 'idle', text: '出发前，记得给保险匣留点空位。' },
      { id: 1004001, npcCode: 'smith', trigger: 'idle', text: '好钢得经千锤百炼！' },
      { id: 1005001, npcCode: 'master', trigger: 'idle', text: '换套誓约，来木桩前试试手。' },
      { id: 1006001, npcCode: 'alchemy', trigger: 'idle', text: '出征前喝口新酿的药剂吧。' },
      { id: 1007001, npcCode: 'enchanter', trigger: 'idle', text: '符文共鸣，百炼成神。' },
      { id: 1008001, npcCode: 'antiquary', trigger: 'idle', text: '稀罕藏品，童叟无欺。' },
      { id: 1009001, npcCode: 'archive', trigger: 'idle', text: '多研读魔物图鉴，知己知彼。' },
      { id: 1010001, npcCode: 'raven', trigger: 'idle', text: '嘘……只停这一夜，赌一把吗？' },
      { id: 1011001, npcCode: 'astrologer', trigger: 'idle', text: '星轨已动，今日宜求一签。' }
    ]
  }
]);

// 2. npc.xlsx
await writeStyledWorkbook(resolve(TABLES, 'npc.xlsx'), [
  {
    name: 'npc_base',
    columns: [
      { zh: '主键ID', en: 'id', type: 'int*', note: '【作用】NPC 4位整型主键，1001起递增' },
      { zh: '程序句柄', en: 'code', type: 'string*', note: '【作用】兼容旧代码与旧档的唯一英文键' },
      { zh: 'NPC名称', en: 'name', type: 'string*', note: '【作用】界面与头顶显示名称' },
      { zh: '称号', en: 'title', type: 'string*', note: '【作用】角色副标题/称号' },
      { zh: '所属街区', en: 'zone', type: 'enum*', note: '【作用】NPC所属营地长街分区\n【枚举说明】\n1 = 中央圣火广场\n2 = 西街商贸与秘藏区\n3 = 东街锻造与武备区\n4 = 暗角随机事件位' },
      { zh: '长街X偏移', en: 'posX', type: 'int*', note: '【作用】相对营地中心 W/2 的水平偏移像素\n【范围】-640 ~ +640' },
      { zh: '长街Y坐标', en: 'posY', type: 'int*', note: '【作用】场景纵深像素坐标（建议170~245）' },
      { zh: '交互面板', en: 'panelId', type: 'string*', note: '【作用】点击/按G打开的面板ID' },
      { zh: '常驻标记', en: 'permanent', type: 'bool*', note: '【作用】1=修复后常驻，0=条件随机出现' },
      { zh: '需修复建筑', en: 'needsRebuild', type: 'bool*', note: '【作用】1=初始为废墟需投入修复，0=开局在场或免修房' },
      { zh: '关联入驻剧情', en: 'introStageId', type: 'ref<story_stage>', note: '【作用】外键引用 story_stage.id' },
      { zh: '强调色', en: 'color', type: 'string*', note: '【作用】灯火与名牌强调色 HEX' }
    ],
    rows: [
      { id: 1001, code: 'priest', name: '牧师 · 赛拉斯', title: '渡魂司祭', zone: 1, posX: -58, posY: 228, panelId: 'priest', permanent: 1, needsRebuild: 0, introStageId: 600101, color: '#ffe29c' },
      { id: 1002, code: 'merchant', name: '商人 · 绫', title: '行商掌柜', zone: 2, posX: -180, posY: 214, panelId: 'merchant', permanent: 1, needsRebuild: 1, introStageId: 600600, color: '#ffca7a' },
      { id: 1003, code: 'vault', name: '库房总管 · 巴顿', title: '王室军需官', zone: 2, posX: -305, posY: 216, panelId: 'vault', permanent: 1, needsRebuild: 1, introStageId: 600701, color: '#7be8c8' },
      { id: 1004, code: 'smith', name: '铁匠 · 铁山', title: '烬炉铁匠', zone: 3, posX: 180, posY: 214, panelId: 'smith', permanent: 1, needsRebuild: 1, introStageId: 600702, color: '#ff9c63' },
      { id: 1005, code: 'master', name: '宗师 · 格雷', title: '守夜宗师', zone: 3, posX: 475, posY: 214, panelId: 'master', permanent: 1, needsRebuild: 1, introStageId: 600703, color: '#ffd978' },
      { id: 1006, code: 'alchemy', name: '炼金师 · 薇拉', title: '血棘药剂师', zone: 2, posX: -425, posY: 214, panelId: 'alchemy', permanent: 1, needsRebuild: 1, introStageId: 600704, color: '#86f2a2' },
      { id: 1007, code: 'enchanter', name: '刻纹师 · 卢恩', title: '秘法符文匠', zone: 3, posX: 320, posY: 214, panelId: 'enchanter', permanent: 1, needsRebuild: 1, introStageId: 600706, color: '#9cc4ff' },
      { id: 1008, code: 'antiquary', name: '古物商 · 墨尘', title: '鉴宝行者', zone: 2, posX: -545, posY: 214, panelId: 'antiquary', permanent: 1, needsRebuild: 1, introStageId: 600707, color: '#e6b8ff' },
      { id: 1009, code: 'archive', name: '史官 · 艾琳', title: '烬月编年书吏', zone: 2, posX: -498, posY: 234, panelId: 'archive', permanent: 1, needsRebuild: 1, introStageId: 600708, color: '#d8c7ff' },
      { id: 1010, code: 'raven', name: '神秘游商 · 鸦羽', title: '无面渡鸦', zone: 4, posX: -618, posY: 232, panelId: 'raven', permanent: 0, needsRebuild: 0, introStageId: 600801, color: '#ff7a90' },
      { id: 1011, code: 'astrologer', name: '占星师 · 瑟琳', title: '盲眼星语者', zone: 1, posX: 74, posY: 180, panelId: 'astrologer', permanent: 1, needsRebuild: 1, introStageId: 600802, color: '#b59cff' },
      { id: 1012, code: 'board', name: '守夜悬赏板', title: '远征契约', zone: 3, posX: 398, posY: 228, panelId: 'board', permanent: 1, needsRebuild: 1, introStageId: 600705, color: '#f2cb78' }
    ]
  },
  {
    name: 'npc_unlock',
    columns: [
      { zh: '解锁ID', en: 'id', type: 'int*', note: '【作用】与 npc_base.id 对应的解锁配置主键' },
      { zh: '目标NPC', en: 'npcId', type: 'ref<npc_base>*', note: '【作用】外键引用 npc_base.id' },
      { zh: '所属阶段', en: 'phase', type: 'enum*', note: '【作用】五阶段解锁节奏\n【枚举说明】\n0 = 阶段0 序章\n1 = 阶段1 立足求生\n2 = 阶段2 职业与战备\n3 = 阶段3 刷宝与收藏\n4 = 阶段4 终局与惊喜' },
      { zh: '前置NPC', en: 'prereqNpcIds', type: 'ref<npc_base>[]', note: '【作用】需先修复的前置NPC ID列表，导表自动做DAG无环校验' },
      { zh: '附加条件类型', en: 'condType', type: 'string', note: '【作用】none / storyS4 / lvOrElite / herbCount / bossOrRune / relicCount / bestiaryCount / bossKills / clears' },
      { zh: '附加条件数值', en: 'condVal', type: 'int', note: '【作用】对应 condType 的阈值' },
      { zh: '条件说明', en: 'condHint', type: 'string*', note: '【作用】未点亮废墟时给玩家的直观解锁提示' }
    ],
    rows: [
      { id: 1001, npcId: 1001, phase: 0, prereqNpcIds: '', condType: 'none', condVal: 0, condHint: '开局默认在场' },
      { id: 1002, npcId: 1002, phase: 1, prereqNpcIds: '1001', condType: 'storyS4', condVal: 1, condHint: '完成首次出征侦察后点亮废墟' },
      { id: 1003, npcId: 1003, phase: 1, prereqNpcIds: '1002', condType: 'none', condVal: 0, condHint: '修复「行商货棚」后点亮' },
      { id: 1004, npcId: 1004, phase: 1, prereqNpcIds: '1002', condType: 'none', condVal: 0, condHint: '修复「行商货棚」后点亮' },
      { id: 1005, npcId: 1005, phase: 2, prereqNpcIds: '1004', condType: 'lvOrElite', condVal: 3, condHint: '修复铁匠铺，且达到 Lv.3 或击败过精英/首领' },
      { id: 1006, npcId: 1006, phase: 2, prereqNpcIds: '1002', condType: 'herbCount', condVal: 2, condHint: '修复商铺，且持有或累计获得 ≥2 份血棘草/草药材料' },
      { id: 1012, npcId: 1012, phase: 2, prereqNpcIds: '1002,1005', condType: 'none', condVal: 0, condHint: '修复商铺与演武传道堂后点亮' },
      { id: 1007, npcId: 1007, phase: 3, prereqNpcIds: '1004', condType: 'bossOrRune', condVal: 1, condHint: '修复铁匠铺，且击败 ≥1 位首领或拥有任意符文' },
      { id: 1008, npcId: 1008, phase: 3, prereqNpcIds: '1003', condType: 'relicCount', condVal: 2, condHint: '修复守夜库房，且累计发现/持有 ≥2 件收藏品' },
      { id: 1009, npcId: 1009, phase: 3, prereqNpcIds: '1008', condType: 'bestiaryCount', condVal: 8, condHint: '修复古物珍藏阁，且怪物图鉴记录 ≥8 种魔物' },
      { id: 1010, npcId: 1010, phase: 4, prereqNpcIds: '1002', condType: 'bossKills', condVal: 2, condHint: '修复商铺且累计击败 ≥2 位首领后概率现身西街暗角' },
      { id: 1011, npcId: 1011, phase: 4, prereqNpcIds: '1007', condType: 'clears', condVal: 1, condHint: '修复秘法刻纹台，且完整通关首夜（击败4首领）' }
    ]
  },
  {
    name: 'npc_rebuild',
    columns: [
      { zh: '修复ID', en: 'id', type: 'int*', note: '【作用】与 npc_base.id 对应的修复配置主键' },
      { zh: '目标NPC', en: 'npcId', type: 'ref<npc_base>*', note: '【作用】外键引用 npc_base.id' },
      { zh: '废墟名称', en: 'ruinName', type: 'string*', note: '【作用】未修复前场景头顶与面板名称' },
      { zh: '建筑全称', en: 'builtName', type: 'string*', note: '【作用】修复完成后的建筑名称' },
      { zh: '所需材料', en: 'mats', type: 'int*', note: '【作用】基础锻造材料总需求件数（支持分批投入）' },
      { zh: '所需淬火石', en: 'dust', type: 'int*', note: '【作用】淬火石总需求件数' },
      { zh: '所需金币', en: 'gold', type: 'int*', note: '【作用】金币总需求数量' },
      { zh: '修复提示', en: 'desc', type: 'string*', note: '【作用】废墟工地说明文本' }
    ],
    rows: [
      { id: 1002, npcId: 1002, ruinName: '坍塌货棚', builtName: '行商货棚', mats: 2, dust: 0, gold: 30, desc: '修复后商人·绫入驻，开放出售战利品、常备卷轴与行囊扩容。' },
      { id: 1003, npcId: 1003, ruinName: '塌陷地窖', builtName: '守夜库房', mats: 4, dust: 0, gold: 50, desc: '修复后库房总管·巴顿入驻，开放安全仓库与保险匣升级。' },
      { id: 1004, npcId: 1004, ruinName: '熄灭锻炉', builtName: '铁山锻炉', mats: 5, dust: 2, gold: 70, desc: '修复后铁匠·铁山入驻，开放图纸打造、淬火强化与批量拆解。' },
      { id: 1005, npcId: 1005, ruinName: '荒废校场', builtName: '演武传道堂', mats: 6, dust: 3, gold: 90, desc: '修复后宗师·格雷入驻，开放职业誓约、主动技能研习、星盘与木桩演武。' },
      { id: 1006, npcId: 1006, ruinName: '碎裂药坊', builtName: '血棘炼金台', mats: 6, dust: 0, gold: 80, desc: '修复后炼金师·薇拉入驻，开放战前药剂定向酿造、血瓶副效与素材嬗变。' },
      { id: 1012, npcId: 1012, ruinName: '倾倒木牌', builtName: '守夜悬赏板', mats: 4, dust: 0, gold: 50, desc: '修复后开放每日远征悬赏契约，提供额外赏金与淬火石来源。' },
      { id: 1007, npcId: 1007, ruinName: '残损符阵', builtName: '秘法刻纹台', mats: 8, dust: 4, gold: 130, desc: '修复后刻纹师·卢恩入驻，开放符文镶嵌/三合一升品、词缀洗练与晶核升阶。' },
      { id: 1008, npcId: 1008, ruinName: '尘封阁楼', builtName: '古物珍藏阁', mats: 8, dust: 0, gold: 120, desc: '修复后古物商·墨尘入驻，开放收藏品以物易物兑换图纸、神装与残卷。' },
      { id: 1009, npcId: 1009, ruinName: '散落书库', builtName: '守夜档案馆', mats: 6, dust: 0, gold: 100, desc: '修复后史官·艾琳入驻，统管珍藏馆/成就/图鉴/档案并开启魔物生态研读。' },
      { id: 1011, npcId: 1011, ruinName: '崩塌星台', builtName: '星穹观象台', mats: 10, dust: 5, gold: 200, desc: '修复后占星师·瑟琳入驻，指引终局模式并开启战前星象求签。' }
    ]
  },
  {
    name: 'npc_gift',
    columns: [
      { zh: '赠礼ID', en: 'id', type: 'int*', note: '【作用】与 npc_base.id 对应的入驻赠礼主键' },
      { zh: '目标NPC', en: 'npcId', type: 'ref<npc_base>*', note: '【作用】外键引用 npc_base.id' },
      { zh: '赠礼物品JSON', en: 'giftJson', type: 'json', note: '【作用】物品列表 [{key,grade,count}]，落成瞬间自动发放' },
      { zh: '赠礼说明', en: 'giftDesc', type: 'string*', note: '【作用】落成飘字显示的赠礼摘要' }
    ],
    rows: [
      { id: 1002, npcId: 1002, giftJson: JSON.stringify([{ key: 'home', grade: 0, count: 2 }, { key: 'bottle', grade: 0, count: 1 }]), giftDesc: '回城卷轴 ×2 + 血瓶 ×1' },
      { id: 1004, npcId: 1004, giftJson: JSON.stringify([{ key: 'bp_sabre', grade: 1, count: 1 }, { key: 'dust', grade: 0, count: 2 }]), giftDesc: '精良弯刀图纸 ×1 + 淬火石 ×2' },
      { id: 1006, npcId: 1006, giftJson: JSON.stringify([{ key: 'furyPot', grade: 0, count: 1 }, { key: 'ironBalm', grade: 0, count: 1 }]), giftDesc: '狂怒药剂 ×1 + 铁壁药膏 ×1' },
      { id: 1007, npcId: 1007, giftJson: JSON.stringify([{ key: 'runeEmber', grade: 2, count: 1 }]), giftDesc: '赤焰符文 ×1' }
    ]
  }
]);

// 3. camp.xlsx
await writeStyledWorkbook(resolve(TABLES, 'camp.xlsx'), [
  {
    name: 'camp_building',
    columns: [
      { zh: '设施ID', en: 'id', type: 'int*', note: '【作用】营地5大进阶设施主键（2001~2005）' },
      { zh: '设施句柄', en: 'code', type: 'string*', note: '【作用】对应 camp 对象键名' },
      { zh: '设施名称', en: 'name', type: 'string*', note: '【作用】界面显示名称' },
      { zh: '图标', en: 'icon', type: 'string*', note: '【作用】徽记图标' },
      { zh: '定位标签', en: 'tag', type: 'string*', note: '【作用】短标签' },
      { zh: '描述', en: 'desc', type: 'string*', note: '【作用】建筑说明' },
      { zh: '各阶效果', en: 'fxList', type: 'string[]*', note: '【作用】Lv.1~Lv.5 效果描述，用 | 分隔' }
    ],
    rows: [
      { id: 2001, code: 'bonfire', name: '余烬篝火', icon: '🔥', tag: '全属性与经验', desc: '重燃营地圣火，永久增强守夜骑士体魄、攻击与远征经验获取。', fxList: '生命 +10 · 攻击 +3% · 经验 +5%|生命 +22 · 攻击 +6% · 经验 +10%|生命 +36 · 攻击 +9% · 经验 +16%|生命 +52 · 攻击 +12% · 经验 +22%|生命 +72 · 攻击 +16% · 经验 +30%' },
      { id: 2002, code: 'forge', name: '守夜锻炉', icon: '⚒', tag: '铁匠折扣与品质', desc: '扩建高温熔炉，降低铁匠与刻纹师金币消耗，并提升高品打造率。', fxList: '铁匠金币 -5% · 高品打造 +4%|铁匠金币 -10% · 高品打造 +8%|铁匠金币 -15% · 高品打造 +12%|铁匠金币 -20% · 高品打造 +16%|铁匠金币 -25% · 高品打造 +20%' },
      { id: 2003, code: 'alchemy', name: '炼金工坊', icon: '⚗', tag: '血瓶与开局护盾', desc: '研配守夜灵药，提升血瓶疗效、解锁更多血瓶副效与开局护盾。', fxList: '血瓶疗效 +6%|血瓶疗效 +12% · 血瓶上限 +1|血瓶疗效 +18% · 血瓶上限 +1 · 开局 12% 护盾|血瓶疗效 +24% · 血瓶上限 +2 · 开局 18% 护盾|血瓶疗效 +32% · 血瓶上限 +2 · 开局 25% 护盾' },
      { id: 2004, code: 'watchtower', name: '瞭望哨塔', icon: '🗼', tag: '搜索、视野与掉率', desc: '架设守夜明灯，加快开箱搜尸速度、扩大无光视野与幸运值；3/5 级自动标出首领。', fxList: '搜索 +10% · 照明 +12 · 掉率 +4%|搜索 +20% · 照明 +24 · 掉率 +8%|搜索 +30% · 照明 +38 · 掉率 +12% · 开局标出 1 位首领|搜索 +40% · 照明 +52 · 掉率 +16% · 开局标出 1 位首领|搜索 +55% · 照明 +70 · 掉率 +22% · 开局标出 2 位首领' },
      { id: 2005, code: 'abyssAltar', name: '深渊祭坛', icon: '✦', tag: '无尽深渊专属', desc: '铭刻深渊契印，在无尽深渊爬塔中提供攻防增幅、层间回血与奖池倍率加成。', fxList: '深渊攻击 +5% · 减伤 +3% · 奖池 +10% · 层回血 +6%|深渊攻击 +10% · 减伤 +6% · 奖池 +20% · 层回血 +12%|深渊攻击 +16% · 减伤 +9% · 奖池 +32% · 层回血 +18%|深渊攻击 +22% · 减伤 +12% · 奖池 +45% · 层回血 +25%|深渊攻击 +30% · 减伤 +16% · 奖池 +60% · 层回血 +35%' }
    ]
  },
  {
    name: 'camp_level',
    columns: [
      { zh: '等级ID', en: 'id', type: 'int*', note: '【作用】营地升级档位主键（2011~2015对应Lv.1~Lv.5）' },
      { zh: '目标等级', en: 'level', type: 'int*', note: '【作用】升级后的目标等级（1~5）' },
      { zh: '消耗金币', en: 'gold', type: 'int*', note: '【作用】所需金币' },
      { zh: '消耗材料', en: 'mats', type: 'int*', note: '【作用】所需基础材料件数' },
      { zh: '消耗淬火石', en: 'dust', type: 'int*', note: '【作用】所需淬火石件数' },
      { zh: '消耗晶核键', en: 'core', type: 'string', note: '【作用】erodeCore / nightCore，留空无需晶核' },
      { zh: '消耗晶核数', en: 'coreN', type: 'int', note: '【作用】所需晶核数量' }
    ],
    rows: [
      { id: 2011, level: 1, gold: 88, mats: 3, dust: 0, core: '', coreN: 0 },
      { id: 2012, level: 2, gold: 198, mats: 5, dust: 2, core: '', coreN: 0 },
      { id: 2013, level: 3, gold: 374, mats: 8, dust: 4, core: '', coreN: 0 },
      { id: 2014, level: 4, gold: 616, mats: 12, dust: 6, core: 'erodeCore', coreN: 1 },
      { id: 2015, level: 5, gold: 990, mats: 18, dust: 10, core: 'nightCore', coreN: 2 }
    ]
  },
  {
    name: 'alchemy_recipe',
    columns: [
      { zh: '配方ID', en: 'id', type: 'int*', note: '【作用】炼金配方5位整型主键（32001起）' },
      { zh: '配方句柄', en: 'code', type: 'string*', note: '【作用】配方唯一代码' },
      { zh: '配方名称', en: 'name', type: 'string*', note: '【作用】界面显示名称' },
      { zh: '类别', en: 'category', type: 'enum*', note: '【作用】配方分类\n【枚举说明】\n1 = 战前战术药剂\n2 = 素材嬗变升级' },
      { zh: '产出物品键', en: 'outKey', type: 'string*', note: '【作用】产出物品 catalog key' },
      { zh: '产出品质', en: 'outGrade', type: 'int*', note: '【作用】0白 1蓝 2紫 3金 4红' },
      { zh: '产出数量', en: 'outCount', type: 'int*', note: '【作用】每次酿造/嬗变产出件数' },
      { zh: '需材料数', en: 'needMats', type: 'int*', note: '【作用】消耗基础锻造材料数量' },
      { zh: '需材料最低品', en: 'minMatGrade', type: 'int*', note: '【作用】消耗材料的最低品质要求（0~3）' },
      { zh: '需金币', en: 'gold', type: 'int*', note: '【作用】基础金币消耗' },
      { zh: '效果说明', en: 'desc', type: 'string*', note: '【作用】配方说明文案' }
    ],
    rows: [
      { id: 32001, code: 'brew_fury', name: '酿造 · 狂怒药剂', category: 1, outKey: 'furyPot', outGrade: 0, outCount: 1, needMats: 2, minMatGrade: 0, gold: 24, desc: '30 秒内攻击力提升 +25%，爆发斩首利器。' },
      { id: 32002, code: 'brew_iron', name: '酿造 · 铁壁药膏', category: 1, outKey: 'ironBalm', outGrade: 0, outCount: 1, needMats: 2, minMatGrade: 0, gold: 24, desc: '30 秒内减伤提升 +15%，高难首领保命首选。' },
      { id: 32003, code: 'brew_whet', name: '酿造 · 附魔磨刀石', category: 1, outKey: 'whetstone', outGrade: 0, outCount: 1, needMats: 2, minMatGrade: 0, gold: 28, desc: '35 秒内轻重击附带灼烧并额外 +15% 火焰伤害。' },
      { id: 32004, code: 'brew_compass', name: '酿造 · 探秘罗盘', category: 1, outKey: 'compassScroll', outGrade: 0, outCount: 1, needMats: 2, minMatGrade: 0, gold: 22, desc: '立即揭开迷雾并标出最近未搜寻的宝箱或尸骸。' },
      { id: 32009, code: 'tome_plague', name: '蚀毒残卷', category: 1, outKey: 'tomePlague', outGrade: 3, outCount: 1, needMats: 0, minMatGrade: 0, gold: 180, desc: '在营地使用，习得「蚀毒灾阵」或将其提升一阶。' },
      { id: 32005, code: 'trans_dust', name: '嬗变 · 提炼淬火石', category: 2, outKey: 'dust', outGrade: 0, outCount: 2, needMats: 3, minMatGrade: 0, gold: 32, desc: '将 3 件冗余普通材料提炼为 2 枚淬火石。' },
      { id: 32006, code: 'trans_blue', name: '嬗变 · 精良素材', category: 2, outKey: 'ingot', outGrade: 1, outCount: 1, needMats: 3, minMatGrade: 0, gold: 28, desc: '将 3 件普通材料浓缩为 1 件精良（蓝）铸锭。' },
      { id: 32007, code: 'trans_purple', name: '嬗变 · 史诗素材', category: 2, outKey: 'gem', outGrade: 2, outCount: 1, needMats: 3, minMatGrade: 1, gold: 52, desc: '将 3 件精良以上材料嬗变为 1 件史诗（紫）晶石。' },
      { id: 32008, code: 'trans_gold', name: '嬗变 · 传说素材', category: 2, outKey: 'gem', outGrade: 3, outCount: 1, needMats: 3, minMatGrade: 2, gold: 96, desc: '将 3 件史诗以上材料淬炼为 1 件传说（金）晶石。' }
    ]
  },
  {
    name: 'potion_mod',
    columns: [
      { zh: '副效ID', en: 'id', type: 'int*', note: '【作用】血瓶副效5位整型主键（32101起）' },
      { zh: '副效句柄', en: 'code', type: 'string*', note: '【作用】唯一标识，存入 services.potionMod' },
      { zh: '副效名称', en: 'name', type: 'string*', note: '【作用】显示名称' },
      { zh: '需炼金工坊等级', en: 'reqAlchemyLv', type: 'int*', note: '【作用】所需营地炼金工坊等级（0=解锁炼金师即开放）' },
      { zh: '调制费', en: 'gold', type: 'int*', note: '【作用】切换该副效的金币消耗' },
      { zh: '副效说明', en: 'desc', type: 'string*', note: '【作用】喝下血瓶时触发的附加战斗效果' }
    ],
    rows: [
      { id: 32101, code: 'ward', name: '余烬护盾剂', reqAlchemyLv: 0, gold: 20, desc: '饮用血瓶后额外获得 14% 最大生命的护盾（持续 6 秒）。' },
      { id: 32102, code: 'haste', name: '疾风回耐剂', reqAlchemyLv: 1, gold: 25, desc: '饮用血瓶瞬间回复 45 耐力，并在 6 秒内移速 +16%。' },
      { id: 32103, code: 'fury', name: '血棘狂涌剂', reqAlchemyLv: 2, gold: 30, desc: '饮用血瓶后 8 秒内攻击力与奥术伤害 +15%。' },
      { id: 32104, code: 'cleanse', name: '圣灰净血剂', reqAlchemyLv: 3, gold: 35, desc: '饮用血瓶立即清除负面状态，并在 4 秒内所受伤害降低 20%。' }
    ]
  },
  {
    name: 'divination_pool',
    columns: [
      { zh: '签文ID', en: 'id', type: 'int*', note: '【作用】星象占卜签文5位主键（32201起）' },
      { zh: '签文句柄', en: 'code', type: 'string*', note: '【作用】唯一标识' },
      { zh: '星象签名', en: 'name', type: 'string*', note: '【作用】占卜签文标题' },
      { zh: '属性键', en: 'statKey', type: 'string*', note: '【作用】power / armor / crit / luck / gold / cd' },
      { zh: '增益数值', en: 'val', type: 'float*', note: '【作用】单局生效的小型正向增益倍率' },
      { zh: '签文说明', en: 'desc', type: 'string*', note: '【作用】单局生效效果描述' }
    ],
    rows: [
      { id: 32201, code: 'star_blade', name: '赤星悬剑 · 锋锐吉兆', statKey: 'power', val: 0.08, desc: '本次远征/深渊攻击力 +8%。' },
      { id: 32202, code: 'star_bastion', name: '玄盾镇夜 · 固守吉兆', statKey: 'armor', val: 0.07, desc: '本次远征/深渊减伤 +7%。' },
      { id: 32203, code: 'star_eye', name: '银月窥隙 · 会心吉兆', statKey: 'crit', val: 0.07, desc: '本次远征/深渊暴击率 +7%。' },
      { id: 32204, code: 'star_treasure', name: '彗尾落宝 · 寻秘吉兆', statKey: 'luck', val: 0.14, desc: '本次远征/深渊寻宝率与高品质掉落权重 +14%。' },
      { id: 32205, code: 'star_coin', name: '金秤照途 · 丰饶吉兆', statKey: 'gold', val: 0.18, desc: '下次九境远征露天拾金 +18%，只在九境消耗。' },
      { id: 32206, code: 'star_flow', name: '星河流转 · 灵动吉兆', statKey: 'cd', val: 0.08, desc: '本次远征/深渊技能冷却缩减 −8%。' }
    ]
  },
  {
    name: 'raven_offer',
    columns: [
      { zh: '商品ID', en: 'id', type: 'int*', note: '【作用】鸦羽盲盒商品主键（32301起）' },
      { zh: '句柄', en: 'code', type: 'string*', note: '【作用】商品唯一代码' },
      { zh: '名称', en: 'name', type: 'string*', note: '【作用】盲盒/禁忌物显示名称' },
      { zh: '类型', en: 'kind', type: 'enum*', note: '【作用】商品类型\n【枚举说明】\n1 = 未鉴定装备盲盒\n2 = 神秘符文盲盒\n3 = 禁忌秘药（高风险高收益）' },
      { zh: '基础价格', en: 'gold', type: 'int*', note: '【作用】金币售价（首次现身自动享半价优惠）' },
      { zh: '保底品质', en: 'minGrade', type: 'int*', note: '【作用】0白 1蓝 2紫 3金 4红' },
      { zh: '说明', en: 'desc', type: 'string*', note: '【作用】界面描述文案' }
    ],
    rows: [
      { id: 32301, code: 'box_weapon', name: '蒙尘兵匣（随机武器）', kind: 1, gold: 135, minGrade: 2, desc: '至少开出史诗（紫）武器，高概率出传说（金）乃至神话（红）！' },
      { id: 32302, code: 'box_armor', name: '旧日甲囊（随机防具/饰品）', kind: 1, gold: 120, minGrade: 2, desc: '至少开出史诗（紫）上衣/头盔/战靴/护手/饰品，可出暗金与套装。' },
      { id: 32303, code: 'box_rune', name: '封蜡符筒（高阶符文）', kind: 2, gold: 110, minGrade: 2, desc: '随机开出 1 枚史诗至神话阶符文，有机会直接开出「蚀月符文」。' },
      { id: 32304, code: 'box_relic', name: '黑市秘匣（古物藏品）', kind: 1, gold: 150, minGrade: 2, desc: '随机开出 1 件史诗至神话阶收藏品，助你冲击珍藏馆与高阶扩仓！' },
      { id: 32305, code: 'taboo_blood', name: '猩红禁忌药瓶', kind: 3, gold: 85, minGrade: 3, desc: '下局攻击 +18%、搜索速度 +20%，生命上限临时 −12%。' }
    ]
  }
]);

// 4. growth.xlsx — JSON cells stay editable and export as typed objects.
// Blessing percentages use percentage points, other rates use unit fractions.
function growthSheet(name, schema, data) {
  const columns = schema.map(([en, zh, type]) => ({
    en, zh, type, note: type === 'enum*' ? (en === 'branch' ? '1=铭文A\n2=铭文B' : '2=奥术\n3=持续\n4=追加') : name + '.' + en + (type === 'json*' ? ' · JSON' : '')
  }));
  const rows = data.map(row => Object.fromEntries(columns.map(({en, type}) =>
    [en, type === 'json*' ? JSON.stringify(row[en]) : row[en]])));
  return {name, columns, rows};
}

await writeStyledWorkbook(resolve(TABLES, 'growth.xlsx'), [
  growthSheet('class_oath', [
    ["id","编号","int*"],
    ["code","句柄","string*"],
    ["name","名称","string*"],
    ["role","定位","string*"],
    ["color","光色","string*"],
    ["trackColor","赛道","string*"],
    ["weaponHint","推荐武器","string*"],
    ["unlockRule","解锁条件","string*"],
    ["t1Name","阶名1","string*"],
    ["t1Desc","说明1","string*"],
    ["t1Json","参数1","json*"],
    ["t2Name","阶名2","string*"],
    ["t2Desc","说明2","string*"],
    ["t2Json","参数2","json*"],
    ["t3Name","阶名3","string*"],
    ["t3Desc","说明3","string*"],
    ["t3Json","参数3","json*"]
  ], [
    {"id":3001,"name":"见切裁决者","code":"duelist","role":"完美格挡 + 极限闪避 + 武器防守/闪避派生技","color":"#58f0d0","trackColor":"extra","weaponHint":"长剑 / 太刀","unlockRule":"首杀首领或达到 10 级","t1Name":"初誓","t1Desc":"完美格挡与极限闪避的判定窗口同时放宽 +0.08s；触发任意完美格挡或极限闪避后，立即回复 14 点耐力，且 3s 内下一次武器派生技伤害 +35%、追加伤害 +25%。","t1Json":{"window":0.08,"st":14,"time":3,"derive":0.35,"extra":0.25},"t2Name":"进阶（双防词条转输出）","t2Desc":"每 1 点「招架回耐」与每 1%「闪避减耗」同时转化为反击增幅——完美格挡弹反波与闪避触发的追加伤害额外 +2.5% / 点 或 +1.5% / %；所有防守/闪避派生技触发窗口额外延长 +0.4s。","t2Json":{"parry":0.025,"dodge":1.5,"window":0.4},"t3Name":"终誓","t3Desc":"每次成功触发完美格挡或极限闪避，直接向攻击者反击一道必暴的 「裁决断空斩」（140% 攻击力独立 ④ 追加伤害，不递归），并缩短全部 Q/E/R 技能冷却 1.0s（1.5s 内置间隔）。","t3Json":{"mul":1.4,"refund":1,"cd":1.5}},
    {"id":3002,"name":"破阵重卫","code":"vanguard","role":"重击 + 蓄力 + 霸体削韧 + 护盾 + 破防","color":"#ffd978","trackColor":"weapon","weaponHint":"巨斧 / 丧钟巨锤","unlockRule":"首杀首领或达到 10 级","t1Name":"初誓","t1Desc":"减伤 +6%，重击与蓄力动作自带轻霸体（免疫非首领打断）且蓄力速度 +18%；对目标施加「破防」时额外附带 +5% 破防值。","t1Json":{"armor":0.06,"charge":0.18,"shred":0.05},"t2Name":"进阶（攻击转盾 + 破防突破）","t2Desc":"每 100 点总攻击力转化为 +2% 最大生命护盾增益；突破常规破防下限——你施加的破防可将目标减伤扣至 -20%（转为最高 +20% 全源易伤！）。","t2Json":{"shieldPerPower":0.0002,"floor":-0.2},"t3Name":"终誓","t3Desc":"持有护盾期间全伤害 +20%；蓄满重击或击破精英/首领韧性条时，按 攻击力 × 1.2 + 当前护盾 × 1.5 引发范围 「破阵震荡」（追加伤），并立即刷新自身 18% 最大生命圣盾（6s 间隔）。","t3Json":{"amp":0.2,"mul":1.2,"shieldMul":1.5,"shield":0.18,"cd":6}},
    {"id":3003,"name":"暴风连刃","code":"tempest","role":"连击动量（Combo）+ 攻速 + 溢出双暴 + 移速","color":"#76edff","trackColor":"extra","weaponHint":"弯刀 / 双持左轮","unlockRule":"修复传道堂任选，或首杀新首领后免费领悟","t1Name":"初誓","t1Desc":"攻速 +10%、暴击率 +8%、移动速度 +6%；连续命中维持「连击动量」（上限 15 层，断击 3.5s 衰减），每层提供 +1.5% 武器伤害与 +2% 暴击伤害。","t1Json":{"speed":0.1,"crit":0.08,"move":0.06,"cap":15,"life":3.5,"weapon":0.015,"critDmg":0.02},"t2Name":"进阶（双暴触发引擎）","t2Desc":"超过 85% 的溢出暴击率按 1 : 2 转化为暴击伤害；每累计触发 4 次暴击，自动向目标劈落一道 「疾风雷刃」（95% 攻击力独立 ④ 追加伤害，不递归，0.4s 内置冷却）。","t2Json":{"threshold":0.85,"conversion":2,"count":4,"mul":0.95,"cd":0.4},"t3Name":"终誓","t3Desc":"保持满层连击时，自身额外移动速度按 100% 额外转化为暴击伤害；所有单发 穿透 招式及枪尖/远端优势区暴击时额外返还 8 点耐力。","t3Json":{"move":1,"st":8}},
    {"id":3004,"name":"血契战狂","code":"berserker","role":"卖血技能 + 残血高风险 + 过量吸血续航","color":"#ff645c","trackColor":"weapon","weaponHint":"巨斧 / 噬月链镰","unlockRule":"修复传道堂任选，或首杀新首领后免费领悟","t1Name":"初誓","t1Desc":"攻击力 +10%、吸血 +4%；生命每损失 1%，攻击力额外 +0.35%、攻速 +0.22%（80% 损血封顶）；重击命中额外回复 4% 最大生命。","t1Json":{"atk":0.1,"leech":0.04,"loss":0.8,"power":0.35,"speed":0.22,"heal":0.04},"t2Name":"进阶（攻击力% 绝对霸权）","t2Desc":"所有装备、符文与祝福提供的 攻击力% 词条效果额外放大 1.35×；释放耗血技能或单次承受 ≥12% 生命伤害时进入 4s 霸体狂怒（减伤 15%）。","t2Json":{"factor":1.35,"threshold":0.12,"time":4,"armor":0.15},"t3Name":"终誓","t3Desc":"溢出生命上限的治疗与吸血 100% 充能为「血池护盾」（上限 35% 最大生命），下一次重击消耗血池护盾附加等额血爆追加伤；受到致命伤时锁 1 血触发 4s 不灭狂暴（每局一次）。","t3Json":{"cap":0.35,"life":4,"uses":1}},
    {"id":3005,"name":"星穹织法者","code":"arcanist","role":"Q/E/R 三槽技能循环 + 极限冷却 + 元素反应","color":"#b594ff","trackColor":"arcane","weaponHint":"星蚀权杖 / 魔能剑","unlockRule":"首杀首领或达到 10 级","t1Name":"初誓","t1Desc":"奥术伤害 +18%、冷却缩减 +10%；普攻命中缩短当前最长冷却 Q/E/R 技能 0.35s。","t1Json":{"magic":0.18,"cd":0.1,"refund":0.35},"t2Name":"进阶（三槽连携）","t2Desc":"连续释放不同槽位的主动技能（如 Q → E → R）触发 「星轨连携」——每次连携使下一个主动技能奥术伤害 +22% 并缩短其余两个技能剩余冷却 1.2s。","t2Json":{"amp":0.22,"refund":1.2},"t3Name":"终誓（突破冷却上限）","t3Desc":"冷却缩减常规上限由 64% 放宽至 72%；施放 R 槽大招后 5s 内进入「奥术过载」，Q/E 冷却减半，且每次施法自动追射 2 道追踪秘法星矢（每道 75% ② 奥术伤害）。","t3Json":{"cap":0.72,"life":5,"cd":0.5,"count":2,"mul":0.75}},
    {"id":3006,"name":"灾厄瘟疫使","code":"blight","role":"流血/燃烧/剧毒/感电/霜冻 + 持续 DOT + 引爆传染","color":"#68e88a","trackColor":"dot","weaponHint":"双匕 / 吸能咒书","unlockRule":"修复炼金台且累计击杀 30 名异常敌人","t1Name":"初誓","t1Desc":"持续伤害（DOT）+22%，流血/燃烧/剧毒/感电/霜冻持续时间延长 +30%；目标每多携带 1 种不同异常状态，承受的全伤害额外 +8%（上限 +32%）。","t1Json":{"dot":0.22,"duration":0.3,"amp":0.08,"cap":0.32},"t2Name":"进阶（瘟疫传染与催化）","t2Desc":"携带 DOT 的敌人死亡时，将剩余全部异常层数与 65% 剩余时间自动传染给 140px 内至多 3 名敌人；任意提前引爆 DOT 的技能/招式（如蚀毒灾阵、血祭引爆、旋刃 B）额外多结算 1 跳爆发。 持续伤害以面板暴击率的 50% 判定 1.5× 暴击。","t2Json":{"carry":0.65,"r":140,"count":3,"ticks":1,"crit":0.5,"critDmg":1.5},"t3Name":"终誓（解锁 DOT 暴击！）","t3Desc":"目标每累计承受 6 跳 DOT 自动炸出一次腐朽波（追加伤）并回复主角 2% 最大生命。","t3Json":{"ticks":6,"heal":0.02}},
    {"id":3007,"name":"唤灵统御者","code":"summoner","role":"多单位召唤与分身（飞剑/触手/浮游/镜影/影分身）","color":"#7ce4ff","trackColor":"arcane","weaponHint":"魔能剑 / 吸能咒书","unlockRule":"解锁魔能剑、吸能咒书、镜影协奏或星陨剑阵之一","t1Name":"初誓","t1Desc":"所有召唤物与分身（魔能飞剑、深渊触手、深渊浮游怪、镜影残影、影分身、星陨剑阵、假身）伤害 +20%、持续时间 +25%；兜底通用召唤：每累计命中 4 次，自动召唤 1 道「星灵战魂」自动索敌穿刺（80% ② 奥术伤害），确保手持任意武器均可构筑召唤流。","t1Json":{"amp":0.2,"duration":0.25,"count":4,"mul":0.8},"t2Name":"进阶（双向充能）","t2Desc":"场上每存在 1 个友方召唤物/残影，主角全伤害 +4%、减伤 +2%（上限 6 层）；主角的攻速与冷却缩减同步按 50% 额外加成全部召唤物的攻击频率。","t2Json":{"amp":0.04,"armor":0.02,"cap":6,"inherit":0.5},"t3Name":"终誓（召唤扩容）","t3Desc":"所有召唤物上限 +1（魔能剑 3/6 → 4/7、吸能咒书 3触手+3浮游 → 4+4、镜影协奏多 1 道残影）；任意召唤物消失或被引爆时，为场上其余召唤物延长 2s 持续并回复主角 6 点耐力。","t3Json":{"limit":1,"extend":2,"st":6}},
    {"id":3008,"name":"秘境炼金游侠","code":"alchemist","role":"搜打撤独有维度（炼金药剂/血瓶/寻宝率/背包负重）","color":"#ffcf6e","trackColor":"extra","weaponHint":"狩月重弓 / 魔法旋刃","unlockRule":"修复珍藏阁或单局安全带出 800 金战利品","t1Name":"初誓","t1Desc":"寻宝率 +15%、移动速度 +8%、血瓶上限 +1；炼金师战前战术药剂（狂怒/铁壁/附魔）与血瓶副效持续时间延长 +60%。","t1Json":{"luck":0.15,"move":0.08,"potions":1,"duration":0.6},"t2Name":"进阶（打宝装转战力）","t2Desc":"角色寻宝率（playerLuck）按 40% 直接转化为全伤害加成（上限 +45%）；行囊每装满 10 格战利品额外提供 +3% 移速与 +3% 减伤（上限 5 层，鼓励贪包搜打撤！）。","t2Json":{"luck":0.4,"cap":0.45,"slots":10,"move":0.03,"armor":0.03,"limit":5},"t3Name":"终誓（炼金狂潮）","t3Desc":"饮用血瓶瞬间触发 6s「炼金狂潮」（全伤 +25%、攻速 +20%、无视地形减速并向四周撒出随机燃烧/剧毒炼金瓶）；每击败 1 名精英或开启 1 个宝箱有 35% 概率回复 1 瓶血瓶。","t3Json":{"life":6,"amp":0.25,"speed":0.2,"chance":0.35}}
  ]),
  growthSheet('skill_base', [
    ["id","编号","int*"],
    ["code","句柄","string*"],
    ["slot","槽位","string*"],
    ["name","名称","string*"],
    ["tag","标签","string*"],
    ["color","主题色","string*"],
    ["cd","冷却秒","float*"],
    ["mul","倍率","float*"],
    ["radius","半径","int*"],
    ["tomeKey","残卷","string"],
    ["goldUnlock","金币","int*"],
    ["dmgType","伤害类型","enum*"],
    ["unlockTip","获取方式","string*"],
    ["t1","一阶","string*"],
    ["t2","二阶","string*"],
    ["t3","三阶","string*"],
    ["trackColor","赛道","string*"],
    ["triggersEmpower","瞬充","bool*"],
    ["paramsJson","机制参数","json*"]
  ], [
    {"id":10101,"code":"dash","slot":"dash","name":"破空斩","tag":"穿敌瞬充","color":"#5689ff","cd":4.5,"mul":1.35,"radius":122,"tomeKey":"","goldUnlock":0,"dmgType":2,"unlockTip":"初始掌握","t1":"无敌短距穿透突刺（轻量 1.35× 伤，取消武器后摇），穿过任意敌人立即触发 1 次「武器瞬充」","t2":"冷却 -0.5s；触发武器瞬充后 3s 内 武器伤害与攻速 +15%","t3":"穿 ≥2 敌或首领返 30% 冷却并回 15 耐","trackColor":"weapon,extra","triggersEmpower":true,"paramsJson":{"cd":0.5,"time":3,"amp":0.15,"refund":0.3,"st":15}},
    {"id":10102,"code":"shadowStep","slot":"dash","name":"影步回旋","tag":"绕后暴击","color":"#4ee8c8","cd":3.8,"mul":1.45,"radius":165,"tomeKey":"","goldUnlock":0,"dmgType":2,"unlockTip":"天赋「锋刃」累计投入 ≥ 6 点自动领悟","t1":"瞬移敌背使其短暂僵直（轻量 1.45× 伤），3s 内对该目标 暴击率 +25%、暴伤 +20% 且攻击附流血","t2":"瞬移后 2.5s 移速 +20%，下一次闪避免耗耐","t3":"期间暴击返 35% 冷却，并在原位留 2s 嘲讽影分身（视作召唤物）","trackColor":"weapon,dot","triggersEmpower":false,"paramsJson":{"life":3,"crit":0.25,"critDmg":0.2,"haste":2.5,"move":0.2,"refund":0.35}},
    {"id":10103,"code":"shieldCharge","slot":"dash","name":"铁壁冲锋","tag":"护盾控场","color":"#f5be5b","cd":5.5,"mul":2.3,"radius":115,"tomeKey":"tomeShield","goldUnlock":180,"dmgType":2,"unlockTip":"古物商兑换「铁壁残卷」或营地 180 金习得","t1":"举盾短距冲撞，强行打断精英/首领蓄力红光，获 15% 最大生命护盾（4s）与护盾期霸体","t2":"护盾升至 22%，命中目标施加 4s 12% 破防","t3":"冲锋结束瞬间视为触发 1 次完美招架（自动点亮武器防反派生技与招架类祝福/天赋）","trackColor":"weapon,neutral","triggersEmpower":false,"paramsJson":{"shield":0.15,"up":0.22,"life":4,"shred":0.12}},
    {"id":10104,"code":"backstepTrap","slot":"dash","name":"霜影后撤","tag":"后跃布雷","color":"#9be8ff","cd":4.2,"mul":1.6,"radius":135,"tomeKey":"","goldUnlock":150,"dmgType":4,"unlockTip":"击败任意一位首领自动领悟，或在营地花费 150 金习得","t1":"反方向无敌后跃拉距，原地留暗银冰雷（1.60× 追加伤 + 3s 减速 45% + 10% 破防）","t2":"落地立即回 15 耐，且 3s 内下一次武器/蓄力攻击射程与弹速 +25%","t3":"后跃触发极限闪避时立刻返还 50% 冷却并触发 1 次「武器瞬充」","trackColor":"extra,neutral","triggersEmpower":true,"paramsJson":{"reach":110,"time":0.22,"r":46,"life":1.5,"slow":3,"rate":0.55,"break":0.1,"breakTime":4,"stamina":15,"refund":0.5,"boost":0.25,"window":3}},
    {"id":10201,"code":"wheel","slot":"wheel","name":"焚环","tag":"烈焰附魔","color":"#f43715","cd":7,"mul":2.5,"radius":99,"tomeKey":"","goldUnlock":0,"dmgType":2,"unlockTip":"初始掌握","t1":"击退贴脸敌人并展开 5s 烈焰附魔领域（挂燃烧 + 8% 破防）；期间主角每次武器命中与投射物额外炸出「余烬火花」（0.35× 独立追加伤 + 续燃）","t2":"领域内每次命中回 2 耐，圈内敌人全承伤 +12%","t3":"领域结束发生二次熔炎爆裂（按期间武器命中次数每击 +15% 威力，最高 10 层）","trackColor":"weapon,dot,extra","triggersEmpower":false,"paramsJson":{"life":5,"shred":0.08,"spark":0.35,"st":2,"vuln":0.12,"growth":0.15,"cap":10}},
    {"id":10202,"code":"bloodCleave","slot":"wheel","name":"血月裂地","tag":"血契饮刃","color":"#e82d4c","cd":6.5,"mul":3.4,"radius":112,"tomeKey":"","goldUnlock":0,"dmgType":2,"unlockTip":"「锋刃+守誓」合计 ≥ 14 点，或击败任意 1 位首领领悟","t1":"耗 6% 当前生命（不致死）挥出猩红裂波挂流血，赋予主角 5s 「血契饮刃」：期间全部武器与追加攻击获 +18% 吸血，对 <50% 生命敌人伤 +22%","t2":"血量 <60% 免耗血，且持续期间武器攻速 +18%","t3":"期间溢出治疗 100% 转护盾（5s），并立即强化下一次重击 +25%","trackColor":"weapon,dot","triggersEmpower":false,"paramsJson":{"cost":0.06,"life":5,"leech":0.18,"amp":0.22,"low":0.5,"free":0.6,"speed":0.18,"heavy":0.25}},
    {"id":10203,"code":"thunderChain","slot":"wheel","name":"雷霆锁链","tag":"聚怪感电","color":"#52d2ff","cd":6.8,"mul":2.1,"radius":155,"tomeKey":"","goldUnlock":0,"dmgType":2,"unlockTip":"天赋「星火」累计投入 ≥ 6 点自动领悟","t1":"大范围拉扯聚怪并挂 5s 高压感电（全承伤 +15%）；期间武器每次暴击或重击命中感电目标都会在怪群间弹射电弧（0.55× 追加伤）","t2":"感电目标移速攻速 -20%，电弧连跳 3 敌","t3":"聚拢 ≥3 敌或首领缩短 Q/R 冷却 1.5s 并触发 1 次「武器瞬充」","trackColor":"extra,neutral","triggersEmpower":true,"paramsJson":{"life":5,"amp":0.15,"mul":0.55,"slow":0.2,"chain":3,"refund":1.5}},
    {"id":10204,"code":"plagueNova","slot":"wheel","name":"蚀毒灾阵","tag":"施毒引爆","color":"#85dd6d","cd":7.2,"mul":1.8,"radius":110,"tomeKey":"tomePlague","goldUnlock":0,"dmgType":3,"unlockTip":"修复炼金台后购买「蚀毒残卷」，也可从Ⅱ阶以上首领或古物商处获取","t1":"光标处远程投放 4s 暗蚀法阵挂剧毒，并令目标身上 由武器/祝福叠出的全部 DOT 立即额外结算 2 跳爆发（追加伤）","t2":"阵内敌人减速 30%、承受持续伤害 +20%","t3":"额外引爆增至 3 跳，且每引爆 1 种异常缩短 E 冷却 0.7s","trackColor":"dot,arcane","triggersEmpower":false,"paramsJson":{"reach":180,"life":4,"poison":4,"rate":0.7,"hits":2,"third":3,"refund":0.7,"dot":0.2}},
    {"id":10301,"code":"star","slot":"star","name":"霜星坠","tag":"霜星降临","color":"#485eff","cd":11,"mul":1.4,"radius":85,"tomeKey":"","goldUnlock":0,"dmgType":2,"unlockTip":"初始掌握","t1":"冻结目标区域 1.5s，随后进入 6s 「霜星降临」：期间主角每次 重击 / 蓄力 / 满弦 / 派生技 / 接刃爆弹 命中，都在目标头顶召唤追踪霜星砸落（1.40× 独立 追加伤 + 10% 破防 + 减速）","t2":"霜域内敌人受武器与追加伤害 +18%，霜星半径 +30%","t3":"每召唤 3 颗霜星额外坠落 1 颗巨型寒星（2.40× 追加伤 + 冰冻）","trackColor":"weapon,extra,arcane","triggersEmpower":false,"paramsJson":{"freeze":1.5,"life":6,"mul":1.4,"shred":0.1,"amp":0.18,"radius":0.3,"count":3,"giant":2.4}},
    {"id":10302,"code":"astralBarrage","slot":"star","name":"星陨剑阵","tag":"协战飞剑","color":"#b67aff","cd":12.5,"mul":0.85,"radius":215,"tomeKey":"tomeAstral","goldUnlock":0,"dmgType":2,"unlockTip":"Ⅱ 阶首领掉落或古物商兑换「星陨残卷」习得","t1":"展开 6s 协战飞剑阵（视作召唤物，享召唤加成）：自动发射追踪星剑，且主角每次武器攻击额外同步齐射 1 道星剑（0.65× 奥术/追加）","t2":"每同步命中 4 剑引发 1.20× 范围星爆","t3":"期间暴击缩短 Q/E 冷却 0.3s 并回 3 耐","trackColor":"arcane,extra","triggersEmpower":false,"paramsJson":{"life":6,"interval":0.5,"sync":0.65,"count":4,"mul":1.2,"refund":0.3,"st":3}},
    {"id":10303,"code":"bloodDomain","slot":"star","name":"狂血领域","tag":"血誓超载","color":"#ff3850","cd":15,"mul":2.6,"radius":96,"tomeKey":"tomeBlood","goldUnlock":0,"dmgType":2,"unlockTip":"Ⅱ 阶首领掉落或古物商兑换「狂血残卷」习得","t1":"开启 6s 血誓超载：霸体、攻速 +30%、重击与蓄力前摇 -30%、全伤害 +22%、+8% 吸血","t2":"开启瞬间震退贴脸敌人，域内格挡/闪避耐耗减半","t3":"击杀延长 1s（最多 +3s），每 5 次武器命中获 10% 生命护盾","trackColor":"weapon,extra","triggersEmpower":false,"paramsJson":{"life":6,"speed":0.3,"wind":0.3,"amp":0.22,"leech":0.08,"cost":0.5,"extend":1,"cap":3,"count":5,"shield":0.1}},
    {"id":10304,"code":"mirrorEcho","slot":"star","name":"镜影协奏","tag":"残影复刻","color":"#abfff2","cd":14,"mul":0.45,"radius":0,"tomeKey":"tomeMirror","goldUnlock":0,"dmgType":4,"unlockTip":"Ⅱ阶以上首领掉落或古物商兑换「镜影残卷」习得","t1":"身侧召唤 7s 守夜残影（视作召唤物），100% 同步复刻主角每次轻击、重击、子弹、飞刃、触手与派生技（独立 45% 追加伤，不递归）","t2":"残影攻击继承主角 100% 面板破防，主角移速 +15%","t3":"结束或再次按 R 主动引爆残影（2.40× 追加伤）并回 25 耐","trackColor":"weapon,extra","triggersEmpower":false,"paramsJson":{"life":7,"delay":0.12,"speed":0.15,"burst":2.4,"r":108,"stamina":25}}
  ]),
  growthSheet('skill_glyph', [
    ["id","编号","int*"],
    ["skillId","技能编号","ref<skill_base>*"],
    ["skillCode","技能","string*"],
    ["branch","分支","enum*"],
    ["code","句柄","string*"],
    ["name","名称","string*"],
    ["tag","定位","string*"],
    ["desc","说明","string*"],
    ["paramsJson","参数","json*"]
  ], [
    {"id":10501,"skillId":10101,"skillCode":"dash","branch":1,"code":"windLunge","name":"疾风连瞬","tag":"连段位移","desc":"触发武器瞬充后 2s 内可免费再穿刺 1 次调整身位","paramsJson":{"time":2,"reach":122,"mul":1}},
    {"id":10502,"skillId":10101,"skillCode":"dash","branch":2,"code":"skyWave","name":"贯空星剑","tag":"法系 / 远程","desc":"原地不位移，斩出 240px 2.80× 穿透奥术剑波（仍触发武器瞬充）","paramsJson":{"reach":240,"width":15,"time":0.24,"mul":2.8}},
    {"id":10503,"skillId":10102,"skillCode":"shadowStep","branch":1,"code":"shadowExecute","name":"绝命背刺","tag":"背袭破防","desc":"绕后落地后下一次武器攻击必暴击，并挂 4s 12% 破防","paramsJson":{"break":0.12,"time":4}},
    {"id":10504,"skillId":10102,"skillCode":"shadowStep","branch":2,"code":"shadowBurst","name":"幻影爆破","tag":"追加 / 召唤","desc":"影分身结束自爆造成 1.80× 范围 追加伤 并刷新翻滚冷却","paramsJson":{"mul":1.8,"r":78,"life":2}},
    {"id":10505,"skillId":10103,"skillCode":"shieldCharge","branch":1,"code":"holyRecoil","name":"圣盾反震","tag":"护盾反击","desc":"护盾破碎或结束时，按护盾量 220% 炸出范围 追加反震波","paramsJson":{"ratio":2.2,"r":88}},
    {"id":10506,"skillId":10103,"skillCode":"shieldCharge","branch":2,"code":"mountainWall","name":"镇岳阵地","tag":"重武 / 站桩","desc":"原地震退贴脸怪展开 4s 霸体阵地，阵内免打断且招架回耐 +15","paramsJson":{"life":4,"r":88,"parry":15}},
    {"id":10507,"skillId":10104,"skillCode":"backstepTrap","branch":1,"code":"frostTrail","name":"连环霜雷","tag":"封路控群","desc":"后跃沿途撒下 3 枚小型碎冰雷（各 0.85× 追加伤）封路清群","paramsJson":{"hits":3,"r":34,"mul":0.85}},
    {"id":10508,"skillId":10104,"skillCode":"backstepTrap","branch":2,"code":"sniperStance","name":"狙击架势","tag":"蓄力穿透","desc":"后跃落地 3s 内下一次重击/蓄力速度 +45% 且附带 25% 单发穿透","paramsJson":{"life":3,"speed":0.45,"pierce":0.25}},
    {"id":10509,"skillId":10201,"skillCode":"wheel","branch":1,"code":"magmaRing","name":"炼狱附刃","tag":"近身附魔","desc":"烈焰领域跟随主角移动，余烬火花伤 +50% 且持续伤害 +25%","paramsJson":{"life":5,"dot":0.25,"spark":0.5}},
    {"id":10510,"skillId":10201,"skillCode":"wheel","branch":2,"code":"meteorFire","name":"流星炎爆","tag":"远程奥术","desc":"放弃附魔领域，向光标投掷 3.60× 爆裂火陨并留熔岩地火","paramsJson":{"reach":210,"time":0.28,"mul":3.6}},
    {"id":10511,"skillId":10202,"skillCode":"bloodCleave","branch":1,"code":"bloodFrenzy","name":"嗜血狂袭","tag":"吸血穿透","desc":"血契饮刃吸血提至 26%，且期间重击附带 15% 单发穿透","paramsJson":{"leech":0.26,"pierce":0.15}},
    {"id":10512,"skillId":10202,"skillCode":"bloodCleave","branch":2,"code":"bloodSacrifice","name":"血祭引爆","tag":"流血引爆","desc":"不耗自身生命，直接引爆前方敌人全部流血层数造成巨额 追加伤 并返 25% 冷却","paramsJson":{"refund":0.25}},
    {"id":10513,"skillId":10203,"skillCode":"thunderChain","branch":1,"code":"highVoltage","name":"磁暴囚笼","tag":"聚怪禁锢","desc":"聚拢后在中心留 3s 禁锢雷网防散开，方便重武一锅端","paramsJson":{"life":3}},
    {"id":10514,"skillId":10203,"skillCode":"thunderChain","branch":2,"code":"magneticAnchor","name":"远距磁锚","tag":"远程聚怪","desc":"在光标远处投下雷锚，将周围怪拉向雷锚点而非主角身边","paramsJson":{"reach":210}},
    {"id":10515,"skillId":10204,"skillCode":"plagueNova","branch":1,"code":"plagueSpread","name":"瘟疫蔓延","tag":"持续传染","desc":"阵内敌死延长灾阵 1.5s（最多 +4.5s）并传染 65% 剩余 DOT","paramsJson":{"extension":1.5,"cap":4.5,"carry":0.65}},
    {"id":10516,"skillId":10204,"skillCode":"plagueNova","branch":2,"code":"abyssDrain","name":"深渊汲能","tag":"咒书 / 唤灵","desc":"每跳 DOT 回 1.5% 血与 3 耐，且全部召唤物攻速 +35%、伤 +25%","paramsJson":{"hp":0.015,"stamina":3,"speed":0.35,"amp":0.25}},
    {"id":10517,"skillId":10301,"skillCode":"star","branch":1,"code":"eternalFrost","name":"冰星连坠","tag":"武器 / 派生","desc":"连轻击末段也能召唤霜星，降临态延至 7.5s","paramsJson":{"life":7.5}},
    {"id":10518,"skillId":10301,"skillCode":"star","branch":2,"code":"icePiercer","name":"终焉碎冰陨石","tag":"奥术爆发","desc":"改为单颗超巨型奥术冰陨（6.20× 奥术伤 + 5s 18% 破防）","paramsJson":{"mul":6.2,"break":0.18,"time":5}},
    {"id":10519,"skillId":10302,"skillCode":"astralBarrage","branch":1,"code":"swordDeluge","name":"剑雨共振","tag":"攻速 / 召唤","desc":"同步齐射无上限吃武器攻速，剑阵存续延至 7.5s","paramsJson":{"life":7.5}},
    {"id":10520,"skillId":10302,"skillCode":"astralBarrage","branch":2,"code":"orbitalFlow","name":"万剑天倾","tag":"纯奥术","desc":"压缩为 2.2s 全自动 16 剑奥术核爆，不依赖武器攻速","paramsJson":{"life":2.2,"hits":16}},
    {"id":10521,"skillId":10303,"skillCode":"bloodDomain","branch":1,"code":"immortalGuard","name":"不灭战神","tag":"近战生存","desc":"减伤 +20%，护盾与吸血转化率提升 50%","paramsJson":{"armor":0.2,"ratio":1.5}},
    {"id":10522,"skillId":10303,"skillCode":"bloodDomain","branch":2,"code":"bloodOverload","name":"血誓魔弹","tag":"远程追加","desc":"取消近战震爆，改为全射程攻速 +38%、弹速与 追加伤害 +28%","paramsJson":{"speed":0.38,"amp":0.28}},
    {"id":10523,"skillId":10304,"skillCode":"mirrorEcho","branch":1,"code":"twinEcho","name":"双影齐舞","tag":"双影协战","desc":"持续 4.5s，同时召唤 2 道残影 同步倾泻（每影 38% 倍率）","paramsJson":{"life":4.5,"mul":0.38,"count":2}},
    {"id":10524,"skillId":10304,"skillCode":"mirrorEcho","branch":2,"code":"elementEcho","name":"元素共鸣影","tag":"元素异常","desc":"残影攻击随机附加燃烧/感电/剧毒异常，且暴击伤害额外 +25%","paramsJson":{"crit":0.25}}
  ]),
  growthSheet('blessing_def', [
    ["id","编号","int*"],
    ["code","索引","string*"],
    ["key","句柄","string*"],
    ["name","名称","string*"],
    ["cat","分类","string*"],
    ["track","赛道","string*"],
    ["icon","图标","string*"],
    ["weaponFilter","武器限制","string*"],
    ["tags","标签","string*"],
    ["maxTier","最高阶","int*"],
    ["noRecurse","禁止递归","bool*"],
    ["t1_desc","说明1","string*"],
    ["t1_params","参数1","json*"],
    ["t2_desc","说明2","string*"],
    ["t2_params","参数2","json*"],
    ["t3_desc","说明3","string*"],
    ["t3_params","参数3","json*"],
    ["t4_desc","说明4","string*"],
    ["t4_params","参数4","json*"]
  ], [
    {"id":20001,"key":"power","code":"power","name":"赤锋","cat":"stat","track":"weapon","icon":"heavy","weaponFilter":"all","tags":"weapon","maxTier":4,"noRecurse":true,"t1_desc":"基础攻击力 +6 且 +8%；连续 3 招命中后额外再获 +10% 攻击力（3s 未命中重置）","t1_params":{"flat":6,"pct":8,"combo":10,"time":3},"t2_desc":"+12 且 +15%（连击 +16%）","t2_params":{"flat":12,"pct":15,"combo":16,"time":3},"t3_desc":"+18 且 +22%（连击 +22%）","t3_params":{"flat":18,"pct":22,"combo":22,"time":3},"t4_desc":"+25 且 +30%（连击 +28%，重置宽限延至 5s）","t4_params":{"flat":25,"pct":30,"combo":28,"time":5}},
    {"id":20002,"key":"shred","code":"shred","name":"碎甲重压","cat":"stat","track":"weapon","icon":"heavy","weaponFilter":"all","tags":"weapon","maxTier":4,"noRecurse":true,"t1_desc":"全攻击施加 +6% 破防（4s）；重击命中精英/首领额外增伤 +15%","t1_params":{"shred":6,"amp":15,"stun":0},"t2_desc":"破防 +10%；精英/首领 +25%","t2_params":{"shred":10,"amp":25,"stun":0},"t3_desc":"破防 +14%；精英/首领 +35%","t3_params":{"shred":14,"amp":35,"stun":0},"t4_desc":"破防 +18%；重击命中精英/首领震晕周围杂兵 1s（每击限 1 次）","t4_params":{"shred":18,"amp":35,"stun":1}},
    {"id":20003,"key":"crit","code":"crit","name":"猎隼之眼","cat":"stat","track":"extra","icon":"light","weaponFilter":"all","tags":"extra","maxTier":4,"noRecurse":true,"t1_desc":"暴击率 +12%（上限 95%）","t1_params":{"crit":12,"st":0,"cd":0.5},"t2_desc":"+20%","t2_params":{"crit":20,"st":0,"cd":0.5},"t3_desc":"+28%","t3_params":{"crit":28,"st":0,"cd":0.5},"t4_desc":"+36%（暴击命中额外回复 3 耐力，0.5s 间隔）","t4_params":{"crit":36,"st":3,"cd":0.5}},
    {"id":20004,"key":"critDmg","code":"critDmg","name":"裂空锐芒","cat":"stat","track":"extra","icon":"bolt","weaponFilter":"all","tags":"extra","maxTier":4,"noRecurse":true,"t1_desc":"暴击伤害 +24%","t1_params":{"amp":24,"vuln":0,"time":2},"t2_desc":"+44%","t2_params":{"amp":44,"vuln":0,"time":2},"t3_desc":"+64%","t3_params":{"amp":64,"vuln":0,"time":2},"t4_desc":"+88%（暴击命中目标施加 2s 易伤 +8%）","t4_params":{"amp":88,"vuln":8,"time":2}},
    {"id":20005,"key":"speed","code":"speed","name":"疾风步","cat":"stat","track":"extra","icon":"run","weaponFilter":"all","tags":"extra","maxTier":4,"noRecurse":true,"t1_desc":"常驻攻速 +10%；极限闪避后 3s 内额外攻速 +15%","t1_params":{"speed":10,"wind":15,"move":0,"time":3},"t2_desc":"常驻 +16% / 闪避 +22%","t2_params":{"speed":16,"wind":22,"move":0,"time":3},"t3_desc":"常驻 +22% / 闪避 +30%","t3_params":{"speed":22,"wind":30,"move":0,"time":3},"t4_desc":"常驻 +28% / 闪避 +38%（提速期间移速同步 +15%）","t4_params":{"speed":28,"wind":38,"move":15,"time":3}},
    {"id":20006,"key":"hp","code":"hp","name":"不屈之心","cat":"stat","track":"dot","icon":"heart","weaponFilter":"all","tags":"dot","maxTier":4,"noRecurse":true,"t1_desc":"最大生命 +35 且 +10%，立即回复等量生命","t1_params":{"flat":35,"pct":10,"heal":0},"t2_desc":"+65 且 +18%","t2_params":{"flat":65,"pct":18,"heal":0},"t3_desc":"+95 且 +26%","t3_params":{"flat":95,"pct":26,"heal":0},"t4_desc":"+130 且 +35%（受治疗与血珠回复效率额外 +20%）","t4_params":{"flat":130,"pct":35,"heal":20}},
    {"id":20007,"key":"weaponAmp","code":"weaponAmp","name":"利刃专精","cat":"dmgType","track":"weapon","icon":"light","weaponFilter":"all","tags":"weapon","maxTier":4,"noRecurse":true,"t1_desc":"全部 武器伤害 +18%","t1_params":{"amp":18,"poise":0},"t2_desc":"+32%","t2_params":{"amp":32,"poise":0},"t3_desc":"+46%","t3_params":{"amp":46,"poise":0},"t4_desc":"+62%（且武器削韧效率 +25%）","t4_params":{"amp":62,"poise":25}},
    {"id":20008,"key":"arcaneAmp","code":"arcaneAmp","name":"秘法洪流","cat":"dmgType","track":"arcane","icon":"star","weaponFilter":"all","tags":"arcane","maxTier":4,"noRecurse":true,"t1_desc":"全部 奥术伤害 +22%","t1_params":{"amp":22,"pierce":0},"t2_desc":"+38%","t2_params":{"amp":38,"pierce":0},"t3_desc":"+55%","t3_params":{"amp":55,"pierce":0},"t4_desc":"+74%（奥术伤害命中获得 10% 单发穿透）","t4_params":{"amp":74,"pierce":10}},
    {"id":20009,"key":"dotAmp","code":"dotAmp","name":"蚀骨剧毒","cat":"dmgType","track":"dot","icon":"wheel","weaponFilter":"all","tags":"dot","maxTier":4,"noRecurse":true,"t1_desc":"全部 持续伤害（DOT）+24%，攻击与技能 35% 概率挂剧毒（4s）","t1_params":{"amp":24,"chance":35,"cap":0,"time":4},"t2_desc":"DOT +42%，挂毒 55%","t2_params":{"amp":42,"chance":55,"cap":0,"time":4},"t3_desc":"DOT +62%，挂毒 75%","t3_params":{"amp":62,"chance":75,"cap":0,"time":4},"t4_desc":"DOT +85%，挂毒 100% 且剧毒叠层上限 +2","t4_params":{"amp":85,"chance":100,"cap":2,"time":4}},
    {"id":20010,"key":"extraAmp","code":"extraAmp","name":"追魂余响","cat":"dmgType","track":"extra","icon":"bolt","weaponFilter":"all","tags":"extra","maxTier":4,"noRecurse":true,"t1_desc":"全部 追加伤害 +26%；每触发 4 次追加伤害回复 8 耐力","t1_params":{"amp":26,"count":4,"st":8,"crit":0},"t2_desc":"追加 +46%，回耐 10","t2_params":{"amp":46,"count":4,"st":10,"crit":0},"t3_desc":"追加 +68%，回耐 12","t3_params":{"amp":68,"count":4,"st":12,"crit":0},"t4_desc":"追加 +92%，且全部追加伤害额外获 +15% 暴击率","t4_params":{"amp":92,"count":4,"st":12,"crit":15}},
    {"id":20011,"key":"echo","code":"echo","name":"剑舞","cat":"mech","track":"weapon","icon":"light","weaponFilter":"all","tags":"light,extra","maxTier":4,"noRecurse":true,"t1_desc":"每第 3 次轻击释放环形剑气（半径 90，0.75× 追加伤害）","t1_params":{"r":90,"mul":0.75,"delay":0},"t2_desc":"半径扩至 115","t2_params":{"r":115,"mul":0.75,"delay":0},"t3_desc":"伤害提至 1.10×","t3_params":{"r":115,"mul":1.1,"delay":0},"t4_desc":"延迟 0.25s 原地追加第 2 道剑气","t4_params":{"r":115,"mul":1.1,"delay":0.25}},
    {"id":20012,"key":"crescent","code":"crescent","name":"月牙余波","cat":"mech","track":"weapon","icon":"light","weaponFilter":"all","tags":"light,extra","maxTier":4,"noRecurse":true,"t1_desc":"轻击末段命中向前发出穿透月牙（0.65× 追加伤害）","t1_params":{"count":1,"mul":0.65,"cap":3},"t2_desc":"扇形齐射 3 道月牙","t2_params":{"count":3,"mul":0.65,"cap":3},"t3_desc":"伤害提至 0.90× 且贯穿全部敌人","t3_params":{"count":3,"mul":0.9,"cap":3},"t4_desc":"命中时在目标处爆开余波（每轮至多 3 次）","t4_params":{"count":3,"mul":0.9,"cap":3}},
    {"id":20013,"key":"drum","code":"drum","name":"破阵鼓","cat":"mech","track":"weapon","icon":"heavy","weaponFilter":"all","tags":"light,heavy","maxTier":4,"noRecurse":true,"t1_desc":"打完三段轻击后，下次重击前摇缩短 25%；重击命中回 8 耐","t1_params":{"wind":25,"st":8,"shield":0,"amp":0},"t2_desc":"前摇 -35%，回 12 耐","t2_params":{"wind":35,"st":12,"shield":0,"amp":0},"t3_desc":"前摇 -45%，命中获 4s 护盾（8% 生命）","t3_params":{"wind":45,"st":12,"shield":8,"amp":0},"t4_desc":"强化重击完全免耐力且伤害额外 +25%","t4_params":{"wind":45,"st":12,"shield":8,"amp":25}},
    {"id":20014,"key":"solo","code":"solo","name":"独猎","cat":"mech","track":"weapon","icon":"light","weaponFilter":"all","tags":"weapon","maxTier":4,"noRecurse":true,"t1_desc":"目标周围 140px 无同伴时，轻重击武器伤 +22%","t1_params":{"r":140,"amp":22,"crit":0},"t2_desc":"独处判定半径缩小 30%","t2_params":{"r":98,"amp":22,"crit":0},"t3_desc":"增伤提至 +38%","t3_params":{"r":98,"amp":38,"crit":0},"t4_desc":"对首领无视杂兵始终生效，且暴率 +10%","t4_params":{"r":98,"amp":38,"crit":10}},
    {"id":20015,"key":"wall","code":"wall","name":"铜墙","cat":"mech","track":"weapon","icon":"guard","weaponFilter":"melee","tags":"melee,parry,extra","maxTier":4,"noRecurse":true,"t1_desc":"每格挡 2 次，第 2 次免耐力；格挡敌方飞弹自动回射反制波（0.80× 追加伤害）","t1_params":{"mul":0.8,"st":0,"shred":0},"t2_desc":"免费格挡回 10 耐，反制波 1.15×","t2_params":{"mul":1.15,"st":10,"shred":0},"t3_desc":"免费格挡抵消本次伤害，反制波带范围爆裂","t3_params":{"mul":1.15,"st":10,"shred":0},"t4_desc":"免费格挡向四周释放破盾震荡波并挂 +10% 破防","t4_params":{"mul":1.15,"st":10,"shred":10}},
    {"id":20016,"key":"chargeMaster","code":"chargeMaster","name":"蓄势待发","cat":"mech","track":"weapon","icon":"heavy","weaponFilter":"all","tags":"charge,heavy","maxTier":4,"noRecurse":true,"t1_desc":"蓄力重击/满弦/枪尖甜点/满刀意居合蓄力提速 +22%、伤 +24%（常规武器转重击 +20%）","t1_params":{"speed":22,"amp":24,"heavy":20,"armor":0,"mul":0},"t2_desc":"提速 +32%，增伤 +38%","t2_params":{"speed":32,"amp":38,"heavy":20,"armor":0,"mul":0},"t3_desc":"蓄力期间获 25% 减伤与霸体","t3_params":{"speed":32,"amp":38,"heavy":20,"armor":25,"mul":0},"t4_desc":"满蓄/特化命中附带穿透冲击波（1.0× 追加伤害）","t4_params":{"speed":32,"amp":38,"heavy":20,"armor":25,"mul":1}},
    {"id":20017,"key":"magic","code":"magic","name":"烬火圣印","cat":"mech","track":"arcane","icon":"wheel","weaponFilter":"all","tags":"skillQ,skillE,skillR,extra","maxTier":4,"noRecurse":true,"t1_desc":"任意技能命中留 5s 圣印，另槽技能命中引爆（0.95× 范围 追加伤害）","t1_params":{"time":5,"r":60,"mul":0.95,"burn":0,"cd":0},"t2_desc":"半径 +30%，伤 1.30×","t2_params":{"time":5,"r":78,"mul":1.3,"burn":0,"cd":0},"t3_desc":"引爆附加 4s 燃烧，伤 1.65×","t3_params":{"time":5,"r":78,"mul":1.65,"burn":4,"cd":0},"t4_desc":"引爆后立即缩短当前最长的 Q/E 冷却 1.5s","t4_params":{"time":5,"r":78,"mul":1.65,"burn":4,"cd":1.5}},
    {"id":20018,"key":"counter","code":"counter","name":"卸甲反制","cat":"mech","track":"arcane","icon":"guard","weaponFilter":"all","tags":"parry,dodge,arcane","maxTier":4,"noRecurse":true,"t1_desc":"完美招架 或 极限闪避后，下次技能或奥术攻击伤 +28%","t1_params":{"amp":28,"cd":0,"shred":0},"t2_desc":"增伤提至 +48%","t2_params":{"amp":48,"cd":0,"shred":0},"t3_desc":"触发时立即返还当前技能 1.0s 冷却","t3_params":{"amp":48,"cd":1,"shred":0},"t4_desc":"强化技能首次命中释放破防冲击波（+12% 破防 4s）","t4_params":{"amp":48,"cd":1,"shred":12}},
    {"id":20019,"key":"decoy","code":"decoy","name":"假身","cat":"mech","track":"arcane","icon":"roll","weaponFilter":"all","tags":"dodge,summon,extra","maxTier":4,"noRecurse":true,"t1_desc":"极限闪避原地留吸引普通怪的残影（2s，视作召唤物）","t1_params":{"life":2,"pulse":0.8,"mul":0,"freeze":0},"t2_desc":"持续延至 3s 且每 0.8s 嘲讽脉冲","t2_params":{"life":3,"pulse":0.8,"mul":0,"freeze":0},"t3_desc":"消散或被击破时爆炸（1.0× 追加伤害）","t3_params":{"life":3,"pulse":0.8,"mul":1,"freeze":0},"t4_desc":"爆炸使非首领冰冻 1.2s，伤害 1.45×","t4_params":{"life":3,"pulse":0.8,"mul":1.45,"freeze":1.2}},
    {"id":20020,"key":"shards","code":"shards","name":"冰裂","cat":"mech","track":"dot","icon":"star","weaponFilter":"all","tags":"skillR,extra","maxTier":4,"noRecurse":true,"t1_desc":"受 R 槽技能影响的敌人死亡时爆裂（半径 65，0.90× 追加伤害）","t1_params":{"r":65,"mul":0.9,"freeze":0,"time":3,"cd":1.5},"t2_desc":"半径扩至 85，伤 1.25×","t2_params":{"r":85,"mul":1.25,"freeze":0,"time":3,"cd":1.5},"t3_desc":"爆裂冰冻非首领 1s 并传染 3s R 槽标记","t3_params":{"r":85,"mul":1.25,"freeze":1,"time":3,"cd":1.5},"t4_desc":"对首领改为：R 槽持续期间每 1.5s 主动爆发 1 次冰裂","t4_params":{"r":85,"mul":1.25,"freeze":1,"time":3,"cd":1.5}},
    {"id":20021,"key":"flux","code":"flux","name":"星流","cat":"mech","track":"arcane","icon":"bolt","weaponFilter":"all","tags":"skillQ,skillE,skillR,extra","maxTier":4,"noRecurse":true,"t1_desc":"依次命中 Q / E / R 三槽不同技能后，释放大范围环形冲击（1.35× 追加伤害）","t1_params":{"mul":1.35,"r":112,"shock":0,"cd":0},"t2_desc":"半径扩至 146，伤 1.80×","t2_params":{"mul":1.8,"r":146,"shock":0,"cd":0},"t3_desc":"伤害提至 2.30× 并挂 3s 感电","t3_params":{"mul":2.3,"r":146,"shock":3,"cd":0},"t4_desc":"释放冲击后全部技能剩余冷却立刻缩短 1.5s","t4_params":{"mul":2.3,"r":146,"shock":3,"cd":1.5}},
    {"id":20022,"key":"summonFrenzy","code":"summonFrenzy","name":"唤灵狂热","cat":"mech","track":"arcane","icon":"star","weaponFilter":"all","tags":"summon,extra","maxTier":4,"noRecurse":true,"t1_desc":"全部召唤物与分身伤害与攻速 +22%；无召唤物时每 5 击自动召 1 只秘法灵蝶（5s，每 1s 射 0.35× 追加伤害）","t1_params":{"amp":22,"count":5,"time":5,"mul":0.35,"armor":0,"burst":0},"t2_desc":"伤害攻速 +38%（灵蝶 0.50×）","t2_params":{"amp":38,"count":5,"time":5,"mul":0.5,"armor":0,"burst":0},"t3_desc":"召唤物存在时主角减伤 +10%，伤攻速 +55%","t3_params":{"amp":55,"count":5,"time":5,"mul":0.5,"armor":10,"burst":0},"t4_desc":"召唤物暴击或消散炸出秘法星尘（0.70× 追加伤害），伤攻速 +75%","t4_params":{"amp":75,"count":5,"time":5,"mul":0.5,"armor":10,"burst":0.7}},
    {"id":20023,"key":"ignite","code":"ignite","name":"引燃","cat":"mech","track":"dot","icon":"wheel","weaponFilter":"all","tags":"heavy,burn,dot,extra","maxTier":4,"noRecurse":true,"t1_desc":"重击必点燃目标（4s）；命中燃烧目标重击伤 +35%","t1_params":{"time":4,"amp":35,"mul":0},"t2_desc":"点燃 5s，重击伤 +50% 并溅射余烬（0.65× 追加伤害）","t2_params":{"time":5,"amp":50,"mul":0.65},"t3_desc":"溅射同步点燃周围敌人，余烬伤 0.95×","t3_params":{"time":5,"amp":50,"mul":0.95},"t4_desc":"命中燃烧目标立即额外结算 1 次当前燃烧跳伤","t4_params":{"time":5,"amp":50,"mul":0.95}},
    {"id":20024,"key":"blood","code":"blood","name":"血月追袭","cat":"mech","track":"dot","icon":"light","weaponFilter":"all","tags":"light,crit","maxTier":4,"noRecurse":true,"t1_desc":"直接击杀（或对精英/首领每累计 10 次武器命中）后，下次轻击必暴击","t1_params":{"count":1,"hits":10,"crit":0,"st":0,"heal":0},"t2_desc":"追袭暴击倍率额外 +0.30","t2_params":{"count":1,"hits":10,"crit":30,"st":0,"heal":0},"t3_desc":"追袭命中回 10 耐与 3% 最大生命","t3_params":{"count":1,"hits":10,"crit":30,"st":10,"heal":3},"t4_desc":"触发后获得 2 次 连续血月追袭充能","t4_params":{"count":2,"hits":10,"crit":30,"st":10,"heal":3}},
    {"id":20025,"key":"catalyst","code":"catalyst","name":"灾厄催化","cat":"mech","track":"dot","icon":"wheel","weaponFilter":"all","tags":"dot,bleed,burn,poison,shock","maxTier":4,"noRecurse":true,"t1_desc":"命中携带 ≥2 种异常目标时，立即提前触发 1 次 DOT 跳伤爆发（单目标 1.2s 间隔）","t1_params":{"cd":1.2,"power":1,"mul":0,"extend":0},"t2_desc":"间隔缩至 0.9s，跳伤威力 120%","t2_params":{"cd":0.9,"power":1.2,"mul":0,"extend":0},"t3_desc":"触发时向周围扩散腐朽波（0.65× 追加伤害）","t3_params":{"cd":0.9,"power":1.2,"mul":0.65,"extend":0},"t4_desc":"间隔缩至 0.65s，且每次触发使目标全异常时长刷新 +1s","t4_params":{"cd":0.65,"power":1.2,"mul":0.65,"extend":1}},
    {"id":20026,"key":"ghost","code":"ghost","name":"无影","cat":"mech","track":"extra","icon":"roll","weaponFilter":"all","tags":"dodge,extra","maxTier":4,"noRecurse":true,"t1_desc":"极限闪避返还耐力，允许 1s 内无冷却再闪 1 次（二段闪不触发无影）","t1_params":{"time":1,"cost":1,"mul":0},"t2_desc":"二段闪避耐耗减半","t2_params":{"time":1,"cost":0.5,"mul":0},"t3_desc":"二段闪避完全不耗耐力","t3_params":{"time":1,"cost":0,"mul":0},"t4_desc":"二段闪避躲过攻击释放瞬影冲击波（1.15× 追加伤害）","t4_params":{"time":1,"cost":0,"mul":1.15}},
    {"id":20027,"key":"storm","code":"storm","name":"雷鸣","cat":"mech","track":"extra","icon":"bolt","weaponFilter":"all","tags":"crit,shock,extra","maxTier":4,"noRecurse":true,"t1_desc":"暴击落雷打击目标及周围（0.65× 追加伤害，0.25s 间隔）","t1_params":{"cd":0.25,"r":63,"mul":0.65,"shock":0,"stun":0},"t2_desc":"半径扩至 86，伤 0.95×","t2_params":{"cd":0.25,"r":86,"mul":0.95,"shock":0,"stun":0},"t3_desc":"伤害提至 1.30× 并挂 3s 感电","t3_params":{"cd":0.25,"r":86,"mul":1.3,"shock":3,"stun":0},"t4_desc":"落雷使非首领短暂眩晕 0.5s，且同时劈落 2 道连锁电弧","t4_params":{"cd":0.25,"r":86,"mul":1.3,"shock":3,"stun":0.5}},
    {"id":20028,"key":"blinkVolley","code":"blinkVolley","name":"瞬步追箭","cat":"mech","track":"extra","icon":"dash","weaponFilter":"all","tags":"dodge,extra","maxTier":4,"noRecurse":true,"t1_desc":"闪避或位移技能后 2s 内，下次攻击齐射 2 道追踪灵箭（每箭 0.45× 追加伤害）","t1_params":{"time":2,"count":2,"mul":0.45,"st":0},"t2_desc":"齐射增至 3 道灵箭","t2_params":{"time":2,"count":3,"mul":0.45,"st":0},"t3_desc":"每箭伤提至 0.60× 且可穿透 1 个目标","t3_params":{"time":2,"count":3,"mul":0.6,"st":0},"t4_desc":"齐射增至 4 道灵箭，命中每箭回 2 耐力","t4_params":{"time":2,"count":4,"mul":0.6,"st":2}},
    {"id":20029,"key":"haste","code":"haste","name":"寒潮回响","cat":"skill","track":"arcane","icon":"star","weaponFilter":"all","tags":"arcane","maxTier":4,"noRecurse":true,"t1_desc":"全技能冷却缩减 +14%（全局上限 64%，织法者 72%）","t1_params":{"cd":14,"regen":0},"t2_desc":"+24%","t2_params":{"cd":24,"regen":0},"t3_desc":"+34%","t3_params":{"cd":34,"regen":0},"t4_desc":"+44%（技能冷却期间每秒额外回 2 耐）","t4_params":{"cd":44,"regen":2}},
    {"id":20030,"key":"siphon","code":"siphon","name":"星能虹吸","cat":"skill","track":"arcane","icon":"bolt","weaponFilter":"all","tags":"arcane","maxTier":4,"noRecurse":true,"t1_desc":"释 Q/E/R 回 10 耐，并获 4s 奥术伤害 +15%（叠 2 层）","t1_params":{"st":10,"amp":15,"cap":2,"cd":0,"time":4},"t2_desc":"回 14 耐 / +22%","t2_params":{"st":14,"amp":22,"cap":2,"cd":0,"time":4},"t3_desc":"回 18 耐 / +30%（叠 3 层）","t3_params":{"st":18,"amp":30,"cap":3,"cd":0,"time":4},"t4_desc":"回 22 耐 / +38%（满层时下个技能冷却 -15%）","t4_params":{"st":22,"amp":38,"cap":3,"cd":15,"time":4}},
    {"id":20031,"key":"ultDomain","code":"ultDomain","name":"终焉扩域","cat":"skill","track":"arcane","icon":"star","weaponFilter":"all","tags":"arcane","maxTier":4,"noRecurse":true,"t1_desc":"R 槽技能 范围 +20%、持续/伤害 +18%","t1_params":{"r":20,"amp":18,"mul":0,"freeze":0},"t2_desc":"范围 +32%、效果 +32%","t2_params":{"r":32,"amp":32,"mul":0,"freeze":0},"t3_desc":"R 槽命中后，下次重击追加冰霜冲击（1.15× 追加伤害）","t3_params":{"r":32,"amp":32,"mul":1.15,"freeze":0},"t4_desc":"范围 +48%、效果 +48%，冰霜冲击冰冻非首领 1.2s","t4_params":{"r":48,"amp":48,"mul":1.15,"freeze":1.2}},
    {"id":20032,"key":"quickQ","code":"quickQ","name":"迅捷起手","cat":"skill","track":"extra","icon":"dash","weaponFilter":"all","tags":"extra","maxTier":4,"noRecurse":true,"t1_desc":"Q 槽技能 冷却 -16%、位移/射程 +18%","t1_params":{"cd":16,"r":18,"move":0,"time":2},"t2_desc":"冷却 -26%、效果 +25%","t2_params":{"cd":26,"r":25,"move":0,"time":2},"t3_desc":"冷却 -34%、释后 2s 移速 +20%","t3_params":{"cd":34,"r":25,"move":20,"time":2},"t4_desc":"解锁 Q 槽双层充能（可连放 2 次）","t4_params":{"cd":34,"r":25,"move":20,"time":2}},
    {"id":20033,"key":"emberRing","code":"emberRing","name":"余烬环","cat":"skill","track":"dot","icon":"wheel","weaponFilter":"all","tags":"dot","maxTier":4,"noRecurse":true,"t1_desc":"E 槽技能 范围 +15%，结束后原地二次爆发（50% 威力）","t1_params":{"r":15,"mul":0.5,"burn":0},"t2_desc":"范围 +25%，爆发 65%","t2_params":{"r":25,"mul":0.65,"burn":0},"t3_desc":"爆发 80% 并附带 4s 燃烧","t3_params":{"r":25,"mul":0.8,"burn":4},"t4_desc":"原地追加 第 3 次 延迟余烬爆发","t4_params":{"r":25,"mul":0.8,"burn":4}},
    {"id":20034,"key":"borrow","code":"borrow","name":"借火","cat":"skill","track":"dot","icon":"wheel","weaponFilter":"all","tags":"dot","maxTier":4,"noRecurse":true,"t1_desc":"击杀携带异常的敌人，最长剩余技能冷却 -1.0s（每击限 1 次）","t1_params":{"cd":1,"hits":5},"t2_desc":"-1.5s","t2_params":{"cd":1.5,"hits":5},"t3_desc":"-2.0s","t3_params":{"cd":2,"hits":5},"t4_desc":"同时缩短全部 Q/E/R 冷却 1.5s（首领每跳 5 次异常同步触发）","t4_params":{"cd":1.5,"hits":5}},
    {"id":20035,"key":"leech","code":"leech","name":"血之契约","cat":"survive","track":"dot","icon":"potion","weaponFilter":"all","tags":"dot","maxTier":4,"noRecurse":true,"t1_desc":"敌人死亡掉血珠，拾取回 5% 最大生命（拾取半径 36）","t1_params":{"heal":5,"r":36,"move":0,"time":2},"t2_desc":"回 8%（半径 52）","t2_params":{"heal":8,"r":52,"move":0,"time":2},"t3_desc":"回 11%（半径 68，拾后 2s 移速 +15%）","t3_params":{"heal":11,"r":68,"move":15,"time":2},"t4_desc":"回 14%，溢出治疗 100% 转 5s 护盾","t4_params":{"heal":14,"r":68,"move":15,"time":2}},
    {"id":20036,"key":"wayfarer","code":"wayfarer","name":"逆旅","cat":"survive","track":"dot","icon":"potion","weaponFilter":"all","tags":"dot","maxTier":4,"noRecurse":true,"t1_desc":"生命 < 35% 喝药不耗瓶（每局 1 次）","t1_params":{"hp":35,"uses":1,"heal":0,"shield":0},"t2_desc":"阈值放宽至 < 50%","t2_params":{"hp":50,"uses":1,"heal":0,"shield":0},"t3_desc":"触发额外回 20% 血并获 4s 护盾（25% 生命）","t3_params":{"hp":50,"uses":1,"heal":20,"shield":25},"t4_desc":"每局可触发 2 次，触发清负面并震退周围敌人","t4_params":{"hp":50,"uses":2,"heal":20,"shield":25}},
    {"id":20037,"key":"armor","code":"armor","name":"钢铁壁垒","cat":"survive","track":"weapon","icon":"guard","weaponFilter":"all","tags":"weapon","maxTier":4,"noRecurse":true,"t1_desc":"完美招架 或 极限闪避获 15% 最大生命 护盾（4s）","t1_params":{"shield":15,"armor":0,"mul":0,"time":4},"t2_desc":"22% 生命","t2_params":{"shield":22,"armor":0,"mul":0,"time":4},"t3_desc":"30% 生命（护盾期减伤 +10%）","t3_params":{"shield":30,"armor":10,"mul":0,"time":4},"t4_desc":"38% 生命，破盾震退并反伤（0.90× 追加伤害）","t4_params":{"shield":38,"armor":10,"mul":0.9,"time":4}},
    {"id":20038,"key":"goldGuard","code":"goldGuard","name":"黄金护佑","cat":"survive","track":"arcane","icon":"guard","weaponFilter":"all","tags":"arcane","maxTier":4,"noRecurse":true,"t1_desc":"本局每持 50 金提供 +1.5% 减伤（上限 +12%），拾金回 2 护盾","t1_params":{"step":50,"armor":1.5,"cap":12,"flat":2,"shield":0,"chance":0},"t2_desc":"上限 +18%","t2_params":{"step":50,"armor":1.5,"cap":18,"flat":2,"shield":0,"chance":0},"t3_desc":"上限 +24%，进新区域自动获 15% 生命金盾","t3_params":{"step":50,"armor":1.5,"cap":24,"flat":2,"shield":15,"chance":0},"t4_desc":"减伤上限 +30%，露天拾金 +15%","t4_params":{"step":50,"armor":1.5,"cap":30,"flat":2,"shield":15,"chance":0}},
    {"id":20039,"key":"march","code":"march","name":"急行军","cat":"survive","track":"extra","icon":"run","weaponFilter":"all","tags":"extra","maxTier":4,"noRecurse":true,"t1_desc":"疾跑耐耗 -20%，疾跑首击命中返 50% 疾跑耐力","t1_params":{"cost":20,"refund":50,"move":0,"mul":0},"t2_desc":"返 75%，移速 +6%","t2_params":{"cost":20,"refund":75,"move":6,"mul":0},"t3_desc":"返 100%，移速 +11%","t3_params":{"cost":20,"refund":100,"move":11,"mul":0},"t4_desc":"移速 +16%，疾跑首击附破阵冲击波（0.90× 追加伤害）","t4_params":{"cost":20,"refund":100,"move":16,"mul":0.9}},
    {"id":20040,"key":"scavenger","code":"scavenger","name":"拾荒嗅觉","cat":"survive","track":"extra","icon":"dash","weaponFilter":"all","tags":"extra","maxTier":4,"noRecurse":true,"t1_desc":"宝箱/采集/撤离交互提速 +25%，宝箱多掉材料 +20%","t1_params":{"speed":25,"chance":20,"luck":0,"heal":0,"upgrade":0},"t2_desc":"交互 +40%，材料 +35%，寻宝 +10%","t2_params":{"speed":40,"chance":35,"luck":10,"heal":0,"upgrade":0},"t3_desc":"交互 +55%，开箱回 15% 血与满耐","t3_params":{"speed":55,"chance":35,"luck":10,"heal":15,"upgrade":0},"t4_desc":"宝箱 20% 概率高一阶品质或掉随机符文碎片，寻宝 +25%","t4_params":{"speed":55,"chance":35,"luck":25,"heal":15,"upgrade":20}}
  ]),
  growthSheet('talent_def', [
    ["id","编号","int*"],
    ["idx","索引","int*"],
    ["branch","分支","int*"],
    ["branchName","星支","string*"],
    ["code","句柄","string*"],
    ["name","名称","string*"],
    ["icon","图标","string*"],
    ["maxRank","上限","int*"],
    ["parentIdx","前置","int*"],
    ["isCore","星核","bool*"],
    ["trackColor","赛道","string*"],
    ["tags","标签","string*"],
    ["desc","说明","string*"],
    ["paramsJson","参数","json*"]
  ], [
    {"id":21001,"idx":0,"branch":0,"branchName":"锋刃","code":"force","name":"贯力","icon":"light","maxRank":3,"parentIdx":-1,"isCore":false,"trackColor":"weapon","tags":"weapon","desc":"全部 武器伤害 每阶 +4%（轻击/重击/蓄力/派生全覆盖）","paramsJson":{"value":0.04}},
    {"id":21002,"idx":1,"branch":0,"branchName":"锋刃","code":"tempo","name":"连势","icon":"light","maxRank":3,"parentIdx":0,"isCore":false,"trackColor":"weapon","tags":"weapon","desc":"轻击与连段 攻速 每阶 +4%","paramsJson":{"value":0.04}},
    {"id":21003,"idx":2,"branch":0,"branchName":"锋刃","code":"sunder","name":"凿甲","icon":"heavy","maxRank":3,"parentIdx":0,"isCore":false,"trackColor":"weapon","tags":"weapon","desc":"重击与蓄力攻击施加 +3% 破防（4s），且对精英/首领伤害每阶 +5%","paramsJson":{"value":0.03,"amp":0.05,"time":4}},
    {"id":21004,"idx":3,"branch":0,"branchName":"锋刃","code":"chase","name":"追锋","icon":"run","maxRank":2,"parentIdx":1,"isCore":false,"trackColor":"weapon","tags":"weapon","desc":"轻击末段命中回复每阶 4 耐力（每击限 1 次）","paramsJson":{"value":4}},
    {"id":21005,"idx":4,"branch":0,"branchName":"锋刃","code":"store","name":"蓄锐","icon":"roll","maxRank":2,"parentIdx":2,"isCore":false,"trackColor":"weapon","tags":"weapon","desc":"重击或蓄力攻击命中后，下次闪避每阶少耗 4 耐力，蓄力提速每阶 +8%","paramsJson":{"value":4,"speed":0.08}},
    {"id":21006,"idx":5,"branch":0,"branchName":"锋刃","code":"riposte","name":"回锋追影","icon":"dash","maxRank":1,"parentIdx":3,"isCore":true,"trackColor":"weapon","tags":"weapon","desc":"轻击末段后，下次重击附加回锋追击（近战向身后追加范围斩 / 远程向主目标追加穿透副弹，0.65× 攻击力 追加伤害）","paramsJson":{"value":0.65}},
    {"id":21007,"idx":6,"branch":0,"branchName":"锋刃","code":"execution","name":"处决之刃","icon":"heavy","maxRank":1,"parentIdx":4,"isCore":true,"trackColor":"weapon","tags":"weapon","desc":"武器与蓄力攻击命中生命低于 25% 的敌人时，最终伤害 +28%（对首领生效 +18%）","paramsJson":{"value":0.28,"hp":0.25,"boss":0.18}},
    {"id":21008,"idx":7,"branch":0,"branchName":"锋刃","code":"qRush","name":"破势连斩","icon":"heavy","maxRank":2,"parentIdx":5,"isCore":false,"trackColor":"weapon","tags":"weapon","desc":"释放 Q 槽技能后 3s 内，武器攻速每阶 +10%，下次重击耐力消耗每阶 -25%","paramsJson":{"value":0.1,"time":3,"cost":0.25}},
    {"id":21009,"idx":8,"branch":0,"branchName":"锋刃","code":"pressure","name":"重压破阵","icon":"dash","maxRank":2,"parentIdx":6,"isCore":false,"trackColor":"weapon","tags":"weapon","desc":"对处于 破防 状态的敌人，武器伤害与削韧每阶 +8%","paramsJson":{"value":0.08}},
    {"id":21010,"idx":9,"branch":0,"branchName":"锋刃","code":"intent","name":"剑意沸腾","icon":"light","maxRank":1,"parentIdx":-2,"isCore":true,"trackColor":"weapon","tags":"weapon","desc":"攻击命中积攒剑意（上限 10 层，每层 +2.5% 攻击力、+1.8% 暴击率）；满层后释放重击或 Q 技挥出 2.2× 攻击力穿透剑波 追加伤害 并回复 18 耐力","paramsJson":{"value":2.2,"cap":10,"power":0.025,"crit":0.018,"st":18}},
    {"id":21011,"idx":10,"branch":1,"branchName":"守誓","code":"lung","name":"铁肺","icon":"heart","maxRank":3,"parentIdx":-1,"isCore":false,"trackColor":"weapon","tags":"weapon","desc":"耐力上限每阶 +6，最大生命每阶 +3%","paramsJson":{"value":6,"hp":0.03}},
    {"id":21012,"idx":11,"branch":1,"branchName":"守誓","code":"footwork","name":"固守灵步","icon":"guard","maxRank":3,"parentIdx":0,"isCore":false,"trackColor":"weapon","tags":"weapon","desc":"格挡与闪避耐力消耗每阶 -2 点（近战远程双受益）","paramsJson":{"value":2}},
    {"id":21013,"idx":12,"branch":1,"branchName":"守誓","code":"breath","name":"换气","icon":"roll","maxRank":3,"parentIdx":0,"isCore":false,"trackColor":"weapon","tags":"weapon","desc":"耐力自然恢复速度每阶 +8%","paramsJson":{"value":0.08}},
    {"id":21014,"idx":13,"branch":1,"branchName":"守誓","code":"retaliation","name":"还势反击","icon":"guard","maxRank":2,"parentIdx":1,"isCore":false,"trackColor":"weapon","tags":"weapon","desc":"完美招架 或 极限闪避后 3s 内，反击/派生攻击伤害每阶 +12%","paramsJson":{"value":0.12,"time":3}},
    {"id":21015,"idx":14,"branch":1,"branchName":"守誓","code":"stone","name":"磐石血脉","icon":"run","maxRank":2,"parentIdx":2,"isCore":false,"trackColor":"weapon","tags":"weapon","desc":"拥有护盾期间，减伤 每阶额外 +4%，全伤害每阶 +6%","paramsJson":{"value":0.04,"amp":0.06}},
    {"id":21016,"idx":15,"branch":1,"branchName":"守誓","code":"shieldWave","name":"盾鸣震波","icon":"guard","maxRank":1,"parentIdx":3,"isCore":true,"trackColor":"weapon","tags":"weapon","desc":"完美招架 或 极限闪避后，下次重击或强力攻击释放破防震荡波（0.95× 攻击力 追加伤害 + +10% 破防 4s）","paramsJson":{"value":0.95,"shred":0.1,"time":4}},
    {"id":21017,"idx":16,"branch":1,"branchName":"守誓","code":"stride","name":"残步蓄势","icon":"roll","maxRank":1,"parentIdx":4,"isCore":true,"trackColor":"weapon","tags":"weapon","desc":"极限闪避后 2.5s 内，下一次武器命中返还 12 耐力 并获得 20% 单发穿透","paramsJson":{"value":12,"time":2.5,"pierce":0.2}},
    {"id":21018,"idx":17,"branch":1,"branchName":"守誓","code":"durable","name":"坚盾承伤","icon":"guard","maxRank":2,"parentIdx":5,"isCore":false,"trackColor":"weapon","tags":"weapon","desc":"全部护盾获取量与持续时间每阶 +15%","paramsJson":{"value":0.15}},
    {"id":21019,"idx":18,"branch":1,"branchName":"守誓","code":"grit","name":"浴血不屈","icon":"heart","maxRank":2,"parentIdx":6,"isCore":false,"trackColor":"weapon","tags":"weapon","desc":"单次受击 ≥15% 生命后 4s 内吸血效率每阶 +35%；饮用血瓶获每阶 8% 最大生命护盾","paramsJson":{"value":0.35,"threshold":0.15,"time":4,"shield":0.08}},
    {"id":21020,"idx":19,"branch":1,"branchName":"守誓","code":"nightWatch","name":"守夜誓约","icon":"guard","maxRank":1,"parentIdx":-2,"isCore":true,"trackColor":"weapon","tags":"weapon","desc":"完美招架 或 极限闪避立即获得 10% 最大生命护盾 并缩短全技能冷却 1.2s（内置 2.5s 冷却）；任意护盾破散或到期时爆发 1.6× 攻击力圣光震波 追加伤害","paramsJson":{"value":1.6,"shield":0.1,"refund":1.2,"cd":2.5}},
    {"id":21021,"idx":20,"branch":2,"branchName":"星火","code":"conduct","name":"导流","icon":"bolt","maxRank":3,"parentIdx":-1,"isCore":false,"trackColor":"arcane","tags":"arcane","desc":"全部 奥术伤害 每阶 +5%","paramsJson":{"value":0.05}},
    {"id":21022,"idx":21,"branch":2,"branchName":"星火","code":"fireRange","name":"引火扩域","icon":"wheel","maxRank":3,"parentIdx":0,"isCore":false,"trackColor":"arcane","tags":"arcane","desc":"E 槽技能 范围与伤害每阶 +6%","paramsJson":{"value":0.06}},
    {"id":21023,"idx":22,"branch":2,"branchName":"星火","code":"frostRange","name":"霜痕索敌","icon":"star","maxRank":3,"parentIdx":0,"isCore":false,"trackColor":"arcane","tags":"arcane","desc":"R 槽技能 范围与索敌距离每阶 +6%，全技能冷却缩减每阶 +3%","paramsJson":{"value":0.06,"cd":0.03}},
    {"id":21024,"idx":23,"branch":2,"branchName":"星火","code":"contract","name":"唤灵契约","icon":"wheel","maxRank":2,"parentIdx":1,"isCore":false,"trackColor":"arcane","tags":"arcane","desc":"全部 召唤物与分身（飞剑/触手/浮游/镜影/星阵/假身）伤害每阶 +12%、攻速每阶 +8%","paramsJson":{"value":0.12,"speed":0.08}},
    {"id":21025,"idx":24,"branch":2,"branchName":"星火","code":"resonance","name":"奥能共鸣","icon":"dash","maxRank":2,"parentIdx":2,"isCore":false,"trackColor":"arcane","tags":"arcane","desc":"释放任意主动技能后，下一次不同槽位技能的奥术伤害每阶 +12%、冷却缩减每阶 +6%","paramsJson":{"value":0.12,"cd":0.06}},
    {"id":21026,"idx":25,"branch":2,"branchName":"星火","code":"trail","name":"炎径余晖","icon":"dash","maxRank":1,"parentIdx":3,"isCore":true,"trackColor":"arcane","tags":"arcane","desc":"释放 Q 槽技能 时在位移路径或落点留下 2.5s 灼烧火径（每 0.5s 造成 0.45× 奥术伤害 伤害并附加燃烧）","paramsJson":{"value":0.45,"time":2.5,"tick":0.5}},
    {"id":21027,"idx":26,"branch":2,"branchName":"星火","code":"winter","name":"冬至终印","icon":"star","maxRank":1,"parentIdx":4,"isCore":true,"trackColor":"arcane","tags":"arcane","desc":"R 槽技能 命中留下 3.5s 终结印记，玩家重击或任意召唤物命中即可引爆（1.45× 攻击力 追加伤害，首领生效）","paramsJson":{"value":1.45,"time":3.5}},
    {"id":21028,"idx":27,"branch":2,"branchName":"星火","code":"protection","name":"灵影庇佑","icon":"bolt","maxRank":2,"parentIdx":5,"isCore":false,"trackColor":"arcane","tags":"arcane","desc":"场上每存在 1 个己方召唤物/分身，主角全伤害每阶 +3%、减伤每阶 +2%（最多计 4 层）","paramsJson":{"value":0.03,"armor":0.02,"cap":4}},
    {"id":21029,"idx":28,"branch":2,"branchName":"星火","code":"crystal","name":"碎晶连携","icon":"bolt","maxRank":2,"parentIdx":6,"isCore":false,"trackColor":"arcane","tags":"arcane","desc":"主动技能命中携带任意异常状态的敌人时，技能伤害每阶 +10% 并回复每阶 4 耐力","paramsJson":{"value":0.1,"st":4}},
    {"id":21030,"idx":29,"branch":2,"branchName":"星火","code":"moonMark","name":"烬月法印","icon":"star","maxRank":1,"parentIdx":-2,"isCore":true,"trackColor":"arcane","tags":"arcane","desc":"主动技能命中精英或首领刻下 5s 烬月法印（8s 冷却）：期间目标承受奥术与召唤伤害 +25%，结束时按期间每次奥术/召唤命中引发 0.30× 攻击力独立追加伤害 追加伤害（最高计 12 次）","paramsJson":{"value":0.3,"amp":0.25,"time":5,"cd":8,"cap":12}},
    {"id":21031,"idx":30,"branch":3,"branchName":"灾影","code":"venom","name":"蚀脉","icon":"star","maxRank":3,"parentIdx":-1,"isCore":false,"trackColor":"dot","tags":"dot","desc":"全部 持续伤害（DOT） 每阶 +6%，异常状态持续时间每阶 +8%","paramsJson":{"value":0.06,"duration":0.08}},
    {"id":21032,"idx":31,"branch":3,"branchName":"灾影","code":"echo","name":"追影","icon":"dash","maxRank":3,"parentIdx":0,"isCore":false,"trackColor":"dot","tags":"dot","desc":"全部 追加伤害（extra） 每阶 +6%","paramsJson":{"value":0.06}},
    {"id":21033,"idx":32,"branch":3,"branchName":"灾影","code":"sharp","name":"锐眼","icon":"wheel","maxRank":3,"parentIdx":0,"isCore":false,"trackColor":"dot","tags":"dot","desc":"暴击率 每阶 +3%，暴击伤害 每阶 +6%","paramsJson":{"value":0.03,"crit":0.06}},
    {"id":21034,"idx":33,"branch":3,"branchName":"灾影","code":"raid","name":"疾掠","icon":"wheel","maxRank":2,"parentIdx":1,"isCore":false,"trackColor":"dot","tags":"dot","desc":"常驻 移速 每阶 +4%；闪避或击杀后 3s 内追加伤害每阶 +10%","paramsJson":{"value":0.04,"time":3,"amp":0.1}},
    {"id":21035,"idx":34,"branch":3,"branchName":"灾影","code":"secret","name":"寻秘直觉","icon":"potion","maxRank":2,"parentIdx":2,"isCore":false,"trackColor":"dot","tags":"dot","desc":"寻宝率每阶 +8%，宝箱与精英额外掉淬火石的概率每阶 +12%","paramsJson":{"value":0.08,"chance":0.12}},
    {"id":21036,"idx":35,"branch":3,"branchName":"灾影","code":"plague","name":"裂血瘟疫","icon":"potion","maxRank":1,"parentIdx":3,"isCore":true,"trackColor":"dot","tags":"dot","desc":"任意暴击附加 3s 剧毒或流血（每秒 0.22× 攻击力 持续伤害，叠 3 层）；对携带任意异常的目标 暴击伤害 +25%","paramsJson":{"value":0.22,"time":3,"cap":3,"crit":0.25}},
    {"id":21037,"idx":36,"branch":3,"branchName":"灾影","code":"overload","name":"过载追猎","icon":"guard","maxRank":1,"parentIdx":4,"isCore":true,"trackColor":"dot","tags":"dot","desc":"目标同时携带 ≥2 种异常状态（燃烧/流血/剧毒/感电/冰冻）时，全承伤 +15% 且每秒自动爆发 0.45× 攻击力电火 追加伤害","paramsJson":{"value":0.45,"amp":0.15,"tick":1}},
    {"id":21038,"idx":37,"branch":3,"branchName":"灾影","code":"spread","name":"毒蚀蔓延","icon":"guard","maxRank":2,"parentIdx":5,"isCore":false,"trackColor":"dot","tags":"dot","desc":"全部持续伤害（DOT）叠层上限每阶 +1，且对首领的 DOT 跳伤伤害每阶 +10%","paramsJson":{"value":1,"boss":0.1}},
    {"id":21039,"idx":38,"branch":3,"branchName":"灾影","code":"echoCrit","name":"余波连击","icon":"run","maxRank":2,"parentIdx":6,"isCore":false,"trackColor":"dot","tags":"dot","desc":"全部追加伤害获得每阶 +6% 暴击率，每触发 5 次追加伤害回复每阶 4 耐力","paramsJson":{"value":0.06,"count":5,"st":4}},
    {"id":21040,"idx":39,"branch":3,"branchName":"灾影","code":"shadowStorm","name":"影雷狂潮","icon":"dash","maxRank":1,"parentIdx":-2,"isCore":true,"trackColor":"dot","tags":"dot","desc":"每累计触发 5 次追加伤害或 DOT 跳伤，自动向最近敌人劈落 1 道连锁影雷（弹射 3 目标，每击 1.10× 攻击力 追加伤害，内置 0.6s 间隔），并获 3s 攻速与移速 +15%","paramsJson":{"value":1.1,"count":5,"targets":3,"cd":0.6,"time":3,"speed":0.15}}
  ]),
  growthSheet('paragon_def', [
    ["id","编号","int*"],
    ["idx","索引","int*"],
    ["code","句柄","string*"],
    ["name","名称","string*"],
    ["short","标签","string*"],
    ["desc","说明","string*"],
    ["paramsJson","参数","json*"]
  ], [
    {"id":22001,"idx":0,"code":"might","name":"锋锐余烬","short":"攻击力","desc":"攻击力 +2%","paramsJson":{"power":0.02}},
    {"id":22002,"idx":1,"code":"ward","name":"壁垒余烬","short":"生命·减伤","desc":"最大生命 +2% · 减伤 +0.4%","paramsJson":{"hp":0.02,"armor":0.004}},
    {"id":22003,"idx":2,"code":"mastery","name":"万象余烬","short":"全专伤·冷却","desc":"全专伤精通（武器/奥术/DOT/追加）+2% · 冷却 -0.5%","paramsJson":{"mastery":0.02,"cd":0.005}},
    {"id":22004,"idx":3,"code":"fortune","name":"寻秘余烬","short":"寻宝·经验","desc":"寻宝率 +3% · 经验获取 +2%","paramsJson":{"luck":0.03,"xp":0.02}}
  ]),
  growthSheet('xp_curve', [
    ["id","编号","int*"],
    ["code","句柄","string*"],
    ["mobXp","小怪","int*"],
    ["eliteXp","精英","int*"],
    ["bossXp","首领","int*"],
    ["tierMulJson","世界阶","json*"],
    ["modeMulJson","难度","json*"],
    ["lowTierDecay","回刷系数","float*"],
    ["earlyJson","前四级","json*"],
    ["curveParamsJson","分段起点与斜率","json*"]
  ], [
    {"id":23001,"code":"career","mobXp":1,"eliteXp":4,"bossXp":15,"tierMulJson":[1,1.4,1.9],"modeMulJson":[1,1.2,1.45],"lowTierDecay":0.6,"earlyJson":[35,50,70,95],"curveParamsJson":[[4,95,28],[20,540,45],[40,1450,65],[60,2800,120]]}
  ])
]);

// 5. world.xlsx (World Tiers, Encounters & Achievements)
await writeStyledWorkbook(resolve(TABLES, 'world.xlsx'), [
  {
    name: 'enemy_spawn',
    columns: [
      { zh: '遭遇ID', en: 'id', type: 'int*', note: '【作用】区域遭遇主键' },
      { zh: '区域索引', en: 'zone', type: 'int*', note: '【作用】对应九境地图的区域索引，0~8 各一行' },
      { zh: '区域名', en: 'name', type: 'string*', note: '【作用】策划核对区域' },
      { zh: '各难度编队率', en: 'chances', type: 'float[]*', note: '【作用】普通、困难、地狱的组队概率，逗号分隔。入口首组优先组队，孤立点独行。' },
      { zh: '可选队形', en: 'packsJson', type: 'json*', note: '【作用】从前至后排列敌人键。按区域、难度和现有普通/精英名额取合法子组合，每队最多一名主要辅助。' }
    ],
    rows: [
      [0, '霜白松林', [['stag','archer','huntsman'], ['wraith','bat','archer']]],
      [1, '烬月城垣', [['bone','standardBearer','warden'], ['ashSpear','standardBearer','centurion'], ['ashSpear','hound','warden']]],
      [2, '赤焰矿坑', [['knight','miner','overseer'], ['knight','eye','oracle'], ['miner','emberLizard','overseer']]],
      [3, '幽影墓园', [['cult','stitch','priest'], ['bone','lampHealer','oracle'], ['bone','cult','oracle']]],
      [4, '星落遗庭', [['warden','archer','eye'], ['warden','disc','archer']]],
      [5, '风蚀营地', [['centurion','hound','trapper'], ['knight','standardBearer','centurion'], ['wraith','hound','trapper']]],
      [6, '萤火沼泽', [['slime','lampHealer','mireMother'], ['toad','bat','wraith']]],
      [7, '丧钟王庭', [['warden','cult','oathStatue'], ['duelist','cult','priest'], ['knight','cult','warden']]],
      [8, '紫晶裂谷', [['shell','eye','oracle'], ['shell','stalker','mirrorLord'], ['shell','oathStatue','oracle']]]
    ].map(([zone, name, packs]) => ({
      id: 4201 + zone, zone, name, chances: '0.70,0.80,0.90', packsJson: JSON.stringify(packs)
    }))
  },
  {
    name: 'world_tier',
    columns: [
      { zh: '阶级ID', en: 'id', type: 'int*', note: '【作用】世界阶级主键（4101~4103）' },
      { zh: '索引', en: 'tierIdx', type: 'int*', note: '【作用】0=Ⅰ阶, 1=Ⅱ阶, 2=Ⅲ阶' },
      { zh: '罗马标识', en: 'roman', type: 'string*', note: '【作用】印章显示罗马数字' },
      { zh: '全称', en: 'name', type: 'string*', note: '【作用】世界阶级全称' },
      { zh: '简称', en: 'short', type: 'string*', note: '【作用】HUD与按钮简称' },
      { zh: '魔物生命倍率', en: 'life', type: 'float*', note: '【作用】怪物血量倍率' },
      { zh: '魔物攻击倍率', en: 'dmg', type: 'float*', note: '【作用】怪物伤害倍率' },
      { zh: '寻宝倍率', en: 'luck', type: 'float*', note: '【作用】掉落品质倍率' },
      { zh: '保底品质加权', en: 'minGradeBoost', type: 'int*', note: '【作用】大箱最低品质提升阶数' },
      { zh: '主题色', en: 'color', type: 'string*', note: '【作用】阶级主题色 HEX' },
      { zh: '解锁说明', en: 'unlockTip', type: 'string*', note: '【作用】未解锁时的提示文案' },
      { zh: '整箱保底', en: 'chestGuaranteeJson', type: 'json', note: '【作用】箱子边长 → 材料或收藏品的指定品质索引。空白表示无整箱保底，不改变单次判定。' }
    ],
    rows: [
      { id: 4101, tierIdx: 0, roman: 'Ⅰ', name: 'Ⅰ 阶 · 初临', short: 'Ⅰ 初临', life: 1, dmg: 1, luck: 1, minGradeBoost: 0, color: '#8ce8ca', unlockTip: '默认开放' },
      { id: 4102, tierIdx: 1, roman: 'Ⅱ', name: 'Ⅱ 阶 · 侵蚀', short: 'Ⅱ 侵蚀', life: 1.45, dmg: 1.25, luck: 1.3, minGradeBoost: 1, color: '#f7c46c', unlockTip: '在 Ⅰ 阶击败四首领解锁' },
      { id: 4103, tierIdx: 2, roman: 'Ⅲ', name: 'Ⅲ 阶 · 永夜', short: 'Ⅲ 永夜', life: 2.15, dmg: 1.55, luck: 1.65, minGradeBoost: 2, color: '#ff7c6e', unlockTip: '在 Ⅱ 阶击败四首领解锁', chestGuaranteeJson: '{"5":3}' }
    ]
  },
  {
    name: 'achievement',
    columns: [
      { zh: '成就ID', en: 'id', type: 'int*', note: '【作用】守夜成就5位主键（31001起）' },
      { zh: '成就句柄', en: 'code', type: 'string*', note: '【作用】兼容存档的成就键名' },
      { zh: '成就名称', en: 'name', type: 'string*', note: '【作用】展示名称' },
      { zh: '达成描述', en: 'desc', type: 'string*', note: '【作用】达成条件描述' },
      { zh: '赏金金币', en: 'gold', type: 'int*', note: '【作用】领赏奖励金币' },
      { zh: '称号奖励', en: 'title', type: 'string', note: '【作用】可佩戴称号，留空无称号' }
    ],
    rows: [
      { id: 31001, code: 'firstBoss', name: '初斩首领', desc: '击败任意 1 位秘境首领', gold: 40, title: '初阶守夜' },
      { id: 31002, code: 'clear4', name: '长夜终结者', desc: '单局击败全部 4 位首领通关', gold: 80, title: '长夜终结' },
      { id: 31003, code: 'noHitBoss', name: '无伤斩首', desc: '单场首领战未受生命伤害将其击败', gold: 120, title: '无伤剑圣' },
      { id: 31004, code: 'crit300', name: '破界重击', desc: '单次暴击伤害达到 300 以上', gold: 80, title: '' },
      { id: 31005, code: 'parry20', name: '铁壁反制', desc: '累计触发 20 次完美招架', gold: 90, title: '招架宗师' },
      { id: 31006, code: 'tier2', name: '侵蚀踏足', desc: '解锁世界阶级 Ⅱ 阶 · 侵蚀', gold: 100, title: '' },
      { id: 31007, code: 'tier3', name: '永夜同行', desc: '解锁世界阶级 Ⅲ 阶 · 永夜', gold: 160, title: '永夜行者' },
      { id: 31008, code: 'cov2', name: '暗月契约者', desc: '携带至少 2 条暗月契约四首领通关', gold: 200, title: '暗月征服' },
      { id: 31009, code: 'rushWin', name: '擂台制霸', desc: '通关一次首领连战擂台', gold: 150, title: '连战冠军' },
      { id: 31010, code: 'riftOut', name: '裂隙脱险', desc: '通过撤离裂隙坚守 15 秒安全回营', gold: 80, title: '' },
      { id: 31011, code: 'richRun', name: '满载而归', desc: '单局安全带出价值 ≥ 1000 金的战利品', gold: 120, title: '烬月大亨' },
      { id: 31012, code: 'score2500', name: '精锐武装', desc: '全身装备总评分达到 2500', gold: 100, title: '' },
      { id: 31013, code: 'score5000', name: '神话降临', desc: '全身装备总评分达到 5000', gold: 220, title: '神话守夜' },
      { id: 31014, code: 'set4', name: '套装共鸣', desc: '同时激活任意 4 件套装备共鸣', gold: 100, title: '' },
      { id: 31015, code: 'plus9', name: '登峰造极', desc: '将任意一件 Ⅲ 阶装备强化至 +9', gold: 180, title: '' },
      { id: 31016, code: 'museum12', name: '古物鉴赏', desc: '珍藏馆永久陈列达到 18 种', gold: 90, title: '' },
      { id: 31017, code: 'museum24', name: '馆藏名家', desc: '珍藏馆永久陈列达到 36 种', gold: 150, title: '' },
      { id: 31018, code: 'museumAll', name: '烬月博物官', desc: '珍藏馆永久陈列全部 75 种藏品', gold: 500, title: '烬月博物官' },
      { id: 31019, code: 'camp10', name: '烬火初兴', desc: '营地建设总等级达到 10 级', gold: 100, title: '营地执政' },
      { id: 31020, code: 'abyss5', name: '初探深渊', desc: '通关无尽深渊第 5 层首领', gold: 100, title: '' },
      { id: 31021, code: 'abyss10', name: '深渊行者', desc: '通关无尽深渊第 10 层首领', gold: 180, title: '深渊行者' },
      { id: 31022, code: 'abyss20', name: '无尽主宰', desc: '通关无尽深渊第 20 层首领', gold: 320, title: '无尽主宰' }
    ]
  }
]);

// 6. locale.xlsx (UI Text & Tips)
await writeStyledWorkbook(resolve(TABLES, 'locale.xlsx'), [
  {
    name: 'ui_text',
    columns: [
      { zh: '文案ID', en: 'id', type: 'int*', note: '【作用】7位文案唯一主键（1000001起）' },
      { zh: '文案键', en: 'code', type: 'string*', note: '【作用】代码索引句柄' },
      { zh: '中文文本', en: 'zh', type: 'string*', note: '【作用】简体中文显示文案' }
    ],
    rows: [
      { id: 1000001, code: 'camp_title', zh: '余烬营地 · 烬月城长街' },
      { id: 1000002, code: 'camp_hint_pc', zh: 'WASD 沿长街漫步 · 点击摊位或靠近按 G 交互' },
      { id: 1000003, code: 'camp_hint_touch', zh: '滑动摇杆漫步长街 · 点击摊位或传道堂交互' },
      { id: 1000004, code: 'mercy_msg', zh: '至少别赤手空拳走进长夜。' },
      { id: 1000005, code: 'gm_chest_guarantee', zh: '整箱保底 · 至少 1 件{grade}材料或收藏品。上表只统计单次判定。' },
      { id: 1000006, code: 'm5_held', zh: '本次待赎' },
      { id: 1000007, code: 'm5_saved', zh: '保留金币' },
      { id: 1000008, code: 'm5_lost', zh: '真正遗失' },
      { id: 1000009, code: 'm5_forfeit', zh: '丢弃将取消本趟赎回资格，再次点击确认' },
      { id: 1000010, code: 'm5_sell', zh: '出售将取消 {count} 件带入装备的本趟赎回资格，再次点击确认' },
      { id: 1000011, code: 'm5_covered', zh: '带入 · 阵亡可赎' },
      { id: 1000012, code: 'm5_mercy', zh: '救济 · 阵亡消失' },
      { id: 1000013, code: 'm5_warning', zh: '阵亡保留剩余金币、保险匣和已寄送物。带入装备可赎，新战利品暴露时遗失。' },
      { id: 1000014, code: 'm5_estimate', zh: '带入 {count} 件 · 全部赎回预计 {fee} 金' },
      { id: 1000015, code: 'm5_past', zh: '旧远征结算' },
      { id: 1000016, code: 'm5_safe_exit', zh: '离营时已在匣内，本趟取出后阵亡将遗失' },
      { id: 1000017, code: 'm5_capacity', zh: '保管记录接近存档容量，请先整理装备并导出备份。' },
      { id: 1000018, code: 'm5_mercy_lost', zh: '救济武器已遗失，不计入金币损失' },
      { id: 1000019, code: 'm5_next', zh: '下趟出征' },
      { id: 1000020, code: 'm5_redeem', zh: '装备赎回' },
      { id: 1000021, code: 'm5_relief', zh: '余烬救济' },
      { id: 1000022, code: 'm5_visit', zh: '去牧师处' },
      { id: 1000023, code: 'm5_empty', zh: '暂无待赎装备' },
      { id: 1000024, code: 'm5_keep', zh: '牧师永久保管原件。按离营时的营地卖价取回，锁定、强化和符文都会保留。' },
      { id: 1000025, code: 'm5_loan', zh: '免费领取并直接装备。可以积累熟练度，不能出售、拆解、加工或寄送。阵亡时若留在身上，这把武器会消失。' },
      { id: 1000026, code: 'm5_coin', zh: '金币 · 阵亡保留' },
      { id: 1000027, code: 'm5_old_loss', zh: '这一趟按旧约结算。损失和保住的东西都记在[[gold:战报]]里。' },
      { id: 1000028, code: 'm5_old_next', zh: '下次出发时，剩下的金币能随你回来。带出去的装备可以找我[[gold:赎回]]，没武器就来挑一把。' },
      { id: 1000029, code: 'm5_classic', zh: '出发时穿戴的原件和保险匣里的东西能保住。随身金币和其他暴露的物品，阵亡时会丢失。' },
      { id: 1000030, code: 'm5_classic_knife', zh: '若你没有武器，连置办武器的钱也不够，我会给你一对救急的双匕。' },
      { id: 1000031, code: 'm5_mail', zh: '这里仅取回旧打捞邮件，费用沿用原价。新远征的待赎装备由牧师保管。' },
      { id: 1000032, code: 'm5_cancel_gear', zh: '继续出售将放弃以下装备本趟的赎回资格' },
      { id: 1000033, code: 'm5_coverage', zh: '只登记出发时穿戴及行囊里的自有装备。已在匣内的装备取出后，本趟阵亡会遗失。' },
      { id: 1000034, code: 'm5_loan_offer', zh: '没有可用武器？可以免费挑一把已解锁的普通武器。' },
      { id: 1000035, code: 'm5_past_gear', zh: '按旧约保留穿戴' },
      { id: 1000036, code: 'm5_declined', zh: '已放弃 · 本趟不可赎' },
      { id: 1000037, code: 'm5_unsaved', zh: '本局获得 · 阵亡遗失' },
      { id: 1000038, code: 'm5_rebuild', zh: '重建总览' },
      { id: 1000039, code: 'm5_saved_fee', zh: '已赎回 {count} 件，支付 {fee} 金。{dest}' },
      { id: 1000040, code: 'm5_equipped', zh: '已免费装备{weapon}。' },
      { id: 1000041, code: 'm5_cash_hint', zh: '优先使用行囊金币，不足时补扣仓库金币。' },
      { id: 1000042, code: 'm5_recover_all', zh: '全部赎回' },
      { id: 1000043, code: 'm5_return_one', zh: '赎回此件' },
      { id: 1000044, code: 'm5_review_all', zh: '确认赎回历次全部装备' },
      { id: 1000045, code: 'm5_save_failure', zh: '存档状态已改变。请重新载入，核对后再操作。' },
      { id: 1000046, code: 'm5_paused', zh: '新远征维护中。已出发的远征仍可结清，牧师可办理赎回与救济。' },
      { id: 1000047, code: 'm7_discover', zh: '发现' },
      { id: 1000048, code: 'm7_story', zh: '长夜吞噬了王城，却将整轮血月，凝结在了这一寸晶石之中。' },
      { id: 1000049, code: 'm7_caption', zh: '长夜之中，唯一不灭的光。' },
      { id: 1000050, code: 'm7_skip', zh: '跳过' },
      { id: 1000051, code: 'm7_protect', zh: '首次带回后永久留念。可寄送、可存入保险匣，行商不收购。' },
      { id: 1000052, code: 'm7_sale', zh: '原件将移除，已解锁的纪念永久保留。再次点击确认出售' },
      { id: 1000053, code: 'm7_first', zh: '首次带回' },
      { id: 1000054, code: 'm7_again', zh: '再次带回' },
      { id: 1000055, code: 'm7_safe', zh: '保险匣保住' },
      { id: 1000056, code: 'm7_sent', zh: '已寄回' },
      { id: 1000057, code: 'm7_title', zh: '执月者' },
      { id: 1000058, code: 'm7_title_unlocked', zh: '已解锁称号 · 执月者' },
      { id: 1000059, code: 'm7_altar', zh: '血月圣坛' },
      { id: 1000060, code: 'm7_exhibit', zh: '终极珍藏' },
      { id: 1000061, code: 'm7_replay', zh: '重播演出' },
      { id: 1000062, code: 'm7_zone', zh: '发现地区' },
      { id: 1000063, code: 'm7_trips', zh: '累计带回' },
      { id: 1000064, code: 'm7_unknown', zh: '未记录' },
      { id: 1000065, code: 'm7_legacy', zh: '旧档已带回' },
      { id: 1000066, code: 'm7_since', zh: '更新后 {n} 次' },
      { id: 1000067, code: 'm7_times', zh: '{n} 次' },
      { id: 1000068, code: 'm7_locked', zh: '首次带回后永久点亮' },
      { id: 1000069, code: 'm7_origin', zh: '世界Ⅱ阶起，探索各地搜点。' },
      { id: 1000070, code: 'm7_memorial', zh: '纪念影像 · 不消耗原件' },
      { id: 1000071, code: 'm7_copies', zh: '持有 ×{n}' },
      { id: 1000072, code: 'm7_pending', zh: '待领 ×{n}' },
      { id: 1000073, code: 'm7_art_error', zh: '展台暂未载入，仍可查看档案。' },
      { id: 1000074, code: 'm7_sold', zh: '原件已不在手中，纪念永久保留。' },
      { id: 1000075, code: 'm7_preview', zh: '原件可出售，不可陈列。' },
      { id: 1000076, code: 'm7_book', zh: '珍藏馆' },
      { id: 1000077, code: 'm7_sets', zh: '主题套组' },
      { id: 1000078, code: 'm7_milestones', zh: '陈列里程碑' },
      { id: 1000079, code: 'm7_track', zh: '追踪' },
      { id: 1000080, code: 'm7_untrack', zh: '取消追踪' },
      { id: 1000081, code: 'm7_ready', zh: '可陈列列表' },
      { id: 1000082, code: 'm7_large', zh: '大型珍宝' },
      { id: 1000083, code: 'm7_back', zh: '关闭' },
      { id: 1000084, code: 'm7_mythic', zh: '神话' }
    ]
  }
]);

// 7. item.xlsx — the column declarations are shared by the headers and row mapper.
const shapeLabels = '矩形 扇形 环形 蓄力扇形 单点弹道 穿透弹道 扇形散射 落点圆形';
const enums = {
  tierGroup:'基础默认 进阶解锁', rangeTier:'较短 短 中等 长 较长 远 较远 极远',
  lightShape:shapeLabels, heavyShape:shapeLabels,
  traitType:'剑势格挡 双匕割裂 月舞动量 枪尖控距 蓄力霸体半圆 魔能飞剑引爆 深渊触手升温浮游 刀意居合见切 双轮弹巢腾空倾泻 箭簇穿星连锁 三元素调和法阵 击飞撞墙丧钟 双向钩锁死神处决 接刃魔法爆弹',
  group:'通用进攻 专属伤害 进攻功能 生存机动 探索收益', valType:'百分比 固定整数',
  bucket:'非直接乘区 - 通用增伤 专属伤害 暴击操作 目标易伤破防',
  grade:'史诗 传说 神话', slotKind:'武器 防具 饰品'
};
function itemSheet(name, schema, values) {
  const columns = ('id:主键:int* '+schema).split(/\s+/).map(field=>{
    const [en,zh,type='string*'] = field.split(':');
    const start = en==='grade'?2:en==='bucket'?0:1;
    const note = enums[en]?.split(' ').map((s,i)=>s==='-'?'':(i+start)+' = '+s).filter(Boolean).join('\n');
    return {en,zh,type,note:note||'【作用】'+zh+'（'+en+'）'};
  });
  const rows=values.map(values=>{
    if(values.length!==columns.length)throw new Error(name+' 缺少列 '+values[0]);
    return Object.fromEntries(columns.map(({en},i)=>[en,values[i]??'']));
  });
  return {name,columns,rows};
}
const stat=(txt,stat)=>JSON.stringify({txt,stat});
const proc=(proc,txt,stat)=>JSON.stringify({proc,txt,stat});
const runes=[
    ['runeEmber','赤焰','#ff7b47',proc('burn','点燃 35% · 双嵌 65% 且燃烧增伤 25%'),proc('fireThorns','受击释放反伤火环 · 双嵌增伤 60%'),stat('持续伤害 +18%',{dotDmg:.18}),'runeEdge'],
    ['runeFrost','寒霜','#7ce4ff',proc('chill','重击附寒霜减速与冻伤 · 双嵌易伤 +10%'),stat('减伤 +5%',{armor:.05}),stat('暴击率 +6%',{crit:.06}),'runeTitan'],
    ['runeTempest','疾雷','#ffe066',stat('攻速 +9%',{speed:.09}),stat('闪避减耗 −12%',{dodgeSave:.12}),stat('移速 +5%',{moveSpd:.05}),'runeArcane'],
    ['runeVamp','血契','#ff637d',stat('吸血 +2.2%',{leech:.022}),stat('最大生命 +8%',{maxHpPct:.08}),proc('killHeal','击杀回复 4% 生命 · 双嵌 7%'),'runeGreed'],
    ['runeArcane','秘法','#c796ff',stat('奥术伤害 +20%',{magic:.20}),stat('冷却 −8%',{haste:.08}),stat('奥术伤害 +14% · 冷却 −4%',{magic:.14,haste:.04}),'runeThunder'],
    ['runeTitan','泰坦','#f7c46c',stat('首领增伤 +16%',{bossDmg:.16}),proc('parryShield','招架回耐 +10 · 完美招架获 8% 护盾',{parrySt:10}),stat('破防 +6%',{breakDef:.06}),'runeAegis'],
    ['runeGreed','贪婪','#ffd55a',proc('killGold','露天拾金 +10% · 双嵌共 +17%'),proc('fastSearch','搜箱速度 +25% · 双嵌 +45%'),stat('寻宝率 +14%',{luck:.14}),'runePlague'],
    ['runeEdge','锋刃','#fff4a8',stat('武器伤害 +16%',{weaponDmg:.16}),stat('攻击力 +9%',{atkPct:.09}),stat('武器伤害 +12% · 攻速 +5%',{weaponDmg:.12,speed:.05}),'runeEclipse'],
    ['runeEclipse','蚀月','#ff5868',stat('暴击伤害 +26%',{critDmg:.26}),stat('减伤 +5% · 最大生命 +8%',{armor:.05,maxHpPct:.08}),stat('暴击率 +7% · 暴伤 +18%',{crit:.07,critDmg:.18})],
    ['runeThunder','惊蛰','#8ef6ff',proc('thunder','追加伤害 +24% · 暴击 20% 落雷',{extraDmg:.24}),proc('dodgeArc','极限闪避释放电弧追加波'),stat('追加伤害 +18% · 闪避减耗 −8%',{extraDmg:.18,dodgeSave:.08})],
    ['runePlague','噬魂','#62f09c',proc('longDot','持续伤害 +24% · 异常持续时间 +25%',{dotDmg:.24}),proc('poisonNova','受击释放剧毒新星'),stat('持续伤害 +18% · 冷却 −6%',{dotDmg:.18,haste:.06})],
    ['runeAegis','不朽','#ffbe98',stat('攻击力 +13%',{atkPct:.13}),stat('最大生命 +12% · 吸血 +1.5%',{maxHpPct:.12,leech:.015}),stat('攻击力 +8% · 减伤 +4%',{atkPct:.08,armor:.04})]
].map(([code,name,color,weapon,armor,acc,target],i)=>
  [7301+i,code,name+'符文',2+Math.floor(i/4),color,weapon,armor,acc,target]);
await writeStyledWorkbook(resolve(TABLES,'item.xlsx'),[
  itemSheet('weapon_family','code:句柄 name:武器名称 tierGroup:解锁层级:enum* rangeTier:距离档:enum* lightShape:轻击形状:enum* heavyShape:重击形状:enum* baseReach:基础射程:int* baseSpeed:攻速系数:float* baseAtkMul:攻击系数:float* innerEnd:内圈终点:float innerMul:内圈倍率:float sweetStart:优势区起点:float sweetMul:优势倍率:float traitType:机制:enum* hookStat:转模属性 hookDesc:转模说明 affixBias:倾向词条:string[] branchAName:流派甲 branchADesc:甲说明 branchBName:流派乙 branchBDesc:乙说明',[
    [5001,"sword","长剑",1,3,1,1,68,1,1,0,1,0,1,1,"parrySt","以守代攻：每 1 点「招架回耐」使剑势重击与弹反波伤害 +3%","parrySt|weaponDmg|critDmg|atkPct","剑势反制","招架触发高爆突刺","连斩御风","3 段轻击附加中距剑气波，偏持续压制"],
    [5002,"knife","双匕",1,1,1,1,48,1.38,0.72,0,1,0,1,2,"crit","致命连刃：轻击暴击额外 +1 层割裂，溢出 80% 暴率 1:2 转暴伤","crit|extraDmg|speed|atkPct","暗影刺杀","穿背 5 层直伤满爆","剧毒涂刃","印记改为可传染剧毒，击杀向周围扩散叠层，转型清群毒刺"],
    [5003,"sabre","弯刀",1,2,2,3,60,1.15,0.88,0,1,0,1,3,"moveSpd","疾风借势：额外「移动速度%」按 3.5× 转月舞斩击伤 + 1× 月舞攻速","weaponDmg|moveSpd|speed|critDmg","流风收割","月舞叠攻速移速 + 360° 续航","血月乱舞","重击改造成可移动引导旋风斩，持续挂流血"],
    [5004,"spear","逐风枪",1,5,1,1,102,0.82,1.12,0.45,0.75,0.65,1.35,4,"speed","贯锋破军：枪尖自带 30% 穿透；额外「攻速」100% 转枪尖暴伤","weaponDmg|speed|critDmg|atkPct","破阵枪尖","控距甜点暴击串敌","旋风御敌","重击改为原地高速舞枪，弹飞飞弹并击退近身怪"],
    [5005,"axe","断首斧",1,4,2,4,82,0.64,1.48,0,1,0,1,5,"maxHpPct","泰山压顶：每 +1%「最大生命%」使重击/蓄力 +2.2%；攻速半转蓄力","weaponDmg|maxHpPct|breakDef|critDmg","裂地碎甲","蓄力半圆霸体挂易伤","狂战连劈","取消蓄力，改为消耗耐力/生命的高速二连重砸"],
    [5006,"arcaneBlade","魔能剑",2,1,1,8,48,1,0.92,0,1,0,1,6,"haste","御剑连鸣：「冷却缩减」按 75% 同步缩短魔能飞剑自动穿刺间隔","magic|extraDmg|speed|haste","精锐三剑（御剑炮台流）","场上飞剑上限 3 把，每把享有高单发伤害、高攻速与更长驻留（10s），主打自动索敌持续高压输出（主吃 奥术伤害）","万剑归宗（集群核爆流）","场上飞剑上限扩至 6 把（单把倍率下调防超模），重击消耗全部 6 把飞剑汇聚引爆，按剑数叠乘爆炸半径与伤害（主吃 追加伤害）"],
    [5007,"abyssGrimoire","吸能咒书",2,6,5,5,175,0.72,0.6,0,1,0,1,7,"haste","深渊永动：DOT 不暴击；「冷却缩减」按 85% 加速升温与浮游脉冲","dotDmg|haste|magic|atkPct","深渊熔炉（极致单体融化流）","满阶升温上限拔高至 7.5×，3 触手齐吸同目标附加虚空易伤 +15% 与生命汲取（主吃 持续伤害 + 奥术伤害）","噬能瘟疫（连锁清群传染流）","被吸目标死亡触发范围虚空爆裂（追加伤害），并将触手与 50% 升温进度传染给附近新目标（主吃 持续伤害 + 追加伤害）"],
    [5008,"katana","太刀",2,3,1,1,74,1.1,0.92,0,1,0,1,8,"dodgeSave","踏影见切：每 1%「闪避减耗」使见切疾刺与路径刀花伤 +1.8%","dodgeSave|extraDmg|critDmg|weaponDmg","樱花见切（极致追加连闪流）","穿刺见切时路径刀花数量翻倍并挂流血，且成功见切返还 5 点刀意无缝连环居合（主吃 追加伤害 + 暴伤）","绯月一闪（蓄力贯穿重击流）","蓄力越久穿刺本体倍率飙升（最高 2.2×）并附带 35% 穿透，未触发见切也在终点绽放巨型绯月刀花（主吃 武器伤害 + 破防）"],
    [5009,"dualRevolvers","双持左轮",2,6,5,5,175,1.3,0.65,0,1,0,1,9,"dodgeSave","疾影双轮：攻速同步加速换弹；每 1%「闪避减耗」使滑步双射 +2%","extraDmg|dodgeSave|speed|critDmg","狂风枪斗（闪避追加流）","特殊闪避左右双射升级为穿甲爆弹（溅射 追加伤害），且触发极限闪避瞬间补满 12 发弹匣（主吃 追加伤害 + 暴击）","绯红弹雨（满匣倾泻流）","弹匣上限扩至 16 发，腾空减伤提至 40%（仍会被首领重招打落），倾泻附带「灼银弹」挂燃烧，最后 2 发必暴火爆（主吃 武器伤害 + 持续伤害）"],
    [5010,"moonBow","狩月重弓",2,8,5,6,320,0.72,1.38,0.28,0.7,0.66,1.35,10,"speed","蓄势贯星：攻速加速拉弦；完美松弦必暴+40%穿透+远端暴伤放大","weaponDmg|critDmg|speed|extraDmg","穿星狙杀（远端一箭流）","强化完美松弦远端暴伤与穿透递增，每多穿 1 敌伤害 +20%（主吃 武器伤害 + 暴伤）","银簇爆散（连锁清屏流）","轻击一次钉入 2 枚月银箭簇，重箭震碎箭簇的溅射半径与连锁范围大幅扩大（主吃 追加伤害 + 攻速）"],
    [5011,"eclipseStaff","星蚀权杖",2,7,5,8,240,0.95,0.88,0,1,0,1,11,"haste","星轨加速：「冷却缩减」按 85% 缩短星蚀法阵延迟并驱动技能循环","magic|haste|critDmg|speed","星陨单极（同印核爆流）","允许连续存 2 枚相同元素印记（火火极大燃烧 DOT、冰冰极寒大圆、雷雷高频天雷追加），简化节奏专注单赛道极端放大","混沌三响（元素反应大师流）","轻击轮转攻速 +15%，重击触发 火冰/火雷/冰雷 元素反应后立即缩短全部技能 CD 1.5s（主吃 奥术伤害 + 冷却）"],
    [5012,"tollHammer","丧钟巨锤",2,4,1,8,80,0.6,1.52,0,1,0,1,12,"breakDef","震钟碎骨：每 1%「破防」使撞击与余震追加伤 +2.2%；攻速半转破韧","breakDef|extraDmg|weaponDmg|maxHpPct","撼地保龄（撞击控制流）","重击击飞力道与碰撞二次碎裂范围大幅提高，连环撞击多名敌人时伤害递增（主吃 追加伤害 + 破防）","镇魂丧钟（首领余震流）","重击改为原地超大范围五重丧钟震荡波，不依赖墙体也能对单体首领打出恐怖总伤与护盾转化（主吃 武器伤害 + 防反护盾）"],
    [5013,"moonScythe","噬月链镰",2,5,2,6,95,0.8,1.15,0,1,0,1,13,"leech","血祭收割：每 1%「吸血」直接使死神处决与流血伤害 +12%","leech|weaponDmg|dotDmg|extraDmg","死神收割（极限处决流）","强化斩杀线与「收割斩杀」追加伤倍率，击杀刷新钩锁 CD 并短时大幅提速（主吃 武器伤害 + 追加伤害）","血链绞杀（鲜血持续流）","铁链勾中目标后保留 4s 血链链接，期间持续抽取生命并高频叠加流血（主吃 持续伤害 + 吸血）"],
    [5014,"arcaneChakram","魔法旋刃",2,6,5,7,185,1.15,0.72,0,1,0,1,14,"moveSpd","动能旋爆：爆弹双吃奥术+追加；每 1%「移速」使爆弹 +4% 且利接刃","magic|extraDmg|moveSpd|dotDmg","连环接刃（爆弹核爆流）","旋刃上限扩至 4 枚，重击 3 刃回弹落点排布为顺滑连跳弧线，连续接刃每层使下一颗魔法爆弹增伤 +18% 并扩大半径（主吃 奥术伤害 + 追加伤害 + 暴伤）","绞魂月轮（滞空切割流）","滞空停留时间翻倍（0.65s → 1.30s）并附流血与减速，最多 3 枚在同目标叠加锯切，接刃爆弹改为立即引爆目标残留的持续伤害（主吃 持续伤害 + 追加伤害）"]
  ]),
  itemSheet('affix_def','code:句柄 name:词条 group:类别:enum* valType:数值类型:enum* baseVal:基准值:float* cap:上限:float bucket:乘区:enum* isNeg:负向显示:bool',[
    [7001,"atkPct","攻击力%",1,1,0.08,null,2,0],
    [7002,"weaponDmg","武器伤害%",2,1,0.12,null,3,0],
    [7003,"magic","奥术伤害%",2,1,0.16,null,3,0],
    [7004,"dotDmg","持续伤害%",2,1,0.18,null,3,0],
    [7005,"extraDmg","追加伤害%",2,1,0.18,null,3,0],
    [7006,"speed","攻速",3,1,0.07,null,0,0],
    [7007,"crit","暴击率",3,1,0.05,0.95,4,0],
    [7008,"critDmg","暴击伤害",3,1,0.16,null,4,0],
    [7009,"haste","冷却缩减",3,1,0.07,0.64,0,1],
    [7010,"breakDef","破防",3,1,0.04,null,5,0],
    [7011,"bossDmg","首领增伤",3,1,0.1,null,5,0],
    [7012,"maxHpPct","最大生命%",4,1,0.06,null,0,0],
    [7013,"leech","吸血",4,1,0.015,null,0,0],
    [7014,"parrySt","招架回耐",4,2,6,null,0,0],
    [7015,"dodgeSave","闪避减耗",4,1,0.08,null,0,1],
    [7016,"moveSpd","移动速度",4,1,0.03,null,0,0],
    [7017,"luck","寻宝率",5,1,0.08,null,0,0]
  ]),
  itemSheet('mythic_mod','code:句柄 name:神话词条 desc:效果',[
    [7101,"execute","处决","对生命低于 25% 的敌人伤害 +35%（首领 +18%）"],
    [7102,"echoCast","法术回响","释放 Q/E/R 技能有 22% 概率立即返还 40% 冷却"],
    [7103,"critCd","暴击急流","暴击命中使全部技能冷却 −0.3 秒（0.5s 触发间隔）"],
    [7104,"bloodShield","血盾庇护","每累计造成 180 伤害自动获得 4% 最大生命护盾"],
    [7105,"greedBlade","横财之锋","搜箱速度 +10%，寻宝率 +12%"],
    [7106,"unstoppableHeavy","势不可挡","重击伤害 +20% 并强化破防与打断效果"],
    [7107,"extraEcho","追魂回响","追加伤害 +25%，每触发 3 次追加伤害回复 8 耐力"],
    [7108,"dotSpread","蚀骨蔓延","持续伤害 +22%，击杀时向附近传染 50% 剩余层数"],
    [7109,"deepBreak","碎防重破","破防额外降低 8% 减伤，持续时间延长 2 秒"]
  ]),
  itemSheet('set_def','code:句柄 name:套装 color:颜色 items:部件:string[]* b2:两件效果 b4:四件效果',[
    [7201,"watch","守夜铁壁","#f4c977","soulPlate|muteBell|crownHelm|greaves|gauntlets","招架额外回耐 +25，格挡减伤额外 +15%","完美招架释放守夜震波（220% 范围追加伤害 + 12% 生命护盾）"],
    [7202,"frost","霜林游侠","#7ce4ff","snowCoat|prismDrop|frostCrown|galeBoots|gloves","对冰冻目标暴击 +15%，移速 +6%","暴击命中非首领 30% 概率冻结 1.2 秒并爆发冰刺溅射追加伤害"],
    [7203,"blood","血契狂战","#ff7a84","plate|ashVisor|emberTreads|bloodGrips|ring","重击伤害 +18%，装备吸血效率 +30%","生命低于 55% 时攻击 +22%，重击命中获得 8% 生命护盾"],
    [7204,"astral","星界秘法","#c796ff","robe|orbitRing|hood|striders|runicGloves","奥术伤害 +18%，冷却缩减 +8%（总上限 64%）","释放技能后向最近敌人发射追踪星矢（135% 奥术伤害）"],
    [7205,"ember","烬焰审判","#ff8e47","cinderMail|pendant|cinderHelm|ashBoots|cinderGrips","重击与技能命中附带 3 秒灼烧，灼烧持续伤害 +35%","命中燃烧目标每累计 3 次触发「烬焰审判」范围焰爆（210% 追加伤害并引燃周围）"],
    [7206,"raider","夜行掠夺者","#5cf0b8","mossGreaves|brace|raiderMask|boots|raiderGloves","移速 +10%、搜箱速度 +30%、寻宝率 +15%","闪避后 2.5 秒内暴击 +25%，远征暴击击杀恢复 4 耐力并有 22% 概率追加材料"]
  ]),
  itemSheet('rune_def','code:句柄 name:符文 grade:品质:enum* color:颜色 weaponJson:武器效果:json* armorJson:防具效果:json* accJson:饰品效果:json* fuseTarget:合成目标:string',runes),
  itemSheet('runeword_def','code:句柄 name:共鸣 slotKind:槽位:enum* runeA:符文甲 runeB:符文乙 desc:效果',[
    [7401,'overload','超载炎雷',1,'runeEmber','runeThunder','命中燃烧目标引发雷火追加爆破，冷却 1.2 秒'],
    [7402,'moonEdge','斩月无双',1,'runeEdge','runeEclipse','重击暴击附 20% 单发穿透并回 8 耐'],
    [7403,'scarlet','猩红瘟疫',1,'runePlague','runeVamp','持续伤害享 50% 吸血，击杀传染'],
    [7404,'swiftCast','迅法雷鸣',1,'runeArcane','runeTempest','施放 Q/E/R 后 3 秒攻速和移速 +15%'],
    [7405,'bulwark','守夜圣壁',2,'runeTitan','runeAegis','完美格挡获得 12% 护盾，有盾全伤 +12%'],
    [7406,'afterShock','雷影步',2,'runeTempest','runeThunder','极限闪避留下雷影，0.4 秒后引爆追加雷伤'],
    [7407,'judgement','天罚回响',3,'runeEclipse','runeThunder','追加伤害暴击使全技能冷却 −0.25 秒，间隔 0.5 秒'],
    [7408,'treasury','王庭金库',3,'runeGreed','runeAegis','每携带 500 金币攻击力 +1%，上限 +15%']
  ]),
  itemSheet('unique_def','code:句柄 fam:底材 bossZone:首领区域:int* nativePool:原生池:string[]* desc:规则改写',[
    [7501,"uGreedRing","ring",7,"luck|atkPct|crit|critDmg|extraDmg","背包每占用 8 格，攻击力 +4%、寻宝率 +6%（最高 8 层，当前可随背包负荷动态生效）。"],
    [7502,"uChronoCharm","pendant",0,"haste|dodgeSave|parrySt|atkPct|critDmg","完美闪避或完美招架后，所有技能剩余冷却立即缩短 1.5 秒。"],
    [7503,"uBloodCleaver","axe",2,"weaponDmg|maxHpPct|atkPct|critDmg|breakDef","重击消耗 6% 当前生命，必定暴击并引发 200% 范围血爆。"],
    [7504,"uCrowMantle","robe",6,"dodgeSave|moveSpd|critDmg|atkPct|maxHpPct","闪避后 2.5 秒内移速 +20%，下一次攻击必定暴击并额外 +25% 伤害。"],
    [7505,"uEmberBlade","sword",2,"dotDmg|extraDmg|weaponDmg|atkPct|speed","轻重击必定点燃敌人；命中燃烧目标时触发 75% 范围余烬溅射。"],
    [7506,"uAegisCrown","crownHelm",7,"maxHpPct|parrySt|atkPct|breakDef|leech","每 8 秒自动获得 10% 最大生命护盾；持有护盾期间攻击力 +18%。"],
    [7507,"uPhantomBoots","striders",6,"moveSpd|dodgeSave|extraDmg|speed|crit","搜寻宝箱与尸骸速度 +45%，闪避无敌延长，闪避穿过敌人造成 120% 影斩伤害。"],
    [7508,"uAstralGauntlets","runicGloves",0,"magic|haste|extraDmg|critDmg|atkPct","释放 Q/E/R 技能有 30% 概率追加一次 150% 范围星陨震波并回复 15 耐力。"]
  ]),
  itemSheet('gear_tier','tierIdx:阶位索引:int* label:简称 name:阶位 levelCap:角色上限:int* maxPlus:强化上限:int* atkMul:攻击倍率:float* hpMul:生命倍率:float* defMul:防具倍率:float* modMul:词条倍率:float* coreKey:晶核:string craftGold:打造费用:int* color:颜色',[
    [7601,0,'Ⅰ阶','Ⅰ 阶 · 初临',20,5,1,1,1,1,'',35,'#9edec7'],
    [7602,1,'Ⅱ阶','Ⅱ 阶 · 侵蚀',40,7,1.70,1.70,1.15,1.15,'erodeCore',79,'#f7c46c'],
    [7603,2,'Ⅲ阶','Ⅲ 阶 · 永夜',60,9,2.85,2.85,1.30,1.30,'nightCore',143,'#ff7c6e']
  ])
]);
console.log('✅ Built all 7 standardized Excel workbooks in design/tables/ (story, npc, camp, growth, world, locale, item)');
