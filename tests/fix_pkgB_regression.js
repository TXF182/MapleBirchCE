/* PKG-B 回归测试：适配器声明 + 特质/渲染 11 条审查发现（P02-001/002/003、P04-01..008）
 *
 * 模式沿用 tests/traits_eval_state.js / tests/scenes_page_state.js：jsdom + eval 构建产物，
 * 经 setup.mbStageCE 导出面走玩家真实路径。每条 finding 至少一条断言；判定不成立的条目在本文件
 * 对应段落标注 refuted 理由（不应硬改）。
 *
 * 用法：node tests/fix_pkgB_regression.js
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
try {
  Object.defineProperty(window.HTMLSelectElement.prototype, "type", {
    get: function () { return "select-one"; },
    set: function () { throw new TypeError("Cannot set property type of #<HTMLSelectElement>"); },
    configurable: true
  });
} catch (e) { console.log("WARN: select.type patch 跳过：" + e.message); }

const V = { player: {}, passage: "Room", mbCE_wrote: {}, location: "Room" };
global.V = V;
global.State = { variables: V, passage: "Room", temporary: {} };
global.setup = {};
global.Story = { has: function () { return false; }, passages: [], size: 0, get: function () { return null; } };
global.passage = function () { return "Room"; };
global.localStorage = window.localStorage;
global.sessionStorage = window.sessionStorage;
window.maplebirch = { npc: {}, temporary: {} };
window.modUtils = { getMod: function () { return null; } };
window.__mbCE_forceSyncRows = true;
/* SugarCube/宿主全局函数兜底：between 是本体判定函数（与 playerIsPregnant 同性质） */
global.between = function (n, a, b) { return Number(n) >= a && Number(n) <= b; };

const jsPath = path.join(__dirname, "..", "javascript", "maplebirchce.js");
if (!fs.existsSync(jsPath)) { console.error("FAIL: 缺构建产物 " + jsPath); process.exit(1); }
eval(fs.readFileSync(jsPath, "utf8") + "\n//# sourceURL=" + jsPath.replace(/\\/g, "/"));
const api = setup.mbStageCE;
assert(!!api, "setup.mbStageCE 已挂载");

/* 括号/引号配平工具（P04-02 全表扫描用） */
function balanced(src) {
  var s = String(src == null ? "" : src), parens = 0, i, inStr = false, q = "";
  for (i = 0; i < s.length; i++) {
    var ch = s.charAt(i);
    if (inStr) {
      if (ch === "\\") { i++; continue; }
      if (ch === q) { inStr = false; }
      continue;
    }
    if (ch === '"' || ch === "'") { inStr = true; q = ch; continue; }
    if (ch === "(") { parens++; }
    else if (ch === ")") { parens--; }
    if (parens < 0) { return false; }
  }
  return parens === 0 && !inStr;
}

/* ================= P02-001：dolsims 两处快照键补 if.min 门控 ================= */
section("P02-001 dolsims 快照联动门控");
(function () {
  var ad = api.CHEAT_ADAPTERS && api.CHEAT_ADAPTERS["dolsims"];
  assert(!!ad, "dolsims 适配器已注册");
  var ab = ad.entry.abilities;
  function ability(key) { return ab.filter(function (x) { return x.key === key; })[0]; }
  function setItem(key, leaf) {
    var a = ability(key);
    var sets = (a && a.sync && Array.isArray(a.sync.set)) ? a.sync.set : [];
    return sets.filter(function (s) { return s.path === leaf; })[0];
  }
  var it1 = setItem("ds_trait_1", "uncomfortable_Sims_141");
  assert(!!it1 && it1.if && typeof it1.if.min === "number" && it1.if.min === 1,
    "ds_trait_1 的 uncomfortable_Sims_141 带 if.min=1 门控（取消勾选不再写 1）");
  var it5 = setItem("ds_trait_5", "uncomfortable_Sims_145");
  assert(!!it5 && it5.if && typeof it5.if.min === "number" && it5.if.min === 1,
    "ds_trait_5 的 uncomfortable_Sims_145 带 if.min=1 门控");
})();

