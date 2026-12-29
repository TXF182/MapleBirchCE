/* 职责：衣装页三操作（获得 / 解锁 / 去除）——全部走实例级写入，不碰 setup.clothes 模板。
   口径（用户 2026-11-30 拍板）：
   - 获得 = 把模板副本放进衣柜，不直接穿；
   - 解锁 = 只把当前穿着实例 / 衣柜副本的 cursed 置 0，保留颜色、耐久、origin、type；
   - 去除 = 脱下并放回衣柜，不销毁；清该槽必需的解绑状态，来源状态默认不动，页内开关另开。
   统一留痕 type=outfit，回退处理器在 08c-undo-center-handlers.js。 */

	/**
	 * 三操作统一返回形态；批量结果在此基础上补 failed/changed。
	 * @typedef {Object} MbCEOutfitResult
	 * @property {boolean} ok
	 * @property {string} message
	 * @property {number} [added]
	 * @property {number} [unlocked]
	 * @property {number} [removed]
	 * @property {number} [skipped]
	 * @property {number} [wardrobeAdded]
	 * @property {number} [failed]
	 * @property {number} [changed]
	 * @property {boolean} [cleanSource]
	 * @property {boolean} [cancelled]
	 */

	/**
	 * 回退快照：槽位穿着/衣柜副本、根标志；来源状态开启时才补 punishments。
	 * @typedef {Object} MbCEOutfitBefore
	 * @property {Record<string, any>} worn
	 * @property {Record<string, any>} wardrobe
	 * @property {Record<string, any>} flags
	 * @property {Record<string, any>} flagHads
	 * @property {any} [punishments]
	 */

	function mbCEOutfitSetup() { try { return getSetup(); } catch (e) { return null; } }
	function mbCEOutfitWardrobe(V) {
		try {
			if (V && V.wardrobe && typeof V.wardrobe === "object") { return V.wardrobe; }
			return mbCEYanlingWardrobePick(V);
		} catch (e) { return null; }
	}
	/* 精确查找：slot + variable + name；同槽同名不同 variable（gag / gagfetish）不会串。
	   优先原版项（无 modder），只有模组覆盖时退回模组项，避免把第三方改版当成原版。 */
	function mbCEOutfitFind(entry) {
		var s = mbCEOutfitSetup();
		if (!s || !s.clothes || !entry) { return null; }
		var arr = s.clothes[entry.slot];
		if (!Array.isArray(arr)) { return null; }
		var fallback = null;
		for (var i = 0; i < arr.length; i++) {
			var it = arr[i];
			if (!it || !mbCEOutfitMatch(it, entry)) { continue; }
			if (!it.modder) { return it; }
			if (!fallback) { fallback = it; }
		}
		return fallback;
	}
	function mbCEOutfitMatch(item, entry) {
		if (!item || !entry || item.name !== entry.name) { return false; }
		if (entry.variable && item.variable && item.variable !== entry.variable) { return false; }
		return true;
	}
	function mbCEOutfitWornMatches(V, view) {
		var out = [];
		if (!V || !V.worn) { return out; }
		mbCEOutfitViewEntries(view).forEach(function (entry) {
			var it = V.worn[entry.slot];
			if (mbCEOutfitMatch(it, entry)) { out.push({ entry: entry, item: it, slot: entry.slot }); }
		});
		return out;
	}
	function mbCEOutfitWardrobeMatches(w, view) {
		var out = [];
		if (!w || typeof w !== "object") { return out; }
		mbCEOutfitViewEntries(view).forEach(function (entry) {
			var arr = w[entry.slot];
			if (!Array.isArray(arr)) { return; }
			for (var i = 0; i < arr.length; i++) {
				if (mbCEOutfitMatch(arr[i], entry)) { out.push({ entry: entry, item: arr[i], slot: entry.slot, index: i }); }
			}
		});
		return out;
	}
	function mbCEOutfitStatus(viewId) {
		var view = MB_CE_OUTFIT_VIEW_MAP[viewId];
		var V = getV();
		if (!view || !V) { return null; }
		var worn = mbCEOutfitWornMatches(V, view);
		var wm = mbCEOutfitWardrobeMatches(mbCEOutfitWardrobe(V), view);
		var cursed = worn.filter(function (x) { return x.item && x.item.cursed; }).length;
		return { worn: worn.length, wardrobe: wm.length, owned: worn.length + wm.length, cursedWorn: cursed };
	}
	function mbCEOutfitViewById(viewId) {
		return MB_CE_OUTFIT_VIEW_MAP[viewId] || null;
	}
	function mbCEOutfitGroupViews(groupId) {
		return MB_CE_OUTFIT_VIEWS.filter(function (v) { return !groupId || v.group === groupId; });
	}
	function mbCEOutfitState() {
		var V = getV();
		if (!V) { return null; }
		if (!V.mbCE_outfit || typeof V.mbCE_outfit !== "object") { V.mbCE_outfit = { cleanSource: false }; }
		V.mbCE_outfit.cleanSource = V.mbCE_outfit.cleanSource === true;
		return V.mbCE_outfit;
	}
	function mbCEOutfitSetCleanSource(on) {
		var st = mbCEOutfitState();
		if (!st) { return { ok: false, cleanSource: false, message: "存档变量不可用" }; }
		st.cleanSource = !!on;
		return { ok: true, cleanSource: st.cleanSource, message: st.cleanSource ? "去除时连来源状态一起清（监狱惩罚 / 寄生虫 / 精神病院再拘束）" : "去除时只脱衣服，不碰来源状态" };
	}
	function mbCEOutfitTrace(op, viewId, before) {
		try {
			var V = getV();
			if (!V) { return; }
			if (!V.mbCE_wrote || typeof V.mbCE_wrote !== "object") { V.mbCE_wrote = {}; }
			/* after = 写入后快照：回退时比对当前值是否同源，被后续操作改动过的槽位拒绝覆盖。 */
			V.mbCE_wrote["outfit:" + op + ":" + viewId] = {
				type: "outfit", modId: "vanilla", op: op, viewId: viewId,
				path: "outfit:" + viewId, before: before, after: mbCEOutfitAfterSnapshot(V, before), t: Date.now()
			};
		} catch (e) { /* 留痕失败不影响写入 */ }
	}
	function mbCEOutfitDeep(v) { return mbCEYanlingDeep(v); }
	/** @returns {MbCEOutfitBefore} */
	function mbCEOutfitBeforeSlots(V, slots, w) {
		var before = { worn: {}, wardrobe: {}, flags: {}, flagHads: {} };
		slots.forEach(function (slot) {
			if (before.worn[slot] === undefined) { before.worn[slot] = mbCEOutfitDeep(V.worn[slot]); }
			if (w && Array.isArray(w[slot]) && before.wardrobe[slot] === undefined) {
				before.wardrobe[slot] = mbCEOutfitDeep(w[slot]);
			}
		});
		return before;
	}
	function mbCEOutfitSnapFlags(V, before, keys) {
		keys.forEach(function (k) {
			if (Object.prototype.hasOwnProperty.call(before.flags, k)) { return; }
			before.flagHads[k] = Object.prototype.hasOwnProperty.call(V, k);
			try { before.flags[k] = mbCEOutfitDeep(V[k]); } catch (e) { before.flags[k] = V[k]; }
		});
	}
	function mbCEOutfitPunishments(V, removeNames) {
		var arr = V && V.prison && V.prison.active_punishments;
		if (!Array.isArray(arr)) { return; }
		for (var i = arr.length - 1; i >= 0; i--) {
			if (removeNames.indexOf(String(arr[i])) !== -1) { arr.splice(i, 1); }
		}
	}
	function mbCEOutfitSlots(items) {
		var out = [];
		items.forEach(function (x) { if (x && out.indexOf(x.slot) === -1) { out.push(x.slot); } });
		return out;
	}
	/* 三操作共用的环境闸门：一次取齐 view / V / w，缺一即拒绝，避免各操作重复堆判断。 */
	function mbCEOutfitReady(viewId) {
		var view = mbCEOutfitViewById(viewId);
		if (!view) { return { error: "未知衣装项：" + viewId }; }
		var V = getV(), s = mbCEOutfitSetup();
		if (!V || !V.worn) { return { error: "存档变量不可用" }; }
		if (!s || !s.clothes) { return { error: "服装表不可用（setup.clothes 未初始化）" }; }
		var w = mbCEOutfitWardrobe(V);
		if (!w || typeof w !== "object") { return { error: "衣柜对象不可用（$wardrobe 未初始化）" }; }
		return { view: view, V: V, w: w };
	}
	/* 获得预检：跳过已穿着/已在柜/原版跳过名单；容量与模板缺失按失败返回。 */
	function mbCEOutfitAcquireCheck(V, w, entry, used) {
		if (mbCEYanlingWardrobeSkip(entry.name)) { return { fail: "「" + entry.name + "」在原版入柜跳过名单里，无法放入衣柜" }; }
		if (mbCEOutfitMatch(V.worn[entry.slot], entry)) { return { skip: true }; }
		var arr = mbCEYanlingWardrobeSlot(w, entry.slot);
		if (!arr) { return { fail: "衣柜槽不可用：" + entry.slot }; }
		if (mbCEOutfitWardrobeMatches(w, { members: [entry.id] }).length) { return { skip: true }; }
		var src = mbCEOutfitFind(entry);
		if (!src) { return { fail: "服装表缺少「" + entry.zh + "」（" + entry.slot + "/" + entry.name + "）" }; }
		var cap = typeof w.space === "number" ? w.space : 0;
		var n = used[entry.slot] || 0;
		if (cap > 0 && arr.length + n >= cap) { return { fail: "衣柜 " + entry.slot + " 槽已满（上限 " + w.space + "），未放入" }; }
		used[entry.slot] = n + 1;
		return { plan: { entry: entry, src: src, arr: arr } };
	}

	/* 获得：全部成员先做可写预检，再一次性入柜；重复项跳过，不产生重影。 */
	/** @returns {MbCEOutfitResult} */
	function mbCEOutfitAcquire(viewId) {
		try {
			var c = mbCEOutfitReady(viewId);
			if (c.error) { return { ok: false, message: c.error }; }
			var view = c.view, V = c.V, w = c.w;
			var planned = [], skipped = 0, failed = 0, failMsg = "", used = {};
			mbCEOutfitViewEntries(view).forEach(function (entry) {
				var r = mbCEOutfitAcquireCheck(V, w, entry, used);
				if (r.fail) { failed++; failMsg = r.fail; return; }
				if (r.skip) { skipped++; return; }
				planned.push(r.plan);
			});
			if (failed) { return { ok: false, added: 0, skipped: skipped, failed: failed, message: failMsg }; }
			if (!planned.length) { return { ok: true, added: 0, skipped: skipped, failed: 0, message: "已全部拥有，无需重复获得" }; }
			var before = mbCEOutfitBeforeSlots(V, mbCEOutfitSlots(planned.map(function (p) { return p.entry; })), w);
			planned.forEach(function (p) {
				/* 模板副本入柜；cursed 保留，玩家可再用「解锁」把副本改成可自由穿脱 */
				p.arr.push(mbCEOutfitDeep(p.src));
			});
			mbCEOutfitTrace("add", view.id, before);
			return { ok: true, added: planned.length, skipped: skipped, failed: 0, message: "已获得 " + view.zh + " " + planned.length + " 件 → 衣柜（未直接穿）" };
		} catch (e) {
			return { ok: false, message: "获得异常：" + (typeof mbCEErr === "function" ? mbCEErr(e) : String(e)) };
		}
	}

	/* 解锁：优先当前穿着实例；没穿时解锁衣柜副本。二者都只改实例 cursed，模板恒不动。 */
	/** @returns {MbCEOutfitResult} */
	function mbCEOutfitUnlock(viewId) {
		try {
			var view = mbCEOutfitViewById(viewId);
			if (!view) { return { ok: false, message: "未知衣装项：" + viewId }; }
			var V = getV();
			if (!V || !V.worn) { return { ok: false, message: "存档变量不可用" }; }
			var w = mbCEOutfitWardrobe(V);
			var worn = mbCEOutfitWornMatches(V, view);
			var wm = mbCEOutfitWardrobeMatches(w, view);
			if (!worn.length && !wm.length) { return { ok: false, unlocked: 0, message: "未拥有「" + view.zh + "」：先获得或穿上再解锁" }; }
			var slots = [];
			worn.forEach(function (x) { if (slots.indexOf(x.slot) === -1) { slots.push(x.slot); } });
			wm.forEach(function (x) { if (slots.indexOf(x.slot) === -1) { slots.push(x.slot); } });
			var before = mbCEOutfitBeforeSlots(V, slots, w);
			var unlocked = 0;
			worn.forEach(function (x) {
				if (x.item && x.item.cursed) { x.item.cursed = 0; unlocked++; }
			});
			wm.forEach(function (x) {
				if (x.item && x.item.cursed) { x.item.cursed = 0; unlocked++; }
			});
			if (unlocked) { mbCEOutfitTrace("unlock", view.id, before); }
			return { ok: true, unlocked: unlocked, message: unlocked ? ("已解锁 " + view.zh + " " + unlocked + " 个实例（模板未改）") : ("「" + view.zh + "」已经是解锁状态") };
		} catch (e) {
			return { ok: false, message: "解锁异常：" + (typeof mbCEErr === "function" ? mbCEErr(e) : String(e)) };
		}
	}

	/* 去除：先预检衣柜容量与 naked 模板，全部可写才动手；默认只脱并放回衣柜。 */
	function mbCEOutfitCleanSourceOn(V, opts) {
		if (opts.cleanSource === true) { return true; }
		if (opts.cleanSource === false) { return false; }
		return !!(V.mbCE_outfit && V.mbCE_outfit.cleanSource === true);
	}
	function mbCEOutfitRemoveConfirm(view, opts) {
		if (!mbCEOutfitViewSpecial(view) || opts.skipConfirm) { return { ok: true, message: "" }; }
		if (typeof window === "undefined" || typeof window.confirm !== "function") {
			return { ok: false, message: "特殊件需要二次确认，当前环境不支持 confirm，已取消" };
		}
		var tip = "「" + view.zh + "」属于特殊束缚件。\n\n确认去除？默认只脱并放回衣柜，不销毁；来源状态（监狱惩罚 / 寄生虫 / 精神病院再拘束）按「来源状态」开关处理。";
		if (!window.confirm(tip)) { return { ok: false, cancelled: true, removed: 0, message: "已取消去除「" + view.zh + "」" }; }
		return { ok: true, message: "" };
	}
	function mbCEOutfitRemovePrecheck(w, worn) {
		var naked = {}, used = {};
		for (var i = 0; i < worn.length; i++) {
			var x = worn[i];
			var arr = mbCEYanlingWardrobeSlot(w, x.slot);
			if (!arr) { return { ok: false, message: "衣柜槽不可用：" + x.slot }; }
			if (mbCEYanlingWardrobeSkip(x.entry.name)) { return { ok: false, message: "「" + x.entry.name + "」在原版入柜跳过名单里，无法安全放回" }; }
			var cap = typeof w.space === "number" ? w.space : 0;
			var n = used[x.slot] || 0;
			if (cap > 0 && arr.length + n >= cap) { return { ok: false, message: "衣柜 " + x.slot + " 槽已满（上限 " + w.space + "），未去除" }; }
			used[x.slot] = n + 1;
			var nk = mbCEYanlingNakedItem(x.slot);
			if (!nk) { return { ok: false, message: "服装表缺少 " + x.slot + " 槽 naked 模板，未去除" }; }
			naked[x.slot] = nk;
		}
		return { ok: true, naked: naked };
	}
	function mbCEOutfitSnapPunishments(V, before, clean) {
		if (!clean || !V.prison || !Array.isArray(V.prison.active_punishments)) { return; }
		before.punishments = mbCEOutfitDeep(V.prison.active_punishments);
	}
	function mbCEOutfitRemoveFlags(V, w, view, worn, clean) {
		var flagKeys = [];
		var hasFeet = worn.some(function (x) { return x.slot === "feet"; });
		var hasSJ = view.members.indexOf("upper_straightjacket") !== -1 || view.members.indexOf("lower_straightjacket") !== -1;
		if (hasFeet) { flagKeys.push("leftleg", "rightleg", "feetuse"); }
		if (hasSJ) { flagKeys.push("leftarm", "rightarm", "leftboundcarry", "rightboundcarry", "head"); }
		if (clean && view.id === "gen_parasite") { flagKeys.push("vaginalchastityparasite", "penilechastityparasite", "analchastityparasite"); }
		if (clean && hasSJ) { flagKeys.push("asylumbound"); }
		var before = mbCEOutfitBeforeSlots(V, mbCEOutfitSlots(worn), w);
		mbCEOutfitSnapFlags(V, before, flagKeys);
		mbCEOutfitSnapPunishments(V, before, clean);
		return { before: before, hasFeet: hasFeet, hasSJ: hasSJ };
	}
	function mbCEOutfitRemoveApply(V, w, worn, naked, hasFeet, hasSJ) {
		for (var i = 0; i < worn.length; i++) {
			var x = worn[i];
			mbCEYanlingWardrobeSlot(w, x.slot).push(mbCEOutfitDeep(x.item));
			V.worn[x.slot] = naked[x.slot];
		}
		if (hasFeet) { V.leftleg = 0; V.rightleg = 0; V.feetuse = 0; }
		if (hasSJ) {
			V.leftarm = 0; V.rightarm = 0; V.leftboundcarry = 0; V.rightboundcarry = 0;
			if (V.head === "bound") { V.head = 0; }
		}
	}
	function mbCEOutfitPunishmentNames(view) {
		var names = [];
		if (view.group === "neck" && /free use/.test(view.en)) { names.push("free use"); }
		if (view.id === "face_gag" || view.id === "face_gag_blindfold") { names.push("gag"); }
		if (view.id === "face_blindfold" || view.id === "face_gag_blindfold") { names.push("blindfold"); }
		if (view.id === "feet_ball_chain") { names.push("cuffs"); }
		return names;
	}
	function mbCEOutfitRemoveSource(V, view, clean, hasSJ) {
		if (!clean) { return; }
		if (view.id === "gen_parasite") { V.vaginalchastityparasite = 0; V.penilechastityparasite = 0; V.analchastityparasite = 0; }
		if (hasSJ) { V.asylumbound = 0; }
		var names = mbCEOutfitPunishmentNames(view);
		if (names.length) { mbCEOutfitPunishments(V, names); }
	}
	/** @returns {MbCEOutfitResult} */
	function mbCEOutfitRemove(viewId, opts) {
		opts = opts || {};
		try {
			var c = mbCEOutfitReady(viewId);
			if (c.error) { return { ok: false, message: c.error }; }
			var view = c.view, V = c.V, w = c.w;
			var worn = mbCEOutfitWornMatches(V, view);
			if (!worn.length) { return { ok: false, removed: 0, message: "未穿着「" + view.zh + "」，无物可去" }; }
			var cf = mbCEOutfitRemoveConfirm(view, opts);
			if (!cf.ok) { return cf; }
			var pre = mbCEOutfitRemovePrecheck(w, worn);
			if (!pre.ok) { return { ok: false, removed: 0, message: pre.message || "去除预检失败" }; }
			var clean = mbCEOutfitCleanSourceOn(V, opts);
			var f = mbCEOutfitRemoveFlags(V, w, view, worn, clean);
			mbCEOutfitRemoveApply(V, w, worn, pre.naked, f.hasFeet, f.hasSJ);
			mbCEOutfitRemoveSource(V, view, clean, f.hasSJ);
			mbCEOutfitTrace("remove", view.id, f.before);
			return {
				ok: true, removed: worn.length, wardrobeAdded: worn.length, cleanSource: !!clean,
				message: "已去除 " + view.zh + " " + worn.length + " 件 → 放回衣柜" + (clean ? "；来源状态已按开关清理" : "；来源状态未动")
			};
		} catch (e) {
			return { ok: false, message: "去除异常：" + (typeof mbCEErr === "function" ? mbCEErr(e) : String(e)) };
		}
	}

	/* 批量：组内逐项执行；remove 有特殊件时只弹一次确认，避免 25 次弹窗。 */
	function mbCEOutfitNum(v) { return typeof v === "number" ? v : 0; }
	function mbCEOutfitBatchConfirm(op, views, opts) {
		if (op !== "remove" || opts.skipConfirm) { return { ok: true, message: "" }; }
		var specials = views.filter(function (v) { return mbCEOutfitViewSpecial(v) && mbCEOutfitWornMatches(getV(), v).length; });
		if (!specials.length) { return { ok: true, message: "" }; }
		if (typeof window === "undefined" || typeof window.confirm !== "function") { return { ok: false, message: "特殊件需要二次确认，当前环境不支持 confirm" }; }
		var names = specials.map(function (v) { return v.zh; }).join("、");
		if (!window.confirm("本组包含特殊件：" + names + "。\n\n确认全部去除？默认只脱并放回衣柜，来源状态按「来源状态」开关处理。")) {
			return { ok: false, cancelled: true, message: "已取消批量去除" };
		}
		return { ok: true, message: "" };
	}
	function mbCEOutfitBatchOne(op, view, opts) {
		if (op === "add") { return mbCEOutfitAcquire(view.id); }
		if (op === "unlock") { return mbCEOutfitUnlock(view.id); }
		return mbCEOutfitRemove(view.id, { skipConfirm: true, cleanSource: opts.cleanSource });
	}
	function mbCEOutfitBatchAccumulate(acc, view, r) {
		if (!r.ok) {
			acc.failed++;
			if (acc.msgs.length < 2) { acc.msgs.push(view.zh + "：" + r.message); }
			return;
		}
		acc.changed++;
		acc.added += mbCEOutfitNum(r.added);
		acc.unlocked += mbCEOutfitNum(r.unlocked);
		acc.removed += mbCEOutfitNum(r.removed);
		acc.skipped += mbCEOutfitNum(r.skipped);
	}
	function mbCEOutfitBatchMessage(op, acc) {
		var label = op === "add" ? "获得" : (op === "unlock" ? "解锁" : "去除");
		var detail;
		if (op === "add") { detail = "新增 " + acc.added + " / 跳过 " + acc.skipped; }
		else if (op === "unlock") { detail = "解锁 " + acc.unlocked; }
		else { detail = "去除 " + acc.removed; }
		var tail = acc.failed ? ("；失败 " + acc.failed + " 项（" + acc.msgs.join("；") + "）") : "";
		return "批量" + label + "完成：" + detail + tail;
	}
	/** @returns {MbCEOutfitResult} */
	function mbCEOutfitBatch(op, groupId, opts) {
		opts = opts || {};
		try {
			var views = mbCEOutfitGroupViews(groupId);
			if (!views.length) { return { ok: false, message: "未知分组：" + groupId }; }
			var cf = mbCEOutfitBatchConfirm(op, views, opts);
			if (!cf.ok) { return cf; }
			var acc = { added: 0, unlocked: 0, removed: 0, skipped: 0, failed: 0, changed: 0, msgs: [] };
			views.forEach(function (v) { mbCEOutfitBatchAccumulate(acc, v, mbCEOutfitBatchOne(op, v, opts)); });
			var ok = acc.failed === 0 && (acc.changed > 0 || op !== "remove");
			return {
				ok: ok, added: acc.added, unlocked: acc.unlocked, removed: acc.removed,
				skipped: acc.skipped, failed: acc.failed, changed: acc.changed,
				message: mbCEOutfitBatchMessage(op, acc)
			};
		} catch (e) {
			return { ok: false, message: "批量操作异常：" + (typeof mbCEErr === "function" ? mbCEErr(e) : String(e)) };
		}
	}
