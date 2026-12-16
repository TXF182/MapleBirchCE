/* 职责：矿场作弊（0.5.13 $mine 新结构 + 0.5.12 $mines_* 旧结构） */
/* ============================================================
 * 07d-places-mine.js — 地点阶段页尾「矿场」区块
 *
 * 原版取证（0.5.13.7 passages.json，16,455 段全量扫描）：
 *   Widgets Mines 初始化 $mine：
 *     hope:0 / bomb:{parts:0} / job:{list:[], mining:{shackle:8}, cleaning:{}}
 *     favor:{} / favor.job:{} / distraction:{} / setup:{} / tunnel:{} / gemPool:[]
 *   · mine_init 的 job.list 初值为空；mine_job 在空时补 ["mining","minecarts","cleaning"]，
 *     job.current 由 pluck() 产生，属于队列，不能直写。
 *   · $mine.hope 由 Math.clamp(...,0,50) 限制。
 *   · job.mining.shackle 初始/重置 8；Mine Job Mining 每次 -1，0 时下一次事件挣脱。
 *   · bomb.parts 原版无硬上限；Bomb Work 每次 -1，progress 每次 +1；progress ≥10 完成。
 *   · tunnel.collapse：Mine 按 lte 10 走塌方，>10 走积水隧道；Mine Clear 累加。
 *   · distraction.mining/minecarts：0-4 为天数；0 计入 mine_distract_check。
 *   · distraction.night：0-4 或 "inprogress"/"complete"。
 *   · setup.food / setup.dust：原版完成值均为 5，不是布尔 1。
 *   · job.cleaning.chemical：0/1；配合 setup.food=5 完成下毒线。
 *   · 剧情标记：intro / song / freed / bailey / birth / diamond_talk / tunnel.intro / tunnel.diamond。
 *   · 瞬时/类实例：maze 是 MineMaze 类实例（有方法），gemPool / job.list 是队列；
 *     heldGem 是宝石携带态字符串，只影响文本，不会发宝石/黑钱；这些字段只说明、不提供输入。
 *
 * 0.5.12.13：没有 $mine 对象，只有 $mines_suspicion / $mines_crystals /
 *   $mines_guards_dig / $mines_entrance_drains 四个旧字段；0.5.13 的
 *   variablesVersionUpdate 会 unset 它们。本段按 StartConfig.version_numeric 分流，
 *   0.5.12 只显示旧字段，0.5.13 只显示新结构，避免把 $mine 壳建进旧版存档。
 * ============================================================ */

