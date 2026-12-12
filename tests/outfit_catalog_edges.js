/* 服装库边界补测：状态归一化 / 缺失模板 / 跳过 / 容量无限 / 颜色模式 / 特殊审计 / 回退分支 / UI 筛选。
 * 目的：把 07z2 新段的防御分支纳入覆盖率门禁，不重复主流程。 */
"use strict";
const { JSDOM } = require("jsdom");
const fs = require("fs"), path = require("path");
let failures = 0, passes = 0;
function assert(c, m) { if (c) { passes++; } else { failures++; console.error("FAIL: " + m); } }
function section(n) { console.log("\n== " + n + " =="); }
function deep(v) { return JSON.parse(JSON.stringify(v)); }
const dom = new JSDOM("<!DOCTYPE html><html><body></body></html>", { pretendToBeVisual: true, url: "http://localhost/" });
const { window } = dom;
global.window = window; global.document = window.document; global.Node = window.Node; global.Element = window.Element; global.HTMLElement = window.HTMLElement; global.HTMLSelectElement = window.HTMLSelectElement;
global.localStorage = window.localStorage; global.sessionStorage = window.sessionStorage;
const V = { player: {}, mbCE_wrote: {}, worn: {}, wardrobe: { space: 20 }, specialClothes: [] };
global.V = V; global.State = { variables: V, passage: "Room" };
global.setup = { wardrobeSkip: [], clothes: {}, specialClothes: [], colours: { clothes: ["black", "red", "blue"] } };
global.Story = { has: function () { return false; }, passages: [] }; global.passage = function () { return "Room"; };
window.maplebirch = { npc: {}, temporary: {} }; window.confirm = function () { return true; };
const jsPath = path.join(__dirname, "..", "javascript", "maplebirchce.js");
eval(fs.readFileSync(jsPath, "utf8") + "\n//# sourceURL=" + jsPath.replace(/\\/g, "/"));
const api = setup.mbStageCE;
function item(name, slot, extra) {
  const it = { name: name, name_cap: extra && extra.name_cap !== undefined ? extra.name_cap : name, variable: extra && extra.variable !== undefined ? extra.variable : name.replace(/\s+/g, "_"), slot: slot, index: 0, cursed: extra && extra.cursed ? 1 : 0, type: extra && extra.type !== undefined ? extra.type : ["normal"] };
  if (extra) { Object.keys(extra).forEach(function (k) { if (k !== "name_cap" && k !== "variable" && k !== "type" && k !== "cursed") { it[k] = extra[k]; } }); }
  return it;
}
function reset() {
  setup.clothes = {};
  ["upper", "lower", "under_upper", "under_lower", "head", "face", "neck", "hands", "handheld", "legs", "feet", "genitals"].forEach(function (s) { setup.clothes[s] = []; V.wardrobe[s] = []; });
  setup.wardrobeSkip = [];
  setup.colours = { clothes: ["black", "red", "blue"] };
  setup.specialClothes = [{ name: "special dress", sets: ["witch"] }];
  setup.clothes.upper.push(item("tee", "upper", { type: "normal costume", colour_options: ["black", "red"], accessory_colour_options: ["blue", "green"], pattern_options: ["solid", "stripes"] }));
  setup.clothes.upper.push(item("root", "upper", { outfitPrimary: { head: "hat" } }));
  setup.clothes.upper.push(item("missingroot", "upper", { outfitPrimary: { head: "ghost" } }));
  setup.clothes.upper.push(item("towel top", "upper", { variable: "towel" }));
  setup.clothes.upper.push({ name: "novar", name_cap: "novar", slot: "upper", index: 0, type: ["normal"] });
  setup.clothes.upper.push(item("cursed", "upper", { cursed: true }));
  setup.clothes.upper.push(item("modded", "upper", { modder: true }));
  setup.clothes.upper.push(item("special dress", "upper", { type: ["costume"], set: "witch", colour_options: ["purple"] }));
  setup.clothes.lower.push(item("jeans", "lower"));
  setup.clothes.head.push(item("hat", "head", { outfitSecondary: true }));
  V.worn = {}; V.wardrobe = { space: 20 }; V.specialClothes = []; V.mbCE_wrote = {}; V.mbCE_outfitcat = null; V.mbCE_pure = 0;
  ["upper", "lower", "under_upper", "under_lower", "head", "face", "neck", "hands", "handheld", "legs", "feet", "genitals"].forEach(function (s) { V.wardrobe[s] = []; });
}

