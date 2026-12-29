/* 职责：战斗终结动作表 + 扩展转化 / 原版怀孕状态刷新 */
	/* ============ v1.8.9 战斗终结（学 CombatTerminator 0.1 原功能，即时一键执行）
	   原模组为 TweeReplacer 注入到战斗 widget；此处为 MCE 全局页即时按钮，等价写入。
	   数据层与 UI 分离：动作定义在此，08-npc-traits.js 只负责渲染按钮。 ============ */
	var COMBAT_ACTIONS = [
		{ key: "suicide", name: "自我了断", desc: "写 V.pain=1000", run: function (V) { V.pain = 1000; } },
		{ key: "hero", name: "英雄不屈", desc: "pain=10，清空性奋/压力", run: function (V) { V.pain = 10; V.arousal = 0; V.stress = 0; } },
		{ key: "extend", name: "延长战斗", desc: "敌方性奋 -500", run: function (V) { V.enemyarousal = (V.enemyarousal || 0) - 500; } },
		{ key: "calm", name: "息事宁人", desc: "敌方性奋=上限", run: function (V) { V.enemyarousal = V.enemyarousalmax || 0; } },
		{ key: "knockout", name: "一拳打飞", desc: "写 V.enemyhealth=0", run: function (V) { V.enemyhealth = 0; } },
		{ key: "struggle", name: "结束挣扎", desc: "挣扎.done=number+1", run: function (V) { if (V.struggle) { V.struggle.done = (Number(V.struggle.number) || 0) + 1; } } },
		{ key: "tentacle", name: "结束触手", desc: "触手.active=0", run: function (V) { if (V.tentacles) { V.tentacles.active = 0; } } },
		{ key: "cluster", name: "结束集群", desc: "战斗中生效：吞食计时/阶段/距离清零", run: function (V) { V.timer = 0; V.vorestage = 0; V.swimdistance = 0; } }
	];
	function mcCombatAction(key) {
		var act = null, i;
		for (i = 0; i < COMBAT_ACTIONS.length; i++) { if (COMBAT_ACTIONS[i].key === key) { act = COMBAT_ACTIONS[i]; break; } }
		if (!act) { return { ok: false, message: "未知战斗操作：" + key }; }
		try { act.run(getV()); return { ok: true, name: act.name }; }
		catch (e) { return { ok: false, message: "执行失败：" + mbCEErr(e) }; }
	}

	/* ============ 扩展转化系统（MOD 独立系统，如 v0.1.880 的兔子/人鱼：
	     setup.myTFSet(name, stage) 公共 API + V.<name>/V.<name+build> 存档变量，
	     不注册进 setup.transformations → 按"非原版注册键 + 存档存在"通用检测，零硬编码） ============ */
	var EXT_TF_CN = { "rabbit": "兔子", "mermaid": "人鱼" };
	function listExtTransforms() {
		var out = [];
		try {
			if (typeof setup === "undefined" || !setup || typeof setup.myTFSet !== "function") { return out; }
			var V = getV();
			var reg = {};
			if (Array.isArray(setup.transformations)) {
				setup.transformations.forEach(function (tf) { if (tf && tf.key) { reg[String(tf.key).toLowerCase()] = true; } });
			}
			var parts = V.transformationParts || {};
			Object.keys(parts).forEach(function (k) {
				if (reg[k.toLowerCase()]) { return; }
				if (typeof V[k] === "number" && !Number.isNaN(V[k])) { out.push(k); }
			});
			if (!out.length) {
				["rabbit", "mermaid"].forEach(function (k) {
					if (typeof V[k] === "number" && !Number.isNaN(V[k]) && !reg[k]) { out.push(k); }
				});
			}
		} catch (e) {}
		return out;
	}
	function completeExtTransform(name) {
		try {
			if (typeof setup === "undefined" || !setup || typeof setup.myTFSet !== "function") { return false; }
			setup.myTFSet(name, 3);
			return Number(getV()[name]) === 3;
		} catch (e) { return false; }
	}

	/* ============ 原版恋爱阶段系统（格威岚：游戏原版 0.5.12.13 的 gwylanStatusCheck 体系）
	     系统级功能而非角色数据硬编码：判定/写入完全对齐原版 gwylanStatusCheck 源码——
	     阶段状态实时计算存 T.gwylanStatus，事件经历存 V.gwylanSeen；
	     爱意为自动重算值（已解锁森林套装 + 已聊套装），不可直接写 C.npc.Gwylan.love。
	     内置原版公式副本：原版 gwylanStatusCheck 存在时优先调用，缺失时按同一公式自算。 ============ */
	function hasVanillaRomance(name) {
		try {
			if (String(name || "").trim().toLowerCase() !== "gwylan") { return false; }
			var V = getV();
			if (Array.isArray(V.gwylanSeen)) { return true; }
			if (V.npcMemories && Array.isArray(V.npcMemories.Gwylan)) { return true; }
			if (V.gwylan && typeof V.gwylan === "object") { return true; }
			if (findNpc(name)) { return true; }
		} catch (e) {}
		return false;
	}
	function gwylanSeenAdd(v) {
		var V = getV();
		mbCEGwylanSeenAdd(V, v);
	}
	/* 面板写入痕迹（v1.2）：一键完成成功时记录，回退时只撤记录过的写入，保护真实进度。
	   key 含 value，避免同路径多条件（如多个 gwylanSeen 事件）互相覆盖痕迹。 */
	/* 恋爱条件写入前快照：对象/数组深拷贝，undefined 表示原本无该字段（回退据此删键）。 */
	function mbCERomanceSnapshotValue(v) {
		if (v === undefined || v === null) { return v; }
		if (typeof v === "object") {
			try { return JSON.parse(JSON.stringify(v)); } catch (e) { return Array.isArray(v) ? v.slice() : v; }
		}
		return v;
	}
	function recordRomanceWrite(parsed, npcName, before) {
		try {
			var V = getV();
			if (!V) { return; }
			if (!V.mbCE_wrote || typeof V.mbCE_wrote !== "object") { V.mbCE_wrote = {}; }
			var key = parsed.type + ":" + (parsed.path || npcName) + ":" + (parsed.value || "");
			V.mbCE_wrote[key] = { type: parsed.type, path: parsed.path || "", value: parsed.value || "", npc: npcName, before: before, t: Date.now() };
			mbCEWroteTrim(V); /* 九巡：留痕有界化 */
		} catch (e) { /* 留痕失败不影响本次恋爱写入结果（留痕仅供回退） */ }
	}
	function recordVanillaWrite(key, snap) {
		try {
			var V = getV();
			if (!V) { return; }
			if (!V.mbCE_wrote || typeof V.mbCE_wrote !== "object") { V.mbCE_wrote = {}; }
			var rk = "vanilla:" + key;
			var prev = V.mbCE_wrote[rk];
			/* v2.3.4：连带记录写入前的关键快照（首次写入前），回退时一并还原，避免「回退只撤阶段标志」 */
			V.mbCE_wrote[rk] = { type: "vanilla", key: key, npc: "Gwylan", t: Date.now(), snap: (prev && prev.snap) ? prev.snap : snap };
			mbCEWroteTrim(V); /* 九巡：留痕有界化 */
		} catch (e) { /* 留痕失败不影响原版写入结果（留痕仅供回退） */ }
	}
	function fillGwylanLoveMax() {
		try {
			var V = getV();
			var sets = setup.specialClothesSets || {};
			var talkedArr = mbCEGwylanTalkedArr(V, true);
			Object.keys(sets).forEach(function (key) {
				var set = sets[key];
				if (!set || !Array.isArray(set.shop) || set.shop.indexOf("forest") === -1) { return; }
				if (talkedArr.indexOf(key) === -1) { talkedArr.push(key); }
			});
			if (!Array.isArray(V.specialClothes)) { V.specialClothes = []; }
			var cat = Array.isArray(setup.specialClothes) ? setup.specialClothes : [];
			cat.forEach(function (item) {
				if (!item || !item.name || !Array.isArray(item.sets)) { return; }
				/* 衣服→套装关系在 item.sets（数组）；拿衣服名查套装表永远查不到，
				   会导致「解了衣服但爱意只有一半」——2026-11-29 按原版
				   getUnlockedSpecialSets 口径修正。 */
				var forest = item.sets.some(function (g) {
					var def = sets[g];
					return def && Array.isArray(def.shop) && def.shop.indexOf("forest") !== -1;
				});
				if (!forest) { return; }
				var entry = null, i;
				for (i = 0; i < V.specialClothes.length; i++) {
					if (V.specialClothes[i] && V.specialClothes[i].name === item.name) { entry = V.specialClothes[i]; break; }
				}
				if (!entry) {
					entry = { name: item.name, sets: (typeof clone === "function" ? clone(item.sets) : item.sets), unlocked: 0 };
					V.specialClothes.push(entry);
				}
				entry.unlocked = Math.max(Number(entry.unlocked || 0), 2);
			});
			if (typeof refreshVanillaStatus === "function") { refreshVanillaStatus(); }
		} catch (e) { mbCECatch("combat:forestClothesUnlock", e); }
	}
	function clearGwylanWary() {
		try {
			var V = getV();
			if (V.gwylan && typeof V.gwylan === "object") { V.gwylan.wary = 0; }
			else { V.gwylan = { wary: 0 }; }
		} catch (e) { /* 写入失败时保持原值不清零，下次调用重试 */ }
	}
	function vanillaNpcPregnant(name) {
		try { if (typeof npcIsPregnant === "function") { return !!npcIsPregnant(name); } } catch (e) {}
		return false;
	}
	function vanillaPlayerPregnant() {
		try { if (typeof playerIsPregnant === "function") { return !!playerIsPregnant(); } } catch (e) {}
		return false;
	}
	/* 内置原版公式：与游戏 0.5.12.13 gwylanStatusCheck 完全一致（供原版函数缺失时兜底） */
	function vanillaComputeStatus() {
		var V = getV();
		var out = [];
		var hasSeen = Array.isArray(V.gwylanSeen) || (V.npcMemories && Array.isArray(V.npcMemories.Gwylan));
		if (!hasSeen) { return out; }
		var npc = findNpc("Gwylan");
		if (!npc) { return out; }
		var sets = (typeof setup !== "undefined" && setup && setup.specialClothesSets) ? setup.specialClothesSets : {};
		var totalSets = 0, forestKeys = [];
		Object.keys(sets).forEach(function (k) {
			if (sets[k] && Array.isArray(sets[k].shop) && sets[k].shop.indexOf("forest") !== -1) { totalSets += 1; forestKeys.push(String(k)); }
		});
		var unlocked = 0;
		if (typeof mbCEGwylanUnlockedSetKeys === "function") {
			unlocked = mbCEGwylanUnlockedSetKeys(V).length;
		} else if (Array.isArray(V.specialClothes)) {
			/* 兜底副本：整套解锁才算 1 套（衣服名 ≠ 套装名，按 item.sets 归组） */
			var owned = {}, groups = {};
			V.specialClothes.forEach(function (c) { if (c && c.name && Number(c.unlocked) >= 2) { owned[c.name] = 1; } });
			(Array.isArray(setup.specialClothes) ? setup.specialClothes : []).forEach(function (item) {
				if (!item || !item.name || !Array.isArray(item.sets)) { return; }
				item.sets.forEach(function (g) {
					var def = sets[g];
					if (!def || !Array.isArray(def.shop) || def.shop.indexOf("forest") === -1) { return; }
					if (!groups[g]) { groups[g] = []; }
					groups[g].push(item.name);
				});
			});
			Object.keys(groups).forEach(function (g) {
				if (groups[g].length && groups[g].every(function (n) { return owned[n]; })) { unlocked += 1; }
			});
		}
		var talked = 0;
		var talkedArr = mbCEGwylanTalkedArr(V, false);
		if (typeof mbCEGwylanTalkedCount === "function") {
			talked = mbCEGwylanTalkedCount(forestKeys, talkedArr);
		} else if (Array.isArray(talkedArr)) {
			/* 兜底副本：与面板同口径，重复套装名只计一次（旧档 / 第三方模组可能留重复项）。 */
			var seenTalked = {};
			talkedArr.forEach(function (s) {
				var name = String(s);
				if (seenTalked[name]) { return; }
				seenTalked[name] = 1;
				if (forestKeys.indexOf(name) !== -1) { talked += 1; }
			});
		}
		var love = Math.ceil(unlocked + talked);
		npc.love = love;
		var lovePct = totalSets ? Math.ceil((love / (totalSets * 2)) * 100) : 0;
		var cautious = false;
		if (V.gwylan && Number(V.gwylan.wary) > 1 && (npc.state === "active" || npc.state === "scorned")) { cautious = true; }
		if (lovePct >= 65 && mbCEGwylanSeenHas(V, "ritual_sex") && npc.dom >= 20 && npc.lust >= 40 && !cautious) {
			if (!mbCEGwylanSeenHas(V, "yearning")) { out.push("aroused"); }
		}
		if (lovePct >= 75 && mbCEGwylanSeenHas(V, "yearning") && npc.dom >= 50 && npc.lust >= 30 && (npc.dom + npc.lust) >= 90 && !cautious) {
			out.push("lust");
			if (mbCEGwylanSeenHas(V, "partners") && npc.dom >= 100 && npc.lust >= 40 && (npc.dom + npc.lust) >= 160) {
				if (!mbCEVanillaGet(V, "weekly.gwylanNoHeat")) { out.push("heat"); }
			}
			if (lovePct >= 90 && npc.dom >= 140 && out.indexOf("heat") !== -1 && !vanillaNpcPregnant("Gwylan") && !vanillaPlayerPregnant()) {
				out.push("wantsPregnancy");
			}
		}
		return out;
	}
	function refreshVanillaStatus() {
		try {
			if (typeof window.gwylanStatusCheck === "function") { window.gwylanStatusCheck(); return true; }
			if (typeof gwylanStatusCheck === "function") { gwylanStatusCheck(); return true; }
		} catch (e) {}
		try {
			var status = vanillaComputeStatus();
			var t = State.temporary || {};
			t.gwylanStatus = status;
			return true;
		} catch (e) {}
		return false;
	}
	/* 防崩：格威岚场景临时变量兜底（v1.3.5）
	   本体 Gwylan Ritual Start Garden 等段落开头靠 <<run statusCheck("Gwylan")>> 初始化
	   T.gwylanStatus / T.gwylanTF；但 statusCheck 仅在 C.npc.Gwylan.init === 1 时才调用
	   gwylanStatusCheck()——新存档未见过格威岚时 init 为 0，两个临时变量完全不初始化；
	   且 gwylanStatusCheck() 在 V.gwylanTalked/V.gwylanSeen/V.gwylan 缺失时早退，只设
	   T.gwylanStatus=[]、不设 T.gwylanTF → 段落读 _gwylanTF.tail 直接崩。
	   兜底：T.gwylanStatus 缺失时用本体公式刷新（本体 gwylanStatusCheck 或内置公式副本），
	   T.gwylanTF 缺失时补默认隐藏态四字段（ears/tail/fangs/known）；已有值绝不覆盖。 */
