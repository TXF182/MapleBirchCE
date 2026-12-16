# MapleBirchCE 架构说明

> 目的：填平 `docs/` 长期缺架构文档的缺口。回答四个问题——**代码怎么拼起来的、运行期从哪一步进入、写入一笔作弊值经过哪些关卡、改一处会波及谁**。
> 生成方式：全部结论来自仓库内源码与本轮实测（命令写在每节末尾，可复跑）。口径冲突时以源码为准，不以本文为准。

## 1. 构建形态：161 段片段拼接成单文件

- 源码在 `javascript/src/*.js`，共 **161 段**（`javascript/src/manifest.json` 定序，6 层：preamble 1 / core 11 / adapter 17 / write 2 / ui 119 / export 11），产物是单文件 `javascript/maplebirchce.js`（v2.5.4：2,334,048 B，最终值以 `node tools/build_js.js` 输出为准）。
- 段不是独立模块：`00-preamble.js` 只开括号/建命名空间，`09-exports.js` 收尾闭括号。**因此任何单段文件单独解析必然语法错误**——这是 ESLint 只 lint 产物、不 lint src 的原因。
- 段序号带后缀（`03c-global-combat2` / `07a-shell2` / `09-exports2`）是历史切分产物：一段超 400 行上限时追加续号段，**不是**按职责切的。当前结构门禁实测 0 违规（`continuationAllowlist` 12 项是历史豁免名单）。
- 构建脚本 `tools/build_js.js` 只做拼接 + 段末换行，**不做 normalize、不做语法校验**；所以 `node --check` 与 ESLint 是必经层，不能跳。

复跑：`node tools/build_js.js`；结构门禁 `node tools/check_structure.js`（上限 400 行）。

## 2. 段职责分层

| 层 | 段 | 职责 |
|---|---|---|
| 基座 | `00-preamble` / `01-core` / `01d-host-514` / `01e-vars-514` | 版本号、`getV`/`getSetup`/`mbCEErr`、角色分类、数值读写、留痕裁剪、DoL 0.5.14 宿主兼容与变量映射 |
| 业务域 | `02-romance` / `03*`-global / `04a-*` 适配器 | 恋爱-转化阶段、全局一键（维护/战斗/时间）、12 个第三方模组适配器（433 条声明键） |
| 写入执行器 | `04b-modcheat-write` / `04c-modcheat-util` | 所有「改存档值」的唯一通道（见第 4 节） |
| 作弊 UI | `05*` / `06*` / `07*` / `08*` | 页面行渲染、特质、场景直达、锁定、言灵、渲染分片 |
| 导出 | `09-exports{,-vcore,-2}` | 面板 API 与页签注册表；把主导出表挂到 `setup.mbStageCE` |

## 3. 运行期进入：注入 → 建壳 → 等宿主 → 挂导出

1. ModLoader 按 `boot.json` 的 `scriptFileList_inject_early` 注入 CE 脚本（日志为 `inject start/end: MapleBirchCE`）。
2. `09-exports.js` 的 `ensureDom` 建三件套：`#mce-style`（CSS）、`#mce-toggle`（唯一入口悬浮球）、`#mce-root`（面板容器）。**这三件套不依赖 SugarCube 引擎**，所以引擎没起也能建出来。
3. 导出挂载在 `09-exports2.js:15` 的 `getSetup().mbStageCE = {…}`，之后再由 `09-exports-vcore.js` 补 vcore 键。
   **→ 对外契约是 `setup.mbStageCE`，不是 `window.mbCE`。** 源码里 `window.mbCE` 一次都没出现过，`window` 级只有三个：`mbCELurkerPatchReport`（07f-lurker0-patch）、`__mbCEUnfreezeHooked`/`unfreezePlayerStats`（07f-pins4-hook）、`isCrossdressing`（07i-yanling-core）。
4. 依赖前置：`boot.json` 声明 `maplebirch >= 5.4.2`；框架自身还要 7 个插件（ModLoaderGui / ModSubUiAngularJs / ConflictChecker / BeautySelectorAddon / ReplacePatcher / TweeReplacer + ModLoader）。**任一缺失则框架起不来 → CE 的依赖检查失败 → 导出不挂**，但 DOM 三件套已经建好（玩家侧表现为「球在、点了没内容」）。

复跑：`grep -rn "mbStageCE" javascript/src`（24 处）；`grep -rn "window\\.[A-Za-z0-9_$]+ =" javascript/src`（56 处，含注释）。

## 4. 写入链路（一笔作弊值要过 6 关）

