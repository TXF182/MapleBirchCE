/* 职责：格威岚阶段线（v2.2.8）
   原版事实（Degrees of Lewdity 0.5.12.13）：
   - 5 档阶段全部内联在 `Gwylan Talk Shop`（passage 内 if/elseif 链，从 100% 往 10% 判），
     没有独立 passage 名，只能「写值 + 进店」触发；每档命中后 `$gwylan.stage` 升到对应档。
   - 判定同时看 `_gwylanLovePercent` 与 `$gwylan.stage`（lte 上一档），所以低档回放必须
     让好感落回该档区间；高档则要补足。
   - `_gwylanLovePercent = ceil(C.npc.Gwylan.love / (totalSets*2) * 100)`，
     `love = 已解锁森林特装数 + $gwylanTalked 中森林特装数`（`$gwylan.wary>1` 且 state active/scorned 时再减 2*wary）。
     love 由 `statusCheck("Gwylan")` 每次重算 → 直接写 `C.npc.Gwylan.love` 无效，只能改 `$gwylanTalked`。
   - 本模块按「模拟写值」语义实现：临时增/删 `$gwylanTalked` 与 `$gwylan.stage`，播完（离开 Talk Shop）全部还原，
     不污染真实进度。 */
var GWYLAN_STAGE_ROWS = [
	{ stage: 1, pct: 10, cn: "阶段 1 · 修旧架子（好感 ≥10%）" },
	{ stage: 2, pct: 25, cn: "阶段 2 · 整理衣架（好感 ≥25%）" },
	{ stage: 3, pct: 50, cn: "阶段 3 · 书架后探头（好感 ≥50%）" },
	{ stage: 4, pct: 75, cn: "阶段 4 · 修藤蔓（好感 ≥75%）" },
	{ stage: 5, pct: 100, cn: "阶段 5 · 背后拥抱（100% + 已见 yearning）" }
];
function mbCEGwylanStageRows() { return GWYLAN_STAGE_ROWS.slice(); }
function mbCEGwylanSetupObj() {
	var s = null;
	try { if (typeof setup !== "undefined" && setup) { s = setup; } } catch (e) {}
	if (!s) { try { s = (typeof getSetup === "function") ? getSetup() : null; } catch (e2) { s = null; } }
	return s;
}
/* 森林商店特装套装名（setup.specialClothesSets 中 shop 含 forest） */
function mbCEGwylanForestSets() {
	var S = mbCEGwylanSetupObj();
	var all = (S && S.specialClothesSets) ? S.specialClothesSets : null;
	if (!all) { return []; }
	return Object.keys(all).filter(function (k) {
		var st = all[k];
		return st && Array.isArray(st.shop) && st.shop.indexOf("forest") !== -1;
	});
}
/* 已解锁套装数按原版 getUnlockedSpecialSets 口径：整套衣服都 unlocked>=2 才算 1 套。
   旧实现拿「衣服名 == 套装名」比对，永远命中不到，会把爱意少算一半。 */
function mbCEGwylanUnlockedCount() {
	return mbCEGwylanUnlockedSetKeys(getV()).length;
}
function mbCEGwylanTalkedCount(sets, list) {
	var talked = 0, seen = {};
	(Array.isArray(list) ? list : []).forEach(function (k) {
		var name = String(k);
		if (seen[name]) { return; }
		seen[name] = 1;
		if (sets.indexOf(name) !== -1) { talked++; }
	});
	return talked;
}
/* wary>1 且处于 active/scorned → 原版 love 扣 2*wary（见 07u 头注释公式） */
function mbCEGwylanWaryOf(V) {
	var wary = (V.gwylan && Number(V.gwylan.wary)) ? Number(V.gwylan.wary) : 0;
	var npc = V.characters && V.characters.npc ? V.characters.npc.Gwylan : null;
	var state = npc ? String(npc.state || "") : "";
	if (wary > 1 && (state === "active" || state === "scorned")) { return { wary: wary, penalty: wary * 2 }; }
	return { wary: wary, penalty: 0 };
}
function mbCEGwylanLoveInfo() {
	var V = getV();
	var sets = mbCEGwylanForestSets();
	var total = sets.length;
	var out = { total: total, love: 0, pct: 0, unlocked: 0, talked: 0, wary: 0 };
	if (!V || !total) { return out; }
	var unlocked = mbCEGwylanUnlockedCount();
	var talked = mbCEGwylanTalkedCount(sets, mbCEGwylanTalkedArr(V, false));
	var w = mbCEGwylanWaryOf(V);
	var love = unlocked + talked - w.penalty;
	out.unlocked = unlocked; out.talked = talked; out.wary = w.wary;
	out.love = love;
	out.pct = Math.ceil(love / (total * 2) * 100);
	return out;
}
/* 目标档的 love 区间：[ceil(本档阈值/100*总分), floor((下一档阈值-1)/100*总分)]
   总分 = total*2；不依赖「写 C.npc.Gwylan.love」，只调 $gwylanTalked。 */