section("状态归一化");
reset();
V.mbCE_outfitcat = { autoExpand: false, unlockCursed: true, colorMode: "custom", colour: 5, accColour: null, pattern: 7, pageSize: 20, page: 0, query: 5, cat: "", type: 5, set: 5, owned: "bad" };
let st = api.outfitCatalogState();
assert(st.autoExpand === false && st.unlockCursed === true && st.colorMode === "custom" && st.colour === "" && st.pageSize === 20 && st.page === 1 && st.query === "" && st.cat === "all" && st.owned === "all", "非法状态归一化");
V.mbCE_outfitcat = { pageSize: 100, page: 2, owned: "owned", colorMode: "random" };
st = api.outfitCatalogState();
assert(st.pageSize === 100 && st.page === 2 && st.owned === "owned" && st.colorMode === "random", "合法状态保留 pageSize/owned/random");
V.mbCE_outfitcat = null;
assert(api.outfitCatalogState() && V.mbCE_outfitcat, "缺失状态自动创建");
const savedState = State.variables;
State.variables = null;
assert(api.outfitCatalogState() && typeof api.outfitCatalogStatus().total === "number", "无存档变量时状态与统计不炸（getV 返回空壳）");
State.variables = savedState;

section("目录缺失字段 / 特殊表缺失");
reset();
setup.wardrobeSkip = null;
setup.specialClothes = null;
let cat = api.outfitCatalog();
assert(cat.some(function (e) { return e.name === "novar"; }) === false, "缺 variable 的条目排除");
assert(cat.some(function (e) { return e.name === "towel top"; }) === false, "wardrobeSkip 为空数组时仍走内置跳过");
setup.clothes = null;
assert(api.outfitCatalog().length === 0, "setup.clothes 缺失返回空目录");
setup.clothes = {};
setup.specialClothes = [];
assert(api.outfitCatalog().length === 0, "空服装表返回空目录");

section("计划 / 容量 / 缺失模板 / 跳过");
reset();
assert(api.outfitCatalogPlan([], { autoExpand: false }).ok === true, "空 entries 可用");
let p = api.outfitCatalogPlan([{ slot: "upper", name: "nope", variable: "nope" }], { autoExpand: false });
assert(p.ok && p.add.length === 0 && p.missing.length === 1, "缺模板计入 missing，不写");
p = api.outfitCatalogPlan([{ slot: "upper", name: "missingroot", variable: "missingroot" }], { autoExpand: false });
assert(p.ok && p.missing.some(function (x) { return x === "head:ghost"; }), "缺配套件计入 missing");
p = api.outfitCatalogPlan([{ slot: "upper", name: "towel top", variable: "towel" }], { autoExpand: false });
assert(p.ok && p.add.length === 0, "计划阶段跳过 wardrobeSkip");
V.wardrobe.space = "not-a-number";
p = api.outfitCatalogPlan([{ slot: "upper", name: "tee", variable: "tee" }], { autoExpand: false });
assert(p.ok && p.add.length === 1, "space 非数字按无上限");
V.wardrobe.space = 1;
p = api.outfitCatalogPlan([{ slot: "upper", name: "tee", variable: "tee" }, { slot: "upper", name: "cursed", variable: "cursed" }], { autoExpand: false });
assert(!p.ok && /容量不足/.test(p.message), "容量不足拒绝");
p = api.outfitCatalogPlan([{ slot: "upper", name: "tee", variable: "tee" }, { slot: "upper", name: "cursed", variable: "cursed" }], { autoExpand: true });
assert(p.ok && V.wardrobe.space >= 1000, "自动扩容覆盖多件");
V.wardrobe.space = 20;
V.wardrobe.upper.push({ name: "tee", variable: "oldvar", colour: "black" });
p = api.outfitCatalogPlan([{ slot: "upper", name: "tee", variable: "tee" }], { autoExpand: false });
assert(p.ok && p.add.length === 1, "同名不同 variable 不按已拥有跳过（精确键）");
V.wardrobe.upper[0].variable = "tee";
p = api.outfitCatalogPlan([{ slot: "upper", name: "tee", variable: "tee" }], { autoExpand: false });
assert(p.ok && p.add.length === 0 && p.skippedOwned === 1, "精确同名已拥有跳过");
V.mbCE_outfitcat = { unlockCursed: true, colorMode: "original" };

section("颜色 / trim / 解锁副本");
reset();
let add = api.outfitCatalogAddOne({ slot: "upper", name: "tee", variable: "tee" }, { autoExpand: false, colorMode: "custom", colour: "red", accColour: "green", pattern: "stripes" });
assert(add.ok, "自定义颜色 + 副色 + 图案写入");
let tee = V.wardrobe.upper.filter(function (x) { return x.name === "tee"; })[0];
assert(tee && tee.colour === "red" && tee.accessory_colour === "green" && tee.pattern === "stripes", "颜色/副色/图案均按指定值");
reset();
add = api.outfitCatalogAddOne({ slot: "upper", name: "tee", variable: "tee" }, { autoExpand: false, colorMode: "custom", colour: "purple", accColour: "orange", pattern: "none" });
assert(add.ok && V.wardrobe.upper[0].colour === "black", "非法自定义颜色回退首项");
reset();
add = api.outfitCatalogAddOne({ slot: "upper", name: "cursed", variable: "cursed" }, { autoExpand: false, unlockCursed: true });
assert(add.ok && V.wardrobe.upper[0].cursed === 0, "unlockCursed 把副本 cursed 置 0");
reset();
window.clothesDataTrimmer = function (it) { it.trimmedByHost = true; delete it.colour_options; };
add = api.outfitCatalogAddOne({ slot: "upper", name: "tee", variable: "tee" }, { autoExpand: false });
assert(add.ok && V.wardrobe.upper[0].trimmedByHost === true, "优先调用宿主 clothesDataTrimmer");
delete window.clothesDataTrimmer;
reset();
add = api.outfitCatalogAddOne({ slot: "upper", name: "root", variable: "root" }, { autoExpand: false });
assert(add.ok && V.wardrobe.head.length === 1 && V.wardrobe.head[0].name === "hat", "outfitPrimary 配套入柜");

