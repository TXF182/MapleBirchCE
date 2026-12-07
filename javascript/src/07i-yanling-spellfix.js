	/* 职责：言灵页「原帖补遗」动作 —— 玩家转化 build / 开卷有益 / 衣柜容量 / 回自控 +200。
	   2026-12-07 从 07i-yanling-actions.js 拆出（结构门禁 S1：actions 479/400）；语义与取证注释保留在动作旁。 */

	/* 原帖补遗：玩家转化 build（原帖逐条 `$angelbuild = 100`）。
	   只保留原版 7 项：wolf/cat/cow/bird/fox/angel/demon（angelbuild 182180、wolfbuild 182539 等）。
	   maplebirch NewWorld 注入的 14 项（龙/蜂/羊/鹿/熊/蜥蜴/海豚/狗/鱼/浣熊/马/蜘蛛/蛙/猪）没有对应模组时没有读取方，
	   已从面板移除；`$fallenangelbuild` 在原版 0 命中（fallenangel 只有阶段值，没有 build），不提供。
	   原版 7 项允许在旧档缺键时补建。 */
	var mbCEYanlingBuildMap = {
		wolf: "狼", cat: "猫", cow: "牛", bird: "鸟", fox: "狐", angel: "天使", demon: "恶魔"
	};
	/* 拆出两个小 helper 压复杂度（棘轮 complexity >10 计数；主函数只保留守卫与写入） */
	function mbCEYanlingBuildKey(name) {
		return String(name || "").toLowerCase();
	}
	function mbCEYanlingBuildNum(value) {
		var n = Number(value);
		if (!(n >= 0 && n <= 100)) { return null; }
		return Math.floor(n);
	}
	function mbCEYanlingBuild(name, value) {
		try {
			var V = getV();
			if (!V) { return { ok: false, msg: "存档变量不可用" }; }
			var key = mbCEYanlingBuildKey(name);
			if (!mbCEYanlingBuildMap[key]) { return { ok: false, msg: "未知转化：" + String(name) }; }
			var n = mbCEYanlingBuildNum(value);
			if (n === null) { return { ok: false, msg: "转化 build 只接受 0–100（收到 " + String(value) + "）" }; }
			var path = key + "build", before = V[path];
			if (before !== undefined && typeof before !== "number") {
				return { ok: false, msg: "存档里的 $" + path + " 不是数字，拒绝覆盖" };
			}
			V[path] = n;
			mbCEYanlingTrace("build", { path: path, value: before }, { path: path, value: n });
			return { ok: true, msg: "玩家「" + mbCEYanlingBuildMap[key] + "」转化 build 已设为 " + n + "（$" + path + "，原 " + String(before) + "）" };
		} catch (e) { return { ok: false, msg: "写入异常：" + mbCEYanlingErr(e) }; }
	}

	/* 开卷有益的前置校验：返回第一个坏字段名；全部合法返回 null。拆出主函数以控制复杂度棘轮。 */
	function mbCEYanlingAcademicBad(V, keys) {
		for (var i = 0; i < keys.length; i++) {
			var k = keys[i];
			if (V[k] !== undefined && (typeof V[k] !== "number" || !isFinite(V[k]))) { return k; }
		}
		return null;
	}
	/* 原帖「开卷有益」：四科考试进度 +20（原版 200 上限，L77159-77194 周结算阈值），四科星标 +1（0–3） */
	function mbCEYanlingAcademic() {
		try {
			var V = getV();
			if (!V) { return { ok: false, msg: "存档变量不可用" }; }
			var exams = ["science", "maths", "english", "history"], before = {}, after = {}, i, k, keys = [];
			for (i = 0; i < exams.length; i++) { keys.push(exams[i] + "_exam", exams[i] + "_star"); }
			/* 先整组校验，再统一写入：坏字段不能被静默当成 0，也不能写了一半才报错。 */
			var bad = mbCEYanlingAcademicBad(V, keys);
			if (bad) { return { ok: false, msg: "学科进度 / 星标字段类型异常（$" + bad + "），拒绝写入" }; }
			for (i = 0; i < exams.length; i++) {
				k = exams[i] + "_exam";
				before[k] = V[k];
				if (V[k] === undefined) { V[k] = 0; }
				V[k] = Math.min(200, V[k] + 20);
				after[k] = V[k];
				k = exams[i] + "_star";
				before[k] = V[k];
				if (V[k] === undefined) { V[k] = 0; }
				V[k] = Math.min(3, V[k] + 1);
				after[k] = V[k];
			}
			mbCEYanlingTrace("academic", before, after);
			return { ok: true, msg: "开卷有益：四科考试 +20（上限 200），四科星标 +1（上限 3）" };
		} catch (e) { return { ok: false, msg: "写入异常：" + mbCEYanlingErr(e) }; }
	}

	/* 原帖 `V.wardrobe.space = 1000`：只写衣柜容量；原版 wardrobeSpaceUpdater() 只在家具变更时重算（L65427-65439） */
	function mbCEYanlingWardrobe() {
		try {
			var V = getV();
			if (!V) { return { ok: false, msg: "存档变量不可用" }; }
			if (!V.wardrobe || typeof V.wardrobe !== "object") { return { ok: false, msg: "本存档无 $wardrobe 对象（尚未解锁衣柜？）" }; }
			var before = V.wardrobe.space;
			V.wardrobe.space = 1000;
			mbCEYanlingTrace("wardrobe_space", before, 1000);
			return { ok: true, msg: "衣柜容量已写为 1000（原 " + String(before) + "；换衣柜家具时原版会按家具重算覆盖）" };
		} catch (e) { return { ok: false, msg: "写入异常：" + mbCEYanlingErr(e) }; }
	}

	/* 原帖「回归自控」：`$control += 200`；原版 control 0–1000（L182681 / 负面状态归零） */
	function mbCEYanlingControl200() {
		try {
			var V = getV();
			if (!V) { return { ok: false, msg: "存档变量不可用" }; }
			if (typeof V.control !== "number") { return { ok: false, msg: "本存档无 $control 数值" }; }
			var before = V.control;
			V.control = Math.min(1000, V.control + 200);
			mbCEYanlingTrace("control_200", before, V.control);
			return { ok: true, msg: "自控 +200：" + before + " → " + V.control + "（上限 1000）" };
		} catch (e) { return { ok: false, msg: "写入异常：" + mbCEYanlingErr(e) }; }
	}

	/* 原帖 9 楼「招财」：`$money += 88800`（后两位是小数位，即 £888）。
	   原版 $money 初始化 500（L182008），缺失/非数字时拒绝，避免 += 写出 NaN。 */
	function mbCEYanlingMoney() {
		try {
			var V = getV();
			if (!V) { return { ok: false, msg: "存档变量不可用" }; }
			if (typeof V.money !== "number" || !isFinite(V.money)) { return { ok: false, msg: "本存档无有效 $money 数值，拒绝写入" }; }
			var before = V.money;
			V.money = before + 88800;
			mbCEYanlingTrace("money", before, V.money);
			return { ok: true, msg: "招财 +£888：" + before + " → " + V.money + "（整数按便士计）" };
		} catch (e) { return { ok: false, msg: "写入异常：" + mbCEYanlingErr(e) }; }
	}

	/* 原帖 21 楼「来瓶胡椒喷雾」：`$spray += 1` + `$spraymax += 1`。
	   原版 spray() 末尾 `V.spray = Math.clamp(V.spray, 0, V.spraymax)`（L165367-165384），这里同口径钳制。 */
	function mbCEYanlingSpray() {
		try {
			var V = getV();
			if (!V) { return { ok: false, msg: "存档变量不可用" }; }
			if (typeof V.spray !== "number" || typeof V.spraymax !== "number") { return { ok: false, msg: "本存档无 $spray / $spraymax 数值" }; }
			var before = { spray: V.spray, spraymax: V.spraymax };
			V.spraymax = V.spraymax + 1;
			V.spray = Math.min(V.spraymax, Math.max(0, V.spray + 1));
			mbCEYanlingTrace("spray_add", before, { spray: V.spray, spraymax: V.spraymax });
			return { ok: true, msg: "胡椒喷雾 +1：弹药 " + before.spray + " → " + V.spray + "，上限 " + before.spraymax + " → " + V.spraymax };
		} catch (e) { return { ok: false, msg: "写入异常：" + mbCEYanlingErr(e) }; }
	}

	/* 原帖 21 楼「增加胡椒喷雾上限」：只扩 $spraymax，不补弹药；弹药按新上限回夹。 */
	function mbCEYanlingSprayMax() {
		try {
			var V = getV();
			if (!V) { return { ok: false, msg: "存档变量不可用" }; }
			if (typeof V.spray !== "number" || typeof V.spraymax !== "number") { return { ok: false, msg: "本存档无 $spray / $spraymax 数值" }; }
			var before = V.spraymax;
			V.spraymax = V.spraymax + 1;
			V.spray = Math.min(V.spraymax, Math.max(0, V.spray));
			mbCEYanlingTrace("spray_max", before, V.spraymax);
			return { ok: true, msg: "胡椒喷雾上限 +1：" + before + " → " + V.spraymax + "（弹药不增加）" };
		} catch (e) { return { ok: false, msg: "写入异常：" + mbCEYanlingErr(e) }; }
	}

	/* 其他来源补遗：作弊扩展快捷言灵「喷雾补满」——`$spray = $spraymax`。
	   原版 spray() 末尾按 0–spraymax 回夹（L165367-165384）；这里只补弹药，不改上限。 */
	function mbCEYanlingSprayFill() {
		try {
			var V = getV();
			if (!V) { return { ok: false, msg: "存档变量不可用" }; }
			if (typeof V.spray !== "number" || typeof V.spraymax !== "number" || !isFinite(V.spray) || !isFinite(V.spraymax) || V.spraymax < 0) {
				return { ok: false, msg: "本存档无有效 $spray / $spraymax 数值" };
			}
			var before = V.spray;
			V.spray = V.spraymax;
			mbCEYanlingTrace("spray_fill", before, V.spray);
			return { ok: true, msg: "胡椒喷雾补满：" + before + " → " + V.spray + "（上限不变）" };
		} catch (e) { return { ok: false, msg: "写入异常：" + mbCEYanlingErr(e) }; }
	}

	/* 其他来源补遗：作弊扩展「去催眠特质」——只清叫喊/掩护/淫癖三项，
	   保留好奇（devotion）与暗示（suggestion）。原版这三项是数值等级（L225673 / L202829 / L219071），
	   对应计时器桶在 $hypnosisTimers（L78545-78550），一并删除，避免残留冷却。 */
	var mbCEYanlingHypnoKeys = ["scream", "cover", "deviancy"];
	function mbCEYanlingHypnoBox(v) {
		return !!v && typeof v === "object" && !Array.isArray(v);
	}
	function mbCEYanlingHypnoClear(traits, timers, removed) {
		for (var i = 0; i < mbCEYanlingHypnoKeys.length; i++) {
			var k = mbCEYanlingHypnoKeys[i];
			if (!Object.prototype.hasOwnProperty.call(traits, k)) { continue; }
			delete traits[k];
			if (timers && Object.prototype.hasOwnProperty.call(timers, k)) { delete timers[k]; }
			removed.push(k);
		}
	}
	function mbCEYanlingHypnoTraits() {
		try {
			var V = getV();
			if (!V) { return { ok: false, msg: "存档变量不可用" }; }
			var traits = V.hypnosis_traits;
			if (!mbCEYanlingHypnoBox(traits)) { return { ok: false, msg: "本存档无 $hypnosis_traits 对象" }; }
			var timers = mbCEYanlingHypnoBox(V.hypnosisTimers) ? V.hypnosisTimers : null;
			var removed = [];
			mbCEYanlingHypnoClear(traits, timers, removed);
			if (!removed.length) { return { ok: false, msg: "没有可清除的叫喊/掩护/淫癖催眠特质" }; }
			mbCEYanlingTrace("hypno_traits", { keys: removed.slice() }, { removed: removed });
			return { ok: true, msg: "已清除催眠特质：" + removed.join(" / ") + "（保留好奇/暗示）" };
		} catch (e) { return { ok: false, msg: "写入异常：" + mbCEYanlingErr(e) }; }
	}

	/* 其他来源补遗：作弊扩展「神殿贞洁誓言」——`$player.virginity.temple = true`。
	   原版神殿誓言用 true 表示未破（L312150 / L420357）；这里不补 $templePromised，避免伪造 NPC 约定。 */
	function mbCEYanlingTempleVow() {
		try {
			var V = getV();
			if (!V) { return { ok: false, msg: "存档变量不可用" }; }
			var pl = V.player;
			if (!pl || !pl.virginity || typeof pl.virginity !== "object") { return { ok: false, msg: "本存档无 $player.virginity 对象" }; }
			var before = pl.virginity.temple;
			pl.virginity.temple = true;
			mbCEYanlingTrace("temple_vow", before, true);
			return { ok: true, msg: "神殿贞洁誓言已恢复（原 " + String(before) + "；不补 $templePromised）" };
		} catch (e) { return { ok: false, msg: "写入异常：" + mbCEYanlingErr(e) }; }
	}
	/* 原帖 21 楼「无限胡椒喷雾」：`$infinitespray = 1`；原帖备注「开启必须保证至少有一个喷雾」。
	   原版初始化 0（L182531），以真值判定；关闭写回 0，保留可逆。 */
	function mbCEYanlingSprayInfinite() {
		try {
			var V = getV();
			if (!V) { return { ok: false, msg: "存档变量不可用" }; }
			if (typeof V.spray !== "number") { return { ok: false, msg: "本存档无 $spray 数值" }; }
			var before = V.infinitespray;
			var cur = (before === true || Number(before) === 1);
			if (!cur && !(V.spray >= 1)) { return { ok: false, msg: "至少要有 1 瓶胡椒喷雾才能开启无限（原帖备注）" }; }
			V.infinitespray = cur ? 0 : 1;
			mbCEYanlingTrace("spray_infinite", before, V.infinitespray);
			return { ok: true, msg: "无限胡椒喷雾已" + (cur ? "关闭" : "开启") + "（$infinitespray " + String(before) + " → " + V.infinitespray + "）" };
		} catch (e) { return { ok: false, msg: "写入异常：" + mbCEYanlingErr(e) }; }
	}
