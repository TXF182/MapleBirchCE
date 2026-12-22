#!/usr/bin/env node
/*
 * 新增第三方模组适配器脚手架（借鉴 v2.0.0.001 类型核查轮的经验固化；2026-12-22 P2 接入校验与矩阵）
 *
 * 用法：
 *   node tools/new_adapter.js --id <modId> --name "<模组名+版本>" --short <文件名片段> --root <状态根> [--dry]
 *   可选：--src <源码目录>（默认 javascript/src）、--tests-dir <测试目录>（默认 tests）、--no-check
 * 例：
 *   node tools/new_adapter.js --id my-mod --name "我的模组 v1.0.0" --short mymod --root MyMod --dry
 *
 * 做五件事：
 *   1. 校验 modId 未被现有 04a-*.js 占用（重复注册会让后注册的静默覆盖先注册的）；
 *   2. 生成 javascript/src/04a-<NN>-<short>.js 骨架（编号取现有最大值 +1），结构满足
 *      audit_adapters.js / resolve_missing.js / validate_adapters.js 的解析约定；
 *   3. 自动把新段插入 manifest.json 的 04a 段序末尾（不改 build 产物）；
 *   4. 生成 tests/adapter_<short>_skeleton.js 最小测试骨架；
 *   5. 立即跑 validate_adapters / check_claims / gen_adapter_matrix --stdout 接入核验，
 *      任一步失败自动回滚删除刚生成的文件并恢复 manifest。
 */
"use strict";
const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

function arg(name) {
  const i = process.argv.indexOf("--" + name);
  if (i === -1) { return null; }
  const v = process.argv[i + 1];
  return (v && v.indexOf("--") !== 0) ? v : "__FLAG__";
}
const DRY = process.argv.indexOf("--dry") !== -1;
const NO_CHECK = process.argv.indexOf("--no-check") !== -1;
const REPO_SRC = path.join(__dirname, "..", "javascript", "src");
const SRC = arg("src") ? path.resolve(arg("src")) : REPO_SRC;
const TESTS_DIR = arg("tests-dir") ? path.resolve(arg("tests-dir")) : path.join(__dirname, "..", "tests");
const ID = arg("id");
const NAME = arg("name");
const SHORT = arg("short") || (ID ? ID.replace(/[^a-z0-9]/gi, "") : null);
const ROOT = arg("root");

if (!ID || !NAME || !ROOT) {
  console.error("用法: node tools/new_adapter.js --id <modId> --name \"<模组名+版本>\" --short <文件名片段> --root <状态根> [--dry]");
  console.error("  --id        适配器键名（如 my-mod），必须与 boot.json/modId 一致");
  console.error("  --name      面板显示名（如 我的模组 v1.0.0）");
  console.error("  --short     文件名片段（如 mymod → 04a-12-mymod.js）");
  console.error("  --root      模组在 window.maplebirch 下的状态根（如 MyMod），detect 用它判存在");
  console.error("  --src       可选，源码目录（默认仓库 javascript/src）");
  console.error("  --tests-dir 可选，测试目录（默认仓库 tests）");
  console.error("  --dry       只打印骨架与编号，不写入、不检查");
  process.exit(2);
}
if (!/^[a-z0-9][a-z0-9._-]*$/i.test(ID)) {
  console.error("FATAL: --id 只允许字母数字点下划线连字符");
  process.exit(2);
}
if (!/^[a-z0-9][a-z0-9_-]*$/i.test(SHORT)) {
  console.error("FATAL: --short 只允许字母数字下划线连字符");
  process.exit(2);
}
if (!fs.existsSync(SRC)) {
  console.error("FATAL: 源码目录不存在：" + SRC);
  process.exit(2);
}

/* ---------- 1. 现有适配器扫描：重复 id / 下一个编号 ---------- */
const files = fs.readdirSync(SRC).filter(f => /^04a-.*\.js$/.test(f)).sort();
const all = files.map(f => ({ name: f, text: fs.readFileSync(path.join(SRC, f), "utf8") }));
const dup = all.find(f => f.text.indexOf('CHEAT_ADAPTERS["' + ID + '"]') !== -1);
if (dup) {
  console.error("FATAL: 适配器 " + ID + " 已存在（" + dup.name + "），重复注册会让后者静默覆盖前者");
  process.exit(1);
}
let maxNo = 0;
for (const f of all) {
  const m = /^04a-(\d+)-/.exec(f.name);
  if (m) { maxNo = Math.max(maxNo, parseInt(m[1], 10)); }
}
const NN = String(maxNo + 1).padStart(2, "0");
const fileName = "04a-" + NN + "-" + SHORT + ".js";
const filePath = path.join(SRC, fileName);
if (fs.existsSync(filePath)) {
  console.error("FATAL: " + fileName + " 已存在");
  process.exit(1);
}

