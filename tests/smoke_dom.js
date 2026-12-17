/*
 * DOM 冒烟测试（v1.9.0 工程化第 2 项）：
 * 用 jsdom 真实 DOM 复现浏览器语义（select.type 只读抛错、querySelector/click 等），
 * 渲染各面板并模拟用户点击，验证不崩溃 + 关键 DOM 与交互正确。
 * 弥补 test_mce.js 手写 mock 与真实浏览器语义不一致的盲区（v1.8.4 select.type 崩溃漏检）。
 * 用法：node tests/smoke_dom.js（构建产物需已生成：node tools/build_js.js）
 */
const { JSDOM } = require("jsdom");
const fs = require("fs"), path = require("path"), crypto = require("crypto");
/* 原版游戏 HTML（64MB，不入库）：路径可用 MCE_DOL_HTML 覆盖。
   缺原版时不再 SKIP：改用 tests/fixtures/scenes-widget.twee（由 tools/gen_test_fixture.js
   从原版抽出的 $scenes 元数据，68 KB），CI / 干净克隆跑同一批断言。 */
const GAME_HTML_PATH = process.env.MCE_DOL_HTML || "C:/Users/27352/Doubao/chats/2026-10-19/new-chat/DoL-Project/game/Degrees of Lewdity.html";
const HAS_GAME_HTML = fs.existsSync(GAME_HTML_PATH);
const SCENES_FIXTURE = path.join(__dirname, "fixtures", "scenes-widget.twee");

/* 取 scenes widget 文本：优先真机原版 HTML，缺失回退入库 fixture；两者都没有才返回 null。
   返回 { text, source } 便于断言里标明数据来源（原版 / fixture）。 */
function loadScenesWidget() {
  if (HAS_GAME_HTML) {
    const html = fs.readFileSync(GAME_HTML_PATH, "utf8");
    const re = /<tw-passagedata[^>]*name="([^"]*)"[^>]*>([\s\S]*?)<\/tw-passagedata>/g;
    let pm;
    while ((pm = re.exec(html)) !== null) {
      const t = pm[2].replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
      if (t.indexOf('<<widget "scenes">>') !== -1) { return { text: t, source: "原版 HTML" }; }
    }
  }
  if (fs.existsSync(SCENES_FIXTURE)) {
    return { text: fs.readFileSync(SCENES_FIXTURE, "utf8"), source: "fixture" };
  }
  return null;
}

let failures = 0;
function assert(cond, msg) {
  if (cond) { console.log("PASS: " + msg); }
  else { failures++; console.error("FAIL: " + msg); }
}

/* ---------- 1. jsdom 环境 ---------- */
const dom = new JSDOM("<!DOCTYPE html><html><body></body></html>", { pretendToBeVisual: true, url: "http://localhost/" });
const { window } = dom;
global.window = window;
global.document = window.document;
global.Node = window.Node;
global.Element = window.Element;
global.HTMLElement = window.HTMLElement;
global.HTMLSelectElement = window.HTMLSelectElement;

/* select.type 只读：真实浏览器 setter 抛 TypeError，jsdom 静默忽略 → patch 原型完全复现 */
try {
  Object.defineProperty(window.HTMLSelectElement.prototype, "type", {
    get: function () { return "select-one"; },
    set: function () { throw new TypeError("Cannot set property type of #<HTMLSelectElement> which has only a getter"); },
    configurable: true
  });
  console.log("PASS: select.type 已 patch 为只读抛错（复现真实浏览器）");
} catch (e) { console.error("WARN: patch select.type 失败:", e.message); }

/* ---------- 2. 游戏全局最小模拟 ---------- */
const V = {
  player: { virginity: { vaginal: true, penile: false }, charisma: 10, beauty: 20, physique: 30, willpower: 40, awareness: 50, arousal: 60, exhibitionism: 70, deviancy: 80, purity: 90, trauma: 10, stress: 5, stress100: 5, control: 50 },
  temple_burden: 0,
  loveInterest: [],
  passage: "Room",
  scenePassages: [],
  world_corruption_hard: 2, world_corruption_soft: 0,
  mbCE_wrote: {}
};
global.V = V;
global.State = { variables: V };
global.setup = {};
global.Story = { has: function () { return false; }, passages: [] };
global.passage = function () { return "Room"; };
/* v1.8.12 持久化：把 jsdom 的 localStorage 挂到全局，主代码 typeof localStorage 才能命中 */
global.localStorage = window.localStorage;
global.sessionStorage = window.sessionStorage;
/* 框架探测：默认无第三方模组；枯木逢春命中在 Mod作弊节注入 */
window.maplebirch = { get: function () { return null; }, npc: {} };
window.modUtils = { getMod: function () { return null; } };

/* ---------- 3. 加载构建产物（eval 后 init 自动建面板） ---------- */
/* v1.9.4 问题2：Mod 子页超长组时间分片构建（>60 行分帧，防 DoL-Game-UI rAF 扫描下长任务卡顿/闪退）。
   分片默认开启；测试环境强制同步（smoke 同步断言依赖行渲染完成） */
window.__mbCE_forceSyncRows = true;
/* v2.0.3 P3：预置悬浮球三个持久化键，让首次 ensureDom 走「清旧隐藏键 / 恢复拖动位置 / 拖动锁」三条分支（09-exports:81-99） */
try {
  localStorage.setItem("mbCE_toggle_hidden_v1", "1");
  localStorage.setItem("mbCE_toggle_pos_v1", JSON.stringify({ left: 12, top: 34 }));
  localStorage.setItem("mbCE_toggle_lock_v1", "1");
} catch (e) { console.error("WARN: 预置悬浮球键失败:", e.message); }
/* v2.0.3 覆盖率归因修复：eval 执行的脚本必须带 //# sourceURL，否则 V8 把覆盖率记到
   evalmachine.<anonymous>，`c8 --include=javascript/maplebirchce.js` 会整段丢弃本测试的执行。
   这是 C 维长期只统计 test_mce 一个测试、UI 惰性渲染全部"零覆盖"的根因。 */
const jsPath = path.join(__dirname, "..", "javascript", "maplebirchce.js");
const js = fs.readFileSync(jsPath, "utf8") + "\n//# sourceURL=" + jsPath.replace(/\\/g, "/");
eval(js);
const api = setup.mbStageCE;
assert(!!api && typeof api.renderPlayerEdit === "function", "setup.mbStageCE 挂载且 renderPlayerEdit 可用");
assert(!!document.querySelector("#mce-root"), "init→ensureDom 创建面板 #mce-root");
/* ---------- 3.1 v2.0.3 P3：悬浮球持久化三键（09-exports.js:81-99） ---------- */
const tg0 = document.getElementById("mce-toggle");
assert(!!tg0, "悬浮球 #mce-toggle 已挂到 body");
assert(localStorage.getItem("mbCE_toggle_hidden_v1") === null, "旧隐藏键在 ensureDom 时被清除（废除隐藏功能，避免面板入口死锁）");
assert(tg0.style.left === "12px" && tg0.style.top === "34px" && tg0.style.right === "auto",
  "拖动位置从 localStorage 恢复并置 right/bottom:auto，实际 " + tg0.style.left + "/" + tg0.style.top + "/" + tg0.style.right);
assert(tg0.dataset.mceLocked === "1" && tg0.title.indexOf("拖动已锁定") !== -1, "拖动锁键=1 → dataset 标记 + 锁定 title 同时生效");
/* ---------- 3.1b v2.0.12：悬浮球越界校正（唯一入口，跑出视口 = 面板再也打不开） ----------
   历史存的位置来自"当时那次拖拽的视口"，换窄窗口 / 缩放 / 换显示器后原坐标可能整个落在视口外；
   面板已废除「隐藏」功能，悬浮球是唯一入口，所以恢复与 resize 都必须按当前视口钳回内区。 */
const W0 = window.innerWidth, H0 = window.innerHeight;
const BALL = 56; /* 未拿到真实 rect 时的兜底边长（与 #mce-toggle 52px + 边距同量级） */
tg0.style.left = "9999px";
tg0.style.top = "9999px";
window.dispatchEvent(new window.Event("resize"));
assert(parseInt(tg0.style.left, 10) === W0 - BALL - 4 && parseInt(tg0.style.top, 10) === H0 - BALL - 4,
  "窗口缩放后悬浮球被钳回视口内（唯一入口不可跑出屏幕），期望 " + (W0 - BALL - 4) + "/" + (H0 - BALL - 4) +
  " 实际 " + tg0.style.left + "/" + tg0.style.top);
tg0.style.left = "12px";
tg0.style.top = "34px";

/* ---------- 3.5 v1.9.18 排版 token 化 + 容器自适应断言 ---------- */
const mceCss = (document.getElementById("mce-style") || {}).textContent || "";
assert(mceCss.indexOf(":root{--mce-accent:#E3B25F") !== -1, "CSS token：:root 定义 --mce-accent（改主题只动变量区）");
assert(mceCss.indexOf("height:var(--mce-h-header)") !== -1, "CSS token：.mce-header 高度走 var(--mce-h-header)（自查抓漏：42px 字面量）");
assert(mceCss.indexOf("background-color:var(--mce-bg-panel)") !== -1, "CSS token：面板底色走 var(--mce-bg-panel)（v2.0.21 起底色与纹理分离，纹理走 background-image）");
assert(mceCss.indexOf("font-size:var(--mce-fs-base)") !== -1, "CSS token：字号走 var(--mce-fs-base)");
assert(mceCss.indexOf("max-height:calc(100vh - 16px)") !== -1, "容器自适应：#mce-root max-height 随视口（防御 DoL-Game-UI 滚动截断）");
assert(mceCss.indexOf(".mce-body{flex:1;overflow-y:auto") !== -1, "容器自适应：.mce-body 内容区独立滚动");
assert(mceCss.indexOf("::-webkit-scrollbar-thumb") !== -1, "容器自适应：面板滚动条样式已注入");
assert(!!document.querySelector(".mce-body"), "容器自适应：.mce-body 滚动容器存在");
assert(!!document.querySelector(".mce-header") && !!document.querySelector(".mce-tabs"), "容器自适应：header/tabs 固定行存在（sticky 页头）");

/* ---------- 3.5c v2.0.21 灯台视觉层（设计参考 MapleLantern v1.1.7 src/style.css 原文） ----------
   四层：背景材质 / 玻璃 / 点击涟漪 / 动效。每条断言对应一处可见行为，不是"代码里有个字符串"。 */
assert(mceCss.indexOf("--mce-tex-panel:radial-gradient(120% 80% at 10% 0%,rgba(227,178,95,.20)") !== -1, "3.5c 面板纸纹 token：radial 暖光晕 + repeating-linear 细纹（纯 CSS，零贴图零请求）");
assert(mceCss.indexOf("--mce-tex-body:") !== -1 && mceCss.indexOf("--mce-tex-card:") !== -1, "3.5c body / card 两级纸纹 token 存在");
assert(mceCss.indexOf("background-image:var(--mce-tex-panel)") !== -1, "3.5c 面板把纹理叠在底色之上（background-color 与 background-image 分离，纹理不吞底色）");
assert(mceCss.indexOf("backdrop-filter:blur(var(--mce-blur)) saturate(1.1)") !== -1 && mceCss.indexOf("-webkit-backdrop-filter:blur(var(--mce-blur))") !== -1, "3.5c 玻璃 = blur(var(--mce-blur)) + saturate(1.1)，标准与 -webkit- 双写");
assert(mceCss.indexOf("@supports ((backdrop-filter:blur(2px)) or (-webkit-backdrop-filter:blur(2px)))") !== -1, "3.5c @supports 兜底：不支持就完全不声明，不产生「半透明但没模糊」的脏底");
assert(mceCss.indexOf("#mce-press-ring{position:fixed") !== -1 && mceCss.indexOf("@keyframes mce-press-ripple") !== -1, "3.5c 点击涟漪：fixed 层 + 专用 keyframes（fixed 是为绕开 #mce-root/.mce-body/.mce-tabs 三层 overflow 裁剪）");
assert(mceCss.indexOf("scale(.45)") !== -1 && mceCss.indexOf("scale(3.4)") !== -1 && mceCss.indexOf(".46s cubic-bezier(.2,.8,.25,1)") !== -1, "3.5c 涟漪节奏：scale .45→1.9→3.4，0.46s，灯台曲线");
assert(mceCss.indexOf("mix-blend-mode:screen") !== -1, "3.5c 涟漪 screen 混合：深底上只提亮不压暗");
assert(mceCss.indexOf("@keyframes mce-tabline") !== -1 && mceCss.indexOf("transform-origin:left center") !== -1, "3.5c 页签下划线从左生长（scaleX .2→1，origin left）");
assert(mceCss.indexOf("@keyframes mce-breathe") !== -1 && mceCss.indexOf("animation:mce-breathe 4.2s ease-in-out infinite") !== -1, "3.5c 悬浮球呼吸 4.2s（与 ml-breathe 同频）");
assert(mceCss.indexOf("--mce-radius-panel:18px") !== -1 && mceCss.indexOf("--mce-radius-card:16px") !== -1 && mceCss.indexOf("--mce-radius:12px") !== -1, "3.5c 三级圆角：panel 18 / card 16 / 通用 12");
assert(mceCss.indexOf("translateY(1px) scale(.972)") !== -1, "3.5c 按压反馈 = 下沉 1px + 收缩 .972（不是裸 scale）");
assert(mceCss.indexOf("filter:brightness(1.14) saturate(1.06)") !== -1 && mceCss.indexOf("inset 0 1px 0 rgba(255,255,255,.14)") !== -1, "3.5c 按压同时提亮 + 顶部内高光（触屏上没有 hover，必须靠 :active 自己说话）");
assert(mceCss.indexOf("@media (prefers-reduced-motion:reduce){#mce-press-ring") !== -1, "3.5c 涟漪自带 reduced-motion 熔断（它在 body 层，宿主 #mce-root * 那条够不到）");
assert(js.indexOf("function mbCEPressRing") !== -1 && js.indexOf("document.addEventListener(\"pointerdown\", mbCEPressRing, true)") !== -1, "3.5c 涟漪监听在捕获阶段 pointerdown（不拦截业务点击、不重复绑）");
assert(js.indexOf("function mbCEAnimOff") !== -1 && js.indexOf("data-dgu-visualMotion") !== -1, "3.5c JS 熔断判据与 07a-host-compat.js 两条一致（系统级 / 主 UI 动效开关）");
assert(js.indexOf("MCE_PRESS_SEL = ") !== -1 && js.indexOf(".mce-anchor-go") !== -1, "3.5c 涟漪白名单覆盖按钮/页签/卡片/确认条");

/* ---------- 3.5b v2.0.12 CSS 特异性倒挂：状态色 / 选中态曾静默失效 ----------
   ① `.mce-status`(0,1,0) 定义在 `.mce-ok`/`.mce-err`(0,1,0) 之后 → 同特异性后者胜，
      `setStatus(x,"mce-ok")` 的绿/红被灰色覆盖（146 处调用全部拿不到颜色区分）。
   ② `.mce-btn-active`(0,1,0) 被 `.mce-row button`(0,1,1) 覆盖 → 性别切换按钮选中态没有金底。
   修法是把两处改成更高特异性组合规则；下面直接断言"规则存在且形状正确"（防回归），
   jsdom 不做 cascade 计算，所以这里验的是规则文本而不是渲染结果。 */
assert(mceCss.indexOf(".mce-status.mce-ok{color:var(--mce-green)}") !== -1,
  "状态栏成功色：存在高特异性组合规则 .mce-status.mce-ok（否则被 .mce-status 灰色覆盖）");
assert(mceCss.indexOf(".mce-status.mce-err{color:var(--mce-red)}") !== -1,
  "状态栏失败色：存在高特异性组合规则 .mce-status.mce-err（否则 146 处 mce-err 调用看不到红色）");
assert(mceCss.indexOf("#mce-root .mce-btn-active{") !== -1,
  "选中态：.mce-btn-active 提升到 #mce-root 层级（否则被 .mce-row button 覆盖，性别按钮无高亮）");

/* ---------- 4. 玩家页冒烟（v1.8.4 select.type 崩溃路径） ---------- */
api.renderPlayerEdit();
const modsPane = document.querySelector('[data-pane="mods"]');
assert(!!modsPane, "mods pane 存在");
/* 九巡懒渲染：收起组不建行——先全部展开，后续系列行/数值行断言才能命中 */
const openAll0 = [].slice.call(modsPane.querySelectorAll("button")).filter(function (b) { return b.textContent === "全部展开"; })[0];
if (openAll0) { openAll0.click(); }
const selects = modsPane.querySelectorAll("select");
assert(selects.length >= 1, "系列行渲染出 select（≥1），实际 " + selects.length);
assert(selects[0].type === "select-one", "select.type 为只读 select-one");
const txt = modsPane.textContent;
assert(txt.indexOf("特质管理") !== -1, "特质管理区渲染");
assert(txt.indexOf("受虐狂") !== -1, "系列行 受虐狂 渲染");
assert(txt.indexOf("游戏属性面板") !== -1, "属性快捷编辑区渲染");
/* 交互 1：跳至最高 → masochism_level=4 */
const maxBtns = [].slice.call(modsPane.querySelectorAll("button")).filter(function (b) { return b.textContent.indexOf("跳至最高") !== -1; });
assert(maxBtns.length >= 1, "跳至最高按钮存在");
if (maxBtns[0]) { maxBtns[0].click(); }
assert(V.masochism_level === 4, "点击跳至最高 → masochism_level=4，实际 " + V.masochism_level);
/* 交互 2：回退初始 → 0 */
const initBtns = [].slice.call(modsPane.querySelectorAll("button")).filter(function (b) { return b.textContent.indexOf("回退初始") !== -1; });
if (initBtns[0]) { initBtns[0].click(); }
assert(V.masochism_level === 0, "点击回退初始 → masochism_level=0，实际 " + V.masochism_level);
/* 交互 3：受虐狂系列行下拉选 2 + 应用 → 2（定位该行，不点错行） */
const masoRow = [].slice.call(modsPane.querySelectorAll(".mce-row")).filter(function (row) {
  const lbl = row.querySelector(".mce-row-lbl");
  return lbl && lbl.textContent.indexOf("受虐狂（当前") !== -1;
})[0];
assert(!!masoRow, "受虐狂系列行存在");
if (masoRow) {
  const ms = masoRow.querySelector("select");
  ms.value = "2";
  const mApp = [].slice.call(masoRow.querySelectorAll("button")).filter(function (b) { return b.textContent === "应用"; })[0];
  mApp.click();
  assert(V.masochism_level === 2, "受虐狂下拉选 2 + 应用 → masochism_level=2，实际 " + V.masochism_level);
}
/* 交互 4：强制获得（无可写条件特质 Pregnant）→ 记入标记；重新渲染后该行显示移除 */
const pregTrait = api.compileVanillaTraits().filter(function (t) { return t.name === "Pregnant"; })[0];
assert(!!pregTrait, "Pregnant 特质存在于静态表");
if (pregTrait) {
  const gRes = api.grantTrait(pregTrait, V);
  assert(Array.isArray(V.mbCE_forcedTraits) && V.mbCE_forcedTraits.length === 1, "grantTrait(Pregnant) → 强制获得标记，实际 " + JSON.stringify(V.mbCE_forcedTraits));
  api.renderPlayerEdit();
  const pregRowTxt = [].slice.call(modsPane.querySelectorAll(".mce-row")).filter(function (row) {
    const lbl = row.querySelector(".mce-row-lbl");
    return lbl && lbl.textContent.indexOf("怀孕") !== -1 && lbl.textContent.indexOf("怀孕名声") === -1;
  })[0];
  assert(!!pregRowTxt && pregRowTxt.textContent.indexOf("移除") !== -1, "重新渲染后怀孕行显示 移除（强制获得生效），实际 " + (pregRowTxt ? pregRowTxt.textContent.slice(0, 40) : "无"));
  api.revokeTrait(pregTrait, V);
  assert(!V.mbCE_forcedTraits || V.mbCE_forcedTraits.length === 0, "revokeTrait → 强制标记清空");
}

/* v1.8.12 收藏功能 DOM 冒烟：☆按钮 → 点击 → 收藏组置顶渲染 → 取消 */
const favBtn0 = [].slice.call(modsPane.querySelectorAll(".mce-row button")).filter(function (b) { return b.textContent === "☆" || b.textContent === "★"; })[0];
assert(!!favBtn0, "特质行渲染收藏按钮（☆/★），实际 " + (favBtn0 ? favBtn0.textContent : "无"));
const favPreg = api.compileVanillaTraits().filter(function (t) { return t.name === "Pregnant"; })[0];
if (favPreg) {
  const toggled = api.toggleFavTrait(favPreg, V);
  assert(toggled.ok && toggled.fav === true, "收藏 Pregnant 成功（数据层）");
  api.renderPlayerEdit();
  const grpTxt = [].slice.call(modsPane.querySelectorAll(".mce-grp-t")).map(function (h) { return h.textContent; }).join("|");
  assert(grpTxt.indexOf("已收藏") !== -1, "「★ 已收藏」组渲染，实际 " + grpTxt.slice(0, 120));
  /* v1.8.15 懒渲染：收藏组默认收起不建行 → 展开后才可见行（点击标题补建） */
  const favHeadLazy = modsPane.querySelector('.mce-grp[data-tcat="★ 已收藏"] .mce-grp-t');
  if (favHeadLazy && favHeadLazy.nextElementSibling && favHeadLazy.nextElementSibling.getAttribute("data-collapsed") === "1") { favHeadLazy.click(); }
  const favRows = [].slice.call(modsPane.querySelectorAll('.mce-grp[data-tcat="★ 已收藏"] .mce-row'));
  assert(favRows.length === 1 && favRows[0].textContent.indexOf("怀孕") !== -1, "收藏组含 Pregnant（怀孕）行，实际 " + favRows.length + " 行");
  /* 收藏组在特质区最前（属性面板组无 data-tcat，第一个带 data-tcat 的组即特质区首个分组） */
  const firstGrpT = modsPane.querySelector(".mce-grp[data-tcat] .mce-grp-t");
  assert(firstGrpT && firstGrpT.textContent.indexOf("已收藏") !== -1, "收藏组置顶（特质区第一个分组），实际 " + (firstGrpT ? firstGrpT.textContent.slice(0, 20) : "无"));
  /* 点击 ★ 取消收藏 → 收藏组消失 */
  const starBtn = [].slice.call(modsPane.querySelectorAll('.mce-grp[data-tcat="★ 已收藏"] .mce-row button')).filter(function (b) { return b.textContent === "★"; })[0];
  if (starBtn) { starBtn.click(); }
  api.renderPlayerEdit();
  const grpTxt2 = [].slice.call(modsPane.querySelectorAll(".mce-grp-t")).map(function (h) { return h.textContent; }).join("|");
  assert(grpTxt2.indexOf("已收藏") === -1, "取消收藏后「★ 已收藏」组消失，实际 " + grpTxt2.slice(0, 120));
  delete V.mbCE_favTraits;
}

/* ---------- 5. Mod作弊页冒烟（模拟枯木逢春命中） ---------- */
window.maplebirch.get = function (k) { return k === "DeadwoodReblooms" ? {} : null; };
const cheats = api.getCheatMods();
assert(cheats.some(function (m) { return m.modId === "deadwood-reblooms"; }), "枯木逢春适配器探测命中，实际 " + cheats.map(function (m) { return m.modId; }).join(","));
api.renderModCheats();
const listTxt = document.querySelector('[data-pane="mods"]').textContent;
assert(listTxt.indexOf("枯木逢春") !== -1, "Mod作弊主容器显示 枯木逢春");
api.renderModCheatDetail("deadwood-reblooms");
/* v1.9.1（DoL-Game-UI 冲突排查）：子页四分组默认收起 + 懒渲染 → 先展开全部分组，控件断言才能命中 */
const modHeadsSmoke = [].slice.call(document.querySelector('[data-pane="mods"]').querySelectorAll(".mce-collapse-head"));
modHeadsSmoke.forEach(function (h) { try { h.click(); } catch (e) {} });
const detailTxt = document.querySelector('[data-pane="mods"]').textContent;
assert(detailTxt.indexOf("店铺开办阶段") !== -1, "枯木逢春子页面渲染阶段控件，实际 " + detailTxt.slice(0, 200));
const dSelects = document.querySelector('[data-pane="mods"]').querySelectorAll("select");
assert(dSelects.length >= 1 && dSelects[0].type === "select-one", "子页面阶段下拉 select 只读 select-one，实际 " + dSelects.length + " 个");
/* v1.8.7 能力/数值项说明折叠（学 CE 逐项数值文档） */
const abDetails = document.querySelector('[data-pane="mods"]').querySelectorAll(".mce-ab-detail");
assert(abDetails.length >= 1, "能力/数值行渲染「说明」折叠（≥1），实际 " + abDetails.length);
const abFirst = abDetails[0].textContent || "";
assert(abFirst.indexOf("写入路径：") !== -1 && abFirst.indexOf("类型：") !== -1, "说明折叠含 写入路径+类型，实际 " + abFirst.slice(0, 80));
const detailTxt2 = document.querySelector('[data-pane="mods"]').textContent;
assert(detailTxt2.indexOf("说明：") !== -1, "note 手写说明已渲染，实际 " + detailTxt2.slice(0, 300));

/* ---------- 5b. MLI 恋人列表：归属成一个块 + 中文候选人 + 整表回退 ---------- */
setup.foodPreference = { smoke: { name: "smoke", NPC: [] } };
V.loveInterestList = ["Robin"];
api.renderModCheatDetail("more_love_interests");
[].slice.call(modsPane.querySelectorAll(".mce-collapse-head")).forEach(function (h) { try { h.click(); } catch (e) {} });
const mliBlock = modsPane.querySelector('[data-mce-list-key="values:loveInterestList"]');
assert(!!mliBlock, "5b.1 MLI 恋人列表渲染为单一归属块");
const mliOpts = mliBlock ? mliBlock.querySelectorAll(".mce-list-opt") : [];
assert(mliOpts.length === 12, "5b.2 MLI 候选人 12 项（含象牙怨灵），实际 " + mliOpts.length);
assert(mliBlock && mliBlock.textContent.indexOf("罗宾") !== -1 && mliBlock.textContent.indexOf("象牙怨灵") !== -1, "5b.3 候选人中文名渲染，实际 " + (mliBlock ? mliBlock.textContent.slice(0, 160) : ""));
assert(mliBlock && mliBlock.textContent.indexOf("雷米（雷米恋爱）") !== -1, "5b.4 雷米标注来源模组");
const mliUndoBtns = mliBlock ? [].slice.call(mliBlock.querySelectorAll("button")).filter(function (b) { return b.textContent === "回退本列表"; }) : [];
assert(mliUndoBtns.length === 1, "5b.5 列表只有一个整表回退按钮，不再逐项铺回退，实际 " + mliUndoBtns.length);
assert(mliBlock && [].slice.call(mliBlock.querySelectorAll("button")).filter(function (b) { return b.textContent === "回退"; }).length === 0, "5b.5b 列表块不再有逐项回退按钮");
const mliKylar = mliBlock ? mliBlock.querySelector('[data-mce-key="values:loveInterestList:Kylar"] input[type="checkbox"]') : null;
assert(!!mliKylar, "5b.6 Kylar 选项可定位");
if (mliKylar) {
  mliKylar.checked = true;
  mliKylar.dispatchEvent(new window.Event("change", { bubbles: true }));
  assert(V.loveInterestList.indexOf("Kylar") !== -1, "5b.7 勾选写入 Kylar，实际 " + JSON.stringify(V.loveInterestList));
  const mliBadge = mliBlock.querySelector(".mce-list-badge");
  assert(mliBadge && mliBadge.textContent.indexOf("2 / 12") !== -1, "5b.7b 勾选后计数同步，实际 " + (mliBadge ? mliBadge.textContent : ""));
}
if (mliUndoBtns[0]) { mliUndoBtns[0].click(); }
assert(V.loveInterestList.join() === "Robin", "5b.8 整表回退恢复勾选前状态，实际 " + JSON.stringify(V.loveInterestList));
delete setup.foodPreference; delete V.loveInterestList;
api.renderModCheats();

/* ---------- 6. 属性面板快捷编辑（quickWrite 顶层键） ---------- */
const r = api.quickWrite("purity", "15");
assert(!!r && V.purity === 15, "quickWrite 改纯洁 purity=15，实际 " + V.purity);

/* ---------- 7. 其余外层标签冒烟（角色/阶段/剧情/场景/全局） ---------- */
/* 之前只覆盖 mods（玩家页 + Mod作弊页）；这里模拟点击外层标签，逐个验证剩余 5 页 DOM 渲染不崩 */
V.NPCName = [{ nam: "Robin" }, { nam: "Whitney" }, { nam: "Alice" }, { nam: "Liddell" }, { nam: "Seath" }, { nam: "TestNPC" }];
/* v1.9.2 自查：模拟真实 MOD 环境——框架注册恋爱标记（Alice/Liddell/Seath）+
   原版角色池扩展污染（MOD 把新角色名加进 setup.NPCNameList，旧版 isVanillaNPC 会误判为原版） */
window.maplebirch.npc = {
  data: new Map([
    ["Alice", { Config: { loveInterest: true } }],
    ["Liddell", { Config: { loveInterest: true } }],
    ["Seath", { Config: { loveInterest: true } }],
    ["TestNPC", { Config: { loveInterest: false } }]
  ]),
  NPCNameList: [], romanceConditions: {}, type: {}
};
global.setup.NPCNameList = (global.setup.NPCNameList || []).concat(["Alice", "Liddell", "Seath", "TestNPC"]);
const tabBtns = document.querySelectorAll('.mce-tabs button[data-tab]');
assert(tabBtns.length >= 7, "外层标签按钮 >=7（v2.0.0.006 新增言灵页），实际 " + tabBtns.length);
function clickTabSafe(name) {
  try {
    const btn = document.querySelector('.mce-tabs button[data-tab="' + name + '"]');
    if (btn) { btn.click(); }
    const p = document.querySelector('[data-pane="' + name + '"]');
    return p ? p.textContent : "(pane 缺失)";
  } catch (e) { return "THREW: " + e.message; }
}
let ptxt = clickTabSafe("char");
assert(ptxt.indexOf("THREW") === -1 && ptxt.length > 0, "角色页渲染不崩，实际 " + ptxt.slice(0, 50));
/* v1.9.0 角色页四分类折叠：jsdom 真实 querySelector + data-collapsed 点击切换 */
const perGrp = document.querySelector('.mce-grp[data-tcat="持久NPC"]');
const perBody = perGrp && perGrp.querySelector(".mce-grp-body");
assert(!!perGrp && !!perBody, "角色页「持久NPC」分组存在（jsdom）");
assert(perBody.getAttribute("data-collapsed") === "1", "持久NPC分组默认收起 data-collapsed=1（jsdom）");
const perHead = perGrp.querySelector(".mce-grp-t");
perHead.click();
assert(perBody.getAttribute("data-collapsed") === "0", "点击标题 → 持久NPC分组展开 data-collapsed=0（jsdom）");
const loveGrp = document.querySelector('.mce-grp[data-tcat="恋爱角色"]');
assert(!!loveGrp, "角色页「恋爱角色」分组存在（jsdom）");
/* 懒渲染（v1.9.0 自查）：默认收起组不建卡片 DOM，textContent 无角色名——先点击展开再断言 */
const loveBody = loveGrp.querySelector(".mce-grp-body");
if (loveBody && loveBody.getAttribute("data-collapsed") === "1") { loveGrp.querySelector(".mce-grp-t").click(); }
assert(loveGrp.textContent.indexOf("罗宾") !== -1, "恋爱角色分组展开后含 罗宾（jsdom），实际 " + loveGrp.textContent.slice(0, 60));
/* v1.9.2 自查：MOD 角色必须全部进「模组角色」分区（即使 setup.NPCNameList 被 MOD 扩展污染），
   且分区内细分为「模组·恋爱角色 / 模组·普通角色」 */
const modGrp = document.querySelector('.mce-grp[data-tcat="模组角色"]');
assert(!!modGrp, "角色页「模组角色」分组存在（jsdom）");
assert(modGrp.querySelector(".mce-grp-t").textContent.indexOf("模组角色（4）") !== -1, "模组角色分区计数 = 4（Alice/Liddell/Seath/TestNPC），实际 " + modGrp.querySelector(".mce-grp-t").textContent);
const modBody16 = modGrp.querySelector(".mce-grp-body");
if (modBody16 && modBody16.getAttribute("data-collapsed") === "1") { modGrp.querySelector(".mce-grp-t").click(); }
assert(modBody16.textContent.indexOf("模组·恋爱角色（3）") !== -1, "模组分区内细分「模组·恋爱角色（3）」，实际 " + modBody16.textContent.slice(0, 120));
assert(modBody16.textContent.indexOf("模组·普通角色（1）") !== -1, "模组分区内细分「模组·普通角色（1）」，实际 " + modBody16.textContent.slice(0, 120));
assert(modBody16.textContent.indexOf("爱丽丝") !== -1 && modBody16.textContent.indexOf("利德尔") !== -1 && modBody16.textContent.indexOf("希斯") !== -1, "恋爱子组含汉化名 爱丽丝/利德尔/希斯，实际 " + modBody16.textContent.slice(0, 200));
assert(modBody16.textContent.indexOf("TestNPC") !== -1, "普通子组含 TestNPC，实际 " + modBody16.textContent.slice(0, 240));
ptxt = clickTabSafe("stage");
assert(ptxt.indexOf("THREW") === -1 && ptxt.length > 0, "阶段页渲染不崩，实际 " + ptxt.slice(0, 50));
/* ---------- 7b. v2.0.3 P0 阶段页深度渲染（覆盖 07c-stage 按钮 + 07g-romance 两套阶段） ---------- */
/* mock 框架恋爱条件：给已知名字各注入条件——一条未达成（走"一键完成"）、一条已达成（走"回退"） */
window.maplebirch.npc.romanceConditions = {
  Robin: [function () { return rv.variables.love >= 50; }, function () { return true; }],
  Whitney: [function () { return true; }],
  Alice: [function () { return false; }, function () { return true; }],
  Liddell: [function () { return true; }],
  Seath: [function () { return false; }],
  TestNPC: [function () { return false; }]
};
/* mock 框架转化注册（readTransformState 优先走 T.get，回落到 V.maplebirch.npc.<name>.transformation） */
window.maplebirch.npc.Transformation = {
  configs: new Map([["robin", new Map([["wolf", { levels: [5, 10, 15] }], ["cat", { levels: [5, 10, 15, 20] }]])]]),
  get: function (n, t) { return { build: 3, level: 1, type: t }; },
  build: function () { return null; },
  set: function () { return null; }
};
/* mock MOD 扩展转化（setup.myTFSet + transformationParts + 存档键） */
setup.myTFSet = function (k, lv) { V[k] = lv; return true; };
if (!Array.isArray(setup.transformations)) { setup.transformations = []; }
setup.transformations.push({ key: "wolf" });
V.transformationParts = { rabbit: 1, wolf: 1 };
V.rabbit = 1; V.rabbitbuild = 20; V.wolf = 0; V.wolfbuild = 0;
ptxt = clickTabSafe("stage");
let stPane0 = document.querySelector('[data-pane="stage"]');
const innerBtnOf = function (pane, label) {
  return [].slice.call(pane.querySelectorAll(".mce-inner button")).filter(function (b) { return b.textContent === label; })[0];
};
/* 默认内层 = 恋爱阶段：数据卡 + 数值 ±10 + 三个一键按钮全部点一遍 */
let stBtns = [].slice.call(stPane0.querySelectorAll("button"));
const statMinus = stBtns.filter(function (b) { return b.textContent === "-10"; })[0];
assert(!!statMinus, "阶段页数值行含 -10 按钮");
if (statMinus) { statMinus.click(); }
stBtns = [].slice.call(document.querySelector('[data-pane="stage"]').querySelectorAll("button"));
const statPlus = stBtns.filter(function (b) { return b.textContent === "+10"; })[0];
if (statPlus) { statPlus.click(); }
const fillBtn0 = stBtns.filter(function (b) { return b.textContent === "一键补齐全部数值"; })[0];
assert(!!fillBtn0, "阶段页含「一键补齐全部数值」");
if (fillBtn0) { fillBtn0.click(); }
const romAllBtn = [].slice.call(document.querySelector('[data-pane="stage"]').querySelectorAll("button")).filter(function (b) { return b.textContent === "一键解锁全部恋爱阶段"; })[0];
if (romAllBtn) { romAllBtn.click(); }
/* 恋爱阶段两区：框架恋爱条件（未达成→一键完成 / 已达成→回退）+ 原版恋爱阶段 */
stPane0 = document.querySelector('[data-pane="stage"]');
assert(stPane0.textContent.indexOf("框架恋爱条件") !== -1 || stPane0.textContent.indexOf("不是可确立恋人关系") !== -1,
  "阶段页恋爱内层渲染框架条件区（或非候选提示），实际 " + stPane0.textContent.slice(0, 80));
