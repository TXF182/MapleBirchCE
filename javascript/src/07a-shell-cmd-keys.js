/* 职责：命令面板键盘导航与无障碍（2026-12-22 迭代优化）。
   键盘事件统一挂在遮罩层：无论焦点在输入框/关闭按钮/结果行，都能导航与 Esc 关闭；
   Tab 在弹窗内循环（焦点陷阱），Home/End/PageUp/PageDown 快速跳选，aria-activedescendant 同步。 */
function mbCECmdFocusables(mask) {
	if (!mask || !mask.querySelectorAll) { return []; }
	return Array.prototype.slice.call(mask.querySelectorAll("input,button:not([disabled])")).filter(function (n) {
		return n.tabIndex >= 0;
	});
}
function mbCECmdFocusEl(n) {
	try { n.focus(); return true; } catch (e) { return false; }
}
function mbCECmdTrapMove(ev, mask, list) {
	var first = list[0], last = list[list.length - 1];
	var cur = (typeof document !== "undefined") ? document.activeElement : null;
	var goLast = ev.shiftKey && (cur === first || !mask.contains(cur));
	var goFirst = !ev.shiftKey && cur === last;
	if (!goLast && !goFirst) { return false; }
	ev.preventDefault();
	return mbCECmdFocusEl(goLast ? last : first);
}
function mbCECmdTrapTab(ev, mask) {
	if (ev.key !== "Tab") { return false; }
	var list = mbCECmdFocusables(mask);
	if (!list.length) { return false; }
	return mbCECmdTrapMove(ev, mask, list);
}
function mbCECmdNavJump(ev, inp) {
	var k = ev.key;
	if (k === "ArrowDown") { ev.preventDefault(); mbCECmdSetActive(mceCmdState.active + 1); return true; }
	if (k === "ArrowUp") { ev.preventDefault(); mbCECmdSetActive(mceCmdState.active - 1); return true; }
	if (k === "PageDown") { ev.preventDefault(); mbCECmdSetActive(mceCmdState.active + 5); return true; }
	if (k === "PageUp") { ev.preventDefault(); mbCECmdSetActive(mceCmdState.active - 5); return true; }
	if (k === "Home" && ev.target !== inp) { ev.preventDefault(); mbCECmdSetActive(0); return true; }
	if (k === "End" && ev.target !== inp) {
		ev.preventDefault();
		mbCECmdSetActive(Math.max(0, mceCmdState.results.length - 1));
		return true;
	}
	return false;
}
function mbCECmdKeyActivate(ev, inp) {
	if (ev.key !== "Enter") { return false; }
	var t = ev.target;
	var isRow = !!(t && t.classList && t.classList.contains("mce-cmd-row"));
	if (t !== inp && !isRow) { return false; }
	ev.preventDefault();
	var pick = mceCmdState.results[mceCmdState.active];
	if (pick) { mbCECmdActivate(pick); }
	return true;
}
function mbCECmdHandleEsc(ev) {
	if (ev.key !== "Escape" && ev.keyCode !== 27) { return false; }
	ev.preventDefault();
	ev.stopPropagation();
	mbCECmdClose();
	return true;
}
function mbCECmdOnMaskKey(ev) {
	if (!mceCmdState.open) { return; }
	var mask = mceCmdNodes.mask;
	if (!mask) { return; }
	if (mbCECmdHandleEsc(ev)) { return; }
	if (mbCECmdTrapTab(ev, mask)) { return; }
	if (mbCECmdKeyActivate(ev, mceCmdNodes.inp)) { return; }
	mbCECmdNavJump(ev, mceCmdNodes.inp);
}
function mbCECmdBindKeys(mask) {
	if (!mask || mask.__mceCmdKeys) { return false; }
	mask.__mceCmdKeys = true;
	mask.addEventListener("keydown", mbCECmdOnMaskKey);
	return true;
}
