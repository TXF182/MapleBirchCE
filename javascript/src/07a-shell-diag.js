/* 职责：状态条诊断中心（2026-12-22 P1）。
   状态条可点开：展示健康状态、最近写入、留痕数、锁定数、运行时/内部错误数、框架 API 状态；
   提供「打开错误箱」与「诊断命令」入口。状态口径：错误优先 → 已写入 → 正常。 */
MB_CSS +=
	".mce-status{cursor:pointer}" +
	".mce-status[data-health=\"error\"]{color:var(--mce-red-soft)}" +
	".mce-diag{display:none;flex:none;border-top:1px solid var(--mce-border-ctl);border-bottom:1px solid var(--mce-border-quiet);background:var(--mce-bg-base);padding:8px 10px;max-height:42%;overflow-y:auto;overscroll-behavior:contain}" +
	".mce-diag.mce-on{display:block}" +
	".mce-diag-head{font-weight:700;color:var(--mce-txt-bright);margin-bottom:4px}" +
	".mce-diag[data-health=\"error\"] .mce-diag-head{color:var(--mce-red-soft)}" +
	".mce-diag-row{display:flex;gap:6px;font-size:var(--mce-fs-sm);color:var(--mce-txt-mid);padding:2px 0;line-height:1.45}" +
	".mce-diag-k{flex:none;min-width:72px;color:var(--mce-txt-faint)}" +
	".mce-diag-v{flex:1;min-width:0;word-break:break-word}" +
	".mce-diag-actions{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}" ;

/** @type {any} */
var mceDiagState = { root: null, status: null, panel: null, open: false, bound: false };