/* ================= P02-002：revelation detect 并集五个根 ================= */
section("P02-002 归途之书探测根并集");
(function () {
  var ad = api.CHEAT_ADAPTERS && api.CHEAT_ADAPTERS["revelation-the-book-of-return"];
  assert(!!ad, "revelation 适配器已注册");
  function detectWith(roots) {
    var saved = window.maplebirch;
    window.maplebirch = { get: function (k) { return roots[k]; } };
    var r = false;
    try { r = ad.detect(); } catch (e) { r = false; }
    window.maplebirch = saved;
    return !!r;
  }
  assert(detectWith({}) === false, "无根存在 → detect=false");
  assert(detectWith({ LostLamb: {} }) === true, "仅 LostLamb 根存在 → detect=true（迷途羔羊线可操作）");
  assert(detectWith({ TempleDuties: {} }) === true, "仅 TempleDuties 根存在 → detect=true（神殿值勤线可操作）");
  assert(detectWith({ RBR: {} }) === true, "仅 RBR 根存在 → detect=true（怨灵项链线可操作）");
  assert(detectWith({ RobinTemple: {} }) === true, "RobinTemple 根存在 → detect=true（原口径）");
  assert(detectWith({ TempleChoir: {} }) === true, "TempleChoir 根存在 → detect=true（原口径）");
})();

/* ================= P04-02：截断 has 表达式补全 + 全表配平 ================= */
section("P04-02 接纳特质 has 表达式配平");
(function () {
  var raw = api.VANILLA_TRAITS_RAW || [];
  assert(raw.length > 100, "本体特质表已导出（" + raw.length + " 条）");
  var small = raw.filter(function (t) { return String(t.has || "").indexOf("acceptance_breasts_small") !== -1; })[0];
  assert(!!small, "命中 acceptance_breasts_small 条目");
  assert(balanced(small.has), "小胸条目 has 括号/引号配平：" + small.has);
  assert(balanced(small.name), "小胸条目 name 配平：" + small.name);
  /* 全表扫描：每条 has 表达式括号/引号必须配平（防截断条目再入库） */
  var bad = raw.filter(function (t) { return !balanced(t.has); });
  assert(bad.length === 0, "全部 " + raw.length + " 条 has 表达式配平（不平衡 " + bad.length + " 条）");
  /* 能求值：小胸档 1..3 判定随 breastsize 翻转 */
  V.acceptance_breasts_small = 1000;
  V.player = V.player || {};
  V.player.breastsize = 2; V.player.sex = "f";
  assert(api.traitEval(V, { npc: {} }, small.has) === true, "breastsize=2 落在小胸区间 → 判定拥有");
  V.player.breastsize = 9;
  assert(api.traitEval(V, { npc: {} }, small.has) === false, "breastsize=9 不在小胸区间 → 判定未拥有");
  delete V.acceptance_breasts_small;
})();

/* ================= P04-04：单条目 name/text 抛错不拖垮同组 ================= */
section("P04-04 模组特质单条目隔离");
(function () {
  window.maplebirch.temporary = { traitLists: [
    { title: "坏组", traits: [
      { name: function () { throw new Error("name boom"); }, text: "应有名", has: "$p0404a gte 1" },
      { name: "正常条目", text: function () { throw new Error("text boom"); }, has: "$p0404b gte 1" },
      { name: "幸存条目", text: "ok", has: "$p0404c gte 1" }
    ] }
  ] };
  var found = api.discoverModTraits();
  var names = found.map(function (t) { return t.name; });
  assert(names.indexOf("正常条目") !== -1, "name 抛错条目之后的「正常条目」仍被发现");
  assert(names.indexOf("幸存条目") !== -1, "name 抛错条目之后的「幸存条目」仍被发现");
  var badName = found.filter(function (t) { return t.text === "应有名"; })[0];
  assert(!badName, "name() 抛错的条目被跳过（不留半截条目）");
  var normal = found.filter(function (t) { return t.name === "正常条目"; })[0];
  assert(!!normal && normal.text === "", "text() 抛错 → 文本回落空串（不拖垮条目）");
  delete window.maplebirch.temporary;
})();

