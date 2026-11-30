/* 衣装页（07k-outfit-*）状态机测试
 * 覆盖：26 件 cursed=1 定义 / 25 个操作项 / 四类分组 / 获得进衣柜 / 解锁只改实例 /
 *       去除脱下并放回衣柜 + 必需解绑 + 来源状态开关 / 拘束衣上下套装 / 特殊件二次确认 /
 *       页签渲染与统一回退。
 * 判据：全部读存档实际对象（V.worn / V.wardrobe / V.mbCE_wrote），不读 UI 文案猜测结果。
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

const dom = new JSDOM("<!DOCTYPE html><html><body></body></html>", { pretendToBeVisual: true, url: "http://localhost/" });
const { window } = dom;
global.window = window;
global.document = window.document;
global.Node = window.Node;
global.Element = window.Element;
global.HTMLElement = window.HTMLElement;
global.HTMLSelectElement = window.HTMLSelectElement;
global.localStorage = window.localStorage;
global.sessionStorage = window.sessionStorage;

const V = {
  player: {}, scenePassages: [], mbCE_wrote: {},
  worn: {}, wardrobe: { space: 200 },
  leftarm: 0, rightarm: 0, leftboundcarry: 0, rightboundcarry: 0,
  leftleg: 0, rightleg: 0, feetuse: 0,
  vaginalchastityparasite: 0, penilechastityparasite: 0, analchastityparasite: 0,
  asylumbound: 0,
  prison: { active_punishments: [] }
};
global.V = V;
global.State = { variables: V, passage: "Room" };
global.setup = { wardrobeSkip: [], clothes: {} };
global.Story = { has: function () { return false; }, passages: [] };
global.passage = function () { return "Room"; };
window.maplebirch = { npc: {}, temporary: {} };
window.confirm = function () { window.__confirmCount = (window.__confirmCount || 0) + 1; return true; };

const jsPath = path.join(__dirname, "..", "javascript", "maplebirchce.js");
eval(fs.readFileSync(jsPath, "utf8") + "\n//# sourceURL=" + jsPath.replace(/\\/g, "/"));
const api = setup.mbStageCE;

function naked(slot) {
  return { name: "naked", name_cap: "naked", variable: "naked", slot: slot, index: 0, cursed: 0, type: ["naked"], integrity: 100, integrity_max: 100 };
}
function itemFrom(def, index) {
  return {
    name: def.name, name_cap: def.name, variable: def.variable, slot: def.slot, index: index,
    cursed: 1, type: [], integrity: 100, integrity_max: 100, modder: undefined
  };
}

/* 用页面注册表反向搭 setup.clothes：既验证 26 条定义确实能被按 slot+variable+name 找到，
   也避免测试里再抄一份易漂移的清单。 */
assert(!!api && Array.isArray(api.MB_CE_OUTFIT_ITEMS), "setup.mbStageCE 已导出衣装数据表");
if (api && Array.isArray(api.MB_CE_OUTFIT_ITEMS)) {
  const slots = {};
  api.MB_CE_OUTFIT_ITEMS.forEach(function (d) { slots[d.slot] = slots[d.slot] || []; slots[d.slot].push(d); });
  Object.keys(slots).forEach(function (slot) {
    const arr = [naked(slot)];
    slots[slot].forEach(function (d, i) { arr.push(itemFrom(d, i + 1)); });
    setup.clothes[slot] = arr;
    V.worn[slot] = deep(arr[0]);
    V.wardrobe[slot] = [];
  });
  ["head", "handheld", "over_upper", "over_lower"].forEach(function (slot) {
    setup.clothes[slot] = [naked(slot)];
    V.worn[slot] = deep(setup.clothes[slot][0]);
    V.wardrobe[slot] = [];
  });
}

