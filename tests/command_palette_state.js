/* 2026-12-22 UI 优化：全局命令面板（搜索页签 / 当前页分组与条目 / 快捷跳转）。
 * 覆盖：
 *   1) 头部搜索入口 + 遮罩 / 输入框焦点；空查询列页签；
 *   2) 查询过滤、键盘上下选择、Enter 跳转、最近访问落 localStorage；
 *   3) Ctrl+K 开关、Esc 只关搜索不关面板、点遮罩与关闭按钮；
 *   4) 当前页条目定位：折起分组自动展开并高亮；快捷跳转命令；错误日志命令；
 *   5) 无结果空态、坏缓存容错。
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
global.HTMLSelectElement = window.HTMLSelectElement;
window.HTMLElement.prototype.scrollIntoView = function () { this.__scrolled = true; };
window.matchMedia = function (q) {
  return { matches: false, media: q, onchange: null, addListener: function () {}, removeListener: function () {}, addEventListener: function () {}, removeEventListener: function () {}, dispatchEvent: function () { return false; } };
};

const V = {
  player: {}, scenePassages: [], mbCE_wrote: {},
  town_projects: { diving: 2, road: 1, bush: 0, bridge: 0, green: 0 },
  time: { day: 1, hour: 8 }, money: 100
};
global.V = V;
global.State = { variables: V, passage: "Room" };
global.setup = {};
global.Story = { has: function () { return false; }, passages: [], size: 0, get: function () { return null; } };
global.passage = function () { return "Room"; };
global.localStorage = window.localStorage;
global.sessionStorage = window.sessionStorage;
window.maplebirch = { get: function () { return null; }, npc: {}, temporary: {} };
window.modUtils = { getMod: function () { return null; } };
/* 坏缓存不得阻断启动；命中 mbCECmdRecentLoad 的 catch 分支 */
localStorage.setItem("mbCE_ui_state_v1", JSON.stringify({ tab: "char", placesTab: "stage", theme: "gold" }));
localStorage.setItem("mbCE_cmd_recent_v1", "{bad json");

const jsPath = path.join(__dirname, "..", "javascript", "maplebirchce.js");
if (!fs.existsSync(jsPath)) { console.error("FAIL: 缺构建产物 " + jsPath); process.exit(1); }
const SOURCE = fs.readFileSync(jsPath, "utf8");
eval(SOURCE + "\n//# sourceURL=" + jsPath.replace(/\\/g, "/"));
const api = setup.mbStageCE;

function ev(type, k) { return new window.KeyboardEvent(type, k || {}); }
function rowTexts(mask) {
  return Array.prototype.slice.call(mask.querySelectorAll(".mce-cmd-row")).map(function (b) { return b.textContent || ""; });
}
function findGroup(pane, word) {
  const gs = pane.querySelectorAll(".mce-group, .mce-grp");
  for (let i = 0; i < gs.length; i++) {
    const h = gs[i].querySelector(".mce-group-h, .mce-collapse-head");
    if (h && (h.textContent || "").indexOf(word) !== -1) { return gs[i]; }
  }
  return null;
}

