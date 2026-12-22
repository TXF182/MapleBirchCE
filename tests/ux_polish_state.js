"use strict";
/* 2026-12-22 迭代优化验收（P3 可用性深化）：
   1) 命令面板键盘可达性：ARIA combobox/activedescendant、PageUp/PageDown/Home/End、Tab 焦点陷阱、Esc 只关弹窗；
   2) 玩家页动作补全（恢复默认/特质被动/模式）+ 跨页命令面板执行 + 仅收藏筛选与 favOnly 持久化；
   3) 诊断中心报告文本与复制（剪贴板 / 兼容回落）；
   4) 回退最近一次写入 / 全部回退接入统一动作层。 */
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
global.window = window; global.document = window.document; global.Node = window.Node; global.Element = window.Element;
global.HTMLElement = window.HTMLElement; global.HTMLSelectElement = window.HTMLSelectElement;
window.HTMLElement.prototype.scrollIntoView = function () { this.__scrolled = true; };
window.matchMedia = function (q) { return { matches: false, media: q, onchange: null, addListener: function () {}, removeListener: function () {}, addEventListener: function () {}, removeEventListener: function () {}, dispatchEvent: function () { return false; } }; };
const V = { player: { purity: 100 }, scenePassages: [], mbCE_wrote: {}, mbCE_lock: [], town_projects: { diving: 2, road: 1 }, time: { day: 1, hour: 8 }, money: 100 };
global.V = V; global.State = { variables: V, passage: "Room" }; global.setup = {};
global.Story = { has: function () { return false; }, passages: [], size: 0, get: function () { return null; } };
global.passage = function () { return "Room"; };
global.localStorage = window.localStorage; global.sessionStorage = window.sessionStorage; localStorage.clear();
window.maplebirch = { get: function () { return null; }, npc: {}, temporary: {} };
window.modUtils = { getMod: function () { return null; } };
const jsPath = path.join(__dirname, "..", "javascript", "maplebirchce.js");
eval(fs.readFileSync(jsPath, "utf8") + "\n//# sourceURL=" + jsPath.replace(/\\/g, "/"));
const api = setup.mbStageCE;
function txt(el) { return (el && el.textContent) || ""; }
function activeTab(root) { const b = root.querySelector(".mce-tabs button.mce-active"); return b && b.getAttribute("data-tab"); }
function switchTab(root, id) { const b = root.querySelector('.mce-tabs button[data-tab="' + id + '"]'); if (b) { b.click(); } }
function key(node, k, extra) { return new window.KeyboardEvent("keydown", Object.assign({ key: k, bubbles: true, cancelable: true }, extra || {})); }
function visibleCards(pane) { return Array.prototype.slice.call(pane.querySelectorAll(".mce-pg-card")).filter(function (c) { return c.style.display !== "none"; }).length; }