function mbCEDiagApiStatus() {
	try {
		var w = (typeof window !== "undefined") ? window : null;
		var mb = w ? w.maplebirch : null;
		if (!mb || typeof mb.get !== "function") { return "未就绪（window.maplebirch.get 不可用）"; }
		var parts = ["window.maplebirch ✓", "get ✓"];
		parts.push((mb.npc && (typeof mb.npc === "object" || typeof mb.npc === "function")) ? "npc ✓" : "npc —");
		parts.push(mb.temporary ? "temporary ✓" : "temporary —");
		return "已就绪（" + parts.join(" / ") + "）";
	} catch (e) { return "检测异常：" + mbCEErr(e); }
}
function mbCEDiagLatestText(wrote) {
	if (!wrote.length) { return "无"; }
	var latest = wrote[0];
	var V = (typeof getV === "function") ? getV() : null;
	var rec = V && V.mbCE_wrote ? V.mbCE_wrote[latest.key] : null;
	var nm = latest.key;
	try { nm = mbCEUndoItemName(latest.key, rec) || latest.key; } catch (eN) { nm = latest.key; }
	return nm + "（" + mbCEUndoFmtTime(latest.t) + "）";
}
function mbCEDiagRuntimeCount() {
	if (typeof mbCEErrors !== "undefined" && mbCEErrors) { return mbCEErrors.length; }
	return 0;
}
function mbCEDiagPoolCount() {
	return (typeof mbCEErrPoolDump === "function") ? mbCEErrPoolDump().length : 0;
}
function mbCEDiagLockCount() {
	return (typeof mbCELockListRO === "function") ? (mbCELockListRO() || []).length : 0;
}
function mbCEDiagSnapshot() {
	var wrote = (typeof mbCEUndoList === "function") ? mbCEUndoList() : [];
	return {
		runtime: mbCEDiagRuntimeCount(),
		pool: mbCEDiagPoolCount(),
		wrote: wrote.length,
		locks: mbCEDiagLockCount(),
		latest: mbCEDiagLatestText(wrote),
		api: mbCEDiagApiStatus()
	};
}
function mbCEDiagHealth(s) {
	if (s.runtime > 0 || s.pool > 0) { return { kind: "error", text: "状态：异常（运行时错误 " + s.runtime + " · 内部错误 " + s.pool + "）" }; }
	if (s.wrote > 0) { return { kind: "wrote", text: "状态：已写入 · 留痕 " + s.wrote + " 条" }; }
	return { kind: "ok", text: "状态：正常" };
}
function mbCEDiagRow(key, label, value) {
	var row = el("div", "mce-diag-row");
	row.setAttribute("data-diag-row", key);
	row.appendChild(el("span", "mce-diag-k", label));
	row.appendChild(el("span", "mce-diag-v", value));
	return row;
}
function mbCEDiagOpenErrBox() {
	if (typeof mbCEToggleErrBox === "function" && mbCEErrBox && !mbCEErrBox.classList.contains("mce-on")) { mbCEToggleErrBox(); }
}
function mbCEDiagOpenCommand() {
	if (typeof mbCECmdOpenQuery === "function") { mbCECmdOpenQuery("诊断"); }
}
function mbCEDiagReportText(snap) {
	var s = snap || mbCEDiagSnapshot();
	var h = mbCEDiagHealth(s);
	return [
		"MapleBirchCE 状态诊断", h.text, "最近写入：" + s.latest,
		"留痕数：" + s.wrote, "锁定数：" + s.locks,
		"内部错误数：" + s.pool + "（运行时错误 " + s.runtime + "）", "框架 API：" + s.api
	].join("\n");
}
function mbCEDiagCopyStatus(ok, legacy) {
	var msg = ok ? ("已复制诊断摘要" + (legacy ? "（兼容模式）" : "")) : "复制失败：请手动复制诊断摘要";
	try { setStatus(msg, ok ? MCE_CLS.ok : MCE_CLS.err); } catch (e) {}
}
function mbCEDiagLegacyCopy(text) {
	try {
		var ta = document.createElement("textarea");
		ta.value = text;
		ta.setAttribute("readonly", "readonly");
		ta.style.position = "fixed";
		ta.style.left = "-9999px";
		document.body.appendChild(ta);
		ta.select();
		var ok = !!(document.execCommand && document.execCommand("copy"));
		if (ta.parentNode) { ta.parentNode.removeChild(ta); }
		mbCEDiagCopyStatus(ok, true);
		return ok;
	} catch (e) { mbCEDiagCopyStatus(false, false); return false; }
}
function mbCEDiagClipboard(nav, text) {
	try {
		if (!nav || !nav.clipboard || typeof nav.clipboard.writeText !== "function") { return null; }
		var p = nav.clipboard.writeText(text);
		if (p && typeof p.then === "function") {
			p.then(function () { mbCEDiagCopyStatus(true, false); }, function () { mbCEDiagLegacyCopy(text); });
			return true;
		}
		mbCEDiagCopyStatus(true, false);
		return true;
	} catch (e) { return null; }
}
function mbCEDiagCopy() {
	var text = mbCEDiagReportText();
	var nav = (typeof window !== "undefined" && window.navigator) ? window.navigator : ((typeof navigator !== "undefined") ? navigator : null);
	var done = mbCEDiagClipboard(nav, text);
	return done === null ? mbCEDiagLegacyCopy(text) : done;
}
function mbCEDiagPaint(s) {
	var panel = mceDiagState.panel;
	if (!panel) { return; }
	var health = mbCEDiagHealth(s);
	panel.textContent = "";
	panel.setAttribute("data-health", health.kind);
	panel.appendChild(el("div", "mce-diag-head", health.text));
	panel.appendChild(mbCEDiagRow("recent", "最近写入", s.latest));
	panel.appendChild(mbCEDiagRow("wrote", "留痕数", String(s.wrote)));
	panel.appendChild(mbCEDiagRow("locks", "锁定数", String(s.locks)));
	panel.appendChild(mbCEDiagRow("errors", "内部错误数", s.pool + "（运行时错误 " + s.runtime + "）"));
	panel.appendChild(mbCEDiagRow("api", "框架 API", s.api));
	var acts = el("div", "mce-diag-actions");
	var errBtn = el("button", "mce-btn mce-btn-secondary", "打开错误箱");
	errBtn.type = "button"; errBtn.addEventListener("click", mbCEDiagOpenErrBox);
	var cmdBtn = el("button", "mce-btn mce-btn-secondary", "诊断命令");
	cmdBtn.type = "button"; cmdBtn.title = "打开命令面板并搜索「诊断」"; cmdBtn.addEventListener("click", mbCEDiagOpenCommand);
	var closeBtn = el("button", "mce-btn mce-btn-secondary", "收起诊断");
	closeBtn.type = "button"; closeBtn.addEventListener("click", function () { mbCEDiagToggle(false); });
	var copyBtn = el("button", "mce-btn mce-btn-secondary mce-diag-copy", "复制摘要");
	copyBtn.type = "button"; copyBtn.title = "复制状态诊断摘要到剪贴板"; copyBtn.addEventListener("click", mbCEDiagCopy);
	[errBtn, cmdBtn, closeBtn, copyBtn].forEach(function (b) { acts.appendChild(b); });
	panel.appendChild(acts);
}
function mbCEDiagRefresh() {
	var st = mceDiagState.status;
	var snap = mbCEDiagSnapshot();
	var health = mbCEDiagHealth(snap);
	if (st && st.setAttribute) { st.setAttribute("data-health", health.kind); }
	if (mceDiagState.panel) { mceDiagState.panel.setAttribute("data-health", health.kind); }
	if (mceDiagState.open) { mbCEDiagPaint(snap); }
	return snap;
}
function mbCEDiagToggle(force) {
	var panel = mceDiagState.panel;
	if (!panel) { return false; }
	var next = force === undefined ? !mceDiagState.open : !!force;
	mceDiagState.open = next;
	panel.classList.toggle("mce-on", next);
	if (mceDiagState.status) { mceDiagState.status.setAttribute("aria-expanded", next ? "true" : "false"); }
	if (next) { mbCEDiagPaint(mbCEDiagSnapshot()); }
	return next;
}
function mbCEDiagBindStatus(statusEl) {
	mceDiagState.status = statusEl;
	if (!statusEl || mceDiagState.bound) { return; }
	mceDiagState.bound = true;
	statusEl.setAttribute("role", "button");
	statusEl.setAttribute("tabindex", "0");
	statusEl.setAttribute("aria-expanded", "false");
	statusEl.setAttribute("aria-label", "状态栏，点击查看状态诊断");
	statusEl.title = "点击查看状态诊断（最近写入 / 留痕 / 锁定 / 错误 / 框架 API）";
	statusEl.addEventListener("click", function () { mbCEDiagToggle(); });
	statusEl.addEventListener("keydown", function (ev) {
		if (ev.key === "Enter" || ev.key === " " || ev.keyCode === 13 || ev.keyCode === 32) { ev.preventDefault(); mbCEDiagToggle(); }
	});
}
function mbCEDiagMount(rootEl) {
	if (!rootEl || !rootEl.querySelector) { return null; }
	if (mceDiagState.panel && rootEl.contains(mceDiagState.panel)) { return mceDiagState.panel; }
	var statusEl = rootEl.querySelector(".mce-status");
	if (!statusEl || !statusEl.parentNode) { return null; }
	var panel = el("div", "mce-diag");
	panel.setAttribute("data-diag", "1");
	panel.setAttribute("aria-label", "状态诊断中心");
	statusEl.parentNode.insertBefore(panel, statusEl);
	mceDiagState.root = rootEl;
	mceDiagState.panel = panel;
	mbCEDiagBindStatus(statusEl);
	mbCEDiagRefresh();
	return panel;
}
