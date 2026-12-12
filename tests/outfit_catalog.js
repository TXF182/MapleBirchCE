/* 服装库（07z2）测试：目录 / 成套入柜 / 去重 / 容量 / 特殊 135 组合 / 批次回退 / UI 筛选分页。
 * 判据读 V.worn / V.wardrobe / V.specialClothes / V.mbCE_wrote，不靠 UI 文案猜结果。
 * 目录口径用合成 972 条验证批量上限；0.5.12.13 实际 972 由 tools/audit 另测（避免测试绑死版本）。
 */
"use strict";
const { JSDOM } = require("jsdom");
const fs = require("fs"), path = require("path");

let failures = 0, passes = 0;
function assert(cond, msg) { if (cond) { passes++; console.log("PASS: " + msg); } else { failures++; console.error("FAIL: " + msg); } }
function section(n) { console.log("\n== " + n + " =="); }
function deep(v) { return JSON.parse(JSON.stringify(v)); }

const dom = new JSDOM("<!DOCTYPE html><html><body><div id='root'><div class='mce-body'><div data-pane='outfit'></div></div></div></body></html>", { pretendToBeVisual: true, url: "http://localhost/" });
const { window } = dom;
global.window = window;
global.document = window.document;
global.Node = window.Node;
global.Element = window.Element;
global.HTMLElement = window.HTMLElement;
global.HTMLSelectElement = window.HTMLSelectElement;
global.localStorage = window.localStorage;
global.sessionStorage = window.sessionStorage;

const V = { player: {}, scenePassages: [], mbCE_wrote: {}, worn: {}, wardrobe: { space: 20 }, specialClothes: [] };
global.V = V;
global.State = { variables: V, passage: "Room" };
global.setup = { wardrobeSkip: [], clothes: {}, specialClothes: [], colours: { clothes: ["black", "red", "blue"] } };
global.Story = { has: function () { return false; }, passages: [] };
global.passage = function () { return "Room"; };
window.maplebirch = { npc: {}, temporary: {} };
window.confirm = function () { return true; };
global.root = document.getElementById("root");

const jsPath = path.join(__dirname, "..", "javascript", "maplebirchce.js");
eval(fs.readFileSync(jsPath, "utf8") + "\n//# sourceURL=" + jsPath.replace(/\\/g, "/"));
const api = setup.mbStageCE;

