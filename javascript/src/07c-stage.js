/* 职责：阶段页 —— 数据卡 + 双层内层标签 */
	/* 格威岚的爱意是原版每次进段重算的派生值（已解锁森林套装 + 已讲套装），
	   直接写 npc.love 必被覆盖 → 改走 mbCEGwylanSetLove（只动 $gwylanTalked / $specialClothes）。 */
	function mbCEStageIsGwylanLove(name, def) {
		return String(name).toLowerCase() === "gwylan" && def && def.key === "love"
			&& typeof mbCEGwylanSetLove === "function";
	}
	function mbCEStageShownValue(npc, name, def) {
		if (mbCEStageIsGwylanLove(name, def)) { return mbCEGwylanLoveInfo().love; }
		return statValue(npc, name, def);
	}
	function mbCEStageStats(name) { return (typeof statDefsFor === "function") ? statDefsFor(name) : []; }
	/* 角色在 V.NPCName 的下标：留痕路径必须落到存档真实对象上才能回退 */
	function mbCEStageNpcIndex(name, npc) {
		try {
			var nl = getV().NPCName;
			if (!Array.isArray(nl)) { return -1; }
			var k = String(name || "").toLowerCase();
			for (var i = 0; i < nl.length; i++) {
				if (nl[i] === npc) { return i; }
				if (nl[i] && nl[i].nam && String(nl[i].nam).toLowerCase() === k) { return i; }
			}
		} catch (e) { /* 查询失败按不可留痕处理，退回直写 */ }
		return -1;
	}
	/* v2.3.4：阶段数值统一走留痕通道（cheatWriteValue + allowVanilla），回退中心可撤销 */
	function mbCEStageStatWrite(name, npc, def, val) {
		if (!npc || !def) { return { ok: false, message: "缺少角色或属性定义" }; }
		var min = def.min != null ? def.min : 0;
		var v = Math.max(min, Math.round(Number(val) || 0));
		var idx = mbCEStageNpcIndex(name, npc);
		if (idx < 0) { writeStat(npc, name, def, v); return { ok: true, tracked: false, after: npc[def.key] }; }
		/** @type {any} */ var r = cheatWriteValue("stage", "stage:" + String(name).toLowerCase() + ":" + def.key,
			"value_set", "NPCName." + idx + "." + def.key, v, "number", min, def.max, null, true);
		if (r && r.ok && r.after === undefined) { r.after = npc[def.key]; }
		return r || { ok: false, message: "写入失败" };
	}
	/* 一键补齐（阶段页 / 全局页共用）：逐项走留痕，返回成功项数 */
	function mbCEFillStatsTracked(name, npc) {
		var n = 0;
		mbCEStageStats(name).forEach(function (def) { /* 属性清单按角色取，custom 由 statDefsFor 合并 */
			var cur = statValue(npc, name, def);
			var r = mbCEStageStatWrite(name, npc, def, def.fill != null ? def.fill : cur);
			if (r && r.ok) { n += 1; }
		});
		return n;
	}
	function mbCEStageWrite(npc, name, def, val) {
		if (mbCEStageIsGwylanLove(name, def)) {
			var r = mbCEGwylanSetLove(val);
			setStatus(r.message, r.ok ? MCE_CLS.ok : MCE_CLS.err);
			return;
		}
		/** @type {any} */ var w = mbCEStageStatWrite(name, npc, def, val);
		if (w && w.ok === false) { setStatus(w.message, MCE_CLS.err); }
	}

	/* ---- 阶段页：数据卡 + 双层内层标签 ---- */
	function renderStagePane() {
		var pane = root.querySelector('[data-pane="stage"]');
		pane.textContent = "";
		if (!curName) {
			var chars = listCharacters();
			curName = chars[0] || "";
		}
		if (!curName) {
			pane.appendChild(el("div", MCE_CLS.hint, "无角色可选。"));
			return;
		}
		var npc = findNpcEx(curName);
		var st = getNpcState(curName);
		var active = st.state !== "dismissed";

		/* 角色数据卡 */
		var card = el("div", "mce-data-card");
		var top = el("div", "mce-section", "角色：");
		card.appendChild(top);
		var head = el("div", "mce-stage-head");
		head.appendChild(el("span", "mce-stage-name", displayNameEx(curName)));
		var badge = el("span", "mce-badge " + (active ? "mce-on" : "mce-off"), active ? "活跃" : "停用");
		badge.title = "state: " + st.state;
		head.appendChild(badge);
		card.appendChild(head);
		if (st.found) { card.appendChild(el("div", MCE_CLS.hint, "游戏状态 state = " + stateCN(st.state))); }
		if (!npc) { card.appendChild(el("div", MCE_CLS.hint, "未在 V.NPCName / V.per_npc 中找到该角色的运行时对象（仅注册池存在）。")); }

		/* 数值行（含 ±10） */
		var defs = statDefsFor(curName);
		defs.forEach(function (def) {
			var row = el("div", "mce-statrow");
			row.appendChild(el("span", "mce-label", def.label));
			row.appendChild(el("span", "mce-value", String(mbCEStageShownValue(npc, curName, def))));
			var m10 = el("button", MCE_CLS.btn, "-10");
			m10.type = "button";
			m10.addEventListener("click", function () {
				mbCEStageWrite(npc, curName, def, mbCEStageShownValue(npc, curName, def) - 10);
				renderStagePane();
			});
			var p10 = el("button", MCE_CLS.btn, "+10");
			p10.type = "button";
			p10.addEventListener("click", function () {
				mbCEStageWrite(npc, curName, def, mbCEStageShownValue(npc, curName, def) + 10);
				renderStagePane();
			});
			row.appendChild(m10);
			row.appendChild(p10);
			card.appendChild(row);
		});

		var actions = el("div", "mce-actions");
		var fillBtn = el("button", "mce-btn mce-gold", "一键补齐全部数值");
		fillBtn.type = "button";
		fillBtn.title = "爱意/情欲/支配/服从/信任 → 100，警戒/嫉妒 → 0（自定义属性取注册上限）";
		fillBtn.addEventListener("click", function () {
			var n = mbCEFillStatsTracked(curName, npc);
			var extra = "";
			if (String(curName).toLowerCase() === "gwylan" && typeof mbCEGwylanLoveMax === "function") {
				var rl = mbCEGwylanLoveMax();
				extra = "；" + rl.message;
			}
			renderStagePane();
			setStatus("已补齐「" + displayNameEx(curName) + "」" + n + " 项数值" + extra, MCE_CLS.ok);
		});
		var romBtn = el("button", "mce-btn mce-gold", "一键解锁全部恋爱阶段");
		romBtn.type = "button";
		romBtn.addEventListener("click", function () {
			var r = unlockAllRomance(curName);
			renderStagePane();
			var okAll = r.total > 0 && (r.passed || 0) >= r.total;
			setStatus("「" + displayNameEx(curName) + "」恋爱阶段：已满足 " + (r.passed || 0) + " / " + r.total + (r.fixed > 0 ? "（本次新解锁 " + r.fixed + "）" : ""), (okAll || r.fixed > 0) ? MCE_CLS.ok : MCE_CLS.err);
		});
		var tfBtn = el("button", "mce-btn mce-gold", "一键解锁全部转化阶段");
		tfBtn.type = "button";
		tfBtn.addEventListener("click", function () {
			var n = unlockAllTransform(curName);
			renderStagePane();
			setStatus("「" + displayNameEx(curName) + "」转化阶段解锁 " + n + " 个类型", MCE_CLS.ok);
		});
		actions.appendChild(fillBtn);
		actions.appendChild(romBtn);
		actions.appendChild(tfBtn);
		card.appendChild(actions);
		pane.appendChild(card);

		/* v2.2.7 阶段页扩展块：认识状态（所有角色）/ 格威岚消失期 / Sam 公园遭遇（按角色名自渲染） */
		mbCEStageExtrasSafe(pane, curName);

		/* 内层标签（第二层） */
		var inner = el("div", "mce-inner");
		var bRom = el("button", curInnerTab === "romance" ? "mce-active" : "", "恋爱阶段");
		bRom.type = "button";
		bRom.addEventListener("click", function () { curInnerTab = "romance"; mbCEUiSave({ innerTab: "romance" }); renderStagePane(); });
		var bTf = el("button", curInnerTab === "transform" ? "mce-active" : "", "转化阶段");
		bTf.type = "button";
		bTf.addEventListener("click", function () { curInnerTab = "transform"; mbCEUiSave({ innerTab: "transform" }); renderStagePane(); });
		inner.appendChild(bRom);
		inner.appendChild(bTf);
		pane.appendChild(inner);

		if (curInnerTab === "romance") { renderRomanceStages(pane); }
		else { renderTransformStages(pane); }
	}

	/* 条件中文说明（展示层：把引擎条件源码翻译成"达成了什么"，非硬编码角色数据） */
	var TERM_CN = {
		"robinromance": "罗宾·恋人关系",
		"whitneyromance": "惠特尼·恋人关系",
		"sydneyromance": "悉尼·恋人关系",
		"kylarenglish": "凯拉尔线剧情进度",
		"syndromeeden": "伊甸·专属综合征（已建立伊甸关系）",
		"syndromewolves": "黑狼·狼群综合征",
		"syndromebird": "巨鹰·鸟类综合征",
		"farm_stage": "艾利克斯·农场阶段",
		"alex_countdown": "艾利克斯·事件倒计时",
		"auriga_artefact": "御夫座神器（艾弗里线剧情节点）",
		"gwylanSeen": "格威岚·恋爱经历",
		"lunaSeen": "露娜·恋爱经历",
		"zephyrSeen": "泽菲尔·恋爱经历",
		"ravenStory": "渡鸦·剧情进度",
		"wraithsreflection": "怨灵·剧情进度",
		"adian_romance": "阿电·恋人关系",
		"deviancy": "变态（deviancy）技能",
		"love": "爱意", "dom": "支配", "lust": "情欲"
	};