`cheatWriteValue(modId, key, op, varPath, raw, type, min, max)`（`04b-modcheat-write.js` L113–167）：

1. **父宿主检查**：`cheatIsVanillaRoot` → `mbCEBuildAdapterPaths` → `mbCEIsDeclaredAdapterPath`，未声明的适配器路径直接拒绝（防写穿到原版根键）。
2. **路径解析**：`cheatResolvePath` 逐层取父对象，父缺失 → 优雅拒绝（不创建隐式结构）。
3. **类型收口**：数值 / 布尔 / 字符串按声明类型写，避免「写 true 到 `is 1` 判据前恒假」的静默失效（该缺陷曾在 wr134 上实证并修复）。
4. **相对值与下限**：支持 `+N` / `-N`；`min` 钳制下限；**上限不钳制**（`def.max` 只是 UI 参考，刻意保留）。
5. **留痕**：写前把「首写前状态」记进 `V.mbCE_wrote`（用 `"before" in prev` 判定，保证多次写只记第一次），供回退中心还原；`mbCEWroteTrim` 超 400 条裁剪一半，但 `type:"lock"` 条目豁免（它是取消锁定的唯一依据）。
6. **预览与联动**：`mbCEPreviewGate` 做 diff 预览，`applyCheatSync` 触发关联字段联动。

列表类写入走 `cheatWriteListValue`，回退走 `undoCheatModValue`。

## 5. 声明体系（防写穿）

- `keys.registry.json`：**432 条 varPath / 12 适配器**（`totals.entries` 口径 = stages 53 + abilities 171 + values 208）；`tools/validate_adapters.js` 输出 **433 条**（stages 53 / abilities 171 / values 208 / scenes 1）——**差 1 已闭合**：那 1 条是 revelation 的 `scenes` 场面直达项（`04a-01-revelation.js:100`），无上游 varPath，只记在 `totals.keysWithoutVarPath = 1`，不进 varPath 注册表。
- varPath 分布（2026-12-13 校准）：deadwood 142 / revelation 60 / cattery 47 / dolsims 46 / morefarm 37 / dolmod 31 / dolopt 22 / domrobin 14 / fert 14 / smartphone 8 / wraiths 8 / mli 3（合计 432）。
- 三类校验器：`check_claims.js`（结构自洽，432 条命中 0）、`check_key_types.js`（声明类型 vs 模组判据，278 条 / CONFLICT 0 / NO_EVIDENCE 66）、`check_coverage.js`（候选，仅人工参考）。
- **动态键盲区是已知口径**：`$featsBoosts.upgrades['deadwood-'+attr]`、`$plots.farm[$i].greenhouse` 这类拼接键静态扫不到，audit 会误报「声明缺失」，必须靠 `resolve_missing.js` 定案，KEEP 严禁删。

## 6. 渲染与性能

- 面板按页签注册表懒渲染：切到某页签才建该页 DOM（`09-exports.js` 的 `paneRenders`）。
- Mod 行分批：`05a-modcheat-rows.js` 首帧同步建 `MOD_ROW_BATCH=40` 行，超 `MOD_ROW_BATCH_LIMIT=60` 的剩余行用 `setTimeout(fn,0)` 逐帧排空，重建前 `clearTimeout`。
- 实测基线（本轮，moli 实机）：**外壳首帧同步渲染 1.2 ms / 27 节点**。注意这是**引擎未起时的空壳**指标（`State.passage` 为 null、`V` 仅 3 键），含内容的真实渲染未取到——moli 下 SugarCube 未启动，见第 7 节。

## 7. 实机链路（本轮 moli 实测，含两个旧口径的推翻）

- IDB 以 `scheme+host+port` 为键：**http origin 同样能导入 mod**，决定成败的是「与游戏同源」，不是页面自述的 `file://`。用 `game/mce-mod-import.html` 把包写进同一 origin 后，store 内出现 `modDataIndexDBZip:<文件名>` 若干键 + 一个列表键 `modDataIndexDBZipList`。
- **列表键才是加载目录，包键只是存储**：实测把框架包 blob 写进 store（388,498 B 在库）但列表键仍是 `["MapleBirchCE.mod.zip"]` 时，ModLoader 只认列表里的项——`IndexDBLoader load() list MapleBirchCE.mod.zip` 之后再无框架相关记录。判「包装上了没有」必须同时看 `modDataIndexDBZip:<名>` 键存在 **与** 列表键 JSON 里含该包名，只看 store 键数会得出错误结论。
- **依赖阻断的真实链路（2026-11-09 第二次实测，推翻上一轮「已装框架」的记录）**：
  1. `IndexDBLoader load() list MapleBirchCE.mod.zip` —— IDB 列表被读到；
  2. `error: DependenceChecker.checkFor() not found mod before MapleBirchCE` —— CE 声明依赖 `maplebirch>=5.4.2`，框架不在可用集合；
  3. 框架依赖的那批插件被 ModLoaderGui **SafeMode** 拦下：`canLoadThisMod() mod [TweeReplacer] be banned by [ModLoaderGui SafeMode]`，同批还有 `BeautySelectorAddon` / `ImageLoaderHook2BeautySelectorAddon` / `TweeReplacerLinker`；
  4. 结果：CE **完全未注入**——`#mce-style` / `#mce-toggle` / `#mce-root` 三件套全为 false，面板 0 节点，`inject start/end` 只覆盖内嵌的 ModLoaderGui / ConflictChecker / ModSubUiAngularJs。
