# MapleBirchCE 优化清单

> 用途：把「还能优化什么」从一次性建议变成可追踪、可复验的清单。
> 口径：只记录有源码 / 测试 / 实跑依据的结论；代码改动以仓库实际 diff 与验证命令输出为准。
> 当前基线：基于 v2.5.7（已随 2026-12-22 正式发布）。

## 0. 本轮方法与工具

- **源码审计**：`rg` / `Read` 逐段核对面板外壳、渲染入口、写入留痕与折叠容器结构（`07a-shell*.js`、`07d-places*.js`、`07k-island-npc.js`、`07m~07p`、`08c-undo-center*.js`）。
- **TDD / 状态断言**：P0 写 `tests/command_palette_state.js`（50 断言）、`tests/quick_undo_state.js`（20 断言）；P1/P2 写 `tests/shell_center_state.js`（61 断言）、`tests/player_profiles_state.js`（45 断言）、`tests/player_art_slim.js`（10 断言）、`tests/tools_new_adapter.js`（17 断言），全部以 `node` 实跑；jsdom 提供 DOM 与事件环境。
- **交互回归**：`tests/ui_shell4_state.js`（127 通过 / 0 失败）、`tests/bench_panel_render.js`（17 条断言全过）、`node tools/perf_probe.js`（十页签全量探针）。
- **静态门禁**：`node tools/build_js.js`、`node tools/check_structure.js`、`node --check`、`npx eslint`、`node tools/check_lint_ratchet.js`、`npx tsc -p tsconfig.json`、`node tools/check_src_types.js`、`node tools/validate_adapters.js`、`node tools/gen_adapter_matrix.js --check`、`node tools/check_claims.js`、`node tools/gen_key_registry.js`。
- **覆盖率门禁**：`npm run coverage:gate`（c8：行 90% / 分支 78% / 函数 95%，66 项测试，2 组并行；结果见第 4 节）。

## 1. P0 已完成（本轮落地）

### 1.1 全局搜索 / 命令面板

- **借鉴做法**：编辑器 / 启动器的命令面板（VS Code Quick Open、Raycast）：一个入口聚合「页签、当前页条目、快捷目的地、命令」，支持键盘选择与最近访问。
- **实现**：
  - 头部新增「搜索」按钮；面板打开时 `Ctrl/Cmd+K` 开关，`Esc` 只关搜索不关整个面板。
  - 空查询显示最近访问（`localStorage` 键 `mbCE_cmd_recent_v1`，最多 5 条，脏数据容错）与全部 10 个页签；非空查询按页签 / 快捷跳转 / 错误日志命令 / 当前激活页分组与条目检索，支持空格多关键词、最多 30 条结果。
  - 条目定位会按文本重新查找目标，自动展开 `.mce-blockfold`、`.mce-group-b`、`.mce-grp-body` 与页签子切换按钮，并 `scrollIntoView({block:"center"})` + `mbCEFlash` 高亮。
  - 移动端输入框 `font-size:16px`（防 iOS 自动放大）、控件最小高度 44px、遮罩 `overscroll-behavior:contain`。
- **文件**：`javascript/src/07a-shell-cmd.js`、`javascript/src/07a-shell4-orn.js`、`javascript/src/manifest.json`、`tests/command_palette_state.js`。
- **验证**：`node tests/command_palette_state.js`（50/50）；覆盖入口 / 遮罩 / 空查询 / 过滤与键盘 / 最近访问 / 折叠展开 / 命令与空态 / 分组头与分组内条目定位 / 多词检索 / 重复打开。

### 1.2 页签溢出与导航

- **借鉴做法**：浏览器标签栏 / 移动端横向滚动容器的渐隐边缘提示，让「右侧还有内容」可见但不新增按钮。
- **实现**：
  - `mbCETabsOverflowSync()` 比较 `scrollWidth / clientWidth / scrollLeft`，在还能向右滚时为页签条挂 `.mce-tabs-over`，用 `mask-image` 做右侧渐隐；滚到末尾自动撤掉，滚回左侧恢复。
  - 在 `switchOuterTab`、页签 `scroll`、窗口 `resize` 与 `mbCEShell4Init` 中同步。
