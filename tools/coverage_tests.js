/*
 * 覆盖率测试序列（单一真源）。
 * run_coverage.js（串行）与 run_coverage_par.js（分组并行）都从这里取序列，
 * 避免「加测试只加一处、另一处漏跑」。顺序 = 串行基线顺序，改序会影响 c8 分支真值小幅漂移。
 */
"use strict";

const TESTS = [
  "tests/smoke_dom.js",
  "tests/test_mce.js",
  "tests/functional_e2e.js",
  "tests/integration_gender.js",
  /* 2026-11-06 新增：面板开关循环回归（单例 / 节点不增长 / 淡出收敛 / 事件不重复绑定），
     挂在覆盖率序列而不是加全链步号，避免步号全量重排 */
  "tests/stability_loop.js",
  /* 2026-11-07 新增：键名核对启发式单测（lib/keycheck.js 的纯函数层）。
     原先是孤儿测试——run_all 12 步、覆盖率序列、CI 三处都不跑它，而 check_claims /
     check_key_types / check_coverage 三个工具共用这层内核，坏了没人发现。
     放在覆盖率序列里只会多跑几百毫秒，且不加载产物，不影响覆盖率数字。 */
  "tests/test_keycheck.js",
  /* 2026-11-07 新增：声明驱动矩阵回读（423 条 / 965 探针自动派生断言）。
     这一步是唯一真跑"写入→回读→undo"的执行器：morefarm / dolopt / domrobin 三个
     适配器在 tests/ 里零命中，靠它才有覆盖。 */
  "tests/test_adapter_matrix.js",
  /* 2026-11-07 新增（branches 门槛 70→80 整改轮）：负向路径专项。
     前 7 个测试几乎只走"正常路径"，未覆盖的 1,300+ 分支大多是 IF 的 else 侧，
     即「宿主缺失 / 数据缺失 / 非法入参」的拒绝分支。这两个测试专喂坏数据，
     断言"不抛 + 明确拒绝"，也是"UI 拒绝路径 / 适配器负向分支"的可执行形态。 */
  "tests/coverage_negative.js",
  /* 框架缺失：resolveMB() 会缓存框架对象，必须在全新实例里验（故独立文件） */
  "tests/coverage_negative_noframework.js",
  /* 锚定触发状态机（07f-pins*）：入队拒绝/去重/整线混合、确认条冷却与跨地点残留、
     立即触发的防重入与 used 落盘、段末清理记已完成、取消锚定、旧键迁移、直达触发。
     同时充当任务 #165「锚定触发状态机」的自动化验收面。 */
  "tests/pins_state_machine.js",
  /* FertilityExpansion 孩子页（04a-14/15/15b）：孩子列表三种形态、存活判定两道通道、phase 兜底语义、
     好感/地点/长大写入与留痕、养育/先天四项钳制、模组自带作弊 10 项执行。整改依据同 branches 门槛轮。 */
  "tests/fert_kids_state.js",
  /* 统一回退中心（08c）：12 类留痕的分发与三条「只审计不可回退」的显式拒绝、分组/全部回退计数、
     面板区块的真实点击（全部回退 / 回退本组 / 行级 / 刷新 / diff 预览开关）、空态与 24 条上限。 */
  "tests/undo_center_state.js",
  /* 恋爱/转化阶段（02-romance）：条件源码九种形态的静态解析、写入后复检、原生恋人卡槽三种形态、
     转化档位 build 差额补偿与超限钳制。 */
  "tests/romance_stage_state.js",
  /* 庄园自动维护（03b-global-maint）：幂等写入 + 首次 before 留痕、单键/全量回退、六个维护动作的门控
     （艾弗里关系 / 塔卫技能 / 技能 1000 / 火坑升级 / 房间计数）、每日调度的 localStorage 状态机。 */
  "tests/maintain_state.js",
  /* 特质求值（06b-traits-eval）：traitEval 九类表达式翻译、traitDisplayName 模板、compileVanillaTraits
     缓存、四类方向写入经 grantTrait 反证、revokeTrait 移除后复检、强制标记与收藏。本套测试同时钉住
     两个 06b 真实缺陷的回归面（includes 表达式被路径正则吃掉、isnot 字符串值写 NaN）。 */
  "tests/traits_eval_state.js",
  /* 地点阶段（07d-places2）：placeStageRead 容错、placeStageWrite 钳制/宿主拒绝/town_projects 建壳/
     首次 before 留痕、placeStageUndo 还原与删字段、阶段区 −1/+1/拉满/回退四条真实按钮路径、
     teleportTo 的段落不存在拒绝。 */
  "tests/places_stage_state.js",
  /* Mod 作弊页（05a / 05a2 / 05a3）：模组查询归一化、任务/阶段/能力/剧情/数值四组控件的真实点击与
     拒绝文案（未声明 skipVar / 无 varPath / 未知操作）、numeric 能力写 1/0 语义、搜索过滤与折叠工具。 */
  "tests/modcheat_ui_state.js",
  /* 言灵页核心（07i-yanling-core）：状态读写容错、window.isCrossdressing 钩子装卸与幂等、
     三项存量净化（数组与 Set 两种背景特质形态）、正面名声拉满幂等、1s 守卫 tick 的压回与自停、
     开关白名单与留痕 before/after。 */
  "tests/yanling_state.js",
  /* 原版态度五项直写（08b）+ 说话态度三档维持（05b2）：未知项/非法值/无 $uncomfortable 拒绝与自动建壳、
     一键全解除与全恢复、逐条回退、全局页与快速面板真实按钮路径、维持锁 prev 语义、tick 修正计数与
     暂停后不再复位、解除维持（保留 / 还原）、旧数字入口按最近锚值映射。 */
  "tests/attitude_state.js",
  /* 言灵页一键动作（07i-yanling-actions）：每条动作的「可写 / 键缺失 / 类型不对 / 前置未就绪」三态，
     NPC 槽位解析与 Gwylan / Kylar / Whitney 状态写入、Time.date 降级口径、监狱庇护枚举空串语义。 */
  "tests/yanling_actions_state.js",
  /* v2.1.17 言灵补丁（07i-yanling-quick-data / 07i-yanling-quick）：52 条 / 4 选项卡分组、
     布尔/置数/相对增量/时间四类写入、晒痕数组与枷锁承租人特殊写入、宿主缺失拒绝、留痕只记首次、
     逐条撤销与整页撤销、选项卡渲染与切换状态。 */
  "tests/yanling_quick_state.js",
  /* 剧情页（07h-render2/3）：真实 $scenes 注册表（fixture）驱动的分区/懒渲染/展开收起/锚定/一键完成/
     直达触发禁用态/空注册表说明 —— UI 拒绝路径必须真走到。 */
  "tests/scenes_page_state.js",
  /* v2.0.20 四项改动真实路径：ensureFarmState 补 farm_attack_timer 的五种态（缺失/NaN/已合法/fs=0 不写/
     空壳早退不写）、kylarWatch 一键被监视写入与分页项、KylarStalkingReversal 15 段并入且不写 V.scenes、
     30 条静态地点抽检 + 9 条无 $location 证据场景的负例（不得被臆造地点）。 */
  "tests/kylar_farm_state.js",
  /* 模组页「命令式动作」组（05a3）+ 全局批量解锁（03a-global-batch）：动作行三条拒绝路径
     （未实现 / 抛异常 / 面板渲染失败）、衣物全解锁三种 op 与坏条目守卫、食谱全解锁与重建条目。 */
  "tests/mod_actions_batch_state.js",
  /* 数值固定（07f-lock）：锁定/更新/取消、空路径与空段与非有限值三条拒绝、不存在当前值绝不造键、
     tick 强制写回与坏条目跳过、全局页面板真实点击与输入框回车提交、自定义锁定项回显。 */
  "tests/lock_panel_state.js",
  /* 战斗终结 + 扩展转化 + 格威岚花园兜底（03c-global-combat / combat2）：8 个战斗动作的写入语义
     与「对象缺失不造键」、未知 key / 动作抛错两条拒绝、扩展转化三级来源与回读判定、
     格威岚状态兜底与段名前缀判定。 */
  "tests/combat_transform_state.js",
  /* 角色页快速面板（05b-modcheat-player）：折叠组开合、$prof 缺失补壳、逐件/全部获得武器
     （喷雾补容量弹药、已持有保持现值）、应用/相对写法/回退、锁定目标非数值拒绝与取消锁定、
     一键方案（经典开局 / 全属性拉满）整组写入。 */
  "tests/quick_panel_state.js",
  /* 特质管理区（06c-traits-ui / 06d）：关键词过滤（搜索态强开组、只留匹配行）、折叠工具
     全部展开/收起、系列行阶段下拉 应用/跳至最高/回退初始、收藏置顶 ☆→★ 与取消、
     单条特质 获取/移除、数值 改数值（相对写法）/非数字拒绝/回退。 */
  "tests/traits_ui_state.js",
  /* :passageoverride / :passageinit / unfreeze 钩子（07f-pins4-hook）：庄园兜底、MOD 重放清理、
     直达出口/回触发点/分支并链、链外出口、Farm Work、链内末段线性播完与循环回点、
     队列触发（锚定项等待确认条 / 旧档项任意推进触发）、pending 消费、unfreeze 包装。 */
  "tests/pins_hook_state.js",
  /* 回退中心边界（08c-undo-center）+ 展示名解析（08e-undo-labels）：不可回退类型拒绝、
     单条分发（set/clear/append 成功与缺 path/异常）、分组与全部回退统计、区块渲染（空清单 /
     24 条上限 / 审计徽标 / 刷新 / diff 预览），以及留痕键→中文名各命名空间与兜底。 */
  "tests/undo_center_edges_state.js",
  /* 适配器负向分支（05a）：能力切换 / 剧情操作 / 数值写入的拒绝路径（模组未注册、条目缺
     varPath|skipVar|completeVar|progressVar、未知操作码、原版根拦截、parent 缺失），以及
     list / string / boolean 三条写入通道与 cheatReadSafe 异常兜底。 */
  "tests/adapters_negative_state.js",
  /* 动作直调通道（05a3）+ 存档就绪判据 hasV（01-core）：用测试内自建适配器覆盖
     actions 两种声明形态（直挂 / entry 内）、动作幂等与 ifMissing 语义、动作错误四分支、
     hasV 的 window.V / State 两条来源组合。不依赖任何真实模组（Dolonline 已于 2026-11-12 撤下）。 */
  "tests/adapter_actions.js",
  /* 锁定恢复真实路径（2026-11-09 从 run_all 第 5 步移入序列）：注入早于读档 → 翻页写回、
     面板全部可锁 path 批量核查、说话态度与言灵守卫定时器随恢复入口起表。
     原先是本序列的孤儿（只在 run_all 里单跑、不参与覆盖率），合并后一处跑全。 */
  "tests/lock_resume.js",
  /* 2026-11-09 新增：plain 分支补测专项。report_branch_gaps.js 把未覆盖分支分为
     catch / shortcircuit / ternary / env-guard / dead-guard / plain 六类，其中 plain 是
     「普通 if 的拒绝侧从没被喂到」的欠账。本测试专打这类高价值分支：
     diff 预览队列封顶与空队列拒绝、地点中文名无匹配、未知 NPC 特质撤回、按活动页签重渲染的
     mods/places 分发、面板容器缺失时的渲染早退。
     不覆盖 dead-guard（if (!V) 且 V=getV()，getV() 恒返回 {} 兜底，结构性不可达）。 */
  "tests/plain_branches.js",
  /* 2026-11-12 新增（v2.0.22）：森林商店「无剧情场景直达」。锁死三件事 ——
     forest_shop 独立成组且排在 gwylan_garden 之前（seen 先占先得，否则主场景仍是仪式剧情段）、
     主场景=Forest Shop 且正门 Forest Shop Entrance 作为子入口保留、
     mbCETryOnShell 缺失才补 $tryOn 壳且不覆盖玩家试衣进度（$tryOn 缺失会让 <<forestShop-main>>
     首行读 .autoReset 抛 TypeError、且尾部只有 $tryOn.value is 0 分支才给出口链接）。
     另含注册表 placeHolder 注释样本过滤（空名条目不得进剧情列表）。 */
  "tests/forest_shop_direct.js",
  /* 2026-11-12 新增（v2.0.23）：四主题（黑金 / 星空蓝 / 赛博朋克 / 青瓷）。
     设计参考 MapleLantern v1.1.8 src/style.css 的 amber / star / cyberpunk / jade 四套 token 原文。
     锁死四件事 —— setTheme 认四个名字且非法回落 gold、三类 mce-theme-* 互斥且悬浮球同步、
     cycleTheme 顺序 gold→starry→cyberpunk→jade、三套 token/纹理（含星空 58° 银河带与 ≥12 星点）
     真的进了 MB_CSS；另含确认条跟随与 html data-mce-theme 这条按压环取色通道。 */
  "tests/theme_four.js",
  /* v2.1.14 经济 · 学业 · 农田 · 消耗品 · 纹身（07m 两段）：数据层写入/拒绝分支、
     vcore-econ 留痕与逐条回退、全局页 ⑪ 渲染（三个中文下拉 + 按钮点击到存档的真实链路）。 */
  "tests/vanilla_econ_state.js",
  /* v2.1.15 鹰塔工地（07n）：清洁度钳制/拒绝、材料只升不降与幂等、materials 缺失拒绝、
     vcore-bird 留痕 before 与删除语义回退、全局页 ⑫ 面板点击到存档的真实链路（含十二项设施一键满级）。 */
  "tests/vanilla_bird_state.js",
  /* v2.1.15 礼顿把柄（07o）：只清把柄 / 彻底解除两条力度、来源分支与警局线边界、
     vcore-leighton 留痕与删除语义回退、全局页 ⑬ 面板点击到存档的真实链路。 */
  "tests/vanilla_leighton_state.js",
  /* v2.2.1 UI 精修（07a-shell4-orn / 07a-shell2 / 07a-host-compat / 03b）：坏字段逐项修复、
     主题边饰四套帧、外观三开关 gate 与持久化、按压只缩放、≤560 抽屉让位快照、滚动摘 backdrop-filter、
     Esc/aria/roving tabindex、切主题零重建、宿主 token 快照协议、同值不写。
     2026-11-22 补入：此前只在手动单跑（覆盖率/CI 双门禁都没跑到新段），属门禁遗漏。 */
  "tests/ui_shell4_state.js",
  /* 2026-11-22 性能轮（07a-shell2 mceRestoreScroll / 08-npc-traits2 renderGlobal / 07f-lurker）：
     重绘保持滚动位（显式写回、顶部不写、非激活 pane 不动共享容器）、潜伏者自动搬运 tick 只刷
     3 行文本不重建全局页（含面板关闭期）、区块子节点身份保持。行为级断言，不测墙钟时间。 */
  "tests/perf_guards.js",
  /* 2026-11-22 食物库存 / 鱼获（07p-vanilla-food.js）：宿主键识别、单键/批量写入与首写前快照、
     参数拒收、vcore→ExtUndo→EconUndo→MB_CE_ECON_UNDO.food 回退全链、UI 渲染与宿主缺失拒绝。 */
  "tests/vanilla_food.js",
  /* 2026-11-22 艾弗里线放逐后保留房子（07q-avery-mansion-keep.js）：fate 四值读取、
     dismissed→active 复位、解雇场景标志清理、缺壳补建（不带 mb_ce_shell）、
     vcore→ExtUndo→KindUndo→EconUndo→MB_CE_ECON_UNDO.avery-keep 回退全链、UI 渲染。 */
  "tests/avery_mansion_keep.js",
  /* 2026-11-22 新增（v2.2.0 发布事故后）：版本双源门禁（tools/lib/guard.js）的夹具级单测。
     13 个场景覆盖「boot.json/01-core.js 缺失、JSON 损坏、MCE_VERSION 缺失、双源不一致、
     工作区与 HEAD 字节不一致、README 滞后/无标记、git 不可用」，全部断言 fail-closed。
     只操作 %TEMP% 夹具（一次 init + checkout 复位），不加载产物，不影响覆盖率数字。 */
  "tests/tools_guard.js",
  /* 2026-11-23 覆盖率提升轮：07m 经济/学业/农田/消耗品/纹身 plain 拒绝侧（幂等 / 非数组地块 /
     无作物催熟 / 超限钳制 / 纹身三态）+ 07i 言灵补丁非法入参与撤销结构变化。 */
  "tests/coverage_plain_econ.js",
  "tests/coverage_plain_yanling.js",
  /* 2026-11-23 覆盖率提升轮：07n 鹰塔 plain 拒绝侧（空壳读空串 / 满级无 bird / 撤销结构已不在 / 渲染缺 materials）。 */
  "tests/coverage_plain_bird.js",
  /* 2026-11-23 覆盖率提升轮：07p 食物 plain 拒绝侧与钳制（空串 / 无鱼种批量 / 负增量钳 0 / 超限钳 999999 / 回退数据不在）。 */
  "tests/coverage_plain_food.js",
  /* 2026-11-23 覆盖率提升轮：09-exports 悬浮球缩放钳位兜底（zs<=0 / bw<=0 / bh<=0 / 越界钳制）。 */
  "tests/coverage_plain_zoom.js",
  /* 2026-11-23 覆盖率提升轮：07l 原版档案 plain 拒绝侧（无犯罪/无博物馆/无 Remy / 留痕不存在 / 回退结构已不在）。 */
  "tests/coverage_plain_ext.js",
  /* 2026-11-23 覆盖率提升轮（第二步）：01-core 纯函数 name||"" falsy fallback（displayName / isVanillaNPC /
     isVanillaLoveInterest / isPerNpcRole）+ EdenChildIdOf 空串 + srcHasEndSignal 空串。 */
  "tests/coverage_plain_core.js",
  /* v2.2.7 需求③④⑤⑥：租金单位换算/每周租金/金额锁定与 tick 纠正、格威岚消失期 A 档（清计时保剧情）、
     Sam 公园驱逐 isInPark 包装与透传、认识角色 initnpc 初始化后数值写回 + 0→1 相认探测、三块阶段页 UI。 */
  "tests/extra_npc_state.js",
  /* v2.2.8 角色初见 7 条补录 + Eden/BlackWolf startPassage 修正 + 格威岚 13 条支线与 5 档阶段线：
     初见键入口/段落/角色归组/原版区归属、修错位只认 ForestHuntDebug、格威岚好感公式与区间、
     模拟写值后离开商店的还原、缺 yearning / wary>1 两条拒绝。 */
  "tests/scene_intro_gwylan.js",
  /* v2.2.8 艾弗里保持受伤（07v）：三档 timer/stage 档位、休养门控、每段冻结回写、
     切档保留首快照、解除还原未定义键、无庄园降级「仅休养」、非法档位/重复解除。 */
  "tests/avery_injury_hold.js",
  /* v2.2.8 四项实机 bug（08e / 06c / 07i-leaf / 07f-pins3）：回退中心 vcore+yanling 全量中文名与未知兜底、
     特质数值框「中文名（变量） 条件 阈值」标签、枝叶变装 variable 复用 plant + modder 唯一标记 +
     setup 重建后 index 自愈 + 模板缺失降级裸装、农场 $farm_work 四动物字段补齐与不凭空创建。 */
  "tests/panel_leaf_farm_fixes.js",
"tests/undo_labels_coverage.js",
  /* v2.2.7 贝利扣押拦截（07f-bailey）：默认不动原函数、开启后清单恒空（twee 走 rentdue 分支）、
     原引用只保存一次、连续 sync 幂等、无原版函数时拒绝开启、apply/restore 全程不被替换、
     旧档已扣押记录不被清空、UI 点击可切换。 */
  "tests/bailey_keep.js",
  /* v2.2.8 纯净模式（07w）：总开关读写、04b/05a3 写入拒绝与关闭恢复、07f 每秒回写整 tick 跳过、
     回退通道不被误拦（undoCheatModValue 在纯净模式下仍可执行）。 */
  "tests/pure_mode.js",
  /* v2.2.8 事件日历（07x）：14/7/30 天窗口、租金到期与逾期、扣押 +7/+8、假期月标注、
     passTime 探测与跳日透传、无时间戳降级提示、renderCalendar 真实行数。 */
  "tests/event_calendar.js",
  /* v2.3.10 衣装页（07z）：26 件定义 / 25 操作项、获得进衣柜、解锁只改实例、
     去除放回与必需解绑、来源状态开关、特殊件二次确认、批量与页面 91 按钮、防御拒绝。 */
  "tests/outfit_page_state.js",
  /* v2.4.6 服装库（07z2）：运行时目录 972 / 套装配套 / 容量 / 特殊 135 组合 / 批次回退 / UI。 */
  "tests/outfit_catalog.js",
  /* v2.4.6 服装库边界：状态归一化 / 缺模板 / 容量无限 / 颜色模式 / 特殊审计 / 回退分支 / UI 筛选。 */
  "tests/outfit_catalog_edges.js",
  /* v2.5.1 类型工坊（07z3）：59 中文类型 / 三副本同步 / 读档重放 / 冲突 / 同名隔离 / 批量与回退 / UI。 */
  "tests/outfit_type.js",
  /* v2.3.10 P0：剧情页残留 $replayScene 横幅、结束当前剧情后直达恢复、无残留不显示。 */
  "tests/replay_stale_banner.js",
  /* v2.3.10 P1：确认条重渲染重挂、sessionStorage 恢复 cheat 闭包并落档、
     非 cheat 旧闭包标记 stale 且拒绝确认。 */
  "tests/preview_persist_state.js",
  /* v2.3.0 玩家的游戏（07y）：63 项注册/唯一 id/7 分组、默认状态、逐项与子开关、全开全关恢复默认、
     四套预设、特质注册、财神 ×4/×0.5/×16、tick 全属性/技能/状态/战斗/三形/每日成长、真实页面 62 卡。 */
  "tests/player_game_state.js",
  /* v2.3.4 写入留痕：剧情解锁整表快照、阶段页 ±10/一键补齐、特质获取条件、武器失败文案、
     原版恋爱回退快照（含不回收服装的语义）。 */
  "tests/ledger_write_state.js",
  /* 0.5.13.8 独立构建：无全局 setup 时回退 SugarCube.setup、mountApi 契约成立；
     Neo 管理器圆球延迟插入时 CE 悬浮球仍上移避让（MutationObserver）。 */
  "tests/setup_fallback.js",
  /* 2026-12-13 绝望轮回（原版 Hopeless Cycle）：$hc / $prisoner 数值写入与钳制、留痕与回退、
     挑战 26 开关 / 23 完成键、结局 7 值 + Trials of Faith、一键进线骨架、Ending 跳转、
     localStorage 合并、全局页四组渲染。取证字段见 tests 文件头。 */
  "tests/hopeless_cycle_state.js"
];

/* 读原版 64 MB HTML 的测试：smoke_dom.js / integration_gender.js / pins_state_machine.js。
   解析成本高（smoke_dom 独占约 34 s，占全序列 27%），且是唯一会因 MCE_DOL_HTML 缺失而 SKIP 的一批。
   并行分组不按"是否读 HTML"分，而按实测耗时 LPT 装箱——它们的耗时就体现在 EST_MS 里。 */

module.exports = { TESTS };