/* ---------- 2. 声明骨架（结构对齐 audit_adapters / validate_adapters） ---------- */
const body = [
  '\tCHEAT_ADAPTERS["' + ID + '"] = {',
  '\t\tdetect: function () {',
  '\t\t\ttry {',
  '\t\t\t\tif (typeof window === "undefined" || !window.maplebirch || typeof window.maplebirch.get !== "function") { return false; }',
  '\t\t\t\treturn !!window.maplebirch.get("' + ROOT + '");',
  '\t\t\t} catch (e) { return false; }',
  '\t\t},',
  '\t\tentry: {',
  '\t\t\tmodId: "' + ID + '",',
  '\t\t\tmodName: "' + NAME + '",',
  '\t\t\t/* TODO 下面五类按对照源码填充；每类每条都必须带 varPath（或 levels 阶段枚举）。',
  '\t\t\t   填充纪律：',
  '\t\t\t   1) varPath 必须先在对照源码里实证存在，不允许猜测；',
  '\t\t\t   2) 模组用 `is 1` / `=== 1` 判定的键声明 type 时用 numeric: true（否则写 true 恒假）；',
  '\t\t\t   3) levels 与 labels 数量必须一致，且 levels 用源码里的真实取值；',
  '\t\t\t   4) 动态键拼接（前缀 + 数据枚举）属于静态盲区，走 resolve_missing 定案，不得直接删。 */',
  '\t\t\ttasks: [',
  '\t\t\t\t// { key: "' + SHORT + '_todo", name: "任务名", varPath: "' + ROOT + '.todo" }',
  '\t\t\t],',
  '\t\t\tstages: [',
  '\t\t\t\t// { key: "' + SHORT + '_stage", name: "阶段名", varPath: "' + ROOT + '.stage", levels: ["none", "done"], labels: ["未开始", "已完成"] }',
  '\t\t\t],',
  '\t\t\tabilities: [',
  '\t\t\t\t// { key: "' + SHORT + '_can", name: "能力名", varPath: "' + ROOT + '.can" }',
  '\t\t\t],',
  '\t\t\tscenes: [',
  '\t\t\t\t// { key: "' + SHORT + '_scene", name: "场景名", varPath: "' + ROOT + '.scene" }',
  '\t\t\t],',
  '\t\t\tvalues: [',
  '\t\t\t\t// { key: "' + SHORT + '_num", name: "数值名", varPath: "' + ROOT + '.num", min: 0, max: 100 }',
  '\t\t\t]',
  '\t\t}',
  '\t};',
  ''
].join("\n");

if (DRY) {
  console.log("=== DRY RUN（未写入） → " + fileName + " ===");
  console.log(body);
  console.log("=== 编号取现有最大 " + maxNo + " +1；将登记 manifest 并生成 tests/adapter_" + SHORT.replace(/[^a-z0-9]/gi, "_") + "_skeleton.js ===");
  process.exit(0);
}

function testSkeletonText() {
  const relTools = path.relative(TESTS_DIR, path.join(__dirname, "lib", "adapter_ir.js")).replace(/\\/g, "/");
  const reqPath = relTools.indexOf(".") === 0 ? relTools : "./" + relTools;
  return [
    '"use strict";',
    '/* 自动生成的适配器最小测试骨架（new_adapter.js）；填充声明后请补充真实写入/回读断言。 */',
    'const assert = require("assert");',
    'const path = require("path");',
    'const ir = require(' + JSON.stringify(reqPath) + ');',
    'const SRC = process.env.MCE_SRC_DIR ? path.resolve(process.env.MCE_SRC_DIR) : path.resolve(__dirname, "..", "javascript", "src");',
    'const R = ir.loadAdapters(SRC);',
    'assert.deepStrictEqual(R.errors, [], "适配器段执行无错误");',
    'assert(R.ids.indexOf(' + JSON.stringify(ID) + ') !== -1, "适配器已登记：' + ID + '");',
    'const ad = R.adapters[' + JSON.stringify(ID) + '];',
    'assert.strictEqual(typeof ad.detect, "function", "detect 必须是函数");',
    'assert(ad.entry && ad.entry.modId === ' + JSON.stringify(ID) + ', "entry.modId 与注册键一致");',
    '["stages", "abilities", "values", "scenes", "tasks"].forEach(function (sec) {',
    '  assert.strictEqual(Array.isArray(ad.entry[sec]), true, "entry." + sec + " 必须是数组");',
    '});',
    'console.log("PASS: adapter skeleton ' + ID + '");',
    ''
  ].join("\n");
}

