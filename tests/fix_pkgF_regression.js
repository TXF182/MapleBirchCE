/* PKG-F 回归测试（2026-12-29 审查发现修复包）
 *
 * 覆盖 12 条 finding：
 *  P01-006 结束挣扎 struggle.number 缺失归一；
 *  P11-01  服装类型回退全部失败时保留留痕；
 *  P11-02  类型副本按 slot+variable+name 定位，不按下标硬写；
 *  P11-03  恋爱条件留痕补 before 快照，set/clear/append 按 before 还原；
 *  P11-04  服装库批次回退还原扩容前 w.space；
 *  P11-05  衣装回退冲突检测：槽位被后续改动时拒绝覆盖并保留留痕；
 *  P11-06  目录构建 / 统计 / owned 缓存，setup 或衣柜变动后失效重算；
 *  P11-07  态度批量写入前快照，部分失败回滚已写项；
 *  P11-08  类型写入过滤白名单外游离标签；
 *  P11-09  NPC 特质 / 誓言修复直写补 before 留痕，可统一回退；
 *  P11-10  owned 去掉跨 variable 槽名兜底；
 *  P11-11  mcTimeJump 钳制 h∈[0,23]、m∈[0,59]。
 *
 * 判据读存档 V / setup.clothes / V.mbCE_wrote，不靠 UI 文案猜结果。
 */
"use strict";
const { JSDOM } = require("jsdom");
const fs = require("fs"), path = require("path");

let failures = 0, passes = 0;
function assert(cond, msg) {
  if (cond) { passes++; console.log("PASS: " + msg); }
  else { failures++; console.error("FAIL: " + msg); }
}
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

let V = { player: { virginity: {} }, scenePassages: [], mbCE_wrote: {}, worn: {}, wardrobe: { space: 20 }, carried: {}, specialClothes: [] };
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
    fetish: { name: "Fetish" }, chastity: { name: "Chastity" }, gag: { name: "Gag" }, hat: { name: "Hat" }, bookbag: { name: "Bag" }
  };
  setup.clothingTraits = Object.keys(api.MB_CE_CAT_TYPE_ZH);
  ["upper", "lower", "under_upper", "under_lower", "head", "face", "neck", "hands", "handheld", "legs", "feet", "genitals"].forEach(function (s) { setup.clothes[s] = [naked(s)]; });
  add("upper", { name: "hoodie", cn_name_cap: "卫衣", type: ["normal", "sleep"] });
  add("upper", { name: "sundress", type: ["normal"] });
  add("lower", { name: "jeans", type: ["normal"] });
  add("face", { name: "gag", variable: "gag", type: ["gag"] });
  add("face", { name: "gag", variable: "gagfetish", type: ["fetish"] });
  add("neck", { name: "collar", type: ["fetish"] });
  V.player = { virginity: {} };
  V.scenePassages = [];
  V.mbCE_wrote = {};
  V.worn = {};
  V.wardrobe = { space: 20 };
  V.carried = {};
  V.specialClothes = [];
  V.mbCE_outfittype = {};
  V.mbCE_outfit = { tab: "catalog" };
  V.mbCE_pure = 0;
  ["upper", "lower", "under_upper", "under_lower", "head", "face", "neck", "hands", "handheld", "legs", "feet", "genitals"].forEach(function (s) { V.wardrobe[s] = []; V.carried[s] = naked(s); V.worn[s] = naked(s); });
}
function find(name, variable) { return api.outfitCatalog().filter(function (e) { return e.name === name && (!variable || e.variable === variable); })[0]; }

/* ================= P01-006 结束挣扎 number 缺失归一 ================= */
section("P01-006 struggle 缺失 number");
resetBase();
V.struggle = {}; /* number 字段缺失 */
let rStruggle = api.mcCombatAction("struggle");
assert(rStruggle.ok === true, "结束挣扎动作执行成功");
assert(V.struggle.done === 1, "number 缺失时 done=1（(Number(undefined)||0)+1），实际 " + V.struggle.done);
assert(!Number.isNaN(V.struggle.done), "done 不是 NaN");
V.struggle = { number: 3 };
api.mcCombatAction("struggle");
assert(V.struggle.done === 4, "number=3 时 done=4（既有口径不变）");

