/* 写入留痕闭环（v2.3.4）：阶段数值 / 剧情解锁 / 特质获取 / 武器文案
 * 目标：所有面板写值都能在回退中心看到并还原；失败文案不再以「已获得」开头。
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

const dom = new JSDOM("<!DOCTYPE html><html><body></body></html>", { pretendToBeVisual: true, url: "http://localhost/" });
const { window } = dom;
global.window = window;
global.document = window.document;
global.Node = window.Node;
global.Element = window.Element;
global.HTMLElement = window.HTMLElement;
global.HTMLSelectElement = window.HTMLSelectElement;

const V = {
  player: {}, mbCE_wrote: {},
  NPCName: [{ nam: "Robin", love: 10, lust: 0, dom: 0, obedience: 0, trust: 0, wary: 0, jealous: 0 }],
  scenePassages: [], backgroundTraits: [],
  prof: { spray: 0, baton: 0, whip: 0, net: 0, pickaxe: 0 },
  spraymax: 0, spray: 0, gate: 0
};
global.V = V;
global.State = { variables: V, passage: "Room" };
global.setup = {};
global.Story = { has: function () { return false; }, passages: [], size: 0, get: function () { return null; } };
global.passage = function () { return "Room"; };
global.localStorage = window.localStorage;
window.maplebirch = { npc: {}, temporary: {} };

const jsPath = path.join(__dirname, "..", "javascript", "maplebirchce.js");
eval(fs.readFileSync(jsPath, "utf8") + "\n//# sourceURL=" + jsPath.replace(/\\/g, "/"));
const api = setup.mbStageCE;

function undoKeyOf(pathName) {
  const list = api.undoList() || [];
  for (const it of list) {
    if (it && ((it.key && it.key.indexOf(pathName) !== -1) || (it.path && it.path.indexOf(pathName) !== -1))) { return it.key; }
  }
  return "";
}

/* ================= 1. 剧情解锁：scenePassages 走留痕 ================= */
section("1 剧情解锁留痕");
const beforeArr = V.scenePassages.slice();
const rScene = api.completeScene({ key: "TestScene", name: "测试场景", passages: ["a", "b"], unlockedExpr: 'scenePassages.includes("a")' });
assert(rScene.ok === true, "一键完成返回 ok");
assert(V.scenePassages.indexOf("a") !== -1 && V.scenePassages.indexOf("b") !== -1, "scenePassages 写入 a/b");
const kScene = undoKeyOf("scenePassages");
assert(!!kScene, "回退中心出现 scenePassages 留痕");
if (kScene) {
  const ru = api.undoOne(kScene);
  assert(ru.ok === true, "scenePassages 可回退");
  assert(V.scenePassages.length === beforeArr.length && V.scenePassages.indexOf("a") === -1, "回退后恢复写入前数组");
}

/* ================= 2. 阶段数值：+10 / 一键补齐 走留痕 ================= */
section("2 阶段数值留痕");
const npc = V.NPCName[0];
const rStage = api.stageStatWrite("Robin", npc, { key: "love", min: 0, max: 100 }, 40);
assert(rStage && rStage.ok === true, "阶段写值返回 ok");
assert(npc.love === 40, "阶段写值生效（10 → 40）");
const kStage = undoKeyOf("NPCName.0.love");
assert(!!kStage, "回退中心出现阶段数值留痕");
if (kStage) {
  const ru2 = api.undoOne(kStage);
  assert(ru2.ok === true, "阶段数值可回退");
  assert(npc.love === 10, "回退后恢复 10");
}

/* ================= 3. 特质获取：条件变量走留痕 ================= */
section("3 特质获取留痕");
const rTrait = api.grantTrait({ cat: "feats", name: "GateTrait", has: "$gate gte 5" }, V, {});
assert(V.gate === 5, "特质条件写入 gate=5");
const kTrait = undoKeyOf("gate");
assert(!!kTrait, "回退中心出现特质条件留痕");
if (kTrait) {
  const ru3 = api.undoOne(kTrait);
  assert(ru3.ok === true, "特质条件可回退");
  assert(V.gate === 0, "回退后 gate 恢复 0");
}
void rTrait;

