/* 职责：服装库写操作（07z2）——成套入柜 / 特殊 135 入柜+解锁+补故事 / 批量回退。
   与 CE 的差异：先干跑预检（去重、已拥有、容量、配套件），再一次性写入；
   每件加 mbCE_cat 批次标记，回退只移除本批仍在衣柜的件，不误删玩家原有同款。
   不直接穿 genitals；26 件束缚仍保留原专页，这里按普通目录处理（可选解锁副本）。 */

function mbCEOutfitCatText(v, d) {
	return typeof v === "string" ? v : d;
}
function mbCEOutfitCatEnum(v, allowed, d) {
	return allowed.indexOf(v) !== -1 ? v : d;
}
function mbCEOutfitCatPageSize(v) {
	return v === 20 || v === 100 ? v : 50;
}

function mbCEOutfitCatState() {
	var V = getV();
	if (!V) { return null; }
	if (!V.mbCE_outfitcat || typeof V.mbCE_outfitcat !== "object") { V.mbCE_outfitcat = {}; }
	var st = V.mbCE_outfitcat;
	st.autoExpand = st.autoExpand !== false;
	st.unlockCursed = st.unlockCursed === true;
	st.colorMode = mbCEOutfitCatEnum(st.colorMode, ["random", "custom"], "original");
	st.colour = mbCEOutfitCatText(st.colour, "");
	st.accColour = mbCEOutfitCatText(st.accColour, "");
	st.pattern = mbCEOutfitCatText(st.pattern, "");
	st.pageSize = mbCEOutfitCatPageSize(st.pageSize);
	st.page = Math.max(1, parseInt(st.page, 10) || 1);
	st.query = mbCEOutfitCatText(st.query, "");
	st.cat = mbCEOutfitCatText(st.cat, "") || "all";
	st.type = mbCEOutfitCatText(st.type, "");
	st.set = mbCEOutfitCatText(st.set, "");
	st.owned = mbCEOutfitCatEnum(st.owned, ["owned", "missing"], "all");
	return st;
}

function mbCEOutfitCatColours() {
	var s = mbCEOutfitSetup();
	try {
		if (s && s.colours && Array.isArray(s.colours.clothes) && s.colours.clothes.length) { return s.colours.clothes.slice(); }
	} catch (e) { void e; }
	return ["black", "blue", "brown", "green", "pink", "purple", "red", "tangerine", "teal"];
}
function mbCEOutfitCatColourZh(c) {
	var map = { black: "黑", blue: "蓝", brown: "棕", green: "绿", pink: "粉", purple: "紫", red: "红", tangerine: "橘", teal: "青", white: "白", grey: "灰", gray: "灰", yellow: "黄", orange: "橙", gold: "金", silver: "银" };
	return map[c] || c;
}

/* owned 映射缓存：按 V 引用 + 衣柜指纹失效；衣柜增删副本后指纹变化自动重算。 */
/** @type {{ V: any, sig: string, map: any, hits: number }} */
var mbCECatOwnedCache = { V: null, sig: "", map: null, hits: 0 };
function mbCEWardrobeSig(w) {
	var parts = [];
	MB_CE_CAT_SLOTS.forEach(function (sd) {
		var arr = w && Array.isArray(w[sd.id]) ? w[sd.id] : [];
		parts.push(sd.id + ":" + arr.map(function (it) { return (it.variable || "") + "@" + (it.name || ""); }).join(","));
	});
	return parts.join("|");
}
function mbCEOutfitCatOwnedMap(V, w) {
	var sig = mbCEWardrobeSig(w);
	if (mbCECatOwnedCache.map && mbCECatOwnedCache.V === V && mbCECatOwnedCache.sig === sig) { mbCECatOwnedCache.hits += 1; return mbCECatOwnedCache.map; }
	var map = {};
	MB_CE_CAT_SLOTS.forEach(function (sd) {
		var arr = w && Array.isArray(w[sd.id]) ? w[sd.id] : [];
		arr.forEach(function (it) {
			if (it && it.name) { map[sd.id + "|" + (it.variable || "") + "|" + it.name] = true; }
		});
	});
	mbCECatOwnedCache.V = V;
	mbCECatOwnedCache.sig = sig;
	mbCECatOwnedCache.map = map;
	return map;
}
function mbCECatCacheInfo() { return { buildHits: mbCECatCache.buildHits, ownedHits: mbCECatOwnedCache.hits }; }
function mbCEOutfitCatIsOwned(entry, owned) {
	if (!entry) { return false; }
	var key = entry.slot + "|" + (entry.variable || "") + "|" + entry.name;
	if (owned[key]) { return true; }
	/* 兜底仅当条目自身 variable 也为空时成立：同槽同名、variable 一方缺失/不同的两件
	   （gag / gagfetish）不允许跨 variable 互相判已拥有。 */
	if (!entry.variable) { return !!owned[entry.slot + "||" + entry.name]; }
	return false;
}