/* ================= P11-08 类型白名单过滤 ================= */
section("P11-08 游离类型键不写入");
resetBase();
let hoodie = find("hoodie");
let batchBogus = api.outfitTypeBatch([hoodie.key], "totally_unknown_type", "add");
assert(batchBogus.ok === true && batchBogus.changed === 0, "未知类型键被过滤，changed=0");
let tpl = setup.clothes.upper.filter(function (x) { return x.name === "hoodie"; })[0];
assert(tpl.type.indexOf("totally_unknown_type") === -1, "模板未写入游离标签");
let editBogus = api.outfitTypeEdit(hoodie.key, ["normal", "bogus_type_xyz"]);
assert(editBogus.ok === true, "单件编辑接受白名单内类型");
let tpl2 = setup.clothes.upper.filter(function (x) { return x.name === "hoodie"; })[0];
assert(tpl2.type.indexOf("bogus_type_xyz") === -1 && tpl2.type.indexOf("normal") !== -1, "单件编辑同样剔除游离标签");

/* ================= P11-10 owned 兜底收紧 ================= */
section("P11-10 owned 不跨 variable 误判");
resetBase();
/* 衣柜副本：同槽同名，variable 缺失；目录条目 variable=gag */
V.wardrobe.face.push({ name: "gag", variable: "", type: ["gag"] });
let ownedMap = api.outfitCatalogOwnedMap(V, V.wardrobe);
let gagEntry = find("gag", "gag");
assert(api.outfitCatalogIsOwned(gagEntry, ownedMap) === false, "条目有 variable、副本 variable 空 → 不按槽名兜底判已拥有");
let bothEmpty = { slot: "face", variable: "", name: "gag" };
assert(api.outfitCatalogIsOwned(bothEmpty, ownedMap) === true, "双方 variable 都为空 → 槽名兜底命中（兼容旧档）");
/* 同槽同名不同 variable 互不误判 */
V.wardrobe.face = [{ name: "gag", variable: "gagfetish", type: ["fetish"] }];
let ownedMap2 = api.outfitCatalogOwnedMap(V, V.wardrobe);
assert(api.outfitCatalogIsOwned(gagEntry, ownedMap2) === false, "gagfetish 副本不判 gag 本体已拥有");

/* ================= P11-11 mcTimeJump 钳制 ================= */
section("P11-11 时间跳转钳制");
global.Time = { setTime: function (h, m) { this.h = h; this.m = m; }, hour: 0, minute: 0 };
let rJump = api.mcTimeJump(25, 70);
assert(rJump.ok === true, "越界入参仍返回 ok");
assert(Time.h >= 0 && Time.h <= 23, "小时钳制到 [0,23]（实际 " + Time.h + "）");
assert(Time.m >= 0 && Time.m <= 59, "分钟钳制到 [0,59]（实际 " + Time.m + "）");
let rJump2 = api.mcTimeJump(-3, -9);
assert(Time.h >= 0 && Time.h <= 23 && Time.m >= 0 && Time.m <= 59, "负向越界同样归一（h=" + Time.h + " m=" + Time.m + "）");
let rJump3 = api.mcTimeJump(12, 30);
assert(Time.h === 12 && Time.m === 30, "合法时分原样保留");

