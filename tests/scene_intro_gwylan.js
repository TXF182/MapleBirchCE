/* v2.2.8 剧情补录 + 格威岚阶段线测试（TDD 先行）
 *
 * 覆盖：
 *  A 角色初见 7 条（Sam/Doren/Sydney/Wren/Whitney/Alex/Kylar）：注册、入口段、段落清单、角色归组、计入「原版剧情」区；
 *  B Eden/BlackWolf startPassage 修正（ForestHuntDebug → 真初见段），只改错位值、不动其它键；
 *  C 格威岚 13 条支线直达注册；
 *  D 格威岚 5 阶段：好感公式（total/love/pct）、按阶段补 gwylanTalked 到阈值、缺 yearning 拒绝、写入 stage-1、
 *    播放目标为 Gwylan Talk Shop。
 * 原版事实：Degrees of Lewdity 0.5.12.13，$gwylan.stage 唯一写入点 Gwylan Talk Shop；
 * gwylanLovePercent = ceil(love/(totalSets*2)*100)，love = 已解锁森林特装 + gwylanTalked 中森林特装数（wary>1 时扣 2*wary）。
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

const V = {
  player: {}, passage: "Room",
  NPCName: [{ nam: "Gwylan", init: 1, trust: 10, love: 20, dom: 0, lust: 0, trauma: 0, rage: 0, purity: 0, corruption: 0 }],
  characters: { npc: { Gwylan: { state: "active" } } },
  gwylan: { stage: 0, wary: 0, progress: 0 },
  gwylanTalked: [], gwylanSeen: [], specialClothes: []
};
global.V = V;
global.State = { variables: V, passage: "Room" };
/* 森林特装 3 套（A/B/C），另 1 套非森林（D）——用于验证 shop 过滤 */
const setupObj = {
  foodstuff: {}, bodyparts: [],
  specialClothesSets: {
    "forest-a": { shop: ["forest"] },
    "forest-b": { shop: ["forest", "town"] },
    "forest-c": { shop: ["forest"] },
    "town-d": { shop: ["town"] }
  },
  /* 衣服→套装关系走 item.sets（原版 getUnlockedSpecialSets 口径）；名字故意与套装键不同 */
  specialClothes: [
    { name: "forest-a-1", sets: ["forest-a"] },
    { name: "forest-a-2", sets: ["forest-a"] },
    { name: "forest-b-1", sets: ["forest-b"] },
    { name: "forest-c-1", sets: ["forest-c"] },
    { name: "town-d-1", sets: ["town-d"] }
  ]
};
global.setup = setupObj;
global.getSetup = function () { return setupObj; };
global.Story = { has: function () { return false; }, passages: [], size: 0, get: function () { return null; } };
global.passage = function () { return "Room"; };
global.localStorage = window.localStorage;
global.sessionStorage = window.sessionStorage;
localStorage.clear();

let played = [];
window.Engine = { play: function (n) { played.push(String(n)); } };
window.wikifier = function () {};

const jsPath = path.join(__dirname, "..", "javascript", "maplebirchce.js");
eval(fs.readFileSync(jsPath, "utf8") + "\n//# sourceURL=" + jsPath.replace(/\\/g, "/"));
const api = setup.mbStageCE;
assert(typeof api.introScenes === "function" && typeof api.gwylanStagePrepare === "function"
  && typeof api.sceneRoleOf === "function" && typeof api.applySceneStartFixes === "function", "API 已导出（introScenes/gwylanStagePrepare/sceneRoleOf/applySceneStartFixes）");

