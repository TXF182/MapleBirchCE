/* PKG-E 审查发现回归测试（P08-YL-001~007 / P09-001~003）
 *
 * 覆盖对象（javascript/src 对应段）：
 *   P08-YL-001 07i-yanling-leaf.js  枝叶回退多衣柜未强制主柜
 *   P08-YL-002 07i-yanling-quick.js NPC 数值越界未钳制
 *   P08-YL-003 07i-yanling-actions.js yanlingFarm 死变量 farm
 *   P08-YL-004 07i-yanling-page.js / leaf.js 读路径误建 mbCE_yanling 键
 *   P08-YL-005 07i-yanling-actions.js 烘干缺键补 0
 *   P08-YL-006 07i-yanling-actions.js 修复耐久上限缺失自造 +1000
 *   P08-YL-007 07i-yanling-posts.js 颈饰入柜失败仍换装
 *   P09-001    08e-undo-labels.js 食物批量/分类回退名裸键
 *   P09-002    07m-vanilla-econ-data.js / -undo.js 欠租缺键回退未删除
 *   P09-003    07p-vanilla-food.js / -food-zh.js 鱼名两表冲突
 *
 * 口径：jsdom + eval 构建产物；每条 finding 至少一条断言。
 * 静态类断言（死变量 / 读路径 helper / 两表译名一致）直接读 src 源文件核对。
 */
"use strict";
const { JSDOM } = require("jsdom");
const fs = require("fs"), path = require("path");

let failures = 0, passes = 0;
function assert(cond, msg) {
	if (cond) { passes++; console.log("PASS: " + msg); }
	else { failures++; console.error("FAIL: " + msg); }
}
function section(n) { console.log("\n== " + n + " ==="); }

const ROOT = path.join(__dirname, "..");
const dom = new JSDOM("<!DOCTYPE html><html><body></body></html>", { pretendToBeVisual: true, url: "http://localhost/" });
const { window } = dom;
global.window = window;
global.document = window.document;
global.Node = window.Node;
global.Element = window.Element;
global.HTMLElement = window.HTMLElement;
global.HTMLSelectElement = window.HTMLSelectElement;

const V = { player: {}, mbCE_wrote: {} };
global.V = V;
global.State = { variables: V, passage: "Room" };
global.setup = {};
global.Story = { has: function () { return false; }, passages: [], size: 0, get: function () { return null; } };
global.passage = function () { return "Room"; };
global.localStorage = window.localStorage;
global.sessionStorage = window.sessionStorage;
window.maplebirch = { npc: {}, temporary: {} };

const jsPath = path.join(ROOT, "javascript", "maplebirchce.js");
eval(fs.readFileSync(jsPath, "utf8") + "\n//# sourceURL=" + jsPath.replace(/\\/g, "/"));
const api = setup.mbStageCE;

function readSrc(rel) {
	return fs.readFileSync(path.join(ROOT, "javascript", "src", rel), "utf8");
}
function naked(slot) { return { name: "naked", variable: "naked", index: 0, integrity: 0, type: [], state: "", colour: "default", colour_options: [] }; }

/* ================= P08-YL-001 枝叶回退多衣柜归位 ================= */
section("P08-YL-001 枝叶回退必须回主柜归位");
const plantTop = {
	name: "plant top", name_cap: "Plant top", variable: "plant", index: 1, mainImage: 0,
	breast_img: { 0: 0, 1: 0, 2: 0, 3: 3, 4: 3, 5: 3, 6: 3 }, integrity: "full", integrity_max: 10,
	type: ["swim", "bellyShow"], state: "midriff", word: "a", plural: 0, colour: "default", colour_options: []
};
const plantSkirt = {
	name: "plant skirt", name_cap: "Plant skirt", variable: "plant", index: 1, mainImage: 0,
	integrity: "full", integrity_max: 10, type: ["swim"], state: "skirt", word: "a", plural: 0,
	colour: "default", colour_options: []
};
setup.clothes = {
	over_upper: [naked("over_upper")], over_lower: [naked("over_lower")],
	upper: [naked("upper"), JSON.parse(JSON.stringify(plantTop))],
	lower: [naked("lower"), JSON.parse(JSON.stringify(plantSkirt))]
};
setup.clothes_all_slots = ["over_upper", "over_lower", "upper", "lower"];
setup.wardrobeSkip = ["plant top", "plant skirt"];
V.wardrobe = { space: 20, over_upper: [], over_lower: [], upper: [], lower: [] };
V.wardrobes = { town: { over_upper: [], over_lower: [], upper: [], lower: [] } };
V.wardrobe_location = "town";
window.selectWardrobe = function () { return V.wardrobes.town; };
V.worn = {
	over_upper: naked("over_upper"), over_lower: naked("over_lower"),
	upper: { name: "shirt", upperwet: 1, lowerwet: 0 },
	lower: { name: "skirt", upperwet: 0, lowerwet: 1 }
};
let r1 = api.yanlingLeafSuit();
assert(r1.ok === true, "变装成功：" + r1.msg);
const r2 = api.yanlingLeafRevert();
assert(r2.ok === true, "回退成功：" + r2.msg);
assert(V.worn.upper.name === "shirt" && V.worn.lower.name === "skirt", "归位后衣着恢复原衣（当前 " + V.worn.upper.name + " / " + V.worn.lower.name + "）");
const leftStored = V.wardrobe.upper.concat(V.wardrobe.lower).filter(function (i) { return i && i.mbCE_leafStored === 1; });
assert(leftStored.length === 0, "主柜中原衣拷贝已回收（残留 " + leftStored.length + " 件）");

