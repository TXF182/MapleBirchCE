/* 职责：玩家的游戏 · 宏层钩子 + 财神/战利品换算 + 运行诊断。
   原版 DefineMacro 注册的 handler 通过 this.args 调用定义时捕获的局部函数；
   只替换 window.statChange.x 不会影响 774 处 <<money>> 与 1.29 万处状态宏。
   这里直接包装 Macro.get(name).handler，在调用原 handler 前改写 this.args[0]。 */
var MB_CE_PG_MACRO_STATS = ["pain", "tiredness", "stress", "trauma", "arousal", "suspicion", "delinquency", "spray"];
/** @type {{macroReady:number, moneyMacro:number, moneyDirect:number, statMacro:number, loot:number, dangerLock:number, enemyHook:number, lastLoot:Array<{source:string, mult:number, amount:number, at:number}>}} */
var MB_CE_PG_DIAG = { macroReady: 0, moneyMacro: 0, moneyDirect: 0, statMacro: 0, loot: 0, dangerLock: 0, enemyHook: 0, lastLoot: [] };
function mbCEPGDiagHit(kind, info) {
	if (kind === "loot") {
		MB_CE_PG_DIAG.loot++;
		MB_CE_PG_DIAG.lastLoot.unshift({ source: info.source, mult: info.mult, amount: info.amount, at: Date.now() });
		if (MB_CE_PG_DIAG.lastLoot.length > 5) { MB_CE_PG_DIAG.lastLoot.length = 5; }
		return;
	}
	if (Object.prototype.hasOwnProperty.call(MB_CE_PG_DIAG, kind)) { MB_CE_PG_DIAG[kind]++; }
}
function mbCEPGDiagSnapshot() {
	return {
		macroReady: MB_CE_PG_DIAG.macroReady, moneyMacro: MB_CE_PG_DIAG.moneyMacro,
		moneyDirect: MB_CE_PG_DIAG.moneyDirect, statMacro: MB_CE_PG_DIAG.statMacro,
		loot: MB_CE_PG_DIAG.loot, dangerLock: MB_CE_PG_DIAG.dangerLock,
		enemyHook: MB_CE_PG_DIAG.enemyHook,
		lastLoot: MB_CE_PG_DIAG.lastLoot.slice()
	};
}
function mbCEPGMacroApi() {
	try {
		var M = (typeof window !== "undefined") ? window.Macro : null;
		if (M && typeof M.get === "function" && typeof M.add === "function") { return M; }
	} catch (e) { /* 原版 Macro 未就绪时下次 tick 再试 */ }
	return null;
}
function mbCEPGMacroUsable(m) {
	return !!m && typeof m.handler === "function";
}
function mbCEPGMacroCopyMeta(m, cfg) {
	if (!m) { return; }
	try {
		if (m.tags) { cfg.tags = m.tags; }
		if (m.skipArgs) { cfg.skipArgs = m.skipArgs; }
	} catch (e) { /* 旧宏元数据缺失/只读不阻断 */ }
}
function mbCEPGWrapMacro(name, transform) {
	var M = mbCEPGMacroApi();
	if (!M) { return false; }
	var m = /** @type {any} */ (M.get(name));
	if (!mbCEPGMacroUsable(m)) { return false; }
	if (m.handler.__mbCEPGMacro === name) { return true; }
	var orig = m.handler;
	var wrapped = /** @this {any} */ function () {
		var ctx = this;
		var use = (ctx && ctx.args && typeof ctx.args.length === "number") ? ctx.args : Array.prototype.slice.call(arguments);
		var old = use.length ? use[0] : undefined, changed = false;
		try {
			if (use.length) {
				var next = transform(old, use, name);
				if (next !== old) { use[0] = next; changed = true; }
			}
		} catch (e) { /* 钩子异常不阻断原版结算 */ }
		try { return orig.apply(ctx, use); }
		finally { if (changed) { try { use[0] = old; } catch (e2) { /* 只读 args 不还原 */ } } }
	};
	wrapped.__mbCEPGMacro = name;
	wrapped.__mbCEPGOrig = orig;
	try {
		m.handler = wrapped;
		if (m.handler === wrapped) { return true; }
	} catch (e3) { /* handler 只读时走重注册 */ }
	var cfg = /** @type {any} */ ({ isWidget: true, handler: wrapped });
	mbCEPGMacroCopyMeta(m, cfg);
	try {
		M.delete(name);
		M.add(name, cfg);
		return true;
	} catch (e5) {
		try { M.add(name, m); } catch (e6) { /* 回滚失败时保留原宏 */ }
		return false;
	}
}
function mbCEPGInstallMacroHooks() {
	var M = mbCEPGMacroApi();
	if (!M) { return 0; }
	var n = 0;
	if (mbCEPGWrapMacro("money", function (amount, args) {
		mbCEPGDiagHit("moneyMacro");
		return mbCEPGMoneyAmount(amount, args[1], args[2]);
	})) { n++; }
	MB_CE_PG_MACRO_STATS.forEach(function (name) {
		if (mbCEPGWrapMacro(name, function (amount, args, mac) {
			mbCEPGDiagHit("statMacro");
			var V = mbCEPGV();
			return mbCEPGStatAmount(mac, amount, V ? mbCEPGState() : null, V);
		})) { n++; }
	});
	MB_CE_PG_DIAG.macroReady = n;
	return n;
}
function mbCEPGInstallMoneyHook() {
	try {
		mbCEPGInstallMacroHooks();
		if (typeof window === "undefined" || !window.statChange || typeof window.statChange.money !== "function") { return false; }
		var sc = window.statChange;
		if (sc.money.__mbCEPG === true) { return true; }
		var orig = sc.money;
		var wrapped = function (amount, source, optional) {
			mbCEPGDiagHit("moneyDirect");
			return orig.call(sc, mbCEPGMoneyAmount(amount, source, optional), source, optional);
		};
		wrapped.__mbCEPG = true;
		wrapped.__mbCEPGOrig = orig;
		sc.money = wrapped;
		return true;
	} catch (e) { return false; }
}
/* 原版 774 处 <<money>> 的 source 实际只命中 thievery；combat 等词是预留口径。 */
function mbCEPGMoneyLootKind(source, V) {
	var src = String(source || "").toLowerCase();
	if (/^(thievery|rob|mug|steal|pickpocket)$/.test(src)) { return "thievery"; }
	if (/^(combat|loot|defeat|reward|battle|fight|arena)$/.test(src)) { return "combat"; }
	if (!src && V && Number(V.combat) === 1) { return "combat"; }
	return "";
}
function mbCEPGIncomeMult(st, source, V) {
	var mult = 1;
	if (st.on.fortune_bless === 1 && mbCEPGSubOn("fortune_bless", "income", st)) { mult *= 4; }
	if (st.on.loot_carnival === 1) {
		var kind = mbCEPGMoneyLootKind(source, V);
		if (kind) {
			if (mbCEPGSubOn("loot_carnival", kind, st)) { mult *= 4; }
		} else if (mbCEPGSubOn("loot_carnival", "thievery", st) && mbCEPGSubOn("loot_carnival", "combat", st)) {
			mult *= 4;
		}
	}
	return mult;
}
function mbCEPGMoneyGain(n, source, st) {
	var mult = mbCEPGIncomeMult(st, source, mbCEPGV());
	if (mult > 1) { mbCEPGDiagHit("loot", { source: String(source || "(空)"), mult: mult, amount: n }); }
	return Math.floor(n * mult);
}
function mbCEPGMoneySpend(n, st) {
	if (st.on.fortune_bless === 1 && mbCEPGSubOn("fortune_bless", "free", st)) { return 0; }
	if (st.on.fortune_bless === 1 && mbCEPGSubOn("fortune_bless", "expense", st)) {
		return -Math.floor(Math.abs(n) * 0.5);
	}
	return n;
}
function mbCEPGMoneyAmount(amount, source, optional) {
	var n = Number(amount);
	if (!isFinite(n)) { return amount; }
	if (optional && optional.recordOnly) { return n; }
	if (mbCEPGBlocked()) { return n; }
	var st = mbCEPGState();
	if (st.mode === "vanilla") { return n; }
	if (n > 0) { return mbCEPGMoneyGain(n, source, st); }
	if (n < 0) { return mbCEPGMoneySpend(n, st); }
	return n;
}
function mbCEPGFishingOn(st) {
	if (!st) {
		var V = mbCEPGV();
		st = V ? mbCEPGState() : null;
	}
	if (!st || st.mode === "vanilla" || mbCEPGBlocked()) { return false; }
	return st.on.loot_carnival === 1 && mbCEPGSubOn("loot_carnival", "drop", st);
}
function mbCEPGInstallFishingHook() {
	try {
		if (typeof window === "undefined") { return false; }
		if (window.__mbCEPGFishingHook === true) { return true; }
		var weight = window.fishingCatchEventWeight, minigame = window.fishTriggersMinigame;
		if (typeof weight !== "function" || typeof minigame !== "function") { return false; }
		window.fishingCatchEventWeight = function () {
			try { if (mbCEPGFishingOn(null)) { return 1e12; } } catch (e) { /* 钩子异常走原值 */ }
			return weight.apply(this, arguments);
		};
		window.fishTriggersMinigame = function () {
			try { if (mbCEPGFishingOn(null)) { return false; } } catch (e2) { /* 钩子异常走原值 */ }
			return minigame.apply(this, arguments);
		};
		window.__mbCEPGFishingHook = true;
		return true;
	} catch (e3) { return false; }
}
