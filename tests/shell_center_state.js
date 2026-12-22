"use strict";
/* 2026-12-22 P1/P2 UI 优化验收：面板注册表 / 统一动作层 / 快捷卡 / 状态诊断 / 已修改锁定视图 */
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
function btnByText(scope, word) {
  return Array.prototype.slice.call(scope.querySelectorAll("button")).filter(function (b) { return txt(b).indexOf(word) !== -1; })[0] || null;
}
function activeTab(root) { const b = root.querySelector(".mce-tabs button.mce-active"); return b && b.getAttribute("data-tab"); }
function switchTab(root, id) { const b = root.querySelector('.mce-tabs button[data-tab="' + id + '"]'); if (b) { b.click(); } }
function flashIn(scope) { return scope.querySelector(".mce-flash"); }

(async function main() {
try {
  api.open();
  const root = document.getElementById("mce-root");
  section("1. 面板注册表单源");
  const defs = api.mbCEPanelDefs();
  assert(defs.length === 10 && defs[0].id === "player" && defs[9].id === "calendar", "1.1 MCE_PANELS 暴露 10 个页签定义且顺序不变");
  const tabBtns = root.querySelectorAll(".mce-tabs button[data-tab]");
  assert(tabBtns.length === 10, "1.2 DOM 页签数量 10");
  let tabsMatch = true;
  defs.forEach(function (d, i) { if (tabBtns[i].getAttribute("data-tab") !== d.id || txt(tabBtns[i]) !== d.title) { tabsMatch = false; } });
  assert(tabsMatch, "1.3 页签按钮顺序与标题完全由注册表派生");
  ["char", "stage", "scenes", "places", "global", "mods", "yanling", "outfit", "calendar", "player"].forEach(function (id) {
    switchTab(root, id);
    if (activeTab(root) !== id) { assert(false, "1.4 切页失败 " + id); }
  });
  assert(activeTab(root) === "player", "1.4 十个页签均可按注册表切换渲染");

  section("2. 上下文快捷卡");
  const bar = root.querySelector(".mce-quickcards");
  assert(!!bar && bar.querySelectorAll(".mce-quick-card").length === 4, "2.1 快捷卡条存在且有 4 个固定入口");
  assert(!!bar.querySelector('[data-quick-id="undo"]') && !!bar.querySelector('[data-quick-id="diag"]'), "2.2 固定入口包含回退中心与状态诊断");
  assert(!bar.querySelector(".mce-quick-recent") && !bar.querySelector('[data-quick-kind="recent"]'), "2.3 空留痕时不渲染最近写入占位");
  bar.querySelector('[data-quick-id="undo"]').click();
  assert(activeTab(root) === "global", "2.4 点回退中心切到全局页");
  assert(!!flashIn(root.querySelector('[data-pane="global"]')), "2.5 固定入口跳转后目标高亮");
  bar.querySelector('[data-quick-id="player"]').click();
  assert(activeTab(root) === "player" && !!flashIn(root.querySelector('[data-pane="player"]')), "2.6 点玩家的游戏切页并高亮");
  bar.querySelector('[data-quick-id="lock"]').click();
  assert(activeTab(root) === "global" && /数值固定/.test(txt(flashIn(root.querySelector('[data-pane="global"]')))), "2.7 数值固定定位高亮");
  bar.querySelector('[data-quick-id="diag"]').click();
  const diag = root.querySelector(".mce-diag");
  assert(!!diag && diag.classList.contains("mce-on"), "2.8 状态诊断快捷卡打开诊断面板");

  section("3. 统一动作层与按钮层级");
  assert(api.mbCEActionList().length >= 6 && !!api.mbCEActionGet("pg.all-on") && api.mbCEActionGet("nope") === null, "3.1 动作注册表可查询");
  assert(api.mbCEActionRegister(null) === false && api.mbCEActionRegister({ id: "bad", run: "x" }) === false, "3.2 非法动作定义被拒绝");
  let done = 0;
  api.mbCEActionRegister({ id: "t.noop", label: "测试空返回", keywords: "测试", run: function () { done++; }, onDone: function () { done += 10; } });
  let r = api.mbCEActionRun("t.noop");
  assert(r.ok && done === 11 && /已完成/.test(r.message), "3.3 动作 run 无返回自动生成成功消息并触发刷新");
  api.mbCEActionRegister({ id: "t.throw", label: "刷新抛错", run: function () { return { ok: true, message: "ok" }; }, onDone: function () { throw new Error("boom"); } });
  assert(api.mbCEActionRun("t.throw").ok === true, "3.4 onDone 抛错不影响动作成功");
  api.mbCEActionRegister({ id: "t.off", label: "禁用动作", enabled: function () { return false; }, run: function () { return { ok: true }; } });
  assert(api.mbCEActionRun("t.off").ok === false, "3.5 enabled=false 拒绝执行");
  api.mbCEActionRegister({ id: "t.badon", label: "禁用异常", enabled: function () { throw new Error("x"); }, run: function () { return { ok: true }; } });
  assert(api.mbCEActionRun("t.badon").ok === false, "3.6 enabled 抛错按不可用处理");
  assert(api.mbCEActionRun("t.unknown").ok === false, "3.7 未知动作安全拒绝");
  switchTab(root, "player");
  const playerPane = root.querySelector('[data-pane="player"]');
  const offBtn = playerPane.querySelector('button[data-action-id="pg.all-off"]');
  assert(!!offBtn && offBtn.classList.contains("mce-danger") && offBtn.classList.contains("mce-red"), "3.8 危险按钮带 mce-danger / mce-red 样式类");
  assert((offBtn.getAttribute("aria-label") || "").indexOf("危险") !== -1 && (offBtn.title || "").indexOf("立即") !== -1, "3.9 危险按钮有无障碍名称与立即生效说明");
  assert(!!playerPane.querySelector(".mce-danger-note"), "3.10 危险区域有语义说明文案");
  api.mbCEPlayerGameAll(true);
  offBtn.click();
  assert(api.mbCEPlayerGameStatus().on === 0, "3.11 危险按钮点击仍直接生效（全关）");
  assert(!!V.mbCE_wrote["batch:pg-all-off"], "3.12 危险按钮点击写入留痕");
  assert(!!root.querySelector(".mce-quick-recent [data-quick-kind='recent']"), "3.13 写入后快捷卡立即出现最近写入");
  const recentCard = root.querySelector(".mce-quick-recent [data-quick-kind='recent']");
  recentCard.click();
  let row = root.querySelector('.mce-row[data-undo-key="batch:pg-all-off"]');
  assert(activeTab(root) === "global" && !!row && (row.classList.contains("mce-flash") || row.__scrolled === true), "3.14 最近写入卡跳转并高亮对应留痕行");
  /* 命令面板与页面按钮共用动作 */
  api.mbCEPlayerGameSet("all_stats_max", true);
  const openBtn = root.querySelector(".mce-header .mce-cmd-open");
  openBtn.click();
  const mask = root.querySelector(".mce-cmd-mask");
  const inp = mask.querySelector(".mce-cmd-inp");
  inp.value = "一键全关";
  inp.dispatchEvent(new window.Event("input", { bubbles: true }));
  const actionRow = Array.prototype.slice.call(mask.querySelectorAll(".mce-cmd-row")).filter(function (b) { return txt(b).indexOf("一键全关") !== -1; })[0];
  assert(!!actionRow && txt(actionRow).indexOf("动作") !== -1 && txt(actionRow).indexOf("危险") !== -1, "3.15 命令面板可搜到动作并标记危险");
  actionRow.click();
  assert(api.mbCEPlayerGameStatus().on === 0, "3.16 命令面板执行动作与页面按钮结果一致");
  assert(mask.getAttribute("data-open") === "0", "3.17 执行动作后命令面板关闭");
  openBtn.click();
  inp.value = "图书馆";
  inp.dispatchEvent(new window.Event("input", { bubbles: true }));
  const presetRow = Array.prototype.slice.call(mask.querySelectorAll(".mce-cmd-row")).filter(function (b) { return txt(b).indexOf("预设：图书馆") !== -1; })[0];
  assert(!!presetRow, "3.18 命令面板可搜到预设动作");
  presetRow.click();
  assert(api.mbCEPlayerGameStatus().on === 25, "3.19 预设动作经命令面板生效（25 项）");

  section("4. 状态条与诊断中心");
  V.mbCE_wrote = {}; V.mbCE_lock = []; V.purity = 100;
  api.mbCEDiagToggle(false);
  if (typeof api.mbCEDiagRefresh === "function") { api.mbCEDiagRefresh(); }
  const statusEl = root.querySelector(".mce-status");
  assert(statusEl.getAttribute("role") === "button" && statusEl.getAttribute("tabindex") === "0", "4.1 状态条可点击/键盘访问");
  statusEl.click();
  assert(diag.classList.contains("mce-on") && statusEl.getAttribute("aria-expanded") === "true", "4.2 点击状态条打开诊断面板");
  let snap = api.mbCEDiagSnapshot();
  assert(snap.runtime === 0 && snap.pool === 0 && snap.wrote === 0 && snap.locks === 0, "4.3 无错误/无写入计数全 0");
  assert((diag.querySelector(".mce-diag-head").textContent || "").indexOf("状态：正常") !== -1, "4.4 无错误时文案为状态：正常");
  assert((diag.querySelector('[data-diag-row="api"]').textContent || "").indexOf("已就绪") !== -1, "4.5 框架 API 状态已展示");
  api.mbCEPushError("diag-boom", "test");
  api.mbCEDiagRefresh();
  snap = api.mbCEDiagSnapshot();
  assert(snap.runtime >= 1 && (diag.querySelector(".mce-diag-head").textContent || "").indexOf("异常") !== -1, "4.6 有错误时文案变为异常并显示计数");
  assert((diag.querySelector('[data-diag-row="errors"]').textContent || "").indexOf("运行时错误 " + snap.runtime) !== -1, "4.7 错误计数行准确");
  const errBox = root.querySelector(".mce-errbox");
  const wasErrOpen = errBox.classList.contains("mce-on");
  diag.querySelector(".mce-diag-actions button").click();
  assert(errBox.classList.contains("mce-on") !== wasErrOpen, "4.8 诊断面板可一键打开错误箱");
  /* 清错误：状态条会回到已写入/正常 */
  if (typeof api.mbCEErrPoolClear === "function") { api.mbCEErrPoolClear(); }
  const clearBtn = Array.prototype.slice.call(errBox.querySelectorAll("button")).filter(function (b) { return txt(b).trim() === "清空"; })[0];
  if (clearBtn) { clearBtn.click(); }
  V.mbCE_wrote = { "cheat:demo:x": { type: "batch", path: "demo.x", t: Date.now() } };
  api.mbCEDiagRefresh();
  assert((diag.querySelector(".mce-diag-head").textContent || "").indexOf("状态：已写入") !== -1, "4.9 有写入时文案显示已写入");
  assert((diag.querySelector('[data-diag-row="wrote"]').textContent || "").indexOf("1") !== -1, "4.10 留痕数正确");
  V.mbCE_lock = [{ path: "purity", target: 500 }];
  api.mbCEDiagRefresh();
  assert((diag.querySelector('[data-diag-row="locks"]').textContent || "").indexOf("1") !== -1, "4.11 锁定数正确");
  diag.querySelector(".mce-diag-actions button:nth-child(2)").click();
  assert(mask.getAttribute("data-open") === "1" && mask.querySelector(".mce-cmd-inp").value === "诊断", "4.12 诊断命令按钮打开命令面板并填入诊断");
  const diagRow = Array.prototype.slice.call(mask.querySelectorAll(".mce-cmd-row")).filter(function (b) { return txt(b).indexOf("状态诊断") !== -1; })[0];
  assert(!!diagRow, "4.13 诊断命令搜索结果存在");
  diagRow.click();
  assert(diag.classList.contains("mce-on"), "4.14 执行诊断命令打开诊断面板");
  diag.querySelector(".mce-diag-actions button:nth-child(3)").click();
  assert(!diag.classList.contains("mce-on"), "4.15 收起诊断按钮关闭面板");
  statusEl.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
  assert(diag.classList.contains("mce-on"), "4.16 Enter 键可打开状态诊断");
  statusEl.dispatchEvent(new window.KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true }));
  assert(!diag.classList.contains("mce-on"), "4.17 空格键可关闭状态诊断");
  const oldMb = window.maplebirch;
  delete window.maplebirch;
  assert(api.mbCEDiagSnapshot().api.indexOf("未就绪") !== -1, "4.18 框架未加载时 API 状态显示未就绪");
  window.maplebirch = oldMb;

  section("5. 已修改 / 已锁定状态视图");
  V.mbCE_wrote = {}; V.mbCE_lock = []; V.purity = 100;
  switchTab(root, "global");
  let gpane = root.querySelector('[data-pane="global"]');
  let box = gpane.querySelector("[data-stateview]");
  assert(!!box && box.getAttribute("data-modified-count") === "0" && box.getAttribute("data-locked-count") === "0", "5.1 全局页存在状态视图且初始为空");
  assert(txt(box).indexOf("暂无已修改记录") !== -1 && txt(box).indexOf("暂无锁定项") !== -1, "5.2 空态提示正确");
  assert(api.mbCELockSet("purity", 500).ok, "5.3 建立锁定项");
  api.mbCEStateViewRefresh();
  box = root.querySelector("[data-stateview]");
  assert(box.getAttribute("data-locked-count") === "1" && box.getAttribute("data-modified-count") === "0", "5.4 锁定项单列，不计入已修改");
  const lockRow = box.querySelector('[data-statekind="locked"][data-statekey="purity"]');
  assert(!!lockRow && txt(lockRow).indexOf("当前 500") !== -1 && txt(lockRow).indexOf("前值 100") !== -1 && txt(lockRow).indexOf("目标 500") !== -1, "5.5 锁定行显示中文名/当前值/目标/首次前值与时间");
  lockRow.click();
  const targetLockRow = root.querySelector('[data-lockpath="purity"]');
  assert(!!targetLockRow && (targetLockRow.classList.contains("mce-flash") || targetLockRow.__scrolled === true), "5.6 点击锁定行跳回原面板并定位高亮");
  /* 非锁定写入 -> 已修改即时出现；回退后消失 */
  V.mbCE_wrote["maint:test"] = { type: "maint", path: "maint.x", before: 0, after: 1, t: Date.now() };
  api.mbCEStateViewRefresh();
  box = root.querySelector("[data-stateview]");
  assert(box.getAttribute("data-modified-count") === "1", "5.7 写入后已修改列表即时出现");
  const modRow = box.querySelector('[data-statekind="modified"]');
  assert(!!modRow && txt(modRow).indexOf("当前") !== -1 && txt(modRow).indexOf("首次前值") !== -1, "5.8 已修改行显示当前值/首次前值/时间");
  modRow.click();
  assert(activeTab(root) === "global", "5.9 点击已修改行跳回对应页签");
  delete V.mbCE_wrote["maint:test"];
  api.mbCEStateViewRefresh();
  box = root.querySelector("[data-stateview]");
  assert(box.getAttribute("data-modified-count") === "0", "5.10 回退后已修改列表消失");
  api.mbCELockRemove("purity");
  api.mbCEStateViewRefresh();
  assert(root.querySelector("[data-stateview]").getAttribute("data-locked-count") === "0", "5.11 取消锁定后锁定列表消失");
  /* 状态视图刷新无容器安全返回 */
  root.querySelector("[data-stateview]").remove();
  assert(api.mbCEStateViewRefresh() === false, "5.12 无状态视图容器时刷新安全返回");

  console.log("\n" + (failures ? "FAILURES: " + failures : "ALL PASS") + " / " + passes);
  process.exit(failures ? 1 : 0);
} catch (e) {
  console.error("EXCEPTION:", e && e.stack || e);
  process.exit(1);
}
})();
