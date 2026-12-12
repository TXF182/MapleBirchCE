/* 职责：服装类型工坊（07z3）编辑器——展开单件的类型选择：已选 chips、类型搜索、分组复选框、原/现差异、套用/恢复/清空。
   不一次性渲染 972 行 × 59 复选框；只有展开的那一行才建编辑器。 */

function mbCEOutfitTypeDraft(e, st) {
	if (!st.ui.draft || st.ui.draft.key !== e.key) {
		st.ui.draft = { key: e.key, types: e.types.slice(), base: e.baseTypes.slice() };
	}
	return st.ui.draft;
}
function mbCEOutfitTypeDraftToggle(draft, key) {
	var i = draft.types.indexOf(key);
	if (i === -1) { draft.types.push(key); } else { draft.types.splice(i, 1); }
}
function mbCEOutfitTypeApplyWarn(e, draft) {
	if (!draft.types.length) { return "这件服装将变成「无类型」，确定套用？"; }
	var funcRemoved = e.types.some(function (t) {
		return draft.types.indexOf(t) === -1 && mbCEOutfitTypeGroupOf(t).id === "func";
	});
	return funcRemoved ? "本次会移除功能型 type（如防水 / 遮阳 / 隐身），确定套用？" : "";
}
function mbCEOutfitTypeEditorChips(panel, e, draft, st) {
	var wrap = el("div", MCE_CLS.row);
	if (!draft.types.length) {
		wrap.appendChild(el("span", MCE_CLS.err, "未选任何类型：套用后该件 type 为空。"));
	} else {
		draft.types.forEach(function (k) {
			var chip = el("span", "mce-badge mce-src", MB_CE_CAT_TYPE_ZH[k] || k);
			chip.style.cursor = "pointer";
			chip.title = "点此从草稿移除";
			chip.addEventListener("click", function () {
				mbCEOutfitTypeDraftToggle(draft, k);
				mbCEOutfitTypeRefreshEditor(panel, e, st);
			});
			wrap.appendChild(chip);
		});
	}
	panel.appendChild(wrap);
	var diff = el("div", MCE_CLS.hint, "原类型：" + mbCEOutfitTypePreview(e.baseTypes) + " · 当前：" + mbCEOutfitTypePreview(e.types) + " · 草稿：" + mbCEOutfitTypePreview(draft.types));
	if (!mbCEOutfitTypeSame(draft.types, e.types)) { diff.appendChild(el("span", "mce-badge mce-on", "未套用")); }
	panel.appendChild(diff);
}
function mbCEOutfitTypeEditorOptions(panel, e, draft, st) {
	var q = String(st.ui.typeQuery || "").trim().toLowerCase();
	var opts = mbCEOutfitTypeOptionsFor({ types: draft.types, baseTypes: e.baseTypes });
	if (q) {
		opts = opts.filter(function (o) { return (o.zh + " " + o.key).toLowerCase().indexOf(q) !== -1; });
	}
	if (!opts.length) {
		panel.appendChild(el("div", MCE_CLS.hint, "没有匹配的类型。"));
		return;
	}
	var byGroup = {};
	opts.forEach(function (o) { if (!byGroup[o.group]) { byGroup[o.group] = []; } byGroup[o.group].push(o); });
	MB_CE_OUTFIT_TYPE_GROUPS.forEach(function (g) {
		var arr = byGroup[g.id];
		if (!arr || !arr.length) { return; }
		var head = el("div", "mce-sec-title", g.zh + "（" + arr.length + "）");
		panel.appendChild(head);
		var wrap = el("div", "mce-row mce-outfit-type-types");
		arr.forEach(function (o) {
			var lab = el("label", MCE_CLS.hint);
			lab.style.marginRight = "8px";
			var cb = el("input");
			cb.type = "checkbox";
			cb.value = o.key;
			cb.checked = draft.types.indexOf(o.key) !== -1;
			cb.setAttribute("data-outfit-type-option", o.key);
			cb.addEventListener("change", function () {
				mbCEOutfitTypeDraftToggle(draft, o.key);
				mbCEOutfitTypeRefreshEditor(panel, e, st);
			});
			lab.appendChild(cb);
			lab.appendChild(el("span", "", " " + o.zh));
			wrap.appendChild(lab);
		});
		panel.appendChild(wrap);
	});
}
function mbCEOutfitTypeEditorBuild(panel, e, st) {
	var draft = mbCEOutfitTypeDraft(e, st);
	panel.appendChild(el("div", "mce-sec-title", "类型编辑 · " + e.zh + (e.overridden ? "（当前覆盖）" : "")));
	if (e.conflict) {
		panel.appendChild(el("div", MCE_CLS.err, "检测到外部模组改过这件 type，覆盖已暂停。确认后套用会以你的选择为准；也可先还原原类型。"));
	}
	mbCEOutfitTypeEditorChips(panel, e, draft, st);
	var searchRow = el("div", MCE_CLS.row);
	var search = el("input", MCE_CLS.inp);
	search.type = "search";
	search.placeholder = "搜索类型（中英 / key）";
	search.value = st.ui.typeQuery;
	search.setAttribute("data-outfit-type-editor-search", "1");
	search.addEventListener("input", function () {
		st.ui.typeQuery = search.value;
		mbCEOutfitTypeRefreshEditor(panel, e, st, true);
	});
	searchRow.appendChild(search);
	var clearQ = el("button", MCE_CLS.btn, "清空搜索");
	clearQ.type = "button";
	clearQ.addEventListener("click", function () {
		st.ui.typeQuery = "";
		mbCEOutfitTypeRefreshEditor(panel, e, st, true);
	});
	searchRow.appendChild(clearQ);
	panel.appendChild(searchRow);
	mbCEOutfitTypeEditorOptions(panel, e, draft, st);

	var actions = el("div", MCE_CLS.row);
	var apply = el("button", MCE_CLS.btn + " mce-gold", "套用类型");
	apply.type = "button";
	apply.setAttribute("data-outfit-type-apply", e.key);
	apply.addEventListener("click", function () {
		var warn = mbCEOutfitTypeApplyWarn(e, draft);
		if (warn && !window.confirm(warn)) { return; }
		var r = mbCEOutfitTypeEdit(e.key, draft.types, { includeAll: st.ui.includeAll });
		if (typeof setStatus === "function") { setStatus(r.message, r.ok ? "ok" : "err"); }
		if (r.ok) {
			st.ui.openKey = "";
			st.ui.draft = null;
			st.ui.typeQuery = "";
		}
		renderOutfit();
	});
	actions.appendChild(apply);
	var restore = el("button", MCE_CLS.btn, "恢复原类型");
	restore.type = "button";
	restore.disabled = !e.overridden;
	restore.addEventListener("click", function () {
		var r = mbCEOutfitTypeRestore(e.key, { includeAll: true });
		if (typeof setStatus === "function") { setStatus(r.message, r.ok ? "ok" : "err"); }
		st.ui.openKey = "";
		st.ui.draft = null;
		st.ui.typeQuery = "";
		renderOutfit();
	});
	actions.appendChild(restore);
	var clear = el("button", MCE_CLS.btn, "清空草稿");
	clear.type = "button";
	clear.addEventListener("click", function () {
		draft.types = [];
		mbCEOutfitTypeRefreshEditor(panel, e, st);
	});
	actions.appendChild(clear);
	var cancel = el("button", MCE_CLS.btn, "取消");
	cancel.type = "button";
	cancel.addEventListener("click", function () {
		st.ui.openKey = "";
		st.ui.draft = null;
		st.ui.typeQuery = "";
		renderOutfit();
	});
	actions.appendChild(cancel);
	panel.appendChild(actions);
	panel.appendChild(el("div", MCE_CLS.hint, "只改 type；不动 cursed / 耐久 / 颜色 / 暴露度 / 剧情解锁。套用会同步模板、穿着、衣柜副本和 carried。"));
}
function mbCEOutfitTypeRefreshEditor(panel, e, st, keepSearch) {
	panel.textContent = "";
	mbCEOutfitTypeEditorBuild(panel, e, st);
	if (keepSearch) {
		try {
			var q = panel.querySelector("[data-outfit-type-editor-search]");
			if (q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
		} catch (err) { void err; }
	}
}
function mbCEOutfitTypeRenderEditor(parent, e, st) {
	var panel = el("div", "mce-block mce-outfit-type-editor");
	panel.setAttribute("data-outfit-type-editor", e.key);
	mbCEOutfitTypeEditorBuild(panel, e, st);
	parent.appendChild(panel);
}
