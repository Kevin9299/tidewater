'use strict';
// 千年之城 — 繪製：鏡頭、地面、建築、車輛、行人、晝夜、圖層
(function () {
	const N = G.N, K = G.K, TW = G.TW, TH = G.TH, SS = G.SS;
	const cam = G.cam = { x: 0, y: N * TH / 2, z: 0.8 };
	let cv, ctx, W = 0, H = 0, DPR = 1;
	G.view = { overlay: null, dayMode: 'cycle', time: 0.3, ghost: null };

	G.initRender = function (canvas) {
		cv = canvas; ctx = cv.getContext('2d');
		const resize = () => {
			DPR = Math.min(2, window.devicePixelRatio || 1);
			W = cv.clientWidth; H = cv.clientHeight;
			cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
		};
		new ResizeObserver(resize).observe(cv);
		resize();
	};
	G.screenSize = () => [W, H];

	// 世界座標 ↔ 螢幕
	G.iso = (x, y) => [(x - y) * TW / 2, (x + y) * TH / 2];
	G.toScreen = (wx, wy) => [(wx - cam.x) * cam.z + W / 2, (wy - cam.y) * cam.z + H / 2];
	G.toWorld = (sx, sy) => [(sx - W / 2) / cam.z + cam.x, (sy - H / 2) / cam.z + cam.y];
	G.pickTile = function (sx, sy) {
		const [wx, wy] = G.toWorld(sx, sy);
		const u = (wx / (TW / 2) + wy / (TH / 2)) / 2, v = (wy / (TH / 2) - wx / (TW / 2)) / 2;
		return [Math.floor(u), Math.floor(v)];
	};
	G.centerOn = function (x, y) { const [wx, wy] = G.iso(x + 0.5, y + 0.5); cam.x = wx; cam.y = wy; };
	G.clampCam = function () {
		cam.z = G.clamp(cam.z, 0.22, 3);
		const [ax] = G.iso(0, N), [bx] = G.iso(N, 0);
		cam.x = G.clamp(cam.x, ax, bx);
		cam.y = G.clamp(cam.y, 0, N * TH);
	};

	// ---------- 車輛與行人 ----------
	const cars = [], peds = [];
	const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
	const CAR_COLS = ['#c0392b', '#ecf0f1', '#2c3e50', '#2980b9', '#f1c40f', '#7f8c8d', '#16a085', '#e67e22', '#8e44ad', '#d35400'];
	function carSprite(col, axis, type, style) {
		const key = 'car' + col + axis + type + style;
		return G.sprite(key, 1, 1, 20, (c2, A) => {
			const alongU = axis === 0;
			const L = type === 1 ? 0.55 : type === 2 ? 0.48 : 0.3, Wd = type ? 0.16 : 0.14;
			const u = 0.5, v = 0.5;
			const u0 = alongU ? u - L / 2 : u - Wd / 2, u1 = alongU ? u + L / 2 : u + Wd / 2;
			const v0 = alongU ? v - Wd / 2 : v - L / 2, v1 = alongU ? v + Wd / 2 : v + L / 2;
			const z0 = style >= 2 ? 3 : 0.6;
			c2.fillStyle = 'rgba(0,0,0,0.25)'; A.poly([A.P(u0, v0, 0), A.P(u1, v0, 0), A.P(u1, v1, 0), A.P(u0, v1, 0)]); c2.fill();
			if (type === 1) { // 公車
				A.box(u0, v0, u1, v1, z0, z0 + 7, { base: style >= 2 ? '#f0f4f8' : '#e8a020' }, { wl: (l, h) => { c2.fillStyle = G.night ? G.glow('#ffeec0') : G.c('#2a3a4a'); c2.fillRect(0.02, 3.5, l - 0.04, 2.2); }, wr: (l, h) => { c2.fillStyle = G.night ? G.glow('#ffeec0') : G.c('#2a3a4a'); c2.fillRect(0.01, 3.5, l - 0.02, 2.2); } });
			} else if (type === 2) { // 卡車
				const cab = 0.14;
				if (alongU) { A.box(u0, v0, u1 - cab, v1, z0, z0 + 6, { base: '#d8d8d0' }); A.box(u1 - cab, v0, u1, v1, z0, z0 + 4.5, { base: col }); }
				else { A.box(u0, v0, u1, v1 - cab, z0, z0 + 6, { base: '#d8d8d0' }); A.box(u0, v1 - cab, u1, v1, z0, z0 + 4.5, { base: col }); }
			} else {
				A.box(u0, v0, u1, v1, z0, z0 + 2.5, { base: col });
				const s = 0.26;
				const cu0 = alongU ? u0 + L * s : u0 + 0.012, cu1 = alongU ? u1 - L * 0.2 : u1 - 0.012;
				const cv0 = alongU ? v0 + 0.012 : v0 + L * s, cv1 = alongU ? v1 - 0.012 : v1 - L * 0.2;
				A.box(cu0, cv0, cu1, cv1, z0 + 2.5, z0 + 4.4, { base: '#2a3a48', top: G.c(col, 0.15) });
				if (style >= 2) { c2.fillStyle = G.glow('#38e8ff', 0.8); const p = A.P(u, v, 1); c2.beginPath(); c2.ellipse(p[0], p[1], 5, 2.2, 0, 0, 7); c2.fill(); }
			}
		}, 9);
	}
	function pedSprite(col, frame) {
		return G.sprite('ped' + col + frame, 1, 1, 14, (c2, A) => {
			const [x, y] = A.P(0.5, 0.5, 0);
			c2.fillStyle = 'rgba(0,0,0,0.25)'; c2.beginPath(); c2.ellipse(x, y, 1.6, 0.7, 0, 0, 7); c2.fill();
			c2.strokeStyle = G.c('#33343a'); c2.lineWidth = 0.7;
			const s = frame ? 0.9 : -0.9;
			c2.beginPath(); c2.moveTo(x, y - 3.2); c2.lineTo(x + s, y); c2.moveTo(x, y - 3.2); c2.lineTo(x - s, y); c2.stroke();
			c2.fillStyle = G.c(col); c2.fillRect(x - 1, y - 6.4, 2, 3.4);
			c2.fillStyle = G.c('#f0c8a0'); c2.beginPath(); c2.arc(x, y - 7.3, 0.95, 0, 7); c2.fill();
			c2.fillStyle = G.c('#3a2a20'); c2.beginPath(); c2.arc(x, y - 7.7, 0.9, Math.PI, 0); c2.fill();
		}, 11);
	}
	function roadNeighbors(S, x, y) {
		const r = [];
		for (let d = 0; d < 4; d++) if (G.isRoad(S, x + DIRS[d][0], y + DIRS[d][1])) r.push(d);
		return r;
	}
	G.updateAgents = function (S, dt, simSpeed) {
		const st = S.stats;
		const roads = st.roads || 0;
		const targetCars = Math.min(520, Math.round(roads * 0.45 + st.pop / 250));
		const targetPeds = Math.min(380, Math.round(st.pop / 120));
		// 生成
		let tries = 0;
		while (cars.length < targetCars && tries++ < 30) {
			const x = (Math.random() * N) | 0, y = (Math.random() * N) | 0;
			if (!G.isRoad(S, x, y)) continue;
			const nb = roadNeighbors(S, x, y);
			if (!nb.length) continue;
			const r = Math.random();
			cars.push({ x, y, d: nb[(Math.random() * nb.length) | 0], t: Math.random(), sp: 0.7 + Math.random() * 0.6, col: CAR_COLS[(Math.random() * CAR_COLS.length) | 0], type: r < 0.06 ? 1 : r < 0.16 ? 2 : 0 });
		}
		tries = 0;
		while (peds.length < targetPeds && tries++ < 30) {
			const x = (Math.random() * N) | 0, y = (Math.random() * N) | 0;
			if (!G.isRoad(S, x, y)) continue;
			const nb = roadNeighbors(S, x, y);
			if (!nb.length) continue;
			peds.push({ x, y, d: nb[(Math.random() * nb.length) | 0], t: Math.random(), side: Math.random() < 0.5 ? 1 : -1, sp: 0.12 + Math.random() * 0.1, col: CAR_COLS[(Math.random() * CAR_COLS.length) | 0] });
		}
		if (cars.length > targetCars + 20) cars.length = targetCars;
		if (peds.length > targetPeds + 20) peds.length = targetPeds;
		const mul = simSpeed === 0 ? 0 : 1;
		const move = (a, step) => {
			a.t += step;
			while (a.t >= 1) {
				a.t -= 1;
				const nx = a.x + DIRS[a.d][0], ny = a.y + DIRS[a.d][1];
				if (!G.isRoad(S, nx, ny)) { a.dead = true; return; }
				a.x = nx; a.y = ny;
				const nb = roadNeighbors(S, a.x, a.y);
				const back = (a.d + 2) % 4;
				const opts = nb.filter(d => d !== back);
				a.d = opts.length ? opts[(Math.random() * opts.length) | 0] : back;
			}
		};
		for (const a of cars) {
			const tr = G.maps.traffic[a.y * N + a.x] || 0;
			move(a, dt * mul * a.sp * (1.4 - Math.min(0.9, tr / 110)) * 1.1);
			if (!G.isRoad(S, a.x, a.y)) a.dead = true;
		}
		for (const a of peds) { move(a, dt * mul * a.sp); if (!G.isRoad(S, a.x, a.y)) a.dead = true; }
		for (let i = cars.length - 1; i >= 0; i--) if (cars[i].dead) cars.splice(i, 1);
		for (let i = peds.length - 1; i >= 0; i--) if (peds[i].dead) peds.splice(i, 1);
	};
	G.resetAgents = () => { cars.length = 0; peds.length = 0; };
	G.agentCount = () => cars.length + peds.length;

	// ---------- 晝夜 ----------
	function darkness() {
		const m = G.view.dayMode;
		if (m === 'day') return 0;
		if (m === 'night') return 1;
		const t = G.view.time; // 0..1，0.5 為正午
		const d = Math.cos((t - 0.5) * Math.PI * 2); // 1 正午, -1 午夜
		return G.clamp((0.15 - d) / 0.55, 0, 1);
	}
	G.darkness = darkness;

	// ---------- 主繪製 ----------
	let frameN = 0;
	G.render = function (S, now) {
		frameN++;
		const z = cam.z;
		ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
		const dk = darkness();
		// 天空背景
		const bg = ctx.createLinearGradient(0, 0, 0, H);
		const day = ['#a8d4ea', '#d8ecf4'], nt = ['#0a1024', '#1a2440'];
		bg.addColorStop(0, mixc(day[0], nt[0], dk)); bg.addColorStop(1, mixc(day[1], nt[1], dk));
		ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

		// 可見範圍（以 s=x+y 與 d=x-y 表示）
		const [wx0, wy0] = G.toWorld(0, 0), [wx1, wy1] = G.toWorld(W, H);
		const sMin = Math.floor((wy0 / (TH / 2))) - 2, sBot = Math.ceil(wy1 / (TH / 2)) + 2, sMax = sBot + Math.ceil(30 / Math.max(z, 0.3));
		const dMin = Math.floor(wx0 / (TW / 2)) - 3, dMax = Math.ceil(wx1 / (TW / 2)) + 3;
		const ox = W / 2 - cam.x * z, oy = H / 2 - cam.y * z;
		const tws = 1 / SS * z;
		const waterFrame = ((now / 600) | 0) % 4;
		const night = dk > 0.5;
		G.night = night;
		const nightA = night ? 1 : 0;
		const ov = G.view.overlay;

		// ---- 第一趟：地面 ----
		const useLo = z * DPR < 1.15;
		const drawSpr = (sp, tx, ty) => {
			const [ix, iy] = [(tx - ty) * TW / 2, (tx + ty) * TH / 2];
			ctx.drawImage(useLo ? lowRes(sp) : sp.c, ox + (ix - sp.ox) * z, oy + (iy - sp.oy) * z, sp.c.width * tws, sp.c.height * tws);
		};
		const sm = Math.max(0, sMin), sM = Math.min(2 * N - 2, sBot);
		for (let s = sm; s <= sM + 2; s++) {
			const x0 = Math.max(0, s - (N - 1), Math.ceil((s + dMin) / 2)), x1 = Math.min(N - 1, s, Math.floor((s + dMax) / 2));
			for (let x = x0; x <= x1; x++) {
				const y = s - x, i = y * N + x;
				const t = S.terr[i], k = S.kind[i];
				if (k === K.ROAD) drawSpr(G.drawRoad(G.roadMask(S, x, y), roadStyle(S), t === 1), x, y);
				else if (t === 1) drawSpr(G.drawWater((waterFrame + ((x * 3 + y * 5) & 3)) & 3, waterMask(S, x, y)), x, y);
				else if (k >= K.R && k <= K.I && S.lvl[i] === 0) drawSpr(G.drawLot(k), x, y);
				else if (t === 2 && k === 0) drawSpr(G.drawSand((x * 7 + y * 13) & 3), x, y);
				else if (k === 0 || k === K.S || S.lvl[i] > 0) drawSpr(G.drawGrass(grassVar(x, y)), x, y);
			}
		}
		// 建築投影（白天）
		if (dk < 0.6 && G.view.shadows !== false) drawShadows(S, sm, Math.min(2 * N - 2, sMax), dMin, dMax, ox, oy, z, 0.3 * (1 - dk / 0.6));
		// 夜晚地面壓暗
		if (dk > 0) { ctx.fillStyle = `rgba(8,12,34,${dk * 0.55 * (night ? 0.35 : 1)})`; ctx.fillRect(0, 0, W, H); }
		// 圖層
		if (ov) drawOverlay(S, ov, sm, sM, dMin, dMax, ox, oy, z);

		// ---- 第二趟：物件（依深度） ----
		// 車與人按格分桶
		const bucket = new Map();
		const showCars = z > 0.3, showPeds = z > 0.65;
		if (showCars) for (const a of cars) { const i = a.y * N + a.x; let b = bucket.get(i); if (!b) bucket.set(i, b = []); b.push(a); }
		if (showPeds) for (const a of peds) { const i = a.y * N + a.x; let b = bucket.get(i); if (!b) bucket.set(i, b = []); b.push(a); }
		const anims = [];
		const tsec = now / 1000;
		const smokes = [];
		const rs = roadStyle(S);
		for (let s = sm; s <= Math.min(2 * N - 2, sMax); s++) {
			const x0 = Math.max(0, s - (N - 1), Math.ceil((s + dMin) / 2)), x1 = Math.min(N - 1, s, Math.floor((s + dMax) / 2));
			for (let x = x0; x <= x1; x++) {
				const y = s - x, i = y * N + x;
				const k = S.kind[i];
				if (k >= K.R && k <= K.I) {
					const l = S.lvl[i];
					if (l) {
						const style = G.STYLE_OF_ERA[S.bera[i]];
						const big = l >= 4 ? G.bigAt(S, x, y) : null;
						if (big) {
							if (x === big.x + 1 && y === big.y + 1) drawSpr(G.drawZoneBig(big.k, big.lvl, big.style, big.v), big.x, big.y);
						} else {
							drawSpr(G.drawZone(k, l, style, zoneVar(S, i, x, y)), x, y);
							const ch = G.chimneyOf(k, l, style);
							if (ch && z > 0.35) smokes.push([x, y, ch]);
						}
						if (!G.maps.powered[i] && l && ((frameN >> 5) & 1) && z > 0.4) anims.push([x, y, 'nopower']);
					}
				} else if (k === K.S) {
					const st = G.structAt(S, x, y);
					if (st) {
						const b = G.B[st.type];
						if (x === st.x + b.w - 1 && y === st.y + b.h - 1) {
							drawSpr(G.drawStruct(st.type), st.x, st.y);
							if (G.ANIM[st.type]) anims.push([st.x, st.y, st.type]);
						}
					}
				} else if (k === K.ROAD && z > 0.45 && S.terr[i] !== 1) {
					const m = G.roadMask(S, x, y);
					if (m === 5 || m === 10) {
						const a = (m === 5 ? x : y) % 4;
						if (a === 0) drawSpr(G.drawStreet(m, 0, rs), x, y);
						else if (a === 2 && rs >= 1) drawSpr(G.drawStreet(m, 1, rs), x, y);
					}
				} else if (S.tree[i] && k === 0) {
					drawSpr(G.drawTrees(S.tree[i], (x * 3 + y) & 1), x, y);
				}
				const bl = bucket.get(i);
				if (bl) for (const a of bl) drawAgent(a, ox, oy, z, rs, night);
			}
		}
		// 動畫
		const P0 = (bx, by) => (u, v, zz) => { const wx = (bx + u - by - v) * TW / 2, wy = (bx + u + by + v) * TH / 2 - zz; return [ox + wx * z, oy + wy * z]; };
		for (const [x, y, ch] of smokes) {
			const P = P0(x, y);
			for (let i = 0; i < 4; i++) {
				const k = ((tsec * 0.3 + i / 4 + (x * 0.37 + y * 0.11)) % 1);
				const [px, py] = P(ch.u, ch.v, ch.z + k * 30);
				ctx.fillStyle = `rgba(150,150,150,${(1 - k) * 0.4})`;
				ctx.beginPath(); ctx.arc(px + k * 10 * z, py, (2 + k * 7) * z, 0, 7); ctx.fill();
			}
		}
		for (const [x, y, type] of anims) {
			if (type === 'nopower') {
				const [px, py] = P0(x, y)(0.5, 0.5, 30);
				ctx.fillStyle = '#ffd23a'; ctx.beginPath(); ctx.arc(px, py, 6 * Math.max(0.6, z), 0, 7); ctx.fill();
				const q = 3.6 * Math.max(0.6, z); ctx.fillStyle = '#222'; ctx.beginPath(); ctx.moveTo(px + q * 0.2, py - q); ctx.lineTo(px - q * 0.6, py + q * 0.15); ctx.lineTo(px, py + q * 0.15); ctx.lineTo(px - q * 0.2, py + q); ctx.lineTo(px + q * 0.6, py - q * 0.15); ctx.lineTo(px, py - q * 0.15); ctx.closePath(); ctx.fill();
				continue;
			}
			G.ANIM[type](ctx, P0(x, y), z, tsec);
		}
		// 夜晚整體色調
		if (dk > 0 && !night) { ctx.fillStyle = `rgba(20,24,60,${dk * 0.35})`; ctx.fillRect(0, 0, W, H); }
		if (night) { ctx.fillStyle = `rgba(10,14,40,${(dk - 0.5) * 0.3})`; ctx.fillRect(0, 0, W, H); }
		// 預覽
		if (G.view.ghost) drawGhost(S, G.view.ghost, ox, oy, z);
		G.night = false;
	};

	// 遠景用半解析度精靈圖（減少縮小取樣成本）
	function lowRes(sp) {
		if (sp.lo) return sp.lo;
		const c2 = document.createElement('canvas');
		c2.width = Math.max(1, Math.ceil(sp.c.width / 2)); c2.height = Math.max(1, Math.ceil(sp.c.height / 2));
		const x = c2.getContext('2d');
		x.imageSmoothingQuality = 'high';
		x.drawImage(sp.c, 0, 0, c2.width, c2.height);
		return (sp.lo = c2);
	}
	// 住宅有 6 種變化：存檔裡的 vr(0..2) 加上座標雜湊，不改存檔格式
	function zoneVar(S, i, x, y) { return S.kind[i] === K.R ? S.vr[i] % 3 + 3 * ((G.hash(x, y, 17) * 2) | 0) : S.vr[i] % 3; }
	G.zoneVar = zoneVar;
	function waterMask(S, x, y) {
		const land = (a, b) => a >= 0 && b >= 0 && a < N && b < N && S.terr[b * N + a] !== 1;
		return (land(x + 1, y) ? 1 : 0) | (land(x, y + 1) ? 2 : 0) | (land(x - 1, y) ? 4 : 0) | (land(x, y - 1) ? 8 : 0);
	}
	function grassVar(x, y) {
		const n = Math.sin(x * 0.21 + 1.3) * Math.cos(y * 0.17 - 0.4) + Math.sin((x + y) * 0.09 + 2.1) * 0.6 + Math.cos((x - y) * 0.13) * 0.4;
		const v = n > 0.75 ? 2 : n > 0.1 ? 0 : n > -0.6 ? 1 : 3;
		return v;
	}
	// 投影：以足跡沿太陽方向拉伸的凸包，一次填滿
	const SUN_U = 0.9 / 40, SUN_V = -0.25 / 40;
	function hull(pts) {
		pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
		const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
		const lo = [], up = [];
		for (const p of pts) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
		for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
		up.pop(); lo.pop();
		return lo.concat(up);
	}
	let shCv = null, shCtx = null;
	function drawShadows(S, s0, s1, dMin, dMax, ox, oy, z, alpha) {
		// 先以不透明色畫在離屏畫布（重疊不加深），再整張以半透明疊上
		if (!shCv) { shCv = document.createElement('canvas'); shCtx = shCv.getContext('2d'); }
		const cw = Math.ceil(W * DPR / 2), ch = Math.ceil(H * DPR / 2);
		if (shCv.width !== cw || shCv.height !== ch) { shCv.width = cw; shCv.height = ch; } else shCtx.clearRect(0, 0, cw, ch);
		const real = ctx;
		const c = shCtx;
		c.setTransform(DPR / 2, 0, 0, DPR / 2, 0, 0);
		c.fillStyle = 'rgb(20,30,50)';
		let any = false;
		const add = (sp, bx, by) => {
			const m = sp && sp.sh;
			if (!m) return;
			let h = m.hull;
			if (!h) {
				const du = m.h * SUN_U, dv = m.h * SUN_V, pts = [];
				for (const [u, v] of [[m.u0, m.v0], [m.u1, m.v0], [m.u1, m.v1], [m.u0, m.v1]])
					for (const [a, b] of [[u, v], [u + du, v + dv]]) pts.push([(a - b) * TW / 2, (a + b) * TH / 2]);
				h = m.hull = hull(pts);
			}
			const bx0 = ox + (bx - by) * TW / 2 * z, by0 = oy + (bx + by) * TH / 2 * z;
			c.beginPath();
			c.moveTo(bx0 + h[0][0] * z, by0 + h[0][1] * z);
			for (let i = 1; i < h.length; i++) c.lineTo(bx0 + h[i][0] * z, by0 + h[i][1] * z);
			c.fill();
			any = true;
		};
		for (let s = Math.max(0, s0 - 8); s <= s1; s++) {
			const x0 = Math.max(0, s - (N - 1), Math.ceil((s + dMin - 8) / 2)), x1 = Math.min(N - 1, s, Math.floor((s + dMax + 8) / 2));
			for (let x = x0; x <= x1; x++) {
				const y = s - x, i = y * N + x, k = S.kind[i];
				if (k >= K.R && k <= K.I) {
					const l = S.lvl[i];
					if (!l) continue;
					const big = l >= 4 ? G.bigAt(S, x, y) : null;
					if (big) { if (x === big.x + 1 && y === big.y + 1) add(G.drawZoneBig(big.k, big.lvl, big.style, big.v), big.x, big.y); }
					else add(G.drawZone(k, l, G.STYLE_OF_ERA[S.bera[i]], zoneVar(S, i, x, y)), x, y);
				} else if (k === K.S) {
					const st = G.structAt(S, x, y);
					if (st) { const b = G.B[st.type]; if (x === st.x + b.w - 1 && y === st.y + b.h - 1) add(G.drawStruct(st.type), st.x, st.y); }
				}
			}
		}
		if (any) { real.save(); real.setTransform(1, 0, 0, 1, 0, 0); real.globalAlpha = alpha; real.drawImage(shCv, 0, 0, W * DPR, H * DPR); real.restore(); }
	}
	function roadStyle(S) { return S.era >= 7 ? 3 : S.era >= 5 ? 2 : S.era >= 2 ? 1 : 0; }
	function mixc(a, b, t) {
		const A = G.rgb(a), B = G.rgb(b);
		return `rgb(${Math.round(A[0] + (B[0] - A[0]) * t)},${Math.round(A[1] + (B[1] - A[1]) * t)},${Math.round(A[2] + (B[2] - A[2]) * t)})`;
	}

	function drawAgent(a, ox, oy, z, rs, night) {
		const dir = DIRS[a.d];
		const isCar = a.sp >= 0.5;
		// 車道偏移：右側通行
		const lane = isCar ? 0.17 : 0.4 * a.side;
		const px = a.x + 0.5 + dir[0] * (a.t - 0.5) - dir[1] * lane;
		const py = a.y + 0.5 + dir[1] * (a.t - 0.5) + dir[0] * lane;
		const wx = (px - py) * TW / 2, wy = (px + py) * TH / 2;
		const sx = ox + wx * z, sy = oy + wy * z;
		const tws = z / SS;
		let sp;
		if (isCar) sp = carSprite(a.col, a.d % 2, a.type, rs);
		else sp = pedSprite(a.col, ((a.t * 6) | 0) & 1);
		const lift = isCar && rs >= 2 ? 0 : 0;
		// 精靈圖中心點為 (0.5,0.5)
		const cx = sp.ox, cy = sp.oy + TH / 2;
		ctx.drawImage(sp.c, sx - cx * z, sy - cy * z - lift, sp.c.width * tws, sp.c.height * tws);
		if (night && isCar) {
			const fx = sx + (dir[0] - dir[1]) * TW / 2 * 0.25 * z, fy = sy + (dir[0] + dir[1]) * TH / 2 * 0.25 * z;
			const g = ctx.createRadialGradient(fx, fy, 0, fx, fy, 9 * z);
			g.addColorStop(0, 'rgba(255,240,190,0.7)'); g.addColorStop(1, 'rgba(255,240,190,0)');
			ctx.fillStyle = g; ctx.beginPath(); ctx.arc(fx, fy, 9 * z, 0, 7); ctx.fill();
		}
	}

	function diamond(ox, oy, z, x, y, w, h) {
		const p = (u, v) => [ox + (u - v) * TW / 2 * z, oy + (u + v) * TH / 2 * z];
		const a = p(x, y), b = p(x + w, y), c = p(x + w, y + h), d = p(x, y + h);
		ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(d[0], d[1]); ctx.closePath();
	}
	function heat(v) { // 0..1 → 綠→黃→紅
		const r = v < 0.5 ? Math.round(v * 2 * 255) : 255, g = v < 0.5 ? 220 : Math.round((1 - (v - 0.5) * 2) * 220);
		return `rgba(${r},${g},40,0.55)`;
	}
	function drawOverlay(S, ov, sm, sM, dMin, dMax, ox, oy, z) {
		const M = G.maps;
		for (let s = sm; s <= sM; s++) {
			const x0 = Math.max(0, s - (N - 1), Math.ceil((s + dMin) / 2)), x1 = Math.min(N - 1, s, Math.floor((s + dMax) / 2));
			for (let x = x0; x <= x1; x++) {
				const y = s - x, i = y * N + x;
				if (S.terr[i] === 1 && S.kind[i] !== K.ROAD) continue;
				let col = null;
				if (ov === 'pol') { const v = M.pol[i]; if (v > 2) col = `rgba(140,90,40,${Math.min(0.75, v / 60)})`; }
				else if (ov === 'land') { if (S.kind[i] >= K.R && S.kind[i] <= K.I) col = heat(1 - M.land[i] / 100); }
				else if (ov === 'traffic') { if (S.kind[i] === K.ROAD) col = heat(M.traffic[i] / 100); }
				else if (ov === 'power') { if (S.kind[i] >= K.R && S.kind[i] <= K.I && S.lvl[i]) col = M.powered[i] ? 'rgba(80,220,120,0.5)' : 'rgba(255,60,60,0.65)'; }
				else if (ov === 'happy') { if (S.kind[i] === K.R && S.lvl[i]) col = heat(1 - M.happy[i] / 100); }
				else if (M.cov[ov]) { const v = M.cov[ov][i]; if (v > 0.02) col = `rgba(60,150,255,${Math.min(0.6, v * 0.7)})`; }
				if (col) { ctx.fillStyle = col; diamond(ox, oy, z, x, y, 1, 1); ctx.fill(); }
			}
		}
	}
	function drawGhost(S, g, ox, oy, z) {
		ctx.lineWidth = 1.5;
		if (g.tiles) {
			for (const [x, y, ok] of g.tiles) {
				ctx.fillStyle = ok ? 'rgba(90,220,130,0.45)' : 'rgba(255,70,70,0.45)';
				diamond(ox, oy, z, x, y, 1, 1); ctx.fill();
			}
		}
		if (g.struct) {
			const b = G.B[g.struct];
			ctx.globalAlpha = 0.7;
			const sp = G.drawStruct(g.struct);
			const [ix, iy] = G.iso(g.x, g.y);
			ctx.drawImage(sp.c, ox + (ix - sp.ox) * z, oy + (iy - sp.oy) * z, sp.c.width * z / SS, sp.c.height * z / SS);
			ctx.globalAlpha = 1;
			ctx.fillStyle = g.ok ? 'rgba(90,220,130,0.35)' : 'rgba(255,70,70,0.5)';
			diamond(ox, oy, z, g.x, g.y, b.w, b.h); ctx.fill();
			if (b.r) {
				const [cx, cy] = [ox + ((g.x + b.w / 2) - (g.y + b.h / 2)) * TW / 2 * z, oy + ((g.x + b.w / 2) + (g.y + b.h / 2)) * TH / 2 * z];
				ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.setLineDash([6, 5]);
				ctx.beginPath(); ctx.ellipse(cx, cy, b.r * TW * 0.7071 * z, b.r * TH * 0.7071 * z, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]);
			}
		}
	}

	// ---------- 小地圖 ----------
	G.drawMinimap = function (S, mc) {
		const m = mc.getContext('2d');
		const w = mc.width, h = mc.height;
		const img = m.createImageData(w, h);
		const d = img.data;
		for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
			// 菱形投影：px,py → u,v
			const fx = (px / w) * 2 - 1, fy = (py / h);
			const u = (fy + fx / 2) * N, v = (fy - fx / 2) * N;
			const o = (py * w + px) * 4;
			if (u < 0 || v < 0 || u >= N || v >= N) { d[o + 3] = 0; continue; }
			const i = (v | 0) * N + (u | 0);
			const k = S.kind[i], t = S.terr[i];
			let c = [118, 172, 86];
			if (t === 1) c = [63, 134, 184]; else if (t === 2) c = [217, 197, 144];
			if (S.tree[i] && !k) c = [64, 120, 60];
			if (k === K.ROAD) c = [90, 90, 96];
			else if (k === K.R) c = S.lvl[i] ? [70 + S.lvl[i] * 10, 180, 100] : [150, 200, 150];
			else if (k === K.C) c = S.lvl[i] ? [60, 130 + S.lvl[i] * 15, 230] : [150, 180, 220];
			else if (k === K.I) c = S.lvl[i] ? [230, 170, 60] : [230, 210, 150];
			else if (k === K.S) c = [200, 200, 210];
			d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255;
		}
		m.putImageData(img, 0, 0);
		// 視窗框
		const [w0, h0] = [W, H];
		const corners = [[0, 0], [w0, 0], [w0, h0], [0, h0]].map(([sx, sy]) => {
			const [wx, wy] = G.toWorld(sx, sy);
			const u = (wx / (TW / 2) + wy / (TH / 2)) / 2, v = (wy / (TH / 2) - wx / (TW / 2)) / 2;
			return [((u - v) / N / 2 + 0.5) * w, ((u + v) / N / 2) * h];
		});
		m.strokeStyle = '#fff'; m.lineWidth = 1.5;
		m.beginPath(); corners.forEach(([x, y], i) => i ? m.lineTo(x, y) : m.moveTo(x, y)); m.closePath(); m.stroke();
	};
	G.minimapToTile = function (mx, my, w, h) {
		const fx = (mx / w) * 2 - 1, fy = my / h;
		return [(fy + fx / 2) * N, (fy - fx / 2) * N];
	};

	// 給 UI 縮圖
	G.thumb = function (type, size) {
		const sp = type.startsWith('zone') ? G.drawZone(+type[4], 3, 1, 0) : G.drawStruct(type);
		const c2 = document.createElement('canvas');
		c2.width = c2.height = size;
		const x = c2.getContext('2d');
		const s = Math.min(size / sp.c.width, size / sp.c.height) * 0.95;
		x.drawImage(sp.c, (size - sp.c.width * s) / 2, (size - sp.c.height * s) / 2, sp.c.width * s, sp.c.height * s);
		return c2.toDataURL();
	};
})();