var MB_CE_MINE_NUMS = [
	{ path: "mine.hope", name: "希望值", group: "core", max: 50, note: "0–50：原版上限 50；达到 20 会触发奴隶之歌" },
	{ path: "mine.tunnel.collapse", name: "矿道塌方进度", group: "core", max: 11, note: "0–10 为塌方；11 进入积水隧道（原版按不超过 10 判定）" },
	{ path: "mine.job.mining.shackle", name: "镣铐强度", group: "core", max: 8, note: "0–8：原版初始 8；为 0 时下一次采矿事件可直接挣脱" },
	{ path: "mine.bomb.parts", name: "炸弹零件", group: "core", max: 10, note: "原版无硬上限；每次炸弹作业消耗 1，10 个足够做满炸弹" },
	{ path: "mine.bomb.progress", name: "炸弹进度", group: "core", max: 10, note: "0–10：达到 10 即炸弹完成，可在起义大门使用" },
	{ path: "mine.creature", name: "惩罚洞穴计数", group: "cave", max: 11, note: "只用于惩罚洞穴事件；达到 11 直接到终点，完成时原版会清除该字段；平时写入不生效" },
	{ path: "mine.distraction.mining", name: "采矿干扰", group: "distract", max: 4, note: "0=今天，1=明天…4=四天后；0 计入起义干扰数" },
	{ path: "mine.distraction.minecarts", name: "推车干扰", group: "distract", max: 4, note: "0=今天，1=明天…4=四天后；0 计入起义干扰数" }
];
var MB_CE_MINE_FLAGS = [
	{ path: "mine.setup.map", name: "矿区地图", group: "facility", note: "解锁越狱路线判定（起义跟进的地图分支）" },
	{ path: "mine.setup.weapons", name: "武器破坏", group: "facility", note: "起义时解锁「上前一步」等主动选项" },
	{ path: "mine.setup.lantern", name: "提灯", group: "facility", note: "迷宫照明；原版由惩罚洞穴终点设置" },
	{ path: "mine.job.cleaning.chemical", name: "化学药剂", group: "facility", note: "清洁工作时可对守卫的汤下毒；配合食物下毒 5 天档" },
	{ path: "mine.intro", name: "矿场再入", group: "story", note: "解锁巴布街矿场入口；原版由矿场再入事件设置，通常还需要贝利问话标记" },
	{ path: "mine.bailey", name: "贝利问话已看", group: "story", note: "孤儿院贝利问话已看；与矿场再入一起构成入口前置" },
	{ path: "mine.tunnel.intro", name: "塌方隧道已发现", group: "story", note: "解锁矿场页的塌方隧道 / 积水隧道；原版由塌方隧道开场设置" },
	{ path: "mine.song", name: "奴隶之歌", group: "story", note: "高希望采矿事件设置；起义胜利时防身后奴隶偷袭" },
	{ path: "mine.freed", name: "已越狱", group: "story", onText: "已越狱", offText: "未越狱", onBtn: "已越狱（点此清除）", offBtn: "设为已越狱", note: "只写起义胜利标记；不代发成就，也不直接跳完整结局" },
	{ path: "mine.birth", name: "矿场生产", group: "story", note: "只写「已发生」标记，不伪造怀孕；用于矿场分娩文本" },
	{ path: "mine.diamond_talk", name: "紫钻石对话", group: "story", note: "博物馆温特的紫钻石对话分支；原版由博物馆紫钻石事件设置" },
	{ path: "mine.tunnel.diamond", name: "紫钻石已取得", group: "story", note: "只写标记，不发博物馆状态和 £5000；正常取得走紫钻石取得事件" },
	{ path: "mine.favor.mining", name: "矿工好感", group: "favor", note: "采矿工作可请求「制造干扰」" },
	{ path: "mine.favor.minecarts", name: "推车好感", group: "favor", note: "推车工作可请求「制造干扰」" },
	{ path: "mine.favor.night", name: "夜间任务完成", group: "favor", note: "解锁夜间「请求制造干扰」；原版完成任务后置 1" }
];
var MB_CE_MINE_PREPS = [
	{ path: "mine.setup.food", name: "守卫食物下毒", group: "facility", onVal: 5, note: "原版完成值 5（守卫食物被毁 5 天）；0=未发生" },
	{ path: "mine.setup.dust", name: "推车尘土", group: "facility", onVal: 5, note: "原版完成值 5；大于 0 即解锁迷宫尘土" }
];
var MB_CE_MINE_ENUMS = [
	{ path: "mine.job.current", name: "当前工作", group: "core", values: [
		{ v: "mining", n: "采矿" }, { v: "minecarts", n: "推车" }, { v: "cleaning", n: "清洁" }
	], note: "下一次工作分线；不要在事件进行中改，避免当前事件文案与分线不一致" },
	{ path: "mine.favor.job.night", name: "夜间任务类型", group: "favor", values: [
		{ v: "gem", n: "宝石" }, { v: "note", n: "纸条" }, { v: "firework", n: "烟花" }
	], note: "只在对应工作分线出现任务；不是直接完成，配合夜间任务未完成状态" },
	{ path: "mine.distraction.night", name: "夜间干扰", group: "distract", values: [
		{ v: 0, n: "今天" }, { v: 1, n: "明天" }, { v: 2, n: "两天后" }, { v: 3, n: "三天后" }, { v: 4, n: "四天后" },
		{ v: "complete", n: "已完成" }, { v: "inprogress", n: "进行中" }
	], note: "0–4 为排期；已完成是原版完成态；进行中是任务已开始、尚未结算的中间态；0 计入起义干扰数" }
];
var MB_CE_MINE_LEGACY_NUMS = [
	{ path: "mines_suspicion", name: "守卫怀疑", max: 100, note: "0–100：为 0 时守卫基本无视你；旧版矿场组件初始 61" },
	{ path: "mines_crystals", name: "水晶数量", max: 10, note: "0–10：旧版采矿产出与难度；0.5.13 已废弃" },
	{ path: "mines_guards_dig", name: "守卫挖掘进度", max: 20, note: "0–20：达到 20 触发守卫挖通出口；0.5.13 已废弃" }
];
var MB_CE_MINE_LEGACY_FLAGS = [
	{ path: "mines_entrance_drains", name: "排水口入口", note: "0/1：旧版排水口入口已发现；0.5.13 已废弃" }
];

