/* 移动端面板触摸滚动与滚动性能回归（2026-12-25）
 * 现场问题：手机上手指上下滑动无效，只能拖右侧滚动条；且滚动卡顿。
 * 取证根因：v2.5.8 给 .mce-pane 加了 overflow-y:auto + overscroll-behavior:contain，
 * 在 .mce-body 内又造了一层滚动容器，触摸手势被内层 contain 截断，无法链式传给 .mce-body。
 * 本测试锁死：单层滚动容器、触摸滚动属性、手机/触屏降载（关闭 backdrop-filter 与正文纹理）、
 * 窄屏保持全屏铺满且隐藏拖宽把手、触摸不再生成高开销按压涟漪。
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

window.matchMedia = function (q) {
  return {
    matches: false, media: q, onchange: null,
    addListener: function () {}, removeListener: function () {},
    addEventListener: function () {}, removeEventListener: function () {},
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

function domCss() {
  let out = "";
  document.querySelectorAll("style").forEach(function (s) { out += s.textContent + "\n"; });
  return out;
}
function rulesFor(css, selector) {
  const esc = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(esc + "\\{([^}]*)\\}", "g");
  const out = [];
  let m;
  while ((m = re.exec(css))) { out.push(m[1]); }
  return out;
}

(function main() {
try {
  assert(!!setup.mbStageCE, "0.1 setup.mbStageCE 已挂载");
  const css = domCss();
  const root = document.getElementById("mce-root");
  assert(!!root, "0.2 面板容器已建立");

  section("1. 单层滚动容器：手指滑动必须能传到 .mce-body");
  const paneRules = rulesFor(css, "#mce-root .mce-pane").concat(rulesFor(css, ".mce-pane"));
  const paneTrap = paneRules.some(function (body) {
    return /overflow-y\s*:\s*auto/.test(body) || /overscroll-behavior\s*:\s*contain/.test(body);
  });
  assert(!paneTrap, "1.1 .mce-pane 不再创建内层滚动容器或 overscroll contain（否则触摸手势被截断）");
  const bodyRules = rulesFor(css, ".mce-body").concat(rulesFor(css, "#mce-root .mce-body")).join(";");
  assert(/touch-action\s*:\s*pan-y pinch-zoom/.test(bodyRules), "1.2 .mce-body 声明 touch-action:pan-y pinch-zoom：允许纵向触摸滚动且不阻断双指缩放");
  assert(/-webkit-overflow-scrolling\s*:\s*touch/.test(bodyRules), "1.3 .mce-body 启用移动端惯性滚动");
  assert(/overscroll-behavior\s*:\s*contain/.test(bodyRules), "1.4 .mce-body 保留 overscroll-behavior:contain，滚动不穿透到游戏页");
  assert(/#mce-root \.mce-body\{[^}]*scrollbar-gutter\s*:\s*stable/.test(css), "1.5 scrollbar-gutter 归位到唯一滚动容器 .mce-body");

  section("2. 手机/触屏滚动降载");
  assert(css.indexOf("@media (max-width:560px), (pointer:coarse){#mce-root{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}") !== -1,
    "2.1 窄屏与触屏永久关闭根面板 backdrop-filter（不再滚动中临时开关导致重绘）");
  assert(/#mce-root \.mce-pg-toolbar\{[^}]*background:var\(--mce-bg-base\)[^}]*\}/.test(css) &&
    !/#mce-root \.mce-pg-toolbar\{[^}]*backdrop-filter/.test(css),
    "2.2 吸顶工具栏所有尺寸均去掉 backdrop-filter 并改不透明底色（PC 滚动不再逐帧重模糊）");
  assert(css.indexOf(".mce-body{background-image:var(--mce-tex-body);background-attachment:scroll}") !== -1 &&
    css.indexOf("background-attachment:local") === -1,
    "2.3 正文层纹理改为 scroll 附着（所有尺寸不再随内容滚动作背景重绘）");
  assert(css.indexOf("#mce-root#mce-root{background-color:var(--mce-bg-base)}") !== -1,
    "2.4 窄屏全屏面板使用不透明表面色，关闭模糊后仍不露出游戏底层");

  section("3. 窄屏全屏与拖宽把手");
  assert(css.indexOf("#mce-root{top:8px;right:8px;bottom:8px") === -1, "3.1 后写规则不再把窄屏全屏面板改成 8px 内缩");
  assert(css.indexOf("#mce-root{top:0;right:0;bottom:0;left:0;width:100vw;max-width:100vw;max-height:100vh;border-radius:0;border:none}") !== -1,
    "3.2 窄屏全屏铺满规则保留");
  assert(css.indexOf("#mce-root#mce-root{top:0;right:0;bottom:0;left:0;width:100vw;max-width:100vw;max-height:100dvh;border-radius:0;border:none}") !== -1,
    "3.2b 后写布局段以更高特异度恢复窄屏满宽（压过排版段 430px / calc(100vw-16px)）");
  assert(/@media \(max-width:560px\)\{[^}]*#mce-root \.mce-resizer\{display:none\}/.test(css), "3.3 窄屏隐藏拖宽把手，避免左边缘拦截触摸");

  section("4. 触摸不再触发按压涟漪");
  const btn = document.createElement("button");
  btn.className = "mce-btn";
  btn.textContent = "测试";
  document.body.appendChild(btn);
  const touchEv = new window.MouseEvent("pointerdown", { bubbles: true, cancelable: true, button: 0, clientX: 100, clientY: 100 });
  try { Object.defineProperty(touchEv, "pointerType", { value: "touch" }); } catch (e) { touchEv.pointerType = "touch"; }
  btn.dispatchEvent(touchEv);
  assert(!document.getElementById("mce-press-ring"), "4.1 touch 指针不创建按压涟漪");
  const mouseEv = new window.MouseEvent("pointerdown", { bubbles: true, cancelable: true, button: 0, clientX: 100, clientY: 100 });
  try { Object.defineProperty(mouseEv, "pointerType", { value: "mouse" }); } catch (e) { mouseEv.pointerType = "mouse"; }
  btn.dispatchEvent(mouseEv);
  assert(!!document.getElementById("mce-press-ring"), "4.2 鼠标指针仍保留按压涟漪反馈");
  const ring = document.getElementById("mce-press-ring");
  if (ring && ring.parentNode) { ring.parentNode.removeChild(ring); }

  console.log("\n" + (failures ? "FAILURES: " + failures : "ALL PASS") + " / " + passes);
  process.exit(failures ? 1 : 0);
} catch (e) {
  console.error("EXCEPTION:", e && e.stack || e);
  process.exit(1);
}
})();