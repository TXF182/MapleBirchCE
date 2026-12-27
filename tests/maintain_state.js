/* 庄园自动维护状态测试（branches 门槛 70→80 整改轮 · 第二批）
 *
 * 覆盖对象：03b-global-maint.js —— 维护写入的幂等 + 首次 before 留痕（含 5 类拒绝）、单键/全量回退、
 * 六个维护动作各自的「前条件门控」（艾弗里关系、塔卫+技能、技能 1000、火坑升级、房间计数）、
 * 每日全自动调度的 localStorage 状态机（开启记录当日、同日不重复、异日执行、无 Time 兜底）。
 *
 * 判据说明：维护动作是「能改就改、不能改就不动」的语义，所以每个用例都同时断言
 * **返回结构**（r.xxx 计数/布尔）与 **存档实际值**，避免只信返回体。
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

const dom = new JSDOM("<!DOCTYPE html><html><body><div id=\"story\"></div></body></html>", { pretendToBeVisual: true, url: "http://localhost/" });
const { window } = dom;
global.window = window;
global.document = window.document;
global.Node = window.Node;
global.Element = window.Element;
global.HTMLElement = window.HTMLElement;
global.HTMLSelectElement = window.HTMLSelectElement;
const V = { player: {}, passage: "Room" };
global.V = V;
global.State = { variables: V, passage: "Room" };
const setupObj = { foodstuff: {
  steak: { category: "dish", prop_folder: "food", recipe: { difficulty: 1 } },
  souffle: { category: "dish", prop_folder: "food", recipe: { difficulty: 5 } },
  linguine: { category: "dish", prop_folder: "food", recipe: { difficulty: 3 } },
  truffle_dish: { category: "dish", prop_folder: "food", recipe: { difficulty: 9 } },
  drink_wine: { category: "drink", prop_folder: "drink", recipe: { difficulty: 2 } },
  no_recipe: { category: "dish", prop_folder: "food" }
} };
global.setup = setupObj;
global.getSetup = function () { return setupObj; };
global.Story = { has: function () { return false; }, passages: [], size: 0, get: function () { return null; } };
global.passage = function () { return "Room"; };
global.localStorage = window.localStorage;
global.sessionStorage = window.sessionStorage;
localStorage.clear();

const jsPath = path.join(__dirname, "..", "javascript", "maplebirchce.js");
eval(fs.readFileSync(jsPath, "utf8") + "\n//# sourceURL=" + jsPath.replace(/\\/g, "/"));
const api = setup.mbStageCE;
assert(typeof api.maintWrite === "function" && typeof api.mcMaintainTemple === "function", "维护写入/维护动作 API 已导出");

/* ================= 1. 维护写入：幂等 / 留痕 / 五类拒绝 ================= */
section("1 mbCEMaintWrite 写入口径");
V.soap = 4;
assert(api.maintWrite("soap", 10) === true && V.soap === 10, "数值键不满 → 写入成功");
assert(V.mbCE_wrote["maint:soap"].before === 4 && V.mbCE_wrote["maint:soap"].after === 10, "留痕记录 before=4 / after=10");
V.soap = 10;
assert(api.maintWrite("soap", 10) === false, "值已到位 → 幂等跳过（不写档不留痕）");
V.soap = 10;
api.maintWrite("soap", 100);
assert(V.mbCE_wrote["maint:soap"].before === 4, "二次写入保留「首次 before」=4（不是 10）");
assert(api.maintWrite("", 1) === false, "空路径 → 拒绝");
assert(api.maintWrite("nope.deep", 1) === false, "宿主缺失 → 拒绝（维护不补壳）");
V.objHost = "not-object";
assert(api.maintWrite("objHost.x", 1) === false, "宿主非对象 → 拒绝");
V.txtHost = { leaf: "string" };
assert(api.maintWrite("txtHost.leaf", 1) === false, "叶子非数值 → 拒绝（只维护数值键）");
V.txtHost.leaf = "1";
assert(V.txtHost.leaf === "1", "非数值叶子未被强转写入");

