/* PKG-D 回归测试（P06-01/02/03/04, P07-01/02/03/04/05/06/07）
 *
 * 覆盖审查明细 11 条；每条至少一条断言。夹具形态对齐 pins_hook_state / avery_mansion_keep /
 * scene_intro_gwylan：jsdom + 直接 eval 构建产物，经 setup.mbStageCE 导出表调用。
 * 运行：node tests/fix_pkgD_regression.js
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
global.HTMLSelectElement = window.HTMLSelectElement;

const V = {
  player: {}, passage: "Room", mbCE_wrote: {},
  maplebirch: { transformation: {} }
};
global.V = V;
global.State = { variables: V, passage: "Room", temporary: {} };
const setupObj = {
  foodstuff: {}, bodyparts: [],
  specialClothesSets: {
    "forest-a": { shop: ["forest"] },
    "forest-b": { shop: ["forest", "town"] },
    "forest-c": { shop: ["forest"] },
    "town-d": { shop: ["town"] }
  },
  specialClothes: [
    { name: "fa-1", sets: ["forest-a"] },
    { name: "fa-2", sets: ["forest-a"] },
    { name: "fb-1", sets: ["forest-b"] },
    { name: "fc-1", sets: ["forest-c"] },
    { name: "td-1", sets: ["town-d"] }
  ]
};
global.setup = setupObj;
global.getSetup = function () { return setupObj; };
global.Story = { has: function () { return false; }, passages: [], size: 0, get: function () { return null; } };
global.passage = function () { return "Room"; };
global.localStorage = window.localStorage;
global.sessionStorage = window.sessionStorage;
window.maplebirch = { npc: {}, temporary: {} };

/* P07-01：真实宿主不存在 window.unfreezePlayerStats —— 夹具不伪造该全局；
   只提供 wikifier（CE 自身与模组都经它展开 widget），验证 wikifier 通道可触发收尾。 */
const wikiCalls = [];
window.wikifier = function (name) { wikiCalls.push(String(name || "")); };

const jsPath = path.join(__dirname, "..", "javascript", "maplebirchce.js");
if (!fs.existsSync(jsPath)) { console.error("FAIL: 缺构建产物 " + jsPath); process.exit(1); }
eval(fs.readFileSync(jsPath, "utf8") + "\n//# sourceURL=" + jsPath.replace(/\\/g, "/"));
const api = setup.mbStageCE;
if (!api) { console.error("FAIL: setup.mbStageCE 未挂载"); process.exit(1); }

/* ================= P06-01：scenePassages 为 truthy 非数组时归一化为空数组 ================= */
section("P06-01 scenePassages 非数组归一化");
V.scenePassages = 42; /* 数字：无 .includes，旧代码 `|| []` 不会兜底，求值抛 TypeError 被静默吞掉 */
const st01 = api.sceneStatus({ unlockedExpr: 'scenePassages.includes("Tutorial")' });
assert(Array.isArray(V.scenePassages), "truthy 非数组（数字 42）被归一化为空数组，不再保留坏类型");
assert(V.scenePassages.length === 0, "归一化结果为空数组");
assert(st01 && st01.state === "fail", "坏类型存档下条件按未达成处理，不抛错");
V.scenePassages = { garbage: true }; /* 普通对象同样无 .includes */
api.sceneStatus({ unlockedExpr: 'scenePassages.includes("Tutorial")' });
assert(Array.isArray(V.scenePassages), "普通对象同样归一化为空数组");
delete V.scenePassages;

