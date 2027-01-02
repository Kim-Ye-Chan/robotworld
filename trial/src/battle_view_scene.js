// 전투의 배경: 지금 서 있는 맵의 타일을 가로 줄 단위로 눕혀 바닥을 만들고, 주변 소품과 벽을 거리에 맞춰 세운다.
// 장면(메뉴, 겨누기, 로봇 차례…)마다 한 장씩 미리 굽고, 그 일은 조각내어 돌입 연출과 메뉴 사이에 나눠 한다. 읽기만 하고 게임 상태를 바꾸지 않는다.
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, M = RW.BVMath, T = 32, VW = 640, VH = 360, PI = Math.PI;
  const mk = (w, h) => RW.Pixel.canvas(w, h);
  const K = 1, MX = 40, MY = 10, COLS = 54, NORTH = 27, SOUTH = 8, STEP = [0, .34, .67, 1]; // STEP: 가까운 시점과 넓은 시점 사이에 구워 두는 장면들 // 구워 둘 바닥(칸)
  const FLAT = new Set(['drill_hole', 'web_bridge', 'web_bridge_v', 'vine_bridge', 'vine_bridge_v', 'plank', 'mat']);

  // ---- 맵별 분위기: 하늘 위/아래, 먼 숲 세 겹, 안개, 떠다니는 것 ----
  const MOOD = {
    forest: { sky: ['#6fa3a0', '#dfe6b4'], far: ['#8fb596', '#5f9478', '#35664f'], shape: 'pines', haze: '#b9d2a4', hz: .13, mote: '#f4f6c8', shade: '20,24,46' },
    village: { sky: ['#6db4d8', '#f7e6c0'], far: ['#a9c9b4', '#86b087', '#5b8a5c'], shape: 'hills', haze: '#e8e6c4', hz: .1, mote: '#fff3cf', shade: '30,22,50' },
    grove: { ground: 'grass', sky: ['#20272f', '#65715e'], far: ['#596066', '#42494d', '#303639'], shape: 'rocks', haze: '#535c50', hz: .17, mote: '#cfdda2', shade: '21,24,28' },
    cave: { sky: ['#07040d', '#1d1428'], far: ['#1c1429', '#150e20', '#0e0917'], shape: 'rocks', haze: '#120b1d', hz: .24, mote: '#c9a27a', shade: '8,4,18' },
    sea: { sky: ['#5aa7d8', '#f5dcc0'], far: ['#6fb7d6', '#4f9cc6', '#d9c493'], shape: 'sea', haze: '#d8e8ea', hz: .1, mote: '#ffffff', shade: '20,24,60' },
    under: { sky: ['#0e3a52', '#3a8f97'], far: ['#2c7683', '#1f5b6b', '#154554'], shape: 'rocks', haze: '#2f7f88', hz: .16, mote: '#d8fbff', shade: '6,24,44' },
    wreck: { sky: ['#1a2530', '#364b4b'], far: ['#475759', '#394b4e', '#263b43'], shape: 'bulkhead', haze: '#3a5152', hz: .1, mote: '#b2c6bd', shade: '12,21,31' },
    sky: { sky: ['#5aa7e8', '#e8f4ff'], far: ['#d6e9f8', '#c2dcf2', '#aecdea'], shape: 'clouds', haze: '#e6f2fb', hz: .12, mote: '#ffffff', shade: '30,40,80' },
    city: { sky: ['#141226', '#3a3358'], far: ['#2f2a4a', '#241f3b', '#1a162c'], shape: 'rocks', haze: '#2a2442', hz: .12, mote: '#ffd98a', shade: '10,8,24' },
    lab: { sky: ['#232142', '#5a5690'], far: ['#4a4678', '#3b3863', '#2d2a4e'], shape: 'wall', haze: '#3a3764', hz: .1, mote: '#cfe4ff', shade: '14,12,34' },
    space: { sky: ['#05040d', '#1d1838'], far: ['#1a1531', '#130f26', '#0c091a'], shape: 'rocks', haze: '#120e24', hz: .14, mote: '#ffd0ea', shade: '6,4,16' },
    mars: { sky: ['#c98a5e', '#f3cf9c'], far: ['#c9835a', '#ad6644', '#8c4c34'], shape: 'hills', haze: '#d99c6c', hz: .14, mote: '#ffe3b8', shade: '50,20,16' },
    room: { sky: ['#241726', '#4a3036'], far: ['#4a3036', '#3c2630', '#2e1d29'], shape: 'wall', haze: '#2a1b2a', hz: .1, mote: '#ffe0a8', shade: '20,10,24' },
  };
  function moodOf(m, A) {
    const id = m.id || '', by = [[/^s2_(wreck|subin)$/, 'wreck'], [/^s2_/, 'under'], [/^s3_(base|range|under|fuel|lab|oldlab|research|doors|hall|ash|incin)/, 'lab'], [/^s4_(midair|undercloud|windroad|nest)/, 'sky'], [/^s4_/, 'city'], [/^s5_(giant|stars|launch|white)/, 'space'], [/^s5_/, 'lab'], [/^s6_(crater|plain)/, 'mars'], [/^s6_(station|orbit|tower)/, 'space'], [/^s7_/, 'space']].find(([re]) => re.test(id)); if (by) return by[1];
    const d = m.def || {}; if (d.battleMood && MOOD[d.battleMood]) return d.battleMood; const c = {}; const add = (k, n) => { c[k] = (c[k] || 0) + n; }, ci = Math.floor(A.x / T), cj = Math.floor(A.y / T);
    for (let j = cj - 12; j < cj + 3; j++) for (let i = ci - 9; i <= ci + 9; i++) { const n = i < 0 || j < 0 || i >= m.w || j >= m.h ? '' : m.ground[j * m.w + i]; if (/cave|tunnel|rubble|metal/.test(n)) add('cave', 1); else if (/thicket|forest|leaves/.test(n)) add('forest', 1); else if (/^sea|sand/.test(n)) add('sea', 1.3); else if (/wood_|glass/.test(n)) add('room', 1); else if (n) add('village', .8); }
    return Object.keys(c).sort((a, b) => c[b] - c[a])[0] || 'forest';
  }
  // 먼 배경 한 겹. 가로 640에서 이어진다
  function silhouette(shape, col, k, seed) {
    const h = 150, x = mk(VW, h), r = U.rng(seed), base = [66, 88, 112][k]; x.fillStyle = col; const put = (X, y, w, hh) => { for (const o of [0, -VW, VW]) x.fillRect(Math.round(X + o), Math.round(y), Math.max(1, Math.round(w)), Math.round(hh)); };
    if (shape === 'pines') { for (let i = 0; i < [54, 34, 22][k]; i++) { const X = r() * VW, H = [40, 62, 92][k] * (.7 + r() * .6), W = H * .36, top = base + 14 - H; if (r() < .66) { for (let y = 0; y < H; y += 2) { const tier = (y / H * 5) % 1; put(X - W * (.15 + y / H * .7 + tier * .22) / 1.3, top + y, W * (.3 + y / H * 1.4 + tier * .44) / 1.3, 2); } } else for (let y = -W; y < W; y += 2) { const q = Math.sqrt(W * W - y * y) * (1 + .12 * Math.sin(y * .7 + i)); put(X - q, top + W + y, q * 2, 2); } put(X - 2, top + H * .5, 4, H); } put(0, base + 6, VW, h); }
    else if (shape === 'hills') { const p1 = r() * 6, p2 = r() * 6; for (let i = 0; i < VW; i += 2) { const a = i / VW * 2 * PI, y = base - 18 - Math.sin(a + p1) * [16, 12, 6][k] - Math.sin(a * 3 + p2) * [6, 7, 5][k]; put(i, y, 2, h); } if (k) for (let i = 0; i < 26; i++) { const X = r() * VW, R = 5 + r() * 7 * k, y0 = base - 14 - r() * 6; for (let y = -R; y < R; y += 2) { const q = Math.sqrt(R * R - y * y); put(X - q, y0 + y, q * 2, 2); } } }
    else if (shape === 'rocks') { for (let i = 0; i < VW; i += 4) { const y = base - 30 - U.smooth(i / 34, k * 9, seed) * 44; put(i, Math.floor(y / 3) * 3, 4, h); } if (k < 2) for (let i = 0; i < 16; i++) { const X = r() * VW, H = 20 + r() * 40, W = 5 + r() * 8; for (let y = 0; y < H; y += 2) put(X - W * (1 - y / H), y, 2 * W * (1 - y / H), 2); } }
    else if (shape === 'sea') { if (k < 2) put(0, base - [4, 0][k] + 8, VW, h); else for (let i = 0; i < VW; i += 2) put(i, base + 2 - Math.sin(i / VW * 4 * PI) * 3, 2, h); }
    else if (shape === 'clouds') {
      for (let i = 0; i < 13; i++) {
        const X = r() * VW, Y = base - 26 + r() * 43, width = 20 + r() * 65;
        for (let n = 0; n < 4; n++) {
          const rx = width * (.32 + r() * .28), ry = 6 + k * 2 + r() * 7;
          const center = X + n * width * .29, top = Y - r() * 9;
          for (let y = -Math.floor(ry); y <= ry; y += 3) {
            const span = Math.sqrt(Math.max(0, 1 - (y / ry) ** 2)) * rx;
            put(center - span, top + y, span * 2, 3);
          }
        }
      }
      if (k === 2) for (const [X, Y, width] of [[97, 80, 69], [369, 62, 94], [558, 94, 44]]) {
        x.fillStyle = '#8297a9'; put(X, Y, width, 4);
        x.fillStyle = '#9babae';
        for (let row = 0; row < 7; row++) put(X + row * 3, Y + 4 + row * 3, width - row * 7, 3);
      }
    }
    else if (shape === 'bulkhead') {
      put(0, 0, VW, h);
      if (k === 2) {
        for (let X = 0; X < VW; X += 128) {
          x.fillStyle = '#46595a'; put(X + 4, 27, 120, 101);
          x.fillStyle = '#2d4249'; put(X + 8, 33, 112, 88);
          x.fillStyle = '#688078';
          for (const n of [15, 111]) for (const y of [36, 113]) put(X + n, y, 3, 3);
          x.fillStyle = '#364d53'; put(X + 12, 46, 104, 35);
          x.fillStyle = '#3f5559'; put(X + 12, 46, 104, 3);
        }
        x.fillStyle = '#20343e'; put(0, 16, VW, 5); put(0, 97, VW, 5);
        x.fillStyle = '#586b68'; put(0, 103, VW, 2);
      }
    }
    else if (shape === 'wall') {
      put(0, 0, VW, h);
      if (k === 2) {
        x.fillStyle = '#292740';
        for (let p = 0; p < VW; p += 80) { put(p, 18, 2, h - 18); put(p + 5, 56, 70, 2); }
        x.fillStyle = '#1e1d32'; put(0, 21, VW, 7); put(0, 32, VW, 3);
        for (let p = 32; p < VW; p += 160) {
          x.fillStyle = '#232239'; put(p, 40, 36, 11);
          x.fillStyle = '#c6bba3'; put(p + 4, 46, 28, 4);
        }
      }
    } else put(0, 0, VW, h);
    return x.canvas;
  }
  // 타일과 소품 그림판은 캔버스에 한 번 옮겨 두고 쓴다. 그림 파일에서 조각을 수천 번 떼면 그때마다 크게 느려진다
  const probe = mk(1, 1);
  const glows = new Map();
  function glow(c, need = 128) { let N = 128; while (N < need) N *= 2; const id = c + N, h = N / 2; let q = glows.get(id); if (!q) { const x = mk(N, N), r = x.createRadialGradient(h, h, 0, h, h, h); r.addColorStop(0, c); r.addColorStop(.4, c + '88'); r.addColorStop(1, c + '00'); x.fillStyle = r; x.fillRect(0, 0, N, N); q = x.canvas; glows.set(id, q); } return q; }

  // 둥근 그림자는 한 장을 늘려 쓴다. 길을 따라 칠하는 타원보다 훨씬 빠르다
  const discs = new Map(), disc = (b, rgb, x, y, rx, ry, a) => { let N = 96; while (N < rx * 2 || N < ry * 2) N *= 2; const id = rgb + N; let c = discs.get(id); if (!c) { const q = mk(N, N); q.fillStyle = `rgb(${rgb})`; q.beginPath(); q.arc(N / 2, N / 2, N / 2 - 1, 0, 2 * PI); q.fill(); c = q.canvas; discs.set(id, c); } const o = b.globalAlpha; b.globalAlpha = a; b.drawImage(c, x - rx, y - ry, rx * 2, ry * 2); b.globalAlpha = o; };
  class Scene {
    // A: 로봇이 서 있는 땅과 싸움터(BVMath.field), foe: 배경에서 뺄 물건
    constructor(w, A, foe, mood) {
      this.w = w; this.m = w.map; this.A = A; this.mood = mood || moodOf(w.map, A); this.q = MOOD[this.mood]; this.x0 = Math.floor(A.x / T) - (COLS >> 1); this.y0 = Math.floor(A.y / T) - NORTH; this.shots = new Map(); this.retry = 0; this.foe = foe;
      const replacement = this.q.ground;
      this.ground = replacement ? this.m.ground.map((tile, i) =>
        RW.TileKinds[tile] === 0 && this.m.solid[i] === 0 && !/^(bridge|deck|canal|grass|flowers|tallgrass)/.test(tile) ? replacement : tile
      ) : this.m.ground;
      const d = RW.BACKDROPS || {}; this.art = (mood ? d[mood] : d[w.map.id] || d[this.mood]) || null; this.far = this.art ? [] : this.q.far.map((c, k) => silhouette(this.q.shape, c, k, 11 + k * 7)); this.tex = new Map(); this.job = this.work();
    }
    // 준비 일감. next() 한 번이 작은 한 조각이다: 바닥 타일 → 세울 것 모으기 → 장면별 그림 한 장씩
    *work() { yield* this.floor(); this.now = null; this.stand(this.foe); yield; for (const n of [0, 3, 1, 2]) yield* this.shoot(n); this.done = true; }
    pump(n) { const had = this.job; while (n-- > 0 && this.job) if (this.job.next().done) this.job = null; if (had && this.now) { probe.drawImage(this.now, 0, 0, 1, 1, 0, 0, 1, 1); } }
    // 이 장면이 지금 필요하다. 아직이면 남은 일을 마저 한다
    need(name) { for (let i = 0; i < 4000 && this.job && !this.shots.has(name); i++) if (this.job.next().done) this.job = null; return this.shots.get(name); }
    // 그림이 늦게 도착했으면 잠시 뒤 다시 굽는다(보이는 그림은 다 될 때까지 옛것을 쓴다)
    again() { if (this.late && !this.job && this.retry < 6 && ++this.wait > 30) { this.wait = 0; this.retry++; this.tex.clear(); this.job = this.work(); } }
    *floor() {
      const m = this.m, TL = RW.TILES, W = COLS * T, H = (NORTH + SOUTH) * T; this.f = this.f || mk(W, H); const x = this.f; x.fillStyle = '#0d0813'; x.fillRect(0, 0, W, H); this.late = false; this.wait = 0; this.now = x.canvas;
      if (m.bg) { const i = RW.Img.get(m.bg); if (i) x.drawImage(i, -this.x0 * T, -this.y0 * T); else this.late = true; return; }
      const at = (i, j) => this.ground[U.clamp(j, 0, m.h - 1) * m.w + U.clamp(i, 0, m.w - 1)], get = (i, j) => { const q = at(i, j); return q === 'thicket' ? 'forest' : q; };
      const put = (nm, i, j) => { const a = TL.anim[nm] || (TL.edged[nm] === 'water' ? TL.anim.water : null); if (a) nm = a[0]; const q = RW.tileCell(nm, i, j), s = q && RW.Img.get((TL.sheetOf && TL.sheetOf[nm]) || TL.src); if (q && !s) this.late = true; if (s) x.drawImage(s, q[0] * T, q[1] * T, T, T, (i - this.x0) * T, (j - this.y0) * T, T, T); };
      for (let j = this.y0; j < this.y0 + NORTH + SOUTH; j++) { yield; for (let i = this.x0; i < this.x0 + COLS; i++) {
        const nm = get(i, j); if (!nm) continue;
        if (nm === 'sky' && this.mood === 'sky') {
          const left = (i - this.x0) * T, top = (j - this.y0) * T;
          x.fillStyle = '#90b4cb'; x.fillRect(left, top, T, T);
          const texture = U.smooth(i / 4.5, j / 2.8, 43);
          if (texture > .39) {
            x.globalAlpha = Math.min(.8, (texture - .39) * 1.4);
            x.fillStyle = '#d7e3e4'; x.fillRect(left, top, T, T); x.globalAlpha = 1;
          }
          continue;
        }
        if (/^bridge/.test(nm)) put(m.dark ? 'pit' : 'water', i, j); else if (nm === 'lily') put('water', i, j); else if (/^rubble/.test(nm)) put(/cave|tunnel|greedy/.test(m.id) ? 'cave_floor' : 'grass', i, j); for (const l of RW.tileLayers(get, i, j)) put(l, i, j);
        const inside = i >= 0 && j >= 0 && i < m.w && j < m.h, o = inside && m.over[j * m.w + i]; if (o && o !== 'ladder') put(o, i, j); if (at(i, j) === 'thicket') { x.fillStyle = 'rgba(18,14,40,.14)'; x.fillRect((i - this.x0) * T, (j - this.y0) * T, T, T); }
      } }
      for (const k of m.decks || []) for (let j = Math.floor(k.y / T); j < (k.y + k.h) / T; j++) for (let i = Math.floor(k.x / T); i < (k.x + k.w) / T; i++) if (k.tile) put(k.tile, i, j);
      for (const p of m.props) if ((FLAT.has(p.name) || (RW.PROPS[p.name] || {}).flat) && RW.PROPS[p.name]) { const d = RW.PROPS[p.name], i = RW.Img.get(d.src); if (i) x.drawImage(i, ...d.rect, p.x - d.anchor[0] - this.x0 * T, p.y - d.anchor[1] - this.y0 * T, d.rect[2], d.rect[3]); }
    }
    // 세울 것 모으기. 가까운 시점에서는 둘 사이를 비우고(lane), 앞쪽 좌우에 남은 것은 화면 가장자리의 틀이 된다.
    // 넓은 시점에서는 막는 바위와 나무를 빼 둔다(ob). 그것들은 아론과 앞뒤가 바뀌므로 배우와 함께 그린다
    stand(foe) {
      const F = this.A, A = { x: F.x, y: F.y + M.GAP }, m = this.m, L = [], lane = M.HALF + 12, ob = new Set((F.obstacles || []).filter(o => !o.tile).map(o => o.px + ',' + o.py)); let n = 0;
      const add = (d, x, y, wall, e, nm) => { if (!d) return; const far = A.y - y, hw = d.rect[2] / 2, dx = Math.abs(x - A.x) - hw * .8; if (far < -150 || far > 900 || Math.abs(x - A.x) > 860) return; const hide = far < -46 || far < M.GAP + 10 && dx < lane || far < 30 && dx < lane + 26, off = ob.has(x + ',' + y) || y > F.y + 158 && dx < 170 || d.rect[3] > 60 && y > F.y - 60 && dx < 112; if (hide && off) return; if (wall && far > 420 && (n++ & 1)) return; L.push({ y, x, d, e, hide, off, nm: nm || '', D: 0, i: L.length }); };
      for (const p of m.props) if (!FLAT.has(p.name) && !(RW.PROPS[p.name] || {}).flat) add(RW.PROPS[p.name], p.x, p.y, p.wall, null, p.name);
      for (const e of this.w.ents) { if (e === foe || e.hidden || e.gone || e.kind === 'robot' || e.kind === 'npc') continue; const a = RW.View && RW.View.artOf(e, this.w); if (a && a.prop && !(a.gate && e.open)) add(RW.PROPS[a.prop], e.x, e.y, false, e); }
      this.items = L; const r = { x0: Math.max(0, this.x0 + 4), y0: Math.max(0, this.y0), x1: Math.min(m.w, this.x0 + COLS - 4), y1: Math.min(m.h, Math.ceil(A.y / T) + 3) }; this.walls = M.walls(m, r).filter(q => q.nm !== 'void');
    }
    wallTex(nm, side) {
      const k = nm + side; let t = this.tex.get(k); if (t) return t; const base = nm.replace(/_(top|face|one|base)$/, ''), I = RW.TILES.index, has = q => I[q] ? q : null;
      const cave = /^cave/.test(nm), tall = cave || /wall|top$/.test(nm) ? 3 : /base$/.test(nm) ? 2 : 1, body = has(base + '_face') || has(nm), foot = has(base + '_base') || body, one = has(base + '_one') || body; const x = mk(4 * T, tall * T);
      for (let i = 0; i < 4; i++) for (let j = 0; j < tall; j++) { const q = tall === 1 ? one : j === tall - 1 ? foot : body, c = q && RW.tileCell(q, i + (tall - j), 0), s = c && RW.Img.get((RW.TILES.sheetOf && RW.TILES.sheetOf[q]) || RW.TILES.src); if (s) x.drawImage(s, c[0] * T, c[1] * T, T, T, i * T, j * T, T, T); }
      if (tall === 3) { const q = x.createLinearGradient(0, 0, 0, tall * T); q.addColorStop(0, `rgba(${this.q.shade},.92)`); q.addColorStop(.6, `rgba(${this.q.shade},.2)`); q.addColorStop(1, `rgba(${this.q.shade},.12)`); x.fillStyle = q; x.fillRect(0, 0, 4 * T, tall * T); }
      if (side !== 's') { x.fillStyle = `rgba(${this.q.shade},${side === 'e' ? .3 : .5})`; x.fillRect(0, 0, 4 * T, tall * T); } t = { c: x.canvas, n: tall }; this.tex.set(k, t); return t;
    }
    // 장면 한 장: 가장자리에 여유(MX, MY)를 두어 흔들림과 좌우 따라가기는 그림을 옮기는 것으로 끝낸다
    *shoot(n) {
      const k = STEP[n], sh = M.mix(M.SHOTS.menu, M.SHOTS.enemy, k), cam = M.camera(this.A, sh), x = mk((VW + MX * 2) * K, (VH + MY * 2) * K); x.setTransform(K, 0, 0, K, MX * K, MY * K); this.now = x.canvas; yield* this.paint(x, cam, sh, n > 0); const P = (X, d) => M.project(cam, M.world(this.A, X, d, sh)), c = P(0, 1), a = P(n ? 0 : -.72, .1), p = P(.85, 0), g2 = P(0, .5);
      this.light(x, cam, n ? [{ x: g2.x, y: g2.y - 20 * g2.s, r: 250 * g2.s, a: .82 }, { x: c.x, y: c.y - 28 * c.s, r: 90 * c.s }] : [{ x: c.x, y: c.y - 28 * c.s, r: 92 * c.s }, { x: a.x, y: a.y - 26 * a.s, r: 62 * a.s, a: .85 }, { x: p.x, y: p.y - 24 * p.s, r: 50 * p.s, a: .7 }]); yield; this.vignette(x, .7); this.shots.set(n, { c: x.canvas, cam, sh }); yield;
    }
    vignette(b, k) { const q = b.createRadialGradient(320, 168, 140, 320, 180, 410); q.addColorStop(0, 'rgba(12,6,24,0)'); q.addColorStop(1, `rgba(12,6,24,${.72 * k})`); b.fillStyle = q; b.fillRect(-MX, -MY, VW + MX * 2, VH + MY * 2); }
    // k 0(가까움)~1(넓음). 구워 둔 이웃한 두 장을 지금 카메라에 맞춰 늘여 겹친다. 넓은 쪽이 바탕이다
    draw(b, k, cam, sh, still) {
      const one = (q, al) => { const w = M.warp(this.A, q.cam, q.sh, cam, sh); if (Math.abs(w.kx - 1) < .002 && Math.abs(w.ky - 1) < .002) { w.kx = w.ky = 1; w.x = Math.round(w.x * 2) / 2; w.y = Math.round(w.y * 2) / 2; } if (w.kx > 1) { w.x = Math.round(320 - (320 - w.x) / w.kx); w.kx = 1; } if (w.ky > 1) { w.y = Math.round(170 - (170 - w.y) / w.ky); w.ky = 1; } b.globalAlpha = al; b.drawImage(q.c, w.x - MX * w.kx, w.y - MY * w.ky, (VW + MX * 2) * w.kx, (VH + MY * 2) * w.ky); }; let i = 0; while (i < 2 && k > STEP[i + 1]) i++; const t = U.clamp((k - STEP[i]) / (STEP[i + 1] - STEP[i]), 0, 1);
      if (t <= .001 || t >= .999 || still) one(this.need(t < .5 ? i : i + 1), 1); else { one(this.need(i + 1), 1); one(this.need(i), 1 - t); } b.globalAlpha = 1;
    }
    *paint(b, cam, sh, wide) {
      let n = 0;
      const q = this.q, hy = cam.hy, A = this.A, sky = b.createLinearGradient(0, 0, 0, Math.max(20, hy + 20)); sky.addColorStop(0, q.sky[0]); sky.addColorStop(1, q.sky[1]); b.globalAlpha = 1; b.fillStyle = sky; b.fillRect(-MX, -MY, VW + MX * 2, hy < -40 ? VH + MY * 2 : hy + 40 + MY);
      const pan = (cam.x - A.x), lay = (img, par, y, w, h) => { let x = -((pan * par * 2) % w); while (x > -MX) x -= w; for (; x < VW + MX; x += w) b.drawImage(img, Math.round(x), Math.round(y), w, h); };
      if (this.art) for (const a of this.art) { const i = RW.Img.get(a.src); if (i) lay(i, a.par || .2, hy + (a.y || 0) - (a.h || i.height), a.w || i.width, a.h || i.height); else this.late = true; }
      else this.far.forEach((c, k) => lay(c, .1 + k * .12, hy - [66, 88, 112][k] + 8 + k * 2, VW, 150));
      // 바닥: 화면 가로 줄마다 그 줄이 비추는 땅 한 줄을 늘려 그린다
      const F = this.f.canvas, fx = this.x0 * T, fy = this.y0 * T, st = 1 / K, ymax = VH + MY, top = hy + cam.h * cam.f / (wide ? 1500 : 900);
      // 가까운 땅은 늘리지 않는다. 로봇 발밑을 제자리에 맞추고 거기서부터 땅 한 줄이 화면 한 줄이다. 먼 땅은 원근대로 줄인다
      const foot = M.project(cam, A), near = y => A.y + y - foot.y, land = y => Math.min(M.row(cam, y).y, near(y));
      const y0 = Math.max(-MY, Math.ceil(top * K) / K), at = y => Math.floor((y > foot.y ? near(y) : land(y)) - fy); // 같은 땅 줄을 비추는 화면 줄은 한 번에 그린다
      for (let y = y0; y < ymax;) { const sy = at(y + st / 2); let e = y + st; while (e < ymax && at(e + st / 2) === sy) e += st; const hh = e - y, r = M.row(cam, y + hh / 2), Y = y; if (r.s > 1) { r.s = 1; r.x0 = Math.round(cam.x) - VW / 2; r.w = VW; } y = e; if (++n % 40 === 0) yield; if (sy < 0 || sy >= F.height) continue; let sx = r.x0 - fx - MX / r.s, sw = r.w + 2 * MX / r.s, dx = -MX, dw = VW + MX * 2; if (sx < 0) { dx -= sx * r.s; dw += sx * r.s; sw += sx; sx = 0; } if (sx + sw > F.width) { const o = sx + sw - F.width; sw -= o; dw -= o * r.s; } if (sw > 0) b.drawImage(F, sx, sy, sw, 1, dx, Y, dw, hh); }
      const fog = b.createLinearGradient(0, hy, 0, hy + 70), hz = parseInt(q.haze.slice(1), 16), rgb = `${hz >> 16},${hz >> 8 & 255},${hz & 255}`; fog.addColorStop(0, `rgba(${rgb},.95)`); fog.addColorStop(.35, `rgba(${rgb},.4)`); fog.addColorStop(1, `rgba(${rgb},0)`); b.fillStyle = fog; b.fillRect(-MX, hy, VW + MX * 2, 70); yield; const mist = wide ? q.hz * .45 : q.hz;
      // 세우기: 먼 것부터, 사이사이에 공기를 한 겹씩
      let L = []; for (const p of this.items) { if (wide ? p.off : p.hide) continue; const c = M.project(cam, p); if (!c || c.s > 6) continue; c.s = Math.min(1, c.s); const w = p.d.rect[2] * c.s; p.sx = c.x - p.d.anchor[0] * c.s; if (p.sx > VW + MX || p.sx + w < -MX) continue; p.D = c.D; p.c = c; p.box = { x: p.sx, y: c.y - p.d.anchor[1] * c.s, w, h: p.d.rect[3] * c.s, thin: !/^tree|^blossom/.test(p.nm) || /big/.test(p.nm), p }; L.push(p); }
      M.order(L); L = M.cull(L.map(p => p.box)).map(q => q.p);
      for (const v of this.walls) { if (v.y > this.A.y + (wide ? sh.gap + 10 : M.GAP + 6)) continue; const D = cam.y - v.y + (v.k === 's' ? 0 : -T / 2); if (D < 12 || D > 1500) continue; L.push({ D: D + (v.k === 's' ? 0 : .5), wall: v }); }
      M.order(L); const air = [620, 440, 320, 250]; let k = 0; const D1 = cam.D + sh.gap;
      for (const p of L) { if (++n % 7 === 0) yield; while (k < air.length && p.D < D1 + air[k] - 200) { const y = cam.hy + cam.h * cam.f / (D1 + air[k] - 200); b.fillStyle = `rgba(${rgb},${mist})`; b.fillRect(-MX, -MY, VW + MX * 2, y + MY); k++; } if (p.wall) this.wall(b, cam, p.wall); else this.prop(b, p); }
    }
    solid(b, cam, o, al, shake) { const d = RW.PROPS[o.prop], c = d && M.project(cam, { x: o.px, y: o.py }); if (!c) return null; c.s = Math.min(1, c.s); b.globalAlpha = al; const q = { d, c, sx: c.x - d.anchor[0] * c.s + shake }; if (al < 1) { const i = RW.Img.get(d.src); if (i) b.drawImage(i, d.rect[0], d.rect[1], d.rect[2], d.rect[3], q.sx, c.y - d.anchor[1] * c.s, d.rect[2] * c.s, d.rect[3] * c.s); } else this.prop(b, q); b.globalAlpha = 1; return q; }
    prop(b, p) { const d = p.d, i = RW.Img.get(d.src), c = p.c; if (!i) { this.late = true; return; } const s = c.s; if (d.rect[2] > 14) { const rw = (d.solid ? d.solid[2] * .62 : d.rect[2] * .4) * s; disc(b, this.q.shade, c.x + rw * .28, c.y - 1.5 * s, rw * 1.25, Math.max(1, rw * .22), .26); } b.drawImage(i, d.rect[0], d.rect[1], d.rect[2], d.rect[3], Math.round(p.sx), Math.round(c.y - d.anchor[1] * s), d.rect[2] * s, d.rect[3] * s); }
    wall(b, cam, v) {
      const t = this.wallTex(v.nm, v.k), hh = t.n * T;
      if (v.k === 's') { const c = M.project(cam, v); if (!c) return; const s = Math.min(1, c.s), N = Math.ceil(v.n * c.s / s); for (let i = 0; i < N; i++) { const x = Math.round(c.x + i * T * s); if (x > VW + MX || x + T * s < -MX) continue; b.drawImage(t.c, ((v.x / T + i) % 4) * T, 0, T, hh, x, Math.round(c.y - hh * s), s < 1 ? Math.min(T, Math.ceil(T * s)) : T, hh * s); } return; }
      if (v.k === 'e' ? cam.x <= v.x : cam.x >= v.x) return; const n = Math.max(12, cam.y - v.y - T), f = cam.y - v.y; if (f < 13) return; // n 가까운 쪽 깊이, f 먼 쪽 깊이
      const X = v.x - cam.x, xa = VW / 2 + X * cam.f / n, xb = VW / 2 + X * cam.f / f, lo = Math.max(-MX, Math.min(xa, xb)), hi = Math.min(VW + MX, Math.max(xa, xb)), st = Math.max(1 / K, 1), u0 = (((v.y / T) % 4) + 4) % 4 * T;
      for (let x = Math.floor(lo); x < hi; x += st) { const D = X * cam.f / (x + st / 2 - VW / 2); if (!(D >= n - .5 && D <= f + .5)) continue; const y = cam.hy + cam.h * cam.f / D, s = Math.min(1, cam.f / D), slow = D * D < Math.abs(X) * cam.f, u = slow ? ((x % T) + T) % T : U.clamp(Math.floor(f - D), 0, 31); b.drawImage(t.c, Math.min(127, u0 + u), 0, 1, hh, x, Math.round(y - hh * s), 1, hh * s); }
    }
    // 어두운 맵: 등불, 아론, 로봇 둘레만 밝다. 밝은 숲과 마을: 나무 사이로 비껴드는 빛
    light(b, cam, spots) {
      const m = this.m, W = VW + MX * 2, H = VH + MY * 2; if (m.dark) {
        const d = mk(W, H); d.fillStyle = `rgba(12,6,28,${Math.min(.8, m.dark + .06)})`; d.fillRect(0, 0, W, H); d.globalCompositeOperation = 'destination-out'; const hole = (x, y, r, a, sq = 1) => { d.globalAlpha = a; d.drawImage(glow('#ffffff', r * 2), x + MX - r, y + MY - r * sq, r * 2, r * 2 * sq); };
        const L = (m.lights || []).map(l => [l, M.project(cam, l, 24)]).filter(q => q[1] && q[1].s < 5); for (const [l, c] of L) hole(c.x, c.y, l.r * c.s, .9, .8); for (const s of spots) hole(s.x, s.y, s.r, s.a === undefined ? 1 : s.a); b.drawImage(d.canvas, -MX, -MY, W, H);
        b.globalCompositeOperation = 'lighter'; b.globalAlpha = .2; for (const [l, c] of L) { const r = l.r * .7 * c.s; b.drawImage(glow(l.color || '#ffcf7a', r * 2), c.x - r, c.y - r, r * 2, r * 2); } b.globalAlpha = 1; b.globalCompositeOperation = 'source-over';
      } else if (this.mood === 'forest' || this.mood === 'village') { b.globalCompositeOperation = 'lighter'; b.fillStyle = 'rgba(255,233,160,.045)'; for (let i = 0; i < 4; i++) { const x = 60 + i * 150, w = 26 + i % 2 * 22; b.beginPath(); b.moveTo(x, -MY); b.lineTo(x + w, -MY); b.lineTo(x + w + 150, 300); b.lineTo(x + 70, 300); b.closePath(); b.fill(); } b.globalCompositeOperation = 'source-over'; }
    }
  }
  Scene.glow = glow; Scene.disc = disc; Scene.mk = mk; Scene.MOOD = MOOD; RW.BVScene = Scene;
})(globalThis);