function naked(slot) { return { name: "naked", name_cap: "naked", variable: "naked", slot: slot, index: 0, cursed: 0, type: ["naked"], integrity: 100, integrity_max: 100 }; }
function item(def) {
  const it = { name: def.name, name_cap: def.name_cap || def.name, variable: def.variable || def.name.replace(/\s+/g, "_"), slot: def.slot, index: 0, cursed: def.cursed ? 1 : 0, type: def.type || [], integrity: 100, integrity_max: 100 };
  if (def.cn_name_cap) { it.cn_name_cap = def.cn_name_cap; }
  if (def.colour_options) { it.colour_options = def.colour_options.slice(); it.colour = 0; }
  if (def.accessory_colour_options) { it.accessory_colour_options = def.accessory_colour_options.slice(); it.accessory_colour = 0; }
  if (def.pattern_options) { it.pattern_options = def.pattern_options.slice(); }
  if (def.outfitPrimary) { it.outfitPrimary = deep(def.outfitPrimary); }
  if (def.outfitSecondary) { it.outfitSecondary = true; }
  if (def.modder) { it.modder = true; }
  if (def.set) { it.set = def.set; }
  return it;
}
function add(slot, def) { def.slot = slot; setup.clothes[slot].push(item(def)); }
function resetBase() {
  setup.clothes = {};
  setup.wardrobeSkip = ["towel top"];
  setup.specialClothes = [
    { name: "witch dress", sets: ["witch"] },
    { name: "temple robe", sets: ["temple_monk_and_nun"] },
    { name: "rose", sets: [] }
  ];
  ["upper", "lower", "under_upper", "under_lower", "head", "face", "neck", "hands", "handheld", "legs", "feet", "genitals", "over_upper"].forEach(function (s) { setup.clothes[s] = [naked(s)]; });
  add("upper", { name: "sundress", cn_name_cap: "吊带连衣裙", colour_options: ["black", "red"], outfitPrimary: { lower: "sundress skirt" }, type: ["normal", "dress"] });
  add("upper", { name: "hoodie", colour_options: ["blue"], outfitPrimary: { head: "hoodie hood" }, type: ["normal", "sleep"] });
  add("upper", { name: "towel top", type: ["normal"] });
  add("upper", { name: "modded dress", modder: true, type: ["normal"] });
  add("lower", { name: "sundress skirt", outfitSecondary: true, colour_options: ["black", "red"], type: ["normal"] });
  add("lower", { name: "jeans", type: ["normal"] });
  add("under_upper", { name: "bra", type: ["normal"] });
  add("head", { name: "hoodie hood", outfitSecondary: true, colour_options: ["blue"], type: ["hat"] });
  add("neck", { name: "collar", cursed: true, type: ["fetish"] });
  add("face", { name: "glasses", type: ["glasses"] });
  add("hands", { name: "gloves", type: ["normal"] });
  add("handheld", { name: "bag", type: ["bookbag"] });
  add("legs", { name: "leggings", type: ["normal"] });
  add("feet", { name: "shoes", type: ["normal"] });
  add("genitals", { name: "chastity belt", cursed: true, type: ["chastity"] });
  add("upper", { name: "witch dress", cn_name_cap: "女巫长裙", colour_options: ["black", "purple"], type: ["costume", "hat"] });
  add("upper", { name: "temple robe", colour_options: ["white"], type: ["holy", "formal"] });
  add("neck", { name: "rose", type: ["normal"] });
  add("over_upper", { name: "cape", type: ["normal"] });
  V.worn = {};
  V.wardrobe = { space: 20 };
  ["upper", "lower", "under_upper", "under_lower", "head", "face", "neck", "hands", "handheld", "legs", "feet", "genitals", "over_upper"].forEach(function (s) { V.wardrobe[s] = []; });
  V.specialClothes = [];
  V.mbCE_wrote = {};
  V.mbCE_outfitcat = null;
  V.mbCE_outfit = { tab: "catalog" };
  V.mbCE_pure = 0;
}
function find(name) { return api.outfitCatalog().filter(function (e) { return e.name === name; })[0]; }

resetBase();
section("目录");
let cat = api.outfitCatalog();
assert(!!api && typeof api.outfitCatalog === "function", "setup.mbStageCE 导出服装库 API");
assert(cat.length === 17, "基础目录 17 条（含 3 特殊 / 2 束缚 / 2 配套；排除 naked / towel / over）");
assert(!cat.some(function (e) { return e.name === "naked"; }), "排除 naked");
assert(!cat.some(function (e) { return e.name === "towel top"; }), "排除 wardrobeSkip 毛巾");
assert(!cat.some(function (e) { return e.name === "cape"; }), "排除未启用的 over_upper");
assert(find("sundress").zh === "吊带连衣裙" && find("sundress").en === "sundress", "中文名优先 cn_name_cap，英文名保留");
assert(find("hoodie").zh === "卫衣", "无 cn_name_cap 时按 name_cap 命中内置译名（卫衣）");
assert(find("jeans").zh === "牛仔裤", "基础服装按 name 命中内置译名（牛仔裤）");
assert(find("modded dress").zh === "modded dress", "内置词表无此名时保留英文，不伪造译名");
assert(find("sundress").root && find("sundress skirt").companion, "outfitPrimary / outfitSecondary 标记");
assert(find("witch dress").special && find("witch dress").specialSets[0] === "witch", "特殊服装标记与套装");
assert(find("collar").cursed && find("chastity belt").slot === "genitals", "束缚与 genitals 槽位");
assert(find("sundress").typesZh.indexOf("日常") !== -1, "风格标签翻译");
let stats = api.outfitCatalogStats(cat);
assert(stats.total === 17 && stats.special === 3 && stats.cursed === 2 && stats.genitals === 1, "统计：17 / 特殊 3 / 束缚 2 / 生殖器 1");
assert(stats.byCat.upper === 5 && stats.byCat.under === 1, "分类计数（上装 5 / 内衣 1）");