function mbCEGwylanStageLoveRange(n) {
	var total = mbCEGwylanForestSets().length;
	var row = null, nextPct = 101;
	for (var i = 0; i < GWYLAN_STAGE_ROWS.length; i++) {
		if (GWYLAN_STAGE_ROWS[i].stage === n) { row = GWYLAN_STAGE_ROWS[i]; nextPct = (i + 1 < GWYLAN_STAGE_ROWS.length) ? GWYLAN_STAGE_ROWS[i + 1].pct : 101; }
	}
	if (!row || !total) { return null; }
	var denom = total * 2;
	return {
		min: Math.ceil(row.pct / 100 * denom),
		max: Math.floor((nextPct - 1) / 100 * denom),
		total: total
	};
}
/* 前置校验：阶段号 / wary / yearning / 森林特装 / 区间。返回 {ok, sets, range} 或拒绝原因 */
/** @returns {{ ok: true, sets: string[], range: { min: number, max: number, total: number } } | { ok: false, message: string }} */
function mbCEGwylanStageGuard(n, V) {
	function rowFound(n2) { return GWYLAN_STAGE_ROWS.filter(function (r) { return r.stage === n2; })[0]; }
	var row = rowFound(n);
	if (!row) { return { ok: false, message: "未知阶段：" + n }; }
	var wary = Number(V.gwylan.wary) || 0;
	if (wary > 1) {
		return { ok: false, message: "格威岚当前对你保持警惕（$gwylan.wary=" + wary + "）：进店会走警戒对白，阶段剧情不会正常播放。请先完成和解（降至 0～1）再来。" };
	}
	if (n === 5 && !mbCEGwylanSeenHas(V, "yearning")) {
		return { ok: false, message: "阶段 5 需先看过「渴望」场景（Gwylan 记忆含 yearning）；缺失时拒绝，不伪造标记以免污染真实进度。" };
	}
	var sets = mbCEGwylanForestSets();
	if (!sets.length) { return { ok: false, message: "未读取到森林特装数据（setup.specialClothesSets 不可用），无法计算好感。" }; }
	var range = mbCEGwylanStageLoveRange(n);
	if (!range) { return { ok: false, message: "阶段区间计算失败。" }; }
	return { ok: true, sets: sets, range: range };
}
/* 把 $gwylanTalked 临时补到区间内 / 移出区间外（返回增删清单；不可行时拒绝） */
/** @returns {{ ok: true, added: string[], removed: string[] } | { ok: false, message: string }} */
function mbCEGwylanStageFill(V, sets, range, n) {
	var talk = mbCEGwylanTalkedArr(V, true);
	var info = mbCEGwylanLoveInfo();
	var added = [], removed = [];
	if (info.love < range.min) {
		var pool = sets.filter(function (k) { return talk.indexOf(k) === -1; });
		var need = range.min - info.love;
		for (var i = 0; i < pool.length && added.length < need; i++) { added.push(pool[i]); }
		if (added.length < need) {
			return { ok: false, message: "森林特装可用项不足（需补 " + need + " 项，仅 " + added.length + " 项），无法把好感拉到该阶段阈值。" };
		}
		added.forEach(function (k) { talk.push(k); });
		return { ok: true, added: added, removed: removed };
	}
	if (info.love > range.max) {
		/* 摘故事即可降爱意；下限是已整套解锁的套装数（那部分无法临时回退） */
		var drop = info.love - range.max;
		var cand = talk.filter(function (k) { return sets.indexOf(String(k)) !== -1; });
		for (var j = 0; j < cand.length && removed.length < drop; j++) { removed.push(cand[j]); }
		if (removed.length < drop) {
			return { ok: false, message: "你当前好感 P" + info.pct + "% 已越过阶段 " + n + "（原版按当前好感从高到低判定，低档无法回放）；已解锁特装本身计入好感，无法临时降低。" };
		}
		removed.forEach(function (k) { var idx = talk.indexOf(k); if (idx !== -1) { talk.splice(idx, 1); } });
	}
	return { ok: true, added: added, removed: removed };
}
function mbCEGwylanStageKey() { return (typeof mbCEIs514 === "function" && mbCEIs514()) ? "loveMilestone" : "stage"; }
/** @returns {{ ok: true, message: string, info: any, added: string[], removed: string[] } | { ok: false, message: string }} */
function mbCEGwylanStagePrepare(n) {
	var V = getV();
	if (!V) { return { ok: false, message: "存档不可用" }; }
	/* 重复准备（如先 Prepare 再 Play）：先还原上一次的临时写值，避免 added 记录被覆盖后漏还原 */
	if (V.mbCE_gwylanStageRestore) { mbCEGwylanStageRestoreTick("__prepare__"); }
	if (!V.gwylan || typeof V.gwylan !== "object") { V.gwylan = {}; }
	/** @type {any} */
	var g = mbCEGwylanStageGuard(n, V);
	if (!g.ok) { return { ok: false, message: String(g.message || "") }; }
	/** @type {any} */
	var fill = mbCEGwylanStageFill(V, g.sets, g.range, n);
	if (!fill.ok) { return { ok: false, message: String(fill.message || "") }; }
	var stageKey = mbCEGwylanStageKey();
	var hadStage = Object.prototype.hasOwnProperty.call(V.gwylan, stageKey);
	var oldStage = V.gwylan[stageKey];
	V.gwylan[stageKey] = n - 1;
	V.mbCE_gwylanStageRestore = { stageKey: stageKey, hadStage: hadStage, stage: oldStage, added: fill.added, removed: fill.removed, at: Date.now() };
	var after = mbCEGwylanLoveInfo();
	return {
		ok: true,
		message: "已准备阶段 " + n + "（stage " + (hadStage ? oldStage : "未设置") + " → " + (n - 1) + "，补 " + fill.added.length + " 项 / 暂移 " + fill.removed.length + " 项，好感 P" + after.pct + "%）；离开商店后自动还原",
		info: after, added: fill.added, removed: fill.removed
	};
}
/** @returns {{ ok: boolean, message: string, info?: any }} */
function mbCEGwylanStagePlay(n) {
	var pr = mbCEGwylanStagePrepare(n);
	if (!pr.ok) { return pr; }
	var ep = getEnginePlayFn();
	if (!ep) { return { ok: false, message: "引擎不可用，无法进入 Gwylan Talk Shop" }; }
	try {
		ep.play.call(ep.e, "Gwylan Talk Shop", true);
		return { ok: true, message: pr.message, info: pr.info };
	} catch (e) {
		return { ok: false, message: "进入商店失败：" + mbCEErr(e) };
	}
}
/* 跳过“下一次仪式还要等 N 天”：原版 widgets.twee:281 只看 $gwylan.timer.ritual 与当天差值；
   清零后 289 行走 ritualSexIntro 分支，直接出现仪式链接。保留 timer 其它字段。 */