var MB_CE_MINE_BLOCKED = [
	{ path: "mine.maze", name: "矿场迷宫实例", why: "类实例带方法，直写会破坏迷宫事件" },
	{ path: "mine.gemPool", name: "宝石池队列", why: "宝石抽取队列，直写会打乱检查顺序" },
	{ path: "mine.job.list", name: "工作队列", why: "工作分线队列，直写会打乱下一次分配" },
	{ path: "mine.heldGem", name: "宝石携带状态", why: "只影响文本的携带状态，直写不会发宝石或黑钱" }
];

function mbCEMineParseVersion(text) {
	var p = String(text).replace(/[^0-9.]/g, "").split(".");
	return (Number(p[0]) || 0) * 1000000 + (Number(p[1]) || 0) * 10000 +
		(Number(p[2]) || 0) * 100 + (Number(p[3]) || 0);
}

function mbCEMineVersionInfo() {
	try {
		var w = (typeof window !== "undefined") ? window : null;
		var sc = w && w.StartConfig ? w.StartConfig : null;
		if (!sc) { return { text: "", num: 0 }; }
		var text = String(sc.version || "");
		var num = Number(sc.version_numeric);
		if (!isFinite(num) && text) { num = mbCEMineParseVersion(text); }
		return { text: text, num: isFinite(num) ? num : 0 };
	} catch (e) { return { text: "", num: 0 }; }
}

function mbCEMineLegacyProbe(V) {
	if (V.mines_suspicion !== undefined) { return true; }
	if (V.mines_crystals !== undefined) { return true; }
	if (V.mines_guards_dig !== undefined) { return true; }
	return V.mines_entrance_drains !== undefined;
}

function mbCEMineMode() {
	var V = getV();
	if (!V) { return "unknown"; }
	/* StartConfig 是权威版本源；先判版本，避免 0.5.12 存档里恰好有第三方 $mine 时误判 */
	var info = mbCEMineVersionInfo();
	if (info.num) { return info.num >= 51300 ? "513" : "512"; }
	if (V.mine && typeof V.mine === "object" && !Array.isArray(V.mine)) { return "513"; }
	return mbCEMineLegacyProbe(V) ? "512" : "unknown";
}

function mbCEMineNewShell() {
	return {
		hope: 0,
		bomb: { parts: 0 },
		job: { list: [], mining: { shackle: 8 }, cleaning: {} },
		favor: { job: {} },
		distraction: {},
		setup: {},
		tunnel: {},
		gemPool: []
	};
}

function mbCEMineBadObj(v) {
	return !v || typeof v !== "object" || Array.isArray(v);
}

function mbCEMineAnyBad(list) {
	for (var i = 0; i < list.length; i++) { if (mbCEMineBadObj(list[i])) { return true; } }
	return false;
}

/* 建壳或修复异常壳时才补 mine_init 副作用；健康壳的日常写入不重复消费 foundMineGem */
function mbCEMineNeedsInit(m) {
	if (mbCEMineBadObj(m)) { return true; }
	if (mbCEMineAnyBad([m.bomb, m.job, m.favor, m.distraction, m.setup, m.tunnel])) { return true; }
	if (!Array.isArray(m.job.list) || !Array.isArray(m.gemPool)) { return true; }
	return mbCEMineAnyBad([m.job.mining, m.job.cleaning, m.favor.job]);
}