section("成套入柜与去重");
let plan = api.outfitCatalogPlan([find("sundress")], { autoExpand: false, colorMode: "original" });
assert(plan.ok && plan.add.length === 2 && plan.roots === 1 && plan.companions === 1, "吊带裙自动带裙摆：2 件（1 主 1 配套）");
assert(plan.add[0].spec.colour === "black", "默认原色取 colour_options[0]");
let r = api.outfitCatalogAddOne(find("sundress"), { autoExpand: false, colorMode: "original" });
assert(r.ok && r.count === 2, "单件获取写入 2 件");
assert(V.wardrobe.upper.length === 1 && V.wardrobe.lower.length === 1, "主件进 upper、配套进 lower");
assert(V.wardrobe.upper[0].colour === "black" && V.wardrobe.lower[0].colour === "black", "配套件继承主色");
assert(V.wardrobe.upper[0].mbCE_cat && V.wardrobe.lower[0].mbCE_cat === V.wardrobe.upper[0].mbCE_cat, "同批写入共享 mbCE_cat 标记");
assert(V.wardrobe.upper[0].colour_options === undefined && V.wardrobe.upper[0].outfitPrimary === undefined, "入柜后 trim 掉 colour_options / outfitPrimary");
let r2 = api.outfitCatalogAddOne(find("sundress"), { autoExpand: false });
assert(r2.ok && r2.count === 0 && V.wardrobe.upper.length === 1, "重复获取跳过，不产生同款副本");
let r3 = api.outfitCatalogAddOne(find("hoodie"), { autoExpand: false, colorMode: "random" });
assert(r3.ok && V.wardrobe.head.length === 1, "hoodie 自动带帽子配套件");
assert(V.wardrobe.head[0].colour === "blue", "随机色仍限定在该件 colour_options 内");

section("容量预检");
resetBase();
V.wardrobe.space = 1;
let fail = api.outfitCatalogAddAll({ autoExpand: false, colorMode: "original" });
assert(!fail.ok && /容量不足/.test(fail.message), "关闭自动扩容时容量不足直接拒绝");
assert(!V.mbCE_wrote || Object.keys(V.mbCE_wrote).length === 0, "拒绝时不写任何批次留痕");
let ok = api.outfitCatalogAddAll({ autoExpand: true, colorMode: "original" });
assert(ok.ok && V.wardrobe.space >= 1000, "开启自动扩容后扩容到至少 1000");
assert(V.wardrobe.upper.length >= 5, "扩容后全部主件入柜");

section("分类获取");
resetBase();
let catAdd = api.outfitCatalogAddCategory("upper", { autoExpand: true, colorMode: "original" });
assert(catAdd.ok && V.wardrobe.upper.length === 5, "本类获取只写入 upper 5 件");
assert(V.wardrobe.lower.length >= 1, "本类获取自动带出下装配套件");

section("特殊 135 组合（合成 3 条）");
resetBase();
V.temple_rank = 0; V.tentacletrait = 0;
let sp = api.outfitCatalogSpecial();
assert(sp.ok && sp.unlocked === 3, "特殊服装解锁 3 款");
assert(V.specialClothes.length === 3 && V.specialClothes.every(function (x) { return x.unlocked === 3; }), "V.specialClothes 全部 unlocked=3");
assert(V.tentacletrait === 1 && V.temple_rank === "monk", "补故事：女巫触手特质 / 神殿等级");
assert(V.wardrobe.upper.filter(function (x) { return x.name === "witch dress"; }).length === 1, "特殊件同时入柜");
let undo = api.outfitCatalogUndo(api.outfitCatalogLastBatch());
assert(undo.ok && undo.removed === 3, "特殊批次回退移除 3 件");
assert(V.specialClothes.length === 0 && V.tentacletrait === 0 && V.temple_rank === 0, "特殊解锁与故事条件还原");
assert(Object.keys(V.mbCE_wrote || {}).length === 0, "回退后删除批次留痕");

section("批次回退不误删已有同款");
resetBase();
V.wardrobe.lower.push({ name: "jeans", variable: "old_jeans", colour: "black" });
let addJeans = api.outfitCatalogAddOne(find("jeans"), { autoExpand: false });
assert(addJeans.ok && V.wardrobe.lower.length === 2, "新增 jeans（玩家已有同名的旧 variable）");
let undo2 = api.outfitCatalogUndoLast();
assert(undo2.ok && V.wardrobe.lower.length === 1 && V.wardrobe.lower[0].variable === "old_jeans", "只移除本批 jeans，保留玩家已有的同名件");

