/* 职责：上下文快捷卡（2026-12-22 P1）——页签条下方紧凑一行，合并最近写入留痕与固定入口。
   空留痕时不渲染「最近」占位；固定入口 4 个（回退中心 / 数值固定 / 状态诊断 / 玩家的游戏）。
   点击复用命令面板的定位/展开/高亮链路，不另建一套跳转状态。 */
MB_CSS +=
	".mce-quickcards{display:flex;align-items:center;gap:6px;padding:5px 8px;overflow-x:auto;border-bottom:1px solid var(--mce-border-quiet);background:var(--mce-bg-deep);flex:none;scrollbar-width:none}" +
	".mce-quickcards::-webkit-scrollbar{display:none}" +
	".mce-quick-fixed,.mce-quick-recent{display:flex;align-items:center;gap:5px;flex:none}" +
	".mce-quick-recent{padding-left:6px;border-left:1px solid var(--mce-border-quiet)}" +
	".mce-quick-label{font-size:var(--mce-fs-xs);color:var(--mce-txt-faint);white-space:nowrap}" +
	".mce-quick-card{flex:none;border:1px solid var(--mce-border-soft);background:var(--mce-bg-btn);color:var(--mce-txt);border-radius:var(--mce-radius-pill);padding:3px 8px;font:inherit;font-size:var(--mce-fs-sm);cursor:pointer;white-space:nowrap;max-width:190px;overflow:hidden;text-overflow:ellipsis}" +
	".mce-quick-card:hover{border-color:var(--mce-accent);color:var(--mce-txt-bright)}" +
	".mce-quick-card[data-quick-danger=\"1\"]{border-color:var(--mce-red-bg-b);color:var(--mce-red-soft)}" +
	"@media (max-width:560px){.mce-quick-card{min-height:32px;padding:5px 10px}}" ;

/** @type {any} */
var mceQuickCardsEl = null;

