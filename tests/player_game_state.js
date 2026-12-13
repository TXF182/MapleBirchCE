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
assert(!!api, "setup.mbStageCE 已挂载");
assert(typeof api.mbCEPlayerGameRegistry === "function" && typeof api.mbCEPlayerGameSet === "function"
  && typeof api.mbCEPlayerGameTick === "function" && typeof api.renderPlayerGame === "function",
  "玩家的游戏 API 已导出");

/* ================= A 注册表 ================= */
section("A 注册表");
let reg = api.mbCEPlayerGameRegistry();
assert(Array.isArray(reg) && reg.length === 63, "注册表 63 项，实际 " + reg.length);
let groups = api.mbCEPlayerGameGroups();
assert(Array.isArray(groups) && groups.length === 7, "7 个分组，实际 " + groups.length);
const ids = reg.map(function (e) { return e.id; });
assert(ids.filter(function (x, i) { return ids.indexOf(x) !== i; }).length === 0, "id 全部唯一");
assert(reg.every(function (e) { return e.id && e.name && e.desc && Array.isArray(e.subs); }), "每项都有 id/name/desc/subs");
assert(reg.filter(function (e) { return e.group === "books"; }).length === 10, "书籍 10 项");
assert(reg.filter(function (e) { return e.group === "mirror"; }).length === 6, "镜子 6 项");
assert(reg.filter(function (e) { return e.group === "weapons"; }).length === 6, "武器 6 项");
assert(reg.filter(function (e) { return e.group === "system"; }).length === 9, "系统 9 项");
assert(reg.filter(function (e) { return e.group === "economy"; }).length === 1, "财神 1 项");
assert(reg.filter(function (e) { return e.group === "hypno"; }).length === 15, "催眠 15 项");
assert(reg.filter(function (e) { return e.group === "new"; }).length === 16, "新生特权 16 项");
assert(!!reg.find(function (e) { return e.id === "tentacle_king" && e.name === "触手王权"; }), "书籍触手王权已改名");
assert(!!reg.find(function (e) { return e.id === "tentacle_weapon" && e.name === "触手武具"; }), "武器触手武具已改名");
assert(!!reg.find(function (e) { return e.id === "tentacle_grow" && e.name === "触手培育"; }), "系统触手培育独立");
assert(JSON.stringify(reg).indexOf("DoLSims") === -1 && JSON.stringify(reg).indexOf("模拟人生") === -1, "游戏文案不含原模组名");
assert(reg.every(function (e) { return !/「[A-Za-z_]+」/.test(e.desc); }), "能力描述不出现英文属性键名");
assert(reg.every(function (e) { return !/尚未接入|仅登记开关|暂未生效|未接入/.test(e.desc); }), "文案无未接入残留");
assert(!!reg.find(function (e) { return e.id === "desire_intox" && e.desc.indexOf("「美貌」") !== -1; }), "催眠描述属性名已中文化");

/* ================= B 默认状态 ================= */
section("B 默认状态");
let st = api.mbCEPlayerGameState();
assert(st.passive === 1 && st.mode === "fun" && st.trait === 0, "默认：被动开 / 爽玩 / 特质未授予");
assert(Object.keys(st.on).length === 63, "on 有 63 个键");
assert(ids.every(function (id) { return st.on[id] === 0; }), "63 项默认全关");

/* ================= C 逐项开关 ================= */
section("C 逐项开关");
let r = api.mbCEPlayerGameSet("arsenal_open", true);
assert(r.ok === true, "开启百兵全开：" + r.message);
assert(V.mbCE_playerGame.on.arsenal_open === 1 && V.mbCE_playerGame.trait === 1, "主开关=1 + 特质已授予");
assert(V.prof.whip === 1000 && V.prof.spray === 1000, "武器熟练写入 1000");
let tr = global.T.traitLists.find(function (c) { return c.title === "枫桦扩展"; });
assert(!!tr && tr.traits.some(function (t) { return t.name === "玩家的游戏"; }), "特质已写入基础 traits 表");
r = api.mbCEPlayerGameSet("arsenal_open", false);
assert(r.ok === true && V.mbCE_playerGame.on.arsenal_open === 0, "关闭主开关");
assert(V.mbCE_playerGame.trait === 1, "关闭后特质保留");
assert(V.prof.whip === 10, "关闭后还原开启前值，不再保留 1000");
r = api.mbCEPlayerGameSet("nope", true);
assert(r.ok === false && /未知/.test(r.message), "未知能力拒绝并说明");

/* ================= D 子开关 ================= */
section("D 子开关");
r = api.mbCEPlayerGameSetSub("fortune_bless", "income", false);
assert(r.ok === true && V.mbCE_playerGame.on.fortune_bless === 1, "单独子开关会自动打开主开关");
assert(V.mbCE_playerGame.subs["fortune_bless|income"] === 0, "收入子项=0 已保留");
assert(api.mbCEPlayerGameMoneyAmount(100, "shop", {}) === 100, "收入子项关闭：+100 不变");
r = api.mbCEPlayerGameSetSub("fortune_bless", "income", true);
assert(r.ok === true && api.mbCEPlayerGameMoneyAmount(100, "shop", {}) === 400, "收入子项开启：+100 → 400");
r = api.mbCEPlayerGameSetSub("fortune_bless", "nope", true);
assert(r.ok === false && /未知子开关/.test(r.message), "未知子开关拒绝");

/* ================= E 一键 / 预设 / 模式 ================= */
section("E 一键 / 预设 / 模式");
r = api.mbCEPlayerGameAll(true);
assert(r.ok === true && api.mbCEPlayerGameStatus().on === 63, "一键全开 63 项");
assert(V.mbCE_playerGame.passive === 1, "一键全开包含特质被动");
r = api.mbCEPlayerGameAll(false);
assert(r.ok === true && api.mbCEPlayerGameStatus().on === 0 && V.mbCE_playerGame.passive === 0, "一键全关 63 项 + 被动关");
assert(V.mbCE_playerGame.trait === 1, "一键全关后特质保留");
r = api.mbCEPlayerGameReset();
assert(r.ok === true && api.mbCEPlayerGameStatus().on === 0 && V.mbCE_playerGame.passive === 1 && V.mbCE_playerGame.mode === "fun", "恢复默认：全关 + 被动开 + 爽玩");
assert(V.mbCE_playerGame.trait === 1, "恢复默认后特质保留");
r = api.mbCEPlayerGamePreset("library");
assert(r.ok === true && api.mbCEPlayerGameStatus().on === 25, "图书馆预设 25 项");
r = api.mbCEPlayerGamePreset("battle");
assert(r.ok === true && api.mbCEPlayerGameStatus().on > 0, "战斗预设生效：" + api.mbCEPlayerGameStatus().on + " 项");
r = api.mbCEPlayerGamePreset("life");
assert(r.ok === true && api.mbCEPlayerGameStatus().on > 0, "生活预设生效：" + api.mbCEPlayerGameStatus().on + " 项");
r = api.mbCEPlayerGamePreset("nope");
assert(r.ok === false && /未知预设/.test(r.message), "未知预设拒绝");
r = api.mbCEPlayerGameSetMode("vanilla");
assert(r.ok === true && V.mbCE_playerGame.mode === "vanilla", "切原版模式");
r = api.mbCEPlayerGameSetMode("fun");
assert(r.ok === true && V.mbCE_playerGame.mode === "fun", "切回爽玩模式");
r = api.mbCEPlayerGameSetMode("nope");
assert(r.ok === false, "未知模式拒绝");
r = api.mbCEPlayerGameSetPassive(false);
assert(r.ok === true && V.mbCE_playerGame.passive === 0, "特质被动可单独关");
r = api.mbCEPlayerGameSetPassive(true);
assert(r.ok === true && V.mbCE_playerGame.passive === 1, "特质被动可重新开");

/* ================= F 特质 ================= */
section("F 特质");
const cfg = api.mbCEPlayerGameTraitConfig();
assert(cfg.name === "玩家的游戏" && cfg.title === "枫桦扩展" && cfg.colour === "gold", "特质名称/分类/金色");
assert(typeof cfg.has === "function" && cfg.has() === true, "has() 读取存档标志（已授予）");
assert(typeof cfg.text === "function" && /63 项/.test(cfg.text()), "特质文案含 63 项");
const reg2 = api.mbCEPlayerRegisterTrait();
assert(reg2.ok === true, "重复注册幂等：" + reg2.message);
assert(tr.traits.filter(function (t) { return t.name === "玩家的游戏"; }).length === 1, "traits 表不重复");

