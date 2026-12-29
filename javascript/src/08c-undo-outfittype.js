/* 职责：服装类型工坊（07z3）的统一回退处理器——单件 outfittype / 批量 outfittype-batch 都走这里。 */

function mbCEUndoOutfitType(key, rec, V) {
	try {
		var r = mbCEOutfitTypeUndo(rec);
		return { ok: !!r.ok, msg: r.message || (r.ok ? "已回退服装类型改写" : "服装类型回退失败"), conflicts: r.conflicts || [] };
	} catch (e) {
		return { ok: false, msg: "服装类型回退异常：" + mbCEErr(e), conflicts: [] };
	}
}
