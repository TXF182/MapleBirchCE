/* 职责：矿场一键前置 / 0.5.12 旧版一键清场（07d-places-mine.js 超 400 行门禁后拆段） */
function mbCEMineStep(p, v, kind, replay) {
	if (kind === "flag") { return mbCEMineFlagWrite(p, !!v, !!replay); }
	if (kind === "prep") { return mbCEMinePrepWrite(p, !!v, !!replay); }
	if (kind === "num") { return mbCEMineNumWrite(p, v, !!replay); }
	return mbCEMineEnumWrite(p, v, !!replay);
}

function mbCEMineTally(state, r) {
	if (r && r.pending) { state.pending++; }
	else if (r && r.ok) { state.ok++; state.same += Number(mbCEMineNoChange(r)); }
	else { state.fail++; }
}

function mbCEMineBatchGate(path, afterText, message, run) {
	if (typeof mbCEPreviewGate !== "function" || typeof mbCEPreviewEnabled !== "function" || !mbCEPreviewEnabled()) { return null; }
	if (typeof mbCEPreviewCount === "function" && mbCEPreviewCount() >= 8) {
		return { ok: false, message: "待确认写入已满 8 项，请先确认或取消后再一键" };
	}
	if (!mbCEPreviewGate(path, "未执行", afterText, run)) { return null; }
	return { ok: false, pending: true, message: message };
}

function mbCEMineOneClick(replay) {
	if (mbCEMineMode() !== "513") { return { ok: false, message: "当前不是 0.5.13 矿场结构" }; }
	/* 12 项若逐项入预览队列会超过队列上限（8），这里合成一笔批次确认。 */
	if (!replay) {
		var batch = mbCEMineBatchGate("mine.oneclick", "写入 12 项", "待确认写入：越狱前置 12 项",
			function () { return mbCEMineOneClick(true); });
		if (batch) { return batch; }
	}
	var steps = [
		["mine.setup.map", 1, "flag"], ["mine.setup.weapons", 1, "flag"], ["mine.setup.lantern", 1, "flag"],
		["mine.setup.food", 5, "prep"], ["mine.setup.dust", 5, "prep"], ["mine.song", 1, "flag"],
		["mine.job.mining.shackle", 0, "num"], ["mine.bomb.parts", 0, "num"], ["mine.bomb.progress", 10, "num"],
		["mine.distraction.mining", 0, "num"], ["mine.distraction.minecarts", 0, "num"], ["mine.distraction.night", 0, "enum"]
	];
	var state = { ok: 0, same: 0, pending: 0, fail: 0 };
	for (var i = 0; i < steps.length; i++) {
		mbCEMineTally(state, mbCEMineStep(steps[i][0], steps[i][1], steps[i][2], replay));
	}
	return {
		ok: state.fail === 0 && state.pending === 0,
		message: "已写入 " + (state.ok - state.same) + " 项" + (state.same ? "，未变化 " + state.same + " 项" : "") +
			(state.pending ? "，待确认 " + state.pending + " 项" : "") +
			(state.fail ? "，失败 " + state.fail + " 项" : "")
	};
}

function mbCEMineLegacyOneClick(replay) {
	if (mbCEMineMode() !== "512") { return { ok: false, message: "当前不是 0.5.12 旧矿场结构" }; }
	if (!replay) {
		var batch = mbCEMineBatchGate("mine.legacy.oneclick", "写入 4 项", "待确认写入：旧矿场清场 4 项",
			function () { return mbCEMineLegacyOneClick(true); });
		if (batch) { return batch; }
	}
	var steps = [["mines_suspicion", 0], ["mines_crystals", 10], ["mines_guards_dig", 20]];
	var state = { ok: 0, same: 0, pending: 0, fail: 0 };
	for (var i = 0; i < steps.length; i++) {
		mbCEMineTally(state, mbCEMineLegacyNumWrite(steps[i][0], steps[i][1], !!replay));
	}
	mbCEMineTally(state, mbCEMineLegacyFlagWrite("mines_entrance_drains", true, !!replay));
	return {
		ok: state.fail === 0 && state.pending === 0,
		message: "已写入 " + (state.ok - state.same) + " 项" + (state.same ? "，未变化 " + state.same + " 项" : "") +
			(state.pending ? "，待确认 " + state.pending + " 项" : "") +
			(state.fail ? "，失败 " + state.fail + " 项" : "")
	};
}

