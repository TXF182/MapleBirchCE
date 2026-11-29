/* 职责：玩家的游戏 · 遇敌压制。
   原版 dangerEvent 是局部函数，327 处内部调用不读 window.dangerEvent；
   锁 T.danger 后，无参和 reroll=true 的调用都会读到 1，低于任何正常遇敌阈值。 */
function mbCEPGTemporary() {
	try {
		if (typeof State !== "undefined" && State && State.temporary) { return State.temporary; }
		if (typeof T !== "undefined" && T) { return T; }
		if (typeof window !== "undefined" && window.T) { return window.T; }
	} catch (e) { /* 临时状态缺失时跳过 */ }
	return null;
}
function mbCEPGDangerLock() {
	var T = mbCEPGTemporary();
	if (!T) { return false; }
	if (T.__mbCEPGDangerLock) { return true; }
	var desc = null;
	try { desc = Object.getOwnPropertyDescriptor(T, "danger"); } catch (e) { desc = null; }
	var had = Object.prototype.hasOwnProperty.call(T, "danger");
	var old = T.danger;
	if (!desc || desc.configurable) {
		try {
			Object.defineProperty(T, "danger", {
				configurable: true, enumerable: desc ? desc.enumerable : true,
				get: function () { return 1; }, set: function () { /* 锁定期不接收原版重掷 */ }
			});
			T.__mbCEPGDangerLock = { desc: desc, had: had, value: old, fallback: false };
			mbCEPGDiagHit("dangerLock");
			return true;
		} catch (e2) { /* 属性不可重定义时走赋值兜底 */ }
	}
	try {
		T.danger = 1;
		T.__mbCEPGDangerLock = { desc: desc, had: had, value: old, fallback: true };
		mbCEPGDiagHit("dangerLock");
		return true;
	} catch (e3) { return false; }
}
function mbCEPGDangerUnlock() {
	var T = mbCEPGTemporary();
	if (!T || !T.__mbCEPGDangerLock) { return; }
	var lock = T.__mbCEPGDangerLock;
	try {
		if (lock.fallback) {
			if (lock.had) { T.danger = lock.value; } else { delete T.danger; }
		} else if (lock.desc) {
			Object.defineProperty(T, "danger", lock.desc);
		} else {
			delete T.danger;
		}
	} catch (e) { /* 解锁失败时保留现值，不阻断关闭流程 */ }
	try { delete T.__mbCEPGDangerLock; } catch (e2) { /* 忽略 */ }
}
