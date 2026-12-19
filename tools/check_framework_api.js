#!/usr/bin/env node
/* ============================================================================
 * check_framework_api.js — 框架更新兼容性核对
 *
 * 用法：node tools/check_framework_api.js <框架 inject_early.js 路径>
 *
 * 干什么：maplebirchFramework 发布新版时，核对 MapleBirchCE 运行时依赖的框架
 * API 是否全部保留（不兼容就不能把"当前兼容版本"记录更新上去）。
 * 核对项 = src/04a-*.js（按模组拆分的适配器） / 01-core.js / 02-romance.js / 06b-traits-eval.js 里实际用到的
 * 框架接口（见 APIS 数组注释的源码出处）。打包产物是压缩单行，用子串/正则
 * 匹配（变量名被压缩，属性访问路径如 temporary.traitLists 保留原样）。
 *
 * 输出：逐项 [有]/[缺] + 汇总；缺失项需人工确认是否为行为变化。
 * ========================================================================== */
"use strict";

const fs = require("fs");

const f = process.argv[2];
if (!f || !fs.existsSync(f)) { console.error("用法：node tools/check_framework_api.js <inject_early.js 路径>"); process.exit(1); }
const t = fs.readFileSync(f, "utf8");

/* CE 依赖的框架 API 清单（源码出处注释） */
const APIS = [
  /* 01-core.js:19 框架解析：window.maplebirch 全局对象（主路径） */
  ["window.maplebirch 全局导出", /window\.maplebirch\s*=|maplebirch\s*=\s*\{|globalThis\.maplebirch|\.maplebirch=/],
  /* src/04a-01-revelation.js / 04a-04-deadwood.js 探测键：window.maplebirch.get("RobinTemple"/"DeadwoodReblooms"/"TempleChoir") */
  ["maplebirch.get 模块状态读取", /maplebirch\.get\s*=|\.get\s*=\s*function|get\(\s*["']?[A-Za-z_]/],
  /* 02-romance.js:16/288/305 maplebirch.npc 注册池（.data 为 Map / 按名索引）；
     5.7.2 起打包压缩用类字段 `data=new Map` 形态，不再有 `.npc.data` 字面量，补类字段正则 */
  ["maplebirch.npc 注册池", /maplebirch\.npc|\.npc\s*=|npc:\s*\{/],
  ["npc.data Map 结构", /\.npc\.data|npc\.data|\bdata\s*=\s*new\s+Map\s*(?:\(\s*\))?/],
  /* 06b-traits-eval.js:263 运行时模组特质：框架内部把注入表写到 SugarCube temporary
     （fw562 inject_early.js 实证：aX.temporary.traitLists = r）；根对象 maplebirch 无 .temporary
     （core.d.ts:63-131 属性表），CE 已改读 window.T / State.temporary，host.dol.temporary 兜底 */
  ["框架写入 temporary.traitLists 通路", /temporary\.traitLists\s*=|\.temporary\["traitLists"\]/],
  /* 历史路径：5.6.x 根对象已无 .temporary；命中/缺失均不阻塞（CE 不依赖此形态） */
  ["maplebirch.temporary 命名空间（历史路径）", /\.temporary\.traitLists|temporary:\s*\{|\.temporary\s*=/, "warn"],
  ["traitLists 注入表", /traitLists/],
  /* 01-core.js:19 回退：setup.MapleBirch（老框架兜底，5.5.0 确认无，缺失不阻塞主路径） */
  ["setup.MapleBirch 回退", /setup\.MapleBirch/],
  /* 框架内部常用 API（仅供参考，CE 未直接调用） */
  ["maplebirch.define 模块注册", /\.define\s*=\s*function|define\(\s*["']/],
  ["maplebirch.patch 修补", /maplebirch\.patch|\.patch\s*=\s*function|patch\(\s*["']/],
  ["maplebirchFrameworkNotice 框架标识", /maplebirchFrameworkNotice/]
];

console.log("===== MapleBirchCE 框架 API 兼容性核对：" + f + " =====");
let pass = 0, fail = 0, warn = 0;
for (const [name, re, level] of APIS) {
  const ok = re.test(t);
  if (ok) { pass++; console.log("[有] " + name); }
  else if (level === "warn") { warn++; console.log("[参考] " + name + "  ← 非阻塞（老框架形态，5.6.x 不保证）"); }
  else { fail++; console.log("[缺] " + name + "  ← 需人工确认"); }
}
console.log("核对完成：" + pass + " 项存在 / " + fail + " 项缺失 / " + warn + " 项参考缺失");
console.log("结论：" + (fail === 0 ? "核心 API 全部保留，兼容" : "存在缺失项，先人工确认再更新 declOverride"));
