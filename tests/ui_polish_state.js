/* UI 优化清单回归（2026-12-24）
 * 覆盖 P0 可读性/主题、P1 排版层级/交互、P2 一致性/无障碍自动化。
 * 断言只看公共接缝：注入后的真实 CSS、API 状态、渲染 DOM 与读取到的 token 调色板。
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
function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

const dom = new JSDOM("<!DOCTYPE html><html><body><div id=\"story\"></div></body></html>", { pretendToBeVisual: true, url: "http://localhost/" });
const { window } = dom;
global.window = window;
global.document = window.document;
global.Node = window.Node;
global.Element = window.Element;
global.HTMLElement = window.HTMLElement;

let prefersLight = false;
const mqLightListeners = [];
window.matchMedia = function (q) {
  const light = q.indexOf("prefers-color-scheme: light") !== -1;
  return {
    get matches() { return light ? prefersLight : false; },
    media: q,
    onchange: null,
    addListener: function (fn) { if (light) { mqLightListeners.push(fn); } },
    removeListener: function () {},
    addEventListener: function (ev, fn) { if (light) { mqLightListeners.push(fn); } },
    removeEventListener: function () {},
    dispatchEvent: function () { return false; }
  };
};

const V = { player: {}, passage: "Room", mbCE_wrote: {}, mbCE_queue: [] };
global.V = V;
global.State = { variables: V, passage: "Room" };
global.setup = {};
global.Story = { has: function () { return false; }, passages: [], size: 0, get: function () { return null; } };
global.passage = function () { return "Room"; };
global.localStorage = window.localStorage;
global.sessionStorage = window.sessionStorage;
window.maplebirch = { get: function () { return null; }, npc: {} };
window.modUtils = { getMod: function () { return null; } };

const jsPath = path.join(__dirname, "..", "javascript", "maplebirchce.js");
if (!fs.existsSync(jsPath)) { console.error("FAIL: 缺构建产物 " + jsPath); process.exit(1); }
const SOURCE = fs.readFileSync(jsPath, "utf8");
eval(SOURCE + "\n//# sourceURL=" + jsPath.replace(/\\/g, "/"));
const api = setup.mbStageCE;

function domCss() {
  let out = "";
  document.querySelectorAll("style").forEach(function (s) { out += s.textContent + "\n"; });
  return out;
}
function lum(hex) {
  const v = parseInt(hex.slice(1), 16);
  const c = [v >> 16 & 255, v >> 8 & 255, v & 255].map(function (x) {
    x /= 255;
    return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function contrast(a, b) {
  const x = lum(a), y = lum(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

(async function main() {
try {
  assert(!!api, "0.1 setup.mbStageCE 已挂载");
  const root = document.getElementById("mce-root");
  assert(!!root, "0.2 面板容器已建立");

  section("1. 五主题与单一数据源（含浅色 paper）");
  assert(typeof api.mbCEThemePalette === "function", "1.1 暴露 mbCEThemePalette（token 对比度测试入口）");
  assert(typeof api.mbCESetThemeMode === "function" && typeof api.mbCEThemeMode === "function", "1.2 暴露三态主题模式 API");
  api.setTheme("paper");
  assert(api.getTheme() === "paper", "1.3 paper 是合法主题");
  assert(root.classList.contains("mce-theme-paper"), "1.4 #mce-root 挂 mce-theme-paper");
  assert(document.documentElement.getAttribute("data-mce-theme") === "paper", "1.5 html data-mce-theme=paper 同步");
  const css1 = domCss();
  assert(css1.indexOf("#mce-root.mce-theme-paper{") !== -1, "1.6 注入 CSS 有 paper token 规则");
  assert(css1.indexOf("--mce-accent-rgb:76,107,156") !== -1, "1.7 paper 暴露 --mce-accent-rgb");
  assert(css1.indexOf("--mce-gold-note:var(--mce-accent-note)") !== -1, "1.8 旧 --mce-gold-* 保留语义别名");
  assert(css1.indexOf(".mce-anchor-prompt.mce-theme-paper") !== -1, "1.9 锚定确认条有 paper 主题规则");
  assert(css1.indexOf("color-scheme:light") !== -1 && css1.indexOf("color-scheme:dark") !== -1, "1.10 原生控件 color-scheme 随主题切换");

  section("2. 主题模式三态：跟随主 UI / 跟随系统 / 手动");
  api.mbCESetThemeMode("host");
  assert(api.mbCEThemeMode() === "host", "2.1 切到 host 模式");
  assert(api.syncHostTokens() !== -1, "2.2 host 模式解除手动锁定（syncHostTokens 不再返回 -1）");
  api.mbCESetThemeMode("system");
  prefersLight = true;
  api.mbCESetThemeMode("system");
  assert(api.getTheme() === "paper", "2.3 system + 浅色偏好 → paper");
  prefersLight = false;
  mqLightListeners.forEach(function (fn) { fn({ matches: false }); });
  assert(api.getTheme() === "gold", "2.4 system 偏好变深色 → 回落深色主题 gold");
  api.setTheme("jade", false, true);
  assert(api.mbCEThemeMode() === "manual", "2.5 手动点主题 → 进入 manual 模式");
  assert(api.mbCEUiState().themeMode === "manual", "2.6 themeMode 持久化进 ui state");
  api.mbCESetThemeMode("host");
  assert(api.syncHostTokens() !== -1, "2.7 可重新回到 host 模式（恢复跟随入口）");

  section("3. WCAG 对比度（token 级回归门禁）");
  const themes = ["gold", "starry", "cyberpunk", "jade", "paper"];
  themes.forEach(function (t) {
    const p = api.mbCEThemePalette(t);
    assert(!!p && !!p["surface-1"], "3.0 " + t + " 调色板可读");
    const bgs = ["surface-2", "surface-3", "bg-ctl"].map(function (k) { return p[k]; }).filter(Boolean);
    const texts = ["txt-weak", "txt-dim", "txt-faint", "txt-note"].filter(function (k) { return !!p[k]; });
    let minTxt = 99;
    texts.forEach(function (tk) {
      bgs.forEach(function (bg) { minTxt = Math.min(minTxt, contrast(p[tk], bg)); });
    });
    assert(minTxt >= 4.5, "3.1 " + t + " 必要文字 token 对三层表面最低对比 " + minTxt.toFixed(2) + ":1 ≥ 4.5");
    const borderMin = Math.min(contrast(p["border-ctl"], p["surface-1"]), contrast(p["border-ctl"], p["surface-2"]));
    assert(borderMin >= 3, "3.2 " + t + " 控件边界对表面最低对比 " + borderMin.toFixed(2) + ":1 ≥ 3");
    const distinct = new Set(["surface-0", "surface-1", "surface-2", "surface-3"].map(function (k) { return (p[k] || "").toUpperCase(); }));
    assert(distinct.size >= 3, "3.3 " + t + " 表面层级至少 3 档不同颜色");
  });

  section("4. 焦点、控件状态、触控与可见帮助");
  assert(css1.indexOf(":focus-visible") !== -1 && css1.indexOf("outline:2px solid var(--mce-focus-ring)!important") !== -1, "4.1 全局 focus-visible 有 2px 可见焦点环");
  assert(css1.indexOf(".mce-inp:focus") !== -1 && css1.indexOf("box-shadow:0 0 0 3px var(--mce-focus-ring-soft)") !== -1, "4.2 输入类 focus 不再只改 1px 边框，补 3px 光晕");
  assert(css1.indexOf("@media (pointer:coarse)") !== -1 && css1.indexOf("--mce-touch-h:36px") !== -1 && css1.indexOf("min-height:var(--mce-touch-h)") !== -1, "4.3 触屏 36px 紧凑热区规则存在");
  assert(css1.indexOf("--mce-h-header:38px") !== -1 && css1.indexOf("--mce-tab-h:34px") !== -1 && css1.indexOf("--mce-row-h:30px") !== -1, "4.3a 头部 / 页签 / 行高基准已收紧");
  assert(css1.indexOf(".mce-btn-grid .mce-btn{width:100%;text-align:center;white-space:normal;line-height:1.3;padding:4px 7px}") !== -1 && css1.indexOf(".mce-row button{background:var(--mce-bg-ctl);color:var(--mce-txt-mid);border:1px solid var(--mce-border-ctl);border-radius:var(--mce-radius);padding:2px 7px;min-height:20px;") !== -1, "4.3b 网格按钮与行内按钮内边距 / 高度已缩小");
  assert(css1.indexOf(".mce-theme-pick{flex:1 1 120px;display:flex;align-items:center;gap:6px;min-width:112px;min-height:36px;padding:5px 8px;") !== -1, "4.3c 主题卡按钮已缩小");
  assert(css1.indexOf("font-size:16px") !== -1, "4.4 触屏输入框 16px 防 iOS 聚焦放大");
  assert(css1.indexOf(".mce-btn:disabled") !== -1 && css1.indexOf("cursor:not-allowed") !== -1, "4.5 禁用态有统一视觉与指针语义");
  const helpBox = document.createElement("div");
  const inp = document.createElement("input"); inp.className = "mce-inp"; inp.title = "支持相对调整：输入 +100 加 100，-20 减 20；上限不钳制"; helpBox.appendChild(inp);
  const iconBtn = document.createElement("button"); iconBtn.title = "关闭面板"; helpBox.appendChild(iconBtn);
  document.body.appendChild(helpBox);
  if (typeof api.mbCEEnhanceScope === "function") { api.mbCEEnhanceScope(helpBox); }
  assert(iconBtn.getAttribute("aria-label") === "关闭面板", "4.6 无文本图标按钮自动补 aria-label（title 兜底）");
  const helpBtn = helpBox.querySelector(".mce-help-btn");
  assert(!!helpBtn && typeof api.mbCEEnhanceScope === "function", "4.7 相对输入说明生成可见 ? 帮助按钮");
  if (helpBtn) {
    helpBtn.click();
    const tip = helpBox.querySelector(".mce-help-tip");
    assert(!!tip && tip.getAttribute("data-open") === "1" && tip.textContent.indexOf("+100") !== -1, "4.8 点击 ? 展开可见帮助文本（不只依赖悬停）");
  }
  api.renderPlayerGame();
  const favBtn = root.querySelector(".mce-pg-fav");
  assert(!!favBtn && !!favBtn.getAttribute("aria-label"), "4.9 收藏星按钮有可读 aria-label");

  section("5. 玩家页去硬编码金色与 opacity");
  const artSrc = fs.readFileSync(path.join(__dirname, "..", "javascript", "src", "07y-player-game-art.js"), "utf8");
  const uiSrc = fs.readFileSync(path.join(__dirname, "..", "javascript", "src", "07y-player-game-ui.js"), "utf8");
  assert(artSrc.indexOf("rgba(212,175,55") === -1 && uiSrc.indexOf("rgba(26,20,8") === -1, "5.1 玩家页金色/暖棕硬编码已清除");
  assert(artSrc.indexOf("opacity:.8") === -1 && artSrc.indexOf("opacity:.86") === -1 && artSrc.indexOf("opacity:.9") === -1, "5.2 玩家页文字 opacity 改为明确色阶");
  assert(css1.indexOf("--mce-pg-hero-1") !== -1, "5.3 玩家 hero 渐变走主题变量");

  section("6. 排版、字号与外观面板");
  assert(css1.indexOf("font-variant-numeric:tabular-nums") !== -1, "6.1 数值/计数使用等宽数字");
  assert(css1.indexOf("system-ui") !== -1 && css1.indexOf("'Noto Serif SC'") !== -1, "6.2 正文无衬线与标题衬线分工明确");
  assert(css1.indexOf("--mce-space-1:4px") !== -1 && css1.indexOf("--mce-radius-xs:4px") !== -1, "6.3 4/8/12/16 间距与圆角 token 存在");
  if (typeof api.mbCESetFontScale === "function") {
    assert(api.mbCESetFontScale("lg") === "lg", "6.4 字号档位可切到大号");
    assert(document.documentElement.getAttribute("data-mce-font") === "lg", "6.5 html data-mce-font=lg 同步");
    assert(api.mbCEUiState().fontScale === "lg", "6.6 字号档位持久化");
    api.mbCESetFontScale("bogus");
    assert(api.mbCEUiState().fontScale === "lg", "6.7 非法字号档位不覆盖");
  } else { assert(false, "6.4 暴露 mbCESetFontScale"); }
  assert(css1.indexOf('[data-mce-font="lg"]') !== -1 && css1.indexOf("--mce-font-scale:1.12") !== -1, "6.8 字号档位有 CSS 变量映射");
  assert(css1.indexOf(".mce-theme-pick-row") !== -1 && css1.indexOf(".mce-swatch") !== -1, "6.9 主题选择器带色票样式");

  section("7. 主题选择器 DOM 与面板调宽/吸顶");
  api.mbCEUiSave({ theme: "gold" });
  api.setTheme("gold");
  api.renderGlobal();
  const pane = root.querySelector('[data-pane="global"]');
  const picks = pane ? pane.querySelectorAll(".mce-theme-pick") : [];
  assert(picks.length === 5, "7.1 主题选择器 5 档（实得 " + picks.length + "）");
  assert(picks.length && picks[0].querySelectorAll(".mce-swatch").length >= 3, "7.2 每档含 ≥3 个色票");
  assert(picks.length && picks[0].getAttribute("aria-pressed") === "true", "7.3 当前主题 aria-pressed=true");
  const modeBtns = pane ? pane.querySelectorAll(".mce-theme-mode-btn") : [];
  assert(modeBtns.length === 3, "7.4 主题模式三态按钮存在");
  if (picks.length) {
    picks[4].click();
    assert(api.getTheme() === "paper" && api.mbCEThemeMode() === "manual", "7.5 点 paper 切换并进入 manual");
  }
  const resizer = root.querySelector(".mce-resizer");
  assert(!!resizer, "7.6 存在面板拖宽把手");
  if (typeof api.mbCEPanelResizeSet === "function") {
    assert(api.mbCEPanelResizeSet(520) === 520, "7.7 面板宽度可设 520");
    assert(root.style.getPropertyValue("--mce-panel-w") === "520px", "7.8 宽度写入 --mce-panel-w");
    assert(api.mbCEPanelResizeSet(999) === 600 && api.mbCEPanelResizeSet(100) === 360, "7.9 宽度钳制 360–600");
    assert(api.mbCEPanelResizeReset() === 430, "7.10 可复位 430");
  } else { assert(false, "7.7 暴露 mbCEPanelResizeSet"); }
  assert(css1.indexOf(".mce-pg-toolbar{position:sticky") !== -1, "7.11 玩家页工具栏吸顶规则存在");

  section("8. P2：空态、原生控件、高对比与减少透明");
  if (typeof api.mbCEEmptyState === "function") {
    const emp = api.mbCEEmptyState("暂无收藏", "点击卡片右上角 ☆ 收藏");
    assert(emp && emp.classList.contains("mce-empty") && emp.textContent.indexOf("暂无收藏") !== -1, "8.1 统一空态组件含标题");
    assert(emp.textContent.indexOf("点击卡片右上角") !== -1, "8.2 空态给出下一步动作");
  } else { assert(false, "8.1 暴露 mbCEEmptyState"); }
  api.renderPlayerGame();
  const ppane = root.querySelector('[data-pane="player"]');
  const search = ppane ? ppane.querySelector(".mce-pg-search") : null;
  assert(!!search, "8.3 玩家页搜索框存在");
  if (search) {
    search.value = "__no_such_ability__";
    search.dispatchEvent(new window.Event("input"));
    assert(!!ppane.querySelector(".mce-pg-empty"), "8.4 玩家页无匹配时显示统一空态");
    search.value = "";
    search.dispatchEvent(new window.Event("input"));
    assert(!ppane.querySelector(".mce-pg-empty"), "8.5 清空搜索后空态移除");
  }
  assert(css1.indexOf("scrollbar-gutter:stable") !== -1, "8.6 滚动区 scrollbar-gutter:stable");
  assert(css1.indexOf("accent-color:var(--mce-accent)") !== -1, "8.7 checkbox/radio 跟随主题 accent");
  assert(css1.indexOf("@media (prefers-contrast:more)") !== -1 && css1.indexOf("data-mce-contrast=\"1\"") !== -1, "8.8 系统高对比与界面高对比开关均有 CSS");
  if (typeof api.mbCESetHighContrast === "function") {
    assert(api.mbCESetHighContrast("1") === "1", "8.9 高对比开关可开启");
    assert(document.documentElement.getAttribute("data-mce-contrast") === "1", "8.10 html data-mce-contrast=1 同步");
    api.mbCESetHighContrast("0");
    assert(document.documentElement.getAttribute("data-mce-contrast") === "off", "8.11 关闭写 off");
  } else { assert(false, "8.9 暴露 mbCESetHighContrast"); }

  section("9. 收尾");
  api.mbCESetThemeMode("host");
  api.setTheme("gold");
  await sleep(20);
  console.log("\n--- 汇总 ---");
  console.log("PASS " + passes + " / FAIL " + failures);
  if (failures) { process.exit(1); }
} catch (e) {
  console.error("FAIL: 未捕获异常", e && e.stack || e);
  process.exit(1);
}
})();