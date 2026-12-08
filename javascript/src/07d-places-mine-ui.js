/* 职责：矿场作弊 UI（数据/写入逻辑在 07d-places-mine.js） */
/* ============================================================
 * 07d-places-mine-ui.js — 地点阶段页尾「矿场」区块渲染
 *
 * 依赖 07d-places-mine.js 的 MB_CE_MINE_* 数据表与 mbCEMine* 写入函数；
 * 本段只做 DOM/交互，不重复定义数据与校验。玩家可见文案不露字段名。
 * ============================================================ */

function mbCEMineDisplay(v) {
	if (v === undefined) { return "未初始化"; }
	if (v === null) { return "空值"; }
	if (typeof v === "object") { return "异常值"; }
	return String(v);
}

function mbCEMineCurrentText(path) {
	return mbCEMineDisplay(mbCEMineReadRaw(path));
}

/* 行内只显示中文名与状态；字段路径留在 data 属性里供测试核对，不进入提示。 */
function mbCEMineTip(it) {
	return (it && it.note) ? String(it.note) : "";
}

function mbCEMineUndoButton(parent, path) {
	try {
		var V = getV();
		if (!(V && V.mbCE_wrote && V.mbCE_wrote["place:" + path])) { return; }
		var un = el("button", "mce-btn mce-red", "回退"); un.type = "button";
		un.addEventListener("click", function () {
			var r = mbCEMineUndo(path);
			renderPlaces(); setStatus(r && r.message ? r.message : "回退失败", r && r.ok ? MCE_CLS.ok : MCE_CLS.err);
		});
		parent.appendChild(un);
	} catch (e) {}
}

function mbCEMineNumRow(parent, it) {
	var cur = mbCEMineReadRaw(it.path);
	var row = el("div", MCE_CLS.row);
	row.setAttribute("data-minekey", it.path);
	var lbl = el("span", MCE_CLS.rowLbl, it.name + "（当前 " + mbCEMineDisplay(cur) + " / " + it.max + "）");
	lbl.title = mbCEMineTip(it);
	row.appendChild(lbl);
	var inp = el("input", MCE_CLS.inp);
	inp.type = "text"; inp.inputmode = "decimal";
	inp.value = (cur === undefined || cur === null || typeof cur === "object") ? "" : String(cur);
	inp.placeholder = "目标值";
	inp.title = mbCEMineTip(it);
	var btn = el("button", MCE_CLS.btn, "写入"); btn.type = "button";
	btn.title = "写入 " + it.name + "（范围 0–" + it.max + "）";
	btn.addEventListener("click", function () {
		var r = mbCEMineNumWrite(it.path, inp.value, false);
		renderPlaces(); setStatus(r && r.message ? r.message : "写入失败", r && r.ok ? MCE_CLS.ok : MCE_CLS.err);
	});
	var maxB = el("button", "mce-btn mce-gold", "拉满"); maxB.type = "button";
	maxB.title = "把 " + it.name + " 置为 " + it.max + "（原版上限）";
	maxB.addEventListener("click", function () {
		var r = mbCEMineNumWrite(it.path, it.max, false);
		renderPlaces(); setStatus(r && r.message ? r.message : "写入失败", r && r.ok ? MCE_CLS.ok : MCE_CLS.err);
	});
	row.appendChild(inp); row.appendChild(btn); row.appendChild(maxB);
	mbCEMineUndoButton(row, it.path);
	parent.appendChild(row);
}

function mbCEMineFlagOn(cur) {
	if (cur === 1) { return true; }
	if (cur === true) { return true; }
	return cur === 5;
}

function mbCEMineFlagText(cur, it, on) {
	var onText = it.onText || "已开启", offText = it.offText || "未开启";
	if (cur === undefined) { return "未初始化"; }
	return on ? onText : offText;
}

function mbCEMineFlagButtonText(on, it) {
	return on ? (it.onBtn || "已开启（点此关闭）") : (it.offBtn || "开启");
}

