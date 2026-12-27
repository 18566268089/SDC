# 016　普通难度开放编队，按战况响应远袭

本地 v0.33.0 / build 3300，平衡参数待试玩。设计见[模块 12](../../docs/design/SDC-怪物生态与战斗交互重构.md)。

## 背景与决定

原版远端命中只会唤醒受击者。快速武器能边走边打，后排、盾兵和突袭怪可能按不同时间进入战斗。单独削减武器输出会延长所有战斗，无法解决队友发呆和隔柱射击。统一提高移速也会压缩近战打断窗口。

保留武器基础属性，按可见性、受击、距离和玩家实际运动触发敌人响应。按玩家选择，普通模式开场优先展示小队，后续经常编队。保留原节点、人数和品阶预算。每队使用第一名成员的数组编号，零也是有效编号。警报仅发给同队近邻，宝箱怪和召唤单位不转发。脱战关闭追猎、屏障和保护，归位期间不会被假身拉回。

区域模板和概率维护在 [world.xlsx](../design/tables/world.xlsx) 的 enemy_spawn，导表校验字段、概率和区域索引，地图测试另查单位键、实际区域和人数。战斗数据仍由 [游戏脚本](../docs/index.html) 的 encounterRules、expedition.guardRules、SUPPORT、frontier 提供。玩家和敌方直射使用同一高掩体检测，交互仍走原地形判定。触手初放须有施法路径，已落地触手以自身为视点。

## 存档与回退

沿用 v28。新图只存数字引用，不存队员对象引用。保存预警、护盾、资源和冷却，位置速度平滑采样、临时寻路点在重载时重新计算。旧图按已有单位恢复，不重抽敌人。新旧客户端请分开保留存档，新图中的三名新怪及战旗不在旧客户端的敌人白名单内。回退时将网页、配置包、版本清单一起还原，使用升级前导出的存档。

## 复验

在 SDC-pages 下运行，Node 可解析 playwright-core，本机有 Chrome。脚本使用隔离页面，仅加载本地资源。对照还要求本地 Git 有 25bb165。

```powershell
node scripts/check-ecology.mjs --compare
node scripts/check-ecology.mjs --touch
node scripts/check-ecology-guard.mjs
node scripts/check-ecology-support.mjs
$env:SDC_ROSTER_SAMPLES = "60"
node scripts/check-ecology-roster.mjs
node scripts/check-iteration-e.mjs
node scripts/check-abyss-mimic.mjs
node scripts/check-camp-regressions.mjs
node scripts/check-camp-regressions.mjs --touch
node scripts/check-c2-projectiles.mjs
node scripts/check-c3-melee.mjs
```

每档 60 张地图，普通 1363/1899、困难 1525/1899、地狱 1705/1899 个多人节点成队。另检查 5 种异变与前 20 个深渊层的交叉组合。该样本只用于判断刷怪规则。

|固定输入|v0.32.8|本地 v0.33.0|
|---|---|---|
|弓手在 260、督军在侧前方，重弓站立连射|第一个敌人预警在 2.87 秒，已起手 7 次|0.92 秒，已起手 3 次。两版玩家首次命中均为 0.50 秒|
|左轮迎战猎犬和网手，边射边直退|未出现攻击预警|0.33 秒出现缚足网预警，直退会中网。两版均未掉血|
|咒书隔高柱持续轻击|0.62 秒首次命中|8 秒测试期外侧敌人未受伤，双方均未掉血|
|长剑近身连击铁甲卫士与猎犬|承伤 81，4.92 秒清场|承伤 81，4.92 秒清场|
|巨斧近身连击同组|承伤 49，4.15 秒清场|承伤 49，4.15 秒清场|

这些输入用于锁定可复现的行为。首次预警不等于命中。试玩仍需检查连续战斗压力、反制信号在触屏下的可见性、变向收益和精英词缀叠加。

## 已知旧测试差异

下列脚本在原提交 25bb165 和本地版本均有相同失败，未改写断言。前两项需与迭代 E 成长表对照，后两项需在对应技能联动中单独定位。

|脚本|失败位置|
|---|---|
|check-c2-minions.mjs|吸能相关攻速倍率实际 1.35，旧断言 1.2|
|check-c3-ranged.mjs|狙击姿态倍率实际 1.45，旧断言 1.4|
|check-c3-chakram.mjs|重载后齐射联动计数实际 0，旧断言 1|
|check-c1-glyphs.mjs|free single follow-up|
