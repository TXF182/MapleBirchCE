/* 职责：命令面板最近记录解析（2026-12-24 迭代优化二轮）。
   旧版只记页签 id；现在记具体跳转（jump:tab:label）与动作（action:id），空查询时按最近顺序还原；
   同时兼容旧 localStorage 里的纯页签字符串，未知/失效项直接跳过。 */
function mbCECmdRecentKeyFor(res) {
	if (!res || !res.kind) { return ""; }
	if (res.kind === "jump") { return "jump:" + res.tab + ":" + mbCECmdNorm(res.label); }
	if (res.kind === "action") { return "action:" + res.action; }
	if (res.kind === "cmd") { return ""; }
	return res.tab ? ("tab:" + res.tab) : "";
}
function mbCECmdRecentMaps() {
	var tabs = {};
	mbCECmdTabDefs().forEach(function (d) { tabs[d.id] = d; });
	var jumps = {};
	mbCECmdDestDefs().forEach(function (d) {
		if (!d.cmd) { jumps["jump:" + d.tab + ":" + mbCECmdNorm(d.label)] = d; }
	});
	var actions = {};
	if (typeof mbCEActionSearchDefs === "function") {
		mbCEActionSearchDefs().forEach(function (a) { actions[a.id] = a; });
	}
	return { tabs: tabs, jumps: jumps, actions: actions };
}
function mbCECmdRecentRowFor(k, maps) {
	if (typeof k !== "string") { return null; }
	var d;
	if (k.indexOf("tab:") === 0) {
		d = maps.tabs[k.slice(4)];
		return d ? { kind: "tab", tab: d.id, label: mbCECmdNorm(d.label), match: "", kw: d.kw, sub: "最近", _key: "tab:" + d.id } : null;
	}
	if (k.indexOf("jump:") === 0) {
		d = maps.jumps[k];
		return d ? { kind: "jump", tab: d.tab, label: mbCECmdNorm(d.label), match: d.match, kw: d.kw, sub: "最近", _key: k } : null;
	}
	if (k.indexOf("action:") === 0) {
		d = maps.actions[k.slice(7)];
		return d ? { kind: "action", action: d.id, tab: d.tab, label: mbCECmdNorm(d.label), kw: mbCECmdNorm(d.keywords || ""), sub: "最近", _key: k } : null;
	}
	d = maps.tabs[k];
	return d ? { kind: "tab", tab: d.id, label: mbCECmdNorm(d.label), match: "", kw: d.kw, sub: "最近", _key: "tab:" + d.id } : null;
}
function mbCECmdRecentResolve(keys) {
	var out = [];
	var seen = {};
	if (!Array.isArray(keys)) { return out; }
	var maps = mbCECmdRecentMaps();
	keys.forEach(function (k) {
		var r = mbCECmdRecentRowFor(k, maps);
		if (r && !seen[r._key]) { seen[r._key] = 1; out.push(r); }
	});
	return out.slice(0, 5);
}
