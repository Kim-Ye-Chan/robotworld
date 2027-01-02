// 도트 그리기 도구. 게임의 모든 2D 그림은 이 도구로만 그린다.
// 좌표는 정수 칸에 맞추고, 선과 도형은 칸 단위로 채우며, 그러데이션은 층으로 끊는다. 흐림, 부드러운 확대, 필터는 에러다.
(function (g) {
  'use strict';
  const RW = g.RW, doc = g.document, PI2 = Math.PI * 2, BANDS = 8;
  const contexts = new WeakMap(), assets = new WeakSet();
  const fail = (code, detail) => RW.PixelContract.fail(code, detail);

  // 그러데이션: 색을 이어 섞지 않고 BANDS개의 층으로 끊는다
  const bandCache = new Map(); let ramp = null;
  function bands(stops) {
    const key = stops.map(s => s.join()).join('|'); let q = bandCache.get(key);
    if (q) return q;
    if (!ramp) { const c = doc.createElement('canvas'); c.width = 256; c.height = 1; ramp = c.getContext('2d', { willReadFrequently: true }); }
    const gr = ramp.createLinearGradient(0, 0, 256, 0); for (const s of stops) gr.addColorStop(...s);
    ramp.clearRect(0, 0, 256, 1); ramp.fillStyle = gr; ramp.fillRect(0, 0, 256, 1);
    const d = ramp.getImageData(0, 0, 256, 1).data; q = [];
    for (let i = 0; i < BANDS; i++) { const n = Math.round(i / (BANDS - 1) * 255) * 4; q.push(`rgba(${d[n]},${d[n + 1]},${d[n + 2]},${(d[n + 3] / 255).toFixed(3)})`); }
    if (bandCache.size > 300) bandCache.clear();
    bandCache.set(key, q); return q;
  }
  class Gradient {
    constructor(kind, at) { this.kind = kind; this.at = at; this.stops = []; }
    addColorStop(o, c) { this.stops.push([o, c]); }
    native(c, m) {
      const P = (x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]], k = Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])), a = this.at;
      const q = this.kind === 'linear' ? c.createLinearGradient(...P(a[0], a[1]), ...P(a[2], a[3])) : c.createRadialGradient(...P(a[0], a[1]), a[2] * k, ...P(a[3], a[4]), a[5] * k);
      bands(this.stops.slice().sort((x, y) => x[0] - y[0])).forEach((col, i) => { q.addColorStop(i / BANDS, col); q.addColorStop((i + 1) / BANDS, col); });
      return q;
    }
  }

  // ---- 길: 점 목록으로 펴서 들고 있는다 ----
  class Path {
    constructor() { this.subs = []; this.cur = null; this.m = [1, 0, 0, 1, 0, 0]; }
    put(x, y) { const m = this.m; return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; }
    moveTo(x, y) { this.cur = { p: [this.put(x, y)], closed: false }; this.subs.push(this.cur); this.at = [x, y]; }
    lineTo(x, y) { if (!this.cur) return this.moveTo(x, y); if (this.cur.closed) { const s = this.cur.p[0]; this.cur = { p: [s], closed: false }; this.subs.push(this.cur); } this.cur.p.push(this.put(x, y)); this.at = [x, y]; }
    closePath() { if (this.cur) this.cur.closed = true; }
    rect(x, y, w, h) { this.subs.push({ p: [this.put(x, y), this.put(x + w, y), this.put(x + w, y + h), this.put(x, y + h)], closed: true }); this.cur = null; }
    ellipse(x, y, rx, ry, rot, a0, a1, ccw) {
      let d = a1 - a0; if (!ccw) d = d >= PI2 ? PI2 : ((d % PI2) + PI2) % PI2; else d = d <= -PI2 ? -PI2 : -(((-d % PI2) + PI2) % PI2);
      const k = Math.sqrt(Math.abs(this.m[0] * this.m[3] - this.m[1] * this.m[2])), n = Math.max(2, Math.ceil(Math.min(96, 8 + Math.max(rx, ry) * k * .8) * Math.abs(d) / PI2)), c = Math.cos(rot || 0), s = Math.sin(rot || 0);
      for (let i = 0; i <= n; i++) { const a = a0 + d * i / n, u = Math.cos(a) * rx, v = Math.sin(a) * ry, X = x + u * c - v * s, Y = y + u * s + v * c; if (!i && !this.cur) this.moveTo(X, Y); else this.lineTo(X, Y); }
    }
    arc(x, y, r, a0, a1, ccw) { this.ellipse(x, y, r, r, 0, a0, a1, ccw); }
    quadraticCurveTo(cx, cy, x, y) { const [X, Y] = this.at || [cx, cy]; for (let i = 1; i <= 12; i++) { const t = i / 12, u = 1 - t; this.lineTo(u * u * X + 2 * u * t * cx + t * t * x, u * u * Y + 2 * u * t * cy + t * t * y); } }
    bezierCurveTo(a, b, c, d, x, y) { const [X, Y] = this.at || [a, b]; for (let i = 1; i <= 16; i++) { const t = i / 16, u = 1 - t; this.lineTo(u ** 3 * X + 3 * u * u * t * a + 3 * u * t * t * c + t ** 3 * x, u ** 3 * Y + 3 * u * u * t * b + 3 * u * t * t * d + t ** 3 * y); } }
    roundRect(x, y, w, h, r = 0) {
      r = Math.max(0, Math.min(Array.isArray(r) ? r[0] : r, w / 2, h / 2)); if (!r) return this.rect(x, y, w, h); const q = Math.PI / 2;
      this.moveTo(x + r, y); this.lineTo(x + w - r, y); this.arc(x + w - r, y + r, r, -q, 0); this.arc(x + w - r, y + h - r, r, 0, q); this.arc(x + r, y + h - r, r, q, 2 * q); this.arc(x + r, y + r, r, 2 * q, 3 * q); this.closePath(); this.cur = null;
    }
    // 다른 행렬에서 다시 쓴다
    over(m) { return this.subs.map(s => ({ closed: s.closed, p: s.p.map(([x, y]) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]) })); }
  }

  // 다각형 묶음 → 칸의 가로 줄 [x, y, 길이]. 칸의 한가운데가 안에 있으면 채운다
  function raster(polys, W, H, even) {
    const rows = new Map();
    for (const p of polys) for (let i = 0, n = p.length; i < n; i++) {
      let [x0, y0] = p[i], [x1, y1] = p[(i + 1) % n], dir = 1;
      if (y0 === y1 || !Number.isFinite(x0 + y0 + x1 + y1)) continue;
      if (y0 > y1) { [x0, y0, x1, y1] = [x1, y1, x0, y0]; dir = -1; }
      const a = Math.max(0, Math.ceil(y0 - .5)), b = Math.min(H, Math.ceil(y1 - .5)), k = (x1 - x0) / (y1 - y0);
      for (let y = a; y < b; y++) { let r = rows.get(y); if (!r) rows.set(y, r = []); r.push([x0 + (y + .5 - y0) * k, dir]); }
    }
    const out = [];
    for (const [y, r] of rows) {
      r.sort((a, b) => a[0] - b[0]); let n = 0, from = 0, end = -1e9;
      for (const [x, d] of r) {
        const was = even ? n & 1 : n; n += even ? 1 : d; const now = even ? n & 1 : n;
        if (!was && now) from = x;
        else if (was && !now) { const a = Math.max(0, end, Math.ceil(from - .5)), b = Math.min(W, Math.ceil(x - .5)); if (b > a) { out.push([a, y, b - a]); end = b; } }
      }
    }
    return out;
  }
  // 선: 마디마다 네모를 놓는다. 가장 가는 선도 한 칸이다
  function outline(subs, lw, dash, off) {
    const h = Math.max(1, lw) / 2, out = [], add = p => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } out.push(s < 0 ? p.reverse() : p); };
    const seg = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if (!l) return; const nx = -dy / l * h, ny = dx / l * h; add([[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]]); };
    const total = dash.reduce((a, b) => a + b, 0);
    for (const s of subs) {
      const p = s.closed && s.p.length > 2 ? [...s.p, s.p[0]] : s.p; let d = total ? ((off % total) + total) % total : 0;
      for (let i = 1; i < p.length; i++) {
        const a = p[i - 1], b = p[i];
        if (h > 1.2 && (i > 1 || s.closed)) { const q = []; for (let n = 0; n < 8; n++) q.push([a[0] + Math.cos(n * Math.PI / 4) * h, a[1] + Math.sin(n * Math.PI / 4) * h]); add(q); }
        if (!total) { seg(a, b); continue; }
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]), at = t => [a[0] + (b[0] - a[0]) * t / l, a[1] + (b[1] - a[1]) * t / l];
        for (let t = 0; t < l;) { let k = 0, r = d; while (r >= dash[k]) { r -= dash[k]; k = (k + 1) % dash.length; } const n = Math.min(l - t, dash[k] - r); if (k % 2 === 0) seg(at(t), at(t + n)); t += Math.max(n, .01); d = (d + n) % total; }
      }
    }
    return out;
  }

  const nativeOf = s => { const q = s && (s.canvas && contexts.has(s.canvas) ? s.canvas : s); return q && (contexts.has(q) || assets.has(q)) ? q : null; };
  // 이 그림이 어느 파일에서 왔는지. 옮겨 담은 장이면 마지막에 담은 그림까지 거슬러 간다
  const names = new WeakMap(), from = new WeakMap();
  const nameOf = i => { for (let n = 0; i && n < 6; n++) { const q = names.get(i); if (q) return q; i = from.get(i); } return '이름 없는 장'; };
  // 도트 굵기: 그림의 점 하나는 화면의 한 칸이다. 조금이라도 키우면 점이 두 칸이 되므로 에러다. 그림마다 봐주는 목록은 없다
  const grain = (i, kx, ky) => { const k = Math.max(kx, ky); if (k > 1.001) fail('GRAIN', `${nameOf(i)} 그림을 ${k.toFixed(2)}배로 키워 도트가 굵어졌습니다.`); };
  class Context {
    #c; #m = [1, 0, 0, 1, 0, 0]; #s = { fill: '#000', stroke: '#000', lw: 1, dash: [], off: 0, font: '12px sans-serif', align: 'start', base: 'alphabetic' }; #stack = []; #p = new Path();
    constructor(c) { this.#c = c; c.imageSmoothingEnabled = false; }
    get canvas() { return this.#c.canvas; }
    get globalAlpha() { return this.#c.globalAlpha; } set globalAlpha(v) { this.#c.globalAlpha = v; }
    get globalCompositeOperation() { return this.#c.globalCompositeOperation; } set globalCompositeOperation(v) { this.#c.globalCompositeOperation = v; }
    get fillStyle() { return this.#s.fill; } set fillStyle(v) { this.#s.fill = this.#ink(v); }
    get strokeStyle() { return this.#s.stroke; } set strokeStyle(v) { this.#s.stroke = this.#ink(v); }
    get lineWidth() { return this.#s.lw; } set lineWidth(v) { if (v > 0) this.#s.lw = v; }
    get lineDashOffset() { return this.#s.off; } set lineDashOffset(v) { this.#s.off = v; }
    get font() { return this.#s.font; } set font(v) { this.#s.font = v; }
    get textAlign() { return this.#s.align; } set textAlign(v) { this.#s.align = v; }
    get textBaseline() { return this.#s.base; } set textBaseline(v) { this.#s.base = v; }
    get lineJoin() { return 'miter'; } set lineJoin(v) { /* 칸으로 채우므로 모서리 모양은 하나다 */ }
    get lineCap() { return 'butt'; } set lineCap(v) { /* 위와 같다 */ }
    get imageSmoothingEnabled() { return false; } set imageSmoothingEnabled(v) { if (v) fail('SMOOTHING', '그림을 부드럽게 늘릴 수 없습니다. RW.Pixel.spread를 쓰세요.'); }
    get filter() { return 'none'; } set filter(v) { if (v && v !== 'none') fail('FILTER', v + ' 필터는 쓸 수 없습니다.'); }
    get shadowBlur() { return 0; } set shadowBlur(v) { if (v) fail('BLUR', '흐린 그림자는 쓸 수 없습니다.'); }
    #ink(v) { if (typeof v === 'string' || v instanceof Gradient) return v; return fail('FRAME_SOURCE', '공통 도구가 만들지 않은 색이나 무늬입니다.'); }
    #use(k) { const v = this.#s[k]; this.#c.fillStyle = v instanceof Gradient ? v.native(this.#c, this.#m) : v; }
    save() { this.#c.save(); this.#stack.push([this.#m.slice(), { ...this.#s }]); }
    restore() { const q = this.#stack.pop(); if (q) { this.#c.restore(); [this.#m, this.#s] = q; this.#p.m = this.#m; } }
    setTransform(a = 1, b = 0, c = 0, d = 1, e = 0, f = 0) { this.#m = this.#p.m = [a, b, c, d, e, f]; }
    resetTransform() { this.setTransform(); }
    transform(a, b, c, d, e, f) { const m = this.#m; this.setTransform(m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * c + m[2] * d, m[1] * c + m[3] * d, m[0] * e + m[2] * f + m[4], m[1] * e + m[3] * f + m[5]); }
    translate(x, y) { this.transform(1, 0, 0, 1, x, y); } scale(x, y) { this.transform(x, 0, 0, y, 0, 0); }
    rotate(a) { const c = Math.cos(a), s = Math.sin(a); this.transform(c, s, -s, c, 0, 0); }
    setLineDash(v) { this.#s.dash = v.length % 2 ? [...v, ...v] : [...v]; } getLineDash() { return this.#s.dash.slice(); }
    createLinearGradient(...a) { return new Gradient('linear', a); } createRadialGradient(...a) { return new Gradient('radial', a); }
    // ---- 네모와 그림 ----
    #box(x, y, w, h) {
      const m = this.#m; let a = m[0] * x + m[4], b = m[0] * (x + w) + m[4], c = m[3] * y + m[5], d = m[3] * (y + h) + m[5]; if (a > b) [a, b] = [b, a]; if (c > d) [c, d] = [d, c];
      const X = Math.round(a), Y = Math.round(c), W = Math.round(b) - X, H = Math.round(d) - Y; return [X, Y, W || (b - a > .2 ? 1 : 0), H || (d - c > .2 ? 1 : 0)];
    }
    get #square() { return Math.abs(this.#m[1]) < 1e-6 && Math.abs(this.#m[2]) < 1e-6; }
    #quad(x, y, w, h) { const p = new Path(); p.m = this.#m; p.rect(x, y, w, h); return p.subs; }
    fillRect(x, y, w, h) { this.#use('fill'); if (this.#square) this.#c.fillRect(...this.#box(x, y, w, h)); else this.#spans(this.#quad(x, y, w, h).map(s => s.p)); }
    clearRect(x, y, w, h) { if (!this.#square) fail('PIXEL_GRID', '기울어진 지우기는 쓸 수 없습니다.'); this.#c.clearRect(...this.#box(x, y, w, h)); }
    strokeRect(x, y, w, h) { this.#line(this.#quad(x, y, w, h)); }
    drawImage(image, ...a) {
      const i = nativeOf(image); if (!i) fail('FRAME_SOURCE', '공통 도구를 거치지 않은 그림입니다.');
      const [sx, sy, sw, sh, dx, dy, dw, dh] = a.length >= 8 ? a : [0, 0, i.width, i.height, a[0], a[1], a[2] === undefined ? i.width : a[2], a[3] === undefined ? i.height : a[3]], m = this.#m, c = this.#c;
      if (!sw || !sh || !dw || !dh) return; grain(i, Math.hypot(m[0], m[1]) * Math.abs(dw / sw), Math.hypot(m[2], m[3]) * Math.abs(dh / sh)); if (names.has(i) || from.has(i)) from.set(c.canvas, i); c.imageSmoothingEnabled = false;
      if (this.#square) { const [X, Y, W, H] = this.#box(dx, dy, dw, dh), fx = m[0] * dw < 0, fy = m[3] * dh < 0; if (!W || !H) return; if (!fx && !fy) c.drawImage(i, sx, sy, sw, sh, X, Y, W, H); else { c.setTransform(fx ? -1 : 1, 0, 0, fy ? -1 : 1, fx ? X + W : X, fy ? Y + H : Y); c.drawImage(i, sx, sy, sw, sh, 0, 0, W, H); c.setTransform(1, 0, 0, 1, 0, 0); } return; }
      c.setTransform(m[0], m[1], m[2], m[3], Math.round(m[4]), Math.round(m[5])); c.drawImage(i, sx, sy, sw, sh, dx, dy, dw, dh); c.setTransform(1, 0, 0, 1, 0, 0);
    }
    createImageData(w, h) { return this.#c.createImageData(w, h); } getImageData(...a) { return this.#c.getImageData(...a); } putImageData(...a) { this.#c.putImageData(...a); }
    // ---- 길 ----
    beginPath() { this.#p = new Path(); this.#p.m = this.#m; }
    moveTo(...a) { this.#p.moveTo(...a); } lineTo(...a) { this.#p.lineTo(...a); } closePath() { this.#p.closePath(); } rect(...a) { this.#p.rect(...a); } arc(...a) { this.#p.arc(...a); } ellipse(...a) { this.#p.ellipse(...a); }
    quadraticCurveTo(...a) { this.#p.quadraticCurveTo(...a); } bezierCurveTo(...a) { this.#p.bezierCurveTo(...a); } roundRect(...a) { this.#p.roundRect(...a); }
    #subs(p) { if (p === undefined || typeof p === 'string') return this.#p.subs; if (!(p instanceof Path)) fail('FRAME_SOURCE', 'Path2D 대신 RW.Pixel.Path를 쓰세요.'); return p.over(this.#m); }
    #spans(polys, rule) { const c = this.#c; for (const [x, y, n] of raster(polys, c.canvas.width, c.canvas.height, rule === 'evenodd')) c.fillRect(x, y, n, 1); }
    fill(p, rule) { const s = this.#subs(p); this.#use('fill'); this.#spans(s.map(q => q.p), typeof p === 'string' ? p : rule); }
    #line(subs) { const m = this.#m, k = Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])), q = this.#s; this.#use('stroke'); this.#spans(outline(subs, q.lw * k, q.dash.map(v => v * k), q.off * k)); }
    stroke(p) { this.#line(this.#subs(p)); }
    clip(p, rule) { const c = this.#c, r = new g.Path2D(); for (const [x, y, n] of raster(this.#subs(p).map(q => q.p), c.canvas.width, c.canvas.height, rule === 'evenodd' || p === 'evenodd')) r.rect(x, y, n, 1); c.clip(r); }
    // ---- 글 ----
    #text(text, x, y, kind, grow) {
      text = String(text); if (!text) return; const m = this.#m, k = Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])), T = RW.PixelText, px = T.parse(this.#s.font, k), q = T.metrics(px), w = T.width(text, px), al = this.#s.align, ba = this.#s.base, col = this.#s[kind];
      if (typeof col !== 'string') fail('TEXT_COLOR', '글은 한 가지 색이어야 합니다.');
      const X = m[0] * x + m[2] * y + m[4] - (al === 'center' ? w / 2 : al === 'right' || al === 'end' ? w : 0), Y = m[1] * x + m[3] * y + m[5] + (ba === 'middle' ? (q.ascent - q.descent) / 2 : ba === 'top' || ba === 'hanging' ? q.ascent : ba === 'bottom' ? -q.descent : 0), i = T.line(text, px, col, 0, grow);
      this.#c.drawImage(i.canvas, Math.round(X) - i.pad, Math.round(Y) - i.up);
    }
    fillText(t, x, y) { this.#text(t, x, y, 'fill', 0); }
    strokeText(t, x, y) { this.#text(t, x, y, 'stroke', Math.max(1, Math.round(this.#s.lw / 3))); }
    measureText(t) { const px = RW.PixelText.parse(this.#s.font); return { width: RW.PixelText.width(String(t), px) }; }
  }

  // ---- 내보내는 것 ----
  const TINY = { 0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 4: '101101111001001', 8: '111101111101111', A: '010101111101101', I: '111010010010111', R: '110101110101101', S: '111100111001111', T: '111010010010010' };
  const fits = new Map(), tones = new Map(); let soft = null;
  const Pixel = RW.Pixel = {
    Path, raster, outline,
    // 그릴 수 있는 새 장. 돌려주는 것은 그리기 도구이고 그림은 .canvas다
    canvas(w, h) { const c = doc.createElement('canvas'); c.width = w; c.height = h; return Pixel.own(c); },
    own(c) {
      if (contexts.has(c)) return contexts.get(c);
      const q = new Context(c.getContext('2d')); contexts.set(c, q);
      Object.defineProperty(c, 'getContext', { value: () => q }); return q;
    },
    owned: c => c && contexts.has(c) ? c : null,
    // RW.Img가 불러온 원본 그림만 등록한다
    asset(i, name) { assets.add(i); if (name) names.set(i, name); return i; },
    // 작은 얼룩(from)을 크게 펼친다. 부드럽게 섞는 대신 진하기를 몇 단계로 끊고 단계 사이는 점무늬로 잇는다
    spread(to, from, dx, dy, dw, dh, steps = 6) {
      const M4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; if (!soft) { soft = doc.createElement('canvas').getContext('2d', { willReadFrequently: true }); }
      const W = to.canvas.width, H = to.canvas.height; if (soft.canvas.width !== W || soft.canvas.height !== H) { soft.canvas.width = W; soft.canvas.height = H; }
      soft.clearRect(0, 0, W, H); soft.imageSmoothingEnabled = true; soft.drawImage(from.canvas, dx, dy, dw, dh); const I = soft.getImageData(0, 0, W, H), d = I.data, top = 255 / steps;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const n = (y * W + x) * 4 + 3; if (d[n]) d[n] = Math.floor(d[n] / (top / 2) + (M4[(y & 3) * 4 + (x & 3)] + .5) / 16) * (top / 2); }
      const out = Pixel.canvas(W, H); out.putImageData(I, 0, 0); to.drawImage(out.canvas, 0, 0);
    },
    // 큰 그림을 화면 칸에 맞게 줄인 장. 색은 칸에 덮인 것을 모아 정하고, 테두리는 있거나 없거나 둘 중 하나로 자른다
    // 파일을 바로 연 게임(file://)에서는 그림의 점을 읽을 수 없어 겹쳐 그리기만으로 자른다
    fit(image, sx, sy, sw, sh, w, h, key) {
      const k = key + '|' + [sx, sy, sw, sh, w, h].join(); let q = fits.get(k); if (q) { fits.delete(k); fits.set(k, q); return q; } const i = nativeOf(image); if (!i) fail('FRAME_SOURCE', '공통 도구를 거치지 않은 그림입니다.'); grain(i, w / sw, h / sh);
      const pen = smooth => { const c = doc.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = smooth; if (smooth) x.imageSmoothingQuality = 'high'; x.drawImage(i, sx, sy, sw, sh, 0, 0, w, h); return x; };
      const a = pen(true), b = pen(false); a.globalCompositeOperation = 'destination-in'; a.drawImage(b.canvas, 0, 0); a.globalCompositeOperation = 'source-over'; for (let n = 0; n < 5; n++) a.drawImage(a.canvas, 0, 0);
      b.globalCompositeOperation = 'source-atop'; b.drawImage(a.canvas, 0, 0); const out = Pixel.own(b.canvas); q = out.canvas; from.set(q, i); out.globalCompositeOperation = 'source-over'; fits.set(k, q); if (fits.size > 260) fits.delete(fits.keys().next().value); return q;
    },
    // 그림을 키우지 않고 넓힌 장. 가운데 줄을 한 번 더 이어 붙여 점의 크기를 지킨다 (문짝, 창틀)
    extend(image, sx, sy, sw, sh, w, h, key) {
      const k = 'extend' + key + [sx, sy, sw, sh, w, h].join(); let q = fits.get(k); if (q) return q; const x = Pixel.canvas(w, h);
      const cut = (n, N) => { const a = n >> 1, out = [[0, 0, Math.min(a, N)]]; let at = Math.min(a, N), left = N - n; const band = Math.max(1, n >> 2); while (left > 0) { const m = Math.min(band, left); out.push([a - band, at, m]); at += m; left -= m; } out.push([a, at, n - a]); return out; };
      for (const [ux, dx, dw] of cut(sw, w)) for (const [uy, dy, dh] of cut(sh, h)) x.drawImage(image, sx + ux, sy + uy, dw, dh, dx, dy, dw, dh);
      fits.set(k, q = x.canvas); return q;
    },
    // 물건에 새겨진 아주 작은 글씨. 숫자와 로마자 몇 개만 3×5칸으로 찍는다
    tiny(b, text, x, y) { for (const ch of text) { const q = TINY[ch]; if (q) for (let n = 0; n < 15; n++) if (q[n] === '1') b.fillRect(x + n % 3, y + Math.floor(n / 3), 1, 1); x += 4; } },
    // 읽히지 않을 만큼 작은 한글은 글씨의 자국으로 그린다
    scrawl(b, x, y, w) { for (let n = 0; n < w; n += 5) { b.fillRect(x + n, y, 3, 1); b.fillRect(x + n + (n % 2), y + 2, 4 - n % 2, 1); b.fillRect(x + n, y + 1, 1, 1); } },
    // 빛바랜 그림. 필터 대신 점마다 색을 한 번 바꿔 둔다
    faded(image, r, k, key) {
      const id = key + r.join() + k; let q = tones.get(id); if (q) return q; const x = Pixel.canvas(r[2], r[3]), draw = () => x.drawImage(image, r[0], r[1], r[2], r[3], 0, 0, r[2], r[3]);
      draw(); x.globalCompositeOperation = 'saturation'; x.globalAlpha = 1 - k; x.fillStyle = '#808080'; x.fillRect(0, 0, r[2], r[3]); x.globalAlpha = 1; x.globalCompositeOperation = 'destination-in'; draw(); x.globalCompositeOperation = 'source-over'; tones.set(id, q = x.canvas); return q;
    },
  };
})(globalThis);
