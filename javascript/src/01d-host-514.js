/* 职责：DoL 0.5.14 原版变量重组的兼容适配层。
   0.5.14「Quietus」把农场 / 租金 / 贝利 / 罗宾 / 凯拉尔 / 格威岚 / 象牙怨灵 / 狼群 / 博物馆等
   原版顶层变量收拢进对象并改 snake_case → camelCase。
   本段只提供「旧路径 → 新路径」解析与少量列表/记忆读写助手，不改 UI，不改旧版行为。 */
function mbCEHostParseVer(text) {
	var parts = String(text || "").split(".");
	var nums = [];
	for (var i = 0; i < parts.length && i < 4; i++) {
		var m = /^(\d+)/.exec(parts[i]);
		nums.push(m ? parseInt(m[1], 10) : 0);
	}
	while (nums.length < 4) { nums.push(0); }
	return nums[0] * 1000000 + nums[1] * 10000 + nums[2] * 100 + nums[3];
}
function mbCEHostVerNum() {
	try {
		var w = (typeof window !== "undefined") ? window : null;
		var sc = w && w.StartConfig ? w.StartConfig : null;
		if (!sc) { return 0; }
		var num = Number(sc.version_numeric);
		if (isFinite(num) && num > 0) { return num; }
		return mbCEHostParseVer(sc.version || "");
	} catch (e) { return 0; }
}
function mbCEIs514() { return mbCEHostVerNum() >= 51400; }

