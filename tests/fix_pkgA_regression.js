/*
 * PKG-A 回归测试（2026-12-29 全量检查 P01 核心层 + P03 写入执行器）
 *
 * 覆盖 13 条可执行修复项（P01-009 经复核为测试钉住的待决口径，不在本文件断言；见交付说明）：
 *   P01-001 02-romance.js 514 嵌套路径写入失败回退不留点号顶层垃圾键
 *   P01-002 03c-global-combat2.js 恋爱阶段回退走 514 路径解析（含 gwylanSeen/kylarSeen 记忆移除）
 *   P01-003 03a-global-batch.js 514 特例条件父对象缺失时补壳写入，不静默跳过
 *   P01-004 03a-global-batch.js 食谱非对象旧标量值并入 amount，不整体清零
 *   P01-005 01d-host-514.js 版本号按段 parseInt 前缀数字，预发布后缀不并入末段
 *   P01-007 01b-wrote-trim.js 留痕裁剪不把 undefined 占位条目再计入槽位
 *   P01-008 03a-global-batch.js 全局拉满走 findNpcEx，per_npc 持久 NPC 不被跳过
 *   P03-01  04b-modcheat-write.js 四个入口无存档守卫改用 hasV()（空对象不再伪就绪）
 *   P03-02  04b-modcheat-write.js 路径解析拦截 __proto__/constructor/prototype 原型键
 *   P03-03  04b-modcheat-write.js applyCheatSync 联动解析透传 allowVanilla
 *   P03-04  05b2-modcheat-attitude.js 两步写入第二步失败时回滚第一步，不留半成状态
 *   P03-05  05a/05a2 行节点存 data-mce-item/data-mce-opt，键名含冒号局部刷新不错位
 *   P03-06  05b1-quick-max.js 直写补壳不覆盖已存在的非对象中间值
 *
 * 用法：node tests/fix_pkgA_regression.js
 * 形态：产品产物 eval（JSDOM）+ vm 片段隔离（与 unit_core.js / unit_modcheat_write.js 同口径）。
 */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { JSDOM } = require("jsdom");

let failures = 0, passes = 0;
function assert(cond, msg) {
  if (cond) { passes++; console.log("PASS: " + msg); }
  else { failures++; console.error("FAIL: " + msg); }
}
function section(n) { console.log("\n== " + n + " =="); }

const SRC = path.join(__dirname, "..", "javascript", "src");
const jsPath = path.join(__dirname, "..", "javascript", "maplebirchce.js");

/* ---------- 产品产物环境（JSDOM） ---------- */
const dom = new JSDOM("<!DOCTYPE html><html><body><div id=\"story\"></div></body></html>", { pretendToBeVisual: true, url: "http://localhost/" });
const { window } = dom;
global.window = window;
global.document = window.document;
global.Node = window.Node;
global.Element = window.Element;
global.HTMLElement = window.HTMLElement;
global.HTMLSelectElement = window.HTMLSelectElement;
global.Story = { has: function () { return false; }, passages: [], size: 0, get: function () { return null; } };
global.passage = function () { return "Room"; };
global.localStorage = window.localStorage;
global.sessionStorage = window.sessionStorage;
global.setup = {};
window.maplebirch = { npc: {}, temporary: {} };

function freshV(extra) {
  const V = Object.assign({ player: {}, passage: "Room", mbCE_wrote: {} }, extra || {});
  global.V = V;
  global.State = { variables: V, passage: "Room" };
  global.setup = {};
  return V;
}

eval(fs.readFileSync(jsPath, "utf8") + "\n//# sourceURL=" + jsPath.replace(/\\/g, "/"));
const api = setup.mbStageCE;

/* ================= P01-001：嵌套路径写入失败不留点号垃圾键 ================= */
section("P01-001 applyRomanceFix 514 嵌套路径补壳写入");
{
  window.StartConfig = { version_numeric: 51404 };
  const V = freshV({});
  const stage = {
    index: 0,
    text: '() => rv.variables.syndromekylar',
    fn: function () { return !!(V.kylar && V.kylar.stockholm === true); }
  };
  const r = api.completeRomanceStage("Gwylan", stage);
  assert(V.kylar && typeof V.kylar === "object" && V.kylar.stockholm === true,
    "父对象缺失时逐级补壳并写入 kylar.stockholm（fixed=" + r.fixed + "）");
  assert(!Object.prototype.hasOwnProperty.call(V, "kylar.stockholm"),
    "回退通道没有把点号串写成顶层垃圾键");
  delete window.StartConfig;
}

