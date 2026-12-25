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
      { id: 600322, stageId: 600302, seq: 2, speaker: '牧师 · 赛拉斯', avatar: 'priest', text: '但你必须记住生死铁律：[[red:所有带在身上的装备、行囊、金币与血瓶都无法跨界带出]]；唯独你的[[gold:等级、天赋、营地仓库与贴身保险匣]]能留存于世。' },
      { id: 600323, stageId: 600302, seq: 3, speaker: '牧师 · 赛拉斯', avatar: 'priest', text: '重整旗鼓吧。若你身无长物，余烬总会为你留下一柄救命短剑。' },

      { id: 600401, stageId: 600400, seq: 1, speaker: '牧师 · 赛拉斯', avatar: 'priest', text: '单凭一柄剑无法夺回整座城池。看篝火东西两侧——暗雾之下，昔日[[gold:烬月城长街]]的商铺与工坊废墟仍在。' },
      { id: 600402, stageId: 600400, seq: 2, speaker: '牧师 · 赛拉斯', avatar: 'priest', text: '先去西侧修复那座[[gold:行商货棚废墟]]吧！材料可以[[gold:分批投入工地]]，已捐献的物资即使阵亡也不会丢失。' },

      { id: 600601, stageId: 600600, seq: 1, speaker: '商人 · 绫', avatar: 'merchant', text: '哎呀，烬月城居然真有人重新点起了灯火？这处货棚修得真结实，那我便在此落脚了。' },
      { id: 600602, stageId: 600600, seq: 2, speaker: '商人 · 绫', avatar: 'merchant', text: '以后地下城搜来的战利品尽管卖给我！这里常备[[gold:回城卷轴、闪光卷轴与行囊扩容]]，先送你两张回城卷轴和一瓶血瓶当见面礼。' },
      { id: 600603, stageId: 600600, seq: 3, speaker: '牧师 · 赛拉斯', avatar: 'priest', text: '商路一通，长街便有了生机。接下来你可以自由选择先修复西街的[[gold:守夜库房]]保住家当，或东街的[[gold:铁山锻炉]]强化战力！' },

      { id: 600711, stageId: 600701, seq: 1, speaker: '库房总管 · 巴顿', avatar: 'vault', text: '王室军需官巴顿前来报到！这间地窖加固后滴水不漏，存入[[gold:守夜库房]]的装备、材料与金币在阵亡时绝对安全。' },
      { id: 600712, stageId: 600701, seq: 2, speaker: '库房总管 · 巴顿', avatar: 'vault', text: '等你斩杀首位秘境首领后，我还会为你开启[[gold:装备投保与尸骸打捞]]——再珍贵的神装也不必怕死不敢穿！' },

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
      { id: 1003001, npcCode: 'vault', trigger: 'idle', text: '贵重神装记得存库或投保！' },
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
      { id: 1003, npcId: 1003, ruinName: '塌陷地窖', builtName: '守夜库房', mats: 4, dust: 0, gold: 50, desc: '修复后库房总管·巴顿入驻，开放安全仓库、保险匣升级与后续装备投保打捞。' },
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
      { id: 2005, code: 'abyssAltar', name: '深渊祭坛', icon: '✦', tag: '无尽深渊专属', desc: '铭刻深渊契印，在无尽深渊爬塔中提供攻防增幅、层间回血与奖池倍率加成。', fxList: '深渊攻击 +5% · 护甲 +3% · 奖池 +10% · 层回血 +6%|深渊攻击 +10% · 护甲 +6% · 奖池 +20% · 层回血 +12%|深渊攻击 +16% · 护甲 +9% · 奖池 +32% · 层回血 +18%|深渊攻击 +22% · 护甲 +12% · 奖池 +45% · 层回血 +25%|深渊攻击 +30% · 护甲 +16% · 奖池 +60% · 层回血 +35%' }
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
      { id: 32103, code: 'fury', name: '血棘狂涌剂', reqAlchemyLv: 2, gold: 30, desc: '饮用血瓶后 8 秒内攻击力与技能伤害 +15%。' },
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
      { id: 32205, code: 'star_coin', name: '金秤照途 · 丰饶吉兆', statKey: 'gold', val: 0.18, desc: '本次远征/深渊怪物掉金 +18%。' },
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
      { id: 32302, code: 'box_armor', name: '旧日甲囊（随机防具/饰品）', kind: 1, gold: 120, minGrade: 2, desc: '至少开出史诗（紫）护甲/头盔/战靴/护手/饰品，可出暗金与套装。' },
      { id: 32303, code: 'box_rune', name: '封蜡符筒（高阶符文）', kind: 2, gold: 110, minGrade: 2, desc: '随机开出 1 枚史诗至神话阶符文，有机会直接开出「蚀月符文」。' },
      { id: 32304, code: 'box_relic', name: '黑市秘匣（古物藏品）', kind: 1, gold: 150, minGrade: 2, desc: '随机开出 1 件史诗至神话阶收藏品，助你冲击珍藏馆与高阶扩仓！' },
      { id: 32305, code: 'taboo_blood', name: '猩红禁忌药瓶', kind: 3, gold: 85, minGrade: 3, desc: '下局远征攻击 +18% 且掉金 +20%，但生命上限临时 −12%（双刃剑）。' }
    ]
  }
]);