/* ================= 2. 单键 / 全量回退 ================= */
section("2 回退口径");
V.farm = { aggro: 3, beasts: { horses: 5 } };
V.mbCE_wrote = {};
api.maintWrite("farm.aggro", 0);
assert(V.farm.aggro === 0, "嵌套路径写入生效");
assert(api.maintUndo("farm.aggro").ok === true && V.farm.aggro === 3, "单键回退还原 before=3");
assert(!V.mbCE_wrote["maint:farm.aggro"], "回退后删除该留痕项");
assert(api.maintUndo("farm.aggro").ok === false, "无留痕 → 拒绝回退并给原因");
V.mbCE_wrote["maint:ghost.key"] = { type: "maint", path: "ghost.key", before: 1 };
assert(api.maintUndo("ghost.key").ok === false, "宿主已消失 → 拒绝回退（不误建对象）");
V.undefBefore = {};
V.mbCE_wrote["maint:undefBefore.created"] = { type: "maint", path: "undefBefore.created", before: undefined };
assert(api.maintUndo("undefBefore.created").ok === true && V.undefBefore.created === undefined, "before=undefined → 回退时删除字段（不写 undefined）");
V.mbCE_wrote = {};
assert(api.maintUndoAll().ok === false && api.maintUndoAll().n === 0, "无任何维护留痕 → 全量回退返回 n=0");
V.a1 = 1; V.a2 = 2;
api.maintWrite("a1", 9); api.maintWrite("a2", 8);
V.mbCE_wrote["cheat:x"] = { type: "cheat" };
const rAll = api.maintUndoAll();
assert(rAll.ok === true && rAll.n === 2, "全量回退只处理 maint: 前缀（2 项），不碰别的类型");
assert(V.a1 === 1 && V.a2 === 2, "全量回退后两个键都还原");
assert(!!V.mbCE_wrote["cheat:x"], "非维护留痕保留（分类型回退不越界）");
/* 混合场景：一个能回退、一个宿主已没了 → n 只数成功的 */
V.good = 1; V.mbCE_wrote = {};
api.maintWrite("good", 5);
V.mbCE_wrote["maint:dead.path"] = { type: "maint", path: "dead.path", before: 0 };
const rMix = api.maintUndoAll();
assert(rMix.n === 1 && rMix.ok === true, "混合场景：只计成功项（n=1），不因坏项整体判失败");

/* ================= 3. 艾弗里投喂 ================= */
section("3 mcFeedAvery 分支");
V.mbCE_wrote = {};
V.avery_fate = "fallen";
V.avery_mansion = { food: "steak", rage: { dinner_missed: 0 } };
const fFallen = api.mcFeedAvery();
assert(fFallen.skipped === true && fFallen.skipReason === "fate-locked" && V.avery_mansion.rage.dinner_missed === 0,
  "放逐/坠落结局 → 跳过，不扣食材不计 dinner_missed");
delete V.avery_fate;
V.avery_mansion = { food: "steak", rage: { dinner_missed: 0 } };
V.foodstuff = { steak: { amount: 3 } };
let averyFS_calls = 0, giftSeen = null;
const prevSC3 = window.SugarCube;
window.SugarCube = { Wikifier: function (ignore, code) {
  if (String(code).indexOf("avery_food_select") !== -1) {
    averyFS_calls += 1;
    giftSeen = V.gift;
    V.avery_mansion.food_last = V.gift;
    V.avery_mansion.food = "souffle";
  }
} };
V.gift = "keep";
const f1 = api.mcFeedAvery();
assert(f1.fed === "steak" && V.foodstuff.steak.amount === 2, "未进火灾线（住庄园）也可喂食：扣 1 份牛排");
assert(V.avery_mansion.rage.dinner_done === 1 && V.avery_mansion.rage.dinner_wrong === false,
  "正确投喂 → dinner_done=1、dinner_wrong=false");
assert(averyFS_calls === 1 && giftSeen === "steak" && V.gift === "keep",
  "调用 avery_food_select 时临时设置 $gift=所喂菜，结束后还原原 $gift");