/* ================= P11-03 恋爱条件 before 快照与还原 ================= */
section("P11-03 romance 留痕 before 快照");
resetBase();
V.alex_stage = 5; /* 原本已有值 */
V.mbCE_wrote = {};
const stAlex = { text: "() => rv.variables.alex_stage >= 1", fn: function () { return V.alex_stage >= 1; } };
api.completeRomanceStage("Alex", stAlex);
let romanceRecKey = Object.keys(V.mbCE_wrote).filter(function (k) { return V.mbCE_wrote[k].type === "set"; })[0];
assert(!!romanceRecKey, "set 通道生成留痕");
let romanceRec = V.mbCE_wrote[romanceRecKey];
assert(romanceRec.before === 5, "留痕记录写入前原值 before=5（实际 " + romanceRec.before + "）");
let rUndoSet = api.undoOne(romanceRecKey);
assert(rUndoSet.ok === true, "set 回退执行成功");
assert(V.alex_stage === 5, "回退还原原值 5，不误删字段（实际 " + V.alex_stage + "）");

/* 原本无字段：before=undefined → 回退删键（既有语义） */
V.mbCE_wrote = { "set:b": { type: "set", path: "brandNewFlag", before: undefined, t: 1 } };
V.brandNewFlag = 1;
api.undoOne("set:b");
assert(V.brandNewFlag === undefined, "原本无字段 → 回退删键");

/* clear：before 为原值 → 写回；before 缺省（旧档）→ 恢复 1 */
V.flagB = 7;
V.mbCE_wrote = { "clear:c": { type: "clear", path: "flagB", before: 7, t: 2 } };
api.undoOne("clear:c");
assert(V.flagB === 7, "clear 回退还原原值 7");
V.flagB = 1;
V.mbCE_wrote = { "clear:c2": { type: "clear", path: "flagB", t: 3 } }; /* 旧记录无 before */
api.undoOne("clear:c2");
assert(V.flagB === 1, "旧 clear 记录无 before → 兼容旧行为恢复 1");

/* append：before 数组快照 → 整表还原；旧记录无 before → 移除等值元素 */
V.arr = [1, 2];
V.mbCE_wrote = { "append:x": { type: "append", path: "arr", value: 3, before: [1, 2], t: 4 } };
V.arr.push(3);
api.undoOne("append:x");
assert(Array.isArray(V.arr) && V.arr.length === 2 && V.arr[0] === 1 && V.arr[1] === 2, "append 回退按 before 数组快照还原");
V.arr = ["kiss", "date"];
V.mbCE_wrote = { "append:y": { type: "append", path: "arr", value: "date", t: 5 } };
api.undoOne("append:y");
assert(V.arr.length === 1 && V.arr[0] === "kiss", "旧 append 记录无 before → 移除等值元素（兼容旧行为）");

/* ================= P11-04 扩容容量还原 ================= */
section("P11-04 批次回退还原 w.space");
resetBase();
V.wardrobe.space = 1;
const hoodieEntry = find("hoodie");
const sundressEntry = find("sundress");
let plan = api.outfitCatalogPlan([hoodieEntry, sundressEntry], { autoExpand: true });
assert(plan.ok === true, "预检通过（触发自动扩容）");
assert(plan.spaceBefore === 1, "plan 记录扩容前 w.space=1（实际 " + plan.spaceBefore + "）");
/* 重新初始化到入柜前状态，走 add 内部唯一一次计划，避免预检扩容污染基线容量。 */
resetBase();
V.wardrobe.space = 1;
let addRes = api.outfitCatalogAdd([hoodieEntry, sundressEntry], { autoExpand: true });
assert(addRes.ok === true && addRes.count === 2, "两件入柜");
assert(V.wardrobe.space > 1, "已自动扩容（实际 " + V.wardrobe.space + "）");
let catRec = api.outfitCatalogLastBatch();
api.outfitCatalogUndo(catRec);
assert(V.wardrobe.space === 1, "回退还原扩容前容量 w.space=1（实际 " + V.wardrobe.space + "）");