function insertManifest(manifestPath, segFile, note) {
  const raw = fs.readFileSync(manifestPath, "utf8");
  const mf = JSON.parse(raw);
  if (!Array.isArray(mf.segments)) { return null; }
  const seg = { file: segFile, note: note, layer: "adapter" };
  const idx = mf.segments.reduce((last, s, i) => /^04a-.*\.js$/.test(s.file) ? i : last, -1);
  if (idx >= 0) { mf.segments.splice(idx + 1, 0, seg); }
  else { mf.segments.push(seg); }
  fs.writeFileSync(manifestPath, JSON.stringify(mf, null, 2) + "\n", "utf8");
  return raw;
}

function runStep(label, script, extraArgs, env) {
  const args = [path.join(__dirname, script)].concat(extraArgs || []);
  const r = spawnSync(process.execPath, args, { encoding: "utf8", env: Object.assign({}, process.env, env || {}) });
  const ok = r.status === 0;
  console.log((ok ? "  ✓ " : "  ✗ ") + label + (ok ? "" : "：" + String(r.stderr || r.stdout).trim().split("\n").slice(-2).join(" | ")));
  return ok;
}

/* ---------- 3. 写入声明 + manifest + 测试骨架 ---------- */
const manifestPath = path.join(SRC, "manifest.json");
const testName = "adapter_" + SHORT.replace(/[^a-z0-9]/gi, "_") + "_skeleton.js";
const testPath = path.join(TESTS_DIR, testName);
if (fs.existsSync(testPath)) {
  console.error("FATAL: 测试骨架 " + testPath + " 已存在");
  process.exit(1);
}
let manifestBackup = null;
fs.writeFileSync(filePath, body, "utf8");
if (fs.existsSync(manifestPath)) {
  manifestBackup = insertManifest(manifestPath, fileName, "适配器 " + ID + "（new_adapter 脚手架生成，待填充）");
}
if (!fs.existsSync(TESTS_DIR)) { fs.mkdirSync(TESTS_DIR, { recursive: true }); }
fs.writeFileSync(testPath, testSkeletonText(), "utf8");
console.log("created " + filePath + "  (" + body.split("\n").length + " 行)");
console.log("created " + testPath);
if (manifestBackup !== null) { console.log("updated " + manifestPath + "（04a 段序末尾登记）"); }
else if (!fs.existsSync(manifestPath)) { console.log("SKIP: 未找到 manifest.json（独立目录模式）"); }

/* ---------- 4. 接入校验 + 矩阵生成检查；失败回滚 ---------- */
let ok = true;
if (!NO_CHECK) {
  console.log("校验接入：");
  ok = runStep("validate_adapters", "validate_adapters.js", ["--src", SRC], null);
  ok = runStep("check_claims", "check_claims.js", [], { MCE_SRC_DIR: SRC }) && ok;
  ok = runStep("gen_adapter_matrix（--stdout 生成检查）", "gen_adapter_matrix.js", ["--stdout"], { MCE_SRC_DIR: SRC }) && ok;
  const tr = spawnSync(process.execPath, [testPath], { encoding: "utf8", env: Object.assign({}, process.env, { MCE_SRC_DIR: SRC }) });
  const tok = tr.status === 0;
  console.log((tok ? "  ✓ " : "  ✗ ") + "测试骨架 " + testName + (tok ? "" : "：" + String(tr.stderr || tr.stdout).trim()));
  ok = ok && tok;
}
if (!ok) {
  try { fs.unlinkSync(filePath); } catch (e) { /* 已清理 */ }
  try { fs.unlinkSync(testPath); } catch (e) { /* 已清理 */ }
  if (manifestBackup !== null) { fs.writeFileSync(manifestPath, manifestBackup, "utf8"); }
  console.error("FATAL: 接入校验失败，已回滚新生成的文件与 manifest");
  process.exit(1);
}

console.log("\n下一步（顺序固定，缺一不得交付）：");
console.log("  1. 下载对照源码到 tools/_modcache/<版本>/（只留当前版本）");
console.log("  2. node tools/audit_adapters.js " + ID + " tools/_modcache/<版本>");
console.log("  3. node tools/resolve_missing.js " + ID + " tools/_modcache/<版本>");
console.log("  4. node tools/_check_keys_mod.js " + ID + " tools/_modcache/<版本> --list");
console.log("  5. node tools/check_claims.js && node tools/check_key_types.js");
console.log("  6. .\\tools\\run_all.ps1   （9 步全绿才算过）");
console.log("  7. 更新 AGENTS.md §5 适配器键数 + CHANGELOG");