function mbCEMineObj(m, key, def) {
	if (mbCEMineBadObj(m[key])) { m[key] = def; }
	return m[key];
}

function mbCEMineNormalize(m) {
	mbCEMineObj(m, "bomb", { parts: 0 });
	var job = mbCEMineObj(m, "job", { list: [], mining: { shackle: 8 }, cleaning: {} });
	mbCEMineObj(m, "favor", { job: {} });
	mbCEMineObj(m, "distraction", {});
	mbCEMineObj(m, "setup", {});
	mbCEMineObj(m, "tunnel", {});
	if (!Array.isArray(m.gemPool)) { m.gemPool = []; }
	if (!Array.isArray(job.list)) { job.list = []; }
	if (mbCEMineBadObj(job.mining)) { job.mining = { shackle: 8 }; }
	if (mbCEMineBadObj(job.cleaning)) { job.cleaning = {}; }
	if (mbCEMineBadObj(m.favor.job)) { m.favor.job = {}; }
	if (m.hope == null) { m.hope = 0; }
	if (m.bomb.parts == null) { m.bomb.parts = 0; }
	if (m.job.mining.shackle == null) { m.job.mining.shackle = 8; }
	return m;
}

/* 0.5.13 建壳：只补 Widgets Mines 的稳定字段，不碰 maze / heldGem / job.list 当前内容 */
function mbCEMineEnsure() {
	if (mbCEMineMode() !== "513") { return null; }
	var V = getV();
	if (!V || typeof V !== "object") { return null; }
	var needsInit = mbCEMineNeedsInit(V.mine);
	if (mbCEMineBadObj(V.mine)) { V.mine = mbCEMineNewShell(); }
	var m = mbCEMineNormalize(V.mine);
	/* 只在建壳/修复异常壳时对齐 mine_init 的两项副作用，健康壳的日常写入不重复消费 */
	if (needsInit) {
		try {
			if (V.prof && V.prof.pickaxe === undefined) { V.prof.pickaxe = 0; }
			if (V.foundMineGem) { delete V.foundMineGem; m.heldGem = "small gem"; }
		} catch (e) {}
	}
	return m;
}

function mbCEMineFind(list, path) {
	for (var i = 0; i < list.length; i++) { if (list[i].path === path) { return list[i]; } }
	return null;
}

function mbCEMineLabel(path) {
	var all = [MB_CE_MINE_NUMS, MB_CE_MINE_FLAGS, MB_CE_MINE_PREPS, MB_CE_MINE_ENUMS, MB_CE_MINE_LEGACY_NUMS, MB_CE_MINE_LEGACY_FLAGS];
	for (var i = 0; i < all.length; i++) {
		var it = mbCEMineFind(all[i], path);
		if (it) { return it.name; }
	}
	return "该字段";
}

function mbCEMineReadRaw(path) {
	try {
		if (mbCEMineIsDiamondTalk(path)) { return mbCEMineDiamondRead(); }
		var V = getV();
		var parts = String(path || "").split(".");
		var cur = V;
		for (var i = 0; i < parts.length; i++) {
			if (cur == null) { return undefined; }
			cur = cur[parts[i]];
		}
		return cur;
	} catch (e) { return undefined; }
}

function mbCEMineBlocked(path) {
	for (var i = 0; i < MB_CE_MINE_BLOCKED.length; i++) {
		var b = MB_CE_MINE_BLOCKED[i];
		if (path === b.path || String(path).indexOf(b.path + ".") === 0) { return b; }
	}
	return null;
}

function mbCEMineFmt(v) {
	if (typeof v === "string") { return v; }
	if (v === undefined) { return "（无）"; }
	try { return JSON.stringify(v); } catch (e) { return String(v); }
}