- **文件**：`javascript/src/07a-shell-quick.js`、`javascript/src/07a-shell2.js`、`javascript/src/07a-shell4-orn.js`、`tests/ui_shell4_state.js`。
- **验证**：`tests/ui_shell4_state.js` 8.21~8.23（渐隐出现 / 末尾撤掉 / 回滚恢复）通过；原有滚轮横向滚动与 `scrollIntoView` 断言保持通过。

### 1.3 写后快捷撤销

- **借鉴做法**：Gmail / Figma 的 Undo Toast：写入后短时间浮出单步撤销，不打开全局回退中心，也不阻塞写入。
- **实现**：
  - `setStatus` 末尾触发 `mbCEQuickUndoRefresh()`；从 `V.mbCE_wrote` 找 15 秒内最新一条可回退留痕（跳过 `mbCEUndoBlocked`；`batch` 等仅审计类型不弹），在面板底部浮出快捷条，显示中文条目名 + 「撤销」按钮。
  - 点击走 `mbCEUndoOne(key)` 并刷新状态与页面；定时到期自动隐藏；同键连续写入会刷新倒计时并保留首次写入前的 before（回退仍回最初值）。
- **文件**：`javascript/src/07a-shell-quick.js`、`javascript/src/07a-shell.js`、`tests/quick_undo_state.js`。
- **验证**：`node tests/quick_undo_state.js`（20/20）；含同键二次写入重置 15 秒窗口的实等待断言。

### 1.4 移动端视口与安全区

- **借鉴做法**：iOS Safari / PWA 的 `100dvh` + `env(safe-area-inset-*)` 布局，避免地址栏伸缩裁切与刘海 / 底部横条遮挡。
- **实现**：
  - 桌面 `#mce-root` 追加 `max-height:calc(100vh - 16px);max-height:calc(100dvh - 16px)`（保留旧值作回退）。
  - ≤560px 追加 `max-height:100vh;max-height:100dvh;box-sizing:border-box;padding-top/bottom:env(safe-area-inset-*,0px)`；命令面板遮罩、快捷撤销条同步避让安全区，窄屏控件 44px 高。
- **文件**：`javascript/src/07a-shell-cmd.js`、`javascript/src/07a-shell-quick.js`、`tests/ui_shell4_state.js`。
- **验证**：`tests/ui_shell4_state.js` 5.1a / 5.1b 断言运行时注入 CSS 包含 `100dvh` 与 safe-area 规则。

### 1.5 基准脚本纠偏

- **问题**：`tests/bench_panel_render.js` 写死「页签数 8」；`tools/perf_probe.js` 只遍历 7 个页签，漏掉 player / outfit / calendar（v2.3.x / v2.4.x 加页签后未跟上）。
- **实现**：
  - 基准断言改为动态读取全部 `.mce-tabs button` 并断言 `>=10`。
  - 性能探针从 DOM 动态取全部页签并逐个切换计时。
- **验证**：`node tests/bench_panel_render.js` 17/17 通过（实测页签数 10，最慢 places 58ms ≤ 200ms，全展开 19.6ms ≤ 600ms）；`node tools/perf_probe.js` 输出全部 10 个页签（open 2.16ms，places 17.71ms，global 31.02ms 等，jsdom 绝对值约真实浏览器 2–5 倍）。

## 2. P1 / P2 已完成（2026-12-22）