section("纯净模式");
resetBase();
V.mbCE_pure = 1;
let pure = api.outfitCatalogAddOne(find("jeans"), { autoExpand: false });
assert(!pure.ok && pure.blocked === "pure", "纯净模式拦截服装库写入");
assert(V.wardrobe.lower.length === 0, "拦截后衣柜不变");
V.mbCE_pure = 0;

section("UI 筛选 / 分页 / 单件按钮");
resetBase();
api.open();
const outfitTab = Array.from(document.querySelectorAll(".mce-tabs button")).filter(function (b) { return b.getAttribute("data-tab") === "outfit"; })[0];
if (outfitTab) { outfitTab.click(); }
function getPane() { return document.querySelector('#mce-root [data-pane="outfit"]'); }
let pane = getPane();
assert(pane.textContent.indexOf("束缚衣装（26）") !== -1 && pane.textContent.indexOf("服装库（17）") !== -1, "衣装页顶部双页签");
let catBtn = Array.from(pane.querySelectorAll("button")).filter(function (b) { return b.textContent.indexOf("服装库（") === 0; })[0];
catBtn.click();
pane = getPane();
assert(pane.textContent.indexOf("服装库 · 17 件") !== -1, "切到服装库页");
let rows = pane.querySelectorAll("[data-outfit-cat]");
assert(rows.length === 17, "默认 50/页时 17 条全显示");
let search = pane.querySelector('input[type="search"]');
search.value = "吊带";
Array.from(pane.querySelectorAll("button")).filter(function (b) { return b.textContent === "搜索"; })[0].click();
pane = getPane();
assert(pane.querySelectorAll("[data-outfit-cat]").length === 1, "中文名搜索命中 1 条");
let getBtn = pane.querySelector("[data-outfit-cat] button");
getBtn.click();
pane = getPane();
assert(V.wardrobe.upper.length === 1 && V.wardrobe.lower.length === 1, "行内获取按钮走成套入柜");
assert(pane.textContent.indexOf("撤销最近一批") !== -1, "页首有撤销最近一批");
let undoBtn = Array.from(pane.querySelectorAll("button")).filter(function (b) { return b.textContent === "撤销最近一批"; })[0];
undoBtn.click();
pane = getPane();
assert(V.wardrobe.upper.length === 0 && V.wardrobe.lower.length === 0, "页首撤销清空本批");
let catSel = pane.querySelectorAll("select")[0];
catSel.value = "upper";
catSel.dispatchEvent(new window.Event("change", { bubbles: true }));
pane = getPane();
assert(pane.textContent.indexOf("本类 上装 全部") !== -1, "分类选中后出现本类全部按钮");

section("972 条合成目录全量");
setup.clothes = {};
setup.wardrobeSkip = [];
setup.specialClothes = [];
const slots = ["upper", "lower", "under_upper", "under_lower", "head", "face", "neck", "hands", "handheld", "legs", "feet", "genitals"];
slots.forEach(function (s) { setup.clothes[s] = []; });
for (let i = 0; i < 972; i++) {
  const s = slots[i % slots.length];
  setup.clothes[s].push({ name: "bulk-" + i, name_cap: "bulk-" + i, variable: "bulk_" + i, slot: s, index: i, cursed: 0, type: ["normal"], integrity: 100, integrity_max: 100 });
}
V.worn = {};
V.wardrobe = { space: 20 };
V.mbCE_wrote = {};
V.mbCE_outfitcat = null;
V.mbCE_outfit = { tab: "catalog" };
assert(api.outfitCatalog().length === 972, "合成目录 972 条");
let bulk = api.outfitCatalogAddAll({ autoExpand: true, colorMode: "original" });
assert(bulk.ok && bulk.count === 972, "全部 972 一键写入 972 件");
let total = slots.reduce(function (n, s) { return n + V.wardrobe[s].length; }, 0);
assert(total === 972, "衣柜总数 972");
let bulkUndo = api.outfitCatalogUndoLast();
assert(bulkUndo.ok && bulkUndo.removed === 972, "972 件整批回退");
total = slots.reduce(function (n, s) { return n + V.wardrobe[s].length; }, 0);
assert(total === 0, "回退后衣柜清空");

console.log("\n结果: PASS " + passes + " / FAIL " + failures);
if (failures) { process.exitCode = 1; }

