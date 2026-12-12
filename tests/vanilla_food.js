/* 原版食物库存 / 鱼获直写（07p-vanilla-food.js）测试 — 2026-11-22 社区需求轮
 *
 * 覆盖七组：
 *   1. 数据识别（键集 / 12 鱼 / 统计口径）
 *   2. 单键写入（对象不存在时补 {amount:0} / dish 补 knows_recipe:false / 留痕 before）
 *   3. 参数拒收（非数 / 越界 / 未知键）
 *   4. 批量写入（12 鱼 / 全食材，各只留一条留痕）
 *   5. 回退（vcore → ExtUndo → EconUndo → MB_CE_ECON_UNDO["food"] 全链）
 *   6. UI 渲染 + 宿主缺失拒绝
 *   7. 一键 999 / 分类 / 配方独立解锁
 *
 * 原版事实来源：DoL 0.5.12.13 单文件 HTML 实证（setup.foodstuff / V.foodstuff[*].amount）。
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

const dom = new JSDOM("<!DOCTYPE html><html><body><div id=\"story\"></div></body></html>", { pretendToBeVisual: true, url: "http://localhost/" });
const { window } = dom;
global.window = window;
global.document = window.document;
global.Node = window.Node;
global.Element = window.Element;
global.HTMLElement = window.HTMLElement;
window.matchMedia = function (q) {
  return {
    matches: false, media: q, onchange: null,
    addListener: function () {}, removeListener: function () {},
    addEventListener: function () {}, removeEventListener: function () {},
    dispatchEvent: function () { return false; }
  };
};

/* ---------- 原版数据集（照 HTML 实测结构裁剪：12 鱼 category=seafood + 代表食材 + 1 道料理） ---------- */
const FISH_KEYS = ["haddock", "salmon", "trout", "herring", "whiting", "mackerel", "flounder", "bass", "roach", "perch", "chub", "grayling"];
const FOODSTUFF = {};
FISH_KEYS.forEach(function (k, i) {
  FOODSTUFF[k] = { index: 73 + i, name: k, singular: k, plural: k, icon: k + ".png", category: "seafood", shop: { sell_price: 600 } };
});
FOODSTUFF.truffle = { index: 25, name: "truffle", singular: "truffle", plural: "truffles", icon: "truffle.png", category: "mushroom", shop: { sell_price: 800 } };
FOODSTUFF.bottle_of_milk = { index: 26, name: "bottle of milk", singular: "bottle of milk", plural: "bottles of milk", category: "produce", shop: { sell_price: 100 } };
FOODSTUFF.chicken_egg = { index: 27, name: "chicken egg", category: "produce", shop: { sell_price: 40 } };
FOODSTUFF.red_rose = { index: 0, name: "red rose", category: "flower", shop: { sell_price: 350 } };
FOODSTUFF.honeyed_pork = { index: 74, name: "honeyed pork", category: "dish", recipe: { recipe_name: "honeyed pork", difficulty: 2 } };
FOODSTUFF.potato = { index: 30, name: "potato", category: "vegetable" };
FOODSTUFF.apple = { index: 31, name: "apple", category: "fruit" };
FOODSTUFF.flour = { index: 41, name: "flour", category: "ingredient", recipe: { recipe_name: "flour", difficulty: 1 } };
FOODSTUFF.bacon = { index: 42, name: "bacon", category: "meat" };
FOODSTUFF.bread = { index: 40, name: "bread", category: "dish", recipe: { recipe_name: "bread", difficulty: 1 } };

const V = { player: {}, passage: "Room", mbCE_wrote: {}, mbCE_queue: [], foodstuff: {}, fishing: { record: {} } };
global.V = V;
global.State = { variables: V, passage: "Room" };
global.setup = {
  foodstuff: FOODSTUFF,
  fishing: { lootTables: { fish: FISH_KEYS.reduce(function (o, k) { o[k] = { maxSize: 50 }; return o; }, {}) } }
};
global.Story = { has: function () { return false; }, passages: [], size: 0, get: function () { return null; } };
global.passage = function () { return "Room"; };
global.localStorage = window.localStorage;
global.sessionStorage = window.sessionStorage;
window.maplebirch = { get: function () { return null; }, npc: {} };
window.modUtils = { getMod: function () { return null; } };

