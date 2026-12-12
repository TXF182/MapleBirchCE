/* 职责：衣装页（07k）渲染——26 件定义 / 25 个操作项按四类分组；
   每组与页首都有「一键获得 / 一键解锁 / 一键去除」，逐项行三按钮。
   所有动作只调 07k-outfit-actions.js；本文件不直接改存档。 */

	function mbCEOutfitSlotLabel(slot) {
		var map = { neck: "颈部", face: "面部", genitals: "生殖器", under_lower: "内裤", feet: "脚部", hands: "手部", legs: "腿部", upper: "上身", lower: "下身" };
		return map[slot] || slot;
	}
	function mbCEOutfitStatusText(s) {
		if (!s) { return "未初始化"; }
		var parts = [];
		if (s.worn) { parts.push("穿着" + (s.cursedWorn ? "（锁）" : "（已解锁）")); }
		if (s.wardrobe) { parts.push("衣柜 " + s.wardrobe); }
		if (!s.owned) { parts.push("未拥有"); }
		return parts.join(" · ");
	}
	function mbCEOutfitBtn(parent, text, title, fn, disabled) {
		var b = el("button", MCE_CLS.btn, text);
		b.type = "button";
		b.title = title || text;
		if (disabled) { b.disabled = true; }
		b.addEventListener("click", function () { fn(b); });
		parent.appendChild(b);
		return b;
	}
	function mbCEOutfitRun(fn) {
		var r = fn();
		setStatus(r && r.message ? r.message : "操作完成", r && r.ok ? MCE_CLS.ok : MCE_CLS.err);
		renderOutfit();
		return r;
	}
	function mbCEOutfitBatchRun(op, groupId) {
		mbCEOutfitRun(function () { return mbCEOutfitBatch(op, groupId); });
	}
	function mbCEOutfitRenderRow(parent, view) {
		var st = mbCEOutfitStatus(view.id) || { worn: 0, wardrobe: 0, owned: 0, cursedWorn: 0 };
		var row = el("div", MCE_CLS.row);
		row.setAttribute("data-outfit-view", view.id);
		var info = el("div", "mce-outfit-info");
		var name = el("span", MCE_CLS.rowLbl, view.zh);
		name.title = mbCEOutfitViewNotes(view) || view.en;
		info.appendChild(name);
		info.appendChild(el("span", "mce-hint", view.en + " · " + mbCEOutfitSlotLabel(mbCEOutfitViewEntries(view)[0] ? mbCEOutfitViewEntries(view)[0].slot : "")));
		var state = el("span", "mce-value", mbCEOutfitStatusText(st));
		state.title = "穿着 " + st.worn + " 件；衣柜 " + st.wardrobe + " 件" + (mbCEOutfitViewSpecial(view) ? "；特殊件去除会二次确认" : "");
		info.appendChild(state);
		if (mbCEOutfitViewSpecial(view)) { info.appendChild(el("span", "mce-badge mce-src", "特殊")); }
		row.appendChild(info);
		var actions = el("div", "mce-outfit-actions");
		mbCEOutfitBtn(actions, "获得", "把模板副本放进衣柜（不直接穿）", function () { mbCEOutfitRun(function () { return mbCEOutfitAcquire(view.id); }); }, st.owned > 0);
		mbCEOutfitBtn(actions, "解锁", "只把当前实例的 cursed 置 0，不改 setup.clothes 模板", function () { mbCEOutfitRun(function () { return mbCEOutfitUnlock(view.id); }); }, st.owned === 0);
		mbCEOutfitBtn(actions, "去除", "脱下并放回衣柜；脚部/拘束衣连带必需解绑；特殊件二次确认", function () { mbCEOutfitRun(function () { return mbCEOutfitRemove(view.id); }); }, st.worn === 0);
		row.appendChild(actions);
		parent.appendChild(row);
	}
	function mbCEOutfitRenderGroup(parent, group) {
		var views = mbCEOutfitGroupViews(group.id);
		var body = mceNewGroup(parent, group.title, group.sub, false);
		var top = el("div", "mce-row");
		top.appendChild(el("span", MCE_CLS.rowLbl, "本组 " + views.length + " 个操作项"));
		var grid = mceBtnGrid(top);
		mbCEOutfitBtn(grid, "一键获得本组", "本组全部放入衣柜", function () { mbCEOutfitBatchRun("add", group.id); });
		mbCEOutfitBtn(grid, "一键解锁本组", "解锁本组已拥有实例", function () { mbCEOutfitBatchRun("unlock", group.id); });
		mbCEOutfitBtn(grid, "一键去除本组", "脱下本组已穿项并放回衣柜", function () { mbCEOutfitBatchRun("remove", group.id); });
		body.appendChild(top);
		views.forEach(function (v) { mbCEOutfitRenderRow(body, v); });
	}
	function mbCEEOutfitRenderHeader(pane) {
		var st = mbCEOutfitState() || { cleanSource: false };
		var block = el("div", "mce-block");
		block.appendChild(el("div", "mce-sec-title", "衣装 · 束缚服装收纳（26 件定义 / 25 个操作项）"));
		block.appendChild(el("div", "mce-hint", "获得 = 进衣柜，不直接穿；解锁 = 只改当前实例的 cursed，不动模板；去除 = 脱下并放回衣柜，不销毁。特殊件（金贞操带 / 寄生笼 / 拘束衣 / free use 项圈 / 球链 / 藤蔓）去除会二次确认。"));
		var grid = mceBtnGrid(block);
		mbCEOutfitBtn(grid, "一键获得全部（26）", "全部 26 条定义放入衣柜；同款已存在则跳过", function () { mbCEOutfitBatchRun("add", null); });
		mbCEOutfitBtn(grid, "一键解锁全部", "解锁全部已拥有实例（穿着 + 衣柜副本）", function () { mbCEOutfitBatchRun("unlock", null); });
		mbCEOutfitBtn(grid, "一键去除全部", "脱下全部已穿目标并放回衣柜", function () { mbCEOutfitBatchRun("remove", null); });
		var row = el("div", MCE_CLS.row);
		row.appendChild(el("span", MCE_CLS.rowLbl, "去除时来源状态："));
		var b = el("button", "mce-btn " + (st.cleanSource ? "mce-gold" : ""), st.cleanSource ? "一起清（监狱惩罚 / 寄生虫 / 精神病院）" : "默认不清（只脱衣服）");
		b.type = "button";
		b.setAttribute("aria-pressed", st.cleanSource ? "true" : "false");
		b.title = "关闭：只清脚部/拘束衣的必需解绑；开启：额外清监狱惩罚、寄生虫三标志、$asylumbound";
		b.addEventListener("click", function () {
			var r = mbCEOutfitSetCleanSource(!st.cleanSource);
			setStatus(r.message, r.ok ? MCE_CLS.ok : MCE_CLS.err);
			renderOutfit();
		});
		row.appendChild(b);
		block.appendChild(row);
		pane.appendChild(block);
	}
	function mbCEOutfitScrollPos(pane) {
		try {
			var scroller = pane && pane.closest ? pane.closest(".mce-body") : null;
			return scroller ? { el: scroller, top: scroller.scrollTop } : null;
		} catch (e) { return null; }
	}
	function mbCEOutfitRestoreScroll(pos) {
		if (!pos || !pos.top) { return; }
		try { pos.el.scrollTop = pos.top; } catch (e) { void e; }
	}
	function mbCEOutfitRenderUnavailable(pane) {
		pane.appendChild(el("div", MCE_CLS.err, "服装表不可用（setup.clothes 未初始化），衣装页只显示说明；请先进入游戏读档。"));
		pane.appendChild(el("div", MCE_CLS.hint, "数据来源：DoL 0.5.12.13 原始 HTML 的 26 件 cursed=1 定义；本页不硬编码物品数值，运行时按 slot + variable + name 查找。"));
	}
	function renderOutfit() {
		try {
			var pane = root ? root.querySelector('[data-pane="outfit"]') : null;
			if (!pane) { return; }
			var scroll = mbCEOutfitScrollPos(pane);
			pane.textContent = "";
			mbCEOutfitRenderTabs(pane);
			var s = mbCEOutfitSetup();
			if (!s || !s.clothes) { mbCEOutfitRenderUnavailable(pane); mbCEOutfitRestoreScroll(scroll); return; }
			var tab = mbCEOutfitCatTab();
			if (tab === "catalog") {
				mbCEOutfitCatRender(pane);
				mbCEOutfitRestoreScroll(scroll);
				return;
			}
			if (tab === "type") {
				mbCEOutfitTypeRender(pane);
				mbCEOutfitRestoreScroll(scroll);
				return;
			}
			mbCEEOutfitRenderHeader(pane);
			MB_CE_OUTFIT_GROUPS.forEach(function (g) { mbCEOutfitRenderGroup(pane, g); });
			pane.appendChild(el("div", MCE_CLS.hint, "边界：解锁只改实例，不改 setup.clothes 模板，所以同款 NPC/新生成件不会一起解锁；去除默认不销毁、不模拟原版 broken/feetruined；监狱惩罚与寄生虫来源状态由上方开关单独决定。所有动作可在「全局 → 统一回退」按「衣装操作」回退。上方「服装库」可单件 / 分类 / 全部获取 972 件普通与特殊服装。"));
			mbCEOutfitRestoreScroll(scroll);
		} catch (e) { /* 渲染失败不抛到 UI 主链 */ }
	}
