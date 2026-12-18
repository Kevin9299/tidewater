'use strict';
// 千年之城 — 住宅（精緻版）
// 獨棟：小屋、工匠平房、農舍、都鐸、牧場、維多利亞；現代：方盒、郊區、單斜、現代農舍、山牆、中世紀
// 連棟、公寓、塔樓（立體陽台）、未來生態住宅
(function () {
	const LB = G.artLib;
	const c = (h, k, a) => G.c(h, k, a);
	const pick = LB.pick;
	const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

	const SIDING = ['#ebe6da', '#d6e1e6', '#efe2c0', '#c9d9c4', '#e9d3c6', '#f3f1eb', '#cbd5e1', '#e5d7b4', '#b8cad8', '#d9c4a6', '#e8e0f0'];
	const VICT = ['#e9c6cf', '#c6dccd', '#f1dfaa', '#c6cfe8', '#dcc4de', '#b4d6d6', '#f0cfa8'];
	const CRAFT = ['#7a8a6a', '#8a7a5a', '#6a7d7d', '#9a805e', '#5d6c58', '#a89676', '#7d6a58'];
	const ROOFS = ['#5d4a44', '#3f4a55', '#6a3a2e', '#4a4f56', '#7a5a44', '#3d5a4a', '#55504a', '#2f3a48'];
	const DOORS = ['#8a2a2a', '#24466a', '#2a5a3a', '#3a2a20', '#d0a838', '#1c1c1c', '#6a3a5a', '#c85a3a', '#2a6a6a'];
	const SHUT = ['#2a4a3a', '#34466a', '#6a2a2a', '#1f1f1f', '#56664a', '#3a5a6a'];
	const BRICK = ['#a8553f', '#b8654a', '#9a4a3a', '#8f5a48', '#b07050', '#7a4a3a'];
	const CARS = ['#c0392b', '#2c3e50', '#ecf0f1', '#2980b9', '#7f8c8d', '#f1c40f', '#16a085', '#1a1a1a', '#8e44ad'];
	const MODERN = ['#f2f1ed', '#e6e4de', '#d9dcdf', '#eceae4'];
	const DARKP = ['#3a3d42', '#2e3136', '#45484d', '#4a4038'];
	const WOOD = ['#9a6a42', '#a8784a', '#8a5a36', '#b88a5a'];

	// ---------- 小工具 ----------
	function atZ(A, z, fn) { A.ctx.save(); A.ctx.translate(0, -z); fn(); A.ctx.restore(); }
	const evenXs = (L, n, w) => { const out = [], g = (L - n * w) / (n + 1); for (let i = 0; i < n; i++) out.push(g + i * (w + g)); return out; };
	const shadeK = A => A.side === 'R' ? -0.26 : -0.02;

	// 牆面材質（面座標：x 單位為格，y 為像素向上）
	function siding(A, L, H, kind, base, z0) {
		const ctx = A.ctx, R = A.R, k = shadeK(A);
		z0 = z0 || 0;
		ctx.save(); ctx.beginPath(); ctx.rect(0, z0, L, H - z0); ctx.clip();
		sidingIn(A, ctx, R, k, L, H, kind, base, z0);
		ctx.restore();
	}
	function sidingIn(A, ctx, R, k, L, H, kind, base, z0) {
		if (kind === 'lap') {
			for (let y = z0 + 1.25; y < H; y += 1.25) {
				ctx.fillStyle = c(base, k - 0.3, 0.35); ctx.fillRect(0, y, L, 0.26);
				ctx.fillStyle = c(base, k + 0.25, 0.25); ctx.fillRect(0, y - 0.32, L, 0.22);
			}
		} else if (kind === 'batten') {
			for (let x = 0.03; x < L; x += 0.042) { ctx.fillStyle = c(base, k - 0.28, 0.4); ctx.fillRect(x, z0, 0.006, H - z0); ctx.fillStyle = c(base, k + 0.2, 0.35); ctx.fillRect(x + 0.006, z0, 0.004, H - z0); }
		} else if (kind === 'brick') {
			ctx.fillStyle = c('#d4cbbd', k, 0.55); ctx.fillRect(0, z0, L, H - z0);
			for (let y = z0, r = 0; y < H; y += 1.2, r++) for (let x = (r & 1) ? -0.022 : 0; x < L; x += 0.044) {
				ctx.fillStyle = c(base, k + (R() - 0.5) * 0.26, 0.92); ctx.fillRect(x + 0.003, y + 0.24, 0.038, 0.96);
			}
		} else if (kind === 'shingle') {
			for (let y = z0, r = 0; y < H; y += 1.6, r++) {
				ctx.fillStyle = c(base, k - 0.3, 0.4); ctx.fillRect(0, y, L, 0.3);
				for (let x = (r & 1) * 0.018; x < L; x += 0.036) { ctx.fillStyle = c(base, k + (R() - 0.5) * 0.2, 0.45); ctx.fillRect(x, y + 0.3, 0.033, 1.3); ctx.fillStyle = c(base, k - 0.3, 0.35); ctx.fillRect(x, y, 0.004, 1.6); }
			}
		} else if (kind === 'scale') {
			for (let y = z0, r = 0; y < H; y += 1.5, r++) for (let x = (r & 1) * 0.02; x < L; x += 0.04) {
				ctx.fillStyle = c(base, k - 0.25, 0.45); ctx.beginPath(); ctx.ellipse(x + 0.02, y + 0.9, 0.02, 0.9, 0, 0, Math.PI); ctx.fill();
			}
		} else if (kind === 'stucco') {
			for (let i = 0; i < L * (H - z0) * 3; i++) { ctx.fillStyle = c(base, k + (R() - 0.5) * 0.16, 0.5); ctx.fillRect(R() * L, z0 + R() * (H - z0), 0.012, 0.5); }
		} else if (kind === 'stone') {
			ctx.fillStyle = c('#c8c0b0', k, 0.6); ctx.fillRect(0, z0, L, H - z0);
			for (let y = z0; y < H;) {
				const rh = 1.4 + R() * 1.4;
				for (let x = -R() * 0.05; x < L;) { const w = 0.04 + R() * 0.06; ctx.fillStyle = c(base, k + (R() - 0.5) * 0.35, 0.95); ctx.fillRect(x + 0.004, y + 0.25, w - 0.008, Math.min(rh, H - y) - 0.4); x += w; }
				y += rh;
			}
		} else if (kind === 'timber') {
			for (let i = 0; i < L * (H - z0) * 2; i++) { ctx.fillStyle = c(base, k + (R() - 0.5) * 0.12, 0.5); ctx.fillRect(R() * L, z0 + R() * (H - z0), 0.012, 0.5); }
			ctx.fillStyle = c('#3a2a20', k);
			ctx.fillRect(0, z0, L, 0.9); ctx.fillRect(0, H - 0.9, L, 0.9);
			for (let x = 0; x <= L + 0.001; x += L / Math.max(2, Math.round(L / 0.1))) ctx.fillRect(x - 0.008, z0, 0.016, H - z0);
			const n = Math.max(2, Math.round(L / 0.1));
			for (let i = 0; i < n; i += 2) { const a = i * L / n, b = (i + 1) * L / n; fline(ctx, a, z0, b, H, 0.014); fline(ctx, b + L / n, z0, b, H, 0.014); }
		} else if (kind === 'panel') {
			ctx.fillStyle = c(base, k - 0.3, 0.45);
			for (let x = 0.12; x < L; x += 0.12) ctx.fillRect(x, z0, 0.005, H - z0);
			for (let y = z0 + 6; y < H; y += 6) ctx.fillRect(0, y, L, 0.25);
		} else if (kind === 'wood') {
			for (let y = z0; y < H; y += 0.9) for (let x = -R() * 0.2; x < L;) { const w = 0.12 + R() * 0.25; ctx.fillStyle = c(base, k + (R() - 0.5) * 0.3, 0.85); ctx.fillRect(x, y + 0.12, w - 0.004, 0.72); x += w; }
		}
	}

	// 窗戶（面座標）
	function win(A, x, z, w, h, o) {
		o = o || {};
		const ctx = A.ctx, R = A.R, k = A.side === 'R' ? -0.24 : 0;
		const fr = o.frame || '#f6f3ec';
		const lit = R() < (o.lit === undefined ? 0.62 : o.lit);
		const rc = R(), rc2 = R(), rb = R();
		if (o.shut) {
			const sw = Math.min(w * 0.42, 0.04);
			ctx.fillStyle = c(o.shut, k);
			ctx.fillRect(x - sw - 0.014, z, sw, h); ctx.fillRect(x + w + 0.014, z, sw, h);
			ctx.fillStyle = c(o.shut, k - 0.3, 0.75);
			for (let y = z + 0.6; y < z + h - 0.3; y += 0.85) { ctx.fillRect(x - sw - 0.014, y, sw, 0.2); ctx.fillRect(x + w + 0.014, y, sw, 0.2); }
		}
		ctx.fillStyle = c(fr, k); ctx.fillRect(x - 0.014, z - 0.5, w + 0.028, h + 1.0);
		if (o.arch) { ctx.beginPath(); ctx.ellipse(x + w / 2, z + h + 0.5, w / 2 + 0.014, Math.min(w * 14, 3), 0, 0, Math.PI); ctx.fill(); }
		const glassPath = () => { ctx.beginPath(); ctx.rect(x, z, w, h); if (o.arch) ctx.ellipse(x + w / 2, z + h, w / 2, Math.min(w * 14, 3) - 0.5, 0, 0, Math.PI); };
		if (G.night) {
			if (lit) { const g = ctx.createLinearGradient(0, z, 0, z + h); g.addColorStop(0, G.glow(o.warm || '#ffcf7a')); g.addColorStop(1, G.glow('#fff0cc')); ctx.fillStyle = g; }
			else ctx.fillStyle = c('#1a2536', -0.2);
			glassPath(); ctx.fill();
		} else {
			const gl = o.glass || '#9cc2da';
			const g = ctx.createLinearGradient(0, z, 0, z + h);
			g.addColorStop(0, c(gl, k - 0.42)); g.addColorStop(0.55, c(gl, k - 0.06)); g.addColorStop(1, c(gl, k + 0.28));
			ctx.fillStyle = g; glassPath(); ctx.fill();
			ctx.save(); glassPath(); ctx.clip();
			ctx.fillStyle = `rgba(255,255,255,${A.side === 'R' ? 0.12 : 0.3})`;
			ctx.beginPath(); ctx.moveTo(x + w * 0.2, z + h + 3); ctx.lineTo(x + w * 0.5, z + h + 3); ctx.lineTo(x + w * 0.05, z + h * 0.25); ctx.lineTo(x - w * 0.2, z + h * 0.25); ctx.closePath(); ctx.fill();
			ctx.restore();
		}
		// 窗簾、百葉
		if (o.curtain !== false && rc < 0.7) {
			const cc = o.curtainCol || ['#f2ead8', '#e8d4b8', '#d8c0c8', '#c8d8e0', '#f0e0c0', '#e0e8d8'][(rc2 * 6) | 0];
			ctx.fillStyle = G.night ? (lit ? 'rgba(170,110,50,0.45)' : 'rgba(0,0,0,0)') : c(cc, k, 0.92);
			const cw = w * (0.16 + rc2 * 0.14);
			ctx.fillRect(x, z + h * 0.04, cw, h * 0.96); ctx.fillRect(x + w - cw, z + h * 0.04, cw, h * 0.96);
			if (rb < 0.35) ctx.fillRect(x, z + h * (0.62 + rb * 0.4), w, h * (0.38 - rb * 0.4));
		}
		const pc = o.panes || [2, 2];
		ctx.fillStyle = c(fr, k, 0.95);
		for (let i = 1; i < pc[0]; i++) ctx.fillRect(x + w * i / pc[0] - 0.004, z, 0.008, h);
		for (let j = 1; j < pc[1]; j++) ctx.fillRect(x, z + h * j / pc[1] - 0.17, w, 0.34);
		if (o.sill !== false) {
			ctx.fillStyle = c(o.sill || fr, k + 0.06); ctx.fillRect(x - 0.022, z - 1.1, w + 0.044, 0.8);
			ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(x - 0.02, z - 1.6, w + 0.04, 0.5);
		}
		if (o.head) { ctx.fillStyle = c(o.head === true ? fr : o.head, k + 0.06); ctx.fillRect(x - 0.026, z + h + 0.5, w + 0.052, 1.3); ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(x - 0.024, z + h + 0.1, w + 0.048, 0.4); }
		if (o.ac && rb > 0.7) { ctx.fillStyle = c('#d8d8d4', k); ctx.fillRect(x + w * 0.2, z + 0.1, w * 0.6, 2.4); ctx.fillStyle = c('#8a8a88', k); for (let yy = z + 0.5; yy < z + 2.3; yy += 0.5) ctx.fillRect(x + w * 0.24, yy, w * 0.52, 0.18); }
		if (o.flower) {
			ctx.fillStyle = c(o.flower === true ? '#6a4a32' : o.flower, k); ctx.fillRect(x - 0.008, z - 3, w + 0.016, 1.8);
			for (let i = 0; i < 9; i++) { ctx.fillStyle = c(['#e85a7a', '#f4d03f', '#ffffff', '#e8743b', '#b07ae8', '#4a9a46', '#4a9a46'][(R() * 7) | 0], k); ctx.fillRect(x + R() * w, z - 1.4 + R() * 1.0, 0.014, 0.9); }
		}
	}

	// 門（面座標，z0 為門檻高度）
	function doorAt(A, x, w, h, o) {
		o = o || {};
		const ctx = A.ctx, k = A.side === 'R' ? -0.24 : 0, z0 = o.z0 || 0;
		const fr = o.frame || '#f6f3ec', dc = o.col || '#8a2a2a';
		ctx.save(); ctx.translate(0, z0);
		if (o.pediment) {
			ctx.fillStyle = c(fr, k + 0.04); ctx.beginPath(); ctx.moveTo(x - 0.05, h + 1.8); ctx.lineTo(x + w + 0.05, h + 1.8); ctx.lineTo(x + w / 2, h + 5.2); ctx.closePath(); ctx.fill();
			ctx.fillStyle = c(fr, k - 0.2); ctx.fillRect(x - 0.05, h + 1.2, w + 0.1, 0.7);
		}
		ctx.fillStyle = c(fr, k); ctx.fillRect(x - 0.024 - (o.side ? 0.03 : 0), 0, w + 0.048 + (o.side ? 0.06 : 0), h + 1.3);
		if (o.side) { ctx.fillStyle = G.night ? G.glow('#ffd88a', 0.9) : c('#a8c8dc', k); ctx.fillRect(x - 0.04, 0.6, 0.022, h - 1.2); ctx.fillRect(x + w + 0.018, 0.6, 0.022, h - 1.2); }
		if (o.arch) { ctx.fillStyle = c(fr, k); ctx.beginPath(); ctx.ellipse(x + w / 2, h + 1.2, w / 2 + 0.024, 2.6, 0, 0, Math.PI); ctx.fill(); ctx.fillStyle = c(dc, k); ctx.beginPath(); ctx.ellipse(x + w / 2, h, w / 2, 2.2, 0, 0, Math.PI); ctx.fill(); }
		ctx.fillStyle = c(dc, k); ctx.fillRect(x, 0, w, h);
		if (o.modern) {
			ctx.fillStyle = c(dc, k - 0.15); for (let yy = 0.6; yy < h; yy += 0.8) ctx.fillRect(x, yy, w, 0.2);
			ctx.fillStyle = c('#c8c8c8', k); ctx.fillRect(x + w * 0.78, h * 0.25, 0.008, h * 0.5);
		} else {
			ctx.fillStyle = c(dc, k - 0.2);
			for (const px of [x + w * 0.12, x + w * 0.56]) { ctx.fillRect(px, h * 0.08, w * 0.32, h * 0.34); ctx.fillRect(px, h * 0.48, w * 0.32, h * 0.26); }
			ctx.fillStyle = G.night ? G.glow('#ffd88a', 0.9) : c('#bcd6e6', k); ctx.fillRect(x + w * 0.14, h * 0.82, w * 0.72, h * 0.12);
			ctx.fillStyle = c('#d8b040'); ctx.fillRect(x + w * 0.8, h * 0.44, 0.012, 0.8);
		}
		if (o.lamp !== false) {
			ctx.fillStyle = c('#2a2a2a', k); ctx.fillRect(x + w + 0.035, h * 0.62, 0.02, 1.8);
			ctx.fillStyle = G.night ? G.glow('#ffe6a8') : c('#f4e8c0', k); ctx.fillRect(x + w + 0.038, h * 0.66, 0.014, 1.2);
			if (G.night) { ctx.fillStyle = 'rgba(255,220,150,0.25)'; ctx.beginPath(); ctx.ellipse(x + w + 0.045, h * 0.7, 0.06, 2.8, 0, 0, 7); ctx.fill(); }
		}
		ctx.restore();
	}

	// 面座標中的斜線（以填色平行四邊形代替描邊，避免被水平放大）
	function fline(ctx, x0, y0, x1, y1, w) { ctx.beginPath(); ctx.moveTo(x0 - w / 2, y0); ctx.lineTo(x1 - w / 2, y1); ctx.lineTo(x1 + w / 2, y1); ctx.lineTo(x0 + w / 2, y0); ctx.closePath(); ctx.fill(); }
	// 外牆：材質＋勒腳＋多層窗＋門
	function facade(A, L, H, f) {
		const ctx = A.ctx, k = shadeK(A);
		if (f.tex) siding(A, L, H, f.tex, f.wall, f.base ? f.base.h : 0);
		if (f.base) { ctx.fillStyle = c(f.base.col, k); ctx.fillRect(0, 0, L, f.base.h); siding(A, L, f.base.h, f.base.tex, f.base.col); ctx.fillStyle = c(f.base.col, k + 0.15); ctx.fillRect(0, f.base.h - 0.6, L, 0.6); }
		if (f.band) for (const z of f.band) { ctx.fillStyle = c(f.bandCol || '#f2efe6', k); ctx.fillRect(0, z, L, 1.1); ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.fillRect(0, z - 0.4, L, 0.4); }
		if (f.corner) { ctx.fillStyle = c(f.corner, k); ctx.fillRect(0, 0, 0.022, H); ctx.fillRect(L - 0.022, 0, 0.022, H); }
		for (const fl of f.floors || []) for (const x of fl.xs) win(A, x, fl.z, fl.w, fl.h, fl.o || f.wo);
		if (f.door) doorAt(A, f.door.x, f.door.w || 0.085, f.door.h || 6.8, f.door);
		if (f.extra) f.extra(L, H);
	}

	// ---------- 屋頂 ----------
	function slopeTex(A, e0, e1, r0, r1, kind, col, sh) {
		const ctx = A.ctx, R = A.R;
		ctx.save(); A.poly([e0, e1, r1, r0]); ctx.clip();
		const len = Math.hypot(e1[0] - e0[0], e1[1] - e0[1]), dep = Math.hypot(r0[0] - e0[0], r0[1] - e0[1]);
		if (kind === 'metal') {
			const n = Math.max(3, Math.round(len / 1.7));
			for (let i = 1; i < n; i++) { const t = i / n; A.line(lerp(e0, e1, t), lerp(r0, r1, t), c(col, sh - 0.22, 0.75), 0.4); A.line(lerp(e0, e1, t + 0.25 / n), lerp(r0, r1, t + 0.25 / n), c(col, sh + 0.18, 0.45), 0.3); }
		} else if (kind === 'solar') {
			// no-op, handled elsewhere
		} else {
			const rows = Math.max(3, Math.round(dep / (kind === 'tile' ? 1.7 : 1.5)));
			const n = Math.max(4, Math.round(len / (kind === 'tile' ? 1.5 : 2.0)));
			for (let j = 0; j < rows; j++) {
				const t0 = j / rows, t1 = (j + 1) / rows;
				const a0 = lerp(e0, r0, t0), b0 = lerp(e1, r1, t0), a1 = lerp(e0, r0, t1), b1 = lerp(e1, r1, t1);
				for (let i = 0; i < n; i++) {
					const s = (i + (j & 1) * 0.5) / n, s2 = s + 1 / n, v = R();
					if (kind === 'tile') { ctx.fillStyle = c(col, sh + (v - 0.5) * 0.18 + 0.06); A.poly([lerp(a0, b0, s), lerp(a0, b0, s + 0.6 / n), lerp(a1, b1, s + 0.6 / n), lerp(a1, b1, s)]); ctx.fill(); }
					else if (v < 0.3) { ctx.fillStyle = c(col, sh + (v - 0.15) * 0.9, 0.6); A.poly([lerp(a0, b0, s), lerp(a0, b0, s2), lerp(a1, b1, s2), lerp(a1, b1, s)]); ctx.fill(); }
					A.line(lerp(a0, b0, s), lerp(a1, b1, s), c(col, sh - 0.26, kind === 'tile' ? 0.6 : 0.4), 0.25);
				}
				A.line(a0, b0, c(col, sh - 0.34, 0.6), kind === 'tile' ? 0.6 : 0.42);
			}
		}
		ctx.restore();
	}
	function gable(A, u0, v0, u1, v1, z, rh, col, alongU, wall, o) {
		o = o || {};
		const P = A.P, ctx = A.ctx;
		const ov = o.ov === undefined ? 0.045 : o.ov, kind = o.kind || 'asph', trim = o.trim || '#f3f0e8';
		rh = Math.min(rh, (alongU ? v1 - v0 : u1 - u0) / 2 * 50);
		const zr = z + rh;
		A.track(u0, v0, u1, v1, zr);
		if (alongU) {
			const vm = (v0 + v1) / 2, hd = (v1 - v0) / 2, ze = z - rh * ov / hd;
			const U0 = u0 - ov * 0.7, U1 = u1 + ov * 0.7, V0 = v0 - ov, V1 = v1 + ov;
			if (rh < 30 * hd) A.poly([P(U0, V0, ze), P(U1, V0, ze), P(U1, vm, zr), P(U0, vm, zr)], c(col, -0.24));
			A.poly([P(u1, v0, z), P(u1, v1, z), P(u1, vm, zr)], c(wall, -0.28));
			A.faceR(u1, v0, z, () => {
				ctx.save(); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(v1 - v0, 0); ctx.lineTo(hd, rh); ctx.closePath(); ctx.clip();
				if (o.gtex) siding(A, v1 - v0, rh, o.gtex, wall);
				ctx.restore();
				if (o.attic !== false && rh > 6) win(A, hd - 0.035, rh * 0.22, 0.07, Math.min(4, rh * 0.38), { frame: trim, panes: [2, 1], curtain: false, lit: 0.3, sill: false });
			});
			const fr = [P(U0, vm, zr), P(U1, vm, zr), P(U1, V1, ze), P(U0, V1, ze)];
			const g = ctx.createLinearGradient(fr[0][0], fr[0][1], fr[3][0], fr[3][1]); g.addColorStop(0, c(col, -0.02)); g.addColorStop(1, c(col, 0.16));
			A.poly(fr, g);
			slopeTex(A, P(U0, V1, ze), P(U1, V1, ze), P(U0, vm, zr), P(U1, vm, zr), kind, col, 0.08);
			A.poly([P(U0, V1, ze), P(U1, V1, ze), P(U1, V1, ze - 1.3), P(U0, V1, ze - 1.3)], c(trim, -0.02));
			A.line(P(U0, V1, ze - 1.3), P(U1, V1, ze - 1.3), c(trim, -0.4), 0.5);
			A.poly([P(U1, V0, ze), P(U1, vm, zr), P(U1, V1, ze), P(U1, V1, ze - 1.2), P(U1, vm, zr - 1.2), P(U1, V0, ze - 1.2)], c(trim, -0.22));
			A.line(P(U0, vm, zr + 0.3), P(U1, vm, zr + 0.3), c(col, -0.4), 1.2);
			return { vm, hd, zr, ze, zAt: v => zr - rh * Math.abs(v - vm) / hd };
		}
		const um = (u0 + u1) / 2, hd = (u1 - u0) / 2, ze = z - rh * ov / hd;
		const U0 = u0 - ov, U1 = u1 + ov, V0 = v0 - ov * 0.7, V1 = v1 + ov * 0.7;
		if (rh < 30 * hd) {
			A.poly([P(U0, V0, ze), P(U0, V1, ze), P(um, V1, zr), P(um, V0, zr)], c(col, -0.04));
			slopeTex(A, P(U0, V0, ze), P(U0, V1, ze), P(um, V0, zr), P(um, V1, zr), kind, col, -0.04);
		}
		A.poly([P(u0, v1, z), P(u1, v1, z), P(um, v1, zr)], c(wall, 0));
		A.faceL(u0, v1, z, () => {
			ctx.save(); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(u1 - u0, 0); ctx.lineTo(hd, rh); ctx.closePath(); ctx.clip();
			if (o.gtex) siding(A, u1 - u0, rh, o.gtex, wall);
			if (o.glassGable) { ctx.fillStyle = G.night ? G.glow('#ffd890', 0.85) : c('#8ab0c8'); ctx.beginPath(); ctx.moveTo(0.04, 0.3); ctx.lineTo(u1 - u0 - 0.04, 0.3); ctx.lineTo(hd, rh - 1.5); ctx.closePath(); ctx.fill(); ctx.fillStyle = c('#1e1e1e'); for (let t = 0.04; t < u1 - u0 - 0.03; t += 0.05) ctx.fillRect(t, 0.3, 0.006, rh); }
			ctx.restore();
			if (o.attic !== false && !o.glassGable && rh > 6) win(A, hd - 0.035, rh * 0.22, 0.07, Math.min(4.2, rh * 0.38), { frame: trim, panes: [2, 1], curtain: false, lit: 0.3, sill: false, arch: o.archAttic });
		});
		A.poly([P(um, V0, zr), P(um, V1, zr), P(U1, V1, ze), P(U1, V0, ze)], c(col, -0.27));
		slopeTex(A, P(U1, V0, ze), P(U1, V1, ze), P(um, V0, zr), P(um, V1, zr), kind, col, -0.27);
		A.poly([P(U1, V0, ze), P(U1, V1, ze), P(U1, V1, ze - 1.3), P(U1, V0, ze - 1.3)], c(trim, -0.26));
		A.poly([P(U0, V1, ze), P(um, V1, zr), P(U1, V1, ze), P(U1, V1, ze - 1.3), P(um, V1, zr - 1.3), P(U0, V1, ze - 1.3)], c(trim, 0));
		A.line(P(um, V0, zr + 0.3), P(um, V1, zr + 0.3), c(col, -0.42), 1.2);
		return { um, hd, zr, ze };
	}
	function hip(A, u0, v0, u1, v1, z, rh, col, o) {
		o = o || {};
		const P = A.P, ctx = A.ctx;
		const ov = o.ov === undefined ? 0.045 : o.ov, kind = o.kind || 'asph', trim = o.trim || '#f3f0e8';
		const U0 = u0 - ov, V0 = v0 - ov, U1 = u1 + ov, V1 = v1 + ov, ze = z - 0.8;
		const ins = Math.min(U1 - U0, V1 - V0) / 2;
		rh = Math.min(rh, ins * 40);
		const zr = z + rh;
		A.track(u0, v0, u1, v1, zr);
		const a = P(U0 + ins, V0 + ins, zr), b = P(U1 - ins, V0 + ins, zr), cc = P(U1 - ins, V1 - ins, zr), d = P(U0 + ins, V1 - ins, zr);
		if (rh < 30 * ins) {
			A.poly([P(U0, V0, ze), P(U1, V0, ze), b, a], c(col, -0.24));
			A.poly([P(U0, V0, ze), a, d, P(U0, V1, ze)], c(col, -0.04));
			slopeTex(A, P(U0, V0, ze), P(U0, V1, ze), a, d, kind, col, -0.04);
		}
		const g = ctx.createLinearGradient(d[0], d[1], d[0], P(U0, V1, ze)[1]); g.addColorStop(0, c(col, 0)); g.addColorStop(1, c(col, 0.16));
		A.poly([P(U0, V1, ze), d, cc, P(U1, V1, ze)], g);
		slopeTex(A, P(U0, V1, ze), P(U1, V1, ze), d, cc, kind, col, 0.08);
		A.poly([P(U1, V1, ze), cc, b, P(U1, V0, ze)], c(col, -0.27));
		slopeTex(A, P(U1, V1, ze), P(U1, V0, ze), cc, b, kind, col, -0.27);
		A.poly([P(U0, V1, ze), P(U1, V1, ze), P(U1, V1, ze - 1.2), P(U0, V1, ze - 1.2)], c(trim, -0.02));
		A.poly([P(U1, V1, ze), P(U1, V0, ze), P(U1, V0, ze - 1.2), P(U1, V1, ze - 1.2)], c(trim, -0.26));
		const hl = c(col, 0.28, 0.9);
		A.line(P(U0, V1, ze), d, hl, 0.7); A.line(P(U1, V1, ze), cc, hl, 0.7); A.line(P(U1, V0, ze), b, c(col, -0.1), 0.6); A.line(d, cc, hl, 0.9); A.line(a, d, c(col, 0.2), 0.6); A.line(b, cc, c(col, 0.0), 0.7);
		return { zr };
	}
	// 單斜屋頂（高側在後 v0）
	function shedRoof(A, u0, v0, u1, v1, zf, zb, col, wall, o) {
		o = o || {};
		const P = A.P, ctx = A.ctx, ov = 0.035;
		A.track(u0, v0, u1, v1, zb);
		A.poly([P(u1, v0, zf), P(u1, v0, zb), P(u1, v1, zf)], c(wall, -0.28));
		A.faceR(u1, v0, zf, () => {
			ctx.save(); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, zb - zf); ctx.lineTo(v1 - v0, 0); ctx.closePath(); ctx.clip();
			if (o.tex) siding(A, v1 - v0, zb - zf, o.tex, wall);
			if (o.clere) win(A, 0.03, 0.8, (v1 - v0) * 0.55, (zb - zf) * 0.5, { frame: '#1e1e1e', panes: [3, 1], curtain: false, sill: false });
			ctx.restore();
		});
		const slope = (zb - zf) / (v1 - v0);
		const Z = v => zf + (v1 - v) * slope;
		const pts = [P(u0 - ov, v0 - ov, Z(v0 - ov)), P(u1 + ov, v0 - ov, Z(v0 - ov)), P(u1 + ov, v1 + ov, Z(v1 + ov)), P(u0 - ov, v1 + ov, Z(v1 + ov))];
		A.poly(pts, c(col, 0.06));
		slopeTex(A, pts[3], pts[2], pts[0], pts[1], o.kind || 'metal', col, 0.06);
		A.poly([pts[3], pts[2], [pts[2][0], pts[2][1] + 1.2], [pts[3][0], pts[3][1] + 1.2]], c(o.trim || '#1e1e1e'));
		A.poly([pts[1], pts[2], [pts[2][0], pts[2][1] + 1.2], [pts[1][0], pts[1][1] + 1.2]], c(o.trim || '#1e1e1e', -0.2));
	}
	// 老虎窗（位於沿 u 山牆的前坡）
	function dormer(A, r, u0r, v0r, v1r, uc, w, dh, col, wall, o) {
		o = o || {};
		const P = A.P, ctx = A.ctx;
		const { vm, hd, zr } = r;
		const rh = zr - r.zBase;
		const zAt = v => zr - rh * (v - vm) / hd;
		const vf = vm + hd * 0.72, zb = zAt(vf), zt = zb + dh, drh = w * 30;
		const vBack = v => vm + hd * (zr - v) / rh;
		const vb2 = Math.max(vm, vBack(zt)), vb1 = Math.max(vm, vBack(zt + drh));
		const a = uc - w / 2, b = uc + w / 2, o2 = 0.02;
		A.poly([P(b, vf, zb), P(b, vf, zt), P(b, vb2, zt)], c(wall, -0.3));
		A.poly([P(a, vf, zb), P(b, vf, zb), P(b, vf, zt), P(a, vf, zt)], c(wall, 0));
		A.faceL(a, vf, zb, () => {
			if (o.tex) siding(A, w, dh, o.tex, wall);
			win(A, w * 0.18, 1.2, w * 0.64, dh - 2.2, { frame: o.trim || '#f3f0e8', panes: [2, 2], sill: false, lit: 0.5 });
		});
		A.poly([P(a, vf, zt), P(b, vf, zt), P(uc, vf, zt + drh)], c(wall, 0.02));
		if (drh < 30 * w / 2) A.poly([P(a - o2, vf + o2, zt - 0.5), P(uc, vf + o2, zt + drh), P(uc, vb1, zt + drh), P(a - o2, vb2, zt - 0.5)], c(col, 0.0));
		A.poly([P(uc, vf + o2, zt + drh), P(b + o2, vf + o2, zt - 0.5), P(b + o2, vb2, zt - 0.5), P(uc, vb1, zt + drh)], c(col, -0.27));
		A.line(P(a - o2, vf + o2, zt - 0.5), P(uc, vf + o2, zt + drh), c(o.trim || '#f3f0e8'), 0.9);
		A.line(P(uc, vf + o2, zt + drh), P(b + o2, vf + o2, zt - 0.5), c(o.trim || '#f3f0e8', -0.1), 0.9);
	}
	function chimney(A, u, v, zb, zt, col, tex) {
		col = col || '#9a5040';
		A.box(u, v, u + 0.075, v + 0.075, zb, zt, { base: col }, { noAO: true, wl: (L, H) => siding(A, L, H, tex || 'brick', col), wr: (L, H) => siding(A, L, H, tex || 'brick', col) });
		A.box(u - 0.01, v - 0.01, u + 0.085, v + 0.085, zt, zt + 1.3, { base: '#8c8a84' }, { noAO: true });
		A.cyl(u + 0.025, v + 0.03, 0.011, zt + 1.3, zt + 3.4, '#b0603e', { hole: true });
		A.cyl(u + 0.055, v + 0.045, 0.011, zt + 1.3, zt + 2.8, '#b0603e', { hole: true });
	}
	function flatRoof(A, u0, v0, u1, v1, z, col, o) { LB.roof(A, u0, v0, u1, v1, z, col, Object.assign({ kit: 'none', stair: false }, o || {})); }

	// ---------- 構件 ----------
	function porch(A, u0, u1, vw, d, Hw, o) {
		o = o || {};
		const P = A.P, ctx = A.ctx;
		const fz = o.floor === undefined ? 2 : o.floor, vf = vw + d, Hf = Hw - (o.drop === undefined ? 2.6 : o.drop);
		const col = o.col || '#f6f3ec', deck = o.deck || '#a88a68';
		A.box(u0, vw, u1, vf, 0, fz, { base: deck }, { noAO: true, wl: (L, H) => { ctx.fillStyle = c('#3a3028', 0, 0.45); for (let x = 0.012; x < L; x += 0.028) ctx.fillRect(x, 0.2, 0.012, H - 0.8); }, wr: (L, H) => { ctx.fillStyle = c('#3a3028', 0, 0.45); for (let x = 0.012; x < L; x += 0.028) ctx.fillRect(x, 0.2, 0.012, H - 0.8); } });
		for (let t = u0 + 0.02; t < u1; t += 0.025) A.line(P(t, vw, fz), P(t, vf, fz), c(deck, -0.18, 0.5), 0.25);
		const us = o.stair === undefined ? (u0 + u1) / 2 : o.stair, sw = 0.06;
		const n = o.cols || Math.max(2, Math.round((u1 - u0) / 0.15) + 1);
		const posts = [];
		for (let i = 0; i < n; i++) posts.push(u0 + 0.016 + (u1 - u0 - 0.032) * i / (n - 1));
		const rc = o.railCol || col;
		const rail = (a, b) => {
			if (b - a < 0.02) return;
			for (let t = a + 0.014; t < b - 0.004; t += 0.02) A.line(P(t, vf - 0.012, fz + 0.5), P(t, vf - 0.012, fz + 3.3), c(rc, -0.08), 0.32);
			A.line(P(a, vf - 0.012, fz + 3.4), P(b, vf - 0.012, fz + 3.4), c(rc, 0), 0.75);
			A.line(P(a, vf - 0.012, fz + 0.5), P(b, vf - 0.012, fz + 0.5), c(rc, -0.1), 0.5);
		};
		if (o.rail !== false) {
			for (let i = 0; i < n - 1; i++) { const a = posts[i], b = posts[i + 1]; if (us > a - 0.01 && us < b + 0.01) { rail(a, us - sw - 0.005); rail(us + sw + 0.005, b); } else rail(a, b); }
			for (let t = vw + 0.02; t < vf - 0.01; t += 0.02) A.line(P(u1 - 0.012, t, fz + 0.5), P(u1 - 0.012, t, fz + 3.3), c(rc, -0.3), 0.32);
			A.line(P(u1 - 0.012, vw, fz + 3.4), P(u1 - 0.012, vf, fz + 3.4), c(rc, -0.28), 0.7);
		}
		for (const u of posts) {
			if (o.pier) A.box(u - 0.018, vf - 0.03, u + 0.018, vf, fz, fz + 3.5, { base: o.pier }, { noAO: true, wl: (L, H) => siding(A, L, H, 'stone', o.pier), wr: (L, H) => siding(A, L, H, 'stone', o.pier) });
			if (o.square) A.box(u - (o.thick || 0.01), vf - 0.012 - (o.thick || 0.01) * 2, u + (o.thick || 0.01), vf - 0.012, fz + (o.pier ? 3.5 : 0), Hf, { base: col }, { noAO: true, noTop: true });
			else A.cyl(u, vf - 0.016, o.thick || 0.011, fz + (o.pier ? 3.5 : 0), Hf, col, { noTop: true });
		}
		for (let i = 0; i < 2; i++) A.box(us - sw, vf + i * 0.028, us + sw, vf + (i + 1) * 0.028, 0, fz * (2 - i) / 3 + 0.01, { base: o.stepCol || '#c4bcae' }, { noAO: true });
		if (o.roof === 'gable') gable(A, u0 - 0.005, vw - 0.03, u1 + 0.005, vf, Hf, o.rh || 6, o.roofCol, false, o.wall || col, { ov: 0.03, kind: o.kind, gtex: o.gtex, trim: o.trim });
		else if (o.roof !== 'none') {
			const U0 = u0 - 0.022, U1 = u1 + 0.022, V1 = vf + 0.03;
			A.track(u0, vw, u1, vf, Hw);
			const top = [P(U0, vw, Hw), P(U1, vw, Hw), P(U1, V1, Hf), P(U0, V1, Hf)];
			A.poly(top, c(o.roofCol, 0.1));
			slopeTex(A, P(U0, V1, Hf), P(U1, V1, Hf), P(U0, vw, Hw), P(U1, vw, Hw), o.kind || 'asph', o.roofCol, 0.1);
			A.poly([P(U0, V1, Hf), P(U1, V1, Hf), P(U1, V1, Hf - 1.4), P(U0, V1, Hf - 1.4)], c(o.trim || col, 0));
			A.poly([P(U1, vw, Hw), P(U1, V1, Hf), P(U1, V1, Hf - 1.4), P(U1, vw, Hw - 1.4)], c(o.trim || col, -0.28));
		}
	}
	function bay(A, u0, u1, vw, d, z0, z1, col, roofCol, wo) {
		const P = A.P;
		A.box(u0, vw, u1, vw + d, z0, z1, { base: col }, { noAO: z0 > 0, noTop: true, wl: (L, H) => win(A, 0.016, 2.4, L - 0.032, H - 4.6, Object.assign({}, wo, { shut: null, panes: [3, 2] })), wr: (L, H) => win(A, 0.008, 2.4, L - 0.016, H - 4.6, Object.assign({}, wo, { shut: null, panes: [1, 2] })) });
		const U0 = u0 - 0.012, U1 = u1 + 0.012, V1 = vw + d + 0.018;
		A.poly([P(U0, vw, z1 + 3), P(U1, vw, z1 + 3), P(U1, V1, z1), P(U0, V1, z1)], c(roofCol, 0.12));
		A.poly([P(U1, vw, z1 + 3), P(U1, V1, z1), P(U1, V1, z1 - 0.9), P(U1, vw, z1 + 2.1)], c(roofCol, -0.3));
		A.poly([P(U0, V1, z1), P(U1, V1, z1), P(U1, V1, z1 - 0.9), P(U0, V1, z1 - 0.9)], c('#f3f0e8'));
	}
	function garageDoor(A, x, w, h, col, k) {
		const ctx = A.ctx; k = k || 0;
		ctx.fillStyle = c('#f3f0e8', k); ctx.fillRect(x - 0.02, 0, w + 0.04, h + 1);
		ctx.fillStyle = c(col || '#ece8e0', k - 0.04); ctx.fillRect(x, 0, w, h);
		for (let y = h / 4; y < h - 0.1; y += h / 4) { ctx.fillStyle = c(col || '#ece8e0', k - 0.25, 0.8); ctx.fillRect(x, y - 0.2, w, 0.35); }
		ctx.fillStyle = c(col || '#ece8e0', k - 0.12, 0.6);
		for (let y = 0.4; y < h - 0.4; y += h / 4) for (let xx = x + 0.012; xx < x + w - 0.02; xx += w / 4) ctx.fillRect(xx, y, w / 4 - 0.024, h / 4 - 1);
		ctx.fillStyle = G.night ? G.glow('#ffd88a', 0.6) : c('#a8c4d4', k);
		for (let xx = x + 0.015; xx < x + w - 0.02; xx += w / 4) ctx.fillRect(xx, h * 0.78, w / 4 - 0.03, h * 0.12);
	}

	// ---------- 庭院 ----------
	function yard(A, col) {
		const ctx = A.ctx, R = A.R, P = A.P;
		col = col || '#7db457';
		A.quad(0, 0, 1, 1, 0, c(col));
		for (let i = 0; i < 10; i++) if (i & 1) A.quad(i / 10, 0, (i + 1) / 10, 1, 0, 'rgba(255,255,255,0.045)');
		for (let i = 0; i < 170; i++) { const [x, y] = P(R(), R(), 0); ctx.fillStyle = c(col, (R() - 0.5) * 0.35, 0.7); ctx.fillRect(x - 0.3, y - 1.3, 0.6, 1.3); }
		A.quad(0, 0.975, 1, 1, 0, c('#cfc9bb'));
	}
	function drive(A, u0, v0, u1, v1, col) {
		col = col || '#cdc8be';
		A.quad(u0, v0, u1, v1, 0, c(col));
		for (let v = v0 + 0.14; v < v1; v += 0.14) A.line(A.P(u0, v), A.P(u1, v), c(col, -0.15, 0.7), 0.3);
		A.line(A.P((u0 + u1) / 2, v0), A.P((u0 + u1) / 2, v1), c(col, -0.12, 0.5), 0.25);
		const [x, y] = A.P((u0 + u1) / 2, v0 + (v1 - v0) * 0.35); A.ctx.fillStyle = 'rgba(40,40,40,0.12)'; A.ctx.beginPath(); A.ctx.ellipse(x, y, 3, 1.3, 0, 0, 7); A.ctx.fill();
	}
	function walkway(A, u, v0, v1, w, col) {
		const R = A.R;
		for (let v = v0; v < v1 - 0.01; v += 0.045) A.quad(u - w / 2, v + 0.004, u + w / 2, v + 0.04, 0, c(col || '#d9cfba', (R() - 0.5) * 0.1));
	}
	function stones(A, u, v0, v1) {
		const R = A.R, ctx = A.ctx;
		for (let v = v0; v < v1; v += 0.055) { const [x, y] = A.P(u + (R() - 0.5) * 0.03, v, 0); ctx.fillStyle = c('#c8c0b0', (R() - 0.5) * 0.15); ctx.beginPath(); ctx.ellipse(x, y, 2.2, 1.1, 0, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.beginPath(); ctx.ellipse(x, y + 0.4, 2.2, 1.0, 0, 0, Math.PI); ctx.fill(); }
	}
	function bed(A, u0, v0, u1, v1, o) {
		o = o || {};
		const R = A.R, ctx = A.ctx;
		A.quad(u0, v0, u1, v1, 0, c(o.mulch || '#6e4c34'));
		for (let i = 0; i < (u1 - u0) * (v1 - v0) * 600; i++) { const [x, y] = A.P(u0 + R() * (u1 - u0), v0 + R() * (v1 - v0), 0); ctx.fillStyle = c('#6e4c34', (R() - 0.5) * 0.4, 0.8); ctx.fillRect(x, y, 0.8, 0.5); }
		A.line(A.P(u0, v1), A.P(u1, v1), c('#d8d0c0'), 0.6);
		const n = Math.max(2, Math.round(Math.max(u1 - u0, v1 - v0) / 0.07));
		for (let i = 0; i < n; i++) {
			const u = u0 + (u1 - u0) * (i + 0.5) / n, v = v0 + (v1 - v0) * (0.3 + R() * 0.4);
			if (R() < 0.55) A.bush(u, v, 0.42 + R() * 0.2, ['#3f8a3e', '#5a9a46', '#4a8a5a', '#6a9a3a'][(R() * 4) | 0]);
			else { const [x, y] = A.P(u, v, 0); for (let j = 0; j < 7; j++) { ctx.fillStyle = c(['#e85a7a', '#f4d03f', '#ffffff', '#e8743b', '#b07ae8', '#ff9ac0'][(R() * 6) | 0]); ctx.beginPath(); ctx.arc(x + (R() - 0.5) * 4, y - 0.6 - R() * 2, 0.7, 0, 7); ctx.fill(); } ctx.fillStyle = c('#3f7a36'); ctx.fillRect(x - 1.5, y - 0.6, 3, 0.6); }
		}
	}
	function picketU(A, v, u0, u1, col, h) {
		col = col || '#f6f3ec'; h = h || 3.6;
		const P = A.P;
		A.line(P(u0, v + 0.006, 0), P(u1, v + 0.006, 0), 'rgba(0,0,0,0.18)', 0.8);
		for (let t = u0; t <= u1 + 0.001; t += 0.024) { const [x, y] = P(t, v, 0); A.line([x, y], [x, y - h], c(col, -0.04), 0.75); A.line([x - 0.35, y - h], [x, y - h - 0.8], c(col, 0.05), 0.5); }
		A.line(P(u0, v, h * 0.75), P(u1, v, h * 0.75), c(col, -0.12), 0.55); A.line(P(u0, v, h * 0.3), P(u1, v, h * 0.3), c(col, -0.12), 0.55);
	}
	function picketV(A, u, v0, v1, col, h) {
		col = col || '#f6f3ec'; h = h || 3.6;
		const P = A.P;
		for (let t = v0; t <= v1 + 0.001; t += 0.024) { const [x, y] = P(u, t, 0); A.line([x, y], [x, y - h], c(col, -0.28), 0.75); }
		A.line(P(u, v0, h * 0.75), P(u, v1, h * 0.75), c(col, -0.35), 0.55); A.line(P(u, v0, h * 0.3), P(u, v1, h * 0.3), c(col, -0.35), 0.55);
	}
	function ironU(A, v, u0, u1, h) {
		const P = A.P; h = h || 3.4;
		for (let t = u0; t <= u1 + 0.001; t += 0.016) { const [x, y] = P(t, v, 0); A.line([x, y], [x, y - h], c('#1e1e1e'), 0.4); }
		A.line(P(u0, v, h), P(u1, v, h), c('#1e1e1e'), 0.6); A.line(P(u0, v, 0.6), P(u1, v, 0.6), c('#1e1e1e'), 0.5);
		for (let t = u0; t <= u1; t += 0.12) { const [x, y] = P(t, v, 0); A.ctx.fillStyle = c('#1e1e1e'); A.ctx.fillRect(x - 0.6, y - h - 1, 1.2, h + 1); }
	}
	function railU(A, v, u0, u1) { // 木頭分軌圍籬
		const P = A.P;
		for (let t = u0; t <= u1 + 0.001; t += 0.1) { const [x, y] = P(t, v, 0); A.line([x, y], [x, y - 4.5], c('#8a6a4a'), 1); }
		A.line(P(u0, v, 4), P(u1, v, 4), c('#9a7a5a'), 0.8); A.line(P(u0, v, 2), P(u1, v, 2), c('#9a7a5a'), 0.8);
	}
	function hedge(A, u0, v0, u1, v1, h, col) {
		col = col || '#3f7d38';
		const R = A.R, ctx = A.ctx;
		const leaf = (L, H) => { for (let i = 0; i < L * H * 18; i++) { ctx.fillStyle = c(col, shadeK(A) + (R() - 0.5) * 0.4, 0.8); ctx.fillRect(R() * L, R() * H, 0.022, 0.9); } };
		A.box(u0, v0, u1, v1, 0, h, { base: col }, { noAO: true, wl: leaf, wr: leaf });
		for (let i = 0; i < (u1 - u0) * (v1 - v0) * 1800 + 6; i++) { const [x, y] = A.P(u0 + R() * (u1 - u0), v0 + R() * (v1 - v0), h); ctx.fillStyle = c(col, 0.15 + (R() - 0.5) * 0.3, 0.85); ctx.beginPath(); ctx.arc(x, y, 0.6, 0, 7); ctx.fill(); }
	}
	function mailbox(A, u, v, col) {
		const [x, y] = A.P(u, v, 0), ctx = A.ctx;
		ctx.fillStyle = c('#6a5040'); ctx.fillRect(x - 0.4, y - 4.6, 0.8, 4.6);
		ctx.fillStyle = c(col || '#2a3a4a'); ctx.beginPath(); ctx.moveTo(x - 1.8, y - 4.2); ctx.lineTo(x + 1.6, y - 5.2); ctx.lineTo(x + 1.6, y - 7); ctx.quadraticCurveTo(x - 0.1, y - 8, x - 1.8, y - 6.2); ctx.closePath(); ctx.fill();
		ctx.fillStyle = c('#d03a2a'); ctx.fillRect(x + 1.2, y - 8, 0.5, 2.2);
	}
	function lampPost(A, u, v, h) {
		const [x, y] = A.P(u, v, 0), ctx = A.ctx; h = h || 9;
		ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(x + 1.5, y + 0.3, 2, 0.7, 0, 0, 7); ctx.fill();
		ctx.fillStyle = c('#2a2a2a'); ctx.fillRect(x - 0.4, y - h, 0.8, h);
		ctx.fillStyle = G.night ? G.glow('#ffe6a8') : c('#e8e2cc'); ctx.fillRect(x - 1.1, y - h - 2.2, 2.2, 2.2);
		ctx.fillStyle = c('#1a1a1a'); ctx.beginPath(); ctx.moveTo(x - 1.5, y - h - 2.2); ctx.lineTo(x, y - h - 3.5); ctx.lineTo(x + 1.5, y - h - 2.2); ctx.closePath(); ctx.fill();
		if (G.night) { const g = ctx.createRadialGradient(x, y - h - 1, 0, x, y - h - 1, 7); g.addColorStop(0, 'rgba(255,225,160,0.45)'); g.addColorStop(1, 'rgba(255,225,160,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - h - 1, 7, 0, 7); ctx.fill(); }
	}
	function shed(A, u0, v0, u1, v1, col, roofc) {
		A.box(u0, v0, u1, v1, 0, 6, { base: col }, { wl: (L, H) => { siding(A, L, H, 'batten', col); A.ctx.fillStyle = c(col, -0.3); A.ctx.fillRect(L * 0.3, 0, L * 0.4, 4.6); A.ctx.fillStyle = c('#f3f0e8'); A.ctx.fillRect(L * 0.3, 2.2, L * 0.4, 0.3); }, wr: (L, H) => siding(A, L, H, 'batten', col) });
		gable(A, u0, v0, u1, v1, 6, 3.5, roofc, false, col, { ov: 0.02, attic: false });
	}
	function swing(A, u, v) {
		const P = A.P;
		const a = P(u - 0.08, v, 0), b = P(u + 0.08, v, 0);
		for (const p of [a, b]) { A.line([p[0] - 1.6, p[1]], [p[0], p[1] - 9], c('#c0392b'), 0.7); A.line([p[0] + 1.6, p[1]], [p[0], p[1] - 9], c('#c0392b'), 0.7); }
		A.line([a[0], a[1] - 9], [b[0], b[1] - 9], c('#c0392b'), 0.9);
		for (const t of [0.35, 0.65]) { const p = lerp(a, b, t); A.line([p[0], p[1] - 9], [p[0], p[1] - 2.5], c('#555'), 0.3); A.ctx.fillStyle = c('#f1c40f'); A.ctx.fillRect(p[0] - 1, p[1] - 2.7, 2, 0.7); }
	}
	function trampoline(A, u, v) {
		const [x, y] = A.P(u, v, 0), ctx = A.ctx;
		ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.beginPath(); ctx.ellipse(x + 1, y + 1, 9, 4.5, 0, 0, 7); ctx.fill();
		ctx.strokeStyle = c('#777'); ctx.lineWidth = 0.5;
		for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * 8, y + Math.sin(a) * 4); ctx.lineTo(x + Math.cos(a) * 8, y + Math.sin(a) * 4 - 3); ctx.stroke(); }
		ctx.fillStyle = c('#2f6fd0'); ctx.beginPath(); ctx.ellipse(x, y - 3, 8.5, 4.2, 0, 0, 7); ctx.fill();
		ctx.fillStyle = c('#1a1a1a'); ctx.beginPath(); ctx.ellipse(x, y - 3, 7, 3.4, 0, 0, 7); ctx.fill();
	}
	function bbq(A, u, v) { const [x, y] = A.P(u, v, 0), ctx = A.ctx; ctx.fillStyle = c('#1e1e1e'); ctx.fillRect(x - 0.3, y - 3, 0.6, 3); ctx.beginPath(); ctx.ellipse(x, y - 3.4, 1.8, 1.2, 0, 0, 7); ctx.fill(); }
	function umbrella(A, u, v, col) {
		const [x, y] = A.P(u, v, 0), ctx = A.ctx;
		ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.beginPath(); ctx.ellipse(x + 3, y + 0.5, 6, 2.6, 0, 0, 7); ctx.fill();
		ctx.fillStyle = c('#f4f2ec'); ctx.beginPath(); ctx.ellipse(x, y - 2, 2.6, 1.2, 0, 0, 7); ctx.fill();
		ctx.fillStyle = c('#888'); ctx.fillRect(x - 0.25, y - 9, 0.5, 9);
		const g = ctx.createLinearGradient(x - 6, 0, x + 6, 0); g.addColorStop(0, c(col || '#e8743b', 0.2)); g.addColorStop(1, c(col || '#e8743b', -0.3));
		ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 6.5, y - 8); ctx.quadraticCurveTo(x, y - 12.5, x + 6.5, y - 8); ctx.quadraticCurveTo(x, y - 9, x - 6.5, y - 8); ctx.fill();
	}
	function lounger(A, u, v) { A.box(u - 0.025, v - 0.06, u + 0.025, v + 0.06, 0.6, 1.6, { base: '#f4f2ec' }, { noAO: true }); A.box(u - 0.025, v - 0.06, u + 0.025, v - 0.02, 1.6, 3.4, { base: '#f4f2ec' }, { noAO: true }); }
	function pool(A, u0, v0, u1, v1, o) {
		o = o || {};
		const ctx = A.ctx, P = A.P;
		A.quad(u0 - 0.03, v0 - 0.03, u1 + 0.03, v1 + 0.03, 0, c(o.deck || '#e8e2d6'));
		A.poly([P(u0, v0, 0), P(u1, v0, 0), P(u1, v0, -3), P(u0, v0, -3)], c('#4aa0c0'));
		A.poly([P(u0, v0, 0), P(u0, v1, 0), P(u0, v1, -3), P(u0, v0, -3)], c('#3a90b0'));
		const g = ctx.createLinearGradient(...P(u0, v0, -3), ...P(u1, v1, -3)); g.addColorStop(0, c('#4ad0e8')); g.addColorStop(1, c('#1f9ac8'));
		A.poly([P(u0, v0, -3), P(u1, v0, -3), P(u1, v1, -3), P(u0, v1, -3)], g);
		const R = A.R;
		for (let i = 0; i < 10; i++) { const [x, y] = P(u0 + R() * (u1 - u0), v0 + R() * (v1 - v0), -3); ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 0.4; ctx.beginPath(); ctx.moveTo(x - 2, y); ctx.quadraticCurveTo(x, y - 0.8, x + 2, y); ctx.stroke(); }
		A.line(P(u0, v0, 0), P(u1, v0, 0), c('#ffffff'), 0.5); A.line(P(u0, v0, 0), P(u0, v1, 0), c('#ffffff'), 0.5);
		const [lx, ly] = P(u1 - 0.03, v0 + 0.02, 0); A.line([lx, ly], [lx, ly - 3], c('#c0c0c0'), 0.5); A.line([lx + 1.5, ly + 0.6], [lx + 1.5, ly - 2.4], c('#c0c0c0'), 0.5);
	}
	function veg(A, u0, v0, u1, v1) {
		const ctx = A.ctx, R = A.R;
		for (let u = u0; u < u1 - 0.01; u += 0.06) {
			A.box(u, v0, u + 0.045, v1, 0, 1.6, { base: '#9a7a5a' }, { noAO: true });
			for (let v = v0 + 0.02; v < v1; v += 0.03) { const [x, y] = A.P(u + 0.022, v, 1.6); ctx.fillStyle = c(['#4a9a46', '#6aaa3a', '#3a8a4a'][(R() * 3) | 0]); ctx.beginPath(); ctx.arc(x, y - 0.8, 1.1, 0, 7); ctx.fill(); if (R() < 0.25) { ctx.fillStyle = c('#e04030'); ctx.fillRect(x, y - 1.2, 0.6, 0.6); } }
		}
	}
	function clothes(A, u0, u1, v) {
		const P = A.P, R = A.R;
		const a = P(u0, v, 0), b = P(u1, v, 0);
		A.line(a, [a[0], a[1] - 7], c('#888'), 0.6); A.line(b, [b[0], b[1] - 7], c('#888'), 0.6);
		A.line([a[0], a[1] - 7], [b[0], b[1] - 7], c('#ccc'), 0.3);
		for (let t = 0.12; t < 0.9; t += 0.16) { const p = lerp([a[0], a[1] - 7], [b[0], b[1] - 7], t); A.ctx.fillStyle = c(['#ffffff', '#e85a7a', '#5a8ae8', '#f4d03f', '#7ac07a'][(R() * 5) | 0]); A.ctx.fillRect(p[0] - 0.8, p[1], 1.6, 2.2 + R()); }
	}
	function hoop(A, u, v) {
		const [x, y] = A.P(u, v, 0), ctx = A.ctx;
		ctx.fillStyle = c('#555'); ctx.fillRect(x - 0.4, y - 13, 0.8, 13);
		ctx.fillStyle = c('#f4f4f4'); ctx.fillRect(x - 3, y - 16, 4.2, 3.2);
		ctx.strokeStyle = c('#e05a20'); ctx.lineWidth = 0.6; ctx.beginPath(); ctx.ellipse(x - 2.6, y - 13.4, 1.3, 0.5, 0, 0, 7); ctx.stroke();
	}
	function bins(A, u, v) { A.box(u, v, u + 0.03, v + 0.03, 0, 3, { base: '#2a6a3a' }, { noAO: true }); A.box(u + 0.035, v, u + 0.065, v + 0.03, 0, 3, { base: '#2a5aa0' }, { noAO: true }); }
	function grasses(A, u, v, s) {
		const [x, y] = A.P(u, v, 0), ctx = A.ctx, R = A.R;
		ctx.strokeStyle = c('#a8b86a'); ctx.lineWidth = 0.35;
		for (let i = 0; i < 9; i++) { const a = (R() - 0.5) * 1.4; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + a * 2 * s, y - 3 * s, x + a * 3.5 * s, y - (4 + R() * 2) * s); ctx.stroke(); }
	}
	function agave(A, u, v) {
		const [x, y] = A.P(u, v, 0), ctx = A.ctx;
		ctx.fillStyle = c('#6a9a8a');
		for (let i = 0; i < 7; i++) { const a = -Math.PI * (0.1 + 0.8 * i / 6); ctx.beginPath(); ctx.moveTo(x - 0.6, y); ctx.lineTo(x + Math.cos(a) * 4, y + Math.sin(a) * 4); ctx.lineTo(x + 0.6, y); ctx.closePath(); ctx.fill(); }
	}
	function boulder(A, u, v, s) { const [x, y] = A.P(u, v, 0), ctx = A.ctx; const g = ctx.createRadialGradient(x - s, y - s * 1.5, 0.2, x, y - s * 0.6, s * 2.2); g.addColorStop(0, c('#c8c0b4')); g.addColorStop(1, c('#7a7268')); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y - s * 0.5, s * 2, s * 1.2, 0, Math.PI, 0); ctx.lineTo(x + s * 2, y); ctx.ellipse(x, y - 0.1, s * 2, s * 0.6, 0, 0, Math.PI); ctx.fill(); }
	function car(A, u, v, alongU, col) { A.car(u, v, alongU, col); }
	function bike(A, u, v) { const [x, y] = A.P(u, v, 0), ctx = A.ctx; ctx.strokeStyle = c('#2a2a2a'); ctx.lineWidth = 0.35; ctx.beginPath(); ctx.arc(x - 1.6, y - 1.2, 1.2, 0, 7); ctx.arc(x + 1.6, y - 1.2, 1.2, 0, 7); ctx.stroke(); ctx.strokeStyle = c('#d04030'); ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(x - 1.6, y - 1.2); ctx.lineTo(x, y - 2.8); ctx.lineTo(x + 1.6, y - 1.2); ctx.stroke(); }

	// ================= 古典獨棟 =================
	function cottage(A, R, big) {
		yard(A);
		const wall = pick(SIDING, R), roofc = pick(ROOFS, R), dc = pick(DOORS, R), sh = R() < 0.65 ? pick(SHUT, R) : null;
		const u0 = 0.15, u1 = 0.67, v0 = 0.14, v1 = 0.55, h = big ? 19 : 10.5, rh = big ? 10 : 12.5;
		A.tree(0.07, 0.1, 0.85, R() < 0.3 ? 1 : 0);
		drive(A, 0.75, 0.42, 0.95, 0.975);
		const L = u1 - u0, D = v1 - v0, wo = { shut: sh, panes: [2, 3], flower: !big && R() < 0.6 };
		const fl = [{ z: 3, w: 0.072, h: 5, xs: [0.06, L - 0.132] }];
		const flR = [{ z: 3, w: 0.072, h: 5, xs: [0.08, D - 0.15] }];
		if (big) { fl.push({ z: 12, w: 0.07, h: 4.8, xs: [0.06, L / 2 - 0.035, L - 0.13] }); flR.push({ z: 12, w: 0.07, h: 4.8, xs: [0.08, D - 0.15] }); }
		A.box(u0, v0, u1, v1, 0, h, { base: wall }, {
			noTop: true,
			wl: (L2, H) => facade(A, L2, H, { tex: 'lap', wall, corner: '#f6f3ec', floors: fl, wo, door: { x: L2 / 2 - 0.042, z0: 2, col: dc, side: big } }),
			wr: (L2, H) => facade(A, L2, H, { tex: 'lap', wall, corner: '#f6f3ec', floors: flR, wo: { shut: sh, panes: [2, 3] } }),
		});
		const r = gable(A, u0, v0, u1, v1, h, rh, roofc, true, wall, { gtex: 'shingle' });
		r.zBase = h;
		chimney(A, u1 - 0.14, r.vm - 0.037, r.zr - 3, r.zr + 5);
		if (!big) { dormer(A, r, u0, v0, v1, u0 + 0.13, 0.1, 5.2, roofc, wall, { tex: 'lap' }); dormer(A, r, u0, v0, v1, u1 - 0.13, 0.1, 5.2, roofc, wall, { tex: 'lap' }); }
		porch(A, u0 + 0.02, u1 - 0.02, v1, 0.12, big ? 10 : h - 0.6, { roofCol: roofc });
		const um = (u0 + u1) / 2;
		bed(A, u0 + 0.02, v1 + 0.13, um - 0.08, v1 + 0.19);
		bed(A, um + 0.08, v1 + 0.13, u1 - 0.02, v1 + 0.19);
		walkway(A, um, v1 + 0.18, 0.96, 0.075);
		A.tree(0.06, 0.8, 0.72);
		picketU(A, 0.955, 0.02, um - 0.05); picketU(A, 0.955, um + 0.05, 0.72);
		mailbox(A, um + 0.09, 0.95, pick(SHUT, R));
		if (R() < 0.8) car(A, 0.85, 0.76, false, pick(CARS, R));
		bins(A, 0.71, 0.5);
	}
	function craftsman(A, R, big) {
		yard(A);
		const wall = pick(CRAFT, R), roofc = pick(ROOFS, R), trim = '#ece4cc', dc = pick(['#6a3a20', '#2a4a3a', '#7a2a1a', '#3a2a20'], R);
		const u0 = 0.13, u1 = 0.67, v0 = 0.14, v1 = 0.56, h = big ? 19 : 11, rh = big ? 9 : 7.5;
		drive(A, 0.76, 0.06, 0.93, 0.975);
		A.box(0.74, 0.06, 0.95, 0.28, 0, 8, { base: wall }, { wl: (L, H) => { siding(A, L, H, 'lap', wall); garageDoor(A, 0.03, L - 0.06, 6.2, '#e4dccc', 0); }, wr: (L, H) => siding(A, L, H, 'lap', wall) });
		gable(A, 0.74, 0.06, 0.95, 0.28, 8, 5, roofc, false, wall, { ov: 0.03, trim, gtex: 'shingle' });
		A.tree(0.05, 0.08, 0.8);
		const L = u1 - u0, D = v1 - v0, wo = { frame: trim, panes: [1, 2] };
		const tri = x0 => [x0, x0 + 0.064, x0 + 0.128];
		const fl = [{ z: 3, w: 0.058, h: 5.2, xs: tri(L - 0.235) }];
		const flR = [{ z: 3, w: 0.06, h: 5, xs: [0.07, D - 0.14] }];
		if (big) { fl.push({ z: 12.5, w: 0.065, h: 4.6, xs: [0.07, L / 2 - 0.03, L - 0.14] }); flR.push({ z: 12.5, w: 0.065, h: 4.6, xs: [0.07, D - 0.14] }); }
		A.box(u0, v0, u1, v1, 0, h, { base: wall }, {
			noTop: true,
			wl: (L2, H) => facade(A, L2, H, { tex: big ? 'lap' : 'shingle', wall, base: { h: 3, tex: 'stone', col: '#8a8070' }, floors: fl, wo, band: big ? [10] : null, bandCol: trim, door: { x: 0.12, z0: 2, col: dc, frame: trim, side: true } }),
			wr: (L2, H) => facade(A, L2, H, { tex: big ? 'lap' : 'shingle', wall, base: { h: 3, tex: 'stone', col: '#8a8070' }, floors: flR, wo, band: big ? [10] : null, bandCol: trim }),
		});
		hip(A, u0, v0, u1, v1, h, rh, roofc, { ov: 0.075, trim });
		if (big) { const P = A.P; A.box(u0 + 0.2, v1 - 0.06, u0 + 0.34, v1 + 0.02, h + 1, h + 6, { base: wall }, { noAO: true, wl: (L2, H) => win(A, 0.02, 1, L2 - 0.04, 3.4, { frame: trim, panes: [3, 1], sill: false }) }); hip(A, u0 + 0.2, v1 - 0.06, u0 + 0.34, v1 + 0.02, h + 6, 2.5, roofc, { ov: 0.02, trim }); void P; }
		A.box(u1, v0 + 0.1, u1 + 0.055, v0 + 0.19, 0, h + rh + 3, { base: '#8a7a6a' }, { noAO: false, wl: (L2, H) => siding(A, L2, H, 'stone', '#8a7a6a'), wr: (L2, H) => siding(A, L2, H, 'stone', '#8a7a6a') });
		porch(A, u0 + 0.02, u0 + 0.3, v1, 0.15, big ? 10.5 : h, { roof: 'gable', rh: 6, roofCol: roofc, wall, col: trim, thick: 0.013, square: true, pier: '#8a7a6a', gtex: 'shingle', trim, stair: u0 + 0.16, rail: false });
		bed(A, u0 + 0.32, v1 + 0.02, u1 - 0.02, v1 + 0.08);
		stones(A, u0 + 0.16, v1 + 0.19, 0.96);
		hedge(A, 0.03, 0.9, u0 + 0.11, 0.95, 3);
		hedge(A, u0 + 0.21, 0.9, 0.7, 0.95, 3);
		A.tree(0.6, 0.8, 0.65);
		if (R() < 0.7) car(A, 0.845, 0.62, false, pick(CARS, R));
		mailbox(A, 0.74, 0.95);
	}
	function farmhouse(A, R, big) {
		yard(A, '#82b65a');
		const wall = R() < 0.7 ? '#f4f2ec' : pick(SIDING, R), roofc = pick(['#5a6068', '#7a2a24', '#3a4a5a', '#8a8a88', '#2f4a3a'], R), dc = pick(['#7a2a24', '#2a3a4a', '#2a4a3a'], R);
		const h = big ? 19 : 10.5, rh = 10;
		A.tree(0.06, 0.06, 1.0);
		veg(A, 0.76, 0.06, 0.95, 0.28);
		clothes(A, 0.74, 0.96, 0.36);
		const wo = { shut: R() < 0.5 ? '#2a2a2a' : null, panes: [2, 2] };
		A.box(0.12, 0.12, 0.7, 0.42, 0, h, { base: wall }, {
			noTop: true,
			wl: (L, H) => facade(A, L, H, { tex: 'lap', wall, corner: '#f6f3ec', floors: [{ z: 3, w: 0.07, h: 5.4, xs: [0.06, 0.2] }].concat(big ? [{ z: 12.4, w: 0.065, h: 4.8, xs: [0.06, 0.2] }] : []), wo, door: { x: 0.12, z0: 2, col: dc } }),
			wr: (L, H) => facade(A, L, H, { tex: 'lap', wall, corner: '#f6f3ec', floors: [{ z: 3, w: 0.07, h: 5.4, xs: [0.06, L - 0.13] }].concat(big ? [{ z: 12.4, w: 0.065, h: 4.8, xs: [0.06, L - 0.13] }] : []), wo }),
		});
		const r = gable(A, 0.12, 0.12, 0.7, 0.42, h, rh, roofc, true, wall, { kind: 'metal' });
		chimney(A, 0.2, r.vm - 0.037, r.zr - 3, r.zr + 4, '#a05a44');
		A.box(0.46, 0.42, 0.7, 0.7, 0, h, { base: wall }, {
			noTop: true,
			wl: (L, H) => facade(A, L, H, { tex: 'lap', wall, corner: '#f6f3ec', floors: [{ z: 3, w: 0.12, h: 5.6, xs: [L / 2 - 0.06], o: { panes: [3, 2], shut: null } }].concat(big ? [{ z: 12.4, w: 0.07, h: 4.8, xs: [L / 2 - 0.035] }] : []), wo }),
			wr: (L, H) => facade(A, L, H, { tex: 'lap', wall, corner: '#f6f3ec', floors: [{ z: 3, w: 0.07, h: 5.4, xs: [L / 2 - 0.035] }].concat(big ? [{ z: 12.4, w: 0.07, h: 4.8, xs: [L / 2 - 0.035] }] : []), wo }),
		});
		gable(A, 0.46, 0.4, 0.7, 0.7, h, rh, roofc, false, wall, { kind: 'metal' });
		porch(A, 0.12, 0.46, 0.42, 0.12, big ? 10.4 : h - 0.6, { roofCol: roofc, kind: 'metal', stair: 0.24 });
		bed(A, 0.13, 0.56, 0.2, 0.62); bed(A, 0.29, 0.56, 0.45, 0.62);
		walkway(A, 0.245, 0.6, 0.96, 0.07, '#cbbd9e');
		railU(A, 0.955, 0.02, 0.2); railU(A, 0.955, 0.3, 0.98);
		A.tree(0.9, 0.7, 0.8);
		for (const [u, v] of [[0.6, 0.85], [0.66, 0.88], [0.72, 0.84]]) A.bush(u, v, 0.45, '#7aa83a');
		mailbox(A, 0.33, 0.95, '#7a2a24');
	}
	function tudor(A, R, big) {
		yard(A);
		const brick = pick(BRICK, R), stuc = pick(['#efe6d2', '#e8dcc4', '#f2ecdc'], R), roofc = pick(['#4a4a52', '#5a4a44', '#3f454f'], R), dc = pick(['#4a2a1a', '#2a2a2a', '#5a3a20'], R);
		const h = big ? 18 : 10, rh = big ? 13 : 15;
		A.tree(0.06, 0.08, 0.9, 1);
		const wo = { frame: '#3a2a20', panes: [2, 3], curtain: true, glass: '#8aa8b8' };
		A.box(0.14, 0.14, 0.68, 0.5, 0, h, { base: brick }, {
			noTop: true,
			wl: (L, H) => facade(A, L, H, { tex: 'brick', wall: brick, floors: [{ z: 3, w: 0.07, h: 5, xs: [0.04] }].concat(big ? [{ z: 11.5, w: 0.06, h: 4.4, xs: [0.04, 0.16] }] : []), wo }),
			wr: (L, H) => facade(A, L, H, { tex: 'brick', wall: brick, floors: [{ z: 3, w: 0.07, h: 5, xs: [0.07, L - 0.15] }].concat(big ? [{ z: 11.5, w: 0.06, h: 4.4, xs: [0.07, L - 0.15] }] : []), wo }),
		});
		const r = gable(A, 0.14, 0.14, 0.68, 0.5, h, rh, roofc, true, stuc, { gtex: 'timber', kind: 'slate' });
		chimney(A, 0.18, r.vm - 0.037, r.zr - 4, r.zr + 7, brick);
		// 前凸山牆
		A.box(0.38, 0.5, 0.64, 0.64, 0, h, { base: brick }, {
			noTop: true,
			wl: (L, H) => { siding(A, L, H, 'brick', brick); if (big) { A.ctx.fillStyle = c(stuc, shadeK(A)); A.ctx.fillRect(0, 10, L, H - 10); siding(A, L, H, 'timber', stuc, 10); } win(A, L / 2 - 0.07, 2.6, 0.14, 5.4, Object.assign({}, wo, { panes: [4, 3] })); if (big) win(A, L / 2 - 0.05, 12, 0.1, 4.2, wo); },
			wr: (L, H) => { siding(A, L, H, 'brick', brick); },
		});
		gable(A, 0.38, 0.48, 0.64, 0.64, h, rh + 2, roofc, false, stuc, { gtex: 'timber', kind: 'slate', ov: 0.035, archAttic: true, trim: '#3a2a20' });
		// 入口
		A.box(0.2, 0.5, 0.32, 0.58, 0, 8, { base: brick }, { noTop: true, wl: (L, H) => { siding(A, L, H, 'brick', brick); doorAt(A, L / 2 - 0.035, 0.07, 5.6, { arch: true, col: dc, frame: '#c8b898', lamp: false }); }, wr: (L, H) => siding(A, L, H, 'brick', brick) });
		gable(A, 0.2, 0.49, 0.32, 0.58, 8, 6, roofc, false, stuc, { gtex: 'timber', kind: 'slate', ov: 0.02, attic: false, trim: '#3a2a20' });
		stones(A, 0.26, 0.62, 0.96);
		hedge(A, 0.03, 0.88, 0.2, 0.94, 3.6, '#2f6a32'); hedge(A, 0.32, 0.88, 0.97, 0.94, 3.6, '#2f6a32');
		for (const [u, v] of [[0.14, 0.62], [0.36, 0.7]]) A.bush(u, v, 0.55, '#2f7a3a');
		lampPost(A, 0.35, 0.86, 8);
		A.tree(0.86, 0.6, 0.8, 0, '#4a8a3a');
	}
	function ranch(A, R) {
		yard(A);
		const wall = pick(SIDING, R), roofc = pick(ROOFS, R), brick = pick(BRICK, R), dc = pick(DOORS, R);
		const h = 9, rh = 6;
		A.tree(0.08, 0.08, 0.9);
		drive(A, 0.64, 0.56, 0.9, 0.975);
		swing(A, 0.36, 0.08);
		const wo = { panes: [2, 2], shut: R() < 0.5 ? pick(SHUT, R) : null };
		A.box(0.1, 0.18, 0.62, 0.56, 0, h, { base: wall }, {
			noTop: true,
			wl: (L, H) => facade(A, L, H, { tex: 'lap', wall, base: { h: 3.4, tex: 'brick', col: brick }, floors: [{ z: 3.6, w: 0.18, h: 3.8, xs: [0.04], o: { panes: [3, 1], curtain: true } }, { z: 3.6, w: 0.065, h: 3.8, xs: [L - 0.11] }], wo, door: { x: 0.28, col: dc } }),
			wr: (L, H) => facade(A, L, H, { tex: 'lap', wall, base: { h: 3.4, tex: 'brick', col: brick }, floors: [{ z: 3.6, w: 0.065, h: 3.8, xs: [0.08, L - 0.14] }], wo }),
		});
		gable(A, 0.1, 0.18, 0.62, 0.56, h, rh, roofc, true, wall, { ov: 0.05 });
		A.box(0.62, 0.24, 0.9, 0.56, 0, 8.5, { base: wall }, { noTop: true, wl: (L, H) => { facade(A, L, H, { tex: 'lap', wall, base: { h: 3.4, tex: 'brick', col: brick } }); garageDoor(A, 0.03, L - 0.06, 6.6, '#f0ece4', 0); }, wr: (L, H) => facade(A, L, H, { tex: 'lap', wall, base: { h: 3.4, tex: 'brick', col: brick } }) });
		gable(A, 0.62, 0.24, 0.9, 0.56, 8.5, rh - 1, roofc, true, wall, { ov: 0.04, attic: false });
		chimney(A, 0.2, 0.33, 13, 18, brick);
		bed(A, 0.12, 0.58, 0.36, 0.63);
		walkway(A, 0.42, 0.57, 0.66, 0.06);
		hoop(A, 0.9, 0.6);
		if (R() < 0.85) car(A, 0.77, 0.74, false, pick(CARS, R));
		A.tree(0.22, 0.82, 0.7);
		mailbox(A, 0.62, 0.95);
	}
	function victorian(A, R, big) {
		yard(A);
		const wall = pick(VICT, R), trim = R() < 0.6 ? '#f6f3ec' : pick(['#6a3a5a', '#2a4a5a', '#5a3a2a'], R), roofc = pick(['#4a4048', '#3f4a55', '#5a3a3a', '#3a4a40'], R), dc = pick(DOORS, R);
		const h = big ? 22 : 17, fh = h / 2;
		A.tree(0.9, 0.1, 0.9);
		const wo = { frame: trim, panes: [1, 2], head: trim };
		A.box(0.15, 0.14, 0.62, 0.52, 0, h, { base: wall }, {
			noTop: true,
			wl: (L, H) => facade(A, L, H, { tex: 'lap', wall, corner: trim, band: [fh], bandCol: trim, floors: [{ z: 3, w: 0.06, h: 5.4, xs: [0.24] }, { z: fh + 2.2, w: 0.06, h: 5, xs: [0.24, L - 0.1] }], wo, door: { x: 0.36, z0: 2, col: dc, frame: trim } }),
			wr: (L, H) => facade(A, L, H, { tex: 'lap', wall, corner: trim, band: [fh], bandCol: trim, floors: [{ z: 3, w: 0.06, h: 5.4, xs: [0.08, 0.2] }, { z: fh + 2.2, w: 0.06, h: 5, xs: [0.08, 0.2] }], wo }),
		});
		hip(A, 0.15, 0.14, 0.62, 0.52, h, 10, roofc, { trim, kind: 'slate' });
		chimney(A, 0.3, 0.2, h + 6, h + 15, '#9a5040');
		// 前山牆凸出
		A.box(0.15, 0.52, 0.36, 0.6, 0, h, { base: wall }, { noTop: true, wl: (L, H) => facade(A, L, H, { tex: 'lap', wall, corner: trim, band: [fh], bandCol: trim, floors: [{ z: 3, w: 0.13, h: 5.6, xs: [L / 2 - 0.065], o: Object.assign({}, wo, { panes: [3, 2] }) }, { z: fh + 2.2, w: 0.1, h: 5, xs: [L / 2 - 0.05], o: Object.assign({}, wo, { panes: [2, 2] }) }], wo }), wr: (L, H) => siding(A, L, H, 'lap', wall) });
		gable(A, 0.15, 0.5, 0.36, 0.6, h, 12, roofc, false, wall, { gtex: 'scale', kind: 'slate', trim, archAttic: true });
		porch(A, 0.36, 0.56, 0.52, 0.12, fh + 0.5, { roofCol: roofc, col: trim, stair: 0.42, kind: 'metal' });
		// 塔樓
		const tu = 0.57, tv = 0.55, tr = 0.075, th = h + 4;
		A.cyl(tu, tv, tr, 0, th, wall, { noTop: true });
		const ctx = A.ctx, P = A.P;
		for (const z of [3, fh + 2.2]) for (const k of [-0.5, 0, 0.5]) {
			const [x, y0] = P(tu, tv, z); const rx = tr * TWh, y = y0 + rx / 2 * Math.sqrt(1 - (k * 0.9) ** 2);
			const lt = A.R() < 0.6, ww = 1.3 * Math.sqrt(1 - (k * 0.9) ** 2);
			ctx.fillStyle = c(trim, k * 0.3); ctx.fillRect(x + k * rx * 0.9 - ww - 0.4, y - 5.8, ww * 2 + 0.8, 6.4);
			ctx.fillStyle = G.night ? (lt ? G.glow('#ffcf7a') : c('#1a2536')) : c('#9cc2da', -k * 0.3); ctx.fillRect(x + k * rx * 0.9 - ww, y - 5.4, ww * 2, 5.2);
		}
		A.cyl(tu, tv, tr * 1.08, fh - 0.5, fh + 0.7, trim, { noTop: true });
		const [x, y] = P(tu, tv, th); const rx = tr * 1.25 * TWh, ry = rx / 2;
		const g = ctx.createLinearGradient(x - rx, 0, x + rx, 0); g.addColorStop(0, c(roofc, 0.15)); g.addColorStop(0.4, c(roofc, 0.05)); g.addColorStop(1, c(roofc, -0.35));
		ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - rx, y); ctx.lineTo(x, y - 20); ctx.lineTo(x + rx, y); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI); ctx.closePath(); ctx.fill();
		ctx.strokeStyle = c(roofc, -0.3, 0.5); ctx.lineWidth = 0.3; for (let t = 0.2; t < 1; t += 0.16) { ctx.beginPath(); ctx.ellipse(x, y - 20 * (1 - t) + 0.5, rx * t, ry * t, 0, 0, Math.PI); ctx.stroke(); }
		ctx.strokeStyle = c('#c8a040'); ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(x, y - 20); ctx.lineTo(x, y - 24); ctx.stroke();
		A.track(tu - tr, tv - tr, tu + tr, tv + tr, th + 20);
		bed(A, 0.15, 0.66, 0.34, 0.72); bed(A, 0.5, 0.68, 0.66, 0.74);
		walkway(A, 0.42, 0.7, 0.96, 0.07, '#c8b090');
		ironU(A, 0.955, 0.02, 0.36); ironU(A, 0.955, 0.48, 0.98);
		A.tree(0.84, 0.82, 0.7, 0, '#5a9a4a');
		lampPost(A, 0.5, 0.92, 8);
	}
	const TWh = G.TW * 0.7071;
	function townRow(A, R, modern) {
		yard(A);
		A.quad(0, 0.72, 1, 0.975, 0, c('#d2ccbe'));
		const n = modern ? 4 : 3, u0 = 0.08, u1 = 0.92, w = (u1 - u0) / n, v0 = 0.14, v1 = 0.62;
		const roofc = pick(ROOFS, R);
		for (let i = 0; i < n; i++) {
			const a = u0 + i * w, b = a + w;
			const hh = (modern ? 22 : 19) + ((R() * 3) | 0) * 1.5;
			if (modern) {
				const wall = pick(['#b8654a', '#3a3d42', '#e8e4dc', '#9a6a42', '#c8c0b0', '#5a6a72'], R);
				const tex = wall === '#b8654a' ? 'brick' : wall === '#9a6a42' ? 'wood' : 'panel';
				const fr = '#1e1e1e';
				A.box(a, v0, b, v1, 0, hh, { base: wall }, {
					noTop: true,
					wl: (L, H) => { siding(A, L, H, tex, wall); A.ctx.fillStyle = c('#2a2a2a', shadeK(A), 0.6); A.ctx.fillRect(0.02, 0, 0.07, 7.6); doorAt(A, 0.03, 0.05, 6.6, { modern: true, col: pick(['#c8a060', '#1e1e1e', '#e0e0e0'], R), frame: '#2a2a2a', lamp: true }); win(A, 0.1, 1, L - 0.13, 6.4, { frame: fr, panes: [2, 1], sill: false }); win(A, 0.03, 10.5, L - 0.06, 7, { frame: fr, panes: [3, 1], sill: false }); A.ctx.fillStyle = 'rgba(200,230,240,0.45)'; A.ctx.fillRect(0.03, 10.5, L - 0.06, 2.6); A.ctx.fillStyle = c('#1e1e1e'); A.ctx.fillRect(0.03, 13, L - 0.06, 0.35); },
					wr: (L, H) => siding(A, L, H, tex, wall),
				});
				flatRoof(A, a, v0, b, v1, hh, wall, { kit: 'none' });
				const P = A.P;
				A.poly([P(a + 0.01, v1 - 0.01, hh), P(b - 0.01, v1 - 0.01, hh), P(b - 0.01, v1 - 0.01, hh + 3), P(a + 0.01, v1 - 0.01, hh + 3)], 'rgba(200,230,245,0.4)');
				A.line(P(a + 0.01, v1 - 0.01, hh + 3), P(b - 0.01, v1 - 0.01, hh + 3), c('#cccccc'), 0.5);
				if (R() < 0.6) atZ(A, hh, () => umbrella(A, a + w / 2, v1 - 0.12, pick(['#e8743b', '#2f8fd8', '#3fae5a'], R)));
				A.box(a + 0.02, v1 + 0.02, b - 0.02, v1 + 0.08, 0, 2, { base: '#8a8a88' }, { noAO: true, tex: 'concrete' });
				A.bush(a + w / 2, v1 + 0.05, 0.45);
				if (R() < 0.5) bike(A, a + w * 0.7, v1 + 0.14);
			} else {
				const wall = pick(SIDING.concat(VICT), R), trim = '#f6f3ec', dc = pick(DOORS, R);
				const wo = { frame: trim, panes: [1, 2], head: trim };
				A.box(a, v0, b, v1, 0, hh, { base: wall }, {
					noTop: true,
					wl: (L, H) => facade(A, L, H, { tex: 'lap', wall, corner: trim, floors: [{ z: 12, w: 0.055, h: 5, xs: [0.04, L - 0.095] }], wo, door: { x: L - 0.1, z0: 3, col: dc, frame: trim, w: 0.07, h: 6.4 } }),
					wr: (L, H) => facade(A, L, H, { tex: 'lap', wall, corner: trim, floors: [{ z: 3, w: 0.06, h: 5, xs: [0.1, 0.3] }, { z: 12, w: 0.06, h: 5, xs: [0.1, 0.3] }], wo }),
				});
				gable(A, a, v0, b, v1, hh, 8, roofc, false, wall, { gtex: 'scale', trim, ov: 0.012, archAttic: true });
				bay(A, a + 0.02, a + 0.14, v1, 0.05, 2, 10, wall, roofc, wo);
				for (let s = 0; s < 3; s++) A.box(b - 0.11, v1 + s * 0.03, b - 0.02, v1 + (s + 1) * 0.03, 0, 3 - s, { base: '#b8ac98' }, { noAO: true, tex: 'stone' });
				const P = A.P;
				A.line(P(b - 0.02, v1, 6), P(b - 0.02, v1 + 0.09, 1.5), c('#1e1e1e'), 0.5);
				bed(A, a + 0.01, v1 + 0.08, b - 0.13, v1 + 0.14);
				ironU(A, 0.9, a + 0.005, b - 0.12, 2.6);
			}
		}
		A.tree(0.05, 0.92, 0.6); A.tree(0.6, 0.93, 0.6);
	}

	// ================= 現代獨棟 =================
	function modernBox(A, R, big) {
		yard(A, '#7fb85a');
		const white = pick(MODERN, R), wood = pick(WOOD, R), dark = pick(DARKP, R);
		const fr = '#1e1e1e';
		A.quad(0.08, 0.64, 0.36, 0.975, 0, c('#c8c4bc'));
		for (let v = 0.68; v < 0.97; v += 0.06) A.line(A.P(0.08, v), A.P(0.36, v), c('#a8a49c'), 0.3);
		A.tree(0.06, 0.08, 0.8);
		grasses(A, 0.04, 0.4, 1); grasses(A, 0.05, 0.5, 1);
		A.box(0.1, 0.2, 0.58, 0.62, 0, 9.5, { base: white }, {
			wl: (L, H) => { siding(A, L, H, 'stucco', white); win(A, 0.04, 0.5, 0.3, 7.6, { frame: fr, panes: [3, 1], sill: false, curtain: true }); A.ctx.fillStyle = c(wood, shadeK(A)); A.ctx.fillRect(0.37, 0, 0.09, 9.5); siding(A, 0.09, 9.5, 'wood', wood); doorAt(A, 0.39, 0.05, 7.2, { modern: true, col: '#c8a060', frame: fr }); },
			wr: (L, H) => { siding(A, L, H, 'stucco', white); win(A, 0.05, 0.5, 0.14, 7.6, { frame: fr, panes: [2, 1], sill: false }); },
		});
		flatRoof(A, 0.1, 0.2, 0.58, 0.62, 9.5, white, { kit: 'none' });
		A.cyl(0.71, 0.47, 0.012, 0, 9.5, '#2a2a2a', { noTop: true });
		const top = big ? 18.5 : 18.5;
		A.box(0.28, 0.12, 0.74, 0.5, 9.5, top, { base: wood }, {
			noAO: true,
			wl: (L, H) => { siding(A, L, H, 'wood', wood); win(A, 0.04, 2.2, L - 0.08, 4.6, { frame: fr, panes: [4, 1], sill: false }); },
			wr: (L, H) => { siding(A, L, H, 'wood', wood); for (const x of [0.06, 0.12, 0.18, 0.28]) win(A, x, 1.6, 0.03, 6, { frame: fr, panes: [1, 1], sill: false, curtain: false }); },
		});
		flatRoof(A, 0.28, 0.12, 0.74, 0.5, top, wood, { kit: R() < 0.6 ? 'solar' : 'none', n: 0 });
		if (big) {
			A.box(0.14, 0.24, 0.4, 0.5, top, top + 8.5, { base: dark }, { noAO: true, wl: (L, H) => { siding(A, L, H, 'panel', dark); win(A, 0.03, 0.6, L - 0.06, 6.6, { frame: fr, panes: [3, 1], sill: false }); }, wr: (L, H) => siding(A, L, H, 'panel', dark) });
			flatRoof(A, 0.14, 0.24, 0.4, 0.5, top + 8.5, dark, { kit: 'garden', n: 0 });
			const P = A.P;
			A.poly([P(0.42, 0.5, top), P(0.74, 0.5, top), P(0.74, 0.5, top + 3), P(0.42, 0.5, top + 3)], 'rgba(200,230,245,0.45)');
			A.poly([P(0.74, 0.12, top), P(0.74, 0.5, top), P(0.74, 0.5, top + 3), P(0.74, 0.12, top + 3)], 'rgba(170,200,220,0.45)');
			atZ(A, top, () => { lounger(A, 0.6, 0.32); lounger(A, 0.66, 0.32); });
		}
		pool(A, 0.64, 0.6, 0.93, 0.86, { deck: '#b8906a' });
		lounger(A, 0.95, 0.66); lounger(A, 0.95, 0.76);
		A.car(0.22, 0.82, false, pick(['#1a1a1a', '#ecf0f1', '#7f8c8d', '#2c3e50'], R));
		boulder(A, 0.44, 0.76, 1.6); grasses(A, 0.5, 0.8, 1.1); grasses(A, 0.4, 0.86, 1);
		for (let u = 0.06; u < 0.98; u += 0.12) { const [x, y] = A.P(u, 0.96, 0); A.ctx.fillStyle = G.night ? G.glow('#ffe6a8') : c('#555'); A.ctx.fillRect(x - 0.4, y - 2, 0.8, 2); }
	}
	function suburban(A, R, big) {
		yard(A);
		const wall = pick(SIDING, R), roofc = pick(ROOFS, R), brick = pick(BRICK.concat(['#b0a090', '#c8b8a0']), R), dc = pick(DOORS, R), sh = pick(SHUT, R);
		const h = big ? 18.5 : 9.5, fh = 9.5;
		A.tree(0.06, 0.06, 0.8);
		trampoline(A, 0.4, 0.06);
		drive(A, 0.6, 0.56, 0.9, 0.975);
		const wo = { shut: sh, panes: [2, 2] };
		const fl = [{ z: 3.2, w: 0.07, h: 4.6, xs: [0.04, 0.3] }];
		if (big) fl.push({ z: fh + 2.6, w: 0.065, h: 4.4, xs: [0.04, 0.17, 0.3] });
		A.box(0.12, 0.14, 0.58, 0.56, 0, h, { base: wall }, {
			noTop: true,
			wl: (L, H) => facade(A, L, H, { tex: 'lap', wall, base: { h: 3, tex: 'brick', col: brick }, floors: fl, wo, door: { x: 0.18, col: dc, side: true, pediment: big } }),
			wr: (L, H) => facade(A, L, H, { tex: 'lap', wall, base: { h: 3, tex: 'brick', col: brick }, floors: [{ z: 3.2, w: 0.07, h: 4.6, xs: [0.08, L - 0.15] }].concat(big ? [{ z: fh + 2.6, w: 0.065, h: 4.4, xs: [0.08, L - 0.15] }] : []), wo }),
		});
		hip(A, 0.12, 0.14, 0.58, 0.56, h, big ? 9 : 8, roofc);
		A.box(0.58, 0.24, 0.9, 0.56, 0, 9, { base: wall }, { noTop: true, wl: (L, H) => { facade(A, L, H, { tex: 'lap', wall, base: { h: 3, tex: 'brick', col: brick } }); garageDoor(A, 0.025, L / 2 - 0.035, 6.6, '#f0ece4'); garageDoor(A, L / 2 + 0.01, L / 2 - 0.035, 6.6, '#f0ece4'); }, wr: (L, H) => facade(A, L, H, { tex: 'lap', wall, base: { h: 3, tex: 'brick', col: brick }, floors: [{ z: 3.2, w: 0.06, h: 3.6, xs: [0.12] }], wo: { panes: [2, 2] } }) });
		hip(A, 0.58, 0.24, 0.9, 0.56, 9, 6, roofc);
		if (!big) bay(A, 0.38, 0.52, 0.56, 0.05, 1.5, 8.5, wall, roofc, { panes: [3, 2] });
		porch(A, 0.24, 0.36, 0.56, 0.07, 8.5, { roof: 'gable', rh: 4, roofCol: roofc, wall, rail: false, cols: 2, floor: 0.8, stair: 0.3 });
		bed(A, 0.12, 0.58, 0.24, 0.63); bed(A, 0.38, 0.62, 0.56, 0.67);
		walkway(A, 0.3, 0.64, 0.96, 0.06);
		hoop(A, 0.92, 0.6);
		car(A, 0.69, 0.72, false, pick(CARS, R)); if (R() < 0.6) car(A, 0.82, 0.8, false, pick(CARS, R));
		A.tree(0.12, 0.84, 0.6); A.tree(0.5, 0.86, 0.55);
		mailbox(A, 0.56, 0.95);
	}
	function shedHouse(A, R, big) {
		yard(A, '#82b85c');
		A.quad(0.05, 0.64, 0.6, 0.975, 0, c('#c9c0b0'));
		for (let i = 0; i < 120; i++) { const [x, y] = A.P(0.05 + A.R() * 0.55, 0.64 + A.R() * 0.33, 0); A.ctx.fillStyle = c('#c9c0b0', (A.R() - 0.5) * 0.4, 0.9); A.ctx.fillRect(x, y, 0.8, 0.6); }
		const cedar = pick(WOOD, R), dark = pick(DARKP, R), roofc = '#3a3d42';
		const h = big ? 18 : 9.5, zb = h + 9;
		A.tree(0.06, 0.06, 0.8, 1);
		A.box(0.12, 0.14, 0.64, 0.58, 0, h, { base: cedar }, {
			noTop: true,
			wl: (L, H) => { siding(A, L, H, 'wood', cedar); A.ctx.fillStyle = c(dark, shadeK(A)); A.ctx.fillRect(0, 0, 0.16, H); siding(A, 0.16, H, 'panel', dark); win(A, 0.2, 0.5, 0.26, H - 1.6, { frame: '#1e1e1e', panes: [3, big ? 2 : 1], sill: false }); doorAt(A, 0.05, 0.055, 7.2, { modern: true, col: '#1e1e1e', frame: '#1e1e1e' }); },
			wr: (L, H) => { siding(A, L, H, 'wood', cedar); win(A, L - 0.12, 2, 0.08, H - 4, { frame: '#1e1e1e', panes: [1, 2], sill: false }); },
		});
		shedRoof(A, 0.12, 0.14, 0.64, 0.58, h, zb, roofc, cedar, { tex: 'wood', clere: true });
		A.box(0.64, 0.3, 0.92, 0.58, 0, 8, { base: dark }, { wl: (L, H) => { siding(A, L, H, 'panel', dark); garageDoor(A, 0.03, L - 0.06, 6.4, '#5a4a3a'); }, wr: (L, H) => siding(A, L, H, 'panel', dark) });
		flatRoof(A, 0.64, 0.3, 0.92, 0.58, 8, dark, { kit: 'garden', n: 0 });
		drive(A, 0.66, 0.58, 0.9, 0.975, '#8a8a88');
		for (let i = 0; i < 4; i++) A.box(0.08 + i * 0.12, 0.66, 0.16 + i * 0.12, 0.7, 0, 2.5, { base: '#8a4a2a' }, { noAO: true, tex: 'metal' });
		for (let i = 0; i < 4; i++) grasses(A, 0.12 + i * 0.12, 0.68, 0.9);
		stones(A, 0.18, 0.72, 0.96);
		boulder(A, 0.42, 0.84, 1.8); agave(A, 0.5, 0.9); grasses(A, 0.3, 0.88, 1.2);
		if (R() < 0.7) car(A, 0.78, 0.78, false, pick(['#1a1a1a', '#ecf0f1', '#2980b9'], R));
	}
	function mFarm(A, R, big) {
		yard(A);
		const wall = '#f4f3ef', roofc = '#2a2c30', fr = '#1e1e1e';
		const h = big ? 19 : 10.5, rh = 11;
		A.tree(0.9, 0.08, 0.9);
		const wo = { frame: fr, panes: [2, 3], sill: false };
		A.box(0.12, 0.12, 0.66, 0.44, 0, h, { base: wall }, {
			noTop: true,
			wl: (L, H) => facade(A, L, H, { tex: 'batten', wall, floors: [{ z: 2.6, w: 0.08, h: 6, xs: [0.04, 0.16] }].concat(big ? [{ z: 12, w: 0.07, h: 5, xs: [0.05, 0.17] }] : []), wo, door: { x: 0.3, z0: 1.4, col: '#1e1e1e', frame: fr, side: true } }),
			wr: (L, H) => facade(A, L, H, { tex: 'batten', wall, floors: [{ z: 2.6, w: 0.08, h: 6, xs: [0.06, L - 0.14] }].concat(big ? [{ z: 12, w: 0.07, h: 5, xs: [0.06, L - 0.13] }] : []), wo }),
		});
		gable(A, 0.12, 0.12, 0.66, 0.44, h, rh, roofc, true, wall, { kind: 'metal', trim: fr });
		A.box(0.44, 0.44, 0.66, 0.66, 0, h, { base: wall }, { noTop: true, wl: (L, H) => facade(A, L, H, { tex: 'batten', wall, floors: [{ z: 1.2, w: L - 0.08, h: H - 2.4, xs: [0.04], o: { frame: fr, panes: [3, big ? 3 : 2], sill: false } }] }), wr: (L, H) => facade(A, L, H, { tex: 'batten', wall }) });
		gable(A, 0.44, 0.42, 0.66, 0.66, h, rh + 1, roofc, false, wall, { kind: 'metal', trim: fr, glassGable: true });
		porch(A, 0.12, 0.44, 0.44, 0.11, big ? 10.5 : h - 0.6, { roofCol: roofc, kind: 'metal', col: fr, square: true, thick: 0.008, rail: false, deck: '#9a7a5a', trim: fr, stair: 0.32 });
		A.box(0.72, 0.18, 0.94, 0.44, 0, 9, { base: wall }, { wl: (L, H) => { siding(A, L, H, 'batten', wall); const ctx = A.ctx; ctx.fillStyle = c('#8a6a4a', shadeK(A)); ctx.fillRect(0.03, 0, L - 0.06, 7); ctx.fillStyle = c('#1e1e1e'); for (const x of [0.03, L / 2 - 0.005, L - 0.04]) ctx.fillRect(x, 0, 0.01, 7); ctx.fillRect(0.03, 6.6, L - 0.06, 0.4); ctx.fillRect(0.03, 3.3, L - 0.06, 0.35); fline(ctx, 0.03, 0, L / 2, 7, 0.01); fline(ctx, L / 2, 0, L - 0.03, 7, 0.01); }, wr: (L, H) => siding(A, L, H, 'batten', wall) });
		gable(A, 0.72, 0.18, 0.94, 0.44, 9, 7, roofc, false, wall, { kind: 'metal', trim: fr, attic: false });
		drive(A, 0.74, 0.44, 0.92, 0.975, '#b8b0a0');
		bed(A, 0.12, 0.56, 0.42, 0.61);
		for (let u = 0.12; u < 0.44; u += 0.05) { const [x, y] = A.P(u, 0.6, 0); A.ctx.fillStyle = c('#a87ad8'); A.ctx.fillRect(x - 0.6, y - 2.6, 1.2, 2.6); }
		walkway(A, 0.32, 0.6, 0.96, 0.08, '#d8d0c0');
		A.tree(0.12, 0.84, 0.7); A.tree(0.62, 0.84, 0.6);
		if (R() < 0.7) car(A, 0.83, 0.7, false, pick(['#1a1a1a', '#ecf0f1', '#2c3e50'], R));
		railU(A, 0.955, 0.02, 0.26); railU(A, 0.955, 0.38, 0.72);
	}
	function gableFront(A, R, big) {
		yard(A);
		const wall = pick(SIDING, R), roofc = pick(ROOFS, R), dc = pick(DOORS, R), sh = pick(SHUT, R);
		const h = big ? 18.5 : 9.5, rh = 7;
		A.tree(0.06, 0.06, 0.85, 1);
		trampoline(A, 0.86, 0.12);
		const wo = { shut: sh, panes: [2, 2] };
		A.box(0.12, 0.14, 0.6, 0.46, 0, h, { base: wall }, {
			noTop: true,
			wl: (L, H) => facade(A, L, H, { tex: 'lap', wall, corner: '#f6f3ec', floors: [{ z: 3, w: 0.07, h: 4.6, xs: [0.05] }].concat(big ? [{ z: 12, w: 0.065, h: 4.4, xs: [0.05, 0.17] }] : []), wo, door: { x: 0.2, col: dc } }),
			wr: (L, H) => facade(A, L, H, { tex: 'lap', wall, corner: '#f6f3ec', floors: [{ z: 3, w: 0.07, h: 4.6, xs: [0.07, L - 0.14] }].concat(big ? [{ z: 12, w: 0.065, h: 4.4, xs: [0.07, L - 0.14] }] : []), wo }),
		});
		const r = gable(A, 0.12, 0.14, 0.6, 0.46, h, rh, roofc, true, wall);
		// 屋頂太陽能板
		if (R() < 0.7) {
			const P = A.P, ctx = A.ctx;
			for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
				const a = 0.16 + i * 0.065, b = a + 0.058, t0 = 0.2 + j * 0.38, t1 = t0 + 0.34;
				const vA = r.vm + (0.46 + 0.045 - r.vm) * t0, vB = r.vm + (0.46 + 0.045 - r.vm) * t1;
				const zA = r.zr - (r.zr - r.ze) * t0 + 0.6, zB = r.zr - (r.zr - r.ze) * t1 + 0.6;
				A.poly([P(a, vA, zA), P(b, vA, zA), P(b, vB, zB), P(a, vB, zB)], c('#1f2f58', 0.05), c('#8aa0c8', 0, 0.7), 0.3);
				ctx.strokeStyle = c('#4a6098', 0, 0.6); ctx.lineWidth = 0.2; const m0 = lerp(P(a, vA, zA), P(a, vB, zB), 0.5), m1 = lerp(P(b, vA, zA), P(b, vB, zB), 0.5); ctx.beginPath(); ctx.moveTo(m0[0], m0[1]); ctx.lineTo(m1[0], m1[1]); ctx.stroke();
			}
		}
		A.box(0.42, 0.46, 0.68, 0.72, 0, 9, { base: wall }, { noTop: true, wl: (L, H) => { facade(A, L, H, { tex: 'lap', wall, corner: '#f6f3ec' }); garageDoor(A, 0.03, L - 0.06, 6.6, '#f4f0e8'); }, wr: (L, H) => facade(A, L, H, { tex: 'lap', wall, corner: '#f6f3ec', floors: [{ z: 3, w: 0.06, h: 4, xs: [L / 2 - 0.03] }], wo }) });
		gable(A, 0.42, 0.44, 0.68, 0.72, 9, 7, roofc, false, wall, { gtex: 'shingle' });
		drive(A, 0.44, 0.72, 0.66, 0.975);
		porch(A, 0.16, 0.38, 0.46, 0.08, 8.6, { roofCol: roofc, rail: false, floor: 0.8, cols: 2, stair: 0.27 });
		bed(A, 0.12, 0.56, 0.24, 0.6); bed(A, 0.3, 0.56, 0.41, 0.6);
		walkway(A, 0.27, 0.58, 0.96, 0.06);
		if (R() < 0.8) car(A, 0.55, 0.85, false, pick(CARS, R));
		A.tree(0.12, 0.82, 0.65); A.tree(0.84, 0.7, 0.7);
		bins(A, 0.7, 0.9);
		mailbox(A, 0.4, 0.95);
	}
	function midcentury(A, R, big) {
		yard(A, '#8ab868');
		const stone = pick(['#b8a890', '#a89880', '#c8b8a0'], R), wall = pick(['#f2efe6', '#e8e0cc', '#d8d4c8'], R), acc = pick(['#e8743b', '#2a8a8a', '#d8b040', '#c04a3a'], R);
		const P = A.P, ctx = A.ctx;
		A.quad(0.04, 0.62, 0.96, 0.975, 0, c('#d8ccb0'));
		for (let i = 0; i < 200; i++) { const [x, y] = P(0.04 + A.R() * 0.92, 0.62 + A.R() * 0.35, 0); ctx.fillStyle = c('#c8b898', (A.R() - 0.5) * 0.4, 0.9); ctx.fillRect(x, y, 0.8, 0.6); }
		A.tree(0.06, 0.1, 1.0, 2);
		const h = 8.5;
		A.box(0.14, 0.2, 0.7, 0.58, 0, h, { base: wall }, {
			noTop: true,
			wl: (L, H) => { const ct = A.ctx; ct.fillStyle = c(stone, shadeK(A)); ct.fillRect(0, 0, 0.13, H); siding(A, 0.13, H, 'stone', stone); win(A, 0.15, 0.4, 0.26, H - 1.2, { frame: '#3a3a3a', panes: [4, 1], sill: false }); ct.fillStyle = c(acc, shadeK(A)); ct.fillRect(0.43, 0, 0.06, 7); doorAt(A, 0.44, 0.04, 6.6, { modern: true, col: acc, frame: '#3a3a3a', lamp: false }); win(A, 0.43, 7.3, L - 0.45, 0.9, { frame: '#3a3a3a', panes: [4, 1], sill: false, curtain: false }); },
			wr: (L, H) => { siding(A, L, H, 'wood', '#a87a52'); win(A, 0.05, 5.2, L - 0.1, 2.4, { frame: '#3a3a3a', panes: [5, 1], sill: false, curtain: false }); },
		});
		A.box(0.08, 0.15, 0.78, 0.66, h, h + 1.6, { base: '#f4f2ec' }, { noAO: true });
		A.quad(0.1, 0.17, 0.76, 0.64, h + 1.6, c('#a8a090'));
		for (let i = 0; i < 80; i++) { const [x, y] = P(0.1 + A.R() * 0.66, 0.17 + A.R() * 0.47, h + 1.6); ctx.fillStyle = c('#a8a090', (A.R() - 0.5) * 0.4); ctx.fillRect(x, y, 0.7, 0.5); }
		A.track(0.08, 0.15, 0.78, 0.66, h + 1.6);
		if (big) {
			A.box(0.2, 0.22, 0.5, 0.5, h + 1.6, h + 10, { base: wall }, { noAO: true, wl: (L, H) => win(A, 0.03, 0.8, L - 0.06, 6, { frame: '#3a3a3a', panes: [3, 1], sill: false }), wr: (L, H) => siding(A, L, H, 'wood', '#a87a52') });
			A.box(0.17, 0.19, 0.53, 0.53, h + 10, h + 11.4, { base: '#f4f2ec' }, { noAO: true });
		}
		for (const [u, v] of [[0.72, 0.62], [0.92, 0.62], [0.72, 0.32], [0.92, 0.32]]) A.cyl(u, v, 0.008, 0, 7.5, '#2a2a2a', { noTop: true });
		A.car(0.82, 0.47, false, pick(['#2a8a8a', '#c0392b', '#e8d8a0', '#f1c40f'], R));
		A.box(0.69, 0.29, 0.95, 0.65, 7.5, 8.7, { base: '#f4f2ec' }, { noAO: true });
		pool(A, 0.12, 0.72, 0.44, 0.9, { deck: '#d8ccb0' });
		umbrella(A, 0.52, 0.72, acc);
		agave(A, 0.6, 0.84); agave(A, 0.7, 0.9); boulder(A, 0.84, 0.86, 1.5); A.tree(0.9, 0.78, 0.9, 2); grasses(A, 0.62, 0.94, 1);
	}

	// ================= 公寓 =================
	function brownstones(A, R) {
		A.quad(0, 0, 1, 1, 0, c('#c8c2b4'));
		for (let k = 0.1; k < 1; k += 0.1) A.line(A.P(0, k), A.P(1, k), c('#b0a898', 0, 0.5), 0.25);
		const n = 3, u0 = 0.06, u1 = 0.94, w = (u1 - u0) / n, v0 = 0.1, v1 = 0.64;
		for (let i = 0; i < n; i++) {
			const a = u0 + i * w, b = a + w;
			const wall = pick(['#7a4a3a', '#8a5a44', '#9a4a3a', '#c8b898', '#a85a40', '#6a4a40'], R), trim = pick(['#efe6d2', '#d8ccb0'], R);
			const hh = 40 + ((R() * 3) | 0) * 2.5;
			const wo = { frame: '#2a2a2a', panes: [1, 2], head: trim, sill: trim, ac: true };
			A.box(a, v0, b, v1, 0, hh, { base: wall }, {
				noTop: true,
				wl: (L, H) => facade(A, L, H, { tex: wall === '#c8b898' ? 'stone' : 'brick', wall, base: { h: 8, tex: 'stone', col: '#b8a890' }, floors: [9.5, 18.5, 27.5].map(z => ({ z: z + 2, w: 0.06, h: 6, xs: [0.11, 0.2] })), wo, door: { x: L - 0.09, z0: 4, w: 0.065, h: 6.6, col: pick(DOORS, R), frame: trim, pediment: true }, extra: () => { win(A, 0.06, 1.2, 0.06, 4, Object.assign({}, wo, { ac: false })); } }),
				wr: (L, H) => facade(A, L, H, { tex: wall === '#c8b898' ? 'stone' : 'brick', wall, floors: [9.5, 18.5, 27.5].map(z => ({ z: z + 2, w: 0.06, h: 6, xs: [0.1, 0.22, 0.34] })), wo }),
			});
			A.box(a - 0.01, v0 - 0.01, b + 0.01, v1 + 0.035, hh - 2.6, hh, { base: trim }, { noAO: true, noTop: true, wl: (L, H) => { const ct = A.ctx; ct.fillStyle = c(trim, -0.3); for (let x = 0.02; x < L; x += 0.05) ct.fillRect(x, 0, 0.012, 1.2); } });
			flatRoof(A, a, v0, b, v1, hh, wall, { kit: 'std', n: 1, stair: i === 1, tank: i === 0 });
			bay(A, a + 0.02, a + 0.15, v1, 0.06, 9.5, 36, wall, '#4a4a4a', { frame: '#2a2a2a', panes: [2, 2], head: trim });
			for (let s = 0; s < 4; s++) A.box(b - 0.1, v1 + s * 0.028, b - 0.02, v1 + (s + 1) * 0.028, 0, 4 - s, { base: '#b8a890' }, { noAO: true, tex: 'stone' });
			const P = A.P;
			for (const uu of [b - 0.1, b - 0.02]) A.line(P(uu, v1, 7), P(uu, v1 + 0.11, 2.5), c('#1e1e1e'), 0.5);
			ironU(A, v1 + 0.12, a + 0.01, b - 0.11, 3);
			bed(A, a + 0.02, v1 + 0.07, b - 0.12, v1 + 0.11, { mulch: '#5a4030' });
		}
		// 防火梯（右側）
		fireEscapeR(A, u1, v0 + 0.12, v0 + 0.34, 9.5, 36);
		for (const u of [0.15, 0.5, 0.85]) { A.quad(u - 0.04, 0.86, u + 0.04, 0.94, 0, c('#5a4030')); A.tree(u, 0.9, 0.65); }
		lampPost(A, 0.32, 0.92, 10);
	}
	function fireEscapeR(A, u, va, vb, z0, z1) {
		const P = A.P;
		for (let z = z0; z < z1; z += 9) {
			A.poly([P(u, va, z), P(u + 0.05, va, z), P(u + 0.05, vb, z), P(u, vb, z)], c('#2a2a2a', 0, 0.85));
			A.line(P(u + 0.05, va, z + 3), P(u + 0.05, vb, z + 3), c('#1a1a1a'), 0.5);
			for (let t = va; t <= vb + 0.001; t += 0.03) A.line(P(u + 0.05, t, z), P(u + 0.05, t, z + 3), c('#1a1a1a'), 0.3);
			if (z + 9 < z1) A.line(P(u + 0.03, va + 0.02, z), P(u + 0.03, vb - 0.02, z + 9), c('#1a1a1a'), 0.6);
		}
	}
	function fireEscapeL(A, ua, ub, v, z0, z1) {
		const P = A.P;
		for (let z = z0; z < z1; z += 9) {
			A.poly([P(ua, v, z), P(ub, v, z), P(ub, v + 0.05, z), P(ua, v + 0.05, z)], c('#2a2a2a', 0, 0.85));
			A.line(P(ua, v + 0.05, z + 3), P(ub, v + 0.05, z + 3), c('#1a1a1a'), 0.5);
			for (let t = ua; t <= ub + 0.001; t += 0.025) A.line(P(t, v + 0.05, z), P(t, v + 0.05, z + 3), c('#1a1a1a'), 0.3);
			if (z + 9 < z1) A.line(P(ua + 0.02, v + 0.03, z), P(ub - 0.02, v + 0.03, z + 9), c('#1a1a1a'), 0.6);
		}
	}
	function walkup(A, R) {
		LB.pave(A, '#c8c2b4');
		const wall = pick(BRICK.concat(['#c8a888', '#b8a890']), R), trim = '#ece2cc', hh = 47;
		const u0 = 0.1, u1 = 0.9, v0 = 0.12, v1 = 0.7;
		const wo = { frame: '#f2eee4', panes: [1, 2], head: trim, sill: trim, ac: true };
		A.box(u0, v0, u1, v1, 0, hh, { base: wall }, {
			noTop: true,
			wl: (L, H) => facade(A, L, H, { tex: 'brick', wall, base: { h: 9, tex: 'stone', col: '#b8ac98' }, band: [9], bandCol: trim, floors: [11.5, 20.5, 29.5, 38.5].map(z => ({ z, w: 0.06, h: 6, xs: [0.06, 0.17, 0.28, L - 0.34, L - 0.23, L - 0.12] })).concat([{ z: 2.4, w: 0.09, h: 5, xs: [0.06, 0.2, L - 0.29, L - 0.15], o: { frame: '#3a3a3a', panes: [2, 1], head: false } }]), wo, door: { x: L / 2 - 0.05, w: 0.1, h: 7, col: '#3a2a20', frame: trim, side: true } }),
			wr: (L, H) => facade(A, L, H, { tex: 'brick', wall, base: { h: 9, tex: 'stone', col: '#b8ac98' }, band: [9], bandCol: trim, floors: [2.4, 11.5, 20.5, 29.5, 38.5].map(z => ({ z, w: 0.06, h: 6, xs: [0.06, 0.18, 0.3, 0.42] })), wo }),
		});
		A.box(u0 - 0.015, v0 - 0.015, u1 + 0.015, v1 + 0.025, hh - 3, hh, { base: trim }, { noAO: true, noTop: true, wl: (L) => { const ct = A.ctx; ct.fillStyle = c(trim, -0.3); for (let x = 0.02; x < L; x += 0.04) ct.fillRect(x, 0, 0.01, 1.3); } });
		flatRoof(A, u0, v0, u1, v1, hh, wall, { kit: 'std', tank: true, n: 2 });
		A.awning(0.42, 0.58, v1, 8.5, 0.08, '#2a4a3a');
		fireEscapeL(A, u0 + 0.08, u0 + 0.22, v1, 11, hh - 2);
		fireEscapeL(A, u1 - 0.22, u1 - 0.08, v1, 11, hh - 2);
		fireEscapeR(A, u1, v0 + 0.16, v0 + 0.34, 11, hh - 2);
		for (const u of [0.18, 0.82]) A.tree(u, 0.86, 0.7);
		lampPost(A, 0.34, 0.86, 10); lampPost(A, 0.66, 0.86, 10);
		bins(A, 0.88, 0.76);
	}
	function gardenApts(A, R) {
		yard(A);
		const wall = pick(['#efe2c4', '#f2e8d8', '#e8d8c0', '#f4ece0'], R), roofc = pick(['#b8603a', '#a8503a', '#c8704a'], R), trim = '#ffffff';
		const u0 = 0.1, u1 = 0.9, v0 = 0.14, v1 = 0.62, hh = 28;
		const wo = { frame: '#5a3a2a', panes: [2, 2], shut: pick(['#2a5a4a', '#4a6a8a', '#6a4a3a'], R), sill: trim };
		A.tree(0.04, 0.06, 0.9, 1);
		A.box(u0, v0, u1, v1, 0, hh, { base: wall }, {
			noTop: true,
			wl: (L, H) => { facade(A, L, H, { tex: 'stucco', wall, floors: [2.5, 11.5, 20.5].map((z, j) => ({ z, w: 0.07, h: 5.6, xs: [0.06, 0.2, 0.34, L - 0.41, L - 0.27, L - 0.13], o: j === 0 ? Object.assign({}, wo, { arch: true, shut: null }) : wo })), wo, door: { x: L / 2 - 0.045, w: 0.09, h: 7, arch: true, col: '#5a3a2a', frame: '#d8c8a8' } }); },
			wr: (L, H) => facade(A, L, H, { tex: 'stucco', wall, floors: [2.5, 11.5, 20.5].map(z => ({ z, w: 0.07, h: 5.6, xs: [0.06, 0.2, 0.34] })), wo }),
		});
		hip(A, u0, v0, u1, v1, hh, 9, roofc, { kind: 'tile', trim: '#f2ece0', ov: 0.05 });
		const P = A.P;
		for (const z of [11.5, 20.5]) for (const u of [u0 + 0.15, u1 - 0.27]) {
			A.box(u, v1, u + 0.14, v1 + 0.05, z - 1.4, z - 0.4, { base: '#e8e0d0' }, { noAO: true });
			for (let t = u; t <= u + 0.141; t += 0.014) A.line(P(t, v1 + 0.05, z - 0.4), P(t, v1 + 0.05, z + 2.6), c('#2a2a2a'), 0.3);
			A.line(P(u, v1 + 0.05, z + 2.6), P(u + 0.14, v1 + 0.05, z + 2.6), c('#2a2a2a'), 0.6);
			A.ctx.fillStyle = c('#e85a7a'); const [x, y] = P(u + 0.03, v1 + 0.04, z + 2.6); A.ctx.fillRect(x, y - 1, 3, 1);
		}
		A.awning(0.44, 0.56, v1, 9, 0.06, '#2a5a4a');
		// 中庭噴泉
		const [fx, fy] = P(0.5, 0.82, 0), ctx = A.ctx;
		ctx.fillStyle = c('#d8ccb0'); ctx.beginPath(); ctx.ellipse(fx, fy, 9, 4.5, 0, 0, 7); ctx.fill();
		ctx.fillStyle = c('#4ab0d0'); ctx.beginPath(); ctx.ellipse(fx, fy - 0.6, 7.5, 3.6, 0, 0, 7); ctx.fill();
		ctx.fillStyle = c('#e0d4b8'); ctx.fillRect(fx - 0.8, fy - 5, 1.6, 4.4); ctx.fillStyle = 'rgba(230,245,255,0.8)'; ctx.beginPath(); ctx.ellipse(fx, fy - 5.4, 2.6, 1.2, 0, 0, 7); ctx.fill();
		stones(A, 0.5, 0.65, 0.76);
		for (const [u, v] of [[0.14, 0.72], [0.86, 0.72], [0.18, 0.9], [0.82, 0.9]]) A.tree(u, v, 0.6, 1, '#2f5a32');
		bed(A, 0.26, 0.66, 0.4, 0.7); bed(A, 0.6, 0.66, 0.74, 0.7);
		hedge(A, 0.02, 0.94, 0.4, 0.97, 2.6); hedge(A, 0.6, 0.94, 0.98, 0.97, 2.6);
	}
	function nordic(A, R) {
		yard(A, '#82b85c');
		A.quad(0.04, 0.7, 0.96, 0.975, 0, c('#d8d4cc'));
		const wall = pick(['#efece4', '#2e3136', '#c8a888', '#d8d4cc'], R), dark = wall === '#2e3136';
		const cols = pick([['#f2c14e', '#e8743b', '#4aa0d0'], ['#7ac08a', '#e8a0b0', '#f2c14e'], ['#d8d4cc', '#c8a060', '#8a9aa8']], R);
		const u0 = 0.1, u1 = 0.9, v0 = 0.14, v1 = 0.62, hh = 46;
		const fr = dark ? '#c8a060' : '#2a2a2a';
		A.box(u0, v0, u1, v1, 0, hh, { base: wall }, {
			noTop: true,
			wl: (L, H) => { siding(A, L, H, dark ? 'wood' : 'panel', wall); for (let z = 2; z < H - 6; z += 8.8) for (let i = 0; i < 5; i++) win(A, 0.04 + i * (L - 0.08) / 5 + 0.02, z, (L - 0.08) / 5 - 0.08, 6.6, { frame: fr, panes: [2, 1], sill: false }); },
			wr: (L, H) => { siding(A, L, H, dark ? 'wood' : 'panel', wall); for (let z = 2; z < H - 6; z += 8.8) for (let i = 0; i < 3; i++) win(A, 0.04 + i * (L - 0.08) / 3 + 0.03, z, (L - 0.08) / 3 - 0.1, 6.6, { frame: fr, panes: [2, 1], sill: false }); },
		});
		flatRoof(A, u0, v0, u1, v1, hh, wall, { kit: 'solar', n: 1 });
		const P = A.P;
		for (let z = 10.8, f = 0; z < hh - 4; z += 8.8, f++) for (let i = 0; i < 3; i++) {
			const a = u0 + 0.04 + i * 0.27, b = a + 0.18, col = cols[(i + f) % 3];
			A.box(a, v1, b, v1 + 0.07, z - 1, z, { base: '#e8e8e4' }, { noAO: true });
			A.poly([P(a, v1 + 0.07, z), P(b, v1 + 0.07, z), P(b, v1 + 0.07, z + 3.6), P(a, v1 + 0.07, z + 3.6)], c(col));
			A.poly([P(b, v1, z), P(b, v1 + 0.07, z), P(b, v1 + 0.07, z + 3.6), P(b, v1, z + 3.6)], c(col, -0.3));
			if (A.R() < 0.4) { const [x, y] = P(a + 0.04, v1 + 0.06, z + 3.6); A.ctx.fillStyle = c('#4a9a46'); A.ctx.beginPath(); A.ctx.arc(x, y - 1, 1.4, 0, 7); A.ctx.fill(); }
		}
		for (let z = 10.8; z < hh - 4; z += 8.8) {
			A.box(u1, v0 + 0.1, u1 + 0.07, v0 + 0.3, z - 1, z, { base: '#e8e8e4' }, { noAO: true });
			A.poly([P(u1 + 0.07, v0 + 0.1, z), P(u1 + 0.07, v0 + 0.3, z), P(u1 + 0.07, v0 + 0.3, z + 3.6), P(u1 + 0.07, v0 + 0.1, z + 3.6)], c(cols[1], -0.28));
		}
		A.box(0.42, v1, 0.58, v1 + 0.06, 8, 9, { base: '#2a2a2a' }, { noAO: true });
		for (let i = 0; i < 6; i++) bike(A, 0.66 + i * 0.045, 0.78);
		for (const u of [0.12, 0.3]) A.tree(u, 0.84, 0.6);
		lampPost(A, 0.5, 0.9, 9);
	}
	function terraces(A, R) {
		yard(A, '#82b85c');
		const wall = pick(['#f2efe8', '#e8e4dc', '#d8d0c4'], R), fr = '#2a2a2a';
		const glass = pick(['#7aa8c8', '#8ab0c0', '#6a98b8'], R);
		const steps = [[0.1, 0.1, 0.9, 0.62], [0.1, 0.1, 0.78, 0.5], [0.1, 0.1, 0.66, 0.38], [0.1, 0.1, 0.54, 0.28]];
		let z = 0;
		for (let s = 0; s < steps.length; s++) {
			const [a, b, cc, d] = steps[s], hh = 11.5;
			A.box(a, b, cc, d, z, z + hh, { base: wall }, { noAO: z > 0, noTop: true, wl: (L, H) => { siding(A, L, H, 'stucco', wall); win(A, 0.04, 1, L - 0.08, H - 3.4, { frame: fr, panes: [Math.round(L * 10), 1], sill: false, glass }); }, wr: (L, H) => { siding(A, L, H, 'stucco', wall); win(A, 0.04, 1, L - 0.08, H - 3.4, { frame: fr, panes: [Math.round(L * 10), 1], sill: false, glass }); } });
			z += hh;
			A.quad(a, b, cc, d, z, c('#e8e2d6'));
			if (s < steps.length - 1) {
				const [, , c2, d2] = steps[s + 1];
				A.quad(c2, b, cc, d, z, c('#c8b090'));
				for (let u = a; u < cc - 0.02; u += 0.07) { A.box(u, d - 0.035, u + 0.06, d, z, z + 1.8, { base: '#8a7a6a' }, { noAO: true }); A.bush(u + 0.03, d - 0.018, 0.45, '#4a9a46'); }
				for (let v = b; v < d - 0.04; v += 0.07) { A.box(cc - 0.035, v, cc, v + 0.06, z, z + 1.8, { base: '#8a7a6a' }, { noAO: true }); A.bush(cc - 0.018, v + 0.03, 0.4, '#5aa04a'); }
				if (A.R() < 0.8) atZ(A, z, () => umbrella(A, (c2 + cc) / 2, (b + d2) / 2 + 0.05, pick(['#e8743b', '#f2c14e', '#ffffff'], R)));
			}
		}
		LB.roof(A, 0.1, 0.1, 0.54, 0.28, z, wall, { kit: 'garden', n: 0, stair: false });
		A.awning(0.3, 0.5, 0.62, 9, 0.06, '#2a2a2a');
		for (const [u, v] of [[0.14, 0.8], [0.5, 0.86], [0.86, 0.78]]) A.tree(u, v, 0.7);
		bed(A, 0.2, 0.66, 0.42, 0.72); bed(A, 0.58, 0.66, 0.84, 0.72);
	}

	// ================= 塔樓 =================
	// 立體陽台塔樓：玻璃欄杆、樓板、盆栽
	function balTower(A, R, u0, v0, u1, v1, z0, h, o) {
		const P = A.P;
		const fh = o.fh || 8.5, wall = o.wall, glass = o.glass || '#7aa8c8', slab = o.slab || '#f4f2ee', dep = o.dep || 0.06;
		const face = (L, H) => {
			if (o.tex) siding(A, L, H, o.tex, wall);
			for (let z = 0.8; z < H - 3; z += fh) {
				const n = Math.max(2, Math.round(L / 0.12));
				for (let i = 0; i < n; i++) win(A, i * L / n + 0.012, z, L / n - 0.024, fh - 2.2, { frame: o.frame || '#dadcdc', panes: [2, 1], sill: false, glass, lit: 0.55, curtain: true });
			}
		};
		A.box(u0, v0, u1, v1, z0, z0 + h, { base: wall }, { noAO: z0 > 0, wl: face, wr: face });
		const nU = Math.max(2, Math.round((u1 - u0) / 0.16)), nV = Math.max(2, Math.round((v1 - v0) / 0.16));
		const bwU = (u1 - u0) / nU, bwV = (v1 - v0) / nV;
		for (let z = z0 + fh; z < z0 + h - 3; z += fh) {
			const floor = Math.round((z - z0) / fh);
			for (let i = 0; i < nV; i++) {
				if (o.pattern && !o.pattern(i, floor)) continue;
				const a = v0 + i * bwV + 0.012, b = a + bwV - 0.024;
				A.box(u1, a, u1 + dep, b, z - 1, z, { base: slab }, { noAO: true });
				A.poly([P(u1 + dep, a, z), P(u1 + dep, b, z), P(u1 + dep, b, z + 3.3), P(u1 + dep, a, z + 3.3)], o.rail || 'rgba(170,205,225,0.42)');
				A.line(P(u1 + dep, a, z + 3.3), P(u1 + dep, b, z + 3.3), c('#d8dcdc', -0.2), 0.45);
				if (o.plants && A.R() < o.plants) { const [x, y] = P(u1 + dep * 0.6, a + 0.03, z); A.ctx.fillStyle = c('#4a9a46', -0.15); A.ctx.beginPath(); A.ctx.arc(x, y - 2.2, 1.8, 0, 7); A.ctx.fill(); }
			}
			for (let i = 0; i < nU; i++) {
				if (o.pattern && !o.pattern(i + 7, floor)) continue;
				const a = u0 + i * bwU + 0.012, b = a + bwU - 0.024;
				A.box(a, v1, b, v1 + dep, z - 1, z, { base: slab }, { noAO: true });
				A.poly([P(b, v1, z), P(b, v1 + dep, z), P(b, v1 + dep, z + 3.3), P(b, v1, z + 3.3)], 'rgba(150,185,205,0.4)');
				A.poly([P(a, v1 + dep, z), P(b, v1 + dep, z), P(b, v1 + dep, z + 3.3), P(a, v1 + dep, z + 3.3)], o.rail || 'rgba(190,225,240,0.45)');
				A.line(P(a, v1 + dep, z + 3.3), P(b, v1 + dep, z + 3.3), c('#e8ecec'), 0.45);
				if (o.plants && A.R() < o.plants) {
					const [x, y] = P(a + 0.04, v1 + dep * 0.6, z);
					if (o.trees) { A.ctx.save(); A.ctx.translate(x - A.P(0, 0, 0)[0], y - A.P(0, 0, 0)[1]); A.tree(0, 0, 0.42, 0, '#3f8a3e'); A.ctx.restore(); }
					else { A.ctx.fillStyle = c('#4a9a46'); A.ctx.beginPath(); A.ctx.arc(x, y - 2.2, 1.8, 0, 7); A.ctx.fill(); }
				}
				if (!o.plants && A.R() < 0.15) { const [x, y] = P((a + b) / 2, v1 + dep * 0.5, z); A.ctx.fillStyle = c('#ffffff'); A.ctx.fillRect(x - 1, y - 1.8, 2, 1.2); }
			}
		}
	}
	function podium(A, R, u0, v0, u1, v1, h, o) {
		o = o || {};
		const ctx = A.ctx;
		A.box(u0, v0, u1, v1, 0, h, { base: o.col || '#3a3f46' }, {
			wl: (L, H) => { LB.lobby(A, L, H); if (o.sign) { ctx.fillStyle = G.night ? G.glow('#ffffff') : c('#e8e8e8'); ctx.fillRect(L * 0.3, H - 1.4, L * 0.4, 0.9); } },
			wr: (L, H) => A.storefront(L, H, { sign: pick(['#2f8fd8', '#3fae5a', '#e07a3a'], R), wall: o.col || '#3a3f46' }),
		});
		A.awning(u0 + (u1 - u0) * 0.35, u0 + (u1 - u0) * 0.65, v1, h - 1, 0.08, '#2a2a2a');
	}
	function classicTower(A, R, lvl, v) {
		LB.pave(A, '#c8c2b4');
		const wall = pick(['#b8654a', '#c8a888', '#a8553f', '#d8c8a8', '#b8a890'], R), stone = '#d8ccb0', trim = '#ece2cc';
		const h = G.ZONE_H[lvl] * (0.95 + R() * 0.2);
		const u0 = 0.14, v0 = 0.14, u1 = 0.86, v1 = 0.82;
		const wo = { frame: '#f2eee4', panes: [1, 2], head: trim, sill: trim, ac: true, lit: 0.55 };
		const fac = (L, H) => { siding(A, L, H, wall === '#d8c8a8' || wall === '#c8a888' ? 'stone' : 'brick', wall); const n = Math.max(3, Math.round(L * 9)); for (let z = 2; z < H - 5; z += 9) for (let i = 0; i < n; i++) win(A, i * L / n + L / n * 0.3, z, L / n * 0.4, 6, wo); };
		const base = (L, H) => { const ct = A.ctx; ct.fillStyle = c(stone, shadeK(A)); ct.fillRect(0, 0, L, H); siding(A, L, H, 'stone', stone); for (let i = 0; i < 4; i++) win(A, 0.05 + i * (L - 0.1) / 4 + 0.02, 2.5, (L - 0.1) / 4 - 0.04, 9, { frame: '#2a2a2a', panes: [2, 3], head: stone, arch: true, lit: 0.8 }); };
		A.box(u0, v0, u1, v1, 0, 16, { base: stone }, { wl: base, wr: base });
		A.box(u0 - 0.01, v0 - 0.01, u1 + 0.01, v1 + 0.015, 15, 17, { base: trim }, { noAO: true });
		const segs = lvl >= 5 ? [0.55, 0.25, 0.2] : [0.72, 0.28];
		let z = 17, a = u0, b = v0, cc = u1, d = v1;
		for (let s = 0; s < segs.length; s++) {
			const sh = (h - 17) * segs[s];
			A.box(a, b, cc, d, z, z + sh, { base: wall }, { noAO: true, wl: fac, wr: fac, noTop: true });
			z += sh;
			A.box(a - 0.015, b - 0.015, cc + 0.015, d + 0.02, z - 2.4, z, { base: trim }, { noAO: true, noTop: true, wl: (L) => { const ct = A.ctx; ct.fillStyle = c(trim, -0.3); for (let x = 0.02; x < L; x += 0.04) ct.fillRect(x, 0, 0.01, 1.2); } });
			if (s < segs.length - 1) {
				const ins = 0.07;
				LB.roof(A, a, b, cc, d, z, wall, { kit: 'garden', n: 0, stair: false });
				atZ(A, z, () => { A.bush(cc - 0.04, d - 0.04, 0.45); umbrella(A, cc - 0.1, b + 0.08, pick(['#2a4a3a', '#8a2a2a', '#f4f2ec'], R)); });
				for (let t = a; t < cc; t += 0.02) A.line(A.P(t, d, z), A.P(t, d, z + 2.8), c('#2a2a2a'), 0.3);
				a += ins; b += ins; cc -= ins; d -= ins;
			}
		}
		LB.roof(A, a, b, cc, d, z, wall, { tank: true, antenna: lvl >= 5 ? 16 : 0, n: 2 });
		A.awning(0.4, 0.6, v1, 12, 0.14, '#5a1a1a');
		for (const u of [0.42, 0.58]) A.cyl(u, v1 + 0.13, 0.006, 0, 11.6, '#c8a040', { noTop: true });
		for (const u of [0.24, 0.76]) { A.quad(u - 0.04, 0.88, u + 0.04, 0.96, 0, c('#5a4030')); A.tree(u, 0.92, 0.6); }
		lampPost(A, 0.08, 0.92, 10);
	}
	function modernTower(A, R, lvl, v) {
		LB.pave(A, '#d0d0cc');
		const wall = pick(['#e8e8e4', '#d8dadc', '#c8ccd0', '#3a3d42', '#e0d8cc'], R), glass = pick(['#6a98b8', '#7ab0c8', '#5a88a8', '#8ab8c8'], R);
		const h = G.ZONE_H[lvl] * (0.92 + R() * 0.2);
		const u0 = 0.17, v0 = 0.15, u1 = 0.8, v1 = 0.78, ph = 11;
		podium(A, R, 0.1, 0.1, 0.9, 0.86, ph, { sign: true });
		LB.roof(A, 0.1, 0.1, 0.9, 0.86, ph, '#3a3f46', { kit: 'none', stair: false });
		A.quad(0.12, 0.12, 0.88, 0.84, ph, c('#d8d4cc'));
		const vv = v % 3;
		if (vv === 1) {
			atZ(A, ph, () => { A.quad(0.5, 0.12, 0.86, 0.3, 0, c('#6aa856')); });
		}
		balTower(A, R, u0, v0, u1, v1, ph, h - ph, { wall, glass, tex: wall === '#3a3d42' ? 'panel' : null, frame: wall === '#3a3d42' ? '#1e1e1e' : '#e8eaec', pattern: vv === 0 ? null : vv === 1 ? (i, f) => ((i + f) & 1) === 0 : (i, f) => i % 2 === 0 || f % 3 === 0, plants: 0.35 });
		const top = h;
		LB.roof(A, u0, v0, u1, v1, top, wall, { kit: 'none', stair: false });
		const P = A.P;
		// 屋頂泳池與涼亭
		atZ(A, top, () => {
			const ctx = A.ctx;
			const g = ctx.createLinearGradient(...P(u0 + 0.06, v0 + 0.06), ...P(u0 + 0.36, v0 + 0.3)); g.addColorStop(0, c('#5ad0e8')); g.addColorStop(1, c('#2a9ac8'));
			A.quad(u0 + 0.05, v0 + 0.05, u0 + 0.38, v0 + 0.3, 0, c('#e8e2d6')); A.quad(u0 + 0.08, v0 + 0.08, u0 + 0.35, v0 + 0.27, 0, g);
			lounger(A, u0 + 0.44, v0 + 0.1); lounger(A, u0 + 0.5, v0 + 0.1);
			umbrella(A, u0 + 0.5, v0 + 0.3, '#f4f2ec');
			A.bush(u1 - 0.06, v1 - 0.06, 0.5); A.bush(u0 + 0.06, v1 - 0.06, 0.5);
		});
		for (const [cu, cv] of [[u0 + 0.12, v1 - 0.12], [u1 - 0.12, v1 - 0.12], [u1 - 0.12, v0 + 0.36]]) A.cyl(cu, cv, 0.008, top, top + 6, '#c8c8c8', { noTop: true });
		A.box(u0 + 0.08, v0 + 0.32, u1 - 0.08, v1 - 0.08, top + 6, top + 6.8, { base: '#e8e4dc' }, { noAO: true });
		for (let t = u0 + 0.1; t < u1 - 0.08; t += 0.04) A.line(P(t, v0 + 0.32, top + 6.8), P(t, v1 - 0.08, top + 6.8), c('#a8784a'), 0.5);
		A.poly([P(u0, v1, top), P(u1, v1, top), P(u1, v1, top + 3.2), P(u0, v1, top + 3.2)], 'rgba(200,230,245,0.4)');
		A.poly([P(u1, v0, top), P(u1, v1, top), P(u1, v1, top + 3.2), P(u1, v0, top + 3.2)], 'rgba(170,200,220,0.4)');
		if (lvl >= 5) { A.cyl(u0 + 0.1, v0 + 0.1, 0.012, top, top + 22, '#c8c8c8'); const [x, y] = P(u0 + 0.1, v0 + 0.1, top + 23); A.ctx.fillStyle = G.glow('#ff3030'); A.ctx.beginPath(); A.ctx.arc(x, y, 1, 0, 7); A.ctx.fill(); }
		for (const u of [0.04, 0.96]) A.tree(u, 0.96, 0.55);
	}

	// ================= 未來生態住宅 =================
	function futureHome(A, R, lvl, style, v) {
		const dark = style === 3;
		yard(A, dark ? '#4a7a5a' : '#7cc068');
		const P = A.P, ctx = A.ctx;
		const acc = dark ? pick(['#ff7ad9', '#38e8ff', '#8fa8ff'], R) : pick(['#38e8ff', '#7cf0b0', '#ffcf5a'], R);
		const shell = dark ? '#2f3448' : '#f4f6f6';
		A.quad(0.04, 0.6, 0.96, 0.975, 0, c(dark ? '#3a4656' : '#e6ecee'));
		const vv = v % 3;
		if (vv === 0) {
			A.dome(0.4, 0.38, 0, 0.3, shell);
			A.track(0.1, 0.08, 0.7, 0.68, 22);
			const [x, y] = P(0.4, 0.38, 6); const rx = 0.3 * TWh;
			ctx.fillStyle = G.night ? G.glow('#ffd890', 0.8) : c('#6ab0d8', 0.1); ctx.beginPath(); ctx.ellipse(x, y, rx * 0.98, rx * 0.3, 0, 0, Math.PI); ctx.ellipse(x, y - 4, rx * 0.96, rx * 0.3, 0, Math.PI, 0, true); ctx.fill();
			ctx.strokeStyle = G.glow(acc, G.night ? 1 : 0.8); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.ellipse(x, y + 1, rx, rx * 0.32, 0, 0, Math.PI); ctx.stroke();
			A.dome(0.72, 0.3, 0, 0.13, shell);
		} else if (vv === 1) {
			const boxes = [[0.12, 0.14, 0.5, 0.5, 0, 9], [0.32, 0.26, 0.72, 0.6, 9, 18], [0.14, 0.18, 0.44, 0.44, 18, 25]];
			for (const [a, b, cc, d, z0, z1] of boxes) {
				A.box(a, b, cc, d, z0, z1, { base: shell }, { noAO: z0 > 0, wl: (L, H) => { win(A, 0.03, 1, L - 0.06, H - 2.4, { frame: shell, panes: [3, 1], sill: false, glass: dark ? '#4a5a9a' : '#8ad0e0' }); ctx.fillStyle = G.glow(acc, G.night ? 1 : 0.6); ctx.fillRect(0, H - 0.8, L, 0.6); }, wr: (L, H) => { ctx.fillStyle = G.glow(acc, G.night ? 0.9 : 0.5); ctx.fillRect(0, H - 0.8, L, 0.6); } });
				A.quad(a + 0.01, b + 0.01, cc - 0.01, d - 0.01, z1, c('#6aaa56'));
				atZ(A, z1, () => A.bush(cc - 0.05, d - 0.05, 0.4));
			}
		} else {
			const ring = (r, z0, z1) => A.cyl(0.42, 0.38, r, z0, z1, shell, { floors: 0, top: c('#6aaa56') });
			ring(0.28, 0, 8); ring(0.2, 8, 16);
			for (const [r, z] of [[0.28, 1.2], [0.2, 9.2]]) { const [x, y] = P(0.42, 0.38, z); const rx = r * TWh; ctx.fillStyle = G.night ? G.glow('#ffd890', 0.85) : c(dark ? '#4a5a9a' : '#7ac8e0'); ctx.beginPath(); ctx.ellipse(x, y, rx * 1.002, rx / 2, 0, 0, Math.PI); ctx.ellipse(x, y - 5, rx * 1.002, rx / 2, 0, Math.PI, 0, true); ctx.fill(); ctx.strokeStyle = G.glow(acc, G.night ? 1 : 0.7); ctx.lineWidth = 0.6; ctx.beginPath(); ctx.ellipse(x, y - 5.6, rx, rx / 2, 0, 0, Math.PI); ctx.stroke(); }
			atZ(A, 16, () => { A.tree(0.42, 0.38, 0.6, 0, '#4aa04a'); });
		}
		// 太陽能樹
		const [sx, sy] = P(0.86, 0.5, 0);
		ctx.strokeStyle = c('#c8d0d8'); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx, sy - 16); ctx.stroke();
		for (const [dx, dy] of [[-4, -16], [4, -18], [0, -21]]) { ctx.fillStyle = c('#2a4478'); ctx.beginPath(); ctx.ellipse(sx + dx, sy + dy, 3.6, 1.6, -0.3, 0, 7); ctx.fill(); ctx.strokeStyle = c('#8aa4d8'); ctx.lineWidth = 0.3; ctx.stroke(); }
		// 懸浮車停機坪
		const [hx, hy] = P(0.78, 0.82, 0);
		ctx.strokeStyle = G.glow(acc, G.night ? 1 : 0.7); ctx.lineWidth = 0.7; ctx.beginPath(); ctx.ellipse(hx, hy, 7, 3.5, 0, 0, 7); ctx.stroke();
		ctx.fillStyle = c(dark ? '#c8d0f0' : '#f4f4f4'); ctx.beginPath(); ctx.ellipse(hx, hy - 5, 4.5, 2.2, 0, 0, 7); ctx.fill();
		ctx.fillStyle = c('#2a3a5a'); ctx.beginPath(); ctx.ellipse(hx - 0.5, hy - 6, 2.4, 1.2, 0, Math.PI, 0); ctx.fill();
		ctx.fillStyle = G.glow(acc, 0.6); ctx.beginPath(); ctx.ellipse(hx, hy - 3, 3, 0.8, 0, 0, 7); ctx.fill();
		for (let i = 0; i < 6; i++) { const [x, y] = P(0.08 + i * 0.07, 0.8, 0); ctx.fillStyle = G.glow(acc, G.night ? 0.9 : 0.5); ctx.fillRect(x - 0.4, y - 2.5, 0.8, 2.5); }
		bed(A, 0.08, 0.66, 0.5, 0.72, { mulch: dark ? '#3a3a4a' : '#8a7a6a' });
		A.tree(0.1, 0.9, 0.6, 0, dark ? '#3fae8a' : null);
	}
	function forestTower(A, R, lvl, style, v) {
		const dark = style === 3;
		yard(A, dark ? '#4a7a5a' : '#7cc068');
		A.quad(0.04, 0.04, 0.96, 0.96, 0, c(dark ? '#3a4656' : '#e6ecee'));
		const P = A.P;
		const acc = dark ? pick(['#ff7ad9', '#38e8ff', '#8fa8ff'], R) : pick(['#38e8ff', '#7cf0b0', '#ffcf5a'], R);
		const shell = dark ? '#2f3448' : '#f4f6f6', glass = dark ? '#3a4a8a' : '#7ac0d8';
		const h = Math.max(30, G.ZONE_H[lvl] * (0.9 + R() * 0.25));
		const vv = v % 3;
		if (vv === 2 && lvl >= 3) {
			// 階梯式綠金字塔
			let z = 0, a = 0.1, b = 0.1, cc = 0.9, d = 0.9;
			const n = Math.max(3, Math.round(h / 12));
			for (let s = 0; s < n && cc - a > 0.12; s++) {
				const hh = h / n;
				A.box(a, b, cc, d, z, z + hh, { base: shell }, { noAO: z > 0, noTop: true, wl: (L, H) => { win(A, 0.02, 0.8, L - 0.04, H - 2.6, { frame: shell, panes: [Math.round(L * 12), 1], sill: false, glass }); A.ctx.fillStyle = G.glow(acc, G.night ? 1 : 0.55); A.ctx.fillRect(0, H - 0.9, L, 0.6); }, wr: (L, H) => { win(A, 0.02, 0.8, L - 0.04, H - 2.6, { frame: shell, panes: [Math.round(L * 12), 1], sill: false, glass }); } });
				z += hh;
				A.quad(a, b, cc, d, z, c('#5fae5a'));
				for (let u = a + 0.02; u < cc - 0.02; u += 0.08) atZ(A, z, () => A.bush(u, d - 0.03, 0.4, '#3f8a3e'));
				for (let t = b + 0.04; t < d - 0.04; t += 0.09) atZ(A, z, () => A.bush(cc - 0.03, t, 0.38, '#4a9a46'));
				a += 0.06; b += 0.06; cc -= 0.06; d -= 0.06;
			}
			atZ(A, z, () => A.tree((a + cc) / 2, (b + d) / 2, 0.8, 0, '#3f8a3e'));
			LB.futureCrown(A, a, b, cc, d, z + 6, style, R);
			return;
		}
		const u0 = 0.2, v0 = 0.2, u1 = 0.8, v1 = 0.8;
		if (vv === 1 && lvl >= 3) {
			const r = 0.27;
			A.cyl(0.5, 0.5, r, 0, h, shell, { floors: 6, glass });
			for (let z = 8; z < h - 2; z += 8) {
				A.cyl(0.5, 0.5, r + 0.05, z - 1, z, '#ffffff', { noTop: false, top: c('#6aaa56') });
				const [x, y] = P(0.5, 0.5, z); const rx = (r + 0.05) * TWh;
				for (let i = 0; i < 9; i++) { const t = (i + 0.5) / 9 * Math.PI; const bx = x - Math.cos(t) * rx * 0.92, by = y + Math.sin(t) * rx * 0.46; A.ctx.fillStyle = c('#3f8a3e', (A.R() - 0.5) * 0.3); A.ctx.beginPath(); A.ctx.arc(bx, by - 1.6, 1.5 + A.R(), 0, 7); A.ctx.fill(); }
				A.ctx.strokeStyle = G.glow(acc, G.night ? 0.9 : 0.4); A.ctx.lineWidth = 0.5; A.ctx.beginPath(); A.ctx.ellipse(x, y + 0.5, rx, rx / 2, 0, 0, Math.PI); A.ctx.stroke();
			}
			LB.futureCrown(A, 0.3, 0.3, 0.7, 0.7, h, style, R);
			return;
		}
		balTower(A, R, u0, v0, u1, v1, 0, h, { wall: shell, glass, frame: dark ? '#4a5270' : '#e8eef0', slab: dark ? '#4a5270' : '#ffffff', plants: 0.85, trees: true, dep: 0.07, rail: dark ? 'rgba(255,120,220,0.25)' : 'rgba(190,230,240,0.35)' });
		A.quad(u0, v0, u1, v1, h, c('#5fae5a'));
		LB.futureCrown(A, u0, v0, u1, v1, h, style, R);
		for (let z = 12; z < h - 3; z += 24) {
			A.faceL(u0, v1, z, () => { A.ctx.fillStyle = G.glow(acc, G.night ? 0.95 : 0.5); A.ctx.fillRect(0, 0, u1 - u0, 0.8); });
		}
	}

	// ================= 入口 =================
	const C1 = [cottage, craftsman, farmhouse, tudor, ranch, victorian];
	const C2 = [cottage, craftsman, farmhouse, tudor, (A, R) => townRow(A, R, false), victorian];
	const M1 = [modernBox, suburban, shedHouse, mFarm, gableFront, midcentury];
	const M2 = [modernBox, suburban, (A, R) => townRow(A, R, true), mFarm, gableFront, shedHouse];
	G.drawRes = function (A, lvl, style, v) {
		const R = A.R;
		v = v % 6;
		if (style >= 2) { if (lvl <= 2) futureHome(A, R, lvl, style, v); else forestTower(A, R, lvl, style, v); return; }
		if (lvl === 1) return (style === 0 ? C1 : M1)[v](A, R, false);
		if (lvl === 2) return (style === 0 ? C2 : M2)[v](A, R, true);
		if (lvl === 3) {
			if (style === 0) return [brownstones, walkup, gardenApts][v % 3](A, R);
			return [nordic, terraces, nordic][v % 3](A, R);
		}
		if (style === 0) return classicTower(A, R, lvl, v);
		return modernTower(A, R, lvl, v);
	};
	// 2×2 大型住宅（現代、未來）
	G.drawResBig = function (A, lvl, style, v) {
		if (style === 0) return false;
		const R = A.R, P = A.P;
		yard(A, '#7cb457');
		A.quad(0, 0, 2, 2, 0, c(style >= 2 ? '#e6ecee' : '#d4d0c8'));
		const H = G.ZONE_H[lvl] * (1.15 + R() * 0.3);
		if (style === 1) {
			podium(A, R, 0.12, 0.12, 1.88, 1.88, 13, { sign: true });
			LB.roof(A, 0.12, 0.12, 1.88, 1.88, 13, '#3a3f46', { kit: 'none', stair: false });
			A.quad(0.14, 0.14, 1.86, 1.86, 13, c('#6aa856'));
			atZ(A, 13, () => {
				const ctx = A.ctx;
				A.quad(1.1, 1.1, 1.75, 1.6, 0, c('#e8e2d6'));
				const g = ctx.createLinearGradient(...P(1.15, 1.15), ...P(1.7, 1.55)); g.addColorStop(0, c('#5ad0e8')); g.addColorStop(1, c('#2a9ac8'));
				A.quad(1.15, 1.15, 1.7, 1.55, 0, g);
				for (let i = 0; i < 4; i++) lounger(A, 1.2 + i * 0.12, 1.68);
				umbrella(A, 1.8, 1.2, '#f4f2ec');
				for (const [u, vv] of [[0.3, 1.7], [0.6, 1.75], [1.8, 0.4], [1.75, 0.8]]) A.tree(u, vv, 0.6);
			});
			const wall = pick(['#e8e8e4', '#d8dadc', '#3a3d42'], R), glass = pick(['#6a98b8', '#7ab0c8'], R);
			balTower(A, R, 0.25, 0.25, 0.95, 0.95, 13, H, { wall, glass, plants: 0.3, frame: '#e8eaec' });
			LB.roof(A, 0.25, 0.25, 0.95, 0.95, 13 + H, wall, { heli: true, kit: 'none', stair: false });
			balTower(A, R, 1.15, 0.3, 1.75, 0.95, 13, H * 0.62, { wall, glass, plants: 0.3, pattern: (i, f) => ((i + f) & 1) === 0 });
			LB.roof(A, 1.15, 0.3, 1.75, 0.95, 13 + H * 0.62, wall, { kit: 'garden', n: 1 });
			balTower(A, R, 0.3, 1.15, 0.95, 1.75, 13, H * 0.45, { wall, glass, plants: 0.3 });
			LB.roof(A, 0.3, 1.15, 0.95, 1.75, 13 + H * 0.45, wall, { kit: 'solar' });
			return true;
		}
		const dark = style === 3;
		const shell = dark ? '#2f3448' : '#f4f6f6', glass = dark ? '#3a4a8a' : '#7ac0d8', acc = dark ? '#ff7ad9' : '#38e8ff';
		for (const [u, vv] of [[0.15, 1.85], [1.0, 1.9], [1.85, 1.0], [1.88, 1.88], [1.85, 0.2]]) A.tree(u, vv, 0.7, 0, '#4aa04a');
		const opt = { wall: shell, glass, frame: dark ? '#4a5270' : '#e8eef0', slab: dark ? '#4a5270' : '#ffffff', plants: 0.85, trees: true, dep: 0.08 };
		balTower(A, R, 0.3, 0.3, 0.95, 0.95, 0, H * 1.2, opt);
		A.quad(0.3, 0.3, 0.95, 0.95, H * 1.2, c('#5fae5a'));
		LB.futureCrown(A, 0.3, 0.3, 0.95, 0.95, H * 1.2, style, R);
		A.box(0.95, 0.55, 1.15, 0.75, H * 0.55, H * 0.55 + 7, { base: shell }, { noAO: true, wl: (L, Hh) => A.curtain(L, Hh, { glass, fh: 6 }) });
		A.quad(0.95, 0.55, 1.15, 0.75, H * 0.55 + 7, c('#5fae5a'));
		balTower(A, R, 1.15, 0.35, 1.75, 0.95, 0, H * 0.9, opt);
		A.quad(1.15, 0.35, 1.75, 0.95, H * 0.9, c('#5fae5a'));
		LB.futureCrown(A, 1.15, 0.35, 1.75, 0.95, H * 0.9, style, R);
		futureHomeLite(A, R, 0.4, 1.4, shell, acc);
		return true;
	};
	function futureHomeLite(A, R, u, v, shell, acc) {
		A.dome(u + 0.15, v + 0.1, 0, 0.22, shell);
		A.dome(u + 0.6, v + 0.15, 0, 0.18, shell);
		const ctx = A.ctx;
		for (let i = 0; i < 8; i++) { const [x, y] = A.P(u + i * 0.12, v + 0.42, 0); ctx.fillStyle = G.glow(acc, G.night ? 0.9 : 0.5); ctx.fillRect(x - 0.4, y - 2.5, 0.8, 2.5); }
	}
})();
