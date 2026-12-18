'use strict';
// 千年之城 — 模擬：電力、用水、服務覆蓋、污染、地價、交通、成長、財政、科技
(function () {
	const N = G.N, K = G.K, NN = N * N;
	const M = G.maps = {
		cov: {}, pol: new Float32Array(NN), land: new Float32Array(NN), traffic: new Float32Array(NN),
		access: new Uint8Array(NN), powered: new Uint8Array(NN), happy: new Float32Array(NN),
	};
	for (const s of G.SVCS) M.cov[s] = new Float32Array(NN);
	G.dirty = true;

	function blur(src, passes) {
		const tmp = new Float32Array(NN);
		for (let p = 0; p < passes; p++) {
			for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
				let s = 0, n = 0;
				for (let d = -1; d <= 1; d++) { const xx = x + d; if (xx >= 0 && xx < N) { s += src[y * N + xx]; n++; } }
				tmp[y * N + x] = s / n;
			}
			for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
				let s = 0, n = 0;
				for (let d = -1; d <= 1; d++) { const yy = y + d; if (yy >= 0 && yy < N) { s += tmp[yy * N + x]; n++; } }
				src[y * N + x] = s / n;
			}
		}
	}

	// 重新計算：道路可達性、服務覆蓋（建造後呼叫）
	G.recompute = function (S) {
		// 可達性：距道路 <= 3 格（以四鄰 BFS）
		const A = M.access; A.fill(0);
		const q = [];
		for (let i = 0; i < NN; i++) if (S.kind[i] === K.ROAD) { A[i] = 4; q.push(i); }
		for (let h = 0; h < q.length; h++) {
			const i = q[h], v = A[i];
			if (v <= 1) continue;
			const x = i % N, y = (i / N) | 0;
			for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
				const xx = x + dx, yy = y + dy;
				if (xx < 0 || yy < 0 || xx >= N || yy >= N) continue;
				const j = yy * N + xx;
				if (A[j] < v - 1 && S.kind[j] !== K.ROAD) { A[j] = v - 1; q.push(j); }
			}
		}
		// 服務覆蓋
		for (const s of G.SVCS) M.cov[s].fill(0);
		for (const st of S.structs) {
			const b = G.B[st.type];
			if (!b.svc) continue;
			const cov = M.cov[b.svc], r = b.r;
			const cx = st.x + b.w / 2, cy = st.y + b.h / 2;
			const x0 = Math.max(0, Math.floor(cx - r)), x1 = Math.min(N - 1, Math.ceil(cx + r));
			const y0 = Math.max(0, Math.floor(cy - r)), y1 = Math.min(N - 1, Math.ceil(cy + r));
			for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
				const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
				if (d > r) continue;
				const v = 1 - (d / r) * 0.6;
				const i = y * N + x;
				cov[i] = Math.min(1, cov[i] + v * 0.75);
			}
		}
		G.dirty = false;
		G.mapVersion = (G.mapVersion || 0) + 1;
	};

	// 每個月的模擬
	G.simMonth = function (S) {
		if (G.dirty) G.recompute(S);
		const st = S.stats;
		const em = G.eraMult(S.era);
		const maxL = G.maxLevelForEra(S.era);
		// ---- 統計建築 ----
		let pop = 0, jobsC = 0, jobsI = 0, puse = 0, roads = 0, zoned = { 2: 0, 3: 0, 4: 0 }, empty = { 2: 0, 3: 0, 4: 0 };
		for (let i = 0; i < NN; i++) {
			const k = S.kind[i];
			if (k === K.ROAD) { roads++; continue; }
			if (k < K.R || k > K.I) continue;
			zoned[k]++;
			const l = S.lvl[i];
			if (!l) { empty[k]++; continue; }
			const m = G.eraMult(S.bera[i]);
			const cap = G.CAP[k][l] * m;
			if (k === K.R) pop += cap; else if (k === K.C) jobsC += cap; else jobsI += cap;
			puse += G.POWER_USE[k][l] * (0.6 + 0.4 * m);
		}
		// ---- 設施：發電、供水、維護費、科技、幸福 ----
		let psup = 0, wsup = 0, upkeep = 0, techp = 0, bonusHappy = 0, polSrc = [];
		for (const s of S.structs) {
			const b = G.B[s.type];
			upkeep += b.up;
			if (b.pw) psup += b.pw;
			if (b.wt) {
				let w = b.wt;
				if (s.type === 'pump') { // 靠近水邊加倍
					let near = false;
					for (let d = -2; d <= 2 && !near; d++) for (let e = -2; e <= 2; e++) if (G.inb(s.x + d, s.y + e) && S.terr[(s.y + e) * N + s.x + d] === 1) { near = true; break; }
					if (near) w *= 2;
				}
				wsup += w;
			}
			if (b.use) puse += b.use;
			if (b.tech) techp += b.tech;
			if (b.happy) bonusHappy += b.happy;
			if (b.pol) polSrc.push([s.x + b.w / 2, s.y + b.h / 2, b.pol]);
		}
		const wuse = puse * 0.9 + pop * 0.02;
		const pRatio = S.priv.infPower ? 1 : (puse > 0 ? Math.min(1, psup / puse) : (psup > 0 ? 1 : 0));
		const wRatio = S.priv.infWater ? 1 : (wuse > 0 ? Math.min(1, wsup / wuse) : (wsup > 0 ? 1 : 0));
		if (S.priv.infPower) psup = Math.max(psup, puse);
		if (S.priv.infWater) wsup = Math.max(wsup, wuse);

		// ---- 污染 ----
		const pol = M.pol; pol.fill(0);
		const indClean = Math.max(0.05, 1 - S.era * 0.13);
		for (let i = 0; i < NN; i++) {
			const k = S.kind[i];
			if (k === K.I && S.lvl[i]) pol[i] += S.lvl[i] * 9 * (S.bera[i] >= 5 ? 0.1 : indClean);
			else if (k === K.ROAD) pol[i] += M.traffic[i] * 0.06 * Math.max(0.1, 1 - S.era * 0.12);
		}
		for (const [x, y, p] of polSrc) {
			const x0 = Math.max(0, (x - 3) | 0), x1 = Math.min(N - 1, (x + 3) | 0), y0 = Math.max(0, (y - 3) | 0), y1 = Math.min(N - 1, (y + 3) | 0);
			for (let yy = y0; yy <= y1; yy++) for (let xx = x0; xx <= x1; xx++) pol[yy * N + xx] += p * 0.5;
		}
		blur(pol, 3);
		for (let i = 0; i < NN; i++) { if (S.tree[i]) pol[i] *= 0.7; pol[i] = Math.min(100, pol[i] * (1 - M.cov.park[i] * 0.4)); }

		// ---- 交通 ----
		const trip = new Float32Array(NN);
		for (let i = 0; i < NN; i++) {
			const k = S.kind[i];
			if (k >= K.R && k <= K.I && S.lvl[i]) trip[i] = G.CAP[k][S.lvl[i]] * G.eraMult(S.bera[i]);
		}
		blur(trip, 3);
		const roadCap = 80 * (1 + S.era * 0.35);
		const T = M.traffic;
		for (let i = 0; i < NN; i++) {
			if (S.kind[i] !== K.ROAD) { T[i] = 0; continue; }
			T[i] = Math.min(100, trip[i] * 9 / roadCap * (1 - M.cov.transit[i] * 0.65) * 100 / 100);
		}

		// ---- 需求 ----
		const workers = pop * 0.55;
		const jobs = jobsC + jobsI;
		const taxEff = t => 1 - (t - 9) * 0.06;
		let demR = ((jobs + 60) - workers) / (workers * 0.25 + 80);
		let demC = (pop * 0.3 - jobsC + 20) / (jobsC * 0.4 + 60);
		let demI = (pop * 0.32 - jobsI + 50 + S.era * 10) / (jobsI * 0.4 + 70);
		demR = G.clamp(demR * taxEff(S.tax.r) + (st.happy - 50) / 150, -1, 1);
		demC = G.clamp(demC * taxEff(S.tax.c), -1, 1);
		demI = G.clamp(demI * taxEff(S.tax.i), -1, 1);
		st.demR = G.lerp(st.demR, demR, 0.4); st.demC = G.lerp(st.demC, demC, 0.4); st.demI = G.lerp(st.demI, demI, 0.4);

		// ---- 地價與幸福 ----
		const L = M.land, Hm = M.happy, cov = M.cov;
		let hsum = 0, hn = 0;
		const taxPen = (S.tax.r - 9) * 2.2;
		for (let i = 0; i < NN; i++) {
			const k = S.kind[i];
			if (k < K.R || k > K.I) { L[i] = 0; continue; }
			const x = i % N, y = (i / N) | 0;
			let w = 0;
			for (let d = 1; d <= 4; d += 3) for (const j of [i + d, i - d, i + d * N, i - d * N]) if (j >= 0 && j < NN && S.terr[j] === 1) w = 12;
			const lv = 25 + w + cov.park[i] * 25 + cov.police[i] * 10 + cov.edu[i] * 10 + cov.health[i] * 8 + cov.transit[i] * 12 - pol[i] * 0.6 - (T[i - 1] || 0) * 0.05 + S.era * 3;
			L[i] = G.clamp(lv, 0, 120);
			if (k === K.R) {
				const pw = (G.hash(x, y, 3) < pRatio) ? 1 : 0, wt = (G.hash(x, y, 5) < wRatio) ? 1 : 0;
				M.powered[i] = pw && wt ? 1 : 0;
				let h = 42 + cov.police[i] * 10 + cov.fire[i] * 6 + cov.health[i] * 12 + cov.edu[i] * 10 + cov.park[i] * 12 + cov.transit[i] * 6
					- pol[i] * 0.45 - taxPen + (pw ? 0 : -22) + (wt ? 0 : -18) + S.era * 1.2 + Math.min(10, bonusHappy * 0.15);
				Hm[i] = G.clamp(h, 0, 100);
				if (S.lvl[i]) { const p = G.CAP[2][S.lvl[i]]; hsum += Hm[i] * p; hn += p; }
			} else {
				M.powered[i] = (G.hash(x, y, 3) < pRatio && G.hash(x, y, 5) < wRatio) ? 1 : 0;
			}
		}
		const happy = hn ? hsum / hn : 60;
		st.happy = G.lerp(st.happy, happy - (st.unemp > 0.1 ? (st.unemp - 0.1) * 60 : 0) - (S.tax.c - 9) * 0.6 - (S.tax.i - 9) * 0.4, 0.35);
		st.happy = G.clamp(st.happy, 0, 100);

		// ---- 成長 ----
		const dem = { 2: st.demR, 3: st.demC, 4: st.demI };
		const R = Math.random;
		let grown = 0;
		for (let i = 0; i < NN; i++) {
			const k = S.kind[i];
			if (k < K.R || k > K.I) continue;
			const l = S.lvl[i];
			const acc = M.access[i] > 0;
			const ok = acc && M.powered[i];
			const d = dem[k];
			if (!acc) { if (l && R() < 0.05) S.lvl[i]--; continue; }
			// 價值決定可達到的等級
			const value = L[i] + (k === K.R ? (Hm[i] - 50) * 0.5 : 0) - (k === K.R ? pol[i] * 0.3 : 0);
			const target = G.clamp(Math.floor(1 + value / 18 + S.era * 0.15), 1, maxL);
			if (l === 0) {
				if (d > 0 && R() < 0.06 + d * 0.25 && ok) { S.lvl[i] = 1; S.bera[i] = S.era; S.vr[i] = (R() * 3) | 0; grown++; }
			} else if (ok && l < target && d > -0.2 && R() < 0.03 + Math.max(0, d) * 0.12) {
				S.lvl[i] = l + 1; S.bera[i] = S.era; grown++;
			} else if ((!ok && R() < 0.03) || (l > target + 1 && R() < 0.02) || (d < -0.6 && R() < 0.01)) {
				S.lvl[i] = l - 1;
			} else if (ok && S.bera[i] < S.era && l === target && R() < 0.004) {
				S.bera[i] = S.era; // 都市更新
			}
		}

		// ---- 財政（月） ----
		const income = (pop * S.tax.r * 0.05 + jobsC * S.tax.c * 0.06 + jobsI * S.tax.i * 0.05) * (1 + S.era * 0.15);
		const expense = upkeep + roads * 0.3;
		S.money += income - expense;
		st.income = income; st.expense = expense;

		// ---- 科技 ----
		const tr = 0.5 + pop / 4000 + techp;
		st.techRate = tr;
		S.tech += tr;
		if (S.autoResearch) G.tryResearch(S, true);

		st.pop = Math.round(pop); st.jobsC = Math.round(jobsC); st.jobsI = Math.round(jobsI);
		st.powerSup = psup; st.powerUse = puse; st.waterSup = wsup; st.waterUse = wuse;
		st.unemp = workers > 0 ? Math.max(0, (workers - jobs) / workers) : 0;
		st.zoned = zoned; st.empty = empty; st.roads = roads;

		// ---- 時間 ----
		S.month++;
		if (S.month >= 12) {
			S.month = 0; S.year++;
			S.hist.push({ y: S.year, p: st.pop, m: Math.round(S.money), h: Math.round(st.happy) });
			if (S.hist.length > 400) S.hist.splice(0, S.hist.length - 400);
		}
	};

	G.tryResearch = function (S, auto) {
		const next = G.ERAS[S.era + 1];
		if (!next) return false;
		if (S.tech >= next.cost && S.year >= next.year) {
			S.tech -= next.cost; S.era++;
			G.onEra && G.onEra(S, auto);
			return true;
		}
		return false;
	};
	// 讓某個區塊立即成長（市長特權：增加人口）
	G.boostPop = function (S, amount) {
		const maxL = G.maxLevelForEra(S.era);
		let added = 0, guard = 0;
		const cand = [];
		for (let i = 0; i < NN; i++) if (S.kind[i] >= K.R && S.kind[i] <= K.I && S.lvl[i] < maxL) cand.push(i);
		while (added < amount && cand.length && guard++ < 200000) {
			const j = (Math.random() * cand.length) | 0, i = cand[j];
			if (S.lvl[i] >= maxL) { cand[j] = cand[cand.length - 1]; cand.pop(); continue; }
			const before = S.kind[i] === K.R ? G.CAP[2][S.lvl[i]] * G.eraMult(S.bera[i]) : 0;
			S.lvl[i]++; S.bera[i] = S.era;
			if (S.kind[i] === K.R) added += G.CAP[2][S.lvl[i]] * G.eraMult(S.bera[i]) - before;
		}
		return Math.round(added);
	};
})();
