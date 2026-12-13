/* 绝望轮回（Hopeless Cycle，原版 0.5.13.8）数值作弊状态机测试
 *
 * 取证来源（game-05138\Degrees of Lewdity.html）：
 * - $hc 初始化 11 键（widget "hopelessCycleStart"：intro/hour/day/daysPassed/daily/suspicion/suspicionRevealed/
 *   dungeonTorchTime/dungeonTorchState/disposals/vanishedItems），全库 46 个 $hc.* 字段；
 * - $prisoner 14 键（love/health/cleanBody/cleanBandages/bandagesOn/talked/harmed/harmedRecently/
 *   punishmentsMissed/state/name/awakeTimer/hasEaten/loveRevealed）；
 * - 阈值：suspicion >= 80 → confessor；health <= 0 且无 secondChance → gameOver（Ending F）；health 夹具 clamp 4..30；
 *   love 门槛 30 / 45 / 60；punishmentsMissed >= 2 → endingETimer 3；
 * - $hcChallenge 26 开关（Museum Hopeless Cycle Story Challenge 原生 checkbox 矩阵）；
 * - $hcChallengesCompleted 23 键，值为「该挑战下的最高结局字母」""/"F"/"E"/"D"/"C"/"B"/"A"/"S"；
 * - $hcEndings 7 值 S/A/B/C/D/E/F，pushUnique + localStorage["hopelessCycle"] 拼接；
 * - 真结局：$hcEndings.includesAll("F","E","D","C","B","A") → $hc.trueEndAvailable。
 *
 * 本测试只看「面板写入 → 存档回读 → 留痕 → 回退」这条链，不伪造游戏段落。
 */
"use strict";
const { JSDOM } = require("jsdom");
const fs = require("fs"), path = require("path");

let failures = 0, passes = 0;
function assert(cond, msg) {
  if (cond) { passes++; console.log("PASS: " + msg); }
  else { failures++; console.error("FAIL: " + msg); }
}
function section(n) { console.log("\n== " + n + " ==="); }

const dom = new JSDOM("<!DOCTYPE html><html><body></body></html>", { pretendToBeVisual: true, url: "http://localhost/" });
const { window } = dom;
global.window = window;
global.document = window.document;
global.Node = window.Node;
global.Element = window.Element;
global.HTMLElement = window.HTMLElement;
global.HTMLSelectElement = window.HTMLSelectElement;

const played = [];
global.SugarCube = { Engine: { play: function (p) { played.push(p); } } };
window.SugarCube = global.SugarCube;

const V = { mbCE_wrote: {} };
global.V = V;
global.State = { variables: V, passage: "Room" };
global.setup = {};
global.Story = { has: function () { return false; }, passages: [], size: 0 };
global.passage = function () { return "Room"; };
global.localStorage = window.localStorage;
window.maplebirch = { npc: {}, temporary: {} };

const jsPath = path.join(__dirname, "..", "javascript", "maplebirchce.js");
eval(fs.readFileSync(jsPath, "utf8") + "\n//# sourceURL=" + jsPath.replace(/\\/g, "/"));
const api = setup.mbStageCE;

/* ================= 1. 数据表 ================= */
section("1 数据表");
assert(typeof api.mbCEHcFields === "function", "字段清单导出存在");
const fields = typeof api.mbCEHcFields === "function" ? api.mbCEHcFields() : { nums: [], bools: [], enums: [] };
assert(fields.nums.length >= 16, "数值字段 16（hc 8 + prisoner 8；handLocation / dogs 已纠正为枚举 / 数组）");
assert(fields.bools.length >= 13, "布尔字段 13（含 secondChance / forcedMove / daily 四项 / gameOver 等）");
assert(fields.enums.length === 3
  && fields.enums.some(function (f) { return f.path === "prisoner.state"; })
  && fields.enums.some(function (f) { return f.path === "hc.handLocation"; })
  && fields.enums.some(function (f) { return f.path === "hc.dungeonTorchState"; }),
  "枚举 3 组：prisoner.state（5）/ hc.handLocation（4）/ hc.dungeonTorchState（3）");