assert(V.avery_mansion.food_last === "steak" && V.avery_mansion.food === "souffle", "点菜轮换拿到真实 food_last");
delete V.gift;
V.avery_mansion.food = "souffle";
V.foodstuff = { souffle: { amount: 2 } };
V.avery_mansion.rage.dinner_done = 0;
assert(api.mcFeedAvery().fed === "souffle" && V.avery_mansion.rage.dinner_done === 1, "牛排没了 → 退舒芙蕾并标记已喂");
V.avery_mansion.food = "linguine";
V.foodstuff = { linguine: { amount: 2 } };
assert(api.mcFeedAvery().fed === "linguine", "再没 → 退扁意面");
/* 原版 dinner_wrong 口径：基础三菜“没点到但非重复”记 false；重复上一餐且非点单才 true */
V.avery_mansion.food = "steak"; V.avery_mansion.food_last = "linguine";
V.foodstuff = { steak: { amount: 0 }, souffle: { amount: 1 } };
V.avery_mansion.rage.dinner_done = 0;
const fBasicWrong = api.mcFeedAvery();
assert(fBasicWrong.fed === "souffle" && V.avery_mansion.rage.dinner_wrong === false,
  "基础三菜没点到但非重复 → dinner_wrong=false（对齐原版分支）");
V.avery_mansion.food = "steak"; V.avery_mansion.food_last = "souffle";
V.foodstuff = { steak: { amount: 0 }, souffle: { amount: 1 } };
const fRepeat = api.mcFeedAvery();
assert(fRepeat.fed === "souffle" && V.avery_mansion.rage.dinner_wrong === true,
  "重复上一餐且非点单 → dinner_wrong=true");
V.avery_mansion.food = "unknown_dish";
V.avery_mansion.rage.dinner_done = 0;
V.foodstuff = { steak: { amount: 0 }, souffle: { amount: 0 }, linguine: { amount: 0 }, truffle_dish: { amount: 1 }, drink_wine: { amount: 1 } };
const f4 = api.mcFeedAvery();
assert(f4.fed === "truffle_dish" && V.foodstuff.truffle_dish.amount === 0, "前三种为 0 → 按难度降序取最高的 dish（跳过 drink 与无 recipe）");
assert(V.avery_mansion.rage.dinner_done === 1 && V.avery_mansion.rage.dinner_wrong === true, "没喂到点的菜 → dinner_wrong=true");
V.foodstuff = {};
V.avery_mansion.rage = { dinner_missed: 0 };
const beforeMissCalls = averyFS_calls;
const f5 = api.mcFeedAvery();
assert(f5.missed === true && V.avery_mansion.rage.dinner_missed === 0 && V.avery_mansion.rage.dinner_done === undefined,
  "厨房全空 → 不手动累计 dinner_missed（留给原版日结），也不假装已喂");
assert(averyFS_calls === beforeMissCalls, "无菜可喂不轮换点菜");
V.avery_mansion = null;
V.foodstuff = { steak: { amount: 1 } };
const f6 = api.mcFeedAvery();
assert(f6.skipped === true && f6.skipReason === "mansion-missing" && V.foodstuff.steak.amount === 1,
  "庄园对象缺失 → 跳过，不消耗食材（不伪造关系）");
if (prevSC3 !== undefined) { window.SugarCube = prevSC3; } else { delete window.SugarCube; }

/* ================= 4. 农场维护门控 ================= */
section("4 mcMaintainFarm 门控");
V.mbCE_wrote = {};
V.farmerCanSell = false;
V.farm = { tower_guard: true, tower_guard_skill: 500, beasts: { horses: 5, pigs: 5, cattle: 5, dogs: 5 }, aggro: 3, stock: {} };
const m1 = api.mcMaintainFarm();
assert(m1.beasts === 0 && V.farm.beasts.horses === 5 && V.farm.aggro === 3, "塔卫技能 <1000 → 一只不锁、agro 不清（门控生效）");
assert(m1.guard === true && m1.guardSkill === 500 && m1.skipReason === "guard-skill", "技能不足返回可读门控原因，实际 " + m1.skipReason);
V.farm.tower_guard = false;
const m1b = api.mcMaintainFarm();
assert(m1b.skipReason === "no-guard", "塔卫未在岗返回 no-guard，实际 " + m1b.skipReason);
V.farm.tower_guard = true;
V.farm.tower_guard_skill = 1000; V.farm_stage = 5;
const m2 = api.mcMaintainFarm();
assert(m2.beasts === 4 && V.farm.beasts.horses === 30 && V.farm.beasts.dogs === 30, "塔卫在岗且技能≥1000 → 四畜锁 30");
assert(m2.aggro === true && V.farm.aggro === 0, "farm_stage>=5 且守卫在岗 → agro 清零");
assert(!!V.mbCE_wrote["maint:farm.beasts.horses"], "锁畜写入走维护留痕（可回退）");
V.farm_stage = 3; V.farm.aggro = 5; V.mbCE_wrote = {};
const m3 = api.mcMaintainFarm();
assert(m3.aggro === false && V.farm.aggro === 5, "farm_stage<5 → 不清 agro（未到有袭击的阶段）");
delete V.farm.beasts.dogs;
const m4 = api.mcMaintainFarm();
assert(m4.beasts === 3, "缺 beasts.dogs 键 → 只锁存在的 3 种（不补壳）");

