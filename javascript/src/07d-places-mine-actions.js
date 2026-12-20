/* 职责：矿场一键前置 / 0.5.12 旧版一键清场（07d-places-mine.js 超 400 行门禁后拆段） */
function mbCEMineStep(p, v, kind, replay) {
	if (kind === "flag") { return mbCEMineFlagWrite(p, !!v, !!replay); }
	if (kind === "prep") { return mbCEMinePrepWrite(p, !!v, !!replay); }
	if (kind === "num") { return mbCEMineNumWrite(p, v, !!replay); }
	return mbCEMineEnumWrite(p, v, !!replay);
}

function mbCEMineTally(state, r) {
	if (r && r.ok) { state.ok++; state.same += Number(mbCEMineNoChange(r)); }
	else { state.fail++; }
}

function mbCEMineOneClick(replay) {
	if (mbCEMineMode() !== "513") { return { ok: false, message: "当前不是 0.5.13 矿场结构" }; }
	var steps = [
		["mine.setup.map", 1, "flag"], ["mine.setup.weapons", 1, "flag"], ["mine.setup.lantern", 1, "flag"],
		["mine.setup.food", 5, "prep"], ["mine.setup.dust", 5, "prep"], ["mine.song", 1, "flag"],
		["mine.job.mining.shackle", 0, "num"], ["mine.bomb.parts", 0, "num"], ["mine.bomb.progress", 10, "num"],
		["mine.distraction.mining", 0, "num"], ["mine.distraction.minecarts", 0, "num"], ["mine.distraction.night", 0, "enum"]
	];
	var state = { ok: 0, same: 0, fail: 0 };
	for (var i = 0; i < steps.length; i++) {
		mbCEMineTally(state, mbCEMineStep(steps[i][0], steps[i][1], steps[i][2], replay));
	}
	return {
		ok: state.fail === 0,
		message: "已写入 " + (state.ok - state.same) + " 项" + (state.same ? "，未变化 " + state.same + " 项" : "") +
			(state.fail ? "，失败 " + state.fail + " 项" : "")
	};
}

function mbCEMineLegacyOneClick(replay) {
	if (mbCEMineMode() !== "512") { return { ok: false, message: "当前不是 0.5.12 旧矿场结构" }; }
	var steps = [["mines_suspicion", 0], ["mines_crystals", 10], ["mines_guards_dig", 20]];
	var state = { ok: 0, same: 0, fail: 0 };
	for (var i = 0; i < steps.length; i++) {
		mbCEMineTally(state, mbCEMineLegacyNumWrite(steps[i][0], steps[i][1], !!replay));
	}
	mbCEMineTally(state, mbCEMineLegacyFlagWrite("mines_entrance_drains", true, !!replay));
	return {
		ok: state.fail === 0,
		message: "已写入 " + (state.ok - state.same) + " 项" + (state.same ? "，未变化 " + state.same + " 项" : "") +
			(state.fail ? "，失败 " + state.fail + " 项" : "")
	};
}

/* 0.5.14：mine.diamond_talk 迁入 Memories.Winter 标记（本段从 mine.js 拆出以守 400 行门禁） */
var MB_CE_MINE_WINTER_DIAMOND_TOKEN = "pcToldWherePurpleDiamondWasFound";
function mbCEMineWinterMem() {
	try {
		if (typeof Memories !== "undefined" && Memories && Memories.Winter) { return Memories.Winter; }
		var w = (typeof window !== "undefined") ? window : null;
		return (w && w.Memories && w.Memories.Winter) ? w.Memories.Winter : null;
	} catch (e) { return null; }
}
function mbCEMineIsDiamondTalk(path) {
	return path === "mine.diamond_talk" && typeof mbCEIs514 === "function" && mbCEIs514();
}
function mbCEMineDiamondRead() {
	var wm = mbCEMineWinterMem();
	return (wm && wm.has(MB_CE_MINE_WINTER_DIAMOND_TOKEN)) ? 1 : 0;
}
function mbCEMineDiamondWrite(path, value, replay) {
	var wm = mbCEMineWinterMem();
	if (!wm) { return { ok: false, message: "Winter 记忆对象不可用" }; }
	var before = wm.has(MB_CE_MINE_WINTER_DIAMOND_TOKEN) ? 1 : 0;
	var after = value ? 1 : 0;
	if (before === after) { return { ok: true, message: "未变化：紫钻石对话 已是" + after }; }
	try {
		if (after) { wm.add(MB_CE_MINE_WINTER_DIAMOND_TOKEN); } else { wm.delete(MB_CE_MINE_WINTER_DIAMOND_TOKEN); }
	} catch (em) { return { ok: false, message: "写入失败：" + mbCEErr(em) }; }
	mbCEMineDiamondStore(path, before, after);
	return { ok: true, message: "已写入 紫钻石对话 = " + after };
}
function mbCEMineDiamondStore(path, before, after) {
	var Vd = getV();
	if (!Vd) { return; }
	if (!Vd.mbCE_wrote || typeof Vd.mbCE_wrote !== "object") { Vd.mbCE_wrote = {}; }
	var prevD = Vd.mbCE_wrote["place:" + path];
	if (!(prevD && "before" in prevD)) { Vd.mbCE_wrote["place:" + path] = { type: "place", path: path, before: before, after: after, t: Date.now() }; }
	if (typeof mbCEWroteTrim === "function") { mbCEWroteTrim(Vd); }
}
function mbCEMineDiamondUndo(path) {
	var V = getV();
	var rec = V && V.mbCE_wrote ? V.mbCE_wrote["place:" + path] : null;
	if (!rec || !("before" in rec)) { return { ok: false, message: "没有可回退的写入记录" }; }
	var wm = mbCEMineWinterMem();
	if (!wm) { return { ok: false, message: "Winter 记忆对象不可用" }; }
	try {
		if (rec.before) { wm.add(MB_CE_MINE_WINTER_DIAMOND_TOKEN); } else { wm.delete(MB_CE_MINE_WINTER_DIAMOND_TOKEN); }
		delete V.mbCE_wrote["place:" + path];
		return { ok: true, message: "已回退 " + mbCEMineLabel(path) };
	} catch (e) { return { ok: false, message: "回退失败：" + mbCEErr(e) }; }
}