/* 原版写入器在“值本来就等于目标值”时返回 ok=true + “值未变化”；
   这里统一改成中文“未变化”，不要伪装成刚写入。 */
function mbCEMineNoChange(r) {
	return !!(r && r.ok && !r.pending && /值未变化|未变化/.test(String(r.message || "")));
}
function mbCEMineDone(name, value, r) {
	if (mbCEMineNoChange(r)) {
		return "未变化：" + name + " 已是" + (value === "（无）" ? "（无）" : "目标值");
	}
	return "已写入 " + name + " = " + value;
}

function mbCEMineSameValue(path, final) {
	var now = mbCEMineReadRaw(path);
	return now !== undefined && now !== null && Number(now) === final;
}

/* 预览门控前置：先按当前值入队，确认后才建壳/写入；取消预览时存档保持不变。 */
function mbCEMineGate(path, value, replay, run) {
	if (replay || typeof mbCEPreviewGate !== "function") { return false; }
	return mbCEPreviewGate(path, mbCEMineReadRaw(path), value, run);
}

function mbCEMineFriendly(r, path, value) {
	if (!r || typeof r !== "object") { return r; }
	if (r.pending) { r.message = "待确认写入：" + mbCEMineLabel(path); return r; }
	if (r.ok) { r.message = mbCEMineDone(mbCEMineLabel(path), mbCEMineFmt(value), r); }
	return r;
}

/* 原样写入：字符串/数字/枚举/开关都走这里；先拒绝瞬时字段 */
function mbCEMineRawWrite(path, value, replay) {
	try {
		var blocked = mbCEMineBlocked(path);
		if (blocked) { return { ok: false, message: "不可直写：" + blocked.name + "（" + blocked.why + "）" }; }
		if (mbCEMineMode() !== "513") { return { ok: false, message: "当前不是 0.5.13 矿场结构，不能写 $mine" }; }
		if (mbCEMineIsDiamondTalk(path)) { return mbCEMineDiamondWrite(path, value, replay); }
		if (mbCEMineGate(path, value, replay, function () { return mbCEMineRawWrite(path, value, true); })) {
			return { ok: false, pending: true, message: "待确认写入：" + mbCEMineLabel(path) };
		}
		if (!mbCEMineEnsure()) { return { ok: false, message: "存档变量不可用" }; }
		var r = mbCEPlaceWriteRaw(path, value, !!replay);
		return mbCEMineFriendly(r, path, value);
	} catch (e) { return { ok: false, message: "操作异常：" + mbCEErr(e) }; }
}

function mbCEMineNumResult(r, it) {
	if (r && r.pending) { r.message = "待确认写入：" + it.name; return r; }
	if (r && r.ok) { r.message = mbCEMineDone(it.name, r.after, r); }
	return r;
}

function mbCEMineNumWrite(path, value, replay) {
	try {
		var it = mbCEMineFind(MB_CE_MINE_NUMS, path);
		if (!it) { return { ok: false, message: "未知矿场数值字段" }; }
		if (mbCEMineMode() !== "513") { return { ok: false, message: "当前不是 0.5.13 矿场结构" }; }
		var final = Math.max(0, Math.min(it.max, Math.round(Number(value) || 0)));
		if (mbCEMineSameValue(path, final)) {
			return { ok: true, message: "未变化：" + it.name + " 已是目标值" };
		}
		if (mbCEMineGate(path, final, replay, function () { return mbCEMineNumWrite(path, final, true); })) {
			return { ok: false, pending: true, message: "待确认写入：" + it.name };
		}
		if (!mbCEMineEnsure()) { return { ok: false, message: "存档变量不可用" }; }
		return mbCEMineNumResult(placeStageWrite(path, final, 0, it.max, !!replay), it);
	} catch (e) { return { ok: false, message: "操作异常：" + mbCEErr(e) }; }
}

