/* 职责：角色一览卡片 —— 按类型分子页 / 搜索实时过滤 / 懒建卡片 */
	/* v2.3.4：角色卡数值用真实 <b> 节点（el() 走 textContent，拼标签字符串会原样显示） */
	function mbCECardStat(label, val) {
		var sp = el("span", "");
		sp.appendChild(el("span", "", label + " "));
		sp.appendChild(el("b", "", String(val)));
		return sp;
	}
	/* ---- 角色一览卡片（v1.9.0：按类型拆子页面，按钮展开/收起） ---- */
	/* v1.9.29 角色页搜索词（mbCEUiLoad 恢复时同步；input 实时过滤后重建卡片） */
	var charSearch = "";
	/* 分类顺序：模组角色 / 恋爱角色 / 普通角色 / 持久NPC（子页面名称按角色类型命名） */
	var CHAR_CATEGORIES = [
		{ cat: "mod", title: "模组角色", desc: "非原版角色池的角色（MOD 注入/框架注册）" },
		{ cat: "love", title: "恋爱角色", desc: "官方恋人清单 + 框架恋爱条件角色" },
		{ cat: "normal", title: "普通角色", desc: "原版普通命名 NPC" },
		{ cat: "pernpc", title: "持久NPC", desc: "经理/校医/黑客/主教/守卫/囚犯等持久特殊 NPC" }
	];
	function charSectionKey(cat) { return "角色:" + cat; }
	/* v1.9.2 自查：模组角色分区内细分「恋爱角色 / 普通角色」（按 isLoveCharacter 再判定） */
	function buildModSubGroups(body, members) {
		var loveM = [], normM = [];
		members.forEach(function (n) { (isLoveCharacter(n) ? loveM : normM).push(n); });
		function sub(title, list) {
			var subHead = el("div", "mce-stage-head mce-line-head", title + "（" + list.length + "）");
			body.appendChild(subHead);
			if (list.length) { buildCharCards(body, null, list); }
			else { body.appendChild(el("div", MCE_CLS.hint, "（暂无）")); }
		}
		sub("模组·恋爱角色", loveM);
		sub("模组·普通角色", normM);
	}
	/* v1.9.0 自查优化：分组卡片构建（懒渲染——收起组不建行，展开时补建；与九巡 mods 页特质区同款语义） */
	/* v1.9.2 自查：模组分区内细分（恋爱/普通），其余分类直接建卡片 */
	function buildGroupCards(body, group, members) {
		if (group.cat === "mod") { buildModSubGroups(body, members); }
		else { buildCharCards(body, group, members); }
	}
	function buildCharCards(body, group, members) {
		var grid = el("div", "mce-cards");
		members.forEach(function (name) {
			var npc = findNpcEx(name);
			var st = getNpcState(name);
			var active = st.state !== "dismissed";
			var card = el("div", "mce-card" + (name === curName ? " mce-sel" : ""));
			var top = el("div", "mce-card-top");
			top.appendChild(el("span", "mce-card-name", displayNameEx(name)));
			var badge = el("span", "mce-badge " + (active ? "mce-on" : "mce-off"), active ? "活跃" : "停用");
			badge.title = "state: " + st.state;
			top.appendChild(badge);
			card.appendChild(top);
			var stats = el("div", "mce-card-stats");
			stats.appendChild(mbCECardStat("爱意", statValue(npc, name, STAT_DEFS[0])));
			stats.appendChild(mbCECardStat("支配", statValue(npc, name, STAT_DEFS[2])));
			stats.appendChild(mbCECardStat("情欲", statValue(npc, name, STAT_DEFS[1])));
			stats.appendChild(mbCECardStat("警戒", statValue(npc, name, STAT_DEFS[5])));
			card.appendChild(stats);
			card.addEventListener("click", function () {
				curName = name;
				mbCEUiSave({ curName: name }); /* v1.8.12 二轮优化：记住当前操作角色 */
				switchOuterTab("stage");
			});
			grid.appendChild(card);
		});
		body.appendChild(grid);
	}
	/* v2.2.5 UI 体检修复：搜索框常驻 + 200ms 去抖 + 输入法组合保护
	   旧实现每敲一键 renderCards() 全量重建，连输入框自身也被销毁重建，
	   中文输入法组合态被打断（候选词消失）、长列表每次全量重排。 */
	var mbCECharSearchTimer = 0;
	var mbCECharComposing = false;

	function mbCECharSearchBind(inp) {
		if (!inp || inp.getAttribute("data-mce-bound") === "1") { return; }
		inp.setAttribute("data-mce-bound", "1");
		inp.addEventListener("compositionstart", function () { mbCECharComposing = true; });
		inp.addEventListener("compositionend", function () {
			mbCECharComposing = false;
			charSearch = inp.value.replace(/^\s+|\s+$/g, "");
			mbCEUiSave({ charFilter: charSearch });
			renderCards();
		});
		inp.addEventListener("input", function () {
			charSearch = inp.value.replace(/^\s+|\s+$/g, "");
			mbCEUiSave({ charFilter: charSearch });
			if (mbCECharComposing) { return; } /* 组合中只记值，不重排 */
			if (mbCECharSearchTimer) { clearTimeout(mbCECharSearchTimer); }
			mbCECharSearchTimer = setTimeout(function () {
				mbCECharSearchTimer = 0;
				renderCards();
			}, 200);
		});
	}
	function mbCECharSearchRow() {
		var row = el("div", "mce-build");
		var inp = el("input", "mce-search-inp mce-char-search");
		inp.type = "search";
		inp.placeholder = "搜索角色（原名/显示名）…";
		inp.value = charSearch;
		mbCECharSearchBind(inp);
		row.appendChild(inp);
		return row;
	}

	function mbCECharSearchMount(pane, row) {
		if (!row) { row = mbCECharSearchRow(); }
		var box = row.querySelector(".mce-char-search");
		if (box && box.value !== charSearch) { box.value = charSearch; }
		pane.appendChild(row);
	}

	function renderCards() {
		var pane = root.querySelector('[data-pane="char"]');
		var keepScroll = typeof pane.scrollTop === "number" ? pane.scrollTop : 0; /* 重建后保持滚动位置（五巡一致） */
		/* 搜索行常驻：先摘出旧节点，重建结果区后再挂回，输入框与输入法组合态不中断 */
		var oldInp = pane.querySelector(".mce-char-search");
		var searchRow = oldInp && oldInp.parentNode ? oldInp.parentNode : null;
		pane.textContent = "";
		if (!frameworkReady()) {
			pane.appendChild(el("div", MCE_CLS.hint, "本页数据需要 Maplebirch 框架，当前未就绪（详情见底部状态栏）。"));
			return;
		}
		var charsAll = listCharacters();
		/* v2.0.0.002 需求③：FertilityExpansion「成年结算」的孩子会被写进 $NPCList（带 edenChildId 标记），
		   随机英文名让它们被判成模组角色混进角色页（玩家截图「多出一堆英文名」）。这里统一摘出去，
		   收进「模组作弊 → fertility-expansion → 孩子」页做数值调整。 */
		var charsKids = charsAll.filter(function (n) { return charCategory(n) === "edenChild"; });
		var chars = charsAll.filter(function (n) { return charCategory(n) !== "edenChild"; });
		if (!charsAll.length) {
			pane.appendChild(el("div", MCE_CLS.hint, "注册池为空：未枚举到任何角色。"));
			return;
		}
		/* v2.2.5 搜索行常驻：输入框不随结果区重建，200ms 去抖 + 输入法组合保护 */
		var q = charSearch.toLowerCase();
		mbCECharSearchMount(pane, searchRow);
		var hint = el("div", MCE_CLS.hint, "");
		pane.appendChild(hint);
		var matchCount = 0;
		CHAR_CATEGORIES.forEach(function (group) {
			var members = chars.filter(function (n) { return charCategory(n) === group.cat; });
			if (q) {
				members = members.filter(function (n) {
					return String(displayNameEx(n)).toLowerCase().indexOf(q) !== -1
						|| String(n).toLowerCase().indexOf(q) !== -1;
				});
			}
			matchCount += members.length;
			var block = el("div", "mce-grp");
			block.setAttribute("data-tcat", group.title);
			var head = el("div", "mce-grp-t mce-collapse-head");
			head.title = group.desc + "——点击展开/收起";
			var stored = mbCEUiState.collapsed && mbCEUiState.collapsed[charSectionKey(group.cat)] != null
				? Number(mbCEUiState.collapsed[charSectionKey(group.cat)]) : 1;
			var open = stored === 0;
			head.textContent = (open ? "▾ " : "▸ ") + group.title + "（" + members.length + "）";
			block.appendChild(head);
			var body = el("div", "mce-grp-body");
			body.setAttribute("data-collapsed", open ? "0" : "1");
			if (members.length) {
				/* v1.9.0 自查优化：懒渲染——默认收起的组不建卡片 DOM，展开时才补建（head 点击回调内） */
				if (open) { buildGroupCards(body, group, members); }
			} else {
				body.appendChild(el("div", MCE_CLS.hint, "（该分类暂无角色）"));
			}
			block.appendChild(body);
			head.addEventListener("click", function () {
				var nowOpen = body.getAttribute("data-collapsed") === "0";
				body.setAttribute("data-collapsed", nowOpen ? "1" : "0");
				head.textContent = (nowOpen ? "▸ " : "▾ ") + group.title + "（" + members.length + "）";
				/* 收起 → 展开：补建卡片（懒渲染）；open=点击前状态，点击后=!open */
				if (!nowOpen && members.length && !body.querySelector(".mce-cards")) {
					buildGroupCards(body, group, members);
				}
				mbCEUiState.collapsed = mbCEUiState.collapsed || {};
				mbCEUiState.collapsed[charSectionKey(group.cat)] = nowOpen ? 1 : 0;
				mbCEUiSave({ collapsed: mbCEUiState.collapsed });
			});
			pane.appendChild(block);
		});
		hint.textContent = "共 " + chars.length + " 个角色（自动枚举：本体 + 全部 MOD + 持久 NPC），按类型分组收起，点击分组标题展开"
			+ (q ? "；匹配 " + matchCount + " 个" : "") + "。"
			+ (charsKids.length ? "（另有 " + charsKids.length + " 个 FertilityExpansion 孩子已收进「模组作弊 → FertilityExpansion → 孩子」页，不在此列出）" : "");
		if (typeof pane.scrollTop === "number") { pane.scrollTop = keepScroll; }
	}
