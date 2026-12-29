/* 职责：passageoverride / passageinit 钩子的注册与收尾（override 判定主体见 07f-pins4-override.js）。
   本段只做三件事：
   1) hookPassageOverride：把 :passageoverride 事件挂到 onPassageOverride（命名空间防重，重载/重复注入不累积 handler）；
   2) mbCEOnPassageInit / hookPassageInit：Scene Viewer passages 初始化拦截，防「播放完又播放」无限循环；
   3) hookUnfreezePlayerStats：包装 window.unfreezePlayerStats，任何合法解冻都视为「播放结束」→ 清理队列与重放态。
   v2.2.4 结构治理：原 onPassageOverride（圈复杂度 101 / 嵌套 6 / 207 行）已拆到 07f-pins4-override.js，
   两段同属一个构建作用域，函数声明可跨段引用。 */

function hookPassageOverride() {
	try {
		if (typeof document === "undefined" || !document || typeof $ === "undefined" || !$) { return; }
		/* SugarCube 自定义事件系统（jQLite）：与 DoL 本体 $(document).one(':passageend',…) 一致。
		   四巡：命名空间防重——重载/重复注入时先 off 再 on，避免 jQuery handler 无限累积 */
		$(document).off(":passageoverride.mbce").on(":passageoverride.mbce", function (ev, passageArgs) {
			onPassageOverride(passageArgs);
		});
	} catch (e) {}
}
/* 场景查看器段落初始化拦截（防"播放完又播放"无限循环）：
   本体的 Scene Viewer passages 段落在 <<switch $sceneViewSwitch>> 里无条件播放 case 剧情，
   剧情 widget 结束若链回该段落会再次命中 case → 无限循环（且 replayScene 只在 default/End 清理）。
   机制：固定触发跳转前设 mbCE_replayPending；首次进入该段落（pending=true）→ 消费标记、保留
   sceneViewSwitch（case 正常播放）；剧情结束链回（pending=false 且处于我们的重放）→ 清
   sceneViewSwitch 为无效值 → switch 走 default → 原版给出 Back 链接返回原位，不再重播。 */
/* v2.2.7 进段补充钩子：五件事各自 self 兜底（异常一律静默，不阻断段落流转） */
function mbCEOnPassageInitTicks(title) {
	try { mbCEVanillaEconRentLockTick(); } catch (e1) {}
	try { mbCEKnowProbe(title); } catch (e2) {}
	try { mbCESamEnsureHook(); } catch (e3) {}
	try { mbCEGwylanStageRestoreTick(title); } catch (e4) {}
	try { mbCEAveryInjuryHoldTick(); } catch (e5) {}
	/* v2.2.8：①枝叶装引用自愈（原版 <<clothing_data>> 每次加载重建 setup.clothes，注入项与 index 会失效 → 立绘整层不画）
	   ②农场动物字段守卫（<<farm_gen>> 无条件读 $farm_work[..].monster_roll，缺失即 Farm Work 红屏） */
	try { mbCEYanlingLeafRepairTick(); } catch (e6) {}
	try { mbCEFarmWorkGuard(); } catch (e7) {}
	/* v2.2.7 贝利扣押拦截：原版脚本可能晚于 CE 注入，逐回合幂等补装（开关关时只保存原引用、不覆盖） */
	try { mbCEBaileySync(); } catch (e8) {}
	/* v2.3.0 玩家的游戏：已开启能力逐段复写 + 财神金钱钩子幂等补装（纯增益，不依赖外部模组）；
	   v2.3.5 同块顺带跑解冻副作用观测兜底（冻结解除且重放进行中 → 收尾），不新增 try/catch 分支 */
	/* 解冻收尾三通道随 passageinit 幂等补装：宿主 window.wikifier / setup.widgets 可能晚到或被重建，
	   启动 init() 只装一次；这里逐段重武装，各通道按函数自身 __mbCEUnfreezeHooked 幂等，异常静默 */
	try { hookUnfreezePlayerStats(); mbCEPGTick(); mbCEUnfreezeObserveSideEffect(); } catch (e9) {}
	/* v2.5.1 类型工坊：原版 <<clothing_data>> 重建 setup.clothes 后，按用户覆盖重放 type；
	   外部模组改过同一件则标记冲突，不硬覆盖。 */
	mbCEOutfitTypeTickSafe();}
