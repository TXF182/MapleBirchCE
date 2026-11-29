/* 职责：地点页「地点阶段任务」渲染（6 组折叠 + 宿主缺失置灰）——v2.3.3 结构门禁 S1 从 07d-places2.js 拆出。
   写入 / 回退执行器 placeStageWrite / placeStageUndo 仍在 07d-places2.js；本段只做渲染期宿主探测与分组 UI。 */
	/* v2.3.3：渲染期宿主探测（只读不建壳）。返回 null=可写；否则返回拒绝原因文案。
	   与 placeStageWrite 同口径：仅 town_projects 允许缺省（原版事件直接读写）。 */
	function placeHostMissing(path) {
		var Vp = getV();
		if (!Vp) { return "存档变量不可用"; }
		var parts = String(path || "").split("."), cur = Vp, i;
		for (i = 0; i < parts.length - 1; i++) {
			if (cur[parts[i]] == null || typeof cur[parts[i]] !== "object") {
				if (parts[i] === "town_projects") { return null; }
				return "宿主不存在（" + parts.slice(0, i + 1).join(".") + "），请先推进剧情或检查版本";
			}
			cur = cur[parts[i]];
		}
		return null;
	}
	function renderPlacesStage(pane) {
		pane.appendChild(el("div", MCE_CLS.hint, "地点阶段任务（原版 $变量 直改，全部留痕可回退）："));
		PLACE_STAGE_GROUPS.forEach(function (g) {
			/* v2.3.3：6 组 78 钮改为可折叠分组（默认展开，折叠状态按组名持久化），此前是写死的 mce-grp */
			var block = el("div", "mce-grp");
			var gkeyS = "place:stage:" + g.name;
			var openS = mceReadGroupFold(gkeyS, false);
			var head = el("div", "mce-grp-t mce-collapse-head", (openS ? "▾ " : "▸ ") + g.name);
			head.title = g.note + " · 点击展开 / 收起";
			head.setAttribute("role", "button");
			head.setAttribute("tabindex", "0");
			var stageBody = el("div", "mce-grp-body");
			stageBody.setAttribute("data-collapsed", openS ? "0" : "1");
			var foldS = function () {
				var willClose = stageBody.getAttribute("data-collapsed") === "0";
				stageBody.setAttribute("data-collapsed", willClose ? "1" : "0");
				head.textContent = (willClose ? "▸ " : "▾ ") + g.name;
				if (typeof mbCEUiCollapsed === "function") { mbCEUiCollapsed(gkeyS, !willClose); }
			};
			head.addEventListener("click", foldS);
			head.addEventListener("keydown", function (ev) {
				if (ev.key === "Enter" || ev.key === " " || ev.keyCode === 13 || ev.keyCode === 32) { ev.preventDefault(); foldS(); }
			});
			block.appendChild(head);
			block.appendChild(stageBody);
			stageBody.appendChild(el("div", "mce-stage-note", g.note));
			g.items.forEach(function (it) {
				var cur = placeStageRead(it.path);
				var row = el("div", MCE_CLS.row);
				row.setAttribute("data-stagekey", it.key);
				row.title = it.note + "（当前 " + cur + " / 上限 " + it.max + "；阶段档位，写入钳制在上限内）";
				var lbl = el("span", MCE_CLS.rowLbl, it.name + "　");
				var val = el("span", "mce-value", cur + " / " + it.max);
				lbl.appendChild(val);
				row.appendChild(lbl);
				var mDec = el("button", MCE_CLS.btn, "−1");
				mDec.type = "button";
				mDec.setAttribute("data-op", "dec");
				mDec.addEventListener("click", function () {
					var r = placeStageWrite(it.path, placeStageRead(it.path) - 1, 0, it.max);
					renderPlaces();
					if (r && r.ok) { mbCEFlashAfterRender(it.key); } /* v1.9.14 效果2：成功才闪 */
					else { setStatus(r && r.message ? r.message : "写入失败", MCE_CLS.err); }
				});
				var mInc = el("button", MCE_CLS.btn, "+1");
				mInc.type = "button";
				mInc.setAttribute("data-op", "inc");
				mInc.addEventListener("click", function () {
					/* +1 是档位微调：钳到 [0, it.max]（阶段档位语义，防点出不存在档位） */
					var nx = placeStageRead(it.path) + 1;
					if (nx > it.max) { nx = it.max; }
					var rInc = placeStageWrite(it.path, nx, 0, it.max);
					renderPlaces();
					if (rInc && rInc.ok) { mbCEFlashAfterRender(it.key); } /* v1.9.14 效果2：成功才闪 */
					else { setStatus(rInc && rInc.message ? rInc.message : "写入失败", MCE_CLS.err); }
				});
				var mMax = el("button", "mce-btn mce-gold", "拉满");
				mMax.type = "button";
				mMax.setAttribute("data-op", "max");
				mMax.addEventListener("click", function () {
					var rMax = placeStageWrite(it.path, it.max, 0, it.max);
					renderPlaces();
					if (rMax && rMax.ok) { mbCEFlashAfterRender(it.key); } /* v1.9.14 效果2：成功才闪 */
					else { setStatus(rMax && rMax.message ? rMax.message : "写入失败", MCE_CLS.err); }
				});
				row.appendChild(mDec);
				row.appendChild(mInc);
				row.appendChild(mMax);
				/* v2.3.3：宿主缺失（prison / livestock / island 等未初始化）→ 三钮置灰 + 行内说明，不再点了才报错 */
				var miss = placeHostMissing(it.path);
				if (miss) {
					[mDec, mInc, mMax].forEach(function (b) { b.disabled = true; b.title = miss; });
					row.appendChild(el("span", MCE_CLS.hint, "宿主未生成，不可写"));
					row.title = it.note + "（" + miss + "）";
				}
				/* 有留痕才显示回退（还原首次写入前状态） */
				try {
					var Vp = getV();
					if (Vp && Vp.mbCE_wrote && Vp.mbCE_wrote["place:" + it.path]) {
						var mUndo = el("button", "mce-btn mce-red", "回退");
						mUndo.type = "button";
						mUndo.setAttribute("data-op", "undo");
						mUndo.addEventListener("click", function () {
							var r = placeStageUndo(it.path);
							renderPlaces();
							setStatus(r.message || "", r.ok ? MCE_CLS.ok : MCE_CLS.err);
							if (r && r.ok) { mbCEFlashAfterRender(it.key); } /* v1.9.14 效果2 */
						});
						row.appendChild(mUndo);
					}
				} catch (e) { mbCECatch("places2:rowRender", e); }
				stageBody.appendChild(row);
			});
			pane.appendChild(block);
		});
		pane.appendChild(el("div", MCE_CLS.hint, "拉满 = 置为原版上限值；「−1/+1」逐步推进；写入记录在 V.mbCE_wrote（place: 前缀）可回退。"));
		/* v2.0.7：R3 小岛生存作弊 + R4 地下妓院角色（07k-island-npc.js）挂在本子页签末尾 */
		if (typeof renderIslandSec === "function") { renderIslandSec(pane); }
		if (typeof renderNpcUndergroundSec === "function") { renderNpcUndergroundSec(pane); }
	}