section("特殊 / 审计 / 回退分支");
reset();
V.mbCE_wrote["cheat:global:unlockClothes"] = { type: "batch", t: 1 };
let sp = api.outfitCatalogSpecial();
assert(sp.ok && V.mbCE_wrote["cheat:global:unlockClothes"].t === 1, "已有全局审计记录时保留原记录");
let u = api.outfitCatalogUndoLast();
assert(u.ok && V.mbCE_wrote["cheat:global:unlockClothes"] && V.mbCE_wrote["cheat:global:unlockClothes"].t === 1, "特殊回退删除本批但保留原有审计");
reset();
assert(api.outfitCatalogUndo(null).ok === false && api.outfitCatalogUndoLast().ok === false, "无记录回退明确拒绝");
reset();
V.wardrobe.upper.push({ name: "keep", variable: "keep", mbCE_cat: "other" });
assert(api.outfitCatalogUndo({ batch: "none", op: "add" }).ok === true, "无匹配批次回退成功但 0 件");
V.wardrobe.space = null;
assert(api.outfitCatalogAddAll({ autoExpand: true }).ok, "space 为空按无上限");
const savedSetup = setup.clothes;
setup.clothes = null;
assert(api.outfitCatalogSpecial().ok === false, "特殊获取缺服装表拒绝");
setup.clothes = savedSetup;

section("UI 筛选 / 分页 / 颜色控件");
reset();
V.mbCE_outfitcat = { cat: "special", owned: "all", pageSize: 50, page: 1, query: "", type: "", set: "", colorMode: "custom", colour: "red", accColour: "blue" };
let pane = document.createElement("div");
api.outfitCatalogRender(pane);
assert(pane.textContent.indexOf("特殊") !== -1 && pane.querySelectorAll("[data-outfit-cat]").length === 1, "特殊分类只显示 1 条");
assert(pane.querySelectorAll("select").length >= 5, "自定义颜色显示主色/副色下拉");
V.mbCE_outfitcat.cat = "cursed"; pane = document.createElement("div"); api.outfitCatalogRender(pane);
assert(pane.querySelectorAll("[data-outfit-cat]").length === 1, "束缚分类只显示 1 条");
V.mbCE_outfitcat.cat = "upper"; V.mbCE_outfitcat.type = "costume"; V.mbCE_outfitcat.set = "witch"; pane = document.createElement("div"); api.outfitCatalogRender(pane);
assert(pane.querySelectorAll("[data-outfit-cat]").length === 1, "分类 + 风格 + 套装三重筛选");
V.mbCE_outfitcat.type = ""; V.mbCE_outfitcat.set = ""; V.mbCE_outfitcat.owned = "owned"; pane = document.createElement("div"); api.outfitCatalogRender(pane);
assert(pane.querySelectorAll("[data-outfit-cat]").length === 0, "只看已拥有时初始无条目");
V.mbCE_outfitcat.owned = "missing"; V.mbCE_outfitcat.query = "no-such-item"; pane = document.createElement("div"); api.outfitCatalogRender(pane);
assert(pane.textContent.indexOf("没有条目") !== -1, "零结果提示");
V.mbCE_outfitcat.query = "tee normal"; pane = document.createElement("div"); api.outfitCatalogRender(pane);
assert(pane.querySelectorAll("[data-outfit-cat]").length === 1, "多词 AND 搜索");
V.mbCE_outfitcat.query = ""; V.mbCE_outfitcat.pageSize = 20; V.mbCE_outfitcat.page = 99; pane = document.createElement("div"); api.outfitCatalogRender(pane);
assert(pane.textContent.indexOf("第 1 / 1 页") !== -1, "页码超界钳制到最后一页");
setup.clothes = {};
pane = document.createElement("div"); api.outfitCatalogRender(pane);
assert(pane.textContent.indexOf("服装表不可用") !== -1, "空服装表显示不可用提示");
reset();
const savedGlobalV = global.V;
global.V = null; State.variables = null;
pane = document.createElement("div"); api.outfitCatalogRender(pane);
assert(pane.textContent.indexOf("服装库") !== -1, "无存档时服装库页仍可渲染，不抛异常");
global.V = savedGlobalV; State.variables = savedGlobalV;

console.log("\n边界结果: PASS " + passes + " / FAIL " + failures);
if (failures) { process.exitCode = 1; }