(async function main() {
try {
  assert(!!api, "0.1 api 已挂载");
  api.open();
  const root = document.getElementById("mce-root");
  assert(!!root, "0.2 面板根已建立");

  section("1. 入口、遮罩与空查询");
  const openBtn = root.querySelector(".mce-header .mce-cmd-open");
  assert(!!openBtn, "1.1 头部有搜索入口按钮");
  assert((openBtn.textContent || "").indexOf("搜索") !== -1, "1.2 按钮文案为搜索");
  openBtn.click();
  const mask = root.querySelector(".mce-cmd-mask");
  const inp = mask && mask.querySelector(".mce-cmd-inp");
  assert(!!mask && mask.getAttribute("data-open") === "1", "1.3 点击后命令面板打开");
  assert(!!inp && document.activeElement === inp, "1.4 输入框自动获焦");
  const emptyRows = rowTexts(mask);
  assert(emptyRows.length >= 10 && emptyRows.some(function (t) { return t.indexOf("全局") !== -1; }), "1.5 空查询至少列出 10 个页签");

  section("2. 过滤、键盘选择、跳转与最近访问");
  inp.value = "地点";
  inp.dispatchEvent(new window.Event("input", { bubbles: true }));
  let rows = rowTexts(mask);
  assert(rows.length >= 1 && rows.some(function (t) { return t.indexOf("场景") !== -1; }), "2.1 查询「地点」命中场景页签");
  inp.dispatchEvent(ev("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }));
  inp.dispatchEvent(ev("keydown", { key: "ArrowUp", bubbles: true, cancelable: true }));
  inp.dispatchEvent(ev("keydown", { key: "Enter", bubbles: true, cancelable: true }));
  assert(mask.getAttribute("data-open") === "0", "2.2 Enter 激活并关闭命令面板");
  const active = root.querySelector(".mce-tabs button.mce-active");
  assert(!!active && active.getAttribute("data-tab") === "places", "2.3 已切换到场景页签（实得 " + (active && active.getAttribute("data-tab")) + "）");
  const recentRaw = localStorage.getItem("mbCE_cmd_recent_v1") || "";
  assert(recentRaw.indexOf("places") !== -1, "2.4 最近访问写入 localStorage（" + recentRaw + "）");

  section("3. Ctrl+K / Esc / 遮罩 / 关闭按钮");
  document.dispatchEvent(ev("keydown", { key: "k", ctrlKey: true, bubbles: true, cancelable: true }));
  assert(mask.getAttribute("data-open") === "1", "3.1 Ctrl+K 打开命令面板");
  const inp2 = mask.querySelector(".mce-cmd-inp");
  inp2.dispatchEvent(ev("keydown", { key: "Escape", bubbles: true, cancelable: true }));
  assert(mask.getAttribute("data-open") === "0", "3.2 Esc 先关闭命令面板");
  assert(root.classList.contains("mce-open"), "3.3 Esc 不误关整个面板");
  openBtn.click();
  mask.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
  assert(mask.getAttribute("data-open") === "0", "3.4 点击遮罩关闭");
  openBtn.click();
  const closeCmd = mask.querySelector(".mce-cmd-close");
  assert(!!closeCmd, "3.5 有命令面板关闭按钮");
  closeCmd.click();
  assert(mask.getAttribute("data-open") === "0", "3.6 关闭按钮生效");

  section("4. 当前页条目定位与自动展开");
  const pane = root.querySelector('[data-pane="places"]');
  const g = findGroup(pane, "市政改造");
  assert(!!g, "4.1 场景页存在市政改造分组");
  const gBody = g && g.querySelector(".mce-group-b, .mce-grp-body");
  const gHead = g && g.querySelector(".mce-group-h, .mce-collapse-head");
  if (gBody && gBody.getAttribute("data-collapsed") === "0") { gHead.click(); }
  assert(gBody && gBody.getAttribute("data-collapsed") === "1", "4.2 先手动收起市政改造分组");
  openBtn.click();
  const inp3 = mask.querySelector(".mce-cmd-inp");
  inp3.value = "市政改造";
  inp3.dispatchEvent(new window.Event("input", { bubbles: true }));
  const itemRow = Array.prototype.slice.call(mask.querySelectorAll(".mce-cmd-row")).filter(function (b) {
    return (b.textContent || "").indexOf("市政改造") !== -1;
  })[0];
  assert(!!itemRow, "4.3 查询命中当前页分组条目");
  itemRow.click();
  assert(mask.getAttribute("data-open") === "0", "4.4 点击条目后命令面板关闭");
  assert(gBody.getAttribute("data-collapsed") === "0", "4.5 折叠分组被自动展开");
  const g2 = findGroup(pane, "市政改造");
  const h2 = g2 && g2.querySelector(".mce-group-h, .mce-collapse-head");
  assert(!!h2 && (h2.__scrolled === true || h2.classList.contains("mce-flash")), "4.6 定位目标触发滚动 / 高亮");

  section("5. 快捷跳转 / 错误命令 / 空态");
  openBtn.click();
  const inp4 = mask.querySelector(".mce-cmd-inp");
  inp4.value = "主题";
  inp4.dispatchEvent(new window.Event("input", { bubbles: true }));
  const themeRow = Array.prototype.slice.call(mask.querySelectorAll(".mce-cmd-row")).filter(function (b) {
    return (b.textContent || "").indexOf("主题与外观") !== -1;
  })[0];
  assert(!!themeRow, "5.1 静态快捷跳转「主题与外观」可命中");
  themeRow.click();
  assert(root.querySelector(".mce-tabs button.mce-active").getAttribute("data-tab") === "global", "5.2 快捷跳转切到全局页");
  openBtn.click();
  const inp5 = mask.querySelector(".mce-cmd-inp");
  inp5.value = "错误日志";
  inp5.dispatchEvent(new window.Event("input", { bubbles: true }));
  const errRow = Array.prototype.slice.call(mask.querySelectorAll(".mce-cmd-row")).filter(function (b) {
    return (b.textContent || "").indexOf("错误日志") !== -1;
  })[0];
  assert(!!errRow, "5.3 错误日志命令可命中");
  const errBox = root.querySelector(".mce-errbox");
  const beforeErr = !!(errBox && errBox.classList.contains("mce-on"));
  if (errRow) { errRow.click(); }
  assert(mask.getAttribute("data-open") === "0", "5.4 命令执行后关闭面板");
  assert(!!errBox && errBox.classList.contains("mce-on") !== beforeErr, "5.5 错误日志命令切换错误框");
  openBtn.click();
  const inp6 = mask.querySelector(".mce-cmd-inp");
  inp6.value = "zzzz无结果zzzz";
  inp6.dispatchEvent(new window.Event("input", { bubbles: true }));
  assert(!!mask.querySelector(".mce-cmd-empty"), "5.6 无结果时显示空态");
  inp6.value = "";
  inp6.dispatchEvent(new window.Event("input", { bubbles: true }));
  const recentTexts = rowTexts(mask);
  assert(recentTexts.length >= 10 && recentTexts[0].indexOf("主题与外观") !== -1, "5.7 空查询时最近访问的具体跳转（主题与外观）排在前面");
  mask.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
  const gpane = root.querySelector('[data-pane="global"]');
  assert((gpane.textContent || "").indexOf("外观与面板") !== -1, "5.8 快捷跳转已渲染全局页并定位到外观区");

  section("6. 最近访问恢复 / 多词检索 / 重复打开 / 新旧分组展开");
  localStorage.setItem("mbCE_cmd_recent_v1", JSON.stringify([123, "x".repeat(30), "places", "bogus", "global", "mods", "outfit", "scenes", "char"]));
  openBtn.click();
  const firstRow = mask.querySelector(".mce-cmd-row");
  assert(!!firstRow && (firstRow.querySelector(".mce-cmd-row-main").textContent || "") === "场景" &&
    (firstRow.querySelector(".mce-cmd-row-sub").textContent || "") === "最近", "6.1 重开时加载最近访问并过滤坏项");
  const inp7 = mask.querySelector(".mce-cmd-inp");
  inp7.value = "地点 阶段";
  inp7.dispatchEvent(new window.Event("input", { bubbles: true }));
  assert(rowTexts(mask).some(function (t) { return t.indexOf("场景") !== -1; }), "6.2 多关键词（空格分词）可命中");
  openBtn.click();
  assert(mask.getAttribute("data-open") === "1", "6.3 面板已开时再点搜索不误关");
  const closeCmd2 = mask.querySelector(".mce-cmd-close");
  closeCmd2.click();
  assert(mask.getAttribute("data-open") === "0", "6.4 关闭恢复");

  const timeBf = Array.prototype.slice.call(gpane.querySelectorAll(".mce-blockfold")).filter(function (bf) {
    return (bf.textContent || "").indexOf("时间调节") !== -1;
  })[0];
  assert(!!timeBf, "6.5 全局页存在可折叠时间区块");
  timeBf.setAttribute("data-open", "0");
  openBtn.click();
  const inpTime = mask.querySelector(".mce-cmd-inp");
  inpTime.value = "时间调节";
  inpTime.dispatchEvent(new window.Event("input", { bubbles: true }));
  const timeRow = Array.prototype.slice.call(mask.querySelectorAll(".mce-cmd-row")).filter(function (b) {
    const k = b.querySelector(".mce-cmd-kind");
    return k && (k.textContent || "") === "条目";
  })[0];
  assert(!!timeRow, "6.6 折叠区块标题可被搜索命中");
  timeRow.click();
  assert(timeBf.getAttribute("data-open") === "1", "6.7 定位折叠区块时自动展开并高亮");

  const grp = gpane.querySelector(".mce-group");
  assert(!!grp, "6.8 全局页存在旧式 mce-group 分组");
  const gHead6 = grp.querySelector(".mce-group-h");
  const gBody6 = grp.querySelector(".mce-group-b");
  const gBf6 = grp.parentNode && grp.parentNode.closest ? grp.parentNode.closest(".mce-blockfold") : null;
  gBody6.setAttribute("data-collapsed", "1");
  if (gBf6) { gBf6.setAttribute("data-open", "0"); }
  openBtn.click();
  const inp8 = mask.querySelector(".mce-cmd-inp");
  inp8.value = gHead6.textContent;
  inp8.dispatchEvent(new window.Event("input", { bubbles: true }));
  const grpRow = Array.prototype.slice.call(mask.querySelectorAll(".mce-cmd-row")).filter(function (b) {
    const k = b.querySelector(".mce-cmd-kind");
    return k && (k.textContent || "") === "条目";
  })[0];
  assert(!!grpRow, "6.9 当前页分组头可被搜索命中");
  grpRow.click();
  assert(gBody6.getAttribute("data-collapsed") === "0", "6.10 定位到折叠分组头时自动展开");
  assert(!gBf6 || gBf6.getAttribute("data-open") === "1", "6.11 祖先折叠区块一并展开");

  const childRow = Array.prototype.slice.call(gBody6.querySelectorAll(".mce-row")).filter(function (el) {
    const tx = (el.textContent || "").replace(/\s+/g, " ").trim();
    return tx.length >= 2 && tx.length <= 90;
  })[0];
  if (childRow) {
    const childTx = childRow.textContent.replace(/\s+/g, " ").trim();
    gBody6.setAttribute("data-collapsed", "1");
    if (gBf6) { gBf6.setAttribute("data-open", "0"); }
    openBtn.click();
    const inp9 = mask.querySelector(".mce-cmd-inp");
    inp9.value = childTx;
    inp9.dispatchEvent(new window.Event("input", { bubbles: true }));
    const childPick = Array.prototype.slice.call(mask.querySelectorAll(".mce-cmd-row")).filter(function (b) {
      const k = b.querySelector(".mce-cmd-kind");
      return k && (k.textContent || "") === "条目";
    })[0];
    assert(!!childPick, "6.12 分组内条目可被命中");
    childPick.click();
    assert(gBody6.getAttribute("data-collapsed") === "0", "6.13 定位到分组内条目时祖先分组自动展开");
    assert(!gBf6 || gBf6.getAttribute("data-open") === "1", "6.14 祖先折叠区块随条目展开");
  }

  section("7. 边界与容错");
  openBtn.click();
  const inp10 = mask.querySelector(".mce-cmd-inp");
  inp10.value = "时间调节";
  inp10.dispatchEvent(new window.Event("input", { bubbles: true }));
  const timeRow2 = Array.prototype.slice.call(mask.querySelectorAll(".mce-cmd-row")).filter(function (b) {
    const k = b.querySelector(".mce-cmd-kind");
    return k && (k.textContent || "") === "条目";
  })[0];
  assert(!!timeRow2, "7.1 已展开区块标题仍可命中");
  if (timeRow2) { timeRow2.click(); }
  assert(timeBf.getAttribute("data-open") === "1", "7.2 已展开区块重复定位不误折叠");
  mask.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
  assert(mask.getAttribute("data-open") === "0", "7.3 关闭态再次点遮罩不抛错");
  localStorage.removeItem("mbCE_cmd_recent_v1");
  openBtn.click();
  assert(rowTexts(mask).length >= 10 && !Array.prototype.slice.call(mask.querySelectorAll(".mce-cmd-row-sub")).some(function (x) {
    return (x.textContent || "") === "最近";
  }), "7.4 本地无最近访问记录时只列全部页签");
  mask.querySelector(".mce-cmd-close").click();
  localStorage.setItem("mbCE_cmd_recent_v1", "{}");
  openBtn.click();
  assert(rowTexts(mask).length >= 10, "7.5 最近访问缓存不是数组时安全降级");
  mask.querySelector(".mce-cmd-close").click();

  console.log("\n" + (failures ? "FAILED " + failures : "ALL PASS") + " / " + passes);
  process.exit(failures ? 1 : 0);
} catch (e) {
  console.error("UNCAUGHT: " + (e && e.stack || e));
  process.exit(1);
}
})();