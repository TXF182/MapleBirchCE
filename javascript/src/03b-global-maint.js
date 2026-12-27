/* 职责：自动维护写入 —— 幂等写 + 首次 before 留痕 + 每日调度（农场·神殿·伊甸·补给·庄园·清洁） */
	/* ============ v2.0.3 回退语义补齐：维护写入统一走「幂等 + 首次 before 留痕」 ============
	   原维护函数是裸写（V[k] = 4 / 100 / 0），写入后无痕迹：玩家看不到自动维护改了什么，也无法撤回。
	   现所有「纯数值覆盖型」维护键统一走 mbCEMaintWrite：
	     - 值已到位则不写（幂等，避免每日调度重复写档）；
	     - 记录 key = maint:<点号路径>，before 保留「首次写入前」状态（undefined 亦记录，回退可删字段）；
	     - mbCEMaintUndo(path) 单键回退，mbCEMaintUndoAll() 全量回退。
	   不接留痕的三类（设计取舍，避免破坏模组状态机）：
	     ① 投喂：扣食材 + 经 wikifier 推进 avery_food_select 状态机；② 农场收获清库存：货已经 tending_give 发出；
	     ③ 战斗终结/恋爱阶段：走各自 dedicated 通道（cheat:* / romance:*）。 */
	function mbCEMaintWrite(path, val) {
		try {
			var V = getV();
			var parts = String(typeof mbCEVanillaPath === "function" ? mbCEVanillaPath(path) : (path || "")).split(".");
			if (!V || !parts.length || !parts[0]) { return false; }
			var cur = V, i;
			for (i = 0; i < parts.length - 1; i++) {
				/* 维护不补壳：宿主（对象）缺失即视为模组未初始化，跳过该键 */
				if (cur[parts[i]] === null || typeof cur[parts[i]] !== "object") { return false; }
				cur = cur[parts[i]];
			}
			var leaf = parts[parts.length - 1];
			if (typeof cur[leaf] !== "number") { return false; }  /* 仅数值型维护键 */
			if (cur[leaf] === val) { return false; }              /* 幂等 */
			var before = cur[leaf];
			var key = "maint:" + path;
			var prev = V.mbCE_wrote && V.mbCE_wrote[key];
			if (prev && "before" in prev) { before = prev.before; }
			cur[leaf] = val;
			if (!V.mbCE_wrote || typeof V.mbCE_wrote !== "object") { V.mbCE_wrote = {}; }
			V.mbCE_wrote[key] = { type: "maint", path: path, before: before, after: val, t: Date.now() };
			mbCEWroteTrim(V);
			return true;
		} catch (e) { return false; }
	}
	function mbCEMaintUndo(path) {
		try {
			var V = getV(), key = "maint:" + path;
			if (!V || !V.mbCE_wrote || !V.mbCE_wrote[key]) { return { ok: false, msg: "无该维护写入留痕" }; }
			var rec = V.mbCE_wrote[key];
			var parts = String(typeof mbCEVanillaPath === "function" ? mbCEVanillaPath(path) : (path || "")).split(".");
			var cur = V, i;
			for (i = 0; i < parts.length - 1; i++) {
				if (cur[parts[i]] === null || typeof cur[parts[i]] !== "object") { return { ok: false, msg: "宿主已被清除，无法回退" }; }
				cur = cur[parts[i]];
			}
			var leaf = parts[parts.length - 1];
			if (rec.before === undefined) { try { delete cur[leaf]; } catch (e) { cur[leaf] = undefined; } }
			else { cur[leaf] = rec.before; }
			try { delete V.mbCE_wrote[key]; } catch (e) { V.mbCE_wrote[key] = undefined; }
			return { ok: true, msg: "已回退 " + path + " 到维护写入前状态" };
		} catch (e) { return { ok: false, msg: "回退异常：" + mbCEErr(e) }; }
	}
	function mbCEMaintUndoAll() {
		try {
			var V = getV(), n = 0;
			if (!V || !V.mbCE_wrote || typeof V.mbCE_wrote !== "object") { return { ok: false, n: 0, msg: "无维护写入留痕" }; }
			Object.keys(V.mbCE_wrote).forEach(function (k) {
				if (k.indexOf("maint:") !== 0) { return; }
				var r = mbCEMaintUndo(k.slice(6));
				if (r.ok) { n += 1; }
			});
			return { ok: n > 0, n: n, msg: n > 0 ? "已回退 " + n + " 项维护写入" : "无维护写入留痕" };
		} catch (e) { return { ok: false, n: 0, msg: "回退异常：" + mbCEErr(e) }; }
	}
	/* ============ v1.8.8：庄园自动维护（学 AutoClean 0.1.5，即时一键 + 每日调度） ============ */
	/* 庄园可用判据对齐原版 hasMansion：$avery_mansion 存在且 fate 非 fallen/kicked（fate 仅火灾结局赋值） */
	function mbCEAveryMansionStop(V) {
		if (V.avery_fate === "fallen" || V.avery_fate === "kicked") { return "fate-locked"; }
		if (!V.avery_mansion || typeof V.avery_mansion !== "object") { return "mansion-missing"; }
		return "";
	}
	function mbCEAveryDeductDish(V, man) {
		var fs = V.foodstuff || {};
		if (man.food && fs[man.food] && fs[man.food].amount > 0) { fs[man.food].amount -= 1; return man.food; }
		var fallbacks = ["steak", "souffle", "linguine"];
		for (var i = 0; i < fallbacks.length; i++) {
			var key = fallbacks[i];
			if (fs[key] && fs[key].amount > 0) { fs[key].amount -= 1; return key; }
		}
		return mbCEAveryBestDish(V);
	}
	function mbCEAveryBestDish(V) {
		var fs = V.foodstuff || {}, sf = getSetup().foodstuff, foods = [];
		if (sf) {
			Object.keys(sf).forEach(function (k) {
				var def = sf[k];
				if (def && def.category === "dish" && def.prop_folder !== "drink" && def.recipe && fs[k] && fs[k].amount > 0) {
					foods.push([k, def.recipe.difficulty]);
				}
			});
			foods.sort(function (a, b) { return (b[1] || 0) - (a[1] || 0); });
		}
		if (foods.length < 1) { return ""; }
		fs[foods[0][0]].amount -= 1;
		return foods[0][0];
	}
	function mbCEAveryRefreshOrder(V, fed) {
		var hadGift = Object.prototype.hasOwnProperty.call(V, "gift");
		var oldGift = V.gift;
		V.gift = fed;
		try {
			if (typeof window !== "undefined" && window.SugarCube && window.SugarCube.Wikifier) {
				new window.SugarCube.Wikifier(null, "<<avery_food_select>>");
			}
		} catch (e) {
		} finally {
			if (hadGift) { V.gift = oldGift; } else { delete V.gift; }
		}
	}
	/* 对齐原版上菜分支：基础三菜“没点到但非重复”不记 dinner_wrong，重复上一餐且非点单才记 */
	function mbCEAveryDinnerWrong(fed, wanted, last) {
		var repeatWrong = last === fed && wanted !== fed;
		if (fed === "souffle" || fed === "linguine" || fed === "steak") { return repeatWrong; }
		return repeatWrong || wanted !== fed;
	}
	function mcFeedAvery() {
		var V = getV();
		/** @type {{fed: string, missed: boolean, skipped?: boolean, skipReason?: string, error?: string}} */
		var r = { fed: "", missed: false };
		try {
			var stop = mbCEAveryMansionStop(V);
			if (stop) { r.skipped = true; r.skipReason = stop; return r; }
			var man = V.avery_mansion;
			if (!man.rage || typeof man.rage !== "object") { man.rage = {}; }
			var wanted = (typeof man.food === "string") ? man.food : "";
			var last = (typeof man.food_last === "string") ? man.food_last : "";
			r.fed = mbCEAveryDeductDish(V, man);
			if (!r.fed) {
				/* 不手动累加 dinner_missed：原版日结会按 dinner_done!==1 自行计数，避免重复惩罚 */
				r.missed = true;
				return r;
			}
			man.rage.dinner_done = 1;
			man.rage.dinner_wrong = mbCEAveryDinnerWrong(r.fed, wanted, last);
			/* 对齐原版：avery_food_select 依赖 $gift 记 food_last，调用后还原临时 $gift */
			mbCEAveryRefreshOrder(V, r.fed);
		} catch (e) { r.error = String(mbCEErr(e)); }
		return r;
	}
	function mcMaintainFarm() {
		var V = getV();
		var r = {
			beasts: 0, aggro: false, harvested: 0, failed: 0,
			guard: false, guardSkill: 0,
			skipReason: "", stockSkipped: "", error: ""
		};
		var f = mbCEFarmRoot(V);
		try {
			if (!f) { r.skipReason = "farm-missing"; return r; }
			if (mbCEIs514()) {
				var tg = f.towerGuard || {};
				r.guard = !!tg.name;
				var gs = Number(tg.skill);
				r.guardSkill = isFinite(gs) ? gs : 0;
			} else {
				r.guard = !!f.tower_guard;
				var gs2 = Number(f.tower_guard_skill);
				r.guardSkill = isFinite(gs2) ? gs2 : 0;
			}
			/* 对齐 AutoClean：塔卫在岗且技能≥1000 才锁四畜 / 清 agro；这是前置门控，不负责训练。 */
			if (r.guard && r.guardSkill >= 1000) {
				var b = mbCEIs514() ? f.animalRespect : f.beasts;
				if (b) {
					if (b.horses !== undefined) { if (b.horses === 30 || mbCEMaintWrite("farm.beasts.horses", 30)) { r.beasts += 1; } }
					if (b.pigs !== undefined) { if (b.pigs === 30 || mbCEMaintWrite("farm.beasts.pigs", 30)) { r.beasts += 1; } }
					if (b.cattle !== undefined) { if (b.cattle === 30 || mbCEMaintWrite("farm.beasts.cattle", 30)) { r.beasts += 1; } }
					if (b.dogs !== undefined) { if (b.dogs === 30 || mbCEMaintWrite("farm.beasts.dogs", 30)) { r.beasts += 1; } }
				}
				if (mbCEFarmStage(V) >= 5 && (mbCEIs514() ? f.remyEncroachment : f.aggro) && mbCEMaintWrite("farm.aggro", 0)) { r.aggro = true; }
			} else {
				r.skipReason = r.guard ? "guard-skill" : "no-guard";
			}

			if (!f.stock) { r.stockSkipped = "stock-missing"; return r; }
			if (V.farmerCanSell) { r.stockSkipped = "farmer-sell"; return r; }
			/* 原版 Farm Stock 的四类产物：truffles→truffle / eggs→chicken_egg /
			   milk→bottle_of_milk / cream→cream。四类都必须真实交付后才清库存；
			   交付失败或未知键时保留原值，宁可下次重试，也不静默丢货。 */
			var STOCK_TO_FOOD = { truffles: "truffle", eggs: "chicken_egg", milk: "bottle_of_milk", cream: "cream" };
			Object.keys(f.stock).forEach(function (k) {
				var v = Number(f.stock[k]);
				if (!(v > 0) || !isFinite(v)) { return; }
				var target = STOCK_TO_FOOD[k];
				if (!target) { r.failed += 1; return; }
				var before = 0;
				if (V.foodstuff && V.foodstuff[target] && typeof V.foodstuff[target].amount === "number") {
					before = V.foodstuff[target].amount;
				}
				var delivered = false;
				try {
					if (typeof window !== "undefined" && window.SugarCube && window.SugarCube.Wikifier) {
						new window.SugarCube.Wikifier(null, "<<tending_give '" + target + "' " + v + ">>");
						var after = (V.foodstuff && V.foodstuff[target]) ? Number(V.foodstuff[target].amount) : NaN;
						if (isFinite(after) && after > before) { delivered = true; }
					}
				} catch (e2) { delivered = false; }
				if (delivered) { f.stock[k] = 0; r.harvested += 1; }
				else { r.failed += 1; }
			});
		} catch (e) { r.error = String(mbCEErr(e)); }
		return r;
	}

	/* ============ v1.8.10 庄园自动维护扩展（学 AutoClean 0.1.5 剩余维护面：神殿/伊甸/补给/打扫）
	   与投喂、农场同属「即时执行原模组每日 0 点的维护逻辑」；全部写原版键，键存在才写，防无效写入。 ============ */
	function mcMaintainTemple() {
		var V = getV();
		var r = { quarters: false, garden: false, quartersReason: "", gardenReason: "", error: "" };
		try {
			/* 对齐 AutoClean 0.1.5 boot.json 补丁原文：
			   if(V.housekeeping >= 1000){V.temple_quarters = 100; }
			   if(V.tending >= 1000){V.temple_garden = 100;}
			   —— 技能是 V 顶层标量（原版实证：V.housekeeping / V.tending 为 0-1000 数字，
			   earnFeat("Majordomo") 判 V.housekeeping>=1000、cheatSection 用 $housekeeping；
			   V.skill 在原版不存在，v1.9.x 曾误写 V.skill.housekeeping → 恒 false → 永远"未达标"） */
			if (V.housekeeping >= 1000) {
				if (typeof V.temple_quarters === "number") { mbCEMaintWrite("temple_quarters", 100); r.quarters = true; }
				else { r.quartersReason = "missing"; }
			} else { r.quartersReason = "skill"; }
			if (V.tending >= 1000) {
				if (typeof V.temple_garden === "number") { mbCEMaintWrite("temple_garden", 100); r.garden = true; }
				else { r.gardenReason = "missing"; }
			} else { r.gardenReason = "skill"; }
		} catch (e) { r.error = String(mbCEErr(e)); }
		return r;
	}
	function mcMaintainEden() {
		var V = getV();
		/** @type {{locked: number, missing: string[], error: string}} */
		var r = { locked: 0, missing: [], error: "" };
		try {
			/* 对齐 AutoClean：伊甸菜地/菇桶/泉水无条件锁 4 */
			["edengarden", "edenshrooms", "edenspring"].forEach(function (k) {
				if (typeof V[k] === "number") { mbCEMaintWrite(k, 4); r.locked += 1; }
				else { r.missing.push(k); }
			});
		} catch (e) { r.error = String(mbCEErr(e)); }
		return r;
	}
	function mcRestockSupplies() {
		var V = getV();
		var r = {
			soap: false, salve: false, wood: false,
			soapReason: "", salveReason: "", woodReason: "", error: ""
		};
		try {
			/* 对齐 AutoClean 0.1.5 boot.json 补丁：
			   if( V.soap != undefined && V.soap < 10 )V.soap = 10;  （不足 10 才补，不压低高值）
			   if( V.salve != undefined && V.salve < 10 )V.salve = 10;
			   if(V.bird.upgrades !=undefined && V.bird.upgrades.firepit >= 3 && V.bird.materials.wood < 10 )V.bird.materials.wood = 10;
			   —— 鹰塔木材需火坑升级≥3 且不足 10 才补 */
			if (typeof V.soap !== "number") { r.soapReason = "missing"; }
			else if (V.soap >= 10) { r.soapReason = "full"; }
			else { mbCEMaintWrite("soap", 10); r.soap = true; }
			if (typeof V.salve !== "number") { r.salveReason = "missing"; }
			else if (V.salve >= 10) { r.salveReason = "full"; }
			else { mbCEMaintWrite("salve", 10); r.salve = true; }
			if (!V.bird || !V.bird.upgrades) { r.woodReason = "missing"; }
			else if (!(V.bird.upgrades.firepit >= 3)) { r.woodReason = "firepit"; }
			else if (!V.bird.materials || typeof V.bird.materials.wood !== "number") { r.woodReason = "missing"; }
			else if (V.bird.materials.wood >= 10) { r.woodReason = "full"; }
			else { mbCEMaintWrite("bird.materials.wood", 10); r.wood = true; }
		} catch (e) { r.error = String(mbCEErr(e)); }
		return r;
	}
	function mcCleanMansion() {
		var V = getV();
		/** @type {{rooms: number, days: boolean, skipped?: boolean, skipReason?: string, missing?: boolean, error: string}} */
		var r = { rooms: 0, days: false, error: "" };
		try {
			/* 对齐原版 hasMansion：fate 非 fallen/kicked 且 $avery_mansion 存在；房间计数原版初始化全 0 */
			if (V.avery_fate === "fallen" || V.avery_fate === "kicked") {
				r.skipped = true;
				r.skipReason = "fate-locked";
				return r;
			}
			var man = V.avery_mansion;
			if (man && typeof man === "object") {
				["pool", "kitchen", "lounge", "display", "bedroom", "bathroom", "dining", "garden", "study", "garage"].forEach(function (k) {
					if (typeof man[k] === "number") { mbCEMaintWrite("avery_mansion." + k, 0); r.rooms += 1; }
				});
				if (typeof man.days_absent === "number") { mbCEMaintWrite("avery_mansion.days_absent", 0); r.days = true; }
			} else { r.missing = true; }
		} catch (e) { r.error = String(mbCEErr(e)); }
		return r;
	}


	/* ============ 每日全自动调度（AutoClean 模式）：按 Time.days 逐项日锚，配置存 localStorage，不写存档 ============ */
	var AUTO_MAINTAIN_ITEMS = [
		{ key: "feed", name: "自动投喂艾弗里", run: function () { return mcFeedAvery(); } },
		{ key: "farm", name: "自动农场维护", run: function () { return mcMaintainFarm(); } },
		{ key: "temple", name: "自动神殿维护", run: function () { return mcMaintainTemple(); } },
		{ key: "eden", name: "自动伊甸维护", run: function () { return mcMaintainEden(); } },
		{ key: "restock", name: "自动补给", run: function () { return mcRestockSupplies(); } },
		{ key: "clean", name: "自动庄园打扫", run: function () { return mcCleanMansion(); } }
	];
	/* v2.2.1 自动维护项逐项过滤（抽 helper 压 mcAutoState 复杂度）：
	   只认 true/1（布尔化 true），false/0/其他类型一律丢弃——此前整对象赋值，一个外源脏键污染全组。 */
	function mcAutoCleanItems(items) {
		var out = {};
		try {
			if (!items || typeof items !== "object") { return out; }
			var ks = Object.keys(items);
			for (var i = 0; i < ks.length; i++) {
				var v = items[ks[i]];
				if (v === true || v === 1) { out[ks[i]] = true; }
			}
		} catch (e) { /* 脏对象 → 空组 */ }
		return out;
	}
	function mcAutoCleanDays(days) {
		var out = {};
		if (days && typeof days === "object") {
			Object.keys(days).forEach(function (k) {
				if (typeof days[k] === "number" && isFinite(days[k])) { out[k] = days[k]; }
			});
		}
		return out;
	}
	function mcAutoState() {
		var st = { items: {}, lastDay: -1, days: {} };
		try {
			if (typeof localStorage !== "undefined") {
				var raw = localStorage.getItem("mbCE_auto");
				if (raw) {
					var p = JSON.parse(raw);
					if (p && typeof p === "object") {
						st.items = mcAutoCleanItems(p.items);
						/* v2.2.1 lastDay 有限数校验：NaN/Infinity/脏串一律回落 -1（此前 typeof number 放过 NaN） */
						if (typeof p.lastDay === "number" && isFinite(p.lastDay)) { st.lastDay = p.lastDay; }
						if (p.days) { st.days = mcAutoCleanDays(p.days); }
						else if (st.lastDay >= 0) { Object.keys(st.items).forEach(function (k) { st.days[k] = st.lastDay; }); }
					}
				}
			}
		} catch (e) { /* 本地配置缺失或解析失败 → 返回已累积的默认状态（自动维护回落为关闭） */ }
		return st;
	}
	function mcAutoSave(st) {
		try {
			if (typeof localStorage !== "undefined") { localStorage.setItem("mbCE_auto", JSON.stringify(st)); }
		} catch (e) { /* 存储不可用（隐私模式/配额满）→ 配置不持久化，本次会话内仍生效 */ }
	}
	function mcAutoIsOn(key) {
		return !!mcAutoState().items[key];
	}
	function mcAutoSet(key, on) {
		var st = mcAutoState();
		if (on) {
			st.items[key] = true;
		} else {
			delete st.items[key];
			delete st.days[key];
		}
		mcAutoSave(st);
		return st;
	}
	/* 执行成功后显式记当日（UI 开启即时执行时调用）；只记该项，不吞同日其它开启项；跳过/失败不调用 */
	function mcAutoMarkDay(key) {
		var st = mcAutoState();
		if (typeof Time !== "undefined" && Time && typeof Time.days === "number" && Time.days >= 0) {
			if (key) { st.days[key] = Time.days; }
			else { Object.keys(st.items).forEach(function (k) { st.days[k] = Time.days; }); }
			st.lastDay = Time.days;
		}
		mcAutoSave(st);
		return st;
	}
	function mcAutoRunOnce(key) {
		for (var i = 0; i < AUTO_MAINTAIN_ITEMS.length; i += 1) {
			if (AUTO_MAINTAIN_ITEMS[i].key === key) { return AUTO_MAINTAIN_ITEMS[i].run(); }
		}
		return { error: "未知维护项 " + key };
	}
	function mcAutoMaintainTick() {
		try {
			var st = mcAutoState();
			var any = false, k;
			for (k in st.items) { if (st.items[k]) { any = true; break; } }
			if (!any) { return { day: null, ran: 0 }; }
			var days = (typeof Time !== "undefined" && Time && typeof Time.days === "number") ? Time.days : -1;
			if (days < 0) { return { day: days, ran: 0 }; }
			var ran = 0;
			AUTO_MAINTAIN_ITEMS.forEach(function (it) {
				if (!st.items[it.key] || st.days[it.key] === days) { return; }
				try { it.run(); ran += 1; st.days[it.key] = days; } catch (e) {}
			});
			if (ran > 0) { st.lastDay = days; mcAutoSave(st); }
			return { day: days, ran: ran };
		} catch (e) { return { error: String(mbCEErr(e)) }; }
	}

