/* 职责：统一回退中心的单条回退分发器（08c-undo-center 的处理器段）。
   v2.2.4 结构治理：拆分自 08c-undo-center.js 的 mbCEUndoOne（原圈复杂度 102 / 130 行，一处承担
   12 类留痕的分发）。现按留痕 type 拆成独立处理器（签名按需取 key / rec / V，统一返回结果对象），
   由 mbCEUndoOne 只做「取留痕 → 审阅拦截（mbCEUndoBlocked）→ 查处理器 → 异常兜底」四件事。
   vcore 家族（vcore / vcore-econ / vcore-bird / vcore-leighton）经 mbCEUndoIsVcoreType 统一归到 vcore 处理器。 */

/* 锁定路径的中文显示名（07f-lock 提供 mbCELockLabel；缺失时退回原始路径） */
function mbCEUndoLockName(path) {
	return (typeof mbCELockLabel === "function") ? mbCELockLabel(path) : path;
}
/* 该路径当前是否处于锁定（只读查询，异常一律按未锁定处理） */
function mbCEUndoLockPresent(path) {
	try {
		if (path && typeof mbCELockHas === "function") { return !!mbCELockHas(path); }
	} catch (e) { /* 查询失败按未锁定，回退继续（锁定可能在 tick 之间已自行消失） */ }
	return false;
}
/* 解除锁定：未锁定视为已解除；已锁定则调用 remove 并取 ok */
function mbCEUndoLockRelease(path, hadLock) {
	if (!hadLock) { return true; }
	try {
		if (typeof mbCELockRemove === "function") {
			var lr = /** @type {any} */ (mbCELockRemove(path));
			return !!(lr && lr.ok);
		}
	} catch (e) { /* 解除异常按未解除，返回 false 让上层提示「仍锁着」 */ }
	return false;
}
/* 还原 before 快照；before 缺省视为无需还原（仍算成功） */
function mbCEUndoRestoreBefore(V, path, before) {
	if (before === undefined) { return true; }
	try { setPathVal(V, path, before); return true; } catch (e) { return false; }
}
/* 删留痕（失败静默：留痕残留最多让玩家再点一次，不影响「值已还原」的事实） */
function mbCEUndoDropRecord(V, key) {
	try { delete V.mbCE_wrote[key]; } catch (e) { /* 留痕删除失败静默 */ }
}

/* cheat：作弊项写入。P2（玩家图 7「回退无效且仍显示已锁定」）：留痕里就带 rec.path，
   回退必须连带解除该路径的锁定 —— 否则 07f-lock 的 1s tick 立刻把值写回，
   留痕没了、值还锁着，玩家再点回退只会看到「没有留痕」。分组回退 / 全部回退都走本函数，同口生效。 */
function mbCEUndoCheat(key, rec) {
	var parts = mbCEUndoCheatKeyParts(key);
	var r1 = /** @type {any} */ (undoCheatModValue(parts.modId, parts.itemKey));
	var lockPath = String(rec.path || "");
	var lockedNow = mbCEUndoLockPresent(lockPath);
	var lockOff = mbCEUndoLockRelease(lockPath, lockedNow);
	return mbCEUndoCheatResult(r1, lockPath, lockedNow, lockOff);
}

/* 作弊留痕 key 拆段：cheat:<modId>:<itemKey>（无冒号时整段即 modId、itemKey 空） */
function mbCEUndoCheatKeyParts(key) {
	var rest = key.indexOf("cheat:") === 0 ? key.slice(6) : key;
	var sep = rest.indexOf(":");
	if (sep === -1) { return { modId: rest, itemKey: "" }; }
	return { modId: rest.slice(0, sep), itemKey: rest.slice(sep + 1) };
}

/* 作弊回退结果：成功时若同步解除锁定给出提示；仍锁着则明确警告 1s tick 会写回 */
function mbCEUndoCheatResult(r1, lockPath, lockedNow, lockOff) {
	var ok = !!(r1 && r1.ok);
	var baseMsg = /** @type {any} */ (r1 && (r1.message || r1.msg)) || "作弊项回退失败";
	if (ok && lockOff) {
		return { ok: true, msg: "已回退 " + mbCEUndoLockName(lockPath) + "，并已同步解除锁定", unlocked: true, locked: lockedNow };
	}
	if (ok && lockedNow && !lockOff) {
		return { ok: true, msg: baseMsg + "（注意：该路径仍在锁定，值会被 1 秒写回，请到「全局 → 数值固定」手动取消）", unlocked: false, locked: true };
	}
	return { ok: ok, msg: baseMsg, unlocked: lockOff, locked: lockedNow };
}

