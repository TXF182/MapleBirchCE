/* 职责：玩家的游戏 · 逐段 tick（每进一段由 07f-pins4-hook 的 mbCEOnPassageInitTicks 调用）。
   从 07y-player-game-core.js 拆出（结构门禁 S1：加触手自愈后 403 行超 400 上限）。
   顺序即语义：① 触手槽自愈（红屏修复，先于纯净模式门禁）② 纯净模式门禁 ③ 状态
   ④ 钩子补装 + 已开启能力逐项生效 ⑤ 高级日循环 ⑥ 体能封顶 ⑦ 战斗内保底。 */

function mbCEPGTick() {
	var V = mbCEPGV();
	if (!V) { return; }
	/* 触手槽自愈先于一切写入门禁：旧版写下的 active>0/槽位 null 会让原版 getTargetList 红屏，
	   即使纯净模式也必须修（只还原到原版口径，不是作弊写入）。 */
	try { if (typeof mbCEPGTentacleRepair === "function") { mbCEPGTentacleRepair(V); } } catch (e0) {}
	if (mbCEPGBlocked()) { return; }
	var st = mbCEPGState();
	if (!st) { return; }
	mbCEPGTickApplyAll(V, st);
	mbCEPGTickCombat(V, st);
	/* 全属性拉满接管：放在玩家的游戏全部结算之后，保证最终值按最新上限落盘。 */
	try { if (typeof mbCEQuickMaxTick === "function") { mbCEQuickMaxTick(); } } catch (e10) {}
}
/* 钩子幂等补装 + 已开启能力复写 + 高级日循环 + 体能封顶（拆小函数控复杂度） */
function mbCEPGTickApplyAll(V, st) {
	mbCEPGInstallMoneyHook();
	mbCEPGInstallFishingHook();
	MB_CE_PG_REGISTRY.forEach(function (e) {
		if (st.on[e.id] === 1) { mbCEPGApplyEntry(e, V, st); }
	});
	if (st.on.fate_driver === 1 && Number(V.tiredness) > 2000) { V.stress = 0; V.trauma = 0; }
	if (typeof mbCEPGAdvancedTick === "function") { mbCEPGAdvancedTick(V, st); }
	mbCEPGClampPhysique(V);
	mbCEPGClampCaps(V);
}
function mbCEPGTickCombat(V, st) {
	if (Number(V.combat) === 1 && (st.on.absolute_defense === 1 || st.on.blood_rage === 1)) { V.pain = 0; }
}