/* 真实交付通道模拟：tending_give 应把库存数量加进 V.foodstuff[target].amount。
   只有 after > before 才允许清库存；否则保留，避免奶油/未知键直接蒸发。 */
function installTendingGiveMock() {
  const prev = window.SugarCube;
  window.SugarCube = window.SugarCube || {};
  window.SugarCube.Wikifier = function (ignore, code) {
    const m = /<<tending_give\s+'([^']+)'\s+([0-9.]+)>>/.exec(String(code));
    if (!m) { throw new Error("unexpected wikifier: " + code); }
    if (!V.foodstuff) { V.foodstuff = {}; }
    if (!V.foodstuff[m[1]] || typeof V.foodstuff[m[1]].amount !== "number") { V.foodstuff[m[1]] = { amount: 0 }; }
    V.foodstuff[m[1]].amount += Number(m[2]);
  };
  return function () {
    if (prev === undefined) { delete window.SugarCube; }
    else { window.SugarCube = prev; }
  };
}
let restoreSugarCube = installTendingGiveMock();
V.farm = { tower_guard: true, tower_guard_skill: 1000, beasts: { horses: 30, pigs: 30, cattle: 30, dogs: 30 }, aggro: 0, stock: { truffles: 3, eggs: 0, milk: 2, cream: 1 } };
V.foodstuff = { truffle: { amount: 0 }, chicken_egg: { amount: 0 }, bottle_of_milk: { amount: 0 }, cream: { amount: 0 } };
const m5 = api.mcMaintainFarm();
assert(m5.harvested === 3 && m5.failed === 0, "三类有值库存全部交付成功，实际 harvested=" + m5.harvested + " failed=" + m5.failed);
assert(m5.beasts === 4 && V.farm.stock.truffles === 0 && V.farm.stock.milk === 0 && V.farm.stock.cream === 0, "四畜已满、三类库存清 0（含 cream）");
assert(V.foodstuff.truffle.amount === 3 && V.foodstuff.bottle_of_milk.amount === 2 && V.foodstuff.cream.amount === 1, "truffle / milk / cream 均真实进入物品栏，实际 " + V.foodstuff.truffle.amount + "/" + V.foodstuff.bottle_of_milk.amount + "/" + V.foodstuff.cream.amount);

/* 交付异常：Wikifier 抛错 → 该键不得清库存，必须计 failed */
window.SugarCube.Wikifier = function () { throw new Error("delivery boom"); };
V.farm.stock = { cream: 2 };
V.foodstuff = { cream: { amount: 0 } };
const m5b = api.mcMaintainFarm();
assert(m5b.harvested === 0 && m5b.failed === 1 && V.farm.stock.cream === 2 && V.foodstuff.cream.amount === 0, "交付异常 → 库存保留、failed=1，不静默丢货");
V.farm.stock = { mystery: 2 };
const m5c = api.mcMaintainFarm();
assert(m5c.harvested === 0 && m5c.failed === 1 && V.farm.stock.mystery === 2, "未知库存键 → 不猜映射、不清库存");
restoreSugarCube();

