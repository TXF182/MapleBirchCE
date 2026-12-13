/* 职责：初始化与 passage 刷新钩子（从 09-exports2.js 拆出，结构门禁 S1：API 导出表增长后 403 行）。
   函数声明仍在同一 IIFE 内；09-exports2.js 末尾的 init() 调用不受段序影响。 */
	function hookRefresh() {
		var mb = resolveMB();
		if (mb && typeof mb.on === "function") {
			try {
				mb.on(":passagedisplay", function () {
					/* v2.0.0.006：言灵守卫按需起表——只有存档里开关真的开着才起 1s 定时器，
					   翻页即补齐（读档时机晚于模块加载，靠这里保证「不打开面板也生效」） */
					try { mbCEResumeTimers(); mbCEYanlingCheatBoot(); } catch (eY) {}
					/* 0.5.13.8 独立构建：注入阶段 SugarCube.setup 尚未建立，init 的 mountApi 会落到临时对象；
					   首个 passage 显示后补挂，保证 setup.mbStageCE 契约成立（幂等）。 */
					try { mbCEExportAllApi(); } catch (eM) {}
					mbCEToggleAvoidNeoOrb();
					/* v1.8.12 功能13：节流合并同一帧内的多次触发，避免面板打开时每 passage 全量重建。
					   四巡：Mod作弊 页数据只由用户点击改变——passage 自动刷新跳过该页，长时间停在该页不再被每 passage 重建拖累（第三方特效层 DOM 扫描是卡顿/闪退主因之一） */
					if (openFlag && root && document.body.contains(root)) {
						var at = root.querySelector(".mce-tabs button.mce-active");
						if (at && (at.getAttribute("data-tab") === "mods" || at.getAttribute("data-tab") === "yanling" || at.getAttribute("data-tab") === "outfit")) { return; }
						mceSchedule(render, 300, null, function () { return !!(openFlag && root && document.body.contains(root)); }); /* v2.1.2 内层 guard：300ms 窗口内失效不渲染 */
					}
				}, "mbStageCE:refresh");
			} catch (e) {}
		}
	}

	function mbCEExportAllApi() {
		/* mountApi 与枝叶导出必须成对执行：0.5.13.8 注入阶段 SugarCube.setup 尚未建立，
		   首次挂到临时对象；后续补挂正式 setup 时若只 mountApi，衣装/类型工坊等枝叶键会永久缺失。 */
		mountApi();
		mbCEExportVcore(); mbCEExportLeaf(); mbCEExportYanlingQuick(); mbCEExportYanlingPosts();
		mbCEExportOutfit(); mbCEExportPreview(); mbCEExportMine();
	}

	function init() {
		if (initialized) { return; }
		initialized = true;
		if (typeof document === "undefined") { return; }
		mbCEExportAllApi(); /* vcore + 枝叶 + 言灵 + 贴吧 + 衣装/类型工坊 + 预览 + 矿场：与 mountApi 成对，0.5.13.8 晚挂同补 */
		hookPassageOverride();
		hookPassageInit();
		hookPassageEnd(); /* v1.9.23：锚定触发判定（走到锚定地点交互时弹确认条） */
		hookUnfreezePlayerStats(); /* v1.8.19：播放结束自动清理（unfreeze = 场景播放结束，覆盖框架播放器） */
		ensureFarmState(); /* 启动兜底：存档 farm_stage 已推进但 $farm 缺失 → 补空壳，社交页不再崩 */
				mbCEPruneAveryShell();
		mbCEUiLoad(); /* v1.8.12 持久化：恢复上次页签/搜索词/折叠状态 */
		try { mbCEResumeTimers(); mbCEYanlingCheatBoot(); } catch (eY0) {} /* v2.0.0.006 言灵开关 + v2.1.18 作弊无副作用豁免：注入即补齐（钩子不落档，读档后重装） */
		/* v2.3.0 玩家的游戏：特质注册到基础 traits + 财神金钱钩子幂等补装（失败不阻断启动） */
		try { mbCEPGRegisterTrait(); mbCEPGInstallMoneyHook(); } catch (ePG0) {}
		mbCEHookErrors(); /* v1.8.12 错误收集器：window error + console.error 进面板 */
		mbCEFrameworkGateOnce(); /* v2.1.2 框架版本闸门：注入即体检，结论挂 window.__mceFrameworkGate（01c-fwgate.js） */
		if (document.body) {
			ensureDom();
			hookRefresh(); mbCEShell4Init(); /* v2.2.1 装饰层一次性初始化（外观开关/边饰/抽屉/滚动摘blur/aria+roving+Esc，函数体带热重载守卫） */
		} else {
			document.addEventListener("DOMContentLoaded", function () {
				ensureDom();
				hookRefresh(); mbCEShell4Init();
			});
		}
	}