// 4. growth.xlsx (Class Oaths + Active Skills)
await writeStyledWorkbook(resolve(TABLES, 'growth.xlsx'), [
  {
    name: 'class_oath',
    columns: [
      { zh: '誓约ID', en: 'id', type: 'int*', note: '【作用】单主角职业誓约4位主键（3001起）' },
      { zh: '誓约句柄', en: 'code', type: 'string*', note: '【作用】存入 career.oath 的唯一代码' },
      { zh: '誓约名称', en: 'name', type: 'string*', note: '【作用】职业流派名称' },
      { zh: '流派定位', en: 'role', type: 'string*', note: '【作用】一句话定位标签' },
      { zh: '视觉光色', en: 'color', type: 'string*', note: '【作用】角色披风/护盾/残影色偏 HEX' },
      { zh: '攻击倍率', en: 'powerBonus', type: 'float*', note: '【作用】常驻攻击力加成（如 0.08 = +8%）' },
      { zh: '护甲加成', en: 'armorBonus', type: 'float*', note: '【作用】常驻减伤加成' },
      { zh: '暴击加成', en: 'critBonus', type: 'float*', note: '【作用】常驻暴击率加成' },
      { zh: '冷却缩减', en: 'cdBonus', type: 'float*', note: '【作用】常驻冷却缩减比例' },
      { zh: '吸血加成', en: 'leechBonus', type: 'float*', note: '【作用】常驻生命偷取比例' },
      { zh: '机制被动说明', en: 'passiveDesc', type: 'string*', note: '【作用】核心机制级手感改造说明' },
      { zh: '推荐构筑', en: 'recommend', type: 'string*', note: '【作用】武器与套装搭配建议' }
    ],
    rows: [
      { id: 3001, code: 'templar', name: '圣殿壁垒', role: '招架反击 · 护盾承伤', color: '#ffd978', powerBonus: 0.04, armorBonus: 0.08, critBonus: 0.0, cdBonus: 0.0, leechBonus: 0.0, passiveDesc: '完美招架窗口 +0.08 秒；招架/格挡自动获得 8% 生命圣盾并强化下次重击 +28% 范围震荡伤。', recommend: '长剑 / 巨斧 · 守夜套 · 铁壁冲锋' },
      { id: 3002, code: 'shadow', name: '影月猎手', role: '极速位移 · 绕后流血', color: '#58f0d0', powerBonus: 0.05, armorBonus: 0.0, critBonus: 0.09, cdBonus: 0.04, leechBonus: 0.0, passiveDesc: '翻滚化作幽青疾步（冷却 −18%），闪避后 2.5 秒内暴击率 +14% 且击杀敌人回复 12 耐力。', recommend: '短剑 / 弯刀 · 霜林套 · 影步回旋' },
      { id: 3003, code: 'berserker', name: '猩红狂战', role: '卖血硬刚 · 狂怒吸血', color: '#ff645c', powerBonus: 0.1, armorBonus: 0.0, critBonus: 0.04, cdBonus: 0.0, leechBonus: 0.05, passiveDesc: '已损失生命越多战意越盛（最高额外 +26% 攻击与 +18% 攻速）；重击命中额外回复 4% 生命。', recommend: '断首斧 / 长枪 · 血契套 · 血怒战吼' },
      { id: 3004, code: 'spellblade', name: '星穹魔剑', role: '技能循环 · 剑气连携', color: '#b594ff', powerBonus: 0.04, armorBonus: 0.0, critBonus: 0.04, cdBonus: 0.12, leechBonus: 0.0, passiveDesc: '技能伤害 +16%；每次普攻缩短主动技能剩余冷却 0.35 秒，释放技能后 4 秒内攻击额外 +14%。', recommend: '长剑 / 弯刀 · 星界套 · 霜星坠 / 雷霆链' }
    ]
  },
  {
    name: 'skill_base',
    columns: [
      { zh: '技能ID', en: 'id', type: 'int*', note: '【作用】主动技能5位主键（101xx Q槽 / 102xx E槽 / 103xx R槽）' },
      { zh: '技能句柄', en: 'code', type: 'string*', note: '【作用】对应 skillDefs 键名' },
      { zh: '技能槽', en: 'slot', type: 'string*', note: '【作用】dash(Q) / wheel(E) / star(R)' },
      { zh: '技能名', en: 'name', type: 'string*', note: '【作用】显示名称' },
      { zh: '标签', en: 'tag', type: 'string*', note: '【作用】定位短标签' },
      { zh: '颜色', en: 'color', type: 'string*', note: '【作用】技能主题色 HEX' },
      { zh: '冷却秒', en: 'cd', type: 'float*', note: '【作用】基础冷却时间（秒）' },
      { zh: '倍率', en: 'mul', type: 'float*', note: '【作用】基础伤害倍率' },
      { zh: '作用半径', en: 'radius', type: 'int*', note: '【作用】技能生效半径/距离' },
      { zh: '一阶说明', en: 't1', type: 'string*', note: '【作用】Ⅰ阶效果说明' },
      { zh: '二阶说明', en: 't2', type: 'string*', note: '【作用】Ⅱ阶升级说明' },
      { zh: '三阶说明', en: 't3', type: 'string*', note: '【作用】Ⅲ阶觉醒说明' }
    ],
    rows: [
      { id: 10101, code: 'dash', slot: 'dash', name: '破空斩', tag: '穿透突刺', color: '#5689ff', cd: 4.5, mul: 2.7, radius: 122, t1: '向前无敌突刺，穿透路径敌人造成 270% 技伤。', t2: '基础冷却缩短 0.5 秒；突刺终点触发 95% 风刃爆裂。', t3: '穿过 ≥2 名敌人或命中首领时返还 30% 冷却并回复 12 耐力。' },
      { id: 10102, code: 'shadowStep', slot: 'dash', name: '影步回旋', tag: '绕后暴击', color: '#4ee8c8', cd: 3.8, mul: 2.15, radius: 165, t1: '瞬移至最近敌人身后横斩（215% 技伤，本次 +20% 暴击率并附 4 秒流血）。', t2: '命中后 2.5 秒内移速 +18%、攻速 +15%。', t3: '本次斩击暴击立即返还 40% 冷却，并在起跳点留下 1.8 秒嘲讽影分身。' },
      { id: 10103, code: 'shieldCharge', slot: 'dash', name: '铁壁冲锋', tag: '护盾控场', color: '#f5be5b', cd: 5.5, mul: 2.3, radius: 115, t1: '举盾突进撞晕路径非首领 1.0 秒（230% 技伤），获 12% 生命护盾（4 秒）。', t2: '护盾提升至 18%，撞击非霸体精英/首领额外打断蓄力。', t3: '终点爆发破盾冲击波（110% 技伤）并附加 3 秒 +12% 易伤。' },
      { id: 10201, code: 'wheel', slot: 'wheel', name: '焚环', tag: '烈焰清群', color: '#f43715', cd: 7.0, mul: 2.5, radius: 99, t1: '周身爆发烈焰（250% 技伤），击退并灼烧周围敌人。', t2: '灼烧伤害 +35%；每命中 1 名敌人回复 5 耐力（上限 20）。', t3: '额外引爆二段炎浪（125% 技伤）并在地面留下 3 秒余烬环。' },
      { id: 10202, code: 'thunderChain', slot: 'wheel', name: '雷霆链', tag: '感电连锁', color: '#78d8ff', cd: 6.2, mul: 2.25, radius: 195, t1: '召唤落雷在最多 5 名敌人体间弹跳（225% 技伤并附 4 秒感电）。', t2: '弹跳上限增至 7 次；对已感电目标伤害 +25%。', t3: '仅命中 1 名首领时自动额外劈落 2 道天雷（每道 85% 技伤）。' },
      { id: 10203, code: 'warCry', slot: 'wheel', name: '血怒战吼', tag: '狂怒吸血', color: '#ff6670', cd: 8.5, mul: 1.5, radius: 120, t1: '震退周围敌人（150% 技伤），6 秒内攻击 +22%、吸血 +8%。', t2: '持续时间延长至 8 秒，并附加霸体减伤 12%。', t3: '战吼期间每次暴击延长 0.6 秒持续（至多 +3 秒）并回复 4% 生命。' },
      { id: 10301, code: 'star', slot: 'star', name: '霜星坠', tag: '冰霜爆发', color: '#7ee6ff', cd: 10.0, mul: 3.6, radius: 132, t1: '高空陨落寒星（360% 技伤），大范围冻结/减速敌人。', t2: '作用半径 +20%，对冰冻目标额外触发 95% 碎冰爆裂。', t3: '陨落点残留 4 秒极寒星域，持续减速并每秒造成 65% 冰伤。' },
      { id: 10302, code: 'emberStorm', slot: 'star', name: '余烬陨星阵', tag: '持续轰炸', color: '#ff8e47', cd: 11.5, mul: 4.1, radius: 150, t1: '召唤 5 波火陨持续砸落（总计 410% 技伤并大范围灼烧）。', t2: '陨星波次增至 7 波，每波范围微幅扩大。', t3: '末波巨陨必定暴击并附加 4 秒 +18% 破甲。' },
      { id: 10303, code: 'bloodDomain', slot: 'star', name: '猩红剑域', tag: '斩杀领域', color: '#e85cff', cd: 12.0, mul: 2.9, radius: 135, t1: '展开 5 秒剑气领域（瞬发 290% 技伤），域内攻速 +25%、普攻附带斩击波。', t2: '领域持续延至 6.5 秒，域内暴击伤害 +30%。', t3: '领域结束瞬间引爆终结剑阵，对生命低于 35% 的敌人造成双倍斩杀伤害。' }
    ]
  }
]);