/* 取 $gwylan.timer（不存在返回 null，不建壳） */
function mbCEGwylanRitualTimer(V) {
	var g = V && V.gwylan;
	if (!g || typeof g !== "object") { return null; }
	var t = g.timer;
	return (t && typeof t === "object") ? t : null;
}
/* $gwylan.timer 整体快照（回退时按快照整体还原，未动的冷却键保留） */
function mbCEGwylanTimerSnap(V) {
	var t = mbCEGwylanRitualTimer(V);
	return t ? mbCEVanillaClone(t) : undefined;
}
function mbCEGwylanRitualSkip() {
	var V = getV();
	if (!V) { return { ok: false, message: "存档不可用" }; }
	var t0 = mbCEGwylanRitualTimer(V);
	var before = t0 ? t0.ritual : undefined;
	/* 本来就可开始：不建对象、不写键，避免「未改动」却留下结构（v2.3.4） */
	if (!(Number(before) > 0)) {
		return { ok: true, message: "仪式等待本来就可开始（timer.ritual=0），未改动其它字段" };
	}
	if (!V.gwylan || typeof V.gwylan !== "object") { V.gwylan = {}; }
	if (!V.gwylan.timer || typeof V.gwylan.timer !== "object") { V.gwylan.timer = {}; }
	V.gwylan.timer.ritual = 0;
	if (typeof mbCEVanillaTrace === "function") {
		mbCEVanillaTrace(MCE_GWYLAN_RITUAL_SKIP_KEY, { kind: MCE_GWYLAN_RITUAL_SKIP_KEY, ritual: before }, "gwylan.timer.ritual", "跳过仪式等待", "vcore-econ");
	}
	return { ok: true, message: "仪式等待已清零（原 timer.ritual=" + before + "）；回商店即可开始下一次仪式" };
}
/* 读/补一个对象字段；返回可写对象，避免主函数里堆 `!x || typeof x !== object` 分支。 */
function mbCEGwylanEnsureObj(owner, key) {
	if (!owner || typeof owner !== "object") { return {}; }
	if (!owner[key] || typeof owner[key] !== "object") { owner[key] = {}; }
	return owner[key];
}
/* 把单条催眠计时压到 max/2；返回变更说明或 null。 */
function mbCEGwylanCapTimer(e) {
	if (!e || typeof e !== "object") { return null; }
	var max = Number(e.max), time = Number(e.time);
	if (!isFinite(max) || max <= 0 || !isFinite(time)) { return null; }
	var cap = Math.floor(max / 2);
	if (time <= cap) { return null; }
	e.time = cap;
	return time + "→" + cap;
}
/* 当前游戏内绝对秒。优先 DateTime（SugarCube 引擎对象）保证与原版 new DateTime(Time.date) 同口径；
   缺引擎对象时退回 Time.date.timeStamp；两者都没有则 null（调用方跳过写入，不抛错）。 */