/* ================= P08-YL-002 NPC 数值越界钳制 ================= */
section("P08-YL-002 NPC 数值按字段范围钳制");
const NAMES = [];
for (let i = 0; i < 30; i++) { NAMES.push("NPC" + i); }
NAMES[29] = "Ivory Wraith";
V.NPCNameList = NAMES;
V.NPCName = NAMES.map(function (n) { return { lust: 55 }; });
let rq = api.yanlingQuickRun("misc_ivory");
assert(rq.ok === true, "象牙 misc_ivory 执行成功：" + rq.msg);
assert(V.NPCName[29].lust === 0, "lust 55-100 钳到下限 0（当前 " + V.NPCName[29].lust + "，不得出现负值）");

/* ================= P08-YL-003 yanlingFarm 死变量 ================= */
section("P08-YL-003 yanlingFarm 未留未使用 farm 变量");
const srcActions = readSrc("07i-yanling-actions.js");
assert(!/var farm\s*=\s*mbCEFarmRoot\(V\)/.test(srcActions), "actions.js 不再声明未使用的 farm 死变量");
V.farm = { clearing: 3 };
let rf = api.yanlingFarm();
assert(rf.ok === true && V.farm.clearing === 0, "农田清空仍正常（clearing → 0）");

/* ================= P08-YL-004 读路径不建 mbCE_yanling 键 ================= */
section("P08-YL-004 渲染/只读路径不建状态键");
delete V.mbCE_yanling;
let rv = api.yanlingLeafRevert();
assert(rv.ok === false, "无状态记录时回退被拒绝");
assert(V.mbCE_yanling === undefined, "只读回退未创建空 mbCE_yanling 键");
const srcPage = readSrc("07i-yanling-page.js");
assert(/st:\s*mbCEYanlingRead\(\)/.test(srcPage), "言灵页渲染 ctx.st 走只读 helper（mbCEYanlingRead），不调写路径 State()");
const srcLeaf = readSrc("07i-yanling-leaf.js");
assert(/mbCEYanlingRead\(\)/.test(srcLeaf), "leaf.js 读取分支走只读 helper");

/* ================= P08-YL-005 烘干缺键跳过 ================= */
section("P08-YL-005 烘干缺键跳过不补建");
delete V.upperwet; delete V.lowerwet; delete V.underupperwet; delete V.underlowerwet;
V.upperwet = 5; V.underupperwet = 3;
let rd = api.yanlingDryClothes();
assert(rd.ok === true, "烘干执行成功：" + rd.msg);
assert(V.underlowerwet === undefined, "缺失键 underlowerwet 不被补建 0");
assert(V.upperwet === 0 && V.underupperwet === 0, "存在的湿度键归零");
assert(/2 项/.test(rd.msg), "计数只含实际改动键（" + rd.msg + "）");

/* ================= P08-YL-006 耐久上限缺失跳过 ================= */
section("P08-YL-006 耐久上限取不到时跳过不自造 +1000");
V.worn = { upper: { name: "shirt", integrity: 10 }, under_lower: { name: "skirt", integrity: "abc" } };
window.clothingData = function (slot, w, prop) {
	if (prop === "integrity_max" && w.name === "shirt") { return 100; }
	return 0;
};
let rp = api.yanlingRepairClothes();
assert(rp.ok === true, "修复执行成功：" + rp.msg);
assert(V.worn.upper.integrity === 100, "有上限的衣物回满 100");
assert(V.worn.under_lower.integrity === "abc", "上限取不到的衣物原样保留，不被写成 1000（当前 " + V.worn.under_lower.integrity + "）");
assert(/1 件/.test(rp.msg), "计数不含被跳过的衣物（" + rp.msg + "）");

/* ================= P08-YL-007 颈饰入柜失败拒绝换装 ================= */
section("P08-YL-007 颈饰入柜失败必须拒换装");
setup.clothes.neck = [
	naked("neck"),
	{ name: "familiar collar", name_cap: "Familiar collar", slot: "neck", index: 5, layer: 0, variable: "neckslot" }
];
setup.clothes_all_slots.push("neck");
delete V.wardrobe; delete V.wardrobes;
delete window.selectWardrobe;
V.worn.neck = { name: "choker", neckwet: 0 };
let rc = api.yanlingCollarLock();
assert(rc.ok === false, "无衣柜可入柜时拒绝换装：" + rc.msg);
assert(V.worn.neck.name === "choker", "原颈饰未被替换（当前 " + V.worn.neck.name + "）");