/* ================= P06-02：凯拉尔重逢标记读写兼容布尔/字符串两种形态 ================= */
section("P06-02 kylar 重逢标记类型兼容");
const hasReunionApi = typeof api.mbCENpcReunionMeta === "function" && typeof api.mbCENpcReunionToggle === "function";
assert(hasReunionApi, "重逢标记读/写辅助已导出");
if (hasReunionApi) {
/* 旧版（无 StartConfig）：字符串槽，raw="dungeon" 视为已设 */
delete window.StartConfig;
V.kylarReunionScene = "dungeon";
const metaLegacy = api.mbCENpcReunionMeta("kylarReunionScene");
assert(metaLegacy.cur === "dungeon", "旧版字符串槽 \"dungeon\" 读出为已设");
V.kylarReunionScene = "";
assert(api.mbCENpcReunionMeta("kylarReunionScene").cur === "", "空串读出为未设置");
/* 514：布尔槽假设（本机无 0.5.14 证据，读取同时兼容 true 与 \"dungeon\"） */
window.StartConfig = { version_numeric: 51400 };
V.kylar = { searchingForPc: true };
assert(api.mbCENpcReunionMeta("kylarReunionScene").cur === "dungeon", "514 布尔 true 读出为已设");
V.kylar.searchingForPc = "dungeon";
assert(api.mbCENpcReunionMeta("kylarReunionScene").cur === "dungeon", "514 字符串 \"dungeon\" 也兼容读出为已设（类型证据边界）");
V.kylar.searchingForPc = false;
assert(api.mbCENpcReunionMeta("kylarReunionScene").cur === "", "514 布尔 false 读出为未设置");
/* 514 写入保持原布尔口径（假设固化：kylar.searchingForPc 为布尔槽） */
const tK = api.mbCENpcReunionToggle({ key: "kylarReunionScene", name: "凯拉尔" });
assert(tK.ok === true && V.kylar.searchingForPc === true, "514 设为地下重逢写布尔 true（原口径保持）");
const tK2 = api.mbCENpcReunionToggle({ key: "kylarReunionScene", name: "凯拉尔" });
assert(tK2.ok === true && V.kylar.searchingForPc === false, "514 清除写布尔 false");
delete window.StartConfig;
delete V.kylar; delete V.kylarReunionScene;
}

/* ================= P06-03：惠特妮附带写入失败要按失败提示 ================= */
section("P06-03 附带写入失败传播");
if (hasReunionApi) {
/* 合成条目：extra 指向不存在父级的路径，mbCEPlaceWriteRaw 必然返回失败 */
const tW = api.mbCENpcReunionToggle({ key: "whitneyReunionScene", name: "惠特妮", extra: { path: "ghost.parentSlot", val: 1 } });
assert(tW.ok === false, "附带字段写入失败时整体结果为失败（不再只按主标记提示成功）");
assert(/ghost\.parentSlot/.test(tW.message), "失败文案指明未写入成功的附带字段：" + tW.message);
delete V.ghost;
}

/* ================= P06-04：外观隐藏留痕 before 记录写入前态 ================= */
section("P06-04 外观隐藏 before 留痕");
V.transformationParts = { traits: { fang: "default" } };
V.mbCE_hide = {};
const rOn = api.mbCEHideApply("inner", true);
assert(rOn.ok === true, "隐藏内在写入成功");
const trOn = V.mbCE_wrote["part:inner"];
assert(!!trOn && trOn.before === false, "首次开启：before=false（写入前 hs.inner 为假），不再硬编码 true");
assert(trOn.after === true, "after=true");
const rOff = api.mbCEHideApply("inner", false);
assert(rOff.ok === true, "取消隐藏写入成功");
const trOff = V.mbCE_wrote["part:inner"];
assert(!!trOff && trOff.before === true, "再次关闭：before=true（写入前 hs.inner 为真）");
delete V.transformationParts; delete V.mbCE_hide; delete V.mbCE_wrote["part:inner"];

