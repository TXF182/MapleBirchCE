/* 职责：面板快捷卡 + 状态诊断挂载入口（2026-12-22 P1）。ensureDom 建好壳后统一调用一次。 */
function mbCEShellHubMount() {
	if (!root) { return false; }
	var bodyEl = root.querySelector(".mce-body");
	if (typeof mbCEQuickCardsMount === "function" && bodyEl) { mbCEQuickCardsMount(root, bodyEl); }
	if (typeof mbCEDiagMount === "function") { mbCEDiagMount(root); }
	return true;
}
