/* 职责：面板元数据单一注册表（2026-12-22 P2）。
   页签按钮/面板壳、切页渲染分发、命令面板页签候选与关键词全部从这里派生；
   新增页签只需在 MCE_PANELS 追一项，不再同步改 ensureDom / switchOuterTab / 命令面板三处。 */
var MCE_PANELS = [
	{ id: "player", title: "玩家的游戏", keywords: "玩家 游戏 作弊 预设 加成 状态 金钱 特质 身体 技能", render: function () { return renderPlayerGame(); } },
	{ id: "char", title: "角色", keywords: "角色 NPC 好感 关系 阶段 转化 快速面板 属性 武器", render: function () { return renderCards(); } },
	{ id: "stage", title: "阶段", keywords: "阶段 恋爱 转化 恋人 卡槽 条件", render: function () { return renderStagePane(); } },
	{ id: "scenes", title: "剧情", keywords: "剧情 场景 直达 解锁 任务", render: function () { return renderScenes(); } },
	{ id: "places", title: "场景", keywords: "场景 地点 阶段 市政 农场 矿场 森林 学校 监狱", render: function () { return renderPlaces(); } },
	{ id: "global", title: "全局", keywords: "全局 主题 外观 回退 撤销 留痕 错误 日志 锁定 自动搬运 防护 纯净", render: function () { return renderGlobal(); } },
	{ id: "mods", title: "Mod作弊", keywords: "mod 模组 作弊 适配器 任务 剧情 数值", render: function () { return renderModCheats(); } },
	{ id: "yanling", title: "言灵", keywords: "言灵 命令 天气 衣物 怀孕 名声 庇护", render: function () { return renderYanling(); } },
	{ id: "outfit", title: "衣装", keywords: "衣装 服装 服装库 类型 工坊 衣柜", render: function () { return renderOutfit(); } },
	{ id: "calendar", title: "日历", keywords: "日历 事件 租金 到期 假期", render: function () { return renderCalendar(); } }
];
function mbCEPanelDefs() {
	/** @type {any[]} */
	var out = [];
	MCE_PANELS.forEach(function (p) { out.push({ id: p.id, title: p.title, keywords: p.keywords }); });
	return out;
}
function mbCEPanelRenders() {
	/** @type {any} */
	var out = {};
	MCE_PANELS.forEach(function (p) { out[p.id] = p.render; });
	return out;
}