/* ================= P07-01：无 window.unfreezePlayerStats 时 wikifier 通道可收尾 ================= */
section("P07-01 unfreeze 收尾去 window 函数依赖");
assert(typeof window.unfreezePlayerStats !== "function", "夹具未伪造 window.unfreezePlayerStats（真实宿主形态）");
V.replayScene = { name: "m", startPassage: "SV A", passages: ["SV A"], exitpassage: "Room" };
V.mbCE_replayOnce = true;
V.mbCE_replayPending = true;
V.mbCE_queue = [{ key: "k07", name: "K07", startPassage: "SV A", used: true }];
window.wikifier("unfreezePlayerStats");
assert(V.replayScene === undefined, "wikifier 拦截到 unfreezePlayerStats → 清理 replayScene");
assert(V.mbCE_replayOnce === undefined && V.mbCE_replayPending === undefined, "重放一次性标记已清");
assert(Array.isArray(V.mbCE_queue) && V.mbCE_queue.length === 0, "used 队列项已清理");
assert(wikiCalls.indexOf("unfreezePlayerStats") !== -1, "原 wikifier 仍被调用（不吞宿主展开）");
/* 非 unfreeze 名不得误触发收尾 */
V.replayScene = { name: "m2", startPassage: "SV B", passages: ["SV B"], exitpassage: "Room" };
V.mbCE_replayOnce = true;
window.wikifier("freezePlayerStats");
assert(!!V.replayScene, "wikifier 收到 freezePlayerStats 不误清重放状态");
delete V.replayScene; delete V.mbCE_replayOnce; delete V.mbCE_replayPending; delete V.mbCE_queue;

/* ================= P07-01b：晚到/被重建的 wikifier 经一回合 passageinit 补装 =================
 * 启动 init() 只在开头调一次 hookUnfreezePlayerStats()；宿主 window.wikifier 晚到或被重建为
 * 新裸函数后，每回合 passageinit 路径必须重新武装 wikifier 通道，解冻时仍能收尾清理。 */
section("P07-01b 晚到 wikifier 经 passageinit 补装收尾");
const lateWikiCalls = [];
window.wikifier = function (name) { lateWikiCalls.push(String(name || "")); };
assert(!window.wikifier.__mbCEUnfreezeHooked, "新裸 wikifier 尚未被包装（模拟宿主晚到/被重建）");
assert(typeof api.mbCEOnPassageInit === "function", "passageinit 内部钩子已导出，可供夹具驱动一回合");
V.replayScene = { name: "m", startPassage: "SV A", passages: ["SV A"], exitpassage: "Room" };
V.mbCE_replayOnce = true;
V.mbCE_replayPending = true;
V.mbCE_queue = [{ key: "k07b", name: "K07B", startPassage: "SV A", used: true }];
api.mbCEOnPassageInit("Room");
assert(window.wikifier.__mbCEUnfreezeHooked === true, "一回合 passageinit 后新 wikifier 已被补装包装");
window.wikifier("unfreezePlayerStats");
assert(V.replayScene === undefined, "补装后 wikifier 拦截解冻 → 清理 replayScene");
assert(V.mbCE_replayOnce === undefined && V.mbCE_replayPending === undefined, "重放一次性标记已清");
assert(Array.isArray(V.mbCE_queue) && V.mbCE_queue.length === 0, "used 队列项已清理");
assert(lateWikiCalls.indexOf("unfreezePlayerStats") !== -1, "补装包装未吞宿主 wikifier 原逻辑");
delete V.replayScene; delete V.mbCE_replayOnce; delete V.mbCE_replayPending; delete V.mbCE_queue;

/* ================= P07-02：格威岚爱意写入留痕 + 可回退 ================= */
section("P07-02 格威岚爱意写入留痕与回退");
V.specialClothes = [{ name: "fa-1", sets: ["forest-a"], unlocked: 0 }];
V.gwylanTalked = [];
V.gwylan = { wary: 0 };
V.NPCName = [{ nam: "Gwylan", love: 0 }];
const loveRes = api.gwylanLoveMax();
assert(loveRes.ok === true, "兴趣拉满执行成功");
const loveTr = V.mbCE_wrote["vcore:gwylan-love"];
assert(!!loveTr && loveTr.before && loveTr.before.kind === "gwylan-love", "落 vcore:gwylan-love 留痕，before 带 kind");
assert(Array.isArray(loveTr.before.specialClothes) && loveTr.before.specialClothes[0].unlocked === 0, "快照记下写入前特装 unlocked=0");
const loveUndo = api.vanillaEconUndo("gwylan-love");
assert(loveUndo && loveUndo.ok === true, "gwylan-love 回退成功（MB_CE_ECON_UNDO 已注册）");
assert(V.specialClothes[0].unlocked === 0, "回退后特装 unlocked 还原为 0");
assert(Array.isArray(V.gwylanTalked) && V.gwylanTalked.length === 0, "回退后已讲套装还原为空");
delete V.specialClothes; delete V.gwylanTalked; delete V.gwylan; delete V.NPCName; delete V.mbCE_wrote["vcore:gwylan-love"];