/* ================= G 财神 ================= */
section("G 财神");
api.mbCEPlayerGameReset();
api.mbCEPlayerGameSet("fortune_bless", true);
assert(api.mbCEPlayerGameMoneyAmount(100, "shop", {}) === 400, "收入 +300% → ×4");
assert(api.mbCEPlayerGameMoneyAmount(-100, "shop", {}) === -50, "支出 -50% → ×0.5");
assert(api.mbCEPlayerGameMoneyAmount(100, "shop", { recordOnly: true }) === 100, "recordOnly 不改金额");
assert(api.mbCEPlayerGameMoneyAmount(0, "shop", {}) === 0, "0 保持 0");
api.mbCEPlayerGameSet("loot_carnival", true);
assert(api.mbCEPlayerGameMoneyAmount(100, "combat", {}) === 1600, "财神 + 战利品 = ×16");
assert(api.mbCEPlayerGameMoneyAmount(100, "shop", {}) === 1600, "非战斗进账也 ×4（财神×战利品）");
const hookOk = api.mbCEPlayerGameInstallMoneyHook();
assert(hookOk === true && window.statChange.money.__mbCEPG === true, "statChange.money 已包装");
window.statChange.money(100, "shop", {});
const lastCall = window.statChange.calls[window.statChange.calls.length - 1];
assert(lastCall.amount === 1600, "包装后原函数收到 1600");
assert(api.mbCEPlayerGameInstallMacroHooks() === 9, "宏钩子 9 个（money + 8 状态）");
assert(api.mbCEPlayerGameDiag().macroReady === 9, "诊断记录宏钩子 9/9");
const moneyMacro = Macro.get("money");
const mctx = { args: [100, "thievery"], seen: null };
moneyMacro.handler.call(mctx);
assert(mctx.seen && mctx.seen[0] === 1600, "money 宏路径：thievery 100 → 1600，实际 " + (mctx.seen && mctx.seen[0]));
mctx.args = [100, ""]; V.combat = 1;
moneyMacro.handler.call(mctx);
assert(mctx.seen && mctx.seen[0] === 1600, "money 宏路径：战斗中无 source 100 → 1600");
V.combat = 0;
api.mbCEPlayerGameSet("status_lock", true);
const painMacro = Macro.get("pain");
const pctx = { args: [50], seen: null };
painMacro.handler.call(pctx);
assert(pctx.seen && pctx.seen[0] === 0, "pain 宏路径：状态锁定 50 → 0，实际 " + (pctx.seen && pctx.seen[0]));
api.mbCEPlayerGameSet("status_lock", false);
api.mbCEPlayerGameSetMode("vanilla");
assert(api.mbCEPlayerGameMoneyAmount(100, "shop", {}) === 100, "原版模式暂停财神倍率");
const pctx2 = { args: [50], seen: null };
painMacro.handler.call(pctx2);
assert(pctx2.seen && pctx2.seen[0] === 50, "原版模式暂停状态宏改写");
api.mbCEPlayerGameSetMode("fun");
api.mbCEPlayerGameSet("fortune_bless", false);
api.mbCEPlayerGameSet("loot_carnival", false);
assert(api.mbCEPlayerGameMoneyAmount(100, "shop", {}) === 100, "关闭财神与战利品后不再乘");

/* ================= H tick ================= */
section("H tick");
api.mbCEPlayerGameReset();
V.physique = 100; V.physiquesize = 12000;
api.mbCEPlayerGameSet("all_stats_max", true);
api.mbCEPlayerGameTick();
assert(V.beauty === 10000 && V.physique === 12000 && V.willpower === 1000 && V.purity === 1000, "全属性满级写入：按 beautymax/physiquesize/willpowermax/purity 上限，实际 " + V.beauty + "/" + V.physique + "/" + V.willpower + "/" + V.purity);
assert(V.physique === V.physiquesize, "全属性满级：体能按体型上限封顶");
var musclePenalty = Math.trunc(((V.physique + V.physiquesize / 2) / V.physiquesize) * -100);
assert(musclePenalty >= -200, "全属性满级：肌肉惩罚保持正常档，不会压成男性外观");
api.mbCEPlayerGameSetSub("all_stats_max", "beauty", false);
V.beauty = 100;
api.mbCEPlayerGameTick();
assert(V.beauty === 100, "全属性子项关闭时不复写该项");
api.mbCEPlayerGameSetSub("all_stats_max", "beauty", true);
api.mbCEPlayerGameTick();
assert(V.beauty === 10000, "子项重新开启后复写上限");
api.mbCEPlayerGameSet("all_stats_max", false);
api.mbCEPlayerGameTick();
assert(V.physique === 100 && V.physiquesize === 12000, "全属性满级关闭：体能按原值还原");

/* H2) 全属性拉满按各项真实上限，其他模组抬高上限后同步；数值接管优先于玩家的游戏 */
api.mbCEPlayerGameReset();
api.mbCEPlayerGameSet("all_stats_max", false);
V.beauty = 100; V.willpower = 100; V.physique = 100; V.purity = 100;
V.beautymax = 18000; V.willpowermax = 1200; V.physiquesize = 12000; V.awarenessmax = 900;
V.promiscuitymax = 120; V.exhibitionismmax = 130; V.deviancymax = 140; V.puritymax = 1000;
V.mbCE_wrote = {};
const qm = api.applyQuickPreset("max");
assert(qm.ok && V.mbCE_quickStatsOwner === "max", "全属性拉满：按当前上限写入并接管数值");
assert(V.beauty === 18000 && V.willpower === 1200 && V.physique === 12000, "全属性拉满：美貌/意志/体能取 beautymax/willpowermax/physiquesize, 实际 " + V.beauty + "/" + V.willpower + "/" + V.physique);
assert(V.awareness === 900 && V.promiscuity === 120 && V.exhibitionism === 130 && V.deviancy === 140, "全属性拉满：意识/淫乱/暴露癖/异种癖取各自上限, 实际 " + V.awareness + "/" + V.promiscuity + "/" + V.exhibitionism + "/" + V.deviancy);
assert(V.purity === 1000 && V.handskill === 1000 && V.prof.whip === 1000, "全属性拉满：纯洁/技能/武器按上限, 实际 " + V.purity + "/" + V.handskill + "/" + V.prof.whip);
V.beautymax = 22000;
api.mbCEPlayerGameTick();
assert(V.beauty === 22000, "其他模组提高 beautymax 后，全属性拉满按新上限同步，实际 " + V.beauty);
V.beauty = 100; V.willpower = 100; V.deviancy = 100;
api.mbCEPlayerGameSet("all_stats_max", true);
api.mbCEPlayerGameTick();
assert(V.beauty === 22000 && V.willpower === 1200 && V.deviancy === 140, "数值接管期间玩家的游戏不覆盖全属性拉满, 实际 " + V.beauty + "/" + V.willpower + "/" + V.deviancy);
api.mbCEPlayerGameSet("blood_rage", true);
api.mbCEPlayerGameTick();
assert(V.physique === 12000, "接管期间血怒战神不抢体能数值, 实际 " + V.physique);
api.mbCEPlayerGameSet("undying_father", true);
api.mbCEPlayerGameTick();
api.mbCEPlayerGameSet("blood_rage", false);
api.mbCEPlayerGameSet("undying_father", false);
V.skulduggery = 999999;
api.mbCEPlayerGameTick();
assert(V.skulduggery === 1000, "未接管时玩家的游戏写入超过技能上限会被钳到 1000, 实际 " + V.skulduggery);
api.mbCEPlayerGameSet("all_stats_max", false);
assert(V.beauty === 22000 && V.willpower === 1200 && V.deviancy === 140, "关闭玩家的游戏能力不会把接管值还原成旧值");
assert(typeof api.mbCEQuickStatsRelease === "function", "导出解除数值接管 API");
const rel = api.mbCEQuickStatsRelease();
assert(rel.ok && !V.mbCE_quickStatsOwner, "解除数值接管后标记清除");
V.beauty = 100;
api.mbCEPlayerGameSet("all_stats_max", true);
api.mbCEPlayerGameTick();
assert(V.beauty === 22000, "解除接管后玩家的游戏重新按上限写入, 实际 " + V.beauty);
api.mbCEPlayerGameReset();
V.beautymax = 10000; V.willpowermax = 1000; V.awarenessmax = 1000;
V.promiscuitymax = 100; V.exhibitionismmax = 100; V.deviancymax = 100; V.puritymax = 1000;