/* ================= 1. 定义与分类 ================= */
section("1 定义与分类");
assert(!!api, "API 存在");
if (!api) { console.error("FAIL: API 缺失，后续无法执行"); process.exit(1); }
assert(api.MB_CE_OUTFIT_ITEMS.length === 26, "cursed=1 服装定义 26 条，实际 " + api.MB_CE_OUTFIT_ITEMS.length);
assert(api.MB_CE_OUTFIT_VIEWS.length === 25, "UI 操作项 25 个（拘束衣上下合并），实际 " + api.MB_CE_OUTFIT_VIEWS.length);
assert(api.MB_CE_OUTFIT_GROUPS.length === 4, "四类分组：颈部 / 面部 / 贞操 / 肢体拘束");
assert(api.MB_CE_OUTFIT_ITEMS.filter(function (x) { return x.slot === "face"; }).length === 8, "面部 8 件");
assert(api.MB_CE_OUTFIT_ITEMS.filter(function (x) { return x.slot === "genitals"; }).length === 6, "生殖器槽 6 件");
assert(api.MB_CE_OUTFIT_ITEMS.filter(function (x) { return x.slot === "neck"; }).length === 4, "颈部 4 件");
assert(api.MB_CE_OUTFIT_ITEMS.filter(function (x) { return x.slot === "under_lower"; }).length === 1, "内裤槽贞操带 1 件");
const sj = api.MB_CE_OUTFIT_VIEWS.filter(function (v) { return v.id === "straightjacket_set"; })[0];
assert(!!sj && sj.members.length === 2, "拘束衣套装含上/下两个成员");

/* ================= 2. 获得进衣柜 ================= */
section("2 获得进衣柜");
let r = api.outfitAcquire("neck_collar");
assert(r.ok === true && r.added === 1, "获得普通项圈 → added=1");
assert(V.wardrobe.neck.some(function (x) { return x.name === "collar" && x.variable === "collar"; }), "项圈进入 $wardrobe.neck");
assert(V.worn.neck.name === "naked", "获得不直接穿上（worn.neck 仍为 naked）");
assert(V.wardrobe.neck.filter(function (x) { return x.name === "collar"; })[0].cursed === 1, "入柜副本保留 cursed=1");
r = api.outfitAcquire("neck_collar");
assert(r.ok === true && r.added === 0 && r.skipped === 1, "重复获得去重（added=0 / skipped=1）");
assert(V.wardrobe.neck.filter(function (x) { return x.name === "collar"; }).length === 1, "衣柜不出现重影");
assert(!!V.mbCE_wrote["outfit:add:neck_collar"], "获得动作写入 outfit 留痕");
const undoAdd = api.undoOne("outfit:add:neck_collar");
assert(undoAdd.ok === true, "统一回退中心可回退获得动作");
assert(!V.wardrobe.neck.some(function (x) { return x.name === "collar"; }), "回退后衣柜恢复原状");

/* ================= 3. 解锁只改实例 ================= */
section("3 解锁只改实例");
api.outfitAcquire("neck_collar");
const wcopy = V.wardrobe.neck.filter(function (x) { return x.name === "collar"; })[0];
V.worn.neck = deep(wcopy);
V.worn.neck.cursed = 1;
const templateBefore = setup.clothes.neck.filter(function (x) { return x.name === "collar"; })[0];
assert(templateBefore.cursed === 1, "前置：模板 cursed=1");
r = api.outfitUnlock("neck_collar");
assert(r.ok === true && r.unlocked >= 1, "解锁当前穿着实例 → unlocked≥1");
assert(V.worn.neck.cursed === 0, "worn.neck.cursed 置 0");
assert(templateBefore.cursed === 1, "setup.clothes 模板不被改写（同款不全体解锁）");
assert(V.worn.neck.name === "collar" && V.worn.neck.variable === "collar", "解锁保留 name/variable（不换装）");

