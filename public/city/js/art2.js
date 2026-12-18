'use strict';
// 千年之城 — 公共設施與電廠的精靈圖
(function () {
	const c = (h, k, a) => G.c(h, k, a);
	const H = { // 精靈圖高度
		coal: 80, gas: 60, solar: 30, wind: 90, fission: 110, fusion: 80, antimatter: 120, blackhole: 140, dyson: 220,
		pump: 30, tower: 60, desal: 50, airwater: 120,
		police: 50, policehq: 90, fire: 50, clinic: 45, hospital: 90, nanomed: 120,
		school: 50, univ: 80, library: 50, research: 90, quantum: 90,
		bus: 30, metro: 50, maglev: 70, teleport: 120,
		park: 30, plaza: 40, bigpark: 40, skygarden: 110,
		cityhall: 90, stadium: 70, spire: 260, arcology: 260, elevator: 420,
	};
	G.drawStruct = function (type) {
		const b = G.B[type];
		return G.sprite('s_' + type, b.w, b.h, H[type] || 80, (ctx, A) => (DRAW[type] || generic)(A, b, ctx), type.length * 31 + type.charCodeAt(0));
	};

	function yard(A, b, col, n) { A.ground(0, 0, b.w, b.h, col || '#b9b4a8', { n: n || 14 }); }
	function grassYard(A, b) { A.ground(0, 0, b.w, b.h, '#7fb35a', { n: 30 }); }
	function trees(A, list) { for (const [u, v, s, t] of list) A.tree(u, v, s || 0.8, t || 0); }
	function parking(A, u0, v0, u1, v1) {
		A.quad(u0, v0, u1, v1, 0, c('#5a5d62'));
		const ctx = A.ctx;
		ctx.strokeStyle = c('#ffffff', 0, 0.6); ctx.lineWidth = 0.4;
		for (let u = u0 + 0.15; u < u1; u += 0.15) { const a = A.P(u, v0 + 0.05), b = A.P(u, v0 + 0.3); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
		const cols = ['#c0392b', '#ecf0f1', '#2c3e50', '#2980b9', '#95a5a6'];
		for (let u = u0 + 0.08; u < u1 - 0.1; u += 0.15) if (A.R() < 0.7) A.car(u + 0.07, v0 + 0.17, false, cols[(A.R() * 5) | 0]);
	}
	function flag(A, u, v, z, col) {
		const ctx = A.ctx, [x, y] = A.P(u, v, z);
		ctx.strokeStyle = c('#ddd'); ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 16); ctx.stroke();
		ctx.fillStyle = c(col || '#d03030'); ctx.fillRect(x, y - 16, 6, 4);
	}
	// 通用公共建築
	function civic(A, b, o) {
		const ctx = A.ctx;
		yard(A, b, o.yard);
		const m = o.m || 0.18;
		const u0 = m, v0 = m, u1 = b.w - m, v1 = b.h - m - (o.front || 0.2);
		A.shadow(u0, v0, u1, v1, o.h, 0.24);
		A.box(u0, v0, u1, v1, 0, o.h, { base: o.wall }, {
			wl: (L, Hh) => { A.windows(L, Hh, { fh: o.fh || 9, cpt: o.cpt || 3, glass: o.glass || '#9cc0d8', frame: o.frame, lit: 0.6, z0: o.z0 || 4 }); if (o.wl) o.wl(L, Hh); },
			wr: (L, Hh) => { A.windows(L, Hh, { fh: o.fh || 9, cpt: o.cpt || 3, glass: o.glass || '#9cc0d8', lit: 0.5, z0: o.z0 || 4 }); if (o.wr) o.wr(L, Hh); },
		});
		A.quad(u0, v0, u1, v1, o.h, c(o.roof || o.wall, 0.05));
		A.quad(u0 + 0.05, v0 + 0.05, u1 - 0.05, v1 - 0.05, o.h, c(o.roof || '#8a8c8e', -0.05));
		return { u0, v0, u1, v1 };
	}
	function generic(A, b) { civic(A, b, { wall: '#c8c0b0', h: 20 }); }

	const DRAW = {
		// ===== 電力 =====
		coal(A, b, ctx) {
			yard(A, b, '#8a8478', 30);
			// 煤堆
			for (let i = 0; i < 3; i++) { const [x, y] = A.P(0.4 + i * 0.4, 2.55, 0); ctx.fillStyle = c('#2a2a2a'); ctx.beginPath(); ctx.ellipse(x, y, 9, 4, 0, Math.PI, 0); ctx.fill(); ctx.fillStyle = c('#444'); ctx.beginPath(); ctx.ellipse(x - 2, y - 2, 4, 1.5, 0, 0, 7); ctx.fill(); }
			A.shadow(0.2, 0.2, 2.2, 2.0, 30, 0.25);
			A.box(0.2, 0.2, 2.2, 2.0, 0, 24, { base: '#8a5a44' }, {
				wl: (L, Hh) => { A.windows(L, Hh, { fh: 8, cpt: 4, z0: 10, glass: '#c8b080', lit: 0.8, litc: '#ffb060' }); ctx.fillStyle = c('#4a3a30'); ctx.fillRect(0.3, 0, 0.4, 9); },
				wr: (L, Hh) => A.windows(L, Hh, { fh: 8, cpt: 4, z0: 10, glass: '#c8b080', lit: 0.8, litc: '#ffb060' }),
			});
			A.quad(0.2, 0.2, 2.2, 2.0, 24, c('#6a6460'));
			A.box(0.4, 0.4, 1.6, 1.0, 24, 32, { base: '#7a5040' });
			A.cyl(2.6, 0.6, 0.18, 0, 70, '#9a4a3a', { bands: [[60, 64, '#e8e0d0'], [40, 43, '#e8e0d0']], hole: true });
			A.cyl(2.6, 1.4, 0.18, 0, 62, '#8a4434', { bands: [[52, 56, '#e8e0d0']], hole: true });
			// 輸送帶
			ctx.strokeStyle = c('#555'); ctx.lineWidth = 2; const p = A.P(1.2, 2.0, 10), q = A.P(1.0, 2.6, 2); ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
		},
		gas(A, b, ctx) {
			yard(A, b, '#b5b2aa');
			A.cyl(0.8, 0.8, 0.5, 0, 26, '#d8dcd8', { top: c('#c0c4c0') });
			A.cyl(0.8, 2.1, 0.45, 0, 22, '#c8d0d0', { top: c('#b0b8b8') });
			A.shadow(1.6, 0.4, 2.8, 2.6, 26, 0.22);
			A.box(1.6, 0.4, 2.8, 2.6, 0, 22, { base: '#a8b4bc' }, { wl: (L, Hh) => A.windows(L, Hh, { fh: 8, cpt: 5, glass: '#bcd', lit: 0.7 }), wr: (L, Hh) => { ctx.fillStyle = c('#e0a020'); ctx.fillRect(0, Hh - 4, L, 1.5); A.windows(L, Hh, { fh: 8, cpt: 3, lit: 0.6 }); } });
			A.quad(1.6, 0.4, 2.8, 2.6, 22, c('#7a8088'));
			A.cyl(2.3, 1.0, 0.12, 22, 52, '#e8e8e8', { bands: [[46, 49, '#3a8ad0']], hole: true });
			A.cyl(2.3, 1.9, 0.12, 22, 48, '#e8e8e8', { bands: [[42, 45, '#3a8ad0']], hole: true });
			ctx.strokeStyle = c('#c0a040'); ctx.lineWidth = 1.5; const p = A.P(1.3, 0.8, 6), q = A.P(1.6, 1.2, 6); ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
		},
		solar(A, b, ctx) {
			grassYard(A, b);
			for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) {
				const u = 0.25 + i * 0.9, v = 0.2 + j * 0.53;
				const P = A.P;
				// 支架
				ctx.strokeStyle = c('#777'); ctx.lineWidth = 0.6;
				const s = P(u + 0.35, v + 0.2, 0); ctx.beginPath(); ctx.moveTo(s[0], s[1]); ctx.lineTo(s[0], s[1] - 4); ctx.stroke();
				const g = ctx.createLinearGradient(...P(u, v, 6), ...P(u + 0.7, v + 0.35, 2));
				g.addColorStop(0, c('#3a5a9a', 0.3)); g.addColorStop(1, c('#1a2a5a'));
				A.poly([P(u, v, 6), P(u + 0.7, v, 6), P(u + 0.7, v + 0.35, 2), P(u, v + 0.35, 2)], g, c('#c0c8d8', 0, 0.8), 0.4);
				ctx.strokeStyle = c('#8aa0d0', 0, 0.4); ctx.lineWidth = 0.3;
				for (let k = 1; k < 4; k++) { const a = P(u + k * 0.175, v, 6), bb = P(u + k * 0.175, v + 0.35, 2); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(bb[0], bb[1]); ctx.stroke(); }
			}
		},
		wind(A, b, ctx) {
			grassYard(A, b);
			A.cyl(0.5, 0.5, 0.12, 0, 2, '#bbb');
			const [x, y] = A.P(0.5, 0.5, 0);
			const g = ctx.createLinearGradient(x - 2, 0, x + 2, 0); g.addColorStop(0, c('#ffffff')); g.addColorStop(1, c('#b8bcc0'));
			ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 2.2, y); ctx.lineTo(x - 1, y - 70); ctx.lineTo(x + 1, y - 70); ctx.lineTo(x + 2.2, y); ctx.closePath(); ctx.fill();
			ctx.fillStyle = c('#e8eaec'); ctx.beginPath(); ctx.ellipse(x + 1, y - 71, 4, 2.2, 0, 0, 7); ctx.fill();
		},
		fission(A, b, ctx) {
			yard(A, b, '#b0aca2');
			A.cooling(1.0, 1.0, 0.85, 70, '#d8d4cc');
			A.cooling(1.0, 2.9, 0.75, 62, '#d0ccc4');
			A.shadow(2.2, 1.6, 3.7, 3.6, 30, 0.22);
			A.cyl(3.0, 0.9, 0.55, 0, 24, '#e0e0dc', { top: c('#d0d0cc') });
			A.dome(3.0, 0.9, 24, 0.55, '#e8e8e4');
			A.box(2.2, 1.8, 3.7, 3.6, 0, 20, { base: '#b8c0c8' }, { wl: (L, Hh) => A.windows(L, Hh, { fh: 8, cpt: 4, lit: 0.6 }), wr: (L, Hh) => { ctx.fillStyle = c('#f0c020'); ctx.fillRect(0, 14, L, 2); } });
			A.quad(2.2, 1.8, 3.7, 3.6, 20, c('#8a9098'));
			// 輻射標誌
			const [x, y] = A.P(2.95, 2.7, 20); ctx.fillStyle = c('#f0c020'); ctx.beginPath(); ctx.arc(x, y, 3, 0, 7); ctx.fill(); ctx.fillStyle = c('#222'); ctx.beginPath(); ctx.arc(x, y, 1, 0, 7); ctx.fill();
		},
		fusion(A, b, ctx) {
			yard(A, b, '#d0d6da');
			A.shadow(0.3, 0.3, 2.7, 2.7, 40, 0.22);
			A.box(0.3, 0.3, 2.7, 2.7, 0, 12, { base: '#e8eef2' }, { wl: (L, Hh) => { ctx.fillStyle = G.glow('#38e8ff', G.night ? 1 : 0.7); ctx.fillRect(0, 5, L, 1.5); }, wr: (L, Hh) => { ctx.fillStyle = G.glow('#38e8ff', G.night ? 0.9 : 0.6); ctx.fillRect(0, 5, L, 1.5); } });
			// 托卡馬克環
			const [x, y] = A.P(1.5, 1.5, 22);
			const rx = 46, ry = 23;
			ctx.lineWidth = 12; ctx.strokeStyle = c('#b8c4d0');
			ctx.beginPath(); ctx.ellipse(x, y, rx * 0.7, ry * 0.7, 0, Math.PI, Math.PI * 2); ctx.stroke();
			ctx.lineWidth = 4; ctx.strokeStyle = G.glow('#8af0ff', G.night ? 1 : 0.8);
			ctx.beginPath(); ctx.ellipse(x, y, rx * 0.7, ry * 0.7, 0, 0, Math.PI * 2); ctx.stroke();
			ctx.lineWidth = 12; ctx.strokeStyle = c('#c8d4e0');
			ctx.beginPath(); ctx.ellipse(x, y, rx * 0.7, ry * 0.7, 0, 0, Math.PI); ctx.stroke();
			ctx.strokeStyle = c('#7a8a9a'); ctx.lineWidth = 1;
			for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const px = x + Math.cos(a) * rx * 0.7, py = y + Math.sin(a) * ry * 0.7; ctx.beginPath(); ctx.moveTo(px, py - 6); ctx.lineTo(px, py + 6); ctx.stroke(); }
			A.cyl(1.5, 1.5, 0.2, 12, 40, '#dfe6ec');
		},
		antimatter(A, b, ctx) {
			yard(A, b, '#2c3040');
			A.quad(0.2, 0.2, 2.8, 2.8, 0, c('#3a4058'));
			for (const [u, v] of [[0.4, 0.4], [2.6, 0.4], [0.4, 2.6], [2.6, 2.6]]) A.cyl(u, v, 0.12, 0, 60, '#5a6080', { bands: [[50, 53, '#ff7ad9']] });
			A.sphere(1.5, 1.5, 48, 0.75, '#8a5ac8', '#ff7ad9');
			const [x, y] = A.P(1.5, 1.5, 48);
			for (let i = 0; i < 3; i++) { ctx.strokeStyle = G.glow(i === 1 ? '#ffffff' : '#ff9ae8', 0.8); ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(x, y, 40, 10 + i * 6, i * 0.5 - 0.5, 0, Math.PI * 2); ctx.stroke(); }
		},
		blackhole(A, b, ctx) {
			yard(A, b, '#1a1c2a');
			A.quad(0.2, 0.2, 3.8, 3.8, 0, c('#262a3e'));
			for (const [u, v] of [[0.4, 0.4], [3.6, 0.4], [0.4, 3.6], [3.6, 3.6]]) {
				A.cyl(u, v, 0.15, 0, 80, '#3a3e5a', { bands: [[70, 74, '#a070ff'], [40, 42, '#a070ff']] });
			}
			const [x, y] = A.P(2, 2, 70);
			// 吸積盤（靜態部分）
			const g = ctx.createRadialGradient(x, y, 6, x, y, 60);
			g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.18, G.glow('#ffd8a0', 0.95)); g.addColorStop(0.35, G.glow('#ff7a3a', 0.7)); g.addColorStop(0.7, G.glow('#8a3aff', 0.3)); g.addColorStop(1, 'rgba(60,20,120,0)');
			ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.3); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 60, 0, 7); ctx.fill(); ctx.restore();
			ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(x, y, 10, 0, 7); ctx.fill();
			ctx.strokeStyle = G.glow('#ffe8c0', 0.9); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x, y, 11, 0, 7); ctx.stroke();
		},
		dyson(A, b, ctx) {
			yard(A, b, '#d8dce4');
			A.quad(0.2, 0.2, 3.8, 3.8, 0, c('#e8ecf2'));
			A.box(0.4, 0.4, 3.6, 3.6, 0, 10, { base: '#f0f4f8' }, { wl: (L) => { ctx.fillStyle = G.glow('#ffcf5a', G.night ? 1 : 0.7); ctx.fillRect(0, 4, L, 1.5); }, wr: (L) => { ctx.fillStyle = G.glow('#ffcf5a', G.night ? 0.9 : 0.6); ctx.fillRect(0, 4, L, 1.5); } });
			// 巨大接收碟
			const [x, y] = A.P(2, 2, 40);
			A.cyl(2, 2, 0.25, 10, 40, '#d0d8e0');
			ctx.save(); ctx.translate(x, y);
			const g = ctx.createLinearGradient(-60, 0, 60, 0); g.addColorStop(0, c('#ffffff')); g.addColorStop(0.5, c('#e0e4f0')); g.addColorStop(1, c('#9aa4b8'));
			ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, 62, 26, 0, 0, Math.PI * 2); ctx.fill();
			ctx.fillStyle = c('#c8a040'); ctx.beginPath(); ctx.ellipse(0, -2, 50, 20, 0, 0, Math.PI * 2); ctx.fill();
			ctx.strokeStyle = c('#806020', 0, 0.5); ctx.lineWidth = 0.5;
			for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; ctx.beginPath(); ctx.moveTo(0, -2); ctx.lineTo(Math.cos(a) * 50, -2 + Math.sin(a) * 20); ctx.stroke(); }
			ctx.restore();
			// 三腳架
			ctx.strokeStyle = c('#b0b8c8'); ctx.lineWidth = 1.5;
			for (const a of [0.3, 2.4, 4.4]) { ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * 48, y - 2 + Math.sin(a) * 18); ctx.lineTo(x, y - 60); ctx.stroke(); }
			ctx.fillStyle = G.glow('#ffffff'); ctx.beginPath(); ctx.arc(x, y - 60, 4, 0, 7); ctx.fill();
		},
		// ===== 水利 =====
		pump(A, b, ctx) {
			yard(A, b, '#a8b0b4');
			A.box(0.2, 0.2, 0.8, 0.7, 0, 12, { base: '#5a8ab0' }, { wl: (L, Hh) => A.windows(L, Hh, { fh: 7, cpt: 3, lit: 0.5 }) });
			A.quad(0.2, 0.2, 0.8, 0.7, 12, c('#3a5a7a'));
			ctx.strokeStyle = c('#3a6a9a'); ctx.lineWidth = 2; const p = A.P(0.5, 0.7, 3), q = A.P(0.5, 1.0, 3); ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
		},
		tower(A, b, ctx) {
			grassYard(A, b);
			for (const [u, v] of [[0.3, 0.3], [0.7, 0.3], [0.3, 0.7], [0.7, 0.7]]) A.cyl(u, v, 0.03, 0, 36, '#8a9aa8', { noTop: true });
			A.cyl(0.5, 0.5, 0.33, 34, 50, '#7ab0d8', { top: c('#5a90b8') });
			A.dome(0.5, 0.5, 50, 0.33, '#6aa0c8');
		},
		desal(A, b, ctx) {
			yard(A, b, '#b8c0c4');
			A.box(0.2, 0.2, 1.8, 1.2, 0, 16, { base: '#e8ecef' }, { wl: (L, Hh) => A.windows(L, Hh, { fh: 7, cpt: 5, lit: 0.6 }), wr: (L, Hh) => A.windows(L, Hh, { fh: 7, cpt: 3, lit: 0.5 }) });
			A.quad(0.2, 0.2, 1.8, 1.2, 16, c('#a0aab0'));
			for (let i = 0; i < 3; i++) A.cyl(0.45 + i * 0.55, 1.6, 0.2, 0, 14, '#5aa0d0', { top: c('#4a88b8') });
		},
		airwater(A, b, ctx) {
			yard(A, b, '#c8d4dc');
			A.cyl(1, 1, 0.5, 0, 90, '#e8f0f4', { bands: [[20, 22, '#38e8ff'], [45, 47, '#38e8ff'], [70, 72, '#38e8ff']] });
			const [x, y] = A.P(1, 1, 90);
			ctx.strokeStyle = c('#b0c0d0'); ctx.lineWidth = 1;
			for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * 30, y + Math.sin(a) * 12 - 4); ctx.stroke(); }
			ctx.strokeStyle = G.glow('#8af0ff', 0.7); ctx.beginPath(); ctx.ellipse(x, y - 4, 30, 12, 0, 0, 7); ctx.stroke();
		},
		// ===== 治安消防 =====
		police(A, b, ctx) {
			const r = civic(A, b, { wall: '#d8dce4', h: 22, roof: '#4a5a8a', cpt: 3, wl: (L) => { ctx.fillStyle = c('#2a4a8a'); ctx.fillRect(0, 17, L, 3); } });
			A.faceL(0.6, r.v1, 0, () => { ctx.fillStyle = c('#2a3a5a'); ctx.fillRect(0, 0, 0.3, 8); });
			A.car(0.5, 1.88, true, '#1a2a5a'); A.car(1.2, 1.88, true, '#f0f0f0');
			flag(A, 1.7, 1.7, 0, '#2a5ac0');
			const [x, y] = A.P(1, 1, 22); ctx.fillStyle = G.glow('#3a7aff'); ctx.fillRect(x - 3, y - 3, 2.5, 2); ctx.fillStyle = G.glow('#ff3a3a'); ctx.fillRect(x + 0.5, y - 3, 2.5, 2);
		},
		policehq(A, b, ctx) {
			yard(A, b, '#b8bcc4');
			A.shadow(0.3, 0.3, 2.7, 2.4, 60, 0.25);
			A.box(0.3, 0.3, 2.7, 2.4, 0, 18, { base: '#c8ccd8' }, { wl: (L, Hh) => A.windows(L, Hh, { fh: 8, cpt: 4, lit: 0.6 }), wr: (L, Hh) => A.windows(L, Hh, { fh: 8, cpt: 4, lit: 0.6 }) });
			const g = (L, Hh) => A.curtain(L, Hh, { glass: '#3a5a9a', fh: 6 });
			A.box(0.7, 0.6, 2.1, 1.9, 18, 70, { base: '#a8b0c8' }, { wl: g, wr: g });
			A.quad(0.7, 0.6, 2.1, 1.9, 70, c('#5a6a8a'));
			const [x, y] = A.P(1.4, 1.25, 70); ctx.fillStyle = c('#ddd'); ctx.beginPath(); ctx.ellipse(x, y, 10, 5, 0, 0, 7); ctx.fill(); ctx.fillStyle = c('#f0c020'); ctx.font = 'bold 6px sans-serif'; ctx.fillText('H', x - 2, y + 2);
			for (let i = 0; i < 4; i++) A.car(0.5 + i * 0.5, 2.75, true, i % 2 ? '#1a2a5a' : '#f0f0f0');
		},
		fire(A, b, ctx) {
			yard(A, b, '#c0b8ac');
			A.shadow(0.2, 0.2, 1.8, 1.5, 30, 0.24);
			A.box(0.2, 0.2, 1.8, 1.5, 0, 20, { base: '#b84a3a' }, {
				wl: (L, Hh) => { for (let i = 0; i < 3; i++) { ctx.fillStyle = c('#e8e4dc'); ctx.fillRect(0.08 + i * 0.5, 0, 0.4, 11); ctx.fillStyle = c('#9a9a9a', 0, 0.5); for (let z = 2; z < 11; z += 2) ctx.fillRect(0.08 + i * 0.5, z, 0.4, 0.3); } A.windows(L, Hh, { fh: 8, cpt: 4, z0: 13, lit: 0.6, frame: '#eee' }); },
				wr: (L, Hh) => A.windows(L, Hh, { fh: 8, cpt: 3, lit: 0.5, frame: '#eee' }),
			});
			A.quad(0.2, 0.2, 1.8, 1.5, 20, c('#6a4a40'));
			A.box(1.35, 0.25, 1.75, 0.65, 20, 36, { base: '#a8402f' }, { wl: (L, Hh) => A.windows(L, Hh, { fh: 7, cpt: 2, z0: 8 }) });
			A.quad(1.35, 0.25, 1.75, 0.65, 36, c('#5a3a30'));
			A.box(0.4, 1.6, 0.95, 1.85, 0.5, 6, { base: '#d02a20' }); A.box(1.05, 1.6, 1.6, 1.85, 0.5, 6, { base: '#d02a20' });
		},
		// ===== 醫療 =====
		clinic(A, b, ctx) {
			const r = civic(A, b, { wall: '#f2f2ee', h: 18, roof: '#b8c4c8', glass: '#a0d0e0' });
			const [x, y] = A.P(1, 0.9, 18); ctx.fillStyle = c('#e02a2a'); ctx.fillRect(x - 4, y - 1.5, 8, 3); ctx.fillRect(x - 1.5, y - 4, 3, 8);
			A.sign(0.4, r.v1, 14, 0.6, 3, '#e02a2a');
			trees(A, [[0.15, 1.85], [1.85, 0.15]]);
		},
		hospital(A, b, ctx) {
			yard(A, b, '#c8ccc8');
			A.shadow(0.25, 0.25, 2.75, 2.1, 60, 0.25);
			const w = (L, Hh) => A.windows(L, Hh, { fh: 7, cpt: 5, wf: 0.7, hf: 0.5, glass: '#a0d0e0', lit: 0.75 });
			A.box(0.25, 0.25, 2.75, 2.1, 0, 22, { base: '#f0f2f2' }, { wl: w, wr: w });
			A.quad(0.25, 0.25, 2.75, 2.1, 22, c('#d0d8d8'));
			A.box(0.5, 0.45, 1.8, 1.6, 22, 62, { base: '#f4f6f6' }, { wl: w, wr: w });
			A.quad(0.5, 0.45, 1.8, 1.6, 62, c('#c8d0d0'));
			const [x, y] = A.P(1.15, 1.02, 62); ctx.strokeStyle = c('#e8e8e8'); ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(x, y, 12, 6, 0, 0, 7); ctx.stroke();
			ctx.fillStyle = c('#e02a2a'); ctx.fillRect(x - 5, y - 1.2, 10, 2.4); ctx.fillRect(x - 1.2, y - 4, 2.4, 8);
			A.faceL(0.8, 2.1, 10, () => { ctx.fillStyle = G.night ? G.glow('#ff4a4a') : c('#e02a2a'); ctx.fillRect(0, 0, 0.8, 4); });
			A.box(1.9, 2.2, 2.5, 2.6, 0, 3, { base: '#e8e8e8' });
			A.box(1.95, 2.25, 2.3, 2.45, 3, 7, { base: '#f8f8f8' }, { wl: (L) => { ctx.fillStyle = c('#e02a2a'); ctx.fillRect(0, 1, L, 1); } });
			trees(A, [[0.2, 2.8], [2.8, 0.2], [0.6, 2.8]]);
		},
		nanomed(A, b, ctx) {
			yard(A, b, '#d8e4e8');
			A.quad(0.2, 0.2, 2.8, 2.8, 0, c('#8fc27a'));
			A.cyl(1.5, 1.5, 0.95, 0, 30, '#f4f8fa', { bands: [[12, 14, '#7cf0b0'], [24, 26, '#7cf0b0']] });
			A.cyl(1.5, 1.5, 0.6, 30, 80, '#eef6f8', { bands: [[50, 52, '#7cf0b0'], [70, 72, '#7cf0b0']] });
			A.dome(1.5, 1.5, 80, 0.6, '#e0f8f0');
			const [x, y] = A.P(1.5, 1.5, 98); ctx.fillStyle = G.glow('#7cf0b0'); ctx.fillRect(x - 5, y - 1.5, 10, 3); ctx.fillRect(x - 1.5, y - 5, 3, 10);
		},
		// ===== 教育 =====
		school(A, b, ctx) {
			yard(A, b, '#c8b89a');
			// 操場
			A.quad(1.1, 0.15, 1.9, 1.85, 0, c('#b05a3a'));
			ctx.strokeStyle = c('#ffffff', 0, 0.8); ctx.lineWidth = 0.5; A.poly([A.P(1.2, 0.3), A.P(1.8, 0.3), A.P(1.8, 1.7), A.P(1.2, 1.7)], null, c('#fff', 0, 0.7));
			A.shadow(0.15, 0.15, 1.0, 1.8, 25, 0.24);
			A.box(0.15, 0.15, 1.0, 1.8, 0, 22, { base: '#b8654a' }, { wl: (L, Hh) => A.windows(L, Hh, { fh: 9, cpt: 4, frame: '#f0e8d8', lit: 0.5 }), wr: (L, Hh) => A.windows(L, Hh, { fh: 9, cpt: 6, frame: '#f0e8d8', lit: 0.5 }) });
			gable(A, 0.15, 0.15, 1.0, 1.8, 22, 8, '#5a4a44');
			// 鐘樓
			A.box(0.45, 0.85, 0.7, 1.1, 26, 40, { base: '#c87a5a' });
			const [x, y] = A.P(0.7, 0.98, 34); ctx.fillStyle = c('#f8f4e8'); ctx.beginPath(); ctx.arc(x - 3, y, 2.5, 0, 7); ctx.fill();
			flag(A, 1.9, 1.9, 0, '#d03030');
		},
		library(A, b, ctx) {
			yard(A, b, '#cfc6b4');
			A.shadow(0.25, 0.25, 1.75, 1.5, 30, 0.22);
			A.box(0.25, 0.25, 1.75, 1.5, 0, 20, { base: '#e4dccb' }, {
				wl: (L, Hh) => { for (let i = 0; i < 6; i++) { ctx.fillStyle = c('#f4efe2'); ctx.fillRect(0.06 + i * 0.25, 0, 0.07, 16); } ctx.fillStyle = G.night ? G.glow('#ffd890', 0.9) : c('#6a5a4a'); for (let i = 0; i < 5; i++) ctx.fillRect(0.16 + i * 0.25, 2, 0.12, 12); },
				wr: (L, Hh) => A.windows(L, Hh, { fh: 9, cpt: 3, lit: 0.6 }),
			});
			A.quad(0.25, 0.25, 1.75, 1.5, 20, c('#c8bea8'));
			A.dome(1.0, 0.88, 20, 0.45, '#7a9a8a');
			trees(A, [[0.15, 1.85], [1.85, 1.85], [1.85, 0.2]]);
		},
		univ(A, b, ctx) {
			grassYard(A, b);
			A.quad(1.3, 1.9, 1.7, 3, 0, c('#d8ccb4'));
			A.shadow(0.3, 0.3, 2.7, 1.9, 40, 0.24);
			A.box(0.3, 0.3, 2.7, 1.9, 0, 26, { base: '#e8dcc0' }, {
				wl: (L, Hh) => { for (let i = 0; i < 12; i++) { ctx.fillStyle = c('#f8f0dc'); ctx.fillRect(0.05 + i * 0.2, 0, 0.06, 22); } A.windows(L, Hh, { fh: 10, cpt: 5, wf: 0.4, glass: '#9ab0c0', lit: 0.55 }); },
				wr: (L, Hh) => A.windows(L, Hh, { fh: 10, cpt: 4, wf: 0.5, lit: 0.5 }),
			});
			A.quad(0.3, 0.3, 2.7, 1.9, 26, c('#b8a888'));
			// 山牆三角
			A.poly([A.P(1.0, 1.9, 26), A.P(2.0, 1.9, 26), A.P(1.5, 1.9, 36)], c('#f4ead4'));
			A.cyl(1.5, 1.0, 0.45, 26, 36, '#e8dcc0');
			A.dome(1.5, 1.0, 36, 0.45, '#5a8a9a');
			const [x, y] = A.P(1.5, 1.0, 62); ctx.fillStyle = c('#e8c050'); ctx.beginPath(); ctx.arc(x, y + 6, 1.5, 0, 7); ctx.fill();
			trees(A, [[0.3, 2.4], [0.7, 2.7], [2.3, 2.4], [2.7, 2.7], [0.3, 2.85, 0.7, 1], [2.85, 0.3, 0.8, 1]]);
		},
		research(A, b, ctx) {
			yard(A, b, '#c8d0d4');
			A.shadow(0.3, 0.3, 2.5, 2.5, 60, 0.24);
			const g = (L, Hh) => A.curtain(L, Hh, { glass: '#4a8ab8', fh: 6 });
			A.box(0.3, 0.3, 2.5, 2.5, 0, 16, { base: '#dde4e8' }, { wl: g, wr: g });
			A.box(0.5, 0.5, 1.6, 1.6, 16, 56, { base: '#c8d4dc' }, { wl: g, wr: g });
			A.quad(0.5, 0.5, 1.6, 1.6, 56, c('#8a98a4'));
			A.dome(2.0, 2.0, 16, 0.38, '#ffffff');
			// 天線碟
			const [x, y] = A.P(1.05, 1.05, 56);
			ctx.strokeStyle = c('#c0c8d0'); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 18); ctx.stroke();
			ctx.fillStyle = c('#e8ecf0'); ctx.beginPath(); ctx.ellipse(x - 2, y - 20, 8, 4, -0.5, 0, 7); ctx.fill();
		},
		quantum(A, b, ctx) {
			yard(A, b, '#2e3448');
			A.box(0.2, 0.2, 1.8, 1.8, 0, 10, { base: '#3a4260' }, { wl: (L) => { ctx.fillStyle = G.glow('#8fa8ff', G.night ? 1 : 0.7); ctx.fillRect(0, 4, L, 1.2); } });
			A.quad(0.2, 0.2, 1.8, 1.8, 10, c('#2a3048'));
			A.sphere(1, 1, 40, 0.5, '#6a7aff', '#a8b8ff');
			const [x, y] = A.P(1, 1, 40);
			ctx.strokeStyle = G.glow('#c8d4ff', 0.8); ctx.lineWidth = 0.8;
			for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(x, y, 30, 8, i * 1.05, 0, Math.PI * 2); ctx.stroke(); }
		},
		// ===== 交通 =====
		bus(A, b, ctx) {
			A.ground(0, 0, 1, 1, '#c8c2b6', { n: 10 });
			A.box(0.25, 0.2, 0.85, 0.4, 0, 1, { base: '#999' });
			const P = A.P;
			ctx.strokeStyle = c('#606a74'); ctx.lineWidth = 0.8;
			for (const u of [0.3, 0.8]) { const p = P(u, 0.3, 0), q = P(u, 0.3, 13); ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); }
			A.poly([P(0.22, 0.15, 13), P(0.88, 0.15, 13), P(0.88, 0.5, 12), P(0.22, 0.5, 12)], c('#3aa0d8', 0, 0.85));
			A.faceL(0.3, 0.3, 2, () => { ctx.fillStyle = c('#a8d0e8', 0, 0.5); ctx.fillRect(0, 0, 0.5, 9); });
			const [x, y] = P(0.9, 0.55, 0); ctx.strokeStyle = c('#666'); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 16); ctx.stroke();
			ctx.fillStyle = c('#2a8ad0'); ctx.beginPath(); ctx.arc(x, y - 17, 2.5, 0, 7); ctx.fill();
			A.bush(0.15, 0.85, 0.6);
		},
		metro(A, b, ctx) {
			yard(A, b, '#cfc8bc');
			A.quad(0.2, 0.2, 1.8, 1.8, 0, c('#b8b0a4'));
			A.shadow(0.3, 0.3, 1.7, 1.2, 25, 0.22);
			A.box(0.3, 0.3, 1.7, 1.2, 0, 14, { base: '#e8e8e8' }, { wl: (L, Hh) => A.curtain(L, Hh, { glass: '#5a9ac8', fh: 5 }), wr: (L, Hh) => A.curtain(L, Hh, { glass: '#5a9ac8', fh: 5 }) });
			// 拱型屋頂
			const P = A.P;
			for (let i = 0; i < 8; i++) { const v = 0.3 + i * 0.1125; A.poly([P(0.3, v, 14), P(1.7, v, 14), P(1.7, v + 0.1125, 14 + Math.sin((i + 1) / 8 * Math.PI) * 8), P(0.3, v + 0.1125, 14 + Math.sin((i + 1) / 8 * Math.PI) * 8)], c('#9ab8d0', i / 16 - 0.2)); }
			// 入口
			A.box(0.8, 1.3, 1.2, 1.7, 0, 9, { base: '#2a6ac0' });
			const [x, y] = P(1.6, 1.7, 0); ctx.strokeStyle = c('#555'); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 18); ctx.stroke();
			ctx.fillStyle = c('#2a6ac0'); ctx.fillRect(x - 3, y - 24, 6, 6); ctx.fillStyle = c('#fff'); ctx.font = 'bold 5px sans-serif'; ctx.fillText('M', x - 2, y - 19.5);
		},
		maglev(A, b, ctx) {
			yard(A, b, '#d8dee2');
			A.shadow(0.2, 0.3, 2.8, 2.2, 40, 0.22);
			const g = (L, Hh) => A.curtain(L, Hh, { glass: '#6ac0e0', fh: 6 });
			A.box(0.2, 0.6, 2.8, 2.2, 0, 18, { base: '#f0f4f6' }, { wl: g, wr: g });
			A.quad(0.2, 0.6, 2.8, 2.2, 18, c('#e0e8ec'));
			// 高架軌道與列車
			A.box(0, 0.25, 3, 0.45, 26, 29, { base: '#d0d8dc' });
			for (const u of [0.5, 1.5, 2.5]) A.box(u - 0.06, 0.29, u + 0.06, 0.41, 0, 26, { base: '#c0c8cc' });
			A.box(0.3, 0.22, 2.4, 0.48, 29, 36, { base: '#ffffff' }, { wl: (L) => { ctx.fillStyle = G.night ? G.glow('#bfe8ff') : c('#3a6a9a'); ctx.fillRect(0.1, 2, L - 0.2, 2.5); ctx.fillStyle = G.glow('#38e8ff', 0.8); ctx.fillRect(0, 0.3, L, 0.6); } });
		},
		teleport(A, b, ctx) {
			yard(A, b, '#2a2e44');
			A.cyl(1, 1, 0.75, 0, 8, '#4a5070', { top: c('#3a4060') });
			for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; A.cyl(1 + Math.cos(a) * 0.6, 1 + Math.sin(a) * 0.6, 0.05, 8, 60, '#7a80a8', { bands: [[50, 54, '#38e8ff']] }); }
			const [x, y] = A.P(1, 1, 8);
			const g = ctx.createRadialGradient(x, y, 2, x, y, 30); g.addColorStop(0, G.glow('#ffffff', 0.9)); g.addColorStop(0.5, G.glow('#38e8ff', 0.5)); g.addColorStop(1, G.glow('#38e8ff', 0));
			ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, 30, 15, 0, 0, 7); ctx.fill();
		},
		// ===== 公園 =====
		park(A, b, ctx) {
			grassYard(A, b);
			A.quad(0.42, 0, 0.58, 1, 0, c('#d8ccb0')); A.quad(0, 0.42, 1, 0.58, 0, c('#d8ccb0'));
			trees(A, [[0.2, 0.2, 0.8], [0.8, 0.2, 0.7, 1], [0.2, 0.8, 0.7]]);
			A.bush(0.8, 0.8, 0.8, '#5aa04a');
			const [x, y] = A.P(0.72, 0.62, 0); ctx.fillStyle = c('#8a5a3a'); ctx.fillRect(x - 3, y - 3, 6, 1.2);
			for (const [u, v, col] of [[0.3, 0.6, '#e85a8a'], [0.65, 0.3, '#f0d040'], [0.35, 0.35, '#ffffff']]) { const [fx, fy] = A.P(u, v, 0); ctx.fillStyle = c(col); ctx.fillRect(fx, fy - 1, 1.2, 1.2); }
		},
		plaza(A, b, ctx) {
			A.ground(0, 0, 2, 2, '#d8d0c0', { n: 20 });
			// 地磚圖樣
			for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) A.quad(i * 0.25, j * 0.25, i * 0.25 + 0.25, j * 0.25 + 0.25, 0, c('#cbc2b0'));
			const [x, y] = A.P(1, 1, 0);
			ctx.fillStyle = c('#a8a090'); ctx.beginPath(); ctx.ellipse(x, y, 22, 11, 0, 0, 7); ctx.fill();
			ctx.fillStyle = c('#5aa0d8'); ctx.beginPath(); ctx.ellipse(x, y - 1.5, 19, 9.5, 0, 0, 7); ctx.fill();
			ctx.fillStyle = c('#c8c0b0'); ctx.fillRect(x - 2, y - 12, 4, 11);
			ctx.fillStyle = c('#e8e0d0'); ctx.beginPath(); ctx.ellipse(x, y - 12, 6, 3, 0, 0, 7); ctx.fill();
			trees(A, [[0.15, 0.15, 0.8], [1.85, 0.15, 0.8], [0.15, 1.85, 0.8], [1.85, 1.85, 0.8]]);
		},
		bigpark(A, b, ctx) {
			grassYard(A, b);
			// 湖
			const [x, y] = A.P(1.8, 1.7, 0);
			ctx.fillStyle = c('#5a9ac0'); ctx.beginPath(); ctx.ellipse(x, y, 30, 13, 0.1, 0, 7); ctx.fill();
			ctx.fillStyle = c('#7ab8d8', 0, 0.6); ctx.beginPath(); ctx.ellipse(x - 5, y - 3, 14, 5, 0.1, 0, 7); ctx.fill();
			// 小徑
			ctx.strokeStyle = c('#d8ccb0'); ctx.lineWidth = 3;
			ctx.beginPath(); const p0 = A.P(0, 1.5), p1 = A.P(1, 0.6), p2 = A.P(3, 0.8); ctx.moveTo(p0[0], p0[1]); ctx.quadraticCurveTo(p1[0], p1[1], p2[0], p2[1]); ctx.stroke();
			// 涼亭
			A.box(0.5, 2.2, 0.9, 2.6, 0, 1, { base: '#c8b8a0' });
			for (const [u, v] of [[0.55, 2.25], [0.85, 2.25], [0.55, 2.55], [0.85, 2.55]]) A.cyl(u, v, 0.015, 1, 10, '#8a2a20', { noTop: true });
			A.poly([A.P(0.45, 2.15, 10), A.P(0.95, 2.15, 10), A.P(0.95, 2.65, 10), A.P(0.45, 2.65, 10)], c('#2a5a4a'));
			A.poly([A.P(0.45, 2.65, 10), A.P(0.95, 2.65, 10), A.P(0.7, 2.4, 16)], c('#3a6a5a')); A.poly([A.P(0.95, 2.15, 10), A.P(0.95, 2.65, 10), A.P(0.7, 2.4, 16)], c('#1f4a3a'));
			trees(A, [[0.3, 0.3, 1], [0.8, 0.25, 0.9, 1], [0.3, 0.9, 0.9], [2.5, 0.3, 1], [2.75, 0.6, 0.8, 1], [1.3, 0.3, 0.8], [0.35, 1.6, 0.9, 1], [1.2, 2.7, 0.9], [2.7, 2.7, 1], [2.4, 2.75, 0.8, 1]]);
		},
		skygarden(A, b, ctx) {
			grassYard(A, b);
			for (const [u, v] of [[0.4, 0.4], [1.6, 0.4], [0.4, 1.6], [1.6, 1.6]]) A.cyl(u, v, 0.1, 0, 60, '#f0f4f4', { bands: [[30, 32, '#7cf0b0']] });
			A.box(0.15, 0.15, 1.85, 1.85, 60, 66, { base: '#ffffff' });
			A.quad(0.2, 0.2, 1.8, 1.8, 66, c('#6ab85a'));
			trees(A, [[0.5, 0.5, 0.8], [1.4, 0.6, 0.9], [0.7, 1.4, 0.9], [1.4, 1.4, 0.7, 1]].map(([u, v, s, t]) => [u, v, s, t]).map(a => a));
			// 讓樹畫在平台上
			for (const [u, v, s] of [[0.5, 0.5, 0.8], [1.4, 0.6, 0.9], [0.7, 1.4, 0.9], [1.3, 1.3, 0.8]]) { ctx.save(); ctx.translate(0, -66); A.tree(u, v, s, 0, '#4aa04a'); ctx.restore(); }
		},
		// ===== 地標 =====
		cityhall(A, b, ctx) {
			A.ground(0, 0, 3, 3, '#d8d0c0', { n: 20 });
			A.quad(1.25, 2.0, 1.75, 3, 0, c('#c8bca8'));
			A.shadow(0.3, 0.3, 2.7, 2.0, 50, 0.24);
			A.box(0.3, 0.3, 2.7, 2.0, 0, 24, { base: '#efe8d8' }, {
				wl: (L, Hh) => { for (let i = 0; i < 10; i++) { ctx.fillStyle = c('#fbf6ea'); ctx.fillRect(0.1 + i * 0.24, 0, 0.07, 20); } A.windows(L, Hh, { fh: 10, cpt: 4, wf: 0.4, lit: 0.6 }); },
				wr: (L, Hh) => A.windows(L, Hh, { fh: 10, cpt: 3, lit: 0.6 }),
			});
			A.quad(0.3, 0.3, 2.7, 2.0, 24, c('#c8b898'));
			A.box(1.1, 0.9, 1.9, 1.5, 24, 40, { base: '#efe8d8' }, { wl: (L, Hh) => A.windows(L, Hh, { fh: 8, cpt: 3, lit: 0.6 }) });
			const [x, y] = A.P(1.5, 1.2, 46); ctx.fillStyle = c('#f8f4e8'); ctx.beginPath(); ctx.arc(x - 6, y, 3, 0, 7); ctx.fill();
			A.cyl(1.5, 1.2, 0.3, 40, 48, '#efe8d8');
			A.dome(1.5, 1.2, 48, 0.3, '#c8a040');
			flag(A, 1.1, 2.6, 0, '#d03030'); flag(A, 1.9, 2.6, 0, '#2a5ac0');
			trees(A, [[0.3, 2.6], [2.7, 2.6], [0.3, 2.2, 0.7, 1], [2.7, 2.2, 0.7, 1]]);
		},
		stadium(A, b, ctx) {
			yard(A, b, '#c0bab0');
			const [x, y] = A.P(2, 2, 0);
			// 看台外圈
			const ring = (rx, ry, h, col) => {
				const g = ctx.createLinearGradient(x - rx, 0, x + rx, 0); g.addColorStop(0, c(col, 0.1)); g.addColorStop(0.4, c(col, 0.25)); g.addColorStop(1, c(col, -0.4));
				ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI); ctx.lineTo(x - rx, y - h); ctx.ellipse(x, y - h, rx, ry, 0, Math.PI, 0, true); ctx.closePath(); ctx.fill();
			};
			ring(100, 50, 24, '#e0e4e8');
			ctx.fillStyle = c('#8a94a0'); ctx.beginPath(); ctx.ellipse(x, y - 24, 100, 50, 0, 0, 7); ctx.fill();
			// 座位
			const sg = ctx.createRadialGradient(x, y - 22, 30, x, y - 22, 95); sg.addColorStop(0, c('#d04040')); sg.addColorStop(0.5, c('#3a6ab0')); sg.addColorStop(1, c('#d0d4d8'));
			ctx.fillStyle = sg; ctx.beginPath(); ctx.ellipse(x, y - 22, 92, 46, 0, 0, 7); ctx.fill();
			ctx.fillStyle = c('#4aa04a'); ctx.beginPath(); ctx.ellipse(x, y - 14, 58, 28, 0, 0, 7); ctx.fill();
			ctx.strokeStyle = c('#ffffff', 0, 0.8); ctx.lineWidth = 0.6; ctx.beginPath(); ctx.ellipse(x, y - 14, 46, 21, 0, 0, 7); ctx.stroke();
			ctx.beginPath(); ctx.moveTo(x, y - 35); ctx.lineTo(x, y + 7); ctx.stroke();
			// 燈塔
			for (const [u, v] of [[0.3, 0.3], [3.7, 0.3], [0.3, 3.7], [3.7, 3.7]]) { const [lx, ly] = A.P(u, v, 0); ctx.strokeStyle = c('#999'); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx, ly - 50); ctx.stroke(); ctx.fillStyle = G.night ? G.glow('#ffffff') : c('#ddd'); ctx.fillRect(lx - 4, ly - 54, 8, 4); }
		},
		spire(A, b, ctx) {
			yard(A, b, '#cfd4d8');
			A.quad(0.2, 0.2, 1.8, 1.8, 0, c('#b8c0c4'));
			const [x, y] = A.P(1, 1, 0);
			// 三腳塔身
			const g = ctx.createLinearGradient(x - 14, 0, x + 14, 0); g.addColorStop(0, c('#e8ecf0')); g.addColorStop(0.4, c('#ffffff')); g.addColorStop(1, c('#9aa4b0'));
			ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 16, y); ctx.quadraticCurveTo(x - 5, y - 100, x - 3, y - 200); ctx.lineTo(x + 3, y - 200); ctx.quadraticCurveTo(x + 5, y - 100, x + 16, y); ctx.closePath(); ctx.fill();
			// 觀景台
			for (const [hh, r] of [[150, 16], [175, 11]]) {
				ctx.fillStyle = c('#d8dce0'); ctx.beginPath(); ctx.ellipse(x, y - hh, r, r * 0.45, 0, 0, 7); ctx.fill();
				ctx.fillStyle = G.night ? G.glow('#bfe8ff') : c('#5a90c0'); ctx.fillRect(x - r, y - hh - 4, r * 2, 4);
				ctx.fillStyle = c('#e8ecf0'); ctx.beginPath(); ctx.ellipse(x, y - hh - 4, r, r * 0.45, 0, 0, 7); ctx.fill();
			}
			ctx.strokeStyle = c('#c0c4c8'); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y - 200); ctx.lineTo(x, y - 240); ctx.stroke();
			ctx.fillStyle = G.glow('#ff3a3a'); ctx.beginPath(); ctx.arc(x, y - 240, 1.5, 0, 7); ctx.fill();
		},
		arcology(A, b, ctx) {
			grassYard(A, b);
			const [x, y] = A.P(2, 2, 0);
			// 金字塔階梯巨構
			for (let i = 0; i < 6; i++) {
				const m = 0.25 + i * 0.28;
				A.box(m, m, 4 - m, 4 - m, i * 36, i * 36 + 32, { base: '#eef2f0' }, {
					wl: (L, Hh) => A.curtain(L, Hh, { glass: '#5ab0c8', fh: 6, lit: 0.6 }),
					wr: (L, Hh) => A.curtain(L, Hh, { glass: '#5ab0c8', fh: 6, lit: 0.5 }),
				});
				A.quad(m, m, 4 - m, 4 - m, i * 36 + 32, c('#5fae5a'));
				A.box(m - 0.02, m - 0.02, 4 - m + 0.02, 4 - m + 0.02, i * 36 + 32, i * 36 + 36, { base: '#ffffff' }, { noTop: true });
				A.quad(m + 0.05, m + 0.05, 4 - m - 0.05, 4 - m - 0.05, i * 36 + 36, c('#6ab860'));
			}
			const [tx, ty] = A.P(2, 2, 216);
			ctx.strokeStyle = c('#d0d8dc'); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx, ty - 36); ctx.stroke();
			ctx.fillStyle = G.glow('#7cf0b0'); ctx.beginPath(); ctx.arc(tx, ty - 36, 2, 0, 7); ctx.fill();
		},
		elevator(A, b, ctx) {
			yard(A, b, '#d8dce4');
			A.cyl(1.5, 1.5, 1.2, 0, 20, '#eef2f6', { bands: [[10, 12, '#ffcf5a']] });
			A.cyl(1.5, 1.5, 0.5, 20, 60, '#f4f6f8', { bands: [[40, 42, '#ffcf5a']] });
			const [x, y] = A.P(1.5, 1.5, 60);
			// 纜繩直入天際
			const g = ctx.createLinearGradient(0, y, 0, y - 350);
			g.addColorStop(0, c('#d0d8e0')); g.addColorStop(1, 'rgba(200,210,230,0)');
			ctx.fillStyle = g; ctx.fillRect(x - 3, y - 350, 6, 350);
			ctx.fillStyle = G.glow('#ffcf5a', 0.7); ctx.fillRect(x - 0.5, y - 350, 1, 350);
		},
	};
	function gable(A, u0, v0, u1, v1, z, rh, col) {
		const P = A.P, vm = (v0 + v1) / 2, um = (u0 + u1) / 2;
		if (v1 - v0 > u1 - u0) { // 屋脊沿 v
			A.poly([P(u0, v0, z), P(u0, v1, z), P(um, v1, z + rh), P(um, v0, z + rh)], c(col, -0.05));
			A.poly([P(um, v0, z + rh), P(um, v1, z + rh), P(u1, v1, z), P(u1, v0, z)], c(col, -0.25));
			A.poly([P(u0, v1, z), P(u1, v1, z), P(um, v1, z + rh)], c('#c87a5a', -0.05));
		} else {
			A.poly([P(u0, v0, z), P(u1, v0, z), P(u1, vm, z + rh), P(u0, vm, z + rh)], c(col, -0.05));
			A.poly([P(u0, vm, z + rh), P(u1, vm, z + rh), P(u1, v1, z), P(u0, v1, z)], c(col, 0.05));
			A.poly([P(u1, v0, z), P(u1, v1, z), P(u1, vm, z + rh)], c('#c87a5a', -0.3));
		}
	}

	// ===== 動畫掛勾：在畫面上即時繪製（煙、葉片、光暈） =====
	// P(u,v,z) 會把結構局部座標轉成螢幕座標；s 為縮放
	function smoke(ctx, P, u, v, z, s, t, col, big) {
		for (let i = 0; i < 6; i++) {
			const k = ((t * 0.25 + i / 6) % 1);
			const [x, y] = P(u, v, z + k * 40 * (big || 1));
			const r = (3 + k * 10 * (big || 1)) * s;
			ctx.fillStyle = `rgba(${col},${(1 - k) * 0.45})`;
			ctx.beginPath(); ctx.arc(x + k * 14 * s, y, r, 0, 7); ctx.fill();
		}
	}
	G.ANIM = {
		coal(ctx, P, s, t) { smoke(ctx, P, 2.6, 0.6, 70, s, t, '90,90,90'); smoke(ctx, P, 2.6, 1.4, 62, s, t + 0.5, '100,100,100'); },
		gas(ctx, P, s, t) { smoke(ctx, P, 2.3, 1.0, 52, s, t, '220,220,225'); },
		fission(ctx, P, s, t) { smoke(ctx, P, 1.0, 1.0, 70, s, t, '245,245,250', 1.6); smoke(ctx, P, 1.0, 2.9, 62, s, t + 0.4, '245,245,250', 1.4); },
		wind(ctx, P, s, t) {
			const [x, y] = P(0.5, 0.5, 71);
			const a0 = t * 2.4;
			ctx.fillStyle = G.night ? '#8a90a0' : '#f4f6f8';
			for (let i = 0; i < 3; i++) {
				const a = a0 + i * Math.PI * 2 / 3;
				ctx.save(); ctx.translate(x - 1 * s, y); ctx.scale(0.55, 1); ctx.rotate(a);
				ctx.beginPath(); ctx.moveTo(-1.6 * s, 0); ctx.lineTo(0, -34 * s); ctx.lineTo(1.6 * s, -2 * s); ctx.closePath(); ctx.fill();
				ctx.restore();
			}
			ctx.fillStyle = '#ccc'; ctx.beginPath(); ctx.arc(x - s, y, 2 * s, 0, 7); ctx.fill();
		},
		fusion(ctx, P, s, t) {
			const [x, y] = P(1.5, 1.5, 22);
			const a = t * 3;
			ctx.fillStyle = `rgba(160,250,255,${0.6 + 0.3 * Math.sin(t * 5)})`;
			for (let i = 0; i < 3; i++) { const b = a + i * 2.1; ctx.beginPath(); ctx.arc(x + Math.cos(b) * 32 * s, y + Math.sin(b) * 16 * s, 2.5 * s, 0, 7); ctx.fill(); }
		},
		antimatter(ctx, P, s, t) {
			const [x, y] = P(1.5, 1.5, 48);
			const p = 0.5 + 0.5 * Math.sin(t * 4);
			const g = ctx.createRadialGradient(x, y, 0, x, y, 50 * s);
			g.addColorStop(0, `rgba(255,140,230,${0.35 + p * 0.3})`); g.addColorStop(1, 'rgba(255,120,220,0)');
			ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 50 * s, 0, 7); ctx.fill();
		},
		blackhole(ctx, P, s, t) {
			const [x, y] = P(2, 2, 70);
			ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.3);
			for (let i = 0; i < 10; i++) {
				const a = t * (1.5 + i * 0.1) + i * 0.7, r = (20 + i * 4) * s;
				ctx.fillStyle = `rgba(255,${180 - i * 10},${120 + i * 10},0.8)`;
				ctx.beginPath(); ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 1.8 * s, 0, 7); ctx.fill();
			}
			ctx.restore();
		},
		dyson(ctx, P, s, t) {
			const [x, y] = P(2, 2, 100);
			const w = (6 + Math.sin(t * 3) * 1.5) * s;
			const g = ctx.createLinearGradient(0, y - 600 * s, 0, y);
			g.addColorStop(0, 'rgba(255,230,150,0)'); g.addColorStop(1, 'rgba(255,240,190,0.85)');
			ctx.fillStyle = g; ctx.fillRect(x - w / 2, y - 600 * s, w, 600 * s);
			ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fillRect(x - w / 6, y - 600 * s, w / 3, 600 * s);
		},
		teleport(ctx, P, s, t) {
			const [x, y] = P(1, 1, 8);
			for (let i = 0; i < 4; i++) {
				const k = (t * 0.6 + i / 4) % 1;
				ctx.strokeStyle = `rgba(80,240,255,${1 - k})`; ctx.lineWidth = 1.5 * s;
				ctx.beginPath(); ctx.ellipse(x, y - k * 60 * s, 28 * s * (1 - k * 0.3), 14 * s * (1 - k * 0.3), 0, 0, 7); ctx.stroke();
			}
		},
		quantum(ctx, P, s, t) {
			const [x, y] = P(1, 1, 40);
			for (let i = 0; i < 3; i++) {
				const a = t * 2 + i * 2.1;
				ctx.fillStyle = 'rgba(200,215,255,0.95)';
				ctx.save(); ctx.translate(x, y); ctx.rotate(i * 1.05);
				ctx.beginPath(); ctx.arc(Math.cos(a) * 30 * s, Math.sin(a) * 8 * s, 1.8 * s, 0, 7); ctx.fill(); ctx.restore();
			}
		},
		elevator(ctx, P, s, t) {
			const [x, y] = P(1.5, 1.5, 60);
			const k = (t * 0.15) % 1;
			ctx.fillStyle = 'rgba(255,220,120,0.95)';
			ctx.fillRect(x - 4 * s, y - k * 350 * s - 6 * s, 8 * s, 6 * s);
			const k2 = (k + 0.5) % 1;
			ctx.fillRect(x - 3 * s, y - k2 * 350 * s - 5 * s, 6 * s, 5 * s);
		},
		plaza(ctx, P, s, t) {
			const [x, y] = P(1, 1, 12);
			for (let i = 0; i < 8; i++) {
				const k = (t * 0.8 + i / 8) % 1, a = i / 8 * Math.PI * 2;
				ctx.fillStyle = `rgba(200,230,255,${(1 - k) * 0.8})`;
				ctx.beginPath(); ctx.arc(x + Math.cos(a) * k * 12 * s, y + Math.sin(a) * k * 5 * s - Math.sin(k * Math.PI) * 6 * s + k * 10 * s, 1 * s, 0, 7); ctx.fill();
			}
		},
		police(ctx, P, s, t) {
			if (((t * 2) | 0) % 2) return;
			const [x, y] = P(1, 1, 22);
			ctx.fillStyle = 'rgba(80,140,255,0.5)'; ctx.beginPath(); ctx.arc(x - 2 * s, y - 2 * s, 4 * s, 0, 7); ctx.fill();
		},
	};
	G.ICON_H = H;
})();
