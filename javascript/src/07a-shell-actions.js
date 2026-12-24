/* 职责：统一动作 / 事务层 + 按钮层级（2026-12-22 P2）。
   mbCEAction 描述对象：id / label / keywords / run / undo / danger / enabled / tab / onDone。
   页面按钮与命令面板共用同一描述对象与同一执行入口，避免两处接线结果漂移。
   按钮层级：主操作 mce-btn-primary（金色）、次操作 mce-btn-secondary、危险操作 mce-danger。
   仍保持既有「点击即写 + 留痕可回退」口径，不引入预览/待确认条。 */
MB_CSS +=
	".mce-btn.mce-btn-primary{background:var(--mce-accent);color:var(--mce-txt-on-accent);border-color:var(--mce-accent-dark);font-weight:700}" +
	".mce-btn.mce-btn-secondary{background:var(--mce-bg-btn);color:var(--mce-txt-strong)}" +
	".mce-btn.mce-danger{background:var(--mce-red-bg);color:var(--mce-red-soft);border-color:var(--mce-red-bg-b);font-weight:700;box-shadow:inset 3px 0 0 var(--mce-red)}" +
	".mce-btn.mce-danger:hover{background:var(--mce-red-bg-h)}" +
	".mce-danger-note{font-size:var(--mce-fs-xs);color:var(--mce-red-soft);margin:2px 0 6px;line-height:1.4}" ;