/* ================= P04-05：非标量宿主/数组拒绝静默覆盖 ================= */
section("P04-05 类型不符拒绝覆盖");
(function () {
  V.backgroundTraits = "不是数组";
  var w1 = api.grantTrait({ cat: "t", name: "IncludesBad", has: "$backgroundTraits.includes(\"X\")" }, V, { npc: {} });
  assert(V.backgroundTraits === "不是数组", "backgroundTraits 为字符串 → 不被静默覆盖成空数组");
  assert(Array.isArray(w1) && w1.some(function (m) { return /类型不符|拒绝/.test(String(m)); }), "类型不符时返回拒绝标记（不静默重建）");

  V.foo = "标量";
  api.grantTrait({ cat: "t", name: "IntermediateBad", has: "$foo.bar gte 3" }, V, { npc: {} });
  assert(V.foo === "标量", "中间宿主为标量 → 不被静默覆盖成空对象");
  delete V.backgroundTraits;
  delete V.foo;
})();

/* ================= P04-08：纯净模式门控覆盖特质获取/移除 ================= */
section("P04-08 纯净模式特质通道门控");
(function () {
  V.gateP0408 = 0;
  V.mbCE_pure = 1;
  var tPure = { cat: "t", name: "PureGate", has: "$gateP0408 gte 1" };
  var wG = api.grantTrait(tPure, V, { npc: {} });
  assert(V.gateP0408 === 0, "纯净模式开启：获取特质不写变量");
  assert(Array.isArray(wG) && wG.length === 0, "纯净模式开启：获取不留写入清单");
  V.gateP0408 = 5;
  var wR = api.revokeTrait(tPure, V, { npc: {} });
  assert(V.gateP0408 === 5, "纯净模式开启：移除特质不写变量");
  assert(Array.isArray(wR) && wR.length === 0, "纯净模式开启：移除不留写入清单");
  /* 关闭后恢复 */
  V.mbCE_pure = 0;
  api.grantTrait(tPure, V, { npc: {} });
  assert(V.gateP0408 === 1, "纯净模式关闭：获取正常写入");
  delete V.gateP0408;
  delete V.mbCE_pure;
})();

/* ================= P04-03：514 映射根读数走映射通道 ================= */
section("P04-03 特质数值框读数走 514 映射");
(function () {
  window.StartConfig = { version_numeric: 51400 };
  V.alexFarm = { stage: 6 };
  var vanilla = api.compileVanillaTraits();
  var farmer = vanilla.filter(function (t) {
    return t.values && t.values.some(function (x) { return x.path === "farm_stage"; });
  })[0];
  assert(!!farmer, "命中 Farmer 特质（farm_stage）");
  /* 行内控件当前值：映射根 alexFarm.stage=6，不能回退成 0 */
  var row = document.createElement("div");
  api.renderTraitValueInline(row, farmer, farmer.values[0], V);
  var inp = row.querySelector("input.mce-inp");
  assert(!!inp && inp.value === "6", "行内数值框当前值读映射根（alexFarm.stage=6，实际 " + (inp ? inp.value : "无输入框") + "）");
  /* 改数值前后读数：before 6 → after 3 走映射 */
  var res = api.traitWriteValue(farmer, V, "farm_stage", "3");
  assert(res.ok === true, "改数值写入成功（" + (res.message || "") + "）");
  assert(/6 → 3/.test(res.message), "回显前后值读映射根（" + res.message + "）");
  delete V.alexFarm;
  delete window.StartConfig;
})();

