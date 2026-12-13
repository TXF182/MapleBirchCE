/* 职责：绝望轮回（原版 Hopeless Cycle）全局页视图。
   布局：一个顶层「绝望轮回」折叠组（全局页单开），内含 4 个二级折叠组：
   ① 进度数值（$hc 10 项） ② 囚犯状态（$prisoner 8 项 + state 枚举 + 2 开关）
   ③ 挑战与结局（26 开关 / 23 完成键 / 7 结局） ④ 高危操作（一键进线 / 跳结局 / 跨档记录 / 留痕回退）
   未进线时四组仍在，只显示说明与进线入口——面板结构稳定，不因存档状态变来变去。 */

	function mbCEHcReadPath(V, path, fallback) {
		try {
			var parts = String(path).split(".");
			var o = V;
			for (var i = 0; i < parts.length; i++) { o = o ? o[parts[i]] : null; }
			return (o === undefined || o === null) ? fallback : o;
		} catch (eRd) { return fallback; }
	}

	/* 下拉项：用 createElement 而非 new Option（后者在 jsdom / 非浏览器环境不是全局构造器） */
	function mbCEHcOpt(sel, text, value, selected) {
		var o = document.createElement("option");
		o.textContent = String(text);
		o.value = String(value);
		if (selected) { o.selected = true; }
		sel.appendChild(o);
		return o;
	}

	/* 二次确认按钮：首次点击进入待确认（3 秒），再点才执行 */
	function mbCEHcConfirmBtn(parent, label, title, run) {
		var b = el("button", "mce-btn mce-red", label);
		b.type = "button";
		b.title = title || "二次确认后执行";
		var armed = false, timer = null;
		b.addEventListener("click", function () {
			if (!armed) {
				armed = true;
				b.textContent = "再点一次确认：" + label;
				timer = setTimeout(function () { armed = false; b.textContent = label; }, 3000);
				return;
			}
			clearTimeout(timer);
			armed = false;
			b.textContent = label;
			run();
		});
		parent.appendChild(b);
		return b;
	}

	function mbCEHcNumRow(body, def) {
		var row = el("div", MCE_CLS.row);
		row.appendChild(el("label", MCE_CLS.rowLbl, def.label + "（" + def.min + "–" + def.max + "）"));
		var inp = el("input");
		inp.type = "number";
		inp.min = String(def.min); inp.max = String(def.max); inp.step = String(def.step || 1);
		inp.value = String(mbCEHcReadPath(getV(), def.path, def.init));
		inp.title = def.note || def.path;
		inp.style.width = "84px";
		var b = el("button", "mce-btn", "写入");
		b.type = "button";
		b.title = def.note || "";
		b.addEventListener("click", function () {
			/** @type {any} */
			var r = mbCEHcSetNum(def.path, inp.value);
			setStatus(r.message, r.ok ? MCE_CLS.ok : MCE_CLS.err);
			if (r.ok) { inp.value = String(r.value); }
		});
		row.appendChild(inp);
		row.appendChild(b);
		body.appendChild(row);
	}

	function mbCEHcBoolRow(body, def) {
		var row = el("div", MCE_CLS.row);
		var lab = el("label", MCE_CLS.rowLbl, def.label);
		lab.title = def.note || "";
		row.appendChild(lab);
		var cb = el("input");
		cb.type = "checkbox";
		cb.checked = mbCEHcReadPath(getV(), def.path, def.init) === true;
		cb.addEventListener("change", function () {
			var r = mbCEHcSetBool(def.path, cb.checked === true);
			setStatus(r.message, r.ok ? MCE_CLS.ok : MCE_CLS.err);
			if (!r.ok) { cb.checked = !cb.checked; }
		});
		row.appendChild(cb);
		body.appendChild(row);
	}

	function mbCEHcEnumRow(body, def) {
		var row = el("div", MCE_CLS.row);
		row.appendChild(el("label", MCE_CLS.rowLbl, def.label));
		var sel = el("select", "mce-sel");
		def.values.forEach(function (v) {
			mbCEHcOpt(sel, mbCEHcEnumZh(def.path, v), v, mbCEHcReadPath(getV(), def.path, def.init) === v);
		});
		sel.addEventListener("change", function () {
			var r = mbCEHcSetEnum(def.path, sel.value);
			setStatus(r.message, r.ok ? MCE_CLS.ok : MCE_CLS.err);
		});
		row.appendChild(sel);
		body.appendChild(row);
	}

	function mbCEHcSecNums(g) {
		var hcNums = MCE_HC_NUM_FIELDS.filter(function (f) { return f.path.indexOf("hc.") === 0; });
		var body = mceNewGroup(g, "进度数值", "$hc " + hcNums.length + " 项：嫌疑 / 时间 / 火把 / 处置 / 捷径 / 结局倒计时");
		var V = getV();
		if (!mbCEHcExists(V)) {
			body.appendChild(el("div", MCE_CLS.hint, "未进线（$hc 不存在）：数值组不可写。先到「高危操作」点「一键进线」，或读一个已进入绝望轮回的存档。"));
			return;
		}
		hcNums.forEach(function (def) { mbCEHcNumRow(body, def); });
		MCE_HC_ENUM_FIELDS.filter(function (f) { return f.path.indexOf("hc.") === 0; }).forEach(function (def) { mbCEHcEnumRow(body, def); });
		var dg = mceBtnGrid(body);
		var dr = el("button", "mce-btn", "每日状态整块清空");
		dr.type = "button";
		dr.title = "原版语义：$hc.daily = {}（跨日整块清空），不是逐项置 false；留痕可回退";
		dr.addEventListener("click", function () {
			var r = mbCEHcDailyReset();
			setStatus(r.message, r.ok ? MCE_CLS.ok : MCE_CLS.err);
			if (r.ok && typeof renderGlobal === "function") { renderGlobal(); }
		});
		dg.appendChild(dr);
		body.appendChild(mceFoldHint("范围全部取自原版 Math.clamp：suspicion 0–100、torchTime 0–11、love -20–100、health 4–30、cleanBody / cleanBandages 0–4、harmedRecently 0–24。嫌疑 ≥80 触发 confessor 审判；换新火把设 11；巡守位置 / 火把状态是枚举，写回存档的仍是原版英文键。"));
	}

	function mbCEHcSecPrisoner(g) {
		var body = mceNewGroup(g, "囚犯状态", "$prisoner：好感 / 健康 / 清洁 / 交谈 / 伤害 / 缺席惩罚 + 5 态枚举");
		var V = getV();
		if (!mbCEHcExists(V) || !V.prisoner) {
			body.appendChild(el("div", MCE_CLS.hint, "未进线（$prisoner 不存在）：囚犯组不可写。"));
			return;
		}
		MCE_HC_NUM_FIELDS.filter(function (f) { return f.path.indexOf("prisoner.") === 0; }).forEach(function (def) { mbCEHcNumRow(body, def); });
		MCE_HC_ENUM_FIELDS.filter(function (f) { return f.path.indexOf("prisoner.") === 0; }).forEach(function (def) { mbCEHcEnumRow(body, def); });
		MCE_HC_BOOL_FIELDS.filter(function (f) { return f.path.indexOf("prisoner.") === 0; }).forEach(function (def) { mbCEHcBoolRow(body, def); });

		/* 猎犬：dogs / dogsTimer 是「每只狗一项」的数组，不做数字编辑，只显示 + 复位 */
		var dinfo = mbCEHcDogsInfo();
		var drow = el("div", MCE_CLS.row);
		drow.appendChild(el("label", MCE_CLS.rowLbl, "猎犬（数组）"));
		drow.appendChild(el("span", MCE_CLS.hint, dinfo.exists
			? (dinfo.count + " 只，吵闹 " + dinfo.loud + "；计时 " + (dinfo.timer.length ? dinfo.timer.join(" / ") : "—"))
			: "未生成（dogs 不是数组）"));
		var db = el("button", "mce-btn", "猎犬复位");
		db.type = "button";
		db.title = "dogs = []、dogsTimer = [0]（原版初始化形态），留痕可回退";
		db.addEventListener("click", function () {
			var r = mbCEHcResetDogs();
			setStatus(r.message, r.ok ? MCE_CLS.ok : MCE_CLS.err);
			if (r.ok && typeof renderGlobal === "function") { renderGlobal(); }
		});
		drow.appendChild(db);
		body.appendChild(drow);

		body.appendChild(mceFoldHint("好感门槛：30 夜间事件 / 一起吃饭；45 鞭打与洗澡有反应；60 过夜与交谈。健康 ≥8 时 catatonic→awake，≥26 主教夸「你对她很好」。缺席惩罚 ≥2 会让 suspicion=100 并设 endingETimer=3（Ending E 倒计时）。"));
	}

	function mbCEHcSecChallenges(g) {
		var body = mceNewGroup(g, "挑战与结局", "26 挑战开关 / 23 完成键（值=最高结局字母） / 7 结局图鉴");
		var V = getV();
		var st = mbCEHcState();
		var grid = mceBtnGrid(body);
		var allOn = el("button", "mce-btn mce-gold", "全选 26 项");
		allOn.type = "button";
		allOn.addEventListener("click", function () { var r = mbCEHcAllChallenges(true); setStatus(r.message, r.ok ? MCE_CLS.ok : MCE_CLS.err); });
		var allOff = el("button", "mce-btn", "全不选");
		allOff.type = "button";
		allOff.addEventListener("click", function () { var r = mbCEHcAllChallenges(false); setStatus(r.message, r.ok ? MCE_CLS.ok : MCE_CLS.err); });
		grid.appendChild(allOn);
		grid.appendChild(allOff);

		if (st.challenge) {
			var box = el("div", "mce-chk-grid");
			MCE_HC_CHALLENGES.forEach(function (c) {
				var lab = el("label", "mce-chk");
				var cb = el("input");
				cb.type = "checkbox";
				cb.checked = st.challenge[c.key] === true;
				cb.title = c.key;
				cb.addEventListener("change", function () {
					var r = mbCEHcSetChallenge(c.key, cb.checked === true);
					setStatus(r.message, r.ok ? MCE_CLS.ok : MCE_CLS.err);
					if (!r.ok) { cb.checked = !cb.checked; }
				});
				lab.appendChild(cb);
				lab.appendChild(el("span", "", c.zh));
				box.appendChild(lab);
			});
			body.appendChild(box);
		} else {
			body.appendChild(el("div", MCE_CLS.hint, "本档没有 $hcChallenge（不是从「挑战选择」入口进的），开关组不可写。"));
		}

		/* 完成表：key + 字母 两个下拉，避免 23 行铺满 */
		var doneRow = el("div", MCE_CLS.row);
		doneRow.appendChild(el("label", MCE_CLS.rowLbl, "完成记录（" + st.doneCount + "/23）"));
		var selK = el("select", "mce-sel");
		MCE_HC_DONE_KEYS.forEach(function (k) { mbCEHcOpt(selK, mbCEHcChallengeZh(k), k, false); });
		var selV = el("select", "mce-sel");
		["", "S", "F", "E", "D", "C", "B", "A"].forEach(function (v) { mbCEHcOpt(selV, v === "" ? "未完成" : "最高 " + v, v, false); });
		var btnD = el("button", "mce-btn", "写入");
		btnD.type = "button";
		btnD.addEventListener("click", function () {
			var r = mbCEHcSetChallengeDone(selK.value, selV.value);
			setStatus(r.message, r.ok ? MCE_CLS.ok : MCE_CLS.err);
		});
		doneRow.appendChild(selK);
		doneRow.appendChild(selV);
		doneRow.appendChild(btnD);
		body.appendChild(doneRow);

		/* 结局图鉴：7 格状态 + 一键补齐 + 回退 */
		var endLine = el("div", MCE_CLS.hint, "结局图鉴：" + (st.endingCount ? st.endings.join(" / ") + "（" + st.endingCount + "/7）" : "0/7（S/A/B/C/D/E/F 全未达成）"));
		body.appendChild(endLine);
		var eg = mceBtnGrid(body);
		var bf = el("button", "mce-btn mce-gold", "补齐七结局 + Trials of Faith");
		bf.type = "button";
		bf.title = "只补缺失键；已有结局不改写；成就在作弊模式下由原版 earnFeat 门控，这里按 07l 先例直写";
		bf.addEventListener("click", function () { var r = mbCEHcFillEndings(); setStatus(r.message, r.ok ? MCE_CLS.ok : MCE_CLS.err); });
		eg.appendChild(bf);
		if (V.mbCE_wrote && V.mbCE_wrote["vcore:hc-endings"]) {
			var bu = el("button", "mce-btn mce-red", "回退结局补齐");
			bu.type = "button";
			bu.addEventListener("click", function () { var r = mbCEHcUndo("hc-endings"); setStatus(r.message, r.ok ? MCE_CLS.ok : MCE_CLS.err); });
			eg.appendChild(bu);
		}
		body.appendChild(mceFoldHint("真结局 S 不是独立段落：原版在 $hcEndings 含齐 F/E/D/C/B/A 后置 $hc.trueEndAvailable=true，再由真结局线授予 S。挑战完成表的值是「该挑战下达到的最高结局字母」，空串才是未完成。"));
	}

	function mbCEHcSecDanger(g) {
		var body = mceNewGroup(g, "高危操作", "进线建骨架 / 跳结局段落 / 跨存档记录 / 留痕回退（带二次确认）");
		var V = getV();
		var grid = mceBtnGrid(body);

		if (!mbCEHcExists(V)) {
			mbCEHcConfirmBtn(grid, "一键进线（建骨架）",
				"建 $hc / $prisoner / $hcChallenge / $hcChallengesCompleted，不跳段、不 morph、不冻结属性",
				function () {
					var r = mbCEHcEnter();
					setStatus(r.message, r.ok ? MCE_CLS.ok : MCE_CLS.err);
					if (r.ok && typeof renderGlobal === "function") { renderGlobal(); }
				});
		} else {
			body.appendChild(el("div", MCE_CLS.hint, "$hc 已存在：进线幂等，不提供重复建壳；要清理请用下方留痕回退。"));
		}

		var jr = el("div", MCE_CLS.row);
		jr.appendChild(el("label", MCE_CLS.rowLbl, "跳结局段落"));
		var selE = el("select", "mce-sel");
		["A", "B", "C", "D", "E", "F"].forEach(function (k) { mbCEHcOpt(selE, mbCEHcEndingZh(k), k, false); });
		jr.appendChild(selE);
		body.appendChild(jr);
		var jg = mceBtnGrid(body);
		mbCEHcConfirmBtn(jg, "跳转", "会离开当前场景并执行该结局段落，建议先存档", function () {
			var r = mbCEHcJumpEnding(selE.value);
			setStatus(r.message, r.ok ? MCE_CLS.ok : MCE_CLS.err);
		});

		var lg = mceBtnGrid(body);
		mbCEHcConfirmBtn(lg, "写跨存档结局记录", "写 localStorage[\"hopelessCycle\"]：跨存档生效，所有档都会看到已达成结局", function () {
			var r = mbCEHcWriteLegacy();
			setStatus(r.message, r.ok ? MCE_CLS.ok : MCE_CLS.err);
		});

		/* 留痕回退：逐条列出 vcore:hc-* */
		var ids = [];
		if (V.mbCE_wrote && typeof V.mbCE_wrote === "object") {
			Object.keys(V.mbCE_wrote).forEach(function (k) {
				if (k.indexOf("vcore:hc-") === 0) { ids.push(k.slice("vcore:hc-".length)); }
			});
		}
		if (ids.length) {
			body.appendChild(el("div", MCE_CLS.hint, "本档的绝望轮回留痕共 " + ids.length + " 条（逐条回退；回退后该条消失）"));
			var ug = mceBtnGrid(body);
			ids.forEach(function (id) {
				var ub = el("button", "mce-btn mce-red", "回退 " + mbCEHcTraceLabel(id));
				ub.type = "button";
				ub.title = "留痕 id：" + id;
				ub.addEventListener("click", function () {
					var r = mbCEHcUndo(id);
					setStatus(r.message, r.ok ? MCE_CLS.ok : MCE_CLS.err);
					if (r.ok && typeof renderGlobal === "function") { renderGlobal(); }
				});
				ug.appendChild(ub);
			});
		}
		body.appendChild(mceFoldHint("「一键进线」只建字段骨架，不会执行原版 <<hopelessCycleStart>> 的 freezePlayerStats / morph 男狱卒 / 清妊娠催眠——所以不会改玩家身体。要从剧情入口真正开始，仍走博物馆交付蛇女画像。"));
	}

	function mbCERenderHopelessCycle(parent) {
		var g = mceNewGroup(parent, "绝望轮回", "原版 Hopeless Cycle · 数值 / 囚犯 / 挑战 / 结局（0.5.13.8 字段直写）", true);
		var st = mbCEHcState();
		if (st.exists) {
			g.appendChild(el("div", MCE_CLS.hint,
				"当前：嫌疑 " + String(mbCEHcReadPath(getV(), "hc.suspicion", 0)) + " · 已过 " + String(mbCEHcReadPath(getV(), "hc.daysPassed", 0)) + " 天"
				+ " · 囚犯好感 " + String(mbCEHcReadPath(getV(), "prisoner.love", 0)) + " / 健康 " + String(mbCEHcReadPath(getV(), "prisoner.health", 0))
				+ " · 挑战开 " + st.challengeOn + "/26 · 完成 " + st.doneCount + "/23 · 结局 " + st.endingCount + "/7"));
		} else {
			g.appendChild(el("div", MCE_CLS.hint, "本档尚未进入绝望轮回：$hc 不存在。下方「进度数值 / 囚犯状态」暂不可写；结局图鉴与跨存档记录仍可使用。"));
		}
		mbCEHcSecNums(g);
		mbCEHcSecPrisoner(g);
		mbCEHcSecChallenges(g);
		mbCEHcSecDanger(g);
	}
