/* 职责：面板外壳续 —— 外层页签分发（switchOuterTab）、页签状态持久化（mbCEUiLoad / mbCEUiSave / mbCEUiCollapsed）、主题切换 */
	/* 2026-11-22 性能：全量重绘后恢复滚动位。pane.textContent="" 的瞬间内容高度归零，
	   浏览器会把 .mce-body.scrollTop 钳到 0（在列表底部点「应用」会跳回顶部）。
	   keepTop 只由调用方在「目标 pane 激活」时提供（非激活 pane 不得动共享滚动容器）。 */
	function mceRestoreScroll(bodyEl, keepTop) {
		try {
			if (!bodyEl || !(keepTop > 0)) { return; }
			bodyEl.scrollTop = Math.min(keepTop, Math.max(0, bodyEl.scrollHeight || 0));
		} catch (e) { /* 恢复失败不影响渲染 */ }
	}
	function switchOuterTab(name) {
		var tabs = root.querySelectorAll(".mce-tabs button");
		var i;
		for (i = 0; i < tabs.length; i++) {
			tabs[i].classList.toggle("mce-active", tabs[i].getAttribute("data-tab") === name);
		}
		var panes = root.querySelectorAll(".mce-pane");
		for (i = 0; i < panes.length; i++) {
			panes[i].classList.toggle("mce-active", panes[i].getAttribute("data-pane") === name);
		}
		/* 2026-12-01：键盘 / 点击切到右侧隐藏页签时，把激活页签滚进可视区；桌面页签溢出后
		   「衣装 / 日历」不能再靠用户猜横向滚动才能找到。 */
		try {
			var activeTab = root.querySelector(".mce-tabs button.mce-active");
			if (activeTab && typeof activeTab.scrollIntoView === "function") {
				activeTab.scrollIntoView({ block: "nearest", inline: "nearest" });
			}
		} catch (eTab) { /* 滚动失败不影响切页 */ }
		mbCEUiSave({ tab: name }); /* v1.8.12 持久化：记录当前页签 */
		/* 页签 → 渲染器分发表（v2.2.8 由 8 条 if 链改为查表：加页签只加一项，不再把 switchOuterTab 的
		   圈复杂度往上顶；函数引用在调用时求值，届时所有段都已加载） */
		var renders = {
			player: renderPlayerGame,
			char: renderCards,
			stage: renderStagePane,
			scenes: renderScenes,
			places: renderPlaces,
			global: renderGlobal,
			mods: renderModCheats,
			yanling: renderYanling, /* v2.0.0.006 言灵页（07i-yanling.js） */
			outfit: renderOutfit, /* 2026-11-30 衣装页（07z-outfit-*） */
			calendar: renderCalendar /* v2.2.8 事件日历页（07x-calendar.js） */
		};
		var fn = renders[name];
		if (typeof fn === "function") { fn(); }
		/* P1：切换页签后按新活动 pane 重新挂确认条，避免旧 DOM 被清后条目“消失”。 */
		try { if (typeof mbCEPreviewShow === "function") { mbCEPreviewShow(); } } catch (ePv) {}
	}

	/* ============ v1.8.12 面板状态持久化（localStorage：页签 / 特质搜索词 / 折叠状态 / 当前角色 / 内层页签） ============ */
	/** @type {any} */
	var mbCEUiState = { tab: "char", filter: "", collapsed: {}, curName: "", innerTab: "romance", placesTab: "direct", theme: "gold", charFilter: "", diffPreview: "0", placeOpen: {}, fx: "1", tex: "1", orn: "1" };
	var mbCEUiStateKey = "mbCE_ui_state_v1";
	var mbCEUiSavedRaw = null; /* v2.2.1 上次实际写入 localStorage 的串化值（同值跳过） */
	/* v2.2.1 UI 精修：折叠类标志逐键过滤（mceFilterFlags）——损坏/外源写入的脏键按条丢弃，
	   不整对象替换（避免一个脏键污染全组）。fx/tex/orn 为外观三开关，白名单 "1"/"0"。 */
	function mceFilterFlags(obj) {
		var out = {};
		try {
			if (!obj || typeof obj !== "object") { return out; }
			var ks = Object.keys(obj);
			for (var i = 0; i < ks.length; i++) {
				var v = obj[ks[i]];
				if (v === 1 || v === 0) { out[ks[i]] = v; }
			}
		} catch (e) { /* 脏对象 → 空组 */ }
		return out;
	}
	/* v2.2.1 外观三开关单键白名单赋值（load/save 共用；抽 helper 压函数复杂度） */
	function mceUiOptApply(src, dst, key) {
		try {
			var v = src && src[key];
			if (v === "1" || v === "0") { dst[key] = v; }
		} catch (e) { /* 脏入参 → 跳过 */ }
	}
	/* v2.0.23 四主题：黑金 gold（默认，不挂类）/ 星空蓝 starry / 赛博朋克 cyberpunk / 青瓷 jade。
	   设计参考 MapleLantern v1.1.8 src/style.css 的 amber / star / cyberpunk / jade 四套 token 原文；
	   CE 的 gold 保持不变，只新增两套并把 starry 升级到 MapleLantern 的 star 数值。
	   类名沿用 mce-theme-<name>，gold 无类（历史兼容：旧存档/旧 localStorage 只有 starry|gold）。 */
	var MCE_THEMES = ["gold", "starry", "cyberpunk", "jade"];
	function mbCEThemeValid(name) { return MCE_THEMES.indexOf(name) !== -1; }
	function mbCEUiLoad() {
		try {
			var raw = (typeof localStorage !== "undefined" && localStorage) ? localStorage.getItem(mbCEUiStateKey) : null;
			if (!raw) { return; }
			var obj = JSON.parse(raw);
			if (obj && typeof obj === "object") {
				if (typeof obj.tab === "string") { mbCEUiState.tab = obj.tab; }
				if (typeof obj.filter === "string") { mbCEUiState.filter = obj.filter; curPlayerFilter = obj.filter; }
				if (obj.collapsed && typeof obj.collapsed === "object") { mbCEUiState.collapsed = mceFilterFlags(obj.collapsed); }
				/* v1.8.12 二轮优化：记住上次操作角色与角色页内层页签（切存档/重开面板免重新找） */
				if (typeof obj.curName === "string") { mbCEUiState.curName = obj.curName; }
				if (obj.innerTab === "romance" || obj.innerTab === "transform") { mbCEUiState.innerTab = obj.innerTab; curInnerTab = obj.innerTab; }
				/* v1.9.0 场景页子页签持久化（场景直达/地点） */
				if (obj.placesTab === "stage" || obj.placesTab === "direct") { mbCEUiState.placesTab = obj.placesTab; }
				/* v1.9.29 主题与角色页搜索词持久化 */
				if (mbCEThemeValid(obj.theme)) { mbCEUiState.theme = obj.theme; } /* v2.0.23 白名单扩到四主题 */
				if (typeof obj.charFilter === "string") { mbCEUiState.charFilter = obj.charFilter; charSearch = obj.charFilter; }
				/* v2.0.7：diff 预览开关持久化（此前 mbCEUiLoad 无此分支，刷新页面后开关丢失 →
				   玩家体感「预览没啥作用」）。只有明确存过 "1"/"0" 才恢复。 */
				if (obj.diffPreview === "1" || obj.diffPreview === "0" || obj.diffPreview === "true" || obj.diffPreview === "false") {
					mbCEUiState.diffPreview = (obj.diffPreview === "1" || obj.diffPreview === "true") ? "1" : "0";
				}
				/* v2.0.16：场景直达子入口折叠状态（组 id → 1 展开 / 0 收起）。此前无此键，
				   加子入口后若不持久化，切页签或重开面板就会全部收回折叠态。 */
				if (obj.placeOpen && typeof obj.placeOpen === "object") { mbCEUiState.placeOpen = mceFilterFlags(obj.placeOpen); }
				/* v2.2.1 外观三开关持久化（fx 动效 / tex 纹理 / orn 边饰），只认 "1"/"0" */
				var optKeys = ["fx", "tex", "orn"];
				for (var oi = 0; oi < optKeys.length; oi++) { mceUiOptApply(obj, mbCEUiState, optKeys[oi]); }
			}
		} catch (e) { /* 读不到偏好 → 保留默认 UI 状态 */ }
	}
	function mbCEUiSave(partial) {
		try {
			if (partial) {
				if (typeof partial.tab === "string") { mbCEUiState.tab = partial.tab; }
				if (typeof partial.filter === "string") { mbCEUiState.filter = partial.filter; }
				if (partial.collapsed) { mbCEUiState.collapsed = partial.collapsed; }
				if (typeof partial.curName === "string") { mbCEUiState.curName = partial.curName; }
				if (partial.innerTab === "romance" || partial.innerTab === "transform") { mbCEUiState.innerTab = partial.innerTab; }
				if (partial.placesTab === "stage" || partial.placesTab === "direct") { mbCEUiState.placesTab = partial.placesTab; }
				if (mbCEThemeValid(partial.theme)) { mbCEUiState.theme = partial.theme; } /* v2.0.23 白名单扩到四主题 */
				if (typeof partial.charFilter === "string") { mbCEUiState.charFilter = partial.charFilter; }
				/* v2.0.7：diff 预览开关（"1"/"0"）与布尔入参都接受 */
				if (partial.diffPreview === "1" || partial.diffPreview === "0" || partial.diffPreview === "true" || partial.diffPreview === "false" ||
					partial.diffPreview === true || partial.diffPreview === false) {
					mbCEUiState.diffPreview = (partial.diffPreview === "1" || partial.diffPreview === "true" || partial.diffPreview === true) ? "1" : "0";
				}
				/* v2.0.16：场景直达子入口折叠状态（组 id → 1/0），与 collapsed 同款白名单合并 */
				if (partial.placeOpen && typeof partial.placeOpen === "object") { mbCEUiState.placeOpen = partial.placeOpen; }
				/* v2.2.1 外观三开关（同载入白名单） */
				var optKeys = ["fx", "tex", "orn"];
				for (var oi = 0; oi < optKeys.length; oi++) { mceUiOptApply(partial, mbCEUiState, optKeys[oi]); }
			}
			if (typeof localStorage !== "undefined" && localStorage) {
				/* v2.2.1 同值不写：17 个调用点高频触发（折叠/切页签/悬浮球拖动），
				   串化比对跳过无变化的 setItem，摊平 localStorage 写放大（P2-11）。 */
				var serialized = JSON.stringify(mbCEUiState);
				if (serialized !== mbCEUiSavedRaw) {
					mbCEUiSavedRaw = serialized;
					localStorage.setItem(mbCEUiStateKey, serialized);
				}
			}
		} catch (e) { /* 持久化失败 → 偏好仅本次会话生效，不打断面板操作 */ }
	}
	function mbCEUiCollapsed(tcat, open) {
		mbCEUiState.collapsed[tcat] = open ? 0 : 1;
		mbCEUiSave({ collapsed: mbCEUiState.collapsed });
	}

	/* ============ v2.0.23 四主题：黑金（gold）/ 星空蓝（starry）/ 赛博朋克（cyberpunk）/ 青瓷（jade） ============
	   切换只做三件事：置主题状态、按主题名挂/摘 mce-theme-* 类（三类别互斥，gold 三类全摘）、
	   把主题名写到 documentElement 的 data-mce-theme（按压涟漪环挂在 body 层、不在 #mce-root 内，
	   拿不到 root 的变量继承，只能靠 html 属性这条通道才能让「点击特效」跟着主题换色）。
	   token 覆盖全在 07a-shell3-fx.js（MB_CSS += 追加，段序在 07a-shell.js 之后 → 同特异度后写生效），
	   所以本文件不碰 CSS，07a-shell.js 的 400 行顶格约束不受影响。 */
	var MCE_THEME_CLASSES = ["mce-theme-starry", "mce-theme-cyberpunk", "mce-theme-jade"];
	function setTheme(name, silent, manual) {
		try {
			/* v2.2.1 第三参 manual：主题选择器/循环切换传 true → 摘宿主 token 并切到手动主题
			   （mbCEMarkManualTheme 在 07a-host-compat.js，段序更早 → 函数声明同作用域可用）；
			   ensureDom 的存档恢复仍走 silent（不夺手动优先权）。 */
			if (manual === true) { mbCEMarkManualTheme(); }
			var t = mbCEThemeValid(name) ? name : "gold"; /* 非法/未知一律回落 gold，不写脏值 */
			mbCETheme = t;
			var cls = t === "gold" ? "" : "mce-theme-" + t;
			var nodes = [root, toggleBtn];
			var i, j;
			for (i = 0; i < nodes.length; i++) {
				var n = nodes[i];
				if (!n || !n.classList) { continue; }
				for (j = 0; j < MCE_THEME_CLASSES.length; j++) { n.classList.remove(MCE_THEME_CLASSES[j]); }
				if (cls) { n.classList.add(cls); }
			}
			/* 确认条是独立 DOM（挂 #story 内），有自己的一份就在这里同步；没有就等它下次创建时按 getTheme() 取。
			   守卫 document：本函数在无 DOM 的实例（纯逻辑测试 / 早于 ensureDom）里也会被调，
			   直接取 document.querySelector 会抛 TypeError，被外层 catch 吞成「回落 gold」——曾让 59.42 假失败。 */
			/* 只判 document 本身在不在；不要写 document.querySelector 的存在性判断——
			   TS 认定 DOM 上该方法恒有（TS2774），且假 DOM 该抛的仍要能兜住，故用 try 而不是 && 链。 */
			var doc = (typeof document !== "undefined" && document) ? document : null;
			var box = null;
			if (doc) { try { box = doc.querySelector(".mce-anchor-prompt"); } catch (e) { box = null; } }
			if (box && box.classList) {
				for (j = 0; j < MCE_THEME_CLASSES.length; j++) { box.classList.remove(MCE_THEME_CLASSES[j]); }
				if (cls) { box.classList.add(cls); }
			}
			if (doc && doc.documentElement) {
				try { doc.documentElement.setAttribute("data-mce-theme", t); } catch (e) { /* 无 root 时忽略 */ }
			}
			if (!silent) { mbCEUiSave({ theme: t }); }
			return t;
		} catch (e) { return "gold"; }
	}
	function getTheme() { return mbCETheme; }
	/* 主题按钮循环顺序：gold → starry → cyberpunk → jade → gold。
	   顺序有讲究：黑金是默认，星空蓝是玩家最熟悉的第二态（放紧邻第一档，老玩家切一下就到）；
	   赛博朋克与青瓷是新增的强风格，排在后面不干扰日常使用。 */
	function cycleTheme() {
		var cur = mbCETheme;
		var idx = MCE_THEMES.indexOf(cur);
		var next = MCE_THEMES[(idx + 1) % MCE_THEMES.length];
		return setTheme(next, false, true);
	}

	/* ============ v1.8.12 面板内错误收集器（window error + console.error → 红点 + 堆栈 + 一键复制） ============ */
	var mbCEErrors = [];
	var mbCEErrCap = 50;
	var mbCEHookDone = false;
	var mbCEErrBtn = null;
	var mbCEErrBox = null;
	var mbCEErrRows = null;
	/* v1.8.12 三巡优化：风暴熔断状态——同源 60 秒窗口合并计数，单源 ≥20 熔断 60 秒，全局 ≥200/分钟 全熔断 30 秒。
	   切断「第三方特效层每帧 console.error → 收集器高频 DOM 写」的放大循环（DoLGameUI 等每帧刷 spotlight/glow 报错时不再卡顿）。
	   四巡优化：byKey 有界（>500 丢弃最旧一半）+ 速率桶化（每分钟两桶 O(1)，替代时间戳数组）+ 面板关闭不写 badge DOM。 */
	var mbCEFuse = { byKey: {}, curCount: 0, prevCount: 0, minIdx: -1, pushCount: 0, fuseAllUntil: 0 };
	var mbCEBadgeTimer = null;
	function mbCEInFuseAll() { return Date.now() < mbCEFuse.fuseAllUntil; }
	function mbCEFuseClean() {
		try {
			var keys = Object.keys(mbCEFuse.byKey);
			if (keys.length <= 500) { return; }
			keys.sort(function (a, b) { return mbCEFuse.byKey[a].t - mbCEFuse.byKey[b].t; });
			var drop = Math.floor(keys.length / 2);
			for (var i = 0; i < drop; i++) { delete mbCEFuse.byKey[keys[i]]; }
		} catch (e) {}
	}
	function mbCEUpdateErrBadge(force) {
		/* 面板关闭时只记数据不写 DOM（省 CPU）；open() 时 force 刷新 */
		if (!openFlag && !force) { return; }
		/* force=true（清空/打开面板等明确操作）→ 同步立即写，不节流；普通 push 200ms 节流合并 */
		if (force) {
			if (mbCEBadgeTimer) { clearTimeout(mbCEBadgeTimer); mbCEBadgeTimer = null; }
			mbCEWriteErrBadge();
			return;
		}
		if (mbCEBadgeTimer) { return; }
		mbCEBadgeTimer = setTimeout(function () {
			mbCEBadgeTimer = null;
			mbCEWriteErrBadge();
		}, 200);
	}
	function mbCEWriteErrBadge() {
		try {
			if (!mbCEErrBtn) { return; }
			var n = mbCEErrors.length;
			mbCEErrBtn.textContent = n > 99 ? "99+" : String(n);
			if (mbCEErrBtn.classList) { mbCEErrBtn.classList.toggle("mce-on", n > 0); }
			else if (mbCEErrBtn.style) { mbCEErrBtn.style.display = n > 0 ? "inline-block" : "none"; }
			mbCEErrBtn.title = "面板内错误收集：" + n + " 条（点击查看 / 一键复制）" + (mbCEInFuseAll() ? " ⚠ 高频错误已熔断" : "");
		} catch (e) {}
	}
	function mbCEFmtTime(t) {
		var d = new Date(t || Date.now());
		function p(n) { return n < 10 ? "0" + n : String(n); }
		return p(d.getHours()) + ":" + p(d.getMinutes()) + ":" + p(d.getSeconds());
	}
	function mbCEPushError(msg, src, stack) {
		try {
			var now = Date.now();
			var m = String(msg || "未知错误").slice(0, 400);
			/* 七巡/九巡：第三方噪音源归一化——DoLGameUI 特效层 4 种消息 + 其他已知第三方模组报错（DependenceChecker/
			   TweeReplacer/ReplacePatcher/ModOrderContainer），交替刷屏时各自独立成源绕过单源熔断，归一为同源后
			   命中「单源 ≥20 熔断」，不再以多源各刷十几条挤满收集器 */
			var noiseRules = [
				{ re: /^Error evaluating layer (spotlight|glow|linearGradient|flatColorOverlay) property src$/, label: "特效层(DoLGameUI)" },
				{ re: /^DependenceChecker\.check\(\) not found mod /, label: "DependenceChecker(DoLGameUI)" },
				{ re: /^\[TweeReplacer\] do_patch\(\)/, label: "TweeReplacer(第三方)" },
				{ re: /^\[ReplacePatcher\] patchInReplaceParamsItem\(\)/, label: "ReplacePatcher(Paperdoll+)" },
				{ re: /^ModOrderContainer getByNameOneWithAlias\(\) cannot find name\/alias\./, label: "ModOrderContainer(第三方)" },
				{ re: /^ModOrderContainer getByNameOne\(\) cannot find name\./, label: "ModOrderContainer(SimpleFrameworks)" }
			];
			for (var ni = 0; ni < noiseRules.length; ni++) {
				if (noiseRules[ni].re.test(m)) { m = "第三方噪音·" + noiseRules[ni].label; break; }
			}
			var s = String(src || "").slice(0, 200);
			var key = m + "|" + s;
			/* 风暴计数（60 秒窗口） */
			var st = mbCEFuse.byKey[key];
			if (!st || (now - st.t) > 60000) { st = { n: 0, t: now }; }
			st.n++;
			st.t = now;
			mbCEFuse.byKey[key] = st;
			/* 全局速率：每分钟滚动两桶 O(1) 计数（四巡：替代时间戳数组，错误风暴下内存恒定） */
			var minNow = Math.floor(now / 60000);
			if (mbCEFuse.minIdx !== minNow) {
				mbCEFuse.prevCount = mbCEFuse.curCount;
				mbCEFuse.curCount = 0;
				mbCEFuse.minIdx = minNow;
			}
			mbCEFuse.curCount++;
			if (mbCEFuse.curCount + mbCEFuse.prevCount >= 200) { mbCEFuse.fuseAllUntil = now + 30000; }
			/* 四巡：熔断计数表有界——每 64 次 push 检查一次，>500 键丢弃最旧一半（防御错误源键无限变化） */
			mbCEFuse.pushCount++;
			if (mbCEFuse.pushCount % 64 === 0) { mbCEFuseClean(); }
			/* 熔断判定：单源 ≥20 次（窗口内）或全局熔断期 → 忽略不占条目 */
			if (st.n > 20 || mbCEInFuseAll()) { mbCEUpdateErrBadge(); return; }
			/* 同源 60 秒内合并计数（×N） */
			var last = mbCEErrors.length ? mbCEErrors[mbCEErrors.length - 1] : null;
			if (last && last.msg === m && last.src === s && (now - last.t) < 60000) {
				last.n = (last.n || 1) + 1;
				last.t = now;
				mbCEUpdateErrBadge();
				return;
			}
			mbCEErrors.push({ t: now, msg: m, src: s, stack: String(stack || "").slice(0, 800), n: 1 });
			if (mbCEErrors.length > mbCEErrCap) { mbCEErrors.shift(); }
			mbCEUpdateErrBadge();
		} catch (e) {}
	}
	function mbCERenderErrBox() {
		if (!mbCEErrRows) { return; }
		mbCEErrRows.textContent = "";
		/* v1.8.12 三巡优化：熔断提示（高频第三方错误被忽略时告知用户） */
		if (mbCEInFuseAll()) {
			mbCEErrRows.appendChild(el("div", "mce-errrow mce-err-fuse", "⚠ 高频错误风暴已熔断（30 秒）：期间同类错误不再记录，避免刷屏卡顿。点击「清空」可复位。"));
		}
		if (!mbCEErrors.length) {
			mbCEErrRows.appendChild(el("div", "mce-errrow", "（无记录的错误）"));
		}
		var i;
		for (i = mbCEErrors.length - 1; i >= 0; i--) {
			var e = mbCEErrors[i];
			var row = el("div", "mce-errrow");
			row.appendChild(el("div", "mce-err-msg", "[" + mbCEFmtTime(e.t) + "] #" + (mbCEErrors.length - i) + " " + e.msg + (e.n > 1 ? " ×" + e.n : "")));
			if (e.src) { row.appendChild(el("div", "mce-err-src", e.src)); }
			if (e.stack) { row.appendChild(el("div", "mce-err-src", String(e.stack).split("\n").slice(0, 3).join(" ↲ "))); }
			mbCEErrRows.appendChild(row);
		}
	}
	function mbCEToggleErrBox() {
		if (!mbCEErrBox) { return; }
		var on = mbCEErrBox.classList.toggle("mce-on");
		if (on) { mbCERenderErrBox(); }
	}
	function mbCECopyErrors() {
		try {
			var text = mbCEErrors.map(function (e, i) { return "#" + (i + 1) + " " + e.msg + (e.n > 1 ? " ×" + e.n : "") + (e.src ? " @" + e.src : "") + (e.stack ? "\n" + e.stack : ""); }).join("\n\n");
			if (!text) { text = "（无错误记录）"; }
			if (typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.writeText) {
				navigator.clipboard.writeText(text).then(function () { setStatus("已复制 " + mbCEErrors.length + " 条错误到剪贴板", MCE_CLS.ok); }, function () { setStatus("复制失败（浏览器限制），请手动选择", MCE_CLS.err); });
			} else {
				setStatus("（共 " + mbCEErrors.length + " 条错误，详见上方列表）", "");
			}
		} catch (e) { setStatus("复制失败", MCE_CLS.err); }
	}
	function mbCEHookErrors() {
		if (mbCEHookDone) { return; }
		mbCEHookDone = true;
		try {
			if (typeof window === "undefined") { return; }
			window.addEventListener("error", function (ev) {
				try {
					var e = ev && ev.error;
					mbCEPushError(ev && ev.message ? ev.message : "未知错误",
						ev && ev.filename ? ev.filename + (ev.lineno ? ":" + ev.lineno : "") : "",
						e && e.stack ? e.stack : "");
				} catch (e2) { /* 错误池上报自身失败必须静默，避免级联二次错误 */ }
			});
			/* v1.8.12 优化：Promise 拒绝（未捕获的 async/await 异常）同样进面板 */
			if (typeof window.addEventListener === "function") {
				window.addEventListener("unhandledrejection", function (ev) {
					try {
						var r = ev && ev.reason;
						mbCEPushError("未处理的 Promise 拒绝：" + (r && r.message ? r.message : (r ? String(r) : "未知原因")),
							"unhandledrejection",
							r && r.stack ? r.stack : "");
					} catch (e2) { /* 错误池上报自身失败必须静默，避免级联二次错误 */ }
				});
			}
			if (window.console && typeof window.console.error === "function") {
				var origErr = window.console.error;
				window.console.error = function () {
					try {
						var parts = [];
						for (var i = 0; i < arguments.length; i++) {
							var a = arguments[i];
							parts.push(a && a.stack ? a.stack : String(a));
						}
						mbCEPushError(parts.join(" | "), "console.error", "");
					} catch (e2) { /* 上报失败不得阻断后续 origErr 输出 */ }
					origErr.apply(this, /** @type {any} */ (arguments));
				};
			}
		} catch (e) { /* 钩子安装失败不阻断面板加载（退化为无全局错误采集） */ }
	}