api.mbCEPlayerGameSet("all_skills_max", true);
api.mbCEPlayerGameTick();
assert(V.skulduggery === 1000 && V.science === 1000 && V.prof.whip === 1000, "技能全满写入基础/学校/武器");
api.mbCEPlayerGameSetSub("all_skills_max", "skulduggery", false);
V.skulduggery = 10;
api.mbCEPlayerGameTick();
assert(V.skulduggery === 10, "技能子项关闭时不复写");

api.mbCEPlayerGameSet("status_lock", true);
V.stress = 100; V.trauma = 100; V.pain = 100; V.tiredness = 100; V.arousal = 100;
api.mbCEPlayerGameTick();
assert(V.stress === 0 && V.trauma === 0 && V.pain === 0 && V.tiredness === 0 && V.arousal === 0, "状态五项锁定 0");
api.mbCEPlayerGameSetSub("status_lock", "pain", false);
V.pain = 100;
api.mbCEPlayerGameTick();
assert(V.pain === 100, "疼痛子项关闭时不锁定");

api.mbCEPlayerGameSet("one_hit", true);
api.mbCEPlayerGameSet("absolute_defense", true);
V.combat = 1; V.pain = 100; V.NPCList[0].health = 100; V.NPCList[1].health = 100;
api.mbCEPlayerGameTick();
assert(V.NPCList[0].health === 0, "一击制胜：非 Boss 秒杀");
assert(V.NPCList[1].health === 50, "一击制胜：Boss 削 50%");
assert(V.pain === 0, "绝对防御：疼痛归零");
V.combat = 0;

api.mbCEPlayerGameReset();
api.mbCEPlayerGameSet("fate_driver", true);
V.tiredness = 2500; V.stress = 100; V.trauma = 100;
api.mbCEPlayerGameTick();
assert(V.stress === 0 && V.trauma === 0, "命运操盘：疲劳>2000 时压力/创伤归零");

api.mbCEPlayerGameSet("triple_form", true);
V.demon = 0; V.angel = 0; V.fallenangel = 0;
api.mbCEPlayerGameTick();
assert(V.demon === 10 && V.angel === 10 && V.fallenangel === 10, "三形共存：三形态写入");
api.mbCEPlayerGameSetSub("triple_form", "angel", false);
V.angel = 0;
api.mbCEPlayerGameTick();
assert(V.angel === 0, "三形子项关闭：天使不写");

api.mbCEPlayerGameSet("charmer", true);
V.NPCList.forEach(function (n) { n.love = 0; });
V.fame.prostitution = 500; V.fame.sex = 300; V.fame.rape = 200;
api.mbCEPlayerGameTick();
assert(V.NPCList.every(function (n) { return n.love === 100; }), "万人迷：NPC 好感拉满");
assert(V.fame.good === 999999, "万人迷：善名拉满");
assert(V.fame.prostitution === 0 && V.fame.sex === 0 && V.fame.rape === 0, "万人迷：恶名与负声望清零");

api.mbCEPlayerGameSet("tentacle_grow", true);
V.mbCE_pg_tentacleLevel = 0;
V.mbCE_playerGame.meta.lastGrowDay = null;
global.Time.days = 10;
api.mbCEPlayerGameTick();
assert(V.mbCE_pg_tentacleLevel === 1, "触手培育：首日 +1");
global.Time.days = 11;
api.mbCEPlayerGameTick();
assert(V.mbCE_pg_tentacleLevel === 2, "触手培育：次日再 +1");
api.mbCEPlayerGameTick();
assert(V.mbCE_pg_tentacleLevel === 2, "触手培育：同一天不重复 +1");
V.mbCE_pg_tentacleLevel = 19;
V.mbCE_playerGame.meta.lastGrowDay = null;
global.Time.days = 12;
api.mbCEPlayerGameTick();
assert(V.mbCE_pg_tentacleLevel === 20, "触手培育：上限 20 级，实际 " + V.mbCE_pg_tentacleLevel);
V.mbCE_playerGame.meta.lastGrowDay = null;
global.Time.days = 13;
api.mbCEPlayerGameTick();
assert(V.mbCE_pg_tentacleLevel === 20, "触手培育：到顶后不再增长");

api.mbCEPlayerGameReset();
V.mbCE_playerGame.meta.pleasureApplied = 0;
V.demon = 6; V.fallenangel = 4; V.purity = 1000;
api.mbCEPlayerGameSet("pleasure_lord", true);
assert(V.purity === 980, "欢愉主宰：恶魔 -10 / 堕天使 +9（内部 2000 制 → 980）");

/* ================= I 真实页面 ================= */
section("I 真实页面");
api.open();
const tabs = document.querySelectorAll(".mce-tabs button");
assert(tabs.length === 10 && tabs[0].getAttribute("data-tab") === "player" && tabs[0].textContent === "玩家的游戏", "顶层页签排最前");
tabs[0].click();
const pane = document.querySelector('[data-pane="player"]');
assert(pane && pane.classList.contains("mce-active"), "player 面板已激活");
assert(pane.querySelectorAll(".mce-pg-card").length === 63, "页面渲染 63 张卡");
assert(pane.querySelector(".mce-pg-hero").getAttribute("data-art") === "embedded", "页面横幅使用内嵌图片，不依赖外部文件");
assert(Array.from(pane.querySelectorAll(".mce-pg-badge")).some(function (b) { return /筹码/.test(b.textContent); }), "总览显示每日额度状态条");
assert(Array.from(pane.querySelectorAll(".mce-pg-card")).every(function (c) {
  return c.querySelector(".mce-pg-card-h .mce-pg-sw") !== null;
}), "每张卡一个主开关");
const search = pane.querySelector(".mce-pg-search");
search.value = "财神"; search.dispatchEvent(new window.Event("input", { bubbles: true }));
const visible = Array.from(pane.querySelectorAll(".mce-pg-card")).filter(function (c) { return c.style.display !== "none"; }).length;
assert(visible > 0 && visible < 63, "搜索过滤生效，可见 " + visible + " 项");
assert(V.mbCE_playerGame.trait === 1, "搜索不改变特质状态");
search.value = ""; search.dispatchEvent(new window.Event("input", { bubbles: true }));

const card = pane.querySelector('.mce-pg-card[data-pg-id="fate_driver"]');
assert(!!card, "找到命运操盘卡片");
card.querySelector(".mce-pg-sw").click();
assert(V.mbCE_playerGame.on.fate_driver === 1, "点击主开关写入存档");
const fav = card.querySelector(".mce-pg-fav");
fav.click();
assert(V.mbCE_playerGame.fav.fate_driver === 1, "收藏星可写");

const fortCard = pane.querySelector('.mce-pg-card[data-pg-id="fortune_bless"]');
const subTog = fortCard.querySelector(".mce-pg-subtog");
assert(!!subTog, "财神卡有子开关入口");
subTog.click();
const subPanel = fortCard.querySelector(".mce-pg-subs");
assert(subPanel.getAttribute("data-collapsed") === "0", "子开关面板展开");
const subSwitch = subPanel.querySelector(".mce-pg-sw");
subSwitch.click();
assert(V.mbCE_playerGame.on.fortune_bless === 1, "点子开关自动开主项");

api.mbCEPlayerGameSet("presets", true);
api.renderPlayerGame();
assert(!!pane.querySelector(".mce-pg-presets"), "开启预设方案后显示预设条");
clickText(pane, "图书馆");
assert(api.mbCEPlayerGameStatus().on === 25, "页面点「图书馆」预设生效");

const host = document.createElement("div");
api.mbCEPlayerGameRenderEntry(host);
assert(!!host.querySelector(".mce-pg-entry"), "全局页入口卡函数可渲染");
assert(/63 项/.test(host.textContent), "入口卡显示 63 项说明");