/* ================= A 角色初见 ================= */
section("A 角色初见 7 条");
const intros = api.introScenes();
assert(Array.isArray(intros) && intros.length === 7, "初见条目共 7 条");
const wantStart = {
  SamIntro: "Sam Park Intro", DorenIntro: "Doren Intro", SydneyIntro: "Sydney Library Intro",
  WrenIntro: "Smuggler Pub Wren Intro", WhitneyIntro: "Street Alex Cafe Whitney Intro",
  AlexIntro: "Street Alex Cafe React Intro", KylarIntro: "Kylar Intro Intervene"
};
Object.keys(wantStart).forEach(function (k) {
  const it = intros.filter(function (x) { return x.key === k; })[0];
  assert(!!it, "已注册 " + k);
  assert(it && it.startPassage === wantStart[k], k + " 入口段 = " + wantStart[k]);
  assert(it && Array.isArray(it.passages) && it.passages.length >= 2 && it.passages[0] === wantStart[k], k + " 段落清单以入口段开头且 ≥2 段");
});
assert(api.isVanillaSceneKey("SamIntro") === true && api.isVanillaSceneKey("GwylanShopHat") === false, "初见键计入原版区、格威岚支线不计入");
assert(api.vanillaSceneKeyCount() === 116, "原版名单长度 116（0.5.13.8 新增 6 键，未混入补录键）");
assert(api.sceneRoleOf("SamIntro") === "山姆 Sam", "SamIntro → 山姆 Sam");
assert(api.sceneRoleOf("DorenIntro") === "多伦 Doren", "DorenIntro → 多伦 Doren");
assert(api.sceneRoleOf("SydneyIntro") === "悉尼 Sydney", "SydneyIntro → 悉尼 Sydney");
assert(api.sceneRoleOf("WrenIntro") === "雷恩 Wren", "WrenIntro → 雷恩 Wren");
assert(api.sceneRoleOf("WhitneyIntro") === "惠特尼 Whitney", "WhitneyIntro → 惠特尼 Whitney");
assert(api.sceneRoleOf("AlexIntro") === "艾利克斯 Alex", "AlexIntro → 艾利克斯 Alex");
assert(api.sceneRoleOf("KylarIntro") === "凯拉尔 Kylar", "KylarIntro → 凯拉尔 Kylar");
assert(api.sceneRoleOf("GwylanShopHat") === "格威岚 Gwylan", "格威岚支线 → 格威岚 Gwylan");

/* ================= B Eden/BlackWolf 修正 ================= */
section("B Eden/BlackWolf startPassage 修正");
const fixes = api.sceneStartFixes();
assert(fixes.EdenIntro === "Forest Hunter Intro" && fixes.BlackWolfIntro === "Forest Wolf Cave Intro", "修正表：Eden→Forest Hunter Intro / BlackWolf→Forest Wolf Cave Intro");
const defs = {
  EdenIntro: { name: "Eden Intro", startPassage: "ForestHuntDebug", passages: ["ForestHuntDebug", "Forest Hunter Intro"] },
  BlackWolfIntro: { name: "Black Wolf Intro", startPassage: "ForestHuntDebug", passages: ["ForestHuntDebug", "Forest Wolf Cave Intro"] },
  KylarStalkingReversal: { name: "凯拉尔", startPassage: "Kylar Stalking Reversal Hide Confront" }
};
const applied = api.applySceneStartFixes(defs);
assert(applied.EdenIntro.startPassage === "Forest Hunter Intro", "EdenIntro 已修正为 Forest Hunter Intro");
assert(applied.BlackWolfIntro.startPassage === "Forest Wolf Cave Intro", "BlackWolfIntro 已修正为 Forest Wolf Cave Intro");
assert(applied.KylarStalkingReversal.startPassage === "Kylar Stalking Reversal Hide Confront", "非错位键不受影响");
const defs2 = { EdenIntro: { startPassage: "Forest Hunter Molestation" } };
api.applySceneStartFixes(defs2);
assert(defs2.EdenIntro.startPassage === "Forest Hunter Molestation", "已是正确值时不改写（只修 ForestHuntDebug 错位）");

