"use strict";
/* PKG-C 回归测试（P05-01/02/03/04/05、P10-01/02/03/04）。
   环境：jsdom + eval 构建产物 javascript/maplebirchce.js；每条 finding 至少一条断言。
   跑法：node tests/fix_pkgC_regression.js */
const { JSDOM } = require("jsdom");
const fs = require("fs"), path = require("path");
const vm = require("vm");

let failures = 0, passes = 0;
function assert(cond, msg) {
  if (cond) { passes++; console.log("PASS: " + msg); }
  else { failures++; console.error("FAIL: " + msg); }
}
function section(n) { console.log("\n== " + n + " =="); }
function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

const jsPath = path.join(__dirname, "..", "javascript", "maplebirchce.js");
const SRC = path.join(__dirname, "..", "javascript", "src");
const productSrc = fs.readFileSync(jsPath, "utf8");
function src(rel) { return fs.readFileSync(path.join(SRC, rel), "utf8"); }

function baseV() {
  return {
    player: {}, passage: "Room", money: 10000, day: 10,
    physique: 100, physiquesize: 12000, willpower: 100, beauty: 100, awareness: 100,
    promiscuity: 100, exhibitionism: 100, deviancy: 100, purity: 1000, stress: 100,
    trauma: 100, pain: 100, tiredness: 100, arousal: 100, drugged: 1, drunk: 100,
    anxiety: 2, delinquency: 100, suspicion: 50, exposed: 1, demon: 0, angel: 0,
    fallenangel: 0, combat: 0, fame: { prostitution: 0, sex: 0, rape: 0, exhibitionism: 0, good: 0 },
    prof: { spray: 10, baton: 10, whip: 10, net: 10, pickaxe: 10 },
    skulduggery: 10, danceskill: 10, swimmingskill: 10, athletics: 10, tending: 10,
    housekeeping: 10, seductionskill: 10, oralskill: 10, chestskill: 10, handskill: 10,
    bottomskill: 10, penileskill: 10, vaginalskill: 10, analskill: 10, thighskill: 10,
    feetskill: 10, science: 10, maths: 10, english: 10, history: 10,
    NPCList: [{ name: "A", love: 0, health: 100 }, { name: "B", love: 0, health: 100, boss: true }]
  };
}

/* 构建一个隔离环境；persistedTab 写入持久化页签；record 收集 addEventListener 注册次数 */
function makeEnv(persistedTab, opts) {
  opts = opts || {};
  const dom = new JSDOM("<!DOCTYPE html><html><body><div id=\"story\"></div></body></html>", { pretendToBeVisual: true, url: "http://localhost/" });
  const window = dom.window;
  const document = window.document;
  const V = baseV();
  const State = { variables: V, passage: "Room", temporary: opts.temporary === undefined ? { traitLists: [{ title: "原版", traits: [] }] } : opts.temporary };
  const setupObj = { foodstuff: {}, bodyparts: [] };
  global.window = window; global.document = document; global.Node = window.Node;
  global.Element = window.Element; global.HTMLElement = window.HTMLElement;
  global.HTMLSelectElement = window.HTMLSelectElement;
  global.V = V; global.State = State; global.setup = setupObj; global.T = State.temporary;
  global.Story = { has: function () { return false; }, passages: [], size: 0, get: function () { return null; } };
  global.passage = function () { return "Room"; };
  global.localStorage = window.localStorage; global.sessionStorage = window.sessionStorage;
  window.localStorage.clear();
  window.maplebirch = { get: function () { return null; }, npc: { NPCNameList: ["Robin"] }, temporary: {} };
  window.modUtils = { getMod: function () { return null; } };
  global.Time = { days: 10, pass: function () {} };
  global.Macro = { _m: {}, add: function (n, c) { this._m[n] = c; }, get: function (n) { return this._m[n]; } };
  window.Macro = global.Macro;
  window.statChange = { money: function (x) { return x; }, pain: function (x) { return x; }, spray: function (x) { return x; }, suspicion: function (x) { return x; }, skill: function (t, x) { return x; } };
  global.statChange = window.statChange;
  window.currentSkillValue = function (skill) { return Number(V[skill]) || 0; };
  window.combatSkillCheck = function () { return true; };

  const reg = { doc: {}, win: {} };
  const origDocAdd = document.addEventListener.bind(document);
  const origWinAdd = window.addEventListener.bind(window);
  document.addEventListener = function (type, cb, opts2) { reg.doc[type] = (reg.doc[type] || 0) + 1; return origDocAdd(type, cb, opts2); };
  window.addEventListener = function (type, cb, opts2) { reg.win[type] = (reg.win[type] || 0) + 1; return origWinAdd(type, cb, opts2); };

  if (persistedTab) {
    window.localStorage.setItem("mbCE_ui_state_v1", JSON.stringify({ tab: persistedTab }));
  }
  eval(productSrc + "\n//# sourceURL=" + jsPath.replace(/\\/g, "/"));
  return { window: window, document: document, api: setupObj.mbStageCE, reg: reg, V: V, State: State, setup: setupObj, reeval: function () { eval(productSrc); } };
}

