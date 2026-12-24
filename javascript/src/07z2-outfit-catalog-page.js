/* 职责：服装库页（07z2）——搜索 / 分类 / 风格 / 套装 / 拥有筛选 + 分页；
   页首一键 972、特殊 135（入柜+解锁+补故事）、当前筛选、本类全部、撤销最近一批。
   条目只读目录，写入全部走 07z2-outfit-catalog-actions.js。 */

function mbCEOutfitCatTab() {
	var st = mbCEOutfitState();
	var t = st && st.tab;
	return t === "catalog" || t === "type" ? t : "legacy";
}
function mbCEOutfitSetTab(tab) {
	var st = mbCEOutfitState();
	if (!st) { return; }
	st.tab = tab === "catalog" || tab === "type" ? tab : "legacy";
	renderOutfit();
}
function mbCEOutfitRenderTabs(pane) {
	var cat = mbCEOutfitCatBuild();
	var block = el("div", "mce-block");
	block.appendChild(el("div", "mce-sec-title", "衣装"));
	var row = el("div", MCE_CLS.row);
	var b1 = el("button", "mce-btn " + (mbCEOutfitCatTab() === "legacy" ? "mce-gold" : ""), "束缚衣装（26）");
	b1.type = "button";
	b1.title = "金贞操带 / 寄生笼 / 拘束衣 / free use 项圈 / 球链 / 藤蔓等 26 件，逐项获得/解锁/去除";
	b1.addEventListener("click", function () { mbCEOutfitSetTab("legacy"); });
	row.appendChild(b1);
	var b2 = el("button", "mce-btn " + (mbCEOutfitCatTab() === "catalog" ? "mce-gold" : ""), "服装库（" + cat.length + "）");
	b2.type = "button";
	b2.title = "全部实际可入柜服装：单件 / 分类 / 全部获取；特殊 135 可入柜+解锁+补故事";
	b2.addEventListener("click", function () { mbCEOutfitSetTab("catalog"); });
	row.appendChild(b2);
	var b3 = el("button", "mce-btn " + (mbCEOutfitCatTab() === "type" ? "mce-gold" : ""), "类型工坊（" + cat.length + "）");
	b3.type = "button";
	b3.title = "逐件 / 批量改服装 type：模板 + 穿着 + 衣柜 + carried 同步；59 个中文类型，支持全目录搜索";
	b3.addEventListener("click", function () { mbCEOutfitSetTab("type"); });
	row.appendChild(b3);
	block.appendChild(row);
	pane.appendChild(block);
}

function mbCEOutfitCatMatchCat(e, cat) {
	if (!cat || cat === "all") { return true; }
	if (cat === "special") { return !!e.special; }
	if (cat === "cursed") { return !!e.cursed; }
	return e.cat === cat;
}
function mbCEOutfitCatMatchType(e, type) {
	if (!type) { return true; }
	return (e.types || []).indexOf(type) !== -1;
}
function mbCEOutfitCatMatchSet(e, set) {
	return !set || e.set === set;
}
function mbCEOutfitCatMatchOwned(e, owned, mode) {
	var has = mbCEOutfitCatIsOwned(e, owned);
	if (mode === "owned") { return has; }
	if (mode === "missing") { return !has; }
	return true;
}
function mbCEOutfitCatMatchTerms(e, terms) {
	if (!terms.length) { return true; }
	var hay = (e.zh + " " + e.en + " " + e.name + " " + e.variable + " " + e.catZh + " " + e.slotZh + " " + (e.types || []).join(" ") + " " + e.typesZh + " " + e.set + " " + e.setZh).toLowerCase();
	for (var i = 0; i < terms.length; i++) { if (hay.indexOf(terms[i]) === -1) { return false; } }
	return true;
}
function mbCEOutfitCatMatch(e, st, owned, terms) {
	return mbCEOutfitCatMatchCat(e, st.cat) && mbCEOutfitCatMatchType(e, st.type) && mbCEOutfitCatMatchSet(e, st.set)
		&& mbCEOutfitCatMatchOwned(e, owned, st.owned) && mbCEOutfitCatMatchTerms(e, terms);
}

