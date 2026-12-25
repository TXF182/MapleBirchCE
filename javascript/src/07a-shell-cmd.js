/* 职责：全局命令面板（2026-12-22）——头部「搜索」与 Ctrl/Cmd+K 打开，支持页签跳转、
   当前页分组/条目定位（自动展开折叠组并高亮）、常用目的地与最近访问。 */
/* 追加样式：独立文件，段序在 07a-shell4-orn.js 后，复用主题 token。 */
MB_CSS +=
	".mce-cmd-mask{display:none;position:absolute;inset:0;z-index:30;background:rgba(0,0,0,.55);padding:10px;box-sizing:border-box;align-items:flex-start;justify-content:center;overscroll-behavior:contain}" +
	".mce-cmd-mask[data-open=\"1\"]{display:flex}" +
	".mce-cmd-box{width:min(100%,520px);max-height:86%;display:flex;flex-direction:column;background:var(--mce-bg-panel);border:1px solid var(--mce-border-ctl);border-radius:var(--mce-radius-card);box-shadow:0 18px 50px rgba(0,0,0,.6);overflow:hidden}" +
	".mce-cmd-top{display:flex;gap:6px;padding:8px;border-bottom:1px solid var(--mce-border-quiet);flex:none}" +
	".mce-cmd-inp{flex:1;min-width:0;min-height:32px;padding:4px 8px;background:var(--mce-bg-input);color:var(--mce-txt-bright);border:1px solid var(--mce-border-ctl);border-radius:var(--mce-radius-sm);font:inherit;font-size:var(--mce-fs-base);outline:none}" +
	".mce-cmd-inp:focus{border-color:var(--mce-accent)}" +
	".mce-cmd-close,.mce-cmd-row{font-family:inherit;cursor:pointer}" +
	".mce-cmd-close{flex:none;min-height:32px;padding:0 9px;background:var(--mce-bg-btn);color:var(--mce-txt-mid);border:1px solid var(--mce-border-ctl);border-radius:var(--mce-radius-sm)}" +
	".mce-cmd-res{flex:1;overflow-y:auto;padding:6px;overscroll-behavior:contain;min-height:80px}" +
	".mce-cmd-row{display:flex;align-items:center;gap:8px;width:100%;text-align:left;padding:6px 8px;background:transparent;border:1px solid transparent;border-radius:var(--mce-radius-sm);color:var(--mce-txt)}" +
	".mce-cmd-row:hover,.mce-cmd-row.mce-cmd-on{background:var(--mce-bg-hover);border-color:var(--mce-accent)}" +
	".mce-cmd-kind{flex:none;font-size:var(--mce-fs-xs);color:var(--mce-accent);border:1px solid var(--mce-border-soft);border-radius:var(--mce-radius-pill);padding:1px 5px}" +
	".mce-cmd-row-main{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:var(--mce-fs-base)}" +
	".mce-cmd-row-sub{flex:none;max-width:42%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:var(--mce-fs-xs);color:var(--mce-txt-dim)}" +
	".mce-cmd-empty,.mce-cmd-foot{padding:8px 10px;color:var(--mce-txt-dim);font-size:var(--mce-fs-btn)}" +
	".mce-cmd-foot{flex:none;border-top:1px solid var(--mce-border-quiet)}" +
	"@media (max-width:560px){.mce-cmd-mask{padding:calc(6px + env(safe-area-inset-top,0px)) 6px calc(6px + env(safe-area-inset-bottom,0px))}.mce-cmd-box{max-height:92%}.mce-cmd-inp,.mce-cmd-close{min-height:var(--mce-touch-h)}.mce-cmd-inp{font-size:16px}}" ;
MB_CSS +=
	"#mce-root{max-height:calc(100vh - 16px);max-height:calc(100dvh - 16px)}" +
	"@media (max-width:560px){#mce-root{max-height:100vh;max-height:100dvh;box-sizing:border-box;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}}" ;

var MCE_CMD_RECENT_KEY = "mbCE_cmd_recent_v1";
/** @type {{open: boolean, results: any[], active: number, recent: string[], prevFocus: any}} */
var mceCmdState = { open: false, results: [], active: 0, recent: [], prevFocus: null };
/** @type {{mask: any, inp: any, res: any}} */
var mceCmdNodes = { mask: null, inp: null, res: null };