function mbCEOutfitCatFindCompanion(slot, name) {
	var s = mbCEOutfitSetup();
	if (!s || !s.clothes || !name) { return null; }
	var arr = s.clothes[slot];
	if (!Array.isArray(arr)) { return null; }
	var fallback = null;
	for (var i = 0; i < arr.length; i++) {
		var it = arr[i];
		if (!it || it.name !== name) { continue; }
		if (!it.modder) { return it; }
		if (!fallback) { fallback = it; }
	}
	return fallback;
}

function mbCEOutfitCatPick(list, mode, wanted) {
	if (!Array.isArray(list) || !list.length) { return undefined; }
	if (mode === "random") { return list[Math.floor(Math.random() * list.length)]; }
	if (mode === "custom" && wanted && list.indexOf(wanted) !== -1) { return wanted; }
	return list[0];
}

function mbCEOutfitCatOptionsOf(template, key) {
	return Array.isArray(template[key]) && template[key].length ? template[key] : null;
}
function mbCEOutfitCatSpec(template, opts) {
	var o = opts || {};
	var mode = o.colorMode || "original";
	var spec = { colour: undefined, accessory_colour: undefined, pattern: undefined };
	var colours = mbCEOutfitCatOptionsOf(template, "colour_options");
	var accessories = mbCEOutfitCatOptionsOf(template, "accessory_colour_options");
	var patterns = mbCEOutfitCatOptionsOf(template, "pattern_options");
	if (colours) { spec.colour = mbCEOutfitCatPick(colours, mode, o.colour); }
	if (accessories) { spec.accessory_colour = mbCEOutfitCatPick(accessories, mode, o.accColour); }
	if (patterns) { spec.pattern = mbCEOutfitCatPick(patterns, mode, o.pattern); }
	return spec;
}

