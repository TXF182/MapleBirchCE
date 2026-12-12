/* 职责：服装类型工坊（07z3）写入层——模板 / 穿着 / 衣柜 / carried 同步，覆盖持久化，单件 / 批量留痕。
   原则：只改自己记录的 key，不整表 reset；外部模组改过同一件时标记冲突，不硬覆盖。
   回退处理器在 08c-undo-outfittype.js。 */

function mbCEOutfitTypeWardrobeCopies(arr, entry) {
	var out = [];
	if (!Array.isArray(arr)) { return out; }
	for (var i = 0; i < arr.length; i++) {
		if (mbCEOutfitTypeItemMatch(arr[i], entry)) { out.push({ kind: "wardrobe", item: arr[i], index: i }); }
	}
	return out;
}
function mbCEOutfitTypeCopies(V, entry) {
	if (!V || !entry) { return []; }
	var out = [];
	var worn = V.worn && V.worn[entry.slot];
	if (mbCEOutfitTypeItemMatch(worn, entry)) { out.push({ kind: "worn", item: worn, index: -1 }); }
	out = out.concat(mbCEOutfitTypeWardrobeCopies(V.wardrobe && V.wardrobe[entry.slot], entry));
	var carried = V.carried && V.carried[entry.slot];
	if (mbCEOutfitTypeItemMatch(carried, entry)) { out.push({ kind: "carried", item: carried, index: -1 }); }
	return out;
}
function mbCEOutfitTypeSetCopies(copies, types) {
	(copies || []).forEach(function (c) {
		if (c && c.item && typeof c.item === "object") { c.item.type = types.slice(); }
	});
}
function mbCEOutfitTypeSnapshot(V, entry, template, rec) {
	var copies = mbCEOutfitTypeCopies(V, entry);
	var wardrobe = [];
	copies.forEach(function (c) {
		if (c.kind === "wardrobe") { wardrobe.push({ index: c.index, types: mbCEOutfitTypeNorm(c.item.type) }); }
	});
	return {
		template: mbCEOutfitTypeNorm(template.type),
		override: rec ? mbCESnapClone(rec) : null,
		worn: (function () { var x = copies.filter(function (c) { return c.kind === "worn"; })[0]; return x ? mbCEOutfitTypeNorm(x.item.type) : null; })(),
		carried: (function () { var x = copies.filter(function (c) { return c.kind === "carried"; })[0]; return x ? mbCEOutfitTypeNorm(x.item.type) : null; })(),
		wardrobe: wardrobe
	};
}
function mbCEOutfitTypeRestoreTypes(c, before, wmap) {
	if (c.kind === "worn" && Array.isArray(before.worn)) { return before.worn; }
	if (c.kind === "carried" && Array.isArray(before.carried)) { return before.carried; }
	if (c.kind === "wardrobe" && wmap[c.index]) { return wmap[c.index]; }
	return before.template;
}
function mbCEOutfitTypeRestoreCopy(c, before, wmap) {
	if (!c || !c.item || !before) { return; }
	var t = mbCEOutfitTypeRestoreTypes(c, before, wmap);
	if (Array.isArray(t)) { c.item.type = t.slice(); }
}
function mbCEOutfitTypeRestoreCopies(V, entry, before) {
	var wmap = {};
	(before && Array.isArray(before.wardrobe) ? before.wardrobe : []).forEach(function (w) { wmap[w.index] = w.types; });
	mbCEOutfitTypeCopies(V, entry).forEach(function (c) { mbCEOutfitTypeRestoreCopy(c, before, wmap); });
}
function mbCEOutfitTypeTrace(V, key, before) {
	if (!V || !before) { return; }
	if (!V.mbCE_wrote || typeof V.mbCE_wrote !== "object") { V.mbCE_wrote = {}; }
	var path = "outfittype:" + key;
	V.mbCE_wrote[path] = { type: "outfittype", modId: "vanilla", path: path, key: key, before: before, t: Date.now() };
	if (typeof mbCEWroteTrim === "function") { mbCEWroteTrim(V); }
}
function mbCEOutfitTypeBatchTrace(V, items) {
	if (!V || !items.length) { return null; }
	if (!V.mbCE_wrote || typeof V.mbCE_wrote !== "object") { V.mbCE_wrote = {}; }
	var path = "outfittype-batch:" + Date.now().toString(36);
	V.mbCE_wrote[path] = { type: "outfittype", modId: "vanilla", path: path, batch: true, items: items, t: Date.now() };
	if (typeof mbCEWroteTrim === "function") { mbCEWroteTrim(V); }
	return path;
}
function mbCEOutfitTypePutOverride(st, entry, types, base) {
	if (!st) { return; }
	if (mbCEOutfitTypeSame(types, base)) {
		try { delete st.overrides[entry.key]; } catch (e) { st.overrides[entry.key] = undefined; }
		return;
	}
	st.overrides[entry.key] = {
		slot: entry.slot, variable: entry.variable, name: entry.name,
		types: types.slice(), base: base.slice(), conflict: false, seen: null, t: Date.now()
	};
}
function mbCEOutfitTypeApplyOne(entry, types, opts) {
	var st = mbCEOutfitTypeState();
	var V = mbCEOutfitTypeV();
	if (!st || !V) { return { ok: false, message: "存档变量不可用（尚未读档）" }; }
	var template = mbCEOutfitFind(entry);
	if (!template) { return { ok: false, message: "找不到服装模板：" + entry.key }; }
	var rec = mbCEOutfitTypeRecord(entry.key);
	var base = rec ? rec.base.slice() : mbCEOutfitTypeNorm(template.type);
	var next = mbCEOutfitTypeNorm(types);
	var copies = mbCEOutfitTypeCopies(V, entry);
	var stale = copies.some(function (c) { return !mbCEOutfitTypeSame(c.item.type, next); });
	var changed = !mbCEOutfitTypeSame(template.type, next) || stale;
	if (!changed) { return { ok: true, changed: false, same: true, key: entry.key, message: "类型未变化" }; }
	var before = mbCEOutfitTypeSnapshot(V, entry, template, rec);
	template.type = next.slice();
	mbCEOutfitTypeSetCopies(copies, next);
	mbCEOutfitTypePutOverride(st, entry, next, base);
	if (!opts || opts.trace !== false) { mbCEOutfitTypeTrace(V, entry.key, before); }
	return { ok: true, changed: true, same: false, key: entry.key, message: "已改写「" + entry.zh + "」类型（" + next.length + " 项）" };
}
function mbCEOutfitTypeEdit(key, types, opts) {
	var guard = mbCEPureGuard("服装类型");
	if (guard) { return guard; }
	var entry = mbCEOutfitTypeFind(key, opts);
	if (!entry) { return { ok: false, message: "找不到服装：" + key } };
	return mbCEOutfitTypeApplyOne(entry, types, opts);
}
function mbCEOutfitTypeRestore(key, opts) {
	var guard = mbCEPureGuard("服装类型");
	if (guard) { return guard; }
	var rec = mbCEOutfitTypeRecord(key);
	if (!rec) { return { ok: true, changed: false, message: "该件没有类型覆盖" }; }
	var entry = mbCEOutfitTypeFind(key, opts);
	if (!entry) { return { ok: false, message: "找不到服装模板：" + key }; }
	var r = mbCEOutfitTypeApplyOne(entry, rec.base, { includeAll: true, trace: false });
	if (!r.ok) { return r; }
	var st = mbCEOutfitTypeState();
	if (st) { try { delete st.overrides[key]; } catch (e) { st.overrides[key] = undefined; } }
	var V = mbCEOutfitTypeV();
	if (V && V.mbCE_wrote) { try { delete V.mbCE_wrote["outfittype:" + key]; } catch (e2) { V.mbCE_wrote["outfittype:" + key] = undefined; } }
	return { ok: true, changed: true, key: key, message: "已恢复「" + entry.zh + "」原始类型" };
}
function mbCEOutfitTypeRestoreAll() {
	var guard = mbCEPureGuard("服装类型");
	if (guard) { return guard; }
	var st = mbCEOutfitTypeState();
	if (!st) { return { ok: false, message: "存档变量不可用（尚未读档）" }; }
	var keys = Object.keys(st.overrides);
	if (!keys.length) { return { ok: true, changed: 0, message: "没有已修改的服装类型" }; }
	var items = [], V = mbCEOutfitTypeV();
	keys.forEach(function (key) {
		var rec = mbCEOutfitTypeRecord(key);
		var entry = mbCEOutfitTypeFind(key, { includeAll: true });
		if (!rec || !entry) { return; }
		var template = mbCEOutfitFind(entry);
		if (!template) { return; }
		items.push({ key: key, before: mbCEOutfitTypeSnapshot(V, entry, template, rec) });
		template.type = rec.base.slice();
		mbCEOutfitTypeSetCopies(mbCEOutfitTypeCopies(V, entry), rec.base);
	});
	keys.forEach(function (key) { try { delete st.overrides[key]; } catch (e) { st.overrides[key] = undefined; } });
	if (V && V.mbCE_wrote) {
		Object.keys(V.mbCE_wrote).forEach(function (k) {
			var r = V.mbCE_wrote[k];
			if (r && r.type === "outfittype") { try { delete V.mbCE_wrote[k]; } catch (e2) { V.mbCE_wrote[k] = undefined; } }
		});
	}
	if (items.length) { mbCEOutfitTypeBatchTrace(V, items); }
	return { ok: true, changed: items.length, count: items.length, message: "已还原全部服装类型（" + items.length + " 件）" };
}
function mbCEOutfitTypeUndoOne(V, it) {
	if (!it || !it.before) { return false; }
	var entry = mbCEOutfitTypeFind(it.key, { includeAll: true });
	if (!entry) { return false; }
	var template = mbCEOutfitFind(entry);
	if (!template) { return false; }
	if (Array.isArray(it.before.template)) { template.type = it.before.template.slice(); }
	mbCEOutfitTypeRestoreCopies(V, entry, it.before);
	var st = mbCEOutfitTypeState();
	if (st) {
		if (it.before.override) { st.overrides[it.key] = mbCESnapClone(it.before.override); }
		else { try { delete st.overrides[it.key]; } catch (e) { st.overrides[it.key] = undefined; } }
	}
	return true;
}
function mbCEOutfitTypeUndoClearTrace(V, rec) {
	if (V.mbCE_wrote && rec.path) { try { delete V.mbCE_wrote[rec.path]; } catch (e) { V.mbCE_wrote[rec.path] = undefined; } }
}
function mbCEOutfitTypeUndo(rec) {
	try {
		if (!rec || rec.type !== "outfittype") { return { ok: false, message: "不是服装类型留痕" } };
		var V = mbCEOutfitTypeV();
		if (!V) { return { ok: false, message: "存档变量不可用" }; }
		var items = rec.batch ? (Array.isArray(rec.items) ? rec.items : []) : [{ key: rec.key, before: rec.before }];
		var n = 0;
		items.forEach(function (it) { if (mbCEOutfitTypeUndoOne(V, it)) { n += 1; } });
		mbCEOutfitTypeUndoClearTrace(V, rec);
		return { ok: n > 0, count: n, message: n > 0 ? ("已回退服装类型（" + n + " 件）") : "没有可回退内容" };
	} catch (e) { return { ok: false, message: "服装类型回退异常：" + mbCEErr(e) }; }
}
function mbCEOutfitTypeBatch(keys, type, mode) {
	var guard = mbCEPureGuard("服装类型");
	if (guard) { return guard; }
	if (!type || (mode !== "add" && mode !== "remove")) { return { ok: false, message: "批量类型参数不完整" }; }
	var list = Array.isArray(keys) ? keys : [];
	var V = mbCEOutfitTypeV();
	if (!V) { return { ok: false, message: "存档变量不可用" }; }
	var items = [], changed = 0, same = 0;
	list.forEach(function (key) {
		var entry = mbCEOutfitTypeFind(key, { includeAll: true });
		if (!entry) { return; }
		var template = mbCEOutfitFind(entry);
		if (!template) { return; }
		var next = mbCEOutfitTypeNorm(template.type);
		if (mode === "add" && next.indexOf(type) === -1) { next.push(type); }
		if (mode === "remove") { next = next.filter(function (t) { return t !== type; }); }
		if (mbCEOutfitTypeSame(next, template.type)) { same += 1; return; }
		var rec = mbCEOutfitTypeRecord(key);
		var before = mbCEOutfitTypeSnapshot(V, entry, template, rec);
		var base = rec ? rec.base.slice() : mbCEOutfitTypeNorm(template.type);
		template.type = next.slice();
		mbCEOutfitTypeSetCopies(mbCEOutfitTypeCopies(V, entry), next);
		var st = mbCEOutfitTypeState();
		if (st) { mbCEOutfitTypePutOverride(st, entry, next, base); }
		items.push({ key: key, before: before });
		changed += 1;
	});
	if (!items.length) { return { ok: true, changed: 0, same: same, message: "没有类型变化（未变化 " + same + " 件）" }; }
	var path = mbCEOutfitTypeBatchTrace(V, items);
	return { ok: true, changed: changed, same: same, path: path, message: "批量" + (mode === "add" ? "加" : "去") + "「" + type + "」：写入 " + changed + " 件，未变化 " + same + " 件" };
}
function mbCEOutfitTypeApplyTick() {
	var st = mbCEOutfitTypeState();
	var V = mbCEOutfitTypeV();
	if (!st || !V) { return { ok: false, changed: 0 }; }
	var keys = Object.keys(st.overrides), changed = 0;
	keys.forEach(function (key) {
		var rec = mbCEOutfitTypeRecord(key);
		if (!rec) { return; }
		var entry = mbCEOutfitTypeFind(key, { includeAll: true });
		if (!entry) { rec.missing = true; return; }
		var template = mbCEOutfitFind(entry);
		if (!template) { rec.missing = true; return; }
		rec.missing = false;
		var current = mbCEOutfitTypeNorm(template.type);
		if (mbCEOutfitTypeSame(current, rec.types)) {
			rec.conflict = false; rec.seen = null;
			mbCEOutfitTypeSetCopies(mbCEOutfitTypeCopies(V, entry), rec.types);
			return;
		}
		if (mbCEOutfitTypeSame(current, rec.base)) {
			template.type = rec.types.slice();
			mbCEOutfitTypeSetCopies(mbCEOutfitTypeCopies(V, entry), rec.types);
			rec.conflict = false; rec.seen = null; changed += 1;
			return;
		}
		rec.conflict = true; rec.seen = current;
	});
	return { ok: true, changed: changed };
}
function mbCEOutfitTypeLastBatch() {
	var V = mbCEOutfitTypeV(), best = null;
	if (!V || !V.mbCE_wrote) { return null; }
	Object.keys(V.mbCE_wrote).forEach(function (k) {
		var r = V.mbCE_wrote[k];
		if (r && r.type === "outfittype" && r.batch && (!best || (r.t || 0) > (best.t || 0))) { best = r; }
	});
	return best;
}
function mbCEOutfitTypeTickSafe() {
	try { mbCEOutfitTypeApplyTick(); } catch (e) { void e; }
}
