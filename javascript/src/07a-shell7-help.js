/* 职责：无障碍与一致性助手（v2.6 UI 优化 P1/P2）· 无文本图标按钮 aria-label · 输入 title 转可见 ? 帮助 · 统一空态组件 */
	MB_CSS +=
		".mce-help-btn{display:inline-flex;align-items:center;justify-content:center;flex:none;width:22px;height:22px;min-height:22px!important;padding:0;margin-left:4px;border-radius:50%;border:1px solid var(--mce-border-ctl);background:var(--mce-bg-ctl);color:var(--mce-accent);font:700 12px/1 var(--mce-font-body);cursor:pointer;vertical-align:middle}" +
		".mce-help-btn:hover,.mce-help-btn[aria-expanded=\"true\"]{border-color:var(--mce-accent);background:var(--mce-bg-sel)}" +
		".mce-help-tip{display:block;flex-basis:100%;margin:4px 0 0;padding:6px 8px;border:1px solid var(--mce-border-soft);border-radius:var(--mce-radius-sm);background:var(--mce-surface-3);color:var(--mce-txt-mid);font-size:var(--mce-fs-sm);line-height:1.55;white-space:normal}" +
		".mce-help-tip[hidden]{display:none}";
	var mceHelpSeq = 0;
	var mceHelpDismissBound = false;
	function mceCloseHelpTips(except) {
		try {
			var host = (typeof document !== "undefined") ? document : root;
			var tips = host.querySelectorAll(".mce-help-tip[data-open=\"1\"]");
			for (var i = 0; i < tips.length; i++) {
				if (tips[i] === except) { continue; }
				tips[i].setAttribute("data-open", "0");
				tips[i].hidden = true;
				var bb = tips[i].__mceHelpBtn;
				if (bb) { bb.setAttribute("aria-expanded", "false"); }
			}
		} catch (e) {}
	}
	function mceBindHelpDismiss() {
		if (mceHelpDismissBound || typeof document === "undefined") { return; }
		mceHelpDismissBound = true;
		document.addEventListener("click", function (ev) {
			var t = /** @type {Element|null} */ (ev && ev.target);
			if (t && t.closest && t.closest(".mce-help-btn,.mce-help-tip")) { return; }
			mceCloseHelpTips(null);
		});
		document.addEventListener("keydown", function (ev) {
			if (ev.key !== "Escape" && ev.keyCode !== 27) { return; }
			var host = (typeof document !== "undefined") ? document : root;
			var tipOpen = host.querySelector ? host.querySelector(".mce-help-tip[data-open=\"1\"]") : null;
			if (!tipOpen) { return; }
			mceCloseHelpTips(null);
			ev.preventDefault();
			if (ev.stopPropagation) { ev.stopPropagation(); }
		}, true);
	}
	function mceInferBtnLabel(b) {
		try {
			var cls = (b.className || "").toString();
			if (cls.indexOf("mce-pg-fav") !== -1) { return b.getAttribute("aria-pressed") === "true" ? "取消收藏" : "收藏角色"; }
			if (cls.indexOf("mce-pg-close") !== -1 || cls.indexOf("mce-modal-close") !== -1 || cls.indexOf("mce-close") !== -1) { return "关闭"; }
			if (cls.indexOf("mce-pg-reset") !== -1) { return "重置筛选"; }
			if (cls.indexOf("mce-x") !== -1) { return "关闭"; }
		} catch (e) {}
		return "操作按钮";
	}
	function mbCEEnhanceButtons(scope) {
		var changed = 0;
		try {
			var btns = scope.querySelectorAll("button");
			for (var i = 0; i < btns.length; i++) {
				var b = btns[i];
				if (b.getAttribute("aria-label") || b.getAttribute("aria-labelledby")) { continue; }
				if ((b.textContent || "").replace(/\s+/g, "")) { continue; }
				b.setAttribute("aria-label", b.title || mceInferBtnLabel(b));
				changed++;
			}
		} catch (e) {}
		return changed;
	}
	function mbCEBuildHelpField(f) {
		var tipText = f.getAttribute("title");
		if (!tipText) { return false; }
		f.removeAttribute("title");
		f.setAttribute("data-mce-help", "1");
		var id = "mce-help-tip-" + (++mceHelpSeq);
		var btn = el("button", "mce-help-btn", "?");
		btn.type = "button";
		btn.setAttribute("aria-label", "查看说明：" + tipText);
		btn.setAttribute("aria-expanded", "false");
		btn.setAttribute("aria-controls", id);
		btn.title = "查看说明";
		var tip = el("div", "mce-help-tip", tipText);
		tip.id = id;
		tip.setAttribute("data-open", "0");
		tip.hidden = true;
		tip.__mceHelpBtn = btn;
		(function (bb, tt) {
			bb.addEventListener("click", function (ev) {
				if (ev && ev.preventDefault) { ev.preventDefault(); }
				if (ev && ev.stopPropagation) { ev.stopPropagation(); }
				var wasOpen = tt.getAttribute("data-open") === "1";
				mceCloseHelpTips(tt);
				tt.setAttribute("data-open", wasOpen ? "0" : "1");
				tt.hidden = wasOpen;
				bb.setAttribute("aria-expanded", wasOpen ? "false" : "true");
			});
		})(btn, tip);
		if (f.parentNode) { f.parentNode.insertBefore(btn, f.nextSibling); }
		if (btn.parentNode) { btn.parentNode.insertBefore(tip, btn.nextSibling); }
		return true;
	}
	function mbCEEnhanceHelpFields(scope) {
		var changed = 0;
		mceBindHelpDismiss();
		try {
			var fields = scope.querySelectorAll("input[title],select[title],textarea[title]");
			for (var j = 0; j < fields.length; j++) {
				var f = fields[j];
				if (f.getAttribute("data-mce-help")) { continue; }
				if (mbCEBuildHelpField(f)) { changed++; }
			}
		} catch (e2) {}
		return changed;
	}
	function mbCEEnhanceScope(scope) {
		if (!scope || typeof scope.querySelectorAll !== "function") { return 0; }
		if (typeof mbCEMountLive === "function") { mbCEMountLive(root || scope); }
		if (typeof mbCESyncFoldAria === "function") { mbCESyncFoldAria(scope); }
		if (typeof mbCEBindFoldAria === "function") { mbCEBindFoldAria(); }
		return mbCEEnhanceButtons(scope) + mbCEEnhanceHelpFields(scope);
	}
	/* 统一空态：与 .mce-empty 样式配套；玩家页传 cls:"mce-pg-empty" 便于局部查询/移除 */
	function mbCEEmptyState(title, desc, opts) {
		opts = opts || {};
		var box = el("div", "mce-empty" + (opts.cls ? " " + opts.cls : ""));
		box.setAttribute("role", "status");
		if (opts.icon) { box.appendChild(el("span", "mce-empty-icon", opts.icon)); }
		if (title) { box.appendChild(el("div", "mce-empty-title", title)); }
		if (desc) { box.appendChild(el("div", "mce-empty-desc", desc)); }
		if (typeof opts.action === "function" && opts.actionLabel) {
			var b = el("button", "mce-empty-action", opts.actionLabel);
			b.type = "button";
			b.addEventListener("click", opts.action);
			box.appendChild(b);
		}
		return box;
	}