/* ================= C 格威岚支线 13 条 ================= */
section("C 格威岚支线 13 条");
const sides = api.gwylanSideScenes();
assert(Array.isArray(sides) && sides.length === 13, "支线共 13 条");
const sideMap = {
  GwylanRitual: "Gwylan Ritual Select", GwylanHypnosis: "Gwylan Hypnosis Start",
  GwylanShopNowhere: "Forest Shop Nowhere", GwylanShopReunion: "Forest Shop Reunion",
  GwylanShopThief: "Forest Shop Thief", GwylanShopTrauma: "Forest Shop Trauma",
  GwylanShopIntruder: "Forest Shop Intruder", GwylanShopCollar: "Forest Shop Familiar Collar",
  GwylanShopHat: "Forest Shop Hat", GwylanShopLights: "Forest Shop Lights",
  GwylanShopSnoop: "Forest Shop Snoop", GwylanYearning: "Gwylan Yearning Start",
  GwylanPubSulking: "Gwylan Pub Sulking"
};
Object.keys(sideMap).forEach(function (k) {
  const it = sides.filter(function (x) { return x.key === k; })[0];
  assert(!!it && it.startPassage === sideMap[k], k + " → " + sideMap[k]);
  assert(!!it && Array.isArray(it.passages) && it.passages.length >= 2, k + " 段落清单 ≥2 段");
});

/* ================= D 格威岚 5 阶段 ================= */
section("D 格威岚 5 阶段");
const rows = api.gwylanStageRows();
assert(rows.length === 5 && rows[0].pct === 10 && rows[4].pct === 100, "5 档阈值 10/25/50/75/100");

V.specialClothes = [
  { name: "forest-a-1", unlocked: 2 }, { name: "forest-a-2", unlocked: 2 },
  { name: "forest-b-1", unlocked: 2 }, { name: "forest-c-1", unlocked: 1 }
];
V.gwylanTalked = []; V.gwylanSeen = []; V.gwylan = { stage: 0, wary: 0, progress: 3 };
let info = api.gwylanLoveInfo();
assert(info.total === 3, "森林特装总数 3（town-d 不计）");
assert(info.love === 2 && info.pct === 34, "已解锁 2 套 → love 2 / pct ceil(2/6*100)=34");

let pr = api.gwylanStagePrepare(1);
assert(pr.ok === false && /越过/.test(pr.message), "P34% 时回放阶段 1 → 拒绝（已解锁特装降不下来，原版会播阶段 2）");

V.specialClothes = []; V.gwylanTalked = []; V.gwylan = { stage: 0, wary: 0, progress: 3 };
pr = api.gwylanStagePrepare(1);
assert(pr.ok === true && V.gwylan.stage === 0 && V.gwylanTalked.length === 1, "空好感 → 阶段 1 补 1 项、stage=0");
played = [];
pr = api.gwylanStagePlay(1);
assert(pr.ok === true && played.length === 1 && played[0] === "Gwylan Talk Shop", "阶段 1 播放目标为 Gwylan Talk Shop");
api.gwylanStageRestoreTick("Forest Shop Entrance");
assert(V.gwylanTalked.length === 0 && V.gwylan.stage === 0 && !V.mbCE_gwylanStageRestore, "离开商店 → 还原 talked/stage 并清还原标记");
api.gwylanStageRestoreTick("Gwylan Talk Shop");
assert(V.gwylanTalked.length === 0 && !V.mbCE_gwylanStageRestore, "还原后再进 Talk Shop 不会二次还原（标记已清）");

V.specialClothes = []; V.gwylanTalked = []; V.gwylan = { stage: 0, wary: 0, progress: 3 };
pr = api.gwylanStagePrepare(2);
assert(pr.ok === true, "阶段 2 准备成功");
assert(V.gwylan.stage === 1, "准备阶段 2 → 写 stage=1（进店播完自动升 2）");
assert(V.gwylanTalked.length === 2, "补 2 个森林套装进 gwylanTalked（目标 love=ceil(0.25*6)=2）");
assert(V.gwylanTalked.every(function (x) { return ["forest-a", "forest-b", "forest-c"].indexOf(x) >= 0; }), "补入的都是森林特装");
info = api.gwylanLoveInfo();
assert(info.pct >= 25 && info.pct < 50, "补后 pct 落回阶段 2 区间 [25,50)");
api.gwylanStageRestoreTick("Forest Shop Entrance");
assert(V.gwylanTalked.length === 0 && V.gwylan.stage === 0, "阶段 2 播完同样还原");