(async function main() {
try {
  api.open();
  const root = document.getElementById("mce-root");
  const openBtn = root.querySelector(".mce-header .mce-cmd-open");

  section("1. 命令面板键盘与无障碍");
  assert((openBtn.title || "").indexOf("Ctrl/Cmd+K") !== -1, "1.1 搜索入口提示 Ctrl/Cmd+K");
  openBtn.click();
  const mask = root.querySelector(".mce-cmd-mask");
  const inp = mask.querySelector(".mce-cmd-inp");
  assert(inp.getAttribute("role") === "combobox" && inp.getAttribute("aria-controls") === "mce-cmd-res" && inp.getAttribute("aria-expanded") === "true", "1.2 输入框为 combobox 且关联结果列表/展开状态");
  assert(!!mask.querySelector("#mce-cmd-res") && inp.getAttribute("aria-activedescendant") === "mce-cmd-opt-0", "1.3 结果列表有 id，初始活动项为 opt-0");
  assert(mask.querySelector("#mce-cmd-opt-0").tabIndex === -1, "1.4 结果行 tabIndex=-1，不增加 Tab 停靠点");
  inp.dispatchEvent(key(inp, "ArrowDown"));
  assert(inp.getAttribute("aria-activedescendant") === "mce-cmd-opt-1", "1.5 输入框 ArrowDown 更新 activedescendant");
  inp.dispatchEvent(key(inp, "PageDown"));
  assert(inp.getAttribute("aria-activedescendant") === "mce-cmd-opt-6", "1.6 PageDown 跨 5 项跳选");
  const closeBtn = mask.querySelector(".mce-cmd-close");
  closeBtn.focus();
  closeBtn.dispatchEvent(key(closeBtn, "End"));
  let lastIdx = mask.querySelectorAll(".mce-cmd-row").length - 1;
  assert(inp.getAttribute("aria-activedescendant") === "mce-cmd-opt-" + lastIdx, "1.7 焦点在关闭按钮时 End 跳到末项");
  closeBtn.dispatchEvent(key(closeBtn, "Home"));
  assert(inp.getAttribute("aria-activedescendant") === "mce-cmd-opt-0", "1.8 Home 跳到首项");
  closeBtn.focus();
  closeBtn.dispatchEvent(key(closeBtn, "Tab"));
  assert(document.activeElement === inp, "1.9 Tab 在弹窗末尾回到输入框（焦点陷阱）");
  inp.dispatchEvent(key(inp, "Tab", { shiftKey: true }));
  assert(document.activeElement === closeBtn, "1.10 Shift+Tab 从输入框回到关闭按钮");
  closeBtn.dispatchEvent(key(closeBtn, "Escape"));
  assert(mask.getAttribute("data-open") === "0" && root.classList.contains("mce-open"), "1.11 关闭按钮上按 Esc 只关命令面板，不误关主面板");
  openBtn.click();
  inp.value = "诊断";
  inp.dispatchEvent(new window.Event("input", { bubbles: true }));
  const firstRow = mask.querySelector(".mce-cmd-row");
  assert(!!firstRow && inp.getAttribute("aria-activedescendant") === firstRow.id, "1.12 刷新结果后 activedescendant 指向首项");
  firstRow.focus();
  firstRow.dispatchEvent(key(firstRow, "Enter"));
  assert(mask.getAttribute("data-open") === "0", "1.13 焦点在结果行时 Enter 可激活并关闭命令面板");

  section("2. 玩家页动作补全与跨页命令面板执行");
  switchTab(root, "player");
  let pane = root.querySelector('[data-pane="player"]');
  const resetBtn = pane.querySelector('[data-action-id="pg.reset"]');
  const passBtn0 = pane.querySelector('[data-action-id="pg.passive"]');
  assert(!!resetBtn && resetBtn.classList.contains("mce-danger") && resetBtn.classList.contains("mce-red"), "2.1 恢复默认迁移为危险动作按钮");
  assert((resetBtn.getAttribute("aria-label") || "").indexOf("危险") !== -1, "2.2 恢复默认带危险语义 aria-label");
  assert(!!passBtn0 && txt(passBtn0).indexOf("特质被动：开") !== -1, "2.3 特质被动按钮接入动作层并显示当前态");
  assert(!!pane.querySelector('[data-action-id="pg.mode.fun"]') && !!pane.querySelector('[data-action-id="pg.mode.vanilla"]'), "2.4 爽玩/原版模式按钮接入动作层");
  api.mbCEPlayerGameAll(true);
  assert(api.mbCEPlayerGameStatus().on > 0, "2.5 测试前已开启若干能力");
  V.mbCE_wrote = {};
  pane.querySelector('[data-action-id="pg.reset"]').click();
  assert(api.mbCEPlayerGameStatus().on === 0 && V.mbCE_playerGame.passive === 1 && V.mbCE_playerGame.mode === "fun", "2.6 点击恢复默认：全关 + 被动开 + 爽玩");
  assert(!!V.mbCE_wrote["batch:pg-reset"] && V.mbCE_wrote["batch:pg-reset"].type === "batch", "2.7 恢复默认写入 batch 审计留痕");
  pane = root.querySelector('[data-pane="player"]');
  pane.querySelector('[data-action-id="pg.passive"]').click();
  assert(V.mbCE_playerGame.passive === 0, "2.8 点击特质被动可关闭");
  pane = root.querySelector('[data-pane="player"]');
  assert(txt(pane.querySelector('[data-action-id="pg.passive"]')).indexOf("特质被动：关") !== -1, "2.9 关闭后按钮文案同步");
  pane.querySelector('[data-action-id="pg.passive"]').click();
  assert(V.mbCE_playerGame.passive === 1, "2.10 再次点击重新开启特质被动");
  pane = root.querySelector('[data-pane="player"]');
  pane.querySelector('[data-action-id="pg.mode.vanilla"]').click();
  assert(V.mbCE_playerGame.mode === "vanilla", "2.11 点击原版模式生效");
  pane = root.querySelector('[data-pane="player"]');
  assert(pane.querySelector('[data-action-id="pg.mode.vanilla"]').classList.contains("mce-btn-primary"), "2.12 当前模式按钮高亮主层级");
  /* 跨页：在全局页用命令面板执行玩家动作 */
  switchTab(root, "global");
  V.mbCE_wrote = {};
  api.mbCEPlayerGameSet("all_stats_max", true);
  openBtn.click();
  inp.value = "恢复默认";
  inp.dispatchEvent(new window.Event("input", { bubbles: true }));
  const resetRow = Array.prototype.slice.call(mask.querySelectorAll(".mce-cmd-row")).filter(function (b) { return txt(b).indexOf("恢复默认") !== -1; })[0];
  assert(!!resetRow && txt(resetRow).indexOf("动作") !== -1 && txt(resetRow).indexOf("危险") !== -1, "2.13 命令面板可搜到恢复默认动作并标记危险");
  resetRow.click();
  assert(api.mbCEPlayerGameStatus().on === 0 && !!V.mbCE_wrote["batch:pg-reset"], "2.14 从全局页经命令面板执行恢复默认并落审计");
  assert(activeTab(root) === "global" && mask.getAttribute("data-open") === "0", "2.15 跨页执行动作不强制切页且面板关闭");
  openBtn.click();
  inp.value = "爽玩";
  inp.dispatchEvent(new window.Event("input", { bubbles: true }));
  const funRow = Array.prototype.slice.call(mask.querySelectorAll(".mce-cmd-row")).filter(function (b) { return txt(b).indexOf("模式：爽玩") !== -1; })[0];
  assert(!!funRow, "2.16 命令面板可搜到模式：爽玩动作");
  funRow.click();
  assert(V.mbCE_playerGame.mode === "fun", "2.17 命令面板执行模式：爽玩生效");

  section("3. 仅收藏筛选与状态持久化");
  switchTab(root, "player");
  pane = root.querySelector('[data-pane="player"]');
  V.mbCE_playerGame.fav = {};
  api.renderPlayerGame();
  pane = root.querySelector('[data-pane="player"]');
  const fateCard0 = pane.querySelector('.mce-pg-card[data-pg-id="fate_driver"]');
  assert(fateCard0.getAttribute("data-pg-fav") === "0", "3.1 未收藏卡片 data-pg-fav=0");
  fateCard0.querySelector(".mce-pg-fav").click();
  pane = root.querySelector('[data-pane="player"]');
  assert(pane.querySelector('.mce-pg-card[data-pg-id="fate_driver"]').getAttribute("data-pg-fav") === "1", "3.2 收藏后卡片 data-pg-fav=1");
  let favBtn = pane.querySelector(".mce-pg-favonly");
  assert(!!favBtn && favBtn.getAttribute("aria-pressed") === "false" && txt(favBtn).indexOf("☆ 仅收藏") !== -1, "3.3 仅收藏按钮默认关闭");
  favBtn.click();
  pane = root.querySelector('[data-pane="player"]');
  assert(V.mbCE_playerGame.favOnly === 1, "3.4 点击仅收藏写入 favOnly=1");
  assert(visibleCards(pane) === 1 && txt(pane.querySelector(".mce-pg-count")).indexOf("收藏 1 / 63") !== -1, "3.5 仅收藏只显示 1 张卡且计数为收藏 1 / 63");
  assert(txt(pane.querySelector(".mce-pg-favonly")).indexOf("★ 仅收藏") !== -1 && pane.querySelector(".mce-pg-favonly").getAttribute("aria-pressed") === "true", "3.6 开启态按钮文案与 aria-pressed 同步");
  let search = pane.querySelector(".mce-pg-search");
  search.value = "财神";
  search.dispatchEvent(new window.Event("input", { bubbles: true }));
  assert(visibleCards(pane) === 0 && txt(pane.querySelector(".mce-pg-count")).indexOf("收藏 0 / 63") !== -1 && txt(pane.querySelector(".mce-pg-count")).indexOf("☆ 收藏") !== -1, "3.7 仅收藏与搜索叠加无结果时计数给出收藏引导");
  search.value = "";
  search.dispatchEvent(new window.Event("input", { bubbles: true }));
  assert(visibleCards(pane) === 1, "3.8 清空搜索后仅收藏结果恢复");
  pane.querySelector(".mce-pg-favonly").click();
  pane = root.querySelector('[data-pane="player"]');
  assert(V.mbCE_playerGame.favOnly === 0 && visibleCards(pane) === 63, "3.9 关闭仅收藏恢复全部 63 张卡");
  assert(txt(pane.querySelector(".mce-pg-count")).indexOf("已启用 ") === 0, "3.10 关闭筛选后计数回到已启用文案");
  V.mbCE_playerGame.favOnly = "yes";
  assert(api.mbCEPlayerGameState().favOnly === 0, "3.11 脏 favOnly 值归一化为 0");

  section("4. 诊断摘要与复制");
  V.mbCE_wrote = { "maint:x": { type: "maint", path: "maint.x", before: 1, after: 2, t: Date.now() } };
  V.mbCE_lock = [{ path: "purity", target: 500 }];
  api.mbCEDiagToggle(false);
  api.mbCEDiagRefresh();
  const report = api.mbCEDiagReportText();
  assert(report.indexOf("MapleBirchCE 状态诊断") !== -1 && report.indexOf("留痕数：1") !== -1 && report.indexOf("锁定数：1") !== -1 && report.indexOf("框架 API：") !== -1, "4.1 诊断摘要包含标题/留痕/锁定/框架 API");
  root.querySelector(".mce-status").click();
  const diag = root.querySelector(".mce-diag");
  const copyBtn = diag.querySelector(".mce-diag-copy");
  assert(diag.classList.contains("mce-on") && !!copyBtn && txt(copyBtn) === "复制摘要", "4.2 诊断面板存在复制摘要按钮");
  let copied = "";
  Object.defineProperty(window.navigator, "clipboard", { value: { writeText: function (t) { copied = t; return Promise.resolve(); } }, configurable: true });
  copyBtn.click();
  await Promise.resolve(); await Promise.resolve();
  assert(copied === report && txt(root.querySelector(".mce-status")).indexOf("已复制诊断摘要") !== -1, "4.3 剪贴板写入报告文本并更新状态栏");
  Object.defineProperty(window.navigator, "clipboard", { value: undefined, configurable: true });
  document.execCommand = function (cmd) { return cmd === "copy"; };
  const okLegacy = api.mbCEDiagCopy();
  assert(okLegacy === true && txt(root.querySelector(".mce-status")).indexOf("兼容模式") !== -1, "4.4 剪贴板不可用时走兼容复制并提示");
  delete document.execCommand;

  section("5. 回退动作与统一动作层");
  assert(!!api.mbCEActionGet("undo.latest") && api.mbCEActionGet("undo.all").danger === true, "5.1 回退最近/全部回退动作已注册且全退为危险层级");
  V.mbCE_wrote = {}; V.mbCE_lock = []; V.town_projects = { diving: 2, road: 1 };
  const wr = api.placeStageWrite("town_projects.road", 5, 0, 5);
  assert(wr.ok === true && V.town_projects.road === 5, "5.2 准备一条可回退的地点阶段留痕");
  switchTab(root, "player");
  openBtn.click();
  inp.value = "回退最近";
  inp.dispatchEvent(new window.Event("input", { bubbles: true }));
  const latestRow = Array.prototype.slice.call(mask.querySelectorAll(".mce-cmd-row")).filter(function (b) { return txt(b).indexOf("回退最近一次写入") !== -1; })[0];
  assert(!!latestRow && txt(latestRow).indexOf("动作") !== -1, "5.3 命令面板可从任意页搜到回退最近动作");
  latestRow.click();
  assert(V.town_projects.road === 1 && !V.mbCE_wrote["place:town_projects.road"], "5.4 回退最近一次写入还原值并删除留痕");
  api.placeStageWrite("town_projects.road", 7, 1, 7);
  switchTab(root, "global");
  const undoAllBtn = root.querySelector('[data-pane="global"] [data-action-id="undo.all"]');
  assert(!!undoAllBtn && undoAllBtn.classList.contains("mce-danger"), "5.5 全局页全部回退按钮由动作层生成并标为危险");
  undoAllBtn.click();
  assert(V.town_projects.road === 1 && !V.mbCE_wrote["place:town_projects.road"], "5.6 点击全部回退仍按原语义还原并删除留痕");

  console.log("\n" + (failures ? "FAILURES: " + failures : "ALL PASS") + " / " + passes);
  process.exit(failures ? 1 : 0);
} catch (e) {
  console.error("EXCEPTION:", e && e.stack || e);
  process.exit(1);
}
})();