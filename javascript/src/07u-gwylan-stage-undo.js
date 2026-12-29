/* v2.3.5：格威岚阶段动作留痕回退（07m EconUndo 链按 b.kind 分发；键定义在 07u-gwylan-stage.js） */
function mbCEGwylanUndoField(owner, key, val) {
	if (!owner || typeof owner !== "object") { return; }
	if (val === undefined || val === null) { delete owner[key]; } else { owner[key] = val; }
}
/* 回退对象字段：undefined/null 删键，否则深拷贝写回 */
function mbCEGwylanUndoObjField(owner, key, val) {
	if (!owner || typeof owner !== "object") { return; }
	if (val === undefined || val === null) { delete owner[key]; } else { owner[key] = mbCEVanillaClone(val); }
}
function mbCEGwylanRitualUndo(V, b, key) {
	if (!V || !b) { return null; }
	if (b.kind !== MCE_GWYLAN_RITUAL_SKIP_KEY) { return null; }
	var g = V.gwylan;
	if (g && typeof g === "object") {
		if (!g.timer || typeof g.timer !== "object") { g.timer = {}; }
		mbCEGwylanUndoField(g.timer, "ritual", b.ritual);
	}
	if (V.mbCE_wrote) { delete V.mbCE_wrote[key]; }
	return { ok: true, message: "已还原仪式等待" };
}
function mbCEGwylanRequestUndo(V, b, key) {
	if (!V || !b) { return null; }
	if (b.kind !== MCE_GWYLAN_REQUEST_DONE_KEY) { return null; }
	var g = V.gwylan;
	if (g && typeof g === "object") {
		mbCEGwylanUndoField(g, "requestDone", b.requestDone);
		mbCEGwylanUndoField(g, "requestCount", b.requestCount);
		mbCEGwylanUndoObjField(g, "request", b.request);
		mbCEGwylanUndoObjField(g, "requestLast", b.requestLast);
		mbCEGwylanUndoField(g, "requestSeed", b.requestSeed);
		if (b.timer !== undefined) { g.timer = mbCEVanillaClone(b.timer) || {}; }
	}
	mbCEGwylanUndoField(V.daily && V.daily.gwylan, "requestCompleted", b.requestCompleted);
	if (V.mbCE_wrote) { delete V.mbCE_wrote[key]; }
	return { ok: true, message: "已还原格威岚要求完成状态" };
}
function mbCEGwylanHypnoInsightRestore(V, insight) {
	var t = V.hypnosisTimers;
	if (!t || typeof t !== "object" || !t.insight || typeof t.insight !== "object") { return; }
	t.insight.time = insight.time;
	mbCEGwylanUndoField(t.insight, "max", insight.max);
}
function mbCEGwylanHypnoUndo(V, b, key) {
	if (!V || !b) { return null; }
	if (b.kind !== MCE_GWYLAN_HYPNO_SKIP_KEY) { return null; }
	mbCEGwylanUndoField(V.daily && V.daily.gwylan, "hypnosis", b.hypnosis);
	if (b.insight) { mbCEGwylanHypnoInsightRestore(V, b.insight); }
	if (V.mbCE_wrote) { delete V.mbCE_wrote[key]; }
	return { ok: true, message: "已还原催眠冷却" };
}
var MCE_GWYLAN_STAGE_UNDO_REG = /** @type {Object<string, any>} */ (MB_CE_ECON_UNDO);
if (MCE_GWYLAN_STAGE_UNDO_REG) {
	MCE_GWYLAN_STAGE_UNDO_REG[MCE_GWYLAN_RITUAL_SKIP_KEY] = mbCEGwylanRitualUndo;
	MCE_GWYLAN_STAGE_UNDO_REG[MCE_GWYLAN_REQUEST_DONE_KEY] = mbCEGwylanRequestUndo;
	MCE_GWYLAN_STAGE_UNDO_REG[MCE_GWYLAN_HYPNO_SKIP_KEY] = mbCEGwylanHypnoUndo;
}