V.specialClothes = []; V.gwylanTalked = []; V.gwylan = { stage: 0, wary: 0, progress: 3 };
pr = api.gwylanStagePrepare(5);
assert(pr.ok === false && /yearning/.test(pr.message), "阶段 5 缺 yearning → 拒绝并提示前置");
assert(V.gwylan.stage === 0 && V.gwylanTalked.length === 0, "拒绝时零写入");
V.gwylanSeen = ["yearning"];
V.specialClothes = [
  { name: "forest-a-1", unlocked: 2 }, { name: "forest-a-2", unlocked: 2 },
  { name: "forest-b-1", unlocked: 2 }, { name: "forest-c-1", unlocked: 2 }
];
pr = api.gwylanStagePrepare(5);
assert(pr.ok === true, "补 yearning + 满特装后阶段 5 准备成功");
assert(V.gwylan.stage === 4 && V.gwylanTalked.length === 3, "阶段 5：stage=4，unlocked 3 + talked 3 = love 6（满分）");
played = [];
pr = api.gwylanStagePlay(5);
assert(pr.ok === true && played.length === 1 && played[0] === "Gwylan Talk Shop", "播放目标为 Gwylan Talk Shop");

V.gwylan = { stage: 0, wary: 3, progress: 3 };
pr = api.gwylanStagePrepare(3);
assert(pr.ok === false && /wary|警惕/.test(pr.message), "wary>1 → 拒绝（先和解），避免对白错档");

/* ================= E 格威岚时间跳过 ================= */
section("E 格威岚时间跳过");
assert(typeof api.gwylanRitualSkip === "function" && typeof api.gwylanHypnoSkip === "function",
  "API 已导出（gwylanRitualSkip/gwylanHypnoSkip）");
const roleGw = api.getRolePlots("格威岚 Gwylan");
assert(roleGw && roleGw.items.some(function (i) { return i.key === "gwylan_ritual_now" && i.type === "action" && i.action === "gwylanRitualNow"; }),
  "角色组已注册「跳过下一次仪式等待」");
assert(roleGw && roleGw.items.some(function (i) { return i.key === "gwylan_hypno_now" && i.type === "action" && i.action === "gwylanHypnoNow"; }),
  "角色组已注册「跳过催眠冷却」");
const gwStageItems = roleGw.items.filter(function (i) { return i.surface === "stage"; });
const gwYanItems = roleGw.items.filter(function (i) { return i.surface === "yanling"; });
assert(gwStageItems.length === 7, "格威岚剧情项中 7 项标记 surface=stage（5 档阶段 + 兴趣拉满 + 讲故事），实际 " + gwStageItems.length);
assert(gwYanItems.length === 3, "格威岚剧情项中 3 项标记 surface=yanling（仪式 / 催眠 / 要求），实际 " + gwYanItems.length);
assert(roleGw.items.every(function (i) { return i.surface === "stage" || i.surface === "yanling"; }),
  "格威岚所有剧情动作都标记了归属页，不再留在剧情页");

V.gwylan = { stage: 0, wary: 0, progress: 3, timer: { ritual: 123456789, sample: 42 } };
let skip = api.gwylanRitualSkip();
assert(skip.ok === true && V.gwylan.timer.ritual === 0, "仪式倒计时清零（保留 timer 其它字段）");
assert(V.gwylan.timer.sample === 42, "仪式清零不动 timer.sample");
assert(/仪式/.test(skip.message), "仪式清零返回中文结果");

skip = api.gwylanRitualSkip();
assert(skip.ok === true && V.gwylan.timer.ritual === 0, "仪式已为 0 时幂等，不报错");