function mbCEQuickFixedDefs() {
	return [
		{ id: "undo", label: "回退中心", tab: "global", match: "统一回退中心", aria: "打开全局页统一回退中心" },
		{ id: "lock", label: "数值固定", tab: "global", match: "数值固定", aria: "打开全局页数值固定" },
		{ id: "diag", label: "状态诊断", action: "diag", aria: "打开状态诊断中心" },
		{ id: "player", label: "玩家的游戏", tab: "player", match: "玩家的游戏", aria: "打开玩家的游戏" }
	];
}
function mbCEQuickSwitchTab(tab) {
	if (!root || !tab) { return false; }
	var cur = root.querySelector(".mce-tabs button.mce-active");
	if (!cur || cur.getAttribute("data-tab") !== tab) { switchOuterTab(tab); }
	if (typeof mbCECmdRemember === "function") { mbCECmdRemember(tab); }
	return true;
}
function mbCEQuickFallbackHead(tab) {
	var pane = root ? root.querySelector('.mce-pane[data-pane="' + tab + '"]') : null;
	var head = pane ? pane.querySelector(".mce-sec-head,.mce-group-h") : null;
	if (!head || typeof mbCECmdReveal !== "function") { return false; }
	return mbCECmdReveal(head);
}
function mbCEQuickJump(tab, match) {
	if (!mbCEQuickSwitchTab(tab)) { return false; }
	if (match && typeof mbCECmdRevealText === "function" && mbCECmdRevealText(tab, match)) { return true; }
	return mbCEQuickFallbackHead(tab);
}
function mbCEQuickFindUndoRow(key) {
	var pane = root ? root.querySelector('[data-pane="global"]') : null;
	if (!pane) { return null; }
	var rows = pane.querySelectorAll(".mce-row[data-undo-key]");
	for (var i = 0; i < rows.length; i++) {
		if (rows[i].getAttribute("data-undo-key") === key) { return rows[i]; }
	}
	return null;
}
function mbCEQuickRecentJump(key, label) {
	if (!root) { return false; }
	var cur = root.querySelector(".mce-tabs button.mce-active");
	if (!cur || cur.getAttribute("data-tab") !== "global") { switchOuterTab("global"); }
	if (typeof mbCECmdRemember === "function") { mbCECmdRemember("global"); }
	var row = mbCEQuickFindUndoRow(key);
	if (row && typeof mbCECmdReveal === "function") { return mbCECmdReveal(row); }
	if (typeof mbCECmdRevealText === "function") { return mbCECmdRevealText("global", label); }
	return false;
}
function mbCEQuickCardButton(def, recent) {
	var b = el("button", "mce-quick-card" + (recent ? " mce-quick-recent-card" : ""), def.label);
	b.type = "button";
	b.setAttribute("data-quick-id", def.id);
	b.setAttribute("data-quick-kind", recent ? "recent" : "fixed");
	if (def.aria) { b.setAttribute("aria-label", def.aria); }
	if (recent) {
		b.title = "最近写入：" + def.label + "（原始键 " + def.key + "）";
		b.addEventListener("click", function () { mbCEQuickRecentJump(def.key, def.label); });
	} else if (def.action === "diag") {
		b.setAttribute("data-quick-action", "diag");
		b.addEventListener("click", function () { if (typeof mbCEDiagToggle === "function") { mbCEDiagToggle(true); } });
	} else {
		b.setAttribute("data-quick-tab", def.tab);
		b.addEventListener("click", function () { mbCEQuickJump(def.tab, def.match); });
	}
	return b;
}
function mbCEQuickRecentOne(it, V) {
	var rec = V && V.mbCE_wrote ? V.mbCE_wrote[it.key] : null;
	var nm = "";
	try { nm = mbCEUndoItemName(it.key, rec); } catch (eName) { nm = ""; }
	if (!nm) { nm = it.key; }
	var label = String(nm).length > 24 ? String(nm).slice(0, 24) + "…" : String(nm);
	return { id: "recent-" + it.key, key: it.key, label: label, rec: rec };
}
function mbCEQuickBuildRecent() {
	/** @type {any[]} */
	var out = [];
	if (typeof mbCEUndoList !== "function" || typeof mbCEUndoItemName !== "function") { return out; }
	var list = mbCEUndoList();
	var V = (typeof getV === "function") ? getV() : null;
	for (var i = 0; i < list.length; i++) {
		if (out.length >= 3) { break; }
		out.push(mbCEQuickRecentOne(list[i], V));
	}
	return out;
}
function mbCEQuickCardsRefresh() {
	var boxEl = mceQuickCardsEl;
	if (!boxEl || !boxEl.parentNode) { return false; }
	boxEl.textContent = "";
	var fixed = el("div", "mce-quick-fixed");
	fixed.setAttribute("data-quick-group", "fixed");
	fixed.appendChild(el("span", "mce-quick-label", "常用"));
	mbCEQuickFixedDefs().forEach(function (d) { fixed.appendChild(mbCEQuickCardButton(d, false)); });
	boxEl.appendChild(fixed);
	var recent = mbCEQuickBuildRecent();
	if (recent.length) {
		var wrap = el("div", "mce-quick-recent");
		wrap.setAttribute("data-quick-group", "recent");
		wrap.appendChild(el("span", "mce-quick-label", "最近写入"));
		recent.forEach(function (d) { wrap.appendChild(mbCEQuickCardButton(d, true)); });
		boxEl.appendChild(wrap);
	}
	boxEl.setAttribute("data-quick-count", String(fixed.children.length - 1 + recent.length));
	return true;
}
function mbCEQuickCardsMount(rootEl, bodyEl) {
	if (!rootEl || !bodyEl || !bodyEl.parentNode) { return null; }
	if (mceQuickCardsEl && rootEl.contains(mceQuickCardsEl)) { return mceQuickCardsEl; }
	var bar = el("div", "mce-quickcards");
	bar.setAttribute("data-quickcards", "1");
	bar.setAttribute("aria-label", "快捷入口与最近写入");
	bodyEl.parentNode.insertBefore(bar, bodyEl);
	mceQuickCardsEl = bar;
	mbCEQuickCardsRefresh();
	return bar;
}
