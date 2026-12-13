/* 职责：写入前 diff 预览（v2.0.3 P4-2）——面板写入执行前先给出「键 / 旧值 → 新值」，
	   玩家点「确认写入」才真正落档。默认关闭（与旧行为完全一致），开关在「全局」页 统一回退中心 上方。
	   v2.0.7 修 A（玩家：「df 预览似乎没啥作用」）——六条缺陷一次收口：
	   D1 覆盖不全：gate 原来只挂在 cheatWriteValue。现在 cheatWriteListValue（列表写入）、
	      placeStageWrite（地点阶段/世界入口）、mbCELockSet（锁定）、mbCEPlaceWriteRaw（岛屿/地下字符串写入）
	     全部走同一个 mbCEPreviewGate，任何面板写入都能被预览拦下。
	   D2 单槽覆盖：`var mbCEPendingPreview = null` 直接覆盖，连续两次写入第一笔的 run 闭包被顶掉、
	      既不落档也不提示。改为队列 mbCEPendingQueue（最多 8 项，超出丢最旧并在条上提示）。
	   D3 确认条在滚动内容最底部（root.appendChild，无 sticky）→ 改为挂到**当前活动 pane** 内并 sticky 贴底。
	   D4 锁定绕开预览 → mbCELockSet 加 replay 参数并接 gate。
	   D5 确认后只刷 Mod作弊页 → mbCEPaneRefresh() 按当前活动页签重渲染。
	   D6 条上显示英文裸 varPath → 复用 mbCELockLabel 的三级中文回落，中文名 + 小字 path。
	   另：mbCEUiState.diffPreview 的持久化缺口（mbCEUiLoad 无此白名单分支）在 07a-shell2.js 一并补。
	   实现要点：
	   - 待确认记录只存内存（含重放闭包）；2026-11-30 P1 起：cheat 型写入额外带可序列化 replay 元数据，
	     队列同步 sessionStorage，刷新后可重建闭包并确认；非 cheat 的旧闭包刷新后保留条目但明确提示
	     「刷新前记录，请重新执行原操作」，不再静默消失；
	   - 确认时置 mbCEPreviewReplay=true 重放，避免二次触发门控。 */

	var mbCEPendingQueue = [];
	var mbCEPendingPreview = null; /* 兼容旧引用：始终等于队首（不再作为唯一存储） */
	var mbCEPreviewReplay = false;
	var mbCEPreviewBarId = "mce-preview-bar";
	var MB_CE_PREVIEW_MAX = 8;
	var mbCEPreviewStoreKey = "mbCE_pending_preview_v1";

	function mbCEPreviewSerial(v) {
		try {
			var s = JSON.stringify(v);
			if (s === undefined) { return null; }
			return JSON.parse(s);
		} catch (e) { return null; }
	}
	function mbCEPreviewPack() {
		return mbCEPendingQueue.map(function (p) {
			return {
				path: String(p.path || ""),
				before: mbCEPreviewSerial(p.before),
				after: mbCEPreviewSerial(p.after),
				t: Number(p.t) || Date.now(),
				label: mbCEPreviewLabel(p.path),
				replay: p.replay ? mbCEPreviewSerial(p.replay) : null
			};
		});
	}
	/* 队列持久化：只存可序列化描述，绝不把函数塞进存档/存储。 */
	function mbCEPreviewPersist() {
		try {
			if (typeof window === "undefined" || !window.sessionStorage) { return; }
			var arr = mbCEPreviewPack();
			if (!arr.length) { window.sessionStorage.removeItem(mbCEPreviewStoreKey); return; }
			window.sessionStorage.setItem(mbCEPreviewStoreKey, JSON.stringify(arr));
		} catch (e) { /* 隐私模式 / 配额满：退回纯内存，不让写入失败影响面板 */ }
	}
	function mbCEPreviewRunFromMeta(meta) {
		return function () {
			if (!meta || meta.kind !== "cheat" || typeof cheatWriteValue !== "function") {
				return { ok: false, message: "该待确认项来自刷新前，无法直接确认；请重新执行原操作" };
			}
			return cheatWriteValue(meta.modId, meta.itemKey, meta.op, meta.path, meta.raw, meta.type, meta.min, meta.max, meta.syncData, meta.allowVanilla);
		};
	}
	function mbCEPreviewText(v) { return v ? String(v) : ""; }
	function mbCEPreviewTime(v) { var n = Number(v); return n || Date.now(); }
	function mbCEPreviewRestoreItem(d) {
		d = d || {};
		var replay = d.replay || null;
		var run = replay ? mbCEPreviewRunFromMeta(replay) : null;
		return {
			path: mbCEPreviewText(d.path),
			before: d.before === undefined ? null : d.before,
			after: d.after === undefined ? null : d.after,
			t: mbCEPreviewTime(d.t),
			label: mbCEPreviewText(d.label),
			replay: replay,
			stale: !run,
			run: run
		};
	}
	/* 刷新恢复：cheat 型重建闭包；其余保留显示但标记 stale，确认时明确拒绝。 */
	function mbCEPreviewRestore() {
		try {
			if (mbCEPendingQueue.length) { return mbCEPendingQueue.length; }
			if (typeof window === "undefined" || !window.sessionStorage) { return 0; }
			var raw = window.sessionStorage.getItem(mbCEPreviewStoreKey);
			if (!raw) { return 0; }
			var arr = JSON.parse(raw);
			if (!Array.isArray(arr)) { return 0; }
			mbCEPendingQueue = arr.slice(-MB_CE_PREVIEW_MAX).map(mbCEPreviewRestoreItem);
			mbCEPendingPreview = mbCEPendingQueue[0] || null;
			return mbCEPendingQueue.length;
		} catch (e) { return 0; }
	}
	function mbCEPreviewClearMemory() {
		mbCEPendingQueue = [];
		mbCEPendingPreview = null;
	}

	function mbCEPreviewEnabled() {
		try { return !!(mbCEUiState && mbCEUiState.diffPreview === "1"); } catch (e) { return false; }
	}
	function mbCEPreviewFmt(v) {
		if (v === undefined) { return "未初始化（确认后创建）"; }
		if (v === null) { return "空值"; }
		try {
			var s = JSON.stringify(v);
			if (s === undefined) { return String(v); }
			return s.length > 48 ? s.slice(0, 48) + "…" : s;
		} catch (e) { return String(v); }
	}
	/* 中文名：复用 07f-lock 的三级回落（快速面板索引 label → zhKey(path) → zhKey(leaf) → path 原文） */
	function mbCEPreviewLabel(path) {
		if (path === "mine.oneclick") { return "矿场 · 越狱前置（12 项）"; }
		if (path === "mine.legacy.oneclick") { return "矿场 · 旧版清场（4 项）"; }
		try {
			if (typeof placeStageLabel === "function") {
				var stageLabel = placeStageLabel(path);
				if (stageLabel) { return stageLabel; }
			}
		} catch (e) {}
		try {
			if (typeof mbCELockLabel === "function") { return mbCELockLabel(path); }
		} catch (e) {}
		return String(path);
	}
	/* v2.1.20：无变化判定扩展——列表写入传 before/after 两个新数组引用，=== 恒不相等，
	   导致「勾选已存在项」这类无变化操作也弹确认条。数组逐项比较（对象元素 JSON 序化），
	   内容相同视为无变化直接放行。 */
	function mbCEPreviewSame(a, b) {
		if (a === b) { return true; }
		if (Array.isArray(a) && Array.isArray(b) && a.length === b.length) {
			for (var i = 0; i < a.length; i++) {
				if (a[i] === b[i]) { continue; }
				if (a[i] !== null && b[i] !== null && typeof a[i] === "object" && typeof b[i] === "object") {
					try { if (JSON.stringify(a[i]) === JSON.stringify(b[i])) { continue; } } catch (e) {}
				}
				return false;
			}
			return true;
		}
		return false;
	}
	/* 返回 true = 本次被拦下（已入队待确认），false = 放行。
	   replay 仅由 cheatWriteValue 传入（可序列化重建闭包）；其他写入不传，刷新后按 stale 处理。 */
	function mbCEPreviewGate(path, beforeVal, afterVal, run, replay) {
		if (mbCEPreviewReplay || !mbCEPreviewEnabled()) { return false; }
		if (mbCEPreviewSame(beforeVal, afterVal)) { return false; }
		mbCEPendingQueue.push({ path: path, before: beforeVal, after: afterVal, run: run, replay: replay || null, t: Date.now() });
		if (mbCEPendingQueue.length > MB_CE_PREVIEW_MAX) { mbCEPendingQueue.shift(); }
		mbCEPendingPreview = mbCEPendingQueue[0];
		mbCEPreviewPersist();
		mbCEPreviewShow();
		return true;
	}
	function mbCEPreviewCount() { return mbCEPendingQueue.length; }
	/* 确认队首（逐条） */
	function mbCEPreviewConfirm() {
		if (!mbCEPendingQueue.length) { mbCEPreviewHide(); return { ok: false, message: "没有待确认的写入" }; }
		var p = mbCEPendingQueue[0];
		if (!p || typeof p.run !== "function") {
			mbCEPreviewShow();
			return { ok: false, message: "该待确认项来自刷新前，无法直接确认；请重新执行原操作" };
		}
		mbCEPendingQueue.shift();
		mbCEPendingPreview = mbCEPendingQueue[0];
		mbCEPreviewPersist();
		mbCEPreviewReplay = true;
		var r;
		try { r = p.run(); } finally { mbCEPreviewReplay = false; }
		mbCEPreviewPersist();
		mbCEPreviewShow();
		if (r && typeof r === "object") { return r; }
		return { ok: true, message: "已写入 " + mbCEPreviewLabel(p.path) };
	}
	/* 全部确认（玩家诉求②） */
	function mbCEPreviewConfirmAll() {
		if (!mbCEPendingQueue.length) { mbCEPreviewHide(); return { ok: false, message: "没有待确认的写入" }; }
		if (mbCEPendingQueue.some(function (p) { return !p || typeof p.run !== "function"; })) {
			mbCEPreviewShow();
			return { ok: false, message: "队列含刷新前记录，无法全部确认；请逐条处理或全部取消后重新执行" };
		}
		var okN = 0, failN = 0;
		mbCEPreviewReplay = true;
		try {
			while (mbCEPendingQueue.length) {
				var p = mbCEPendingQueue.shift();
				if (!p || typeof p.run !== "function") { failN++; continue; }
				try {
					var r = p.run();
					if (r && r.ok === false) { failN++; } else { okN++; }
				} catch (e) { failN++; }
			}
		} finally { mbCEPreviewReplay = false; }
		mbCEPendingPreview = null;
		mbCEPreviewPersist();
		mbCEPreviewHide();
		return {
			ok: okN > 0,
			message: "已确认写入 " + okN + " 项" + (failN ? "，失败 " + failN + " 项（详见状态栏/控制台）" : "")
		};
	}
	/* 取消：清空整个待确认队列（存档未改动） */
	function mbCEPreviewCancel() {
		var had = mbCEPendingQueue.length;
		mbCEPendingQueue = [];
		mbCEPendingPreview = null;
		mbCEPreviewPersist();
		mbCEPreviewHide();
		return { ok: had > 0, message: had > 0 ? ("已取消 " + had + " 笔待确认写入（存档未改动）") : "没有待确认的写入" };
	}
	function mbCEPreviewHide() {
		try {
			var b = document.getElementById(mbCEPreviewBarId);
			if (b && b.parentNode) { b.parentNode.removeChild(b); }
		} catch (e) {}
	}
	/* 确认/撤销后按「当前活动页签」重渲染（D5：原先只 renderModCheats，在角色/地点/全局页确认完看不到变化） */
	function mbCEPaneRefresh() {
		var name = "";
		try {
			var pane = root && root.querySelector(".mce-pane.mce-active");
			name = pane ? (pane.getAttribute("data-pane") || "") : "";
			if (name === "mods") { renderModCheats(); }
			else if (name === "global") { renderGlobal(); }
			else if (name === "places") { renderPlaces(); }
			else if (name === "stage") { renderStagePane(); }
			else if (name === "scenes") { renderScenes(); }
			else if (name === "char") { renderCards(); }
			else if (name === "yanling") { renderYanling(); }
			else if (name === "outfit") { if (typeof renderOutfit === "function") { renderOutfit(); } }
			else { renderModCheats(); }
			/* P1：pane 重渲染会把旧确认条连同旧 DOM 一起删掉；这里按新 DOM 重新挂回队列队首。 */
			if (typeof mbCEPreviewShow === "function") { mbCEPreviewShow(); }
		} catch (e) { if (typeof mbCECatch === "function") { mbCECatch("pane:refresh:" + name, e); } }
		return name;
	}
	/* 面板底部确认条（sticky 贴底，挂在当前活动 pane 内）：确认队首 / 全部确认 / 取消全部 */
	function mbCEPreviewShowLabel(p, n, stale) {
		var lbl = el("span", "mce-preview-lbl",
			(stale ? "待确认（刷新前记录，无法直接确认，请重新执行原操作）" : "待确认") +
			(n > 1 ? "（共 " + n + " 项，下方为第 1 项）" : "") + "：" +
			(p.label || mbCEPreviewLabel(p.path)) + "　" + mbCEPreviewFmt(p.before) + " → " + mbCEPreviewFmt(p.after));
		lbl.title = "varPath：" + p.path + "\n旧值：" + mbCEPreviewFmt(p.before) + "\n新值：" + mbCEPreviewFmt(p.after) +
			(n > 1 ? "\n队列：" + mbCEPendingQueue.map(function (x) { return x.path; }).join(" ｜ ") : "");
		return lbl;
	}
	function mbCEPreviewAppendConfirm(bar, stale) {
		var okBtn = el("button", "mce-btn mce-gold", "确认写入");
		okBtn.type = "button";
		okBtn.disabled = stale;
		okBtn.title = stale ? "该记录来自页面刷新前，重放闭包已丢失；请重新执行原操作" : "确认后按此 diff 落档（同时保留回退留痕）";
		okBtn.addEventListener("click", function () {
			var r = mbCEPreviewConfirm();
			setStatus(r && r.message ? r.message : "已写入", (r && r.ok) ? MCE_CLS.ok : MCE_CLS.err);
			mbCEPaneRefresh();
		});
		bar.appendChild(okBtn);
	}
	function mbCEPreviewAppendAll(bar, n) {
		if (n <= 1) { return; }
		var allBtn = el("button", "mce-btn mce-gold", "全部确认（" + n + "）");
		allBtn.type = "button";
		allBtn.disabled = mbCEPendingQueue.some(function (x) { return !x || typeof x.run !== "function"; });
		allBtn.title = allBtn.disabled ? "队列含刷新前记录，无法全部确认；请逐条处理或全部取消" : "按队列顺序一次性落档全部待确认写入（每一项仍各自留痕、可单独回退）";
		allBtn.addEventListener("click", function () {
			var r = mbCEPreviewConfirmAll();
			setStatus(r.message, r.ok ? MCE_CLS.ok : MCE_CLS.err);
			mbCEPaneRefresh();
		});
		bar.appendChild(allBtn);
	}
	function mbCEPreviewAppendCancel(bar, n) {
		var cancelBtn = el("button", MCE_CLS.btn, n > 1 ? "全部取消" : "取消");
		cancelBtn.type = "button";
		cancelBtn.addEventListener("click", function () {
			var r = mbCEPreviewCancel();
			setStatus(r.message, MCE_CLS.ok);
		});
		bar.appendChild(cancelBtn);
	}
	function mbCEPreviewShow() {
		try {
			mbCEPreviewHide();
			if (!mbCEPendingQueue.length || !root) { return; }
			var p = mbCEPendingQueue[0];
			var n = mbCEPendingQueue.length;
			var stale = !(p && typeof p.run === "function");
			var host = root.querySelector(".mce-pane.mce-active") || root;
			var bar = el("div", "mce-preview-bar");
			bar.id = mbCEPreviewBarId;
			bar.appendChild(mbCEPreviewShowLabel(p, n, stale));
			mbCEPreviewAppendConfirm(bar, stale);
			mbCEPreviewAppendAll(bar, n);
			mbCEPreviewAppendCancel(bar, n);
			host.appendChild(bar);
		} catch (e) {}
	}

	/* P1：模块加载即恢复 sessionStorage 里的待确认队列；cheat 型重建闭包，非 cheat 型标记 stale。 */
	try { mbCEPreviewRestore(); } catch (ePR) { /* 恢复失败退回空队列，不影响面板启动 */ }