/* ================= 4. 去除：放回衣柜 + 必需解绑 ================= */
section("4 去除与解绑");
const beforeNeckCount = V.wardrobe.neck.length;
V.worn.neck = deep(V.wardrobe.neck.filter(function (x) { return x.name === "collar"; })[0]);
V.worn.neck.cursed = 1;
r = api.outfitRemove("neck_collar", { skipConfirm: true });
assert(r.ok === true && r.removed === 1, "去除普通项圈 → removed=1");
assert(V.worn.neck.name === "naked", "去除后该槽回到 naked");
assert(V.wardrobe.neck.length === beforeNeckCount + 1, "去除的衣服放回衣柜（不销毁）");
assert(!!V.mbCE_wrote["outfit:remove:neck_collar"], "去除动作写入留痕");
const undoRemove = api.undoOne("outfit:remove:neck_collar");
assert(undoRemove.ok === true && V.worn.neck.name === "collar", "回退后重新穿回项圈");
assert(V.wardrobe.neck.length === beforeNeckCount, "回退后衣柜不多出副本");

const vinesDef = api.MB_CE_OUTFIT_ITEMS.filter(function (x) { return x.id === "feet_vines"; })[0];
V.worn.feet = deep(setup.clothes.feet.filter(function (x) { return x.name === vinesDef.name; })[0]);
V.leftleg = "bound"; V.rightleg = "bound"; V.feetuse = "bound";
api.outfitSetCleanSource(false);
r = api.outfitRemove("feet_vines", { skipConfirm: true });
assert(r.ok === true, "去除藤蔓束缚 → ok");
assert(V.leftleg === 0 && V.rightleg === 0 && V.feetuse === 0, "脚部拘束必须连带清 leftleg/rightleg/feetuse");
assert(V.worn.feet.name === "naked" && V.wardrobe.feet.some(function (x) { return x.name === vinesDef.name; }), "藤蔓脱下并放回衣柜");
assert(V.worn.feet.type.indexOf("broken") === -1, "默认不模拟原版 broken/feetruined（只脱不毁）");

/* ================= 5. 来源状态开关 ================= */
section("5 来源状态开关");
const paraDef = api.MB_CE_OUTFIT_ITEMS.filter(function (x) { return x.id === "gen_parasite"; })[0];
function wearParasite() {
  V.worn.genitals = deep(setup.clothes.genitals.filter(function (x) { return x.name === paraDef.name; })[0]);
  V.vaginalchastityparasite = 1; V.penilechastityparasite = 1; V.analchastityparasite = 1;
}
wearParasite();
api.outfitSetCleanSource(false);
r = api.outfitRemove("gen_parasite", { skipConfirm: true });
assert(r.ok === true, "去除寄生贞操笼（默认不 cleanSource）");
assert(V.vaginalchastityparasite === 1 && V.penilechastityparasite === 1 && V.analchastityparasite === 1, "默认不碰寄生虫来源状态");
wearParasite();
api.outfitSetCleanSource(true);
r = api.outfitRemove("gen_parasite", { skipConfirm: true });
assert(r.ok === true, "去除寄生贞操笼（cleanSource=true）");
assert(V.vaginalchastityparasite === 0 && V.penilechastityparasite === 0 && V.analchastityparasite === 0, "开关开启后三项寄生虫状态归零");
assert(api.outfitSetCleanSource(false).cleanSource === false, "来源开关可复位");

