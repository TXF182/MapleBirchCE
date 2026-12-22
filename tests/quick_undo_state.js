/* 2026-12-22 写后快捷撤销：状态栏上方出现最近一次可回退写入的「撤销」短条。
 * 覆盖：最近写入显示、点击回退并还原留痕、过期留痕不显示、仅审计类型不显示。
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
window.matchMedia = function (q) {
  return { matches: false, media: q, onchange: null, addListener: function () {}, removeListener: function () {}, addEventListener: function () {}, removeEventListener: function () {}, dispatchEvent: function () { return false; } };
};

const V = {
  player: {}, scenePassages: [], mbCE_wrote: {},
  town_projects: { diving: 2, road: 1 }
};
global.V = V;
global.State = { variables: V, passage: "Room" };
global.setup = {};
global.Story = { has: function () { return false; }, passages: [] };
global.passage = function () { return "Room"; };
window.maplebirch = { npc: {}, temporary: {} };

localStorage.setItem("mbCE_ui_state_v1", JSON.stringify({ tab: "places", placesTab: "stage" }));
const jsPath = path.join(__dirname, "..", "javascript", "maplebirchce.js");
if (!fs.existsSync(jsPath)) { console.error("FAIL: 缺构建产物 " + jsPath); process.exit(1); }
eval(fs.readFileSync(jsPath, "utf8") + "\n//# sourceURL=" + jsPath.replace(/\\/g, "/"));
const api = setup.mbStageCE;

(async function main() {
try {
  api.open();
  const root = document.getElementById("mce-root");
  assert(!!root, "0.1 面板根已建立");

  section("1. 最近写入显示快捷撤销");
  V.town_projects.road = 1;
  const wr = api.placeStageWrite("town_projects.road", 5, 0, 5);
  assert(wr.ok === true && V.town_projects.road === 5, "1.1 地点阶段写入成功（1→5）");
  api.refresh();
  const bar = root.querySelector(".mce-quick-undo");
  assert(!!bar && bar.getAttribute("data-open") === "1", "1.2 状态栏上方出现快捷撤销条");
  const btn = bar && bar.querySelector(".mce-quick-undo-btn");
  assert(!!btn && (btn.textContent || "").indexOf("撤销") !== -1, "1.3 撤销按钮存在");
  assert(!!bar && (bar.textContent || "").indexOf("place:") === -1, "1.4 快捷条使用中文名，不露原始留痕键");
  btn.click();
  assert(V.town_projects.road === 1, "1.5 点击撤销还原旧值 1");
  assert(!V.mbCE_wrote["place:town_projects.road"], "1.6 留痕已删除");
  assert(bar.getAttribute("data-open") === "0", "1.7 撤销后快捷条自动隐藏");

  section("2. 过期留痕与仅审计类型不显示");
  V.mbCE_wrote["place:town_projects.road"] = { type: "place", path: "town_projects.road", before: 0, after: 4, t: Date.now() - 60000 };
  api.refresh();
  assert(bar.getAttribute("data-open") === "0", "2.1 超过 15 秒的旧留痕不弹快捷条");
  delete V.mbCE_wrote["place:town_projects.road"];
  V.mbCE_wrote["batch:test"] = { type: "batch", path: "x", n: 3, t: Date.now() };
  api.refresh();
  assert(bar.getAttribute("data-open") === "0", "2.2 仅审计的 batch 留痕不弹快捷条");
  delete V.mbCE_wrote["batch:test"];

  section("3. 非写入状态刷新不误弹");
  api.refresh();
  assert(bar.getAttribute("data-open") === "0", "3.1 没有留痕时保持隐藏");

  section("4. 同键连续写入刷新倒计时并保留首次旧值");
  const wr2 = api.placeStageWrite("town_projects.road", 4, 0, 5);
  assert(wr2.ok === true && V.town_projects.road === 4, "4.1 首次写入 1→4");
  V.mbCE_wrote["place:town_projects.road"].t = Date.now() - 14000;
  api.refresh();
  assert(bar.getAttribute("data-open") === "1", "4.2 14 秒前留痕仍显示（剩余 1 秒）");
  const wr3 = api.placeStageWrite("town_projects.road", 2, 0, 5);
  assert(wr3.ok === true && V.town_projects.road === 2, "4.3 同键二次写入 4→2");
  api.refresh();
  await new Promise(function (r) { setTimeout(r, 1150); });
  assert(bar.getAttribute("data-open") === "1", "4.4 二次写入重置 15 秒窗口（旧计时器不提前隐藏）");
  const btn2 = bar.querySelector(".mce-quick-undo-btn");
  btn2.click();
  assert(V.town_projects.road === 1, "4.5 撤销仍回到首次写入前的 1");
  assert(!V.mbCE_wrote["place:town_projects.road"], "4.6 撤销后留痕删除");

  section("5. 容错与失效留痕");
  V.mbCE_wrote.badNull = null;
  V.mbCE_wrote.badStr = "x";
  V.mbCE_wrote["place:town_projects.road"] = { path: "town_projects.road", before: 1, after: 4, t: Date.now() };
  api.refresh();
  assert(bar.getAttribute("data-open") === "1", "5.1 缺少 type 的留痕仍可显示（类型回落空串）");
  delete V.mbCE_wrote["place:town_projects.road"];
  delete V.mbCE_wrote.badNull;
  delete V.mbCE_wrote.badStr;
  const btn3 = bar.querySelector(".mce-quick-undo-btn");
  btn3.click();
  assert(V.town_projects.road === 1 && bar.getAttribute("data-open") === "0", "5.2 留痕被外部清除后点击撤销失败提示并隐藏");
  btn3.click();
  assert(V.town_projects.road === 1 && bar.getAttribute("data-open") === "0", "5.3 隐藏态再点无当前键时安全无操作");

  console.log("\n" + (failures ? "FAILED " + failures : "ALL PASS") + " / " + passes);
  process.exit(failures ? 1 : 0);
} catch (e) {
  console.error("UNCAUGHT: " + (e && e.stack || e));
  process.exit(1);
}
})();