V.daily = { gwylan: { hypnosis: true } };
V.hypnosisTimers = {
  insight: { time: 80, max: 100 },
  peace: { time: 80, max: 100 },
  slumber: { time: 0, max: 100 }
};
skip = api.gwylanHypnoSkip();
assert(skip.ok === true && V.daily.gwylan.hypnosis === false, "清除每日一次标记");
assert(V.hypnosisTimers.insight.time === 50, "insight.time 压到 max/2（80 → 50），解除“效果仍强”门槛");
assert(V.hypnosisTimers.peace.time === 80 && V.hypnosisTimers.slumber.time === 0, "其它催眠效果计时不动（不误伤 peace/slumber）");
assert(/催眠/.test(skip.message), "催眠跳过返回中文结果");

delete V.daily;
delete V.hypnosisTimers;
skip = api.gwylanHypnoSkip();
assert(skip.ok === true && !V.daily && !V.hypnosisTimers, "缺 daily/hypnosisTimers 时不崩，也不凭空建壳（无副作用）");

V.gwylan = { stage: 0, wary: 0, progress: 3, timer: { ritual: 999 } };
V.daily = { gwylan: { hypnosis: true } };
V.hypnosisTimers = { insight: { time: 90, max: 100 } };
let act = api.applyRolePlotActionResult("gwylanRitualNow");
assert(act && act.ok === true && V.gwylan.timer.ritual === 0, "角色页动作 gwylanRitualNow 已接线");
act = api.applyRolePlotActionResult("gwylanHypnoNow");
assert(act && act.ok === true && V.daily.gwylan.hypnosis === false && V.hypnosisTimers.insight.time === 50,
  "角色页动作 gwylanHypnoNow 已接线");

/* ================= F 直接完成格威岚的要求 ================= */
section("F 直接完成格威岚的要求");
assert(typeof api.gwylanRequestDone === "function", "API 已导出（gwylanRequestDone）");
assert(roleGw && roleGw.items.some(function (i) { return i.key === "gwylan_request_now" && i.action === "gwylanRequestNow"; }),
  "角色组已注册「直接完成格威岚的要求」");

delete V.gwylan;
let rd = api.gwylanRequestDone();
assert(rd.ok === false && /尚未开启/.test(rd.message), "无 $gwylan → 拒绝并提示未开启线");

V.gwylan = { request: {}, requestCount: 2 };
rd = api.gwylanRequestDone();
assert(rd.ok === false && /没有进行中/.test(rd.message), "request 为空 → 拒绝（不伪造完成）");

global.Time = { date: { timeStamp: 5000 } };
V.daily = { gwylan: {} };
V.gwylan = { request: { event: "clothing", hold: "insight", items: [{ slot: "upper" }] }, requestCount: 2, requestSeed: 0.502, timer: {} };
rd = api.gwylanRequestDone();
assert(rd.ok === true, "有进行中的要求 → 完成");
assert(V.gwylan.requestDone === true, "requestDone=true（Gwylan Hypnosis Start:186 的唯一解锁判据）");
assert(V.gwylan.requestCount === 3, "requestCount 2 → 3");
assert(V.daily.gwylan.requestCompleted === true, "写 $daily.gwylan.requestCompleted（原版 3201，非 request）");
assert(V.gwylan.timer.clothing === 5000 + 14 * 86400, "同类要求冷却 +14 天（原版 3252）");
assert(V.gwylan.timer.requestLast === 5000, "timer.requestLast = 当前时间（原版 3253）");
assert(V.gwylan.requestLast && V.gwylan.requestLast.hold === "insight", "requestLast 保留 hold（回店可续“刚才那件事”）");
assert(V.gwylan.request && Object.keys(V.gwylan.request).length === 0, "request 清空（原版 3256）");
assert(Math.abs(V.gwylan.requestSeed - 0.503) < 1e-9, "requestSeed 0.502 → 0.503（原版 3259）");
assert(/已完成/.test(rd.message) && /14 天/.test(rd.message), "返回中文结果并说明冷却");

rd = api.gwylanRequestDone();
assert(rd.ok === false && /没有进行中/.test(rd.message), "重复点击 → 拒绝（幂等，不重复计数）");