function mbCEGwylanGameStamp() {
	try {
		var TD = typeof window !== "undefined" ? window.DateTime : null;
		if (typeof TD === "function" && typeof Time !== "undefined" && Time && Time.date) {
			return new TD(Time.date).addDays(0).timeStamp;
		}
		return Time && Time.date && typeof Time.date.timeStamp === "number" ? Time.date.timeStamp : null;
	} catch (e) { return null; }
}
/* 游戏内“今天 + N 天”的时间戳；DateTime.timeStamp 是绝对秒，+N*86400 与 addDays(N) 等值。 */
function mbCEGwylanDaysLater(days) {
	var st = mbCEGwylanGameStamp();
	return st === null ? null : st + days * 86400;
}
/* 直接完成格威岚当前要求：原版 widget `<<gwylanRequestEnd>>`（gwylan-requests.twee:3195-3261）的数据语义
   —— requestDone=true、requestCount++、$daily.gwylan.requestCompleted=true、timer[event]=+14 天、
   timer.requestLast=now；随后 requestLast=旧快照、request={}、requestSeed 递增。
   这是“先完成我的要求”唯一的解锁写入点（Gwylan Hypnosis Start:186 只看 requestDone）。
   只复刻数据，不发放原版的压力/创伤减免等叙事奖励，避免把“跳过”变成“刷奖励”。 */
