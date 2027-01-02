// 창과 단추의 도트 그리기. HTML은 자리 잡기와 누르기만 맡고(투명), 보이는 모습은 여기서 도트 장에 옮겨 그린다.
// 도트로 옮길 수 없는 CSS(흐림, 그러데이션, 늘이기, 정해지지 않은 글자 크기)를 쓰면 게임이 에러로 멈춘다.
(function (g) {
  'use strict';
  const RW = g.RW, doc = g.document, { fail } = RW.PixelContract;
  const num = v => parseFloat(v) || 0, clear = c => !c || c === 'transparent' || /,\s*0\)$/.test(c);
  const name = el => { const p = el.closest('[id]'); return (p ? '#' + p.id + ' ' : '') + el.localName + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().replace(/\s+/g, '.') : ''); };
  // "색 x y 흐림 번짐 inset" 목록. 흐림이 있으면 에러
  const shadowCache = new Map();
  function shadows(v, el, what) {
    if (!v || v === 'none') return []; let q = shadowCache.get(v); if (q) return q;
    q = v.split(/,(?![^(]*\))/).map(s => { const color = (/(rgba?\([^)]*\)|#\w+)/.exec(s) || [])[0], n = s.replace(color, '').match(/-?[\d.]+px/g).map(num); if (n[2]) fail('BLUR', `${name(el)}의 ${what}가 흐립니다.`); return { color, x: n[0], y: n[1], grow: n[3] || 0, inset: /inset/.test(s) }; });
    shadowCache.set(v, q); return q;
  }
  const pseudoOk = new Set(), lineCache = new WeakMap(), range = doc.createRange();

  function verify(el, s, root) {
    for (const k of ['filter', 'backdropFilter', 'maskImage', 'clipPath', 'borderImageSource']) if (s[k] && s[k] !== 'none') fail('DOM_STYLE', `${name(el)}의 ${k}: ${s[k].slice(0, 60)}`);
    if (s.mixBlendMode !== 'normal') fail('DOM_STYLE', `${name(el)}의 mixBlendMode`);
    if (/gradient/.test(s.backgroundImage)) fail('GRADIENT', `${name(el)}의 배경이 그러데이션입니다.`);
    if (s.transform !== 'none' && el !== root) { const m = /matrix\(([^)]+)\)/.exec(s.transform), q = m && m[1].split(',').map(Number); if (!q || q[0] !== 1 || q[1] || q[2] || q[3] !== 1) fail('PIXEL_GRID', `${name(el)}을 늘리거나 돌렸습니다.`); }
    const sig = el.localName + '|' + el.id + '|' + (el.getAttribute('class') || '');
    if (!pseudoOk.has(sig)) { for (const p of ['::before', '::after']) if (!['none', 'normal'].includes(g.getComputedStyle(el, p).content)) fail('DOM_STYLE', `${name(el)}${p}는 도트로 옮길 수 없습니다. 실제 요소로 바꾸세요.`); pseudoOk.add(sig); }
  }

  // 글 마디를 줄로 나눈다. 자리는 첫 글자 기준이라 창이 움직여도 다시 재지 않는다
  function split(node, s, u) {
    const text = node.data, p = node.parentElement, pr = p.getBoundingClientRect(); range.selectNodeContents(node); const all = range.getBoundingClientRect(); if (!all.width) return null;
    const key = [text, pr.width, all.width, all.height, all.left - pr.left, s.font, s.letterSpacing, u].join('|'), old = lineCache.get(node);
    if (old && old.key === key) return { all, lines: old.lines };
    const lines = []; let cur = null, i = 0;
    for (const ch of text) {
      range.setStart(node, i); range.setEnd(node, i + ch.length); i += ch.length; const r = range.getClientRects()[0]; if (!r || !r.width || ch === '\n') continue;
      if (!cur || Math.abs(r.top - cur.T) > 3 * u) lines.push(cur = { T: r.top, x: r.left - all.left, y: r.top - all.top, h: r.height, w: 0, text: '' });
      cur.text += ch; cur.w = r.right - all.left - cur.x;
    }
    lineCache.set(node, { key, lines }); return { all, lines };
  }

  class Layer {
    // root: 창의 뿌리. 도트 한 칸이 화면의 unit() px이다
    constructor(root, unit) { this.root = root; this.unit = unit; this.dirty = true; RW.PixelContract.paint(root); this.seen = new g.MutationObserver(() => { this.dirty = true; }); this.seen.observe(root, { subtree: true, childList: true, characterData: true, attributes: true }); root.addEventListener('scroll', () => { this.dirty = true; }, true); root.addEventListener('input', () => { this.dirty = true; }, true); root.addEventListener('focusin', () => { this.dirty = true; }); }
    get moving() { return this.root.getAnimations({ subtree: true }).some(a => a.playState === 'running'); }
    stale() { return this.dirty || this.moving || this.late > 0 || !!this.root.querySelector('textarea:focus'); }
    // ox, oy: 도트 장의 왼쪽 위가 놓인 화면 자리
    paint(c, ox, oy) {
      this.dirty = false; this.late = 0; this.c = c; this.ox = ox; this.oy = oy; this.u = this.unit(); const s = g.getComputedStyle(this.root); if (s.display === 'none') return;
      c.save(); this.children(this.root, s, 1, ''); c.restore();
    }
    box(r) { const X = Math.round((r.left - this.ox) / this.u), Y = Math.round((r.top - this.oy) / this.u); return [X, Y, Math.round((r.right - this.ox) / this.u) - X, Math.round((r.bottom - this.oy) / this.u) - Y]; }
    plate(x, y, w, h, r, color) { const c = this.c; if (w <= 0 || h <= 0 || clear(color)) return; c.fillStyle = color; r = Math.min(r, w / 2, h / 2); if (r < 1) { c.fillRect(x, y, w, h); return; } c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
    hollow(x, y, w, h, r, t, color) { const c = this.c; if (!t || clear(color) || w <= 0 || h <= 0) return; c.fillStyle = color; c.beginPath(); c.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); if (w > 2 * t && h > 2 * t) c.roundRect(x + t, y + t, w - 2 * t, h - 2 * t, Math.max(0, Math.min(r, w / 2, h / 2) - t)); c.fill('evenodd'); }
    element(el, alpha, deco) {
      if (el.localName === 'style' || el.localName === 'script') return; const s = g.getComputedStyle(el); if (s.display === 'none') return; alpha *= Number(s.opacity); if (alpha < .02) return; verify(el, s, this.root);
      const c = this.c, seen = s.visibility === 'visible', [x, y, w, h] = this.box(el.getBoundingClientRect()), r = s.borderTopLeftRadius.endsWith('%') ? Math.min(w, h) * num(s.borderTopLeftRadius) / 100 : num(s.borderTopLeftRadius);
      if (s.textDecorationLine.includes('line-through')) deco = 'line';
      if (seen && w > 0 && h > 0) {
        c.globalAlpha = alpha; const SH = shadows(s.boxShadow, el, '그림자');
        for (const q of SH.slice().reverse()) if (!q.inset) this.plate(x + q.x - q.grow, y + q.y - q.grow, w + 2 * q.grow, h + 2 * q.grow, r ? r + q.grow : 0, q.color);
        this.plate(x, y, w, h, r, s.backgroundColor); this.picture(s, x, y, w, h);
        for (const q of SH.slice().reverse()) if (q.inset) { const t = q.grow; if (q.y && !q.x) { c.fillStyle = q.color; if (q.y > 0) c.fillRect(x + t, y + t, w - 2 * t, q.y); else c.fillRect(x + t, y + h - t + q.y, w - 2 * t, -q.y); } else this.hollow(x, y, w, h, r, t, q.color); }
        const B = ['Top', 'Right', 'Bottom', 'Left'].map(d => s['border' + d + 'Style'] === 'none' ? 0 : Math.max(0, Math.round(num(s['border' + d + 'Width'])))), C = ['Top', 'Right', 'Bottom', 'Left'].map(d => s['border' + d + 'Color']);
        if (B[0] && B.every(b => b === B[0]) && C.every(q => q === C[0])) this.hollow(x, y, w, h, r, B[0], C[0]);
        else B.forEach((b, i) => { if (!b || clear(C[i])) return; c.fillStyle = C[i]; const dots = s['border' + ['Top', 'Right', 'Bottom', 'Left'][i] + 'Style'] === 'dotted', R = [[x, y, w, b], [x + w - b, y, b, h], [x, y + h - b, w, b], [x, y, b, h]][i], k = B[0] && !B[2] ? 0 : r > 1 && i % 2 === 0 ? 1 : 0; if (dots) for (let n = 0; n < w; n += 3) c.fillRect(x + n, R[1], 1, b); else c.fillRect(R[0] + k, R[1], R[2] - 2 * k, R[3]); });
        if (s.outlineStyle !== 'none') { const t = Math.round(num(s.outlineWidth)); this.hollow(x - t, y - t, w + 2 * t, h + 2 * t, r ? r + t : 0, t, s.outlineColor); }
        if (el.localName === 'canvas') { if (el.refit) el.refit(); /* 창이 막 커졌으면 테두리부터 새 크기로 */ const q = RW.Pixel.owned(el); if (!q) fail('FRAME_SOURCE', `${name(el)}는 공통 도구로 만든 캔버스가 아닙니다.`); if (q.width && q.height) { const fit = (n, N) => Math.abs(n - N) <= 1 ? N : n; c.drawImage(q, x, y, fit(w, q.width), fit(h, q.height)); } }
        else if (/^(img|svg|video|iframe|picture|object|embed)$/.test(el.localName)) fail('DOM_SURFACE', `${name(el)}는 도트로 옮길 수 없습니다.`);
        c.globalAlpha = 1;
      }
      if (el.localName === 'canvas') return; if (el.localName === 'textarea') { if (seen) this.field(el, s, alpha, x, y, w, h); return; } if (el.localName === 'input' || el.localName === 'select') fail('DOM_SURFACE', `${name(el)} 입력칸은 아직 도트로 옮길 수 없습니다.`);
      const cut = s.overflowX !== 'visible' || s.overflowY !== 'visible'; if (cut) { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); }
      this.children(el, s, alpha, deco); if (cut) c.restore();
      if (/auto|scroll/.test(s.overflowY) && el.scrollHeight > el.clientHeight + 1 && seen) { const t = Math.max(8, Math.round(h * el.clientHeight / el.scrollHeight)), at = Math.round((h - t) * el.scrollTop / (el.scrollHeight - el.clientHeight)); c.globalAlpha = alpha; c.fillStyle = '#a86e3c'; c.fillRect(x + w - 3, y + at, 2, t); c.globalAlpha = 1; }
    }
    children(el, s, alpha, deco) {
      const L = [], closed = el.localName === 'details' && !el.open; let i = 0;
      for (const n of el.childNodes) { if (n.nodeType === 3) { if (n.data.trim()) L.push([0, i++, n]); } else if (n.nodeType === 1 && !(closed && n.localName !== 'summary')) { const q = g.getComputedStyle(n); L.push([q.zIndex !== 'auto' ? num(q.zIndex) + (num(q.zIndex) >= 0 ? .5 : 0) : q.position !== 'static' ? .5 : 0, i++, n]); } }
      L.sort((a, b) => a[0] - b[0] || a[1] - b[1]); for (const [, , n] of L) if (n.nodeType === 3) { if (s.visibility === 'visible') this.text(n, s, alpha, deco); } else this.element(n, alpha, deco);
    }
    size(el, s) { const px = num(s.fontSize); if (!RW.PixelText.sizes.includes(px)) fail('TEXT_SIZE', `${name(el)}의 글자 크기 ${px}px. 쓸 수 있는 크기는 ${RW.PixelText.sizes.join(', ')}px입니다.`); if (!s.fontFamily.replace(/^"/, '').startsWith(RW.PixelText.face(px))) fail('FONT', `${name(el)}의 ${px}px 글은 ${RW.PixelText.face(px)} 글꼴이어야 합니다.`); return px; }
    text(n, s, alpha, deco) {
      const q = split(n, s, this.u); if (!q) return; const c = this.c, px = this.size(n.parentElement, s), T = RW.PixelText, m = T.metrics(px), space = num(s.letterSpacing), SH = shadows(s.textShadow, n.parentElement, '글자 그림자'); c.globalAlpha = alpha;
      for (const l of q.lines) {
        const x = Math.round((q.all.left + l.x - this.ox) / this.u), y = Math.round((q.all.top + l.y - this.oy) / this.u + (l.h / this.u - m.ascent - m.descent) / 2 + m.ascent);
        for (const h of SH.slice().reverse()) { const i = T.line(l.text, px, h.color, space); c.drawImage(i.canvas, x + h.x - i.pad, y + h.y - i.up); }
        const i = T.line(l.text, px, s.color, space); c.drawImage(i.canvas, x - i.pad, y - i.up); if (deco) { c.fillStyle = s.color; c.fillRect(x, y - Math.round(m.ascent * .35), Math.round(l.w / this.u), 1); }
      } c.globalAlpha = 1;
    }
    picture(s, x, y, w, h) {
      const m = /url\("?([^")]+)"?\)/.exec(s.backgroundImage); if (!m) return; const at = m[1].indexOf('assets/'), i = at >= 0 && RW.Img.get(m[1].slice(at)); if (!i) { this.late++; return; }
      const z = s.backgroundSize.split(' '), W = z[0] === 'auto' || !z[0] ? i.width : z[0].endsWith('%') ? w * num(z[0]) / 100 : num(z[0]), H = !z[1] || z[1] === 'auto' ? i.height * W / i.width : z[1].endsWith('%') ? h * num(z[1]) / 100 : num(z[1]), p = s.backgroundPosition.split(' '), X = p[0].endsWith('%') ? (w - W) * num(p[0]) / 100 : num(p[0]), Y = p[1].endsWith('%') ? (h - H) * num(p[1]) / 100 : num(p[1]), c = this.c;
      c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); const big = i.width > W * 1.2, WW = big ? Math.round(W) : W, HH = big ? Math.round(H) : H; c.drawImage(big ? RW.Pixel.fit(i, 0, 0, i.width, i.height, WW, HH, m[1]) : i, x + X, y + Y, WW, HH); c.restore();
    }
    // 글 쓰는 칸: 같은 모양의 투명한 글을 옆에 두고 그 자리를 읽어 글과 깜박이를 찍는다
    field(el, s, alpha, x, y, w, h) {
      let m = this.mirror; if (!m || m.parentNode !== el.parentNode) { m = this.mirror = doc.createElement('div'); m.setAttribute('aria-hidden', 'true'); el.after(m); this.seen.takeRecords(); }
      const css = `position:absolute;visibility:hidden;pointer-events:none;box-sizing:border-box;white-space:pre-wrap;overflow-wrap:break-word;left:${el.offsetLeft}px;top:${el.offsetTop - el.scrollTop}px;width:${el.clientWidth}px;padding:${s.padding};font:${s.font};color:${s.color}`; if (m.style.cssText !== m.was) m.was = ''; if (m.css !== css) { m.css = css; m.style.cssText = css; }
      const text = el.value || el.placeholder, t = (el.value ? '' : ' ') + text; if (m.textContent !== t + '\u200b') m.textContent = t + '\u200b'; this.seen.takeRecords(); const c = this.c, n = m.firstChild, px = this.size(el, s), T = RW.PixelText, a = T.metrics(px); c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.globalAlpha = alpha * (el.value ? 1 : .55);
      const spot = k => { range.setStart(n, k); range.setEnd(n, k + 1); const L = range.getClientRects(); return L[L.length - 1]; };
      if (el.value && el.selectionStart !== el.selectionEnd && doc.activeElement === el) { c.fillStyle = '#e0b060'; range.setStart(n, el.selectionStart); range.setEnd(n, el.selectionEnd); for (const r of range.getClientRects()) c.fillRect(...this.box(r)); }
      const q = split(n, s, this.u); if (q) for (const l of q.lines) { const text2 = l.text.replace('\u200b', ''); if (!text2.trim()) continue; const i = T.line(text2, px, s.color); c.drawImage(i.canvas, Math.round((q.all.left + l.x - this.ox) / this.u) - i.pad, Math.round((q.all.top + l.y - this.oy) / this.u + (l.h / this.u - a.ascent - a.descent) / 2 + a.ascent) - i.up); }
      if (doc.activeElement === el && Math.floor(g.performance.now() / 500) % 2 === 0) { const r = spot(el.value ? el.selectionEnd : 0); if (r) { const [X, Y, , H] = this.box(r); c.globalAlpha = 1; c.fillStyle = s.color; c.fillRect(X, Y, 1, H); } } c.restore();
    }
  }

  // ---- 화면 둘: 게임 화면(#view)과 그 바깥까지 덮는 유리(#glass, 휴대폰 단추와 의견 창) ----
  const Screen = RW.PixelScreen = {
    start(view, ui) {
      this.stage = view.parentElement; this.out = RW.PixelContract.display(view); this.page = RW.Pixel.canvas(640, 360); this.skin = RW.Pixel.canvas(640, 360); this.ui = new Layer(ui, () => this.k); this.k = 1; this.outer = new Map(); this.n = 0;
      new g.MutationObserver(() => { this.n = 0; }).observe(doc.body, { childList: true }); new g.MutationObserver(() => { this.n = 0; }).observe(this.stage, { childList: true });
      RW.PixelContract.onStop(e => this.broken(e));
    },
    // k: 도트 한 칸의 화면 px
    fit(k) { this.k = k; this.ui.dirty = true; for (const l of this.outer.values()) l.dirty = true; doc.documentElement.style.setProperty('--pix', this.unit()); },
    unit() { return RW.Touch && RW.Touch.on ? 1 : Math.max(1, this.k); },
    roots() {
      for (const el of doc.body.children) if (/^(touch|touch-reader|fb)$/.test(el.id) && !this.outer.has(el)) this.outer.set(el, new Layer(el, () => this.unit()));
      for (const el of this.outer.keys()) if (!el.isConnected) { this.outer.delete(el); this.wipe = true; }
      return [...this.outer.values()].sort((a, b) => num(g.getComputedStyle(a.root).zIndex) - num(g.getComputedStyle(b.root).zIndex));
    },
    glass() {
      const L = this.roots(); if (!L.length && !this.wipe) return; const u = this.unit(), W = Math.ceil(g.innerWidth / u), H = Math.ceil(g.innerHeight / u);
      if (!this.gl || this.gl.canvas.width !== W || this.gl.canvas.height !== H) { if (this.gl) this.gl.canvas.remove(); const c = doc.createElement('canvas'); c.id = 'glass'; c.width = W; c.height = H; c.style.width = W * u + 'px'; c.style.height = H * u + 'px'; this.gl = RW.PixelContract.display(c); this.pane = RW.Pixel.canvas(W, H); doc.body.append(c); this.wipe = true; }
      if (!this.wipe && !L.some(l => l.stale())) return; this.wipe = false; const p = this.pane; p.clearRect(0, 0, W, H); for (const l of L) l.paint(p, 0, 0); this.gl.present(p);
    },
    // 한 장을 완성해 내보낸다. frame이 없으면 창만 보인다
    show(frame) {
      RW.PixelContract.check(); if (this.n++ % 30 === 0) { this.roots(); RW.PixelContract.audit(); }
      if (this.ui.stale()) { const r = this.stage.getBoundingClientRect(); this.skin.clearRect(0, 0, 640, 360); this.ui.paint(this.skin, r.left, r.top); }
      const p = this.page; p.fillStyle = '#07040b'; p.fillRect(0, 0, 640, 360); if (frame) p.drawImage(frame.canvas, 0, 0); p.drawImage(this.skin.canvas, 0, 0); this.out.present(p); this.glass();
    },
    // 멈춘 자리에 무엇이 어겼는지 적는다. 게임은 이어지지 않는다
    broken(e) {
      try {
        const v = this.out.canvas, a = doc.createElement('canvas'); a.id = 'pixel-error'; a.width = 640; a.height = 360; a.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated;z-index:99'; const c = RW.Pixel.own(a), T = RW.PixelText; c.fillStyle = '#1d1020'; c.fillRect(0, 0, 640, 360); c.fillStyle = '#9c3b34'; c.fillRect(24, 24, 592, 4);
        const put = (t, x, y, px, col) => { const i = T.line(t, px, col); c.drawImage(i.canvas, x - i.pad, y - i.up); }; put('도트 규칙 위반', 24, 62, 24, '#ffd98a'); let y = 92;
        for (const f of e.faults) { put(f.code, 24, y, 15, '#ff9a84'); y += 22; let line = ''; for (const ch of f.detail + '\n') { if (ch === '\n' || T.width(line + ch, 12) > 580) { put(line, 24, y, 12, '#f6ead0'); y += 18; line = ''; } if (ch !== '\n') line += ch; } } put('이 화면이 정상입니다. 어긴 곳을 고쳐야 게임이 이어집니다.', 24, 330, 12, '#cdbf9d'); v.parentElement.append(a);
      } catch { /* 글꼴조차 쓸 수 없으면 제목과 콘솔에만 남는다 */ }
    },
  };
  void Screen;
})(globalThis);