/** @returns {any} 计划对象字段随失败分支不同，调用方按 ok 收窄 */
function mbCEOutfitCatPlan(entries, opts) {
	var s = mbCEOutfitSetup(), V = getV();
	var w = mbCEOutfitWardrobe(V);
	if (!s || !s.clothes || !V || !w) { return { ok: false, message: "存档或服装表不可用（尚未读档）" }; }
	var owned = mbCEOutfitCatOwnedMap(V, w);
	var wanted = {}, order = [], missing = [];
	function addItem(slot, template, rootKey, depth) {
		if (!template || !template.name || !template.variable) { return; }
		if (mbCEOutfitCatSkip(template.name)) { return; }
		var key = slot + "|" + template.variable + "|" + template.name;
		if (wanted[key]) { return; }
		wanted[key] = { slot: slot, template: template, rootKey: rootKey, depth: depth };
		order.push(wanted[key]);
		if (depth < 3 && template.outfitPrimary && typeof template.outfitPrimary === "object") {
			Object.keys(template.outfitPrimary).forEach(function (cslot) {
				var cname = template.outfitPrimary[cslot];
				var comp = mbCEOutfitCatFindCompanion(cslot, cname);
				if (comp) { addItem(cslot, comp, rootKey, depth + 1); }
				else { missing.push(cslot + ":" + cname); }
			});
		}
	}
	(entries || []).forEach(function (e) {
		var t = mbCEOutfitFind(e);
		if (!t) { missing.push(e.slot + ":" + e.name); return; }
		addItem(e.slot, t, e.key, 0);
	});
	var add = [], skippedOwned = 0, roots = 0;
	order.forEach(function (p) {
		if (mbCEOutfitCatIsOwned({ slot: p.slot, variable: p.template.variable, name: p.template.name }, owned)) {
			skippedOwned += 1;
			return;
		}
		if (p.depth === 0) { roots += 1; }
		p.spec = mbCEOutfitCatSpec(p.template, opts || {});
		add.push(p);
	});
	var need = {}, counts = {};
	MB_CE_CAT_SLOTS.forEach(function (sd) { counts[sd.id] = Array.isArray(w[sd.id]) ? w[sd.id].length : 0; need[sd.id] = 0; });
	add.forEach(function (p) { if (need[p.slot] !== undefined) { need[p.slot] += 1; } });
	/** @type {number|undefined} */
	var spaceBefore = Number(w.space);
	if (!Number.isFinite(spaceBefore)) { spaceBefore = undefined; }
	var expanded = [], capacityFail = [];
	MB_CE_CAT_SLOTS.forEach(function (sd) {
		var cap = Number(w.space);
		if (!isFinite(cap) || cap <= 0) { return; }
		if (counts[sd.id] + need[sd.id] <= cap) { return; }
		if (opts && opts.autoExpand !== false) {
			w.space = Math.max(1000, counts[sd.id] + need[sd.id] + 10, cap);
			expanded.push(sd.zh + "→" + w.space);
		} else {
			capacityFail.push(sd.zh + " 需 " + (counts[sd.id] + need[sd.id]) + " / 容量 " + cap);
		}
	});
	if (capacityFail.length) {
		return { ok: false, message: "衣柜容量不足：" + capacityFail.join("；") + "。可在上方开启自动扩容，或先扩大衣柜。" };
	}
	return {
		ok: true, add: add, order: order, owned: owned, skippedOwned: skippedOwned,
		roots: roots, companions: add.length - roots, missing: missing, expanded: expanded,
		slots: need, spaceBefore: spaceBefore,
		stats: { total: (entries || []).length, toAdd: add.length }
	};
}

function mbCEOutfitCatTrim(item) {
	try {
		if (typeof window !== "undefined" && typeof window.clothesDataTrimmer === "function") { window.clothesDataTrimmer(item); return; }
	} catch (e) { void e; }
	["name_cap", "iconFile", "colour_options", "accessory_colour_options", "pattern_colour_options", "pattern_options", "cost", "description", "outfitPrimary", "outfitSecondary"].forEach(function (k) { delete item[k]; });
}
function mbCEOutfitCatHasColour(list, value) {
	return value !== undefined && Array.isArray(list) && list.indexOf(value) !== -1;
}
function mbCEOutfitCatApplyColours(item, spec) {
	if (!spec) { return; }
	if (mbCEOutfitCatHasColour(item.colour_options, spec.colour)) { item.colour = spec.colour; }
	if (mbCEOutfitCatHasColour(item.accessory_colour_options, spec.accessory_colour)) { item.accessory_colour = spec.accessory_colour; }
	if (mbCEOutfitCatHasColour(item.pattern_options, spec.pattern)) { item.pattern = spec.pattern; }
}
function mbCEOutfitCatApplyOne(V, w, p, batch, unlockCursed) {
	var arr = mbCEYanlingWardrobeSlot(w, p.slot);
	if (!arr) { return false; }
	var item = mbCEOutfitDeep(p.template);
	if (!item) { return false; }
	item.mbCE_cat = batch;
	mbCEOutfitCatApplyColours(item, p.spec);
	if (unlockCursed && item.cursed) { item.cursed = 0; }
	mbCEOutfitCatTrim(item);
	arr.push(item);
	return true;
}
function mbCEOutfitCatRecord(V, plan, batch, op, added, extra) {
	if (!V) { return; }
	if (!V.mbCE_wrote || typeof V.mbCE_wrote !== "object") { V.mbCE_wrote = {}; }
	var planRoots = 0, planComp = 0, planSlots = {}, planSpace = undefined;
	if (plan) { planRoots = plan.roots; planComp = plan.companions; planSlots = plan.slots; planSpace = plan.spaceBefore; }
	/** @type {any} */
	var rec = {
		type: "outfitcat", op: op, path: "outfitcat:" + op + ":" + batch, batch: batch,
		count: added.length, roots: planRoots, companions: planComp,
		slots: planSlots, spaceBefore: planSpace, t: Date.now()
	};
	if (added.length <= 120) { rec.keys = added.map(function (p) { return p.slot + "|" + p.template.variable + "|" + p.template.name; }); }
	if (extra) { Object.keys(extra).forEach(function (k) { rec[k] = extra[k]; }); }
	V.mbCE_wrote[rec.path] = rec;
	if (typeof mbCEWroteTrim === "function") { mbCEWroteTrim(V); }
}

