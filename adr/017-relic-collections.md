# 017　珍藏馆按永久陈列记录结算套组

本地 v0.33.2 / build 3302，基线 66915cd。规则和完整清单见[珍藏馆主题套组与寻宝指引](../../docs/design/SDC-珍藏馆主题套组与寻宝指引.md)。

## 决定与代价

旧分类能查品种，难以引导单次出征。75 件分为 15 个五件套，保留原分类和总数里程碑。每套完成度由 discoveredRelics 推导，缺少任意一件就无法获得本套加价。故事和加价随进度生效，旧角色不必重新上交。奖励直接作用于 price，出售、行囊估值和结算记录都能反映。basePrice 保留旧档价格迁移口径，防止加载中角色的加价进入待导入存档。

地区加权只作用于有产地的藏品抽取。新图生成允许有限调配一口支路箱，复用原有随机数和物品占格。普通藏品在高世界阶级使用巡卫木箱提示。手动路标优先，未探索容器及内容始终不向玩家公开。局中切换目标不触发重抽。

古物商优先匹配可交出的多余品。自动匹配与最终扣除使用同一物品池。单张配方不同名，多张订单允许共享库存，首单可换不保证同时换完所有订单。刷新只换未售订单。空订单存档在恢复行囊后生成订单，避免串用其他角色的库存。

## 兼容与回退

沿用 v28，可选字段 relicTrack 只保存单个白名单键或空值。缺省时无追踪，已陈列目标清除。原物品、容器与订单结构不变。回退时一同恢复网页、平台版本与清单，旧版本重存会丢弃追踪目标。需要保留完整状态时先导出存档。

## 复验

在 SDC-pages 中使用已安装的 playwright-core 与 Chrome 执行以下脚本。使用本地资源和隔离的浏览器上下文，不访问线上存档。

```powershell
node scripts/check-relic-sets.mjs
node scripts/check-relic-sets.mjs --touch
node scripts/check-relic-trail.mjs --sample
node scripts/check-relic-orders.mjs
node scripts/check-royal-chest.mjs
node scripts/check-camp-regressions.mjs
node scripts/check-camp-regressions.mjs --touch
node scripts/check-iteration-e.mjs
```

【待确认】由主策试玩后复核产地权重和售价加成。自动化只核对分布、数据、操作和读写，无法判定凑齐最后一件是否有趣。