function mbCEOutfitCatFiltered(cat, st, owned) {
	var q = String(st.query || "").toLowerCase().trim();
	var terms = q ? q.split(/\s+/) : [];
	return cat.filter(function (e) { return mbCEOutfitCatMatch(e, st, owned, terms); });
}

function mbCEOutfitCatOptions(sel, items, value, blankText) {
	if (blankText !== null) {
		var op0 = el("option");
		op0.value = "";
		op0.textContent = blankText || "全部";
		sel.appendChild(op0);
	}
	items.forEach(function (it) {
		var op = el("option");
		op.value = it.id;
		op.textContent = it.zh + (it.count !== undefined ? "（" + it.count + "）" : "");
		if (String(value) === String(it.id)) { op.selected = true; }
		sel.appendChild(op);
	});
}

function mbCEOutfitCatRenderFilters(pane, cat, st, owned) {
	var block = el("div", "mce-block");
	var row1 = el("div", MCE_CLS.row);
	var inp = el("input", MCE_CLS.inp);
	inp.type = "search";
	inp.placeholder = "搜索中文名 / 英文名 / 变量 / 风格";
	inp.value = st.query;
	inp.setAttribute("aria-label", "搜索服装");
	row1.appendChild(inp);
	var search = el("button", MCE_CLS.btn, "搜索");
	search.type = "button";
	search.addEventListener("click", function () { st.query = inp.value || ""; st.page = 1; renderOutfit(); });
	inp.addEventListener("keydown", function (ev) { if (ev.key === "Enter") { st.query = inp.value || ""; st.page = 1; renderOutfit(); } });
	row1.appendChild(search);
	var clear = el("button", MCE_CLS.btn, "清空");
	clear.type = "button";
	clear.addEventListener("click", function () { st.query = ""; st.page = 1; renderOutfit(); });
	row1.appendChild(clear);
	block.appendChild(row1);

	var row2 = el("div", MCE_CLS.row);
	var catSel = el("select", "mce-sel");
	var catItems = [{ id: "all", zh: "全部分类" }, { id: "special", zh: "特殊服装" }, { id: "cursed", zh: "束缚件" }].concat(MB_CE_CAT_CATS.map(function (c) {
		var n = cat.filter(function (e) { return e.cat === c.id; }).length;
		return { id: c.id, zh: c.zh, count: n };
	}));
	mbCEOutfitCatOptions(catSel, catItems, st.cat, null);
	catSel.addEventListener("change", function () { st.cat = catSel.value || "all"; st.page = 1; renderOutfit(); });
	row2.appendChild(catSel);
	var typeSel = el("select", "mce-sel");
	mbCEOutfitCatOptions(typeSel, mbCEOutfitCatTypeOptions(cat), st.type, "全部风格");
	typeSel.addEventListener("change", function () { st.type = typeSel.value || ""; st.page = 1; renderOutfit(); });
	row2.appendChild(typeSel);
	var setSel = el("select", "mce-sel");
	mbCEOutfitCatOptions(setSel, mbCEOutfitCatSetOptions(cat), st.set, "全部套装");
	setSel.addEventListener("change", function () { st.set = setSel.value || ""; st.page = 1; renderOutfit(); });
	row2.appendChild(setSel);
	var ownSel = el("select", "mce-sel");
	[
		{ id: "all", zh: "全部状态" }, { id: "missing", zh: "只看未拥有" }, { id: "owned", zh: "只看已拥有" }
	].forEach(function (o) {
		var op = el("option"); op.value = o.id; op.textContent = o.zh;
		if (st.owned === o.id) { op.selected = true; }
		ownSel.appendChild(op);
	});
	ownSel.addEventListener("change", function () { st.owned = ownSel.value || "all"; st.page = 1; renderOutfit(); });
	row2.appendChild(ownSel);
	block.appendChild(row2);

	var row3 = el("div", MCE_CLS.row);
	var auto = el("input");
	auto.type = "checkbox";
	auto.checked = st.autoExpand !== false;
	auto.addEventListener("change", function () { st.autoExpand = !!auto.checked; });
	var autoLbl = el("label", "mce-note", "批量前自动扩容");
	autoLbl.prepend(auto);
	row3.appendChild(autoLbl);
	var unl = el("input");
	unl.type = "checkbox";
	unl.checked = st.unlockCursed === true;
	unl.addEventListener("change", function () { st.unlockCursed = !!unl.checked; });
	var unlLbl = el("label", "mce-note", "束缚件入柜时解锁副本");
	unlLbl.prepend(unl);
	row3.appendChild(unlLbl);
	var colSel = el("select", "mce-sel");
	[
		{ id: "original", zh: "默认原色" }, { id: "random", zh: "随机颜色" }, { id: "custom", zh: "指定颜色" }
	].forEach(function (o) {
		var op = el("option"); op.value = o.id; op.textContent = o.zh;
		if (st.colorMode === o.id) { op.selected = true; }
		colSel.appendChild(op);
	});
	colSel.addEventListener("change", function () { st.colorMode = colSel.value || "original"; renderOutfit(); });
	row3.appendChild(colSel);
	if (st.colorMode === "custom") {
		var c1 = el("select", "mce-sel");
		mbCEOutfitCatOptions(c1, mbCEOutfitCatColours().map(function (c) { return { id: c, zh: mbCEOutfitCatColourZh(c) }; }), st.colour, "主色：默认");
		c1.addEventListener("change", function () { st.colour = c1.value || ""; });
		row3.appendChild(c1);
		var c2 = el("select", "mce-sel");
		mbCEOutfitCatOptions(c2, mbCEOutfitCatColours().map(function (c) { return { id: c, zh: mbCEOutfitCatColourZh(c) }; }), st.accColour, "副色：默认");
		c2.addEventListener("change", function () { st.accColour = c2.value || ""; });
		row3.appendChild(c2);
	}
	block.appendChild(row3);
	pane.appendChild(block);
}

