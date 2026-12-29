/* 职责：服装库目录（07z2）——从 setup.clothes 运行时生成可获取清单。
   口径（0.5.12.13 实测）：15 槽原始 1003 条；排除 wardrobeSkip 与未启用的 over_* 外套层后
   972 条 = 普通 837（含 26 件 cursed）+ 特殊 135。这里不硬编码 972，换版本后按实际目录重算。
   本文件只做只读整理；写存档在 07z2-outfit-catalog-actions.js。 */

var MB_CE_CAT_SLOTS = [
	{ id: "upper", zh: "上装" },
	{ id: "lower", zh: "下装" },
	{ id: "under_upper", zh: "内衣上" },
	{ id: "under_lower", zh: "内衣下" },
	{ id: "head", zh: "头部" },
	{ id: "face", zh: "面部" },
	{ id: "neck", zh: "颈部" },
	{ id: "hands", zh: "手部" },
	{ id: "handheld", zh: "手持" },
	{ id: "legs", zh: "腿部" },
	{ id: "feet", zh: "足部" },
	{ id: "genitals", zh: "生殖器" }
];

var MB_CE_CAT_CATS = [
	{ id: "upper", zh: "上装", slots: ["upper"] },
	{ id: "lower", zh: "下装", slots: ["lower"] },
	{ id: "under", zh: "内衣", slots: ["under_upper", "under_lower"] },
	{ id: "head", zh: "头部", slots: ["head"] },
	{ id: "face", zh: "面部", slots: ["face"] },
	{ id: "neck", zh: "颈部", slots: ["neck"] },
	{ id: "hands", zh: "手部 / 手持", slots: ["hands", "handheld"] },
	{ id: "legs", zh: "腿部", slots: ["legs"] },
	{ id: "feet", zh: "足部", slots: ["feet"] },
	{ id: "genitals", zh: "生殖器", slots: ["genitals"] }
];

var MB_CE_CAT_TYPE_ZH = {
	normal: "日常", costume: "戏服", formal: "正装", school: "校服", fetish: "恋物",
	hat: "帽子", bellyHide: "遮腹", serving: "服务", holy: "神圣", bellyShow: "露腹",
	swim: "泳装", sleep: "睡衣", athletic: "运动", cool: "酷", dance: "舞蹈",
	shade: "遮阳", waterproof: "防水", heels: "高跟", constricting: "紧身", naked: "裸露",
	maid: "女仆", rainproof: "防雨", unstealthy: "显眼", gag: "口塞", bookbag: "书包",
	torso_covering: "遮躯干", eerie: "诡异", chastity: "贞操", glasses: "眼镜", mask: "面具",
	riding: "骑乘", face_covering: "遮面", dark: "暗色", "strap-on": "穿戴", rugged: "粗犷",
	stealthy: "隐蔽", cage: "笼", asylum: "精神病院", diving: "潜水", prison: "监狱",
	chest_bind: "束胸", overalls: "背带", sticky: "黏着", lower_covering: "遮下", leash: "牵引",
	bimbo: "艳俗", binding: "束缚", blindfold: "眼罩", curious: "好奇", enchanting: "魅惑",
	esoteric: "秘术", fishing_rod: "钓竿", heavy: "厚重", hidden: "隐藏", pimp: "皮条客风",
	pushup: "聚拢", shackle: "镣铐", shrinking: "缩水", sticky_fingers: "黏手"
};

