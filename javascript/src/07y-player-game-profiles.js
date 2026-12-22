/* 职责：玩家的游戏 · 自定义方案与导入导出（2026-12-22 P1）。
   方案快照只包含声明键与值：schema / name / on（能力 id 白名单）/ subs（子开关白名单）/
   passive / mode；拒绝未知键与坏值。JSON 导入必须显式二次确认，写入走 pgprofile 留痕可回退。 */
var MB_CE_PG_PROFILE_SCHEMA = "mbce.pg.profile.v1";
var MB_CE_PG_PROFILE_KEY = "mbCE_pg_profiles_v1";
var MB_CE_PG_PROFILE_TOP = ["schema", "name", "on", "subs", "passive", "mode"];
MB_CSS +=
	".mce-pg-profile-box{margin:0 0 8px;padding:6px 8px;border:1px solid var(--mce-border-quiet);border-radius:var(--mce-radius);background:rgba(0,0,0,.12)}" +
	".mce-pg-profile-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:4px 0}" +
	".mce-pg-profile-item{display:inline-flex;align-items:center;gap:2px}" +
	".mce-pg-profile-del{padding:4px 8px;min-height:0}" +
	".mce-pg-profile-io{width:100%;box-sizing:border-box;resize:vertical;font-family:var(--mce-font-mono,monospace);font-size:var(--mce-fs-xs);background:var(--mce-bg-input);color:var(--mce-txt);border:1px solid var(--mce-border-soft);border-radius:var(--mce-radius-sm);padding:5px}" ;

