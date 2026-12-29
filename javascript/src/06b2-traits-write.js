/* 职责：特质获取/移除写入通道 —— includes 段、纯净门控、grant/revoke、满足/反写条件变量、路径写入留痕 */
/* 本段由 06b-traits-eval.js 拆出（结构门禁 ≤400 行）；函数声明随 IIFE 提升，跨段调用口径不变。 */

/* 获取 includes 段：目标 push 进 $backgroundTraits（数组缺失则建壳；已存在不重复） */
function mbCEAddTraitIncludes(V, info, wrote) {
	if (!info.includes) { return; }
	var existing = safeGetObj(V, "backgroundTraits");
	/* 类型不符拒绝覆盖：字段已是字符串/数字/对象时不静默重建为数组（口径同 cheatWriteListValue:222）。 */
	if (existing != null && !Array.isArray(existing)) {
		wrote.push("backgroundTraits 类型不符（" + typeof existing + "），拒绝覆盖");
		return;
	}
	var arr = Array.isArray(existing) ? existing : null;
	if (!arr) {
		try { V.backgroundTraits = []; arr = V.backgroundTraits; } catch (e) { arr = null; }
	}
	if (!Array.isArray(arr)) { return; }
	var before = arr.slice();
	if (arr.indexOf(info.includes) === -1) {
		arr.push(info.includes); wrote.push("backgroundTraits+" + info.includes);
		if (typeof mbCETrackValue === "function") { mbCETrackValue("trait", "trait:backgroundTraits", "backgroundTraits", before, arr.slice(), true); }
	}
}
/* 移除 includes 段：从 $backgroundTraits 数组删掉目标（不存在则不写） */
function mbCERemoveTraitIncludes(V, info, wrote) {
	if (!info.includes) { return; }
	var arr = safeGetObj(V, "backgroundTraits");
	if (!Array.isArray(arr)) { return; }
	var before = arr.slice();
	var idx2 = arr.indexOf(info.includes);
	if (idx2 !== -1) {
		arr.splice(idx2, 1); wrote.push("backgroundTraits-" + info.includes);
		if (typeof mbCETrackValue === "function") { mbCETrackValue("trait", "trait:backgroundTraits", "backgroundTraits", before, arr.slice(), true); }
	}
}
/* 纯净模式门控：特质获取/移除入口先过 mbCEPureGuard（与 cheatWriteValue 同口径）；拦截时不写变量、不留痕，
   回显文案挂在返回数组的 message 上，供 06c 面板优先回显。 */