var MB_CE_CAT_SET_ZH = {
	"ballgown": "舞会礼服", "bathrobe": "浴袍",
	"bedsheet": "床单装", "butterfly dress": "蝴蝶连衣裙",
	"cardigan sailor uniform": "开衫水手服", "catsuit": "紧身连体衣",
	"chain tunic": "锁链束腰裙", "cheongsam": "旗袍",
	"cheongsamshort": "短旗袍", "christmasdress": "圣诞裙",
	"classic school swimsuit": "经典学校泳装", "classicopenshoulderlolita": "经典露肩洛丽塔",
	"classicsundress": "经典款夏日连衣裙", "cocoon": "茧式装",
	"confessorhabit": "告解员长袍", "confessorrobe": "告解员长袍",
	"cowonesie": "奶牛套装", "denim pinafore": "牛仔背带裙",
	"diving": "潜水服", "evangelist": "福音传道装",
	"evening gown": "晚礼裙", "exorcistcassock": "驱魔师长袍",
	"exorcisthabit": "驱魔师法衣", "face": "面部",
	"feet": "足部", "foreign school swimsuit": "异域校泳装",
	"froggy": "青蛙装", "futuresuit": "科幻风紧身衣",
	"genitals": "生殖器", "giftwrap": "礼物包装",
	"gingham": "格纹裙", "gothic": "哥特装",
	"gothicold": "经典哥特装", "haltersundress": "露背夏日连衣裙",
	"handheld": "手持", "hands": "手部",
	"hanfu": "汉服", "head": "头部",
	"hoodie": "卫衣", "initiate": "见习教徒长袍",
	"janet dress": "珍妮特连衣裙", "jingledress": "圣诞礼裙",
	"jingledresssleeveless": "圣诞无袖连衣裙", "jumpsuit": "连体囚服",
	"jumpsuitstylish": "时尚连身服", "kaiju": "怪兽装",
	"keyhole": "钥匙孔短裙", "kimono": "和服",
	"kimonomini": "迷你和服", "lacegown": "蕾丝睡袍",
	"latexleotard": "乳胶紧身连衣服", "leatherdress": "皮裙",
	"leder": "皮背带裤", "legs": "腿部",
	"leotard": "紧身衣", "leotardbunny": "紧身兔女郎装",
	"lolita dress": "洛丽塔连衣裙", "lolita lace nightgown": "洛丽塔蕾丝睡袍",
	"lolita maid": "洛丽塔女仆装", "lower": "下装",
	"maid": "女仆裙", "mermaid dress": "美人鱼裙",
	"milkmaid dress": "挤奶女工裙", "monk": "修士长袍",
	"monklewd": "性感司祭装", "monkspar": "修士格斗服",
	"monsterhoodie": "怪兽卫衣", "neck": "颈部",
	"nightgown": "睡袍", "nun": "修女袍",
	"nunavowed": "宣誓修女长袍", "nunlewd": "性感修女裙",
	"nunlolita": "洛丽塔修女裙", "nunlong": "修女长袍",
	"nunnovice": "见习修女长袍", "nunspar": "修女训练裙",
	"off-shoulder sweater dress": "一字肩毛衣连衣裙", "openshoulderlolita": "露肩洛丽塔",
	"openshouldersweater": "露肩毛衣", "over_lower": "外套下",
	"over_upper": "外套上", "over-shoulder sweater dress": "一字肩毛衣连衣裙",
	"overalls": "背带裤", "oversizedbuttondown": "超大的领扣衬衫",
	"oversizedhoodie": "超大款连帽衫", "patient": "病服",
	"pinafore": "背带裙", "pink nurse dress": "护士裙",
	"pinksweaterlarge": "超大款女式毛衣", "plaid pinafore": "格纹校服连衣裙",
	"plastic nurse dress": "塑料护士裙", "preppy shorts uniform": "学院风短裤制服",
	"preppy skirt uniform": "学院风制服裙", "princess dress": "公主裙",
	"puff sleeve a-line dress": "泡泡袖A字裙", "pumpkindress": "南瓜裙",
	"ragged dress": "破布连衣裙", "ribbon nightgown": "缎带睡袍",
	"rococo midi dress": "洛可可中长裙", "rose dress": "玫瑰婚纱",
	"rose suit": "玫瑰婚礼套装", "rose suit frilly": "荷叶边玫瑰婚礼套装",
	"ruffled nightgown": "褶边睡袍", "scarecrow": "稻草人装",
	"school swimsuit": "学校泳装", "see-through swimsuit": "透明泳装",
	"serafuku dress": "水手服", "sheer lace pyjama": "透光蕾丝睡衣",
	"shibari": "缚绳下装", "shortballgown": "短舞会礼服裙",
	"shrinemaiden": "巫女裙", "skele": "骷髅装",
	"skimpy leotard": "轻薄紧身衣", "skimpylolita": "轻薄洛丽塔裙",
	"split": "开叉裙", "straightjacket": "拘束服",
	"straightjacket unbound": "未系带拘束服", "striped sweater": "条纹毛衣",
	"sundress": "夏日连衣裙", "swan lake": "天鹅湖短裙",
	"swan lake fancy": "华丽天鹅湖短裙", "sweaterlarge": "超大款毛衣",
	"swimsuit": "泳装", "tie front dress": "前系带连衣裙",
	"towellarge": "大浴巾", "traditional maid": "传统女仆裙",
	"transparent nurse dress": "透明护士裙", "turtleneck leotard": "高领紧身衣",
	"under_lower": "内衣下", "under_upper": "内衣上",
	"unitard": "弹力紧身衣", "upper": "上装",
	"victorian maid": "维多利亚式女仆裙", "vintage pantsuit": "复古长裤套装",
	"vintage skirtsuit": "复古裙套装", "virginkillerdress": "童贞杀手裙",
	"waitress": "女侍者裙", "witch": "女巫裙",
	"witchgothic": "哥特女巫裙",
	/* 0.5.14 新增套装译名 */
	"hoodie dress": "连帽连衣裙",
	"plaid poncho": "格纹斗篷",
	"patterned poncho": "花纹斗篷",
	"blazer and hoodie": "西装外套配连帽衫",
	"lolita winter cape": "洛丽塔冬季斗篷",
	"mini rose dress": "迷你玫瑰裙",
	"boilersuit": "连体工装服",
	"dress with pinafore": "背带裙连衣裙",
	"sailor collar lolita dress": "水手领洛丽塔裙",
	"tracksuit maid": "运动风女仆装",
	"eveninggown split": "开叉晚礼服",
	"frilly mermaid": "荷叶边美人鱼裙",
	"ouji": "王子系服装",
	"feathered dress": "羽毛连衣裙",
	"sequin dress with boa": "羽毛披肩亮片裙",
	"jirai kei": "地雷系服装",
	"body shirt": "连体紧身上衣",
	"reverse bunny suit": "反穿兔女郎装",
	"cabaret": "卡巴莱"
};

