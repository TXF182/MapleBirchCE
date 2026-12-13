/* 职责：绝望轮回（原版 Hopeless Cycle，DoL 0.5.13.8）数据层。
   取证（game-05138\Degrees of Lewdity.html，182 个 Hopeless Cycle 段落）：
   - $hc 初始化 11 键（intro/hour/day/daysPassed/daily/suspicion/suspicionRevealed/
     dungeonTorchTime/dungeonTorchState/disposals/vanishedItems），全库 46 个 $hc.* 字段；
   - $prisoner 14 键（love/health/cleanBody/cleanBandages/bandagesOn/talked/harmed/harmedRecently/
     punishmentsMissed/state/name/awakeTimer/hasEaten/loveRevealed）；
   - $hc.daily 22 键，每日整块清空（widget 里 `<<set $hc.daily to {}>>`），不是逐项置 false；
   - $hcChallenge 26 开关（Museum Hopeless Cycle Story Challenge 原生 checkbox 矩阵）；
   - $hcChallengesCompleted 23 键，值为最高结局字母 ""/F/E/D/C/B/A/S；
   - $hcEndings 7 值 S/A/B/C/D/E/F，pushUnique + localStorage["hopelessCycle"]；
   - 真结局：$hcEndings.includesAll("F","E","D","C","B","A") → $hc.trueEndAvailable。

   ★ 上下限全部取自原版 Math.clamp（不是估的）：
     suspicion 0..100；dungeonTorchTime 0..11；prisoner.love -20..100；prisoner.health 4..30（另有 0..30 的死亡路径）；
     cleanBody 0..4；cleanBandages 0..4；harmedRecently 原版置 16/24 后每日 -1（面板上限取 24）。
   ★ 类型纠正：handLocation 是字符串枚举（prayerroom/cloister/temple/guardhouse）；
     dogs / dogsTimer 是数组（每只狗一项），不能当数字写；vanishedItems 也是数组。
   本段只放常量、中文映射与只读快照，写入在 07hb、视图在 07hc。 */

	var MCE_HC_NUM_FIELDS = [
		{ path: "hc.suspicion", label: "嫌疑值", min: 0, max: 100, init: 3, step: 1, note: "原版 Math.clamp(suspicion, 0, 100)；≥80 触发 confessor 审判，80 也是「第二次机会」值" },
		{ path: "hc.day", label: "日期（月内日）", min: 1, max: 31, init: 1, step: 1, note: "原版每次刷新同步 Time.monthDay；跨月由 Time 驱动" },
		{ path: "hc.hour", label: "小时", min: 0, max: 23, init: 9, step: 1, note: "原版同步 Time.hour，用于跨时判定与 $_hoursPassed" },
		{ path: "hc.daysPassed", label: "已过天数", min: 0, max: 9999, init: 0, step: 1, note: "每日 ++，原版无 clamp；≥4 且 face 事件后进入下一段" },
		{ path: "hc.dungeonTorchTime", label: "火把剩余时间", min: 0, max: 11, init: 6, step: 1, note: "原版 Math.clamp(torchTime, 0, 11)；换新火把直接设 11" },
		{ path: "hc.disposals", label: "处置次数", min: 0, max: 9999, init: 0, step: 1, note: "累计无 clamp；阈值 5 / 15 / 20 / 30 推进 disposalState" },
		{ path: "hc.shortcutCount", label: "森林捷径剩余次数", min: 0, max: 99, init: 0, step: 1, note: "用一次 -1，拾取 +1/+2；无 clamp，可缺省 undefined" },
		{ path: "hc.endingETimer", label: "结局 E 倒计时", min: 0, max: 9, init: 0, step: 1, note: "原版设 3 后逐日 -1，≤0 进 Ending E；写 0 等于立即到期" },
		{ path: "prisoner.love", label: "囚犯好感", min: -20, max: 100, init: 0, step: 1, note: "原版 Math.clamp(love, -20, 100)；门槛 30 / 45 / 60" },
		{ path: "prisoner.health", label: "囚犯健康", min: 4, max: 30, init: 8, step: 1, note: "原版 clamp 4..30，另有 clamp 0..30 的死亡路径；面板下限锁 4，避免误触 Ending F" },
		{ path: "prisoner.cleanBody", label: "身体清洁度", min: 0, max: 4, init: 2, step: 1, note: "原版 Math.clamp(cleanBody, 0, 4)；≥4 时洗澡描写变化" },
		{ path: "prisoner.cleanBandages", label: "干净绷带数", min: 0, max: 4, init: 1, step: 1, note: "原版 Math.clamp(cleanBandages, 0, 4)；health ≤10 时每日多扣" },
		{ path: "prisoner.talked", label: "交谈次数", min: 0, max: 99, init: 0, step: 1, note: "原版 talked++，按 switch 分档；≤4 时对话内容不同" },
		{ path: "prisoner.harmed", label: "伤害次数", min: 0, max: 999, init: 0, step: 1, note: "累计，原版可 --；与 love 的比值决定对话与鞭打分支" },
		{ path: "prisoner.harmedRecently", label: "近期伤害", min: 0, max: 24, init: 0, step: 1, note: "原版置 16 / 24，每日 -1；≥4 触发鞭打分支，≤0 视为旧伤" },
		{ path: "prisoner.punishmentsMissed", label: "缺席惩罚数", min: 0, max: 10, init: 0, step: 1, note: "≥2 → suspicion=100 且 endingETimer=3（Ending E 倒计时）" }
	];

	var MCE_HC_BOOL_FIELDS = [
		{ path: "hc.suspicionRevealed", label: "嫌疑已暴露", init: false, note: "true 后 confessor 提示改用 hopelessCycleSus" },
		{ path: "hc.secondChance", label: "已用第二次机会", init: false, note: "health≤0 时有此标记则不死，改走 Caught Second Chance：suspicion=80、health=8" },
		{ path: "hc.forcedMove", label: "强制移动标记", init: false, note: "Blood Carry 段落置 true，并删除 endingETimer" },
		{ path: "hc.neverLeftDungeon", label: "从未离开地牢", init: false, note: "若干挑战与结局分支读取" },
		{ path: "hc.snuckInDungeon", label: "溜进地牢", init: false, note: "nightBreakIn 路线标记" },
		{ path: "hc.gameOver", label: "死亡结算", init: false, note: "true = 已触发 Ending F 判定" },
		{ path: "hc.trueEndAvailable", label: "真结局可用", init: false, note: "A-F 六结局齐全后由原版置 true" },
		{ path: "hc.daily.washed", label: "当日已清洗", init: false, note: "每日标记；整块清空后当日可再做一次" },
		{ path: "hc.daily.fed", label: "当日已投喂", init: false, note: "每日标记" },
		{ path: "hc.daily.nightmare", label: "当日噩梦", init: false, note: "love≥30 的夜袭中断标记" },
		{ path: "hc.daily.cellSleep", label: "当日牢房睡眠", init: false, note: "每日标记" },
		{ path: "prisoner.bandagesOn", label: "已缠绷带", init: true, note: "原版初始 true" },
		{ path: "prisoner.loveRevealed", label: "好感已揭示", init: false, note: "面板显示用" }
	];

	/* 枚举值的中文只用于显示，写回存档的仍是原版英文键（valueZh 与 values 一一对应） */
	var MCE_HC_ENUM_FIELDS = [
		{
			path: "prisoner.state", label: "囚犯状态", init: "catatonic",
			values: ["catatonic", "awake", "asleep", "lucid", "dogs"],
			valueZh: { catatonic: "僵直", awake: "清醒", asleep: "睡着", lucid: "神志清明", dogs: "猎犬姿态" },
			note: "health≥8 时 catatonic→awake；lucid 为清醒对话态；dogs 为猎犬事件态"
		},
		{
			path: "hc.handLocation", label: "巡守位置", init: "prayerroom",
			values: ["prayerroom", "cloister", "temple", "guardhouse"],
			valueZh: { prayerroom: "祈祷室", cloister: "修道院", temple: "神殿", guardhouse: "卫兵室" },
			note: "原版按 Time.hour 轮转（handLongPatrol 会改时段表）；在卫兵室时多数互动会加嫌疑"
		},
		{
			path: "hc.dungeonTorchState", label: "地牢火把状态", init: "lit",
			values: ["lit", "snuffed", "burnt"],
			valueZh: { lit: "燃着", snuffed: "熄灭", burnt: "烧尽" },
			note: "换火把 → lit；主动吹灭 → snuffed；烧完 → burnt（需带新火把才能再点）"
		}
	];

	var MCE_HC_CHALLENGES = [
		{ key: "handLongPatrol", zh: "长巡守" }, { key: "handStrict", zh: "严苛之手" }, { key: "handCruel", zh: "残酷之手" },
		{ key: "torchFaster", zh: "火把速耗" }, { key: "torchSnuffer", zh: "火把易灭" }, { key: "torchDarker", zh: "火光更暗" },
		{ key: "faithBanish", zh: "信仰放逐" }, { key: "faithBurden", zh: "信仰重担" }, { key: "faithBlooms", zh: "信仰绽放" },
		{ key: "forestFurther", zh: "森林更远" }, { key: "forestNoShortcut", zh: "无捷径" }, { key: "forestItem", zh: "林中失物" },
		{ key: "waterLeaky", zh: "水桶漏水" }, { key: "waterDirty", zh: "脏水" }, { key: "waterEarly", zh: "提早断水" },
		{ key: "itemDirty", zh: "物品易脏" }, { key: "itemFind", zh: "搜身更严" }, { key: "itemNoHide", zh: "无处藏物" },
		{ key: "suspicionIncrease", zh: "嫌疑增长加快" }, { key: "suspicionDecrease", zh: "嫌疑下降变慢" },
		{ key: "suspicionSermon", zh: "布道加嫌疑" }, { key: "prisonerFood", zh: "囚犯断粮" }, { key: "prisonerHealth", zh: "囚犯虚弱" },
		{ key: "prisonerClean", zh: "囚犯邋遢" }, { key: "timeLonger", zh: "耗时更长" }, { key: "timePrayer", zh: "祈祷耗时" }
	];

	/* 完成表只登记原版 $hcChallengesCompleted 初始化里的 23 键；
	   prisonerClean / timeLonger / timePrayer 只是开关，不进「最高结局」记录。 */
	var MCE_HC_DONE_KEYS = [
		"handLongPatrol", "handStrict", "handCruel", "torchFaster", "torchSnuffer", "torchDarker",
		"faithBanish", "faithBurden", "faithBlooms", "forestFurther", "forestNoShortcut", "forestItem",
		"waterLeaky", "waterDirty", "waterEarly", "itemDirty", "itemFind", "itemNoHide",
		"suspicionIncrease", "suspicionDecrease", "suspicionSermon", "prisonerFood", "prisonerHealth"
	];

	var MCE_HC_ENDINGS = [
		{ key: "S", zh: "真结局", note: "A-F 齐全后由真结局线授予；无独立 passage" },
		{ key: "A", zh: "结局 A", note: "" }, { key: "B", zh: "结局 B", note: "" },
		{ key: "C", zh: "结局 C", note: "" }, { key: "D", zh: "结局 D", note: "" },
		{ key: "E", zh: "结局 E（偏执）", note: "缺席惩罚 ≥2 触发倒计时后进入" },
		{ key: "F", zh: "结局 F（死亡）", note: "健康 ≤0 且无 secondChance" }
	];

	/* 原版 $hc 初始 11 键（时间字段取当前游戏时间，拿不到时用兜底值） */
	function mbCEHcInitHc() {
		var hour = 9, day = 1;
		try { if (typeof Time !== "undefined" && Time) { hour = Number(Time.hour); day = Number(Time.monthDay); } } catch (eT) {}
		if (!isFinite(hour)) { hour = 9; }
		if (!isFinite(day)) { day = 1; }
		return {
			intro: false, hour: hour, day: day, daysPassed: 0, daily: {}, suspicion: 3, suspicionRevealed: false,
			dungeonTorchTime: 6, dungeonTorchState: "lit", disposals: 0, vanishedItems: []
		};
	}

	function mbCEHcInitPrisoner() {
		return {
			love: 0, loveRevealed: false, health: 8, cleanBody: 2, cleanBandages: 1, bandagesOn: true,
			talked: 0, harmed: 0, harmedRecently: 0, punishmentsMissed: 0, state: "catatonic", name: "the witch"
		};
	}

	function mbCEHcInitChallenge() {
		var o = {};
		MCE_HC_CHALLENGES.forEach(function (c) { o[c.key] = false; });
		return o;
	}

	function mbCEHcInitDone() {
		var o = {};
		MCE_HC_DONE_KEYS.forEach(function (k) { o[k] = ""; });
		return o;
	}

	function mbCEHcFields() {
		return { nums: MCE_HC_NUM_FIELDS.slice(), bools: MCE_HC_BOOL_FIELDS.slice(), enums: MCE_HC_ENUM_FIELDS.slice() };
	}

	function mbCEHcChallengeKeys() { return MCE_HC_CHALLENGES.map(function (c) { return c.key; }); }
	function mbCEHcChallengeZh(key) {
		/** @type {any} */
		var hit = null;
		MCE_HC_CHALLENGES.forEach(function (c) { if (c.key === key) { hit = c; } });
		return hit ? hit.zh : String(key);
	}
	function mbCEHcEndingKeys() { return MCE_HC_ENDINGS.map(function (e) { return e.key; }); }
	function mbCEHcEndingZh(key) {
		/** @type {any} */
		var hit = null;
		MCE_HC_ENDINGS.forEach(function (e) { if (e.key === key) { hit = e; } });
		return hit ? hit.zh : String(key);
	}

	function mbCEHcFindField(list, path) {
		var hit = null;
		for (var i = 0; i < list.length; i++) { if (list[i].path === path) { hit = list[i]; break; } }
		return hit;
	}
	function mbCEHcFindNum(path) { return mbCEHcFindField(MCE_HC_NUM_FIELDS, path); }
	function mbCEHcFindBool(path) { return mbCEHcFindField(MCE_HC_BOOL_FIELDS, path); }
	function mbCEHcFindEnum(path) { return mbCEHcFindField(MCE_HC_ENUM_FIELDS, path); }

	/* 枚举值 → 中文标签（只影响显示；写回存档的仍是英文键） */
	function mbCEHcEnumZh(path, value) {
		var def = mbCEHcFindEnum(path);
		if (!def || !def.valueZh) { return String(value); }
		return def.valueZh[String(value)] || String(value);
	}

	/* 留痕 id → 面板可读中文（回退按钮不再直接显示英文键） */
	function mbCEHcTraceLabel(id) {
		var s = String(id);
		if (s === "hc-daily") { return "每日状态（整块清空）"; }
		if (s === "hc-dogs") { return "猎犬与计时"; }
		if (s === "hc-endings") { return "结局补齐"; }
		if (s === "hc-enter") { return "进线骨架"; }
		if (s === "hc-challenge-all") { return "挑战全选 / 全不选"; }
		if (s.indexOf("hc-challenge-") === 0) { return "挑战：" + mbCEHcChallengeZh(s.slice("hc-challenge-".length)); }
		if (s.indexOf("hc-done-") === 0) { return "完成记录：" + mbCEHcChallengeZh(s.slice("hc-done-".length)); }
		/** @type {any[]} */
		var all = [];
		MCE_HC_NUM_FIELDS.forEach(function (f) { all.push(f); });
		MCE_HC_BOOL_FIELDS.forEach(function (f) { all.push(f); });
		MCE_HC_ENUM_FIELDS.forEach(function (f) { all.push(f); });
		for (var i = 0; i < all.length; i++) {
			if (all[i].path.replace(/\./g, "-") === s) { return all[i].label; }
		}
		return s;
	}

	/* 点分路径 → 父容器 + 末键（父容器不存在时返回 null，调用方不得硬造） */
	function mbCEHcParent(V, path) {
		var parts = String(path).split(".");
		var o = V, i = 0;
		for (; i < parts.length - 1; i++) {
			o = o ? o[parts[i]] : null;
			if (!o || typeof o !== "object") { return null; }
		}
		return { owner: o, key: parts[parts.length - 1] };
	}

	function mbCEHcExists(V) {
		return !!(V && V.hc && typeof V.hc === "object");
	}

	function mbCEHcDoneCount(done) {
		if (!done) { return 0; }
		var n = 0;
		MCE_HC_DONE_KEYS.forEach(function (k) { if (done[k] !== "" && done[k] !== undefined) { n++; } });
		return n;
	}

	function mbCEHcChallengeOnCount(ch) {
		if (!ch) { return 0; }
		var n = 0;
		MCE_HC_CHALLENGES.forEach(function (c) { if (ch[c.key] === true) { n++; } });
		return n;
	}

	/* 猎犬只读快照：dogs 是 "loud"/"quiet" 字符串数组，dogsTimer 是同长度数字数组 */
	function mbCEHcDogsInfo() {
		var V = getV();
		var hc = (V && V.hc && typeof V.hc === "object") ? V.hc : null;
		var dogs = (hc && Array.isArray(hc.dogs)) ? hc.dogs : null;
		var timer = (hc && Array.isArray(hc.dogsTimer)) ? hc.dogsTimer : null;
		if (!dogs) { return { exists: false, count: 0, loud: 0, timer: [] }; }
		var loud = 0;
		dogs.forEach(function (d) { if (d === "loud") { loud++; } });
		return { exists: true, count: dogs.length, loud: loud, timer: timer ? timer.slice() : [] };
	}

	function mbCEHcState() {
		var V = getV();
		/** @type {any} */
		var out = {
			exists: mbCEHcExists(V), hc: null, prisoner: null,
			endings: [], done: null, challenge: null, doneCount: 0, endingCount: 0, challengeOn: 0
		};
		if (!out.exists) { return out; }
		out.hc = V.hc;
		out.prisoner = (V.prisoner && typeof V.prisoner === "object") ? V.prisoner : null;
		out.endings = Array.isArray(V.hcEndings) ? V.hcEndings.slice() : [];
		out.endingCount = out.endings.length;
		out.done = (V.hcChallengesCompleted && typeof V.hcChallengesCompleted === "object") ? V.hcChallengesCompleted : null;
		out.challenge = (V.hcChallenge && typeof V.hcChallenge === "object") ? V.hcChallenge : null;
		out.doneCount = mbCEHcDoneCount(out.done);
		out.challengeOn = mbCEHcChallengeOnCount(out.challenge);
		return out;
	}