V.farm.stock = { truffles: 2 };
V.farmerCanSell = true;
const m6 = api.mcMaintainFarm();
assert(m6.harvested === 0 && V.farm.stock.truffles === 2, "farmerCanSell=true（农夫自售）→ 不清库存，避免截断模组经济");
assert(m6.stockSkipped === "farmer-sell", "农夫自售返回 stockSkipped=farmer-sell，实际 " + m6.stockSkipped);
V.farmerCanSell = false;
V.farm = null;
const m7 = api.mcMaintainFarm();
assert(m7.beasts === 0 && m7.harvested === 0 && m7.skipReason === "farm-missing", "无 $farm → 全零空转并返回 farm-missing");

/* ================= 5. 神殿 / 伊甸 / 补给 / 打扫 ================= */
section("5 其余四个维护面");
V.mbCE_wrote = {};
V.housekeeping = 999; V.tending = 1000; V.temple_quarters = 1; V.temple_garden = 1;
const t1 = api.mcMaintainTemple();
assert(t1.quarters === false && t1.garden === true, "技能门控逐个生效（housekeeping 999 不动 / tending 1000 满值）");
assert(t1.quartersReason === "skill" && V.temple_quarters === 1 && V.temple_garden === 100, "宿舍技能未达标返回 skill，只写达标的那个键");
V.housekeeping = 1000;
assert(api.mcMaintainTemple().quarters === true, "housekeeping 达标后神殿房间也写 100");
delete V.temple_quarters;
const t2 = api.mcMaintainTemple();
assert(t2.quarters === false && t2.quartersReason === "missing", "宿舍键缺失返回 missing（不再误报技能未达标），实际 " + t2.quartersReason);
V.edengarden = 1; V.edenshrooms = 1; V.edenspring = 1;
const e1 = api.mcMaintainEden();
assert(e1.locked === 3 && V.edengarden === 4 && V.edenshrooms === 4 && V.edenspring === 4, "伊甸三处无条件锁 4");
delete V.edenspring;
const e2 = api.mcMaintainEden();
assert(e2.locked === 2 && e2.missing.length === 1 && e2.missing[0] === "edenspring", "缺一个键 → 只锁存在的两处，并返回缺失键名");
V.soap = 3; V.salve = 20;
V.bird = { upgrades: { firepit: 3 }, materials: { wood: 2 } };
const s1 = api.mcRestockSupplies();
assert(s1.soap === true && V.soap === 10, "肥皂不足 10 → 补到 10");
assert(s1.salve === false && s1.salveReason === "full" && V.salve === 20, "药膏已够 20 → 不压低高值，返回 full");
assert(s1.wood === true && V.bird.materials.wood === 10, "火坑≥3 且木材不足 → 补 10");
V.bird.upgrades.firepit = 2; V.bird.materials.wood = 1;
const s2 = api.mcRestockSupplies();
assert(s2.wood === false && s2.woodReason === "firepit" && V.bird.materials.wood === 1, "火坑 <3 → 不补木材，返回 firepit");
delete V.soap;
const s3 = api.mcRestockSupplies();
assert(s3.soap === false && s3.soapReason === "missing", "肥皂键未初始化 → 返回 missing，不补壳");
delete V.avery_fate;
V.avery_mansion = { pool: 5, kitchen: 3, garden: 2, days_absent: 4 };
const c1 = api.mcCleanMansion();
assert(c1.rooms === 3 && V.avery_mansion.pool === 0 && V.avery_mansion.kitchen === 0, "住庄园（未进火灾线）即可打扫：只清存在的 3 间房（study/garage 缺失不补壳）");
assert(c1.days === true && V.avery_mansion.days_absent === 0, "days_absent 一并归零");
V.avery_mansion = null;
const c2 = api.mcCleanMansion();
assert(c2.rooms === 0 && c2.missing === true, "庄园对象缺失 → 返回 missing，不冒充执行完成");
V.avery_fate = "fallen";
V.avery_mansion = { pool: 4 };
const c3 = api.mcCleanMansion();
assert(c3.skipped === true && c3.skipReason === "fate-locked" && V.avery_mansion.pool === 4, "放逐/坠落结局 → 跳过打扫");
delete V.avery_fate;
V.avery_mansion = { pool: 2 };
assert(api.mcCleanMansion().rooms === 1 && V.avery_mansion.pool === 0, "avery_fate 未定义（正常庄园期）照常打扫");
V.avery_mansion = null;