function mbCEOutfitCatCatOf(slot) {
	for (var i = 0; i < MB_CE_CAT_CATS.length; i++) {
		if (MB_CE_CAT_CATS[i].slots.indexOf(slot) !== -1) { return MB_CE_CAT_CATS[i]; }
	}
	return { id: "other", zh: "其他", slots: [slot] };
}
function mbCEOutfitCatTypeList(t) {
	var arr = [];
	if (Array.isArray(t)) { arr = t; } else if (typeof t === "string") { arr = t.split(/[\s,]+/); }
	var out = [];
	arr.forEach(function (x) {
		if (!x) { return; }
		var v = String(x).trim();
		if (v && out.indexOf(v) === -1) { out.push(v); }
	});
	return out;
}
function mbCEOutfitCatTypeZh(t) { return MB_CE_CAT_TYPE_ZH[t] || t; }
function mbCEOutfitCatTypesZh(types) {
	return (types || []).map(mbCEOutfitCatTypeZh).join(" / ");
}
function mbCEOutfitCatSetZh(set) { return MB_CE_CAT_SET_ZH[set] || set || ""; }
function mbCEOutfitCatSkip(name) {
	if (!name) { return true; }
	var s = mbCEOutfitSetup();
	try {
		if (s && Array.isArray(s.wardrobeSkip) && s.wardrobeSkip.indexOf(name) !== -1) { return true; }
	} catch (e) { void e; }
	return ["naked", "towel top", "large towel", "towel skirt", "large towel bottom", "plant skirt", "plant top"].indexOf(name) !== -1;
}

function mbCEOutfitCatSpecialMap() {
	var s = mbCEOutfitSetup();
	var map = {};
	if (!s || !Array.isArray(s.specialClothes)) { return map; }
	s.specialClothes.forEach(function (it) {
		if (it && it.name && !map[it.name]) { map[it.name] = it; }
	});
	return map;
}

function mbCEOutfitCatZhName(it) {
	if (it.cn_name_cap) { return it.cn_name_cap; }
	var cap = it.name_cap ? String(it.name_cap).toLowerCase() : "";
	if (cap && MB_CE_CAT_ZH_BY_NAME[cap]) { return MB_CE_CAT_ZH_BY_NAME[cap]; }
	var name = it.name ? String(it.name).toLowerCase() : "";
	if (name && MB_CE_CAT_ZH_BY_NAME[name]) { return MB_CE_CAT_ZH_BY_NAME[name]; }
	return it.name_cap || it.name;
}
function mbCEOutfitCatSetFields(it) {
	var set = it.set || "";
	return { set: set, setZh: mbCEOutfitCatSetZh(set) };
}
function mbCEOutfitCatSpecialSets(spec) {
	return spec && Array.isArray(spec.sets) ? spec.sets.slice() : [];
}

function mbCEOutfitCatEntry(slotDef, it, skip, sp) {
	if (!it || !it.name || skip[it.name] || !it.variable) { return null; }
	var cat = mbCEOutfitCatCatOf(slotDef.id);
	var types = mbCEOutfitCatTypeList(it.type);
	var spec = sp[it.name] || null;
	var set = mbCEOutfitCatSetFields(it);
	return {
		key: slotDef.id + "|" + it.variable + "|" + it.name,
		slot: slotDef.id,
		slotZh: slotDef.zh,
		cat: cat.id,
		catZh: cat.zh,
		name: it.name,
		variable: it.variable,
		en: it.name_cap || it.name,
		zh: mbCEOutfitCatZhName(it),
		types: types,
		typesZh: mbCEOutfitCatTypesZh(types),
		set: set.set,
		setZh: set.setZh,
		special: !!spec,
		specialSets: mbCEOutfitCatSpecialSets(spec),
		cursed: !!it.cursed,
		modder: !!it.modder,
		root: !!it.outfitPrimary,
		companion: !!it.outfitSecondary
	};
}