/* ================= J 边界与脏状态 ================= */
section("J 边界与脏状态");
assert(api.mbCEPlayerGameSet("no_such_id", true).ok === false, "未知能力拒绝");
assert(api.mbCEPlayerGameSetSub("fate_driver", "no_such_sub", true).ok === false, "未知子开关拒绝");
assert(api.mbCEPlayerGameFav("no_such_id").ok === false, "未知收藏项拒绝");
assert(api.mbCEPlayerGameMoneyAmount("not-a-number") === "not-a-number", "非数字金额原样透传");
assert(api.mbCEPlayerGameInstallMoneyHook() === true && api.mbCEPlayerGameInstallMoneyHook() === true, "金钱钩子重复安装幂等");

V.mbCE_pure = 1;
assert(api.mbCEPlayerGameSet("fate_driver", true).ok === false, "纯净模式拒绝单项写入");
assert(api.mbCEPlayerGameSetSub("fate_driver", "stress", true).ok === false, "纯净模式拒绝子开关写入");
assert(api.mbCEPlayerGameAll(true).ok === false, "纯净模式拒绝一键全开");
assert(api.mbCEPlayerGamePreset("full").ok === false, "纯净模式拒绝预设写入");
assert(api.mbCEPlayerGameMoneyAmount(100) === 100, "纯净模式不乘财神倍率");
V.mbCE_pure = 0;

V.mbCE_playerGame = { on: null, subs: "bad", fav: 0, flags: [], meta: null, passive: 0, mode: "x", trait: 2, filter: 5 };
api.mbCEPlayerGameStatus();
assert(V.mbCE_playerGame.on && typeof V.mbCE_playerGame.on === "object", "脏 on 被重建为对象");
assert(V.mbCE_playerGame.subs && typeof V.mbCE_playerGame.subs === "object", "脏 subs 被重建为对象");
assert(V.mbCE_playerGame.fav && typeof V.mbCE_playerGame.fav === "object", "脏 fav 被重建为对象");
assert(V.mbCE_playerGame.flags && typeof V.mbCE_playerGame.flags === "object", "脏 flags 被重建为对象");
assert(V.mbCE_playerGame.meta && typeof V.mbCE_playerGame.meta === "object", "脏 meta 被重建为对象");
assert(V.mbCE_playerGame.passive === 0 && V.mbCE_playerGame.mode === "fun" && V.mbCE_playerGame.trait === 0 && V.mbCE_playerGame.filter === "", "脏标量按白名单回落");

/* ================= K 真实钩子与可逆 ================= */
section("K 真实钩子与可逆");
api.mbCEPlayerGameReset();
V.map = { arrayList: ["A", "B", "C"], available: { Room: ["A"], Other: ["B"] }, hideLinks: true };
global.T.danger = 5000;
const baseDanger = function (mod, floor, allure, reroll) {
  if (!global.T.danger || reroll) { global.T.danger = 5000; }
  return global.T.danger >= floor - allure * mod;
};
assert(baseDanger(1, 4000, 0, true) === true, "基线 dangerEvent：reroll 可触发");
api.mbCEPlayerGameSet("allmap", true);
api.mbCEPlayerGameTick();
assert(V.map.available.Room.length === 3 && V.map.available.Other.length === 3, "全图通行：所有地点可达");
assert(V.map.hideLinks === false, "全图通行：地图链接不再隐藏");
assert(window.dangerEvent() === false, "全图通行：遇敌判定被拦截");
assert(global.T.danger === 1, "全图通行：T.danger 锁到 1");
assert(baseDanger(1, 9900, 0, true) === false, "全图通行：reroll=true 的局部 dangerEvent 也被压住");
api.mbCEPlayerGameSet("allmap", false);
assert(V.map.available.Room.length === 1 && V.map.hideLinks === true, "全图通行：关闭后还原原地图");
assert(window.dangerEvent() === true, "全图通行：关闭后恢复遇敌判定");
assert(global.T.danger === 5000, "全图通行：关闭后还原 T.danger，实际 " + global.T.danger);

api.mbCEPlayerGameReset();
V.beauty = 100;
api.mbCEPlayerGameSet("book_resonance", true);
api.mbCEPlayerGameSet("arsenal_open", true);
api.mbCEPlayerGameSet("mirror_lord", true);
api.mbCEPlayerGameTick();
assert(V.beauty === 105, "藏书共鸣：2 本 +5%，实际 " + V.beauty);
api.mbCEPlayerGameSet("quantum_cram", true);
api.mbCEPlayerGameSet("tentacle_king", true);
api.mbCEPlayerGameTick();
assert(V.beauty === 110, "藏书共鸣：4 本 +10%，实际 " + V.beauty);
api.mbCEPlayerGameSetSub("book_resonance", "b4", false);
api.mbCEPlayerGameTick();
assert(V.beauty === 105, "藏书共鸣：关闭 4 本档回落到 2 本档 +5%");
api.mbCEPlayerGameSet("book_resonance", false);
assert(V.beauty === 100, "藏书共鸣：关闭后还原基础属性");

api.mbCEPlayerGameSet("time_control", true);
global.Time.passCalls.length = 0;
global.Time.pass(300);
assert(global.Time.passCalls.length === 0, "时间掌控：5 分钟行动不耗时");
global.Time.pass(3600);
assert(global.Time.passCalls.length === 1 && global.Time.passCalls[0] === 3600, "时间掌控：长行动仍走原版");
api.mbCEPlayerGameSet("time_control", false);

api.mbCEPlayerGameSet("absolute_defense", true);
window.statChange.pain(50);
assert(window.statChange.lastPain === 0, "绝对防御：statChange.pain 正伤害归零");
api.mbCEPlayerGameSet("absolute_defense", false);

api.mbCEPlayerGameSet("wolf_firepower", true);
window.statChange.spray(-5);
assert(window.statChange.lastSpray === 0, "防狼火力：喷雾消耗归零");
api.mbCEPlayerGameSet("wolf_firepower", false);

api.mbCEPlayerGameReset();
V.beauty = 100;
V.mbCE_playerGame.meta.bak = {};
delete V.mbCE_playerGame.meta.passiveBak;
delete V.mbCE_playerGame.meta.passiveDone;
api.mbCEPlayerGameSetPassive(false);
assert(V.beauty === 100, "特质被动关闭：还原开启前属性，实际 " + V.beauty);
api.mbCEPlayerGameSetPassive(true);
assert(V.beauty === 110, "特质被动开启：全属性 +10%，实际 " + V.beauty);

api.mbCEPlayerGameReset();
V.beauty = 100;
V.deviancy = 100;
api.mbCEPlayerGameSet("all_stats_max", true);
assert(V.beauty === 10000, "全属性满级：写入美貌上限");
assert(V.deviancy === 100, "全属性满级：写入异种癖上限");
api.mbCEPlayerGameSetSub("all_stats_max", "beauty", false);
assert(V.beauty === 100, "全属性子项关闭：单项还原");
api.mbCEPlayerGameSetSub("all_stats_max", "deviancy", false);
assert(V.deviancy === 100, "全属性满级：异种癖子项关闭后还原");

api.mbCEPlayerGameReset();
V.physiquesize = 12000;
V.physique = 100;
api.mbCEPlayerGameSet("blood_rage", true);
assert(V.physique === 12000, "血怒战神：体能按体型上限封顶，实际 " + V.physique);
api.mbCEPlayerGameReset();
V.physique = 100;
api.mbCEPlayerGameSet("mirror_lord", true);
assert(V.physique === 12000, "镜界主宰：体能按体型上限封顶，实际 " + V.physique);
api.mbCEPlayerGameReset();
V.physique = 100;
api.mbCEPlayerGameSet("infinite_body", true);
assert(V.physique === 12000, "无限体能：体能按体型上限封顶，实际 " + V.physique);
api.mbCEPlayerGameReset();
V.physique = 100;
api.mbCEPlayerGameSet("killer_instinct", true);
assert(V.physique === 12000, "杀意增幅：体能按体型上限封顶，实际 " + V.physique);

api.mbCEPlayerGameReset();
V.physiquesize = 12000;
V.physique = 12000;
V.mbCE_playerGame.meta.passiveBak = null;
V.mbCE_playerGame.meta.passiveDone = 0;
api.mbCEPlayerGameSetPassive(true);
assert(V.physique === 12000, "特质被动 +10%：体能不超过体型上限，实际 " + V.physique);