assert(typeof api.mbCEHcTraceLabel === "function" && api.mbCEHcTraceLabel("hc-suspicion") === "嫌疑值"
  && api.mbCEHcTraceLabel("hc-challenge-torchSnuffer") === "挑战：火把易灭"
  && api.mbCEHcTraceLabel("hc-daily") === "每日状态（整块清空）", "留痕 id 有中文标签（回退按钮不再露英文键）");
const challengeKeys = typeof api.mbCEHcChallengeKeys === "function" ? api.mbCEHcChallengeKeys() : [];
assert(challengeKeys.length === 26, "挑战开关 26 项（原版 $hcChallenge 全字段）");
const doneKeys = typeof api.MCE_HC_DONE_KEYS === "object" && api.MCE_HC_DONE_KEYS ? api.MCE_HC_DONE_KEYS : [];
assert(doneKeys.length === 23, "挑战完成表 23 键（原版 $hcChallengesCompleted 初始化键）");
const endingKeys = typeof api.mbCEHcEndingKeys === "function" ? api.mbCEHcEndingKeys() : [];
assert(endingKeys.length === 7 && endingKeys.indexOf("S") >= 0, "结局 7 值含 S");

/* ================= 2. 未进线拒绝 ================= */
section("2 未进线拒绝");
const st0 = typeof api.mbCEHcState === "function" ? api.mbCEHcState() : { exists: false };
assert(st0.exists === false, "无 $hc 时 state.exists=false");
const nr = typeof api.mbCEHcSetNum === "function" ? api.mbCEHcSetNum("hc.suspicion", 10) : { ok: true };
assert(nr.ok === false && /未进线|$hc/.test(nr.message), "无 $hc 时数值写入拒绝（不造键）");
assert(V.hc === undefined, "拒绝时不建 $hc");
const nbj = typeof api.mbCEHcSetBool === "function" ? api.mbCEHcSetBool("hc.suspicionRevealed", true) : { ok: true };
assert(nbj.ok === false, "无 $hc 时布尔写入拒绝");

/* ================= 3. 数值写入 / 钳制 / 留痕 / 回退 ================= */
section("3 数值写入与回退");
V.hc = {
  intro: false, hour: 9, day: 7, daysPassed: 0, daily: {}, suspicion: 3, suspicionRevealed: false,
  dungeonTorchTime: 6, dungeonTorchState: "lit", disposals: 0, vanishedItems: []
};
V.prisoner = {
  love: 0, loveRevealed: false, health: 8, cleanBody: 2, cleanBandages: 1, bandagesOn: true,
  talked: 0, harmed: 0, harmedRecently: 0, punishmentsMissed: 0, state: "catatonic", name: "the witch"
};
const st1 = api.mbCEHcState();
assert(st1.exists === true && st1.hc.suspicion === 3 && st1.prisoner.love === 0, "有 $hc 时读到真实值");

const w1 = api.mbCEHcSetNum("hc.suspicion", 90);
assert(w1.ok === true && V.hc.suspicion === 90, "suspicion 写 90 → 90");
assert(!!V.mbCE_wrote["vcore:hc-suspicion"], "留痕 vcore:hc-suspicion 存在");
assert(V.mbCE_wrote["vcore:hc-suspicion"].before === 3, "留痕 before 记首次写入前值 3");
const w2 = api.mbCEHcSetNum("hc.suspicion", 999);
assert(w2.ok === true && V.hc.suspicion === 100, "suspicion 超上限钳到 100");
const w3 = api.mbCEHcSetNum("hc.suspicion", -5);
assert(w3.ok === true && V.hc.suspicion === 0, "suspicion 负值钳到 0");
const w4 = api.mbCEHcSetNum("prisoner.health", 0);
assert(w4.ok === true && V.prisoner.health === 4, "health 下限钳到 4（避免误触 Ending F）");
const w5 = api.mbCEHcSetNum("prisoner.health", 99);
assert(w5.ok === true && V.prisoner.health === 30, "health 上限钳到 30（原版 clamp 4..30）");
const w6 = api.mbCEHcSetNum("prisoner.love", 120);
assert(w6.ok === true && V.prisoner.love === 100, "love 钳到 100");
const w7 = api.mbCEHcSetNum("hc.dungeonTorchTime", 999);
assert(w7.ok === true && V.hc.dungeonTorchTime === 11, "torchTime 钳到 11（原版 Math.clamp 0..11）");
const w8 = api.mbCEHcSetNum("prisoner.love", -30);
assert(w8.ok === true && V.prisoner.love === -20, "love 下限钳到 -20（原版 Math.clamp -20..100）");
const w9 = api.mbCEHcSetNum("prisoner.cleanBody", 15);
assert(w9.ok === true && V.prisoner.cleanBody === 4, "cleanBody 钳到 4（原版 clamp 0..4）");
const w10 = api.mbCEHcSetNum("prisoner.cleanBandages", 15);
assert(w10.ok === true && V.prisoner.cleanBandages === 4, "cleanBandages 钳到 4（原版 clamp 0..4）");
const w11 = api.mbCEHcSetNum("prisoner.harmedRecently", 99);
assert(w11.ok === true && V.prisoner.harmedRecently === 24, "harmedRecently 钳到 24（原版置 16/24 后每日 -1）");
const w12 = api.mbCEHcSetNum("hc.handLocation", 3);
assert(w12.ok === false && /未知/.test(w12.message), "handLocation 是字符串枚举，不接受数字写入");
assert(V.hc.handLocation === undefined, "数字写入 handLocation 不落档");
const bad1 = api.mbCEHcSetNum("hc.nope", 1);
assert(bad1.ok === false && /未知/.test(bad1.message), "未知字段拒绝并提示");
assert(V.hc.nope === undefined, "未知字段不写垃圾键");
const bad2 = api.mbCEHcSetNum("hc.suspicion", "abc");
assert(bad2.ok === false && /数字/.test(bad2.message), "非数字拒绝");

