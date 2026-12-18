'use strict';
// 千年之城 — 程式繪製的等角精靈圖
(function () {
	const TW = G.TW, TH = G.TH, SS = G.SS;
	const c = (h, k, a) => G.c(h, k, a);

	// ---------- 精靈圖快取 ----------
	const cache = new Map();
	// 建立精靈圖：fw,fh 為佔地格數；hgt 為最高高度（像素）；draw(ctx, A) 以 A 工具繪製
	function make(fw, fh, hgt, draw, seed) {
		const pad = 6;
		const w = (fw + fh) * TW / 2 + pad * 2 + TW * 0.5;
		const h = (fw + fh) * TH / 2 + hgt + pad * 2 + TH * 0.5;
		const cv = document.createElement('canvas');
		cv.width = Math.ceil(w * SS); cv.height = Math.ceil(h * SS);
		const ctx = cv.getContext('2d');
		ctx.scale(SS, SS);
		const ox = fh * TW / 2 + pad + TW * 0.25, oy = hgt + pad;
		const A = tools(ctx, ox, oy, seed || 1);
		draw(ctx, A);
		return { c: cv, ox, oy, w, h };
	}
	G.sprite = function (key, fw, fh, hgt, draw, seed) {
		const k = key + (G.night ? '#n' : '');
		let s = cache.get(k);
		if (!s) { s = make(fw, fh, hgt, draw, seed); cache.set(k, s); }
		return s;
	};
	G.clearSprites = function (prefix) {
		for (const k of [...cache.keys()]) if (!prefix || k.startsWith(prefix)) cache.delete(k);
	};
	G.spriteCount = () => cache.size;

	// ---------- 繪圖工具 ----------
	function tools(ctx, ox, oy, seed) {
		const R = G.rng(seed * 7919 + 13);
		const P = (u, v, z) => [ox + (u - v) * TW / 2, oy + (u + v) * TH / 2 - (z || 0)];
		const A = { ctx, P, R, ox, oy };
		A.poly = function (pts, fill, stroke, lw) {
			ctx.beginPath();
			ctx.moveTo(pts[0][0], pts[0][1]);
			for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
			ctx.closePath();
			if (fill) { ctx.fillStyle = fill; ctx.fill(); }
			if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 0.6; ctx.stroke(); }
		};
		A.quad = (u0, v0, u1, v1, z, fill, stroke) => A.poly([P(u0, v0, z), P(u1, v0, z), P(u1, v1, z), P(u0, v1, z)], fill, stroke);
		// 平面上的面局部座標：左面 (v 固定, 沿 u)、右面 (u 固定, 沿 v)
		A.faceL = function (u0, v, z0, fn) {
			const [x, y] = P(u0, v, z0);
			ctx.save(); ctx.transform(TW / 2, TH / 2, 0, -1, x, y); fn(); ctx.restore();
		};
		A.faceR = function (u, v0, z0, fn) {
			const [x, y] = P(u, v0, z0);
			ctx.save(); ctx.transform(-TW / 2, TH / 2, 0, -1, x, y); fn(); ctx.restore();
		};
		A.faceT = function (u0, v0, z, fn) { // 頂面：局部 (u,v) 以格為單位
			const [x, y] = P(u0, v0, z);
			ctx.save(); ctx.transform(TW / 2, TH / 2, -TW / 2, TH / 2, x, y); fn(); ctx.restore();
		};
		// 方塊：left/right/top 顏色（十六進位），自動加陰影漸層與邊緣高光
		A.box = function (u0, v0, u1, v1, z0, z1, col, o) {
			o = o || {};
			const H = z1 - z0;
			const base = col.base || col;
			const left = col.left || c(base, -0.05), right = col.right || c(base, -0.32), top = col.top || c(base, 0.18);
			// 左面
			A.faceL(u0, v1, z0, () => {
				const g = ctx.createLinearGradient(0, 0, 0, H);
				g.addColorStop(0, c(col.lb || base, -0.22)); g.addColorStop(Math.min(1, 8 / Math.max(H, 1)), left); g.addColorStop(1, left);
				ctx.fillStyle = g; ctx.fillRect(0, 0, u1 - u0, H);
				if (o.wl) o.wl(u1 - u0, H, 'L');
			});
			// 右面
			A.faceR(u1, v0, z0, () => {
				const g = ctx.createLinearGradient(0, 0, 0, H);
				g.addColorStop(0, c(col.rb || base, -0.5)); g.addColorStop(Math.min(1, 8 / Math.max(H, 1)), right); g.addColorStop(1, right);
				ctx.fillStyle = g; ctx.fillRect(0, 0, v1 - v0, H);
				if (o.wr) o.wr(v1 - v0, H, 'R');
			});
			// 頂面
			if (!o.noTop) A.quad(u0, v0, u1, v1, z1, top);
			// 邊緣高光
			ctx.lineWidth = 0.5;
			ctx.strokeStyle = c(base, 0.45, 0.55);
			ctx.beginPath();
			const a = P(u0, v1, z1), b = P(u1, v1, z1), d = P(u1, v0, z1);
			ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(d[0], d[1]);
			ctx.stroke();
			ctx.strokeStyle = c(base, -0.55, 0.35);
			const e = P(u1, v1, z0);
			ctx.beginPath(); ctx.moveTo(b[0], b[1]); ctx.lineTo(e[0], e[1]); ctx.stroke();
		};
		// 窗戶格：在面局部座標中繪製；len 為面長（格），H 為高度
		A.windows = function (len, H, o) {
			const fh = o.fh || 9, cols = Math.max(1, Math.round(len * (o.cpt || 3)));
			const ww = len / cols, wf = o.wf || 0.55, hf = o.hf || 0.55;
			const z0 = o.z0 || 4, z1 = H - (o.top || 3);
			const lit = o.lit === undefined ? 0.55 : o.lit;
			for (let z = z0; z + fh * hf <= z1 + 0.01; z += fh) {
				for (let i = 0; i < cols; i++) {
					const x = i * ww + ww * (1 - wf) / 2, y = z;
					const w = ww * wf, h = fh * hf;
					if (G.night) {
						const r = R();
						ctx.fillStyle = r < lit ? G.glow(o.litc || (r < lit * 0.25 ? '#ffe7a8' : r < lit * 0.6 ? '#ffd27a' : '#fff3d0'), 0.95) : c(o.glass || '#20303f', -0.2);
					} else {
						const g = ctx.createLinearGradient(0, y, 0, y + h);
						g.addColorStop(0, c(o.glass || '#8fb8d8', 0.25)); g.addColorStop(1, c(o.glass || '#8fb8d8', -0.15));
						ctx.fillStyle = g;
					}
					ctx.fillRect(x, y, w, h);
					if (o.frame) { ctx.fillStyle = c(o.frame); ctx.fillRect(x, y + h, w, 0.9); }
				}
			}
		};
		// 帷幕牆：整片玻璃加分隔線
		A.curtain = function (len, H, o) {
			const g = ctx.createLinearGradient(0, 0, len * 0.6, H);
			const gl = o.glass || '#5d8fb8';
			if (G.night) {
				ctx.fillStyle = c(gl, -0.4); ctx.fillRect(0, 2, len, H - 4);
				const fh = o.fh || 6, cols = Math.max(2, Math.round(len * 5));
				for (let z = 3; z < H - 4; z += fh) for (let i = 0; i < cols; i++) {
					if (R() < (o.lit || 0.5)) { ctx.fillStyle = G.glow(R() < 0.3 ? '#cfe8ff' : '#ffe1a0', 0.85); ctx.fillRect(i * len / cols + 0.02, z, len / cols - 0.04, fh - 2); }
				}
			} else {
				g.addColorStop(0, c(gl, 0.35)); g.addColorStop(0.5, c(gl, 0)); g.addColorStop(1, c(gl, -0.2));
				ctx.fillStyle = g; ctx.fillRect(0, 2, len, H - 4);
				// 反光斜條
				ctx.fillStyle = c('#ffffff', 0, 0.12);
				ctx.beginPath(); ctx.moveTo(len * 0.15, 2); ctx.lineTo(len * 0.35, 2); ctx.lineTo(len * 0.05, H * 0.7); ctx.lineTo(0, H * 0.7); ctx.closePath(); ctx.fill();
			}
			ctx.fillStyle = c(o.mull || '#c9d6e0', 0, G.night ? 0.25 : 0.55);
			const fh = o.fh || 6;
			for (let z = 2; z < H - 2; z += fh) ctx.fillRect(0, z, len, 0.6);
			const cols = Math.max(2, Math.round(len * 5));
			for (let i = 0; i <= cols; i++) ctx.fillRect(i * len / cols - 0.006, 2, 0.012, H - 4);
		};
		// 圓柱
		A.cyl = function (u, v, r, z0, z1, col, o) {
			o = o || {};
			const [x, y0] = P(u, v, z0), y1 = y0 - (z1 - z0);
			const rx = r * TW * 0.7071, ry = r * TH * 0.7071;
			const g = ctx.createLinearGradient(x - rx, 0, x + rx, 0);
			g.addColorStop(0, c(col, 0.05)); g.addColorStop(0.35, c(col, 0.25)); g.addColorStop(1, c(col, -0.45));
			ctx.fillStyle = g;
			ctx.beginPath(); ctx.ellipse(x, y0, rx, ry, 0, 0, Math.PI); ctx.lineTo(x - rx, y1); ctx.ellipse(x, y1, rx, ry, 0, Math.PI, 0, true); ctx.closePath(); ctx.fill();
			if (o.bands) for (const [a, b, bc] of o.bands) {
				const ya = y0 - (a - z0), yb = y0 - (b - z0);
				const g2 = ctx.createLinearGradient(x - rx, 0, x + rx, 0);
				g2.addColorStop(0, c(bc, 0.05)); g2.addColorStop(0.35, c(bc, 0.25)); g2.addColorStop(1, c(bc, -0.45));
				ctx.fillStyle = g2;
				ctx.beginPath(); ctx.ellipse(x, ya, rx, ry, 0, 0, Math.PI); ctx.lineTo(x - rx, yb); ctx.ellipse(x, yb, rx, ry, 0, Math.PI, 0, true); ctx.closePath(); ctx.fill();
			}
			if (!o.noTop) { ctx.fillStyle = o.top || c(col, 0.3); ctx.beginPath(); ctx.ellipse(x, y1, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); }
			if (o.hole) { ctx.fillStyle = c('#1a1a1a'); ctx.beginPath(); ctx.ellipse(x, y1, rx * 0.8, ry * 0.8, 0, 0, Math.PI * 2); ctx.fill(); }
			return [x, y1];
		};
		// 冷卻塔（雙曲線）
		A.cooling = function (u, v, r, H, col) {
			const [x, y0] = P(u, v, 0);
			const rx = r * TW * 0.7071, ry = r * TH * 0.7071;
			const g = ctx.createLinearGradient(x - rx, 0, x + rx, 0);
			g.addColorStop(0, c(col, 0.05)); g.addColorStop(0.35, c(col, 0.28)); g.addColorStop(1, c(col, -0.4));
			ctx.fillStyle = g;
			const yt = y0 - H, k = 0.72;
			ctx.beginPath();
			ctx.ellipse(x, y0, rx, ry, 0, 0, Math.PI);
			ctx.quadraticCurveTo(x - rx * k * 0.85, y0 - H * 0.6, x - rx * 0.78, yt);
			ctx.lineTo(x + rx * 0.78, yt);
			ctx.quadraticCurveTo(x + rx * k * 0.85, y0 - H * 0.6, x + rx, y0);
			ctx.closePath(); ctx.fill();
			ctx.fillStyle = c(col, 0.2); ctx.beginPath(); ctx.ellipse(x, yt, rx * 0.78, ry * 0.78, 0, 0, Math.PI * 2); ctx.fill();
			ctx.fillStyle = c('#3a3a3a'); ctx.beginPath(); ctx.ellipse(x, yt, rx * 0.68, ry * 0.66, 0, 0, Math.PI * 2); ctx.fill();
			ctx.strokeStyle = c(col, -0.25, 0.5); ctx.lineWidth = 0.6;
			for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.ellipse(x, y0 - H * i * 0.06, rx * (1 - i * 0.02), ry, 0, 0, Math.PI); ctx.stroke(); }
			return [x, yt];
		};
		// 球體
		A.sphere = function (u, v, z, r, col, glowc) {
			const [x, y] = P(u, v, z);
			const rr = r * TW * 0.7071;
			const g = ctx.createRadialGradient(x - rr * 0.35, y - rr * 0.4, rr * 0.1, x, y, rr);
			if (glowc && G.night) { g.addColorStop(0, G.glow('#ffffff')); g.addColorStop(0.4, G.glow(glowc)); g.addColorStop(1, c(col, -0.3)); }
			else { g.addColorStop(0, c(col, 0.6)); g.addColorStop(0.5, c(col, 0)); g.addColorStop(1, c(col, -0.5)); }
			ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2); ctx.fill();
			return [x, y, rr];
		};
		// 圓頂
		A.dome = function (u, v, z, r, col) {
			const [x, y] = P(u, v, z);
			const rx = r * TW * 0.7071, ry = r * TH * 0.7071;
			const g = ctx.createRadialGradient(x - rx * 0.3, y - rx * 0.6, 1, x, y - rx * 0.2, rx * 1.1);
			g.addColorStop(0, c(col, 0.6)); g.addColorStop(0.6, c(col, 0)); g.addColorStop(1, c(col, -0.4));
			ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI); ctx.ellipse(x, y, rx, rx * 0.85, 0, Math.PI, 0); ctx.fill();
		};
		// 地面菱形（含紋理）
		A.ground = function (u0, v0, u1, v1, col, o) {
			o = o || {};
			A.quad(u0, v0, u1, v1, 0, c(col));
			if (o.noise !== false) {
				const n = Math.round((u1 - u0) * (v1 - v0) * (o.n || 18));
				for (let i = 0; i < n; i++) {
					const u = u0 + R() * (u1 - u0), v = v0 + R() * (v1 - v0);
					const [x, y] = P(u, v, 0);
					ctx.fillStyle = c(col, (R() - 0.5) * 0.25, 0.8);
					ctx.fillRect(x, y, 1.2, 0.8);
				}
			}
		};
		// 陰影（向 +u 方向延伸的柔和陰影）
		A.shadow = function (u0, v0, u1, v1, H, a) {
			const L = Math.min(1.2, H / 60);
			ctx.fillStyle = `rgba(10,20,30,${a || 0.22})`;
			A.poly([P(u1, v0, 0), P(u1 + L, v0 + L * 0.3, 0), P(u1 + L, v1 + L * 0.3, 0), P(u0 + L, v1 + L * 0.3, 0), P(u0, v1, 0), P(u1, v1, 0)]);
			ctx.fill();
		};
		// 樹
		A.tree = function (u, v, s, type, hue) {
			s = s || 1;
			const [x, y] = P(u, v, 0);
			ctx.fillStyle = 'rgba(10,30,10,0.25)';
			ctx.beginPath(); ctx.ellipse(x + 2 * s, y + 0.5, 5.5 * s, 2.6 * s, 0, 0, Math.PI * 2); ctx.fill();
			if (type === 1) { // 松樹
				ctx.fillStyle = c('#5a3d22'); ctx.fillRect(x - 0.8 * s, y - 5 * s, 1.6 * s, 5 * s);
				const base = hue || '#2f6b3a';
				for (let i = 0; i < 3; i++) {
					const yy = y - 4 * s - i * 5 * s, w = (7 - i * 1.8) * s;
					const g = ctx.createLinearGradient(x - w, 0, x + w, 0);
					g.addColorStop(0, c(base, 0.15)); g.addColorStop(1, c(base, -0.35));
					ctx.fillStyle = g;
					ctx.beginPath(); ctx.moveTo(x - w, yy); ctx.lineTo(x, yy - 9 * s); ctx.lineTo(x + w, yy); ctx.closePath(); ctx.fill();
				}
				return;
			}
			if (type === 2) { // 棕櫚
				ctx.strokeStyle = c('#8a6a3e'); ctx.lineWidth = 1.4 * s;
				ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 2 * s, y - 8 * s, x + 1 * s, y - 16 * s); ctx.stroke();
				ctx.strokeStyle = c(hue || '#3f8a3a'); ctx.lineWidth = 1.6 * s;
				for (let i = 0; i < 6; i++) {
					const a = i / 6 * Math.PI * 2;
					ctx.beginPath(); ctx.moveTo(x + s, y - 16 * s);
					ctx.quadraticCurveTo(x + s + Math.cos(a) * 5 * s, y - 19 * s, x + s + Math.cos(a) * 8 * s, y - 13 * s + Math.sin(a) * 2 * s); ctx.stroke();
				}
				return;
			}
			// 闊葉樹
			ctx.fillStyle = c('#5e4026'); ctx.fillRect(x - 0.9 * s, y - 6 * s, 1.8 * s, 6 * s);
			const base = hue || '#3d8a3e';
			const blobs = [[0, -11, 6], [-3.5, -8.5, 4.2], [3.5, -8.5, 4.2], [-1.5, -14, 4], [2, -13, 3.6]];
			for (const [bx, by, br] of blobs) {
				const g = ctx.createRadialGradient(x + (bx - 1.5) * s, y + (by - 2) * s, 0.5, x + bx * s, y + by * s, br * s);
				g.addColorStop(0, c(base, 0.3)); g.addColorStop(0.7, c(base, 0)); g.addColorStop(1, c(base, -0.35));
				ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x + bx * s, y + by * s, br * s, 0, Math.PI * 2); ctx.fill();
			}
		};
		A.bush = function (u, v, s, col) {
			const [x, y] = P(u, v, 0);
			const g = ctx.createRadialGradient(x - s, y - 2.5 * s, 0.3, x, y - 1.5 * s, 3 * s);
			g.addColorStop(0, c(col || '#4a9a46', 0.25)); g.addColorStop(1, c(col || '#4a9a46', -0.35));
			ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y - 1.5 * s, 3 * s, 2.2 * s, 0, 0, Math.PI * 2); ctx.fill();
		};
		// 小汽車（停放用，沿 u 或 v）
		A.car = function (u, v, alongU, col) {
			const L = 0.32, W = 0.15;
			const u0 = alongU ? u - L / 2 : u - W / 2, u1 = alongU ? u + L / 2 : u + W / 2;
			const v0 = alongU ? v - W / 2 : v - L / 2, v1 = alongU ? v + W / 2 : v + L / 2;
			A.box(u0, v0, u1, v1, 0.5, 3.2, { base: col });
			const s = 0.25;
			const cu0 = alongU ? u0 + L * s : u0 + 0.015, cu1 = alongU ? u1 - L * s : u1 - 0.015;
			const cv0 = alongU ? v0 + 0.015 : v0 + L * s, cv1 = alongU ? v1 - 0.015 : v1 - L * s;
			A.box(cu0, cv0, cu1, cv1, 3.2, 5.2, { base: '#2a3a48', top: c(col, 0.1) });
		};
		// 招牌（左面上的彩色牌子）
		A.sign = function (u0, v, z, len, h, col, txtc) {
			A.faceL(u0, v, z, () => {
				ctx.fillStyle = G.night ? G.glow(col) : c(col);
				ctx.fillRect(0, 0, len, h);
				ctx.fillStyle = G.night ? G.glow(txtc || '#ffffff') : c(txtc || '#ffffff');
				const n = Math.max(2, Math.round(len * 8));
				for (let i = 0; i < n; i++) if (R() < 0.8) ctx.fillRect(len * (0.1 + 0.8 * i / n), h * 0.25, len * 0.8 / n * 0.7, h * 0.5);
			});
		};
		return A;
	}

	// ================= 地面 =================
	G.drawGrass = function (v) {
		return G.sprite('g' + v, 1, 1, 2, (ctx, A) => {
			const base = ['#7cb259', '#76ad55', '#80b65c', '#74a853'][v & 3];
			A.ground(0, 0, 1, 1, base, { n: 60 });
			const R = A.R;
			for (let i = 0; i < 6; i++) { // 小花草
				const [x, y] = A.P(0.1 + R() * 0.8, 0.1 + R() * 0.8, 0);
				ctx.fillStyle = R() < 0.5 ? c('#9fd06e') : c('#5f9440');
				ctx.fillRect(x, y - 1.5, 0.7, 1.5);
			}
			if (v === 2) for (let i = 0; i < 3; i++) { const [x, y] = A.P(0.2 + R() * 0.6, 0.2 + R() * 0.6, 0); ctx.fillStyle = c(['#f4e27a', '#ffffff', '#e98bb0'][i]); ctx.fillRect(x, y - 1, 1, 1); }
		}, v + 1);
	};
	G.drawSand = function (v) {
		return G.sprite('sa' + v, 1, 1, 2, (ctx, A) => { A.ground(0, 0, 1, 1, '#d9c590', { n: 40 }); }, v + 50);
	};
	G.drawWater = function (frame, deep) {
		return G.sprite('w' + frame + (deep ? 'd' : ''), 1, 1, 2, (ctx, A) => {
			const base = deep ? '#2f6fa3' : '#3f86b8';
			A.quad(0, 0, 1, 1, 0, c(base));
			const R = G.rng(77 + (deep ? 5 : 0));
			for (let i = 0; i < 7; i++) {
				const u = R(), v = R(), ph = R() * Math.PI * 2;
				const a = Math.sin(ph + frame * Math.PI / 2) * 0.5 + 0.5;
				const [x, y] = A.P(u, v, 0);
				ctx.strokeStyle = G.night ? G.glow('#6f9cc8', a * 0.35) : `rgba(220,240,255,${0.15 + a * 0.35})`;
				ctx.lineWidth = 0.7;
				ctx.beginPath(); ctx.moveTo(x - 4, y); ctx.quadraticCurveTo(x, y - 1.2, x + 4, y); ctx.stroke();
			}
		}, 3);
	};
	// 道路：mask 位元 1=+u(東南右下) 2=+v(左下) 4=-u(左上) 8=-v(右上)；style 依時代
	G.drawRoad = function (mask, style, bridge) {
		return G.sprite('r' + mask + '_' + style + (bridge ? 'b' : ''), 1, 1, bridge ? 8 : 2, (ctx, A) => {
			const P = A.P;
			if (bridge) {
				A.quad(0, 0, 1, 1, 0, c('#3f86b8'));
				// 橋墩
				A.box(0.42, 0.42, 0.58, 0.58, 0, 4, { base: '#9a9a92' });
				ctx.translate(0, -4);
			}
			const side = style >= 2 ? '#d7dde2' : '#b9b3a7';
			A.ground(0, 0, 1, 1, side, { n: 10 });
			const asph = style >= 3 ? '#2c2f3a' : style >= 2 ? '#4a4f57' : '#55575a';
			const a = 0.16, b = 0.84;
			// 中心
			A.quad(a, a, b, b, 0, c(asph));
			if (mask & 1) A.quad(b, a, 1, b, 0, c(asph));
			if (mask & 2) A.quad(a, b, b, 1, 0, c(asph));
			if (mask & 4) A.quad(0, a, a, b, 0, c(asph));
			if (mask & 8) A.quad(a, 0, b, a, 0, c(asph));
			// 路緣石
			ctx.strokeStyle = c('#e8e4da', 0, 0.8); ctx.lineWidth = 0.5;
			const n = [1, 2, 4, 8].filter(m => mask & m).length;
			// 標線
			const line = style >= 3 ? G.glow('#38e8ff', G.night ? 1 : 0.9) : style >= 2 ? c('#ffffff', 0, 0.9) : c('#f2d04a', 0, 0.9);
			ctx.strokeStyle = line; ctx.lineWidth = style >= 3 ? 0.9 : 0.6;
			const straightU = (mask & 5) === 5 && !(mask & 10), straightV = (mask & 10) === 10 && !(mask & 5);
			ctx.setLineDash(style >= 3 ? [] : [2.5, 2.5]);
			ctx.beginPath();
			if (n <= 2 || straightU || straightV) {
				const m = 0.5;
				if (mask & 1) { const p = P(m, m), q = P(1, m); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); }
				if (mask & 4) { const p = P(m, m), q = P(0, m); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); }
				if (mask & 2) { const p = P(m, m), q = P(m, 1); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); }
				if (mask & 8) { const p = P(m, m), q = P(m, 0); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); }
			}
			ctx.stroke(); ctx.setLineDash([]);
			// 路口斑馬線
			if (n >= 3) {
				ctx.fillStyle = c('#f4f4f0', 0, 0.85);
				const zebra = (fn) => { for (let i = 0; i < 5; i++) fn(a + 0.04 + i * 0.13); };
				if (mask & 1) zebra(t => A.quad(b - 0.08, t, b - 0.02, t + 0.07, 0, c('#f4f4f0', 0, 0.85)));
				if (mask & 2) zebra(t => A.quad(t, b - 0.08, t + 0.07, b - 0.02, 0, c('#f4f4f0', 0, 0.85)));
				if (mask & 4) zebra(t => A.quad(a + 0.02, t, a + 0.08, t + 0.07, 0, c('#f4f4f0', 0, 0.85)));
				if (mask & 8) zebra(t => A.quad(t, a + 0.02, t + 0.07, a + 0.08, 0, c('#f4f4f0', 0, 0.85)));
			}
			if (mask === 0) { ctx.fillStyle = c('#f2d04a', 0, 0.8); const p = P(0.5, 0.5); ctx.beginPath(); ctx.ellipse(p[0], p[1], 3, 1.5, 0, 0, 7); ctx.fill(); }
			// 路燈
			if (!bridge && (mask === 5 || mask === 10)) {
				const [x, y] = mask === 5 ? P(0.5, 0.08) : P(0.08, 0.5);
				ctx.strokeStyle = c('#555c63'); ctx.lineWidth = 0.7;
				ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 12); ctx.lineTo(x + 2.5, y - 12.5); ctx.stroke();
				ctx.fillStyle = G.night ? G.glow('#fff2c0') : c('#d8d8d0'); ctx.fillRect(x + 1.8, y - 13, 2, 1);
			}
			if (bridge) {
				ctx.strokeStyle = c('#c8c8c0'); ctx.lineWidth = 0.8;
				for (const [p, q] of [[P(0, 0.08), P(1, 0.08)], [P(0, 0.92), P(1, 0.92)]]) if (mask & 5) { ctx.beginPath(); ctx.moveTo(p[0], p[1] - 2); ctx.lineTo(q[0], q[1] - 2); ctx.stroke(); }
				for (const [p, q] of [[P(0.08, 0), P(0.08, 1)], [P(0.92, 0), P(0.92, 1)]]) if (mask & 10) { ctx.beginPath(); ctx.moveTo(p[0], p[1] - 2); ctx.lineTo(q[0], q[1] - 2); ctx.stroke(); }
			}
		}, mask + 100);
	};
	// 已劃分但未建造的空地
	G.drawLot = function (kind) {
		return G.sprite('lot' + kind, 1, 1, 2, (ctx, A) => {
			A.ground(0, 0, 1, 1, '#93b86a', { n: 30 });
			const col = G.ZONE_COLORS[kind];
			A.quad(0.06, 0.06, 0.94, 0.94, 0, c(col, 0.1, 0.28));
			ctx.setLineDash([3, 2]);
			A.poly([A.P(0.06, 0.06), A.P(0.94, 0.06), A.P(0.94, 0.94), A.P(0.06, 0.94)], null, c(col, -0.1, 0.9), 0.8);
			ctx.setLineDash([]);
		}, kind);
	};
	// 樹叢
	G.drawTrees = function (n, v) {
		return G.sprite('t' + n + '_' + v, 1, 1, 34, (ctx, A) => {
			const R = A.R;
			const pts = [];
			for (let i = 0; i < n + 1; i++) pts.push([0.18 + R() * 0.64, 0.18 + R() * 0.64]);
			pts.sort((a, b) => (a[0] + a[1]) - (b[0] + b[1]));
			const hues = ['#3d8a3e', '#367d3a', '#4a9443', '#2f6b3a'];
			for (const [u, v2] of pts) A.tree(u, v2, 0.75 + R() * 0.45, R() < 0.35 ? 1 : 0, hues[(R() * 4) | 0]);
		}, n * 10 + v + 200);
	};

	// ================= 分區建築 =================
	const PAL = {
		brick: ['#a8553f', '#b8654a', '#9a4a3a', '#c07a55', '#b89a7a', '#8f6f5a'],
		plaster: ['#e8dcc4', '#efe3cf', '#d9c9a9', '#f1e9dc', '#e3d2b8'],
		roof: ['#8a3a2e', '#5d4a44', '#3f5560', '#7a4a2a', '#6a6a72'],
		modern: ['#c9ccd0', '#b7bfc7', '#d8d4cc', '#a9b3bd', '#e0e2e4'],
		glass: ['#5d8fb8', '#4f86a8', '#6aa0b8', '#4a7898', '#7aa8c8', '#3f6f8f'],
		future: ['#eef2f5', '#e4ecef', '#f5f5f0', '#dde6ea'],
		accent: ['#38e8ff', '#7cf0b0', '#ff7ad9', '#ffcf5a', '#8fa8ff'],
		dark: ['#2a2f45', '#2f2a40', '#23303a', '#352a3a'],
		shop: ['#d9534f', '#2f8fd8', '#3fae5a', '#f0a830', '#9b59b6', '#e07a3a'],
	};
	const pick = (arr, R) => arr[(R() * arr.length) | 0];
	G.ZONE_H = [0, 20, 34, 58, 96, 150];

	G.drawZone = function (kind, lvl, style, v) {
		const key = `z${kind}_${lvl}_${style}_${v}`;
		const hgt = G.ZONE_H[lvl] * (style >= 2 ? 1.2 : 1.15) + 60;
		return G.sprite(key, 1, 1, hgt, (ctx, A) => {
			if (kind === 2) resBuilding(A, lvl, style, v);
			else if (kind === 3) comBuilding(A, lvl, style, v);
			else indBuilding(A, lvl, style, v);
		}, kind * 1000 + lvl * 100 + style * 10 + v);
	};

	function lotBase(A, col, garden) {
		A.ground(0, 0, 1, 1, col, { n: 25 });
		if (garden) A.quad(0.04, 0.04, 0.96, 0.96, 0, c('#86b85f'));
	}
	function pave(A, col) { A.ground(0, 0, 1, 1, col || '#bdb8ae', { n: 15 }); A.quad(0.04, 0.04, 0.96, 0.96, 0, c(col || '#c7c2b7', -0.03)); }

	function flatRoof(A, u0, v0, u1, v1, z, base, extras) {
		const R = A.R;
		// 女兒牆
		const t = 0.035;
		A.quad(u0, v0, u1, v1, z, c(base, 0.1));
		A.quad(u0 + t, v0 + t, u1 - t, v1 - t, z, c('#8d8f91', -0.05));
		if (extras) {
			const n = 1 + ((R() * 3) | 0);
			for (let i = 0; i < n; i++) {
				const uu = u0 + 0.1 + R() * (u1 - u0 - 0.3), vv = v0 + 0.1 + R() * (v1 - v0 - 0.3);
				A.box(uu, vv, uu + 0.12, vv + 0.12, z, z + 3, { base: '#b5b8bb' });
			}
			if (R() < 0.5) A.cyl(u0 + (u1 - u0) * 0.7, v0 + (v1 - v0) * 0.3, 0.07, z, z + 8, '#8a6a4a', { bands: [[z + 5, z + 8, '#6a5038']] });
		}
	}

	function gableRoof(A, u0, v0, u1, v1, z, rh, col, alongU) {
		const ctx = A.ctx, P = A.P;
		const o = 0.04;
		u0 -= o; v0 -= o; u1 += o; v1 += o;
		if (alongU) {
			const vm = (v0 + v1) / 2;
			A.poly([P(u0, v0, z), P(u1, v0, z), P(u1, vm, z + rh), P(u0, vm, z + rh)], c(col, -0.05));
			A.poly([P(u0, vm, z + rh), P(u1, vm, z + rh), P(u1, v1, z), P(u0, v1, z)], c(col, 0.08));
			// 瓦片線
			ctx.strokeStyle = c(col, -0.3, 0.5); ctx.lineWidth = 0.4;
			for (let i = 1; i < 5; i++) { const t = i / 5; const a = P(u0, vm + (v1 - vm) * t, z + rh * (1 - t)), b = P(u1, vm + (v1 - vm) * t, z + rh * (1 - t)); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
			A.poly([P(u1 - o, v0 + o, z), P(u1 - o, v1 - o, z), P(u1 - o, vm, z + rh - 1)], c('#e9dfcc', -0.25));
			ctx.strokeStyle = c(col, 0.3); ctx.lineWidth = 0.7;
			const a = P(u0, vm, z + rh), b = P(u1, vm, z + rh); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
		} else {
			const um = (u0 + u1) / 2;
			A.poly([P(u0, v0, z), P(u0, v1, z), P(um, v1, z + rh), P(um, v0, z + rh)], c(col, -0.05));
			A.poly([P(um, v0, z + rh), P(um, v1, z + rh), P(u1, v1, z), P(u1, v0, z)], c(col, -0.22));
			ctx.strokeStyle = c(col, -0.4, 0.5); ctx.lineWidth = 0.4;
			for (let i = 1; i < 5; i++) { const t = i / 5; const a = P(um + (u1 - um) * t, v0, z + rh * (1 - t)), b = P(um + (u1 - um) * t, v1, z + rh * (1 - t)); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
			A.poly([P(u0 + o, v1 - o, z), P(u1 - o, v1 - o, z), P(um, v1 - o, z + rh - 1)], c('#e9dfcc', -0.08));
			ctx.strokeStyle = c(col, 0.3); ctx.lineWidth = 0.7;
			const a = P(um, v0, z + rh), b = P(um, v1, z + rh); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
		}
	}

	function door(A, u, v, z, w, h, col, faceL) {
		const fn = () => { A.ctx.fillStyle = c(col || '#5a3a2a'); A.ctx.fillRect(0, 0, w, h); A.ctx.fillStyle = G.night ? G.glow('#ffd88a', 0.7) : c('#e8d8a8', 0, 0.5); A.ctx.fillRect(w * 0.15, h * 0.75, w * 0.7, h * 0.12); };
		if (faceL) A.faceL(u, v, z, fn); else A.faceR(u, v, z, fn);
	}

	// 未來風格頂部：環、天線、發光帶
	function futureCrown(A, u0, v0, u1, v1, z, style, R) {
		const ctx = A.ctx;
		const cu = (u0 + u1) / 2, cv = (v0 + v1) / 2;
		const acc = pick(PAL.accent, R);
		if (style === 2) {
			const w = (u1 - u0) * 0.3;
			A.box(cu - w, cv - w, cu + w * 0.6, cv + w * 0.6, z, z + 5, { base: '#f4f6f6' }, { wl: (L) => { ctx.fillStyle = G.glow(acc, G.night ? 1 : 0.7); ctx.fillRect(0, 3, L, 0.8); } });
			A.bush(u0 + 0.06, v1 - 0.06, 0.45); A.bush(u1 - 0.06, v0 + 0.08, 0.4);
			A.cyl(cu + w * 0.9, cv - w * 0.5, 0.02, z, z + 14, '#c8d0d8', { noTop: true });
			const [x, y] = A.P(cu + w * 0.9, cv - w * 0.5, z + 15);
			ctx.fillStyle = G.glow(acc, G.night ? 1 : 0.9); ctx.beginPath(); ctx.arc(x, y, 1.1, 0, 7); ctx.fill();
		} else {
			// 浮空環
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

	// ---- 住宅 ----
	function resBuilding(A, lvl, style, v) {
		const R = A.R, ctx = A.ctx;
		if (lvl <= 2 && style <= 1) {
			// 獨棟住宅
			lotBase(A, '#7fae5a', true);
			// 車道與步道
			A.quad(0.62, 0.55, 0.82, 1, 0, c('#b8b2a5'));
			A.quad(0.25, 0.8, 0.38, 1, 0, c('#cfc6b4'));
			const wall = style === 0 ? pick(PAL.plaster, R) : pick(PAL.modern, R);
			const roof = pick(PAL.roof, R);
			const h = lvl === 1 ? 12 : 20;
			const along = R() < 0.5;
			const u0 = 0.16, u1 = lvl === 1 ? 0.6 : 0.66, v0 = 0.14, v1 = 0.74;
			A.shadow(u0, v0, u1, v1, h + 10, 0.2);
			A.box(u0, v0, u1, v1, 0, h, { base: wall, top: c(wall, 0.1) }, {
				wl: (L, H) => A.windows(L, H, { fh: 9, cpt: 4, wf: 0.5, hf: 0.5, z0: 3, glass: '#a8c8de', frame: '#ffffff', lit: 0.7 }),
				wr: (L, H) => A.windows(L, H, { fh: 9, cpt: 3, wf: 0.45, hf: 0.5, z0: 3, glass: '#a8c8de', frame: '#ffffff', lit: 0.6 }),
			});
			door(A, 0.32, v1, 0, 0.1, 7, '#6a3f2a', true);
			if (style === 0) gableRoof(A, u0, v0, u1, v1, h, along ? 9 : 10, roof, along);
			else { flatRoof(A, u0, v0, u1, v1, h, wall, false); A.box(u0 + 0.05, v0 + 0.05, u0 + 0.25, v1 - 0.25, h, h + 6, { base: wall }); }
			if (lvl === 2) { // 車庫
				A.box(0.62, 0.2, 0.84, 0.52, 0, 9, { base: wall }, { wl: (L, H) => { ctx.fillStyle = c('#d8d8d0'); ctx.fillRect(0.02, 0, L - 0.04, 7); ctx.fillStyle = c('#999', 0, 0.5); for (let z = 1.5; z < 7; z += 1.5) ctx.fillRect(0.02, z, L - 0.04, 0.3); } });
				A.quad(0.62, 0.2, 0.84, 0.52, 9, c(roof, -0.1));
			}
			// 籬笆
			ctx.strokeStyle = c('#f0ece2'); ctx.lineWidth = 0.6;
			for (let i = 0; i <= 8; i++) { const [x, y] = A.P(0.04 + i * 0.1, 0.96, 0); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 3); ctx.stroke(); }
			const a = A.P(0.04, 0.96, 2.5), b = A.P(0.84, 0.96, 2.5); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
			if (R() < 0.7) A.car(0.72, 0.85, false, pick(['#c0392b', '#2c3e50', '#ecf0f1', '#2980b9', '#7f8c8d'], R));
			A.tree(0.85, 0.12, 0.8, R() < 0.3 ? 1 : 0);
			A.bush(0.1, 0.85, 0.8); A.bush(0.55, 0.85, 0.7);
			if (R() < 0.5) A.tree(0.12, 0.6, 0.6, 0);
			return;
		}
		if (style >= 2) return futureTower(A, 2, lvl, style, R);
		if (lvl <= 2) { // 現代連棟
			lotBase(A, '#82b05c', true);
			const wall = pick(PAL.modern, R);
			const h = lvl * 11;
			A.shadow(0.12, 0.15, 0.88, 0.75, h, 0.2);
			A.box(0.12, 0.15, 0.88, 0.75, 0, h, { base: wall }, {
				wl: (L, H) => A.windows(L, H, { fh: 10, cpt: 5, wf: 0.6, hf: 0.55, glass: '#7fb0d0', frame: '#666', lit: 0.6 }),
				wr: (L, H) => A.windows(L, H, { fh: 10, cpt: 4, wf: 0.6, hf: 0.55, glass: '#7fb0d0', lit: 0.5 }),
			});
			flatRoof(A, 0.12, 0.15, 0.88, 0.75, h, wall, true);
			A.bush(0.2, 0.88, 0.8); A.bush(0.5, 0.9, 0.8); A.tree(0.85, 0.9, 0.7);
			return;
		}
		// 公寓 / 大樓
		lotBase(A, '#8ab562', true);
		A.quad(0.05, 0.75, 0.95, 0.95, 0, c('#c9c3b6'));
		const wall = style === 0 ? pick(PAL.brick, R) : pick(PAL.modern, R);
		const h = G.ZONE_H[lvl] * (0.85 + R() * 0.3);
		const inset = lvl >= 5 ? 0.18 : 0.12;
		const u0 = inset, v0 = inset, u1 = 1 - inset, v1 = 1 - inset - 0.08;
		A.shadow(u0, v0, u1, v1, h, 0.25);
		const balc = style === 1 && R() < 0.6;
		const glass = style === 0 ? '#9bbbd0' : pick(PAL.glass, R);
		const wfn = (cpt) => (L, H) => {
			A.windows(L, H, { fh: style === 0 ? 9 : 8, cpt, wf: style === 0 ? 0.5 : 0.7, hf: 0.6, glass, frame: style === 0 ? '#e8e0d0' : null, lit: 0.55, top: 4 });
			if (balc) { ctx.fillStyle = c('#e8ecef', 0, 0.9); for (let z = 8; z < H - 6; z += 8) ctx.fillRect(0, z, L, 1.2); }
		};
		if (lvl === 5 && style === 0) {
			// 裝飾藝術風高樓：退縮
			const s1 = h * 0.6, s2 = h * 0.85;
			A.box(u0, v0, u1, v1, 0, s1, { base: wall }, { wl: wfn(4), wr: wfn(4) });
			A.box(u0 + 0.08, v0 + 0.08, u1 - 0.08, v1 - 0.08, s1, s2, { base: wall }, { wl: wfn(3), wr: wfn(3) });
			A.box(u0 + 0.16, v0 + 0.16, u1 - 0.16, v1 - 0.16, s2, h, { base: c(wall, 0.1) && wall }, { wl: wfn(2), wr: wfn(2) });
			A.cyl((u0 + u1) / 2, (v0 + v1) / 2, 0.03, h, h + 22, '#c8c0a8');
		} else {
			A.box(u0, v0, u1, v1, 0, h, { base: wall }, { wl: wfn(lvl >= 4 ? 4 : 3), wr: wfn(lvl >= 4 ? 4 : 3) });
			flatRoof(A, u0, v0, u1, v1, h, wall, true);
			if (style === 0 && lvl >= 3) { // 水塔
				const cu = u0 + 0.15, cv = v0 + 0.15;
				for (const [du, dv] of [[0, 0], [0.08, 0], [0, 0.08], [0.08, 0.08]]) A.cyl(cu + du, cv + dv, 0.008, h, h + 6, '#5a4030', { noTop: true });
				A.cyl(cu + 0.04, cv + 0.04, 0.07, h + 6, h + 14, '#8a6040', { top: c('#5a4a3a') });
			}
		}
		// 入口雨遮
		A.box(0.38, v1, 0.6, v1 + 0.07, 7, 8.5, { base: '#55606a' });
		A.bush(0.15, 0.88, 0.7); A.bush(0.8, 0.9, 0.7);
		if (lvl <= 4) A.tree(0.9, 0.85, 0.7);
	}

	// 未來／遠未來塔樓（共用）
	function futureTower(A, kind, lvl, style, R) {
		const ctx = A.ctx;
		lotBase(A, style === 3 ? '#5d7f6a' : '#8fc27a', true);
		A.quad(0.05, 0.05, 0.95, 0.95, 0, c(style === 3 ? '#3a4a5a' : '#dfe6e8', 0, 0.35));
		const h = Math.max(24, G.ZONE_H[lvl] * 1.1 * (0.8 + R() * 0.35));
		const base = style === 2 ? pick(PAL.future, R) : pick(PAL.dark, R);
		const acc = kind === 3 ? '#38e8ff' : kind === 4 ? '#ffcf5a' : pick(PAL.accent, R);
		const glass = style === 2 ? pick(kind === 3 ? ['#5fa8d8', '#4f90c0', '#6fc0e0', '#7a9ad0'] : ['#8fd0d8', '#9ac8b8', '#a8c0d8', '#88b8c8'], R) : pick(['#3a4a8a', '#4a3a7a', '#2a5a7a', '#3a3a5a'], R);
		const inset = lvl >= 4 ? 0.2 : 0.14;
		const u0 = inset, v0 = inset, u1 = 1 - inset, v1 = 1 - inset;
		A.shadow(u0, v0, u1, v1, h, 0.25);
		if (lvl <= 2) {
			A.box(u0, v0, u1, v1, 0, h, { base }, { wl: (L, H) => A.curtain(L, H, { glass, fh: 7 }), wr: (L, H) => A.curtain(L, H, { glass, fh: 7 }) });
			A.quad(u0 + 0.04, v0 + 0.04, u1 - 0.04, v1 - 0.04, h, c('#6fb860'));
			A.bush((u0 + u1) / 2, (v0 + v1) / 2, 0.7);
			glowBands(A, u0, v0, u1, v1, 0, h, 10, acc);
			A.tree(0.9, 0.9, 0.7, 0, style === 3 ? '#3fae8a' : null);
			return;
		}
		// 分段堆疊、中間空中花園
		const segs = lvl >= 5 ? 3 : 2;
		let z = 0, uu0 = u0, vv0 = v0, uu1 = u1, vv1 = v1;
		for (let s = 0; s < segs; s++) {
			const sh = h / segs;
			A.box(uu0, vv0, uu1, vv1, z, z + sh - 3, { base }, {
				wl: (L, H) => A.curtain(L, H, { glass, fh: 6, lit: 0.6 }),
				wr: (L, H) => A.curtain(L, H, { glass, fh: 6, lit: 0.5 }),
			});
			// 空中花園層
			A.box(uu0 - 0.03, vv0 - 0.03, uu1 + 0.03, vv1 + 0.03, z + sh - 3, z + sh, { base: style === 2 ? '#ffffff' : '#4a5270' });
			A.quad(uu0, vv0, uu1, vv1, z + sh, c('#5fae5a'));
			if (s < segs - 1) { const cu = (uu0 + uu1) / 2; A.bush(cu - 0.1 + 0 * cu, vv1 - 0.08, 0.5); }
			glowBands(A, uu0, vv0, uu1, vv1, z, z + sh - 3, 12, acc);
			z += sh;
			if (s < segs - 1) { uu0 += 0.04; vv0 += 0.04; uu1 -= 0.04; vv1 -= 0.04; }
		}
		futureCrown(A, uu0, vv0, uu1, vv1, z, style, R);
		if (style === 3 && lvl >= 4) { // 浮空艙
			const [x, y] = A.P(1.0, 0.2, h * 0.6);
			ctx.fillStyle = c('#c8d0f0'); ctx.beginPath(); ctx.ellipse(x, y, 4, 2, 0, 0, 7); ctx.fill();
			ctx.fillStyle = G.glow(acc, 0.8); ctx.beginPath(); ctx.ellipse(x, y + 1.5, 3, 0.8, 0, 0, 7); ctx.fill();
		}
	}

	// ---- 商業 ----
	function comBuilding(A, lvl, style, v) {
		const R = A.R, ctx = A.ctx;
		if (style >= 2 && lvl >= 2) return futureTower(A, 3, lvl, style, R);
		pave(A, style >= 2 ? '#d5dadd' : '#c4beb2');
		if (lvl <= 2) {
			const wall = style === 0 ? pick(PAL.plaster.concat(PAL.brick), R) : style === 1 ? pick(PAL.modern, R) : pick(PAL.future, R);
			const h = lvl === 1 ? 14 : 24;
			const u0 = 0.12, v0 = 0.12, u1 = 0.88, v1 = 0.72;
			A.shadow(u0, v0, u1, v1, h, 0.22);
			const sc = pick(PAL.shop, R);
			A.box(u0, v0, u1, v1, 0, h, { base: wall }, {
				wl: (L, H) => {
					// 大片櫥窗
					ctx.fillStyle = G.night ? G.glow('#ffe9b0', 0.9) : c('#9cc4dc');
					ctx.fillRect(0.04, 1, L - 0.08, 7);
					ctx.fillStyle = c('#444', 0, 0.6); for (let i = 1; i < 4; i++) ctx.fillRect(i * L / 4, 1, 0.01, 7);
					if (H > 18) A.windows(L, H, { fh: 9, cpt: 4, z0: 12, glass: '#9cc4dc', lit: 0.6, frame: '#eee' });
				},
				wr: (L, H) => { ctx.fillStyle = G.night ? G.glow('#ffe9b0', 0.8) : c('#8fb8d0'); ctx.fillRect(0.05, 1, L - 0.1, 7); if (H > 18) A.windows(L, H, { fh: 9, cpt: 3, z0: 12, lit: 0.5 }); },
			});
			// 條紋遮陽篷
			const P = A.P;
			for (let i = 0; i < 8; i++) {
				const a = u0 + (u1 - u0) * i / 8, b = u0 + (u1 - u0) * (i + 1) / 8;
				A.poly([P(a, v1, 10), P(b, v1, 10), P(b, v1 + 0.12, 7), P(a, v1 + 0.12, 7)], c(i % 2 ? '#ffffff' : sc));
			}
			flatRoof(A, u0, v0, u1, v1, h, wall, lvl === 2);
			A.sign(u0 + 0.1, v1, h + 1, 0.5, 5, sc);
			A.box(u0 + 0.1, v1 - 0.02, u0 + 0.6, v1, h, h + 1, { base: '#444' });
			// 戶外桌椅
			for (let i = 0; i < 2; i++) { const [x, y] = P(0.3 + i * 0.3, 0.86, 0); ctx.fillStyle = c(sc, 0.2); ctx.beginPath(); ctx.ellipse(x, y - 6, 4, 2, 0, 0, 7); ctx.fill(); ctx.fillStyle = c('#666'); ctx.fillRect(x - 0.3, y - 6, 0.6, 6); }
			return;
		}
		const h = G.ZONE_H[lvl] * (0.9 + R() * 0.3) * (style === 1 ? 1.1 : 1);
		const inset = lvl >= 5 ? 0.16 : 0.1;
		const u0 = inset, v0 = inset, u1 = 1 - inset, v1 = 1 - inset;
		A.shadow(u0, v0, u1, v1, h, 0.26);
		if (style === 0) {
			const wall = pick(['#c9b89a', '#b8a888', '#d4c4a4', '#a89878', '#bfae90'], R);
			const wfn = (cpt) => (L, H) => {
				ctx.fillStyle = G.night ? G.glow('#ffe1a0', 0.85) : c('#7aa8c4'); ctx.fillRect(0.03, 1, L - 0.06, 8);
				A.windows(L, H, { fh: 8, cpt, z0: 13, wf: 0.6, hf: 0.65, glass: '#8db4cc', frame: '#f0e8d8', lit: 0.5 });
				ctx.fillStyle = c(wall, -0.15); for (let i = 0; i <= cpt * L; i++) ctx.fillRect(i / cpt - 0.012, 10, 0.024, H - 10);
			};
			if (lvl === 5) {
				A.box(u0, v0, u1, v1, 0, h * 0.55, { base: wall }, { wl: wfn(4), wr: wfn(4) });
				A.box(u0 + 0.1, v0 + 0.1, u1 - 0.1, v1 - 0.1, h * 0.55, h * 0.85, { base: wall }, { wl: wfn(3), wr: wfn(3) });
				A.box(u0 + 0.2, v0 + 0.2, u1 - 0.2, v1 - 0.2, h * 0.85, h, { base: wall }, { wl: wfn(2), wr: wfn(2) });
				// 尖塔
				const cu = 0.5, cv = 0.5, [x, y] = A.P(cu, cv, h);
				ctx.fillStyle = c('#d8d0b8'); ctx.beginPath(); ctx.moveTo(x - 5, y); ctx.lineTo(x, y - 30); ctx.lineTo(x + 5, y); ctx.closePath(); ctx.fill();
				ctx.fillStyle = c('#a89878'); ctx.beginPath(); ctx.moveTo(x, y + 2); ctx.lineTo(x, y - 30); ctx.lineTo(x + 5, y); ctx.closePath(); ctx.fill();
			} else {
				A.box(u0, v0, u1, v1, 0, h, { base: wall }, { wl: wfn(4), wr: wfn(4) });
				flatRoof(A, u0, v0, u1, v1, h, wall, true);
				// 屋頂廣告牌
				A.sign(u0 + 0.15, (v0 + v1) / 2, h + 3, 0.45, 8, pick(PAL.shop, R));
			}
			return;
		}
		// 現代玻璃辦公大樓
		const frame = pick(['#d0d6dc', '#a8b2bc', '#e4e6e8', '#606a74'], R);
		const glass = pick(PAL.glass, R);
		const cfn = (L, H) => A.curtain(L, H, { glass, fh: 6, mull: frame });
		if (lvl >= 4 && R() < 0.5) {
			// 雙塔造型
			A.box(u0, v0, u1, v1, 0, 14, { base: frame }, { wl: (L, H) => { ctx.fillStyle = G.night ? G.glow('#ffe9b8') : c('#9cc4dc'); ctx.fillRect(0.03, 2, L - 0.06, 9); } });
			A.box(u0 + 0.03, v0 + 0.03, u0 + 0.42, v1 - 0.03, 14, h, { base: frame }, { wl: cfn, wr: cfn });
			A.box(u0 + 0.45, v0 + 0.03, u1 - 0.03, u0 + 0.42, 14, h * 0.75, { base: frame }, { wl: cfn, wr: cfn });
			flatRoof(A, u0 + 0.03, v0 + 0.03, u0 + 0.42, v1 - 0.03, h, frame, true);
			flatRoof(A, u0 + 0.45, v0 + 0.03, u1 - 0.03, u0 + 0.42, h * 0.75, frame, false);
		} else {
			A.box(u0, v0, u1, v1, 0, h, { base: frame }, { wl: cfn, wr: cfn });
			if (lvl === 5) {
				const [x, y] = A.P(0.5, 0.5, h);
				A.box(u0 + 0.12, v0 + 0.12, u1 - 0.12, v1 - 0.12, h, h + 10, { base: frame }, { wl: cfn, wr: cfn });
				ctx.strokeStyle = c('#c0c4c8'); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y - 10); ctx.lineTo(x, y - 40); ctx.stroke();
				ctx.fillStyle = G.glow('#ff3a3a'); ctx.beginPath(); ctx.arc(x, y - 40, 1.3, 0, 7); ctx.fill();
				// 直昇機坪
			} else flatRoof(A, u0, v0, u1, v1, h, frame, true);
		}
		A.tree(0.04, 0.96, 0.5); A.tree(0.96, 0.04, 0.5);
	}

	// ---- 工業 ----
	function indBuilding(A, lvl, style, v) {
		const R = A.R, ctx = A.ctx, P = A.P;
		pave(A, style >= 2 ? '#c8d0d4' : '#a9a49a');
		if (style >= 2) {
			// 高科技廠房
			const base = style === 2 ? '#eef2f4' : '#2e3448';
			const acc = style === 2 ? '#38e8ff' : '#ff7ad9';
			const h = 10 + lvl * 7;
			A.shadow(0.1, 0.1, 0.9, 0.8, h, 0.2);
			A.box(0.1, 0.1, 0.9, 0.8, 0, h, { base }, {
				wl: (L, H) => { ctx.fillStyle = G.glow(acc, G.night ? 1 : 0.6); ctx.fillRect(0, H * 0.45, L, 1.2); A.windows(L, H * 0.4, { fh: 6, cpt: 6, z0: 2, glass: '#7ac0d8', lit: 0.8 }); },
				wr: (L, H) => { ctx.fillStyle = G.glow(acc, G.night ? 0.9 : 0.5); ctx.fillRect(0, H * 0.45, L, 1.2); },
			});
			A.quad(0.14, 0.14, 0.86, 0.76, h, c(base, -0.08));
			// 太陽能板屋頂
			for (let i = 0; i < 4; i++) A.quad(0.16 + i * 0.17, 0.18, 0.3 + i * 0.17, 0.7, h + 0.5, c('#243a6a', 0.1));
			if (lvl >= 3) A.dome(0.75, 0.3, h, 0.12, style === 2 ? '#ffffff' : '#4a5a8a');
			if (lvl >= 4) A.cyl(0.25, 0.85, 0.08, 0, h + 10, base, { bands: [[h + 6, h + 7, acc]] });
			return;
		}
		const wall = style === 0 ? pick(['#9a6a52', '#a87a5a', '#8a7060', '#b08a6a'], R) : pick(['#b0b8c0', '#9aa4ae', '#c0c4b8', '#a8b0a0'], R);
		const h = 10 + lvl * 5;
		if (lvl >= 3 && R() < 0.5) {
			// 儲槽區
			A.box(0.08, 0.08, 0.6, 0.92, 0, h, { base: wall }, { wl: (L, H) => A.windows(L, H, { fh: 8, cpt: 4, z0: H - 7, glass: '#9ab', lit: 0.4 }), wr: (L, H) => { ctx.fillStyle = c('#555'); ctx.fillRect(0.2, 0, 0.3, 9); } });
			A.quad(0.08, 0.08, 0.6, 0.92, h, c('#8a8e92'));
			A.cyl(0.78, 0.3, 0.14, 0, 16 + lvl * 2, '#d8d8d0', { top: c('#b8b8b0') });
			A.cyl(0.78, 0.7, 0.14, 0, 16 + lvl * 2, '#c8c0b0', { top: c('#a8a8a0') });
			// 管線
			ctx.strokeStyle = c('#7a7a7a'); ctx.lineWidth = 1.2;
			const a = P(0.6, 0.5, 8), b = P(0.78, 0.5, 8); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
		} else {
			A.shadow(0.08, 0.1, 0.9, 0.75, h, 0.2);
			// 鋸齒屋頂工廠
			A.box(0.08, 0.1, 0.9, 0.75, 0, h, { base: wall }, {
				wl: (L, H) => { A.windows(L, H, { fh: 7, cpt: 5, z0: H - 6, hf: 0.6, glass: '#a8c0c8', lit: 0.6 }); ctx.fillStyle = c('#6a6a6a'); ctx.fillRect(0.1, 0, 0.18, 8); ctx.fillRect(0.45, 0, 0.18, 8); },
				wr: (L, H) => A.windows(L, H, { fh: 7, cpt: 4, z0: H - 6, glass: '#a8c0c8', lit: 0.5 }),
			}, { noTop: true });
			A.quad(0.08, 0.1, 0.9, 0.75, h, c('#7f8386'));
			const n = 4;
			for (let i = 0; i < n; i++) {
				const a = 0.08 + i * 0.82 / n, b = a + 0.82 / n;
				A.poly([P(a, 0.1, h), P(a, 0.75, h), P(b, 0.75, h + 7), P(b, 0.1, h + 7)], c('#8a8e92', 0.05));
				A.poly([P(b, 0.1, h + 7), P(b, 0.75, h + 7), P(b, 0.75, h), P(b, 0.1, h)], G.night ? G.glow('#ffd890', 0.6) : c('#9fc0d0'));
			}
		}
		if (lvl >= 2 && style === 0) A.cyl(0.85, 0.85, 0.06, 0, 30 + lvl * 4, '#a04a3a', { bands: [[24 + lvl * 4, 27 + lvl * 4, '#e8e0d0']], hole: true });
		if (style === 1 && lvl >= 2) A.cyl(0.85, 0.85, 0.05, 0, 26 + lvl * 3, '#e0e0e0', { bands: [[20 + lvl * 3, 23 + lvl * 3, '#d04040']], hole: true });
		// 貨物
		for (let i = 0; i < 3; i++) A.box(0.2 + i * 0.12, 0.82, 0.3 + i * 0.12, 0.92, 0, 4, { base: pick(['#c0392b', '#2980b9', '#27ae60', '#e67e22'], R) });
	}
	G.chimneyOf = function (kind, lvl, style) { // 給煙霧動畫用
		if (kind !== 4 || style >= 2 || lvl < 2) return null;
		return { u: 0.85, v: 0.85, z: style === 0 ? 30 + lvl * 4 : 26 + lvl * 3 };
	};
})();