| 优先级 | 项 | 落地做法 | 文件与验证 |
|---|---|---|---|
| P1 | 上下文快捷卡 | 页签条与 body 之间新增 `.mce-quickcards`：固定 4 卡（回退中心 / 数值固定 / 状态诊断 / 玩家的游戏）+ 最近写入 3 条中文名；空留痕不渲染占位；点击复用命令面板的定位、展开、滚动与高亮链路 | `07a-shell-quickcards.js`、`07a-shell-hub.js`；`shell_center_state.js` 3.x 全过 |
| P1 | 自定义方案 / 导出 | 玩家页新增自定义方案：schema `mbce.pg.profile.v1`，localStorage 键 `mbCE_pg_profiles_v1`；快照白名单字段 `schema/name/on/subs/passive/mode`，校验能力 id、子开关键、passive/mode/名称并拒绝未知键/坏值；最多 12 套，保存/覆盖/删除；JSON 导出、校验、确认导入（`confirmed===true` 二次显式确认，坏 JSON/未知键不写入）；应用/回退走 `pgprofile` 留痕且可回退；纯净模式拒绝导入 | `07y-player-game-profiles.js`、`07y-player-game-ui.js`、`08c-undo-center*.js`；`player_profiles_state.js` 45/45 |
| P1 | 已修改 / 已锁定状态视图 | 全局页新增「已修改 / 已锁定」顶层折叠组（默认收起）：组内分「已修改」与「已锁定（单列）」，显示中文名、当前值、首次前值、目标值、时间；点击行跳回对应页签/锁定行并高亮；`setStatus` 挂钩即时刷新，回退后消失 | `08c-state-view.js`、`08-npc-traits2.js`、`07a-shell.js`；`shell_center_state.js` 5.1~5.11；同步 `smoke_dom.js` 顶层组标题 |
| P1 | 状态条与诊断中心 | `.mce-status` 变为可点击/键盘访问按钮，点开 `.mce-diag`：健康状态（错误优先→已写入→正常）、最近写入、留痕数、锁定数、运行时/内部错误数、框架 API 状态，提供「打开错误箱 / 诊断命令 / 收起诊断」；命令面板新增诊断快捷命令 | `07a-shell-diag.js`、`07a-shell-cmd.js`；`shell_center_state.js` 4.x |
| P1 | 动作层级排版 | 新增 `mbCEAction` 动作描述对象（id/label/keywords/run/undo/danger/enabled/tab/onDone）与注册/查询/执行/按钮工厂；CSS 分级 `.mce-btn-primary` / `.mce-btn-secondary` / `.mce-btn-danger` 与 `.mce-danger-note`；玩家页工具条与预设按钮迁移；`pg.all-on` / `pg.all-off` 写 `batch:pg-all-on` / `batch:pg-all-off` 审计留痕，危险按钮带 `aria-label/title` 明示立即生效 | `07a-shell-actions.js`、`07y-player-game-ui.js`；`shell_center_state.js` 2.x |
| P2 | 统一命令 / 事务层 | 命令面板索引增加动作候选（kind=`action`，标注「动作 / 动作 · 危险」），执行走 `mbCEActionRun`；页面按钮与命令面板共用同一动作，结果一致 | `07a-shell-actions.js`、`07a-shell-cmd.js`；`shell_center_state.js` 2.4~2.8 |
| P2 | 面板元数据注册表 | 新增 `MCE_PANELS`（10 个页签 id/title/keywords/render）与 `mbCEPanelDefs / mbCEPanelRenders`；页签与面板壳创建、`switchOuterTab` 渲染分发表、命令面板页签候选均由注册表派生；移除未使用符号 | `07a-shell-panels.js`、`09-exports.js`、`07a-shell2.js`、`07a-shell-cmd.js`；`shell_center_state.js` 1.x |
| P2 | 资源瘦身 | `07y-player-game-art.js` 两张内嵌图重编码：横幅 JPEG 1200×675（quality 42 optimize progressive，b64 53,968）、图标 PNG 512×256 128 色量化（b64 35,960）；base64 合计 284,384 → 89,928（省 194,456 B）；保持尺寸与离线单文件，无外链；最终产物 2,360,332 → 2,209,155 B | `07y-player-game-art.js`；`player_art_slim.js` 10/10（含体积阈值 2,300,000 B 与 DOM 冒烟） |
| P2 | 适配器脚手架 | 重写 `tools/new_adapter.js`：支持 `--src` / `--tests-dir` / `--no-check` / `--dry`；自动登记 manifest 新段、生成骨架测试、自动跑声明校验/声明结构自洽/矩阵/骨架；失败回滚新文件与 manifest；`check_claims.js` 支持 `--src` / `MCE_SRC_DIR` | `tools/new_adapter.js`、`tools/check_claims.js`；`tools_new_adapter.js` 17/17 |
| P2 | 长列表性能 | 保留实测基线，不预上虚拟滚动；连续两轮基准与探针无漂移：最慢页签 places 58.2 / 59.7 ms（≤200 ms），全局页 25.30 / 27.92 ms，首帧 3.8 / 3.5 ms，DOM 节点 655 两轮一致，10 次开关节点增量 0 | `bench_panel_render.js` 17 条断言两轮全过；`perf_probe.js` 两轮一致 |

