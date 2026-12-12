/* 服装类型工坊（07z3）测试：全目录 / 类型编辑 / 三处同步 / 读档重放 / 冲突 / 同名隔离 / 批量 / 回退 / UI。
 * 判据读 setup.clothes / V.worn / V.wardrobe / V.carried / V.mbCE_outfittype / V.mbCE_wrote，不靠 UI 文案猜结果。 */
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

let V = { player: {}, scenePassages: [], mbCE_wrote: {}, worn: {}, wardrobe: { space: 20 }, carried: {}, specialClothes: [] };
global.V = V;
global.State = { variables: V, passage: "Room" };
global.setup = { wardrobeSkip: [], clothes: {}, specialClothes: [], colours: { clothes: ["black", "red", "blue"] }, shopDetails: {}, clothingTraits: [] };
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
  const it = { name: def.name, name_cap: def.name_cap || def.name, variable: def.variable || def.name.replace(/\s+/g, "_"), slot: def.slot, index: 0, cursed: def.cursed ? 1 : 0, type: (def.type || []).slice(), integrity: 100, integrity_max: 100 };
  if (def.cn_name_cap) { it.cn_name_cap = def.cn_name_cap; }
  if (def.modder) { it.modder = true; }
  return it;
}
function add(slot, def) { def.slot = slot; setup.clothes[slot].push(item(def)); }
function resetBase() {
  setup.clothes = {};
  setup.wardrobeSkip = ["towel top"];
  setup.specialClothes = [];
  setup.shopDetails = {
    normal: { name: "Normal" }, formal: { name: "Formal" }, school: { name: "School" },
    glasses: { name: "Glasses" }, swim: { name: "Swim" }, sleep: { name: "Sleep" },
    fetish: { name: "Fetish" }, chastity: { name: "Chastity" }, gag: { name: "Gag" }
  };
  setup.clothingTraits = Object.keys(api.MB_CE_CAT_TYPE_ZH);
  ["upper", "lower", "under_upper", "under_lower", "head", "face", "neck", "hands", "handheld", "legs", "feet", "genitals", "over_upper"].forEach(function (s) { setup.clothes[s] = [naked(s)]; });
  add("upper", { name: "hoodie", cn_name_cap: "卫衣", type: ["normal", "sleep"] });
  add("upper", { name: "sundress", cn_name_cap: "吊带连衣裙", type: ["normal"] });
  add("lower", { name: "jeans", cn_name_cap: "牛仔裤", type: ["normal"] });
  add("under_upper", { name: "bra", type: ["normal"] });
  add("under_lower", { name: "chastity belt", type: ["chastity"] });
  add("head", { name: "hoodie hood", type: ["hat"] });
  add("face", { name: "glasses", type: ["glasses"] });
  add("face", { name: "gag", variable: "gag", type: ["gag"] });
  add("face", { name: "gag", variable: "gagfetish", type: ["fetish"] });
  add("neck", { name: "collar", type: ["fetish"] });
  add("hands", { name: "gloves", type: ["normal"] });
  add("handheld", { name: "bag", type: ["bookbag"] });
  add("legs", { name: "leggings", type: ["normal"] });
  add("feet", { name: "shoes", type: ["normal"] });
  add("genitals", { name: "chastity belt", type: ["chastity"] });
  add("over_upper", { name: "cape", type: ["normal"] });
  V.worn = {};
  V.wardrobe = { space: 20 };
  V.carried = {};
  ["upper", "lower", "under_upper", "under_lower", "head", "face", "neck", "hands", "handheld", "legs", "feet", "genitals", "over_upper"].forEach(function (s) { V.wardrobe[s] = []; V.carried[s] = naked(s); });
  V.worn.upper = item({ name: "hoodie", cn_name_cap: "卫衣", type: ["normal", "sleep"] });
  V.wardrobe.upper.push(item({ name: "hoodie", cn_name_cap: "卫衣", type: ["normal", "sleep"] }));
  V.wardrobe.lower.push(item({ name: "jeans", cn_name_cap: "牛仔裤", type: ["normal"] }));
  V.carried.upper = item({ name: "hoodie", cn_name_cap: "卫衣", type: ["normal", "sleep"] });
  V.specialClothes = [];
  V.mbCE_wrote = {};
  V.mbCE_outfittype = {};
  V.mbCE_outfit = { tab: "type" };
  V.mbCE_pure = 0;
}
function find(name, variable) { return api.outfitTypeCatalog().filter(function (e) { return e.name === name && (!variable || e.variable === variable); })[0]; }
function typesOf(slot, name, variable) {
  const it = setup.clothes[slot].filter(function (x) { return x.name === name && (!variable || x.variable === variable); })[0];
  return it ? it.type.slice() : null;
}

