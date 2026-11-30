/* 职责：剧情页 P0 残留重放横幅（2026-11-30）。
   背景：07h-render2 的 replaying 判定只要 $replayScene 存在就禁用全部「直达触发」；
   仅场景页有结束入口。此处把结束入口补到剧情页，且不删除锚定队列。
   拆段原因：07h-render2 已触单段 400 行门禁。 */
	function mbCERenderReplayBanner(pane) {
		try {
			if (!pane) { return; }
			var V = getV();
			if (!V || !V.replayScene) { return; }
			var replayBanner = el("div", "mce-stage mce-err");
			var rbh = el("div", "mce-stage-head");
			rbh.appendChild(el("span", "mce-dot", ""));
			rbh.appendChild(el("span", "mce-stage-name", "检测到残留剧情重放（$replayScene）：所有「直达触发」被禁用。点右侧「结束当前剧情」即可恢复直达；不会删除锚定队列。"));
			var endReplayBtn = el("button", "mce-btn mce-red", "结束当前剧情（恢复直达）");
			endReplayBtn.type = "button";
			endReplayBtn.title = "清除 $replayScene / $sceneViewSwitch 残留；不删除已锚定的触发队列";
			endReplayBtn.addEventListener("click", function () {
				var was = false;
				try { was = (typeof mbCEForceEndReplay === "function") ? mbCEForceEndReplay() : false; } catch (eR) { was = false; }
				try { if (getV() && getV().replayScene) { delete getV().replayScene; was = true; } } catch (eD) {}
				setStatus(was ? "已结束当前剧情，直达触发已恢复" : "未检测到可结束的剧情重放", was ? MCE_CLS.ok : "mce-warn");
				renderScenes();
			});
			rbh.appendChild(endReplayBtn);
			replayBanner.appendChild(rbh);
			pane.appendChild(replayBanner);
		} catch (e) { /* 横幅失败不阻断剧情页主体渲染 */ }
	}
