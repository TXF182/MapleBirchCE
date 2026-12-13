/* 职责：绝望轮回（原版 Hopeless Cycle）写入层。
   原则：
   ① 只在 $hc 已存在的档上写（未进线明确拒绝，不硬造存档垃圾键）；「一键进线」是唯一建壳入口，且带整块快照；
   ② 数值按原版语义钳制（health 4..30，避免把玩家写进 Ending F；suspicion 0..100，80 = 原版二次机会值）；
   ③ 每条写入都落 vcore 留痕（key = vcore:hc-<path 点转横线>），rec.before 存「首次写入前的原始值」，
      rec.kind 决定回退分派；回退后删除该条；
   ④ 挑战完成表的值域是「最高结局字母」而不是布尔（"" / F / E / D / C / B / A / S）。 */

	/* 留痕：结构与 07l 的 vcore 一致（type/id/path/before/t/note），额外带 kind 与少量上下文 */
	function mbCEHcTraceRec(id, kind, before, path, note, extra) {
		var rec = { type: "vcore", id: id, path: path || "", kind: kind, before: before, t: Date.now(), note: note || "" };
		if (extra && typeof extra === "object") {
			Object.keys(extra).forEach(function (k) { rec[k] = extra[k]; });
		}
		return rec;
	}

	function mbCEHcTrace(id, kind, before, path, note, extra) {
		try {
			var V = getV();
			if (!V) { return; }
			if (!V.mbCE_wrote || typeof V.mbCE_wrote !== "object") { V.mbCE_wrote = {}; }
			var key = "vcore:" + id;
			var prev = V.mbCE_wrote[key];
			if (prev && ("before" in prev)) {
				prev.t = Date.now();
			} else {
				V.mbCE_wrote[key] = mbCEHcTraceRec(id, kind, before, path, note, extra);
			}
			if (typeof mbCEWroteTrim === "function") { mbCEWroteTrim(V); }
		} catch (eT) { /* 留痕失败不影响写入结果（仅少一条回退线索） */ }
	}

	function mbCEHcNoHc() {
		return { ok: false, message: "未进线（$hc 不存在）：请先点「一键进线」建骨架，或读一个已进入绝望轮回的存档" };
	}

	/* 数值写入：白名单 + 钳制 + 首写前留痕 */
	function mbCEHcSetNum(path, value) {
		var def = mbCEHcFindNum(path);
		if (!def) { return { ok: false, message: "未知字段：" + String(path) + "（只接受面板列出的 " + MCE_HC_NUM_FIELDS.length + " 个数值键）" }; }
		var V = getV();
		if (!mbCEHcExists(V)) { return mbCEHcNoHc(); }
		var n = Number(value);
		if (!isFinite(n)) { return { ok: false, message: "需要数字：" + String(value) }; }
		var loc = mbCEHcParent(V, path);
		if (!loc) { return { ok: false, message: "字段父容器不存在（" + path + "），拒绝硬建" }; }
		var had = Object.prototype.hasOwnProperty.call(loc.owner, loc.key);
		var before = loc.owner[loc.key];
		var v = Math.round(n);
		if (v < def.min) { v = def.min; }
		if (v > def.max) { v = def.max; }
		loc.owner[loc.key] = v;
		mbCEHcTrace(path.replace(/\./g, "-"), "hc", before, path, "绝望轮回数值写入：" + def.label, { had: had });
		return { ok: true, value: v, clamped: (v !== Math.round(n)), message: def.label + " → " + v + "（范围 " + def.min + "–" + def.max + "）" };
	}

	function mbCEHcSetBool(path, value) {
		var def = mbCEHcFindBool(path);
		if (!def) { return { ok: false, message: "未知开关：" + String(path) }; }
		if (value !== true && value !== false) { return { ok: false, message: "布尔值只接受 true / false，收到：" + String(value) }; }
		var V = getV();
		if (!mbCEHcExists(V)) { return mbCEHcNoHc(); }
		var loc = mbCEHcParent(V, path);
		if (!loc) { return { ok: false, message: "字段父容器不存在（" + path + "），拒绝硬建" }; }
		var had = Object.prototype.hasOwnProperty.call(loc.owner, loc.key);
		var before = loc.owner[loc.key];
		loc.owner[loc.key] = value;
		mbCEHcTrace(path.replace(/\./g, "-"), "hc", before, path, "绝望轮回开关：" + def.label, { had: had });
		return { ok: true, value: value, message: def.label + " → " + (value ? "开" : "关") };
	}

	function mbCEHcSetEnum(path, value) {
		var def = mbCEHcFindEnum(path);
		if (!def) { return { ok: false, message: "未知枚举：" + String(path) }; }
		var s = String(value);
		if (def.values.indexOf(s) < 0) { return { ok: false, message: "未知枚举值：" + s + "（允许 " + def.values.join(" / ") + "）" }; }
		var V = getV();
		if (!mbCEHcExists(V)) { return mbCEHcNoHc(); }
		var loc = mbCEHcParent(V, path);
		if (!loc) { return { ok: false, message: "字段父容器不存在（" + path + "），拒绝硬建" }; }
		var had = Object.prototype.hasOwnProperty.call(loc.owner, loc.key);
		var before = loc.owner[loc.key];
		loc.owner[loc.key] = s;
		mbCEHcTrace(path.replace(/\./g, "-"), "hc", before, path, "绝望轮回枚举：" + def.label, { had: had });
		return { ok: true, value: s, message: def.label + " → " + mbCEHcEnumZh(path, s) + "（" + s + "）" };
	}

	/* 每日状态：按原版语义整块清空（widget 里就是 <<set $hc.daily to {}>>，不逐项置 false） */
	function mbCEHcCloneObj(o) {
		try { return JSON.parse(JSON.stringify(o && typeof o === "object" ? o : {})); } catch (eC) { return {}; }
	}

	function mbCEHcDailyReset() {
		var V = getV();
		if (!mbCEHcExists(V)) { return mbCEHcNoHc(); }
		var before = mbCEHcCloneObj(V.hc.daily);
		var n = Object.keys(before).length;
		V.hc.daily = {};
		mbCEHcTrace("hc-daily", "hc-daily", before, "hc.daily", "绝望轮回每日状态整块清空");
		return { ok: true, message: "已按原版整块清空 $hc.daily（原清 " + n + " 项）。原版每天就是 <<set $hc.daily to {}>>；secondChance 存在 $hc.secondChance，不受影响" };
	}

	/* 猎犬复位：dogs / dogsTimer 是数组，不能按数字写；复位成原版初始化形态 */
	function mbCEHcResetDogs() {
		var V = getV();
		if (!mbCEHcExists(V)) { return mbCEHcNoHc(); }
		var before = {
			dogs: V.hc.dogs, timer: V.hc.dogsTimer,
			had: Object.prototype.hasOwnProperty.call(V.hc, "dogs"),
			hadTimer: Object.prototype.hasOwnProperty.call(V.hc, "dogsTimer")
		};
		V.hc.dogs = [];
		V.hc.dogsTimer = [0];
		mbCEHcTrace("hc-dogs", "hc-dogs", before, "hc.dogs", "猎犬复位：dogs=[]、dogsTimer=[0]");
		return { ok: true, message: "猎犬已复位：dogs = []、dogsTimer = [0]（原版初始化形态；下次猎犬事件会按挑战重建）" };
	}

	function mbCEHcSetChallenge(key, value) {
		if (MCE_HC_CHALLENGES.every(function (c) { return c.key !== key; })) {
			return { ok: false, message: "未知挑战：" + String(key) + "（共 " + MCE_HC_CHALLENGES.length + " 项）" };
		}
		if (value !== true && value !== false) { return { ok: false, message: "挑战开关只接受 true / false" }; }
		var V = getV();
		if (!mbCEHcExists(V)) { return mbCEHcNoHc(); }
		if (!V.hcChallenge || typeof V.hcChallenge !== "object") { return { ok: false, message: "$hcChallenge 不存在：该档不是从「挑战选择」入口进的" }; }
		var before = V.hcChallenge[key];
		V.hcChallenge[key] = value;
		mbCEHcTrace("hc-challenge-" + key, "hc-challenge", before, "hcChallenge." + key, "挑战开关：" + mbCEHcChallengeZh(key), { key: key });
		return { ok: true, value: value, message: "挑战「" + mbCEHcChallengeZh(key) + "」→ " + (value ? "开" : "关") };
	}

	function mbCEHcAllChallenges(value) {
		if (value !== true && value !== false) { return { ok: false, message: "挑战开关只接受 true / false" }; }
		var V = getV();
		if (!mbCEHcExists(V)) { return mbCEHcNoHc(); }
		if (!V.hcChallenge || typeof V.hcChallenge !== "object") { return { ok: false, message: "$hcChallenge 不存在：该档不是从「挑战选择」入口进的" }; }
		var before = {};
		MCE_HC_CHALLENGES.forEach(function (c) { before[c.key] = V.hcChallenge[c.key]; V.hcChallenge[c.key] = value; });
		mbCEHcTrace("hc-challenge-all", "hc-challenge-all", before, "hcChallenge", "挑战开关全选/全不选");
		return { ok: true, count: MCE_HC_CHALLENGES.length, message: MCE_HC_CHALLENGES.length + " 项挑战已全部" + (value ? "开启" : "关闭") };
	}

	function mbCEHcSetChallengeDone(key, letter) {
		if (MCE_HC_DONE_KEYS.indexOf(key) < 0) {
			return { ok: false, message: "未知完成键：" + String(key) + "（完成表只登记原版 " + MCE_HC_DONE_KEYS.length + " 键）" };
		}
		var s = (letter === undefined || letter === null) ? "" : String(letter);
		if (s !== "" && MCE_HC_ENDINGS.every(function (e) { return e.key !== s; })) {
			return { ok: false, message: "字母必须是空串或结局字母 S/F/E/D/C/B/A，收到：" + s };
		}
		var V = getV();
		if (!mbCEHcExists(V)) { return mbCEHcNoHc(); }
		if (!V.hcChallengesCompleted || typeof V.hcChallengesCompleted !== "object") {
			return { ok: false, message: "$hcChallengesCompleted 不存在（该档未从挑战入口进入）" };
		}
		var before = V.hcChallengesCompleted[key];
		V.hcChallengesCompleted[key] = s;
		mbCEHcTrace("hc-done-" + key, "hc-done", before, "hcChallengesCompleted." + key, "挑战完成记录：" + mbCEHcChallengeZh(key), { key: key });
		return { ok: true, value: s, message: "「" + mbCEHcChallengeZh(key) + "」完成记录 → " + (s === "" ? "未完成" : "最高结局 " + s) };
	}

	/* 结局补齐：只补缺失键，不覆盖已有；Trials of Faith 按 07l 同口径直写（作弊模式下 earnFeat 被门控） */
	function mbCEHcFillEndingKeys(arr) {
		var added = [];
		MCE_HC_ENDINGS.forEach(function (e) { if (arr.indexOf(e.key) < 0) { arr.push(e.key); added.push(e.key); } });
		return added;
	}

	function mbCEHcFillFeat(V) {
		try {
			if (!V.feats || typeof V.feats !== "object") { V.feats = {}; }
			if (!V.feats.currentSave || typeof V.feats.currentSave !== "object") { V.feats.currentSave = {}; }
			if (V.feats.currentSave["Trials of Faith"] !== undefined) { return true; }
			V.feats.currentSave["Trials of Faith"] = new Date();
		} catch (eF) { /* 成就表缺失：结局仍写入，成就留待原版结算 */ }
		return false;
	}

	function mbCEHcFillEndings() {
		var V = getV();
		var had = Array.isArray(V.hcEndings) ? V.hcEndings.slice() : V.hcEndings;
		var arr = Array.isArray(V.hcEndings) ? V.hcEndings : (V.hcEndings = []);
		var added = mbCEHcFillEndingKeys(arr);
		var featHad = mbCEHcFillFeat(V);
		mbCEHcTrace("hc-endings", "hc-endings", had, "hcEndings", "绝望轮回结局补齐 + Trials of Faith", { featHad: featHad });
		return { ok: true, added: added, feat: !featHad, message: "结局 " + arr.length + "/7" + (added.length ? "（新增 " + added.join("") + "）" : "（已齐）") + (featHad ? "；Trials of Faith 原有（保留原时间）" : "；Trials of Faith 已写入") };
	}

	/* 一键进线：建 $hc / $prisoner / $hcChallenge / $hcChallengesCompleted 骨架（不跳段、不 morph、不 freeze 玩家属性） */
	function mbCEHcEnter() {
		var V = getV();
		if (mbCEHcExists(V)) {
			return { ok: true, idempotent: true, message: "已存在 $hc（绝望轮回已开启），进线幂等：不改任何现有进度。要改数值请用「进度数值」组" };
		}
		var before = {
			hc: V.hc, prisoner: V.prisoner, challenge: V.hcChallenge, done: V.hcChallengesCompleted,
			hadHc: Object.prototype.hasOwnProperty.call(V, "hc"),
			hadPr: Object.prototype.hasOwnProperty.call(V, "prisoner"),
			hadCh: Object.prototype.hasOwnProperty.call(V, "hcChallenge"),
			hadDone: Object.prototype.hasOwnProperty.call(V, "hcChallengesCompleted")
		};
		V.hc = mbCEHcInitHc();
		if (!before.hadPr) { V.prisoner = mbCEHcInitPrisoner(); }
		if (!before.hadCh) { V.hcChallenge = mbCEHcInitChallenge(); }
		if (!before.hadDone) { V.hcChallengesCompleted = mbCEHcInitDone(); }
		mbCEHcTrace("hc-enter", "hc-enter", before, "hc", "一键进线：建绝望轮回骨架");
		return {
			ok: true,
			message: "已建骨架：$hc（11 键）+ $prisoner（12 键）+ $hcChallenge（26 项全关）+ $hcChallengesCompleted（23 键空串）。"
				+ " 注意：这不是原版 <<hopelessCycleStart>>，不会 morph 成男狱卒、不会冻结玩家属性、不会清妊娠/催眠——"
				+ " 只是让面板与后续段落读到合法状态。要从剧情入口真正开始，请走博物馆交付蛇女画像。"
		};
	}

	/* 跳结局段落：只提供 A-F（S 是真结局判定，没有独立 passage） */
	function mbCEHcJumpEnding(key) {
		var k = String(key);
		var okKey = ["A", "B", "C", "D", "E", "F"].indexOf(k) >= 0;
		if (!okKey) { return { ok: false, message: "不可跳转的结局：" + k + "（只支持 A-F；S 是真结局判定，没有独立段落）" }; }
		var play = null;
		try { if (typeof SugarCube !== "undefined" && SugarCube && SugarCube.Engine && typeof SugarCube.Engine.play === "function") { play = SugarCube.Engine.play; } } catch (eE) {}
		if (!play) { return { ok: false, message: "SugarCube.Engine.play 不可用（游戏引擎未就绪）" }; }
		play.call(SugarCube.Engine, "Hopeless Cycle Ending " + k);
		return { ok: true, message: "已跳转「Hopeless Cycle Ending " + k + "」——该段落会改编排与装备，建议先存档" };
	}

	/* 跨存档写 localStorage["hopelessCycle"]：与已有值合并，不覆盖 */
	function mbCEHcWriteLegacy() {
		var V = getV();
		var arr = Array.isArray(V.hcEndings) ? V.hcEndings : [];
		var raw = "";
		try { raw = window.localStorage ? (window.localStorage.getItem("hopelessCycle") || "") : ""; } catch (eL) { raw = ""; }
		var cur = raw ? String(raw).split(",").filter(function (x) { return x !== ""; }) : [];
		var added = 0;
		arr.forEach(function (k) { if (cur.indexOf(k) < 0) { cur.push(k); added++; } });
		try {
			if (window.localStorage) { window.localStorage.setItem("hopelessCycle", cur.join(",")); }
		} catch (eW) { return { ok: false, message: "localStorage 写入失败：" + String(eW) }; }
		return { ok: true, added: added, total: cur.length, message: "跨存档结局记录已合并写入：本次新增 " + added + "，当前共 " + cur.length + "（localStorage 跨存档，所有档都能看到）" };
	}

	/* 回退分派表：每个 kind 一个小函数，单函数复杂度压在 10 以内 */
	function mbCEHcUndoHc(V, rec) {
		var loc = mbCEHcParent(V, rec.path);
		if (!loc) { return { ok: false, message: "字段父容器已不在，无法回退" }; }
		if (rec.had) { loc.owner[loc.key] = rec.before; } else { delete loc.owner[loc.key]; }
		return { ok: true, message: "已还原 " + rec.path + (rec.had ? " → " + String(rec.before) : "（原字段不存在，已删除）") };
	}

	function mbCEHcUndoDaily(V, rec) {
		if (!V.hc || typeof V.hc !== "object") { return { ok: false, message: "$hc 已不在，无法回退" }; }
		V.hc.daily = (rec.before && typeof rec.before === "object") ? rec.before : {};
		return { ok: true, message: "已还原每日状态（" + Object.keys(V.hc.daily).length + " 项）" };
	}

	function mbCEHcUndoDogs(V, rec) {
		if (!V.hc || typeof V.hc !== "object") { return { ok: false, message: "$hc 已不在，无法回退" }; }
		var b = rec.before || {};
		if (b.had) { V.hc.dogs = b.dogs; } else { try { delete V.hc.dogs; } catch (eD) {} }
		if (b.hadTimer) { V.hc.dogsTimer = b.timer; } else { try { delete V.hc.dogsTimer; } catch (eD2) {} }
		return { ok: true, message: "已还原猎犬与计时数组" };
	}

	function mbCEHcUndoChallenge(V, rec) {
		if (!V.hcChallenge) { return { ok: false, message: "$hcChallenge 已不在，无法回退" }; }
		V.hcChallenge[rec.key] = rec.before;
		return { ok: true, message: "已还原挑战「" + mbCEHcChallengeZh(rec.key) + "」" };
	}

	function mbCEHcUndoChallengeAll(V, rec) {
		if (!V.hcChallenge) { return { ok: false, message: "$hcChallenge 已不在，无法回退" }; }
		Object.keys(rec.before || {}).forEach(function (k) { V.hcChallenge[k] = rec.before[k]; });
		return { ok: true, message: "已还原全选前的挑战矩阵" };
	}

	function mbCEHcUndoDone(V, rec) {
		if (!V.hcChallengesCompleted) { return { ok: false, message: "$hcChallengesCompleted 已不在，无法回退" }; }
		V.hcChallengesCompleted[rec.key] = rec.before;
		return { ok: true, message: "已还原完成记录「" + mbCEHcChallengeZh(rec.key) + "」" };
	}

	function mbCEHcUndoEndings(V, rec) {
		if (rec.before === undefined) { try { delete V.hcEndings; } catch (eDel) {} } else { V.hcEndings = Array.isArray(rec.before) ? rec.before.slice() : rec.before; }
		if (!rec.featHad && V.feats && V.feats.currentSave) { try { delete V.feats.currentSave["Trials of Faith"]; } catch (eFeat) {} }
		return { ok: true, message: "已还原结局记录" + (rec.featHad ? "（Trials of Faith 原本就有，保留）" : "，并删除本次新增的 Trials of Faith") };
	}

	function mbCEHcUndoEnter(V, rec) {
		var b = rec.before || {};
		if (b.hadHc) { V.hc = b.hc; } else { try { delete V.hc; } catch (eHc) {} }
		if (b.hadPr) { V.prisoner = b.prisoner; } else { try { delete V.prisoner; } catch (ePr) {} }
		if (b.hadCh) { V.hcChallenge = b.challenge; } else { try { delete V.hcChallenge; } catch (eCh) {} }
		if (b.hadDone) { V.hcChallengesCompleted = b.done; } else { try { delete V.hcChallengesCompleted; } catch (eDone) {} }
		return { ok: true, message: "已回退进线骨架（回到原本没有 $hc 的状态）" };
	}

	var MCE_HC_UNDOERS = {
		"hc": mbCEHcUndoHc,
		"hc-daily": mbCEHcUndoDaily,
		"hc-dogs": mbCEHcUndoDogs,
		"hc-challenge": mbCEHcUndoChallenge,
		"hc-challenge-all": mbCEHcUndoChallengeAll,
		"hc-done": mbCEHcUndoDone,
		"hc-endings": mbCEHcUndoEndings,
		"hc-enter": mbCEHcUndoEnter
	};

	function mbCEHcUndoApply(V, rec, fn, id) {
		try {
			/** @type {any} */
			var r = fn(V, rec);
			if (r && r.ok) { try { delete V.mbCE_wrote["vcore:" + id]; } catch (eDel2) {} }
			return r;
		} catch (eUndo) { return { ok: false, message: "回退异常：" + String(eUndo) }; }
	}

	/* 回退入口：查留痕 → 按 kind 分派 → 成功后删留痕（id 与留痕 key 同名 vcore:<id>） */
	function mbCEHcUndo(id) {
		var V = getV();
		var rec = V && V.mbCE_wrote ? V.mbCE_wrote["vcore:" + id] : null;
		if (!rec || !("before" in rec)) { return { ok: false, message: "该留痕已不存在（可能已回退或超出保留窗口）" }; }
		var fn = MCE_HC_UNDOERS[rec.kind];
		if (typeof fn !== "function") { return { ok: false, message: "未知的留痕类型：" + String(rec.kind) }; }
		return mbCEHcUndoApply(V, rec, fn, id);
	}
