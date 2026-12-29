"use strict";
/* 2026-12-22 P2 资源瘦身验收：玩家页内嵌图离线可用、尺寸不变、体积下降、DOM 冒烟渲染正常 */
const { JSDOM } = require("jsdom");
const fs = require("fs"), path = require("path");
let failures = 0, passes = 0;
function assert(cond, msg) {
  if (cond) { passes++; console.log("PASS: " + msg); }
  else { failures++; console.error("FAIL: " + msg); }
}
function section(n) { console.log("\n== " + n + " =="); }
function jpegSize(buf) {
  let i = 2;
  while (i < buf.length) {
    if (buf[i] !== 0xFF) { i++; continue; }
    const m = buf[i + 1];
    if (m >= 0xC0 && m <= 0xC3) { return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) }; }
    i += 2 + buf.readUInt16BE(i + 2);
  }
  return null;
}
function pngSize(buf) { return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) }; }

(async function main() {
try {
  section("1. 内嵌资源体积/尺寸/离线");
  const artPath = path.join(__dirname, "..", "javascript", "src", "07y-player-game-art.js");
  const src = fs.readFileSync(artPath, "utf8");
  const mh = /MB_CE_PG_ART = "data:image\/jpeg;base64,([^"]+)"/.exec(src);
  const mi = /MB_CE_PG_ICONS = "data:image\/png;base64,([^"]+)"/.exec(src);
  assert(!!mh && !!mi, "1.1 两个内嵌资源仍为离线 data URI");
  const heroBuf = Buffer.from(mh[1], "base64"), iconBuf = Buffer.from(mi[1], "base64");
  assert(mh[1].length < 60000 && mi[1].length < 40000, "1.2 base64 体积已缩减（hero " + mh[1].length + " / icons " + mi[1].length + "）");
  assert(mh[1].length + mi[1].length < 100000, "1.3 两项合计小于 100KB base64（较原 284KB 明显下降）");
  const hj = jpegSize(heroBuf), ip = pngSize(iconBuf);
  assert(!!hj && hj.w === 1200 && hj.h === 675, "1.4 横幅尺寸保持 1200x675");
  assert(ip.w === 512 && ip.h === 256, "1.5 图标图集尺寸保持 512x256");
  assert(src.indexOf("http://") === -1 && src.indexOf("https://") === -1, "1.6 资源未引入外部网络依赖");
  const built = path.join(__dirname, "..", "javascript", "maplebirchce.js");
  const builtSize = fs.statSync(built).size;
  /* 2026-12-29 全量审查修复引入约 32.5KB 新增逻辑（含两段新拆分文件），阈值由 2300000 上调至 2340000；
     仍显著低于瘦身前基线 2360332 B，保留体积回归监控。 */
  assert(builtSize < 2340000, "1.7 构建产物字节受控（当前 " + builtSize + " B，瘦身前原约 2360332 B，阈值 2340000）");

  section("2. DOM 冒烟");
  const dom = new JSDOM("<!DOCTYPE html><html><body><div id=\"story\"></div></body></html>", { pretendToBeVisual: true, url: "http://localhost/" });
  const { window } = dom;
  global.window = window; global.document = window.document; global.Node = window.Node; global.Element = window.Element;
  global.HTMLElement = window.HTMLElement; global.localStorage = window.localStorage;
  localStorage.clear();
  window.matchMedia = function (q) { return { matches: false, media: q, onchange: null, addListener: function () {}, removeListener: function () {}, addEventListener: function () {}, removeEventListener: function () {}, dispatchEvent: function () { return false; } }; };
  const V = { player: {}, mbCE_wrote: {}, money: 100, day: 1 };
  global.V = V; global.State = { variables: V, passage: "Room" }; global.setup = {};
  global.Story = { has: function () { return false; }, passages: [], size: 0, get: function () { return null; } };
  global.passage = function () { return "Room"; };
  window.Macro = global.Macro = { _m: {}, add: function (n, c) { this._m[n] = c; }, get: function (n) { return this._m[n]; }, delete: function (n) { delete this._m[n]; } };
  global.Time = { days: 1, pass: function () {} };
  eval(fs.readFileSync(built, "utf8") + "\n//# sourceURL=" + built.replace(/\\/g, "/"));
  const api = setup.mbStageCE;
  api.open();
  const root = document.getElementById("mce-root");
  root.querySelector('.mce-tabs button[data-tab="player"]').click();
  api.mbCEPlayerGameSet("presets", true);
  api.renderPlayerGame();
  const pane = root.querySelector('[data-pane="player"]');
  const hero = pane.querySelector(".mce-pg-hero");
  assert(!!hero && hero.getAttribute("data-art") === "embedded", "2.1 玩家页横幅仍标记 embedded 并成功渲染");
  assert(!!hero && String(hero.style.backgroundImage).indexOf("data:image/jpeg;base64,") !== -1, "2.2 横幅背景使用内嵌 data URI");
  assert(pane.querySelectorAll(".mce-pg-card").length >= 63 && !!pane.querySelector(".mce-pg-presets"), "2.3 玩家页卡片与预设条 DOM 结构完整");

  console.log("\n" + (failures ? "FAILURES: " + failures : "ALL PASS") + " / " + passes);
  process.exit(failures ? 1 : 0);
} catch (e) { console.error("EXCEPTION:", e && e.stack || e); process.exit(1); }
})();