const u1 = api.mbCEHcUndo("hc-suspicion");
assert(u1.ok === true && V.hc.suspicion === 3, "回退 hc-suspicion → 还原 3");
assert(!V.mbCE_wrote["vcore:hc-suspicion"], "回退后留痕删除");
const u2 = api.mbCEHcUndo("hc-suspicion");
assert(u2.ok === false, "二次回退（留痕不存在）拒绝");

/* ================= 4. 布尔与枚举 ================= */
section("4 布尔与枚举");
const b1 = api.mbCEHcSetBool("hc.suspicionRevealed", true);
assert(b1.ok === true && V.hc.suspicionRevealed === true, "布尔写入 suspicionRevealed=true");
assert(!!V.mbCE_wrote["vcore:hc-suspicionRevealed"], "布尔留痕存在");
const b2 = api.mbCEHcSetBool("hc.suspicionRevealed", "yes");
assert(b2.ok === false && /布尔/.test(b2.message), "非布尔值拒绝");
const e1 = typeof api.mbCEHcSetEnum === "function" ? api.mbCEHcSetEnum("prisoner.state", "awake") : { ok: false };
assert(e1.ok === true && V.prisoner.state === "awake", "state 写 awake");
const e2 = typeof api.mbCEHcSetEnum === "function" ? api.mbCEHcSetEnum("prisoner.state", "dead") : { ok: true };
assert(e2.ok === false && /枚举|未知/.test(e2.message), "state 非法值拒绝");
const e3 = api.mbCEHcSetEnum("hc.handLocation", "guardhouse");
assert(e3.ok === true && V.hc.handLocation === "guardhouse", "handLocation 写 guardhouse（存档值保持原版英文键）");
assert(/卫兵室/.test(e3.message), "handLocation 回执显示中文「卫兵室」");
const e4 = api.mbCEHcSetEnum("hc.dungeonTorchState", "burnt");
assert(e4.ok === true && V.hc.dungeonTorchState === "burnt", "dungeonTorchState 写 burnt");
assert(api.mbCEHcEnumZh("prisoner.state", "awake") === "清醒", "枚举值显示中文（awake → 清醒）");
assert(api.mbCEHcEnumZh("hc.dungeonTorchState", "burnt") === "烧尽", "枚举值显示中文（burnt → 烧尽）");

/* ================= 4b 猎犬数组 ================= */
section("4b 猎犬数组");
V.hc.dogs = ["loud", "quiet"];
V.hc.dogsTimer = [0, 5];
const di = api.mbCEHcDogsInfo();
assert(di.exists === true && di.count === 2 && di.loud === 1, "猎犬快照：2 只 / 1 只吵闹");
const dg1 = api.mbCEHcResetDogs();
assert(dg1.ok === true && Array.isArray(V.hc.dogs) && V.hc.dogs.length === 0 && V.hc.dogsTimer[0] === 0, "猎犬复位 dogs=[]、dogsTimer=[0]");
const dgu = api.mbCEHcUndo("hc-dogs");
assert(dgu.ok === true && V.hc.dogs.length === 2 && V.hc.dogs[0] === "loud", "猎犬回退还原两只与计时");

