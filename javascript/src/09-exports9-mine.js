/* 职责：矿场 API 导出（独立段，避免 09-exports2 超过单段行数门禁） */
	function mbCEExportMine() {
		try {
			var api = getSetup().mbStageCE;
			if (!api) { return; }
			api.mbCEMineMode = mbCEMineMode;
			api.mbCEMineEnsure = mbCEMineEnsure;
			api.mbCEMineReadRaw = mbCEMineReadRaw;
			api.mbCEMineNumWrite = mbCEMineNumWrite;
			api.mbCEMineFlagWrite = mbCEMineFlagWrite;
			api.mbCEMinePrepWrite = mbCEMinePrepWrite;
			api.mbCEMineEnumWrite = mbCEMineEnumWrite;
			api.mbCEMineRawWrite = mbCEMineRawWrite;
			api.mbCEMineUndo = mbCEMineUndo;
			api.mbCEMineOneClick = mbCEMineOneClick;
			api.mbCEMineLegacyNumWrite = mbCEMineLegacyNumWrite;
			api.mbCEMineLegacyFlagWrite = mbCEMineLegacyFlagWrite;
			api.mbCEMineLegacyOneClick = mbCEMineLegacyOneClick;
			api.MB_CE_MINE_NUMS = MB_CE_MINE_NUMS;
			api.MB_CE_MINE_FLAGS = MB_CE_MINE_FLAGS;
			api.MB_CE_MINE_PREPS = MB_CE_MINE_PREPS;
			api.MB_CE_MINE_ENUMS = MB_CE_MINE_ENUMS;
			api.MB_CE_MINE_LEGACY_NUMS = MB_CE_MINE_LEGACY_NUMS;
			api.MB_CE_MINE_LEGACY_FLAGS = MB_CE_MINE_LEGACY_FLAGS;
		} catch (e) {}
	}
