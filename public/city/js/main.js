'use strict';
// 千年之城 — 啟動、主迴圈、存檔切換
(function () {
	const $ = id => document.getElementById(id);
	G.speed = 1;
	G.MONTH_SEC = 2.4; // 1 倍速時一個月的秒數
	G.prefs = { mini: true, day: 'cycle' };
	try { Object.assign(G.prefs, JSON.parse(G.store.get('millennium-city:prefs') || '{}')); } catch (e) { }
	G.savePrefs = () => G.store.set('millennium-city:prefs', JSON.stringify(G.prefs));
	G.view.dayMode = G.prefs.day || 'cycle';
	if (!G.prefs.mini) $('mini').style.display = 'none';

	G.simQuick = function () { if (G.dirty) G.recompute(G.S); G.updateHUD(); };

	// ---------- 存檔 ----------
	G.save = function (verbose) {
		if (!G.S) return;
		const ok = G.store.set(G.KEYS[G.slot], G.serialize(G.S));
		G.store.set(G.KEYS.meta, JSON.stringify({ slot: G.slot }));
		if (verbose) G.toast(ok ? '已存檔' : '存檔失敗（儲存空間不足或被瀏覽器封鎖）', ok ? 'good' : 'bad');
	};
	function loadSlot(slot) {
		const str = G.store.get(G.KEYS[slot]);
		if (str) { try { return G.deserialize(str); } catch (e) { console.warn('存檔讀取失敗', e); } }
		return null;
	}
	function freshFor(slot) {
		if (slot === 'demo') return G.buildDemo();
		return G.newState((Math.random() * 1e9) | 0, '我的城市');
	}
	function activate(S, slot) {
		G.S = S; G.slot = slot;
		G.dirty = true; G.recompute(S);
		// 先跑兩個月讓統計與圖層就緒
		const m = S.month, y = S.year, money = S.money, hist = S.hist.length, lv = S.lvl.slice();
		G.simMonth(S); G.simMonth(S);
		S.month = m; S.year = y; S.money = money; S.hist.length = hist; S.lvl.set(lv);
		G.resetAgents();
		G.resetUI && G.resetUI();
		// 鏡頭置中於城市
		let sx = 0, sy = 0, n = 0;
		for (let i = 0; i < G.N * G.N; i++) if (S.kind[i]) { sx += i % G.N; sy += (i / G.N) | 0; n++; }
		if (n) G.centerOn(sx / n, sy / n); else G.centerOn(G.N * 0.45, G.N * 0.5);
		G.cam.z = slot === 'demo' ? 0.55 : 0.8;
		G.clampCam();
		G.updateHUD();
		G.save();
	}
	G.switchSlot = function (slot) {
		if (slot === G.slot) return;
		G.save();
		const S = loadSlot(slot) || freshFor(slot);
		activate(S, slot);
		G.toast(slot === 'demo' ? '已切換到示範城市' : '已切換到我的城市', 'good');
	};
	G.restart = function () {
		const S = freshFor(G.slot);
		activate(S, G.slot);
		G.toast(G.slot === 'demo' ? '示範城市已重置' : '新的城市誕生了！先鋪道路、劃分區、蓋發電廠和抽水站。', 'good', 4500);
	};
	G.deleteSlot = function (slot) {
		G.store.del(G.KEYS[slot]);
		if (slot === G.slot) { activate(freshFor(slot), slot); }
		G.toast('存檔已刪除', 'good');
	};
	G.loadFreshDemo = function () {
		if (G.slot !== 'demo') G.save();
		activate(G.buildDemo(), 'demo');
		G.toast('示範大城市已載入：可以按「AI 市長」看它自動經營', 'good', 4500);
	};

	// ---------- 主迴圈 ----------
	let last = performance.now(), simAcc = 0, hudT = 0, miniT = 0, saveT = 0;
	function frame(now) {
		const dt = Math.min(0.1, (now - last) / 1000);
		last = now;
		const S = G.S;
		if (G.speed > 0) {
			simAcc += dt * G.speed / G.MONTH_SEC;
			let n = 0;
			while (simAcc >= 1 && n < 3) {
				simAcc -= 1; n++;
				G.simMonth(S);
				G.aiStep(S, 1);
			}
			if (simAcc > 3) simAcc = 0;
			if (n) { G.updateHUD(); G.refreshPanel(); }
		}
		if (G.view.dayMode === 'cycle') G.view.time = (G.view.time + dt / 240) % 1;
		G.updateAgents(S, dt, Math.min(G.speed, 3) || 0);
		G.render(S, now);
		miniT += dt; saveT += dt; hudT += dt;
		if (miniT > 1.5 && G.prefs.mini) { miniT = 0; G.drawMinimap(S, $('minic')); }
		if (saveT > 20) { saveT = 0; G.save(); }
		requestAnimationFrame(frame);
	}

	function boot() {
		G.initRender($('game'));
		let meta = {};
		try { meta = JSON.parse(G.store.get(G.KEYS.meta) || '{}'); } catch (e) { }
		const slot = meta.slot === 'demo' ? 'demo' : 'my';
		const S = loadSlot(slot) || freshFor(slot);
		G.renderCats();
		activate(S, slot);
		G.selectCat('look');
		$('loading').style.display = 'none';
		const fresh = !G.store.get(G.KEYS[slot] + ':seen');
		if (fresh) {
			G.store.set(G.KEYS[slot] + ':seen', '1');
			G.toast('歡迎來到千年之城！點下方「道路」「分區」開始建設，或按「存檔」載入示範大城市。', 'good', 6000);
		}
		document.addEventListener('visibilitychange', () => { if (document.hidden) G.save(); });
		window.addEventListener('pagehide', () => G.save());
		const hot = window.claude && window.claude.hot;
		if (hot && !G.storageOK) { try { hot.snapshot(() => ({ slot: G.slot, save: G.serialize(G.S) })); } catch (e) { } }
		requestAnimationFrame(t => { last = t; frame(t); });
	}
	function start() {
		$('loadmsg').textContent = '正在繪製城市…';
		setTimeout(() => {
			try { boot(); }
			catch (e) { console.error(e); $('loadmsg').textContent = '啟動失敗：' + e.message; }
		}, 30);
	}
	const hot = window.claude && window.claude.hot;
	if (hot && hot.ready && !G.storageOK) hot.ready(d => { if (d && d.save) { try { G.store.set(G.KEYS[d.slot || 'my'], d.save); G.store.set(G.KEYS.meta, JSON.stringify({ slot: d.slot })); } catch (e) { } } start(); });
	else start();
})();