delete global.Time;
V.gwylan = { request: { event: "sample" }, timer: {} };
rd = api.gwylanRequestDone();
assert(rd.ok === true && V.gwylan.timer.sample === undefined && /时间不可用/.test(rd.message),
  "游戏时间不可用 → 仍完成，跳过冷却写入且文案说明");

V.gwylan = { request: { event: "preen", hold: "insight" }, requestCount: 0, timer: {} };
global.Time = { date: { timeStamp: 9000 } };
let ar2 = api.applyRolePlotActionResult("gwylanRequestNow");
assert(ar2 && ar2.ok === true && V.gwylan.requestDone === true, "角色页动作 gwylanRequestNow 已接线");

/* 分支收口：DateTime 可用（原版 new DateTime(Time.date).addDays(n) 同口径）/ 抛错兜底 / $gwylan 非对象 */
window.DateTime = function (d) {
  this.addDays = function (n) { return { timeStamp: 100 + n * 86400 }; };
};
V.gwylan = { request: { event: "recipe" }, requestCount: undefined, requestSeed: 0.99, timer: {} };
rd = api.gwylanRequestDone();
assert(rd.ok === true && V.gwylan.requestCount === 1, "requestCount 缺失 → 按 0 起算为 1");
assert(V.gwylan.timer.recipe === 100 + 14 * 86400 && V.gwylan.timer.requestLast === 100, "DateTime 分支：+14 天 / requestLast 同口径");
assert(Math.abs(V.gwylan.requestSeed - 0.251) < 1e-9, "seed 0.99 → 0.251（round(0.741 % 0.74)+0.25，同原版取模）");
window.DateTime = function () { throw new Error("boom"); };
V.gwylan = { request: { event: "clothing" }, timer: {}, requestSeed: undefined };
rd = api.gwylanRequestDone();
assert(rd.ok === true && V.gwylan.timer.clothing === undefined && V.gwylan.requestSeed === undefined,
  "DateTime 抛错 → 兜底跳过冷却；无 seed 时不改写");
delete window.DateTime;
V.daily = { gwylan: {} };
V.gwylan = "broken";
rd = api.gwylanRequestDone();
assert(rd.ok === false && /尚未开启/.test(rd.message), "$gwylan 非对象 → 拒绝（不抛错）");

/* ================= E 爱意（兴趣）真实写入 / 讲故事限制 ================= */
section("E 格威岚爱意（兴趣）真实写入");
/* 旧档 / 第三方模组可能留下重复套装名：已讲套装按唯一名称计数，不能把 X / total 顶超分母。 */
V.specialClothes = [];
V.gwylanTalked = ["forest-a", "forest-a", "forest-b"];
V.gwylan = { wary: 0 };
const dupLove = api.gwylanLoveInfo();
assert(dupLove.talked === 2 && dupLove.love === 2,
  "重复的已讲套装只计一次（talked 2 / love 2，而不是 3）");
V.gwylanTalked = [];
/* 原版公式：love = 整套解锁的森林套装数 + $gwylanTalked 中森林套装数；总分 = 套装数*2。
   mock 3 个森林套装（forest-a 2 件、forest-b 1 件、forest-c 1 件），非森林 town-d 不参与。 */
V.specialClothes = [];
V.gwylanTalked = [];
V.gwylan = { wary: 0 };
let lm = api.gwylanLoveMax();
assert(lm.ok === true && lm.info.love === 6 && lm.info.pct === 100,
  "兴趣拉满：3 套全解锁 + 3 套故事 → love 6/6、P100（旧实现拿衣服名查套装表，只能到 50%）");
assert(V.specialClothes.filter(c => c.name.indexOf("forest-") === 0).every(c => c.unlocked === 2),
  "森林特装逐件解锁到 unlocked=2（原版 Gwylan 判定阈值）");
assert(V.specialClothes.every(c => c.name !== "town-d-1"), "非森林套装 town-d 不被误解锁");
assert(V.NPCName[0].love === 6, "原版 statusCheck 重算后 C.npc.Gwylan.love 同步为 6（游戏内看到 100%）");