/* 0.5.14 旧路径 → 新路径（长键优先；未命中原样返回） */
var MB_CE_PATH_MAP_514 = {
	"farm_stage": "alexFarm.stage",
	"farm.wall": "alexFarm.upgrades.wall",
	"farm.tower": "alexFarm.upgrades.tower",
	"farm.woodland": "alexFarm.upgrades.woodland",
	"farm.kennel": "alexFarm.upgrades.kennel",
	"farm.barn": "alexFarm.upgrades.barn",
	"farm.stable": "alexFarm.upgrades.stable",
	"farm.coop": "alexFarm.upgrades.coop",
	"farm.parasitebarn": "alexFarm.upgrades.parasiteBarn",
	"farm.irrigation": "alexFarm.upgrades.irrigatedFields",
	"farm.build_timer": "alexFarm.upgrades.daysUntilBuilt",
	"farm.build_finished": "alexFarm.upgrades.finishedUnseen",
	"farm.build": "alexFarm.upgrades.buildInProgress",
	"farm.clearing": "alexFarm.clearingLeft",
	"farm.aggro": "alexFarm.remyEncroachment",
	"farm.wage": "alexFarm.hourlyWage",
	"farm.beasts": "alexFarm.animalRespect",
	"farm.stock": "alexFarm.stock",
	"farm.milking": "alexFarm.milking",
	"farm.tower_guard": "alexFarm.towerGuard",
	"farm.still_timer": "alexFarm.lab.daysUntilNextPhial",
	"farm.workday": "alexFarm.workday",
	"farm_attack_timer": "alexFarm.assault.daysUntilNext",
	"lurkers_stored": "alexFarm.lab.lurkersCaged",
	"phials_stored": "alexFarm.lab.phialsStored",
	"renttime": "bailey.rent.daysUntilDue",
	"rentTime": "bailey.rent.daysUntilDue",
	"rentmoney": "bailey.rent.amount",
	"rentMoney": "bailey.rent.amount",
	"rentstage": "bailey.rent.timesRaised",
	"rentStage": "bailey.rent.timesRaised",
	"rentsale": "bailey.rent.nextBuyer",
	"rentSale": "bailey.rent.nextBuyer",
	"babyRent": "bailey.rent.extraForChildren",
	"baileypaychain": "bailey.rent.paymentsInARow",
	"baileyRefusedToPay": "bailey.rent.safehouseRefusals",
	"baileyRefusedToPayTotal": "bailey.rent.unpaidRentMoney",
	"baileyRefusedToPayTotalStat": "bailey.rent.unpaidRentMoneyLifetime",
	"soldCount": "bailey.rent.timesSoldPc",
	"baileySold": "bailey.rent.pcCurrentlySold",
	"bailey_confiscation": "bailey.rent.confiscation",
	"baileyReunionScene": "bailey.reunionToPlay",
	"baileydefeated": "bailey.fights.timesPcWon",
	"baileydefeatedlewd": "bailey.fights.timesPcMadeBaileyCum",
	"baileydefeatedchain": "bailey.fights.pcWinsSinceLastPaid",
	"robinromance": "robin.romance",
	"robinpaid": "robin.rent.pcPaysForRobin",
	"robinmoney": "robin.money.savings",
	"robin.timer.hurt": "robin.hurt.daysLeft",
	"robindebtevent": "robin.punishment.daysLeft",
	"robinReunionScene": "robin.reunion.whichToPlay",
	"gwylanSeen": "npcMemories.Gwylan",
	"kylarSeen": "npcMemories.Kylar",
	"gwylanTalked": "gwylan.clothesTalkedAbout",
	"gwylan.stage": "gwylan.loveMilestone",
	"weekly.gwylanNoHeat": "weekly.gwylan.noHeat",
	"gwylanbed": "gwylan.inBed",
	"gwylanRescue": "gwylan.rescue",
	"gwylanWake": "gwylan.wake",
	"gwylanTea": "gwylan.tea",
	"kylarwatched": "kylar.stalking.inProgress",
	"kylarwatchedtimer": "kylar.stalking.hoursLeft",
	"kylar.timer.love": "kylar.orphanage.napsUntilNextLoveConfession",
	"kylar.raped": "kylar.sex.timesRapedPc",
	"kylar.fameStage": "kylar.lewdPictureStage",
	"kylarReunionScene": "kylar.searchingForPc",
	"robinmissing": "robin.punishment.current",
	"syndromekylar": "kylar.stockholm",
	"alex_countdown": "alex.daysUntilConfession",
	"museum_horse_success": "museum.demonstrations.pcEnduredHorse",
	"museum_stool_success": "museum.demonstrations.pcEnduredDuckingStool",
	"wolfpacktrust": "wolfPack.standing.trust",
	"wolfpackfear": "wolfPack.standing.fear",
	"syndromewolves": "wolfPack.standing.stockholm",
	"wolfpackleader": "wolfPack.standing.pcLeadsPack",
	"wolfpackharmony": "wolfPack.mood.harmony",
	"wolfpackferocity": "wolfPack.mood.ferocity",
	"wolfbed": "wolfPack.sleep.inBedWithPc",
	"wolfwake": "wolfPack.sleep.wokenByPackTonight",
	"wolfstate": "wolfPack.hunt.packLocation",
	"huntstate": "wolfPack.hunt.stage",
	"wolfpackspray": "wolfPack.hunt.tookSprayCharge",
	"wolfcavedig": "wolfPack.digProgress",
	"wolfevent": "wolfPack.eventDue"
};
function mbCEVanillaSafeGet(V, path) {
	return safeGetObj(V, mbCEVanillaPath(path));
}
function mbCEVanillaPath(path) {
	var p = String(path || "");
	if (!mbCEIs514() || !p) { return p; }
	if (Object.prototype.hasOwnProperty.call(MB_CE_PATH_MAP_514, p)) { return MB_CE_PATH_MAP_514[p]; }
	var keys = Object.keys(MB_CE_PATH_MAP_514);
	for (var i = 0; i < keys.length; i++) {
		var k = keys[i];
		if (p.indexOf(k + ".") === 0) { return MB_CE_PATH_MAP_514[k] + p.slice(k.length); }
	}
	return p;
}
function mbCEVanillaParts(path) { return String(mbCEVanillaPath(path)).split("."); }
function mbCEVanillaGet(V, path) {
	if (!V) { return undefined; }
	var parts = mbCEVanillaParts(path), cur = V;
	for (var i = 0; i < parts.length; i++) {
		if (cur === null || typeof cur !== "object") { return undefined; }
		cur = cur[parts[i]];
	}
	return cur;
}
function mbCEVanillaSet(V, path, val) {
	if (!V) { return false; }
	var parts = mbCEVanillaParts(path), cur = V;
	for (var i = 0; i < parts.length - 1; i++) {
		if (cur[parts[i]] === null || typeof cur[parts[i]] !== "object") { return false; }
		cur = cur[parts[i]];
	}
	cur[parts[parts.length - 1]] = val;
	return true;
}
function mbCEVanillaDelete(V, path) {
	if (!V) { return false; }
	var parts = mbCEVanillaParts(path), cur = V;
	for (var i = 0; i < parts.length - 1; i++) {
		if (cur[parts[i]] === null || typeof cur[parts[i]] !== "object") { return false; }
		cur = cur[parts[i]];
	}
	try { delete cur[parts[parts.length - 1]]; } catch (e) { cur[parts[parts.length - 1]] = undefined; }
	return true;
}

