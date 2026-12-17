/* 原版属性扩展 / 按罪名编辑 / 0.5.14 剧情直达补洞 关键路径测试 */
"use strict";
const { JSDOM } = require("jsdom");
const fs = require("fs"), path = require("path");

let failures = 0, passes = 0;
function assert(cond, msg) {
  if (cond) { passes++; console.log("PASS: " + msg); }
  else { failures++; console.error("FAIL: " + msg); }
}
function section(n) { console.log("\n== " + n + " =="); }

const dom = new JSDOM("<!DOCTYPE html><html><body></body></html>", { pretendToBeVisual: true, url: "http://localhost/" });
const { window } = dom;
global.window = window;
global.document = window.document;
global.Node = window.Node;
global.Element = window.Element;
global.HTMLElement = window.HTMLElement;
global.HTMLSelectElement = window.HTMLSelectElement;

const crimeTypes = ["assault", "coercion", "destruction", "exposure", "obstruction", "prostitution", "resisting", "thievery", "petty", "trespassing"];
const crime = {};
crimeTypes.forEach(function (t) { crime[t] = { current: 10, history: 20, daily: 1, count: 3, countHistory: 4 }; });
const V = {
  player: {}, mbCE_wrote: {},
  fame: { sex: 100, prostitution: 100, rape: 100, bestiality: 100, exhibitionism: 100, pregnancy: 100, impreg: 100, good: 100, business: 100, scrap: 100, social: 100, model: 100, pimp: 100 },
  sexStats: { vagina: { pregnancy: { totalBirthEvents: 7 } }, anus: { pregnancy: { totalBirthEvents: 0 } } },
  control: 777, cool: 123, submissive: 888, coolmax: 450, controlmax: 1200,
  earSlime: { corruption: 5 }, crime: crime
};
global.V = V;
global.State = { variables: V, passage: "Room", temporary: {} };
global.setup = { crimeNames: {} };
global.Story = { has: function () { return false; }, passages: [], size: 0, get: function () { return null; } };
global.passage = function () { return "Room"; };
global.localStorage = window.localStorage;
window.maplebirch = { npc: {}, temporary: {} };
let earSlimeCount = 0;
const earFn = function () { return earSlimeCount; };
global.numberOfEarSlime = earFn;
window.numberOfEarSlime = earFn;

const jsPath = path.join(__dirname, "..", "javascript", "maplebirchce.js");
eval(fs.readFileSync(jsPath, "utf8") + "\n//# sourceURL=" + jsPath.replace(/\\/g, "/"));
const api = setup.mbStageCE;

function setVer(n) { window.StartConfig = { version_numeric: n }; }
function fameGroup() { return api.PANEL_QUICK_GROUPS.filter(function (g) { return g.title === "名声（fame）"; })[0]; }
function vanillaGroup() { return api.PANEL_QUICK_GROUPS.filter(function (g) { return g.title === "更多原版属性"; })[0]; }
function allPaths() { return api.PANEL_QUICK_GROUPS.reduce(function (a, g) { return a.concat(g.items.map(function (it) { return it.path; })); }, []); }

/* ================= 1. 三版矩阵 ================= */
section("1 三版名声/上限矩阵");
assert(typeof api.mbCEQuickItemVisible === "function", "导出 mbCEQuickItemVisible");
assert(allPaths().indexOf("fame.dance") === -1, "三版都不加入未初始化的 fame.dance");
[[51213, 1750], [51308, 1750], [51404, 2000]].forEach(function (row) {
  setVer(row[0]);
  const visPimp = api.mbCEQuickItemVisible({ path: "fame.pimp", cond: "legacyOnly" });
  assert(row[0] < 51400 ? visPimp === true : visPimp === false, row[0] + " pimp 可见=" + visPimp);
  const visibleFame = fameGroup().items.filter(api.mbCEQuickItemVisible);
  assert(visibleFame.length === (row[0] < 51400 ? 13 : 12), row[0] + " 可见名声项 " + visibleFame.length + "（12 通用" + (row[0] < 51400 ? " + pimp" : "，pimp 隐藏") + "）");
  V.sexStats.vagina.pregnancy.totalBirthEvents = 7;
  assert(api.mbCEQuickCap(V, "fame.pregnancy") === row[1], row[0] + " total=7 上限=" + row[1]);
  V.sexStats.vagina.pregnancy.totalBirthEvents = 0;
  assert(api.mbCEQuickCap(V, "fame.pregnancy") === 250, row[0] + " total=0 上限=250");
});
setVer(51404);
assert(api.mbCEQuickCap(V, "cool") === 450 && api.mbCEQuickCap(V, "control") === 1200, "动态上限取 coolmax / controlmax");
assert(api.mbCEQuickCap(V, "schoolrep.herm") === 5 && api.mbCEQuickCap(V, "submissive") === 2000 && api.mbCEQuickCap(V, "grace") === 100 && api.mbCEQuickCap(V, "earSlime.corruption") === 100, "固定上限项正确");
assert(vanillaGroup().items.map(function (it) { return it.path; }).indexOf("control") !== -1, "更多原版属性组存在");