/* 目录构建 / 统计缓存：按 setup.clothes 指纹失效；缓存只挂当前 setup 引用与指纹，
   不跨存档 / 跨测试泄漏。setup 条目增删改后指纹变化，自动重算。 */
/** @type {{ setupSig: string|null, catalog: any, stats: any, buildHits: number }} */
var mbCECatCache = { setupSig: null, catalog: null, stats: null, buildHits: 0 };
function mbCECatSetupSig() {
	var s = mbCEOutfitSetup();
	if (!s || !s.clothes) { return ""; }
	var parts = [];
	MB_CE_CAT_SLOTS.forEach(function (sd) {
		var arr = s.clothes[sd.id];
		if (!Array.isArray(arr)) { parts.push(sd.id + ":0"); return; }
		var names = [];
		arr.forEach(function (it) { if (it) { names.push((it.variable || "") + "@" + it.name); } });
		parts.push(sd.id + ":" + arr.length + ":" + names.join(","));
	});
	parts.push("skip:" + ((Array.isArray(s.wardrobeSkip) ? s.wardrobeSkip : []).join(",")));
	return parts.join("|");
}

/* 运行时目录：同槽同名不同 variable（gag / gagfetish）各自保留，不做跨槽合并。 */
function mbCEOutfitCatBuild() {
	var s = mbCEOutfitSetup();
	if (!s || !s.clothes) { return []; }
	var sig = mbCECatSetupSig();
	if (mbCECatCache.catalog && mbCECatCache.setupSig === sig) { mbCECatCache.buildHits += 1; return mbCECatCache.catalog; }
	var skip = {};
	var skipNames = (Array.isArray(s.wardrobeSkip) ? s.wardrobeSkip : []);
	skipNames.forEach(function (n) { skip[n] = true; });
	["naked", "towel top", "large towel", "towel skirt", "large towel bottom", "plant skirt", "plant top"].forEach(function (n) { skip[n] = true; });
	var sp = mbCEOutfitCatSpecialMap();
	var out = [];
	MB_CE_CAT_SLOTS.forEach(function (slotDef) {
		var arr = s.clothes[slotDef.id];
		if (!Array.isArray(arr)) { return; }
		arr.forEach(function (it) {
			var e = mbCEOutfitCatEntry(slotDef, it, skip, sp);
			if (e) { out.push(e); }
		});
	});
	mbCECatCache.setupSig = sig;
	mbCECatCache.catalog = out;
	mbCECatCache.stats = null;
	return out;
}

function mbCEOutfitCatStats(catalog) {
	var list = catalog || mbCEOutfitCatBuild();
	if (list === mbCECatCache.catalog && mbCECatCache.stats) { mbCECatCache.buildHits += 1; return mbCECatCache.stats; }
	var st = {
		total: list.length, special: 0, cursed: 0, genitals: 0, modder: 0,
		bySlot: {}, byCat: {}, byType: {}, sets: {}
	};
	MB_CE_CAT_SLOTS.forEach(function (x) { st.bySlot[x.id] = 0; });
	MB_CE_CAT_CATS.forEach(function (x) { st.byCat[x.id] = 0; });
	list.forEach(function (e) {
		if (st.bySlot[e.slot] !== undefined) { st.bySlot[e.slot] += 1; }
		if (st.byCat[e.cat] !== undefined) { st.byCat[e.cat] += 1; }
		if (e.special) { st.special += 1; }
		if (e.cursed) { st.cursed += 1; }
		if (e.slot === "genitals") { st.genitals += 1; }
		if (e.modder) { st.modder += 1; }
		(e.types || []).forEach(function (t) { st.byType[t] = (st.byType[t] || 0) + 1; });
		if (e.set) { st.sets[e.set] = (st.sets[e.set] || 0) + 1; }
	});
	if (list === mbCECatCache.catalog) { mbCECatCache.stats = st; }
	return st;
}

function mbCEOutfitCatTypeOptions(catalog) {
	var st = mbCEOutfitCatStats(catalog);
	var keys = Object.keys(st.byType).sort(function (a, b) {
		if (st.byType[b] !== st.byType[a]) { return st.byType[b] - st.byType[a]; }
		return a.localeCompare(b);
	});
	return keys.map(function (k) { return { id: k, zh: mbCEOutfitCatTypeZh(k), count: st.byType[k] }; });
}
function mbCEOutfitCatSetOptions(catalog) {
	var st = mbCEOutfitCatStats(catalog);
	var keys = Object.keys(st.sets).sort(function (a, b) {
		if (st.sets[b] !== st.sets[a]) { return st.sets[b] - st.sets[a]; }
		return a.localeCompare(b);
	});
	return keys.map(function (k) { return { id: k, zh: mbCEOutfitCatSetZh(k), count: st.sets[k] }; });
}