/* 格威岚 / 凯拉尔「已见」事件在 0.5.14 迁入 $npcMemories.<Npc>（数组），标记名映射表在 01e-vars-514.js */
function mbCEGwylanMemToken(tok, legacyToNew) {
	if (!mbCEIs514() || !legacyToNew) { return String(tok); }
	return Object.prototype.hasOwnProperty.call(MB_CE_GWYLAN_MEM_514, tok) ? MB_CE_GWYLAN_MEM_514[tok] : String(tok);
}
function mbCEGwylanSeenHas(V, tok) {
	if (!V) { return false; }
	if (mbCEIs514()) {
		var mem = V.npcMemories && V.npcMemories.Gwylan;
		if (Array.isArray(mem)) { return mem.indexOf(mbCEGwylanMemToken(tok, true)) !== -1; }
		return false;
	}
	return Array.isArray(V.gwylanSeen) && V.gwylanSeen.indexOf(tok) !== -1;
}
function mbCEGwylanSeenAdd(V, tok) {
	if (!V) { return false; }
	if (mbCEIs514()) {
		if (!V.npcMemories || typeof V.npcMemories !== "object") { V.npcMemories = {}; }
		if (!Array.isArray(V.npcMemories.Gwylan)) { V.npcMemories.Gwylan = []; }
		var m = mbCEGwylanMemToken(tok, true);
		if (V.npcMemories.Gwylan.indexOf(m) === -1) { V.npcMemories.Gwylan.push(m); }
		return true;
	}
	if (!Array.isArray(V.gwylanSeen)) { V.gwylanSeen = []; }
	if (V.gwylanSeen.indexOf(tok) === -1) { V.gwylanSeen.push(tok); }
	return true;
}
function mbCEGwylanSeenRemove(V, tok) {
	if (!V) { return false; }
	if (mbCEIs514()) {
		var mem = V.npcMemories && V.npcMemories.Gwylan;
		if (!Array.isArray(mem)) { return false; }
		var i = mem.indexOf(mbCEGwylanMemToken(tok, true));
		if (i !== -1) { mem.splice(i, 1); return true; }
		return false;
	}
	if (!Array.isArray(V.gwylanSeen)) { return false; }
	var j = V.gwylanSeen.indexOf(tok);
	if (j !== -1) { V.gwylanSeen.splice(j, 1); return true; }
	return false;
}
function mbCEKylarSeenHas(V, tok) {
	if (!V) { return false; }
	if (mbCEIs514()) {
		var mem = V.npcMemories && V.npcMemories.Kylar;
		return Array.isArray(mem) && mem.indexOf(mbCEKylarMemToken(tok)) !== -1;
	}
	return Array.isArray(V.kylarSeen) && V.kylarSeen.indexOf(tok) !== -1;
}
function mbCEKylarSeenAdd(V, tok) {
	if (!V) { return false; }
	if (mbCEIs514()) {
		if (!V.npcMemories || typeof V.npcMemories !== "object") { V.npcMemories = {}; }
		if (!Array.isArray(V.npcMemories.Kylar)) { V.npcMemories.Kylar = []; }
		var km = mbCEKylarMemToken(tok);
		if (V.npcMemories.Kylar.indexOf(km) === -1) { V.npcMemories.Kylar.push(km); }
		return true;
	}
	if (!Array.isArray(V.kylarSeen)) { V.kylarSeen = []; }
	if (V.kylarSeen.indexOf(tok) === -1) { V.kylarSeen.push(tok); }
	return true;
}
function mbCEKylarSeenRemove(V, tok) {
	if (!V) { return false; }
	if (mbCEIs514()) {
		var mem = V.npcMemories && V.npcMemories.Kylar;
		if (!Array.isArray(mem)) { return false; }
		var i = mem.indexOf(mbCEKylarMemToken(tok));
		if (i !== -1) { mem.splice(i, 1); return true; }
		return false;
	}
	if (!Array.isArray(V.kylarSeen)) { return false; }
	var j = V.kylarSeen.indexOf(tok);
	if (j !== -1) { V.kylarSeen.splice(j, 1); return true; }
	return false;
}
/* 0.5.14 原版记忆标记（$npcMemories.<Npc>）通用读写 */
function mbCEVanillaMemHas514(V, npc, tok) {
	var arr = V && V.npcMemories && V.npcMemories[npc];
	return Array.isArray(arr) && arr.indexOf(tok) !== -1;
}
function mbCEVanillaMemSet514(V, npc, tok, on) {
	if (!V) { return false; }
	if (!V.npcMemories || typeof V.npcMemories !== "object") { V.npcMemories = {}; }
	if (!Array.isArray(V.npcMemories[npc])) { V.npcMemories[npc] = []; }
	var arr = V.npcMemories[npc], i = arr.indexOf(tok);
	if (on) { if (i === -1) { arr.push(tok); } }
	else if (i !== -1) { arr.splice(i, 1); }
	return (arr.indexOf(tok) !== -1) === !!on;
}
/* 农场根对象：0.5.14 → $alexFarm；旧版 → $farm */
function mbCEFarmRoot(V) {
	if (!V) { return null; }
	if (mbCEIs514()) { return (V.alexFarm && typeof V.alexFarm === "object") ? V.alexFarm : null; }
	return (V.farm && typeof V.farm === "object") ? V.farm : null;
}
function mbCEFarmStage(V) {
	if (!V) { return undefined; }
	if (mbCEIs514()) { return V.alexFarm && typeof V.alexFarm === "object" ? V.alexFarm.stage : undefined; }
	return V.farm_stage;
}
/* 格威岚「聊过的服装套装」数组：0.5.14 → $gwylan.clothesTalkedAbout；旧版 → $gwylanTalked */
function mbCEGwylanTalkedArr(V, create) {
	if (!V) { return []; }
	if (mbCEIs514()) {
		if (!V.gwylan || typeof V.gwylan !== "object") {
			if (!create) { return []; }
			V.gwylan = {};
		}
		if (!Array.isArray(V.gwylan.clothesTalkedAbout)) {
			if (!create) { return []; }
			V.gwylan.clothesTalkedAbout = [];
		}
		return V.gwylan.clothesTalkedAbout;
	}
	if (!Array.isArray(V.gwylanTalked)) {
		if (!create) { return []; }
		V.gwylanTalked = [];
	}
	return V.gwylanTalked;
}