resetBase();
section("全目录与键");
let cat = api.outfitTypeCatalog();
assert(!!api && typeof api.outfitTypeCatalog === "function", "setup.mbStageCE 导出类型工坊 API");
assert(cat.length >= 10, "默认目录包含可入柜服装");
assert(!!find("hoodie") && find("hoodie").key === "upper|hoodie|hoodie", "键为 slot|variable|name");
assert(!find("naked"), "默认排除 naked");
assert(!find("cape"), "默认排除未启用 over 层");
assert(api.outfitTypeCatalog({ includeAll: true }).some(function (e) { return e.name === "cape"; }), "高级模式包含 over 层");
assert(find("hoodie").types.indexOf("sleep") !== -1 && find("hoodie").baseTypes.indexOf("sleep") !== -1, "目录带当前类型与原始类型");

section("类型标签");
const labels = api.MB_CE_CAT_TYPE_ZH;
assert(Object.keys(labels).length === 59, "内置 59 个类型中文标签");
assert(labels.bimbo === "艳俗" && labels.pimp === "皮条客风", "bimbo / pimp 不再都叫特殊");
assert(labels["strap-on"] && labels.blindfold && labels.shackle && labels.shrinking, "4 个非 shopDetails 类型有中文");

section("单件编辑：模板 + 穿着 + 衣柜 + carried");
let hoodie = find("hoodie");
let r1 = api.outfitTypeEdit(hoodie.key, ["normal", "school"]);
assert(r1.ok && r1.changed, "卫衣类型写入成功");
assert(typesOf("upper", "hoodie").indexOf("school") !== -1, "setup.clothes 模板同步 school");
assert(V.worn.upper.type.indexOf("school") !== -1, "当前穿着同步 school");
assert(V.wardrobe.upper[0].type.indexOf("school") !== -1, "衣柜副本同步 school");
assert(V.carried.upper.type.indexOf("school") !== -1, "carried 副本同步 school");
let rec = V.mbCE_outfittype.overrides[hoodie.key];
assert(!!rec && rec.base.indexOf("sleep") !== -1 && rec.types.indexOf("school") !== -1, "覆盖记录保留 base / types");
assert(Object.keys(V.mbCE_wrote).some(function (k) { return k.indexOf("outfittype:") === 0; }), "写入生成 outfittype 留痕");
assert(api.outfitTypeCatalog().filter(function (e) { return e.key === hoodie.key; })[0].overridden, "目录标记已修改");

section("恢复原类型");
let rr = api.outfitTypeRestore(hoodie.key);
assert(rr.ok, "恢复原类型成功");
assert(typesOf("upper", "hoodie").join(",") === "normal,sleep", "模板恢复 base");
assert(V.worn.upper.type.join(",") === "normal,sleep" && V.wardrobe.upper[0].type.join(",") === "normal,sleep", "穿着 / 衣柜恢复 base");
assert(!V.mbCE_outfittype.overrides[hoodie.key], "恢复后删除覆盖");

