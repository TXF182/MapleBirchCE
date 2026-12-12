/* 职责：服装类型工坊（07z3）页面——第三页签「类型工坊」，搜索 / 部位 / 分类 / 只看已修改 / 高级全定义；
   行内「改类型」展开编辑器；页首批量只作用于当前筛选结果，不做全库一键改类型。 */

function mbCEOutfitTypePageList(st) {
	return mbCEOutfitTypeCatalog({ includeAll: !!(st && st.ui && st.ui.includeAll) });
}
function mbCEOutfitTypeMatchTerms(e, terms) {
	if (!terms.length) { return true; }
	var hay = [e.zh, e.en, e.name, e.variable, e.slotZh, e.catZh, mbCEOutfitTypeTypesZh(e.types), mbCEOutfitTypeTypesZh(e.baseTypes)].join(" ").toLowerCase();
	return terms.every(function (t) { return hay.indexOf(t) !== -1; });
}
function mbCEOutfitTypeFiltered(list, st) {
	var ui = st.ui;
	var terms = String(ui.query || "").trim().toLowerCase().split(/\s+/).filter(function (x) { return !!x; });
	var out = list.filter(function (e) {
		if (ui.slot && e.slot !== ui.slot) { return false; }
		if (!ui.includeAll && ui.cat && ui.cat !== "all" && e.cat !== ui.cat) { return false; }
		if (ui.onlyModified && !e.overridden) { return false; }
		return mbCEOutfitTypeMatchTerms(e, terms);
	});
	return out;
}
function mbCEOutfitTypePreview(types) {
	var arr = mbCEOutfitTypeNorm(types);
	if (!arr.length) { return "（无类型）"; }
	var shown = arr.slice(0, 8).map(function (t) { return MB_CE_CAT_TYPE_ZH[t] || t; });
	if (arr.length > 8) { shown.push("…共 " + arr.length + " 项"); }
	return shown.join(" / ");
}
function mbCEOutfitTypePageStats(st, list) {
	var modified = 0;
	Object.keys(st.overrides).forEach(function (k) { if (mbCEOutfitTypeRecord(k)) { modified += 1; } });
	return { total: list.length, modified: modified };
}
function mbCEOutfitTypeSetFilter(st, key, value) {
	st.ui[key] = value;
	st.ui.page = 1;
	renderOutfit();
}
function mbCEOutfitTypeRenderBatchBar(pane, filtered, st) {
	var block = el("div", "mce-block");
	block.appendChild(el("div", "mce-sec-title", "批量改类型（当前筛选 " + filtered.length + " 件）"));
	var row = el("div", MCE_CLS.row);
	var sel = el("select", MCE_CLS.inp);
	sel.setAttribute("data-outfit-type-batch", "type");
	var all = mbCEOutfitTypeAllKeys();
	all.sort(function (a, b) { return mbCEOutfitTypeZh(a).localeCompare(mbCEOutfitTypeZh(b)); });
	all.forEach(function (k) {
		var o = el("option", "", mbCEOutfitTypeZh(k) + "（" + k + "）");
		o.value = k;
		if (k === "school") { o.selected = true; }
		sel.appendChild(o);
	});
	row.appendChild(sel);
	var add = el("button", MCE_CLS.btn, "批量加类型");
	add.type = "button";
	add.disabled = !filtered.length;
	add.addEventListener("click", function () {
		var type = sel.value;
		if (!type) { return; }
		if (!window.confirm("给当前筛选的 " + filtered.length + " 件服装加类型「" + mbCEOutfitTypeZh(type) + "」？\n只改 type，不动 cursed / 耐久 / 颜色。")) { return; }
		var r = mbCEOutfitTypeBatch(filtered.map(function (e) { return e.key; }), type, "add");
		if (typeof setStatus === "function") { setStatus(r.message, r.ok ? "ok" : "err"); }
		renderOutfit();
	});
	row.appendChild(add);
	var del = el("button", MCE_CLS.btn, "批量去类型");
	del.type = "button";
	del.disabled = !filtered.length;
	del.addEventListener("click", function () {
		var type = sel.value;
		if (!type) { return; }
		if (!window.confirm("从当前筛选的 " + filtered.length + " 件服装移除类型「" + mbCEOutfitTypeZh(type) + "」？\n只改 type，不动 cursed / 耐久 / 颜色。")) { return; }
		var r = mbCEOutfitTypeBatch(filtered.map(function (e) { return e.key; }), type, "remove");
		if (typeof setStatus === "function") { setStatus(r.message, r.ok ? "ok" : "err"); }
		renderOutfit();
	});
	row.appendChild(del);
	block.appendChild(row);
	block.appendChild(el("div", MCE_CLS.hint, "批量只作用于当前筛选结果，不是全库；每批只留 1 条记录，可在「全局 → 统一回退」的「服装类型改写」撤销。"));
	pane.appendChild(block);
}
function mbCEOutfitTypeRenderFilters(pane, list, st) {
	var block = el("div", "mce-block");
	var row1 = el("div", MCE_CLS.row);
	var inp = el("input", MCE_CLS.inp);
	inp.type = "search";
	inp.placeholder = "搜索名称 / 变量 / 类型（中英）";
	inp.value = st.ui.query;
	inp.setAttribute("data-outfit-type-search", "1");
	inp.addEventListener("keydown", function (ev) {
		if (ev.key === "Enter") { mbCEOutfitTypeSetFilter(st, "query", inp.value); }
	});
	row1.appendChild(inp);
	var search = el("button", MCE_CLS.btn, "搜索");
	search.type = "button";
	search.addEventListener("click", function () { mbCEOutfitTypeSetFilter(st, "query", inp.value); });
	row1.appendChild(search);
	var clear = el("button", MCE_CLS.btn, "清空");
	clear.type = "button";
	clear.addEventListener("click", function () { mbCEOutfitTypeSetFilter(st, "query", ""); });
	row1.appendChild(clear);
	block.appendChild(row1);

	var row2 = el("div", MCE_CLS.row);
	var slots = [];
	list.forEach(function (e) { if (slots.indexOf(e.slot) === -1) { slots.push(e.slot); } });
	var slotSel = el("select", MCE_CLS.inp);
	var oAll = el("option", "", "全部部位");
	oAll.value = "";
	slotSel.appendChild(oAll);
	slots.forEach(function (s) {
		var o = el("option", "", (MB_CE_OUTFIT_TYPE_SLOT_ZH[s] || s) + "（" + list.filter(function (e) { return e.slot === s; }).length + "）");
		o.value = s;
		if (s === st.ui.slot) { o.selected = true; }
		slotSel.appendChild(o);
	});
	slotSel.addEventListener("change", function () { mbCEOutfitTypeSetFilter(st, "slot", slotSel.value); });
	row2.appendChild(slotSel);
	if (!st.ui.includeAll) {
		var catSel = el("select", MCE_CLS.inp);
		var oc = el("option", "", "全部分类");
		oc.value = "all";
		catSel.appendChild(oc);
		MB_CE_CAT_CATS.forEach(function (c) {
			var o = el("option", "", c.zh);
			o.value = c.id;
			if (c.id === st.ui.cat) { o.selected = true; }
			catSel.appendChild(o);
		});
		catSel.addEventListener("change", function () { mbCEOutfitTypeSetFilter(st, "cat", catSel.value); });
		row2.appendChild(catSel);
	}
	var sizeSel = el("select", MCE_CLS.inp);
	[20, 50, 100].forEach(function (n) {
		var o = el("option", "", "每页 " + n);
		o.value = String(n);
		if (st.ui.pageSize === n) { o.selected = true; }
		sizeSel.appendChild(o);
	});
	sizeSel.addEventListener("change", function () { mbCEOutfitTypeSetFilter(st, "pageSize", parseInt(sizeSel.value, 10) || 50); });
	row2.appendChild(sizeSel);
	block.appendChild(row2);

	var row3 = el("div", MCE_CLS.row);
	var only = el("label", MCE_CLS.hint);
	var cb = el("input");
	cb.type = "checkbox";
	cb.checked = st.ui.onlyModified;
	cb.addEventListener("change", function () { mbCEOutfitTypeSetFilter(st, "onlyModified", cb.checked); });
	only.appendChild(cb);
	only.appendChild(el("span", "", " 只看已修改"));
	row3.appendChild(only);
	var allChk = el("label", MCE_CLS.hint);
	var ab = el("input");
	ab.type = "checkbox";
	ab.checked = st.ui.includeAll;
	ab.addEventListener("change", function () { mbCEOutfitTypeSetFilter(st, "includeAll", ab.checked); });
	allChk.appendChild(ab);
	allChk.appendChild(el("span", "", " 高级：显示全部定义（含 naked / 毛巾 / 未启用外套层）"));
	row3.appendChild(allChk);
	block.appendChild(row3);
	pane.appendChild(block);
}
function mbCEOutfitTypeRowBadges(top, e) {
	if (e.en && e.en !== e.zh) { top.appendChild(el("span", "mce-badge mce-src", e.en)); }
	if (e.overridden) { top.appendChild(el("span", "mce-badge mce-on", "已改")); }
	if (e.conflict) { top.appendChild(el("span", "mce-badge mce-off", "冲突")); }
	if (e.worn) { top.appendChild(el("span", "mce-badge mce-src", "穿着中")); }
	if (e.wardrobe) { top.appendChild(el("span", "mce-badge mce-src", "衣柜 " + e.wardrobe)); }
	if (e.carried) { top.appendChild(el("span", "mce-badge mce-src", "携带")); }
}
function mbCEOutfitTypeRenderRow(parent, e, st) {
	var row = el("div", "mce-row mce-outfit-type-row");
	row.setAttribute("data-outfit-type", e.key);
	var info = el("div", "mce-row-lbl");
	var top = el("div", "");
	top.appendChild(el("span", "", e.zh));
	mbCEOutfitTypeRowBadges(top, e);
	info.appendChild(top);
	info.appendChild(el("div", MCE_CLS.hint, "类型：" + mbCEOutfitTypePreview(e.types) + " · 原：" + mbCEOutfitTypePreview(e.baseTypes)));
	row.appendChild(info);
	var btn = el("button", MCE_CLS.btn + (e.conflict ? " mce-red" : ""), st.ui.openKey === e.key ? "收起" : "改类型");
	btn.type = "button";
	btn.setAttribute("data-outfit-type-edit", e.key);
	btn.addEventListener("click", function () {
		if (st.ui.openKey === e.key) {
			st.ui.openKey = "";
			st.ui.draft = null;
		} else {
			st.ui.openKey = e.key;
			st.ui.draft = { key: e.key, types: e.types.slice(), base: e.baseTypes.slice() };
			st.ui.typeQuery = "";
		}
		renderOutfit();
	});
	row.appendChild(btn);
	parent.appendChild(row);
	if (st.ui.openKey === e.key) { mbCEOutfitTypeRenderEditor(parent, e, st); }
}
function mbCEOutfitTypeRenderPager(pane, filtered, st) {
	var pages = Math.max(1, Math.ceil(filtered.length / st.ui.pageSize));
	var page = Math.min(Math.max(1, st.ui.page), pages);
	st.ui.page = page;
	var block = el("div", MCE_CLS.row);
	var prev = el("button", MCE_CLS.btn, "上一页");
	prev.type = "button";
	prev.disabled = page <= 1;
	prev.addEventListener("click", function () { st.ui.page = page - 1; renderOutfit(); });
	block.appendChild(prev);
	block.appendChild(el("span", MCE_CLS.hint, "第 " + page + " / " + pages + " 页 · 共 " + filtered.length + " 件"));
	var next = el("button", MCE_CLS.btn, "下一页");
	next.type = "button";
	next.disabled = page >= pages;
	next.addEventListener("click", function () { st.ui.page = page + 1; renderOutfit(); });
	block.appendChild(next);
	pane.appendChild(block);
}
function mbCEOutfitTypeRender(pane) {
	var st = mbCEOutfitTypeState();
	if (!st) {
		pane.appendChild(el("div", MCE_CLS.err, "存档变量不可用（尚未读档），类型工坊只显示说明。"));
		return;
	}
	try { mbCEOutfitTypeApplyTick(); } catch (e) { void e; }
	var list = mbCEOutfitTypePageList(st);
	var filtered = mbCEOutfitTypeFiltered(list, st);
	var stats = mbCEOutfitTypePageStats(st, list);
	var head = el("div", "mce-block");
	head.appendChild(el("div", "mce-sec-title", "服装类型工坊 · " + list.length + " 件（已改 " + stats.modified + "）"));
	head.appendChild(el("div", MCE_CLS.hint, "逐件或按当前筛选批量改 type：同一模型（slot + variable + name）的模板、穿着、衣柜、carried 一起同步；只改 type，不动 cursed / 耐久 / 颜色 / 剧情解锁。"));
	var row = el("div", MCE_CLS.row);
	var restore = el("button", MCE_CLS.btn + " mce-red", "还原全部已修改");
	restore.type = "button";
	restore.disabled = !stats.modified;
	restore.addEventListener("click", function () {
		if (!window.confirm("把全部 " + stats.modified + " 件已修改服装恢复原类型？\n会同时恢复模板与所有持有副本。")) { return; }
		var r = mbCEOutfitTypeRestoreAll();
		if (typeof setStatus === "function") { setStatus(r.message, r.ok ? "ok" : "err"); }
		renderOutfit();
	});
	row.appendChild(restore);
	var last = mbCEOutfitTypeLastBatch();
	var undo = el("button", MCE_CLS.btn, "撤销最近一批");
	undo.type = "button";
	undo.disabled = !last;
	undo.addEventListener("click", function () {
		if (!last) { return; }
		var r = mbCEOutfitTypeUndo(last);
		if (typeof setStatus === "function") { setStatus(r.message, r.ok ? "ok" : "err"); }
		renderOutfit();
	});
	row.appendChild(undo);
	head.appendChild(row);
	pane.appendChild(head);
	mbCEOutfitTypeRenderFilters(pane, list, st);
	mbCEOutfitTypeRenderBatchBar(pane, filtered, st);
	var block = el("div", "mce-block");
	block.appendChild(el("div", "mce-sec-title", "结果 " + filtered.length + " 件" + (st.ui.onlyModified ? "（只看已改）" : "")));
	if (!filtered.length) {
		block.appendChild(el("div", MCE_CLS.hint, "没有匹配的服装。清空搜索或切换部位 / 分类试试。"));
		pane.appendChild(block);
		return;
	}
	var pages = Math.max(1, Math.ceil(filtered.length / st.ui.pageSize));
	var page = Math.min(Math.max(1, st.ui.page), pages);
	st.ui.page = page;
	filtered.slice((page - 1) * st.ui.pageSize, page * st.ui.pageSize).forEach(function (e) {
		mbCEOutfitTypeRenderRow(block, e, st);
	});
	pane.appendChild(block);
	mbCEOutfitTypeRenderPager(pane, filtered, st);
	pane.appendChild(el("div", MCE_CLS.hint, "边界：只改玩家自己的模板与 worn / wardrobe / carried 副本，不改 NPC 实例、商店库存或剧情解锁；同一件衣服在衣柜里的副本也会同步。外部模组后来改了同一件 type 时标记「冲突」并暂停覆盖，可逐件改回或还原。"));
}