function mbCEMineFlagRow(parent, it, legacy) {
	var cur = mbCEMineReadRaw(it.path);
	var on = mbCEMineFlagOn(cur);
	var row = el("div", MCE_CLS.row);
	row.setAttribute("data-minekey", it.path);
	var lbl = el("span", MCE_CLS.rowLbl, it.name + "（" + mbCEMineFlagText(cur, it, on) + "）");
	lbl.title = mbCEMineTip(it);
	row.appendChild(lbl);
	var btn = el("button", MCE_CLS.btn + (on ? " mce-gold" : ""), mbCEMineFlagButtonText(on, it));
	btn.type = "button";
	btn.title = mbCEMineTip(it);
	btn.addEventListener("click", function () {
		var r = legacy ? mbCEMineLegacyFlagWrite(it.path, !on, false) : mbCEMineFlagWrite(it.path, !on, false);
		renderPlaces(); setStatus(r && r.message ? r.message : "写入失败", r && r.ok ? MCE_CLS.ok : MCE_CLS.err);
	});
	row.appendChild(btn);
	mbCEMineUndoButton(row, it.path);
	parent.appendChild(row);
}

function mbCEMinePrepRow(parent, it) {
	var cur = mbCEMineReadRaw(it.path);
	var on = (Number(cur) >= it.onVal);
	var row = el("div", MCE_CLS.row);
	row.setAttribute("data-minekey", it.path);
	var lbl = el("span", MCE_CLS.rowLbl, it.name + "（" + (cur === undefined ? "未初始化" : (on ? "已完成" : "未完成")) + "）");
	lbl.title = mbCEMineTip(it);
	row.appendChild(lbl);
	var btn = el("button", MCE_CLS.btn + (on ? " mce-gold" : ""), on ? "已完成（点此清零）" : "完成");
	btn.type = "button";
	btn.title = mbCEMineTip(it);
	btn.addEventListener("click", function () {
		var r = mbCEMinePrepWrite(it.path, !on, false);
		renderPlaces(); setStatus(r && r.message ? r.message : "写入失败", r && r.ok ? MCE_CLS.ok : MCE_CLS.err);
	});
	row.appendChild(btn);
	mbCEMineUndoButton(row, it.path);
	parent.appendChild(row);
}

function mbCEMineEnumRow(parent, it) {
	var cur = mbCEMineReadRaw(it.path);
	var row = el("div", MCE_CLS.row);
	row.setAttribute("data-minekey", it.path);
	var curLabel = (cur === undefined) ? "未初始化" : mbCEMineEnumLabel(it, cur);
	var lbl = el("span", MCE_CLS.rowLbl, it.name + "（当前 " + curLabel + "）");
	lbl.title = mbCEMineTip(it);
	row.appendChild(lbl);
	it.values.forEach(function (v) {
		var on = (cur !== undefined && mbCEMineEnumSame(v.v, cur));
		var b = el("button", MCE_CLS.btn + (on ? " mce-gold" : ""), v.n);
		b.type = "button";
		b.title = mbCEMineTip(it);
		b.addEventListener("click", function () {
			var r = mbCEMineEnumWrite(it.path, v.v, false);
			renderPlaces(); setStatus(r && r.message ? r.message : "写入失败", r && r.ok ? MCE_CLS.ok : MCE_CLS.err);
		});
		row.appendChild(b);
	});
	mbCEMineUndoButton(row, it.path);
	parent.appendChild(row);
}