api.mbCEPlayerGameReset();
V.physiquesize = 12000;
V.physique = 9000;
api.mbCEPlayerGameSet("tentacle_grow", true);
V.mbCE_pg_tentacleLevel = 20;
V.mbCE_playerGame.meta.tentacleBase = null;
V.mbCE_playerGame.meta.lastGrowDay = null;
api.mbCEPlayerGameTick();
assert(V.physique <= V.physiquesize, "触手培育 +10%/级：体能不超过体型上限，实际 " + V.physique);

api.mbCEPlayerGameReset();
V.physiquesize = 12000;
V.physique = 12000;
V.beauty = 100;
api.mbCEPlayerGameSet("book_resonance", true);
api.mbCEPlayerGameSet("page_link", true);
api.mbCEPlayerGameTick();
assert(V.physique === 12000, "藏书共鸣 +30%：体能不超过体型上限，实际 " + V.physique);

/* ================= L 增强效果（文案兑现） ================= */
section("L 增强效果");
api.mbCEPlayerGameReset();
V.skulduggery = 1000;
api.mbCEPlayerGameSet("all_skills_max", true);
assert(window.currentSkillValue("skulduggery") === 2000, "技能全满：检定 +100%，实际 " + window.currentSkillValue("skulduggery"));
api.mbCEPlayerGameSet("all_skills_max", false);

api.mbCEPlayerGameReset();
api.mbCEPlayerGameSet("fate_chips", true);
window.__mbCheckResult = false;
assert(window.combatSkillCheck("handskill", 0, "", 1000, 100) === true, "命运筹码：失败自动改判成功");
assert(V.mbCE_pg_chips === 8, "命运筹码：初始 9 枚，失败消耗 1 枚，实际 " + V.mbCE_pg_chips);

api.mbCEPlayerGameReset();
api.mbCEPlayerGameSet("fate_driver", true);
api.mbCEPlayerGameTick();
window.__mbCheckResult = false;
assert(window.combatSkillCheck("handskill", 0, "", 1000, 100) === true, "命运操盘：每日第 1 次失败重掷成功");
assert(window.combatSkillCheck("handskill", 0, "", 1000, 100) === true, "命运操盘：每日第 2 次失败仍可重掷");
assert(window.combatSkillCheck("handskill", 0, "", 1000, 100) === true, "命运操盘：每日第 3 次失败仍可重掷");
assert(window.combatSkillCheck("handskill", 0, "", 1000, 100) === false, "命运操盘：同一天第 4 次失败不再重掷");
V.mbCE_pg_chips = 0;
window.__mbCheckResult = true;
window.combatSkillCheck("handskill", 0, "", 1000, 100);
assert(V.mbCE_pg_chips === 1, "命运操盘：成功攒 1 枚筹码");

api.mbCEPlayerGameReset();
api.mbCEPlayerGameSet("quantum_cram", true);
window.__mbCheckResult = false;
assert(window.combatSkillCheck("science", 0, "", 1000, 100) === true, "量子速成：失败改判成功");

api.mbCEPlayerGameReset();
api.mbCEPlayerGameSet("charmer", true);
api.mbCEPlayerGameTick();
assert(V.seductionskill === 1000 && V.oralskill === 1000, "万人迷：社交技能拉满");
assert(C.npc.Amy.love === 100, "万人迷：NPC 认知好感拉满，实际 " + C.npc.Amy.love);
assert(V.fame.good === 999999, "万人迷：善名拉满");

api.mbCEPlayerGameReset();
api.mbCEPlayerGameSet("killer_instinct", true);
assert(api.mbCEPlayerGameInstallEnemyHealthHook() === true, "杀意增幅：enemyhealth 钩子安装返回 true");
T.enemyhealth = 100;
T.enemyhealth = 90;
assert(V.mbCE_playerGame.on.killer_instinct === 1, "杀意增幅：主开关已开");
const ehd = Object.getOwnPropertyDescriptor(global.T, "enemyhealth");
assert(!!ehd && typeof ehd.get === "function", "杀意增幅：enemyhealth 访问器已安装");
assert(T.enemyhealth === 80, "杀意增幅：敌方 10 点伤害放大为 20，实际 " + T.enemyhealth);

api.mbCEPlayerGameReset();
api.mbCEPlayerGameSet("omniscient", true);
V.skulduggery = 100;
window.statChange.skill("skulduggery", 10);
assert(V.skulduggery === 120, "万变全知：学习收益 ×2，实际 " + V.skulduggery);

api.mbCEPlayerGameReset();
api.mbCEPlayerGameSet("inner_eternal", true);
V.beauty = 100;
api.mbCEPlayerGameTick();
assert(V.beauty >= 101, "内在永恒：每日 +1，实际 " + V.beauty);
V.beauty = 90;
api.mbCEPlayerGameTick();
assert(V.beauty >= 101, "内在永恒：属性掉档后回补，实际 " + V.beauty);
global.Time.days = 12;
api.mbCEPlayerGameTick();
assert(V.beauty >= 102, "内在永恒：次日继续 +1，实际 " + V.beauty);
V.mbCE_playerGame.meta.eternalLevel = 19;
global.Time.days = 13;
api.mbCEPlayerGameTick();
assert(V.mbCE_playerGame.meta.eternalLevel === 20, "内在永恒：上限 20 级，实际 " + V.mbCE_playerGame.meta.eternalLevel);
global.Time.days = 14;
api.mbCEPlayerGameTick();
assert(V.mbCE_playerGame.meta.eternalLevel === 20, "内在永恒：到顶后不再增长");

api.mbCEPlayerGameReset();
api.mbCEPlayerGameSet("cognition_rewrite", true);
C.npc.Amy.love = 10; C.npc.Bea.love = 20; C.npc.Cid.love = 30; C.npc.Dot.love = 40; C.npc.Eve.love = 50; C.npc.Fay.love = 60;
global.Time.days = 12;
api.mbCEPlayerGameTick();
assert(C.npc.Amy.love === 100 && C.npc.Bea.love === 100 && C.npc.Cid.love === 100 && C.npc.Dot.love === 100 && C.npc.Eve.love === 100, "认知改写：最低 5 人好感改写为 100");
assert(C.npc.Fay.love === 60, "认知改写：第 6 人默认不受影响，实际 " + C.npc.Fay.love);

api.mbCEPlayerGameSetSub("cognition_rewrite", "all", true);
C.npc.Fay.love = 10; C.npc.Fay.fear = 10; C.npc.Fay.dom = 10;
global.Time.days = 13;
api.mbCEPlayerGameTick();
assert(C.npc.Fay.love === 100 && C.npc.Fay.trust === 100 && C.npc.Fay.fear === 0 && C.npc.Fay.dom === 0, "认知改写：全员子开关覆盖全部 NPC");

api.mbCEPlayerGameReset();
api.mbCEPlayerGameSet("tentacle_king", true);
V.enemytype = "tentacles";
V.tentacles = { 0: { type: "tentacle", fullDesc: "slimy tentacle", desc: "slimy", tentaclehealth: 9, traits: [] }, max: 1, active: 1 };
api.mbCEPlayerGameTick();
assert(V.tentacles.max === 2 && V.tentacles.active === 2, "触手王权：双槽同时在场");

/* 触手双槽红屏回归（0.5.12.13 / 0.5.13.8 同形状）：
   原版 variables-start.twee:785-809 把 $tentacles[0..20] 初始化为 null；
   actionsGeneration.twee:2193-2194 只凭 active>=1 就读 [0].type → 旧实现无条件写 active=2 必红屏。 */
api.mbCEPlayerGameReset();
api.mbCEPlayerGameSet("tentacle_king", true);
V.enemytype = "man"; V.abomination = 0;
V.tentacles = { 0: null, 1: null, max: 0, active: 0 };
api.mbCEPlayerGameTick();
assert(V.tentacles.active === 0 && V.tentacles.max === 0, "非触手战（教学/人形）不再硬塞触手");

V.enemytype = "tentacles";
api.mbCEPlayerGameTick();
assert(V.tentacles[1] && V.tentacles[1].type === "tentacle" && Array.isArray(V.tentacles[1].traits), "触手战补出的槽位是原版形状对象");
const _cap = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); };
assert(_cap(V.tentacles[0].type) === "Tentacle", "原版 2194 行 $tentacles[0].type.toUpperFirst() 不再抛 null.type");
V.tentacles[0].tentaclehealth = 9;
api.mbCEPlayerGameTick();
assert(V.tentacles[0].tentaclehealth === 9, "已有触手对象不被覆盖");

