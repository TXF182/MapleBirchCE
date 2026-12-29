/* 职责：特质 has 表达式懒编译缓存 —— 判定函数 / 条件变量清单 / 获得取消与满足写入 */
/* 本体特质 has 表达式编译缓存（懒编译：判定函数 + 条件变量清单 + 可写数值清单） */
var VANILLA_TRAITS_CACHE = null;
function safeGetObj(root, path) {
	var cur = root, parts = String(path).split(".");
	for (var i = 0; i < parts.length; i++) {
		if (cur === null || cur === undefined) { return undefined; }
		cur = cur[parts[i]];
	}
	return cur;
}
/* v1.9.28：traitEval 编译函数缓存（键 = 正则替换链归一化后的 JS 代码；有界 512，超出整体清空重建）。
   同一表达式只 new Function 一次；判定函数每次调用实时读 V/C（无陈旧状态）。
   注意：VANILLA_TRAITS_CACHE 只缓存「编译后的特质清单」，不含判定函数，两者勿混。 */
var TRAIT_EVAL_FN_CACHE = Object.create(null);
var TRAIT_EVAL_FN_CACHE_N = 0;
function traitEval(V, C, expr) {
	try {
		if (!expr) { return false; }
		var js = String(expr)
			.replace(/\bisnot\b/g, "!==").replace(/\bis\b/g, "===")
			.replace(/\bgte\b/g, ">=").replace(/\bgt\b/g, ">")
			.replace(/\blte\b/g, "<=").replace(/\blt\b/g, "<")
			.replace(/\band\b/g, "&&").replace(/\bor\b/g, "||");
		/* $a.b.c → V.a.b.c（带可选链 ?. 的原样保留）。负向先行断言 (?!\() 防止把成员方法名吃掉：
		   此前 `$backgroundTraits.includes("X")` 的 `.includes` 被当成路径尾段，翻成
		   safeGet(V,"backgroundTraits.includes") → undefined 调用 → 表达式恒 false */
		js = js.replace(/\$([A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*)(\?\.)/g, 'mbCEVanillaSafeGet(V,"$1")$2');
		js = js.replace(/\$([A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*)(?![\w(])/g, 'mbCEVanillaSafeGet(V,"$1")');
		/* _pills 局部变量 = sexStats.pills.pills */
		js = js.replace(/_pills/g, 'safeGet(V,"sexStats.pills.pills")');
		/* C.npc.X.y */
		js = js.replace(/\bC\.npc\.([A-Za-z_]\w*)\.([A-Za-z_]\w*)/g, 'safeGet(C,"npc.$1.$2")');
		/* 函数调用（playerIsPregnant() 等全局函数）→ globalThis 兜底；排除已生成的 safeGet/globalThis，
		   以及「.includes(...) / .indexOf(...)」这类成员方法调用（v2.0.6：此前会把 .includes 也改成
		   globalThis["includes"]( 使表达式语法错误 → 含 includes 的特质恒判未获得） */
		js = js.replace(/(^|[^.\w$])([A-Za-z_]\w*)\s*\(/g, function (m0, pre, name) {
			if (name === "safeGet" || name === "globalThis" || name === "mbCEVanillaSafeGet") { return m0; }
			return pre + 'globalThis["' + name + '"](';
		});
		var fn = TRAIT_EVAL_FN_CACHE[js];
		if (!fn) {
			fn = new Function("V", "C", "safeGet", "mbCEVanillaSafeGet", "return (" + js + ");");
			if (TRAIT_EVAL_FN_CACHE_N >= 512) { TRAIT_EVAL_FN_CACHE = Object.create(null); TRAIT_EVAL_FN_CACHE_N = 0; }
			TRAIT_EVAL_FN_CACHE[js] = fn;
			TRAIT_EVAL_FN_CACHE_N += 1;
		}
		return !!fn(V, C, safeGetObj, function (v, p) {
				return mbCEVanillaSafeGet(v, p);
			});
	} catch (e) { return false; }
}
/* 解析 has 表达式：找出所有 "$var op value" 比较段与 includes 段。
   v2.3.3：每段带 neg（是否位于 !( ... ) 否定括号组内）；primary = 写入用清单 ——
   跳过否定段，且同一路径只保留首个正向段（OR 组"A is 1 or A is 2"顺序全写会让后者覆盖前者）。 */
/* 否定括号组区间：!( ... ) 以深度配对，记录 [start, end)；返回「位置是否落在否定组内」的判定函数（v2.3.3 拆出，控复杂度） */
function mbCETraitNegTester(src) {
	var negSpans = [], i = 0;
	while ((i = src.indexOf("!(", i)) !== -1) {
		var depth = 0, j = i + 1;
		for (; j < src.length; j++) {
			if (src.charAt(j) === "(") { depth++; }
			else if (src.charAt(j) === ")") { depth--; if (depth === 0) { break; } }
		}
		negSpans.push([i, j + 1]);
		i = j + 1;
	}
	return function (pos) {
		for (var k = 0; k < negSpans.length; k++) { if (pos >= negSpans[k][0] && pos < negSpans[k][1]) { return true; } }
		return false;
	};
}
function parseTraitHas(expr) {
	/** @type {{vars: Array<{path: string, op: string, val: string, neg: boolean}>, primary: Array<{path: string, op: string, val: string, neg: boolean}>, includes: string|null, complex: boolean}} */
	var out = { vars: [], primary: [], includes: null, complex: false };
	if (!expr) { return out; }
	var src = String(expr);
	var inNeg = mbCETraitNegTester(src);
	var re = /\$([A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*)\s+(gte|gt|lte|lt|is|isnot)\s+(true|false|undefined|"[^"]*"|'[^']*'|\d+)/g;
	var m, seenPath = {}, lastEnd = 0;
	while ((m = re.exec(src)) !== null) {
		var seg = { path: m[1], op: m[2], val: m[3], neg: inNeg(m.index) };
		out.vars.push(seg);
		/* 同路径多段：and 连接（Bratty：lte 850 and gt 500）两段都要写（顺序写 850→501 同时满足）；
		   or 连接（Parasite Mother：... or ...）只留首个正向段，否则后段覆盖前段判成别的特质 */
		var between = src.slice(lastEnd, m.index);
		var isAnd = /^\s*(and|&&)\b/i.test(between);
		if (!seg.neg && (isAnd || !seenPath[seg.path])) { seenPath[seg.path] = 1; out.primary.push(seg); }
		lastEnd = m.index + m[0].length;
	}
	var mi = src.match(/includes\(\s*"([^"]+)"\s*\)/);
	if (mi) { out.includes = mi[1]; }
	if (/playerIsPregnant|playerAwareTheyArePregnant|playerNormalPregnancyTotal|playerBellySize|between\(|toUpperFirst/.test(src)) {
		out.complex = true;
	}
	return out;
}
function zhTraitName(en) {
	if (TRAIT_ZH[en]) { return TRAIT_ZH[en]; }
	var s = String(en);
	/* 函数源码型 name（traits widget 里 name 为函数文本）：提取 return 模板再映射 */
	if (/^\s*\(\s*\)\s*=>/.test(s) || /^\s*function\b/.test(s)) {
		var m = s.match(/return\s*`([^`]*)`/);
		if (m) { s = m[1]; } else { return "（函数型特质）"; }
	}
	/* 模板插值关键词：Acceptance 系列函数名 "${penisSize}/${breastSize}"（不依赖前缀键） */
	if (/\$\{penisSize\}/.test(s)) { return "接纳：阴茎"; }
	if (/\$\{breastSize\}/.test(s)) { return "接纳：胸部"; }
	/* A/B 多段（全角／与半角/ 分隔，同格并存的两个特质名）逐段映射 */
	var parts = s.split(/[／\/]/);
	if (parts.length > 1) {
		var zh = [];
		parts.forEach(function (p) {
			var t = String(p).trim();
			if (t) { zh.push(zhTraitName(t)); }
		});
		return zh.join(" / ");
	}
	/* ":" 前缀 + 插值名："Temple Burden: $temple_burden%" / "Rite of Promise: ..." */
	var i = s.indexOf(":");
	if (i > 0) {
		var head = s.slice(0, i).trim();
		var tail = s.slice(i + 1).trim();
		if (TRAIT_ZH[head]) {
			return TRAIT_ZH[head] + (tail ? "：" + zhTraitName(tail) : "");
		}
	}
	if (TRAIT_ZH[s]) { return TRAIT_ZH[s]; }
	return s;
}
/* 动态显示名：name 字符串内 $var 替换为当前值；函数表达式取候选英文名转中文 */
function traitDisplayName(t, V) {
	var nm = t.name;
	if (typeof nm === "function") {
		try { nm = nm(); } catch (e) { nm = String(t.name); }
	}
	nm = String(nm);
	nm = nm.replace(/\$([A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*)/g, function (_, p) {
		var v = safeGetObj(V, p);
		return (v === undefined || v === null) ? "?" : String(v);
	});
	/* 拆出候选英文名做中文映射：形如 "A/B" 或 "A - B" 的取两端 */
	var out = zhTraitName(nm);
	return out;
}
/* 强制获得标记（v1.8.3）：has 无可写条件变量的特质（复杂表达式/函数判定）无法通过写变量满足，
   点「获取」时直接记入 V.mbCE_forcedTraits，面板内视为已获得；可移除（从标记列表删除）。 */
function forcedTraitKey(t) {
	return (t.cat ? String(t.cat) : "?") + "\u0001" + String(t.name || "");
}
function isForcedTrait(V, t) {
	try {
		var fl = V.mbCE_forcedTraits;
		return Array.isArray(fl) && fl.indexOf(forcedTraitKey(t)) !== -1;
	} catch (e) { return false; }
}
function traitOwned(t, V, C) {
	if (isForcedTrait(V, t)) { return true; }
	if (t.hasFn) { try { return !!t.hasFn(); } catch (e) { return false; } }
	return traitEval(V, C, t.has);
}

/* 编译本体特质表（懒执行） */
function compileVanillaTraits() {
	if (VANILLA_TRAITS_CACHE) { return VANILLA_TRAITS_CACHE; }
	var out = [];
	VANILLA_TRAITS_RAW.forEach(function (t) {
		var info = parseTraitHas(t.has);
		var nm = String(t.name || "").replace(/^"|"$/g, "");
		/* 数值可改清单：数字比较变量（如 temple_burden / sciencetrait） */
		var values = [];
		info.vars.forEach(function (v) {
			var num = parseFloat(String(v.val).replace(/["']/g, ""));
			if (!isNaN(num) && (v.op === "gte" || v.op === "is" || v.op === "gt")) {
				/* 五巡自查：gt 满足值 = num+1，与 traitWriteSatisfy 一致（values 默认值即满足值） */
				values.push({ path: v.path, op: v.op, val: (v.op === "gt") ? num + 1 : num });
			}
		});
		out.push({ cat: t.cat, name: nm, has: t.has, parsed: info, values: values });
	});
	VANILLA_TRAITS_CACHE = out;
	return out;
}
/* 运行时模组特质的注入表来源（框架 5.6.2 实证：inject_early.js 内部 `aX.temporary.traitLists = r`
   写到 SugarCube temporary；maplebirch 根对象没有 .temporary，见 fw562 core.d.ts:63-131、
   host/DoL.d.ts:14 `readonly temporary: DoLTemporary`——属 maplebirch.host.dol）
   顺序：window.T（=State.temporary，主来源）→ State.temporary → 宿主 host.dol.temporary → 旧框架根 temporary 兜底 */
function mbCETempRoot() {
	try { if (typeof window !== "undefined" && window.T && typeof window.T === "object") { return window.T; } } catch (e) {}
	try { if (typeof State !== "undefined" && State && State.temporary) { return State.temporary; } } catch (e) {}
	return null;
}
function mbCETraitListOf(obj) {
	if (!obj || !Array.isArray(obj.traitLists)) { return null; }
	return obj.traitLists;
}
function mbCEResolveTraitLists(mb) {
	var tmp = mbCETraitListOf(mbCETempRoot());
	if (tmp) { return tmp; }
	var hostTmp = mbCETraitListOf(mb && mb.host && mb.host.dol && mb.host.dol.temporary);
	if (hostTmp) { return hostTmp; }
	var legTmp = mbCETraitListOf(mb && mb.temporary);
	if (legTmp) { return legTmp; }
	return null;
}
/* 运行时发现模组特质：SugarCube temporary.traitLists（MLI traits.inject 解析后的注入表） */
function discoverModTraits() {
	var out = [];
	try {
		var mb = resolveMB();
		var lists = mbCEResolveTraitLists(mb);
		if (!Array.isArray(lists)) { return out; }
		lists.forEach(function (cat) {
			if (!cat || !Array.isArray(cat.traits)) { return; }
			cat.traits.forEach(function (t) {
				if (!t || !t.name) { return; }
				/* 单条目隔离：name()/text() 各自包一层——name 抛错跳过该条（不留半截条目），
				   text 抛错回落空串；坏条目不拖垮同组其他条目（原实现整组被外层 catch 吞掉）。 */
				var nm;
				try {
					nm = (typeof t.name === "function") ? t.name() : String(t.name);
				} catch (eN) { return; }
				if (nm == null || String(nm) === "") { return; }
				var tx;
				try {
					tx = (typeof t.text === "function") ? String(t.text()) : String(t.text || "");
				} catch (eT) { tx = ""; }
				var hasStr = (typeof t.has === "string") ? t.has : "";
				var parsed = parseTraitHas(hasStr);
				/* 双巡优化①：模组特质数字比较变量同样生成「可改数值」清单（仿 compileVanillaTraits），
				   使模组注入特质的数字条件也能直接改数值/回退——数据层 traitWriteValue/undo 已通用 */
				var values = [];
				parsed.vars.forEach(function (v) {
					var num = parseFloat(String(v.val).replace(/["']/g, ""));
					if (!isNaN(num) && (v.op === "gte" || v.op === "is" || v.op === "gt")) {
						values.push({ path: v.path, op: v.op, val: (v.op === "gt") ? num + 1 : num });
					}
				});
				out.push({
					cat: String(cat.title || "模组特质"),
					name: nm,
					text: tx,
					/* v1.8.11：保留 has 字符串——字符串判定可复用 grant/revoke 写变量直接获得/移除；
					   函数判定保留 hasFn，走强制获得标记路径 */
					has: hasStr,
					hasFn: (typeof t.has === "function") ? t.has : null,
					parsed: parsed,
					values: values,
					mod: true
				});
			});
		});
	} catch (e) {}
	return out;
}