/* ================= 6. 拘束衣上下套装 + 特殊件确认 ================= */
section("6 拘束衣套装与确认");
const upDef = api.MB_CE_OUTFIT_ITEMS.filter(function (x) { return x.slot === "upper"; })[0];
const loDef = api.MB_CE_OUTFIT_ITEMS.filter(function (x) { return x.slot === "lower"; })[0];
V.worn.upper = deep(setup.clothes.upper.filter(function (x) { return x.name === upDef.name; })[0]);
V.worn.lower = deep(setup.clothes.lower.filter(function (x) { return x.name === loDef.name; })[0]);
V.leftarm = "bound"; V.rightarm = "bound"; V.leftboundcarry = 1; V.rightboundcarry = 1;
V.asylumbound = 1;
window.__confirmCount = 0;
r = api.outfitRemove("straightjacket_set");
assert(r.ok === true && r.removed === 2, "拘束衣套装一次去除上下两件");
assert(V.worn.upper.name === "naked" && V.worn.lower.name === "naked", "上下两槽都回到 naked");
assert(V.leftarm === 0 && V.rightarm === 0 && V.leftboundcarry === 0 && V.rightboundcarry === 0, "去除拘束衣必须解开双臂");
assert(V.asylumbound === 1, "默认不清精神病院来源状态");
assert(window.__confirmCount === 1, "特殊件去除触发一次二次确认");
assert(V.wardrobe.upper.some(function (x) { return x.name === upDef.name; }) && V.wardrobe.lower.some(function (x) { return x.name === loDef.name; }), "上下件都放回衣柜");
/* 再穿一次，开启来源清理 */
V.worn.upper = deep(setup.clothes.upper.filter(function (x) { return x.name === upDef.name; })[0]);
V.worn.lower = deep(setup.clothes.lower.filter(function (x) { return x.name === loDef.name; })[0]);
V.leftarm = "bound"; V.rightarm = "bound"; V.asylumbound = 1;
api.outfitSetCleanSource(true);
r = api.outfitRemove("straightjacket_set", { skipConfirm: true });
assert(r.ok === true && V.asylumbound === 0, "cleanSource=true 时清 $asylumbound");
api.outfitSetCleanSource(false);

const goldDef = api.MB_CE_OUTFIT_ITEMS.filter(function (x) { return x.id === "gen_gold_belt"; })[0];
V.worn.genitals = deep(setup.clothes.genitals.filter(function (x) { return x.name === goldDef.name; })[0]);
window.__confirmCount = 0;
r = api.outfitRemove("gen_gold_belt");
assert(r.ok === true && window.__confirmCount === 1, "金贞操带去除二次确认");

/* ================= 7. 批量与页面渲染 ================= */
section("7 批量与页面");
r = api.outfitBatch("add", "face");
assert(r.ok === true && r.added === 8, "面部一键获得 8 件，实际 " + JSON.stringify(r));
r = api.outfitBatch("unlock", "face");
assert(r.ok === true, "面部一键解锁可执行");
r = api.outfitBatch("remove", "face", { skipConfirm: true });
assert(r.ok === false, "没有穿着时一键去除明确拒绝（不伪造成功）");

function clickTab(key) {
  const b = Array.prototype.slice.call(document.querySelectorAll(".mce-tabs button"))
    .filter(function (x) { return x.getAttribute("data-tab") === key; })[0];
  if (b) { b.click(); return true; }
  return false;
}
api.open();
assert(clickTab("outfit"), "存在「衣装」页签");
const pane = document.querySelector('[data-pane="outfit"]');
assert(!!pane, "存在 data-pane=outfit 的页容器");
assert(/衣装/.test(document.querySelector('.mce-tabs button[data-tab="outfit"]').textContent), "页签显示名为「衣装」");
assert(/一键获得全部/.test(pane.textContent), "页面有全局一键获得");
assert(/颈部/.test(pane.textContent) && /面部/.test(pane.textContent) && /贞操/.test(pane.textContent) && /肢体拘束/.test(pane.textContent), "四类分组标题齐全");
assert(/26 件定义/.test(pane.textContent) && /25 个操作项/.test(pane.textContent), "页面标明 26 件定义 / 25 个操作项");
assert(pane.querySelectorAll("button").length > 75, "每项三个操作按钮（25×3）已渲染，实际 " + pane.querySelectorAll("button").length);

/* ================= 8. 无存档 / 未初始化防御 ================= */
section("8 防御");
const savedWardrobe = V.wardrobe;
V.wardrobe = null;
r = api.outfitAcquire("neck_collar");
assert(r.ok === false && /衣柜/.test(r.message), "衣柜不可用时拒绝且提示，不抛异常");
V.wardrobe = savedWardrobe;
const savedClothes = setup.clothes;
setup.clothes = null;
r = api.outfitAcquire("neck_collar");
assert(r.ok === false && /服装表/.test(r.message), "服装表不可用时拒绝且提示");
setup.clothes = savedClothes;