(async function main() {
try {
  /* ---------- P05-01 / P05-02：重复注入监听守卫 ---------- */
  section("P05-01 / P05-02 监听单次绑定守卫");
  const env = makeEnv(null);
  const docFirst = env.reg.doc["pointerdown"] || 0, readyFirst = env.reg.win["dol-ui-runtime-ready"] || 0;
  assert(docFirst >= 1, "P05-01 首次注入注册文档级 pointerdown 捕获监听");
  assert(readyFirst === 2, "P05-02 dol-ui-runtime-ready 仅两条（token + layout 各一，首次注入）");
  assert(!!env.window.__mbCEPressRingBound, "P05-01 pointerdown 守卫标志已置位（window 级，重复 eval 可生效）");
  assert(!!env.window.__mbCEHostTokenBound, "P05-02 token 同步监听守卫标志已置位");
  assert(!!env.window.__mbCEHostLayoutBound, "P05-02 布局同步监听守卫标志已置位");
  const compatSrc = src("07a-host-compat.js");
  assert(/!window\.__mbCEHostTokenBound/.test(compatSrc) && /!window\.__mbCEHostLayoutBound/.test(compatSrc), "P05-02 两条 schedule 内监听挂单次绑定守卫");
  env.reeval();
  assert((env.reg.doc["pointerdown"] || 0) === docFirst, "P05-01 重复 eval 不再叠加第二条 pointerdown 监听");
  assert((env.reg.win["dol-ui-runtime-ready"] || 0) === readyFirst, "P05-02 重复 eval 不再叠加第二条 dol-ui-runtime-ready 监听");
  /* 行为复核：再次注入后点一次匹配元素，只冒出一个涟漪节点 */
  env.api.open();
  const btn = env.document.querySelector(".mce-tabs button");
  if (btn) {
    btn.dispatchEvent(new env.window.MouseEvent("pointerdown", { bubbles: true, cancelable: true, button: 0, pointerType: "mouse" }));
    const rings = env.document.querySelectorAll("#mce-press-ring");
    assert(rings.length <= 1, "P05-01 一次点击只产生一个按压涟漪节点（实际 " + rings.length + "）");
  }

  /* ---------- P05-03：持久化页签白名单 ---------- */
  section("P05-03 页签 id 白名单校验");
  const envBad = makeEnv("ghost_tab");
  assert(envBad.api.mbCEUiState().tab === "char", "P05-03 载入脏页签 id 回落默认 char");
  envBad.api.mbCEUiSave({ tab: "removed_tab" });
  assert(envBad.api.mbCEUiState().tab === "char", "P05-03 保存非法页签 id 被拒绝，状态不被污染");
  const envOk = makeEnv("player");
  assert(envOk.api.mbCEUiState().tab === "player", "P05-03 合法页签 player 正常保留");

  /* ---------- P05-04：关闭面板焦点归还悬浮球 ---------- */
  section("P05-04 关面板焦点归还悬浮球");
  const envFocus = makeEnv(null);
  envFocus.api.open();
  const closeBtn = envFocus.document.querySelector(".mce-close");
  const toggle = envFocus.document.getElementById("mce-toggle");
  assert(!!closeBtn && !!toggle, "P05-04 关闭按钮与悬浮球均存在");
  closeBtn.focus();
  assert(envFocus.document.activeElement === closeBtn, "P05-04 关闭前焦点位于面板内关闭按钮");
  envFocus.api.close();
  await sleep(160);
  assert(envFocus.document.activeElement === toggle, "P05-04 关闭收尾后焦点归还悬浮球 #mce-toggle");

  /* ---------- P05-05：旧兜底死代码清除 + 旧名委派 ---------- */
  section("P05-05 主题选择器旧兜底死代码");
  const fxSrc = src("07a-shell3-fx.js");
  assert(fxSrc.indexOf("MCE_THEMES.forEach") === -1, "P05-05 旧四档兜底渲染循环已删除");
  assert(fxSrc.indexOf("mceThemePickerSync") === -1, "P05-05 无调用方的旧 sync 名已移除，不残留未用委派");
  assert(/function mceRenderThemePicker\(pane\)\s*\{[^}]*return mbCEThemePickerRender\(pane\);/.test(fxSrc), "P05-05 mceRenderThemePicker 旧名委派到新实现（08-npc-traits2.js 调用点保留兼容）");
  envFocus.api.open();
  const globalBtn = envFocus.document.querySelector('.mce-tabs button[data-tab="global"]');
  if (globalBtn) {
    globalBtn.click();
    const modeBtns = envFocus.document.querySelectorAll(".mce-theme-mode-btn");
    assert(modeBtns.length > 0, "P05-05 全局页主题选择器由新实现渲染（三态模式按钮存在）");
  }

  /* ---------- P10-01：legacy 分发接入注册表（player 不缺键） ---------- */
  section("P10-01 render() 分发走注册表，player 页签可重绘");
  const envPlayer = makeEnv("player");
  envPlayer.api.open();
  const playerPane = envPlayer.document.querySelector('[data-pane="player"]');
  const pgCards = playerPane ? playerPane.querySelectorAll(".mce-pg-card") : [];
  assert(pgCards.length > 0, "P10-01 存档页签=player 直接打开即渲染玩家的游戏卡片（未手动切页）");
  const expSrc = src("09-exports.js");
  assert(expSrc.indexOf("var paneRenders") === -1, "P10-01 本地 paneRenders 字面量已删除（单一真源注册表）");

  /* ---------- P10-02：分发路径错误隔离 ---------- */
  section("P10-02 render() 分发套 mbCESafeRender 错误隔离");
  assert(/mbCESafeRender\(\s*activeTab\s*,\s*fn\s*\)/.test(expSrc), "P10-02 render() 经 mbCESafeRender 分发，单页签抛错进错误池而非逃逸");
  /* 行为级：vm 加载真实 07a-shell2.js，让 char 页签渲染器抛错，断言异常不逃逸且错误池落 tab:char 条目 */
  (function () {
    const pool = [];
    const sb = vm.createContext({
      console: console,
      root: null,
      MCE_PANELS: [],
      mbCEEnhanceScope: function () {},
      mbCECatch: function (where, e) { pool.push({ where: String(where), msg: String((e && e.message) || e) }); }
    });
    vm.runInContext(fs.readFileSync(path.join(SRC, "07a-shell2.js"), "utf8"), sb, { filename: "07a-shell2.js" });
    let threw = false;
    try {
      sb.mbCESafeRender("char", function () { throw new Error("boom-tab-char"); });
    } catch (e) { threw = true; }
    assert(threw === false, "P10-02 渲染器抛错未逃逸 mbCESafeRender");
    assert(pool.length === 1 && pool[0].where === "tab:char",
      "P10-02 错误池出现 tab:char 条目（实际 " + JSON.stringify(pool.map(function (x) { return x.where; })) + "）");
    assert(/boom-tab-char/.test(pool[0].msg || ""), "P10-02 错误池条目携带异常消息");
    /* 正常渲染不写错误池 */
    sb.mbCESafeRender("global", function () {});
    assert(pool.length === 1, "P10-02 正常渲染不留错误条目");
  })();

  /* ---------- P10-03：主导出表逐分组 try/catch ---------- */
  section("P10-03 mountApi 逐分组隔离 + 错误池落痕");
  const exp2Src = src("09-exports2.js");
  assert(/mbStageCE\s*\|\|\s*\(\s*getSetup\(\)\.mbStageCE\s*=\s*\{\}\)/.test(exp2Src), "P10-03 挂载前先取/建 api 对象，不再整表替换");
  assert((exp2Src.match(/mbCECatch\(/g) || []).length >= 3, "P10-03 catch 分支逐键/整表/玩家组均调 mbCECatch 落错误池（非静默吞掉）");
  assert(typeof env.api.toggle === "function" && typeof env.api.open === "function" && typeof env.api.close === "function", "P10-03 主表基础键 toggle/open/close 已挂载");
  assert(env.api.mbCEPanelDefs().length === 10, "P10-03 注册表十页签导出完好");

  /* ---------- P10-04：enemyhealth 钩子归属标记 + 失败回流 ---------- */
  section("P10-04 enemyhealth 钩子归属识别与诊断回流");
  const envHook = makeEnv(null, { temporary: {} });
  const install = envHook.api.mbCEPlayerGameInstallEnemyHealthHook;
  assert(typeof install === "function", "P10-04 钩子安装器已对外暴露");
  const T = envHook.State.temporary;
  T.enemyhealth = 42;
  const okFirst = install();
  assert(okFirst === true, "P10-04 普通数值描述符安装成功");
  const desc = Object.getOwnPropertyDescriptor(T, "enemyhealth");
  assert(desc && typeof desc.get === "function" && desc.get.__mbCEPGAdv === true, "P10-04 自有 getter 带 __mbCEPGAdv 归属标记");
  assert(envHook.window.__mbCEPGEnemyHook === true, "P10-04 安装成功写 window 标记位");
  /* 重复安装：识别自有 getter，幂等返回 true，不重装 */
  assert(install() === true, "P10-04 重复安装识别自有 getter 并幂等返回");
  /* 第三方 foreign getter：无归属标记，不应误判已装 */
  const foreignT = {};
  Object.defineProperty(foreignT, "enemyhealth", { configurable: true, enumerable: true, get: function () { return 7; }, set: function () {} });
  envHook.State.temporary = foreignT; envHook.T = foreignT;
  const diagBefore = envHook.api.mbCEPlayerGameDiag();
  const okForeign = install();
  assert(okForeign === false, "P10-04 第三方 foreign getter 不被误判为本模组已装");
  const diagAfter = envHook.api.mbCEPlayerGameDiag();
  assert((diagAfter.enemyHook || 0) > (diagBefore.enemyHook || 0), "P10-04 foreign getter 失败计入诊断 enemyHook 计数");
  /* 不可配置描述符：安装失败并回流诊断 */
  const lockedT = {};
  Object.defineProperty(lockedT, "enemyhealth", { configurable: false, enumerable: true, value: 5 });
  envHook.State.temporary = lockedT; envHook.T = lockedT;
  const diagLockedBefore = envHook.api.mbCEPlayerGameDiag();
  const okLocked = install();
  assert(okLocked === false, "P10-04 不可配置描述符安装失败返回 false");
  const diagLockedAfter = envHook.api.mbCEPlayerGameDiag();
  assert((diagLockedAfter.enemyHook || 0) > (diagLockedBefore.enemyHook || 0), "P10-04 不可配置失败计入诊断 enemyHook 计数");

  console.log("\n" + (failures ? "FAILURES: " + failures : "ALL PASS") + " / " + passes);
  process.exit(failures ? 1 : 0);
} catch (e) {
  console.error("EXCEPTION:", e && e.stack || e);
  process.exit(1);
}
})();