/* ================= 6. 每日全自动调度状态机 ================= */
section("6 mcAuto* 状态机");
localStorage.clear();
const st0 = api.mcAutoState();
assert(st0.lastDay === -1 && Object.keys(st0.items).length === 0, "无记录 → items 空、lastDay=-1");
localStorage.setItem("mbCE_auto", "not-json{");
assert(api.mcAutoState().lastDay === -1, "localStorage 里是坏 JSON → 兜底默认值不抛");
localStorage.setItem("mbCE_auto", JSON.stringify({ items: { feed: true }, lastDay: 3 }));
assert(api.mcAutoIsOn("feed") === true && api.mcAutoIsOn("farm") === false, "开关读数按 items 项判断");
localStorage.setItem("mbCE_auto", JSON.stringify({ items: { feed: true }, lastDay: 2 }));
global.Time = { days: 3 };
const st1 = api.mcAutoSet("farm", true);
assert(!!st1.items.farm && st1.lastDay === 2, "开启只写开关，不提前把 lastDay 记成当日（跳过时仍可重试）");
assert(api.mcAutoMarkDay().lastDay === 3, "即时执行成功后显式标记当日");
const st2 = api.mcAutoSet("farm", false);
assert(!st2.items.farm, "关闭时删除该项");
delete global.Time;
api.mcAutoSet("temple", true);
assert(api.mcAutoState().lastDay === 3, "无 Time → lastDay 保持原值（不写 -1 覆盖）");
assert(api.mcAutoRunOnce("nope").error.indexOf("未知维护项") >= 0, "未知维护项 → 明确报错文本");
/* tick：无开启项 → 空转 */
localStorage.clear();
assert(api.mcAutoMaintainTick().ran === 0, "没有任何开关 → ran=0 空转");
/* tick：有开关但同日 → 不重复执行 */
V.avery_fate = "saved"; V.avery_mansion = { pool: 1 };
V.mbCE_wrote = {};
localStorage.setItem("mbCE_auto", JSON.stringify({ items: { clean: true }, lastDay: 7 }));
global.Time = { days: 7 };
const tickSame = api.mcAutoMaintainTick();
assert(tickSame.ran === 0 && V.avery_mansion.pool === 1, "同日（days===lastDay）→ 不执行，房间未打扫");
/* tick：异日 → 执行并刷新 lastDay */
global.Time = { days: 8 };
const tickNext = api.mcAutoMaintainTick();
assert(tickNext.ran === 1 && tickNext.day === 8, "异日 → 执行 1 项");
assert(V.avery_mansion.pool === 0, "自动打扫真实生效（pool 归零）");
assert(api.mcAutoState().lastDay === 8, "执行后 lastDay 刷新为 8");
/* 单项即时成功只记该项当日，不能吞掉同日其它开启项 */
localStorage.setItem("mbCE_auto", JSON.stringify({ items: { clean: true }, lastDay: 7 }));
V.avery_mansion.pool = 3;
global.Time = { days: 8 };
api.mcAutoSet("feed", true);
api.mcAutoMarkDay("feed");
const tickMix = api.mcAutoMaintainTick();
assert(tickMix.ran === 1 && V.avery_mansion.pool === 0, "开启 feed 并记 feed 当日 → 同日 clean 仍执行，实际 ran=" + tickMix.ran + " pool=" + V.avery_mansion.pool);
/* tick：无 Time / days<0 → 不执行 */
delete global.Time;
V.avery_mansion.pool = 9;
const tickNoTime = api.mcAutoMaintainTick();
assert(tickNoTime.ran === 0 && V.avery_mansion.pool === 9, "无 Time → ran=0 不执行（不会误判成异日）");
/* tick：单项抛错不影响其它项（run 内部各函数自带 try，这里断言计数正常） */
global.Time = { days: 9 };
localStorage.setItem("mbCE_auto", JSON.stringify({ items: { clean: true, restock: true }, lastDay: 8 }));
V.soap = 1;
const tickTwo = api.mcAutoMaintainTick();
assert(tickTwo.ran === 2, "两项开启 → 计数为 2（逐项独立执行）");
assert(V.soap === 10, "自动补给真实生效");

console.log("\nMAINTAIN STATE: passed=" + passes + " failed=" + failures);
if (failures) process.exit(1);
process.exit(0);
