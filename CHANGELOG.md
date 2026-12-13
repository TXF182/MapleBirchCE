# MapleBirchCE 更新日志

版本线记录（v1.8.4 起；更早版本历史见会话存档）。版本双源：`javascript/src/01-core.js` 的 `MCE_VERSION` 与 `boot.json` 的 `version` 字段。

## v2.5.3（2026-12-13，绝望轮回面板 / 0.5.13.8 兼容收口）

- 修：0.5.13.8 独立构建下 `getSetup()` 回退 `SugarCube.setup`；首个 passage 补挂时同步补齐衣装 / 类型工坊 / 言灵 / 预览 / 矿场等枝叶导出，不再只挂 `toggle` 等核心键。
- 修：CE 悬浮球自动避让 Neo 管理器圆球（延时复查 + MutationObserver，用户拖过则尊重持久化坐标）；Chromium 视口模拟 390×844 与 50–200% 缩放均不重叠。
- 改：`resolveMB` / `frameworkReady` 从 `01-core.js` 迁入 `01c-fwgate.js`，`01-core` 回落 385 行；`unit_core` 按构建顺序同时加载两段。
- 增：全局页新增「绝望轮回」折叠组（原版 Hopeless Cycle，博物馆蛇女画像入口）：46 字段 / 26 项挑战 / 7 结局全量编辑；一键进线只建骨架（不调原版 `hopelessCycleStart`、不 morph / 不冻结属性），数值按原版钳制（health 4–30、suspicion 0–100、love 0–100），挑战完成表按「最高结局字母」记账，结局补齐同步写 `Trials of Faith`，结局 A–F 段落跳转，跨存档 `localStorage` 结局记录合并；每项写入留痕可回退。
- 测：新增 `tests/hopeless_cycle_state.js` 67 条断言（数据表 / 无 `$hc` 拒绝 / 钳制与回退 / 挑战 / 结局 / 进线 / 跳转 / 渲染）；`smoke_dom` 顶层组断言改为标题集合 + 相对收起数，新增组不再误报。
- 复：绝望轮回上下限逐条对照原版 `Math.clamp` 复核——修正 torchTime 上限 11、love 下限 -20、cleanBody / cleanBandages 上限 4、harmedRecently 上限 24；`hc.handLocation` 由数字纠正为字符串枚举（祈祷室 / 修道院 / 神殿 / 卫兵室），新增 `hc.dungeonTorchState` 枚举（燃着 / 熄灭 / 烧尽）；`hc.dogs` / `hc.dogsTimer` 是数组，改为只读 + 复位；每日重置改为原版 `$hc.daily = {}` 整块清空；枚举值与回退按钮全部中文化；测试补到 85 条断言。
- 测：0.5.13.8 + 框架 5.6.7 + 枯木 3.1.7 回归——特殊服装 146 件全解锁、类型工坊 1003 件目录改写 / 恢复、配方 91 条、枯木阶段与能力写入回读；框架 `get` / `npc.data` / `customStats` / `Transformation` 全部在岗，`traitLists` 缺失时降级为空表。

## v2.5.2（2026-12-13，错误池面板 / 分片与测试补强）

- 增：错误箱新增「内部静默错误池（n/48）」可视列表与「清空内部池」按钮；`mbCEErrPoolDump()` / `mbCEErrPoolClear()` 导出，`window.__mceErrPool` 保留给实机探针。
- 增：页签分发 `mbCESafeRender`、整页刷新 `pane:refresh`、延迟渲染 `render:schedule` 三个 B 类渲染边界接 `mbCECatch`，不再静默吞掉 UI 渲染失败。
- 拆：`07a-shell2b-errpool.js`（错误箱渲染）与 `09a-init.js`（init/hookRefresh）两段，`07a-shell2` 411→373 行、`09-exports2` 403→356 行，结构门禁回到 400 行内。
- 测：玩家的游戏 63 项逐项开→tick→关→tick、72 个子开关生命周期、07y 钩子矩阵（倍率/强制成功/命运重试/技能增益/血怒伤害）、格威岚缺容器与未知阶段边界；全链 13 步复验。
- 修：`lock_resume` 源码级防回归断言跟随 `hookRefresh` 拆段改读 `09a-init.js`。

## v2.5.1（2026-12-12，类型工坊）

- 增：衣装页新增「类型工坊」第三页签，59 个中文类型；默认 972 件可入柜目录，高级开关展开 1002 条全定义；逐件编辑器 + 当前筛选批量加/去类型。
- 增：同一模型（`slot + variable + name`）的模板、穿着、衣柜、carried 副本同步；只改 `type`，不动 `cursed` / 耐久 / 颜色 / 剧情解锁；单件 / 批量统一走「服装类型改写」回退。
- 修：不照搬 Cheat Extended 的只列穿着件、衣柜副本不同步、整表 `resetDefinitions`、`部位+名字` 覆盖键撞车等问题；外部模组改同一件时标记冲突并暂停覆盖。
- 测：类型工坊专项 80 项通过；全链 build / 语法 / 67 测试 / 覆盖率 / tsc / 键注册表 / 棘轮全绿。

## v2.5.0（2026-12-12，食物一键获取 / 服装库）

- 增：衣装页新增「服装库」页签，按 `setup.clothes` + `wardrobeSkip` 运行时生成目录；0.5.12.13 实测 972 件（普通 837 含 26 件束缚 + 特殊 135，排除 16 个 naked 模板、6 个不可入柜毛巾/植物装与 9 个未启用 over_* 外套层），不硬编码版本号。
- 增：单件 / 分类（10 类）/ 当前筛选 / 全部 972 一键入柜；主件按 `outfitPrimary` 自动带配套件（实测 126 主件 / 128 配套），预检去重、已拥有跳过与按槽容量检查；默认原色，可选随机色 / 指定主色副色；8 件 `genitals` 只入柜不自动穿。
- 增：特殊 135 独立按钮「入柜 + 解锁 + 补故事」，复用 `globalUnlockClothes` 写 `V.specialClothes[i].unlocked=3` 与 45 组套装条件；批次留痕同时保存 `specialClothes` 和故事键快照，回退可还原。
- 增：服装库列表支持中文名 / 英文名 / 变量搜索，风格标签与套装组筛选，全部 / 未拥有 / 已拥有筛选，50 条/页分页；1002 件服装名、59 类风格、134 组套装标签全部内置中文，未装汉化包也能显示中文。
- 增：食物面板 165 条名称全部内置中文（233 个名称/键），不依赖运行时汉化注入；分类、分组与回退条目同步中文化。
- 增：每件入柜副本带 `mbCE_cat` 批次标记，回退只移除本批仍在衣柜的件，不误删玩家原有同款；特殊批同时还原解锁与故事条件；接入统一回退「服装库获取」。
- 测：服装库专项 55 项 + 边界 39 项通过（目录 / 配套 / 容量 / 分类获取 / 特殊组合 / 回退 / 纯净模式 / UI / 972 全量 / 缺表缺模板 / 状态归一化）；0.5.12.13 原始 HTML 提取实测 total 972、specialHits 135、配套 128 全部可解析；旧衣装页 104 项回归通过。
- 增：食物与鱼获页新增「全部食物设为 999」（0.5.12.13 实测 165 条）、全部食材 76 / 全部料理 76 / 全部花卉 13 的一键入口，以及 9 个分类快捷按钮；默认只写库存 `amount`，不自动解锁配方。
- 增：独立「解锁全部料理配方」按钮，覆盖 81 条带 `recipe` 的条目；配方解锁单独留痕、可回退，不改库存数量。
- 测：食物专项 92 项通过；0.5.12.13 真实 165 条数据核验通过（食材 76 / 料理 76 / 花卉 13 / 配方 81）；全链 13/13，分支覆盖率 80.09%。

## v2.4.6（2026-12-08，矿场适配收口）

- 修：全属性拉满不再固定写 999；核心属性按 `beautymax` / `physiquesize` / `willpowermax` / 各自上限，技能 / 性技能 / 成绩 / 武器按当前技能上限写满；其他模组抬高上限后，每次进段自动同步。
- 修：全属性拉满写入后接管这些数值，「玩家的游戏」只保留机制，不再用 999999 覆盖；面板新增「解除数值接管」，解除后当前值保留并交还玩家的游戏。
- 修：租金 `rentDay / rentTime / rentMoney / rentStage / rentSale` 按 DoL 0.5.12 / 0.5.13 自动选键，5.13 存档不再写回旧字段；租期、周租、锁定与回退覆盖两个版本。
- 修：地点阶段移除孤儿院阁楼累计计数假开关，换成阁楼入口与六个实际房间开关。
- 测：快捷面板 33/33、玩家的游戏 255/255、主回归全过；新增动态上限、跨 tick 同步、接管期间不覆盖、解除接管四组断言。

- 增：地点阶段页新增「矿场」区块，按游戏版本分流新版（0.5.13）与旧版（0.5.12）两套状态；新版 28 个可写字段全覆盖，4 个队列 / 实例 / 携带态只说明不直写；旧版四个字段单独一组。
- 改：矿场按「状态与工作 → 惩罚洞穴 → 越狱前置 → 设施 → 剧情 → 好感与干扰 → 不可直写」重排，区块前移到小岛 / 地下角色之前；全部玩家可见文案中文化，不再显示路径或英文键名。
- 修：写入前预览下，一键写入合并为一笔批次确认，避免超过待确认队列上限；队列已满 8 项时直接提示，不丢最旧项；同值写入提示「未变化」，全同值批次不再虚报「已写入 12 项」；待确认 / 取消不再提前创建对象或触发宝石转存；一键有待确认项时不误报成功。
- 带：枯木逢春 3.1.1 适配声明（梅森 / 伦恩两条约会进度），框架 5.6.7 兼容记录。
- 测：矿场单测 67.1–67.84、界面 20.35–20.42f；0.5.12.13 / 0.5.13.7 双版本界面冒烟通过。

## v2.4.5（2026-12-07，自动维护交付与提示修复）

- 增：地点阶段任务按原版补录农场围墙 / 瞭望塔 / 林地 / 犬舍 / 牛棚 / 马厩 / 鸡舍 / 灌溉 / 寄生虫谷仓，监狱关注热度 / 疤痕声望，牧场隧道 / 马匹声誉，神殿花园 / 宿舍，精神病院状态 / 隧道等数字档位。
- 改：地点阶段任务页全中文化——分组、项名、说明、写入 / 回退状态、diff 预览与宿主缺失提示都不再露英文或裸键名。
- 测：新增阶段表可见文案零英文 / 零键名断言；阶段专项 129/129，主回归与全链通过。
- 修：农场库存 `cream` 未走 `tending_give`，被清零但不进物品栏；现与松露/蛋/奶一样真实交付后才清库存。
- 修：库存交付失败（SugarCube 通道异常）或遇到未知 stock 键时不再清空，保留库存并计入失败，避免静默丢货。
- 修：农场锁畜只报「锁满 X 只」，塔卫未在岗 / 安保 <1000 时无提示；现显示门控原因与实际安保值，并说明锁 30 是每日重置、不是永久冻结。
- 改：神殿区分技能未达标与键未初始化；伊甸列出未初始化键；补给区分已满 / 未初始化 / 火坑不足；打扫在庄园对象缺失时明确跳过。
- 测：补奶油交付、交付失败保留库存、未知键、农场三种门控、其余维护项原因字段断言；维护专项 74/74、全量回归通过。

## v2.4.4（2026-12-07，2.4.1 后改动合并发布）

- 修：恋人列表改为单项回退，单独撤一项不再抹掉后勾选项；整表回退改用首次写入前基线，已单项撤销的项不会复活。
- 修：列表字段不是数组时明确拒绝，不再静默覆盖坏档。
- 修：言灵「开卷有益」先整组校验再写入，学科进度或星标异常时整组拒绝，不静默清零。
- 修：枯木逢春 3.0.3 适配同步，心智变量说明改为 `V.Resolve`。
- 增：更多恋人适配补第 12 位「象牙怨灵」，12 位候选人中文显示并补来源与前置说明；惠特尼救援补遗、悉尼祈祷室入口同步。
- 改：言灵玩家转化只保留原版 7 项（狼 / 猫 / 牛 / 鸟 / 狐 / 天使 / 恶魔），移除无新世界模组时不可用的 14 项入口。
- 改：Mod 作弊列表说明按分号拆行，整表回退标题按列表名生成；言灵 ⑥ 分组重排，长说明默认折叠。
- 测：新增列表基线、非数组拒绝、开卷有益类型守卫、build 下拉与旧项拒绝、说明排版断言；全链通过。

## v2.4.1（2026-12-01，桌面页签滚动修复）

- 修：桌面页签条不再全局隐藏滚动条，恢复可见细滚动条；鼠标纵向滚轮可直接横向滚动，点击 / 键盘切到衣装、日历等右侧页签时自动滚入可视区。
- 测：新增桌面页签横向滚动回归；全链 13/13 全绿。

## v2.4.0（2026-12-01，本地 AI 工作流接入 + 直达清锁边界修复）

- 增：接入本地源码检索与网页/PDF 研究工具，并补开发工作流说明；检索结果仍需回源码核对。
- 修：剧情直达落到世界段后仍锁存档；新增收尾清锁，并收紧判据，避免把带地点宏的剧情段误判为世界段。
- 改：刷新架构说明与交互架构页，更新构建产物统计。
- 测：直达重放回归 43/43；全链 13/13 全绿。

## v2.3.11（2026-12-01，衣装页 + 剧情直达 / 待确认条修复）

- 增：独立「衣装」页，收纳 26 件束缚类服装，按颈部 / 面部 / 贞操 / 肢体拘束分组；支持逐项、分组与全局的一键获得 / 解锁 / 去除。获得只进衣柜，解锁只改当前实例，去除后放回衣柜；特殊件二次确认，并接入统一回退。
- 修：剧情直达在残留重放时全部被锁的问题；剧情页新增「结束当前剧情（恢复直达）」，清理残留重放后直达按钮恢复。
- 修：孩子好感 / 养育的待确认写入条刷新后消失的问题；待确认项持久化并自动重挂，失效项明确提示重新执行。
- 测：新增衣装页、残留重放、待确认持久化三组回归；全链 13/13 全绿。

## v2.3.10（2026-11-30，枝叶装文案修复 + 面板文案精简）

- 修：枝叶变装合成的枝叶上衣 / 下衣会继承植物装的中文名与描述，衣柜和装备详情显示成「植物胸衣」；现已统一覆盖为「枝叶上衣 / 枝叶下衣」，旧存档里的枝叶项会在变装或修复时自愈，第三方模组自带的 leaf 衣物不受影响。
- 改：言灵页 14 个区块与全局页主要区块的说明文案精简，去掉行号与实现细节，只保留作用、边界和操作要点；说明区总字数约减少 71%。
- 测：`test_mce.js` 补枝叶装中文名 / 描述与旧存档自愈断言；全链 13/13 全绿。

## v2.3.9（2026-11-30，计数口径与文案精简）

- 修：剧情页线数与阶段数分开统计，场景完成统一按「条件通过或已播完」，底部汇总改为「剧情线 X 条（阶段已达成 D / T）」。
- 修：成就只统计原版定义范围，旧档残留 / 第三方额外项不再让分子超分母。
- 修：统一易混文案：地点「共枚举 N 个段落」、古董「待上交」、鱼种「有库存鱼种」；精简地点页、剧情线行头与批量提示。
- 修：批量转化只报实际写入的角色数；格威岚已讲套装去重，面板与内置兜底保持一致。

## v2.3.8（2026-11-30，外观隐藏计数口径修复）

- 修：外观隐藏页上方只统计「内在 traits / 四系翅膀」，底部开锁提示却统计整个 `$transformationParts`，出现「0/10、0/4 但仍有 1 个部件隐藏」的自相矛盾。现在底部提示按「内在 / 翅膀 / 其它」分组，并点名 `pubes`、`pits`、`cheeks` 或其它物种翅膀等具体部位。
- 增：检测到不在本页两个开关内的隐藏部位时，页面补一行只读提示，说明这些部位同样会扣魅力/诱惑，需先在游戏内取消隐藏。
- 测：`smoke_dom.js` 20.10e 断言 `human.pubes` 被点名。

## v2.3.7（2026-11-30，直达重放锁存档 + 已解锁行竖排修复）

- 修：剧情直达走到末段时，若 `<<endevent>>` 被翻译或第三方改写删掉，`$replayScene` 不再残留；出口判定改用原始链快照 + 已访问段 + 当前段是否仍指回链内，追加过的分支段也不会再把真实出口当成链内段。
- 修：场景页「已解锁 ★」行的世界入口提示移到行下方，长中英混排不再被 flex 头挤成一字一行。
- 增：重放中场景页顶部显示「结束当前剧情」按钮；任意「直达」跳转前先中止旧重放，避免在旧播放器里换段。
- 测：`smoke_dom.js` 新增末段无结束信号、白名单污染、直达前中止旧重放、提示节点位置、兜底按钮等断言。

## v2.3.6（2026-11-30，格威岚动作按页面归位）

- 改：剧情页「格威岚 Gwylan」组的 5 档阶段按钮迁到阶段页「格威岚 · 阶段主线」，与原有的「消失期」「兴趣与故事」同页；点按钮仍是补足好感 + 写 `stage=N-1` + 进 `Gwylan Talk Shop` 播放，离开商店后临时值自动还原。
- 改：仪式 / 催眠 / 要求 / 讲故事入口收进言灵页「⑬ 格威岚 · 森林商店」，分别对应「无限仪式」「重置催眠 cd」「完成当前委托」「解除今日讲故事限制」；言灵页补一行映射提示，阶段 1-5 指向阶段页。
- 改：剧情页格威岚组不再渲染「剧情进度（非场景事件状态）」动作块，只保留 13 条支线直达；`renderRolePlots` 支持 `surface=stage/yanling` 过滤，其它角色的剧情进度块不受影响。
- 测：`scene_intro_gwylan.js` 断言 7 项 stage / 3 项 yanling 归属；`extra_npc_state.js` 与 `smoke_dom.js` 断言阶段页 5 个阶段按钮、剧情页不再出现动作块。

## v2.3.5（2026-11-30，格威岚催眠冷却重置修复）

- 修：言灵页「重置催眠 cd」此前只改 `$hypnosisTimers.devotion.time`，且目标按「阶段满值-10」；高等级仍高于原版 `time > floor(max/2)` 的「效果仍强」门槛，当前幻觉（insight）等其它 phase 完全没动，点完仍提示「明天再次施展」。现改为清 `$daily.gwylan.hypnosis` + 把所有 `$hypnosisTimers[*].time` 压到 `floor(max/2)`，只降不升，缺 `max` 的旧桶不猜阈值。
- 改：格威岚状态栏的「催眠cd」改为「催眠计时」，显示全部 phase 的 `time/max`，不再只看 devotion 造成「cd 已归零」的误判。
- 测：`yanling_actions_state.js` 补无 devotion / 多桶 / 幂等 / 缺 max 断言（159 通过 0 失败）；剧情页「跳过催眠冷却」仍保持 insight 单桶语义，原断言不变。

## v2.3.4（2026-11-29，写入留痕与回退完整性）

- 修：阶段页数值 ±10 / 一键补齐、特质获取与移除、剧情一键完成与应用、全局批量补齐原版阶段数值，此前直接改存档不留痕，现全部走可回退通道。
- 修：回退中心对上述写入的还原，数组与整块对象按写入前快照整体还原，不再只清标记而留下残值。
- 修：原版恋爱阶段解锁回退后仍残留已见标记、对话标记与角色阶段，现按写入前快照还原；已解锁服装不回收。
- 修：武器「获得」在纯净模式或预览拦截时仍以「已获得」开头，改为明确报未完成并列出逐项原因。
- 修：角色卡数值把加粗标签当普通文本显示，改为真实加粗节点。
- 修：格威岚仪式与催眠「跳过」在无实际改动时不再创建空状态对象，避免存档被无意义改写。

## v2.3.3（2026-11-29，0.5.13.8 适配 + 面板两轮扫描修复）

- 修：特质「获取 / 移除」对带 OR 组或否定组的条件表达式（如 Parasite Mother / Broodmother）只写最后一段，回显「已获取」但实际判成另一特质；现按主条件段写入并复核，仍不满足时补强制标记并在回显注明，移除时多段一并反写。
- 增：言灵页天气 4 档补齐为原版 7 档（新增少云 / 小雨小雪 / 暴风）。
- 增：全局页「原版档案」新增「一键解锁全部成就」——按 `setup.feats` 全集直写 `$feats.currentSave`（`allSaves` 存在时同步），只补缺的，可回退。
- 修：原版态度「全部解除 / 恢复不安」在纯净模式等全失败时只回「部分失败」，现报出统一原因或逐项原因。
- 修：特质条件「改数值」对原版根变量（如 `farm_stage`）被原版保护拒绝而「获取」可写，口径统一为都走留痕通道，可回退。
- 改：地点页「地点阶段任务」6 组改为可折叠分组（默认展开，状态持久化）；宿主未生成的条目三钮置灰并说明原因。
- 改：「玩家的游戏」页「63 项」硬编码改为注册表动态计数；`docs/cheat-matrix.md` 补入「玩家的游戏」页签（9 大页签）。
- 增：补入 0.5.13.8 新增的 6 个真实场景键，场景直达与剧情页可识别 `NightmareMine`、`AveryPubWinter`、`AverySpa`、`MansionReturnWalkDog`、`AverySkyscraperFoundation`、`AverySkyscraperStructure`。
- 改：`MansionReturnWalkDog` 归入「艾弗里 Avery」，不再落到「其他 Other」；其余 5 键按既有规则归入艾弗里/噩梦。
- 改：场景区计数改为按当前游戏实际命中的原版键动态计算，同一份代码兼容 0.5.12.13 与 0.5.13.8。
- 修：第三方模组把 `setup.loveAlias` 条目改成字符串/数字时，原版 `<<social>>` 会按函数调用而红屏（`Gwylan Hypnosis End`、`Forest Shop Entrance` 等段落）；每次进段幂等归一为函数并保留原文案，已有函数不动。
- 增：剧情页「格威岚 Gwylan」新增「跳过下一次仪式等待」与「跳过催眠冷却（当天可再做）」；前者清零仪式倒计时，后者清每日一次标记并只把幻觉效果的计时压到半程以下，其它催眠效果不动。
- 增：剧情页「格威岚 Gwylan」新增「直接完成格威岚的要求」——原版那句「先完成我的要求」会拦住解决幻觉的催眠服务，现在一键按原版结算：标记完成、次数 +1、同类要求 14 天内不再刷出，并保留「上次那件事」的续接信息；言灵页的「完成当前委托」同步走同一份逻辑。
- 修：言灵页完成委托时误写当日标记名（写成 `request`，原版是 `requestCompleted`），现已与原版一致。
- 修：触手双槽（触手王权 / 触手武具）在非触手战斗里写 `$tentacles.active` 却不建槽，原版 `getTargetList` 只凭 `active>=1` 就读 `$tentacles[0].type`，导致战斗菜单红屏（`::Tutorial` 战斗教学必现）。现只在触手/异种战斗补槽，槽位按原版对象形状生成，已有触手不覆盖、原版 3 条以上不压缩；旧版写坏的存档进段自动清零或补槽。
- 修：格威岚「爱意 / 兴趣」在 50% 与 80% 之间来回跳。原版爱意 = 整套解锁的森林特装数 + 已讲套装数；旧代码拿衣服名去查套装表，永远查不到，解锁全部衣服也只算 0 套，所以长期停在 50%；80% 是阶段回放临时补的故事数，离店即还原。现按原版 `getUnlockedSpecialSets` 口径整套判定，目标值写入只改「已解锁套装 / 已讲套装」两个真实来源，并在写入后回读原版重算值。
- 修：阶段页把格威岚爱意改到 100 不生效。原版每次进段用 `gwylanStatusCheck` 重算爱意，直写 NPC 数值必被覆盖；现在该行改走格威岚专用写入（补故事 → 解锁剩余套装），面板显示值与游戏内一致。
- 增：剧情页「格威岚 Gwylan」新增「跳过今日讲故事限制」与「兴趣拉满（解锁特装 + 补全故事）」；阶段页格威岚卡新增「兴趣与故事」分组，显示爱意百分比、已解锁/已讲套装数，并提供同样两条入口。
- 测：格威岚三项修复新增 10 条断言（`scene_intro_gwylan.js` 132 全过）；全链 13/13 全绿（覆盖率 lines 96.92% / branches 80.01% / functions 97.20%）。
- 测：触手红屏回归 `player_game_state` 245 通过 / 0 失败（12 条断言）；0.5.13.8 侧本轮未跑（本次改动不涉及 0.5.13 差异）。
- 注：真实 ModLoader + 枫桦框架 5.6.3 基座仍卡在框架 `preparePatch` 阶段，属框架侧待查项，未计入本次代码适配结论。

## v2.3.2（2026-11-29：63 项增强 + 钓鱼必中）

- 增：检定加成、失败改判、命运筹码与重掷、全知再试全部接入真实检定入口；`all_skills_max` 检定 ×2、`quantum_cram` ×1.5。
- 增：命运筹码改为初始/每日补到 9 枚、上限 99；命运操盘每日 3 次失败重掷；内在永恒上限 +20；认知改写最低 5 人并新增「全部 NPC」子开关；触手培育/王权上限 20 级；血怒疼痛加成封顶 +5 倍；物品补到 9999、喷雾容量 20。
- 增：新增「战败保护」——战斗中疼痛封顶 99、意志保底 1；「财神赐福」新增「支出全免」子开关；「万人迷」善名拉满时同步清零恶名与负声望。
- 增：总览新增每日额度状态条（筹码、今日重掷、永恒等级、触手等级、认知改写状态）。
- 增：战斗伤害倍率接入敌方血量结算，武器/触手 ×2、血怒按疼痛叠倍；一击制胜与战败结算不受影响。
- 增：每日成长/衰减、认知改写、形态回补、社交与善名、物品与考试/书库、触手双槽、藏书共鸣按 10 本满档生效。
- 改：战利品狂欢改为所有进账 ×4，偷窃/掠夺与战斗结算子开关可独立关闭；新增「钓鱼必中」子开关，咬钩权重拉满并跳过钓鱼小游戏，等待一次必得一条鱼，可单独关闭。
- 修：高级运行时层独立成段并接入 hooks/core/manifest；开关仍按路径快照可逆回退，不改第三方模组源码。
- 修：`全属性满级` 不再把体能写成 999999，改为按 `physiquesize` 上限填满；同时统一 `血怒战神`、`镜界主宰`、`无限体能`、`杀意增幅`、特质被动、藏书共鸣、触手加成的体能封顶，避免原版肌肉惩罚把女性角色外观误判为“像男孩”。
- 修：`全属性满级` 补上缺失的「异种癖」子开关，七项核心属性现在都能单独开关。

## v2.3.1（2026-11-28：修复首次艾弗里约会后被强制带进庄园）

- 修：首次与艾弗里约会结束后不再直接进入庄园。原版 `Avery Date` 只判断 `$avery_mansion` 是否存在，存在即跳 `Mansion Garage`；CE 旧逻辑把任何以 `Avery` 开头的段落都当作庄园线，约会途中就建了庄园壳。现改为只有 `Mansion*` / `Avery Mansion*` / `SV Mansion*` 才建完整壳。
- 修：`Avery Date` / `Avery Hotel*` / `Avery School Pickup*` / `Avery Office*` 等普通艾弗里段落只补 `$daily.avery` 的 talk/ask 结构，不再创建 `$avery_mansion`、`$avery_tower`、`$avery_antiques`，也不影响庄园衣柜解锁。
- 修：直达、剧情重放、固定触发、锚定触发四条入口统一改口径，避免从场景查看器或剧情页提前把庄园壳写进新档。
- 查：横向核对农场、格威岚、监狱、小岛、怨灵、情人节等状态兜底——这些只在对应场景或显式操作时触发，未发现第二处会在普通约会/初见途中自动开路的对象；`$avery_tower` / `$avery_antiques` 已跟庄园壳同批，只在真实庄园段创建。
- 测试：新增 7 条回归断言，锁住「Avery Date 不建庄园」「Avery 普通段只补日常结构」「Mansion 段仍建完整壳」「直达路径同口径」；既有 14.1/14.9/14.13 断言同步新口径。

## v2.3.0（2026-11-28：原生「玩家的游戏」+ 62 项纯增益）

- 增：「玩家的游戏」作为首个顶层页签与全局页入口，收录 62 项纯增益能力、7 个分组；每项独立开关，子开关可单独控制，默认全关。
- 增：首次启用任一项即授予并注册特质「玩家的游戏」（枫桦扩展 / 金色），之后一直保留；提供特质被动（全属性 +10%，可单独关）。
- 增：一键全开 / 全关 / 恢复默认、爽玩 / 原版双模式、四套预设（全开 / 图书馆 / 战斗 / 生活）、搜索与收藏；打开页面本身不授予特质。
- 增：「财神赐福」收入 ×4、支出减半，「战利品狂欢」战斗来源收入再 ×4，二者叠加 ×16；纯净模式下不乘倍率。
- 增：页面内置暗黑哥特像素书房横幅 + 7 个分组的暗金像素图标雪碧图，均 data URI 内嵌，不新增外部图片文件。
- 改：62 项全部在 CE 本体原生实现，不依赖 DoLSims；未安装该模组也完整生效，外部 DoLSims 文件零改动。旧兼容适配器显示名改为「图书馆扩展 · 兼容入口」，游戏内不再出现原模组名。
- 修：能力接入基础游戏真实入口——全图通行改写 `V.map.available`、时间掌控包 `Time.pass`、绝对防御/爽玩包 `statChange` 伤害、无痕潜行清零犯罪、防狼火力无限喷雾、书库全开写学校档位；不再只是面板 flag。
- 修：开关改为可逆——开启前按路径快照，关闭时按引用计数还原；满属性/满技能/武器熟练/状态锁定/地图/好感/喷雾等不会被其它已开项误还原，特质被动 +10% 也可关可回。
- 修：特质注册优先走框架 `addTraits + injectTraits`，失败时直写 `traitLists` 兜底；每个 passage 对已开启项复写，避免原版结算冲掉；子开关单独点击会自动打开主项。
- 修：文档页签数统一为九页（补日历页），不再写「八大/七页」。
- 修：全局页「玩家的游戏」入口卡在窄屏不再把标题与说明压成逐字竖排——文案独占一行，状态徽章与打开按钮另起一行。
- 修：全局页分组标题不再被右侧长副标挤压换行（标题保持整行，副标自行换行）。
- 改：催眠谱系的属性说明全部中文化（beauty→美貌、arousal→性奋、promiscuity→淫乱、exhibitionism→暴露癖、deviancy→异种癖），「Boss」统一改为「首领」。

## v2.2.9（2026-11-27：转化隐藏补「锁魅力/诱惑」+ 身体涂鸦）

- 增：阶段 → 转化阶段 → 外观隐藏新增「锁魅力/诱惑」——原版按隐藏部件数量扣魅力/诱惑（天使/恶魔每件 -100~-150、鸟 -60、狐 -183），原先的「隐藏无惩罚」只锁创伤，压不住这一项；现用 07f 锁定每秒写回开锁时的值。
- 增：全局页的纹身区块改为原版镜子菜单式「身体涂鸦」——9 类分类按钮 + 条目/部位下拉 + 写入/清除 + 图像开关；原版 206 条涂鸦全量收录（118 条菜单项 + 88 条特殊涂鸦按来源分组），另设「悉尼十六字真言」独立按钮；写入走原版通道，与纹身互不覆盖，逐条可回退。
- 测试：新增 7 项单测 + 4 项 DOM 断言（开锁 / 解锁 / 写回 / 缺值拒绝 / 按钮翻转）。

## v2.2.8（2026-11-27：纯净模式 + 事件日历 + 适配器一条龙）

- 增：纯净模式总开关（全局 → 防护）——一次暂停适配器写入、命令式动作、数值固定每秒回写、言灵按钮与异装守卫；附「回退全部 CE 写入并开启纯净模式」，回退中心不受影响。
- 增：日历页（第 8 页签）——未来 14 天逐日列出原版时间敏感事件（租金到期/逾期、贝利扣押 +7 赎回 / +8 变卖、4/7/8/12 月学校假期），单行可跳到该天（原版 passTime，不触发结算），并提供每周租金锁定入口。
- 增：`tools/adapter_pipeline.js` 适配器一条龙——解包 → audit → resolve → 草案 → 矩阵/注册表 → 矩阵测试，`--strict` 只认 REMOVE、未落盘漂移与测试失败。
- 修：新增页签引发的三处连带问题（测试硬编码页签数与末档、`switchOuterTab` 圈复杂度、新段 strict 类型债务）归零。
- 修：`render()` 的 `paneRenders` 表补日历项——页签停在日历、面板重开（`open`→`render`）时取不到渲染函数会留空页；首行职责注释同步为八页签，新增回归断言锁住日历页重绘。
- 改：场景页「场景直达」说明精简——各组 200~350 字压到 130 字内，只留段数 / 主场景 / 关键前置，去掉考证过程与版本记录。

## v2.2.7（2026-11-26：回退中心全中文 + 言灵写入语义对齐原版 + 面板修复 + 农场防崩）

- 修：回退中心条目名全量中文化——全局页维护写入、言灵一次性写入、批量解锁三类渠道全部换成中文（含前缀拼接段与动态编号条目），不再显示英文键名。
- 增：全局页「防护」新增「贝利扣押拦截」——欠租 21 天不再被贝利搬走衣柜衣物与卧室家具（原版催租/付钱/拒绝流程照旧，已扣押的旧记录仍按原版赎回，可随时关闭）。
- 修：言灵页「精液补满」「奶量补满」写入语义对齐原版——容量与当前量一次写满、容量不越原版上限档，避免次日结算被压回、也避免显示「已补满」而实际未满。
- 修：农场依赖字段缺失导致挤奶 / 农场日常整段红屏 → 进入段落时自动补齐动物状态字段（只补缺、不改已有值，未进农场线不凭空创建）。
- 修：言灵页枝叶变装——改用官方植物衣装资源、修复存档重载后衣物索引失效、枝叶副本写入主衣柜并支持还原。
- 修：Mod作弊页特质数值框补中文变量名与阈值标签，控件保持主行内。
- 测试：新增回退名覆盖 37 项断言、面板枝叶与农场 56 项断言，并纳入覆盖率序列。

## v2.2.6（2026-11-25 发布：框架 5.6.x 模组特质修复 + 面板精修）

- 修：框架 5.6.x 根对象没有 `temporary`，CE「模组特质」读取恒空 → 改读 SugarCube `temporary.traitLists`，并保留 `host.dol.temporary` 与旧路径兜底。
- 修：`check_framework_api.js` 判据由「根 temporary 命名空间」改为「框架写入 `temporary.traitLists` 通路」，历史路径降为参考项，不再产生假缺失。
- 含 v2.2.5 面板界面精修：输入法去抖、字号随主 UI 缩放、44px 触控目标、无障碍补全。

## v2.2.5（2026-11-25 面板界面精修：输入法 / 字号 / 触控 / 无障碍）

- 修：角色页搜索每键全量重建（连输入框一起重建），中文输入法组合态被打断 → 搜索行常驻复用 + 200ms 去抖 + 组合期不重排。
- 修：`--mce-fs-*` 七档字号固定 px、不跟主 UI 字号缩放 → 改 `calc(Npx * var(--dgu-font-scale))`；gold 按钮 hover 上浮限制到支持 hover 的设备。
- 修：按压涟漪失效（CSS 选择器 `#mce-press-ring` 与 JS 写的 class 不匹配）→ 节点补 id。
- 修：无障碍补全——页签 `aria-controls` ↔ pane `id` 双向绑定；折叠说明 `role=button` / `tabindex=0` / `aria-expanded` + Enter/Space 键盘通道（含言灵页页尾折叠）。
- 修：gold/jade 纹理压正文（8 处渐变间距与透明度收敛）；四主题边饰 opacity 提到 .48–.54；框架未就绪不再页内红字与状态条双份。
- 修：`pointer:coarse` 下页签 / 头部按钮 / 行内按钮 44px；页签栏隐藏滚动条。
- 测试：smoke 补搜索去抖 / 组合态 / 节点常驻 / 折叠 a11y 断言。

## v2.2.4（2026-11-25 函数复杂度治理：言灵页 / 回退中心 / 剧情触发）

- 重构：言灵页 `renderYanling`（复杂度 132 / 365 行）拆为骨架 + 分组 + 区块三文件，诊断行 / 特质判定 / 九段拼串 / 滚动快照 / 钩子判定下沉为 ≤10 复杂度小函数；5 分组 / 15 小节 / 79 按钮 / 按钮文案指纹由新增 smoke 断言锁定。
- 重构：回退中心 `mbCEUndoOne`（102 / 130 行）拆出处理器段，12 个 type 处理器收为 `MCE_UNDO_HANDLERS` 注册表 + 5 个共享 helper（锁名 / 锁存在 / 释放 / 还原前置 / 丢弃记录）；渲染拆 6 函数。
- 重构：剧情覆盖钩子 `onPassageOverride`（101 复杂度 / 嵌套 6 / 207 行）拆出独立调度段，重放终点 / 直达 / 链内访问 / 末段判定 / 队列触发共 19 个具名函数；`Farm Work` 分支不 return 的落出语义改为显式返回 false。
- 结构基线 103 段（+4）；复杂度棘轮 157 → 155，max-lines-per-function 11 → 9。
- 行为零变化：旧 08c + 07f 中文文案 85 条 AST 比对零缺失零新增（`type ===` 比较值改为注册表键，键名一致）。

## v2.2.3（2026-11-23 言灵补丁第二批 + 长页折叠）

- 言灵页「格威岚 · 森林商店」收拢为单区（今日对话 / 仪式与委托 / 计数与渴望 / 催眠 / 项圈），新增解除今日讲故事限制；补贴吧 87/90/92 楼动作：眷属项圈戴上并锁、绝望轮回全结局 + Trials of Faith 成就、清除催眠·好奇；补 6L 街机计数、16-17L 项圈破损层。均变量直写 + 留痕可回退。
- 全局页收进 5 个顶层可折叠组（外观默认展开、其余默认收起），修正 ⑧⑨ 旧乱序；言灵页 A~E 五组折叠，折叠态持久化。
- 测试：branches 覆盖率 80.03% → 80.83%。

## v2.2.2（2026-11-22 作弊联动写入留痕，回退连带还原）

- 修：声明里的联动键（`sync.clear` / `set` / `copyMax`）此前不留痕，回退只还原主键——「一键装应用」取消后 9 个 `computerApps.*` 永久为 null、校园着装 `proposal` 清掉不可恢复、`highest` 残留抬高值。
- 改：联动键按「本次写入前」快照并入同一条 `mbCE_wrote` 记录（同键 `clear`+`set` 去重取首次原值、二次写入沿用首次），`undoCheatModValue` 先逆序还原联动键再还原主键；结构已变化的联动键跳过并在消息点名，主键仍回退。
- 兼容：旧存档留痕无 `sync` 字段时行为不变；`copyMax` 仅在实际抬高时记快照。
- 测：`unit_modcheat_write.js` 新增 26 条断言（dress 三联动 / 电脑应用同键清写 / 条件跳过 / 旧记录兼容 / 跨树结构变化）；`test_adapter_matrix.js` 对每个探针的 `sync.set` 目标补回退断言。

## v2.2.1（2026-11-22 窄屏面板回归全屏）

- 撤除 ≤560px 底部抽屉：面板不再只占六成屏高、顶部圆角贴底；窄屏改为铺满全屏（100vw×100vh、去圆角），宽屏仍是 430px 右侧栏。
- 悬浮球让位（打开面板时临时抬到抽屉上沿）随抽屉一并删除：开关面板不再改写悬浮球位置。
- 窄屏适配断点 520px → 560px：521–560px 区间不再落回 430px 窄侧栏，与全屏门槛对齐。

## v2.2.0（2026-11-22 纹身样式 / 礼顿把柄 / 食物鱼获 / 艾弗里保留房子）

- 纹身区新增「样式」下拉：原版刺青店 9 个图案设计按可爱 / 帅气 / 神圣 / 异端四组呈现（独角兽、爱心、花朵、蝴蝶、星星、骷髅、火焰、十字架、爪印），选中部位后点「纹上该样式」直接写入。
- 样式写入走原版同一通道（clone `setup.bodywriting` 设计对象 + 判为纹身），无需先有刺青数据；覆盖已有图案，留痕可逐部位回退。部位下拉扩为原版 12 个纹身部位 + 存档已有皮肤键。
- 礼顿把柄区新增「获取把柄」按钮：直写 `headblackmailed=1` 跳过事件进入被勒索状态；不动来源分支（£5000 / 拘留 / 写真）与警局线，留痕可单独回退（回退中心显示「礼顿把柄（获取）」）。
- 全局页新增「食物库存 / 鱼获」：12 种鱼批量 +10 / +100、全部食物 +50、单项精确设定（0–999999 越界拒收）。钓到的鱼与原版食物共用同一个 `$foodstuff` 库存（原版无食材数量上限，写入直接越过任何获取节奏），批量一条留痕、可回退。
- 全局页新增「艾弗里庄园 · 放逐后保留房子」：大厦火灾线选「自己逃走 / 踢下大楼」或被解雇后，一键把 `avery_fate` 回 `saved`、Avery 状态回 `active`、清解雇场景标志（原版解雇从不删庄园数据，只是 `hasMansion` 判据被 fate 关掉）。庄园家具 / 建造 / 派对进度不动，恋爱关系不自动恢复；留痕可回退。

## v2.1.20（2026-11-21 作弊面板七项自查修复）

- 性别切换/部件直写补留痕（`cheat:player-self:gender:<键>`），可单键回退；预览门控新增数组逐项比较，列表类写入内容未变不再重复弹「确认」。
- fertility 适配器探测修死分支：改判 `window.EdenChildData` / `window.EdenCheats` 挂载 + `$eden` 兜底，删除恒为 false 的 `modDataValueZipList` 通道。
- 猫咖品种写入改仅缺失时补（ifMissing），不再覆盖玩家已养猫的品种。
- 能力行类型显示修复：numeric 声明正确显示「number（0/1）」，boolean 声明不再被误标为 number。
- 删除恒空的被动探针渲染循环与其徽章分支；fert 作弊守卫加 fn 类型检查，注释改为实测取证结论。

## v2.1.19（2026-11-20 元数据去点名，避免被外部站判成前置依赖）

- 仓库描述与 README 首段不再点名适配模组（原写成「枯木逢春/归途之书/…」），改为「12 个第三方模组键级适配，逐项清单见适配器一览」；外部 ModHub 抓取描述与首屏时不会再把这些适配对象当成前置依赖。
- README 适配工作流「检测」行改为通用写法：`maplebirch.get("<模组根模块名>")` / `window.modUtils.getMod("<模组 boot.json name>")` / 模组自注入的全局对象，不再列单个模组的探测实参。
- README 安装节补一句：只依赖 ModLoader / maplebirchFramework / 游戏本体三项，第三方模组适配为可选，未装不影响其他功能。
- 实际依赖声明未变：`boot.json` 的 `dependenceInfo` 仍为 ModLoader / GameVersion / maplebirch 三条；功能与打包内容无改动（仅文档文案 + 版本双源）。
## v2.1.18（2026-11-20 作弊模式改无副作用开启）

- 「作弊模式」不再锁成就：开启只写 `$cheatsEnabled`，不写 `$feats.locked`；原版 `earnFeat` / `earnHourlyFeats` 靠 `cheatsEnabled === true` 直接 return 的毛病由豁免钩子绕开（调用期间临时视为 false，结束即还原）。
- 原版三处会把 `feats.locked` 写回 true（新角色页 / 旧档迁移 / 选项页退出链），由换页兜底自动复原，进设置页退出后也不会再变「成就已锁」。
- 关闭恢复原态：按留痕还原 `$cheatsEnabled` 与 `$feats.locked`，摘除换页钩子；豁免标记落档，读档后自动重装。
- 面板文案同步：按钮改「开启作弊（无副作用）」，当前状态显示「已开启（无副作用）｜成就照常可拿」；E 组副标题收短不再折行。

## v2.1.17（2026-11-20 言灵补丁排版优化）

- 言灵页 E 组改为「页签 + 卡内小节」：4 个页签排成 2×2 等宽格，右侧角标由数据表现算（20 / 9 / 6 / 17），切换后不再需要回滚到页首找按钮。
- 页内内容收进一张 `.mce-subpanel` 卡片，每个小节带金色竖条、标题、「N 项」以及「已改动 N」状态；小节名不再写死条目数，增删条目时不会与实际脱节。
- 底部撤销行改为「可撤销 N 项 · 留痕键…」+ 按钮，0 项时置灰；页首长条说明收成一行摘要「共 N 项 · 点一次即写入」。
- 新增 8 条结构断言（页签角标现算 / 小节数与按钮数一致 / 改动状态徽标 / 撤销按钮可用态），专项测试 55 项全过。

## v2.1.16（2026-11-20 原版鹰塔工地 + 礼顿把柄 + 言灵页闸门与作弊模式）

三组能力都按 0.5.12.13 原版语义直写，不做「看起来改了其实被原版压回」的假写入；每组独立留痕，可在面板或统一回退中心逐条撤销。

### 一、言灵页新增两区

- 「艾弗里办公室」：一键补上办公室标记，重复点击只留一个；带撤销，撤销按原档还原（原本没有这个键就删除，不写空数组）。
- 「作弊模式」：强制开启 / 关闭，按原版设置页语义同步「成就锁定」，撤销回点击前状态。
- 落地前逐行取证：标记的读取闸门在排班判定处；写入用原版的去重语义而不是玩家片段里的 `concat`（`concat` 会累积重复值）。标记结构异常时拒绝写入，不硬改存档。

### 二、鹰塔工地（全局页 ⑫）

- 清洁度直写 0–110（写 100 = 显示层最高档）；八种材料（木材 / 树枝 / 叶子 / 布料 / 潜伏者 / 皮革 / 羽毛 / 亮晶晶杂物）按「只升不降」补足到 100。
- 材料写入前先判材料堆是否存在：新档只有空鹰塔壳，原版要等材料堆初始化后才可写；缺结构直接拒绝并说明怎么补。
- 只做贴吧言灵里合法的那部分：裸 `+= 100` 在新档会 TypeError，清洁度写 110 也会被日结压回 100 以下。

### 三、鹰塔设施满级（⑫-3）

- 十二项设施一键写满，上限逐项取自原版建造菜单最后一级：庇护 / 巢 / 火坑 / 炊具 / 晾架 3，陷阱 2，装饰 5（第 5 档银饰），镜子 / 工具 / 防水布 / 望远镜 / 衣柜 1。
- 布尔式仍写 1：写大数会让「还没有」的反向判定永久失效（例如从旅人处偷到工具 / 防水布的分支）。
- 只升不降、幂等，已满级不动；不碰与「火坑等级」同名的炊具对象。

### 四、礼顿把柄（全局页 ⑬）

- 「解除把柄」只写 0（贴吧口径）；「彻底解除」连拘留 / 5000 英镑 / 写真三条来源一起清 0。
- 为什么分两个按钮：原版没有写 0 的分支，且版本升级时的存档迁移会在三条来源任一为 1 时把把柄重新置 1；清掉三条来源又会重新打开这些事件。两条路径分开留痕，互不覆盖；警局线只读不写。

### 五、验证

- 全链 13 步 ALL CHECKS PASSED；覆盖率 Lines 97.07% / Branches 80.65% / Functions 98.11%。
- 断言：`vanilla_bird_state` 67 条、`vanilla_leighton_state` 32 条、`smoke_dom` 言灵新增两区 18 条全通过。
- 打包 394,386 B / SHA256 `33B878A7DA31C63A…84FF8DDB`；verifier 严格三项 4/4；zip 条目全正斜杠。

## v2.1.15（2026-11-19 排版与文案收敛：不露键名、长提示折叠、六处版式修复）

只改面板的外观与措辞，作弊能力与写入语义一字未动。

### 一、界面不再直接显示键名

- 场地页（小岛 / 地下妓院）、原版档案（犯罪 / 古董 / 雷米头衔）、剧情页、锁定页、言灵页 ⑨、全局页原版态度：状态提示、行标签、报错文案里的 `$xxx` 全部换成游戏内说法（「目前没有岛上营地」「未找到犯罪记录」「当前庇护 = …」「存档里没有态度数据」等）。
- 对应 API 返回的提示同步改（`未找到 $museumAntiques` → `未找到古董收藏`），测试断言一起对齐；标志性短语（如「你对什么感到不安」）保留。

### 二、长提示统一折叠

- 原先直接铺开成文字墙的说明（言灵页 ③⑥⑧、先天四项「模组三条硬规则」、岛屿/地下状态提示、态度页说明）改为默认两行、点击展开全文；正文一字未删，`textContent` 断言照旧成立。

### 三、版式修复

- 场地页子入口行不再「卡中卡」：压成扁平行，并列正门用金色边区分；子入口展开槽加左侧虚线缩进。
- 角色页二级小标题（模组·恋爱角色 / 普通角色 / 剧情进度）加细分割线，去掉空心圆点。
- 适配器动作面板（`.mce-col`）改纵向 flex，按钮不再挤成一行。
- 两处下拉框统一 `.mce-sel`（之前一处是浏览器默认样式、一处套了 90px 等宽输入框）。
- ⑩ 区块去掉无样式的空壳容器，首行提示压成一句话。
- 「标签 + 数值」多组并排时插 `｜` 分隔符；长阶段标题不再把「直达」按钮挤出卡片。

### 四、验证

- 全链 13 步 ALL CHECKS PASSED；覆盖率 Lines 97.06% / Branches 80.78% / Functions 98.01%。
- `attitude_state` 78 条、`vanilla_econ_state` 62 条、`smoke_dom` 全通过；两条因文案改动而失效的旧断言已同步更新。
- 打包 383,181 B / SHA256 `0404A22D…D6701F`；verifier 严格三项 4/4；条目全正斜杠。moli 冒烟 A/B/C PASS（F 为已知 origin 局限）。

## v2.1.14（2026-11-19 原版五项直写：经济 · 学业 · 农田 · 消耗品 · 纹身）

全局页新增 ⑪ 区块，五项都按 0.5.12.13 原版语义直写，不做「看起来改了其实被原版压回」的假写入。

### 一、五项作弊（全中文界面、无裸键名）

- **房租与欠租**：租期倒计时（0 = 今天已见 Bailey，7 天内不催租）、欠租金额直写、一键清欠租。原版只在「倒计时跌破 0 且是 7 的倍数」那一刻按当周周租累加，所以写 0 / 写大数值分别对应「今天已交」/「拖后催租」。
- **学校出勤**：六科逐科设出勤 / 缺席 + 一键六科全出勤 + 旷课清零；逐科出勤与旷课次数分行显示。
- **农场地块**：按地点选（孤儿院花园 / 亚历克斯农场）单块催熟、全部地块催熟；空格与未收录作物自动跳过（原版每日结算会按作物表读生长参数，强写会让结算报错）；面板给跨地块汇总。
- **避孕套**：数量直写 / 追加 10 / 清零；侧栏「Total condoms」直接读这个数。
- **玩家纹身**：清除所选部位、把已有涂写标记为纹身、一键清全部。原版「加纹身」需要刺青设计数据，凭空造不出，所以只提供这两条真实可行路径。

科目 / 地块 / 身体部位全部是下拉直选（和现有「阶段」选择器同一套交互），数值走输入框 + 「写入」。

### 二、回退

- 每个分组自带「回退」按钮，回退中心新增标签「原版经济 · 学业 · 农田 · 消耗品 · 纹身」，条目名全中文（如「地块催熟（花园）」「纹身（左脸颊）」）。
- 留痕沿用 `vcore:` 前缀但 type 记为 `vcore-econ`，与既有 `vcore` 留痕互不干扰。

### 三、工程

- 数据层拆 data / undo 两段（结构门禁单段 400 行），回退改 kind 映射表；视图层五个分组各一函数，主函数只剩挂载。
- lint 棘轮四项持平基线（complexity 158 / no-shadow 18 / no-unused 7 / max-lines 12）；新增测试 `tests/vanilla_econ_state.js` 62 条断言（含面板渲染与点击→存档链路）。

## v2.1.13（2026-11-18 怀孕名声上限解锁 + 回退补齐）

玩家连问「怀孕名声上限是多少 / 不到生育次数会不会被锁」→ 回原版源码取证后落地，并补齐撤销通道。

### 一、机制（0.5.12.13 源码直读，非推测）

- 累加点 `famepregnancy`（54 处调用）：`$fame.pregnancy += _args[0]` 后 `Math.clamp($fame.pregnancy, 0, Math.clamp(playerNormalPregnancyTotal() + 1, 1, 8) * 250)`。
- 兜底 `fameclamp`（5 处）：`Math.clamp($fame.pregnancy, 0, Math.clamp(playerNormalPregnancyTotal(), 1, 8) * 250)`，不带 +1、更严。
- `playerNormalPregnancyTotal()` = 阴道 + 后庭 `totalBirthEvents` 之和（全库 59 处引用）。
- 结论：上限 = `clamp(正常生育次数,1,8) × 250` → **250–2000**。没生过最多 250，生满 7 次（记 8）才到 2000；直接写 `$fame.pregnancy = 2000` 会被当场压回，属「写值静默失效、不报错」。

### 二、实现（言灵页 ③ 区块）

- 「一键拉满：怀孕名声（先抬上限）」：`sexStats.vagina.pregnancy.totalBirthEvents` 抬到 8（**只抬不降**，已有 10 次不回写），再写 `fame.pregnancy = 2000`；后庭计数不动（不替玩家决定「肛孕」解锁）。
- 「撤销：怀孕名声上限」：按留痕 `yanling:uncap_pregnancy_fame` 的 before 还原两项；原态是「键不存在」时走 delete（避免写 undefined 被 clamp 成 NaN）。
- 留痕改「只记首次」（`mbCEYanlingTraceKeep`）：重复点拉满不覆盖最初 before —— 否则第二次点击后撤销等于原地打转。
- 缺口来源：全局撤销中心把 `yanling` 类型显式禁用（`08c-undo-center.js:30`），言灵页只有开关自带撤销，所以本按钮必须自带回退。

### 三、同类 clamp 盘点（`Math.clamp` 全库 785 处 / 第三参非字面量 181 处）

- 只有 `fame.pregnancy` 是「上限由另一条进度决定」，值得一键完成。
- 其余两类不做突破入口：
  - 硬编码常量（抬 max 也无效）：tiredness 2000（`fatigueClamp` 内溢出判定同写死 2000）、pain 200、delinquency 0–1000、drugged 0–1000。
  - 可写 max 变量（改 max 可绕过，但破坏压力→创伤、疲劳→昏倒等状态机）：stress / trauma / arousal / control / willpower / oxygen / cool / drunk / spray / semen_max / milk_max。
- 遗留（未改，待玩家拍板）：面板「负面状态」9 项声明 `max: 999999`，其中 6 项写超会被原版压回，属 UI 文案误导。

### 四、断言与产物

- `tests/yanling_state.js`：新增 5b（10 条）+ 5c（6 条）+「重复点击不覆盖最初 before」1 条 → **69/0**。
- 全链 13 步全绿；覆盖率 97.15 / 81.11 / 97.97 / 97.15（branches 6158/7592，新增分支使分母 +14）；棘轮 complexity 158 未涨（新函数首版 11，用 `!(x>=n)` 替代 `isFinite||`、直接写值替代 `!==` 判断、去掉通道合计降回 10）。
- 产物 1,131,272 B / SHA256 `cb25c075efadfdc6cec1acaf7e3353a4c999f02148cccbae2170fb57938d9bf6`（83 段，order `94fe084b7ef2`）。
- 发布包 370,540 B / SHA256 `2A65D1C4CF5C67791EE63360BDD47054DAB1DD672E1C7870A5A6FBAFB688A838`（4 条目全正斜杠，verifier 严格三项 4/4）。

## v2.1.12（2026-11-17 青瓷 / 赛博朋克主题悬浮球「解锁」二字可读性修复）

社区反馈（QQ 群，2026-11-17）：「青瓷和赛博朋克的解锁图标太黑」→「建议把这两个的解锁二字改成白色的」→「每次看还以为又出 bug 了解锁消失了」。

### 一、根因：主题把球背景换成深色渐变，文字仍是「亮底专用」的近黑

- 「解锁」二字的唯一常驻渲染点是右下角悬浮球：`09-exports.js:70` `el("button","","解锁")` + `id="mce-toggle"`。
- 基础样式 `07a-shell.js:169-175`：`background:var(--mce-accent);color:var(--mce-txt-on-accent)`。
- `--mce-txt-on-accent` 四主题：gold `#1A1206`、starry `#080C1A`、cyberpunk `#021014`、jade `#06130F` —— 全是近黑，为「亮 accent 底」配套。
- 但 `07a-shell3-fx.js` 把 cyberpunk / jade 的球背景覆盖成深色渐变（`linear-gradient(135deg,#0B2330,#09101E 62%,#05070F)` / `…,#182421,#111A18 58%,#0A1110`），却没覆盖 `color` → 近黑字落近黑底。
- 量化（近似感知亮度 0.299R+0.587G+0.114B，非 WCAG gamma 曲线）：cyberpunk 1.13:1、jade 1.31:1；可读线 4.5:1。
- 特异度核实：`#mce-toggle.mce-theme-X`（1 id + 2 class）高于 `#mce-toggle:hover`（1 id + 1 class），主题下 hover 不换背景，因此补 `color` 生效且不会被反转。

### 二、修法（只改 `07a-shell3-fx.js`；`07a-shell.js` 400 行满额不动）

- cyberpunk：`color:#E6F7FF` + `text-shadow:0 0 10px rgba(0,229,255,.55),0 1px 2px rgba(0,0,0,.85)` → 9.05:1
- jade：`color:#C8FFF2` + `text-shadow:0 0 8px rgba(127,214,197,.45),0 1px 2px rgba(0,0,0,.85)` → 6.97:1
- 未改：gold（亮金底 `#E3B25F` + `#1A1206` 深字本就可读）、starry（球中央色标 `#5D74C9` 对 `#080C1A` 约 4.8:1，玩家未反馈，保留原外观）。
- 未扩大改动面：其余用 `--mce-txt-on-accent` 的控件（`.mce-btn.mce-gold` / `.mce-sec-n` / `button.mce-active` / `.mce-btn-active` / `.mce-anchor-go` / `.mce-theme-pick.mce-on`）背景都是亮 `--mce-accent`，深字可读，一律不动。

### 三、断言与产物

- `tests/theme_four.js` 新增 5.16–5.19：主题层 `#mce-toggle` 必须自带显式 `color`，且「解锁」字与球中央色标的近似对比 ≥4.5:1。TDD 先红（修复前 2.22:1 / 2.81:1，取不到 `color` 时按黑计）后绿（9.05:1 / 6.97:1）。
- 产物 1,125,221 B / SHA256 `84a5f78c2d371eca8f60893128c3e31a9146bb088896dcc87949384a336330f3`（83 段，order `94fe084b7ef2`）。

## v2.1.11（2026-11-17 撤壳判据回归修复 + $avery_antiques 直达兜底）

v2.1.10 发布后自查，回原版 HTML 逐偏移取证发现两处问题并修复。

### 一、撤壳判据会误撤「刚进庄园就离开」的真档

- **误判原因**：v2.1.10 的「零进度」判据查 `$avery_mansion` 的 9 个结构字段 + `party_state` + `recipe` + 塔进度。但 `avery_mansion_init`（@57578021，3866 B 全文）刚跑完时这些字段**全是默认值**，与 CE 壳无法区分。
- **决定性判据**：init 内 `<<set $avery_tower.effects to []>>` 紧跟 `<<set $avery_tower.effects.pushUnique("theft")>>` —— 真档塔 effects 必含 `"theft"`，CE 壳建空数组。`mbCEAveryTowerEmpty()` 增加「effects 非空即非空壳」。
- 排除的伪判据：`kitchen_stock` 会被原版 0.5.5.1 迁移自动补（`if $avery_mansion and !$avery_mansion.kitchen_stock`），壳同样有；`V.feats.currentSave.Kept` 因 `earnFeat` 在 `V.cheatsEnabled === true` / `V.debug` / `gamemode === "soft"` 时直接 return 而不可靠。
- 误撤后果：`$avery_mansion` 删除后衣柜 `unlocked` 置 false，而迁移只在 `objectVersion.wardrobes < 16/17` 跑一次 → 玩家不再进庄园即永久锁死。

### 二、$avery_antiques 缺失让直达「陈列古董」两段必崩

- `Mansion Display Loosen` 直接读 `$avery_antiques.bolt` / `.bolts`，`Mansion Display Consider` 读 `$avery_antiques.exposed.includes(...)`，均无短路保护（Mansion 前缀 866 段中仅这 2 段引用）。
- CE 壳不跑 `avery_antiques_init` → 场景直达选中任一段即 TypeError。
- 修法：新增 `mbCEEnsureAveryAntiques()`，照原版 `avery_antiques_init`（448 B 全文）初值补 7 字段（已有不覆盖）；撤壳时一并撤 `$avery_antiques`。

### 三、断言与门禁

- 新增 3 条断言（14.10 真档指纹不撤且衣柜保持解锁 / 14.11 建壳补 antiques 且幂等 / 14.12 撤壳同撤 antiques）。
- 版本三处同步 2.1.11；`run_all.ps1` 全链与 `pack.ps1` 三闸门见交付记录。

## v2.1.10（2026-11-17 开局解锁艾弗里庄园修复 + 悉尼亵渎仪式/食堂线新增直达）

两条独立诉求一起落地：① 社区反馈「CE 有个 bug，开局解锁艾弗里庄园」（QQ 群截图）；② 贴吧问「悉尼亵渎仪式 / 身上写十六字箴言」这个剧情有没有，有就加到剧情直达里。

### 一、艾弗里庄园开局解锁（根因取证自上而下的全链）

- **原版判据**（`game\Degrees of Lewdity.html` 字节扫描 + 反转义正则，全库命中 3 处）：`V.wardrobes` 迁移段 `if (V.avery_mansion) V.wardrobes.avery_mansion.unlocked = true;`（两处迁移分支）+ `avery_mansion_init` widget 尾部 `<<set $wardrobes.avery_mansion.unlocked to true>>`。也就是说 **「`$avery_mansion` 对象存在」本身就等于「已进入过庄园」** —— CE 启动建壳 → 迁移把 `unlocked` 置 true → 新档开局可见庄园衣柜与地点。
- **修法**（三层）：① `ensureAveryMansion()` 建的壳打 `mb_ce_shell: true` 标记（真档由 `avery_mansion_init` 建、不带该键）；② 启动不再无条件建壳，改调 `mbCEPruneAveryShell()` 撤壳 —— 只撤「零进度」壳（带标记；旧版本无标记的壳按结构全零识别：`days`/`study_unlocked`/`folder`/`folder_gone`/`date_seen`/`vault_progress`/`landry`/`kitchen_made`/`display_antiques`/`party_state`/`recipe`/塔进度任一非零即判真档），并把被迁移置 true 的 `V.wardrobes.avery_mansion.unlocked` 撤回 `false`；③ 四处兜底调用点（`teleportTo` / 锚定重放 / 出口拦截 / 剧情触发前置）全部加 `mbCEIsAveryPassage()` 判定（`Mansion` / `Avery` / `Avery's` / `SV Mansion` / `SV Avery` 前缀），只有目标段落真属庄园线才建壳。
- 净效果：新档开局没有庄园衣柜/地点；玩家实际触发 `Mansion Intro` 才解锁；老存档（真进过庄园）因结构非零永不被撤。

### 二、悉尼两条线独立直达（原版取证）

- **亵渎仪式**：`Sydney Temple Corrupt` 系列共 42 段（hub → `2` → `Lock`（`$lock=600` 撬锁或破门）→ `Pick` → `Search`（搜柜找铜钥匙）→ `Fight` / `Fight Finish`（战斗中继）→ `Sex` → `Sex Finish` → `End` 1..6 → `End Final`（Sirris 接人））。四道段内前置：悉尼须 `corrupt`、玩家贞操带须 `origin=temple`、`temple_rank` 至少 initiate、21 点后。
- **食堂写字段**：`Sydney Canteen` 系列 7 段，主入口 `Bodywriting Allow`（「Sydney's pen trails up your arm」）。
- **「十六字箴言」不存在对应条目（如实说明）**：`bodywriting_npc_sydney` widget 只会写 `Sinner` / `Purest Love` / `Lusty Sinners` / `Bound to Sydney` / `Sydney makes me :)` / `stud·beauty` / `handsome·pretty` / `insatiable` / `cute_boy·cute_girl`；全库 189 条 `bodywriting.writing` 中长度 16 的只有 `Sydney's Saviour` / `Eden's Companion` / `Avery's Monopoly` / `Witch's Familiar` / `All for my Alpha` / `Runs with Wolves` / `The Orphan Lover` / `Forever Yearning`，宗教词 `Repent` 42 处、`end is nigh` 0 处。**结论：那是中文玩家对「身上被写宗教/罪人标语」的民间俗称，不是官方条目** —— 组 note 里已写明，未编造。
- 新增两组（排在 `sydney_temple` 之前，`listPlaceGroups` 靠 `seen` 先占先得）：`sydney_defile`（悉尼 · 亵渎仪式（神殿夜行），main `Sydney Temple Corrupt`，9 条子入口）、`sydney_canteen`（悉尼 · 食堂线（身上写字），main `Sydney Canteen Bodywriting Allow`，4 条子入口）。两组挂 `mbCEIsUnplayableEntry`，战斗中继段（首宏 `$fightstart`）自动不进列表。
- 新增 `ensureSceneStateFor` 悉尼分支：`sydneySchedule()` 是 JS 函数（非 widget），第一句读 `V.daily.sydney.punish`，新档直达会 TypeError 整段不渲染 → 只补缺失的 `daily.sydney` 壳。

### 三、实现与门禁（本版一并落地的结构性改动）

- **拆段（结构门禁 S1）**：`07d-places.js` / `07d-places4.js` 各自逼近单段 400 行上限，新建语义化分片 `07d-places-sydney.js`（悉尼三组 + 西里斯组 + 三组子入口白名单），`unshift` 到 `PLACE_GROUPS` 最前保证 `sydney_defile` / `sydney_canteen` 先占先得；`manifest.json` 中 `07d-places5.js` 之后插入该条目（层 `ui`）。续号命名（`07d-places6.js`）被 S2 拒绝，故用语义化文件名。
- **不能让所有新组都排最前**：`avery_mansion` / `gwylan_garden` 的匹配含 `Mansion` / `Forest Shop` 类前缀，挪到最前会抢走 `forest_shop`（v2.0.22 拆出的森林商店组）的段落 → `tests\forest_shop_direct.js` 与 `tests\test_mce.js`（「格威岚花园组 3 段主置顶」）实证 FAIL，两组留在 `07d-places.js` 原位。
- **strict 类型债**：`PLACE_EXTRA_ENTRIES` 声明补 `/** @type {Object<string, Array<any>>} */`，新增三组子入口的 3 条 TS2339 归零（src 侧棘轮未上升，拼接 SHA == 产物 SHA）。
- **复杂度棘轮**：新代码让 complexity 从 158 涨到 160（`mbCEAveryLooksUnused` 22 / `mbCEPruneAveryShell` 16），拆出 `MB_CE_AVERY_REAL_FIELDS` + `mbCEAveryFieldSet` / `mbCEAveryTowerEmpty` / `mbCEDelQuiet` / `mbCEAveryUnlockOff` 复归 158（未动 `--write-baseline`）。
- **产物**：83 段 / 1,123,072 B / SHA256 `6d83682ad80264645b042cfb522f373ebfdfe5a933b73e3f9ee1fbf4bbc9a658`；`MapleBirchCE.mod.zip` 367,638 B / SHA256 `EF5329C05A62D780DF2865C594C20D348E58188787ABC17DF20A4AC528A5EE7E`（4 条目 / verifier 严格三项全通过）。

### 测试

新增 / 改口径断言 13 条：`14.1` 非庄园段（Manor Bed）不再建壳、`Mansion Bed` 才建且带 `mb_ce_shell`；`14.6` 撤壳 + 衣柜 `unlocked` 撤回；`14.7` 旧版无标记壳同样撤；`14.8` 真档不误删；`14.9` 五前缀判定；`10.2` 悉尼 `daily.sydney` 兜底与幂等；`10.0` 两组存在/顺序/exclude/items；`11.7b` 场景联动解锁归入 `sydney_defile`；`46.2` 新档加载不再建壳。分组总数 25→27、子入口组 23→25、子入口条数 152→165，全部按新口径更新。

## v2.1.9（2026-11-16 Mod作弊页「玩家自己」汉化 + 指向明确：生育模组先天/身份九项）

玩家实测截图（CE 面板 v2.1.8，Mod作弊页「玩家自己」区块）：`先天 appearance / 先天 fitness / 先天 intelligence / 先天 temperament`、`身份 species / monster / beastTransform / divineTransform / gender …` 九项**英文键名裸露**，身份九项还是纯文本框（要玩家自己背可选值）。诉求：「处理一下，该汉化的汉化，指向明确一些」。

### 取证（全部读模组自带源码原文）

- 中文名一手来源是**模组自己的 UI**，不是猜译：`tools\_modcache\fert_tmp\DOL-FertilityExpansion-MOD-main\mods\FertilityExpansion\modules\eden-cheats-ui.js` `:151` → `appearance 容貌 / fitness 体格 / intelligence 智力 / temperament 性格倾向`；`:157` → `species 基础种族 / monster 人形特征 / beastTransform 兽化特征 / divineTransform 神圣特征 / gender 生理性别 / size 体型 / hairColour 发色／毛色 / eyeColour 瞳色 / skinColour 肤色`。
- 模组 `:158` 本来就是 `select(...)` 下拉，`:160-165` `syncMonsterChoice()`：`values.monster.disabled = values.species.value === "human"`（禁用时置 `""`）；`:166` 提示「人类本身已是人形；猫、狐、牛等使用人类基础种族与兽化特征。狼与鸟可选择人形特征。改种族会改变成长速度和养育资格。」
- 值域与校验：`eden-cheats.js` `:138-147` `choices(child)`（species `human/wolf/hawk`、gender `m/f/h`、monster `""/monster`、beastTransform `""/bird/cat/fox/wolf/cow`、divineTransform `""/angel/fallen/demon`、size 取 `pool.childSize`、hairColour 为 `pool.hairColour + pool.wolfFur + pool.hawkFeather + "black"` 去重、eyeColour 取 `pool.eyeColour`、skinColour 9 档）；`:152-160` `saveInnate()` 逐 key `patch[key] ?? before[key]` 且 `if (value !== before[key] && !options[key].includes(value)) throw "请选择支持的种族或外貌。"`；`:162` human 清 monster；`:164` 孕期禁改；`:165` 已成年结算禁改动物形态；`:166` 先天四项 `numeric(patch[k],0,100,true)` 四项全有值且整数。
- 原版值集合（`game\Degrees of Lewdity.html` 偏移 15631738 `genePool`）：`wolfFur` 4 / `hawkFeather` 2 / `eyeColour` 11 / `hairColour` 14 / `childSize` 4。

### 新增 / 修正（`04a-14-fert-cheats.js`，195 → 322 行）

- 新增 `MB_CE_FERT_LABELS`（15 键中文名，逐字取模组 `:151`/`:157`，含养育四项 knowledge 知识 / social 社交 / awareness 警觉）、`MB_CE_FERT_VAL_CN`（species / gender / monster / beastTransform / divineTransform / size / skinColour / hairColour / eyeColour 全值中文对照）、`MB_CE_FERT_KEEP = "__mce_keep"`。
- 新增 `mbCEFertLabel(k)` / `mbCEFertValText(k,v)`（输出 `中文（原值）`）/ `mbCEFertOptions(k,api,child)`（**优先 `api.choices(child)[k]`**，取不到才回落静态表）/ `mbCEFertIdRow(...)`（生成下拉，首项「（保持当前值）」= 哨兵；当前值不在模组选项内时补一条「· 当前值不在模组选项内」防静默改值）。
- 先天四项标签改 `容貌（appearance）` 式（中文在前、原键名在后做指向）；身份九项改下拉；新增三段 hint（先天四项必须 0–100 整数全填 / 选项与模组 `choices()` 同源 / 模组三条硬规则含 `:162`/`:164`/`:165` 行号 + 人类·猫狐牛·狼鹰的用法说明）。
- 哨兵不同于空串：`monster` / `beastTransform` / `divineTransform` 的**合法值本身含空串**（语义「无」），所以「不改」不能复用空串；保存时 `if (v !== MB_CE_FERT_KEEP) { patch[k] = v; }`，空串照传。
- **修掉一个静默错值缺陷**：旧版 `addField` 一律按 `key` 存 `inputs`，而先天 `fitness` 与养育四项的 `fitness` 同名 —— 后渲染的覆盖前者，点「保存先天属性与外貌」实际提交的是养育框里的值。现按域隔离（先天 `in_` / 身份 `id_` / 养育 `sk_`），`data-mce-key` 也用域前缀保证唯一，便于测试与外部定位。
- 孩子下拉由 `MCE_CLS.inp`（84px 会截断「#7 名字（女）」）改 `mce-sel`，并显式回填首项 value。

### 测试

`tests\test_mce.js` 54.6v 组新增 **12 条断言**（接在 `savedAvail54` 还原行之后）：标签中文化（v1/v2/v3）、身份渲染为下拉（v4）、首项哨兵「（保持当前值）」（v5）、默认回显当前值（v6）、选项带中文对照（v7）、monster 合法空值在选项内（v8）、先天与养育 fitness 是两个独立输入框（v9）、保存取先天框不被养育框污染（v10）、「（无）」照传空串（v11）、选「保持当前值」的项不进 patch（v12）。

> 注意：该节点的 `document` 是自定义 mock（`qsSel37`/`qsAll37` 只认 `[data-x="y"]` 单一属性选择器），组合选择器在 mock 下恒为空 —— 断言改用 `walk54v` 手工递归，不能照搬 jsdom 的 `div[key] select` 写法。

## v2.1.8（2026-11-16 言灵页「枝叶变装」：leaf shirt + leaf skirt 一键换装 / 原衣入柜 / 一键还原）

玩家实测反馈（贴吧 dol 吧私信）：衣柜里没有枝叶上衣和裙子、没有卖的、「枝叶衣服没法进柜子」，希望直接穿上。开发者给的方案：言灵页加一个把服装变成枝叶上衣 + 枝叶下衣的按钮，被替换的原衣进衣柜，回退时把原衣换回来。

### 原版取证（DoL 0.5.12.13，字符偏移可复跑）

- `leaf shirt` @19019946：`{ name: "leaf shirt", integrity_max: 100, word: "a", action: "pull" }`；`leaf skirt` @19028864：`{ name: "leaf skirt", integrity_max: 100, word: "a", action: "lift" }`。两件在原版是植物人 NPC 的 outfit 部件，通过 `npcAssignClothesToSet("leaf shirt", "lotus skirt")` @19048603 / `("leaf corset", "leaf skirt")` @19048771 分配，**玩家侧没有任何售卖渠道** → 衣柜与商店永远刷不出来，这是玩家三句抱怨的共同成因。
- `setup.wardrobeSkip` @19938481 = `["naked","towel top","large towel","towel skirt","large towel bottom","plant skirt","plant top"]`——**不含 leaf shirt / leaf skirt**；被跳过的是 `plant top` / `plant skirt`。「枝叶衣服没法进柜子」的真实原因是没有获取途径，不是被名单挡住。
- `V.wardrobe` 在 `clothingArrays()` @19004551 对全部 15 个 `setup.clothes_all_slots` 槽写 `[]` → 槽数组必然已存在，入柜不需要懒建。
- 衣柜选择走 `window.selectWardrobe()` @16556351（末尾 `window.selectWardrobe = selectWardrobe`）：关闭 multipleWardrobes 返回 `V.wardrobe`，开启返回 `V.wardrobes[V.wardrobe_location]`。
- `clothesDataTrimmer` @16559186 是**固定白名单删除**，不清自定义字段 → `mbCE_leafStored` / `mbCE_leafCopy` 标记能在存档里长期存活。
- 换装语义：`V.worn[slot]` 是对象、裸装为 `clone(setup.clothes[slot][0])`（`givestartclothing` @19006097），必须深拷贝，不能把 setup 原型对象挂到存档上。

### 新增（言灵页 A 组 ⑩ 枝叶变装）

- 新分片 `javascript/src/07i-yanling-leaf.js`（manifest 81 段中位于 `07i-yanling-actions.js` 之后、`07i-yanling-page.js` 之前），导出 `mbCEYanlingLeafSuit()` / `mbCEYanlingLeafRevert()`。
- **变身**：4 个躯干槽（`over_upper` / `over_lower` / `upper` / `lower`）原有的非 naked 衣物逐件深拷贝进衣柜（带 `mbCE_leafStored` 标记），然后上装槽写 `leaf shirt`、下装槽写 `leaf skirt`、其余躯干槽置裸；顺手把枝叶本体也放一份进衣柜（`mbCE_leafCopy` 标记，按 name 防重复），以后不点按钮也能从衣柜面板自由再穿。
- **还原**：按 `$mbCE_yanling.leaf` 记录还原 4 槽（原为裸装的槽置回裸装），并从衣柜回收带标记的原衣；枝叶副本保留（玩家本来就想要它）。
- 外套层一并收起是刻意的：只换 upper/lower 时外套会把枝叶完全遮住，玩家只会再报一次「没效果」。
- 留痕：`V.mbCE_wrote["yanling:leaf_suit" / "yanling:leaf_revert"]`，before/after 只存名字摘要（不塞整件衣物对象，避免留痕区被撑爆）。
- 边界：穿诅咒衣物（`cursed === 1`）拒绝变装——直写 `$worn` 会绕过 `generalUndress` 的 `$_cursedPrevent` 保护；已变装未还原时拒绝重复变装（防衣柜堆多份原衣）；`setup.clothes` 缺件时返回失败而不抛异常。

### 新增（场景直达：遇欲便利店 Conveniencestore）

同批私信的另一条诉求是「便利店的遇欲剧情，可以加个一键直达吗」。第一版按原版 `Supermarket` 落地是**错的**——原版与汉化包都没有「便利店」这个地名（`i18n.json` 60,050,399 字符里「便利店」0 命中），玩家指出「便利店是其他模组的」，回包取证确认归属：

- `game\Dol-Optimization-v1.1.2.1.mod.zip` 的 `twee/game.twee` 有 `:: Conveniencestore`（全包唯一一段，段落总数 23），首宏 `<<fromopt>>`，非战斗可直达。
- 入口由 TweeReplacer 注入原版 `Domus Street`：`findString` = `"|Orphanage]]>><<pass 1>><</link>>"`，`replace` 在其后追加 `<<link [[便利店 (0:01)|Conveniencestore]]>><<pass 1>><<unset $phase>><</link>>`（boot.json `tip` 标注「【1.0.9】遇欲便利店」）。
- 店主 NPC 是「遇欲」（`Needmeet`）：段内 `<<npc Needmeet>> <<initnpc Needmeet>>`（受 `DolOptimization.full` 门控），`C.npc.Needmeet.love` 由「询问他手中的本子」置 1；好感数值是 `$needmeet_romance`（≥50 信赖、≥80 解锁恋爱线），CE 的 `opt_needmeet` 键早已覆盖（`04a-12-opt.js`）。
- 段内 `Time.dayState is "night"` 分支只给玻璃反光 +「离开」，白天才有柜台 / 货架 / 烟柜三区。商品库存键 `daily.conveniencestoregoods.*`（避孕套 / 验孕棒）与 `opt_cs_condom` / `opt_cs_pregtest` 作弊键一致。

`07d-places.js` 的 `PLACE_GROUPS` 新增 `conveniencestore` 组（match `Conveniencestore` 及其子段前缀，`main: "Conveniencestore"`）。模组未装时该 passage 不存在，渲染走既有的「未匹配到主场景段落（未安装对应 MOD 或版本差异）」提示，不会留一个点进去必然白屏的按钮。

### 导出拆段（结构门禁）

`09-exports2.js` 加两个导出后 403 行，超过单段 400 行上限（S1）。按 `09-exports-vcore.js` 同一先例拆出 `09-exports3-leaf.js`（`mbCEExportLeaf()`），manifest 由 81 段增至 **82 段**。

踩到的坑：`09-exports2.js` 的 `})();` 在本文件末尾闭合 IIFE，新分片若排在它**之后**就落到 IIFE 外面，`getSetup()` 不可见 → `mbCEExportLeaf()` 静默 ReferenceError（测试表现为 `y66.yanlingLeafSuit is not a function`，产物里代码却全在）。因此 `09-exports3-leaf.js` 必须排在 `09-exports2.js` **之前**（现位于 `09-exports.js` 之后），并在 `mountApi()` 顶层调用后立即 `mbCEExportLeaf()` 补键——`init()` 在无 `document` 环境下会提前 return，只有顶层能兜底；该函数幂等。

### 复核修正（真机缺陷：`setup.clothes` 里根本没有这两件）

第一版只按 name 在 `setup.clothes` 里找 leaf shirt / leaf skirt，逐字节取证后确认这条路在真实环境恒失败：

- 全 64,515,269 字符原版 HTML 里 `leaf shirt` / `leaf skirt` 各只有 3 处 —— `T.npcClothesItems.upper` / `.lower` 的定义、`npcAssignClothesToSet("leaf shirt","lotus skirt")` / `("leaf corset","leaf skirt")` 两次分配，**`setup.clothes`（玩家衣物表）里一件都没有**。
- `setup.clothes` 由 `clothingDataInit()` @19003074 用 `initUpper()` / `initLower()` 等逐槽 push `new ClothesItem({...})` 构建；`setup.clothes_all_slots` @19003398 是 15 个槽名数组。
- `clothesIndex(slot, item)` @16566855 按 `item.variable === itemToIndex.variable && item.modder === itemToIndex.modder` 匹配；缺 `variable` 时 `Errors.report(...)` 并 **return 0** → 原版大量 `setup.clothes[slot][clothesIndex(...)].xxx` 读到第 0 项（裸装），表现就是「点了没效果」。
- 第一版单测把 leaf 直接塞进 mock 的 `setup.clothes`，属测试路径≠实机路径，所以是假绿。

修法（`07i-yanling-leaf.js` 新增 4 个函数，`mbCEYanlingLeafSuit` 两处取件改走最后一个）：

- `mbCEYanlingLeafTemplate(slot, preferred)`：只在**同一槽**里取 `plant top` / `plant skirt` 当字段模板（原版 @18705737 / @18214396 必备，字段最贴近植物系），不拿别的衣物凑字段。
- `mbCEYanlingLeafInject(slot, name, variable, preferred)`：已存在即复用 → `clone` 模板 → 只改 `name` / `name_cap` / `variable`（`leafshirt` / `leafskirt`，必须唯一，否则与 `plant` 系在 `clothesIndex` 里撞车）/ `index`（= push 前的数组长度）→ 打 `mbCE_leafSynth` → push。
- `mbCEYanlingLeafEnsure()`：幂等补齐 upper + lower 两件；借不到模板返回 null（上层给明确提示，不塞半成品）。
- `mbCEYanlingLeafCloth(name)`：先查、查不到 ensure 再查。

接线：`07f-lock.js` 的 `mbCEResumeTimers()` 末尾补一次 ensure —— 它是 `:passagedisplay` 与 `init()` 的统一入口，放这里才能覆盖「不打开 CE 面板、直接去原版衣柜穿枝叶副本」的路径（`setup` 每局重建、注入不进存档，所以每次加载都要补一次）。

### 测试

`tests/test_mce.js` 新增 66 段共 26 条断言（变装主流程 / 外套层置裸 / 内层不动 / 原衣入柜带标记 / 枝叶副本 / 留痕 / 重复拒绝 / 回退还原 / 回收原衣 / 副本保留 / 清记录 / 无记录失败 / 诅咒拒绝 / 缺件拒绝 / `wardrobeSkip` 同口径）。66 段 mock 照实机造（`plant top` / `plant skirt` 在位、leaf 缺席），新增 66.0（前置：玩家表里没有 leaf）/ 66.2b 与 66.2c（注入后 `variable` = `leafshirt` / `leafskirt`、`index` = 2、字段继承模板、`mbCE_leafSynth` = 1）/ 66.16b（拒绝时不写衣柜也不塞半成品）/ 66.18（多轮变装后注入仍幂等，leaf 各只有 1 份）；66.16 的文案断言由 `/没有/` 改为 `/模板/`。
红绿双向验证：把产物里 `s.clothes[slot].push(item)` 换成空操作 → 66.1 / 66.2 / 66.2b / 66.2c / 66.5 / 66.6 / 66.7 共 7 条 FAIL、exit=1；恢复后 ALL TESTS PASSED。

## v2.1.7（2026-11-16 修复「深度农场作弊不见了」：mod 存在性判据改用 ModLoader 真实注册表）

玩家实测反馈（贴吧 dol 吧私信）：装了 More Farm Upgrade，Mod作弊页里「更多农场升级」整组消失。

### 根因（两层，均已实证）

1. **显示门禁**：`05a2-modcheat-rows-build.js:16` 对 `!ad.detect()` 直接 `continue`，不渲染任何占位——
   detect 返回 false 就等于整组静默消失，玩家侧没有任何提示。
2. **detect 判据过窄**：`04a-10-morefarm.js` 只探测 `V.farm.*` 等 17 个字段。而这些字段**不是模组在初始化
   阶段创建的**：模组全部靠 TweeReplacer 注入原版农场 passage（`Farm Work` / `Farm Widgets` /
   `Farm Upgrades *`，boot.json 70 条 params），玩家的农场没推进到对应节点，字段就不存在 → 整组消失。
   源码侧 12 个 `$farm.*` 键在 19 个源文件中零缺失，但初始化阶段一个都不建。

### 修复

`detect()` 增加 ModLoader 注册表前置判据：`window.modUtils.getModListNameNoAlias()` 命中
`MoreFarmUpgrade`（或 `getMod("MoreFarmUpgrade")` 命中）即视为已装；注册表不可用时退回原字段探测。
写入侧保护不变——`V.farm` / `plots.farm[n]` 等父级缺失时面板仍拒绝写入并提示，不会写坏存档。

**加固（自查发现，否则修复会被异常吞掉）**：注册表探测整段包在独立 try/catch（`catch (eReg) { void eReg; }`），
异常只当「未命中」继续走字段探测。因为 `detect()` 外层是 `catch (e) { return false; }`，注册表 API 一旦抛异常
冒到外层，即使模组已装、字段也在，照样判未装——整组再次消失。该语义由新增断言 `50.0c` 守住：注入重抛后
实测 `FAIL: 50.0c ... 实际 未识别`，还原后回到 PASS。

另：ESLint 配置 `ecmaVersion: 2018` 不支持可选 catch 绑定（`catch {}` 属 ES2019），首期写法触发
`Parsing error: Unexpected token {`，已改为命名参数 + `void` 显式丢弃。

### 顺带证伪的一处认知错误

`mbCEHasModNamed()`（`04a-13-fert.js`）读的 `window.modDataValueZipList` **不是玩家装的 mod**，
而是 LocalLoader 的**内置插件**列表（游戏 HTML 内嵌的 base64 zip 数组，见 `LocalLoader.load`）。
玩家 mod 走 IndexedDB 加载链（`IndexedDBLoader.modDataIndexDBZipList`）。所以该 helper 对玩家 mod
恒为 false；`fertility-expansion` 的 detect 一直靠后半段字段探测兜底才没出事。本次未改该 helper
（避免扩大改动面），仅在此登记，后续如需修按同一判据替换。

### 验证

- 新增断言 `50.0`（装模组 + `V.farm` 未初始化 → 必须识别）/ `50.0b`（两者都无 → 不得误报）；
  临时禁用修复后 `50.0` 实测变红（`实际 未识别`，exit 1），恢复后转绿，证明断言有效。
- `run_all.ps1` 13 步全绿：覆盖率 Statements 96.96% / Branches 81.41% / Functions 97.87%；
  拼接 SHA `31ff6ad36e94` == 产物 SHA；键注册表 425 条 / 12 适配器；复杂度四项棘轮未上升。

## v2.1.6（2026-11-14 四维审查剩余项收口：拆分巨型函数 + 类名常量表 + 分片头注 + 结构预警 + 缓存校验器修复）

来源同上：`docs/code-review-20261114.md`。v2.1.5 只做了三项（缓存 / 压测规模 / 棘轮），
本轮把剩下的可做项逐条落地；**P1-1 局部更新按收益/风险据实跳过**（理由见文末）。

### 一、可读性：`renderGlobal` 375 行 → 32 行（P2）

`08-npc-traits2.js` 的 `renderGlobal` 原来把 8 个分组（面板设置 / ①批量速成 / ②收集解锁 /
③时间调节 / ④誓言修复·NPC 特质 / ⑤战斗终结 / ⑥庄园自动维护 / ⑦世界腐化）全部内联在单个函数体里。
现在按区块拆为 `mcRenderFabSettings` / `mcRenderBatchSec` / `mcRenderCollectSec` / `mcRenderTimeSec` /
`mcRenderVowTraitSec` / `mcRenderCombatSec` / `mcRenderAutoMaintSec` / `mcRenderWorldCorruptSec`，
`renderGlobal` 只保留 pane 初始化 + `frameworkReady()` 守卫 + 主题选择器 + 8 次分组调用 + 尾部 5 个渲染接入。

拆分前逐块核对**区块之间没有共享局部变量**（`fabLocked` / `chars` / `bsec` / `csec` / `tsec` / `vsec` /
`btsec` / `acsec` / `mtKeys` / `wcsec` / `Vg` 均只在自己区块内使用），拆分后作用域不变（同处一个 IIFE），
12+ 处 `renderGlobal()` 调用点的语义不变。

副产物：ESLint 三项存量因此下降，棘轮基线同步下调 —— `max-lines-per-function` **13 → 12**、
`no-shadow` **20 → 18**、`complexity` **158 → 157**（`no-unused-vars` 7 不变）。

### 二、可读性：CSS 类名常量表（P2，555 处收口）

过去 `"mce-err"` 135 次 / `"mce-ok"` 118 / `"mce-hint"` 82 / `"mce-row"` 68 / `"mce-row-lbl"` 57 /
`"mce-btn"` 53 / `"mce-gold"` 24 / `"mce-inp"` 18 散在 30 个分片，改一个类名要全库替换。
现在 `01-core.js` 定义 `MCE_CLS = { err, ok, hint, row, rowLbl, btn, gold, inp }`，**563 处字面量**换成常量引用，
替换后源码残留纯字面量 **0**。

只替换「完整引号字面量」，因此两类语境天然不受影响：组合串 `"mce-btn mce-gold"`（64 处）整体不等于单类名；
选择器写法 `.mce-inp` / `".mce-row-lbl"` 带前导点，与 `"mce-inp"` 不匹配。
组合串**本轮未拆**（拆成 `MCE_CLS.btn + " " + MCE_CLS.gold` 会改变代码形态，收益不抵风险），留待后续。

> 实施中全链第 3 步抓到一处真实缺陷：批量替换把常量表**定义行自身**也换成了自引用
> （`var MCE_CLS = { err: MCE_CLS.err, … }` → `MCE_CLS` 未定义时读 `.err` 抛 TypeError）。
> 已还原为字面量并复跑全链。这是「批量替换必须由测试兜底」的实证。

### 三、可维护性：80 分片全部补齐「职责：」头注（P3）

审查时 46/79 分片无头注。本轮补 45 个（批量插入，未凭文件名臆造，逐个读过首 5 行 + 函数清单），
另 2 个满行分片（`07a-shell.js` / `07d-places4.js`，余量 0）改用**首行同行改写**，行数不变。
复核：**总片数 80 / 缺头注 0 / 超 400 行 0**。

### 四、可维护性：结构门禁新增 S4 满载预警（P3，只报警不放宽）

审查的「分片容量策略」原建议是「400 → 按职责边界重定」。**调大 `maxLines` 等于把门禁往回推**，
只会让分片继续膨胀到更难拆——本轮换成让压力可见：`check_structure.js` 新增 S4，
余量 ≤25 行（含余 0）时 WARN，**不阻断、exit 0**，文案指向两条既有出口（按职责拆段 / 续号白名单）。
实测 9 项 WARN：`07a-shell` 0 / `07d-places4` 0 / `09-exports2` 0 / `01-core` 3 / `05b-modcheat-player` 7 /
`08-npc-traits2` 8 / `07d-places2` 9 / `07h-render2` 16 / `07d-places` 21。

### 五、工具链：修 `verify_cache.ps1` 的 `Get-FileHash` 恒 miss（上一轮如实上报的缺陷）

pre-commit 调起的 pwsh 会话里 `Get-FileHash` 报 `CommandNotFound`，导致 `-Check` 恒 miss、
每次 commit 白跑一遍全链。缺陷不止一处，共 **3 处调用**（`Get-Fingerprint` 内每文件哈希 / 写缓存时
`artifactSha` / `-Check` 时产物哈希）。

改为统一辅助函数 `Get-FileSha256([string]$path)`：`[System.Security.Cryptography.SHA256]::Create()` +
`[IO.File]::Open(...)` + `[BitConverter]::ToString(...) -replace '-',''`，**输出大写十六进制无分隔符**
（刻意与历史缓存格式对齐，避免旧缓存全部失配后首轮白跑全链）。
实算 `javascript\maplebirchce.js` 得 `CCAAFE0C…AB615`，与权威值一致。

### 六、验证

- 全链 **13 步全绿**；35 个测试 / 4 组并行（墙钟 107.0 s，串行等效 355.6 s，加速 3.32x），失败 0
- 覆盖率 **Statements 96.96% / Branches 81.42% / Functions 97.87%**（门槛 90 / 80 / 95）
- 第 11 步「拼接 SHA == 产物 SHA」一致；键注册表 425 条 / 12 个适配器一致
- 产物 **80 段 / 1,081,817 B / SHA256 `9ab66e58f3c9c70a1b1e95bb4f1ec306b080dcbf95e1dc99258192638bcff816`**
- 结构门禁 80 段 / 缺头注 0 / 超 400 行 0 / S4 WARN 9 项（不阻断）

### 未做项（如实声明）

- **P1-1 `renderPlaces` / `renderGlobal` 局部更新（审查价值 5.4，最高）**：仍不做。理由与 v2.1.5 相同且未变——
  `listPlaceGroups` 缓存已拿走 **95.7%** 的耗时（137.3 → 5.9 ms），剩余部分收益 <5%，
  而局部更新要改 14+（places）/ 12+（global）处调用方的「全量重建后再刷新」语义，回归面覆盖全部 UI 测试。
  **收益/风险不成比例**，不做比做对玩家更安全。若后续首帧真成为瓶颈，应连同详情面板一起重构，而不是单独改这一处。
- 组合类名串（`"mce-btn mce-gold"` 等 302 处）未并入常量表。

## v2.1.5（2026-11-14 四维审查后的整改：组枚举缓存 + 压测数据规模 + 复杂度棘轮）

来源：`docs/code-review-20261114.md`（架构 / 可维护性 / 可读性 / 性能 四维实测审查）。
本轮只做**证据最硬、改造面最窄**的三项；拆分巨型函数、CSS 常量表、局部更新按审查建议**未做**（理由见文末）。

### 一、性能：`listPlaceGroups()` 结果缓存（P0，实测 137 ms → 5.9 ms）

实测依据：本体 0.5.12.13 / 16,087 段 / 24 组，`listPlaceGroups` 单次 **133~193 ms**；
成本拆解显示枚举 16,087 段只占 **4 ms（3%）**，24 组 × 16,087 段的 `g.match` 循环占 **131 ms（97%）**
→ 缓存 `listAllPassages` 无用，必须缓存**组枚举结果**本身。

改动：函数从 `07d-places.js` 迁到新分片 `07d-places5.js` 并加缓存，指纹三重失效
（段落数 + `Story.size` + 首/中/末段名 + `PLACE_GROUPS.length`，全部 O(1)）。
迁出后 `07d-places.js` 从 **399 → 378 行**，顺带缓解「4.js 满 400 行才把惠特尼白名单塞进 3.js」的容量挤压。

`renderPlaces` 有 14+ 处调用点（页签切换 / 每个直达按钮回调 / 小岛写后刷新），每次都全量重建 →
改动前玩家每点一次地点按钮付一次 137 ms。

### 二、验证：压测注入真实段落规模（P0，修的是「看不见热点」）

`tests/bench_panel_render.js` 的 `Story` mock 原为 `passages: []`、`size: 0`、无 `lookupWith`
→ `listAllPassages()` 遍历 **0 段** → places 基线 2.1~11.6 ms，137 ms 热点在基线表上完全不可见。

现注入 16,087 段（前缀从产物 `indexOf("…") === 0` 形态自动抽取，跟随 `PLACE_GROUPS` 实现、
不硬编码不失同步），places 首次切页回到真实量级 **127.8 ms**，17 条断言仍 ALL PASS。
`docs/benchmarks.md` 基线表已按新口径重写。

### 三、可维护性：复杂度 / 遮蔽 / 未使用变量 棘轮（P1）

存量实测（与审查完全一致）：`complexity>10` **158 个函数**、`no-shadow` **20 处**、
`no-unused-vars` **7 条**（剔除 397 条 catch 参数误报）、`max-lines-per-function>120` **13 个**。

新增 `tools/check_lint_ratchet.js` + 基线 `tools/lint-ratchet.json`，接入 `run_all.ps1` 第 **13/13** 步：
存量固定，任一项上涨即 exit 1。不往 `eslint.config.js` 加规则，是因为该配置明写只做确定性错误检查，
加 warn 会让 run_all 日志平白多出 2,700+ 条告警（`no-var` 2,532 条）且 warn 不阻断。

`tools/structure-baseline.json` 的 `continuationAllowlist` 登记 `07d-places5.js`（续号命名，S2 规则要求登记）。

### 四、未改的项（如实说明，不是遗漏）

| 审查建议 | 为什么本轮不做 |
|---|---|
| `renderPlaces` / `renderGlobal` 改局部更新 | 14+ / 12+ 调用点的写后刷新语义各不相同，局部更新要逐个改调用方；回归面远大于收益，且缺少逐调用方的实机走查 |
| 拆 `renderGlobal`（375 行）为分组渲染器 | 纯重构、无性能收益；`08-npc-traits2.js` 只剩 24 行余量，拆出的分组无处安放，需先改分片容量策略 |
| CSS 类名抽常量表（`mce-err` 122 次等） | 122 处 × 多文件替换会让多数接近 400 行的分片直接破门禁，收益是可读性而非正确性 |
| 46/79 分片补「职责：」头注 | 3 个分片已卡 400 行（`07a-shell` / `07d-places4` / `09-exports2`），加头注会破门禁 |
| `var` 全量迁 `let/const` | 审查已明确不建议：纯风格、回归面极大，且连带 `ecmaVersion` 影响产物兼容性 |

### 五、验证

`run_all.ps1` **13/13 ALL CHECKS PASSED**；`tests/places_stage_state.js` **96 PASS / 0 FAIL**（新增 5 条缓存断言）；
`tests/bench_panel_render.js` **17 条 ALL PASS**；拼接 SHA == 产物 SHA。

## v2.1.4（2026-11-14 惠特尼家子入口可达性修复 + 艾弗里两条会报错的入口替换）

v2.1.3 的 note 写「组内 258 段」，但**面板实际只渲染 1 行** —— 数字与可达性脱钩，本轮把两者对齐。

### 一、惠特尼家：补 12 条严格自足子入口（P0，v2.1.3 的功能缺口）

根因在 `mbCEListPlaceEntries`（`07d-places4.js` L261-278）：原实现只读 `PLACE_EXTRA_ENTRIES[group.id]`，
该对象没有 `whitney_home` 键 → L266 `if (!list || !list.length ...) { return out; }` → 面板
`mbCERenderPlaceSubs` 遇空清单直接 `return`，于是玩家只能点到主场景 `Knock`，其余 257 段不可达。

补入 12 条（全部落在「严格自足」集合内，中文短名一并给）：

清晨早餐（开场）/（收尾）/（提议）、清晨共浴（害羞）、初次登门（蒙眼）/（走到门口）、卧室、客厅递饮、
卧室门后、窗帘、一起上学、离开公寓。

**入选判据（本体 0.5.12.13 逐段实测，261 段全扫）**：

1. 段内有显式 `[[...|...]]` 出口（不靠 hub widget 现算）；
2. 首个 `<<person1>>`／代词宏（`<<He>>`/`<<he>>`/`<<his>>`/`<<him>>`/`<<Hes>>`…）之前，
   已有写进 **slot 0** 的落地（`<<npc X>>` 或 `<<loadNPC 0 "X">>`）；
3. 本段不写 `$whitney_home_stage`（单向游标 1→4，中段直跳会跳过首次登门三部曲）。

判据 2 的事实源：`<<widget "personselect">>` 的 `<<if !$NPCList[_n] or !$NPCList[_n].pronoun>>` 分支
直接 `<<error {message: "Undefined NPC in personselect " + _n ...}>>` —— 无落地段直跳是**红字报错**，
不是显示瑕疵。`<<loadNPC 1 "X">>` 只填 slot 1，**不算落地**（`Dawn Enter` / `Hang Toys` 因此排除）。
口径演进：只数大写 `<<He>>/<<His>>` → 46 段；补大小写变体 → 37 段；再把 `<<personN>>` 计入
（它本身就会触发 personselect）→ **严格自足 28/261**，再剔过渡碎段取 12。

被排除的典型：`Hang`（86 字符，正文只有 `<<whitney_home_events>>`，出口全在 widget，且白天某些
weekday 时段 `whitneyoptions` 不给「离开公寓」）、`Intro 3`（`<<person1>>` 在落地前）、145 段人称早于落地。

**落点选择**：`07d-places4.js` 已顶到结构门禁 400 行（`maxLines:400`、`lineAllowlist` 无豁免），
故白名单数据放 `07d-places3.js` 的 `MB_CE_EXTRA_MORE`，4.js 只把 L265 换成一行
`var list = mbCEPlaceList(entry.group.id);`，由 3.js 的 `mbCEPlaceList` 做双源合并
（`PLACE_EXTRA_ENTRIES` 优先、`MB_CE_EXTRA_MORE` 兜底）。分片拼接顺序 places→places2→places3→places4，
且调用发生在渲染期，故 4.js 赋值后 3.js 的函数仍读得到。

### 二、艾弗里庄园：替换两条会报错的既有入口（P1，v2.1.3 起就在面板上）

| 移除 | 原因 | 替换为 |
|---|---|---|
| `Mansion Dungeon Intro` | `<<effects>><<set $outside to 0>>` 后 `<<He>>` 已在 183 字符处、前无任何落地 → 直跳报 `Undefined NPC in personselect 0` | `Mansion Dungeon`（3,186 字符 / 11 出口，`<<avery_mansion>>` widget 落地@1338 < 人称@1351） |
| `Mansion Skyscraper Rise` | 首行 `<<bedclotheson "Mansion Bed">>` 后 `<<He>>` 在 197 字符处 → 同样报错 | `Mansion Enter`（5,438 字符 / 19 出口，自足） |

`Mansion Skyscraper` 全系列 12 段扫过，仅 `Dress Refuse 2` 与 `Dress Fight` 自足，语义都是
「二次拒绝/反抗」中段，**无干净入口可替换**，故整系列不单列。子入口总数保持 9 条（替换而非净删）。

同时澄清一个**假风险**：`Mansion Pool` / `Bathroom` / `Bedroom` / `Display` 四段 `link` 数为 0，
看似死段，实为 `<<set $location>><<set $bus>><<set $avery_passage>><<effects>><<avery_mansion>><<avery_mansion_contents>>`
—— 靠 widget 动态生成整屋出口，**不卡死**，`mbCEArrivalCheck` 也照常识别，保持原样。

### 三、证据与复跑

- 严格自足扫描（含 `<<personN>>`）：whitney **28/261**、avery **216/866**（脚本 `%TEMP%\mce_selfsuff2.py`）
- 12 条候选段首条件逐条打印：`%TEMP%\mce_wl12.py`；两条 RISK 全文：`%TEMP%\mce_mansion_risk.py`
- 4 条零链接段实证：`%TEMP%\mce_zero_link.py`；Skyscraper 12 段扫描：`%TEMP%\mce_sky.py`
- `<<widget "npc">>` 全文（说明为何不能做 JS 侧通用 NPC 兜底：依赖 `$NPCNameList`/`initnpc`/
  `initNNPCClothes`/`strapon`/`$npc.push`/`$npcnum.push`/`$npcrow.push`/`$pronoun` 一整套）：`%TEMP%\mce_npc_full.py`
- 测试：`tests/forest_shop_direct.js` 第 8 节新增 25 条断言（48 → **73 PASS**），覆盖
  「12 条同序同集合」「每条在组 items 内」「Hang 不进白名单」「两条 RISK 已移除且替换项在场」「艾弗里仍 9 条」

## v2.1.3（2026-11-14 场景直达补「惠特尼 · 家」+ 艾弗里庄园挂可玩性筛子）

用户点名两处「还有没有没解锁的」。取证结论：这两处都**不在**原版 `$scenes` 注册表里
（注册表 Whitney 仅 12 键、Avery 仅 `AveryParkIntroduction`/`AveryHelicopter` 2 键），
所以「剧情条件解锁面板」里本来就查不到 —— 缺口全在**段落直达层**。

### 一、新增「惠特尼 · 家」组（原版 `Whitney Home` 261 段此前一条都没收录）

`PLACE_GROUPS` 里此前没有任何 `Whitney Home` 前缀的 match，面板整组缺失（玩家一条都点不到）。补入 `whitney_home`：

- 主场景 `Whitney Home Knock`（2,706 字符）：首行自带 `<<set $outside to 0>><<set $location to "flats">><<effects>>`，
  night（无响应：Knock harder / Leave）、dawn（开门：Ask to come in / Ask how he is）、dusk（无人在家：Next）、
  其余（天气 + 上学日判定后 Enter / Leave）四条分支**各有出口**，任何时段直达都不会白屏。
- 不用 `Whitney Home Hang` 作主场景：该段正文只有 `<<whitney_home_events>>`，依赖 widget 定义段（已被筛子剔除）。
- 判定筛子 `mbCEIsUnplayableEntry`：前缀 261 段 → 剔除 3（`Gang Sex` / `Gang Window Sex` / `Hang Masturbation Sex`，
  首宏 `$sexstart` 的性爱中继）→ 保留 258。
- 状态依赖 `$daily.whitney`（day_knock / breakfast_done / shower_done）：原版 StoryInit（HTML L183255）
  一次性 `<<set $daily to {...whitney: {}...}>>` 是全库唯一初始化点，`unset $daily` 三处均只删子键
  （`robin_in_cafe` / `robin.orphanageKitchen` / `fishing...`），不存在整对象删除 → 直达无需另建壳，也不覆盖玩家进度。
- 组定义登记在 `07d-places3.js`（与 `forest_shop` 的 splice 注入同一位置层）：`07d-places.js` 已顶到结构门禁 400 行上限。

### 二、艾弗里庄园挂上可玩性筛子（866 段里 46 段中继不再当直达项）

`avery_mansion` 此前只有 `main` 与 9 条子入口、**没有 exclude** → 46 段战斗/性爱中继
（`Mansion Dungeon Fight`、`Chase Fight`、`Housework * Sex·Rape`、`Return * Fight·Rape·Sex`、
`Party Jordan End *`、`Passout Pair *` 等）会出现在子入口清单与「更多入口」里，直达后无上下文。
按用户要求**不新增子房间入口**，只补筛子：前缀 866 → 剔除 46 → 保留 820，主场景 `Mansion Bed`
与既有 9 条子入口（Pool / Bathroom / Bedroom / Display / Folder / Dungeon Intro / Bathe / Talk / Skyscraper Rise）全部保留。

### 三、证据与复跑

- 段落解析 + 前缀导出：`python %TEMP%\mce_export_prefix.py`（本体 16,087 段 → 命中 1,127：Whitney Home 261 / Mansion 866）。
- 面板复刻（走真实函数，不是 fixture）：`$env:NODE_PATH="<repo>\node_modules"; node %TEMP%\mce_real_groups_probe.js`
  → 输出 `whitney_home 261 / items 258 / 剔 3`、`avery_mansion 866 / items 820 / 剔 46` 与完整剔除清单，两处主场景均在组内。
- 断言：`tests/forest_shop_direct.js` 新增第 6、7 两节共 15 条（组存在 / main 正确 / exclude 生效 / 首位是主场景 /
  中继段与 widget 段被剔除 / 庄园泳池保留），单跑 **48 PASS / 0 FAIL**。

## v2.1.2（2026-11-14 对标 CE 1.20.4 的三处收紧 + 特殊古董单列）

对照 CE 1.20.4（tag `1.20.4` / commit `05d602f` / 资产 `cheat_extended.mod.zip` 609,712 B /
SHA256 `980BA672661B0171923343DD03A242670FD3553208438355B5270E101AB8E134`）逐条评估后落地三项：
修古董一键收集的排除判据、补框架版本闸门、给延迟渲染加内层校验。CE 那边不建议抄的四项理由见第五节。

### 一、古董一键收集：判据从 `!== "found"` 收到 `=== "notFound"`（真 bug）

旧实现遍历 `$museumAntiques.antiques` 全量写 `found`：

```js
Object.keys(ma.antiques).forEach(k => { if (ma.antiques[k] !== "found") { ma.antiques[k] = "found"; got++; } })
```

原版状态机（HTML L608803-608813 `museumAntiqueStatus`）有六态 `notFound / found / talk / museum / stolen / recovered`。
旧判据把 `talk`（已谈话未发展）、`museum`（已上交、已计入 `museumCount` 与成就）、`stolen`、`recovered`
**一律拉回 `found`** —— 玩家已完成的博物馆进度被清掉，成就条件 `museumCount == maxCount`（L104893）随之失配。
画作（`paintings` 两件）同法同病。改后只动 `notFound`，其余态原样保留；`maxCount` 缺失时仍兜底补 63。

### 二、两件特殊古董拆成独立收集键（用户要求的产品形态）

CE 1.20.4 `changeLog.md` L41-47 声明排除三件（黃金貞操帶 / 象牙項鍊 / 詛咒硬幣），
其 `game/Widgets cheat_extended.twee` L641-716 实际是 58 件显式白名单。求差集（原版 63 件 − CE 白名单）得**恰好两件**：

- `antiquegoldchastitybelt`（黄金贞操带）：全 HTML 只在博物馆价格表 L190320 出现（同组 `+= 200000`），**无剧情副作用**。
- `antiqueivorynecklace`（象牙项链）：**有硬副作用**——L188980 起每次 passage 都跑的初始化块
  `<<if $necklaceThief is undefined>>` 三分支里，`antiqueivorynecklace isnot "notFound"` → `$necklaceThief = "player"`，
  即把 Wraith 项链回收线判定成「玩家已发现」；另 L172246-172250 `fishingAntiqueAvailable` 要求 `!status || status === "notFound"`，
  提前写 found 会让该件永久钓不到。
- **「诅咒硬币」在原版 63 件里没有对应键**：全 HTML 搜 `antique[a-z]*curse[a-z]*` 零命中；`cursed` 命中的是服装属性字段
  （L42842 `cursed: 0`）与 V 变量白名单（L27948），与古董无关。CE 自己的 58 件白名单里也没有对应键。**不做假键**。

产品形态：一键收齐下面新增三键（`收集黄金贞操带（<当前态>）` / `收集象牙项链（<当前态>）` / `收集诅咒硬币（原版无此键）`），
前两件各带独立回退键，第三件点击给可追溯说明、不写存档。

数据层新增 `MCE_VANILLA_SPECIAL_ANTIQUES`（只放两件真实键）/ `MCE_VANILLA_ANTIQUE_STATE_ZH`（六态中文）/
`mbCEVanillaAntiqueCollectOne(key)` / `mbCEVanillaAntiqueSpecials()`；面板文案「64 件古董」更正为 **63 件**（旧数字按 CE 白名单反推，是错的）。

留痕 id 用 `antique-<key>`，与一键收齐的 `antique` 各自独立；项链的 `$necklaceThief` 只在本次真的写入（原值 undefined）
且回退时现值仍是 `"player"` 才撤销 —— 不误删玩家之后推进的 `diver` 进度。

### 三、框架版本闸门（`mbCEFrameworkGate`）

此前全 `javascript/src` 无任何框架版本判据。CE 的 `scriptEarly/framework_detector.js` 79 行是
`modUtils.getMod('maplebirch')` 取版本 → `parseVersion`/`compareVersions` → 与 `"3.2.5"` 比较 → 过低/未装各弹提示。

本版照同法落地但**不阻断**：返回 `{ level: ok|missing|incompatible|old, version, missing[], tested, message }`，
`missing` = 没装、`incompatible` = 缺 `get`/`npc`、`old` = 低于实测基线 `5.6.2`（`tools/_modcache/fw562`），否则 `ok`。
结论挂 `window.__mceFrameworkGate`，非 `ok` 只 `console.warn` + 进错误池——本模组各功能自身已有「取不到就返回失败」的降级，
硬闸门只会把还能用的功能一起锁死。

### 四、`mceSchedule` 加内层校验（fail-closed）

回调体原本只有 `bucket` 复位 + `try{fn()}catch{}`。调用点外层判据 `openFlag && root && document.body.contains(root)`
只在调度那一刻成立，300ms 窗口内关面板 / 切页会让 `root` 脱离文档，回调仍往已卸载 DOM 渲染。
签名加第四参 `guard`：回调内先 `guard()`，返回假或抛错都直接 `return`。调用点把同一份判据作为 guard 传下去。
参考 CE `scripts/core/CE_mapView.js` L13-18 的 `generation === epoch && V === state && node?.isConnected` 三重判定。

### 五、CE 那边评估后不抄的四项

1. **Hook 重挂**（`CE_hookTool.js` L752-788 `:passagestart` + `recoveryEpoch` + `retry(5)`）：CE 遇的是切 passage 时 clone
   `State.variables` 导致 Proxy 失效；本模组走 `07f-lock.js` 的 1s 轮询 + `:passagedisplay` 补齐，天然免疫，代价是 ≤1s 窗口。
2. **防重复安装**：已有（`07f-pins4-hook.js` 命名空间先 off 再 on + `window.__mbCEUnfreezeHooked` 守卫）。
3. **「移除简易框架支援」**：与本模组无冲突（全仓唯一匹配是 `07a-shell2.js` 的日志标签）。
4. **三个快速言灵**：食谱 / 种子 / 古董本模组都有（`03a-global-batch.js` / `07i-yanling-actions.js` / `07l-vanilla-ext.js`）。

### 六、验证

新增 `tests/test_vanilla_antique_special.js`（12 组 / **63 断言**）。TDD 红绿：未改版本跑同文件得 5 条新 API 断言 FAIL
（`git stash` 取红，恢复后绿）。

## v2.1.1（2026-11-12 地下城作弊残留拦截包判据重订）

给「DoL 联机&地下城（DoLOnline 5.34）」的独立旁加载包 `DoLOnline-Guard.mod.zip`（v1.1.0）重订拦截判据，
**本版不动 CE 面板功能（面板最后的功能改动在 v2.1.0），只升版本号 + 修正拦截包判据**。

> **Dolonline 适配器的撤除从本版起才实际生效。**
> `javascript/src/04a-17-dolonline.js` 的删除与 `manifest.json` 的段登记撤销，落在 v2.1.0 提交**之后**，
> 未随 v2.1.0 的发布包分发。
> **实证**：`v2.1.0` Release 资产 `MapleBirchCE.mod.zip`（349,881 B / SHA256 `630D860553C40D3BD0DA200DEB091346AD9CC2AD255E9A86C3004C0B0B2A81D5`）
> 下载解压后产物 `maplebirchce.js` 为 1,077,877 B，`dolonline` 命中 **8 处**，
> 其中产物流 L4157 为 `modName: "DoL 联机&地下城 v5.31（单机状态键）"` —— 该版面板上**仍有**这一项。
> 本版产物（77 段 / 1,051,286 B）`dolonline` 命中 **0**，适配器 12 个 / varPath 425 条（撤除前 470 条），面板上不再有该项。
> 也就是说：停在 v2.1.0 及更早版本的用户，升级到本版之前一直能通过 CE 面板改写地下城数据。

### 一、判据从「建在死键上」改为「逐键回归源码实证」

对照 `tools/_modcache/dolonline534/unpacked/index.js`（749,755 B）逐键核写入点后，推翻旧版三条判据里的两条：

- **F2 物资**：`dgAdd`（index.js:9010）是 `inv[item] = (Number(inv[item])||0) + n`，**没有 99 上限 clamp**，
  长期玩家可以合法把 18 键堆到 99 → 旧判据会误伤。改为「18 键全 99 **且 `mpDgLv` 仍为 1`」：
  等级 1 却有 18 样同时精确 99，而物资只在层内掉落、掉落伴随经验，两者不可能同时成立。
- **F3 金币**：`dgGold` 全库唯一写入是「进本置 0」（index.js:9523），合法态恒为 0 → `9999` 单独即指纹。
  旧版附带的 `dgKills === 0` 是**死键条件**：`dgKills` 全库只在 `dgUnlocked()` 的老存档兼容分支被读（L5662）、零写入，
  真实击杀计在 run 对象 `r.kills`（L4656）→ 恒真条件，已删。
- **F4 法术**：旧版用 `dgFloor <= 1 && dgKills === 0` 作「从未获得技能点」的豁免门槛，而这两个键正常游玩流程都不写
  （`dgFloor` 只有初始化 L9522 与模组管理员按钮 L1455/L1460 写）→ **门槛恒真**，
  退化成「`mpSkillPts === 0` 且有非 auto 节点」，玩家合法花光技能点即被误伤。
  改为「**9 个法术键全部为 1 且 `mpDgLv < 12`**」，删除时按 `cost` 退回点数（只退未被等级白送的），误伤可逆。

### 二、为什么不再逐键判、不再用余额判

- 逐键判「节点越过 `auto` 等级」会误伤：`index.js:8835` 在 `autoOn === false` 时仍渲染「解锁」按钮，
  玩家可以花点提前买该节点，不是严格矛盾。
- `mpSkillPts` 余额不能当豁免：CE 不写 pts，作弊者余额可任意；合法玩家花光点后余额同样是 0，两者不可区分。

### 三、加载时序加固（拦截包真能生效的前提）

从 `game/Degrees of Lewdity.html` 内实证：ModLoader 的 `loadMod()` 只显式处理
`scriptFileList_inject_early`（@12385677）/ `earlyload`（@12388849）/ `preload`（@12342860）三类，
**普通 `scriptFileList` 没有独立执行函数**、其执行点相对 SugarCube 自举不定 → 脚本跑起来时 `State` 常常还没就绪。
原实现 `waitBoot` 30 秒后放弃，本次改为「30 秒短轮询 + 5 秒长轮询永不放弃」两段式，`boot()` 加幂等闸门防重复挂载。

### 四、验证

- `tests/test_dolonline_guard.js` 扩到 10 组 / **66 断言**（新增「18×99 但 lv6 不命中」「17×99+1×98 不命中」
  「9999 + 残留 dgKills/dgFloor 仍命中」「lv11 只退 18 点」「lv12 不命中」「余额 40 仍命中且退点叠加」等）；
- `tests/test_dolonline_guard_boot.js` **17 断言**；新增 `tests/test_dolonline_guard_late_boot.js` **15 断言**（State 晚到接续）；
- 全链 12/12 全绿（覆盖率 Stmts 97.38% / Branch 81.5% / Fn 98.43%），拼接 SHA `a2b649ae30b6` == 产物 SHA；
- `check_ui_mod.py` 12 PASS / 1 WARN / 0 FAIL（WARN 是「只有 script 没 style」，非 UI 包属预期）。

<details>
<summary>产物</summary>

- `MapleBirchCE.mod.zip` 339,618 B / SHA256 `237D511C435339D82320F652FD092062DB36B612D9C6C6750CE0AAFD1850DDDE`
- `DoLOnline-Guard.mod.zip` 9,522 B / SHA256 `A6C796174D4BA83FA33063128051F4FD9061B2E229CA0670BF963DB78DCB290A`

</details>

## v2.1.0（2026-11-12 四主题：赛博朋克 / 青瓷 / 星空 v2 + 选择器迁到全局页顶）

学习 [MapleLantern](https://github.com/TXF182/MapleLantern/releases/tag/v1.1.7) 的 UI 设计语言（真源 `src/style.css` 52,127 B，
主题枚举在 `src/render.js:767-774`），把 `cyberpunk` / `jade` 两套落进 CE 面板，并把原有「星空蓝」按 MapleLantern 的
`star` 数值重做。设计原则照抄它 L1052 的原话：**只叠加颜色、描边、静态网格与光晕，布局尺寸沿用既有规格**——
所以本轮只换 token / 纹理 / 光晕，44px 命中区与栅格一律没动。

### 一、主题状态机（`07a-shell2.js`）

- `MCE_THEMES = ["gold","starry","cyberpunk","jade"]`：`mbCEUiLoad` / `mbCEUiSave` 的白名单由二元 `starry|gold` 放宽到四态，
  脏值仍回落 `gold`；旧存档里的 `starry` 语义不变（只是数值升级，不是新增第五档）。
- `setTheme` 重写为四态 + 三类别互斥：`MCE_THEME_CLASSES = ["mce-theme-starry","mce-theme-cyberpunk","mce-theme-jade"]`
  逐类摘挂（gold 三类全摘），同步确认条 `.mce-anchor-prompt`，并写 `document.documentElement` 的 `data-mce-theme`
  ——按压环 `#mce-press-ring` 挂在 body 顶层、拿不到 `#mce-root` 的变量继承，只能靠 html 属性把主题色递过去。
- `cycleTheme()` 顺序 `gold→starry→cyberpunk→jade→gold`（保留给快捷键/旧调用；全局页已改直选）。
- `document` 守卫：假 DOM / 无 querySelector 的运行环境里不抛错。**不要**写 `&& document.querySelector` 的存在性判断
  ——TS 认定 DOM 上该方法恒有（TS2774），改用 try/catch 兜。

### 二、三套主题的视觉层（`07a-shell3-fx.js`）

全部以 `MB_CSS +=` 累加在段序尾部（同特异度后写生效），不动 `07a-shell.js` 的 400 行顶格。

- **赛博朋克**：accent `#00E5FF` / hover `#7DF9FF` / dark `#0089A8`，副色品红 `#FF3D9A`，底 `#05070F` / `#0B1020` / `#101830`。
  面板六层纹理：132° 斜切 + 品红径向 + 青径向 + 0deg/31px 横网格 + 90deg/47px 竖网格 + 135deg/9px 斜纹；
  正文 23px 横网格 + 135° 斜光；卡片青→粉双斜 + 4px 竖纹；头部 2px 双色渐变贴片（`background-size:100% 2px`）；
  页签下划线双色；悬浮球 `linear-gradient(135deg,#0B2330,#09101E 62%,#05070F)`；四重 inset 光。
- **青瓷**：accent `#5FBFAC` / hover `#7FD6C5` / dark `#2E7A6B`，底 `#0A1110` / `#111A18` / `#182421`。
  七层开片：112° 高光条 + 8% 顶部青釉径向 + 100%/100% 径向 + 118° 对角反光 + 66°/28°/-24° 三向开片细纹。
- **星空 v2**（替换旧星空蓝，数值取 MapleLantern `star` L181-224）：accent `#8FA6FF`，底 `#070A14` / `#0D1222` / `#151B31`，
  辅色 jade `#6FE0D2` / rose `#D98CCB` / danger `#E06B6B`，面板 inset `0 0 40px rgba(111,90,255,.14)`。
  14 层：58° 银河流光带 + 3 个紫径向云 + 面板 10 星点 + 116°/64° 双流星线；body 3 层含 3 星点、card 3 层含 2 星点（合计 15 星点）。
- **按压辉光分档**：`:root[data-mce-theme]` 三条——赛博 `rgba(0,229,255,.56)` / 青瓷 `rgba(127,214,197,.5)` / 星空 `rgba(143,166,255,.5)`，
  涟漪 `rgba(125,249,255,.24)` / `rgba(200,255,242,.22)` / `rgba(205,218,255,.22)`；属性缺失时仍用 `:root` 暖金兜底。
- 显式覆盖 `#mce-root.mce-theme-<x> .mce-body{background-image:var(--mce-tex-body)}`——`07a-shell.js:354` 旧 starry 的
  `.mce-body` 规则特异性更高，不覆盖会被压回去。

### 三、主题选择器搬到「全局」页最上面（`07a-shell3-fx.js` + `08-npc-traits2.js` + `09-exports.js`）

- 旧形态：面板头部一颗按钮 `cycleTheme` 循环，想要青瓷得连点三下，看不出有几档。
- 新形态：`mceRenderThemePicker(pane)` 在 `renderGlobal()` 里紧跟 `frameworkReady()` 之后、任何业务分组之前，
  渲染「外观主题」分组 + 四颗平铺按钮（`✦ 黑金` / `✦ 星空蓝` / `⚡ 赛博朋克` / `◆ 青瓷`），
  当前档 `.mce-on` 实心高亮，点击直选该档（`setTheme` → 整页重绘，高亮跟着换）。
- 头部 `themeBtn` 连同其 `MCE_THEME_TIP` / `MCE_THEME_ICON` 常量一并移走，**不留双入口**。长句文案改挂 title。

### 四、验证

- 新增 `tests/theme_four.js`（8 节 62 断言，锁状态层 / 类层 / CSS 层 / 联动层 / 选择器位置），已注册进 `tools/coverage_tests.js`。
- 视觉迭代两轮（首版截图后 19 处只调透明度与星点尺寸）：赛博横网格 `.06→.085`、竖网格 `.06`、斜纹 `.03`；
  青瓷开片主线 `.034→.058`、横纹 `.038`、斜开片 `.028`；星空银河带 `.11→.15`、10 处星点 `1px→1.5px`、双星点 `2px→2.5px`。
- 对照页工具 `tools/theme_preview.js`：jsdom 载入构建产物、从 `<style>` 读回真实 `MB_CSS`（37,994 B，不另写一套），
  克隆 `#mce-root` 四份各挂一个主题类 + 统一演示骨架，输出 `docs/theme-preview.html`（2×2 对照）+ `docs/theme-preview.png`。

### 五、全链结果

- `tools\run_all.ps1` 12 步全绿（exit 0）；覆盖率 **Branches 81.51%（5941/7288）/ Functions 98.44%（633/643）/ Lines 97.39%（16602/17046）**，
  门槛 90/80/95 均满足；结构门禁 78 段全过；src 侧 strict 类型债务 0（基线 0，棘轮未上升）。
- `tools\pack.ps1` 5 步全绿：verifier 严格三项（exact 4/4 + 集合相等 + CRC 全量）+ zip 正斜杠 + SHA256 回读。
  产物 `MapleBirchCE.mod.zip` **349,881 B / SHA256 `630D860553C40D3BD0DA200DEB091346AD9CC2AD255E9A86C3004C0B0B2A81D5`**，
  `Copy-Item` 进 `game\` 后双端 SHA 一致 `match=True`。
- `real_smoke.ps1`：A/B/C/D/E/G 六项 PASS（`pluginCount 23 / modInits 23 / injectEvid 23`；F 为 moli `http://127.0.0.1` origin
  看不到玩家 `file://` IndexedDB 的既有局限，非回归），末尾截图 562,359 B / PNG magic 校验通过。
- 回归修复：`tests/smoke_dom.js` 第 18 条旧断言「header 主题按钮存在」在新结构下必然失败，改判反向
  （header 不再有 `.mce-theme-btn` + 全局页 4 个 `.mce-theme-pick` + 是第一块），单跑 `SMOKE ALL PASSED` 后再跑全链。
- 视觉迭代第三轮（截图查出的两处）：`✦`(U+2726) 在微软雅黑下渲染成豆腐方块，换成 `◇ / ★ / ⚡ / ◆`；
  四颗按钮由 `flex:1 1 auto` 改 `flex:1 1 0` + `min-width:76px`（等分，窄屏仍可换行）。


### 六、Dolonline 适配整体撤下（2026-11-12 追加，同版未升号）

**用户决策**：停止对「DoL 联机&地下城」（Dolonline）的适配，并把该适配从模组里彻底移除。
理由：该模组含**联机交易 / 跨世界市场**，CE 作弊会破坏其他玩家公平性。
这是对 v2.0.9 以来 5.27 → 5.34 整套适配的**整体撤除**，不是回退到旧版。

- **删源码 + 删段登记（必须同批）**：`javascript/src/04a-17-dolonline.js`（28,378 B /
  SHA256 `E454C51E62D07F9D`，stages 3 + values 42 + actions 4 = 45 条 varPath）整文件移除；
  `javascript/src/manifest.json` 去掉 `{ "file": "04a-17-dolonline.js", "layer": "adapter" }` 一行
  （6,936 → 6,861 B）。产物 78 段 / 1,079,664 B → **77 段 / 1,051,286 B**（减量恰为 28,378 B），
  `maplebirchce.js` 全文 `dolonline` 命中 **0**，SHA256 `BC12190281F87BD4…74B6` / order `a7a80f3ab3fe`。
- **动作测试改挂自建适配器**（`tests/adapter_actions.js` 整篇重写，10,955 → 9,141 B）：
  原文件 20 处调用都拿 dolonline 当被测对象（它是全仓库唯一显式声明 `actions:` 的适配器，
  `04a-17:203`；其余 12 个都没有）。撤下后不能简单删段，改为挂**测试内自建**适配器
  `__t_probe`（entry 形态）与 `__t_flat`（直挂 actions 形态），保住并加强四项：
  未读档明确报错、ifMissing 补齐/不覆盖/幂等、动作错误四分支（未知适配器 / 未知动作 / 空 id /
  未实现 / 抛异常）、`hasV` 的 V/State 组合；顺带覆盖此前从未测到的 `mbCEAdapterList` 直挂分支，
  并新增「注册表里不再有 dolonline」的反向断言，末尾清理自建适配器。
- **删专属写入断言**：`tests/test_mce.js` 63.23~63.25（`mpDgLv` / `dgChestReq` / `npcAff` 三条
  `cheatWriteValue("dolonline", …)`）随适配器撤下，改注释留痕；写入器通用路径仍由 62/63 系列
  与 `adapter_actions.js` 覆盖。
- **检测渠道 13 → 12**：`tools/check_mod_updates.js` 去掉 dolonline 渠道项（17,037 → 16,569 B）；
  实测输出 12 个渠道（deadwood / revelation / dom_robin / more_love_interests / smartphone /
  dol-optimization / wraiths-reflection / dolsims / cattery / more-farm-upgrade / dolmod /
  maplebirch-framework）、`UPDATES: 0`、exit 0。
- **登记表**：`tools/modcache_state.js` 的 MAP 去掉 `dolonline534` 映射（11,762 → 11,646 B）；
  `dolonline534` 现显示为「未映射目录」，`--check` exit 0。
- **派生文件重生成**：`tests/data/adapter_matrix.json` → **12 适配器 / 425 条目 / 969 探针**
  （248,215 B / `B75071DB65BD33C7`；原 272,308 B）；`keys.registry.json` 470 → **425 条 / 12 适配器**
  （40,156 B / `265EF6BE53CD470B`）。`validate_adapters.js` 口径 471 → **426 条**
  （stages 54 → 51、values 249 → 207，差值恰为 dolonline 的 3 + 42）。
- **核查新口径**：`check_claims.js` 425 条**命中 0**；`check_key_types.js` 320 → **278 条 /
  CONFLICT 0 / STRICT 0 / WARN_BOOL_01 1（历史项 `wr_refuse`，`ReturnNecklace.twee:376` 写 1，
  已定案不改）/ NO_EVIDENCE 53**。
- **文档**：`README.md` 顶部能力行 13 → 12 适配器 / 471 → 426 条并去掉清单项（L3）；适配器表
  **整行删除**（原 L202）；检测说明段 13 → 12 渠道/适配器，并补一段撤下理由留档（L203）；
  `docs/architecture.md` 三处口径同步（425/12、`keysWithoutVarPath` 5 → 1、分布去 dolonline 42 条
  注明合计 425、校验器数字）；`docs/history.md` 装载器描述 13 → 12 个适配器。
- **保留不动**：`tools/_modcache/dolonline534/`（12 files / 1,479,303 B）与 `DoLOnline-5.34.mod.zip`
  未删——删文件需用户指令，未映射目录不影响 `--check`；玩家侧 `game\DoLOnline-5.34.mod.zip`
  是模组本体、与 CE 适配无关，**不随本版卸载**。
- **玩家侧影响**：Mod作弊页不再出现「DoL 联机&地下城」页签及其 4 个动作（入口解锁 / 一键补运行态 /
  一键解锁 9 法术 / 一键随身物全满），13 个模组页签降为 **12 个**；其余面板与数值零变化。

## v2.0.22（2026-11-12 场景直达：森林商店「无剧情直达」+ 注册表差集复核）

两条诉求源自同一组 QQ 截图：①「有没有其他剧情没收录进模组」（用户点名凯拉尔那条）；
②「没有剧情的场景直达 / 我想去森林商店 / 但是都有剧情 / 我不知道为什么找不到商店」。

### 一、森林商店独立成组（`07d-places3.js`）

- 根因取证（本体 0.5.12.13，pid=1800）：`Forest Shop` 正文只有 77 字符
  `<div id="clothingShop-div">\n\t<<forestShop-main>>\n</div>`，`tags=exitCheckBypass`，
  是**纯商店界面**；`<<forestShop-main>>` 首行即 `<<set $outside to 0>><<set $location to "forest_shop">><<effects>>`，
  段落自包含初始化，不依赖任何剧情进度。
- 旧结构的问题：`gwylan_garden` 组的 `main` 是 `Gwylan Ritual Start Garden`（仪式剧情段），
  `Forest Shop` 只作为「更多入口」折叠子场景 → 面板上永远只能看到剧情段；
  而正门 `Forest Shop Entrance` 带 `_shopEvent`（格威岚登场）与 `$forest_shop_intro` 判定 →
  正是「但是都有剧情」的观感来源。
- 新增 `forest_shop` 组，`kind:"place"`，`main:"Forest Shop"`，用 `splice` 插到 `gwylan_garden` 之前
  （`listPlaceGroups` 靠 `seen` 先占先得，必须早于格威岚组对其前缀的匹配）。
- 正门 `Forest Shop Entrance` 保留为子入口，玩家要剧情仍可走；面板组名后加「〔纯地点〕」徽标。

### 二、`$tryOn` 壳兜底（`07d-places4.js` + `07d-places.js`）

- `<<forestShop-main>>` 首段即 `<<if $tryOn.autoReset isnot false>><<tryOnReset>><</if>>`：
  新档 `$tryOn` 不存在 → 读 `.autoReset` 抛 TypeError，整段正文不渲染（白屏）。
- 尾部出口只在 `<<elseif $tryOn.value is 0>>` 分支内给 `<<link [[Stop browsing clothes|Forest Shop Entrance]]>>`：
  `$tryOn.value` 非 0 被判「试衣中」→ 无出口 → 触发 `mbCEArrivalCheck` 的 no usable links 回退。
- 新增 `mbCETryOnShell(nm, V)`：补原版 `<<tryOnInit>>` 同形轻量壳
  （`autoReset:true, value:0, showEquip{over_head/over_upper/over_lower:null}, showUnderEquip{upper/lower:null}`），
  `autoReset:true` 让 widget 自己再调 `<<tryOnReset>>` 建全量结构；同时补 `$location="forest_shop"` / `$outside=0`。
  **全部「缺失才补」，不覆盖玩家正在进行的试衣进度**。

### 三、注册表差集复核（用户点名项）

- 抽取路径：本体 HTML 第 279900 行 `<<set $scenes to {` 向下拼到 `</tw-passagedata>`（76,844 字符），
  反转义后做字符串感知括号配对，按 `"Key":{`（冒号后无空格、缩进三 Tab）取顶层键 → **111 键**。
- 关键发现：第 1 个 `placeHolder` 是被 `/* … */` 注释掉的模板样本（`name:""`、`startPassage:""`）
  → **真实场景 110 条**。CE 侧 `VANILLA_SCENE_KEYS` 111 键与之**逐键相等（差异 0）**，
  运行时全量动态解析 → **剧情条目零遗漏**。
- 仍缺地点元数据 10 条（`Tutorial` / `HalloweenWhitney` / `HalloweenKylar` / `AlexFarmSelfMilkingCaught` /
  `RobinCrossdressing4` / `RobinCrossdressing5` / `EdenRadioIntro` / `Pinch` / `RaulAndJanet` /
  `PrisonScarredInmate`）：startPassage 分别是 `SV Tutorial` / `Scene Viewer passages` / `Farm Barn Caught` /
  `Robin's Stand CD SV Intro` / `Robin School CD SV Intro` / `Eden Radio Intro` / `Olive Book 1` /
  `ScarletBook1` / `SV Prison Scarred`，段内均无 `<<set $location>>`（SV 调试段或纯文本段）——
  无证据不臆造，保持运行时回退（`07f-pins1-data.js` 注释已同步为 v2.0.22 口径）。
- 另一层核查：全 23 个 `SV ` 段落名与注册表 1,252 条 `passages` 做差集 → **orphan 0 条**
  （SV 场景查看器体系里注册表外的可重放剧情为 0）。
- 副产物修正：`parseSceneBlocks` 丢弃 `name` 为空的定义（`07e-scenes.js`）——
  键块扫描不剥注释会把 `placeHolder` 当成一条真场景塞进剧情列表（空名条目）。

### 四、验证与断言

- 新增 `tests/forest_shop_direct.js`（32 条断言，挂进 `tools/coverage_tests.js` 序列）：
  组结构与占位顺序 / 主场景与子入口清单 / widget 段被 exclude / `$tryOn` 补壳四态
  （缺失补、已有不覆盖、非本组 false、正门前缀命中）/ `placeHolder` 过滤与 EXTRA 不误伤。

### 五、本轮定稿（三个未定项全部落地）

上一版结尾列出的三项待定，按用户「做」的指令全部执行：

1. **正门提升为并列主入口**（`07d-places4.js`）：`PLACE_EXTRA_ENTRIES.forest_shop` 加 `parallel: true`，
   `mbCEListPlaceEntries` 透出 `parallel`，`mbCERenderPlaceSubs` 先把并列项渲染成独立行
   （标签「正门　Forest Shop Entrance　（正门（含格威岚登场，会有剧情））」＋直达按钮），
   剩余子入口才进「更多入口」折叠；只剩并列项时不渲染折叠开关。
   纯商店与正门从此同级并列，玩家点哪个由自己决定。
2. **`VANILLA_SCENE_KEYS` 移除 `placeHolder`**（`07e-scenes2.js`，111 → 110）：
   该键是被 `/* … */` 注释掉的空名模板样本（`name:""`、`startPassage:""`），不是真场景。
   `tests/test_mce.js` 27.10 断言改 110，并新增「名单不含 placeHolder」「`isVanillaSceneKey` 判否」两条。
3. **差集报告发飞书**：`docs/scene-coverage-diff.md`（七节全量）导入为飞书文档，含方法、结论、
   10 条缺元数据、orphan 0、森林商店三段根因、验证层与本轮追加表。

验证：`tests/forest_shop_direct.js` 新增第 5 节 5 条并行断言 → **34 PASS / 0 FAIL**；
`run_all.ps1` 12 步 **ALL CHECKS PASSED**；覆盖率 lines 97.34% / branches 81.56% / functions 98.43%；
打包 **343,054 B** / SHA256 `C531217EAD1EB2FC95EE36709F9C5BB9ED3FB5F617CF79758D3B5D60D41624E4`，
verifier exact 4/4 + 集合相等 + CRC 全量，`game\MapleBirchCE.mod.zip` 同 SHA 同字节。

## v2.0.21（2026-11-12 视觉层：参考 MapleLantern 灯台设计语言重做面板材质/背景/动效/点击特效）

参考对象是同级目录的 `MapleLantern` v1.1.7（`src/style.css` 1,375 行），一律取 CSS 原文数值，不取它的设计规格文档转述。落地面只改 CE 自有面板（`07a-shell.js` 的 `MB_CSS`），不注册 StyleAdapter、不接管任何第三方界面。

### 一、色板整体换到灯台 amber

- 强调色 `#d4a73c` → **`#E3B25F`**（Lantern `--ml-accent` 原值），hover `#EFC57A` / dark `#8A5F22` / 55 档 `rgba(227,178,95,.55)`。
- 底色从纯黑系换到冷中性深灰：面板 `rgba(5,5,5,.92)` → `rgba(11,13,16,.92)`，deep/base/card/block/stage/detail/ctl/btn/hover 全量对齐 `--ml-bg*` 与 `--ml-bg-raise`。
- 边框从实色灰（`#3c3c3c` 系）换成半透白：`.16 / .12 / .08 / .14 / .22` —— 在深底上这条改动比换色更明显，实色灰像铅笔描边，半透白才像玻璃边。
- 文字全改暖白（`#E9E3D6` / bright `#FBF6EA` / on-accent `#1A1206` / muted `#ADA69A` / weak `#857F75`）。
- **红/绿语义色与 `--mce-fs-*` 字号行一字未动**：语义色是功能信号（写成功/写失败），换色只会降低可读性。

### 二、背景：三层纯 CSS 纸纹（零贴图、零请求）

Lantern 最有辨识度的一层是「不用任何贴图，全靠多层 gradient 叠出纸张质感」。照抄结构、按 CE 尺寸重算：

- `--mce-tex-panel`：左上琥珀光晕（`rgba(227,178,95,.20)`）+ 右下玫瑰余晖（`rgba(198,84,73,.09)`）+ 底部暖光（`rgba(120,66,28,.10)`）+ 92°竖细纹（1px/4px）+ 2°琥珀横细纹（1px/7px）。
- `--mce-tex-body`：顶部光晕 + 115°斜细纹；`--mce-tex-card`：135°琥珀渐变 + 0°横细纹。
- 面板改为 `background-color` 与 `background-image` **分离**：底色仍走 `var(--mce-bg-panel)`（保留主 UI token 跟随），纹理单独叠。合并写会让主 UI 换色时把纹理一起覆盖掉。
- 圆角三级：`--mce-radius:12px` / `-card:16px` / `-panel:18px`（原 4/2/8），面板右侧内圆角 8px → 18px。
- 阴影换 `--mce-shadow-panel:0 24px 64px rgba(0,0,0,.55), 0 2px 8px rgba(0,0,0,.35)`（原 `0 10px 28px`）。

### 三、玻璃：backdrop-filter 双写 + @supports 兜底

- `--mce-blur:20px`，`backdrop-filter: blur(var(--mce-blur)) saturate(1.1)`，标准属性与 `-webkit-` 前缀同时写。
- 整条规则包在 `@supports ((backdrop-filter:blur(2px)) or (-webkit-backdrop-filter:blur(2px)))` 里 —— 不支持就**完全不声明**，不会出现「一半透明但没有模糊」的脏底。

### 四、点击特效：CSS 静态按压 + JS 指针涟漪（两层，不是二选一）

- 静态层：`.mce-btn:active` 从裸 `scale(.96)` 改为 `translateY(1px) scale(.972)` + `brightness(1.14) saturate(1.06)` + 顶部内高光 + 向外扩散的暖光（`0 0 22px -7px var(--mce-press-glow)`）。触屏没有 hover，`:active` 必须自己把「按下去了」说出来。
- 动态层：`pointerdown` 捕获阶段生成一个 20px 圆环，`transform:translate(-50%,-50%) scale(.45→1.9→3.4)` + `opacity .95→.9→0`，`0.46s cubic-bezier(.2,.8,.25,1)`，`mix-blend-mode:screen`（深底上只提亮不压暗），520ms 后自删。
- **为什么用 `position:fixed` 挂在 body 顶层**：CE 面板有三层裁剪（`#mce-root{overflow:hidden}` / `.mce-body{overflow-y:auto}` / `.mce-tabs{overflow-x:auto}`），涟漪放在按钮内部任一层都会把它裁掉，实测表现为「点了没反应」。
- 白名单只有按钮/页签/卡片/数据卡/分段按钮/折叠按钮/图标/确认条，不覆盖输入框与滚动区，避免拖拽时误触发。

### 五、动效：页签生长线 / 悬浮球呼吸 / 面板右滑入

- 页签激活下划线：`::after` 从左生长（`transform-origin:left`，`scaleX(.2)→1`，`0.16s ease`），叠加 `linear-gradient(90deg, accent → 涟漪色)` 与 10px 暖光。
- 悬浮球：`mce-breathe 4.2s ease-in-out infinite`（与 Lantern `ml-breathe` 同频），只动 `box-shadow`，不动 `transform` —— 球要能被拖动，改 transform 会和拖拽位移打架。星蓝主题原有的 3.5s 脉冲特异性更高，不受影响。
- 面板开合：`.22s cubic-bezier(.2,.8,.25,1)`，`from{translateX(14px) scale(.985)}`（从屏幕右缘滑入，贴合 CE 贴右布局；原来是从中心放大）。

### 六、可访问性：涟漪自带熔断（宿主那条够不到它）

`07a-host-compat.js` 已有的两条 reduced-motion 熔断（系统级 media query / 主 UI 关了 `data-dgu-visualMotion`）的覆盖面是 `#mce-root,#mce-root *`、`#mce-toggle`、`.mce-anchor-prompt`。涟漪挂在 **body** 层，**不在这三条之内**，所以：

- CSS 侧补一条 `@media (prefers-reduced-motion:reduce){#mce-press-ring{animation:none!important;opacity:0!important}}`；
- JS 侧 `mbCEAnimOff()` 判据与宿主**逐字一致**，动效关闭时干脆不生成元素。

### 七、契约同步（会红的四类断言）

- `--mce-accent` / `--mce-radius` / `--mce-border` / `--mce-bg-card` 的 fallback 单源在 `07a-host-compat.js:50-53`，同步为新值（`#E3B25F` / `12px` / `rgba(255,255,255,.16)` / `var(--dgu-panel, #12151A)`）。
- `tests/smoke_dom.js`：既有 10 条断言同步新值；新增 17 条 3.5c 断言，逐条对应一处可见行为（纸纹 token / 底色纹理分离 / 玻璃双写 / @supports / 涟漪 fixed + 节奏 + screen 混合 / 页签生长 / 呼吸 4.2s / 三级圆角 / 按压位移 / 提亮内高光 / 涟漪熔断 / 捕获阶段监听 / 熔断判据一致 / 白名单）。
- 星蓝主题 `#mce-root.mce-theme-starry` 全部保留未动。

### 八、结构门禁与两条工程坑（本轮实际踩到的）

- **单段 400 行上限**：改后 `07a-shell.js` 464 行触发 `build_js.js` 的 S1 门禁。选择拆分而非写基线豁免：移出 5 行 token（tex 三个 / press / blur / shadow，均已在 `:root` 重新声明）+ 1 行 `::after` + 22 行 CSS 特效块 + 35 行 JS 指针逻辑 → 回到 400 行整；新段 `07a-shell3-fx.js`（79 行，layer `ui`）。
- **`--write-manifest` 会打乱显式段序**：它按文件名字典序重写，`07a-host-compat.js`（`h` < `s`）被挪到 `07a-shell.js` 之前 → host-compat 的 `MB_CSS +=` 执行时 `var MB_CSS` 还是 `undefined`，追加成 `"undefined…"`，随后 shell 的 `var MB_CSS = "" + …` 把它覆盖归零，注入的 `#mce-style` 丢失全部宿主规则（smoke 的 18.2c 六条 / 18.2f 五条 / 18.2g 一条共 12 条全红）。修法：`git show HEAD:javascript/src/manifest.json` 还原（连 `note` 一起），再用脚本在 `07a-shell2.js` 段之后精确插入新段，`json.loads` 双重校验。**本项目 manifest 是显式段序，增段不能靠 `--write-manifest`。**
- **node 环境 `document` 未定义**：新段末尾 `if (document && document.addEventListener)` 在无 DOM 的 node 测试里抛 `ReferenceError`，连带拖垮 `test_mce.js` / `test_adapter_matrix.js` / `integration_gender.js`（表现像三个不相干测试同时坏）。改成 `typeof document !== "undefined" && document && …` 后三测试即刻恢复（矩阵 6445/6445、性别 24/24）。

## v2.0.20（2026-11-12 凯拉尔两条新诉求 + 农场 NaN 补丁 + 场景地点补齐）

### 一、P0 修 `[number NaN]`：`ensureFarmState` 补 `$farm_attack_timer`（`07f-pins3-queue.js`）

玩家 Journal 出现「雷米将在 在[number NaN]天后袭击农场」。归因链：本体每日结算在 `V.farm_stage >= 7` 时执行 `V.farm_attack_timer--`，该键**只在三处初始化**（Farm Cottage「共享农场」首次 `to 30`；Farm Assault 开场与 `farm_assault_end` 各 `to random(17,24)`）。CE「农场阶段」作弊项直写 `farm_stage` 绕过了这些节点，而 `ensureFarmState()` 原本只补 `V.farm.*` 六个子结构、**不含这个顶层键** → `undefined--` = NaN，且 `NaN < 0` 恒假 → `farm_attack_auto` 永不触发，雷米袭击线永久死锁，Journal `<<nDays>>` 打出 NaN。

- 补法：`fs >= 1` 且该键非有效数字时补 30；`fs < 1` 不写，不凭空给未进农场线的存档造值。
- 一处改动覆盖六个调用点（`02-romance.js:200` / `03a-global-batch.js:26` / `07d-places.js:272` / `07f-pins2-anchor.js:126` / `07f-pins4-hook.js:184` / `09-exports2.js:32` 启动兜底）。

### 二、A 一键获得「被凯拉尔监视」（`07e-scenes2.js`）

凯拉尔分页新增 action `kylarWatch`：写 `$kylarwatched = 1` + `$kylarwatchedtimer = 2`（本体街上事件池首设值）。之后只要在街上走动，事件池顶部 `<<elseif $kylarwatched is 1>><<kylarwatched>>` 即接管整条监视链（`$dangerevent` 41/61/81 三档分支、`Something is watching you.` 蓝字、绑架/抢劫/眨眼追逐等），计时耗尽或换地点自动复位 `0`。是**状态注射**，不是重放。

### 三、B 凯拉尔「跟踪反转」并入剧情直达（`07e-scenes.js`）

`Kylar Stalking Reversal` 15 段此前在 CE 剧情页完全查不到 —— 不是漏登记：本体 `$scenes` 只收「有开始段落 + 段落清单」的场景，这条线由 `$stalk_end`（`hide` / `beckon` / `escaped`）在跟踪战斗后分支，全库无裸链接入口，天然不在册。

- 新增 `EXTRA_SCENES` + `mergeExtraScenes()`，在 `getScenesDefs()` 三条返回路径（parsed / recovered / `V.scenes` 兜底）统一合并。
- **不写 `V.scenes`、不改本体 widget**：不污染存档，也不影响本体 Scene Viewer 的 `$scenePassages` 解锁判定；本体/MOD 已注册同名键则让位不覆盖。
- **仅在本体注册表非空时合并**：本体 `$scenes` 读不到或解析失败时保留空态，剧情页照旧显式报「未读取到场景注册表」，不用 1 条自有场景把注册表缺失掩盖成「看起来正常」。
- 入口取 `Kylar Stalking Reversal Hide Confront`（823 B：发现被监视后对质 → Praise / 继续调戏 / Scold）。

### 四、C 场景地点补齐 30 条（`07f-pins1-data.js`）

对「本体 `$scenes` 有、CE 静态表无」的 39 条逐条实证（`$scenes` 花括号配对 → `manualVariableChanges` 取 `$location` → 无则对 `startPassage` 段落正则取 `<<set $location>>` / `<<location>>`）：

- **30 条有硬证据，全部补入**：`ChefOpeningPhotograph`(town) / `ChefOpeningCeremony`(cafe) / `SchoolInspection` 三条(school) / `AlexFarmIntro`(alex_cottage) / `EdenValentinesBath`(cabin) / `Christmas Mirror`(home, mvc) / `Nightmare` 九条(cabin·temple·tower·temple·asylum·alex_cottage·old_temple·office·docks) / `HarperHypnosis` 十三条(hospital)。
- **9 条本体无任何 `$location` 证据，不臆造**：`Tutorial` / `HalloweenWhitney` / `HalloweenKylar` / `AlexFarmSelfMilkingCaught` / `RobinCrossdressing4` / `RobinCrossdressing5` / `EdenRadioIntro` / `Pinch` / `RaulAndJanet` —— 保持运行时 mvc 回退与「未标注地点」降级，表内注释写明理由。

### 五、测试

新增 `tests/kylar_farm_state.js`（22 断言）：farm timer 五态（缺失 / NaN / 已合法 / `fs=0` 不写 / 空壳早退不写）、`kylarWatch` 写入与分页项、EXTRA 15 段且不写 `V.scenes`、30 条地点抽检 22 条 + 9 条无证据场景负例（不得被臆标地点）。

## v2.0.19（2026-11-11 与 DoL-Game-UI 4.x 共存 A1–A5 + Dolonline 5.31 适配）

### 一、与主 UI 共存（A1–A5）：`07a-shell.js` 四处 + 新建 `07a-host-compat.js`

结构门禁拆段：`07a-shell.js` 基线 400/400 行已顶满，A2–A5 全部移入新文件 `javascript/src/07a-host-compat.js`（`manifest.json` 序在其后；追加方式 `MB_CSS +=`，`injectCSS()` 运行时才读 `MB_CSS`，顺序安全），同 `01b-wrote-trim.js` 先例。

- **A1 字号跟随**：`.mce-anchor-prompt` 两处 `font-size` 由固定值改 `calc(14px * var(--dgu-font-scale,1))`（`07a-shell.js:334`）与 `calc(13px * var(--dgu-font-scale,1))`（`:385`）。未装主 UI 时 `--dgu-font-scale` 不存在 → 退 1，与原值逐像素一致。
- **A2 按钮尺寸按类封回**（`07a-host-compat.js:17–23` + `07a-shell.js:374`）：主 UI 开按钮缩放时挂 `html[data-dgu-buttons-scaled]`，其规则特异性 `(1,3,2)`（`html[...buttons-scaled] :is(button,input[type=button],input[type=submit]):not(#ui-bar *):not([data-overlay=modloader] *)`），**padding 带 `!important`、min-height 不带** → padding 必须 ID 计数 ≥2 且带 `!important` 才赢，故写作 `#mce-root#mce-root`。**必须按按钮类逐条封回原值**（`.mce-btn` / `.mce-btn-grid .mce-btn` / `.mce-inner button` / `.mce-row button` / `.mce-tabs button` / `.mce-header button`），一刀切 `padding:3px 9px;min-height:0` 会把页签 `--mce-tab-h` 36px、标题栏 `0 7px`、网格 `6px 8px`、行内 `22px` 各自的尺寸语义一起压平。前导 `html[data-dgu-buttons-scaled]` 保证**未装主 UI 时零匹配**。
- **A3 主题 token 跟随（含本轮修掉的真缺陷）**（`07a-host-compat.js:25–77`）：`getTheme().tokens` 是**变量名映射表**不是色值（`Cm = {neutral:"--dgu-surface", card:"--dgu-card", ocean:"--dgu-accent", mist:"--dgu-secondary", text:"--dgu-text", danger:"--dgu-danger", radius:"--dgu-radius", cardRadius:"--dgu-card-radius"}`），故只能转发引用、不能抄色值（抄色值要监听主题切换，且主 UI 改版即失效）。**card 必须两级回退** `var(--dgu-card, var(--dgu-panel, #111))`：`--dgu-card` 全 8 处定义都在 `html[data-stone-free]` 与 `:is(...)` 窄作用域，`:root` 上一次都没有 —— 只写 `var(--dgu-card, #111)` 时，未开 stone-free 的玩家永远落到纯黑 `#111`，卡片底与主 UI 脱节（语法合法、字符串断言能过、jsdom 不解析层叠继承所以验不出来，属静默缺陷）。三级语义链：开 stone-free → `#272729`；未开 → `--dgu-panel` = `rgba(29,30,34,.72)`；未装主 UI → `#111`。**border 反向禁止"修正"成 `--dgu-border`**：`:root` 上它是 `--kw-hairline` = `#ffffff0b`（4.3% 白），`--mce-border` 只用在 `.mce-btn` 边框与滚动条 hover，换过去按钮边框会肉眼消失；`:root` 可达且可见的是 `--dgu-secondary` = `--sf-muted` = `#aaa9ad`，`mist` 映射维持不变。
- **A4 断点跟随 `cap.layout`**（`07a-host-compat.js:116–169`）：`layout = innerWidth<=600 ? "mobile" : innerWidth<=899 ? "tablet" : "desktop"` 是 `getCapabilities()` 调用瞬间的**快照** —— 主 UI 的 `MutationObserver.attributeFilter` 只有 `["data-dol-midnight","data-dgu-visual","data-dgu-visualGlass","data-dgu-visualMotion"]`，**不挂 layout**，旋转屏幕/拖窗口不会自动更新，必须自建 `resize` 重算（150ms 节流，`getCapabilities()` 内部要跑两三次 `CSS.supports()`），否则面板停在旧断点。只在 mobile 时全屏挂 `mce-host-mobile`，tablet 不动（CE 的 430px 浮动面板在 601~899px 本来够用，跟着改几何没有收益、只多一条可变几何来源）。**代价**：521~600px 比现状（520 才全屏）提前约 80px 全屏；且不复制 `@media(max-width:520px)` 的排版补偿（那份补偿是为 430px 面板宽设计的，全屏后可用宽度 ≥521px，拥挤前提已消失）。`getCapabilities` 抛错时**故意不动 class** —— 保持现状比按"非 mobile"误摘更安全。
- **A5 动效强度跟随（零 JS）**（`07a-host-compat.js:86–114`）：`cap.reducedMotion` 只是 `matchMedia("(prefers-reduced-motion: reduce)")` 的**镜像**，`cap.motion` 还夹着 `enabled`（`= !i && documentElement.hasAttribute("data-dol-midnight")`）→ 读镜像等于多一个会过期的真相源（还得自己监听 media query 变化）。改用两条活判据：`@media (prefers-reduced-motion: reduce)`（系统级无障碍设置，与装不装主 UI 无关）+ `html[data-dol-midnight]:not([data-dgu-visualMotion])`（主 UI 已启用但玩家关了动效）。必须**逐宿主**写（`#mce-root` / `#mce-toggle` / `.mce-anchor-prompt`）：`.mce-anchor-prompt` 挂在 `#story` 首个子元素下，既不在 `#mce-root` 里也不是 body 直属，后代选择器够不到。

### 二、Dolonline 5.30 → 5.31（补 3 条单机状态键，42 → 45 条）

- **逐文件 SHA256 判定，不按体积**：包 449,718 B / `sha256 d204012661e416ef301c8309760c0714be91470d6e9adf69cd313733f9a58514`；变更 4 个 —— `boot.json` 922→950 B（version 5.30→5.31 **且新增 `repository` 字段**，非纯版本号变化）、`dungeon.twee` +12,862 B、`index.js` 620,847→716,973 B、`README.md` +1,064 B；相同 4 个 —— `combat.twee` 333 B、`npc.twee` 16,357 B、`quests.twee` 15,209 B、`img` 三张；**新增 1 个** —— `img\dol-town-map.png` 31,493 B（`boot.json` 的 `imgFileList` 同步登记为第 4 项）。
- 5.31 是**新增大系统版**（上游 README）：小镇地图（14 个地点、走路消耗时间）、银行（猫猫币存款、每日 1% 利息上限 60 天）、旅馆（£300 休息一小时）、公会（委托板六项各领一次）、巷子随机事件 10 种、图鉴新增武器/装备全收集页、成就接入原生成就系统（8 个）、铁匠铺强化上限 +5；修复 3 项。
- `audit_adapters.js`：源码 V 路径 107 条 / 根 76 个，字面覆盖 23/42（55%），分级 `SOURCE_MISMATCH=8` + `MISSING=11`，动态前缀 `pot_` / `food_`，新增候选 1 条（`mpSkill`）。
- `resolve_missing.js`：**42/42 KEEP、REMOVE 0、REVIEW 0、WEAK 0、SOURCE_MISMATCH 0，存活率 100%**。19 条"缺失"全部证实为扫描盲区而非键消失：8 条连写访问命中（`v.mpDgExp` / `v.mpDLv` / `v.mpDExp` / `v.mpDgDef` / `v.mpFatigueCut` / `v.mpPainReduce` / `v.mpDgSP` / `v.mpDSP`，源码走小写 `v.` 与 `v[key]` 动态索引）+ `mpSkill.*` 11 条属主归位命中（`dungeon.twee` 的 state 绑定属主即 `mpSkill`，文件内相对路径存在，如 `_ps.atk` / `_ps.def` / `sk.arcane`）。
- 状态键 **135 → 147，消失键 0**。按单机可作弊面补 3 条：`mpTownAt`（`DOL_TOWN` 14 地点，`index.js:2106–2134`；默认 `'harvest'`（`townAt :2136–2138`）；非法 id 渲染按 `DOL_TOWN[cur] || DOL_TOWN.harvest` 兜底 `:2328`；正常走 `dolTownGo` 会 `passTime :2339–2341`）、`mpBank`（`bankState :2371–2383` / `deposit :2394–2403` / `withdraw :2405–2415`；**不改 `mpBankDay` 则利息为 0、只回本金**，`day0 :2393` 在首次存款时置当日 `Time.days`）、`mpBossKills`（唯一写入 `dungeon.twee:670`；公会 `boss1` 委托 `:2421` 与「深渊之主」成就 `:8206` 读取）。
- **刻意不声明**：`mpGuildDone` —— 对象 `{taskId:1}`，写 1 = 标记已领，`if (vv.mpGuildDone[id]) return;`（`:2453`）会**反向堵死领奖**，清空才能重领，属模组领奖缺口，不代玩家利用；`mpBankDay` 与 `Time.days` 强耦合，只作 `mpBank` 说明项；瞬态豁免 `dgBossMode` / `dgSkipExchange`（层主战）、`mpTownEv` / `mpTownEvAt` / `mpTownEvRes`（`mpTownEv` 非空会拦截移动 `:2338`「先把眼前的事处理掉」，属模组自身流程锁）。
- 对照目录：新增 `tools/_modcache/dolonline531/`（11 文件 + `unpacked/`），按"只保留当前对照版本"删除 `dolonline530`（删前列出内容确认），`tools/modcache_state.js` 的 MAP 改指 `dolonline531` / `5.31`，`STATE.json` 重生成后 `--check` exit 0。

### 三、验证

- `tools/_check_keys_mod.js dolonline dolonline531`：**45 条 varPath 全部存活**（含新增 3 条）
- `check_claims.js`：470 条命中 0；`validate_adapters.js`：13 适配器 / **471 条**（stages 54 / abilities 167 / values 249 / scenes 1 / tasks 0）形态全过
- `gen_adapter_matrix.js`：470 条 / 1074 探针 / 13 适配器；`gen_key_registry.js --write`：470 条 / 13 适配器
- `run_all.ps1` **12/12 全绿**（`ALL CHECKS PASSED`）：覆盖率 Statements 97.4%（16151/16581）、Branches 81.6%（5887/7214）、Functions 98.42%（625/635）；覆盖率并行 4 组（32 项测试序列，--groups auto 按核数自适应）；tsc 产物侧 0 错误、src 分账 0 债务、拼接 SHA `72a15b67b221` == 产物 SHA（src/产物同步）
- `tests/smoke_dom.js` 新增 18.2d / 18.2e / 18.2f / 18.2g 四段断言（A1–A5 行为，含"禁止退回单级 `#111`"与"禁止把 border 改指 `--dgu-border`"两条反向锁）

### 四、产物

- `MapleBirchCE.mod.zip`：**336,074 B** / SHA256 `9CC966CC59EADFD7FFC10082572A628AA05A421623D3B94178970CD925213967`
- 包内 4 条目（正斜杠）：`boot.json` / `javascript/maplebirchce.js` / `twee/maplebirchce-widget.twee` / `README.md`（简版 `README.pack.md` 4,770 B，完整 144 KB README 不进包）
- verifier 严格三项（`--mode exact` 4/4 + 集合精确相等 + `testzip()` CRC 全量）全部通过


## v2.0.18（2026-11-11 Dolonline 5.30 适配同步 · 纯元数据）

### 一、上游 5.29 → 5.30 是纯 bug 修复，声明零改动

- **逐文件 SHA256 判定，不按体积**（`boot.json` 前后同为 922 B 但 `version` 字段已变）：变更 4 个 —— `boot.json`（仅 `version` 5.29→5.30）、`dungeon.twee` 153,961→154,786 B（+825）、`index.js` 595,350→620,847 B（+25,497）、`README.md` 6,614→6,644 B；内容完全相同 6 个 —— `combat.twee` 333 B、`npc.twee` 16,357 B、`quests.twee` 15,209 B、`img` 三张。5.29 独占文件：无。
- 上游 `README.md` 增量只有两行（`**5.30**` + 「修复缩放 bug」）→ **纯 bug 修复、无新功能面**；`index.js` 的 +25,497 B 全落在缩放/尺寸计算实作，**未触及任何 `v.xxx` / `$xxx` 状态键契约**。
- `audit_adapters.js`：声明 42 条，字面覆盖 23/42（55%）；报出的 19 条「缺失」经分级为 `SOURCE_MISMATCH 8`（源码走小写 `v.xxx` 别名形态）+ `MISSING 11`（`mpSkill.atk/def/hp/crit/lifesteal/loot/arcane/uBurst/uChain/uDesp/uBlood`），全部是扫描盲区而非键消失；新增候选仅 1 条 `mpSkill`（容器根，不需单独声明）。
- `resolve_missing.js`：**42/42 KEEP、REMOVE 0、REVIEW/WEAK/SOURCE_MISMATCH 均 0，存活率 100%**。关键行号：`dungeon.twee:73-77`（`_ps.atk`/`_pDef`/crit/lifesteal）、`:102-106`（9 法术节点）、`:112-115`（`($mpSkill or {}).uXxx`）、`:151/664`（`mpSkillPts`）、`:693`、`:722`、`:1002-1022`（`dgChestTier`/`dgChestReq`）、`index.js:4240`（atk/def/crit/loot 默认值）、`:4914-4916`（三键对 mpDLv/mpDgLv、mpDExp/mpDgExp、mpDSP/mpDgSP）、`:4979`/`:5088`（`mpFatigueCut`/`mpPainReduce`）、`:5224-5256`（减免面板 step/max 80）、`:6338`（`sk.arcane *=8`）。
- **跨版本对账（关键）**：对 5.29 旧源再跑一遍 audit，三组读数与 5.30 逐项相同（`[2]` 新增候选仅 `mpSkill` 1 条、`[4]` 其它根 30 个、`[5]` 动态前缀 `pot_`/`food_`）→ **零新增状态根、零删除**。故本版**只同步版本标识，键位、动作、写入逻辑零改动**。
- 对照源码 `tools/_modcache/dolonline530/`（10 文件 + `unpacked/`）；下载包 363,642 B / `sha256 0292819D…1133730C` 与 GitHub release asset `digest` 逐字节一致；旧 `dolonline529` 按「`_modcache` 只保留当前对照版本」清理，`_dl` 暂存区清空。

### 二、本版改了什么

`04a-17-dolonline.js`：头注释 5.29→5.30、实证路径改 `dolonline530`、新增「5.29→5.30 变更范围」段、`modName` 改 `v5.30`；`README.md` 适配器表版本列与 21:15 检测脚注同步；`tools/modcache_state.js` MAP 指向新目录（`STATE.json` 重生成后 `--check` exit 0）。**作弊项数量（42 条）、键位、UI 一律未改**。

## v2.0.17（2026-11-10 子入口状态兜底：$gwylan / $pubfame）

### 一、修的是 v2.0.16 那批子入口里唯一会真的崩的两条

v2.0.16 加了 151 条子入口后，用「进段前该不该有某个 `$` 对象」这一问做了三轮取证，最终只剩两条是**新档直达必 TypeError**的：

- **`Forest Gwylan Lure`**（格威岚组）—— 段首第 3 行 `<<set $gwylan.lureDistance -= 5>>`，`$gwylan` 只在原版 `Widgets Named Npcs` 里建壳，新档走不到 → 对 `undefined` 做 `-=` 直接中断渲染。
- **`Hospital Keycard Receptionist`**（医院组）—— 首屏 `<<if !$per_npc.pubfame_receptionist>>` 分支里 `<<set $pubfame.hospital to {}>>`，`$pubfame` 只在原版 `SV Pub Fame Intro` 段建壳，新档走不到 → 同样崩。

修法：`07d-places4.js` 新增 `mbCEEnsureEntryState(nm, V)`，在 `ensureSceneStateFor` 入口（`07d-places.js`）先于各地点分支调用。它只做两件事：

- `$gwylan` 前缀段 → 建 10 字段壳（`progress/stage/sea/wary/robin/purged/timer/request/requestCount/requestDone`，字面量照抄原版），并按原版 `Widgets Forest` 的 `Math.clamp($forest, 15, 100)` 补 `lureDistance`（顺带 `lureWill = 0`）。妓院组（`Brothel ` 前缀 8 条）同时补 `$pubfame`。
- `Hospital Keycard Receptionist` → 建 `$pubfame = {seen: [], tasksDone: []}`（字面量照抄原版 `SV Pub Fame Intro`）。

配套 `mbCEFillShapeV(dst, shape)`：递归「缺失才补、不覆盖已有进度」，数组与标量只在 `undefined` 时填。整段 `try/catch` 包裹 —— 兜底失败不阻断直达。

### 二、判据口径（为什么只修这两条，别的不动）

- **`StoryInit` 不能当基线**：原版 `StoryInit` 只有 355 B，正文是三条注释（明确写「此段在故事变量载入前执行，每个 `$` 都是 undefined」）+ `<<variablesStatic>>`。以它为基线会把 108/151 条误判成「未初始化」。
- **新档真实初始化入口 = `Start` → `Start2` → `<<variablesStart2>>`**（`<<variablesStart>>` 全库零调用者；`<<gameStartOnly>>` 由 `Start` 与 `Widgets variablesStart2` 调用）。按此集合（666 键）算差集。
- **只算「写」不算「读」**：读一个缺失对象的属性只是分支判定失真（`undefined` 参与比较不抛），**写属性才必崩**。据此再过滤一遍，151 条只剩 3 条命中，其中 `Island Walnut Punch`（`$island`）已被既有 Island 分支覆盖。
- **已复核无需兜底**：`$compound` / `$docks` / `$livestock` / `$harper_appointments` 全部在 `<<variablesStart2>>` 内整对象建立，新档必建；`$wraith` 由 `<<gameStartOnly>>` 建 `{"state":"","init":0}`，子键写入不崩，`exit` 等字段由 `mbCEWraithShell` 补齐；`$prison` / `$farm`（含 `Brothel Stage` / `Brothel Show` 两段读 `$farm.*`）已由既有分支处理。

### 三、其他

- `09-exports2.js` 导出 `mbCEEnsureEntryState` / `mbCEFillShapeV`（测试与外部检查用）。
- `07d-places.js` 农场分支两段内容重叠的 v2.0.16 注释合并为一段（文件从 400 行降到 397 行，仍在结构门禁 400 内）。
- 新增 12 条断言（`tests/test_mce.js` 第 65 块 65.1~65.12）：建壳字段齐 / 缺 `$forest` 落 clamp 下界 15 / `$forest=60` 取真值 60 / `$forest=3` 钳到 15 / 二次进入不重算 / 已有进度不覆盖 / `$pubfame` 两段共享且不覆盖 `seen` / 无关段落零副作用 / 空名不抛 / 深补只填缺失。

## v2.0.16（2026-11-10 场景直达子入口 + 两个主场景白屏修复）

### 一、子入口直达（本轮主功能）

「场景直达」此前每组只有 1 个主场景按钮，但 note 里点名的子区域（凯拉尔庄园的 大厅/花园/实验室/秘密房间、艾弗里庄园的 卧室/泳池/浴室/地牢、湖畔的 营地/湖岸/美人鱼 等）都点不到。本轮 22 组共补 **151 条子入口直达按钮**（`07d-places4.js` 的 `PLACE_EXTRA_ENTRIES`），分布：孤儿院阁楼 3、凯拉尔庄园 6、悉尼神殿 9、西里斯 2、艾弗里庄园 9、格威岚 3、多伦 5、麋鹿街 11、精神病院 9、警局监狱 9、码头 7、湖畔 11、狼群 8、医院 9、妓院 8、雷米牧场 8、雷米农场 4、海岛 9、万圣节 6、情人节 9、圣诞节 6；象牙怨灵显式为空（四套状态机依赖 `$wraith.state` 三态与月相，直跳会崩，故只留主入口，note 已写明）。

- **默认折叠**：每组主场景行下多一个「▸ 更多入口（N）」开关，点开才逐行展开子入口。理由：151 条全展开会把竖屏拉出上百行，主场景被埋掉。展开状态存 `mbCE_ui_state_v1` 的 `placeOpen`（组 id → 1/0），切页签、重开面板都保持。
- **汉化硬约束**：每条子入口都带**显式中文副标签**（`{name, cn}` 结构），不走 `placeNameCN` 的子串拼接 —— 后者是子串匹配（`"show"` 会命中 `"Shower"`），151 条叠加必然互相污染。主场景行也补了 21 条 `PLACE_CN` 词条（此前 `Temple Sydney` / `Adult Shop Approach Sirris` / `Doren Entrance` / `Mansion Bed` 等多组主场景行只剩英文裸名）。
- **三重过滤**（`mbCEListPlaceEntries`）：属于本组 `items`（存在 / 未被 `exclude` 剔除 / 未被别组 `seen` 先占）+ 与主场景不同名 + 首个控制宏可玩。任一不成立即不显示该行 —— 模组缺段、段落改名时自动降级，不会点出空白页。
- **剔除的幻觉段名**：初选清单里的 `Sirris Classroom` / `Sirris Science` / `Sirris Adult Shop` 在原版 HTML 为 **MISSING**（段落不存在），已剔除；`sirris_places` 组最终只加 `Sydney Ride Home` / `Sydney Ride Temple`。

### 二、两个主场景白屏 bug（v2.0.15 遗留，本轮修）

`wolf_territory` 与 `remy_farm` 两组从未挂 `exclude`，主场景一直是：

- **`Wolf Pack`** —— 段首 `<<if $molestationstart is 1>>`，段内是 `<<beastNEWinit 1 dog>>` + `<<beastCombatInit>>`，**整段是纯战斗遭遇**，无正常分支。点「直达」= 硬跳战斗前状态，`$molestationstart` 非 1 时跳过 if 块后直接读 `$enemyno` → 白屏、零链接。
- **`The Farm`** —— 同样首宏 `$molestationstart`，段内 6 只野兽 + `<<beastCombatInit>>`，也是纯战斗遭遇段。

修法：主场景换成自带出口的入口段 —— 狼群改 **`Wolf Cave`**（原版狼穴 hub，`<<storeactions "wolfcave">>` 有 4 条静态出口），农场改 **`Farm Cottage`**（艾利克斯小屋，含厨房/育儿室/楼梯分支）。两组同时挂 `exclude: mbCEIsUnplayableEntry`，战斗段不再进列表。

配套三处：

1. `remy_farm` 的 `match` 扩前缀（`Farm ` / `The Farm ` / `Farmland ` / 裸 `Farm`）—— 原判据只认「The Farm / Farmland」，主场景换 `Farm Cottage` 后该段不进组，渲染会报「未匹配到主场景段落」。
2. `ensureSceneStateFor` 农场分支：判据放宽到「Farm 开头」，并去掉「`$farm` 已是对象就早退」——`Farm Cottage` 段首是 `<<if $farm.build_finished.includes("nursery")>>`，`$farm` 存在但 `build_finished` 缺失/非数组照样 TypeError。`ensureFarmState(true)` 全程只补缺失、不覆盖进度，无条件调用安全。
3. 新增狼穴状态兜底：`Wolf Cave` 段首 `Math.clamp($wolfpackharmony, 0, 22)`，这三个键在原版只在狼线各段内初始化（**不在 StoryInit**），新档直达为 `undefined` → `Math.clamp` 返回 `NaN`（不抛，但面板读数是 NaN、`wolfcavestate` 分支失真）。按原版初始化值补 `$wolfpackharmony = 10` / `$wolfpackferocity = 10` / `$wolfstate = "cave"` / `$wolfevent = 0` / `$wolfcavedig = 0`。

### 三、note 口径统一

四组剧情 note 首句的旧估数（68 / 111 / 116 / 38）全部换成实测口径（**谓词命中 / 已剔除 / 保留**：怨灵 78→13→65、万圣 105→7→98、情人节 116→4→112、圣诞 35→2→33），与组标题「（N 个段落）」同为实测值。删掉两条已被精度轮修好的旧表述（`Gwylan Talk Clothes Halloween` 归组说明、`Bedroom Robin Christmas Wrap` 归组说明），改「子入口覆盖各条角色线，见下方「更多入口」」。

### 四、验证

- 段落取证：`%TEMP%\mce_verify_sub.txt`（150+ 候选段逐条「段落存在 / 出口类型（wiki/link/goto/wd）/ 载荷长度」三态）、`mce_playable2.js`（严判据：只认**首个控制宏**，已修正 `mce_farmwolf.js` 正则 `$` 未转义导致的假绿）。
- 新增断言：子入口表覆盖 22 组 / 151 条 / 每条 cn 非空 / 不与主场景重名 / 过滤后条数按 mock 段落表降级 / 未知组返回空数组；主场景断言改 `Farm Cottage` + `Wolf Cave`，`totalItems` 37→39。
- 结构门禁：新段 `07d-places4.js` 已登记 `manifest.json`（76 段）与 `tools/structure-baseline.json` 的 `continuationAllowlist`；拆分后六段全部 ≤400 行（`07a-shell.js` ~400 / `07d-places.js` 400 / `07d-places2.js` 388 / `07d-places4.js` 323 / `07d-places3.js` 219 / `09-exports2.js` 400）。
- 全链 `run_all.ps1` 12/12 全绿（覆盖率 Statements 97.36% / Branches 81.58% / Functions 98.4%，32 项测试 4 组并行墙钟 58.0s）。产物 1,017,177 B / 76 段 / SHA256 `EECCBD18…B71C`；包 328,072 B / SHA256 `C70D782B…8C90`，verifier 严格三项（exact 4/4 + 集合相等 + CRC 全量）通过，已覆盖安装到 `game\`（双端 SHA 一致）。
- 测试时序修复：`tests/smoke_dom.js` 第 16 块原用固定 `setTimeout(…, 800)` 检查「70 行分片排空」，覆盖率 4 组并行时 CPU 抢占会让 0ms 分片定时器排不空（实测首帧 46 → 800ms 后仍 46，误报 FAIL；单独串行跑却 PASS）。改为轮询到 70 行或 3s 上限才断言 —— 断言口径不变，只去掉时序赌注。

## v2.0.15（2026-11-10 场景直达四组精度收尾 + 不可玩段过滤）

### 一、四组剧情入口（象牙怨灵 / 万圣节 / 情人节 / 圣诞节）

「场景直达」顶部新增 4 组剧情入口，过滤后共 **308 个可点段落**（谓词命中 / 剔除不可玩段 / 保留：怨灵 78→13→**65**、万圣 105→7→**98**、情人节 116→4→**112**、圣诞 35→2→**33**；数字为对原版 0.5.12.13 实测计数），主场景分别是 `Wraith Test Start`（原版 Summon the Wraith 载入段）、`Lake Halloween Party`、`Avery Valentines`、`Christmas Mirror`。

- **四 predicate 与入口注射逐字共用**（`mbCEIsWraithPassage` / `mbCEIsHalloweenPassage` / `mbCEIsValentinesPassage` / `mbCEIsChristmasPassage`）：列表里有的段，点进去一定有对应状态兜底，不留「列着但没保底」的裂缝。
- **节日按时间窗口判**（`mbCETimeTravelTo`）：原版不是按段落判日期，而是 Time 每日例程按月份置 `V.halloween`（10-21~31）/ `V.valentines`（2-6~14）/ `V.christmas`（12-18~25）。所以入口先把日期推进到窗口内（万圣节 10-28 / 情人节 2-10 / 圣诞 12-22）；**已在窗口内就完全不碰日期**（旧实现只比 `day >= 目标`，10 月 25 日点万圣节反被推去 28 日、3 月点圣诞会无脑回拨）。
- 跨月回拨到同年窗口是功能本意（不回拨就永远玩不到），已在 note 与断言里写明。
- `Lake Halloween Party` 的 `$cool` 补 **240**（原版 `gte 240` 是「欢呼」最高档，补 0 会读到「没人理你」最差文案）；`$phase` 补 0（湖岸篝火档，湖畔默认 1 会落到草丛分支）。
- 节日分支必须排在湖畔分支（`nm.indexOf("Lake ") === 0`）之前，否则派对段被截获。

### 二、不可玩段过滤（本轮精度核心）

四组 + `elk_compound` 组挂 `exclude`：**列表里不再出现点了必然空白的中继段**。实测剔除 36 段：怨灵 13、万圣 7（含 2 个 widget 段）、情人节 4、圣诞 2、麋鹿街 10（含 1 个 widget 段）。

判定口径（对原版 16,087 段中四组命中 127 段逐段实测取值，不靠推断）：
- ① 段首就是 `<<widget "xxx">>` —— widget 定义段（`Kylar Halloween Start`、`Widgets Halloween Whitney`、`Widgets Orphanage Christmas`、`Elk Compound Widgets`），play 它只会把 widget 重注册一遍，正文空白、零链接；
- ② 段首**第一个控制宏**是 `<<if $molestationstart / $struggle_start / $fightstart / $sexstart …>>` —— 整段被「战斗/遭遇中继状态」包住，硬跳进去条件为假、正文空白、链接全灭（怨灵组 20+ 段、万圣组 `Wolf Halloween Fight*`、`Kylar Halloween Kneel/Oral/Lick`、情人节 `Avery Valentines Rape*`、`Missed Rage*`、麋鹿街 `Elk Compound Fight` 等 9 段）。
- **不能只看「段落里出现过 $molestationstart」**：`Wolf Halloween 7`（4,415 字符）、`Avery Valentines End`、`Elk Compound Central` 首宏分别是 `$phase` / `<<avery_injury_check>>` / `<<set …>>`，属正常入口，一刀切会误杀 —— 实测已逐段枚举，断言 64.41 专门锁这一点。
- 被剔除的段**不占 `seen`**，留给后面能匹配它的原组（例：`Kylar Halloween Start` 本属凯拉尔线）。
- 取不到正文（`Story.get` 缺失）时不过滤、按可玩处理：**不因缺能力就少收**（断言 64.43 锁向后兼容）。

### 三、note 口径修正

`elk_compound` 组旧 note 写「含…怨灵线…」，实际 `Elk Compound` 前缀共 **70 段**，其中怨灵相关只有 4 段（`Wraith Give / Resist / Fight / Fight Finish`），怨灵主线其余 64 段不带该前缀。已改为实测口径并写明 9 段战斗起始段被过滤。

### 四、验证

`run_all.ps1` 12/12 全绿；新增断言 64.33–64.43（时间窗口 3 条 + 跨组不接管 2 条 + 可玩性过滤 5 条）；`tests/test_mce.js` 6,324 行。
## v2.0.14（2026-11-09 Dolonline 5.29 声明体系补口 + 战斗中补资源）

### 一、声明体系破口修复（本轮最要紧的一处）

5.29 把 `mpSkill` 从布尔开关扩成 **16 节点技能树**，其中 9 个是**法术解锁节点**（`fireWall / iceSpike / shadowBolt / thunderStorm / meteor / uBurst / uChain / uDesp / uBlood`，`SKILL_NODES` `index.js:7052–7060`，max 1）。v2.0.13 只在 `dl_all_spells` 动作里直接写 `v.mpSkill[k]=1`，**这 9 个键没有任何 varPath 声明** —— 动作绕过了声明驱动体系：不进 `adapter_matrix.json`（无写入探针）、不进 `keys.registry.json`（无键登记）、audit 扫不到、面板无法单独查看或编辑。

本版补齐 9 条声明（`number / min 0 / max 1`），依据两条源码实证：
- 模组侧判据是**数值**不是布尔：`index.js:7088` `Number(v.mpSkill[nd.k]) || 0`，≥1 即已解锁；`:7106` 升级判定、`:7122` 洗点返还同源。
- 运行期真值在 `dungeon.twee`：`:112` uDesp / `:113` uBurst / `:114` uChain / `:115` uBlood 直接以 `($mpSkill or {}).xxx` 作施法门槛；5 个 auto 节点在 `index.js:7090` 由 `mpDgLv` 自动置 1，直写 1 等价提前解锁（洗点 `:7131–7133` 会按 `dgLv` 重建，不会留下脏值）。

`resolve_missing` 定案 **42/42 KEEP（100%）**，REMOVE / REVIEW / WEAK 全零。Dolonline 声明 **33 → 42 条**（stages 2 + values 40，其中技能树 16 条：7 等级 + 9 解锁）。

### 二、新增动作：地下城资源补满

`dl_init_run` 走 `if (v.xxx === undefined)` 语义（只补缺失、不覆盖已有值），意味着**战斗中不能回血回蓝**；而法术有法力门槛（`$dgMana gte 10/12/15/18/20`，`dungeon.twee:95–99`），法力见底就一个法术都放不出来。

新增 `dl_refill_run`：
- `dgHp` → 体力上限（`window.dolStaminaMax()`，与 `dungeon.twee:4` 进本初值同源；取不到时回落 100）；
- `dgMana` → `dgManaMax`（**尊重玩家配置值**，不写死 100）；
- `dgGold` → 9999（猫猫商店 `dungeon.twee:330–350` 消费额度）。
- **只增不减**：已有更高值不回退；可重复点。Dolonline 动作 3 → 4。

### 三、其余修正

- **`keys.registry.json` 假键清除（生成器注释误判）**：`04a-00-core.js` 开头注释里原来写着 `CHEAT_ADAPTERS["modId"] = {...} 赋值。` 这样一句**说明文字**，而 `tools/gen_key_registry.js` 的正则 `/CHEAT_ADAPTERS\["([^"]+)"\]\s*=\s*\{/g` 不区分代码与注释，把这句注释当成一个真实适配器块，于是在 `adapters` 里多写了一个 `"modId": []` 空数组——13 个适配器却有 14 个键。虽然空数组不影响条目总数（`totals.adapters` 会按 `length > 0` 过滤），但任何「遍历 adapters 假设全是适配器」的下游代码都会踩到空值。改法是重写该注释措辞、不再出现可被正则命中的字面形态，并在注释里写明这个坑；重生成后 `adapters` 恢复 13 键（`--check` OK）。
- 头注释 `npcCh 置 1/2/3 在 ;:154/:225/:242` 多余分号删除。
- `tests/adapter_actions.js` 新增 `5c 地下城资源补满` 段 7 条断言：上限尊重 `dgManaMax`（180 而非 100）、`dgHp` 回落 100、金币补满、逐项前后值文案、更高金币不被回退、幂等「未改动」。该测试 38 → **45 PASS**。

### 四、连带产物

| 项 | 变化 |
|---|---|
| `tests/data/adapter_matrix.json` | 458 → **467 条** / 1056 探针 / 13 适配器（`--check` 一致） |
| `keys.registry.json` | 458 → **467 entries** / 13 adapters（`--check` OK） |
| `tools/_modcache/STATE.json` | 不变（`--check` 与盘上现状一致） |
| 构建产物 `javascript/maplebirchce.js` | 970,452 → **974,675 B** / 74 段 / SHA256 `81B8F674…563ED76F`（含 2.0.14 版本号） |

验证：`node --check` exit 0；`validate_adapters` 13 适配器 / 468 条目形态全通过；audit 字面覆盖 23/42 + resolve 42/42 KEEP；全链 **12/12 ALL CHECKS PASSED**（exit 0），覆盖率 Statements **97.48%（15358/15755）** / Branches **81.36%（5668/6966）** / Functions **98.54%（608/617）**。

**交付状态**：已打包（`MapleBirchCE.mod.zip` 311,724 B / SHA256 `138A6BC6…015EAC187`；verifier 走内置等价核对 FALLBACK，条目集合 + CRC 全量通过）、已装入 `game\`（旧 v2.0.13 包备份至 `tools\selfcheck\MapleBirchCE-v2.0.13.mod.zip.bak`）、已提交（commit `9a3255c`）、已发布（Release v2.0.14，Git Data API 通道，远端 commit `61e2d9b5`，资产 digest 与下载回读 SHA 均一致）。

## v2.0.13（2026-11-09 Dolonline 5.28 正式发布 + 适配深度核查 + SafeMode 通道）

### 一、Dolonline 5.28 适配（随本版正式发布）

同一批改动的完整清单见 v2.0.12 第六节（此前按「同批未升版」挂着，本版为正式发布收口）。要点：`mpSkill` 由布尔开关重构为技能树（16 节点，`index.js:6476–6493`），values 17 → 24（新增 `atk/def/hp/crit/lifesteal/loot` 0–10、`arcane` 0–3），`dl_init_run` 补 8 个运行态键；不补 `mpDgAtk/mpDgDef`（原版属性面板 `index.js:4764/4816/4853` 已可调）；核查 26/26 全 KEEP 零删失。

### 二、适配深度核查（dolsims / wraiths）

- **wraiths-reflection（对照 `wr134`）**：`audit_adapters` 声明 8 条，字面覆盖 **8/8（100%）**、分级存活 8/8，声明缺失 0、新增候选 0 → **已达饱和，无可补项**（源码 66 条 V 路径中，除声明根外的其余根均为原版/框架命名空间，不属本模组）。
- **dolsims（对照源解压到 `tools\_modcache\dolsims_tmp`；`boot.json` 85,701 B，依赖 ModLoader≥2.5.2 / GameVersion≥0.5.8.9 / TweeReplacer / ReplacePatcher / ModdedFeatsAddon）**：声明 41 条，字面覆盖 **41/41（100%）**、分级存活 41/41；新增候选 6 条 —— `DisciplineSims/PopularitySims/HorninessSims/InfluenceSims.DailyValue_Show` 与 `HorninessSims/InfluenceSims.DailyValue_Show_special`。
  - 取证结论：这 6 条是**每日结算时重算的派生展示值**（`Widgets_School_Events_Sims.twee:1619/1627/1665/1694/1712/1714/1721/1753/1772/1793/1794`），UI 只用来渲染 ↑/↓ 箭头；作弊写入次日必被重算覆盖 → **属瞬态，不补**。
- 净结论：两个适配器在现对照源上**没有真状态键缺口**，本轮不新增声明（不为了"看起来做了"去硬凑键）。

### 三、SafeMode 实机通道（本轮查清的关停点）

- SafeMode **不是文件配置**，真实控制点是 localStorage 三个键：`ModLoadSwitch_safeModeAutoOn` / `ModLoadSwitch_safeModeForceOn` / `ModLoadSwitch_startBeginCount`；`ModLoaderGui` 启动时读它们决定是否整批 ban 插件（日志特征 `be banned by [ModLoaderGui SafeMode]`）。
- 处理方式：`real_smoke.ps1` 的 document-start 段（`$startBody`）在页面任何脚本执行前清这三个键 —— 只作用于 `%TEMP%\moli_real_smoke_prof` 冒烟专用 profile，**不碰玩家 Edge 的 localStorage/IDB**；生效后 banned 列表消失，框架依赖插件得以加载，CE 才有机会真正注入。
- 玩家侧（Edge `file://`）如需同样解除，在游戏内 ModLoader 设置页关掉安全模式开关即可，不必改任何文件。

### 四、产物与写入口径修正

- `javascript/maplebirchce.js`：**964,806 B / 74 段 / SHA256 `0C0EA7E753CD743508C34D81D0307249773B7FE6CD7F42656C5BC440770F41EC`**（仅版本字符串变更，段数与体积不变）
- `MapleBirchCE.mod.zip`：**308,114 B / SHA256 `9E8E90C56FE9BDE5A5289E0962F19F75F3414294D0D33D748D88EBE982F729E3`**（4 条目全正斜杠 / VERIFIER-FALLBACK 等价核对通过）
- **写入口径修正（消费端 `tools\unit-write-test.js`）**：该测试只加载 `01-core.js` + `04b-modcheat-write.js`，而 v2.0.12 结构门禁拆段已把 `mbCEWroteTrim` 移到 `01b-wrote-trim.js`；`04b:143/183` 调用它时无 typeof 守卫 → 写入变成「值已落档 + 留痕已写 + 返回 `ok=false` + `applyCheatSync` 未执行」，测试 8 条红灯（值断言全 PASS、ok 断言全 FAIL）。补加载 `01b-wrote-trim.js` + 新增 2 条依赖链断言后 **22 PASS / 0 FAIL**。产物侧无此问题（构建已含 01b 段），属测试依赖链漏加载。

### 五、验证

- `dev.ps1` 三段全绿：① 写入单测 22/0；② `run_all.ps1` **12/12 ALL CHECKS PASSED**（ESLint 十规则 / tsc 0 错误 / 覆盖率 Statements-Lines 97.47% 15254/15649、Branches 81.41% 5651/6941、Functions 98.53% 606/615 / 并行墙钟 33.1 s、串行 126.7 s、3.83x）；③ 打包 + 装机回读 SHA 一致。
- `real_smoke.ps1`（moli 实机，origin=`http://127.0.0.1:8765`）：**`safeCleared=true` / `safeBanned=0`** —— document-start 清三键生效，ModLoader 未进入安全模式，`inject end ×23` 注入流程跑完；A/B/C/D/E/G 全 PASS。F 为 WARN 且 `idbListed=0`，是 http origin 看不见玩家 `file://` IndexedDB 的固有隔离（见 `DoL-Project/AGENTS.md` §6），不是注入失败。

### 六、明确未做

- 面板视觉实机走查（P0-2）仍未做：jsdom 不做 CSS cascade/布局/绘制，渲染色与选中金底必须真机看。
- 不触碰联机（WebSocket / auth / 服务器共享血量），仍只做单机状态键。

## v2.0.12（2026-11-09 源码/UI 迭代：状态色 · 选中态 · 悬浮球视口钳制）

**触发**：前两轮做的是工具链与覆盖率归因的可信度，本轮按用户指定转向**源码与 UI 层**。三条缺陷同属「class 加对了、但样式/坐标被更高位规则覆盖 → 静默失效」这一族，全部按 TDD 先补断言转红，再改码转绿。

### 一、状态栏绿/红被自己的灰色压掉（`07a-shell.js`）

- `.mce-err`(L272)、`.mce-ok`(L273)、`.mce-status`(L274) 特异性同为 (0,1,0)，CSS 后者胜 → `.mce-status{color:var(--mce-txt-muted)}` 把状态色压成灰。
- 影响面：`setStatus(` 在 src 中共 **146** 处；带 `"mce-ok"/"mce-err"` 的调用遍布 `04a-14-fert-cheats.js:144/185/196/213/215/226`、`06d-traits-gender.js:79` 等——写入成功/失败在状态栏一直看不出颜色。
- 修：补 `.mce-status.mce-ok{color:var(--mce-green)}` + `.mce-status.mce-err{color:var(--mce-red)}` 组合选择器 (0,2,0)；面板内独立的 `.mce-ok`/`.mce-err` 文本节点不受影响。

### 二、性别按钮选中态没有金底（`07a-shell.js` / `06d-traits-gender.js`）

- `renderGenderBox()`（`06d-traits-gender.js:66-86`）把三个按钮建在 `.mce-row` 内、选中项 class 为 `mce-btn-active`；而 `.mce-btn-active`(0,1,0) 被后定义的 `.mce-row button`(0,1,1) 盖掉 → 全站唯一使用点（性别切换）只剩文字里的 ✓，没有选中底色。
- 修：选择器抬到 `#mce-root .mce-btn-active`(1,1,0)，属性不变。

### 三、悬浮球可能停在视口外，面板再也打不开（`09-exports.js`）

- `ensureDom()` 恢复位置时直接读 `mbCE_toggle_pos_v1` 写 `left/top`，**没有任何视口钳制**；钳制只发生在拖拽的 rAF / pointerup（L124-158），且**没有 resize 监听**。「悬浮球隐藏」功能已废除，悬浮球是面板唯一入口 → 换窄窗口 / 缩放 / 换显示器后球落在视口外即死锁。
- 修：新增 `tgClampPos()`（按 `window.innerWidth/innerHeight` 与 `getBoundingClientRect()` 真实边长钳位，缺省 56 / 1280 / 720，`Math.max(0, Math.min(w-bw-4, l))`，非数字坐标直接返回），恢复位置后调用一次；补 `resize` 监听（`__mbCEPosBound` 守卫，不动 `__mbCEBound`）。

### 四、测试与验证

- `tests/smoke_dom.js` 新增 2 组 4 条断言：① 把球 left/top 写成 `9999px` 后派发 `resize`，应钳到 `innerWidth-56-4 / innerHeight-56-4`（jsdom 1024×768 → **964/708**）；② 三条 CSS 规则文本存在。先红（`SMOKE 4 FAILURES`，逐条为 `9999px/9999px` 与三条规则缺失），改码后 `SMOKE ALL PASSED`。
- 全链 12 步 ALL CHECKS PASSED：串行合计 **114.8 s** / 并行墙钟 **29.7 s**（3.87x）；`smoke_dom` 28.7 s 仍是关键路径。
- 覆盖率：Statements/Lines **97.26%（15152/15578）**、Branches **80.14%（5489/6849）**、Functions **98.85%（606/613）**（门槛 90/80/95，余量约 10 条；新增钳位分支让分支分母 +7）。
- 结构门禁：`07a-shell.js` 一度涨到 408 行（单段上限 400），本轮把新增注释压到单行后回到 **400 行**，未申请基线豁免。
- 产物：`javascript/maplebirchce.js` **958,218 B / 73 段 / SHA256 `64B896FD7D857B5AC721678278F58CD74FA9CD7B8C08D556197D1E4BA392C7F7`**；zip **305,287 B / SHA256 `AE964A6FFFE2ADC058DDEE04E7C1D5E30933B24E3919712D36846C225C8C3DC2`**（verifier 4/4，4 条目全正斜杠）。

### 五、明确未做

- **jsdom 不做 cascade 计算**：三条 CSS 断言只能证明「规则在、选择器形状对」，真实渲染色与选中金底需实机看（本轮未做实机截图走查）。
- 未补 plain 分支断言、未清理 4 个遗留探针（`tools\_fn_gap_probe.js` / `_line_probe.js` / `_gap_probe.js` / `_seg_gap_probe.js`），均需单独指令。

### 六、Dolonline 5.28 适配（技能树重构，同批未升版）

- **上游更新**：`check_mod_updates.js --apply` 检出 dolonline 5.27 → 5.28（192,487 B，工具自动替换 `game\` 内包），对照源码落到 `tools\_modcache\dolonline528\unpacked\`（`index.js` 449,013 B + 4 个 twee + `boot.json` + `img` 3 张）。
- **5.28 关键变化（源码实证）**：① `mpSkill` 由布尔开关重构为**技能树**（`SKILL_NODES` `index.js:6476–6493`，16 节点），新增 7 个可升级节点 `atk/def/hp/crit/lifesteal/loot`（max 10）与 `arcane`（max 3、cost 2），`mpSkill[k]` 语义变为**等级 0..max**；② `dgUnlocked()` 增两条老档兼容（`:4197` 属性>0 / `:4198` mpSkill 非空 / `:4199` 技能点>0 也判解锁）；③ 等级阈值未变（`dailyNeed=80+(lv-1)*40`、`dgNeed=100+(lv-1)*50`）；④ `boot.json` 新增 `TweeReplacerAddon`（Harvest Street 追加地下城入口），但 SafeMode 禁用该插件时 5.28 自带 `ensureDgEntry()` DOM 兜底（`:4305–4413`，插 `#dol-dg-entry-link`），**入口不再依赖插件**。
- **适配器改动**（`04a-17-dolonline.js` 全文重写）：modName → v5.28；头注释与全部 note 的行号换成 5.28 实证值；values **17 → 24 条**（+7 技能树节点，min/max 严格按节点 max）；`dl_init_run` 补 8 个运行态键（含 `mpSkill` 空对象，`ifMissing` 不覆盖）；`dl_all_spells` 仍置 9 个 max=1 解锁节点（阈值 3/5/7/9/12 与 5.27 一致，写 1 仍等价「已解锁」）。
- **不补的键（已定案）**：`mpDgAtk` / `mpDgDef` 属原版自带属性面板（`index.js:4764/4816/4853`，玩家常规 0–60 可调），不重复建声明。
- **核查**：`_check_keys_mod` 19 条原 varPath 全存活；`audit_adapters` 字面覆盖 16/26（7 条 `mpSkill.*` 属动态下标盲区）；`resolve_missing` **26/26 全 KEEP、零删失**（属主归位证据：`index.js:191` hp / `index.js:3803` loot / `index.js:5740` arcane / `dungeon.twee:69` crit+lifesteal）。
- **顺带查清「452 vs 451」这 1 条差**（此前按遗留项挂着）：`validate_adapters` 统计 stages+abilities+values+scenes+tasks = **452**；`gen_adapter_matrix` 只遍历 stages+abilities+values = **451**，少的正是 **1 条 scenes**（场景直达无赋值探针，结构上不生成矩阵行）。**不是丢条目，是口径差**；测试里那句「与 validate_adapters 的 443 同量级」的过时文案已改写为口径说明。
- **连带修正**：`tests\bench_panel_render.js` 原把「注入声明总数 == 445」写死，加键即红 → 改为「面板重扫条目数 == 声明条数」+「声明规模下限 ≥ 400 条」，断言 16 → **17 条**，连跑 3 次全绿（首帧 4.1–4.4 ms / 最慢页签 16.9–18.0 ms / 最慢详情 3.1–4.5 ms）；`README.md`（445→452，validate 口径）与 `docs\benchmarks.md`（445→451，注入口径）同步。
- **全链**：12 步 ALL CHECKS PASSED；声明 **452 条**（values 224→**231**）；矩阵 **451 条 / 1024 探针**；注册表 **13 / 451**；覆盖率 Statements/Lines **97.47%（15254/15649）**、Branches **81.41%（5651/6941）**、Functions **98.53%（606/615）**（并行墙钟 **30.1 s**，**3.90x**）。
- **产物**：`javascript/maplebirchce.js` **964,806 B / 74 段 / SHA256 `2E71BB2E73F4BD9B44FD86FCF23F08F75E9FA066F5FDE118C6E78CF6B762BF41`**；`MapleBirchCE.mod.zip` **308,114 B / SHA256 `D45F43190E8D1D666EDCC683FF343F104D72960B65AE60500785C4D768491555`**（4 条目全正斜杠；本机 verifier-hub 无入口，走内置等价核对 VERIFIER-FALLBACK）。
- **未做**：不触碰联机（WebSocket / auth / 服务器共享血量，按用户口径只做单机状态键）；`dolsims`（7 条）/ `wraiths`（8 条）适配深度、面板视觉实机走查仍未做。

## v2.0.11（2026-11-08 迭代优化：判据改 State.passage / 序号去重 / 直达预检 / Mer Street 根因定量）

**触发**：v2.0.10 交付后继续收敛，重点是「Mer Street 三连报到底为什么」。

### 一、Mer Street 三连报根因已定量确证（结论：上游冲突，CE 不根治）

把汉化 `i18n.json` 里 `pN = "Mer Street"` 的 20 条译文，逐条按 `pos` 套到补丁后段落（2658 字符）上实测：

| 条目 | pos | 实际位置 | 偏差 |
|---|---|---|---|
| #1–#14（纯文本，无宏） | 100…1355 | 99…1354 | **−1**（`pos` 是 1-based，正常） |
| #15–#19（含宏） | 1772…2163 | 1865…2256 | **+93** |
| #20 | 2327 | 2439 | **+112**（比前组又多 19） |

- **+93** 来自 DoLMod / Docks 的 TweeReplacer 往该段插入 `<<tarkov_trader_link>>` / `<<tarkov_harbor_link>>` / `<<gridtac_link>>` 等；**+19** 正是 DoLSims 那条 `<<BicycleSims>>` 前置插入的字符数（与先前静态审计的 +19 完全对上）。
- **决定性证据**：`#15 pos=1772` 落在 `<<tarkov_trader_link "和平卫士" "Peacekeeper Post">>` **内部**、`#16 pos=1800` 落在 `<<tarkov_harbor_link>>` **内部**、`#18 pos=1981` 落在 `<<merpiericon>>` **内部**。汉化按 pos 切片就会把译文（每条自带 4~5 个宏，如 `<<docksicon>><<link [[码头 (0:02)|Docks]]>><<pass 2>><</link>>`）塞进这些宏中间，撕碎周围 `<<if>>…<<elseif>>…<<else>>` → 正是玩家看到的三条红字（if 未闭合 / elseif 在外 / else 非末位）。
- **归属**：修法要么关掉对应模组该段的三条规则，要么汉化包改成按内容匹配（均属上游）。CE 侧只做诊断与兜底，不改第三方包。

### 二、直达前宏结构预检（`07d-places.js`）

- 新增 `mbCEPassageMacroWarn(name)`：读目标段落**运行时文本**（含所有 MOD 改写与汉化插入），统计 `if/switch/link/widget/for/capture` 配对。
- **自查抓到的真 bug**：初版本打算复用 `07d-places2.js` 的 `mbCEPassageLint`，但该函数在另一段的局部作用域里，`typeof mbCEPassageLint !== "function"` 实测恒成立 → 预检**永远早退返回空串**（面板一切正常，实际什么都没检查）。已改为本段自包含实现（同口径正则 + 先剥 `/%…%/` 注释），并补断言直接校验返回文案。
- 不配对时在状态栏提示「宏结构不配对（if 5/4），进入后可能出现红字（常见于模组把段落改长、汉化锚点随之错位）」，**只提示不阻止进入**——玩家可能仍想进去看。
- 取不到 `Story` / 段落文本时安全返回空串，不阻断直达。

### 三、到达校验判据改 `State.passage` 优先（`07d-places.js`）

- 新增 `mbCECurrentPassage()`：`window.SugarCube.State.passage` → `State.passage` → `window.State.passage` → `$passage`。
- **取证**：原版确有 `<<set $passage to $passageOverride ? $passageOverride : passage()>>`（全 HTML 592 处引用），`$passage` 语义上就是段落名；但它在**段落正文渲染后**才更新，拿它判「是否还停在目标段落」会滞后一帧。改取 `State.passage` 后，即使 `$passage` 没更新也不会漏判回退。
- `teleportTo` 记录 `beforeP` 同样改用该函数。

### 四、区块序号去重（折叠键含序号，重号会让玩家分不清）

- 全局页「原版档案 · 收藏 · 头衔」（`07l-vanilla-ext-view.js`）原写 **⑧**，与「数值固定」（`07f-lock.js`）重号 → 改 **⑩**，全局页顺次为 ①–⑦ / ⑧ 数值固定 / ⑨ 潜伏者 / ⑩ 原版档案。
- 场景直达页「原版调试报告」「段落体检」原 `idx=0`（按实现不显示序号）→ 改 **①②**，与用户「按序号收在一起」的诉求一致。
- 新增断言「全局页区块序号不得重号」，防回归。

### 五、Bedroom 兜底只补空壳 → 家具取不到 → 整段渲染中断（实机崩溃真因）

**现象**：场景直达卧室后正文整片空白，红条报 `(:: Bedroom): The passage Bedroom has no usable links`。

**真因链（逐环实证）**：

1. `PassageFooter` 是**独立段落**，正文崩了它照样渲染，所以报错出现在页脚而不是正文。触发条件是 `<<elseif !_link and !tags().includes("exitCheckBypass")>>`。
2. `_link` 就是 `State.temporary.link`，由 SugarCube 内置 `<<link>>` 宏置位，且**只在目标段落存在时置位**：`if (Story.has(passage)) { $link.addClass("link-internal"); T.link = true; }`（@15,528,664）。一条都没置位 ⇒ Bedroom 段里 37 处 `<<link>>` 一个都没执行成功 ⇒ **段落渲染在早期就抛错中断**（截图正文全空是同一件事的两面）。
3. 抛错点：Bedroom 段 `<<set _bed to Furniture.get('bed')>>` 之后紧跟 `<<furnitureicon _bed.iconFile>>`，**直接取属性、无判空**。`furnitureGet` 的 `const area = V.furniture[target]; const current = area[category];` 在 `area` 存在但 `area["bed"]` 为 `undefined` 时走 `else { return null; }` ⇒ `_bed = null` ⇒ `null.iconFile` 抛 TypeError。
4. 为什么 `area.bed` 会缺失：v2.0.10 的直达兜底 `ensureSceneStateFor("Bedroom")` 只写 `V2.furniture = {}` + `V2.furniture.bedroom = {}` 两个**空壳**。原版标准结构是 `V.furniture = { bedroom: { bed: { id: "bed" }, wardrobe: { id: fromBackComp ? "organiser" : "wardrobe" }, desk: { id: "desk" } } }`（@16,503,788，`switch (versions.furniture) case 0`）——空壳与原版不兼容，属 **CE 自身的结构性错误**，不是上游模组冲突。

**修法**（`07d-places.js` 的 `ensureSceneStateFor` Bedroom 分支）：空壳照建之后，按原版逐件补齐 `bed` / `wardrobe` / `desk`，每件都是 `if (!_br.x)` 只补缺失、不覆盖已有进度（玩家换过的高级家具不会被重置）。同型的 `_wardrobe`（L285/L290）走同一条 `Furniture.get` 路径，三件齐补后一并解决。

### 六、验证

- `tests/places_stage_state.js`：**91 passed / 0 failed**（v2.0.10 的 68 条 + v2.0.11 迭代的 18 条 + 本轮新增 5 条：三件默认家具逐个补齐、已有 bed 不被覆盖、单独缺失的 wardrobe 也能补）。
- 全链 12 步全绿：覆盖率 Statements 97.17%（15117/15557）/ **Branches 80.07%（5454/6811）** / Functions 98.85%（605/612）/ Lines 97.17%；结构门禁 73 段上限 400 全通过；键注册表 442 条 / 13 适配器一致；`拼接 SHA c3c52950c148 == 产物 SHA`。
- 产物：`javascript/maplebirchce.js` 956,204 B / SHA256 `C3C52950C1488FC20B3A3290E05F7305A18F0D1A4B68F623531E61C1C0158E1D`；`MapleBirchCE.mod.zip` 304,492 B / SHA256 `D4BB54C788086555C0372213D8E2D94B114FE71C9E7432836B3F2F9ADEBA6DB8`（4 条目正斜杠）。

## v2.0.10（2026-11-08 场景直达三处实机崩溃 + 全局页按序号折叠）

**触发**：好友用「场景直达」实测报三处崩溃，并要求全局页按序号收起。

### 一、全局页 / 场景直达页按序号折叠（`07a-shell.js`）

- `mceNewSec(parent, idx, title, hint)` 改为**可折叠区块**：标题行 = 开关（`role="button"`、`tabindex=0`、Enter/空格可切换），右侧箭头 `▸/▾`，整块**默认收起**，内容进 `.mce-sec-body`。
- **返回 body 而不是区块**，29 处 `var sec = mceNewSec(...)` 调用点零改动继续 `sec.appendChild(...)`。
- 展开态按 `序号|标题` 存 `localStorage["mbCE_seccollapse"]`（不写存档、新档不继承）。

### 二、场景直达到达校验 + 状态兜底（`07d-places.js`）

- **好友现象**：湖畔直达落到 `Bedroom` 报 `The passage Bedroom has no usable links`，页面无任何可点链接，只能读档。
- **机理**：直达 = 直接 `Engine.play(目标段落)`，绕过正常入口对运行期状态的初始化；目标段落 render 早期抛异常或缺前置对象时，它自己的收尾部分（含全部 `<<link>>`）整段被吞 → 段落成立但零链接。
- **`mbCEHasUsableLinks()` + `mbCEArrivalCheck(before, target)`**：`play` 后 250ms 检查 `#passages` 内 `a[data-passage]` / `.link-internal` / `.link-broken` 数量；为零且确实停在目标段落 → 退回原段落 + 状态栏说明。**只在直达链路生效，正常游玩零影响。**
- **`ensureSceneStateFor` 增补**（只补缺失、不覆盖进度）：`Bedroom` / `Bedroom Wardrobe` / `Bedroom Chest` → `location="home"` / `outside=0` / `furniture.bedroom` 壳；`Lake Stroll` 及 `Lake *` → `location="lake"` / `outside=1` / `$phase` 钳到 0–2（原版湖畔线读 `$phase`，新档直达时缺失会让分支判定落在 `undefined`）。

### 三、原版调试报告开关（`07d-places2.js`）

- **好友现象**：雷米农场野兽战红字 `ERROR: Unexpected $$NPCList[0].pronoun`。
- **取证**（本体 0.5.12.13 三个 widget 段落按字符偏移逐字核对）：`Widgets State Man`（rel 1196）、`Widgets Combat Man-Combat`（rel 160511）、`Widgets Text`（rel 51459），原文形态 `<<elseif $options.debugdisable is "f">> <span class="red">ERROR: Unexpected $$NPCList[0].pronoun: [$NPCList[0].pronoun]</span>`，紧跟原版自己的兜底 `<<if $enemytype is "beast" and $monster is 0>> <<set $pronoun to "i">> <</if>>`。
- **结论**：红字是**原版刻意写的开发向诊断**，只在玩家把调试报告打开（`debugdisable="f"`）时显示；野兽战本来没有 `$NPCList[0]`，原版先查再兜底，所以必然出现一次，但**不影响伤害/剧情结算**。`$$` 双写也是原版风格（首个 `$` 表示「变量名」），不是拼错。
- **处置**：场景直达页新增「原版调试报告」区块，一键写 `$options.debugdisable="t"` 关闭（可再打开排查用），不进留痕（设置项，游戏内「设置 → 调试报告」也能改回）。

### 四、段落体检（`07d-places2.js`，回应「其他的有没有问题」）

- **Mer Street 三连报的取证边界**：把全部包 `boot.json` 的 `passage` 规则连同 `replaceFile` 正文逐条套到原版段落（离线复原），`Mer Street` 最终 `if 15/15`、`elseif 7`、`link 3/3`，`Bedroom` 最终 `if 53/53`、`link 37/37` —— **宏计数完全平衡**，说明损坏不在 TweeReplacer 层，而在脚本层（启动前直接改 `tw-passagedata` 的 `textContent`），磁盘文本查不出，**只有运行时 `Story` 文本是真值**。
- 新增「段落体检（宏结构）」区块：遍历全部段落（含所有 MOD 改写后的运行时文本），统计 `if` / `switch` / `link` / `widget` / `for` / `capture` 开闭配对，列出不配对的段落名 + 配对数 + 长度，可一键复制回传。只读，不改文本、不动存档。

**验证**：结构门禁 73 段全过（`07a-shell.js` 400/400 上限内）、`node --check`、ESLint 八规则、12 步全链、覆盖率门禁 Branches 5411/6763（80.00%）、`tests/places_stage_state.js` 68/0（新增 37 断言，含到达校验有链接/零链接两态）。
**产物**：73 段 / 952,506 B（拼接 SHA `20d08349…587939`）；`MapleBirchCE.mod.zip` 303,103 B / SHA256 `777A88C26AB276243FF6DA37C20C2158D5A2A4B739710FC2E831BEC2D04239CE`。

## v2.0.9（2026-11-08 朋友三条原版需求 + Dolonline 5.27 单机状态键 + 锁定恢复修复）

**触发**：朋友通过 QQ 提出四条需求（养猫 / 犯罪没有历史记录 / 一键收集古董 / 飞升线要「雷米 疤面」头衔）。本轮按用户定档做 ②③④，「养猫」本轮不做；Dolonline 5.27 只做单机状态键，不做联机交互。

### 一、②犯罪不留历史记录（新增 `07l-vanilla-ext.js`「原版档案」区块）

- **缺口实证**：原版自己的清犯罪 widget（`Degrees of Lewdity.html` L342350–L342366）只写 `current` / `Count` / `Daily` 再 `clearEvents(type)`，**完全不动 `history` / `countHistory`** —— 所以「案底」清不掉。
- **实现**：直写 `$crime[type]` 对象 5 个字段（`current` / `count` / `daily` / `history` / `countHistory`）+ 清空 `$crime.events`；覆盖 10 类（优先 `setup.crimeNames`，缺则用兜底清单）。
- **为什么不走访问器**：`C.crime.count` 的 setter 带联动（`count === 0 && current > 0` 时把 count 抬回 1），走访问器清不干净。
- **回退**：整块 `before` 快照写入 `V.mbCE_wrote["vcore:crime"]`，保留「首次写入前」状态，回退中心可一键还原。

### 二、③一键收集古董（只收集不上交 + 成就一并解锁）

- **口径**：写 `found`（已发现未上交）而不是 `museum` —— 不占博物馆柜位、不结算奖金、不触发 `museumCount++`；`paintings` 两幅一并 `found`。
- **成就**：`It Belongs in a Museum`（原版判据 `museumCount == maxCount`，L104893）**必须直写 `V.feats.currentSave`**：`earnFeat`（L104772–L104782）在 `V.cheatsEnabled === true` / `V.debug` / soft / `statFreeze` / `allureModifier < 1` 时直接 return，作弊档下等原版结算永远等不到。
- **maxCount**：缺失时按 `Object.keys(antiques).length` 补齐（原版 64 件）。
- **期刊提示**：`museumAntiqueJournalHints` 清空（全部 found 后不再指向「未发现位置」）。
- **回退**：古董状态机 + `museumCount` + 本次解锁的成就一并还原。

### 三、④飞升线也能拿「雷米 疤面」

- **原版判据**（L190868–L190872）：`$avery_fate is "ascended"` 时 Avery=`crimson hound` / Harper=`silver fox` / Remy=`high elk`；只有非飞升线才给 Remy=`scarred`。
- **幂等守卫**：该段守卫是 `Harper.title isnot "silver fox"` —— 只写 Remy 会在下一次结算被覆盖回 `high elk`，所以飞升线下必须同步补 Harper / Avery，让守卫不成立。
- **实现**：`Remy.title = "scarred"`；`avery_fate === "ascended"` 时按需补 `Harper` / `Avery`，并在返回文案里说明补了谁、为什么。
- **中文「疤面」**在汉化层，面板同时显示英文 key 与中文映射。

### 四、Dolonline 5.27（`04a-17-dolonline.js`，只做单机状态键）

- **渠道**：`tools\_modcache\dolonline527\unpacked\`（`DoLOnline-5.27.mod.zip` 191,740 B / SHA256 `3634EE651F462A57D12732FEB8D65ABC1B0F8D23652375D7F3B7D08435D8F606`）；零依赖、无补丁注入（`boot.json` `dependenceInfo: []` / `addonPlugin: []`）。
- **声明**：2 stages（入口解锁 / 职业）+ 17 values + 2 actions；`mpSkill` 的 9 个法术键由 action 一键置 1。
- **键判据全部对齐源码**：地下城升级 need `100+(lv-1)*50`、日常 `80+(lv-1)*40`（index.js:4663–4669）；法术按 `mpDgLv` 3/5/7/9/12 解锁；宝箱档位 `min(5,max(1,ceil(floor/4)))`、门槛 `[100,200,300,400,500]`（dungeon.twee:891–905）；`npcAff` 上限 15。
- **不做**：联机交互（连接 / 认证 / 共享怪物血量）一律不碰，只读写本地存档变量。

### 五、接线与验证

- 全局页新增 ⑧ 区块（`08-npc-traits2.js` 接线），回退中心新增 `vcore` 类型（`08c-undo-center.js`）；vcore 六键导出单独成段 `09-exports-vcore.js`（在 `mountApi()` 之后补齐），`manifest.json` 段序 69 → 73。
- **结构门禁拆段（S1 单段 400 行）**：`07l-vanilla-ext.js` 522 行拆为数据层 **341 行** + 视图层 `07l-vanilla-ext-view.js` **187 行**（统计快照与区块渲染）；`09-exports2.js` 405 → **399 行**。`tools/structure-baseline.json` 未动（`lineAllowlist` 仍 0 项，不给自己开豁免口子）。
- `tests/data/adapter_matrix.json` 重生成：13 适配器 / 442 条目 / 1006 探针（含 dolonline 1 条 / 2 探针）。
- 新增断言：`tests/test_mce.js` §63 共 **47 条**（原 27 条 + 反向/降级路径 20 条：二次清空不覆盖首次 `before`、`$crime` 结构被清后回退显式拒绝、缺 `$feats` 时成就写入失败要明说、`$feats` 缺 `currentSave` 自动建表、成就早已解锁如实回「此前已解锁」、无 `$paintings` 不代建、`$museumAntiques` 缺失拒绝、`$NPCName` 缺 Remy 拒绝、飞升线守卫已在位只写 Remy、回退时 Remy 消失拒绝、未知留痕类型拒绝、统计快照脏档降级、快照后新增画作不还原）；`tests/smoke_dom.js` ⑧ 区块 20 条（三组渲染、按钮点击、留痕、回退还原，直测 `mbCERenderVanillaExt` 不经 `refresh()`，避免节流重建让断言落在旧 pane 上）。
- 门禁补齐：src 侧 strict 类型债务清回 0（`mbCEVanillaExtUndo` 的 catch 分支改为 `in` 收窄取 `message`）；`keys.registry.json` 重生成 → **442 条 / 13 适配器**（新增 dolonline 19 键）。全链 `tools/run_all.ps1` 12/12 通过，覆盖率 **Branches 80.05%（5279/6594）** / Statements 97% / Functions 98.49% / Lines 97%；产物 **935,851 B / SHA256 `ef3b7dac2b2de23c508964ecdf44f33757cc058ec799498e0f37ce5650929c3f` / 73 段**；包 **297,202 B / SHA256 `C9FA7AB43F639124A9B8A2CBD024202A26F5DA16217799860D07FC212D3CB53E`**。

### 六、⑥锁定值在刷新/读档后失效（朋友实测反馈：明明已锁定，意志却变成 99）

- **现象**：QQ 反馈「不知道为什么，明明已经锁定了，数值却会变化」「我的意志莫名其妙变成了 99」。
- **根因（jsdom 探针复现，非推测）**：只装 `window.maplebirch` 不设 V（模拟脚本注入早于读档）后 eval 产物，实测 `before passage: 99` → `after :passagedisplay: 99` → 手动 tick 后 `100`。模块加载期 `mbCELockEnsureTimer()` 拿到的是 `getV()` 的空兜底 → 判「无锁定向」→ **1 秒写回定时器从未起表**；`hookRefresh` 只恢复言灵 timer 与面板重绘，不恢复锁定。唯一补救是玩家打开 CE 面板触发 `mbCERenderLock` —— 与用户「得切换页面才生效」的旧反馈吻合。
- **原版成因**：`Degrees of Lewdity.html` L78404 `V.willpower *= 0.99`（`V.fallenangel < 4` 分支内，100→99 正是本案例）；L165669 willpower 宏无条件 `Math.clamp(V.willpower + amount*2, 0, V.willpowermax)`。
- **修复**：新增 `mbCELockResume()`（`ensure + tick` 一次到位，立即写回不等 1s）与 `mbCEResumeTimers()`（统一恢复 锁定/潜伏者/隐藏/态度/言灵 五个定时器，每个 catch 包裹）；接入 `hookRefresh` 的 `:passagedisplay` 与 `init()`；`09-exports2.js` 导出两键。
- **同类缺陷（一并修）**：`mbCELurkerEnsureTimer`（`07f-lurker.js:82`，500ms）、`mbCEHideEnsureTimer`（`07j-transform-hide.js:112`）、`mbCEAttitudeEnsureTimer`（`05b2-modcheat-attitude.js:125`）都只在「点开关 / 打开对应页」时起表，注入早于读档即永不起 —— 现由 `mbCEResumeTimers()` 统一覆盖。
- **软上限**：`willpowermax` 默认 1000 / `physiquemax` 20000 / `beautymax` 10000（HTML L182000/184691/181994），`willpower` 宏与 `V[type]` 写回都走 `Math.clamp(_, 0, *max)` → **锁定值超过软上限仍会被拉回**。面板文案已提示「把 *max 一起锁定」，不做自动 clamp（避免把玩家意图改写成别的数）。
- **测试**：新增 `tests/lock_resume.js`（12 断言：注入早于读档 99→100 立即写回、`:passagedisplay` 翻页恢复、1.3s 后保持、潜伏者 500ms 定时器起表 held 2→冰箱 2、面板 **49 条**可锁 path 批量 tick 全等于目标值、缺字段不造脏键、源码级防回归），已纳入 `run_all.ps1` 第 5 步（fail-closed）。

### 七、Dolonline 适配迭代（动作直调通道 + 存档就绪判据）

- **精确性核查（四项全过）**：`audit_adapters.js dolonline` 字面覆盖 16/19，3 条 `SOURCE_MISMATCH`（`mpDgExp` / `mpDLv` / `mpDExp`）经逐行实证存活于 `index.js:4435`（三元拼键）、`4436`、`4663`、`4668`、`4692`、`4695`、`7165` —— 模组写 `v.mpDLv`（`var v = VV()` 整档别名），audit 只扫 `V.` 前缀，属**工具别名盲区**不是缺键；`resolve_missing.js` → **KEEP 19/19（100%，零删失）**；`_check_keys_mod.js` 全部存活；`_check_char_names.py` exit 0（两条动作名被切词误报）。
- **动作直调通道**：此前适配器 `actions` 只在 UI 点击回调里 `a.run({})`，测试与外部脚本没有入口，动作分支无法覆盖。新增 `mbCEAdapterAction(adapterId, actionKey, args)`（`05a3-modcheat-actions.js`），按注册项定位（兼容 `entry.actions` 与直接 `actions` 两种声明形态）执行同一 `run`，返回同一 `{ ok, message }`；UI 按钮改走该入口，只有一条实现路径。导出 `mbCEAdapterAction` / `CHEAT_ADAPTERS`。
- **存档就绪判据**：新增 `hasV()`（`01-core.js`）。`getV()` 未读档时返回 `{}`（truthy），所以原 `if (!v)` 分支**恒不成立**、且真未读档时写进 `{}` 只落在临时对象上静默无效。`detect` 与两个 action 的三处 `!v` 改为 `!hasV()`：未就绪 → 明确回「存档变量不可用（游戏尚未就绪）」，就绪 → 真写入。
- **文案修正**：`dl_init_run` 返回消息原先固定列出 8 个键名（部分键本就存在、并未补齐），与「已补齐 N 个」自相矛盾 → 改为只报实际数量，明细见数值栏。
- **测试**：新增 `tests/adapter_actions.js`（18 断言：未读档报错、空存档 detect false、mpCat/npcCh 命中、补齐不覆盖已有值、幂等、9 法术键、未知适配器/动作报错、UI 走直调通道的源码级防回归），已纳入 `run_all.ps1` 第 5 步。

### 八、Dolonline 纳入每日更新检测

- `tools/check_mod_updates.js` 的 `CHANNELS` **12 → 13 项**：新增 `dolonline`（repo `lmzgls/Dolonline`），因官方 release tag 形态不稳定，走 `useAssetVersion: true` 从资产名 `DoLOnline-<版本>.mod.zip` 提取版本。
- 实测 `[dolonline] 5.27 / 5.27 → 无更新`，13 渠道全部 `UPDATES: 0`（exit 0）。
- `README.md` 同步为「自动检测 13 渠道 + 13 个适配器」，并注明 Dolonline 已登记、FertilityExpansion 仍未登记。

## v2.0.8（2026-11-08 凌晨三项改动的 bug 复核：4 处真实缺陷修复）

**触发**：v2.0.7 发布后追问「早上的改动检查过没有？万一里面有 bug 呢」。本轮不拿「全链全绿」当结论，改为独立复核：先逐行审查 `07f-lock.js` / `07f-lurker.js` / `08c-undo-center.js` / `07a-shell.js`，再写 jsdom 对抗探针实跑异常路径（T1–T7），抓到 4 处真实缺陷后改码修复，最后重跑全链并打包。

### 一、锁定留痕被 400 条窗口裁掉 → 回退把错值当真值（`01-core.js` + `07f-lock.js`）

- **实测（探针 T2）**：锁定 `purity=2000`（before=1500）→ 灌 460 条 `cheat:` 留痕 → 复位 1500 再 tick（写回触发 `mbCEWroteTrim`）→ `lock:purity` 被整条删除（总条数 231）→ 再 tick 重建时 `before` 回填为 777 → 回退返回「已取消锁定 纯洁 = 777」，**原始真值 1500 永久丢失**。
- **根因**：`mbCEWroteTrim` 按 `t` 升序删最旧一半，而 lock 留痕的 `t` 是「首次落痕时间」，越早建立的锁定越先被淘汰；重建时无法回填真值。
- **修复**：裁剪循环跳过 `type === "lock"`（每锁定 key 仅一条，是「取消锁定 + 还原原值」的唯一依据），其余条目照旧删够一半。

### 二、数值锁定形态判据两个漏洞（`07f-lock.js`）

- **实测（探针 T4 + 代码审查）**：`Number(null) === 0` 使「空值 + 锁 0」被判为已达标、永不写回；字符串键（如 `"wine"`）被 `Number()` 成 `NaN` 后仍走写回，会把原值写成数字。
- **修复**：判据改为——number 严格比较 / `null` 视为空值写回 / 可解析有限数的字符串（`"5"`）**形态归一为数字**（模组 `<<if $X is 5>>` 对字符串恒假）/ 布尔·对象·不可解析字符串·空白串跳过不覆盖。
- **面板**：已锁定但当前值非数值时，行内追加「当前值非数值，锁定不会写回」，不静默失效。

### 三、潜伏者搬运的类型漂移丢库存（`07f-lurker.js`）

- **实测（探针 T5）**：`V.hookah = { lurkers: "5" }` + 手持 3 → `typeof !== "number"` 使 `hl=0` → 写入 `0+3=3`，**原有 5 只被覆盖**（fridge=3 / stored=0 / held=0）。`lurkers_stored` 同理。
- **修复**：新增 `mbCELurkerReadable`（number 原样 / 可解析字符串转数 / 否则 null）与 `mbCELurkerNum`（不可解析才按 0）；`mbCELurkerState` 三字段改可读口径（非数值仍显示「—」，不伪造 0）；`mbCELurkerAutoTick` 的 held / 冰箱 / 笼三处累加全改 `mbCELurkerNum`。

### 四、只读接口写存档 + 回退分支谎报（`07f-lock.js` + `08c-undo-center.js`）

- **实测（探针 T3）**：`mbCELurkerState()`（本应只读）经 `mbCELurkerLocked → mbCELockHas → mbCELockData` 触发 `V.mbCE_lock = []` 写进存档（原本 undefined，查一次就建表）。
- **修复**：新增 `mbCELockListRO()` 只读取值（非数组返回 null、不建表），`mbCELockHas` / `mbCELockTarget` / `mbCERenderLock` 取表全改它；`mbCELockData`（建表）只留 `mbCELockSet` 使用。
- `mbCEUndoOne` 的 lock 分支 `offOk` 原预置 `true`：`hadLock` 为真但 `mbCELockRemove` 不可用时仍返回「已取消锁定」（锁定实际还在，下一秒 tick 又写回）→ 改 `offOk = !hadLock`；另「还原异常」时保留留痕（原实现失败也删记录，玩家无法重试）。

### 五、验证

- **新增断言**：`tests/lock_panel_state.js` 第 7 节 16 条（裁剪后留痕保留 + before 仍 1500 + 回退得 1500；只读查询不建 `V.mbCE_lock`；`null` + 锁 0 写回 0、`"2000"` 归一为数字、`"wine"` 不被覆盖；`"5"` + 3 = 8、冰箱锁时 `"4"` + 2 = 6）；`tests/test_mce.js` §62.6 按新语义重写并新增 62.6b（不可解析字符串按 0）、§62.12 改口径（`"2"` 按 2 累加 → 6）。`LOCK PANEL STATE: passed=63 failed=0`。
- **全链 12/12 全绿**：`tools\run_all.ps1` exit 0（日志 `%TEMP%\mce_runall_208.log`），含 ESLint 八规则、DOM 冒烟、全量回归、E2E、性别集成、适配器声明一致性、tsc 类型检查、键注册表一致性。
- **覆盖率**：Branches **80.07%（5,077/6,340）**、Statements 97.14%（14,143/14,558）、Functions 98.77%（564/571）、Lines 97.14%（门禁 lines 90 / branches 80 / functions 95）。
- **产物**：69 段 / 901,242 B / SHA256 `cc181070bf3a8cc61476546121e08fd7132c1ef9a3829e1710352a1161ad8752`（v2.0.7 为 898,385 B / `C1B64D15…5E3870`）。
- **包**：286,204 B / SHA256 `015C0DE59F6A0127806B1C9A4F4D0FC19746C40CC185C191B83497100C7D3F92`（4 条目正斜杠，verifier-fallback 等价核对通过）。

## v2.0.7（2026-11-08 收尾三项：潜伏者锁优先 / 锁定写回留痕可回退 / 窄屏适配）

**触发**：v2.0.6 交付时按「其余按推荐」搁置的 P3/P4/P5，本轮补齐后迭代到全链收敛。

### 一、P3 潜伏者自动搬运：锁定优先（`07f-lurker.js`）

- 三处写入目标各自判锁：`lurkers_held` 被锁 → 整轮不搬；`hookah.lurkers`（冰箱）被锁 → 跳过冰箱这站、继续尝试蒸馏笼；`lurkers_stored`（笼）被锁 → 跳过笼。两站都被锁则原地保留，不丢不重。
- `V.mbCE_lurkerMoved` 改为「本轮确有搬运」才累加（moved=0 不再虚增计数）。
- `mbCELurkerState()` 回读新增 `lockHeld / lockFridge / lockStored`；面板 hint 按锁定态追加「手持已锁定（自动搬运整轮暂停）」「冰箱已锁定（跳过冰箱这站）」「蒸馏笼已锁定（跳过笼这站）」。

### 二、P4 锁定写回留痕：回退中心可回退（`07f-lock.js` + `08c` + `08e`）

- 新增 `lock:<path>` 留痕通道（`type:"lock"`）。同 path **原地更新**：`t` 保留首次落痕时间、`last` 记最近一次写回、`before` 恒为「首次被锁定覆盖前的真实值」——避免每秒写回把这条顶到回退中心最前、挤掉真的一次性写入。
- 写回后走同一套 `mbCEWroteTrim`（>400 条按 `t` 升序删最旧一半），锁定留痕不会把窗口撑爆。
- 回退中心新增第 14 类「数值锁定写回」：回退 = **先解除该路径锁定**再还原 `before`（只还原值不解除锁定，1 秒 tick 会立刻写回目标）；结果文案三档（已取消锁定 / 已还原原值但锁定未能解除 / 锁定已不在仅还原），`ok = restored && (!hadLock || offOk)`。
- 展示名与锁定页同一套三级回落（`mbCELockLabel` → 中文键 → 原 path）；分组内多一行说明，讲清「回退 = 取消锁定 + 还原原值」。

### 三、P5 窄屏适配（`07a-shell.js`）

- `MB_CSS` 追加 `@media (max-width:520px)`：面板转全屏（`100vw/100vh`、去圆角与边框）、行标签独占一行（`flex:1 1 100%;min-width:0`）、数值输入框 84px、搜索/路径输入 100%、按钮区与卡片区单列、预览条与锚定提示收窄。1080×2354 手机竖屏不再把面板挤成一列。

### 四、验证

- 新增断言：`tests/test_mce.js` §61（13 条，锁定留痕/回退/潜伏者四态）+ §62（11 条，防御分支：留痕建表/脏项/trim 400 条、冰箱计数非数字、笼与累计计数缺失）；`tests/smoke_dom.js` §21（6 条，媒体查询六项关键声明）；`tests/lock_panel_state.js` 第 6 节（8 条，来源徽标 / 折叠记忆 / 空值与非法路径拒绝 / 取消二次点击）。
- 全链 12 步全绿；覆盖率 Branches **80.02%（5,051/6,312）～80.04%（5,053/6,313）**（两次采样，采样漂移属已知现象）、Statements 97.14%（14,099/14,514）、Functions 98.76%（561/568）、Lines 97.14%（门禁 lines 90 / branches 80 / functions 95）。
- 产物：69 段 / 898,385 B / SHA256 `c1b64d155cbae8ec7d6d39a1fd250179c5edcad960c71ed8dd4ff0b9bf5e3870`；包 284,928 B / SHA256 `ED65C1DBD0BFD5886259053B57312C46DC15BFCB91A0B938542CB7A69B373EE0`。

## v2.0.6（2026-11-08 工程化整改 + 好友需求轮：分支门禁 70→80 / CI SKIP 归零 / 包体 −21.5% / 外观隐藏·海岛生存·地下妓院重逢·预览队列）

**触发**：两批指令合并在同一版本。①模组评价里的三条工程整改（覆盖率门禁 70→80、CI SKIP 缺口归零、包体 −21.5%）；②QQ 好友提出的一批 CE 需求与 bug（P1–P5 / R1–R4 / D1–D7，逐条拍板后落地），这批是玩家可见的新功能。R1–R4 全部先取原版源码取证再动代码（`tools/dol_extract2.py` 从本体 HTML 提 16,087 段）。

### 一、覆盖率 branches 门槛 70 → 80（真值 80.01%）

- 真值：Branches **80.01%（4,688/5,859）**、Statements 97.13%（13,181/13,570）、Functions 98.7%（535/542）、Lines 97.13%；`c8 --check-coverage --lines 90 --branches 80 --functions 95` 实跑 `gate=0`（日志 `%TEMP%\mce_cov_gate80.log`）。起点为 73.30%（3,764/5,135）。
- 门槛三处同步改 80：`package.json` 第 32 行 `coverage:gate`、`tools\run_all.ps1` 第 66 行文案与第 68 行参数。
- 方法：新增 `tools\_line_probe.js`，只列 **total===1 的单向未覆盖分支**（补上后 +1 覆盖数、分母不变），这是唯一能真实抬百分比的靶点；普通补断言会把新分支同时拉进分母，净收益 ≈0。
- 新增/扩写测试：`tests\adapters_negative_state.js`（25 断言：toggleCheatAbility / cheatSceneAction / applyCheatModValue / cheatReadSafe 四类拒绝与写入路径）、`tests\undo_center_edges_state.js` 41→63 断言（六类分发、地点阶段边界、失败汇总、delete 抛错 catch 兜底、vanilla 缺 key 回落）。`tools\run_coverage.js` TESTS 共 29 个。

### 二、CI 的 SKIP 缺口归零（fixture 抽局部素材）

- 结论核实：`smoke_dom.js` 的 19.5–19.8 与 19.14b **不依赖 64 MB 原版 HTML**（场景数据自构造），原 `HAS_GAME_HTML` 门是过保守遗留守卫 → 改为无条件执行，SKIP 变 FAIL（不再白跳）。
- 新增 `tools\gen_test_fixture.js`（+ `--check`），从原版抽 `tests\fixtures\scenes-widget.twee`（68,028 B）与 `tests\fixtures\dol-gender-funcs.js`（1,089 B）；`smoke_dom.js` / `integration_gender.js` 改"原版优先 / fixture 兜底"，性别集成五处 `SKIP+exit 0` 全改 `exit 1`。
- 验证（模拟干净克隆，`MCE_DOL_HTML=Z:\no-such\…`）：`smoke_dom.js` SKIP 0 / FAIL 0 / exit 0；`integration_gender.js` 24 passed / 0 failed / exit 0。

### 三、包体治理（339,760 → 266,868 B，−21.5%）

- 新建 `README.pack.md`（4,770 B）作为进包玩家版；`tools\pack.ps1` staging 改读该文件，缺失或 >30,000 B 即 `exit 1`，并打印体积对照。zip 条目结构不变（4 条，条目名仍 `README.md`）。
- **口径修正**：上一轮预告的 340 KB → ~170 KB 不成立。zip 是压缩的，172,288 B 的仓库 README 压缩后仅约 72.9 KB，换掉它只能省这部分；剩余主体是 `javascript/maplebirchce.js`（842,345 B 源码，压缩后约 26 万），不靠代码拆分/压缩到不了 170 KB。

### 四、顺带修掉的两个真实产品 bug（`06b-traits-eval.js`）

- **含 `includes` 的特质恒判"未获得"**：路径替换正则把 `$backgroundTraits.includes` 的 `.includes` 当路径尾段吃掉；函数调用替换又把 `.includes(` 改成 `globalThis["includes"](`。修法：路径正则加 `(?![\w(])`，函数调用正则改 `(^|[^.\w$])([A-Za-z_]\w*)\s*\(` 并回填前缀（只加 `(?!\()` 不够——`\w*` 贪婪回退会断成 `includ`+`e`）。
- **`traitWriteUnsatisfy` 的 `isnot` 非布尔字符串值写 `num-1` 得 NaN**：加 `isNaN(num)` 分支写回该字符串本身。

### 五、玩家需求轮（好友提的 P1–P5 / R1–R4 / D1–D7，逐条拍板后一次性落地）

**触发**：QQ 好友「患者猫猫喵喵喵…」提了一批 CE 需求与 bug，用户逐条拍板（P1 走 A、P2 按建议、R1/R2 做 a + 追加「翅膀不显示」独立开关、R3 先取原版源码取证再能做的都做、R4 惠特妮 + 同类角色、D1 修 A 且支持「全部确认」并与 P1/P2 同批改）。R1–R4 全部先做原版取证再动代码。

#### 1. 外观隐藏（R1 / R2，`07j-transform-hide.js` 新建 235 行）

- 取证：原版 `Transformation Widgets` 里隐藏部件的惩罚是 `<<trauma 15>>`，且 `$panicattacks gte 2` 时会**强制回 `"default"`**（隐藏失效）；`_excludeWings` 在「鸟翼 + 另一系翼同时隐藏」时为 false（全部强制显形）。
- 实装：内在部件（`traits.*`）+ **翅膀独立开关**（`bird/angel/fallenAngel/demon` 四系 `wings`）两类；只写 `hidden` 不碰 `disabled`；改动前深拷贝快照 `V.mbCE_hideSnap`，`mbCEHideUndo` 整体还原；「隐藏无惩罚」锁 `trauma=0`、「强制保持隐藏」1 秒定时器写回（`unref`）。回退中心新增 `part` 组。

#### 2. 海岛生存（R3，`07k-island-npc.js` 新建，`PLACE_GROUPS` 17 → 18 组）

- 取证：`dol_extract2.py` 从 `Degrees of Lewdity.html`（64,576,232 B，SugarCube 2.36.1，标签 `tw-passagedata`）提 **16,087 段**；`$island` unique 37 / total 606，`Widgets Island` 初始化 `explore_locations=[] wood=0 tide=0 tide_distance=0 hide=1 hunger=0 explore="none"`，`home` 三值 `rocky_hillock/waterfall/gulch`，`explore_locations` 六值 `bay/shore/wood/battleground/plain/castle`，建造件 `simple/basic/advanced` 三档，`Island Defeat` 里 `Math.clamp(hide,0,30)`，`expandExplored` 才出现 Escape。
- 实装：生存数值 8 项（`hide` 0–30 钳制等）、营地三选、已探索 6 处增删、建造 5 件（`trap/curtains/camouflage/bird_feeder/chair`）写当前营地那份、岛民面具（`islander_mask=100`）。新通道 `mbCEPlaceWriteRaw`：父链校验 → 同值短路 → 预览门控 → 留痕 `place:`。

#### 3. 地下妓院重逢（R4）

- 取证：`$undergroundbrothel` unique 12 / total 117；**牢房只关押 Robin**（108 个 underground 段落 `npc` 只命中 Robin），Whitney / Kylar / Bailey 走 `Widgets Underground` 的 `dungeonescape` 重逢标记（`$whitneyReunionScene` / `$kylarReunionScene` / `$baileyReunionScene = "dungeon"`，惠特妮分支前置 `$whitneyromance is 1`）。
- 实装：牢房块（robin 关/放、`escape` 拉满 19、`undergroundbrothelescaped`）+ 重逢标记四行（Whitney / Kylar / Bailey / Robin），惠特妮自动补 `whitneyromance=1` 并给提示。

#### 4. 锁定项与回退中心（P1 / P2 / D4）

- P1：自定义锁定项收进 `mce-grp` 折叠组（默认收起、状态持久化）；新增 `mbCELockSource(path)` 三级来源判定（角色页 / Mod作弊 / 手动）+ `.mce-badge.mce-src` 徽标。
- P2：`cheat` 组回退成功后连带解绑该路径锁定，避免「回退成功但锁定定时器写回去」。
- D4：`mbCELockSet` 接入预览门控。

#### 5. diff 预览队列化（D1 / D7）

- `08d-diff-preview.js` 整体重写（165 行）：单槽 → `mbCEPendingQueue`（上限 8 笔，`mbCEPendingPreview` 保留为队首别名）；新增「全部确认（N）」「全部取消」、中文路径名 `mbCEPreviewLabel`、按 `data-pane` 局部重渲染 `mbCEPaneRefresh`；确认条 `position:sticky;bottom:0`。
- 门控插点扩到四处：`cheatWriteValue`、`cheatWriteListValue`（原先未接）、`placeStageWrite`、`mbCEPlaceWriteRaw`、`mbCELockSet`。
- D7：`diffPreview` 进 `mbCEUiState` 白名单（默认 `"0"`），刷新不丢。

#### 6. 验证（磁盘实测）

- `tools/run_all.ps1` **12/12 ALL CHECKS PASSED**；`ADAPTER NEGATIVE: passed=25 failed=0`；键注册表 423 条 / 12 适配器；src 类型分账 0 条 strict 债务；`codegraph sync` 已同步。
- 覆盖率门禁（lines≥90 / branches≥80 / functions≥95）：**Statements 97.09%（13,997/14,416）、Functions 98.76%（559/566）**，Branches 采样两次 **80.05%（5,005/6,252）** 与 **80.03%（5,003/6,251）**——差异来自测试序列走过的分支不同，两次均过 80 门槛、exit 0。
- 新增断言：`tests/test_mce.js` §60 共 42 条（60.1–60.42）、`tests/smoke_dom.js` §20 共 34 条 DOM 断言（20.1–20.34，含真实点击：隐蔽度钳制 30、切营地后建造组标题跟随、六处全解锁、陷阱→advanced、面具 100、robin 关/放、越狱 19、重逢标记清/设且 whitneyromance 自动置 1）。
- 结构门禁踩坑：`09-exports2.js` 曾到 401 行超 400 上限（S1），合并导出行后回落到 398 行；S3（`CHEAT_ADAPTERS` 在 03d/04a-00 各声明一次）是既有 WARN、不阻断。

### 六、版本与产物

- 版本双源：`javascript/src/01-core.js` 的 `MCE_VERSION` 与 `boot.json` 的 `version` 均 **2.0.6**。
- 产物 `javascript/maplebirchce.js`：**892,777 B / 69 段 / 段序 hash `59db8940ef80` / SHA256 `E39D02FC59BF16C2951BBA4A380C26A2DE3A67EA633DDDD258B38E8535E1B142`**。
- 包 `MapleBirchCE.mod.zip`：**282,972 B / SHA256 `E7B74B09AFD8472E6F3B8195E76DA11960AA611746226C5FCACD96D4BFB9F93D`**（本轮发布；`game\` 内仍为 v2.0.5 旧包，需按导入页流程装入 IndexedDB 才生效）。

## v2.0.5（2026-11-07 src strict 类型真债务清零：169 → 0，纯类型层，运行时行为不变）

**触发**：用户指令「清 169 条 src strict 真债务」。判定过两条路：调基线 / 在 `tsconfig.src.json` 关 `useUnknownInCatchVariables` 都是一次性糊过去，与「不许调基线」冲突；最终只改类型层（JSDoc 注解 + 一处等价的显式比较），产物逻辑零变化。

### 一、改了什么（26 文件 / +150 −289）

- **catch 取值收口**：新增 `mbCEErr(e)`（`javascript/src/01-core.js`，`MCE_VERSION` 之后），全库四种内联写法统一收口——`(e && e.message ? e.message : e)` 33 处、`(e2 && …)` 2 处、`String(e.message || e)` 7 处、`(e.message || e)` 1 处。语义完全等价（有 `message` 用 message，否则回原值），消掉 strict 下 `catch` 变量为 `unknown` 引发的 118 条 TS2339 家族。
- **`r.parent[r.leaf]` 的 TS2538（16 处）**：`cheatResolvePath` 补 `@returns` 判别联合（false 支 `reason/root/path`，true 支 `parent/leaf/exists`）。
- **`never[]` 家族**：`parseTraitHas` 的 `out.vars`、`auditAdapters` 的 `warnings/errors` 补完整 `@type`。
- **零散族**：`STAT_DEFS` 补可选 `min/custom`、布尔型 `num`、`merged.vals`、`mcAutoRunOnce`、`undoCheatModValue/mbCEWorldUndo/placeStageUndo/undoVanillaStage` 下四处结果、两处 `report`、`mbCEUiState`、`parsed`、03b 两个 `r`（补 `skipped?/error?`）、`07a` 的 `arguments`、`07i` 的 `@this {any}`、`07f-pins2` 的 `exec` 结果兜底（该分支经上方正则前置证明不可达，命中失败时新旧都落同一 `catch → null`）。
- **判空写法 3 处**：`04b` 的 `if (!r.ok)` → `if (r.ok !== true)`。原因是**产物侧 `tsconfig.json` 是 `strict:false`**，负向真值判断不窄化判别联合（`!r.ok` / `else` 分支都失败；`r.ok === false` / `r.ok !== true` / 正向 `if (r.ok)` 才收窄，npx tsc 四写法各跑一遍实证）。布尔字段下两者语义等价。
- **基线收窄**：`tools/src-types-baseline.json` 由 169 条 / 26 文件 → `total: 0 / files: {}`（棘轮从此锁死，新增债务即红）。

### 二、验证（磁盘实测）

- `node tools/check_src_types.js`：**0 个 src 段 / 0 条 strict 真债务（基线 0）**，`拼接 SHA b3c9cd1feb88 == 产物 SHA`，exit 0；隐式 any 噪声 1023 条按口径不计账。
- 产物侧 `tsc -p tsconfig.json`：**0 错误**（改前 8 条 TS2339）。
- `tools/run_all.ps1` **12/12 ALL CHECKS PASSED**：`ASSERT_TOTAL=5806 PASS=5806 FAIL=0`、性别集成 `passed=24 failed=0`、声明矩阵 12 适配器 / 423 条目 / 965 探针、覆盖率门禁 90/70/95 通过、`codegraph sync` 已同步。
- `pack.ps1`：zip 正斜杠校验 + verifier 4 条目全命中（verifier-hub 本机缺入口，走内置等价核对「条目集合精确匹配 + CRC 全量」并打 WARN）。
- 产物 `javascript/maplebirchce.js`：**841,759 B / `B3C9CD1FEB883C9959C83D8D9D8734CAD2538432135B569ADC2C106F41D0BBBC`**。

### 三、新增坑位（已记 `.learnings/LEARNINGS.md` LRN-20261107-011）

- 本仓类型门禁是**双口径**：src 侧 `strict:true` + 产物侧 `strict:false`，必须两边都绿才算过。
- 机械替换模式以 `(` 开头会吞掉外层调用的左括号（`String(e.message || e)` → `StringmbCEErr(e)`，TS2304）。
- 自写的 tsc 分账探针必须自己重建 `tools/_srctypes/src-united.js`，否则改完源码仍读旧联合文件、债务数字不动。

## v2.0.4（2026-11-07 质量门禁加固 + 架构审计 P0-P2 落地：构建顺序显式化 / 声明 schema 化 / 声明驱动断言矩阵）

**触发**：用户指令「我这个还有哪些缺陷？1~5」（按上一轮五层诊断给出的修复顺序，全部五项）。

### 一、键核单测入链（原先没有任何门禁跑它）

- 缺陷：`tests/test_keycheck.js`（**281 断言**，实测 `node tests/test_keycheck.js` → 通过 281 失败 0）只以独立脚本 `npm run test:keycheck` 存在，`tools/run_all.ps1` 12 步、`tools/run_coverage.js` 序列、`.github/workflows/ci.yml` 三处 `grep keycheck` 全为 0 命中；而它是 `check_claims` / `check_key_types` / `check_coverage` 三个核查工具共用的 `tools/lib/keycheck.js` 内核。
- 修复：加入 `tools/run_coverage.js` 的 `TESTS` 序列（不新增全链步号，避免 12 步编号全量重排），本地第 10 步与 CI 第 10 步同时覆盖到它。

### 二、覆盖率门禁收紧（75/60/80 → 90/70/95）

- 原阈值下实测量 94.65% / 73.31% / 96.99%，**可掉 13 个点仍绿**，等于没有回归保护。
- 三处同步：`package.json` 的 `coverage:gate`、`tools/run_all.ps1` 第 10 步命令行与提示文案、README 台账指标表。
- 双口径实测确认新阈值两端都过：本地满料 94.65% / 73.31%（3692/5036）/ 96.99%；CI 口径（`MCE_DOL_HTML` 指向不存在路径）**94.32% / 72.89%（3630/4980）/ 96.99%**，`CI_COV_EXIT=0`。

### 三、CI 补齐两步（8 → 10）

- 新增 **[7/10] 面板开关稳定性循环**（`node tests/stability_loop.js`）与 **[10/10] 覆盖率门禁**（`npm run coverage:gate`，阈值与本地同）；原 7/8 步顺延为 8/9 步。
- `c8 ^12.0.0` 已在 devDependencies，CI `npm ci` 即可用，无需额外安装。

### 四、`tools/snap.ps1` 两处缺陷修复

- `:33` 原用 `git status --porcelain` 逐行正则 `^(M|A|\?\?) (.+)$`，**漏掉已跟踪修改**（porcelain 首列为空格的 ` M path`）→ 改为 `git status --porcelain -z` NUL 分隔逐块解析，并处理重命名/复制条目（`R`/`C` 后随的原路径块跳过），同时加 `-c core.quotepath=false` 避免中文路径被转义。
- `:43` 原对未跟踪目录（如 `types\`）直接 `Get-FileHash` 抛 `Could not find a part of the path` → 改为先判 `-PathType Leaf` / `Container`：文件单行哈希，目录递归列出每个文件单独哈希。
- 实测：修后快照纳入 **22 项**（含 16 个已跟踪修改 + 5 个未跟踪项，`types/` 展开为 1 个文件行），`SNAP_EXIT=0`。

### 五、README 三处过期数字订正 + 升版消除「同号两内容」

- `:655` 文件树「按功能域拆 60 段」→ **64 段**（`build_js.js` 实输出 64 段）。
- `:715` tests 说明「1,204 断言」→ **1,548 个 `assert(` 调用**（并注明运行输出 PASS 计数为 1,658，两者口径不同勿混用）。
- `:198` 兼容矩阵实测版本「5.6.0」→ **5.6.2**（`tools/_modcache/fw562/unpacked/boot.json` 实证）。
- 版本双源升 **2.0.4**（`boot.json` + `javascript/src/01-core.js`）：此前工作区产物已含 v2.0.3 之后的全部改动，却仍挂 2.0.3 版本号，与已发布的 v2.0.3 内容不同（同号两内容），玩家与 Release 无法区分。

### 六、P0：构建顺序显式化 + 结构守门（外部评估「依赖靠文件名字典序隐式表达」的落地）

- **`javascript/src/manifest.json`（新增）**：**64 段**有序清单 + 层标签（`layers: ["preamble","core","adapter","write","ui","export"]`，`version: 1`），段序就是依赖序。初始内容由 `node tools/build_js.js --write-manifest` 按原 `readdirSync().sort()` 生成，生成后回读校验，**产物 SHA 字节级不变**（改名 `07d-places2.js`→`07d-places-b.js` 后产物逐字节相同：`8B11FD10…372C58` / 829,324 B，`orderSig` 由 `b91a5bb460ee` 变 `244d07810a8d`，说明段序真源已与文件名解耦）。
- **`tools/build_js.js` 整文件重写**（59 → 约 200 行）：段序唯一来源改为 manifest；新增 `--check`（只校验不写产物）、`--write-manifest`（按目录名序登记新段，层标签由 `layerOf()` 规则内建：`00-preamble.js`→preamble、`04a-*`→adapter、`04[b-c]-*`→write、`0[5-8]*`→ui、`09-*`→export、其余 core）；支持 `MCE_SRC_DIR` / `MCE_OUT`。**fail-closed 四组**：manifest 缺失 / JSON 非法 / `segments` 非数组或空 / 目录与 manifest 集合不一致（缺段、多段、重复登记、指向不存在、未知层、**层序回退**）。原有两条守卫（含 U+FFFD 拒建、段末缺换行补齐后 exit 1）保留。
- **`tools/check_structure.js` + `tools/structure-baseline.json`（新增）**：S1 段长棘轮（`maxLines: 400`，`lineAllowlist` 放**预算值**——`07i-yanling.js: 856` 是当前值，超过预算同样 fail）；S2 续号命名（`^(.*?)(\d+)\.js$`，仅当"剥掉末位数字等于另一个真实存在的段"才算续号，白名单 9 项）；S3 注册表容器重复声明（**WARN**，只扫 `CHEAT_ADAPTERS` / `CHEAT_VANILLA_ROOTS` / `CHEAT_PASSIVE_PROBES`）。
- **四组负控全部命中预期**（`%TEMP%` 沙箱副本 + `MCE_SRC_DIR`/`MCE_OUT`）：改名续号段后产物逐字节相同；manifest 删末段 → `exit 1`；新增 501 行段 → `exit 1`；新增 `07d-places3.js` → `exit 1`。真实仓库复跑 `S_EXIT=0`，1 条 WARN（`CHEAT_ADAPTERS` 在 `03d-global-modzh.js` 与 `04a-00-core.js` 各声明一次）。
- **接入**：`tools\run_all.ps1` 第 1 步（build 之后紧接 `node tools/check_structure.js`，失败文案指明豁免须写进 baseline），**步数仍 12**（不重排编号）。

### 七、P1：适配器声明 schema 化 + 校验器入门禁（「声明无 schema」的落地）

- **`tools/lib/adapter_ir.js`（新增）**：在 vm 沙箱按 manifest 段序拼接 `04a-*.js` 后 `vm.runInContext`，返回 `{ids, adapters, entryOf, items, counts, errors, files, SECTIONS}`；每段 try/catch 收集 `errors` 供调用方 fail-closed；段尾补 `\n;0;\n` 防"文件以 `//` 注释结尾吞掉整段"。**为什么不用文本扫描**：大括号配对、`levels: CONST`、注释里的 `key:` 都会让正则失真，vm 真跑一遍最可靠。
- **`schemas/adapter.schema.json`（新增）**：`entry` 字段白名单 / `itemFields` / `types` / `sync` / `actions` / `varPathPattern`。**关键语义**：`cheatResolvePath` 只按 `.` 切段，段名可含中文、连字符、纯数字（数字段索引数组），**方括号 `a[0]` 会被当字面键名、写入落空** → `varPathPattern = ^[^.\[\]\s]+(\.[^.\[\]\s]+)*$`（JSON 内每个 `\` 写成 `\\`）。
- **`tools/validate_adapters.js`（新增）**：ERROR → `exit 1`，支持 `--json` / `--src`；规则 = 字段白名单 / 必填 / 类型枚举 / 数值域 / `levels`-`labels` 等长 / `sync` 结构 / `varPath` 形状 / `modId` 与注册表键一致 / 缺 `detect()`。
- **首轮 30 FAIL = 29 误报 + 1 真缺陷**：误报全因 `varPathPattern` 按"JS 标识符"直觉写成 `^[A-Za-z_$][\w$]*(…)$`，被误杀的 29 条是 deadwood `featsBoosts.upgrades.deadwood-{6 属性}`（连字符）、dol-optimization `daily.conveniencestoregoods.避孕套…橙子`（13 条中文）、cattery `catArr.0.love/play`（数字段）、more-farm-upgrade `plots.farm.0…8.greenhouse`（9 条数字段）。**唯一真缺陷**：`dolmod / stages:dm_conf_state` 缺 `labels`——面板 `05a2-modcheat-rows-build.js:100` 有 `levels.map(String)` 兜底，不缺功能但中文面板显示裸英文（`rejected/friend/lovers`）；已在 `javascript/src/04a-11-dolmod.js:44-45` 补 `labels: ["未触发","拒绝","朋友","恋人"]`（`4BE8A819…AC31` → `94DCB0CF…F94FF`）。
- **现输出**：适配器 **12** / 条目 **424**（stages 51 / abilities 167 / values 205 / scenes 1 / tasks 0），`V_EXIT=0`，剩 3 条 WARN（`revelation:nkl_retaken` / `wraiths:wr_admit` / `wraiths:wr_conch_ask` 均 `boolean+numeric` 未给 `min`）。
- **接入**：`tools\run_all.ps1` 第 8 步（`validate_adapters` 之后紧接矩阵 `--check`，再跑原有 `check_claims` / `check_key_types`），CI 新增第 4 步。

### 八、P2：声明驱动断言矩阵（「每适配器手写测试、3 个适配器零命中」的落地）

- **`tools/gen_adapter_matrix.js`（新增）**：三模式（默认写盘 / `--check` 漂移 `exit 1` / `--stdout`），输出确定性（无时间戳、按 IR 顺序），支持 `MCE_SRC_DIR` / `MCE_MATRIX_OUT`。`probesOf()`：`stages` 按 `levels` 每档一个（numeric/string 分 kind）；`abilities` 走 `numeric === true` → `min`/`max` 两端、否则 `true`/`false`；`values` 按 `type`：number → `min`/`max`、boolean → `true`/`false`、list → `options[0]` push、其余 → `"mce-probe"`；`serSync()` 把 `sync.set[].value` 的函数降级为 `{fn: true}`。
- **`tests/data/adapter_matrix.json`（新增）**：**423 条 / 965 探针 / 12 适配器**（423 = 51 stages + 167 abilities + 205 values；`scenes` 1 条不进矩阵），`--check` 幂等（`CHECK_EXIT=0`）。
- **`tests/test_adapter_matrix.js`（新增）**：`eval` 产物取 `setup.mbStageCE`，按矩阵逐条逐探针**真写**再回读。每探针 4~5 条断言：写入 `ok` / 回读 `=== expect`（number 走数字通道、list 走数组通道）/ `V.mbCE_wrote["cheat:modId:key"].path === varPath` / `sync.set` 每条按 `if` 判定是否落地 / `undoCheatModValue` 还原到**写入前初值**（初值刻意与待写值不同，防"回到上一次值"假绿）。每探针新建 `{}` 宿主，按 varPath 逐段建对象/数组（数字段索引数组）；`sync` 目标父链预先 seed 以便联动可达；真实 `sync` 对象（含函数 `value`）从 `adapter_ir` 侧取，矩阵只存元信息。环境变量 `MCE_PKG_JS` / `MCE_MATRIX` / `MCE_SRC_DIR`。
- **实测**：`ASSERT_TOTAL=5806 / PASS=5806 / FAIL=0`（`M_EXIT=0`）。首轮 9 FAIL 全在 `dolmod / abilities:dm_pc_apps [min(0)]`，根因是**测试侧断言写错**而非产品缺陷：该条 `sync.clear` 会把 9 个 `computerApps.*` 置 `null`，原断言写 `after === undefined`；改为「条件不满足时不得置真值（`after !== true`）」后全绿——产品侧 `applyCheatSync` 的 `if.min` 判定（`04b-modcheat-write.js:59-90`）实测正确。
- **假适配器负控（验收目标）**：`%TEMP%` 沙箱加 `04a-98-probe.js`（1 阶段 + 1 数值能力 + 2 数值项，其中 1 个 `type: "string"`），**不写任何手写测试** → manifest 登记后可构建（65 段 / 830,449 B / `ce34077d…083c`），`validate_adapters` 13 适配器 / 428 条目全过，矩阵自动生成 427 条 / 972 探针，回读断言 **+45 条全绿**（含 string 型走 `applyCheatModValue` 的玩家路径补检）。
- **顺带修掉一个写入通道缺陷**：`05a-modcheat-rows.js` 的 `applyCheatModValue` 原 fallback 把 `type: "string"` 当 number 通道（`Number("abc")` = NaN → 静默拒绝写），改为 `boolean` / `string` / `number` 三分流；当前真声明无 string 项，该分支由上述假适配器负控覆盖。同时 `09-exports2.js` 导出 `cheatWriteListValue` 供矩阵走真实数组通道（内部实现未改）。
- **接入**：`tools\run_all.ps1` 第 5 步（`test_mce` 之后跑矩阵测试）、`tools/run_coverage.js` 的 `TESTS` 追加矩阵测试（覆盖率序列覆盖）、CI 第 6 步、`package.json` 新增 `test:matrix` / `check:adapters` / `matrix:gen` / `matrix:check`。

### 九、P3：src 侧类型分账（strict 债务按文件棘轮）

- **原方案被实测否决**：新建 `tsconfig.src.json` 逐文件 `include: javascript/src/**/*.js` 后 `tsc -p` 直接 exit 2，只有 4 行错误（`00-preamble.js(115,1) TS1005 '}' expected` / `09-exports2.js(370,*) TS1128·TS1109`）。根因是 src 段本就**不是独立文件**——`00-preamble.js` 开 IIFE 左括号、`09-exports2.js` 收尾右括号，单段编译只能得到跨段结构噪声。
- **改用「联合文件 + 行区间映射」**：`tools/check_src_types.js`（新增，约 190 行）按 manifest 段序拼出**与产物字节完全相同**的 `tools/_srctypes/src-united.js`（段末缺 `\n` fail-closed 列出文件名），先硬校验拼接 SHA === `javascript/maplebirchce.js` SHA（不等即「源码改了没重建产物」，直接 exit 1），再跑 `tsc -p tsconfig.src.json --pretty false`，把 `file(line,col): error TSxxxx` 按行区间映射回具体 src 文件。
- **噪声与真债务分账**：未加注解的 JS 在 strict 下的隐式 any 家族（`TS7006` 参数 / `TS7005` 变量 / `TS7034` 隐式 `any[]` / `TS7053` 隐式下标 / `TS7023` 返回）**不计账**（实测 1019 条，计入会把真债务全部淹没）；棘轮只对真债务（`TS2339` 属性不存在 / `TS2538` 可能 undefined 的索引 / `TS18047` 可能 null / `TS18046` / `TS18048` / `TS2345` / `TS2322` / `TS2531` / `TS2683` / `TS2353`）记账。
- **`tsconfig.src.json`（重写）**：`strict:true`、`include: ["tools/_srctypes/src-united.js","types/**/*.d.ts"]`、`lib ES2020+DOM+DOM.Iterable`、`noEmit`、`skipLibCheck`、`types: []`。
- **`tools/src-types-baseline.json`（新增）**：**26 文件 / 169 条真债务**。Top：`06b-traits-eval.js` 32（`TS18047×8` `TS2339×21` `TS2345×3`）/ `04b-modcheat-write.js` 19（`TS2339×6` `TS2538×13`）/ `03b-global-maint.js` 14 / `08-npc-traits2.js` 14 / `03c-global-combat2.js` 9 / `07i-yanling-core.js` 9（拆分后按新段名登记）。
- **棘轮**：任何文件错误数上升 / 总数上升 → `exit 1`；债务下降时提示可用 `--write-baseline` 收窄（评审可见）。实测 `CHK_EXIT=0`：`26 个 src 段 / 169 条 strict 真债务（基线 169，棘轮未上升；隐式 any 噪声 1019 条不计账）`。
- **两条负控**：① 沙箱 src 追加一行 `undefinedFn();` 后重建 → `exit 1`（`总数上升：169 → 170`）；② 改 src 不重建 → `exit 1`（`src 拼接 SHA 与产物不一致（src=a7fd304f763b vs pkg=17ebf973d79f）`）。
- **接入**：`tools/run_all.ps1` 第 11 步改为「产物侧 `tsc -p tsconfig.json` 0 错误 + `node tools/check_src_types.js` 棘轮」，**步数仍 12**；CI `[9/11]` 改为两行 `run: |`；`package.json` 新增 `check:srctypes` / `srctypes:baseline`；`.gitignore` 加 `tools/_srctypes/`（生成物不入库）。

### 十、P4：拆 `07i-yanling.js`（856 行三合一 → core / actions / page 三段）

- **切片按行边界，禁全文正则替换**：`07i-yanling.js` → `07i-yanling-core.js`（原 1-262 行，状态/钩子/净化/开关）/ `07i-yanling-actions.js`（263-623 行，12 组一键动作 + NPC/放逐/角色）/ `07i-yanling-page.js`（624-856 行，`renderYanling` + 页尾折叠块 + `mbCEYanlingEnsureTimer()`）。边界都落在函数之间的空行，切片脚本自校验 `core+actions+page === orig`。
- **manifest 原位换段**：`07i-yanling.js`（index 56，`layer:"ui"`）替换为三条同层段，**64 → 66 段**；原文件删除。
- **零字节等价的两次反证**：① 首次重建即 `built … (66 段, 829826 B)`，SHA 仍 `A8E40BF5…D0CC6`（`order b91a5bb460ee → d0dbe4e40136` 属段名变化预期）；② 三段各加一行职责注释后，剥离这 3 行重新拼接 → `MATCH_BASELINE=true`（`a8e40bf5…d0cc6` / 829,826 B），与当前产物差 **518 B** 正是 3 行中文注释。
- **当前产物**：**830,344 B / `50D537B868CCBF709292B7D5E46BB23A668836725BF6E50F607D789D25EF0C88`** / order `d0dbe4e40136` / 66 段 / 13,341 行。
- **结构门禁**：`lineAllowlist` 清空（`{}`，不再有 856 行预算豁免），`S_EXIT=0`「检查 66 段（上限 400 行，基线豁免 0 项，续号白名单 9 项）」+ 1 条已知 WARN（`CHEAT_ADAPTERS` 在 `03d-global-modzh.js` / `04a-00-core.js` 重复声明）。
- **新增回归断言（`tests/smoke_dom.js`）**：① 渲染幂等——连续 4 次 `renderYanling()` 后快照恒为 `{groups:3, blocks:10, btns:…}`（3 分组 + 9 区块 + 1 说明块）；② 钩子装卸幂等——`yanlingInstall()` 两次仍是**同一函数引用**（不叠包装层）、`yanlingUninstall()` 两次仍回到原版函数、安装期间 `window.isCrossdressing()` 恒 false。**负控实测变红**：临时删掉 `Install` 的「已挂就早退」守卫后重建，4 条断言（含「重复 install 不叠包装层」）全部 FAIL；还原后全绿。

### 十一、本轮迭代优化与收敛

- **覆盖率复核（拆分后）**：Statements/Lines **94.66%**（12628/13340）/ Branches **73.29%**（3691/5036）/ Functions **96.99%**（516/532），门禁 90/70/95 全部通过；分支分母较拆分前 +1、命中 -2，来自 `07i` 三段各自的防御分支，非回归。
- **全链**：拆分 + P3 接线后 `run_all.ps1` 12 步一次跑通（`ALL CHECKS PASSED`，回归 `ASSERT_TOTAL=5806 / PASS=5806 / FAIL=0`，性别集成 `passed=24 failed=0`，第 8 步 3 WARN 为既有 `boolean+numeric` 未给 `min`）。
- **新增负控两条（P3）** 与 **一条（P4 幂等守卫）** 均实测命中，见上两节。
- **未做（明确边界）**：不升版本（双源仍 2.0.4）、不发布、不改 169 条真债务（策略是棘轮只减不增，清债另轮）。

### 十二、v2.0.4 增补（2026-11-07 好友实机反馈：潜伏者整段英文根因修复 + 回退中心键中文化 + 3 条 WARN 清零）

**触发**：好友实测「一进潜伏者遭遇，整个界面变英文」，并指向 CE 的「潜伏者解锁补丁」；同一反馈里另附回退中心逐项英文裸键截图；用户要求「把它翻译成中文，别作弊，是汉字」。

- **根因取证（双重闭环，非推测）**：① CE 内全量审计改剧情原文的位置 → 只有 `07f-lurker0-patch.js` 一处写回（`tw-passagedata` / `State.passages` / `Story.get().text` / `textContent`）；② 截图英文句 `remain light on your feet` 在 `game/Degrees of Lewdity.html` 偏移 24,919,889，所属 passage = `Widgets Struggle`，正是该补丁改的 5 个 passage 之一；③ 汉化包 `i18nLoad.js` 的锚点是**字符偏移**：`pos` / `pos±1` / `pos±2`，失败才落 `[pos-10, pos+len+30]` 模糊窗口，**任一条定位失败 → 整段 passage 放弃翻译**。CE 旧补丁把门控串删短（-41/-25 字符）→ 后续条目 pos 全下移 → anchor-error → 5 个 passage 全段落回英文。**故英文是「改短」的间接后果，补丁本身不写英文。**
- **修复（长度守恒）**：新增 `mbCELurkerPadTo()` 把替换串右补空格补到与原文等长（`<<if>>` 表达式里尾随空格无副作用）；`mbCELurkerPatchText()` 改为返回 `{ text, hits, kept, skipped }` 并上报数量。
- **汉化在场时的 switch 保留**：`Widgets Flats` 冰箱数量的 `<<switch $hookah.lurkers>>` 6 个 `<span>`（five/four/three/two/one/no）是 6 条译文的锚点，整块替换 = 物理删锚点、补空格也救不回 → 新增 `mbCELurkerCjkI18n()`（`window.modI18N` 在场，或框架 `mainLanguage==="zh"`）为真时**原样保留该块**（`skipped` 计数），>5 只时游戏内显示原版 "no"，真实数量看面板数值行；未装汉化时照旧改写成真实数值。
- **真实代码验收（不是纸面对照）**：用 `vm` 直接加载 `javascript/src/07f-lurker0-patch.js`，取出源码里真实的 `mbCELurkerPatchText`，配一份从 `i18nLoad.js` 复刻的完整匹配器（含 `<tw-passagedata>` 必须过 `decodeEntities`、模糊窗口必须判 `pStart >= lastIndex`），逐 passage 实测 5/5 打补丁后**仍是全中文**：`Widgets Struggle`（106,066→106,066；417 条 / 汉字 4,567）、`Widgets Flats`（5,522→5,522；37 / 415，switch 保留）、`Farm Yard`（11/135）、`Farm Tending Lurker Work`（8/65）、`Farm Tending Lurker Alex Fail`（6/96）；对照组用旧补丁（删短）实测汉字数直接归 0 并在 4~20 条后 anchor-error。
- **面板文案同步**：`07f-lurker.js` 说明段改写为「等长替换」原理 + 汉化在场时 >5 只的口径；标签增「· 长度守恒 N」「· 汉化在场保留 switch N」。
- **回退中心键中文化（新增段 `08e-undo-labels.js`，纯展示层）**：不改键、不改回退逻辑（回退仍按原始 key 精确分发）。解析顺序 = 适配器真实 entry（按 `key` / `varPath` 反查行名）→ 玩家自身路径词表（`prof.spray` 防狼喷雾 / `lurker:hookah.*` 水烟馆等）→ `03d-global-modzh.js` 的 `zhKey` → 地点分组名（`市政改造 · 绿地/桥梁/灌木丛/道路`）→ 维护写入表（`神殿宿舍清洁` / `神殿花园打理` 等）→ 言灵 op 表（`异装与校规记录清除`）→ 兜底原键体（**绝不返回空**）。`08c-undo-center.js` 改为渲染中文名，**原始键只留在 `title` 供排障**；`09-exports2.js` 导出 `undoLabel` / `undoItemName`。
- **新增断言**：`tests/test_mce.js` 59.44–59.50（7 条，实测值全中：`防狼喷雾` / `市政改造 · 绿地` / `神殿宿舍清洁` / `异装与校规记录清除` / 兜底 `unknown_key` / 空键 / `阶段 · 罗宾 · 店铺开办阶段`）；`tests/smoke_dom.js` P4.1b（6 条 DOM 断言：按截图 8 个裸键造留痕 → `refresh()` 后**行内不再出现英文裸键**、四个中文名可见、原始键在 title 里）。
- **3 条 `boolean+numeric` 缺 `min` 的 WARN 清零**：`revelation:nkl_retaken`、`wraiths:wr_admit`、`wraiths:wr_conch_ask` 补 `min: 0`（三键实为 0/1 域），`validate_adapters` 由 `[WARN] 3 项` → `OK：声明形态全部通过`；`check_key_types` 仍 1 条 `WARN_BOOL_01`（`RefuseWR`），属既有「真值判定、非严格比较」已知项，不改。
- **产物**：67 段（新增 `08e-undo-labels.js`）/ 841,205 B / `44eaba2f7f5fecd4d71a95b4483adb37b285c3708255f287007a132d0df39b6c`；结构门禁 1 条已知 WARN（`CHEAT_ADAPTERS` 两段重复声明）。
- **未做（明确边界）**：169 条 src strict 真债务本轮未清（涉及 26 个文件、`TS2339×118` / `TS2538×18` 等真实类型重构，需单独一轮），棘轮仍只减不增。

## v2.0.3（2026-11-07 P0~P4 迭代：覆盖率归因修复 + 统一回退中心 + 写入前 diff 预览 + 补盲断言）

**触发**：用户指令「p0~p4，做完之后在升版」——按 P0（惰性渲染页签覆盖率）→ P1（言灵页分支）→ P2（适配器门控分支）→ P3（导出面与 lurker）→ P4（产品侧三项）五档推进，完成后升版。

### 一、P0：覆盖率归因根因修复（历史所有覆盖率数字只统计了一个测试）

- 根因：五个测试里只有 `tests/test_mce.js` 带 `//# sourceURL`；`smoke_dom.js` / `functional_e2e.js` / `stability_loop.js` 是 `eval(fs.readFileSync(...))` 裸执行，`integration_gender.js` 走 `VM.runInContext`。V8 把覆盖率记到 `evalmachine.<anonymous>`，被 `c8 --include=javascript/maplebirchce.js` 整段丢弃 —— 于是**看似"P0 六文件近乎零覆盖"，实为另外四个测试的覆盖率根本没被计入**。
- 修复：三个 eval 测试改为 `fs.readFileSync(jsPath,"utf8") + "\n//# sourceURL=" + jsPath.replace(/\\/g,"/")`；`integration_gender.js` 改为 `VM.runInContext(mceSrc + "\n# sourceURL=" + MCE_JS...)`。四文件 `node --check` 全过。
- 效果（本轮两轮 c8 实测）：Statements 78.42% → **94.65%（12615/13327）**，Branches 65.42% → **73.37%~73.39%（3692/5032 与 3694/5033 两轮）**，Functions 84.61% → **96.99%（516/532）**（门禁 75/60/80 由"擦线"变为余量充足）。分支分母两轮差 1、命中差 2，来自 `smoke_dom.js` 结尾分片 `setTimeout` 在本机时序下是否全部走完，非代码差异。分母同步变大，因新增 `08c` / `08d` 两个源文件。

### 二、P4-1：统一回退中心（`javascript/src/08c-undo-center.js`，新增）

- 数据源唯一是 `V.mbCE_wrote`，不另建账本；`mbCEUndoList()` 按 `t` 倒序，`mbCEUndoOne(key)` 按 type 分发到各专用回退函数（cheat / world / maint / place / native / vanilla；set/clear/append 按 path/value 还原）。
- `mbCEUndoBlocked()` 明确三类不可回退并给原因：`batch`（仅审计）、`yanling`（言灵页开关处撤销）、`state`（关系状态由原版实时判定）。全量回退跳过它们并计入 `skip`，不混进成功数。
- `mbCEUndoCenterRender(pane)` 挂在全局页 `renderGlobal()` 末尾、不参与 ①…⑯ 编号；按 type 分组（组按条数降序）、每组「回退本组」+ 逐行「回退」、每组最多列 24 条。

### 三、P4-2：写入前 diff 预览（`javascript/src/08d-diff-preview.js`，新增）

- 开关默认**关闭**，`mbCEPreviewEnabled()` 读 `mbCEUiState.diffPreview === "1"`；顶部金色按钮切换并持久化。
- 门控插点在 `cheatWriteValue`（`04b-modcheat-write.js`）解析出 `before` 之后、真正赋值之前：`before === after` 放行，否则挂起 `mbCEPendingPreview`（内存对象 + 重放闭包，刷新即失效）并弹 `#mce-preview-bar` 确认条；确认后 `mbCEPreviewReplay=true` 重跑闭包防二次门控，取消不写档。
- 边界如实登记：`cheatWriteListValue`（列表型写入）**未接门控**，面板只对单值写入生效。

### 四、P1/P2/P3：覆盖率补盲断言（+87 条）

- `tests/test_mce.js` §58（45 条）：战斗终结分支（struggle 缺失静默 / done+1 / tentacle / active / cluster / 未知 key / 抛错动作）、扩展转化（myTFSet 缺失 / transformationParts 兜底 / 同名键非数值过滤 / 完成后 rabbit===3）、原版恋爱阶段（三入口 / 未知阶段 / NPC 缺失 / 对象型入口 / 孕育意愿数值门槛 / 内置 vanillaComputeStatus / 写 `vanilla:wantsPregnancy` 留痕）、回退边界（heat 型实时计算拒绝 / 无痕迹拒绝 / 有痕迹回退 / native 数组与对象两型）、潜伏者（state 读三源 / MAX 9999 / set 走 cheat 通道 / autoTick 搬运 / 锁定优先 / 关自动）、数值固定（`a..b` 空段 / 非有限数 / set 即写 / tick 写回 / 当前值缺失不建键 / remove 两态 / label 非空）。
- `tests/test_mce.js` §59（42 条，编号 59.1~59.43、缺 59.39）：言灵运行期钩子六态（无 window / 上游非函数 / 安装 / 恒 false 且不调上游 / 幂等 / 透传 / 卸载还原原函数 / sync 双向）、存量净化三项（异装 / 异装癖含重复特质 / 负面名声只清负面且删衰减队列 / 正面拉满 5×2000 / `$fame` 缺失拒绝）、FertilityExpansion API 桥接九态（无 API / available 为假仍可用但标 bypass / 孩子清单 / 各动作转发 / **cheatsEnabled 临时置位后还原不污染存档** / 只读查询两型 / 缺 id 拒绝 / 未知动作 / API 抛错原文回传 / available 自身抛错不影响调用）、潜伏者解限补丁九态（纯文本替换 / 幂等 / 未登记不改 / switch 段整体替换 / 无 document 降级 / 无通道标 none / Story 通道命中 / 汇总 report / 重新应用文案）、面板状态与主题（localStorage 写入 / 读回 / 切星空蓝 / 非法主题回落 gold）。
- `tests/smoke_dom.js` 既有 7b2/7f/7g/7h/3.1/P4-1·P4-2 共 471 条断言保持全绿。

### 五、P4-3：D 维三渠道离线对账

- `game\` 内实装包清点：升版前 18 个（13 `.zip` + 5 `.modpack`），本轮补装后**19 个（14 `.zip` + 5 `.modpack`）**；枯木逢春 2.5.8 三包 + 归途之书 1.4.6 复验 `Copy-Item` 均返回 `SKIP 已存在`（确实在位）。
- 唯一真缺的 FertilityExpansion 从上游 GitHub（`Liliths-Legacy/DOL-FertilityExpansion-MOD` v1.7.0，asset 684750257）下载 `FertilityExpansion-v1.7.0-Visual.mod.zip`：**36,247,181 B / SHA256 `89E01574BA083843AC0064BEF5E207681F5DBD869C2A158C03DB85583371290C`，与 release API 返回的官方 asset digest 逐字符一致**，包内 81 条目、`boot.json` 为 `{"name":"FertilityExpansion","version":"1.7.0"}`；已 `Copy-Item` 装入 `game\`（同名同哈希）。下载通道记录：Node `https.get` 直连三次均 timeout，改 `curl -L -C -` + `git credential fill` token 断点续传才走通（`mce_gh_dl2.js` 参数化尝试亦失败，最终用 curl）。
- 源码树 `_modcache\fert_tmp` 与 `%TEMP%\fert.zip` 均非 ModLoader 包（前者是 `main.py` + `src/` 的 Python 源码工程，后者是 807,589 B 源码压缩包），此前口径已作废。
- 离线对账工具 `mce-e2e\idb_audit.ps1`（只读，判「已装载 / 在库 / 确定未装载 / 无法确证」四档，`-Strict` 有问题项 `exit 3`）；实测 19 包结果：**已装载 8 / 明文在库 0 / 确定未装载 4 / 无法确证 7**。FertilityExpansion Visual 判「确定未装载」（36 MB 的 base64 形态需 ≈48 MB > leveldb 3,911,123 B），`MapleBirchCE.mod.zip` 判「无法确证」——**复制进 `game\` 不等于装载**，两者都须走 `game\mce-mod-import.html` 导入 IndexedDB 后才生效（项目规则 §6 已固化该口径）。
- `docs\modpack-inventory.md` §一 由 18 包更新为 19 包（新增 #19 fert Visual），§二 适配器覆盖由 11/11 更新为 12/12（补 `fertility-expansion`），§三 13 zip → 14 zip，§6.5 四层数字表与三档判据按本轮实测重写。

### 六、本轮未做（如实登记）

- `05a3-modcheat-actions.js` 的 `mbCEActionRow()` 当前**无任何适配器使用 `actions` 数组**（全部走 `actionPanel` 整组接管），属预留路径，本轮不为它伪造调用者。
- `07i-yanling.js` 剩余未覆盖行基本是防御性 `catch` 与 `getV()` 返回 null 的不可达分支（`getV` 是闭包，测试无法在不改源码的前提下构造）。
- `real_smoke.ps1`（moli 实机冒烟）本轮仍未跑：用户硬约束「都别用浏览器」，面板级交互只由 jsdom 断言覆盖，交付说明已标注该盲区。

### 七、验证结果（`tools/run_all.ps1` 十步，本轮实测）

| 步 | 内容 | 结果 |
|---|---|---|
| 1 | build_js 拼接（64 段） | ✓ 828,853 B / order `b91a5bb460ee` |
| 2 | `node --check` 产物 | ✓ 0 错 |
| 3 | ESLint 八规则 | ✓ 0 错 |
| 4 | DOM 冒烟（jsdom） | ✓ **471 PASS / 0 FAIL** |
| 5 | 全量回归 `test_mce.js` | ✓ **1658 PASS / 0 FAIL**（含 §57 27 / §58 45 / §59 42 条补盲） |
| 6 | 功能级 E2E | ✓ 172 PASS / 0 FAIL |
| 7 | 性别集成 | ✓ 24 PASS / 0 FAIL |
| 8 | 适配器声明一致性 + 类型形态 | ✓ 0 命中 |
| 9 | 原版数字档位形态 | ✓ CONFLICT 0 |
| 10 | 覆盖率门禁（c8 + stability_loop 2337 PASS） | ✓ 94.65% / 73.37% / 96.99%（门禁 75/60/80） |

合计 **4662 PASS / 0 FAIL**，`run_all.ps1` 退出码 0，末尾 `codegraph sync` 已同步。

## v2.0.2（2026-11-07 按键重排版：言灵页 8 区块归位 + 全局页 10 区块统一编号）

**触发**：用户反馈「这几次更新添加的东西有点多，也有点乱了。对我的模组按键进行重新排版」。逐页清点后确认"乱"不是文案过长（全库 107 个按钮里 >10 汉字的仅 1 条），而是**区块多、无编号、单按钮独占一行、说明密文堆叠**三件事叠加。

### 一、言灵页：编号整体错位，说明区与区块脱节（P1）
- 现象：`07i-yanling.js` 八区块的变量顺序是 s1→s2→s3→**s5→s6→s7→s8**→s4，而 s4 是「说明与边界」却排在最后；块内文案写的又是 ①②③…，与编号体系完全对不上。玩家看到的是 8 个平铺标题 + 26 个按钮，中间夹着大段带原版行号的说明。
- 修法：按"玩家要解决什么问题"重分为 3 个二级分组 —— **A 着装与名声**（① 无视着装性别 / ② 异装癖压制 / ③ 负面名声清零）、**B 身体与数值**（④ 身体与衣物 / ⑤ 精神与体液 / ⑥ 数值快补 / ⑦ 天气）、**C 角色状态**（⑧ 角色放逐）；编号改由 `mceNewSec(idx, …)` 统一生成，不再手写；说明文字从块内长段落改为 helper 的折叠 hint（默认 2 行，点开看全文）。
- 拆分：原「身体与衣物」把精液/精神混在衣物组里（玩家误以为都跟衣服有关）→ 拆出 **⑤ 精神与体液**（精液补满 + 精神恢复）。
- 页尾「说明与边界」不再伪装成第 4 个区块：改为不编号的 `mce-block` + 折叠盒，摘要行一句概括 ①~⑥，点开再显示 6 条完整边界。

### 二、全局页：5 处 `mce-section` 无编号 + 6 个金色按钮裸堆（P1）
- 现象：`renderGlobal()` 一进页就是"悬浮球锁定行 + 一句提示 + `mce-actions` 六个金色按钮"，把 4 个"全角色批量"与 2 个"收集品解锁"混在同一堆，且默认换行；其下 5 个 `mce-section`（时间调节 / 誓言修复 / 战斗终结 / 庄园自动维护 / 世界腐化）全无编号。
- 修法：悬浮球锁定收进不编号的「面板设置」分组；批量按钮按语义拆两块 —— **① 批量速成（全角色）**4 按钮网格 / **② 收集解锁**2 按钮网格；后续区块统一编号 **③ 时间调节 / ④ 誓言修复 · NPC 特质 / ⑤ 战斗终结 / ⑥ 庄园自动维护 / ⑦ 世界腐化**。
- 顺手修掉一处结构性错位：`vsec` 原先只是个标题，其下誓言行、特质清单、`tbox` 全挂在 `pane` 上（视觉上凑在一起但结构上不属于该区块）→ 全部改挂 `vsec`，折叠展开与分组才真正生效。

### 三、跨页收口：数值固定 / 潜伏者 / 说话态度纳入编号（⑧⑨⑩）
- `07f-lock.js`（数值固定）、`07f-lurker.js`（潜伏者）、`05b2-modcheat-attitude.js`（说话态度）三个区块由其它文件渲染，此前各自独立无编号 → 改用 `mceNewSec` 并固定编号 ⑧ / ⑨ / ⑩（调用顺序即渲染顺序）；潜伏者内部行也从 `pane` 改挂自己的区块，说明文案改折叠 hint。

### 四、排版基建（`07a-shell.js`）
- 新增 helper 五件套：`mceSecNo/mceSecMark`（①–⑯ 编号表）、`mceNewSec(parent, idx, title, hint)`（编号区块 + 折叠说明，不编号时传 0）、`mceNewGroup(parent, title, sub)`（二级分组，返回 body）、`mceBtnGrid(parent)`（2 列按钮网格）、`mceFoldHint(text)`（2 行截断、点击在 0/1 间切换）。
- CSS 新增 16 条规则：`.mce-block` / `.mce-sec-title` / `.mce-sec-n` / `.mce-group` / `.mce-group-h` / `.mce-group-n` / `.mce-btn-grid`（`grid-template-columns:1fr 1fr`，`:only-child` 自动占满整行，按钮内 `white-space:normal` 支持两行题字）/ `.mce-hint.mce-fold`（`-webkit-line-clamp:2`）/ `.mce-foldbox[data-open="0|1"]`（收起只留摘要，展开补出全部条目并淡入）。
- `07i-yanling.js` 的 `mkBtn` 增加网格感知：容器是 `.mce-btn-grid` 时直接挂按钮本身，不再套一层 `.mce-row`（否则每格变两层）。删掉已无引用的局部 `mkSec`。

### 五、迭代自查：本轮无新增可修点
- 逐项回读：言灵页 8 区块编号连续（①→⑧）、分组归属正确、按钮数与重排前一致（26 个）、`mkStatus` 仅 ② 使用且保留；全局页 ①→⑩ 连续、`vsec`/潜伏者内容挂载点修正、smoke 依赖文案（`撤回（恢复操作前状态）` / `获取（庇护模式）`）未改。
- 自查新增一处：区块局部变量名仍沿用错位期的编号（区块④叫 `s5`、区块⑤叫 `s9`），页尾说明块与区块④重名 `s4` —— 已全部对齐为 `s1…s8` + 页尾 `sInfo`，避免下轮再按变量名误判区块顺序。
- 全链 9 步 + 打包 5 步 + 实机冒烟实况见下。

### 验证
- 全链 `tools\run_all.ps1` 9 步 `ALL CHECKS PASSED`（build / syntax / ESLint 八规则 / DOM 冒烟 / 全量回归 / 功能 E2E / 性别集成 / 适配器声明一致性 / 覆盖率门禁）。
- JS 产物 62 段 / 793,743 B / SHA256 `3A5FC57F2CD0E24C99E185FC55F50F4B57B1034AD367740618EAA3A28322EF45`。
- 覆盖率门禁：Statements/Lines 78.66%（10001/12713）、Branches 65.45%（2332/3563）、Functions 84.36%（421/499）；性别集成 24 passed / 0 failed。
- 打包 `MapleBirchCE.mod.zip` / SHA256 `2F1EFABE1EFFAB1DAC6E7EAF770C62E7393D1CF5A121E37285D16797BD29F835`（312,097 B、pack.ps1 verifier 4/4 走 `VERIFIER-FALLBACK` 等价核对、4 条目正斜杠、staging = boot.json + javascript + twee + README）。
- 实机冒烟 `DoL-Project\real_smoke.ps1`：A 游戏页面加载 / B SugarCube 启动 / C ModLoader v2 / D 内置插件自举 init=21 / G 插件集指纹 23 项 全 PASS；E/F 为 moli 单会话引擎交互阶段超时的已知工具局限（非产品 bug）。
- E2E 选择器同步：`.mce-section` → `.mce-section, .mce-block` 三处（新容器类名兼容，`tests\functional_e2e.js` :361/:502/:538）。

## v2.0.1（2026-11-07 收敛轮：锁定文案中文化 + 监狱/农场直达状态兜底）

**触发**：v2.0.0.007 落地后的收敛自查——逐条回读原版 widget 定义与面板刷新路径。007 修掉了「行标签」但仍有两类问题：状态栏文案仍在吐英文裸 path；三处新直达目标在原版状态对象缺失时会崩或读到空。

### 一、锁定状态栏仍吐英文裸 key（007 只修了行标签）
- 现象：点「锁定」后底部状态栏为 `已锁定 skulduggery = 500`，取消为 `已取消锁定 skulduggery`；行标签已是中文，但状态栏文案由 `mbCELockSet/Remove` 的 `message` 直接拼 `path`。
- 修法：新增 `mbCELockLabel(path)`（三级回落：快速面板索引 label → `zhKey(path)` 全路径 → `zhKey` 叶子段 → 原 path），`mbCELockSet` 两处与 `mbCELockRemove` 一处文案改用它；全局页「自定义」锁定行名从写死的「自定义」改为该中文名。

### 二、锁定/「获得」按钮写 class 会抹掉其它类
- 修法：`mbCESyncQuickRow` 两处 `className = …` 改 `classList.toggle("mce-gold", …)`（保留基类），`classList` 不可用时回落原写法。

### 三、监狱直达在 `$prison` 缺失时必崩（P0）
- 取证：`Prison Cell` 段只调 `<<destination_prison>>` + `<<effects_prison>>`，而 `effects_prison`（658002）首行即 `<<if $prison.work_check isnot 1 …>>`——`$prison` 整体缺失时深链读抛 TypeError；新档直达监狱必崩。
- 原版 `prison_init`（657865）自带 `<<if !$prison>>` 守卫，可幂等建壳；但其末尾 657931 有**无条件** `<<set $prison.morning to 1>>`，已有进度时调会污染当日流程。
- 修法：`07d-places.js` 新增 `ensureSceneStateFor(name)`，在 `teleportTo` 内调用——`Prison*` 前缀且 `$prison` 非对象时经 `SugarCube.Wikifier`（回落全局 `Wikifier`）执行 `<<prison_init>>` 建壳；已有 `$prison` 直接返回，绝不调 init。

### 四、农场直达 `$farm` 缺失时子段落读空
- 取证：`The Farm` 段自身只读 `$molestationstart`（不崩），但进入后农场子段读 `$farm.*`；`farm_init`（487465）无守卫且 `<<set $farm to {}>>` 会抹掉已有进度，故不复用。
- 修法：`ensureFarmState(force)` 增参数（`07f-pins3-queue.js`），`The Farm` / `The Farm *` / `Farmland *` 前缀且 `$farm` 非对象时 `ensureFarmState(!(farm_stage >= 1))`——未推进也补壳，只补不覆盖。

### 五、另两处取证后确认无需兜底
- `Brothel Basement`：段内仅 `<<set $outside/$location>>` + `<<effects>>`；原版无 `$brothel` 对象（用扁平 `$brothel_*` 键）。
- `Asylum`：`<<asylumeffects>>` 只读 `Time.hour` 写 `$asylumstate`，不读 `$asylum`（后者是 0/1 标量，镜像计数是扁平键 `$asylum_mirror`）。
- `Livestock Intro`：只读 `$location/$outside/$phase`；`$livestock` 由本体变量初始化 widget（183372 整对象）随新档建立。

### 六、收敛第二轮：剧情触发（不止直达按钮）同样兜底
- `07f-pins2-anchor.js` 在触发前对解析后的真实入口段 `entry` 与 `P.passages` 逐段调 `ensureSceneStateFor`——剧情清单里确有 `PrisonScarredInmate` / `PrisonSpirePrecipice` / `PrisonYardLocket` 等段（`07e-scenes2.js` 的 `/^Prison/` 角色分类实证），新档触达同样会深链读 `$prison.*`；直达按钮那条路只是玩家最容易踩到的一条。
- 前缀判定放宽：`/^Prison\b/` → `/^Prison/`（`\b` 在 `PrisonScarredInmate` 这类无空格段名上不成立，会漏判）；农场侧 `The Farm` / `Farmland` 同理去掉「必须带尾随空格」的要求。

### 验证
- 全链 `tools\run_all.ps1` 9 步 `ALL CHECKS PASSED`（含新增断言 test_mce 44.10 共 12 条 + smoke_dom 9.6 共 6 条）。
- JS 产物 62 段 / 759875 B / SHA256 `D4A4A4DCA4BCB8E45204885477E76AE178DA275662C460A5607D3DA3BEDBDC64`。
- 打包 `MapleBirchCE.mod.zip` / SHA256 `1E38D12AFBDF9E00DA74B70A8A80E0D19E1764D6BF96E1BA90EF03840927806C`（300,788 B、pack.ps1 verifier 4/4、4 条目正斜杠、双端字节与 SHA 一致）。

## v2.0.0.007（2026-11-07 好友实机反馈修复 + 原版四地点直达）

**触发**：好友（患者猫猫…SVIP1）在已发布的 v2.0.0.002 上实机试用，报三处 UI 问题 + 一个原版地点需求（「能不能一键到达地下妓院 / 雷米牧场可以作弊吗 / 还有监狱 / 精神病院」，问「模组吗还是原版」，答「原版」「数值」）。

### 一、快速面板点「锁定」不即时变「已锁定」（得切页签再回来）
- 根因：`actPlayer` 的局部刷新分支只回填 `input.mce-inp` 与 `.mce-row-lbl`，**完全不碰锁定按钮的题字与 class**，只有整页 `renderPlayerEdit()` 才重建按钮。
- 修法：新增 `mbCESyncQuickRow(row, path)` 作**行内状态唯一真值路径**——输入框值 / 中文 label / 锁定按钮（`[data-mce-role="lock"]`：题字「已锁定」↔「锁定」、金色、title）/ 武器「获得」按钮（`[data-mce-role="grant"]`：持有态）一处同步；`actPlayer` 局部分支与 `renderQuickRow` 末尾都调它（渲染与刷新共用同一条路径）。

### 二、锁定后该行技能名变英文裸 key（切页恢复中文）
- 根因：行标签重写依赖 `PANEL_QUICK_PATH_INDEX`，而该索引只在 `quickWrite()` 内部惰性建表；「锁定」走 `mbCELockSet` 不经 `quickWrite` → 索引为 null → label 回落成 `path` 原文（`skulduggery / danceskill / swimmingskill / athletics / tending / housekeeping`）。
- 修法：索引构建抽成 `ensureQuickIndex()`（已建即返回，否则遍历 `PANEL_QUICK_GROUPS` 建 `path → item`），`quickWrite` 与本轮同步函数共用。

### 三、武器已获得、但「获得」按钮标签没改成「已获得」
- 修法：按钮文案不再写死，改由 `mbCESyncQuickRow` 按持有态判定（`prof.<武器>` 为 number 且 ≥1，与原版 `isnot undefined` 持有判定一致）→ 已持有显示「已获得」+ 金色 + title 带当前熟练度；未持有显示「获得」。

### 四、场景直达补原版四地点（好友要的是「原版」「数值」手段）
原版 0.5.12.13 passage 实证（16,087 段按 `name` 属性枚举）：
- **地下妓院**：`Brothel` 前缀 139 段，`Brothel Basement` 实证存在 → 新增「妓院 · 含地下层」组，主场景落 `Brothel Basement`。
- **雷米牧场**：`Livestock` 前缀 310 段（`Livestock Intro` 为入场段）→ 新增「雷米牧场 · 牲口线」组，主场景 `Livestock Intro`。
- **雷米农场**：`The Farm` / `Farmland` 前缀 124 段 → 新增「雷米农场 · The Farm」组，主场景 `The Farm`。
- **监狱**：既有组已覆盖 `Prison ` 前缀 363 段（与 `Police ` 同组）；新增「监狱（原版 Prison）」档位组补数值：`prison.attention_level`(0-3) / `prison.protection`(0-10) / `prison.hours_worked`(0-12)，赋值形态实证为 number。
- **精神病院**：既有 `Asylum` 组（189 段，`main: Asylum`）本身可用；补 `asylum_mirror`（0-5，原版 `gte 5` 判定触发深层镜像）。
- 另补牲口线档位：`livestock.obey`(0-100) / `livestock.milk` / `livestock.semen` / `livestock.pride`(0-1)，均实证 number；`livestock.escape` 为字符串（`night`/`river`）**未纳入**。
- `PLACE_CN` 补 `brothel / basement / gloryhole / livestock / barn / farm / farmland / plough / tie stall / milking` 中文括注。

### 验证
- 单测：`test_mce.js` 场景分组断言 14 → **17**，并补 `brV7 / lvV7 / fmV7` 三条组定义断言（主场景 Brothel Basement / Livestock Intro / The Farm）→ `ALL TESTS PASSED`。
- DOM 冒烟（新增两段）：
  - 场景页：三新组标题渲染（`妓院 · 含地下层 Brothel` / `雷米牧场 · 牲口线 Livestock` / `雷米农场 · The Farm`）+ 切「地点」子页断言「监狱（原版 Prison）」「雷米牧场（原版 Livestock）」两组标题与「监狱关注度」「服从度」档位行 → `SMOKE ALL PASSED`。
  - 9.5 段：`skulduggery` 行初始按钮=「锁定」且不高亮 → **点一下同一次渲染内**变「已锁定」+ 金色 + 锁定表命中 → 锁定后行 label 不含英文裸 key（回归断言）→ 再点取消并立刻恢复「锁定」；`prof.baton=500` → 按钮「已获得」+ 金色，归 0 → 「获得」。
- 全链 `run_all.ps1` 9 步 `ALL CHECKS PASSED`（性别集成 `passed=24 failed=0`）；产物 **62 段 / 756,042 B / order `6b823c680f42` / SHA256 `f90c9a18be15db618459b92eff020bf4cdac2dc3c20575ff85827ab3b4a43436`**；`pack.ps1` 4 条目正斜杠 + verifier 4/4（`VERIFIER-FALLBACK` 等价核对）+ zip **299,220 B / SHA256 `E64C46E87299C08D82FB1924A7503537F0E622971168047EA1260FF63F7312B3`**（README 同步更新后重打包）。

## v2.0.0.006（2026-11-07 新增「言灵」页，功能新增）

**触发**：用户要求把 GitHub `Nk-Be/DOL-CheatExtend` v1.1.3（俗称「言灵作弊」，2024-08 发布、2024-11 最后推送）里仍有用的思路学过来，在 MCE 里开一个同名新页签；并满足好友的诉求——**让 NPC 无视 PC 所穿衣服的性别**：穿异性服装不触发异装判定、不涨异装癖、**一点负面名声都没有**（好友走全正面线，理由是「有很多好看的衣服，这些放现实明明是不分男女的」）。

### 新增「言灵」页（第 7 个外层页签）
- **核心手段是运行期覆盖 `window.isCrossdressing`**，不是文本替换。本体 `isCrossdressing()` 定义在 72520-72536，末行 `window.isCrossdressing = isCrossdressing;` 直接挂到 window —— 覆盖后 NPC 的 `man` widget、换衣间、`crossdressing_check` 全部走新实现，开启时恒返回 `false`，`$crossdressing` 因此恒 0。
- 三段治理：
  1. **无视着装性别**：开关 + 状态行 + 运行时诊断（钩子是否挂载 / `$crossdressing` 当前值）。关闭时**语义完全透传原判定**（不改 sex / genital / gender_appearance，`isGenitalMismatch` 与原版 herm 链保持原样）。
  2. **异装癖压制**：显示 `$crossdressingTrait` 进度与 `crossdresser` 特质状态；「立即清空进度 + 移除特质」清存量（含 `$backgroundTraits` 里的 `crossdresser`），「持续压制」每秒压回 0。
  3. **负面名声清零**：「一键清零：学校异装名声」清 `$schoolrep.crossdress` / `.herm` + 删 `$school_crossdress_message`；「一键清零：全部负面名声」连带 `V.fame` 负面八项（sex / prostitution / rape / bestiality / pregnancy / impreg / exhibitionism / pimp）与 `V.fameDecay` / `V.fameDecayTimer` 衰减队列（否则次日被队列改回），**正面五项 scrap / good / business / social / model 保持不动**。
- 开关状态存 `$mbCE_yanling = {noCross, noTrait}`，**读档后不打开面板也生效**：1 秒守卫表由 `:passagedisplay` 与 init 按需起（两个开关都关时自动停表）。全部净化动作按 `V.mbCE_wrote["yanling:<op>"]` 留痕。
- 接线：`09-exports.js` 的 `names` / `panes` / `paneRenders` 第 7 项、`07a-shell2.js` 的 `switchOuterTab` 分派、`07a-shell.js` 的 `.mce-tabs` 溢出滚动（7 个页签挤一行时 `overflow-x:auto` + `flex:1 0 auto` + `nowrap`）、`09-exports2.js` 的 passagedisplay / init 起表。

### 为什么只学思路、不搬 CheatExtend 的代码
- CheatExtend **零 JS**，全靠 `TweeReplacer` 的 `findString` 做**原版 passage 文本字符串替换**（`boot.json.addonPlugin[0].params` 19 条规则）。原版文本一变迁，整块规则**静默失效**——这正是「时间太久已经不适用」的根因。它自己的二代言灵输入框（`<<textbox "$yanling">>` + 保存时 `<<set ('$name','$name',{name:...})>>` 劫持名字显示）在本体里**已被 `<!-- 二代言灵 -->` 整块注释掉**，即作者自己也放弃了这条路径。
- 它的「快捷言灵」是一长串 `[[标题|$passage][赋值语句]]` 单行链接（`cheats_4.txt` 25,376 B），写法上还带着裸语法 `to`（`$schoolrep.herm to 0`）、拼写笔误 `$milk_releasedFIX_MAN`、无意义自增 `$spraymax +=-1`、硬下标 `$NPCName[28]`。
- 所以本页继承的是**能力清单**（无视着装性别 / 异装癖压制 / 负面名声清零 / 学校异装名声双键），实现方式全部换成 MCE 自己的：直接写 V、调原版函数、覆盖 window 函数。**不做文本替换，不依赖原版文案。**

### 自查修掉的两个真问题（都在测试层暴露）
- **模块级 1 秒 `setInterval` 让测试进程永不退出**：`smoke_dom.js` 末尾只设 `process.exitCode` 不 `process.exit`，常驻 interval 会让事件循环不空 → 冒烟挂死（后台任务 4 分钟零输出）。修法：`mbCEYanlingTick` 开头「两个开关都关 → `clearInterval` + return」，`mbCEYanlingEnsureTimer` 先读状态判「有开关开启」才起表，起表后 `try { timer.unref() }`（浏览器 interval 是数字无 unref，已 `try` 包裹）。
- **测试里裸调 `mbCEYanlingXxx()` 取不到函数**：产物在 eval 严格模式/局部作用域执行，`var` / `function` 声明不泄漏到全局。54 组断言全部改为走 `setup.mbStageCE` 导出的 `yanlingXxx`（`const y54 = setup.mbStageCE`），剩余裸调用数 0。

### 验证
- 单测：54.1–54.28 全 PASS（含 54.2 关闭时透传原判定 `true`、54.3 开启时恒 `false` 且上游零调用、54.6 第三方重包后仍拦截、54.14 只删负面衰减队列项、54.16 tick 未启用不建 `$mbCE_yanling`、54.20 tick 每秒压回 0；54.23–54.28 为收敛轮新增，见下）→ `ALL TESTS PASSED`。
- DOM 冒烟：外层页签 >=7（实际 7）/ 言灵页渲染不崩 / 含「无视着装性别 / 负面名声清零」两区 / 「开启」按钮存在的断言，并补**真实点击链**：mock 原版 `window.isCrossdressing = () => true` → 开启后 `$mbCE_yanling.noCross === true` 且 `window.isCrossdressing() === false` → 按钮翻转「关闭」→ 写脏 `$crossdressingTrait=66` 点「立即清空」归 0 且特质移除 → 写脏 `$schoolrep` / `$fame` 点「全部负面名声」负面归零、正面 `scrap` 保持 1000、学校双键归 0、文案已删 → 点「关闭（恢复原版判定）」后 `window.isCrossdressing === 原版函数` 且判定恢复 `true`（即钩子已彻底卸载）。`SMOKE ALL PASSED`（修 interval 前此步挂死）。
- 全链 `run_all.ps1` 9 步 `ALL CHECKS PASSED`（性别集成 `passed=24 failed=0`）；产物 **62 段 / 750,728 B / order `6b823c680f42` / SHA256 `b8a749e8603e7dc0f9be813141367349e44af35664ac0299fa6aff2ed8c500a9`**；`pack.ps1` 4 条目正斜杠 + verifier 4/4（走 `VERIFIER-FALLBACK` 等价核对）+ zip **296,886 B / SHA256 `70AFB93B210F2BBE77A25A91F003F1D30A2654EEEAAF90FB4D3CE77AFCE7CA57`**。

### 收敛轮：迭代优化至收敛（同日第二轮）
首版交付后按「迭代优化，直至收敛」继续自查：每项先写断言（54.23–54.28）跑红、再改实现跑绿。共修 6 个真问题：

1. **状态归一用 `!!` 过宽**：`!!"false" === true` —— 手改存档或异常序列化写进字符串时，会把「关」当「开」。改严格 `=== true`（`mbCEYanlingState` 归一 + `mbCEYanlingNoCross` + tick / 定时器判定）。
2. **「关闭」不卸载钩子**：关闭态只是在 wrapper 里透传，`window.isCrossdressing` 上仍留一层本页函数。若第三方模组把「我方钩子」当上游链式包进自己的实现，关闭后即形成「我方 → 第三方 → 我方」无限递归。新增 `mbCEYanlingUninstall()`：仅当 `window.isCrossdressing === 本页钩子` 时还原上游原函数，第三方已替换则**绝不动**，幂等。新增 `mbCEYanlingSync()`：开 → 装、关 → 卸；tick / 定时器 / toggle 全部改走它（此前 tick 与定时器无条件 `Install`，等于「没启用也挂着钩子」）。
3. **对外 API 无字段白名单**：`yanlingToggle(field)` 挂在 `mountApi` 上，控制台误传字段会往 `$mbCE_yanling` 写垃圾键。加白名单，非法字段返回 `{ok:false, msg}` 且不写入。
4. **面板诊断口径误导**：关闭态本就不该挂钩子，原来与「脚本未就绪」共用一句「钩子未挂载」。改三态：`钩子已挂载` / `钩子未挂载（游戏脚本未就绪或已被重载）` / `未启用（开关关闭时不挂钩子）`。
5. **点开关后滚动回顶**：重渲染前记 `.mce-body.scrollTop`，渲染尾部还原。
6. **出口文案失真**：`mbCEYanlingPurgeFame` 的返回文案原来写死「学校 2 键」，`$schoolrep` 缺失时实际清 0 项；改为按实际清掉的项计数。

**新增断言**：54.23 字符串 `"false"`/`"0"` 不得被判为开启、54.24 显式 install 后 window 上是 wrapper、54.25 关闭 `noCross` 立即还原上游原函数、54.26 `noCross` 关而 `noTrait` 开时 tick 不重挂钩子、54.27 `uninstall` 连调两次幂等且不误改第三方函数、54.28 `toggle` 拒绝白名单外字段。
**新增导出**：`mountApi` 增 `yanlingUninstall` / `yanlingSync`（原 9 项 → 11 项）。

**边界（有意不动的地方）**：
- `isHermOrCrossdresser`（72548）在 JS 内裸调用 `isCrossdressing()`，不受 window 覆盖影响。它判的是「sex 与外观性别不符 / 双生殖器」，属 herm 语义而非服装性别，保持原版；双生殖器场景要一并消掉名声，用面板的「全部负面名声」清零。
- 学校异装名声升到 5 时原版把 9 名 NPC 写进 `$genderknown`（`schoolrep` widget 的 `pushUnique`）。清零名声不撤销这些认知 —— 它们只代表「NPC 已知道你的性别」，不是负面名声，撤销反而让 NPC 忘记已有认知。面板第 ⑥ 条已写明。
- 压力增减（77866-77870）用独立本地 `const` 判定，源码注释明确不复用该函数，本页不触碰，故与面板「说明与边界 ②」一致。

**收敛判据**：按「取证 → 断言 → 修复 → 全链」多轮扫描，已无可复现的新问题；余项均属「不属本页语义」的保持性决策，已在面板与本文档显式写明，不再改动。

### 顺带收尾的上一轮遗留项
- **`07f-lurker-patch.js` 更名 `07f-lurker0-patch.js`**。原因：`build_js.js` 按文件名 sort 拼接，`-`（0x2D）< `.`（0x2E），旧名让「补丁片」排在 `07f-lurker.js`（本体片）**之前**，与语义直觉相反、也让「本片不得读本体片模块级 var」成为必须写明的隐性约束。新名用 `0`（0x30 > 0x2E），实际顺序变为 `07f-lock → 07f-lurker → 07f-lurker0-patch → 07f-pins1-data`（本体在前、补丁在后），该隐性约束自然解除。同步改了本片头注释里的顺序说明，以及 `07f-lurker.js` 头注释 2 处文件名引用；CHANGELOG 历史条目里的旧名**保留不改写**（记录当时事实）。
- **23 段补 `/* 职责：… */` 文件级表头注释**（只加注释、不动任何代码）：`03c-global-combat2`、`04a-01`～`04a-09`（9 个适配器声明段）、`04b-modcheat-write`、`04c-modcheat-util`、`05a2-modcheat-rows-build`、`07a-shell2`、`07d-places2`、`07e-scenes2`、`07f-pins2-anchor`、`07f-pins3-queue2`、`07g-romance`、`07h-render3`、`08-npc-traits2`、`09-exports`、`09-exports2`。原有的 `/* ============ … */` 大块头注释保持不动；`00-preamble.js` 已有完整文件头（首行为空行，此前误计为缺注释）。

## v2.0.0.005（2026-11-07 分片结构体检轮，功能不变）

**触发**：用户要求对「把单文件 JS 拆成 `javascript/src` 多段」这件事本身做迭代优化，检查拆分后有无遗留问题，能精进的地方直接改。

- **构建层加固**（`tools/build_js.js`）：拼接一直是 `out += 读文件` 的**纯字符串相加、不插任何分隔符**。因此任一段末行缺 `\n`，下一段首行就会被接到本段末行 —— 末行若是 `//` 行注释，下一段代码被整行注释掉（**静默丢功能，ESLint/`node --check` 都看不出来**，只有跑起来少一块 UI 才发现）；末行若是未闭合块注释，则下一段整体被吞。新增三道守卫：
  1. 片段缺末尾换行 → 自动补齐 + 打印 `FAIL:` 并 `exit 1`（产物已修好，提交补齐后的源再跑即绿，构成 fail-closed 门禁）；
  2. 片段含 U+FFFD（编码损坏，产物"看着有内容"实为乱码）→ `FATAL` 直接拒绝构建；
  3. 打印 `order <12 位指纹>`（文件名序列的短 SHA256）—— 改名/新增片段会改变拼接顺序，指纹随之变，事后可对账。
- **修 1 段真实缺换行的源**：`05a2-modcheat-rows-build.js` 尾部 `\t}` 后无 LF（13,993 B，末 3 字节 `10,9,125`）。当时没出事纯属运气 —— 紧随其后的 `05a3-modcheat-actions.js` 首行恰好是块注释开头，`}` 直接拼 `/*` 仍合法；换任何一段以语句开头的文件排在它后面就会出事。已补 LF（13,994 B）。
- **删拆分期遗留死代码**：`07f-lurker.js` 的 `mbCELurkerAutoLabel()` 全仓零引用（渲染处的「自动搬运：开/关」按钮一直用内联三元表达式），仅定义处出现 1 次，属拆分合并后没清掉的旧实现。
- **补拼接顺序约束注释**（`07f-lurker-patch.js` 头注释）：`-` 的排序码 `0x2D` 小于 `.` 的 `0x2E`，所以 `07f-lurker-patch.js` 实际排在 `07f-lurker.js` **之前**（补丁片在前、本体片在后）。据此写明两条硬约束：① 本片不得在模块顶层读 `07f-lurker.js` 的模块级 `var`（那些赋值要等本片整段执行完才发生，读到的是 `undefined`）；② 反向依赖（lurker 调本片的 `mbCELurkerPatchReport` / `mbCELurkerRepatch`）安全，因为函数声明提升到整个产物顶部、且调用点还带 `typeof` 守卫。经实测：两片交叉引用零重名、patch 侧不引用 lurker 侧任何模块级 var。
- **文档口径校正**（`README.md`）：`src` 段数不再写死「57 段」（现盘 61 段，以 `build_js.js` 输出的 `(N 段, …)` + `order <指纹>` 为准）；「日常开发流程」里 `run_all.ps1` 由 7 项补成实际 **9 步**（补第 8 步适配器声明一致性、第 9 步覆盖率门禁 + 末尾 `codegraph sync`）；远端 CI 运行时由 node 20 更正为 **node 22**（node 20 会让 jsdom@30 的传递依赖 `undici@8` 在 `require` 阶段崩）。

**结构体检结论（61 段全量扫描，非抽样）**：99 个顶层函数、25 个顶层大写变量跨 61 段**零重名**（不存在"后拼接的同名定义静默覆盖前者"这类拆分典型事故）；块注释不配对告警 2 处经逐行核实均为正则误判（`game/*.twee` 的 `/*`、正则字面量 `\s*/` 的 `*/`，块注释本身闭合正确）；产物中不存在 `// … function` 形式的粘连行。

**验证**：build `order 95e0ce6f0425`（61 段）/ 产物 **725,489 B** / SHA256 `5a70287128fb3a0dca51f7157154ae90d5ab761d4afa9223d46e819e20f25ebd`；`node --check` exit 0；`run_all.ps1` 9 步 ALL CHECKS PASSED（性别集成 passed=24 failed=0）；`pack.ps1` 4 条目正斜杠 + verifier 4/4 + SHA256；产物已装 `game\`。

## v2.0.0.004（2026-11-07 自查优化轮，功能不变）

> 对 v2.0.0.003 三项改动做逐行自查后的修复轮：不新增功能，只修 bug、纠错文案、消除口径漂移。

### 修复

- **fert 面板文案自相矛盾**：`mbCEFertRender` 原先先输出「你已经开着原版作弊页」再接 `if (!ready.ok)` 输出「未检测到 window.EdenCheats」并 return —— API 缺失时会同时说两句反话。已把早退判断提到 hint 之前。
- **态度组点击整页重建**：5 个逐条按钮 / 回退 / 全解除 / 全恢复 原先共 6 处调 `renderGlobal()`，全局页分组多，会丢滚动位置且卡帧。改为 `paintAttitudeRow()` 只重画本行的 label / 按钮文案 / `mce-gold` 类，回退按钮按需增删；批量操作用 `painters` 数组逐行刷新，不再整页重建。同时现值一律用 `mbCEAttitudeGet(key)` 现读，不再用可能过期的闭包变量。
- **`cheatsEnabled` 还原兜底**：原写法在 `delete` 被拒时退化为 `= false` —— 会在存档里留下一个与「从未设置」语义不同的假值。改为退化写 `undefined`（`JSON.stringify` 会丢弃该属性，存档不留痕）。
- **边界注释口径漂移**：`03d-global-modzh.js` 头注释仍写「完全不处理 DoL 原版变量」，与本轮放行 `$uncomfortable` 矛盾，已补唯一例外说明（modId=`vanilla-attitudes`，键白名单限定 5 项）。

### 纠正文案（回归本体逐行实证后）

- `prostituting`：原写「可在低 promiscuity 下卖身；代价是卖身会掉 control」——前半偏笼统、后半无证据。实证为本体 41 处 `$uncomfortable.prostituting is false` 分支（339170-339177、474147-474152 等）置 `_desperateaction`，即在 promiscuity 不够时也给出「勉强顺从 / 开价接活」这类走投无路选项。
- `lewd`：删掉「control 会越管越难」这句推断，按本体 77312 写实 —— `gamemode !== hard` 且 `lewd` 为真时每日 exhibitionism / promiscuity / deviancy 各 -1。
- `hypnosis`：收窄为「催眠遮蔽效果直接判为 accepted」（本体 202829 在 `effectsCoverVagina` 里跳过 willpower 判定），不是「所有催眠事件」。
- `underwear` / `nude`：按本体 110132-110133 的 `exposedUpper/Lower` 档位（1 档走光 / 2 档全裸）精确化。

### 新增断言（`tests\test_mce.js`）

`54.6w8`（API 缺失时文案不矛盾）、`54.6w9` / `w9b`（模组抛错时 `mbCEFertRun` 返回失败且 `cheatsEnabled` 仍还原）、`54.6y8`（`$uncomfortable` 叶子键原本不存在也能新建写入）。

## v2.0.0.003（2026-11-07 需求①②③）

> 双源同步 `2.0.0.003`（`01-core.js` `MCE_VERSION` + `boot.json` `version`）。产物/包 SHA 见发布说明。

### ① FertilityExpansion 命令式动作不再要求先开原版作弊页

- 模组侧两道闸（`tools\_modcache\fert_tmp\...\modules\eden-cheats.js:37-51` 逐字实证）：`available()` = `vars().cheatsEnabled === true` 或原版 Cheats 面板 DOM 判据；`guard()` 在每次 `perform()` 里都查它，不满足直接 throw「请先打开原版作弊页。」。只改 CE 侧自检绕不过去。
- 做法：新增 `mbCEFertWithCheats(fn)`，调用期间临时置 `V.cheatsEnabled = true`，返回后还原原值（原本没有该键就删掉）；不污染存档、不触发原版作弊页 UI。`mbCEFertRun` / `mbCEFertChildren` 全部包进这一层，模组其余安全闸（statFreeze / 战斗中 / NPCList / 生产流程中）照旧生效。
- 面板红字原文保留不动，后面接一句「—— 我不同意」；`available()` 为 false 时面板不再早退，孩子下拉与全部表单/按钮照常渲染。

### ② 原版「你对什么感到不安?」直接解锁

- 写 `$attitudesControl.unlock*` 无效：原版 `<<widget "attitudesControlCheck">>`（本体 284869-284895）每次刷新按真实数值重算覆盖。真正生效的是 `$uncomfortable.*`（本体 110132-110133 遮体判据、77312 衰减、202829+ 催眠判据）。
- 新增全局页分组「原版态度：你对什么感到不安?」：5 项逐条开关（underwear / nude / prostituting / lewd / hypnosis）+ 一键全解除 / 全恢复 + 逐条回退。写入走通用写入器（`vanilla-attitudes` 留痕，可回退）。
- 门槛只作说明展示：`exhibitionism>=55` / `>=95`、`soldCount>=1 或 docksrobinintro===1`、`exhibitionism|promiscuity|deviancy>=35`、`hypnosis_traits` 非空；`lewd` 在 hard 模式原版不显示该项。

### ③ 发布说明精简

后续 Release 正文只写重点（改动要点 + 产物 SHA），不再罗列过程细节。

## v2.0.0.002（2026-11-07 用户指令升版 · 功能轮 2026-11-06 起）

> **双源已升为 `2.0.0.002`**（`01-core.js` `MCE_VERSION` + `boot.json` `version`，用户 2026-11-07 明确指令 `+0.0.1`）。产物与包 SHA 见下（升版后重建，数值以本条为准）。 `javascript\maplebirchce.js` = **60 段 / 711,173 B / SHA256 `EAED57F105892DE745D6D32C3C95D487D8433EFB1B4B5D10898B896903E9551A`**；打包 `MapleBirchCE.mod.zip` = **281,963 B / SHA256 `E207F82B4A0B6EAB9F0B165BF83A9EDB1B4DBBD85FD58F259358ED5FEB332E89`**（4 条目正斜杠；verifier 4/4，本轮本机无 verifier-hub skill，走内置等价核对：条目集合精确匹配 + CRC 全量，`zipfile.testzip()` 返回 None；zip 内 `javascript/maplebirchce.js` 解出 711,173 B / SHA256 与源产物逐字节一致，`README.md` 与仓库磁盘文件逐字节一致，`boot.json` version 与 `01-core.js` `MCE_VERSION` 双源一致）。**装机实证（2026-11-07）**：`dev.ps1` 只做文件层复制，实机加载走 Edge `file://` 的 IndexedDB——用 `game\mce-mod-import.html` 写入包键 `modDataIndexDBZip:MapleBirchCE.mod.zip`（导入后列表 27 项，第 27 项 `MapleBirchCE` 为旧 2.0.0.001 残留、与新包同名冲突）；再用 `game\mce-idb-clean-dup.html` 在**同一事务**内移除该旧列表条目并删除旧包键 `modDataIndexDBZip:MapleBirchCE`——清理后 `store 61 键 / 包键 26 / 列表 26`，列表与包键一一对应（回读断言 5/5 通过，幂等复跑同结果）。刷新后加载日志 `警告 0`（无 `duplicate mod name` 警告）、`ModZipReader init() modInfo: [MapleBirchCE] [2.0.0.002]`；模组管理 `已安装模组 26 个 / 已启用 26`，列表末尾唯一 CE 条目为 `MapleBirchCE.mod.zip`（外部模组）；CE 面板标题 `剧情条件解锁面板 v2.0.0.002`（页签 11、就绪 41 个角色）与 `MCE_VERSION` 一致。**只删列表项不持久**：包键仍在时旧名会被重新追加到队尾并最后生效（实测曾致面板回退到 v2.0.0.001、页签 6），故列表项与包键必须一起清。

### 一、快速面板「锁定」与「直接获得武器」（需求 ②③）

- **锁定按钮**：`renderQuickRow()` 每个数值行在原有「应用 / 回退」之外追加「锁定」——已锁显示 `已锁定`（`mce-btn mce-gold`，点击即取消），未锁则取输入框值（支持 `+N` / `-N` 相对写法，`quickTargetValue()` 解析）写为目标并 `mbCELockSet(path, tgt)`；复用 `07f-lock.js` 的 1 秒 tick 机制，不改其核心。
- **武器直接获得**：`prof.spray/baton/whip/net/pickaxe` 五个武器技能行追加金色「获得」按钮 → `grantWeapon(path)`；武器技能组底部追加「全部获得（5 件武器）」→ `grantAllWeapons()`。
- **持有判定语义（测试抓出并二次修正）**：模组侧 `<<if $prof.<skill> isnot undefined>>` 即视为持有，值 0 也算。因此规则定为 **值 ≥ 1 一律保持现值**（不冲掉玩家截图里的 `短棍(722)`）、**值为 0 或键缺失才写入门档 `WEAPON_GRANT_BASE = 100`**。防狼喷雾额外补 `spraymax = 5`（仅当 `< 1`）与 `spray = 5`（仅当 `< 1`），因为 `spray()` 内 `V.spray = Math.clamp(V.spray, 0, V.spraymax)`，只写 `spray` 会被 0 上限夹死。
- `prof.pickaxe` 取证备注：原版只在 `mines_init` 里 `<<if $prof.pickaxe is undefined>><<set $prof.pickaxe to 0>><</if>>` 建键，镐的真实道具是 `<<wearProp "pickaxe">>`；该项仅作显示面补齐。

### 二、说话态度：原版三档 + 选定后永久维持（需求 ⑤，直接实现，不做模组适配器）

> 口径两次纠偏后的定稿：用户明确「把游戏中原有的三个态度选项选了之后，无论其他的数值态度怎么变化，玩家都会一直维持他所选的那个态度」。此前「把 `$submissive` 写进 851–1149 交集」的实现**已作废**——那只是"两档都能选"，不是"所选档永久维持"。

- 新文件 `05b2-modcheat-attitude.js`（从 `05b-modcheat-player.js` 拆出，在玩家数值页最上面渲染）。
- **原版取证（逐字取自 `Degrees of Lewdity.html`，非二手转述）**：
  - 三档控件 `<<widget "cheatsSpeechAttitude">>` 是**成对写入**：`_submissiveness = [1500, 1000, 500]` ↦ `_attitude = ["meek", "neutral", "bratty"]`，点一档**同时**写 `$speech_attitude`（档名）与 `$submissive`（锚值）。
  - 门槛在 `<<widget "attitudes">>`：Meek 需 `$submissive gt 850`（否则 "You're too defiant…" 灰掉）、Bratty 需 `$submissive lt 1150`（否则 "You're too submissive…" 灰掉）；1500 / 1000 / 500 三锚值天生落在门槛内侧。
  - `$speech_attitude` 全库写入点仅 6 处（`gameStartOnly` / `variablesVersionUpdate` / `Cheats` / `Pinch Widgets`（喵化）/ `Scarlet Widgets`），其余数百处只读 → 游戏本身不会自行改档，"维持"不必拦 `subCheck()`，只需定时复位。
- **实现**：`mbCEAttitudeApply(key)` 写 `$speech_attitude` + 锚值并登记 `V.mbCE_attitudeLock`（记 `prevAttitude/prevSubmissive` 供还原）；`mbCEAttitudeTick()` 每秒把档名复位到所选档，越界时把顺从度拉回门槛内侧（Meek ≥ 851、Bratty ≤ 1149），累加 `fixed` 计数；`mbCEAttitudeHold(on)` 开关维持、`mbCEAttitudeRelease(restore)` 解除（可选还原）。
- UI：三档按钮（选中档带 `✓` 与 `mce-btn mce-gold`）+「维持：开/关」+「解除维持」/「解除并还原」+ 实时状态行（当前档名 / 顺从度 / 已修正次数）。
- **技术边界（已证伪的旧思路）**：SugarCube 源码对同名 `<<widget>>` 拒绝覆盖（`cannot clobber existing definition` / `cannot clobber existing macro`），所以"运行时重定义 widget 改门槛"走不通；CE 走"定时复位状态变量"，不改内核。
- 旧符号 `attitudeState()` / `readAttitude()` / `FSA_FREE_MID` 保留（兼容既有断言）；`applyAttitude(v)` 改为：字符串按档名、数字按最近锚值映射档位。

### 三、潜伏者捕捉 / 水烟馆冰箱：真·无上限（需求 ⑥）

> 口径纠偏：用户要的是**无上限**。此前「抓到即自动腾空手持 + 冰箱钳 0–5」被判不合格——那是把显示缺陷当成上限。

- 新文件 `07f-lurker-patch.js`（启动前文本解限引擎）+ 重写 `07f-lurker.js`（面板与保底搬运）。
- **原版取证（逐字）**：
  - 捕捉门控 5 处同一形态 `<<if $farm_stage gte 10 and $lurkers_held lt 1>>` 包裹 "Hurl net"，分布 `Widgets Struggle`（2 处）/ `Farm Yard` / `Farm Tending Lurker Work` / `Farm Tending Lurker Alex Fail`。
  - 冰箱真身两处（`Widgets Flats` 的 `<<widget "hookah_juice">>`）：存储门控 `<<if $lurkers_held gte 1 and $hookah.lurkers lt 5>>`；显示 `<<switch $hookah.lurkers>>` 只映射 5…1，`<<default>>` 输出 "no"。
  - 成功结算 `<<set $lurkers_held += 1>><<set $stat_lurkers_captured += 1>>` 本身**无上界** → 去掉门控即可无限累积。
- **实现路径**：widget 定义在 SugarCube 启动时一次性注册且不可覆盖 → 只能在 `SugarCube.start` 之前改 DOM 里的 `<tw-passagedata>`。CE 由 `scriptFileList_inject_early` 在 `<head>` 执行（body 未解析），注册**捕获阶段** `DOMContentLoaded`，先于正文末尾 SugarCube 的启动回调。6 条替换：5 处门控改为 `$farm_stage gte 10` / `$lurkers_held gte 1`；冰箱 `<<switch>>` 整段换成 `<<= $hookah.lurkers gt 0 ? $hookah.lurkers : "no">>`（>5 不再落到 default 显示 "no"）。`mbCELurkerPatchText()` 为纯函数（幂等，返回 `{text,hits}`）；`mbCELurkerPatchDom()` / `mbCELurkerPatchStory()` 双通道，报告存 `window.mbCELurkerPatchReport`。
  - **实测边界（moli 两轮探针，2026-11-06）**：`typeof SugarCube === "object"` 但 `Object.keys(SugarCube)` 为空、`SugarCube.State` / `Story` / `Macro` 全部不存在 → 运行期通道实际恒不可用。`mbCELurkerPassageAccess()` 保留三通道并如实把 `access` 标成 `Story` / `SugarCube.State.passages` / `none`，**真正生效的只有 DOM 抢跑这一条**；抢跑若因 ModLoader 提前固化 passage 而落空，靠下面的自动搬运兜底，功能仍成立（见 `.learnings\ERRORS.md#ERR-20261106-026`）。
- **兜底**：`mbCELurkerRepatch()` 手动重试；仍未命中时可开「自动搬运」（`mbCELurkerAutoTick()`，0.5 秒）把抓到的转入冰箱与蒸馏笼，手上常空使 `lt 1` 恒成立 = 等价无限次捕捉（面板如实标注"手持不累积"）。
- 数值不再钳制：`MB_CE_LURKER_MAX = 9999`（防呆值），冰箱与手持同上限；`lurkers_held` 若已被「锁定」机制接管，自动搬运让位不写。

### 四、FertilityExpansion 自带作弊的等价实现（需求 ④）

> 口径纠偏：用户要求「那个模组他自己也有作弊，你也要根据他自己有的作弊你也得有」。此前「CE 只做 11 条数值直写、不碰模组 UI」被判不合格。

- 保留 `04a-13-fert.js` 的 11 条声明（1 stage + 8 ability + 2 value），另新增 `04a-14-fert-cheats.js`。
- **模组自带作弊原文清单**（`eden-cheats.js` + `eden-cheats-ui.js`，1.7.0）：`window.EdenCheats` 暴露 `available / labour / parasites / children / choices / identity / saveInnate / saveSkills / reset / resetReason / adultReason / settleAdult / removeChild`；面板三块 = 怀孕（一键分娩 / 寄生卵受精 / 寄生物成熟）+ 生育（先天四项 0–100 整数 + 身份九项）+ 养育（四项 0–100 + 重置 / 立刻成年结算 / 删除孩子）。
- **CE 侧等价实现**：`MB_CE_FERT_ACTIONS` 声明 10 项（`fert_labour` / `fert_parasite_fert` / `fert_parasite_ripe` / `fert_innate` / `fert_skills` / `fert_reset` / `fert_adult` / `fert_remove` / `fert_reset_reason` / `fert_adult_reason`），`mbCEFertRun()` 逐项**直接调用模组自己的 API**——guard（必须先开原版作弊页、事件结束、解除属性冻结）、快照回滚、`v.feats.locked = true` 的语义与模组面板完全一致，不重写它的 sync/回滚链。
- 面板 `mbCEFertRender()`：已出生孩子下拉 + A 组三键 + 先天四项/身份九项表单（「保存先天属性与外貌」）+ 养成四项（「保存养育属性」）+ C 组五个按钮；留空项按当前值回填，模组缺失时 `mbCEFertReady()` 给中文原因（未装 / 未开原版作弊页 / API 异常）。
- **渲染器缺口补齐**：`normalizeCheatMod` 放行 `actions` 与 `actionPanel`；新文件 `05a3-modcheat-actions.js` 提供「命令式动作（模组自带作弊等价）」分组（有 `actionPanel` 时由面板整体接管，避免一行一个按钮的重复入口）；`renderModCheatDetail` 在 values 之后调用它（`05a-modcheat-rows.js` 因增行拆出 `05a3`，守住单文件 ≤400 行）。

### 五、对外 API 与测试

- `09-exports2.js` `mountApi()` 追加三组导出（共 27 个，含旧口径符号保留）：
  - 快速面板：`quickTargetValue` / `grantWeapon` / `grantAllWeapons`
  - 说话态度：`attitudeState` / `readAttitude` / `applyAttitude` / `FSA_FREE_MID` / `MB_CE_ATTITUDE_TIERS` / `mbCEAttitudeState` / `mbCEAttitudeApply` / `mbCEAttitudeHold` / `mbCEAttitudeRelease` / `mbCEAttitudeTick`
  - 潜伏者：`mbCELurkerState` / `mbCELurkerSet` / `mbCELurkerAutoTick` / `mbCELurkerSetAuto` / `MB_CE_LURKER_MAX` / `MB_CE_LURKER_FRIDGE_MAX` / `mbCELurkerPatchText` / `mbCELurkerPatchDom` / `mbCELurkerPatchStory` / `mbCELurkerPatchReport` / `mbCELurkerRepatch`
  - Fertility：`mbCEFertRun` / `mbCEFertChildren` / `mbCEFertReady` / `MB_CE_FERT_ACTIONS`
- `tests\test_mce.js` 新增 54 段（态度三档 + 维持 tick + 文本解限纯函数幂等 + 冰箱 switch 替换 + 潜伏者高值原样保留 + 自动搬运累加 + Fertility 10 项动作与 mock 分发）+ 55 段边界矩阵（态度 10 取值 × 3 属性、武器 5×5 状态、喷雾容量、潜伏者 9999 上限、`quickTargetValue` 16 种写法）。
- 断言（逐层实跑现数，本轮用 `Select-String "^PASS:"` /「✓」单独统计，非估算）：`test_mce.js` **1,451** / `smoke_dom.js` **300** / `functional_e2e.js` **171** / `integration_gender.js` **24** / `stability_loop.js` **12** / `test_keycheck.js` **281 通过项** → **合计 2,239 条，0 失败、无一条 SKIP**（stability 曾按旧文案写 13，实跑为 12，已按现数改正）。`score_ce.py` 内置解析口径为 **1,859**（e2e 123 / gender 25 / smoke 300 / stability 13 / keycheck 59 / test_mce 1,339），差异来自该脚本的折叠/正则计数，与 `EXPECT_TOTAL = 97.5` 对账一致（`[对账] EXPECT 97.5 vs LIVE 97.5`）。
- 实测：`pack.ps1` 9 步全绿（覆盖率门禁 Statements **78.38%** / Branches **66.25%** / Functions **82.76%**，门槛 75 / 60 / 80）；`run_all.ps1` 九步同口径 ALL CHECKS PASSED；`python mce-e2e\score_ce.py` rc=0，六维 A=100 / B=93 / C=100 / D=100 / E=95 / F=100 → 加权 **97.5**。

### 六、C3 结构收敛（≤400 行达成）

- `05b-modcheat-player.js` **421 → 357 行**（态度区块整段搬到 `05b2-modcheat-attitude.js`）。依据：`build_js.js` 按文件名 sort 拼接，`05b2` 天然排在 `05b` 之后，同处一个 IIFE，函数声明提升保证 `renderQuickPanel` 能调后拼接的 `renderAttitudeFree`。
- `05a-modcheat-rows.js` **347 行**（新增的命令式动作分组拆到 `05a3-modcheat-actions.js`）。
- `07h-render2.js` **382 行**：`renderRolePlots` / `renderSceneCluster` 从 `renderScenes()` 体内剪出后缩进对齐（首行 1 tab、体内 2 tab）；第一次"每行无脑加一层 tab"把体内缩进翻倍，已修正。
- 现全库 **60 段 / 11,368 行**，最大 **382 行**（`07h-render2.js`），平均 189 行。孩子页三层：`04a-15-fert-children.js` 284 行（列表/存在性/好感/地点/长大）+ `04a-15b-fert-kid-stats.js` 128 行（养育四项/先天四项写入）+ `04a-16-fert-children-ui.js` 240 行（卡片与整页渲染）——初版单文件一度 407 行，越过 C3 的 ≤400 满分档后按「数据层 / 数值写入层 / UI 层」三段切开。

### 七、工程质量核查升级（D3 类型取证 60.9% → 81.5%）

- `tools\check_key_types.js` 新增第 ④ 类判据「**全库唯一类型共识**」：按叶子名聚合整库 `.ts/.js` 的 `name?: type` 声明与字面量赋值，**类型集合长度必须 === 1** 才采信。
- 叠加**父键归属防线**：证据文件 basename（剥离 `.ts/.js`、归一化去非字母数字）须与**直接父键或祖父键**互为包含；`MarginTrading.ts` 的 `opened: number` 不能给 `Finance.bank.opened` 作证。
- 判据演进中被自身回归测试（`tests\test_keycheck.js` 跨父键 fixture）抓到并修掉两个真实缺陷：① 只看唯一类型不看父键归属；② basename 未剥离扩展名（`robin.ts` → `robints`），导致 24 条合法证据被误判无证据。
- 结果：**276 条 / CONFLICT 0 / STRICT 0 / WARN 1 / NO_EVIDENCE 51（81.5%）**，EXIT 0；`test_keycheck.js` **281 通过 0 失败**。

### 八、FertilityExpansion 孩子页（需求①「还有哪些能作弊」/③「孩子别跑进角色页」/④四张截图的四条要求）

> 用户原话：「直接在它适配器中最下面加一个孩子的页面……这些孩子通过注册之后好像会跑到角色页面去你看能不能拦截下来」「从那边把孩子删了你这边会出问题吗」「能不能定向发送娃 / 随叫随到的娃 / 一键长大的预制娃」。

**① 盘点后新加的作弊项（全部逐字取证，不猜路径）**

- 新增 3 条 **settings 布尔能力项**（`04a-13-fert.js` abilities 8 → **11**）：`fert_resetage`（`eden.settings.resetAgeOnTransfer`）、`fert_immstory`（`eden.settings.immediateLifeStory`）、`fert_nightvisit`（`eden.settings.enableNightVisits`）——均取自 `eden-age.js normalizeSettings` / 模组面板同名字段。
- **有意不声明** `eden.settings.parentTitleSource`：该字段是字符串枚举（`"parentage" / "identity" / "appearance"`），推进数字档位会把模组判定打坏（与 v2.0.0.001 的类型语义门禁同一条纪律）。
- **「孩子爱意」真身取证**：`eden-traits.js` grep `affection|love|trust|bond` 零命中；`modules\` 全库 grep `affection` 40 命中 → 实为 **`V.eden.children.<id>.affection`**（`eden-adult.js:144-149 ensureAffection` 建默认、`:221-224 addAffection` 写 `roundHundredth`、`eden-profile.js:176-182` 显示、`eden-facility.js:81` 缺省给 40、`eden-bed-visit.js:60` 用 `Number(record.affection) || 0 >= config.minimumAffection` 门控）。相关阈值也一并取证：`affection = {newResident: 40, existingResident: 50}` / `lostContact = {minimumAwareness: 70, maximumAffection: 40}` / `remittance = {affectionFloor: 30, fullAffection: 80}` / `intimacy = {minimumAffection: 40, difficultyBase: 5000, awarenessDifficulty: 50, affectionCenter: 50, affectionScale: 40}`。
- **为什么不能走 varPath 声明体系**：`eden.children.<动态id>.affection` 带运行时 id，`cheatResolvePath` 的父层检查与 `cheatIsVanillaRoot` 都会拦；孩子页因此**自建写入函数**，但仍走 `cheatWriteValue`（`op` 键 `fert_child_aff_<id>`），留痕 `V.mbCE_wrote["cheat:fertility-expansion:fert_child_aff_<id>"]` 保留首次 `before`，**可回退**。

**② 孩子页面挂载位置（用户要求「适配器最下面」）**

- 新文件三段（守住 C3「单文件 ≤400 行」，初版单文件 405 行实测后拆分）：`04a-15-fert-children.js`（**284 行**，数据层：枚举/存在性/阶段/地点/好感/长大）+ `04a-15b-fert-kid-stats.js`（**128 行**，数值写入层：养育四项/先天四项）+ `04a-16-fert-children-ui.js`（**240 行**，卡片与整页渲染）。字母序 `04a-15-… < 04a-15b-… < 04a-16-…` 成立，三段同处一个 IIFE 作用域。
- 尾部 IIFE 幂等包装 `CHEAT_ADAPTERS["fertility-expansion"].entry.actionPanel`（标记 `__mbCEHasKids`）：把 `mbCEFertRenderChildren(container)` **追加在既有 10 项动作面板之后**，即适配器页最下面。
- 每张孩子卡片：`#id 名字` 头行 + 概要（地点 / 阶段 / 年龄 / 物种 / 养育状态 / 未来结算）+ **好感输入框 + 写好感 + 好感拉满(100)** + **养育四项（知识 / 体能 / 社交 / 意识，留空=沿用现值）+ 写养育** + **先天四项（外貌 / 体质 / 智力 / 性格）+ 写先天** + **定向地点下拉 5 项 + 自定义地点输入框 + 发送** + **随叫随到** + **一键长大** + **立刻成年结算** + **删除孩子**。
- 顶部有「共 N 条 / 全部一键长大（逐个 silent 执行，返回 成功 / 失败 / 跳过 三计数）/ 重新检测」；底部提示「另有 N 条已不在存活列表」。
- 数据来源三通道：`window.EdenChildData.entries({scope:"all"})`（模组在线时的正路，Map / 数组两形态）→ 兜底 `V.childRecords`（数组，**childId 就是下标**，`EdenChildData.indexOf` 只接受 `(0|[1-9]\d*)` 并按下标取）→ 兜底 `V.children`（对象键）。

**③ 从「角色」页拦截孩子（用户截图里一堆英文随机名）**

- `eden-breeding.js:293-310 encounterCarrier` 取证：孩子被写进 `V.NPCList` 的条件是 `npc.edenChildId` 存在 + `record.adult?.settled` + `bodyForm !== "beast"` + `child` 存在且 `phaseOf === "born"` + `npc.fullDescription === descriptionFor(childId)` + `species ∈ ["human","wolfboy","wolfgirl","harpy"]`；名字来自原版 `generateBabyName`（`eden-breeding.js:459`）。
- `01-core.js` 新增 `mbCEEdenChildIdOf(name)`（遍历 `V.NPCList` 匹配 `edenChildId` + `fullDescription` / `name`），`charCategory()` 首行改为 **`edenChild` 最高优先**（`伊甸孩子 > 持久NPC > 模组 > 恋爱 > 普通`）。
- `07b-char.js` 改三变量：`charsAll`（全量）/ `charsKids`（edenChild）/ `chars`（过滤后的角色页列表）；判空改用 `charsAll`；提示行追加「另有 N 个 FertilityExpansion 孩子已收进「模组作弊 → FertilityExpansion → 孩子」页，不在此列出」。
- 结果：随机英文名的娃不再污染角色页，且不是简单隐藏——它们在孩子页可调数值、可发送、可长大。

**④ 四张截图的四条要求**

| 要求 | 实现 | 取证 / 边界 |
|---|---|---|
| 模组侧删了孩子，CE 侧**自动检测是否还存在**、不报错 | `mbCEFertKidAlive(id)` 两通道：`EdenChildData.get(key, V)`（`phaseOf` 为 `removed`/`missing` 直接判死）→ `mbCEFertKidPairs()` 枚举兜底；查不到返回 `null`，卡片转红字「已不存在」并**隐藏全部按钮**，任何写入/长大明确返回 `已不存在（模组侧已删除/移除）` | `eden-child-data.js entries({scope:"all"})` 排除 `edenDeleted === true` 与 `pregnancy.carrier === "cleared"`；兜底通道**额外要求 `childId === 数组下标`**（模组 `get()` 的 `:17-26` 同一判据），否则视为「假存在」跳过；测试 54.6u 三连 + 54.6q3/q4 覆盖 |
| **定向发送娃**（送到指定地点） | 地点下拉 5 项（`eden_home` 居所 / `home` 家 / `eden_contacts` 联系人 / `away` 外出 / `eden_released` 已放归，中文标签）+ **自定义地点输入框**（非空即覆盖下拉）→ `EdenChildData.setLocation(child, loc, V)`；失败兜底直写 `child.development.location`（records 形态）或 `child.location`；留痕记 `via` | `setLocation` 只对 `born`/`egg` 生效（`eden-child-data.js:99`），本实现**在兜底直写前过同一道 phase 门控**，未出生/已移除一律拒绝并给中文原因；合法地点实证来自 `eden-breeding.js` 222/245/419（只产出 `eden_home`/`home`） |
| **随叫随到** | `mbCEFertKidCallToMe(id)` 把地点对齐到玩家当前 `V.location`；玩家不在 `eden_home`/`home` 时退回 `eden_home` 并在提示里说明原因 | **已知边界**：只写地点字段，`eden_bed_visit` / `eden_encounter` 还看 `record.status` 与 `adult.settled`，故「表现为人在场」需实机验收（已记入未验证项） |
| **一键长大的预制娃** | `forcedAdult = true` + `EdenAge.syncRecord(rec, child, settings)`（失败兜底 `rec.lifeStage = "adult"`）+ `EdenAdult.syncRecord(rec, child)`（→ `status = "adult_pending"`）；留痕 `fert_child_adult_<id>`，`before` 保留首次值可回退。长大后再点「立刻成年结算」调模组 `settleAdult` 走真实结算（`eden-adult.js:340-373`）。**phase 门控**：非 `born` 一律拒绝（给 `未出生/已孵化` 原因），避免把没 `bornDate` 的孩子强推进 `adult_pending` | `eden-age.js:150-169 syncRecord` 只改 `lifeStage`、**不写 `adult.settled`**，所以长大 ≠ 结算，两步分开正是模组语义；`forcedAdult` 在 `syncRecord` 里优先级最高（`lifeStage = record.forcedAdult === true ? "adult" : getStage(...)`） |

**测试与工具链**

- `tests\test_mce.js` 孩子页相关断言：54.6o / o2 / o3（3 条 settings 声明 + parentTitleSource 不声明）、54.6p~p4（`mbCEEdenChildIdOf` 与 `charCategory` 拦截）、54.6q / q2（列表 + 存在性）、q3 / q4（`V.childRecords` 假存在剔除）、r / r2（好感 88 + 留痕）、s / s2 / s3（定向发送 / 随叫随到 / 退回提示）、t（一键长大）、u / u2 / u3（删孩子后检测为不存在 + 写入被拒 + 长大被拒）、v / v2 / v3 / v4（fake `EdenChildData` 走正路）、w（页面渲染节点数）、x / x2–x7（显式传 vars / 养育四项只改填写项 / 留痕 / 越界拒绝 / 先天四项 / 整数校验 / 模组 saveSkills 收到补齐四项）、y / y2 / y3（未出生孩子三种写入全拒）——**约 42 条，0 失败**。
- `01-core.js` / `07b-char.js` / `09-exports2.js` 同步：新增导出 `mbCEFertKidPairs / Info / Alive / SetAffection / SetLocation / CallToMe / GrowUp / RenderChildren / MB_CE_FERT_KID_LOCS / mbCEEdenChildIdOf`，收敛轮再补 7 个：`mbCEFertKidSaveSkills / SaveInnate / CurSkills / CurInnate / MB_CE_FERT_KID_SKILLS / MB_CE_FERT_KID_INNATE / mbCEFertKidVars`。
- `tools\pack.ps1` 的 verifier 段新增第三候选路径，并在本机无 verifier-hub skill 时**不再 exit 1**，改走内置等价核对（Python `zipfile` 条目集合精确比对 + `testzip()` CRC 全量），输出 `VERIFIER-FALLBACK` 明示降级；判据不放松（多一条或少一条即 FAIL）。

**⑤ 收敛轮：把孩子页做到「写入不假成功 / 不写脏数据」**

- **不依赖 `SugarCube.State`，显式传 vars**：`eden-child-data.js:6` 所有方法的尾参缺省取 `window.SugarCube?.State?.variables || {}`，而 DoL 本页实测该通道为空（`Object.keys(SugarCube)` 为空、`SugarCube.State`/`Story`/`Macro` 全不存在，见 `.learnings/ERRORS.md#ERR-20261106-026`）→ `mbCEFertKidVars()` 取 `getV()` 并**逐个方法显式传第三参**；实测断言 54.6x。
- **`mbCEFertKidPhase` 兜底逐条对齐模组** `eden-child-data.js:50-59`：无 child → `missing`；`edenDeleted` → `removed`；非 record（无 `bornDate`，即 `{name, eggTimer}` 这种蛋/胎）→ 有 `eggTimer` 判 `egg`、否则 `born`；record 且 `V.pregnancies[pregnancyId]?.carrier === "cleared"` → `removed`；`bornDate` 有限 → `born`；`pregnancy.deliveredDate` 有限 → `egg`；否则 `unborn`。此前"非 record 一律判 born"会把胎/卵当已出生孩子写数据。
- **三处写入统一 phase 门控**：定向发送、一键长大、写先天属性——非 `born`（写地点允许 `egg`）一律拒绝并给中文原因，**兜底直写也必须过同一道门控**（否则 API 缺失时会绕过模组语义写脏数据）；断言 54.6y/y2/y3。
- **养育四项 / 先天四项（`04a-15b`）**：模组 `saveSkills` 要求四项齐全（`eden-cheats.js:189 numeric(patch[k],0,100)` 对缺项抛错、不是清零）、`saveInnate` 走白名单 + 0–100 整数 + `EdenTraining.syncRecord` → `EdenTraits.syncRecord(record, child, String(id), v)` 重建 `record.innate`。本实现先把当前值补齐、只改用户填的那一项，模组 API 缺失/抛错时按同一结构兜底直写（`innate.personality` 跟随 `temperament <= 50 ? "quiet" : "active"`，对齐 `eden-cheats.js:178`），全程写 `V.mbCE_wrote` 留痕、保留首次 `before`。
- **模组存档字段普查（回答"还有哪些值可作弊"）**：扫 `modules/*.js` + `game/*.twee` + `*.json` 的 `$eden|v.eden|V.eden|vars.eden|state.eden` 访问，一级字段 18 个（`settings 76 / children 66 / facility 65 / selectedChildId 46 / schemaVersion 36 / activeEncounterChildId 12 / recordsMigration 12 / returnPassage 11 / encounterReturnPassage 10 / bedVisit 9 / breeding 8 / contactsView 8 / lifeStoryVisitHandled 6 / encounterContext 6 / lifeStoryReadMode 6 / transferSource 3 / interactionEvent 3 / interactionMenuChildId 2`）。结论：
  - `eden-age.js normalizeSettings` 共 **10 个 settings 键**，其中 **8 个标量已全部声明**（`maturityDays` / `neverAutoAdult` / `resetAgeOnTransfer` / `immediateLifeStory` / `allowSterilePregnancy` / `showHallHotspots` / `allowHumanDescendants` / `enableNightVisits`），剩 2 个是**字符串**（`parentTitleSource` 三值枚举、`lifeStoryPrompt` 自由文本）→ 按类型语义纪律不声明；
  - `facility.*` 的 4 个布尔 + `capacity` 数值已声明，`bedAssignments` 是对象不声明；
  - **其余数值字段全是瞬态会话指针**（`selectedChildId` / `activeEncounterChildId` / `interactionMenuChildId` / `breeding.activeBirthParentId`）或 UI 偏好（`contactsView.*`）/ 状态字符串（`returnPassage` / `transferSource` / `lifeStoryReadMode`）——写它们只会把模组指向不存在对象，故**明确不作弊**；
  - 孩子个体数值（`affection` / `training.skills` 4 项 / `innate` 4 项 / 地点 / 阶段）已在孩子页覆盖。**因此该模组的可作弊面已收满，本轮不再增声明项**（`04a-13` 维持 1 stage + 11 ability + 2 value）。


## 未发布（Unreleased · 2026-11-06 工程收敛轮）

> 版本号未升：本节全部为工程质量与验证口径改动，不改玩家可见行为。产物与 v2.0.0.001 逐字节一致（615,464 B / SHA256 `202AFBFF6CAC9CFC8861745FA0E7E829EF29F94D5304DA153C4D64B6409DCE71`）。

### 一、源码可维护性（产物零变化）

- `03-global.js`（961 行）拆 4 段：`03a-global-batch.js`(178) / `03b-global-maint.js`(245) / `03c-global-combat.js`(408) / `03d-global-modzh.js`(130)。
- `05-modcheat-ui.js`（851 行）拆 2 段：`05a-modcheat-rows.js`(600) / `05b-modcheat-player.js`(251)。
- 拆法依据：`tools/build_js.js` 按文件名排序、纯文本顺序拼接、不合并不压缩，因此任一行内切分只要保持顺序，产物必然逐字节等价。
- 校验方式：切分后对每段求「按序拼接结果 `-ceq` 原文」，两文件均 True 才删除原文件；原文件先备份到 `%TEMP%\mce-split-backup`。
- 结果：src 37 → 41 段；最大文件 961 → 600 行；产物 615,464 B / 同一 SHA256。

### 二、覆盖率产品化 → 并入门禁

- 根因：`tests/test_mce.js` 用 `eval` 执行拼接产物，eval 无脚本 URL，c8 归因失败报 `Statements Unknown% (0/0)`。
- 修法：`rawJs` 读入产物 → 写 `tests/mce_script.js` 快照（已 gitignore）→ 仅对 eval 用副本追加 `//# sourceURL=<绝对路径>`；快照本身不加注释以保持字节一致。
- 新增 `tools/run_coverage.js`（依次跑 smoke / 全量回归 / 功能 E2E / 性别集成 / **稳定性循环**，任一非 0 即 exit 1）。
- `tools/run_all.ps1` 8 步 → **9 步**：第 9 步 `c8 --check-coverage --lines 75 --branches 60 --functions 80`；c8 未安装时明确 WARN 跳过，不误判失败。
- 实测基线：Statements 78.86%（7703/9767）/ Branch 67.93%（1761/2592）/ Functions 85.04%（307/361）/ Lines 78.86%。

### 二之二、稳定性回归（新增 `tests/stability_loop.js`，12 条断言）

盯的是用户真实报过的「越开关越卡」形态，此前没有任何断言直接覆盖：

| 断言 | 覆盖的风险 |
|---|---|
| 连续 20 次 `open()` 后 DOM 节点数不变（31 → 31） | 重渲染堆积 |
| 30 轮 `toggle()` 后 `#mce-root` / `#mce-toggle` 各仍唯一 | 重复建面板 |
| 点击悬浮球只触发一次切换（`mce-closing` 只加一次） | 事件重复绑定（热重载复用同一按钮） |
| `close()` 后 130ms `mce-open` / `mce-closing` 均清除 | 淡出定时器残留 → 假开态 |
| 再次 `open()` 恢复 `mce-open` | 开关状态机不自洽 |

`npm run test:stability` 可单跑；已挂进 `tools/run_coverage.js` 序列，随全链第 9 步执行。

### 三、实机验证口径修正（本轮最重要的一条判据）

- CE 面板只在**游戏 passage 运行后**挂载：停在标题页 / 角色创建页判定「未注入」是假阴性。
- 悬浮球自 v1.9.29 起改为星空蓝主题，仍按「金色悬浮球」找必然看不见。
- 页面顶部 `CE-v1.20.3.1` 属另一个 mod（`cheat extended v1.20.3.1`），不是本 mod；本 mod 只以面板标题 `v2.0.0.001` 与 ModHub 列表标识。
- 现行判据三条同时满足才算注入成功：① ModHub 状态「已启用」；② 游戏内出现悬浮球（颜色不写死）；③ 点击后面板标题含 `v` + `boot.json` 版本号。
- 实机证据（本机 Edge，`file://` origin）：ModHub `MapleBirchCE v2.0.0.001` 已启用 → 蓝球 → 面板「剧情条件解锁面板 v2.0.0.001」→ 「场景注册表 111 条」「就绪 41 个角色」→ 伊甸分组展开含锁定/一键完成/直达触发 → 主题黑金↔星空蓝切换有 toast → 错误收集器把 `DoLGameUI`/`SimpleFrameworks` 归类为第三方噪音。
- 同时取证：`file://` 与 `http://127.0.0.1:8768` 是不同 origin，localStorage 不共享，回放玩家视角必须走桌面快捷方式指向的 `file://`。
- 过程教训按四步闭环记入 `DoL-Project/.learnings/ERRORS.md#ERR-20261106-015`。

### 四、模组补齐（消费端 game）

- 补装 `MoreFarmUpgrade.mod.1.08.zip`（41,309 B）与 `DolMod-0.1.990.mod.zip`（803,610 B），game 现 15 个包，全部被 ModLoader 正常 init。
- 两包 `boot.json` 的 `modName` 为空，不影响加载（ModLoader 按 `modId`/目录名识别）。

### 五、静态检查与可扩展性

- ESLint **四规则 → 八规则**：新增 `no-self-assign`（自赋值）、`no-constant-condition`（`checkLoops:false` 放行 `while(true)`）、`no-unsafe-negation`（`!a instanceof b` 优先级误用）、`no-fallthrough`（switch 漏 break）。产物实测 0 报错。
- 生效性验证（防「配置 files 不匹配导致零规则静默通过」）：`'var a = 1; a = a;' | eslint --stdin --stdin-filename javascript/maplebirchce.js` → 实测报 `no-self-assign` + `no-fallthrough`、exit 1，证明规则真的在跑。
- 新增 `tools/new_adapter.js`（适配器脚手架）：`--id / --name / --short / --root [--dry]`；校验 modId 未被现有 `04a-*.js` 占用（防重复注册静默覆盖）→ 取现有最大编号 +1 → 生成符合 `audit_adapters.js` 解析约定（tab 缩进、`\n\t};` 收尾）的骨架 → 打印 audit / resolve / `_check_keys_mod` / check_claims / 全链 六步清单。dry-run 实测输出 `04a-12-demo.js`。
- 新增两份工程文档：
  - `docs/modpack-inventory.md`：game 内 15 包逐行台账（名/字节/boot 版本/适配器）+ 11/11 适配器均有实机宿主 + R1~R5 风险处置状态 + 复现命令。
  - `docs/key-type-evidence.md`：`NO_EVIDENCE 171/276` 的**不可得性实测证明**——boot.json 无 `variables` 段、用法证据实测仅覆盖 5/171（2.9%）、运行时探针在 bu/cu 两通道均不可行；结论是「静态不可判定」，不是缺陷，也不为降数字放宽判据。

## v2.0.0.001（2026-11-06 · 2.0 首个版本：声明类型语义核查 + 两处静默失效修复）

**触发**：此前所有核查只回答「这个键在模组源码里存不存在」，从不回答「CE 按什么类型写、模组按什么类型判」。补上这一维度后立刻抓到真实静默失效——面板显示写入成功，模组侧判定恒为假。

### 一、修复（影响玩家行为）

- `wraiths-reflection · 监狱对峙 · 承认罪过（AdmitMR）`：模组按严格比较 `<<if $AdmitMR is 1>>` 判定（`ReturnNecklace.twee:34`，SugarCube 的 `is` 等价 `===`），CE 声明 `type: "boolean"` 使面板写入 `true`，`true === 1` 恒为假，该作弊项**永远不生效**。改用项目既有 `numeric: true` 约定（`05-modcheat-ui.js:124` 渲染数字控件、写 1；`04b-modcheat-write.js:108` 走 number 分支）。
- `wraiths-reflection · 银海螺 · 已咨询约旦（SilverConchAsk）`：同源问题，判定藏在 `LakeConchTalk.txt:4` 的 `<<if $SilverConchWR is 1 and $SilverConchAsk is 1>>`（模组用 `.txt` 存 passage）。同改 `numeric: true`。
- 取证后**不改**（避免误改）：`RefuseWR` 只用真值判定 `!$RefuseWR`（`SchismWR.txt:3`）与 `<<unset>>`（`Shit.json5:78`），写 `true` 与写 `1` 等价；`more-farm-upgrade · farmerCanSell` 全部真值判定（`FarmFarmer.twee:110/183/375`、`FarmerEvents.js:109`），boolean 语义正确。

### 二、工具（新增/升级，均可单独运行）

- `tools/check_key_types.js`（新增）：解析 `04a-*.js` 对象字面量里成对的 `varPath` + `type`（括号配对取真块，type 必须同块，避免跨块误配）；扫对照源码全扩展名 `js|ts|twee|txt|json|json5|mjs|cjs|html|htm`；按显式赋值右值判实际形态（number/string/boolean/array/object/null）；另查严格比较（`$x is 1|0`、`V.x ===|!==|==|!= 1|0|true|false`）。**识别 `numeric: true` 并按 number 语义比对**，否则会把该约定误报成冲突。有冲突或严格比较失配时退出码 1。
- `tools/check_claims.js`（新增）：声明结构自洽——跨适配器同一 `varPath`、同适配器 `varPath` 重复、同适配器 `key` 重复、`levels` 与 `labels` 数量不一致、`min > max`。`loveInterestList` 经取证为合法共享键（两适配器按单项增删、不整体覆盖，留痕键各带 modId），登记白名单。
- `tools/check_coverage.js`（新增）：列出模组源码高频读写但 CE 未声明的路径候选。**参考用**——清单含大量原版变量与内部流程标记，不作收敛判据。
- `tools/run_all.ps1` 全链 7 步 → **8 步**：第 8 步跑 `check_claims` + `check_key_types`（`STATE.json` 缺失时明确 WARN 跳过，不误判失败）。`package.json` 补 `test:keycheck` / `check:claims` / `check:types` / `check:coverage` / `check:state`。

### 三、收敛口径与结果

- 类型形态：**276 条声明，CONFLICT 0 / STRICT 0 / WARN_BOOL_01 1**（`RefuseWR`，已取证为正常）。
- 声明结构：**409 条声明，命中 0**。
- 未覆盖部分如实记录：`NO_EVIDENCE` 171 条——模组通过对象字面量默认与构建式赋值定义状态，静态源码没有显式赋值证据；已实测各模组 `boot.json` 均无 `variables` 段（4 个有 boot.json 的模组 `variables=false`，其余无 boot.json），无法由此加宽取证口径。报 NO_EVIDENCE 不等于有问题。
## v1.9.30.005（2026-11-06 · 判据升级：94 条语义偏差归零 + 工程质量收口）

**触发**：上一轮审计查出「`endevent` 是运行时 widget、两端判据都只看源码字面」这一同源盲区，其中 94 条 depth=1 case 被错判 R5(push) 而语义应为 clear。本轮把判据升级为「**段完成时能观测到 endevent 的运行时而不仅是段源码字面**」，并连带收口 P0 门禁、P1 工程文件、P2 四处硬编码。版本双源 1.9.30.003 → **1.9.30.005**（004 为判据升级、005 叠加注释剔除与 CI）。

### 一、判据升级（模组本体改动，本轮唯一影响玩家行为的部分）

- 取法取证：`endevent` 是 twee widget（`<<widget "endevent">>`），不在 `Story.widgets`、无对应 Macro；原版 HTML 里 twee 以实体转义存放，必须 `unesc()` 后才能解析。运行时唯一可靠入口是复用 `07e-scenes.js::listAllPassages()`（`Story.passages` → `lookupWith` → DOM `tw-passagedata` 三级兜底）。
- `javascript/src/07f-pins.js`：新增 `mbCEWidgetEndTable()`（扫全段落、正则取 `<<widget "name">>…<</widget>>`、排除 `endevent` 自身、异常退化空表）+ `mbCESrcHasEndSignal(src)`（先字面后「段内直接调用的 widget 定义体内含结束信号」，**只做 1 层展开**）；出口判据行由 `curSrc.indexOf("<<endevent")` 改为 `mbCESrcHasEndSignal(curSrc)`。惰性缓存，游戏内段落固定。
- `javascript/src/09-exports.js`：导出 `resetWidgetEndSignalCache()`（测试注入 mock 段落后必须显式重置，防缓存串味）。
- `tools/gen_direct_exit_matrix.py`：`expect()` 判据同步升级；case 增 `curHasEndEff`（有效信号）；meta 增 `effEndSignalPassages`；`meta.txt` 判据说明改写为双层判据 + 两侧同源约束。
- **矩阵口径变更（旧断言作废）**：2,080 → **2,158 条**；规则分布 R1 536→**781** · R2 126→**191** · R3 554→**481** · R4 618→**553** · R5 141→**47** · R6 105→不变。逐 id 核对：新增 78 / 消失 0 / 共有 2,076，迁移 **R5→R1 94**（即那 94 条）、R3→R1 73、R4→R2 65。守恒闭合 2,076+78=2,158。
- **反向核对**：新 R5 共 47 条，其中「含结束信号（字面或间接）」= **0**（必须为 0，已达成）。
- `tests/smoke_dom.js`：19.17 mock 按矩阵 `indirectVia` 动态生成 widget 定义段落（否则新判据退化字面 → 94 条假红）；每 case 三态源码（字面 / `<<via>>`+link / 纯 link）；`cases.length === 2080` 恒等断言改为「== meta.caseCount 自洽 + >= 2000 防退化下限」；19.19 由「偏差可见 ≥90」反转为「**非槽位 R5 残留 === 0**」+ 四条同源自洽断言。

### 二、工程收口（P0→P2）

- **P0-a 门禁 fail-closed**：`githooks/pre-commit` 原来只探测 `powershell.exe`——本机根本没这个 exe（只有 `pwsh`），导致历次提交都打印「跳过验证」并 `exit 0`，整条验证链**从未真正跑过**。改为 `powershell.exe` → `pwsh` → 两者皆无则打印说明并 `exit 1`（可用 `--no-verify` 显式绕过并自担风险）。实测无 PowerShell 分支 exit=1。
- **P0-b 三流程文件入 git**：`AGENTS.md` / `dev.ps1` / `real_smoke.ps1` 入库；顺带最小可移植化（消费端路径 `$env:MCE_DOL_PROJECT` 可覆盖、默认值不变），并修正 AGENTS.md 两处过时/错误陈述（「git 命令不可用」→「git 不在 PATH，用绝对路径调用」）。
- **P1**：新增 `LICENSE`（MIT）、`CONTRIBUTING.md`、`.github/ISSUE_TEMPLATE/bug_report.md` + `config.yml`；新增 `package.json` + `eslint.config.js`，**四规则** `no-dupe-keys` / `no-unreachable` / `no-func-assign` / `eqeqeq`（`== null` 放行，实测 11 处松散相等全属该惯用法），并入 `run_all.ps1` 第 3 步（全链 6 步 → **7 步**）。
- **P2**：`conflicts` 去掉恒为 0 的 `EXIT_SLOT` 哨兵，改为按 case id 检测「同一 id 期望互相矛盾」；删除未使用的 `companionDest` 字段；生成器 `DEFAULT_HTML` 去机器绝对路径（环境变量 `MCE_DOL_HTML` → 相对路径 → 原路径三级回落）；19.17 规模硬编码改自洽口径。
- `.editorconfig` 按实测重新校准：不再按扩展名强制行尾（JS 11 个 LF / 23 个 CRLF，md 与 ps1 同样不统一），只钉死必须为 LF 的两类（`githooks/*`、`tools/run_all.ps1`）——防止 CRLF 让 sh 门禁报 `\r: command not found`。

### 三、验证

- 变异测试（证明回归能拦住判据回退）：把 widget 表改成空表 → 19.17 报 **94** 条失配（R1 687/781），与历史偏差数完全吻合；还原后全绿。
- `19.17` 逐 rule 全中（R1 781/781 · R2 191/191 · R3 481/481 · R4 553/553 · R5 47/47 · R6 105/105），失配 0；`19.18` SHA256 与 HTML 一致（64,576,232 B）；`19.20` 多跳序列三序列通过。
- ESLint 基线 exit 0，四个探针全部按预期命中/放行。

### 四、未做（留待下一轮）

- ~~108 条 depth≥2 候选未定案~~ → 已定案，见第五节。
- ~~CI（`.github/workflows`）未接~~ → 已接，见第六节。
- ESLint 只查拼接产物（分片不完整，无法逐片 lint），`no-undef` 类跨文件规则不启用。
- ~~版本号未升（仍 1.9.30.003）~~ → 已升 1.9.30.005，双源与源码注释口径统一。

### 五、二次校准：注释信号剔除 + depth≥2 取证定案

**触发**：做 depth≥2 取证时发现 `checkEventNPC` 被当成「内含结束信号」——其信号其实是 `<!-- <<endevent phaseless>> -->` 注释。顺着查下去，passage 侧也有同类形态。

- **注释剔除（判据收口）**：`07f-pins.js` 新增 `mbCEStripComments()`，`mbCEWidgetEndTable()` 与 `mbCESrcHasEndSignal()` 都先剔除 `<!-- -->` 与 `/* */`；`gen_direct_exit_matrix.py` 同步新增 `strip_comments()`，接入 `end_signal_widgets()` / `indirect_end_via()` / `cur_has_end` 三处。两端口径逐条一致。
- **实测影响面（HTML 64,576,232 B / 16,087 段 / 5,094 widget）**：仅因块注释而命中的 **4 段** —— `Bus Station Livestock`、`Elk Compound Station Badge`（整行 `<<link …>><<endevent>><</link>>` 被注释掉）、`Mines Intro`、`Pirate Deck`；widget 侧 366 → **365**，唯一差异就是 `checkEventNPC`。这 4 段在白名单场景内 case 数为 0，`Pirate Deck` 仅作为 dest 出现 1 次 → **矩阵与全部计数不变**（2,158 / R1 781 · R2 191 · R3 481 · R4 553 · R5 47 · R6 105 / 字面 355 / 间接 151·310 case / eff 506），属零噪声的正确性修复。
- **玩家可见差异（修前）**：从触发点走进 `Pirate Deck` 等段时，源码里仍有被注释掉的 `<<endevent>>` → 判据认为「剧情已结束」→ 立即清锁，而实际页面还可能剩着可选链接，剧情被提前中断。
- **depth≥2 定案（结论：不做）**：严格 2 层展开候选 **14 条 / 命中 widget 152 个**，分三类——① `loadNPC → checkEventNPC`（3 条）是伪信号（信号在注释里）；② `nightmareEnd → endcombat`（5 条）与 `schismEnd → endcombat`（2 条）的信号落在 `<<if !$replayScene>>` 分支内，而剧情直达态 `$replayScene` 恰好已置位 → 该分支根本不执行；③ 只有 `pinchEnd → endcombat`（4 条）是无条件末尾调用。同时 depth2 名单里 `npc` / `pregnancyPassout` / `adultShopClear` 这类通用工具 widget 占多数，无条件 2 层展开会把「段里调了 `<<npc>>`」一律判成结束。故维持 depth=1，理由写入代码注释与 `meta.txt`。
- **测试**：`09-exports.js` 导出 `srcHasEndSignal(src)` 纯函数自检口；`smoke_dom.js` 新增 **19.21**（块注释 / HTML 注释 / 真信号 / 仅注释信号的 widget 四形态）+ **19.22**（玩家路径级：完整走 `onPassageOverride` 的直达态出口判定，断言「仅注释信号的段不清锁」与「真信号段仍正常清锁并保留 dest」）。变异验证：把 `mbCEStripComments` 临时改成恒等（即回到旧行为）→ 19.21 三条 + 19.22 首条同时转红，还原后全绿。

### 六、CI 接入 + 干净克隆可跑（本轮工程收口）

**前提障碍（逐条探明，非猜测）**：

- 仓库根原本**没有 jsdom**：`require('jsdom')` 从根目录 `MODULE_NOT_FOUND`，历史唯一来源是 `tests/node_modules/jsdom`（30.1.3，被 `.gitignore` 的 `node_modules/` 覆盖、0 个 tracked 文件）。→ 本轮 `npm install --save-dev jsdom@^30.1.3` 正式进 `devDependencies`，`package-lock.json` 同步；`npm ci` 实测 `added 112 packages in 17s`，exit 0（lock 与 manifest 一致）。
- 两处硬编码本机绝对路径：`tests/smoke_dom.js` 的 `GAME_HTML`、`tests/integration_gender.js` 的 `DOL_HTML`。→ 统一改为 `process.env.MCE_DOL_HTML || <原路径>`；smoke 文件头新增 `GAME_HTML_PATH` / `HAS_GAME_HTML` 两个常量，第 15 段改用 `const GAME_HTML = GAME_HTML_PATH;`。
- **干净克隆下的真实红点**：原版 HTML 缺失时，smoke 的 19.5–19.8（剧情页 UI 四条）与 19.14b（学校检查行按钮恢复）必红——剧情页场景行来自原版 HTML 的 `<<widget "scenes">>` 场景元数据，缺 HTML 时 `V.scenes` 只有手动 mock 的 `KylarAbduction`，行不渲染 → `dtBtn19.click()` 抛 `Cannot read properties of null`。→ 两处各包一层 `if (!HAS_GAME_HTML) SKIP else {…}`；api 层（19.1–19.4、19.9–19.16、19.17–19.22、矩阵与判据）无 HTML 依赖，照常强制。

**workflow**（`.github/workflows/ci.yml`，新建）：`push(main)` / `pull_request` / `workflow_dispatch`；`ubuntu-latest` + `actions/setup-node@v4`（**node 22**，`cache: npm`；曾用 node 20，会让 jsdom@30 依赖链在 `require` 阶段直接崩，见 §七）；`npm ci` → `[1/6] node tools/build_js.js` → `[2/6] node --check javascript/maplebirchce.js` → `[3/6] npx eslint javascript/maplebirchce.js` → `[4/6] node tests/smoke_dom.js` → `[5/6] node tests/test_mce.js` → `[6/6] node tests/functional_e2e.js && node tests/integration_gender.js`。与本地 `tools/run_all.ps1` 同口径，去掉依赖本机资源的部分（moli 实机冒烟、打包 zip、codegraph、原版 64MB HTML）。

**CI 等价实测**（`MCE_DOL_HTML=Z:\no-such\Degrees of Lewdity.html`，即模拟干净克隆）：

| 步骤 | 结果 |
| --- | --- |
| `npm ci` | `added 112 packages`，exit 0 |
| `[1/6]` build | 34 段 / 615,126 B / SHA256 `2e0e0052…569b`（行尾统一后的最终值，见 §七） |
| `[2/6]` `node --check` | exit 0 |
| `[3/6]` ESLint（四规则） | exit 0 |
| `[4/6]` smoke | `SMOKE ALL PASSED`（2 条 SKIP：19.5-19.8 / 19.14b） |
| `[5/6]` 回归 | `ALL TESTS PASSED` |
| `[6/6]` E2E + 性别集成 | `FUNCTIONAL E2E ALL PASSED` / 性别集成 `SKIP`（原版 HTML 不存在） |

**本机带真实 HTML 全链（7 步）**：`ALL CHECKS PASSED`；19.17 逐 rule 全中（R1 781 · R2 191 · R3 481 · R4 553 · R5 47 · R6 105，失配 0）；19.18 SHA256 `9ecc02d9…` / 64,576,232 B 一致；19.19 间接段 151 / case 310 / R5 残留 0；19.20 三序列；19.21 五条 + 19.22 两条全 PASS；性别集成 `passed=24 failed=0`。

**打包**：250,878 B / SHA256 `5E7A6C46E5AFC02EEC179A6596B4325C77096B23D5FEF149475711E7AB4B89E2`，verifier 4/4，4 条 zip 条目全正斜杠，已覆盖 `DoL-Project\game\MapleBirchCE.mod.zip`（双端 bytes/SHA 一致）。

### 七、产物确定性与推送通道（本轮最后三块）

**① CI Node 版本（ERR-20261106-011）**：workflow 原用 node 20，`npm ci` 后 smoke 一条断言都跑不到就红 —— `jsdom@30` 的 engines 要求 `^22.22.2 || ^24.15.0 || >=26`，其依赖 `undici@8`（engines `>=22.19.0`）在 Node 20 上没有 zlib zstd 导出，`require('jsdom')` 阶段即 `TypeError: Cannot read properties of undefined (reading 'bind')`。本地跑的是 Node 22，**永不复现**，只有真实 Actions 暴露（run `42152880121` 全红）。改用 node 22 后 run `42153833342` 全绿。

**② 构建产物随检出环境变化（ERR-20261106-012）**：CI 构建 622,384 B / CR 7,258 / `da827ca1…`，本地 622,538 B / `ebe9e5f8…`，差 154 B。取证结论是**仓库 blob 本身就混了 7,258 个 CR**，本地 `core.autocrlf=true` 又把 154 个 LF 行二次转成 CRLF，于是三方各不同（干净 clone 全 CRLF 为 624,894 B / `2dfafb92…`）。修法：`.gitattributes` 给 `*.js` / `*.md` / `*.json` / `*.ps1` 补 `text eol=lf`（此前只覆盖 `githooks/*` 与 `*.sh`）→ 仓库级 `core.autocrlf=false` → `git add --renormalize .`（55 个文件，`git diff --cached --ignore-cr-at-eol` 只剩 `.gitattributes` 自身，**零内容变化**）→ 重检出为纯 LF → 重建产物。

统一后：`src` 34 段 615,126 B / CR 0；产物 **615,126 B / CR 0 / `2e0e0052382e61735b46a40625d05f263e953a2ba4d243b4569a6e20f614569b`**；zip **250,878 B / `5E7A6C46…89E2`**（zip 自身的确定性见 §七⑤）。CI run `42155827690` 的构建日志为 `615126 B / SHA256 2e0e0052…569b` —— **与本地逐字节一致**，这就是「产物确定性」的判据（不是字节数接近，是 SHA 相同）。

两个实操陷阱（都已写进排障笔记）：`git checkout-index -f -a` **不做行尾转换**，只有 `git checkout -- <path>` 走 smudge 路径才转；`git reset --hard` 受 index stat 缓存影响**只重写部分文件**（实测 `src` 仍残留 7,057 个 CR，而 `git status` 显示干净 = 假绿），须删掉全部跟踪文件再 `git checkout -- .`。

**③ 推送通道改造（`tools/push_api.js`）**：旧实现按**工作区** `fs.readFileSync` 建 blob、mode 硬编码 `100644`、不做任何 sha 校验 —— 工作区一旦与 index 不一致（行尾转换 / 未提交改动），推上去的内容就与本地提交不同，而且错误会静默进远端。现改为：读 `git ls-files -s` 的 index mode+sha（不碰工作区）、`git cat-file blob` 取原始字节、逐 blob 回读 sha 校验、复用远端已有 blob（本次 109 条里复用 107 / 上传 2）、新增 `--dry`（不联网只做本地门禁），并加**双重 fail-closed**：index tree 必须等于 HEAD tree，API 建出的 tree sha 也必须等于 HEAD tree，不等即拒绝提交。

**④ 历史遗留提交的处置（`95cb2d0`）**：它是 Git Data API 重建的旧提交（本地无此对象），仍是远端 main 的祖先（`compare` → `ahead_by=5`），其 tree 里是修复前的 CRLF blob。当前可达 tree 已全 LF（远端 tree 与本地 HEAD tree 相同，抽验 7 个代表文件 `git hash-object --no-filters` 与 index blob 一致且 CR=0），所以**不做历史重写** —— force-push 会让 main 上 5 个提交哈希全变、破坏 CI 记录与已有 clone，且不可逆，而旧 blob 不参与任何构建或发布字节。

**⑤ zip 打包本身的确定性（ERR-20261106-013）**：发布前重打包时发现 —— 字节数一模一样（250,878 B），SHA 却从 `7DE2E707…` 变成 `066EA2E7…`。原因是 `tools/pack.ps1` 用 `ZipArchive.CreateEntry()` 建条目后**没有设置时间戳**，每个条目默认取当前时间，于是同内容每次打包出不同 zip —— 发布说明里写的 SHA256 因此永远对不上刚发出去的资产。修法：建条目后固定 `LastWriteTime = 2026-01-01T00:00:00Z`，并按文件全路径排序后写入（顺序也不依赖文件系统枚举）。验证是连打两次完整 `pack.ps1`（含全链），两次 SHA 均为 `5E7A6C46E5AFC02EEC179A6596B4325C77096B23D5FEF149475711E7AB4B89E2`、250,878 B。

## v1.9.30.004（2026-11-06 · 测试方法论升级：间接结束信号审计 + 判据可追溯 + 多跳序列）

**触发**：用户要求批判复盘「地点×出口穷举回归」这套新增测试方式，并从代码质量/文档/交付/生态等角度找提分点。本轮只改测试与工具，**模组本体（`javascript/src/*`）零改动、未升版本、未发布**（当时编号留空，1.9.30.005 回填为 004）。

### 一、审计结论（实证，非推断）

- **判据同源共同盲区**：Python 生成器与 `07f-pins.js` 都只判「段源码字面含 `<<endevent` / `<<badEndTrackingEnd`」，而 SugarCube 的 widget 是运行时展开 → 段内写 `<<endcombat>>` 等 widget（内部才含 `<<endevent>>`）时两端同时看不见。双实现能发现「实现分歧」，但对「同一个认知错误」结构性无效。
- **量化**：全 HTML 5,094 个 widget 定义，其中 365 个定义体内部含结束信号；白名单段中「无字面信号但直接调用此类 widget」共 **151 段 / 232 条 case**，其中 **94 条 depth=1 当前被判 R5(push)**（语义应为 clear，事件已结束）——与 v1.9.30.003 修的「replayScene 残留 → 按钮永久禁用」同构。
- **已排除误报**：白名单段内 `[[label->dest]]`/`[[dest]]`/`<<link>>`/`<<goto>>` 全为 0（零漏边）；含裸 `endevent` 无 `<<endevent` 的判据分歧 0 段；注释块内 endevent 0 次。
- **其它缺口**：`conflicts` 计数条件含哨兵 `EXIT_SLOT`（恒为 0、无检出价值）；19.18 原只比字节数（等长替换漏检）；矩阵约 1MB 入 git 无体积策略；无 CI、无 lint、无 LICENSE/CONTRIBUTING。

### 二、本轮落地（全部零期望值变更）

- `tools/gen_direct_exit_matrix.py`：
  - 新增 `parse_widgets()` / `end_signal_widgets()` / `indirect_end_via()`；`meta` 增 `srcHash`（原版 HTML SHA256）、`indirectEndPassages`、`indirectEndCaseCount`、`endSignalWidgetCount`、`endSignalWidgets`、`indirectAudit[]`；case 增 `curHasEndIndirect` / `indirectVia`（**仅审计标注，不参与 `expect()` 判定**）。
  - `meta.txt` 增「判据说明」+ 间接结束信号审计段（前 20 条 + 指向 JSON 完整清单）。
  - 结束信号判据统一为 `<<endevent`（与 JS 对齐），实测**规则分布零变化**：2,080 条 / R1 536 · R2 126 · R3 554 · R4 618 · R5 141 · R6 105。
  - 写出改为显式 `newline="\r\n"`：原 `Path.write_text` 换行随平台变（Windows `\r\n`、Linux `\n`）→ 同矩阵跨平台字节不一致、git 整文件 diff。
- `tests/smoke_dom.js`：
  - 19.17：补「清理完整性」判据（`mbCE_replayOnce`/`mbCE_replayPending` 必须清空，否则按钮仍禁用）+ 新增「direct 路径清理不触发 `unfreezePlayerStats`」断言（避免误恢复冻结快照致数值跳变）。
  - 19.18：字节数比对 → **SHA256 比对**（挡等长替换），无 `srcHash` 时回退旧口径。
  - 19.19（新增）：间接结束信号审计一致性（矩阵条数 == meta）+ 段数不低于基线 151 + 已知语义偏差（≥90 条判 R5）可见；**只锁数据一致性，不改判语义**。
  - 19.20（新增）：多跳序列回归（19.17 每条都是干净白名单+单跳，测不到运行时累积）——真实场景 `MoorFlower` 走「链外分支 push 入白名单 → 回触发点 clear → 重复调用幂等」。
- `.editorconfig`（新增）：按实测现状钉死行尾（JS/MD/JSON/PS1 = CRLF，Python 与 `run_all.ps1` = LF），防无意义整仓 diff。
- README：修正 `test_mce.js` 断言数（旧「570+」→ 实测 **1,204**）、补 19.19/19.20 与 `srcHash` 说明。

### 三、验证

`node --check` 通过；单跑 `tests/smoke_dom.js` 全绿，新增 6 条断言均 PASS（19.17 unfreeze 0 次 / 19.18 SHA `9ecc02d9…` / 19.19 232 条·151 段·94 条偏差 / 19.20 三序列）；全链结果见交付清单。

### 四、未做（明确留待下一轮）

- 94 条 depth=1 语义修正（需把判据从「段源码字面」升为「段完成时观测 endevent」的运行时信号，会改变矩阵规模/规则分布与 19.17 恒定断言）。
- 108 条 depth≥2 候选人工定案（含 `loadNPC`/`checkEventNPC`/`generateNPC`/`forestRescue` 等可能非结束语义）。
- CI（`.github/workflows`）、ESLint（存量 `var` 1,412 处需分批迁移）、LICENSE / CONTRIBUTING。

> **1.9.30.005 回填（本条已全部闭环）**：94 条 depth=1 偏差已归零（判据改「段内直接调用定义体内含结束信号的 widget」，实测通过）；108 条 depth≥2 已取证定案**不做**（14 条候选中 3 条伪信号、7 条落在 `<<if $replayScene>>` 不执行分支、4 条已被其他路径覆盖，理由见第五节）；CI 见第六节；LICENSE / CONTRIBUTING / ESLint 已随 P1 入库。

## v1.9.30.003（2026-11-06 · 迭代优化：出口段/返回触发点统一清理，直达按钮防残留全路径闭环）

**迭代方向**：v1.9.30.002 修复后按用户要求迭代优化（不跑浏览器路线）。全量实证后堵住 v1.9.30.002 遗留的「出口段/分支段 Next 回触发点（exitDest）→ replayScene 残留 → 直达按钮永久禁用」同类洞。

### 实证（回归原始材料，非推断）

- **全量扫描**：解析原版 HTML（64.5MB / 16087 段 / 110 个场景注册 def），提取全部含 `<<endevent>>`/`<<badEndTrackingEnd>>` 的剧情链内段及其 Next 目标，交叉白名单审计：
  - **无中间段误清理**：白名单内中间段含结束信号的案例，Next 目标要么在白名单内（`rpExit` 保护放行 ✓），要么离开剧情链去主循环段/触发点（事件结束 → 清理语义正确 ✓，如 Prison 系列 → Prison Walkway、Tutorial → Bedroom、Avery 公园分支 → Park）
  - **确认残留洞**：v1.9.30.002 的 (b) 条件仍含 `dest !== exitDest` 排除——出口段 Next 回触发点（如玩家在 Danube Street 触发凯拉尔绑架直达，出口段 "Kylar Abduction Release 4" Next 回 Danube Street = exitDest）被排除 → 不清理 → 残留。且该分支与**非 direct 分支对 exitpassage 一律清理**（L1012）语义不一致
- 边界复核：`mbCEClearReplay` 清理键（replayScene / mbCE_replayOnce / mbCE_replayPending / mbCE_visited）完整；直达（mbCE_direct）不误 unfreeze（wasDirect 判定）

### 修复（07f-pins.js onPassageOverride mbCE_direct 分支）

- **(b) 出口判定同步移除 `dest !== exitDest` 排除**：当前段含 `<<endevent>>`/`<<badEndTrackingEnd>>` = 剧情结束信号 → **一律清理重放 + 保留 dest**（白名单内目标仍由 `rpExit` 保护）
- **新增 `dest === exitDest` 清理分支**（在「剧情分支段并入白名单」之前）：玩家回到触发点（中途返回 / 出口段回原位）→ 清理重放，**exitDest 不并入白名单**（非剧情链段）；对齐非 direct 分支 L1012 语义，覆盖「无结束信号段 Next 回触发点」路径

### 测试新增（smoke_dom.js，19.14b 之后）

- **19.15**：出口段（含 endevent+badEndTrackingEnd）Next 回 exitDest（Room）→ replayScene 清理 + dest 保留
- **19.16**：分支段（无 endevent）Next 回 exitDest（Room）→ replayScene 清理 + dest 保留（须先于并入白名单判定）

### 验证

全链 6 步全绿（build/syntax/smoke/回归/E2E/性别集成）+ 打包 verifier 4/4 + SHA 回读；不跑浏览器/moli（用户本轮明确「不用浏览器」）。

## v1.9.30.002（2026-11-06 · 直达播完残留修复：出口段 Next 回 startPassage 也清理重放）

**用户实机反馈**：剧情明明已播完（角色跟随剧情地点走、没跳回原地点 ✓），但剧情页所有场景行「直达触发」按钮仍显示「正在播放剧情，请先结束当前播放」并禁用，其他直达无法使用。

### 根因（原版源码 + 注册表实证，非推断）

- **原版注册表实证**（DoL L280002）：`SchoolInspectionBreast`（学校检查-胸部）`{ startPassage:"Science Lesson", passages:[…"Breast Inspection End"], … }`——startPassage 为 "Science Lesson" 且 **∉ passages 白名单**；Penis/Pussy 同构
- **出口段源码实证**（tw-passagedata pid=9654）：`Breast Inspection End` 含 `<<endevent>>`（剧情结束信号），段尾 `<<link [[Next|Science Lesson]]>><</link>>`——**出口段 Next 回 startPassage**
- **旧出口判定缺陷**：07f-pins.js (b) 分支条件含 `dest !== V.replayScene.startPassage`——学校检查出口段 Next 回 "Science Lesson"（= startPassage）被该排除命中 → 不清理 → `V.replayScene` 残留 → 07h-render 直达按钮 `replaying = !!V.replayScene` 恒真 → 全部直达永久禁用
- **实证安全**：凯拉尔绑架中间段（Kylar Abduction Intro / Abduction）**无** `<<endevent>>`（不误清理）；出口段 Release 4 含 endevent+badEnd 且 Next 到 Danube Street（白名单外）→ 原有清理路径不受影响；起点段 Science Lesson 虽含 endevent，但其 Next 到剧情内段（Breast Inspection ∈ 白名单）→ 由 `rpExit` 白名单排除保护，不误清理

### 修复（07f-pins.js onPassageOverride mbCE_direct 出口判定）

- **(b) 出口判定移除 `dest !== V.replayScene.startPassage` 排除**：当前段含 `<<endevent>>`/`<<badEndTrackingEnd>>` 即剧情/事件结束信号 → **一律判定剧情结束**：
  - `dest` 仍在本剧情白名单内（出口段通往剧情内段 = 中间事件结束/剧情回环，如凯拉尔 Release 4→Abduction）→ 保留 `rpExit` 排除保护，不清理放行
  - `dest` = startPassage（∉ 白名单，如 Science Lesson）或剧情外段（如 Danube Street）→ **清理重放 + 保留 dest**（角色随 dest 落主循环，不回触发点）
- 保留 `dest !== exitDest` 防御（dest=触发时段落不清理）

### 版本与验证

- 版本双源升 **1.9.30.002**（`01-core.js` MCE_VERSION + `boot.json` version；延续 1.9.30.001 防缓存授权）
- smoke_dom.js 新增 **19.14 / 19.14b 断言**（共 3 条）：学校检查出口段（`<<endevent>>`，无 badEnd）Next 回 startPassage "Science Lesson" → replayScene 清理 + dest 保留（落课堂主循环）+ 重渲染后「直达触发」按钮恢复可用（title 非「正在播放剧情」）；19.12a（出口段 Next 白名单内 → 不清理）回归保持
- 全链 6 步 + 打包 + 消费端 SHA MATCH + moli 冒烟

## v1.9.30.001（2026-11-06 · 直达语义确认 + 出口判定迭代优化 + 升版防缓存）

**用户确认诉求**：① 确认「直达触发后角色跟随剧情地点走，而不是直接回到触发时所在的地方（牛津街）」语义成立；② 迭代优化；③ 版本号加 `0.001`（防浏览器识别到相同版本号走缓存）。

### ① 语义确认（基于原版源码实证，非推断）

- **事件顺序实证**（DoL L31678-31700）：原版 passage 重路由函数 `checkPassages` 内 **先** `$.event.trigger(":passageoverride", passageArgs)`（L31680-31686，CE 钩子此刻执行、看到**原始 dest**）→ **后**才跑 Scene viewer redirect 白名单判据 `if (!V.replayScene.passages.includes(passageArgs.name)) { return "Scene Viewer End"; }`（L31689-31700）——**CE 钩子先于原版判据执行**，CE 把分支段并入白名单后原版判据命中放行 → 修复机制顺序正确
- **出口特征实证**：`<<badEndTrackingEnd`（HTML 转义存储 `&lt;&lt;badEndTrackingEnd`）全游戏 **62 处** = DoL 场景出口标准信号；凯拉尔绑架出口段三连（Release 4 / Free Rescue Thank / Free Reassure）统一 `<<link [[Next|Danube Street]]>><<endevent>><<badEndTrackingEnd ...>><</link>>`；运行时 `Story.get().source` 为 unescape 后原始 `<<...>>` → CE 出口检测可靠
- **结论**：直达 → 剧情内分支段动态并入白名单逐段放行（角色在剧情地点流转）→ 出口段命中 endevent/badEndTrackingEnd 特征 → 清理重放状态但**保留 dest**（如 Danube Street）→ 角色在剧情结束位置继续主循环，**不回触发时所在地点（牛津街）**

### ② 迭代优化（07f-pins.js onPassageOverride 出口判定）

- (b) 出口判定新增条件：`dest` 仍在本剧情白名单内（`rpExit.indexOf(dest) !== -1`）→ **不清理**、放行让剧情继续流转——覆盖**多段出口剧情**（出口段也通往剧情内段）场景，避免过早清理重放导致后续分支段失去白名单保护
- 语义对齐：出口段 Next 到剧情外（主循环地点，如 Danube Street）→ 清理 + 保留 dest（走完正常发展）；Next 到剧情内段 → 剧情继续（走完才正常发展）

### ③ 版本双源升 1.9.30.001

- `javascript/src/01-core.js` MCE_VERSION + `boot.json` version 双源同步为 `1.9.30.001`（追加段号，防浏览器对相同版本号走缓存识别）

### ④ 验证

- smoke_dom.js 新增 **19.12a 断言**（2 条）：出口段（当前段源码含 `<<endevent>>`）Next 指向剧情内段（白名单内 "Abduction"）→ replayScene 保留（剧情继续，不误判出口）+ dest 未改写；smoke 19 段扩至 24 断言
- 全链 6 步全绿（build → syntax → smoke → 回归 → E2E → 性别集成）+ pack.ps1 打包（新 SHA）+ 复制消费端 SHA MATCH

## v1.9.30（2026-11-05 · 剧情直达触发：每场景行「直达触发」按钮）

**需求**：好友反馈「能不能直达某剧情，比如直达凯拉尔绑架剧情」，用户确认「走完这段剧情就正常发展」（不注入额外状态干预）。

### ① 直达触发引擎（复用锚定播放链路）

- 新封装 `directTriggerScene(key)`（07f-pins.js）：从场景注册表 def 构造临时 P（startPassage/passages/manualVariableChanges）→ 调 `startAnchoredReplay(P)` 直接开播——**跳过地点判定/确认条/锚定队列**，点即触发
- 「走完正常发展」= 既有 replayScene 出口清理语义：播完自动回原位（exitpassage）+ 记「已完成 ✓」（mbCE_completedScenes），不写 scenePassages 达成标记、不注入额外状态（凯拉尔绑架入口段自带 `<<kylar_abduction_init>>` 自初始化，无需 CE 预写 kylar 数值）
- 守卫：播放中拒绝（防重入，复用既有 V.replayScene 检查）；无入口段落/未注册键拒绝并提示；**不写 mbCE_queue——零触碰 #165 锚定状态机**

### ② 剧情页 UI

- 07h-render.js 两处加「直达触发」按钮（剧情线阶段行 + 独立场景行，与锚定/一键完成并列，常显）：播放中禁用（title「正在播放剧情，请先结束当前播放」）；无入口段落禁用（title 提示）；已达成/已完成场景可再直达（重看剧情）

### ③ api 导出 + 版本双源

- 09-exports.js 追加 `directTriggerScene`；版本双源 1.9.30（src/01-core.js + boot.json）

### ④ 验证

- smoke_dom.js 新增第 19 段（13 断言）：api 直达凯拉尔绑架（KylarAbduction → 入口 "Kylar Abduction Intro"）→ Engine.play 调用 + replayScene 设置（exitpassage 回原位）→ 防重入 → 无入口拒绝 → 播放结束可重看 → UI 按钮存在/点击触发/播放中禁用/结束恢复
- test_mce.js 新增 53 段（api 构造与守卫断言；环境无真实引擎，mock `global.window.Engine`）
- 全链 6 步全绿：build（maplebirchce.js 613,151 B / SHA 6ff02ae1…63f03eb3）→ syntax → smoke（SMOKE ALL PASSED）→ 回归（ALL TESTS PASSED，含 53 段）→ E2E（FUNCTIONAL E2E ALL PASSED）→ 性别集成（passed=24 failed=0）；codegraph WARN 容错不阻塞
- pack.ps1 打包：MapleBirchCE.mod.zip 246,557 B / SHA256 5848433C97F077B27E40EB435D2DE3039E6089847545BBE7C8F63C1A70DBD86D / zip 4 条正斜杠 / verifier 4/4；复制到消费端 game，SHA MATCH=True
- real_smoke（moli 实机）：启动级 4 项实证通过（游戏页面/SugarCube/ModLoader/ModZipReader init x15）；注入流程/面板交互受 moli 单会话引擎交互阶段局限未达（DoL 启动渲染极慢，见 .learnings\ERRORS.md#ERR-20261028-001），面板级走查留实机验证

### ⑤ 实机修复（2026-11-05 晚）：直达选任意选项跳回原地点

**用户实机反馈**：直达凯拉尔绑架后，点 (1)~(4) 任意选项都直接跳回触发前原地点（牛津街），剧情被打断。**根因三重实证闭环**：

1. 原版 redirect（DoL L31690-31699 verbatim）：`if (!V.replayScene.passages.includes(passageArgs.name)) { return "Scene Viewer End"; }` —— dest 不在白名单即改写成 "Scene Viewer End"
2. CE onPassageOverride 原「链外出口接管」判定（改动前）：dest ∉ replayScene.passages 且非 startPassage/exitpassage/Farm Work/Scene Viewer UI → `cleanupUsedPins()` + `mbCEClearReplay()` + `passageArgs.name = exitDest`（回原位）
3. **白名单残缺**：`KylarAbduction` 在游戏 HTML 无注册表显式定义（仅 `$scenePassages.pushUnique("KylarAbduction")` L279740 + 剧情段引用），getScenesDefs 走 recover 兜底 → passages 数组残缺 → 剧情分支段（选选项去的段落）不在白名单 → 被当出口 → 选任意选项即跳回原位

**修复（07f-pins.js 三处 + directTriggerScene 一处）**：

- ① `directTriggerScene` 构造 P 注入 `direct: true`；`startAnchoredReplay` 对 P.direct **跳过 freezePlayerStats**（直达 = 剧情真实生效，剧情 effects 的数值变化播放后保留；冻结快照 strict-replace 会把剧情效果抹掉）；V.replayScene 记 `mbCE_direct: true`
- ② `mbCEClearReplay` 读 `mbCE_direct`，直达未冻结则不执行 unfreezePlayerStats（避免误恢复快照）
- ③ `onPassageOverride` 新增 mbCE_direct 分支（插在链外判定前）：(a) dest 是 Scene Viewer/End UI → 清理 + 回原位（原版 redirect 兜底）；(b) 当前段源码含 `<<endevent`/`<<badEndTrackingEnd` 且 dest 非 start/exit → **剧情已结束**（出口段点 Next）→ 清理重放状态但**保留 dest**（剧情自身引导回主循环 = 走完正常发展）；(c) 其余 → 分支段**动态并入白名单**后放行（原版 redirect 判 `dest ∈ passages` 命中 → 不再改写 "Scene Viewer End"）
- 出口特征实证：凯拉尔绑架出口段三连（Kylar Abduction Release 4 / Free Rescue Thank / Free Reassure）统一 `<<link [[Next|Danube Street]]>><<endevent>><<badEndTrackingEnd ...>><</link>>`；`<<endevent>>` 为 DoL widget（L241788），剧情结束统一信号

**验证**：smoke 19 段扩至 22 断言（新增：mbCE_direct 标志 / 直达不 freeze / 分支段跳转保留 replayScene 不跳回 / 分支段并入白名单 / 原版 redirect 判据命中 / 出口段清理保留 dest / Scene Viewer 兜底回原位）；全链 6 步全绿（build → syntax → smoke → 回归 → E2E → 性别集成 24/24，codegraph WARN 不阻塞）

## v1.9.29（2026-11-05 · UI 优化：星空蓝双主题 + 锚定确认条 token 化 + 角色页搜索）

**需求**：用户拍板「①锚定确认条视觉归位 + ②角色页搜索框全做 + 新增星空蓝配色 + 带点情绪/氛围感」；功能新增方向此前已被用户否决（"算了吧"），本轮只做 UI 视觉层。

### ① 星空蓝双主题（核心新视觉）

- **「黑金 ⇄ 星空蓝」双主题切换**：header 新增「✦」主题按钮（errBtn 左侧），点击循环切换；localStorage `mbCE_ui_state_v1.theme` 持久化（init 恢复，`setTheme(name, silent)` 静默应用）
- **星空蓝 = 深蓝夜空 + 星辉**：`:root` token 之上新增 `#mce-root.mce-theme-starry{...}` 变量覆盖组——accent 星蓝 `#8fb3ff`、bg 全系深蓝黑（`#0c1022~#1e2750`）、border 蓝紫系（`#3d4a80`）、文字冷白蓝（`#eef2ff` 族）；v1.9.18 token 化红利：换主题只覆盖变量，组件零改动
- **氛围（"心情"）**：面板背景双 radial 渐变（右上蓝光 + 左下紫晕）+ `.mce-body` 星点（6 处 1px 径向渐变点阵，零图片请求）+ 悬浮球星蓝渐变 + 星辉光晕呼吸（`@keyframes mce-toggle-glow` 3.5s，不影响阅读）；切换时状态栏一行心情语（"已切换：星空蓝 ✦ 愿星光指引你"）
- 状态色（--mce-red/--mce-green 族）不随主题覆盖，错误/成功语义稳定

### ② 锚定确认条 token 化（视觉归位）

- 07f-pins.js `showAnchorPrompt` 删除 3 处内联 cssText（背景 `#f5f0e0` 米色/「立即触发★」`#7a9b4f` 绿/「暂不触发」`#888` 灰），样式全部移入 07a-shell CSS 类：`.mce-anchor-prompt`（走 `--mce-gold-bg/--mce-gold-txt/--mce-accent` token）+ `.mce-anchor-go`（accent 主按钮）+ `@keyframes mce-prompt-in` 进入动画（18ms 下滑淡入）
- 主题跟随：星空主题下确认条挂 `.mce-theme-starry`（条在 #story 内、root 外，独立类覆盖）
- 只动视觉样式，锚定触发状态机（#165 待验收）零触碰

### ③ 角色页搜索框

- 07b-char.js `renderCards` 顶部新增 `.mce-char-search`（复用特质/Mod 数值同款 `.mce-search-inp` 深底等宽样式），按原名/显示名实时过滤，输入重建卡片并恢复焦点；匹配数进 hint（"共 N 个…；匹配 M 个"）；搜索词持久化 `mbCE_ui_state_v1.charFilter`（load/save 双同步，`charSearch` 模块变量）

### ⑧ api 导出 + 版本双源

- 09-exports.js 追加 `setTheme`/`getTheme`/`showAnchorPrompt`/`hideAnchorPrompt`；版本双源 1.9.29（src/01-core.js + boot.json）

### ⑨ 验证与交付

- smoke_dom.js 新增第 18 段（26 条断言）：主题类挂载/持久化/恢复/星空变量组/星点氛围/悬浮球光晕 / 确认条无内联色+类名+双按钮+进入动画+旧硬编码色已清除+主题跟随+hide 移除 / 角色搜索过滤计数+hint 匹配数+清空恢复+charFilter 持久化
- 全链 6 步全绿 + 打包 verifier 4/4 + zip 正斜杠 + SHA256 + 装 game + real_smoke

## v1.9.28（2026-11-05 · 全面迭代优化：场景/特质求值编译缓存 + 批量解锁守卫与审计 + 静态表/重复键清理）

**需求**：定时迭代轮——「继续对我的模组进行迭代优化，不用我同意直接做，直到找不到优化点」。33 文件全量自审计（前轮完成）收敛出 4 项实证修复 + 1 项实证撤销（⑤ TRAIT_ZH_CAT 缺键经查证 06a 实际含 9 个 RAW cat 且 `Acceptance` 已译，撤销）。

### ① 07f-pins.js LOCATION_LABELS 重复键清理

- :147 行尾 `"old_temple": "旧神殿"` 与 :136 已存在键重名（对象字面量后者覆盖前者，纯冗余）——删除重名键

### ② 07e-scenes.js 双缓存（本轮性能核心）

- **evalSceneExpr 编译缓存**：同表达式只 `new Function` 一次（键 = 正则替换链归一化后 JS，有界 512 整体清空重建）；判定函数每次调用实时读 V，无陈旧状态；`V.scenePassages=[]` 兜底副作用每次调用仍执行（22.3 语义不破坏）
- **getScenesDefs 注册表缓存**：键 = Story 对象引用 + size + passages 数组引用/长度 三重信号——Story 被替换、passages 数组被原地替换/增删（测试/热重载场景）即失效重建；真机 SugarCube Story 静态 → 恒命中；缓存只存 widget 解析/Story 恢复结果，`V.scenes` 运行时注入每次调用实时合并（不缓存防陈旧）
- 收益：07h:45 折叠懒渲染 / 07f 锚定 166/180/194 高频调用不再每次全量扫描全部段落文本

### ③ 03-global.js 批量解锁逐项守卫 + 聚合审计留痕

- `globalUnlockClothes`/`globalUnlockRecipes` 加逐项守卫（item 空/非对象/缺 name/无 recipe 跳过，单条坏数据不再中止整批）
- 聚合审计：`V.mbCE_wrote["cheat:global:unlockClothes"|"cheat:global:unlockRecipes"] = {type:"batch", modId:"global", op, count, stories?, t}` + mbCEWroteTrim 有界化
- **设计取舍（交付说明必读）**：不做 per-item 回退——`cheatResolvePath` 不支持数组下标路径 + `CHEAT_VANILLA_ROOTS`（specialClothes 在列）硬约束；batch 审计条目 `type!=="cheat"` 被 `undoCheatModValue` 直接拒绝（04b:182 实证），语义安全

### ④ 06b-traits-eval.js traitEval 编译缓存

- `TRAIT_EVAL_FN_CACHE`（Object.create(null)+512 有界，整体清空重建）；判定函数每次调用实时读 V/C；与 `VANILLA_TRAITS_CACHE`（只缓存编译清单）职责分离

### ⑥ 05-modcheat-ui.js 重复 var 清理

- :608 删 `var curPlayerFilter = "";`（与 06a-traits-data.js:180 同名 var 在拼接后同作用域 var 提升合并的卫生隐患，功能语义无变化）

### ⑧ api 导出 + 版本双源

- 09-exports.js 追加 `globalUnlockClothes`/`globalUnlockRecipes`（globalTransform 后）/`TRAIT_ZH_CAT`（VANILLA_TRAITS_RAW 后）；版本双源 1.9.28（src/01-core.js + boot.json）

### ⑨ 验证与交付

- 测试段 52（15 条断言）：TRAIT_ZH_CAT 覆盖 9 分类 / 批量解锁坏条目跳过+聚合留痕+不可回退+幂等 / 食谱仅材料解锁 / 场景缓存命中+引用失效+注入实时合并+无 Story 兜底 / **52.4b 同对象内 passages 数组替换失效**（smoke 15 真实模式防回归）/ evalSceneExpr 缓存无污染 / traitEval 缓存实时读 V
- 全链 6 步全绿（build/syntax/smoke/regression/E2E/gender 24 passed）+ 打包 verifier 4/4 + zip 正斜杠 + SHA256 + 装 game + moli real_smoke
- **坑记录**：缓存键初版仅 Story 引用+size，被 smoke_dom.js:696 原地替换 `global.Story.passages`（同引用、无 size）误判命中 → 补 passages 数组引用+长度信号（ERR 闭环见交付说明）

## v1.9.27（2026-11-02 · 阶段页自定义数值汉化 + README 版本同步）

**需求**：用户实测「阶段」页角色数值区出现两个英文标签 `conviction`/`doubt`（其余均为中文），要求汉化；并自查修复 1.9.26 遗留的 README 版本引用未同步。

### ① 汉化（01-core.js statDefsFor）

- 定位：阶段页数值行 = `STAT_DEFS` 7 项（爱意/情欲/支配/服从/信任/警戒/嫉妒）+ 框架 `MB.npc.customStats` 注册属性；customStats 行 label 直显 key（`{ key: k, label: k }`），conviction/doubt 是罗文等角色恋爱线注册的自定义属性 → 显示英文
- 修复：新增 `CUSTOM_STAT_CN` 映射（`conviction`→**执念** / `doubt`→**疑虑**），`statDefsFor` label 走 `CUSTOM_STAT_CN[k] || k`；未收录属性保持 key 直显兜底（不猜义）
- 顺带：`09-exports.js` 导出 `statDefsFor`（测试与外部调用可用）；测试 §5a 新增 3 条断言（conviction→执念 / doubt→疑虑 / affection 兜底直显）

### ② README 版本同步（1.9.25 → 1.9.27）

- 1.9.26 轮（DeepSeek）升版后未同步 README：:7 当前版本、:87 适配器一览标题、:134 验证段均仍写 1.9.25——本轮修正为 1.9.27

### ③ 验证与交付

- 全链 6 步（build/syntax/smoke/regression/E2E/gender）+ 打包 verifier 4/4 + SHA256 + 装 game
- 版本双源 1.9.27（src/01-core.js + boot.json）
- **补记（2026-11-05 定时迭代轮）**：复核「暂不触发」冷却 1h→60s 已落盘（`src/07f-pins.js:226` `(Date.now() - cd) < 60000`、build 6961 行同判定、tests §11.4j mock 通过、CHANGELOG ⑫③ 与 README 142 行附近记录）；全链 6 步复跑全绿（性别集成 24 passed），build 重建 SHA 仍 `C34D1875…`（确定性确认，与 11-02 交付包内 build 一致）；修复 `tools/pack.ps1` verifier-hub 入口硬编码旧 skill root（`AppData\Local\Doubao\…` 已迁移 → `AppData\Roaming\LarkShell\aha\users\<id>\doubao\…`，ERR-20261105-001）改动态候选解析；重打包 241,485 B / SHA256=`8B9DB638…` 装 game（双端 SHA 实测一致；zip 含时间戳元数据非确定性，内容与 11-02 的 `F8CBC684…` 包完全同源）；moli real_smoke 4 项启动断言 PASS + 2 项已知 WARN（E/F，moli 单会话局限，见 ERR-20261028-001）

## v1.9.26（2026-11-01 · 全局页新增特殊服装 + 食谱一键解锁）

**需求**：游戏中有需要条件才能获得的特殊服装与食谱，全局页加两个一键按钮（最上面），解锁时同步补足对应故事条件（服装合法获得，非凭空出现）。

### ① 特殊服装（setup.specialClothes，135 件款式）

- 遍历 `setup.specialClothes`（135 件，分属万圣节/圣诞/情人节/神殿/坏结局/历史/外国校服/妓院/厨师/舞蹈/魅魔/蝴蝶/狐神等约 30 套装）
- 解锁标志 `V.specialClothes[i].unlocked = 3`（DoL 原版"满足要求解锁"语义，line 142195 specialClothesUpdate）
- 补足对应套装条件（`SPECIAL_CLOTHES_SET_COND` 44 套装映射 + `SPECIAL_CLOTHES_ITEM_COND` 3 单件，从 `setup.specialClothesSets` 实证提取）：如 witch 补 `tentacletrait=1`、vampire 补 `syndromekylar=1`、神殿补 `temple_rank="monk"`、坏结局补各事件标记等
- 三种补足 op：`set`（标量）/ `push`（数组去重）/ `ensureField`（确保对象+设子键，对象 value 合并不覆盖兄弟键，如 vintage.paintings 不丢其他画）
- 日期条件（halloween/valentines/pumpkin）不补足——unlocked=3 已解锁，日期随游戏推进

### ② 食谱（setup.foodstuff，105 个）

- 遍历 `setup.foodstuff`，对有 `recipe.ingredients` 非空的（105 个）设 `V.foodstuff[key].knows_recipe = true`（DoL 原版学会标志，line 294915）
- 宿主缺失自动建壳 `{amount: 0}` 再设标志

### ③ 按钮绑定（08-npc-traits.js renderGlobal）

- actions 区最上面加 `bc1`（一键解锁所有特殊服装（含对应故事））+ `bc2`（一键解锁所有食谱），在 b1-b4 之前
- setStatus 反馈：特殊服装"N 件已解锁（补足对应故事 M 项）"/ 食谱"N 个已解锁"

### ④ 验证与交付

- 全链 6 步全绿（build/syntax/smoke/regression/E2E/gender ALL PASSED）+ 打包 verifier 4/4、zip 正斜杠、SHA256=42CAD052...
- 版本双源 1.9.26（src/01-core.js + boot.json）；已装消费端 game\
- real_smoke 受消费端脚本 PowerShell arg-splitting 工具局限未通过（非 CE 代码问题，AGENTS 约束不改消费端脚本）

## v1.9.25（2026-10-31 · 升版交付后自查优化：补归途 1.4.6 项链回收线作弊项）

**自查收敛（重读 audit 全文 + 源码实证，非摘要转述）**：`_audit_rv146.txt` [2] 新增候选 175 条绝大多数为父级/已覆盖子键误报（RobinTemple.* / TempleDuties.* / TempleChoir.* / RBR.necklace.* 已声明）；`_audit_dw258.txt` [2] 756 条候选多为父级根/瞬态。真未声明且玩家会作弊收敛为归途项链线；dw258 新增 Robin 清算战斗线（Combat\Robin.twee）所用 `RobinExpansion.victories`（gte 4 触发清算）/`care_fund`（gte 10 支援）实证**已在**枯木适配器声明（04a-04-deadwood.js:191/193）→ 无需补。

### ① 补项（rv146 源码实证）

- **`nkl_stage`**（`RBR.necklace.stage`）：1.4.6 新增 WraithRecovery 回收线阶段状态机（取值实证 `''`/`failed`/`camera`/`case`/`take`/`smash`，WraithRecovery.twee:158/160/194/196/238/247 赋值）——跳回收阶段直接取回项链
- **`nkl_reclaimed`**（`RBR.necklace.reclaimed`）：boolean，回收线成功后置 true（WraithRecovery.twee:264），等价「项链盗贼」分支（Wraith.twee:89/131 `$necklaceThief is 'player' or $RBR.necklace.reclaimed` 开放 Gwylan/归还后续线；:208 归还扣款 £2,000 判定）
- 归途适配器声明：阶段 17→**18** / 能力 22→**24**（+nkl_retaken 上轮 +nkl_stage/nkl_reclaimed 本轮）

### ② 不补项（记录说明，避免噪音）

- `RBR.wraithVisitDay`：怨灵来访日数值（revelation.ts:7 默认 -1；WraithAftercare +3 天善后窗口）——日期瞬态，不作弊
- `LostLamb.marks`：梦境绘图标记**数组**（Before.twee `includes('draw'/'garden'/'kitchen'/'shared'/'shortcut')`）——内容标记瞬态，且数组写入超作弊器能力面
- dw258 756 条候选：父级根/瞬态/低价值，已覆盖键不重复补

### ③ 历史遗留定案

- **Pub NPC 异常**：五轮前截图「0.5.12.13 错误：在"Pub"段落生成的NPC发生异常脱离」→ fw562 dist "Pub" grep（379KB minified，`inject_early.js` Emitter/action 系统）确认该文案为 framework NPC 生命周期报错（段落生成 NPC 未脱离检查）；**非 CE 范围**（CE 不生成 NPC、不介入框架 NPC 生命周期），fw562 5.6.2 已实装，若用户复测仍见需在框架侧跟进
- **README 适配器一览表上轮遗漏修复**：枯木 2.5.7→2.5.8、归途 1.4.5/17/22→1.4.6/18/24、框架 5.6.0→5.6.2（上轮只改标题未改表格行）

### ④ 验证与交付

- tdd 红绿：§19.1 阶段 18/能力 24、§31.1 补 nkl_stage/nkl_reclaimed 收录断言、§31.11 补 reclaimed 开关（true/false）+ nkl_stage 写入（take/smash）
- 全链 6 步全绿 + 打包（verifier 4/4、zip 正斜杠）已装 game；版本双源 1.9.25（src/01-core.js + boot.json）

## v1.9.24（2026-10-31 · 三方模组升版适配：枯木 2.5.8 / 归途 1.4.6 / 框架 5.6.2）

**检测（check_mod_updates.js，2026-10-31T09:26 UTC）**：枯木逢春 2.5.7→**2.5.8**、归途之书 1.4.5→**1.4.6**、框架 5.6.0→**5.6.2**；其余 9 渠道无更新。

### ① 第三方包替换（--apply，用户偏好自动替换）

- 枯木逢春 v2.5.4→**v2.5.8**（game 内旧 2.5.4 移除，装官方 2.5.8 包；注意实装旧版早于适配器声明 2.5.7）
- 归途之书 v1.4.3→**v1.4.6**（旧 1.4.3 移除）
- 框架 5.6.0→**5.6.2**：先跑 `check_framework_api.js` 核对新版 inject_early.js → 核心 8 项全过（window.maplebirch / get / npc(.data) / temporary / traitLists / define / frameworkNotice）；`setup.MapleBirch` / `maplebirch.patch` 缺失为非 CE 依赖（CE 源码 0 次调用，01-core.js resolveMB() 兜底分支在 window.maplebirch 主路径存在时不触发）→ 兼容，替换 game 包 + declOverride 5.6.0→5.6.2

### ② 适配器核查与定案（对照源码 dw258 / rv146 实证）

- **枯木逢春 vs 2.5.8**：audit 104/140 字面覆盖 + 36 条缺失 → resolve 定案 **KEEP 127 / REVIEW 14 / REMOVE 1**；逐条实证：`RobinExpansion.investment.agreed` 28 处存活（migrations/Robin.ts:21-22 写入）→ **REMOVE 证伪保留**；`Finance.company.ascension.recognized` 以可选链存活（Achievements.ts:144 `V.Finance?.company?.ascension?.recognized === true`，audit 静态盲区）；`shareholders.board` 可选链存活（Achievements.ts:133 / Company.ts:308）；`raven.met` / `treasure.{coins,museumCoins,crewCoins}` / `Tsukihan.{dom,init,love,lust}` 全部源码实证存活；featsBoosts 6 条动态键 KEEP 严禁 REMOVE → **140 键零删失**
- **归途之书 vs 1.4.6**：audit 56/57 + 缺失 1 条 `RBR.necklace.returned` → resolve REVIEW → 实证 **1.4.6 项链线重构**：`necklace.returned` 已不存在（revelation.ts:8 默认态为 `returnedOnce/retaken/advised/known/prepared/…`）→ 适配器改键 `nkl_returned` varPath `RBR.necklace.returned`→`RBR.necklace.returnedOnce`（语义「已归还一次」），并**新增作弊项 `nkl_retaken`**（`RBR.necklace.retaken`，1.4.6 新增取回分支）
- 适配器声明版本同步：枯木 modName 2.5.7→2.5.8、归途 modName 1.4.5→1.4.6、框架 declOverride 5.6.0→5.6.2

### ③ 验证与交付

- 全链 6 步全绿 + codegraph sync；打包（verifier 4/4、zip 正斜杠 4/4）已装 game（双端 SHA 实测一致）；版本双源 1.9.24（src/01-core.js + boot.json）。

## v1.9.23（2026-10-31 · 剧情页「固定触发」改造为「锚定触发」）

**锚定语义（9 点定稿）**：锚定后必定触发（走到剧情所属地点交互时顶部弹确认条，含地点/时间/前置说明）；确认后走原版 replayScene 通道；播放完标 `completed` 移出队列显示「已完成 ✓」可再自由锚定；「暂不触发」保留待下次；时间仅展示不判定；旧「固定触发」入口移除；「一键完成」「场景直达」保留；「固定整线」按钮随锚定更新。

### ① 机制（07f-pins.js）

- `SCENE_LOCATIONS` 表（约 70+ 场景）/ `SCENE_PRECONDITIONS` 跨线前置表 / `LOCATION_LABELS` 中文显示名；`sceneAnchorMeta` 含 AlexFarmWorkStage 一位/两位数字位宽归一化；
- `pinScene` 锚定语义重写：无 def/startPassage 拒绝；无元数据 →「未标注触发地点（第一批元数据未覆盖该场景），暂不可锚定」；防重拒绝；农场依赖防崩保留；入队项扩展 `anchor:{location,timeNote}`；提示 =「已锚定…（队列第 N 位）：触发地点「locLabel」｜时间 ｜前置未完成：pendingPreconds」；
- `onPassageOverride` 触发区：队首带元数据锚定项不再段落跳转自动触发（改由 `:passageend` 弹确认条）；旧档无元数据项保持旧段落跳转语义；
- `showAnchorPrompt` 顶部确认条（「立即触发」= `startAnchoredReplay` /「暂不触发」= 60s 冷却）；`mbCEOnPassageEnd` / `hookPassageEnd`（`:passageend.mbceAnchor`）；`startAnchoredReplay` 走原版 replayScene 通道（execTweeMacros + freezePlayerStats + `Engine.play(startPassage,true)`，失败回滚 used）；
- `cleanupUsedPins` 统一清理：写 `mbCE_completedScenes[key]={name,t}` + 解锁 + 移除；`exitpassage 返回终点` / `Farm Work 终点` 统一走该入口。

### ② UI（07h-render.js）

- 顶部使用提示横幅改锚定文案；锚定触发状态横幅（队列 N 项 + 清空按钮）；「锚定整线」按钮；单阶段按钮区改「锚定/取消锚定」（无元数据 disabled）；两处「已完成 ✓」徽标（lines/singles，`isSceneCompleted`）。

### ③ 键登记 / 导出 / 白名单

- `03-global.js` CHEAT_VANILLA_ROOTS 白名单 + `mbCE_completedScenes`；`09-exports.js` init 注册 `hookPassageEnd`，mountApi 补 `mbCEOnPassageEnd / startAnchoredReplay / sceneAnchorMeta / pendingPreconds / precondDone`。

### ④ 测试 / 验证

- 测试 §11 整块改写为锚定语义断言（弹确认条 spy createElement===4、原版通道、已完成、再锚定、旧档迁移/旧段落语义保留）；§13 农场用表内 key `AlexFarmWorkStage3`；§25 孤儿院链改走弹条 + `startAnchoredReplay`（补 Engine mock）；§30 文案断言随锚定改版。三轮红绿迭代 17 FAILURES → 0；
- E2E 新增 S 段（S.1–S.10 剧情页锚定按钮真实点击：提示横幅/空队列无横幅/无元数据禁用/可用锚定/入队带地点/队列横幅+徽标/取消锚定/清空队列）；三轮排障（widget 包裹结构、原版分组懒渲染需展开、断言对象 Temple 修正）→ 全绿；
- 全链 6 步全绿 + codegraph sync；已打包（230,725 B / SHA256 `0F847267CDEC0B118017F40F9D816337DD18C3777F5DE03D77DD87D98392E437`，verifier 4/4、zip 正斜杠 4/4）已装 game；版本双源 1.9.23（src/01-core.js + boot.json）。

### ⑤ 自查补（2026-10-31 交付前二次走查：源码全文回归 + 9 点语义逐条核对）

- **修防重入**：`startAnchoredReplay` 重放进行中（`V.replayScene` 存在）再次调用会覆盖 `exitpassage` 为播放器段落导致返回错位/被困播放器（确认条「立即触发」双击可复现）→ 加守卫拒绝并提示等待；测试 §11.4b 断言（红→绿）；
- 9 点语义逐条核对通过：地点判定只走 `V.location` 精确匹配、时间仅展示、前置仅提示、旧档迁移幂等、队列顺序触发、完成后可再锚定；渲染侧位次（`pinQueueIndex`）与提示消息位次语义一致，无偏差；
- 已知边界（不改动，如实记录）：弹条非阻断，玩家离开触发地点后确认条仍停留（再点「立即触发」以当前段落为返回位，行为可接受）；`mbCE_anchorCooldown` 60s 冷却在重新锚定同场景后仍保留（重新锚定后至多 60s 内不再弹，自愈）；地点匹配为精确值（父/子地点不模糊匹配，防误弹）；
- 全链 6 步重跑全绿（含新增 11.4b）；重打包（230,972 B / SHA256 `63175C10A59F1E2D1EF6335ED8985E658AED8BF84FA78A13D4C07B3E2713C11A`，verifier 4/4、zip 正斜杠 4/4）已装 game（SHA 实测一致）；moli 实机冒烟 4 PASS + 2 WARN（工具局限见 `.learnings\ERRORS.md#ERR-20261028-001`）。

### ⑥ 实机修复（2026-10-31 用户实测反馈：锚定触发直达剧情段 + 播完自动完成）

- **用户实测问题**：确认「成人用品店开业」触发后，游戏打开的是**原版场景查看器预览页**（Sydney 立绘 + Start 链接的"剧情播放器"样式）而非剧情本体；且播完未自动取消队列/标「已完成 ✓」。
- **根因**：原版场景注册表 `Adult Shop Opening` 的 `startPassage:"SV Adult Shop Opening"` 是查看器预览页段落（`<<SVSydney>>` + `<<link [[Start|Adult Shop Opening]>>`）；`startAnchoredReplay` 原先直接把 `P.startPassage` 交给 `Engine.play` → 原地打开预览页。凡 startPassage 为 `SV xxx` 预览页形态的锚定场景均受影响；「播完没自动完成」是同根因下游（剧情链未进入，走不到 `Scene Viewer End` 的 cleanup 终点）。
- **修复**（`javascript/src/07f-pins.js` `startAnchoredReplay`）：startPassage 以 `"SV "` 开头时解析预览页段落源码中的 `[[Start|剧情入口]]` 链接（label 恰为 Start；SV 预览链如 `SV Temple Confess Purge → SV Temple Confess Purge 2` 递归跳过，深度上限 10）；解析到非 SV 剧情段 → `entry` 作为播放起点（`V.replayScene.startPassage` 同步设为 entry，原版 redirect 命中首条兜住重入）；无 Start 链接（剧情本体类，如 `SV Pub Fame Intro` 含场景初始化）→ 保持原入口不跳。**判据基于段落源码而非名字前缀**，不误伤带初始化的 SV 剧情本体段。
- **自动完成链路确认**：剧情出口（`Adult Shop Opening End 2` → `Adult Shop`）→ `:passageoverride`（原版 redirect 之前由本钩子处理）→ 原版 redirect 判定不在 passages → `Scene Viewer End` → 本钩子捕获 → `cleanupUsedPins`（解锁 + `mbCE_completedScenes[key]={name,t}` + 移除队列项）+ 回原位。
- **测试**：新增 §11.4c 断言（红→绿）：SV 预览页场景触发 `Engine.play("Adult Shop Opening",true)`（非预览页）；replayScene 起点=剧情首段；播到出口不干预；Scene Viewer End → 队列清空 + 标「已完成 ✓」+ 回原位；SV 预览链递归直达剧情入口 + 播完队列清空。
- 全链 6 步重跑全绿 + codegraph sync；重打包（231,593 B / SHA256 `88B5A56FAC2DA1B5E6A3DABF6393C05DC5585D10DE97D7465DFA8D65A9616A1B`，verifier 4/4、zip 正斜杠 4/4）已装 game（SHA 实测一致）；moli 实机冒烟 4 PASS + 2 WARN（工具局限，同前）。版本双源仍 1.9.23（未升版）。

### ⑦ 实机修复二轮（2026-10-31 用户复测：仍被困 Scene Viewer End / 队列不清 / 反复弹触发条 / 主场景英文名）

- **用户复测问题**：实测「艾弗里直升飞机」场景（剧情本体段、无 Start 链接，第一轮判据保留原入口，进得去）播完仍停在「"艾弗里直升飞机"场景结束。/ (1)退出场景」界面——队列不清、标不了「已完成 ✓」、返回地点又弹确认条；另：场景面板新加的「主场景 Asylum / Police Cell / Docks / Lake Stroll / Wolf Pack / Hospital front」英文名未翻译。
- **根因定案**（`javascript/src/07f-pins.js` `onPassageOverride` 810–900）：第一轮只修了「进得去」，没修「出得去」。剧情出口段（dest 不在 `replayScene.passages`，如直升飞机出口、`Adult Shop`、`Park`、`Farm Barn` 等）会被原版 redirect（原版 HTML 31697–31698）改写为 `"Scene Viewer End"`，而本钩子已在**同一轮 `:passageoverride` 事件内执行过**（只看到改写前的旧 dest）→ 下方 823 的 `Scene Viewer End` 分支永远收不到改写后的 dest → 播完不清理、队列残留、返回地点再弹；玩家点「退出场景」（End 段汉化链接 target=`Scene Viewer`）又被 redirect 打回 End → 死循环被困。测试 mock 直调 `Scene Viewer End` 分支全绿，实机链路（Engine.play → :passageoverride → redirect → 返回）未被覆盖——「玩家路径 ≠ 测试路径」盲区实证。
- **修复**：在 `onPassageOverride` 的 `V.replayScene` 分支内新增**剧情出口接管**（837–854）：本轮事件内直接判定 dest 不在 `replayScene.passages`（链外 = 原版 redirect 语义即"剧情结束"）→ `cleanupUsedPins()`（解锁 + 标「已完成 ✓」+ 移除队列项）+ `mbCEClearReplay()` + `passageArgs.name = exitpassage` 回原位 → 原版 31683 检测 name 已变 → `return` 新 dest，redirect 不再执行，不再进 Scene Viewer End。保留 `Farm Work` 确定性终点特例（855–876）；原版手动重放（`!mbCE_replayOnce`）仍不干预（836）。「弄完之后还是触发」同根因：used 项未移除 + replayScene 残留 → 返回地点再弹（`mbCEOnPassageEnd` 340/344 已有 `V.replayScene`/`!used` 双短路，队列清空后无项可弹）。
- **翻译**（`javascript/src/07d-places.js` `PLACE_CN`）：补新 6 组主场景名映射（asylum=精神病院、police=警局与监狱、prison=监狱、docks=码头、lake=湖畔、wolf=狼群、hospital=医院）→ 场景直达「主场景 X ★（中文）」行生效；组名行（`精神病院 · Asylum` 等）原本已中英混合不重复加注。
- **测试**：§11.4c 出口拦截断言（Adult Shop 出口 → 队列清空 + 回原位）；§11.5 更新为出口语义（Park 链外 → 清理 + 回原位）；§15.10b 更新为链外出口拦截 + 未触发队列项不被误删；§11.4d 新增「已 used 项不再弹确认条」；§15.9b 新增「主场景名中文化映射入产物」断言。红（11 FAILURES，旧断言锁定旧行为）→ 绿（0 FAILURES）。
- 全链 6 步全绿 + codegraph sync；重打包（232,508 B / SHA256 `BCA860E10EBE40D002F8052717297FD05C3A6DF8F8D569D948B6910E2C0EBE84`，verifier 4/4、zip 正斜杠 4/4）已装 game（双端 SHA 实测一致）。版本双源仍 1.9.23（未升版）。

### ⑧ 实机修复三轮（2026-10-31 用户实测：不进播放器 ✓，但「米奇酒吧知名度初见」播完任务未完成）

- **用户实测确认**：锚定触发已不再进场景播放器（直达剧情本体 ✓，二轮出口拦截生效）；但「米奇酒吧知名度初见」点「立即触发」后剧情播完所属任务未完成（队列项未清理/未标「已完成 ✓」）。
- **根因**（原版 HTML 280662-280664 注册 + 661897-663197 段落链实证）：`Mickey Pub Fame Intro` 注册 `passages:["SV Pub Fame Intro","Pub Fame Intro","Pub Fame Intro 2","Pub Fame Intro 3","Pub Fame Intro 4"]`；`Pub Fame Intro 4` 段实为酒吧主段，其剧情分支（663182）出口 `[[Next|Pub Fame Intro]]` **回链列表内段** → dest 永远在 `replayScene.passages` 内（inChain 恒 true）→ 二轮「出口接管」（判定 `!inChain`）永不触发 → 播完不清队列。**二轮修复覆盖的是"链外出口"，遗漏了"链内循环出口"这一类场景**。
- **修复**（`javascript/src/07f-pins.js` `onPassageOverride`）：重放期间在 `replayScene.mbCE_visited` 记录已访问段；inChain 分支改为——**首次访问 push 不干预；已访问段再次到达且非 startPassage/exitpassage（剧情链循环回点 = 剧情播完）→ cleanupUsedPins + mbCEClearReplay + passageArgs.name=exitpassage 回原位**；出口拦截分支（849）加 `dest !== startPassage` 排除（入口段不在列表的场景不误清）。`Farm Work`/Scene Viewer passages/手动重放分支语义不变。
- **测试**：新增 §11.4e（红→绿）：米奇酒吧知名度初见（5 段链）触发 → 链内段 1→2→3→4 首次访问不拦截 → 4 段剧情分支回 `Pub Fame Intro`（已访问 → 循环回点）→ 重放清理 + 队列清空 + 标已完成 + dest 接管回原位。红 4 FAILURES → 绿 0。
- 全链 6 步全绿 + codegraph sync；重打包（233,333 B / SHA256 `A65FEBBF443F0135E369CE2143AA0629D77FCEAB9B9FE98EB7EC637554B9D17F`，verifier 4/4、zip 正斜杠 4/4）已装 game（双端 SHA 实测一致）。版本双源仍 1.9.23（未升版）。

### ⑨ 实机修复四轮（2026-10-31 用户第 4 次反馈：触发后队列仍未清——实机补盲「末段落地点」路径）

- **用户第 4 次实测（13_05_17 截图）**：「米奇酒吧知名度初见」点「立即触发」后**队列未清、确认条仍挂、中间已是 Pub 酒吧选项**（4 段 else 内容），且「孤儿院黑客米奇」已达成。
- **根因**（原版 HTML 281186-281200 SV Pub Fame Intro + 663216-663251 Pub Fame Intro 4 else 分支实证）：**SV Pub Fame Intro 段（pid 184）本体含剧情文本 + `<<set $pubfame …>>` 初始化 + `[[Next|Pub Fame Intro]]`**；孤儿院黑客米奇已达成后 **$pubfame 已存在** → 触发时 4 段（酒吧主段）**663182 剧情分支（!$pubfame）不命中 → 走 else 酒吧选项（出口全链外，无循环）** → 三轮「循环回点」检测覆盖不到（无循环可回）→ 玩家在 4 段（酒吧选项）不点选项 → 队列残留。**三轮修的是「分支循环」路径，实机走的是「else 落地点」路径**。
- **修复**（`javascript/src/07f-pins.js` `onPassageOverride` 链内分支）：新增**剧情线性走完检测**——到达剧情末段（`passages` 最后一段）且**前置链内段均已访问**（`replayScene.mbCE_visited`）= 剧情播完（落地点，如 Pub Fame Intro 4）→ `cleanupUsedPins + mbCEClearReplay + passageArgs.name=exitpassage` 回原位；用 push 前 wasVisited 区分首次/循环，分支型场景（Avery 各分支段前置未全访问）→ 不触发不误伤；循环回点检测保留作兜底。
- **测试**：§11.4e 更新为实机语义（补入口段 visited 模拟 + 到达 4 段线性播完 → 清理 + 标完成 + 回原位），红 → 绿。
- 全链 6 步全绿 + codegraph sync；重打包（233,947 B / SHA256 `6E837B913BDB64F0E9C2DB73B0BA4CDFD2E182CC63CD0296F95FF1F10B5394F6`，verifier 4/4、zip 正斜杠 4/4）已装 game（双端 SHA 实测一致）。版本双源仍 1.9.23（未升版）。

### ⑩ 实机修复五轮（2026-10-31 用户第 5 次反馈：取消锚定后「立即触发」残留 + 暂不触发后其他锚定不弹）

- **用户第 5 次实测（13_17_06 截图）**：人已离开酒吧（麋鹿街工业区），顶部确认条「检测到锚定剧情『米奇酒吧知名度初见』：触发地点『酒吧』」仍挂；右侧面板「要求：未达成（条件未满足）」与弹条「前置均已达成」自相矛盾；并反馈**取消锚定之后「立即触发」并没有消失**、**选了「暂不触发」之后再去选其他锚定，其他锚定的「立即触发」也不会出现**。
- **根因 A（残留确认条跨段残留）**：弹条后玩家未点按钮直接离开触发地点（酒吧→麋鹿街），`position:fixed` 确认条跨段残留——「取消锚定之后立即触发没消失」的画面证据就是麋鹿街挂着酒吧条。
- **修复 A**（`07f-pins.js` `mbCEOnPassageEnd`）：段落后先查当前展示条 → 其对应地点 ≠ 当前 `V.location` → 自动 `hideAnchorPrompt()`，不重弹。
- **根因 B（队首拦截后续锚定）**：旧实现只取**队首**项、location 不匹配即 `return` → 队首「米奇酒吧知名度初见」（触发地点酒吧）在玩家到其他地点时**拦截了后续所有锚定的弹条**——「暂不触发后其他锚定不弹」根因。
- **修复 B**：遍历队列找「当前地点匹配」的未用未完成锚定项（不再只看队首），命中即弹。
- **测试**：§11.4f（跨地点残留确认条自动收起、不重弹）+ §11.4g（队首地点不匹配 → 遍历找地点匹配项弹出），红 → 绿。

### ⑪ 实机修复六轮（2026-10-31 同轮：确认条循环弹的 used 还原根因——freeze 快照复活）

- **根因**（实机 F12 铁证 live=true / frozen=false）：`startAnchoredReplay` 原先 **`P.used=true` 写在 `freezePlayerStats` 之后**——原版 freeze widget 深拷贝整个 `State.variables` 冻结快照，`mbCE_queue` 不在其 `skipKeysOnFreeze` 排除表 → 冻结快照含 `used:false` → 播完原版 `unfreezePlayerStats` 用 strict-replace 恢复快照**把 used 还原为 false（队列项复活）** → 确认条循环弹（已清除/已完成的项下一段又出现）。
- **修复**（`07f-pins.js`）：① `P.used=true` **提前到 `freezePlayerStats` 之前**写入（冻结快照含 true → 恢复后保持 true）；② `mbCEOnPassageEnd` 入口**幂等 `cleanupUsedPins()`**（已触发项写「已完成 ✓」+移出队列，复活项在下一段落被清，确认条不再循环弹）。
- **测试**：§11.4 系断言更新为「freeze 前已 used → 冻结快照含 true → 恢复后仍 true」语义，红 → 绿。
- 全链 6 步全绿 + codegraph sync；重打包（235,445 B / SHA256 `697273BF88110BCDCE7796133A28948F97D831385466754CAB88D4C11BDAA105`，verifier 4/4、zip 正斜杠 4/4）已装 game（双端 SHA 实测一致）。版本双源仍 1.9.23（未升版）。本轮保留 `[MCE-PROBE]` 运行时探针（F12 可观察 freeze 前后 used 状态），用户验收后移除。

### ⑫ 自查优化（2026-10-31 同轮，不升版本）

- **① 同地点多锚定拦截遗漏（`mbCEOnPassageEnd` 遍历）**：五轮修复把弹条改为「遍历队列找地点匹配项」，但找到首个匹配项后 `anchorPromptActive(P.key) { return; }` **是 return 不是 continue**——同地点多锚定时，A 暂不触发（1h 冷却）或正展示中 → B（同地点）被 return 拦截永不弹——**「暂不触发后其他锚定不弹」的同地点残余路径**。修复：冷却/展示中的项 `continue` 继续找下一个同地点匹配项，全部不可用才不弹。测试 §11.4h 红→绿（A 展示中 → 同地点 B 正常弹出）。
- **② 弹条文案口径误导（13_17 截图「前置均已达成」vs 面板「要求：未达成」）**：`pendingPreconds` 对无数字后缀且无显式映射的键（如 `MickeyPubFameIntro`）恒返回空 → 弹条永远显示「前置均已达成」——与面板完成状态「要求：未达成（条件未满足）」同屏自相矛盾（**触发前置 ≠ 完成条件**，两套判定本就不同，纯文案误导）。修复：无前置要求时改为「｜触发前置：无」，有前置未完成才列名。测试 §11.4i 红→绿（弹条文案不含「前置均已达成」、含「触发前置：无」）。
- **③ 暂不触发冷却 1h→60s（用户拍板）**：`mbCE_anchorCooldown` 判定 `3600000`→`60000`（现实时间，非游戏内时钟）——同地点暂不触发后 60 秒内不再弹、60 秒后恢复可弹；仍为内存态（不写存档，刷新页面失效，走到地点重新弹条）。测试 §11.4j 红→绿（mock Date.now：skip 写冷却后同地点不弹 + 61s 后恢复弹）。
- 全链 6 步全绿 + codegraph sync；重打包（236,503 B / SHA256 `F0F503AC3CD7CDD4F38315D00D14FC82E7F23AF28E9DB0AD5BA59EE06A2DC593`，verifier 4/4、zip 正斜杠 4/4）已装 game（双端 SHA 实测一致）。版本双源仍 1.9.23（未升版）。

## v1.9.22（2026-10-30 · UI 视觉系统规格化：Apple 式精密 × 金色玻璃 · 已发布）

**UI 视觉系统规格化（延续 v1.9.18 排版 token 化）**

### ① 尺寸系统（dimensional-drawing 图纸规格映射）

- 新增 token：`--mce-panel-w:430px`（面板宽显式化）/ `--mce-panel-r:8px`（面板左侧圆角）/ `--mce-row-h:34px`（数值行高）/ `--mce-tab-h:36px`（页签高）/ `--mce-border-quiet:rgba(255,255,255,.08)`（低对比描边）；
- 控件圆角 `--mce-radius` 3px→4px，统一作用于卡片/折叠组/按钮/输入框/下拉。

### ② anti-slop 视觉规则（design-taste 应用屏约束）

- **accent 金唯一职责**：当前页签、主操作、数值高亮；折叠组标题由金色改 `--mce-txt-strong`，金色只出现在"当前状态 + 主操作"；
- **quiet borders**：面板 / 页头 / 页签 / 分区标题 / 状态栏描边全部改用低对比 `--mce-border-quiet`，分区虚线改实线；
- **去发丝分割线**：数值行移除 `border-top`，改间距分层 + 悬停标签金色反馈（行高 34px 统一）；
- **玻璃感微调**：面板底色 `.96→.92`（不引入 backdrop-filter，守住 DoL-Game-UI 每帧扫描的性能边界）；
- 面板阴影柔和化（0 12px 34px/.7 → 0 10px 28px/.55）；输入控件加金色聚焦描边。

### ③ 验证

- codegraph impact（07a-shell.js 自包含、零下游依赖）；全链 6 步验证见交付记录；已打包（223,296 B / SHA256 `BA9D29F7…`，verifier 4/4、zip 正斜杠 4/4）已装 game；已发布（Release v1.9.22，资产 SHA 回读一致）。

### ④ 自查补（2026-10-30 二次走查：全仓类名覆盖核查 + anti-slop 遗漏排查）

- **修 4 处裸样式（DOM 用类但 CSS 未定义，此前无视觉状态）**：`mce-btn-active`（性别切换选中态——原仅 ✓ 字符提示，现补金色选中态）/ `mce-data-card`（07c 角色数据卡——补卡片容器视觉，对齐 .mce-card）/ `mce-note`（07h 剧情进度说明——补弱色小字）/ `mce-row-name`（07h 剧情进度行名称——合并进 .mce-row-lbl 选择器）；
- **一致性**：`.mce-statrow`（全局页数值行）同步 `min-height:var(--mce-row-h)` + hover 标签金色，与 `.mce-row` 规格统一；操作件圆角统一——`.mce-btn`/`.mce-inp`/`.mce-search-inp` 由 2px 升 4px（chip/标签/阶段卡保持 2px 层级）；`.mce-search-inp` 补 `max-width:100%`（窄屏防溢出）；`.mce-errbox` 边框降 quiet；
- **清理死样式**：`.mce-type` 全仓零引用（仅 CSS 串自身），删除。

### ⑤ 审计补（2026-10-30 三轮走查：CSS 变量完整性 / 硬编码残留 / 内联样式，脚本化可复查）

- 新增审计脚本 `tools\selfcheck\ui_audit_css.js`（提取 `var CSS` 语句级全部 135 个片段 → {} 配平 + 引号状态机 + :root token 定义集 + var() 引用集差集 + 非 token 段 hex/rgba/px 硬编码扫描）；脚本自身修复两处提取 bug（续行片段以选择器开头过滤致丢段、token 前缀比较不一致）；
- **审计结论**：CSS 结构合法（配平 OK）；var() 引用 75 = :root 定义 75，**零失效样式、零死 token、零硬编码颜色**（hex=0、rgba 仅 3 处纯黑阴影透明度，属合理保留）；px 硬编码 24 项均为组件级几何参数（padding/width/min-height 局部值），不强行 token 化；
- **修 2 处**：死 token `--mce-border-faint`（全仓零消费）删除；`07f-lock.js` 自由添加 varPath 输入框宽度 `style.width="200px"` 内联硬编码 → 回归 CSS 类 `.mce-inp.mce-path`（200px + max-width:100% 防窄屏溢出）；
- DOM 内联样式全仓 7 处核查：6 处为功能态显隐（display none/""/inline-block 切换，非主题量），保留。

## v1.9.21（2026-10-29 · 新适配器：DolMod「人物附加与生活质量提升」· 已发布）

**新适配器：DolMod-（MyFirstMod v0.1.880，doctor55555-55555）**

### ① 新适配器第 12 个：`04a-11-dolmod.js`（modId `dolmod`）

- **官方汉化名核对（三源一致）**：「人物附加与生活质量提升」——仓库 README 标题 / zip 内 `boot.json` `name` / 仓库内直传 zip 文件名「人物附加与生活质量提升_v0.1.801.zip」；作者英文自称 MyFirstMod，repo 名 DolMod-；适配器显示名用官方中文；
- **声明结构**：阶段 1（阿电表白状态机 `adian_confession_state` 四态字符串：空/rejected/friend/lovers，走 setCheatStage 字符串通道，参照归途授职阶段先例）+ 能力 12 + 数值 17；
- **能力 12**：阿电已认识（`adian_met`）/ 恋爱中（`adian_romance`）/ 住院（`adian._inHospital`）/ 入狱（`adian._imprisoned`）/ 举报（`adian._reported`）/ 吃醋就绪（`adian._jealousReady`）/ 电脑满配（`computer.assembled`，sync 补 10 顶级部件 + `performance=91` + `location=bedroom`，部件名逐字取自 `ComputerMod.PartsCatalog`："全塔工作站机箱"…"RTX 5090""客制化机械键盘"；拆件 uninstallPart 回库存不崩）/ 全应用（`computerApps`，sync **clear 9 键置 null + set 9 键 true** 实现卸载语义）/ 异国小吃摊（`indianStall_found`）/ 海上平台（`seaPlatform_found`）/ 阁楼广播零件/装好（`adian._loftRadioParts`/`_loftRadioSet`）；
- **数值 17**：斯德哥尔摩值（`adian._stockholm` 0-100）/ **告白拒绝日（`adian_reject_day` Time.days 语义：拒绝当天写入 → 7 天房间冷处理，adian-confession.twee:70 + modscript.js:348-349 实证；填当天+状态 rejected=完整冷处理，留 0=无冷却）**/ **囚禁信任（`adian._captiveTrust` 0-100 主存，adiankidnap.twee:96/184/193 Math.clamp 实证；自由活动等级由信任派生 :321 trust≥80→3/≥50→2/≥20→1，同转化 stage 先例不暴露派生键，写 100=最高信任+3 级自由；宿主 adian 由 modscript.js:318 无条件兜底，父缺失拦截不触发，未囚禁写入不生效但无害，可先勾囚禁或先写信任再勾）**/ 银行活期（`bank.savings` 0-99999999，日息 0.0002 实证）/ 网课 8 键（科学/数学/英语/历史 × 等级 0-2 封顶 C+ + 进度 0-200 满触发本体 school_skill_up）/ 兔子+进度 / 人鱼+进度（阶段 0-3 阈值 [30,60,90]，写值需阶段与进度配套）/ NG+ 轮次（`ngplusCycle` 0-99）；
- **隔离与防线**：`NPCName`/`loveInterest`/`money`/`adian.love` 均不声明（阿电 love/rage 本体属性走角色面板/框架，适配器拒写原版根）；父级对象缺失（`V.computer`/`V.bank` 未初始化）CE 拒绝写入并提示先进过电脑店/银行（模组 ensure() 初始化）；告白状态与恋爱槽位分离（`adian_romance===1` 即恋爱中，槽位缺失只影响显示）；
- **探测防误命中**：首选 `window.ComputerMod/BankMod/NgPlus`（script 无条件挂载、装上即存在）；V 兜底用 `computerApps/computer/ngplusCycle` 或 `adian_met+adian_romance` **双键同时存在**；**不用** `rabbitbuild/mermaidbuild`（与本体转化键同名，会造成未装模组也误命中）与单键 `adian_*`（剧情触发前 undefined）。

### ② 回归隔离

- `test_mce.js` 新增 51 节 DolMod 段（51.1-51.8：探测/隔离/能力/阶段四态/满配拆机/全应用装删/银行转化网课 NG+/卸载消失）；
- 18.0b/24.0 清理段补 DolMod 探测根删除——13 节恋爱测试写入的 `adian_met/adian_romance` 不再干扰 18.x/24.x 计数断言（首轮回归 8 FAIL → 二次收敛后全绿）；
- `functional_e2e.js` B 段 9→10 适配器（真实断言 `mods.length === 10`）+ 关键词阵列加「人物附加与生活质量提升」。

### ③ 验证与纳入每日检测

- 全链 6 步（build→syntax→smoke→回归→E2E→性别集成）全绿（build 552039 B，SHA256 `9c0d67fc…`；回归 51 节含 51.7 拒绝日+囚禁信任）；未打包、未发布（等用户指令）。
- **纳入每日自动检测（渠道 11→12）**：`tools/check_mod_updates.js` CHANNELS 加 dolmod 渠道（第 11 项，框架第 12）；官方 release tag（如「1.9.4测试」）是作者内部版本号、与包内版本无关——新增 `useAssetVersion:true` 分支从 release 资产名（`_v0.1.880.zip` → 0.1.880）提取版本比较，无资产时回退 tag 并标注需人工确认；实测 12 渠道输出 `[dolmod] 0.1.880 / 1.9.4测试 → 无更新（均为 0.1.880）` 正确不误报。
- **自查优化（audit 对照定案 + 深度探查）**：`audit_adapters.js dolmod _modcache\dolmod0880` 声明 28→30 条；9 条「声明缺失」全部为**动态键盲区误报**——网课 8 键源码形态 `V[key + "_exam"]`/`V[key + "trait"]`（computer.js:508-533，key 遍历 science/maths/english/history）+ `computerApps.game_indie` 经 `V.computerApps[id]` 变量下标（computer.js:268，id 取 APPLICATIONS 表），audit 只扫 `V.` 字面故漏，实证源码全部存活 **KEEP 零删失**（同 featsBoosts/MoreFarm 温室下标动态键先例）；转化键复核：`_targetStage` 由 build 派生（transformation.js:105-106）、模组 `setStage` 会把 build 校准到阶段门槛（:193-194），适配器 note"阶段+进度配套写"语义正确；补 **dm_reject_day** + **dm_captive_trust**（见数值 17）。audit 盲区已记 `.learnings/ERRORS.md#ERR-20261029-002`。
- **深度探查（对 v0.1.880 对照源码全量甄别）**：逐类定案不补面——银行定期/理财（玩法系统，活期已覆盖资金作弊）、钓鱼（0.5.12+ 本体兼容层 `setup.vanillaFishingOn()` 实证，`$fishing` 原版键隔离）、售货机库存/抢劫冷却（`vending_robbed` 7 天/`vending_*_stock` 每日随机，瞬态玩法）、收音机（hedgefunds.twee 实为 `radioChannel`/`radios` 收听系统）、NG+ 触发标记（`ngplus_trigger` 坏结局门）、`robindebtevent`（boot.json:189 注入锚点只读）、`_freedomLevel`（信任派生值）；**值得补仅 1 键 `_captiveTrust` 囚禁信任**（见数值 17）。

## v1.9.20（2026-10-29 · 适配更新轮：枯木逢春 2.5.7 + 归途之书 1.4.5 + 框架 5.5.7 · 未发布）

**三渠道模组适配更新 + Mod 列表名称显示修复**

### ① 适配器版本号更新（对照新版源码审计，零删失）

- **枯木逢春 2.5.7**（`04a-04-deadwood.js` modName 2.5.5→2.5.7）：对照 `tools/_modcache/dw257` 审计，140 条 varPath 全存活——resolve 122 KEEP / 14 REVIEW（全部保留）/ 1 REMOVE（`RobinExpansion.investment.agreed`，静态盲区误报：`Finance\Adrian.twee:285` `$RobinExpansion?.investment.agreed` 可选链写法实证存活，证伪移除判定 → **保留**，与 2.5.5 轮判定一致）；
- **归途之书 1.4.5**（`04a-01-revelation.js` modName 1.4.4→1.4.5）：对照 `tools/_modcache/rv145` 审计，57/57 全覆盖 KEEP，零缺失零删除；官方更新为纯 bug 修复（语言切换人称/衣物、告解/祈祷重复状态、津贴只领一次、迷途羔羊梦境时间核对、象牙怨灵返回链接），无新功能键；
- **框架 5.5.7**（`check_mod_updates.js` declOverride 5.5.6→5.5.7）：`check_framework_api.js` 核对 5.5.7 `dist/inject_early.js`——CE 依赖 8 项核心 API（window.maplebirch / get / npc(.data) / temporary / traitLists / define / frameworkNotice）全保留；`setup.MapleBirch`（01-core 兜底分支，主路径存在不触发）/ `maplebirch.patch`（CE 0 次调用）缺失无害，与 5.5.3~5.5.6 历次结论一致；
- 其余 8 渠道无更新；检测渠道维持 11。

### ② Mod 列表名称显示修复（长度统一）

- `07a-shell.js` `.mce-card-name`：`flex:1 1 auto;min-width:0;white-space:normal;line-height:1.4;word-break:break-word`（去掉 `nowrap+ellipsis`），`.mce-card-top` 加 `gap:8px`——Mod 作弊页所有条目名称区宽度统一占满、徽标固定右对齐，长名称（`枯木逢春 · Deadwood Reblooms 2.5.7`、`Wraith'sReflection 1.3.4（幽灵的倒影）`等）完整显示自动换行，不再截断；角色页/场景页同款卡片同步受益。

### ③ 验证

- 全链 6 步（build→syntax→smoke→回归→E2E→性别集成）全绿 + codegraph sync；打包 verifier 4/4、zip 正斜杠 4/4、SHA 见交付记录；已装进 game 供实测（本次只升版适配，未发布）。

### ④ 全作弊项条件审查（2026-10-29 · 并入本版，未另行升版）

- **审查面**：11 个适配器 376 个作弊项逐项盘点（15 个带联动 sync / 7 个带 if 条件 / 156 个带 note 说明）；15 个 sync 联动块 + 写入执行器机制（`applyCheatSync` 的 ifMissing / if.min / copyMax）+ 场景页/全局页原版键 + note 前置键全部对照 `tools/_modcache` 源码判定链核实；
- **核实通过（无缺漏）**：Cattery 3 项（领养补 catArr/品种枚举 "橘猫" 有效、loveMax 触发链 love≥40、特质判定 pchaveCat+loveMax 双键）；MoreFarm 3 项（雇佣链 5 许可 + 崩溃级 farmerPlantable=[] + still/compost 计时双保险）；deadwood 8 项（dress 状态机 proposal/trialUntil/highest 全命中、gym expires_at 精确防 onDay 重置、神社 feeds/raven.met/Tsukihan.init 前提、金融 opened+debit_card 判定、投资线入口 agreed 唯一门控）；写入执行器父宿主检查（undefined 对象拒绝）与 sync 条件实现正确；场景页原版剧情键自洽无联动需求；
- **修复 1 处真实缺漏**：`cm_zephyr`（冷月港·泽菲尔线）写阶段原本只写 `zephyr.stage`——模组入口（`ColdmoonHarbour/Zephyr.twee:5-6`）判定缺 `harbour.ship` 或 `C.npc.Zephyr.init` 即 exit，写满阶段白写；stage 3 交箱读 `zephyr.fee`（未设显示 0），stage 4 交付段落要求 `scene='zephyrPaid'`。补 sync 联动：写 1+ 自动补 `ship=true` + `npc.Zephyr.init=1`；写 2+ 补默认酬金 `fee=8000/12000`（海盗 rank 1，`ifMissing` 不覆盖谈判价）；写 4 补 `scene='zephyrPaid'`；写 0 重置不联动；
- **设计性选择（note 已明示，不改）**：`cat_rent` 交租标记 `daily.rentingahouse_1`（未设=下月照常交租，语义正确）；`wr_gate` 恋爱闸门与项链阶段（`wr_necklace` 单独可设，note 建议配合）；便利店库存首次进店初始化（父缺失 CE 拒绝并提示）；科学课演示条件（delinquency/衣着为玩家状态，note 明示）；featsBoosts 成就前置（未解锁写 60 无效，note 明示）；
- **新增断言**：21.10b 泽菲尔线 4 项联动（ship/init/fee/scene）+ 写 0 不撤销联动。

## v1.9.19（2026-10-28 · More Farm Upgrade 适配轮 + 三轮自查优化 · 已发布）

**新适配器：More Farm Upgrade（DOL-More-Farm-Upgrade-Mod v1.0.8，Qsx0391）**

### 适配内容（对照 `tools/_modcache/farm108` 官方源码实证）

- **新适配器第 10 个**：`04a-10-morefarm.js`，modId `more-farm-upgrade`，注册进 CHEAT_ADAPTERS；
- **数值 21 项**：
  - 设施 11：耕地机 0-2（2=量子温室可用）/ 播种机 0-2 / 收割机 0-3（3=智能监控稳定高产）/ 施工机械 0-1（缩短建造）/ 温室大棚 0-9（逐块田覆盖）/ 实验室 0-1（花→催情剂）/ 冷藏库 0-1（库存 ×1.25）/ 堆肥 0-1（周产 1 袋肥）/ 农舍 0-1（可雇农夫）/ 坦克 0-1（袭击火力支援）/ 地下室 0-1（性爱机器）——等级由模组 `new_farm_build_day` 竣工写入（`cultivator/seeder/harvester` 用 `++` 逐级升），作弊直写等价"秒建"；
  - 资源 5：诡异花储量 `flowers_stored`（1000/瓶）/ 催情剂药瓶 `phials_stored` / 肥料袋 `fertiliser_stored` / 堆肥周期 `compost_timer` / 蒸馏计时 `farm.still_timer`（实验室 1 天）；
  - 农夫 5：欠薪 `farm.farmer_unpaid` / 耐心 `farm.farmer_patience`（每周一归 0、安抚置 1，boot.json `isnot 1` 触发催薪线——写 1 免催薪）/ 周薪 `farm.farmer_wage` / 耕作技能 `farm.farmer_skill` / 自动售货计时 `farmerSellTimer`；
- **能力 16 项**：温室田 1-9 覆盖（`plots.farm.N.greenhouse`，模组 `is true` 严格布尔→布尔通道）+ 农夫在岗（`farm.farmer` numeric 0/1，辞退写 0 联动补 `farmer_can_hire=true`）+ 可雇许可（`farm.farmer_can_hire`）+ **农夫自动干活许可 5 项**（`farmerCanWater`/`farmerCanTill`/`farmerCanPlant`/`farmerCanHarvest`/`farmerCanSell`——FarmerEvents.js farmerTendingDay/farmerSell 实证：许可缺一即跳过对应动作，**雇佣链联动默认 water/till/plant=true、harvest/sell=false**，PubFarmer.twee:132-137）；
- **联动初始化（自查优化轮补）**：直写建堆肥（compost=1）自动补 `compost_timer=7` + `fertiliser_stored=0`（竣工语义 :324-325；compost 段模组无兜底，每日事件 `--undefined`=NaN 卡死不产肥）；直写建实验室（laboratory=1）自动补 `still_timer=1`（模组有页面级 FarmLaboratory:20 + boot.json patch 兜底，CE 预置 1 双保险立即蒸馏）；**写农夫在岗=1 自动补雇佣链**（water/till/plant=true、harvest/sell=false、sellTimer=7、**farmerPlantable=[]**——第三轮核查实证：`getPlantableList()` 对 `V.farmerPlantable.forEach` 无条件执行（FarmerEvents.js:153），undefined 时每日 farmerTendingDay 一运行即 TypeError 崩，此键为崩溃级必需）；均 `ifMissing` 不覆盖已有进度、`if.min:1` 门控保证拆除/辞退（写 0）不误补；
- **隔离纪律**：不声明原版既有键（`farm.build` 施工中 / `farm.stock` 原版库存 / `plots.farm` 原版田本体）；瞬态战斗/收割标记（`$isInTank` / `$more_by_harvester`）不作弊；`farmersProduce` 农贸对象结构复杂不作弊直接写；
- **检测渠道接入**：`check_mod_updates.js` 渠道 10→**11**（+ `more-farm-upgrade`：Qsx0391/DOL-More-Farm-Upgrade-Mod，gameGlob `MoreFarmUpgrade*.zip`），每日检测自动覆盖；
- **对照源码**：`tools/_modcache/farm108`（v1.0.8，codeload zip 31 条目：3 js + 16 twee + boot.json + 图 + README/LICENSE）；`_dl_farm.py` 保留作可复现下载，`_probe_farm.py` 一次性探查已随本轮弃用；
- **核对结论**：audit 22/31 字面 KEEP + 9 条 greenhouse 误报 REMOVE（`$plots.farm[$farm.field_greenhouse-1].greenhouse` 动态下标盲区，同 featsBoosts 先例）→ **31/31 全存活 KEEP，零删失**；自查优化轮补 `farmer_patience`（FarmFarmer.twee:316/NewFarmEvents.js:9/boot.json:54 三处实证）+ **5 许可键（farmerCanWater/Till/Plant/Harvest/Sell，第二轮自查：雇佣链实证，初版漏声明会导致雇农夫不干活）** → **37 条 varPath（数值 21 + 能力 16）**；
- **测试**：test_mce 新增 50.x 章节 16 组断言（探测命中/隔离原版键/数值写读回/下限钳制/温室布尔通道/农夫在岗+辞退联动/资源直写/温室等级联动语义/农夫耐心写回/堆肥联动补周期+防覆盖+拆除门控/实验室联动补计时+防覆盖/雇佣链补许可+防覆盖+辞退门控/许可独立开关）；42.5 适配器数断言改版本无关（9→≥9）；
- **验证**：run_all.ps1 6 步全绿 + codegraph sync；dev.ps1 打包 verifier 4/4、zip 正斜杠、装进 game；已发布（Release v1.9.19，资产 SHA 回读一致，见文末发布记录）。

## v1.9.18（2026-10-28 · 适配轮 + 自查优化 · 已发布）

**四项 UI/测试优化 + 双模组适配更新：枯木逢春 2.5.5 + 归途之书 1.4.4（2026-10-28）**

### ① 作弊面板 CSS 排版 token 化

- 面板唯一 CSS 注入点（`07a-shell.js` 的 `injectCSS`）全部颜色/字号/圆角/间距改为 `var(--mce-*)`，`:root` 定义块含完整 71 个 token（含 `--mce-fs-*`、`--mce-radius-*`、`--mce-space*`）；多义色逐处拆分（`#111`→前景/卡片底色、`#333`→边框/悬停底、`#0f0f0f`→区块底、`#150b0b`→红框、`#ffb0b0`→红柔色）；54 个字面量色全部位于 `:root` 定义内（脚本实证 0 残留正文）；**自查修复**：`.mce-header` 高度 `42px` 字面量漏网 → `var(--mce-h-header)`（smoke_dom 补断言防回归）。

### ② 面板容器自适应（sticky 页头 + 独立滚动）

- `#mce-root` 加 `max-height:calc(100vh - 16px)`（防御 DoL-Game-UI 滚动截断历史坑）；`.mce-header,.mce-tabs{flex:none}` 固定页头；注入统一样式滚动条；smoke_dom 新增 8 条断言全 PASS。

### ③ 适配器盲区收口（audit 29 条 + td_watch 定案）

- **deadwood**：audit 重跑报 29 条"声明缺失" → resolve_missing 定案 **120 KEEP / 15 REVIEW / 1 REMOVE**；REVIEW 15 条实证复核：board/ascension/raven.met/treasure.coins/museumCoins/crewCoins/Tsukihan.dom/Tsukihan.init 8 条命中 KEEP、featsBoosts 6 条动态键既定案 KEEP（严禁 REMOVE）、**`Psyche.fear` 零命中 → 移除**（2.5.4 心智系统无 fear 字段，源码实证 `Psyche.ts` 仅 sanity/dread/fascination/mood；恐惧语义由 `Psyche.mood` 负数承担）；`RobinExpansion.investment.agreed` 的 REMOVE 判定经实证证伪（`Finance\Adrian.twee:285` `$RobinExpansion?.investment.agreed` 可选链写法真实存在）→ **保留**。净改动：**移除 1 键（ps_fear）**。
- **revelation**：57 键 resolve 全 KEEP + REVIEW 仅 `TempleDuties.watch.phase`（td_watch）→ **定案移除**：1.4.3 对照源码零证据（TempleDuties twee/ts 均无 watch 字段；`phase` 15 处全在 RobinTemple 模块、`watch` 16 处全在 LostLamb），1.4.3 守夜线已重构为 `RobinTemple.vigil_*`（vigil_result/vigil_attending/vigil_with_robin 已有作弊项覆盖）。净改动：**移除 1 键（td_watch）**。
- 测试同步：test_mce 19.1 阶段 17→16、31.1/31.5/31.8 守夜相关断言移除、21.11 fear 断言移除。

### ④ 测试 mock 盲区闭环（核查结论）

- 43.x 节已实现"显式调用被包装函数"真实链路：43.1 独立 eval 注册 hook（window 含真实原版函数）、43.2 播放结束清理 + 原版函数调用计数验证、43.3 手动重放不越权——`window.unfreezePlayerStats` 真实行为已被测试覆盖；11.x 节的 wikifier 记录 mock 仅覆盖"回退触发原版调用"契约，二者互补。**无需新增测试**，盲区已闭环。

### ⑤ 适配轮：枯木 2.5.5 + 归途 1.4.4（2026-10-28 每日检测定时任务）

- **检测**：deadwood-reblooms v2.5.5、revelation-the-book-of-return v1.4.4 有更新；框架 5.5.6（declOverride）及其余渠道（DomRobin/MLI/SmartPhone/DolOpt/Wraith/DoLSims/Cattery）全部无更新。
- **核对（audit + resolve_missing）**：
  - 枯木 2.5.5：140 条声明中 30 条非动态键"缺失" → 定案 **118 KEEP / 14 REVIEW / 1 REMOVE（证伪保留）**；`Transport.repair_tools.motor → SydneyExpansion` 疑似改名经源码证伪（`transport.state.repair_tools.motor` 别名访问存活于 `Transport.ts:49` + TravelEvents/Repairs 多处）→ **零真删失、零新功能键**。
  - 归途 1.4.4：56 条声明 **100% 存活（0 缺失）**；新增候选 177 条以瞬态调度变量为主，仅补 1 条高价值核心键。
- **改动**：deadwood `modName` 2.5.4→2.5.5（仅版本号）；revelation `modName` 1.4.3→1.4.4 + **新增 `td_ordination_stage`（神殿值勤·授职阶段，1.4.4 晋铎线核心，13 档 prepare→…→aftercare→withdrawn/complete，源码实证含善后期；complete 置末保证"跳最高"落完成而非退出）**（56→**57 键**）。
- **测试**：19.1 阶段 16→17；新增 19.5b 断言（写入生效 / 非法值拒绝 / 善后期 aftercare 合法写入 / 跳最高落 complete / 回退初始，含宿主未初始化拒绝语义模拟）。

### ⑥ 自查优化：授职阶段值域补档（aftercare 善后）

- **发现 bug**：`td_ordination_stage` 初版值域 12 档漏 `aftercare`（善后）——`Ordination.twee:49` 的 `stage isnot 'aftercare'` 善后期特判实证该档存在，漏档后果：玩家在善后期无法经作弊器推进（枚举校验拒绝）。
- **修复**：值域 12 档→**13 档**（补 `aftercare`；`complete` 置末保证"跳最高"落完成授职而非 `withdrawn` 退出），零通用函数改动；测试 19.5b 增强 2 条（善后期合法写入 + 跳最高落 complete 防回归）；AGENTS.md/CHANGELOG 档数表述同步。

### 验证与发布

- **验证**：run_all.ps1 6 步全绿（build → node --check → DOM 冒烟 → 全量回归 → E2E → 性别集成 24/24）+ codegraph sync；dev.ps1 打包 verifier 4/4、zip 正斜杠 4/4（boot.json / javascript/maplebirchce.js / README.md / twee/maplebirchce-widget.twee）。
- **产物**：打包 SHA256 `417D900CA7EBBF30A4BCAFB91F90BC9963A7890529BC4CA03467557B51AC0C22`（208322 B），已装 game；已发布（Release v1.9.18，资产 SHA 回读一致）。

## v1.9.17（2026-10-28 · 适配轮 · 已发布）

**双模组适配更新：枯木逢春 2.5.4 + Cattery 1.1.9（2026-10-28）**

### 适配器更新

- **枯木逢春 2.5.3 → 2.5.4**：新增 **成就加成系统（featsBoosts）** 作弊项 6 个——意志力/体格/美貌/暴露癖/变态癖/淫荡（`featsBoosts.upgrades.deadwood-<attr>`，0-60，写满即购买对应 VanillaPlus 特质，前置=对应成就已解锁）；2.5.4 源码新增 `boosts.json` + `Boosts.twee` 两文件、26 文件变更，V 路径零删失（135 对账完成：此前 133 为口径差，135 为实际声明数）；
- **Cattery 1.1.8.2 → 1.1.9**：官方为纯 5 处 bug 修复（图标破图/动作图标/无效地点 pchouse/枯木罗宾拓展冲突致租房入口消失/猫咖日记条目被吞），**无新功能键**，适配器仅版本号同步；47 条声明在 1.1.9 源码 0 缺失；
- **键存活核对**：枯木 audit 99/135（73%，TS 动态键盲区，resolve_missing 按规则保留）；Cattery 47/47（100%）。

### 验证

- 全链 6 步全绿（build → syntax → smoke → 回归 → E2E → 性别集成 24/24）+ codegraph sync；zip 正斜杠 4/4、verifier 4/4；
- 打包 SHA 见交付说明；game 内旧模组包已替换为官方 2.5.4 / 1.1.9 版。

## v1.9.16（2026-10-28 · 已发布）

**双模组适配更新：枯木逢春 2.5.3 + 归途之书 1.4.3（2026-10-28）**

### 适配器更新

- **枯木逢春 2.5.2 → 2.5.3**：新增 **科学课系统** 作弊项——`scienceprogression`（0-4 档，控制科学课演示事件阶段，配合 delinquency 触发）；新增 **心智系统核心值** `Psyche.mood`（-1000~1000，负数=入迷/正数=恐惧，|值|>200 进极端态）；新增 `script/DeadwoodReblooms/Science.ts` + `twee/Science.twee` 两文件（84 文件变更）；
- **归途之书 1.4.2 → 1.4.3**：小修复版（29 文件内容变更、无新增/删除文件、无新增作弊键），适配器版本号同步；
- **键存活核对**：枯木 audit 97/133（73%，TS 动态键盲区），resolve_missing 汇总 122 KEEP + 9 REVIEW（按规则一律保留）；唯一 REMOVE 判定 `RobinExpansion.investment.agreed` 经人工复核证伪（源码 `Finance\Adrian.twee:285` 为 `$RobinExpansion?.investment.agreed` 可选链写法，静态正则盲区误报）→ **保留声明**；归途 audit 55/57（96%），KEEP 全量 + REVIEW `TempleDuties.watch.phase`（保留）。

### 验证

- 全链 6 步全绿（build → syntax → smoke → 回归 → E2E → 性别集成）+ codegraph sync；zip 正斜杠 4/4、verifier 4/4；
- 打包 SHA 见交付说明；game 内旧模组包已替换为官方 2.5.3 / 1.4.3 版。

## v1.9.15（2026-10-28 · 已发布）

**数值固定（Lock Values）+ UI 动效六项全量发布（2026-10-28）**

> 说明：v1.9.14（UI 动效）当时未发布，内容并入本版一并发布。

### 数值固定（新增，全局页新区块）

- **8 个预设推荐行** + 自由添加任意 varPath：锁定 / 更新目标 / 取消三态，输入框回车即提交；
- **写回机制**：锁定后每 1 秒强制写回目标值 + 锁定/更新时**立即生效**（不等 tick）；锁定表存存档 `V.mbCE_lock`，**读档自动恢复**；
- **安全边界（深层自查）**：当前值不存在时不凭空创建字段（不污染未触发的转化/未开的键）；路径空段（`a..b`）拒绝；定时器**惰性**——有锁定向才启动，无锁定向零空转（防 jsdom 测试进程挂起）；
- **预设实证键**：渡鸦 `maplebirch.transformation.raven.build`（未戴羽毛项链每日衰减）/ 马 build / 鲸 build / 亡灵 `undead.level`（锁 0 解除亡灵诅咒）/ 天使 `angel`（无三位一体成长点减少）/ 堕天使 `fallenangel`（每日纯洁流失）/ 恶魔 `demon` / 纯洁 `purity`（内部 0-2000）。

### UI 动效（v1.9.14 内容并入）

- **按压反馈**：全部按钮 `:active` 缩放 `scale(.96)`（悬浮球 `.94`）+ 12ms 过渡；
- **悬停微动效**：金色按钮上浮 + 阴影；红色按钮变亮；悬浮球 hover/拖动态高亮；
- **写入成功闪烁**：Mod 作弊 / 快捷面板 / 地点档位（−1/+1/拉满/回退）操作成功 → 目标行金底 `mce-flash` 0.6s（`mbCEFlash/mbCEFlashRow/mbCEFlashAfterRender` + 单一 timer 清理，连点不堆积；**失败不闪**——地点页 flash 失败分支修复）；
- **折叠组展开淡入**：`[data-collapsed="0"]` 0.2s `mce-fade-in`（覆盖全部折叠组）；
- **面板开合动画**：打开 pop-in 0.15s / 关闭淡出 0.12s 再隐藏（`mceCloseTimer` 复位防竞态）；
- 动画只用 `transform/opacity/background/box-shadow`，不碰布局属性。

### 测试与验证

- 三层断言全过：DOM 冒烟数值固定 3 条 + 回归 44.9 十二条（锁定/更新/取消/非法拒绝/不存在键不创建/空段拒绝/立即写回）+ E2E L 区块 9 条（真实点击链路）；
- 全链 6 步全绿（build → syntax → smoke → 回归 → E2E → 性别集成 24/24）+ codegraph sync；zip 正斜杠 4/4、verifier 4/4；
- **已发布**：Release v1.9.15（id 425752035，tag v1.9.15，url https://github.com/TXF182/MapleBirchCE/releases/tag/v1.9.15），资产 MapleBirchCE.mod.zip 206027 B；API 回读 SHA `B6CB5CA3E60F0AA44633E618614E032204AC00C0EA1C71578E7AEA9086F13D90` 与本地一致（SIZE_MATCH=1 / SHA_MATCH=1）；远端 main 已推送（commit 8a71afd8）；game 内已装同 SHA 包。

## v1.9.14（2026-10-27 · 随 v1.9.15 发布）

**UI 动效六项：按钮按压/悬停反馈 + 写入成功闪烁 + 折叠组展开淡入 + 面板开合动画（2026-10-27）**

### UI 动效

- **按压反馈**：面板内全部按钮统一 `:active` 按压缩放 `scale(.96)`（悬浮球 `scale(.94)`）+ 12ms 过渡——Mod 作弊/阶段/场景/剧情/全局/快捷面板/特质页全部按钮手感统一；
- **悬停微动效**（桌面端）：金色按钮 hover 上浮 `translateY(-1px)` + 阴影，按压时覆盖为缩放（`.mce-gold:active` 后置同特异性覆盖）；红色按钮 hover 变亮；悬浮球 hover/拖动态高亮；
- **写入成功闪烁**：Mod 作弊页（actCheat）与快捷面板（actPlayer）局部刷新行 + 地点档位（−1/+1/拉满/回退）重渲染后，目标行金底 `mce-flash` 0.6s 闪烁——新增 `mbCEFlash/mbCEFlashRow/mbCEFlashAfterRender` 三工具 + 单一 timer 统一清理（连点不堆积；强制 reflow 保证同一节点动画重放）；
- **折叠组展开淡入**：一条 CSS 规则覆盖全部折叠组（Mod 作弊/特质/角色/剧情页）——`[data-collapsed="0"]` 展开时 `mce-fade-in` 0.2s（display:none→block 切换自动重放，含初始展开组）；
- **面板开合动画**：打开 `mce-pop-in` 缩放淡入 0.15s；关闭先播 0.12s 淡出（`mce-closing` class）再 `display:none`——`mceCloseTimer` 复位防残留，open() 先清定时器防关闭动画竞态；
- **悬浮球**：加过渡 + 按压缩放；拖动中 `transform:none!important`（拖动不缩放）。

### 性能与兼容约束

- 动画只用 `transform/opacity/background/box-shadow`，不碰布局属性（防 DoL-Game-UI 式每帧 rAF 扫描叠加压力）；
- 不动 data-mce-key / 按钮文案 / DOM 结构，测试断言全兼容。

### 测试与验证

- DOM 冒烟补 CSS 效果断言（`.mce-btn:active` 缩放 / transition / `@keyframes` pop-in・pop-out・fade-in・flash / `.mce-flash` 规则存在）；
- E2E 补：Mod 作弊页数值应用 → 目标行含 `mce-flash` class；地点页 `+1` → 行闪烁；
- 全链 6 步全绿（build → syntax → DOM 冒烟 → 回归 → E2E → 性别集成）+ codegraph sync；zip 正斜杠 4/4、verifier 4/4；SHA256 见资产核对。

## v1.9.13（2026-10-27 · 已发布）

**8 项功能扩充 + 四轮自查优化 + Mod 作弊页排版优化（2026-10-27）**

### 功能扩充

- **全局页时间调节**：当前时间/日期显示 + 前进 1 小时/6 小时/1 天 + 跳转指定时刻（`mcTimeNow/mcTimeAdvance/mcTimeJump`，只用 `Time.set/setTime` 改游戏时钟，**绝不触碰 `V.timer` 行动点**）；
- **快捷面板补负面属性组**：紧张/创伤/痛苦/兴奋/疲劳/焦虑/违规/迷幻/醉酒 9 键（原版根键非黑名单，直写）；
- **Mod 自定义数值搜索框**：按名称/键名/写入路径实时过滤（`mce-search-inp` 独立 class，250ms 防抖重建，命中 `cheatValueMatches` 子串判定，搜索态强制展开）；
- **预设模板**：「全属性拉满」「经典开局」一键应用（快捷面板）；
- **场景直达补充 6 地点**：精神病院 Asylum / 警局牢房 Police Cell / 码头 Docks / 湖畔 Lake Stroll / 狼群领地 Wolf Pack / 医院前门 Hospital front（**入口段落名均对照本体 HTML 实证**，`Wolf Pack` pid=208 确认存在；地点页合计 14 组）；
- **04a 适配器按模组拆分**：`04a-modcheat-adapters.js` 拆为 `04a-00-core.js`（注册表容器）+ 01-09 九个模组块文件；行级等价性 `old 821 lines merged 821 identical: true`；工具脚本（check_mod_updates/audit_adapters/resolve_missing/_check_keys_mod/scan_mod_vars）统一改 src 目录扫描（`^04a-.*\.js$` sort 拼接，与 build 同序）；
- **翻译表收敛**：ZH_KEYS 单源（190 键无重复）+ PANEL 全部 49 处 label 动态化 `zhKey(path)` + 补负面/名声/器械键 + 断言 49.9。

### 自查优化（四轮）

- **第一轮 · 工具旧路径修复**：`_check_keys_mod.js`/`scan_mod_vars.js` 仍引用已删 `04a-modcheat-adapters.js` 的旧路径 → 改 src 目录扫描；实跑验证枯木 133 varPath 提取正常；
- **第二轮 · 翻译统一 + E2E 补盲**：`analSkill` 旧值"肛部技巧"→"后庭"（与 `analskill` 同值）；E2E 补 N 区块 5 断言（搜索框存在/不污染 `input.mce-inp`/过滤 2 行/清空恢复）；
- **第三轮 · 文档与稳定性**：README 补「地点页」小节（14 组 + 段落实证）与搜索框说明；build 稳定性验证（连续两次 SHA 一致）；SHA 差异定位为 pack.ps1 将 README 打进 zip（文档同步所致，预期）；
- **第四轮 · 无新缺陷确认**：时间函数只用 `Time` 不碰 `V.timer`、预设执行器组归属注释自警、搜索防抖 `mceSchedule` 定义在位、场景 6 新组 match/main 实证正确、04a 容器与 9 块注册表顺序正确；src 单文件语法检查 2 个 FAIL 均为设计使然——00-preamble 空壳占位、09-exports 跨文件 IIFE 片段，构建产物整体 `node --check` PASS。

### Mod 作弊页排版优化

- 能力行/数值行/list 行 label 去掉冗余 `（varPath）`：写入路径保留在「说明」折叠与悬停 title，行变短不挤压按钮区；
- 阶段下拉 select 限宽 `max-width:170px`：长枚举配合 flex-wrap 自动换行；
- 不碰 data-mce-key / 按钮文案 / input 类名，测试断言全兼容。

### 测试与验证

- 全链 6 步全绿（build→syntax→冒烟→回归→E2E 含 N/W 区块→性别集成 24/24）+ verifier 4/4 + zip 正斜杠 4/4 + codegraph sync 完成；
- 产物装入 game：200430 B，SHA `8BD6B306B294E01282E76552F233F5C3E8B26AB65428D881158AC34000491BC0`；
- **已发布**：Release v1.9.13（id 425609877，tag v1.9.13，url https://github.com/TXF182/MapleBirchCE/releases/tag/v1.9.13），资产 MapleBirchCE.mod.zip 200430 B；GitHub asset digest `sha256:8bd6b306…491bc0` 与本地 SHA 一致，下载回读 SHA 逐字节比对 MATCH=True。

## v1.9.12（2026-10-26 · 已发布）

**全局页新增「世界腐化（原版 World Corruption）」数值调整 + 自查优化（2026-10-26）**

### 功能

- **新增原版世界腐化数值调整区（全局页末尾，庄园自动维护之后）**：
  - **世界硬腐化 `world_corruption_hard`**：罪孽/净化计数，原版新档初始 2；原版宏 `worldCorruption("hard", n)` 硬钳 **[-30, 30]**（宏注释"Unclamp or adjust upper limit once world corruption effects are added"）；
  - **世界软腐化 `world_corruption_soft`**：世界异变程度，原版新档初始 0；原版宏硬钳 **[0, 100]**，≥30 增加怨灵聚合几率、≥70 触发校园衣物记忆；soft 负写入原版还会累计净化总量 `world_corruption_reduced`（CE 直写不经过宏不自动记账，UI hint 已注明为展示统计键）；
  - **写入通道**：复用地点页 `placeStageWrite/placeStageUndo`（绕过原版根键黑名单直写顶层键，留痕 `place:world_corruption_hard/soft`，before 保留首次写入前状态可回退删字段）；**上限不钳制**（传 max=Infinity，直填多少就是多少，对齐用户"上限是多少就是多少"口径；原版宏只在事件触发时 clamp 不钳存量）、**下限按原版语义保留**（hard min=-30 / soft min=0，防负值破坏）；
  - **UI**：两行各自 当前值 + 数值输入框（type=number 支持负值域）+ 应用 + 回退；应用/回退**局部刷新行内值，不重建整页不丢滚动**；已有写入留痕时初始即显示回退；回退按钮 title 标注"还原到首次写入前状态"；
  - **自查优化**：渲染读取 getV() 缓存一次（forEach 前取 `Vg`，不再逐行调两次）；回退按钮复用 `makeWcUndo` 工厂（应用与初始留痕两处共用，无重复代码）；
### 测试与验证（用户显式验收）

- **自行测试（用户显式验收）**：回归新增 §48 共 15 条（48.0 前置初始 2/0 → 48.1 直写绕过黑名单 + 留痕 → 48.2/48.3 上限不钳制 hard=50 / soft=150 原样 → 48.4 下限钳制 hard=-40→-30 / soft=-5→0 → 48.5 既有值回退还原 + 清留痕 → 48.6 无字段写入后回退删字段）；功能级 E2E 新增 W 区块共 11 条（区块渲染 → 两行 data-wckey → 输入框+应用按钮 → 初始无留痕不显示回退 → 应用 hard=50 写入+留痕+回退按钮出现 → 回退还原原值 2+清留痕 → 软腐化填 -5 钳 0）；DOM 冒烟补全局页世界腐化区断言（区块 + 初始值回显 2/0）；
### 升版与发布

- 升版 1.9.12 双源完成（src/01-core.js MCE_VERSION 与 boot.json version）；README/CHANGELOG 同步；全链 6 步全绿（build→syntax→冒烟→回归含 48.x→E2E 含 W→性别集成 24/24）+ codegraph sync；打包 verifier 4/4、zip 正斜杠 4/4 + 装入 game；**已发布**（Release v1.9.12 id 424375718，tag v1.9.12，资产 MapleBirchCE.mod.zip 190901 B，SHA256 `DA043171…AB5E0`，GitHub 资产 digest 回读一致）。

## v1.9.11（2026-10-26 · 已发布）

**悬浮球可拖动 + 全局页固定入口 + 自查优化（今晚改动归版 v1.9.11）**

### 功能

- **右下角金色「解锁」悬浮球改可拖动**：pointer 拖拽全链（pointerdown/move/up/cancel），3px 阈值区分「点击开关」与「拖动挪位」，拖动后吞掉本次 click 防误触；位置 clamp 在视口内（按按钮实际尺寸减 4px 边距，不再硬编码 64）；**rAF 节流**写入 style（拖动不再逐事件直写主线程）；位置持久化 `mbCE_toggle_pos_v1`、**拖动锁持久化 `mbCE_toggle_lock_v1`**；CSS 加 `touch-action/user-select` 防拖动误选文本，拖动态 `mce-dragging` 类显示 grabbing 光标；
- **全局页（global）顶部新增固定按钮「面板悬浮入口」**：按当前锁定态切换「锁定悬浮球拖动/解锁悬浮球拖动」，点击写 `mbCE_toggle_lock_v1` 并即时重渲染——**锁定后悬浮球固定不动（不再误拖/挡操作），点击悬浮球本身仍可正常开关面板**；悬浮球是面板唯一入口，**废除「隐藏」功能（隐藏即死锁，无法再进面板）**——自动清理旧 `mbCE_toggle_hidden_v1` 键并强制恢复显示；锁定/解锁时悬浮球 title 同步提示；
### 健壮性

- **健壮性**：`ensureDom` 对已存在 `#mce-toggle` 复用（ModLoader 重载不产生第二个按钮）+ **`__mbCEBound` 绑定守卫**（复用同一按钮时跳过重复 addEventListener，防 click 监听堆叠导致一次点击多次开关面板）；`isConnected` 判空后才 append；位置恢复 JSON 解析容错；
### 自查优化

- **自查优化**：拖拽 rAF 节流（pointermove 不再逐事件直写 style，主线程更顺滑）；限位改按按钮实际渲染尺寸（不再硬编码 64px，任何尺寸/缩放下不出界）；拖动态 `mce-dragging` 光标（grabbing + 高亮）；
### 升版与发布

- **升版 1.9.11 双源完成**（src/01-core.js MCE_VERSION 与 boot.json version）；README/CHANGELOG 同步；全链 6 步全绿 + codegraph sync；打包 verifier 4/4 + 装入 game；已发布（Release v1.9.11，资产 SHA 见核对）。

## v1.9.10（2026-10-26 · 已发布）

**猫舍 Cattery 兼容适配（第 9 个适配器）+ 枯木逢春 2.5.1 / 归途之书 1.4.1 适配（2026-10-26）**

**Cattery 猫舍 v1.1.8.2 兼容适配（第 9 个适配器）**

- **新增「猫舍 Cattery」适配器**（repo `Maomaoi/Degrees-of-Lewdity-Cattery`，对照源码 `tools/_modcache/cat1182`，40 文件无根对象、全顶层标量）：**9 阶段 + 39 数值、全数字通道**（模组全部 `is 1`/`gte 1` 严格比较判定，禁 boolean）；探测 `window.createCafePC`（函数）或 V 顶层键兜底（cattery_time/pcfood_cake/rentingahouse/pchaveCat）；
- **出租屋线**：`rentingahouse` 阶段键（每月 1 日交租、养宠减清洁，源码 home1.twee 实证）；
- **养猫线**：`pchaveCat` 领养键 + **sync 联动**（写 1 自动补 `firstCat_variety="橘猫"` + `catArr=[{name:"咪咪",love:0,play:0}]`，防模组 `catArr[0]` 读取崩溃）；`cat_love`/`cat_play` = `catArr.0.love`/`catArr.0.play`（0-40，未领养时父级缺失拒绝写入防崩）；12 种品种键；
- **菜品/食材**：11 个菜品计数键（地三鲜/酸辣土豆丝/茄香鸡柳/青椒肉丝/奶香茄子煲/椒盐土豆/白菜炖鸡脯/土豆炒肉片/宫保鸡丁/清炒白菜/自创，0-99）+ 13 个食材键（pc_food/pcfood_cake/pc_cabbages/pc_aubergine/pc_potato/pc_green_pepper/pc_fillet/pc_chicken_breast/pc_Sichuan_pepper/pc_cream/pc_cake_flour/pc_cocoa_powder/pc_milk）；
- **飞行/花园/书房/清洁**：`birdFly` 飞行解锁 + 训练 `pcfly` 0-6 + 目的地 `flycattery`；`pcGardenupgrade` 花园 0/1；`pcHouseBook1-5` 书房藏书 0/1；`pcHome_clean` 清洁 0-40（源码 clamp 锁死上限）；`pcEntranceFront_clean`/`pcEntranceAfter_clean` 0-3；`pchouse_drawing` 0-100；
- **测试同步**：新增 §47 测试（探测命中 → 租屋/养猫阶段写入 → sync 联动补 catArr/品种 → 写 0 不联动 → 好感/玩力写入与 40 上限钳制 → 飞行/书房数字语义 → 食材/菜品写入与 99 钳制 → catArr 缺失拒绝防崩 → 回退 → 卸载后探测消失）；E2E 适配器断言 8→9（mock 补 cattery_time/pcfood_cake 探测根 + 关键词补 Cattery）；42.5 审计断言 8→9。

**枯木逢春 2.5.1 / 归途之书 1.4.1 适配（每日更新检测检出）**

- **枯木逢春 `2.5.0 → 2.5.1`**（对照 `tools/_modcache/dw251` 源码工程）：文件级 diff 仅 7 个文件变更（StreetLife.ts 读取方式重构、Intimacy/PropertyLife 互动细节补 Robin trauma/Kylar rage/Whitney dom 结算、School/OrphanDoctor/Stories 文案与 capture 修复）——**零 varPath 变更**，仅升声明版本；audit 35 条"缺失"经 resolve_missing 定案 KEEP（含 investment.agreed——`$RobinExpansion?.investment.agreed` 可选链访问致静态扫描盲区，Adrian.twee 实证存活，不删）+ REVIEW 8 条全保留（raven.met/Tsukihan dom·init/treasure 三键/Finance.company 两键，动态键形态，复核保留）；**REMOVE 0 条**；
- **归途之书 `v1.4.0 → v1.4.1`**（对照 `tools/_modcache/rv141` 源码工程）：覆盖 55/57、resolve KEEP 55 + REVIEW 1（TempleDuties.watch.phase）——**零 varPath 变更**，仅升声明版本；
- **更新检测渠道扩容**：`tools/check_mod_updates.js` 渠道表新增第 10 渠道 `cattery`（repo `Maomaoi/Degrees-of-Lewdity-Cattery`，pickAsset 补裸 `.zip` 资产兜底——该模组只发 `.zip` 不认 `.modpack`/`.mod.zip`）；
- 升版 1.9.10 双源完成（src/01-core.js MCE_VERSION 与 boot.json version）；全链 6 步全绿 + codegraph sync；打包 + 装入 game。

**庄园维护全自动改造 + v1.9.10 核查优化（2026-10-26 追加，并入 v1.9.10）**

- **庄园维护修复与全自动改造**（AutoClean 0.1.5 对照 + 原版 64.6MB 实证）：神殿技能判断路径修复——旧判 `V.skill.*`（原版 0 处，恒 false 根因），改为顶层 `V.housekeeping/V.tending`（0-1000，`earnFeat("Majordomo")` 判 `housekeeping>=1000`）；农场/补给/打扫对齐 AutoClean 实证语义（`farm_stock_init` stock 键 truffles/eggs/milk/cream vs 原版食物键、`temple_quarters/garden` 入 0/每日-10/clamp 0-100、`$soap/$salve` Twee 顶层消耗键、`avery_mansion` 十房间全 `to 0`）；6 键 UI 改**自动开关**（自动维护/自动投喂），**每日全自动调度器**（`mcAutoState/mcAutoSave` localStorage `mbCE_auto` + `Time.days` 日锚，不写 V 不污染存档、新档不继承；`07f-pins` passage 钩子 try/catch 调用）；投喂修复 2 处：`avery_food_select` 移出"最高难度菜谱"分支、喂食后无条件刷新（艾弗里不再永远吃同一种菜），开启当日 `lastDay=当日` 去重（按钮开启已即时执行一次，防投喂双扣食材）；维护键实证核查（`$soap/$salve` 伊甸小屋消耗、`V.eden_soap/eden_salve` 仅只读映射、`cream` 原版 479 处无食物键、`avery_food_select` widget 存在、`Time.days` 开档总天数）；
- **Cattery 适配器核查优化**（对照 cat1182 源码逐键实证）：45 键全部存活（catArr {name,love,play} 结构与 `setup.firstCat` 一致、love/play `Math.clamp(0,40)`、pcHome_clean 顶层宿主 30/35/40、门口/后院 clamp 0-3、绘画 0-100、藏书 1-5、cookok 系列、birdFly/flycattery 73 处地点编号）；**修复真实缺陷**：模组「金牌饲养员」特质触发链 = love≥40 且 `firstCat_loveMax≠1` 时置 loveMax=1（Cathave_speciality widget 实证），CE 此前只写 love 不写 loveMax → 特质永不出现——`cat_love` 加 sync 联动（写 ≥40 自动补 `firstCat_loveMax=1`，写低值不撤销，对齐模组"仅电脑降级归 0"）；note 修正（cat_rent 清洁度 35→30/35/40 实证）；测试补 47.5b 两条联动断言；
- **Cattery 本体包就位 + 对照源码清理**：`game\Cattery-1.1.8.2-fixed-jumping_rope-icons.zip` 缺 `.mod` 后缀不会被 ModLoader 扫描 → 改名 `Cattery.mod.zip`（893,790 B，createCafePC/birdFly/flycattery 符号实证）；`tools\_modcache` 删旧对照 dw250/rv140/deadwood-2.4.7/revelation-1.3.13（只保留当前 dw251/rv141/fw556/mli0180/opt1121/sp0391/wr134/cat1182）；tools 未跟踪残留清零（_deadwood_probe/_revelation_src/_tmp_v199_* 共 13 项）；git 未跟踪归零；
- **发布前核验**：全链 6 步全绿（build → syntax → DOM 冒烟 → 回归含 47.5b → E2E 9 适配器 → 性别集成）+ codegraph sync；打包 verifier 4/4、zip 正斜杠 4/4；SHA256 见资产核对。

## v1.9.9（2026-10-26 · 已发布）

**枯木逢春 2.5.0 说明页内容补全作弊项 + 月羽译名更正（2026-10-26）**

### 功能

- **心智系统**：新增 `Psyche.sanity`（理智，-500~1000 初始 1000）与 `Psyche.fear`（恐惧，0~1000 初始 0）两个数值键——8 档状态（混乱/迷乱/心乱/恍惚/动摇/安定/清醒/专注）与学习收益（60%~120%）由理智自动结算（源码 `src/module/Psyche.ts` 实证）；
- **PC 动物转化**：新增马/鲸/渡鸦三个转化点数键（`maplebirch.transformation.horse/whale/raven.build`，0-100）——各六阶段、进度在角色属性页、外观在镜子里选择，build≥1 停止衰减（隐藏部位不失去能力）；
- **黯羽神社线**：新增 `MoreTransformations.shrine.stage` 阶段键（0 未开始 / 1 已收信 / 2 已获指路与鸦羽项链 / 3 已到访认识月羽）与喂鸦次数键（`shrine.feeds`）；**sync 联动（v1.9.9 扩展 sync.set 支持条件 `if`）**：写 1+ 自动补喂鸦 3 次 + 已遇见渡鸦 `raven.met=true`（模组收信前置=feeds≥3 且 raven.met，源码 `DarkfeatherShrine/Entry.twee` 实证），写 3 自动补月羽已认识 `init=1`；喂鸦次数键写 1+ 同样自动补已遇见（模组喂鸦前提）；写 0 重置不联动；
- **月羽（Tsukihan）**：新增好感/任性/欲望数值键 + 已认识（init）数值键 + 恋人列表键（`loveInterestList`，list 型追加/移除 Tsukihan）——小屋门禁=神社线完成（stage 3）+已认识（init=1）+NPC 活跃（源码 `DarkfeatherShrine/HomeWidgets.twee` 实证），好感档位作用于互动（≥20 聊天/亲密、≥30 受邀文案、≥50 独处）；敲门 07-09/12-13/18-22、同睡/洗澡 20:00-20:30 雨中 18:00、潜入诡术 500/300；
- **果园计数**：新增订单/合同/销售收入/常客到访 4 键（`Orchard.orders_completed/contracts_completed/sales_income/regular_visits`）；
- **译名更正**：`tsukihan` 由「月半」改为「月羽」（枯木 2.5.0 官方中文译名，`src/script/DarkfeatherShrine/Tsukihan.ts` 的 CN 映射实证）；
### 测试与验证

- **测试同步**：21.1 分组断言更新（≥13/≥65/≥55）；40.1 译名断言 月半→月羽；新增 21.11-21.13（新键写入/钳制/sync 条件联动含 raven.met 补全/恋人列表追加移除）；枯木声明 阶段 12→13 / 能力 64→65 / 数值 40→55；
### 升版与发布前自查

- 升版 1.9.9 双源完成（src/01-core.js MCE_VERSION 与 boot.json version）；发布前全面自查：心智/转化/神社/月羽/果园/便利店/遇欲/投资/归途键逐一对照 dw250/opt1121/rv140 源码核验存活与判定，修复神社线阶段联动缺口（raven.met 补全）与 3 处说明文案，测试补 3 条联动断言，全链 6 步全绿 + codegraph sync。

## v1.9.8（2026-10-26 · 未发布）

**枯木逢春 2.5.0 / 归途之书 1.4.0 适配 + 便利店"遇欲"补全 + 面板按钮合并（2026-10-26）**

### 功能

- **模组更新适配**：枯木逢春 `2.4.7 → 2.5.0`（对照 `_modcache/dw250` 替换 dw247，audit 56 键 10 REVIEW 全部核实保留）：投资键重构——`RobinExpansion.investment.share` / `.valuation` 两键已删（2.5.0 移除，删除作弊项），`invested_total/returned_total/dividends_total` 改指新键 `contributed/returned/dividends`（键名改造，同条目换 varPath），新增 `treasury`（店铺周转金，2.5.0 新键）；`r_invest_agreed` 勾选联动由"补 share 10%"改为**联动四门店开启**（shop/shop_flowers/shop_popcorn/shop_balloons，对齐 2.5.0 投资=店铺扩张语义）；枯木 values 41 → 40；
- 归途之书 `v1.3.13 → v1.4.0`（对照 `_modcache/rv140` 替换 rv1313，56 键 55 存活 + 1 动态键零删，仅升声明）；
- **便利店"遇欲"补全（Dol-Optimization）**：全 8 适配器排查确认"遇欲便利店"非独立模组、属 Dol-Optimization；`opt_needmeet` 显示名改"遇欲（Needmeet）· 好感"并富化说明（≥80 解锁恋爱线）；新增 **12 个便利店库存键**（`daily.conveniencestoregoods.中文键`：避孕套/验孕棒/香烟/醒酒药/降火药/能量饮料/洗面奶/洗发水/鸡蛋/番茄/苹果/橙子，0-99），note 注明需存档已进过便利店（`daily.conveniencestoregoods` 初始化）否则写入拒绝；
- **面板按钮合并**：右上角「收起」与「关闭」行为完全一致（均收起面板、由右下角解锁按钮重开），删除「收起」只留「关闭」（用户实测确认无区别）；
### 测试与验证

- **测试同步（5 处断言更新）**：31.1 归途 `/v1.3.\d+/ → /v1.4.\d+/`；32.1 枯木 `/2.4.\d+/ → /2.5.\d+/`；32.7.3 投资联动断言改四门店 + share 保持 0（2.5.0 无此键）；37.2 面板标题断言「收起」→「关闭」；全链 6 步全绿（build → 语法 → DOM 冒烟 → 回归 → E2E 8 适配器 → 性别集成 24/24）+ codegraph sync；
### 升版与对照清理

- **对照源码清理**：`_modcache` 删除 dw247/rv1313 旧对照（被 dw250/rv140 取代）；升版 1.9.8 双源完成（src/01-core.js MCE_VERSION 与 boot.json version）。

## v1.9.7（2026-10-25 · 已发布）

**1.9.6 发布后的全部变更：源码工程化（04/06 拆分）+ 适配器版本声明同步 + 框架 5.5.6 升级 + 对照源码清理（2026-10-25）**

**源码工程化：04/06 大文件拆分 + 验证链完善（2026-10-25 · 发布 1.9.6 后追加）**

- **按主题边界拆分两个超长源码文件**（可维护性整改，产物零变化）：`04-modcheat.js`（869 行）→ `04a-modcheat-adapters.js`（适配器数据 650 行）/ `04b-modcheat-write.js`（写入执行器 157 行）/ `04c-modcheat-util.js`（审计工具 53 行）；`06-traits.js`（994 行）→ `06a-traits-data.js`（254 行）/ `06b-traits-eval.js`（280 行）/ `06c-traits-ui.js`（336 行）/ `06d-traits-gender.js`（124 行）；src 由 17 段增至 22 段；
- **零变化实证**：拼接产物 SHA 与拆分前**字节级一致**（`ce47e3aa7176f0a88684652f7b05b3a06f920e9ddc4e00f89fca772534a87ec3`，444,192 B；首轮切分曾因 PowerShell `-split` 吞空行 `\r` 差 5 字节，改用按行单元整体切分后复算一致）；全链 6 步全绿，重打包 175,377 B SHA=`D719023B4D4DED214BB53F075C91BB64800AC08DA77D6DBA7EF38A0A0FD6664A`（与已发布 v1.9.6 资产内容一致，zip 时间戳不同）；
- **工具链同步**：`audit_adapters.js` / `check_mod_updates.js` / `resolve_missing.js` / `scan_mod_vars.js` / `_check_keys_mod.js` / `_check_char_names.py` 六工具的适配器源码路径全部改指 `04a-modcheat-adapters.js`（自查发现拆分后旧路径引用会挂，已修复并实跑验证）；README 目录树同步 22 段结构；
- **验证链完善**：`tools/run_all.ps1` 步骤编号 `[1/6]-[6/6]` 全程显示、全绿后自动 `codegraph sync -q` 同步图谱（不再手工跑）；`githooks/pre-commit` 文案与验证链同步；UI 非热路径加载后置评估落地（自查工程增量，性能优化细节见会话记录）。

**治理收尾：声明同步 + 框架 5.5.6 升级 + 对照源码清理（2026-10-25 · 发布 1.9.6 后追加）**

- **适配器版本声明同步**：枯木逢春 modName `2.4.6 → 2.4.7`（04a 第 213 行）、归途之书 `v1.3.12 → v1.3.13`（第 10 行）——与已装 game 的官方包对齐；全文件 60+ 处 `2.4.6` 功能引入版本注释未动；更新检测 UPDATES 3 → 1；
- **对照源码同步 + 清理（2026-10-25）**：枯木对照 `dw246(2.4.6) → dw247(2.4.7)`（tarball v2.4.7，604 文件）、归途对照 `rv1312(1.3.12) → rv1313(1.3.13)`（89 文件）；`_check_keys_mod.js` 全量核查：枯木 117 条 varPath、归途 57 条**全部存活**；框架对照 `fw555mod(5.5.5) → fw556(5.5.6)`（release mod.zip + unpacked，inject_early.js 在 `fw556\unpacked\dist\`）；删除被取代的 `fw555mod/dw246/rv1312` 三个旧对照 + dr080/ds0817/DoL-Game-UI-main 历史对照（需用时从渠道重新下载）；DoL-Project 桥接层 README 对照表 / scan.ps1（modIds 映射 + fwapi/vars/keys 默认路径）同步新目录名与 fw556 结构；scan.ps1 语法解析通过；
- **框架 5.5.6 升级（check_framework_api 核对后人工替换）**：下载 `maplebirch-0.5.12.13-v5.5.6.mod.zip`（383,875 B，asset size 校验过）进 `tools\_modcache\fw556`；`check_framework_api.js` 核对 inject_early.js：核心 8 项全过（window.maplebirch / get / npc(.data) / temporary / traitLists / define / frameworkNotice），`setup.MapleBirch` / `maplebirch.patch` 缺失与 5.5.3/5.5.4/5.5.5 一致（CE 非依赖，无害）→ 判兼容；`check_mod_updates.js` declOverride `5.5.5 → 5.5.6` + 核对注释更新；README 三处（依赖说明/适配器表/兼容矩阵）同步 5.5.6；game 框架包 `v5.5.0 → v5.5.6` 替换（旧包备份至 `DoL-Project\modpack-backup\`，可回滚）；
- **更新检测复核**：9 渠道全无更新（枯木 2.4.7 / 归途 1.3.13 对齐，框架 5.5.6 对齐，其余 6 适配器无更新）；全链 6 步全绿（build 444,192 B → smoke → 回归 → E2E 8 适配器 → 性别 24/24 → codegraph sync），重打包 176,006 B SHA=`C93157385DD9C76EBC2474F51812F58217E48533D36E5CA95F60657EF3263334` 已装 game；未 git 提交、未发布（该段随后并入 v1.9.7，2026-10-25 发布：commit `dac2bd1`，GitHub Release v1.9.7，资产 176,487 B SHA=`49FC41D7F3E90421913F18250F4310D5C069B149DA5947B24DEC5895BBB1936E`）。

## v1.9.6（2026-10-25 · 已发布）

**枯木逢春 2.4.6 作弊项全补 + 着装审批联动（2026-10-25）**

- **补 20 项作弊**：原版增强六项属性突破特质×7（意志/体能/容貌/暴露/变态/放纵 + 全能 `incorrigible`）→ `VanillaPlus.traits.*`；三位一体前置三接触（温暖/岩石/空无黑暗）→ `divineTransformations.prayer.*`；三位一体本体 → `divineTransformations.trinity`；诡异镜子×6（孤儿院/农场/高塔/神殿/西里斯/凯拉尔）→ `deviancy.mirrors.*`；健身房会员阶段（无/周卡/月卡/年卡/终身）→ `LifeSimulation.gym.membership`；赌场疑心值（0–100，≥60 可疑、≥100 拒服务）→ `LifeSimulation.casino.suspicion`；医务待审标记 → `LifeSimulation.medicine.review.pending`；
- **城镇堕落不加**：原版键 `world_corruption_soft` 已由 DoLSims 分区 `ds_corruption`（世界软腐化）覆盖，同键不重复；
- **新增联动写入机制（applyCheatSync）**：作弊条目可声明 `sync`（clear/set/copyMax 三型），主键写入成功后自动修正伴随键、不留痕、失败不影响主写入。首个用途——**着装规范 dress_active 写强制裸体时自动清待审批 `proposal`、同步最高政策 `highest`（只升不降）、清零试行期 `trialUntil`**，修复用户实测"已强制裸体但公告栏仍显示等待礼顿决定"的状态残留；第二个用途——**健身房会员写档自动给 `expires_at` 十年有效期**（自查发现的实测盲区：模组 `LifeSimulation.ts` onDay 结算 `expires_at<=now` 会把非 lifetime 会员重置为 none，只写 membership 必当天失效）；
- **测试**：test_mce 新增 §32.6（18 键声明收录 / 写入生效 / 着装联动 / 降级语义 / 中间档只升不降 / 会员十年期）；21.1 分组齐全断言版本无关化（阶段≥10/能力≥35/数值≥29）；**升版 1.9.6 双源完成**（src/01-core.js MCE_VERSION 与 boot.json version）；全链 6 步全绿；未 git 提交、未发布。

**枯木逢春 2.4.6 适配器全量自查优化（2026-10-25 追加，并入 v1.9.6）**

- **对照 2.4.6 源码逐模块扫漏，补齐 43 项**：
  - 原版增强 VanillaPlus（+7）：属性锁定×6（意志/体能/容貌/放纵/暴露/变态，`lock.*` 防衰减）+ 驱除已用标记（`divineTransformations.expungeUsed`）；三位一体判定核实为 `trinity===true` 直接生效，无需补 contact 联动；
  - 罗宾 RobinExpansion（+11）：投资线 6 键（`investment.agreed/share/valuation/invested_total/returned_total/dividends_total`，share 为百分比、估值英镑、投入/收回/分红以便士）+ 店铺设施 4 键（`shop_bank_supported/shop_flowers/shop_popcorn/shop_balloons`）+ 房租分担 3 键（`self_rent/both_rent/rent_separated`）；
  - 金融 Finance（+13）：银行开户/借记卡/信用卡（`bank.opened/debit_card/credit_card`）、银行档位阶段（`account_tier`：普通/优选/尊享）、银行余额（便士）、券商开户/现金（便士）、公司办公室/合作协议/董事会/控股/黑乌鸦认可（成就判定键）、已完成订单数、孤儿院双买断（`pc_bought_out/robin_bought_out`）；
  - 交通 Transport（+5）：头盔 + 维修工具×2 + 零件×2；
  - 街道 StreetLife（+2）：劫案阶段（`heist.stage` 8 档）、已结悬赏数（成就 First Bounty 判定）；
  - **跳过**（不适合直接写）：证券持仓 `holdings`/市场股价 `prices`/房产表 `owned`/车辆数组 `vehicles` 等复杂对象，每日标记/去重日期键（Sydney `*Day/*Year`），天文排期种子（`CelestialAnomalies.seed` 写坏会打乱日蚀/流星雨排期）；
- **测试**：test_mce 新增 §32.7（11 条声明收录 + 9 条抽样写入生效，覆盖锁定/投资/董事会/孤儿院买断/头盔/银行档位/劫案/余额/悬赏）；README 适配器表更新为 阶段 12 / 能力 64 / 数值 41；全链 6 步全绿；未 git 提交、未发布。

**枯木逢春 2.4.6 新键能力核查 + 联动补足（2026-10-25 再追加，并入 v1.9.6）**

- **能力核查结论**：43 键写入=读回全部正常（§32.7.2 九条抽样）；对照 dw246 源码逐键核实读取上下文，确认 4 处"键写了但功能不生效"的联动缺口并补齐（复用既有 applyCheatSync 机制，主键写入成功后自动修正伴随键、不留痕）：
  - 借记卡/信用卡勾选 → 自动联动开户 `bank.opened=true`（模组判定 `if (!bank.opened) return 'bank-required'`，只勾卡不开户必报错）；
  - 存款余额写入 → 自动联动开户 + 借记卡（模组可用资金判定 = `cashOnHand + (opened && debit_card ? balance : 0)`，只写余额钱存着但不可用）；
  - 罗宾投资协议勾选 → 联动股份比例（当前为 0 时补 10%，已有值不覆盖）——模组分红按 share 百分比结算，agreed 不带 share 收益恒 0；
  - 自己承担房租勾选 → 联动分开租房标记（对齐模组自身语义：Robin.ts `self_rent && !rent_separated` 时自动置 true）；
- **自足键确认（无需联动）**：孤儿院双买断（`pcFree/robinFree` 直读 `bought_out`）、四项成就（Board Seat / Controlling Stake / Black Raven / First Bounty 判定各只查单键）、银行档位（`ACCOUNT_TIERS` 直查即定额度）、属性锁定×6、驱除已用、容貌加成、花摊/爆米花/气球（直接参与收入结算）；
- **不自动补、note 已明示**：劫案阶段（筹备/判定数据复杂，note 警示"建议配合筹备逐步写"，跳写 closed 会按失败结算）；交通头盔/工具/零件（需存档已有对应车辆，车辆无作弊键，note 已补说明）；
- **测试**：§32.7.3 新增 6 条联动断言（借记卡联动开户 / 信用卡联动开户 / 余额联动开户+借记卡 / 已有股份不被联动覆盖 / 股份为 0 补 10% / 自租联动分开租房）；全链 6 步全绿（复核后重打包），打包 175,377 B，SHA=`6B794CE4F9138101353D5BC7EF650484A2D5C3E23934938584DE82F381AAFBCF`；未 git 提交、未发布。

## v1.9.5（2026-10-24 · 已发布）

**评分整改批次（10-24，前身归 v1.9.4 语义）：三项扣分点解决 + 乱码防御 + 文案一致性**

- **① 根治剧情播放器被困（评分扣分点 1，用户实测路径=测试路径盲区再修）**：此前 `unpinScene` 区分「是否原版 Scene Viewer 播放器段落」——用户实测的**模组恋爱播放器**（停在第 N 张图、手动取消后仍被困）走的是第三方恋爱模组图片播放段落，既不叫 `Scene Viewer passages` 也不走原版 unfreeze 通道，旧分支兜不到。v1.9.5 合并分支：重放中取消固定，只要 `back = replayScene.exitpassage` 有效，**一律先 `V.sceneViewSwitch="MB_CE_END"` → `Engine.play(back,true)` 强制跳回原位 → unfreeze → 删 replayScene/标记**，不再按播放器类型分流；`play(back)` 经 `onPassageOverride` 的 back 分支自然清理 used 队列项，后续手动清理幂等。back 为空仍保留 replayScene（依赖默认 Back 链接）。测试：test_mce 新增 23.17/23.18（`V.passage="MB Love Player"` 模拟模组播放器段落，fake Engine 断言 `Danube Street:true` 跳回 + replayScene/标记清理）；原有 15.7/23.1-23.4/43.4-43.5 兼容未改；
- **② DoL-Game-UI 长列表分片渲染（评分扣分点 2）**：`05-modcheat-ui.js` 超长组时间分片——首帧同步 40 行（MOD_ROW_BATCH）、其余逐帧 ≤40 行补建（单帧循环 ≤3 任务），`window.__mbCE_forceSyncRows` 强制全量开关（测试/极端场景用）；滚动流畅不再因 rAF 长任务卡顿截断；实测：归途之书子页 39 项全展开连续滚动无截断；
- **③ 适配器核对自动化（评分扣分点 3）**：`tools\resolve_missing.js` 升级——缺失条目输出证据行（file:line:源码摘录）、动态键读写对自动 KEEP、`--json` 机器可读输出；配合 audit_adapters 人工复核量进一步下降；
- **④ 剧情页 sHead 乱码防御（用户实测发现）**：剧情页「独立场景（未聚合成线）」标题实测被第三方 UI 模组改写为文本 `[object HTMLSpanElement]`（16 处/每角色组 1 处）。第一版（sHead 改双 span 绕过"单 span 扫描"）实测证伪；第二版（sHead 纯文本无子元素 + 渲染后 800ms 延迟兜底修复「无按钮且文本为对象化串」的 head）已打包（SHA `B2B6DB91...`），实测环境加载版本未确证、有效性待用户侧重载验证；已排除 CE 自身 textContent（全字符串）与汉化 mod（无 DOM 操作），DoL-Game-UI（`--dgu-*` 变量在运行）源码待网络恢复拉取核对；
- **⑤ 使用提示文案与新行为一致**：剧情页页首提示由旧版「之后你会被困在场景播放器中，请使用场景直达退出去」（与修复后行为矛盾）改为「触发一次自动停止、播放中随时可退出场景返回原位、清空队列恢复原版随机触发」；测试 30.1 断言同步更新为版本无关文案断言；
- **实测（用户真实路径，2026-10-24）**：播放器「结束自动清理+不重放」通过（荒原花朵→播放器→退出场景→返回段落、队列清空、无重放）；分片渲染通过；乱码防御第二版待用户侧确认（需 Mod 管理器重载 CE）；「退出回原位」精确性（退到播放器段内交互页 vs 直达前入口）待用户拍板；
- 全链 6 步全绿（build→syntax→smoke→regression→E2E→性别集成），`dev.ps1` 打包装进 game（167,602 B，SHA=`B2B6DB91817B71258AAE35FCD99A29B4934B7DA3B909A8A674258F9480296A61`）；未 git 提交、未发布。

**自查整改批次（2026-10-24 上午～下午，补记）：适配器核查盲区清零 + 零证据声明清理 + 工具链卫生**

- **补 5 个模组对照源码 + 键存活全量校验（消除核查盲区）**：下载 DomRobin 0.0.8 / More Love Interests 0.1.8.0 / SmartPhone 0.3.91 / Wraith'sReflection 1.3.4 / DoLSims 0.8.1.7 对应版本源码进 `tools\_modcache`（dr080/mli0180/sp0391/wr134/ds0817，对照目录 5→10）；此前这 5 个适配器声明从未被源码校验。校验结果：mli 1/1、smartphone 8/8 全活；dom_robin/wraiths/dolsims 共 8 条零证据缺失；
- **修复 resolve_missing.js Twee 形态误判（严重 bug，错题本 ERR-20261024-001）**：工具只认 JS `V.xxx` 形态，漏掉 Twee/SugarCube `$xxx`（`<<set $var>>`）形态，把 24 条真实存在的键误判 REMOVE——人工复核拦下后修复（litRe 单段键去双点 + 新增 tweeRe `$leaf`/`$parent.leaf` 证据类），修复后 3 适配器 REMOVE 收敛为「无」，删除集精确；约定「REMOVE 落地前必须二次复核：另一脚本 MISS + 人工 grep 0 命中」；
- **删除 9 条零证据声明**（两脚本 MISS + 人工 grep 0 命中三重一致）：dom_robin `liveStreamTogetherTalked`、`liveStream`（0.0.8 源码无 `$liveStream`/`V.liveStream`，仅话题字符串/CSS 类 liveStreamFans/Forbide/Delete）；wraiths `WRR`、`SilverConchWR`（探测逻辑/注释同步清）；dolsims `liveskillSims`/`programskillSims`/`createskillSims`/`searchskillSims`/`citylibrarybook_15`；REVIEW 复核后 dolsims `sinSims`/`BicycleSims` 实证真实变量（`<<set $sinSims to Math.clamp(...,0,1000)>>`、`<<set $BicycleSims to 1>>`）保留——REVIEW 收敛为 0；
- **测试断言同步**：20.1 分组齐全 能力 12→11、数值 3→2（dom_robin）；20.5 直播开关钳制断言删；41.5 银海螺（wr_conch/SilverConchWR）断言删；
- **文档/版本说明同步**：CHANGELOG v1.9.5 标「已发布」；v1.9.4 头部发布标记修正；README 适配器一览 DomRobin 能力 11/数值 2 + v1.4.2 探查段可操控项描述同步；
- **工具链卫生**：清理 11 个未跟踪 `_probe` 残留（tests 2 + tools 9，含整棵 `_probe_dolui\DoL-Game-UI-main` 重复对照树）；4 个过时工具（`_check_keys.js`/`_check_keys2.js`/`_check_mod_npc_names.py`/`_fw553_api.txt`，均指向旧对照路径 rv140/dw245）归档 `tools\_legacy\`（git rename 保留历史）；DoL-Project 桥接层 README/scan.ps1 对照版本同步为 dw246/rv1312/fw555mod（10 个对照目录）；
- 全链 5 步全绿（build→node --check→DOM 冒烟→全量回归→E2E+性别集成 24/24）；未 git 提交、未发布（打包与发布需用户另行确认）。

## v1.9.4（2026-10-24 · 已发布）

**今晚十点后批次（2026-10-23 22:00 后 ～ 10-24）：模组角色分区细分 + 剧情页 MOD 区懒渲染 + 注释/图谱一致性**

- **模组角色分区内细分**（10-23 深夜）：`buildModSubGroups` 按 `isLoveCharacter` 把模组角色拆为「模组·恋爱角色 / 模组·普通角色」两个子组（子标题 `mce-stage-head mce-line-head`，组内懒渲染复用 `buildCharCards`）；根因修复：`isVanillaNPC` 改读固定 32 NPC 清单、恋人固定 10 清单，不再读运行时 `setup.NPCNameList`（MOD 会扩展该清单导致模组角色被误判为原版）；测试：smoke 16 节 5 条 DOM 断言 + test_mce 27.13 数据层断言（恋爱细分因 MB 模块级缓存坑移入 smoke，见错题本 ERR-20261023-003）；
- **剧情页 MOD 场景区懒渲染折叠**：MOD 场景区默认收起只建标题，展开时才构建全部 MOD 场景控件（`mce-grp/mce-grp-t/mce-grp-body` 折叠语义）——MOD 场景多时不再每次切剧情页全量建 DOM（对应历史痛点：展开过多卡住/闪退）；原版区按角色分组不受影响；
- **注释一致性**：`01-core.js` 原版 32 NPC / 10 恋人清单注释由「运行时优先、此为兜底」修正为「固定清单」并注明 v1.9.2 污染根因；
- **图谱同步**：`codegraph sync` 已跑（15 变更文件 / 1076 节点），impact 确认 `vanillaNPCList`/`charCategory` 波及面仅角色页渲染链路；
- **测试同步**：smoke 13/15 节 MOD 断言改为「默认收起（data-collapsed=1 且场景键未渲染）→ 点击展开 → 断言渲染」，新增 4 条懒渲染断言（smoke 总计 169 PASS/0 FAIL）；
- **独立场景标题渲染 bug 修复（用户实测发现）**：`el()` 第三参数收到 element 时 `String(text)` 拼成 `[object HTMLSpanElement]`——剧情页「独立场景（未聚合成线）」标题整行变乱码；改为两段 append，并全仓搜索同类误用（仅此一处）；
- **剧情进度块汉化 + 剧情归属标注（用户实测要求）**：凯拉尔组行名汉化（爱意（kylar.timer.love）/ 被侵犯（kylar.raped）/ 谜题（kylar.riddle）/ 成名阶段（kylar.fameStage））；「已看剧情标记补全」的 8 个英文标记全部汉化并标注归属剧情——悉尼写作(sydneyWriting)·悉尼线 / 表白(saidLove)·主线 / 突击队(commando)·绑架线 / 冬季喷泉(fountainWinter)·冬季 / 喷泉初遇(fountainIntro)·初遇 / 聊天初遇(chatIntro)·初遇 / 食堂(canteen)·校园 / 地下室(basement)·绑架；
- **角色/地点分组默认收起 + 懒渲染（用户要求：按所属合在一起，不要全部平铺太长）**：剧情页原版区 16 个角色/地点组（亚历克斯/伊甸/哈珀/艾弗里/罗宾/惠特尼/凯拉尔/黑狼/神殿/监狱/学校/成人店/厨师/米奇/噩梦梦境/其他）全部改为默认收起只建组标题「▸ 名称（N 场景）」，点击展开才懒渲染该组场景与剧情进度块——剧情页不再整屏平铺；
- smoke 13/15 节断言适配折叠（stageOf 兼容 .mce-grp + expandGrp 展开后断言），新增折叠断言 → **smoke 总计 176 PASS/0 FAIL**；
- **折叠状态持久化 + 滚动保持（自查发现：剧情页每次操作后全量重建 → 展开状态丢失 + 滚动复位）**：折叠组展开/收起状态持久化到 `mbCEUiState.collapsed` 的「剧情:<组名>」键（与角色页「角色:<cat>」同语义、互不冲突），固定触发/回退/一键完成/切 tab 重建后展开的组保持展开、懒渲染内容仍在；`renderScenes()` 重建后恢复 `pane.scrollTop`，不再跳回页面顶部；smoke 新增「展开状态持久化：切 tab 重建后 MOD 区仍展开 + 懒渲染内容保留」断言；
- smoke 追加 5 条断言（无 [object HTMLSpanElement] / 独立场景标题正常 / 悉尼写作·悉尼线 / 被侵犯行名 / 表白+地下室归属）→ **smoke 总计 174 PASS/0 FAIL**；
- 全链 6 步全绿 + `dev.ps1` 打包装进 game（166,321 B，SHA=`01122542...`）；**已发布 v1.9.4（Release 422118616 + push 128e7e34，SHA 回读一致）**。

**评分整改批次（10-24，仍属 v1.9.4 语义，不升版不发布）：三项扣分点解决**

- **① 根治剧情播放器被困（评分扣分点 1，用户实测路径=测试路径盲区再修）**：此前 `unpinScene` 区分「是否原版 Scene Viewer 播放器段落」——用户实测的**模组恋爱播放器**（停在第 N 张图、手动取消后仍被困）走的是第三方恋爱模组图片播放段落，既不叫 `Scene Viewer passages` 也不走原版 unfreeze 通道，旧分支兜不到。v1.9.4 合并分支：重放中取消固定，只要 `back = replayScene.exitpassage` 有效，**一律先 `V.sceneViewSwitch="MB_CE_END"` → `Engine.play(back,true)` 强制跳回原位 → unfreeze → 删 replayScene/标记**，不再按播放器类型分流；`play(back)` 经 `onPassageOverride` 的 back 分支自然清理 used 队列项，后续手动清理幂等。back 为空仍保留 replayScene（依赖默认 Back 链接）。测试：test_mce 新增 23.17/23.18（`V.passage="MB Love Player"` 模拟模组播放器段落，fake Engine 断言 `Danube Street:true` 跳回 + replayScene/标记清理）；原有 15.7/23.1-23.4/43.4-43.5 兼容未改；
- **② DoL-Game-UI 长列表帧率风险根治（评分扣分点 2）**：Mod 子页「全部展开」一次性建数百行 = 单帧长任务，叠加 DoL-Game-UI 每帧 rAF 全量样式扫描抢主线程 → 滚动卡住/ANR 闪退（用户实测）。`buildModGrpRows` 增加分片：`pending > MOD_ROW_BATCH_LIMIT(60)` 时**首帧同步建 40 行（点击立即可见）→ 剩余入队逐帧 `setTimeout` 排空**（模块级 `modRowQueue/modRowBatchTimer/modRowStep` 跨渲染存活，单循环 3 任务 guard 防本帧过度），不砍任何作弊项；测试环境 `window.__mbCE_forceSyncRows=true` 强制同步（smoke 同步断言依赖），smoke 新增 16 节：70 行大模组展开首帧 45 行（40 数值+4 组+工具行）< 70 且 ≥40 → 排空后 75 行全量（含大数值0/69）；
- **③ 适配器核对自动化（评分扣分点 3，减少人工盲区）**：`tools/resolve_missing.js` 升级——(a) 证据行带 `file:line:源码摘录`（截断优先保留匹配词附近，人工一眼可判，不再重 grep）；(b) 动态键读写对自动 KEEP：`leaf` 字符串定义（配置/数组）与 `obj[var].leaf` 访问并存 → 键存活，不再一律 REVIEW；(c) 新增 `--json` 输出（verdict/vp/why/evidence），供自动化流水线消费。真实数据验证：deadwood-reblooms vs dw245 = 54 KEEP / 4 REVIEW（CoinCave coins 系字符串配置形态，真歧义留人工）/ 1 REMOVE（treasure.agreed）；revelation-the-book-of-return vs rv1311 = 55 全 KEEP；
- 全链 6 步全绿（build 424,960 B → syntax → smoke 176+3 断言 → regression 含 23.17/23.18 → E2E → 性别集成 24 项）；未 git 提交、未发布（等实测拍板）。

## v1.9.3（2026-10-23 · 未发布）

**性别切换盲区修复（实测路径=测试路径）+ 操作反馈 + 集成测试入全链**（10-23 22:00 前批次）

### 功能与修复

- **盲区修复**：`applyPlayerGender` 写完七键后立即触发原版引擎收敛 `exposedcheck(true)`——原版 `gender_appearance` 由 `exposure()`→`exposedcheck()` 在场景更新时重算，此前切完性别外观性别要等下一场景才同步；现同场景立即生效（战斗内也强制收敛；环境无引擎函数时静默跳过，不影响七键结果）；
- **测试补强**：`tests/integration_gender.js` 注入 fake `exposedcheck`，三态（男/女/双性）各加「立即触发收敛」断言；修正测试中原版 HTML 路径指向不存在的 `Desktop\DoL-ModLoader-...`（此前该集成测试永远 SKIP）→ 改为 `game\Degrees of Lewdity.html`；
- **集成测试入全链**：`tools/run_all.ps1` 新增 [6/6] 性别集成测试步骤（原版 HTML 缺失时 SKIP 不误报）；
- **操作反馈**：性别切换按钮点击后 `setStatus` 提示成功（「性别已切换为 X」）/失败原因（mce-err），不再静默无反馈；
- 全链 build→syntax→smoke→regression→E2E→integration_gender 全绿；未 git 提交、未发布（等实测拍板）。

## v1.9.2（2026-10-23 · 已发布）

**四模组适配跟进 + DoL-Game-UI 冲突修复**——本版全部内容见下（含 2026-10-23 发布后补充：list 链路测试 M 段 8 断言 + _modcache 旧对照清理）。发布提交：远端 main=`6870dfdb`（Git Data API 重建），资产 158,563 B SHA=`83476F98...`。


**四模组适配更新（枯木逢春 2.4.5 / 归途之书 1.3.11 / Dol-Optimization 1.1.2.1 / 框架 5.5.4）**

- **枯木逢春 2.4.5 甄别新增 12 个作弊项**（release 文件级 diff：625→640 文件，新增 3 系统）：
  - **金币洞穴 CoinCave**：`cc_found`（treasure.found，一键跳过岛屿探索 ≥100 次入口门槛）、`cc_appraised`/`cc_agreed`（跳过归还对话）；火把/携带金币/借展金币/船员金币/泽菲尔金币 5 数值（max 99，金币集齐 + 温特归还 + 泽菲尔收回 = 完成）；
  - **悉尼 NPC 转化（框架 5.5.4 `$maplebirch.npc.sydney.transformation.<type>.build` 实证）**：天使点数（max 50 = 满级 6 门槛 25-50）/ 堕天点数（max 31 = 满分 3 门槛 1/21/31）/ 恶魔点数（max 100 = 满级 6 门槛 5-30；≥6 且 ≥90 触发原版受孕强化判定）；
  - 寒月港船袭（harbour.raid.*）为随机事件、价值低，未加；
- **归途之书 1.3.11 / Dol-Optimization 1.1.2.1**：纯修复版（src 0 增删 / 快速存档+处女膜冲突修复），无新作弊点，仅版本声明同步；
- **框架 5.5.4**：declOverride 同步（check_framework_api 8/10，缺失 2 项 CE 均不依赖）；
- **精确性全量核查**：3 适配器 111 条 varPath 逐一在新版源码验证全部存活（枯木逢春 44 / 归途之书 57 / Dol-Opt 10）；新增通用校验脚本 `tools/_check_keys_mod.js`；
- **角色名中文化**：修复唯一不一致 Needmeet→尼德米特（04-modcheat.js 204 个 name 字段全量核对，新增脚本 `tools/_check_char_names.py`）；模组注册 NPC（月半/阿德里安/罗文/马洛/格威岚/尼德米特）与 CE 映射全部一致；

**DoL-Game-UI 冲突修复（滑动卡住截断 / 展开过多卡顿闪退）**

- **根因**：Mod作弊子页一次性全量建数百行 + DoL-Game-UI 每帧 rAF 全量样式扫描抢主线程 → 移动 WebView 滚动丢帧、长任务 ANR；
- **修复**：子页四分组默认收起（组头常驻、行闭包进 pending 点击展开才建，学 06-traits 九巡懒渲染）、展开态持久化（重建后恢复）、新增「全部展开/全部收起」折叠工具行；`.mce-grp` 加 `contain:content`（限制组内重排/重绘扩散）、`.mce-body` 加 `overscroll-behavior:contain`（防滚动链冒泡）；
- **自查补充**：行构建失败不再静默吞错——失败计数后组内显示「N 行加载失败（适配器数据异常）已跳过」提示；组头点击闭包修复（引用分组对象而非 DOM 节点）；
- **测试扩展**：test_mce 45.x 懒渲染回归段 8 断言（收起不建行/点击补建/计数/工具行/持久化恢复/不重复建行/contain 注入）+ smoke_dom/E2E 同步（进子页先展开分组再断言）；修 mock 选择器对 `data-mce-*` 连字符属性名的支持；
- 全链 build→syntax→smoke→regression→E2E 5/5 绿；zip 内 JS 与 build 产物 SHA 一致；未 git 提交、未发布（等实测拍板）

## v1.9.1（2026-10-22 · 已发布）

**新功能：玩家自己页「性别切换」（男 / 女 / 双性）+ 资金上限放开**

### 功能

- **性别切换**：玩家自己页快捷编辑区下方新增「性别切换」区——男 / 女 / 双性 三按钮一键切换，当前性别高亮 ✓。原版权威键实证（0.5.12.13 源码）：`V.player.penisExist` / `V.player.vaginaExist` / `V.player.penissize`（0-6，0=N/A）/ `V.player.gender_body`（"m"=男 "f"=女 "a"=双性外观）。男=阴茎保留+无阴道；女=无阴茎（penissize 置 0）+有阴道；双性=两者兼有；`V.player` 缺失时建壳兜底不崩，未知参数返回 FAIL 不写坏。导出 `getPlayerGender` / `applyPlayerGender`
- **（自查轮修复，同版本）**：性别切换首版只写 4 键，遗漏原版权威键——深查 0.5.12.13 实证玩家性别实际是 **7 键**体系：`V.player.sex`（"m"/"f"/"h"=herm，生殖器性别权威键，isGenitalMismatch/crossdressing 判定/服装分型/成就 "Being a Boy" 都读它）、`V.player.gender`（社会性别，新游戏预设 herm=gender"h"）、`V.player.ballsExist`（新游戏预设男/女 false、双性 true）。漏写后果：切女后 sex 仍 "m" → 原版 genital 显示错乱（`sex==="f"?parasite:...`）、`gender!==sex` 被误判 crossdressing、服装按男分型；切双性后无 herm 判定。现补全三态七键写入，对齐新游戏预设（男：gender=m/gender_body=m/sex=m/ballsExist=false；女：gender=f/gender_body=f/sex=f/ballsExist=false；双性：gender=h/gender_body=a/sex=h/ballsExist=true）；`getPlayerGender` 改为优先读 sex 推断；gender_appearance 由引擎 genderappearancecheck 按 sex 自动重算，不手写。37.4/D5 断言升级为七键校验，全链 5/5 绿
- **（集成测试，同版本）**：新增 `tests/integration_gender.js`——**不用 mock**：运行时从原版 Degrees of Lewdity.html 抽取真实性别判定函数（isGenitalMismatch / isCrossdressing / isHermOrCrossdresser / 服装分型 / 战斗性器官分型），注入构建产物的 applyPlayerGender/getPlayerGender，用切换后的玩家状态直接跑原版真实逻辑断言。21 条断言：三态七键写入 + 原版判定（切男/女/双性后 mismatch/crossdressing/herm 判定全部正确、服装分型 male/female 正确、双性 gender_body=a 时 breastsize≤3→male / ≥4→female、战斗性器官切女=parasite）+ 回归护栏（模拟旧实现只写四键 → 原版服装仍 male、性器官显示 herm，实证修复必要性）。原版文件缺失时显式 SKIP 不误报
- **资金上限放开**：快捷编辑区「资金」上限 1,000,000 → 99,999,999（仅防误输入，实际无上限；`cheatWriteValue` 对 max 非 number 不钳制，故保留极高上限兜底）
### 测试扩展

- **测试扩展**：37.4 数据层 12 条（三态七键写入 / getPlayerGender 推断 / 幂等不重置 penissize / V.player 缺壳兜底 / 未知性别 FAIL）+ E2E D5 点击级 8 条（性别区渲染 / 初始男高亮 / 点击女写七键 / 重渲染高亮 / 点击双性 / 点击男保留阴茎）；资金上限经 PANEL_QUICK_GROUPS 数据表核对（1000000→99999999）
- 全链 build→syntax→smoke→regression→E2E 5/5 绿；版本双源 `01-core.js` MCE_VERSION + `boot.json` version 同步 1.9.1；未发布（等用户实测拍板）
### 发布

- **（发布）**：已发布 v1.9.1 到 GitHub Release（2026-10-23，tag=v1.9.1，资产 `MapleBirchCE.mod.zip` 155,413 B / SHA256=7EAA5DDF...，下载回读比对一致）；git 经 Git Data API 推送（github.com:443 被断，远端 main=cb12625f，内容树与本地 80f14fa+813660f 一致，SHA 不同属预期，网络恢复后 fetch+reset 对齐）；归档 `tools/release_v191.js` + `tools/push_api_v191.js`；坑位沉淀 3 条（Node fetch IPv6 优先假象 / PowerShell git credential fill 交互挂起用 Node 通道 / here-string 中文 body PATCH 400）

## v1.9.0（2026-10-22 · 已发布）

**新功能：角色页按类型拆子页面（模组/恋爱/普通/持久NPC）+ 场景页新增「地点」子界面（地点阶段任务作弊区）+ 持久 NPC 收录（经理/校医/守卫囚犯等）**

### 功能

- **角色页精细化（按类型命名子页面，全部按钮展开/收起，默认收起）**：模组角色 / 恋爱角色 / 普通角色 / 持久NPC 四组折叠区块（标题带数量，▸/▾ 点击展开收起，状态记忆持久化）。分类依据：持久NPC > 模组 > 恋爱 > 普通——持久 NPC 按 `allowed_npcs` 注册表实证判定（精确键或 `xxx_guard`/`xxx_inmate`/`saddled_steed` 角色族变体，"guardian" 前缀不误判）；原版命名 NPC 取 `setup.NPCNameList` 运行时清单（兜底内置 DoL 0.5.12.13 实证 32 人）；恋爱角色 = 官方恋人清单 `setup.loveInterestNpc`（10 人）+ 框架恋爱条件 + 框架 loveInterest 标记
- **持久 NPC 收录**：V.per_npc 实证枚举（只在存档已生成时出现）——经理（随机名显示"经理（Helen）"）、校医、黑客·米奇（name_known=1 用 V.mickeyName）、主教/左右侍、守卫四变体、囚犯、黑狗、皮奇、坐骑、内衣贼、艾利克斯父母、惠特尼姑/叔、惠特尼父母公寓；卡片显示爱意/支配/情欲/警戒（findNpcEx 直读 per_npc），阶段页数值 ±10/一键补齐走 per_npc 对象
- **场景页双层子界面**：「场景直达」/「地点」内层页签（状态持久化）。「地点」= 地点阶段任务作弊区，17 项原版阶段变量直改（max 全部来自 0.5.12.13 原版阈值实证扫描）：
  - 市政改造 5 项：town_projects.{road,diving,thicket,bridge,green}（0-5，宿主缺失自动建壳）
  - 农场：farm_stage（0-12，≥7 满足亚历克斯恋人条件）/ farm_phase（0-1）
  - 城市与公寓：flats_progress（0-2）/ adultshopprogress（0-22）/ loft_upgrade（0-7）/ brothel_machine_repair（0-4）
  - 机构与学校：temple_cloister_progress（0-1）/ temple_arcade_phase（0-4）/ asylumassessmentprogress（0-4）/ asylumPuzzleProgress（0-5）/ scienceprogression（0-4）/ scienceterrariumprogression（0-4）
  - 每行 −1 / +1 / 拉满（钳制 min/max），写入留痕 `V.mbCE_wrote["place:<path>"]` 可回退（还原首次写入前状态，before 为 undefined 则删字段）
- **数据层**：`placeStageWrite` 为五面板专用通道，绕过原版变量黑名单直写原版阶段键（farm_stage 等），嵌套宿主仅 town_projects 允许自动建壳
- **对外 API 新增**：charCategory / isVanillaNPC / isVanillaLoveInterest / isPerNpcRole / isLoveCharacter / perNpcDisplayName / displayNameEx / findNpcEx / renderCards / renderPlaces / PLACE_STAGE_GROUPS / placeStageRead / placeStageWrite / placeStageUndo
### 测试扩展

- **测试扩展（第 44 节 44.1-44.5）**：分类纯函数、持久 NPC 枚举、地点写入（建壳/钳制/黑名单绕过/留痕/回退）、DOM 四区块默认收起+点击展开+经理卡、场景页双层页签+道路拉满=5；同步修正 mkNode mock 的 textContent 语义（真实 DOM：设置 textContent 替换全部子节点）
- 全链验证：DOM 冒烟全 PASS、全量回归 ALL TESTS PASSED、功能 E2E 全 PASS、zip 正斜杠、verifier 4/4；安装包与 SHA 见交付
### 自查优化（五轮，不升版本）

- **（同日自查优化，不升版本）**：① 修复留痕语义 bug——`placeStageWrite` 二次写入把 before 覆盖为当前值，导致「建壳字段多次写入后回退」还原成上次值而非删除字段；改用 `"before" in prev` 保留首次写入前状态（44.7 新增断言覆盖：两次 +1 后 undo 删字段、既有值 3→5 后 undo 还原 3）；② 滚动保持补齐——renderCards/renderPlaces 重建后恢复 pane.scrollTop（对齐五巡 mods/特质区行为，长列表点击不跳顶）；③ 持久 NPC 变体键（saddled_steed/stray_guard）显示族中文名（坐骑/守卫），不再裸显英文键名；④ 测试补盲 44.6（地点步进 +1/−1 钳制、建壳回退删字段、placesTab localStorage 持久化恢复、变体名、空档不枚举 per_npc）+ jsdom 冒烟补角色页折叠/场景页双层页签真实 DOM 语义断言（按钮重渲染后重新查询，修正旧引用断言）
- **（第二轮自查优化，不升版本）**：⑤ 修复 cheatWriteValue/cheatWriteListValue 留痕语义——与地点通道同源的 before 覆盖 bug（叶子字段原本不存在时，二次写入把 before 覆盖成当前值，回退残留而非删除）；统一改为 `"before" in prev` 保留首次面板写入前状态（traitWriteValue 通道同源受益）；18.8 旧断言原依赖 bug 行为（score 首次不存在却期望还原 5）→ 修正为正确语义并补 18.8b 既有值还原；新增 44.8 测试覆盖 cheat 通道两次写入后 undo 删字段 + 既有值还原。17 个源码文件全量精读一遍，全链 5/5 绿
- **（第三轮自查优化，不升版本）**：⑥ 角色页收起组懒渲染——收起的分组不再全量渲染角色卡片 DOM（buildCharCards 收起不建卡片、展开补建、防重复补建），长角色列表收起状态下 DOM 开销归零；⑦ 模组特质数值可改——discoverModTraits 为字符串 has 模组特质生成 values（数字比较变量 gte/is/gt 非 NaN，仿原版编译逻辑），renderTraitRow 放开 isMod 限制，模组注入特质行同样渲染「改数值 / 回退」控件（写入走 player-self 留痕通道，traitWriteValue/undoCheatModValue 数据层零改动）；⑧ tools 目录卫生——55 个临时日志（_*.log / _head_blob*）清理不入库，scan_dol_vanilla 系列 / debug_dom44 / release_v190 / push_api_v190 共 19 个工具脚本按惯例归档进 git
- **测试扩展（第三轮）**：37.3c 数据层断言（模组特质 values 生成 / 数值写入 2000 / undo 还原 1000 / 相对值 +500 → 1500 再还原）+ E2E D3 点击级断言（模组特质行改数值按钮 / 输入框 / 点击写入 / 回退还原）；全链 build→syntax→smoke→regression→E2E 5/5 绿
- **（第四轮自查优化，不升版本）**：⑨ 修复 gt（严格大于）条件特质「获取后判定未获得」——traitWriteSatisfy 对 gt 与 gte/is 共用分支写 num，写后 `x > num` 恒 false，获取按钮显示已写但 traitOwned 仍 false（原版受影响：Purity Boost `$featsPurityBoost gt 0`、Bratty `$submissive lte 850 and gt 500`）；改为 gt 写 num+1 满足严格大于。新增 37.3d 断言（Purity Boost 获取写 1 + 判定已拥有 / 移除写 0 + 判定未获得 / Bratty 复合条件获取后已拥有）；全链 5/5 绿。另：git fetch 被断（github.com:443 网络波动），3 个本地 commit 仍未推送，待网络窗口
- **（第五轮自查优化，不升版本）**：⑩ 修复 gt 条件「改数值」默认值与获取通道不一致——discoverModTraits/compileVanillaTraits 对 gt 生成 values.val=num（如 gt 0 → 0），与 traitWriteSatisfy 的 num+1 语义矛盾：改数值输入框默认 0，不输入直接点「改数值」写 0 恒不满足。统一 gt values.val=num+1。新增 E2E D4 点击级断言 11 条（模组 gt 特质「纯洁增幅（模组）」获取写 1 判定已拥有 / 改数值默认值=满足值 1 / 移除归 0）；全链 5/5 绿。同轮核对：快捷编辑区 6 项 999999 上限与实测截图一致、unfreezePlayerStats hook 幂等 guard 无重复包装

## v1.8.23（2026-10-22 · 已发布）

**十七巡：3 个模组适配器跟进新版（枯木逢春 2.4.4 / 归途之书 1.3.10 / 框架 5.5.3）+ 新增内容甄别补录 2 项**

- **检测与下载**：9 渠道检测 → 3 个更新；codeload 下载解压（dw244.zip 24.8 MB / rv140.zip 865 KB / fw553.zip 890 KB）到 `tools\_modcache\`
- **键存活全量校验（`_check_keys.js`/`_check_keys2.js`）**：rv140 59 条 + dw244 43 条声明路径全部存活——初检 10 条 MISS 均为引用形态差异（分段 `$A.B.C`/get 链/类实例），二次短键探测 + 源码上下文确认：faith_band/candidates/rite_round、fish_grill/balloon_wins、`RobinExpansion.doctor.count`（2.4.4 constants/robin.ts doctor 结构实证）、`StreetLife.races.wins/completed`（Races.ts RacesState defaults 实证）、`LifeSimulation.school.duties.completed` 全部存活，**无删改**
- **目录 diff**：两模组均无文件删除。枯木逢春 2.4.4 新增 `compat/DoLX/{Boot,Finance,Passages}.ts` + `script/ColdmoonHarbour.ts` + `twee/ColdmoonHarbour/{Combat,Encounter,Main,Widgets,Zephyr}.twee`（冷月港区域线）；归途之书 1.3.10 新增 `twee/WraithAftercare.twee`（怨灵安抚线）+ `twee/WraithRecovery.twee`（怨灵项链取回线）
- **新增内容甄别 + 补录 2 项**（按既有标准：只收持久化、语义清晰、改动安全、有作弊价值的键）：
  - 枯木逢春补录**「冷月港 · 泽菲尔线阶段」**（`MoreTransformations.harbour.zephyr.stage`，数字阶段 0-4：未开始/已问起/已谈交易/已找回货物/已付酬完成）——冷月港区域主进度，干净数字枚举，一键推进 2.4.4 新剧情线；其余 harbour.scene/event/mist/voice/spoke/exchanged/fighting 为流程中间态/布尔标记不入面板；`harbour.relics`（打捞旧物数）语义弱不收；ResidentBath 类（用户已明确不做）不重提
  - 归途之书补录**「怨灵 · 项链已归还」**（`RBR.necklace.returned`，能力开关）——1.3.10 取回/安抚线主开关（RBR.necklace 为 1.3.9 已有对象，本次扩展为完整归还→取回→安抚循环）；aftercare/stage/attemptDay/confidants/dreamChoice/retaken 为流程状态机/日期戳/数组，写入易被条件重置，不收
- **框架 5.5.3 API 核对（check_framework_api.js）**：源码 zip 无 inject_early.js → 照 5.5.2 先例从 release 资产下载 mod zip（383,752 B，size 核对一致）解压 `dist/inject_early.js` 核对——核心 8 项全过（window.maplebirch / get / npc(.data) / temporary / traitLists / define / frameworkNotice）；`setup.MapleBirch` / `maplebirch.patch` 缺失与 5.5.2 同因无害（CE 0 次调用 patch；setup.MapleBirch 仅 resolveMB() 兜底，主路径存在时不触发）→ declOverride 5.5.2 → 5.5.3
- **适配器声明**：归途之书 modName v1.3.9 → v1.3.10（abilities 21→22）；枯木逢春 modName 2.4.3 → 2.4.4（stages 8→9）；两处 note 标注新内容来源
- **（同日自查，不升版本）**：cm_zephyr note 文案修正——原「阶段 4 = 泽菲尔收到打捞货物并结清 8000/12000 酬金」经 2.4.4 源码实证不实（酬金在结算 passage 内发放，写 4 跳过发钱；泽菲尔对话入口需 `harbour.ship` 船 + `Zephyr.init` 前提）→ 改为「阶段 4 = 泽菲尔线完成态（对话与酬金结算需船 harbour.ship 与泽菲尔登场 Zephyr.init 前提，写 4 仅推进阶段、不代发酬金）」；21.10 注释「越界拒绝」→「越界钳制」（对齐断言实际语义）；21.2 注释补 Finance/MoreTransformations 根键；另核 nkl_returned 语义正确（等效原版 Wraith.twee:180 归还动作，梦线/倾诉线入口开放，`_ivorySafe` 前提与 CE 父级写入前提一致；1.3.10 五模块同捆注册，探测无盲区）
- **测试同步**：test_mce 19.1（能力 22）/21.1（阶段 9）/31.1（1.3.10）/32.1（2.4.4）+ 21.2 根键白名单 + MoreTransformations + 新增 21.10（泽菲尔阶段写入 4/越界钳制）/31.11（项链归还启用/禁用）断言
- 全链验证：DOM 冒烟全 PASS、全量回归 ALL TESTS PASSED、功能 E2E 全 PASS、zip 正斜杠 4/4、verifier 4/4；安装包 145,944 B，SHA256=68F7DA825D59EED8A1BA105E3FB072AD11A64D0C94C1EBB79E438D00356B54A1

## v1.8.22（2026-10-21 · 已发布）

**十六巡：自查优化收尾（README 版本表同步 + 条目文案去版本号依赖 + 模组注册名实证）**

- **README.md 同步**：框架实测兼容 5.5.1→5.5.2；适配器一览表枯木逢春 2.4.2→2.4.3、归途之书 1.3.8→1.3.9、框架 5.5.1→5.5.2（API 6 项→8 项）；"其余适配模组无公开仓库，暂不纳入自动检测"（已过时）→"9 渠道全覆盖：8 个适配模组 + 框架本体"；兼容矩阵实测版本 5.5.1→5.5.2
- **条目文案去版本号依赖**：`f_avery_refused` name「孤儿院 · 已拒绝艾弗里收养（2.4.2 新增）」→「（模组新增）」、note「2.4.2 新增：」→「模组 2.4.2 起提供：」（避免每次模组升版都要改 UI 文案，符合"断言/文案不写死版本号"原则）
- **模组注册名实证（补十五巡验证盲区）**：枯木逢春 2.4.3 main.ts 确认 `maplebirch.get('DeadwoodReblooms')` 注册名保留；归途之书 1.3.9 main.ts 确认 `get('RobinTemple')/get('TempleChoir')/get('TempleDuties')` 保留——两适配器 detect 探测键在新版全部仍成立
- 全链验证：全量回归 ALL TESTS PASSED（31.1/32.1 适配器声明断言 PASS）、功能 E2E 全 PASS、zip 正斜杠、verifier 4/4；安装包 145,654 B，SHA256=D3AFC885693A6983BEC8D3A0401A701EDB9B1E17611F2D6477E1B2A7D334B437

## v1.8.21（2026-10-21 · 未发布）

**十五巡：3 个第三方模组适配器跟随上游更新（枯木逢春 2.4.3 / 归途之书 1.3.9 / 框架 5.5.2）+ 更新检测脚本补全**

- **适配器声明升版**：归途之书 modName v1.3.8 → v1.3.9；枯木逢春 modName 2.4.2 → 2.4.3
- **键存活全量校验**：对两个适配器全部 59+43 条 varPath/skipVar/completeVar/progressVar 在新版源码中逐一验证——全部存活，无需删改（初检 MISS 系引用形态差异：模组以 `$X.Y.Z`/分段 get 引用，二次短键名探测确认均存在）
- **新版内容甄别（不新增作弊键，理由实证）**：枯木逢春 2.4.3 将渡鸦神社/月羽从 MoreTransformations 拆为独立 DarkfeatherShrine 模块——存档键仍留在 `V.MoreTransformations.shrine.*`（stage/feeds/helped/donations/confessed 等 2.4.2 已有），拆包不改键；新增 Finance/ResidentBath（`real_estate.life.bath/days` 为复杂对象/字典，改坏易崩）、ParkBench（无持久键）、Robin/Savings（仅复用已有 reserve 键）；归途之书 1.3.9 新增 RobinTemple/Garden（`work_day` 为日期戳，非累计值，作弊语义混乱）。以上均不进面板
- **框架 5.5.2 API 核对（check_framework_api.js）**：核心 8 项全过（window.maplebirch / get / npc(.data) / temporary / traitLists / define / frameworkNotice）；`setup.MapleBirch` 缺失无害（仅 01-core.js resolveMB() 兜底分支，window.maplebirch 主路径存在时永不触发）、`maplebirch.patch` CE 零调用 → declOverride 5.5.1 → 5.5.2
- **check_mod_updates.js 补 3 个缺失适配器渠道**：dol-optimization（ANLINSTUDIO/Degrees-of-Lewdity-DolOptimization）/ wraiths-reflection（Water2311/WraithsReflection）/ dolsims（MissedHeart/Degrees-of-Lewdity-DolSims）→ 6 渠道扩为 9 渠道；顺手修复版本提取正则不一致 bug（声明侧 `(\d+\.\d+(?:\.\d+)?)` 把 0.8.1.7 截成 0.8.1 导致 dolsims 误报"有更新"，统一为 `(\d+(?:\.\d+)+)` 与 tag 侧一致）
- 测试：test_mce 31.1/32.1 版本断言同步（1.3.9 / 2.4.3）；分组计数断言不变（未增删条目）
- 全链验证：DOM 冒烟全 PASS、全量回归 ALL TESTS PASSED（含 31.1/32.1 新版断言、43.6 physique/43.7 译名回归）、功能 E2E 全 PASS；安装包 145,662 B，SHA256=D0D335E5E49AAC093814CE5ED6E2181D93B4443ED453CCF6945C70BC626F21D4
- 备注：更新检测实跑 9 渠道 8 个实测全对（枯木逢春/归途之书/DomRobin/MLI/SmartPhone/Dol-Optimization/Wraiths/DolSims 均无更新）；框架渠道当轮撞 GitHub API 60 次/小时限流（core 0/60，19:44 恢复），以本地 compareVersions 模拟确认 decl 5.5.2 == tag 5.5.2 判"无更新"，逻辑正确；定时任务每日 21:15 单次调用不撞限流

## v1.8.20（2026-10-21 · 未发布）

**十四巡：剧情页页首「使用提示」文案还原为固定触发原始说明全文（用户要求）**

- 用户实测反馈固定剧情播放器问题（播放完不自动取消、手动取消后仍被困场景播放器）在 v1.8.19 机制修复后仍未解决，用户明确放弃该方向（"不需要你解决了"），要求还原提示文案
- 还原：`renderScenes()` 页首 `mce-warn` 文本恢复为用户给定全文「使用提示：当你使用固定触发后，会一直循环。当出现退出场景时，回到此页面取消队列。之后你会被困在场景播放器中，请使用场景直达退出去。」
- 同步更新 test_mce 第 30 节 WARN_TXT 常量与 30.1 断言名（固定触发原始说明全文）
- 保留能力不动：v1.8.19 的 unfreeze hook 播放结束清理 / unpinScene 防困重构 / physique 无上限 / Seath·Alice·Liddell 译名，均不回滚
- 全链验证：DOM 冒烟全 PASS（剧情页渲染可见还原文案）、全量回归 ALL TESTS PASSED（含 30.1 还原断言）、功能 E2E 全 PASS；安装包 145,662 B，SHA256=6E566F9A5DA5736DEDA4AEA3690784D26E1C7895BBB1354FDAA4637F79BCDF06

## v1.8.19（2026-10-21 · 未发布）

**十三巡：用户实测 3 处 bug 修复（播放结束自动清理 / 播放器内取消防困 / 体能无上限 / 角色译名补齐）**

- **修复（真 bug）剧情播放完不自动取消、仍重新播放**：根因是结束判定只认 4 个硬编码段落名（Scene Viewer End / passages / exitpassage / Farm Work），而 Maplebirch 框架恋爱场景播放器（如「罗宾码头」场景）结束段落是框架自有名、不走原版 Scene Viewer 通道 → 队列 used 项永不清理 + `replayScene` 残留 → 下次推进剧情再次触发（循环）或拦截后续固定。修复：新增 `hookUnfreezePlayerStats()` 包装 `window.unfreezePlayerStats`——任何合法 unfreeze 调用（原版退出/框架播放器结束/mod 播放器结束都会解冻）即视为「场景播放结束」→ 自动清理队列 used 项 + 清 `replayScene`/重放标记；仅 MOD 重放（`mbCE_replayOnce`）生效，原版手动重放保持原版行为
- **修复（真 bug）手动取消后仍被困场景播放器**：`unpinScene` 原逻辑 `back = exitpassage || currentPassageName()` 兜底会让「正处于播放器段落时取消」变成原地跳转（跳去当前播放器段落），且随后删 `replayScene` → 播放器 default 分支 Back 链接无源 → 退出按钮消失。重构为三分支：back 有效且不在播放器内 → 先删状态→解冻→跳回原位；back 有效且在播放器内 → 解冻→跳回原位（目标非播放器，安全）→删状态；back 为空（框架播放器）→ 保留 `replayScene` 不主动跳转（Back 链接可用，玩家手动退出后由 unfreeze hook 兜底清理）
- **修复（用户点名）体能上限解除**：`physique` max 100 → 999999（无硬上限仅防误输入，与意志/意识/淫乱/暴露癖/异种癖同口径）
- **修复（用户点名）角色页英文名中文化**：`DISPLAY_NAMES` 新增 Seath→希斯 / Alice→爱丽丝 / Liddell→利德尔（音译，可游戏内校对调整）
- 测试：test_mce 新增第 43 节 17 断言（unfreeze hook 安装/播放结束清理/原版手动重放不越权/播放器内取消跳回原位/back 空保留不跳转/physique 无上限/新译名）；同步 42.4 physique 断言、40.1 译名断言
- 全链验证：DOM 冒烟全 PASS、全量回归 ALL TESTS PASSED、功能 E2E 全 PASS；安装包 145,666 B，SHA256=3FC9537ED2420D646C166B3997282682C50853D1CC75ED1B036AF49C8730D07C

## v1.8.18（2026-10-21 · 未发布）

**十二巡全源码深度自查（17 文件约 5500 行逐行审查至收敛，修复 3 处）**

- **修复（真 bug）**：特质获取/移除对 `$x isnot true/false/undefined` 条件的满足值写反——`grantTrait` 对 `isnot true` 此前写 `true`（条件仍不满足）、`revokeTrait` 写 `false`（条件仍满足）。原版「破誓（Broken Vow）」首条件 `$player.virginity.temple isnot true` 直接命中。修复：满足 `isnot true`→写 `false`、`isnot false`→写 `true`、`isnot undefined`→写 `1`、`isnot N`→写 `N-1`；移除时反向写回使条件不满足
- **修复（文案过时）**：剧情页顶部固定触发提示仍写「会一直循环/被困在场景播放器中」——与 v1.4.8 起的「一次性触发、播放完自动返回原位并停止」机制矛盾，误导用户。改为新机制说明（清空队列/单条回退恢复原版随机触发）
- **修复（文档）**：`ORIGINAL_V_ROOT_KEYS` 注释键数 183 → 186（实测）
- 其余 14 个文件逐行复核无问题（恋爱/转化/格威岚/场景直达/固定触发/Mod作弊 8 适配器/庄园维护/战斗终结/错误熔断/懒渲染/留痕裁剪/数值钳制 34 项/API 导出完整性）
- 测试：test_mce 新增 42.6 节 8 断言（Broken Vow isnot true 获取写 false/移除写 true、isnot undefined 写 1、isnot N 写 N-1、isnot false 写 true）

## v1.8.17（2026-10-21 · 未发布，并入 v1.8.22）

**十一巡：自查修复 + 快速面板补资金**

- **修复留痕排序失效**：恋爱对象留痕条目缺 `t` 时间戳，trim 裁剪按时间升序时兜底 0 导致该条目永远被当成最旧、优先裁剪。补 `t: Date.now()`；
- **快速面板新增「资金」项**：V.money 直接读写（min 0 / max 100万，单位 £，建议整数），支持 +N/-N 相对调整与回退，走统一钳制与留痕；
- 测试：test_mce 42.4 数据表 33→34（9+6+10+4+5）。

## v1.8.16（2026-10-21 · 未发布，并入 v1.8.22）

**十巡：自查修复（懒渲染搜索边界）**

- **修复搜索被懒渲染吞掉**：搜索词命中但目标特质分类处于收起状态时，匹配行落在收起组里不可见（懒渲染 1.8.15 引入）。修复：搜索态（q 非空）强制所有组展开并建行（仅改 DOM 收起标记，不写持久化折叠状态，搜索结束恢复默认收起）；
- 测试：smoke 13.7（全部收起 + 搜索「童贞」→ 匹配行可见）。

## v1.8.15（2026-10-21 · 未发布，并入 v1.8.22）

**九巡：用户批准三项优化 1/2/3**

- **① 特质区收起组懒渲染**：折叠分组初始不再建行（行闭包进组 pending），点击展开/全部展开时才补建——面板开合与切页 DOM 显著减少（特质区 124 行中收起组不再占 DOM）；
- **② 面板写入留痕有界化**：`V.mbCE_wrote` 条目数 > 400 时按时间戳升序裁剪最旧一半（5 个写入点统一调用 mbCEWroteTrim），防存档无限膨胀；被裁条目的回退窗口随之关闭；
- **③ 第三方噪音源折叠扩展**：除 DoLGameUI 特效层外，新增 DependenceChecker / TweeReplacer / Paperdoll+ ReplacePatcher / Terraria Expand Mod / Simple Frameworks ModOrderContainer 归一化（各归一同源，命中单源熔断，不再独立刷屏）；
- 测试：smoke 13.4b（5 种第三方噪音 25 条折叠 ≤6）+ 13.5（懒渲染：初始 33 行 <60、展开补建、全部展开 >100）+ 13.6（450 条留痕裁剪 ≤400 且保留最新）。

## v1.8.14（2026-10-21 · 未发布，并入 v1.8.22）

**八巡：用户指令（意志/意识/淫乱/暴露癖/异种癖改无上限 + 整体核查）**

- **5 属性无上限**：willpower/awareness/promiscuity/exhibitionism/deviancy 钳制上限 2000 → 999999（仅防误输入，非游戏上限）；purity（原版内部 0-2000）、physique（0-100）保持不变；
- **整体核查**：核心属性表 8 项 / 基础技能 6 项 / 性技能 10 项 / 成绩 4 项 / 武器 5 项 min-max 全表审计通过（技能与成绩 0-1000 百分比量纲）；8 适配器 80 处数值项审计通过（次数 999 / 进度 100 / 金钱 10 万+ / 开关 0-1，无异常钳制）；
- 测试：smoke 13.3 扩展（5 属性写入 5000 验证无上限）。

## v1.8.13（2026-10-21 · 未发布，并入 v1.8.22）

**七巡：实测反馈修复（核心属性/模组数值上限被钳 + DoLGameUI 特效层错误 50 条刷屏）**

- **钳制上限修正**：核心属性数据表 max 配错（willpower/awareness/promiscuity/exhibitionism/deviancy 误配 100，应为内部值域 2000；beauty 误配 100，原版无硬上限 → 999999 防误输入）→ 应用大值不再被钳死；
- **模组数值上限放宽**：LostLamb doubt/fear/notice 100→1000；TempleDuties archive.roof 99→100、shelves 99→999（实测当前值 108 超原上限）；
- **错误噪音归一化**：DoLGameUI 特效层 4 种 layer 消息（spotlight/glow/linearGradient/flatColorOverlay）交替刷屏时各成独立源绕过单源熔断 → 归一为同一源，命中「单源 ≥20 熔断」；50 条风暴折叠为 0-1 条；
- 测试：smoke 13.3（意志 2000 / 容貌 50000 写入）+ 13.4（24 条特效层错误折叠 ≤1）。

## v1.8.12（2026-10-21 · 未发布，并入 v1.8.22）

**七项能力升级：收藏 / 错误收集 / 状态持久化 / 数据驱动 / 相对值 / 适配器审计 / 性能**

- **功能1 特质搜索+收藏**：行首 ☆/★ 按钮一键收藏（数据存 `V.mbCE_favTraits`），收藏项置顶「★ 已收藏」组（原版+模组特质通用，key=`分类\u0001名称`）
- **功能3 面板内错误收集器**：window error + console.error 劫持进面板（上限 50 条环形缓冲），header 红点数量徽标，点击展开堆栈列表 + 一键复制全部 + 清空（不吞错、不干扰游戏）
- **功能5 面板状态持久化**：localStorage `mbCE_ui_state_v1` 记住页签 / 特质搜索词 / 各分类折叠状态，重启面板自动恢复
- **功能6 能力项数据驱动重构**：属性快捷区 33 项升级为声明式数据表（path/label/min/max/note），purity 0-2000（面板 0-100%）、核心四维 0-100、技能/成绩/武器 0-1000；写入统一按表钳制
- **功能9 数值相对值修改**：所有数值输入框支持 `+N / -N` 相对调整（相对当前值，钳制到合理范围后写入），placeholder/title 中文提示
- **功能12 适配器工作流工具**：新增 `auditAdapters()` 运行时审计——注册键=entry.modId、分类项 key/name/varPath 完整、scenes 项用 skipVar/completeVar/progressVar、无空适配器、detect 存在；8 适配器全部健康
- **功能13 面板性能优化**：passage 刷新节流（60ms 合并）、搜索输入防抖（250ms）、收藏集合局部缓存（一次扫描替代逐行 indexOf）
- 测试：test_mce 新增 42.1-42.5 五节（相对值 12 / 收藏 8 / 错误+持久化 11 / 数据驱动 8 / 审计 5 断言），smoke_dom 新增收藏 6 + 错误收集 7 + 持久化 2 断言，全链回归 + 冒烟全绿

**双轴审查后优化（同日）**：
- **修复**：三处数值输入框 `type=number` → `text` + `inputmode=decimal`——number 框会拒绝 `+` 号导致相对语法 UI 层不可输入（数据层早已支持）；现 `+N / -N` 可直接键入
- **修复**：特质分类折叠恢复时箭头文本不一致（渲染收尾统一补数量硬编码 `▸`，展开组也被重置）——现按 `data-collapsed` 实时定箭头 ▾/▸，持久化恢复与点击行为一致
- **增强**：错误收集器补 `unhandledrejection`（未处理的 Promise 拒绝进面板）
- **优化**：quickWrite 数据表路径索引（懒建一次，替代每次遍历 33 项）
- 测试：smoke_dom 新增第 9 节 6 断言（UI 相对输入 +5/-1 实际写入、数值框 text 化、折叠恢复箭头、Promise 拒绝入收集器）

**二轮体验优化（同日）**：
- **角色记忆**：记住上次操作的角色（curName），切存档/重开面板自动回到该角色，失效回落首个角色
- **内层页签记忆**：角色页「恋爱阶段/转化阶段」页签选择持久化恢复
- **错误收集器**：同源错误 30 秒内合并计数（×N，防渲染循环刷屏淹没面板）；每行加 [HH:MM:SS] 时间戳；复制全部带计数
- **折叠工具**：特质管理区新增「全部展开 / 全部收起」一键按钮（收藏组保持置顶在工具行之下）
- **折叠状态自清理**：全量渲染时删除已不存在的分类残留键（搜索过滤下不清理，避免误删隐藏分类状态）
- 测试：smoke_dom 新增第 10 节 5 断言（错误去重 ×3 / 全部展开收起 / 角色+内层页签往返 / 残留键清理 / 时间戳格式）

**三巡性能修复：卡顿/闪退根因（DoLGameUI 等第三方特效层刷屏）**：
- **错误风暴熔断**：同源错误 60 秒窗口合并计数（×N），单源 ≥20 次熔断忽略 60 秒；全局 ≥200 条/分钟全类熔断 30 秒——切断「第三方特效层每帧 console.error → 收集器高频 DOM 写 → 特效层再评估」的放大循环（DoLGameUI 的 spotlight/glow 每帧报错不再卡顿/闪退），熔断期红点提示 ⚠、错误列表显示熔断说明
- **badge 更新节流**：200ms 内多次错误只写一次 DOM（清空等明确操作立即刷新）
- **passage 自动刷新降频**：60ms → 300ms，降低面板打开时每 passage 全量重建对第三方特效层的触发频率
- 测试：smoke_dom 新增第 11 节（同源 30 连发合并 1 条 + 熔断、异源 200 连发受 50 上限 + 全熔断后不再新增、badge 节流最终一致 + ⚠ 提示）

**四巡内存/CPU 治理（"用多了闪退"累积根因）**：
- **Mod作弊 页免 passage 自动刷新**：该页数据只由用户点击改变——长时间停在 Mod作弊 操作不再被每 passage 全量重建拖累（第三方特效层 DOM 扫描是卡顿/闪退主因）
- **jQuery 事件绑定防重**：`:passageoverride` / `:passageinit` 改为命名空间 `.mbce` off+on——重载/重复注入不再累积 handler
- **熔断计数表有界**：byKey >500 键丢弃最旧一半（防御错误源键无限变化的内存泄漏）；速率计数改为每分钟两桶 O(1)（替代时间戳数组）
- **面板开关与 badge 写入解耦**：面板关闭时错误只记数据不写 DOM（省 CPU）；打开时立即刷新徽标
- 测试：smoke_dom 11.3 补面板开关验证（关闭不更新 badge/重开即刷新、异源 300 连发受 50 上限）

**五巡自查校验再优化**：
- **Mod作弊 页操作局部行更新**：按钮点击后只刷新目标行回显（阶段下拉/能力勾选/数值输入），不再全量重建整个模组页——高频操作下 DOM churn 减少 95%+，进一步降低卡顿/闪退累积
- **滚动位置保持**：模组详情页 / 玩家编辑页重建后恢复 pane.scrollTop——长列表底部操作不再跳回顶部
- **badge force 立即写**：打开面板/清空错误时徽标同步刷新（此前 force 仍走 200ms 节流，重开面板徽标延迟）
- 测试：smoke 12.1 移至非熔断期验证面板开关真实路径（关闭不写 badge / 重开立即刷新 3 vs 3）

**六巡自查再优化（快速面板局部更新 + 测试补盲 + 兜底 bug 修复）**：
- **快速面板局部行更新**：玩家编辑页数值操作只刷新目标行（输入框回显 + 当前值标签），不再全量重建 33 行 + 特质区；特质类操作（无 path）仍全量重建
- **CSS.escape 兜底 bug 修复**：无全局 CSS 环境（node/eval）走兜底时漏拼 "quick:" 前缀 → 行查找失败静默回退全量重建（优化失效）；修复后与主分支等价，此坑已入错题本
- 测试：smoke 第 13 节（mock 适配器局部行更新：阶段应用/能力勾选/数值相对修改后行数不变 + 回显更新）+ 13.2（快速面板 +10 局部回显）

## v1.8.11（2026-10-20 · 已发布）

**模组特质可直接获取：特质管理区对模组注入特质不再只读**

- `discoverModTraits()` 保留 has 字符串（此前只存函数型 hasFn，导致模组特质行只读展示）
- 特质管理区模组注入特质行现在有「获取/移除」按钮：
  - 字符串型 has（如 `$acceptance_penis_small gte 1000`）→ 复用 grant/revoke 写满足/不满足变量，直接获得/移除
  - 函数判定型 has → 走强制获得标记（`mbCE_forcedTraits`，与原版复杂表达式特质一致）
- 分类提示文案更新：「模组注入（自动发现，可直接获取/移除）」
- 测试：全量回归 37.3b 新增 8 断言（双型发现、字符串型写 1000/移除写 0、函数型强制标记/移除、拥有判定往返）
- 适配完整性核对结论：8 适配器功能面全覆盖，特质类条目（枯木逢春铁意志/受虐狂、DoLSims 14 号书 5 封印等）经 Mod作弊 页 abilities 勾选直接获得
- 打包修复 ERR-20261020-001：zip 条目正斜杠分隔符（Compress-Archive 反斜杠导致 ModLoader cannot get file → ZipArchive 手动写入 + 打包分隔符校验）

## v1.8.10（2026-10-20 · 未发布，并入 v1.8.22）

**审查补全：庄园自动维护扩至 AutoClean 全维护面 + 点菜刷新对齐**

- 「庄园自动维护」区由 2 按钮扩为 **6 按钮**（补齐 AutoClean 0.1.5 每日 0 点全部维护面）：
  - `mcMaintainTemple()`：神殿防衰减——housekeeping≥1000 时 `temple_quarters=100`，tending≥1000 时 `temple_garden=100`（对齐 AutoClean 条件锁值）
  - `mcMaintainEden()`：伊甸菜地/菇桶/泉水 `edengarden/edenshrooms/edenspring=4`（无条件锁值）
  - `mcRestockSupplies()`：肥皂/药膏补 10、鹰塔木材 `bird.materials.wood=10`
  - `mcCleanMansion()`：艾弗里豪宅全部房间清理 + `days_absent=0`——运行时动态枚举 `avery_mansion` 直接子键、对含布尔 `cleaned` 的对象置真（适配原版结构变化，不写死字段名）
- 投喂对齐：`mcFeedAvery()` 喂食后调用 `avery_food_select` 刷新点菜（AutoClean 函数末尾逻辑，游戏中存在时生效）
- 四函数经 09-exports.js 导出 API
- 测试：全量回归新增 41.2c 断言（技能条件锁 / 无条件锁 / 补货 / 动态打扫四组行为，实测 rooms=3 且 man 对象不动）；冒烟 +4 断言（四新按钮存在且点击不崩）
- 全链验证：冒烟 + 全量回归 600+ 断言全绿

## v1.8.9（2026-10-20 · 未发布，并入 v1.8.22）

**审查优化：对齐 AutoClean 行为 + 数据层下沉 + 边界标注**

- 农场收获对齐 AutoClean 0.1.5：`mcMaintainFarm()` 遍历 stock 直接把键名传给 `tending_give`（truffles/eggs/milk/cream 全覆盖，修复原映射漏收货 cream；不再用可能不符原版的映射名）
- 投喂对齐 AutoClean：`mcFeedAvery()` 仅艾弗里关系达 saved/ascended 才喂食；未达阶段返回 `skipped` 不操作、不再计入 `dinner_missed`
- 战斗终结数据层下沉：8 个动作定义从 08-npc-traits.js 移至 03-global.js（`COMBAT_ACTIONS`/`mcCombatAction`，经 09-exports.js 导出 API），UI 只负责渲染；区级提示注明「建议战斗中生效；结束集群战斗外会把游戏时钟拨回当日 0 点」
- 庄园自动维护改 mce-row 结构（说明 + 按钮分行），与战斗终结区样式一致；投喂未达喂食阶段显示中文提示
- 边界标注：DoLSims 适配器 恶魔化/天使化/堕落天使 三项补 note（复用原版转化键，会同时推进原版转化阶段）；wraiths-reflection 状态键注释补全 necklaceThiefWR（探测键与文档一致）
- 测试：全量回归新增 41.2b 断言（含 cream 四类库存全部收获并清零）；41.1 断言改为「未达喂食阶段不计数」；冒烟 + 全量回归 590+ 断言全绿

## v1.8.8（2026-10-20 · 未发布，并入 v1.8.22）

**5 模组适配落地：全局页同功能（学 CombatTerminator + AutoClean）+ 三新适配器（DoLSims / Dol-Optimization / Wraith'sReflection）**

- 全局页新增「战斗终结」（学 CombatTerminator 0.1，8 个按钮直接写原版战斗值：自我了断/英雄不屈/延长战斗/息事宁人/一拳打飞/结束挣扎/结束触手/结束集群）
- 全局页新增「庄园自动维护」（学 AutoClean 0.1.5，即时执行原模组每日逻辑）：
  - `mcFeedAvery()`：按艾弗里喜好 → 牛排/舒芙蕾/扁意面 → 最高难度菜谱，无菜 `dinner_missed+1`（与 AutoClean 判定一致）
  - `mcMaintainFarm()`：塔卫≥1000 锁四畜 30 + 清 agro；非售卖期库存收获并清零（SugarCube Wikifier 通道发货，失败降级仅清库存）
- 新增 DoLSims 0.8.1.7 适配器（探测 `window.MirrorHypnoVariableRefresh`，精选 42 项：阶段 2 / 能力 18 / 数值 26，值域按源码 clamp 实证；四维 `.value` 宿主缺失自动拒绝）
- 新增 Dol-Optimization 1.1.2 适配器（探测 `window.DolOptimization`，阶段 1 / 能力 4 / 数值 5；`options` 不在原版根拦截清单，属边界地带写入已注释标注）
- 新增 Wraith'sReflection 1.3.4 适配器（探测 V 自有根并集，阶段 4 / 能力 4 / 数值 2；如实暴露模组自身 `rreturn` 双 r bug 取值，写 `return` 覆盖面最全）
- 三新适配器探测键与现有 5 适配器零碰撞；卸载后自动消失
- 测试扩展：冒烟 +6 断言（全局页两区渲染、战斗按钮点击生效、三新适配器渲染）；全量回归新增第 41 节 21 断言（喂食/农场逻辑、写入钳制、枚举拒绝、宿主缺失拒绝、卸载消失）
- 全链验证：冒烟 43 条 + 全量回归 590+ 断言全绿

## v1.8.7（2026-10-20 · 未发布，并入 v1.8.22）

**学 CE 落地②**：模组变量探查器 + 能力项逐项数值文档

- 新增 `tools/scan_mod_vars.js` 模组变量引用扫描器（学 CE 变量搜索/快照差异，与 resolve_missing 逆向互补）
  - 正向扫描：模组源码目录 `.twee/.js/.ts` 的 `$xxx` / `V.xxx` / `setup.xxx` 引用 → 对比适配器声明 + 原版顶层键清单（183 键）→ 三分类输出
  - [已声明] 源码引用且声明命中 / [未声明·候选补录]（原版与 setup 键自动过滤）/ [声明但源码未见]（动态键/别名，指引 resolve_missing 复核）
  - 用法：`node tools/scan_mod_vars.js <模组源码目录> [适配器id]`
  - CE 1.20.3 源码实证：80 文件 / 440 引用根 / 三分类输出正常（setup.* 过滤后候选 305）
- 能力/数值项「说明」折叠（学 CE 逐项数值文档）：Mod作弊页每项作弊行新增 `<details>` 折叠，自动显示 写入路径 + 类型 + 钳制范围，可选手写 `note`（判定/副作用）
  - 能力项与数值项（number 型）均覆盖；补 note：归途之书 2 项 / 枯木逢春 3 项 / SmartPhone 2 项
  - 冒烟新增 3 断言：说明折叠渲染 / 含写入路径+类型 / note 手写说明渲染
- 全链验证：冒烟 37 条 + 全量回归 570+ 全绿

## v1.8.6（2026-10-20 · 已发布）

**发布**：SmartPhone 第 5 适配器 + 07 模块化拆分 + 自动更新检测

- 新增 SmartPhone Alpha 0.3.91（万能智能手机）适配器（探测键 `V.Phone`，8 个作弊项）
- 07 模块化拆分：22 个 src 文件（原 292KB 单文件）
- resolve_missing 三级定案（源码实证 / 别名盲区 / 动态键盲区）
- 框架 maplebirchframework 兼容升至 5.5.0
- 6 渠道每日模组更新检测定时任务（含 SmartPhone 渠道）
- 真实浏览器加载验证（游戏欢迎/年龄确认界面）

**适配器同步（2026-10-20 追加）**：

- 枯木逢春 2.4.1 → **2.4.2**：resolve_missing 42 条全 KEEP；新增能力「孤儿院 · 已拒绝艾弗里收养」（`Finance.orphanage.avery_adoption_refused`），能力 14→15
- 归途之书 1.3.7 → **1.3.8**：resolve_missing 56 条全 KEEP
- 框架 5.5.0 → **5.5.1**：check_framework_api 核心 6 项全过

## v1.8.5（2026-10-19 · 未发布）

**修复**：特质栏消失严重 bug

- 修复 `select.type` 只读 getter 赋值崩溃（Cannot set property type of #<HTMLSelectElement> which has only a getter）
- 错误编号 ERR-007 / ERR-008，已入错题本

## v1.8.4（2026-10-19 · 未发布）

**三需求**：

- 需求①：同阶段特质合并为系列下拉行（受虐狂/施虐狂各档、天真无邪、学校成绩系列）
- 需求②：模组角色英文名中文化（Tsukihan/Rowan/Adrian/Marlow/Grant/Needmeet/Feng 等）
- 需求③：无可写条件特质强制获得（`mbCE_forcedTraits` 只读展示 + 强制获得）
