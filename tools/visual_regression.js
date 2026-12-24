/* 视觉回归基线门禁（v2.6，2026-12-24）
 * 生成五主题预览页 docs/theme-preview.html，对比 tools/visual-baseline.json 中的 SHA256：
 *   - 主题 CSS / 预览 DOM 有任何肉眼可见改动 → 哈希漂移，门禁失败；
 *   - 确认改动是有意为之，运行 `node tools/visual_regression.js --update` 刷新基线并随提交。
 * 另校验预览页确实包含五套主题类与关键 token，防止「预览生成成功但少了一档」的静默失效。
 * 用法：node tools/visual_regression.js [--update]
 */
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const { spawnSync } = require("child_process");

const ROOT = path.join(__dirname, "..");
const PREVIEW = path.join(ROOT, "docs", "theme-preview.html");
const BASELINE = path.join(ROOT, "tools", "visual-baseline.json");
const THEMES = ["gold", "starry", "cyberpunk", "jade", "paper"];
const UPDATE = process.argv.indexOf("--update") !== -1;

function fail(msg) { console.error("FAIL: " + msg); process.exit(1); }
function sha256(buf) { return crypto.createHash("sha256").update(buf).digest("hex"); }

const gen = spawnSync(process.execPath, [path.join(__dirname, "theme_preview.js")], { cwd: ROOT, encoding: "utf8" });
if (gen.status !== 0) { fail("theme_preview.js 生成失败\n" + (gen.stdout || "") + (gen.stderr || "")); }
if (!fs.existsSync(PREVIEW)) { fail("缺预览页 " + PREVIEW); }
const buf = fs.readFileSync(PREVIEW);
const html = buf.toString("utf8");
const hash = sha256(buf);

if (html.indexOf("MapleBirchCE v2.6 五主题对照") === -1) { fail("预览页标题不是 v2.6 五主题版本"); }
if (html.indexOf(".mce-theme-pick-row") === -1 || html.indexOf(".mce-swatch") === -1) { fail("预览页缺主题色票样式（.mce-theme-pick-row / .mce-swatch）"); }
THEMES.forEach(function (t) {
	if (t !== "gold" && html.indexOf("mce-theme-" + t) === -1) { fail("预览页缺主题 " + t + " 的规则/节点"); }
});
["#mce-root.mce-theme-paper{", "--mce-accent-rgb:76,107,156", "color-scheme:light"].forEach(function (needle) {
	if (html.indexOf(needle) === -1) { fail("预览页 CSS 缺关键片段：" + needle); }
});

const next = {
	schema: 1,
	tool: "tools/visual_regression.js",
	preview: "docs/theme-preview.html",
	themes: THEMES,
	previewBytes: buf.length,
	previewSha256: hash
};
if (UPDATE || !fs.existsSync(BASELINE)) {
	fs.writeFileSync(BASELINE, JSON.stringify(next, null, 2) + "\n", "utf8");
	console.log((UPDATE ? "基线已更新: " : "基线不存在，已首次写入: ") + path.relative(ROOT, BASELINE));
	console.log("previewSha256 = " + hash + " (" + buf.length + " B, " + THEMES.length + " 主题)");
	process.exit(0);
}
let base = null;
try { base = JSON.parse(fs.readFileSync(BASELINE, "utf8")); } catch (e) { fail("视觉基线 JSON 损坏：" + e.message); }
if (!base || base.previewSha256 !== hash) {
	fail("视觉基线漂移：当前 " + hash + " ≠ 基线 " + (base && base.previewSha256) + "\n" +
		"若为有意 UI 改动，确认预览后运行 node tools/visual_regression.js --update 更新基线并随提交。");
}
console.log("PASS: 视觉回归基线一致（" + THEMES.length + " 主题，previewSha256=" + hash.slice(0, 12) + "…，" + buf.length + " B）");