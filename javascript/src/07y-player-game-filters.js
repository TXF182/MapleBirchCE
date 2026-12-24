/* 职责：玩家的游戏 · 筛选与收藏过滤（2026-12-22 迭代优化；2026-12-24 二轮补「仅已开启」+ 清除筛选动作）。
   关键词搜索 + 仅收藏 + 仅已开启三项可叠加（favOnly/activeOnly 持久化在 V.mbCE_playerGame）；
   空结果插入统一 .mce-empty 空态并提供一键清除筛选，不改变授权/写入口径。 */
MB_CSS +=
	".mce-pg-filter{display:flex;flex-wrap:wrap;gap:6px;align-items:center;flex:1 1 260px;min-width:0}" +
	".mce-pg-filter .mce-pg-search{flex:1 1 150px;min-width:130px;margin:0}" +
	".mce-pg-favonly,.mce-pg-activeonly{flex:none;white-space:nowrap}" ;

function mbCEPGFavOnly(st) { return !!(st && st.favOnly === 1); }
function mbCEPGActiveOnly(st) { return !!(st && st.activeOnly === 1); }
function mbCEPGIsFav(st, id) { return !!(st && st.fav && st.fav[id] === 1); }
function mbCEPGSearchHit(card, needle, favOnly, activeOnly) {
	if (favOnly && card.getAttribute("data-pg-fav") !== "1") { return false; }
	if (activeOnly && card.getAttribute("data-pg-on") !== "1") { return false; }
	return !needle || (card.getAttribute("data-search") || "").indexOf(needle) !== -1;
}
function mbCEPGFilterGroup(g, needle) {
	var body = g.querySelector(".mce-group-b");
	if (!body) { return; }
	var visible = body.querySelectorAll(".mce-pg-card:not([style*='display: none'])").length;
	g.style.display = visible ? "" : "none";
	if (needle && visible) { body.setAttribute("data-collapsed", "0"); }
}
function mbCEPGCountText(hits, needle, favOnly, activeOnly) {
	var total = MB_CE_PG_REGISTRY.length;
	if (favOnly && hits === 0) { return "收藏 0 / " + total + "（点击卡片右上角 ☆ 收藏）"; }
	if (favOnly) { return "收藏 " + hits + " / " + total + (activeOnly ? " · 仅已开启" : ""); }
	if (activeOnly) { return "已开启 " + hits + " / " + total; }
	if (needle) { return "匹配 " + hits + " / " + total; }
	return "已启用 " + mbCEPGStatus().on + " / " + total;
}
function mbCEPGClearFilters() {
	var st = mbCEPGState();
	st.filter = "";
	st.favOnly = 0;
	st.activeOnly = 0;
	return st;
}
function mbCEPlayerGameFilter(pane, q) {
	if (!pane) { return 0; }
	var st = mbCEPGState();
	var favOnly = mbCEPGFavOnly(st);
	var activeOnly = mbCEPGActiveOnly(st);
	var needle = String(q || "").trim().toLowerCase();
	var hits = 0;
	pane.querySelectorAll(".mce-pg-card").forEach(function (card) {
		var hit = mbCEPGSearchHit(card, needle, favOnly, activeOnly);
		card.style.display = hit ? "" : "none";
		if (hit) { hits++; }
	});
	pane.querySelectorAll(".mce-group").forEach(function (g) { mbCEPGFilterGroup(g, needle); });
	var c = pane.querySelector(".mce-pg-count");
	if (c) { c.textContent = mbCEPGCountText(hits, needle, favOnly, activeOnly); }
	mbCEPGFilterEmptyState(pane, hits, needle, favOnly, activeOnly, c);
	return hits;
}
function mbCEPGFilterEmptyCopy(needle, favOnly, activeOnly) {
	if (needle) { return { title: "没有匹配的能力", desc: "换个关键词，或清除筛选查看全部 63 项。", filter: true }; }
	if (favOnly) { return { title: "暂无收藏", desc: "点击卡片右上角 ☆ 收藏；再次点击可取消收藏。", filter: true }; }
	if (activeOnly) { return { title: "暂无已开启能力", desc: "先在卡片右上角打开任意能力，或关闭「仅已开启」。", filter: true }; }
	return { title: "暂无可用能力", desc: "当前没有任何可展示的能力。", filter: false };
}
function mbCEPGEmptyOpts(copy) {
	/** @type {{icon:string, cls:string, actionLabel?:string, action?:() => void}} */
	var opts = { icon: "◇", cls: "mce-pg-empty" };
	if (copy.filter) {
		opts.actionLabel = "清除筛选";
		opts.action = function () {
			mbCEPGClearFilters();
			setStatus("已清除筛选，显示全部 " + MB_CE_PG_REGISTRY.length + " 项", MCE_CLS.ok);
			renderPlayerGame();
		};
	}
	return opts;
}
function mbCEPGFilterEmptyState(pane, hits, needle, favOnly, activeOnly, c) {
	var oldEmp = pane.querySelector(".mce-pg-empty");
	if (oldEmp && oldEmp.parentNode) { oldEmp.parentNode.removeChild(oldEmp); }
	if (hits !== 0 || typeof mbCEEmptyState !== "function") { return; }
	var copy = mbCEPGFilterEmptyCopy(needle, favOnly, activeOnly);
	var emp = mbCEEmptyState(copy.title, copy.desc, mbCEPGEmptyOpts(copy));
	if (c && c.parentNode) { c.parentNode.insertBefore(emp, c.nextSibling); return; }
	pane.appendChild(emp);
}
function mbCEPGFavOnlyToggle() {
	var st = mbCEPGState();
	st.favOnly = st.favOnly === 1 ? 0 : 1;
	return mbCEPGFavOnly(st) ? "已开启仅收藏筛选" : "已关闭仅收藏筛选";
}
function mbCEPGActiveOnlyToggle() {
	var st = mbCEPGState();
	st.activeOnly = st.activeOnly === 1 ? 0 : 1;
	return mbCEPGActiveOnly(st) ? "已开启仅显示已开启能力" : "已关闭仅显示已开启能力";
}
function mbCEPGFavCount(st) {
	return MB_CE_PG_REGISTRY.filter(function (e) { return st.fav && st.fav[e.id] === 1; }).length;
}
function mbCEPGActiveCount(st) {
	return MB_CE_PG_REGISTRY.filter(function (e) { return st.on && st.on[e.id] === 1; }).length;
}
function mbCEPGFavOnlyBtn(st) {
	var on = mbCEPGFavOnly(st);
	var b = el("button", "mce-btn " + (on ? "mce-gold mce-btn-primary" : "mce-btn-secondary") + " mce-pg-favonly", on ? "★ 仅收藏" : "☆ 仅收藏");
	b.type = "button";
	b.setAttribute("aria-pressed", on ? "true" : "false");
	b.title = "只显示已收藏能力（当前 " + mbCEPGFavCount(st) + " 项）";
	b.addEventListener("click", function () {
		setStatus(mbCEPGFavOnlyToggle(), MCE_CLS.ok);
		renderPlayerGame();
	});
	return b;
}
function mbCEPGActiveOnlyBtn(st) {
	var on = mbCEPGActiveOnly(st);
	var b = el("button", "mce-btn " + (on ? "mce-gold mce-btn-primary" : "mce-btn-secondary") + " mce-pg-activeonly", on ? "⚡ 仅已开启" : "○ 仅已开启");
	b.type = "button";
	b.setAttribute("aria-pressed", on ? "true" : "false");
	b.title = "只显示已开启能力（当前 " + mbCEPGActiveCount(st) + " 项）";
	b.addEventListener("click", function () {
		setStatus(mbCEPGActiveOnlyToggle(), MCE_CLS.ok);
		renderPlayerGame();
	});
	return b;
}