function mbCEOutfitCatBadges(info, e, has) {
	var badges = [
		[e.special, "mce-badge mce-src", "特殊"],
		[e.cursed, "mce-badge mce-src", "束缚"],
		[e.root, "mce-badge mce-on", "套装主件"],
		[e.companion, "mce-badge", "配套"],
		[e.modder, "mce-badge", "Mod"],
		[has, "mce-badge mce-on", "已有"]
	];
	badges.forEach(function (b) { if (b[0]) { info.appendChild(el("span", b[1], b[2])); } });
}

function mbCEOutfitCatRenderRow(parent, e, st, owned) {
	var has = mbCEOutfitCatIsOwned(e, owned);
	var row = el("div", MCE_CLS.row);
	row.setAttribute("data-outfit-cat", e.key);
	var info = el("div", "mce-outfit-info");
	var name = el("span", MCE_CLS.rowLbl, e.zh);
	name.title = e.en + " · " + e.variable + " · " + e.slotZh + (e.set ? " · 套装 " + e.setZh : "");
	info.appendChild(name);
	if (e.zh !== e.en) { info.appendChild(el("span", "mce-hint", e.en)); }
	mbCEOutfitCatBadges(info, e, has);
	info.appendChild(el("span", "mce-hint", e.slotZh + " · " + (e.typesZh || "无风格标签")));
	row.appendChild(info);
	var acts = el("div", "mce-outfit-actions");
	var btn = el("button", MCE_CLS.btn, has && e.root ? "补配套" : "获取");
	btn.type = "button";
	btn.title = has && e.root ? "补入缺失的 outfitPrimary 配套件" : "把模板副本放进衣柜（不直接穿）";
	btn.disabled = has && !e.root;
	btn.addEventListener("click", function () {
		var opts = {
			autoExpand: st.autoExpand !== false, unlockCursed: st.unlockCursed === true,
			colorMode: st.colorMode, colour: st.colour, accColour: st.accColour, pattern: st.pattern
		};
		mbCEOutfitRun(function () { return mbCEOutfitCatAddOne(e, opts); });
	});
	acts.appendChild(btn);
	row.appendChild(acts);
	parent.appendChild(row);
}