/* 完成后的状态推进：写 event 冷却 / requestLast、requestLast 快照、清 request、seed 环递增。
   与 widget 3252-3259 逐句对应；返回本次写入的冷却值（null = 游戏时间不可用）。 */
function mbCEGwylanRequestRoll(g, req, ev) {
	var timer = mbCEGwylanEnsureObj(g, "timer");
	var cool = mbCEGwylanDaysLater(14);
	if (cool !== null) { timer[ev] = cool; }
	var now = mbCEGwylanDaysLater(0);
	if (now !== null) { timer.requestLast = now; }
	g.requestLast = Object.assign({}, req);
	g.request = {};
	if (g.requestSeed !== undefined) {
		g.requestSeed = ((Number(g.requestSeed) - 0.25 + 0.001) % (0.99 - 0.25)) + 0.25;
	}
	return cool;
}
/* 要求完成前快照（独立成函数，避免主流程分支堆叠） */
function mbCEGwylanRequestBefore(V, g) {
	return {
		kind: MCE_GWYLAN_REQUEST_DONE_KEY,
		requestDone: g.requestDone,
		requestCount: g.requestCount,
		request: mbCEVanillaClone(g.request),
		requestLast: g.requestLast === undefined ? undefined : mbCEVanillaClone(g.requestLast),
		requestSeed: g.requestSeed,
		timer: mbCEGwylanTimerSnap(V),
		requestCompleted: V.daily && V.daily.gwylan ? V.daily.gwylan.requestCompleted : undefined
	};
}
function mbCEGwylanRequestDone() {
	var V = getV();
	var g = V.gwylan;
	if (!g || typeof g !== "object") { return { ok: false, message: "本档尚未开启格威岚线（$gwylan 不存在）" }; }
	var req = g.request;
	if (!req || typeof req !== "object" || !req.event) {
		return { ok: false, message: "当前没有进行中的要求（$gwylan.request.event 为空）" };
	}
	var ev = String(req.event);
	var before = mbCEGwylanRequestBefore(V, g);
	g.requestDone = true;
	g.requestCount = (typeof g.requestCount === "number" ? g.requestCount : 0) + 1;
	mbCEGwylanEnsureObj(mbCEGwylanEnsureObj(V, "daily"), "gwylan").requestCompleted = true;
	var cool = mbCEGwylanRequestRoll(g, req, ev);
	if (typeof mbCEVanillaTrace === "function") {
		mbCEVanillaTrace(MCE_GWYLAN_REQUEST_DONE_KEY, before, "gwylan.request/requestCount/requestDone/timer + daily.gwylan.requestCompleted", "直接完成格威岚要求", "vcore-econ");
	}
	return {
		ok: true,
		message: "已完成格威岚的要求「" + ev + "」（第 " + g.requestCount + " 次）" +
			(cool === null ? "；游戏时间不可用，未写冷却" : "；同类要求 14 天内不再刷出") +
			"；再进店即可继续你原本要办的事"
	};
}

/* 跳过催眠服务冷却：原版 gwylan-hypnosis.twee 有两道时间门槛——
   81 行 $daily.gwylan.hypnosis（每天一次，所有催眠服务共用）；171 行 $hypnosisTimers[$phase].time > max/2
   （“效果仍强”只挡当前 phase）。这里只清每日标记 + 压 insight（解决幻觉）的计时，
   不动 peace/slumber/devotion 等其它效果，避免副作用。 */
