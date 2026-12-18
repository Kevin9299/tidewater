'use strict';
// 千年之城 — 介面：工具列、面板、輸入
(function () {
	const $ = id => document.getElementById(id);
	const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
	const K = G.K, N = G.N;
	G.tool = { kind: 'look' };
	let curCat = 'look';
	const thumbs = {};

	// ---------- 提示 ----------
	G.toast = function (msg, cls, ms) {
		const t = document.createElement('div');
		t.className = 'toast ' + (cls || '');
		t.textContent = msg;
		$('toasts').appendChild(t);
		setTimeout(() => t.remove(), ms || 2600);
		while ($('toasts').children.length > 4) $('toasts').firstChild.remove();
	};
	let hintT;
	function hint(msg) { const h = $('hint'); h.textContent = msg; h.style.opacity = 1; clearTimeout(hintT); hintT = setTimeout(() => h.style.opacity = 0, 3500); }

	// ---------- 確認對話框 ----------
	G.confirm = function (title, msg, yesText, fn) {
		$('cfT').textContent = title; $('cfM').textContent = msg; $('cfYes').textContent = yesText || '確定';
		$('confirm').classList.add('open');
		$('cfYes').onclick = () => { $('confirm').classList.remove('open'); fn(); };
		$('cfNo').onclick = () => $('confirm').classList.remove('open');
	};

	// ---------- 類別與項目 ----------
	function itemsFor(cat) {
		const S = G.S;
		if (cat === 'road') return [{ id: 'road', name: '道路', cost: '$' + G.ROAD_COST + '/格', thumbKey: 'road' }, { id: 'dozer', name: '拆除', cost: '$' + G.DOZE_COST + '/格', thumbKey: 'dozer' }];
		if (cat === 'zone') return [
			{ id: 'zone2', name: '住宅區', cost: '$' + G.ZONE_COST + '/格', color: G.ZONE_COLORS[2], thumbKey: 'zone2' },
			{ id: 'zone3', name: '商業區', cost: '$' + G.ZONE_COST + '/格', color: G.ZONE_COLORS[3], thumbKey: 'zone3' },
			{ id: 'zone4', name: '工業區', cost: '$' + G.ZONE_COST + '/格', color: G.ZONE_COLORS[4], thumbKey: 'zone4' },
			{ id: 'unzone', name: '取消分區', cost: '免費', thumbKey: 'dozer' },
		];
		if (cat === 'look' || cat === 'dozer') return [];
		return Object.values(G.B).filter(b => b.cat === cat).map(b => ({
			id: b.id, name: b.name, cost: S.era >= b.era ? '$' + G.fmt(b.cost) : G.ERAS[b.era].name, lock: S.era < b.era, thumbKey: b.id,
		}));
	}
	function thumbFor(key) {
		if (thumbs[key]) return thumbs[key];
		let url;
		try {
			if (key === 'road') { const sp = G.drawRoad(5, 0, false); url = cvToUrl(sp); }
			else if (key === 'dozer') url = dozerIcon();
			else url = G.thumb(key, 96);
		} catch (e) { url = ''; }
		return thumbs[key] = url;
	}
	function cvToUrl(sp) { const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'); const s = 96 / sp.c.width; x.drawImage(sp.c, 0, (96 - sp.c.height * s) / 2, 96, sp.c.height * s); return c.toDataURL(); }
	function dozerIcon() {
		const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d');
		x.fillStyle = '#f0b020'; x.fillRect(20, 40, 46, 22); x.fillStyle = '#d09010'; x.fillRect(30, 26, 24, 16);
		x.fillStyle = '#9cc4dc'; x.fillRect(34, 29, 16, 10);
		x.fillStyle = '#333'; x.fillRect(16, 62, 56, 12); x.fillStyle = '#555'; for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(22 + i * 11, 68, 4, 0, 7); x.fill(); }
		x.fillStyle = '#888'; x.beginPath(); x.moveTo(66, 44); x.lineTo(84, 40); x.lineTo(86, 74); x.lineTo(70, 72); x.closePath(); x.fill();
		return c.toDataURL();
	}
	G.renderCats = function () {
		$('cats').innerHTML = G.CATS.map(c => `<button class="cat${c.id === 'dozer' ? ' dz' : ''}${c.id === curCat ? ' sel' : ''}" data-cat="${c.id}">${c.name}</button>`).join('');
	};
	G.renderItems = function () {
		const list = itemsFor(curCat);
		const sel = G.tool.kind === 'struct' ? G.tool.type : G.tool.kind === 'zone' ? 'zone' + G.tool.zone : G.tool.kind;
		$('items').innerHTML = list.map(it => `<button class="item${it.lock ? ' lock' : ''}${sel === it.id ? ' sel' : ''}" data-item="${it.id}">
			<img alt="" src="${thumbFor(it.thumbKey)}"><span class="nm">${esc(it.name)}</span><span class="ct">${esc(it.cost)}</span></button>`).join('');
	};
	function selectCat(cat) {
		curCat = cat;
		if (cat === 'look') { G.tool = { kind: 'look' }; hint('單指拖曳移動地圖・點建築查看・雙指縮放'); }
		else if (cat === 'dozer') { G.tool = { kind: 'dozer' }; hint('拖曳框選要拆除的範圍・雙指移動地圖'); }
		G.renderCats(); G.renderItems();
	}
	function selectItem(id) {
		const S = G.S;
		if (id === 'road') { G.tool = { kind: 'road' }; hint('拖曳鋪設道路（可跨水建橋）・雙指移動地圖'); }
		else if (id === 'dozer') { G.tool = { kind: 'dozer' }; hint('拖曳框選拆除'); }
		else if (id === 'unzone') { G.tool = { kind: 'unzone' }; hint('拖曳框選取消分區'); }
		else if (id.startsWith('zone')) { G.tool = { kind: 'zone', zone: +id[4] }; hint('拖曳框選劃分' + G.ZONE_NAMES[+id[4]] + '・需靠近道路'); }
		else {
			const b = G.B[id];
			if (S.era < b.era) { G.toast(`${b.name} 需要「${G.ERAS[b.era].name}」，請到科技面板研究`, 'bad'); return; }
			G.tool = { kind: 'struct', type: id };
			hint(`點選放置 ${b.name}（${b.w}×${b.h}）・${b.desc || ''}`);
		}
		G.renderItems();
	}
	$('cats').addEventListener('click', e => { const b = e.target.closest('[data-cat]'); if (b) selectCat(b.dataset.cat); });
	$('items').addEventListener('click', e => { const b = e.target.closest('[data-item]'); if (b) selectItem(b.dataset.item); });

	// ---------- 上方 HUD ----------
	G.updateHUD = function () {
		const S = G.S, st = S.stats;
		$('cityName').textContent = S.name;
		$('date').textContent = `${S.year}年${S.month + 1}月・${G.ERAS[S.era].name}`;
		const m = $('money'); m.textContent = '$' + G.fmt(S.money); m.style.color = S.money < 0 ? '#ff7a7a' : '';
		$('pop').textContent = G.fmt(st.pop);
		const h = $('happy'); h.textContent = Math.round(st.happy); h.style.color = st.happy > 66 ? '#7be09a' : st.happy > 40 ? '#ffd27a' : '#ff7a7a';
		const bar = (v, col, lbl) => `<div><i style="height:${Math.round(3 + Math.max(0, v) * 15)}px;background:${v > 0 ? col : '#555'}"></i><span>${lbl}</span></div>`;
		$('rci').innerHTML = bar(st.demR, G.ZONE_COLORS[2], '住') + bar(st.demC, G.ZONE_COLORS[3], '商') + bar(st.demI, G.ZONE_COLORS[4], '工');
		const ai = $('ai'); ai.classList.toggle('on', S.ai.on); ai.textContent = S.ai.on ? 'AI 市長・' + G.AI_SPEEDS[S.ai.speed].name : 'AI 市長';
	};
	document.querySelectorAll('#speed [data-sp]').forEach(b => b.addEventListener('click', () => G.setSpeed(+b.dataset.sp)));
	G.setSpeed = function (s) {
		G.speed = s;
		document.querySelectorAll('#speed [data-sp]').forEach(b => b.classList.toggle('on', +b.dataset.sp === s));
	};
	$('ai').addEventListener('click', () => {
		const S = G.S;
		S.ai.on = !S.ai.on;
		G.toast(S.ai.on ? `AI 市長上任（速度：${G.AI_SPEEDS[S.ai.speed].name}）・隨時可接手` : '你已接手市政', S.ai.on ? 'good' : '');
		if (S.ai.on && G.speed === 0) G.setSpeed(3);
		G.updateHUD();
	});
	$('restart').addEventListener('click', () => {
		const demo = G.slot === 'demo';
		G.confirm('重新開始？', demo ? '示範城市會恢復成初始狀態，你在示範城市的變更都會消失。你的城市不受影響。' : '將清除「我的城市」並建立一張全新的地圖，這個動作無法復原。示範城市不受影響。', '重新開始', () => G.restart());
	});
	$('cityName').addEventListener('click', () => openPanel('saves'));
	document.querySelectorAll('[data-panel]').forEach(b => b.addEventListener('click', () => openPanel(b.dataset.panel)));

	// ---------- 面板 ----------
	let curPanel = null;
	function openPanel(name) {
		curPanel = name;
		$('panel').classList.add('open');
		drawPanel();
	}
	G.closePanel = function () { curPanel = null; $('panel').classList.remove('open'); };
	G.refreshPanel = function () { if (curPanel && PANEL_LIVE[curPanel]) drawPanel(true); };
	const PANEL_LIVE = { budget: 1, stats: 1, tech: 1 };
	$('panel').addEventListener('click', e => { if (e.target.id === 'panel') G.closePanel(); });
	function head(t) { return `<div class="shead"><h2>${t}</h2><button class="x" data-act="close" aria-label="關閉">✕</button></div>`; }
	function drawPanel(live) {
		const S = G.S, st = S.stats, sh = $('sheet');
		const scroll = sh.scrollTop;
		let h = '';
		if (curPanel === 'budget') {
			const net = st.income - st.expense;
			const upk = {};
			for (const s of S.structs) { const b = G.B[s.type]; upk[b.cat] = (upk[b.cat] || 0) + b.up; }
			const catName = Object.fromEntries(G.CATS.map(c => [c.id, c.name]));
			h = head('預算與稅收') + `<div class="grid">
				<div class="card"><h3>每月收入</h3><div class="big" style="color:#7be09a">$${G.fmt(st.income)}</div></div>
				<div class="card"><h3>每月支出</h3><div class="big" style="color:#ff9a8a">$${G.fmt(st.expense)}</div></div>
				<div class="card"><h3>每月淨額</h3><div class="big" style="color:${net >= 0 ? '#7be09a' : '#ff7a7a'}">${net >= 0 ? '+' : ''}$${G.fmt(net)}</div></div>
				<div class="card"><h3>國庫</h3><div class="big">$${G.fmt(S.money)}</div></div></div>
				<h3 style="margin:14px 0 4px">稅率（越高收入越多，但需求與幸福下降）</h3>
				${[['r', '住宅稅', 2], ['c', '商業稅', 3], ['i', '工業稅', 4]].map(([k, n, z]) => `<div class="row" style="flex-wrap:nowrap"><span style="width:5em;color:${G.ZONE_COLORS[z]};font-weight:700">${n}</span><input type="range" min="0" max="20" value="${S.tax[k]}" data-tax="${k}" aria-label="${n}"><b style="width:3em;text-align:right" id="tx_${k}">${S.tax[k]}%</b></div>`).join('')}
				<h3 style="margin:14px 0 4px">支出明細</h3>
				<div class="grid">${Object.entries(upk).map(([k, v]) => `<div class="card"><span class="mute">${catName[k] || k}</span><div><b>$${G.fmt(v)}</b>/月</div></div>`).join('')}<div class="card"><span class="mute">道路維護（${st.roads || 0} 格）</span><div><b>$${G.fmt((st.roads || 0) * 0.3)}</b>/月</div></div></div>`;
		} else if (curPanel === 'tech') {
			h = head('科技發展') + `<p class="mute">科技點來自人口、學校、大學與研究機構（目前 +${st.techRate.toFixed(1)}/月）。進入下一個時代需要足夠科技點，且年份要到達。</p>
				<div class="row" style="margin-bottom:10px"><div class="card" style="flex:1"><span class="mute">科技點</span><div class="big">${G.fmt(S.tech)}</div></div>
				<div class="tg" style="flex:1;border:0"><span>自動研究</span><button class="sw2${S.autoResearch ? ' on' : ''}" data-act="autores" aria-label="自動研究"></button></div></div>` +
				G.ERAS.map((e, i) => {
					const cls = i < S.era ? 'done' : i === S.era ? 'cur' : '';
					const unlocks = Object.values(G.B).filter(b => b.era === i).map(b => b.name).join('、');
					let act = '';
					if (i === S.era + 1) {
						const ok = S.tech >= e.cost && S.year >= e.year;
						act = `<button class="btn ${ok ? 'p' : ''}" data-act="research" ${ok ? '' : 'disabled style="opacity:.5"'}>研究（${G.fmt(e.cost)} 點${S.year < e.year ? `・${e.year}年後` : ''}）</button>`;
					}
					return `<div class="era ${cls}"><div class="n">${i + 1}</div><div style="flex:1"><b>${e.name}</b> <span class="mute">西元 ${e.year} 年・${e.desc}</span><div class="mute">解鎖：${unlocks || '—'}</div></div>${act}</div>`;
				}).join('');
		} else if (curPanel === 'stats') {
			const M = G.maps;
			const cov = {};
			let n = 0;
			for (const s of G.SVCS) cov[s] = 0;
			for (let i = 0; i < N * N; i++) if (S.kind[i] === K.R && S.lvl[i]) { n++; for (const s of G.SVCS) cov[s] += Math.min(1, M.cov[s][i] * 1.4); }
			const pct = v => n ? Math.round(v / n * 100) : 0;
			const pw = st.powerUse ? Math.min(100, st.powerSup / st.powerUse * 100) : 100, wt = st.waterUse ? Math.min(100, st.waterSup / st.waterUse * 100) : 100;
			h = head('城市統計') + `<div class="grid">
				<div class="card"><h3>人口</h3><div class="big">${G.fmt(st.pop)}</div></div>
				<div class="card"><h3>就業機會</h3><div class="big">${G.fmt(st.jobsC + st.jobsI)}</div><span class="mute">失業率 ${(st.unemp * 100).toFixed(1)}%</span></div>
				<div class="card"><h3>電力</h3><div><b>${G.fmt(st.powerSup)}</b> / ${G.fmt(st.powerUse)} MW</div><div class="bar"><i style="width:${pw}%;background:${pw >= 100 ? '#46c37b' : '#e5484d'}"></i></div>${S.priv.infPower ? '<span class="mute">無限電力中</span>' : ''}</div>
				<div class="card"><h3>用水</h3><div><b>${G.fmt(st.waterSup)}</b> / ${G.fmt(st.waterUse)}</div><div class="bar"><i style="width:${wt}%;background:${wt >= 100 ? '#38d0ff' : '#e5484d'}"></i></div></div>
				</div><h3 style="margin:14px 0 6px">公共服務覆蓋（住宅）</h3><div class="grid">${G.SVCS.map(s => `<div class="card"><span class="mute">${G.SVC_NAMES[s]}</span><div><b>${pct(cov[s])}%</b></div><div class="bar"><i style="width:${pct(cov[s])}%;background:#38d0ff"></i></div></div>`).join('')}</div>
				<h3 style="margin:14px 0 6px">人口歷史</h3>${histChart(S.hist)}`;
		} else if (curPanel === 'layers') {
			const L = [[null, '無'], ['pol', '污染'], ['land', '地價'], ['traffic', '交通'], ['power', '電力/用水'], ['happy', '幸福度'], ...G.SVCS.map(s => [s, G.SVC_NAMES[s] + '覆蓋'])];
			h = head('資料圖層') + `<div class="row">${L.map(([k, n]) => `<button class="btn ${G.view.overlay === k ? 'p' : ''}" data-layer="${k || ''}">${n}</button>`).join('')}</div><p class="mute">圖層會畫在地面上；再點「無」關閉。</p>`;
		} else if (curPanel === 'priv') {
			const tg = (k, n, d) => `<div class="tg"><div><b>${n}</b><div class="mute">${d}</div></div><button class="sw2${S.priv[k] ? ' on' : ''}" data-priv="${k}" aria-label="${n}"></button></div>`;
			h = head('市長特權・威力加強版') + `<div class="grid">
				<div class="card"><h3>增加金錢</h3><div class="row">${[[1e5, '+10萬'], [1e6, '+100萬'], [1e8, '+1億'], [1e12, '+1兆']].map(([v, n]) => `<button class="btn p" data-money="${v}">${n}</button>`).join('')}</div></div>
				<div class="card"><h3>科技點</h3><div class="row">${[[1000, '+1千'], [1e5, '+10萬'], [1e7, '+1千萬']].map(([v, n]) => `<button class="btn b" data-tech="${v}">${n}</button>`).join('')}<button class="btn b" data-act="nextEra">直接進入下一時代</button><button class="btn b" data-act="allEra">解鎖全部時代</button></div></div>
				<div class="card"><h3>人口</h3><div class="row">${[[1000, '+1千'], [10000, '+1萬'], [100000, '+10萬']].map(([v, n]) => `<button class="btn g" data-pop="${v}">${n}</button>`).join('')}</div><p class="mute">會讓現有分區立即長高；先劃好住宅區效果最好。</p></div>
				<div class="card"><h3>跳年份</h3><div class="row">${[1, 10, 100].map(v => `<button class="btn" data-year="${v}">+${v} 年</button>`).join('')}<button class="btn" data-year="to3000">跳到 3000 年</button></div></div>
				</div>${tg('infPower', '無限電力', '所有建築永遠有電')}${tg('infWater', '無限用水', '所有建築永遠有水')}${tg('free', '免費建造', '建造不花錢')}`;
		} else if (curPanel === 'saves') {
			const info = k => { const s = G.store.get(G.KEYS[k]); if (!s) return null; try { const o = JSON.parse(s); return { name: o.name, year: o.year, pop: o.stats && o.stats.pop }; } catch (e) { return null; } };
			const slot = (k, title) => {
				const i = info(k), act = G.slot === k;
				return `<div class="slot${act ? ' act' : ''}"><div style="flex:1;min-width:160px"><b>${title}</b>${act ? ' <span style="color:var(--acc)">・遊玩中</span>' : ''}<div class="mute">${i ? `${esc(i.name)}・${i.year}年・人口 ${G.fmt(i.pop || 0)}` : '尚無存檔'}</div></div>
				${act ? '' : `<button class="btn p" data-slot="${k}">${i ? '切換過去' : (k === 'demo' ? '載入示範城市' : '建立新城市')}</button>`}
				${i ? `<button class="btn r" data-del="${k}">刪除存檔</button>` : ''}</div>`;
			};
			h = head('城市與存檔') + slot('my', '我的城市') + slot('demo', '示範大城市（西元 2460 年・反物質時代）') +
				`<div class="row" style="margin-top:8px"><button class="btn b" data-act="loadDemo">一鍵載入全新示範城市</button><button class="btn" data-act="saveNow">立即存檔</button><button class="btn" data-act="rename">重新命名</button></div>
				<p class="mute">兩個城市分開存檔、互不影響，每 20 秒與離開頁面時自動保存。${G.storageOK ? '' : '<b style="color:#ff9a8a">此瀏覽器無法使用本機儲存，關閉後存檔會遺失。</b>'}</p>
				<div id="renameBox" style="display:none" class="row"><input id="renameIn" maxlength="20" style="flex:1;min-height:44px;font-size:16px;border-radius:10px;border:1px solid var(--line);background:#0e1822;color:var(--ink);padding:0 10px" value="${esc(S.name)}" aria-label="城市名稱"><button class="btn p" data-act="renameOk">確定</button></div>`;
		} else if (curPanel === 'settings') {
			const dm = G.view.dayMode;
			h = head('設定') + `<h3>晝夜</h3><div class="row">${[['cycle', '晝夜循環'], ['day', '永遠白天'], ['night', '永遠夜晚']].map(([k, n]) => `<button class="btn ${dm === k ? 'p' : ''}" data-day="${k}">${n}</button>`).join('')}</div>
				<h3>AI 市長速度</h3><div class="row">${G.AI_SPEEDS.map((s, i) => `<button class="btn ${S.ai.speed === i ? 'p' : ''}" data-aisp="${i}">${s.name}</button>`).join('')}</div>
				<div class="tg"><span>顯示小地圖</span><button class="sw2${G.prefs.mini ? ' on' : ''}" data-act="mini" aria-label="顯示小地圖"></button></div>
				<h3 style="margin-top:14px">操作說明</h3><p class="mute">・查看模式：單指拖曳移動、點建築看資訊。<br>・建造模式：單指拖曳就是建造，雙指拖曳移動、捏合縮放。<br>・電腦：滑鼠右鍵或中鍵拖曳移動，滾輪縮放；Esc 回到查看。<br>・建築需要道路（3 格內）、電力與用水才會成長。<br>・本城市沒有任何災害，請安心建設。</p>`;
		}
		sh.innerHTML = h;
		if (live) sh.scrollTop = scroll;
	}
	function histChart(hist) {
		if (hist.length < 2) return '<p class="mute">再玩幾年就會出現圖表。</p>';
		const w = 700, hh = 140, maxP = Math.max(1, ...hist.map(o => o.p));
		const pts = hist.map((o, i) => `${(i / (hist.length - 1) * w).toFixed(1)},${(hh - o.p / maxP * (hh - 10)).toFixed(1)}`).join(' ');
		return `<svg viewBox="0 0 ${w} ${hh + 20}" style="width:100%;height:auto"><polyline points="${pts}" fill="none" stroke="#ffb84a" stroke-width="3"/><text x="0" y="${hh + 16}" fill="#9fb2c2" font-size="13">${hist[0].y}</text><text x="${w}" y="${hh + 16}" fill="#9fb2c2" font-size="13" text-anchor="end">${hist[hist.length - 1].y}</text><text x="4" y="14" fill="#9fb2c2" font-size="13">${G.fmt(maxP)}</text></svg>`;
	}
	$('sheet').addEventListener('input', e => {
		const t = e.target;
		if (t.dataset.tax) { G.S.tax[t.dataset.tax] = +t.value; $('tx_' + t.dataset.tax).textContent = t.value + '%'; }
	});
	$('sheet').addEventListener('click', e => {
		const b = e.target.closest('button'); if (!b) return;
		const S = G.S, d = b.dataset;
		if (d.act === 'close') return G.closePanel();
		if (d.act === 'research') { if (G.tryResearch(S, false)) drawPanel(true); return; }
		if (d.act === 'autores') { S.autoResearch = !S.autoResearch; return drawPanel(true); }
		if (d.layer !== undefined) { G.view.overlay = d.layer || null; return drawPanel(true); }
		if (d.priv) { S.priv[d.priv] = !S.priv[d.priv]; G.toast((b.closest('.tg').querySelector('b').textContent) + (S.priv[d.priv] ? ' 已開啟' : ' 已關閉'), 'good'); G.simQuick(); return drawPanel(true); }
		if (d.money) { S.money += +d.money; G.toast('國庫 +$' + G.fmt(+d.money), 'good'); G.updateHUD(); return; }
		if (d.tech) { S.tech += +d.tech; G.toast('科技點 +' + G.fmt(+d.tech), 'good'); return; }
		if (d.pop) { const a = G.boostPop(S, +d.pop); G.toast(a > 0 ? `人口增加約 ${G.fmt(a)}` : '沒有可成長的分區，請先劃分住宅區', a > 0 ? 'good' : 'bad'); G.simQuick(); return; }
		if (d.year) {
			const add = d.year === 'to3000' ? Math.max(0, 3000 - S.year) : +d.year;
			S.year += add;
			for (let k = 0; k < Math.min(add, 50); k++) S.hist.push({ y: S.year - Math.min(add, 50) + k + 1, p: S.stats.pop, m: Math.round(S.money), h: Math.round(S.stats.happy) });
			G.toast(`時光飛逝：現在是西元 ${S.year} 年`, 'good'); G.updateHUD(); return;
		}
		if (d.act === 'nextEra') { if (S.era < G.ERAS.length - 1) { S.era++; S.year = Math.max(S.year, G.ERAS[S.era].year); G.onEra(S, false); } return; }
		if (d.act === 'allEra') { while (S.era < G.ERAS.length - 1) { S.era++; } S.year = Math.max(S.year, 3000); G.onEra(S, false); return; }
		if (d.slot) { G.switchSlot(d.slot); return G.closePanel(); }
		if (d.del) {
			const nm = d.del === 'demo' ? '示範城市' : '我的城市';
			G.confirm(`刪除「${nm}」存檔？`, '刪除後無法復原。' + (G.slot === d.del ? '這是你正在玩的城市，刪除後會重新開始。' : ''), '刪除', () => { G.deleteSlot(d.del); drawPanel(); });
			return;
		}
		if (d.act === 'loadDemo') {
			G.confirm('載入全新示範城市？', '會用一座全新的示範大城市取代目前的示範存檔。「我的城市」不受影響。', '載入', () => { G.loadFreshDemo(); G.closePanel(); });
			return;
		}
		if (d.act === 'saveNow') { G.save(true); return drawPanel(true); }
		if (d.act === 'rename') { $('renameBox').style.display = 'flex'; $('renameIn').focus(); return; }
		if (d.act === 'renameOk') { const v = $('renameIn').value.trim(); if (v) { S.name = v.slice(0, 20); G.updateHUD(); G.save(); } return drawPanel(true); }
		if (d.day) { G.view.dayMode = d.day; G.prefs.day = d.day; G.savePrefs(); return drawPanel(true); }
		if (d.aisp !== undefined) { S.ai.speed = +d.aisp; G.updateHUD(); return drawPanel(true); }
		if (d.act === 'mini') { G.prefs.mini = !G.prefs.mini; G.savePrefs(); $('mini').style.display = G.prefs.mini ? '' : 'none'; return drawPanel(true); }
	});

	G.onEra = function (S, auto) {
		const e = G.ERAS[S.era];
		G.toast(`科技突破！進入「${e.name}」— ${e.desc}`, 'era', 4500);
		G.renderItems();
		G.refreshPanel();
	};

	// ---------- 資訊視窗 ----------
	function showInfo(x, y) {
		const S = G.S, M = G.maps;
		if (!G.inb(x, y)) return hideInfo();
		const i = y * N + x, k = S.kind[i];
		let h = '';
		if (k === K.S) {
			const s = G.structAt(S, x, y), b = G.B[s.type];
			h = `<h3>${b.name}</h3><div class="mute">${b.desc || ''}</div>
				${b.pw ? `<div>發電：<b>${G.fmt(b.pw)} MW</b></div>` : ''}${b.wt ? `<div>供水：<b>${G.fmt(b.wt)}</b></div>` : ''}
				${b.svc ? `<div>${G.SVC_NAMES[b.svc]}範圍：<b>${b.r}</b> 格</div>` : ''}${b.tech ? `<div>科技點：<b>+${b.tech}</b>/月</div>` : ''}
				<div>維護費：$${G.fmt(b.up)}/月</div><div class="row" style="margin-top:6px"><button class="btn r" id="infoDel">拆除</button><button class="btn" id="infoX">關閉</button></div>`;
		} else if (k >= K.R && k <= K.I) {
			const l = S.lvl[i];
			const cap = Math.round(G.CAP[k][l] * G.eraMult(S.bera[i]));
			h = `<h3>${G.ZONE_NAMES[k]}・${l ? l + ' 級' : '空地'}</h3>
				${l ? `<div>${k === K.R ? '居民' : '職位'}：<b>${G.fmt(cap)}</b></div><div class="mute">建築風格：${G.ERAS[S.bera[i]].name}</div>` : '<div class="mute">等待開發（需要道路、電力、用水與需求）</div>'}
				<div>地價：<b>${Math.round(M.land[i])}</b>・污染：<b>${Math.round(M.pol[i])}</b></div>
				${k === K.R && l ? `<div>幸福度：<b>${Math.round(M.happy[i])}</b></div>` : ''}
				<div>道路：${M.access[i] ? '✓' : '✗ 太遠'}・電力用水：${M.powered[i] ? '✓' : '✗ 不足'}</div>
				<div class="row" style="margin-top:6px"><button class="btn" id="infoX">關閉</button></div>`;
		} else if (k === K.ROAD) {
			h = `<h3>${S.terr[i] === 1 ? '橋樑' : '道路'}</h3><div>交通量：<b>${Math.round(M.traffic[i])}%</b></div><div class="row" style="margin-top:6px"><button class="btn" id="infoX">關閉</button></div>`;
		} else return hideInfo();
		const box = $('info'); box.innerHTML = h; box.classList.add('open');
		const del = $('infoDel'); if (del) del.onclick = () => { G.bulldoze(S, x, y); hideInfo(); G.simQuick(); };
		$('infoX').onclick = hideInfo;
	}
	function hideInfo() { $('info').classList.remove('open'); }

	// ---------- 輸入 ----------
	const cv = $('game');
	const ptrs = new Map();
	let drag = null, pinch = null;
	function applyTool(x0, y0, x1, y1, commit) {
		const S = G.S, t = G.tool;
		const tiles = [];
		if (t.kind === 'road') {
			// L 形路徑
			const horizFirst = Math.abs(x1 - x0) >= Math.abs(y1 - y0);
			const path = [];
			let x = x0, y = y0;
			path.push([x, y]);
			const stepX = () => { while (x !== x1) { x += Math.sign(x1 - x); path.push([x, y]); } };
			const stepY = () => { while (y !== y1) { y += Math.sign(y1 - y); path.push([x, y]); } };
			if (horizFirst) { stepX(); stepY(); } else { stepY(); stepX(); }
			let cost = 0, fail = 0;
			for (const [px, py] of path) {
				if (!G.inb(px, py)) continue;
				const i = py * N + px;
				const ok = S.kind[i] !== K.S;
				if (ok && S.kind[i] !== K.ROAD) cost += S.terr[i] === 1 ? G.BRIDGE_COST : G.ROAD_COST;
				tiles.push([px, py, ok]);
				if (commit && ok) { const r = G.buildRoad(S, px, py); if (r === 'money') fail++; }
			}
			if (commit && fail) G.toast('資金不足，部分道路未完成', 'bad');
			return { tiles, cost };
		}
		const xa = Math.min(x0, x1), xb = Math.max(x0, x1), ya = Math.min(y0, y1), yb = Math.max(y0, y1);
		let cost = 0, fail = 0;
		for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) {
			if (!G.inb(x, y)) continue;
			const i = y * N + x;
			let ok;
			if (t.kind === 'zone') { ok = S.terr[i] !== 1 && S.kind[i] !== K.ROAD && S.kind[i] !== K.S; if (ok && S.kind[i] !== t.zone) cost += G.ZONE_COST; }
			else if (t.kind === 'dozer') { ok = S.kind[i] !== 0 || S.tree[i] > 0; if (ok) cost += G.DOZE_COST; }
			else if (t.kind === 'unzone') { ok = S.kind[i] >= K.R && S.kind[i] <= K.I; }
			tiles.push([x, y, ok]);
			if (commit && ok) {
				let r;
				if (t.kind === 'zone') r = G.zoneTile(S, x, y, t.zone);
				else if (t.kind === 'dozer') r = G.bulldoze(S, x, y);
				else if (t.kind === 'unzone') { S.kind[i] = 0; S.lvl[i] = 0; G.dirty = true; }
				if (r === 'money') fail++;
			}
		}
		if (commit && fail) G.toast('資金不足', 'bad');
		return { tiles, cost };
	}
	function structGhost(sx, sy) {
		const t = G.tool, b = G.B[t.type];
		const [tx, ty] = G.pickTile(sx, sy);
		const x = tx - Math.floor(b.w / 2), y = ty - Math.floor(b.h / 2);
		G.view.ghost = { struct: t.type, x, y, ok: G.canPlace(G.S, t.type, x, y) };
		return [x, y];
	}
	function pt(e) { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
	cv.addEventListener('pointerdown', e => {
		cv.setPointerCapture(e.pointerId);
		const p = pt(e);
		ptrs.set(e.pointerId, p);
		if (ptrs.size === 2) {
			// 取消建造，進入縮放
			drag = null; G.view.ghost = null;
			const [a, b] = [...ptrs.values()];
			pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: G.cam.z, mx: (a[0] + b[0]) / 2, my: (a[1] + b[1]) / 2 };
			return;
		}
		if (ptrs.size > 2) return;
		const pan = e.button === 1 || e.button === 2 || G.tool.kind === 'look';
		const [tx, ty] = G.pickTile(p[0], p[1]);
		drag = { pan, sx: p[0], sy: p[1], lx: p[0], ly: p[1], tx, ty, moved: false };
		if (!pan && G.tool.kind === 'struct') structGhost(p[0], p[1]);
		else if (!pan) G.view.ghost = applyTool(tx, ty, tx, ty, false);
	});
	cv.addEventListener('pointermove', e => {
		const p = pt(e);
		if (!ptrs.has(e.pointerId)) {
			// 滑鼠懸停預覽
			if (e.pointerType === 'mouse' && G.tool.kind === 'struct') structGhost(p[0], p[1]);
			return;
		}
		ptrs.set(e.pointerId, p);
		if (pinch && ptrs.size >= 2) {
			const [a, b] = [...ptrs.values()];
			const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
			const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
			const [wx, wy] = G.toWorld(pinch.mx, pinch.my);
			G.cam.z = G.clamp(pinch.z * d / pinch.d, 0.22, 3);
			// 保持捏合中心不動並跟隨平移
			const [sx2, sy2] = G.toScreen(wx, wy);
			G.cam.x += (sx2 - mx) / G.cam.z; G.cam.y += (sy2 - my) / G.cam.z;
			pinch.mx = mx; pinch.my = my;
			const [wx2, wy2] = G.toWorld(mx, my); void wx2; void wy2;
			G.clampCam();
			return;
		}
		if (!drag) return;
		if (Math.hypot(p[0] - drag.sx, p[1] - drag.sy) > 6) drag.moved = true;
		if (drag.pan) {
			G.cam.x -= (p[0] - drag.lx) / G.cam.z; G.cam.y -= (p[1] - drag.ly) / G.cam.z;
			drag.lx = p[0]; drag.ly = p[1];
			G.clampCam();
			return;
		}
		if (G.tool.kind === 'struct') { structGhost(p[0], p[1]); return; }
		const [tx, ty] = G.pickTile(p[0], p[1]);
		const r = applyTool(drag.tx, drag.ty, tx, ty, false);
		G.view.ghost = r;
		if (r.cost) hint(`預估花費 $${G.fmt(r.cost)}`);
	});
	const end = e => {
		const p = ptrs.get(e.pointerId);
		ptrs.delete(e.pointerId);
		if (pinch) { if (ptrs.size < 2) { pinch = null; drag = null; } return; }
		if (!drag || !p) return;
		const d = drag; drag = null;
		if (e.type === 'pointercancel') { G.view.ghost = null; return; }
		if (d.pan) {
			if (!d.moved && G.tool.kind === 'look') { const [tx, ty] = G.pickTile(p[0], p[1]); showInfo(tx, ty); }
			return;
		}
		if (G.tool.kind === 'struct') {
			const [x, y] = structGhost(p[0], p[1]);
			const r = G.placeStruct(G.S, G.tool.type, x, y);
			if (r === true) { G.toast(`已建造 ${G.B[G.tool.type].name}`, 'good', 1500); G.simQuick(); }
			else if (r === 'money') G.toast('資金不足', 'bad');
			else if (r === 'locked') G.toast('尚未解鎖', 'bad');
			else G.toast('這裡無法建造（需空地、不可在水上或高樓上）', 'bad');
			if (e.pointerType !== 'mouse') G.view.ghost = null;
			return;
		}
		const [tx, ty] = G.pickTile(p[0], p[1]);
		applyTool(d.tx, d.ty, tx, ty, true);
		G.view.ghost = null;
		G.simQuick();
	};
	cv.addEventListener('pointerup', end);
	cv.addEventListener('pointercancel', end);
	cv.addEventListener('contextmenu', e => e.preventDefault());
	cv.addEventListener('wheel', e => {
		e.preventDefault();
		const p = pt(e);
		const [wx, wy] = G.toWorld(p[0], p[1]);
		G.cam.z = G.clamp(G.cam.z * Math.exp(-e.deltaY * 0.0015), 0.22, 3);
		const [sx, sy] = G.toScreen(wx, wy);
		G.cam.x += (sx - p[0]) / G.cam.z; G.cam.y += (sy - p[1]) / G.cam.z;
		G.clampCam();
	}, { passive: false });
	window.addEventListener('keydown', e => {
		if (e.target.tagName === 'INPUT') return;
		if (e.key === 'Escape') { G.view.ghost = null; selectCat('look'); G.closePanel(); hideInfo(); }
		else if (e.key === ' ') { e.preventDefault(); G.setSpeed(G.speed ? 0 : 1); }
		else if (['1', '2', '3', '4', '5'].includes(e.key)) G.setSpeed([0, 1, 3, 5, 10][+e.key - 1]);
	});
	// 小地圖
	const mini = $('mini');
	const miniGo = e => { const r = mini.getBoundingClientRect(); const [u, v] = G.minimapToTile(e.clientX - r.left, e.clientY - r.top, r.width, r.height); G.centerOn(G.clamp(u, 0, N - 1), G.clamp(v, 0, N - 1)); };
	mini.addEventListener('pointerdown', e => { mini.setPointerCapture(e.pointerId); miniGo(e); });
	mini.addEventListener('pointermove', e => { if (e.buttons) miniGo(e); });

	G.selectCat = selectCat;
	G.resetUI = function () { selectCat('look'); hideInfo(); G.view.ghost = null; for (const k in thumbs) delete thumbs[k]; G.renderItems(); };
})();
