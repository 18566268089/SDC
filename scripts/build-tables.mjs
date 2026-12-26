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
      { id: 600323, stageId: 600302, seq: 3, speaker: '牧师 · 赛拉斯', avatar: 'priest', text: '重整旗鼓吧。若你身无长物，余烬总会为你留下一对救命双匕。' },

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
      { id: 32302, code: 'box_armor', name: '旧日甲囊（随机防具/饰品）', kind: 1, gold: 120, minGrade: 2, desc: '至少开出史诗（紫）上衣/头盔/战靴/护手/饰品，可出暗金与套装。' },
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
      { zh: '减伤加成', en: 'armorBonus', type: 'float*', note: '【作用】常驻减伤加成' },
      { zh: '暴击加成', en: 'critBonus', type: 'float*', note: '【作用】常驻暴击率加成' },
      { zh: '冷却缩减', en: 'cdBonus', type: 'float*', note: '【作用】常驻冷却缩减比例' },
      { zh: '吸血加成', en: 'leechBonus', type: 'float*', note: '【作用】常驻生命偷取比例' },
      { zh: '机制被动说明', en: 'passiveDesc', type: 'string*', note: '【作用】核心机制级手感改造说明' },
      { zh: '推荐构筑', en: 'recommend', type: 'string*', note: '【作用】武器与套装搭配建议' }
    ],
    rows: [
      { id: 3001, code: 'templar', name: '圣殿壁垒', role: '招架反击 · 护盾承伤', color: '#ffd978', powerBonus: 0.04, armorBonus: 0.08, critBonus: 0.0, cdBonus: 0.0, leechBonus: 0.0, passiveDesc: '完美招架窗口 +0.08 秒；招架/格挡自动获得 8% 生命圣盾并强化下次重击 +28% 范围震荡伤。', recommend: '长剑 / 巨斧 · 守夜套 · 铁壁冲锋' },
      { id: 3002, code: 'shadow', name: '影月猎手', role: '极速位移 · 绕后流血', color: '#58f0d0', powerBonus: 0.05, armorBonus: 0.0, critBonus: 0.09, cdBonus: 0.04, leechBonus: 0.0, passiveDesc: '翻滚化作幽青疾步（冷却 −18%），闪避后 2.5 秒内暴击率 +14% 且击杀敌人回复 12 耐力。', recommend: '双匕 / 弯刀 · 霜林套 · 影步回旋' },
      { id: 3003, code: 'berserker', name: '猩红狂战', role: '卖血硬刚 · 狂怒吸血', color: '#ff645c', powerBonus: 0.1, armorBonus: 0.0, critBonus: 0.04, cdBonus: 0.0, leechBonus: 0.05, passiveDesc: '已损失生命越多战意越盛（最高额外 +26% 攻击与 +18% 攻速）；重击命中额外回复 4% 生命。', recommend: '断首斧 / 长枪 · 血契套 · 血月裂地' },
      { id: 3004, code: 'spellblade', name: '星穹魔剑', role: '技能循环 · 剑气连携', color: '#b594ff', powerBonus: 0.04, armorBonus: 0.0, critBonus: 0.04, cdBonus: 0.12, leechBonus: 0.0, passiveDesc: '奥术伤害 +16%；每次普攻缩短主动技能剩余冷却 0.35 秒，释放技能后 4 秒内攻击额外 +14%。', recommend: '长剑 / 弯刀 · 星界套 · 霜星坠 / 雷霆锁链' }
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
      { zh: '残卷物品', en: 'tomeKey', type: 'string', note: '残卷在物品目录中的句柄，空白表示无同名残卷' },
      { zh: '直接研习金币', en: 'goldUnlock', type: 'int', note: '营地直接习得所需金币，0 表示不可直接购买' },
      { zh: '核心伤害类型', en: 'dmgType', type: 'enum*', note: '2=奥术\n3=持续\n4=追加' },
      { zh: '研习条件', en: 'unlockTip', type: 'string*', note: '技能书显示的习得方法' },
      { zh: '一阶说明', en: 't1', type: 'string*', note: '【作用】Ⅰ阶效果说明' },
      { zh: '二阶说明', en: 't2', type: 'string*', note: '【作用】Ⅱ阶升级说明' },
      { zh: '三阶说明', en: 't3', type: 'string*', note: '【作用】Ⅲ阶觉醒说明' }
    ],
    rows: [
      { id: 10101, code: 'dash', slot: 'dash', name: '破空斩', tag: '穿透突刺', color: '#5689ff', cd: 4.5, mul: 2.7, radius: 122, tomeKey: '', goldUnlock: 0, dmgType: 2, unlockTip: '初始掌握', t1: '向前无敌突刺，穿透路径敌人造成 270% 奥术伤害。', t2: '基础冷却缩短 0.5 秒；突刺终点触发 95% 风刃爆裂。', t3: '穿过 ≥2 名敌人或命中首领时返还 30% 冷却并回复 12 耐力。' },
      { id: 10102, code: 'shadowStep', slot: 'dash', name: '影步回旋', tag: '绕后暴击', color: '#4ee8c8', cd: 3.8, mul: 2.15, radius: 165, tomeKey: '', goldUnlock: 0, dmgType: 2, unlockTip: '天赋「锋刃」累计投入 ≥ 6 点自动领悟', t1: '瞬移至最近敌人身后横斩（215% 奥术伤害，本次 +20% 暴击率并附 4 秒流血）。', t2: '命中后 2.5 秒内移速 +18%、攻速 +15%。', t3: '本次斩击暴击立即返还 40% 冷却，并在起跳点留下 1.8 秒嘲讽影分身。' },
      { id: 10103, code: 'shieldCharge', slot: 'dash', name: '铁壁冲锋', tag: '护盾控场', color: '#f5be5b', cd: 5.5, mul: 2.3, radius: 115, tomeKey: 'tomeShield', goldUnlock: 180, dmgType: 2, unlockTip: '古物商兑换「铁壁残卷」或营地 180 金习得', t1: '举盾突进撞晕路径非首领 1.0 秒（230% 奥术伤害），获 12% 生命护盾（4 秒）。', t2: '护盾提升至 18%，撞击非霸体精英/首领额外打断蓄力。', t3: '终点爆发破盾冲击波，造成 110% 追加伤害并附加 3 秒 +12% 易伤。' },
      { id: 10104, code: 'backstepTrap', slot: 'dash', name: '霜影后撤', tag: '后跃布雷', color: '#9be8ff', cd: 4.2, mul: 1.95, radius: 135, tomeKey: '', goldUnlock: 150, dmgType: 4, unlockTip: '击败任意一位首领自动领悟，或在营地花费 150 金习得', t1: '无敌后跃 110 像素。原地冰雷遇敌或 1.5 秒后爆炸，造成 195% 追加伤害并减速 40%，持续 2.5 秒。', t2: '冰雷额外施加 4 秒 10% 破防，并回复 12 耐力。', t3: '后跃触发极限闪避时返还 50% 冷却。' },
      { id: 10201, code: 'wheel', slot: 'wheel', name: '焚环', tag: '烈焰清群', color: '#f43715', cd: 7, mul: 2.5, radius: 99, tomeKey: '', goldUnlock: 0, dmgType: 2, unlockTip: '初始掌握', t1: '向周身爆发烈焰，造成 250% 奥术伤害，击退并附加 3 秒燃烧。', t2: '灼烧伤害 +35%；每命中 1 名敌人回复 5 耐力（上限 20）。', t3: '爆发后脚下留下 3 秒熔炎环，持续灼烧踏入的敌人。' },
      { id: 10202, code: 'bloodCleave', slot: 'wheel', name: '血月裂地', tag: '耗血吸血', color: '#e82d4c', cd: 6.5, mul: 3.4, radius: 112, tomeKey: '', goldUnlock: 0, dmgType: 2, unlockTip: '「锋刃+守誓」合计 ≥ 14 点，或击败任意 1 位首领领悟', t1: '耗 8% 当前生命（不致死），向前砸出大扇形猩红裂波（340% 奥术伤害，附 16% 技能吸血）。', t2: '生命低于 60% 时不耗生命，且裂波伤害额外 +25%。', t3: '命中精英或首领时溢出治疗 100% 转护盾（5 秒），且下次重击增伤 +22%。' },
      { id: 10203, code: 'thunderChain', slot: 'wheel', name: '雷霆锁链', tag: '聚怪感电', color: '#52d2ff', cd: 6.8, mul: 2.1, radius: 155, tomeKey: '', goldUnlock: 0, dmgType: 2, unlockTip: '天赋「星火」累计投入 ≥ 6 点自动领悟', t1: '拉扯周围敌人向身前聚拢（210% 奥术伤害），附加 4 秒感电（受到伤害 +15%）。', t2: '感电敌人受暴击时向周围弹射 45% 电弧（0.4 秒冷却）。', t3: '聚拢 ≥3 名敌人或命中首领时，缩短 Q 与 R 剩余冷却 1.2 秒。' },
      { id: 10204, code: 'plagueNova', slot: 'wheel', name: '蚀毒灾阵', tag: '施毒引爆', color: '#85dd6d', cd: 7.2, mul: 1.8, radius: 110, tomeKey: 'tomePlague', goldUnlock: 0, dmgType: 3, unlockTip: '修复炼金台后购买「蚀毒残卷」，也可从Ⅱ阶以上首领或古物商处获取', t1: '远程投下毒阵，造成 180% 奥术伤害，附加 4 秒剧毒，并引爆已有持续伤害，各结算 2 跳追加伤害。', t2: '灾阵残留 3 秒，持续施毒并使阵内敌人减速 25%。', t3: '引爆增至 3 跳，每引爆一种异常缩短 0.6 秒冷却。' },
      { id: 10301, code: 'star', slot: 'star', name: '霜星坠', tag: '冰冻爆发', color: '#485eff', cd: 11, mul: 4.6, radius: 85, tomeKey: '', goldUnlock: 0, dmgType: 2, unlockTip: '初始掌握', t1: '在目标处落下冰晶，造成 460% 范围奥术伤害并冻结非首领。', t2: '落点留下 3 秒霜域，域内敌人减速 35% 且受重击伤害 +18%。', t3: '砸落 0.8 秒后追加一次冰星追击，造成 220% 追加伤害。' },
      { id: 10302, code: 'astralBarrage', slot: 'star', name: '星陨剑阵', tag: '追踪剑雨', color: '#b67aff', cd: 12.5, mul: 0.85, radius: 215, tomeKey: 'tomeAstral', goldUnlock: 0, dmgType: 2, unlockTip: 'Ⅱ 阶首领掉落或古物商兑换「星陨残卷」习得', t1: '展开 4 秒星界法阵，每 0.5 秒自动发射追踪星剑（共 8 剑，每剑 85% 奥术伤害）。', t2: '发射增至 10 剑，每命中 3 剑触发 105% 追加爆裂。', t3: '法阵期间轻重击附带额外 1 道星剑，每次暴击缩短全技能冷却 0.25 秒。' },
      { id: 10303, code: 'bloodDomain', slot: 'star', name: '狂血领域', tag: '霸体狂暴', color: '#ff3850', cd: 15, mul: 2.6, radius: 96, tomeKey: 'tomeBlood', goldUnlock: 0, dmgType: 2, unlockTip: 'Ⅱ 阶首领掉落或古物商兑换「狂血残卷」习得', t1: '开启 6 秒血誓狂暴：霸体、攻速 +28%、重击加速 25%、全伤 +22%、+8% 吸血。', t2: '开启瞬间释放 260% 猩红震爆，且领域内格挡与闪避耐力消耗减半。', t3: '领域内击杀延长 1 秒（最多 +3 秒），每 5 次命中获得 10% 生命护盾。' },
      { id: 10304, code: 'mirrorEcho', slot: 'star', name: '镜影协奏', tag: '残影复刻', color: '#abfff2', cd: 14, mul: 0.45, radius: 0, tomeKey: 'tomeMirror', goldUnlock: 0, dmgType: 4, unlockTip: 'Ⅱ阶以上首领掉落或古物商兑换「镜影残卷」习得', t1: '召唤 7 秒残影，延迟 0.12 秒复刻轻重击、投射与派生技。残影每击造成 45% 追加伤害。', t2: '残影施加主角全部面板破防，主角移速提高 12%。', t3: '持续结束或再次施放时引爆，造成 240% 追加伤害并回复 25 耐力。' }
    ]
  },
  {
    name: 'skill_glyph',
    columns: [
      { zh: '铭文ID', en: 'id', type: 'int*', note: '主动技能铭文编号，10501 至 10524' },
      { zh: '技能ID', en: 'skillId', type: 'ref<skill_base>*', note: '对应 skill_base.id' },
      { zh: '技能句柄', en: 'skillCode', type: 'string*', note: '必须与所属技能的 code 一致' },
      { zh: '铭文分支', en: 'branch', type: 'enum*', note: '1=铭文A\n2=铭文B' },
      { zh: '铭文句柄', en: 'code', type: 'string*', note: '全表唯一，标识铭文效果' },
      { zh: '铭文名', en: 'name', type: 'string*', note: '研习界面显示名' },
      { zh: '定位', en: 'tag', type: 'string*', note: '技能变体短标签' },
      { zh: '效果说明', en: 'desc', type: 'string*', note: '描述与基础技能的差异' }
    ],
    rows: [
      { id: 10501, skillId: 10101, skillCode: 'dash', branch: 1, code: 'windLunge', name: '疾风连刺', tag: '追击', desc: '命中首领或至少 2 名敌人后，2 秒内可无视冷却再突刺一次，造成 60% 伤害。' },
      { id: 10502, skillId: 10101, skillCode: 'dash', branch: 2, code: 'skyWave', name: '贯空剑气', tag: '远程 · 穿盾', desc: '留在原地，向前斩出射程 240 像素的高速穿透奥术剑波，可穿盾。' },
      { id: 10503, skillId: 10102, skillCode: 'shadowStep', branch: 1, code: 'shadowExecute', name: '暗影绝杀', tag: '绕后 · 破防', desc: '绕后斩击必定暴击，额外施加 10% 破防，持续 4 秒。' },
      { id: 10504, skillId: 10102, skillCode: 'shadowStep', branch: 2, code: 'shadowBurst', name: '影分身引爆', tag: '分身 · 追加', desc: '嘲讽影分身消失时自爆，造成 165% 范围追加伤害并刷新翻滚冷却。' },
      { id: 10505, skillId: 10103, skillCode: 'shieldCharge', branch: 1, code: 'holyRecoil', name: '圣盾反震', tag: '护盾 · 反震', desc: '护盾破碎或结束时，按护盾量的 220% 造成范围追加伤害。' },
      { id: 10506, skillId: 10103, skillCode: 'shieldCharge', branch: 2, code: 'mountainWall', name: '镇岳盾墙', tag: '原地 · 霸体', desc: '改为原地架盾猛踏，震晕周围敌人。获得 3 秒霸体，招架额外回复 15 耐力。' },
      { id: 10507, skillId: 10104, skillCode: 'backstepTrap', branch: 1, code: 'frostTrail', name: '连环雷阵', tag: '封路 · 追加', desc: '沿后跃路径均匀撒下 3 枚碎冰雷，每枚造成 85% 追加伤害。' },
      { id: 10508, skillId: 10104, skillCode: 'backstepTrap', branch: 2, code: 'sniperStance', name: '狙击架势', tag: '蓄力 · 穿透', desc: '落地后 3 秒内，下一次重击或蓄力速度提高 40%，附加 25% 单发穿透。' },
      { id: 10509, skillId: 10201, skillCode: 'wheel', branch: 1, code: 'magmaRing', name: '熔岩炼狱', tag: '持续 · 增伤', desc: '熔炎环延长至 6 秒，圈内敌人受到的持续伤害提高 25%。' },
      { id: 10510, skillId: 10201, skillCode: 'wheel', branch: 2, code: 'meteorFire', name: '流星火球', tag: '远程 · 点火', desc: '向光标或目标落点投掷爆裂火环，远程点燃周围敌人。' },
      { id: 10511, skillId: 10202, skillCode: 'bloodCleave', branch: 1, code: 'bloodFrenzy', name: '嗜血狂劈', tag: '吸血 · 暴击', desc: '扇形扩至 180°，技能吸血提高至 24%，生命低于 45% 时必定暴击。' },
      { id: 10512, skillId: 10202, skillCode: 'bloodCleave', branch: 2, code: 'bloodSacrifice', name: '血祭引爆', tag: '流血 · 追加', desc: '不再消耗自身生命，引爆前方敌人全部流血层数，造成巨额追加伤害。' },
      { id: 10513, skillId: 10203, skillCode: 'thunderChain', branch: 1, code: 'highVoltage', name: '高压雷网', tag: '雷击 · 追加', desc: '聚拢瞬间对随机目标劈落 3 道天雷，每道造成 110% 追加伤害。' },
      { id: 10514, skillId: 10203, skillCode: 'thunderChain', branch: 2, code: 'magneticAnchor', name: '远距磁锚', tag: '远程 · 聚怪', desc: '向光标或目标位置投下雷锚，将周围敌人拉向雷锚落点。' },
      { id: 10515, skillId: 10204, skillCode: 'plagueNova', branch: 1, code: 'plagueSpread', name: '瘟疫蔓延', tag: '延时 · 传染', desc: '阵内敌人死亡延长灾阵 1.5 秒，至多延长 4.5 秒，并向周围传染 60% 剩余持续伤害。' },
      { id: 10516, skillId: 10204, skillCode: 'plagueNova', branch: 2, code: 'abyssDrain', name: '深渊汲能', tag: '回复 · 协同', desc: '灾阵每跳持续伤害回复 1.5% 生命与 3 耐力，召唤物攻击频率提高 20%。' },
      { id: 10517, skillId: 10301, skillCode: 'star', branch: 1, code: 'eternalFrost', name: '极寒永冻', tag: '追击 · 追加', desc: '二次追击改为三连冰星雨，每颗造成 95% 追加伤害，霜域延长至 5 秒。' },
      { id: 10518, skillId: 10301, skillCode: 'star', branch: 2, code: 'icePiercer', name: '碎冰穿甲', tag: '爆发 · 破防', desc: '改为单颗巨型碎冰陨石，造成 560% 奥术伤害并额外施加 5 秒 15% 破防。' },
      { id: 10519, skillId: 10302, skillCode: 'astralBarrage', branch: 1, code: 'swordDeluge', name: '万剑齐发', tag: '速射 · 爆发', desc: '剑阵缩短至 2.2 秒，射速翻倍并倾泻全额剑雨。' },
      { id: 10520, skillId: 10302, skillCode: 'astralBarrage', branch: 2, code: 'orbitalFlow', name: '星轨续能', tag: '冷却 · 续航', desc: '剑阵延长至 6 秒，共 12 剑。每剑命中缩短 Q/E 冷却 0.15 秒，回复 2 耐力。' },
      { id: 10521, skillId: 10303, skillCode: 'bloodDomain', branch: 1, code: 'immortalGuard', name: '不灭战神', tag: '近战 · 减伤', desc: '近战霸体减伤提高 15%，护盾与吸血转化率提高 50%。' },
      { id: 10522, skillId: 10303, skillCode: 'bloodDomain', branch: 2, code: 'bloodOverload', name: '血誓超载', tag: '远程 · 增伤', desc: '取消近战震爆，改为全射程攻速提高 35%，奥术与追加伤害提高 25%。' },
      { id: 10523, skillId: 10304, skillCode: 'mirrorEcho', branch: 1, code: 'twinEcho', name: '双影齐舞', tag: '双影 · 追加', desc: '持续缩至 4.5 秒，同时生成左右两道残影，每影造成 38% 追加伤害。' },
      { id: 10524, skillId: 10304, skillCode: 'mirrorEcho', branch: 2, code: 'elementEcho', name: '元素共鸣影', tag: '异常 · 暴伤', desc: '残影命中随机附加燃烧、感电或霜冻，并额外提高 25% 暴击伤害。' }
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
    ['runeGreed','贪婪','#ffd55a',proc('killGold','击杀额外掉金币 · 双嵌 +70%'),proc('fastSearch','搜箱速度 +25% · 双嵌 +45%'),stat('寻宝率 +14%',{luck:.14}),'runePlague'],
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
    [7105,"greedBlade","横财之锋","击杀额外掉落 20% 金币，且寻宝率 +12%"],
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
    [7206,"raider","夜行掠夺者","#5cf0b8","mossGreaves|brace|raiderMask|boots|raiderGloves","移速 +10%、搜箱速度 +30%、寻宝率 +15%","闪避后 2.5 秒内暴击 +25%，暴击击杀额外掉落金币并有概率追加材料"]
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