## 2.1 迭代优化（P3，2026-12-22）

| 项 | 落地做法 | 文件与验证 |
|---|---|---|
| 命令面板键盘与无障碍 | 新增弹窗级键盘处理（不再只绑输入框）：`↑↓ / PageUp / PageDown / Home / End` 选择、`Enter` 激活当前项、`Esc` 在关闭按钮/结果行上也能只关弹窗；`Tab / Shift+Tab` 在输入框与关闭按钮间循环（焦点陷阱）；输入框补 `role=combobox`、`aria-controls`、`aria-expanded`、`aria-activedescendant`，结果行带稳定 id 且 `tabIndex=-1`；遮罩层 Esc `stopPropagation` 防止误关主面板 | `07a-shell-cmd-keys.js`（新段）、`07a-shell-cmd.js`；`ux_polish_state.js` 1.1~1.13 |
| 玩家页动作层补全 | 恢复默认 / 特质被动 / 爽玩模式 / 原版模式全部迁移到 `mbCEAction`，页面按钮与命令面板共用执行入口；恢复默认改危险层级并写 `batch:pg-reset` 审计留痕；命令面板在任意页签可搜索并执行玩家动作，执行后不强制切页 | `07a-shell-actions.js`、`07y-player-game-ui.js`；`ux_polish_state.js` 2.1~2.17 |
| 仅收藏筛选 | 从 UI 段拆出筛选模块：卡片写 `data-pg-fav`，工具栏新增「☆/★ 仅收藏」按钮（`aria-pressed`），与关键词搜索叠加；计数区显示「收藏 N / 63」，0 条时给出收藏引导；`favOnly` 持久化在 `V.mbCE_playerGame` 并做脏值归一化 | `07y-player-game-filters.js`（新段）、`07y-player-game-ui.js`、`07y-player-game-core.js`；`ux_polish_state.js` 3.1~3.11 |
| 诊断摘要复制 | 诊断中心新增「复制摘要」：`mbCEDiagReportText` 汇总健康状态、最近写入、留痕/锁定/错误数、框架 API；优先 `navigator.clipboard.writeText`，不可用/拒绝时回落 textarea + `execCommand("copy")` 兼容复制，状态栏给出结果提示 | `07a-shell-diag.js`、`09-exports2.js`；`ux_polish_state.js` 4.1~4.4 |
| 回退动作接入 | 新增 `undo.latest`（按时间倒序回退最近一条可回退写入，跳过仅审计类型）与 `undo.all`（危险层级，全部回退）；全局页「全部回退」按钮由动作层生成，保留原回退语义与提示 | `07a-shell-actions.js`、`08c-undo-center.js`；`ux_polish_state.js` 5.1~5.6、`undo_center_state.js` 56/56 |

## 3. 已评估：暂不做

- **全量迁移 ES Modules**：ModLoader 注入的是单个 IIFE 产物，拆模块会改变加载与作用域契约，收益不抵回归面；继续沿用 manifest 段序 + 单文件构建。
- **全量改写 TypeScript**：现有 `tsc` + `check_src_types.js` + JSDoc 已把新增严格类型债务压到 0，直接改写会引入大范围构建/兼容噪音。
- **虚拟滚动**：当前基准远低于阈值，首帧与最慢页签均有余量；等真机大列表数据证明瓶颈再上。

