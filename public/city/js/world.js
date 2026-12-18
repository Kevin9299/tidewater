'use strict';
// 千年之城 — 世界狀態、地圖生成、建造、存檔、示範城市
(function () {
	const N = G.N, K = G.K;

	G.newState = function (seed, name) {
		const n = N * N;
		const S = {
			v: G.SAVE_VER, name: name || '我的城市', seed: seed >>> 0,
			year: 1900, month: 0, money: 120000, tech: 0, era: 0, autoResearch: true,
			tax: { r: 9, c: 9, i: 9 },
			terr: new Uint8Array(n), tree: new Uint8Array(n),
			kind: new Uint8Array(n), lvl: new Uint8Array(n), vr: new Uint8Array(n), bera: new Uint8Array(n),
			sid: new Int32Array(n).fill(-1),
			structs: [], nextId: 1,
			priv: { infPower: false, infWater: false, free: false },
			ai: { on: false, speed: 2 },
			stats: { pop: 0, jobsC: 0, jobsI: 0, happy: 60, income: 0, expense: 0, powerSup: 0, powerUse: 0, waterSup: 0, waterUse: 0, demR: 0.6, demC: 0.3, demI: 0.5, techRate: 0, unemp: 0 },
			hist: [],
			themes: {},   // 之後的主題系統擴充用
			created: Date.now(),
		};
		genTerrain(S);
		return S;
	};

	// ---------- 地形生成（值雜訊） ----------
	function noise(seed, scale) {
		const R = G.rng(seed);
		const g = 17, grid = new Float32Array(g * g);
		for (let i = 0; i < grid.length; i++) grid[i] = R();
		return (x, y) => {
			x = x / scale; y = y / scale;
			const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
			const at = (a, b) => grid[((a % g) + g) % g + (((b % g) + g) % g) * g];
			const s = t => t * t * (3 - 2 * t);
			const a = at(xi, yi), b = at(xi + 1, yi), c2 = at(xi, yi + 1), d = at(xi + 1, yi + 1);
			return G.lerp(G.lerp(a, b, s(xf)), G.lerp(c2, d, s(xf)), s(yf));
		};
	}
	function genTerrain(S) {
		const R = G.rng(S.seed);
		const n1 = noise(S.seed + 1, 22), n2 = noise(S.seed + 2, 9), nf = noise(S.seed + 3, 14);
		// 海岸線在 +u 邊（地圖右下），河流斜穿
		const riverA = 0.3 + R() * 0.4, riverW = 2.2;
		for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
			const i = y * N + x;
			const coast = (N - 1 - x) + (n1(x, y) - 0.5) * 18 + (n2(x, y) - 0.5) * 5;
			// 河：從上方蜿蜒到海
			const rc = N * riverA + Math.sin(y / 13) * 7 + (n1(y, x) - 0.5) * 10;
			const dRiver = Math.abs(x - rc - (y > N * 0.75 ? (y - N * 0.75) * 0.8 : 0));
			let t = 0;
			if (coast < 9) t = 1;
			else if (coast < 11) t = 2;
			if (dRiver < riverW && x < N - 14) t = 1;
			// 湖
			const lx = x - N * 0.25, ly = y - N * 0.75;
			if (lx * lx + ly * ly < 40 + n2(x, y) * 30) t = 1;
			S.terr[i] = t;
			if (t === 0) {
				const f = nf(x, y) + (n2(x, y) - 0.5) * 0.3;
				if (f > 0.68) S.tree[i] = 1 + ((R() * 3) | 0);
				else if (R() < 0.02) S.tree[i] = 1;
			}
		}
		// 水邊沙灘
		for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
			const i = y * N + x;
			if (S.terr[i] === 0 && (S.terr[i + 1] === 1 || S.terr[i - 1] === 1 || S.terr[i + N] === 1 || S.terr[i - N] === 1) && R() < 0.25) S.terr[i] = 2;
		}
	}

	// ---------- 查詢 ----------
	G.idx = (x, y) => y * N + x;
	G.inb = (x, y) => x >= 0 && y >= 0 && x < N && y < N;
	G.isRoad = (S, x, y) => G.inb(x, y) && S.kind[y * N + x] === K.ROAD;
	G.roadMask = function (S, x, y) {
		return (G.isRoad(S, x + 1, y) ? 1 : 0) | (G.isRoad(S, x, y + 1) ? 2 : 0) | (G.isRoad(S, x - 1, y) ? 4 : 0) | (G.isRoad(S, x, y - 1) ? 8 : 0);
	};
	G.unlocked = (S, type) => S.era >= G.B[type].era;

	// ---------- 花費 ----------
	function pay(S, amt) {
		if (S.priv.free) return true;
		if (S.money < amt) return false;
		S.money -= amt;
		return true;
	}
	G.pay = pay;

	// ---------- 清除一格 ----------
	function clearTile(S, i) {
		if (S.kind[i] === K.S) {
			const id = S.sid[i];
			removeStruct(S, id);
		}
		S.kind[i] = 0; S.lvl[i] = 0; S.tree[i] = 0;
	}
	function removeStruct(S, id) {
		const k = S.structs.findIndex(s => s.id === id);
		if (k < 0) return;
		const s = S.structs[k], b = G.B[s.type];
		for (let y = s.y; y < s.y + b.h; y++) for (let x = s.x; x < s.x + b.w; x++) {
			const i = y * N + x; S.kind[i] = 0; S.sid[i] = -1; S.lvl[i] = 0;
		}
		S.structs.splice(k, 1);
		G.dirty = true;
	}

	// ---------- 建造 ----------
	G.buildRoad = function (S, x, y) {
		if (!G.inb(x, y)) return false;
		const i = y * N + x;
		if (S.kind[i] === K.ROAD) return false;
		if (S.kind[i] === K.S) return false;
		const cost = S.terr[i] === 1 ? G.BRIDGE_COST : G.ROAD_COST;
		if (!pay(S, cost)) return 'money';
		S.kind[i] = K.ROAD; S.lvl[i] = 0; S.tree[i] = 0;
		G.dirty = true;
		return true;
	};
	G.zoneTile = function (S, x, y, kind) {
		if (!G.inb(x, y)) return false;
		const i = y * N + x;
		if (S.terr[i] === 1 || S.kind[i] === K.ROAD || S.kind[i] === K.S) return false;
		if (S.kind[i] === kind) return false;
		if (!pay(S, G.ZONE_COST)) return 'money';
		S.kind[i] = kind; S.lvl[i] = 0; S.tree[i] = 0;
		S.vr[i] = (G.hash(x, y, 7) * 3) | 0;
		G.dirty = true;
		return true;
	};
	G.canPlace = function (S, type, x, y) {
		const b = G.B[type];
		if (x < 0 || y < 0 || x + b.w > N || y + b.h > N) return false;
		for (let yy = y; yy < y + b.h; yy++) for (let xx = x; xx < x + b.w; xx++) {
			const i = yy * N + xx;
			if (S.terr[i] === 1) return false;
			const k = S.kind[i];
			if (k === K.ROAD || k === K.S) return false;
			if (k >= K.R && S.lvl[i] >= 3) return false; // 不自動拆高樓
		}
		return true;
	};
	G.placeStruct = function (S, type, x, y, force) {
		const b = G.B[type];
		if (!force && !G.unlocked(S, type)) return 'locked';
		if (!G.canPlace(S, type, x, y)) return false;
		if (!pay(S, b.cost)) return 'money';
		const id = S.nextId++;
		S.structs.push({ id, type, x, y });
		for (let yy = y; yy < y + b.h; yy++) for (let xx = x; xx < x + b.w; xx++) {
			const i = yy * N + xx;
			S.kind[i] = K.S; S.sid[i] = id; S.lvl[i] = 0; S.tree[i] = 0;
		}
		G.dirty = true;
		return true;
	};
	G.bulldoze = function (S, x, y) {
		if (!G.inb(x, y)) return false;
		const i = y * N + x;
		if (S.kind[i] === 0 && !S.tree[i]) return false;
		if (!pay(S, G.DOZE_COST)) return 'money';
		clearTile(S, i);
		G.dirty = true;
		return true;
	};
	G.structAt = function (S, x, y) {
		if (!G.inb(x, y)) return null;
		const id = S.sid[y * N + x];
		if (id < 0) return null;
		return S.structs.find(s => s.id === id) || null;
	};
	G.rebuildSid = function (S) {
		S.sid.fill(-1);
		for (const s of S.structs) {
			const b = G.B[s.type];
			if (!b) continue;
			for (let y = s.y; y < s.y + b.h; y++) for (let x = s.x; x < s.x + b.w; x++) { S.sid[y * N + x] = s.id; S.kind[y * N + x] = K.S; }
		}
	};

	// ---------- 存檔 ----------
	const b64 = {
		enc(u8) { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); },
		dec(str, n) { const s = atob(str); const u = new Uint8Array(n); for (let i = 0; i < Math.min(n, s.length); i++) u[i] = s.charCodeAt(i); return u; },
	};
	G.serialize = function (S) {
		const o = {};
		for (const k in S) {
			if (k === 'sid') continue;
			const v = S[k];
			o[k] = v instanceof Uint8Array ? { $u8: b64.enc(v) } : v;
		}
		o.v = G.SAVE_VER;
		return JSON.stringify(o);
	};
	G.deserialize = function (str) {
		const o = JSON.parse(str);
		const S = G.newStateBlank();
		for (const k in o) {
			const v = o[k];
			if (v && v.$u8) S[k] = b64.dec(v.$u8, N * N);
			else if (k === 'stats' || k === 'priv' || k === 'ai' || k === 'tax' || k === 'themes') S[k] = Object.assign(S[k] || {}, v);
			else S[k] = v;
		}
		G.migrate(S);
		G.rebuildSid(S);
		return S;
	};
	G.newStateBlank = function () {
		const n = N * N;
		return {
			v: G.SAVE_VER, name: '城市', seed: 1, year: 1900, month: 0, money: 0, tech: 0, era: 0, autoResearch: true,
			tax: { r: 9, c: 9, i: 9 }, terr: new Uint8Array(n), tree: new Uint8Array(n), kind: new Uint8Array(n), lvl: new Uint8Array(n),
			vr: new Uint8Array(n), bera: new Uint8Array(n), sid: new Int32Array(n).fill(-1), structs: [], nextId: 1,
			priv: { infPower: false, infWater: false, free: false }, ai: { on: false, speed: 2 },
			stats: { pop: 0, jobsC: 0, jobsI: 0, happy: 60, income: 0, expense: 0, powerSup: 0, powerUse: 0, waterSup: 0, waterUse: 0, demR: 0.6, demC: 0.3, demI: 0.5, techRate: 0, unemp: 0 },
			hist: [], themes: {}, created: Date.now(),
		};
	};
	// 存檔版本遷移：之後每輪「再加強」都在這裡補欄位，保證舊存檔可讀
	G.migrate = function (S) {
		if (!S.themes) S.themes = {};
		if (!S.hist) S.hist = [];
		S.structs = (S.structs || []).filter(s => G.B[s.type]);
		S.v = G.SAVE_VER;
	};

	const KEYS = { my: 'millennium-city:my', demo: 'millennium-city:demo', meta: 'millennium-city:meta' };
	G.KEYS = KEYS;
	G.storageOK = (function () { try { localStorage.setItem('__t', '1'); localStorage.removeItem('__t'); return true; } catch (e) { return false; } })();
	const memStore = {};
	G.store = {
		get(k) { try { return G.storageOK ? localStorage.getItem(k) : (memStore[k] || null); } catch (e) { return memStore[k] || null; } },
		set(k, v) { try { if (G.storageOK) localStorage.setItem(k, v); else memStore[k] = v; return true; } catch (e) { memStore[k] = v; return false; } },
		del(k) { try { if (G.storageOK) localStorage.removeItem(k); } catch (e) { } delete memStore[k]; },
	};

	// ---------- 示範大城市 ----------
	G.buildDemo = function () {
		const S = G.newState(20261218, '示範城市・千禧灣');
		S.name = '示範城市・千禧灣';
		S.year = 2460; S.month = 3; S.era = 6; S.money = 30000000; S.tech = 4000;
		S.priv.free = true; // 建造示範城市時不扣款
		const cx = 58, cy = 62;
		const B = 7; // 街區大小
		const R0 = G.rng(4242);
		// 道路網格
		const radius = 54;
		for (let y = 2; y < N - 2; y++) for (let x = 2; x < N - 2; x++) {
			const i = y * N + x;
			const dx = x - cx, dy = y - cy;
			if (Math.abs(dx) > radius || Math.abs(dy) > radius) continue;
			const onGrid = ((x - cx) % B === 0) || ((y - cy) % B === 0);
			if (!onGrid) continue;
			if (S.terr[i] === 1) {
				// 只在主要幹道建橋
				if ((x - cx) % (B * 2) === 0 || (y - cy) % (B * 2) === 0) { S.kind[i] = K.ROAD; S.tree[i] = 0; }
				continue;
			}
			S.kind[i] = K.ROAD; S.tree[i] = 0;
		}
		// 移除孤立橋（兩端不是陸地道路的）
		for (let pass = 0; pass < 6; pass++) for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
			const i = y * N + x;
			if (S.kind[i] === K.ROAD && S.terr[i] === 1) {
				const m = G.roadMask(S, x, y);
				const cnt = [1, 2, 4, 8].filter(b => m & b).length;
				if (cnt < 2) S.kind[i] = 0;
			}
		}
		// 設施配置
		const place = (type, x, y) => G.placeStruct(S, type, x, y, true);
		const blockAt = (bx, by) => [cx + bx * B + 1, cy + by * B + 1]; // 街區內部左上角（6x6）
		const special = [
			['cityhall', 0, 0, 0, 0], ['plaza', 0, 0, 3, 3], ['spire', 0, 0, 4, 0],
			['stadium', 2, -2, 1, 1], ['arcology', -2, 1, 1, 1], ['univ', 1, 2, 0, 0], ['research', 1, 2, 3, 3],
			['quantum', -1, -2, 0, 0], ['nanomed', -1, -2, 3, 3], ['hospital', 3, 1, 0, 0], ['skygarden', 3, 1, 3, 3],
			['maglev', -3, -1, 0, 0], ['maglev', 2, 4, 0, 0], ['teleport', 0, -4, 0, 0],
			['bigpark', -1, 1, 0, 0], ['bigpark', -1, 1, 3, 3], ['bigpark', 4, -3, 1, 1], ['policehq', 2, 0, 0, 0], ['library', 2, 0, 4, 4],
			['policehq', -4, 2, 0, 0], ['hospital', -4, -3, 0, 0], ['univ', -5, 0, 0, 0], ['policehq', 4, 3, 0, 0], ['hospital', 1, -5, 0, 0],
			['stadium', -3, 4, 1, 1], ['school', 5, 0, 0, 0], ['metro', 1, 1, 0, 0], ['metro', -2, -1, 0, 0], ['metro', 3, -1, 0, 0],
		];
		for (const [t, bx, by, ox, oy] of special) { const [x, y] = blockAt(bx, by); place(t, x + ox, y + oy); }
		// 電廠與水利（工業區側：地圖左上 -u -v 方向）
		const pw = [['antimatter', -6, -6, 0, 0], ['antimatter', -6, -6, 3, 3], ['fusion', -5, -6, 0, 0], ['fusion', -5, -6, 3, 3], ['fission', -6, -5, 1, 1], ['airwater', -4, -6, 0, 0], ['airwater', -4, -6, 3, 3], ['desal', -6, -4, 0, 0], ['desal', -6, -4, 3, 3], ['solar', -4, -5, 1, 1]];
		for (const [t, bx, by, ox, oy] of pw) { const [x, y] = blockAt(bx, by); place(t, x + ox, y + oy); }
		for (let k = 0; k < 10; k++) { const [x, y] = blockAt(-7 + (k % 3), -7 + ((k / 3) | 0)); place('wind', x + 2, y + 2); place('wind', x + 4, y + 1); }
		// 分區：依距離與方向
		for (let y = 2; y < N - 2; y++) for (let x = 2; x < N - 2; x++) {
			const i = y * N + x;
			if (S.kind[i] !== 0 || S.terr[i] === 1) continue;
			const dx = x - cx, dy = y - cy;
			if (Math.abs(dx) > radius - 1 || Math.abs(dy) > radius - 1) continue;
			// 必須靠近道路
			let near = false;
			for (let d = 1; d <= 3 && !near; d++) for (const [ax, ay] of [[d, 0], [-d, 0], [0, d], [0, -d]]) if (G.isRoad(S, x + ax, y + ay)) near = true;
			if (!near) continue;
			const d = Math.sqrt(dx * dx + dy * dy);
			let kind;
			const indSector = dx < -22 && dy < -10 || (dx < -30 && dy < 10);
			if (indSector) kind = K.I;
			else if (d < 14 || ((x - cx) % (B * 2) === 1 || (y - cy) % (B * 2) === 1) && d < 34) kind = K.C;
			else kind = K.R;
			if (R0() < 0.04) { S.tree[i] = 2; continue; } // 留點綠地
			S.kind[i] = kind;
			S.vr[i] = (G.hash(x, y, 7) * 3) | 0;
			const core = Math.max(0, 1 - d / 58);
			let lvl = 1 + Math.round(core * core * 4.6 + (R0() - 0.5) * 1.4 + (R0() < 0.08 ? 1 : 0));
			lvl = G.clamp(lvl, 1, 5);
			if (kind === K.I) lvl = G.clamp(lvl, 2, 4);
			S.lvl[i] = lvl;
			// 建築年代：市中心較新
			const r = R0() + core * 0.35;
			const e = r > 0.78 ? 5 + (R0() < 0.5 ? 1 : 0) : r > 0.42 ? 2 + ((R0() * 3) | 0) : ((R0() * 2) | 0);
			S.bera[i] = e;
			S.tree[i] = 0;
		}
		// 公園與公車站點綴
		for (let k = 0; k < 140; k++) {
			const x = 6 + ((R0() * (N - 12)) | 0), y = 6 + ((R0() * (N - 12)) | 0);
			const i = y * N + x;
			if (S.kind[i] >= K.R && S.kind[i] <= K.I && S.lvl[i] <= 3) { S.kind[i] = 0; S.lvl[i] = 0; place(k % 4 === 0 ? 'bus' : 'park', x, y); }
		}
		for (let by = -7; by <= 7; by += 2) for (let bx = -7; bx <= 7; bx += 2) {
			const [x, y] = blockAt(bx, by);
			for (const t of ['police', 'fire', 'clinic', 'school']) {
				const ox = (G.hash(bx, by, t.length) * 4) | 0, oy = (G.hash(by, bx, t.length) * 4) | 0;
				const xx = x + ox, yy = y + oy;
				if (!G.inb(xx, yy)) continue;
				// 只放在有建築的區域
				const i = yy * N + xx;
				if (S.kind[i] >= K.R && S.kind[i] <= K.I) {
					for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) if (G.inb(xx + a, yy + b) && S.kind[(yy + b) * N + xx + a] >= K.R && S.kind[(yy + b) * N + xx + a] <= K.I) S.lvl[(yy + b) * N + xx + a] = 0;
					place(t, xx, yy);
					break;
				}
			}
		}
		S.tax = { r: 10, c: 10, i: 9 };
		S.priv.free = false;
		G.rebuildSid(S);
		return S;
	};
})();
