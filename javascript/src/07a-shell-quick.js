/* 职责：写后快捷撤销条 + 页签溢出渐隐提示（2026-12-22，与 07a-shell-cmd.js 同轮 UI 优化）。 */
/* 页签溢出右侧渐隐提示：只在还能向右滚时显示，滚到末尾即撤掉。 */
function mbCETabsOverflowSync() {
	try {
		var box = root && root.querySelector(".mce-tabs");
		if (!box || !box.classList) { return false; }
		var over = box.scrollWidth > box.clientWidth + 1;
		var atEnd = box.scrollLeft + box.clientWidth >= box.scrollWidth - 2;
		box.classList.toggle("mce-tabs-over", over && !atEnd);
		return over && !atEnd;
	} catch (e) { return false; }
}
MB_CSS +=
	".mce-tabs.mce-tabs-over{-webkit-mask-image:linear-gradient(90deg,#000 calc(100% - 22px),transparent);mask-image:linear-gradient(90deg,#000 calc(100% - 22px),transparent)}" +
	".mce-quick-undo{display:none;position:absolute;right:10px;bottom:42px;z-index:15;max-width:calc(100% - 20px);align-items:center;gap:6px;padding:6px 8px;background:var(--mce-bg-base);border:1px solid var(--mce-border-ctl);border-radius:var(--mce-radius-pill);box-shadow:0 8px 22px rgba(0,0,0,.45);font-size:var(--mce-fs-btn);color:var(--mce-txt-mid)}" +
	".mce-quick-undo[data-open=\"1\"]{display:flex}" +
	".mce-quick-undo-lbl{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:220px}" +
	".mce-quick-undo-btn{flex:none;min-height:28px;padding:2px 10px;background:var(--mce-gold-bg);color:var(--mce-gold-txt);border:1px solid var(--mce-gold-border);border-radius:var(--mce-radius-pill);font-family:inherit;cursor:pointer}" +
	"@media (max-width:560px){.mce-quick-undo{right:8px;bottom:calc(42px + env(safe-area-inset-bottom,0px))}}";

/* 写后快捷撤销条：仅展示 15 秒内最新一条可回退留痕，不拦截写入。 */
var mceQuickUndoTimer = null;
var mceQuickUndoKey = "";
var mceQuickUndoStamp = 0;
var MCE_QUICK_UNDO_MS = 15000;
function mbCEQuickUndoHide() {
	if (mceQuickUndoTimer) { clearTimeout(mceQuickUndoTimer); mceQuickUndoTimer = null; }
	mceQuickUndoKey = "";
	mceQuickUndoStamp = 0;
	var bar = root && root.querySelector ? root.querySelector(".mce-quick-undo") : null;
	if (bar) { bar.setAttribute("data-open", "0"); }
}
function mbCEQuickUndoRecent(rec, k, now) {
	if (!rec || typeof rec !== "object") { return null; }
	var t = typeof rec.t === "number" ? rec.t : 0;
	if (now - t > MCE_QUICK_UNDO_MS || t > now + 5000) { return null; }
	if (typeof mbCEUndoBlocked === "function" && mbCEUndoBlocked(String(rec.type || ""))) { return null; }
	return { key: k, type: String(rec.type || ""), t: t };
}
function mbCEQuickUndoLatest(V) {
	if (!V || !V.mbCE_wrote || typeof V.mbCE_wrote !== "object") { return null; }
	var now = Date.now();
	/** @type {any} */
	var best = null;
	Object.keys(V.mbCE_wrote).forEach(function (k) {
		var cand = mbCEQuickUndoRecent(V.mbCE_wrote[k], k, now);
		if (cand && (!best || cand.t > best.t)) { best = cand; }
	});
	return best;
}
function mbCEQuickUndoRefresh() {
	try {
		if (!root) { return; }
		var V = getV();
		var rec = mbCEQuickUndoLatest(V);
		var bar = root.querySelector(".mce-quick-undo");
		if (!rec) { mbCEQuickUndoHide(); return; }
		if (!bar) {
			bar = el("div", "mce-quick-undo");
			bar.setAttribute("data-open", "0");
			bar.appendChild(el("span", "mce-quick-undo-lbl", ""));
			var btn = el("button", "mce-quick-undo-btn", "撤销");
			btn.type = "button";
			btn.title = "撤销最近一次面板写入（不改动写入前确认流程）";
			btn.addEventListener("click", function () {
				var key = mceQuickUndoKey;
				if (!key) { return; }
				var r = mbCEUndoOne(key);
				setStatus(r && (r.msg || r.message) || "回退完成", r && r.ok ? MCE_CLS.ok : MCE_CLS.err);
				render();
			});
			bar.appendChild(btn);
			root.appendChild(bar);
		}
		if (mceQuickUndoKey !== rec.key || mceQuickUndoStamp !== rec.t) {
			mceQuickUndoKey = rec.key;
			mceQuickUndoStamp = rec.t;
			var lbl = bar.querySelector(".mce-quick-undo-lbl");
			var nm = (typeof mbCEUndoItemName === "function") ? mbCEUndoItemName(rec.key, V.mbCE_wrote[rec.key]) : rec.key;
			if (lbl) { lbl.textContent = "已写入：" + nm; }
			if (mceQuickUndoTimer) { clearTimeout(mceQuickUndoTimer); }
			var left = Math.max(500, MCE_QUICK_UNDO_MS - (Date.now() - rec.t));
			mceQuickUndoTimer = setTimeout(function () { mceQuickUndoTimer = null; mbCEQuickUndoHide(); }, left);
		}
		bar.setAttribute("data-open", "1");
	} catch (e) { /* 快捷条不影响主操作与状态栏 */ }
}