/* ================= P11-05 衣装回退冲突检测 ================= */
section("P11-05 槽位被后续改动 → 拒绝覆盖");
resetBase();
const nakedNeck = deep(V.worn.neck);
const collar = { name: "collar", variable: "collar", type: ["fetish"], cursed: 1 };
V.wardrobe.neck = [deep(collar)];
let outfitTrace = {
  type: "outfit", op: "add", viewId: "neck_collar", path: "outfit:neck_collar",
  before: { worn: { neck: nakedNeck }, wardrobe: { neck: [] }, flags: {}, flagHads: {} },
  after: { worn: { neck: nakedNeck }, wardrobe: { neck: [deep(collar)] }, flags: {}, flagHads: {} },
  t: Date.now()
};
V.mbCE_wrote["outfit:add:neck_collar"] = outfitTrace;
/* 后续操作又往颈部衣柜塞了另一件 → 当前值与 after 不同源 */
V.wardrobe.neck.push({ name: "choker", variable: "choker", type: ["normal"] });
let rConflict = api.undoOne("outfit:add:neck_collar");
assert(rConflict.ok === false, "检测到槽位后续改动 → 拒绝覆盖（" + rConflict.msg + "）");
assert(!!V.mbCE_wrote["outfit:add:neck_collar"], "冲突时保留留痕供重试");
assert(V.wardrobe.neck.some(function (x) { return x.name === "choker"; }), "后续改动未被回退冲掉");
/* 无冲突：当前值 == after → 正常还原 */
V.wardrobe.neck = [deep(collar)];
let rClean = api.undoOne("outfit:add:neck_collar");
assert(rClean.ok === true, "无后续改动 → 正常回退");
assert(!V.wardrobe.neck.some(function (x) { return x.name === "collar"; }), "无冲突回退移除本批副本");

/* ================= P11-06 目录缓存 ================= */
section("P11-06 构建 / owned 缓存与失效");
resetBase();
let c1 = api.outfitCatalog();
let c2 = api.outfitCatalog();
assert(c1 === c2, "同 setup 连续两次构建命中缓存（同一引用）");
let info = api.outfitCatCacheInfo();
assert(info && info.buildHits >= 1, "构建缓存命中计数 ≥1（" + JSON.stringify(info) + "）");
/* setup.clothes 变动 → 失效重建 */
setup.clothes.face.push(item({ name: "mask", variable: "mask", type: ["mask"] }));
let c3 = api.outfitCatalog();
assert(c3 !== c1, "目录条目变动后失效重建");
assert(c3.some(function (e) { return e.name === "mask"; }), "新目录包含新条目");
/* 衣柜变动 → owned 重算 */
let o1 = api.outfitCatalogOwnedMap(V, V.wardrobe);
V.wardrobe.face.push({ name: "gag", variable: "gag", type: ["gag"] });
let o2 = api.outfitCatalogOwnedMap(V, V.wardrobe);
assert(o2 !== o1, "衣柜变动后 owned 映射重算（不沿用过期缓存）");

/* ================= P11-07 态度批量回滚 ================= */
section("P11-07 批量态度部分失败回滚");
resetBase();
V.uncomfortable = { underwear: true, nude: true, prostituting: true, lewd: true, hypnosis: true };
/* 把 lewd 定义成只读访问器：写入抛错 → 该项失败，前序项应回滚 */
Object.defineProperty(V.uncomfortable, "lewd", {
  configurable: true,
  get: function () { return this._lewd === undefined ? true : this._lewd; },
  set: function () { throw new Error("readonly"); }
});
let rAll = api.mbCEAttitudeSetAll(false);
assert(rAll.ok === false, "部分失败 → ok=false（" + rAll.message + "）");
assert(V.uncomfortable.underwear === true, "已写项 underwear 回滚到原值 true");
assert(V.uncomfortable.nude === true, "已写项 nude 回滚到原值 true");
assert(V.uncomfortable.prostituting === true, "已写项 prostituting 回滚到原值 true");
assert(V.uncomfortable.hypnosis === true, "已写项 hypnosis 回滚到原值 true");
assert(V.uncomfortable.lewd === true, "失败项 lewd 保持原值 true");
/* 全成功路径：既有口径不变 */
delete V.uncomfortable.lewd;
let rAllOk = api.mbCEAttitudeSetAll(false);
assert(rAllOk.ok === true, "无失败 → 全部写入成功");
assert(api.MB_CE_ATTITUDE_ITEMS.every(function (it) { return V.uncomfortable[it.key] === false; }), "5 项全部变 false");