/* ================= 2. 条件显示与排版 ================= */
section("2 条件项渲染");
delete V.temple_rank; delete V.grace; earSlimeCount = 0;
api.open(); api.renderPlayerEdit();
const root = document.getElementById("mce-root");
assert(!root.querySelector('[data-mce-key="quick:grace"]'), "无神殿任职/无 grace → 隐藏 grace 行");
assert(!root.querySelector('[data-mce-key="quick:earSlime.corruption"]'), "earSlime 空壳且 numberOfEarSlime=0 → 隐藏耳史腐化");
assert(!root.querySelector('[data-mce-key="quick:fame.pimp"]'), "0.5.14 渲染隐藏 pimp 行");
V.temple_rank = "priest"; V.grace = 10; earSlimeCount = 1;
api.renderPlayerEdit();
const root2 = document.getElementById("mce-root");
assert(/恩典/.test(root2.querySelector('[data-mce-key="quick:grace"]').textContent), "神殿任职后显示「恩典」行");
assert(/耳史腐化/.test(root2.querySelector('[data-mce-key="quick:earSlime.corruption"]').textContent), "numberOfEarSlime>0 后显示「耳史腐化」行");
assert(root2.textContent.indexOf("— 状态与倾向 —") !== -1 && root2.textContent.indexOf("— 旧版专属 —") === -1, "分组小节标题渲染，5.14 隐藏 pimp 后不出现旧版专属小节");
setVer(51213); api.renderPlayerEdit();
assert(!!document.getElementById("mce-root").querySelector('[data-mce-key="quick:fame.pimp"]'), "旧版渲染 pimp 行");
assert(document.getElementById("mce-root").textContent.indexOf("— 旧版专属 —") !== -1, "旧版出现旧版专属小节");
setVer(51404);

/* ================= 3. 预设不碰新组 ================= */
section("3 预设边界");
V.control = 777; V.cool = 123; V.submissive = 888; V.fame.pimp = 100;
api.applyQuickPreset("fresh");
assert(V.control === 777 && V.cool === 123 && V.submissive === 888, "经典开局不碰更多原版属性");
assert(V.fame.sex === 0 && V.fame.pregnancy === 0 && V.fame.model === 0, "经典开局清零 12 项通用名声");
assert(V.fame.pimp === 100, "0.5.14 经典开局不写被迁移删除的 fame.pimp");
api.applyQuickPreset("max");
assert(V.control === 777 && V.cool === 123 && V.submissive === 888, "全属性拉满不碰更多原版属性");
assert(api.mbCEQuickStatsOwned(V), "max 预设接管数值（标记为 max）");

/* ================= 4. 按罪名编辑 ================= */
section("4 按罪名编辑");
let sr = api.mbCEVanillaCrimeSetField("thievery", "current", "500");
assert(sr.ok && V.crime.thievery.current === 500 && V.crime.thievery.count === 3 && V.crime.thievery.history === 20, "单罪名写 current=500 不联动 count/history");
assert(!!V.mbCE_wrote["cheat:player-self:p:crime.thievery.current"], "写入走玩家面板通道，带留痕");
let lr = api.mbCEVanillaCrimeFieldLock("thievery", "history", "120");
assert(lr.ok && api.mbCELockHas("crime.thievery.history") && V.crime.thievery.history === 120, "单罪名字段可锁定并写入");
let ur = api.mbCEVanillaCrimeFieldUndo("thievery", "history");
assert(ur.ok && V.crime.thievery.history === 20 && !api.mbCELockHas("crime.thievery.history"), "回退同时解除锁定并还原原值");
let sad = api.mbCEVanillaCrimeSetField("assault", "current", "55");
let lk2 = api.mbCEVanillaCrimeFieldLock("assault", "current", "66");
let ud2 = api.mbCEVanillaCrimeFieldUndo("assault", "current");
assert(sad.ok && lk2.ok && ud2.ok && V.crime.assault.current === 10 && !V.mbCE_wrote["lock:crime.assault.current"], "有面板留痕时回退也清掉锁定留痕（防全局回退中心复活旧值）");
let bad = api.mbCEVanillaCrimeSetField("thievery", "count", "2.5");
assert(!bad.ok && V.crime.thievery.count === 3, "非整数次数被拒绝");
let rel = api.mbCEVanillaCrimeSetField("assault", "current", "+5");
assert(rel.ok && V.crime.assault.current === 15, "罪名证据支持 +N 相对写法");
let empty = api.mbCEVanillaCrimeSetField("assault", "current", "");
assert(!empty.ok && V.crime.assault.current === 15, "空输入被拒绝且不改原值");
let unkField = api.mbCEVanillaCrimeSetField("assault", "nope", "1");
assert(!unkField.ok && unkField.message.indexOf("未知犯罪字段") !== -1, "未知字段给出中文拒绝文案");
let unkType = api.mbCEVanillaCrimeSetField("nope", "current", "1");
assert(!unkType.ok && unkType.message.indexOf("该罪名结构不存在") !== -1, "未知罪名给出中文拒绝文案");
let relDown = api.mbCEVanillaCrimeSetField("assault", "current", "-1");
assert(relDown.ok && V.crime.assault.current === 14, "罪名证据支持 -N 相对写法");
let neg = api.mbCEVanillaCrimeSetField("assault", "current", "-200");
assert(!neg.ok && neg.message.indexOf("不能低于") !== -1 && V.crime.assault.current === 14, "低于下限被拒绝且不改原值");
assert(api.mbCEVanillaCrimeTypeZh("thievery") === "盗窃" && api.mbCEVanillaCrimeFieldZh("countHistory") === "案底次数", "罪名/字段中文映射");
const uname = api.mbCEUndoItemName("cheat:player-self:p:crime.thievery.current", { path: "crime.thievery.current" });
assert(uname.indexOf("犯罪证据") !== -1 && uname.indexOf("盗窃") !== -1 && uname.indexOf("当前证据") !== -1, "回退中心显示中文罪名/字段，实际 " + uname);
assert(api.zhKey("history") === "历史", "全局 history 仍为成绩科目「历史」不被覆盖");
assert(api.mbCEQuickItemVisible(null) === false, "空条目不显示");
assert(api.mbCEQuickCap(V, "不存在的路径") === 0, "未知属性动态上限回落 0");

