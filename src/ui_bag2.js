// 공구상자 창 그리기와 저장 자리 셋. ui_bag.js 다음에 부른다.
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, T = RW.TILE || 32, CELL = 4, Bag = RW.BagView, Fog = RW.Fog;
  const isItem = id => !['map', 'todo'].includes(id);
  Object.assign(Bag, {
    paint(b, w, kit) {
      const { el, esc, K, frame } = kit, m = w.menu, G = w.G, S = RW.State, tab = this.id(); this.fix(m); b.innerHTML = '';
      b.append(el('div', 'top', `<h2 style="margin:0">공구상자</h2><span>생명력 ${G.hp}/${G.maxHp}</span><span>공격 ${S.atk(G)}</span><span>방어 ${S.def(G)}</span><span>비트 ${G.bits}</span>`));
      const bar = el('div', 'tabs'), was = this.tab; this.TABS.forEach(([id, name], i) => { this.tab = i; const n = isItem(id) ? this.rows(m).length : 1, t = el('span', (i === was ? 'on' : '') + (n ? '' : ' no'), name); t.onclick = () => { this.go(m, i); this.dirty = Math.random(); }; bar.append(t); }); this.tab = was; b.append(bar);
      const cols = el('div', 'cols'); b.append(cols); let act = ''; if (tab === 'map') this.map(cols, w, kit); else if (tab === 'todo') this.todo(cols, w, kit); else act = this.items(cols, w, kit);
      b.append(el('div', 'foot', `<span class="note">${esc(m.note || '').replace(/\n/g, ' ')}</span><span>${K('A', 'D')}탭 &nbsp;${act ? K('E') + act + ' &nbsp;' : ''}${K('F')}저장 &nbsp;${K('Esc')}닫기</span>`)); frame(b, 'frame'); for (const e of b.querySelectorAll('.list,.det')) if (e.scrollHeight > e.clientHeight + 1 && !act) { this.nudge = U.clamp(this.nudge || 0, 0, e.scrollHeight - e.clientHeight); e.scrollTop = this.nudge; }
    },
    items(cols, w, { el, esc, itemIcon, app }) {
      const m = w.menu, G = w.G, S = RW.State, L = this.rows(m), li = el('div', 'list'), de = el('div', 'det'), N = 7, at = L.findIndex(q => q.i === m.sel), from = U.clamp(at - 3, 0, Math.max(0, L.length - N)); cols.append(li, de);
      if (!L.length) { li.append(el('div', 'none', '비어 있다.')); return ''; }
      L.slice(from, from + N).forEach(q => { const i = RW.ITEMS[q.r.id] || {}, worn = G.weapon === q.r.id || G.armor === q.r.id, r = el('div', 'row' + (q.i === m.sel ? ' on' : '')); r.append(itemIcon(q.r.id) || el('i', 'ic'), el('span', '', esc(i.name || q.r.id)), el('span', 'n', worn ? '쓰는 중' : q.r.n > 1 ? '×' + q.r.n : '')); r.onclick = () => { if (m.sel === q.i) app.input.push('act'); else { m.sel = q.i; m.note = ''; } }; li.append(r); });
      const r = L[Math.max(0, at)].r, i = RW.ITEMS[r.id] || {}, st = [], to = i.upgradeTo && RW.ITEMS[i.upgradeTo], c = this.compare(G, r.id), WK = RW.Battle && RW.Battle.WORK, wk = WK && (WK[r.id] || (i.special === 'repair' ? WK.wrench : null));
      if (i.atk) st.push(`공격 ${i.atk}${i.hits > 1 ? ` · ${i.hits}번` : ''}`); if (i.def) st.push('방어 ' + i.def); if (i.kind === 'heal') st.push('회복 ' + (i.display || (Array.isArray(i.heal) ? i.heal.join('~') : S.healAmount(G, r.id, () => 0)))); if (i.sell) st.push(`팔면 ${i.sell} 비트`);
      de.innerHTML = `<b>${esc(i.name || r.id)}</b><div class="st">${st.map(esc).join(' · ')}</div>` + (c ? `<div class="cmp">${c.label} ${c.now} → <span class="${c.d > 0 ? 'good' : c.d < 0 ? 'bad' : ''}">${c.to}</span></div>` : '') + (i.kind === 'weapon' && wk ? `<div class="wk">고칠 때: ${esc(wk[1])}</div>` : '') + esc(i.desc || '') + (to ? `<div class="up">손보기: ${Object.entries(i.need || {}).map(([p, n]) => `${esc((RW.ITEMS[p] || {}).name || p)} ${S.count(G, p)}/${n}`).join(', ')}</div>` : '');
      if (r.id === 'midair_photo') return '사진 보기';
      const worn = G.weapon === r.id || G.armor === r.id; return { weapon: worn ? '' : '바꿔 들기', armor: worn ? '' : '입기', heal: '먹기' }[i.kind] || '';
    },
    map(cols, w, { el, esc }) {
      const m = w.map, G = w.G, [a] = Fog.size(m), fog = Fog.get(G, m), P = 4, box = el('div', 'mapbox'), side = el('div', 'det'), k = Math.min(300 / m.w, 198 / m.h), W = Math.round(m.w * k), H = Math.round(m.h * k); cols.append(box, side);
      const c = el('canvas'); c.width = m.w * P; c.height = m.h * P; c.style.width = W + 'px'; c.style.height = H + 'px'; const x = c.getContext('2d'); x.fillStyle = '#120c1c'; x.fillRect(0, 0, c.width, c.height); const seen = (i, j) => fog[Math.floor(j / CELL) * a + Math.floor(i / CELL)] === '1';
      for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) if (seen(i, j)) { const n = j * m.w + i; x.fillStyle = this.colorOf(m.ground[n]); x.fillRect(i * P, j * P, P, P); const lv = m.lvl && m.lvl[n]; if (lv) { x.fillStyle = `rgba(255,250,210,${lv * .1})`; x.fillRect(i * P, j * P, P, P); } }
      for (const p of m.props) { if (p.wall || !p.d || p.d.rect[2] < 80 || !p.d.solid || !seen(Math.floor(p.x / T), Math.floor(p.y / T))) continue; const s = p.d.solid.map(v => v / T * P), X = p.x / T * P + s[0], Y = p.y / T * P + s[1]; x.fillStyle = '#4a2f2a'; x.fillRect(X - 1, Y - 1, s[2] + 2, s[3] + 2); x.fillStyle = '#d98c5a'; x.fillRect(X, Y, s[2], s[3]); }
      const wrap = el('div', 'pins'), pin = (px, py, cls, t) => { const e = el('span', 'pin ' + cls, t ? esc(t) : ''); e.style.left = U.clamp(px / T * k, 3, W - 3) + 'px'; e.style.top = U.clamp(py / T * k, 3, H - 3) + 'px'; wrap.append(e); }; wrap.style.width = W + 'px'; wrap.style.height = H + 'px'; box.append(c, wrap);
      for (const q of m.exits) { const px = q.x + q.w / 2, py = q.y + q.h / 2; if (!seen(Math.floor(U.clamp(px / T, 0, m.w - 1)), Math.floor(U.clamp(py / T, 0, m.h - 1)))) continue; const nm = G.flags['seen_' + q.to] && RW.MAPS[q.to] ? RW.MAPS[q.to].name : '?'; pin(px, py, 'ex'); pin(px, py, 'lb', nm); } pin(w.player.x, w.player.y, 'me');
      const been = Object.keys(RW.MAPS).filter(id => G.flags['seen_' + id] && !id.startsWith('t_')); side.innerHTML = `<b>${esc(m.name)}</b><div class="st">둘러본 정도 ${Math.round(Fog.ratio(G, m) * 100)}%</div><div class="been">${been.map(id => `<span class="${id === m.id ? 'here' : ''}">${esc(RW.MAPS[id].name)}</span>`).join('')}</div>`;
    },
    todo(cols, w, { el, esc }) {
      const G = w.G, li = el('div', 'list todo'), de = el('div', 'det'), goal = RW.Objective ? RW.Objective(G) : '', L = this.NOTES.filter(n => n.at(G)); cols.append(li, de);
      li.innerHTML = `<div class="main">${esc(goal)}</div>` + L.sort((p, q) => !!p.done(G) - !!q.done(G)).map(n => `<div class="${n.done(G) ? 'fin' : ''}">${esc(n.text(G))}</div>`).join('');
      const B = this.ledger(G); de.innerHTML = '<b>수리 장부</b>' + (B.length ? `<div class="led">${B.map(q => `<span class="${q.ok ? 'good' : 'bad'}">${esc(q.name)}<i>${q.ok ? '고침' : '부숨'}</i></span>`).join('')}</div>` : '아직 적은 것이 없다.');
    },
  });
  // ---- 저장 자리 셋. World와 RW.Save는 자리 하나만 아는 저장소를 받는다 ----
  const MARK = 'robotworld-ext-slot';
  RW.Slots = {
    N: 3, key: n => n === 1 ? RW.Save.KEY : RW.Save.KEY + '.' + n,
    at(store, n) { return { getItem: k => store.getItem(k === RW.Save.KEY ? this.key(n) : k), setItem: (k, v) => { store.setItem(k === RW.Save.KEY ? this.key(n) : k, v); store.setItem(MARK, String(n)); } }; },
    list(store) { const a = []; for (let n = 1; n <= this.N; n++) a.push({ n, game: RW.Save.load(this.at(store, n)).game }); return a; },
    last(store) { const n = +store.getItem(MARK) || 1, L = this.list(store); return (L[n - 1] && L[n - 1].game && L[n - 1]) || L.find(q => q.game) || null; },
    // 새 게임을 해도 남는 기록은 세 자리의 것을 합친다
    record(store) { const o = {}; for (let n = 1; n <= this.N; n++) for (const [k, v] of Object.entries(RW.Save.load(this.at(store, n)).record)) o[k] = Array.isArray(v) ? [...new Set([...(o[k] || []), ...v])] : typeof v === 'number' ? Math.max(o[k] || 0, v) : o[k] || v; return o; },
    label(q) { const G = q.game; return G ? `${RW.MAPS[G.map] ? RW.MAPS[G.map].name : ''} · ${Math.floor(G.time / 60)}분` : '비어 있음'; },
  };
})(globalThis);