/* ================= 9. 分支覆盖补充：拒绝路径 / 边界形态 ================= */
section("9 分支补充");
function resetOutfitV() {
  V.worn = {};
  V.wardrobe = { space: 200 };
  V.mbCE_wrote = {};
  V.head = 0; V.leftarm = 0; V.rightarm = 0; V.leftboundcarry = 0; V.rightboundcarry = 0;
  V.leftleg = 0; V.rightleg = 0; V.feetuse = 0;
  V.vaginalchastityparasite = 0; V.penilechastityparasite = 0; V.analchastityparasite = 0;
  V.asylumbound = 0;
  V.prison = { active_punishments: [] };
  Object.keys(setup.clothes).forEach(function (slot) {
    const arr = setup.clothes[slot];
    if (Array.isArray(arr) && arr[0]) {
      V.worn[slot] = deep(arr[0]);
      V.wardrobe[slot] = [];
    }
  });
}
function wear(defId) {
  const def = api.MB_CE_OUTFIT_ITEMS.filter(function (x) { return x.id === defId; })[0];
  V.worn[def.slot] = deep(setup.clothes[def.slot].filter(function (x) {
    return x.name === def.name && (!def.variable || x.variable === def.variable);
  })[0]);
  return def;
}

resetOutfitV();
assert(api.outfitStatus("nope") === null, "未知项状态返回 null（view 分支）");
assert(api.outfitAcquire("nope").ok === false, "未知项获得被拒绝");
assert(api.outfitUnlock("nope").ok === false, "未知项解锁被拒绝");
assert(api.outfitRemove("nope").ok === false, "未知项去除被拒绝");
assert(api.outfitBatch("add", "nope").ok === false, "未知分组批量被拒绝");

const savedWornNull = V.worn;
V.worn = null;
assert(api.outfitStatus("neck_collar").worn === 0, "worn 缺失时状态按 0 计");
assert(api.outfitAcquire("neck_collar").ok === false, "worn 缺失时获得被拒绝");
assert(api.outfitUnlock("neck_collar").ok === false, "worn 缺失时解锁被拒绝");
V.worn = savedWornNull;

const savedWardrobeNull = V.wardrobe;
V.wardrobe = null;
assert(api.outfitStatus("neck_collar").wardrobe === 0, "wardrobe 缺失时状态按 0 计");
V.wardrobe = { neck: "bad" };
assert(api.outfitStatus("neck_collar").wardrobe === 0, "wardrobe 槽非数组时状态按 0 计");
V.wardrobe = savedWardrobeNull;

/* 留痕对象缺失 / 冻结：创建分支与 catch 分支 */
resetOutfitV();
V.mbCE_wrote = null;
assert(api.outfitAcquire("neck_collar").ok === true, "留痕容器缺失时获得仍成功（自动创建）");
assert(!!V.mbCE_wrote["outfit:add:neck_collar"], "留痕容器已重建并写入");
resetOutfitV();
V.mbCE_wrote = Object.freeze({});
assert(api.outfitAcquire("neck_collar").ok === true, "留痕写入失败不影响获得");

/* 查找分支：模组回退 / variable 不一致 / 模板槽非数组 */
resetOutfitV();
const savedNeck = setup.clothes.neck;
const nakedNeck = deep(savedNeck[0]);
setup.clothes.neck = [nakedNeck, { name: "collar", variable: "collar", slot: "neck", modder: "test", cursed: 1 }];
assert(api.outfitAcquire("neck_collar").ok === true, "只有模组项时按 fallback 放入衣柜");
assert(V.wardrobe.neck.some(function (x) { return x.modder === "test"; }), "fallback 模组项确实入柜");
resetOutfitV();
setup.clothes.neck = [nakedNeck,
  { name: "collar", variable: "other", slot: "neck", cursed: 1, type: [], integrity: 100, integrity_max: 100 },
  { name: "collar", variable: "collar", slot: "neck", cursed: 1, type: [], integrity: 100, integrity_max: 100 }];