/* ================= P04-01：renderPlayerEdit 读取宿主全局 C（不被局部 null 遮蔽） ================= */
section("P04-01 玩家编辑页全局 C 解析");
(function () {
  V.syndromekylar = 1;
  V.location = "Room";
  window.C = { npc: { Kylar: { state: "prison" } } };
  api.open();
  api.renderPlayerEdit();
  var pane = document.querySelector('[data-pane="mods"]');
  assert(!!pane, "玩家编辑页已挂载");
  var allExpand = Array.prototype.slice.call(pane.querySelectorAll("button")).filter(function (b) { return b.textContent === "全部展开"; })[0];
  if (allExpand) { allExpand.click(); }
  var kylarRow = Array.prototype.slice.call(pane.querySelectorAll(".mce-row")).filter(function (r) {
    return /凯拉尔|Kylar/.test(r.textContent) && /Syndrome|综合征/.test(r.textContent);
  })[0];
  assert(!!kylarRow, "面板存在凯拉尔综合征特质行");
  var lbl = kylarRow ? kylarRow.querySelector(".mce-row-lbl") : null;
  var owned = lbl ? /^●/.test(lbl.textContent.trim()) : false;
  /* 正确取到宿主 C：Kylar 在监狱且玩家不在监狱 → 条件为假 → 未拥有（○）；C=null 时 undefined!==prison 恒真 → 误判拥有（●） */
  assert(owned === false, "C.npc.Kylar.state=prison 且玩家不在监狱 → 未误判拥有（实际 " + (lbl ? lbl.textContent : "?") + "）");
  /* 对照：C 内不在监狱 → 应判拥有 */
  window.C.npc.Kylar.state = "free";
  api.renderPlayerEdit();
  var pane2 = document.querySelector('[data-pane="mods"]');
  var allExpand2 = pane2 ? Array.prototype.slice.call(pane2.querySelectorAll("button")).filter(function (b) { return b.textContent === "全部展开"; })[0] : null;
  if (allExpand2) { allExpand2.click(); }
  var kylarRow2 = pane2 ? Array.prototype.slice.call(pane2.querySelectorAll(".mce-row")).filter(function (r) {
    return /凯拉尔|Kylar/.test(r.textContent) && /Syndrome|综合征/.test(r.textContent);
  })[0] : null;
  var lbl2 = kylarRow2 ? kylarRow2.querySelector(".mce-row-lbl") : null;
  var owned2 = lbl2 ? /^●/.test(lbl2.textContent.trim()) : false;
  assert(owned2 === true, "C.npc.Kylar.state=free → 判定拥有（实际 " + (lbl2 ? lbl2.textContent : "?") + "）");
  delete V.syndromekylar;
  delete window.C;
})();

