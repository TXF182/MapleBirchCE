/* 职责：v2.0.9 原版档案 / 收藏 / 头衔（vcore 六键）导出。
   09-exports2.js 的 mountApi() 会把主导出表挂到 setup.mbStageCE；此处在 mountApi 之后补齐 vcore 键
   （拆段原因：结构门禁 S1 单段 400 行上限；语义化文件名，不用 X2/X3 挤排序）。 */
	function mbCEExportVcore() {
		try {
			var s = getSetup();
			if (!s || !s.mbStageCE) { return; }
			var a = s.mbStageCE;
			a.mbCEVanillaCrimeClear = mbCEVanillaCrimeClear;
			a.mbCEVanillaCrimeTypeZh = mbCEVanillaCrimeTypeZh;
			a.mbCEVanillaCrimeFieldZh = mbCEVanillaCrimeFieldZh;
			a.mbCEVanillaCrimeItemLabel = mbCEVanillaCrimeItemLabel;
			a.mbCEVanillaCrimeSetField = mbCEVanillaCrimeSetField;
			a.mbCEVanillaCrimeFieldUndo = mbCEVanillaCrimeFieldUndo;
			a.mbCEVanillaCrimeFieldLock = mbCEVanillaCrimeFieldLock;
			a.MCE_VANILLA_CRIME_ZH = MCE_VANILLA_CRIME_ZH;
			a.MCE_VANILLA_CRIME_FIELDS = MCE_VANILLA_CRIME_FIELDS;
			a.mbCEVanillaAntiqueCollect = mbCEVanillaAntiqueCollect;
			a.mbCEVanillaAntiqueCollectOne = mbCEVanillaAntiqueCollectOne;
			a.mbCEVanillaAntiqueSpecials = mbCEVanillaAntiqueSpecials;
			a.MCE_VANILLA_SPECIAL_ANTIQUES = MCE_VANILLA_SPECIAL_ANTIQUES;
			a.mbCEVanillaRemyScar = mbCEVanillaRemyScar;
		a.mbCEVanillaFeatsUnlock = mbCEVanillaFeatsUnlock;
		a.mbCEVanillaFeatsState = mbCEVanillaFeatsState;
			a.mbCEVanillaExtState = mbCEVanillaExtState;
			a.mbCEVanillaExtUndo = mbCEVanillaExtUndo;
			a.mbCERenderVanillaExt = mbCERenderVanillaExt;
			/* v2.1.2 自检钩子：框架闸门与调度守卫无面板入口，导出供 tests/ 断言与实机探针复用 */
			a.mbCEFrameworkGate = mbCEFrameworkGate;
			a.mbCECompareVersion = mbCECompareVersion;
			a.mceSchedule = mceSchedule;
			/* 2026-12-13 绝望轮回（原版 Hopeless Cycle）15 键 */
			a.mbCEHcFields = mbCEHcFields;
			a.mbCEHcChallengeKeys = mbCEHcChallengeKeys;
			a.mbCEHcEndingKeys = mbCEHcEndingKeys;
			a.MCE_HC_DONE_KEYS = MCE_HC_DONE_KEYS;
			a.mbCEHcState = mbCEHcState;
			a.mbCEHcSetNum = mbCEHcSetNum;
			a.mbCEHcSetBool = mbCEHcSetBool;
			a.mbCEHcSetEnum = mbCEHcSetEnum;
			a.mbCEHcUndo = mbCEHcUndo;
			a.mbCEHcDailyReset = mbCEHcDailyReset;
			a.mbCEHcSetChallenge = mbCEHcSetChallenge;
			a.mbCEHcAllChallenges = mbCEHcAllChallenges;
			a.mbCEHcSetChallengeDone = mbCEHcSetChallengeDone;
			a.mbCEHcFillEndings = mbCEHcFillEndings;
			a.mbCEHcEnter = mbCEHcEnter;
			a.mbCEHcJumpEnding = mbCEHcJumpEnding;
			a.mbCEHcWriteLegacy = mbCEHcWriteLegacy;
			a.mbCEHcResetDogs = mbCEHcResetDogs;
			a.mbCEHcDogsInfo = mbCEHcDogsInfo;
			a.mbCEHcEnumZh = mbCEHcEnumZh;
			a.mbCEHcTraceLabel = mbCEHcTraceLabel;
			a.mbCERenderHopelessCycle = mbCERenderHopelessCycle;
		} catch (e) {}
	}