function renderMine512(pane) {
	var sec = mceNewSec(pane, 4, "矿场（旧版守卫系统）· 0.5.12 兼容",
		"依据：0.5.12.13 原版矿场组件。只有四个旧版矿场字段；0.5.13 的版本升级清理会删除它们。" +
		"进入矿场时原版初始化会把怀疑 / 水晶 / 挖掘重置为 61 / 10 / 0，清场值适合在矿场内写。");
	sec.appendChild(el("div", MCE_CLS.hint, "当前存档：守卫怀疑 " + mbCEMineCurrentText("mines_suspicion") +
		" ｜ 水晶 " + mbCEMineCurrentText("mines_crystals") +
		" ｜ 守卫挖掘 " + mbCEMineCurrentText("mines_guards_dig") +
		" ｜ 排水口 " + (mbCEMineReadRaw("mines_entrance_drains") ? "已发现" : "未发现")));
	var gOne = mceNewGroup(sec, "一键清场", "只写旧矿场四项，不改新版矿场状态");
	var bOne = el("button", "mce-btn mce-gold", "一键：旧矿场清场"); bOne.type = "button";
	bOne.title = "守卫怀疑 0 / 水晶 10 / 挖掘 20 / 排水口 1；进入矿场时原版初始化仍会重置前三项";
	bOne.addEventListener("click", function () {
		var r = mbCEMineLegacyOneClick();
		renderPlaces(); setStatus(r && r.message ? r.message : "写入失败", r && r.ok ? MCE_CLS.ok : MCE_CLS.err);
	});
	gOne.appendChild(bOne);
	var gNum = mceNewGroup(sec, "旧版数值", "只写旧版真实数值；0.5.13 不显示本组");
	MB_CE_MINE_LEGACY_NUMS.forEach(function (it) {
		var cur = mbCEMineReadRaw(it.path);
		var row = el("div", MCE_CLS.row);
		row.setAttribute("data-minekey", it.path);
		var lbl = el("span", MCE_CLS.rowLbl, it.name + "（当前 " + mbCEMineDisplay(cur) + " / " + it.max + "）");
		lbl.title = mbCEMineTip(it);
		row.appendChild(lbl);
		var inp = el("input", MCE_CLS.inp);
		inp.type = "text"; inp.inputmode = "decimal";
		inp.value = (cur === undefined || cur === null || typeof cur === "object") ? "" : String(cur);
		inp.title = mbCEMineTip(it);
		var btn = el("button", MCE_CLS.btn, "写入"); btn.type = "button";
		btn.title = "写入 " + it.name + "（范围 0–" + it.max + "）";
		btn.addEventListener("click", function () {
			var r = mbCEMineLegacyNumWrite(it.path, inp.value, false);
			renderPlaces(); setStatus(r && r.message ? r.message : "写入失败", r && r.ok ? MCE_CLS.ok : MCE_CLS.err);
		});
		var maxB = el("button", "mce-btn mce-gold", "拉满"); maxB.type = "button";
		maxB.title = "把 " + it.name + " 置为 " + it.max;
		maxB.addEventListener("click", function () {
			var r = mbCEMineLegacyNumWrite(it.path, it.max, false);
			renderPlaces(); setStatus(r && r.message ? r.message : "写入失败", r && r.ok ? MCE_CLS.ok : MCE_CLS.err);
		});
		row.appendChild(inp); row.appendChild(btn); row.appendChild(maxB);
		mbCEMineUndoButton(row, it.path);
		gNum.appendChild(row);
	});
	var gFlag = mceNewGroup(sec, "旧版入口", "排水口入口是 0/1 二态");
	MB_CE_MINE_LEGACY_FLAGS.forEach(function (it) { mbCEMineFlagRow(gFlag, it, true); });
}

function mbCEMineShackle(m) {
	return (m.job && m.job.mining) ? m.job.mining.shackle : null;
}

function mbCEMineBombProgress(m) {
	return m.bomb ? m.bomb.progress : null;
}

function mbCEMineTodayCount(m) {
	if (!m.distraction) { return 0; }
	return ["mining", "minecarts", "night"].filter(function (k) { return m.distraction[k] === 0; }).length;
}

function mbCEMineFacilityCount(m) {
	if (!m || !m.setup) { return 0; }
	var n = 0;
	["map", "weapons", "lantern"].forEach(function (k) { if (m.setup[k]) { n++; } });
	if (m.job && m.job.cleaning && m.job.cleaning.chemical === 1) { n++; }
	if (Number(m.setup.food) >= 5) { n++; }
	if (Number(m.setup.dust) >= 5) { n++; }
	return n;
}

function mbCEMineSummary(m) {
	var shackle = mbCEMineShackle(m);
	var bomb = mbCEMineBombProgress(m);
	return "当前：希望 " + (m.hope == null ? "—" : m.hope) + "/50 ｜ 镣铐 " +
		(shackle != null ? shackle : "—") + "/8 ｜ 炸弹 " + (bomb != null ? bomb : "—") +
		"/10 ｜ 今日干扰 " + mbCEMineTodayCount(m) + "/3 ｜ 设施 " + mbCEMineFacilityCount(m) + "/6";
}

