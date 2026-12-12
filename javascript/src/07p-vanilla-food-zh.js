/* 职责：原版食物中文名对照（07p 辅助段）。
   数据来源：ModI18N 0.5.12.13-chs-1.0.1a 的 foodstuff.js 译名，按英文名/键小写建表；
   仅作 CE 面板显示回退，不写存档、不改 setup.foodstuff。覆盖原版 165 条食物、0 缺失（233 键）。 */

var MB_CE_FOOD_ZH_BY_NAME = {
	"apple": "苹果", "apple crumble": "苹果酥", "apple strudel": "苹果卷", "apple_crumble": "苹果酥",
	"apple_strudel": "苹果卷", "arancini": "意式炸饭球", "baby bottle of breast milk": "小瓶装母乳", "baby_bottle_of_breast_milk": "小瓶装母乳",
	"bacon": "培根薄片", "bait worm": "饵虫", "bait_worm": "饵虫", "baitfish": "饵鱼",
	"bakewell tart": "杏仁果酱挞", "bakewell_tart": "杏仁果酱挞", "banana": "香蕉", "banana bread": "香蕉面包",
	"banana_bread": "香蕉面包", "bangers and mash": "土豆泥和香肠", "bangers_and_mash": "土豆泥和香肠", "bass": "海鲈",
	"beef": "牛肉", "beef wellington": "惠灵顿牛肉", "beef_wellington": "惠灵顿牛肉", "belgian bun": "比利时小圆面包",
	"belgian_bun": "比利时小圆面包", "bird egg": "鸟蛋", "bird_egg": "鸟蛋", "blackberry": "黑莓",
	"blood lemon": "血柠", "blood_lemon": "血柠", "bottle of breast milk": "瓶装母乳", "bottle of milk": "瓶装牛奶",
	"bottle of semen": "瓶装精液", "bottle_of_breast_milk": "瓶装母乳", "bottle_of_milk": "瓶装牛奶", "bottle_of_semen": "瓶装精液",
	"bread": "面包", "broccoli": "西兰花", "brownie": "布朗尼", "butter": "黄油",
	"cabbage": "卷心菜", "carbonara": "奶油培根意大利面", "carnation": "康乃馨", "carrot cake": "胡萝卜蛋糕",
	"carrot_cake": "胡萝卜蛋糕", "cauliflower": "花椰菜", "cauliflower cheese": "奶酪花椰菜", "cauliflower_cheese": "奶酪花椰菜",
	"cheese": "芝士", "cheese and crackers": "芝士与饼干", "cheese topped trout": "芝士鳟鱼", "cheese_and_crackers": "芝士与饼干",
	"cheese_topped_trout": "芝士鳟鱼", "cheeseburger": "芝士汉堡", "chelsea bun": "切尔西小圆面包", "chelsea_bun": "切尔西小圆面包",
	"cherry": "樱桃", "chicken": "鸡肉", "chicken egg": "鸡蛋", "chicken tikka masala": "鸡肉提卡",
	"chicken vindaloo": "温达卢辣鸡肉咖喱", "chicken_egg": "鸡蛋", "chicken_tikka_masala": "鸡肉提卡", "chicken_vindaloo": "温达卢辣鸡肉咖喱",
	"chilli con carne": "墨西哥辣肉酱", "chilli pepper": "辣椒", "chilli_con_carne": "墨西哥辣肉酱", "chilli_pepper": "辣椒",
	"chips": "薯条", "choc chip cookie": "巧克力曲奇", "choc_chip_cookie": "巧克力曲奇", "chocolate": "巧克力",
	"chub": "雅罗鱼", "clam": "蛤蜊", "clam chowder": "蛤蜊浓汤", "clam_chowder": "蛤蜊浓汤",
	"cocoa powder": "杯装可可粉", "cocoa_powder": "杯装可可粉", "cod": "鳕鱼", "cream": "奶油",
	"crème brûlée": "焦糖布丁罐", "creme_brulee": "焦糖布丁罐", "crumpet": "松脆饼", "daisy": "雏菊",
	"date": "椰枣", "eel": "鳗鱼", "fish and chips": "炸鱼薯条", "fish_and_chips": "炸鱼薯条",
	"flapjack": "燕麦小方", "flounder": "比目鱼", "flour": "面粉", "full english breakfast": "英式早餐",
	"full_english_breakfast": "英式早餐", "garlic bulb": "大蒜", "garlic_bulb": "大蒜", "ghostbrew": "幽灵菇酒",
	"ghostshroom": "幽灵菇", "grayling": "茴鱼", "haddock": "黑线鳕鱼", "hamburger": "汉堡",
	"herring": "鲱鱼", "honey": "蜂蜜", "honeyed pork": "蜜汁猪肉", "honeyed_pork": "蜜汁猪肉",
	"jam": "杯装果酱", "jammie dodger": "果酱夹心饼干", "jammie_dodger": "果酱夹心饼干", "kedgeree": "鱼蛋烩饭",
	"lasagne": "千层面", "lemon": "柠檬", "lemon meringue pie": "柠檬酥皮派", "lemon_meringue_pie": "柠檬酥皮派",
	"lemonade": "杯装柠檬水", "lily": "百合", "lime": "酸橙", "linguine": "扁意面",
	"lotus": "睡莲", "macaroni cheese": "奶酪通心粉", "macaroni_cheese": "奶酪通心粉", "mackerel": "鲭鱼",
	"melting moment": "入口即化饼干", "melting_moment": "入口即化饼干", "mince pie": "百果馅饼", "mince_pie": "百果馅饼",
	"mushroom": "蘑菇", "naan bread": "馕饼", "naan_bread": "馕饼", "oats": "杯装燕麦",
	"omelette": "煎蛋卷", "onion": "洋葱", "onion bhaji": "洋葱巴哈吉", "onion_bhaji": "洋葱巴哈吉",
	"orange": "橘子", "orange juice": "杯装橙汁", "orange_juice": "杯装橙汁", "orchid": "兰花",
	"oyster pearl": "牡蛎珍珠", "oyster_pearl": "牡蛎珍珠", "pasta": "意大利面", "pastry": "酥皮",
	"peach": "桃子", "peach panzanella": "意式蜜桃沙拉", "peach_panzanella": "意式蜜桃沙拉", "pear": "梨",
	"pepper": "灯笼椒", "perch": "河鲈", "pike": "狗鱼", "pink rose": "粉玫瑰",
	"pink_rose": "粉玫瑰", "pizza": "披萨", "plum": "李子", "plum pudding": "李子布丁",
	"plum_pudding": "李子布丁", "plumeria": "鸡蛋花", "poached pear": "蜜梨", "poached_pear": "蜜梨",
	"poppy": "罂粟", "pork": "猪肉", "porridge": "麦片粥", "potato": "土豆",
	"potato pancake": "土豆煎饼", "potato_pancake": "土豆煎饼", "prawn": "大虾", "prawn bisque": "鲜虾浓汤",
	"prawn_bisque": "鲜虾浓汤", "quiche": "法式咸派", "red rose": "红玫瑰", "red wine": "红酒",
	"red_rose": "红玫瑰", "red_wine": "红酒", "rice": "杯装米", "rich biscuit": "富贵饼干",
	"rich_biscuit": "富贵饼干", "roach": "拟鲤", "roast dinner": "晚餐烤肉", "roast_dinner": "晚餐烤肉",
	"salad": "沙拉", "salmon": "鲑鱼", "salmon wellington": "惠灵顿鲑鱼", "salmon_wellington": "惠灵顿鲑鱼",
	"salt": "盐", "samosa": "咖喱角", "sausage": "香肠", "sausage roll": "香肠卷",
	"sausage_roll": "香肠卷", "scone": "司康饼", "shortbread": "黄油酥饼", "souffle": "舒芙蕾",
	"soufflé": "舒芙蕾", "spaghetti bolognese": "肉酱意大利面", "spaghetti_bolognese": "肉酱意大利面", "spinach": "菠菜叶",
	"sponge cake": "海绵蛋糕", "sponge_cake": "海绵蛋糕", "steak": "牛排", "sticky toffee pudding": "太妃布丁",
	"sticky_toffee_pudding": "太妃布丁", "strange flower": "奇怪的花", "strange_flower": "奇怪的花", "strawberry": "草莓",
	"stuffing": "馅料丸子", "sugar": "小勺糖", "sunflower": "向日葵", "sweet and sour chicken": "糖醋鸡肉",
	"sweet_and_sour_chicken": "糖醋鸡肉", "swiss roll": "瑞士卷", "swiss_roll": "瑞士卷", "tart": "水果挞",
	"tomato": "西红柿", "trout": "鳟鱼", "truffle": "松露", "tulip": "郁金香",
	"turnip": "萝卜", "turnip soup": "萝卜浓汤", "turnip_soup": "萝卜浓汤", "valentines chocolate": "情人节巧克力",
	"valentines_chocolate": "情人节巧克力", "vegetable oil": "植物油", "vegetable_oil": "植物油", "wheat": "杯装小麦",
	"white rose": "白玫瑰", "white wine": "白葡萄酒", "white_rose": "白玫瑰", "white_wine": "白葡萄酒",
	"whiting": "牙鳕", "wild carrot": "野胡萝卜", "wild honeycomb": "野生蜂巢", "wild_carrot": "野胡萝卜",
	"wild_honeycomb": "野生蜂巢", "wolfbrew": "狼菇酒", "wolfshroom": "狼菇", "yorkshire pudding": "约克郡布丁",
	"yorkshire_pudding": "约克郡布丁"
};

function mbCEFoodZh(key) {
	if (MCE_FOOD_ZH[key]) { return MCE_FOOD_ZH[key]; }
	var d = mbCEFoodDef(key);
	if (d && d.cn_name_cap) { return String(d.cn_name_cap); }
	var en = d && (d.name || d.singular);
	if (en && MB_CE_FOOD_ZH_BY_NAME[String(en).toLowerCase()]) { return MB_CE_FOOD_ZH_BY_NAME[String(en).toLowerCase()]; }
	return en ? String(en) : String(key);
}
