// 휴대폰·태블릿 조작. 왼쪽 아무 데나 대고 밀면 이동, 오른쪽은 단추. 단추에 자판 글자도 같이 적어 게임 안의 안내문과 맞춘다
// 게임 규칙은 모른다. 자판을 누른 것과 똑같이 입력에 넘길 뿐이다. ?touch를 붙이면 컴퓨터에서도 나온다
(function (g) {
  'use strict';
  const RW = g.RW = g.RW || {}, TC = RW.Touch = {
    on: false, dead: 13,
    // 스틱이 민 방향 → 방향키. 여덟 방향으로 나눈다
    dirs(dx, dy) { const d = Math.hypot(dx, dy); if (d < TC.dead) return []; const a = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)), o = []; if ([-1, 0, 1].includes(a)) o.push('ArrowRight'); if ([3, 4, -3, -4].includes(a)) o.push('ArrowLeft'); if ([1, 2, 3].includes(a)) o.push('ArrowDown'); if ([-1, -2, -3].includes(a)) o.push('ArrowUp'); return o; },
    // 지금 어떤 화면인가. 단추를 내보일지, 누른 곳을 그대로 메뉴에 넘길지 정한다
    mode(scr, w) { if (scr === 'prologue') return 'read'; if (scr !== 'game' || !w) return 'menu'; if (w.menu) return 'menu'; if (w.dialogue) return w.dialogue.choices && w.lineDone ? 'menu' : 'read'; if (w.battle) return w.battle.phase === 'menu' ? 'menu' : 'fight'; return w.script && !(w.temp && w.temp.hint) ? 'read' : 'play'; },
    // 세로로 들면 화면은 위, 단추는 아래
    area(w, h) { return TC.on && h > w ? { w, h: h * .62 } : { w, h }; },
    // 휴대폰은 화소가 촘촘해 그대로 그리면 느리다
    dpr: d => TC.on ? Math.min(d, 1.8) : d,
  };
  if (typeof module !== 'undefined') module.exports = TC; const doc = g.document; if (!doc || !doc.body || !g.addEventListener) return;
  TC.viewport = () => {
    const view = g.visualViewport;
    const width = view?.width ?? g.innerWidth;
    const height = view?.height ?? g.innerHeight;
    const root = doc.documentElement;
    const style = root.style;
    const header = 50;
    const deck = height > width ? 226 : 0;
    for (const [name, value] of Object.entries({ width, height, deck, left: view?.offsetLeft ?? 0, top: view?.offsetTop ?? 0 })) {
      style.setProperty('--touch-' + name, value + 'px');
    }
    const inset = side => parseFloat(g.getComputedStyle(doc.body)['padding' + side]) || 0;
    return { w: Math.max(1, width - inset('Left') - inset('Right')),
      h: Math.max(1, height - header - Math.max(0, inset('Top') - header) - inset('Bottom') - deck) };
  };
  const BTN = [['act', 'KeyE', '행동', 'E', 'big'], ['jump', 'Space', '뛰기', 'Space', 'big'], ['hit', 'KeyJ', '치기', 'J', ''], ['guard', 'KeyK', '막기', 'K', ''], ['tool', 'KeyL', '도구', 'L', ''], ['next', 'KeyR', '바꿈', 'R', 'sm'], ['heal', 'KeyH', '먹기', 'H', 'sm'], ['slow', 'KeyQ', '느리게', 'Q', 'sm'], ['bag', 'Tab', '가방', '', 'top'], ['esc', 'Escape', '메뉴', '', 'top']];
  let box, stick, knob, cur = '', from = null, held = new Set(), lead = null;
  const input = () => RW.app && RW.app.input, down = c => { const i = input(); if (i) { i.down(c, false); if (i.onKey) i.onKey(); } }, up = c => { const i = input(); if (i) i.up(c); };
  const steer = L => { for (const c of [...held]) if (!L.includes(c)) { held.delete(c); up(c); } for (const c of L) if (!held.has(c)) { held.add(c); down(c); } };
  const let_go = () => { steer([]); from = null; lead = null; if (stick) { stick.classList.remove('on'); stick.style.left = stick.style.top = ''; knob.style.transform = ''; } };
  function build() {
    const el = (c, h) => { const e = doc.createElement('div'); e.className = c; if (h) e.innerHTML = h; return e; }; box = el(''); box.id = 'touch'; const pad = el('pad'); stick = el('stick'); knob = el('knob'); stick.append(knob, el('lead', '밀어서 이동')); pad.append(stick); box.append(pad);
    pad.addEventListener('pointerdown', e => { e.preventDefault(); if (lead !== null) return; lead = e.pointerId; from = { x: e.clientX, y: e.clientY }; try { pad.setPointerCapture(lead); } catch { /* 없는 기기 */ } Object.assign(stick.style, { left: (from.x - box.getBoundingClientRect().left) + 'px', top: (from.y - box.getBoundingClientRect().top) + 'px' }); knob.style.transform = ''; stick.classList.add('on'); });
    pad.addEventListener('pointermove', e => { if (e.pointerId !== lead) return; const dx = e.clientX - from.x, dy = e.clientY - from.y, d = Math.hypot(dx, dy), k = Math.min(1, 42 / (d || 1)); knob.style.transform = `translate(${dx * k}px,${dy * k}px)`; if (d > 70) { from.x += dx * (1 - 70 / d); from.y += dy * (1 - 70 / d); Object.assign(stick.style, { left: (from.x - box.getBoundingClientRect().left) + 'px', top: (from.y - box.getBoundingClientRect().top) + 'px' }); } const L = TC.dirs(e.clientX - from.x, e.clientY - from.y); if (L.length) box.classList.add('moved'); steer(L); });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(n, e => { if (e.pointerId === lead) let_go(); });
    for (const [id, code, name, key, size] of BTN) { const b = el('tb ' + size, `<b>${name}</b>${key ? `<i>${key}</i>` : ''}`); b.id = 'tb_' + id; const off = () => { b.classList.remove('dn'); up(code); }; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); b.classList.add('dn'); try { b.setPointerCapture(e.pointerId); } catch { /* 없는 기기 */ } down(code); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, off); box.append(b); }
    if (doc.documentElement.requestFullscreen) { const b = el('tb top', '<b>전체 화면</b>'); b.id = 'tb_full'; b.addEventListener('click', async () => { try { if (doc.fullscreenElement) await doc.exitFullscreen(); else { await doc.documentElement.requestFullscreen(); await g.screen.orientation.lock('landscape'); } } catch { /* 허락하지 않는 기기 */ } }); box.append(b); }
    const tip = el('tip', '가로로 돌리면 화면이 커집니다'); box.append(tip); doc.body.append(box);
    // 이야기 중에는 아무 데나 누르면 넘어간다. 고를 것이 있으면 그것을 직접 누른다
    g.addEventListener('pointerup', e => { if (RW.app && RW.app.unlock) RW.app.unlock(); if (cur !== 'read' || (e.target.closest && e.target.closest('.tb,.row,.cell,span[onclick]'))) return; down('KeyE'); setTimeout(() => up('KeyE'), 60); });
    doc.addEventListener('contextmenu', e => e.preventDefault()); doc.addEventListener('touchmove', e => { if (e.cancelable && !(e.target.closest && e.target.closest('#fb,#touch-reader #bag,#touch-reader #win,#touch-reader #cho'))) e.preventDefault(); }, { passive: false });
  }
  const tick = () => {
    if (!TC.on) return; const w = RW.world, m = TC.mode(RW.screen, w); if (m !== cur) { cur = m; let_go(); box.dataset.mode = m; for (const [, c] of BTN) up(c); }
    if (box.dataset.scr !== RW.screen) box.dataset.scr = RW.screen; if (w && RW.State) { const own = RW.Tools ? RW.Tools.owned(w.G) : []; box.classList.toggle('notool', !own.length); box.classList.toggle('onetool', own.length < 2); box.classList.toggle('noacid', !w.acid); }
    const e = doc.getElementById('tb_esc').firstChild, n = m === 'read' ? '건너뛰기' : m === 'menu' ? '뒤로' : '메뉴'; if (e.textContent !== n) e.textContent = n;
  };
  TC.start = () => { if (TC.on) return; TC.on = RW.LITE = true; doc.documentElement.classList.add('touch'); build(); setInterval(tick, 80); tick(); g.dispatchEvent(new g.Event('resize')); };
  const want = /[?&]touch\b/.test(g.location.search) || (g.matchMedia && g.matchMedia('(pointer:coarse)').matches); if (want) TC.start(); else g.addEventListener('touchstart', TC.start, { once: true, passive: true });
})(globalThis);