/* part：外观隐藏（转化部件）整表回退 */
function mbCEUndoPart(key) {
	var r6 = /** @type {any} */ (mbCEHideUndo(key));
	return { ok: !!(r6 && r6.ok), msg: (r6 && r6.msg) || "外观回退失败" };
}

/* lock：锁定写回留痕（P4 / v2.0.7）。顺序必须是「先解除锁定、再还原原值」——
   反过来的话 07f-lock 下一秒 tick 又会把值写回目标，玩家以为回退没生效。
   还原异常时保留留痕，玩家可以再点一次重试；只有真还原成功才删记录。 */
function mbCEUndoLock(key, rec, V) {
	var lp = String(rec.path || key.replace(/^lock:/, ""));
	var hadLock = mbCEUndoLockPresent(lp);
	var offOk = mbCEUndoLockRelease(lp, hadLock);
	var restored = mbCEUndoRestoreBefore(V, lp, rec.before);
	if (restored) { mbCEUndoDropRecord(V, key); }
	var head = hadLock ? (offOk ? "已取消锁定 " : "已还原原值，但锁定未能解除 ") : "锁定已不在，仅还原 ";
	return {
		ok: restored && (!hadLock || offOk),
		msg: head + mbCEUndoLockName(lp) + (rec.before !== undefined ? " = " + String(rec.before) : "") + (restored ? "" : "（还原异常，见状态栏）")
	};
}

/* world：世界入口解锁（key 形如 world:<gid>:...，gid 取首个冒号前段） */
function mbCEUndoWorld(key) {
	var gid = key.indexOf("world:") === 0 ? key.slice(6) : key;
	var sepW = gid.indexOf(":");
	if (sepW !== -1) { gid = gid.slice(0, sepW); }
	var r2 = /** @type {any} */ (mbCEWorldUndo(gid));
	return { ok: !!(r2 && r2.ok), msg: (r2 && (r2.message || r2.msg)) || "世界入口回退失败" };
}

/* maint：庄园维护写入 */
function mbCEUndoMaint(key, rec) {
	var r3 = mbCEMaintUndo(rec.path || key.replace(/^maint:/, ""));
	return { ok: !!(r3 && r3.ok), msg: (r3 && r3.msg) || "维护写入回退失败" };
}

/* place：地点阶段任务 */
function mbCEUndoPlace(key, rec) {
	var r4 = /** @type {any} */ (placeStageUndo(rec.path || key.replace(/^place:/, "")));
	return { ok: !!(r4 && r4.ok), msg: (r4 && (r4.message || r4.msg)) || "地点阶段回退失败" };
}

/* native：恋爱（恋人卡槽）*/
function mbCEUndoNative(key) {
	var nm = key.replace(/^romance:native:/, "");
	var okN = undoRomanceStage(nm, { native: true });
	return { ok: !!okN, msg: okN ? "已从恋人卡槽移除「" + nm + "」" : "回退未生效（恋爱状态可能已被原版改写）" };
}

