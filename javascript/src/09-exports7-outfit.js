/* 职责：衣装页导出（v2.3.10 后新段）——09-exports2.js 已触单段 400 行门禁，按 vcore / leaf 的先例拆段。
   由 mountApi() 之后调用；init() 与文件顶层各调一次，幂等。 */
	function mbCEExportOutfit() {
		try {
			var s = getSetup();
			if (!s || !s.mbStageCE) { return; }
			var a = s.mbStageCE;
			a.MB_CE_OUTFIT_ITEMS = MB_CE_OUTFIT_ITEMS;
			a.MB_CE_OUTFIT_VIEWS = MB_CE_OUTFIT_VIEWS;
			a.MB_CE_OUTFIT_GROUPS = MB_CE_OUTFIT_GROUPS;
			a.outfitStatus = mbCEOutfitStatus;
			a.outfitAcquire = mbCEOutfitAcquire;
			a.outfitUnlock = mbCEOutfitUnlock;
			a.outfitRemove = mbCEOutfitRemove;
			a.outfitBatch = mbCEOutfitBatch;
			a.outfitState = mbCEOutfitState;
			a.outfitSetCleanSource = mbCEOutfitSetCleanSource;
			a.renderOutfit = renderOutfit;
		} catch (e) { /* 导出失败不阻断面板启动 */ }
	}
