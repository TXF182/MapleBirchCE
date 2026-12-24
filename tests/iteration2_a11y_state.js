/* 2026-12-24 迭代优化二轮验收：
   1) 状态实时播报（独立 aria-live 区域）+ 错误徽标 aria-label / aria-expanded；
   2) 折叠组 / 区块头 aria-expanded 同步；
   3) 帮助提示单开、点外部 / Esc 关闭；
   4) 主题选择器方向键与 roving tabindex；
   5) 面板拖宽 aria-valuenow 与窗口变窄自动钳制；
   6) 玩家页「仅已开启」筛选、清除筛选动作、重绘后焦点保持；
   7) 命令面板最近记录记住具体跳转/动作（兼容旧页签字符串）；
   8) 回退中心空态统一为 .mce-empty。 */
"use strict";
const { JSDOM } = require("jsdom");
const fs = require("fs"), path = require("path");
let failures = 0, passes = 0;
function assert(cond, msg) {
  if (cond) { passes++; console.log("PASS: " + msg); }
  else { failures++; console.error("FAIL: " + msg); }
}
function section(n) { console.log("\n== " + n + " =="); }
function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

const dom = new JSDOM("<!DOCTYPE html><html><body><div id=\"story\"></div></body></html>", { pretendToBeVisual: true, url: "http://localhost/" });
const { window } = dom;
global.window = window; global.document = window.document; global.Node = window.Node; global.Element = window.Element;
global.HTMLElement = window.HTMLElement; global.HTMLSelectElement = window.HTMLSelectElement;
window.HTMLElement.prototype.scrollIntoView = function () { this.__scrolled = true; };
window.matchMedia = function (q) { return { matches: false, media: q, onchange: null, addListener: function () {}, removeListener: function () {}, addEventListener: function () {}, removeEventListener: function () {}, dispatchEvent: function () { return false; } }; };
const V = { player: { purity: 100 }, scenePassages: [], mbCE_wrote: {}, town_projects: { diving: 2, road: 1 }, time: { day: 1, hour: 8 }, money: 100 };
global.V = V; global.State = { variables: V, passage: "Room" }; global.setup = {};
global.Story = { has: function () { return false; }, passages: [], size: 0, get: function () { return null; } };
global.passage = function () { return "Room"; };
global.localStorage = window.localStorage; global.sessionStorage = window.sessionStorage;
localStorage.clear();
window.maplebirch = { get: function () { return null; }, npc: {}, temporary: {} };
window.modUtils = { getMod: function () { return null; } };
const jsPath = path.join(__dirname, "..", "javascript", "maplebirchce.js");
eval(fs.readFileSync(jsPath, "utf8") + "\n//# sourceURL=" + jsPath.replace(/\\/g, "/"));
const api = setup.mbStageCE;
function txt(el) { return (el && el.textContent) || ""; }
function switchTab(root, id) { const b = root.querySelector('.mce-tabs button[data-tab="' + id + '"]'); if (b) { b.click(); } }
function visibleCards(pane) { return Array.prototype.slice.call(pane.querySelectorAll(".mce-pg-card")).filter(function (c) { return c.style.display !== "none"; }).length; }
function key(node, k, extra) { return new window.KeyboardEvent("keydown", Object.assign({ key: k, bubbles: true, cancelable: true }, extra || {})); }
function domCss() { let out = ""; document.querySelectorAll("style").forEach(function (s) { out += s.textContent + "\n"; }); return out; }