/* 旧版本已写坏的存档：进段即自愈 */
V.enemytype = "man"; V.abomination = 0;
V.tentacles = { 0: null, 1: null, max: 2, active: 2 };
api.mbCEOnPassageInit("Tutorial");
assert(V.tentacles.active === 0 && V.tentacles.max === 0, "已损坏档进段自愈：非触手战幽灵态清零");
V.enemytype = "tentacles"; V.abomination = 1;
V.tentacles = { 0: null, 1: null, max: 2, active: 2 };
api.mbCEOnPassageInit("Tentacle Encounter");
assert(!!V.tentacles[0] && V.tentacles[0].type === "tentacle", "已损坏档进段自愈：触手战补齐第 1 槽");
assert(!!V.tentacles[1] && V.tentacles[1].type === "tentacle", "已损坏档进段自愈：触手战补齐第 2 槽");
V.tentacles = { 0: { desc: "x" }, max: 1, active: 1 };
api.mbCEOnPassageInit("Tentacle Encounter");
assert(V.tentacles[0].type === "tentacle" && typeof V.tentacles[0].fullDesc === "string", "缺 type 的旧槽归一为可渲染对象");
V.tentacles = { 0: { type: "tentacle", fullDesc: "a tentacle", traits: [] }, max: 3, active: 3 };
api.mbCEOnPassageInit("Tentacle Encounter");
assert(V.tentacles.active === 3, "原版 3 条触手不被压回 2 条");

api.mbCEPlayerGameReset();
api.mbCEPlayerGameSet("infinite_items", true);
V.condoms = 0; V.spray = 0;
api.mbCEPlayerGameTick();
assert(V.condoms === 9999 && V.infinitespray === 1 && V.spraymax >= 20, "物品无限：避孕套补满 9999、喷雾容量 20");

api.mbCEPlayerGameReset();
api.mbCEPlayerGameSet("library_unlock", true);
V.science_exam = 0;
api.mbCEPlayerGameTick();
assert(V.science_exam === 1000, "书库全开：考试自动完成，实际 " + V.science_exam);

api.mbCEPlayerGameReset();
api.mbCEPlayerGameSet("absolute_defense", true);
V.controlled = 1;
api.mbCEPlayerGameTick();
assert(V.controlled === 0, "绝对防御：控制状态清零");

api.mbCEPlayerGameReset();
V.beauty = 100;
api.mbCEPlayerGameSet("book_resonance", true);
api.mbCEPlayerGameSet("page_link", true);
api.mbCEPlayerGameTick();
assert(V.beauty === 130, "书页联动：藏书按 10 本满档 +30%，实际 " + V.beauty);

api.mbCEPlayerGameReset();
api.mbCEPlayerGameSet("transform_free", true);
V.demon = 0; V.angel = 0; V.fallenangel = 0;
api.mbCEPlayerGameTick();
assert(V.demon === 10 && V.angel === 10 && V.fallenangel === 10, "转化自由：三形态全解锁");
V.demon = 3;
api.mbCEPlayerGameTick();
assert(V.demon === 10, "转化自由：形态掉档后回补，实际 " + V.demon);

api.mbCEPlayerGameReset();
api.mbCEPlayerGameSet("one_hit", true);
window.__mbCheckResult = false;
assert(window.combatSkillCheck("handskill", 0, "", 1000, 100) === true, "一击制胜：失败自动改判");

api.mbCEPlayerGameReset();
api.mbCEPlayerGameSet("fate_driver", true);
window.__mbCheckQueue = [false, true];
assert(window.combatSkillCheck("handskill", 0, "", 1000, 100) === true, "命运操盘：失败后再取一次最优结果");

api.mbCEPlayerGameReset();
api.mbCEPlayerGameSet("omniscient", true);
window.__mbCheckQueue = [false, true];
assert(window.combatSkillCheck("handskill", 0, "", 1000, 100) === true, "万变全知：失败自动再试一次");

api.mbCEPlayerGameReset();
api.mbCEPlayerGameSet("charmer", true);
window.__mbCheckResult = false;
assert(window.combatSkillCheck("seduction", 0, "", 1000, 100) === true, "万人迷：社交检定必成");

api.mbCEPlayerGameReset();
api.mbCEPlayerGameSet("blood_rage", true);
V.pain = 1000;
T.enemyhealth = 100;
T.enemyhealth = 90;
assert(T.enemyhealth === 70, "血怒战神：1000 疼痛把 10 点伤害放大到 30，实际 " + T.enemyhealth);
V.pain = 5000; T.enemyhealth = 100; T.enemyhealth = 90;
assert(T.enemyhealth === 30, "血怒战神：疼痛加成封顶 +5 倍，实际 " + T.enemyhealth);

api.mbCEPlayerGameReset();
api.mbCEPlayerGameSet("tentacle_weapon", true);
V.enemytype = "tentacles"; V.abomination = 0;
V.tentacles = { 0: { type: "tentacle", fullDesc: "slimy tentacle", traits: [] }, max: 1, active: 1 };
api.mbCEPlayerGameTick();
assert(V.tentacles.max === 2 && V.tentacles.active === 2, "触手武具：双槽同时装备");

api.mbCEPlayerGameReset();
api.mbCEPlayerGameSet("wolf_firepower", true);
V.spraymax = 0;
api.mbCEPlayerGameTick();
assert(V.spraymax >= 20, "防狼火力：喷雾容量 20，实际 " + V.spraymax);

api.mbCEPlayerGameReset();
api.mbCEPlayerGameSet("infinite_body", true);
V.physiquesize = 0;
api.mbCEPlayerGameTick();
assert(V.physiquesize >= 1, "无限体能：体型 +1，实际 " + V.physiquesize);

api.mbCEPlayerGameReset();
api.mbCEPlayerGameSet("fate_chips", true);
V.mbCE_pg_chips = 0;
global.Time.days = 13;
api.mbCEPlayerGameTick();
assert(V.mbCE_pg_chips === 9, "命运筹码：每日补到 9 枚，实际 " + V.mbCE_pg_chips);

api.mbCEPlayerGameReset();
api.mbCEPlayerGameSet("library_unlock", true);
V.passage = "Library";
V.science = 0;
window.statChange.skill("science", 10);
assert(V.science === 20, "书库全开：阅读收益 ×2，实际 " + V.science);

api.mbCEPlayerGameReset();
api.mbCEPlayerGameSet("quantum_cram", true);
V.passage = "Library";
V.science = 0;
window.statChange.skill("science", 10);
assert(V.science === 20, "量子速成：阅读收益 ×2，实际 " + V.science);

api.mbCEPlayerGameReset();
api.mbCEPlayerGameSet("omniscient", true);
V.passage = "Library";
V.science = 0;
window.statChange.skill("science", 10);
assert(V.science === 30, "万变全知：阅读 ×2 并额外 +10，实际 " + V.science);

api.mbCEPlayerGameReset();
V.skulduggery = 1000;
api.mbCEPlayerGameSet("all_skills_max", true);
assert(window.currentSkillValue("skulduggery", 1) === 1000, "技能全满：disableModifiers=1 时透传原值");

api.mbCEPlayerGameReset();
V.skulduggery = 1000;
api.mbCEPlayerGameSet("quantum_cram", true);
assert(window.currentSkillValue("skulduggery") === 1500, "量子速成：检定 ×1.5，实际 " + window.currentSkillValue("skulduggery"));

api.mbCEPlayerGameReset();
api.mbCEPlayerGameSet("all_skills_max", true);
api.mbCEPlayerGameSetMode("vanilla");
assert(window.currentSkillValue("skulduggery") === 1000, "原版模式：当前技能值不乘倍率");
assert(api.mbCEPlayerGameStatus().mode === "vanilla", "原版模式：状态可查");
api.mbCEPlayerGameReset();

api.mbCEPlayerGameReset();
api.mbCEPlayerGameSet("charmer", true);
api.mbCEPlayerGameSetSub("charmer", "social", false);
V.seductionskill = 10;
api.mbCEPlayerGameTick();
assert(V.seductionskill === 10, "万人迷：关闭社交子开关后不拉满社交技能");
api.mbCEPlayerGameSetSub("charmer", "social", true);
api.mbCEPlayerGameTick();
assert(V.seductionskill === 1000, "万人迷：重新打开社交子开关后生效");