/* ================= 5. 每日状态重置 ================= */
section("5 每日状态");
V.hc.daily = { washed: true, fed: true, fruit: 2, cellSheet: true };
V.hc.secondChance = true;
const d1 = api.mbCEHcDailyReset();
assert(d1.ok === true && Object.keys(V.hc.daily).length === 0, "按原版整块清空 $hc.daily（不是逐项置 false）");
assert(V.hc.secondChance === true, "$hc.secondChance 不受每日清空影响（它在 $hc 顶层）");
assert(!!V.mbCE_wrote["vcore:hc-daily"], "daily 重置留痕存在");
const d2 = api.mbCEHcUndo("hc-daily");
assert(d2.ok === true && V.hc.daily.washed === true && V.hc.daily.fruit === 2, "daily 回退还原整块（含数字 fruit）");

/* ================= 6. 挑战开关与完成表 ================= */
section("6 挑战");
V.hcChallenge = {};
challengeKeys.forEach(function (k) { V.hcChallenge[k] = false; });
const c1 = api.mbCEHcSetChallenge("torchSnuffer", true);
assert(c1.ok === true && V.hcChallenge.torchSnuffer === true, "单项挑战开 → true");
const c2 = api.mbCEHcSetChallenge("nope", true);
assert(c2.ok === false && /未知挑战/.test(c2.message), "未知挑战 key 拒绝");
const c3 = api.mbCEHcAllChallenges(true);
assert(c3.ok === true && challengeKeys.every(function (k) { return V.hcChallenge[k] === true; }), "全选 26 项 → 全 true");
const c4 = api.mbCEHcAllChallenges(false);
assert(c4.ok === true && challengeKeys.every(function (k) { return V.hcChallenge[k] === false; }), "全不选 → 全 false");
V.hcChallengesCompleted = {};
doneKeys.forEach(function (k) { V.hcChallengesCompleted[k] = ""; });
const cd1 = api.mbCEHcSetChallengeDone("handLongPatrol", "A");
assert(cd1.ok === true && V.hcChallengesCompleted.handLongPatrol === "A", "完成表写最高结局 A");
const cd2 = api.mbCEHcSetChallengeDone("handLongPatrol", "Z");
assert(cd2.ok === false && /字母|结局/.test(cd2.message), "非法字母拒绝");
const cd3 = api.mbCEHcSetChallengeDone("handLongPatrol", "");
assert(cd3.ok === true && V.hcChallengesCompleted.handLongPatrol === "", "空串清回未完成");
const cd4 = api.mbCEHcSetChallengeDone("nope", "A");
assert(cd4.ok === false, "完成表未知 key 拒绝");

/* ================= 7. 结局 ================= */
section("7 结局");
V.hcEndings = [];
const f1 = api.mbCEHcFillEndings();
assert(f1.ok === true && V.hcEndings.length === 7, "补齐 7 结局");
assert(endingKeys.every(function (k) { return V.hcEndings.indexOf(k) >= 0; }), "7 值齐全");
assert(V.feats && V.feats.currentSave && V.feats.currentSave["Trials of Faith"] !== undefined, "Trials of Faith 成就直写");
const f2 = api.mbCEHcFillEndings();
assert(f2.ok === true && V.hcEndings.length === 7, "重复补齐幂等（不重复 push）");
const fu = api.mbCEHcUndo("hc-endings");
assert(fu.ok === true && V.hcEndings.length === 0, "结局回退 → 清回空数组");
assert(!V.feats.currentSave["Trials of Faith"], "回退删除本次新增的 Trials of Faith");