const romDoneBtn = [].slice.call(stPane0.querySelectorAll("button")).filter(function (b) { return b.textContent === "一键完成"; })[0];
assert(!!romDoneBtn, "恋爱条件未达成行含「一键完成」按钮");
if (romDoneBtn) { romDoneBtn.click(); }
const romUndoBtn = [].slice.call(document.querySelector('[data-pane="stage"]').querySelectorAll("button")).filter(function (b) { return b.textContent === "回退"; })[0];
assert(!!romUndoBtn, "恋爱条件已达成行含「回退」按钮");
if (romUndoBtn) { romUndoBtn.click(); }
/* 切「转化阶段」内层：框架转化（成长 ±10 / 一键解锁 / 单阶段完成）+ MOD 扩展转化（一键完成） */
/* v2.0.3 P0：框架转化注册只对 robin 有 cfg（listStageTypes 读 MB.npc.Transformation.configs），
   先点罗宾卡片把 curName 锁过去，否则转化区只出扩展块、111-164 整段永不执行 */
const robinCard0 = [].slice.call(document.querySelectorAll(".mce-card")).filter(function (c) { return c.textContent.indexOf("罗宾") !== -1; })[0];
assert(!!robinCard0, "角色页含罗宾卡片（转化阶段数据源）");
if (robinCard0) { robinCard0.click(); }
const tfTabBtn = innerBtnOf(document.querySelector('[data-pane="stage"]'), "转化阶段");
assert(!!tfTabBtn, "阶段页含「转化阶段」内层按钮");
if (tfTabBtn) { tfTabBtn.click(); }
let stPane1 = document.querySelector('[data-pane="stage"]');
assert(stPane1.textContent.indexOf("转化阶段") !== -1, "点击转化内层 → 渲染转化阶段区，实际 " + stPane1.textContent.slice(0, 100));
const tfBtns = [].slice.call(stPane1.querySelectorAll("button"));
const tfMinus = tfBtns.filter(function (b) { return b.textContent === "-10"; })[0];
if (tfMinus) { tfMinus.click(); }
const tfPlus = [].slice.call(document.querySelector('[data-pane="stage"]').querySelectorAll("button")).filter(function (b) { return b.textContent === "+10"; })[0];
if (tfPlus) { tfPlus.click(); }
const tfUnlock = [].slice.call(document.querySelector('[data-pane="stage"]').querySelectorAll("button")).filter(function (b) { return b.textContent === "一键解锁全部阶段"; })[0];
if (tfUnlock) { tfUnlock.click(); }
const tfOne = [].slice.call(document.querySelector('[data-pane="stage"]').querySelectorAll("button")).filter(function (b) { return b.textContent === "一键完成"; })[0];
if (tfOne) { tfOne.click(); }
/* 扩展转化（rabbit）：点「一键完成」走 setup.myTFSet 分支 */
let extBtn = [].slice.call(document.querySelector('[data-pane="stage"]').querySelectorAll("button")).filter(function (b) { return b.textContent === "一键完成"; })[0];
if (extBtn) { extBtn.click(); }
stPane1 = document.querySelector('[data-pane="stage"]');
assert(stPane1.textContent.indexOf("玩家扩展转化") !== -1, "转化区渲染 MOD 扩展转化块（玩家扩展转化），实际 " + stPane1.textContent.slice(0, 140));
/* 双空转化注册（无框架 cfg + 无扩展 API）→「该角色未注册转化阶段」早退（07g:105-108）
   用爱丽丝（无 Transformation cfg）而非 Robin（有 cfg），并把 setup.myTFSet 临时摘掉 */
const tfSave2 = { myTFSet: setup.myTFSet, parts: V.transformationParts, rabbit: V.rabbit, wolf: V.wolf };
try { delete setup.myTFSet; } catch (e2) {}
delete V.transformationParts; delete V.rabbit; delete V.wolf;
const aliceCard = [].slice.call(document.querySelectorAll(".mce-card")).filter(function (c) { return c.textContent.indexOf("爱丽丝") !== -1; })[0];
assert(!!aliceCard, "角色页含爱丽丝卡片（无转化注册角色）");
if (aliceCard) { aliceCard.click(); }
const tfTabA = innerBtnOf(document.querySelector('[data-pane="stage"]'), "转化阶段");
assert(!!tfTabA, "爱丽丝阶段页含「转化阶段」内层按钮");
if (tfTabA) { tfTabA.click(); }
ptxt = document.querySelector('[data-pane="stage"]').textContent;
assert(ptxt.indexOf("该角色未注册转化阶段") !== -1, "框架转化与扩展转化双空 → 显示「该角色未注册转化阶段」，实际 " + ptxt.slice(0, 90));
setup.myTFSet = tfSave2.myTFSet;
V.transformationParts = tfSave2.parts;
V.rabbit = tfSave2.rabbit; V.wolf = tfSave2.wolf;
/* 回 Robin 角色，再回恋爱内层 */
const robinBack = [].slice.call(document.querySelectorAll(".mce-card")).filter(function (c) { return c.textContent.indexOf("罗宾") !== -1; })[0];
if (robinBack) { robinBack.click(); }
/* 回到恋爱内层，避免影响后续页签断言 */
const romTabBtn = innerBtnOf(document.querySelector('[data-pane="stage"]'), "恋爱阶段");
if (romTabBtn) { romTabBtn.click(); }
/* ---------- 7b2. v2.0.3 P0 原版恋爱阶段（格威岚 7 阶段，07g vanilla 段）+ 角色卡片选中切换 ---------- */
V.NPCNameList = (V.NPCNameList || []).concat(["Gwylan"]);
if (!Array.isArray(V.NPCName)) { V.NPCName = []; }
const gwObj = { nam: "Gwylan", love: 0, dom: 0, lust: 0, wary: 0, init: 1, state: "" };
const gwIdx = V.NPCNameList.indexOf("Gwylan");
while (V.NPCName.length < gwIdx) { V.NPCName.push(undefined); }
V.NPCName[gwIdx] = gwObj;
V.gwylan = { timer: {} };
V.gwylanSeen = [];
ptxt = clickTabSafe("char");
for (let r2 = 0; r2 < 3; r2++) {
  const b2 = [].slice.call(document.querySelectorAll('[data-pane="char"] .mce-grp-body')).filter(function (x) { return x.getAttribute("data-collapsed") === "1"; })[0];
  if (!b2) { break; }
  const h2 = b2.parentNode.querySelector(".mce-grp-t");
  if (h2) { h2.click(); }
}
const gwCard = [].slice.call(document.querySelectorAll(".mce-card")).filter(function (c) { return c.textContent.indexOf("格威岚") !== -1; })[0];
assert(!!gwCard, "角色页出现格威岚卡片（V.NPCNameList 追加 Gwylan 后）");
if (gwCard) { gwCard.click(); }
ptxt = document.querySelector('[data-pane="stage"]').textContent;
assert(ptxt.indexOf("原版恋爱阶段（格威岚") !== -1, "阶段页渲染「原版恋爱阶段（格威岚）」区块，实际 " + ptxt.slice(0, 120));
assert(ptxt.indexOf("该角色未注册框架恋爱剧情条件") !== -1, "格威岚无 romanceConditions → 走框架条件为空的提示分支");
assert(ptxt.indexOf("格威岚 · 阶段主线") !== -1, "阶段页出现「格威岚 · 阶段主线」块（5 档按钮从剧情页迁入）");
const gwStageLineBtns = [].slice.call(document.querySelector('[data-pane="stage"]').querySelectorAll("button")).filter(function (b) { return /^阶段 [1-5] · /.test(b.textContent); });
assert(gwStageLineBtns.length === 5, "阶段页「格威岚 · 阶段主线」含 5 个阶段按钮（实际 " + gwStageLineBtns.length + "）");
/* 逐个点「一键完成」把 7 个原版阶段推上去（每轮重渲染后重新取首个未达成行） */
for (let v2 = 0; v2 < 9; v2++) {
  const vb = [].slice.call(document.querySelector('[data-pane="stage"]').querySelectorAll("button")).filter(function (b) { return b.textContent === "一键完成"; })[0];
  if (!vb) { break; }
  vb.click();
}
ptxt = document.querySelector('[data-pane="stage"]').textContent;
assert(ptxt.indexOf("已达成") !== -1, "格威岚原版阶段推进后出现「已达成」，实际 " + ptxt.slice(0, 160));
assert(Array.isArray(V.gwylanSeen) && V.gwylanSeen.length > 0, "推进写入 $gwylanSeen 经历标记，实际 " + JSON.stringify(V.gwylanSeen));
const gwUndo = [].slice.call(document.querySelector('[data-pane="stage"]').querySelectorAll("button")).filter(function (b) { return b.textContent === "回退"; })[0];
assert(!!gwUndo, "格威岚已达成阶段含「回退」按钮");
if (gwUndo) { gwUndo.click(); }
assert(Array.isArray(V.gwylanSeen), "回退后 $gwylanSeen 仍为数组可读，实际 " + JSON.stringify(V.gwylanSeen));
/* 同一角色切「转化阶段」内层：覆盖 renderTransformStages 在非 Robin 角色上的分支 */
const gwTfBtn = innerBtnOf(document.querySelector('[data-pane="stage"]'), "转化阶段");
if (gwTfBtn) { gwTfBtn.click(); }
ptxt = document.querySelector('[data-pane="stage"]').textContent;
assert(ptxt.indexOf("转化阶段") !== -1, "格威岚角色下切转化内层渲染正常，实际 " + ptxt.slice(0, 100));
const gwTfOne = [].slice.call(document.querySelector('[data-pane="stage"]').querySelectorAll("button")).filter(function (b) { return b.textContent === "一键完成"; })[0];
if (gwTfOne) { gwTfOne.click(); }
/* 复位：回到 Robin（首个角色），避免影响后续页签断言 */
const rbCard = [].slice.call(document.querySelectorAll(".mce-card")).filter(function (c) { return c.textContent.indexOf("罗宾") !== -1; })[0];
if (rbCard) { rbCard.click(); }
/* v1.9.2 剧情页分区真实验证：注入含「原版键 + MOD 键」的 scenes widget 段落，
   renderScenes 必须产出 原版剧情（按角色分组）/ MOD 剧情 两区，键各归其位 */
global.Story.passages = [{
	name: "scenes",
	text: '<<widget "scenes">> <<set $scenes to {"RobinCrossdressing1": { startPassage: "RobinCrossdressing1", name: "原版-罗宾变装", unlocked: "true" }, "AveryHelicopter": { startPassage: "AveryHelicopter", name: "原版-艾弗里直升机", unlocked: "true" }, "TestModNewScene": { startPassage: "TestModNewScene", name: "MOD-测试新场景", unlocked: "true" }}>><</widget>>'
}];
ptxt = clickTabSafe("scenes");
assert(ptxt.indexOf("THREW") === -1 && ptxt.length > 0, "剧情页渲染不崩，实际 " + ptxt.slice(0, 50));
assert(ptxt.indexOf("原版剧情") !== -1 && ptxt.indexOf("MOD 剧情") !== -1, "剧情页含「原版剧情 / MOD 剧情」两区标题，实际 " + ptxt.slice(0, 80));
assert(ptxt.indexOf("罗宾 Robin") !== -1, "原版区含「罗宾 Robin」角色分组，实际 " + ptxt.slice(0, 120));
assert(ptxt.indexOf("艾弗里 Avery") !== -1, "原版区含「艾弗里 Avery」角色分组，实际 " + ptxt.slice(0, 120));
/* v1.9.4：角色/地点分组默认收起——展开罗宾/艾弗里组再断言原版键渲染 */
const sc13b = document.querySelector('[data-pane="scenes"]');
["罗宾 Robin", "艾弗里 Avery"].forEach(function (r) {
  const rg = sc13b.querySelector('.mce-grp[data-tcat="' + r + '"]');
  if (rg) {
    const rb = rg.querySelector(".mce-grp-body");
    if (rb && rb.getAttribute("data-collapsed") === "1") { rg.querySelector(".mce-grp-t").click(); }
  }
});
ptxt = sc13b.textContent;
assert(ptxt.indexOf("原版-罗宾变装") !== -1 && ptxt.indexOf("原版-艾弗里直升机") !== -1, "原版键渲染进原版角色组（罗宾变装/艾弗里直升机），实际 " + ptxt.slice(0, 160));
/* v1.9.2 自查：MOD 场景区懒渲染折叠——断言前先展开 MOD 区 */
const scPane13 = document.querySelector('[data-pane="scenes"]');
const modRegion13 = scPane13.querySelector('.mce-grp[data-tcat="MOD 场景"]');
if (modRegion13) {
  const mb13 = modRegion13.querySelector(".mce-grp-body");
  if (mb13 && mb13.getAttribute("data-collapsed") === "1") { modRegion13.querySelector(".mce-grp-t").click(); }
}
/* v1.9.4：角色/地点分组默认收起——展开艾弗里组再断言剧情进度块 */
const averyRegion13 = scPane13.querySelector('.mce-grp[data-tcat="艾弗里 Avery"]');
if (averyRegion13) {
  const ab13 = averyRegion13.querySelector(".mce-grp-body");
  if (ab13 && ab13.getAttribute("data-collapsed") === "1") { averyRegion13.querySelector(".mce-grp-t").click(); }
}
ptxt = scPane13.textContent;
assert(ptxt.indexOf("MOD-测试新场景") !== -1, "MOD 键渲染进 MOD 区，实际 " + ptxt.slice(0, 160));
assert(ptxt.indexOf("剧情进度") !== -1 && ptxt.indexOf("高塔建造进度") !== -1, "艾弗里组渲染「剧情进度」块（高塔建造进度控件），实际 " + ptxt.slice(0, 260));
/* ---------- 7d. v2.0.3 P0 剧情页锚定深度（07h-render2：徽章/取消锚定/展开收起/单阶段锚定/线锚定） ---------- */
V.mbCE_queue = [{ key: "RobinCrossdressing1", name: "罗宾变装", startPassage: "RobinCrossdressing1", passages: ["RobinCrossdressing1"], used: false, anchor: { location: "street", timeNote: "" } }];
ptxt = clickTabSafe("scenes");
const scpane = function () { return document.querySelector('[data-pane="scenes"]'); };
const scbtn = function (label) {
  return [].slice.call(scpane().querySelectorAll("button")).filter(function (b) { return b.textContent === label; })[0];
};
assert(scpane().textContent.indexOf("已锚定 第1位") !== -1, "预置队列项渲染「已锚定 第1位」徽章");
const unpinD = scbtn("取消锚定");
assert(!!unpinD, "已锚定阶段含「取消锚定」按钮");
if (unpinD) { unpinD.click(); }
assert(!V.mbCE_queue || V.mbCE_queue.every(function (p) { return !p || p.key !== "RobinCrossdressing1"; }), "取消锚定后队列不再含该项，实际 " + JSON.stringify(V.mbCE_queue));
/* 展开 / 收起各阶段（每条剧情线一个 tog，点两次覆盖两个方向） */
const togD = scbtn("展开各阶段");
assert(!!togD, "剧情线含「展开各阶段」按钮");
if (togD) { togD.click(); }
const togD2 = scbtn("收起各阶段");
assert(!!togD2, "点击后按钮切换为「收起各阶段」");
if (togD2) { togD2.click(); }
assert(!!scbtn("展开各阶段"), "再点一次切回「展开各阶段」");
/* 单阶段锚定 + 整线锚定（有地点元数据则入队，无则走拒绝分支） */
const pinD = scbtn("锚定");
const linePinD = scbtn("锚定整线");
assert(!!pinD, "单阶段含「锚定」按钮");
assert(!!linePinD, "剧情线含「锚定整线」按钮");
if (pinD && !pinD.disabled) { pinD.click(); }
if (linePinD) { linePinD.click(); }
global.Story.passages = [];
ptxt = clickTabSafe("places");
assert(ptxt.indexOf("THREW") === -1 && ptxt.length > 0, "场景直达页渲染不崩，实际 " + ptxt.slice(0, 50));
assert(ptxt.indexOf("共枚举") !== -1 && ptxt.indexOf("可直达段落") === -1,
  "场景直达统计写「共枚举 N 个段落」，不再把枚举数冒充可直达数");
/* v1.9.0 场景页双层页签：真实 jsdom classList/内容切换（mock 层盲区，jsdom 层验证真实 DOM 语义） */
const placesPane = document.querySelector('[data-pane="places"]');
const placeStageBtn = placesPane.querySelector('.mce-inner button[data-place="stage"]');
assert(!!placeStageBtn, "场景页「地点」子页签按钮存在（jsdom）");
placeStageBtn.click();
assert(placesPane.textContent.indexOf("市政改造") !== -1 && placesPane.textContent.indexOf("拉满") !== -1, "点击「地点」页签 → 地点阶段任务区渲染（jsdom），实际 " + placesPane.textContent.slice(0, 80));
/* v2.3.3：地点阶段 6 组改可折叠（默认展开，点组头收起，状态持久化到 mbCEUiState.collapsed） */
const stageHeads = [].slice.call(placesPane.querySelectorAll(".mce-grp-t.mce-collapse-head")).filter(function (h) { return /▾|▸/.test(h.textContent); });
assert(stageHeads.length >= 6, "地点阶段 6 组都有折叠组头，实际 " + stageHeads.length);
const head0 = stageHeads[0], body0 = head0.parentNode.querySelector(".mce-grp-body");
assert(body0 && body0.getAttribute("data-collapsed") === "0" && /^▾/.test(head0.textContent), "默认展开（data-collapsed=0，箭头 ▾）");
head0.click();
assert(body0.getAttribute("data-collapsed") === "1" && /^▸/.test(head0.textContent), "点组头 → 收起（data-collapsed=1，箭头 ▸）");
head0.click();
assert(body0.getAttribute("data-collapsed") === "0", "再点 → 展开");
/* renderPlaces 重建 pane 子节点 → 按钮被替换，需重新查询（旧引用 classList 不更新） */
const stageBtnNew = placesPane.querySelector('.mce-inner button[data-place="stage"]');
assert(!!stageBtnNew && stageBtnNew.classList.contains("mce-active"), "「地点」页签 classList 含 mce-active（真实 classList.toggle 语义）");
const placeDirectBtn = placesPane.querySelector('.mce-inner button[data-place="direct"]');
placeDirectBtn.click();
const directBtnNew = placesPane.querySelector('.mce-inner button[data-place="direct"]');
assert(!!directBtnNew && directBtnNew.classList.contains("mce-active") && placesPane.textContent.indexOf("场景直达") !== -1, "切回「场景直达」页签激活（jsdom）");
/* v2.0.0.007 好友实测：场景直达补「妓院（含地下层）/ 雷米牧场牲口线 / 雷米农场」三组（组标题在 passages 为空时也必须渲染） */
assert(placesPane.textContent.indexOf("妓院 · 含地下层 Brothel") !== -1 && placesPane.textContent.indexOf("雷米牧场 · 牲口线 Livestock") !== -1 && placesPane.textContent.indexOf("雷米农场 · The Farm") !== -1, "场景直达新增妓院/雷米牧场/雷米农场三组，实际 " + placesPane.textContent.slice(0, 200));
/* v2.3.7：已解锁行的「世界入口」提示原先塞进 .mce-stage-head 的 flex 行，
   长中英混排被 flex:1 的名称挤成一字一行（用户 v2.3.6 截图）。提示必须是行内 head 的兄弟节点。 */
const savedUnlockedPlaces = V.mbCE_unlockedPlaces;
V.mbCE_unlockedPlaces = { kylar_manor: { key: "KylarManorSecret", name: "凯拉尔庄园秘密", startPassage: "Manor Kylar Secret", t: 1 } };
placesPane.querySelector('.mce-inner button[data-place="direct"]').click();
const unlockedRow = [].slice.call(placesPane.querySelectorAll(".mce-place-row.mce-pass")).filter(function (r) { return r.textContent.indexOf("已解锁 ★") !== -1; })[0];
assert(!!unlockedRow, "场景直达渲染「已解锁 ★」行（jsdom）");
if (unlockedRow) {
  const uHead = unlockedRow.querySelector(".mce-stage-head");
  const uHint = unlockedRow.querySelector(".mce-stage-txt");
  assert(!!uHead && !!uHint && uHint.parentNode === unlockedRow, "已解锁行世界入口提示不在 .mce-stage-head 内（竖排回归）");
  assert(!!uHead && uHead.querySelectorAll(".mce-stage-txt").length === 0, "已解锁行 flex 头内无长提示节点");
}
V.mbCE_unlockedPlaces = savedUnlockedPlaces;
/* v2.3.7：重放中场景页顶部必须有可点的「结束当前剧情」兜底，不能只靠用户自己找出口 */
const savedReplayBanner = V.replayScene;
V.replayScene = { name: "测试重放", startPassage: "Manor Kylar Secret", passages: ["Manor Kylar Secret"], exitpassage: "Room" };
placesPane.querySelector('.mce-inner button[data-place="direct"]').click();
assert(placesPane.textContent.indexOf("结束当前剧情") !== -1, "重放中场景页渲染「结束当前剧情」兜底按钮");
V.replayScene = savedReplayBanner;
/* 地点子页：监狱 / 雷米牧场档位组（原版 $prison.* / $livestock.* 实证键） */
const stageBtnV7 = placesPane.querySelector('.mce-inner button[data-place="stage"]');
assert(!!stageBtnV7, "地点阶段页签按钮可再次获取");
stageBtnV7.click();
assert(placesPane.textContent.indexOf("监狱") !== -1 && placesPane.textContent.indexOf("雷米牧场") !== -1, "地点阶段新增监狱/雷米牧场档位组，实际 " + placesPane.textContent.slice(0, 200));
assert(placesPane.textContent.indexOf("监狱关注等级") !== -1 && placesPane.textContent.indexOf("服从度") !== -1, "监狱关注等级 / 牲口服从度 档位行渲染");
const directBtnV7 = placesPane.querySelector('.mce-inner button[data-place="direct"]');
if (directBtnV7) { directBtnV7.click(); }
/* v2.0.3 回退语义补齐：世界入口解锁留痕小节（world:* 记录 → 行 + 撤回按钮，点击后记录清除） */
V.mbCE_wrote = V.mbCE_wrote || {};
V.mbCE_wrote["world:elk_compound:compound.allowed"] = { type: "world", gid: "elk_compound", path: "compound.allowed", before: undefined, after: true, t: 1 };
const stageBtnW = placesPane.querySelector('.mce-inner button[data-place="stage"]');
if (stageBtnW) { stageBtnW.click(); }
const directBtnW = placesPane.querySelector('.mce-inner button[data-place="direct"]');
if (directBtnW) { directBtnW.click(); }
assert(placesPane.textContent.indexOf("世界入口解锁记录") !== -1, "场景直达页渲染「世界入口解锁记录」小节，实际 " + placesPane.textContent.slice(-180));
const wUndoBtn = placesPane.querySelector('button[data-op="world-undo"]');
assert(!!wUndoBtn, "世界入口留痕行含「撤回」按钮");
if (wUndoBtn) { wUndoBtn.click(); }
assert(V.mbCE_wrote["world:elk_compound:compound.allowed"] === undefined, "点击撤回 → 世界入口留痕记录清除");

ptxt = clickTabSafe("global");
assert(ptxt.indexOf("THREW") === -1 && ptxt.length > 0, "全局页渲染不崩，实际 " + ptxt.slice(0, 50));
/* v1.8.8 全局页新区：战斗终结（学 CombatTerminator）+ 庄园自动维护（学 AutoClean） */
const globalPane = document.querySelector('[data-pane="global"]');
const gtxt = globalPane.textContent;
assert(gtxt.indexOf("战斗终结") !== -1 && gtxt.indexOf("庄园自动维护") !== -1, "全局页含 战斗终结+庄园自动维护 两区，实际 " + gtxt.slice(0, 120));
/* v2.0.3 回退语义补齐：维护写入留痕行（无记录时提示文案，有记录时给「撤回全部维护写入」按钮） */
assert(gtxt.indexOf("维护写入记录") !== -1, "全局页维护区含维护写入留痕行，实际 " + gtxt.slice(-160));
const btBtns = [].slice.call(globalPane.querySelectorAll("button")).filter(function (b) { return b.textContent.indexOf("自我了断") !== -1; });
assert(btBtns.length === 1, "战斗终结「自我了断」按钮存在");
if (btBtns[0]) { btBtns[0].click(); }
assert(V.pain === 1000, "点击自我了断 → V.pain=1000，实际 " + V.pain);
const feedBtn = [].slice.call(globalPane.querySelectorAll("button")).filter(function (b) { return b.textContent.indexOf("自动投喂艾弗里") !== -1; });
assert(feedBtn.length === 1, "庄园维护「自动投喂艾弗里」按钮存在");
const farmBtn = [].slice.call(globalPane.querySelectorAll("button")).filter(function (b) { return b.textContent.indexOf("自动农场维护") !== -1; });
assert(farmBtn.length === 1, "庄园维护「自动农场维护」按钮存在");
/* v1.8.10 维护扩展按钮：神殿/伊甸/补给/打扫 */
const templeBtn = [].slice.call(globalPane.querySelectorAll("button")).filter(function (b) { return b.textContent.indexOf("自动神殿维护") !== -1; });
assert(templeBtn.length === 1, "庄园维护「自动神殿维护」按钮存在");
if (templeBtn[0]) { templeBtn[0].click(); }
const edenBtn = [].slice.call(globalPane.querySelectorAll("button")).filter(function (b) { return b.textContent.indexOf("自动伊甸维护") !== -1; });
assert(edenBtn.length === 1, "庄园维护「自动伊甸维护」按钮存在");
if (edenBtn[0]) { edenBtn[0].click(); }
const restockBtn = [].slice.call(globalPane.querySelectorAll("button")).filter(function (b) { return b.textContent.indexOf("自动补给") !== -1; });
assert(restockBtn.length === 1, "庄园维护「自动补给」按钮存在");
if (restockBtn[0]) { restockBtn[0].click(); }
const cleanBtn = [].slice.call(globalPane.querySelectorAll("button")).filter(function (b) { return b.textContent.indexOf("自动庄园打扫") !== -1; });
assert(cleanBtn.length === 1, "庄园维护「自动庄园打扫」按钮存在");
if (cleanBtn[0]) { cleanBtn[0].click(); }
/* ---------- 7c. v2.0.3 P0/P3 全局页深度：原版态度 + 潜伏者 + 数值锁定 ---------- */
V.uncomfortable = { underwear: true, nude: true, prostituting: true, lewd: true, hypnosis: true };
V.lurkers_held = 3; V.lurkers_stored = 1; V.stat_lurkers_captured = 5; V.farm_stage = 10;
V.hookah = { lurkers: 2 };
ptxt = clickTabSafe("global");
const gpane = function () { return document.querySelector('[data-pane="global"]'); };
const gbtn = function (label, exact) {
  return [].slice.call(gpane().querySelectorAll("button")).filter(function (b) {
    return exact ? (b.textContent === label) : (b.textContent.indexOf(label) !== -1);
  })[0];
};
/* 排版优化：全局页按语义收进顶层可折叠组（外观与面板、玩家的游戏默认展开，其余默认收起）
   断言按「标题集合 + 相对收起数」写，新增顶层组时只需补标题，不因组数变化误报 */
const gTopGroups = [].slice.call(gpane().children).filter(function (g) { return g.classList.contains("mce-group"); });
const gTopTitles = gTopGroups.map(function (g) {
  const h = g.querySelector(".mce-group-h"), s = h ? h.querySelector("span") : null;
  return s ? s.textContent.trim() : "";
});
const gExpectTitles = ["外观与面板", "玩家的游戏", "批量与速成", "防护", "原版扩展", "态度与回退", "绝望轮回"];
assert(gTopTitles.length === gExpectTitles.length && gExpectTitles.every(function (t) { return gTopTitles.indexOf(t) >= 0; }), "全局页顶层语义组齐全（" + gExpectTitles.join(" / ") + "），实际 " + gTopTitles.join(" / "));
const gCollapsedCount = gTopGroups.filter(function (g) { var b = g.querySelector(".mce-group-b"); return b && b.getAttribute("data-collapsed") === "1"; }).length;
assert(gCollapsedCount === gTopGroups.length - 2, "全局页除「外观与面板」「玩家的游戏」外其余顶层组默认收起（应收起 " + (gTopGroups.length - 2) + "），实际收起 " + gCollapsedCount + " / " + gTopGroups.length);
/* 原版态度区（08b-attitude）：单项开关 → 全部解除 → 全部恢复 → 回退 */
assert(gpane().textContent.indexOf("你对什么感到不安") !== -1, "全局页渲染原版态度区（$uncomfortable）");
const attToggle = gbtn("解除不安", true);
assert(!!attToggle, "态度行含「解除不安」按钮");
if (attToggle) { attToggle.click(); }
const attAllOff = gbtn("全部解除不安", false);
assert(!!attAllOff, "态度区含「全部解除不安」按钮");
if (attAllOff) { attAllOff.click(); }
const attAllOn = gbtn("全部恢复不安", false);
if (attAllOn) { attAllOn.click(); }
const attUndoBtn = [].slice.call(gpane().querySelectorAll("button")).filter(function (b) { return b.textContent === "回退"; })[0];
if (attUndoBtn) { attUndoBtn.click(); }
/* 潜伏者区（07f-lurker）：非法值拒绝 + 合法值写入 + 回退 + 重打补丁 + 自动搬运开/关 */
assert(gpane().textContent.indexOf("潜伏者") !== -1, "全局页渲染潜伏者区");
const lurkSection = function () {
  return [].slice.call(gpane().querySelectorAll(".mce-block")).filter(function (s2) { return s2.textContent.indexOf("手持潜伏者") !== -1; })[0];
};
const lurkSec0 = lurkSection();
assert(!!lurkSec0, "全局页含潜伏者分区（手持潜伏者行）");
const lurkBtn = function (label) {
  const sec = lurkSection();
  return sec ? [].slice.call(sec.querySelectorAll("button")).filter(function (b) { return b.textContent === label; })[0] : null;
};
const lurkApply = lurkBtn("应用");
assert(!!lurkApply, "潜伏者行含「应用」按钮");
if (lurkApply) {
  const lInp0 = lurkApply.parentNode.querySelector("input");
  if (lInp0) { lInp0.value = "abc"; lurkApply.click(); }  /* 非数字 → 正则拒绝分支 */
  const lApply1 = lurkBtn("应用");
  if (lApply1) {
    const lInp1 = lApply1.parentNode.querySelector("input");
    if (lInp1) { lInp1.value = "7"; lApply1.click(); }
  }
}
assert(V.lurkers_held === 7, "潜伏者「应用」写入 lurkers_held=7，实际 " + V.lurkers_held);
const lurkUndo = lurkBtn("回退");
if (lurkUndo) { lurkUndo.click(); }
const lurkRepatch = lurkBtn("重新应用解限补丁");
if (lurkRepatch) { lurkRepatch.click(); }
const lurkAutoOn = lurkBtn("自动搬运：关");
assert(!!lurkAutoOn, "潜伏者区含「自动搬运：关」开关");
if (lurkAutoOn) { lurkAutoOn.click(); }  /* 开 → 起 500ms 定时器 */
const lurkAutoOff = lurkBtn("自动搬运：开");
if (lurkAutoOff) { lurkAutoOff.click(); }  /* 立即关 → clearInterval，避免测试进程被定时器挂住 */
/* 数值锁定区（07f-lock）：预设锁定行 + 自定义路径添加 */
assert(gpane().textContent.indexOf("数值固定") !== -1 || gpane().textContent.indexOf("锁定") !== -1, "全局页渲染数值固定区");

/* v2.0.0.006 言灵页：玩家路径真实点击（开页签 → 开启 → 按钮翻转 → 清零读回） */
window.isCrossdressing = function () { return true; }; /* 模拟原版 72536 挂在 window 上的判定 */
const ylOrigCD = window.isCrossdressing;
ptxt = clickTabSafe("yanling");
assert(ptxt.indexOf("THREW") === -1 && ptxt.length > 0, "言灵页渲染不崩，实际 " + ptxt.slice(0, 50));
let ylPane = document.querySelector('[data-pane="yanling"]');
assert(ylPane.textContent.indexOf("无视着装性别") !== -1 && ylPane.textContent.indexOf("负面名声清零") !== -1, "言灵页含「无视着装性别 / 负面名声清零」两区，实际 " + ylPane.textContent.slice(0, 120));
/* v2.0.2 言灵扩容：4 新增区块渲染 + 玩家路径真实点击读回 */
assert(ylPane.textContent.indexOf("身体与衣物") !== -1 && ylPane.textContent.indexOf("数值快补") !== -1 && ylPane.textContent.indexOf("天气") !== -1 && ylPane.textContent.indexOf("角色放逐") !== -1,
  "言灵页含扩容 4 区块（身体与衣物 / 数值快补 / 天气 / 角色放逐）");
const ylBuildSel = ylPane.querySelector("select");
const ylBuildOpts = ylBuildSel ? [].slice.call(ylBuildSel.options).map(function (o) { return o.value; }) : [];
assert(ylBuildOpts.join(",") === "wolf,cat,cow,bird,fox,angel,demon",
  "玩家转化 build 只保留原版 7 项，实际 " + JSON.stringify(ylBuildOpts));