function mbCEOutfitCatAddEmpty(label, plan) {
	var msg = (label || "服装获取") + "：没有需要新增的件（已拥有 " + plan.skippedOwned + " 件）";
	if (plan.missing.length) { msg += "；缺模板 " + plan.missing.length + " 条"; }
	return { ok: true, count: 0, message: msg };
}
function mbCEOutfitCatAddMsg(label, added, plan) {
	var msg = (label || "服装获取") + "：新增 " + added.length + " 件（主件 " + plan.roots + " / 配套 " + plan.companions + "）";
	if (plan.skippedOwned) { msg += "；已拥有跳过 " + plan.skippedOwned; }
	if (plan.expanded.length) { msg += "；扩容 " + plan.expanded.join("、"); }
	if (plan.missing.length) { msg += "；缺模板 " + plan.missing.slice(0, 3).join("、") + (plan.missing.length > 3 ? " 等 " + plan.missing.length + " 条" : ""); }
	return msg;
}
function mbCEOutfitCatAdd(entries, opts, label) {
	var guard = mbCEPureGuard("服装获取");
	if (guard) { return guard; }
	var V = getV(), w = mbCEOutfitWardrobe(V);
	if (!V || !w) { return { ok: false, message: "存档或衣柜不可用（尚未读档）" }; }
	/* 批次开始前先快照原始容量：预检/计划阶段可能已自动扩容，留痕要还原的是入柜前容量。 */
	/** @type {number|undefined} */
	var origSpace = Number(w.space);
	if (!Number.isFinite(origSpace)) { origSpace = undefined; }
	var plan = mbCEOutfitCatPlan(entries, opts || {});
	if (!plan.ok) { return plan; }
	if (!plan.add.length) { return mbCEOutfitCatAddEmpty(label, plan); }
	var batch = "cat-" + Date.now().toString(36) + "-" + Math.floor(Math.random() * 1e6).toString(36);
	var added = [];
	plan.add.forEach(function (p) { if (mbCEOutfitCatApplyOne(V, w, p, batch, !!(opts && opts.unlockCursed))) { added.push(p); } });
	mbCEOutfitCatRecord(V, plan, batch, "add", added, { spaceBefore: origSpace });
	return { ok: true, count: added.length, batch: batch, roots: plan.roots, companions: plan.companions, message: mbCEOutfitCatAddMsg(label, added, plan) };
}
function mbCEOutfitCatAddAll(opts) {
	return mbCEOutfitCatAdd(mbCEOutfitCatBuild(), opts, "全部服装");
}
function mbCEOutfitCatAddCategory(catId, opts) {
	var list = mbCEOutfitCatBuild().filter(function (e) { return e.cat === catId; });
	return mbCEOutfitCatAdd(list, opts || {}, "本类服装");
}
function mbCEOutfitCatAddOne(entry, opts) {
	return mbCEOutfitCatAdd([entry], opts || {}, "单件获取");
}

