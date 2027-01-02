// 화면 위의 글과 창: 제목, 프롤로그, 대화, 공구상자, 전투 표시. World를 읽기만 하고 입력은 World나 자기 창에만 쓴다.
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U;
  // ---- 계산 ----
  let names = null; const EXTRA = { '아론': 'aaron', '어시드': 'acid', '그리디': 'greedy', '아버지': null, '메디카': 'medica' };
  class Menu { // off인 항목은 건너뛴다
    constructor(items, i = 0) { this.items = items; this.i = i; if (items.length && items[this.i].off) this.move(1); }
    get cur() { return this.items[this.i]; }
    move(d) { const n = this.items.length; if (this.items.every(q => q.off)) return; do this.i = (this.i + d + n) % n; while (this.items[this.i].off); }
  }
  const L = RW.UI2 = {
    Menu,
    typed(text, t) { const n = Math.min(text.length, Math.floor(t * 46 + 1e-6)); return [text.slice(0, n), text.slice(n)]; },
    portrait(who, scene) {
      if (scene === 'village_arrive_neighbors' && who === '주민 로봇') return 'villager_a';
      if (!who || scene === 's1_prices_end' && who === '그리디') return null; if (who === '주민' && RW.PORTRAITS[String(scene).replace(/\d$/, '')]) return String(scene).replace(/\d$/, ''); if (who in EXTRA) return EXTRA[who];
      if (!names) { names = {}; for (const [id, r] of Object.entries(RW.ROBOTS)) if (r.name && RW.PORTRAITS[id] && !names[r.name]) names[r.name] = id; } return names[who] || null;
    },
    hearts(hp, max) { const n = Math.ceil(max / 4), a = []; for (let i = 0; i < n; i++) a.push(U.clamp(Math.ceil(hp) - i * 4, 0, 4)); return a; },
    // 맵이 화면보다 작으면 위아래에 검은 띠가 생긴다. 대화창이 띠에 걸치지 않도록 띠 높이만큼 안으로 들인다(4px 격자)
    band(w) { if (w.mode === 'battle' || !w.map || !w.map.h) return 0; const b = (RW.VIEW_H - w.map.h * RW.TILE * Math.max(1, w.cam.zoom || 1)) / 2; return b > 0 ? Math.min(40, Math.ceil(b / 4) * 4) : 0; },
    // 흙 그리디: 팔 → 조각 → 머리. 다른 보스는 생명력 비율
    bossRatio(e) { const m = e.mem || {}; if (e.id === 'greedy_earth') return m.stage === 1 ? (2 + m.armHp / 9) / 3 : m.stage === 2 ? (1 + (3 - m.parts) / 3) / 3 : m.stage === 3 ? m.head / 9 : 0; return typeof e.bossRatio === 'function' ? e.bossRatio(e) : e.hp / e.maxHp; },
  };

  // ---- 화면 조각 ----
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
  const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const show = (e, on) => e.classList.toggle('hide', !on);
  const bg = (e, src, x, y, w, h) => { e.style.width = w + 'px'; e.style.height = h + 'px'; const i = RW.Img.get(src); if (i && e.append) { const q = RW.Pixel.canvas(w, h); q.drawImage(i, x, y, w, h, 0, 0, w, h); e.append(q.canvas); return; } e.style.backgroundImage = `url("${src}")`; e.style.backgroundPosition = `${-x}px ${-y}px`; };
  const uiIcon = n => { const r = RW.UI.icons[n], e = el('i', 'ic'); if (r) bg(e, RW.UI.src, ...r); return e; };
  const itemIcon = id => { const e = el('i', 'ic'), d = RW.PROPS['item_' + id]; if (d) bg(e, d.src, ...d.rect); else if (RW.PORTRAITS[id]) { e.style.backgroundImage = `url("${RW.PORTRAITS[id].src}")`; e.style.backgroundSize = '24px 24px'; } else return null; return e; };
  // 화면 전체 그림
  function cover(e, src, fitHeight) { let c = e.querySelector(':scope>.cv'); if (!c) { c = el('canvas', 'cv'); e.prepend(c); } c.dataset.want = src || ''; if (c.dataset.s === src) return; const i = src && RW.Img.get(src); if (src && !i) setTimeout(() => { if (c.dataset.want === src) cover(e, src, fitHeight); }, 150); const S = 1, q = RW.Pixel.own(c); c.dataset.s = i ? src : ''; c.width = RW.VIEW_W * S; c.height = RW.VIEW_H * S; if (!i) return;
    if (!fitHeight) { q.drawImage(RW.Pixel.fit(i, 0, 0, i.width, i.height, c.width, c.height, src), 0, 0); return; }
    const scale = Math.min(c.width / i.width, fitHeight * S / i.height);
    const width = Math.round(i.width * scale), height = Math.round(i.height * scale);
    q.drawImage(RW.Pixel.fit(i, 0, 0, i.width, i.height, width, height, src), Math.floor((c.width - width) / 2), Math.floor((fitHeight * S - height) / 2));
  }
  // 9분할 창. 1px 그림을 그대로 늘리지 않고 필요한 크기로 이어 그린다
  function frame(box, name) {
    let c = box.querySelector(':scope>.fr'); if (!c) { c = el('canvas', 'fr'); box.prepend(c); } c.refit = () => frame(box, name); const w = box.offsetWidth, h = box.offsetHeight, i = RW.Img.get(RW.UI.src), r = RW.UI.icons[name]; if (!w || !i || (c.width === w && c.height === h && c.dataset.n === name)) return;
    c.width = w; c.height = h; c.dataset.n = name; const x = RW.Pixel.own(c), k = 12, s = 24, [X, Y] = r; const D = (sx, sy, sw, sh, dx, dy, dw, dh) => { for (let v = 0; v < dh; v += sh) for (let u = 0; u < dw; u += sw) { const a = Math.min(sw, dw - u), b = Math.min(sh, dh - v); x.drawImage(i, X + sx, Y + sy, a, b, dx + u, dy + v, a, b); } };
    D(k, k, s, s, k, k, w - 2 * k, h - 2 * k); D(k, 0, s, k, k, 0, w - 2 * k, k); D(k, 36, s, k, k, h - k, w - 2 * k, k); D(0, k, k, s, 0, k, k, h - 2 * k); D(36, k, k, s, w - k, k, k, h - 2 * k);
    D(0, 0, k, k, 0, 0, k, k); D(36, 0, k, k, w - k, 0, k, k); D(0, 36, k, k, 0, h - k, k, k); D(36, 36, k, k, w - k, h - k, k, k);
  }
  const K = (...k) => k.map(q => RW.keyName(q)).filter(Boolean).map(q => `<kbd>${q}</kbd>`).join('');
  const PADS = [['왼쪽 스틱', '밀어서 이동. 왼쪽 아무 데나 대고 밀어도 된다'], ['행동', '살펴보기, 말하기. 길게 눌러 고치기'], ['뛰기', '점프'], ['치기', '두드리기'], ['막기', '막기. 맞기 직전에 누르면 쳐낸다'], ['도구', '손에 든 도구 쓰기'], ['바꿈', '도구 바꾸기'], ['먹기', '먹고 회복'], ['느리게', '시간 늦추기 (어시드와 함께일 때)'], ['가방', '공구상자. 고른 줄을 한 번 더 누르면 쓴다'], ['메뉴', '저장, 설정, 의견 보내기'], ['이야기 중', '화면 아무 데나 누르면 다음']];
  const CONTROLS = [['WASD / 방향키', '이동'], ['J', '두드리기'], ['K', '막기. 맞기 직전에 누르면 쳐낸다'], ['Space', '점프'], ['E / Enter', '살펴보기, 말하기. 길게 눌러 고치기'], ['H', '먹고 회복'], ['Q', '시간 늦추기 (어시드와 함께일 때)'], ['L / R', '도구 쓰기 / 바꾸기'], ['Tab / I', '공구상자'], ['F', '저장'], ['Esc', '닫기, 대화 건너뛰기, 잠깐 멈춤'], ['M', '소리 끄기']];
  const PRO = ['prologue_planet', 'prologue_workshop', 'prologue_factory', 'prologue_factory', 'prologue_revolt', 'prologue_revolt', 'opening_cutscene', 'opening_cutscene', 'opening_cutscene', 'opening_cutscene', null, null];

  RW.UIKit = { el, esc, K, itemIcon, uiIcon, frame };
  class GameUI {
    constructor(root, app) {
      this.root = root; this.app = app; this.k = {}; root.innerHTML = '';
      const add = (id, cls, html) => { const e = el('div', cls, html); e.id = id; root.append(e); return this.k[id] = e; };
      add('lowhp', 'hide'); add('hud', 'fadeout', '<div class="hs"></div><div class="sub"></div>'); add('boss', 'hide', '<div class="nm"></div><div class="g"><canvas width="260" height="12"></canvas></div>'); add('place', 'fadeout'); add('hint', 'hide'); add('dead', 'hide', '쓰러졌다');
      add('dlg', 'box hide', '<div class="pt"></div><div class="who"></div><div class="tx"><span></span><span class="rest"></span></div>'); this.k.dlg.append(el('i', 'nx'));
      add('cho', 'box hide'); add('bag', 'box hide'); this.k.bag.onwheel = ev => { app.input.push(ev.deltaY > 0 ? 'down' : 'up'); }; add('toasts', ''); add('title', 'cover hide'); add('pro', 'cover hide', '<div class="im a"></div><div class="im b"></div><div class="dark"></div><div class="tx"></div><div class="sk">' + K('E') + '다음 &nbsp; ' + K('Esc') + '건너뛰기</div>'); add('shade', 'shade hide'); add('win', 'box win hide'); add('load', '', '<div>불러오는 중<div class="bar"><i></i></div><div class="er"></div></div>');
      this.battle = RW.BattleUI ? new RW.BattleUI(root) : null; this.modal = null; this.hudT = 0; this.placeT = 0; this.cache = {}; this.travelled = 0;
    }
    mobileReader(active, top) {
      if (!active && !this.reader) return;
      if (!this.reader) {
        this.reader = el('div');
        this.reader.id = 'touch-reader';
        document.body.append(this.reader);
      }
      this.reader.style.setProperty('--reader-top', top + 'px');
      if (this.reader.hidden === !active && this.k.dlg.parentElement === (active ? this.reader : this.root)) return;
      const host = active ? this.reader : this.root;
      this.reader.hidden = !active;
      for (const id of ['dlg', 'cho', 'bag', 'win']) {
        host.append(this.k[id]);
        if (!this.k[id].classList.contains('hide')) frame(this.k[id], 'frame');
      }
    }
    once(key, val, fn) { if (this.cache[key] === val) return; this.cache[key] = val; fn(); }
    waiting(on) { if (!this.wt) { if (!on) return; this.wt = document.createElement('div'); this.wt.id = 'wt'; this.wt.textContent = '불러오는 중…'; this.root ? this.root.append(this.wt) : document.getElementById('ui').append(this.wt); } this.wt.style.display = on ? '' : 'none'; }
    progress(n, all) { this.k.load.querySelector('.bar i').style.width = n / all * 100 + '%'; }
    loaded(failed) { if (failed.length) { this.k.load.querySelector('.er').innerHTML = '열지 못한 파일<br>' + failed.slice(0, 8).map(esc).join('<br>') + (failed.length > 8 ? `<br>그 밖에 ${failed.length - 8}개` : '') + '<br>폴더 안의 파일이 모두 있는지 확인해 주세요.'; return false; } show(this.k.load, false); return true; }
    toast(text, icon) { text = RW.keyText(text); const e = el('div', 'toast'), i = icon && itemIcon(icon); if (i) e.append(i); e.append(document.createTextNode(text)); this.k.toasts.append(e); while (this.k.toasts.children.length > 4) this.k.toasts.firstChild.remove(); setTimeout(() => e.remove(), 2600 + text.length * 45); }
    place(name, sub) { this.k.place.innerHTML = esc(name) + (sub ? `<small>${esc(sub)}</small>` : ''); this.k.place.classList.remove('fadeout'); this.placeT = 3; }

    // ---- 고르는 목록 ----
    // 창을 다시 그리면 가만히 있는 마우스 아래에서도 사건이 생긴다. 자리가 실제로 바뀌었을 때만 참
    moved(ev) { const q = this.mouse; this.mouse = [ev.screenX, ev.screenY]; return !q || Math.abs(q[0] - ev.screenX) + Math.abs(q[1] - ev.screenY) > 1; }
    list(box, menu, pick) { const wrap = el('div'); menu.items.forEach((it, i) => { const r = el('div', 'row' + (i === menu.i ? ' on' : '') + (it.off ? ' off' : '')); r.dataset.id = it.id; if (it.icon) r.append(it.icon); r.append(el('span', '', esc(it.label))); if (it.n) r.append(el('span', 'n', esc(it.n))); if (pick && !it.off) { r.onmousemove = ev => { if (!this.moved(ev)) return; if (menu.i !== i) { menu.i = i; for (const q of wrap.children) q.classList.toggle('on', q === r); } }; r.onclick = () => { menu.i = i; pick(); }; } wrap.append(r); }); box.append(wrap); return wrap; }
    // 창 하나: {title, items, body, pick(id), back()}
    open(m) { this.modal = m; m.menu = m.menu || new Menu(m.items(), m.at || 0); this.paint(); }
    paint() { const m = this.modal, b = this.k.win; show(b, !!m); show(this.k.shade, !!m && !m.clear); if (!m) return; const i = m.menu.i; m.menu = new Menu(m.items(), i); b.innerHTML = ''; if (m.title) b.append(el('h2', '', esc(m.title))); const old = this.scroll && this.scrollOf === m ? this.scroll.scrollTop : 0; this.scroll = null; if (m.body) { this.scroll = el('div', 'scroll', m.body); b.append(this.scroll); this.scrollOf = m; } this.list(b, m.menu, () => this.pick()); if (this.scroll) this.scroll.scrollTop = old; b.style.width = m.width ? m.width + 'px' : ''; frame(b, 'frame'); }
    pick() { const m = this.modal; this.app.sfx('ui_ok'); m.pick(m.menu.cur.id, 0); }
    close() { this.modal = null; this.paint(); }
    modalKeys(pr) {
      const m = this.modal; for (const k of pr) { if (this.modal !== m) return; if ((k === 'up' || k === 'down') && m.menu.items.length === 1) { if (this.scroll) this.scroll.scrollTop += k === 'up' ? -40 : 40; } else if (k === 'up' || k === 'down') { m.menu.move(k === 'up' ? -1 : 1); this.app.sfx('ui_move'); this.paint(); } else if ((k === 'left' || k === 'right') && m.side) { m.side(m.menu.cur.id, k === 'left' ? -1 : 1); this.app.sfx('ui_move'); this.paint(); } else if (k === 'act' || k === 'space' || k === 'attack') this.pick(); else if (k === 'cancel' && m.back) { this.app.sfx('ui_cancel'); m.back(); } }
    }
    controls(back) { this.open({ title: '조작', body: `<div class="keys">${(RW.LITE ? PADS : CONTROLS).map(([a, b]) => `<span>${a.split(' / ').map(q => q === 'WASD' ? K('W', 'A', 'S', 'D') : K(q)).join('')}</span><span>${b}</span>`).join('')}</div><div style="height:6px"></div>`, width: 590, items: () => [{ id: 'ok', label: '돌아가기' }], pick: back, back }); }
    settings(back, at) { const o = this.app.opt, pc = v => '■'.repeat(Math.round(v * 5)) + '□'.repeat(5 - Math.round(v * 5)), set = (id, v) => { o[id] = U.clamp(Math.round(v * 5) / 5, 0, 1); this.app.applyOpt(); }; this.open({ title: '설정', at, width: 280, items: () => [{ id: 'music', label: '음악', n: pc(o.music) }, { id: 'sfx', label: '효과음', n: pc(o.sfx) }, { id: 'mute', label: '모두 끄기', n: o.muted ? '켜짐' : '꺼짐' }, { id: 'keys', label: '조작 보기' }, ...(RW.Feedback ? [{ id: 'fb', label: '의견 보내기' }] : []), { id: 'ok', label: '닫기' }], side: (id, d) => { if (id === 'music' || id === 'sfx') set(id, o[id] + d / 5); else if (id === 'mute') { o.muted = !o.muted; this.app.applyOpt(); } }, pick: id => { if (id === 'ok') return back(); if (id === 'keys') return this.controls(() => this.settings(back, 3)); if (id === 'fb') { const m = this.modal; this.app.input.clear(); return RW.Feedback.open(RW.screen === 'title' ? null : RW.world, () => { this.app.input.clear(); if (this.modal === m) this.settings(back, 4); }); } if (id === 'mute') { o.muted = !o.muted; this.app.applyOpt(); } else set(id, o[id] >= 1 ? 0 : o[id] + .2); this.paint(); }, back }); }

    // ---- 제목 ----
    title(save) {
      const t = this.k.title, R = RW.RELEASE; for (const k of ['hud', 'boss', 'dlg', 'cho', 'bag', 'hint', 'dead', 'pro', 'lowhp']) show(this.k[k], k === 'hud'); this.k.hud.classList.add('fadeout'); this.k.place.classList.add('fadeout'); this.cache = {};
      if (this.battle && this.battle.hide) this.battle.hide(); t.innerHTML = ''; cover(t, RW.SCENES.title); show(t, true); const box = el('div', 'menu'); t.append(box, el('div', 'info', '이번 판에서 갈 수 있는 곳<br>' + R.areas.map(esc).join(' · ')), el('div', 'ver', esc(R.version) + (/^\d/.test(R.version) ? '판' : '') + (R.date ? '<br>' + esc(R.date) : '')));
      const lab = save ? RW.Slots.label({ game: save }) : '';
      const top = at => { this.close(); this.tm = { menu: new Menu([{ id: 'cont', label: '이어하기', n: lab, off: !save }, { id: 'new', label: '새 게임' }, { id: 'load', label: '불러오기', off: !save }, { id: 'set', label: '설정' }], at || (save ? 0 : 1)) }; draw(); };
      const draw = () => { box.innerHTML = ''; this.list(box, this.tm.menu, go); };
      const go = () => { const id = this.tm.menu.cur.id, at = this.tm.menu.i; this.app.sfx('ui_ok'); if (id === 'cont') this.app.resume(); else if (id === 'new') { const free = this.app.slots().find(q => !q.game); if (free) this.app.newGame(free.n); else this.slots('어느 자리에 새로 시작할까요?', '고른 자리의 진행은 다음 저장 때 사라집니다.', () => true, n => this.app.newGame(n), () => top(at)); } else if (id === 'load') this.slots('불러오기', '', q => !!q.game, n => this.app.resume(n), () => top(at)); else this.settings(() => top(at)); };
      this.titleKeys = pr => { for (const k of pr) { if (this.modal || !this.tm) return; if (k === 'up' || k === 'down') { this.tm.menu.move(k === 'up' ? -1 : 1); this.app.sfx('ui_move'); draw(); } else if (k === 'act' || k === 'space' || k === 'attack') go(); } }; top();
    }
    // 저장 자리 고르기
    slots(title, body, ok, pick, back) { this.open({ title, body: body ? `<div style="white-space:normal;margin-bottom:4px">${body}</div>` : '', width: 330, items: () => [...this.app.slots().map(q => ({ id: 's' + q.n, label: '자리 ' + q.n, n: RW.Slots.label(q), off: !ok(q) })), { id: 'back', label: '돌아가기' }], pick: id => { if (id === 'back') back(); else { this.close(); pick(+id[1]); } }, back }); }
    hideTitle() { show(this.k.title, false); this.tm = null; }
    // ---- 프롤로그 ----
    // 막간: 프롤로그와 같은 화면에 제목과 삽화 한 장, 이야기 몇 줄
    interlude(q, G, done) {
      const lines = RW.interludeText(q, G.flags).map(text => ({ who: q.title, text, quiet: true }));
      const img = (!G.flags.acid_repaired && q.aloneImg) || q.img;
      this.pr = { i: 0, t: 0, done, lines, im: undefined, side: 0, img };
      show(this.k.pro, true);
    }
    prologue(done) { this.pr = { i: 0, t: 0, done, lines: RW.DIALOGUE.prologue || [], im: undefined, side: 0 }; show(this.k.pro, true); if (!this.pr.lines.length) this.endPro(); }
    endPro() { const d = this.pr.done; this.pr = null; show(this.k.pro, false); d(); }
    proSong() { const p = PRO[Math.min(this.pr.i, PRO.length - 1)] || ''; RW.Audio.music('prologue_' + (/planet/.test(p) ? 1 : /workshop/.test(p) ? 2 : /factory/.test(p) ? 3 : /revolt/.test(p) ? 4 : p ? 5 : 6)); }
    proStep(dt, pr) { if (this.pr && !this.pr.img) this.proSong();
      const p = this.pr, l = p.lines[p.i], was = Math.floor(p.t * 15); p.t += dt; const full = p.t * 46 >= l.text.length; if (!full && l.who && !l.quiet && Math.floor(p.t * 15) !== was) this.app.sfx('talk', { who: l.who });
      for (const k of pr) { if (k === 'cancel') return this.endPro(); if (k === 'act' || k === 'space' || k === 'attack') { if (!full) p.t = 99; else { p.i++; p.t = 0; this.app.sfx('ui_ok'); if (p.i >= p.lines.length) return this.endPro(); } break; } }
      const q = p.lines[p.i], im = p.img || PRO[Math.min(p.i, PRO.length - 1)] || ''; if (im !== p.im) { p.im = im; const a = this.k.pro.querySelectorAll('.im'); p.side ^= 1; if (im) cover(a[p.side], `assets/${im}.png`, p.img ? 280 : undefined); a[p.side].style.opacity = im ? 1 : 0; a[p.side ^ 1].style.opacity = 0; }
      const [a, b] = L.typed(q.text, p.t); this.k.pro.querySelector('.tx').innerHTML = (q.who ? `<div class="who">${esc(q.who)}</div>` : '') + `${esc(a)}<span class="rest">${esc(b)}</span>`;
    }

    // ---- 놀이 중 ----
    update(w, dt) {
      const k = this.k, d = w.dialogue, G = w.G; if (RW.LITE && d && d.text && d.kt !== d.text) d.kt = d.text = RW.keyText(d.text, true); if (RW.Fog && w.mode === 'play' && (this.fogT = (this.fogT || 0) - dt) <= 0) { this.fogT = .4; RW.Fog.mark(G, w.map, w.player.x, w.player.y); } if (!w.menu && RW.BagView) RW.BagView.open = false; if (this.battle) this.battle.update(w, dt); const inB = w.mode === 'battle'; this.once('inB', inB, () => { for (const i of ['hud', 'boss', 'hint']) k[i].style.visibility = inB ? 'hidden' : ''; }); k.place.style.visibility = inB || d || w.map.id === 's2_joini' && w.player.y < 11 * RW.TILE ? 'hidden' : ''; this.dialogue(w, d); this.menuView(w); this.placeT -= dt; if (this.placeT <= 0) k.place.classList.add('fadeout');
      this.once('hp', G.hp + '/' + G.maxHp, () => { this.hudT = 3; const h = k.hud.querySelector('.hs'); h.innerHTML = ''; for (const n of L.hearts(G.hp, G.maxHp)) h.append(uiIcon('heart' + n)); }); this.once('bits', G.bits, () => { this.hudT = Math.max(this.hudT, 2.2); });
      this.hudT -= dt; const on = !w.script && !d && !w.menu && w.mode === 'play'; k.hud.classList.toggle('fadeout', !on);
      const danger = on && G.hp <= 7;
      show(k.lowhp, danger);
      const heal = danger && Object.keys(G.items).some(id => G.items[id] > 0 && RW.ITEMS[id]?.kind === 'heal');
      this.once('restoreHint', heal, () => { k.lowhp.innerHTML = heal ? '<span>' + K('H') + ' 먹기</span>' : ''; });
      const cd = w.acid ? Math.round(U.clamp(1 - w.slowCd / 9, 0, 1) * 20) / 20 : -1, tool = G.tool && G.items[G.tool] ? G.tool : ''; this.once('sub', [cd, G.bits, tool].join(), () => { const s = k.hud.querySelector('.sub'); s.innerHTML = `<span>비트 ${G.bits}</span>` + (cd >= 0 ? `<span>${K('Q')}<span class="cool" style="display:inline-block;vertical-align:middle"><i style="width:${cd * 100}%"></i></span></span>` : ''); if (tool) { const t = el('span', '', K('L')); const ic = itemIcon(tool); if (ic) { ic.style.verticalAlign = 'middle'; t.append(ic); } s.append(t); } });
      const boss = w.ents.find(e => e.kind === 'robot' && e.aggro && !e.broken && !e.repaired && (e.boss || (RW.ROBOTS[e.id] || {}).role === 'boss')); show(k.boss, !!boss && !w.script && !d); if (boss) { const v = L.bossRatio(boss); this.once('boss', boss.id + v.toFixed(3), () => { k.boss.querySelector('.nm').textContent = (RW.ROBOTS[boss.id] || {}).name || ''; const x = RW.Pixel.own(k.boss.querySelector('canvas')), i = RW.Img.get(RW.UI.src), f = RW.UI.icons.gauge_boss_frame, q = RW.UI.icons.gauge_boss; x.clearRect(0, 0, 260, 12); if (i) { x.drawImage(i, ...f, 0, 0, f[2], f[3]); const n = Math.round(q[2] * v); if (n) x.drawImage(i, q[0], q[1], n, q[3], 2, 2, n, q[3]); } }); }
      show(k.dead, w.mode === 'dead' && w.deadT > .5 && w.deadT < 1.4); if (w.mode === 'dead' && w.holdDead && w.deadT > 1.6 && RW.screen === 'game') this.gameOver(w); this.hints(w, d);
    }
    hints(w, d) {
      const f = w.G.flags, p = w.player; let h = ''; if (w.temp.train && !d) h = w.temp.train.split(' · ').map(t => t.replace(/^(K|Space) /, (m, k) => K(k))).join(' · '); else if (!d && w.temp.hint) h = esc(w.temp.hint); else if (!d && !w.script && !w.menu && w.mode === 'play' && !w.promptTarget) {
        if (w.map.id === 'cabin' && !f.acid_decided && !f.got_gear) h = p.stride < 90 ? K('W', 'A', 'S', 'D') + '이동' : K('E') + '살펴보기'; else if (w.map.id === 'forest' && w.hostile() && p.swings < 3) h = K('J') + '공격 &nbsp; ' + K('K') + '방어 &nbsp; ' + K('Space') + '점프';
        else if (w.ents.some(e => e.kind === 'robot' && e.exposed > 0 && !e.fixing && U.dist(e, p) < 220) && !Object.keys(f).some(q => q.startsWith('repaired_'))) h = '열린 곳에 붙어서 ' + K('E') + '를 누르고 있으면 고친다';
      } this.once('hint', h, () => { this.k.hint.innerHTML = h ? `<span>${RW.LITE && !h.includes('<') ? RW.keyText(h) : h}</span>` : ''; show(this.k.hint, !!h); });
    }
    dialogue(w, d) {
      const k = this.k.dlg, c = this.k.cho; show(k, !!d); if (!d) { show(c, false); this.cache.line = null; this.cache.cho = null; return; }
      if (this.dlgFor !== d) { this.dlgFor = d; const actorId = { secon_meet: 'secon', village_construp: 'construp', tunnel_spanner: 'spanner', dinosor_meet: 'dinosor', village_dicker: 'dicker' }[d.id];
        const actor = actorId && w.ents.find(e => e.kind === 'robot' && e.id === actorId && !e.gone);
        const focus = actor ? (actor.y + w.player.y) / 2 - 20 : w.player.y;
        const y = (focus - w.cam.y) * (w.cam.zoom || 1) + RW.VIEW_H / 2;
        const pier = /^(s2_greedy_(drain|intro|log_arrives|end)|s2_log_(freeze|underwater|after|board|line|door|wait)|s3_fire_(intro|end))$/.test(d.id); const top = !w.temp.dialogueBottom && !pier && y > (actor ? RW.VIEW_H / 2 : 256);
        k.classList.toggle('top', top); c.classList.toggle('low', top); this.root.style.setProperty('--band', L.band(w) + 'px'); }
      let pid = L.portrait(d.who, d.id);
      if (d.id === 'village_arrive_neighbors' && pid === 'villager_a' && d.i === 2) pid = 'villager_c';
      const expression = pid && d.line?.face && pid + '_' + d.line.face;
      if (expression && RW.PORTRAITS[expression]) pid = expression;
      if (pid === 'acid' && !w.flag('acid_repaired') && !w.acid && /choice|left/.test(d.id)) pid = 'acid_off';
      const P = pid && RW.PORTRAITS[pid];
      const covered = w.map.id === 'village' && /^aaron(?:_|$)/.test(pid || ''); const secon = pid === 'secon' && w.flag('repaired_secon') && RW.BATTLE_SPRITES?.secon;
      this.once('line', d.i + '|' + d.id + '|' + d.text + '|' + pid + '|' + !!secon + '|' + covered, () => {
        const portrait = k.querySelector('.pt');
        portrait.replaceChildren();
        const picture = secon && RW.Img.get(secon.src);
        portrait.style.backgroundImage = P && !picture ? 'url("' + P.src + '")' : '';
        if (picture) {
          const ctx = RW.Pixel.canvas(80, 80), canvas = ctx.canvas;
          canvas.style.width = canvas.style.height = '100%';
          const y = secon.poses.joy.row * secon.cell[1] + 76;
          ctx.drawImage(RW.Pixel.fit(picture, 29, y, 144, 144, 80, 80, secon.src), 0, 0);
          portrait.append(canvas);
        }
        if (covered) {
          const cloth = el('span');
          cloth.style.cssText = 'position:absolute;left:34%;right:27%;top:58%;height:24%;pointer-events:none';
          const scarf = RW.Pixel.canvas(31, 19), cut = [[0, 0], [11, 1], [22, 0], [31, 2], [26, 15], [19, 19], [5, 17]];
          scarf.beginPath(); cut.forEach(([px, py], n) => n ? scarf.lineTo(px, py) : scarf.moveTo(px, py)); scarf.clip();
          for (const [color, from, to] of [['#4b5877', 0, 4], ['#344159', 4, 10], ['#222b40', 10, 19]]) { scarf.fillStyle = color; scarf.fillRect(0, from, 31, to - from); }
          scarf.canvas.style.cssText = 'width:100%;height:100%;display:block';
          cloth.append(scarf.canvas); portrait.append(cloth);
        }
        k.classList.toggle('face', !!P); k.classList.toggle('mono', !d.who);
        k.querySelector('.who').textContent = d.who;
        this.cache.typed = null; frame(k, 'frame');
      });
      const [a, b] = L.typed(d.text, d.t); this.once('typed', a.length, () => { const s = k.querySelectorAll('.tx span'); s[0].textContent = a; s[1].textContent = b; }); show(k.querySelector('.nx'), w.lineDone && !d.choices);
      const on = d.choices && w.lineDone; show(c, !!on); if (on) this.once('cho', d.id + d.i + ':' + d.sel, () => { c.querySelectorAll(':scope>div').forEach(e => e.remove()); const m = new Menu(d.choices.map((q, i) => ({ id: 'c' + i, label: q.label })), d.sel); const wrap = this.list(c, m); [...wrap.children].forEach((r, i) => { r.onclick = () => this.app.input.push('choice' + (i + 1)); }); frame(c, 'frame'); });
    }
    // World가 연 메뉴: 공구상자, 상점, 작업대
    menuView(w) {
      const b = this.k.bag, m = w.menu; show(b, !!m); if (!m) { this.cache.menu = null; return; } const G = w.G, S = RW.State;
      if (m.type === 'bag' && RW.BagView) { const V = RW.BagView; this.once('menu', JSON.stringify(['bag', V.tab, V.dirty, m.sel, m.note, m.rows.map(r => [r.id, r.n]), G.hp, G.bits, G.weapon, G.armor]), () => V.paint(b, w, Object.assign({ app: this.app }, RW.UIKit))); return; }
      this.once('menu', JSON.stringify([m.type, m.sel, m.note, m.rows.map(r => [r.id, r.n, r.price, r.sell]), G.hp, G.bits, G.weapon, G.armor]), () => {
        const KIND = { weapon: '무기', armor: '방어구', heal: '먹을 것', part: '부품', key: '소지품' }, r = m.rows[m.sel], nm = q => (RW.ITEMS[q.id] || {}).name || q.name; b.innerHTML = '';
        b.append(el('div', 'top', `<h2 style="margin:0">${{ bag: '공구상자', shop: m.title || ({ medica: '메디카의 가게', pix: '픽스 정비소', glasses: '안경 가게', food: '음식 가게' })[m.who] || '가게', bench: '작업대' }[m.type] || m.title || ''}</h2><span>생명력 ${G.hp}/${G.maxHp}</span><span>공격 ${S.atk(G)}</span><span>방어 ${S.def(G)}</span><span>비트 ${G.bits}</span>`)); const cols = el('div', 'cols'), li = el('div', 'list'), de = el('div', 'det'); b.append(cols); cols.append(li, de);
        const N = 7, from = U.clamp(m.sel - 3, 0, Math.max(0, m.rows.length - N)); const mm = { items: m.rows.slice(from, from + N).map(q => ({ id: q.id, label: nm(q), icon: q.uiIcon ? uiIcon(q.uiIcon) : itemIcon(q.id) || el('i', 'ic'), n: q.sell ? `팔기 ${q.sell}` : q.price !== undefined ? `${q.price} 비트` : m.type === 'bag' && (G.weapon === q.id || G.armor === q.id) ? '장착 중' : q.n > 1 ? '×' + q.n : m.type === 'bench' ? (q.can.ok ? '손볼 수 있다' : '') : '' })), i: m.sel - from };
        const wrap = this.list(li, mm); [...wrap.children].forEach((e, i) => { e.onclick = () => { if (m.sel === from + i) this.app.input.push('act'); else { m.sel = from + i; m.note = ''; } }; });
        if (m.type === 'shop' && m.rows.length > N) {
          const nav = el('div', 'shop-pages');
          const page = (label, delta, disabled) => {
            const button = el('button', '', label);
            button.type = 'button'; button.disabled = disabled;
            button.onclick = () => { m.sel = U.clamp(m.sel + delta, 0, m.rows.length - 1); m.note = ''; };
            return button;
          };
          nav.append(page('이전', -N, !from), el('span', '', (from + 1) + '–' + (from + N) + ' / ' + m.rows.length),
            page('다음', N, from + N >= m.rows.length));
          li.append(nav);
        }
        if (!r) de.textContent = '비어 있다.'; else {
          const i = RW.ITEMS[r.id] || {}, st = [], to = i.upgradeTo && RW.ITEMS[i.upgradeTo]; if (i.kind) st.push(KIND[i.kind] || ''); if (i.atk) st.push(`공격 ${i.atk}${i.hits > 1 ? ` · ${i.hits}번 벤다` : ''}`); if (i.def) st.push('방어 ' + i.def); if (i.inv) st.push(`맞은 뒤 무적 +${(i.inv * .15).toFixed(2)}초`); if (i.kind === 'heal') st.push('회복 ' + (i.display || (Array.isArray(i.heal) ? i.heal.join('~') : S.healAmount(G, r.id, () => 0))));
          de.innerHTML = `<b>${esc(nm(r))}</b><div class="st">${st.map(esc).join(' · ')}</div>${esc(i.desc || r.desc || '')}` + (to ? `<div class="up">${m.type === 'bench' ? `→ ${esc(to.name)} · ${to.atk ? '공격 ' + to.atk : '방어 ' + to.def}${to.hits > 1 ? ` · ${to.hits}번 벤다` : ''}<br>` : '손보기: '}${Object.entries(i.need || {}).map(([p, n]) => `${esc((RW.ITEMS[p] || {}).name || p)} ${S.count(G, p)}/${n}`).join(', ')}</div>` : '');
        }
        const act = { bag: r && { weapon: '장착', armor: '장착', heal: '먹기' }[(RW.ITEMS[r.id] || {}).kind] || (r && RW.Tools.owned(G).includes(r.id) ? '손에 들기' : ''), shop: r && (r.sell ? '팔기' : '사기'), bench: r && '손보기' }[m.type]; const goal = m.type === 'bag' && RW.Objective ? RW.Objective(G) : '';
        b.append(el('div', 'foot', `<span class="note">${esc(m.note || goal).replace(/\n/g, ' ')}</span><span>${act ? K('E') + act + ' &nbsp;' : ''}${m.type === 'bag' ? K('F') + '저장 &nbsp;' : ''}${K('Esc')}닫기</span>`)); frame(b, 'frame');
      });
    }
    // 쓰러졌을 때: 아버지의 말, 다시 하기, 제목으로
    gameOver(w) {
      const L2 = RW.DIALOGUE.game_over_father || [], n = w.G.flags.ev_falls = (w.G.flags.ev_falls || 0) + 1, l = L2[(n - 1) % Math.max(1, L2.length)]; RW.screen = 'pause'; this.app.sfx('radio'); const back = () => { this.close(); w.holdDead = false; w.deadT = 2.3; RW.screen = 'game'; this.app.input.clear(); };
      const top = () => this.open({ title: '쓰러졌다', width: 340, body: `<div style="white-space:normal;color:#ffe1a3;line-height:1.6">${l ? esc(l.text) : ''}</div><div style="height:6px"></div><div style="white-space:normal">눈앞이 좁아진다. 어디선가 라디오 소리가 난다.<br>다시 일어서는 곳: ${esc(((RW.MAPS[w.entry && w.entry.map] || {}).name) || '')} 들머리</div>`, items: () => [{ id: 'go', label: '다시 일어선다' }, { id: 'title', label: '제목으로' }], pick: id => { if (id === 'go') back(); else { this.close(); this.app.toTitle(); } }, back }); top();
    }
    // 어디서 막혔는지 그대로 붙여 넣을 수 있게, 지금 자리와 깃발과 가진 것을 글로 복사한다
    copyRecord(w) {
      const G = w.G, p = w.player, t = '[로봇월드 기록] ' + JSON.stringify({ v: RW.VERSION, map: w.map.id, x: +(p.x / 32).toFixed(1), y: +(p.y / 32).toFixed(1), goal: RW.Objective ? RW.Objective(G) : '', hp: G.hp, tool: G.tool || null, items: G.items, flags: Object.keys(G.flags).filter(k => G.flags[k]) }), a = document.createElement('textarea');
      a.value = t; document.body.append(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { ok = false; } a.remove(); if (!ok && navigator.clipboard) navigator.clipboard.writeText(t).catch(() => {}); this.toast('지금 자리와 진행을 복사했다. 대화창에 붙여 넣으면 된다.');
    }
    pause(w) {
      const top = at => this.open({ title: '잠깐 멈춤', at, width: 230, body: RW.Objective ? `<div style="color:#ffe1a3;margin-bottom:4px;white-space:normal">${esc(RW.Objective(w.G))}</div>` : '', items: () => [{ id: 'go', label: '계속하기' }, { id: 'save', label: '저장', n: '자리 ' + this.app.slot, off: !w.canSave() }, { id: 'set', label: '설정' }, { id: 'rec', label: '막힌 곳 알리기', n: '복사' }, { id: 'title', label: '제목으로' }], back: () => this.app.unpause(), pick: id => { if (id === 'go') this.app.unpause(); else if (id === 'save') { w.save(true); this.app.flush(); } else if (id === 'set') this.settings(() => top(2)); else if (id === 'rec') { this.copyRecord(w); top(3); } else this.open({ title: '제목으로 갈까요?', width: 300, body: w.canSave() ? '지금까지의 진행을 저장하고 나갑니다.' : '지금은 저장할 수 없습니다. 마지막 저장부터 이어집니다.', items: () => [{ id: 'no', label: '아니요' }, { id: 'yes', label: '제목으로' }], pick: q => { if (q === 'yes') { w.save(false); this.close(); this.app.toTitle(); } else top(4); }, back: () => top(4) }); } }); top(0);
    }
    sectionEnd(e = {}) { const N = { end_true: '난 혼자가 아니다', end_normal_mercy: '스무 번', end_normal_break: '조용한 궤도', end_justice: '정의', end_hiding: '은신', end_prison: '감옥', end_escape: '감옥 밖', end_glitch: '되감기' }, t = N[e.ending]; this.open({ title: t || '여기까지 왔다', width: 330, body: `<div style="white-space:normal">${t ? `엔딩 · ${t}<br>` + (e.ending === 'end_true' ? '끝까지 함께해 주셔서 고맙습니다.' : '다른 길을 고르면 다른 끝이 있습니다.') : '이번 판의 이야기는 여기까지입니다.'}<br>기록은 저장되었습니다.</div><div style="height:4px"></div>`, items: () => [{ id: 'go', label: '더 둘러본다' }, { id: 'title', label: '제목으로' }], pick: id => { this.close(); if (id === 'go') this.app.unpause(); else this.app.toTitle(); }, back: () => this.app.unpause() }); }
  }
  RW.GameUI = GameUI;
})(globalThis);