assert(api.outfitAcquire("neck_collar").ok === true, "同名不同 variable 不串（取精确项）");
resetOutfitV();
setup.clothes.neck = null;
assert(api.outfitAcquire("neck_collar").ok === false, "服装槽非数组时明确拒绝");
setup.clothes.neck = savedNeck;

/* 容量三元 / 已满 / 批量中途失败 */
resetOutfitV();
V.wardrobe.space = "many";
assert(api.outfitAcquire("neck_collar").ok === true, "space 非数字时按无上限处理");
resetOutfitV();
V.wardrobe.space = 1;
V.wardrobe.neck = [deep(savedNeck[0])];
assert(api.outfitAcquire("neck_collar_leash").ok === false, "衣柜槽已满时拒绝放入");
resetOutfitV();
const savedUpper = setup.clothes.upper;
setup.clothes.upper = [deep(savedUpper[0])];
assert(api.outfitAcquire("straightjacket_set").ok === false, "套装有一件模板缺失时整批拒绝");
setup.clothes.upper = savedUpper;

/* 获得异常 catch */
resetOutfitV();
const savedWornProp = Object.getOwnPropertyDescriptor(V, "worn");
Object.defineProperty(V, "worn", { configurable: true, get: function () { throw new Error("worn boom"); } });
assert(api.outfitAcquire("neck_collar").ok === false, "worn 读取异常时获得被 catch");
Object.defineProperty(V, "worn", savedWornProp);

/* 解锁：未拥有 / 已解锁 / 异常 */
resetOutfitV();
assert(api.outfitUnlock("neck_collar").ok === false, "未拥有时解锁明确拒绝");
V.worn.neck = deep(setup.clothes.neck.filter(function (x) { return x.name === "collar"; })[0]);
V.worn.neck.cursed = 0;
r = api.outfitUnlock("neck_collar");
assert(r.ok === true && r.unlocked === 0, "已解锁实例再次解锁返回 0");
const savedWornProp2 = Object.getOwnPropertyDescriptor(V, "worn");
Object.defineProperty(V, "worn", { configurable: true, get: function () { throw new Error("worn boom"); } });
assert(api.outfitUnlock("neck_collar").ok === false, "worn 读取异常时解锁被 catch");
Object.defineProperty(V, "worn", savedWornProp2);

/* 去除：cleanSource 显式参数 / 特殊件无 confirm / 取消 */
resetOutfitV();
wear("neck_collar");
assert(api.outfitRemove("neck_collar", { skipConfirm: true, cleanSource: true }).ok === true, "显式 cleanSource=true 可去除");
wear("neck_collar");
assert(api.outfitRemove("neck_collar", { skipConfirm: true, cleanSource: false }).ok === true, "显式 cleanSource=false 可去除");
resetOutfitV();
wear("gen_gold_belt");
const savedConfirm = window.confirm;
window.confirm = undefined;
r = api.outfitRemove("gen_gold_belt");
assert(r.ok === false && /confirm/.test(r.message), "特殊件无 confirm 时拒绝");
window.confirm = function () { return false; };
r = api.outfitRemove("gen_gold_belt");
assert(r.ok === false && r.cancelled === true, "特殊件确认取消时返回 cancelled");
window.confirm = savedConfirm;

