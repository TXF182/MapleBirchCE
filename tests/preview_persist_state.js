/* P1 回归：孩子「待确认写入」条（diff 预览）在 pane 重渲染 / 页面刷新后不能静默消失。
 * 修复判据：
 *   1) pane 重渲染后确认条重新挂到当前活动 pane；
 *   2) cheatWriteValue 的待确认项持久化到 sessionStorage，刷新后可重建重放并确认落档；
 *   3) 非 cheat 的旧闭包无法重建时，不假装成功，明确提示「刷新前记录，请重新执行原操作」。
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

const V = {
  player: {}, scenePassages: [], mbCE_wrote: {},
  child: { love: 58 },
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

function setActivePane(name) {
  document.querySelectorAll(".mce-pane").forEach(function (p) { p.classList.remove("mce-active"); });
  const p = document.querySelector('[data-pane="' + name + '"]');
  if (p) { p.classList.add("mce-active"); }
  return p;
}
function bar() { return document.getElementById("mce-preview-bar"); }

section("1 重渲染后确认条重新挂载");
api.open();
api.mbCEUiSave({ diffPreview: "1" });
assert(api.mbCEUiState().diffPreview === "1", "diff 预览开关已开启");
V.testVar = 58;
let gated = api.mbCEPreviewGate("testVar", 58, 100, function () { V.testVar = 100; return { ok: true }; },
  { kind: "cheat", modId: "test", itemKey: "testVar", op: "value_set", path: "testVar", raw: 100, type: "number", min: 0, max: 100, syncData: false, allowVanilla: true });
assert(gated === true && api.mbCEPreviewCount() === 1, "测试写入被拦下并入队");
setActivePane("mods");
if (bar()) { bar().parentNode.removeChild(bar()); }
api.mbCEPaneRefresh();
assert(!!bar(), "pane 重渲染后确认条重新出现（不再随旧 DOM 消失）");
assert(/待确认/.test(bar().textContent) && /testVar/.test(bar().textContent), "确认条内容完整");

section("2 刷新后恢复 cheat 待确认项并确认落档");
assert(V.testVar === 58, "确认前未落档");
api.mbCEPreviewPersist();
assert((window.sessionStorage.getItem("mbCE_pending_preview_v1") || "").length > 10, "待确认队列已写入 sessionStorage");
api.mbCEPreviewClearMemory();
assert(api.mbCEPreviewCount() === 0, "清空内存模拟页面刷新");
const restored = api.mbCEPreviewRestore();
assert(restored === 1 && api.mbCEPreviewCount() === 1, "刷新后从 sessionStorage 恢复 1 项，实际 " + restored);
const cr = api.mbCEPreviewConfirm();
assert(cr && cr.ok === true, "恢复后的 cheat 项可直接确认，实际 " + JSON.stringify(cr));
assert(V.testVar === 100, "确认后写入真实落档（testVar 58→100）");
assert(api.mbCEPreviewCount() === 0 && !window.sessionStorage.getItem("mbCE_pending_preview_v1"), "确认后队列与 sessionStorage 同步清空");

section("3 非 cheat 旧闭包：明确提示，不伪造成功");
V.testVar = 10;
api.mbCEPreviewGate("testVar", 10, 20, function () { V.testVar = 20; return { ok: true }; }); /* 无 replay 元数据 */
api.mbCEPreviewPersist();
api.mbCEPreviewClearMemory();
api.mbCEPreviewRestore();
assert(api.mbCEPreviewCount() === 1, "无 replay 元数据的项也保留在队列（至少不静默消失）");
const stale = api.mbCEPreviewConfirm();
assert(stale && stale.ok === false && /刷新前|重新执行/.test(stale.message), "确认旧闭包项 → 明确拒绝并提示重新执行，实际 " + JSON.stringify(stale));
assert(V.testVar === 10, "拒绝时不落档");
api.mbCEPreviewCancel();
assert(api.mbCEPreviewCount() === 0, "取消后清空");

console.log("\n" + (failures ? "FAILED " + failures : "ALL PASS") + " / " + passes);
process.exit(failures ? 1 : 0);