/* ================= 5. 0.5.14 剧情直达补洞 ================= */
section("5 0.5.14 直达补洞");
delete V.avery_tower; delete V.avery_mansion; delete V.pronoun; delete V.endear;
global.C = { npc: { Avery: { pronoun: "f" } } }; window.C = global.C;
api.ensureSceneStateFor("SV Skyscraper Foundation");
assert(!!V.avery_tower && Array.isArray(V.avery_tower.effects) && V.avery_tower.progress === 0, "Skyscraper 直达补 $avery_tower 壳（含 effects 数组）");
assert(V.avery_mansion === undefined, "只补塔壳，不建 $avery_mansion 壳误判进庄园");
V.avery_tower.progress = 60; V.avery_tower.effects.push("theft");
api.ensureSceneStateFor("Skyscraper Foundation Insult");
assert(V.avery_tower.progress === 60 && V.avery_tower.effects.length === 1, "已有 $avery_tower 进度不被覆盖");
V.avery_tower = { progress: 10, effects: "bad" };
api.ensureSceneStateFor("Skyscraper Foundation");
assert(Array.isArray(V.avery_tower.effects) && V.avery_tower.progress === 10, "已有塔对象仅补缺失的 effects 数组，不改进度");
delete V.pronoun; delete V.endear; delete V.NPCList;
api.ensureSceneStateFor("SV Avery Pub Winter");
assert(V.pronoun === "f" && V.endear === 0, "无 wikifier 时也能补 pronoun 与 endear");
let wikCalls = [];
V.NPCList = [{ fullDescription: "Whitney", pronoun: "m" }]; V.pronoun = "m";
window.wikifier = function (name, arg) {
  wikCalls.push(name + ":" + arg);
  V.NPCList[0] = { fullDescription: "Avery", pronoun: "f" };
};
api.ensureSceneStateFor("SV Avery Pub Winter");
assert(V.pronoun === "f" && V.endear === 0, "SV Avery Pub Winter 无条件覆盖残留 pronoun 并补 endear 初值");
assert(wikCalls.length === 1 && wikCalls[0] === "npc:Avery" && V.NPCList[0].fullDescription === "Avery", "slot0 非 Avery 时调用 npc Avery 建人物上下文");
api.ensureSceneStateFor("Avery Pub Winter");
assert(wikCalls.length === 1, "slot0 已是 Avery 时不重复执行 npc 宏");
delete window.wikifier;

/* ================= 6. 言灵怀孕上限 0.5.14 ================= */
section("6 言灵怀孕上限版本化");
setVer(51404);
V.sexStats.vagina.pregnancy.totalBirthEvents = 2; V.fame.pregnancy = 500; delete V.mbCE_wrote;
let up = api.yanlingUncapPregnancyFame();
assert(up.ok && V.sexStats.vagina.pregnancy.totalBirthEvents === 7 && V.fame.pregnancy === 2000, "0.5.14 只抬到 7 次（+1 公式到 2000）");
assert(/上限 2000/.test(up.msg), "消息上限 2000");
delete window.StartConfig;

console.log("\nVANILLA QUICK CRIME STATE: passed=" + passes + " failed=" + failures);
process.exit(failures ? 1 : 0);