// 5. world.xlsx (World Tiers & Achievements)
await writeStyledWorkbook(resolve(TABLES, 'world.xlsx'), [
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
      { zh: '解锁说明', en: 'unlockTip', type: 'string*', note: '【作用】未解锁时的提示文案' }
    ],
    rows: [
      { id: 4101, tierIdx: 0, roman: 'Ⅰ', name: 'Ⅰ 阶 · 初临', short: 'Ⅰ 初临', life: 1, dmg: 1, luck: 1, minGradeBoost: 0, color: '#8ce8ca', unlockTip: '默认开放' },
      { id: 4102, tierIdx: 1, roman: 'Ⅱ', name: 'Ⅱ 阶 · 侵蚀', short: 'Ⅱ 侵蚀', life: 1.45, dmg: 1.25, luck: 1.3, minGradeBoost: 1, color: '#f7c46c', unlockTip: '在 Ⅰ 阶击败四首领解锁' },
      { id: 4103, tierIdx: 2, roman: 'Ⅲ', name: 'Ⅲ 阶 · 永夜', short: 'Ⅲ 永夜', life: 2.15, dmg: 1.55, luck: 1.65, minGradeBoost: 2, color: '#ff7c6e', unlockTip: '在 Ⅱ 阶击败四首领解锁' }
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
      { id: 1000004, code: 'mercy_msg', zh: '至少别赤手空拳走进长夜。' }
    ]
  }
]);

console.log('✅ Built all 6 standardized Excel workbooks in design/tables/ (story, npc, camp, growth, world, locale)');
