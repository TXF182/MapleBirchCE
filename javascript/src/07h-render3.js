/* 职责：剧情页分区渲染（renderSceneRegion） */
	/* v2.0.0.002（C3 拆分回归修复）：sceneSectionKey / sceneStored / sceneSet 原本是 renderScenes() 的局部函数，
	   而 renderSceneRegion 已拆到 07h-render3.js，跨文件调用会报 ReferenceError: sceneStored is not defined。
	   三者只依赖模块级 mbCEUiState / mbCEUiSave，故提升到模块级供两处共用（语义与实现未变）。 */
	function sceneSectionKey(role) { return "剧情:" + role; }
	function sceneStored(role) {
		return mbCEUiState.collapsed && mbCEUiState.collapsed[sceneSectionKey(role)] != null
			? Number(mbCEUiState.collapsed[sceneSectionKey(role)]) : 1;
	}
	function sceneSet(role, val) {
		mbCEUiState.collapsed = mbCEUiState.collapsed || {};
		mbCEUiState.collapsed[sceneSectionKey(role)] = val;
		mbCEUiSave({ collapsed: mbCEUiState.collapsed });
	}
	function renderSceneRegion(pane2, title, keys, defs, byRole) {
		if (!keys.length) { return; }
		pane2.appendChild(el("div", "mce-section", title));
		var sub = {};
		keys.forEach(function (k) { var role = byRole ? sceneRoleOf(k) : "全部 MOD 场景"; (sub[role] = sub[role] || []).push(k); });
		Object.keys(sub).sort().forEach(function (role) {
			if (byRole) {
				/* v1.9.4：角色/地点分组默认收起 + 懒渲染——收起只建组标题，展开才补建该组全部场景
				   与剧情进度块（用户要求：按角色/地点所属合在一起，不要全部平铺太长）；展开状态持久化 */
				var g = el("div", "mce-grp");
				g.setAttribute("data-tcat", role);
				var gh = el("div", "mce-grp-t mce-collapse-head");
				gh.title = "点击展开/收起该分组场景（懒渲染：展开时才构建场景控件）";
				var open0 = sceneStored(role) === 0;
				gh.textContent = (open0 ? "▾" : "▸") + role + "（" + sub[role].length + " 场景）";
				g.appendChild(gh);
				var gb = el("div", "mce-grp-body");
				gb.setAttribute("data-collapsed", open0 ? "0" : "1");
				if (open0) {
					renderSceneCluster(gb, sub[role], defs);
					/* 任务三（v1.9.2）：非场景注册表的剧情进度控制，按角色收纳在本组尾部 */
					var plots = getRolePlots(role);
					var plotBlock = plots ? renderRolePlots(plots) : null;
					if (plotBlock) { gb.appendChild(plotBlock); }
				}
				gh.addEventListener("click", function () {
					var nowOpen = gb.getAttribute("data-collapsed") === "0";
					gb.setAttribute("data-collapsed", nowOpen ? "1" : "0");
					gh.textContent = (nowOpen ? "▸" : "▾") + role + "（" + sub[role].length + " 场景）";
					if (!nowOpen && !gb.querySelector(".mce-stage")) {
						renderSceneCluster(gb, sub[role], defs);
						var plots = getRolePlots(role);
						var plotBlock2 = plots ? renderRolePlots(plots) : null;
						if (plotBlock2) { gb.appendChild(plotBlock2); }
					}
					sceneSet(role, nowOpen ? 1 : 0);
				});
				g.appendChild(gb);
				pane2.appendChild(g);
			} else {
				/* v1.9.2 自查：MOD 场景区懒渲染折叠——收起只建标题，展开才补建全部 MOD 场景，
				   避免 MOD 场景多时每次切剧情页全量建 DOM 卡顿（用户历史痛点：展开过多卡住/闪退）；
				   v1.9.4：展开状态持久化 */
				var mWrap = el("div", "mce-grp");
				mWrap.setAttribute("data-tcat", "MOD 场景");
				var mHead = el("div", "mce-grp-t mce-collapse-head");
				mHead.title = "点击展开/收起全部 MOD 场景（懒渲染：展开时才构建场景控件）";
				var mOpen0 = sceneStored("MOD") === 0;
				mHead.textContent = (mOpen0 ? "▾" : "▸") + " 全部 MOD 场景（" + sub[role].length + "）";
				mWrap.appendChild(mHead);
				var mBody = el("div", "mce-grp-body");
				mBody.setAttribute("data-collapsed", mOpen0 ? "0" : "1");
				if (mOpen0) { renderSceneCluster(mBody, sub[role], defs); }
				mHead.addEventListener("click", function () {
					var open = mBody.getAttribute("data-collapsed") === "0";
					mBody.setAttribute("data-collapsed", open ? "1" : "0");
					mHead.textContent = (open ? "▸" : "▾") + " 全部 MOD 场景（" + sub[role].length + "）";
					if (!open && !mBody.querySelector(".mce-stage")) { renderSceneCluster(mBody, sub[role], defs); }
					sceneSet("MOD", open ? 1 : 0);
				});
				mWrap.appendChild(mBody);
				pane2.appendChild(mWrap);
			}
		});
	}
	/* v2.2.8：只有角色剧情进度、没有原版场景的 MOD 角色（格威岚）也要有独立分组，
	   否则 13 条支线直达在面板上无处可点（5 档阶段按钮 v2.3.6 已迁到阶段页「格威岚 · 阶段主线」）。
	   与 renderSceneRegion 的 byRole 分支同构（默认收起 + 懒渲染 + 展开状态持久化）。 */
	function renderRoleGroup(pane2, role, keys, defs) {
		var g = el("div", "mce-grp");
		g.setAttribute("data-tcat", role);
		var gh = el("div", "mce-grp-t mce-collapse-head");
		gh.title = "点击展开/收起该分组场景（懒渲染：展开时才构建场景控件）";
		var open0 = sceneStored(role) === 0;
		var label = function (opened) { return (opened ? "▾" : "▸") + role + "（" + (keys.length ? keys.length + " 场景" : "剧情进度") + "）"; };
		gh.textContent = label(open0);
		g.appendChild(gh);
		var gb = el("div", "mce-grp-body");
		gb.setAttribute("data-collapsed", open0 ? "0" : "1");
		var build = function () {
			if (keys.length) { renderSceneCluster(gb, keys, defs); }
			var plots = getRolePlots(role);
			var plotBlock = plots ? renderRolePlots(plots) : null;
			if (plotBlock) { gb.appendChild(plotBlock); }
		};
		if (open0) { build(); }
		gh.addEventListener("click", function () {
			var nowOpen = gb.getAttribute("data-collapsed") === "0";
			gb.setAttribute("data-collapsed", nowOpen ? "1" : "0");
			gh.textContent = label(!nowOpen);
			if (!nowOpen && !gb.querySelector(".mce-stage")) { build(); }
			sceneSet(role, nowOpen ? 1 : 0);
		});
		g.appendChild(gb);
		pane2.appendChild(g);
	}