/* ================= P01-002：恋爱阶段回退走 514 路径解析 ================= */
section("P01-002 undoRomanceStage 记忆数组/嵌套路径回退");
{
  window.StartConfig = { version_numeric: 51404 };
  const V = freshV({ npcMemories: { Gwylan: [], Kylar: [] } });
  const gwStage = {
    index: 0,
    text: '() => rv.variables["gwylanSeen"] ?? []).includes("ritual_sex")',
    fn: function () { return (V.npcMemories.Gwylan || []).indexOf("ritual_sex") !== -1; }
  };
  api.completeRomanceStage("Gwylan", gwStage);
  const undoGw = api.undoRomanceStage("Gwylan", gwStage);
  assert(undoGw === true, "Gwylan 记忆标记经 mbCEGwylanSeenRemove 撤回（返回 true）");
  assert((V.npcMemories.Gwylan || []).length === 0, "npcMemories.Gwylan 已清空（面板标记撤回）");
  assert(!Object.prototype.hasOwnProperty.call(V, "gwylanSeen"), "顶层未造 gwylanSeen 垃圾键");

  const kyStage = {
    index: 0,
    text: '() => rv.variables["kylarSeen"] ?? []).includes("basement")',
    fn: function () { return (V.npcMemories.Kylar || []).indexOf("tookPcToBasement") !== -1; }
  };
  api.completeRomanceStage("Kylar", kyStage);
  const undoKy = api.undoRomanceStage("Kylar", kyStage);
  assert(undoKy === true, "Kylar 记忆标记经 mbCEKylarSeenRemove 撤回（返回 true）");
  assert((V.npcMemories.Kylar || []).length === 0, "npcMemories.Kylar 已清空（面板标记撤回）");
  assert(!Object.prototype.hasOwnProperty.call(V, "kylarSeen"), "顶层未造 kylarSeen 垃圾键");
  delete window.StartConfig;
}

/* ================= P01-003：514 特例条件父对象缺失补壳 ================= */
section("P01-003 globalUnlockClothes 特例条件不静默跳过");
{
  window.StartConfig = { version_numeric: 51404 };
  const V = freshV({});
  global.setup.specialClothes = [{ name: "x", sets: ["vampire", "temple_exorcist"] }];
  const r = api.globalUnlockClothes();
  assert(V.kylar && typeof V.kylar === "object" && V.kylar.stockholm === true,
    "syndromekylar 父对象缺失时补 V.kylar 壳并写 stockholm=true（stories=" + r.stories + "）");
  assert(V.jordan && typeof V.jordan === "object" && V.jordan.missingFlockQuest === "pcRescuedFlockMember",
    "jordan_ritual_dance 父对象缺失时补 V.jordan 壳并写解锁标记");
  delete window.StartConfig;
}

/* ================= P01-004：食谱非对象旧标量并入 amount ================= */
section("P01-004 globalUnlockRecipes 保留数字标量旧值");
{
  const V = freshV({});
  global.setup.foodstuff = { soup: { recipe: { ingredients: ["water"] } } };
  V.foodstuff = { soup: 120 };
  api.globalUnlockRecipes();
  assert(V.foodstuff.soup && typeof V.foodstuff.soup === "object", "非对象条目重建为对象");
  assert(V.foodstuff.soup.amount === 120, "数字标量旧值 120 并入 amount（不被清零）");
  assert(V.foodstuff.soup.knows_recipe === true, "补 knows_recipe=true");
}

/* ================= P01-008：全局拉满覆盖 per_npc 持久 NPC ================= */
section("P01-008 globalFill 走 findNpcEx");
{
  const V = freshV({ NPCName: [], per_npc: { steed: { love: 0, lust: 0 } } });
  const r = api.globalFill();
  assert(V.per_npc.steed.love === 100, "per_npc.steed 被 findNpcEx 命中并拉满 love（stats=" + r.stats + "）");
}