/* ================= P11-01 类型回退失败保留留痕 ================= */
section("P11-01 全部失败保留留痕");
resetBase();
let missRec = { type: "outfittype", batch: true, items: [{ key: "missing|ghost|ghost", before: {} }], path: "outfittype-batch:ghost", t: Date.now() };
V.mbCE_wrote[missRec.path] = missRec;
let rUndoMiss = api.outfitTypeUndo(missRec);
assert(rUndoMiss.ok === false && rUndoMiss.count === 0, "全部条目还原失败 → ok=false、count=0");
assert(!!V.mbCE_wrote[missRec.path], "失败时留痕保留，可再次重试");

/* ================= P11-02 按标识定位副本 ================= */
section("P11-02 副本漂移后按标识还原");
resetBase();
let hoodie2 = find("hoodie");
V.wardrobe.upper.push(item({ name: "hoodie", variable: "hoodie", type: ["normal"] }));
let rb = api.outfitTypeBatch([hoodie2.key], "school", "add");
assert(rb.ok && rb.changed === 1, "批量加 school 成功");
/* 在下标 0 插入新副本，造成下标漂移 */
V.wardrobe.upper.unshift(item({ name: "shirt", variable: "shirt", type: ["normal"] }));
let batchRec = api.outfitTypeLastBatch();
api.outfitTypeUndo(batchRec);
let hoodieCopy = V.wardrobe.upper.filter(function (x) { return x.name === "hoodie"; })[0];
assert(!!hoodieCopy && hoodieCopy.type.indexOf("school") === -1, "漂移后按 name+variable 定位还原到卫衣副本");
let inserted = V.wardrobe.upper[0];
assert(inserted.name === "shirt" && inserted.type.indexOf("school") === -1, "新插入副本未被误写类型");

/* ================= P11-09 NPC 特质 / 誓言留痕 ================= */
section("P11-09 特质与誓言修复可回退");
resetBase();
V.robinpaid = undefined;
let rTrait = api.grantNpcTrait("robin_protector");
assert(rTrait.ok === true, "获取罗宾特质成功");
let robinKey = Object.keys(V.mbCE_wrote).filter(function (k) { return V.mbCE_wrote[k].path === "robinpaid"; })[0];
assert(!!robinKey, "特质直写生成留痕（robinpaid）");
assert(V.mbCE_wrote[robinKey].before === undefined, "留痕带 before=undefined（原本无字段）");
api.undoOne(robinKey);
assert(V.robinpaid === undefined, "回退还原 robinpaid 为未定义");

V.syndromeeden = 0;
let rEden = api.grantNpcTrait("stockholm_eden");
assert(rEden.ok === true, "获取伊甸特质成功");
let edenKey = Object.keys(V.mbCE_wrote).filter(function (k) { return V.mbCE_wrote[k].path === "syndromeeden"; })[0];
assert(!!edenKey && V.mbCE_wrote[edenKey].before === 0, "eden 留痕带 before=0");
api.undoOne(edenKey);
assert(V.syndromeeden === 0, "回退还原 syndromeeden=0");

V.syndromebird = 0;
let rHawk = api.grantNpcTrait("stockholm_hawk");
assert(rHawk.ok === true, "获取巨鹰特质成功");
let hawkKey = Object.keys(V.mbCE_wrote).filter(function (k) { return V.mbCE_wrote[k].path === "syndromebird"; })[0];
assert(!!hawkKey, "巨鹰特质留痕（syndromebird）");

