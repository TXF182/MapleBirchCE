/* 职责：玩家的游戏 · 增强效果兑现层。
   口径：只包基础游戏已暴露的 window.currentSkillValue / window.combatSkillCheck /
   statChange.skill / T.enemyhealth；所有入口先判存档开关与原版模式，纯净模式直接放行。
   原则：不伪造物品、不写第三方模组；无法直接表达的机制用可验证的等价状态变更实现。 */
	var MB_CE_PG_SOCIAL_SKILLS = ["hand", "oral", "vaginal", "penile", "anal", "feet", "bottom", "thigh", "chest", "seduction"];
	var MB_CE_PG_DAMAGE_IDS = ["arsenal_open", "blood_rage", "temple_arms", "umbrella_mastery", "tentacle_weapon",
		"wolf_firepower", "fujin_toy", "baseball_bat", "weapon_master", "killer_instinct", "pleasure_lord"];
	var MB_CE_PG_TENTACLE_IDS = ["tentacle_king", "tentacle_weapon"];
	function mbCEPGAnyOn(st, ids) { for (var i = 0; i < ids.length; i++) { if (st.on[ids[i]] === 1) { return true; } } return false; }
	function mbCEPGAdvOn(st) { return !!st && st.mode !== "vanilla" && !mbCEPGBlocked(); }
	function mbCEPGToday(V) {
		try { if (typeof Time !== "undefined" && Time && typeof Time.days === "number") { return Time.days; } } catch (e) { /* 无 Time 走存档日 */ }
		return Number(V && V.day) || 0;
	}
	function mbCEPGCheckMult(st) {
		if (!mbCEPGAdvOn(st)) { return 1; }
		if (st.on.all_skills_max === 1) { return 2; }
		if (st.on.quantum_cram === 1) { return 1.5; }
		return 1;
	}
	function mbCEPGWeaponMul(st) {
		if (!mbCEPGAdvOn(st)) { return 1; }
		var mult = 1;
		if (mbCEPGAnyOn(st, MB_CE_PG_TENTACLE_IDS)) { mult = 2; }
		else if (mbCEPGAnyOn(st, MB_CE_PG_DAMAGE_IDS)) { mult = 2; }
		if (mult > 1 && st.on.blood_rage === 1) {
			mult += Math.min(5, Math.floor((Number(mbCEPGV().pain) || 0) / 1000));
		}
		return mult;
	}
	function mbCEPGIsSocialCheck(skill) {
		var n = String(skill || "").toLowerCase();
		return MB_CE_PG_SOCIAL_SKILLS.indexOf(n) !== -1 || MB_CE_PG_SOCIAL_SKILLS.indexOf(n.replace(/skill$/, "")) !== -1;
	}
	function mbCEPGCheckForce(st, skill) {
		if (!mbCEPGAdvOn(st)) { return false; }
		if (st.on.one_hit === 1 || st.on.quantum_cram === 1) { return true; }
		if (mbCEPGAnyOn(st, MB_CE_PG_DAMAGE_IDS) || mbCEPGAnyOn(st, MB_CE_PG_TENTACLE_IDS)) { return true; }
		if (st.on.charmer === 1) { return mbCEPGSubOn("charmer", "social", st) && mbCEPGIsSocialCheck(skill); }
		if (st.on.stealth === 1) { return /skuldug/i.test(String(skill || "")); }
		return false;
	}
	function mbCEPGAddChip(V) {
		V.mbCE_pg_chips = Math.min(99, (Number(V.mbCE_pg_chips) || 0) + 1);
	}
	function mbCEPGRetry(orig, ctx, args) {
		return !!orig.apply(ctx, args);
	}
	function mbCEPGSpendChip(V) { var n = Number(V.mbCE_pg_chips) || 0; if (n <= 0) { return false; } V.mbCE_pg_chips = n - 1; return true; }
	function mbCEPGDailyReroll(V, st) {
		var today = mbCEPGToday(V);
		if (st.meta.fateRerollDay !== today) { st.meta.fateRerollDay = today; st.meta.fateRerollUsed = 0; }
		var used = Number(st.meta.fateRerollUsed) || 0;
		if (used >= 3) { return false; }
		st.meta.fateRerollUsed = used + 1;
		return true;
	}
	function mbCEPGResolveFailure(orig, ctx, args, st, V, skill) {
		if (mbCEPGCheckForce(st, skill)) { return true; }
		if (st.on.fate_chips === 1 && mbCEPGSpendChip(V)) { return true; }
		if (st.on.fate_driver === 1) {
			if (mbCEPGRetry(orig, ctx, args)) { mbCEPGAddChip(V); return true; }
			if (mbCEPGDailyReroll(V, st)) { return true; }
		}
		if (st.on.omniscient === 1 && mbCEPGRetry(orig, ctx, args)) { return true; }
		return false;
	}
	function mbCEPGResolveCheck(orig, ctx, args, skill) {
		var ok = orig.apply(ctx, args);
		var V = mbCEPGV();
		if (!V) { return ok; }
		var st = mbCEPGState();
		if (!st || st.mode === "vanilla" || mbCEPGBlocked()) { return ok; }
		if (ok) {
			if (st.on.fate_driver === 1) { mbCEPGAddChip(V); }
			return true;
		}
		return mbCEPGResolveFailure(orig, ctx, args, st, V, skill);
	}
	function mbCEPGCurrentSkillValueHook(orig, skill, disableModifiers) {
		var n = orig(skill, disableModifiers);
		try {
			if (Number(disableModifiers) >= 1) { return n; }
			var mult = mbCEPGCheckMult(mbCEPGState());
			if (mult > 1 && Number(n) > 0) { return Math.floor(Number(n) * mult); }
		} catch (e) { /* 钩子异常走原值 */ }
		return n;
	}
	function mbCEPGInstallCheckHooks() {
		try {
			if (typeof window === "undefined") { return false; }
			if (typeof window.currentSkillValue === "function" && !window.currentSkillValue.__mbCEPGAdv) {
				var skillFn = window.currentSkillValue;
				window.currentSkillValue = function () { return mbCEPGCurrentSkillValueHook(skillFn, arguments[0], arguments[1]); };
				window.currentSkillValue.__mbCEPGAdv = true;
			}
			if (typeof window.combatSkillCheck === "function" && !window.combatSkillCheck.__mbCEPGAdv) {
				var checkFn = window.combatSkillCheck;
				window.combatSkillCheck = function () { return mbCEPGResolveCheck(checkFn, this, arguments, arguments[0]); };
				window.combatSkillCheck.__mbCEPGAdv = true;
			}
			return true;
		} catch (e) { return false; }
	}
	function mbCEPGReadingGain(st, V) {
		var mult = 1, bonus = 0;
		if (st.on.omniscient === 1) { mult *= 2; }
		if (mbCEPGInReading(V)) {
			if (st.on.quantum_cram === 1) { mult *= 2; }
			if (st.on.library_unlock === 1 && mbCEPGSubOn("library_unlock", "double", st)) { mult *= 2; }
			if (st.on.omniscient === 1) { bonus += 10; }
		}
		return { mult: mult, bonus: bonus };
	}
	function mbCEPGSkillGainAmount(type, amount, st, V) {
		var n = Number(amount);
		if (!isFinite(n) || n <= 0 || !mbCEPGAdvOn(st)) { return amount; }
		var g = mbCEPGReadingGain(st, V), out = Math.floor(n * g.mult) + g.bonus;
		return out === n ? amount : out;
	}
	function mbCEPGInstallSkillGainHook() {
		try {
			var sc = window.statChange;
			if (!sc || typeof sc.skill !== "function" || sc.skill.__mbCEPGAdv) { return false; }
			var orig = sc.skill;
			sc.skill = function (type, amount) {
				var args = Array.prototype.slice.call(arguments);
				try { args[1] = mbCEPGSkillGainAmount(type, amount, mbCEPGState(), mbCEPGV()); } catch (e) { /* 钩子异常走原值 */ }
				return orig.apply(sc, args);
			};
			sc.skill.__mbCEPGAdv = true;
			return true;
		} catch (e2) { return false; }
	}
	/* v2.6.1 失败回流：临时态缺失/foreign getter/不可配置/异常均计入诊断 enemyHook，便于看出未装。 */
	function mbCEPGEnemyHookFail(reason) { try { mbCEPGDiagHit("enemyHook", { reason: reason }); } catch (eD) {} }
	function mbCEPGInstallEnemyHealthHook() {
		try {
			var T = mbCEPGTemporary();
			if (!T) { mbCEPGEnemyHookFail("no-temp"); return false; }
			var desc = Object.getOwnPropertyDescriptor(T, "enemyhealth");
			if (desc && typeof desc.get === "function") {
				/* 自有 getter 带 __mbCEPGAdv 标记才幂等；第三方 getter 不冒充本模组已装。 */
				if (/** @type {any} */ (desc.get).__mbCEPGAdv === true) { return true; }
				mbCEPGEnemyHookFail("foreign-getter");
				return false;
			}
			if (desc && desc.configurable === false) { mbCEPGEnemyHookFail("locked"); return false; }
			var value = Number(T.enemyhealth) || 0;
			function enemyHealthGetter() { return value; }
			function enemyHealthSetter(next) {
				var n = Number(next);
				try {
					if (n < value && value > 0 && n > 0) {
						var mul = mbCEPGWeaponMul(mbCEPGState());
						if (mul > 1) { n = Math.max(0, Math.floor(value - (value - n) * mul)); }
					}
				} catch (e) { /* 钩子异常走原值 */ }
				value = isFinite(n) ? n : next;
			}
			var advGetter = /** @type {any} */ (enemyHealthGetter);
			advGetter.__mbCEPGAdv = true;
			Object.defineProperty(T, "enemyhealth", {
				configurable: true,
				enumerable: desc ? desc.enumerable : true,
				get: enemyHealthGetter,
				set: enemyHealthSetter
			});
			window.__mbCEPGEnemyHook = true;
			return true;
		} catch (e2) { mbCEPGEnemyHookFail("exception"); return false; }
	}
	function mbCEPGInstallAdvancedHooks() {
		var ok = mbCEPGInstallCheckHooks();
		if (!mbCEPGInstallSkillGainHook()) { ok = false; }
		if (!mbCEPGInstallEnemyHealthHook()) { ok = false; }
		return ok;
	}
	function mbCEPGNpcMap() {
		try {
			if (typeof C !== "undefined" && C && C.npc && typeof C.npc === "object") { return C.npc; }
			if (typeof window !== "undefined" && window.C && window.C.npc && typeof window.C.npc === "object") { return window.C.npc; }
		} catch (e) { /* 无 NPC 容器 */ }
		return null;
	}
	function mbCEPGRewriteCognition(st) {
		var map = mbCEPGNpcMap();
		if (!map) { return; }
		var names = Object.keys(map).filter(function (k) { return map[k] && typeof map[k] === "object"; });
		names.sort(function (a, b) { return (Number(map[a].love) || 0) - (Number(map[b].love) || 0); });
		var limit = (st && mbCEPGSubOn("cognition_rewrite", "all", st)) ? names.length : 5;
		names.slice(0, limit).forEach(function (k) {
			map[k].love = 100;
			map[k].trust = 100;
			map[k].fear = 0;
			map[k].dom = 0;
		});
	}
	function mbCEPGInnerDay(st) {
		st.meta.eternalLevel = Math.min(20, (Number(st.meta.eternalLevel) || 0) + 1);
	}
	function mbCEPGInnerTick(V, st) {
		if (st.on.inner_eternal !== 1) { return; }
		var base = st.meta.eternalBase;
		if (!base) {
			base = {};
			MB_CE_PG_CORE_STATS.forEach(function (p) { base[p] = Number(V[p]) || 0; });
			st.meta.eternalBase = base;
		}
		var lvl = Number(st.meta.eternalLevel) || 0;
		if (!(typeof mbCEQuickStatsOwned === "function" && mbCEQuickStatsOwned(V))) {
			MB_CE_PG_CORE_STATS.forEach(function (p) {
				var target = (Number(base[p]) || 0) + lvl;
				var cap = (typeof mbCEQuickCap === "function") ? mbCEQuickCap(V, p) : 0;
				if (cap > 0 && target > cap) { target = cap; }
				if ((Number(V[p]) || 0) < target) { V[p] = target; }
			});
		}
		if (!st.meta.tfMax) { st.meta.tfMax = {}; }
		["demon", "angel", "fallenangel"].forEach(function (k) {
			var cur = Number(V[k]) || 0, max = Number(st.meta.tfMax[k]) || 0;
			if (cur > max) { st.meta.tfMax[k] = cur; }
			if (cur < max) { V[k] = max; }
		});
	}
	function mbCEPGCharmerSocial(V, st) {
		if (!mbCEPGSubOn("charmer", "social", st)) { return; }
		if (typeof mbCEQuickStatsOwned === "function" && mbCEQuickStatsOwned(V)) { return; }
		V.seductionskill = 1000; V.oralskill = 1000; V.handskill = 1000;
		V.vaginalskill = 1000; V.analskill = 1000; V.feetskill = 1000;
		V.bottomskill = 1000; V.thighskill = 1000; V.chestskill = 1000; V.penileskill = 1000;
		V.allure = Math.max(Number(V.allure) || 0, 10000);
	}
	function mbCEPGCharmerLove(V, st) {
		if (!mbCEPGSubOn("charmer", "love", st)) { return; }
		if (Array.isArray(V.NPCList)) { V.NPCList.forEach(function (n) { if (n && typeof n === "object") { n.love = 100; } }); }
		var map = mbCEPGNpcMap();
		if (map) { Object.keys(map).forEach(function (k) { if (map[k]) { map[k].love = 100; map[k].trust = 100; } }); }
	}
	function mbCEPGCharmerFame(V, st) {
		if (typeof mbCEQuickStatsOwned === "function" && mbCEQuickStatsOwned(V)) { return; }
		if (mbCEPGSubOn("charmer", "fame", st) && V.fame && typeof V.fame === "object") {
			V.fame.good = Math.max(Number(V.fame.good) || 0, 999999);
			Object.keys(V.fame).forEach(function (k) {
				if (k !== "good" && typeof V.fame[k] === "number") { V.fame[k] = 0; }
			});
		}
	}
	function mbCEPGCharmerReport(V, st) {
		if (!mbCEPGSubOn("charmer", "report", st)) { return; }
		mbCEPGZeroCrime(V);
		V.suspicion = 0; V.exposed = 0;
	}
	function mbCEPGCharmerTick(V, st) {
		if (st.on.charmer !== 1) { return; }
		mbCEPGCharmerSocial(V, st);
		mbCEPGCharmerLove(V, st);
		mbCEPGCharmerFame(V, st);
		mbCEPGCharmerReport(V, st);
	}
	function mbCEPGTransformAllowed(st, k) {
		var sub = k === "fallenangel" ? "fallen" : k;
		if (st.on.transform_free === 1 && mbCEPGSubOn("transform_free", sub, st)) { return true; }
		if (st.on.triple_form === 1 && mbCEPGSubOn("triple_form", sub, st)) { return true; }
		return false;
	}
	function mbCEPGTransformTick(V, st) {
		if (st.on.transform_free !== 1 && st.on.triple_form !== 1) { return; }
		if (!st.meta.tfMax) { st.meta.tfMax = {}; }
		["demon", "angel", "fallenangel"].forEach(function (k) {
			var cur = Number(V[k]) || 0, max = Number(st.meta.tfMax[k]) || 0;
			if (cur > max) { st.meta.tfMax[k] = cur; }
			if (cur < max && mbCEPGTransformAllowed(st, k)) { V[k] = max; }
		});
	}
	function mbCEPGDefeatGuardTick(V) {
		V.pain = Math.min(Number(V.pain) || 0, 99);
		V.willpower = Math.max(Number(V.willpower) || 0, 1);
	}
	function mbCEPGInfiniteBodyTick(V, st) {
		if (st.on.infinite_body !== 1) { return; }
		V.tiredness = 0;
		if (!(typeof mbCEQuickStatsOwned === "function" && mbCEQuickStatsOwned(V))) {
			var cap = (typeof mbCEQuickCap === "function") ? mbCEQuickCap(V, "physique") : 20000;
			V.physique = Math.max(Number(V.physique) || 0, cap > 0 ? cap : 20000);
		}
		V.physiquesize = Math.max(Number(V.physiquesize) || 0, 1);
	}
	function mbCEPGDefenseTick(V, st) {
		if (st.on.absolute_defense === 1) { V.pain = 0; V.controlled = 0; }
		if (st.on.defeat_guard === 1 && Number(V.combat) === 1) { mbCEPGDefeatGuardTick(V); }
		mbCEPGInfiniteBodyTick(V, st);
		if (st.on.mind_wall === 1 || st.on.emperor_aegis === 1) { V.stress = 0; V.trauma = 0; V.controlled = 0; }
	}
	function mbCEPGNegativeTick(V, st) {
		if (st.on.undying_father === 1) { V.drugged = 0; V.drunk = 0; V.anxiety = 0; V.delinquency = 0; }
		if (st.on.infinite_items === 1) {
			V.condoms = Math.max(Number(V.condoms) || 0, 9999);
			V.lubeBought = Math.max(Number(V.lubeBought) || 0, 9999);
			V.infinitespray = 1; V.spraymax = Math.max(Number(V.spraymax) || 0, 20); V.spray = V.spraymax;
		}
		if (st.on.library_unlock === 1 || st.on.library_owner === 1) {
			if (!(typeof mbCEQuickStatsOwned === "function" && mbCEQuickStatsOwned(V))) {
				V.science_exam = 1000; V.maths_exam = 1000; V.english_exam = 1000; V.history_exam = 1000;
			}
			V.sciencetrait = 4; V.mathstrait = 4; V.englishtrait = 4; V.historytrait = 4;
		}
	}
	function mbCEPGCombatStatusTick(V, st) {
		if (Number(V.combat) !== 1) { return; }
		if (st.on.killer_instinct === 1) { V.enemyanger = 0; }
		if (st.on.fujin_toy === 1) { V.enemyanger = Math.floor((Number(V.enemyanger) || 0) / 2); }
	}
	function mbCEPGStatusTick(V, st) {
		mbCEPGDefenseTick(V, st);
		mbCEPGNegativeTick(V, st);
		mbCEPGCombatStatusTick(V, st);
		mbCEPGTransformTick(V, st);
	}
	function mbCEPGAdvancedDaily(V, st) {
		var day = mbCEPGToday(V);
		if (st.meta.advDay === day) { return; }
		st.meta.advDay = day;
		st.meta.fateRerollDay = -1;
		if (st.on.fate_chips === 1) { V.mbCE_pg_chips = Math.max(Number(V.mbCE_pg_chips) || 0, 9); }
		if (st.on.cognition_rewrite === 1) { mbCEPGRewriteCognition(st); st.meta.cogDay = day; }
		if (st.on.inner_eternal === 1) { mbCEPGInnerDay(st); }
	}
	function mbCEPGAdvancedTick(V, st) {
		if (!V || !st || !mbCEPGAdvOn(st)) { return; }
		mbCEPGInstallAdvancedHooks();
		mbCEPGAdvancedDaily(V, st);
		mbCEPGTentacleTick(V, st);
		mbCEPGInnerTick(V, st);
		mbCEPGCharmerTick(V, st);
		mbCEPGStatusTick(V, st);
	}
	var MB_CE_PG_ADV_AFTER = {
		arsenal_open: function () { mbCEPGInstallEnemyHealthHook(); },
		quantum_cram: function () { mbCEPGInstallCheckHooks(); mbCEPGInstallSkillGainHook(); },
		blood_rage: function () { mbCEPGInstallEnemyHealthHook(); },
		omniscient: function () { mbCEPGInstallSkillGainHook(); },
		undying_father: function (V) { V.drugged = 0; V.drunk = 0; V.anxiety = 0; V.delinquency = 0; },
		emperor_aegis: function (V) { V.stress = 0; V.trauma = 0; V.controlled = 0; },
		mirror_lord: function (V) { V.mbCE_pg_mirrorLevel = 6; },
		tentacle_king: function (V) { mbCEPGTentacleState(V); },
		mind_wall: function (V) { V.stress = 0; V.trauma = 0; },
		infinite_body: function (V) { V.tiredness = 0; },
		killer_instinct: function () { mbCEPGInstallEnemyHealthHook(); },
		cognition_rewrite: function (V, st) {
			if (st.meta.cognitionInit !== 1) { st.meta.cognitionInit = 1; st.meta.advDay = -1; }
		},
		inner_eternal: function (V, st) {
			if (!st.meta.eternalBase) { st.meta.advDay = -1; mbCEPGInnerTick(V, st); }
		},
		common_sense: function (V) { mbCEPGZeroCrime(V); },
		temple_arms: function () { mbCEPGInstallEnemyHealthHook(); },
		umbrella_mastery: function () { mbCEPGInstallEnemyHealthHook(); },
		tentacle_weapon: function (V) { mbCEPGTentacleState(V); mbCEPGInstallEnemyHealthHook(); },
		wolf_firepower: function (V) { V.spraymax = Math.max(Number(V.spraymax) || 0, 20); mbCEPGInstallEnemyHealthHook(); },
		fujin_toy: function () { mbCEPGInstallEnemyHealthHook(); },
		baseball_bat: function () { mbCEPGInstallEnemyHealthHook(); },
		library_shelter: function (V) { V.tiredness = 0; V.stress = 0; V.trauma = 0; },
		reading_master: function (V) { V.tiredness = 0; },
		fate_chips: function (V) { V.mbCE_pg_chips = Math.max(Number(V.mbCE_pg_chips) || 0, 9); },
		weapon_master: function () { mbCEPGInstallEnemyHealthHook(); },
		triple_form: function (V, st) {
			if (!st.meta.tfMax) { st.meta.tfMax = {}; }
			["demon", "angel", "fallenangel"].forEach(function (k) {
				if (mbCEPGTransformAllowed(st, k)) {
					V[k] = Math.max(Number(V[k]) || 0, Number(st.meta.tfMax[k]) || 0);
				}
			});
		},
		library_owner: function (V) { V.mbCE_pg_libraryOwner = 1; V.sciencetrait = 4; V.mathstrait = 4; V.englishtrait = 4; V.historytrait = 4; },
		stealth: function (V) { V.skulduggery = 1000; mbCEPGZeroCrime(V); },
		absolute_defense: function (V) { V.pain = 0; V.controlled = 0; },
		defeat_guard: function (V) {
			if (Number(V.combat) === 1) { V.pain = Math.min(Number(V.pain) || 0, 99); V.willpower = Math.max(Number(V.willpower) || 0, 1); }
		},
		one_hit: function () { mbCEPGInstallCheckHooks(); },
		all_skills_max: function () { mbCEPGInstallCheckHooks(); },
		transform_free: function (V, st) {
			var tf = { demon: 10, angel: 10, fallenangel: 10 };
			if (!st.meta.tfMax) { st.meta.tfMax = {}; }
			Object.keys(tf).forEach(function (k) {
				var sub = k === "fallenangel" ? "fallen" : k;
				if (mbCEPGSubOn("transform_free", sub, st)) { V[k] = tf[k]; st.meta.tfMax[k] = tf[k]; }
			});
		},
		charmer: function (V) { mbCEPGCharmerTick(V, mbCEPGState()); },
		infinite_items: function (V) { V.infinitespray = 1; V.condoms = Math.max(Number(V.condoms) || 0, 9999); },
		library_unlock: function (V) { V.sciencetrait = 4; V.mathstrait = 4; V.englishtrait = 4; V.historytrait = 4; }
	};
	function mbCEPGAdvancedAfter(entry, V, st) {
		if (!entry || !V || !st || !mbCEPGAdvOn(st)) { return; }
		var h = MB_CE_PG_ADV_AFTER[entry.id];
		if (h) { h(V, st); }
	}