function mbCEOutfitCatRenderList(pane, cat, st, owned) {
	var filtered = mbCEOutfitCatFiltered(cat, st, owned);
	var pageCount = Math.max(1, Math.ceil(filtered.length / st.pageSize));
	if (st.page > pageCount) { st.page = pageCount; }
	var start = (st.page - 1) * st.pageSize;
	var pageItems = filtered.slice(start, start + st.pageSize);
	var body = mceNewGroup(pane, "服装目录", "共 " + filtered.length + " 条（当前筛选）· 第 " + st.page + " / " + pageCount + " 页", false);
	var tools = el("div", "mce-row");
	var prev = el("button", MCE_CLS.btn, "上一页");
	prev.type = "button"; prev.disabled = st.page <= 1;
	prev.addEventListener("click", function () { st.page = Math.max(1, st.page - 1); renderOutfit(); });
	tools.appendChild(prev);
	var next = el("button", MCE_CLS.btn, "下一页");
	next.type = "button"; next.disabled = st.page >= pageCount;
	next.addEventListener("click", function () { st.page = Math.min(pageCount, st.page + 1); renderOutfit(); });
	tools.appendChild(next);
	var sizeSel = el("select", "mce-sel");
	[20, 50, 100].forEach(function (n) {
		var op = el("option"); op.value = String(n); op.textContent = n + " 条/页";
		if (st.pageSize === n) { op.selected = true; }
		sizeSel.appendChild(op);
	});
	sizeSel.addEventListener("change", function () { st.pageSize = parseInt(sizeSel.value, 10) || 50; st.page = 1; renderOutfit(); });
	tools.appendChild(sizeSel);
	tools.appendChild(el("span", "mce-note", "已拥有 " + cat.filter(function (e) { return mbCEOutfitCatIsOwned(e, owned); }).length + " / " + cat.length));
	body.appendChild(tools);
	if (!pageItems.length) { body.appendChild(mbCEEmptyState("当前筛选没有条目", "调整搜索词、分类或拥有状态筛选后再试。", { icon: "◇", cls: "mce-outfit-empty" })); return; }
	pageItems.forEach(function (e) { mbCEOutfitCatRenderRow(body, e, st, owned); });
	var foot = el("div", "mce-row");
	var prev2 = el("button", MCE_CLS.btn, "上一页"); prev2.type = "button"; prev2.disabled = st.page <= 1;
	prev2.addEventListener("click", function () { st.page = Math.max(1, st.page - 1); renderOutfit(); });
	foot.appendChild(prev2);
	foot.appendChild(el("span", "mce-note", "第 " + st.page + " / " + pageCount + " 页"));
	var next2 = el("button", MCE_CLS.btn, "下一页"); next2.type = "button"; next2.disabled = st.page >= pageCount;
	next2.addEventListener("click", function () { st.page = Math.min(pageCount, st.page + 1); renderOutfit(); });
	foot.appendChild(next2);
	body.appendChild(foot);
}