/* 原版恋爱阶段回退（rec.key / rec.npc 优先，缺省从 key 反推）；v2.3.4 连带还原写入前快照 */
function mbCEUndoVanilla(key, rec) {
	var vk = rec.key || key.replace(/^vanilla:/, "");
	var r5 = /** @type {any} */ (undoVanillaStage(rec.npc || "Gwylan", vk)) || {};
	var snap = mbCEVanillaSnapRestore(rec);
	var msg5 = r5.message || r5.msg || (r5.ok ? "原版阶段已回退" : "原版阶段回退失败");
	if (snap.count > 0) { msg5 += "；已还原写入前快照 " + snap.count + " 项"; }
	return { ok: !!(r5.ok || snap.count > 0), msg: msg5 };
}
/* 单条快照落位：had=true 写回（对象深拷贝），had=false 删叶子；父路径缺失则跳过 */
function mbCESnapClone(v) {
	if (!v || typeof v !== "object") { return v; }
	try { return JSON.parse(JSON.stringify(v)); } catch (e) { return Array.isArray(v) ? v.slice() : v; }
}
function mbCESnapApplyOne(V, p, cell) {
	if (!cell) { return false; }
	var segs = String(typeof mbCEVanillaPath === "function" ? mbCEVanillaPath(p) : p).split("."), o = V, i;
	for (i = 0; i < segs.length - 1; i++) { if (!o || typeof o !== "object") { return false; } o = o[segs[i]]; }
	if (!o || typeof o !== "object") { return false; }
	var leaf = segs[segs.length - 1];
	if (!cell.had) {
		try { delete o[leaf]; } catch (eD) { o[leaf] = undefined; }
		return true;
	}
	o[leaf] = mbCESnapClone(cell.v);
	return true;
}
/* 快照还原：不做留痕（回退动作本身不产生新记录） */
function mbCEVanillaSnapRestore(rec) {
	try {
		if (!rec || !rec.snap || typeof rec.snap !== "object") { return { ok: true, count: 0 }; }
		var V = getV(), n = 0;
		Object.keys(rec.snap).forEach(function (p) { if (mbCESnapApplyOne(V, p, rec.snap[p])) { n += 1; } });
		return { ok: true, count: n };
	} catch (e) { return { ok: false, count: 0 }; }
}

/* vcore：v2.0.9 需求②③④：原版档案 / 收藏 / 头衔三项整块写入（07l-vanilla-ext.js）
   id in {crime, antique, title}；before 为「首次写入前」整块快照，由 mbCEVanillaExtUndo 按 kind 还原 */
function mbCEUndoVcore(key, rec) {
	var vid = String(rec.id || key.replace(/^vcore:/, ""));
	var rv = /** @type {any} */ (mbCEVanillaExtUndo(vid));
	return { ok: !!(rv && rv.ok), msg: (rv && (rv.message || rv.msg)) || "原版档案回退失败" };
}

/* 留痕是否带 before 快照（旧记录无该字段 → 退回历史行为） */
function mbCEUndoHasBefore(rec) { return !!rec && Object.prototype.hasOwnProperty.call(rec, "before"); }

/* set：框架恋爱条件·置位。有 before 快照时按快照还原（undefined=原本无字段才删键）；
   旧记录无 before → 沿用历史删键行为。读写均走 514 映射适配层（非 514 路径原样，兼容旧断言）。 */
function mbCEUndoSet(key, rec, V) {
	if (!rec.path) { return { ok: false, msg: "留痕缺少 path，无法回退" }; }
	if (mbCEUndoHasBefore(rec)) {
		if (rec.before === undefined) {
			mbCEVanillaDelete(V, rec.path);
		} else {
			mbCEVanillaSet(V, rec.path, mbCESnapClone(rec.before));
		}
	} else {
		mbCEVanillaDelete(V, rec.path);
	}
	mbCEUndoDropRecord(V, key);
	return { ok: true, msg: "已撤销置位（" + rec.path + "）" };
}

/* clear：框架恋爱条件·清零。有 before 快照时还原原值；旧记录无 before → 沿用历史恢复 1。 */
function mbCEUndoClear(key, rec, V) {
	if (!rec.path) { return { ok: false, msg: "留痕缺少 path，无法回退" }; }
	if (mbCEUndoHasBefore(rec)) {
		if (rec.before === undefined) {
			mbCEVanillaDelete(V, rec.path);
		} else {
			mbCEVanillaSet(V, rec.path, mbCESnapClone(rec.before));
		}
	} else {
		mbCEVanillaSet(V, rec.path, 1);
	}
	mbCEUndoDropRecord(V, key);
	return { ok: true, msg: "已恢复原值（" + rec.path + "）" };
}

/* append：框架恋爱条件·追加。有 before 快照时整表还原（before=undefined 删键，不留 undefined 属性）；
   旧记录无 before → 从集合移除 rec.value。 */
