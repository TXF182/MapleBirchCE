	/* v2.4.5 自动维护状态文案：08-npc-traits2 触 400 行上限后拆段；
	   把门控原因 / 未交付 / 未初始化等返回字段翻成一句玩家能读懂的提示。
	   拆成小函数是为了不新增 >10 复杂度的函数（lint 棘轮只减不增）。 */
	function mcAutoMaintStatusText(it, r) {
		if (r.error) { return it.name + "执行失败：" + r.error; }
		if (r.skipped) {
			var why = r.skipReason === "fate-locked" ? "艾弗里已放逐或坠落" : (r.skipReason === "mansion-missing" ? "艾弗里庄园尚未开启" : "艾弗里关系未确立");
			return it.name + "已开启（本次跳过：" + why + "）";
		}
		if (it.key === "feed") { return r.missed ? it.name + "已开启，本次无菜可喂（未执行投喂）" : it.name + "已开启，本次已喂食：" + r.fed; }
		if (it.key === "farm") { return mcMaintFarmStatusText(it, r); }
		if (it.key === "temple") { return mcMaintTempleStatusText(it, r); }
		if (it.key === "eden") { return mcMaintEdenStatusText(it, r); }
		if (it.key === "restock") { return mcMaintRestockStatusText(it, r); }
		if (it.key === "clean") { return mcMaintCleanStatusText(it, r); }
		return it.name + "已开启，本次执行完成";
	}
	function mcMaintFarmStatusText(it, r) {
		var fp = [];
		if (r.beasts) { fp.push("锁满 " + r.beasts + " 只"); }
		if (r.harvested) { fp.push("收获 " + r.harvested + " 类库存"); }
		if (r.failed) { fp.push(r.failed + " 类未交付，库存保留"); }
		var guard = mcMaintFarmGuardText(r);
		if (guard) { fp.push(guard); }
		var stock = mcMaintFarmStockText(r);
		if (stock) { fp.push(stock); }
		return it.name + "已开启，" + (fp.length ? fp.join("；") : "本次没有可执行项");
	}
	function mcMaintFarmGuardText(r) {
		if (r.skipReason === "no-guard") { return "塔卫未在岗，锁畜跳过"; }
		if (r.skipReason === "guard-skill") { return "塔卫安保 " + r.guardSkill + "（<1000），锁畜跳过"; }
		if (r.skipReason === "farm-missing") { return "农场未初始化"; }
		return "";
	}
	function mcMaintFarmStockText(r) {
		if (r.stockSkipped === "farmer-sell") { return "农夫自售已开启，库存不自动清"; }
		if (r.stockSkipped === "stock-missing") { return "仓库未初始化"; }
		return "";
	}
	function mcMaintTempleStatusText(it, r) {
		var quarters = r.quarters ? "=100" : (r.quartersReason === "missing" ? "键未初始化" : "技能未达标");
		var garden = r.garden ? "=100" : (r.gardenReason === "missing" ? "键未初始化" : "技能未达标");
		return it.name + "已开启，本次宿舍" + quarters + "、花园" + garden;
	}
	function mcMaintEdenStatusText(it, r) {
		var suffix = (r.missing && r.missing.length) ? "；未初始化：" + r.missing.join("/") : "";
		return it.name + "已开启，本次锁定 " + r.locked + " 项为 4" + suffix;
	}
	function mcMaintRestockStatusText(it, r) {
		var rp = [
			"肥皂" + mcMaintFillLabel(r.soap, r.soapReason),
			"药膏" + mcMaintFillLabel(r.salve, r.salveReason),
			"鹰塔木材" + mcMaintWoodLabel(r)
		];
		return it.name + "已开启，本次" + rp.join("、");
	}
	function mcMaintFillLabel(ok, reason) {
		if (ok) { return "=10"; }
		if (reason === "missing") { return "未初始化"; }
		if (reason === "full") { return "已满"; }
		return "跳过";
	}
	function mcMaintWoodLabel(r) {
		if (r.wood) { return "=10"; }
		if (r.woodReason === "missing") { return "未初始化"; }
		if (r.woodReason === "firepit") { return "火坑<3"; }
		if (r.woodReason === "full") { return "已满"; }
		return "跳过";
	}
	function mcMaintCleanStatusText(it, r) {
		if (r.missing) { return it.name + "已开启，本次跳过：艾弗里庄园未初始化"; }
		return it.name + "已开启，本次清理 " + r.rooms + " 间房" + (r.days ? "，days_absent=0" : "");
	}
