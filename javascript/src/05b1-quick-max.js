/* 职责：全属性拉满 · 动态上限解析与数值接管。
   上限口径：优先读游戏/其他模组当前写进存档的上限变量，读不到才用原版默认值。
   - 美貌 beautymax（默认 10000）、意志 willpowermax（默认 1000）、体能 physiquesize（默认 3500）；
   - 意识 awarenessmax（默认 1000）、淫乱/暴露癖/异种癖各自 max（默认 100）、纯洁 puritymax（默认 1000，未受保护 999）；
   - 技能/成绩/武器逐项 `路径+max`，其次 skillmax/skillsmax，最后 1000。
   接管：全属性拉满成功后写 V.mbCE_quickStatsOwner="max"；接管期间「玩家的游戏」只保留机制，
   不再改写这些数值；每次进段按最新上限重新拉满，其他模组提高上限后自动跟上。 */
	function mbCEQuickPositive(v) {
		var n = Number(v);
		return isFinite(n) && n > 0 ? n : 0;
	}
	function mbCEQuickPathGet(V, path) {
		try {
			var parts = String(path || "").split("."), obj = V, i;
			for (i = 0; i < parts.length - 1; i++) {
				if (!obj || typeof obj !== "object") { return undefined; }
				obj = obj[parts[i]];
			}
			return obj ? obj[parts[parts.length - 1]] : undefined;
		} catch (e) { return undefined; }
	}
	/* 确保某级父节点可下探：缺失补壳，已是标量则拒绝覆盖（单独成函数控制复杂度） */
	function mbCEQuickParentOK(obj, key) {
		var node = obj[key];
		if (node === undefined || node === null) { obj[key] = {}; return true; }
		return typeof node === "object";
	}
	/* 原型链陷阱键拦截（与 04b 同口径）：中间段/叶子段命中 __proto__/constructor/prototype 一律拒绝，
	   防止沿原型链污染 Object.prototype；独立字面量判定，vm 单文件加载不依赖 04b 段变量。 */
	function mbCEQuickProtoBlocked(key) {
		return key === "__proto__" || key === "constructor" || key === "prototype"
			|| (typeof MBCE_PROTO_KEYS !== "undefined" && MBCE_PROTO_KEYS[key] === 1);
	}
	function mbCEQuickPathSet(V, path, val) {
		try {
			var parts = String(path || "").split("."), obj = V, i;
			if (parts[0] === "prof" && !mbCEQuickParentOK(obj, "prof")) { return false; }
			for (i = 0; i < parts.length - 1; i++) {
				if (mbCEQuickProtoBlocked(parts[i])) { return false; }
				if (!mbCEQuickParentOK(obj, parts[i])) { return false; }
				obj = obj[parts[i]];
			}
			var leaf = parts[parts.length - 1];
			if (mbCEQuickProtoBlocked(leaf)) { return false; }
			obj[leaf] = val;
			return true;
		} catch (e) { return false; }
	}
	function mbCEQuickDirectMax(V, path) {
		var cap = mbCEQuickCap(V, path);
		if (!(cap > 0)) { return false; }
		var cur = mbCEQuickPathGet(V, path);
		if (typeof cur === "number" && Math.abs(cur - cap) < 0.0001) { return false; }
		return mbCEQuickPathSet(V, path, cap);
	}
	var MB_CE_QUICK_CAP_VARS = {
		beauty: "beautymax", physique: "physiquesize", willpower: "willpowermax",
		awareness: "awarenessmax", promiscuity: "promiscuitymax",
		exhibitionism: "exhibitionismmax", deviancy: "deviancymax", money: "moneymax"
	};
	var MB_CE_QUICK_CAP_DEFAULTS = {
		beauty: 10000, physique: 3500, willpower: 1000, awareness: 1000,
		promiscuity: 100, exhibitionism: 100, deviancy: 100, money: 999999
	};
	function mbCEQuickPurityCap(V) {
		var pc = mbCEQuickPositive(V.puritymax) || 1000;
		return (V.virginityProtected === false || V.virginityProtected === 0) ? Math.min(pc, 999) : pc;
	}
	function mbCEQuickProfCap(V) {
		return mbCEQuickPositive(V.profmax) || mbCEQuickPositive(V.weaponmax) || 1000;
	}
	function mbCEQuickCoreCap(V, p) {
		var key = MB_CE_QUICK_CAP_VARS[p];
		if (!key) { return 0; }
		return mbCEQuickPositive(V[key]) || MB_CE_QUICK_CAP_DEFAULTS[p];
	}
	function mbCEQuickOwnCap(V, p) {
		return mbCEQuickPositive(V[p + "max"]) || mbCEQuickPositive(V[p + "Max"]);
	}
	function mbCEQuickSkillCap(V, p) {
		var isSkill = false;
		try { isSkill = (MB_CE_PG_SKILL_ITEMS || []).some(function (it) { return it.path === p; }); } catch (e) { isSkill = false; }
		if (!isSkill) { return 0; }
		return mbCEQuickPositive(V.skillmax) || mbCEQuickPositive(V.skillsmax) || 1000;
	}
	function mbCEQuickCap(V, path) {
		if (!V) { return 0; }
		var p = String(path || "");
		if (p === "purity") { return mbCEQuickPurityCap(V); }
		if (p.indexOf("prof.") === 0) { return mbCEQuickProfCap(V); }
		var vanillaCap = (typeof mbCEQuickVanillaCap === "function") ? mbCEQuickVanillaCap(V, p) : 0;
		if (vanillaCap) { return vanillaCap; }
		var core = mbCEQuickCoreCap(V, p);
		if (core) { return core; }
		var own = mbCEQuickOwnCap(V, p);
		if (own) { return own; }
		return mbCEQuickSkillCap(V, p);
	}
	var MB_CE_QUICK_OWNED = null;
	function mbCEQuickOwnedMap() {
		if (MB_CE_QUICK_OWNED) { return MB_CE_QUICK_OWNED; }
		MB_CE_QUICK_OWNED = {};
		try {
			(PANEL_QUICK_GROUPS || []).forEach(function (g) {
				if (!g || g.title === "更多原版属性") { return; }
				(g.items || []).forEach(function (it) { if (it && it.path) { MB_CE_QUICK_OWNED[it.path] = 1; } });
			});
		} catch (e) { /* 数据表未就绪时等下次 */ }
		return MB_CE_QUICK_OWNED;
	}
	function mbCEQuickStatsOwned(V) {
		return !!(V && V.mbCE_quickStatsOwner === "max");
	}
	function mbCEQuickOwnsPath(path, V) {
		var v = V || getV();
		return mbCEQuickStatsOwned(v) && !!mbCEQuickOwnedMap()[String(path || "")];
	}
	function mbCEQuickMaxTick() {
		var V = getV();
		if (!mbCEQuickStatsOwned(V)) { return false; }
		if (typeof mbCEPureIsOn === "function" && mbCEPureIsOn() === true) { return false; }
		var changed = false;
		["purity", "beauty", "physique", "willpower", "awareness", "promiscuity", "exhibitionism", "deviancy"].forEach(function (p) {
			if (mbCEQuickDirectMax(V, p)) { changed = true; }
		});
		try {
			(PANEL_QUICK_GROUPS || []).forEach(function (g) {
				if (!g || g.title === "核心属性" || g.title === "负面状态" || g.title === "名声（fame）" || g.title === "更多原版属性") { return; }
				(g.items || []).forEach(function (it) {
					if (it && it.path && it.path !== "money" && mbCEQuickDirectMax(V, it.path)) { changed = true; }
				});
			});
		} catch (e) { /* 数据表异常不阻断进段 */ }
		return changed;
	}
	function mbCEQuickStatsRelease() {
		var V = getV();
		if (!V) { return { ok: false, message: "存档变量不可用" }; }
		var had = mbCEQuickStatsOwned(V);
		try { delete V.mbCE_quickStatsOwner; } catch (e) { V.mbCE_quickStatsOwner = ""; }
		return { ok: true, message: had ? "已解除数值接管；玩家的游戏会重新按机制写入数值" : "当前没有数值接管" };
	}
	/* 预设执行器：max 按当前上限逐项写满；fresh 仍是经典开局档位。
	   max 成功后开启数值接管，玩家的游戏不再抢这些数值；逐项仍走 quickWrite 留痕。 */
	function applyQuickPreset(kind) {
		try {
			var V = getV();
			if (!V) { return { ok: false, message: "存档变量不可用" }; }
			var map = {};
			if (kind === "fresh") {
				map.money = 5000; map.purity = mbCEQuickCap(V, "purity");
			} else {
				PANEL_QUICK_GROUPS.forEach(function (g) {
					if (g.title === "负面状态" || g.title === "名声（fame）" || g.title === "更多原版属性") { return; }
					g.items.forEach(function (it) { map[it.path] = mbCEQuickCap(V, it.path); });
				});
			}
			var skillVal = kind === "fresh" ? 100 : 0;
			PANEL_QUICK_GROUPS.forEach(function (g) {
				if (g.title === "负面状态" || g.title === "名声（fame）" || g.title === "更多原版属性") { return; }
				g.items.forEach(function (it) {
					if (map[it.path] !== undefined) { return; }
					map[it.path] = skillVal;
				});
			});
			["stress", "trauma", "pain", "arousal", "tiredness", "anxiety", "delinquency", "drugged", "drunk"].forEach(function (p) {
				map[p] = 0;
			});
			PANEL_QUICK_GROUPS.forEach(function (g) {
				if (g.title !== "名声（fame）") { return; }
				g.items.forEach(function (it) {
					if (!it || !it.path) { return; }
					if (typeof mbCEQuickItemVisible === "function" && !mbCEQuickItemVisible(it)) { return; }
					map[it.path] = 0;
				});
			});
			var done = 0, fails = 0;
			Object.keys(map).forEach(function (path) {
				var r = quickWrite(path, map[path]);
				if (r && r.ok) { done++; } else { fails++; }
			});
			if (kind === "max") { V.mbCE_quickStatsOwner = "max"; }
			else { try { delete V.mbCE_quickStatsOwner; } catch (e2) { V.mbCE_quickStatsOwner = ""; } }
			var title = kind === "max" ? "全属性拉满" : "经典开局";
			var tail = kind === "max" ? "；数值由本预设接管，玩家的游戏只保留机制" : "";
			return { ok: fails === 0, message: "预设「" + title + "」已按当前上限写入 " + done + " 项" + (fails ? "，失败 " + fails + " 项" : "") + tail };
		} catch (e) {
			return { ok: false, message: "预设执行异常：" + mbCEErr(e) };
		}
	}
	/* 0.5.14 舞蹈系统：$dance.known 记录已学会的 10 种普通舞蹈（最多 4 个 $dance.selected） */
	var MB_CE_DANCE_514 = [
		{ key: "cool", zh: "酷炫舞", desc: "大幅减缓敬畏衰减；被射在身上没有额外影响" },
		{ key: "sophisticated", zh: "优雅舞", desc: "增加小费收入，但降低私人舞蹈邀请概率；小费偏低场所更有效" },
		{ key: "seductive", zh: "魅惑舞", desc: "提高私人舞蹈邀请概率，但更耗体力；观众仍需先被调动" },
		{ key: "sexual", zh: "性感舞", desc: "观众更早兴奋，且更可能自慰" },
		{ key: "enthralling", zh: "引人入胜舞", desc: "观众获得更多被动兴奋，但不会因这种风格自慰" },
		{ key: "steady", zh: "稳健舞", desc: "吸引新观众入场的概率更高，但小费收入降低" },
		{ key: "intense", zh: "激烈舞", desc: "大幅挑逗正对观众的欲望，但全场兴趣上升更慢" },
		{ key: "provocative", zh: "挑逗舞", desc: "被射在身上会大幅提升敬畏，但观众攻击性更易上升" },
		{ key: "rousing", zh: "振奋舞", desc: "观众兴趣上升更快，但新观众入场的概率降低" },
		{ key: "languorous", zh: "慵懒舞", desc: "更省体力，但会增加观众攻击性" }
	];
	function mbCEDanceUnlockAll() {
		var V = getV();
		if (!V) { return { ok: false, message: "存档变量不可用" }; }
		if (!(typeof mbCEIs514 === "function" && mbCEIs514())) { return { ok: false, message: "仅 0.5.14+ 支持舞蹈系统" }; }
		if (!V.dance || typeof V.dance !== "object") { return { ok: false, message: "$dance 尚未初始化（读档并进入一次游戏后重试）" }; }
		var before = Array.isArray(V.dance.known) ? V.dance.known.slice() : [];
		var merged = before.slice();
		MB_CE_DANCE_514.forEach(function (d) { if (merged.indexOf(d.key) === -1) { merged.push(d.key); } });
		if (merged.length === before.length) { return { ok: true, message: "已学会全部 10 种舞蹈（已选列表与预设保持原样）" }; }
		var r = cheatWriteValue("player-self", "p:dance.known", "value_set", "dance.known", merged, "json", undefined, undefined, undefined, true);
		if (!r.ok) { return { ok: false, message: r.message }; }
		return { ok: true, message: "已学会全部 10 种舞蹈（新增 " + String(merged.length - before.length) + " 种；已选列表与预设保持原样，可回退）" };
	}