/* 去除预检：跳过名单 / 非数字容量 / 已满 / naked 缺失 */
resetOutfitV();
wear("neck_collar");
setup.wardrobeSkip.push("collar");
assert(api.outfitRemove("neck_collar", { skipConfirm: true }).ok === false, "原版跳过名单阻止放回衣柜");
setup.wardrobeSkip.pop();
resetOutfitV();
wear("neck_collar");
V.wardrobe.space = "many";
assert(api.outfitRemove("neck_collar", { skipConfirm: true }).ok === true, "space 非数字时去除按无上限处理");
resetOutfitV();
wear("neck_collar");
V.wardrobe.space = 1;
V.wardrobe.neck = [deep(savedNeck[0])];
assert(api.outfitRemove("neck_collar", { skipConfirm: true }).ok === false, "衣柜已满时拒绝去除");
resetOutfitV();
const wornCollar = deep(setup.clothes.neck.filter(function (x) { return x.name === "collar"; })[0]);
setup.clothes.neck = [];
V.worn.neck = wornCollar;
assert(api.outfitRemove("neck_collar", { skipConfirm: true }).ok === false, "naked 模板缺失时拒绝去除");
setup.clothes.neck = savedNeck;

/* head bound 解绑 + 来源清理命名 */
resetOutfitV();
const sjDefs = api.MB_CE_OUTFIT_ITEMS.filter(function (x) { return x.slot === "upper" || x.slot === "lower"; });
V.worn.upper = deep(setup.clothes.upper.filter(function (x) { return x.name === "straightjacket"; })[0]);
V.worn.lower = deep(setup.clothes.lower.filter(function (x) { return x.name === "straightjacket bottom"; })[0]);
V.head = "bound";
assert(api.outfitRemove("straightjacket_set", { skipConfirm: true }).ok === true, "拘束衣去除可执行");
assert(V.head === 0, "head=bound 时连带清 head");
assert(sjDefs.length === 2, "拘束衣上下定义仍为 2 条");

resetOutfitV();
wear("neck_freeuse");
V.prison.active_punishments = ["free use"];
api.outfitSetCleanSource(true);
assert(api.outfitRemove("neck_freeuse", { skipConfirm: true }).ok === true, "free use 项圈去除");
assert(V.prison.active_punishments.length === 0, "free use 惩罚被移除");
api.outfitSetCleanSource(false);

resetOutfitV();
wear("face_gag_blindfold");
V.prison.active_punishments = ["gag", "blindfold"];
api.outfitSetCleanSource(true);
assert(api.outfitRemove("face_gag_blindfold", { skipConfirm: true }).ok === true, "口塞眼罩去除");
assert(V.prison.active_punishments.length === 0, "gag+blindfold 惩罚被移除");
api.outfitSetCleanSource(false);

resetOutfitV();
wear("feet_ball_chain");
V.prison.active_punishments = ["cuffs"];
api.outfitSetCleanSource(true);
assert(api.outfitRemove("feet_ball_chain", { skipConfirm: true }).ok === true, "球链去除");
assert(V.prison.active_punishments.length === 0, "cuffs 惩罚被移除");
api.outfitSetCleanSource(false);

/* 去除异常 catch */
resetOutfitV();
const savedWornProp3 = Object.getOwnPropertyDescriptor(V, "worn");
Object.defineProperty(V, "worn", { configurable: true, get: function () { throw new Error("worn boom"); } });
assert(api.outfitRemove("neck_collar", { skipConfirm: true }).ok === false, "worn 读取异常时去除被 catch");
Object.defineProperty(V, "worn", savedWornProp3);

/* 批量：特殊件确认 / 无 confirm / 取消 */
resetOutfitV();
wear("gen_gold_belt");
window.confirm = function () { return true; };
r = api.outfitBatch("remove", "chastity");
assert(r.removed === 1 && r.failed > 0, "批量去除特殊件只确认一次，金带已去除（组内未穿着项计失败）");
window.confirm = undefined;
wear("gen_gold_belt");
assert(api.outfitBatch("remove", "chastity").ok === false, "批量去除无 confirm 时拒绝");
window.confirm = function () { return false; };
wear("gen_gold_belt");
r = api.outfitBatch("remove", "chastity");
assert(r.ok === false && r.cancelled === true, "批量去除确认取消返回 cancelled");
window.confirm = savedConfirm;

console.log("\n" + (failures ? "FAILED " + failures : "ALL PASS") + " / " + passes);
process.exit(failures ? 1 : 0);
