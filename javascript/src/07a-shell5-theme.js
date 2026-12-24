/* 职责：主题单一数据源（五主题含浅色 paper）· 跟随主 UI/系统/手动三态 · 外观可读性（字号/高对比）· 色票选择器
   2026-12-24 UI 优化清单 P0/P1/P2：旧四主题块保留作纹理/历史兼容，最终 token 全部由 MCE_THEME_DEFS 生成并后写覆盖。 */
	var MCE_DARK_BASE = "red:#FF8585;red-soft:#FFB0B0;red-deep:#D9534F;red-bg:#4A2020;red-bg-h:#5E2828;red-bg-b:#994848;red-badge:#3A1C1C;red-badge-b:#6A3838;red-row:#241315;red-err:#2A1515;red-err-txt:#FFDADA;red-err-src:#C99A9A;red-err-soft:#FFC0C0;red-errbox:#1B1010;green:#8FE3A8;green-deep:#3BA766;green-badge:#183522;green-badge-b:#3A6E4C;green-row:#102117;";
	var MCE_PAL_GOLD = "accent:#E3B25F;accent-rgb:227,178,95;accent-hover:#F0C97F;accent-dark:#9B6E28;accent-soft:#F2DCA8;accent-note:#C4A265;accent-bg:#2A2208;accent-txt:#F0D98C;" +
		"surface-0:#0B0D10;surface-1:#12161C;surface-2:#181D25;surface-3:#1D242E;surface-4:#232B36;" +
		"bg-panel:rgba(12,14,18,.95);bg-stage:#161C24;bg-ctl:#202833;bg-btn:#242D39;bg-hover:#2F3947;bg-sel:#2E2618;" +
		"border:#6E6555;border-soft:#4B4438;border-dim:#3A342B;border-ctl:#8A8170;border-stage:#B39B6D;border-quiet:#2A251F;" +
		"txt:#EFE9DD;txt-bright:#FFF9EC;txt-on-accent:#1A1206;txt-hi:#E5DED1;txt-label:#DAD2C4;txt-strong:#EFE9DD;txt-mid:#D1C9BA;txt-dim:#BFB9AB;txt-faint:#B0AA9C;txt-muted:#C6BFB1;txt-weak:#A9A294;txt-star:#979083;" +
		"press-glow:rgba(227,178,95,.50);press-ripple:rgba(255,228,180,.22);shadow-panel:0 24px 64px rgba(0,0,0,.55),0 2px 8px rgba(0,0,0,.35);" +
		"tex-panel:radial-gradient(120% 80% at 10% 0%,rgba(227,178,95,.14),transparent 58%),linear-gradient(135deg,transparent 46%,rgba(255,255,255,.025) 50%,transparent 54%);" +
		"tex-body:linear-gradient(180deg,rgba(227,178,95,.04),transparent 160px);tex-card:linear-gradient(135deg,rgba(227,178,95,.06),transparent 60%)";
	var MCE_PAL_STARRY = "accent:#8FA6FF;accent-rgb:143,166,255;accent-hover:#A9C0FF;accent-dark:#5D74C9;accent-soft:#FFE3B0;accent-note:#B8B4E8;accent-bg:#131A33;accent-txt:#C9D8FF;" +
		"surface-0:#070A14;surface-1:#0D1222;surface-2:#141B31;surface-3:#19213A;surface-4:#202B4A;" +
		"bg-panel:rgba(7,10,20,.95);bg-stage:#111631;bg-ctl:#202B4A;bg-btn:#243154;bg-hover:#2E3D68;bg-sel:#1F294C;" +
		"border:#4C5A90;border-soft:#34406D;border-dim:#2B3560;border-ctl:#7A89C0;border-stage:#8FA6FF;border-quiet:#232C50;" +
		"txt:#EFF2FF;txt-bright:#FFFFFF;txt-on-accent:#080C1A;txt-hi:#E6EBFF;txt-label:#D7DDF5;txt-strong:#EFF2FF;txt-mid:#C9D0E8;txt-dim:#B5BEDB;txt-faint:#A2ADCD;txt-muted:#B9C1DA;txt-weak:#99A4C6;txt-star:#8A96BA;" +
		"press-glow:rgba(143,166,255,.5);press-ripple:rgba(205,218,255,.22);shadow-panel:0 24px 64px rgba(0,0,0,.6),0 0 0 1px rgba(143,166,255,.1),0 0 34px rgba(111,90,255,.12);" +
		"tex-panel:radial-gradient(110% 75% at 18% 0%,rgba(111,90,255,.16),transparent 60%),linear-gradient(120deg,transparent 34%,rgba(143,166,255,.09) 48%,transparent 62%);" +
		"tex-body:radial-gradient(90% 55% at 20% 0%,rgba(111,90,255,.07),transparent 62%);tex-card:linear-gradient(135deg,rgba(143,166,255,.09),transparent 62%)";
	var MCE_PAL_CYBER = "accent:#00E5FF;accent-rgb:0,229,255;accent-hover:#7DF9FF;accent-dark:#0089A8;accent-soft:#FF8CC6;accent-note:#F08FBF;accent-bg:#160B22;accent-txt:#FFB8DA;" +
		"surface-0:#05070F;surface-1:#0B1020;surface-2:#11192D;surface-3:#162038;surface-4:#1C2840;" +
		"bg-panel:rgba(5,7,15,.94);bg-stage:#0F1729;bg-ctl:#1E2C47;bg-btn:#223250;bg-hover:#2C3F63;bg-sel:#172B3D;" +
		"border:#2E5A70;border-soft:#21475B;border-dim:#1A3A4B;border-ctl:#5A9CB8;border-stage:#00E5FF;border-quiet:#173647;" +
		"txt:#EAF9FF;txt-bright:#FFFFFF;txt-on-accent:#021014;txt-hi:#DFF6FF;txt-label:#CFEFFF;txt-strong:#EAF9FF;txt-mid:#C4DAE8;txt-dim:#AFC6D6;txt-faint:#9AB4C7;txt-muted:#B6CEDA;txt-weak:#91ACC1;txt-star:#7E9AB1;" +
		"press-glow:rgba(0,229,255,.56);press-ripple:rgba(125,249,255,.24);shadow-panel:0 24px 64px rgba(0,0,0,.62),0 0 0 1px rgba(255,61,154,.12),0 0 34px rgba(0,229,255,.12);" +
		"tex-panel:linear-gradient(132deg,transparent 42%,rgba(0,229,255,.03) 47%,transparent 52%),radial-gradient(120% 76% at 100% 0%,rgba(255,61,154,.12),transparent 54%),radial-gradient(80% 60% at 0% 100%,rgba(0,229,255,.09),transparent 62%);" +
		"tex-body:repeating-linear-gradient(0deg,transparent 0 31px,rgba(0,229,255,.018) 31px 32px);tex-card:linear-gradient(135deg,rgba(0,229,255,.07),transparent 48%),linear-gradient(315deg,rgba(255,61,154,.05),transparent 44%)";
	var MCE_PAL_JADE = "accent:#5FBFAC;accent-rgb:95,191,172;accent-hover:#7FD6C5;accent-dark:#2E7A6B;accent-soft:#C8FFF2;accent-note:#9CCFC0;accent-bg:#0E211C;accent-txt:#BFF2E4;" +
		"surface-0:#0A1110;surface-1:#101918;surface-2:#16221F;surface-3:#1B2A26;surface-4:#20322D;" +
		"bg-panel:rgba(10,17,16,.94);bg-stage:#121D1A;bg-ctl:#243A34;bg-btn:#29423B;bg-hover:#34524A;bg-sel:#1E322D;" +
		"border:#2F5146;border-soft:#244136;border-dim:#1E372E;border-ctl:#6FA090;border-stage:#5FBFAC;border-quiet:#1B3129;" +
		"txt:#EAF3EE;txt-bright:#FFFFFF;txt-on-accent:#06130F;txt-hi:#DCEAE4;txt-label:#CFE0D8;txt-strong:#EAF3EE;txt-mid:#C8D9D1;txt-dim:#B4C8BF;txt-faint:#A2B8AE;txt-muted:#BCD0C7;txt-weak:#99B0A5;txt-star:#87A096;" +
		"press-glow:rgba(127,214,197,.5);press-ripple:rgba(200,255,242,.22);shadow-panel:0 24px 64px rgba(0,0,0,.55),0 0 0 1px rgba(95,191,172,.1),0 0 30px rgba(95,191,172,.08);" +
		"tex-panel:radial-gradient(110% 80% at 8% 0%,rgba(95,191,172,.14),transparent 58%),repeating-linear-gradient(66deg,rgba(127,214,197,.018) 0 1px,transparent 1px 16px);" +
		"tex-body:radial-gradient(100% 70% at 50% 0%,rgba(95,191,172,.05),transparent 70%);tex-card:linear-gradient(135deg,rgba(95,191,172,.07),transparent 58%)";
	var MCE_PAL_PAPER = "accent:#4C6B9C;accent-rgb:76,107,156;accent-hover:#3F5D8E;accent-dark:#2E466E;accent-soft:#3F5F93;accent-note:#6D4F1E;accent-bg:#F3EAD7;accent-txt:#513A12;" +
		"surface-0:#EDE7DC;surface-1:#F4F0E8;surface-2:#FFFCF6;surface-3:#F9F3E8;surface-4:#FFF9EF;" +
		"bg-panel:rgba(248,244,236,.97);bg-stage:#F3EDE2;bg-ctl:#FFFCF6;bg-btn:#FFFCF6;bg-hover:#EAE2D5;bg-sel:#E4ECF8;" +
		"border:rgba(47,42,36,.24);border-soft:rgba(47,42,36,.16);border-dim:rgba(47,42,36,.12);border-ctl:#8C8375;border-stage:#7F7768;border-quiet:rgba(47,42,36,.12);" +
		"txt:#2F2A24;txt-bright:#1F1B16;txt-on-accent:#FFFFFF;txt-hi:#2F2A24;txt-label:#3F3932;txt-strong:#2F2A24;txt-mid:#514A41;txt-dim:#5C554C;txt-faint:#655D53;txt-muted:#5A5249;txt-weak:#6B6358;txt-star:#7A7164;" +
		"press-glow:rgba(76,107,156,.35);press-ripple:rgba(76,107,156,.18);shadow-panel:0 16px 40px rgba(47,42,36,.16),0 2px 8px rgba(47,42,36,.10);" +
		"red:#A4261D;red-soft:#8A1E16;red-deep:#B42318;red-bg:#FBE4E1;red-bg-h:#F6D2CE;red-bg-b:#C4554B;red-badge:#F9E1DE;red-badge-b:#D18A83;red-row:#FFF5F4;red-err:#FFF5F4;red-err-txt:#7A1A13;red-err-src:#8B5A55;red-err-soft:#8A1E16;red-errbox:#FDEDEB;" +
		"green:#1E7A46;green-deep:#17663A;green-badge:#E3F3E8;green-badge-b:#5CA97A;green-row:#F2FAF5;" +
		"tex-panel:radial-gradient(120% 80% at 10% 0%,rgba(76,107,156,.08),transparent 58%),linear-gradient(135deg,transparent 46%,rgba(47,42,36,.025) 50%,transparent 54%);" +
		"tex-body:linear-gradient(180deg,rgba(76,107,156,.035),transparent 160px);tex-card:linear-gradient(135deg,rgba(76,107,156,.05),transparent 60%)";
	function mbCEPal(s) {
		var o = {};
		String(s || "").split(";").forEach(function (kv) {
			var i = kv.indexOf(":");
			if (i > 0) { o[kv.slice(0, i).trim()] = kv.slice(i + 1).trim(); }
		});
		return o;
	}
	var MCE_THEME_DEFS = {
		gold: { name: "黑金", icon: "◇", group: "dark", tip: "黑金 · 默认暖金材质", swatch: ["#0B0D10", "#181D25", "#E3B25F"], palette: mbCEPal(MCE_PAL_GOLD) },
		starry: { name: "星空蓝", icon: "★", group: "dark", tip: "星空蓝 · 愿星光指引你", swatch: ["#070A14", "#141B31", "#8FA6FF"], palette: mbCEPal(MCE_PAL_STARRY) },
		cyberpunk: { name: "赛博朋克", icon: "⚡", group: "dark", tip: "赛博朋克 · 霓虹已通电", swatch: ["#05070F", "#11192D", "#00E5FF"], palette: mbCEPal(MCE_PAL_CYBER) },
		jade: { name: "青瓷", icon: "◆", group: "dark", tip: "青瓷 · 温润如玉", swatch: ["#0A1110", "#16221F", "#5FBFAC"], palette: mbCEPal(MCE_PAL_JADE) },
		paper: { name: "云白", icon: "☀", group: "light", tip: "云白 · 暖纸浅色，适合白天与高环境光", swatch: ["#F4F0E8", "#FFFCF6", "#4C6B9C"], palette: mbCEPal(MCE_PAL_PAPER) }
	};
	var MCE_THEME_ORDER = ["gold", "starry", "cyberpunk", "jade", "paper"];
	var MCE_THEME_MODE_LABEL = { host: "跟随主 UI", system: "跟随系统", manual: "手动主题" };
	function mbCEThemeMerged(def) {
		var out = mbCEPal(MCE_DARK_BASE);
		Object.keys(def.palette).forEach(function (k) { out[k] = def.palette[k]; });
		return out;
	}
	function mbCEThemePalette(name) {
		var def = MCE_THEME_DEFS[name];
		return def ? mbCEThemeMerged(def) : null;
	}
	function mbCECssDecls(pal) {
		return Object.keys(pal).map(function (k) { return "--mce-" + k + ":" + pal[k] + ";"; }).join("");
	}
	function mbCEBuildThemeCss() {
		var css = "";
		MCE_THEME_ORDER.forEach(function (id) {
			var def = MCE_THEME_DEFS[id];
			var pal = mbCEThemeMerged(def);
			var decl = mbCECssDecls(pal) +
				"--mce-bg-deep:var(--mce-surface-0);--mce-bg-base:var(--mce-surface-1);--mce-bg-card:var(--mce-surface-2);--mce-bg-block:var(--mce-surface-3);--mce-bg-detail:var(--mce-surface-4);" +
				"--mce-gold-soft:var(--mce-accent-soft);--mce-gold-note:var(--mce-accent-note);--mce-gold-bg:var(--mce-accent-bg);--mce-gold-txt:var(--mce-accent-txt);";
			if (id === "gold") {
				css += ":root{" + decl + "}";
			} else {
				var scheme = def.group === "light" ? "light" : "dark";
				css += "#mce-root.mce-theme-" + id + "{" + decl + "color-scheme:" + scheme + "}";
				css += ".mce-anchor-prompt.mce-theme-" + id + "{" + decl + "color-scheme:" + scheme + ";background:var(--mce-bg-panel);color:var(--mce-txt);border-bottom-color:var(--mce-accent)}";
			}
		});
		css += "#mce-root{color-scheme:dark}" +
			":root[data-mce-theme=\"paper\"]{--mce-press-glow:rgba(76,107,156,.35);--mce-press-ripple:rgba(76,107,156,.18)}" +
			"#mce-toggle.mce-theme-paper{background:linear-gradient(135deg,#FFFCF6,#E4ECF8 58%,#B8C8E2);color:#1F2E4A;border-color:#4C6B9C;text-shadow:none;box-shadow:0 6px 18px rgba(47,42,36,.22)}" +
			"#mce-root.mce-theme-paper .mce-title{text-shadow:none}" +
			"#mce-root.mce-theme-paper::before{--mce-orn-frame:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cg fill='none' stroke='%234C6B9C' stroke-width='1.2'%3E%3Cpath d='M3 21V3h18'/%3E%3Cpath d='M28 0v5M36 0v5'/%3E%3Cg transform='rotate(90 32 32)'%3E%3Cpath d='M3 21V3h18'/%3E%3Cpath d='M28 0v5M36 0v5'/%3E%3C/g%3E%3Cg transform='rotate(180 32 32)'%3E%3Cpath d='M3 21V3h18'/%3E%3Cpath d='M28 0v5M36 0v5'/%3E%3C/g%3E%3Cg transform='rotate(270 32 32)'%3E%3Cpath d='M3 21V3h18'/%3E%3Cpath d='M28 0v5M36 0v5'/%3E%3C/g%3E%3C/g%3E%3Cg fill='%234C6B9C'%3E%3Cpath d='M32 0l2 4 4 2-4 2-2 4-2-4-4-2 4-2z'/%3E%3C/g%3E%3C/svg%3E\");opacity:.34}";
		return css;
	}
	MB_CSS += mbCEBuildThemeCss();
	MB_CSS +=
		".mce-theme-mode-row{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px}" +
		".mce-theme-mode-btn{flex:1 1 92px;min-height:34px;padding:5px 8px;border:1px solid var(--mce-border-ctl);border-radius:var(--mce-radius-sm);background:var(--mce-bg-ctl);color:var(--mce-txt-mid);cursor:pointer;font:inherit;font-size:var(--mce-fs-btn)}" +
		".mce-theme-mode-btn:hover{border-color:var(--mce-accent);color:var(--mce-txt-strong)}" +
		".mce-theme-mode-btn.mce-on{background:var(--mce-accent);color:var(--mce-txt-on-accent);border-color:var(--mce-accent-dark);font-weight:700}" +
		".mce-theme-mode-note{font-size:var(--mce-fs-sm);color:var(--mce-txt-weak);line-height:1.55;margin:0 0 8px}" +
		".mce-theme-group-label{font-size:var(--mce-fs-sm);color:var(--mce-txt-mid);margin:6px 0 4px;font-weight:600}" +
		".mce-theme-pick-row{display:flex;flex-wrap:wrap;gap:8px}" +
		".mce-theme-pick{flex:1 1 120px;display:flex;align-items:center;gap:8px;min-width:112px;min-height:42px;padding:7px 10px;cursor:pointer;font:inherit;text-align:left;font-size:var(--mce-fs-btn);border-radius:var(--mce-radius-md);border:1px solid var(--mce-border-ctl);background:var(--mce-bg-ctl);color:var(--mce-txt);transition:background .16s,border-color .16s,box-shadow .16s}" +
		".mce-theme-pick:hover{background:var(--mce-bg-hover);border-color:var(--mce-accent);color:var(--mce-txt-strong)}" +
		".mce-theme-pick.mce-on{border-color:var(--mce-accent);background:var(--mce-bg-sel);box-shadow:0 0 0 2px var(--mce-focus-ring-soft)}" +
		".mce-theme-pick.mce-on::after{content:\"✓\";margin-left:auto;color:var(--mce-accent);font-weight:700}" +
		".mce-swatches{display:inline-flex;gap:3px;flex:none}" +
		".mce-swatch{width:12px;height:12px;border-radius:50%;border:1px solid rgba(128,128,128,.45);display:inline-block}" +
		".mce-theme-name{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
		".mce-font-row,.mce-opt-extra{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:6px 0 0}" +
		".mce-font-btn{flex:1 1 64px;min-height:32px;padding:4px 8px;border:1px solid var(--mce-border-ctl);border-radius:var(--mce-radius-sm);background:var(--mce-bg-ctl);color:var(--mce-txt-mid);cursor:pointer;font:inherit;font-size:var(--mce-fs-btn)}" +
		".mce-font-btn.mce-on{background:var(--mce-accent);color:var(--mce-txt-on-accent);border-color:var(--mce-accent-dark);font-weight:700}" +
		".mce-appearance-note{font-size:var(--mce-fs-sm);color:var(--mce-txt-weak);line-height:1.55;margin:6px 0 0}" +
		".mce-panel-reset-btn{min-height:32px;padding:4px 10px;border:1px solid var(--mce-border-ctl);border-radius:var(--mce-radius-pill);background:var(--mce-bg-ctl);color:var(--mce-txt-mid);cursor:pointer;font:inherit;font-size:var(--mce-fs-btn)}" +
		".mce-panel-reset-btn:hover{border-color:var(--mce-accent);color:var(--mce-accent)}";

	var MCE_FONT_SCALE_VALID = ["std", "lg", "xl"];
	function mbCEThemePickKey(ev, row) {
		try {
			var k = ev && ev.key;
			if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].indexOf(k) === -1) { return; }
			var picks = Array.prototype.slice.call(row.querySelectorAll(".mce-theme-pick"));
			if (!picks.length) { return; }
			var target = ev.target && ev.target.closest ? ev.target.closest(".mce-theme-pick") : ev.target;
			var idx = picks.indexOf(target);
			if (idx === -1) { return; }
			ev.preventDefault();
			var next = mbCEThemePickNext(k, idx, picks.length);
			if (next === idx) { return; }
			try { picks[next].focus(); } catch (eF) {}
			picks[next].click();
		} catch (e) {}
	}
	function mbCEThemeMode() {
		return MCE_THEME_MODES.indexOf(mbCEUiState.themeMode) !== -1 ? mbCEUiState.themeMode : "host";
	}
	function mbCEThemeSystemLight() {
		try { return !!(window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches); } catch (e) { return false; }
	}
	function mbCEThemeResolve(mode) {
		var stored = mbCEThemeValid(mbCEUiState.theme) ? mbCEUiState.theme : "gold";
		if (mode === "system") { return mbCEThemeSystemLight() ? "paper" : (stored === "paper" ? "gold" : stored); }
		return stored;
	}
	var mbCEThemeWatchBound = false;
	function mbCEBindThemeWatch() {
		if (mbCEThemeWatchBound) { return; }
		try {
			if (typeof window === "undefined" || typeof window.matchMedia !== "function") { return; }
			mbCEThemeWatchBound = true;
			var mq = window.matchMedia("(prefers-color-scheme: light)");
			var fn = function () { if (mbCEThemeMode() === "system") { mbCESetThemeMode("system", true); } };
			if (mq && typeof mq.addEventListener === "function") { mq.addEventListener("change", fn); }
			else if (mq && typeof mq.addListener === "function") { mq.addListener(fn); }
		} catch (e) { mbCEThemeWatchBound = false; }
	}
	function mbCESetThemeMode(mode, silent) {
		if (MCE_THEME_MODES.indexOf(mode) === -1) { return mbCEThemeMode(); }
		mbCEUiState.themeMode = mode;
		if (mode === "host") { mbCEManualTheme = false; } else { mbCEMarkManualTheme(); }
		var target = mbCEThemeResolve(mode);
		setTheme(target, true);
		if (mode === "host") { try { syncHostTokens(); } catch (e) {} }
		mbCEBindThemeWatch();
		if (!silent) { mbCEUiSave({}); }
		if (typeof mbCEThemePickerSync === "function") { mbCEThemePickerSync(); }
		return mode;
	}
	function mbCEInitTheme() {
		mbCESetThemeMode(mbCEThemeMode(), true);
		if (typeof mbCEApplyAppearance === "function") { mbCEApplyAppearance(); }
	}
	function mbCEThemeSyncRowTab(row) {
		var ps = row.querySelectorAll(".mce-theme-pick");
		var hasOn = false;
		for (var p = 0; p < ps.length; p++) { if (ps[p].getAttribute("aria-checked") === "true") { hasOn = true; break; } }
		for (var q = 0; q < ps.length; q++) {
			ps[q].tabIndex = (ps[q].getAttribute("aria-checked") === "true" || (!hasOn && q === 0)) ? 0 : -1;
		}
	}
	function mbCEThemePickNext(key, idx, len) {
		if (key === "Home") { return 0; }
		if (key === "End") { return len - 1; }
		var delta = (key === "ArrowRight" || key === "ArrowDown") ? 1 : -1;
		return (idx + delta + len) % len;
	}
	function mbCEThemePickerSync() {
		try {
			if (!root) { return; }
			var cur = getTheme(), mode = mbCEThemeMode();
			var picks = root.querySelectorAll(".mce-theme-pick");
			for (var i = 0; i < picks.length; i++) {
				var on = picks[i].getAttribute("data-theme") === cur;
				picks[i].classList.toggle("mce-on", on);
				picks[i].setAttribute("aria-pressed", on ? "true" : "false");
				picks[i].setAttribute("aria-checked", on ? "true" : "false");
			}
			var modes = root.querySelectorAll(".mce-theme-mode-btn");
			for (var j = 0; j < modes.length; j++) {
				var mon = modes[j].getAttribute("data-mode") === mode;
				modes[j].classList.toggle("mce-on", mon);
				modes[j].setAttribute("aria-pressed", mon ? "true" : "false");
			}
			var rows = root.querySelectorAll(".mce-theme-pick-row");
			for (var r = 0; r < rows.length; r++) { mbCEThemeSyncRowTab(rows[r]); }
		} catch (e) { /* 面板卸载瞬间同步失败无碍 */ }
	}
	function mbCEThemePickButton(name) {
		var def = MCE_THEME_DEFS[name];
		var b = el("button", "mce-theme-pick", null);
		b.type = "button";
		b.setAttribute("data-theme", name);
		b.setAttribute("role", "radio");
		b.setAttribute("aria-checked", getTheme() === name ? "true" : "false");
		b.setAttribute("aria-pressed", getTheme() === name ? "true" : "false");
		b.setAttribute("aria-label", "主题：" + def.name + "（手动）");
		b.title = def.tip;
		var sw = el("span", "mce-swatches");
		(def.swatch || []).slice(0, 3).forEach(function (c) { var dot = el("span", "mce-swatch"); dot.style.background = c; sw.appendChild(dot); });
		b.appendChild(sw);
		b.appendChild(el("span", "mce-theme-name", (def.icon || "") + " " + def.name));
		b.addEventListener("click", function () {
			if (getTheme() === name && mbCEThemeMode() === "manual") { return; }
			mbCEUiState.themeMode = "manual";
			setTheme(name, false, true);
			mbCEThemePickerSync();
		});
		return b;
	}
	function mbCEThemePickerRender(pane) {
		if (!pane) { return null; }
		var body = mceNewGroup(pane, "外观主题", "三态主题模式 · 深色四档 + 浅色云白 · 点色卡即手动");
		var modes = el("div", "mce-theme-mode-row");
		modes.setAttribute("role", "group");
		modes.setAttribute("aria-label", "主题跟随模式");
		["host", "system", "manual"].forEach(function (m) {
			var b = el("button", "mce-theme-mode-btn", MCE_THEME_MODE_LABEL[m]);
			b.type = "button";
			b.setAttribute("data-mode", m);
			b.setAttribute("aria-pressed", mbCEThemeMode() === m ? "true" : "false");
			b.title = m === "host" ? "复用主 UI 的主题变量；没有主 UI 时使用当前主题" : (m === "system" ? "浅色系统用云白，深色系统用上次选的深色主题" : "固定使用下面选中的主题");
			b.addEventListener("click", function () { mbCESetThemeMode(m); mbCEThemePickerSync(); });
			modes.appendChild(b);
		});
		body.appendChild(modes);
		body.appendChild(el("div", "mce-theme-mode-note", "跟随主 UI 复用主界面的主题变量；跟随系统在浅色/深色间自动切换；手动主题以所选色卡为准。"));
		[{ label: "深色主题", names: ["gold", "starry", "cyberpunk", "jade"] }, { label: "浅色主题", names: ["paper"] }].forEach(function (grp) {
			body.appendChild(el("div", "mce-theme-group-label", grp.label));
			var row = el("div", "mce-theme-pick-row");
			row.setAttribute("role", "radiogroup");
			row.setAttribute("aria-label", grp.label);
			row.addEventListener("keydown", function (ev) { mbCEThemePickKey(ev, row); });
			grp.names.forEach(function (name) { row.appendChild(mbCEThemePickButton(name)); });
			body.appendChild(row);
		});
		mbCEThemePickerSync();
		return body;
	}
	function mbCEApplyAppearance() {
		try {
			var de = document.documentElement;
			if (!de) { return; }
			var fs = MCE_FONT_SCALE_VALID.indexOf(mbCEUiState.fontScale) !== -1 ? mbCEUiState.fontScale : "std";
			de.setAttribute("data-mce-font", fs);
			de.setAttribute("data-mce-contrast", mbCEUiState.contrast === "1" ? "1" : "off");
		} catch (e) { /* 无 DOM 环境静默 */ }
	}
	function mbCESetFontScale(v) {
		if (MCE_FONT_SCALE_VALID.indexOf(v) === -1) { return (MCE_FONT_SCALE_VALID.indexOf(mbCEUiState.fontScale) !== -1 ? mbCEUiState.fontScale : "std"); }
		mbCEUiState.fontScale = v;
		mbCEApplyAppearance();
		mbCEUiSave({});
		if (typeof mbCESyncAppearanceBtns === "function") { mbCESyncAppearanceBtns(); }
		return v;
	}
	function mbCESetHighContrast(v) {
		var map = { "1": "1", "true": "1", "0": "0", "false": "0", "off": "0" };
		var key = typeof v === "boolean" ? (v ? "1" : "0") : String(v);
		if (!Object.prototype.hasOwnProperty.call(map, key)) { return mbCEUiState.contrast === "1" ? "1" : "0"; }
		mbCEUiState.contrast = map[key];
		mbCEApplyAppearance();
		mbCEUiSave({});
		if (typeof mbCESyncAppearanceBtns === "function") { mbCESyncAppearanceBtns(); }
		return mbCEUiState.contrast;
	}
	function mbCESyncAppearanceBtns(scope) {
		try {
			var host = scope || root;
			if (!host) { return; }
			var fs = MCE_FONT_SCALE_VALID.indexOf(mbCEUiState.fontScale) !== -1 ? mbCEUiState.fontScale : "std";
			var fb = host.querySelectorAll(".mce-font-btn");
			for (var i = 0; i < fb.length; i++) {
				var on = fb[i].getAttribute("data-scale") === fs;
				fb[i].classList.toggle("mce-on", on);
				fb[i].setAttribute("aria-pressed", on ? "true" : "false");
			}
			var cb = host.querySelectorAll(".mce-opt-chip[data-opt=\"contrast\"]");
			for (var j = 0; j < cb.length; j++) {
				var con = mbCEUiState.contrast === "1";
				cb[j].classList.toggle("mce-on", con);
				cb[j].setAttribute("aria-pressed", con ? "true" : "false");
			}
		} catch (e) {}
	}
	function mbCEAppearanceExtras(body) {
		if (!body) { return; }
		var flab = el("div", "mce-row-lbl", "字号");
		var frow = el("div", "mce-font-row");
		frow.appendChild(flab);
		[["std", "标准"], ["lg", "大"], ["xl", "特大"]].forEach(function (it) {
			var b = el("button", "mce-font-btn", it[1]);
			b.type = "button";
			b.setAttribute("data-scale", it[0]);
			b.setAttribute("aria-pressed", mbCEUiState.fontScale === it[0] ? "true" : "false");
			b.title = "面板文字缩放：" + it[1];
			b.addEventListener("click", function () { mbCESetFontScale(it[0]); });
			frow.appendChild(b);
		});
		body.appendChild(frow);
		var extra = el("div", "mce-opt-extra");
		var con = el("button", "mce-opt-chip" + (mbCEUiState.contrast === "1" ? " mce-on" : ""), "高对比");
		con.type = "button";
		con.setAttribute("data-opt", "contrast");
		con.setAttribute("aria-pressed", mbCEUiState.contrast === "1" ? "true" : "false");
		con.title = "加粗边界与焦点环、关闭纹理；系统高对比设置也会自动生效";
		con.addEventListener("click", function () { mbCESetHighContrast(mbCEUiState.contrast === "1" ? "0" : "1"); });
		extra.appendChild(con);
		if (typeof mbCEPanelResizeReset === "function") {
			var rb = el("button", "mce-panel-reset-btn", "复位面板宽度");
			rb.type = "button";
			rb.title = "把侧栏宽度复位为 430px（也可双击左缘把手）";
			rb.addEventListener("click", function () { mbCEPanelResizeReset(); setStatus("面板宽度已复位为 430px", MCE_CLS.ok); });
			extra.appendChild(rb);
		}
		body.appendChild(extra);
		body.appendChild(el("div", "mce-appearance-note", "字号档位只放大面板文字；高对比会加粗边界、关闭纹理并增强焦点环。"));
		mbCESyncAppearanceBtns(body);
	}