/* ================= P02-003：生育面板切换孩子下拉重填表单 ================= */
section("P02-003 生育面板下拉切换重填");
(function () {
  var savedInnate = [], savedSkills = [];
  function mkChild(extra) {
    return Object.assign({ species: "human", lifeStage: "child", status: "active",
      innate: {}, training: { skills: {} } }, extra);
  }
  var kidA = mkChild({ name: "KidA", gender: "f", species: "human",
    innate: { appearance: 10, fitness: 20, intelligence: 30, temperament: 40 },
    training: { skills: { knowledge: 11, fitness: 12, social: 13, awareness: 14 } } });
  var kidB = mkChild({ name: "KidB", gender: "m", species: "wolf",
    innate: { appearance: 90, fitness: 80, intelligence: 70, temperament: 60 },
    training: { skills: { knowledge: 91, fitness: 92, social: 93, awareness: 94 } } });
  V.eden = { children: { "0": kidA, "1": kidB } };
  window.EdenCheats = {
    available: function () { return true; },
    children: function () { return [["0", kidA], ["1", kidB]]; },
    identity: function (child) { return { species: child.species, gender: child.gender }; },
    /* choices 随孩子返回不同选项集：KidA human/wolf + m/f；KidB wolf/hawk + 仅 m */
    choices: function (child) {
      if (child === kidB) { return { species: ["wolf", "hawk"], gender: ["m"] }; }
      return { species: ["human", "wolf"], gender: ["m", "f"] };
    },
    saveInnate: function (id, patch) { savedInnate.push({ id: id, patch: patch }); return { ok: true, message: "ok" }; },
    saveSkills: function (id, patch) { savedSkills.push({ id: id, patch: patch }); return { ok: true, message: "ok" }; }
  };
  function idSelect(paneEl, k) {
    var row = paneEl.querySelector('[data-mce-key="fert.id:' + k + '"]');
    return row ? row.querySelector("select") : null;
  }
  function optValues(sel) { return Array.prototype.slice.call(sel.options).map(function (o) { return o.value; }); }
  api.renderModCheatDetail("fertility-expansion");
  var pane = document.querySelector('[data-pane="mods"]');
  assert(!!pane, "生育面板已渲染");
  /* 动作面板挂在懒渲染分组里：先展开「命令式动作」组 */
  var actHead = Array.prototype.slice.call(pane.querySelectorAll(".mce-grp-t.mce-collapse-head")).filter(function (h) { return /命令式动作/.test(h.textContent); })[0];
  if (actHead) { actHead.click(); }
  /* 初始 KidA：身份下拉选项按 KidA choices 构建 */
  var spA = idSelect(pane, "species"), gdA = idSelect(pane, "gender");
  assert(!!spA && optValues(spA).indexOf("human") !== -1 && optValues(spA).indexOf("wolf") !== -1,
    "初始 KidA：种族下拉含 human/wolf 选项（实际 " + (spA ? optValues(spA) : "无") + "）");
  assert(!!gdA && optValues(gdA).indexOf("f") !== -1 && gdA.value === "f",
    "初始 KidA：性别下拉含 f 且当前值 f（实际 " + (gdA ? gdA.value : "无") + "）");
  var childSel = Array.prototype.slice.call(pane.querySelectorAll("select")).filter(function (s) {
    return Array.prototype.slice.call(s.options).some(function (o) { return /KidA/.test(o.textContent); });
  })[0];
  assert(!!childSel, "存在目标孩子下拉框");
  if (childSel) {
    childSel.value = "1";
    childSel.dispatchEvent(new window.Event("change", { bubbles: true }));
    /* 切换孩子后：身份下拉选项集按 KidB choices 重建，旧孩子选项不残留，当前值正确 */
    var spB = idSelect(pane, "species"), gdB = idSelect(pane, "gender");
    assert(!!spB && optValues(spB).indexOf("human") === -1 && optValues(spB).indexOf("wolf") !== -1 && optValues(spB).indexOf("hawk") !== -1,
      "切换 KidB：种族选项已按新孩子重建（无 human，含 wolf/hawk，实际 " + (spB ? optValues(spB) : "无") + "）");
    assert(spB && spB.value === "wolf", "切换 KidB：种族当前值 wolf（实际 " + (spB && spB.value) + "）");
    assert(!!gdB && optValues(gdB).indexOf("f") === -1 && gdB.value === "m",
      "切换 KidB：性别选项已按新孩子重建（无 f，值 m，实际 " + (gdB ? optValues(gdB) : "无") + "）");
    var bInnate = Array.prototype.slice.call(pane.querySelectorAll("button")).filter(function (b) { return /保存先天/.test(b.textContent); })[0];
    assert(!!bInnate, "存在「保存先天属性与外貌」按钮");
    if (bInnate) { bInnate.click(); }
    assert(savedInnate.length === 1 && savedInnate[0].id === "1", "先天保存目标为所选孩子 #1（实际 " + (savedInnate[0] && savedInnate[0].id) + "）");
    assert(String(savedInnate[0].patch.appearance) === "90", "先天外貌写入 KidB 自身值 90，未串 KidA 的 10（实际 " + savedInnate[0].patch.appearance + "）");
    /* 先天保存成功后面板整体重建；养育走全新面板，重新选孩子 #1 再填养育表单 */
    var pane2 = document.querySelector('[data-pane="mods"]');
    var actHead2 = Array.prototype.slice.call(pane2.querySelectorAll(".mce-grp-t.mce-collapse-head")).filter(function (h) { return /命令式动作/.test(h.textContent); })[0];
    if (actHead2) { actHead2.click(); }
    var sel2 = Array.prototype.slice.call(pane2.querySelectorAll("select")).filter(function (s) {
      return Array.prototype.slice.call(s.options).some(function (o) { return /KidA/.test(o.textContent); });
    })[0];
    assert(!!sel2, "重建后存在目标孩子下拉框");
    if (sel2) {
      sel2.value = "1";
      sel2.dispatchEvent(new window.Event("change", { bubbles: true }));
      var bSkills2 = Array.prototype.slice.call(pane2.querySelectorAll("button")).filter(function (b) { return /保存养育/.test(b.textContent); })[0];
      if (bSkills2) { bSkills2.click(); }
      assert(savedSkills.length === 1 && savedSkills[0].id === "1", "养育保存目标为所选孩子 #1（实际 " + (savedSkills[0] && savedSkills[0].id) + "）");
      assert(String(savedSkills[0].patch.knowledge) === "91", "养育知识写入 KidB 自身值 91，未串 KidA 的 11（实际 " + savedSkills[0].patch.knowledge + "）");
    }
  }
  delete V.eden;
  delete window.EdenCheats;
})();