api.mbCEPlayerGameReset();
api.mbCEPlayerGameSet("charmer", true);
window.__mbCheckResult = false;
assert(window.combatSkillCheck("bottomskill", 0, "", 1000, 100) === true, "万人迷：bottomskill 后缀也识别为社交检定");

api.mbCEPlayerGameReset();
api.mbCEPlayerGameSet("stealth", true);
window.__mbCheckResult = false;
assert(window.combatSkillCheck("skulduggery", 0, "", 1000, 100) === true, "无痕潜行：潜行检定必成");
assert(window.combatSkillCheck("science", 0, "", 1000, 100) === false, "无痕潜行：非潜行检定不强制成功");

api.mbCEPlayerGameReset();
api.mbCEPlayerGameSet("fate_chips", true);
V.mbCE_pg_chips = 0;
window.__mbCheckResult = false;
assert(window.combatSkillCheck("handskill", 0, "", 1000, 100) === false, "命运筹码：无筹码时不改判");

api.mbCEPlayerGameReset();
api.mbCEPlayerGameSet("tentacle_king", true);
T.enemyhealth = 100;
T.enemyhealth = 90;
assert(T.enemyhealth === 80, "触手王权：敌方伤害 ×2，实际 " + T.enemyhealth);

api.mbCEPlayerGameReset();
api.mbCEPlayerGameSet("fujin_toy", true);
V.combat = 1; V.enemyanger = 100;
api.mbCEPlayerGameTick();
assert(V.enemyanger === 50, "风神玩具：战斗中敌方怒气减半，实际 " + V.enemyanger);

api.mbCEPlayerGameReset();
api.mbCEPlayerGameSet("killer_instinct", true);
V.combat = 1; V.enemyanger = 100;
api.mbCEPlayerGameTick();
assert(V.enemyanger === 0, "杀意增幅：战斗中敌方怒气清零");

api.mbCEPlayerGameReset();
api.mbCEPlayerGameSet("transform_free", true);
api.mbCEPlayerGameSetSub("transform_free", "angel", false);
V.angel = 3;
api.mbCEPlayerGameTick();
assert(V.angel === 3, "转化自由：天使子开关关闭后不回补");
api.mbCEPlayerGameSetSub("transform_free", "angel", true);
api.mbCEPlayerGameTick();
assert(V.angel === 10, "转化自由：重新打开天使子开关后回补");

api.mbCEPlayerGameReset();
api.mbCEPlayerGameSet("triple_form", true);
V.demon = 3;
api.mbCEPlayerGameState().meta.tfMax.demon = 10;
api.mbCEPlayerGameTick();
assert(V.demon === 10, "三重形态：历史最高档位回补");

api.mbCEPlayerGameReset();
api.mbCEPlayerGameSet("infinite_body", true);
V.physique = 40000; V.physiquesize = 12000;
api.mbCEPlayerGameTick();
assert(V.physique === 12000 && V.physiquesize >= 12000, "无限体能：不超过体型上限，实际 " + V.physique + "/" + V.physiquesize);

api.mbCEPlayerGameReset();
api.mbCEPlayerGameSet("mind_wall", true);
V.stress = 100; V.trauma = 100;
api.mbCEPlayerGameTick();
assert(V.stress === 0 && V.trauma === 0, "心灵壁垒：压力与创伤清零");

api.mbCEPlayerGameReset();
api.mbCEPlayerGameSet("fate_chips", true);
V.mbCE_pg_chips = 5;
global.Time.days = 14;
api.mbCEPlayerGameTick();
assert(V.mbCE_pg_chips === 9, "命运筹码：已有 5 枚时每日补到 9 枚");

api.mbCEPlayerGameReset();
api.mbCEPlayerGameSet("loot_carnival", true);
assert(api.mbCEPlayerGameMoneyAmount(100, "shop") === 400, "战利品狂欢：所有进账 ×4");
api.mbCEPlayerGameSetSub("loot_carnival", "thievery", false);
assert(api.mbCEPlayerGameMoneyAmount(100, "shop") === 100, "战利品狂欢：关闭偷窃子开关后非战斗来源不再翻倍");

api.mbCEPlayerGameReset();
api.mbCEPlayerGameSet("defeat_guard", true);
V.combat = 1; V.pain = 90; V.willpower = 5;
window.statChange.pain(20);
assert(window.statChange.lastPain === 9 && V.pain === 99, "战败保护：战斗中疼痛封顶 99，实际 " + V.pain);
V.pain = 120; V.willpower = 0;
api.mbCEPlayerGameTick();
assert(V.pain <= 99 && V.willpower >= 1, "战败保护：每段回写疼痛上限与意志保底");
V.combat = 0;

api.mbCEPlayerGameReset();
api.mbCEPlayerGameSet("fortune_bless", true);
assert(api.mbCEPlayerGameMoneyAmount(-100, "shop") === -50, "财神赐福：默认支出减半");
api.mbCEPlayerGameSetSub("fortune_bless", "free", true);
assert(api.mbCEPlayerGameMoneyAmount(-100, "shop") === 0, "财神赐福：支出全免子开关");

const prevFishWeight = window.fishingCatchEventWeight;
const prevFishMinigame = window.fishTriggersMinigame;
window.fishingCatchEventWeight = function () { return 7; };
window.fishTriggersMinigame = function () { return true; };
api.mbCEPlayerGameReset();
assert(api.mbCEPlayerGameInstallFishingHook() === true, "钓鱼必中：钩子安装返回 true");
api.mbCEPlayerGameSet("loot_carnival", true);
assert(window.fishingCatchEventWeight("fishingBeach", 10) > 1e9, "钓鱼必中：咬钩权重拉满");
assert(window.fishTriggersMinigame({ type: "fish" }) === false, "钓鱼必中：跳过钓鱼小游戏");
api.mbCEPlayerGameSetSub("loot_carnival", "drop", false);
assert(window.fishingCatchEventWeight("fishingBeach", 10) === 7 && window.fishTriggersMinigame({}) === true, "钓鱼必中：子开关关闭后走原版");
api.mbCEPlayerGameSetSub("loot_carnival", "drop", true);
api.mbCEPlayerGameSet("loot_carnival", false);
assert(window.fishingCatchEventWeight("fishingBeach", 10) === 7, "钓鱼必中：主开关关闭后走原版");
window.fishingCatchEventWeight = prevFishWeight;
window.fishTriggersMinigame = prevFishMinigame;

/* ================= M 全项逐项边界（分支覆盖补测） =================
   目的：63 项不是每项都在前面单独走过「开→tick→关→tick」，子开关也只覆盖了少数。
   这里用注册表驱动逐项/逐子开关跑完整生命周期，专打 07y 各 handler 的 else 侧、
   快照还原、缺失容器/空集合等低覆盖分支；断言只锁「不抛、状态回零」，不依赖文案。 */
section("M 全项逐项边界");
V.crime = { vandalism: { current: 3, history: 2, daily: 1, count: 4, countHistory: 5 }, theft: { current: 1 } };
V.map = { arrayList: ["Room", "Other"], available: { Room: ["Room"], Other: ["Other"] }, hideLinks: true };
V.struggle = { enemy: { A: { health: 100 }, B: { health: 50 } } };
V.tentacles = { 0: { type: "tentacle", fullDesc: "slimy tentacle", traits: [] }, 1: null, max: 1, active: 1 };
V.enemytype = "tentacles"; V.abomination = 0;
V.combat = 1; V.enemyanger = 100; V.pain = 50; V.willpower = 1; V.energy = 100;
V.condoms = 0; V.lubeBought = 0; V.spraymax = 0; V.spray = 0;
V.physiquesize = 12000; V.physique = 100; V.passage = "Library";
V.science_exam = 0; V.maths_exam = 0; V.english_exam = 0; V.history_exam = 0;

const pgReg = api.mbCEPlayerGameRegistry();
let toggled = 0, toggleErr = null;
for (let i = 0; i < pgReg.length; i++) {
  try {
    api.mbCEPlayerGameReset();
    api.mbCEPlayerGameSet(pgReg[i].id, true);
    api.mbCEPlayerGameTick();
    api.mbCEPlayerGameSet(pgReg[i].id, false);
    api.mbCEPlayerGameTick();
    toggled++;
  } catch (err) {
    toggleErr = pgReg[i].id + "：" + (err && err.message ? err.message : String(err));
    break;
  }
}
assert(!toggleErr && toggled === pgReg.length, "63 项逐项开→tick→关→tick 全部不抛（" + toggled + "/" + pgReg.length + "）" + (toggleErr ? "，失败：" + toggleErr : ""));

