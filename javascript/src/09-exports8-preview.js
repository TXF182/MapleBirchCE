/* 职责：diff 预览持久化 3 键导出（P1 2026-11-30）——09-exports2.js 已 397 行，
   按既有拆段先例独立；mountApi 后调用，init 与顶层各一次，幂等。 */
	function mbCEExportPreview() {
		try {
			var s = getSetup();
			if (!s || !s.mbStageCE) { return; }
			var a = s.mbStageCE;
			a.mbCEPreviewPersist = mbCEPreviewPersist;
			a.mbCEPreviewRestore = mbCEPreviewRestore;
			a.mbCEPreviewClearMemory = mbCEPreviewClearMemory;
		} catch (e) { /* 导出失败不阻断面板启动 */ }
	}
