/* 职责：适配器写入前的父宿主自动初始化（模组剧情未推进时直接补齐状态，不再拒绝写入） */

	/* 宿主自动初始化入口：cheatWriteValue / cheatWriteListValue 在父链缺失（reason="parent"）时调用。
	   1) maplebirch 模块（枯木逢春 / 归途之书等）：确认该根是已注册模块后触发框架公开事件 :variable，
	      各模块 preInit 注册的 fill(V) 会按自身 StateTemplates 补齐完整默认状态（比手造局部对象安全）；
	   2) 已知轻量宿主（DOL-Optimization / DoLSims / Cattery / MoreFarm / featsBoosts）：
	      通过 CHEAT_HOST_INITS 前缀注册表按模组默认结构补齐。
	   仅补父对象，具体目标叶子仍由调用方写入；初始化后路径仍不可解析或对象类型损坏则返回 false，
	   保持原拒绝语义，避免写入半截结构把存档改坏。 */
	function mbCEInvokeMaplebirchFill(mod, V) {
		if (mod && typeof mod.fill === "function") {
			try { mod.fill(V); return true; } catch (e) { return false; }
		}
		return false;
	}
	function mbCETriggerMaplebirchVariable(mb) {
		if (!mb || typeof mb.trigger !== "function") { return false; }
		try {
			var p = mb.trigger(":variable");
			if (p && typeof p.catch === "function") { p.catch(function () {}); }
			return true;
		} catch (e) { return false; }
	}
	function mbCETryInitMaplebirch(V, path, allowVanilla) {
		var mb = (typeof window !== "undefined") ? window.maplebirch : null;
		if (!mb || typeof mb.get !== "function") { return false; }
		var rootKey = String(path).split(".")[0];
		var mod = null;
		try { mod = mb.get(rootKey); } catch (e1) { mod = null; }
		if (!mod) { return false; } /* 未注册/已禁用模块不强行造状态 */
		var triggered = mbCETriggerMaplebirchVariable(mb);
		if (!triggered) { mbCEInvokeMaplebirchFill(mod, V); }
		if (cheatResolvePath(path, allowVanilla).ok === true) { return true; }
		/* 某些静态/早期加载场景监听器未注册：再试模块自身 fill(V) 兜底 */
		if (triggered) { mbCEInvokeMaplebirchFill(mod, V); }
		return cheatResolvePath(path, allowVanilla).ok === true;
	}
	function mbCETryInitRegisteredHost(V, path, allowVanilla) {
		if (typeof CHEAT_HOST_INITS !== "object" || !CHEAT_HOST_INITS) { return false; }
		var raw = String(path);
		var keys = Object.keys(CHEAT_HOST_INITS).sort(function (a, b) { return b.length - a.length; }); /* 长前缀优先 */
		for (var i = 0; i < keys.length; i++) {
			var pre = keys[i];
			if (raw !== pre && raw.indexOf(pre + ".") !== 0) { continue; }
			try {
				var fn = CHEAT_HOST_INITS[pre];
				if (typeof fn === "function" && fn(V, raw.split(".")) === true && cheatResolvePath(path, allowVanilla).ok === true) { return true; }
			} catch (e2) { /* 单个初始化器失败不影响后续 */ }
		}
		return false;
	}
	function mbCETryInitCheatHost(V, path, allowVanilla) {
		if (!V || !path) { return false; }
		try {
			if (mbCETryInitMaplebirch(V, path, allowVanilla)) { return true; }
		} catch (e3) { /* 框架对象异常时继续尝试已知宿主 */ }
		try { return mbCETryInitRegisteredHost(V, path, allowVanilla); } catch (e4) { return false; }
	}
