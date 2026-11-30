/* P0 回归：残留 $replayScene 导致「所有剧情直达不可用」。
 * 复现路径：存档里存在 replayScene（上次播放未正常收尾）→ 打开剧情页 → 直达按钮全禁用。
 * 修复判据：剧情页顶部出现可点的「结束当前剧情（恢复直达）」横幅；点击后 $replayScene 被清，
 * 按钮恢复可用。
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
  replayScene: { name: "残留剧情", exitpassage: "Room", chain: ["Scene Player"] },
  sceneViewSwitch: "",
  pinQueue: []
};
global.V = V;
global.State = { variables: V, passage: "Scene Player" };
global.setup = {};
global.Story = { has: function () { return false; }, passages: [], get: function () { return null; } };
global.passage = function () { return "Scene Player"; };
window.maplebirch = { npc: {}, temporary: {} };

const jsPath = path.join(__dirname, "..", "javascript", "maplebirchce.js");
eval(fs.readFileSync(jsPath, "utf8") + "\n//# sourceURL=" + jsPath.replace(/\\/g, "/"));
const api = setup.mbStageCE;

section("1 残留重放横幅");
api.open();
const tab = Array.prototype.slice.call(document.querySelectorAll(".mce-tabs button"))
  .filter(function (b) { return b.getAttribute("data-tab") === "scenes"; })[0];
assert(!!tab, "剧情页签存在");
if (tab) { tab.click(); }
const pane = document.querySelector('[data-pane="scenes"]');
assert(!!pane, "剧情页容器存在");
assert(!!V.replayScene, "前置：存档里仍有 replayScene");
assert(/结束当前剧情（恢复直达）/.test(pane.textContent), "残留重放时显示「结束当前剧情（恢复直达）」横幅");
const btn = Array.prototype.slice.call(pane.querySelectorAll("button"))
  .filter(function (b) { return /结束当前剧情/.test(b.textContent); })[0];
assert(!!btn, "横幅按钮可点击");
if (btn) { btn.click(); }
assert(!V.replayScene, "点击后 replayScene 被清除");
assert(!/结束当前剧情（恢复直达）/.test(document.querySelector('[data-pane="scenes"]').textContent), "横幅随状态消失");
assert(/未读取到场景注册表|已读取场景注册表/.test(document.querySelector('[data-pane="scenes"]').textContent), "页面继续正常渲染（无注册表也不崩）");

section("2 无残留时不显示横幅");
api.open();
const tab2 = Array.prototype.slice.call(document.querySelectorAll(".mce-tabs button"))
  .filter(function (b) { return b.getAttribute("data-tab") === "scenes"; })[0];
if (tab2) { tab2.click(); }
assert(!/结束当前剧情（恢复直达）/.test(document.querySelector('[data-pane="scenes"]').textContent), "正常状态不出现清理横幅");

console.log("\n" + (failures ? "FAILED " + failures : "ALL PASS") + " / " + passes);
process.exit(failures ? 1 : 0);
