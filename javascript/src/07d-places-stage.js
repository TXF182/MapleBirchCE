/* 职责：地点页「地点阶段任务」数据表与渲染（分组折叠 + 宿主缺失置灰）。
   本段 v2.4.5 审计补录：从 07d-places.js 迁入 PLACE_STAGE_GROUPS（原段 400 行结构门禁），并补农场设施、
   监狱关注热度/疤痕声望、牧场隧道/马匹声誉、神殿/精神病院状态；写入 / 回退执行器仍在 07d-places2.js。 */
	/* ---- 地点阶段任务数据表（max 来自 DoL 0.5.12.13 原版阈值实证扫描；town_projects 为嵌套宿主） ---- */
	var PLACE_STAGE_GROUPS = [
		{ name: "市政改造（市政府工程）", note: "原版路过事件自动升级；此处可一键推进各项目阶段（0-5）", items: [
			{ key: "road", name: "道路", path: "town_projects.road", max: 5, note: "市政道路工程（≥4 解锁森林深路/回城快速路）" },
			{ key: "diving", name: "潜水考古", path: "town_projects.diving", max: 5, note: "潜水考古项目（≥3 关联博物馆项链，≥4 解锁考古营地）" },
			{ key: "thicket", name: "灌木丛", path: "town_projects.thicket", max: 5, note: "灌木丛清理工程（改变触手森林场景）" },
			{ key: "bridge", name: "桥梁", path: "town_projects.bridge", max: 5, note: "桥梁工程（≥4 解锁穿桥去公寓区）" },
			{ key: "green", name: "绿地", path: "town_projects.green", max: 5, note: "绿地工程（≥4 解锁绿地社交场景）" }
		]},
		{ name: "农场（艾利克斯线）", note: "主线阶段 + 原版农场升级设施档位；守卫本人、工资和在建状态不是数字档位，不在此直改", items: [
			{ key: "farm_stage", name: "农场阶段", path: "farm_stage", max: 12, note: "艾利克斯农场主线阶段（≥7 满足恋人条件；≥8 解锁多数设施菜单）" },
			{ key: "farm_wall", name: "围墙 / 围栏", path: "farm.wall", max: 4, note: "0-4（3 金属栅栏，4 铁丝网）；原版围墙不受农场阶段门槛限制" },
			{ key: "farm_tower", name: "瞭望塔", path: "farm.tower", max: 2, note: "0-2（2 探照灯）；原版安保菜单在农场阶段≥8 显示；塔需守卫驻守才完全生效" },
			{ key: "farm_woodland", name: "周边林地", path: "farm.woodland", max: 3, note: "0-3；影响采集/松露；原版农场阶段≥8 显示" },
			{ key: "farm_kennel", name: "警犬设施", path: "farm.kennel", max: 1, note: "0-1；原版农场阶段≥8 显示" },
			{ key: "farm_barn", name: "牛棚 / 挤奶设备", path: "farm.barn", max: 2, note: "0-2；原版农场阶段≥8 显示" },
			{ key: "farm_stable", name: "马厩", path: "farm.stable", max: 1, note: "0-1；原版农场阶段≥8 显示" },
			{ key: "farm_coop", name: "鸡舍", path: "farm.coop", max: 2, note: "0-2；原版农场阶段≥8 显示" },
			{ key: "farm_irrigation", name: "田地灌溉", path: "farm.irrigation", max: 9, note: "0-9；原版 ≥9 视为完成；农场阶段≥8 显示" },
			{ key: "farm_parasitebarn", name: "寄生虫谷仓", path: "farm.parasitebarn", max: 2, note: "0-2；仅相关怀孕状态显示入口；农场阶段≥8" }
		]},
		{ name: "城市与公寓", note: "公寓区/商店/妓院地点阶段（阁楼归入孤儿院，拍卖/运河等支线不在本表）", items: [
			{ key: "flats", name: "公寓区进度", path: "flats_progress", max: 2, note: "公寓区进度（与市政桥梁工程联动解锁）" },
			{ key: "adultshop", name: "成人用品店", path: "adultshopprogress", max: 22, note: "成人用品店性玩具区解锁进度" },
			{ key: "brothel", name: "妓院机械维修", path: "brothel_machine_repair", max: 4, note: "妓院地下机械维修进度" }
		]},
		/* 2026-12-08 修复：原 loft_upgrade 只是孤儿院阁楼六次事件的累计计数，原版没有任何条件读取它；
		   写它不会解锁入口或房间。此处改为真正的入口 / 房间开关，计数不再作为可写阶段项。
		   同轮审计：旧表 43 项逐一在 0.5.12.13 HTML 中搜 <<if/elseif $path>>，只有 loft_upgrade 无读取，
		   其余 42 项都能在原版条件里找到；0.5.13.7 的 loft.twee / main.twee 仍使用同一组开关。 */
		{ name: "孤儿院（阁楼）", note: "孤儿院阁楼入口与六个升级开关（原版没有住宅区阁楼升级；这里只写状态，不补事件奖励或材料）", items: [
			{ key: "loft_known", name: "阁楼入口", path: "loft_known", max: 1, note: "原版进入条件：孤儿院大厅出现「阁楼」入口；只解锁入口，不推进房间事件" },
			{ key: "loft_gh", name: "鸟阁楼装饰", path: "loft_gh", max: 3, note: "鸟阁楼装饰阶段（≥2 凸窗，3 抱枕）；不补鸟阁楼事件奖励" },
			{ key: "loft_river", name: "秘密厨房", path: "loft_river", max: 1, note: "里弗安装厨房后置 1；原版会据此生成厨房入口与食材表" },
			{ key: "loft_doren", name: "阅读角", path: "loft_doren", max: 1, note: "多伦布置阅读角后置 1" },
			{ key: "loft_kylar", name: "化学实验室", path: "loft_kylar", max: 1, note: "凯拉尔布置实验室后置 1；防狼喷雾补充入口也依赖它" },
			{ key: "loft_sam", name: "咖啡壶", path: "loft_sam", max: 1, note: "山姆布置咖啡壶后置 1" },
			{ key: "loft_whitney", name: "惠特尼线阶段", path: "loft_whitney", max: 6, note: "惠特尼阁楼线 1–4、6 档；写 6 为完成态，不补剧情奖励" }
		]},
		{ name: "机构与学校", note: "修道院/精神病院/学校地点阶段；神殿负担与神殿职阶分别在特质页/枚举处理", items: [
			{ key: "temple_cloister", name: "修道院回廊", path: "temple_cloister_progress", max: 1, note: "修道院回廊进度（0/1 二态）" },
			{ key: "temple_arcade", name: "修道院街机线", path: "temple_arcade_phase", max: 4, note: "修道院街机线阶段（0-4）" },
			{ key: "temple_garden", name: "神殿花园", path: "temple_garden", max: 100, note: "花园打理 0-100；≥100 且宿舍达标开放祈祷室；自动维护在照料技能≥1000 时写 100" },
			{ key: "temple_quarters", name: "神殿宿舍", path: "temple_quarters", max: 100, note: "宿舍清洁 0-100；≥100 且花园达标开放祈祷室；自动维护在家务技能≥1000 时写 100" },
			{ key: "asylum", name: "精神病院评估", path: "asylumassessmentprogress", max: 4, note: "精神病院评估进度（0-4）" },
			{ key: "asylum_status", name: "精神病院状态", path: "asylumstatus", max: 100, note: "病人态度 0-100（≥20/60/80 分档；≥80 更友好）" },
			{ key: "asylum_puzzle", name: "精神病院谜题", path: "asylumPuzzleProgress", max: 5, note: "精神病院谜题进度（0-5）" },
			{ key: "asylum_tunnels", name: "精神病院隧道", path: "asylum_tunnels", max: 6, note: "隧道线 1-6；≥6 解锁「夜中之眼」；特质页也可满足" },
			{ key: "science", name: "科学课暴露进度", path: "scienceprogression", max: 4, note: "科学课演示档位 0-4（科学课事件 3 实证）；不是科学展项目与倒计时" },
			{ key: "terrarium", name: "学校生态箱", path: "scienceterrariumprogression", max: 4, note: "学校生态箱进度（0-4）" },
			{ key: "asylum_mirror", name: "精神病院镜像", path: "asylum_mirror", max: 5, note: "镜像线进度（0-5，原版 ≥5 判定触发深层镜像场景）" }
		]},
		/* v2.0.0.007 好友实测补录：监狱与雷米牧场的原版档位数（键名/取值形态均经 0.5.12.13 赋值实证） */
		/* v2.0.3 修正：原 `prison.protection` 是枚举字符串，本页数字通道会写出半失效态，故保留在言灵页处理；
		   这里只放数字键。 */
		{ name: "监狱", note: "关注等级/热度、疤痕等级/声望、纹身声望、当日劳动时数；庇护状态是字符串，在言灵页", items: [
			{ key: "prison_attention", name: "监狱关注等级", path: "prison.attention_level", max: 3, note: "0-3 档位（实证 1/2/3）；关注热度见下一项，越高越容易被狱霸盯上" },
			{ key: "prison_attention_heat", name: "监狱关注热度", path: "prison.attention", max: 100, note: "0-100；≥100 触发监狱关注事件；每日事件结算清零" },
			{ key: "prison_scarred_level", name: "疤痕狱友等级", path: "prison.scarred_level", max: 5, note: "疤痕狱友线推进档位 0-5；3 档「猥亵」、4 档为高危档" },
			{ key: "prison_scarred_rep", name: "疤痕狱友声望", path: "prison.scarred", max: 100, note: "0-100；20/60/80/85 分档；与纹身声望并列" },
			{ key: "prison_tattooed", name: "纹身狱友声望", path: "prison.tattooed", max: 100, note: "纹身狱友声望 0-100（≥20 进中档文案、≥80 进高档）" },
			{ key: "prison_hours", name: "监狱劳动时数", path: "prison.hours_worked", max: 12, note: "当日已劳动时数（按当日游戏时间结算，0-12）" }
		]},
		{ name: "雷米牧场", note: "牲口线核心数值 + 隧道/马匹声誉支线；工作分线不列入本表", items: [
			{ key: "lv_obey", name: "服从度", path: "livestock.obey", max: 100, note: "牲口服从度（默认 50；越高越顺从，反抗选项减少）" },
			{ key: "lv_milk", name: "产奶量", path: "livestock.milk", max: 9999, note: "累计产奶量（数值，挤奶事件累加；原版无 1000 硬上限）" },
			{ key: "lv_semen", name: "产精量", path: "livestock.semen", max: 9999, note: "累计产精量（数值；≥3500 触发「农场之傲」，1000 封顶会截断成就区间）" },
			{ key: "lv_pride", name: "自尊残留", path: "livestock.pride", max: 1, note: "0/1 二态（1=仍有自尊，会反抗）" },
			{ key: "lv_dig_fence", name: "栅栏隧道进度", path: "livestock.dig.fence", max: 25, note: "0-25；≥25 可进栅栏下隧道；与谷仓隧道互斥，通常只推进一条" },
			{ key: "lv_dig_barn", name: "谷仓隧道进度", path: "livestock.dig.barn", max: 25, note: "0-25；≥25 可进谷仓角落隧道；与栅栏隧道互斥" },
			{ key: "lv_horse_rep", name: "马匹声誉", path: "livestock.horse.reputation", max: 2, note: "0-2；≥1 友好、2 高档（旧档马匹数据迁移）" }
		]}
	];
	/* 阶段路径 → 中文显示名：状态栏、宿主拒绝、diff 预览不得露出裸路径。 */
	var PLACE_STAGE_LABELS = Object.create(null);
	PLACE_STAGE_GROUPS.forEach(function (g) {
		if (!g || !Array.isArray(g.items)) { return; }
		var gname = String(g.name || "").replace(/（.*?）/g, "").trim();
		g.items.forEach(function (it) {
			if (it && it.path) {
				PLACE_STAGE_LABELS[it.path] = (gname ? gname + " · " : "") + String(it.name || "该阶段项");
			}
		});
	});
	function placeStageLabel(path) { return PLACE_STAGE_LABELS[path] || ""; }
	function placeStageLabelSafe(path) { return placeStageLabel(path) || "该阶段项"; }
	/* v2.3.3：渲染期宿主探测（只读不建壳）。返回 null=可写；否则返回拒绝原因文案。
	   与 placeStageWrite 同口径：仅 town_projects 允许缺省（原版事件直接读写）。 */
	function placeHostMissing(path) {
		var Vp = getV();
		if (!Vp) { return "存档变量不可用"; }
		var parts = String(typeof mbCEVanillaPath === "function" ? mbCEVanillaPath(path) : (path || "")).split("."), cur = Vp, i;
		for (i = 0; i < parts.length - 1; i++) {
			if (cur[parts[i]] == null || typeof cur[parts[i]] !== "object") {
				if (parts[i] === "town_projects") { return null; }
				return "宿主不存在（" + placeStageLabelSafe(path) + "），请先推进剧情或检查版本";
			}
			cur = cur[parts[i]];
		}
		return null;
	}
	function renderPlacesStage(pane) {
		pane.appendChild(el("div", MCE_CLS.hint, "地点阶段任务（原版变量直改，全部留痕可回退）："));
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
		/* v2.4.6：矿场属于地点阶段线，排在小岛/地下角色之前 */
		if (typeof renderMineSec === "function") { renderMineSec(pane); }
		if (typeof renderIslandSec === "function") { renderIslandSec(pane); }
		if (typeof renderNpcUndergroundSec === "function") { renderNpcUndergroundSec(pane); }
	}