/* 誓言修复留痕 */
V.player.virginity.temple = false;
V.brokenVowCount = { Robin: 3 };
let rVow = api.fixVows();
assert(rVow.ok === true, "誓言修复成功");
let templeKey = Object.keys(V.mbCE_wrote).filter(function (k) { return V.mbCE_wrote[k].path === "player.virginity.temple"; })[0];
assert(!!templeKey, "誓言修复生成 temple 留痕");
let vowKey = Object.keys(V.mbCE_wrote).filter(function (k) { return V.mbCE_wrote[k].path === "brokenVowCount"; })[0];
assert(!!vowKey, "誓言修复生成破誓计数留痕");
api.undoOne(vowKey);
api.undoOne(templeKey);
assert(V.player.virginity.temple === false, "回退还原 temple=false");
assert(V.brokenVowCount && V.brokenVowCount.Robin === 3, "破誓计数回退还原为 3");

/* ================= P11-03 514 映射路径快照 / 回退缺口 ================= */
section("P11-03 514 映射路径快照与回退");
resetBase();
window.StartConfig = { version_numeric: 51400 };
/* 原本已有映射值：alexFarm.stage=5，裸键 farm_stage 不存在 */
V.alexFarm = { stage: 5 };
delete V.farm_stage;
V.mbCE_wrote = {};
const stFarm = { text: "() => rv.variables.farm_stage >= 1", fn: function () { return !!(V.alexFarm && V.alexFarm.stage >= 1); } };
api.completeRomanceStage("Alex", stFarm);
let farmRecKey = Object.keys(V.mbCE_wrote).filter(function (k) { return V.mbCE_wrote[k].type === "set"; })[0];
assert(!!farmRecKey, "514：farm_stage 写入生成留痕");
let farmRec = V.mbCE_wrote[farmRecKey];
assert(farmRec.before === 5, "514：快照读到映射字段原值 before=5（实际 " + farmRec.before + "）");
assert(!!V.alexFarm && V.alexFarm.stage >= 1, "514：写入落到映射字段 alexFarm.stage");
assert(V.farm_stage === undefined, "514：未在裸键 farm_stage 留垃圾属性");
let rUndoFarm = api.undoOne(farmRecKey);
assert(rUndoFarm.ok === true, "514：映射字段回退成功");
assert(!!V.alexFarm && V.alexFarm.stage === 5, "514：回退还原映射字段原值 5（实际 " + (V.alexFarm && V.alexFarm.stage) + "）");
assert(V.farm_stage === undefined, "514：回退未在裸键留 undefined 属性");

/* 原本不存在：回退删映射叶子，不留裸键 */
V.alexFarm = {};
delete V.farm_stage;
V.mbCE_wrote = {};
const stFarm2 = { text: "() => rv.variables.farm_stage >= 1", fn: function () { return !!(V.alexFarm && V.alexFarm.stage >= 1); } };
api.completeRomanceStage("Alex", stFarm2);
let farmRecKey2 = Object.keys(V.mbCE_wrote).filter(function (k) { return V.mbCE_wrote[k].type === "set"; })[0];
let farmRec2 = V.mbCE_wrote[farmRecKey2];
assert(farmRec2.before === undefined, "514：原本无映射值 before=undefined");
api.undoOne(farmRecKey2);
assert(!!V.alexFarm && V.alexFarm.stage === undefined, "514：缺键回退删除映射叶子");
assert(V.farm_stage === undefined, "514：缺键回退不留裸键");

/* append before===undefined：514 映射叶子被真正删除（非 undefined 属性），不留裸键 */
V.npcMemories = { Gwylan: ["x"] };
V.mbCE_wrote = { "append:g": { type: "append", path: "gwylanSeen", value: "x", before: undefined, t: 7 } };
api.undoOne("append:g");
assert(V.npcMemories.Gwylan === undefined, "514：append 映射叶子被删除");
assert(V.gwylanSeen === undefined, "514：append 不留裸键");
delete window.StartConfig;

