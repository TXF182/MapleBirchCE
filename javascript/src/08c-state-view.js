/* 职责：已修改 / 已锁定状态视图（2026-12-22 P1）。
   全局页「回退中心」上方新增分组：非锁定留痕按「已修改」列出，锁定项单独列在「已锁定（单列）」；
   显示中文名、当前值、首次前值、时间；点击跳回原面板并定位高亮。写入后同步刷新、回退后消失。 */
MB_CSS +=
	".mce-state-view{margin:6px 0 4px}" +
	".mce-state-row{display:flex;flex-direction:column;align-items:flex-start;gap:2px;width:100%;text-align:left;border:1px solid var(--mce-border-quiet);background:var(--mce-bg-btn);color:var(--mce-txt);border-radius:var(--mce-radius-sm);padding:6px 8px;margin:3px 0;font:inherit;cursor:pointer}" +
	".mce-state-row:hover{border-color:var(--mce-accent)}" +
	".mce-state-name{font-size:var(--mce-fs-sm);color:var(--mce-txt-bright);font-weight:600}" +
	".mce-state-vals{font-size:var(--mce-fs-xs);color:var(--mce-txt-mid);line-height:1.45;word-break:break-word}" +
	".mce-state-empty{font-size:var(--mce-fs-xs);color:var(--mce-txt-faint);padding:4px 0}" ;

