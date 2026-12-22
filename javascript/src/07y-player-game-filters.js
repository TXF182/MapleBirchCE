/* 职责：玩家的游戏 · 筛选与收藏过滤（2026-12-22 迭代优化）。
   从 07y-player-game-ui.js 拆出：关键词搜索 + 仅收藏筛选（favOnly 持久化在 V.mbCE_playerGame）；
   收藏筛选与搜索可叠加；无收藏时计数区给出收藏引导，不另起空态块。 */
MB_CSS +=
	".mce-pg-filter{display:flex;flex-wrap:wrap;gap:6px;align-items:center;flex:1 1 260px;min-width:0}" +
	".mce-pg-filter .mce-pg-search{flex:1 1 150px;min-width:130px;margin:0}" +
	".mce-pg-favonly{flex:none;white-space:nowrap}" ;

function mbCEPGFavOnly(st) { return !!(st && st.favOnly === 1); }
function mbCEPGSearchHit(card, needle, favOnly) {
	if (favOnly && card.getAttribute("data-pg-fav") !== "1") { return false; }
	return !needle || (card.getAttribute("data-search") || "").indexOf(needle) !== -1;
}
function mbCEPGFilterGroup(g, needle) {
	var body = g.querySelector(".mce-group-b");
	if (!body) { return; }
	var visible = body.querySelectorAll(".mce-pg-card:not([style*='display: none'])").length;
	g.style.display = visible ? "" : "none";
	if (needle && visible) { body.setAttribute("data-collapsed", "0"); }
}
function mbCEPGCountText(hits, needle, favOnly) {
	var total = MB_CE_PG_REGISTRY.length;
	if (favOnly && hits === 0) { return "收藏 0 / " + total + "（点击卡片右上角 ☆ 收藏）"; }
	if (favOnly) { return "收藏 " + hits + " / " + total; }
	if (needle) { return "匹配 " + hits + " / " + total; }
	return "已启用 " + mbCEPGStatus().on + " / " + total;
}
function mbCEPlayerGameFilter(pane, q) {
	if (!pane) { return 0; }
	var st = mbCEPGState();
	var favOnly = mbCEPGFavOnly(st);
	var needle = String(q || "").trim().toLowerCase();
	var hits = 0;
	pane.querySelectorAll(".mce-pg-card").forEach(function (card) {
		var hit = mbCEPGSearchHit(card, needle, favOnly);
		card.style.display = hit ? "" : "none";
		if (hit) { hits++; }
	});
	pane.querySelectorAll(".mce-group").forEach(function (g) { mbCEPGFilterGroup(g, needle); });
	var c = pane.querySelector(".mce-pg-count");
	if (c) { c.textContent = mbCEPGCountText(hits, needle, favOnly); }
	return hits;
}
function mbCEPGFavOnlyToggle() {
	var st = mbCEPGState();
	st.favOnly = st.favOnly === 1 ? 0 : 1;
	return mbCEPGFavOnly(st) ? "已开启仅收藏筛选" : "已关闭仅收藏筛选";
}
function mbCEPGFavCount(st) {
	return MB_CE_PG_REGISTRY.filter(function (e) { return st.fav && st.fav[e.id] === 1; }).length;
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
