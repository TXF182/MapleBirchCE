/* v2.3.0 玩家的游戏 · 自动化验收（TDD 红绿）
   覆盖：
   A 63 项注册表 / 7 分组 / 唯一 id
   B 默认状态（63 关、被动开、爽玩、特质未授予）
   C 逐项开关 + 首次授予 + 关闭还原开启前值
   D 子开关自动开主项 + 财神收入/支出子项
   E 一键全开/全关/恢复默认 + 四套预设 + 模式/被动
   F 特质 config 与 traits 表注册（不依赖 DoLSims）
   G 财神金钱换算（+300% / -50% / recordOnly / 战利品 ×4 叠乘）
   H tick：全属性/技能/状态/战斗/命运/三形/万人迷/触手每日
   I 真实页面：player 页签排最前、62 卡、搜索、子开关、收藏、预设条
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
function clickText(scope, text) {
  const all = Array.from(scope.querySelectorAll("button"));
  const b = all.find(function (x) { return x.textContent.trim() === text; });
  if (b) { b.click(); }
  return b;
}

const dom = new JSDOM("<!DOCTYPE html><html><body><div id=\"story\"></div></body></html>", { pretendToBeVisual: true, url: "http://localhost/" });
const { window } = dom;
global.window = window;
global.document = window.document;
global.Node = window.Node;
global.Element = window.Element;
global.HTMLElement = window.HTMLElement;
global.localStorage = window.localStorage;
localStorage.clear();

const V = {
  player: {}, passage: "Room", money: 10000, day: 10,
  physique: 100, physiquesize: 12000, willpower: 100, beauty: 100, awareness: 100, promiscuity: 100, exhibitionism: 100, deviancy: 100,
  purity: 1000, stress: 100, trauma: 100, pain: 100, tiredness: 100, arousal: 100,
  drugged: 1, drunk: 100, anxiety: 2, delinquency: 100, suspicion: 50, exposed: 1,
  demon: 0, angel: 0, fallenangel: 0, combat: 0,
  fame: { prostitution: 0, sex: 0, rape: 0, exhibitionism: 0, bestiality: 0, good: 0 },
  prof: { spray: 10, baton: 10, whip: 10, net: 10, pickaxe: 10 },
  skulduggery: 10, danceskill: 10, swimmingskill: 10, athletics: 10, tending: 10, housekeeping: 10,
  seductionskill: 10, oralskill: 10, chestskill: 10, handskill: 10, bottomskill: 10, penileskill: 10,
  vaginalskill: 10, analskill: 10, thighskill: 10, feetskill: 10,
  science: 10, maths: 10, english: 10, history: 10,
  NPCList: [{ name: "A", love: 0, health: 100 }, { name: "B", love: 0, health: 100, boss: true }]
};
global.V = V;
global.State = { variables: V, temporary: { traitLists: [{ title: "原版", traits: [] }] } };
global.T = global.State.temporary;
const Macro = {
  _m: {},
  add: function (name, cfg) { this._m[name] = cfg; },
  get: function (name) { return this._m[name]; },
  delete: function (name) { delete this._m[name]; }
};
global.Macro = Macro;
window.Macro = Macro;
["money", "pain", "tiredness", "stress", "trauma", "arousal", "suspicion", "delinquency", "spray"].forEach(function (name) {
  Macro.add(name, { isWidget: true, handler: function () { this.seen = (this.args || []).slice(); } });
});
global.Time = { days: 10, passCalls: [], pass: function (seconds) { this.passCalls.push(seconds); } };
global.$ = undefined;
const setupObj = { foodstuff: {}, bodyparts: [] };
global.setup = setupObj;
global.getSetup = function () { return setupObj; };
global.getV = function () { return V; };
global.Story = { has: function () { return false; }, passages: [], size: 0, get: function () { return null; } };
global.passage = function () { return "Room"; };
window.statChange = {
  money: function (amount, source, optional) { this.calls = this.calls || []; this.calls.push({ amount: amount, source: source, optional: optional }); return amount; },
  pain: function (amount) { this.lastPain = amount; V.pain = (Number(V.pain) || 0) + Number(amount || 0); return amount; },
  spray: function (amount) { this.lastSpray = amount; return amount; },
  suspicion: function (amount) { this.lastSuspicion = amount; return amount; },
  skill: function (type, amount) { this.lastSkill = { type: type, amount: amount }; V[type] = (Number(V[type]) || 0) + Number(amount || 0); return amount; }
};
global.statChange = window.statChange;
window.currentSkillValue = function (skill) { return Number(V[skill]) || 0; };
window.__mbCheckQueue = null;
window.combatSkillCheck = function () {
  if (Array.isArray(window.__mbCheckQueue) && window.__mbCheckQueue.length) { return window.__mbCheckQueue.shift(); }
  return window.__mbCheckResult !== false;
};
window.__mbCheckResult = true;
global.C = { npc: {
  Amy: { love: 10, trust: 10, fear: 10, dom: 10 },
  Bea: { love: 20, trust: 20, fear: 10, dom: 10 },
  Cid: { love: 30, trust: 30, fear: 10, dom: 10 },
  Dot: { love: 40, trust: 40, fear: 10, dom: 10 },
  Eve: { love: 50, trust: 50, fear: 10, dom: 10 },
  Fay: { love: 60, trust: 60, fear: 10, dom: 10 }
} };
window.C = global.C;
window.dangerEvent = function () { return true; };
global.dangerEvent = window.dangerEvent;

const jsPath = path.join(__dirname, "..", "javascript", "maplebirchce.js");
eval(fs.readFileSync(jsPath, "utf8") + "\n//# sourceURL=" + jsPath.replace(/\\/g, "/"));
const api = setup.mbStageCE;

function stNow() { return api.mbCEPlayerGameState(); }
function clearWrote() { V.mbCE_wrote = {}; }
function wroteKeys() { return Object.keys(V.mbCE_wrote || {}); }

(async function main() {
try {
  section("1. 方案快照 / 白名单校验 / 自定义方案存储");
  localStorage.clear(); clearWrote();
  api.mbCEPlayerGameAll(true);
  api.mbCEPlayerGameSetSub("fate_driver", "stress", true);
  api.mbCEPlayerGameSetPassive(false);
  api.mbCEPlayerGameSetMode("vanilla");
  api.mbCEPlayerGameSet("presets", true);
  const snap = api.mbCEPGProfileSnapshot("我的方案");
  assert(snap.schema === "mbce.pg.profile.v1" && snap.name === "我的方案", "1.1 快照带 schema 与方案名");
  assert(Object.keys(snap).sort().join(",") === "mode,name,on,passive,schema,subs", "1.2 快照仅包含白名单字段");
  assert(Object.keys(snap.on).length === 63 && snap.passive === 0 && snap.mode === "vanilla", "1.3 快照捕获全部 63 项能力/被动/模式");
  const exp0 = api.mbCEPGProfilesExport("我的方案");
  assert(JSON.stringify(JSON.parse(exp0)) === JSON.stringify(snap), "1.4 导出 JSON 与快照一致");
  assert(api.mbCEPGProfileValidate(snap).ok === true, "1.5 合法快照通过校验");
  assert(api.mbCEPGProfileValidate(null).ok === false && api.mbCEPGProfileValidate([]).ok === false, "1.6 非对象快照被拒绝");
  const bads = [
    Object.assign({}, snap, { extra: 1 }),
    Object.assign({}, snap, { schema: "v0" }),
    Object.assign({}, snap, { name: "" }),
    Object.assign({}, snap, { name: "x".repeat(25) }),
    Object.assign({}, snap, { name: 123 }),
    Object.assign({}, snap, { on: [] }),
    Object.assign({}, snap, { on: { nope: 1 } }),
    Object.assign({}, snap, { on: { fate_driver: 2 } }),
    Object.assign({}, snap, { subs: [] }),
    Object.assign({}, snap, { subs: { "nope|sub": 1 } }),
    Object.assign({}, snap, { subs: { "fortune_bless|free": 2 } }),
    Object.assign({}, snap, { passive: 2 }),
    Object.assign({}, snap, { mode: "x" })
  ];
  let allRej = true;
  bads.forEach(function (b) { if (api.mbCEPGProfileValidate(b).ok) { allRej = false; } });
  assert(allRej, "1.7 未知字段/能力键/子开关键/坏值全部拒绝");
  assert(api.mbCEPGProfileValidate({ schema: snap.schema, name: "部分", on: {} }).ok === true, "1.8 缺省 subs/passive/mode 合法回落默认值");
  assert(api.mbCEPGProfileValidateText("").ok === false, "1.9 空文本拒绝");
  assert(api.mbCEPGProfileValidateText("{bad").error === "JSON 解析失败", "1.10 坏 JSON 明确报错");
  assert(api.mbCEPGProfileValidateText(JSON.stringify(snap)).ok === true, "1.11 文本校验通过");

  assert(api.mbCEPGProfileSaveCurrent("").ok === false && api.mbCEPGProfileSaveCurrent("x".repeat(25)).ok === false, "1.12 自定义方案名长度校验");
  assert(api.mbCEPGProfileSaveCurrent("方案A").ok === true, "1.13 保存自定义方案");
  assert(api.mbCEPGProfilesLoad().length === 1 && api.mbCEPGProfilesLoad()[0].name === "方案A", "1.14 保存后可从本地读回");
  assert(api.mbCEPGProfileSaveCurrent("方案A").ok === true && api.mbCEPGProfilesLoad().length === 1, "1.15 同名方案覆盖不重复");
  for (let i = 0; i < 13; i++) { api.mbCEPGProfileSaveCurrent("P" + i); }
  let loaded = api.mbCEPGProfilesLoad();
  assert(loaded.length === 12 && loaded[0].name === "P1" && loaded[11].name === "P12", "1.16 自定义方案上限 12 条，超出淘汰最旧");
  assert(api.mbCEPGProfileDelete("P1").ok && api.mbCEPGProfilesLoad().length === 11, "1.17 删除自定义方案");
  assert(api.mbCEPGProfileApply("不存在方案").ok === false, "1.18 应用不存在的方案安全失败");

  localStorage.setItem("mbCE_pg_profiles_v1", "{bad");
  assert(api.mbCEPGProfilesLoad().length === 0, "1.19 损坏本地存储安全回落空表");
  localStorage.setItem("mbCE_pg_profiles_v1", JSON.stringify({ a: 1 }));
  assert(api.mbCEPGProfilesLoad().length === 0, "1.20 非数组缓存安全回落空表");
  localStorage.setItem("mbCE_pg_profiles_v1", JSON.stringify([snap, { bad: 1 }]));
  assert(api.mbCEPGProfilesLoad().length === 1, "1.21 缓存中坏条目被过滤");
  const proto = Object.getPrototypeOf(window.localStorage);
  const origSet = proto.setItem;
  proto.setItem = function () { throw new Error("quota"); };
  assert(api.mbCEPGProfileSaveCurrent("写失败").ok === false, "1.22 本地存储不可用时保存明确失败");
  proto.setItem = origSet;
  localStorage.clear();

  section("2. 显式确认 / 坏输入拒绝 / 导出清空导入往返 / 回退");
  clearWrote();
  api.mbCEPlayerGameAll(true);
  api.mbCEPlayerGameSetPassive(false);
  api.mbCEPlayerGameSetMode("vanilla");
  const exported = api.mbCEPGProfilesExport("往返方案");
  const target = JSON.parse(exported);
  let r = api.mbCEPGProfilesImport(exported, false);
  assert(r.ok === false && r.needConfirm === true && wroteKeys().length === 0, "2.1 未确认导入不写入");
  r = api.mbCEPGProfilesImport("{bad", true);
  assert(r.ok === false && /JSON 解析失败/.test(r.error) && wroteKeys().length === 0, "2.2 坏 JSON 拒绝且不写入");
  const unknown = JSON.parse(exported); unknown.unknown_key = 1;
  r = api.mbCEPGProfilesImport(JSON.stringify(unknown), true);
  assert(r.ok === false && /未知字段/.test(r.error) && wroteKeys().length === 0, "2.3 未知键拒绝且不写入");
  api.mbCEPlayerGameReset();
  assert(api.mbCEPlayerGameStatus().on === 0, "2.4 清空当前方案");
  r = api.mbCEPGProfilesImport(exported, true);
  assert(r.ok === true && wroteKeys().filter(function (k) { return k.indexOf("pgprofile:") === 0; }).length === 1, "2.5 显式确认后导入成功并写入 pgprofile 留痕");
  const cur = api.mbCEPGProfileSnapshot("往返方案");
  assert(JSON.stringify(cur.on) === JSON.stringify(target.on) && JSON.stringify(cur.subs) === JSON.stringify(target.subs) && cur.passive === target.passive && cur.mode === target.mode, "2.6 导出→清空→导入往返值一致");
  const tkey = wroteKeys().filter(function (k) { return k.indexOf("pgprofile:") === 0; })[0];
  const ul = api.undoList();
  assert(ul.some(function (it) { return it.key === tkey && it.type === "pgprofile"; }) && api.undoLabel("pgprofile") === "玩家游戏方案", "2.7 方案留痕进入回退中心并有中文标签");
  const ur = api.undoOne(tkey);
  assert(ur.ok === true && api.mbCEPlayerGameStatus().on === 0 && stNow().passive === 1 && stNow().mode === "fun", "2.8 单条回退恢复导入前状态");
  assert(!V.mbCE_wrote[tkey], "2.9 回退后留痕移除");
  V.mbCE_wrote["pgprofile:bad"] = { type: "pgprofile", path: "mbCE_playerGame", before: null, t: Date.now() };
  assert(api.undoOne("pgprofile:bad").ok === false, "2.10 缺首次快照的方案留痕拒绝回退");
  delete V.mbCE_wrote["pgprofile:bad"];

  V.mbCE_pure = 1;
  const pcount = wroteKeys().length;
  r = api.mbCEPGProfilesImport(exported, true);
  assert(r.ok === false && /纯净模式/.test(r.message) && wroteKeys().length === pcount, "2.11 纯净模式拒绝方案导入且不留痕");
  V.mbCE_pure = 0;

  assert(api.mbCEPGProfileSaveCurrent("应用方案").ok, "2.12 保存方案供应用");
  r = api.mbCEPGProfileApply("应用方案");
  assert(r.ok === true && api.mbCEPlayerGameStatus().on === 0, "2.13 应用自定义方案覆盖当前状态");

  section("3. 玩家页自定义方案 / 导入导出 UI");
  api.open();
  const root = document.getElementById("mce-root");
  clearWrote(); localStorage.clear();
  api.mbCEPlayerGameSet("presets", true);
  api.renderPlayerGame();
  let pane = root.querySelector('[data-pane="player"]');
  assert(!!pane.querySelector(".mce-pg-profile-box") && !!pane.querySelector(".mce-pg-profile-name"), "3.1 预设条下显示自定义方案与导入导出区");
  let nameInp = pane.querySelector(".mce-pg-profile-name");
  nameInp.value = "UI方案";
  pane.querySelector(".mce-pg-profile-save").click();
  pane = root.querySelector('[data-pane="player"]');
  const savedBtn = pane.querySelector('[data-pg-profile="UI方案"]');
  assert(!!savedBtn && !!pane.querySelector('[data-pg-profile-del="UI方案"]'), "3.2 页面保存后出现自定义方案按钮与删除按钮");
  savedBtn.click();
  pane = root.querySelector('[data-pane="player"]');
  assert(api.mbCEPlayerGameStatus().on === 1, "3.3 点击自定义方案按钮应用状态");
  pane.querySelector('[data-pg-profile-del="UI方案"]').click();
  pane = root.querySelector('[data-pane="player"]');
  assert(!pane.querySelector('[data-pg-profile="UI方案"]'), "3.4 点击删除按钮移除自定义方案");
  /* 非法名称 UI 提示 */
  pane.querySelector(".mce-pg-profile-name").value = "";
  pane.querySelector(".mce-pg-profile-save").click();
  assert((root.querySelector(".mce-status").textContent || "").indexOf("1-24") !== -1, "3.5 空方案名 UI 报错提示");
  pane = root.querySelector('[data-pane="player"]');
  const io = pane.querySelector(".mce-pg-profile-io");
  pane.querySelector(".mce-pg-profile-export").click();
  assert(io.value.indexOf('"schema":"mbce.pg.profile.v1"') !== -1, "3.6 导出按钮填充 JSON 文本框");
  const confirmBtn = pane.querySelector(".mce-pg-profile-confirm");
  assert(confirmBtn.disabled === true, "3.7 确认导入初始禁用");
  io.value = "{bad";
  pane.querySelector(".mce-pg-profile-preview").click();
  assert(confirmBtn.disabled === true && (root.querySelector(".mce-status").textContent || "").indexOf("校验失败") !== -1, "3.8 坏 JSON 校验失败且确认按钮保持禁用");
  io.value = io.value && api.mbCEPGProfilesExport("UI导入");
  pane.querySelector(".mce-pg-profile-preview").click();
  assert(confirmBtn.disabled === false && (root.querySelector(".mce-status").textContent || "").indexOf("请点击") !== -1, "3.9 合法 JSON 校验通过并启用确认按钮");
  clearWrote();
  confirmBtn.click();
  assert(wroteKeys().some(function (k) { return k.indexOf("pgprofile:") === 0; }), "3.10 点击确认导入后写入留痕");

  console.log("\n" + (failures ? "FAILURES: " + failures : "ALL PASS") + " / " + passes);
  process.exit(failures ? 1 : 0);
} catch (e) {
  console.error("EXCEPTION:", e && e.stack || e);
  process.exit(1);
}
})();