function mbCEMineFlagWrite(path, on, replay) {
	var it = mbCEMineFind(MB_CE_MINE_FLAGS, path);
	if (!it) { return { ok: false, message: "未知矿场开关字段" }; }
	var r = mbCEMineRawWrite(path, on ? 1 : 0, replay);
	if (r && r.pending) { r.message = "待确认写入：" + it.name; return r; }
	if (r && r.ok) { r.message = mbCEMineDone(it.name, on ? 1 : 0, r); }
	return r;
}

function mbCEMinePrepWrite(path, on, replay) {
	var it = mbCEMineFind(MB_CE_MINE_PREPS, path);
	if (!it) { return { ok: false, message: "未知矿场准备字段" }; }
	var r = mbCEMineRawWrite(path, on ? it.onVal : 0, replay);
	if (r && r.ok && !r.pending) { r.message = mbCEMineDone(it.name, on ? it.onVal : 0, r); }
	return r;
}

function mbCEMineEnumSame(a, b) {
	if (typeof a === "number" || typeof b === "number") { return Number(a) === Number(b); }
	return String(a) === String(b);
}

function mbCEMineEnumLabel(it, value) {
	if (value === "inprogress") { return "进行中"; }
	for (var i = 0; i < it.values.length; i++) {
		if (mbCEMineEnumSame(it.values[i].v, value)) { return it.values[i].n; }
	}
	/* 存档里出现原版之外的档位时，界面只报「未知档位」，不把英文键名露给玩家。 */
	return "未知档位";
}

function mbCEMineEnumWrite(path, value, replay) {
	var it = mbCEMineFind(MB_CE_MINE_ENUMS, path);
	if (!it) { return { ok: false, message: "未知矿场枚举字段" }; }
	var valid = false;
	var chosen;
	for (var i = 0; i < it.values.length; i++) {
		if (mbCEMineEnumSame(it.values[i].v, value)) { valid = true; chosen = it.values[i].v; break; }
	}
	if (!valid) { return { ok: false, message: "非法档位（未写入）" }; }
	var r = mbCEMineRawWrite(path, chosen, replay);
	if (r && r.ok && !r.pending) { r.message = mbCEMineDone(it.name, mbCEMineEnumLabel(it, chosen), r); }
	return r;
}

function mbCEMineUndo(path) {
	if (mbCEMineIsDiamondTalk(path)) { return mbCEMineDiamondUndo(path); }
	var r = placeStageUndo(path);
	if (r && r.ok) { r.message = "已回退 " + mbCEMineLabel(path); }
	return r;
}

function mbCEMineLegacyNumWrite(path, value, replay) {
	var it = mbCEMineFind(MB_CE_MINE_LEGACY_NUMS, path);
	if (!it) { return { ok: false, message: "未知旧版矿场数值字段" }; }
	if (mbCEMineMode() !== "512") { return { ok: false, message: "当前不是 0.5.12 旧矿场结构" }; }
	var final = Math.max(0, Math.min(it.max, Math.round(Number(value) || 0)));
	if (mbCEMineSameValue(path, final)) {
		return { ok: true, message: "未变化：" + it.name + " 已是目标值" };
	}
	var r = placeStageWrite(path, final, 0, it.max, !!replay);
	if (r && r.pending) { r.message = "待确认写入：" + it.name; return r; }
	if (r && r.ok) { r.message = mbCEMineDone(it.name, r.after, r); }
	return r;
}

function mbCEMineLegacyFlagWrite(path, on, replay) {
	var it = mbCEMineFind(MB_CE_MINE_LEGACY_FLAGS, path);
	if (!it) { return { ok: false, message: "未知旧版矿场开关字段" }; }
	if (mbCEMineMode() !== "512") { return { ok: false, message: "当前不是 0.5.12 旧矿场结构" }; }
	var r = mbCEPlaceWriteRaw(path, on ? 1 : 0, !!replay);
	if (r && r.pending) { r.message = "待确认写入：" + it.name; return r; }
	if (r && r.ok) { r.message = mbCEMineDone(it.name, on ? 1 : 0, r); }
	return r;
}

/* 一键前置 / 旧版一键清场：07d-places-mine2.js（本段超 400 行后拆出） */