- 因此上一轮记的「装框架后 `pluginCount 23 / injectCE true / 三件套齐 / 27 节点`」与本次可复现结果不一致：该轮框架包**没有进列表键**，三件套来源无法用当前证据链复现。本次结论以「列表 + 依赖检查 + SafeMode」三处日志为准。
- 未装框架时（含框架被 SafeMode 禁用时）：CE 完全不出现，玩家侧只看到一个没有金按钮的正常游戏，console 仅一行 `DependenceChecker.checkFor() not found mod before MapleBirchCE` → **真实产品风险 P1（静默无提示），不是测试环境噪音**。
- 装框架并真正加载后仍报 `TypeError: i.ctx.createGainNode is not a function`：该标识符在 CE 源码 **0 命中**，唯一来源是框架包 `dist/inject_early.js` 内 Howler 音效库的旧 API 兜底 → **框架侧问题，不计入 CE 缺陷**。
- **moli 的硬边界（两层，缺一不可）**：① ModLoaderGui 的 SafeMode 在 moli 新 profile 下会禁用框架依赖插件集，框架起不来；② 即使 mod 侧全部就绪，`typeof window.setup === "undefined"`、`State.passage === null`、`V` 仅 3 键——**SugarCube 引擎未进入剧情**。两层叠加意味着 `setup.mbStageCE` 在 moli 通道结构上不可验证，面板只能是空壳。
- 对应地，`real_smoke.ps1` 的 E 判据（在 `document.body.innerText` 找 `inject end`）与 F 判据（`typeof window.mbCE === "object"`）**都测错了对象**：前者日志走 console 捕获窗（`window.__logs`），后者该全局名在源码中不存在。两处已按本节证据改写：E 改读 `__logs` 命中数，F 改判 `setup.mbStageCE`，并新增 `mceDom`（三件套计数，区分「没注入」与「注入了但导出丢失」）、`depBlocked`、`idbListed`、`safeBanned` 四个诊断字段。

## 8. 门禁清单（改完必须全绿）

| 层 | 命令 | 判据 |
|---|---|---|
| 构建 | `node tools/build_js.js` | 产物生成 |
| 语法 | `node --check javascript/maplebirchce.js` | exit 0 |
| Lint | `npx eslint javascript/maplebirchce.js` | 10 条规则 0 error（含 no-redeclare / no-undef） |
| 纯函数单测 | `node tests/unit_core.js` | 全 PASS（01-core 中文映射/清单判定/数值读写，vm 直跑 src 片段） |
| 结构 | `node tools/check_structure.js` | 161 段 / ≤400 行 / 续号白名单 12 项 |
| 冒烟 | `node tests/smoke_dom.js` | 全 PASS |
| 回归 | `node tests/test_mce.js` | 全 PASS |
| 端到端 | `node tests/functional_e2e.js` | 全 PASS |
| 性别集成 | `node tests/integration_gender.js` | 全 PASS |
| 声明一致性 | `tools/validate_adapters.js` + `check_key_types.js` + `check_claims.js` | 无 CONFLICT / 无命中 |
| 覆盖率 | `npm run coverage:gate` | lines ≥90 / branches ≥78 / functions ≥95 |
| 打包 | `tools/pack.ps1` | verifier 4/4 + zip 正斜杠 + SHA256 |

全链共 **13 步**（`pwsh tools/run_all.ps1`）：1 构建 / 2 语法 / 3 ESLint 十规则 / 4-7 功能测试（c8 缺失时作兜底）/ 8 声明一致性 / 9 原版档位形态 / 10 覆盖率 / 11 类型检查（tsc + src 侧 strict 分账）/ 12 键注册表一致 / 13 复杂度棘轮。

## 9. 已知边界（别当缺陷报）