section("读档/重建后重放");
resetBase();
hoodie = find("hoodie");
api.outfitTypeEdit(hoodie.key, ["normal", "school"]);
setup.clothes.upper.filter(function (x) { return x.name === "hoodie"; })[0].type = ["normal", "sleep"];
api.outfitTypeApplyTick();
assert(typesOf("upper", "hoodie").indexOf("school") !== -1, "setup.clothes 重建后重新套用覆盖");
assert(V.wardrobe.upper[0].type.indexOf("school") !== -1, "重放时衣柜副本也同步");

section("外部模组冲突");
setup.clothes.upper.filter(function (x) { return x.name === "hoodie"; })[0].type = ["formal"];
api.outfitTypeApplyTick();
assert(typesOf("upper", "hoodie").join(",") === "formal", "检测到外部改动时不硬覆盖");
let conflicted = api.outfitTypeCatalog().filter(function (e) { return e.key === hoodie.key; })[0];
assert(conflicted.conflict === true, "目录标记冲突");
let clear = api.outfitTypeEdit(hoodie.key, ["normal", "school"]);
assert(clear.ok && typesOf("upper", "hoodie").indexOf("school") !== -1, "显式重新套用可清除冲突");

section("同名不同 variable / 不同槽位隔离");
resetBase();
let gag = find("gag", "gag");
let gagFetish = find("gag", "gagfetish");
api.outfitTypeEdit(gag.key, ["gag", "school"]);
assert(typesOf("face", "gag", "gag").indexOf("school") !== -1, "gag 本体写入");
assert(typesOf("face", "gag", "gagfetish").join(",") === "fetish", "gagfetish 不受影响");
let beltEntries = api.outfitTypeCatalog().filter(function (e) { return e.name === "chastity belt"; });
assert(beltEntries.length === 2 && beltEntries[0].key !== beltEntries[1].key, "跨槽同名键不同");
let beltUnder = beltEntries.filter(function (e) { return e.slot === "under_lower"; })[0];
let beltGen = beltEntries.filter(function (e) { return e.slot === "genitals"; })[0];
api.outfitTypeEdit(beltUnder.key, ["chastity", "school"]);
assert(typesOf("under_lower", "chastity belt").indexOf("school") !== -1, "内裤槽贞操带写入");
assert(typesOf("genitals", "chastity belt").join(",") === "chastity", "生殖器槽同名贞操带不受影响");

section("批量加类型 + 单批回退");
resetBase();
let jeans = find("jeans");
let batch = api.outfitTypeBatch([hoodie.key, jeans.key], "school", "add");
assert(batch.ok && batch.changed === 2, "批量给卫衣 / 牛仔裤加 school");
assert(typesOf("upper", "hoodie").indexOf("school") !== -1 && typesOf("lower", "jeans").indexOf("school") !== -1, "两件模板均写入");
let batchRec = api.outfitTypeLastBatch();
assert(batchRec && batchRec.items && batchRec.items.length === 2, "只生成 1 条批量留痕");
let bu = api.outfitTypeUndo(batchRec);
assert(bu.ok && typesOf("upper", "hoodie").indexOf("school") === -1 && typesOf("lower", "jeans").indexOf("school") === -1, "批量回退恢复两件");

section("还原全部 + 整批回退");
resetBase();
hoodie = find("hoodie"); jeans = find("jeans");
api.outfitTypeEdit(hoodie.key, ["normal", "school"]);
api.outfitTypeEdit(jeans.key, ["normal", "school"]);
let all = api.outfitTypeRestoreAll();
assert(all.ok && all.count === 2, "还原全部改过 2 件");
assert(typesOf("upper", "hoodie").join(",") === "normal,sleep" && typesOf("lower", "jeans").join(",") === "normal", "全部恢复 base");
let allRec = api.outfitTypeLastBatch();
assert(allRec && allRec.items && allRec.items.length === 2, "还原全部生成 1 条批量留痕");
let au = api.outfitTypeUndo(allRec);
assert(au.ok && typesOf("upper", "hoodie").indexOf("school") !== -1 && typesOf("lower", "jeans").indexOf("school") !== -1, "全部回退可恢复修改前状态");