/* ================= P11-05 类型工坊回退冲突检测 ================= */
section("P11-05 类型工坊回退冲突检测");
resetBase();
const hType = find("hoodie");
let eT1 = api.outfitTypeEdit(hType.key, ["normal", "school"]);
assert(eT1.ok === true, "类型工坊：首次写入 school 成功");
let recT1 = Object.keys(V.mbCE_wrote).map(function (k) { return V.mbCE_wrote[k]; }).filter(function (r) { return r.type === "outfittype"; })[0];
assert(!!recT1 && !!recT1.after, "类型工坊：留痕记录 after 快照");
let rUndoT1 = api.outfitTypeUndo(recT1);
assert(rUndoT1.ok === true, "类型工坊：无后续改动 → 回退成功");
let tplH = setup.clothes.upper.filter(function (x) { return x.name === "hoodie"; })[0];
assert(tplH.type.indexOf("school") === -1, "类型工坊：回退后模板类型还原");

/* 后续外部改动模板类型 → 冲突拒绝覆盖，留痕保留 */
api.outfitTypeEdit(hType.key, ["normal", "school"]);
let recT2 = Object.keys(V.mbCE_wrote).map(function (k) { return V.mbCE_wrote[k]; }).filter(function (r) { return r.type === "outfittype"; })[0];
tplH.type = ["fetish"]; /* 模拟后续外部改写模板 */
(V.worn.upper && tplH && V.worn.upper.name === "hoodie") && (V.worn.upper.type = ["fetish"]);
V.wardrobe.upper.forEach(function (c) { if (c.name === "hoodie") { c.type = ["fetish"]; } });
let rUndoT2 = api.outfitTypeUndo(recT2);
assert(rUndoT2.ok === false, "类型工坊：模板被后续改动 → 拒绝覆盖（" + (rUndoT2.message || "") + "）");
assert(tplH.type.indexOf("fetish") !== -1, "类型工坊：冲突拒绝后后续改动未被冲掉");
assert(!!V.mbCE_wrote[recT2.path], "类型工坊：冲突时留痕保留供重试");

/* 旧记录无 after → 跳过检测，沿用旧行为仍可回退 */
let oldTpl = setup.clothes.upper.filter(function (x) { return x.name === "hoodie"; })[0];
let oldRecT = { type: "outfittype", key: hType.key, path: "outfittype:old", before: { template: ["normal", "sleep"], worn: null, carried: null, wardrobe: [] }, t: Date.now() };
V.mbCE_wrote[oldRecT.path] = oldRecT;
let rUndoOldT = api.outfitTypeUndo(oldRecT);
assert(rUndoOldT.ok === true, "类型工坊：旧记录无 after 沿用旧行为可回退");
assert(oldTpl.type.indexOf("fetish") === -1, "类型工坊：旧记录回退还原模板");

/* ================= P11-06 类型目录 includeAll 缓存 ================= */
section("P11-06 类型目录 includeAll 缓存");
resetBase();
let tc1 = api.outfitTypeCatalog({ includeAll: true });
let tc2 = api.outfitTypeCatalog({ includeAll: true });
assert(tc1 === tc2, "类型目录：同状态 includeAll 连续调用命中缓存（同一引用）");
assert(tc1.length > 0 && tc1[0] === tc2[0], "类型目录：条目对象引用稳定");
/* setup 定义变动 → 失效重建 */
setup.clothes.face.push(item({ name: "mask", variable: "mask", type: ["mask"] }));
let tc3 = api.outfitTypeCatalog({ includeAll: true });
assert(tc3 !== tc1, "类型目录：setup 变动后失效重建");
assert(tc3.some(function (e) { return e.name === "mask"; }), "类型目录：新目录包含新条目");
/* override 变动 → 重建不陈旧 */
resetBase();
let tc4 = api.outfitTypeCatalog({ includeAll: true });
const hType2 = find("hoodie");
api.outfitTypeEdit(hType2.key, ["school"]);
let tc5 = api.outfitTypeCatalog({ includeAll: true });
assert(tc5 !== tc4, "类型目录：override 变动后目录重建");
assert(tc5.some(function (e) { return e.key === hType2.key && e.overridden; }), "类型目录：重建后反映覆盖状态");
/* 库存变动 → 副本计数重建 */
resetBase();
let tc6 = api.outfitTypeCatalog({ includeAll: true });
V.wardrobe.upper.push(item({ name: "hoodie", variable: "hoodie", type: ["normal"] }));
let tc7 = api.outfitTypeCatalog({ includeAll: true });
assert(tc7 !== tc6, "类型目录：库存变动后副本计数重建");
/* 重复中文名标签：一次计数，不再两两全量比对（同槽同名不同 variable 带键后缀） */
let optsGag = api.outfitTypeOptions(find("gag", "gag"));
assert(Array.isArray(optsGag), "类型目录：选项列表返回");

