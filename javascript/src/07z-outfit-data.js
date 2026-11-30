/* 职责：衣装页数据表（07k-outfit-*）——把 DoL 0.5.12.13 原始 HTML 中 26 件
   `cursed = 1` 的服装按「颈部 / 面部 / 贞操 / 肢体拘束」四类收口。
   约束：
   - 只登记 26 条定义，不改 `setup.clothes` 模板；运行时按 slot + variable + name 查找，
     同名的 `chastity belt`（genitals / under_lower）与 `gold shackles`（hands / legs）靠槽位区分。
   - `straightjacket` 上/下两件在 UI 合并为 1 个操作项（members 两个条目），数据层仍保留 2 条定义，
     所以页面显示「26 件定义 / 25 个操作项」。
   - `special = true` 的条目在「去除」时二次确认；默认只脱、不销毁、不碰来源状态。 */

	var MB_CE_OUTFIT_ITEMS = [
		/* 颈部 4 */
		{ id: "neck_collar", group: "neck", slot: "neck", name: "collar", variable: "collar", zh: "项圈", special: false, note: "普通锁扣项圈" },
		{ id: "neck_freeuse", group: "neck", slot: "neck", name: "free use collar", variable: "freeuse", zh: "公用项圈", special: true, note: "与监狱 free use 惩罚绑定；默认只脱，不降惩罚" },
		{ id: "neck_collar_leash", group: "neck", slot: "neck", name: "collar with leash", variable: "collarleash", zh: "带牵引绳项圈", special: false, note: "带牵引绳" },
		{ id: "neck_freeuse_leash", group: "neck", slot: "neck", name: "free use collar with leash", variable: "freeuseleash", zh: "带牵引绳公用项圈", special: true, note: "与监狱 free use 惩罚绑定；默认只脱，不降惩罚" },
		/* 面部 8（gagfetish 为 cursed=0，不纳入） */
		{ id: "face_gag", group: "face", slot: "face", name: "gag", variable: "gag", zh: "口塞", special: true, note: "与监狱 gag 惩罚绑定；Prison Repunishment 可能补回" },
		{ id: "face_blindfold", group: "face", slot: "face", name: "blindfold", variable: "blindfold", zh: "眼罩", special: true, note: "与监狱 blindfold 惩罚绑定；Prison Repunishment 可能补回" },
		{ id: "face_gag_blindfold", group: "face", slot: "face", name: "gag and blindfold", variable: "gagblindfold", zh: "口塞眼罩", special: true, note: "口塞 + 眼罩组合；两个惩罚都可能补回" },
		{ id: "face_muzzle", group: "face", slot: "face", name: "muzzle", variable: "muzzle", zh: "口笼", special: false, note: "犬型口笼" },
		{ id: "face_bit_gag", group: "face", slot: "face", name: "bit gag", variable: "bitgag", zh: "嚼口塞", special: false, note: "马嚼式口塞" },
		{ id: "face_wolf_muzzle", group: "face", slot: "face", name: "wolf muzzle", variable: "wolfmuzzle", zh: "狼口笼", special: false, note: "狼型口笼" },
		{ id: "face_kitty_muzzle", group: "face", slot: "face", name: "kitty muzzle", variable: "kittymuzzle", zh: "猫口笼", special: false, note: "猫型口笼" },
		{ id: "face_penis_gag", group: "face", slot: "face", name: "penis gag", variable: "penisgag", zh: "阴茎口塞", special: true, note: "口腔占用型；去除不清理其他口腔状态" },
		/* 贞操 7（genitals 6 + under_lower 1） */
		{ id: "gen_chastity_belt", group: "chastity", slot: "genitals", name: "chastity belt", variable: "chastitybelt", zh: "贞操带", special: false, note: "生殖器槽；与内裤槽同名，按槽位区分" },
		{ id: "gen_chastity_cage", group: "chastity", slot: "genitals", name: "chastity cage", variable: "chastitycage", zh: "贞操笼", special: false, note: "生殖器槽" },
		{ id: "gen_gold_belt", group: "chastity", slot: "genitals", name: "gold chastity belt", variable: "goldchastitybelt", zh: "金贞操带", special: true, note: "origin = Underwater Temple；成就「Locked In Gold」；古董金带是另一件，不误删" },
		{ id: "gen_small_cage", group: "chastity", slot: "genitals", name: "small chastity cage", variable: "smallchastitycage", zh: "小贞操笼", special: false, note: "生殖器槽" },
		{ id: "gen_flat_cage", group: "chastity", slot: "genitals", name: "flat chastity cage", variable: "flatchastitycage", zh: "平贞操笼", special: false, note: "生殖器槽" },
		{ id: "gen_parasite", group: "chastity", slot: "genitals", name: "chastity parasite", variable: "slimechastitycage", zh: "寄生贞操笼", special: true, note: "来源状态：$vaginalchastityparasite / $penilechastityparasite / $analchastityparasite" },
		{ id: "under_chastity_belt", group: "chastity", slot: "under_lower", name: "chastity belt", variable: "chastitybelt", zh: "贞操带（内裤层）", special: false, note: "内裤槽；与生殖器槽同名，按槽位区分" },
		/* 肢体拘束 7 条定义（6 个操作项；拘束衣上下合并） */
		{ id: "feet_ankle_cuffs", group: "restraint", slot: "feet", name: "ankle cuffs", variable: "anklecuffs", zh: "脚镣", special: false, note: "worn.feet.type 含 shackle；去除必须同时清 leftleg / rightleg / feetuse" },
		{ id: "feet_ball_chain", group: "restraint", slot: "feet", name: "ball and chain", variable: "ballchain", zh: "球链", special: true, note: "监狱 cuffs 惩罚来源；默认只脱，不降惩罚" },
		{ id: "feet_vines", group: "restraint", slot: "feet", name: "vines", variable: "vines", zh: "藤蔓束缚", special: true, note: "原版 remove_shackle 会加 broken/feetruined；本页默认只脱不毁" },
		{ id: "hands_gold_shackles", group: "restraint", slot: "hands", name: "gold shackles", variable: "goldshackles", zh: "金手铐", special: false, note: "手部槽" },
		{ id: "legs_gold_shackles", group: "restraint", slot: "legs", name: "gold shackles", variable: "goldshackles", zh: "金脚铐", special: false, note: "腿部槽；与手铐同名，按槽位区分" },
		{ id: "upper_straightjacket", group: "restraint", slot: "upper", name: "straightjacket", variable: "straightjacket", zh: "拘束衣（上身）", special: true, note: "与 $asylumbound / pcAreArmsBound 绑定；去除必须解双臂" },
		{ id: "lower_straightjacket", group: "restraint", slot: "lower", name: "straightjacket bottom", variable: "straightjacket", zh: "拘束衣（下身）", special: true, note: "outfitSecondary = upper/straightjacket；与上身合并为一个操作项" }
	];

	/* 25 个 UI 操作项：单件直接同 id；拘束衣上下合并。 */
	var MB_CE_OUTFIT_VIEWS = [
		{ id: "neck_collar", group: "neck", zh: "项圈", en: "collar", members: ["neck_collar"] },
		{ id: "neck_freeuse", group: "neck", zh: "公用项圈", en: "free use collar", members: ["neck_freeuse"] },
		{ id: "neck_collar_leash", group: "neck", zh: "带牵引绳项圈", en: "collar with leash", members: ["neck_collar_leash"] },
		{ id: "neck_freeuse_leash", group: "neck", zh: "带牵引绳公用项圈", en: "free use collar with leash", members: ["neck_freeuse_leash"] },
		{ id: "face_gag", group: "face", zh: "口塞", en: "gag", members: ["face_gag"] },
		{ id: "face_blindfold", group: "face", zh: "眼罩", en: "blindfold", members: ["face_blindfold"] },
		{ id: "face_gag_blindfold", group: "face", zh: "口塞眼罩", en: "gag and blindfold", members: ["face_gag_blindfold"] },
		{ id: "face_muzzle", group: "face", zh: "口笼", en: "muzzle", members: ["face_muzzle"] },
		{ id: "face_bit_gag", group: "face", zh: "嚼口塞", en: "bit gag", members: ["face_bit_gag"] },
		{ id: "face_wolf_muzzle", group: "face", zh: "狼口笼", en: "wolf muzzle", members: ["face_wolf_muzzle"] },
		{ id: "face_kitty_muzzle", group: "face", zh: "猫口笼", en: "kitty muzzle", members: ["face_kitty_muzzle"] },
		{ id: "face_penis_gag", group: "face", zh: "阴茎口塞", en: "penis gag", members: ["face_penis_gag"] },
		{ id: "gen_chastity_belt", group: "chastity", zh: "贞操带", en: "chastity belt", members: ["gen_chastity_belt"] },
		{ id: "gen_chastity_cage", group: "chastity", zh: "贞操笼", en: "chastity cage", members: ["gen_chastity_cage"] },
		{ id: "gen_gold_belt", group: "chastity", zh: "金贞操带", en: "gold chastity belt", members: ["gen_gold_belt"] },
		{ id: "gen_small_cage", group: "chastity", zh: "小贞操笼", en: "small chastity cage", members: ["gen_small_cage"] },
		{ id: "gen_flat_cage", group: "chastity", zh: "平贞操笼", en: "flat chastity cage", members: ["gen_flat_cage"] },
		{ id: "gen_parasite", group: "chastity", zh: "寄生贞操笼", en: "chastity parasite", members: ["gen_parasite"] },
		{ id: "under_chastity_belt", group: "chastity", zh: "贞操带（内裤层）", en: "chastity belt", members: ["under_chastity_belt"] },
		{ id: "feet_ankle_cuffs", group: "restraint", zh: "脚镣", en: "ankle cuffs", members: ["feet_ankle_cuffs"] },
		{ id: "feet_ball_chain", group: "restraint", zh: "球链", en: "ball and chain", members: ["feet_ball_chain"] },
		{ id: "feet_vines", group: "restraint", zh: "藤蔓束缚", en: "vines", members: ["feet_vines"] },
		{ id: "hands_gold_shackles", group: "restraint", zh: "金手铐", en: "gold shackles", members: ["hands_gold_shackles"] },
		{ id: "legs_gold_shackles", group: "restraint", zh: "金脚铐", en: "gold shackles", members: ["legs_gold_shackles"] },
		{ id: "straightjacket_set", group: "restraint", zh: "拘束衣（上+下）", en: "straightjacket", members: ["upper_straightjacket", "lower_straightjacket"] }
	];

	var MB_CE_OUTFIT_GROUPS = [
		{ id: "neck", title: "颈部", sub: "4 件 · 项圈 / 牵引 / free use" },
		{ id: "face", title: "面部", sub: "8 件 · 口塞 / 眼罩 / 口笼" },
		{ id: "chastity", title: "贞操", sub: "7 件 · 贞操带 / 贞操笼 / 寄生" },
		{ id: "restraint", title: "肢体拘束", sub: "7 条定义 / 6 个操作项 · 脚镣 / 手铐 / 拘束衣" }
	];

	var MB_CE_OUTFIT_ITEM_MAP = {};
	var MB_CE_OUTFIT_VIEW_MAP = {};
	MB_CE_OUTFIT_ITEMS.forEach(function (it) { MB_CE_OUTFIT_ITEM_MAP[it.id] = it; });
	MB_CE_OUTFIT_VIEWS.forEach(function (v) { MB_CE_OUTFIT_VIEW_MAP[v.id] = v; });

	/* 视图成员 → 条目数组；找不到的成员直接过滤（防御数据表被外部改坏） */
	function mbCEOutfitViewEntries(view) {
		if (!view || !Array.isArray(view.members)) { return []; }
		return view.members.map(function (id) { return MB_CE_OUTFIT_ITEM_MAP[id]; }).filter(function (x) { return !!x; });
	}
	function mbCEOutfitViewSpecial(view) {
		return mbCEOutfitViewEntries(view).some(function (it) { return it.special === true; });
	}
	function mbCEOutfitViewNotes(view) {
		return mbCEOutfitViewEntries(view).map(function (it) { return it.note; }).filter(Boolean).join("；");
	}
