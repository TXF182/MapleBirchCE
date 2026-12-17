/* 职责：快速面板原版属性扩展——补齐 12/13 项名声 + 「更多原版属性」组。
   三版差异只在本段判定一次：
   - 名声 0.5.12/13 有 pimp，0.5.14 迁移删除 → 旧版专属（条件显示，5.14 不渲染也不写）；
   - fame.dance 三版都未初始化，仅拍卖孤立读取 → 不入面板；
   - 怀孕名声上限：0.5.12/13 clamp(total,1,8)*250，0.5.14 clamp(total+1,1,8)*250；
   - 所有写入走 quickWrite（cheatWriteValue），上限只做动态提示，不调用 0.5.14 Fame.* 守卫。 */
	function mbCEQuickHasEarSlime() {
		try {
			var w = (typeof window !== "undefined") ? window : null;
			if (!w || typeof w.numberOfEarSlime !== "function") { return false; }
			return Number(w.numberOfEarSlime()) > 0;
		} catch (e) { return false; }
	}
	function mbCEQuickGraceVisible(V) {
		if (!V) { return false; }
		var tr = V.temple_rank;
		if (tr === "initiate" || tr === "monk" || tr === "priest") { return true; }
		return typeof V.grace === "number" && isFinite(V.grace);
	}
	function mbCEQuickItemVisible(it) {
		if (!it) { return false; }
		if (it.cond === "legacyOnly") { return !(typeof mbCEIs514 === "function" && mbCEIs514()); }
		if (it.cond === "grace") { return mbCEQuickGraceVisible(getV()); }
		if (it.cond === "earSlime") { return mbCEQuickHasEarSlime(); }
		return true;
	}
	function mbCEQuickItemSection(it) { return (it && it.section) ? String(it.section) : ""; }
	function mbCEQuickPregCount(x) {
		return (x && x.pregnancy) ? Number(x.pregnancy.totalBirthEvents) || 0 : 0;
	}
	function mbCEQuickPregTotal(V) {
		try {
			var w = (typeof window !== "undefined") ? window : null;
			if (w && typeof w.playerNormalPregnancyTotal === "function") {
				var n = Number(w.playerNormalPregnancyTotal());
				if (isFinite(n)) { return n; }
			}
		} catch (e) {}
		var ss = V && V.sexStats;
		return mbCEQuickPregCount(ss && ss.vagina) + mbCEQuickPregCount(ss && ss.anus);
	}
	function mbCEQuickIs514() { return typeof mbCEIs514 === "function" && mbCEIs514(); }
	function mbCEQuickPregFameCap(V) {
		var add = mbCEQuickIs514() ? 1 : 0;
		return Math.min(Math.max(mbCEQuickPregTotal(V) + add, 1), 8) * 250;
	}
	function mbCEQuickCapOr(raw, def) { return mbCEQuickPositive(raw) || def; }
	var MCE_QUICK_VANILLA_FIXED_CAPS = {
		"schoolrep.herm": 5, "schoolrep.crossdress": 5, grace: 100, submissive: 2000,
		masochism: 1000, sadism: 1000, hallucinogen: 1000, "earSlime.corruption": 100, skulduggeryday: 1000
	};
	function mbCEQuickVanillaCap(V, p) {
		if (!V) { return 0; }
		var path = String(p || "");
		if (path === "fame.pregnancy") { return mbCEQuickPregFameCap(V); }
		if (path.indexOf("fame.") === 0) { return 2000; }
		if (path === "cool") { return mbCEQuickCapOr(V.coolmax, 400); }
		if (path === "control") { return mbCEQuickCapOr(V.controlmax, 1000); }
		return MCE_QUICK_VANILLA_FIXED_CAPS[path] || 0;
	}
	function mbCEQuickFameItems() {
		return [
			{ path: "fame.sex", label: zhKey("fame.sex"), min: 0, max: 2000, section: "负面名声" },
			{ path: "fame.prostitution", label: zhKey("fame.prostitution"), min: 0, max: 2000, section: "负面名声" },
			{ path: "fame.rape", label: zhKey("fame.rape"), min: 0, max: 2000, section: "负面名声" },
			{ path: "fame.bestiality", label: zhKey("fame.bestiality"), min: 0, max: 2000, section: "负面名声" },
			{ path: "fame.exhibitionism", label: zhKey("fame.exhibitionism"), min: 0, max: 2000, section: "负面名声" },
			{ path: "fame.pregnancy", label: zhKey("fame.pregnancy"), min: 0, max: 2000, section: "负面名声", note: "上限动态：旧版 clamp(总生育,1,8)×250；0.5.14 clamp(总生育+1,1,8)×250" },
			{ path: "fame.impreg", label: zhKey("fame.impreg"), min: 0, max: 2000, section: "负面名声" },
			{ path: "fame.good", label: zhKey("fame.good"), min: 0, max: 2000, section: "正面名声", note: "好的名声：善行积累" },
			{ path: "fame.business", label: zhKey("fame.business"), min: 0, max: 2000, section: "正面名声" },
			{ path: "fame.scrap", label: zhKey("fame.scrap"), min: 0, max: 2000, section: "正面名声" },
			{ path: "fame.social", label: zhKey("fame.social"), min: 0, max: 2000, section: "正面名声" },
			{ path: "fame.model", label: zhKey("fame.model"), min: 0, max: 2000, section: "正面名声" },
			{ path: "fame.pimp", label: zhKey("fame.pimp"), min: 0, max: 2000, section: "旧版专属", cond: "legacyOnly", note: "0.5.14 迁移已删除 $fame.pimp，旧版可见且可改" }
		];
	}
	function mbCEQuickVanillaGroup() {
		return { title: "更多原版属性", items: [
			{ path: "control", label: zhKey("control"), min: 0, max: 1000, section: "状态与倾向", note: "上限动态取 $controlmax（默认 1000）" },
			{ path: "hallucinogen", label: zhKey("hallucinogen"), min: 0, max: 1000, section: "状态与倾向", note: "原版 0–1000，越高致幻越强" },
			{ path: "submissive", label: zhKey("submissive"), min: 0, max: 2000, section: "状态与倾向", note: "原版 0–2000，初始 1000（说话态度档位锚值）" },
			{ path: "masochism", label: zhKey("masochism"), min: 0, max: 1000, section: "状态与倾向", note: "原版 0–1000" },
			{ path: "sadism", label: zhKey("sadism"), min: 0, max: 1000, section: "状态与倾向", note: "原版 0–1000" },
			{ path: "grace", label: zhKey("grace"), min: -100, max: 100, section: "条件项", cond: "grace", note: "0.5.12/13/14 通用；仅神殿任职或已有值时显示；未建立时不锁定造键" },
			{ path: "earSlime.corruption", label: zhKey("earSlime.corruption"), min: 0, max: 100, section: "条件项", cond: "earSlime", note: "0.5.12/13/14 通用；需 numberOfEarSlime()>0（0.5.14 迁移常驻空 $earSlime 不算）" },
			{ path: "skulduggeryday", label: zhKey("skulduggeryday"), min: 0, max: 1000, section: "学校与日常", note: "当日诡术基线；原版无硬上限，通常无需修改" },
			{ path: "cool", label: zhKey("cool"), min: 0, max: 400, section: "学校与日常", note: "校内地位；上限动态取 $coolmax（默认 400），不是舞蹈 cool" },
			{ path: "schoolrep.herm", label: zhKey("schoolrep.herm"), min: 0, max: 5, section: "学校与日常", note: "0.5.12 英文名 Hermaphrodite Fame；0.5.13/14 为 Genitalia Fame；按当前身体判定" },
			{ path: "schoolrep.crossdress", label: zhKey("schoolrep.crossdress"), min: 0, max: 5, section: "学校与日常", note: "学校对异装的传闻档位 0–5；按当前身体判定" }
		] };
	}
	(function () {
		var groups = (typeof PANEL_QUICK_GROUPS !== "undefined" && Array.isArray(PANEL_QUICK_GROUPS)) ? PANEL_QUICK_GROUPS : null;
		if (!groups) { return; }
		for (var i = 0; i < groups.length; i++) {
			if (groups[i] && groups[i].title === "名声（fame）") {
				groups[i].items = mbCEQuickFameItems();
				break;
			}
		}
		var has = groups.some(function (g) { return g && g.title === "更多原版属性"; });
		if (!has) { groups.push(mbCEQuickVanillaGroup()); }
	})();
