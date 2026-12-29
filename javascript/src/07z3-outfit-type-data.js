/* 职责：服装类型工坊（07z3）只读数据层——全槽索引 / 类型选项 / 中文标签 / 覆盖状态 / 目录条目。
   键统一 slot|variable|name，同槽同名不同 variable、跨槽同名都各自独立。
   默认只读运行时目录中的可入柜件；includeAll 才展开全量定义（含 naked / 毛巾 / 未启用 over 层）。 */

var MB_CE_OUTFIT_TYPE_GROUPS = [
	{ id: "base", zh: "基础", keys: ["normal", "formal", "school", "costume", "sleep", "swim", "athletic", "dance", "maid", "serving", "holy", "dark", "cool", "glasses", "hat", "mask", "bookbag", "fishing_rod"] },
	{ id: "func", zh: "功能", keys: ["waterproof", "rainproof", "shade", "stealthy", "unstealthy", "hidden", "heavy", "constricting", "chest_bind", "pushup", "torso_covering", "face_covering", "lower_covering", "overalls", "bellyHide", "bellyShow", "sticky", "sticky_fingers", "shrinking", "rugged", "heels", "riding", "diving", "asylum", "prison"] },
	{ id: "special", zh: "特殊", keys: ["fetish", "bimbo", "pimp", "eerie", "enchanting", "esoteric", "curious", "chastity", "cage", "binding", "gag", "blindfold", "leash", "shackle", "strap-on", "naked"] }
];
var MB_CE_OUTFIT_TYPE_GROUP_MAP = {};
MB_CE_OUTFIT_TYPE_GROUPS.forEach(function (g) { g.keys.forEach(function (k) { MB_CE_OUTFIT_TYPE_GROUP_MAP[k] = g; }); });

var MB_CE_OUTFIT_TYPE_SLOT_ZH = {
	upper: "上装", lower: "下装", under_upper: "内衣上", under_lower: "内衣下", head: "头部",
	face: "面部", neck: "颈部", hands: "手部", handheld: "手持", legs: "腿部",
	feet: "足部", genitals: "生殖器", over_upper: "外套上", over_lower: "外套下", over_head: "外套头"
};

