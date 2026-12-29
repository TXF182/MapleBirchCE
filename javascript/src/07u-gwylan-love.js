/* 职责：格威岚 · 爱意（游戏内显示为「兴趣」）的真实写入通道（v2.3.2 热修）
   原版事实（0.5.12.13 gwylanStatusCheck，named-npc.js 16730570 起）：
   C.npc.Gwylan.love = ceil(已解锁森林特装套装数 + $gwylanTalked 中森林套装数)
   T.gwylanLovePercent = ceil(love / (森林套装数 * 2) * 100)
   - 套装是否「已解锁」按 getUnlockedSpecialSets 口径：该套装的全部衣服都在
     V.specialClothes 里且 unlocked >= 2（Gwylan 调用时显式传 2）。
   - 衣服→套装关系在 setup.specialClothes[i].sets（数组），套装表键是套装名；
     旧实现拿衣服名去查 setup.specialClothesSets，永远查不到 → 解锁不计入爱意。
   - 爱意是派生值，直接写 C.npc.Gwylan.love 会在下一次 statusCheck 被覆盖；
     要改只能改 V.specialClothes 与 $gwylanTalked。 */

/* 单件衣服是否属于森林商店套装 */
function mbCEGwylanItemIsForest(item, sets) {
	if (!item || !Array.isArray(item.sets) || !sets) { return false; }
	for (var i = 0; i < item.sets.length; i++) {
		var s = sets[item.sets[i]];
		if (s && Array.isArray(s.shop) && s.shop.indexOf("forest") !== -1) { return true; }
	}
	return false;
}
/* 森林套装 → 组成衣服名清单（用于「整套才算解锁」判定） */
function mbCEGwylanSetItemMap() {
	var S = mbCEGwylanSetupObj();
	var sets = (S && S.specialClothesSets) ? S.specialClothesSets : null;
	var cat = (S && Array.isArray(S.specialClothes)) ? S.specialClothes : [];
	var map = {};
	if (!sets) { return map; }
	cat.forEach(function (item) {
		if (!item || !item.name || !Array.isArray(item.sets)) { return; }
		item.sets.forEach(function (g) {
			var def = sets[g];
			if (!def || !Array.isArray(def.shop) || def.shop.indexOf("forest") === -1) { return; }
			if (!map[g]) { map[g] = { items: [] }; }
			if (map[g].items.indexOf(item.name) === -1) { map[g].items.push(item.name); }
		});
	});
	return map;
}
/* 当前存档里「整套已解锁」的森林套装名 */
function mbCEGwylanUnlockedSetKeys(V) {
	var map = mbCEGwylanSetItemMap();
	var owned = {};
	(Array.isArray(V && V.specialClothes) ? V.specialClothes : []).forEach(function (c) {
		if (c && c.name && Number(c.unlocked) >= 2) { owned[c.name] = 1; }
	});
	return Object.keys(map).filter(function (g) {
		var items = map[g].items;
		if (!items.length) { return false; }
		for (var i = 0; i < items.length; i++) { if (!owned[items[i]]) { return false; } }
		return true;
	});
}
/* 当前存档里某件衣服的条目；不存在则补一条 unlocked=0 的 */
function mbCEGwylanEnsureEntry(V, item) {
	for (var i = 0; i < V.specialClothes.length; i++) {
		if (V.specialClothes[i] && V.specialClothes[i].name === item.name) { return V.specialClothes[i]; }
	}
	var entry = { name: item.name, sets: (typeof clone === "function" ? clone(item.sets) : item.sets), unlocked: 0 };
	V.specialClothes.push(entry);
	return entry;
}
/* 单件解锁到 2；返回是否新解锁 */
function mbCEGwylanTouchItem(V, item) {
	var entry = mbCEGwylanEnsureEntry(V, item);
	if ((Number(entry.unlocked) || 0) < 2) { entry.unlocked = 2; return true; }
	return false;
}
/* 指定套装内的单件才解锁 */
function mbCEGwylanTouchSetItem(V, item, setKey) {
	if (!item || !item.name || !Array.isArray(item.sets) || item.sets.indexOf(setKey) === -1) { return false; }
	return mbCEGwylanTouchItem(V, item);
}
/* 把森林套装的全部衣服解锁到 unlocked=2（原版 Gwylan 判定阈值）；返回新解锁件数 */
function mbCEGwylanUnlockClothes(V) {
	var S = mbCEGwylanSetupObj();
	var sets = (S && S.specialClothesSets) ? S.specialClothesSets : null;
	var cat = (S && Array.isArray(S.specialClothes)) ? S.specialClothes : [];
	if (!sets || !cat.length) { return 0; }
	if (!Array.isArray(V.specialClothes)) { V.specialClothes = []; }
	var n = 0;
	cat.forEach(function (item) {
		if (mbCEGwylanItemIsForest(item, sets) && mbCEGwylanTouchItem(V, item)) { n += 1; }
	});
	return n;
}
/* 把全部森林套装写进 $gwylanTalked（= 原版「都讲过了」）；返回新增条数 */
function mbCEGwylanFillTalked(V) {
	var sets = mbCEGwylanForestSets();
	var talk = sets.length ? mbCEGwylanTalkedArr(V, true) : mbCEGwylanTalkedArr(V, false);
	var n = 0;
	sets.forEach(function (k) {
		if (talk.indexOf(k) === -1) { talk.push(k); n += 1; }
	});
	return n;
}
/* v2.3.5：爱意动作留痕键 —— 特装/故事快照回退 + 当日讲故事限制回退（07m EconUndo 链分发） */
var MCE_GWYLAN_LOVE_KEY = "gwylan-love";
var MCE_GWYLAN_TALKSKIP_KEY = "gwylan_talk_skip";
/* 特装快照：只克隆回退需要还原的字段（name/sets/unlocked） */
function mbCEGwylanSpecialSnap(V) {
	var out = [];
	(Array.isArray(V.specialClothes) ? V.specialClothes : []).forEach(function (c) {
		if (c && typeof c === "object") {
			out.push({ name: c.name, sets: mbCEVanillaClone(c.sets), unlocked: Number(c.unlocked) || 0 });
		}
	});
	return out;
}
function mbCEGwylanTalkedSnap(V) { return mbCEGwylanTalkedArr(V, false).slice(); }
/* 兴趣拉满：解锁全部森林特装 + 补全故事，然后按原版公式重算 */
function mbCEGwylanLoveMax() {
	var V = getV();
	if (!V) { return { ok: false, message: "存档不可用" }; }
	var before = { kind: MCE_GWYLAN_LOVE_KEY, specialClothes: mbCEGwylanSpecialSnap(V), talked: mbCEGwylanTalkedSnap(V) };
	var unlocked = mbCEGwylanUnlockClothes(V);
	var talked = mbCEGwylanFillTalked(V);
	if (typeof refreshVanillaStatus === "function") { refreshVanillaStatus(); }
	var info = mbCEGwylanLoveInfo();
	if (typeof mbCEVanillaTrace === "function") {
		mbCEVanillaTrace(MCE_GWYLAN_LOVE_KEY, before, "specialClothes / gwylanTalked", "格威岚兴趣拉满（特装解锁 + 补全故事）", "vcore-econ");
	}
	return {
		ok: true,
		message: "格威岚兴趣已拉满：新解锁特装 " + unlocked + " 件、补故事 " + talked + " 项；当前爱意 "
			+ info.love + "/" + (info.total * 2) + "（P" + info.pct + "%）",
		info: info
	};
}
/* 解锁单个森林套装（该套装全部衣服 unlocked=2）；无变化返回 false */
function mbCEGwylanUnlockOneSet(V, setKey) {
	var S = mbCEGwylanSetupObj();
	var sets = (S && S.specialClothesSets) ? S.specialClothesSets : null;
	var cat = (S && Array.isArray(S.specialClothes)) ? S.specialClothes : [];
	if (!sets || !cat.length) { return false; }
	if (!Array.isArray(V.specialClothes)) { V.specialClothes = []; }
	var touched = false;
	cat.forEach(function (item) {
		if (mbCEGwylanTouchSetItem(V, item, setKey)) { touched = true; }
	});
	return touched;
}
/* 抬高到目标：先补未讲的故事（一套 +1），仍不足再逐套解锁森林特装（一套 +1） */
function mbCEGwylanRaiseLove(V, sets, want) {
	var info = mbCEGwylanLoveInfo();
	if (want <= info.love) { return info; }
	var talk = mbCEGwylanTalkedArr(V, true);
	for (var i = 0; i < sets.length && info.love < want; i++) {
		if (talk.indexOf(sets[i]) === -1) { talk.push(sets[i]); info = mbCEGwylanLoveInfo(); }
	}
	var locked = sets.filter(function (k) { return mbCEGwylanUnlockedSetKeys(V).indexOf(k) === -1; });
	for (var j = 0; j < locked.length && info.love < want; j++) {
		if (mbCEGwylanUnlockOneSet(V, locked[j])) { info = mbCEGwylanLoveInfo(); }
	}
	return info;
}
/* 降到目标：只能摘故事项；已整套解锁的套装本身计入爱意，构成下限 */
function mbCEGwylanLowerLove(V, sets, want) {
	var info = mbCEGwylanLoveInfo();
	if (want >= info.love) { return info; }
	var talk = mbCEGwylanTalkedArr(V, false);
	for (var m = talk.length - 1; m >= 0 && info.love > want; m--) {
		if (sets.indexOf(String(talk[m])) === -1) { continue; }
		talk.splice(m, 1);
		info = mbCEGwylanLoveInfo();
	}
	return info;
}
/* 把爱意写到目标值：只改 $gwylanTalked 与 V.specialClothes 两个真实来源，
   返回 actual / pct 供 UI 显示，绝不直接写 C.npc.Gwylan.love。 */
