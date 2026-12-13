/* 职责：面板错误箱渲染 —— 运行时错误（mbCEErrors）与内部静默错误池（mbCEErrPool）分开显示。
   结构门禁拆段：07a-shell2.js 加入内部池后 411 行超 400，按 01b-wrote-trim.js 先例拆出；
   函数声明仍在同一 IIFE 内，mbCEToggleErrBox / mbCEErrPoolChanged 调用顺序不受影响。 */
	function mbCERenderErrBox() {
		if (!mbCEErrRows) { return; }
		mbCEErrRows.textContent = "";
		/* v1.8.12 三巡优化：熔断提示（高频第三方错误被忽略时告知用户） */
		if (mbCEInFuseAll()) {
			mbCEErrRows.appendChild(el("div", "mce-errrow mce-err-fuse", "⚠ 高频错误风暴已熔断（30 秒）：期间同类错误不再记录，避免刷屏卡顿。点击「清空」可复位。"));
		}
		if (!mbCEErrors.length) {
			mbCEErrRows.appendChild(el("div", "mce-errrow", "（无记录的错误）"));
		}
		var i;
		for (i = mbCEErrors.length - 1; i >= 0; i--) {
			var e = mbCEErrors[i];
			var row = el("div", "mce-errrow");
			row.appendChild(el("div", "mce-err-msg", "[" + mbCEFmtTime(e.t) + "] #" + (mbCEErrors.length - i) + " " + e.msg + (e.n > 1 ? " ×" + e.n : "")));
			if (e.src) { row.appendChild(el("div", "mce-err-src", e.src)); }
			if (e.stack) { row.appendChild(el("div", "mce-err-src", String(e.stack).split("\n").slice(0, 3).join(" ↲ "))); }
			mbCEErrRows.appendChild(row);
		}
		/* v2.5.2 内部错误池：A/B 类静默 catch 的落点。与运行时错误分开显示，
		   避免「面板红点只有 window.onerror」的旧口径把写入/渲染失败藏起来。 */
		if (mbCEErrPoolRows) {
			var pool = mbCEErrPoolDump();
			mbCEErrPoolRows.textContent = "内部静默错误池（" + pool.length + "/48）\n" +
				(pool.length ? pool.slice().reverse().map(function (pe) {
					return "[" + mbCEFmtTime(pe && pe.t) + "] " + ((pe && pe.where) || "?") + "：" + ((pe && pe.msg) || "");
				}).join("\n") : "（无内部错误记录）");
		}
	}
	function mbCEErrPoolChanged() {
		mbCEUpdateErrBadge();
		if (openFlag) { mbCERenderErrBox(); }
	}