/* 只读判断：今日标记是否要清、insight 计时是否过半（不建壳） */
function mbCEGwylanDaily(V) {
	var d = V.daily;
	return (d && typeof d === "object" && d.gwylan && typeof d.gwylan === "object") ? d.gwylan : null;
}
function mbCEGwylanInsightCap(V) {
	var t = V.hypnosisTimers;
	var e = (t && typeof t === "object") ? t.insight : null;
	if (!e) { return { cap: NaN, time: NaN }; }
	var max0 = Number(e.max), time0 = Number(e.time);
	if (!isFinite(max0) || max0 <= 0 || !isFinite(time0)) { return { cap: NaN, time: NaN }; }
	return { cap: Math.floor(max0 / 2), time: time0 };
}
function mbCEGwylanHypnoState(V) {
	var dg = mbCEGwylanDaily(V), ic = mbCEGwylanInsightCap(V);
	return { cleared: !!(dg && dg.hypnosis), cap: ic.cap, capNeeded: isFinite(ic.cap) && ic.time > ic.cap };
}
/* 催眠跳过前快照（独立成函数，避免主流程分支堆叠） */
function mbCEGwylanHypnoBefore(V) {
	var dg0 = mbCEGwylanDaily(V);
	var timers0 = V.hypnosisTimers;
	return {
		kind: MCE_GWYLAN_HYPNO_SKIP_KEY,
		hypnosis: dg0 ? dg0.hypnosis : undefined,
		insight: timers0 && timers0.insight && typeof timers0.insight === "object"
			? { time: timers0.insight.time, max: timers0.insight.max } : undefined
	};
}
function mbCEGwylanHypnoSkip() {
	var V = getV();
	if (!V) { return { ok: false, message: "存档不可用" }; }
	var st = mbCEGwylanHypnoState(V);
	if (!st.cleared && !st.capNeeded) {
		return { ok: true, message: "催眠冷却本来就没在挡（每日标记未设、幻觉计时未过半），未改动" };
	}
	var before = mbCEGwylanHypnoBefore(V);
	var daily = mbCEGwylanEnsureObj(V, "daily");
	var dg = mbCEGwylanEnsureObj(daily, "gwylan");
	dg.hypnosis = false;
	var timers = mbCEGwylanEnsureObj(V, "hypnosisTimers");
	var note = mbCEGwylanCapTimer(timers.insight);
	if (typeof mbCEVanillaTrace === "function") {
		mbCEVanillaTrace(MCE_GWYLAN_HYPNO_SKIP_KEY, before, "daily.gwylan.hypnosis / hypnosisTimers.insight", "跳过催眠冷却", "vcore-econ");
	}
	return { ok: true, message: "催眠冷却已跳过（" + (st.cleared ? "每日标记已清" : "每日标记本来未设") + (note ? "；insight " + note : "") + "）；进店可选“解决幻觉”" };
}

/* 还原临时写值（talked 增删 + stage 回写/删除 + 清标记） */
function mbCEGwylanStageRestoreApply(V) {
	var R = V.mbCE_gwylanStageRestore;
	var talk = mbCEGwylanTalkedArr(V, true);
	(R.added || []).forEach(function (k) { var i = talk.indexOf(k); if (i !== -1) { talk.splice(i, 1); } });
	(R.removed || []).forEach(function (k) { if (talk.indexOf(k) === -1) { talk.push(k); } });
	if (!V.gwylan || typeof V.gwylan !== "object") { V.gwylan = {}; }
	var sk = R.stageKey || "stage";
	if (R.hadStage) { V.gwylan[sk] = R.stage; } else { delete V.gwylan[sk]; }
	delete V.mbCE_gwylanStageRestore;
}
/* 离开 Talk Shop 即还原（进入任意其它段落触发；仍在 Talk Shop 时不还原） */
function mbCEGwylanStageRestoreTick(title) {
	try {
		var V = getV();
		if (!V || !V.mbCE_gwylanStageRestore) { return false; }
		if (String(title || "") === "Gwylan Talk Shop") { return false; }
		mbCEGwylanStageRestoreApply(V);
		return true;
	} catch (e) { return false; }
}

/* v2.3.5：阶段动作留痕键（回退处理器见 07u-gwylan-stage-undo.js） */
var MCE_GWYLAN_RITUAL_SKIP_KEY = "gwylan-ritual-skip";
var MCE_GWYLAN_REQUEST_DONE_KEY = "gwylan-request-done";
var MCE_GWYLAN_HYPNO_SKIP_KEY = "gwylan-hypno-skip";