function mbCETraitPureBlock() {
	return (typeof mbCEPureGuard === "function") ? mbCEPureGuard("特质写入") : null;
}
/* 获取特质：has 全部比较变量写满足值；includes 目标 push 进数组；无可写条件 → 强制获得标记 */
function grantTrait(t, V, C) {
	var pureNo = mbCETraitPureBlock();
	if (pureNo) { var blocked = /** @type {any} */ ([]); blocked.message = pureNo.message; return blocked; }
	var info = parseTraitHas(t.has);
	var wrote = [];
	mbCEAddTraitIncludes(V, info, wrote);
	info.primary.forEach(function (v) {
		var vv = String(v.val).replace(/["']/g, "");
		/* isnot + 非布尔/数字字符串值（如 "none"/"prospective"）：无法推断满足值，跳过不写（防写坏） */
		if (v.op === "isnot" && vv !== "true" && vv !== "false" && vv !== "undefined" && isNaN(parseFloat(vv))) { return; }
		var w = traitWriteSatisfy(V, v.path, v.op, v.val);
		if (w) { wrote.push(w); }
	});
	/* 无可写条件（复杂表达式/函数判定/isnot 字符串值）→ 直接获得：记入强制标记；
	   v2.3.3：写了仍判未拥有（OR 跨路径 / 嵌套括号等推断失配）同样补强制标记，并在回显里说明 */
	if (!wrote.length || !traitOwned(t, V, C)) { mbCEMarkForcedTrait(V, t, wrote); }
	return wrote;
}
/* 强制获得标记：写 V.mbCE_forcedTraits；hadWrote=条件变量已写过但仍未判定拥有（回显注明） */
function mbCEMarkForcedTrait(V, t, wrote) {
	try {
		if (!V.mbCE_forcedTraits || !Array.isArray(V.mbCE_forcedTraits)) { V.mbCE_forcedTraits = []; }
		var fk = forcedTraitKey(t);
		var before = V.mbCE_forcedTraits.slice();
		if (V.mbCE_forcedTraits.indexOf(fk) === -1) {
			V.mbCE_forcedTraits.push(fk);
			if (typeof mbCETrackValue === "function") { mbCETrackValue("trait", "trait:forced", "mbCE_forcedTraits", before, V.mbCE_forcedTraits.slice(), true); }
			wrote.push("mbCE_forcedTraits+" + (t.name || fk) + (wrote.length ? "（条件变量写入后仍未判定拥有，已补强制标记）" : ""));
		} else {
			wrote.push("mbCE_forcedTraits+" + (t.name || fk) + "(已有)");
		}
	} catch (e) { wrote.push("(强制获得失败) " + mbCEErr(e)); }
}
/* 移除特质：先清强制获得标记（若有）；再主变量（首个正向比较变量）写回不满足值 */
function revokeTrait(t, V, C) {
	var pureNo = mbCETraitPureBlock();
	if (pureNo) { var blockedR = /** @type {any} */ ([]); blockedR.message = pureNo.message; return blockedR; }
	var info = parseTraitHas(t.has);
	var wrote = [];
	if (isForcedTrait(V, t)) {
		try {
			var fl = V.mbCE_forcedTraits;
			var idx = fl.indexOf(forcedTraitKey(t));
			if (idx !== -1) {
				var beforeFl = fl.slice();
				fl.splice(idx, 1); wrote.push("mbCE_forcedTraits-" + (t.name || forcedTraitKey(t)));
				if (typeof mbCETrackValue === "function") { mbCETrackValue("trait", "trait:forced", "mbCE_forcedTraits", beforeFl, fl.slice(), true); }
			}
		} catch (e) {}
	}
	mbCERemoveTraitIncludes(V, info, wrote);
	var vPick = info.primary.length ? info.primary[0] : (info.vars.length ? info.vars[0] : null);
	if (vPick) {
		var w = traitWriteUnsatisfy(V, vPick.path, vPick.op, vPick.val);
		if (w) { wrote.push(w); }
	}
	/* v2.3.3：反写首个正向段后仍判拥有（OR 跨路径等）→ 其余正向段一并反写 */
	if (traitOwned(t, V, C) && info.primary.length > 1) {
		info.primary.slice(1).forEach(function (v) {
			var w2 = traitWriteUnsatisfy(V, v.path, v.op, v.val);
			if (w2) { wrote.push(w2); }
		});
	}
	return wrote;
}
function traitWriteSatisfy(V, path, op, valRaw) {
	/** @type {any} */ var num = (String(valRaw) === "true" || String(valRaw) === "false") ? null : parseFloat(String(valRaw).replace(/["']/g, ""));
	/* 十二巡修复：isnot 语义是「不等于」——满足 isnot true → 写 false；isnot false → 写 true；
	   isnot undefined → 写 1；isnot N → 写 N-1。此前与 is 共用分支导致布尔写反 */
	if (op === "isnot") {
		if (String(valRaw) === "true") { return traitSetPath(V, path, false) ? path + "=false" : null; }
		if (String(valRaw) === "false") { return traitSetPath(V, path, true) ? path + "=true" : null; }
		if (String(valRaw) === "undefined") { return traitSetPath(V, path, 1) ? path + "=1" : null; }
		return traitSetPath(V, path, num - 1) ? path + "=" + (num - 1) : null;
	}
	if (String(valRaw) === "true") { return traitSetPath(V, path, true) ? path + "=true" : null; }
	if (String(valRaw) === "false") { return traitSetPath(V, path, false) ? path + "=false" : null; }
	if (String(valRaw) === "undefined") { return null; }
	if (isNaN(num)) { return traitSetPath(V, path, String(valRaw).replace(/["']/g, "")) ? path + "=" + String(valRaw).replace(/["']/g, "") : null; }
	if (op === "lte") { return traitSetPath(V, path, num) ? path + "=" + num : null; }
	if (op === "lt") { return traitSetPath(V, path, num - 1) ? path + "=" + (num - 1) : null; }
	/* 四巡自查修复：gt（严格大于）条件满足值必须是 num+1——此前与 gte/is 共用写 num，
	   写后 "x > num" 恒 false → 获取按钮显示已写但判定仍「未获得」
	   （原版受影响特质：Purity Boost $featsPurityBoost gt 0、Bratty $submissive lte 850 and gt 500） */
	if (op === "gt") { return traitSetPath(V, path, num + 1) ? path + "=" + (num + 1) : null; }
	return traitSetPath(V, path, num) ? path + "=" + num : null;
}
function traitWriteUnsatisfy(V, path, op, valRaw) {
	/** @type {any} */ var num = (String(valRaw) === "true" || String(valRaw) === "false") ? null : parseFloat(String(valRaw).replace(/["']/g, ""));
	/* 十二巡修复：移除时让 isnot 条件变 false——isnot true → 写 true；isnot false → 写 false；
	   isnot undefined → 写 undefined（属性值为 undefined 时 undefined !== undefined 为 false）；isnot N → 写 N */
	if (op === "isnot") {
		if (String(valRaw) === "true") { return traitSetPath(V, path, true) ? path + "=true" : null; }
		if (String(valRaw) === "false") { return traitSetPath(V, path, false) ? path + "=false" : null; }
		if (String(valRaw) === "undefined") { return traitSetPath(V, path, undefined) ? path + "=undefined" : null; }
		/* v2.0.6：isnot 非布尔/非数字字符串值（"banned"/"none"）→ 写回该字符串本身，
		   使 `x !== "banned"` 为假；此前落 num-1 = NaN，会让面板显示的「已移除」失效 */
		if (isNaN(num)) { return traitSetPath(V, path, String(valRaw).replace(/["']/g, "")) ? path + "=" + String(valRaw).replace(/["']/g, "") : null; }
		return traitSetPath(V, path, num) ? path + "=" + num : null;
	}
	if (String(valRaw) === "true") { return traitSetPath(V, path, false) ? path + "=false" : null; }
	if (String(valRaw) === "false") { return traitSetPath(V, path, true) ? path + "=true" : null; }
	if (isNaN(num)) { return traitSetPath(V, path, "") ? path + '=""' : null; }
	if (op === "lte") { return traitSetPath(V, path, num + 1) ? path + "=" + (num + 1) : null; }
	if (op === "lt") { return traitSetPath(V, path, num) ? path + "=" + num : null; }
	return traitSetPath(V, path, 0) ? path + "=0" : null;
}
/* 原型链陷阱键拦截（与 04b 同口径）：中间段/叶子段命中 __proto__/constructor/prototype 一律拒绝，
   防止沿原型链污染 Object.prototype；独立字面量判定，vm 单文件加载不依赖 04b 段变量。 */
function mbCETraitProtoBlocked(key) {
	return key === "__proto__" || key === "constructor" || key === "prototype"
		|| (typeof MBCE_PROTO_KEYS !== "undefined" && MBCE_PROTO_KEYS[key] === 1);
}
/* 整条路径任一段命中原型键即拒绝（中间段/叶子段统一拦截，调用方只需一次判断） */
function mbCETraitProtoPath(path) {
	var parts = String(path).split(".");
	for (var i = 0; i < parts.length; i++) { if (mbCETraitProtoBlocked(parts[i])) { return true; } }
	return false;
}
function setPathVal(V, path, val) {
	if (mbCETraitProtoPath(path)) { return; }
	var parts = String(path).split(".");
	var cur = V;
	for (var i = 0; i < parts.length - 1; i++) {
		if (cur[parts[i]] === undefined || cur[parts[i]] === null || typeof cur[parts[i]] !== "object") { cur[parts[i]] = {}; }
		cur = cur[parts[i]];
	}
	cur[parts[parts.length - 1]] = val;
}
/* v2.3.4：特质条件变量写入 + 留痕；setPathVal 保持纯写入（锁定 tick 等共用方不该产生特质留痕） */
function traitSetPath(V, path, val) {
	var origPath = path;
	path = mbCEVanillaPath(path);
	if (mbCETraitProtoPath(path)) { return false; }
	var parts = String(path).split("."), cur = V, i;
	for (i = 0; i < parts.length - 1; i++) {
		var host = cur[parts[i]];
		/* 中间宿主为标量/非对象：拒绝覆盖成空对象（不把坏档静默改写成对象壳），返回 false 让上层不留写痕。 */
		if (host == null) { host = {}; cur[parts[i]] = host; }
		else if (typeof host !== "object") { return false; }
		cur = host;
	}
	var leaf = parts[parts.length - 1];
	var before = cur[leaf];
	if (before && typeof before === "object") { try { before = JSON.parse(JSON.stringify(before)); } catch (eB) { before = Array.isArray(before) ? before.slice() : before; } }
	setPathVal(V, path, val);
	if (typeof mbCETrackValue === "function") { mbCETrackValue("trait", "trait:" + origPath, origPath, before, val, true); }
	return true;
}