function mbCEOutfitCatRender(pane) {
	var st = mbCEOutfitCatState();
	var cat = mbCEOutfitCatBuild();
	if (!st) { pane.appendChild(el("div", MCE_CLS.err, "存档变量不可用（尚未读档）。")); return; }
	if (!cat.length) { mbCEOutfitRenderUnavailable(pane); return; }
	var V = getV(), w = mbCEOutfitWardrobe(V);
	var owned = mbCEOutfitCatOwnedMap(V, w);
	var stats = mbCEOutfitCatStats(cat);
	var hasOwned = cat.filter(function (e) { return mbCEOutfitCatIsOwned(e, owned); }).length;
	var last = mbCEOutfitCatLastBatch();
	var opts = {
		autoExpand: st.autoExpand !== false, unlockCursed: st.unlockCursed === true,
		colorMode: st.colorMode, colour: st.colour, accColour: st.accColour, pattern: st.pattern
	};
	/** @type {any} */
	var catNow = null;
	MB_CE_CAT_CATS.forEach(function (c) { if (c.id === st.cat) { catNow = c; } });
	var head = el("div", "mce-block");
	head.appendChild(el("div", "mce-sec-title", "服装库 · " + cat.length + " 件（运行时目录）"));
	head.appendChild(el("div", MCE_CLS.hint, "目录按 setup.clothes + wardrobeSkip 实时生成：普通 " + String(stats.total - stats.special) + "（其中束缚 " + String(stats.cursed) + "）+ 特殊 " + String(stats.special) + " = " + String(stats.total) + " 件。获取 = 入衣柜，不直接穿；套装主件会自动带 outfitPrimary 配套件，并预检去重 / 已拥有 / 容量。特殊 " + String(stats.special) + " 用单独按钮，入柜 + 解锁 + 补故事，可整批回退。"));
	head.appendChild(el("div", "mce-note", "目录 " + stats.total + " · 已拥有 " + hasOwned + " · 未拥有 " + (stats.total - hasOwned) + " · 特殊 " + stats.special + " · 束缚 " + stats.cursed + " · 生殖器 " + stats.genitals + "（只入柜）"));
	var grid = mceBtnGrid(head);
	mbCEOutfitBtn(grid, "全部 " + cat.length + " 一键", "全部目录入柜；已拥有自动跳过；特殊件只入柜、不自动解锁", function () {
		mbCEOutfitRun(function () { return mbCEOutfitCatAddAll(opts); });
	});
	mbCEOutfitBtn(grid, catNow ? "本类 " + catNow.zh + " 全部" : "本类全部（先选分类）", "把当前分类的全部条目入柜；特殊解锁仍用上方独立按钮", function () {
		mbCEOutfitRun(function () { return mbCEOutfitCatAddCategory(st.cat, opts); });
	}, !catNow);
	mbCEOutfitBtn(grid, "特殊 " + stats.special + "：入柜 + 解锁 + 补故事", "特殊服装单独处理：入柜 + V.specialClothes.unlocked=3 + 补对应故事条件；可整批回退", function () {
		mbCEOutfitRun(function () { return mbCEOutfitCatSpecial(); });
	});
	mbCEOutfitBtn(grid, "获取当前筛选", "按当前搜索/分类/风格/套装/拥有筛选批量入柜", function () {
		var list = mbCEOutfitCatFiltered(cat, st, owned);
		mbCEOutfitRun(function () { return mbCEOutfitCatAdd(list, opts, "当前筛选"); });
	});
	mbCEOutfitBtn(grid, "撤销最近一批", last ? "移除最近一批 mbCE_cat 标记的件；特殊批同时还原解锁/故事" : "暂无可回退批次", function () {
		mbCEOutfitRun(function () { return mbCEOutfitCatUndoLast(); });
	}, !last);
	head.appendChild(el("div", "mce-hint", String(stats.cursed) + " 件束缚仍有独立专页（上方「束缚衣装（" + String(stats.cursed) + "）」），服装库全部目录包含它们；8 件 genitals 只入柜、不自动穿。与 Cheat Extended 共存：CE 的衣柜容量/大容量开关不冲突，本页批量前只按需扩 w.space。"));
	pane.appendChild(head);
	mbCEOutfitCatRenderFilters(pane, cat, st, owned);
	mbCEOutfitCatRenderList(pane, cat, st, owned);
}
