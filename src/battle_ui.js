// 전투의 글과 창: 공구상자 메뉴, 부위 살피기와 겨누기, 세기 맞추기, 생명력, 고치기 안내. w.battle을 읽기만 한다.
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, T = RW.BVKit, el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; }, esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])), show = (e, on) => e.classList.toggle('hide', !on), K = k => { const n = RW.keyName(k); return n && `<kbd>${n}</kbd>`; }, PER = 6;
  class BattleUI {
    constructor(root) {
      if (!document.getElementById('bt-css')) { const s = el('style'); s.id = 'bt-css'; s.textContent = T.CSS; document.head.append(s); } const r = this.r = el('div', 'hide'), dlg = root.querySelector('#dlg'); r.id = 'bt'; this.k = {}; this.c = {}; if (dlg) root.insertBefore(r, dlg); else root.append(r);
      const add = (n, c, h) => { const e = el('div', c, h); r.append(e); this.k[n] = e; }; add('foe', 'foe', '<div class="n"></div><div class="bar"><b></b><i></i></div><div class="kn"></div><div class="c"></div>'); add('me', 'me', '<span>아론</span><div class="bar"><b></b><i></i></div><span class="v"></span><span class="c"></span>'); add('charge', 'charge hide', '<i></i>'); add('nm', 'nm'); add('ln', 'ln hide'); add('tag', 'tag hide'); add('aim', 'aim hide', '<canvas width="330" height="34"></canvas><div></div>'); add('rp', 'rp hide'); add('hp', 'hp hide'); add('bx', 'bx', '<div class="tray"></div><span class="ar l">◀</span><span class="ar r">▶</span><div class="ds"></div>');
    }
    once(k, v, f) { if (this.c[k] !== v) { this.c[k] = v; f(); } }
    hide() { this.on = null; show(this.r, false); this.c = {}; this.k.bx.classList.remove('up'); this.k.nm.classList.remove('on'); }
    update(w) {
      const B = w && w.mode === 'battle' && w.battle, V = RW.BattleView, k = this.k; if (!B) { if (this.on) this.hide(); return; } if (this.on !== B) { this.hide(); this.on = B; } show(this.r, true);
      const f = B.foe, ph = B.phase, G = w.G, talk = !!w.dialogue, quiet = talk || /intro|outro|repair|break|down/.test(ph), wide = (e, r) => { for (const q of e.querySelectorAll('.bar>*')) q.style.width = U.clamp(r, 0, 1) * 100 + '%'; }; k.me.style.opacity = quiet ? 0 : 1; k.foe.style.opacity = quiet || ph === 'enemy' ? 0 : 1;
      const name = f.name || (RW.ROBOTS[f.id] || {}).name || f.id; if (ph === 'intro' && B.t > (B.short ? .34 : .56)) this.once('nm', 1, () => { k.nm.textContent = name; k.nm.classList.add('on'); });
      this.once('hp', G.hp + '/' + G.maxHp, () => { wide(k.me, G.hp / G.maxHp); k.me.querySelector('.v').textContent = `${Math.max(0, G.hp)}/${G.maxHp}`; }); this.once('stt', [B.cover, B.shield].join(), () => { k.me.querySelector('.c').textContent = [B.cover > 0 && '몸을 숨김', B.shield > 0 && '어시드가 막음'].filter(Boolean).join(' · '); });
      this.once('foeState', B.slow > 0, () => { k.foe.querySelector('.c').textContent = B.slow > 0 ? '느려짐' : ''; });
      const parts = (B.parts || []).filter(p => !p.gone); this.once('foe', [name, f.hp, f.hpMax].join(), () => { k.foe.querySelector('.n').textContent = name; wide(k.foe, f.hp / f.hpMax); }); this.once('kn', parts.map(p => p.id + p.known + p.open).join(), () => { k.foe.querySelector('.kn').innerHTML = parts.map(p => `<u class="${p.open ? 'o' : p.known ? p.fault ? 'f' : 'k' : ''}"></u>`).join(''); });
      this.charge(B, !quiet);
      this.box(w, B, ph === 'menu' && !talk); this.line(B, ph, talk); this.tag(B, V, ph, talk); this.aim(B, ph); this.repair(B, ph);
      const h = ph === 'enemy' && B.foe.id === 'dinosor' && B.watch != null ? '움직이지 않으면 다가온다' : ph === 'enemy' && B.turn === 1 && !B.line ? K('W') + K('A') + K('S') + K('D') + '움직이기 &nbsp; ' + K('Space') + '뛰기 &nbsp; ' + K('K') + '막기' : ''; this.once('hint', h, () => { k.hp.innerHTML = h && `<span>${h}</span>`; show(k.hp, !!h); });
    }
    charge(B, active) {
      const bar = this.k.charge;
      const value = B.foe.id === 'bioment' && B.skill && active ? Math.round(B.energy * 100) : null;
      this.once('charge', value, () => {
        show(bar, value !== null);
        if (value === null) return;
        bar.setAttribute('role', 'progressbar');
        bar.setAttribute('aria-label', '바이오먼트의 바이오 에너지');
        bar.setAttribute('aria-valuenow', value);
        bar.classList.toggle('full', value === 100);
        bar.firstElementChild.style.width = value + '%';
      });
    }
    // 한 줄짜리 공구상자. 고른 칸의 이름과 설명만 아래 한 줄에 보인다. 여섯 칸이 넘으면 옆으로 넘긴다
    box(w, B, on) {
      const b = this.k.bx, m = B.menu; on = on && !!m; this.once('bx', on, () => b.classList.toggle('up', on)); if (!on) return; const from = Math.floor(m.cursor / PER) * PER, L = m.items.slice(from, from + PER), at = m.path[m.path.length - 1];
      this.once('items', JSON.stringify([m.path, from, this.late | 0, L.map(i => [i.id, i.label, i.disabled, i.known, i.n])]), () => {
        const t = b.querySelector('.tray'); t.innerHTML = ''; L.forEach((i, j) => { const c = el('div', 'cell' + (i.disabled ? ' off' : '')), p = i.id === 'talk' ? (() => { const x = RW.Pixel.canvas(40, 32), c2 = x.canvas; x.fillStyle = '#1d1020'; x.fillRect(4, 3, 32, 20); x.fillRect(10, 22, 8, 7); x.fillStyle = '#fff3cf'; x.fillRect(6, 5, 28, 16); x.fillRect(12, 20, 4, 6); x.fillStyle = '#b4532a'; for (const k of [11, 18, 25]) x.fillRect(k, 11, 4, 4); return c2; })() : T.pic(i.icon || i.id), q = at === 'look' && i.known && B.parts.find(z => z.id === i.id); if (p.dataset.late) setTimeout(() => { this.late = (this.late | 0) + 1; }, 200); c.append(p); if (i.n > 1) c.append(el('span', 'n', '×' + i.n)); if (q) c.append(el('span', 'dot' + (q.fault ? ' f' : ''))); c.onclick = () => { if (m.cursor === from + j) RW.app.input.push('act'); else m.cursor = from + j; }; t.append(c); });
        show(b.querySelector('.ar.l'), from > 0); show(b.querySelector('.ar.r'), from + PER < m.items.length); this.c.cur = null;
      });
      this.once('cur', m.cursor + '|' + (m.items[m.cursor] || {}).desc, () => { const i = m.items[m.cursor] || {}; [...b.querySelectorAll('.cell')].forEach((c, j) => c.classList.toggle('on', from + j === m.cursor)); b.querySelector('.ds').innerHTML = `<b>${esc(i.label || '')}</b>${esc(i.desc || '')}`; });
    }
    line(B, ph, talk) { const l = !talk && ph !== 'intro' && B.line, e = this.k.ln; this.once('ln', l ? l.who + '|' + l.text : '', () => { show(e, !!l); if (l) e.innerHTML = (l.who ? `<b>${esc(l.who)}</b>` : '') + esc(l.text) + '<span class="nx">▼</span>'; }); if (l) { show(e.querySelector('.nx'), ph === 'act' && l.t === undefined || ph === 'outro'); } }
    tag(B, V, ph, talk) { const e = this.k.tag, id = V.picking && !talk && V.sel, p = id && B.parts.find(q => q.id === id), q = p && V.foeR && V.markAt && V.markAt[id]; show(e, !!q); if (!q) return; const nm = p.known ? p.name : p.vague || p.name, sub = ph === 'aim' ? p.open ? '드러나 있다' : p.known ? p.fault ? '여기가 고장이다' : '' : '아직 모르는 곳' : ''; this.once('tag', nm + sub, () => { e.innerHTML = esc(nm) + (sub ? `<small>${sub}</small>` : ''); }); e.style.left = U.clamp(q.x, 70, 570) + 'px'; e.style.top = Math.max(62, q.y - 20) + 'px'; }
    aim(B, ph) {
      const a = ph === 'aim' && B.aim, e = this.k.aim; show(e, !!a); if (!a) return; const pw = a.stage !== 'part', c = e.querySelector('canvas'); show(c, pw); this.once('aimt', a.stage + a.verb, () => { e.lastChild.innerHTML = pw ? K('E') + '가운데에서 멈추면 가장 세다' : K('A') + K('D') + '부위 고르기 &nbsp; ' + K('E') + (a.verb === 'hit' ? '여기를 두드린다' : '여기에 댄다') + ' &nbsp; ' + K('Esc') + '뒤로'; }); if (!pw) return;
      const x = RW.Pixel.own(c), W = 330, R = (q, y, w, h, f) => { x.fillStyle = f; x.fillRect(Math.round(q), y, Math.round(w), h); }, s = a.sweet === undefined ? .5 : a.sweet, z = a.zone || .24, at = v => 10 + v * (W - 20), Z = (k, y, h, f) => R(at(s - z * k), y, z * k * 2 * (W - 20), h, f); x.clearRect(0, 0, W, 34); R(4, 9, W - 8, 18, '#1d1020'); R(6, 11, W - 12, 14, '#4c4552'); R(6, 11, W - 12, 3, '#6a6480'); Z(1.4, 11, 14, '#a8702c'); Z(.5, 11, 14, '#ffd98a'); Z(.5, 11, 3, '#fff6d8'); for (let i = 0; i <= 20; i++) R(at(i / 20), 21, 1, 4, '#1d1020'); const p = at(U.clamp(a.meter, 0, 1)); R(p - 4, 3, 9, 28, '#1d1020'); R(p - 2, 5, 5, 24, '#e2ebf2'); R(p - 2, 5, 2, 24, '#fff');
    }
    repair(B, ph) {
      const r = ph === 'repair' && B.repair, e = this.k.rp; show(e, !!r); if (!r) return; const n = r.need, ar = { up: '↑', down: '↓', left: '←', right: '→' }, hit = (k, t) => `<kbd class="hit">${k}</kbd>${t}`; let ky;
      if (n.kind === 'turn') { const ring = n.dir === 'left' ? ['up', 'left', 'down', 'right'] : ['up', 'right', 'down', 'left'], nx = r.at === null || r.at === undefined ? 0 : (r.at + 1) % 4; ky = ring.map((d, i) => i === nx ? hit(ar[d], '') : K(ar[d])).join('') + '차례로 돌린다'; } else ky = n.kind === 'push' ? hit(ar[n.dir] || '↑', '누르고 있기') + (RW.LITE ? ' · ' + K('E') + '를 길게 눌러도 된다' : '') : n.kind === 'pull' ? (hit(ar[n.dir] || '↓', '거듭 당기기') + ' · ' + K('E') + '를 길게 눌러도 된다') : n.kind === 'hold' ? hit('E', '누르고 있기') : hit('E', '빈 곳에 왔을 때');
      this.once('rp', r.step + r.text + ky, () => { e.innerHTML = `<div class="st">${Array.from({ length: r.steps }, (_, i) => `<u><i style="width:${i < r.step ? 100 : 0}%"></i></u>`).join('')}</div>${esc(r.text)}<div class="ky">${ky}</div>`; }); const u = e.querySelectorAll('.st i')[r.step]; if (u) u.style.width = (n.kind === 'time' ? 0 : U.clamp(r.prog, 0, 1)) * 100 + '%';
    }
  }
  RW.BattleUI = BattleUI;
})(globalThis);
