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
			a.MB_CE_CAT_SLOTS = MB_CE_CAT_SLOTS;
			a.MB_CE_CAT_CATS = MB_CE_CAT_CATS;
			a.MB_CE_CAT_TYPE_ZH = MB_CE_CAT_TYPE_ZH;
			a.MB_CE_CAT_SET_ZH = MB_CE_CAT_SET_ZH;
			a.outfitCatalog = mbCEOutfitCatBuild;
			a.outfitCatalogStats = mbCEOutfitCatStats;
			a.outfitCatalogState = mbCEOutfitCatState;
			a.outfitCatalogFiltered = mbCEOutfitCatFiltered;
			a.outfitCatalogOwnedMap = mbCEOutfitCatOwnedMap;
			a.outfitCatalogIsOwned = mbCEOutfitCatIsOwned;
			a.outfitCatCacheInfo = mbCECatCacheInfo;
			a.outfitCatalogPlan = mbCEOutfitCatPlan;
			a.outfitCatalogAdd = mbCEOutfitCatAdd;
			a.outfitCatalogAddAll = mbCEOutfitCatAddAll;
			a.outfitCatalogAddCategory = mbCEOutfitCatAddCategory;
			a.outfitCatalogAddOne = mbCEOutfitCatAddOne;
			a.outfitCatalogSpecial = mbCEOutfitCatSpecial;
			a.outfitCatalogUndo = mbCEOutfitCatUndo;
			a.outfitCatalogUndoLast = mbCEOutfitCatUndoLast;
			a.outfitCatalogLastBatch = mbCEOutfitCatLastBatch;
			a.outfitCatalogStatus = mbCEOutfitCatStatus;
			a.outfitCatalogRender = mbCEOutfitCatRender;
			a.MB_CE_OUTFIT_TYPE_GROUPS = MB_CE_OUTFIT_TYPE_GROUPS;
			a.MB_CE_OUTFIT_TYPE_SLOT_ZH = MB_CE_OUTFIT_TYPE_SLOT_ZH;
			a.outfitTypeCatalog = mbCEOutfitTypeCatalog;
			a.outfitTypeFind = mbCEOutfitTypeFind;
			a.outfitTypeState = mbCEOutfitTypeState;
			a.outfitTypeEdit = mbCEOutfitTypeEdit;
			a.outfitTypeRestore = mbCEOutfitTypeRestore;
			a.outfitTypeRestoreAll = mbCEOutfitTypeRestoreAll;
			a.outfitTypeBatch = mbCEOutfitTypeBatch;
			a.outfitTypeUndo = mbCEOutfitTypeUndo;
			a.outfitTypeLastBatch = mbCEOutfitTypeLastBatch;
			a.outfitTypeApplyTick = mbCEOutfitTypeApplyTick;
			a.outfitTypeOptions = mbCEOutfitTypeOptionsFor;
			a.outfitTypeOptionsGrouped = mbCEOutfitTypeOptionsGrouped;
			a.outfitTypeTypesZh = mbCEOutfitTypeTypesZh;
			a.outfitTypeApplyWarn = mbCEOutfitTypeApplyWarn;
			a.outfitTypeRender = mbCEOutfitTypeRender;
		} catch (e) { /* 导出失败不阻断面板启动 */ }
	}