/* ================= P09-001 食物批量/分类回退名 ================= */
section("P09-001 食物批量合成键回退中心显示中文");
const foodBatchIds = [
	"vcore:food-all", "vcore:food-fish", "vcore:food-all-set",
	"vcore:food-group-ingredient", "vcore:food-group-dish", "vcore:food-group-flower",
	"vcore:food-cat-vegetable", "vcore:food-recipes"
];
foodBatchIds.forEach(function (id) {
	const rec = { type: "vcore" };
	const nm = api.undoItemName(id, rec);
	const tail = id.split(":")[1];
	assert(/[\u4e00-\u9fa5]/.test(nm), id + " 回退名含中文（" + nm + "）");
	assert(!/[a-z]/i.test(nm), id + " 回退名不含拉丁字母裸键（" + nm + "）");
	assert(nm !== tail, id + " 回退名不等于裸键尾段");
});

/* ================= P09-002 欠租缺键回退删除 ================= */
section("P09-002 欠租首次写入后回退删除新键");
delete V.baileyRefusedToPayTotal;
let rdebt = api.vanillaEconRentDebt(1);
assert(rdebt.ok === true && V.baileyRefusedToPayTotal === 100, "首次写入欠租 £1 = 100 便士（当前 " + V.baileyRefusedToPayTotal + "）");
let udebt = api.vanillaEconUndo("rent-debt");
assert(udebt.ok === true, "欠租回退成功：" + udebt.msg);
assert(V.baileyRefusedToPayTotal === undefined, "原存档无该键时回退删除新键，不留 0 残留");

/* ================= P09-003 同一英文键两表译名唯一 =================
 * 程序化解析短表 MCE_FOOD_ZH 与长表 MB_CE_FOOD_ZH_BY_NAME，交集键逐一比对；
 * 长表译法来自 ModI18N 0.5.12.13-chs-1.0.1a（foodstuff.js singular/plural），短表不得另立分歧译名。 */
section("P09-003 同一英文键两表译名唯一");
const srcFood = readSrc("07p-vanilla-food.js");
const srcZh = readSrc("07p-vanilla-food-zh.js");
function parseZhTable(src, varName) {
	const start = src.indexOf(varName);
	const open = src.indexOf("{", start);
	const close = src.indexOf("}", open);
	const body = src.slice(open + 1, close);
	const map = {};
	const re = /(["']?)([A-Za-z0-9_ ]+)\1\s*:\s*"([^"]*)"/g;
	let m;
	while ((m = re.exec(body)) !== null) { map[m[2].trim()] = m[3]; }
	return map;
}
const shortZh = parseZhTable(srcFood, "MCE_FOOD_ZH");
const longZh = parseZhTable(srcZh, "MB_CE_FOOD_ZH_BY_NAME");
assert(Object.keys(shortZh).length >= 16, "短表条目解析到位（" + Object.keys(shortZh).length + " 键）");
assert(Object.keys(longZh).length >= 200, "长表条目解析到位（" + Object.keys(longZh).length + " 键）");
const commonKeys = Object.keys(shortZh).filter(function (k) {
	return Object.prototype.hasOwnProperty.call(longZh, k);
});
const diverg = commonKeys.filter(function (k) { return shortZh[k] !== longZh[k]; });
assert(diverg.length === 0, "两表共同键译名一致；分歧键：" + diverg.join(", ") || "无");
["bass", "roach", "chub", "haddock"].forEach(function (k) {
	assert(shortZh[k] === longZh[k] && typeof shortZh[k] === "string", k + " 两表译名一致（" + shortZh[k] + "）");
});
/* 两条瓶装饮品：短表显示名必须与 ModI18N 长表一致（瓶装牛奶 / 瓶装母乳） */
assert(shortZh["bottle_of_milk"] === "瓶装牛奶", "bottle_of_milk 显示名=瓶装牛奶（当前 " + shortZh["bottle_of_milk"] + "）");
assert(shortZh["bottle_of_breast_milk"] === "瓶装母乳", "bottle_of_breast_milk 显示名=瓶装母乳（当前 " + shortZh["bottle_of_breast_milk"] + "）");
assert(longZh["bottle_of_milk"] === "瓶装牛奶" && longZh["bottle_of_breast_milk"] === "瓶装母乳", "长表两条瓶装饮品译名=瓶装牛奶 / 瓶装母乳");

/* ================= 汇总 ================= */
console.log("\n==== PKG-E 回归结果：" + passes + " PASS / " + failures + " FAIL ====");
process.exit(failures ? 1 : 0);