function mbCEOutfitTypeNorm(types) {
	var out = [], seen = {};
	var arr = Array.isArray(types) ? types : (typeof types === "string" ? [types] : []);
	arr.forEach(function (t) {
		if (typeof t !== "string" || !t || seen[t]) { return; }
		seen[t] = true;
		out.push(t);
	});
	return out;
}
/* 白名单过滤：剔除不在已知类型表内的游离标签（持久化 override / 未来调用方可能传入未知字符串）。 */
function mbCEOutfitTypeKnown(types) {
	var known = mbCEOutfitTypeAllKeys(), set = {}, i;
	for (i = 0; i < known.length; i++) { set[known[i]] = true; }
	return mbCEOutfitTypeNorm(types).filter(function (t) { return !!set[t]; });
}
function mbCEOutfitTypeSame(a, b) {
	var x = mbCEOutfitTypeNorm(a).slice().sort();
	var y = mbCEOutfitTypeNorm(b).slice().sort();
	if (x.length !== y.length) { return false; }
	for (var i = 0; i < x.length; i++) { if (x[i] !== y[i]) { return false; } }
	return true;
}
function mbCEOutfitTypeV() {
	var V = getV();
	if (!V || typeof V !== "object") { return null; }
	if (typeof hasV === "function" && hasV()) { return V; }
	return Object.keys(V).length ? V : null;
}
function mbCEOutfitTypeDict(v) {
	return (v && typeof v === "object" && !Array.isArray(v)) ? v : {};
}
function mbCEOutfitTypeUI(ui) {
	ui.query = typeof ui.query === "string" ? ui.query : "";
	ui.slot = typeof ui.slot === "string" ? ui.slot : "";
	ui.cat = typeof ui.cat === "string" ? ui.cat : "all";
	ui.onlyModified = ui.onlyModified === true;
	ui.includeAll = ui.includeAll === true;
	ui.openKey = typeof ui.openKey === "string" ? ui.openKey : "";
	ui.typeQuery = typeof ui.typeQuery === "string" ? ui.typeQuery : "";
	ui.page = Math.max(1, parseInt(ui.page, 10) || 1);
	mbCEOutfitTypeUIPageSize(ui);
}
function mbCEOutfitTypeUIPageSize(ui) {
	ui.pageSize = (ui.pageSize === 20 || ui.pageSize === 100) ? ui.pageSize : 50;
}function mbCEOutfitTypeState() {
	var V = mbCEOutfitTypeV();
	if (!V) { return null; }
	V.mbCE_outfittype = mbCEOutfitTypeDict(V.mbCE_outfittype);
	var st = V.mbCE_outfittype;
	st.overrides = mbCEOutfitTypeDict(st.overrides);
	st.ui = mbCEOutfitTypeDict(st.ui);
	mbCEOutfitTypeUI(st.ui);
	return st;
}
function mbCEOutfitTypeRecord(key) {
	var st = mbCEOutfitTypeState();
	var rec = st && st.overrides ? st.overrides[key] : null;
	if (!rec || typeof rec !== "object" || Array.isArray(rec)) { return null; }
	if (!rec.slot || !rec.name || !Array.isArray(rec.types) || !Array.isArray(rec.base)) { return null; }
	return rec;
}
function mbCEOutfitTypeItemMatch(item, entry) {
	if (!item || !entry || item.name !== entry.name) { return false; }
	if (entry.variable && item.variable && item.variable !== entry.variable) { return false; }
	return true;
}
function mbCEOutfitTypeCopyStats(V, entry) {
	var out = { worn: 0, wardrobe: 0, carried: 0 };
	if (!V || !entry) { return out; }
	if (mbCEOutfitTypeItemMatch(V.worn && V.worn[entry.slot], entry)) { out.worn = 1; }
	var arr = V.wardrobe && V.wardrobe[entry.slot];
	if (Array.isArray(arr)) { arr.forEach(function (it) { if (mbCEOutfitTypeItemMatch(it, entry)) { out.wardrobe += 1; } }); }
	if (mbCEOutfitTypeItemMatch(V.carried && V.carried[entry.slot], entry)) { out.carried = 1; }
	return out;
}
function mbCEOutfitTypeZh(key) {
	if (MB_CE_CAT_TYPE_ZH[key]) { return MB_CE_CAT_TYPE_ZH[key]; }
	var s = mbCEOutfitSetup();
	var d = s && s.shopDetails ? s.shopDetails[key] : null;
	return d && d.name ? d.name : key;
}
function mbCEOutfitTypeAllKeys(extra) {
	var keys = [], seen = {};
	function add(k) { if (typeof k === "string" && k && !seen[k]) { seen[k] = true; keys.push(k); } }
	Object.keys(MB_CE_CAT_TYPE_ZH).forEach(add);
	var s = mbCEOutfitSetup();
	if (s && s.shopDetails) { Object.keys(s.shopDetails).forEach(add); }
	if (s && Array.isArray(s.clothingTraits)) { s.clothingTraits.forEach(add); }
	(Array.isArray(extra) ? extra : []).forEach(add);
	return keys;
}
/* 中文名重复计数：一次遍历算好每个中文名出现次数，标签渲染不再两两全量比对。 */
function mbCEOutfitTypeZhCounts(allKeys) {
	var counts = {};
	(allKeys || mbCEOutfitTypeAllKeys()).forEach(function (k) {
		var zh = mbCEOutfitTypeZh(k);
		counts[zh] = (counts[zh] || 0) + 1;
	});
	return counts;
}
function mbCEOutfitTypeLabel(key, allKeys, counts) {
	var zh = mbCEOutfitTypeZh(key);
	var n;
	if (counts) { n = counts[zh] || 0; }
	else {
		n = 0;
		(allKeys || mbCEOutfitTypeAllKeys()).forEach(function (k) { if (mbCEOutfitTypeZh(k) === zh) { n += 1; } });
	}
	return n > 1 ? zh + "（" + key + "）" : zh;
}
function mbCEOutfitTypeGroupOf(key) {
	return MB_CE_OUTFIT_TYPE_GROUP_MAP[key] || MB_CE_OUTFIT_TYPE_GROUPS[2];
}
function mbCEOutfitTypeTypesZh(types) {
	return mbCEOutfitTypeNorm(types).map(function (t) {
		return MB_CE_CAT_TYPE_ZH[t] || t;
	}).join(" / ");
}
function mbCEOutfitTypeOptionsFor(entry) {
	var all = mbCEOutfitTypeAllKeys(entry ? entry.types.concat(entry.baseTypes || []) : []);
	var counts = mbCEOutfitTypeZhCounts(all);
	var selected = {};
	if (entry) { entry.types.forEach(function (t) { selected[t] = true; }); }
	var list = all.map(function (k) {
		var g = mbCEOutfitTypeGroupOf(k);
		return { key: k, zh: mbCEOutfitTypeLabel(k, all, counts), group: g.id, groupZh: g.zh, selected: !!selected[k] };
	});
	list.sort(function (a, b) {
		if (a.selected !== b.selected) { return a.selected ? -1 : 1; }
		var ga = MB_CE_OUTFIT_TYPE_GROUPS.map(function (g) { return g.id; }).indexOf(a.group);
		var gb = MB_CE_OUTFIT_TYPE_GROUPS.map(function (g) { return g.id; }).indexOf(b.group);
		if (ga !== gb) { return ga - gb; }
		return a.zh.localeCompare(b.zh);
	});
	return list;
}
function mbCEOutfitTypeOptionsGrouped(entry) {
	var opts = mbCEOutfitTypeOptionsFor(entry);
	var out = [];
	MB_CE_OUTFIT_TYPE_GROUPS.forEach(function (g) {
		var arr = opts.filter(function (o) { return o.group === g.id; });
		if (arr.length) { out.push({ id: g.id, zh: g.zh, options: arr }); }
	});
	return out;
}
function mbCEOutfitTypeBuildEntry(slot, it, entry) {
	if (!it || !it.name || !it.variable) { return null; }
	var rec = entry ? mbCEOutfitTypeRecord(entry.key) : null;
	var types = rec ? rec.types.slice() : mbCEOutfitTypeNorm(it.type);
	var base = rec ? rec.base.slice() : mbCEOutfitTypeNorm(it.type);
	var stats = mbCEOutfitTypeCopyStats(mbCEOutfitTypeV(), { slot: slot, variable: it.variable, name: it.name });
	return {
		key: slot + "|" + it.variable + "|" + it.name,
		slot: slot,
		slotZh: MB_CE_OUTFIT_TYPE_SLOT_ZH[slot] || slot,
		name: it.name,
		variable: it.variable,
		en: it.name_cap || it.name,
		zh: mbCEOutfitCatZhName(it),
		types: types,
		baseTypes: base,
		overridden: !!rec,
		conflict: !!(rec && rec.conflict),
		worn: stats.worn,
		wardrobe: stats.wardrobe,
		carried: stats.carried,
		cat: "",
		catZh: "",
		special: false,
		cursed: false,
		set: "",
		setZh: ""
	};
}
/* includeAll 目录缓存：指纹覆盖 setup.clothes 定义、overrides 覆盖状态、V.worn/wardrobe/carried 库存计数，
   任一输入变动指纹变化自动重算；缓存只挂当前指纹与引用，不跨存档/跨测试泄漏。 */
