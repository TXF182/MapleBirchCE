/* 2026-12-20 回归：写入前「待确认写入 / diff 预览」已整套移除。
 * 目标：
 *   1) 旧 localStorage 的 diffPreview="1" 不再启用任何门控，界面也不再出现预览开关；
 *   2) 旧 sessionStorage 的待确认队列启动时清空，不复活确认条；
 *   3) 地点阶段 / cheat / 锁定写入点击即直接落档，并保留留痕可回退。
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
global.localStorage = window.localStorage;
global.sessionStorage = window.sessionStorage;

/* 模拟旧版本留下的偏好与待确认队列 */
localStorage.setItem("mbCE_ui_state_v1", JSON.stringify({ tab: "places", placesTab: "stage", diffPreview: "1" }));
sessionStorage.setItem("mbCE_pending_preview_v1", JSON.stringify([
  { path: "town_projects.diving", before: 2, after: 5, t: Date.now(), label: "市政改造 · 潜水考古", replay: null }
]));

const V = {
  player: {}, scenePassages: [], mbCE_wrote: {},
  town_projects: { diving: 2, road: 1 },
  testVar: 58
};
global.V = V;
global.State = { variables: V, passage: "Room" };
global.setup = {};
global.Story = { has: function () { return false; }, passages: [] };
global.passage = function () { return "Room"; };
window.maplebirch = { npc: {}, temporary: {} };

const jsPath = path.join(__dirname, "..", "javascript", "maplebirchce.js");
eval(fs.readFileSync(jsPath, "utf8") + "\n//# sourceURL=" + jsPath.replace(/\\/g, "/"));
const api = setup.mbStageCE;

section("1 旧偏好与旧队列不复活确认条");
assert(!sessionStorage.getItem("mbCE_pending_preview_v1"), "启动即清除旧 sessionStorage 待确认队列");
assert(api.mbCEUiState().diffPreview === undefined, "旧 diffPreview 偏好不再进入 UI 状态");
assert(api.mbCEPreviewGate("x", 1, 2, function () {}) === false, "预览门控恒放行");
api.open();
const placesPane = document.querySelector('[data-pane="places"]');
assert(!!placesPane && placesPane.textContent.indexOf("写入前 diff 预览") === -1, "全局/地点页不再出现 diff 预览开关");
assert(!document.getElementById("mce-preview-bar"), "不渲染待确认条");

section("2 地点阶段写入直接落档 + 留痕");
V.town_projects.diving = 2;
const pw = api.placeStageWrite("town_projects.diving", 5, 0, 5);
assert(pw.ok === true && pw.pending !== true && V.town_projects.diving === 5, "拉满立即写档（2→5，不返回 pending）");
assert(V.mbCE_wrote && V.mbCE_wrote["place:town_projects.diving"] && V.mbCE_wrote["place:town_projects.diving"].before === 2,
  "写入仍保留首次旧值留痕（可回退到 2）");
assert(!document.getElementById("mce-preview-bar") && api.mbCEPreviewCount() === 0, "不产生待确认条或队列");

section("3 cheat / 锁定写入同样直接落档");
V.testVar = 58;
const cw = api.cheatWriteValuePlayer("testVar", 100, "number");
assert(cw.ok === true && cw.pending !== true && V.testVar === 100, "cheat 写入立即生效（58→100）");
const ls = api.mbCELockSet("testVar", 77);
assert(ls.ok === true && ls.pending !== true && V.testVar === 77, "锁定立即改值（100→77）");
const gate = api.mbCEPreviewGate("testVar", 77, 88, function () { V.testVar = 88; return { ok: true }; });
assert(gate === false && V.testVar === 77 && api.mbCEPreviewCount() === 0, "兼容门控恒放行且不执行/不排队");
const cf = api.mbCEPreviewConfirmAll();
assert(cf.ok === false && /已移除/.test(cf.message), "旧确认入口提示功能已移除（" + cf.message + "）");

console.log("\n" + (failures ? "FAILED " + failures : "ALL PASS") + " / " + passes);
process.exit(failures ? 1 : 0);