V.upperwet = 12; V.lowerwet = 8; V.underupperwet = 5; V.underlowerwet = 3;
const ylDry = [].slice.call(ylPane.querySelectorAll("button")).filter(function (b) { return b.textContent === "一键烘干衣服"; });
assert(ylDry.length === 1, "「一键烘干衣服」按钮存在");
if (ylDry[0]) { ylDry[0].click(); }
assert(V.upperwet === 0 && V.lowerwet === 0 && V.underupperwet === 0 && V.underlowerwet === 0, "点击烘干 → 4 项湿度归零，实际 " + [V.upperwet, V.lowerwet, V.underupperwet, V.underlowerwet].join("/"));
V.sadism = 0; V.masochism = 0;
const ylSad = [].slice.call(document.querySelector('[data-pane="yanling"]').querySelectorAll("button")).filter(function (b) { return b.textContent.indexOf("施虐 / 受虐拉满") !== -1; });
assert(ylSad.length === 1, "「施虐 / 受虐拉满」按钮存在");
if (ylSad[0]) { ylSad[0].click(); }
assert(V.sadism === 1000 && V.masochism === 1000, "点击后 $sadism / $masochism = 1000，实际 " + V.sadism + "/" + V.masochism);
const ylWx = [].slice.call(document.querySelector('[data-pane="yanling"]').querySelectorAll("button")).filter(function (b) { return b.textContent.indexOf("切到「") !== -1; });
assert(ylWx.length === 7, "天气 7 档按钮齐备（原版 weatherTypes 全表：晴 / 少云 / 阴云 / 小雨小雪 / 大雨大雪 / 暴风 / 雷暴），实际 " + ylWx.length);
["少云", "小雨 / 小雪", "暴风"].forEach(function (zh) {
  assert(ylWx.some(function (b) { return b.textContent.indexOf("「" + zh + "」") !== -1; }), "天气按钮含「" + zh + "」");
});
const ylBanish = [].slice.call(document.querySelector('[data-pane="yanling"]').querySelectorAll("button")).filter(function (b) { return b.textContent.indexOf("格威岚 · 放逐 9 天") !== -1; });
assert(ylBanish.length === 1, "「格威岚 · 放逐 9 天」按钮存在（原版 scorned 线语义）");

/* v2.2.8 事件日历页：真实点击开页签 + 注入原版时间戳 → 14 天列表与租金事件 */
V.startDate = new Date(2022, 8, 4, 7).getTime(); V.timeStamp = 0; V.rentday = 3; V.renttime = 2;
ptxt = clickTabSafe("calendar");
assert(ptxt.indexOf("THREW") === -1 && ptxt.indexOf("未来 14 天") !== -1, "日历页渲染 14 天窗口，实际 " + ptxt.slice(0, 80));
const calPane = document.querySelector('[data-pane="calendar"]');
assert(calPane && calPane.querySelectorAll(".mce-row").length >= 16, "日历页行数 >= 16（锁条 + 跳条 + 14 天），实际 " + (calPane ? calPane.querySelectorAll(".mce-row").length : -1));
assert(ptxt.indexOf("租金到期") !== -1, "日历页含「租金到期」（今天周日 / rentday=周二 → 第 2 天）");
/* v2.2.8.1 回归：render() 的 paneRenders 表曾只有七项、缺 calendar —— 页签停在日历、内容被清空后走 render() 会取不到
   渲染函数、日历页留空。这里清空日历 pane 再走真实 render() 通道（open() 内部同样只调它），断言表能重绘；
   不调 open() 以免改变面板开合状态（7g 悬浮球拖动链依赖 openBefore）。 */
calPane.innerHTML = "";
api.refresh();
assert(calPane.querySelectorAll(".mce-row").length >= 16,
  "render() 重绘日历页（paneRenders 表含 calendar，activeTab=calendar），实际 " + calPane.querySelectorAll(".mce-row").length);
const ylOnBtn = [].slice.call(ylPane.querySelectorAll("button")).filter(function (b) { return b.textContent === "开启"; });
assert(ylOnBtn.length === 1, "言灵页「开启」按钮存在");
if (ylOnBtn[0]) { ylOnBtn[0].click(); }
assert(!!V.mbCE_yanling && V.mbCE_yanling.noCross === true, "点击开启 → $mbCE_yanling.noCross=true，实际 " + JSON.stringify(V.mbCE_yanling));
assert(typeof window.isCrossdressing === "function" && window.isCrossdressing() === false, "开启后 window.isCrossdressing() 恒 false（NPC 不再按服装标注性别判异装）");
ylPane = document.querySelector('[data-pane="yanling"]');
const ylOffBtn = [].slice.call(ylPane.querySelectorAll("button")).filter(function (b) { return b.textContent === "关闭（恢复原版判定）"; });
assert(ylOffBtn.length === 1, "开启后按钮翻转为「关闭（恢复原版判定）」（rerender 生效）");
/* 存量净化：写脏值 → 点按钮 → 读回 */
V.crossdressingTrait = 66;
V.backgroundTraits = ["crossdresser"];
const ylPurgeT = [].slice.call(ylPane.querySelectorAll("button")).filter(function (b) { return b.textContent.indexOf("立即清空进度") !== -1; });
assert(ylPurgeT.length === 1, "「立即清空进度 + 移除特质」按钮存在");
if (ylPurgeT[0]) { ylPurgeT[0].click(); }
assert(V.crossdressingTrait === 0 && V.backgroundTraits.indexOf("crossdresser") === -1, "点击后 $crossdressingTrait=0 且 crossdresser 已移除，实际 " + V.crossdressingTrait);
V.schoolrep = { crossdress: 3, herm: 2 };
V.school_crossdress_message = 2;
V.fame = { sex: 500, scrap: 1000 };
const ylPurgeF = [].slice.call(document.querySelector('[data-pane="yanling"]').querySelectorAll("button")).filter(function (b) { return b.textContent.indexOf("全部负面名声") !== -1; });
assert(ylPurgeF.length === 1, "「一键清零：全部负面名声」按钮存在");
if (ylPurgeF[0]) { ylPurgeF[0].click(); }
assert(V.fame.sex === 0 && V.fame.scrap === 1000 && V.schoolrep.crossdress === 0 && V.schoolrep.herm === 0 && V.school_crossdress_message === undefined, "点击后 城镇负面清零、正面 scrap 保持 1000、学校 2 键清零、文案已删");
/* v2.0.3 言灵新增：正面名声一键拉满（2000 clamp）+ 监狱庇护区块（枚举字符串直写，不用数字档位） */
const ylFameMax = [].slice.call(document.querySelector('[data-pane="yanling"]').querySelectorAll("button")).filter(function (b) { return b.textContent === "一键拉满：正面名声"; });
assert(ylFameMax.length === 1, "「一键拉满：正面名声」按钮存在");
if (ylFameMax[0]) { ylFameMax[0].click(); }
assert(V.fame.good === 2000 && V.fame.business === 2000 && V.fame.scrap === 2000 && V.fame.social === 2000 && V.fame.model === 2000,
  "点击后 正面名声 5 项全为 2000（原版 clamp 上限），实际 " + [V.fame.good, V.fame.business, V.fame.scrap, V.fame.social, V.fame.model].join("/"));
V.prison = { protection: "", attention_level: 1, scarred_level: 0 };
const ylPane9 = document.querySelector('[data-pane="yanling"]');
assert(ylPane9.textContent.indexOf("监狱庇护") !== -1, "言灵页含「监狱庇护」区块（⑨），实际 " + ylPane9.textContent.slice(-160));
const ylPris = [].slice.call(ylPane9.querySelectorAll("button")).filter(function (b) { return b.textContent === "疤痕狱友庇护" || b.textContent === "纹身狱友庇护" || b.textContent === "清除庇护"; });
assert(ylPris.length === 3, "监狱庇护三按钮齐备（疤痕 / 纹身 / 清除），实际 " + ylPris.length);
const ylPrisScar = ylPris.filter(function (b) { return b.textContent === "疤痕狱友庇护"; })[0];
if (ylPrisScar) { ylPrisScar.click(); }
assert(V.prison.protection === "scarred", "点击「疤痕狱友庇护」→ $prison.protection = 字符串 \"scarred\"（数字会令原版 is 判定全失效），实际 " + JSON.stringify(V.prison.protection));
const ylPrisClr = [].slice.call(document.querySelector('[data-pane="yanling"]').querySelectorAll("button")).filter(function (b) { return b.textContent === "清除庇护"; })[0];
if (ylPrisClr) { ylPrisClr.click(); }
assert(V.prison.protection === "", "点击「清除庇护」→ 空串（原版 !protection 判定成立 = 无庇护），实际 " + JSON.stringify(V.prison.protection));
delete V.prison;
/* 关闭链：卸载钩子必须把 window.isCrossdressing 还原为原版函数（而不是留一层空包装） */
const ylOff = [].slice.call(document.querySelector('[data-pane="yanling"]').querySelectorAll("button")).filter(function (b) { return b.textContent === "关闭（恢复原版判定）"; });
assert(ylOff.length === 1, "「关闭（恢复原版判定）」按钮存在");
if (ylOff[0]) { ylOff[0].click(); }
assert(window.isCrossdressing === ylOrigCD && window.isCrossdressing() === true, "关闭后 window.isCrossdressing 还原为原版函数且判定恢复 true（不留空包装层）");
/* P4 拆分回归（07i-yanling.js 856 行 → core / actions / page 三段）：重渲染幂等 + 钩子装卸幂等。
   拆分把「策略层 + 动作层 + 渲染层」放进三个段，跨段调用靠同一 IIFE 的函数提升；
   这两组断言守住拆分最容易被拆坏的语义：重复渲染不重复挂载 DOM、重复装卸不叠包装层。 */
const ylApi = setup.mbStageCE;
const ylSnap = function () {
  const p = document.querySelector('[data-pane="yanling"]');
  return { groups: p.querySelectorAll(".mce-group").length, blocks: p.querySelectorAll(".mce-block").length, btns: p.querySelectorAll("button").length };
};
assert(typeof ylApi.renderYanling === "function", "renderYanling 已导出（拆分后渲染层仍在 exports 里）");
ylApi.renderYanling(); ylApi.renderYanling();
const ylS1 = ylSnap();
assert(ylS1.groups === 5 && ylS1.blocks === 15, "言灵页 5 个分组（A~D 原区块 + E 言灵补丁）+ 14 业务区块 + 1 说明块 = 15 个 mce-block，实际 " + ylS1.groups + " 组 / " + ylS1.blocks + " 块");
const ylQuickPane = document.querySelector('[data-pane="yanling"]');
const ylTopGroups = [].slice.call(ylQuickPane.children).filter(function (g) { return g.classList.contains("mce-group"); });
assert(ylTopGroups.length === 5 && ylTopGroups.filter(function (g) { var b = g.querySelector(".mce-group-b"); return b && b.getAttribute("data-collapsed") === "1"; }).length === 5, "言灵页 5 个分组默认收起（点组头展开），实际收起 " + ylTopGroups.filter(function (g) { var b = g.querySelector(".mce-group-b"); return b && b.getAttribute("data-collapsed") === "1"; }).length + " / " + ylTopGroups.length);
assert(ylQuickPane.textContent.includes("言灵补丁（原帖 52 条 + 补遗 3 条）"), "言灵页含 E 组「言灵补丁（原帖 52 条 + 补遗 3 条）」");
assert(ylQuickPane.querySelectorAll(".mce-subtabs .mce-btn").length === 4, "言灵补丁 4 个页内选项卡（贞洁统计 / 身体状态 / 名声 / 角色时间），实际 " + ylQuickPane.querySelectorAll(".mce-subtabs .mce-btn").length);
assert(ylQuickPane.querySelectorAll(".mce-subtabs").length === 1, "页内选项卡容器唯一（外层 .mce-tabs 不被复用）");
assert(ylQuickPane.textContent.includes("格威岚 · 森林商店") && ylQuickPane.textContent.includes("解除今日讲故事限制"), "言灵页含合并后的「格威岚 · 森林商店」大块 + 讲故事按钮（原 ⑬/⑭项圈/⑮ 三块收拢）");
assert(ylQuickPane.textContent.includes("绝望轮回 · 结局与成就") && ylQuickPane.textContent.includes("绝望轮回：补齐七结局 + 成就"), "「绝望轮回 · 结局与成就」独立成块（与格威岚主题拆分）");
assert(ylQuickPane.textContent.includes("▸ 今日对话") && ylQuickPane.textContent.includes("▸ 仪式与委托") && ylQuickPane.textContent.includes("▸ 计数与渴望") && ylQuickPane.textContent.includes("▸ 催眠") && ylQuickPane.textContent.includes("▸ 项圈（破损不可逆）"), "格威岚块内 5 个主题分隔（对话 / 仪式 / 计数 / 催眠 / 项圈）");
assert(ylQuickPane.textContent.includes("无限仪式（冷却清零）") && ylQuickPane.textContent.includes("完成当前委托") && ylQuickPane.textContent.includes("重置催眠 cd") && ylQuickPane.textContent.includes("刷新当天催眠次数") && ylQuickPane.textContent.includes("街机计数设为 7") && ylQuickPane.textContent.includes("标记项圈破损（broken）") && ylQuickPane.textContent.includes("戴上眷属项圈并锁死"), "格威岚块关键按钮齐备（含新增街机计数 / 项圈破损）");
ylApi.renderYanling(); ylApi.renderYanling();
const ylS2 = ylSnap();
assert(JSON.stringify(ylS1) === JSON.stringify(ylS2), "连续重渲染幂等（分组/区块/按钮数不增长），实际 " + JSON.stringify(ylS1) + " vs " + JSON.stringify(ylS2));
/* 结构指纹（2026-11-25 renderYanling 拆分重构的行为契约）：分组标题/副标 + 区块编号/标题 + 按钮数/文案序列哈希。
   拆分只允许把代码搬家（renderYanling → 分组渲染函数），任何标题、按钮文案或 DOM 顺序变化都会改变指纹 → 红。
   期望值 = 拆分前实现的实际输出（在此状态下采集，拆分后必须一字不差）。 */
const ylFingerprint = function () {
  const p = document.querySelector('[data-pane="yanling"]');
  const groups = [].slice.call(p.querySelectorAll(".mce-group-h")).map(function (h) {
    const t = h.querySelector("span");
    const n = h.querySelector(".mce-group-n");
    return (t ? t.textContent : "") + "|" + (n ? n.textContent : "");
  });
  const secs = [].slice.call(p.querySelectorAll(".mce-sec-title")).map(function (h) {
    const n = h.querySelector(".mce-sec-n");
    const t = h.querySelector(".mce-sec-t");
    return (n ? n.textContent : "") + "|" + (t ? t.textContent : "");
  });
  const btns = [].slice.call(p.querySelectorAll("button")).map(function (b) { return b.textContent; });
  return { groups: groups, secs: secs, btnCount: btns.length, btnHash: crypto.createHash("sha1").update(btns.join("\u0001")).digest("hex").slice(0, 12) };
};
ylApi.renderYanling();
const ylFp = ylFingerprint();
console.log("YANLING_FINGERPRINT=" + JSON.stringify(ylFp));
assert(JSON.stringify(ylFp.groups) === JSON.stringify([
  "A · 着装与名声|异装判定 / 性癖特质 / 负面名声 / 枝叶变装",
  "B · 身体与数值|衣物湿度与耐久 / 体液与精神 / 快补数值 / 天气",
  "C · 角色状态|放逐 / 监狱 / 格威岚 / 绝望轮回",
  "D · 剧情与系统|艾弗里办公室补开 / 作弊模式（无副作用）",
  "E · 言灵补丁（原帖 52 条 + 补遗 3 条）|55 条 · 4 类选项卡"
]), "言灵页分组标题+副标指纹与拆分前一致，实际 " + JSON.stringify(ylFp.groups));
assert(JSON.stringify(ylFp.secs) === JSON.stringify([
  "①|无视着装性别", "②|异装癖压制", "③|负面名声清零", "⑩|枝叶变装",
  "④|身体与衣物", "⑤|精神与体液", "⑥|数值快补", "⑦|天气",
  "⑧|角色放逐", "⑨|监狱庇护", "⑬|格威岚 · 森林商店", "⑭|绝望轮回 · 结局与成就",
  "⑪|艾弗里办公室（补）", "⑫|作弊模式", "|"
]), "言灵页业务区块编号+标题指纹与拆分前一致，实际 " + JSON.stringify(ylFp.secs));
assert(ylFp.btnCount === 94 && ylFp.btnHash === "a99443c7216c", "言灵页按钮数+文案哈希与拆分前一致（v2.2.7 改两条文案；v2.3.3 天气 4 档→7 档 +3 钮；2026-12-07 ⑥ 补 4 个原帖按钮 +4；二轮补招财/喷雾 +4；三轮补喷雾补满/催眠特质/神殿誓言 +3；四轮补连续高潮/孤儿院希望/叛逆 +3）, 实际 " + ylFp.btnCount + " / " + ylFp.btnHash);
V.mbCE_yanling = { noCross: true, noTrait: false };
ylApi.yanlingInstall();
const ylHookRef = window.isCrossdressing;
assert(typeof ylHookRef === "function" && ylHookRef() === false, "install 后 window.isCrossdressing 恒 false（拆分后钩子仍在策略段）");
ylApi.yanlingInstall();
assert(window.isCrossdressing === ylHookRef, "重复 install 不叠包装层（仍是同一函数引用）");
ylApi.yanlingUninstall();
assert(window.isCrossdressing === ylOrigCD, "uninstall 还原原版函数引用（不残留包装层）");
ylApi.yanlingUninstall();
assert(window.isCrossdressing === ylOrigCD, "重复 uninstall 幂等（原版函数引用不变）");
V.mbCE_yanling.noCross = false; V.mbCE_yanling.noTrait = false;
/* ---------- 7d-bis. v2.1.16 言灵新增：艾弗里办公室补开（玩家给的 SugarCube setter 片段落地为按钮）+ 作弊模式（v2.1.18 起无副作用开启） ----------
   玩家原始片段：[[开启艾弗里办公室·补|$passage][$averySeen = ($averySeen ? $averySeen : new Array()).concat(String.fromCharCode(111,102,102,105,99,101))]]
   等价语义 = 原版 791859 <<set $averySeen.pushUnique("office")>>；本页按钮在此基础上加去重 + 留痕 + 撤销。
   作弊侧：原版 325166-325170（$cheatsEnabled 与 $feats.locked 在设置页退出时同步，325048 注释「disables all feats」）。 */
delete V.averySeen;
const ylFindBtn = function (txt) {
  return [].slice.call(document.querySelector('[data-pane="yanling"]').querySelectorAll("button")).filter(function (b) { return b.textContent === txt; });
};
assert(document.querySelector('[data-pane="yanling"]').textContent.indexOf("艾弗里办公室") !== -1 && document.querySelector('[data-pane="yanling"]').textContent.indexOf("作弊模式") !== -1,
  "言灵页含新增「艾弗里办公室」「作弊模式」两区");
const ylAveryOn = ylFindBtn("补上「办公室」标记");
assert(ylAveryOn.length === 1, "「补上「办公室」标记」按钮存在，实际 " + ylAveryOn.length);
if (ylAveryOn[0]) { ylAveryOn[0].click(); }
assert(Array.isArray(V.averySeen) && V.averySeen.indexOf("office") !== -1, "点击后 $averySeen 含 office（原版 791859 同值），实际 " + JSON.stringify(V.averySeen));
assert(!!V.mbCE_wrote["yanling:avery_office"] && V.mbCE_wrote["yanling:avery_office"].before.averySeen === undefined,
  "留痕记录改前原态（$averySeen 原本不存在 → 撤销会 delete 而不是写空数组）");
if (ylAveryOn[0]) { ylAveryOn[0].click(); }
assert(V.averySeen.filter(function (x) { return x === "office"; }).length === 1, "重复点击只保留一个 office（pushUnique 语义，不是 concat 累积）");
const ylAveryOff = ylFindBtn("撤销：移除「办公室」标记");
assert(ylAveryOff.length === 1, "「撤销：移除「办公室」标记」按钮存在（写入支持回退）");
if (ylAveryOff[0]) { ylAveryOff[0].click(); }
assert(V.averySeen === undefined, "撤销后 $averySeen 还原为「键不存在」，实际 " + JSON.stringify(V.averySeen));
V.cheatsEnabled = false; V.feats = { locked: false };
delete V.mbCE_cheatGuard;
/* 原版门控复刻：earnFeat 首行在 cheatsEnabled 为真时直接 return（原版 17711597），用来验豁免是否真的生效 */
window.earnFeat = function () { return V.cheatsEnabled === true ? "blocked" : "ok"; };
const ylEv = {};
global.$ = function () {
  return {
    on: function (ns, fn) { ylEv[ns] = fn; return this; },
    off: function (ns) { delete ylEv[ns]; return this; }
  };
};
const ylCheatOn = ylFindBtn("开启作弊（无副作用）");
assert(ylCheatOn.length === 1, "「开启作弊（无副作用）」按钮存在，实际 " + ylCheatOn.length);
if (ylCheatOn[0]) { ylCheatOn[0].click(); }
assert(V.cheatsEnabled === true && !!V.feats && V.feats.locked === false, "点击后 $cheatsEnabled=true 且 $feats.locked 不被写 true（无副作用），实际 " + V.cheatsEnabled + "/" + (V.feats && V.feats.locked));
assert(V.mbCE_cheatGuard === true, "豁免标记 $mbCE_cheatGuard=true 已落档（读档后可重装）");
assert(window.earnFeat() === "ok", "作弊开启时 earnFeat 照常结算（原版会因 cheatsEnabled 直接 return），实际 " + window.earnFeat());
assert(typeof ylEv[":passageend.mceCheatGuard"] === "function", "换页钩子已安装");
V.feats.locked = true; ylEv[":passageend.mceCheatGuard"]();
assert(V.feats.locked === false, "换页兜底把原版三处会写回的 locked=true 复原，实际 " + V.feats.locked);
const ylCheatOff = ylFindBtn("关闭作弊模式");
assert(ylCheatOff.length === 1, "「关闭作弊模式」按钮存在（可回退）");
if (ylCheatOff[0]) { ylCheatOff[0].click(); }
assert(V.cheatsEnabled === false && V.feats.locked === false && V.mbCE_cheatGuard === undefined,
  "撤销后 $cheatsEnabled / $feats.locked / 豁免标记均回到点击前，实际 " + V.cheatsEnabled + "/" + V.feats.locked + "/" + V.mbCE_cheatGuard);
assert(typeof ylEv[":passageend.mceCheatGuard"] === "undefined", "关闭后换页钩子已摘除");
V.cheatsEnabled = true;
assert(window.earnFeat() === "blocked", "关闭豁免后包装空转，不干扰原版门控，实际 " + window.earnFeat());
delete window.earnFeat; delete global.$; V.cheatsEnabled = false;
/* 分支：$averySeen 结构异常（不是数组）时拒绝写入，不硬改存档 */
V.averySeen = "corrupt";
const ylAveryBad = ylApi.yanlingAveryOffice();
assert(!!ylAveryBad && ylAveryBad.ok === false && String(ylAveryBad.msg).indexOf("不是数组") !== -1, "非数组的 $averySeen 被拒绝写入，实际 " + JSON.stringify(ylAveryBad));
delete V.averySeen; delete V.cheatsEnabled; delete V.feats;
delete V.mbCE_wrote["yanling:avery_office"]; delete V.mbCE_wrote["yanling:cheat_on"];
/* ---------- 7e. v2.0.3 P1 言灵页分支穷举（07i：缺对象/缺键/容器类型/缺原版函数 的早退分支） ---------- */
const ylBackup = {
  worn: V.worn, feats: V.feats, farm: V.farm, fertiliser: V.fertiliser,
  milk_max: V.milk_max, milk_volume: V.milk_volume, robinmoney: V.robinmoney,
  control: V.control, hallucinogen: V.hallucinogen, semen_volume: V.semen_volume, semen_amount: V.semen_amount,
  NPCName: V.NPCName, NPCNameList: V.NPCNameList, backgroundTraits: V.backgroundTraits
};
const ylpane = function () { return document.querySelector('[data-pane="yanling"]'); };
const ylbtn = function (label) {
  return [].slice.call(ylpane().querySelectorAll("button")).filter(function (b) { return b.textContent === label; })[0];
};
const ylclick = function (label) {
  const b = ylbtn(label);
  if (b) { b.click(); return true; }
  return false;
};
/* ① 监狱对象缺失（上方已 delete V.prison）→ 走「无监狱对象」早退且不硬建 $prison */
assert(ylclick("疤痕狱友庇护"), "监狱庇护按钮存在（prison 缺失场景）");
assert(V.prison === undefined, "prison 缺失时点庇护不硬建 $prison 垃圾对象，实际 " + JSON.stringify(V.prison));
/* ② 背景特质为 Set 容器 → 走 arr.delete 分支（07i:145-147），其它项保留 */
V.backgroundTraits = new Set(["crossdresser", "other"]);
V.crossdressingTrait = 88;
assert(ylclick("立即清空进度 + 移除特质"), "清空进度按钮存在（Set 容器）");
assert(V.crossdressingTrait === 0 && V.backgroundTraits.size === 1 && !V.backgroundTraits.has("crossdresser"), "Set 容器走 delete 分支且其它项保留，实际 size=" + V.backgroundTraits.size);
/* ③ 衣物加固：V.worn 缺失早退 → 有 worn 时无 integrity_max 回落「当前 +1000」、naked 槽跳过、有上限写满 */
delete V.worn;
ylclick("衣物加固（耐久回满）");
assert(V.worn === undefined, "V.worn 缺失时不硬建 $worn 对象");
V.worn = {
  upper: { name: "sweater", integrity: 50 },
  lower: { name: "naked", integrity: 1 },
  under_upper: null,
  under_lower: { name: "panties", integrity: 100, integrity_max: 300 }
};
ylclick("衣物加固（耐久回满）");
assert(V.worn.upper.integrity === 1050 && V.worn.lower.integrity === 1 && V.worn.under_lower.integrity === 300,
  "加固：无上限→+1000（1050）、naked 跳过、有上限→300，实际 " + [V.worn.upper.integrity, V.worn.lower.integrity, V.worn.under_lower.integrity].join("/"));
/* ④ 精液缺键早退 → 补齐后按同序写（amount 补到原 volume，volume +1000） */
delete V.semen_volume; delete V.semen_amount;
ylclick("精液补满");
assert(V.semen_volume === undefined && V.semen_amount === undefined, "缺键时不硬建 semen 键");
V.semen_max = 3000; V.semen_volume = 90; V.semen_amount = 30;
ylclick("精液补满");
assert(V.semen_volume === 3000 && V.semen_amount === 3000, "精液补满 容量/当前量都到 semen_max（3000/3000），实际 " + V.semen_volume + "/" + V.semen_amount);
/* ⑤ 精神：control/hallucinogen 缺失时 SetNum 返回 false（不建垃圾键）→ 补齐后写 1000/0 */
delete V.control; delete V.hallucinogen;
ylclick("精神恢复（控制拉满 + 幻觉清零）");
assert(V.control === undefined && V.hallucinogen === undefined, "缺键时不建 $control/$hallucinogen 垃圾键");
V.control = 0; V.hallucinogen = 500;
ylclick("精神恢复（控制拉满 + 幻觉清零）");
assert(V.control === 1000 && V.hallucinogen === 0, "精神恢复写 1000/0，实际 " + V.control + "/" + V.hallucinogen);
/* ⑥ 成就：$feats 缺失早退 → locked true→false */
delete V.feats;
ylclick("解除成就限制");
assert(V.feats === undefined, "缺 $feats 时不硬建对象");
V.feats = { locked: true };
ylclick("解除成就限制");
assert(V.feats.locked === false, "解除成就限制 locked true→false，实际 " + V.feats.locked);
/* ⑦ 农田：$farm / $fertiliser 均缺时空转 → 补齐后 clearing→0、堆肥 +5 */
delete V.farm; delete V.fertiliser;
ylclick("清理农田 + 补 5 袋堆肥");
assert(V.farm === undefined && V.fertiliser === undefined, "缺 farm/fertiliser 时空转不建键");
V.farm = { clearing: 3 }; V.fertiliser = { current: 2 };
ylclick("清理农田 + 补 5 袋堆肥");
assert(V.farm.clearing === 0 && V.fertiliser.current === 7, "农田 clearing→0 / 堆肥 2→7，实际 " + V.farm.clearing + "/" + V.fertiliser.current);
/* ⑧ 奶量缺键早退 → 写 5000/10000 */
delete V.milk_max; delete V.milk_volume;
ylclick("奶量补满（上限 6000）");
assert(V.milk_max === undefined && V.milk_volume === undefined, "缺奶量键时不硬建");
V.milk_max = 3000; V.milk_volume = 30; V.milk_amount = 0;
ylclick("奶量补满（上限 6000）");
assert(V.milk_volume === 6000 && V.milk_max === 6000 && V.milk_amount === 6000, "奶量档位与容量/当前量都 6000，实际 " + V.milk_volume + "/" + V.milk_max + "/" + V.milk_amount);
/* ⑨ 罗宾存款：非 number 早退 → 数值清零 */
V.robinmoney = "abc";
ylclick("罗宾存款清零");
assert(V.robinmoney === "abc", "非数值 robinmoney 不被改写");
V.robinmoney = 300;
ylclick("罗宾存款清零");
assert(V.robinmoney === 0, "robinmoney 300→0");
/* ⑩ 种子：window.unlockAllSeeds 缺失早退 → 提供后调用 */
delete window.unlockAllSeeds;
ylclick("集齐所有种子");
assert(typeof window.unlockAllSeeds !== "function", "缺 unlockAllSeeds 时不崩");
let seedsCalled = 0;
window.unlockAllSeeds = function () { seedsCalled++; };
ylclick("集齐所有种子");
assert(seedsCalled === 1, "提供 unlockAllSeeds 后点一次调用一次，实际 " + seedsCalled);
delete window.unlockAllSeeds;
/* ⑪ 天气：window.setWeather 缺失早退 → 提供后按类型调用 */
delete window.setWeather;
ylclick("切到「晴」");
assert(window.setWeather === undefined, "缺 setWeather 时不崩且不建函数");
window.setWeather = function (t) { window.__wtype = t; };
ylclick("切到「雷暴」");
assert(window.__wtype === "thunderstorm", "有 setWeather 时按类型调用，实际 " + window.__wtype);
/* ⑫ 角色槽位缺失 → 三条动作全部早退不建键 */
delete V.NPCNameList;
ylclick("格威岚 · 放逐 9 天");
ylclick("凯拉尔 · 送进监狱");
ylclick("惠特尼 · 关进地牢");
assert(V.NPCNameList === undefined, "NPCNameList 缺失时三动作均早退不建键");
/* ⑬ 槽位存在但 init=0 早退 → init=1 后写 state */
V.NPCNameList = ["Gwylan", "Kylar", "Whitney"];
V.NPCName = [{ init: 0, state: "" }, { init: 0, state: "" }, { init: 0, state: "" }];
ylclick("凯拉尔 · 送进监狱");
assert(V.NPCName[1].state === "", "init=0 时不改 state");
V.NPCName[1].init = 1; V.NPCName[2].init = 1;
ylclick("凯拉尔 · 送进监狱");
assert(V.NPCName[1].state === "prison", "凯拉尔 init=1 后 state=prison，实际 " + V.NPCName[1].state);
ylclick("惠特尼 · 关进地牢");
assert(V.NPCName[2].state === "dungeon", "惠特尼 state=dungeon，实际 " + V.NPCName[2].state);
/* ⑭ 格威岚放逐：无 DateTime/Time 时时间戳不可算早退 → 补齐后写 scorned + 9 天 + 进度锁 */
delete window.DateTime; delete global.Time;
V.NPCName[0].init = 1;
ylclick("格威岚 · 放逐 9 天");
assert(V.NPCName[0].state === "", "无 DateTime 时放逐早退不改 state，实际 " + V.NPCName[0].state);
window.DateTime = function (d) {
  this.timeStamp = (d && typeof d.timeStamp === "number") ? d.timeStamp : 0;
  this.addDays = function (n) { this.timeStamp += n * 86400; return this; };
};
global.Time = { date: { timeStamp: 0 } };
ylclick("格威岚 · 放逐 9 天");
assert(V.NPCName[0].state === "scorned" && V.gwylan.timer.scorned === 777600 && V.daily.gwylan.preventProgress === true,
  "放逐写 scorned / +9 天 / 进度锁，实际 " + JSON.stringify(V.gwylan));
ylclick("格威岚 · 立即召回");
assert(V.NPCName[0].state === "active" && V.gwylan.timer.scorned === undefined && V.daily.gwylan.preventProgress === false, "召回清 timer 且解锁进度");
/* ⑮ 页尾「说明与边界」折叠块两方向切换 */
const ylInfoBlock = [].slice.call(ylpane().querySelectorAll(".mce-block")).filter(function (sb) { return sb.textContent.indexOf("说明与边界") !== -1; })[0];
const ylFold = ylInfoBlock ? ylInfoBlock.querySelector(".mce-fold") : null;
assert(!!ylFold, "页尾「说明与边界」折叠摘要存在");
if (ylFold) {
  assert(ylFold.getAttribute("role") === "button" && ylFold.getAttribute("tabindex") === "0" && ylFold.getAttribute("aria-expanded") === "false",
    "折叠摘要具备 role=button / tabindex=0 / aria-expanded=false，实际 " + [ylFold.getAttribute("role"), ylFold.getAttribute("tabindex"), ylFold.getAttribute("aria-expanded")].join("/"));
  ylFold.click();
  const ylFoldBody = ylInfoBlock.querySelector(".mce-foldbox");
  assert(!!ylFoldBody && ylFoldBody.getAttribute("data-open") === "1", "点折叠摘要 → body data-open=1，实际 " + (ylFoldBody ? ylFoldBody.getAttribute("data-open") : "无"));
  assert(ylFold.getAttribute("aria-expanded") === "true", "展开后 aria-expanded=true，实际 " + ylFold.getAttribute("aria-expanded"));
  const kev = document.createEvent("Event");
  kev.initEvent("keydown", true, true);
  kev.key = "Enter";
  ylFold.dispatchEvent(kev);
  assert(ylFoldBody.getAttribute("data-open") === "0" && ylFold.getAttribute("aria-expanded") === "false",
    "Enter 收起 → data-open=0 / aria-expanded=false，实际 " + ylFoldBody.getAttribute("data-open") + "/" + ylFold.getAttribute("aria-expanded"));
}
/* 复位：恢复本轮临时改动的存档键，避免影响后续用例 */
Object.keys(ylBackup).forEach(function (k) {
  if (ylBackup[k] === undefined) { delete V[k]; } else { V[k] = ylBackup[k]; }
});
delete window.DateTime;
if (global.Time === global.Time) { try { delete global.Time; } catch (eT) {} }
delete V.gwylan;
if (V.mbCE_yanling) { V.mbCE_yanling.noCross = false; V.mbCE_yanling.noTrait = false; }
/* v1.9.12 全局页新区：世界腐化（原版 World Corruption）数值调整 */
const wcTxt = globalPane.textContent;
assert(wcTxt.indexOf("世界腐化") !== -1 && wcTxt.indexOf("world_corruption_hard") !== -1 && wcTxt.indexOf("world_corruption_soft") !== -1,
  "全局页含「世界腐化」区（硬/软腐化两行），实际 " + wcTxt.slice(0, 200));
assert(wcTxt.indexOf("当前 2") !== -1 && wcTxt.indexOf("当前 0") !== -1, "世界腐化行显示原版初始值（hard=2 / soft=0），实际 " + wcTxt.slice(0, 200));
/* v1.9.15 全局页新区：数值固定（防游戏机制改动，07f-lock.js） */
const lockTxtSm = globalPane.textContent;
assert(lockTxtSm.indexOf("数值固定") !== -1 && lockTxtSm.indexOf("maplebirch.transformation.raven.build") !== -1 && lockTxtSm.indexOf("fallenangel") !== -1,
  "全局页含「数值固定」区（渡鸦/堕天使等预设行），实际 " + lockTxtSm.slice(-500));