let subToggled = 0, subErr = null;
for (let i = 0; i < pgReg.length; i++) {
  const subs = pgReg[i].subs || [];
  for (let j = 0; j < subs.length; j++) {
    try {
      api.mbCEPlayerGameReset();
      api.mbCEPlayerGameSetSub(pgReg[i].id, subs[j].id, false);
      api.mbCEPlayerGameTick();
      api.mbCEPlayerGameSetSub(pgReg[i].id, subs[j].id, true);
      api.mbCEPlayerGameTick();
      subToggled++;
    } catch (err2) {
      subErr = pgReg[i].id + "/" + subs[j].id + "：" + (err2 && err2.message ? err2.message : String(err2));
      break;
    }
  }
  if (subErr) { break; }
}
assert(!subErr && subToggled > 0, "全部子开关关闭→tick→开启→tick 不抛（" + subToggled + " 项）" + (subErr ? "，失败：" + subErr : ""));

api.mbCEPlayerGameReset();
api.mbCEPlayerGameSetPassive(false);
const cfgOff = api.mbCEPlayerGameTraitConfig();
assert(/特质被动已关闭/.test(cfgOff.text()), "特质文案覆盖被动关闭分支");
api.mbCEPlayerGameSetPassive(true);
api.mbCEPlayerGameFav("fate_driver");
api.mbCEPlayerGameFav("fate_driver");
assert(api.mbCEPlayerGameState().fav.fate_driver !== 1, "收藏连续点击回到未收藏");

/* ================= N 钩子矩阵（07y advanced 分支补测） =================
   前面按注册表逐项开关，主要走 apply/restore；这里直接压 currentSkillValue /
   combatSkillCheck / statChange.skill / enemyhealth 四个宿主钩子，覆盖倍率优先级、
   强制成功来源、命运重试与技能增益的边界组合。 */
section("N 钩子矩阵");
api.mbCEPlayerGameReset();
V.handskill = 10; V.pain = 0; V.passage = "Library";
assert(window.currentSkillValue("handskill", 1) === 10, "currentSkillValue disableModifiers=1 走原值");
api.mbCEPlayerGameSet("all_skills_max", true);
V.handskill = 10;
assert(window.currentSkillValue("handskill", 0) === 20, "全技能拉满倍率 ×2");
api.mbCEPlayerGameSet("quantum_cram", true);
V.handskill = 10;
assert(window.currentSkillValue("handskill", 0) === 20, "全技能拉满优先于量子速读（仍 ×2）");
api.mbCEPlayerGameSet("all_skills_max", false);
assert(window.currentSkillValue("handskill", 0) === 15, "量子速读 ×1.5");
api.mbCEPlayerGameReset(); V.handskill = 0;
api.mbCEPlayerGameSet("quantum_cram", true);
assert(window.currentSkillValue("handskill", 0) === 0, "原值为 0 时不乘倍率");

api.mbCEPlayerGameReset();
window.__mbCheckQueue = null; window.__mbCheckResult = false;
assert(window.combatSkillCheck("hand", 0) === false, "无强制来源时保留失败");
api.mbCEPlayerGameSet("one_hit", true);
assert(window.combatSkillCheck("maths", 0) === true, "一击必中强制成功（非社交也生效）");
api.mbCEPlayerGameSet("one_hit", false);
api.mbCEPlayerGameSet("quantum_cram", true);
assert(window.combatSkillCheck("maths", 0) === true, "量子速读强制成功");
api.mbCEPlayerGameSet("quantum_cram", false);
api.mbCEPlayerGameSet("arsenal_open", true);
assert(window.combatSkillCheck("maths", 0) === true, "武器类强制成功");
api.mbCEPlayerGameSet("arsenal_open", false);
api.mbCEPlayerGameSet("charmer", true);
api.mbCEPlayerGameSetSub("charmer", "social", true);
assert(window.combatSkillCheck("hand", 0) === true, "万人迷·社交 对社交检定强制成功");
assert(window.combatSkillCheck("maths", 0) === false, "万人迷 对非社交检定不生效");
api.mbCEPlayerGameSetSub("charmer", "social", false);
assert(window.combatSkillCheck("hand", 0) === false, "万人迷·社交关闭后不生效");
api.mbCEPlayerGameSet("charmer", false);
api.mbCEPlayerGameSet("stealth", true);
assert(window.combatSkillCheck("skulduggery", 0) === true, "潜行对 skulduggery 强制成功");
assert(window.combatSkillCheck("hand", 0) === false, "潜行对非 skulduggery 不生效");
api.mbCEPlayerGameSet("stealth", false);

api.mbCEPlayerGameReset(); V.mbCE_pg_chips = 0;
api.mbCEPlayerGameSet("fate_chips", true);
V.mbCE_pg_chips = 0;
assert(window.combatSkillCheck("hand", 0) === false, "命运筹码为 0 时不能改判");
V.mbCE_pg_chips = 1;
assert(window.combatSkillCheck("hand", 0) === true && V.mbCE_pg_chips === 0, "命运筹码 1 枚改判成功并扣减");
api.mbCEPlayerGameSet("fate_chips", false);

api.mbCEPlayerGameReset(); V.mbCE_pg_chips = 0; window.__mbCheckQueue = [false, false];
api.mbCEPlayerGameSet("fate_driver", true);
assert(window.combatSkillCheck("hand", 0) === true, "命运之子首次重试失败 → 当日重掷成功");
window.__mbCheckQueue = [false, false]; V.mbCE_pg_chips = 0;
api.mbCEPlayerGameState().meta.fateRerollUsed = 3;
assert(window.combatSkillCheck("hand", 0) === false, "当日 3 次重掷用尽后失败");
api.mbCEPlayerGameSet("fate_driver", false);

api.mbCEPlayerGameReset(); window.__mbCheckQueue = [false, true];
api.mbCEPlayerGameSet("omniscient", true);
assert(window.combatSkillCheck("hand", 0) === true, "全知重试一次成功");
window.__mbCheckQueue = [false, false];
assert(window.combatSkillCheck("hand", 0) === false, "全知重试仍失败时保留失败");
api.mbCEPlayerGameSet("omniscient", false);

api.mbCEPlayerGameReset(); V.passage = "Library";
api.mbCEPlayerGameSet("omniscient", true);
V.handskill = 10;
window.statChange.skill("handskill", 10);
assert(V.handskill === 40, "全知读书技能 +100% 且额外 +10（实际 " + V.handskill + "）");
api.mbCEPlayerGameSet("quantum_cram", true);
api.mbCEPlayerGameSet("library_unlock", true);
api.mbCEPlayerGameSetSub("library_unlock", "double", true);
var beforeGain = V.handskill;
window.statChange.skill("handskill", 10);
assert(V.handskill - beforeGain >= 50, "量子速读 + 图书馆双倍叠乘（实际增量 " + (V.handskill - beforeGain) + "）");
api.mbCEPlayerGameReset(); V.handskill = 10;
window.statChange.skill("handskill", 0);
window.statChange.skill("handskill", -5);
assert(V.handskill === 5, "0/负数技能增量不乘倍率（实际 " + V.handskill + "）");

api.mbCEPlayerGameReset(); V.pain = 0;
api.mbCEPlayerGameSet("blood_rage", true);
api.mbCEPlayerGameSet("arsenal_open", true);
T.enemyhealth = 100; T.enemyhealth = 90;
assert(T.enemyhealth === 80, "血怒+武器在 0 疼痛时伤害 ×2（实际 " + T.enemyhealth + "）");
V.pain = 6000; T.enemyhealth = 100; T.enemyhealth = 90;
assert(T.enemyhealth === 30, "血怒疼痛加成封顶 5 层（实际 " + T.enemyhealth + "）");
api.mbCEPlayerGameSet("blood_rage", false); api.mbCEPlayerGameSet("arsenal_open", false);

console.log("\n" + (failures ? "FAIL" : "PASS") + "：" + passes + " 通过 / " + failures + " 失败");
process.exit(failures ? 1 : 0);