(async function main() {
try {
  api.open();
  const root = document.getElementById("mce-root");
  assert(!!root && !!api, "0.1 面板与 API 就绪");

  section("1. 状态播报与错误徽标语义");
  const live = root.querySelector(".mce-live");
  assert(!!live && live.getAttribute("role") === "status" && live.getAttribute("aria-live") === "polite" && live.getAttribute("aria-atomic") === "true", "1.1 独立 live region 存在且 role=status / aria-live=polite / aria-atomic=true");
  assert(domCss().indexOf(".mce-live{") !== -1, "1.2 live region 有视觉隐藏样式");
  const ar = api.mbCEActionRun("pg.all-off");
  assert(ar && ar.ok === true, "1.3 触发一次状态栏更新");
  assert(txt(root.querySelector(".mce-live")) === txt(root.querySelector(".mce-status")) && txt(root.querySelector(".mce-live")).indexOf("一键全关") !== -1, "1.4 setStatus 同步写入 live region");
  api.mbCEPushError("迭代测试错误", "iteration2");
  await sleep(260);
  const errBtn = root.querySelector(".mce-errbtn");
  assert(!!errBtn && (errBtn.getAttribute("aria-label") || "").indexOf("错误") !== -1 && (errBtn.getAttribute("aria-label") || "").indexOf("1") !== -1, "1.5 错误徽标带可读 aria-label（含条数）");
  assert(errBtn.getAttribute("aria-expanded") === "false", "1.6 错误箱初始 aria-expanded=false");
  errBtn.click();
  assert(root.querySelector(".mce-errbox").classList.contains("mce-on") && errBtn.getAttribute("aria-expanded") === "true", "1.7 打开错误箱同步 aria-expanded=true");
  errBtn.click();
  assert(!root.querySelector(".mce-errbox").classList.contains("mce-on") && errBtn.getAttribute("aria-expanded") === "false", "1.8 收起错误箱同步 aria-expanded=false");

  section("2. 折叠头 aria-expanded");
  switchTab(root, "player");
  let pane = root.querySelector('[data-pane="player"]');
  const foldHead = pane.querySelector(".mce-group-fold-head");
  const foldBody = foldHead && foldHead.parentNode ? foldHead.parentNode.querySelector(".mce-group-b") : null;
  assert(!!foldHead && foldBody && foldHead.getAttribute("aria-expanded") === (foldBody.getAttribute("data-collapsed") === "1" ? "false" : "true"), "2.1 二级分组头 aria-expanded 与折叠态一致");
  const beforeFold = foldBody.getAttribute("data-collapsed");
  foldHead.click();
  assert(foldBody.getAttribute("data-collapsed") !== beforeFold && foldHead.getAttribute("aria-expanded") === (foldBody.getAttribute("data-collapsed") === "1" ? "false" : "true"), "2.2 点击折叠后 aria-expanded 立即翻转");
  switchTab(root, "global");
  pane = root.querySelector('[data-pane="global"]');
  const secFold = pane.querySelector(".mce-blockfold");
  const secHead = secFold ? secFold.querySelector(".mce-sec-head") : null;
  assert(!!secHead && secHead.getAttribute("aria-expanded") === (secFold.getAttribute("data-open") === "1" ? "true" : "false"), "2.3 区块折叠头 aria-expanded 与 data-open 一致");
  const beforeOpen = secFold.getAttribute("data-open");
  secHead.click();
  assert(secFold.getAttribute("data-open") !== beforeOpen && secHead.getAttribute("aria-expanded") === (secFold.getAttribute("data-open") === "1" ? "true" : "false"), "2.4 点击区块折叠后 aria-expanded 翻转");

  section("3. 帮助提示单开与外点 / Esc 关闭");
  const helpBox = document.createElement("div");
  [["相对数值", "第一段帮助 +100"], ["锁定目标", "第二段帮助保持数值"]].forEach(function (it) {
    const i = document.createElement("input"); i.className = "mce-inp"; i.title = it[1]; i.placeholder = it[0]; helpBox.appendChild(i);
  });
  document.body.appendChild(helpBox);
  api.mbCEEnhanceScope(helpBox);
  const hbtns = helpBox.querySelectorAll(".mce-help-btn");
  const tips = helpBox.querySelectorAll(".mce-help-tip");
  assert(hbtns.length === 2 && tips.length === 2, "3.1 两个说明字段各生成帮助按钮与提示");
  hbtns[0].click();
  assert(tips[0].getAttribute("data-open") === "1" && hbtns[0].getAttribute("aria-expanded") === "true", "3.2 点击 ? 展开第一条说明");
  hbtns[1].click();
  assert(tips[0].getAttribute("data-open") === "0" && tips[1].getAttribute("data-open") === "1" && hbtns[0].getAttribute("aria-expanded") === "false", "3.3 打开第二条时自动收起第一条（单开）");
  document.body.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
  assert(tips[1].getAttribute("data-open") === "0" && hbtns[1].getAttribute("aria-expanded") === "false", "3.4 点击外部关闭已展开说明");
  hbtns[0].click();
  assert(tips[0].getAttribute("data-open") === "1", "3.5 再次展开说明");
  document.dispatchEvent(key(document.body, "Escape"));
  assert(tips[0].getAttribute("data-open") === "0" && root.classList.contains("mce-open"), "3.6 Esc 关闭说明但不关闭主面板");
  helpBox.parentNode.removeChild(helpBox);

  section("4. 主题选择器方向键与 roving tabindex");
  api.mbCESetThemeMode("manual");
  api.setTheme("gold");
  api.renderGlobal();
  pane = root.querySelector('[data-pane="global"]');
  let picks = pane.querySelectorAll(".mce-theme-pick");
  assert(picks.length === 5 && picks[0].tabIndex === 0 && picks[1].tabIndex === -1 && picks[4].tabIndex === 0, "4.1 当前主题色卡 tabIndex=0，其余 -1；无选中项的浅色行首卡可 Tab 进入");
  picks[0].focus();
  picks[0].dispatchEvent(key(picks[0], "ArrowRight"));
  picks = root.querySelector('[data-pane="global"]').querySelectorAll(".mce-theme-pick");
  assert(api.getTheme() === "starry" && document.activeElement === picks[1] && picks[1].tabIndex === 0 && picks[0].tabIndex === -1, "4.2 ArrowRight 切到下一主题、移动焦点并更新 roving tabindex");
  picks[1].dispatchEvent(key(picks[1], "End"));
  picks = root.querySelector('[data-pane="global"]').querySelectorAll(".mce-theme-pick");
  assert(api.getTheme() === "jade" && document.activeElement === picks[3], "4.3 End 跳到本组末档青瓷并聚焦");
  picks[3].dispatchEvent(key(picks[3], "Home"));
  picks = root.querySelector('[data-pane="global"]').querySelectorAll(".mce-theme-pick");
  assert(api.getTheme() === "gold" && document.activeElement === picks[0] && picks[0].tabIndex === 0 && picks[4].tabIndex === 0, "4.4 Home 回到本组首档并同步 roving tabindex");

  section("5. 面板拖宽 ARIA 与窗口变窄钳制");
  const resizer = root.querySelector(".mce-resizer");
  assert(!!resizer && resizer.getAttribute("aria-valuemin") === "360" && resizer.getAttribute("aria-valuemax") === "600", "5.1 拖宽把手有 aria-valuemin/max");
  api.mbCEPanelResizeSet(520);
  assert(resizer.getAttribute("aria-valuenow") === "520", "5.2 set 后 aria-valuenow 同步 520");
  const origW = window.innerWidth;
  try {
    Object.defineProperty(window, "innerWidth", { value: 400, configurable: true, writable: true });
  } catch (eW) {}
  root.dispatchEvent(new window.Event("resize"));
  window.dispatchEvent(new window.Event("resize"));
  await sleep(10);
  assert(root.style.getPropertyValue("--mce-panel-w") === "388px" && resizer.getAttribute("aria-valuenow") === "388", "5.3 窗口缩到 400px 时面板宽度自动钳制到 388px");
  try {
    Object.defineProperty(window, "innerWidth", { value: origW, configurable: true, writable: true });
  } catch (eW2) {}
  window.dispatchEvent(new window.Event("resize"));
  api.mbCEPanelResizeReset();

  section("6. 玩家页仅已开启筛选、清除筛选与焦点保持");
  api.mbCEPlayerGameAll(false);
  V.mbCE_playerGame.filter = "";
  V.mbCE_playerGame.favOnly = 0;
  V.mbCE_playerGame.activeOnly = 0;
  V.mbCE_playerGame.fav = {};
  switchTab(root, "player");
  pane = root.querySelector('[data-pane="player"]');
  let activeBtn = pane.querySelector(".mce-pg-activeonly");
  assert(!!activeBtn && activeBtn.getAttribute("aria-pressed") === "false" && txt(activeBtn).indexOf("仅已开启") !== -1, "6.1 仅已开启按钮存在且默认关闭");
  activeBtn.click();
  pane = root.querySelector('[data-pane="player"]');
  assert(V.mbCE_playerGame.activeOnly === 1 && visibleCards(pane) === 0, "6.2 开启仅已开启后写入状态且 0 张卡可见");
  assert(txt(pane.querySelector(".mce-pg-count")).indexOf("已开启 0 / 63") !== -1, "6.3 计数切换为已开启 0 / 63");
  const emp0 = pane.querySelector(".mce-pg-empty");
  assert(!!emp0 && txt(emp0).indexOf("暂无已开启能力") !== -1 && txt(emp0).indexOf("清除筛选") !== -1, "6.4 无已开启能力时显示统一空态与清除筛选动作");
  api.mbCEPlayerGameSet("fate_driver", true);
  api.renderPlayerGame();
  pane = root.querySelector('[data-pane="player"]');
  assert(visibleCards(pane) === 1 && txt(pane.querySelector(".mce-pg-count")).indexOf("已开启 1 / 63") !== -1, "6.5 开启 1 项后仅已开启显示 1 张卡");
  const search = pane.querySelector(".mce-pg-search");
  search.value = "__no_such__";
  search.dispatchEvent(new window.Event("input", { bubbles: true }));
  pane = root.querySelector('[data-pane="player"]');
  const clearBtn = pane.querySelector(".mce-pg-empty .mce-empty-action");
  assert(!!clearBtn, "6.6 搜索+筛选无结果时提供清除筛选按钮");
  clearBtn.click();
  pane = root.querySelector('[data-pane="player"]');
  assert(V.mbCE_playerGame.activeOnly === 0 && V.mbCE_playerGame.favOnly === 0 && V.mbCE_playerGame.filter === "" && visibleCards(pane) === 63 && pane.querySelector(".mce-pg-search").value === "", "6.7 清除筛选复位关键词/收藏/仅已开启并恢复全部 63 张卡");
  V.mbCE_playerGame.activeOnly = "yes";
  assert(api.mbCEPlayerGameState().activeOnly === 0, "6.8 脏 activeOnly 归一化为 0");
  api.renderPlayerGame();
  pane = root.querySelector('[data-pane="player"]');
  const sw0 = pane.querySelector('.mce-pg-card[data-pg-id="fate_driver"] .mce-pg-sw');
  assert(!!sw0 && (sw0.getAttribute("data-mce-focus-key") || "").indexOf("fate_driver") !== -1, "6.9 卡片开关带 data-mce-focus-key");
  const secEl = pane.querySelector(".mce-blockfold");
  if (secEl && secEl.getAttribute("data-open") === "0") { secEl.querySelector(".mce-sec-head").click(); }
  const grpEl = sw0.closest(".mce-group");
  const grpBody = grpEl && grpEl.querySelector(".mce-group-b");
  if (grpBody && grpBody.getAttribute("data-collapsed") === "1") { grpEl.querySelector(".mce-group-head, .mce-group-h").click(); }
  sw0.focus();
  sw0.click();
  pane = root.querySelector('[data-pane="player"]');
  const sw1 = pane.querySelector('.mce-pg-card[data-pg-id="fate_driver"] .mce-pg-sw');
  assert(document.activeElement === sw1 && sw1.getAttribute("aria-pressed") === "false", "6.10 重绘后焦点回到同一能力开关");
  const favBtn0 = pane.querySelector(".mce-pg-favonly");
  favBtn0.focus();
  favBtn0.click();
  pane = root.querySelector('[data-pane="player"]');
  assert(document.activeElement === pane.querySelector(".mce-pg-favonly"), "6.11 重绘后焦点回到筛选按钮");
  pane.querySelector(".mce-pg-favonly").click();
  api.mbCEPlayerGameSet("fate_driver", false);

  section("7. 命令面板最近记录记住具体跳转与动作");
  localStorage.removeItem("mbCE_cmd_recent_v1");
  const openBtn = root.querySelector(".mce-header .mce-cmd-open");
  openBtn.click();
  const mask = root.querySelector(".mce-cmd-mask");
  let inp = mask.querySelector(".mce-cmd-inp");
  inp.value = "主题";
  inp.dispatchEvent(new window.Event("input", { bubbles: true }));
  const themeRow = Array.prototype.slice.call(mask.querySelectorAll(".mce-cmd-row")).filter(function (b) { return txt(b).indexOf("主题与外观") !== -1; })[0];
  themeRow.click();
  let raw = localStorage.getItem("mbCE_cmd_recent_v1") || "";
  assert(raw.indexOf("jump:global:主题与外观") !== -1, "7.1 快捷跳转最近记录保存具体 key");
  openBtn.click();
  let rows = mask.querySelectorAll(".mce-cmd-row");
  assert(rows.length && txt(rows[0]).indexOf("主题与外观") !== -1 && txt(rows[0].querySelector(".mce-cmd-row-sub")) === "最近", "7.2 空查询时最近使用的跳转排第一");
  inp = mask.querySelector(".mce-cmd-inp");
  inp.value = "爽玩";
  inp.dispatchEvent(new window.Event("input", { bubbles: true }));
  const actRow = Array.prototype.slice.call(mask.querySelectorAll(".mce-cmd-row")).filter(function (b) { return txt(b).indexOf("爽玩") !== -1; })[0];
  actRow.click();
  raw = localStorage.getItem("mbCE_cmd_recent_v1") || "";
  assert(raw.indexOf("action:pg.mode.fun") !== -1, "7.3 动作最近记录保存具体 action id");
  openBtn.click();
  rows = mask.querySelectorAll(".mce-cmd-row");
  assert(rows.length && txt(rows[0]).indexOf("爽玩") !== -1 && txt(rows[0].querySelector(".mce-cmd-row-sub")) === "最近", "7.4 空查询时最近使用的动作排第一");
  mask.querySelector(".mce-cmd-close").click();
  localStorage.setItem("mbCE_cmd_recent_v1", JSON.stringify(["places", "bogus"]));
  openBtn.click();
  rows = mask.querySelectorAll(".mce-cmd-row");
  assert(txt(rows[0]).indexOf("场景") !== -1 && txt(rows[0].querySelector(".mce-cmd-row-sub")) === "最近", "7.5 旧版纯页签字符串仍兼容");
  mask.querySelector(".mce-cmd-close").click();

  section("8. 回退中心空态统一");
  V.mbCE_wrote = {};
  api.renderGlobal();
  pane = root.querySelector('[data-pane="global"]');
  const undoEmp = pane.querySelector(".mce-undo-empty");
  assert(!!undoEmp && undoEmp.classList.contains("mce-empty") && txt(undoEmp).indexOf("暂无写入留痕") !== -1, "8.1 回退中心空清单使用统一 .mce-empty");

  console.log("\n" + (failures ? "FAILURES: " + failures : "ALL PASS") + " / " + passes);
  process.exit(failures ? 1 : 0);
} catch (e) {
  console.error("EXCEPTION:", e && e.stack || e);
  process.exit(1);
}
})();