/* ================= P04-06：info 条目注释不再重复挂载 ================= */
section("P04-06 info 条目注释单次展示");
(function () {
  /* 复用 scenes  fixture：先把 Story 段换上（scenes widget） */
  var fixturePath = path.join(__dirname, "fixtures", "scenes-widget.twee");
  if (fs.existsSync(fixturePath)) {
    var fixtureText = fs.readFileSync(fixturePath, "utf8");
    global.Story = { size: 1, passages: [{ name: "Scene Viewer Widgets", text: fixtureText }], has: function () { return false; }, get: function () { return null; } };
  }
  function clickTab(key) {
    var b = Array.prototype.slice.call(document.querySelectorAll(".mce-tabs button")).filter(function (x) { return x.getAttribute("data-tab") === key; })[0];
    if (b) { b.click(); return true; }
    return false;
  }
  assert(clickTab("scenes"), "切到剧情页签");
  var p = document.querySelector('[data-pane="scenes"]');
  var heads = p ? Array.prototype.slice.call(p.querySelectorAll(".mce-grp-t.mce-collapse-head")) : [];
  heads.forEach(function (h) { h.click(); });
  var noteText = "有值即已进入过庄园";
  var bodyText = p ? p.textContent : "";
  var count = bodyText.split(noteText).length - 1;
  assert(count === 1, "大厦状态 info 注释仅出现 1 次（实际 " + count + " 次）");
})();

/* ================= P04-07：锚定/直达控件去重后文案差异保留 ================= */
section("P04-07 锚定/直达控件去重（文案差异保留）");
(function () {
  var p = document.querySelector('[data-pane="scenes"]');
  var pins = p ? Array.prototype.slice.call(p.querySelectorAll("button")).filter(function (b) { return b.textContent === "锚定"; }) : [];
  var disabled = pins.filter(function (b) { return b.disabled; });
  assert(pins.length > 0, "剧情线与独立场景仍有「锚定」按钮（" + pins.length + " 个）");
  var direct = p ? Array.prototype.slice.call(p.querySelectorAll("button")).filter(function (b) { return b.textContent === "直达触发"; }) : [];
  assert(direct.length > 0, "剧情线与独立场景仍有「直达触发」按钮（" + direct.length + " 个）");
  var singleMissing = disabled.filter(function (b) { return /第一批元数据未覆盖/.test(b.title); });
  var lineMissing = disabled.filter(function (b) { return !/第一批元数据未覆盖/.test(b.title) && /暂不可锚定/.test(b.title); });
  assert(singleMissing.length >= 1, "独立场景禁用锚定保留「第一批元数据未覆盖」后缀文案");
  assert(lineMissing.length >= 1, "剧情线禁用锚定保持原简短文案（无该后缀）");
})();

console.log("\nFIX PKG-B REGRESSION: passed=" + passes + " failed=" + failures);
if (failures) { process.exit(1); }
process.exit(0);