/* ================= 8. 一键进线骨架 ================= */
section("8 一键进线骨架");
delete V.hc;
delete V.prisoner;
delete V.hcChallenge;
delete V.hcChallengesCompleted;
const en1 = api.mbCEHcEnter();
assert(en1.ok === true && V.hc && V.prisoner, "建 $hc / $prisoner 骨架");
assert(V.hc.suspicion === 3 && V.hc.dungeonTorchTime === 6 && V.hc.dungeonTorchState === "lit", "$hc 初始 11 键按原版初始化");
assert(Array.isArray(V.hc.vanishedItems) && V.hc.daily && typeof V.hc.daily === "object", "vanishedItems 数组 / daily 对象");
assert(V.prisoner.love === 0 && V.prisoner.health === 8 && V.prisoner.state === "catatonic", "$prisoner 初始值与 state=catatonic");
assert(V.hcChallenge && challengeKeys.every(function (k) { return V.hcChallenge[k] === false; }), "$hcChallenge 建 26 false");
assert(V.hcChallengesCompleted && doneKeys.every(function (k) { return V.hcChallengesCompleted[k] === ""; }), "$hcChallengesCompleted 建 23 空串");
assert(!!V.mbCE_wrote["vcore:hc-enter"], "进线留痕 vcore:hc-enter");
const en2 = api.mbCEHcEnter();
assert(en2.ok === true && /已存在/.test(en2.message), "已有 $hc 时进线幂等（不覆盖）");
const enu = api.mbCEHcUndo("hc-enter");
assert(enu.ok === true && V.hc === undefined, "进线回退删除骨架（原无 $hc 时）");

/* ================= 9. 结局跳转 ================= */
section("9 结局跳转");
played.length = 0;
const j1 = api.mbCEHcJumpEnding("F");
assert(j1.ok === true && played.length === 1 && played[0] === "Hopeless Cycle Ending F", "跳 Ending F → Engine.play 对应段落");
const j2 = api.mbCEHcJumpEnding("Z");
assert(j2.ok === false && /结局/.test(j2.message), "非法结局拒绝");
played.length = 0;
const j3 = api.mbCEHcJumpEnding("S");
assert(j3.ok === false, "S 无独立段落，拒绝跳转（原版 S 是真结局判定，不是 passage）");

/* ================= 10. 跨档写 localStorage ================= */
section("10 localStorage");
V.hcEndings = ["C"];
window.localStorage.setItem("hopelessCycle", "A,B");
const l1 = api.mbCEHcWriteLegacy();
assert(l1.ok === true, "写 localStorage 成功");
const lsVal = window.localStorage.getItem("hopelessCycle");
assert(lsVal.split(",").indexOf("A") >= 0 && lsVal.split(",").indexOf("C") >= 0, "与已有 A,B 合并后才写（不覆盖）");
const l2 = api.mbCEHcWriteLegacy();
assert(l2.ok === true && l2.added === 0, "二次写入无新增");

/* ================= 11. 面板渲染 ================= */
section("11 全局页渲染");
V.hc = {
  intro: false, hour: 9, day: 7, daysPassed: 0, daily: {}, suspicion: 3, suspicionRevealed: false,
  dungeonTorchTime: 6, dungeonTorchState: "lit", disposals: 0, vanishedItems: [], handLocation: "prayerroom"
};
V.prisoner = {
  love: 0, loveRevealed: false, health: 8, cleanBody: 2, cleanBandages: 1, bandagesOn: true,
  talked: 0, harmed: 0, harmedRecently: 0, punishmentsMissed: 0, state: "catatonic", name: "the witch"
};
V.hcEndings = [];
const pane = document.createElement("div");
document.body.appendChild(pane);
api.mbCERenderHopelessCycle(pane);
const text = pane.textContent || "";
assert(/绝望轮回/.test(text), "渲染出「绝望轮回」顶层组");
assert(/进度数值/.test(text) && /囚犯状态/.test(text) && /挑战与结局/.test(text) && /高危操作/.test(text), "四个二级组齐全");
assert(pane.querySelectorAll(".mce-group").length >= 4, "二级折叠组 >= 4");
assert(/僵直/.test(text) && /祈祷室/.test(text) && /燃着/.test(text), "枚举显示中文：僵直 / 祈祷室 / 燃着");
assert(text.indexOf("Ending A") < 0 && text.indexOf("Ending F") < 0, "结局下拉不再出现裸 Ending 英文");

console.log("\n" + (failures ? "FAILED " + failures + " / PASS " + passes : "ALL PASS (" + passes + ")"));
process.exit(failures ? 1 : 0);
