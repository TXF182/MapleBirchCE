/* 职责：玩家的游戏 · 数据层（一）——分组表、效果操作 helper、书籍/镜子/武器 22 项。
   口径：全部纯增益；不读取 DoLSims 的任何文件/变量/特质，不依赖外部模组。
   每一项 = 一个稳定 id + 一个主开关 + 可选子开关 + 一组声明式效果操作。
   效果操作在开启时执行一次，翻页 tick 时对已开启项复写，保证游戏结算不会把值冲掉。
   文案只写代码已实现的效果；数值与运行时钩子以 07y-player-game-advanced.js 为准。 */
	var MB_CE_PG_GROUPS = [
		{ id: "books", title: "书籍秘藏", sub: "十本禁书 · 命运与兵权", icon: "书" },
		{ id: "mirror", title: "镜中权柄", sub: "六面镜子 · 心智与肉体", icon: "镜" },
		{ id: "weapons", title: "兵器库", sub: "六种武装 · 出手即压制", icon: "刃" },
		{ id: "system", title: "图书馆系统", sub: "藏书 · 书页 · 庇护 · 经营", icon: "塔" },
		{ id: "economy", title: "财神", sub: "进账翻倍 · 支出减半", icon: "金" },
		{ id: "hypno", title: "催眠谱系", sub: "三条分支 × 五档", icon: "瞳" },
		{ id: "new", title: "新生特权", sub: "地图 · 时间 · 防御 · 全能", icon: "星" }
	];

	/* 效果操作 helper：全部返回普通对象，方便测试逐项断言与序列化。 */
	function pgSet(path, val) { return { op: "set", path: path, val: val }; }
	function pgClear(path) { return { op: "clear", path: path }; }
	function pgFlag(key, val) { return { op: "flag", key: key, val: val === undefined ? 1 : val }; }
	function pgProf(val) { return { op: "profAll", val: val }; }
	function pgEntry(id, group, icon, name, desc, eff, subs, tags) {
		return { id: id, group: group, icon: icon, name: name, desc: desc, eff: eff || [], subs: subs || [], tags: tags || [] };
	}

	var MB_CE_PG_CORE_STATS = ["beauty", "physique", "willpower", "awareness", "promiscuity", "exhibitionism", "deviancy"];
	var MB_CE_PG_REGISTRY = [
		/* ================= 书籍秘藏 10 ================= */
		pgEntry("fate_driver", "books", "命", "命运操盘",
			"疲劳压过 2000 时，压力与创伤每段清零；检定失败会再取一次最优结果，每日前 3 次仍失败则直接重掷成功；成功攒 1 枚命运筹码（上限 99）。",
			[pgFlag("fateDriver"), pgClear(["stress", "trauma"])],
			[], ["高疲劳压制", "压力创伤0", "每日3次重掷"]),
		pgEntry("arsenal_open", "books", "兵", "百兵全开",
			"短棍、鞭子、喷雾、网、镐的熟练全部拉到 1000；装备任意武器时，近战伤害 ×2，不再有熟练门槛。",
			[pgProf(1000), pgFlag("arsenalOpen")],
			[], ["全武器熟练", "熟练1000"]),
		pgEntry("quantum_cram", "books", "量", "量子速成",
			"阅读耗时减半、阅读收益 ×2；战斗与性技能检定 +50%，失败自动改判成功；科学、数学、英语、历史四科直接拉满。",
			[pgSet(["science", "maths", "english", "history"], 1000), pgFlag("quantumCram")],
			[], ["四科满", "学校科目"]),
		pgEntry("blood_rage", "books", "怒", "血怒战神",
			"体能按体型上限拉满；战斗伤害 ×2，疼痛每 1000 点再 +1 倍（最多 +5）；疼痛每段清零。",
			[pgSet("physique", 999999), pgClear("pain"), pgFlag("bloodRage")],
			[], ["体能按上限", "战斗疼痛0", "最多+5"]),
		pgEntry("omniscient", "books", "知", "万变全知",
			"学习收益 ×2，技能上限拉到 1000；每次阅读额外 +10；检定失败自动再试一次；全技能一键推满。",
			[{ op: "skillsMax", val: 1000 }, pgFlag("omniscient")],
			[], ["技能1000", "上限提升"]),
		pgEntry("undying_father", "books", "慈", "不朽慈父",
			"毒素、醉酒、焦虑、通缉、压力、创伤每段清零；常见负面不再累积。",
			[pgClear(["drugged", "drunk", "anxiety", "delinquency", "stress", "trauma"]), pgFlag("undyingFather")],
			[], ["常见负面清零", "压力创伤0"]),
		pgEntry("pleasure_lord", "books", "欢", "欢愉主宰",
			"恶魔线 -10 纯洁、堕天使线 +9 纯洁；美貌、性奋、淫乱拉满；欢愉转化为武器伤害 ×2。",
			[pgFlag("pleasureLord"), { op: "purityBranch" }, pgSet(["beauty", "arousal", "promiscuity"], 999999)],
			[], ["纯洁分支", "三项满"]),
		pgEntry("emperor_aegis", "books", "帝", "帝皇庇护",
			"意志拉到 999999；压力、创伤与精神控制每段清零。",
			[pgSet("willpower", 999999), pgClear(["stress", "trauma"]), pgFlag("emperorAegis")],
			[], ["意志满", "压力创伤0"]),
		pgEntry("mirror_lord", "books", "镜", "镜界主宰",
			"镜子六档全开（标记 6）；意志拉满，体能按体型上限拉满。",
			[pgFlag("mirrorLord"), pgSet(["willpower", "physique"], 999999)],
			[], ["意志满", "体能按上限"]),
		pgEntry("tentacle_king", "books", "触", "触手王权",
			"触手双槽同时在场；触手武器伤害 ×2；每日自动成长，最高 20 级。",
			[pgFlag("tentacleKing"), { op: "dailyGrow", key: "mbCE_pg_tentacleLevel", max: 20 }],
			[], ["每日成长", "上限20"]),

		/* ================= 镜中权柄 6 ================= */
		pgEntry("mind_wall", "mirror", "壁", "心智壁垒",
			"压力、创伤与精神控制每段清零。",
			[pgClear(["stress", "trauma"]), pgFlag("mindWall")],
			[], ["精神控制0", "压力创伤0"]),
		pgEntry("infinite_body", "mirror", "体", "无限体能",
			"体能按体型上限拉满、体型 +1；疲劳每段清零，体力见底也不会瘫倒。",
			[pgSet("physique", 999999), pgFlag("infiniteBody")],
			[], ["体能按上限", "疲劳压制"]),
		pgEntry("killer_instinct", "mirror", "杀", "杀意增幅",
			"体能按体型上限拉满；武器伤害 ×2；战斗中敌方战意清零。",
			[pgSet("physique", 999999), pgFlag("killerInstinct")],
			[], ["攻击×2", "战意0"]),
		pgEntry("inner_eternal", "mirror", "恒", "内在永恒",
			"核心属性只增不减，每日 +1（上限 +20）；形态等级不会随时间掉档。",
			[pgFlag("innerEternal")],
			[], ["每日+1", "上限+20", "只增不减"]),
		pgEntry("cognition_rewrite", "mirror", "改", "认知改写",
			"每日自动改写一次：好感最低的 5 人 love/trust 拉到 100，fear/dom 清零；子开关「全部 NPC」覆盖全员。",
			[pgFlag("cognitionRewrite")],
			[{ id: "all", name: "全部 NPC" }], ["每日1次", "最低5人", "全员子开关"]),
		pgEntry("common_sense", "mirror", "常", "常识重写",
			"暴露、怀疑、展览名声与犯罪记录每段清零。",
			[pgClear(["exposed", "suspicion"]), pgSet("fame.exhibitionism", 0), pgFlag("commonSense")],
			[], ["暴露怀疑0", "犯罪记录0"]),

		/* ================= 兵器库 6 ================= */
		pgEntry("temple_arms", "weapons", "殿", "神殿武具",
			"短棍与鞭子熟练拉到 1000；装备任意武器时伤害 ×2。",
			[{ op: "set", path: ["prof.baton", "prof.whip"], val: 1000 }, pgFlag("templeArms")],
			[], ["短棍/鞭熟练", "熟练1000"]),
		pgEntry("umbrella_mastery", "weapons", "伞", "伞武精通",
			"全部武器熟练拉到 1000；装备任意武器时伤害 ×2。",
			[pgProf(1000), pgFlag("umbrellaMastery")],
			[], ["全武器熟练", "熟练1000"]),
		pgEntry("tentacle_weapon", "weapons", "缠", "触手武具",
			"触手武器双槽同时装备；鞭类熟练 1000；触手武器伤害 ×2。",
			[pgFlag("tentacleWeapon"), pgSet("prof.whip", 1000)],
			[], ["鞭熟练1000"]),
		pgEntry("wolf_firepower", "weapons", "狼", "防狼火力",
			"喷雾容量拉到 20、弹药不再减少；武器伤害 ×2。",
			[pgSet("prof.spray", 1000), pgFlag("wolfFirepower")],
			[], ["喷雾∞", "容量20"]),
		pgEntry("fujin_toy", "weapons", "藤", "藤津伪器",
			"鞭类熟练拉到 1000；武器伤害 ×2；战斗中敌方战意减半。",
			[pgSet("prof.whip", 1000), pgFlag("fujinToy")],
			[], ["鞭熟练1000"]),
		pgEntry("baseball_bat", "weapons", "棒", "球棒",
			"短棍熟练拉到 1000；武器伤害 ×2。",
			[pgSet("prof.baton", 1000), pgFlag("baseballBat")],
			[], ["短棍熟练1000"])
	];
