/* 职责：全局页 ⑧-1 犯罪档案「按罪名编辑」数据层（v2.2.0 前移至独立分片，避免 07l 视图超 400 行）。
   原版 $crime[type] 结构三版一致：10 类 × current/history/daily/count/countHistory。
   关键约束：单罪名写入必须直改 $crime[type][field]，不能走 C.crime[type+"Count"] setter（会联动改 count）；
   回退走玩家面板通道 cheatWriteValue("player-self","p:crime.<type>.<field>",…) + undoCheatModValue，
   回退中心自动带「取消锁定 + 还原」。 */
	var MCE_VANILLA_CRIME_ZH = {
		assault: "袭击", coercion: "胁迫", destruction: "毁坏财物", exposure: "公然暴露",
		obstruction: "妨害司法", prostitution: "卖淫", resisting: "拒捕", thievery: "盗窃",
		petty: "小偷小摸", trespassing: "非法闯入"
	};
	var MCE_VANILLA_CRIME_FIELDS = [
		{ key: "current", zh: "当前证据", min: 0, max: 10000, advanced: false, hint: "该罪名的现存罪值（原版 0–10000）" },
		{ key: "history", zh: "历史案底", min: 0, max: 999999, advanced: false, hint: "警方可见的案底（原版无官方硬上限）" },
		{ key: "daily", zh: "当日新增", min: 0, max: 10000, advanced: true, hint: "当日新增罪值" },
		{ key: "count", zh: "当前次数", min: 0, max: 999999, advanced: true, hint: "该罪名当前累计次数（非负整数）" },
		{ key: "countHistory", zh: "案底次数", min: 0, max: 999999, advanced: true, hint: "该罪名历史案底次数（非负整数）" }
	];
	function mbCEVanillaCrimeTypeZh(type) {
		var t = String(type || "");
		return MCE_VANILLA_CRIME_ZH[t] || t;
	}
	function mbCEVanillaCrimeFieldZh(field) {
		var f = String(field || "");
		for (var i = 0; i < MCE_VANILLA_CRIME_FIELDS.length; i++) {
			if (MCE_VANILLA_CRIME_FIELDS[i].key === f) { return MCE_VANILLA_CRIME_FIELDS[i].zh; }
		}
		return f;
	}
	function mbCEVanillaCrimeFieldSpec(field) {
		for (var i = 0; i < MCE_VANILLA_CRIME_FIELDS.length; i++) {
			if (MCE_VANILLA_CRIME_FIELDS[i].key === field) { return MCE_VANILLA_CRIME_FIELDS[i]; }
		}
		return null;
	}
	/* 回退/锁定标签：crime.<type>.<field> → 「犯罪证据 · 盗窃 · 当前证据」 */
	function mbCEVanillaCrimeItemLabel(path) {
		var p = String(path || "");
		if (p.indexOf("crime.") !== 0) { return ""; }
		var parts = p.split(".");
		if (parts.length < 3) { return "犯罪证据"; }
		return "犯罪证据 · " + mbCEVanillaCrimeTypeZh(parts[1]) + " · " + mbCEVanillaCrimeFieldZh(parts[2]);
	}
	function mbCEVanillaCrimeRawVal(txt, cur) {
		var rel = /^([+-])\s*(\d+(?:\.\d+)?)$/.exec(txt);
		if (rel) {
			var base = (typeof cur === "number" && isFinite(cur)) ? cur : 0;
			return rel[1] === "+" ? base + Number(rel[2]) : base - Number(rel[2]);
		}
		return /^-?\d+(?:\.\d+)?$/.test(txt) ? Number(txt) : null;
	}
	function mbCEVanillaCrimeParseTarget(raw, cur, spec) {
		var txt = String(raw == null ? "" : raw).trim();
		if (!txt) { return { ok: false, message: "请输入目标值" }; }
		var val = mbCEVanillaCrimeRawVal(txt, cur);
		if (val === null || !isFinite(val)) { return { ok: false, message: "数值格式无效：" + txt }; }
		if (Math.floor(val) !== val) { return { ok: false, message: "犯罪证据/次数必须是整数" }; }
		if (val < spec.min) { return { ok: false, message: "不能低于 " + spec.min }; }
		return { ok: true, value: val };
	}
	function mbCEVanillaCrimeCheckTarget(V, t, f) {
		if (!V) { return "存档变量不可用（游戏尚未就绪）"; }
		if (!mbCEVanillaCrimeFieldSpec(f)) { return "未知犯罪字段：" + f; }
		if (!V.crime || typeof V.crime !== "object") { return "未找到 $crime（该存档没有犯罪记录结构）"; }
		if (!V.crime[t] || typeof V.crime[t] !== "object") { return "该罪名结构不存在：" + t; }
		return "";
	}
	function mbCEVanillaCrimeSetField(type, field, raw) {
		try {
			var V = getV();
			if (!V) { return { ok: false, message: "存档变量不可用（游戏尚未就绪）" }; }
			var t = String(type || ""), f = String(field || "");
			var bad = mbCEVanillaCrimeCheckTarget(V, t, f);
			if (bad) { return { ok: false, message: bad }; }
			var spec = mbCEVanillaCrimeFieldSpec(f);
			if (!spec) { return { ok: false, message: "未知犯罪字段：" + f }; }
			var p = mbCEVanillaCrimeParseTarget(raw, V.crime[t][f], spec);
			if (!p.ok) { return p; }
			var path = "crime." + t + "." + f;
			var r = cheatWriteValue("player-self", "p:" + path, "value_set", path, p.value, "number", spec.min, spec.max);
			if (r && r.ok) {
				r.message = "已写入「" + mbCEVanillaCrimeTypeZh(t) + " · " + spec.zh + "」= " + p.value + "（直写 $crime，不联动 count）";
			}
			return r;
		} catch (e) { return { ok: false, message: "写入异常：" + mbCEErr(e) }; }
	}
	function mbCEVanillaCrimeLockBefore(V, path) {
		var lrec = V && V.mbCE_wrote ? V.mbCE_wrote["lock:" + path] : null;
		return (lrec && lrec.type === "lock") ? lrec.before : undefined;
	}
	function mbCEVanillaCrimeLockOff(path) {
		if (typeof mbCELockHas === "function" && mbCELockHas(path) && typeof mbCELockRemove === "function") {
			var lr = mbCELockRemove(path);
			return { had: true, off: !!(lr && lr.ok) };
		}
		return { had: false, off: true };
	}
	function mbCEVanillaCrimeDropLockTrace(V, path) {
		if (V && V.mbCE_wrote) { try { delete V.mbCE_wrote["lock:" + path]; } catch (eD) {} }
	}
	function mbCEVanillaCrimeUndoLockOnly(V, path, lockBefore) {
		setPathVal(V, path, lockBefore);
		mbCEVanillaCrimeDropLockTrace(V, path);
		return { ok: true, message: "已回退「" + mbCEVanillaCrimeItemLabel(path).replace(/^犯罪证据 · /, "") + "」到锁定前值 " + lockBefore + "，并解除锁定" };
	}
	function mbCEVanillaCrimeUndoLockFallback(V, path, lockBefore, lo) {
		if (!lo.had || lockBefore === undefined || !lo.off) { return null; }
		return mbCEVanillaCrimeUndoLockOnly(V, path, lockBefore);
	}
	function mbCEVanillaCrimeFieldUndo(type, field) {
		try {
			var V = getV();
			var path = "crime." + String(type || "") + "." + String(field || "");
			var lockBefore = mbCEVanillaCrimeLockBefore(V, path);
			var lo = mbCEVanillaCrimeLockOff(path);
			var r = undoCheatModValue("player-self", "p:" + path);
			if (r && r.ok) {
				mbCEVanillaCrimeDropLockTrace(V, path);
				r.message = (r.message || "已回退") + (lo.off ? "（并解除锁定）" : "（注意：锁定未能解除）");
				return r;
			}
			var fb = mbCEVanillaCrimeUndoLockFallback(V, path, lockBefore, lo);
			if (fb) { return fb; }
			return r || { ok: false, message: "该字段没有可回退的留痕" };
		} catch (e) { return { ok: false, message: "回退异常：" + mbCEErr(e) }; }
	}
	function mbCEVanillaCrimeLockDepsOk() {
		return typeof mbCELockHas === "function" && typeof mbCELockSet === "function" && typeof mbCELockRemove === "function";
	}
	function mbCEVanillaCrimeCurrent(type, field) {
		var V = getV();
		var obj = V && V.crime ? V.crime[type] : null;
		return obj ? obj[field] : undefined;
	}
	function mbCEVanillaCrimeFieldLock(type, field, raw) {
		try {
			if (!mbCEVanillaCrimeLockDepsOk()) {
				return { ok: false, message: "锁定模块未加载（07f-lock.js）" };
			}
			var path = "crime." + String(type || "") + "." + String(field || "");
			if (mbCELockHas(path)) { return mbCELockRemove(path); }
			var spec = mbCEVanillaCrimeFieldSpec(field);
			if (!spec) { return { ok: false, message: "未知犯罪字段：" + String(field) }; }
			var cur = mbCEVanillaCrimeCurrent(type, field);
			var p = mbCEVanillaCrimeParseTarget(raw, cur, spec);
			if (!p.ok) { return p; }
			return mbCELockSet(path, p.value);
		} catch (e) { return { ok: false, message: "锁定异常：" + mbCEErr(e) }; }
	}