section("空类型 / 缺失件 / 纯净模式");
resetBase();
jeans = find("jeans");
let empty = api.outfitTypeEdit(jeans.key, []);
assert(empty.ok && typesOf("lower", "jeans").length === 0, "允许清空类型（UI 负责二次确认）");
let missing = api.outfitTypeEdit("upper|no_such|no_such", ["normal"]);
assert(!missing.ok, "缺失件返回失败而不是抛异常");
V.mbCE_pure = 1;
let pure = api.outfitTypeEdit(find("hoodie").key, ["normal"]);
assert(!pure.ok && pure.blocked === "pure", "纯净模式拦截类型写入");
V.mbCE_pure = 0;

section("UI 第三页签与编辑器");
resetBase();
api.open();
const outfitTab = Array.from(document.querySelectorAll(".mce-tabs button")).filter(function (b) { return b.getAttribute("data-tab") === "outfit"; })[0];
if (outfitTab) { outfitTab.click(); }
function getPane() { return document.querySelector('#mce-root [data-pane="outfit"]'); }
let pane = getPane();
assert(pane.textContent.indexOf("类型工坊") !== -1, "衣装页出现类型工坊页签");
let typeBtn = Array.from(pane.querySelectorAll("button")).filter(function (b) { return b.textContent.indexOf("类型工坊") === 0; })[0];
typeBtn.click();
pane = getPane();
assert(pane.textContent.indexOf("服装类型工坊") !== -1, "切到类型工坊页");
assert(pane.querySelectorAll("[data-outfit-type]").length >= 10, "类型工坊列出目录");
let editBtn = Array.from(pane.querySelectorAll("[data-outfit-type] button")).filter(function (b) { return b.textContent === "改类型"; })[0];
editBtn.click();
pane = getPane();
assert(pane.textContent.indexOf("套用") !== -1 && pane.textContent.indexOf("恢复原类型") !== -1, "展开编辑器有套用 / 恢复");
assert(pane.querySelectorAll('input[type="checkbox"]').length >= 10, "编辑器列出类型复选框");

section("边界：归一化 / 空状态 / 缺失模板 / 批量参数");
resetBase();
hoodie = find("hoodie");
let strEdit = api.outfitTypeEdit(hoodie.key, "school");
assert(strEdit.ok && typesOf("upper", "hoodie").join(",") === "school", "字符串类型可归一化");
let dupEdit = api.outfitTypeEdit(hoodie.key, ["school", "school", null, 3, "normal"]);
assert(dupEdit.ok && typesOf("upper", "hoodie").length === 2, "数组去重并忽略非字符串");
let sameEdit = api.outfitTypeEdit(hoodie.key, ["normal", "school"]);
assert(sameEdit.ok && sameEdit.changed === false && sameEdit.same === true, "同值写入标记未变化");
let noRec = api.outfitTypeRestore(find("jeans").key);
assert(noRec.ok && noRec.changed === false, "无覆盖时恢复是空操作");
V.mbCE_outfittype = { overrides: [], ui: { query: null, slot: null, cat: null, page: 0, pageSize: 999, onlyModified: "x", includeAll: 1, openKey: null, typeQuery: null } };
let normState = api.outfitTypeState();
assert(normState && !Array.isArray(normState.overrides) && normState.ui.page === 1 && normState.ui.pageSize === 50 && normState.ui.query === "", "状态归一化：坏 overrides / 页码 / 页大小 / 文本");
assert(api.outfitTypeApplyWarn({ types: [] }, { types: [] }).indexOf("无类型") !== -1, "空类型套用有二次确认提示");
assert(api.outfitTypeApplyWarn({ types: ["rainproof", "normal"] }, { types: ["normal"] }).indexOf("功能型") !== -1, "移除功能型 type 有二次确认提示");
assert(api.outfitTypeApplyWarn({ types: ["normal"] }, { types: ["normal"] }) === "", "普通类型变更不打扰确认");
V.mbCE_outfittype = { overrides: { junk: { slot: "", name: "" } }, ui: {} };
let junkAll = api.outfitTypeRestoreAll();
assert(junkAll.ok && junkAll.count === 0, "无证据的坏覆盖被跳过");
let oldV = V, oldState = global.State;
V = null; global.V = null; global.State = { variables: null };
assert(api.outfitTypeState() === null, "无存档时状态为空");
assert(api.outfitTypeCatalog().length >= 0 && api.outfitTypeEdit("upper|hoodie|hoodie", ["school"]).ok === false, "无存档时编辑拒绝");
assert(api.outfitTypeRestoreAll().ok === false && api.outfitTypeBatch([], "school", "add").ok === false, "无存档时批量/还原拒绝");
assert(api.outfitTypeLastBatch() === null && api.outfitTypeApplyTick().ok === false, "无存档时重放/末批为空");
V = oldV; global.V = oldV; global.State = oldState;