/** @type {{ sig: string|null, includeAll: boolean, catalog: any, buildHits: number }} */
var mbCETypeCatalogCache = { sig: null, includeAll: false, catalog: null, buildHits: 0 };
function mbCETypeItemSig(it) {
	if (!it) { return ""; }
	var ty = Array.isArray(it.type) ? it.type.join(",") : "";
	var cu = it.cursed ? "c" : "";
	return (it.variable || "") + "@" + it.name + "#" + ty + "#" + cu + "#" + (it.set || "");
}
function mbCETypeCatalogFingerprint() {
	var parts = [];
	var s = mbCEOutfitSetup();
	if (s && s.clothes) {
		Object.keys(s.clothes).forEach(function (slot) {
			var arr = s.clothes[slot];
			if (!Array.isArray(arr)) { return; }
			parts.push(slot + "=" + arr.map(mbCETypeItemSig).join(";"));
		});
	}
	var st = mbCEOutfitTypeState();
	if (st && st.overrides) {
		var ov = Object.keys(st.overrides).map(function (k) {
			var r = st.overrides[k];
			return k + "=" + (r && Array.isArray(r.types) ? r.types.join(",") : "") + "/" + (r && Array.isArray(r.base) ? r.base.join(",") : "") + (r && r.conflict ? "!" : "");
		}).sort().join(";");
		parts.push("ov:" + ov);
	}
	var V = mbCEOutfitTypeV();
	if (V) {
		var inv = [];
		["worn", "wardrobe", "carried"].forEach(function (kind) {
			var bucket = V[kind];
			if (!bucket) { return; }
			Object.keys(bucket).forEach(function (slot) {
				var arr = bucket[slot];
				if (Array.isArray(arr)) {
					inv.push(kind + ":" + slot + ":" + arr.map(function (it) { return it ? (it.name + "|" + (it.variable || "")) : ""; }).join(","));
				} else if (arr) {
					inv.push(kind + ":" + slot + ":" + (arr.name || "") + "|" + (arr.variable || ""));
				}
			});
		});
		parts.push("inv:" + inv.sort().join(";"));
	}
	return parts.join("|");
}
function mbCEOutfitTypeCatalogBuildAll() {
	var out = [], seen = {};
	var s = mbCEOutfitSetup();
	if (!s || !s.clothes) { return out; }
	var slots = Array.isArray(s.clothes_all_slots) ? s.clothes_all_slots : Object.keys(s.clothes);
	slots.forEach(function (slot) {
		if (slot === "all" || !Array.isArray(s.clothes[slot])) { return; }
		s.clothes[slot].forEach(function (it) {
			var x = mbCEOutfitTypeBuildEntry(slot, it, { key: slot + "|" + it.variable + "|" + it.name });
			if (!x || seen[x.key]) { return; }
			x.cat = "all";
			x.catZh = "全部定义";
			x.special = false;
			x.cursed = !!it.cursed;
			x.set = it.set || "";
			x.setZh = it.set || "";
			out.push(x); seen[x.key] = true;
		});
	});
	return out;
}
function mbCEOutfitTypeCatalog(opts) {
	var includeAll = !!(opts && opts.includeAll);
	var out = [], seen = {};
	if (!includeAll) {
		mbCEOutfitCatBuild().forEach(function (e) {
			var it = mbCEOutfitFind(e);
			var x = mbCEOutfitTypeBuildEntry(e.slot, it, e);
			if (!x) { return; }
			x.cat = e.cat;
			x.catZh = e.catZh;
			x.special = e.special;
			x.cursed = e.cursed;
			x.set = e.set;
			x.setZh = e.setZh;
			out.push(x); seen[x.key] = true;
		});
		return out;
	}
	var sig = mbCETypeCatalogFingerprint();
	if (mbCETypeCatalogCache.catalog && mbCETypeCatalogCache.includeAll && mbCETypeCatalogCache.sig === sig) {
		mbCETypeCatalogCache.buildHits += 1;
		return mbCETypeCatalogCache.catalog;
	}
	var all = mbCEOutfitTypeCatalogBuildAll();
	mbCETypeCatalogCache.sig = sig;
	mbCETypeCatalogCache.catalog = all;
	mbCETypeCatalogCache.includeAll = true;
	return all;
}
function mbCEOutfitTypeFind(key, opts) {
	var list = mbCEOutfitTypeCatalog(opts);
	for (var i = 0; i < list.length; i++) { if (list[i].key === key) { return list[i]; } }
	return null;
}