const lockRowsSm = [].slice.call(globalPane.querySelectorAll('.mce-row[data-lockpath]'));
assert(lockRowsSm.length === api.MB_CE_LOCK_PRESETS.length, "数值固定预设行渲染 " + api.MB_CE_LOCK_PRESETS.length + " 项, 实际 " + lockRowsSm.length);
assert(lockTxtSm.indexOf("自由添加") !== -1, "数值固定区含自由添加 varPath 输入行");
delete V.mbCE_lock;
/* v2.0.9 全局页 ⑧ 区块：原版档案 · 收藏 · 头衔（需求②③④：犯罪不留案底 / 古董只收集+成就 / 雷米疤面）
   直测区块渲染函数本体（不经 api.refresh，避免节流重建导致断言作用在旧 pane 上） */
function vcGroup(scope, title) {
  const list = [].slice.call(scope.querySelectorAll(".mce-group"));
  for (let i = 0; i < list.length; i++) {
    const h = list[i].querySelector(".mce-group-h");
    if (h && (h.textContent || "").indexOf(title) !== -1) { return list[i]; }
  }
  return scope;
}
function vcBtn(scope, txt, groupTitle) {
  const root = groupTitle ? vcGroup(scope, groupTitle) : scope;
  const list = [].slice.call(root.querySelectorAll("button"));
  for (let i = 0; i < list.length; i++) {
    const t = list[i].textContent || "";
    if (groupTitle ? t === txt : t.indexOf(txt) !== -1) { return list[i]; }
  }
  return null;
}
function vcRender() {
  const pane = document.createElement("div");
  document.body.appendChild(pane);
  api.mbCERenderVanillaExt(pane);
  return pane;
}
const vcBk = { crime: V.crime, ma: V.museumAntiques, feats: V.feats, npc: V.NPCName, fate: V.avery_fate, wrote: V.mbCE_wrote, list: global.setup.NPCNameList };
V.crime = { events: { assault: [{ type: "assault", severity: 1, date: 1 }] } };
["assault", "thievery", "trespassing"].forEach(function (t) {
  V.crime[t] = { current: 3, history: 40, daily: 1, count: 1, countHistory: 2 };
});
let vcPane = vcRender();
assert(vcPane.textContent.indexOf("原版档案 · 收藏 · 头衔") !== -1 && vcPane.textContent.indexOf("犯罪档案") !== -1
  && vcPane.textContent.indexOf("博物馆收藏") !== -1 && vcPane.textContent.indexOf("NPC 头衔") !== -1,
  "⑧ 区块三组齐全（犯罪档案 / 博物馆收藏 / NPC 头衔）");
assert(vcPane.textContent.indexOf("现存罪值合计 9") !== -1 && vcPane.textContent.indexOf("案底合计 120") !== -1,
  "⑧ 犯罪组回读当前值（现存 9 / 案底 120 / 案底次数 6 / 事件 1 条）");
const bCrime = vcBtn(vcPane, "一键清空全部犯罪记录");
assert(!!bCrime, "⑧ 犯罪档案组含「一键清空全部犯罪记录（含案底）」按钮");
bCrime.click();
assert(V.crime.assault.current === 0 && V.crime.assault.history === 0 && V.crime.assault.countHistory === 0
  && Object.keys(V.crime.events).length === 0,
  "点「一键清空」→ current / history / countHistory / 事件日志全归零（只剩原版能清的，等于没清），实际 history=" + V.crime.assault.history);
assert(!!(V.mbCE_wrote && V.mbCE_wrote["vcore:crime"]), "⑧ 犯罪清空写入 vcore:crime 留痕（回退中心可见）");
const uCrime = vcBtn(vcPane, "回退", "犯罪档案");
assert(!!uCrime, "⑧ 清空后组内出现「回退」按钮（有留痕才显示）");
uCrime.click();
assert(V.crime.assault.history === 40 && V.crime.assault.countHistory === 2 && !V.mbCE_wrote["vcore:crime"],
  "点「回退」→ 案底还原 40 / 2 并删除留痕");
vcPane.remove();

V.museumAntiques = { antiques: { a1: "notFound", a2: "notFound" }, paintings: { p1: "notFound" }, museumCount: 0 };
V.feats = { currentSave: {} };
vcPane = vcRender();
assert(vcPane.textContent.indexOf("古董待上交") !== -1 && vcPane.textContent.indexOf("画作待上交") !== -1,
  "⑧ 博物馆收藏按「待上交 / 已上交」两种状态分别命名，不用含糊的「已发现」");
const bAnt = vcBtn(vcPane, "一键收齐古董");
assert(!!bAnt, "⑧ 博物馆收藏组含「一键收齐古董（只收集，不上交）」按钮");
bAnt.click();
assert(V.museumAntiques.antiques.a1 === "found" && V.museumAntiques.paintings.p1 === "found",
  "点「一键收齐」→ 古董与画作全写 found（已发现未上交）");
assert(V.museumAntiques.museumCount === 0, "⑧ 不上交：museumCount 保持 0（不占柜位、不结算奖金），实际 " + V.museumAntiques.museumCount);
assert(V.feats.currentSave["It Belongs in a Museum"] !== undefined, "⑧ 成就「It Belongs in a Museum」直写解锁（绕开 earnFeat 的 cheatsEnabled 门控）");
assert(!!V.mbCE_wrote["vcore:antique"], "⑧ 古董写入 vcore:antique 留痕");
const uAnt = vcBtn(vcPane, "回退", "博物馆收藏");
assert(!!uAnt, "⑧ 收藏组出现「回退」按钮");
uAnt.click();
assert(V.museumAntiques.antiques.a1 === "notFound" && V.feats.currentSave["It Belongs in a Museum"] === undefined,
  "点「回退」→ 古董状态机与本次解锁的成就一并还原");
vcPane.remove();

V.NPCName = [{ nam: "Avery", title: "high elk" }, { nam: "Harper", title: "high elk" }, { nam: "Remy", title: "high elk" }];
global.setup.NPCNameList = ["Avery", "Harper", "Remy"];
V.avery_fate = "ascended";
vcPane = vcRender();
const bTitle = vcBtn(vcPane, "雷米头衔");
assert(!!bTitle, "⑧ NPC 头衔组含「雷米头衔 → 疤面」按钮");
bTitle.click();
assert(V.NPCName[2].title === "scarred", "点「雷米头衔 → 疤面」→ Remy.title = scarred（飞升线也拿到）");
assert(V.NPCName[1].title === "silver fox" && V.NPCName[0].title === "crimson hound",
  "⑧ 飞升线同步补 Harper=silver fox / Avery=crimson hound（让原版幂等守卫不成立，防覆盖回 high elk）");
assert(!!V.mbCE_wrote["vcore:title"], "⑧ 头衔写入 vcore:title 留痕");
const uTitle = vcBtn(vcPane, "回退", "NPC 头衔");
assert(!!uTitle, "⑧ 头衔组出现「回退」按钮");
uTitle.click();
assert(V.NPCName[2].title === "high elk" && V.NPCName[1].title === "high elk", "点「回退」→ Remy / Harper 头衔还原");

/* v2.3.3 ⑧-4 一键解锁全部成就：按 setup.feats 全集直写 + 回退只删新增 */
const vcFeatsBk = V.feats;
global.setup.feats = { "Feat A": { title: "Feat A" }, "Feat B": { title: "Feat B" } };
V.feats = { currentSave: { "Feat A": new Date(2020, 0, 1) } };
vcPane = vcRender();
const bFeats = vcBtn(vcPane, "一键解锁全部成就");
assert(!!bFeats, "⑧-4 成就组含「一键解锁全部成就」按钮");
bFeats.click();
assert(V.feats.currentSave["Feat B"] !== undefined && !!V.mbCE_wrote["vcore:feats"], "点「一键解锁全部成就」→ 缺的成就写入 + vcore:feats 留痕");
assert(/本档已解锁 2 \/ 2/.test(vcPane.textContent), "点后局部刷新：本档已解锁 2 / 2");
const uFeats = vcBtn(vcPane, "回退", "成就");
assert(!!uFeats, "⑧-4 成就组出现「回退」按钮");
uFeats.click();
assert(V.feats.currentSave["Feat B"] === undefined && V.feats.currentSave["Feat A"] !== undefined, "点「回退」→ 只删本次新增的成就");
vcPane.remove();
global.setup.feats = {};
if (vcFeatsBk === undefined) { delete V.feats; } else { V.feats = vcFeatsBk; }

/* 收尾还原（避免污染后续用例） */
if (vcBk.crime === undefined) { delete V.crime; } else { V.crime = vcBk.crime; }
if (vcBk.ma === undefined) { delete V.museumAntiques; } else { V.museumAntiques = vcBk.ma; }
if (vcBk.feats === undefined) { delete V.feats; } else { V.feats = vcBk.feats; }
if (vcBk.npc === undefined) { delete V.NPCName; } else { V.NPCName = vcBk.npc; }
if (vcBk.fate === undefined) { delete V.avery_fate; } else { V.avery_fate = vcBk.fate; }
if (vcBk.wrote === undefined) { delete V.mbCE_wrote; } else { V.mbCE_wrote = vcBk.wrote; }
global.setup.NPCNameList = vcBk.list;
/* v1.8.8 三个新适配器：注入探测 mock 后 Mod作弊 页出现 */
window.DolOptimization = {};
window.MirrorHypnoVariableRefresh = function () {};
V.WraithsReflection = 1;
V.mbCE_wrote = {};
api.renderModCheats();
const modsTxt2 = document.querySelector('[data-pane="mods"]').textContent;
assert(modsTxt2.indexOf("Dol-Optimization") !== -1 && modsTxt2.indexOf("幽灵的倒影") !== -1 && modsTxt2.indexOf("图书馆扩展") !== -1, "Mod作弊 页渲染三新适配器，实际 " + modsTxt2.slice(0, 300));
assert(modsTxt2.indexOf("DoLSims") === -1 && modsTxt2.indexOf("模拟人生") === -1, "Mod作弊 页不露出旧扩展原名，实际 " + modsTxt2.slice(0, 300));
/* ---------- 7f. v2.0.3 P2 适配器门控分支（04a-10 more-farm / 04a-13 fertility 的 detect 逐键短路） ---------- */
const mfFarmBackup = V.farm;
const mfFarmKeys = ["compost", "cultivator", "seeder", "harvester", "laboratory", "cold_store", "farmhouse", "tank", "basement", "construction_machinery", "field_greenhouse", "farmer_can_hire"];
const mfTopKeys = ["flowers_stored", "phials_stored", "fertiliser_stored", "compost_timer", "farmerSellTimer"];
const modsPaneTxt = function () { return document.querySelector('[data-pane="mods"]').textContent; };
V.farm = {};
api.renderModCheats();
assert(modsPaneTxt().indexOf("更多农场升级") === -1, "V.farm 空对象 → more-farm detect 为假、不渲染该适配器");
mfFarmKeys.forEach(function (k) {
  V.farm = {}; V.farm[k] = 1;
  api.renderModCheats();
  assert(modsPaneTxt().indexOf("更多农场升级") !== -1, "农场设施键逐个命中（" + k + "）→ more-farm 适配器渲染");
});
mfTopKeys.forEach(function (k) {
  V.farm = {}; V[k] = 1;
  api.renderModCheats();
  assert(modsPaneTxt().indexOf("更多农场升级") !== -1, "顶层资源键逐个命中（" + k + "）→ more-farm 适配器渲染");
  delete V[k];
});
/* 04a-13 fertility-expansion：window API 判定 + V.eden 兜底（v2.1.20 删除 modDataValueZipList 死分支，
   该列表是 LocalLoader 内置插件表，玩家 IDB 装载的 mod 不在其中、恒 false） */
const fertileDetect = function (apiObj, edenObj) {
  const hadCD = Object.prototype.hasOwnProperty.call(window, "EdenChildData");
  const hadCE = Object.prototype.hasOwnProperty.call(window, "EdenCheats");
  if (apiObj === undefined) { delete window.EdenChildData; delete window.EdenCheats; }
  else if (apiObj === "CD") { window.EdenChildData = { entries: function () { return []; } }; delete window.EdenCheats; }
  else if (apiObj === "CE") { window.EdenCheats = { available: function () { return true; } }; delete window.EdenChildData; }
  V.eden = edenObj;
  api.renderModCheats();
  const hit = modsPaneTxt().indexOf("FertilityExpansion") !== -1;
  if (!hadCD) { delete window.EdenChildData; } if (!hadCE) { delete window.EdenCheats; }
  return hit;
};
assert(fertileDetect("CD", undefined), "window.EdenChildData 挂载 → fertility 适配器渲染（无需 V.eden）");
assert(fertileDetect("CE", undefined), "window.EdenCheats 挂载 → fertility 适配器渲染");
assert(fertileDetect(undefined, {}), "无 API + V.eden 存在 → 兜底命中");
assert(fertileDetect(undefined, undefined) === false, "无 API 且无 V.eden → detect 为假");
delete V.eden;
V.farm = mfFarmBackup;
api.renderModCheats();
/* ---------- 7g. v2.0.3 P3 悬浮球拖动链（09-exports.js:106-165 pointerdown/move/up + rAF + 位置持久化） ---------- */
const tgBtn = document.getElementById("mce-toggle");
tgBtn.dataset.mceLocked = "0";
const tgEv = function (type, x, y) {
  const e = new window.MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y });
  try { Object.defineProperty(e, "pointerId", { value: 1, configurable: true }); } catch (e2) {}
  return e;
};
const openBefore = document.querySelector("#mce-root").classList.contains("mce-open");
tgBtn.dispatchEvent(tgEv("pointermove", 200, 200));   /* 未按下 → drag.on false 早退 */
tgBtn.dispatchEvent(tgEv("pointerup", 200, 200));     /* 未按下 → tgDragEnd 早退 */
tgBtn.dispatchEvent(tgEv("pointerdown", 100, 100));
tgBtn.dispatchEvent(tgEv("pointermove", 102, 102));   /* 位移 <3px → 早退，不置 moved */
tgBtn.dispatchEvent(tgEv("pointermove", 300, 320));   /* 位移足够 → moved + 位置计算 */
tgBtn.dispatchEvent(tgEv("pointerup", 300, 320));
assert(localStorage.getItem("mbCE_toggle_pos_v1") !== null, "拖动结束把位置写回 localStorage");
let tgPos = {};
try { tgPos = JSON.parse(localStorage.getItem("mbCE_toggle_pos_v1") || "{}"); } catch (e) { tgPos = {}; }
assert(typeof tgPos.left === "number" && typeof tgPos.top === "number" && tgPos.left !== 12,
  "拖动后位置坐标已更新（原 12 → 现 " + tgPos.left + "），实际 " + JSON.stringify(tgPos));
assert(tgBtn.style.left !== "12px" && tgBtn.style.right === "auto", "拖动后悬浮球 style.left 同步更新，实际 " + tgBtn.style.left);
tgBtn.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));  /* 拖动后的首次 click 被吞掉 */
assert(document.querySelector("#mce-root").classList.contains("mce-open") === openBefore,
  "拖动后的首击被吞（不误开关面板），open 状态保持 " + openBefore);
tgBtn.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));  /* 第二次 click 正常开关 */
/* 拖动锁：锁住后 pointerdown 不再进入拖动（107 早退） */
tgBtn.dataset.mceLocked = "1";
tgBtn.dispatchEvent(tgEv("pointerdown", 500, 500));
tgBtn.dispatchEvent(tgEv("pointermove", 800, 800));
tgBtn.dispatchEvent(tgEv("pointerup", 800, 800));
tgPos = JSON.parse(localStorage.getItem("mbCE_toggle_pos_v1") || "{}");
assert(typeof tgPos.left === "number" && tgPos.left < 800, "拖动锁=1 时 pointer 拖拽不生效（位置未被拖到 800），实际 " + JSON.stringify(tgPos));
tgBtn.dataset.mceLocked = "0";
/* ---------- 7h. v2.0.3 P3 render() 早退三分支（09-exports.js:4-19） ---------- */
const statusTxt = function () {
  const s = document.querySelector(".mce-status");
  return s ? s.textContent : "";
};
assert(statusTxt().indexOf("就绪") !== -1, "正常态 render 状态栏为「就绪：N 个角色」，实际 " + statusTxt());
const mbBackup = window.maplebirch;
/* 注意：resolveMB() 有模块级 MB 缓存（首次解析后不再读 window），所以要动 MB 指向对象的 npc 字段，而不是整个 window.maplebirch */
const npcReal = window.maplebirch.npc;
window.maplebirch.npc = null;
try { api.refresh(); } catch (e2) {}
assert(statusTxt().indexOf("未检测到 Maplebirch 框架") !== -1, "框架缺失（mb.npc 为空）→ render() 早退并提示，实际 " + statusTxt());
window.maplebirch.npc = npcReal;
/* 注册池为空 → 第二条早退 */
const vNpcBackup = V.NPCName, vListBackup = V.NPCNameList;
window.maplebirch.npc = { data: new Map(), NPCNameList: [], romanceConditions: {}, type: {} };
V.NPCName = []; V.NPCNameList = [];
delete V.maplebirch; delete V.per_npc;
try { api.refresh(); } catch (e2) {}
assert(statusTxt().indexOf("注册池为空") !== -1, "注册池为空 → render() 提示「注册池为空：未枚举到角色」，实际 " + statusTxt());
window.maplebirch = mbBackup;
window.maplebirch.npc = npcReal;
V.NPCName = vNpcBackup; V.NPCNameList = vListBackup;
/* curName 记忆失效 → 回落到首个角色（09-exports:18） */
V.NPCName = vNpcBackup.slice(0, gwIdx);
try { api.refresh(); } catch (e2) {}
assert(statusTxt().indexOf("就绪") !== -1, "curName 记忆失效 → 回落首个角色并正常渲染，实际 " + statusTxt());
V.NPCName = vNpcBackup;
delete window.DolOptimization; delete window.MirrorHypnoVariableRefresh; delete V.WraithsReflection;
ptxt = clickTabSafe("mods");
assert(ptxt.indexOf("THREW") === -1 && ptxt.length > 0, "切回 Mod作弊页渲染正常");

/* ---------- 8. v1.8.12 错误收集器 + 面板状态持久化 ---------- */
const errBtn0 = document.querySelector(".mce-errbtn");
assert(!!errBtn0, "错误红点按钮存在（mce-errbtn）");
api.mbCEPushError("mce-test-err", "test.js:1", "Error: mce-test-err\n  at test.js:1");
assert(api.mbCEErrors().length === 1, "推入错误后收集器 1 条，实际 " + api.mbCEErrors().length); /* badge 文本 200ms 节流，最终一致性在 11.3 复核 */
errBtn0.click();
const errBox = document.querySelector(".mce-errbox");
assert(!!errBox && errBox.classList.contains("mce-on"), "点击红点展开错误列表箱");
assert(errBox.textContent.indexOf("mce-test-err") !== -1 && errBox.textContent.indexOf("test.js:1") !== -1, "错误列表含 报错信息+来源，实际 " + errBox.textContent.slice(0, 120));
const copyB = [].slice.call(errBox.querySelectorAll("button")).filter(function (b) { return b.textContent.indexOf("复制全部") !== -1; })[0];
assert(!!copyB, "错误列表「复制全部」按钮存在");
const clearB = [].slice.call(errBox.querySelectorAll("button")).filter(function (b) { return b.textContent === "清空"; })[0];
assert(!!clearB, "错误列表「清空」按钮存在");
/* v2.5.2 内部错误池：A/B 类 catch 的落点必须在面板内可见，不能只靠 window.__mceErrPool */
api.mbCECatch("test:pool", new Error("pool-boom"));
assert(api.mbCEErrPoolDump().length === 1, "内部错误池记录 1 条，实际 " + api.mbCEErrPoolDump().length);
assert(errBox.textContent.indexOf("test:pool") !== -1 && errBox.textContent.indexOf("pool-boom") !== -1, "错误箱展示内部池 where+msg，实际 " + errBox.textContent.slice(-160));
const clearPoolB = [].slice.call(errBox.querySelectorAll("button")).filter(function (b) { return b.textContent === "清空内部池"; })[0];
assert(!!clearPoolB, "错误列表「清空内部池」按钮存在");
clearPoolB.click();
assert(api.mbCEErrPoolDump().length === 0 && !/test:pool/.test(errBox.textContent), "清空内部池后列表归零");
clearB.click();
assert(api.mbCEErrors().length === 0 && !errBtn0.classList.contains("mce-on"), "清空后错误数与红点归零");
/* 持久化：切页签 → localStorage 记录；搜索词写入记录 */
const globalTab = document.querySelector('.mce-tabs button[data-tab="global"]');
globalTab.click();
let savedState = null;
try { savedState = JSON.parse(window.localStorage.getItem("mbCE_ui_state_v1")); } catch (e2) {}
assert(!!savedState && savedState.tab === "global", "切到全局页 → localStorage 记录 tab=global，实际 " + (savedState ? savedState.tab : "无"));
api.mbCEUiSave({ filter: "受虐" });
savedState = JSON.parse(window.localStorage.getItem("mbCE_ui_state_v1"));
assert(!!savedState && savedState.filter === "受虐", "搜索词持久化写入 localStorage，实际 " + (savedState ? savedState.filter : "无"));
api.mbCEUiSave({ tab: "char", filter: "" });

/* ---------- 9. v1.8.12 优化复验：相对语法 UI 可输入 + 折叠箭头恢复 + Promise 拒绝收集 ---------- */
/* 9.1 快速属性纯度行：数值框为 text+decimal（number 框会拒绝 + 号），输入 +5 相对调整生效 */
api.renderPlayerEdit();
V.purity = 10;
const purityRow2 = [].slice.call(modsPane.querySelectorAll(".mce-row")).filter(function (row) {
  const lbl = row.querySelector(".mce-row-lbl");
  return lbl && lbl.textContent.indexOf("纯洁（当前") !== -1;
})[0];
assert(!!purityRow2, "快速属性「纯洁」行存在");
const purityInp = purityRow2.querySelector("input");
assert(!!purityInp && purityInp.type === "text" && purityInp.inputmode === "decimal", "纯度数值框 type=text+inputmode=decimal（可输入 +N/-N），实际 type=" + (purityInp ? purityInp.type : "无"));
purityInp.value = "+5";
const purityApp = [].slice.call(purityRow2.querySelectorAll("button")).filter(function (b) { return b.textContent === "应用"; })[0];
purityApp.click();
assert(V.purity === 15, "UI 输入 +5 应用 → purity 相对 +5=15，实际 " + V.purity);
/* 9.2 特质数值行（traitWriteValue）输入框 text（定位含「改数值」按钮的行），并验证 +N 相对写入 */
delete V.temple_burden;
api.renderPlayerEdit();
const ntRow = [].slice.call(modsPane.querySelectorAll(".mce-row")).filter(function (row) {
  return [].slice.call(row.querySelectorAll("button")).some(function (b) { return b.textContent === "改数值"; });
})[0];
assert(!!ntRow, "特质数值行（含「改数值」按钮）存在");
const ntInp = ntRow.querySelector("input");
assert(!!ntInp && ntInp.type === "text" && ntInp.inputmode === "decimal", "特质数值行输入框 type=text+inputmode=decimal（可输入 +N/-N），实际 type=" + (ntInp ? ntInp.type : "无"));
ntInp.value = "+5";
const ntApply = [].slice.call(ntRow.querySelectorAll("button")).filter(function (b) { return b.textContent === "改数值"; })[0];
ntApply.click();
assert(V.temple_burden === 5, "特质数值行 UI 输入 +5 → temple_burden 相对 +5=5，实际 " + V.temple_burden);
/* 9.3 折叠箭头恢复：收藏 Pregnant → 「★ 已收藏」组（bodyFor 折叠组）展开 → 重渲染后 ▾ + 展开态保持 */
const favP2 = api.compileVanillaTraits().filter(function (t) { return t.name === "Pregnant"; })[0];
if (favP2) { api.toggleFavTrait(favP2, V); }
api.renderPlayerEdit();
const favHead = [].slice.call(modsPane.querySelectorAll('.mce-grp[data-tcat="★ 已收藏"] .mce-grp-t')).filter(function (h) { return h.textContent.indexOf("已收藏") !== -1; })[0];
assert(!!favHead, "「★ 已收藏」折叠组标题存在");
const favBody = favHead.nextElementSibling;
assert(favBody && favBody.getAttribute("data-collapsed") === "1", "收藏组初始收起（data-collapsed=1）");
favHead.click();
assert(favBody.getAttribute("data-collapsed") === "0" && favHead.textContent.indexOf("▾") === 0, "点击后展开（data-collapsed=0 + ▾ 箭头）");
api.renderPlayerEdit();
const favHead2 = [].slice.call(modsPane.querySelectorAll('.mce-grp[data-tcat="★ 已收藏"] .mce-grp-t')).filter(function (h) { return h.textContent.indexOf("已收藏") !== -1; })[0];
assert(!!favHead2 && favHead2.textContent.indexOf("▾") === 0, "重渲染后收藏组保持展开 + ▾ 箭头（持久化恢复），实际 " + (favHead2 ? favHead2.textContent.slice(0, 12) : "无"));
const favBody2 = favHead2.nextElementSibling;
assert(favBody2.getAttribute("data-collapsed") === "0", "重渲染后展开态保持（data-collapsed=0）");
favHead2.click();
delete V.mbCE_favTraits;
api.mbCEUiSave({ collapsed: {} });
api.mbCEUiSave({ tab: "char", filter: "" });
/* 9.4 Promise 拒绝（unhandledrejection）进错误收集器 */
const errCount0 = api.mbCEErrors().length;
const rejEv = new window.Event("unhandledrejection");
Object.defineProperty(rejEv, "reason", { value: new Error("pr-reject-test") });
window.dispatchEvent(rejEv);
const errCount1 = api.mbCEErrors().length;
assert(errCount1 === errCount0 + 1 && api.mbCEErrors()[errCount1 - 1].msg.indexOf("pr-reject-test") !== -1, "Promise 拒绝入错误收集器，实际 " + (errCount1 - errCount0) + " 条，msg=" + api.mbCEErrors()[errCount1 - 1].msg.slice(0, 40));
/* ---------- 9.5 v2.0.0.007 好友实机反馈三修：锁定即时反馈 / 行标签中文 / 武器「已获得」 ---------- */
if (typeof api.mbCELockHas === "function" && api.mbCELockHas("skulduggery")) { api.mbCELockRemove("skulduggery"); }
if (typeof api.mbCELockHas === "function" && api.mbCELockHas("prof.baton")) { api.mbCELockRemove("prof.baton"); }
V.prof = V.prof || {};
V.prof.baton = 0;
api.renderPlayerEdit();
const skRow1 = modsPane.querySelector('.mce-row[data-mce-key="quick:skulduggery"]');
assert(!!skRow1, "9.5 快速面板 skulduggery 行存在");
/* v2.0.3 区块编号统一：快速页首区块「说话态度」= ①，次区块「一键方案（预设模板）」= ②（原来复用全局页写死的 ⑩） */
const qMarks = [].slice.call(modsPane.querySelectorAll(".mce-block .mce-sec-n"));
assert(qMarks.length >= 2 && qMarks[0].textContent === "①" && qMarks[1].textContent === "②",
  "9.5b 快速页区块编号连续 ①②（不复用全局页 ⑩），实际 " + qMarks.slice(0, 3).map(function (n) { return n.textContent; }).join("/"));
const skLbl1 = skRow1.querySelector(".mce-row-lbl");
assert(skLbl1.textContent.indexOf("skulduggery") === -1, "9.5 行标签走中文映射（不含英文裸 key），实际 " + skLbl1.textContent);
const skLock1 = skRow1.querySelector('[data-mce-role="lock"]');
assert(!!skLock1 && skLock1.textContent === "锁定" && skLock1.className.indexOf("mce-gold") === -1, "9.5 初始锁定按钮=锁定且不高亮，实际 " + (skLock1 ? skLock1.textContent : "无"));
skLock1.click();
const skRow2 = modsPane.querySelector('.mce-row[data-mce-key="quick:skulduggery"]');
const skLock2 = skRow2 && skRow2.querySelector('[data-mce-role="lock"]');
assert(!!skLock2 && skLock2.textContent === "已锁定", "9.5 点一下 → 按钮立刻变「已锁定」（不再需要切页签），实际 " + (skLock2 ? skLock2.textContent : "无"));
assert(skLock2.className.indexOf("mce-gold") !== -1, "9.5 已锁定按钮金色高亮，实际 class=" + skLock2.className);
assert(api.mbCELockHas("skulduggery"), "9.5 锁定表已记录 skulduggery");
const skLbl2 = skRow2.querySelector(".mce-row-lbl");
assert(skLbl2.textContent.indexOf("skulduggery") === -1, "9.5 锁定后行标签仍为中文（回归：原先退回英文 key），实际 " + skLbl2.textContent);
const skLock3Now = skRow2.querySelector('[data-mce-role="lock"]');
skLock3Now.click();
const skLock4 = modsPane.querySelector('.mce-row[data-mce-key="quick:skulduggery"] [data-mce-role="lock"]');
assert(!api.mbCELockHas("skulduggery") && skLock4 && skLock4.textContent === "锁定", "9.5 再点取消锁定并立刻恢复「锁定」，实际 " + (skLock4 ? skLock4.textContent : "无"));
/* 武器持有态：prof.baton=500 → 「已获得」；归 0 → 「获得」 */
V.prof.baton = 500;
api.renderPlayerEdit();
const batonRow1 = modsPane.querySelector('.mce-row[data-mce-key="quick:prof.baton"]');
const batonGr1 = batonRow1 && batonRow1.querySelector('[data-mce-role="grant"]');
assert(!!batonGr1 && batonGr1.textContent === "已获得" && batonGr1.className.indexOf("mce-gold") !== -1, "9.5 武器已持有 → 按钮「已获得」+高亮，实际 " + (batonGr1 ? batonGr1.textContent : "无"));
V.prof.baton = 0;
api.renderPlayerEdit();
const batonGr2 = modsPane.querySelector('.mce-row[data-mce-key="quick:prof.baton"] [data-mce-role="grant"]');
assert(!!batonGr2 && batonGr2.textContent === "获得", "9.5 未持有 → 按钮「获得」，实际 " + (batonGr2 ? batonGr2.textContent : "无"));
/* ---------- 9.6 v2.0.1 收敛：锁定状态栏文案中文化 + 监狱/农场直达兜底 ---------- */
V.skulduggery = 500;
api.renderPlayerEdit();
const skLock6 = modsPane.querySelector('.mce-row[data-mce-key="quick:skulduggery"] [data-mce-role="lock"]');
skLock6.click();
const st6 = document.querySelector(".mce-status");
assert(!!st6, "9.6 状态栏节点存在");
assert(st6.textContent.indexOf("skulduggery") === -1 && st6.textContent.indexOf("诡术") !== -1,
  "9.6 锁定后状态栏走中文名（不含英文裸 key），实际「" + (st6 ? st6.textContent : "无") + "」");
const stRm6 = api.mbCELockRemove("skulduggery");
assert(stRm6.ok && stRm6.message.indexOf("skulduggery") === -1, "9.6 取消锁定文案为中文名，实际「" + stRm6.message + "」");
/* 直达兜底（jsdom 无 SugarCube → 注入假 Wikifier 记录调用） */
const wik6 = [];
const scOrig6 = window.SugarCube;
window.SugarCube = { Wikifier: function (elm, txt) { wik6.push(String(txt)); } };
delete V.prison;
api.ensureSceneStateFor("Prison Cell");
assert(wik6.length === 1 && wik6[0].indexOf("prison_init") !== -1, "9.6 $prison 缺失 → 调 prison_init，实际 " + JSON.stringify(wik6));
V.prison = { guards: 50 };
api.ensureSceneStateFor("Prison Cell");
assert(wik6.length === 1, "9.6 已有 $prison → 不重复调 init，实际 " + wik6.length);
delete V.farm; delete V.farm_stage;
api.ensureSceneStateFor("The Farm");
assert(!!V.farm && V.farm.beasts && V.farm.beasts.pigs === 0, "9.6 The Farm 直达 → $farm 兜底建壳");
delete V.farm; delete V.farm_stage; delete V.prison;
window.SugarCube = scOrig6;
delete V.skulduggery;
delete V.prof.baton;
api.mbCEUiSave({ tab: "char", filter: "" });


/* ---------- 10. v1.8.12 二轮优化：错误去重合并 / 全部展开收起 / 角色记忆 / 残留键清理 / 时间戳 ---------- */
/* 10.1 同源错误 30 秒内合并计数（×N） */
const dedup0 = api.mbCEErrors().length;
api.mbCEPushError("重复错误", "src-x", "stack-x");
api.mbCEPushError("重复错误", "src-x", "stack-x");
api.mbCEPushError("重复错误", "src-x", "stack-x");
const dedup1 = api.mbCEErrors();
assert(dedup1.length === dedup0 + 1 && dedup1[dedup1.length - 1].n === 3, "同源错误合并计数（1 条 ×3），实际 " + (dedup1.length - dedup0) + " 条 n=" + (dedup1.length ? dedup1[dedup1.length - 1].n : "-"));
/* 10.2 折叠工具：全部展开 → 全部 data-collapsed=0 + ▾；全部收起 → 全 1 */
api.mbCEUiSave({ collapsed: {} });
api.renderPlayerEdit();
const bAllOpen = [].slice.call(modsPane.querySelectorAll("button")).filter(function (b) { return b.textContent === "全部展开"; })[0];
const bAllClose = [].slice.call(modsPane.querySelectorAll("button")).filter(function (b) { return b.textContent === "全部收起"; })[0];
assert(!!bAllOpen && !!bAllClose, "折叠工具行（全部展开/全部收起）存在");
bAllOpen.click();
/* v1.9.16：属性分组已并入折叠结构（7 组 .mce-grp-body 独立折叠），「全部展开/收起」工具属特质区
   （group 循环，06c-traits-ui 139-159）——断言限定特质区组（data-tcat），保持原语义 */