function mbCEUndoAppend(key, rec, V) {
	if (!rec.path) { return { ok: false, msg: "留痕缺少 path，无法回退" }; }
	if (mbCEUndoHasBefore(rec)) {
		if (rec.before === undefined) {
			mbCEVanillaDelete(V, rec.path);
		} else {
			mbCEVanillaSet(V, rec.path, mbCESnapClone(rec.before));
		}
		mbCEUndoDropRecord(V, key);
		return { ok: true, msg: "已还原 " + rec.path + " 写入前集合" };
	}
	var arr = mbCEVanillaGet(V, rec.path);
	var changed = false;
	if (Array.isArray(arr)) {
		var idx = arr.indexOf(rec.value);
		if (idx !== -1) { arr.splice(idx, 1); changed = true; }
	} else if (arr && typeof arr === "object") {
		Object.keys(arr).forEach(function (k) {
			if (arr[k] === rec.value) { delete arr[k]; changed = true; }
		});
	}
	if (!changed) { return { ok: false, msg: "目标集合里已找不到「" + rec.value + "」，可能已被原版改写" }; }
	mbCEUndoDropRecord(V, key);
	return { ok: true, msg: "已从 " + rec.path + " 移除「" + rec.value + "」" };
}

/* outfit：衣装页三操作（2026-11-30）。before 只快照受影响槽位：
   worn[slot] / wardrobe[slot] / 根标志 flags + flagHads / 监狱惩罚数组 punishments。
   回退按槽位恢复，不整表重写；flagHads=false 的键走 delete，还原「原本无此字段」。 */
function mbCEUndoOutfitWorn(b, V) {
	if (!b.worn || typeof b.worn !== "object") { return 0; }
	var n = 0;
	Object.keys(b.worn).forEach(function (s) { V.worn[s] = mbCESnapClone(b.worn[s]); n++; });
	return n;
}
function mbCEUndoOutfitWardrobe(b, V) {
	if (!b.wardrobe || typeof b.wardrobe !== "object" || !V.wardrobe) { return 0; }
	var n = 0;
	Object.keys(b.wardrobe).forEach(function (s) {
		if (!Array.isArray(V.wardrobe[s])) { V.wardrobe[s] = []; }
		var arr = V.wardrobe[s];
		arr.length = 0;
		(b.wardrobe[s] || []).forEach(function (it) { arr.push(mbCESnapClone(it)); });
		n++;
	});
	return n;
}
function mbCEUndoOutfitFlags(b, V) {
	if (!b.flags || typeof b.flags !== "object") { return 0; }
	var n = 0;
	Object.keys(b.flags).forEach(function (k) {
		var had = !b.flagHads || b.flagHads[k] !== false;
		if (!had) {
			try { delete V[k]; } catch (eD) { V[k] = undefined; }
		} else {
			V[k] = mbCESnapClone(b.flags[k]);
		}
		n++;
	});
	return n;
}
function mbCEUndoOutfitPunishments(b, V) {
	if (b.punishments === undefined || !V.prison || typeof V.prison !== "object") { return 0; }
	V.prison.active_punishments = mbCESnapClone(b.punishments);
	return 1;
}
/* 写入后快照（与 before 同槽位集）：供回退前同源比对；深拷贝避免留痕反向污染存档。 */
function mbCEOutfitAfterSnapshot(V, before) {
	var after = { worn: {}, wardrobe: {}, flags: {}, flagHads: {} };
	if (before && before.worn) { Object.keys(before.worn).forEach(function (s) { after.worn[s] = mbCESnapClone(V.worn[s]); }); }
	if (before && before.wardrobe) { Object.keys(before.wardrobe).forEach(function (s) { after.wardrobe[s] = mbCESnapClone(V.wardrobe && V.wardrobe[s]); }); }
	if (before && before.flags) { Object.keys(before.flags).forEach(function (k) { after.flags[k] = mbCESnapClone(V[k]); }); }
	return after;
}
/* 衣装冲突检测：after 为写入后快照；当前槽位/标志与 after 不同源（被后续操作改过）时返回冲突槽位名。
   旧留痕无 after 字段 → 跳过检测，沿用历史行为。 */
