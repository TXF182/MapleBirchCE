	/* 职责：言灵页（07i）区块渲染 —— 一个区块一个函数（①~⑭ + 页尾说明），由 07i-yanling-page-groups.js 的组调度按原顺序调用。
	   拆分原因：renderYanling 单函数 365 行 / 圈复杂度 132（Archify COMP-fa47d1743fa9，2026-11-25 代码体检）；
	   先按 A~E 组拆仍留下 4 个 >10 的组函数，触发复杂度棘轮（>10 函数数 158→161），故细到区块粒度。
	   行为契约：smoke_dom.js「言灵页结构指纹」三断言（分组标题+副标 / 区块编号+标题 / 按钮数+文案哈希），拆分前后必须一字不差。 */

	/* ① 核心：无性别着装 */
	function mbCEYanlingSecCrossdress(g, ctx) {
		var st = ctx.st, V = ctx.V, hooked = ctx.hooked;
		var s1 = mceNewSec(g, 1, "无视着装性别", "开启后不再按服装性别判定异装：不触发异装判定、不涨异装癖、不产生学校异装名声。运行期覆盖 isCrossdressing()，版本升级不失效。");
		mbCEYanlingRenderStatus(s1, st && st.noCross, "已开启", "未开启");
		var row1 = el("div", MCE_CLS.row);
		var b1 = el("button", "mce-btn " + (st && st.noCross ? "mce-red" : MCE_CLS.gold), st && st.noCross ? "关闭（恢复原版判定）" : "开启");
		b1.type = "button";
		b1.addEventListener("click", function () {
			var r = mbCEYanlingToggle("noCross");
			setStatus(r.msg, r.ok ? MCE_CLS.ok : MCE_CLS.err);
			mbCEFlashRow(b1);
			renderYanling();
		});
		row1.appendChild(b1);
		s1.appendChild(row1);
		mbCEYanlingCrossdressDiag(s1, st, V, hooked);
	}

	/* ② 异装癖（crossdresser 特质） */
	function mbCEYanlingSecTrait(g, ctx) {
		var st = ctx.st, V = ctx.V;
		var s2 = mceNewSec(g, 2, "异装癖压制", "异装癖进度满 100 会获得 crossdresser 特质。本组可清空进度、移除特质，并可每秒压制（读档后仍生效）。");
		var hasTrait = mbCEYanlingHasCrossTrait(V);
		var tRow = el("div", MCE_CLS.row);
		tRow.appendChild(el("span", MCE_CLS.rowLbl, "当前：进度 " + (V && typeof V.crossdressingTrait === "number" ? String(V.crossdressingTrait) : "0") + "/100，特质 "));
		tRow.appendChild(el("span", "mce-value", hasTrait ? "已获得（可按下方按钮移除）" : "未获得"));
		s2.appendChild(tRow);
		mbCEYanlingRenderStatus(s2, st && st.noTrait, "压制中（每秒压回 0）", "未压制");
		mbCEYanlingRenderBtn(s2, "立即清空进度 + 移除特质", MCE_CLS.gold, mbCEYanlingPurgeTrait, "清空 $crossdressingTrait 并从 $backgroundTraits 移除 crossdresser");
		var rowT = el("div", MCE_CLS.row);
		var bT = el("button", "mce-btn " + (st && st.noTrait ? "mce-red" : ""), st && st.noTrait ? "停止压制" : "开启持续压制");
		bT.type = "button";
		bT.addEventListener("click", function () {
			var r = mbCEYanlingToggle("noTrait");
			setStatus(r.msg, r.ok ? MCE_CLS.ok : MCE_CLS.err);
			mbCEFlashRow(bT);
			renderYanling();
		});
		rowT.appendChild(bT);
		s2.appendChild(rowT);
	}

	/* ③ 负面名声清零 */
	function mbCEYanlingSecFame(g, ctx) {
		var V = ctx.V;
		var s3 = mceNewSec(g, 3, "负面名声清零", "清零学校 crossdress / herm 与城镇 8 项负面名声，并删除衰减队列。正面名声、怀孕名声有独立按钮；怀孕上限随生育次数变化，需先抬上限。");
		var schTxt = "—";
		try {
			if (V && V.schoolrep && typeof V.schoolrep === "object") {
				schTxt = "crossdress=" + String(V.schoolrep.crossdress === undefined ? 0 : V.schoolrep.crossdress) + "，herm=" + String(V.schoolrep.herm === undefined ? 0 : V.schoolrep.herm);
			}
		} catch (e1) {}
		var fRow = el("div", MCE_CLS.row);
		fRow.appendChild(el("span", MCE_CLS.rowLbl, "学校名声：" + schTxt + " ｜ 城镇负面合计 " + (function () {
			try {
				var tot = 0, V1 = getV();
				for (var j = 0; j < mbCEYanlingFameNeg.length; j++) {
					var kk = mbCEYanlingFameNeg[j];
					if (V1 && V1.fame && typeof V1.fame[kk] === "number") { tot += V1.fame[kk]; }
				}
				return String(tot);
			} catch (e2) { return "—"; }
		})() + " 点"));
		s3.appendChild(fRow);
		var s3g = mceBtnGrid(s3);
		mbCEYanlingRenderBtn(s3g, "一键清零：学校异装名声", MCE_CLS.gold, mbCEYanlingPurgeCross, "清 $schoolrep.crossdress 并删 $school_crossdress_message");
		mbCEYanlingRenderBtn(s3g, "一键清零：全部负面名声", MCE_CLS.gold, mbCEYanlingPurgeFame, "学校 crossdress/herm + 城镇 fame 负面 8 项 + 衰减队列");
		mbCEYanlingRenderBtn(s3g, "一键拉满：怀孕名声（先抬上限）", MCE_CLS.gold, mbCEYanlingUncapPregnancyFame, "名声上限：旧版 0.5.12/13 = clamp(总生育,1,8)*250（抬到 8 次）；0.5.14 = clamp(总生育+1,1,8)*250（抬到 7 次）。只写名声会被 fameclamp 当场压回，本按钮把 sexStats.vagina.pregnancy.totalBirthEvents 抬到对应次数（上限 2000）再写 fame.pregnancy=2000。副作用：生育次数显示变化、特质档位变化、处女膜判定转 false、公开名声任务目标升到 2000；schism/scarlet 处女膜恢复会把计数清零，上限随之塌回 250。后庭计数不动（避免顺带解锁肛孕判定）。");
		mbCEYanlingRenderBtn(s3g, "撤销：怀孕名声上限", MCE_CLS.gold, mbCEYanlingRestorePregnancyFame, "按留痕 yanling:uncap_pregnancy_fame 的 before 还原 sexStats.vagina.pregnancy.totalBirthEvents 与 fame.pregnancy；原态是「键不存在」时走 delete（避免写 undefined 被 clamp 成 NaN）。留痕只记首次点击前，重复拉满不会覆盖最初原值，所以撤销总能回到「改之前」。全局撤销中心不解言灵类（08c-undo-center.js:30），回退入口只有这里。");
		mbCEYanlingRenderBtn(s3g, "一键拉满：正面名声", MCE_CLS.gold, mbCEYanlingMaxFame, "fame.good / business / scrap / social / model 各写 2000（实证 clamp 上限 2000；pregnancy 上限动态不写）");
	}

	/* ⑩ 枝叶变装（v2.1.8 玩家实测诉求：衣柜没有枝叶上衣和裙子、没得卖、「枝叶衣服没法进柜子」） */
	function mbCEYanlingSecLeaf(g, ctx) {
		void ctx;
		var s10 = mceNewSec(g, 10, "枝叶变装", "把上/下装换成枝叶上衣 / 枝叶下衣，原衣进衣柜，可一键还原；枝叶装也会放一份进衣柜，之后可直接再穿。外套层会一并收起，避免遮住枝叶。穿诅咒衣物时拒绝变装。");
		var leafTxt = mbCEYanlingLeafStatusText();
		s10.appendChild(el("div", MCE_CLS.hint, "当前躯干槽：" + leafTxt[0]));
		s10.appendChild(el("div", MCE_CLS.hint, "变装状态：" + leafTxt[1]));
		var s10g = mceBtnGrid(s10);
		mbCEYanlingRenderBtn(s10g, "变身：枝叶上衣 + 枝叶下衣", MCE_CLS.gold, mbCEYanlingLeafSuit, "4 躯干槽原衣进衣柜（带 mbCE_leafStored 标记）→ 上装写 leaf shirt、下装写 leaf skirt、外套层置裸；枝叶本体同时入柜（mbCE_leafCopy，按 name 防重复）");
		mbCEYanlingRenderBtn(s10g, "还原：换回原服装", "mce-red", mbCEYanlingLeafRevert, "按 $mbCE_yanling.leaf 记录还原 4 槽，并从衣柜回收带标记的原衣；枝叶副本保留可继续穿");
	}

	/* ④ 身体与衣物（对照 CheatExtend 1.1.3「快捷言灵」补入；v2.0.2 拆出 ⑤ 精神与体液） */
	function mbCEYanlingSecCloth(g, ctx) {
		void ctx;
		var s4 = mceNewSec(g, 4, "身体与衣物", "一键烘干 4 项衣物湿度；衣物加固按各件 integrity_max 回满耐久，不会超上限。");
		var wetTxt = "—", durTxt = "—";
		try {
			var Vw = getV();
			if (Vw) {
				wetTxt = ["upperwet", "lowerwet", "underupperwet", "underlowerwet"].map(function (k) { return (typeof Vw[k] === "number") ? String(Vw[k]) : "—"; }).join(" / ");
				durTxt = ["upper", "lower", "under_upper", "under_lower"].map(function (sl) {
					var w = Vw.worn ? Vw.worn[sl] : null;
					if (!w || !w.name || w.name === "naked") { return sl + "：空"; }
					return sl + "：" + String(w.integrity);
				}).join(" ｜ ");
			}
		} catch (eW) {}
		var wRow = el("div", MCE_CLS.row);
		wRow.appendChild(el("span", MCE_CLS.rowLbl, "湿度（上 / 下 / 内上 / 内下）："));
		wRow.appendChild(el("span", "mce-value", wetTxt));
		s4.appendChild(wRow);
		s4.appendChild(el("div", MCE_CLS.hint, "耐久 " + durTxt));
		var s4g = mceBtnGrid(s4);
		mbCEYanlingRenderBtn(s4g, "一键烘干衣服", MCE_CLS.gold, mbCEYanlingDryClothes, "4 项衣物湿度归零");
		mbCEYanlingRenderBtn(s4g, "衣物加固（耐久回满）", MCE_CLS.gold, mbCEYanlingRepairClothes, "4 主槽按各自 integrity_max 写满；穿着的 naked 槽自动跳过");
	}

	/* ⑤ 精神与体液（v2.0.2 从「身体与衣物」拆出：这两项不碰衣物，混在一起让玩家以为都是衣服相关） */
	function mbCEYanlingSecMind(g, ctx) {
		void ctx;
		var s5 = mceNewSec(g, 5, "精神与体液", "精液容量抬到上限并补满；精神恢复把 control 拉满 1000、hallucinogen 清零。");
		var s5g = mceBtnGrid(s5);
		mbCEYanlingRenderBtn(s5g, "精液补满", MCE_CLS.gold, mbCEYanlingSemen, "容量（$semen_volume）抬到 $semen_max、当前量（$semen_amount）同步写满——原版满判据是 amount >= volume（L104935），旧写法只到「半满」");
		mbCEYanlingRenderBtn(s5g, "精神恢复（控制拉满 + 幻觉清零）", MCE_CLS.gold, mbCEYanlingMind, "$control=1000、$hallucinogen=0");
	}

	/* ⑥ 数值快补 */
	function mbCEYanlingSecStats(g, ctx) {
		void ctx;
		var s6 = mceNewSec(g, 6, "数值快补", "补齐快速面板没有入口的原版数值与玩家转化 build：学业、喷雾、催眠、誓言按来源分组，逐项写入。");
		var s6g = mceBtnGrid(s6);
		mbCEYanlingRenderBtn(s6g, "施虐 / 受虐拉满（1000）", MCE_CLS.gold, mbCEYanlingSadism, "$sadism / $masochism = 1000");
		mbCEYanlingRenderBtn(s6g, "奶量补满（上限 6000）", MCE_CLS.gold, mbCEYanlingMilk, "milk_max 归一到原版合法档 6000（3000/6000 两档），milk_volume 与 milk_amount 一起写满，避开每日 clamp 与「不满」假象");
		mbCEYanlingRenderBtn(s6g, "解除成就限制", MCE_CLS.gold, mbCEYanlingFeats, "$feats.locked = false（原版以 isnot true 判已解锁）");
		mbCEYanlingRenderBtn(s6g, "罗宾存款清零", MCE_CLS.gold, mbCEYanlingRobinMoney, "$robinmoney = 0");
		mbCEYanlingRenderBtn(s6g, "今晚艾弗里来约", MCE_CLS.gold, mbCEYanlingAveryDate, "$averydate = 1（21 点前到宅邸触发）");
		mbCEYanlingRenderBtn(s6g, "获知校长办公室密码", MCE_CLS.gold, mbCEYanlingHeadPassword, "$headpasswordknown = 1");
		mbCEYanlingRenderBtn(s6g, "集齐所有种子", MCE_CLS.gold, mbCEYanlingSeeds, "调原版 window.unlockAllSeeds()，不自造种子表");
		mbCEYanlingRenderBtn(s6g, "清理农田 + 补 5 袋堆肥", MCE_CLS.gold, mbCEYanlingFarm, "$farm.clearing = 0、$fertiliser.current += 5");
		/* 2026-12-07 原帖补遗：按「学业与金钱 / 喷雾 / 催眠与誓言」分组，按钮顺序不变，只加小标题。 */
		s6.appendChild(el("div", "mce-subhead", "原帖补遗 · 学业与金钱"));
		var s6g2 = mceBtnGrid(s6);
		mbCEYanlingRenderBtn(s6g2, "开卷有益（四科 +20 / 星标 +1）", MCE_CLS.gold, mbCEYanlingAcademic, "原帖：$science_exam += 20 … $science_star += 1 …；考试进度 0–200、星标 0–3，超出按原版上限钳制");
		mbCEYanlingRenderBtn(s6g2, "衣柜容量 1000", MCE_CLS.gold, mbCEYanlingWardrobe, "原帖：V.wardrobe.space = 1000；原版只在家具变更时重算，换衣柜家具会被 wardrobeSpaceUpdater 覆盖");
		mbCEYanlingRenderBtn(s6g2, "回自控 +200", MCE_CLS.gold, mbCEYanlingControl200, "原帖：$control += 200；不是「精神恢复」的拉满 1000，保留增量语义并钳到 1000");
		mbCEYanlingRenderBtn(s6g2, "招财 +£888", MCE_CLS.gold, mbCEYanlingMoney, "原帖 9 楼：$money += 88800；后两位是小数位，直接按便士整数加");
		s6.appendChild(el("div", "mce-subhead", "胡椒喷雾"));
		var s6g3 = mceBtnGrid(s6);
		mbCEYanlingRenderBtn(s6g3, "胡椒喷雾 +1（含上限）", MCE_CLS.gold, mbCEYanlingSpray, "原帖 21 楼：$spray += 1、$spraymax += 1；按原版 spray() 的 0–spraymax 回夹");
		mbCEYanlingRenderBtn(s6g3, "胡椒喷雾上限 +1", "", mbCEYanlingSprayMax, "原帖 21 楼：只写 $spraymax += 1，不补弹药");
		mbCEYanlingRenderBtn(s6g3, "无限胡椒喷雾（开关）", "", mbCEYanlingSprayInfinite, "原帖 21 楼：$infinitespray = 1；开启前至少要有 1 瓶，再点关闭写回 0");
		mbCEYanlingRenderBtn(s6g3, "胡椒喷雾补满", "", mbCEYanlingSprayFill, "作弊扩展快捷言灵：$spray = $spraymax；只补弹药，不改上限");
		s6.appendChild(el("div", "mce-subhead", "催眠与誓言"));
		var s6g4 = mceBtnGrid(s6);
		mbCEYanlingRenderBtn(s6g4, "清除三种催眠特质", "", mbCEYanlingHypnoTraits, "作弊扩展「去催眠特质」：delete $hypnosis_traits.scream / cover / deviancy + 对应 $hypnosisTimers；保留好奇/暗示");
		mbCEYanlingRenderBtn(s6g4, "恢复神殿贞洁誓言", "", mbCEYanlingTempleVow, "作弊扩展「神殿贞洁誓言」：$player.virginity.temple = true；不补 $templePromised，避免伪造 NPC 约定");
		s6.appendChild(el("div", "mce-subhead", "玩家转化 build"));
		var buildRow = el("div", MCE_CLS.row);
		buildRow.appendChild(el("span", MCE_CLS.rowLbl, "玩家转化 build："));
		var buildSel = el("select", "mce-sel");
		Object.keys(mbCEYanlingBuildMap).forEach(function (k) {
			var opt = el("option", "", mbCEYanlingBuildMap[k] + "（$" + k + "build）");
			opt.value = k;
			buildSel.appendChild(opt);
		});
		buildSel.value = "angel";
		var buildInp = el("input", MCE_CLS.inp);
		buildInp.type = "number"; buildInp.min = "0"; buildInp.max = "100"; buildInp.value = "100";
		buildInp.title = "原帖写 100；0–100 为原版转化进度档";
		var buildBtn = el("button", "mce-btn mce-gold", "写入 build");
		buildBtn.type = "button";
		buildBtn.title = "只保留原版 7 项：$wolfbuild / $catbuild / … / $demonbuild；只写选中的一项；$fallenangelbuild 不存在，已剔除";
		buildBtn.addEventListener("click", function () {
			var r = mbCEYanlingBuild(buildSel.value, buildInp.value);
			if (r && r.msg) { setStatus(r.msg, r.ok ? MCE_CLS.ok : MCE_CLS.err); }
			mbCEFlashRow(buildBtn);
			renderYanling();
		});
		buildRow.appendChild(buildSel);
		buildRow.appendChild(buildInp);
		buildRow.appendChild(buildBtn);
		s6.appendChild(buildRow);
		s6.appendChild(mceFoldHint("玩家转化 build 只保留原版 7 项：狼 / 猫 / 牛 / 鸟 / 狐 / 天使 / 恶魔。原帖里由 maplebirch 新世界注入的 14 项已从面板移除；$fallenangelbuild 不存在，不提供。"));
	}

	/* ⑦ 天气 */
	function mbCEYanlingSecWeather(g, ctx) {
		void ctx;
		var s7 = mceNewSec(g, 7, "天气", "直调原版 setWeather() 切换 7 种天气；雨 / 雪由气温自动决定，不单列。");
		var s7g = mceBtnGrid(s7);
		["clear", "lightClouds", "heavyClouds", "lightPrecipitation", "heavyPrecipitation", "storm", "thunderstorm"].forEach(function (wt) {
			mbCEYanlingRenderBtn(s7g, "切到「" + mbCEYanlingWeatherMap[wt] + "」", "", function () { return mbCEYanlingWeather(wt); }, "setWeather(\"" + wt + "\", true)");
		});
	}

	/* ⑧ 角色放逐 */
	function mbCEYanlingSecBanish(g, ctx) {
		void ctx;
		var s8 = mceNewSec(g, 8, "角色放逐", "格威岚走原版 scorned 线（9 天）；凯拉尔 / 惠特尼只切换 state（监狱 / 地牢），不伪造剧情进度。");
		var npcTxt = "—";
		try {
			var statList = [];
			["Gwylan", "Kylar", "Whitney"].forEach(function (nm) {
				var p = mbCEYanlingNpc(nm);
				statList.push(nm + "=" + (p ? String(p.state) : "无槽位"));
			});
			npcTxt = statList.join(" ｜ ");
		} catch (eN) {}
		s8.appendChild(el("div", MCE_CLS.hint, "当前 NPC 状态：" + npcTxt));
		var s8g = mceBtnGrid(s8);
		mbCEYanlingRenderBtn(s8g, "格威岚 · 放逐 9 天", "mce-red", mbCEYanlingGwylanBanish, "state=scorned + $daily.gwylan.preventProgress=true + $gwylan.timer.scorned=+9 天");
		mbCEYanlingRenderBtn(s8g, "格威岚 · 立即召回", MCE_CLS.gold, mbCEYanlingGwylanRecall, "state=active + 清 timer.scorned / timer.nobody（等价于道歉线 addDays(-3) 提前解禁）");
		mbCEYanlingRenderBtn(s8g, "凯拉尔 · 送进监狱", "mce-red", function () { return mbCEYanlingKylar(true); }, "state=prison（原版监狱专属线按此值触发）");
		mbCEYanlingRenderBtn(s8g, "凯拉尔 · 捞回", MCE_CLS.gold, function () { return mbCEYanlingKylar(false); }, "state=active");
		mbCEYanlingRenderBtn(s8g, "惠特尼 · 关进地牢", "mce-red", function () { return mbCEYanlingWhitney(true); }, "state=dungeon（188677 四处地牢事件按此值触发）");
		mbCEYanlingRenderBtn(s8g, "惠特尼 · 放回", MCE_CLS.gold, function () { return mbCEYanlingWhitney(false); }, "state=active + $whitneyrescued=true（等价原版 rescued 分支 188671-188673；只写 active 会丢救援专属剧情）");
		s8.appendChild(mceFoldHint("惠特尼不提供「枷锁示众」：pillory 由原版承租人状态联动（188675 按承租人姓名判定），只写 state 会出现「人不在枷锁却显示示众」的错位。凯拉尔亦同：其监狱线除 state 还要配套键，本组只做 state 层（与原版 npcset 等价），不伪造监狱进度。"));
	}

	/* ⑨ 监狱庇护（v2.0.3 新增：原 $prison.protection 是枚举字符串，数字档位在半失效，见上方 mbCEYanlingPrisonProtect 注释） */
	function mbCEYanlingSecPrison(g, ctx) {
		var V = ctx.V;
		var s9 = mceNewSec(g, 9, "监狱庇护", "原版监狱庇护只有「有 / 无」两态：疤痕或纹身狱友分支。写入对应值可屏蔽狱中 attention 事件；清除则恢复随机遭遇。");
		var protTxt = "—";
		try {
			var pv = (V && V.prison) ? V.prison.protection : undefined;
			protTxt = (V && V.prison) ? (pv === "" ? "无庇护（空串）" : (pv === undefined ? "未设置（字段缺省，等价无庇护）" : JSON.stringify(pv))) : "本存档无监狱对象（尚未进过监狱）";
		} catch (eP) { /* 读数失败（存档冻结/结构异常）→ 面板展示降级为占位符，不影响按钮写入 */ }
		s9.appendChild(el("div", MCE_CLS.hint, "当前庇护 = " + protTxt));
		var s9g = mceBtnGrid(s9);
		mbCEYanlingRenderBtn(s9g, "疤痕狱友庇护", MCE_CLS.gold, function () { return mbCEYanlingPrisonProtect("scarred"); }, "prison.protection = \"scarred\"（原版 14 处同值；早餐 / 午餐走 scarred 狱友分支）");
		mbCEYanlingRenderBtn(s9g, "纹身狱友庇护", MCE_CLS.gold, function () { return mbCEYanlingPrisonProtect("tattooed"); }, "prison.protection = \"tattooed\"（651145 / 658072 有对应判定分支）");
		mbCEYanlingRenderBtn(s9g, "清除庇护", "", function () { return mbCEYanlingPrisonProtect(""); }, "prison.protection = \"\"（空串为假值，恢复 attention 事件的随机遭遇）");
		s9.appendChild(el("div", MCE_CLS.hint, "注意：狱友声望档位（0-5）与纹身程度（0-100）是另外两个**数字**档位（狱友线声望），在「场景 → 地点」页的监狱组里调，与本组不是同一个变量。"));
	}

	/* ⑬ 格威岚 · 森林商店（合并原 ⑬ / ⑭ 项圈 / ⑮ 三块：按主题收拢，按钮顺序 = 今日对话 → 仪式与委托 → 计数与渴望 → 催眠 → 项圈）
	   逐条对应 dol吧「言灵分享：森林商店相关」帖：4L 讲故事 / 6L 街机 / 7L 仪式 / 8L 渴望 / 11L 委托 / 12L 催眠 / 15L 计数 / 17L 宠物床 / 16-17L 项圈。
	   原版取证行号：414843-414859 / 141655 / 532472 / 414891 / 405614 / 392995-393061 / 345281-345282 / 78554 / 169336 / 384348 / 414728 / 405620 / 392612 / 415091 / 169245 / 169373 / 198062-198065 / 198496。 */
	function mbCEYanlingSecGwylan(g, ctx) {
		void ctx;
		var s13 = mceNewSec(g, 13, "格威岚 · 森林商店", "格威岚全功能：今日对话 / 仪式与委托 / 计数与渴望 / 催眠 / 项圈。只在原版键已存在时写入，未开线会拒绝。");
		var gTxt = "读取失败";
		try {
			var Vs = getV();
			gTxt = "故事 " + mbCEYanlingGwTalkText(Vs) + " ｜ " + mbCEYanlingGwRitualText(Vs) + " ｜ 委托：" + mbCEYanlingGwRequestText(Vs) + " ｜ " + mbCEYanlingGwPetBedText(Vs) + " ｜ 看海 " + mbCEYanlingGwSeaText(Vs) + " / 亲密 " + mbCEYanlingGwSexText(Vs) + " ｜ 街机 " + mbCEYanlingGwArcText(Vs) + " ｜ 催眠计时 " + mbCEYanlingGwCdText(Vs) + " ｜ 项圈：" + mbCEYanlingGwCollarText(Vs);
		} catch (eS) { void eS; }
		s13.appendChild(el("div", MCE_CLS.hint, "当前：" + gTxt));
		s13.appendChild(el("div", MCE_CLS.hint, "剧情页的格威岚动作已收进本组：仪式→「无限仪式」；催眠→「重置催眠 cd」（所有计时桶压半程）；要求→「完成当前委托」；讲故事→「解除今日讲故事限制」。阶段 1-5 在阶段页「格威岚 · 阶段主线」。"));

		s13.appendChild(el("div", MCE_CLS.hint, "▸ 今日对话"));
		var s13g = mceBtnGrid(s13);
		mbCEYanlingRenderBtn(s13g, "解除今日讲故事限制", MCE_CLS.gold, mbCEYanlingGwylanTalk, "clothesTalk=-1000、enoughTalk=false（414843-414859；只当日有效，跨日自动恢复 3 件限制）");

		s13.appendChild(el("div", MCE_CLS.hint, "▸ 仪式与委托"));
		var s13r = mceBtnGrid(s13);
		mbCEYanlingRenderBtn(s13r, "无限仪式（冷却清零）", MCE_CLS.gold, mbCEYanlingGwylanRitualReady, "$gwylan.timer.ritual=当前时刻（414891 判据 dayDifference<=0）");
		mbCEYanlingRenderBtn(s13r, "仪式延期 7 天", "", mbCEYanlingGwylanRitualDelay, "ritual=+7 天（同原版完成一次后的冷却 405614）");
		mbCEYanlingRenderBtn(s13r, "完成当前委托", MCE_CLS.gold, mbCEYanlingGwylanRequestDone, "等价 <<gwylanRequestEnd>>（392995-393061）：requestDone + count++ + timer[event]+14 天");
		mbCEYanlingRenderBtn(s13r, "宠物床续 7 天", "", mbCEYanlingGwylanPetBed, "timer.petBed=+7 天（392612；需已解锁 partners，415091）");

		s13.appendChild(el("div", MCE_CLS.hint, "▸ 计数与渴望"));
		var s13c = mceBtnGrid(s13);
		mbCEYanlingRenderBtn(s13c, "渴望拉满（lust/dom）", MCE_CLS.gold, mbCEYanlingGwylanDesire, "lust=100 / dom=150（clamp 345281-345282；原帖 $NPCName[7].corr 在本版 0 命中）");
		mbCEYanlingRenderBtn(s13c, "看海次数 +20", "", mbCEYanlingGwylanSea, "$gwylan.sea += 20（384348 / 414728 按 >=5 判定）");
		mbCEYanlingRenderBtn(s13c, "亲密仪式 +5", "", mbCEYanlingGwylanSex, "$dateCount.GwylanSex += 5（partners 门槛 >=5，414728）");
		mbCEYanlingRenderBtn(s13c, "街机计数设为 7", "", mbCEYanlingArcadeCount, "$tenyclusPlayCount=7（future_suit 需求 141655；gte 1 and lt 7 的 Play Tenyclus 入口随之关闭）");

		s13.appendChild(el("div", MCE_CLS.hint, "▸ 催眠"));
		var s13h = mceBtnGrid(s13);
		mbCEYanlingRenderBtn(s13h, "重置催眠 cd", "", mbCEYanlingHypnoCd, "清 $daily.gwylan.hypnosis（386337）+ 所有 $hypnosisTimers[*].time 压到 floor(max/2)（386427-386436 的「效果仍强」门槛）；只降不升，缺 max 的旧桶不动");
		mbCEYanlingRenderBtn(s13h, "刷新当天催眠次数", "", mbCEYanlingHypnoDaily, "delete $daily.gwylan.hypnosis + $hypnosis_potency（386337 / 389060）");
		mbCEYanlingRenderBtn(s13h, "清除好奇（催眠特质）", "mce-red", mbCEYanlingClearCuriosity, "delete $hypnosis_traits.devotion / $hypnosisTimers.devotion；其它催眠键不动");

		s13.appendChild(el("div", MCE_CLS.hint, "▸ 项圈（破损不可逆）"));
		var s13k = mceBtnGrid(s13);
		mbCEYanlingRenderBtn(s13k, "戴上眷属项圈并锁死", MCE_CLS.gold, mbCEYanlingCollarLock, "$worn.neck → familiar collar + cursed=1（169245 / 169373 锁死判据）；原颈饰进衣柜");
		mbCEYanlingRenderBtn(s13k, "标记项圈破损（broken）", "mce-red", mbCEYanlingCollarBreak, "type+broken + eventskipoverrule=1（198062-198065 / 198496 空分支：不脱、只改描述）");
	}

	/* ⑭ 绝望轮回 · 结局与成就（与格威岚无关，独立成块） */
	function mbCEYanlingSecEndings(g, ctx) {
		void ctx;
		var s14 = mceNewSec(g, 14, "绝望轮回 · 结局与成就", "补齐 7 个绝望轮回结局与 Trials of Faith 成就；只写结局 / 成就，不伪造轮回进度。");
		var endTxt = "读取失败";
		try {
			var Ve = getV();
			var ed0 = "—/7";
			if (Ve && Array.isArray(Ve.hcEndings)) {
				ed0 = Ve.hcEndings.length + "/7" + ((Ve.feats && Ve.feats.currentSave && Ve.feats.currentSave["Trials of Faith"] !== undefined) ? "（成就已有）" : "");
			}
			endTxt = "结局 " + ed0;
		} catch (eE) { void eE; }
		s14.appendChild(el("div", MCE_CLS.hint, "当前：" + endTxt));
		var s14g = mceBtnGrid(s14);
		mbCEYanlingRenderBtn(s14g, "绝望轮回：补齐七结局 + 成就", MCE_CLS.gold, mbCEYanlingHopelessEndings, "$hcEndings 补 A-F/S（锁子甲需求 141965）+ V.feats.currentSave[\"Trials of Faith\"] 直写");
	}

	/* ⑪ 艾弗里办公室（补）（v2.1.16：玩家给的 SugarCube setter 片段落地为按钮 + 撤销） */
	function mbCEYanlingSecAvery(g, ctx) {
		void ctx;
		var s11 = mceNewSec(g, 11, "艾弗里办公室（补）", "补上 averySeen 的 office 标记，解锁办公室「个人助理」打工入口；不伪造登场、未驱逐、未受伤等前置。重复点击不累积。");
		var avState = "未开通", avNpc = "无槽位";
		try {
			var Va = getV();
			avState = (Va && Array.isArray(Va.averySeen) && Va.averySeen.indexOf("office") !== -1) ? "已开通" : "未开通";
			var pa = mbCEYanlingNpc("Avery");
			if (pa) { avNpc = "已登场（" + String(pa.state) + "）" + (pa.init === 1 ? "" : "，init 未完成"); }
		} catch (eA) { void eA; }
		var aRow = el("div", MCE_CLS.row);
		aRow.appendChild(el("span", MCE_CLS.rowLbl, "当前："));
		aRow.appendChild(el("span", "mce-value", avState + " ｜ 艾弗里：" + avNpc));
		s11.appendChild(aRow);
		var s11g = mceBtnGrid(s11);
		mbCEYanlingRenderBtn(s11g, "补上「办公室」标记", MCE_CLS.gold, mbCEYanlingAveryOffice, "把 office 写进 $averySeen（去重，等同原版 pushUnique）；只补这一项，不伪造登场 / 受伤等前置");
		mbCEYanlingRenderBtn(s11g, "撤销：移除「办公室」标记", "mce-red", mbCEYanlingAveryOfficeRevert, "按 yanling:avery_office 留痕还原；改前键不存在时走 delete（不留空数组）");
	}

	/* ⑫ 作弊模式（无副作用开启） */
	function mbCEYanlingSecCheat(g, ctx) {
		void ctx;
		var s12 = mceNewSec(g, 12, "作弊模式", "开启原版作弊面板与特殊衣物解锁，但不锁成就：只写 cheatsEnabled，并给 earnFeat 装豁免钩子。关闭按留痕还原。");
		var chState = "未开启", chFeats = "—";
		try {
			var Vc = getV();
			var gOn = !!(Vc && Vc.mbCE_cheatGuard === true);
			chState = mbCEYanlingCheatOnState(Vc, gOn);
			chFeats = mbCEYanlingCheatFeatState(Vc, gOn);
		} catch (eC) { void eC; }
		var cRow = el("div", MCE_CLS.row);
		cRow.appendChild(el("span", MCE_CLS.rowLbl, "当前："));
		cRow.appendChild(el("span", "mce-value", chState + " ｜ " + chFeats));
		s12.appendChild(cRow);
		var s12g = mceBtnGrid(s12);
		mbCEYanlingRenderBtn(s12g, "开启作弊（无副作用）", MCE_CLS.gold, mbCEYanlingCheatOn, "$cheatsEnabled=true，不写 $feats.locked；成就豁免钩子保证 earnFeat / earnHourlyFeats 照常结算，换页也不再回锁");
		mbCEYanlingRenderBtn(s12g, "关闭作弊模式", "mce-red", mbCEYanlingCheatOff, "按 yanling:cheat_on 留痕还原 $cheatsEnabled 与 $feats.locked，并停用成就豁免");
		mbCEYanlingSecAutoDry(s12, s12g);
	}
	/* 0.5.14 新增 Auto dry（$cheatClothesAutoDry），旧版无此字段不渲染 */
	function mbCEYanlingAutoDryState() {
		var on = false, active = false;
		try {
			var V = getV();
			if (V && V.cheatClothesAutoDry === true) { on = true; }
			if (V && (V.cheatsEnabled === true || V.debug === true)) { active = true; }
		} catch (eAd) { void eAd; /* 状态读取失败按关闭展示 */ }
		return { on: on, active: active };
	}
	function mbCEYanlingSecAutoDry(sec, grid) {
		if (!(typeof mbCEIs514 === "function" && mbCEIs514())) { return; }
		var st = mbCEYanlingAutoDryState(), adOn = st.on;
		var stateText = adOn ? ("已开启" + (st.active ? "" : "（作弊模式未开启，尚未生效）")) : "已关闭";
		var adRow = el("div", MCE_CLS.row);
		adRow.appendChild(el("span", MCE_CLS.rowLbl, "Auto dry（0.5.14 衣物自动干燥）："));
		adRow.appendChild(el("span", "mce-value", stateText));
		sec.appendChild(adRow);
		mbCEYanlingRenderBtn(grid, adOn ? "关闭 Auto dry" : "开启 Auto dry", adOn ? "mce-red" : MCE_CLS.gold, function () {
			return mbCEYanlingCheatAutoDry(!adOn);
		}, "写 $cheatClothesAutoDry；官方在 effect.js / ingame.js 以 (V.cheatsEnabled || V.debug) && V.cheatClothesAutoDry 生效，未开作弊模式时不会起作用");
	}

	/* 页尾说明折叠块（v2.0.2 按键重排：说明与边界不再伪装成"第 4 个区块"，改为页尾折叠块，不占编号，默认 2 行） */
	function mbCEYanlingRenderInfo(pane, ctx) {
		void ctx;
		var sInfo = el("div", "mce-block");
		var sInfoh = el("div", "mce-sec-title");
		sInfoh.appendChild(el("span", "", "说明与边界（点开查看）"));
		sInfo.appendChild(sInfoh);
		var sInfobody = el("div", "mce-foldbox");
		sInfobody.setAttribute("data-open", "0");
		var sInfotoggle = el("div", "mce-hint mce-fold", "只拦服装性别链；压力循环不受影响；不依赖原版文案；全部动作可回退；关闭即卸载钩子；名声清零不撤销 NPC 已有的性别认知。");
		sInfotoggle.setAttribute("data-open", "0");
		sInfotoggle.setAttribute("role", "button");
		sInfotoggle.setAttribute("tabindex", "0");
		sInfotoggle.setAttribute("aria-expanded", "false");
		sInfotoggle.title = "点击展开 / 收起完整说明";
		function ylInfoFold() {
			var now = sInfobody.getAttribute("data-open") === "0" ? "1" : "0";
			sInfobody.setAttribute("data-open", now);
			sInfotoggle.setAttribute("data-open", "0"); /* body 收起时摘要保持 2 行 */
			sInfotoggle.setAttribute("aria-expanded", now === "1" ? "true" : "false");
		}
		sInfotoggle.addEventListener("click", ylInfoFold);
		sInfotoggle.addEventListener("keydown", function (ev) {
			if (ev.key === "Enter" || ev.key === " " || ev.keyCode === 13 || ev.keyCode === 32) { ev.preventDefault(); ylInfoFold(); }
		});
		sInfobody.appendChild(sInfotoggle);
		sInfobody.appendChild(el("div", MCE_CLS.hint, "① 只拦服装性别链，不改玩家性别、生殖器、外观；双生殖器仍走原版 herm 分支。"));
		sInfobody.appendChild(el("div", MCE_CLS.hint, "② 压力循环不受影响，本页只覆盖函数、不改语义。"));
		sInfobody.appendChild(mceFoldHint("③ 不依赖原版文案，只依赖 6 个变量键；原版更新不会整块失效。"));
		sInfobody.appendChild(el("div", MCE_CLS.hint, "④ 所有净化动作按 mbCE_wrote[\"yanling:op\"] 留痕，可在全局页回退。"));
		sInfobody.appendChild(el("div", MCE_CLS.hint, "⑤ 关闭开关立即卸载钩子；第三方重包时每秒自动重新包裹。"));
		sInfobody.appendChild(mceFoldHint("⑥ 学校异装名声清零不撤销 NPC 已有的性别认知。"));
		sInfo.appendChild(sInfobody);
		pane.appendChild(sInfo);
	}