/* ================= P11-07 态度批量回滚：缺键删除 + 留痕同步 ================= */
section("P11-07 态度回滚缺键删除与留痕同步");
resetBase();
V.uncomfortable = { underwear: true, nude: true, prostituting: true }; /* lewd / hypnosis 原本缺键 */
/* 批量前已有的 nude 留痕：回滚后保留记录、after 同步为恢复值，before 不变 */
V.mbCE_wrote = { "cheat:vanilla-attitudes:nude": { type: "cheat", modId: "vanilla-attitudes", op: "set", path: "uncomfortable.nude", before: true, after: true, t: 1 } };
Object.defineProperty(V.uncomfortable, "lewd", {
	configurable: true,
	get: function () { return this._lewd === undefined ? true : this._lewd; },
	set: function () { throw new Error("readonly"); }
});
let rAllT = api.mbCEAttitudeSetAll(false);
assert(rAllT.ok === false, "态度：部分失败 → ok=false（" + (rAllT.message || "") + "）");
assert(V.uncomfortable.underwear === true && V.uncomfortable.nude === true && V.uncomfortable.prostituting === true, "态度：已写项回滚到原值");
assert(V.uncomfortable.lewd === true, "态度：失败项 lewd 保持原值 true");
assert(!Object.prototype.hasOwnProperty.call(V.uncomfortable, "hypnosis"), "态度：原本缺键 hypnosis 回滚后被删除（非 undefined 属性）");
assert(!V.mbCE_wrote["cheat:vanilla-attitudes:underwear"], "态度：无前置留痕的新留痕回滚后删除");
assert(!V.mbCE_wrote["cheat:vanilla-attitudes:prostituting"], "态度：无前置留痕的新留痕回滚后删除");
assert(!V.mbCE_wrote["cheat:vanilla-attitudes:hypnosis"], "态度：缺键项新留痕回滚后删除");
let nudeRecT = V.mbCE_wrote["cheat:vanilla-attitudes:nude"];
assert(!!nudeRecT, "态度：前置留痕保留");
assert(nudeRecT.before === true, "态度：前置留痕 before 保持首次写入前原值");
assert(nudeRecT.after === true, "态度：前置留痕 after 同步为恢复后的值");

/* ================= P11-08 全未知键保护 ================= */
section("P11-08 全未知类型拒绝写入");
resetBase();
const hType3 = find("hoodie");
let rejT = api.outfitTypeEdit(hType3.key, ["__unknown__"]);
assert(rejT.ok === false, "类型工坊：全未知类型被拒");
let tplT3 = setup.clothes.upper.filter(function (x) { return x.name === "hoodie"; })[0];
assert(tplT3.type.indexOf("__unknown__") === -1, "类型工坊：模板未写入未知标签");
assert(!Object.keys(V.mbCE_wrote).some(function (k) { return V.mbCE_wrote[k].type === "outfittype" && V.mbCE_wrote[k].key === hType3.key; }), "类型工坊：拒绝写入不留痕");
let clrT = api.outfitTypeEdit(hType3.key, []);
assert(clrT.ok === true, "类型工坊：空数组视为有意清空仍允许");
assert(tplT3.type.length === 0, "类型工坊：空数组允许清空模板类型");

console.log("\nPKG-F REGRESSION: passed=" + passes + " failed=" + failures);
if (failures) process.exit(1);
process.exit(0);