function mbCEOutfitItemKey(it) { return it ? (String(it.name) + "|" + (it.variable || "")) : ""; }
function mbCEOutfitWardrobeKeys(arr) { return (Array.isArray(arr) ? arr : []).map(mbCEOutfitItemKey).sort().join(","); }
function mbCEOutfitWornConflict(after, V) {
	var k;
	for (k in after.worn) {
		if (!Object.prototype.hasOwnProperty.call(after.worn, k)) { continue; }
		if (mbCEOutfitItemKey(V.worn ? V.worn[k] : null) !== mbCEOutfitItemKey(after.worn[k])) { return k; }
	}
	return null;
}
function mbCEOutfitWardrobeConflict(after, V) {
	var k;
	for (k in after.wardrobe) {
		if (!Object.prototype.hasOwnProperty.call(after.wardrobe, k)) { continue; }
		var curArr = V.wardrobe && V.wardrobe[k];
		if (mbCEOutfitWardrobeKeys(curArr) !== mbCEOutfitWardrobeKeys(after.wardrobe[k])) { return k; }
	}
	return null;
}
function mbCEOutfitFlagsConflict(after, V) {
	var k;
	for (k in after.flags) {
		if (!Object.prototype.hasOwnProperty.call(after.flags, k)) { continue; }
		if (JSON.stringify(V[k]) !== JSON.stringify(after.flags[k])) { return k; }
	}
	return null;
}
function mbCEUndoOutfitConflict(after, V) {
	if (!after || typeof after !== "object") { return null; }
	return mbCEOutfitWornConflict(after, V) || mbCEOutfitWardrobeConflict(after, V) || mbCEOutfitFlagsConflict(after, V);
}
function mbCEUndoOutfit(key, rec, V) {
	try {
		var b = rec && rec.before;
		if (!b || typeof b !== "object") { return { ok: false, msg: "衣装留痕缺少 before 快照，无法回退" }; }
		var conflict = mbCEUndoOutfitConflict(rec.after, V);
		if (conflict) {
			return { ok: false, msg: "槽位「" + conflict + "」已被后续操作改动，为避免覆盖后续修改已取消回退；留痕保留，确认无冲突后可重试" };
		}
		var n = mbCEUndoOutfitWorn(b, V) + mbCEUndoOutfitWardrobe(b, V) + mbCEUndoOutfitFlags(b, V) + mbCEUndoOutfitPunishments(b, V);
		if (n > 0) { mbCEUndoDropRecord(V, key); }
		return { ok: n > 0, msg: n > 0 ? ("已回退衣装操作（恢复 " + n + " 处状态）") : "衣装留痕没有可恢复内容" };
	} catch (e) {
		return { ok: false, msg: "衣装回退异常：" + mbCEErr(e) };
	}
}

function mbCEUndoOutfitCat(key, rec, V) {
	try {
		var r = mbCEOutfitCatUndo(rec);
		return { ok: !!r.ok, msg: r.message || (r.ok ? "已回退服装库获取" : "服装库回退失败") };
	} catch (e) {
		return { ok: false, msg: "服装库回退异常：" + mbCEErr(e) };
	}
}

/* 类型 → 处理器注册表（函数声明已提升，段内求值即可用） */
var MCE_UNDO_HANDLERS = {
	cheat: mbCEUndoCheat,
	part: mbCEUndoPart,
	lock: mbCEUndoLock,
	world: mbCEUndoWorld,
	maint: mbCEUndoMaint,
	place: mbCEUndoPlace,
	native: mbCEUndoNative,
	vanilla: mbCEUndoVanilla,
	set: mbCEUndoSet,
	clear: mbCEUndoClear,
	append: mbCEUndoAppend,
	pgprofile: mbCEUndoPGProfile,
	outfit: mbCEUndoOutfit,
	outfitcat: mbCEUndoOutfitCat,
	outfittype: mbCEUndoOutfitType
};

/* 单条回退：key 形如 <ns>:<...>，按 rec.type 分发到既有实现 */
function mbCEUndoOne(key) {
	try {
		var V = getV();
		if (!V || !V.mbCE_wrote || !V.mbCE_wrote[key]) { return { ok: false, msg: "该留痕已不存在（可能已回退或超出保留窗口）" }; }
		var rec = V.mbCE_wrote[key];
		var type = String(rec.type || "");
		var blocked = mbCEUndoBlocked(type);
		if (blocked) { return { ok: false, msg: blocked }; }
		var h = mbCEUndoIsVcoreType(type) ? mbCEUndoVcore : MCE_UNDO_HANDLERS[type];
		if (!h) { return { ok: false, msg: "未知留痕类型：" + (type || "(空)") }; }
		return h(key, rec, V);
	} catch (e) {
		return { ok: false, msg: "回退异常：" + mbCEErr(e) };
	}
}