/* ================= P03-05：行节点属性承载 item/opt，冒号键不错位 ================= */
section("P03-05 局部刷新行节点属性");
{
  const V = freshV({ "fake-b": { "v:colon": 7 } });
  global.setup.mbCE_modCheats = [{
    modId: "fake-b", modName: "假模组B",
    values: [
      { key: "v:colon", name: "冒号键数值", varPath: "fake-b.v:colon", type: "number" },
      { key: "v:list", name: "冒号键列表", varPath: "fake-b.v:list", type: "list", options: ["A", "B"] }
    ]
  }];
  window.__mbCE_forceSyncRows = true;
  api.open();
  const tabs = window.document.querySelectorAll("#mce-root .mce-tabs button");
  for (let ti = 0; ti < tabs.length; ti++) { if (tabs[ti].getAttribute("data-tab") === "mods") { tabs[ti].click(); break; } }
  const pane = window.document.querySelector('[data-pane="mods"]');
  const card = Array.prototype.slice.call(pane.querySelectorAll(".mce-card")).filter(function (c) {
    return c.textContent.indexOf("假模组B") >= 0;
  })[0];
  assert(!!card, "假模组B 卡片建出");
  if (card) {
    card.click();
    const head = pane.querySelector('[data-mce-head="values"]');
    if (head) { head.click(); }
    const colRow = pane.querySelector('[data-mce-key="values:v:colon"]');
    assert(!!colRow, "冒号键数值行建出（data-mce-key=values:v:colon）");
    if (colRow) {
      assert(colRow.getAttribute("data-mce-item") === "v:colon", "行节点存 data-mce-item=v:colon（不依赖冒号拆分）");
    }
    const listOpt = pane.querySelector('[data-mce-key="values:v:list:A"]');
    assert(!!listOpt && listOpt.getAttribute("data-mce-opt") === "A", "列表候选行存 data-mce-opt=A");
  }
}

/* ================= vm 片段隔离组 ================= */
function loadSrc(file, sandbox) {
  const sb = Object.assign({ console: console, window: {}, getV: function () { return {}; } }, sandbox || {});
  vm.createContext(sb);
  vm.runInContext(fs.readFileSync(path.join(SRC, file), "utf8"), sb, { filename: file });
  return sb;
}

/* ---------- P01-005：版本号分段解析 ---------- */
section("P01-005 mbCEHostParseVer 预发布后缀不并入末段");
{
  const sb = loadSrc("01d-host-514.js", { safeGetObj: function () { return undefined; } });
  assert(sb.mbCEHostParseVer("0.5.14") === 51400, "0.5.14 → 51400 保持兼容");
  assert(sb.mbCEHostParseVer("0.5.9") === 50900, "0.5.9 → 50900 保持兼容");
  assert(sb.mbCEHostParseVer("5.6.2-rc1") === 5060200, "5.6.2-rc1 → 5.6.2 前缀数字（rc1 不并入末段，实测 " + sb.mbCEHostParseVer("5.6.2-rc1") + "）");
}

/* ---------- P01-007：留痕裁剪 undefined 占位不计槽位 ---------- */
section("P01-007 mbCEWroteTrim 槽位回收");
{
  const V = { mbCE_wrote: { b: undefined, k0: { t: 1 } } };
  for (let i = 1; i < 401; i++) { V.mbCE_wrote["k" + i] = { t: 1 }; }
  const sb = loadSrc("01b-wrote-trim.js", { mbCECatch: function () {} });
  sb.mbCEWroteTrim(V);
  assert(Object.keys(V.mbCE_wrote).indexOf("b") === -1, "undefined 占位条目被裁剪排除（不计入槽位）");
  assert(Object.keys(V.mbCE_wrote).length <= 400, "裁剪后槽位回收至 400 以内（" + Object.keys(V.mbCE_wrote).length + "）");
  assert(V.mbCE_wrote["k400"], "靠后的有效条目保留");
}