const grpBodies = [].slice.call(modsPane.querySelectorAll(".mce-grp[data-tcat] .mce-grp-body"));
assert(grpBodies.length > 0 && grpBodies.every(function (b) { return b.getAttribute("data-collapsed") === "0"; }), "全部展开后所有组 data-collapsed=0（共 " + grpBodies.length + " 组）");
assert([].slice.call(modsPane.querySelectorAll(".mce-grp[data-tcat] .mce-grp-t.mce-collapse-head")).every(function (h) { return h.textContent.indexOf("▾") === 0; }), "全部展开后组标题均为 ▾");
bAllClose.click();
assert(grpBodies.every(function (b) { return b.getAttribute("data-collapsed") === "1"; }), "全部收起后所有组 data-collapsed=1");
api.mbCEUiSave({ collapsed: {} });
/* 10.3 角色记忆：mbCEUiSave/ mbCEUiLoad 往返 */
api.mbCEUiSave({ curName: "Robin" });
assert(api.mbCEUiState().curName === "Robin", "mbCEUiSave 记录当前角色 curName=Robin，实际 " + api.mbCEUiState().curName);
window.localStorage.setItem("mbCE_ui_state_v1", JSON.stringify({ tab: "stage", filter: "", collapsed: {}, curName: "Whitney", innerTab: "transform" }));
api.mbCEUiLoad();
assert(api.mbCEUiState().curName === "Whitney" && api.mbCEUiState().innerTab === "transform" && api.mbCEUiState().tab === "stage", "mbCEUiLoad 恢复角色/内层页签/页签，实际 " + api.mbCEUiState().curName + "/" + api.mbCEUiState().innerTab + "/" + api.mbCEUiState().tab);
api.mbCEUiSave({ tab: "char", filter: "", curName: "", innerTab: "romance" });
/* 10.4 折叠残留键清理（全量渲染时删除不存在的分类键，保留存在的） */
api.mbCEUiSave({ collapsed: { "幽灵分类": 1, "一般特质": 1 } });
api.renderPlayerEdit();
const clnState = api.mbCEUiState().collapsed;
assert(!("幽灵分类" in clnState) && ("一般特质" in clnState), "残留键清理：幽灵分类已删、一般特质保留，实际 keys=" + Object.keys(clnState).join(","));
api.mbCEUiSave({ collapsed: {} });
/* 10.5 错误行时间戳 [HH:MM:SS]（第 8 节已点开过 errBox——若当前开着，先点关再点开重新渲染） */
const errBoxEl10 = document.querySelector(".mce-errbox");
const errWasOn = errBoxEl10 && errBoxEl10.className.indexOf("mce-on") !== -1;
const errBtn10 = document.querySelector(".mce-errbtn");
errBtn10.click();
if (errWasOn) { errBtn10.click(); }
const errMsgTexts = [].slice.call(document.querySelectorAll(".mce-err-msg")).map(function (n) { return n.textContent; });
assert(errMsgTexts.some(function (t) { return /\[\d\d:\d\d:\d\d\]/.test(t); }), "错误行含 [HH:MM:SS] 时间戳，实际 " + JSON.stringify(errMsgTexts.slice(0, 3)));

/* ---------- 11. v1.8.12 三巡优化：错误风暴熔断（DoLGameUI 等特效层每帧刷屏不再卡顿/闪退） ---------- */
/* 12.1 面板开关与 badge 写入解耦（五巡：置于非熔断期验证真实路径——面板关闭时 push 只记数据不写 badge，重开立即刷新） */
const badgeA = document.querySelector(".mce-errbtn");
const badgeA0 = badgeA.textContent;
api.mbCEPushError("关闭期错误-A", "x", "y");
assert(badgeA.textContent === badgeA0, "面板关闭时 push 不更新 badge（保持 " + badgeA0 + "）");
api.open();
assert(badgeA.textContent === String(api.mbCEErrors().length), "重开面板后 badge 立即刷新（" + badgeA.textContent + " vs " + api.mbCEErrors().length + "）");
api.close();
/* 11.1 同源 30 连发 → 合并为 1 条 ×N，不爆炸 */
const fuse0 = api.mbCEErrors().length;
for (let i = 0; i < 30; i++) { api.mbCEPushError("DoLGameUI spotlight src", "layer", "stack-" + i); }
const fuse1 = api.mbCEErrors();
const fuseLast = fuse1[fuse1.length - 1];
assert(fuse1.length - fuse0 === 1 && fuseLast.msg.indexOf("spotlight") !== -1, "同源 30 连发合并为 1 条（n=" + (fuseLast ? fuseLast.n : "-") + "），实际 +" + (fuse1.length - fuse0) + " 条");
/* 11.2 全局熔断：200 条异源受 50 上限约束并触发全熔断，熔断后 20 条不再新增 */
const fuseAll0 = api.mbCEErrors().length;
for (let j = 0; j < 200; j++) { api.mbCEPushError("异源-" + j, "layer", "x"); }
const fuseAll1 = api.mbCEErrors().length;
for (let k = 0; k < 20; k++) { api.mbCEPushError("after-fuse", "layer", "x"); }
const fuseAll2 = api.mbCEErrors().length;
assert(fuseAll1 - fuseAll0 <= 50, "全局异源 200 连发受 50 上限约束（实际 +" + (fuseAll1 - fuseAll0) + " 条）");
assert(fuseAll2 === fuseAll1, "全熔断后 20 条不再新增（实际 +" + (fuseAll2 - fuseAll1) + " 条）");

