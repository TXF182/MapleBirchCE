/* 职责：玩家的游戏 · 页面渲染（顶层页签 player）。
   结构：总览 hero → 工具条（全开/全关/恢复默认/被动/模式/搜索）→ 预设条 → 七个分组卡片。
   口径：打开页面/搜索/收藏不授予特质；只有切开关、一键、预设、切模式才授予。 */
	function mbCEPGSetStatusSafe(r) {
		try { setStatus((r && r.message) || "", (r && r.ok) ? MCE_CLS.ok : MCE_CLS.err); } catch (e) {}
	}
	function mbCEPGSubOpen(id) {
		try {
			var v = (mbCEUiState && mbCEUiState.collapsed) ? mbCEUiState.collapsed["pgsub:" + id] : null;
			return v === 0;
		} catch (e) { return false; }
	}
	function mbCEPGToggleSubOpen(id, expanded, btn, panel) {
		panel.setAttribute("data-collapsed", expanded ? "0" : "1");
		btn.textContent = (expanded ? "▾ " : "▸ ") + "子开关";
		try {
			mbCEUiState.collapsed = mbCEUiState.collapsed || {};
			mbCEUiState.collapsed["pgsub:" + id] = expanded ? 0 : 1;
			mbCEUiSave({ collapsed: mbCEUiState.collapsed });
		} catch (e) {}
	}
	function mbCEPGMakeSwitch(on, labelOn, labelOff, handler, focusKey) {
		var b = el("button", "mce-pg-sw" + (on ? " on" : ""), on ? (labelOn || "开") : (labelOff || "关"));
		b.type = "button";
		b.setAttribute("aria-pressed", on ? "true" : "false");
		if (focusKey) { b.setAttribute("data-mce-focus-key", focusKey); }
		b.title = on ? "点击关闭" : "点击开启";
		b.addEventListener("click", handler);
		return b;
	}
	function mbCEPGMakeTags(entry, card) {
		if (!entry.tags || !entry.tags.length) { return; }
		var tags = el("div", "mce-pg-tags");
		entry.tags.forEach(function (t) { tags.appendChild(el("span", "mce-pg-tag", t)); });
		card.appendChild(tags);
	}
	function mbCEPGMakeSubs(entry, st, card) {
		if (!entry.subs || !entry.subs.length) { return; }
		var subWrap = el("div", "mce-pg-subwrap");
		var subBtn = el("button", "mce-pg-subtog", "");
		subBtn.type = "button";
		subBtn.setAttribute("data-mce-focus-key", "pg-subtog:" + entry.id);
		var panel = el("div", "mce-pg-subs");
		var expanded = mbCEPGSubOpen(entry.id);
		panel.setAttribute("data-collapsed", expanded ? "0" : "1");
		subBtn.textContent = (expanded ? "▾ " : "▸ ") + "子开关（" + entry.subs.length + "）";
		subBtn.addEventListener("click", function () {
			var now = panel.getAttribute("data-collapsed") !== "0";
			mbCEPGToggleSubOpen(entry.id, now, subBtn, panel);
		});
		entry.subs.forEach(function (s) {
			var son = mbCEPGSubOn(entry.id, s.id, st);
			var row = el("div", "mce-pg-subrow");
			row.appendChild(el("span", "mce-pg-subname", s.name));
			row.appendChild(mbCEPGMakeSwitch(son, "开", "关", function () {
				mbCEPGSetStatusSafe(mbCEPGSetSub(entry.id, s.id, !mbCEPGSubOn(entry.id, s.id, st)));
				renderPlayerGame();
			}, "pg-sw:" + entry.id + ":" + s.id));
			panel.appendChild(row);
		});
		subWrap.appendChild(subBtn);
		subWrap.appendChild(panel);
		card.appendChild(subWrap);
	}
	function mbCEPGMakeCard(entry, st) {
		var on = st.on[entry.id] === 1;
		var card = el("div", "mce-pg-card" + (on ? " on" : ""));
		card.setAttribute("data-pg-id", entry.id);
		card.setAttribute("data-pg-on", on ? "1" : "0");
		card.setAttribute("data-pg-fav", (st.fav && st.fav[entry.id] === 1) ? "1" : "0");
		card.setAttribute("data-search", (entry.name + " " + entry.desc + " " + (entry.tags || []).join(" ")).toLowerCase());
		var head = el("div", "mce-pg-card-h");
		head.appendChild(el("span", "mce-pg-ico mce-pg-ico-" + entry.group, entry.icon));
		head.appendChild(el("span", "mce-pg-name", entry.name));
		var isFav = mbCEPGIsFav(st, entry.id);
		var fav = el("button", "mce-pg-fav", isFav ? "★" : "☆");
		fav.type = "button";
		fav.setAttribute("data-mce-focus-key", "pg-fav:" + entry.id);
		fav.title = "收藏 / 取消收藏（不授予特质）";
		fav.setAttribute("aria-label", (isFav ? "取消收藏：" : "收藏：") + entry.name);
		fav.setAttribute("aria-pressed", String(isFav));
		fav.addEventListener("click", function () {
			mbCEPGFav(entry.id);
			renderPlayerGame();
		});
		head.appendChild(fav);
		head.appendChild(mbCEPGMakeSwitch(on, "开", "关", function () {
			mbCEPGSetStatusSafe(mbCEPGSet(entry.id, !(st.on[entry.id] === 1)));
			renderPlayerGame();
		}, "pg-sw:" + entry.id));
		card.appendChild(head);
		card.appendChild(el("div", "mce-pg-desc", entry.desc));
		mbCEPGMakeTags(entry, card);
		mbCEPGMakeSubs(entry, st, card);
		return card;
	}
	function mbCEPGRenderToolbar(sec, st, pane) {
		var bar = el("div", "mce-pg-toolbar");
		var act = el("div", "mce-pg-actions");
		/* 2026-12-22 P2：玩家的游戏作为统一动作层样板——页面按钮与命令面板共用 mbCEAction。 */
		var bOn = mbCEActionBtn("pg.all-on", { label: "一键全开" });
		var bOff = mbCEActionBtn("pg.all-off", { label: "一键全关" });
		var bReset = mbCEActionBtn("pg.reset");
		var bPass = mbCEActionBtn("pg.passive", { label: "特质被动" + (st.passive ? "：开" : "：关") });
		[bOn, bOff, bReset, bPass].forEach(function (b) { if (b) { act.appendChild(b); } });
		bar.appendChild(act);
		bar.appendChild(el("div", "mce-danger-note", "危险层级：一键全关为红色按钮，点击立即生效并写入留痕，可在「全局 → 统一回退中心」审计。"));
		var mode = el("div", "mce-pg-mode");
		[["fun", "爽玩"], ["vanilla", "原版"]].forEach(function (p) {
			var mb = mbCEActionBtn("pg.mode." + p[0], { label: p[1] });
			if (!mb) { return; }
			if (st.mode === p[0]) { mb.classList.remove("mce-btn-secondary"); mb.classList.add("mce-gold", "mce-btn-primary"); }
			mb.title = p[0] === "vanilla" ? "运行时钩子暂停；静态数值卡仍按开关生效" : "运行时钩子按开关生效";
			mode.appendChild(mb);
		});
		bar.appendChild(mode);
		var filter = el("div", "mce-pg-filter");
		var activeOnlyBtn = mbCEPGActiveOnlyBtn(st);
		activeOnlyBtn.setAttribute("data-mce-focus-key", "pg-activeonly");
		filter.appendChild(activeOnlyBtn);
		var favOnlyBtn = mbCEPGFavOnlyBtn(st);
		favOnlyBtn.setAttribute("data-mce-focus-key", "pg-favonly");
		filter.appendChild(favOnlyBtn);
		var search = el("input", "mce-search-inp mce-pg-search");
		search.type = "search";
		search.setAttribute("data-mce-focus-key", "pg-search");
		search.placeholder = "搜索能力 / 效果 / 标签…";
		search.value = st.filter || "";
		search.addEventListener("input", function () {
			var cur = mbCEPGState();
			cur.filter = String(search.value || "");
			mbCEPlayerGameFilter(pane, cur.filter);
		});
		filter.appendChild(search);
		bar.appendChild(filter);
		sec.appendChild(bar);
	}
	function mbCEPGProfileDoApply(name) {
		var r = mbCEPGProfileApply(name);
		setStatus(r.message, r.ok ? MCE_CLS.ok : MCE_CLS.err);
		if (r.ok) { renderPlayerGame(); }
	}
	function mbCEPGProfileDoDelete(name) {
		var r = mbCEPGProfileDelete(name);
		setStatus(r.message, MCE_CLS.ok);
		renderPlayerGame();
	}
	function mbCEPGProfileDoSave(inp) {
		var r = mbCEPGProfileSaveCurrent(inp ? inp.value : "");
		setStatus(r.message, r.ok ? MCE_CLS.ok : MCE_CLS.err);
		if (r.ok) { renderPlayerGame(); }
	}
	function mbCEPGProfileDoExport(io) {
		io.value = mbCEPGProfilesExport();
		setStatus("已导出当前方案 JSON，可复制保存", MCE_CLS.ok);
	}
	function mbCEPGProfileDoPreview(io, confirmBtn) {
		var v = mbCEPGProfileValidateText(io.value);
		confirmBtn.disabled = !v.ok;
		if (!v.ok) { setStatus("方案校验失败：" + v.error, MCE_CLS.err); return; }
		var prof = /** @type {any} */ (v.profile);
		confirmBtn.title = "确认导入方案「" + prof.name + "」并写入留痕";
		setStatus("已校验方案「" + prof.name + "」，请点击「确认导入」", MCE_CLS.ok);
	}
	function mbCEPGProfileDoConfirm(io) {
		var r = mbCEPGProfilesImport(io.value, true);
		setStatus(r.message, r.ok ? MCE_CLS.ok : MCE_CLS.err);
		if (r.ok) { renderPlayerGame(); }
	}
	function mbCEPGProfileSavedNode(pr) {
		var item = el("span", "mce-pg-profile-item");
		var b = el("button", "mce-btn mce-btn-secondary mce-pg-profile-btn", pr.name);
		b.type = "button";
		b.setAttribute("data-pg-profile", pr.name);
		b.title = "应用自定义方案「" + pr.name + "」（写入留痕可回退）";
		b.addEventListener("click", function () { mbCEPGProfileDoApply(pr.name); });
		var del = el("button", "mce-btn mce-pg-profile-del", "×");
		del.type = "button";
		del.setAttribute("data-pg-profile-del", pr.name);
		del.setAttribute("aria-label", "删除自定义方案：" + pr.name);
		del.title = "删除自定义方案「" + pr.name + "」";
		del.addEventListener("click", function () { mbCEPGProfileDoDelete(pr.name); });
		item.appendChild(b);
		item.appendChild(del);
		return item;
	}
	function mbCEPGProfileEditor(sec) {
		var box = el("div", "mce-pg-profile-box");
		var saveRow = el("div", "mce-pg-profile-row");
		var inp = el("input", "mce-search-inp mce-pg-profile-name");
		inp.type = "text"; inp.maxLength = 24; inp.placeholder = "自定义方案名（1-24 字）";
		var saveBtn = el("button", "mce-btn mce-btn-secondary mce-pg-profile-save", "存为方案");
		saveBtn.type = "button"; saveBtn.addEventListener("click", function () { mbCEPGProfileDoSave(inp); });
		saveRow.appendChild(inp); saveRow.appendChild(saveBtn);
		box.appendChild(saveRow);
		var io = el("textarea", "mce-pg-profile-io");
		io.rows = 2; io.placeholder = "导出显示 JSON；导入粘贴方案 JSON 后先校验再确认";
		var ioBtns = el("div", "mce-pg-profile-row");
		var expBtn = el("button", "mce-btn mce-btn-secondary mce-pg-profile-export", "导出方案");
		expBtn.type = "button"; expBtn.addEventListener("click", function () { mbCEPGProfileDoExport(io); });
		var preBtn = el("button", "mce-btn mce-btn-secondary mce-pg-profile-preview", "校验导入");
		preBtn.type = "button"; preBtn.addEventListener("click", function () { mbCEPGProfileDoPreview(io, confirmBtn); });
		var confirmBtn = el("button", "mce-btn mce-red mce-pg-profile-confirm", "确认导入");
		confirmBtn.type = "button"; confirmBtn.disabled = true;
		confirmBtn.setAttribute("aria-label", "确认导入方案（写入留痕）");
		confirmBtn.addEventListener("click", function () { mbCEPGProfileDoConfirm(io); });
		[expBtn, preBtn, confirmBtn].forEach(function (b) { ioBtns.appendChild(b); });
		box.appendChild(io); box.appendChild(ioBtns);
		sec.appendChild(box);
	}
	function mbCEPGRenderPresets(sec, st) {
		if (st.on.presets !== 1) { return; }
		var pre = el("div", "mce-pg-presets");
		pre.appendChild(el("span", "mce-pg-pre-label", "预设方案："));
		[["full", "全开"], ["library", "图书馆"], ["battle", "战斗"], ["life", "生活"]].forEach(function (p) {
			var pb = mbCEActionBtn("pg.preset." + p[0], { label: p[1] });
			if (pb) { pre.appendChild(pb); }
		});
		mbCEPGProfilesLoad().forEach(function (pr) { pre.appendChild(mbCEPGProfileSavedNode(pr)); });
		sec.appendChild(pre);
		mbCEPGProfileEditor(sec);
	}
	function mbCEPGRenderGroups(sec, st) {
		MB_CE_PG_GROUPS.forEach(function (g) {
			var items = MB_CE_PG_REGISTRY.filter(function (e) { return e.group === g.id; });
			if (!items.length) { return; }
			var gbody = mceNewGroup(sec, g.title, g.sub + " · " + items.length + " 项", false);
			var grid = el("div", "mce-pg-grid");
			items.forEach(function (e) { grid.appendChild(mbCEPGMakeCard(e, st)); });
			gbody.appendChild(grid);
		});
	}
	function mbCEPGRenderDiag(sec) {
		if (typeof mbCEPGDiagSnapshot !== "function") { return; }
		var d = mbCEPGDiagSnapshot();
		var box = el("div", "mce-hint mce-pg-diag");
		box.appendChild(el("div", "", "运行诊断：宏钩子 " + d.macroReady + "/9 · money 宏 " + d.moneyMacro
			+ " · 状态宏 " + d.statMacro + " · money 直写 " + d.moneyDirect));
		if (d.lastLoot.length) {
			var hit = d.lastLoot[0];
			box.appendChild(el("div", "", "最近战利品：来源 " + hit.source + " · ×" + hit.mult + " · 原始 " + hit.amount));
		}
		sec.appendChild(box);
	}
	function mbCEPGQuotaBadges() {
		var st = mbCEPGState(), V = mbCEPGV(), today = (typeof mbCEPGToday === "function") ? mbCEPGToday(V) : 0;
		var used = Number(st.meta.fateRerollUsed) || 0;
		var chips = Number(V && V.mbCE_pg_chips) || 0;
		var eternal = Number(st.meta.eternalLevel) || 0;
		var tentacle = Number(V && V.mbCE_pg_tentacleLevel) || 0;
		var cog = st.on.cognition_rewrite === 1 ? ((st.meta.cogDay === today) ? "今日已完成" : "今日待执行") : "未启用";
		return ["筹码 " + chips + "/99", "重掷 " + (3 - Math.min(3, used)) + "/3",
			"永恒 +" + eternal + "/20", "触手 " + tentacle + "/20", "认知 " + cog];
	}
	function renderPlayerGame() {
		var pane = root ? root.querySelector('[data-pane="player"]') : null;
		if (!pane) { return; }
		var bodyEl = root ? root.querySelector(".mce-body") : null;
		var keepTop = (bodyEl && pane.classList.contains("mce-active")) ? bodyEl.scrollTop : 0;
		var focusKey = mbCEFocusKeyOf(pane);
		pane.textContent = "";
		var st = mbCEPGState();
		var sec = mceNewSec(pane, 1, "总览", MB_CE_PG_REGISTRY.length + " 项纯增益 · 每项独立开关 · 不依赖任何外部模组");
		var hero = el("div", "mce-pg-hero");
		if (typeof MB_CE_PG_ART === "string" && MB_CE_PG_ART) {
			hero.setAttribute("data-art", "embedded");
			hero.style.backgroundImage = "url(\"" + MB_CE_PG_ART + "\")";
		}
		var heroText = el("div", "mce-pg-hero-text");
		heroText.appendChild(el("div", "mce-pg-kicker", "PLAYER'S GAME"));
		heroText.appendChild(el("div", "mce-pg-title", "玩家的游戏"));
		heroText.appendChild(el("div", "mce-pg-sub", "把整座图书馆的权柄收进一个页签；打开任一项，特质「玩家的游戏」永久到手。"));
		var badges = el("div", "mce-pg-badges");
		badges.appendChild(el("span", "mce-pg-badge", "已启用 " + mbCEPGStatus().on + " / " + MB_CE_PG_REGISTRY.length));
		badges.appendChild(el("span", "mce-pg-badge", st.trait === 1 ? "特质：已授予" : "特质：待首次启用"));
		badges.appendChild(el("span", "mce-pg-badge", "模式：" + (st.mode === "fun" ? "爽玩（钩子生效）" : "原版（钩子暂停）")));
		mbCEPGQuotaBadges().forEach(function (t) { badges.appendChild(el("span", "mce-pg-badge", t)); });
		heroText.appendChild(badges);
		hero.appendChild(el("div", "mce-pg-hero-mark", "玩"));
		hero.appendChild(heroText);
		sec.appendChild(hero);

		mbCEPGRenderToolbar(sec, st, pane);
		mbCEPGRenderPresets(sec, st);
		sec.appendChild(el("div", "mce-hint", "默认 " + MB_CE_PG_REGISTRY.length + " 项全关；打开任一项即授予特质。主开关关闭时子开关逻辑关闭但状态保留；单独点子开关会自动打开主开关。"));
		mbCEPGRenderDiag(sec);
		mbCEPGRenderGroups(sec, st);
		var count = el("div", "mce-pg-count");
		count.textContent = "已启用 " + mbCEPGStatus().on + " / " + MB_CE_PG_REGISTRY.length;
		pane.appendChild(count);
		mbCEPlayerGameFilter(pane, st.filter);
		mbCEFocusRestore(pane, focusKey);
		mceRestoreScroll(bodyEl, keepTop);
	}
	function mbCEPlayerGameRenderEntry(host) {
		if (!host) { return; }
		var st = mbCEPGState();
		var n = mbCEPGStatus().on;
		var card = el("div", "mce-pg-entry");
		var left = el("div", "mce-pg-entry-l");
		left.appendChild(el("span", "mce-pg-entry-ico", "玩"));
		var txt = el("div", "mce-pg-entry-t");
		txt.appendChild(el("div", "mce-pg-entry-name", "玩家的游戏"));
		txt.appendChild(el("div", "mce-pg-entry-sub", MB_CE_PG_REGISTRY.length + " 项纯增益 · 每项独立开关 · 不依赖外部模组"));
		left.appendChild(txt);
		card.appendChild(left);
		var right = el("div", "mce-pg-entry-r");
		right.appendChild(el("span", "mce-pg-badge", n + " / " + MB_CE_PG_REGISTRY.length + " 已开"));
		right.appendChild(el("span", "mce-pg-badge", st.trait === 1 ? "特质已授予" : "待首次启用"));
		var openBtn = el("button", "mce-btn mce-gold", "打开玩家的游戏 →");
		openBtn.type = "button";
		openBtn.addEventListener("click", function () { switchOuterTab("player"); });
		right.appendChild(openBtn);
		card.appendChild(right);
		host.appendChild(card);
	}