## 4. 本轮验证记录

- 构建：`node tools/build_js.js` → 174 段 / 2,218,989 B / order `4cb773bcce60` / SHA256 `11d6d2ed509de0d39c84863d11426623939d8146ffa9e4bdccd7218167bcc480`。
- 结构门禁：`node tools/check_structure.js` → 174 段 / 0 FAIL / 19 项既有 S4 余量 WARN；新增两段均在 400 行内，既有临近 400 行 WARN 保持（`07a-shell.js` 396/400、`09-exports.js` 394/400 等）。
- 语法 / ESLint / 棘轮：`node --check javascript/maplebirchce.js` 通过；`npx eslint javascript/maplebirchce.js` 0 错；`node tools/check_lint_ratchet.js` → complexity 154 / no-shadow 18 / no-unused-vars 6 / max-lines-per-function 9，全部未超基线（未上调基线）。
- 类型：`npx tsc -p tsconfig.json --noEmit` 0 错误；`node tools/check_src_types.js` → 0 strict 真债务（基线 0），拼接 SHA `11d6d2ed509d` 与产物一致。
- 专项：`ux_polish_state.js` 51/51；`command_palette_state.js` 50/50；`shell_center_state.js` 61/61；`player_game_state.js` 286 通过 / 0 失败；`undo_center_state.js` 56 通过 / 0 失败；`player_profiles_state.js` 45/45；`ui_shell4_state.js` 127 通过 / 0 失败；`quick_undo_state.js` 20/20；`player_art_slim.js` 10/10；`tools_new_adapter.js` 17/17；`smoke_dom.js` 725 PASS / SMOKE ALL PASSED。
- 性能（同日同源码，云端记录）：`bench_panel_render.js` 连续两轮 17 条断言全过（首帧 3.8/3.6 ms，最慢页签 places 61.4/57.0 ms，最慢详情 6.9/4.9 ms，每轮往返 92.5/71.0 ms）；`perf_probe.js` 连续两轮稳定（全局页 26.76/26.47 ms，应用 23.88/28.84 ms，DOM 节点 655，localStorage 11 次 / 1901 B，lurker 1.4s 内全量重绘 0 次，10 次开关节点增量 0）。
- 声明门禁：`validate_adapters.js` 12 适配器 / 433 条通过；`gen_adapter_matrix.js --check` 432 条 / 984 探针一致；`check_claims.js` 432 条 0 命中；`check_key_types.js` 278 条（CONFLICT 0 / STRICT 0 / WARN_BOOL_01 1 / NO_EVIDENCE 66）；`gen_key_registry.js` 432 条 / 12 适配器一致；`check_vanilla_types.js` 49 条（CONFLICT 0 / NO_EVIDENCE 0）。
- 覆盖率门禁：`npm run coverage:gate` 通过（66 个测试 / 4 组，全部通过；Statements 96.36%（34782/36093）、Branches 78.49%（12118/15438）、Functions 97.05%（2139/2204）、Lines 96.36%（34782/36093）；并行墙钟 122.9s，串行合计 230.8s）。
- 打包与实机：`dev.ps1` 产出 `MapleBirchCE.mod.zip` 735,858 B / SHA256 `528EE170C99A7A92991614E8AB9509EC3A4E0E6C037AED749E0BA5ED5505E9F4`；verifier 严格三项（exact 4/4 + 集合相等 + CRC 全量）通过；已复制到消费端 `game\`（同大小同 SHA）。`real_smoke.ps1 -FreshProfile` exit 0：A/B/C/D/E/G PASS，F 为 moli 单会话局限 WARN（已知）；截图 557,925 B。
- 环境说明：本次在本地 Windows（PowerShell 7 + Node 22.23.2）完成云端提交同步、升版、全链 13 步、正式打包与实机冒烟；`check_key_types.js` 对照缓存与 0.5.12.13 原版 HTML 均可用，相关门禁已实际执行。CI 同步补上 `unit_core.js`、`unit_modcheat_write.js` 与 `check_lint_ratchet.js` 三个本地已有门禁。
