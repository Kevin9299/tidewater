'use strict';
// 千年之城 — 核心：常數、亂數、顏色、資料表
const G = window.G = {};
G.TW = 64; G.TH = 32;        // 一格在縮放 1 時的寬高（世界像素）
G.SS = 2;                    // 精靈圖解析度倍率
G.N = 128;                   // 地圖邊長
G.SAVE_VER = 1;

// ---------- 亂數 ----------
G.rng = function (seed) {
	let s = (seed >>> 0) || 0x9e3779b9;
	return function () {
		s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
		return s / 4294967296;
	};
};
G.hash = function (a, b, c) {
	let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul((c | 0) + 1, 1442695041);
	h = Math.imul(h ^ (h >>> 13), 1274126177);
	return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
G.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
G.lerp = (a, b, t) => a + (b - a) * t;

// ---------- 顏色 ----------
const _hexCache = new Map();
G.rgb = function (hex) {
	let r = _hexCache.get(hex);
	if (r) return r;
	let h = hex.replace('#', '');
	if (h.length === 3) h = h.split('').map(c => c + c).join('');
	r = [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
	_hexCache.set(hex, r);
	return r;
};
G.night = false; // 生成夜間精靈圖時為 true
const NIGHT_TINT = [14, 20, 48];
// 取色：k>0 變亮，k<0 變暗；夜間自動偏暗藍
G.c = function (hex, k, a) {
	let [r, g, b] = G.rgb(hex);
	k = k || 0;
	if (k > 0) { r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; }
	else if (k < 0) { r *= 1 + k; g *= 1 + k; b *= 1 + k; }
	if (G.night) {
		const t = 0.66;
		r = r * (1 - t) + NIGHT_TINT[0] * t * 1.0 + r * 0.05;
		g = g * (1 - t) + NIGHT_TINT[1] * t + g * 0.05;
		b = b * (1 - t) + NIGHT_TINT[2] * t + b * 0.1;
	}
	r = Math.round(G.clamp(r, 0, 255)); g = Math.round(G.clamp(g, 0, 255)); b = Math.round(G.clamp(b, 0, 255));
	return a === undefined ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${a})`;
};
// 自發光的顏色（夜間不變暗）
G.glow = function (hex, a) {
	const [r, g, b] = G.rgb(hex);
	return a === undefined ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${a})`;
};

// ---------- 時代 ----------
G.ERAS = [
	{ name: '燃煤時代', year: 1900, cost: 0, desc: '蒸汽與磚造的城市起點。' },
	{ name: '燃氣時代', year: 1940, cost: 120, desc: '天然氣發電、地鐵與醫院。' },
	{ name: '太陽能時代', year: 1980, cost: 500, desc: '玻璃帷幕大樓、太陽能板。' },
	{ name: '風力時代', year: 2010, cost: 1400, desc: '風力發電、海水淡化、地標塔。' },
	{ name: '核分裂時代', year: 2050, cost: 3800, desc: '核能電廠、研究院、警政總部。' },
	{ name: '核融合時代', year: 2150, cost: 9000, desc: '磁浮列車、白色流線型建築。' },
	{ name: '反物質時代', year: 2400, cost: 22000, desc: '奈米醫療、量子實驗室、空氣取水。' },
	{ name: '微型黑洞時代', year: 2700, cost: 52000, desc: '傳送中心、浮空環狀建築。' },
	{ name: '戴森球時代', year: 3000, cost: 120000, desc: '戴森球碎片供能、太空電梯。' },
];
// 時代 → 建築風格（0 古典 1 現代 2 未來 3 遠未來）
G.STYLE_OF_ERA = [0, 0, 1, 1, 1, 2, 2, 3, 3];
G.maxLevelForEra = e => e <= 0 ? 3 : e <= 2 ? 4 : 5;
G.eraMult = e => 1 + e * 0.3;

// ---------- 分區 ----------
// kind: 0 空地 1 道路 2 住宅 3 商業 4 工業 5 設施
G.K = { EMPTY: 0, ROAD: 1, R: 2, C: 3, I: 4, S: 5 };
G.ZONE_NAMES = { 2: '住宅區', 3: '商業區', 4: '工業區' };
G.ZONE_COLORS = { 2: '#4fbf6b', 3: '#3f8fe0', 4: '#e0a43a' };
G.CAP = { // 每級容量（居民或職位）
	2: [0, 8, 30, 90, 260, 700],
	3: [0, 6, 20, 60, 170, 450],
	4: [0, 10, 28, 70, 150, 320],
};
G.POWER_USE = { 2: [0, 1, 2, 4, 8, 15], 3: [0, 2, 3, 6, 11, 18], 4: [0, 3, 5, 9, 14, 22] };

// ---------- 建築（設施） ----------
// svc: 服務類型；r: 半徑；pw: 發電量(MW)；wt: 供水量；use: 用電；happy: 幸福加成；tech: 科技點/月；pol: 污染
G.CATS = [
	{ id: 'look', name: '查看' },
	{ id: 'road', name: '道路' },
	{ id: 'zone', name: '分區' },
	{ id: 'power', name: '電力' },
	{ id: 'water', name: '水利' },
	{ id: 'safety', name: '治安消防' },
	{ id: 'health', name: '醫療' },
	{ id: 'edu', name: '教育科研' },
	{ id: 'transit', name: '交通' },
	{ id: 'park', name: '公園' },
	{ id: 'landmark', name: '地標' },
	{ id: 'dozer', name: '拆除' },
];
G.B = {
	// 電力
	coal: { name: '燃煤發電廠', cat: 'power', w: 3, h: 3, cost: 9000, up: 120, era: 0, pw: 160, pol: 90, desc: '便宜但污染很重' },
	gas: { name: '燃氣發電廠', cat: 'power', w: 3, h: 3, cost: 16000, up: 200, era: 1, pw: 300, pol: 35, desc: '污染較低' },
	solar: { name: '太陽能電廠', cat: 'power', w: 4, h: 4, cost: 22000, up: 90, era: 2, pw: 220, pol: 0, desc: '零污染' },
	wind: { name: '風力發電機', cat: 'power', w: 1, h: 1, cost: 4500, up: 25, era: 3, pw: 55, pol: 0, desc: '小型零污染' },
	fission: { name: '核分裂電廠', cat: 'power', w: 4, h: 4, cost: 90000, up: 1500, era: 4, pw: 2600, pol: 5, desc: '巨量電力' },
	fusion: { name: '核融合電廠', cat: 'power', w: 3, h: 3, cost: 260000, up: 3000, era: 5, pw: 9000, pol: 0, desc: '乾淨的恆星之火' },
	antimatter: { name: '反物質電廠', cat: 'power', w: 3, h: 3, cost: 700000, up: 6000, era: 6, pw: 30000, pol: 0, desc: '湮滅能量' },
	blackhole: { name: '微型黑洞電廠', cat: 'power', w: 4, h: 4, cost: 2000000, up: 12000, era: 7, pw: 110000, pol: 0, desc: '霍金輻射發電' },
	dyson: { name: '戴森球碎片接收站', cat: 'power', w: 4, h: 4, cost: 6000000, up: 20000, era: 8, pw: 500000, pol: 0, desc: '接收恆星能量' },
	// 水利
	pump: { name: '抽水站', cat: 'water', w: 1, h: 1, cost: 2500, up: 20, era: 0, wt: 120, use: 2, desc: '靠近水邊效率加倍' },
	tower: { name: '水塔', cat: 'water', w: 1, h: 1, cost: 4000, up: 30, era: 0, wt: 160, use: 2, desc: '' },
	desal: { name: '海水淡化廠', cat: 'water', w: 2, h: 2, cost: 60000, up: 900, era: 3, wt: 2400, use: 40, desc: '' },
	airwater: { name: '空氣取水塔', cat: 'water', w: 2, h: 2, cost: 400000, up: 3000, era: 6, wt: 30000, use: 200, desc: '' },
	// 治安消防
	police: { name: '警察局', cat: 'safety', w: 2, h: 2, cost: 6000, up: 80, era: 0, svc: 'police', r: 14, use: 5, desc: '提升治安' },
	policehq: { name: '警政總部', cat: 'safety', w: 3, h: 3, cost: 60000, up: 1200, era: 4, svc: 'police', r: 28, use: 20, desc: '' },
	fire: { name: '消防局', cat: 'safety', w: 2, h: 2, cost: 6000, up: 75, era: 0, svc: 'fire', r: 15, use: 5, desc: '安心感（本城無災害）' },
	// 醫療
	clinic: { name: '診所', cat: 'health', w: 2, h: 2, cost: 5000, up: 70, era: 0, svc: 'health', r: 11, use: 4, desc: '' },
	hospital: { name: '醫院', cat: 'health', w: 3, h: 3, cost: 30000, up: 350, era: 1, svc: 'health', r: 24, use: 15, desc: '' },
	nanomed: { name: '奈米醫療中心', cat: 'health', w: 3, h: 3, cost: 300000, up: 2500, era: 6, svc: 'health', r: 40, use: 60, happy: 5, desc: '' },
	// 教育科研
	school: { name: '小學', cat: 'edu', w: 2, h: 2, cost: 5000, up: 70, era: 0, svc: 'edu', r: 12, use: 4, tech: 1, desc: '' },
	univ: { name: '大學', cat: 'edu', w: 3, h: 3, cost: 40000, up: 450, era: 1, svc: 'edu', r: 26, use: 15, tech: 6, desc: '大量科技點' },
	library: { name: '圖書館', cat: 'edu', w: 2, h: 2, cost: 9000, up: 80, era: 0, svc: 'edu', r: 10, use: 3, tech: 2, happy: 2, desc: '' },
	research: { name: '研究院', cat: 'edu', w: 3, h: 3, cost: 120000, up: 2000, era: 4, svc: 'edu', r: 20, use: 40, tech: 25, desc: '' },
	quantum: { name: '量子實驗室', cat: 'edu', w: 2, h: 2, cost: 500000, up: 5000, era: 6, svc: 'edu', r: 16, use: 120, tech: 90, desc: '' },
	// 交通
	bus: { name: '公車站', cat: 'transit', w: 1, h: 1, cost: 800, up: 10, era: 0, svc: 'transit', r: 7, desc: '減少附近車流' },
	metro: { name: '捷運站', cat: 'transit', w: 2, h: 2, cost: 25000, up: 250, era: 1, svc: 'transit', r: 14, use: 10, desc: '' },
	maglev: { name: '磁浮車站', cat: 'transit', w: 3, h: 3, cost: 220000, up: 2400, era: 5, svc: 'transit', r: 26, use: 60, desc: '' },
	teleport: { name: '傳送中心', cat: 'transit', w: 2, h: 2, cost: 1500000, up: 9000, era: 7, svc: 'transit', r: 45, use: 300, happy: 4, desc: '' },
	// 公園
	park: { name: '小公園', cat: 'park', w: 1, h: 1, cost: 600, up: 5, era: 0, svc: 'park', r: 5, desc: '' },
	plaza: { name: '廣場噴泉', cat: 'park', w: 2, h: 2, cost: 4000, up: 20, era: 0, svc: 'park', r: 8, desc: '' },
	bigpark: { name: '大型公園', cat: 'park', w: 3, h: 3, cost: 12000, up: 50, era: 0, svc: 'park', r: 13, desc: '' },
	skygarden: { name: '空中花園', cat: 'park', w: 2, h: 2, cost: 90000, up: 600, era: 5, svc: 'park', r: 18, happy: 3, desc: '' },
	// 地標
	cityhall: { name: '市政廳', cat: 'landmark', w: 3, h: 3, cost: 20000, up: 150, era: 0, svc: 'park', r: 10, happy: 4, desc: '' },
	stadium: { name: '體育場', cat: 'landmark', w: 4, h: 4, cost: 80000, up: 500, era: 1, svc: 'park', r: 30, happy: 6, use: 20, desc: '' },
	spire: { name: '觀景高塔', cat: 'landmark', w: 2, h: 2, cost: 150000, up: 800, era: 3, svc: 'park', r: 24, happy: 6, use: 20, desc: '' },
	arcology: { name: '生態巨構', cat: 'landmark', w: 4, h: 4, cost: 1200000, up: 5000, era: 6, svc: 'park', r: 30, happy: 8, use: 200, desc: '' },
	elevator: { name: '太空電梯', cat: 'landmark', w: 3, h: 3, cost: 9000000, up: 30000, era: 8, svc: 'park', r: 60, happy: 15, use: 2000, tech: 300, desc: '通往星海' },
};
for (const k in G.B) G.B[k].id = k;
G.SVCS = ['police', 'fire', 'health', 'edu', 'transit', 'park'];
G.SVC_NAMES = { police: '治安', fire: '消防', health: '醫療', edu: '教育', transit: '大眾運輸', park: '休閒' };

G.ROAD_COST = 15; G.BRIDGE_COST = 120; G.ZONE_COST = 5; G.DOZE_COST = 3;

G.fmt = function (n) {
	const s = n < 0 ? '-' : ''; n = Math.abs(n);
	if (n >= 1e12) return s + (n / 1e12).toFixed(2) + '兆';
	if (n >= 1e8) return s + (n / 1e8).toFixed(2) + '億';
	if (n >= 1e4) return s + (n / 1e4).toFixed(n >= 1e6 ? 0 : 1) + '萬';
	return s + Math.round(n).toLocaleString('en-US');
};