/* 11.3 badge 节流最终一致性 + 熔断提示 + 12.2 异源连发稳健 */
setTimeout(function () {
  const badge = document.querySelector(".mce-errbtn");
  const n = api.mbCEErrors().length;
  api.open(); /* 打开面板 → force 刷新 badge（关闭期只记数据不写 DOM） */
  assert(badge.textContent === String(n), "badge 节流后最终数字与条数一致（" + badge.textContent + " vs " + n + "）");
  assert(badge.title.indexOf("熔断") !== -1, "熔断期 badge 提示含 ⚠ 熔断，实际 title=" + badge.title.slice(-18));
  /* 12.2 异源 300 连发稳健（熔断计数表有界 + 收集器 50 上限） */
  const f0 = api.mbCEErrors().length;
  for (let m = 0; m < 300; m++) { api.mbCEPushError("异源C-" + m, "l", "x"); }
  const f1 = api.mbCEErrors().length;
  assert(f1 <= 50 && f1 - f0 <= 50, "异源 300 连发后收集器受 50 上限（" + f1 + "）且无异常");
  /* ---------- 13. 五巡：Mod作弊 页局部行更新（操作只刷一行，不全量重建整个模组页） ---------- */
  setup.mbCE_modCheats = [{
    modId: "mockmod", modName: "测试模组",
    tasks: [{ key: "t1", name: "测试任务" }],
    stages: [{ key: "s1", name: "阶段S", varPath: "mock_stage", levels: [0, 1, 2], labels: ["零", "一", "二"] }],
    abilities: [{ key: "a1", name: "能力A", varPath: "mock_ability" }],
    scenes: [{ key: "sc1", name: "剧情X" }],
    values: [{ key: "v1", name: "数值V", varPath: "mock_value" }]
  }];
  V.mock_stage = 0; V.mock_ability = false; V.mock_value = 10;
  api.renderModCheatDetail("mockmod");
  const mpane = document.querySelector('[data-pane="mods"]');
  /* v1.9.1（DoL-Game-UI 冲突排查）：子页分组默认收起 → 展开全部分组再操作 */
  [].slice.call(mpane.querySelectorAll(".mce-collapse-head")).forEach(function (h) { try { h.click(); } catch (e) {} });
  const rowsBefore = mpane.querySelectorAll(".mce-row").length;
  const msel = mpane.querySelector("select");
  msel.value = "2";
  const setBtn = [].slice.call(mpane.querySelectorAll("button")).filter(function (b) { return b.textContent === "应用"; })[0];
  setBtn.click();
  assert(V.mock_stage === 2, "阶段应用写入 V.mock_stage=2，实际 " + V.mock_stage);
  assert(msel.selectedIndex === 2, "阶段下拉局部回显 selectedIndex=2，实际 " + msel.selectedIndex);
  const rowsAfter = mpane.querySelectorAll(".mce-row").length;
  assert(rowsAfter === rowsBefore, "阶段应用后行数不变（局部更新 " + rowsBefore + " → " + rowsAfter + "）");
  const abBox = [].slice.call(mpane.querySelectorAll('input[type="checkbox"]'))[0];
  abBox.click();
  assert(V.mock_ability === true, "能力勾选写入 V.mock_ability=true，实际 " + V.mock_ability);
  assert(abBox.checked === true, "能力勾选局部回显 checked=true");
  assert(mpane.querySelectorAll(".mce-row").length === rowsBefore, "能力勾选后行数不变（局部更新）");
  const applyV = [].slice.call(mpane.querySelectorAll("button")).filter(function (b) { return b.textContent === "应用修改"; })[0];
  /* v1.9.13 数值搜索框独立 class 后 input.mce-inp 仅剩数值输入框；仍按「应用修改」按钮所在行取输入框，双保险防未来新控件插队 */
  const vinp = applyV.parentNode.querySelector("input.mce-inp");
  vinp.value = "+5";
  applyV.click();
  assert(V.mock_value === 15, "相对 +5 写入 V.mock_value=15，实际 " + V.mock_value);
  assert(vinp.value === "15", "数值输入框局部回显 15，实际 " + vinp.value);
  assert(mpane.querySelectorAll(".mce-row").length === rowsBefore, "数值应用后行数不变（局部更新）");
  delete setup.mbCE_modCheats;
  /* 13.2 快速面板数值局部更新（玩家编辑页——操作只刷一行，不再全量重建 33 行 + 特质区） */
  api.renderPlayerEdit();
  const qpane = document.querySelector('[data-pane="mods"]');
  const qRows0 = qpane.querySelectorAll(".mce-row").length;
  const purityRow = [].slice.call(qpane.querySelectorAll(".mce-row")).filter(function (r) { return r.textContent.indexOf("纯洁") !== -1; })[0];
  const purityInp = purityRow.querySelector("input.mce-inp");
  const purityBtn = purityRow.querySelector("button");
  const pBefore = (typeof V.purity === "number") ? V.purity : 0;
  purityInp.value = "+10";
  purityBtn.click();
  assert(V.purity === pBefore + 10, "纯洁 +10 写入（" + pBefore + "→" + V.purity + "）");
  assert(purityInp.value === String(pBefore + 10), "快速面板输入框局部回显（" + purityInp.value + "）");
  assert(qpane.querySelectorAll(".mce-row").length === qRows0, "快速面板应用后行数不变（局部更新 " + qRows0 + "）");
  /* 13.3 七巡：核心属性钳制上限修正——八巡扩展：5 属性无上限（写超 2000 应成功），beauty 无上限 */
  api.renderPlayerEdit();
  const qp2 = document.querySelector('[data-pane="mods"]');
  /* v1.9.16：玩家属性分组改可折叠（默认收起，学特质页；jsdom 中 CSS 隐藏不影响 DOM 查询，
     此处先验证折叠结构再展开，模拟真实用户路径。属性组头文案「（当前值即游戏面板原始量纲…」唯一，
     按文案过滤避免误中特质区折叠头（特质区 wrap 同为 .mce-grp 嵌套结构）破坏 13.5 懒渲染前提） */
  const qHeads = [].slice.call(qp2.querySelectorAll(".mce-grp .mce-collapse-head")).filter(function (h) {
    return h.textContent.indexOf("（当前值即游戏面板原始量纲") !== -1;
  });
  assert(qHeads.length >= 7, "玩家属性分组全部可折叠（≥7 组折叠头）, 实际 " + qHeads.length);
  assert(qHeads.filter(function (h) { return h.nextElementSibling && h.nextElementSibling.getAttribute("data-collapsed") === "1"; }).length >= 7, "属性组默认收起（data-collapsed=1）");
  qHeads.forEach(function (h) { try { h.click(); } catch (e) {} });
  assert(qHeads.filter(function (h) { return h.nextElementSibling && h.nextElementSibling.getAttribute("data-collapsed") === "0"; }).length >= 7, "点击后属性组展开（data-collapsed=0）");
  /* v1.9.16 自查补：展开状态持久化往返——重建后 restoreOpen 应保持展开（读 collapsed["quick:组名"]） */
  api.renderPlayerEdit();
  const qHeads2 = [].slice.call(qp2.querySelectorAll(".mce-grp .mce-collapse-head")).filter(function (h) {
    return h.textContent.indexOf("（当前值即游戏面板原始量纲") !== -1;
  });
  assert(qHeads2.filter(function (h) { return h.nextElementSibling && h.nextElementSibling.getAttribute("data-collapsed") === "0"; }).length >= 7, "展开状态持久化：重建后属性组仍展开（data-collapsed=0）");
  function quickRowByLabel(lbl) {
    return [].slice.call(qp2.querySelectorAll(".mce-row")).filter(function (r) { return r.textContent.indexOf(lbl) !== -1; })[0];
  }
  function quickApply(lbl, val) {
    const row = quickRowByLabel(lbl);
    const inp = row.querySelector("input.mce-inp");
    const btn = row.querySelector("button");
    inp.value = String(val);
    btn.click();
  }
  quickApply("意志", 5000);
  assert(V.willpower === 5000, "意志可写入 5000（无上限）实际 " + V.willpower);
  quickApply("意识", 5000);
  assert(V.awareness === 5000, "意识可写入 5000（无上限）实际 " + V.awareness);
  quickApply("淫乱", 5000);
  assert(V.promiscuity === 5000, "淫乱可写入 5000（无上限）实际 " + V.promiscuity);
  quickApply("暴露癖", 5000);
  assert(V.exhibitionism === 5000, "暴露癖可写入 5000（无上限）实际 " + V.exhibitionism);
  quickApply("异种癖", 5000);
  assert(V.deviancy === 5000, "异种癖可写入 5000（无上限）实际 " + V.deviancy);
  const bRow = quickRowByLabel("容貌");
  const bInp = bRow.querySelector("input.mce-inp");
  const bBtn = bRow.querySelector("button");
  bInp.value = "50000";
  bBtn.click();
  assert(V.beauty === 50000, "容貌可写入 50000（无硬上限，修复前被钳 100）实际 " + V.beauty);
  /* 13.4 七巡：DoLGameUI 特效层错误归一化——4 种 layer 消息交替刷 24 条，应归一为同源（合并 1 条或熔断 0 条），收集器不爆 */
  const layerKinds = ["spotlight", "glow", "linearGradient", "flatColorOverlay"];
  for (var li = 0; li < 6; li++) {
    for (var lj = 0; lj < 4; lj++) {
      api.mbCEPushError("Error evaluating layer " + layerKinds[lj] + " property src", "DoLGameUI", "");
    }
  }
  const fxRows = api.mbCEErrors().filter(function (e) { return String(e.msg).indexOf("特效层") !== -1; }).length;
  assert(fxRows <= 1, "特效层错误折叠（24 条 → 收集器特效层条目 " + fxRows + " 条 ≤1，修复前 ≥24 条）");
  /* 13.4b 九巡：其他已知第三方噪音源折叠扩展——Paperdoll+/Terraria Expand/Simple Frameworks/DependenceChecker/TweeReplacer
     各自交替刷 5 条，应归一为「第三方噪音·」前缀各 1 条（或熔断 0 条），收集器不爆 */
  const noiseMsgs = [
    "DependenceChecker.check() not found mod | DoLGameUI",
    "[TweeReplacer] do_patch() (pp.content.search(p.findString) < 0).",
    "[ReplacePatcher] patchInReplaceParamsItem() (f.content.search(rp.from) < 0).",
    "ModOrderContainer getByNameOneWithAlias() cannot find name/alias. | Terraria Expand Mod",
    "ModOrderContainer getByNameOne() cannot find name. | Simple Frameworks"
  ];
  for (var nk = 0; nk < 5; nk++) {
    for (var nm = 0; nm < 5; nm++) { api.mbCEPushError(noiseMsgs[nm], "thirdparty", ""); }
  }
  const noiseRows = api.mbCEErrors().filter(function (e) { return String(e.msg).indexOf("第三方噪音") === 0; }).length;
  assert(noiseRows <= 6, "第三方噪音折叠扩展（25 条 → 收集器噪音条目 " + noiseRows + " 条 ≤6，修复前各源独立 ≥25 条）");
  /* 13.5 九巡：特质区懒渲染——初始收起组不建行（行数 = 快速面板 33），点击展开补建行，全部展开后行数 = 全量 */
  api.renderPlayerEdit();
  const lpane = document.querySelector('[data-pane="mods"]');
  const lazyRows0 = lpane.querySelectorAll(".mce-row").length;
  assert(lazyRows0 < 100, "懒渲染：收起组不建行（初始行数 " + lazyRows0 + " < 100，旧行为全量 157）");
  const headsL = [].slice.call(lpane.querySelectorAll(".mce-collapse-head"));
  assert(headsL.length >= 1, "存在可折叠分类标题（共 " + headsL.length + " 个）");
  /* 点击第一个「收起状态」且「count>0」的分类 → 该组补建行（标题格式 ▸ 分类（N）·备注，按数字计数精确过滤空组） */
  const collapsedHead = headsL.filter(function (h) {
    var b = h.nextElementSibling;
    if (!b || b.getAttribute("data-collapsed") !== "1") { return false; }
    var m = h.textContent.match(/（(\d+)）/);
    return m && parseInt(m[1], 10) > 0;
  })[0];
  assert(!!collapsedHead, "存在收起状态的分类组");
  collapsedHead.click();
  const lazyRows1 = lpane.querySelectorAll(".mce-row").length;
  assert(lazyRows1 > lazyRows0, "点击展开后补建行（" + lazyRows0 + " → " + lazyRows1 + "）");
  const openAllBtn = [].slice.call(lpane.querySelectorAll("button")).filter(function (b) { return b.textContent === "全部展开"; })[0];
  openAllBtn.click();
  const lazyRows2 = lpane.querySelectorAll(".mce-row").length;
  assert(lazyRows2 > 100, "全部展开后补建全部行（" + lazyRows1 + " → " + lazyRows2 + " > 100，含快速面板+特质全量）");
  /* 13.6 九巡：V.mbCE_wrote 留痕有界化——450 条后裁剪 ≤400（最旧一半被删） */
  V.mbCE_wrote = {};
  for (var wi = 0; wi < 450; wi++) { V.mbCE_wrote["cheat:mock:" + wi] = { type: "cheat", t: wi }; }
  assert(Object.keys(V.mbCE_wrote).length === 450, "构造 450 条留痕");
  api.mbCEWroteTrim(V);
  const wroteLeft = Object.keys(V.mbCE_wrote).length;
  assert(wroteLeft <= 400, "留痕裁剪后 ≤400（实际 " + wroteLeft + "，删最旧一半）");
  const newestKept = V.mbCE_wrote["cheat:mock:449"] !== undefined;
  assert(newestKept, "裁剪保留最新写入（cheat:mock:449 仍存在）");
  /* 13.7 十巡自查：搜索态懒渲染边界——全部收起 + 搜索时，命中收起组的行必须可见（懒渲染不能吞搜索结果） */
  api.mbCEUiSave({ collapsed: {}, filter: "童贞" });
  api.renderPlayerEdit();
  const spane = document.querySelector('[data-pane="mods"]');
  assert(spane.textContent.indexOf("○ 童贞") !== -1 || spane.textContent.indexOf("● 童贞") !== -1, "搜索「童贞」时收起组的匹配行可见（懒渲染搜索边界），实际前 120 字 " + spane.textContent.slice(0, 120));
  api.mbCEUiSave({ filter: "" });
  /* ---------- 15. v1.9.2 玩家真实路径自查：本体 116 键全量渲染 + 剧情进度控件真实点击 + 救星三按钮真实点击 ---------- */
  try {
    /* 原版 HTML 优先（MCE_DOL_HTML 可覆盖），缺失回退 tests/fixtures/scenes-widget.twee：
       两者都没有才算失败（fixture 已入库，缺失=仓库坏了，不再 SKIP）。 */
    const scenesSrc = loadScenesWidget();
    if (!scenesSrc) {
      failures++;
      console.error("FAIL: 15 既无原版 HTML 也无 fixture（" + SCENES_FIXTURE + "）");
    } else {
      const widgetText = scenesSrc.text;
      console.log("INFO: 15 scenes 元数据来源 = " + scenesSrc.source);
      assert(!!widgetText && widgetText.length > 50000, "15 本体 scenes widget 已提取（长度 " + (widgetText || "").length + "，来源 " + scenesSrc.source + "）");
      /* 与运行时相同定位：把 MOD 键注入到 <<set $scenes to { ... } 对象体内（parseScenesFromText 只解析该对象体） */
      function injectIntoScenesObj(w) {
        var m = w.match(/<<set\s+\$scenes\s+to\s+\{/);
        if (!m) { m = w.match(/\$scenes\s+to\s+\{/); }
        if (!m) { return w; }
        var start = m.index + m[0].length - 1, depth = 0, i = start, end = -1, inStr = false;
        for (; i < w.length; i++) {
          var c = w.charAt(i);
          if (inStr) { if (c === "\\") { i++; } else if (c === '"') { inStr = false; } }
          else if (c === '"') { inStr = true; }
          else if (c === "{") { depth++; }
          else if (c === "}") { depth--; if (depth === 0) { end = i; break; } }
        }
        if (end < 0) { return w; }
        var key = ', "TestModAddedScene": { startPassage: "TestModAddedScene", name: "MOD-注入新场景", unlocked: "true" }';
        return w.slice(0, end) + key + w.slice(end);
      }
      const widget2 = injectIntoScenesObj(widgetText);
      /* 同时模拟 MOD 运行时注入（Object.assign($scenes,...)）：键只存在于 V.scenes 缓存 */
      V.scenes = { TestModRuntimeScene: { name: "MOD-运行时新场景", startPassage: "TestModRuntimeScene", passages: [], unlocked: true } };
      global.Story.passages = [{ name: "scenes", text: widget2 }];
      /* v1.9.4：折叠状态持久化到 mbCEUiState.collapsed（13 节展开过会污染）——重置后验证默认收起 */
      api.mbCEUiSave({ collapsed: {} });
      const sptxt = clickTabSafe("scenes");
      assert(sptxt.indexOf("THREW") === -1, "15 本体 116 键全量渲染不崩（THREW 检测）");
      const sceneDefsForCount = (api.getScenesDefs() || {}).defs || {};
      const expectedVanilla = Object.keys(sceneDefsForCount).filter(function (k) { return api.isVanillaSceneKey(k); }).length;
      assert(sptxt.indexOf("原版剧情（游戏本体注册，" + expectedVanilla + " 场景）") !== -1, "15 原版区计数 = " + expectedVanilla + "（按实际 $scenes 键动态计算：0.5.12.13=117 / 0.5.13.8=123），实际 " + sptxt.slice(sptxt.indexOf("原版剧情"), sptxt.indexOf("原版剧情") + 60));
      assert(sptxt.indexOf("MOD 剧情（第三方模组注册，3 场景）") !== -1, "15 MOD 区计数 = 3（widget 注入 1 + 运行时注入 1 + EXTRA 非角色 1；格威岚 13 归独立角色组），实际 " + sptxt.slice(sptxt.indexOf("MOD 剧情"), sptxt.indexOf("MOD 剧情") + 60));
      /* v1.9.16：角色译名统一——Alex 分组标题「亚历克斯」→「艾利克斯」（与 01-core 角色名表一致） */
      assert(sptxt.indexOf("艾利克斯 Alex") !== -1 && sptxt.indexOf("亚历克斯 Alex") === -1, "15 角色译名：Alex 分组标题 = 艾利克斯 Alex（修复前显示 亚历克斯），实际 " + sptxt.slice(sptxt.indexOf("艾利克斯"), sptxt.indexOf("艾利克斯") + 30));
      /* v1.9.2 自查：MOD 场景区懒渲染折叠——收起时场景键不渲染，点击标题展开后才补建 */
      const scPane = document.querySelector('[data-pane="scenes"]');
      const modRegion = scPane.querySelector('.mce-grp[data-tcat="MOD 场景"]');
      assert(!!modRegion, "15 MOD 场景折叠组存在（懒渲染）");
      assert(modRegion.querySelector(".mce-grp-body").getAttribute("data-collapsed") === "1", "15 MOD 场景组默认收起 data-collapsed=1（懒渲染）");
      assert(scPane.textContent.indexOf("MOD-注入新场景") === -1, "15 收起时 MOD 场景键未渲染（懒渲染生效）");
      modRegion.querySelector(".mce-grp-t").click();
      assert(modRegion.querySelector(".mce-grp-body").getAttribute("data-collapsed") === "0", "15 点击标题 → MOD 场景组展开 data-collapsed=0");
      const sptxt2 = scPane.textContent;
      assert(sptxt2.indexOf("MOD-注入新场景") !== -1 && sptxt2.indexOf("MOD-运行时新场景") !== -1, "15 展开后两条注入键渲染在 MOD 区");
      /* v1.9.4：展开状态持久化——切 tab 重建（tab 回调 renderScenes）后展开组保持展开 */
      clickTabSafe("char");
      clickTabSafe("scenes");
      const scPaneB = document.querySelector('[data-pane="scenes"]');
      const modRegionB = scPaneB.querySelector('.mce-grp[data-tcat="MOD 场景"]');
      assert(!!modRegionB && modRegionB.querySelector(".mce-grp-body").getAttribute("data-collapsed") === "0", "15 展开状态持久化：重建后 MOD 区仍展开 data-collapsed=0");
      assert(modRegionB.querySelector(".mce-grp-body").textContent.indexOf("MOD-注入新场景") !== -1, "15 重建后展开组懒渲染内容保留（MOD-注入新场景）");
      delete V.scenes;
      /* v2.2.8：格威岚只有角色剧情、无原版场景 → 独立角色组（否则 5 档阶段按钮无处可点） */
      const gwRegion = scPaneB.querySelector('.mce-grp[data-tcat="格威岚 Gwylan"]');
      assert(!!gwRegion, "15 格威岚 Gwylan 独立角色组存在（MOD 角色也有剧情入口）");
      if (gwRegion) {
        assert(gwRegion.querySelector(".mce-grp-body").getAttribute("data-collapsed") === "1", "15 格威岚组默认收起（懒渲染）");
        gwRegion.querySelector(".mce-grp-t").click();
        const gwBtns = [].slice.call(gwRegion.querySelectorAll("button")).filter(function (b) { return /^阶段 [1-5] · /.test(b.textContent); });
        assert(gwBtns.length === 0, "15 剧情页格威岚组不再承载 5 档阶段按钮（已迁到阶段页，实际 " + gwBtns.length + "）");
        const gwTxt = gwRegion.querySelector(".mce-grp-body").textContent;
        assert(gwTxt.indexOf("格威岚 · 帽子") !== -1 && gwTxt.indexOf("格威岚 · 仪式") !== -1, "15 格威岚支线卡片渲染（帽子 / 仪式）");
        assert(gwTxt.indexOf("剧情进度（非场景事件状态）") === -1 && gwTxt.indexOf("跳过催眠冷却") === -1,
          "15 剧情页格威岚组不再渲染剧情动作块（催眠/仪式/要求/讲故事已迁走）");
      }
      assert(sptxt.indexOf("惠特尼 Whitney（15 场景）") !== -1, "15 惠特尼组 15 场景（含修复后的 HalloweenWhitney + v2.2.8 咖啡店初见），实际 " + (sptxt.match(/惠特尼 Whitney（(\d+) 场景）/) ? sptxt.match(/惠特尼 Whitney（(\d+) 场景）/)[1] : "无"));
      function findBtnIn(scope, txt) {
        const btns = [].slice.call((scope || document).querySelectorAll("button"));
        return btns.filter(function (b) { return b.textContent.indexOf(txt) !== -1; })[0] || null;
      }
      function stageOf(scope, headTxt) {
        /* v1.9.4：角色组改为折叠组（.mce-grp + .mce-grp-t 标题），兼容旧 .mce-stage 结构 */
        const all = [].slice.call((scope || document).querySelectorAll(".mce-grp, .mce-stage"));
        return all.filter(function (s) {
          const h = s.querySelector(".mce-grp-t") || s.querySelector(".mce-stage-head");
          return h && h.textContent.indexOf(headTxt) !== -1;
        })[0] || null;
      }
      function expandGrp(stage) {
        const t = stage && stage.querySelector(".mce-grp-t");
        if (t && t.textContent.indexOf("▸") !== -1) { t.click(); }
      }
      function rowOf(stage, nameTxt) {
        const rows = [].slice.call(stage.querySelectorAll(".mce-row"));
        return rows.filter(function (r) { return r.textContent.indexOf(nameTxt) !== -1; })[0] || null;
      }
      /* 剧情进度控件真实点击：艾弗里高塔进度 */
      const averyStage = stageOf(scPane, "艾弗里 Avery");
      assert(!!averyStage, "15 艾弗里角色组存在（剧情页）");
      if (averyStage) { expandGrp(averyStage); }
      if (averyStage) {
        const towerRow = rowOf(averyStage, "高塔建造进度");
        assert(!!towerRow, "15 艾弗里组含「高塔建造进度」控件行");
        if (towerRow) {
          const inp = towerRow.querySelector("input.mce-inp");
          assert(!!inp, "15 高塔进度 input 存在");
          if (inp) { inp.value = "85"; }
          const applyT = findBtnIn(towerRow, "应用");
          assert(!!applyT, "15 高塔进度应用按钮存在");
          if (applyT) { applyT.click(); }
          assert(V.avery_tower && V.avery_tower.progress === 85, "15 点击应用 → V.avery_tower.progress=85，实际 " + (V.avery_tower && V.avery_tower.progress));
        }
        const pgBtn = findBtnIn(averyStage, "派对来宾区域补全");
        assert(!!pgBtn, "15 派对来宾补全按钮存在");
        if (pgBtn) { pgBtn.click(); }
        assert(Array.isArray(V.avery_party.guests) && V.avery_party.guests.length === 5, "15 点按钮 → guests 补全 5 区域，实际 " + (V.avery_party.guests || []).length);
      }
      /* 罗宾债务事件阶段 */
      const robinStage = stageOf(scPane, "罗宾 Robin");
      assert(!!robinStage, "15 罗宾角色组存在（剧情页）");
      if (robinStage) { expandGrp(robinStage); }
      if (robinStage) {
        const debRow = rowOf(robinStage, "债务事件阶段");
        assert(!!debRow, "15 罗宾组含「债务事件阶段」控件行");
        if (debRow) {
          const sel = debRow.querySelector("select");
          assert(!!sel, "15 债务事件 select 存在");
          if (sel) { sel.value = "7"; }
          const applyD = findBtnIn(debRow, "应用");
          if (applyD) { applyD.click(); }
          assert(V.robindebtevent === 7, "15 点击应用 → V.robindebtevent=7，实际 " + V.robindebtevent);
        }
      }
      /* 凯拉尔剧情标记补全 */
      const kylarStage = stageOf(scPane, "凯拉尔 Kylar");
      assert(!!kylarStage, "15 凯拉尔角色组存在（剧情页）");
      if (kylarStage) { expandGrp(kylarStage); }
      if (kylarStage) {
        const kylarTxt = kylarStage.textContent;
        assert(kylarTxt.indexOf("[object HTMLSpanElement]") === -1, "15 凯拉尔组无 [object HTMLSpanElement]（独立场景标题渲染 bug 已修），实际 " + kylarTxt.slice(0, 60));
        assert(kylarTxt.indexOf("独立场景（未聚合成线）") !== -1, "15 独立场景标题正常显示（非 [object...]）");
        assert(kylarTxt.indexOf("悉尼写作(sydneyWriting)·悉尼线") !== -1, "15 凯拉尔标记汉化：悉尼写作·悉尼线（标明剧情归属）");
        assert(kylarTxt.indexOf("被侵犯（kylar.raped）") !== -1, "15 凯拉尔行名汉化：被侵犯（kylar.raped）");
        assert(kylarTxt.indexOf("表白(saidLove)·主线") !== -1 && kylarTxt.indexOf("地下室(basement)·绑架") !== -1, "15 凯拉尔标记汉化：表白·主线 / 地下室·绑架");
        const seenBtn = findBtnIn(kylarStage, "已看剧情标记补全");
        assert(!!seenBtn, "15 凯拉尔标记补全按钮存在");
        if (seenBtn) { seenBtn.click(); }
        assert(Array.isArray(V.kylarSeen) && V.kylarSeen.length === 8, "15 点按钮 → kylarSeen 补全 8 标记，实际 " + (V.kylarSeen || []).length);
      }
      /* 15.5 v1.9.5-自检：乱码兜底单定时器（清旧设新，防 renderScenes 频繁重建时 800ms 闭包堆积扫描旧 pane） */
      assert(js.indexOf("var sHeadGuardTimer = null;") !== -1, "15.5 sHeadGuardTimer 单定时器变量已声明（源码）");
      assert(js.indexOf("if (sHeadGuardTimer) { clearTimeout(sHeadGuardTimer); }") !== -1, "15.5 渲染重建时先清旧定时器（源码）");
      assert(js.indexOf("sHeadGuardTimer = setTimeout") !== -1, "15.5 兜底定时器挂到模块级变量（源码）");
      /* 救星三按钮真实点击（全局页） */
      delete V.avery_fate; delete V.mceAveryShelter; delete V.mceAveryFateSnapshot;
      const gptxt = clickTabSafe("global");
      assert(gptxt.indexOf("THREW") === -1, "15 全局页渲染不崩");
      const gPane = document.querySelector('[data-pane="global"]');
      const bSaved = findBtnIn(gPane, "获取（原版线）");
      assert(!!bSaved, "15 救星「获取（原版线）」按钮存在（未拥有态）");
      if (bSaved) { bSaved.click(); }
      assert(V.avery_fate === "saved", "15 点击原版线 → V.avery_fate=saved，实际 " + V.avery_fate);
      /* 点击后 renderGlobal 重建 → 重新查找撤回按钮 */
      const r1 = findBtnIn(document.querySelector('[data-pane="global"]'), "撤回（恢复操作前状态）");
      assert(!!r1, "15 拥有态出现「撤回」按钮");
      if (r1) { r1.click(); }
      assert(V.avery_fate === undefined && V.mceAveryShelter === undefined, "15 撤回 → fate/shelter 还原，实际 fate=" + V.avery_fate + " shelter=" + V.mceAveryShelter);
      const bShelter = findBtnIn(document.querySelector('[data-pane="global"]'), "获取（庇护模式）");
      assert(!!bShelter, "15 撤回后回到未拥有态（庇护按钮出现）");
      if (bShelter) { bShelter.click(); }
      assert(V.mceAveryShelter === true && V.avery_fate === undefined, "15 点庇护 → shelter=true 且 fate 未动，实际 shelter=" + V.mceAveryShelter + " fate=" + V.avery_fate);
      const r2 = findBtnIn(document.querySelector('[data-pane="global"]'), "撤回（恢复操作前状态）");
      if (r2) { r2.click(); }
      assert(V.mceAveryShelter === undefined && V.avery_fate === undefined, "15 撤回庇护 → 全部还原，实际 shelter=" + V.mceAveryShelter);
      /* 清理注入态 */
      delete V.avery_tower; delete V.avery_party; delete V.robindebtevent; delete V.robinmissing; delete V.robin; delete V.kylarSeen;
      global.Story.passages = [];
    }
  } catch (e15) {
    failures++;
    console.error("FAIL: 15 玩家路径测试异常：" + (e15 && e15.message ? e15.message : e15));
  }
  /* ---------- 16. v1.9.4 问题2：Mod 子页超长组时间分片（首帧同步 40 行 + 逐帧排空，防 DoL-Game-UI rAF 扫描下长任务 ANR） ---------- */
  try {
    const bigValues = [];
    for (let bi = 0; bi < 70; bi++) { bigValues.push({ key: "bv" + bi, name: "大数值" + bi, varPath: "big_v" + bi }); V["big_v" + bi] = 0; }
    setup.mbCE_modCheats = [{ modId: "bigmod", modName: "大模组", tasks: [{ key: "bt", name: "大任务" }], stages: [{ key: "bs", name: "大阶段", varPath: "big_s", levels: [0, 1], labels: ["零", "一"] }], abilities: [{ key: "ba", name: "大能力", varPath: "big_a" }], scenes: [{ key: "bsc", name: "大剧情" }], values: bigValues }];
    V.big_s = 0; V.big_a = false;
    window.__mbCE_forceSyncRows = false;
    api.renderModCheatDetail("bigmod");
    const bPane = document.querySelector('[data-pane="mods"]');
    [].slice.call(bPane.querySelectorAll(".mce-collapse-head")).forEach(function (h) { try { h.click(); } catch (e) {} });
    const builtNow = bPane.querySelectorAll(".mce-row").length;
    assert(builtNow < 70, "16 分片：70 行组展开首帧未全量渲染（" + builtNow + "/70，长任务已摊平）");
    assert(builtNow >= 40, "16 分片：首帧已渲染 40+ 行（点击立即可见内容），实际 " + builtNow);
    window.__mbCE_forceSyncRows = true;
    /* v2.0.16：原写法是固定 setTimeout(…, 800) 一次性检查，覆盖率并行 4 组时 CPU 抢占会让 0ms 分片
       定时器排不空（实测首帧 46 → 800ms 后仍 46，误报 FAIL）。改为轮询到 70 行或 3s 上限，
       到点仍不足才判失败 —— 断言口径不变，只去掉时序赌注。 */
    const finish16 = function () {
      const total = bPane.querySelectorAll(".mce-row").length;
      const bTxt = bPane.textContent;
      if (total > builtNow && bTxt.indexOf("大数值0") !== -1 && bTxt.indexOf("大数值69") !== -1) {
        console.log("PASS: 16 分片：逐帧排空后全量渲染（首帧 " + builtNow + " 行 → 排空后 " + total + " 行，含大数值0/69）");
      } else { failures++; console.error("FAIL: 16 分片排空后未全量（首帧 " + builtNow + " → 现 " + total + "，大数值0=" + (bTxt.indexOf("大数值0") !== -1) + " 大数值69=" + (bTxt.indexOf("大数值69") !== -1) + "）"); process.exitCode = 1; }
      assert(js.indexOf("modRowQueue.length = 0;") !== -1, "16.1 重建时清残留分片任务（renderModCheatDetail 入口，源码）");
      assert(js.indexOf("if (modRowBatchTimer) { clearTimeout(modRowBatchTimer); modRowBatchTimer = null; }") !== -1, "16.1 重建时先清分片定时器（源码）");
      delete setup.mbCE_modCheats;
      /* v2.0.3 P4-1 统一回退中心 + P4-2 写入前 diff 预览 */
      try {
        clickTabSafe("global");
        const gp = document.querySelector('[data-pane="global"]');
        const gpTxt = gp ? gp.textContent : "";
        assert(gpTxt.indexOf("统一回退中心") !== -1, "P4.1 全局页渲染统一回退中心区块");
        V.p4demo = 7;
        V.mbCE_wrote = V.mbCE_wrote || {};
        V.mbCE_wrote["cheat:test-mod:p4demo"] = { type: "cheat", modId: "test-mod", op: "value_set", path: "p4demo", before: 3, after: 7, t: Date.now() };
        const lst = api.undoList();
        assert(lst.some(function (it) { return it.key === "cheat:test-mod:p4demo"; }), "P4.1 undoList 把 cheat 留痕归一化入列（共 " + lst.length + " 条）");
        const u1 = api.undoOne("cheat:test-mod:p4demo");
        assert(u1.ok && V.p4demo === 3, "P4.1 undoOne 按 cheat 通道还原旧值（" + u1.msg + " / v=" + V.p4demo + "）");
        assert(!V.mbCE_wrote["cheat:test-mod:p4demo"], "P4.1 回退成功后对应留痕条目被移除");
        /* P4.1b 回退中心逐项 key 中文化（v2.0.5）：截图里 8 个裸键渲染成汉字，原始键只进 tooltip */
        V.mbCE_wrote["cheat:player-self:p:prof.spray"] = { type: "cheat", modId: "player-self", op: "value_set", path: "prof.spray", before: 0, after: 1000, t: Date.now() };
        V.mbCE_wrote["place:town_projects.green"] = { type: "place", path: "town_projects.green", before: 0, after: 5, t: Date.now() };
        V.mbCE_wrote["place:town_projects.bridge"] = { type: "place", path: "town_projects.bridge", before: 0, after: 5, t: Date.now() };
        V.mbCE_wrote["place:town_projects.thicket"] = { type: "place", path: "town_projects.thicket", before: 0, after: 5, t: Date.now() };
        V.mbCE_wrote["place:town_projects.road"] = { type: "place", path: "town_projects.road", before: 0, after: 5, t: Date.now() };
        V.mbCE_wrote["maint:temple_quarters"] = { type: "maint", path: "temple_quarters", before: 0, after: 100, t: Date.now() };
        V.mbCE_wrote["maint:temple_garden"] = { type: "maint", path: "temple_garden", before: 0, after: 100, t: Date.now() };
        V.mbCE_wrote["yanling:purge_cross"] = { type: "yanling", op: "purge_cross", t: Date.now() };
        api.refresh();
        const p4b = document.querySelector('[data-pane="global"]');
        const p4bTxt = p4b ? p4b.textContent : "";
        assert(p4bTxt.indexOf("防狼喷雾") !== -1, "P4.1b cheat 项渲染中文名（防狼喷雾）");
        assert(p4bTxt.indexOf("绿地") !== -1 && p4bTxt.indexOf("桥梁") !== -1, "P4.1b place 项渲染「分组 · 项名」中文");
        assert(p4bTxt.indexOf("神殿宿舍清洁") !== -1 && p4bTxt.indexOf("神殿花园打理") !== -1, "P4.1b maint 项渲染中文名");
        assert(p4bTxt.indexOf("异装与校规记录清除") !== -1, "P4.1b yanling op 渲染中文名");
        assert(p4bTxt.indexOf("cheat:player-self") === -1 && p4bTxt.indexOf("place:town_projects") === -1 && p4bTxt.indexOf("maint:temple_") === -1,
          "P4.1b 行内不再出现英文裸键（原始键只进 tooltip）");
        const p4lbl = p4b ? Array.prototype.slice.call(p4b.querySelectorAll(".mce-row-lbl")).filter(function (s) {
          const t = s.getAttribute("title") || "";
          return t.indexOf("cheat:player-self") === 0 || t.indexOf("place:town_projects") === 0 || t.indexOf("maint:temple") === 0;
        })[0] : null;
        assert(!!p4lbl && (p4lbl.getAttribute("title") || "").indexOf(":") !== -1, "P4.1b 原始键保留在 label 的 title 里（可排障）");
        Object.keys(V.mbCE_wrote).forEach(function (k) { if (k.indexOf("p4demo") < 0) { delete V.mbCE_wrote[k]; } });
        V.mbCE_wrote["cheat:global:unlockClothes"] = { type: "batch", modId: "global", op: "global_unlockClothes", n: 12, t: Date.now() };
        const u2 = api.undoOne("cheat:global:unlockClothes");
        assert(!u2.ok && u2.msg.indexOf("批量") !== -1, "P4.1 审计类留痕拒绝逐条回退（" + u2.msg + "）");
        delete V.mbCE_wrote["cheat:global:unlockClothes"];
        const pv0 = api.cheatWriteValuePlayer("p4pv", 11, "number");
        assert(pv0.ok && V.p4pv === 11, "P4.2 预览默认关闭时写入直接落档（v=" + V.p4pv + "）");
        const pvBtn = Array.prototype.slice.call(gp.querySelectorAll(".mce-btn")).filter(function (b) {
          return b.textContent.indexOf("写入前 diff 预览") !== -1;
        })[0];
        assert(!!pvBtn, "P4.2 全局页存在写入前 diff 预览开关");
        if (pvBtn) { pvBtn.click(); }
        const gp2 = document.querySelector('[data-pane="global"]');
        assert((gp2 ? gp2.textContent : "").indexOf("写入前 diff 预览：已开启") !== -1, "P4.2 开关点击后切换为已开启");
        const g1 = api.cheatWriteValuePlayer("p4pv2", 22, "number");
        assert(g1.ok === false && g1.pending === true, "P4.2 开启后写入被门控拦下（pending=" + g1.pending + "）");
        assert(V.p4pv2 === undefined, "P4.2 未确认前不落档（v=" + V.p4pv2 + "）");
        const bar = document.getElementById("mce-preview-bar");
        assert(!!bar && bar.textContent.indexOf("p4pv2") !== -1, "P4.2 出现确认条并显示键名与 diff");
        const okB = bar && Array.prototype.slice.call(bar.querySelectorAll(".mce-btn")).filter(function (b) {
          return b.textContent === "确认写入";
        })[0];
        if (okB) { okB.click(); }
        assert(V.p4pv2 === 22, "P4.2 确认后按 diff 落档（v=" + V.p4pv2 + "）");
        assert(!document.getElementById("mce-preview-bar"), "P4.2 确认后确认条自动消失");
        const g2 = api.cheatWriteValuePlayer("p4pv3", 33, "number");
        assert(g2.pending === true, "P4.2 第二次写入同样被拦下");
        const bar2 = document.getElementById("mce-preview-bar");
        const cB = bar2 && Array.prototype.slice.call(bar2.querySelectorAll(".mce-btn")).filter(function (b) {
          return b.textContent === "取消";
        })[0];
        if (cB) { cB.click(); }
        assert(V.p4pv3 === undefined && !document.getElementById("mce-preview-bar"), "P4.2 取消后不写档且确认条消失");
        api.cheatWriteValuePlayer("p4pv", 11, "number");
        const g3 = api.cheatWriteValuePlayer("p4pv", 11, "number");
        assert(g3.ok === true && V.p4pv === 11, "P4.2 同值写入不触发确认（直接返回成功）");
        const pvBtn2 = Array.prototype.slice.call(document.querySelectorAll('[data-pane="global"] .mce-btn')).filter(function (b) {
          return b.textContent.indexOf("写入前 diff 预览") !== -1;
        })[0];
        if (pvBtn2) { pvBtn2.click(); }
        delete V.p4pv;
        delete V.p4pv2;
        delete V.p4pv3;
        delete V.p4demo;
        if (V.mbCE_wrote) {
          delete V.mbCE_wrote["cheat:player-self:p:p4pv"];
          delete V.mbCE_wrote["cheat:player-self:p:p4pv2"];
          delete V.mbCE_wrote["cheat:player-self:p:p4pv3"];
        }
      } catch (eP4) {
        failures++;
        console.error("FAIL: P4 统一回退中心/diff 预览异常：" + (eP4 && eP4.message ? eP4.message : eP4));
      }
      /* ---------- 17. v1.9.14 UI 动效：CSS 规则与工具函数源码断言（CSS 串内嵌构建产物） ---------- */
      assert(js.indexOf(".mce-btn:active{transform:translateY(1px) scale(.972);filter:brightness(1.14) saturate(1.06)") !== -1, "17 .mce-btn 按压位移+缩放+提亮（效果1 灯台版：无 hover 的触屏靠位移+提亮才说得出「按下去了」）");
      assert(js.indexOf("#mce-root button:active{transform:scale(.96)}") !== -1, "17 面板内全部按钮统一按压缩放（效果1）");
      assert(js.indexOf("#mce-toggle:active{transform:scale(.94)}") !== -1, "17 悬浮球按压缩放 scale(.94)");
      assert(js.indexOf("translateY(-1px)") !== -1 && js.indexOf(".mce-btn.mce-gold:hover") !== -1, "17 金色按钮 hover 上浮+阴影（效果3）");
      assert(js.indexOf("transition:background .12s ease,transform .12s ease,box-shadow .12s ease") !== -1, "17 按钮过渡 12ms（效果1/3）");
      assert(js.indexOf("@keyframes mce-pop-in") !== -1 && js.indexOf("@keyframes mce-pop-out") !== -1, "17 面板开合 keyframes（效果6）");
      assert(js.indexOf("#mce-root.mce-closing{animation:mce-pop-out .12s ease-in forwards}") !== -1, "17 面板关闭淡出 class（效果6）");
      assert(js.indexOf("@keyframes mce-fade-in") !== -1 && js.indexOf('data-collapsed=\\"0\\"]{animation:mce-fade-in .2s ease-out}') !== -1, "17 折叠组展开淡入规则（效果4）");
      assert(js.indexOf(".mce-flash{animation:mce-flash .6s ease-out}") !== -1 && js.indexOf("@keyframes mce-flash") !== -1, "17 写入成功闪烁规则（效果2）");
      assert(js.indexOf("function mbCEFlash(node)") !== -1 && js.indexOf("function mbCEFlashAfterRender(stageKey)") !== -1, "17 mbCEFlash/mbCEFlashAfterRender 工具在位（效果2）");
    };
    (function pollDrain(tries) {
      if (bPane.querySelectorAll(".mce-row").length >= 70 || tries <= 0) { finish16(); return; }
      setTimeout(function () { pollDrain(tries - 1); }, 150);
    })(20);
  } catch (e16) {
    failures++;
    console.error("FAIL: 16 分片测试异常：" + (e16 && e16.message ? e16.message : e16));
    window.__mbCE_forceSyncRows = true;
  }
  /* ---------- 18. v1.9.29 UI 优化：星空蓝双主题 + 锚定确认条 token 化 + 角色页搜索 ---------- */
  try {
    const rootEl18 = document.querySelector("#mce-root");
    const tg18 = document.querySelector("#mce-toggle");
    assert(!!rootEl18 && !!tg18, "18 面板根与悬浮球存在（主题切换载体）");
    /* v2.1.0：主题按钮从 header 搬到「全局」页最上面，这条改判"头部不该再有它"，避免又长出第二个入口 */
    assert(!document.querySelector(".mce-theme-btn"), "18 header 不再有主题按钮（v2.1.0 已搬到全局页顶）");
    api.renderGlobal();
    const picks18 = document.querySelectorAll('[data-pane="global"] .mce-theme-pick');
    assert(picks18.length === 4, "18 全局页顶部四档主题选择器齐全（实得 " + picks18.length + "）");
    assert(!!document.querySelector('[data-pane="global"]').firstElementChild.querySelector(".mce-theme-pick"),
      "18 主题选择器是全局页第一块（不在业务分组之后）");
    /* 18.1 主题切换：类挂载 + localStorage 持久化 + 恢复 */
    api.setTheme("starry");
    assert(rootEl18.classList.contains("mce-theme-starry"), "18 setTheme(starry) → #mce-root 挂 .mce-theme-starry");
    assert(tg18.classList.contains("mce-theme-starry"), "18 setTheme(starry) → 悬浮球挂 .mce-theme-starry");
    const st18 = JSON.parse(localStorage.getItem("mbCE_ui_state_v1") || "{}");
    assert(st18.theme === "starry", "18 主题持久化 → mbCE_ui_state_v1.theme=starry");
    assert(api.getTheme() === "starry", "18 api.getTheme()=starry");
    api.setTheme("gold");
    assert(!rootEl18.classList.contains("mce-theme-starry") && !tg18.classList.contains("mce-theme-starry"), "18 切回 gold → 星空类移除");
    assert(api.getTheme() === "gold", "18 api.getTheme()=gold");
    assert(mceCss.indexOf("#mce-root.mce-theme-starry{--mce-accent:#8fb3ff") !== -1, "18 CSS 星空主题变量组（accent 星蓝 #8fb3ff，深蓝夜空）");
    assert(mceCss.indexOf("radial-gradient(1px 1px at 12% 20%") !== -1, "18 CSS 星空氛围：.mce-body 星点（径向渐变点阵，零图片请求）");
    assert(mceCss.indexOf("@keyframes mce-toggle-glow") !== -1, "18 CSS 悬浮球星辉光晕呼吸动画");
    /* 18.2 确认条 token 化：无内联色、类名/按钮类、进入动画、主题跟随 */
    api.showAnchorPrompt({ key: "__smoke__", name: "测试锚定" }, { location: "Room" });
    const ap18 = document.querySelector(".mce-anchor-prompt");
    assert(!!ap18, "18 确认条 DOM 存在（.mce-anchor-prompt）");
    assert(ap18.style.cssText.indexOf("background:") === -1, "18 确认条无内联背景色（此前 #f5f0e0 内联，现走 token CSS 类）");
    assert(!!ap18.querySelector(".mce-anchor-go"), "18 确认条「立即触发★」带 .mce-anchor-go 类");
    assert(ap18.querySelectorAll("button").length === 2, "18 确认条双按钮（立即触发/暂不触发）");
    assert(mceCss.indexOf(".mce-anchor-prompt{position:fixed") !== -1 && mceCss.indexOf("@keyframes mce-prompt-in") !== -1, "18 CSS 定义 .mce-anchor-prompt + 进入动画");
    /* 18.2b A1：确认条字号跟随主 UI 字号缩放（--dgu-font-scale 由 DoL-Game-UI 无条件写在 html 上，缺省 1） */
    assert(mceCss.indexOf("padding:8px 12px;font-size:calc(14px * var(--dgu-font-scale,1));line-height:1.6") !== -1, "18.2b CSS 确认条桌面字号 calc 跟随主 UI（无主 UI 时 var 缺省 1 → 仍 14px）");
    assert(mceCss.indexOf(".mce-anchor-prompt{padding:6px 8px;font-size:calc(13px * var(--dgu-font-scale,1))}") !== -1, "18.2b CSS 确认条移动端字号同样 calc 跟随（只改桌面会留一半洞）");
    assert(mceCss.indexOf("padding:8px 12px;font-size:14px") === -1, "18.2b 旧写法 padding:8px 12px;font-size:14px 已移除（残留即 A1 未生效）");
    assert(mceCss.indexOf("cursor:pointer;font-size:13px;font-family:inherit") !== -1, "18.2b 条内按钮字号保持 13px 硬编码（控件尺寸走 button scale，不随 A1 变）");
    /* 18.2c A2：主 UI 全局按钮规则 (1,3,2) 会把面板按钮撑大 —— 按类逐条封回原值，禁止一刀切；
       前导 html[data-dgu-buttons-scaled] 保证未装主 UI 时这段根本不匹配（零侵入） */
    assert(mceCss.indexOf("html[data-dgu-buttons-scaled] #mce-root#mce-root .mce-btn{padding:3px 9px!important;min-height:0!important}") !== -1, "18.2c .mce-btn 封回 3px 9px / min-height 0");
    assert(mceCss.indexOf("html[data-dgu-buttons-scaled] #mce-root#mce-root .mce-btn-grid .mce-btn{padding:6px 8px!important}") !== -1, "18.2c 网格按钮封回 6px 8px（块状，比通用按钮厚）");
    assert(mceCss.indexOf("html[data-dgu-buttons-scaled] #mce-root#mce-root .mce-inner button{padding:3px 10px!important;min-height:0!important}") !== -1, "18.2c .mce-inner button 封回 3px 10px");
    assert(mceCss.indexOf("html[data-dgu-buttons-scaled] #mce-root#mce-root .mce-row button{padding:3px 8px!important;min-height:22px!important}") !== -1, "18.2c 行内按钮封回 3px 8px + min-height 22px（22px 是原值，不能归零）");
    assert(mceCss.indexOf("html[data-dgu-buttons-scaled] #mce-root#mce-root .mce-tabs button{padding:8px 6px!important;min-height:var(--mce-tab-h)!important}") !== -1, "18.2c 页签封回 8px 6px + 保留 --mce-tab-h（一刀切会把页签压塌）");
    assert(mceCss.indexOf("html[data-dgu-buttons-scaled] #mce-root#mce-root .mce-header button{padding:0 7px!important;min-height:0!important}") !== -1, "18.2c 标题栏图标按钮封回 0 7px");
    assert(mceCss.indexOf("#mce-root#mce-root button{padding:3px 9px") === -1, "18.2c 禁止一刀切 `#mce-root#mce-root button`（会覆盖页签/标题栏/行内各自的尺寸语义）");
    assert(mceCss.indexOf("html[data-dgu-buttons-scaled] #mce-root#mce-root .mce-tabs button{padding:8px 5px!important}") !== -1, "18.2c 窄屏(≤520px)页签内距也有封回（否则窄屏被 8px 6px 覆盖，七个页签总宽多 2px）");
    /* 18.2d A3：主 UI 主题 token 跟随（路径 B 的本来目的）。
       取证：DoL-Game-UI 4.2.0 index.js 的 Cm 是【变量名映射表】不是色值——
         {ocean:"--dgu-accent", card:"--dgu-card", mist:"--dgu-secondary", radius:"--dgu-radius", ...}
       所以 CE 只能把变量指向主 UI 的变量名（var(--dgu-accent, CE默认)），不能抄色值：
       抄色值就得监听主题切换，且主 UI 改版即失效。 */
    assert(js.indexOf("var MCE_HOST_TOKEN_MAP = [") !== -1, "18.2d A3 token 映射表已落地");
    assert(js.indexOf('{ mce: "--mce-accent", tok: "ocean", def: "#E3B25F" }') !== -1, "18.2d accent ← ocean");
    assert(js.indexOf('{ mce: "--mce-bg-card", tok: "card", def: "var(--dgu-panel, #12151A)" }') !== -1, "18.2d 卡片底 ← card，默认值两级回退 var(--dgu-panel, #12151A)");
    assert(js.indexOf('{ mce: "--mce-bg-card", tok: "card", def: "#111" }') === -1, "18.2d 禁止退回单级默认 #111：--dgu-card 不在 :root（8 处定义全在 html[data-stone-free] 或窄作用域），非 stone-free 玩家会永远拿不到卡片色");
    assert(js.indexOf('{ mce: "--mce-border", tok: "mist", def: "rgba(255,255,255,.16)" }') !== -1, "18.2d 边框 ← mist（v2.0.21 起默认值改半透白，深底上不再像铅笔描边）");
    assert(js.indexOf('def: "var(--dgu-border') === -1, "18.2d 禁止把边框改指向 --dgu-border：:root 上它是 --kw-hairline=#ffffff0b（4.3% 白），CE 按钮边框会肉眼消失；--dgu-secondary=#aaa9ad 才是可见且 :root 可达的那个");
    assert(js.indexOf('{ mce: "--mce-radius", tok: "radius", def: "12px" }') !== -1, "18.2d 圆角 ← radius");
    assert(js.indexOf('root.style.setProperty(m.mce, "var(" + name + ", " + m.def + ")")') !== -1, "18.2d 写 var(主UI变量, CE默认)：无主 UI 时语法上合法并退化到 CE 原值");
    assert(js.indexOf('window.addEventListener("dol-ui-runtime-ready", syncHostTokens)') !== -1, "18.2d 主 UI 晚于 CE 加载时靠 dol-ui-runtime-ready 补（index.js 挂 ui 后派发该事件）");
    assert(js.indexOf("window.DoLGameUI && window.DoLGameUI.ui") !== -1, "18.2d Api 挂载点是 window.DoLGameUI.ui（index.js: Ve.DoLGameUI.ui = i.api）");
    assert(js.indexOf("} catch (e) { return 0; }") !== -1, "18.2d 取 token 全程 try/catch 返回 0（CE 是常驻面板，一次抛错就白屏）");
    /* 18.2e A3 行为验证：上面 9 条只是字符串断言（证明代码在），这里真正跑 syncHostTokens。
       通过派发 dol-ui-runtime-ready 触发——addEventListener 的回调是同步执行的，不用等 setTimeout。 */
    const mceRootEl = document.getElementById("mce-root");
    assert(!!mceRootEl, "18.2e #mce-root 已创建（A3 写入目标存在）");
    const fakeDgu = (tokens, throwIt) => {
      window.DoLGameUI = { ui: { getTheme: () => {
        if (throwIt) { throw new Error("host theme unavailable"); }
        return { id: "soft-wet", enabled: true, tokens: tokens };
      } } };
    };
    fakeDgu({ neutral: "--dgu-surface", card: "--dgu-card", ocean: "--dgu-accent", mist: "--dgu-secondary", text: "--dgu-text", danger: "--dgu-danger", radius: "--dgu-radius", cardRadius: "--dgu-card-radius" }, false);
    window.dispatchEvent(new window.Event("dol-ui-runtime-ready"));
    assert(mceRootEl.style.getPropertyValue("--mce-accent") === "var(--dgu-accent, #E3B25F)", "18.2e ocean → --mce-accent 实际写入 var(--dgu-accent, #E3B25F)");
    assert(mceRootEl.style.getPropertyValue("--mce-bg-card") === "var(--dgu-card, var(--dgu-panel, #12151A))", "18.2e card → --mce-bg-card 实际写入两级回退（stone-free 时吃 --dgu-card，否则退 --dgu-panel，都没装才退 #12151A）");
    assert(mceRootEl.style.getPropertyValue("--mce-radius") === "var(--dgu-radius, 12px)", "18.2e radius → --mce-radius 实际写入");
    assert(mceRootEl.style.getPropertyValue("--mce-tab-h") === "", "18.2e 只写 4 个映射键，不碰 --mce-tab-h 等布局 token");
    fakeDgu({ ocean: "--renamed-accent", mist: "--dgu-secondary", radius: "--dgu-radius" }, false);
    window.dispatchEvent(new window.Event("dol-ui-runtime-ready"));
    assert(mceRootEl.style.getPropertyValue("--mce-accent") === "var(--renamed-accent, #E3B25F)", "18.2e 主 UI 改版改名后自动跟随（不写死变量名，这是读 tokens 的全部意义）");
    let hostThrew = false;
    fakeDgu({}, true);
    try { window.dispatchEvent(new window.Event("dol-ui-runtime-ready")); } catch (eHost) { hostThrew = true; }
    assert(!hostThrew, "18.2e 主 UI getTheme 抛错被吞掉，不冒泡（否则一次异常就废掉整个面板）");
    delete window.DoLGameUI;
    window.dispatchEvent(new window.Event("dol-ui-runtime-ready"));
    hostThrew = false;
    try { window.dispatchEvent(new window.Event("dol-ui-runtime-ready")); } catch (eHost2) { hostThrew = true; }
    assert(!hostThrew, "18.2e 未装主 UI（无 DoLGameUI）时静默返回，不抛错");
    assert(js.indexOf("background:#f5f0e0") === -1 && js.indexOf("background:#7a9b4f") === -1 && js.indexOf("background:#888") === -1, "18 源码无确认条旧内联硬编码色（f5f0e0/7a9b4f/888 已清除）");
    /* 18.2f A5：动效强度跟随系统设置与主 UI 动效开关。**零 JS** —— 两条 CSS 就够，故意不读 cap.reducedMotion。
       取证（index.js 原文）：cap.reducedMotion 的唯一来源是 d("(prefers-reduced-motion: reduce)")，
       即它是 matchMedia 的镜像；主 UI 启用标志是 html[data-dol-midnight]，动效开关是 html[data-dgu-visualMotion]。
       → 用镜像等于多一个会过期的真相源（还要自己监听 media query 变化），直接用原始判据才对。 */
    assert(mceCss.indexOf("@media (prefers-reduced-motion: reduce)") !== -1, "18.2f 系统减动效走媒体查询（等价 cap.reducedMotion，且不依赖主 UI 是否安装）");
    assert(mceCss.indexOf("animation:none!important") !== -1, "18.2f 减动效时关掉全部 animation");
    assert(mceCss.indexOf("transition:none!important") !== -1, "18.2f 减动效时关掉全部 transition");
    assert(mceCss.indexOf("html[data-dol-midnight]:not([data-dgu-visualMotion])") !== -1, "18.2f 主 UI 启用但玩家关掉动效开关时同样关动画（:not 判据，未装主 UI 时零匹配）");
    assert(mceCss.indexOf("#mce-toggle{animation:none!important") !== -1, "18.2f 覆盖星空悬浮球 3.5s 无限呼吸（#mce-toggle 是独立宿主，不在 #mce-root 内）");
    assert(mceCss.indexOf(".mce-anchor-prompt{animation:none!important") !== -1, "18.2f 覆盖锚定确认条（挂在 #story 下，独立宿主）");
    /* 18.2g A4：面板宽度/断点跟随主 UI 的 cap.layout。
       取证（index.js 原文）：layout = innerWidth<=600 ? mobile : innerWidth<=899 ? tablet : desktop。
       关键限制：主 UI **不把 layout 挂到 html 上**（MutationObserver 的 attributeFilter 只有
       data-dol-midnight / data-dgu-visual / data-dgu-visualGlass / data-dgu-visualMotion），
       所以 cap.layout 只是 getCapabilities() 调用瞬间的快照，必须自己监听 resize 重算。 */
    assert(js.indexOf("mce-host-mobile") !== -1, "18.2g A4 已落地 mce-host-mobile 类");
    assert(js.indexOf('capabilities.layout === "mobile"') !== -1, "18.2g 只在 cap.layout==='mobile' 时全屏（tablet/desktop 不动 430px 现状）");
    assert(js.indexOf('"resize"') !== -1, "18.2g 监听 resize —— cap.layout 是瞬时快照，主 UI 不把它挂成 DOM 信号，不重算就会在旋转/拖窗口后停在旧断点");
    assert(mceCss.indexOf("#mce-root.mce-host-mobile") !== -1, "18.2g 全屏规则挂在 #mce-root.mce-host-mobile（与现有 @media(max-width:520px) 分支取并集，不改原断点）");
    const mceRootG = document.getElementById("mce-root");
    const fakeCaps = (layout, throwIt) => {
      window.DoLGameUI = { ui: {
        getTheme: () => ({ id: "soft-wet", enabled: true, tokens: { ocean: "--dgu-accent", card: "--dgu-card", mist: "--dgu-secondary", radius: "--dgu-radius" } }),
        getCapabilities: () => { if (throwIt) { throw new Error("host caps unavailable"); } return { layout: layout }; }
      } };
    };
    fakeCaps("mobile", false);
    window.dispatchEvent(new window.Event("dol-ui-runtime-ready"));
    assert(mceRootG.classList.contains("mce-host-mobile"), "18.2g cap.layout=mobile → 实际挂上 mce-host-mobile");
    fakeCaps("desktop", false);
    window.dispatchEvent(new window.Event("dol-ui-runtime-ready"));
    assert(!mceRootG.classList.contains("mce-host-mobile"), "18.2g cap.layout=desktop → 类被摘掉（不是只挂不摘）");
    fakeCaps("mobile", true);
    let capsThrew = false;
    try { window.dispatchEvent(new window.Event("dol-ui-runtime-ready")); } catch (eCaps) { capsThrew = true; }
    assert(!capsThrew, "18.2g getCapabilities 抛错被吞掉，不冒泡（否则一次异常就废掉整个面板）");
    delete window.DoLGameUI;
    window.dispatchEvent(new window.Event("dol-ui-runtime-ready"));
    assert(!mceRootG.classList.contains("mce-host-mobile"), "18.2g 未装主 UI → 不挂全屏类，窄屏仍走原 @media(max-width:520px) 分支（对无主 UI 用户零影响）");
    api.setTheme("starry");
    api.showAnchorPrompt({ key: "__smoke2__", name: "测试锚定2" }, { location: "Room" });
    const ap18b = document.querySelector(".mce-anchor-prompt");
    assert(!!ap18b && ap18b.classList.contains("mce-theme-starry"), "18 星空主题下确认条跟随 .mce-theme-starry");
    api.hideAnchorPrompt();
    api.setTheme("gold");
    assert(!document.querySelector(".mce-anchor-prompt"), "18 hideAnchorPrompt → 确认条移除");
    /* 18.3 角色页搜索：input 过滤 → 分组计数/hint 匹配数；清空恢复 */
    api.renderCards();
    const charPane18 = document.querySelector('[data-pane="char"]');
    let cs18 = charPane18.querySelector(".mce-char-search");
    assert(!!cs18, "18 角色页搜索框存在（.mce-char-search，复用 .mce-search-inp）");
    assert(cs18.placeholder.indexOf("搜索角色") !== -1, "18 搜索框占位文案（placeholder 搜索角色）");
    cs18.value = "爱丽丝";
    cs18.dispatchEvent(new window.Event("input", { bubbles: true }));
    /* v2.2.5 搜索改 200ms 去抖：测试显式刷新一次取渲染结果；去抖与输入法组合保护由下方源码断言守护 */
    api.renderCards();
    assert(js.indexOf("mbCECharSearchTimer = setTimeout") !== -1, "18.3 搜索 200ms 去抖已落地（防每键全量重建）");
    assert(js.indexOf("compositionstart") !== -1 && js.indexOf("compositionend") !== -1, "18.3 输入法组合保护已落地（compositionstart/end 期间不重排）");
    assert(js.indexOf("mbCECharSearchRow") !== -1 && js.indexOf("mbCECharSearchMount(pane, searchRow)") !== -1, "18.3 搜索框节点常驻复用（不再随结果区销毁重建）");
    const modHead18 = charPane18.querySelector('.mce-grp[data-tcat="模组角色"] .mce-grp-t');
    assert(!!modHead18 && modHead18.textContent.indexOf("模组角色（1）") !== -1, "18 搜索「爱丽丝」→ 模组角色分区计数 1，实际 " + (modHead18 ? modHead18.textContent : "无"));
    assert(charPane18.textContent.indexOf("匹配 1 个") !== -1, "18 hint 显示「匹配 1 个」");
    cs18 = charPane18.querySelector(".mce-char-search");
    cs18.value = "";
    cs18.dispatchEvent(new window.Event("input", { bubbles: true }));
    api.renderCards();
    const modHead18b = charPane18.querySelector('.mce-grp[data-tcat="模组角色"] .mce-grp-t');
    assert(!!modHead18b && modHead18b.textContent.indexOf("模组角色（4）") !== -1, "18 清空搜索 → 恢复计数 4，实际 " + (modHead18b ? modHead18b.textContent : "无"));
    const st18b = JSON.parse(localStorage.getItem("mbCE_ui_state_v1") || "{}");
    assert(st18b.charFilter === "", "18 搜索词清空后 charFilter 持久化为空串");
  } catch (e18) {
    failures++;
    console.error("FAIL: 18 UI 优化测试异常：" + (e18 && e18.message ? e18.message : e18));
  }
  /* ---------- 19. v1.9.30 剧情直达触发：每场景行「直达触发」按钮 + directTriggerScene 链路 ---------- */
  try {
    /* 19.0 mock 引擎：捕获 Engine.play（startAnchoredReplay 内部调用点）；mock wikifier 记录 freeze/unfreeze */
    const playCalls = [];
    window.Engine = { play: function (name, pass) { playCalls.push(name); window.__mce_play_pass = pass; } };
    window.wikifier = function (n) { (window.__mce_wiki = window.__mce_wiki || []).push(n); };
    window.__mce_wiki = [];
    delete V.replayScene;
    /* 19.1 api 层：directTriggerScene 从 def 构造 P → startAnchoredReplay 开播（凯拉尔绑架） */
    V.scenes = {
      KylarAbduction: { name: "Kylar Abduction", startPassage: "Kylar Abduction Intro", passages: ["Kylar Abduction Intro", "Abduction", "Rescue Attempt", "Free Rescue"], unlocked: true }
    };
    const dr19 = api.directTriggerScene("KylarAbduction");
    assert(!!dr19 && dr19.ok === true, "19 api.directTriggerScene(KylarAbduction) 返回 ok（直达凯拉尔绑架），实际 " + JSON.stringify(dr19));
    assert(playCalls.indexOf("Kylar Abduction Intro") !== -1, "19 直达触发调用 Engine.play(入口段落 Kylar Abduction Intro)");
    assert(!!V.replayScene && V.replayScene.name === "Kylar Abduction" && V.replayScene.startPassage === "Kylar Abduction Intro", "19 V.replayScene 已设置（name/startPassage，进入播放态）");
    assert(V.replayScene.exitpassage === "Room", "19 exitpassage=当前段落（播完自动回原位），实际 " + (V.replayScene && V.replayScene.exitpassage));
    assert(V.replayScene.mbCE_direct === true, "19 直达重放带 mbCE_direct 标志（不走白名单中断）");
    assert(window.__mce_wiki.indexOf("freezePlayerStats") === -1, "19 直达不冻结数值（freezePlayerStats 未被调用，剧情效果真实生效）");
    /* 19.2 防重入：播放中再次直达被拒 */
    const dr19b = api.directTriggerScene("KylarAbduction");
    assert(!!dr19b && dr19b.ok === false && String(dr19b.message).indexOf("播放") !== -1, "19 播放中再次直达被拒（防重入），实际 " + JSON.stringify(dr19b));
    /* 19.3 无入口段落场景：def 无 startPassage → 拒绝且提示（先清播放态） */
    delete V.replayScene;
    V.scenes.NoEntry = { name: "无入口测试", unlocked: true };
    const dr19c = api.directTriggerScene("NoEntry");
    assert(!!dr19c && dr19c.ok === false && String(dr19c.message).indexOf("无入口") !== -1, "19 无 startPassage 场景直达被拒，实际 " + JSON.stringify(dr19c));
    /* 19.4 播放结束清理：模拟退出重放（replayScene 清除）→ 可再次直达 */
    delete V.replayScene;
    const dr19d = api.directTriggerScene("KylarAbduction");
    assert(!!dr19d && dr19d.ok === true, "19 播放结束后可再次直达（重看剧情），实际 " + JSON.stringify(dr19d));
    delete V.replayScene;
    delete V.scenes.NoEntry;
    /* 19.5–19.8 UI：剧情页渲染 → 场景行「直达触发」按钮存在且可用。
       场景数据由本段自己构造（19.1 的 V.scenes.KylarAbduction），与是否装原版 HTML 无关 ——
       原先的 HAS_GAME_HTML 门是过保守的遗留守卫，CI 上白跳了 4 条断言，现无条件执行。 */
    {
    /* 19.5 UI：剧情页渲染 → 场景行「直达触发」按钮存在且可用 */
    clickTabSafe("scenes");
    const pane19 = document.querySelector('[data-pane="scenes"]');
    const row19 = pane19 ? Array.prototype.slice.call(pane19.querySelectorAll(".mce-stage")).find(function (r) { return r.textContent.indexOf("Kylar Abduction") !== -1; }) : null;
    assert(!!row19, "19 剧情页渲染出凯拉尔绑架场景行（Kylar Abduction）");
    const dtBtn19 = row19 ? Array.prototype.slice.call(row19.querySelectorAll("button")).find(function (b) { return b.textContent === "直达触发"; }) : null;
    assert(!!dtBtn19 && !dtBtn19.disabled, "19 场景行「直达触发」按钮存在且可用（非播放中）");
    /* 19.6 点击按钮 → 触发播放（Engine.play + replayScene） */
    playCalls.length = 0;
    dtBtn19.click();
    assert(playCalls.indexOf("Kylar Abduction Intro") !== -1, "19 点击「直达触发」→ Engine.play 被调用（入口段落）");
    assert(!!V.replayScene && V.replayScene.name === "Kylar Abduction", "19 点击按钮后 V.replayScene 设置（进入播放态）");
    /* 19.7 播放中重渲染 → 按钮禁用（title 提示「正在播放剧情」） */
    clickTabSafe("scenes");
    const pane19b = document.querySelector('[data-pane="scenes"]');
    const dtBtn19b = pane19b ? Array.prototype.slice.call(pane19b.querySelectorAll("button")).find(function (b) { return b.textContent === "直达触发"; }) : null;
    assert(!!dtBtn19b && dtBtn19b.disabled && String(dtBtn19b.title).indexOf("播放") !== -1, "19 播放中重渲染直达按钮禁用（title 提示正在播放剧情），实际 title=" + (dtBtn19b ? dtBtn19b.title : "无"));
    /* 19.8 播放结束 → 按钮恢复可用 */
    delete V.replayScene;
    clickTabSafe("scenes");
    const pane19c = document.querySelector('[data-pane="scenes"]');
    const dtBtn19c = pane19c ? Array.prototype.slice.call(pane19c.querySelectorAll("button")).find(function (b) { return b.textContent === "直达触发"; }) : null;
    assert(!!dtBtn19c && !dtBtn19c.disabled, "19 播放结束重渲染直达按钮恢复可用");
    }
    /* 19.9 重开直达（走完可重看）→ 直达语义：mbCE_direct + 不冻结数值 */
    const dr19e = api.directTriggerScene("KylarAbduction");
    assert(!!dr19e && dr19e.ok === true, "19 直达结束后可再次直达（重看剧情），实际 " + JSON.stringify(dr19e));
    assert(!!V.replayScene && V.replayScene.mbCE_direct === true, "19 直达重放 mbCE_direct 标志保留");
    assert(window.__mce_wiki.indexOf("freezePlayerStats") === -1, "19 直达全程不冻结数值（freezePlayerStats 始终未调用）");
    /* 19.10 实机 bug 核心回归：剧情分支段跳转（玩家选任意选项）→ 不被判出口、不跳回原地点。
       修复前：dest ∉ passages 白名单 → 链外出口判定清 replayScene + 改 dest 回触发点（牛津街） */
    const paA = { name: "Kylar Abduction Angry" };
    api.onPassageOverride(paA);
    assert(!!V.replayScene, "19 选选项去分支段（白名单外）→ replayScene 保留（不跳回原地点）");
    assert(Array.isArray(V.replayScene.passages) && V.replayScene.passages.indexOf("Kylar Abduction Angry") !== -1, "19 分支段动态并入白名单（防原版 redirect 改写）");
    assert(paA.name === "Kylar Abduction Angry", "19 分支段 dest 未被改写为原位（剧情继续流转）");
    /* 19.11 原版 redirect 兼容：并入后 passages.includes(dest) 命中 → 原版 checkPassages（L31697）放行 */
    assert(V.replayScene.passages.includes("Kylar Abduction Angry"), "19 原版 redirect 判据 passages.includes 现命中 → 不再改 Scene Viewer End");
    /* 19.12 走完剧情：出口段（当前段源码含 <<endevent>>/<<badEndTrackingEnd>>）点 Next 跳普通段
       → 清理重放状态但保留 dest（剧情自然回主循环 = 走完正常发展） */
    const savedPassage19 = global.State.passage;
    const savedStory19 = global.Story;
    global.State.passage = "Kylar Abduction Release 4";
    global.Story = global.Story || {};
    global.Story.get = function () { return { source: "<<link [[Next|Danube Street]]>><<endevent>><<badEndTrackingEnd \"Kylar Abduction\" { reason: \"kylarAbductionReleased\" }>><</link>>" }; };
    const paB = { name: "Danube Street" };
    api.onPassageOverride(paB);
    assert(!V.replayScene, "19 出口段点 Next → replayScene 清理（剧情已结束）");
    assert(paB.name === "Danube Street", "19 出口 dest 保留（剧情自然回 Danube Street，走完正常发展）");
    global.State.passage = savedPassage19;
    if (savedStory19) { global.Story = savedStory19; } else { delete global.Story; }
    /* 19.12a 多段出口剧情：出口段（含 <<endevent>>）Next 指向剧情内段（白名单内）→ 不清理、放行（剧情继续流转） */
    const dr19g = api.directTriggerScene("KylarAbduction");
    assert(!!dr19g && dr19g.ok === true, "19 再次直达开播（19.12a 前置），实际 " + JSON.stringify(dr19g));
    const savedPassage19b = global.State.passage;
    const savedStory19b = global.Story;
    global.State.passage = "Kylar Abduction Release 4";
    global.Story = global.Story || {};
    global.Story.get = function () { return { source: "<<link [[Next|Abduction]]>><<endevent>><<badEndTrackingEnd \"Kylar Abduction\" { reason: \"kylarAbductionReleased\" }>><</link>>" }; };
    const paB2 = { name: "Abduction" };
    api.onPassageOverride(paB2);
    assert(!!V.replayScene, "19 出口段 Next 到剧情内段（白名单内）→ replayScene 保留（剧情继续，不误判出口）");
    assert(paB2.name === "Abduction", "19 剧情内 dest 未被改写");
    global.State.passage = savedPassage19b;
    if (savedStory19b) { global.Story = savedStory19b; } else { delete global.Story; }
    delete V.replayScene;
    /* 19.14 实机 bug（v1.9.30.002）：学校检查剧情（SchoolInspection）出口段 Next 回 startPassage → 必须清理。
       修复前：出口段含 <<endevent>> 但 dest === startPassage 被 (b) 排除 → replayScene 残留 → 剧情页全部
       「直达触发」按钮永久禁用（title 正在播放剧情）。修复：出口段一律判定剧情结束（dest 在白名单内仍由
       19.12a 保护放行；dest=startPassage ∉ 白名单 / 剧情外段 → 清理 + 保留 dest 落主循环）。 */
    V.scenes.SchoolInspectionBreast = {
      name: "School Inspection - Breast", startPassage: "Science Lesson",
      passages: ["Breast Inspection", "Breast Inspection Comply", "Breast Inspection Flaunt", "Breast Inspection Flat Flaunt", "Breast Inspection Protest", "Breast Inspection End"],
      unlocked: true
    };
    const dr19h = api.directTriggerScene("SchoolInspectionBreast");
    assert(!!dr19h && dr19h.ok === true, "19 直达开播学校检查-胸部（19.14 前置），实际 " + JSON.stringify(dr19h));
    assert(!!V.replayScene && V.replayScene.startPassage === "Science Lesson", "19 SchoolInspection startPassage=Science Lesson（∉ passages 白名单）");
    const savedPassage19c = global.State.passage;
    const savedStory19c = global.Story;
    global.State.passage = "Breast Inspection End";
    global.Story = global.Story || {};
    global.Story.get = function () { return { source: "<<link [[Next|Science Lesson]]>><<endevent>><</link>>" }; };
    const paB3 = { name: "Science Lesson" };
    api.onPassageOverride(paB3);
    assert(!V.replayScene, "19 学校检查出口段（<<endevent>>）Next 回 startPassage → replayScene 清理（修复直达按钮永久禁用）");
    assert(paB3.name === "Science Lesson", "19 出口 dest 保留（玩家落 Science Lesson 课堂主循环，不跳回触发点）");
    global.State.passage = savedPassage19c;
    if (savedStory19c) { global.Story = savedStory19c; } else { delete global.Story; }
    /* 19.14b 清理后重渲染：剧情页该行「直达触发」按钮恢复可用（title 不再是「正在播放剧情」）。
       场景行同样由本段构造（V.scenes.SchoolInspectionBreast）→ 无条件执行。 */
    {
    clickTabSafe("scenes");
    const pane19d = document.querySelector('[data-pane="scenes"]');
    const schoolHead19 = pane19d ? Array.prototype.slice.call(pane19d.querySelectorAll(".mce-grp-t")).find(function (h) { return h.textContent.indexOf("学校") !== -1; }) : null;
    if (schoolHead19) { schoolHead19.click(); } else if (pane19d) { Array.prototype.slice.call(pane19d.querySelectorAll(".mce-grp-t")).forEach(function (h) { h.click(); }); } /* 学校组默认收起（懒渲染），先展开再找行 */
    const row19d = pane19d ? Array.prototype.slice.call(pane19d.querySelectorAll(".mce-stage")).find(function (r) { return r.textContent.indexOf("School Inspection - Breast") !== -1; }) : null;
    const dtBtn19d = row19d ? Array.prototype.slice.call(row19d.querySelectorAll("button")).find(function (b) { return b.textContent === "直达触发"; }) : null;
    assert(!!dtBtn19d && !dtBtn19d.disabled && String(dtBtn19d.title).indexOf("正在播放剧情") === -1, "19 学校检查剧情播完 → 直达按钮恢复可用（title 非「正在播放剧情」），实际 title=" + (dtBtn19d ? dtBtn19d.title : "无"));
    }
    delete V.scenes.SchoolInspectionBreast;
    delete V.replayScene;
    /* 19.15 迭代优化（v1.9.30.003）：出口段 Next 回触发点（exitDest）→ 必须清理。
       实证：玩家在 Danube Street 触发凯拉尔绑架直达（exitpassage=Danube Street），出口段
       "Kylar Abduction Release 4"（含 <<endevent>>+<<badEndTrackingEnd>>）Next 回 Danube Street=exitDest，
       旧 (b) 的「dest !== exitDest」排除把它当剧情未结束 → replayScene 残留 → 直达按钮永久禁用。
       修复：出口段一律以「当前段含结束信号」为准（rpExit 白名单保护保留），dest=exitDest 同样清理。 */
    const dr19i = api.directTriggerScene("KylarAbduction");
    assert(!!dr19i && dr19i.ok === true, "19 直达开播凯拉尔绑架（19.15 前置），实际 " + JSON.stringify(dr19i));
    const savedPassage19d = global.State.passage;
    const savedStory19d = global.Story;
    global.State.passage = "Kylar Abduction Release 4";
    global.Story = global.Story || {};
    global.Story.get = function () { return { source: "<<endevent>><<badEndTrackingEnd>><<link [[Next|Room]]>><</link>>" }; };
    const paB4 = { name: "Room" };
    api.onPassageOverride(paB4);
    assert(!V.replayScene, "19 出口段（<<endevent>>）Next 回触发点 exitDest → replayScene 清理（防 Danube Street 直达残留）");
    assert(paB4.name === "Room", "19 出口 dest 保留（玩家落触发点，剧情结束语义）");
    global.State.passage = savedPassage19d;
    if (savedStory19d) { global.Story = savedStory19d; } else { delete global.Story; }
    /* 19.16 迭代优化（v1.9.30.003）：分支段（无 endevent）Next 回触发点（exitDest）→ 必须清理。
       玩家在触发点中途从剧情分支段返回原位（剧情退出）→ 清理重放，防残留；须在并入白名单之前判定
       （exitDest 非剧情链段，不应被并入）。 */
    const dr19h2 = api.directTriggerScene("KylarAbduction");
    assert(!!dr19h2 && dr19h2.ok === true, "19 再次直达开播（19.16 前置），实际 " + JSON.stringify(dr19h2));
    const savedPassage19e = global.State.passage;
    const savedStory19e = global.Story;
    global.State.passage = "Kylar Abduction Intro";
    global.Story = global.Story || {};
    global.Story.get = function () { return { source: "<<link [[Next|Room]]>><</link>>" }; };
    const paB5 = { name: "Room" };
    api.onPassageOverride(paB5);
    assert(!V.replayScene, "19 分支段（无 endevent）Next 回触发点 exitDest → replayScene 清理（防中途返回残留）");
    assert(paB5.name === "Room", "19 返回 dest 保留");
    global.State.passage = savedPassage19e;
    if (savedStory19e) { global.Story = savedStory19e; } else { delete global.Story; }
    delete V.replayScene;
    /* 19.13 场景查看器 UI 兜底：直达被 redirect 落到 Scene Viewer End → 清理 + 回原位（exitpassage） */
    const dr19f = api.directTriggerScene("KylarAbduction");
    assert(!!dr19f && dr19f.ok === true, "19 再次直达开播（19.13 前置），实际 " + JSON.stringify(dr19f));
    const paC = { name: "Scene Viewer End" };
    api.onPassageOverride(paC);
    assert(!V.replayScene, "19 直达落到 Scene Viewer End → 清理重放");
    assert(paC.name === "Room", "19 Scene Viewer End 兜底回原位（exitpassage=Room），实际 " + paC.name);
    delete V.replayScene;
    /* 19.17 穷举回归（v1.9.30.003 提分项）：地点 × 出口组合矩阵。
       数据源 tests/data/direct_exit_matrix.json —— tools/gen_direct_exit_matrix.py 从原版 HTML
       （110 场景 def / 16087 段 / 355 个链内含结束信号段）解析生成 2080 条 (场景, 当前段, Next 目标)
       组合；期望值由生成器内独立规则判定器 R1-R6 给出，与 07f-pins.js 实现构成双实现交叉验证：
         R1 出口段(dest∉链)→clear  R2 出口段(dest∈链)→keep  R3 无信号段(dest=触发点槽位)→clear
         R4 无信号段(dest∈链)→keep  R5 无信号段(dest∉链)→push 并入白名单  R6 Scene Viewer→clear+回原位
       覆盖 .002 只测「出口≠触发点」单路径的盲区：R3 全 110 场景 × 每段逐一跑到，实机才暴露的
       残留洞（如 Danube Street 触发凯拉尔）在 CI 即被拦截。表缺失 → SKIP（不误报），表存在 → 必须全绿。 */
    const mxPath19 = path.join(__dirname, "data", "direct_exit_matrix.json");
    let mx19 = null, scenes19 = null, cases19 = null; /* 提升到块外：19.18/19.19/19.20 复用同一份解析结果，避免重复读 1MB JSON */
    if (!fs.existsSync(mxPath19)) {
      console.log("SKIP: 19.17 穷举矩阵表缺失（先跑 python tools/gen_direct_exit_matrix.py）");
    } else {
      mx19 = JSON.parse(fs.readFileSync(mxPath19, "utf8"));
      scenes19 = mx19.scenes || {};
      cases19 = mx19.cases || [];
      /* 判据升级（v1.9.30.004）：段「含结束信号」= 源码字面 OR 段内直接调用「定义体内含 <<endevent>> 的
         widget」（depth=1）。mock 必须提供 widget 定义载体，否则实现退化为字面判据 → 94 条 depth=1 出口段
         会被误判 push（假红）。这里按矩阵 indirectVia 名单动态生成一份 widget 定义段落。 */
      const wName19 = new Set();
      cases19.forEach(function (c) { (c.indirectVia || []).forEach(function (n) { wName19.add(n); }); });
      const wSrc19 = Array.from(wName19).map(function (n) { return '<<widget "' + n + '">><<endevent>><</widget>>'; }).join("\n");
      global.Story = global.Story || {};
      const wSaved19f = global.Story.passages;
      global.Story.passages = [{ name: "__mce_widget_defs_19", text: wSrc19 }];
      api.resetWidgetEndSignalCache();
      const bad19 = [];
      const stat19 = {};
      V.daily = (typeof V.daily === "object" && V.daily) ? V.daily : {};
      V.scenes = (typeof V.scenes === "object" && V.scenes) ? V.scenes : {};
      const savedPassage19f = global.State.passage;
      const savedStory19f = global.Story;
      window.__mce_wiki = []; /* 清空 wikifier 调用记录：direct 路径不应触发 unfreeze（见下方断言） */
      for (let ci19 = 0; ci19 < cases19.length; ci19++) {
        const cs19 = cases19[ci19];
        const sc19 = scenes19[cs19.scene];
        if (!sc19) { bad19.push(cs19.id + " 场景表缺失"); continue; }
        V.replayScene = { mbCE_direct: true, passages: sc19.passages.slice(), exitpassage: mx19.meta.exitSlot, startPassage: sc19.startPassage };
        V.mbCE_replayOnce = { key: cs19.scene }; /* 实现前置条件：MOD 触发标记为真才进入判定（否则按原版手动重放直接 return） */
        global.State.passage = cs19.curPassage;
        global.Story = global.Story || {};
        /* 三类段源码：字面含信号 / 仅段内调用含信号 widget（indirectVia）/ 无任何信号。
           第三类之外必须让实现能真正"看到"间接信号，否则等于没测到新判据。 */
        const via19 = (cs19.curHasEndIndirect && Array.isArray(cs19.indirectVia) && cs19.indirectVia.length)
          ? ("<<" + cs19.indirectVia[0] + ">>") : "";
        global.Story.get = function () {
          return {
            source: cs19.curHasEnd
              ? "<<endevent>><<badEndTrackingEnd>><<link [[Next|X]]>><</link>>"
              : (via19 + "<<link [[Next|X]]>><</link>>")
          };
        };
        const pa19 = { name: cs19.dest };
        api.onPassageOverride(pa19);
        let ok19 = false, act19 = "";
        const rp19 = V.replayScene;
        /* 清理完整性：清 replayScene 之外还必须清掉触发标记，否则剧情页直达按钮仍被禁用（v1.9.30 实机症状） */
        const pend19 = (V.mbCE_replayOnce !== undefined) || (V.mbCE_replayPending !== undefined);
        const pendMsg19 = pend19 ? " 清理不完整（mbCE_replayOnce/mbCE_replayPending 残留 → 按钮仍禁用）" : "";
        if (cs19.expect === "clear") {
          ok19 = !rp19 && pa19.name === cs19.dest && !pend19;
          act19 = (rp19 ? "replayScene 残留" : "") + (pa19.name !== cs19.dest ? " dest 被改写→" + pa19.name : "") + pendMsg19;
        } else if (cs19.expect === "clear_return") {
          ok19 = !rp19 && pa19.name === mx19.meta.exitSlot && !pend19;
          act19 = (rp19 ? "replayScene 残留" : "") + (pa19.name !== mx19.meta.exitSlot ? " name=" + pa19.name : "") + pendMsg19;
        } else if (cs19.expect === "keep") {
          ok19 = !!rp19 && pa19.name === cs19.dest;
          act19 = (!rp19 ? "replayScene 被清" : "") + (pa19.name !== cs19.dest ? " dest 被改写→" + pa19.name : "");
        } else if (cs19.expect === "push") {
          ok19 = !!rp19 && Array.isArray(rp19.passages) && rp19.passages.indexOf(cs19.dest) !== -1;
          act19 = (!rp19 ? "replayScene 被清" : ((!rp19.passages || rp19.passages.indexOf(cs19.dest) === -1) ? " dest 未并入白名单" : ""));
        } else {
          act19 = "未知期望 " + cs19.expect;
        }
        stat19[cs19.rule] = stat19[cs19.rule] || { pass: 0, fail: 0 };
        if (ok19) { stat19[cs19.rule].pass++; }
        else { stat19[cs19.rule].fail++; bad19.push(cs19.id + " [expect=" + cs19.expect + "/" + cs19.rule + "] " + act19); }
      }
      global.State.passage = savedPassage19f;
      if (savedStory19f) { global.Story = savedStory19f; } else { delete global.Story; }
      /* 还原 widget 定义载体并重置判据缓存，避免污染后续 19.18/19.19/19.20 与其它块 */
      if (global.Story) { global.Story.passages = wSaved19f; }
      api.resetWidgetEndSignalCache();
      delete V.replayScene;
      /* direct 路径在进入时就不冻结数值（startAnchoredReplay 对 P.direct 跳过 freeze），因此清理阶段
         也不得调用 unfreeze——误调会把冻结快照恢复回去，造成数值跳变（v1.9.30 实机修复点）。 */
      const unfr19 = (window.__mce_wiki || []).filter(function (n) { return n === "unfreezePlayerStats"; }).length;
      assert(unfr19 === 0, "19.17 direct 路径清理不触发 unfreeze（wikifier(unfreezePlayerStats) 实际调用 " + unfr19 + " 次，应为 0）");
      const rules19 = ["R1", "R2", "R3", "R4", "R5", "R6"];
      const summary19 = rules19.map(function (r) {
        const s = stat19[r] || { pass: 0, fail: 0 };
        return r + " " + s.pass + "/" + (s.pass + s.fail);
      }).join(", ");
      /* P2：规模不再硬编码 2080（判据升级后矩阵会变），改为「与 meta 自洽 + 不退化下限」双锁：
         meta.caseCount 与 cases 实际长度必须相等（生成器自洽）；同时给下限，防止生成器退化成空表后全绿假象。 */
      assert(cases19.length === mx19.meta.caseCount, "19.17 矩阵规模与 meta 自洽（meta " + mx19.meta.caseCount + " 条 / 实际 " + cases19.length + " 条）");
      assert(cases19.length >= 2000, "19.17 矩阵规模未退化（下限 2000 条，实际 " + cases19.length + " 条；110 场景/16087 段解析）");
      assert(bad19.length === 0, "19.17 地点×出口穷举全绿 [" + summary19 + "]，失配 " + bad19.length + (bad19.length ? "：\n      " + bad19.slice(0, 15).join("\n      ") : ""));
      /* 强化锚点：.003 实机 bug 的两类组合必须各自被覆盖到（防生成器退化成空表后"全绿"假象） */
      const coversR3Exit19 = cases19.some(function (c) { return c.rule === "R3" && c.scene === "KylarAbduction"; });
      const coversR1Exit19 = cases19.some(function (c) { return c.rule === "R1" && c.scene === "SchoolInspectionBreast"; });
      assert(coversR3Exit19 && coversR1Exit19, "19.17 关键组合在表内（凯拉尔 R3 返回触发点 / 学校检查 R1 出口段），实际 " + coversR3Exit19 + "/" + coversR1Exit19);
    }
    /* 19.17b v2.3.7 实机回归：凯拉尔庄园秘密 5 段线性链，末段 <<endevent>> 被翻译/第三方改写删掉时，
       旧实现只看当前段源码 → 判不出出口 → replayScene 永久残留、存档被锁。 */
    (function () {
      const chain19b = ["Manor Kylar Secret", "Manor Kylar Secret 2", "Manor Kylar Secret 3", "Manor Kylar Secret 4", "Manor Kylar Secret 5"];
      const savedP19b = global.State.passage;
      const savedStory19b = global.Story;
      const savedReplay19b = V.replayScene;
      const savedOnce19b = V.mbCE_replayOnce;
      const savedPending19b = V.mbCE_replayPending;
      global.Story = global.Story || {};
      const baseGet19b = function (name) {
        const i = chain19b.indexOf(name);
        if (i >= 0 && i < chain19b.length - 1) { return { source: "<<link [[Next|" + chain19b[i + 1] + "]]>><</link>>" }; }
        if (i === chain19b.length - 1) { return { source: "<<link [[Next|Manor Kylar Room]]>><</link>>" }; }
        return { source: "" };
      };
      global.Story.get = baseGet19b;
      V.replayScene = { mbCE_direct: true, name: "Kylar Manor Secret", startPassage: chain19b[0], passages: chain19b.slice(), exitpassage: "Room" };
      V.mbCE_replayOnce = true;
      global.State.passage = "Room";
      api.onPassageOverride({ name: chain19b[0] });
      for (let i19b = 1; i19b < chain19b.length; i19b++) {
        global.State.passage = chain19b[i19b - 1];
        api.onPassageOverride({ name: chain19b[i19b] });
      }
      global.State.passage = chain19b[chain19b.length - 1];
      const pa19b = { name: "Manor Kylar Room" };
      api.onPassageOverride(pa19b);
      assert(!V.replayScene, "19.17b 末段无 endevent（翻译删宏）仍清 replayScene");
      assert(pa19b.name === "Manor Kylar Room", "19.17b 出口 dest 保留");
      assert(V.mbCE_replayOnce === undefined, "19.17b 重放标记同步清理");
      /* 分支段被并入白名单后，不能把后续真实出口永久当成链内段 */
      V.replayScene = { mbCE_direct: true, name: "Kylar Manor Secret", startPassage: chain19b[0], passages: chain19b.slice(), exitpassage: "Room" };
      V.mbCE_replayOnce = true;
      global.State.passage = "Room";
      api.onPassageOverride({ name: chain19b[0] });
      global.State.passage = chain19b[0];
      api.onPassageOverride({ name: chain19b[1] });
      global.State.passage = chain19b[1];
      api.onPassageOverride({ name: chain19b[2] });
      global.Story.get = function (name) {
        if (name === chain19b[2]) { return { source: "<<link [[Branch|Branch X]]>><</link>>" }; }
        return baseGet19b(name);
      };
      global.State.passage = chain19b[2];
      api.onPassageOverride({ name: "Branch X" });
      global.Story.get = function (name) {
        if (name === "Branch X") { return { source: "<<link [[Back|Manor Kylar Secret 3]]>><</link>>" }; }
        return baseGet19b(name);
      };
      global.State.passage = "Branch X";
      api.onPassageOverride({ name: chain19b[2] });
      global.State.passage = chain19b[2];
      api.onPassageOverride({ name: chain19b[3] });
      global.State.passage = chain19b[3];
      api.onPassageOverride({ name: chain19b[4] });
      global.State.passage = chain19b[4];
      const pa19b2 = { name: "Manor Kylar Room" };
      api.onPassageOverride(pa19b2);
      assert(!V.replayScene, "19.17b 追加分支后仍能识别真实出口（白名单污染回归）");
      /* 任意「直达」必须先中止旧重放，否则玩家点场景直达也只是在旧重放里换段 */
      const savedEngine19b = window.Engine;
      const played19b = [];
      window.Engine = { play: function (name) { played19b.push(name); } };
      const savedHas19b = global.Story.has;
      global.Story.has = function (name) { return name === "Manor Kylar Secret"; };
      V.replayScene = { mbCE_direct: true, name: "测试重放", startPassage: "Manor Kylar Secret", passages: ["Manor Kylar Secret"], exitpassage: "Room" };
      V.mbCE_replayOnce = true;
      api.teleportTo("Manor Kylar Secret");
      assert(!V.replayScene, "19.17b 任意直达前先中止旧重放");
      assert(played19b.indexOf("Manor Kylar Secret") !== -1, "19.17b 中止旧重放后仍执行本次直达，实际 " + JSON.stringify(played19b));
      window.Engine = savedEngine19b;
      global.Story.has = savedHas19b;
      global.State.passage = savedP19b;
      if (savedStory19b) { global.Story = savedStory19b; } else { delete global.Story; }
      V.replayScene = savedReplay19b;
      V.mbCE_replayOnce = savedOnce19b;
      V.mbCE_replayPending = savedPending19b;
    })();
    /* 19.18 矩阵新鲜度护栏：矩阵是原版 HTML 的快照产物，HTML 版本更新/场景段改名后不重生成 → 回归跑的是
       过期数据（规模自洽也可能"全绿"假象）。meta.source 存在且可读时按字节数比对，不一致即失败并提示重生成。 */
    const mxPath19b = path.join(__dirname, "data", "direct_exit_matrix.json");
    if (fs.existsSync(mxPath19b)) {
      const meta19b = (mx19 && mx19.meta) || JSON.parse(fs.readFileSync(mxPath19b, "utf8")).meta || {};
      if (meta19b.source && fs.existsSync(meta19b.source)) {
        const bytes19b = fs.statSync(meta19b.source).size;
        /* 字节数比对挡不住「内容改但长度不变」的替换（等长改写/换字），SHA256 才能证明矩阵对应哪一版 HTML */
        if (meta19b.srcHash) {
          const sha19 = require("crypto").createHash("sha256").update(fs.readFileSync(meta19b.source)).digest("hex");
          assert(sha19 === meta19b.srcHash, "19.18 矩阵与原版 HTML 同步（SHA256 " + meta19b.srcHash.slice(0, 12) + "… / 实际 " + sha19.slice(0, 12) + "…，" + bytes19b + " B；不一致请重跑 python tools/gen_direct_exit_matrix.py）");
        } else {
          assert(bytes19b === meta19b.htmlBytes, "19.18 矩阵与原版 HTML 同步（meta " + meta19b.htmlBytes + " B / 实际 " + bytes19b + " B，不一致请重跑 python tools/gen_direct_exit_matrix.py）");
        }
      } else {
        console.log("SKIP: 19.18 原版 HTML 不在本机，跳过矩阵新鲜度比对（矩阵快照 " + (meta19b.htmlBytes || "?") + " B，source=" + (meta19b.source || "?") + "）");
      }
    }
    /* 19.19 间接结束信号已纳入判定：段内字面无 <<endevent>>，但直接调用了内部含 <<endevent>> 的 widget
       （endcombat / kylar_abduction_end / endconfession 等 365 个）。v1.9.30.004 起两端判据升级为
       「字面 OR depth=1 间接」，这类段不再判 R5(push) → 不许出现 R5 残留（残留即判据回退，
       replayScene 残留 = v1.9.30 实机 bug 的同构复发）。本块锁「数据一致性 + 零残留 + 判据同源」。 */
    if (mx19 && cases19) {
      const ind19 = cases19.filter(function (c) { return c.curHasEndIndirect; });
      assert(ind19.length === mx19.meta.indirectEndCaseCount, "19.19 间接结束信号字段与 meta 一致（矩阵 " + ind19.length + " 条 / meta " + mx19.meta.indirectEndCaseCount + " 条）");
      assert(mx19.meta.indirectEndPassages >= 151, "19.19 间接结束信号段数不低于基线 151（实际 " + mx19.meta.indirectEndPassages + "；下降说明 widget 解析能力退化）");
      /* 判据升级的核心回归：间接结束信号段不得再落 R5（历史 94 条 depth=1 正是此偏差） */
      const drift19 = ind19.filter(function (c) { return !c.destIsExitSlot && c.rule === "R5"; });
      assert(drift19.length === 0, "19.19 间接结束信号段零 R5 残留（实际 " + drift19.length + " 条；≥1 说明判据回退到字面判定，历史 94 条偏差会复发）");
      /* 判据同源护栏：有效结束信号段数必须 = 字面段数 + 间接段数（两侧都不许漏算/重复算） */
      const effSum19 = mx19.meta.chainEndSignalPassages + mx19.meta.indirectEndPassages;
      assert(mx19.meta.effEndSignalPassages === effSum19, "19.19 有效结束信号段数自洽（eff " + mx19.meta.effEndSignalPassages + " = 字面 " + mx19.meta.chainEndSignalPassages + " + 间接 " + mx19.meta.indirectEndPassages + "）");
      /* 间接段必须有对外可见的调用证据（indirectVia 非空），否则字段语义被破坏 */
      const badVia19 = ind19.filter(function (c) { return !(c.indirectVia && c.indirectVia.length); });
      assert(badVia19.length === 0, "19.19 间接段均携带 indirectVia 证据（缺失 " + badVia19.length + " 条：" + badVia19.slice(0, 3).map(function (c) { return c.id; }).join(", ") + "）");
    } else {
      console.log("SKIP: 19.19 矩阵缺失，跳过间接结束信号审计");
    }
    /* 19.20 多跳序列回归：19.17 每条都是「干净初始白名单 + 单跳」，测不到运行时白名单累积后
       被再次使用的情形（push 会改 rpExit，进而改变后续 inChain 判定与清理时机）。
       用真实场景串一次「链内 keep → 链外分支 push → 回触发点 clear → 重复调用幂等」。 */
    if (mx19 && scenes19) {
      const scA19 = scenes19.MoorFlower;
      if (!scA19) {
        console.log("SKIP: 19.20 MoorFlower 场景不在矩阵内，跳过多跳序列");
      } else {
        const savedPassage19g = global.State.passage;
        const savedStory19g = global.Story;
        V.replayScene = { mbCE_direct: true, passages: scA19.passages.slice(), exitpassage: "Moor", startPassage: scA19.startPassage };
        V.mbCE_replayOnce = { key: "MoorFlower" };
        global.State.passage = scA19.startPassage;
        global.Story = global.Story || {};
        global.Story.get = function () { return { source: "<<link [[Next|X]]>><</link>>" }; }; /* 无结束信号的链内段 */
        const len19a = V.replayScene.passages.length;
        const pa19a = { name: "Moor Plant Sex" }; /* 该场景 Next 目标之一、但不在白名单链内 → 应 push 并入 */
        api.onPassageOverride(pa19a);
        const len19b = V.replayScene && Array.isArray(V.replayScene.passages) ? V.replayScene.passages.length : -1;
        assert(len19b === len19a + 1 && V.replayScene.passages.indexOf("Moor Plant Sex") !== -1,
          "19.20 序列1 链外分支段并入白名单（白名单 " + len19a + "→" + len19b + " 段）");
        const pa19b = { name: "Moor" }; /* 回触发点（= exitpassage）→ 应整体清理 */
        api.onPassageOverride(pa19b);
        assert(!V.replayScene && V.mbCE_replayOnce === undefined && pa19b.name === "Moor",
          "19.20 序列2 白名单累积后回触发点仍能清理（replayScene=" + !!V.replayScene + " / 标记=" + (V.mbCE_replayOnce !== undefined) + "）");
        const pa19c = { name: "Moor" }; /* 清理后重复调用：不得崩、不得改写 dest */
        let idem19 = true;
        try { api.onPassageOverride(pa19c); idem19 = (pa19c.name === "Moor" && !V.replayScene); }
        catch (e) { idem19 = false; console.error("19.20 幂等调用抛错: " + (e && e.message)); }
        assert(idem19, "19.20 序列3 清理后重复调用幂等（不崩、不改写 dest）");
        global.State.passage = savedPassage19g;
        if (savedStory19g) { global.Story = savedStory19g; } else { delete global.Story; }
        delete V.replayScene;
        delete V.mbCE_replayOnce;
      }
    }
    /* 19.21 判据只在有效代码上生效（注释剔除）：原文有 4 段的 <<endevent 仅存在于块注释、
       1 个 widget（checkEventNPC）的信号仅在 <!-- --> 里。若把注释当信号，这些段会被提前判「剧情已结束」
       → 直接清锁（还剩可选链接的剧情被中断）。本块用纯函数口锁住三种噪声形态 + widget 表同步口径。 */
    try {
      const sig19n = api.srcHasEndSignal;
      assert(typeof sig19n === "function", "19.21 判据自检口已导出（srcHasEndSignal）");
      if (typeof sig19n === "function") {
        /* 形态 A：块注释里的信号不算 */
        assert(sig19n("段正文 /* <<endevent>> */ 结束") === false,
          "19.21 块注释里的 <<endevent>> 不算信号（实测 Pirate Deck 等 4 段即此形态）");
        /* 形态 B：HTML 注释里的信号不算 */
        assert(sig19n("段正文 <!-- <<endevent phaseless>> --> 结束") === false,
          "19.21 HTML 注释里的 <<endevent>> 不算信号（实测 checkEventNPC 即此形态）");
        /* 形态 C：真信号仍然命中（防止剔除过度把真信号也吃掉） */
        assert(sig19n("段正文 <<endevent>> 结束") === true,
          "19.21 有效代码里的 <<endevent>> 仍判为信号（剔除不得误伤）");
        /* 形态 D：widget 定义体只有注释信号 → 调用它的段不算含信号（与生成器同一口径） */
        if (global.Story && global.Story.passages) {
          const saved19h = global.Story.passages;
          const arr19h = Array.isArray(saved19h) ? saved19h.slice() : [];
          arr19h.push({
            name: "mbCE_test_comment_widget",
            text: '<<widget "wOnlyComment">><!-- <<endevent --><</widget>>'
          });
          global.Story.passages = arr19h;
          api.resetWidgetEndSignalCache();
          assert(sig19n("<<wOnlyComment>>") === false,
            "19.21 定义体仅含注释信号的 widget 不进入命中表（生成器 end_signal_widgets 同口径）");
          global.Story.passages = saved19h;
          api.resetWidgetEndSignalCache();
        }
      }
    } catch (e19c) {
      failures++;
      console.error("FAIL: 19.21 注释剔除判据异常：" + (e19c && e19c.message ? e19c.message : e19c));
    }
    /* 19.22 玩家路径级闭环（19.21 只测纯函数）：完整走 onPassageOverride 的直达态出口判定，
       锁「当前段只剩注释里的结束信号 → 不清锁」（实测 Pirate Deck 即此形态，清锁会让剧情剩链接时被打断），
       并用对照组证明剔除没有把「真信号清锁」的能力一起削掉。 */
    try {
      const savedP22 = global.State.passage;
      const savedS22 = global.Story;
      global.Story = global.Story || {};
      V.replayScene = { mbCE_direct: true, passages: ["T19p"], exitpassage: "T19home", startPassage: "T19p" };
      V.mbCE_replayOnce = { key: "k19p" };
      global.State.passage = "T19p";
      global.Story.get = function () { return { source: "正文 /* <<endevent>> */ 尾声 <<link [[Door|T19out]]>><</link>>" }; };
      const pa22 = { name: "T19out" };
      api.onPassageOverride(pa22);
      assert(!!V.replayScene && pa22.name === "T19out",
        "19.22 仅注释信号的段不清锁、不跳回（replayScene=" + !!V.replayScene + " / dest=" + pa22.name + "）");
      /* 对照组：同一路径下真信号必须正常清锁，且 dest 保留（剧情自然回主循环） */
      global.Story.get = function () { return { source: "正文 <<endevent>> 尾声" }; };
      const pa22b = { name: "T19out2" };
      api.onPassageOverride(pa22b);
      assert(!V.replayScene && pa22b.name === "T19out2",
        "19.22 真信号段仍正常清锁并保留 dest（replayScene=" + !!V.replayScene + " / dest=" + pa22b.name + "）");
      global.State.passage = savedP22;
      if (savedS22) { global.Story = savedS22; } else { delete global.Story; }
      delete V.replayScene;
      delete V.mbCE_replayOnce;
    } catch (e22) {
      failures++;
      console.error("FAIL: 19.22 注释信号玩家路径异常：" + (e22 && e22.message ? e22.message : e22));
    }
    delete V.scenes;
    delete window.Engine;
    delete window.wikifier;
    delete window.__mce_wiki;
  } catch (e19) {
    failures++;
    console.error("FAIL: 19 剧情直达触发测试异常：" + (e19 && e19.message ? e19.message : e19));
  }
  /* ---------- 20. v2.0.7 新页面真实渲染与点击（R1/R2 外观隐藏 · R3 小岛 · R4 地下重逢） ---------- */
  try {
    V.transformationParts = { traits: { fangs: "default", sharpEyes: "default" }, bird: { wings: "default" }, angel: { wings: "default" }, demon: { wings: "hidden" }, fallenAngel: { wings: "default" } };
    V.island = {
      home: "rocky_hillock", explore_locations: ["bay"], wood: 3, hide: 8, hunger: 0, explore: "none",
      tide: 0, tide_distance: 0, explore_count: 4, walnut: 5, walnut_dried: 2, raft: 0,
      rocky_hillock: { trap: "simple", curtains: "", camouflage: "", bird_feeder: "", chair: "", decor: 0, decoration: "", space: 0 },
      waterfall: { trap: "", curtains: "", camouflage: "", bird_feeder: "", chair: "", decor: 0, decoration: "", space: 0 },
      gulch: { trap: "", curtains: "", camouflage: "", bird_feeder: "", chair: "", decor: 0, decoration: "", space: 0 }
    };
    V.undergroundbrothel = { escape: 3, robin: false, robinSpoke: false, robinTalk: 0, robinTopics: [], robinGone: false, time: 0, timepass: 0, water: 0, active: false };
    V.whitneyromance = 0;
    V.whitneyReunionScene = "dungeon";
    api.mbCEPlaceWriteRaw("island.hide", 9, true);

    const paneOf20 = function (n) { return document.querySelector('[data-pane="' + n + '"]'); };
    const btnByTxt20 = function (scope, want) {
      return Array.prototype.slice.call((scope || document).querySelectorAll("button")).filter(function (b) {
        return b.textContent.indexOf(want) !== -1;
      })[0];
    };

    /* 20.1~20.10 阶段页「外观隐藏（转化部件）」 */
    const tabSt20 = document.querySelector('.mce-tabs button[data-tab="stage"]');
    if (tabSt20) { tabSt20.click(); }
    assert(!!paneOf20("stage"), "20.1 阶段页可进入");
    const tfTab20 = btnByTxt20(paneOf20("stage"), "转化阶段");
    if (tfTab20) { tfTab20.click(); }
    const stTxt20 = paneOf20("stage") ? paneOf20("stage").textContent : "";
    assert(stTxt20.indexOf("外观隐藏（转化部件") !== -1, "20.2 阶段页渲染「外观隐藏（转化部件 · 原版字段）」区块");
    assert(stTxt20.indexOf("隐藏内在（traits") !== -1 && stTxt20.indexOf("隐藏翅膀（鸟") !== -1, "20.3 内在与翅膀两行同时渲染（翅膀独立开关）");
    assert(stTxt20.indexOf("隐藏无惩罚") !== -1 && stTxt20.indexOf("强制保持隐藏") !== -1, "20.4 无惩罚/强制保持两行渲染");
    const hideAll20 = btnByTxt20(paneOf20("stage"), "全部隐藏");
    if (hideAll20) { hideAll20.click(); }
    assert(V.transformationParts.traits.fangs === "hidden", "20.5 点「全部隐藏」→ traits.fangs=hidden（真实写入）");
    const showAll20 = btnByTxt20(paneOf20("stage"), "全部取消隐藏");
    if (showAll20) { showAll20.click(); }
    assert(V.transformationParts.traits.fangs === "default", "20.6 点「全部取消隐藏」→ 还原 default");
    const npOpen20 = btnByTxt20(paneOf20("stage"), "开启隐藏无惩罚");
    if (npOpen20) { npOpen20.click(); }
    assert(api.mbCELockHas("trauma") === true, "20.7 点「开启隐藏无惩罚」→ trauma 进入锁定");
    const npClose20 = btnByTxt20(paneOf20("stage"), "无惩罚：已开启");
    if (npClose20) { npClose20.click(); }
    assert(api.mbCELockHas("trauma") === false, "20.8 再点关闭 → trauma 解锁（按钮文案随状态翻转）");
    const fcOpen20 = btnByTxt20(paneOf20("stage"), "开启强制保持");
    if (fcOpen20) { fcOpen20.click(); }
    assert(!!V.mbCE_hide && V.mbCE_hide.force === true, "20.9 点「开启强制保持」→ force=true");
    const fcClose20 = btnByTxt20(paneOf20("stage"), "强制保持：已开启");
    if (fcClose20) { fcClose20.click(); }
    assert(V.mbCE_hide.force === false, "20.10 再点关闭 → force=false（1s 定时器已清）");

    /* 20.10a~20.10d 锁魅力/诱惑（v2.2.9） */
    V.attractiveness = 1200; V.allure = 1600;
    delete V.mbCE_lock;
    const lkOpen20 = btnByTxt20(paneOf20("stage"), "开启锁魅力/诱惑");
    if (lkOpen20) { lkOpen20.click(); }
    assert(api.mbCELockHas("attractiveness") === true && api.mbCELockHas("allure") === true, "20.10a 点「开启锁魅力/诱惑」→ 两项进入锁定");
    assert(paneOf20("stage").textContent.indexOf("已锁（点此解锁）") !== -1, "20.10b 按钮文案翻转为已锁");
    V.attractiveness = 1050; V.allure = 1400;
    api.mbCELockTick();
    assert(V.attractiveness === 1200 && V.allure === 1600, "20.10c tick 写回被隐藏扣掉的值");
    const lkClose20 = btnByTxt20(paneOf20("stage"), "已锁（点此解锁）");
    if (lkClose20) { lkClose20.click(); }
    assert(api.mbCELockHas("attractiveness") === false && api.mbCELockHas("allure") === false, "20.10d 再点解锁 → 两项解除");
    /* 20.10e v2.3.8：上方 0/10、0/4 只统计本页两个开关；底部总数还会算 pubes/pits/cheeks/其它物种翅膀。
       旧文案只说「仍有 1 个部件隐藏」，玩家在页面上找不到这 1 个；必须点名具体部位。 */
    V.transformationParts = { traits: { fangs: "default" }, bird: { wings: "default" }, human: { pubes: "hidden" } };
    if (tfTab20) { tfTab20.click(); }
    const otherTxt20 = paneOf20("stage") ? paneOf20("stage").textContent : "";
    assert(otherTxt20.indexOf("其它隐藏部位") !== -1 && otherTxt20.indexOf("human.pubes") !== -1, "20.10f 页面补「其它隐藏部位」行并点名 human.pubes");
    V.attractiveness = 1200; V.allure = 1600;
    delete V.mbCE_lock;
    const mixMsg20 = api.mbCEHideLookLock(true);
    assert(mixMsg20.ok === true && mixMsg20.message.indexOf("human.pubes") !== -1, "20.10e 隐藏计数点名非本页部位（human.pubes）");
    api.mbCEHideLookLock(false);
    delete V.mbCE_lock;
    V.transformationParts = { traits: { fangs: "default", sharpEyes: "default" }, bird: { wings: "default" }, angel: { wings: "default" }, demon: { wings: "hidden" }, fallenAngel: { wings: "default" } };
    delete V.attractiveness; delete V.allure;

    /* 20.11~20.34 地点阶段页「小岛」+「地下妓院」 */
    const tabPl20 = document.querySelector('.mce-tabs button[data-tab="places"]');
    if (tabPl20) { tabPl20.click(); }
    const stageTab20 = paneOf20("places") ? paneOf20("places").querySelector('.mce-inner button[data-place="stage"]') : null;
    if (stageTab20) { stageTab20.click(); }
    const plTxt20 = paneOf20("places").textContent;
    assert(plTxt20.indexOf("小岛（Island）· 生存与营地") !== -1, "20.11 地点阶段页渲染小岛区块");
    assert(plTxt20.indexOf("隐蔽度") !== -1 && plTxt20.indexOf("海岛语言") !== -1, "20.12 生存数值 8 行渲染（隐蔽度/海岛语言）");
    assert(plTxt20.indexOf("营地位置") !== -1 && plTxt20.indexOf("岩石小丘") !== -1, "20.13 营地三选渲染且标出当前营地");
    assert(plTxt20.indexOf("已探索地点") !== -1 && plTxt20.indexOf("已解锁（点此移除）") !== -1, "20.14 已探索地点渲染，bay 显示已解锁态");
    assert(plTxt20.indexOf("建造物档位") !== -1 && plTxt20.indexOf("陷阱") !== -1, "20.15 五件建造物渲染");
    assert(plTxt20.indexOf("岛民套装解锁") !== -1, "20.16 岛民面具解锁入口渲染");
    assert(plTxt20.indexOf("地下妓院 · 角色与越狱") !== -1, "20.17 地下妓院区块渲染");
    assert(plTxt20.indexOf("惠特妮") !== -1 && plTxt20.indexOf("凯拉尔") !== -1 && plTxt20.indexOf("贝利") !== -1 && plTxt20.indexOf("罗宾") !== -1, "20.18 四个重逢角色行渲染");
    assert(plTxt20.indexOf("（当前 dungeon）") !== -1 && plTxt20.indexOf("已设置（点此清除）") !== -1, "20.19 已设置的重逢标记显示当前值并可清除");
    assert(plTxt20.indexOf("不是 1") !== -1, "20.20 whitneyromance≠1 时给出提示（点按钮会自动置 1）");
    assert(plTxt20.indexOf("回退") !== -1, "20.21 已有 place 留痕的行渲染「回退」按钮");

    const hitRow20 = Array.prototype.slice.call(paneOf20("places").querySelectorAll(".mce-row")).filter(function (r) {
      return r.getAttribute("data-islandkey") === "island.hide";
    })[0];
    const maxHide20 = hitRow20 ? btnByTxt20(hitRow20, "拉满") : null;
    if (maxHide20) { maxHide20.click(); }
    assert(V.island.hide === 30, "20.22 小岛「隐蔽度」拉满 → 30（钳制上限）");

    const homeW20 = btnByTxt20(paneOf20("places"), "瀑布");
    if (homeW20) { homeW20.click(); }
    assert(V.island.home === "waterfall", "20.23 切营地 → $island.home=waterfall");
    assert(paneOf20("places").textContent.indexOf("$island[瀑布]") !== -1, "20.24 切营地后建造物组标题跟随当前营地");

    const shoreRow20 = Array.prototype.slice.call(paneOf20("places").querySelectorAll(".mce-row")).filter(function (r) {
      return r.textContent.indexOf("海岸") !== -1;
    })[0];
    const shoreBtn20 = shoreRow20 ? btnByTxt20(shoreRow20, "解锁") : null;
    if (shoreBtn20) { shoreBtn20.click(); }
    assert(V.island.explore_locations.indexOf("shore") !== -1, "20.25 点「解锁」→ shore 入列");
    const allLoc20 = btnByTxt20(paneOf20("places"), "六处全解锁");
    if (allLoc20) { allLoc20.click(); }
    assert(V.island.explore_locations.length === 6, "20.26 六处全解锁 → 6 项（" + V.island.explore_locations.length + "）");

    const trapRow20 = Array.prototype.slice.call(paneOf20("places").querySelectorAll(".mce-row")).filter(function (r) {
      return r.textContent.indexOf("陷阱") !== -1 && r.querySelectorAll("button").length >= 4;
    })[0];
    const advBtn20 = trapRow20 ? btnByTxt20(trapRow20, "高级") : null;
    if (advBtn20) { advBtn20.click(); }
    assert(V.island.waterfall.trap === "advanced", "20.27 建造档位写当前营地那份（waterfall.trap=advanced）");
    const maskBtn20 = btnByTxt20(paneOf20("places"), "解锁岛民面具套装");
    if (maskBtn20) { maskBtn20.click(); }
    assert(V.islander_mask === 100, "20.28 岛民面具解锁 → islander_mask=100");

    const robinIn20 = btnByTxt20(paneOf20("places"), "关进去");
    if (robinIn20) { robinIn20.click(); }
    assert(V.undergroundbrothel.robin === true, "20.29 点「关进去」→ undergroundbrothel.robin=true");
    const robinOut20 = btnByTxt20(paneOf20("places"), "已在牢房");
    if (robinOut20) { robinOut20.click(); }
    assert(V.undergroundbrothel.robin === false, "20.30 再点「已在牢房」→ 放走（robin=false）");

    const escRow20 = Array.prototype.slice.call(paneOf20("places").querySelectorAll(".mce-row")).filter(function (r) {
      return r.textContent.indexOf("越狱进度") !== -1;
    })[0];
    const escMax20 = escRow20 ? btnByTxt20(escRow20, "拉满") : null;
    if (escMax20) { escMax20.click(); }
    assert(V.undergroundbrothel.escape === 19, "20.31 越狱进度拉满 → 19（Escape 选项门槛）");
    const escFlag20 = btnByTxt20(paneOf20("places"), "置为已逃出");
    if (escFlag20) { escFlag20.click(); }
    assert(V.undergroundbrothelescaped === true, "20.32 置为已逃出 → undergroundbrothelescaped=true");

    const clearD20 = btnByTxt20(paneOf20("places"), "已设置（点此清除）");
    if (clearD20) { clearD20.click(); }
    assert(V.whitneyReunionScene === "", "20.33 点「已设置（点此清除）」→ 重逢标记清空");
    const setD20 = btnByTxt20(paneOf20("places"), "设为地下重逢");
    if (setD20) { setD20.click(); }
    assert(V.whitneyReunionScene === "dungeon" && V.whitneyromance === 1, "20.34 设置惠特妮重逢 → scene=dungeon 且 whitneyromance 自动置 1");

    /* 20.35~20.44 v2.4.6 矿场：5.13 $mine 区块 + 5.12 旧字段兼容 */
    const oldSC20m = window.StartConfig;
    const oldMine20m = V.mine;
    const oldWrote20m = V.mbCE_wrote;
    const oldLegacy20m = {
      suspicion: V.mines_suspicion,
      crystals: V.mines_crystals,
      dig: V.mines_guards_dig,
      drains: V.mines_entrance_drains
    };
    try {
      window.StartConfig = { version: "0.5.13.7", version_numeric: 51307 };
      V.mine = {
        hope: 0, bomb: { parts: 0, progress: 0 },
        job: { list: [], current: "mining", mining: { shackle: 8 }, cleaning: {} },
        favor: { job: {} }, distraction: {}, setup: {}, tunnel: {}, gemPool: []
      };
      V.mbCE_wrote = {};
      api.renderPlaces();
      const tabPl20m = document.querySelector('.mce-tabs button[data-tab="places"]');
      if (tabPl20m) { tabPl20m.click(); }
      const stageTab20m = paneOf20("places") ? paneOf20("places").querySelector('.mce-inner button[data-place="stage"]') : null;
      if (stageTab20m) { stageTab20m.click(); }
      const plTxt20m = paneOf20("places") ? paneOf20("places").textContent : "";
      assert(plTxt20m.indexOf("矿场 · 0.5.13 结构") !== -1, "20.35 地点阶段页渲染 0.5.13 矿场区块");
      assert(plTxt20m.indexOf("希望值") !== -1 && plTxt20m.indexOf("镣铐强度") !== -1 &&
        plTxt20m.indexOf("炸弹进度") !== -1, "20.36 核心数值行渲染（希望/镣铐/炸弹）");
      const hopeLbl20m = paneOf20("places").querySelector('[data-minekey="mine.hope"] .mce-row-lbl');
      assert(hopeLbl20m && hopeLbl20m.title && !/[A-Za-z_$]/.test(String(hopeLbl20m.title)) &&
        String(hopeLbl20m.title).indexOf("原版上限") !== -1,
        "20.36b 行提示只讲中文说明，不露字段名");
      assert(plTxt20m.indexOf("越狱设施") !== -1 && plTxt20m.indexOf("地图") !== -1 &&
        plTxt20m.indexOf("化学药剂") !== -1, "20.37 越狱设施组渲染");
      assert(plTxt20m.indexOf("越狱前置（一键）") !== -1 &&
        plTxt20m.indexOf("越狱前置（一键）") < plTxt20m.indexOf("越狱设施"),
        "20.37b 一键前置组排在设施组之前");
      assert(plTxt20m.indexOf("不可直写") !== -1 && plTxt20m.indexOf("矿场迷宫实例") !== -1 &&
        plTxt20m.indexOf("宝石池队列") !== -1 && plTxt20m.indexOf("工作队列") !== -1 &&
        plTxt20m.indexOf("宝石携带状态") !== -1 &&
        !/MineMaze|gemPool|job\.list|heldGem/.test(plTxt20m),
        "20.38 不可直写组用中文说明，不露类名与字段名");
      assert(!paneOf20("places").querySelector('[data-minekey="mine.maze"]') &&
        !paneOf20("places").querySelector('[data-minekey="mine.heldGem"]'),
        "20.39 页面不提供 mine.maze / mine.heldGem 输入控件");
      assert(plTxt20m.indexOf("矿场再入") < plTxt20m.indexOf("已越狱"),
        "20.39b 剧情标记按入场 → 结局排序");

      const hopeRow20m = paneOf20("places").querySelector('[data-minekey="mine.hope"]');
      const hopeMax20m = hopeRow20m ? btnByTxt20(hopeRow20m, "拉满") : null;
      if (hopeMax20m) { hopeMax20m.click(); }
      assert(V.mine.hope === 50, "20.40 希望值拉满 → 50");
      const mapRow20m = paneOf20("places").querySelector('[data-minekey="mine.setup.map"]');
      const mapOn20m = mapRow20m ? btnByTxt20(mapRow20m, "开启") : null;
      if (mapOn20m) { mapOn20m.click(); }
      assert(V.mine.setup.map === 1, "20.41 地图开关 → 1");
      const jobRow20m = paneOf20("places").querySelector('[data-minekey="mine.job.current"]');
      const cartBtn20m = jobRow20m ? btnByTxt20(jobRow20m, "推车") : null;
      if (cartBtn20m) { cartBtn20m.click(); }
      assert(V.mine.job.current === "minecarts", "20.42 当前工作枚举 → minecarts");
      const nightRow20m = paneOf20("places").querySelector('[data-minekey="mine.distraction.night"]');
      const progressBtn20m = nightRow20m ? btnByTxt20(nightRow20m, "进行中") : null;
      if (progressBtn20m) { progressBtn20m.click(); }
      assert(V.mine.distraction.night === "inprogress", "20.42b 夜间干扰可写原版「进行中」中间态");
      const caveRow20m = paneOf20("places").querySelector('[data-minekey="mine.creature"]');
      const caveGrp20m = caveRow20m ? caveRow20m.closest(".mce-group") : null;
      assert(caveGrp20m && caveGrp20m.textContent.indexOf("惩罚洞穴") !== -1,
        "20.42c 惩罚洞穴计数归入惩罚洞穴组");
      const mineSec20m = Array.prototype.slice.call(paneOf20("places").querySelectorAll(".mce-block"))
        .filter(function (b) { return b.querySelector(".mce-sec-t") && b.querySelector(".mce-sec-t").textContent === "矿场 · 0.5.13 结构"; })[0];
      const mineTxt20m = mineSec20m ? mineSec20m.textContent : "";
      assert(mineTxt20m && !/[A-Za-z_$]/.test(mineTxt20m),
        "20.42d 矿场区块玩家可见文字零英文 / 零裸键名");
      const secTitles20m = Array.prototype.slice.call(paneOf20("places").querySelectorAll(".mce-sec-t"))
        .map(function (x) { return x.textContent; });
      const atMine20m = secTitles20m.indexOf("矿场 · 0.5.13 结构");
      const atIsland20m = secTitles20m.findIndex(function (x) { return x.indexOf("小岛") === 0; });
      assert(atMine20m !== -1 && atIsland20m !== -1 && atMine20m < atIsland20m,
        "20.42e 矿场区块排在小岛/地下角色之前，归属地点阶段线");
      const mineKeys20m = Array.prototype.slice.call(paneOf20("places").querySelectorAll("[data-minekey]"))
        .map(function (x) { return x.getAttribute("data-minekey"); });
      assert(mineKeys20m.length === 28 && new Set(mineKeys20m).size === 28,
        "20.42f 矿场 28 个可写字段全部渲染，无重复，实际 " + mineKeys20m.length);

      window.StartConfig = { version: "0.5.12.13", version_numeric: 51213 };
      delete V.mine;
      V.mines_suspicion = 61; V.mines_crystals = 3; V.mines_guards_dig = 0; V.mines_entrance_drains = 0;
      V.mbCE_wrote = {};
      api.renderPlaces();
      const tabPl20n = document.querySelector('.mce-tabs button[data-tab="places"]');
      if (tabPl20n) { tabPl20n.click(); }
      const stageTab20n = paneOf20("places") ? paneOf20("places").querySelector('.mce-inner button[data-place="stage"]') : null;
      if (stageTab20n) { stageTab20n.click(); }
      const plTxt20n = paneOf20("places") ? paneOf20("places").textContent : "";
      assert(plTxt20n.indexOf("矿场（旧版守卫系统）· 0.5.12 兼容") !== -1,
        "20.43 切到 0.5.12 后显示旧矿场兼容组");
      assert(plTxt20n.indexOf("0.5.13 结构") === -1 && V.mine === undefined,
        "20.44 0.5.12 不显示 5.13 组，也不建 $mine 壳");
      const suspRow20n = paneOf20("places").querySelector('[data-minekey="mines_suspicion"]');
      const suspMax20n = suspRow20n ? btnByTxt20(suspRow20n, "拉满") : null;
      if (suspMax20n) { suspMax20n.click(); }
      assert(V.mines_suspicion === 100, "20.45 旧版守卫怀疑拉满 → 100");

      /* 20.46 旧版写入后重渲染出现回退按钮，点回退恢复写入前值 */
      api.renderPlaces();
      const tabPl20u = document.querySelector('.mce-tabs button[data-tab="places"]');
      if (tabPl20u) { tabPl20u.click(); }
      const stageTab20u = paneOf20("places") ? paneOf20("places").querySelector('.mce-inner button[data-place="stage"]') : null;
      if (stageTab20u) { stageTab20u.click(); }
      const suspRow20u = paneOf20("places").querySelector('[data-minekey="mines_suspicion"]');
      const undo51220 = suspRow20u ? btnByTxt20(suspRow20u, "回退") : null;
      if (undo51220) { undo51220.click(); }
      assert(V.mines_suspicion === 61 && !V.mbCE_wrote["place:mines_suspicion"],
        "20.46 旧版回退按钮恢复 61 并清留痕");

      /* 20.47 0.5.13 准备项完成 / 清零 + 回退按钮 */
      window.StartConfig = { version: "0.5.13.7", version_numeric: 51307 };
      V.mine = { hope: 0, bomb: { parts: 0, progress: 0 }, job: { list: [], current: "mining", mining: { shackle: 8 }, cleaning: {} },
        favor: { job: {} }, distraction: {}, setup: { food: 0 }, tunnel: {}, gemPool: [] };
      V.mbCE_wrote = {};
      api.renderPlaces();
      const tabPl20v = document.querySelector('.mce-tabs button[data-tab="places"]');
      if (tabPl20v) { tabPl20v.click(); }
      const stageTab20v = paneOf20("places") ? paneOf20("places").querySelector('.mce-inner button[data-place="stage"]') : null;
      if (stageTab20v) { stageTab20v.click(); }
      const foodRow20v = paneOf20("places").querySelector('[data-minekey="mine.setup.food"]');
      const foodBtn20v = foodRow20v ? btnByTxt20(foodRow20v, "完成") : null;
      if (foodBtn20v) { foodBtn20v.click(); }
      assert(V.mine.setup.food === 5, "20.47 准备项「完成」写入原版 5 天档");

      /* 20.48 0.5.13 $mine 缺失时显示建壳说明，不伪造对象 */
      delete V.mine;
      V.mbCE_wrote = {};
      api.renderPlaces();
      const tabPl20w = document.querySelector('.mce-tabs button[data-tab="places"]');
      if (tabPl20w) { tabPl20w.click(); }
      const stageTab20w = paneOf20("places") ? paneOf20("places").querySelector('.mce-inner button[data-place="stage"]') : null;
      if (stageTab20w) { stageTab20w.click(); }
      const plTxt20w = paneOf20("places") ? paneOf20("places").textContent : "";
      assert(plTxt20w.indexOf("当前存档还没有新版矿场状态") !== -1 && V.mine === undefined,
        "20.48 $mine 缺失时只提示建壳，不提前创建对象");

      /* 20.49 版本未识别时只显示说明，不做写入 */
      window.StartConfig = undefined;
      delete V.mines_suspicion; delete V.mines_crystals; delete V.mines_guards_dig; delete V.mines_entrance_drains;
      api.renderPlaces();
      const tabPl20x = document.querySelector('.mce-tabs button[data-tab="places"]');
      if (tabPl20x) { tabPl20x.click(); }
      const stageTab20x = paneOf20("places") ? paneOf20("places").querySelector('.mce-inner button[data-place="stage"]') : null;
      if (stageTab20x) { stageTab20x.click(); }
      const plTxt20x = paneOf20("places") ? paneOf20("places").textContent : "";
      assert(plTxt20x.indexOf("矿场 · 版本未识别") !== -1,
        "20.49 无版本且无字段时显示「版本未识别」说明");
    } finally {
      window.StartConfig = oldSC20m;
      if (oldMine20m === undefined) { delete V.mine; } else { V.mine = oldMine20m; }
      V.mbCE_wrote = oldWrote20m;
      if (oldLegacy20m.suspicion === undefined) { delete V.mines_suspicion; } else { V.mines_suspicion = oldLegacy20m.suspicion; }
      if (oldLegacy20m.crystals === undefined) { delete V.mines_crystals; } else { V.mines_crystals = oldLegacy20m.crystals; }
      if (oldLegacy20m.dig === undefined) { delete V.mines_guards_dig; } else { V.mines_guards_dig = oldLegacy20m.dig; }
      if (oldLegacy20m.drains === undefined) { delete V.mines_entrance_drains; } else { V.mines_entrance_drains = oldLegacy20m.drains; }
    }

    delete V.transformationParts; delete V.mbCE_hide; delete V.mbCE_hideSnap;
    delete V.island; delete V.undergroundbrothel; delete V.undergroundbrothelescaped;
    delete V.islander_mask; delete V.whitneyReunionScene; delete V.whitneyromance;
    if (V.mbCE_wrote) {
      Object.keys(V.mbCE_wrote).forEach(function (k) {
        if (k.indexOf("place:island") === 0 || k.indexOf("place:islander") === 0 ||
          k.indexOf("place:underground") === 0 || k.indexOf("place:whitney") === 0 || k.indexOf("part:") === 0) { delete V.mbCE_wrote[k]; }
      });
    }
    try { api.mbCEHideForce(false); } catch (eH20) {}
  } catch (e20) {
    failures++;
    console.error("FAIL: 20 v2.0.7 新页面渲染异常: " + (e20 && e20.message ? e20.message : e20));
  }
  /* §21 v2.0.7 P5：窄屏（≤560px，2026-11-22 撤底部抽屉后由 520 对齐到 560）控件拥挤适配——
     面板转全屏、行内 label 独占一行、按钮网格保持两列、确认条说明换行；同时守抽屉不得回潮 */
  try {
    const at21 = mceCss.indexOf("@media (max-width:560px)");
    assert(at21 !== -1, "21.1 CSS 含 ≤560px 媒体查询（窄屏分支已注入）");
    const next21 = at21 === -1 ? -1 : mceCss.indexOf("@media", at21 + 20);
    const seg21 = at21 === -1 ? "" : mceCss.slice(at21, next21 === -1 ? undefined : next21);
    assert(!mceCss.includes("62vh") && !mceCss.includes("mce-drawer-in"),
      "21.1b 底部抽屉几何/动画已撤除（无 62vh、无抽屉 keyframes）");
    assert(seg21.indexOf(".mce-row-lbl,.mce-row-name{flex:1 1 100%;min-width:0}") !== -1,
      "21.2 窄屏下行标签独占一行（min-width:120px 不再把控件挤到换行）");
    assert(seg21.indexOf(".mce-btn-grid{grid-template-columns:1fr 1fr}") !== -1,
      "21.3 窄屏按钮网格保持两列（长标签自动换行）");
    assert(seg21.indexOf("width:100vw") !== -1 && seg21.indexOf("border-radius:0") !== -1,
      "21.4 窄屏面板转全屏（100vw + 去圆角，96vw 边缘留白消失）");
    assert(seg21.indexOf(".mce-inp{width:84px}") !== -1 && seg21.indexOf(".mce-inp.mce-path{width:100%}") !== -1,
      "21.5 窄屏输入框收窄 / 路径框占满，与按钮同排不溢出");
    assert(seg21.indexOf(".mce-preview-lbl{flex:1 1 100%") !== -1,
      "21.6 窄屏确认条说明换行显示（不再 ellipsis 截断关键键名）");
    const bw21 = mceCss.indexOf(".mce-bw-grid{grid-template-columns:1fr 1fr}");
    assert(bw21 !== -1 && bw21 > at21,
      "21.7 涂鸦区显式两列声明仍在窄屏媒体块之后（防止后续全局规则回退）");
    assert(mceCss.indexOf(".mce-group-h > span:first-child{flex:none;white-space:nowrap}") !== -1,
      "21.8 分组标题不再被副标题挤压换行");
    assert(mceCss.indexOf(".mce-pg-entry-l{display:flex;align-items:center;gap:8px;min-width:0;flex:1 1 100%}") !== -1 &&
      mceCss.indexOf(".mce-pg-entry-r{display:flex;align-items:center;gap:6px;flex-wrap:wrap;flex:1 1 100%;justify-content:space-between}") !== -1,
      "21.9 全局页入口卡左右两栏各占整行（文案不再被压成竖排）");
  } catch (e21) {
    failures++;
    console.error("FAIL: 21 P5 窄屏适配断言异常: " + (e21 && e21.message ? e21.message : e21));
  }
  console.log(failures === 0 ? "\nSMOKE ALL PASSED" : "\nSMOKE " + failures + " FAILURES");
  process.exitCode = failures === 0 ? 0 : 1;
}, 20000);