/* ================= 4. 武器文案：失败不以「已获得」开头 ================= */
section("4 武器获得文案");
const rW1 = api.grantWeapon("prof.baton");
assert(rW1.ok === true && V.prof.baton === 100, "正常路径获得短棍");
assert(rW1.message.indexOf("已获得「短棍」") === 0, "成功文案以「已获得」开头");
V.prof.baton = 0;
V.mbCE_pure = 1;
const rW2 = api.grantWeapon("prof.baton");
assert(rW2.ok === false, "纯净模式阻挡写入");
assert(rW2.message.indexOf("已获得") !== 0, "失败文案不以「已获得」开头");
assert(rW2.message.indexOf("未完成") !== -1 || rW2.message.indexOf("失败") !== -1, "失败文案明确说明未完成");
V.mbCE_pure = 0;

/* ================= 5. 原版恋爱：回退连带还原快照 ================= */
section("5 原版恋爱回退快照");
V.NPCName.push({ nam: "Gwylan", love: 0, dom: 0, lust: 0 });
V.gwylanSeen = [];
V.gwylan = { stage: 0 };
V.weekly = { gwylanNoHeat: true };
const rVan = api.completeVanillaStage("Gwylan", "partners");
assert(rVan.ok === true, "原版阶段写入成功");
assert(V.gwylanSeen.indexOf("partners") !== -1, "gwylanSeen 已加 partners");
assert(!!V.mbCE_wrote["vanilla:partners"], "出现 vanilla 留痕");
assert(!!(V.mbCE_wrote["vanilla:partners"].snap), "留痕带写入前快照");
const rVanUndo = api.undoOne("vanilla:partners");
assert(rVanUndo.ok === true, "原版阶段可回退");
assert(V.gwylanSeen.indexOf("partners") === -1, "回退后 gwylanSeen 恢复（无残留）");
assert(V.gwylan && V.gwylan.stage === 0, "回退后 gwylan 对象恢复");

/* ================= 6. 边界：缺参 / 不在存档 / 下限钳制 ================= */
section("6 阶段写值边界");
assert(api.stageStatWrite(null, null, null, 1).ok === false, "缺角色或属性定义 → 明确拒绝");
assert(api.stageStatWrite("Robin", V.NPCName[0], null, 1).ok === false, "有角色但缺属性定义 → 同样拒绝");
const ghost = { nam: "Ghost", love: 0 };
const wGhost = api.stageStatWrite("Ghost", ghost, { key: "love", min: 10, max: 100 }, -5);
assert(wGhost.ok === true && wGhost.tracked === false && ghost.love === 10, "不在 NPCName 的角色退回直写并按 min 钳制");
assert(api.fillStatsTracked("Ghost", ghost) >= 0, "批量补齐对无留痕角色也能跑完（返回成功项数）");
/* 同一路径二次写入：before 保持首次值（不被二次覆盖） */
const npcR = V.NPCName[0];
api.stageStatWrite("Robin", npcR, { key: "love", min: 0, max: 100 }, 55);
api.stageStatWrite("Robin", npcR, { key: "love", min: 0, max: 100 }, 66);
assert(V.mbCE_wrote["cheat:stage:stage:robin:love"].before === 10, "二次写入复用首次 before（回退回到 10）");
/* 无快照的旧 vanilla 留痕：回退不崩、按 0 项快照处理 */
V.mbCE_wrote["vanilla:legacy"] = { type: "vanilla", key: "legacy", npc: "Gwylan", t: Date.now() };
const rLegacy = api.undoOne("vanilla:legacy");
assert(typeof rLegacy.ok === "boolean", "无快照的旧 vanilla 留痕回退不崩");
/* 快照里的坏路径 / 原本无键：跳过或删除，不抛错 */
V.gwylan.timer = { ritual: 5 };
V.mbCE_wrote["vanilla:synthetic"] = { type: "vanilla", key: "synthetic", npc: "Gwylan", t: Date.now(), snap: { "gwylan.timer": { had: true, v: { ritual: 5 } }, "gwylan.label": { had: true, v: "x" }, "gwylan.ghost": { had: false }, "ghost.deep": { had: true, v: 1 }, "x": null } };
const rSyn = api.undoOne("vanilla:synthetic");
assert(typeof rSyn.ok === "boolean", "快照坏路径与删除语义回退不崩");

console.log("\nLEDGER WRITE STATE: passed=" + passes + " failed=" + failures);
if (failures) { process.exit(1); }