/* ================= P07-04：gwylan_talk_skip 留痕带 kind + 处理器注册 ================= */
section("P07-04 gwylan_talk_skip 回退闭环");
V.daily = { gwylan: { clothesTalk: 3, enoughTalk: true } };
const ts = api.gwylanTalkSkip();
assert(ts.ok === true && V.daily.gwylan.clothesTalk === -1000 && V.daily.gwylan.enoughTalk === false, "讲故事限制已跳过");
const tsTr = V.mbCE_wrote["vcore:gwylan_talk_skip"];
assert(!!tsTr && tsTr.before && tsTr.before.kind === "gwylan_talk_skip", "留痕 before 补 kind=gwylan_talk_skip");
assert(tsTr.before.clothesTalk === 3 && tsTr.before.enoughTalk === true, "快照记下写入前 clothesTalk/enoughTalk");
const tsUndo = api.vanillaEconUndo("gwylan_talk_skip");
assert(tsUndo && tsUndo.ok === true, "gwylan_talk_skip 回退成功（不再报未知留痕类型）");
assert(V.daily.gwylan.clothesTalk === 3 && V.daily.gwylan.enoughTalk === true, "回退还原 clothesTalk=3 / enoughTalk=true");
delete V.daily; delete V.mbCE_wrote["vcore:gwylan_talk_skip"];

/* ================= P07-03：格威岚阶段动作（仪式/要求/催眠）留痕 + 可回退 ================= */
section("P07-03 格威岚阶段动作留痕与回退");
/* 仪式跳过 */
V.gwylan = { timer: { ritual: 1000, sample: 42 } };
const rs = api.gwylanRitualSkip();
assert(rs.ok === true && V.gwylan.timer.ritual === 0, "仪式倒计时清零");
const rsTr = V.mbCE_wrote["vcore:gwylan-ritual-skip"];
assert(!!rsTr && rsTr.before.kind === "gwylan-ritual-skip", "仪式跳过留痕带 kind");
const rsUndo = api.vanillaEconUndo("gwylan-ritual-skip");
assert(rsUndo && rsUndo.ok === true, "仪式跳过回退成功");
assert(V.gwylan.timer.ritual === 1000 && V.gwylan.timer.sample === 42, "回退还原 ritual=1000，sample 保留");
delete V.gwylan; delete V.mbCE_wrote["vcore:gwylan-ritual-skip"];

/* 直接完成要求 */
global.Time = { date: { timeStamp: 5000 } };
V.gwylan = { request: { event: "clothing", hold: "insight" }, requestCount: 2, requestSeed: 0.5, timer: { other: 7 } };
V.daily = { gwylan: {} };
const rd = api.gwylanRequestDone();
assert(rd.ok === true, "要求完成执行成功");
const rdTr = V.mbCE_wrote["vcore:gwylan-request-done"];
assert(!!rdTr && rdTr.before.kind === "gwylan-request-done", "要求完成留痕带 kind");
const rdUndo = api.vanillaEconUndo("gwylan-request-done");
assert(rdUndo && rdUndo.ok === true, "要求完成回退成功");
assert(V.gwylan.requestCount === 2, "回退还原 requestCount=2");
assert(V.gwylan.request && V.gwylan.request.event === "clothing", "回退还原 request 快照");
assert(V.gwylan.requestSeed === 0.5, "回退还原 requestSeed=0.5");
assert(V.gwylan.timer.clothing === undefined, "回退删除本次写入的冷却键");
assert(V.gwylan.timer.other === 7, "回退保留未动的 timer.other");
assert(V.daily.gwylan.requestCompleted === undefined, "回退删除 daily.requestCompleted（跨日字段按快照还原）");
delete global.Time; delete V.gwylan; delete V.daily; delete V.mbCE_wrote["vcore:gwylan-request-done"];

