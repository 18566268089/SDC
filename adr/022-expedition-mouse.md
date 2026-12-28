# 022　远征场景的鼠标攻击与交互分开

2026-12-28 · v0.34.3 · 基线 e68921a。

## 背景与选择

旧版按下左键先检测传送门、奇遇和容器。即使箱子已空、距离过远或有遮挡，也会吃掉攻击。下方交互按钮还会拦住瞄准该处的轻重击。

采用方案 A，远征场景的左右键固定用于攻击。按敌人远近切换规则会让同一次操作产生不同结果，组合键则会增加选箱操作。营地仍可点击摊位，触屏仍可点选目标和交互按钮。

## 操作与边界

交互键（默认 G）和鼠标中键共用原有的附近交互逻辑。多个箱子都在可交互范围内时，鼠标悬停可选中目标，否则沿用就近选择。奇遇与出口优先级保持原样。远处物资只有在附近没有可用交互时才显示靠近提示。手柄和触控输入会清除鼠标选择。

鼠标指向远征交互提示时仍可攻击。已展开的搜刮面板和背包继续处理物品点击、拖放和转向，面板外的攻击照常中断搜索并保留进度。悬停状态不写入存档。

## 复验与回退

在仓库根目录运行以下脚本，可用 SDC_BROWSER 指定 Edge。实机可将敌人引到锁箱上，长按左键，再按住右键蓄力。确认没有开箱或消耗钥匙，停下后按中键主动搜索。

```powershell
node scripts/check-expedition-mouse.mjs
node scripts/check-iteration-b-input.mjs
node scripts/check-expedition-live.mjs
node scripts/check-expedition-search.mjs
node scripts/check-expedition-save.mjs
node scripts/check-expedition-exits.mjs
```

需要回退时恢复基线的场景输入和搜索脚本，使用更高构建号同步平台版本、资源地址及清单，再发布热更。存档沿用 v29。
