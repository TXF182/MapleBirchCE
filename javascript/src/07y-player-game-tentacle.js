/* 职责：玩家的游戏 · 触手槽（形状 / 双槽 / 旧档自愈）。
   从 07y-player-game-advanced.js 拆出（结构门禁 S1：该段加触手修复后 447 行超 400 上限）。
   原版事实（0.5.12.13 与 0.5.13.8 同形，已逐行复核编译产物）：
   · variables-start.twee:785-809：$tentacles 是 {0..20: null, active:0, max:0}；
   · tentacles.twee:131-146：tentaclestart 按 12 字段模板逐槽 clone 成对象；
   · actionsGeneration.twee:2193-2194：getTargetList 只凭 active>=1 就读 $tentacles[0].type.toUpperFirst()；
   · end.twee:400-404：每次战斗结束 max/active 归零、槽位置 null。
   因此「非触手战里写 active」必然红屏（Cannot read properties of null (reading 'type')）。 */

/* 原版触手对象形状（tentacles.twee:131-144 的 _tentacle），缺槽时按此补齐 */
function mbCEPGTentacleMake(i) {
	var desc = ["slimy", "thick", "slick", "throbbing"][i % 4];
	return {
		desc: desc, fullDesc: desc + " tentacle", type: "tentacle",
		tentaclehealth: 15, tentaclehealthstart: 15, shaft: 0, head: 0,
		id: "tentacle" + i, baby: 0, babychance: 400, size: 2, traits: []
	};
}
function mbCEPGTentacleSlot(t, i) {
	var o = t[i];
	if (!o || typeof o !== "object") { o = t[i] = mbCEPGTentacleMake(i); }
	if (typeof o.type !== "string" || !o.type) { o.type = "tentacle"; }
	if (typeof o.fullDesc !== "string" || !o.fullDesc) { o.fullDesc = (o.desc || "slimy") + " tentacle"; }
	if (typeof o.tentaclehealth !== "number") { o.tentaclehealth = 15; }
	if (!Array.isArray(o.traits)) { o.traits = []; }
	return o;
}
/* 触手槽只在真正的触手战里存在（异种 / 敌方类型 tentacles / 已有合法首槽） */
/* 一个可用触手槽 = 对象 + 非空字符串 type（原版 2194 行直接 .type.toUpperFirst()） */
function mbCEPGTentacleSlotOk(o) {
	return !!(o && typeof o === "object" && typeof o.type === "string" && o.type);
}
function mbCEPGTentacleLive(V) {
	if (Number(V.abomination) === 1) { return true; }
	if (String(V.enemytype || "") === "tentacles") { return true; }
	return mbCEPGTentacleSlotOk(V.tentacles && V.tentacles[0]);
}
/* 双槽同时在场：只抬不降（原版 3 条以上不压回 2 条），已有触手对象原样保留 */
function mbCEPGTentacleState(V) {
	if (!V || !mbCEPGTentacleLive(V)) { return false; }
	var t = V.tentacles;
	if (!t || typeof t !== "object") { t = V.tentacles = { max: 0, active: 0 }; }
	var act = Math.max(2, Number(t.active) || 0);
	t.active = act;
	t.max = Math.max(2, Number(t.max) || 0, act);
	for (var i = 0; i < act; i++) { mbCEPGTentacleSlot(t, i); }
	return true;
}
/* 旧版（≤2.3.2）在非触手战写下 active=2 但槽位仍是 null，进段即自愈：
   触手战补槽、其它战斗清零回到原版「无触手」口径。 */
function mbCEPGTentacleRepair(V) {
	var t = V && V.tentacles;
	if (!t || typeof t !== "object") { return false; }
	var act = Number(t.active) || 0;
	if (act <= 0) { return false; }
	if (mbCEPGTentacleSlotOk(t[0])) {
		if (Number(t.max) < act) { t.max = act; return true; }
		return false;
	}
	if (!mbCEPGTentacleLive(V)) { t.active = 0; t.max = 0; return true; }
	mbCEPGTentacleState(V);
	return true;
}
function mbCEPGTentacleBase(st, V) {
	if (st.meta.tentacleBase) { return st.meta.tentacleBase; }
	var base = {};
	MB_CE_PG_CORE_STATS.forEach(function (p) { base[p] = Number(V[p]) || 0; });
	st.meta.tentacleBase = base;
	return base;
}
function mbCEPGTentacleTick(V, st) {
	if (st.on.tentacle_king !== 1 && st.on.tentacle_grow !== 1 && st.on.tentacle_weapon !== 1) { return; }
	if (st.on.tentacle_king === 1 || st.on.tentacle_weapon === 1) { mbCEPGTentacleState(V); }
	if (st.on.tentacle_grow !== 1) { return; }
	if (typeof mbCEQuickStatsOwned === "function" && mbCEQuickStatsOwned(V)) { return; }
	var lvl = Math.min(20, Number(V.mbCE_pg_tentacleLevel) || 0), base = mbCEPGTentacleBase(st, V);
	MB_CE_PG_CORE_STATS.forEach(function (p) {
		var target = Math.floor((Number(base[p]) || 0) * (1 + lvl * 0.1));
		var cap = (typeof mbCEQuickCap === "function") ? mbCEQuickCap(V, p) : 0;
		if (cap > 0 && target > cap) { target = cap; }
		if ((Number(V[p]) || 0) < target) { V[p] = target; }
	});
}