/* ---------- P03-01：无存档守卫（hasV 口径） ---------- */
section("P03-01 写入链路无存档守卫");
function loadWrite(opts) {
  const o = opts || {};
  const roots = (function () {
    const text = fs.readFileSync(path.join(SRC, "03d-global-modzh.js"), "utf8");
    const m = text.match(/var CHEAT_VANILLA_ROOTS = \[([\s\S]*?)\];/);
    return (m[1].match(/"[^"]+"/g) || []).map(function (s) { return s.slice(1, -1); });
  })();
  const sb = loadSrc("04b-modcheat-write.js", {
    CHEAT_VANILLA_ROOTS: roots,
    CHEAT_ADAPTERS: {},
    getV: o.getV || function () { return {}; },
    hasV: o.hasV || function () { return false; },
    V: o.V,
    State: o.State,
    mbCEVanillaPath: function (p) { return p; },
    mbCEPureGuard: function () { return null; },
    mbCETryInitCheatHost: function () { return false; },
    mbCEWroteTrim: function () {},
    mbCEErr: function (e) { return (e && e.message) || e; }
  });
  return sb;
}
{
  const sb = loadWrite({ getV: function () { return null; }, hasV: function () { return false; } });
  const rPath = sb.cheatResolvePath("custom.a");
  assert(rPath.ok === false && /存档变量不可用/.test(rPath.reason || ""), "cheatResolvePath 无存档（null）守卫拒绝");
  const rWrite = sb.cheatWriteValue("m", "k", "set", "custom.a", 1, "number");
  assert(rWrite.ok === false && /存档变量不可用/.test(rWrite.message || ""), "cheatWriteValue 无存档守卫拒绝");
  const rList = sb.cheatWriteListValue("m", "k", "set", "custom.arr", "x", true);
  assert(rList.ok === false && /存档变量不可用/.test(rList.message || ""), "cheatWriteListValue 无存档守卫拒绝");
  const rTrack = sb.mbCETrackValue("m", "k", "custom.a", undefined, 1);
  assert(rTrack === false, "mbCETrackValue 无存档守卫拒绝");
}
{
  /* 空对象 getV()={} + hasV()=false 且沙箱无 V/State：未读档，四个入口都按「存档变量不可用」拒绝，
     不能再把空对象伪就绪后误报 parent。 */
  const sb2 = loadWrite({ getV: function () { return {}; }, hasV: function () { return false; } });
  const rPath2 = sb2.cheatResolvePath("custom.a");
  assert(rPath2.ok === false && /存档变量不可用/.test(rPath2.reason || ""), "空对象宿主：cheatResolvePath 未就绪拒绝（reason=" + rPath2.reason + "）");
  const rWrite2 = sb2.cheatWriteValue("m", "k", "set", "custom.a", 1, "number");
  assert(rWrite2.ok === false && /存档变量不可用/.test(rWrite2.message || ""), "空对象宿主：cheatWriteValue 未就绪拒绝");
  const rList2 = sb2.cheatWriteListValue("m", "k", "set", "custom.arr", "x", true);
  assert(rList2.ok === false && /存档变量不可用/.test(rList2.message || ""), "空对象宿主：cheatWriteListValue 未就绪拒绝");
  const rTrack2 = sb2.mbCETrackValue("m", "k", "custom.a", undefined, 1);
  assert(rTrack2 === false, "空对象宿主：mbCETrackValue 未就绪拒绝");
  {
    /* hasV()=true + getV()={}：判就绪；父链缺失仍按 parent 拒绝，不误报「存档不可用」 */
    const sb3 = loadWrite({ getV: function () { return {}; }, hasV: function () { return true; } });
    const r3 = sb3.cheatResolvePath("custom.a");
    assert(r3.ok === false && r3.reason === "parent", "hasV=true：就绪，父链缺失按 parent 拒绝（reason=" + r3.reason + "）");
  }
  {
    /* hasV()=false 但 global V 为可用对象：回退 global V/State 判就绪 */
    const sb4 = loadWrite({ getV: function () { return {}; }, hasV: function () { return false; }, V: { custom: { a: 1 } } });
    assert(sb4.mbCEHasSave() === true, "hasV=false 但 global V 可用对象：回退判就绪");
  }
}

/* ---------- P03-02：原型键拦截（路径解析 + 直写通道） ---------- */
section("P03-02 原型键黑名单（04b 路径解析）");
{
  const sb = loadWrite({ getV: function () { return {}; }, hasV: function () { return true; } });
  const proto = sb.cheatResolvePath("__proto__.x");
  assert(proto.ok === false && proto.reason === "proto", "__proto__ 段被拦截（reason=" + proto.reason + "）");
  const ctor = sb.cheatResolvePath("constructor.prototype.x");
  assert(ctor.ok === false && ctor.reason === "proto", "constructor/prototype 段被拦截（reason=" + ctor.reason + "）");
  const normal = sb.cheatResolvePath("custom.a");
  assert(normal.ok === false && normal.reason === "parent", "普通路径仍按父链缺失拒绝（未误判为原型键）");
}
{
  /* 父级已存在时，中间段/叶子段原型键仍被拦截 */
  const sbP = loadWrite({ getV: function () { return { a: {}, custom: {} }; }, hasV: function () { return true; } });
  const protoMid = sbP.cheatResolvePath("a.__proto__.x");
  assert(protoMid.ok === false && protoMid.reason === "proto", "a.__proto__ 中间段被拦截（reason=" + protoMid.reason + "）");
  const protoLeaf = sbP.cheatResolvePath("custom.__proto__");
  assert(protoLeaf.ok === false && protoLeaf.reason === "proto", "叶子段 __proto__ 被拦截（reason=" + protoLeaf.reason + "）");
  const normal2 = sbP.cheatResolvePath("custom.a");
  assert(normal2.ok === true, "父链存在的普通路径解析成功");
}
section("P03-02 原型键黑名单（06b2 特质直写通道）");
{
  const sbT = loadSrc("06b2-traits-write.js", {
    mbCEVanillaPath: function (p) { return p; },
    mbCETrackValue: function () {}
  });
  const V = { normal: {} };
  assert(sbT.traitSetPath(V, "__proto__.x", 1) === false, "traitSetPath 拦 __proto__ 中间段");
  assert(sbT.traitSetPath(V, "a.__proto__.x", 2) === false, "traitSetPath 拦 a.__proto__ 中间段");
  assert(sbT.traitSetPath(V, "a.constructor.x", 3) === false, "traitSetPath 拦 a.constructor 中间段");
  assert(sbT.traitSetPath(V, "__proto__", 4) === false, "traitSetPath 拦叶子 __proto__");
  assert(sbT.setPathVal(V, "constructor.prototype", 5) === undefined, "setPathVal 拦 constructor 中间段");
  assert(({}).polluted === undefined, "06b2 通道原型未被污染");
  assert(sbT.traitSetPath(V, "normal.a", 7) === true, "traitSetPath 正常路径写入");
  assert(V.normal.a === 7, "traitSetPath 正常路径值落档");
  sbT.setPathVal(V, "normal.b", 8);
  assert(V.normal.b === 8, "setPathVal 正常路径写入");
}
section("P03-02 原型键黑名单（05b1 快速拉满直写通道）");
{
  const sbQ = loadSrc("05b1-quick-max.js", {});
  const VQ = { normal: {} };
  assert(sbQ.mbCEQuickPathSet(VQ, "__proto__.x", 1) === false, "quick 拦 __proto__ 中间段");
  assert(sbQ.mbCEQuickPathSet(VQ, "a.__proto__.x", 2) === false, "quick 拦 a.__proto__ 中间段");
  assert(sbQ.mbCEQuickPathSet(VQ, "a.constructor.x", 3) === false, "quick 拦 a.constructor 中间段");
  assert(sbQ.mbCEQuickPathSet(VQ, "__proto__", 4) === false, "quick 拦叶子 __proto__");
  assert(({}).polluted === undefined, "05b1 通道原型未被污染");
  assert(sbQ.mbCEQuickPathSet(VQ, "normal.a", 7) === true, "quick 正常路径写入");
  assert(VQ.normal.a === 7, "quick 正常路径值落档");
}

/* ---------- P03-03：联动透传 allowVanilla ---------- */
section("P03-03 applyCheatSync 透传 allowVanilla");
{
  const V = { daily: { flag: false } };
  const sb = loadWrite({ getV: function () { return V; }, hasV: function () { return true; } });
  const log = [];
  sb.applyCheatSync(V, { set: [{ path: "daily.flag", value: true }] }, 1, log, true);
  assert(V.daily.flag === true, "allowVanilla=true 联动目标（原版根 daily）被放行写入");
}

/* ---------- P03-04：态度两步写入失败回滚 ---------- */
section("P03-04 mbCEAttitudeApply 第二步失败回滚第一步");
function loadAttitude(V) {
  return loadSrc("05b2-modcheat-attitude.js", {
    getV: function () { return V; },
    cheatWriteValue: function (modId, itemKey, op, path, raw) {
      if (path === "speech_attitude") { V.speech_attitude = String(raw); return { ok: true }; }
      return { ok: false, message: "顺从度写入失败" };
    },
    mbCEAttitudeEnsureTimer: function () {}
  });
}
{
  const V = { speech_attitude: "neutral", submissive: 1000, mbCE_wrote: {} };
  const sb = loadAttitude(V);
  const r = sb.mbCEAttitudeApply("meek");
  assert(r.ok === false, "第二步（submissive）失败 → 整体拒绝");
  assert(V.speech_attitude === "neutral", "第一步 speech_attitude 已回滚为锁定前值");
  assert(!V.mbCE_attitudeLock, "未登记半成维持锁");
  assert(!V.mbCE_wrote["cheat:player-self:p:speech_attitude"], "第一步临时留痕已清除");
}
{
  /* 原值为非字符串（null）：第二步失败后原值原样还原，不留字符串半成品 */
  const V = { speech_attitude: null, submissive: 1000, mbCE_wrote: {} };
  const sb = loadAttitude(V);
  const r = sb.mbCEAttitudeApply("meek");
  assert(r.ok === false, "非字符串原值场景：第二步失败整体拒绝");
  assert(V.speech_attitude === null, "非字符串原值 null 已原样还原（未被字符串覆盖）");
  assert(!V.mbCE_wrote["cheat:player-self:p:speech_attitude"], "非字符串场景临时留痕已清除");
}
{
  /* 原本缺键：第二步失败后删除第一步写出的键，不留半成字段 */
  const V = { submissive: 1000, mbCE_wrote: {} };
  const sb = loadAttitude(V);
  const r = sb.mbCEAttitudeApply("meek");
  assert(r.ok === false, "缺键场景：第二步失败整体拒绝");
  assert(!Object.prototype.hasOwnProperty.call(V, "speech_attitude"), "原本缺键 → 第一步写出的键已删除");
  assert(!V.mbCE_wrote["cheat:player-self:p:speech_attitude"], "缺键场景临时留痕已清除");
}
{
  /* 写前已有旧留痕：回滚时还原旧记录，不被本次临时留痕整体抹掉 */
  const oldTrace = { before: "old", after: "neutral" };
  const V = { speech_attitude: "neutral", submissive: 1000, mbCE_wrote: { "cheat:player-self:p:speech_attitude": oldTrace } };
  const sb = loadAttitude(V);
  const r = sb.mbCEAttitudeApply("meek");
  assert(r.ok === false, "旧留痕场景：第二步失败整体拒绝");
  assert(V.speech_attitude === "neutral", "态度值已回滚");
  assert(V.mbCE_wrote["cheat:player-self:p:speech_attitude"] === oldTrace, "写前旧留痕记录已还原（未被删除）");
}

/* ---------- P03-06：直写补壳不覆盖非对象中间值 ---------- */
section("P03-06 mbCEQuickPathSet 不覆盖标量父级");
{
  const V = { prof: "scalar", foo: "scalar" };
  const sb = loadSrc("05b1-quick-max.js", { getV: function () { return V; } });
  assert(sb.mbCEQuickPathSet(V, "prof.baton", 100) === false, "prof 已是标量 → 中止本次直写");
  assert(V.prof === "scalar", "prof 标量原值保留，未被空壳覆盖");
  assert(sb.mbCEQuickPathSet(V, "foo.bar", 1) === false, "父级 foo 已是标量 → 中止");
  assert(V.foo === "scalar", "foo 标量原值保留");
  assert(sb.mbCEQuickPathSet(V, "missing.deep", 5) === true, "父级缺失时正常补壳写入");
  assert(V.missing && V.missing.deep === 5, "缺失路径壳已建并写入叶子");
}

console.log("\nFIX PKG-A REGRESSION: passed=" + passes + " failed=" + failures);
if (failures) process.exit(1);
process.exit(0);