function mbCEOutfitCatClone(v) {
	if (v && typeof v === "object") { return mbCEOutfitDeep(v); }
	return v;
}
function mbCEOutfitCatStoryKeyMap() {
	var keys = {};
	function collect(map) {
		Object.keys(map).forEach(function (k) {
			map[k].forEach(function (c) { if (c && c.key) { keys[c.key] = true; } });
		});
	}
	collect(SPECIAL_CLOTHES_SET_COND);
	collect(SPECIAL_CLOTHES_ITEM_COND);
	return keys;
}
function mbCEOutfitCatSnapshotStories(V, keys) {
	var out = {};
	Object.keys(keys).forEach(function (k) {
		out[k] = { had: Object.prototype.hasOwnProperty.call(V, k), value: mbCEOutfitCatClone(V[k]) };
	});
	return out;
}
function mbCEOutfitCatAuditBefore(V, key) {
	if (!V.mbCE_wrote || !V.mbCE_wrote[key]) { return null; }
	return { value: mbCEOutfitDeep(V.mbCE_wrote[key]) };
}
function mbCEOutfitCatRestoreAudit(V, audit) {
	if (!V.mbCE_wrote) { return; }
	if (audit) { V.mbCE_wrote["cheat:global:unlockClothes"] = audit.value; return; }
	try { delete V.mbCE_wrote["cheat:global:unlockClothes"]; } catch (e) { V.mbCE_wrote["cheat:global:unlockClothes"] = undefined; }
}
function mbCEOutfitCatAutoExpand(state) {
	return !state || state.autoExpand !== false;
}
function mbCEOutfitCatSpecialMsg(added, plan, unlocked, stories) {
	var msg = "特殊服装：入柜 " + added.length + " 件（主件 " + plan.roots + " / 配套 " + plan.companions + "）+ 解锁 " + unlocked + " 款 + 补故事 " + stories + " 项";
	if (plan.skippedOwned) { msg += "；已有跳过 " + plan.skippedOwned; }
	if (plan.missing.length) { msg += "；缺模板 " + plan.missing.length + " 条"; }
	return msg;
}
function mbCEOutfitCatSpecial() {
	var guard = mbCEPureGuard("特殊服装");
	if (guard) { return guard; }
	var V = getV(), w = mbCEOutfitWardrobe(V);
	if (!V || !w) { return { ok: false, message: "存档或衣柜不可用（尚未读档）" }; }
	var list = mbCEOutfitCatBuild().filter(function (e) { return e.special; });
	var plan = mbCEOutfitCatPlan(list, { autoExpand: mbCEOutfitCatAutoExpand(mbCEOutfitCatState()), colorMode: "original" });
	if (!plan.ok) { return plan; }
	var beforeSpecial = mbCEOutfitCatClone(V.specialClothes) || [];
	var beforeStories = mbCEOutfitCatSnapshotStories(V, mbCEOutfitCatStoryKeyMap());
	var audit = mbCEOutfitCatAuditBefore(V, "cheat:global:unlockClothes");
	var unlocked = 0, stories = 0;
	try {
		var r = globalUnlockClothes();
		unlocked = r.unlocked || 0;
		stories = r.stories || 0;
	} catch (e) { /* 解锁异常仍继续入柜，回退记录能还原已写入部分 */ }
	/* globalUnlockClothes 的 batch 审计由本组合的 outfitcat 留痕替代，避免回退后残留孤儿记录。 */
	mbCEOutfitCatRestoreAudit(V, audit);
	var batch = "cat-special-" + Date.now().toString(36);
	var added = [];
	plan.add.forEach(function (p) { if (mbCEOutfitCatApplyOne(V, w, p, batch, false)) { added.push(p); } });
	mbCEOutfitCatRecord(V, plan, batch, "special", added, { beforeSpecial: beforeSpecial, beforeStories: beforeStories });
	return { ok: true, count: added.length, unlocked: unlocked, stories: stories, batch: batch, message: mbCEOutfitCatSpecialMsg(added, plan, unlocked, stories) };
}