V.specialClothes = [];
V.gwylanTalked = [];
lm = api.gwylanSetLove(4);
assert(lm.ok === true && lm.actual === 4 && V.NPCName[0].love === 4,
  "目标 4：先补 3 套故事、再解锁 1 套特装 → 爱意 4，且回读值与写入一致");
assert(lm.pct === 67, "P67%（ceil(4/6*100)）");
lm = api.gwylanSetLove(2);
assert(lm.ok === true && lm.actual === 2, "目标 2：摘掉未整套解锁的故事项可降到 2");
lm = api.gwylanSetLove(0);
assert(lm.ok === false && lm.actual === 1 && /最低/.test(lm.message),
  "目标 0：已解锁套装本身计入爱意，最低 1 并明确说明（不假装成功）");
assert(typeof api.gwylanLoveText === "function" && /爱意 P/.test(api.gwylanLoveText()), "面板展示文本可读");

V.daily = { gwylan: { clothesTalk: 3, enoughTalk: true } };
let ts = api.gwylanTalkSkip();
assert(ts.ok === true && V.daily.gwylan.clothesTalk === -1000 && V.daily.gwylan.enoughTalk === false,
  "讲故事限制：clothesTalk → -1000、enoughTalk → false（原版 gwylanOptionsClothing 两道判据）");
assert(/跨日自动恢复/.test(ts.message), "文案说明只当日有效");

/* ================= G 缺容器 / 未知阶段边界（07u 分支补测） ================= */
section("G 缺容器 / 未知阶段边界");
const savedSets = setupObj.specialClothesSets;
delete setupObj.specialClothesSets;
delete V.gwylan; delete V.characters; delete V.gwylanTalked; delete V.specialClothes; delete V.gwylanSeen;
let gEdge = api.gwylanLoveInfo();
assert(!!gEdge && gEdge.total === 0 && gEdge.love === 0, "缺 specialClothesSets/存档容器 → 爱意信息归零不抛");
assert(!!api.gwylanLoveMax(), "缺特装表时爱意拉满安全返回（不抛）");
assert(api.gwylanSetLove(2).ok === false, "缺特装表时爱意写入拒绝");
assert(api.gwylanStagePrepare(99).ok === false, "未知阶段 99 拒绝");
assert(api.gwylanStagePrepare(1).ok === false, "缺特装表时阶段准备拒绝");
assert(api.gwylanStagePlay(1).ok === false, "缺特装表时阶段播放拒绝（不调 Engine）");
let ritualEdge = null, ritualThrew = null;
try { ritualEdge = api.gwylanRitualSkip(); } catch (eRitual) { ritualThrew = eRitual; }
assert(!ritualThrew && !!ritualEdge, "缺 $gwylan 时仪式跳过安全返回" + (ritualThrew ? "（抛错 " + ritualThrew.message + "）" : ""));
let restoreThrew = null;
try { api.gwylanStageRestoreTick("Forest Shop Entrance"); } catch (eRestore) { restoreThrew = eRestore; }
assert(!restoreThrew, "无还原标记时离开商店 tick 安全空跑");
setupObj.specialClothesSets = savedSets;
V.gwylan = { stage: 0, wary: 0, progress: 3 };
V.gwylanTalked = []; V.specialClothes = []; V.gwylanSeen = [];
const noEngine = window.Engine;
window.Engine = null;
let playNoEngine = api.gwylanStagePrepare(1);
assert(playNoEngine.ok === true, "恢复特装表后阶段 1 可准备（引擎缺失不影响准备）");
playNoEngine = api.gwylanStagePlay(1);
assert(playNoEngine.ok === false && /引擎/.test(playNoEngine.message), "引擎缺失时播放拒绝并说明");
window.Engine = noEngine;

console.log("\n" + (failures ? "FAILURES=" + failures : "ALL PASS") + " passes=" + passes);
process.exit(failures ? 1 : 0);
