"use strict";
/* 2026-12-22 P2 适配器脚手架验收：声明+manifest+测试骨架+校验/矩阵接入+失败回滚 */
const fs = require("fs"), os = require("os"), path = require("path"), { spawnSync } = require("child_process");
let failures = 0, passes = 0;
function assert(cond, msg) {
  if (cond) { passes++; console.log("PASS: " + msg); }
  else { failures++; console.error("FAIL: " + msg); }
}
function section(n) { console.log("\n== " + n + " =="); }
const TOOL = path.join(__dirname, "..", "tools", "new_adapter.js");
function run(args, env) {
  return spawnSync(process.execPath, [TOOL].concat(args), { encoding: "utf8", env: Object.assign({}, process.env, env || {}) });
}
function mkFixture(baseBroken) {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), "mce-newadapter-"));
  const src = path.join(base, "src"), tests = path.join(base, "tests");
  fs.mkdirSync(src); fs.mkdirSync(tests);
  const segs = [{ file: "04a-00-base.js", layer: "adapter", note: "base" }];
  fs.writeFileSync(path.join(src, "04a-00-base.js"), "var CHEAT_ADAPTERS = {};\n", "utf8");
  if (baseBroken) {
    fs.writeFileSync(path.join(src, "04a-01-broken.js"), "var x = ;\n", "utf8");
    segs.push({ file: "04a-01-broken.js", layer: "adapter", note: "broken" });
  }
  fs.writeFileSync(path.join(src, "manifest.json"), JSON.stringify({ segments: segs }, null, 2) + "\n", "utf8");
  return { base, src, tests };
}
function cleanup(dir) { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (e) { /* ignore */ } }

(async function main() {
try {
  section("1. 正常生成与接入");
  const f = mkFixture(false);
  let r = run(["--id", "demo-mod", "--name", "Demo Mod v1.0", "--short", "demo", "--root", "DemoMod", "--src", f.src, "--tests-dir", f.tests]);
  assert(r.status === 0, "1.1 脚手架执行成功（" + String(r.stderr || "").trim() + "）");
  const adFile = path.join(f.src, "04a-01-demo.js");
  const testFile = path.join(f.tests, "adapter_demo_skeleton.js");
  assert(fs.existsSync(adFile) && fs.readFileSync(adFile, "utf8").indexOf('CHEAT_ADAPTERS["demo-mod"]') !== -1, "1.2 生成适配器声明骨架");
  assert(fs.existsSync(testFile), "1.3 生成最小测试骨架");
  const mf = JSON.parse(fs.readFileSync(path.join(f.src, "manifest.json"), "utf8"));
  const seg = mf.segments.find(function (s) { return s.file === "04a-01-demo.js"; });
  assert(!!seg && seg.layer === "adapter", "1.4 manifest 自动登记新段（04a 段序末尾）");
  const out = r.stdout || "";
  assert(out.indexOf("validate_adapters") !== -1 && out.indexOf("check_claims") !== -1 && out.indexOf("gen_adapter_matrix") !== -1, "1.5 自动接入声明校验/自洽检查/矩阵生成检查");
  const tr = spawnSync(process.execPath, [testFile], { encoding: "utf8", env: Object.assign({}, process.env, { MCE_SRC_DIR: f.src }) });
  assert(tr.status === 0 && tr.stdout.indexOf("adapter skeleton demo-mod") !== -1, "1.6 生成的测试骨架可独立跑通");
  r = run(["--id", "demo-mod", "--name", "Dup", "--short", "dup", "--root", "X", "--src", f.src, "--tests-dir", f.tests]);
  assert(r.status === 1 && /已存在/.test(r.stderr), "1.7 重复 modId 拒绝生成");
  cleanup(f.base);

  section("2. 参数校验与 dry-run");
  const f2 = mkFixture(false);
  let d = run(["--id", "dry-mod", "--name", "Dry v1", "--short", "dry", "--root", "DryRoot", "--src", f2.src, "--tests-dir", f2.tests, "--dry"]);
  assert(d.status === 0 && !fs.existsSync(path.join(f2.src, "04a-01-dry.js")), "2.1 --dry 只打印不写入");
  assert(run([]).status === 2, "2.2 缺参数退出码 2");
  assert(run(["--id", "bad id", "--name", "x", "--root", "R", "--src", f2.src, "--tests-dir", f2.tests]).status === 2, "2.3 非法 id 拒绝");
  assert(run(["--id", "ok-id", "--name", "x", "--short", "bad short", "--root", "R", "--src", f2.src, "--tests-dir", f2.tests]).status === 2, "2.4 非法 short 拒绝");
  assert(run(["--id", "ok-id", "--name", "x", "--root", "R", "--src", path.join(f2.base, "nope"), "--tests-dir", f2.tests]).status === 2, "2.5 不存在源码目录拒绝");
  const preExisting = path.join(f2.tests, "adapter_collision_skeleton.js");
  fs.writeFileSync(preExisting, "// existing\n", "utf8");
  r = run(["--id", "collision-mod", "--name", "x", "--short", "collision", "--root", "R", "--src", f2.src, "--tests-dir", f2.tests]);
  assert(r.status === 1 && /已存在/.test(r.stderr) && !fs.existsSync(path.join(f2.src, "04a-01-collision.js")), "2.6 测试骨架已存在时拒绝且不留声明文件");
  fs.unlinkSync(preExisting);
  cleanup(f2.base);

  section("3. 校验失败自动回滚");
  const f3 = mkFixture(true);
  const beforeMf = fs.readFileSync(path.join(f3.src, "manifest.json"), "utf8");
  r = run(["--id", "rollback-mod", "--name", "Rollback", "--short", "rollback", "--root", "Rollback", "--src", f3.src, "--tests-dir", f3.tests]);
  assert(r.status === 1 && /已回滚/.test(r.stderr), "3.1 接入校验失败返回非零并提示回滚");
  assert(!fs.existsSync(path.join(f3.src, "04a-02-rollback.js")), "3.2 失败后声明文件已删除");
  assert(!fs.existsSync(path.join(f3.tests, "adapter_rollback_skeleton.js")), "3.3 失败后测试骨架已删除");
  assert(fs.readFileSync(path.join(f3.src, "manifest.json"), "utf8") === beforeMf, "3.4 失败后 manifest 恢复原状");
  cleanup(f3.base);

  console.log("\n" + (failures ? "FAILURES: " + failures : "ALL PASS") + " / " + passes);
  process.exit(failures ? 1 : 0);
} catch (e) { console.error("EXCEPTION:", e && e.stack || e); process.exit(1); }
})();