function renderMineSec(pane) {
	if (!pane) { return; }
	var mode = mbCEMineMode();
	if (mode === "512") { renderMine512(pane); return; }
	if (mode !== "513") {
		mceNewSec(pane, 4, "矿场 · 版本未识别",
			"未能读取游戏版本，且当前存档没有新版或旧版矿场字段。" +
			"进入一次矿场后再打开本页即可自动识别；0.5.13 与 0.5.12 的矿场字段不同，未识别时不做写入。");
		return;
	}
	var V = getV();
	var m = (V && V.mine && typeof V.mine === "object") ? V.mine : null;
	var sec = mceNewSec(pane, 4, "矿场 · 0.5.13 结构",
		"依据：0.5.13.7 原版矿场组件，按游戏版本号分流。" +
		"只写数值、档位与开关标记；迷宫实例、宝石池队列、工作队列、宝石携带状态不直写。");
	if (!m) {
		sec.appendChild(el("div", MCE_CLS.hint,
			"当前存档还没有新版矿场状态（没进过矿场）：点任一写入会按原版初始化建空壳，已有进度不会被覆盖；" +
			"预览待确认时不会提前建壳。"));
	} else {
		sec.appendChild(el("div", MCE_CLS.hint, mbCEMineSummary(m)));
	}

	var gCore = mceNewGroup(sec, "状态与工作", "原版取值域；拉满按钮按上限写");
	MB_CE_MINE_NUMS.filter(function (x) { return x.group === "core"; }).forEach(function (it) { mbCEMineNumRow(gCore, it); });
	MB_CE_MINE_ENUMS.filter(function (x) { return x.group === "core"; }).forEach(function (it) { mbCEMineEnumRow(gCore, it); });

	var gCave = mceNewGroup(sec, "惩罚洞穴", "只在惩罚洞穴事件里生效；达到 11 直接到终点");
	MB_CE_MINE_NUMS.filter(function (x) { return x.group === "cave"; }).forEach(function (it) { mbCEMineNumRow(gCave, it); });

	var gOne = mceNewGroup(sec, "越狱前置（一键）", "只写 12 项设施 / 镣铐 / 炸弹 / 干扰；不写越狱标记，也不跳结局");
	gOne.appendChild(el("div", MCE_CLS.hint,
		"目标：地图 / 武器 / 提灯 / 食物下毒 / 尘土 / 奴隶之歌；镣铐 0、炸弹零件 0、炸弹进度 10、三处干扰今天。"));
	var bOne = el("button", "mce-btn mce-gold", "一键：越狱前置"); bOne.type = "button";
	bOne.title = "写入 12 项；不写再入 / 贝利问话 / 越狱标记 / 紫钻石，不代发成就";
	bOne.addEventListener("click", function () {
		var r = mbCEMineOneClick();
		renderPlaces(); setStatus(r && r.message ? r.message : "写入失败", r && r.ok ? MCE_CLS.ok : MCE_CLS.err);
	});
	gOne.appendChild(bOne);

	var gFac = mceNewGroup(sec, "越狱设施", "地图 / 武器 / 提灯 / 化学药剂 + 食物与尘土两个 5 天档");
	MB_CE_MINE_FLAGS.filter(function (x) { return x.group === "facility"; }).forEach(function (it) { mbCEMineFlagRow(gFac, it, false); });
	MB_CE_MINE_PREPS.forEach(function (it) { mbCEMinePrepRow(gFac, it); });

	var gStory = mceNewGroup(sec, "剧情标记", "按入场 → 隧道 → 起义 → 生产 / 博物馆排列；只写标记，不代发成就或奖励");
	MB_CE_MINE_FLAGS.filter(function (x) { return x.group === "story"; }).forEach(function (it) { mbCEMineFlagRow(gStory, it, false); });

	var gFav = mceNewGroup(sec, "好感与干扰", "好感解锁「请求制造干扰」；干扰 0 计入起义当天三处干扰");
	MB_CE_MINE_FLAGS.filter(function (x) { return x.group === "favor"; }).forEach(function (it) { mbCEMineFlagRow(gFav, it, false); });
	MB_CE_MINE_ENUMS.filter(function (x) { return x.group === "favor"; }).forEach(function (it) { mbCEMineEnumRow(gFav, it); });
	MB_CE_MINE_NUMS.filter(function (x) { return x.group === "distract"; }).forEach(function (it) { mbCEMineNumRow(gFav, it); });
	MB_CE_MINE_ENUMS.filter(function (x) { return x.group === "distract"; }).forEach(function (it) { mbCEMineEnumRow(gFav, it); });

	var gT = mceNewGroup(sec, "不可直写（队列 / 迷宫实例 / 携带状态）",
		"保留给原版事件；直写会破坏事件或只改文本", true);
	MB_CE_MINE_BLOCKED.forEach(function (b) {
		gT.appendChild(el("div", MCE_CLS.hint, "• " + b.name + " — " + b.why));
	});
}