resetBase();
hoodie = find("hoodie");
api.outfitTypeEdit(hoodie.key, ["school"]);
setup.clothes.upper = [naked("upper")];
let missTick = api.outfitTypeApplyTick();
let missRec = V.mbCE_outfittype.overrides[hoodie.key];
assert(missTick.ok && missRec && missRec.missing === true, "模板缺失时覆盖标记 missing");
assert(api.outfitTypeRestore(hoodie.key, { includeAll: true }).ok === false, "模板缺失时恢复失败而不是抛异常");

resetBase();
let badMode = api.outfitTypeBatch([find("hoodie").key], "school", "bad");
assert(!badMode.ok, "非法批量模式拒绝");
let noKeys = api.outfitTypeBatch("not-an-array", "school", "add");
assert(noKeys.ok && noKeys.changed === 0, "非数组 keys 当空列表");
let rm = api.outfitTypeBatch([find("hoodie").key], "school", "remove");
assert(rm.ok && rm.changed === 0 && rm.same === 1, "批量去不存在的类型只记未变化");
assert(!api.outfitTypeUndo(null).ok && !api.outfitTypeUndo({ type: "cheat" }).ok, "非类型留痕拒绝回退");
assert(!api.outfitTypeUndo({ type: "outfittype", batch: true, items: null }).ok, "批量留痕 items 缺失不抛异常");
assert(!api.outfitTypeUndo({ type: "outfittype", batch: true, items: [{ key: "missing", before: {} }] }).ok, "批量留痕缺件不抛异常");

resetBase();
hoodie = find("hoodie");
api.outfitTypeEdit(hoodie.key, ["school"]);
V.wardrobe.upper.push(item({ name: "hoodie", cn_name_cap: "卫衣", type: ["normal", "sleep"] }));
let newCopyRestore = api.outfitTypeRestore(hoodie.key);
let newCopy = V.wardrobe.upper[V.wardrobe.upper.length - 1];
assert(newCopyRestore.ok && newCopy.type.join(",") === "normal,sleep", "编辑后新增副本恢复时回到模板基准");
V.mbCE_wrote = null;
api.outfitTypeEdit(find("jeans").key, ["school"]);
assert(V.mbCE_wrote && V.mbCE_wrote["outfittype:lower|jeans|jeans"], "留痕表损坏时自动重建");

