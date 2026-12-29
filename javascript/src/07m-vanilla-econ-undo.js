/* 职责：07m 五项直写的回退处理器（vcore-econ 留痕落地；拆分原因为结构门禁 S1 单段 400 行）。
   由 mbCEVanillaExtUndo 在未知 kind 处委派；未知 kind 返回 null。 */

/* ---------- 回退（由 mbCEVanillaExtUndo 在未知 kind 处委派；未知 kind 返回 null） ----------
	   每种 kind 一个处理器，避免一个巨型 if 链把复杂度顶穿 lint 棘轮。 */
	function mbCEVanillaEconUndoRentMoney(V, b) {
		var rk = b.key || "rentmoney";
		var rv = b[rk] !== undefined ? b[rk] : b.rentmoney;
		if (rv === undefined || rv === null) {
			mbCEVanillaDelete(V, rk);
		} else {
			mbCEVanillaSet(V, rk, Number(rv) || 0);
		}
		return rv;
	}
	var MB_CE_ECON_UNDO = {
		"rent-days": function (V, b, key) {
			var rk = b.key || "renttime";
			var rv = b[rk];
			if (b.had === false || rv === undefined) { mbCEVanillaDelete(V, rk); } else { mbCEVanillaSet(V, rk, rv); }
			delete V.mbCE_wrote[key];
			return { ok: true, message: "已还原租期倒计时为 " + (rv === undefined ? "未设置" : rv + " 天") };
		},
		"rent-debt": function (V, b, key) {
			if (b.had === false) { mbCEVanillaDelete(V, "baileyRefusedToPayTotal"); }
			else { mbCEVanillaSet(V, "baileyRefusedToPayTotal", Number(b.debt) || 0); }
			delete V.mbCE_wrote[key];
			return { ok: true, message: "已还原欠租为 " + mbCEVanillaEconFmt(Number(b.debt) || 0) };
		},
		"rent-money": function (V, b, key) {
			var rv = mbCEVanillaEconUndoRentMoney(V, b);
			delete V.mbCE_wrote[key];
			return { ok: true, message: "已还原每周租金为 " + (rv === undefined || rv === null ? "未设置" : mbCEVanillaEconFmt(rv)) };
		},
		"rent-lock": function (V, b, key) {
			var hadLock = !!b.lock && typeof b.lock === "object";
			if (hadLock) {
				V.mbCE_rentLock = mbCEVanillaEconClone(b.lock);
			} else {
				try { delete V.mbCE_rentLock; } catch (e5) {}
			}
			mbCEVanillaEconUndoRentMoney(V, b);
			delete V.mbCE_wrote[key];
			return { ok: true, message: hadLock ? "已还原租金锁（锁定 " + mbCEVanillaEconFmt(b.lock.money) + "）" : "已还原为未锁定状态" };
		},
		"school": function (V, b, key) {
			if (V.daily && V.daily.school && b.attended) { V.daily.school.attended = mbCEVanillaEconClone(b.attended); }
			if (b.missed === undefined || b.missed === null) {
				try { delete V.schoolLessonsMissed; } catch (e2) {}
			} else {
				V.schoolLessonsMissed = mbCEVanillaEconClone(b.missed);
			}
			delete V.mbCE_wrote[key];
			return { ok: true, message: "已还原今日出勤与旷课计数" };
		},
		"farm": function (V, b, key) {
			if (!V.plots || typeof V.plots !== "object") { return { ok: false, message: "农场地块已不在，无法回退" }; }
			V.plots[b.loc] = mbCEVanillaEconClone(b.plots);
			delete V.mbCE_wrote[key];
			return { ok: true, message: "已还原「" + mbCEVanillaEconPlotZh(b.loc) + "」的地块状态" };
		},
		"condoms": function (V, b, key) {
			if (b.condoms === undefined) { try { delete V.condoms; } catch (e3) {} } else { V.condoms = b.condoms; }
			delete V.mbCE_wrote[key];
			return { ok: true, message: "已还原避孕套数量为 " + (b.condoms === undefined ? "未设置" : b.condoms + " 个") };
		},
		"tattoo": function (V, b, key) {
			if (!V.skin || typeof V.skin !== "object") { return { ok: false, message: "皮肤数据已不在，无法回退" }; }
			if (b.had === false) {
				/* v2.2.0 样式直写：写入前该部位在存档里不存在 → 回退是删除，不是还原成 undefined */
				try { delete V.skin[b.part]; } catch (eT0) { void eT0; }
				delete V.mbCE_wrote[key];
				return { ok: true, message: "已移除「" + mbCEVanillaEconBodyZh(b.part) + "」的纹身（该部位原档不存在）" };
			}
			V.skin[b.part] = mbCEVanillaEconClone(b.value);
			delete V.mbCE_wrote[key];
			return { ok: true, message: "已还原「" + mbCEVanillaEconBodyZh(b.part) + "」的皮肤数据" };
		},
		"tattoo-all": function (V, b, key) {
			V.skin = mbCEVanillaEconClone(b.skin);
			delete V.mbCE_wrote[key];
			return { ok: true, message: "已还原全部皮肤数据" };
		},
		/* v2.2.9 涂鸦留痕（单部位 / 全部 / 图像开关）；旧 tattoo / tattoo-all 保留兼容老存档 */
		"bodywriting": function (V, b, key) {
			if (!V.skin || typeof V.skin !== "object") { return { ok: false, message: "皮肤数据已不在，无法回退" }; }
			if (b.had === false) {
				try { delete V.skin[b.part]; } catch (eBw0) { void eBw0; }
				delete V.mbCE_wrote[key];
				return { ok: true, message: "已移除「" + mbCEVanillaEconBodyZh(b.part) + "」的涂写（该部位原档不存在）" };
			}
			V.skin[b.part] = mbCEVanillaEconClone(b.value);
			delete V.mbCE_wrote[key];
			return { ok: true, message: "已还原「" + mbCEVanillaEconBodyZh(b.part) + "」的皮肤数据" };
		},
		"bodywriting-all": function (V, b, key) {
			V.skin = mbCEVanillaEconClone(b.skin);
			delete V.mbCE_wrote[key];
			return { ok: true, message: "已还原全部皮肤数据（涂鸦 / 纹身）" };
		},
		"bodywriting-images": function (V, b, key) {
			if (!V.options || typeof V.options !== "object") { V.options = {}; }
			if (b.value === undefined || b.value === null) {
				try { delete V.options.bodywritingImages; } catch (eBw1) { void eBw1; }
			} else {
				V.options.bodywritingImages = b.value;
			}
			delete V.mbCE_wrote[key];
			return { ok: true, message: "已还原身体涂鸦图像开关为 " + ((b.value === undefined || b.value === null) ? "未设置" : b.value) };
		}
	};
	function mbCEVanillaEconUndo(id, b, key) {
		var V = getV();
		if (!V || !b || typeof b !== "object") { return null; }
		var fn = MB_CE_ECON_UNDO[String(b.kind || "")];
		return typeof fn === "function" ? fn(V, b, key) : null;
	}