function mbCEPGProfileSubKeys() {
	/** @type {any} */
	var out = {};
	MB_CE_PG_REGISTRY.forEach(function (e) {
		(e.subs || []).forEach(function (s) { if (s && s.id) { out[mbCEPGSubKey(e.id, s.id)] = 1; } });
	});
	return out;
}
function mbCEPGProfileSnapshot(name) {
	var st = mbCEPGState();
	/** @type {any} */
	var on = {}, subs = {};
	MB_CE_PG_REGISTRY.forEach(function (e) { on[e.id] = st.on[e.id] === 1 ? 1 : 0; });
	Object.keys(st.subs || {}).forEach(function (k) { subs[k] = Number(st.subs[k]) === 0 ? 0 : 1; });
	return { schema: MB_CE_PG_PROFILE_SCHEMA, name: String(name || "自定义方案").slice(0, 24), on: on, subs: subs, passive: st.passive === 0 ? 0 : 1, mode: st.mode === "vanilla" ? "vanilla" : "fun" };
}
function mbCEPGProfileCheckTop(obj) {
	if (!obj || typeof obj !== "object" || Array.isArray(obj)) { return "方案必须是 JSON 对象"; }
	var keys = Object.keys(obj);
	for (var i = 0; i < keys.length; i++) {
		if (MB_CE_PG_PROFILE_TOP.indexOf(keys[i]) === -1) { return "未知字段：" + keys[i]; }
	}
	return "";
}
function mbCEPGProfileCheckOn(on) {
	if (!on || typeof on !== "object" || Array.isArray(on)) { return "on 必须是对象"; }
	var keys = Object.keys(on);
	for (var i = 0; i < keys.length; i++) {
		if (!mbCEPGFind(keys[i])) { return "未知能力键：" + keys[i]; }
		if (on[keys[i]] !== 0 && on[keys[i]] !== 1) { return "能力值必须为 0/1：" + keys[i]; }
	}
	return "";
}
function mbCEPGProfileCheckSubs(subs, allow) {
	if (subs === undefined) { return ""; }
	if (!subs || typeof subs !== "object" || Array.isArray(subs)) { return "subs 必须是对象"; }
	var keys = Object.keys(subs);
	for (var i = 0; i < keys.length; i++) {
		if (!allow[keys[i]]) { return "未知子开关键：" + keys[i]; }
		if (subs[keys[i]] !== 0 && subs[keys[i]] !== 1) { return "子开关键值必须为 0/1：" + keys[i]; }
	}
	return "";
}
function mbCEPGProfileCheckBasic(obj) {
	if (obj.schema !== MB_CE_PG_PROFILE_SCHEMA) { return "schema 不支持：" + String(obj.schema || "(空)"); }
	var name = (typeof obj.name === "string") ? obj.name.trim() : "";
	if (!name || name.length > 24) { return "方案名需为 1-24 个字符"; }
	return "";
}
function mbCEPGProfileCheckScalars(obj) {
	if (obj.passive !== undefined && obj.passive !== 0 && obj.passive !== 1) { return "passive 必须为 0/1"; }
	if (obj.mode !== undefined && obj.mode !== "fun" && obj.mode !== "vanilla") { return "mode 只能为 fun/vanilla"; }
	return "";
}
function mbCEPGProfileNormalize(obj) {
	return {
		schema: MB_CE_PG_PROFILE_SCHEMA,
		name: obj.name.trim(),
		on: obj.on,
		subs: obj.subs || {},
		passive: obj.passive === 0 ? 0 : 1,
		mode: obj.mode === "vanilla" ? "vanilla" : "fun"
	};
}
function mbCEPGProfileValidate(obj) {
	var topErr = mbCEPGProfileCheckTop(obj);
	if (topErr) { return { ok: false, error: topErr }; }
	var err = mbCEPGProfileCheckBasic(obj) || mbCEPGProfileCheckOn(obj.on) || mbCEPGProfileCheckSubs(obj.subs, mbCEPGProfileSubKeys()) || mbCEPGProfileCheckScalars(obj);
	if (err) { return { ok: false, error: err }; }
	return { ok: true, profile: mbCEPGProfileNormalize(obj) };
}
function mbCEPGProfileValidateText(text) {
	if (typeof text !== "string" || !text.trim()) { return { ok: false, error: "方案 JSON 为空" }; }
	var obj;
	try { obj = JSON.parse(text); } catch (e) { return { ok: false, error: "JSON 解析失败" }; }
	return mbCEPGProfileValidate(obj);
}
function mbCEPGProfilesLoad() {
	/** @type {any[]} */
	var out = [];
	try {
		var raw = localStorage.getItem(MB_CE_PG_PROFILE_KEY);
		if (!raw) { return out; }
		var arr = JSON.parse(raw);
		if (!Array.isArray(arr)) { return out; }
		arr.forEach(function (obj) {
			var v = mbCEPGProfileValidate(obj);
			if (v.ok) { out.push(/** @type {any} */ (v.profile)); }
		});
	} catch (e) { return out; }
	return out;
}
function mbCEPGProfilesSave(list) {
	try { localStorage.setItem(MB_CE_PG_PROFILE_KEY, JSON.stringify(list)); return true; } catch (e) { return false; }
}
function mbCEPGProfilesExport(name) {
	return JSON.stringify(mbCEPGProfileSnapshot(name || "自定义方案"));
}
function mbCEPGProfileClearEffects(V, st) {
	MB_CE_PG_REGISTRY.forEach(function (e) { st.on[e.id] = 0; });
	if (typeof mbCEPGRealRestoreAll === "function") { mbCEPGRealRestoreAll(V, st); }
	st.subs = {};
}
function mbCEPGProfileFillState(st, prof) {
	Object.keys(prof.subs).forEach(function (k) { st.subs[k] = prof.subs[k]; });
	MB_CE_PG_REGISTRY.forEach(function (e) { st.on[e.id] = prof.on[e.id] === 1 ? 1 : 0; });
	st.passive = prof.passive;
	st.mode = prof.mode;
	st.trait = 1;
}
function mbCEPGProfileActivate(V, st) {
	mbCEPGRegisterTrait();
	if (st.passive === 1) { mbCEPGPassiveOnce(V, st); }
	mbCEPGApplyAll(V, st);
	mbCEPGInstallMoneyHook();
}
function mbCEPGProfileTrace(V, before, prof) {
	if (!V.mbCE_wrote || typeof V.mbCE_wrote !== "object") { V.mbCE_wrote = {}; }
	var key = "pgprofile:" + Date.now() + ":" + prof.name;
	V.mbCE_wrote[key] = { type: "pgprofile", path: "mbCE_playerGame", before: before, after: prof, t: Date.now() };
	if (typeof mbCEWroteTrim === "function") { mbCEWroteTrim(V); }
}
function mbCEPGApplyProfileRaw(profile, label, opts) {
	var v = mbCEPGProfileValidate(profile);
	if (!v.ok) { return { ok: false, message: v.error }; }
	if (mbCEPGBlocked()) { return { ok: false, message: "纯净模式已开启，方案写入被拒绝" }; }
	var prof = /** @type {any} */ (v.profile);
	var V = mbCEPGV(), st = mbCEPGState();
	var before = mbCEPGProfileSnapshot("__before__");
	mbCEPGProfileClearEffects(V, st);
	mbCEPGProfileFillState(st, prof);
	mbCEPGProfileActivate(V, st);
	if (!(opts && opts.noTrace)) { mbCEPGProfileTrace(V, before, prof); }
	return { ok: true, profile: prof, message: "已应用玩家游戏方案「" + prof.name + "」" + (label ? "（" + label + "）" : "") };
}
function mbCEPGProfilesImport(text, confirmed) {
	var v = mbCEPGProfileValidateText(text);
	if (!v.ok) { return { ok: false, message: "方案拒绝：" + v.error, error: v.error }; }
	var prof = /** @type {any} */ (v.profile);
	if (confirmed !== true) { return { ok: false, needConfirm: true, profile: prof, message: "已校验方案「" + prof.name + "」，请显式点击「确认导入」" }; }
	return mbCEPGApplyProfileRaw(prof, "导入", null);
}
function mbCEPGProfileSaveCurrent(name) {
	var nm = String(name || "").trim();
	if (!nm || nm.length > 24) { return { ok: false, message: "方案名需为 1-24 个字符" }; }
	var prof = mbCEPGProfileSnapshot(nm);
	var list = mbCEPGProfilesLoad();
	list = list.filter(function (p) { return p.name !== nm; });
	if (list.length >= 12) { list = list.slice(1); }
	list.push(prof);
	if (!mbCEPGProfilesSave(list)) { return { ok: false, message: "方案保存失败（本地存储不可用）" }; }
	return { ok: true, profile: prof, message: "已保存自定义方案「" + nm + "」" };
}
function mbCEPGProfileDelete(name) {
	var list = mbCEPGProfilesLoad().filter(function (p) { return p.name !== name; });
	mbCEPGProfilesSave(list);
	return { ok: true, message: "已删除自定义方案「" + name + "」" };
}
function mbCEPGProfileApply(name) {
	var hit = mbCEPGProfilesLoad().filter(function (p) { return p.name === name; })[0];
	if (!hit) { return { ok: false, message: "未找到自定义方案「" + name + "」" }; }
	return mbCEPGApplyProfileRaw(hit, "自定义", null);
}
function mbCEUndoPGProfile(key, rec, V) {
	if (!rec || !rec.before) { return { ok: false, msg: "方案留痕缺少首次快照，无法回退" }; }
	var r = mbCEPGApplyProfileRaw(rec.before, "回退", { noTrace: true });
	if (!r.ok) { return { ok: false, msg: r.message }; }
	if (typeof mbCEUndoDropRecord === "function") { mbCEUndoDropRecord(V, key); }
	return { ok: true, msg: "已回退玩家游戏方案到导入前状态" };
}