function mbCEOnPassageInit(title) {
	try {
		/* v2.3.2 兼容修复：第三方模组可能把 setup.loveAlias 条目改成字符串，原版 <<social>>
		   会按函数调用而红屏；每次进段先幂等归一，已有函数不动。 */
		try { ensureLoveAliasFunctions(); } catch (e0) {}
		/* v1.3.5：格威岚场景临时变量全局兜底——每次进入任意段落都先确保
		   T.gwylanStatus / T.gwylanTF 已初始化（缺失才补，已有绝不覆盖）。
		   本体 Gwylan Ritual Start Garden 等段落靠 <<run statusCheck("Gwylan")>>
		   初始化这两个临时变量，但 statusCheck 仅在 C.npc.Gwylan.init === 1 时才调用
		   gwylanStatusCheck()（新存档未见过格威岚即不调用）；且 gwylanStatusCheck()
		   在 V.gwylanTalked/V.gwylanSeen/V.gwylan 缺失时早退，只设 T.gwylanStatus=[]、
		   不设 T.gwylanTF。新存档场景直达/固定触发格威岚段落 → 读 _gwylanStatus/
		   _gwylanTF 即崩（reading 'includesAny' / 'tail'）。全局兜底可覆盖任何段落名
		   （含框架改段落名/宿主段落内嵌格威岚内容的渲染路径）。 */
		ensureGwylanSceneState();
		/* v1.9.x 庄园自动维护每日调度：任意段落进入时检查游戏日变化，
		   执行已开启的自动维护项（AutoClean 模式，见 03-global.js mcAutoMaintainTick） */
		try { mcAutoMaintainTick(); } catch (e) {}
		/* v2.2.7 需求③④⑤：租金锁纠正 / 认识探测 / Sam 钩子补装（各自 self 兜底，见下方 helper） */
		mbCEOnPassageInitTicks(title);
		var V = getV();
		if (!V) { return; }
		/* 直达分支链未走全时，原始链末段可能没有结束信号；落地点若是带 location/outside
		   的世界段，说明已回到主循环，立即清 replayScene，避免锁存档拖到公交/睡觉才解除。 */
		if (mbCEHandleDirectWorldLanding(title, V)) { return; }
		if (title !== "Scene Viewer passages") { return; }
		if (V.mbCE_replayPending) { V.mbCE_replayPending = false; return; }
		if (V.replayScene && V.mbCE_replayOnce) { V.sceneViewSwitch = "MB_CE_END"; }
	} catch (e) { /* passage 收尾钩子失败必须静默，避免阻断原版段落流转 */ }
}
function hookPassageInit() {	try {
		if (typeof document === "undefined" || !document || typeof $ === "undefined" || !$) { return; }
		$(document).off(":passageinit.mbce").on(":passageinit.mbce", function (ev, passage) {
			try {
				var t = (passage && passage.title) ? passage.title : "";
				mbCEOnPassageInit(t);
			} catch (e) {}
		});
	} catch (e) {}
}
/* v2.3.5：真实宿主无全局 window.unfreezePlayerStats（它只是 SugarCube widget，经 wikifier 展开）。
   收尾通道：遗留全局包装 + wikifier 拦截 + setup.widgets 包装 + 冻结副作用观测，幂等可补装。 */
function mbCEUnfreezeReplayCleanup() {
	try {
		var V = getV();
		if (V && V.replayScene && V.mbCE_replayOnce) {
			cleanupUsedPins();
			try { V.replayScene = undefined; } catch (e) { V.replayScene = undefined; }
			try { V.mbCE_replayOnce = undefined; V.mbCE_replayPending = undefined; } catch (e) {}
		}
	} catch (e) {}
}
function mbCEInstallUnfreezeGlobal() {
	try {
		if (typeof window === "undefined" || !window) { return; }
		var orig = window.unfreezePlayerStats;
		/* 幂等判据挂在函数自身标记上：宿主把全局函数替换成新裸函数（无标记）时可重新包装；
		   window.__mbCEUnfreezeHooked 仅作已包装留痕，不再阻断重包新函数。 */
		if (typeof orig !== "function" || orig.__mbCEUnfreezeHooked) { return; }
		window.__mbCEUnfreezeHooked = true;
		window.unfreezePlayerStats = function () {
			mbCEUnfreezeReplayCleanup();
			try { return orig.apply(window, arguments); } catch (e) {}
		};
		window.unfreezePlayerStats.__mbCEUnfreezeHooked = true;
	} catch (e) {}
}
function mbCEInstallUnfreezeWikifier() {
	try {
		if (typeof window === "undefined" || !window) { return; }
		if (typeof window.wikifier !== "function" || window.wikifier.__mbCEUnfreezeHooked) { return; }
		var orig = window.wikifier;
		var WIDGET = "unfreezePlayerStats";
		window.wikifier = function () {
			var args = Array.prototype.slice.call(arguments);
			var name = String(args[0] == null ? "" : args[0]);
			if (name.indexOf(WIDGET) !== -1) { mbCEUnfreezeReplayCleanup(); }
			return orig.apply(this, args);
		};
		window.wikifier.__mbCEUnfreezeHooked = true;
		window.__mbCEUnfreezeWikifierHooked = true;
	} catch (e) {}
}
function mbCEInstallUnfreezeWidgets() {
	try {
		var S = getSetup();
		var W = S && S.widgets;
		if (!W || typeof W !== "object") { return; }
		var def = W.unfreezePlayerStats;
		if (!def || def.__mbCEUnfreezeHooked) { return; }
		if (typeof def === "function") {
			var origF = def;
			W.unfreezePlayerStats = function () {
				mbCEUnfreezeReplayCleanup();
				return origF.apply(this, arguments);
			};
			W.unfreezePlayerStats.__mbCEUnfreezeHooked = true;
		} else if (def && typeof def.handler === "function") {
			var origH = def.handler;
			def.handler = function () {
				mbCEUnfreezeReplayCleanup();
				return origH.apply(this, arguments);
			};
			def.__mbCEUnfreezeHooked = true;
		}
	} catch (e) {}
}
var mbCEWasFrozen = false;
function mbCEUnfreezeObserveSideEffect() {
	try {
		var V = getV();
		if (!V) { return; }
		var frozen = !!(V.statFreeze || (V.frozenValues && typeof V.frozenValues === "object"));
		if (mbCEWasFrozen && !frozen) { mbCEUnfreezeReplayCleanup(); }
		mbCEWasFrozen = frozen;
	} catch (e) {}
}
function hookUnfreezePlayerStats() {
	mbCEInstallUnfreezeGlobal();
	mbCEInstallUnfreezeWikifier();
	mbCEInstallUnfreezeWidgets();
}