/* 催眠冷却跳过 */
V.daily = { gwylan: { hypnosis: true } };
V.hypnosisTimers = { insight: { time: 80, max: 100 }, peace: { time: 80, max: 100 } };
const hs = api.gwylanHypnoSkip();
assert(hs.ok === true && V.daily.gwylan.hypnosis === false && V.hypnosisTimers.insight.time === 50, "催眠冷却已跳过");
const hsTr = V.mbCE_wrote["vcore:gwylan-hypno-skip"];
assert(!!hsTr && hsTr.before.kind === "gwylan-hypno-skip", "催眠跳过留痕带 kind");
const hsUndo = api.vanillaEconUndo("gwylan-hypno-skip");
assert(hsUndo && hsUndo.ok === true, "催眠跳过回退成功");
assert(V.daily.gwylan.hypnosis === true, "回退还原每日标记 hypnosis=true");
assert(V.hypnosisTimers.insight.time === 80, "回退还原 insight.time=80");
assert(V.hypnosisTimers.peace.time === 80, "peace 计时未误伤");
delete V.daily; delete V.hypnosisTimers; delete V.mbCE_wrote["vcore:gwylan-hypno-skip"];

/* ================= P07-05：Avery npcState 空串/缺失按删键还原 ================= */
section("P07-05 Avery npcState 空值还原");
V.NPCNameList = ["Avery"];
V.NPCName = [{}]; /* 写入前 NPC 对象没有 state 字段 */
const au = api.vanillaAveryUndoKind(V, {
  kind: "avery-keep", fate: "", npcState: "", dismissScene: null, dismissWait: null,
  mansionBuilt: false, towerBuilt: false
}, "vcore:probe");
assert(au && au.ok === true, "空 npcState 回退处理器执行成功");
assert(V.NPCName[0].state === undefined, "原状态为空串/缺失 → 回退删除 npc.state（不停留在 active）");
assert(V.avery_fate === undefined, "fate 为空值同样删键");
/* 有值分支不受影响 */
V.NPCName[0].state = "active";
api.vanillaAveryUndoKind(V, { kind: "avery-keep", fate: "kicked", npcState: "dismissed", dismissScene: null, dismissWait: null, mansionBuilt: false, towerBuilt: false }, "vcore:probe2");
assert(V.NPCName[0].state === "dismissed", "有值 npcState 按快照写回 dismissed");
assert(V.avery_fate === "kicked", "有值 fate 按快照写回 kicked");
delete V.NPCNameList; delete V.NPCName; delete V.avery_fate;
delete V.mbCE_wrote["vcore:probe"]; delete V.mbCE_wrote["vcore:probe2"];

/* ================= P07-06：锁定路径拒绝原型链键 ================= */
section("P07-06 原型链路径段拒绝");
assert(api.mbCELockSet("__proto__.x", 1).ok === false, "拒绝 __proto__ 段");
assert(api.mbCELockSet("constructor.prototype.x", 1).ok === false, "拒绝 constructor.prototype 路径");
assert(api.mbCELockSet("prototype.x", 1).ok === false, "拒绝 prototype 段");
assert(api.mbCELockSet("constructor", 1).ok === false, "拒绝纯 constructor 段");
const okP = api.mbCELockSet("demo.flag", 1);
assert(okP.ok === true, "正常 varPath 仍可登记锁定");
api.mbCELockRemove("demo.flag");

/* ================= P07-07：null 哨兵归入跳过分支，不覆写 ================= */
section("P07-07 null 哨兵不被写回");
V.demoNull = null;
const ln = api.mbCELockSet("demoNull", 0);
assert(ln.ok === true, "null 槽位可登记锁定项");
assert(V.demoNull === null, "tick 不把 null 覆写成目标数字 0（哨兵语义保留）");
api.mbCELockTick();
assert(V.demoNull === null, "再次 tick 后 null 仍保留");
api.mbCELockRemove("demoNull");
delete V.demoNull;

console.log("\nFIX PKG-D REGRESSION: passed=" + passes + " failed=" + failures);
process.exit(failures ? 1 : 0);