- `00-preamble.js` 是空壳，图谱里不产生符号节点。
- jsdom 不做 CSS cascade：面板样式只能断言「规则文本存在」，不能断言渲染结果；视觉层要靠实机截图。
- 空 catch 共 220 处（精确口径 `catch (e) {}` 行内形态；A/B 类入口已逐步接错误池），绝大多数是宿主探测/可选读，按「不改语义不加日志」原则保留。内部错误池面板已接入错误箱，见 `docs/catch-policy.md`。
- moli 单会话不能驱动引擎交互阶段：面板内容、真实渲染耗时必须在玩家环境或引擎已起的环境验证。

## 10. 工具索引（49 项，按职责分组）

| 组 | 工具 |
|---|---|
| 构建 | build_js.js, check_structure.js |
| 门禁 | run_all.ps1, pack.ps1, verify_cache.ps1, snap.ps1, install-hooks.ps1 |
| 校验 | validate_adapters.js, check_claims.js, check_key_types.js, check_src_types.js, check_vanilla_types.js, check_lint_ratchet.js, check_coverage.js, check_framework_api.js, check_dolonline_guard.js |
| 矩阵 | gen_adapter_matrix.js, gen_cheat_matrix.js, gen_key_registry.js, gen_direct_exit_matrix.py |
| 适配 | check_mod_updates.js, audit_adapters.js, resolve_missing.js, adapter_pipeline.js（一条龙：解包→audit→resolve→草案→重生成→测试）, _check_keys_mod.js, _check_char_names.py, scan_mod_vars.js, modcache_state.js, new_adapter.js |
| 发布 | push_api.js, release.js, publish.ps1, _check_release_1912.js |
| 本地 AI | ai_search.ps1（XERJ 双端检索）, web_research.ps1（web2md 抓一手资料） |
| 调试/基准 | find_def.js, bench_places.js, bench_split.js, perf_probe.js, theme_preview.js, report_branch_gaps.js, gen_test_fixture.js, _seg_bounds.js, coverage_tests.js, run_coverage.js, run_coverage_par.js, codegraph_sync_light.py, gen_arch_data.js, gen_arch_html.js |

复跑：`node tools/gen_arch_data.js` 产出数据，`node tools/gen_arch_html.js --out <路径>` 渲染可交互页；两者同源。

本地 AI 工作流见 `docs/ai-workflow.md`：`tools/ai_search.ps1` 查 XERJ 双端索引，`tools/web_research.ps1` 用 web2md 抓一手资料；两者归入工具矩阵「本地 AI」组，但不是门禁。

## 11. 知识图谱（codegraph CLI 缺失后的替代）

- 2026-11-21 起本机 codegraph CLI 不可用，`.codegraph/codegraph.db` 亦缺失（目录只剩 .gitignore），原 `codegraph impact / sync` 通道停摆。
- 现由 `tools/gen_arch_data.js` 从四个权威源生成图谱：`javascript/src/manifest.json`（161 段 / 6 层）、`keys.registry.json`（432 键 / 12 适配器）、`tests/data/adapter_matrix.json`（432 条 / 984 探针）、`boot.json` + `01-core.js`（版本双源，现均为 2.5.4）。
- 产物 `.codegraph/arch-data.json`：**611 节点 / 607 边**（层 → 段 → 适配器 → 键），并汇总 49 工具 / 30 技能（当前技能根）/ 69 测试 / 34,499 行源码；该文件被 `.gitignore` 忽略，属于各机器本地产物。
- 边界：这是**声明级结构图**，不含函数级调用边；改码前影响面判断仍以 grep 与源码为准。

## 12. 可交互架构页

- 单文件页：`docs\architecture-interactive.html`（236,690 B，v2.5.4，2026-12-16 重生成），无外部依赖，可离线打开；与 `.codegraph/arch-data.json` 同源。
- 四视图与数据同源（均来自 `.codegraph/arch-data.json`）：
  - 知识图谱：611 节点 / 607 边，按层 → 段 → 适配器 → 键展开；
  - 工具矩阵：49 个工具，按构建 / 门禁 / 校验 / 矩阵 / 适配 / 发布 / 本地 AI / 调试分组；
  - 技能索引：30 个技能（当前构建环境技能根目录下 `*/SKILL.md` 的 name/description/version）；
  - 作弊矩阵：432 条声明键 / 984 探针 / 12 适配器。
- 重生成：`node tools/gen_arch_data.js` → `node tools/gen_arch_html.js --out <路径>`；页面生成后校验无 `__ARCH_DATA__` / `__VERSION__` 占位符残留。