function mbCEOutfitCatRestoreSpecial(V, rec) {
	if (Array.isArray(rec.beforeSpecial)) { V.specialClothes = mbCEOutfitDeep(rec.beforeSpecial) || []; }
	var stories = rec.beforeStories || {};
	Object.keys(stories).forEach(function (k) {
		var b = stories[k];
		if (b && b.had) { V[k] = mbCEOutfitCatClone(b.value); }
		else { try { delete V[k]; } catch (e) { V[k] = undefined; } }
	});
}
function mbCEOutfitCatRestoreSpace(rec, w) {
	if (rec.spaceBefore === undefined || !Number.isFinite(Number(rec.spaceBefore))) { return; }
	var slotCount = 0;
	MB_CE_CAT_SLOTS.forEach(function (sd) { slotCount += Array.isArray(w[sd.id]) ? w[sd.id].length : 0; });
	w.space = Math.max(Number(rec.spaceBefore), slotCount);
}
function mbCEOutfitCatUndo(rec) {
	var V = getV(), w = mbCEOutfitWardrobe(V);
	if (!V || !w || !rec || !rec.batch) { return { ok: false, message: "回退记录不可用" }; }
	var removed = 0;
	MB_CE_CAT_SLOTS.forEach(function (sd) {
		var arr = w[sd.id];
		if (!Array.isArray(arr)) { return; }
		for (var i = arr.length - 1; i >= 0; i--) {
			if (arr[i] && arr[i].mbCE_cat === rec.batch) { arr.splice(i, 1); removed += 1; }
		}
	});
	if (rec.op === "special") { mbCEOutfitCatRestoreSpecial(V, rec); }
	/* 还原本批自动扩容前的衣柜容量（仅当本批留有扩容前快照；不低于现有件数下限）。 */
	mbCEOutfitCatRestoreSpace(rec, w);
	if (V.mbCE_wrote && rec.path) { delete V.mbCE_wrote[rec.path]; }
	return { ok: true, removed: removed, restoredStories: rec.op === "special", message: "已回退服装库批次：移除 " + removed + " 件" + (rec.op === "special" ? "，特殊解锁与故事条件已还原" : "") };
}
function mbCEOutfitCatLastBatch() {
	var V = getV();
	if (!V || !V.mbCE_wrote) { return null; }
	var best = null;
	Object.keys(V.mbCE_wrote).forEach(function (k) {
		var r = V.mbCE_wrote[k];
		if (r && r.type === "outfitcat" && (!best || (r.t || 0) > (best.t || 0))) { best = r; }
	});
	return best;
}
function mbCEOutfitCatUndoLast() {
	var rec = mbCEOutfitCatLastBatch();
	if (!rec) { return { ok: false, message: "没有可回退的服装库批次" }; }
	return mbCEOutfitCatUndo(rec);
}
function mbCEOutfitCatStatus() {
	var V = getV(), w = mbCEOutfitWardrobe(V);
	var cat = mbCEOutfitCatBuild();
	var st = /** @type {any} */ (mbCEOutfitCatStats(cat));
	var owned = mbCEOutfitCatOwnedMap(V, w);
	var ownedCount = 0;
	cat.forEach(function (e) { if (mbCEOutfitCatIsOwned(e, owned)) { ownedCount += 1; } });
	st.owned = ownedCount;
	st.missing = cat.length - ownedCount;
	st.last = mbCEOutfitCatLastBatch();
	return st;
}
