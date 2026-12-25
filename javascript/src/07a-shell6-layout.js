/* 职责：排版层级与交互（v2.6 UI 优化 P1/P2）· 全局焦点可见/按压反馈/触控 36px 紧凑热区/字体角色/表面与降噪/高对比/减少动效/原生控件/滚动条稳定/面板调宽 */
	MB_CSS +=
		":root{--mce-fs-body:13px;--mce-fs-sm:11.5px;--mce-fs-btn:12.5px;--mce-fs-title:17px;--mce-fs-head:13.5px;--mce-touch-h:36px;--mce-font-body:system-ui,-apple-system,'PingFang SC','Microsoft YaHei','Noto Sans SC',sans-serif;--mce-font-title:'Noto Serif SC','Songti SC','STSong',Georgia,serif;--mce-font-mono:ui-monospace,SFMono-Regular,'Cascadia Mono',Consolas,'Liberation Mono',monospace;--mce-radius-xs:4px;--mce-radius-sm:6px;--mce-radius-md:9px;--mce-radius-lg:12px;--mce-radius-pill:999px;--mce-space-1:4px;--mce-space-2:8px;--mce-space-3:12px;--mce-space-4:16px}" +
		"#mce-root{width:var(--mce-panel-w,430px);max-width:calc(100vw - 16px);font-family:var(--mce-font-body);--mce-font-scale:1;--mce-focus-ring:var(--mce-accent);--mce-focus-ring-soft:rgba(var(--mce-accent-rgb),.38);--mce-pg-hero-1:color-mix(in srgb,var(--mce-surface-0) 62%,transparent);--mce-pg-hero-2:color-mix(in srgb,var(--mce-surface-2) 48%,transparent);--mce-pg-hero-3:color-mix(in srgb,var(--mce-surface-0) 78%,transparent)}" +
		"html[data-mce-font=\"lg\"] #mce-root{--mce-font-scale:1.12;--mce-fs-body:14.5px;--mce-fs-sm:13px;--mce-fs-btn:14px;--mce-fs-title:19px;--mce-fs-head:15px}" +
		"html[data-mce-font=\"xl\"] #mce-root{--mce-font-scale:1.25;--mce-fs-body:16.5px;--mce-fs-sm:14.5px;--mce-fs-btn:15.5px;--mce-fs-title:21px;--mce-fs-head:16.5px}" +
		"#mce-root .mce-count,#mce-root .mce-badge,#mce-root .mce-kv-val,#mce-root .mce-pg-count,#mce-root .mce-tab-num{font-variant-numeric:tabular-nums}" +
		"#mce-root .mce-title,#mce-root .mce-sec-head,#mce-root .mce-group-head{font-family:var(--mce-font-title);letter-spacing:.02em}" +
		"#mce-root code,#mce-root pre,#mce-root .mce-mono{font-family:var(--mce-font-mono)}" +
		"#mce-root button,#mce-root a,#mce-root input,#mce-root select,#mce-root textarea{font-family:inherit}" +
		"#mce-root button,#mce-root a,#mce-root input,#mce-root select,#mce-root textarea,#mce-root [role=\"button\"]{transition:background-color .16s ease,border-color .16s ease,color .16s ease,box-shadow .16s ease,transform .1s ease}" +
		"#mce-root button:focus-visible,#mce-root a:focus-visible,#mce-root input:focus-visible,#mce-root select:focus-visible,#mce-root textarea:focus-visible,#mce-root [tabindex]:focus-visible,#mce-root [role=\"button\"]:focus-visible{outline:2px solid var(--mce-focus-ring)!important;outline-offset:2px;box-shadow:0 0 0 4px var(--mce-focus-ring-soft);border-radius:var(--mce-radius-sm)}" +
		"#mce-root .mce-inp:focus,#mce-root input:focus,#mce-root select:focus,#mce-root textarea:focus{outline:none;border-color:var(--mce-accent);box-shadow:0 0 0 3px var(--mce-focus-ring-soft)}" +
		"#mce-root button:not(:disabled):active,#mce-root [role=\"button\"]:not([aria-disabled=\"true\"]):active{transform:translateY(1px) scale(.985);filter:brightness(1.07)}" +
		"#mce-root button:disabled,#mce-root .mce-btn:disabled,#mce-root [aria-disabled=\"true\"]{opacity:.55;cursor:not-allowed;transform:none}" +
		"#mce-root input[type=\"text\"],#mce-root input[type=\"search\"],#mce-root input[type=\"number\"],#mce-root select,#mce-root textarea{background:var(--mce-bg-ctl);color:var(--mce-txt);border:1px solid var(--mce-border-ctl);border-radius:var(--mce-radius-sm);min-height:32px;padding:4px 8px}" +
		"#mce-root input:focus,#mce-root select:focus,#mce-root textarea:focus{border-color:var(--mce-accent)}" +
		"#mce-root input::placeholder,#mce-root textarea::placeholder{color:var(--mce-txt-weak);opacity:1}" +
		"#mce-root input[type=\"checkbox\"],#mce-root input[type=\"radio\"],#mce-root input[type=\"range\"],#mce-root progress{accent-color:var(--mce-accent)}" +
		"#mce-root select option{background:var(--mce-surface-2);color:var(--mce-txt)}" +
		"#mce-root .mce-header{background:var(--mce-surface-1);border-bottom:1px solid var(--mce-border-soft)}" +
		"#mce-root .mce-tabbar{background:var(--mce-surface-0);border-bottom:1px solid var(--mce-border-soft)}" +
		"#mce-root .mce-body{background:var(--mce-bg-panel)}" +
		"#mce-root .mce-card{background-color:var(--mce-surface-2);border-color:var(--mce-border-soft);box-shadow:0 1px 2px rgba(0,0,0,.12)}" +
		"#mce-root .mce-group{background-color:var(--mce-surface-3);border-color:var(--mce-border-quiet);box-shadow:none}" +
		"#mce-root .mce-group .mce-group{border:1px solid var(--mce-border-quiet);background:transparent;padding:8px 10px;margin-top:6px}" +
		"#mce-root .mce-body{touch-action:pan-y pinch-zoom;-webkit-overflow-scrolling:touch;scrollbar-gutter:stable}" +
		"#mce-root .mce-pane{overflow:visible}" +
		"#mce-root .mce-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;padding:18px 14px;border:1px dashed var(--mce-border-ctl);border-radius:var(--mce-radius-md);background:var(--mce-surface-3);color:var(--mce-txt-mid);text-align:center;line-height:1.55}" +
		"#mce-root .mce-empty-icon{font-size:20px;line-height:1;color:var(--mce-accent)}" +
		"#mce-root .mce-empty-title{font-weight:700;color:var(--mce-txt-strong);font-size:var(--mce-fs-body)}" +
		"#mce-root .mce-empty-desc{font-size:var(--mce-fs-sm);color:var(--mce-txt-weak);max-width:34em}" +
		"#mce-root .mce-empty-action{min-height:28px;padding:3px 10px;border:1px solid var(--mce-border-ctl);border-radius:var(--mce-radius-pill);background:var(--mce-bg-ctl);color:var(--mce-txt);cursor:pointer;font:inherit;font-size:var(--mce-fs-btn)}" +
		"#mce-root .mce-empty-action:hover{border-color:var(--mce-accent);color:var(--mce-accent)}" +
		"#mce-root .mce-pg-toolbar{position:sticky;top:0;z-index:6;background:var(--mce-bg-base);box-shadow:0 1px 0 var(--mce-border-soft)}" +
		"#mce-root .mce-pg-hero{background:linear-gradient(115deg,var(--mce-pg-hero-1),var(--mce-pg-hero-2) 52%,var(--mce-pg-hero-3));border:1px solid var(--mce-border-soft)}" +
		"#mce-root .mce-resizer{position:absolute;left:-5px;top:0;width:10px;height:100%;cursor:col-resize;touch-action:none;z-index:20;background:transparent}" +
		"#mce-root .mce-resizer::after{content:\"\";position:absolute;left:4px;top:16%;bottom:16%;width:2px;border-radius:2px;background:var(--mce-border-soft);opacity:.55;transition:background .16s,opacity .16s}" +
		"#mce-root .mce-resizer:hover::after,#mce-root .mce-resizer.mce-dragging::after,#mce-root .mce-resizer:focus-visible::after{background:var(--mce-accent);opacity:1}" +
		"#mce-root .mce-resizer:focus-visible{outline:2px solid var(--mce-accent);outline-offset:-2px}" +
		"@media (pointer:coarse){#mce-root button,#mce-root a.mce-btn,#mce-root select,#mce-root input[type=\"text\"],#mce-root input[type=\"search\"],#mce-root .mce-tab,#mce-root .mce-theme-pick,#mce-root .mce-theme-mode-btn,#mce-root .mce-opt-chip,#mce-root .mce-font-btn{min-height:var(--mce-touch-h)}#mce-root button,#mce-root .mce-tab,#mce-root .mce-opt-chip{padding-left:9px;padding-right:9px}#mce-root .mce-favstar,#mce-root .mce-errbtn,#mce-root .mce-pg-fav,#mce-root .mce-pg-sw{min-height:0}#mce-root .mce-quick-card{min-height:30px;padding:3px 8px}#mce-root .mce-quick-undo-btn{min-height:26px;padding:2px 8px}#mce-root input,#mce-root select,#mce-root textarea{font-size:16px}}" +
		"@media (max-width:560px){#mce-root .mce-resizer{display:none}#mce-root .mce-theme-pick{flex-basis:calc(50% - 4px)}}" +
		"@media (max-width:560px), (pointer:coarse){#mce-root{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}}" +
		"@media (max-width:560px){#mce-root#mce-root{top:0;right:0;bottom:0;left:0;width:100vw;max-width:100vw;max-height:100dvh;border-radius:0;border:none}#mce-root#mce-root{background-color:var(--mce-bg-base)}#mce-root#mce-root .mce-body{background-image:none}}";
	/* 高对比：加粗边界、关闭纹理、面板完全不透明；可由面板开关或系统设置触发 */
	MB_CSS +=
		"html[data-mce-contrast=\"1\"] #mce-root{--mce-tex-panel:none;--mce-tex-body:none;--mce-tex-card:none;--mce-bg-panel:var(--mce-surface-1);--mce-border:var(--mce-txt-mid);--mce-border-soft:var(--mce-txt-mid);--mce-border-quiet:var(--mce-border-ctl);--mce-border-ctl:var(--mce-txt);--mce-txt-weak:var(--mce-txt-mid);--mce-txt-faint:var(--mce-txt-mid);--mce-txt-star:var(--mce-txt-mid)}" +
		"html[data-mce-contrast=\"1\"] #mce-root button,html[data-mce-contrast=\"1\"] #mce-root select,html[data-mce-contrast=\"1\"] #mce-root input,html[data-mce-contrast=\"1\"] #mce-root .mce-card,html[data-mce-contrast=\"1\"] #mce-root .mce-group{border-width:2px}" +
		"html[data-mce-contrast=\"1\"] #mce-root button:focus-visible,html[data-mce-contrast=\"1\"] #mce-root input:focus-visible,html[data-mce-contrast=\"1\"] #mce-root select:focus-visible{outline-width:3px;box-shadow:0 0 0 5px var(--mce-focus-ring-soft)}" +
		"@media (prefers-contrast:more){#mce-root{--mce-tex-panel:none;--mce-tex-body:none;--mce-tex-card:none;--mce-bg-panel:var(--mce-surface-1);--mce-border-ctl:var(--mce-txt)}#mce-root button,#mce-root .mce-card,#mce-root .mce-group{border-width:2px}}" +
		"@media (prefers-reduced-transparency: reduce){#mce-root{--mce-bg-panel:var(--mce-surface-1);backdrop-filter:none!important}}" +
		"@media (prefers-reduced-motion: reduce){#mce-root *,#mce-root *::before,#mce-root *::after{animation-duration:.001ms!important;animation-iteration-count:1!important;transition-duration:.001ms!important;scroll-behavior:auto!important}#mce-root button:active{transform:none!important}}";
	var MCE_PANEL_MIN_W = 360, MCE_PANEL_MAX_W = 600, MCE_PANEL_DEF_W = 430;
	var MCE_PANEL_W_KEY = "mce_panel_w_v1";
	var mcePanelWinBound = false;
	function mbCEPanelMaxWidth() {
		var hi = MCE_PANEL_MAX_W;
		try {
			if (typeof window !== "undefined" && window.innerWidth) { hi = Math.min(hi, Math.max(MCE_PANEL_MIN_W, window.innerWidth - 12)); }
		} catch (e) {}
		return hi;
	}
	function mbCEPanelClampWidth(w) {
		var n = Number(w);
		if (!isFinite(n)) { return MCE_PANEL_DEF_W; }
		return Math.max(MCE_PANEL_MIN_W, Math.min(mbCEPanelMaxWidth(), Math.round(n)));
	}
	function mbCEPanelCurrent() {
		try {
			var n = parseFloat(root && root.style ? root.style.getPropertyValue("--mce-panel-w") : "");
			if (isFinite(n) && n > 0) { return Math.round(n); }
		} catch (e) {}
		try {
			var w = root && root.getBoundingClientRect ? root.getBoundingClientRect().width : 0;
			if (w > 0) { return Math.round(w); }
		} catch (e2) {}
		return MCE_PANEL_DEF_W;
	}
	function mbCEPanelSyncAria(px) {
		try {
			var h = root && root.querySelector ? root.querySelector(".mce-resizer") : null;
			if (!h) { return; }
			var v = Math.round(Number(px) || MCE_PANEL_DEF_W);
			h.setAttribute("aria-valuemin", String(MCE_PANEL_MIN_W));
			h.setAttribute("aria-valuemax", String(mbCEPanelMaxWidth()));
			h.setAttribute("aria-valuenow", String(v));
			h.setAttribute("aria-valuetext", v + " 像素");
		} catch (e) {}
	}
	function mbCEBindPanelResizeWatch() {
		if (mcePanelWinBound || typeof window === "undefined" || !window.addEventListener) { return; }
		mcePanelWinBound = true;
		window.addEventListener("resize", function () {
			try {
				if (!root) { return; }
				var cur = mbCEPanelCurrent();
				var clamped = mbCEPanelClampWidth(cur);
				if (root.style.getPropertyValue("--mce-panel-w") && clamped !== cur) { mbCEPanelResizeSet(clamped); }
				else { mbCEPanelSyncAria(clamped); }
			} catch (e) {}
		});
	}
	function mbCEPanelResizeSet(w) {
		var px = mbCEPanelClampWidth(w);
		try {
			if (root) { root.style.setProperty("--mce-panel-w", px + "px"); }
			if (typeof localStorage !== "undefined") { localStorage.setItem(MCE_PANEL_W_KEY, String(px)); }
		} catch (e) {}
		mbCEPanelSyncAria(px);
		return px;
	}
	function mbCEPanelResizeReset() {
		try {
			if (root) { root.style.removeProperty("--mce-panel-w"); }
			if (typeof localStorage !== "undefined") { localStorage.removeItem(MCE_PANEL_W_KEY); }
		} catch (e) {}
		mbCEPanelSyncAria(MCE_PANEL_DEF_W);
		return MCE_PANEL_DEF_W;
	}
	function mbCEPanelResizeInit(host) {
		if (!host) { return; }
		try {
			if (typeof localStorage !== "undefined") {
				var saved = Number(localStorage.getItem(MCE_PANEL_W_KEY) || 0);
				if (saved >= MCE_PANEL_MIN_W) { mbCEPanelResizeSet(saved); }
			}
		} catch (e) {}
		mbCEBindPanelResizeWatch();
		if (host.querySelector(".mce-resizer")) { mbCEPanelSyncAria(mbCEPanelCurrent()); return; }
		var h = el("div", "mce-resizer");
		h.title = "拖动调节面板宽度（360–600px，双击复位）";
		h.setAttribute("role", "separator");
		h.setAttribute("aria-orientation", "vertical");
		h.setAttribute("aria-label", "调节面板宽度，方向键左右微调，Home 复位");
		h.setAttribute("tabindex", "0");
		h.addEventListener("dblclick", function () { mbCEPanelResizeReset(); });
		h.addEventListener("keydown", function (e) {
			var cur = mbCEPanelCurrent();
			if (e.key === "ArrowLeft") { mbCEPanelResizeSet(cur + 20); e.preventDefault(); }
			else if (e.key === "ArrowRight") { mbCEPanelResizeSet(cur - 20); e.preventDefault(); }
			else if (e.key === "Home") { mbCEPanelResizeReset(); e.preventDefault(); }
		});
		h.addEventListener("pointerdown", function (e) {
			if (e.button !== undefined && e.button !== 0) { return; }
			var startX = e.clientX, startW = mbCEPanelCurrent();
			h.classList.add("mce-dragging");
			try { if (h.setPointerCapture) { h.setPointerCapture(e.pointerId); } } catch (e2) {}
			var onMove = function (ev) { mbCEPanelResizeSet(startW + (startX - ev.clientX)); };
			var onUp = function () {
				h.classList.remove("mce-dragging");
				h.removeEventListener("pointermove", onMove);
				h.removeEventListener("pointerup", onUp);
				h.removeEventListener("pointercancel", onUp);
			};
			h.addEventListener("pointermove", onMove);
			h.addEventListener("pointerup", onUp);
			h.addEventListener("pointercancel", onUp);
			e.preventDefault();
		});
		host.appendChild(h);
		mbCEPanelSyncAria(mbCEPanelCurrent());
	}