const jsPath = path.join(__dirname, "..", "javascript", "maplebirchce.js");
if (!fs.existsSync(jsPath)) { console.error("FAIL: 缺构建产物 " + jsPath); process.exit(1); }
const SOURCE = fs.readFileSync(jsPath, "utf8");
try {
  eval(SOURCE + "\n//# sourceURL=" + jsPath.replace(/\\/g, "/"));
} catch (e) {
  console.error("FAIL: 产物 eval 抛错 " + e.message);
  process.exit(1);
}
const api = setup.mbStageCE;
if (!api) { console.error("FAIL: setup.mbStageCE 未挂载"); process.exit(1); }

function guard(name, fn) {
  if (typeof api[name] !== "function") { assert(false, "缺少导出 " + name + "（实现未接线）"); return null; }
  return fn();
}

try {
  assert(true, "0.1 产物已加载，setup.mbStageCE 可用");

  section("1. 数据识别");
  const keys = guard("vanillaFoodKeys", function () { return api.vanillaFoodKeys(); });
  assert(keys && keys.length === 22, "1.1 键集与 setup.foodstuff 一致（12 鱼 + 10 项其他 = 22）");
  const fishKeys = guard("vanillaFoodFishKeys", function () { return api.vanillaFoodFishKeys(); });
  assert(fishKeys && fishKeys.length === 12, "1.2 鱼键识别恰 12 项（category=seafood）");
  const st0 = guard("vanillaFoodStats", function () { return api.vanillaFoodStats(); });
  assert(st0 && st0.fishAll === 12 && st0.keys === 22, "1.3 统计：fishAll=12 / keys=22");
  assert(st0 && st0.fishTotal === 0 && st0.otherTotal === 0 && st0.fishKeys === 0, "1.4 空库存统计全 0");

  section("2. 单键写入");
  V.foodstuff.haddock = { amount: 3 };
  const r1 = guard("vanillaFoodSet", function () { return api.vanillaFoodSet("haddock", "10"); });
  assert(r1 && r1.ok, "2.1 写入 haddock=10 成功");
  assert(V.foodstuff.haddock.amount === 10, "2.2 值落到 V.foodstuff.haddock.amount");
  const tr1 = V.mbCE_wrote["vcore:food-haddock"];
  assert(!!tr1 && tr1.type === "vcore" && tr1.before.kind === "food", "2.3 留痕 type=vcore / kind=food");
  assert(tr1 && tr1.before.amounts.haddock === 3 && tr1.before.exists.haddock === true, "2.4 before 记首次写入前值（3，且对象原本存在）");
  /* 第二次写不覆盖 before（首次快照语义） */
  api.vanillaFoodSet("haddock", "99");
  assert(V.mbCE_wrote["vcore:food-haddock"].before.amounts.haddock === 3, "2.5 二次写入保留首次 before=3");

  /* 对象不存在 → 补 {amount:0}；dish 补 knows_recipe:false */
  const r2 = api.vanillaFoodSet("salmon", "7");
  assert(r2 && r2.ok && V.foodstuff.salmon.amount === 7, "2.6 缺对象自动补 amount=7");
  assert(V.mbCE_wrote["vcore:food-salmon"].before.exists.salmon === false, "2.7 补对象的 before.exists=false");
  const r3 = api.vanillaFoodSet("honeyed_pork", "2");
  assert(r3 && r3.ok && V.foodstuff.honeyed_pork.knows_recipe === false, "2.8 料理类补 knows_recipe=false");
  assert(V.foodstuff.truffle === undefined, "2.9 未写入的键不被顺手创建");

  section("3. 参数拒收");
  const r4 = api.vanillaFoodSet("trout", "abc");
  assert(!r4.ok && V.foodstuff.trout === undefined, "3.1 非数拒收（trout 未创建）");
  const r5 = api.vanillaFoodSet("trout", "-5");
  assert(!r5.ok, "3.2 负数拒收");
  const r6 = api.vanillaFoodSet("trout", "1000000");
  assert(!r6.ok, "3.3 超 999999 拒收");
  const r7 = api.vanillaFoodSet("grape", "5");
  assert(!r7.ok, "3.4 未知键拒收（不在 setup.foodstuff）");

  section("4. 批量写入");
  const before = { haddock: V.foodstuff.haddock.amount, salmon: V.foodstuff.salmon.amount };
  const r8 = guard("vanillaFoodAddFish", function () { return api.vanillaFoodAddFish(10); });
  assert(r8 && r8.ok, "4.1 鱼获 +10 成功");
  assert(V.foodstuff.haddock.amount === before.haddock + 10, "4.2 haddock 基于现值累加");
  assert(V.foodstuff.salmon.amount === before.salmon + 10, "4.3 salmon 基于现值累加");
  assert(FISH_KEYS.every(function (k) { return V.foodstuff[k].amount >= 10; }), "4.4 12 鱼全部有值");
  assert(!!V.mbCE_wrote["vcore:food-fish"], "4.5 批量只留一条 food-fish 留痕");
  const r9 = api.vanillaFoodAddAll(50);
  assert(r9 && r9.ok && !!V.mbCE_wrote["vcore:food-all"], "4.6 全食材 +50 且一条 food-all 留痕");
  assert(V.foodstuff.truffle.amount === 50 && V.foodstuff.red_rose.amount === 50, "4.7 非鱼食材同样写到位");

  section("5. 回退（vcore → ExtUndo → EconUndo → food）");
  const fishBefore = V.mbCE_wrote["vcore:food-fish"].before;
  const ru = guard("vanillaFoodUndo", function () { return api.vanillaFoodUndo("food-fish"); });
  assert(ru && ru.ok, "5.1 回退 food-fish 成功");
  assert(FISH_KEYS.every(function (k) {
    if (fishBefore.exists && fishBefore.exists[k]) { return V.foodstuff[k] && V.foodstuff[k].amount === fishBefore.amounts[k]; }
    return V.foodstuff[k] === undefined || V.foodstuff[k].amount === 0;
  }), "5.2 12 鱼逐键还原到首次写入前");
  assert(!V.mbCE_wrote["vcore:food-fish"], "5.3 回退后留痕删除");
  const ru2 = api.vanillaFoodUndo("food-haddock");
  assert(ru2 && ru2.ok && V.foodstuff.haddock.amount === 3, "5.4 单键回退还原为 3（首次 before）");

  section("6. UI 与宿主缺失");
  const pane = document.createElement("div");
  document.body.appendChild(pane);
  const rr = guard("renderVanillaFood", function () { api.renderVanillaFood(pane); return true; });
  if (rr) {
    const txt = pane.textContent;
    assert(txt.indexOf("食物与鱼获") !== -1, "6.1 区块标题渲染");
    assert(txt.indexOf("有库存鱼种") !== -1 && txt.indexOf("已解锁鱼种") === -1,
      "6.1b 鱼种统计按「有库存」口径命名，不把库存量冒充已解锁");
    assert(pane.querySelectorAll("button").length >= 3, "6.2 至少 3 个动作按钮");
    assert(txt.indexOf("1000000") === -1 && txt.indexOf("上限") !== -1, "6.3 说明里点明原版无数量上限");
    assert(txt.indexOf("全部食物设为 999") !== -1, "6.3b 提供全部食物一键设为 999");
    assert(txt.indexOf("全部食材") !== -1 && txt.indexOf("全部料理") !== -1, "6.3c 提供食材/料理/花卉分类快捷");
    assert(txt.indexOf("解锁全部料理配方") !== -1, "6.3d 配方解锁是独立按钮");
    assert(txt.indexOf("苹果") !== -1 && txt.indexOf("土豆") !== -1, "6.3f 食物名走内置中文词表（苹果 / 土豆）");
    assert(pane.querySelectorAll("button").length >= 12, "6.3e 批量/分类/配方按钮已铺开");
  }
  const savedSetup = global.setup;
  global.setup = {};
  try {
    const emptyKeys = api.vanillaFoodKeys();
    assert(Array.isArray(emptyKeys) && emptyKeys.length === 0, "6.4 宿主缺失时键集为空（不凭空造数据）");
    const rEmpty = api.vanillaFoodSet("haddock", "5");
    assert(!rEmpty.ok, "6.5 宿主缺失时写入拒绝");
    const pane2 = document.createElement("div");
    api.renderVanillaFood(pane2);
    assert(pane2.textContent.indexOf("未检测到") !== -1, "6.6 宿主缺失时渲染出拒绝提示");
  } finally {
    global.setup = savedSetup;
  }

  section("7. 一键 999 / 分类 / 配方独立解锁");
  const cats = guard("vanillaFoodCategories", function () { return api.vanillaFoodCategories(); });
  assert(Array.isArray(cats) && cats.length >= 8, "7.1 分类清单覆盖蔬菜/水果/料理等至少 8 类");
  const gIngredient = guard("vanillaFoodGroupKeys", function () { return api.vanillaFoodGroupKeys("ingredient"); });
  assert(gIngredient && gIngredient.length === 19, "7.2 全部食材=19（海鲜12+蘑菇1+产物2+蔬菜1+水果1+原料1+肉类1）");
  const gDish = api.vanillaFoodGroupKeys("dish");
  const gFlower = api.vanillaFoodGroupKeys("flower");
  const gAll = api.vanillaFoodGroupKeys("all");
  assert(gDish && gDish.length === 2, "7.3 全部料理=2（fixture）");
  assert(gFlower && gFlower.length === 1, "7.4 全部花卉=1（fixture）");
  assert(gAll && gAll.length === 22, "7.5 全部食物=22（fixture）");

  const rSetAll = guard("vanillaFoodSetAll", function () { return api.vanillaFoodSetAll("999"); });
  assert(rSetAll && rSetAll.ok, "7.6 全部食物一键设为 999 成功");
  assert(V.foodstuff.honeyed_pork.amount === 999 && V.foodstuff.potato.amount === 999, "7.7 料理与食材都落到 999");
  assert(V.foodstuff.honeyed_pork.knows_recipe === false, "7.8 一键给成品不自动解锁料理配方");
  assert(!!V.mbCE_wrote["vcore:food-all-set"], "7.9 全部食物只留一条 food-all-set 留痕");

  const rGroup = guard("vanillaFoodSetGroup", function () { return api.vanillaFoodSetGroup("dish", "500"); });
  assert(rGroup && rGroup.ok && V.foodstuff.bread.amount === 500, "7.10 全部料理设为 500 成功");
  assert(V.foodstuff.potato.amount === 999, "7.11 全部料理不误改食材");
  assert(!!V.mbCE_wrote["vcore:food-group-dish"], "7.12 料理分类只留一条 food-group-dish 留痕");

  const recipeKeys = guard("vanillaFoodRecipeKeys", function () { return api.vanillaFoodRecipeKeys(); });
  assert(recipeKeys && recipeKeys.length === 3, "7.13 配方键=3（honeyed_pork/flour/bread）");
  const rUnlock = guard("vanillaFoodUnlockRecipes", function () { return api.vanillaFoodUnlockRecipes(); });
  assert(rUnlock && rUnlock.ok, "7.14 解锁全部料理配方成功");
  assert(recipeKeys.every(function (k) { return V.foodstuff[k] && V.foodstuff[k].knows_recipe === true; }), "7.15 全部配方 knows_recipe=true");
  assert(V.foodstuff.bread.amount === 500, "7.16 解锁配方不改库存数量");
  assert(!!V.mbCE_wrote["vcore:food-recipes"], "7.17 配方解锁单独一条 food-recipes 留痕");

  const ru3 = api.vanillaFoodUndo("food-recipes");
  assert(ru3 && ru3.ok, "7.18 配方解锁可回退");
  assert(recipeKeys.every(function (k) { return V.foodstuff[k] && V.foodstuff[k].knows_recipe === false; }), "7.19 回退后配方恢复未解锁");
  assert(V.foodstuff.bread.amount === 500, "7.20 配方回退不误改库存数量");

  const badAll = api.vanillaFoodSetAll("1000000");
  assert(!badAll.ok, "7.21 一键 999 越界拒收");
  const badGroup = api.vanillaFoodSetGroup("bogus", "999");
  assert(!badGroup.ok, "7.22 未知分类拒收");

  section("8. 分类直写 / 配方快照边界 / UI 动作");
  const rCat = guard("vanillaFoodSetCategory", function () { return api.vanillaFoodSetCategory("vegetable", "777"); });
  assert(rCat && rCat.ok && V.foodstuff.potato.amount === 777, "8.1 蔬菜分类直写 777 成功");
  assert(!!V.mbCE_wrote["vcore:food-cat-vegetable"], "8.2 分类直写留一条 food-cat-vegetable");
  assert(!api.vanillaFoodSetCategory("nope", "777").ok, "8.3 未知分类拒收");
  assert(!api.vanillaFoodSetGroup("dish", "x").ok, "8.4 分类数量非数拒收");

  /* 配方快照边界：一项不存在、一项原本没有 knows_recipe 字段 */
  delete V.foodstuff.flour;
  delete V.foodstuff.bread.knows_recipe;
  const rUnlock2 = api.vanillaFoodUnlockRecipes();
  assert(rUnlock2 && rUnlock2.ok && V.foodstuff.flour && V.foodstuff.flour.knows_recipe === true,
    "8.5 缺对象的配方会被补建并解锁");
  assert(V.mbCE_wrote["vcore:food-recipes"].before.recipes.flour.exists === false,
    "8.6 配方快照记录 exists=false");
  assert(V.mbCE_wrote["vcore:food-recipes"].before.recipes.bread.hasKnows === false,
    "8.7 配方快照记录原对象没有 knows_recipe 字段");
  const ru4 = api.vanillaFoodUndo("food-recipes");
  assert(ru4 && ru4.ok && V.foodstuff.flour === undefined, "8.8 配方回退删除原本不存在的对象");
  assert(!Object.prototype.hasOwnProperty.call(V.foodstuff.bread, "knows_recipe"),
    "8.9 配方回退恢复原对象没有 knows_recipe 字段的形态");

  const savedSetup7 = global.setup;
  global.setup = {};
  try {
    assert(!api.vanillaFoodSetAll("999").ok, "8.10 宿主无食物时一键写入拒绝");
    assert(!api.vanillaFoodUnlockRecipes().ok, "8.11 宿主无食物时配方解锁拒绝");
  } finally {
    global.setup = savedSetup7;
  }

  const pane2 = document.createElement("div");
  document.body.appendChild(pane2);
  api.renderVanillaFood(pane2);
  const catBtn = Array.prototype.slice.call(pane2.querySelectorAll("button")).filter(function (b) {
    return b.textContent.indexOf("蔬菜") !== -1;
  })[0];
  assert(!!catBtn, "8.12 分类快捷渲染出蔬菜按钮");
  if (catBtn) {
    catBtn.click();
    assert(V.foodstuff.potato.amount === 999, "8.13 点蔬菜分类按钮写到 999");
    assert(!!V.mbCE_wrote["vcore:food-cat-vegetable"], "8.14 点击分类按钮留下 food-cat-vegetable");
  }
  const recBtn = Array.prototype.slice.call(pane2.querySelectorAll("button")).filter(function (b) {
    return b.textContent.indexOf("解锁全部料理配方") !== -1;
  })[0];
  assert(!!recBtn, "8.15 配方独立按钮可点击");
  if (recBtn) {
    recBtn.click();
    assert(recipeKeys.every(function (k) { return V.foodstuff[k] && V.foodstuff[k].knows_recipe === true; }),
      "8.16 点配方按钮后全部配方解锁");
  }

  section("9. 批量按钮逐个点击");
  const pane3 = document.createElement("div");
  document.body.appendChild(pane3);
  api.renderVanillaFood(pane3);
  function clickFoodBtn(label) {
    const b = Array.prototype.slice.call(pane3.querySelectorAll("button")).filter(function (x) {
      return x.textContent.indexOf(label) !== -1;
    })[0];
    if (!b) { return false; }
    b.click();
    return true;
  }
  ["全部食物设为 999", "全部食材设为 999", "全部料理设为 999", "全部花卉设为 999",
    "鱼获 +100", "鱼获 +10", "全部食物 +50", "蔬菜 ×", "解锁全部料理配方",
    "设为该数量", "+99", "归零"].forEach(function (label) {
    assert(clickFoodBtn(label), "9.1 找到并点击「" + label + "」");
  });
  assert(V.foodstuff.potato.amount === 0 || V.foodstuff.potato.amount === 999,
    "9.2 批量按钮点击后库存数量仍为合法值");
} catch (e) {
  failures++; console.error("FAIL: 未捕获异常 " + (e && e.stack ? e.stack : e));
}

console.log("\n" + (failures ? "FAILED " : "OK ") + passes + " passed, " + failures + " failed");
process.exit(failures ? 1 : 0);