function mbCECmdNorm(s) {
	return String(s == null ? "" : s).toLowerCase().replace(/\s+/g, " ").trim();
}
function mbCECmdRecentLoad() {
	try {
		if (typeof localStorage === "undefined" || !localStorage) { return []; }
		var raw = localStorage.getItem(MCE_CMD_RECENT_KEY);
		var arr = raw ? JSON.parse(raw) : [];
		if (!Array.isArray(arr)) { return []; }
		return arr.filter(function (x) { return typeof x === "string" && x.length <= 24; }).slice(0, 5);
	} catch (e) { return []; }
}
function mbCECmdRecentSave(arr) {
	try {
		if (typeof localStorage !== "undefined" && localStorage) {
			localStorage.setItem(MCE_CMD_RECENT_KEY, JSON.stringify((arr || []).slice(0, 5)));
		}
	} catch (e) { /* 隐私模式 / 配额满：仅本会话记忆 */ }
}
function mbCECmdRemember(tab) {
	if (!tab) { return; }
	var arr = [tab].concat(mceCmdState.recent.filter(function (x) { return x !== tab; })).slice(0, 5);
	mceCmdState.recent = arr;
	mbCECmdRecentSave(arr);
}
function mbCECmdTabDefs() {
	/** @type {any[]} */
	var out = [];
	if (!root) { return out; }
	MCE_PANELS.forEach(function (p) {
		out.push({ id: p.id, label: mbCECmdNorm(p.title), kw: p.keywords || "" });
	});
	return out;
}
function mbCECmdDestDefs() {
	return [
		{ tab: "global", label: "主题与外观", match: "主题", kw: "主题 外观 颜色 主题皮肤 动效 纹理 边饰" },
		{ tab: "global", label: "统一回退中心", match: "统一回退中心", kw: "回退 撤销 留痕 恢复" },
		{ tab: "global", label: "数值固定（锁定）", match: "数值固定", kw: "数值 固定 锁定" },
		{ tab: "global", label: "防护与纯净模式", match: "纯净模式", kw: "纯净 防护 拦截" },
		{ tab: "global", label: "潜伏者与自动搬运", match: "潜伏者", kw: "潜伏者 自动搬运 水烟馆" },
		{ tab: "char", label: "角色快速面板", match: "快速面板", kw: "角色 快速 属性 金钱 武器" },
		{ tab: "outfit", label: "衣装与类型工坊", match: "类型工坊", kw: "衣装 服装 衣柜 类型 工坊" },
		{ tab: "scenes", label: "剧情直达", match: "直达", kw: "剧情 直达 任务 解锁" },
		{ tab: "places", label: "地点阶段任务", match: "地点", kw: "地点 阶段 市政 农场" },
		{ tab: "cmd", cmd: "errors", label: "错误日志", match: "", kw: "错误 日志 报错 诊断 复制" },
		{ tab: "", cmd: "diag", label: "状态诊断", match: "", kw: "诊断 状态 健康 框架 api 错误" }
	];
}
function mbCECmdActivePane() {
	return root ? root.querySelector(".mce-pane.mce-active") : null;
}
function mbCECmdScanItems() {
	var pane = mbCECmdActivePane();
	/** @type {any[]} */
	var out = [];
	if (!pane) { return out; }
	var tab = pane.getAttribute("data-pane") || "";
	var els = pane.querySelectorAll(".mce-sec-head,.mce-group-h,.mce-collapse-head,.mce-subtabs button,.mce-row,.mce-stage,.mce-card,.mce-data-card");
	var seen = {};
	var cap = Math.min(els.length, 1200);
	for (var i = 0; i < cap; i++) {
		var elx = els[i];
		var txt = mbCECmdNorm(elx.textContent);
		if (txt.length < 2 || txt.length > 90 || seen[txt]) { continue; }
		seen[txt] = 1;
		out.push({ kind: "item", tab: tab, label: txt, match: txt, kw: txt, sub: "当前页" });
	}
	return out;
}
function mbCECmdScore(item, q, tokens) {
	var hay = mbCECmdNorm(item.label + " " + item.kw);
	for (var i = 0; i < tokens.length; i++) {
		if (hay.indexOf(tokens[i]) === -1) { return -1; }
	}
	if (item.label === q) { return 0; }
	if (item.label.indexOf(q) === 0) { return 1; }
	if (item.label.indexOf(q) !== -1) { return 2; }
	return 3;
}
function mbCECmdIndex(query) {
	var q = mbCECmdNorm(query);
	var defs = mbCECmdTabDefs();
	var tabs = defs.map(function (d) {
		return { kind: "tab", tab: d.id, label: d.label, match: "", kw: d.kw, sub: "页签" };
	});
	if (!q) {
		/** @type {any[]} */
		var out = (typeof mbCECmdRecentResolve === "function") ? mbCECmdRecentResolve(mceCmdState.recent) : [];
		var recentTabs = {};
		mceCmdState.recent.forEach(function (k) {
			if (typeof k !== "string" || k.indexOf("jump:") === 0 || k.indexOf("action:") === 0 || k.indexOf("cmd:") === 0) { return; }
			recentTabs[k.indexOf("tab:") === 0 ? k.slice(4) : k] = 1;
		});
		tabs.forEach(function (t) { if (!recentTabs[t.tab]) { out.push(t); } });
		return out.slice(0, 20);
	}
	var tokens = q.split(" ");
	/** @type {any[]} */
	var items = tabs.map(function (t) {
		return { kind: "tab", tab: t.tab, label: t.label, match: "", kw: t.kw, sub: "页签" };
	});
	mbCECmdDestDefs().forEach(function (d) {
		items.push({ kind: d.cmd ? "cmd" : "jump", tab: d.tab, cmd: d.cmd || "", label: mbCECmdNorm(d.label), match: d.match, kw: d.kw, sub: "快捷跳转" });
	});
	if (typeof mbCEActionSearchDefs === "function") {
		mbCEActionSearchDefs().forEach(function (a) {
			items.push({ kind: "action", action: a.id, tab: a.tab, label: mbCECmdNorm(a.label), kw: mbCECmdNorm(a.keywords || ""), sub: a.danger ? "动作 · 危险" : "动作" });
		});
	}
	items = items.concat(mbCECmdScanItems());
	var scored = [];
	items.forEach(function (it, idx) {
		var sc = mbCECmdScore(it, q, tokens);
		if (sc >= 0) { scored.push({ it: it, sc: sc, idx: idx }); }
	});
	scored.sort(function (a, b) { return a.sc - b.sc || a.idx - b.idx; });
	return scored.slice(0, 30).map(function (x) { return x.it; });
}
var MCE_CMD_KIND_LABELS = { tab: "页签", cmd: "命令", jump: "跳转", item: "条目", action: "动作" };
function mbCECmdMakeRow(it, i) {
	var on = i === mceCmdState.active;
	var row = el("button", "mce-cmd-row" + (on ? " mce-cmd-on" : ""));
	row.type = "button";
	row.id = "mce-cmd-opt-" + i;
	row.tabIndex = -1;
	row.setAttribute("role", "option");
	row.setAttribute("aria-selected", on ? "true" : "false");
	row.setAttribute("data-idx", String(i));
	row.appendChild(el("span", "mce-cmd-kind", MCE_CMD_KIND_LABELS[it.kind] || "条目"));
	row.appendChild(el("span", "mce-cmd-row-main", it.label));
	row.appendChild(el("span", "mce-cmd-row-sub", it.sub || ""));
	row.addEventListener("click", function (ev) {
		var b = ev.currentTarget;
		var idx = parseInt(b && b.getAttribute("data-idx"), 10);
		if (isFinite(idx)) { mbCECmdActivate(mceCmdState.results[idx]); }
	});
	return row;
}
function mbCECmdRenderResults() {
	var res = mceCmdNodes.res;
	if (!res) { return; }
	res.textContent = "";
	var list = mceCmdState.results;
	if (!list.length) {
		if (mceCmdNodes.inp) { mceCmdNodes.inp.setAttribute("aria-activedescendant", ""); }
		res.appendChild(el("div", "mce-cmd-empty", "没有匹配项；试试搜索页签、分组或个人条目名。"));
		return;
	}
	if (mceCmdState.active >= list.length) { mceCmdState.active = 0; }
	for (var i = 0; i < list.length; i++) {
		res.appendChild(mbCECmdMakeRow(list[i], i));
	}
}
function mbCECmdSetActive(idx) {
	var list = mceCmdState.results;
	if (!list.length) { return; }
	var n = list.length;
	idx = ((idx % n) + n) % n;
	mceCmdState.active = idx;
	if (mceCmdNodes.inp) { mceCmdNodes.inp.setAttribute("aria-activedescendant", "mce-cmd-opt-" + idx); }
	var res = mceCmdNodes.res;
	if (!res) { return; }
	var rows = res.querySelectorAll(".mce-cmd-row");
	for (var i = 0; i < rows.length; i++) {
		var on = i === idx;
		rows[i].classList.toggle("mce-cmd-on", on);
		rows[i].setAttribute("aria-selected", on ? "true" : "false");
		if (on && rows[i].scrollIntoView) {
			try { rows[i].scrollIntoView({ block: "nearest" }); } catch (e) {}
		}
	}
}
function mbCECmdRefresh() {
	var inp = mceCmdNodes.inp;
	mceCmdState.results = mbCECmdIndex(inp ? inp.value : "");
	mceCmdState.active = 0;
	mbCECmdRenderResults();
	if (inp) { inp.setAttribute("aria-activedescendant", mceCmdState.results.length ? "mce-cmd-opt-0" : ""); }
}
function mbCECmdEnsureDom() {
	if (!root) { return null; }
	if (mceCmdNodes.mask && root.contains(mceCmdNodes.mask)) { return mceCmdNodes.mask; }
	var mask = el("div", "mce-cmd-mask");
	mask.setAttribute("data-open", "0");
	var box = el("div", "mce-cmd-box");
	box.setAttribute("role", "dialog");
	box.setAttribute("aria-modal", "true");
	box.setAttribute("aria-label", "搜索面板");
	var top = el("div", "mce-cmd-top");
	var inp = el("input", "mce-cmd-inp");
	inp.type = "search";
	inp.placeholder = "搜索页签、分组、条目…";
	inp.setAttribute("aria-label", "搜索页签、分组或当前页条目");
	inp.setAttribute("role", "combobox");
	inp.setAttribute("aria-autocomplete", "list");
	inp.setAttribute("aria-expanded", "true");
	inp.setAttribute("aria-controls", "mce-cmd-res");
	var closeBtn = el("button", "mce-cmd-close", "关闭");
	closeBtn.type = "button";
	top.appendChild(inp);
	top.appendChild(closeBtn);
	var res = el("div", "mce-cmd-res");
	res.id = "mce-cmd-res";
	res.setAttribute("role", "listbox");
	res.setAttribute("aria-label", "搜索结果");
	var foot = el("div", "mce-cmd-foot", "↑↓ 选择 · Enter 跳转 · Esc 关闭");
	box.appendChild(top);
	box.appendChild(res);
	box.appendChild(foot);
	mask.appendChild(box);
	root.appendChild(mask);
	mceCmdNodes.mask = mask;
	mceCmdNodes.inp = inp;
	mceCmdNodes.res = res;
	closeBtn.addEventListener("click", mbCECmdClose);
	mask.addEventListener("click", function (ev) { if (ev.target === mask) { mbCECmdClose(); } });
	inp.addEventListener("input", mbCECmdRefresh);
	mbCECmdBindKeys(mask);
	return mask;
}
function mbCECmdMountHeader() {
	try {
		if (!root) { return false; }
		var header = root.querySelector(".mce-header");
		if (!header || header.querySelector(".mce-cmd-open")) { return false; }
		var btn = el("button", "mce-cmd-open", "搜索");
		btn.type = "button";
		btn.title = "搜索并跳转（Ctrl/Cmd+K）";
		btn.setAttribute("aria-label", "搜索面板");
		btn.addEventListener("click", function () { mbCECmdOpen(); });
		var closeBtn = header.querySelector(".mce-close");
		if (closeBtn && closeBtn.parentNode) { header.insertBefore(btn, closeBtn); } else { header.appendChild(btn); }
		return true;
	} catch (e) { return false; }
}
function mbCECmdOpenQuery(q) {
	if (!mbCECmdOpen()) { return false; }
	if (mceCmdNodes.inp) {
		mceCmdNodes.inp.value = String(q || "");
		mbCECmdRefresh();
	}
	return true;
}
function mbCECmdOpen() {
	if (!root) { return false; }
	if (mceCmdState.open) { mbCECmdRefresh(); return true; }
	var mask = mbCECmdEnsureDom();
	if (!mask) { return false; }
	mceCmdState.prevFocus = document.activeElement || null;
	mceCmdState.recent = mbCECmdRecentLoad();
	mceCmdState.open = true;
	mask.setAttribute("data-open", "1");
	if (mceCmdNodes.inp) {
		mceCmdNodes.inp.value = "";
		mceCmdNodes.inp.setAttribute("aria-expanded", "true");
		mbCECmdRefresh();
		try { mceCmdNodes.inp.focus(); } catch (e) {}
	}
	return true;
}
function mbCECmdClose() {
	if (!mceCmdState.open) { return false; }
	mceCmdState.open = false;
	if (mceCmdNodes.mask) { mceCmdNodes.mask.setAttribute("data-open", "0"); }
	if (mceCmdNodes.inp) { mceCmdNodes.inp.setAttribute("aria-expanded", "false"); }
	try {
		if (mceCmdState.prevFocus && mceCmdState.prevFocus.focus) { mceCmdState.prevFocus.focus(); }
	} catch (e) {}
	return true;
}
function mbCECmdIsOpen() { return !!mceCmdState.open; }
function mbCECmdHasClass(node, cls) {
	return !!(node && node.classList && node.classList.contains(cls));
}
function mbCECmdExpandSelf(elm) {
	var isG = mbCECmdHasClass(elm, "mce-group-h");
	if (!isG && !mbCECmdHasClass(elm, "mce-collapse-head")) { return; }
	var par = elm.parentNode;
	var body = par && par.querySelector ? par.querySelector(isG ? ".mce-group-b" : ".mce-grp-body") : null;
	if (body && body.getAttribute("data-collapsed") === "1" && elm.click) { elm.click(); }
}
function mbCECmdExpandBlock(node) {
	if (node.getAttribute("data-open") !== "0") { return; }
	var sh = node.querySelector(".mce-sec-head");
	if (sh && sh.click) { sh.click(); }
}
function mbCECmdExpandGroupBody(node) {
	if (node.getAttribute("data-collapsed") !== "1") { return; }
	var sel = node.classList.contains("mce-group-b") ? ".mce-group-h" : ".mce-collapse-head";
	var gh = node.parentNode && node.parentNode.querySelector ? node.parentNode.querySelector(sel) : null;
	if (gh && gh.click) { gh.click(); }
}
function mbCECmdExpandChain(elm) {
	for (var node = elm; node && node !== root; node = node.parentNode) {
		var cl = node.classList;
		if (cl && cl.contains("mce-blockfold")) { mbCECmdExpandBlock(node); }
		if (cl && (cl.contains("mce-group-b") || cl.contains("mce-grp-body"))) { mbCECmdExpandGroupBody(node); }
	}
}
function mbCECmdScrollFlash(elm) {
	try { if (elm.scrollIntoView) { elm.scrollIntoView({ block: "center", inline: "nearest" }); } } catch (e) {}
	if (typeof mbCEFlash === "function") { mbCEFlash(elm); }
}
function mbCECmdReveal(elm) {
	if (!elm) { return false; }
	mbCECmdExpandSelf(elm);
	mbCECmdExpandChain(elm);
	mbCECmdScrollFlash(elm);
	return true;
}
function mbCECmdRevealText(tab, text) {
	var needle = mbCECmdNorm(text);
	if (!needle || !root) { return false; }
	var pane = root.querySelector('.mce-pane[data-pane="' + tab + '"]');
	if (!pane) { return false; }
	var els = pane.querySelectorAll(".mce-sec-head,.mce-group-h,.mce-collapse-head,.mce-subtabs button,.mce-row,.mce-stage,.mce-card,.mce-data-card");
	var partial = null;
	for (var i = 0; i < els.length; i++) {
		var t = mbCECmdNorm(els[i].textContent);
		if (t === needle) { return mbCECmdReveal(els[i]); }
		if (!partial && t.indexOf(needle) !== -1) { partial = els[i]; }
	}
	return partial ? mbCECmdReveal(partial) : false;
}
function mbCECmdRunCmd(cmd) {
	if (cmd === "errors" && typeof mbCEToggleErrBox === "function") { mbCEToggleErrBox(); }
	if (cmd === "diag" && typeof mbCEDiagToggle === "function") { mbCEDiagToggle(true); }
}
function mbCECmdRunSpecial(res) {
	if (res.kind === "cmd") { mbCECmdRunCmd(res.cmd); return true; }
	if (res.kind === "action") {
		if (typeof mbCEActionRun === "function") { mbCEActionRun(res.action); }
		return true;
	}
	return false;
}
function mbCECmdActivate(res) {
	if (!res) { return false; }
	mbCECmdClose();
	if (mbCECmdRunSpecial(res)) { mbCECmdRemember(mbCECmdRecentKeyFor(res)); return true; }
	if (!res.tab) { return true; }
	var cur = root && root.querySelector(".mce-tabs button.mce-active");
	if (!cur || cur.getAttribute("data-tab") !== res.tab) { switchOuterTab(res.tab); }
	mbCECmdRemember(mbCECmdRecentKeyFor(res));
	if (res.kind === "item" || res.kind === "jump") { mbCECmdRevealText(res.tab, res.match || res.label); }
	return true;
}