/** @type {any} */
var mceActionRegistry = {};
function mbCEActionTier(def) {
	if (def.tier === "primary") { return "primary"; }
	if (def.danger === true) { return "danger"; }
	return "secondary";
}
function mbCEActionNorm(def) {
	var label = String(def.label || def.id);
	return {
		id: def.id,
		label: label,
		keywords: String(def.keywords || ""),
		tab: String(def.tab || ""),
		danger: def.danger === true,
		tier: mbCEActionTier(def),
		ariaLabel: String(def.ariaLabel || label),
		confirmText: String(def.confirmText || ""),
		enabled: typeof def.enabled === "function" ? def.enabled : null,
		run: def.run,
		undo: def.undo || null,
		onDone: typeof def.onDone === "function" ? def.onDone : null
	};
}
function mbCEActionRegister(def) {
	if (!def || !def.id) { return false; }
	if (typeof def.run !== "function") { return false; }
	mceActionRegistry[def.id] = mbCEActionNorm(def);
	return true;
}
function mbCEActionGet(id) {
	return mceActionRegistry[id] || null;
}
function mbCEActionList() {
	return Object.keys(mceActionRegistry).map(function (id) { return mceActionRegistry[id]; });
}
function mbCEActionSearchDefs() {
	return mbCEActionList().map(function (a) {
		return { id: a.id, label: a.label, keywords: a.keywords, danger: a.danger, tab: a.tab };
	});
}
function mbCEActionIsEnabled(def) {
	if (!def) { return false; }
	if (!def.enabled) { return true; }
	try { return !!def.enabled(); } catch (e) { return false; }
}
function mbCEActionResult(def, r) {
	if (!r || typeof r !== "object") { return { ok: true, message: def.label + " 已完成" }; }
	return r;
}
function mbCEActionMessage(def, r) {
	return String(r.message || r.msg || def.label);
}
function mbCEActionRun(id, opts) {
	var def = mbCEActionGet(id);
	if (!def) { return { ok: false, message: "未知动作：" + id }; }
	if (!mbCEActionIsEnabled(def)) { return { ok: false, message: "当前不可用：" + def.label }; }
	var r = mbCEActionResult(def, def.run(opts));
	setStatus(mbCEActionMessage(def, r), r.ok ? MCE_CLS.ok : MCE_CLS.err);
	if (r.ok && def.onDone) {
		try { def.onDone(r); } catch (eDone) { /* 刷新失败不回滚已完成动作，留痕仍可回退 */ }
	}
	return r;
}
function mbCEActionClass(def) {
	if (def.tier === "danger") { return "mce-btn mce-red mce-danger"; }
	if (def.tier === "primary") { return "mce-btn mce-gold mce-btn-primary"; }
	return "mce-btn mce-btn-secondary";
}
function mbCEActionBtn(id, opts) {
	var def = mbCEActionGet(id);
	if (!def) { return null; }
	var label = (opts && opts.label) || def.label;
	var b = el("button", mbCEActionClass(def), label);
	b.type = "button";
	b.setAttribute("data-action-id", def.id);
	b.setAttribute("data-mce-focus-key", "action:" + def.id);
	b.setAttribute("aria-label", def.ariaLabel);
	b.title = def.confirmText || def.label;
	b.disabled = !mbCEActionIsEnabled(def);
	b.addEventListener("click", function () { mbCEActionRun(def.id); });
	return b;
}
function mbCEActionPGAudit(key, label, res) {
	try {
		var V = mbCEPGV();
		if (!V || !res || !res.ok) { return; }
		if (!V.mbCE_wrote || typeof V.mbCE_wrote !== "object") { V.mbCE_wrote = {}; }
		V.mbCE_wrote[key] = { type: "batch", path: "mbCE_playerGame", op: "pg", before: null, after: label, t: Date.now() };
		if (typeof mbCEWroteTrim === "function") { mbCEWroteTrim(V); }
	} catch (e) { /* 审计失败不影响已生效的动作 */ }
}
function mbCEActionPlayerDone() {
	try {
		if (root && root.querySelector('[data-pane="player"].mce-active')) { renderPlayerGame(); }
	} catch (e) { /* 面板未打开时由命令面板触发，无需刷新 */ }
}
function mbCEActionRegisterPlayer() {
	mbCEActionRegister({
		id: "pg.all-on", label: "一键全开", keywords: "玩家 游戏 全开 一键 预设", tab: "player", tier: "primary",
		ariaLabel: "玩家的游戏：一键全开全部能力", confirmText: "全部能力 + 特质被动立即开启；不改变爽玩/原版模式",
		run: function () { var r = mbCEPGAll(true); if (r.ok) { mbCEActionPGAudit("batch:pg-all-on", "玩家游戏：一键全开", r); } return r; },
		onDone: mbCEActionPlayerDone
	});
	mbCEActionRegister({
		id: "pg.all-off", label: "一键全关", keywords: "玩家 游戏 全关 关闭 危险", tab: "player", danger: true,
		ariaLabel: "玩家的游戏：一键全关全部能力（危险操作，立即生效并写入留痕）",
		confirmText: "危险操作：立即关闭全部能力与特质被动，点击即生效并写入留痕，可在统一回退中心审计",
		run: function () { var r = mbCEPGAll(false); if (r.ok) { mbCEActionPGAudit("batch:pg-all-off", "玩家游戏：一键全关", r); } return r; },
		onDone: mbCEActionPlayerDone
	});
	[["full", "全开"], ["library", "图书馆"], ["battle", "战斗"], ["life", "生活"]].forEach(function (p) {
		mbCEActionRegister({
			id: "pg.preset." + p[0], label: "预设：" + p[1], keywords: "玩家 游戏 预设 " + p[0] + " " + p[1], tab: "player",
			ariaLabel: "玩家的游戏：应用预设「" + p[1] + "」", confirmText: "应用预设「" + p[1] + "」，点击立即生效",
			run: function () { return mbCEPGPreset(p[0]); }, onDone: mbCEActionPlayerDone
		});
	});
}
function mbCEActionRegisterPlayerMore() {
	mbCEActionRegister({
		id: "pg.reset", label: "恢复默认", keywords: "玩家 游戏 恢复 默认 重置 全部关闭", tab: "player", danger: true,
		ariaLabel: "玩家的游戏：恢复默认（全部能力关闭，保留特质；危险操作）",
		confirmText: "危险操作：关闭全部能力、被动开、切回爽玩，点击立即生效并写入留痕",
		run: function () { var r = mbCEPGReset(); if (r.ok) { mbCEActionPGAudit("batch:pg-reset", "玩家游戏：恢复默认", r); } return r; },
		onDone: mbCEActionPlayerDone
	});
	mbCEActionRegister({
		id: "pg.passive", label: "切换特质被动", keywords: "玩家 游戏 特质 被动 属性 加成", tab: "player",
		ariaLabel: "玩家的游戏：切换特质被动开关", confirmText: "切换特质被动（全属性 +10%）；点击立即生效",
		run: function () { return mbCEPGSetPassive(!mbCEPGState().passive); }, onDone: mbCEActionPlayerDone
	});
	mbCEActionRegister({
		id: "pg.mode.fun", label: "模式：爽玩", keywords: "玩家 游戏 模式 爽玩 fun", tab: "player",
		ariaLabel: "玩家的游戏：切换到爽玩模式", confirmText: "切到爽玩模式；点击立即生效",
		run: function () { return mbCEPGSetMode("fun"); }, onDone: mbCEActionPlayerDone
	});
	mbCEActionRegister({
		id: "pg.mode.vanilla", label: "模式：原版", keywords: "玩家 游戏 模式 原版 vanilla", tab: "player",
		ariaLabel: "玩家的游戏：切换到原版模式", confirmText: "切到原版模式（运行时钩子暂停）；点击立即生效",
		run: function () { return mbCEPGSetMode("vanilla"); }, onDone: mbCEActionPlayerDone
	});
}
function mbCEActionUndoLatestRun() {
	if (typeof mbCEUndoList !== "function" || typeof mbCEUndoOne !== "function") { return { ok: false, message: "回退中心不可用" }; }
	var list = mbCEUndoList();
	for (var i = 0; i < list.length; i++) {
		if (!mbCEUndoBlocked(list[i].type)) { return mbCEUndoOne(list[i].key); }
	}
	return { ok: false, message: "没有可回退的写入留痕" };
}
function mbCEActionRefreshGlobal() {
	try { if (root && root.querySelector('[data-pane="global"].mce-active')) { renderGlobal(); } } catch (e) { /* 非全局页无需刷新 */ }
}
function mbCEActionRegisterUndo() {
	mbCEActionRegister({
		id: "undo.latest", label: "回退最近一次写入", keywords: "回退 撤销 最近 写入 留痕 undo", tab: "global",
		ariaLabel: "回退最近一次可回退写入", confirmText: "按时间倒序回退最近一条可回退写入（跳过仅审计类型）",
		run: mbCEActionUndoLatestRun, onDone: mbCEActionRefreshGlobal
	});
	mbCEActionRegister({
		id: "undo.all", label: "全部回退", keywords: "回退 全部 撤销 清理 留痕 undo", tab: "global", danger: true,
		ariaLabel: "全部回退可回退写入（危险操作）", confirmText: "危险操作：按时间倒序回退全部可回退留痕，审计类自动跳过",
		run: function () { return mbCEUndoAll(); }, onDone: mbCEActionRefreshGlobal
	});
}
mbCEActionRegisterPlayer();
mbCEActionRegisterPlayerMore();
mbCEActionRegisterUndo();
