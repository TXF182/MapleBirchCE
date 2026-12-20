/* 职责：旧版「写入前 diff 预览 / 待确认写入」已移除（2026-12-20）。
   所有写操作点击即直接落档，并继续写 mbCE_wrote 留痕，可在统一回退中心回退。
   本段仅保留旧导出名的空实现与旧 sessionStorage 队列清理，避免遗留确认条/待确认状态复活。 */
	var mbCEPreviewBarId = "mce-preview-bar";
	var mbCEPreviewStoreKey = "mbCE_pending_preview_v1";
	function mbCEPreviewGate() { return false; }
	function mbCEPreviewCount() { return 0; }
	function mbCEPreviewConfirm() { return { ok: false, message: "写入前确认已移除，写入直接生效" }; }
	function mbCEPreviewConfirmAll() { return { ok: false, message: "写入前确认已移除，写入直接生效" }; }
	function mbCEPreviewCancel() { return { ok: false, message: "没有待确认的写入" }; }
	function mbCEPreviewFmt(v) {
		if (v === undefined) { return "未初始化"; }
		if (v === null) { return "空值"; }
		try {
			var s = JSON.stringify(v);
			if (s === undefined) { return String(v); }
			return s.length > 48 ? s.slice(0, 48) + "…" : s;
		} catch (e) { return String(v); }
	}
	function mbCEPreviewSame(a, b) { return a === b; }
	function mbCEPreviewHide() {
		try {
			var b = document.getElementById(mbCEPreviewBarId);
			if (b && b.parentNode) { b.parentNode.removeChild(b); }
		} catch (e) {}
	}
	function mbCEPreviewShow() { mbCEPreviewHide(); }
	function mbCEPreviewPersist() {
		try {
			if (typeof window !== "undefined" && window.sessionStorage) { window.sessionStorage.removeItem(mbCEPreviewStoreKey); }
		} catch (e) {}
	}
	function mbCEPreviewRestore() { mbCEPreviewPersist(); return 0; }
	function mbCEPreviewClearMemory() { /* 队列已移除，无内存可清 */ }
	function mbCEPaneRefresh() {
		try {
			var pane = root && root.querySelector(".mce-pane.mce-active");
			var name = pane ? (pane.getAttribute("data-pane") || "") : "";
			if (name === "mods") { renderModCheats(); }
			else if (name === "global") { renderGlobal(); }
			else if (name === "places") { renderPlaces(); }
			else if (name === "stage") { renderStagePane(); }
			else if (name === "scenes") { renderScenes(); }
			else if (name === "char") { renderCards(); }
			else if (name === "yanling") { renderYanling(); }
			else if (name === "outfit") { if (typeof renderOutfit === "function") { renderOutfit(); } }
			else { renderModCheats(); }
			return name;
		} catch (e) { return ""; }
	}
	try { mbCEPreviewHide(); mbCEPreviewPersist(); } catch (ePR) { /* 清理失败不影响面板启动 */ }
/* 兼容层结束 */
