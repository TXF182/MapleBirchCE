/*
 * 0.5.13.8 独立构建回归：SugarCube 2.36.1 只暴露 SugarCube.setup，不再有全局 setup。
 * 验证 getSetup() 回退到 SugarCube.setup，且 init / 首次 passage 后 setup.mbStageCE 契约成立。
 * 用法：node tests/setup_fallback.js（构建产物需已生成）
 */
const { JSDOM } = require("jsdom");
const fs = require("fs"), path = require("path");

let failures = 0;
function assert(cond, msg) {
  if (cond) { console.log("PASS: " + msg); }
  else { failures++; console.error("FAIL: " + msg); }
}

const dom = new JSDOM("<!DOCTYPE html><html><body></body></html>", { pretendToBeVisual: true, url: "http://localhost/" });
const { window } = dom;
global.window = window;
global.document = window.document;
global.Node = window.Node;
global.Element = window.Element;
global.HTMLElement = window.HTMLElement;
global.HTMLSelectElement = window.HTMLSelectElement;
global.MutationObserver = window.MutationObserver;

const V = {
  player: { virginity: { vaginal: true, penile: false }, charisma: 10, beauty: 20, physique: 30, willpower: 40, awareness: 50, arousal: 60, exhibitionism: 70, deviancy: 80, purity: 90, trauma: 10, stress: 5, stress100: 5, control: 50 },
  temple_burden: 0, loveInterest: [], passage: "Room", scenePassages: [],
  world_corruption_hard: 2, world_corruption_soft: 0, mbCE_wrote: {}
};
global.V = V;
global.State = { variables: V };
/* 关键：注入阶段还没有 SugarCube.setup；模拟 0.5.13.8 初始化早于 SugarCube 建立。
   首个 passage 显示后由 :passagedisplay 回调补挂，且必须把枝叶导出一起补上。 */
global.SugarCube = {};
window.SugarCube = global.SugarCube;
global.Story = { has: function () { return false; }, passages: [] };
global.passage = function () { return "Room"; };
global.localStorage = window.localStorage;
global.sessionStorage = window.sessionStorage;
let passageCb = null;
window.maplebirch = { get: function () { return null; }, npc: {}, on: function (evt, cb) { if (evt === ":passagedisplay") { passageCb = cb; } } };
window.modUtils = { getMod: function () { return null; } };
window.__mbCE_forceSyncRows = true;

const jsPath = path.join(__dirname, "..", "javascript", "maplebirchce.js");
const js = fs.readFileSync(jsPath, "utf8") + "\n//# sourceURL=" + jsPath.replace(/\\/g, "/");
eval(js);

assert(!global.setup, "测试前提：不存在全局 setup");
assert(typeof passageCb === "function", "init 已注册 :passagedisplay 补挂回调");
SugarCube.setup = {};
passageCb();
assert(!!SugarCube.setup.mbStageCE, "首个 passage 后 getSetup 回退 SugarCube.setup，mountApi 挂载成功");
if (SugarCube.setup.mbStageCE) {
  const api = SugarCube.setup.mbStageCE;
  assert(typeof api.toggle === "function", "回退挂载的 API 含 toggle");
  assert(typeof api.outfitStatus === "function", "回退挂载补齐衣装 API（outfitStatus）");
  assert(typeof api.outfitTypeEdit === "function", "回退挂载补齐类型工坊 API（outfitTypeEdit）");
  assert(!!document.querySelector("#mce-root"), "回退挂载同时建出 #mce-root");
}
assert(document.querySelector("#mce-toggle").style.bottom === "", "管理器圆球尚未插入时保持默认位置");

/* Neo v1.0.7 的管理器圆球在 CE 之后异步插入：CE 球必须延时复查并上移，不能重叠 */
const neoOrb = document.createElement("button");
neoOrb.id = "neo-manager-orb";
document.body.appendChild(neoOrb);

setTimeout(function () {
  assert(document.querySelector("#mce-toggle").style.bottom === "70px", "管理器圆球延迟插入时 CE 球仍能上移避让");
  if (failures) {
    console.error("FAILURES: " + failures);
    process.exit(1);
  }
  console.log("ALL PASS");
}, 250);