function mbCEGwylanSetLove(target) {
	var V = getV();
	if (!V) { return { ok: false, message: "存档不可用", actual: 0, pct: 0 }; }
	var sets = mbCEGwylanForestSets();
	var total = sets.length;
	if (!total) { return { ok: false, message: "未读取到森林特装数据（setup.specialClothesSets 不可用）", actual: 0, pct: 0 }; }
	var want = Math.max(0, Math.round(Number(target) || 0));
	if (!Array.isArray(V.specialClothes)) { V.specialClothes = []; }
	var before = { kind: MCE_GWYLAN_LOVE_KEY, specialClothes: mbCEGwylanSpecialSnap(V), talked: mbCEGwylanTalkedSnap(V) };
	var info = (want > mbCEGwylanLoveInfo().love)
		? mbCEGwylanRaiseLove(V, sets, want)
		: mbCEGwylanLowerLove(V, sets, want);
	if (typeof refreshVanillaStatus === "function") { refreshVanillaStatus(); }
	info = mbCEGwylanLoveInfo();
	if (typeof mbCEVanillaTrace === "function") {
		mbCEVanillaTrace(MCE_GWYLAN_LOVE_KEY, before, "specialClothes / gwylanTalked", "格威岚爱意设定（" + want + "）", "vcore-econ");
	}
	var note = info.love === want ? "已写入目标" : (info.love > want
		? "已解锁套装本身计入爱意，最低只能到 " + info.love
		: "可用特装/故事不足，最高只能到 " + info.love);
	return {
		ok: info.love === want,
		message: "爱意（兴趣）" + info.love + "/" + (total * 2) + "（P" + info.pct + "%）：" + note
			+ "；原版每次进段会按「已解锁套装 + 已讲套装」重算，所以这里只改这两个来源",
		actual: info.love,
		pct: info.pct,
		info: info
	};
}
/* 跳过「今天讲够了，改天再听」：原版 gwylanOptionsClothing 只看
   $daily.gwylan.clothesTalk（gte 3 时置 enoughTalk=true）与 enoughTalk 本身；
   把当日计数压到 -1000、锁标记置 false，当天不再触发，跨日 $daily 重建后自动恢复。 */
