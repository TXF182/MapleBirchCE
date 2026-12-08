/* 职责：玩家的游戏 · 数值写入口与动态上限钳制。
   口径：接管开启时，面板路径由「全属性拉满」负责，这里只让机制通过、不抢数值；
   未接管时，玩家的游戏写入按当前真实上限封顶，不再写死 999999。 */
	function mbCEPGSetRaw(V, path, val) {
		try {
			var parts = String(path).split("."), obj = V, i;
			for (i = 0; i < parts.length - 1; i++) {
				if (!obj[parts[i]] || typeof obj[parts[i]] !== "object") { obj[parts[i]] = {}; }
				obj = obj[parts[i]];
			}
			obj[parts[parts.length - 1]] = val;
			return true;
		} catch (e) { return false; /* 坏路径不写入，避免造脏键 */ }
	}
	function mbCEPGSetPath(V, path, val) {
		if (mbCEQuickOwnsPath(path, V)) { return; }
		var cap = mbCEQuickCap(V, path);
		if (cap > 0 && typeof val === "number" && val > cap) { val = cap; }
		mbCEPGSetRaw(V, path, val);
	}
	function mbCEPGClearPath(V, path) {
		if (mbCEQuickOwnsPath(path, V)) { return; }
		try {
			var parts = String(path).split("."), obj = V, i;
			for (i = 0; i < parts.length - 1; i++) {
				if (!obj || typeof obj !== "object" || !obj[parts[i]]) { return; }
				obj = obj[parts[i]];
			}
			if (obj && Object.prototype.hasOwnProperty.call(obj, parts[parts.length - 1])) {
				obj[parts[parts.length - 1]] = 0;
			}
		} catch (e) { /* 缺键不造键 */ }
	}
	function mbCEPGClampCaps(V) {
		MB_CE_PG_CORE_STATS.concat(["purity"]).forEach(function (p) {
			var cap = mbCEQuickCap(V, p), cur = Number(V[p]);
			if (cap > 0 && isFinite(cur) && cur > cap) { mbCEPGSetRaw(V, p, cap); }
		});
		MB_CE_PG_SKILL_ITEMS.forEach(function (it) {
			var cur = mbCEQuickPathGet(V, it.path);
			var cap = mbCEQuickCap(V, it.path);
			if (cap > 0 && typeof cur === "number" && cur > cap) { mbCEPGSetRaw(V, it.path, cap); }
		});
	}
