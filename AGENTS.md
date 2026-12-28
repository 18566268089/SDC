# 《烬月城 · 守夜人》项目约束

横屏动作角色扮演游戏。玩家在营地整备，进入九境远征，战斗、搜刮并撤离，带回物资继续成长。网页版、Windows 和 Android 共用游戏逻辑。面向中文开发者和策划沟通。

## 指令与默认行为

| 用户指令 | 操作 |
| --- | --- |
| 修改一下、修复、做一下 | 在 `beta` 开发和本地验证。没有发布指令时不推送。 |
| 推送热更、发版、更新一下线上 | 默认只发布测试版，更新 `beta` 和 `gh-pages` 的 `beta/`，保持 `main` 和正式站内容不变。 |
| 发布正式版、推送正式服 | 核对用户验收的测试提交，合入 `main`，重新生成正式标记与清单，回归后仅发布正式版。 |
| 紧急修复正式服 | 从最新 `main` 单独修复并验证，发布正式版，随后将修复同步回 `beta`，保留测试版独立功能和标记。 |
| 回滚正式版 | 查上一个已验证的正式提交，先确认存档兼容性，再用新提交恢复对应内容，以更高的正式构建号发布。禁止强推、覆盖玩家进度或恢复旧版 GM 入口。 |

正式版仅在明确指定时发布。发布完回到 `beta`。遇到已有未提交改动，先核实归属，保留无关文件。禁止将备份、凭据或整个工作区直接加入提交。

## 发布流程

1. 在本仓库核对 `git status -sb`、`git fetch origin` 与目标分支。Pages 发布源固定为 `gh-pages` 的根目录，由脚本组装。直接推源码分支不会热更。
2. 数据表有修改时先运行 `node scripts/export-tables.mjs`。每次发布用更高的同渠道构建号和新版本号。测试版用 `node scripts/make-manifest.mjs <x.y.z-beta.N> <构建号> "更新说明"`。正式版在 `main` 使用 `node scripts/make-manifest.mjs <x.y.z> <构建号> "更新说明" --stable`。合并后重新生成标记，不沿用另一版清单。
3. 按影响范围做回归。涉及渠道、GM 或存档时，在可加载 playwright-core 的环境下分别执行 `node scripts/check-release-channels.mjs`、`node scripts/check-channel-saves.mjs`、`node scripts/check-channel-cloud.mjs`、`node scripts/check-gm-channel.mjs` 和 `node scripts/check-expedition-save.mjs`。可设置 `SDC_BROWSER=msedge`。旧 GM 功能测试在测试版运行。
4. 仅提交本次文件。测试版先运行 `node scripts/publish-channel.mjs --dry-run`，通过后运行 `node scripts/publish-channel.mjs`。正式版两步均加 `--stable`。发布冲突时重新 fetch 并复核，禁止强推或日常使用首次建站参数。
5. 用 `git ls-remote --heads origin` 和两个线上 `version.json` 核对提交、渠道、版本、构建号与资源 SHA-256，确认另一渠道未改变。明确列出已测、未测及待人工验收内容。禁止以 AI 自己的断言代替真实证据或玩家验收。

## 边界和证据

- 正式站 `https://18566268089.github.io/SDC/`，测试站 `https://18566268089.github.io/SDC/beta/`。GM 仅允许测试版。正式存档沿用原键、原表与原路径。测试版独立保存，仅允许通过手动导入复制正式档，禁止反向导入及自动串档。决策及验收详见 [ADR 023](adr/023-release-channels.md)。
- `docs/index.html` 为 HTML、CSS、JavaScript 和 Canvas 游戏入口，`docs/expedition/` 为远征逻辑，`docs/assets/` 为素材。平台桥接及同步分别见 `docs/platform.js`、`docs/cloud.js`，数据库变更在 `supabase/migrations/`。表源在 `design/tables/`，导出到 `docs/data/`。设计变更和工程取舍在 `adr/` 增补决策记录。
- 当前验证环境为 Node.js 24.19.0、ExcelJS 4.4.0。Windows 使用 Electron 35.7.5，安卓使用 Capacitor 7.6.11，依赖见 `desktop/` 和 `mobile/` 的锁文件。使用 Git、Node.js、PowerShell 和项目脚本，外部服务、管理权限与插件每次按实际连接确认。
- 证据使用仓库相对路径及行号、测试命令及结果、提交号或线上清单。未核实的判断标为【待确认】并列出核查方式。角色手册沿用全局路由。
