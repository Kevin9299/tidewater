'use strict';
// 千年之城 — 程式繪製的等角精靈圖（第二版：材質、立面、屋頂細節、陰影資料）
(function () {
	const TW = G.TW, TH = G.TH, SS = G.SS;
	const c = (h, k, a) => G.c(h, k, a);

	// ---------- 精靈圖快取 ----------
	const cache = new Map();
	function make(fw, fh, hgt, draw, seed) {
		const pad = 8;
		const w = (fw + fh) * TW / 2 + pad * 2 + TW * 0.5;
		const h = (fw + fh) * TH / 2 + hgt + pad * 2 + TH * 0.5;
		const cv = document.createElement('canvas');
		cv.width = Math.ceil(w * SS); cv.height = Math.ceil(h * SS);
		const ctx = cv.getContext('2d');
		ctx.scale(SS, SS);
		ctx.lineJoin = 'round';
		const ox = fh * TW / 2 + pad + TW * 0.25, oy = hgt + pad;
		const A = tools(ctx, ox, oy, seed || 1);
		draw(ctx, A);
		return { c: cv, ox, oy, w, h, sh: A.meta.h > 6 ? A.meta : null };
	}
	G.sprite = function (key, fw, fh, hgt, draw, seed) {
		const k = key + (G.night ? '#n' : '');
		let s = cache.get(k);
		if (!s) { s = make(fw, fh, hgt, draw, seed); cache.set(k, s); }
		return s;
	};
	G.clearSprites = function (prefix) { for (const k of [...cache.keys()]) if (!prefix || k.startsWith(prefix)) cache.delete(k); };
	G.spriteCount = () => cache.size;

	// ---------- 繪圖工具 ----------
	function tools(ctx, ox, oy, seed) {
		const R = G.rng(seed * 7919 + 13);
		const P = (u, v, z) => [ox + (u - v) * TW / 2, oy + (u + v) * TH / 2 - (z || 0)];
		// meta：陰影用的建築外框（只計入高於 8px 的量體）
		const A = { ctx, P, R, ox, oy, side: 'L', meta: { u0: 9, v0: 9, u1: -9, v1: -9, h: 0 } };
		A.track = function (u0, v0, u1, v1, z1) {
			const m = A.meta;
			if (z1 < 8) return;
			m.u0 = Math.min(m.u0, u0); m.v0 = Math.min(m.v0, v0); m.u1 = Math.max(m.u1, u1); m.v1 = Math.max(m.v1, v1); m.h = Math.max(m.h, z1);
		};
		A.poly = function (pts, fill, stroke, lw) {
			ctx.beginPath();
			ctx.moveTo(pts[0][0], pts[0][1]);
			for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
			ctx.closePath();
			if (fill) { ctx.fillStyle = fill; ctx.fill(); }
			if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 0.6; ctx.stroke(); }
		};
		A.line = function (a, b, col, lw) { ctx.strokeStyle = col; ctx.lineWidth = lw || 0.5; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); };
		A.quad = (u0, v0, u1, v1, z, fill, stroke) => A.poly([P(u0, v0, z), P(u1, v0, z), P(u1, v1, z), P(u0, v1, z)], fill, stroke);
		A.faceL = function (u0, v, z0, fn) { const [x, y] = P(u0, v, z0); ctx.save(); ctx.transform(TW / 2, TH / 2, 0, -1, x, y); A.side = 'L'; fn(); ctx.restore(); };
		A.faceR = function (u, v0, z0, fn) { const [x, y] = P(u, v0, z0); ctx.save(); ctx.transform(-TW / 2, TH / 2, 0, -1, x, y); A.side = 'R'; fn(); ctx.restore(); };
		A.faceT = function (u0, v0, z, fn) { const [x, y] = P(u0, v0, z); ctx.save(); ctx.transform(TW / 2, TH / 2, -TW / 2, TH / 2, x, y); fn(); ctx.restore(); };
		// 底部接觸陰影
		A.ao = function (u0, v0, u1, v1, k) {
			for (let i = 3; i >= 1; i--) {
				const e = i * 0.03 * (k || 1);
				A.quad(u0 - e * 0.4, v0 - e * 0.4, u1 + e, v1 + e, 0, 'rgba(10,18,28,0.07)');
			}
		};
		// 方塊
		A.box = function (u0, v0, u1, v1, z0, z1, col, o) {
			o = o || {};
			const Hh = z1 - z0;
			const base = col.base || col;
			const left = col.left || c(base, -0.04), right = col.right || c(base, -0.3), top = col.top || c(base, 0.16);
			A.track(u0, v0, u1, v1, z1);
			if (z0 === 0 && Hh > 6 && !o.noAO) A.ao(u0, v0, u1, v1);
			A.faceL(u0, v1, z0, () => {
				const g = ctx.createLinearGradient(0, 0, 0, Hh);
				g.addColorStop(0, c(col.lb || base, -0.2)); g.addColorStop(Math.min(1, 6 / Math.max(Hh, 1)), left);
				g.addColorStop(Math.max(0, 1 - 3 / Math.max(Hh, 1)), left); g.addColorStop(1, c(base, 0.08));
				ctx.fillStyle = g; ctx.fillRect(0, 0, u1 - u0, Hh);
				if (o.tex) texture(u1 - u0, Hh, o.tex, base);
				if (o.wl) o.wl(u1 - u0, Hh, 'L');
			});
			A.faceR(u1, v0, z0, () => {
				const g = ctx.createLinearGradient(0, 0, 0, Hh);
				g.addColorStop(0, c(col.rb || base, -0.48)); g.addColorStop(Math.min(1, 6 / Math.max(Hh, 1)), right); g.addColorStop(1, c(base, -0.22));
				ctx.fillStyle = g; ctx.fillRect(0, 0, v1 - v0, Hh);
				if (o.tex) texture(v1 - v0, Hh, o.tex, base, true);
				if (o.wr) o.wr(v1 - v0, Hh, 'R');
				ctx.fillStyle = G.night ? 'rgba(10,15,35,0.12)' : 'rgba(20,30,55,0.16)'; ctx.fillRect(0, 0, v1 - v0, Hh);
			});
			if (!o.noTop) A.quad(u0, v0, u1, v1, z1, top);
			ctx.lineWidth = 0.45;
			ctx.strokeStyle = c(base, 0.5, 0.6);
			const a = P(u0, v1, z1), b = P(u1, v1, z1), d = P(u1, v0, z1);
			ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(d[0], d[1]); ctx.stroke();
			ctx.strokeStyle = c(base, 0.35, 0.5);
			const e = P(u1, v1, z0);
			ctx.beginPath(); ctx.moveTo(b[0], b[1]); ctx.lineTo(e[0], e[1]); ctx.stroke();
		};
		// 牆面材質
		function texture(L, Hh, t, base) {
			if (t === 'brick') {
				ctx.fillStyle = c(base, -0.35, 0.22);
				for (let y = 1.4; y < Hh; y += 1.7) ctx.fillRect(0, y, L, 0.32);
				for (let i = 0; i < L * Hh * 1.2; i++) { ctx.fillStyle = c(base, (R() - 0.5) * 0.3, 0.5); ctx.fillRect(R() * L, ((R() * Hh / 1.7) | 0) * 1.7, 0.05, 1.4); }
			} else if (t === 'stone') {
				ctx.fillStyle = c(base, -0.25, 0.25);
				for (let y = 3; y < Hh; y += 3.2) ctx.fillRect(0, y, L, 0.3);
				for (let y = 0; y < Hh; y += 3.2) for (let x = ((y / 3.2) % 2) * 0.12; x < L; x += 0.24) ctx.fillRect(x, y, 0.008, 3.2);
			} else if (t === 'concrete') {
				for (let i = 0; i < L * Hh * 2; i++) { ctx.fillStyle = c(base, (R() - 0.5) * 0.18, 0.6); ctx.fillRect(R() * L, R() * Hh, 0.03, 0.8); }
			} else if (t === 'metal') {
				ctx.fillStyle = c(base, -0.3, 0.25);
				for (let x = 0.04; x < L; x += 0.06) ctx.fillRect(x, 0, 0.006, Hh);
			} else if (t === 'wood') {
				ctx.fillStyle = c(base, -0.3, 0.3);
				for (let x = 0.03; x < L; x += 0.05) ctx.fillRect(x, 0, 0.008, Hh);
			}
		}
		A.texture = texture;
		// 窗戶格（含窗框、窗台、反光、窗簾；夜間隨機亮燈）
		A.windows = function (len, Hh, o) {
			const fh = o.fh || 9, cols = Math.max(1, Math.round(len * (o.cpt || 3)));
			const ww = len / cols, wf = o.wf || 0.55, hf = o.hf || 0.55;
			const z0 = o.z0 || 4, z1 = Hh - (o.top || 3);
			const lit = o.lit === undefined ? 0.55 : o.lit;
			const glass = o.glass || '#8fb8d8';
			const frame = o.frame;
			const side = A.side;
			for (let z = z0; z + fh * hf <= z1 + 0.01; z += fh) {
				for (let i = 0; i < cols; i++) {
					const w = ww * wf, h = fh * hf;
					const x = i * ww + ww * (1 - wf) / 2, y = z;
					if (frame) { ctx.fillStyle = c(frame, side === 'R' ? -0.2 : 0); ctx.fillRect(x - 0.012, y - 0.5, w + 0.024, h + 1); }
					const r = R();
					if (G.night) {
						if (r < lit) {
							const col = r < lit * 0.2 ? '#ffe7a8' : r < lit * 0.55 ? '#ffcf78' : r < lit * 0.8 ? '#fff1d0' : '#cfe6ff';
							ctx.fillStyle = G.glow(col, 0.95); ctx.fillRect(x, y, w, h);
							if (R() < 0.4) { ctx.fillStyle = 'rgba(120,70,30,0.35)'; ctx.fillRect(x, y + h * 0.55, w, h * 0.45); }
						} else { ctx.fillStyle = c('#1c2a3a', -0.3); ctx.fillRect(x, y, w, h); }
					} else {
						const g = ctx.createLinearGradient(0, y, 0, y + h);
						const sky = side === 'L' ? 0.3 : 0.05;
						g.addColorStop(0, c(glass, -0.35)); g.addColorStop(0.45, c(glass, sky * 0.6)); g.addColorStop(1, c(glass, sky));
						ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
						if (r < 0.22) { ctx.fillStyle = c(['#efe4cc', '#e8d0b0', '#dfe6ea'][(r * 13 | 0) % 3], 0, 0.85); ctx.fillRect(x, y + h * (0.45 + r), w, h * (0.55 - r)); }
						else if (r > 0.85) { ctx.fillStyle = c('#ffffff', 0, 0.28); ctx.fillRect(x, y, w * 0.4, h); }
						if (o.mull !== false && w > 0.09) { ctx.fillStyle = c(frame || '#e8e8e8', 0, 0.7); ctx.fillRect(x + w / 2 - 0.006, y, 0.012, h); }
					}
					if (o.sill !== false) { ctx.fillStyle = c(o.sillc || '#f2efe8', side === 'R' ? -0.3 : 0.05); ctx.fillRect(x - 0.015, y - 0.9, w + 0.03, 0.8); }
					if (o.lintel) { ctx.fillStyle = c(o.lintel); ctx.fillRect(x - 0.02, y + h, w + 0.04, 1.1); }
					if (o.shutters && !G.night) { ctx.fillStyle = c(o.shutters, side === 'R' ? -0.25 : 0); ctx.fillRect(x - w * 0.35, y, w * 0.3, h); ctx.fillRect(x + w * 1.05, y, w * 0.3, h); }
				}
				if (o.floorLine) { ctx.fillStyle = c(o.floorLine, 0, 0.5); ctx.fillRect(0, z - (fh * (1 - hf)) / 2 - 0.3, len, 0.6); }
			}
		};
		// 帷幕牆
		A.curtain = function (len, Hh, o) {
			const gl = o.glass || '#5d8fb8';
			const fh = o.fh || 6, cols = Math.max(2, Math.round(len * (o.cpt || 5)));
			const side = A.side;
			const y0 = o.z0 || 1.5, y1 = Hh - (o.top || 1.5);
			if (G.night) {
				ctx.fillStyle = c(gl, -0.45); ctx.fillRect(0, y0, len, y1 - y0);
				for (let z = y0 + 0.6; z < y1 - 1; z += fh) for (let i = 0; i < cols; i++) {
					const r = R();
					if (r < (o.lit || 0.5)) { ctx.fillStyle = G.glow(r < 0.12 ? '#cfe8ff' : r < 0.3 ? '#fff4dc' : '#ffdc98', 0.85); ctx.fillRect(i * len / cols + 0.012, z, len / cols - 0.024, fh - 1.6); }
				}
			} else {
				const g = ctx.createLinearGradient(0, y0, 0, y1);
				const k = side === 'L' ? 0 : -0.22;
				g.addColorStop(0, c(gl, -0.15 + k)); g.addColorStop(0.55, c(gl, 0.12 + k)); g.addColorStop(1, c(gl, 0.42 + k));
				ctx.fillStyle = g; ctx.fillRect(0, y0, len, y1 - y0);
				for (let z = y0; z < y1 - 1; z += fh) for (let i = 0; i < cols; i++) {
					const r = R();
					if (r < 0.18) { ctx.fillStyle = c(r < 0.08 ? '#ffffff' : '#0a1a30', 0, r < 0.08 ? 0.14 : 0.12); ctx.fillRect(i * len / cols, z, len / cols, fh); }
				}
				ctx.fillStyle = c('#ffffff', 0, 0.13);
				ctx.beginPath(); ctx.moveTo(len * 0.25, y1); ctx.lineTo(len * 0.5, y1); ctx.lineTo(len * 0.12, y0 + (y1 - y0) * 0.25); ctx.lineTo(0, y0 + (y1 - y0) * 0.25); ctx.closePath(); ctx.fill();
				ctx.fillStyle = c('#ffffff', 0, 0.08);
				ctx.beginPath(); ctx.moveTo(len * 0.62, y1); ctx.lineTo(len * 0.7, y1); ctx.lineTo(len * 0.5, y0 + (y1 - y0) * 0.5); ctx.lineTo(len * 0.44, y0 + (y1 - y0) * 0.5); ctx.closePath(); ctx.fill();
			}
			const mull = o.mull || '#c9d6e0';
			ctx.fillStyle = c(mull, side === 'R' ? -0.3 : 0, G.night ? 0.35 : 0.7);
			for (let z = y0; z < y1; z += fh) ctx.fillRect(0, z, len, o.spandrel ? 1.4 : 0.55);
			ctx.fillStyle = c(mull, side === 'R' ? -0.3 : 0, G.night ? 0.25 : 0.5);
			for (let i = 0; i <= cols; i++) ctx.fillRect(i * len / cols - 0.005, y0, 0.01, y1 - y0);
			if (o.fins) { ctx.fillStyle = c(mull, side === 'R' ? -0.35 : 0.1); for (let i = 0; i <= cols; i += 2) ctx.fillRect(i * len / cols - 0.012, y0, 0.024, y1 - y0); }
		};
		// 帶狀窗（現代混凝土）
		A.ribbon = function (len, Hh, o) {
			const fh = o.fh || 8, side = A.side;
			for (let z = o.z0 || 3; z + 4 < Hh - 2; z += fh) {
				if (G.night) {
					ctx.fillStyle = c('#1c2a3a', -0.3); ctx.fillRect(0.03, z, len - 0.06, fh * 0.5);
					const n = Math.round(len * 6);
					for (let i = 0; i < n; i++) if (R() < (o.lit || 0.55)) { ctx.fillStyle = G.glow(R() < 0.3 ? '#fff1d0' : '#ffd890', 0.9); ctx.fillRect(0.03 + i * (len - 0.06) / n, z, (len - 0.06) / n - 0.01, fh * 0.5); }
				} else {
					const g = ctx.createLinearGradient(0, z, 0, z + fh * 0.5);
					g.addColorStop(0, c(o.glass || '#6a90b0', -0.3)); g.addColorStop(1, c(o.glass || '#6a90b0', side === 'L' ? 0.3 : 0));
					ctx.fillStyle = g; ctx.fillRect(0.03, z, len - 0.06, fh * 0.5);
					ctx.fillStyle = c('#e8eef2', 0, 0.6); for (let x = 0.03; x < len; x += 0.12) ctx.fillRect(x, z, 0.01, fh * 0.5);
				}
				ctx.fillStyle = c('#ffffff', 0, side === 'L' ? 0.25 : 0.1); ctx.fillRect(0, z - 0.8, len, 0.6);
			}
		};
		// 陽台
		A.balconies = function (len, Hh, o) {
			const fh = o.fh || 8, side = A.side, n = Math.max(1, Math.round(len * (o.n || 2)));
			for (let z = (o.z0 || 4) + fh; z < Hh - 3; z += fh) for (let i = 0; i < n; i++) {
				const w = len / n * 0.75, x = i * len / n + len / n * 0.125;
				ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x, z - 1.6, w, 1.2);
				ctx.fillStyle = c('#f2f2ee', side === 'R' ? -0.25 : 0); ctx.fillRect(x - 0.01, z - 0.4, w + 0.02, 1);
				ctx.fillStyle = c(o.rail || '#bcd4e0', 0, 0.55); ctx.fillRect(x, z + 0.6, w, 2.4);
				if (R() < 0.3) { ctx.fillStyle = c('#4a9a46'); ctx.fillRect(x + w * R(), z + 0.6, 0.03, 2.4); }
			}
		};
		// 店面（一樓）
		A.storefront = function (len, Hh, o) {
			o = o || {};
			const side = A.side;
			ctx.fillStyle = c(o.wall || '#3a3f46', side === 'R' ? -0.25 : 0); ctx.fillRect(0, 0, len, Hh);
			const g = ctx.createLinearGradient(0, 0.5, 0, Hh - 3);
			if (G.night) { g.addColorStop(0, G.glow('#ffe9b8')); g.addColorStop(1, G.glow('#fff6e0')); }
			else { g.addColorStop(0, c('#5a7488', side === 'L' ? 0 : -0.25)); g.addColorStop(1, c('#b8d4e4', side === 'L' ? 0 : -0.25)); }
			ctx.fillStyle = g; ctx.fillRect(0.04, 0.6, len - 0.08, Hh - 3.6);
			if (!G.night) for (let i = 0; i < len * 10; i++) { ctx.fillStyle = c(['#d9534f', '#f0a830', '#3fae5a', '#2f8fd8', '#ffffff'][(R() * 5) | 0], 0, 0.5); ctx.fillRect(0.06 + R() * (len - 0.12), 0.8 + R() * 2.5, 0.025, 1.2); }
			ctx.fillStyle = c('#2a2e34', 0, 0.8);
			for (let x = 0.04; x < len; x += (o.bay || 0.25)) ctx.fillRect(x, 0.6, 0.012, Hh - 3.6);
			const sc = o.sign || '#d9534f';
			ctx.fillStyle = G.night ? G.glow(sc) : c(sc, side === 'R' ? -0.25 : 0); ctx.fillRect(0, Hh - 2.8, len, 2.4);
			ctx.fillStyle = G.night ? G.glow('#ffffff') : c('#ffffff', 0, 0.9);
			const n = Math.max(2, Math.round(len * 7));
			for (let i = 0; i < n; i++) if (R() < 0.75) ctx.fillRect(len * (0.08 + 0.84 * i / n), Hh - 2.3, len * 0.84 / n * 0.6, 1.4);
		};
		// 遮陽篷（立體）
		A.awning = function (u0, u1, v, z, depth, col) {
			const n = Math.max(3, Math.round((u1 - u0) * 14));
			for (let i = 0; i < n; i++) {
				const a = u0 + (u1 - u0) * i / n, b = u0 + (u1 - u0) * (i + 1) / n;
				A.poly([P(a, v, z), P(b, v, z), P(b, v + depth, z - 3), P(a, v + depth, z - 3)], c(i % 2 ? '#f4f2ec' : col));
			}
			A.poly([P(u0, v + depth, z - 3), P(u1, v + depth, z - 3), P(u1, v + depth, z - 4), P(u0, v + depth, z - 4)], c(col, -0.2));
		};
		// 圓柱
		A.cyl = function (u, v, r, z0, z1, col, o) {
			o = o || {};
			const [x, y0] = P(u, v, z0), y1 = y0 - (z1 - z0);
			const rx = r * TW * 0.7071, ry = r * TH * 0.7071;
			A.track(u - r, v - r, u + r, v + r, z1);
			const bodyGrad = (cc) => { const g = ctx.createLinearGradient(x - rx, 0, x + rx, 0); g.addColorStop(0, c(cc, 0.02)); g.addColorStop(0.3, c(cc, 0.28)); g.addColorStop(0.65, c(cc, -0.1)); g.addColorStop(1, c(cc, -0.5)); return g; };
			ctx.fillStyle = bodyGrad(col);
			ctx.beginPath(); ctx.ellipse(x, y0, rx, ry, 0, 0, Math.PI); ctx.lineTo(x - rx, y1); ctx.ellipse(x, y1, rx, ry, 0, Math.PI, 0, true); ctx.closePath(); ctx.fill();
			if (o.floors) {
				for (let z = z0 + 4; z < z1 - 3; z += o.floors) {
					const ya = y0 - (z - z0), yb = ya - o.floors * 0.55;
					if (G.night) ctx.fillStyle = R() < 0.7 ? G.glow(R() < 0.5 ? '#ffd890' : '#fff1d0', 0.85) : c('#1c2a3a');
					else { const g = ctx.createLinearGradient(x - rx, 0, x + rx, 0); g.addColorStop(0, c(o.glass || '#5d8fb8', 0.1)); g.addColorStop(0.3, c(o.glass || '#5d8fb8', 0.45)); g.addColorStop(1, c(o.glass || '#5d8fb8', -0.45)); ctx.fillStyle = g; }
					ctx.beginPath(); ctx.ellipse(x, ya, rx * 1.005, ry, 0, 0, Math.PI); ctx.lineTo(x - rx * 1.005, yb); ctx.ellipse(x, yb, rx * 1.005, ry, 0, Math.PI, 0, true); ctx.closePath(); ctx.fill();
				}
			}
			if (o.bands) for (const [a, b, bc] of o.bands) {
				const ya = y0 - (a - z0), yb = y0 - (b - z0);
				ctx.fillStyle = bodyGrad(bc);
				ctx.beginPath(); ctx.ellipse(x, ya, rx, ry, 0, 0, Math.PI); ctx.lineTo(x - rx, yb); ctx.ellipse(x, yb, rx, ry, 0, Math.PI, 0, true); ctx.closePath(); ctx.fill();
			}
			if (!o.noTop) { ctx.fillStyle = o.top || c(col, 0.3); ctx.beginPath(); ctx.ellipse(x, y1, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = c(col, 0.5, 0.6); ctx.lineWidth = 0.4; ctx.stroke(); }
			if (o.hole) { ctx.fillStyle = c('#1a1a1a'); ctx.beginPath(); ctx.ellipse(x, y1, rx * 0.75, ry * 0.75, 0, 0, Math.PI * 2); ctx.fill(); }
			return [x, y1];
		};
		A.cooling = function (u, v, r, Hh, col) {
			const [x, y0] = P(u, v, 0);
			const rx = r * TW * 0.7071, ry = r * TH * 0.7071;
			A.track(u - r, v - r, u + r, v + r, Hh);
			const g = ctx.createLinearGradient(x - rx, 0, x + rx, 0);
			g.addColorStop(0, c(col, 0.05)); g.addColorStop(0.35, c(col, 0.28)); g.addColorStop(1, c(col, -0.42));
			ctx.fillStyle = g;
			const yt = y0 - Hh, k = 0.72;
			ctx.beginPath(); ctx.ellipse(x, y0, rx, ry, 0, 0, Math.PI);
			ctx.quadraticCurveTo(x - rx * k * 0.85, y0 - Hh * 0.6, x - rx * 0.78, yt); ctx.lineTo(x + rx * 0.78, yt);
			ctx.quadraticCurveTo(x + rx * k * 0.85, y0 - Hh * 0.6, x + rx, y0); ctx.closePath(); ctx.fill();
			ctx.fillStyle = c(col, 0.2); ctx.beginPath(); ctx.ellipse(x, yt, rx * 0.78, ry * 0.78, 0, 0, Math.PI * 2); ctx.fill();
			ctx.fillStyle = c('#3a3a3a'); ctx.beginPath(); ctx.ellipse(x, yt, rx * 0.68, ry * 0.66, 0, 0, Math.PI * 2); ctx.fill();
			ctx.strokeStyle = c(col, -0.25, 0.5); ctx.lineWidth = 0.6;
			for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.ellipse(x, y0 - Hh * i * 0.06, rx * (1 - i * 0.02), ry, 0, 0, Math.PI); ctx.stroke(); }
			ctx.fillStyle = 'rgba(0,0,0,0.12)'; for (let i = 0; i < 40; i++) ctx.fillRect(x - rx * 0.6 + R() * rx * 1.4, y0 - R() * Hh, 0.6, 2 + R() * 4);
			return [x, yt];
		};
		A.sphere = function (u, v, z, r, col, glowc) {
			const [x, y] = P(u, v, z);
			const rr = r * TW * 0.7071;
			A.track(u - r, v - r, u + r, v + r, z + rr);
			const g = ctx.createRadialGradient(x - rr * 0.35, y - rr * 0.4, rr * 0.1, x, y, rr);
			if (glowc && G.night) { g.addColorStop(0, G.glow('#ffffff')); g.addColorStop(0.4, G.glow(glowc)); g.addColorStop(1, c(col, -0.3)); }
			else { g.addColorStop(0, c(col, 0.6)); g.addColorStop(0.5, c(col, 0)); g.addColorStop(1, c(col, -0.5)); }
			ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2); ctx.fill();
			return [x, y, rr];
		};
		A.dome = function (u, v, z, r, col) {
			const [x, y] = P(u, v, z);
			const rx = r * TW * 0.7071, ry = r * TH * 0.7071;
			const g = ctx.createRadialGradient(x - rx * 0.3, y - rx * 0.6, 1, x, y - rx * 0.2, rx * 1.1);
			g.addColorStop(0, c(col, 0.6)); g.addColorStop(0.6, c(col, 0)); g.addColorStop(1, c(col, -0.4));
			ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI); ctx.ellipse(x, y, rx, rx * 0.85, 0, Math.PI, 0); ctx.fill();
			ctx.strokeStyle = c(col, -0.3, 0.35); ctx.lineWidth = 0.4;
			for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.ellipse(x, y, Math.abs(i) * rx / 3 + 0.1, rx * 0.85, 0, Math.PI, 0); ctx.stroke(); }
		};
		A.ground = function (u0, v0, u1, v1, col, o) {
			o = o || {};
			A.quad(u0, v0, u1, v1, 0, c(col));
			if (o.noise !== false) {
				const n = Math.round((u1 - u0) * (v1 - v0) * (o.n || 18));
				for (let i = 0; i < n; i++) {
					const [x, y] = P(u0 + R() * (u1 - u0), v0 + R() * (v1 - v0), 0);
					ctx.fillStyle = c(col, (R() - 0.5) * 0.25, 0.8);
					ctx.fillRect(x, y, 1.2, 0.7);
				}
			}
		};
		A.shadow = function () { }; // 改為畫面層的投影
		A.tree = function (u, v, s, type, hue) {
			s = s || 1;
			const [x, y] = P(u, v, 0);
			ctx.fillStyle = 'rgba(10,30,10,0.28)';
			ctx.beginPath(); ctx.ellipse(x + 3 * s, y + 0.8, 6.5 * s, 2.8 * s, 0, 0, Math.PI * 2); ctx.fill();
			if (type === 1) { // 松樹
				ctx.fillStyle = c('#5a3d22'); ctx.fillRect(x - 0.8 * s, y - 5 * s, 1.6 * s, 5 * s);
				const base = hue || '#2f6b3a';
				for (let i = 0; i < 4; i++) {
					const yy = y - 3.5 * s - i * 4.2 * s, w = (7.2 - i * 1.5) * s;
					const g = ctx.createLinearGradient(x - w, 0, x + w, 0);
					g.addColorStop(0, c(base, 0.2)); g.addColorStop(0.45, c(base, 0.02)); g.addColorStop(1, c(base, -0.4));
					ctx.fillStyle = g;
					ctx.beginPath(); ctx.moveTo(x - w, yy); ctx.quadraticCurveTo(x - w * 0.3, yy - 3 * s, x, yy - 8.5 * s); ctx.quadraticCurveTo(x + w * 0.3, yy - 3 * s, x + w, yy); ctx.quadraticCurveTo(x, yy + 1.6 * s, x - w, yy); ctx.closePath(); ctx.fill();
				}
				return;
			}
			if (type === 2) { // 棕櫚
				ctx.strokeStyle = c('#8a6a3e'); ctx.lineWidth = 1.4 * s;
				ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 2 * s, y - 8 * s, x + 1 * s, y - 16 * s); ctx.stroke();
				ctx.strokeStyle = c(hue || '#3f8a3a'); ctx.lineWidth = 1.6 * s;
				for (let i = 0; i < 7; i++) {
					const a = i / 7 * Math.PI * 2;
					ctx.beginPath(); ctx.moveTo(x + s, y - 16 * s);
					ctx.quadraticCurveTo(x + s + Math.cos(a) * 5 * s, y - 19 * s, x + s + Math.cos(a) * 8 * s, y - 13 * s + Math.sin(a) * 2 * s); ctx.stroke();
				}
				return;
			}
			ctx.fillStyle = c('#5e4026'); ctx.fillRect(x - 0.9 * s, y - 7 * s, 1.8 * s, 7 * s);
			ctx.strokeStyle = c('#5e4026'); ctx.lineWidth = 0.7 * s;
			ctx.beginPath(); ctx.moveTo(x, y - 6 * s); ctx.lineTo(x - 2.5 * s, y - 9 * s); ctx.moveTo(x, y - 6.5 * s); ctx.lineTo(x + 2.5 * s, y - 9.5 * s); ctx.stroke();
			const base = hue || '#3d8a3e';
			const blobs = [[0, -9, 5.5, -0.25], [-3.8, -9.5, 4, -0.15], [3.8, -9.5, 4, -0.3], [-2, -13, 4.4, 0], [2.2, -12.8, 4, -0.05], [0, -15.5, 3.6, 0.1], [-4, -12, 2.8, 0.05], [4, -12.5, 2.6, -0.1]];
			for (const [bx, by, br, k] of blobs) {
				const g = ctx.createRadialGradient(x + (bx - 1.6) * s, y + (by - 1.8) * s, 0.4, x + bx * s, y + by * s, br * s);
				g.addColorStop(0, c(base, 0.32 + k)); g.addColorStop(0.6, c(base, 0.02 + k)); g.addColorStop(1, c(base, -0.38 + k));
				ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x + bx * s, y + by * s, br * s, 0, Math.PI * 2); ctx.fill();
			}
			for (let i = 0; i < 10; i++) { ctx.fillStyle = c(base, 0.45, 0.6); ctx.fillRect(x + (R() - 0.65) * 8 * s, y - (10 + R() * 7) * s, 0.9 * s, 0.7 * s); }
		};
		A.bush = function (u, v, s, col) {
			const [x, y] = P(u, v, 0);
			ctx.fillStyle = 'rgba(10,30,10,0.22)'; ctx.beginPath(); ctx.ellipse(x + 1.2 * s, y + 0.3, 3.4 * s, 1.6 * s, 0, 0, 7); ctx.fill();
			for (const [dx, dy, r] of [[-1.3, -1.4, 2.2], [1.3, -1.5, 2.1], [0, -2.4, 2.3]]) {
				const g = ctx.createRadialGradient(x + (dx - 0.8) * s, y + (dy - 1) * s, 0.3, x + dx * s, y + dy * s, r * s);
				g.addColorStop(0, c(col || '#4a9a46', 0.3)); g.addColorStop(1, c(col || '#4a9a46', -0.35));
				ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, r * s, 0, 7); ctx.fill();
			}
		};
		A.flowers = function (u0, v0, u1, v1, n) {
			for (let i = 0; i < n; i++) { const [x, y] = P(u0 + R() * (u1 - u0), v0 + R() * (v1 - v0), 0); ctx.fillStyle = c(['#f4e27a', '#ffffff', '#e98bb0', '#e85a5a', '#b07ae8'][(R() * 5) | 0]); ctx.fillRect(x, y - 1, 1, 1); }
		};
		A.car = function (u, v, alongU, col) {
			const L = 0.3, W = 0.14;
			const u0 = alongU ? u - L / 2 : u - W / 2, u1 = alongU ? u + L / 2 : u + W / 2;
			const v0 = alongU ? v - W / 2 : v - L / 2, v1 = alongU ? v + W / 2 : v + L / 2;
			ctx.fillStyle = 'rgba(0,0,0,0.3)'; A.poly([P(u0, v0, 0), P(u1 + 0.03, v0, 0), P(u1 + 0.03, v1 + 0.03, 0), P(u0, v1 + 0.03, 0)]); ctx.fill();
			A.box(u0, v0, u1, v1, 0.6, 2.6, { base: col }, { noAO: true });
			const cu0 = alongU ? u0 + L * 0.25 : u0 + 0.012, cu1 = alongU ? u1 - L * 0.2 : u1 - 0.012;
			const cv0 = alongU ? v0 + 0.012 : v0 + L * 0.25, cv1 = alongU ? v1 - 0.012 : v1 - L * 0.2;
			A.box(cu0, cv0, cu1, cv1, 2.6, 4.4, { base: '#2a3a48', top: c(col, 0.15) }, { noAO: true });
		};
		A.sign = function (u0, v, z, len, h, col, txtc) {
			A.faceL(u0, v, z, () => {
				ctx.fillStyle = G.night ? G.glow(col) : c(col); ctx.fillRect(0, 0, len, h);
				ctx.fillStyle = G.night ? G.glow(txtc || '#ffffff') : c(txtc || '#ffffff');
				const n = Math.max(2, Math.round(len * 8));
				for (let i = 0; i < n; i++) if (R() < 0.8) ctx.fillRect(len * (0.1 + 0.8 * i / n), h * 0.25, len * 0.8 / n * 0.7, h * 0.5);
			});
		};
		return A;
	}

	// ================= 屋頂套件 =================
	function roof(A, u0, v0, u1, v1, z, base, o) {
		o = o || {};
		const R = A.R, ctx = A.ctx;
		const t = Math.min(0.04, (u1 - u0) * 0.08);
		A.quad(u0, v0, u1, v1, z, c(base, 0.12));
		A.quad(u0 + t, v0 + t, u1 - t, v1 - t, z, c(o.deck || '#8a8d90', -0.02));
		A.poly([A.P(u0 + t, v0 + t, z), A.P(u1 - t, v0 + t, z), A.P(u1 - t, v0 + t + 0.03, z), A.P(u0 + t + 0.03, v0 + t + 0.03, z)], 'rgba(0,0,0,0.25)');
		A.poly([A.P(u0 + t, v0 + t, z), A.P(u0 + t + 0.03, v0 + t + 0.03, z), A.P(u0 + t + 0.03, v1 - t, z), A.P(u0 + t, v1 - t, z)], 'rgba(0,0,0,0.18)');
		for (let i = 0; i < (u1 - u0) * (v1 - v0) * 40; i++) { const [x, y] = A.P(u0 + t + R() * (u1 - u0 - 2 * t), v0 + t + R() * (v1 - v0 - 2 * t), z); ctx.fillStyle = c('#6a6d70', (R() - 0.5) * 0.4, 0.6); ctx.fillRect(x, y, 0.8, 0.5); }
		const W = u1 - u0, D = v1 - v0;
		const kit = o.kit || 'std';
		if (kit === 'garden') {
			A.quad(u0 + t + 0.03, v0 + t + 0.03, u1 - t - 0.03, v1 - t - 0.03, z, c('#6aa856'));
			const o0 = A.P(0, 0, 0);
			for (let i = 0; i < 3; i++) { const [x, y] = A.P(u0 + 0.1 + R() * (W - 0.2), v0 + 0.1 + R() * (D - 0.2), z); ctx.save(); ctx.translate(x - o0[0], y - o0[1]); A.bush(0, 0, 0.5); ctx.restore(); }
		} else if (kit === 'solar') {
			for (let i = 0; i < Math.floor((W - 0.08) / 0.16); i++) {
				const uu = u0 + 0.06 + i * 0.16;
				A.poly([A.P(uu, v0 + 0.08, z + 2.5), A.P(uu + 0.12, v0 + 0.08, z + 2.5), A.P(uu + 0.12, v1 - 0.08, z + 0.6), A.P(uu, v1 - 0.08, z + 0.6)], c('#2a4478', 0.05), c('#8aa4d8', 0, 0.6), 0.3);
			}
		}
		if (kit !== 'none') {
			const n = o.n !== undefined ? o.n : 1 + ((R() * 3) | 0);
			for (let i = 0; i < n; i++) {
				const w = Math.min(0.1 + R() * 0.08, W * 0.3), uu = u0 + t + 0.03 + R() * Math.max(0, W - w - 2 * t - 0.06), vv = v0 + t + 0.03 + R() * Math.max(0, D - w - 2 * t - 0.06);
				A.box(uu, vv, uu + w, vv + w * 0.8, z, z + 2.6, { base: '#c4c7ca' }, { noAO: true, tex: 'metal' });
				const [fx, fy] = A.P(uu + w / 2, vv + w * 0.4, z + 2.6);
				ctx.fillStyle = c('#4a4d50'); ctx.beginPath(); ctx.ellipse(fx, fy, w * 12, w * 6, 0, 0, 7); ctx.fill();
				ctx.strokeStyle = c('#888'); ctx.lineWidth = 0.3; ctx.beginPath(); ctx.moveTo(fx - w * 10, fy); ctx.lineTo(fx + w * 10, fy); ctx.moveTo(fx, fy - w * 5); ctx.lineTo(fx, fy + w * 5); ctx.stroke();
			}
			if (o.stair !== false && W > 0.35) A.box(u0 + t + 0.04, v1 - t - 0.2, u0 + t + 0.22, v1 - t - 0.04, z, z + 5, { base }, { noAO: true });
			if (R() < 0.4) for (let i = 0; i < 3; i++) A.cyl(u1 - t - 0.05 - i * 0.05, v0 + t + 0.06, 0.012, z, z + 3, '#9a9da0', { top: c('#444') });
			if (o.tank) {
				const cu = u0 + W * 0.62, cv = v0 + D * 0.3;
				for (const [du, dv] of [[0, 0], [0.07, 0], [0, 0.07], [0.07, 0.07]]) A.cyl(cu + du, cv + dv, 0.008, z, z + 5, '#5a4030', { noTop: true });
				A.cyl(cu + 0.035, cv + 0.035, 0.065, z + 5, z + 12, '#8a6040', { top: c('#5a4a3a') });
				const [x, y] = A.P(cu + 0.035, cv + 0.035, z + 12);
				ctx.fillStyle = c('#4a3a2a'); ctx.beginPath(); ctx.moveTo(x - 4.2, y); ctx.lineTo(x, y - 3); ctx.lineTo(x + 4.2, y); ctx.closePath(); ctx.fill();
			}
		}
		if (o.antenna) {
			const [x, y] = A.P(u0 + W * 0.3, v0 + D * 0.4, z);
			ctx.strokeStyle = c('#b0b4b8'); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - o.antenna); ctx.stroke();
			ctx.lineWidth = 0.4; ctx.beginPath(); ctx.moveTo(x - 2, y - o.antenna * 0.6); ctx.lineTo(x + 2, y - o.antenna * 0.6); ctx.stroke();
			ctx.fillStyle = G.glow('#ff3030'); ctx.beginPath(); ctx.arc(x, y - o.antenna, 1, 0, 7); ctx.fill();
		}
		if (o.heli) {
			const [x, y] = A.P(u0 + W / 2, v0 + D / 2, z + 0.5);
			ctx.fillStyle = c('#4a4d52'); ctx.beginPath(); ctx.ellipse(x, y, W * 15, W * 7.5, 0, 0, 7); ctx.fill();
			ctx.strokeStyle = c('#f0c020'); ctx.lineWidth = 0.6; ctx.beginPath(); ctx.ellipse(x, y, W * 12, W * 6, 0, 0, 7); ctx.stroke();
			ctx.fillStyle = c('#ffffff'); ctx.font = 'bold 5px sans-serif'; ctx.textAlign = 'center'; ctx.save(); ctx.translate(x, y + 1.6); ctx.scale(1, 0.55); ctx.fillText('H', 0, 0); ctx.restore();
		}
	}
	G.roofKit = roof;

	// ================= 地面 =================
	G.drawGrass = function (v) {
		return G.sprite('g' + v, 1, 1, 2, (ctx, A) => {
			const base = ['#7ab257', '#76ad54', '#7fb75b', '#73a852'][v & 3];
			A.quad(0, 0, 1, 1, 0, c(base));
			const R = A.R;
			for (let i = 0; i < 90; i++) {
				const [x, y] = A.P(R(), R(), 0);
				ctx.fillStyle = c(base, (R() - 0.5) * 0.3, 0.7);
				ctx.fillRect(x - 0.3, y - 1.4, 0.6, 1.4);
			}
			for (let i = 0; i < 3; i++) {
				const [x, y] = A.P(0.15 + R() * 0.7, 0.15 + R() * 0.7, 0);
				ctx.fillStyle = c(base, -0.12, 0.4); ctx.beginPath(); ctx.ellipse(x, y, 2.5 + R() * 3, 1.2 + R(), 0, 0, 7); ctx.fill();
			}
			if (v === 2) A.flowers(0.1, 0.1, 0.9, 0.9, 5);
		}, v + 1);
	};
	G.drawSand = function (v) {
		return G.sprite('sa' + v, 1, 1, 2, (ctx, A) => { A.ground(0, 0, 1, 1, '#dcc896', { n: 50 }); }, v + 50);
	};
	// 水面下沉，岸邊有土坡與浪花；mask：1 +u 2 +v 4 -u 8 -v 為陸地
	const WD = 5;
	G.WD = WD;
	G.drawWater = function (frame, mask) {
		mask = mask || 0;
		return G.sprite('w' + frame + '_' + mask, 1, 1, 2, (ctx, A) => {
			const P = A.P;
			const wc = '#3b7fb2';
			const g = ctx.createLinearGradient(...P(0, 0, -WD), ...P(1, 1, -WD));
			g.addColorStop(0, c('#3d82b5')); g.addColorStop(1, c('#3479ad'));
			A.poly([P(0, 0, 0), P(1, 0, 0), P(1, 0, -WD), P(1, 1, -WD), P(0, 1, -WD), P(0, 0, -WD)], g);
			if (mask) {
				const sh = c('#7cc0d0', 0, 0.4);
				if (mask & 8) A.poly([P(0, 0, -WD), P(1, 0, -WD), P(1, 0.28, -WD), P(0, 0.28, -WD)], sh);
				if (mask & 4) A.poly([P(0, 0, -WD), P(0.28, 0, -WD), P(0.28, 1, -WD), P(0, 1, -WD)], sh);
				if (mask & 1) A.poly([P(0.72, 0, -WD), P(1, 0, -WD), P(1, 1, -WD), P(0.72, 1, -WD)], sh);
				if (mask & 2) A.poly([P(0, 0.72, -WD), P(1, 0.72, -WD), P(1, 1, -WD), P(0, 1, -WD)], sh);
			}
			const R = G.rng(77 + mask);
			for (let i = 0; i < 8; i++) {
				const u = R(), v = R(), ph = R() * Math.PI * 2;
				const a = Math.sin(ph + frame * Math.PI / 2) * 0.5 + 0.5;
				const [x, y] = P(u, v, -WD);
				ctx.strokeStyle = G.night ? G.glow('#6f9cc8', a * 0.3) : `rgba(225,242,255,${0.12 + a * 0.35})`;
				ctx.lineWidth = 0.6;
				ctx.beginPath(); ctx.moveTo(x - 4, y); ctx.quadraticCurveTo(x, y - 1.1, x + 4, y); ctx.stroke();
			}
			void wc;
			const bank = (a, b) => {
				const gg = ctx.createLinearGradient(0, Math.min(a[1], b[1]), 0, Math.max(a[1], b[1]) + WD);
				gg.addColorStop(0, c('#a08058')); gg.addColorStop(1, c('#6a5034'));
				A.poly([a, b, [b[0], b[1] + WD], [a[0], a[1] + WD]], gg);
				ctx.fillStyle = c('#4a3a28', 0, 0.5); for (let i = 0; i < 6; i++) { const t = R(); ctx.fillRect(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + 1 + R() * (WD - 2), 1.3, 0.8); }
			};
			if (mask & 8) bank(P(0, 0, 0), P(1, 0, 0));
			if (mask & 4) bank(P(0, 0, 0), P(0, 1, 0));
			const foamA = 0.45 + 0.35 * Math.sin(frame * Math.PI / 2);
			ctx.strokeStyle = G.night ? `rgba(160,190,220,${foamA * 0.5})` : `rgba(255,255,255,${foamA})`; ctx.lineWidth = 1;
			const fl = (a, b) => { ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); };
			if (mask & 8) fl(P(0.02, 0.05, -WD), P(0.98, 0.05, -WD));
			if (mask & 4) fl(P(0.05, 0.02, -WD), P(0.05, 0.98, -WD));
			if (mask & 1) fl(P(0.97, 0.02, -WD), P(0.97, 0.98, -WD));
			if (mask & 2) fl(P(0.02, 0.97, -WD), P(0.98, 0.97, -WD));
		}, 3);
	};
	// 道路
	G.drawRoad = function (mask, style, bridge) {
		return G.sprite('r' + mask + '_' + style + (bridge ? 'b' : ''), 1, 1, bridge ? 10 : 3, (ctx, A) => {
			const P = A.P, R = A.R;
			if (bridge) {
				A.poly([P(0, 0, 0), P(1, 0, 0), P(1, 0, -WD), P(1, 1, -WD), P(0, 1, -WD), P(0, 0, -WD)], c('#3b7fb2'));
				ctx.save(); ctx.translate(0, WD); A.box(0.4, 0.4, 0.6, 0.6, 0, 9, { base: '#a8a8a0' }, { noAO: true, tex: 'concrete' }); ctx.restore();
				A.meta.h = 0;
				ctx.translate(0, -4);
				if (mask & 5) A.poly([P(0, 1, 0), P(1, 1, 0), P(1, 1, -3), P(0, 1, -3)], c('#9a9a92'));
				if (mask & 10) A.poly([P(1, 0, 0), P(1, 1, 0), P(1, 1, -3), P(1, 0, -3)], c('#7a7a72'));
			}
			const sidec = style >= 2 ? '#d4d9de' : '#c2bdb2';
			A.quad(0, 0, 1, 1, 0, c(sidec));
			const tl = c(sidec, -0.12, 0.6);
			for (let k = 0.08; k < 1; k += 0.08) { A.line(P(k, 0, 0), P(k, 0.16, 0), tl, 0.3); A.line(P(0, k, 0), P(0.16, k, 0), tl, 0.3); A.line(P(k, 0.84, 0), P(k, 1, 0), tl, 0.3); A.line(P(0.84, k, 0), P(1, k, 0), tl, 0.3); }
			const asph = style >= 3 ? '#2a2d38' : style >= 2 ? '#464b53' : '#505357';
			const a = 0.16, b = 0.84;
			const areas = [[a, a, b, b]];
			if (mask & 1) areas.push([b, a, 1, b]); if (mask & 2) areas.push([a, b, b, 1]); if (mask & 4) areas.push([0, a, a, b]); if (mask & 8) areas.push([a, 0, b, a]);
			for (const [u0, v0, u1, v1] of areas) A.quad(u0 - 0.018, v0 - 0.018, u1 + 0.018, v1 + 0.018, 0, c('#ebe7df'));
			for (const [u0, v0, u1, v1] of areas) A.quad(u0, v0, u1, v1, 0, c(asph));
			for (let i = 0; i < 70; i++) { const [x, y] = P(a + R() * (b - a), a + R() * (b - a), 0); ctx.fillStyle = c(asph, (R() - 0.5) * 0.35, 0.7); ctx.fillRect(x, y, 1, 0.6); }
			if (R() < 0.4) { const [x, y] = P(0.3 + R() * 0.4, 0.3 + R() * 0.4, 0); ctx.fillStyle = c(asph, -0.12, 0.6); ctx.beginPath(); ctx.ellipse(x, y, 4, 1.8, 0, 0, 7); ctx.fill(); }
			const tire = c(asph, -0.1, 0.35);
			if (mask === 5) { A.quad(0, 0.3, 1, 0.34, 0, tire); A.quad(0, 0.66, 1, 0.7, 0, tire); }
			if (mask === 10) { A.quad(0.3, 0, 0.34, 1, 0, tire); A.quad(0.66, 0, 0.7, 1, 0, tire); }
			const n = [1, 2, 4, 8].filter(m => mask & m).length;
			const line = style >= 3 ? G.glow('#38e8ff', G.night ? 1 : 0.9) : style >= 2 ? c('#ffffff', 0, 0.9) : c('#f2cf45', 0, 0.95);
			if (n <= 2) {
				ctx.strokeStyle = line; ctx.lineWidth = style >= 3 ? 0.9 : 0.65;
				ctx.setLineDash(style >= 3 ? [] : [2.6, 2.2]);
				ctx.beginPath();
				const m = 0.5;
				if (mask & 1) { const p = P(m, m), q = P(1, m); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); }
				if (mask & 4) { const p = P(m, m), q = P(0, m); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); }
				if (mask & 2) { const p = P(m, m), q = P(m, 1); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); }
				if (mask & 8) { const p = P(m, m), q = P(m, 0); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); }
				ctx.stroke(); ctx.setLineDash([]);
				const wl = c('#ffffff', 0, 0.5);
				if (mask === 5) { A.line(P(0, a + 0.04), P(1, a + 0.04), wl, 0.35); A.line(P(0, b - 0.04), P(1, b - 0.04), wl, 0.35); }
				if (mask === 10) { A.line(P(a + 0.04, 0), P(a + 0.04, 1), wl, 0.35); A.line(P(b - 0.04, 0), P(b - 0.04, 1), wl, 0.35); }
			}
			if (n >= 3) {
				const zc = c('#f4f4f0', 0, 0.9);
				const zebra = fn => { for (let i = 0; i < 6; i++) fn(a + 0.03 + i * 0.11); };
				if (mask & 1) zebra(t => A.quad(b + 0.02, t, b + 0.13, t + 0.06, 0, zc));
				if (mask & 2) zebra(t => A.quad(t, b + 0.02, t + 0.06, b + 0.13, 0, zc));
				if (mask & 4) zebra(t => A.quad(a - 0.13, t, a - 0.02, t + 0.06, 0, zc));
				if (mask & 8) zebra(t => A.quad(t, a - 0.13, t + 0.06, a - 0.02, 0, zc));
				const [x, y] = P(0.5, 0.5, 0); ctx.fillStyle = c('#3a3c40'); ctx.beginPath(); ctx.ellipse(x, y, 2.4, 1.2, 0, 0, 7); ctx.fill();
				ctx.strokeStyle = c('#6a6c70'); ctx.lineWidth = 0.3; ctx.stroke();
			}
			if (mask === 0) { ctx.fillStyle = c('#f2d04a', 0, 0.8); const p = P(0.5, 0.5); ctx.beginPath(); ctx.ellipse(p[0], p[1], 3, 1.5, 0, 0, 7); ctx.fill(); }
			if ((mask === 5 || mask === 10) && R() < 0.6) { const [x, y] = mask === 5 ? P(0.5, b - 0.03) : P(b - 0.03, 0.5); ctx.fillStyle = c('#2a2c30'); ctx.fillRect(x - 1.5, y - 0.4, 3, 0.8); }
			if (bridge) {
				const rail = (p, q) => { A.line([p[0], p[1] - 3], [q[0], q[1] - 3], c('#d8d8d0'), 0.7); for (let t = 0; t <= 1.001; t += 0.25) { const x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t; A.line([x, y], [x, y - 3], c('#b8b8b0'), 0.5); } };
				if (mask & 5) { rail(P(0, 0.06), P(1, 0.06)); rail(P(0, 0.94), P(1, 0.94)); }
				if (mask & 10) { rail(P(0.06, 0), P(0.06, 1)); rail(P(0.94, 0), P(0.94, 1)); }
			}
		}, mask + 100);
	};
	// 路燈與行道樹（物件層繪製）
	G.drawStreet = function (mask, kind, style) {
		return G.sprite('st' + mask + '_' + kind + '_' + style, 1, 1, 36, (ctx, A) => {
			const P = A.P;
			if (kind === 0) {
				const [x, y] = mask === 5 ? P(0.5, 0.08) : P(0.08, 0.5);
				ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(x + 3, y + 0.5, 4, 1, 0, 0, 7); ctx.fill();
				ctx.strokeStyle = c(style >= 2 ? '#e0e4e8' : '#4c535a'); ctx.lineWidth = 0.9;
				ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 15); ctx.quadraticCurveTo(x, y - 17, x + 3.5, y - 16.5); ctx.stroke();
				ctx.fillStyle = G.night ? G.glow('#fff2c0') : c('#e8e8e0'); ctx.beginPath(); ctx.ellipse(x + 3.6, y - 16.2, 1.6, 0.8, 0, 0, 7); ctx.fill();
			} else {
				const pts = mask === 5 ? [[0.25, 0.92], [0.75, 0.92]] : [[0.92, 0.25], [0.92, 0.75]];
				for (const [u, v] of pts) {
					const [x, y] = P(u, v, 0);
					ctx.fillStyle = c('#7a6a52'); ctx.beginPath(); ctx.ellipse(x, y, 2.4, 1.2, 0, 0, 7); ctx.fill();
					A.tree(u, v, 0.6, 0, style >= 2 ? '#4aa04a' : '#3d8a3e');
				}
			}
		}, mask * 3 + kind + 400);
	};
	G.drawLot = function (kind) {
		return G.sprite('lot' + kind, 1, 1, 12, (ctx, A) => {
			A.ground(0, 0, 1, 1, '#8fb468', { n: 30 });
			const col = G.ZONE_COLORS[kind];
			A.quad(0.06, 0.06, 0.94, 0.94, 0, c(col, 0.1, 0.25));
			ctx.setLineDash([3, 2]);
			A.poly([A.P(0.06, 0.06), A.P(0.94, 0.06), A.P(0.94, 0.94), A.P(0.06, 0.94)], null, c(col, -0.1, 0.9), 0.8);
			ctx.setLineDash([]);
			const [x, y] = A.P(0.8, 0.8, 0);
			ctx.strokeStyle = c('#6a5a4a'); ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 6); ctx.stroke();
			ctx.fillStyle = c(col); ctx.fillRect(x - 2.5, y - 9, 5, 3.5);
		}, kind);
	};
	G.drawTrees = function (n, v) {
		return G.sprite('t' + n + '_' + v, 1, 1, 34, (ctx, A) => {
			const R = A.R;
			const pts = [];
			for (let i = 0; i < n * 2 + 1; i++) pts.push([0.12 + R() * 0.76, 0.12 + R() * 0.76]);
			pts.sort((a, b) => (a[0] + a[1]) - (b[0] + b[1]));
			const hues = ['#3d8a3e', '#367d3a', '#4a9443', '#2f6b3a', '#5a9a3a'];
			for (let i = 0; i < 4; i++) A.bush(0.1 + R() * 0.8, 0.1 + R() * 0.8, 0.5, '#4a8a3e');
			for (const [u, v2] of pts) A.tree(u, v2, 0.6 + R() * 0.45, R() < 0.4 ? 1 : 0, hues[(R() * 5) | 0]);
		}, n * 10 + v + 200);
	};

	// ================= 分區建築 =================
	const PAL = {
		brick: ['#a8553f', '#b8654a', '#9a4a3a', '#c07a55', '#8f5a48', '#a86a4a'],
		plaster: ['#ece2cc', '#f1e7d4', '#e0d0b0', '#f4ede2', '#e8d6bc', '#d8e0d8', '#e8dcd0'],
		roof: ['#8a3a2e', '#5d4a44', '#3f5560', '#7a4a2a', '#6a6a72', '#4a5a4a'],
		modern: ['#d4d6d8', '#bfc6cc', '#dcd8d0', '#aab4be', '#e6e6e2', '#c8c0b4'],
		stone: ['#cfc2a6', '#bfb090', '#d8ccb0', '#b8a888', '#c8bca0'],
		glass: ['#5d8fb8', '#4f86a8', '#6aa0b8', '#4a7898', '#7aa8c8', '#3f6f8f', '#5a8a9a', '#6a8ab0'],
		future: ['#eef2f5', '#e4ecef', '#f5f5f0', '#dde6ea'],
		accent: ['#38e8ff', '#7cf0b0', '#ff7ad9', '#ffcf5a', '#8fa8ff'],
		dark: ['#2a2f45', '#2f2a40', '#23303a', '#352a3a'],
		shop: ['#d9534f', '#2f8fd8', '#3fae5a', '#f0a830', '#9b59b6', '#e07a3a', '#1abc9c'],
		car: ['#c0392b', '#2c3e50', '#ecf0f1', '#2980b9', '#7f8c8d', '#f1c40f', '#16a085'],
	};
	const pick = (arr, R) => arr[(R() * arr.length) | 0];
	G.ZONE_H = [0, 20, 34, 58, 96, 150];

	G.drawZone = function (kind, lvl, style, v) {
		const key = `z${kind}_${lvl}_${style}_${v}`;
		const hgt = G.ZONE_H[lvl] * (style >= 2 ? 1.25 : 1.2) + 60;
		return G.sprite(key, 1, 1, hgt, (ctx, A) => {
			if (kind === 2) (G.drawRes || resBuilding)(A, lvl, style, v);
			else if (kind === 3) comBuilding(A, lvl, style, v);
			else indBuilding(A, lvl, style, v);
		}, kind * 1000 + lvl * 100 + style * 10 + v);
	};
	G.drawZoneBig = function (kind, lvl, style, v) {
		const key = `Z${kind}_${lvl}_${style}_${v}`;
		const hgt = G.ZONE_H[lvl] * 2.2 + 110;
		return G.sprite(key, 2, 2, hgt, (ctx, A) => bigBuilding(A, kind, lvl, style, v), kind * 2000 + lvl * 100 + style * 10 + v + 7);
	};

	function lawn(A, u0, v0, u1, v1) {
		A.quad(u0, v0, u1, v1, 0, c('#7fb35a'));
		for (let i = 0; i < (u1 - u0) * (v1 - v0) * 60; i++) { const [x, y] = A.P(u0 + A.R() * (u1 - u0), v0 + A.R() * (v1 - v0), 0); A.ctx.fillStyle = c('#7fb35a', (A.R() - 0.5) * 0.3, 0.7); A.ctx.fillRect(x, y - 1, 0.6, 1); }
	}
	function pave(A, col, w, h) {
		w = w || 1; h = h || 1;
		A.ground(0, 0, w, h, col || '#c4bfb4', { n: 25 * w * h });
		const lc = c(col || '#c4bfb4', -0.1, 0.5);
		for (let k = 0.125; k < w; k += 0.125) A.line(A.P(k, 0), A.P(k, h), lc, 0.25);
		for (let k = 0.125; k < h; k += 0.125) A.line(A.P(0, k), A.P(w, k), lc, 0.25);
	}

	// 屋頂：山牆
	function gableRoof(A, u0, v0, u1, v1, z, rh, col, alongU, gableWall) {
		const ctx = A.ctx, P = A.P;
		const o = 0.05;
		const U0 = u0 - o, V0 = v0 - o, U1 = u1 + o, V1 = v1 + o;
		const tiles = (pts, n, dirA, dirB) => {
			ctx.save(); A.poly(pts); ctx.clip();
			for (let i = 1; i < n; i++) { const t = i / n; A.line(dirA(t), dirB(t), c(col, -0.35, 0.45), 0.35); }
			ctx.restore();
		};
		A.track(u0, v0, u1, v1, z + rh);
		if (alongU) {
			const vm = (V0 + V1) / 2;
			const back = [P(U0, V0, z - 1), P(U1, V0, z - 1), P(U1, vm, z + rh), P(U0, vm, z + rh)];
			const front = [P(U0, vm, z + rh), P(U1, vm, z + rh), P(U1, V1, z - 1), P(U0, V1, z - 1)];
			A.poly(back, c(col, -0.12));
			const g = ctx.createLinearGradient(0, front[0][1], 0, front[2][1]); g.addColorStop(0, c(col, 0.15)); g.addColorStop(1, c(col, -0.05));
			A.poly(front, g);
			tiles(front, 7, t => P(U0, vm + (V1 - vm) * t, z + rh - (rh + 1) * t), t => P(U1, vm + (V1 - vm) * t, z + rh - (rh + 1) * t));
			tiles(front, 14, t => P(U0 + (U1 - U0) * t, vm, z + rh), t => P(U0 + (U1 - U0) * t, V1, z - 1));
			A.poly([P(u1, v0, z), P(u1, v1, z), P(u1, vm, z + rh - 0.5)], c(gableWall || '#e9dfcc', -0.28));
			A.line(P(U0, vm, z + rh), P(U1, vm, z + rh), c(col, 0.35), 0.9);
			A.line(P(U0, V1, z - 1), P(U1, V1, z - 1), c(col, -0.45), 0.6);
		} else {
			const um = (U0 + U1) / 2;
			const left = [P(U0, V0, z - 1), P(U0, V1, z - 1), P(um, V1, z + rh), P(um, V0, z + rh)];
			const right = [P(um, V0, z + rh), P(um, V1, z + rh), P(U1, V1, z - 1), P(U1, V0, z - 1)];
			A.poly(left, c(col, 0.04));
			A.poly(right, c(col, -0.28));
			tiles(left, 7, t => P(um - (um - U0) * t, V0, z + rh - (rh + 1) * t), t => P(um - (um - U0) * t, V1, z + rh - (rh + 1) * t));
			tiles(right, 7, t => P(um + (U1 - um) * t, V0, z + rh - (rh + 1) * t), t => P(um + (U1 - um) * t, V1, z + rh - (rh + 1) * t));
			A.poly([P(u0, v1, z), P(u1, v1, z), P(um, v1, z + rh - 0.5)], c(gableWall || '#e9dfcc', -0.04));
			A.line(P(um, V0, z + rh), P(um, V1, z + rh), c(col, 0.35), 0.9);
		}
	}
	// 屋頂：四坡
	function hipRoof(A, u0, v0, u1, v1, z, rh, col) {
		const P = A.P, o = 0.05;
		A.track(u0, v0, u1, v1, z + rh);
		u0 -= o; v0 -= o; u1 += o; v1 += o;
		const inset = Math.min(u1 - u0, v1 - v0) * 0.42;
		const a = P(u0 + inset, v0 + inset, z + rh), b = P(u1 - inset, v0 + inset, z + rh), cc = P(u1 - inset, v1 - inset, z + rh), d = P(u0 + inset, v1 - inset, z + rh);
		A.poly([P(u0, v0, z), P(u1, v0, z), b, a], c(col, -0.1));
		A.poly([P(u0, v0, z), a, d, P(u0, v1, z)], c(col, 0.02));
		A.poly([P(u0, v1, z), d, cc, P(u1, v1, z)], c(col, 0.12));
		A.poly([P(u1, v0, z), P(u1, v1, z), cc, b], c(col, -0.3));
		A.line(a, b, c(col, 0.3), 0.6); A.line(d, cc, c(col, 0.3), 0.6); A.line(P(u0, v1, z), d, c(col, 0.3), 0.5); A.line(P(u1, v1, z), cc, c(col, 0.2), 0.5);
		A.line(P(u0, v1, z), P(u1, v1, z), c(col, -0.45), 0.6);
	}
	function door(A, u, v, z, w, h, col, faceL) {
		const fn = () => {
			const ctx = A.ctx;
			ctx.fillStyle = c('#f2eee4'); ctx.fillRect(-0.01, 0, w + 0.02, h + 0.8);
			ctx.fillStyle = c(col || '#5a3a2a', A.side === 'R' ? -0.3 : 0); ctx.fillRect(0, 0, w, h);
			ctx.fillStyle = G.night ? G.glow('#ffd88a', 0.8) : c('#c8dce8', 0, 0.7); ctx.fillRect(w * 0.2, h * 0.6, w * 0.6, h * 0.25);
			ctx.fillStyle = c('#d4b040'); ctx.fillRect(w * 0.78, h * 0.42, 0.01, 0.6);
		};
		if (faceL) A.faceL(u, v, z, fn); else A.faceR(u, v, z, fn);
	}
	function futureCrown(A, u0, v0, u1, v1, z, style, R) {
		const ctx = A.ctx;
		const cu = (u0 + u1) / 2, cv = (v0 + v1) / 2;
		const acc = pick(PAL.accent, R);
		if (style === 2) {
			const w = (u1 - u0) * 0.3;
			A.box(cu - w, cv - w, cu + w * 0.6, cv + w * 0.6, z, z + 5, { base: '#f4f6f6' }, { noAO: true, wl: (L) => { ctx.fillStyle = G.glow(acc, G.night ? 1 : 0.7); ctx.fillRect(0, 3, L, 0.8); } });
			A.bush(u0 + 0.06, v1 - 0.06, 0.45); A.bush(u1 - 0.06, v0 + 0.08, 0.4);
			A.cyl(cu + w * 0.9, cv - w * 0.5, 0.02, z, z + 14, '#c8d0d8', { noTop: true });
			const [x, y] = A.P(cu + w * 0.9, cv - w * 0.5, z + 15);
			ctx.fillStyle = G.glow(acc, G.night ? 1 : 0.9); ctx.beginPath(); ctx.arc(x, y, 1.1, 0, 7); ctx.fill();
		} else {
			const [x, y] = A.P(cu, cv, z + 10);
			const rx = (u1 - u0) * TW * 0.55, ry = rx * 0.5;
			ctx.strokeStyle = G.glow(acc, G.night ? 1 : 0.85); ctx.lineWidth = 1.6;
			ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
			ctx.strokeStyle = G.glow('#ffffff', 0.5); ctx.lineWidth = 0.5;
			ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, Math.PI, Math.PI * 2); ctx.stroke();
			A.cyl(cu, cv, 0.04, z, z + 26, '#9aa4c0');
			ctx.fillStyle = G.glow('#ff4060'); const [tx, ty] = A.P(cu, cv, z + 27); ctx.beginPath(); ctx.arc(tx, ty, 1.2, 0, 7); ctx.fill();
		}
	}
	function glowBands(A, u0, v0, u1, v1, z0, z1, step, col) {
		for (let z = z0 + step; z < z1 - 2; z += step) {
			A.faceL(u0, v1, z, () => { A.ctx.fillStyle = G.glow(col, G.night ? 0.95 : 0.55); A.ctx.fillRect(0, 0, u1 - u0, 1); });
			A.faceR(u1, v0, z, () => { A.ctx.fillStyle = G.glow(col, G.night ? 0.8 : 0.4); A.ctx.fillRect(0, 0, v1 - v0, 1); });
		}
	}
	function cornice(A, u0, v0, u1, v1, z, col) {
		A.box(u0 - 0.025, v0 - 0.025, u1 + 0.025, v1 + 0.025, z - 2, z, { base: col }, { noAO: true, noTop: true });
	}
	function lobby(A, L, H) {
		const ctx = A.ctx;
		ctx.fillStyle = c('#2a3038', A.side === 'R' ? -0.2 : 0); ctx.fillRect(0, 0, L, H);
		const g = ctx.createLinearGradient(0, 0, 0, H);
		if (G.night) { g.addColorStop(0, G.glow('#ffe6b0')); g.addColorStop(1, G.glow('#fff4dc')); }
		else { g.addColorStop(0, c('#4a6478', A.side === 'R' ? -0.2 : 0)); g.addColorStop(1, c('#a8c8dc', A.side === 'R' ? -0.2 : 0)); }
		ctx.fillStyle = g; ctx.fillRect(0.05, 0.5, L - 0.1, H - 2);
		ctx.fillStyle = c('#d8dce0', 0, 0.8); for (let x = 0.05; x < L; x += 0.14) ctx.fillRect(x, 0.5, 0.01, H - 2);
		ctx.fillStyle = c('#e8eaec'); ctx.fillRect(0, H - 1.5, L, 1.5);
	}
	// 通用塔樓
	function tower(A, sp) {
		const R = A.R;
		let { u0, v0, u1, v1 } = sp;
		const segs = sp.segs || [{ h: sp.h }];
		let z = 0;
		if (sp.podium) {
			const ph = sp.podium.h || 10;
			const pc = sp.podium.wall || '#3a3f46';
			const out = sp.podium.out || 0;
			const s1 = sp.podium.sign || pick(PAL.shop, R), s2 = sp.podium.sign2 || pick(PAL.shop, R);
			A.box(u0 - out, v0 - out, u1 + out, v1 + out, 0, ph, { base: pc }, {
				wl: (L, H) => sp.podium.type === 'lobby' ? lobby(A, L, H) : A.storefront(L, H, { sign: s1, wall: pc }),
				wr: (L, H) => sp.podium.type === 'lobby' ? lobby(A, L, H) : A.storefront(L, H, { sign: s2, wall: pc }),
			});
			if (out) roof(A, u0 - out, v0 - out, u1 + out, v1 + out, ph, pc, { kit: sp.podium.garden ? 'garden' : 'none', stair: false });
			z = ph;
		}
		for (let s = 0; s < segs.length; s++) {
			const sg = segs[s];
			const ins = sg.inset || 0;
			u0 += ins; v0 += ins; u1 -= ins; v1 -= ins;
			const facade = sg.facade || sp.facade;
			A.box(u0, v0, u1, v1, z, z + sg.h, { base: sp.wall }, { tex: sp.tex, wl: facade, wr: facade, noAO: z > 0 });
			z += sg.h;
			if (sp.cornice) cornice(A, u0, v0, u1, v1, z, sp.cornice);
			if (s < segs.length - 1) roof(A, u0, v0, u1, v1, z, sp.wall, { kit: R() < 0.5 ? 'none' : 'std', n: 1, stair: false });
		}
		roof(A, u0, v0, u1, v1, z, sp.wall, sp.roof || {});
		return { u0, v0, u1, v1, z };
	}

	// ---- 住宅 ----
	function resBuilding(A, lvl, style, v) {
		const R = A.R, ctx = A.ctx;
		if (lvl <= 2 && style <= 1) return house(A, lvl, style, v);
		if (style >= 2) return futureTower(A, 2, lvl, style, R, v);
		lawn(A, 0, 0, 1, 1);
		A.quad(0.0, 0.84, 1, 1, 0, c('#cfc9bc'));
		const h = G.ZONE_H[lvl] * (0.85 + R() * 0.3);
		const inset = lvl >= 5 ? 0.17 : 0.11;
		const u0 = inset, v0 = inset, u1 = 1 - inset, v1 = 0.82;
		if (style === 0) {
			const wall = pick(PAL.brick.concat(PAL.stone), R);
			const tex = PAL.stone.includes(wall) ? 'stone' : 'brick';
			const fac = cpt => (L, H) => A.windows(L, H, { fh: 9, cpt, wf: 0.42, hf: 0.6, glass: '#7ea6c4', frame: '#f0ead8', lintel: tex === 'brick' ? '#e8dcc0' : null, lit: 0.55, top: 5 });
			if (lvl === 5) tower(A, { u0, v0, u1, v1, wall, tex, cornice: '#e8dcc0', segs: [{ h: h * 0.6, facade: fac(4) }, { h: h * 0.25, inset: 0.07, facade: fac(3) }, { h: h * 0.15, inset: 0.07, facade: fac(2) }], roof: { tank: true, antenna: 18 } });
			else {
				const shop = lvl >= 4 && R() < 0.6;
				const t = tower(A, { u0, v0, u1, v1, wall, tex, cornice: '#e8dcc0', podium: shop ? { h: 9, wall: '#4a3a30' } : null, segs: [{ h: shop ? h - 9 : h, facade: fac(lvl >= 4 ? 4 : 3) }], roof: { tank: R() < 0.7 } });
				A.faceR(t.u1, t.v0, 0, () => { ctx.fillStyle = 'rgba(30,30,30,0.85)'; for (let z = 10; z < h - 4; z += 9) { ctx.fillRect(0.2, z - 0.5, 0.25, 0.7); ctx.fillRect(0.2, z, 0.008, 3); ctx.fillRect(0.45, z, 0.008, 3); } ctx.fillRect(0.32, 5, 0.008, h - 9); });
			}
			A.awning(0.38, 0.56, v1, 8, 0.06, '#2a4a3a');
			door(A, 0.43, v1, 0, 0.08, 6, '#3a2a20', true);
		} else {
			const wall = pick(PAL.modern, R);
			const glass = pick(PAL.glass, R);
			const typ = R();
			const fac = typ < 0.45 ? (L, H) => { A.windows(L, H, { fh: 8, cpt: 4, wf: 0.75, hf: 0.62, glass, frame: '#555b62', sill: false, lit: 0.6, top: 4 }); A.balconies(L, H, { fh: 8, n: 2 }); }
				: typ < 0.75 ? (L, H) => A.ribbon(L, H, { fh: 8, glass })
					: (L, H) => A.windows(L, H, { fh: 8, cpt: 3, wf: 0.6, hf: 0.65, glass, frame: '#e8eaec', lit: 0.6, top: 4, floorLine: '#ffffff' });
			const segs = lvl >= 5 ? [{ h: h * 0.7, facade: fac }, { h: h * 0.3, inset: 0.06, facade: fac }] : [{ h: h - 9, facade: fac }];
			tower(A, { u0, v0, u1, v1, wall, tex: 'concrete', podium: { h: 9, type: R() < 0.5 ? 'lobby' : 'shop' }, segs, roof: { kit: R() < 0.3 ? 'solar' : 'std', antenna: lvl >= 5 ? 14 : 0 } });
		}
		A.bush(0.05, 0.92, 0.55); A.tree(0.94, 0.94, 0.55);
	}
	function house(A, lvl, style, v) {
		const R = A.R, ctx = A.ctx;
		lawn(A, 0, 0, 1, 1);
		A.flowers(0.05, 0.05, 0.95, 0.95, 10);
		const wall = style === 0 ? pick(PAL.plaster.concat(['#b8654a', '#9aaa98', '#c8b090']), R) : pick(PAL.modern, R);
		const roofc = pick(PAL.roof, R);
		const h = lvl === 1 ? 11 : 19;
		const u0 = 0.14, u1 = lvl === 1 ? 0.6 : 0.64, v0 = 0.12, v1 = lvl === 1 ? 0.66 : 0.7;
		A.quad(0.66, 0.5, 0.86, 1, 0, c('#b8b2a5'));
		A.quad(0.3, v1, 0.4, 1, 0, c('#d8cfbc'));
		for (let k = v1 + 0.04; k < 1; k += 0.08) A.quad(0.3, k, 0.4, k + 0.05, 0, c('#c8bfac'));
		if (style === 1 && R() < 0.6) {
			A.quad(0.08, 0.76, 0.27, 0.96, 0, c('#e8e4dc'));
			const g = ctx.createLinearGradient(...A.P(0.1, 0.78), ...A.P(0.25, 0.94)); g.addColorStop(0, c('#5ad0e8')); g.addColorStop(1, c('#2aa0c8'));
			A.quad(0.1, 0.78, 0.25, 0.94, 0, g);
		}
		const tex = wall === '#b8654a' ? 'brick' : style === 0 && R() < 0.4 ? 'wood' : null;
		const shut = style === 0 && R() < 0.5 ? pick(['#2a4a3a', '#3a4a6a', '#6a2a2a', '#ffffff'], R) : null;
		A.box(u0, v0, u1, v1, 0, h, { base: wall }, {
			tex,
			wl: (L, H) => A.windows(L, H, { fh: 8.5, cpt: 3.2, wf: 0.45, hf: 0.52, z0: 2.8, glass: '#a0c4dc', frame: '#ffffff', shutters: shut, lit: 0.7, top: 2 }),
			wr: (L, H) => A.windows(L, H, { fh: 8.5, cpt: 2.6, wf: 0.4, hf: 0.52, z0: 2.8, glass: '#a0c4dc', frame: '#ffffff', shutters: shut, lit: 0.6, top: 2 }),
		});
		door(A, 0.3, v1, 0, 0.09, 6, pick(['#6a3f2a', '#2a4a6a', '#8a2a2a', '#2a5a3a'], R), true);
		A.box(0.25, v1, 0.45, v1 + 0.08, 0, 0.8, { base: '#d8d0c0' }, { noAO: true });
		for (const u of [0.26, 0.44]) A.cyl(u, v1 + 0.07, 0.008, 0.8, 6.5, '#ffffff', { noTop: true });
		A.poly([A.P(0.24, v1, 7), A.P(0.46, v1, 7), A.P(0.46, v1 + 0.1, 6), A.P(0.24, v1 + 0.1, 6)], c(roofc, 0.05));
		if (style === 0) {
			if (R() < 0.5) gableRoof(A, u0, v0, u1, v1, h, 9, roofc, R() < 0.5, wall);
			else hipRoof(A, u0, v0, u1, v1, h, 8, roofc);
			A.box(u0 + 0.08, v0 + 0.1, u0 + 0.15, v0 + 0.17, h, h + 11, { base: '#9a5a44' }, { noAO: true, tex: 'brick' });
		} else {
			roof(A, u0, v0, u1, v1, h, wall, { kit: R() < 0.5 ? 'solar' : 'none', stair: false });
			A.box(u0 + 0.03, v0 + 0.03, u0 + 0.28, v1 - 0.22, h, h + 7, { base: '#8a6a4a' }, { noAO: true, tex: 'wood', wl: (L, H) => A.windows(L, H, { fh: 7, cpt: 3, wf: 0.8, hf: 0.7, z0: 1, glass: '#9cc0d8', lit: 0.7 }) });
		}
		if (lvl === 2) {
			A.box(0.66, 0.16, 0.86, 0.46, 0, 9, { base: wall }, { tex, wl: (L) => { ctx.fillStyle = c('#e4e2dc'); ctx.fillRect(0.02, 0, L - 0.04, 7); ctx.fillStyle = c('#999', 0, 0.5); for (let z = 1.4; z < 7; z += 1.4) ctx.fillRect(0.02, z, L - 0.04, 0.3); } });
			if (style === 0) gableRoof(A, 0.66, 0.16, 0.86, 0.46, 9, 5, roofc, false, wall); else roof(A, 0.66, 0.16, 0.86, 0.46, 9, wall, { kit: 'none', stair: false });
		}
		const fc = c('#f4f0e6');
		for (let i = 0; i <= 12; i++) { const [x, y] = A.P(0.03 + i * 0.05, 0.97, 0); A.line([x, y], [x, y - 3], fc, 0.55); }
		A.line(A.P(0.03, 0.97, 2.3), A.P(0.63, 0.97, 2.3), fc, 0.55);
		A.line(A.P(0.03, 0.97, 1.2), A.P(0.63, 0.97, 1.2), fc, 0.45);
		if (R() < 0.75) A.car(0.76, 0.82, false, pick(PAL.car, R));
		const [mx, my] = A.P(0.62, 0.95, 0); ctx.fillStyle = c('#555'); ctx.fillRect(mx - 0.3, my - 4, 0.6, 4); ctx.fillStyle = c(pick(['#c0392b', '#2c3e50', '#2a6a3a'], R)); ctx.fillRect(mx - 1.2, my - 5.5, 2.4, 1.6);
		A.tree(0.88, 0.1, 0.75, R() < 0.3 ? 1 : 0);
		A.bush(0.08, 0.72, 0.65); A.bush(0.52, 0.76, 0.55); A.bush(0.18, 0.76, 0.5, '#5aa04a');
		if (R() < 0.6) A.tree(0.08, 0.35, 0.6, 0);
	}
	function futureTower(A, kind, lvl, style, R, v) {
		const ctx = A.ctx;
		lawn(A, 0, 0, 1, 1);
		A.quad(0.04, 0.04, 0.96, 0.96, 0, c(style === 3 ? '#3a4656' : '#e6ecee'));
		for (let i = 0; i < 4; i++) A.quad(0.1 + i * 0.22, 0.86, 0.2 + i * 0.22, 0.94, 0, c('#6aaa56'));
		const h = Math.max(24, G.ZONE_H[lvl] * 0.95 * (0.75 + R() * 0.4));
		const base = style === 2 ? pick(PAL.future, R) : pick(PAL.dark, R);
		const acc = kind === 3 ? '#38e8ff' : kind === 4 ? '#ffcf5a' : pick(PAL.accent, R);
		const glass = style === 2 ? pick(kind === 3 ? ['#5fa8d8', '#4f90c0', '#6fc0e0', '#7a9ad0'] : ['#8fd0d8', '#9ac8b8', '#a8c0d8', '#88b8c8'], R) : pick(['#3a4a8a', '#4a3a7a', '#2a5a7a', '#3a3a5a'], R);
		const inset = lvl >= 4 ? 0.2 : 0.15;
		const u0 = inset, v0 = inset, u1 = 1 - inset, v1 = 1 - inset;
		if (lvl >= 4 && v === 1 && R() < 0.45) {
			const r = (u1 - u0) / 2;
			A.ao(u0, v0, u1, v1);
			A.cyl(0.5, 0.5, r, 0, h, base, { floors: 6, glass });
			A.cyl(0.5, 0.5, r * 1.06, h - 2, h, '#ffffff');
			A.quad(0.5 - r * 0.6, 0.5 - r * 0.6, 0.5 + r * 0.6, 0.5 + r * 0.6, h, c('#6aaa56'));
			futureCrown(A, 0.5 - r * 0.7, 0.5 - r * 0.7, 0.5 + r * 0.7, 0.5 + r * 0.7, h, style, R);
			return;
		}
		if (lvl <= 2) {
			A.box(u0, v0, u1, v1, 0, h, { base }, { wl: (L, H) => A.curtain(L, H, { glass, fh: 7, spandrel: true }), wr: (L, H) => A.curtain(L, H, { glass, fh: 7, spandrel: true }) });
			roof(A, u0, v0, u1, v1, h, base, { kit: 'garden', n: 0, stair: false });
			glowBands(A, u0, v0, u1, v1, 0, h, 10, acc);
			A.tree(0.9, 0.9, 0.7, 0, style === 3 ? '#3fae8a' : null);
			return;
		}
		const segs = lvl >= 5 ? 3 : 2;
		let z = 0, uu0 = u0, vv0 = v0, uu1 = u1, vv1 = v1;
		const o0 = A.P(0, 0, 0);
		for (let s = 0; s < segs; s++) {
			const sh = h / segs;
			A.box(uu0, vv0, uu1, vv1, z, z + sh - 3, { base }, {
				noAO: z > 0,
				wl: (L, H) => A.curtain(L, H, { glass, fh: 6, lit: 0.6, fins: style === 2 }),
				wr: (L, H) => A.curtain(L, H, { glass, fh: 6, lit: 0.5, fins: style === 2 }),
			});
			A.box(uu0 - 0.03, vv0 - 0.03, uu1 + 0.03, vv1 + 0.03, z + sh - 3, z + sh, { base: style === 2 ? '#ffffff' : '#4a5270' }, { noAO: true });
			A.quad(uu0, vv0, uu1, vv1, z + sh, c('#5fae5a'));
			glowBands(A, uu0, vv0, uu1, vv1, z, z + sh - 3, 12, acc);
			z += sh;
			if (s < segs - 1) {
				const ins = v === 2 ? 0.02 : 0.045;
				uu0 += ins; vv0 += ins * (v === 2 ? 3 : 1); uu1 -= ins * (v === 2 ? 3 : 1); vv1 -= ins;
				const [bx, by] = A.P(uu1 + 0.02, vv1 + 0.02, z); ctx.save(); ctx.translate(bx - o0[0], by - o0[1]); A.bush(0, 0, 0.55); ctx.restore();
			}
		}
		futureCrown(A, uu0, vv0, uu1, vv1, z, style, R);
		if (style === 3 && lvl >= 4) {
			const [x, y] = A.P(1.0, 0.2, h * 0.6);
			ctx.fillStyle = c('#c8d0f0'); ctx.beginPath(); ctx.ellipse(x, y, 4, 2, 0, 0, 7); ctx.fill();
			ctx.fillStyle = G.glow(acc, 0.8); ctx.beginPath(); ctx.ellipse(x, y + 1.5, 3, 0.8, 0, 0, 7); ctx.fill();
		}
	}

	// ---- 商業 ----
	function comBuilding(A, lvl, style, v) {
		const R = A.R, ctx = A.ctx;
		if (style >= 2 && lvl >= 2) return futureTower(A, 3, lvl, style, R, v);
		pave(A, style >= 2 ? '#d5dadd' : '#c8c2b6');
		if (lvl <= 2) {
			const wall = style === 0 ? pick(PAL.plaster.concat(PAL.brick), R) : style === 1 ? pick(PAL.modern, R) : pick(PAL.future, R);
			const tex = PAL.brick.includes(wall) ? 'brick' : null;
			const h = lvl === 1 ? 13 : 23;
			const sc = pick(PAL.shop, R);
			if (v === 2 && lvl === 1) { // 加油站
				A.quad(0.05, 0.05, 0.95, 0.95, 0, c('#9a9a96'));
				A.box(0.1, 0.1, 0.45, 0.6, 0, 10, { base: '#f4f4f0' }, { wl: (L, H) => A.storefront(L, H, { sign: sc, wall: '#e8e8e4' }), wr: (L, H) => A.storefront(L, H, { sign: sc, wall: '#e8e8e4' }) });
				roof(A, 0.1, 0.1, 0.45, 0.6, 10, '#f4f4f0', { kit: 'none', stair: false });
				for (const [u, vv] of [[0.6, 0.35], [0.82, 0.35], [0.6, 0.72], [0.82, 0.72]]) A.cyl(u, vv, 0.015, 0, 11, '#d8d8d8', { noTop: true });
				A.box(0.52, 0.25, 0.92, 0.8, 11, 13, { base: sc }, { noAO: true });
				A.quad(0.52, 0.25, 0.92, 0.8, 13, c('#f0f0f0'));
				for (const u of [0.66, 0.78]) A.box(u - 0.03, 0.48, u + 0.03, 0.56, 0, 5, { base: '#e8e8e8' }, { noAO: true });
				A.car(0.72, 0.68, false, pick(PAL.car, R));
				return;
			}
			const u0 = 0.1, v0 = 0.1, u1 = 0.86, v1 = 0.7;
			const s2 = pick(PAL.shop, R);
			A.box(u0, v0, u1, v1, 0, h, { base: wall }, {
				tex,
				wl: (L, H) => { A.storefront(L, Math.min(10, H), { sign: sc }); if (H > 18) A.windows(L, H, { fh: 9, cpt: 4, z0: 13, glass: '#9cc4dc', frame: '#f4f0e8', lit: 0.6 }); },
				wr: (L, H) => { A.storefront(L, Math.min(10, H), { sign: s2 }); if (H > 18) A.windows(L, H, { fh: 9, cpt: 3, z0: 13, glass: '#9cc4dc', frame: '#f4f0e8', lit: 0.5 }); },
			});
			A.awning(u0 + 0.02, u1 - 0.02, v1, 9.5, 0.1, sc);
			if (style === 0) cornice(A, u0, v0, u1, v1, h, '#e8e0d0');
			roof(A, u0, v0, u1, v1, h, wall, { kit: lvl === 2 ? 'std' : 'none', stair: false });
			if (lvl === 1) A.box(u0 + 0.15, (v0 + v1) / 2, u0 + 0.6, (v0 + v1) / 2 + 0.02, h, h + 7, { base: sc }, { noAO: true, wl: () => { ctx.fillStyle = G.night ? G.glow('#ffffff') : c('#ffffff'); for (let i = 0; i < 4; i++) ctx.fillRect(0.05 + i * 0.1, 2, 0.07, 3); } });
			for (let i = 0; i < 3; i++) {
				const [x, y] = A.P(0.22 + i * 0.25, 0.88, 0);
				ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(x + 2, y + 0.5, 4, 1.6, 0, 0, 7); ctx.fill();
				ctx.fillStyle = c('#777'); ctx.fillRect(x - 0.3, y - 7, 0.6, 7);
				const g = ctx.createLinearGradient(x - 5, 0, x + 5, 0); g.addColorStop(0, c(sc, 0.25)); g.addColorStop(1, c(sc, -0.25));
				ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 5, y - 6.5); ctx.quadraticCurveTo(x, y - 10, x + 5, y - 6.5); ctx.closePath(); ctx.fill();
				ctx.fillStyle = c('#f0f0f0'); ctx.beginPath(); ctx.ellipse(x, y - 2.5, 1.6, 0.8, 0, 0, 7); ctx.fill();
			}
			A.tree(0.95, 0.4, 0.5);
			return;
		}
		const h = G.ZONE_H[lvl] * (0.9 + R() * 0.3) * (style === 1 ? 1.1 : 1);
		const inset = lvl >= 5 ? 0.15 : 0.1;
		const u0 = inset, v0 = inset, u1 = 1 - inset, v1 = 1 - inset;
		if (style === 0) {
			const wall = pick(PAL.stone.concat(['#d8d0c0', '#c0a890']), R);
			const fac = cpt => (L, H) => {
				A.windows(L, H, { fh: 8, cpt, z0: 3, wf: 0.62, hf: 0.66, glass: '#7aa0bc', frame: '#3a3a3a', sillc: '#f0e8d8', lit: 0.5 });
				ctx.fillStyle = c(wall, A.side === 'R' ? -0.4 : -0.1); for (let i = 0; i <= cpt * L + 0.01; i++) ctx.fillRect(i / cpt - 0.014, 0, 0.028, H);
			};
			if (lvl === 5) {
				const t = tower(A, { u0, v0, u1, v1, wall, tex: 'stone', cornice: '#e8dcc0', podium: { h: 11, wall: '#5a4a3a', sign: '#c8a040' }, segs: [{ h: h * 0.5, facade: fac(4) }, { h: h * 0.25, inset: 0.08, facade: fac(3) }, { h: h * 0.15, inset: 0.08, facade: fac(2) }], roof: { kit: 'none', stair: false } });
				const [x, y] = A.P(0.5, 0.5, t.z);
				const g = ctx.createLinearGradient(x - 5, 0, x + 5, 0); g.addColorStop(0, c('#e8e0c8')); g.addColorStop(0.5, c('#d8c8a0')); g.addColorStop(1, c('#9a8868'));
				ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 6, y + 2); ctx.lineTo(x, y - 34); ctx.lineTo(x + 6, y + 2); ctx.closePath(); ctx.fill();
				for (let k = 0; k < 6; k++) A.line([x - 6 + k * 1.1, y + 2 - k * 5.5], [x + 6 - k * 1.1, y + 2 - k * 5.5], c('#8a7858', 0, 0.6), 0.3);
			} else {
				const t = tower(A, { u0, v0, u1, v1, wall, tex: 'stone', cornice: '#efe6d2', podium: { h: 10, wall: '#4a3a30' }, segs: [{ h: h - 10, facade: fac(4) }], roof: { tank: R() < 0.4 } });
				const sc = pick(PAL.shop, R);
				A.box(t.u0 + 0.1, (t.v0 + t.v1) / 2, t.u0 + 0.55, (t.v0 + t.v1) / 2 + 0.02, t.z, t.z + 9, { base: '#333' }, { noAO: true, wl: (L, H) => { ctx.fillStyle = G.night ? G.glow(sc) : c(sc); ctx.fillRect(0.02, 1.5, L - 0.04, H - 3); ctx.fillStyle = G.night ? G.glow('#fff') : c('#fff'); for (let i = 0; i < 4; i++) ctx.fillRect(0.06 + i * 0.1, 3, 0.07, 3); } });
			}
			return;
		}
		const frame = pick(['#d0d6dc', '#a8b2bc', '#e4e6e8', '#606a74', '#3a4048'], R);
		const glass = pick(PAL.glass, R);
		const fins = R() < 0.3, spandrel = R() < 0.4;
		const cfn = (L, H) => A.curtain(L, H, { glass, fh: 6, mull: frame, fins, spandrel });
		const sh = R();
		if (lvl >= 4 && sh < 0.4) {
			A.box(u0, v0, u1, v1, 0, 11, { base: frame }, { wl: (L, H) => lobby(A, L, H), wr: (L, H) => lobby(A, L, H) });
			roof(A, u0, v0, u1, v1, 11, frame, { kit: 'garden', n: 0, stair: false });
			A.box(u0 + 0.03, v0 + 0.03, u0 + 0.42, v1 - 0.03, 11, h, { base: frame }, { wl: cfn, wr: cfn, noAO: true });
			roof(A, u0 + 0.03, v0 + 0.03, u0 + 0.42, v1 - 0.03, h, frame, { antenna: 10 });
			A.box(u0 + 0.46, v0 + 0.03, u1 - 0.03, u0 + 0.42, 11, h * 0.72, { base: frame }, { wl: cfn, wr: cfn, noAO: true });
			roof(A, u0 + 0.46, v0 + 0.03, u1 - 0.03, u0 + 0.42, h * 0.72, frame, {});
		} else if (lvl >= 4 && sh < 0.7) {
			const t = tower(A, { u0, v0, u1, v1, wall: frame, podium: { h: 11, type: 'lobby' }, segs: [{ h: h - 22, facade: cfn }], roof: { kit: 'none', stair: false } });
			const P = A.P, z = t.z;
			A.poly([P(t.u0, t.v1, z), P(t.u1, t.v1, z), P(t.u1, t.v0, z + 16), P(t.u0, t.v0, z + 16)], c(glass, 0.35));
			A.poly([P(t.u1, t.v0, z), P(t.u1, t.v1, z), P(t.u1, t.v0, z + 16)], c(glass, -0.25));
			A.track(t.u0, t.v0, t.u1, t.v1, z + 16);
		} else {
			tower(A, { u0, v0, u1, v1, wall: frame, podium: { h: 11, type: lvl >= 4 ? 'lobby' : 'shop' }, segs: lvl === 5 ? [{ h: h * 0.75, facade: cfn }, { h: h * 0.25 - 11, inset: 0.07, facade: cfn }] : [{ h: h - 11, facade: cfn }], roof: { heli: lvl === 5 && R() < 0.5, antenna: lvl === 5 ? 26 : 0 } });
		}
		A.tree(0.04, 0.96, 0.5); A.tree(0.96, 0.04, 0.5);
	}

	// ---- 工業 ----
	function indBuilding(A, lvl, style, v) {
		const R = A.R, ctx = A.ctx, P = A.P;
		pave(A, style >= 2 ? '#c8d0d4' : '#a8a398');
		A.line(P(0.05, 0.8), P(0.95, 0.8), c('#f0d040', 0, 0.6), 0.4);
		if (style >= 2) {
			const base = style === 2 ? '#eef2f4' : '#2e3448';
			const acc = style === 2 ? '#38e8ff' : '#ff7ad9';
			const h = 10 + lvl * 7;
			A.box(0.1, 0.1, 0.9, 0.78, 0, h, { base }, {
				tex: 'metal',
				wl: (L, H) => { ctx.fillStyle = G.glow(acc, G.night ? 1 : 0.6); ctx.fillRect(0, H * 0.45, L, 1.2); A.ribbon(L, H * 0.42, { fh: 6, glass: '#7ac0d8', z0: 1.5 }); },
				wr: (L, H) => { ctx.fillStyle = G.glow(acc, G.night ? 0.9 : 0.5); ctx.fillRect(0, H * 0.45, L, 1.2); },
			});
			roof(A, 0.1, 0.1, 0.9, 0.78, h, base, { kit: 'solar', n: 1 });
			if (lvl >= 3) A.dome(0.72, 0.3, h, 0.12, style === 2 ? '#ffffff' : '#4a5a8a');
			if (lvl >= 4) A.cyl(0.22, 0.88, 0.07, 0, h + 10, base, { bands: [[h + 6, h + 7, acc]] });
			return;
		}
		const wall = style === 0 ? pick(['#9a6a52', '#a87a5a', '#8a7060', '#b08a6a'], R) : pick(['#b0b8c0', '#9aa4ae', '#c0c4b8', '#a8b0a0', '#8a9aa8'], R);
		const tex = style === 0 ? 'brick' : 'metal';
		const h = 10 + lvl * 5;
		if (lvl >= 3 && v === 1) {
			A.box(0.08, 0.08, 0.58, 0.92, 0, h, { base: wall }, { tex, wl: (L, H) => A.windows(L, H, { fh: 8, cpt: 4, z0: H - 7, glass: '#9ab', lit: 0.4, sill: false }), wr: () => { ctx.fillStyle = c('#4a4a4a'); ctx.fillRect(0.2, 0, 0.3, 9); } });
			roof(A, 0.08, 0.08, 0.58, 0.92, h, wall, { kit: 'std', stair: false });
			for (const vv of [0.28, 0.68]) {
				A.cyl(0.78, vv, 0.14, 0, 16 + lvl * 2, '#dcdcd4', { top: c('#bcbcb4'), bands: [[3, 4, '#c8c8c0'], [10, 11, '#c8c8c0']] });
				const [x, y] = A.P(0.68, vv + 0.1, 0); A.line([x, y], [x, y - 16 - lvl * 2], c('#7a7a7a'), 0.4);
			}
			A.line(P(0.58, 0.5, 8), P(0.78, 0.5, 8), c('#8a8a8a'), 1.4);
			A.line(P(0.78, 0.28, 12), P(0.78, 0.68, 12), c('#9a9a9a'), 1);
		} else {
			A.box(0.08, 0.1, 0.9, 0.74, 0, h, { base: wall }, {
				tex,
				wl: (L, H) => { A.windows(L, H, { fh: 7, cpt: 6, z0: H - 6, hf: 0.6, glass: '#a8c0c8', lit: 0.6, sill: false }); for (const x of [0.08, 0.42]) { ctx.fillStyle = c('#5a5e62'); ctx.fillRect(x, 0, 0.2, 8); ctx.fillStyle = c('#7a7e82', 0, 0.6); for (let z = 1; z < 8; z += 1.2) ctx.fillRect(x, z, 0.2, 0.3); } },
				wr: (L, H) => A.windows(L, H, { fh: 7, cpt: 5, z0: H - 6, glass: '#a8c0c8', lit: 0.5, sill: false }),
			});
			A.quad(0.08, 0.1, 0.9, 0.74, h, c('#7f8386'));
			const n = 4;
			for (let i = 0; i < n; i++) {
				const a = 0.08 + i * 0.82 / n, b = a + 0.82 / n;
				const pts = [P(a, 0.1, h), P(a, 0.74, h), P(b, 0.74, h + 7), P(b, 0.1, h + 7)];
				A.poly(pts, c('#8a8e92', 0.08));
				ctx.save(); A.poly(pts); ctx.clip();
				for (let k = 0.15; k < 0.74; k += 0.06) A.line(P(a, k, h), P(b, k, h + 7), c('#6a6e72', 0, 0.5), 0.3);
				ctx.restore();
				A.poly([P(b, 0.1, h + 7), P(b, 0.74, h + 7), P(b, 0.74, h), P(b, 0.1, h)], G.night ? G.glow('#ffd890', 0.65) : c('#a8c8d8', -0.1));
			}
			A.track(0.08, 0.1, 0.9, 0.74, h + 7);
		}
		if (lvl >= 2 && style === 0) A.cyl(0.86, 0.86, 0.06, 0, 30 + lvl * 4, '#a04a3a', { bands: [[24 + lvl * 4, 27 + lvl * 4, '#e8e0d0'], [10, 11, '#7a3a2a']], hole: true });
		if (style === 1 && lvl >= 2) A.cyl(0.86, 0.86, 0.05, 0, 26 + lvl * 3, '#e0e0e0', { bands: [[20 + lvl * 3, 23 + lvl * 3, '#d04040']], hole: true });
		for (let i = 0; i < 3; i++) A.box(0.12 + i * 0.13, 0.82, 0.23 + i * 0.13, 0.94, 0, 4.5, { base: pick(['#c0392b', '#2980b9', '#27ae60', '#e67e22', '#8a8a8a'], R) }, { noAO: true, tex: 'metal' });
		if (R() < 0.6) { A.box(0.55, 0.84, 0.8, 0.94, 0.6, 6, { base: '#e8e8e4' }, { noAO: true }); A.box(0.8, 0.84, 0.88, 0.94, 0.6, 4.5, { base: pick(PAL.car, R) }, { noAO: true }); }
	}
	G.chimneyOf = function (kind, lvl, style) {
		if (kind !== 4 || style >= 2 || lvl < 2) return null;
		return { u: 0.86, v: 0.86, z: style === 0 ? 30 + lvl * 4 : 26 + lvl * 3 };
	};

	// ================= 2×2 大型建築 =================
	function bigBuilding(A, kind, lvl, style, v) {
		if (kind === 2 && G.drawResBig && G.drawResBig(A, lvl, style, v)) return;
		const R = A.R, ctx = A.ctx, P = A.P;
		const H = G.ZONE_H[lvl] * (1.1 + R() * 0.35);
		if (kind === 4) {
			pave(A, style >= 2 ? '#ccd4d8' : '#a8a398', 2, 2);
			if (style >= 2) {
				const base = style === 2 ? '#eef2f4' : '#2e3448', acc = style === 2 ? '#38e8ff' : '#ff7ad9';
				A.box(0.15, 0.15, 1.85, 1.3, 0, 22, { base }, { tex: 'metal', wl: (L, Hh) => { A.ribbon(L, Hh, { fh: 7, glass: '#7ac0d8' }); ctx.fillStyle = G.glow(acc, G.night ? 1 : 0.6); ctx.fillRect(0, Hh - 4, L, 1.2); }, wr: (L, Hh) => A.ribbon(L, Hh, { fh: 7, glass: '#7ac0d8' }) });
				roof(A, 0.15, 0.15, 1.85, 1.3, 22, base, { kit: 'solar', n: 2 });
				A.dome(1.4, 1.65, 0, 0.32, style === 2 ? '#ffffff' : '#4a5a8a');
				A.cyl(0.5, 1.65, 0.18, 0, 40, base, { floors: 7, glass: '#7ac0d8' });
				return;
			}
			const wall = style === 0 ? '#9a6a52' : '#a8b0b8';
			const tex = style === 0 ? 'brick' : 'metal';
			A.box(0.1, 0.1, 1.3, 1.2, 0, 26, { base: wall }, { tex, wl: (L, Hh) => { A.windows(L, Hh, { fh: 8, cpt: 6, z0: Hh - 8, hf: 0.6, glass: '#a8c0c8', sill: false, lit: 0.6 }); ctx.fillStyle = c('#5a5e62'); ctx.fillRect(0.2, 0, 0.3, 12); ctx.fillRect(0.7, 0, 0.3, 12); }, wr: (L, Hh) => A.windows(L, Hh, { fh: 8, cpt: 6, z0: Hh - 8, glass: '#a8c0c8', sill: false, lit: 0.5 }) });
			for (let i = 0; i < 6; i++) { const a = 0.1 + i * 0.2, b = a + 0.2; A.poly([P(a, 0.1, 26), P(a, 1.2, 26), P(b, 1.2, 34), P(b, 0.1, 34)], c('#8a8e92', 0.06)); A.poly([P(b, 0.1, 34), P(b, 1.2, 34), P(b, 1.2, 26), P(b, 0.1, 26)], G.night ? G.glow('#ffd890', 0.65) : c('#a8c8d8', -0.1)); }
			A.track(0.1, 0.1, 1.3, 1.2, 34);
			for (const [u, vv] of [[1.55, 0.3], [1.55, 0.7], [1.8, 0.5]]) A.cyl(u, vv, 0.16, 0, 44, '#d8d8d0', { top: c('#b8b8b0'), bands: [[14, 15, '#c0c0b8'], [30, 31, '#c0c0b8']] });
			A.box(1.4, 0.1, 1.95, 0.2, 40, 42, { base: '#8a8a8a' }, { noAO: true });
			A.cyl(0.3, 1.55, 0.1, 0, 70, style === 0 ? '#a04a3a' : '#e0e0e0', { bands: [[60, 64, style === 0 ? '#e8e0d0' : '#d04040']], hole: true });
			A.line(P(1.6, 1.6, 0), P(1.6, 1.6, 50), c('#f0b020'), 1.4);
			A.line(P(1.6, 1.6, 50), P(0.9, 1.6, 50), c('#f0b020'), 1);
			A.line(P(1.6, 1.6, 54), P(0.9, 1.6, 50), c('#d09010'), 0.4); A.line(P(1.6, 1.6, 54), P(1.9, 1.6, 50), c('#d09010'), 0.4);
			A.line(P(1.1, 1.6, 50), P(1.1, 1.6, 30), c('#333'), 0.3);
			for (let i = 0; i < 5; i++) A.box(0.6 + i * 0.16, 1.45, 0.74 + i * 0.16, 1.62, 0, 5, { base: pick(['#c0392b', '#2980b9', '#27ae60', '#e67e22'], R) }, { noAO: true, tex: 'metal' });
			return;
		}
		if (style >= 2) {
			lawn(A, 0, 0, 2, 2);
			A.quad(0.1, 0.1, 1.9, 1.9, 0, c(style === 3 ? '#3a4656' : '#e6ecee'));
			const base = style === 2 ? pick(PAL.future, R) : pick(PAL.dark, R);
			const glass = style === 2 ? pick(['#5fa8d8', '#6fc0e0', '#8fd0d8', '#7a9ad0'], R) : pick(['#3a4a8a', '#4a3a7a', '#2a5a7a'], R);
			const acc = pick(PAL.accent, R);
			const cf = (L, Hh) => A.curtain(L, Hh, { glass, fh: 6, lit: 0.6, fins: style === 2 });
			A.box(0.15, 0.15, 1.85, 1.85, 0, 14, { base }, { wl: (L, Hh) => lobby(A, L, Hh), wr: (L, Hh) => lobby(A, L, Hh) });
			roof(A, 0.15, 0.15, 1.85, 1.85, 14, base, { kit: 'garden', n: 0, stair: false });
			if (v === 1) {
				A.cyl(1, 1, 0.6, 14, 14 + H * 1.3, base, { floors: 6, glass });
				for (let z = 40; z < H * 1.3; z += 40) A.cyl(1, 1, 0.64, 14 + z, 16 + z, '#ffffff', { noTop: true });
				futureCrown(A, 0.6, 0.6, 1.4, 1.4, 14 + H * 1.3, style, R);
				return;
			}
			const h1 = H * 1.15, h2 = H * 0.9;
			A.box(0.3, 0.3, 0.95, 0.95, 14, 14 + h1, { base }, { wl: cf, wr: cf, noAO: true });
			glowBands(A, 0.3, 0.3, 0.95, 0.95, 14, 14 + h1, 14, acc);
			roof(A, 0.3, 0.3, 0.95, 0.95, 14 + h1, base, { kit: 'garden', n: 0, stair: false });
			futureCrown(A, 0.35, 0.35, 0.9, 0.9, 14 + h1, style, R);
			A.box(0.95, 0.5, 1.1, 0.75, 14 + h2 * 0.6, 14 + h2 * 0.6 + 6, { base: '#ffffff' }, { noAO: true, wl: (L, Hh) => A.curtain(L, Hh, { glass, fh: 6 }) });
			A.box(1.1, 0.9, 1.75, 1.75, 14, 14 + h2, { base }, { wl: cf, wr: cf, noAO: true });
			glowBands(A, 1.1, 0.9, 1.75, 1.75, 14, 14 + h2, 14, acc);
			roof(A, 1.1, 0.9, 1.75, 1.75, 14 + h2, base, { kit: 'garden', n: 0, stair: false });
			return;
		}
		if (kind === 2) {
			lawn(A, 0, 0, 2, 2);
			if (style === 0) {
				const wall = pick(PAL.brick, R);
				const fac = (L, Hh) => A.windows(L, Hh, { fh: 9, cpt: 3.5, wf: 0.42, hf: 0.6, glass: '#7ea6c4', frame: '#f0ead8', lintel: '#e8dcc0', lit: 0.55, top: 5 });
				const hh = Math.min(H, 80);
				A.quad(0.65, 0.65, 1.35, 1.7, 0, c('#d8ccb0'));
				for (let i = 0; i < 4; i++) A.tree(0.75 + R() * 0.5, 0.75 + R() * 0.8, 0.7);
				A.box(0.15, 0.15, 1.85, 0.6, 0, hh, { base: wall }, { tex: 'brick', wl: fac, wr: fac });
				cornice(A, 0.15, 0.15, 1.85, 0.6, hh, '#e8dcc0'); roof(A, 0.15, 0.15, 1.85, 0.6, hh, wall, { tank: true });
				A.box(0.15, 0.6, 0.6, 1.85, 0, hh, { base: wall }, { tex: 'brick', wl: fac, wr: fac });
				cornice(A, 0.15, 0.6, 0.6, 1.85, hh, '#e8dcc0'); roof(A, 0.15, 0.6, 0.6, 1.85, hh, wall, {});
				A.box(1.4, 0.6, 1.85, 1.85, 0, hh, { base: wall }, { tex: 'brick', wl: fac, wr: fac });
				cornice(A, 1.4, 0.6, 1.85, 1.85, hh, '#e8dcc0'); roof(A, 1.4, 0.6, 1.85, 1.85, hh, wall, {});
				A.awning(0.2, 0.5, 1.85, 8, 0.06, '#2a4a3a'); A.awning(1.45, 1.75, 1.85, 8, 0.06, '#2a4a3a');
				// 鐵門
				const [gx, gy] = P(0.62, 1.82, 0); void gx; void gy;
				return;
			}
			const wall = pick(PAL.modern, R), glass = pick(PAL.glass, R);
			A.box(0.12, 0.12, 1.88, 1.88, 0, 12, { base: '#5a6068' }, { wl: (L, Hh) => A.storefront(L, Hh, { sign: pick(PAL.shop, R) }), wr: (L, Hh) => A.storefront(L, Hh, { sign: pick(PAL.shop, R) }) });
			roof(A, 0.12, 0.12, 1.88, 1.88, 12, '#d8dcdc', { kit: 'none', stair: false });
			const g = ctx.createLinearGradient(...P(1.2, 1.2, 12), ...P(1.75, 1.75, 12)); g.addColorStop(0, c('#5ad0e8')); g.addColorStop(1, c('#2a9ac8'));
			A.quad(1.15, 1.15, 1.8, 1.8, 12, c('#e8e4dc')); A.quad(1.22, 1.22, 1.73, 1.73, 12, g);
			for (let i = 0; i < 3; i++) { const [x, y] = P(1.2 + i * 0.18, 1.08, 12); ctx.fillStyle = c('#ffffff'); ctx.fillRect(x - 2, y - 1, 4, 1.2); }
			const fac = (L, Hh) => { A.windows(L, Hh, { fh: 8, cpt: 4, wf: 0.75, hf: 0.62, glass, frame: '#555b62', sill: false, lit: 0.6, top: 4 }); A.balconies(L, Hh, { fh: 8, n: 3 }); };
			A.box(0.25, 0.25, 1.0, 1.0, 12, 12 + H, { base: wall }, { tex: 'concrete', wl: fac, wr: fac, noAO: true });
			roof(A, 0.25, 0.25, 1.0, 1.0, 12 + H, wall, { antenna: 16, n: 3 });
			A.box(1.15, 0.3, 1.7, 0.95, 12, 12 + H * 0.55, { base: wall }, { tex: 'concrete', wl: fac, wr: fac, noAO: true });
			roof(A, 1.15, 0.3, 1.7, 0.95, 12 + H * 0.55, wall, { kit: 'solar' });
			A.box(0.3, 1.15, 0.95, 1.7, 12, 12 + H * 0.4, { base: wall }, { tex: 'concrete', wl: fac, wr: fac, noAO: true });
			roof(A, 0.3, 1.15, 0.95, 1.7, 12 + H * 0.4, wall, { kit: 'garden', n: 1 });
			return;
		}
		// 商業 2×2
		pave(A, '#c8c2b6', 2, 2);
		for (const [u, vv] of [[0.08, 1.92], [1.92, 0.08], [1.0, 1.92], [1.92, 1.0]]) A.tree(u, vv, 0.6);
		if (style === 0) {
			const wall = pick(['#d8ccb0', '#c8b898', '#e0d4bc', '#b8a888'], R);
			const fac = cpt => (L, Hh) => { A.windows(L, Hh, { fh: 8, cpt, z0: 3, wf: 0.55, hf: 0.68, glass: '#7aa0bc', frame: '#3a3a3a', lit: 0.55 }); ctx.fillStyle = c(wall, A.side === 'R' ? -0.4 : -0.12); for (let i = 0; i <= cpt * L + 0.01; i++) ctx.fillRect(i / cpt - 0.018, 0, 0.036, Hh); };
			const t = tower(A, { u0: 0.2, v0: 0.2, u1: 1.8, v1: 1.8, wall, tex: 'stone', cornice: '#efe6d2', podium: { h: 16, wall: '#4a3a30', sign: '#c8a040', sign2: '#c8a040' }, segs: [{ h: H * 0.45, facade: fac(4) }, { h: H * 0.3, inset: 0.18, facade: fac(4) }, { h: H * 0.2, inset: 0.16, facade: fac(3) }, { h: H * 0.12, inset: 0.12, facade: fac(3) }], roof: { kit: 'none', stair: false } });
			const [x, y] = P(1, 1, t.z);
			const g = ctx.createLinearGradient(x - 10, 0, x + 10, 0); g.addColorStop(0, c('#f0e8d0')); g.addColorStop(0.45, c('#e0d0a8')); g.addColorStop(1, c('#9a8868'));
			ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 11, y + 3); ctx.quadraticCurveTo(x - 9, y - 20, x, y - 40); ctx.quadraticCurveTo(x + 9, y - 20, x + 11, y + 3); ctx.closePath(); ctx.fill();
			ctx.fillStyle = G.night ? G.glow('#ffe8b0', 0.9) : c('#5a6a7a');
			for (let k = 0; k < 5; k++) { const yy = y - 2 - k * 7, w = 8 - k * 1.5; ctx.beginPath(); ctx.moveTo(x - w, yy); ctx.lineTo(x - w * 0.5, yy - 4); ctx.lineTo(x - w * 0.2, yy); ctx.closePath(); ctx.fill(); }
			A.line([x, y - 40], [x, y - 62], c('#c8c0a8'), 1);
			A.track(0.8, 0.8, 1.2, 1.2, t.z + 50);
			return;
		}
		const frame = pick(['#d0d6dc', '#a8b2bc', '#606a74', '#3a4048'], R), glass = pick(PAL.glass, R);
		const cfn = (L, Hh) => A.curtain(L, Hh, { glass, fh: 6, mull: frame, fins: v === 2, spandrel: v === 0 });
		A.box(0.12, 0.12, 1.88, 1.88, 0, 18, { base: '#e0e2e4' }, { wl: (L, Hh) => { A.storefront(L, 10, { sign: pick(PAL.shop, R) }); A.curtain(L, Hh, { glass: '#7aa8c8', fh: 8, z0: 11 }); }, wr: (L, Hh) => { A.storefront(L, 10, { sign: pick(PAL.shop, R) }); A.curtain(L, Hh, { glass: '#7aa8c8', fh: 8, z0: 11 }); } });
		roof(A, 0.12, 0.12, 1.88, 1.88, 18, '#e0e2e4', { kit: 'garden', n: 2, stair: false });
		if (v === 1) {
			A.box(0.25, 0.25, 0.9, 0.9, 18, 18 + H, { base: frame }, { wl: cfn, wr: cfn, noAO: true }); roof(A, 0.25, 0.25, 0.9, 0.9, 18 + H, frame, { antenna: 30 });
			A.box(1.1, 1.1, 1.75, 1.75, 18, 18 + H * 0.85, { base: frame }, { wl: cfn, wr: cfn, noAO: true }); roof(A, 1.1, 1.1, 1.75, 1.75, 18 + H * 0.85, frame, { heli: true, kit: 'none', stair: false });
			return;
		}
		const t = tower(A, { u0: 0.4, v0: 0.4, u1: 1.6, v1: 1.6, wall: frame, segs: [{ h: H * 0.55, facade: cfn }, { h: H * 0.3, inset: 0.1, facade: cfn }, { h: H * 0.2, inset: 0.12, facade: cfn }], roof: { kit: 'none', stair: false } });
		const z = t.z, cu = (t.u0 + t.u1) / 2, cv = (t.v0 + t.v1) / 2;
		A.poly([P(t.u0, t.v1, z), P(t.u1, t.v1, z), P(cu, cv, z + 30)], c(glass, 0.3));
		A.poly([P(t.u1, t.v1, z), P(t.u1, t.v0, z), P(cu, cv, z + 30)], c(glass, -0.3));
		A.line(P(cu, cv, z + 30), P(cu, cv, z + 60), c('#c0c4c8'), 1);
		const [ax, ay] = P(cu, cv, z + 60); ctx.fillStyle = G.glow('#ff3030'); ctx.beginPath(); ctx.arc(ax, ay, 1.4, 0, 7); ctx.fill();
		A.track(t.u0, t.v0, t.u1, t.v1, z + 30);
	}
	G.artLib = { roof, gableRoof, hipRoof, lawn, pave, tower, cornice, lobby, futureCrown, glowBands, PAL, pick };
	// 2×2 合併判定：對齊偶數格、四格同類型且都 ≥4 級（不需存檔欄位）
	G.bigAt = function (S, x, y) {
		const N = G.N;
		const bx = x & ~1, by = y & ~1;
		if (bx + 1 >= N || by + 1 >= N) return null;
		const i = by * N + bx, k = S.kind[i];
		if (k < 2 || k > 4) return null;
		let lv = 9;
		for (const j of [i, i + 1, i + N, i + N + 1]) { if (S.kind[j] !== k || S.lvl[j] < 4) return null; lv = Math.min(lv, S.lvl[j]); }
		if (G.hash(bx, by, 11) > 0.7) return null;
		return { x: bx, y: by, k, lvl: lv, style: G.STYLE_OF_ERA[Math.max(S.bera[i], S.bera[i + N + 1])], v: (G.hash(bx, by, 13) * 3) | 0 };
	};
})();