function mbCEGwylanTalkSkip() {
	var V = getV();
	if (!V) { return { ok: false, message: "存档不可用" }; }
	if (!V.daily || typeof V.daily !== "object") { return { ok: false, message: "本存档无 $daily（尚未进入每日循环）" }; }
	var g = V.daily.gwylan;
	if (!g || typeof g !== "object") { g = {}; V.daily.gwylan = g; }
	var before = { kind: MCE_GWYLAN_TALKSKIP_KEY, clothesTalk: g.clothesTalk, enoughTalk: g.enoughTalk };
	g.clothesTalk = -1000;
	g.enoughTalk = false;
	if (typeof mbCEVanillaTrace === "function") { mbCEVanillaTrace(MCE_GWYLAN_TALKSKIP_KEY, before, "daily.gwylan.clothesTalk/enoughTalk", "跳过格威岚今日讲故事限制", "vcore-econ"); }
	return { ok: true, message: "今日讲故事限制已解除（clothesTalk " + before.clothesTalk + " → -1000、enoughTalk " + before.enoughTalk + " → false）；回店再看即可继续讲，跨日自动恢复原版 3 件限制" };
}
/* 面板展示文本：爱意/兴趣 + 解锁与故事计数 */
function mbCEGwylanLoveText() {
	var info = mbCEGwylanLoveInfo();
	return "爱意 P" + info.pct + "%（" + info.love + "/" + (info.total * 2) + "）｜已解锁套装 "
		+ info.unlocked + "/" + info.total + "｜已讲 " + info.talked + "/" + info.total;
}
/* ---- 回退处理器（07m EconUndo 链按 b.kind 分发；与 07r/07v 同口径） ---- */
function mbCEGwylanLoveUndo(V, b, key) {
	if (!V || !b || b.kind !== MCE_GWYLAN_LOVE_KEY) { return null; }
	V.specialClothes = mbCEVanillaClone(b.specialClothes) || [];
	var talk = mbCEGwylanTalkedArr(V, true);
	talk.length = 0;
	(Array.isArray(b.talked) ? b.talked : []).forEach(function (k) { talk.push(k); });
	if (V.mbCE_wrote) { delete V.mbCE_wrote[key]; }
	return { ok: true, message: "已还原格威岚特装与已讲套装" };
}
function mbCEGwylanTalkSkipUndo(V, b, key) {
	if (!V || !b) { return null; }
	if (b.kind !== MCE_GWYLAN_TALKSKIP_KEY) { return null; }
	mbCEGwylanUndoField(V.daily && V.daily.gwylan, "clothesTalk", b.clothesTalk);
	mbCEGwylanUndoField(V.daily && V.daily.gwylan, "enoughTalk", b.enoughTalk);
	if (V.mbCE_wrote) { delete V.mbCE_wrote[key]; }
	return { ok: true, message: "已还原今日讲故事限制" };
}
var MCE_GWYLAN_LOVE_UNDO_REG = /** @type {Object<string, any>} */ (MB_CE_ECON_UNDO);
if (MCE_GWYLAN_LOVE_UNDO_REG) {
	MCE_GWYLAN_LOVE_UNDO_REG[MCE_GWYLAN_LOVE_KEY] = mbCEGwylanLoveUndo;
	MCE_GWYLAN_LOVE_UNDO_REG[MCE_GWYLAN_TALKSKIP_KEY] = mbCEGwylanTalkSkipUndo;
}
