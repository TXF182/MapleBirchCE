	/* 职责：言灵页（07i）一键动作 —— 衣物湿度与耐久 / 体液与精神 / 数值快补 / 天气 / NPC state 层（按原版语义直写）。 */
	/* ==================== 扩容轮：一次性写入动作（对照 CheatExtend 1.1.3「快捷言灵」逐条取证后补入） ====================
	   取证口径（DoL 0.5.12.13 原版 HTML，行号可复跑）：
	     · 衣物湿度 $upperwet/$lowerwet/$underupperwet/$underlowerwet 初始化 182261-182267、debug 写 60670-60682
	     · 衣物耐久 $worn.{upper,lower,under_upper,under_lower}.integrity（debug 60670-60698；上限由 clothingData(slot,item,"integrity_max") 给出，163772）
	     · 精液 $semen_volume/$semen_amount 初始化 183097-183101（默认 90）
	     · 控制 $control（0=被夺舍，满 1000）、幻觉 $hallucinogen 初始化 182681
	     · 施虐/受虐 $sadism/$masochism 初始化 182086-182088，钳制 0-1000（290866）
	     · 奶量 $milk_volume/$milk_max 初始化 182101-182102（30/3000），每日钳制 [24, milk_max]（290800）
	     · 成就 $feats.locked 原版为布尔 true=锁定（182929 / 191755 判定 isnot true）
	     · 天气 0.5 起迁到 $weatherObj，本页改写 window.setWeather(type, true)（类型表共 7 档）
	     · 农场 $farm.clearing（清场写 0）、堆肥 $fertiliser.current、种子 window.unlockAllSeeds()、
	       艾弗里约会 $averydate（59740 约会日置 1）、校长办公室密码 $headpasswordknown（674077）
	     · 角色状态 C.npc.X.state 实为 V.NPCName[V.NPCNameList.indexOf("X")] 的别名（initCNPC），本页统一走 V.NPCName[index]。
	   键存活结论：上述键全部命中；$NPCName[28].lust 与世扩转化 6 条在 0.5.12 是死键，**不实现**。 */

	function mbCEYanlingErr(e) { return (e && e.message) ? e.message : String(e); }

	/* 数字写：键不存在（undefined）时按"该档无此键"跳过，绝不硬建存档垃圾键 */
	function mbCEYanlingSetNum(obj, key, val) {
		if (!obj || typeof obj !== "object") { return false; }
		if (obj[key] === undefined) { return false; }
		if (typeof obj[key] !== "number") { return false; }
		if (obj[key] === val) { return false; }
		obj[key] = val;
		return true;
	}

	/* 一键烘干：4 项湿度归零 */
	function mbCEYanlingDryClothes() {
		try {
			var V = getV();
			if (!V) { return { ok: false, msg: "存档变量不可用" }; }
			var keys = ["upperwet", "lowerwet", "underupperwet", "underlowerwet"], before = {}, n = 0, i, k;
			for (i = 0; i < keys.length; i++) {
				k = keys[i];
				before[k] = V[k];
				if (V[k] === undefined) { V[k] = 0; n++; }
				else if (typeof V[k] === "number" && V[k] !== 0) { V[k] = 0; n++; }
			}
			mbCEYanlingTrace("dry_clothes", before, { wet: 0 });
			return { ok: true, msg: "已烘干（" + n + " 项湿度归零）" };
		} catch (e) { return { ok: false, msg: "烘干异常：" + mbCEYanlingErr(e) }; }
	}

	/* 单件衣物耐久上限：优先衣着对象自带 integrity_max，其次 clothingData，再退回"当前 +1000" */
	function mbCEYanlingWornMax(slot, w) {
		if (w && typeof w.integrity_max === "number" && w.integrity_max > 0) { return w.integrity_max; }
		try {
			if (typeof window !== "undefined" && typeof window.clothingData === "function") {
				var m = window.clothingData(slot, w, "integrity_max");
				if (typeof m === "number" && m > 0) { return m; }
			}
		} catch (e) {}
		return null;
	}
	function mbCEYanlingRepairClothes() {
		try {
			var V = getV();
			if (!V || !V.worn || typeof V.worn !== "object") { return { ok: false, msg: "存档变量不可用" }; }
			var slots = ["upper", "lower", "under_upper", "under_lower"], before = {}, n = 0, i, slot, w, cur, max, target;
			for (i = 0; i < slots.length; i++) {
				slot = slots[i];
				w = V.worn[slot];
				if (!w || typeof w !== "object" || !w.name || w.name === "naked") { continue; }
				cur = Number(w.integrity);
				if (!isFinite(cur)) { cur = 0; }
				max = mbCEYanlingWornMax(slot, w);
				target = (max !== null) ? max : (cur + 1000);
				before[slot] = { name: w.name, integrity: cur, max: max };
				if (target !== cur) { w.integrity = target; n++; }
			}
			mbCEYanlingTrace("repair_clothes", before, { repaired: n });
			return { ok: true, msg: "衣物加固完成（" + n + " 件耐久回满；穿着的 naked 槽跳过）" };
		} catch (e) { return { ok: false, msg: "加固异常：" + mbCEYanlingErr(e) }; }
	}

	/* 精液量（原版语义实证，0.5.12.13）：
	   · $semen_volume 是**容量**、$semen_amount 是**当前量**，且 amount ≤ volume ≤ $semen_max（L165034 / L165043 / L290801-290802）；
	   · 「满」判据 = amount >= volume（L104935 Feeling Full 成就同时要求 volume >= 2000）；
	   · 每日 clamp 以 $semen_max 为容量上限（L290801），写超过它次日会被压回。
	   旧实现写 amount=旧volume、volume=旧volume+1000 → amount 恒小于 volume（永远不满），且容量次日被 clamp 压回。
	   现实现：容量抬到 $semen_max（原版上限档，默认 3000），当前量同步写满。 */
	function mbCEYanlingSemen() {
		try {
			var V = getV();
			if (!V) { return { ok: false, msg: "存档变量不可用" }; }
			var vol = (typeof V.semen_volume === "number") ? V.semen_volume : null;
			var amt = (typeof V.semen_amount === "number") ? V.semen_amount : null;
			if (vol === null || amt === null) { return { ok: false, msg: "本存档无 $semen_volume / $semen_amount 键（不是男性生理档）" }; }
			var max = (typeof V.semen_max === "number" && V.semen_max > 0) ? V.semen_max : null;
			if (max === null) { return { ok: false, msg: "本存档无 $semen_max（容量上限），无法确定可写容量" }; }
			var before = { volume: vol, amount: amt, max: max };
			V.semen_volume = max;
			V.semen_amount = max;
			mbCEYanlingTrace("semen", before, { volume: V.semen_volume, amount: V.semen_amount });
			return { ok: true, msg: "精液已补满（容量 " + before.volume + " → " + max + "，当前 " + before.amount + " → " + max + "；上限 $semen_max = " + max + "）" };
		} catch (e) { return { ok: false, msg: "写入异常：" + mbCEYanlingErr(e) }; }
	}

	/* 精神：控制拉满 + 幻觉清零 */
	function mbCEYanlingMind() {
		try {
			var V = getV();
			if (!V) { return { ok: false, msg: "存档变量不可用" }; }
			var before = { control: V.control, hallucinogen: V.hallucinogen }, n = 0;
			if (mbCEYanlingSetNum(V, "control", 1000)) { n++; }
			if (mbCEYanlingSetNum(V, "hallucinogen", 0)) { n++; }
			mbCEYanlingTrace("mind", before, { control: V.control, hallucinogen: V.hallucinogen });
			return { ok: true, msg: "精神状态已恢复（control " + String(before.control) + " → 1000，hallucinogen → 0；改动 " + n + " 项）" };
		} catch (e) { return { ok: false, msg: "写入异常：" + mbCEYanlingErr(e) }; }
	}

	/* 施虐 / 受虐：0-1000（原版 290866 钳制同上限） */
	function mbCEYanlingSadism() {
		try {
			var V = getV();
			if (!V) { return { ok: false, msg: "存档变量不可用" }; }
			var before = { sadism: V.sadism, masochism: V.masochism }, n = 0;
			if (mbCEYanlingSetNum(V, "sadism", 1000)) { n++; }
			if (mbCEYanlingSetNum(V, "masochism", 1000)) { n++; }
			mbCEYanlingTrace("sadomasochism", before, { sadism: V.sadism, masochism: V.masochism });
			return { ok: true, msg: "施虐 / 受虐已拉满至 1000（改动 " + n + " 项）" };
		} catch (e) { return { ok: false, msg: "写入异常：" + mbCEYanlingErr(e) }; }
	}

	/* 集齐所有种子：走原版 window.unlockAllSeeds()（76431 定义），不自造数据表 */
	function mbCEYanlingSeeds() {
		try {
			if (typeof window === "undefined" || typeof window.unlockAllSeeds !== "function") {
				return { ok: false, msg: "本局未提供 unlockAllSeeds()（游戏脚本未就绪或版本已移除）" };
			}
			window.unlockAllSeeds();
			mbCEYanlingTrace("seeds", null, { called: "unlockAllSeeds" });
			return { ok: true, msg: "已集齐所有种子" };
		} catch (e) { return { ok: false, msg: "调用异常：" + mbCEYanlingErr(e) }; }
	}

	/* 罗宾存款清零 */
	function mbCEYanlingRobinMoney() {
		try {
			var V = getV();
			if (!V) { return { ok: false, msg: "存档变量不可用" }; }
			var cur = mbCEVanillaGet(V, "robinmoney");
			if (typeof cur !== "number") { return { ok: false, msg: "本存档无 $robinmoney 键" }; }
			mbCEVanillaSet(V, "robinmoney", 0);
			mbCEYanlingTrace("robin_money", cur, 0);
			return { ok: true, msg: "罗宾存款已清零（原 " + cur + "）" };
		} catch (e) { return { ok: false, msg: "写入异常：" + mbCEYanlingErr(e) }; }
	}

	/* 今晚被艾弗里约：$averydate = 1（原版 308105 判定 is 1 且 hour lte 21） */
	function mbCEYanlingAveryDate() {
		try {
			var V = getV();
			if (!V) { return { ok: false, msg: "存档变量不可用" }; }
			var before = V.averydate;
			V.averydate = 1;
			mbCEYanlingTrace("avery_date", before, 1);
			return { ok: true, msg: "已设为今晚艾弗里来约（21 点前到宅邸触发；原 " + String(before) + "）" };
		} catch (e) { return { ok: false, msg: "写入异常：" + mbCEYanlingErr(e) }; }
	}

	/* 校长办公室密码 */
	function mbCEYanlingHeadPassword() {
		try {
			var V = getV();
			if (!V) { return { ok: false, msg: "存档变量不可用" }; }
			if (mbCEIs514()) {
				var hadP = typeof Memories !== "undefined" && Memories.Leighton && Memories.Leighton.has("pcFoundComputerPassword");
				if (typeof Memories !== "undefined" && Memories.Leighton) { Memories.Leighton.add("pcFoundComputerPassword"); }
				mbCEYanlingTrace("head_password", hadP, true);
				return { ok: true, msg: "已获知校长办公室密码（原 " + String(hadP) + "）" };
			}
			var before = V.headpasswordknown;
			V.headpasswordknown = 1;
			mbCEYanlingTrace("head_password", before, 1);
			return { ok: true, msg: "已获知校长办公室密码（原 " + String(before) + "）" };
		} catch (e) { return { ok: false, msg: "写入异常：" + mbCEYanlingErr(e) }; }
	}

	/* 成就限制解除：原版 $feats.locked 布尔，true=锁定（191755 以 isnot true 判"已解锁"） */
	function mbCEYanlingFeats() {
		try {
			var V = getV();
			if (!V) { return { ok: false, msg: "存档变量不可用" }; }
			var feats = V.feats;
			if (!feats || typeof feats !== "object") { return { ok: false, msg: "本存档无 $feats 对象" }; }
			var before = feats.locked;
			feats.locked = false;
			mbCEYanlingTrace("feats_locked", before, false);
			return { ok: true, msg: "成就限制已解除（feats.locked " + String(before) + " → false）" };
		} catch (e) { return { ok: false, msg: "写入异常：" + mbCEYanlingErr(e) }; }
	}

	/* 农场：清场 + 堆肥 +5 */
	function mbCEYanlingFarm() {
		try {
			var V = getV();
			if (!V) { return { ok: false, msg: "存档变量不可用" }; }
			var farm = mbCEFarmRoot(V), before = { clearing: mbCEVanillaGet(V, "farm.clearing"), fertiliser: (V.fertiliser ? V.fertiliser.current : undefined) }, n = 0;
			if (farm && typeof mbCEVanillaGet(V, "farm.clearing") === "number") {
				if (mbCEVanillaGet(V, "farm.clearing") !== 0) { mbCEVanillaSet(V, "farm.clearing", 0); n++; }
			}
			if (V.fertiliser && typeof V.fertiliser === "object" && typeof V.fertiliser.current === "number") {
				V.fertiliser.current = V.fertiliser.current + 5; n++;
			}
			mbCEYanlingTrace("farm", before, { clearing: mbCEVanillaGet(V, "farm.clearing"), fertiliser: V.fertiliser ? V.fertiliser.current : null });
			return { ok: true, msg: "农田已清理并补 5 袋堆肥（改动 " + n + " 项；无农场进度时为空转）" };
		} catch (e) { return { ok: false, msg: "写入异常：" + mbCEYanlingErr(e) }; }
	}

	/* 奶量（原版语义实证，0.5.12.13）：
	   · $milk_volume 是**容量**（下限 24，上限 $milk_max，L290800 clamp）、$milk_amount 是**当前量**（L165065 clamp 到 volume）；
	   · $milk_max 只有 3000 / 6000 两档合法值（初始化 3000 L182102；事件改 6000/3000 L337731/337740/337750/337761）；
	   · 「满」判据 = milk_amount >= milk_volume（L104935）。
	   旧实现写 milk_max=10000（非原版档位）+ 只写 volume 不写 amount → 档位判定失配且永远「不满」。 */
	function mbCEYanlingMilk() {
		try {
			var V = getV();
			if (!V) { return { ok: false, msg: "存档变量不可用" }; }
			if (typeof V.milk_max !== "number" || typeof V.milk_volume !== "number") { return { ok: false, msg: "本存档无 $milk_volume / $milk_max 键" }; }
			var before = { volume: V.milk_volume, max: V.milk_max, amount: V.milk_amount };
			var max = 6000;  /* 原版最高合法档；非法档（如旧版写过的 10000）一并归一 */
			V.milk_max = max;
			V.milk_volume = max;
			if (typeof V.milk_amount === "number") { V.milk_amount = max; }
			mbCEYanlingTrace("milk", before, { volume: V.milk_volume, max: V.milk_max, amount: V.milk_amount });
			return { ok: true, msg: "奶量已补满（容量 " + before.volume + " → " + max + "，上限 " + before.max + " → " + max + "，当前量 " + String(before.amount) + " → " + String(V.milk_amount) + "）" };
		} catch (e) { return { ok: false, msg: "写入异常：" + mbCEYanlingErr(e) }; }
	}

	/* 天气：0.5 起走 window.setWeather（旧 $weather 已被 190032 unset，写它无效） */
	var mbCEYanlingWeatherMap = { clear: "晴", lightClouds: "少云", heavyClouds: "阴云",
		lightPrecipitation: "小雨 / 小雪", heavyPrecipitation: "大雨 / 大雪", storm: "暴风", thunderstorm: "雷暴" };
	function mbCEYanlingWeather(type) {
		try {
			if (typeof window === "undefined" || typeof window.setWeather !== "function") {
				return { ok: false, msg: "本局未提供 setWeather()（0.5 以下旧版或脚本未就绪）" };
			}
			if (!mbCEYanlingWeatherMap[type]) { return { ok: false, msg: "未知天气类型：" + String(type) }; }
			window.setWeather(type, true);
			mbCEYanlingTrace("weather", null, type);
			return { ok: true, msg: "天气已切换为「" + mbCEYanlingWeatherMap[type] + "」" };
		} catch (e) { return { ok: false, msg: "切换异常：" + mbCEYanlingErr(e) }; }
	}

	/* 角色对象：V.NPCName[V.NPCNameList.indexOf(name)]（与 C.npc.X 同一对象，见 initCNPC 55579-55595） */
	function mbCEYanlingNpc(name) {
		try {
			var V = getV();
			if (!V || !V.NPCName || !V.NPCNameList || typeof V.NPCNameList.indexOf !== "function") { return null; }
			var i = V.NPCNameList.indexOf(name);
			if (i === -1) { return null; }
			return V.NPCName[i] || null;
		} catch (e) { return null; }
	}
	/* 游戏内"今天 + N 天"的时间戳：优先 SugarCube DateTime（与原版 new DateTime(Time.date).addDays(n).timeStamp 等价） */
	function mbCEYanlingDaysLater(days) {
		try {
			var TD = null;
			if (typeof window !== "undefined") {
				if (typeof window.DateTime === "function") { TD = window.DateTime; }
				else if (window.SugarCube && typeof window.SugarCube.DateTime === "function") { TD = window.SugarCube.DateTime; }
			}
			if (TD && typeof Time !== "undefined" && Time && Time.date) {
				return new TD(Time.date).addDays(days).timeStamp;
			}
			if (typeof Time !== "undefined" && Time && Time.date && typeof Time.date.timeStamp === "number") {
				return Time.date.timeStamp + days * 86400;
			}
		} catch (e) {}
		return null;
	}

	/* 格威岚 · 放逐：原版 Gwylan Ritual Sex Scorned 402967-402970 逐句对齐
	   <<npcset Gwylan state "scorned">> + $daily.gwylan.preventProgress=true + $gwylan.timer.scorned = +9 天
	   后果（原版实证）：森林/森林商店/咖啡馆/学校接送/酒馆全线事件跳过（338148/406843/548612/663254 等），
	   状态栏显示「has scorned your affections」（300687）；到期日 78390-78393 自动 delete timer 恢复。 */
	function mbCEYanlingGwylanBanish() {
		try {
			var V = getV();
			if (!V) { return { ok: false, msg: "存档变量不可用" }; }
			var npc = mbCEYanlingNpc("Gwylan");
			if (!npc || typeof npc !== "object") { return { ok: false, msg: "本存档无格威岚槽位" }; }
			if (npc.init === 0) { return { ok: false, msg: "格威岚尚未初始化（未相遇），无从放逐" }; }
			var ts = mbCEYanlingDaysLater(9);
			if (ts === null) { return { ok: false, msg: "无法计算游戏内时间戳（DateTime / Time.date 不可用）" }; }
			var before = { state: npc.state, scorned: (V.gwylan && V.gwylan.timer) ? V.gwylan.timer.scorned : undefined };
			npc.state = "scorned";
			if (!V.gwylan || typeof V.gwylan !== "object") { V.gwylan = {}; }
			if (!V.gwylan.timer || typeof V.gwylan.timer !== "object") { V.gwylan.timer = {}; }
			V.gwylan.timer.scorned = ts;
			if (!V.daily || typeof V.daily !== "object") { V.daily = {}; }
			if (!V.daily.gwylan || typeof V.daily.gwylan !== "object") { V.daily.gwylan = {}; }
			V.daily.gwylan.preventProgress = true;
			mbCEYanlingTrace("gwylan_banish", before, { state: "scorned", scorned: ts });
			return { ok: true, msg: "格威岚已被放逐（9 天内森林商店 / 咖啡馆 / 接送全线不触发；到期自动解除）" };
		} catch (e) { return { ok: false, msg: "放逐异常：" + mbCEYanlingErr(e) }; }
	}
	/* 格威岚 · 召回：原版无「直接清 state」的正规入口（正常线靠道歉 +3/-3 天缩短 timer，385338/385392），
	   这里做等价收敛：state 回 active + 清 timer.scorned / timer.nobody + 解除当日进度锁。
	   timer.nobody 是通用「人不在场」倒计时（gwylanNobody widget 416528-416537，默认 9 天），一并清掉才真正召回。 */
	function mbCEYanlingGwylanRecall() {
		try {
			var V = getV();
			if (!V) { return { ok: false, msg: "存档变量不可用" }; }
			var npc = mbCEYanlingNpc("Gwylan");
			if (!npc || typeof npc !== "object") { return { ok: false, msg: "本存档无格威岚槽位" }; }
			var before = { state: npc.state, scorned: (V.gwylan && V.gwylan.timer) ? V.gwylan.timer.scorned : undefined, nobody: (V.gwylan && V.gwylan.timer) ? V.gwylan.timer.nobody : undefined };
			npc.state = "active";
			if (V.gwylan && V.gwylan.timer && typeof V.gwylan.timer === "object") {
				delete V.gwylan.timer.scorned;
				delete V.gwylan.timer.nobody;
			}
			if (V.daily && V.daily.gwylan && typeof V.daily.gwylan === "object") { V.daily.gwylan.preventProgress = false; }
			mbCEYanlingTrace("gwylan_recall", before, { state: "active" });
			return { ok: true, msg: "格威岚已召回（state=active，放逐 / 缺席倒计时均已清除）" };
		} catch (e) { return { ok: false, msg: "召回异常：" + mbCEYanlingErr(e) }; }
	}

	/* 格威岚 · 当日讲故事解限（贴吧「言灵分享：森林商店相关（0.5.6+）」原帖口径，按 0.5.12.13 复核）：
	   原版进森林商店时先 `$daily.gwylan.clothesTalk ||= 0`（414843），讲满 3 件且未锁时置
	   `$daily.gwylan.enoughTalk = true`（414844-414845），之后只显示「明天再来」（414857-414859）；
	   每讲完一件 `clothesTalk++`（378374 / 378579 / 378671 … 379968 各服装线）。
	   把 clothesTalk 压到 -1000、enoughTalk 置 false，当天无论再讲多少件都到不了 3；
	   $daily 跨日重建（183255-183273 默认 gwylan:{}），次日自动恢复原版限制，不产生永久解锁。
	   只动当日计数，不改爱意 / 剧情进度 / 已解锁服装（那些走 03a 特殊服装与 03c gwylan 事件）。 */
	function mbCEYanlingGwylanTalk() {
		try {
			var V = getV();
			if (!V) { return { ok: false, msg: "存档变量不可用" }; }
			if (!V.daily || typeof V.daily !== "object") { return { ok: false, msg: "本存档无 $daily（尚未进入每日循环）" }; }
			var g = V.daily.gwylan;
			if (!g || typeof g !== "object") { g = {}; V.daily.gwylan = g; }
			var before = { clothesTalk: g.clothesTalk, enoughTalk: g.enoughTalk };
			var changed = (g.clothesTalk !== -1000) || (g.enoughTalk !== false);
			g.clothesTalk = -1000;
			g.enoughTalk = false;
			if (changed) { mbCEYanlingTrace("gwylan_talk", before, { clothesTalk: -1000, enoughTalk: false }); }
			return { ok: true, msg: "今日讲故事限制已解除（clothesTalk → -1000，enoughTalk → false；当天不限件数，跨日自动恢复原版 3 件限制）" };
		} catch (e) { return { ok: false, msg: "写入异常：" + mbCEYanlingErr(e) }; }
	}

	/* 凯拉尔 · 送监狱：原版合法值 "active" / "" / "prison" / 0（654113 起监狱专属线按 state is "prison" 触发） */
	function mbCEYanlingKylar(prison) {
		try {
			var V = getV();
			if (!V) { return { ok: false, msg: "存档变量不可用" }; }
			var npc = mbCEYanlingNpc("Kylar");
			if (!npc || typeof npc !== "object") { return { ok: false, msg: "本存档无凯拉尔槽位" }; }
			if (npc.init === 0) { return { ok: false, msg: "凯拉尔尚未初始化（未相遇）" }; }
			var before = npc.state, target = prison ? "prison" : "active";
			npc.state = target;
			mbCEYanlingTrace("kylar_state", before, target);
			return { ok: true, msg: "凯拉尔已" + (prison ? "送进监狱（state=prison）" : "捞回（state=active）") + "（原 " + String(before) + "）" };
		} catch (e) { return { ok: false, msg: "写入异常：" + mbCEYanlingErr(e) }; }
	}

	/* 惠特尼 · 送地牢：原版合法值 "active" / "dungeon" / "pillory" / "rescued"（188671-188677）
	   只做 dungeon ↔ active：pillory 由 $pillory_tenant 联动（188675 判定承租人姓名为 Whitney），单写 state 会出现"人不在枷锁却在示众"的错位，故不提供。
	   捞回必须等价于原版 passage init 的 rescued 分支：state 转 active 且置 $whitneyrescued=true（188671-188673）；
	   只写 active 会漏掉 $whitneyrescued，后续 339725 / 423723 / 868668 等救援专属分支全部不成立。 */
	function mbCEYanlingWhitney(dungeon) {
		try {
			var V = getV();
			if (!V) { return { ok: false, msg: "存档变量不可用" }; }
			var npc = mbCEYanlingNpc("Whitney");
			if (!npc || typeof npc !== "object") { return { ok: false, msg: "本存档无惠特尼槽位" }; }
			if (npc.init === 0) { return { ok: false, msg: "惠特尼尚未初始化（未相遇）" }; }
			var beforeState = npc.state, beforeRescued = V.whitneyrescued, target = dungeon ? "dungeon" : "active";
			npc.state = target;
			if (!dungeon) { V.whitneyrescued = true; }
			mbCEYanlingTrace("whitney_state", { state: beforeState, rescued: beforeRescued }, { state: target, rescued: V.whitneyrescued });
			return { ok: true, msg: "惠特尼已" + (dungeon ? "关进地牢（state=dungeon）" : "放回（state=active，$whitneyrescued=true）") + "（原 state=" + String(beforeState) + "）" };
		} catch (e) { return { ok: false, msg: "写入异常：" + mbCEYanlingErr(e) }; }
	}

	/* 监狱庇护：原版 $prison.protection 是**枚举字符串**，不是数字档位（DoL 0.5.12.13 实证）
	   · 赋值：657114 / 657139 / 657210 / 657294 / 657501 / 657850 … 全部为 <<set $prison.protection to "scarred">>
	   · 判定：650845 `is "scarred"`、651145 / 658072 `is "tattooed"`（SugarCube 的 is 等价 ===）
	   · 空值判定：654586 `$prison.attention_level gte 1 and !$prison.protection` → 空串为假值 = 无庇护
	   写数字的后果：两个 is 全部不匹配（庇护线文案与分支不走），而 !protection 因数字为真值而不成立（attention 事件也不再触发）
	   → 面板显示写入成功、游戏侧静默半失效。本组按原版枚举语义直写字符串，与「场景 · 地点」页的数字键分开。 */
	function mbCEYanlingPrisonProtect(val) {
		try {
			var V = getV();
			if (!V) { return { ok: false, msg: "存档变量不可用" }; }
			if (!V.prison || typeof V.prison !== "object") {
				return { ok: false, msg: "本存档无监狱对象（尚未进过监狱时原版不初始化 $prison；进一次监狱后即可使用）" };
			}
			var before = V.prison.protection;
			V.prison.protection = val;
			mbCEYanlingTrace("prison_protection", before, val);
			var label = val === "scarred" ? "疤痕狱友庇护" : (val === "tattooed" ? "纹身狱友庇护" : "无庇护");
			return { ok: true, msg: "监狱庇护已设为「" + label + "」（原 " + (before === undefined ? "未设置" : JSON.stringify(before)) + "）" };
		} catch (e) { return { ok: false, msg: "写入异常：" + mbCEYanlingErr(e) }; }
	}

