/* 职责：特殊剧情场景注册表解析 —— $scenes widget 文本 → JS 求值 → 阶段聚类 */
	/* ============ 特殊剧情（DoL 场景注册表 $scenes / Scene Viewer 系统）
	     方案A：不硬编码任何剧情。从游戏 Story 文本解析 `<<widget "scenes">>` 的注册表
	     （MOD 经 TweeReplacer/ReplacePatcher 改动的场景同样被解析到），unlocked 表达式
	     实时求值（规避 $scenes 惰性缓存），passages 即剧情内分阶段段落；另按场景键的
	     数字后缀自动聚类成"剧情线 + N 个阶段"。============ */
	/* 段落枚举（v1.1：SugarCube 2.36.1 已移除 Story.passages，主路径走
	     Story.lookupWith；旧版本仍兼容 Story.passages；Story 不可用或被改写时
	     回退 DOM 的 tw-passagedata 元素——ModLoader 的 pSC2DataManager 同源读取，
	     本体 + 全部 MOD 段落必然可枚举。返回 [{name, text}]） */
	function listAllPassages() {
		var out = [];
		try {
			if (typeof Story !== "undefined" && Story) {
				var arr = null;
				try { if (Array.isArray(Story.passages)) { arr = Story.passages; } } catch (e) { arr = null; }
				if (!arr && typeof Story.lookupWith === "function") {
					arr = Story.lookupWith(function () { return true; });
				}
				if (Array.isArray(arr)) {
					for (var i = 0; i < arr.length; i++) {
						var p = arr[i];
						if (!p || typeof p !== "object") { continue; }
						var nm = typeof p.name === "string" ? p.name : (typeof p.title === "string" ? p.title : "");
						if (nm) { out.push({ name: nm, text: typeof p.text === "string" ? p.text : "" }); }
					}
				}
			}
		} catch (e) {}
		/* DOM 兜底：运行时 <tw-passagedata> 元素必然存在（ModLoader 依赖它注入/读取段落） */
		if (!out.length && typeof document !== "undefined" && document && typeof document.querySelectorAll === "function") {
			try {
				var nodes = document.querySelectorAll("tw-passagedata");
				for (var j = 0; j < nodes.length; j++) {
					var nd = nodes[j];
					var nname = nd && (nd.getAttribute("name") || nd.getAttribute("title") || "");
					if (nname) { out.push({ name: nname, text: (nd.textContent || "") }); }
				}
			} catch (e2) {}
		}
		return out;
	}
	/* Twee/HTML 实体反转义（&lt;&lt;→<< 等，兼容 HTML 转义形态的段落文本） */
	function unescapeTweeEntities(s) {
		return String(s || "")
			.replace(/&lt;/g, "<").replace(/&gt;/g, ">")
			.replace(/&quot;/g, '"')
			.replace(/&#39;/g, "'").replace(/&apos;/g, "'")
			.replace(/&amp;/g, "&");
	}
	function findScenesWidgetText() {
		try {
			var ps = listAllPassages();
			for (var i = 0; i < ps.length; i++) {
				var t = unescapeTweeEntities(ps[i].text);
				if (t.indexOf('<<widget "scenes">>') !== -1) { return t; }
			}
			/* v1.4.8 兜底：汉化/段落名变体时 widget 段落定位不到 → 找含场景对象字面量开头的段落 */
			for (var j = 0; j < ps.length; j++) {
				var t2 = unescapeTweeEntities(ps[j].text);
				if (t2.indexOf("<<set $scenes to {") !== -1 || t2.indexOf("$scenes to {") !== -1) { return t2; }
			}
		} catch (e) {}
		return "";
	}
	/* twee 表达式 → JS（$var → V.var，is/and/or/gt 等操作符翻译） */
	function tweeToJS(expr) {
		var s = String(expr || "");
		s = s.replace(/\$([A-Za-z_][A-Za-z0-9_]*)/g, "V.$1");
		s = s.replace(/isn't/g, "!==").replace(/is not/g, "!==");
		s = s.replace(/\bis\b/g, "===").replace(/\bgte\b/g, ">=").replace(/\blte\b/g, "<=")
			.replace(/\bgt\b/g, ">").replace(/\blt\b/g, "<")
			.replace(/\band\b/g, "&&").replace(/\bor\b/g, "||");
		return s;
	}
	/* v1.9.28：evalSceneExpr 编译缓存（同表达式只 new Function 一次，判定函数每次调用实时读 V）。
	   注意：V.scenePassages=[] 兜底初始化是场景求值语义的一部分（存档/流程缺失该 story 变量时防
	   undefined.includes 崩溃），每次调用仍执行，不缓存；仅缓存编译后的判定函数。 */
	var sceneExprFnCache = Object.create(null);
	var sceneExprFnCacheN = 0;
	function evalSceneExpr(expr) {
		var s = String(expr || "").trim();
		if (!s) { return true; }
		var code = tweeToJS(s);
		var V = getV();
		if (!V) { return undefined; }
		/* v1.4.4：原版 scenes 的 unlocked 全部依赖 $scenePassages.includes(...)（已看段落表），
		   该 story 变量在部分存档/流程下缺失 → 兜底初始化为空数组，避免 undefined.includes 崩溃导致状态未知；
		   v2.3.5：truthy 非数组（字符串/数字/坏对象，第三方 MOD 写坏或旧档残留）也一律重置为空数组，
		   不再用 `|| []` 短路保留坏类型，否则后续 .includes 抛 TypeError 被 sceneStatus 静默吞掉。 */
		if (!Array.isArray(V.scenePassages)) { V.scenePassages = []; }
		var fn = sceneExprFnCache[code];
		if (!fn) {
			fn = new Function("V", "return (" + code + ");");
			if (sceneExprFnCacheN >= 512) { sceneExprFnCache = Object.create(null); sceneExprFnCacheN = 0; }
			sceneExprFnCache[code] = fn;
			sceneExprFnCacheN += 1;
		}
		return fn(V);
	}
	/* 键块扫描：从任意文本提取 "Key": { ... } 场景对象块（不依赖 <<set $scenes to { 前缀，
	   供 widget 段落解析与 Story 全文恢复共用） */
	function parseSceneBlocks(text) {
		var defs = {};
		var reKey = /"([^"]+)"\s*:\s*\{/g, km;
		while ((km = reKey.exec(text)) !== null) {
			var kstart = km.index + km[0].length - 1;
			var kd = 0, ki = kstart, kend = -1, ks = false;
			for (; ki < text.length; ki++) {
				var cc = text.charAt(ki);
				if (ks) {
					if (cc === "\\") { ki++; }
					else if (cc === '"') { ks = false; }
				} else if (cc === '"') { ks = true; }
				else if (cc === "{") { kd++; }
				else if (cc === "}") { kd--; if (kd === 0) { kend = ki; break; } }
			}
			if (kend < 0) { continue; }
			var block = text.slice(kstart + 1, kend);
			var o = {};
			var mn = block.match(/name\s*:\s*"((?:[^"\\]|\\.)*)"/);
			if (mn) { o.name = mn[1]; }
			var ms = block.match(/startPassage\s*:\s*"((?:[^"\\]|\\.)*)"/);
			if (ms) { o.startPassage = ms[1]; }
			var mp = block.match(/passages\s*:\s*\[(.*?)\]/);
			if (mp) {
				var arr = [];
				var pm = /"((?:[^"\\]|\\.)*)"/g, pm2;
				while ((pm2 = pm.exec(mp[1])) !== null) { arr.push(pm2[1]); }
				o.passages = arr;
			}
			var mm = block.match(/manualVariableChanges\s*:\s*"((?:[^"\\]|\\.)*)"/);
			if (mm) { o.manualVariableChanges = mm[1]; }
			/* v1.4.8：block 为 slice 出的键块（不含结尾 }）——unlocked 后可能是 ", lockedMessage"、
			   ", }" 或直接块尾（无 lockedMessage 的原版场景如 Whitney 孤儿院/贞操装置）→ 补 $ 分支 */
			var mu = block.match(/unlocked\s*:\s*(.*?)(?:,\s*lockedMessage|,?\s*\}|,?\s*$)/);
			if (mu) { o.unlockedExpr = mu[1].trim(); }
			var ml = block.match(/lockedMessage\s*:\s*((?:"(?:[^"\\]|\\.)*"|[^,}]*))/);
			if (ml) { o.lockedExpr = ml[1].trim(); }
			defs[km[1]] = o;
		}
		/* v2.0.22：本体注册表第 1 项 placeHolder 是被 /* … *\/ 注释掉的模板样本
		   （name:""、startPassage:""），键块扫描不剥注释会把它当成一条真场景收进来 ——
		   剧情列表里会多出一条空名条目。原版 111 键里只有它 name 为空，按 name 空白统一丢弃。 */
		var _ks = Object.keys(defs);
		for (var _ki = 0; _ki < _ks.length; _ki++) {
			var _d = defs[_ks[_ki]];
			if (!_d || typeof _d.name !== "string" || !_d.name.trim()) { delete defs[_ks[_ki]]; }
		}
		return Object.keys(defs).length ? defs : null;
	}
	/* 从 widget 文本解析 scenes 注册表（字符串感知，不 eval 整个对象） */
	function parseScenesFromText(text) {
		var m = text.match(/<<set\s+\$scenes\s+to\s+\{/);
		if (!m) { m = text.match(/\$scenes\s+to\s+\{/); }
		if (!m) { return null; }
		var start = m.index + m[0].length - 1;
		var depth = 0, i = start, end = -1, inStr = false;
		for (; i < text.length; i++) {
			var c = text.charAt(i);
			if (inStr) {
				if (c === "\\") { i++; }
				else if (c === '"') { inStr = false; }
			} else if (c === '"') { inStr = true; }
			else if (c === "{") { depth++; }
			else if (c === "}") { depth--; if (depth === 0) { end = i; break; } }
		}
		if (end < 0) { return null; }
		var body = text.slice(start + 1, end);
		return parseSceneBlocks(body);
	}
	/* v1.4.8：Story 全文恢复——widget "scenes" 段落定位失败（汉化/变体/结构改动）时，
	   遍历全部段落，用键块扫描提取含 scenePassages.includes 解锁表达式的场景定义 */
	function recoverSceneDefsFromStory() {
		try {
			var ps = listAllPassages();
			var collected = {};
			for (var i = 0; i < ps.length; i++) {
				var t = unescapeTweeEntities(ps[i].text);
				if (!t || t.indexOf("unlocked") === -1 || t.indexOf("scenePassages") === -1) { continue; }
				var defs = parseSceneBlocks(t);
				if (defs) {
					var ks = Object.keys(defs);
					for (var j = 0; j < ks.length; j++) {
						var d = defs[ks[j]];
						if (d.unlockedExpr && d.unlockedExpr.indexOf("scenePassages") !== -1) {
							collected[ks[j]] = d; /* 只收 scenePassages 解锁的（原版/模组场景定义特征） */
						}
					}
				}
			}
			return Object.keys(collected).length ? collected : null;
		} catch (e) { return null; }
	}
	/* 场景注册表：优先解析 Story 原文（实时求值 unlocked）→ Story 全文恢复 → V.scenes 缓存。
	   v1.9.28：新增模块级缓存（键 = Story 对象引用 + size + passages 数组引用/长度 三重信号）——
	   Story 被替换、passages 数组被原地替换/增删（测试与热重载场景）即失效重建，
	   避免每次渲染全量扫描全部段落（07h:45 折叠懒渲染 / 07f 锚定 166/180/194 高频调用）。
	   真机 SugarCube Story 静态不变 → 恒命中；缓存只存「widget 解析结果 / Story 恢复结果」，
	   V.scenes 运行时注入每次调用实时合并（不缓存，防陈旧）。 */
	/* v2.0.20：本体 $scenes 未收录、但确有可重放剧情的线。注册表只收「有开始段落 + 段落清单」
	   的场景，街上事件池 / 靠状态变量分支的遭遇线天然不在册（如凯拉尔跟踪反转 15 段）。
	   只在 CE 侧合并展示，不写 V.scenes、不改本体 widget —— 不污染存档，也不影响本体
	   Scene Viewer 的 $scenePassages 解锁判定。 */
	var EXTRA_SCENES = {
		"KylarStalkingReversal": {
			name: "凯拉尔 · 跟踪反转（发现被监视）",
			startPassage: "Kylar Stalking Reversal Hide Confront",
			passages: [
				"Kylar Stalking Reversal Hide Confront",
				"Kylar Stalking Reversal Hide Confront Praise",
				"Kylar Stalking Reversal Hide Confront Scold",
				"Kylar Stalking Reversal Hide Confront Tease",
				"Kylar Stalking Reversal Hide Confront Tease More",
				"Kylar Stalking Reversal Hide Confront Tease Stop",
				"Kylar Stalking Reversal Hide Leave",
				"Kylar Stalking Reversal Beckon Praise",
				"Kylar Stalking Reversal Beckon Tease",
				"Kylar Stalking Reversal Beckon Tease More",
				"Kylar Stalking Reversal Beckon Tease Stop",
				"Kylar Stalking Reversal Beckon Leave",
				"Kylar Stalking Reversal Encounter",
				"Kylar Stalking Reversal Encounter Results",
				"Kylar Stalking Reversal Decline"
			],
			manualVariableChanges: "<<set $location to 'town'>>",
			unlockedExpr: "",
			lockedExpr: ""
		}
	};
	/* 合并 EXTRA_SCENES 到 defs；本体/MOD 已注册的同名键让位，不覆盖。
	   仅在本体注册表非空时合并：本体注册表为空/损坏时保留空态，让剧情页照旧显式报「未读取到场景注册表」，
	   不用 1 条自有场景把错误掩盖成「看起来正常」。 */
	function mergeOneSceneTable(defs, table) {
		if (!table || typeof table !== "object") { return; }
		Object.keys(table).forEach(function (k) {
			if (defs[k]) { return; }
			var s = table[k];
			defs[k] = {
				name: s.name, startPassage: s.startPassage, passages: s.passages.slice(),
				manualVariableChanges: s.manualVariableChanges,
				unlockedExpr: s.unlockedExpr, lockedExpr: s.lockedExpr
			};
		});
	}
	function mergeExtraScenes(defs) {
		if (!defs || typeof defs !== "object") { return defs; }
		if (Object.keys(defs).length === 0) { return defs; }
		mergeOneSceneTable(defs, EXTRA_SCENES);
		/* v2.2.8：初见 7 条 + 格威岚支线 13 条已拆到 07e-scenes-intro.js（单段行数预算） */
		mergeOneSceneTable(defs, (typeof EXTRA_SCENES_EXTRA !== "undefined" ? EXTRA_SCENES_EXTRA : null));
		return applySceneStartFixes(defs);
	}
	var scenesDefsCache = null; /* { ref, size, passRef, passLen, parsed, recovered } */
	function getScenesDefs() {
		var V = getV();
		var st = (typeof Story !== "undefined" && Story) ? Story : null;
		var stSize = (st && typeof st.size === "number") ? st.size : -1;
		var stPass = (st && Array.isArray(st.passages)) ? st.passages : null;
		var stPassLen = stPass ? stPass.length : -1;
		if (!(scenesDefsCache && scenesDefsCache.ref === st && scenesDefsCache.size === stSize
			&& scenesDefsCache.passRef === stPass && scenesDefsCache.passLen === stPassLen)) {
			var parsed = null, recovered = null;
			try {
				var widget = findScenesWidgetText();
				parsed = widget ? parseScenesFromText(widget) : null;
				if (!parsed) { recovered = recoverSceneDefsFromStory(); }
			} catch (e) { parsed = null; recovered = null; }
			scenesDefsCache = { ref: st, size: stSize, passRef: stPass, passLen: stPassLen, parsed: parsed, recovered: recovered };
		}
		var parsedC = scenesDefsCache.parsed;
		if (parsedC) {
			var merged = {};
			Object.keys(parsedC).forEach(function (k) { merged[k] = parsedC[k]; });
			/* v1.9.2 自查：MOD 运行时注入（Object.assign($scenes, {...}) / 框架注册）的键只在
			   V.scenes 存档缓存、不在 widget 原文——合并进解析结果，确保 MOD 区显示运行时新增场景 */
			var sc2 = V && V.scenes;
			if (sc2 && typeof sc2 === "object") {
				Object.keys(sc2).forEach(function (k) {
					if (merged[k]) { return; }
					var s = sc2[k];
					if (!s || typeof s !== "object") { return; }
					merged[k] = {
						name: s.name, startPassage: s.startPassage, passages: Array.isArray(s.passages) ? s.passages.slice() : [],
						manualVariableChanges: s.manualVariableChanges,
						unlockedExpr: typeof s.unlocked === "string" ? s.unlocked : "",
						lockedExpr: typeof s.lockedMessage === "string" ? s.lockedMessage : "",
						lockedCache: s.lockedMessage, unlockedCache: s.unlocked
					};
				});
			}
			mergeExtraScenes(merged);
			return { defs: merged, live: true };
		}
		/* v1.4.8：widget 段落定位失败 → Story 全文恢复（汉化/段落名变体兜底） */
		var recoveredC = scenesDefsCache.recovered;
		if (recoveredC) {
			var out2 = {};
			Object.keys(recoveredC).forEach(function (k) { out2[k] = recoveredC[k]; });
			mergeExtraScenes(out2);
			return { defs: out2, live: true };
		}
		var sc = V && V.scenes;
		if (sc && typeof sc === "object") {
			var out = {};
			Object.keys(sc).forEach(function (k) {
				var s = sc[k];
				if (!s || typeof s !== "object") { return; }
				out[k] = {
					name: s.name, startPassage: s.startPassage, passages: Array.isArray(s.passages) ? s.passages.slice() : [],
					manualVariableChanges: s.manualVariableChanges,
					/* v1.4.8：缓存里 unlocked 若为表达式字符串（原版 scenes 对象字面量形态）→ 可提取解锁标记一键完成 */
					unlockedExpr: typeof s.unlocked === "string" ? s.unlocked : "",
					lockedExpr: typeof s.lockedMessage === "string" ? s.lockedMessage : "",
					lockedCache: s.lockedMessage, unlockedCache: s.unlocked
				};
			});
			mergeExtraScenes(out);
			return Object.keys(out).length ? { defs: out, live: false } : { defs: {}, live: false };
		}
		/* v2.0.20：此分支（无 Story 且无 V.scenes，本体注册表完全读不到）**不合并 EXTRA_SCENES** ——
		   保留「注册表缺失」的显式提示，比只列出 1 条自有场景更有用；EXTRA 在前三条正常分支均已合并 */
		return { defs: {}, live: false };
	}