section("UI 筛选 / 批量 / 编辑器动作");
resetBase();
api.open();
pane = getPane();
typeBtn = Array.from(pane.querySelectorAll("button")).filter(function (b) { return b.textContent.indexOf("类型工坊") === 0; })[0];
typeBtn.click();
pane = getPane();
let search = pane.querySelector("[data-outfit-type-search]");
search.value = "hoodie";
Array.from(pane.querySelectorAll("button")).filter(function (b) { return b.textContent === "搜索"; })[0].click();
pane = getPane();
assert(pane.querySelectorAll("[data-outfit-type]").length >= 1 && pane.textContent.indexOf("卫衣") !== -1, "UI 搜索可筛到卫衣");
Array.from(pane.querySelectorAll("button")).filter(function (b) { return b.textContent === "清空"; })[0].click();
pane = getPane();
let slotSel = pane.querySelectorAll("select")[0];
slotSel.value = "lower";
slotSel.dispatchEvent(new window.Event("change", { bubbles: true }));
pane = getPane();
assert(pane.textContent.indexOf("牛仔裤") !== -1 && pane.textContent.indexOf("卫衣") === -1, "UI 部位筛选生效");
slotSel = pane.querySelectorAll("select")[0];
slotSel.value = "";
slotSel.dispatchEvent(new window.Event("change", { bubbles: true }));
pane = getPane();
let onlyCb = Array.from(pane.querySelectorAll("label")).filter(function (l) { return l.textContent.indexOf("只看已修改") !== -1; })[0].querySelector("input");
onlyCb.click();
pane = getPane();
assert(pane.textContent.indexOf("没有匹配的服装") !== -1, "UI 只看已改：无覆盖时显示空态");
let onlyCb2 = Array.from(pane.querySelectorAll("label")).filter(function (l) { return l.textContent.indexOf("只看已修改") !== -1; })[0].querySelector("input");
onlyCb2.click();
pane = getPane();
let advCb = Array.from(pane.querySelectorAll("label")).filter(function (l) { return l.textContent.indexOf("高级") !== -1; })[0].querySelector("input");
advCb.click();
pane = getPane();
assert(!!pane.querySelector('[data-outfit-type="over_upper|cape|cape"]'), "UI 高级模式显示 over 层");

resetBase();
api.open();
pane = getPane();
typeBtn = Array.from(pane.querySelectorAll("button")).filter(function (b) { return b.textContent.indexOf("类型工坊") === 0; })[0];
typeBtn.click();
pane = getPane();
search = pane.querySelector("[data-outfit-type-search]");
search.value = "hoodie";
Array.from(pane.querySelectorAll("button")).filter(function (b) { return b.textContent === "搜索"; })[0].click();
pane = getPane();
let batchSel = pane.querySelector("[data-outfit-type-batch]");
batchSel.value = "school";
Array.from(pane.querySelectorAll("button")).filter(function (b) { return b.textContent === "批量加类型"; })[0].click();
assert(typesOf("upper", "hoodie").indexOf("school") !== -1, "UI 批量加类型写入");
pane = getPane();
Array.from(pane.querySelectorAll("button")).filter(function (b) { return b.textContent === "撤销最近一批"; })[0].click();
assert(typesOf("upper", "hoodie").indexOf("school") === -1, "UI 撤销最近一批恢复");
pane = getPane();
Array.from(pane.querySelectorAll("button")).filter(function (b) { return b.textContent === "清空"; })[0].click();
pane = getPane();
editBtn = Array.from(pane.querySelectorAll("[data-outfit-type] button")).filter(function (b) { return b.textContent === "改类型"; })[0];
let editRowKey = editBtn.closest("[data-outfit-type]").getAttribute("data-outfit-type");
editBtn.click();
pane = getPane();
let optCb = pane.querySelector("[data-outfit-type-option]");
optCb.click();
pane = getPane();
assert(pane.textContent.indexOf("未套用") !== -1, "编辑器勾选后显示未套用");
Array.from(pane.querySelectorAll("button")).filter(function (b) { return b.textContent === "套用类型"; })[0].click();
pane = getPane();
assert(!!V.mbCE_outfittype.overrides[editRowKey], "编辑器套用写入覆盖");
let rowKey = editRowKey;
editBtn = pane.querySelector('[data-outfit-type="' + rowKey + '"] button');
editBtn.click();
pane = getPane();
Array.from(pane.querySelectorAll("button")).filter(function (b) { return b.textContent === "恢复原类型"; })[0].click();
pane = getPane();
assert(!V.mbCE_outfittype.overrides[rowKey], "编辑器恢复原类型清除覆盖");

console.log("\n结果: PASS " + passes + " / FAIL " + failures);
if (failures) { process.exitCode = 1; }
