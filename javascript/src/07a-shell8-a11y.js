/* 职责：无障碍交互二轮（2026-12-24 迭代优化）· 状态实时播报 live region · 折叠头 aria-expanded 同步 · 通用焦点捕获/恢复 */
	MB_CSS +=
		".mce-live{position:absolute!important;width:1px!important;height:1px!important;padding:0!important;margin:-1px!important;overflow:hidden!important;clip:rect(0 0 0 0)!important;clip-path:inset(50%)!important;white-space:nowrap!important;border:0!important}" ;

	var mceLiveNode = null;
	var mceFoldAriaBound = false;
	function mbCEMountLive(host) {
		if (!host || !host.appendChild) { return null; }
		if (mceLiveNode && host.contains && host.contains(mceLiveNode)) { return mceLiveNode; }
		var existing = host.querySelector ? host.querySelector(".mce-live") : null;
		if (existing) { mceLiveNode = existing; return existing; }
		var live = el("div", "mce-live");
		live.setAttribute("role", "status");
		live.setAttribute("aria-live", "polite");
		live.setAttribute("aria-atomic", "true");
		live.setAttribute("data-mce-live", "1");
		host.appendChild(live);
		mceLiveNode = live;
		return live;
	}
	function mbCESyncLive(text) {
		try {
			var live = mceLiveNode || (root && root.querySelector(".mce-live")) || mbCEMountLive(root);
			if (!live) { return; }
			var s = String(text == null ? "" : text);
			if (live.textContent !== s) { live.textContent = s; }
		} catch (e) {}
	}
	function mbCESyncFoldHead(head, opened) {
		try { if (head && head.setAttribute) { head.setAttribute("aria-expanded", opened ? "true" : "false"); } } catch (e) {}
	}
	function mbCESyncBlockAria(blocks) {
		for (var i = 0; i < blocks.length; i++) {
			mbCESyncFoldHead(blocks[i].querySelector(".mce-sec-head"), blocks[i].getAttribute("data-open") === "1");
		}
	}
	function mbCESyncGroupAria(groups) {
		for (var i = 0; i < groups.length; i++) {
			var gh = groups[i].querySelector(".mce-group-h");
			var gb = groups[i].querySelector(".mce-group-b");
			if (gh && gb) { mbCESyncFoldHead(gh, gb.getAttribute("data-collapsed") !== "1"); }
		}
	}
	function mbCESyncGrpAria(grps) {
		for (var i = 0; i < grps.length; i++) {
			var ch = grps[i].querySelector(".mce-collapse-head");
			var cb = grps[i].querySelector(".mce-grp-body");
			if (ch && cb) { mbCESyncFoldHead(ch, cb.getAttribute("data-collapsed") !== "1"); }
		}
	}
	function mbCESyncFoldAria(scope) {
		if (!scope || !scope.querySelectorAll) { return; }
		try {
			mbCESyncBlockAria(scope.querySelectorAll(".mce-blockfold"));
			mbCESyncGroupAria(scope.querySelectorAll(".mce-group"));
			mbCESyncGrpAria(scope.querySelectorAll(".mce-grp"));
		} catch (e2) {}
	}
	function mbCEResyncFoldSoon(ev) {
		try {
			var t = ev && ev.target;
			var hit = t && t.closest ? t.closest(".mce-sec-head,.mce-group-h,.mce-collapse-head") : null;
			if (!hit || !root || !root.contains(hit)) { return; }
			setTimeout(function () { mbCESyncFoldAria(root); }, 0);
		} catch (e) {}
	}
	function mbCEBindFoldAria() {
		if (mceFoldAriaBound || typeof document === "undefined") { return; }
		mceFoldAriaBound = true;
		document.addEventListener("click", mbCEResyncFoldSoon);
		document.addEventListener("keydown", mbCEResyncFoldSoon);
	}
	function mbCEFocusKeyOf(scope) {
		try {
			var a = document.activeElement;
			if (!a || !scope || !scope.contains(a)) { return ""; }
			var n = a.closest ? a.closest("[data-mce-focus-key]") : null;
			return (n || a).getAttribute("data-mce-focus-key") || "";
		} catch (e) { return ""; }
	}
	function mbCEFocusRestore(scope, key) {
		if (!scope || !key || !scope.querySelectorAll) { return false; }
		try {
			var els = scope.querySelectorAll("[data-mce-focus-key]");
			for (var i = 0; i < els.length; i++) {
				if (els[i].getAttribute("data-mce-focus-key") !== key) { continue; }
				if (els[i].disabled) { return false; }
				try { els[i].focus({ preventScroll: true }); } catch (e2) { els[i].focus(); }
				return true;
			}
		} catch (e) {}
		return false;
	}
