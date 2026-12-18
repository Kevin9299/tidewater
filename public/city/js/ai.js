'use strict';
// 千年之城 — AI 市長：自動規劃道路、分區、電力、服務、稅率
(function () {
	const N = G.N, K = G.K;
	const BLK = 7;
	G.AI_SPEEDS = [{ name: '慢', n: 0.4 }, { name: '中', n: 1.5 }, { name: '快', n: 4 }, { name: '極速', n: 12 }];

	function center(S) {
		if (S._aiC) return S._aiC;
		// 找最接近地圖中心、四周多為陸地的點
		let best = null, bs = -1;
		for (let y = 30; y < N - 30; y += 4) for (let x = 25; x < N - 35; x += 4) {
			let land = 0;
			for (let d = -8; d <= 8; d += 2) for (let e = -8; e <= 8; e += 2) if (S.terr[(y + e) * N + x + d] !== 1) land++;
			const sc = land * 10 - Math.hypot(x - N * 0.45, y - N * 0.5);
			if (sc > bs) { bs = sc; best = [x, y]; }
		}
		// 若已有道路，以道路重心為中心
		let sx = 0, sy = 0, n = 0;
		for (let i = 0; i < N * N; i++) if (S.kind[i] === K.ROAD) { sx += i % N; sy += (i / N) | 0; n++; }
		if (n > 20) best = [Math.round(sx / n), Math.round(sy / n)];
		S._aiC = best;
		return best;
	}
	const isGridLine = (S, x, y) => { const [cx, cy] = center(S); return ((x - cx) % BLK === 0) || ((y - cy) % BLK === 0); };

	function budgetOK(S, cost, reserve) { return S.priv.free || S.money - cost > (reserve || 0); }

	// 擴張道路：沿網格線，從既有道路往外延伸
	function extendRoads(S, maxTiles) {
		const [cx, cy] = center(S);
		let built = 0;
		const hasRoad = (() => { for (let i = 0; i < N * N; i++) if (S.kind[i] === K.ROAD) return true; return false; })();
		if (!hasRoad) {
			for (let d = -BLK * 2; d <= BLK * 2; d++) { G.buildRoad(S, cx + d, cy); G.buildRoad(S, cx, cy + d); }
			return 10;
		}
		// 候選：網格線上、相鄰有道路、非水（主幹道才建橋）
		const cand = [];
		for (let y = 2; y < N - 2; y++) for (let x = 2; x < N - 2; x++) {
			const i = y * N + x;
			if (S.kind[i] !== 0 && S.kind[i] !== K.R && S.kind[i] !== K.C && S.kind[i] !== K.I) continue;
			if (S.kind[i] >= K.R && S.lvl[i] > 0) continue;
			if (!isGridLine(S, x, y)) continue;
			if (S.terr[i] === 1 && (x - cx) % (BLK * 2) !== 0 && (y - cy) % (BLK * 2) !== 0) continue;
			if (G.roadMask(S, x, y) === 0) continue;
			const d = Math.hypot(x - cx, y - cy);
			cand.push([d + Math.random() * 3, x, y]);
		}
		cand.sort((a, b) => a[0] - b[0]);
		for (const [, x, y] of cand) {
			if (built >= maxTiles) break;
			if (!budgetOK(S, G.ROAD_COST, 2000)) break;
			// 沿著方向一次延伸幾格
			const m = G.roadMask(S, x, y);
			const dx = (m & 1) ? -1 : (m & 4) ? 1 : 0, dy = dx ? 0 : (m & 2) ? -1 : 1;
			let xx = x, yy = y;
			for (let k = 0; k < BLK && built < maxTiles; k++) {
				if (!G.inb(xx, yy) || !isGridLine(S, xx, yy)) break;
				const i = yy * N + xx;
				if (S.kind[i] === K.S || S.kind[i] === K.ROAD) break;
				if (S.kind[i] >= K.R && S.lvl[i] > 0) break;
				if (S.terr[i] === 1 && (xx - cx) % (BLK * 2) !== 0 && (yy - cy) % (BLK * 2) !== 0) break;
				if (G.buildRoad(S, xx, yy) === true) built++;
				xx += dx; yy += dy;
			}
		}
		return built;
	}

	// 分區：依需求最高的類型，在可達空地分區
	function desiredKind(S) {
		const st = S.stats;
		const d = [[K.R, st.demR], [K.C, st.demC * 0.9], [K.I, st.demI]].sort((a, b) => b[1] - a[1]);
		return d[0][1] > -0.25 ? d[0][0] : null;
	}
	function zoneSome(S, n, kind) {
		const [cx, cy] = center(S);
		const M = G.maps;
		if (G.dirty) G.recompute(S);
		const cand = [];
		for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
			const i = y * N + x;
			if (S.kind[i] !== 0 || S.terr[i] === 1 || M.access[i] < 3) continue;
			const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy);
			const ang = Math.atan2(dy, dx);
			const indSector = d > 6 && ang < -1.4 && ang > -3.1;
			let sc;
			if (kind === K.I) sc = indSector ? d : 200 + (d < 14 ? 100 : 0) - d * 0.2;
			else if (kind === K.C) sc = indSector ? 400 : d * (M.pol[i] > 20 ? 1.5 : 1);
			else sc = indSector ? 500 : d + M.pol[i] * 0.5;
			cand.push([sc + Math.random() * 3, x, y]);
		}
		cand.sort((a, b) => a[0] - b[0]);
		let done = 0;
		for (const [sc, x, y] of cand) {
			if (done >= n || sc >= 400 || !budgetOK(S, G.ZONE_COST, 1000)) break;
			if (G.zoneTile(S, x, y, kind) === true) done++;
		}
		return done;
	}

	// 找可放置 w×h 的位置（靠近 target），允許覆蓋未建造或低樓層分區
	function findSpot(S, type, tx, ty, maxR) {
		const b = G.B[type];
		for (let r = 0; r <= (maxR || 14); r++) {
			for (let k = 0; k < 8 * Math.max(1, r); k++) {
				const a = k / (8 * Math.max(1, r)) * Math.PI * 2;
				const x = Math.round(tx + Math.cos(a) * r - b.w / 2), y = Math.round(ty + Math.sin(a) * r - b.h / 2);
				if (!G.canPlace(S, type, x, y)) continue;
				// 必須接觸道路，且不壓到網格道路線
				let touch = false, lowCount = 0;
				for (let yy = y - 1; yy <= y + b.h && !touch; yy++) for (let xx = x - 1; xx <= x + b.w; xx++) if (G.isRoad(S, xx, yy)) { touch = true; break; }
				if (!touch) continue;
				let onLine = false;
				for (let yy = y; yy < y + b.h; yy++) for (let xx = x; xx < x + b.w; xx++) { if (isGridLine(S, xx, yy)) onLine = true; if (S.lvl[yy * N + xx] > 0) lowCount++; }
				if (onLine) continue;
				if (lowCount > b.w * b.h * 0.5) continue;
				return [x, y];
			}
		}
		return null;
	}
	function bestOf(S, cat) {
		const list = Object.values(G.B).filter(b => b.cat === cat && G.unlocked(S, b.id));
		return list;
	}
	function powerPlant(S) {
		const st = S.stats;
		const need = st.powerUse * 1.25 + 40 - st.powerSup;
		if (need <= 0 || S.priv.infPower) return false;
		const opts = bestOf(S, 'power').filter(b => budgetOK(S, b.cost, 3000)).sort((a, b) => (b.pw / b.cost) * (b.pol ? 0.5 : 1) * Math.min(1, b.pw / need + 0.3) - (a.pw / a.cost) * (a.pol ? 0.5 : 1) * Math.min(1, a.pw / need + 0.3));
		if (!opts.length) return false;
		const best = opts.sort((a, b) => b.era - a.era)[0];
		const [cx, cy] = center(S);
		const d = 18 + Math.sqrt(S.structs.length) * 2;
		const spot = findSpot(S, best.id, cx - d * 0.8, cy - d * 0.6, 26) || findSpot(S, best.id, cx - d, cy + 4, 30);
		if (!spot) return false;
		const ok = G.placeStruct(S, best.id, spot[0], spot[1]) === true;
		if (ok) st.powerSup += best.pw;
		return ok;
	}
	function waterPlant(S) {
		const st = S.stats;
		if (S.priv.infWater || st.waterUse * 1.2 + 20 <= st.waterSup) return false;
		const opts = bestOf(S, 'water').filter(b => budgetOK(S, b.cost, 3000)).sort((a, b) => b.wt - a.wt);
		if (!opts.length) return false;
		const best = opts[0];
		const [cx, cy] = center(S);
		const spot = findSpot(S, best.id, cx - 10 + Math.random() * 6, cy - 14 + Math.random() * 6, 28);
		if (!spot) return false;
		const ok = G.placeStruct(S, best.id, spot[0], spot[1]) === true;
		if (ok) st.waterSup += best.wt;
		return ok;
	}
	function services(S) {
		const M = G.maps;
		if (G.dirty) G.recompute(S);
		// 找最缺的服務
		const order = ['police', 'fire', 'health', 'edu', 'park', 'transit'];
		let worst = null;
		for (const svc of order) {
			let unc = 0, sx = 0, sy = 0;
			for (let i = 0; i < N * N; i++) {
				if (S.lvl[i] && S.kind[i] >= K.R && S.kind[i] <= K.I && M.cov[svc][i] < 0.25) { unc++; sx += i % N; sy += (i / N) | 0; }
			}
			const thresh = svc === 'transit' ? 60 : 18;
			if (unc > thresh && (!worst || unc > worst.unc)) worst = { svc, unc, x: sx / unc, y: sy / unc };
		}
		if (!worst) return false;
		const types = Object.values(G.B).filter(b => b.svc === worst.svc && G.unlocked(S, b.id) && b.cat !== 'landmark' && budgetOK(S, b.cost, 5000));
		if (!types.length) return false;
		// 取最大半徑但負擔得起
		types.sort((a, b) => b.r - a.r);
		const t = types[0].r > 20 && S.stats.pop < 3000 ? types[types.length - 1] : types[0];
		// 找一個未覆蓋的格子當目標
		let tx = worst.x, ty = worst.y, tries = 0;
		while (tries++ < 400) {
			const i = (Math.random() * N * N) | 0;
			if (S.lvl[i] && S.kind[i] >= K.R && S.kind[i] <= K.I && M.cov[worst.svc][i] < 0.25) { tx = i % N; ty = (i / N) | 0; break; }
		}
		const spot = findSpot(S, t.id, tx, ty, 10);
		if (!spot) return false;
		return G.placeStruct(S, t.id, spot[0], spot[1]) === true;
	}
	function landmark(S) {
		const opts = bestOf(S, 'landmark').filter(b => budgetOK(S, b.cost * 3, 0) && !S.structs.some(s => s.type === b.id));
		if (!opts.length) return false;
		const b = opts.sort((a, c) => c.era - a.era)[0];
		const [cx, cy] = center(S);
		const spot = findSpot(S, b.id, cx + 4 + Math.random() * 6, cy + 4 + Math.random() * 6, 20);
		return spot ? G.placeStruct(S, b.id, spot[0], spot[1]) === true : false;
	}
	function taxes(S) {
		const st = S.stats;
		const net = st.income - st.expense;
		const t = S.tax;
		if (S.money < 5000 || net < -st.income * 0.1) { if (t.r < 14) t.r++; if (t.c < 14) t.c++; if (t.i < 13) t.i++; }
		else if (S.money > 200000 && net > 0 && st.happy < 75) { if (t.r > 7) t.r--; if (t.c > 7) t.c--; if (t.i > 7) t.i--; }
		else if (net > st.income * 0.4 && t.r > 8) t.r--;
	}

	let acc = 0;
	G.aiStep = function (S, months) {
		if (!S.ai.on) return;
		const sp = G.AI_SPEEDS[S.ai.speed] || G.AI_SPEEDS[1];
		acc += sp.n * months;
		let actions = 0;
		while (acc >= 1 && actions < 30) {
			acc -= 1; actions++;
			G.tryResearch(S, true);
			taxes(S);
			if (powerPlant(S)) continue;
			if (waterPlant(S)) continue;
			const st = S.stats;
			if (st.pop > 300 && Math.random() < 0.3 && services(S)) continue;
			const kind = desiredKind(S);
			const empty = st.empty ? st.empty[kind] || 0 : 0;
			const zonedK = st.zoned ? st.zoned[kind] || 0 : 0;
			if (kind && empty < 12 + zonedK * 0.06) {
				const z = zoneSome(S, 24, kind);
				if (st.empty) st.empty[kind] = empty + z;
				if (z < 8) extendRoads(S, 24);
				continue;
			}
			if (Math.random() < 0.08 && landmark(S)) continue;
			if (Math.random() < 0.3) services(S);
		}
	};
})();