function mbCEStateFmtVal(v) {
	if (v === undefined) { return "（无）"; }
	if (v === null) { return "null"; }
	if (typeof v === "object") {
		try { var s = JSON.stringify(v); return s.length > 48 ? s.slice(0, 48) + "…" : s; } catch (e) { return "对象"; }
	}
	return String(v);
}
function mbCEStateCurrent(V, rec) {
	if (!rec) { return undefined; }
	try {
		if (rec.path && typeof mbCELockRead === "function") {
			var cur = mbCELockRead(V, rec.path);
			if (cur !== undefined) { return cur; }
		}
	} catch (eRead) { /* 路径读失败时退回留痕 after */ }
	return rec.after;
}
function mbCEStateTime(t) {
	try { if (typeof mbCEUndoFmtTime === "function") { return mbCEUndoFmtTime(t); } } catch (eT) { /* 回落 */ }
	return t ? new Date(t).toLocaleTimeString() : "—";
}
var MCE_STATE_TABS = {
	place: "places", world: "scenes", outfit: "outfit", outfitcat: "outfit", outfittype: "outfit",
	native: "stage", vanilla: "stage", set: "stage", clear: "stage", append: "stage", state: "stage"
};
function mbCEStateWhere(rec) {
	var type = String((rec && rec.type) || "");
	if (type === "cheat") { return { tab: (rec && rec.modId === "player-self") ? "char" : "mods" }; }
	return { tab: MCE_STATE_TABS[type] || "global" };
}
function mbCEStateJumpModified(it, rec) {
	var where = mbCEStateWhere(rec);
	var name = "";
	try { name = mbCEUndoItemName(it.key, rec); } catch (eN) { name = ""; }
	if (typeof mbCEQuickJump === "function") { mbCEQuickJump(where.tab, name || it.key); }
}
function mbCEStateFindLockRow(pane, path) {
	var rows = pane ? pane.querySelectorAll("[data-lockpath]") : [];
	for (var i = 0; i < rows.length; i++) {
		if (rows[i].getAttribute("data-lockpath") === path) { return rows[i]; }
	}
	return null;
}
function mbCEStateJumpLock(path) {
	if (!root || !path) { return false; }
	var cur = root.querySelector(".mce-tabs button.mce-active");
	if (!cur || cur.getAttribute("data-tab") !== "global") { switchOuterTab("global"); }
	if (typeof mbCECmdRemember === "function") { mbCECmdRemember("global"); }
	var row = mbCEStateFindLockRow(root.querySelector('[data-pane="global"]'), path);
	if (row && typeof mbCECmdReveal === "function") { return mbCECmdReveal(row); }
	return (typeof mbCECmdRevealText === "function") ? mbCECmdRevealText("global", "数值固定") : false;
}
function mbCEStateMakeRow(kind, key, name, vals, aria, onClick) {
	var b = el("button", "mce-state-row", "");
	b.type = "button";
	b.setAttribute("data-statekind", kind);
	b.setAttribute("data-statekey", key);
	b.setAttribute("aria-label", aria);
	b.appendChild(el("span", "mce-state-name", name));
	b.appendChild(el("span", "mce-state-vals", vals));
	b.addEventListener("click", onClick);
	return b;
}
function mbCEStateFillModified(box, V, list) {
	var wrap = mceNewGroup(box, "已修改", list.length + " 条", false);
	wrap.setAttribute("data-state-modified", "1");
	if (!list.length) { wrap.appendChild(el("div", "mce-state-empty", "暂无已修改记录（写入后即时出现，回退后自动消失）")); return; }
	list.forEach(function (it) {
		var rec = V && V.mbCE_wrote ? V.mbCE_wrote[it.key] : null;
		if (!rec) { return; }
		var name = "";
		try { name = mbCEUndoItemName(it.key, rec) || it.key; } catch (eN) { name = it.key; }
		var vals = "当前 " + mbCEStateFmtVal(mbCEStateCurrent(V, rec)) + " · 首次前值 " + mbCEStateFmtVal(rec.before) + " · " + mbCEStateTime(rec.t || it.t);
		var aria = "已修改：" + name + "，" + vals + "，点击跳回原面板";
		wrap.appendChild(mbCEStateMakeRow("modified", it.key, name, vals, aria, function () { mbCEStateJumpModified(it, rec); }));
	});
}
function mbCEStateLockedList(V) {
	/** @type {any[]} */
	var out = [];
	if (!V || typeof mbCELockListRO !== "function") { return out; }
	var list = mbCELockListRO() || [];
	list.forEach(function (entry) {
		if (!entry || !entry.path) { return; }
		var rec = V.mbCE_wrote ? V.mbCE_wrote["lock:" + entry.path] : null;
		out.push({ path: entry.path, target: entry.target, rec: rec });
	});
	return out;
}
function mbCEStateFillLocked(box, V, list) {
	var wrap = mceNewGroup(box, "已锁定（单列）", list.length + " 条", false);
	wrap.setAttribute("data-state-locked", "1");
	if (!list.length) { wrap.appendChild(el("div", "mce-state-empty", "暂无锁定项")); return; }
	list.forEach(function (entry) {
		var name = entry.path;
		try { name = (typeof mbCELockLabel === "function") ? (mbCELockLabel(entry.path) || entry.path) : entry.path; } catch (eL) { name = entry.path; }
		var cur = undefined;
		try { cur = (typeof mbCELockRead === "function") ? mbCELockRead(V, entry.path) : undefined; } catch (eR) { cur = undefined; }
		var rec = entry.rec;
		var before = rec ? rec.before : undefined;
		var when = rec ? mbCEStateTime(rec.t) : "—";
		var vals = "当前 " + mbCEStateFmtVal(cur) + " · 目标 " + mbCEStateFmtVal(entry.target) + " · 首次前值 " + mbCEStateFmtVal(before) + " · " + when;
		var aria = "已锁定：" + name + "，" + vals + "，点击跳回数值固定";
		wrap.appendChild(mbCEStateMakeRow("locked", entry.path, name, vals, aria, function () { mbCEStateJumpLock(entry.path); }));
	});
}
function mbCEStateViewPaint(box) {
	if (!box) { return; }
	box.textContent = "";
	var V = (typeof getV === "function") ? getV() : null;
	var all = (typeof mbCEUndoList === "function") ? mbCEUndoList() : [];
	var modified = all.filter(function (it) {
		var rec = V && V.mbCE_wrote ? V.mbCE_wrote[it.key] : null;
		return rec && rec.type !== "lock";
	});
	var locked = mbCEStateLockedList(V);
	box.setAttribute("data-modified-count", String(modified.length));
	box.setAttribute("data-locked-count", String(locked.length));
	mbCEStateFillModified(box, V, modified);
	mbCEStateFillLocked(box, V, locked);
}
function mbCEStateViewRender(pane) {
	if (!pane) { return null; }
	var g = mceNewGroup(pane, "已修改 / 已锁定", "写入即时视图 · 点击跳回原面板", true);
	var box = el("div", "mce-state-view");
	box.setAttribute("data-stateview", "1");
	g.appendChild(box);
	mbCEStateViewPaint(box);
	return box;
}
function mbCEStateViewRefresh() {
	if (!root) { return false; }
	var box = root.querySelector("[data-stateview]");
	if (!box) { return false; }
	mbCEStateViewPaint(box);
	return true;
}
