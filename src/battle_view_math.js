// 전투 시점의 계산: 원근 투영, 설 자리, 벽 세우기, 돌입 타이밍. DOM을 쓰지 않는다.
// 전투 평면: x는 좌우 -1~1, d는 깊이 0(아론)~1(로봇). 땅 위의 px로 옮겨 그 맵의 타일 위에 그대로 얹는다.
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, T = 32, VW = 640, VH = 360;
  const GAP = 84, HALF = 62; // 가까운 시점에서 아론과 로봇 사이, 좌우 폭의 절반(땅 px)
  const ease = t => t * t * (3 - 2 * t), out3 = t => 1 - Math.pow(1 - t, 3), in3 = t => t * t * t;
  const M = RW.BVMath = {
    GAP, HALF, VW, VH, DMAX: 1.35, ease, out3, in3,
    // sa, sb: 아론(d 0)·로봇(d 1) 자리의 확대율, feet: d 0의 화면 y, hy: 지평선, dx: 카메라 좌우, gap·half: d 1과 x 1이 땅 몇 px인가
    // enemy는 뒤와 위로 물러난 넓은 시점. 지평선이 화면 위로 벗어나 땅이 넓게 내려다보인다
    SHOTS: {
      menu: { sa: 3.6, sb: 2.6, feet: 318, hy: 92, dx: 0, gap: GAP, half: HALF },
      aim: { sa: 4.05, sb: 2.95, feet: 352, hy: 92, dx: 4, gap: GAP, half: HALF },
      enemy: { sa: 1.42, sb: 1.12, feet: 336, hy: -300, dx: 0, gap: 185, half: 210 },
    },
    // F는 로봇이 서 있는 땅. 시점이 물러나도 로봇은 그 자리에 있고 아론이 물러선다
    world: (F, x, d, s = M.SHOTS.menu) => ({ x: F.x + x * s.half, y: F.y + (1 - d) * s.gap }),
    // 두 자리의 확대율에서 초점 거리와 카메라 자리를 되짚는다
    camera(F, s, ox = 0) { const f = s.gap / (1 / s.sb - 1 / s.sa), D = f / s.sa; return { x: F.x + (s.dx || 0) + ox, y: F.y + s.gap + D, h: (s.feet - s.hy) / s.sa, f, hy: s.hy, D }; },
    // 땅에 그린 원이 화면에서 얼마나 납작한가
    flat: (c, s) => c.h * s / c.f,
    // 구운 그림 q(제 카메라)를 지금 카메라에 맞춰 늘이는 법: 로봇 자리와 앞줄이 함께 맞는다
    warp(F, q, qs, cam, s) { const P = (c, sh, d) => this.project(c, this.world(F, 0, d, sh)), a1 = P(q, qs, 1), b1 = P(cam, s, 1), row = y => this.project(cam, { x: F.x, y }), y0 = F.y + 40, a0 = this.project(q, { x: F.x, y: y0 }), b0 = row(y0), kx = b1.s / a1.s, ky = (b0.y - b1.y) / (a0.y - a1.y); return { kx, ky, x: b1.x - a1.x * kx, y: b1.y - a1.y * ky }; },
    project(c, p, z = 0) { const D = c.y - p.y; if (D < 8) return null; const s = c.f / D; return { x: VW / 2 + (p.x - c.x) * s, y: c.hy + (c.h - z) * s, s, D }; },
    // 화면의 가로 줄 하나에 놓이는 땅: 왼쪽 끝 x0, 폭 w, 세로 자리 y
    row(c, y) { if (y <= c.hy + .01) return null; const D = c.h * c.f / (y - c.hy), s = c.f / D; return { y: c.y - D, x0: c.x - VW / 2 / s, w: VW / s, s, D }; },
    mix(a, b, t) { const o = {}; for (const k in a) o[k] = a[k] + (b[k] - a[k]) * t; return o; },
    order: a => a.sort((p, q) => q.D - p.D || (p.i || 0) - (q.i || 0)),

    // 이 자리에 로봇이 섰을 때 싸움터를 막는 것들. lane은 가까운 시점의 좁은 길, wide는 넓은 땅
    cost(m, F) {
      const W = this.SHOTS.enemy, tiles = (x0, y0, x1, y1) => { let n = 0; for (let j = Math.floor(y0 / T); j <= Math.floor(y1 / T); j++) for (let i = Math.floor(x0 / T); i <= Math.floor(x1 / T); i++) if (i < 0 || j < 0 || i >= m.w || j >= m.h || m.solid[j * m.w + i]) n++; return n; }, x0 = F.x - HALF - 14, x1 = F.x + HALF + 14, y0 = F.y - 18, y1 = F.y + GAP + 12;
      let block = 0; for (const b of m.blocks) if (b.x < x1 && b.x + b.w > x0 && b.y < y1 && b.y + b.h > y0) block++;
      return { solid: tiles(x0, y0, x1, y1), block, wide: tiles(F.x - W.half, F.y - .35 * W.gap, F.x + W.half, F.y + W.gap) };
    },
    // 로봇이 서 있던 곳 가까이에서 가장 트인 자리와, 그 땅의 크기와 막는 것들. 규칙과 화면이 함께 쓴다
    field(m, p, reach = 7) {
      let F = { x: p.x, y: p.y }, bs = 1e9; for (let j = -reach; j <= reach; j++) for (let i = -reach; i <= reach; i++) { const q = { x: p.x + i * 16, y: p.y + j * 16 }, near = Math.hypot(i, j) * .7; if (near >= bs) continue; const c = this.cost(m, q), s = c.solid * 9 + c.block * 7 + c.wide * 1.1 + near; if (s < bs) { bs = s; F = q; } }
      const { half, gap } = this.SHOTS.enemy, L = [], at = (X, Y) => ({ x: (X - F.x) / half, d: 1 - (Y - F.y) / gap }), inside = (q, r, rd) => Math.abs(q.x) < 1 + r && q.d > -rd && q.d < this.DMAX + rd;
      for (const b of m.blocks) { if (!b.prop || b.edge || b.w > 200) continue; const q = at(b.x + b.w / 2, b.y + b.h / 2), r = b.w / 2 / half, rd = b.h / 2 / gap; if (!inside(q, r, rd)) continue; let P = null, bd = 60; for (const e of m.props || []) if (e.name === b.prop) { const z = Math.hypot(e.x - b.x - b.w / 2, e.y - b.y - b.h / 2); if (z < bd) { bd = z; P = e; } } L.push({ x: q.x, d: q.d, r, rd, prop: b.prop, px: P ? P.x : b.x + b.w / 2, py: P ? P.y : b.y + b.h }); }
      for (let j = Math.floor((F.y - .35 * gap) / T); j <= Math.floor((F.y + gap) / T); j++) for (let i = Math.floor((F.x - half) / T); i <= Math.floor((F.x + half) / T); i++) if (i < 0 || j < 0 || i >= m.w || j >= m.h || m.solid[j * m.w + i]) { const q = at((i + .5) * T, (j + .5) * T); L.push({ x: q.x, d: q.d, r: 16 / half, rd: 16 / gap, tile: true }); }
      return { x: F.x, y: F.y, half, gap, w: 1, d: this.DMAX, obstacles: L };
    },

    WALL: /cave_|_wall|_face|_base|_one|void/, LIFT: { cave_top: 3, cave_face: 3, cave_one: 3, cave_base: 3 },
    wallAt(m, i, j) { if (i < 0 || j < 0 || i >= m.w || j >= m.h) return true; const k = j * m.w + i; return m.solid[k] === 1 && this.WALL.test(m.ground[k]); },
    // 막힌 칸의 남쪽 면(s)과 동(e)·서(w) 옆면. x,y는 땅 px, n은 칸 수
    walls(m, r) {
      const L = [], W = (i, j) => this.wallAt(m, i, j);
      for (let j = r.y0; j < r.y1; j++) for (let i = r.x0; i < r.x1; i++) {
        if (!W(i, j)) continue; const nm = m.ground[j * m.w + i] || 'void';
        if (j + 1 < m.h && !W(i, j + 1)) { const q = L[L.length - 1]; if (q && q.k === 's' && q.y === (j + 1) * T && q.x + q.n * T === i * T && q.nm === nm) q.n++; else L.push({ k: 's', x: i * T, y: (j + 1) * T, n: 1, nm }); }
        if (i + 1 < m.w && !W(i + 1, j)) L.push({ k: 'e', x: (i + 1) * T, y: j * T, n: 1, nm }); if (i > 0 && !W(i - 1, j)) L.push({ k: 'w', x: i * T, y: j * T, n: 1, nm });
      } return L;
    },

    // ---- 돌입: 멈춤 .14 → 충격 .16 → 빨려 들어감 .34 → 가까운 시점이 열림 .34 ----
    INTRO: { hold: .14, hit: .16, pull: .34, open: .34, total: .98 },
    introTotal: again => again ? .62 : .98,
    intro(t, again) {
      const I = this.INTRO, k = again ? .98 / .62 : 1; t = Math.min(t * k, I.total); const a = I.hold, b = a + I.hit, c = b + I.pull;
      const pull = U.clamp((t - b) / I.pull, 0, 1), open = U.clamp((t - c) / I.open, 0, 1), jab = U.clamp((t - a) / I.hit, 0, 1);
      return { zoom: 1 + .1 * out3(jab) + in3(pull) * 3.4 + open * .6, shake: t < a ? 0 : t < b ? (1 - jab) * 5 : 0, white: t < a ? 0 : Math.max(0, .17 * Math.sin(Math.min(1, (t - a) / .2) * Math.PI)), dim: U.clamp((t - .02) / .3, 0, 1) * .45, lines: t < b ? 0 : Math.sin(pull * Math.PI) * .8, field: t <= c ? 1 : 1 - ease(open), dolly: 1 - out3(open), ring: t < a ? 0 : U.clamp((t - a) / .5, 0, 1) };
    },

    // ---- 그림 위의 자리 ----
    spriteRect: (s, p, k) => ({ x: p.x - s.anchor[0] * k, y: p.y - s.anchor[1] * k, w: s.cell[0] * k, h: s.cell[1] * k }),
    partAt: (r, at) => ({ x: r.x + r.w * at[0], y: r.y + r.h * at[1] }),
    // 공격이 지나갈 길: 로봇 발밑에서 아론 자리까지 (먼 왼쪽, 먼 오른쪽, 가까운 오른쪽, 가까운 왼쪽)
    lane(c, A, a, d0 = 1, d1 = 0, s) { const w = (a.w || .4) / 2, P = (x, d) => this.project(c, this.world(A, x, d, s)); return [P(a.x - w, d0), P(a.x + w, d0), P(a.x + w, d1), P(a.x - w, d1)]; },
    // 먼 것부터 늘어선 네모들에서 앞의 것에 완전히 덮이는 것을 뺀다. 나무갓처럼 꽉 찬 안쪽만 가리는 것으로 친다(8px 칸)
    cull(L) {
      const C = 8, W = 92, H = 50, OX = 48, OY = 16, g2 = new Uint8Array(W * H), out = [], cell = (v, o, n) => U.clamp(Math.floor((v + o) / C), 0, n);
      for (let i = L.length - 1; i >= 0; i--) {
        const q = L[i], x0 = cell(q.x + q.w * .06, OX, W), x1 = cell(q.x + q.w * .94, OX, W - 1), y0 = cell(q.y + q.h * .04, OY, H), y1 = cell(q.y + q.h, OY, H - 1); let seen = false; for (let y = y0; y <= y1 && !seen; y++) for (let x = x0; x <= x1; x++) if (!g2[y * W + x]) { seen = true; break; } if (!seen && x1 >= x0 && y1 >= y0) continue; out.push(q);
        if (!q.thin) { const a = Math.ceil((q.x + q.w * .2 + OX) / C), b = Math.floor((q.x + q.w * .8 + OX) / C), c = Math.ceil((q.y + q.h * .14 + OY) / C), d = Math.floor((q.y + q.h * .62 + OY) / C); for (let y = Math.max(0, c); y < Math.min(H, d); y++) for (let x = Math.max(0, a); x < Math.min(W, b); x++) g2[y * W + x] = 1; }
      } return out.reverse();
    },
    // 움직인 방향 → 보는 쪽(0 앞, 1 뒤, 2 왼쪽, 3 오른쪽). 거의 안 움직이면 그대로
    facing: (vx, vd, was) => Math.hypot(vx, vd) < 6 ? was : Math.abs(vx) > Math.abs(vd) * 1.1 ? (vx < 0 ? 2 : 3) : vd > 0 ? 1 : 0,
    // 너무 붙은 표시를 서로 밀어낸다(고르는 표시가 겹치지 않게)
    spread(L, gap) { const a = L.map(p => ({ x: p.x, y: p.y })); for (let n = 0; n < 12; n++) for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) { let dx = a[j].x - a[i].x, dy = a[j].y - a[i].y, d = Math.hypot(dx, dy); if (d >= gap - .01) continue; if (d < .5) { dx = 0; dy = 1; d = 1; const k = gap / 2; a[i].y -= k; a[j].y += k; continue; } const k = (gap - d) / 2 / d; a[i].x -= dx * k; a[i].y -= dy * k; a[j].x += dx * k; a[j].y += dy * k; } return a; },
    // 위험의 모양: throw 날아온다, round 떨어지거나 솟는다, sweep 옆으로 쓴다, wave 밀려온다, lane 곧게 온다
    // 규칙(땅 px: r wide band)의 공격을 화면의 말(폭의 절반을 1로)로 옮긴 사본. 몸으로 덤비는 것은 겨눈 쪽으로 뻗는 띠로 보인다
    toView(a) {
      if (!a.shape || a.shape === 'rect' || !/^(circle|cone|ring|line)$/.test(a.shape)) return a; const H = 210, q = Object.assign({}, a); q.src = a;
      if (a.shape === 'ring') { q.r = a.r / H; q.band = (a.band || 8) * 2 / H; } else if (a.shape === 'cone') { q.shape = 'fan'; q.r = a.r / H; } else if (a.shape === 'line') q.w = a.wide / H;
      else { q.r = a.r / H; if (a.stay && a.live) { q.shape = 'trail'; q.life = 1 - a.t / a.liveT; } else if (a.body && !a.live && a.aim !== undefined) { q.shape = 'line'; q.w = 2 * a.r / H; q.x2 = a.x + Math.cos(a.aim) * 240 / H; q.d2 = a.d - Math.sin(a.aim) * 240 / 185; } else { q.shape = 'round'; q.to = undefined; } } return q;
    },
    shape: a => a.shape === 'circle' && a.solid && !a.body ? 'throw' : a.shape && a.shape !== 'rect' ? { circle: 'round', cone: 'fan' }[a.shape] || a.shape : a.to !== undefined ? 'throw' : a.round || /slam|mound|^drop|fist|rock/.test(a.kind) ? 'round' : /shock|ring|wave|bounce/.test(a.kind) || a.w >= 1.6 ? 'wave' : /sweep|tail|boom|whip|conga|scuttle/.test(a.kind) ? 'sweep' : 'lane',
    // 규칙의 부위 id → 전투용 그림의 부위 id. 정의에 art가 있으면 그것이 먼저다
    ART: { terby: { neck: 'joint', foot: 'wheel' }, dinosor: { eye: 'head', plate: 'leg' }, firut: { brow: 'eyes' }, toyrup: { tag: 'chest' }, prat: { salt: 'pot', pot: 'vine', leaf: 'flower' }, construp: { axis: 'waist', sign: 'hose' }, dicker: { drum: 'tank', nose: 'drill', tally: 'vent' }, spanner: { leg: 'leg3', eye: 'eyes', spool: 'disc' }, greedy_earth: { fist: 'arm_l', body: 'chest' } },
    partArt(id, p, s) { const q = s && s.parts || {}, a = p.art || (this.ART[id] || {})[p.id] || p.id; return q[a] ? a : q[p.id] ? p.id : null; },
    // 규칙의 자세 → 그림의 자세(앞에서부터 있는 것)
    POSE: { raise: ['warn'], slam: ['attack'], climb: ['hang', 'warn'], cling: ['hang', 'attack'], drop: ['drop', 'attack'], land: ['drop', 'hurt'], mimic: ['copy', 'warn'], under: ['burrow', 'warn'], spin: ['turn', 'sweep', 'attack'], growl: ['roar', 'warn'], sniff: ['still', 'idle'], strain: ['turn', 'warn'], sip: ['joy'], leak: ['exposed', 'idle'], throw: ['throw', 'attack'], stuck: ['attack'], skid: ['skid', 'attack'], stop: ['stop', 'joy'], poke: ['attack'], shield: ['guard'], light: ['act'], slow: ['slow', 'act'], look: ['idle'], down: ['hit'] },
    warnAlpha: a => a.live ? .62 : .16 + .34 * U.clamp(a.warn || 0, 0, 1),
  };
  if (typeof module !== 'undefined') module.exports = M;
})(globalThis);

// 전투 창의 재료: 스타일, 도구 그림, 공구상자의 몸통. battle_ui.js가 쓴다.
(function (g) {
  'use strict';
  const RW = g.RW;
  const CSS = `
#bt{inset:0;overflow:hidden;pointer-events:none}#bt>*{position:absolute}
#bt .bx{left:50%;bottom:4px;width:428px;height:87px;margin-left:-214px;transform:translateY(100px);visibility:hidden;transition:transform .18s steps(6),visibility 0s .18s;pointer-events:auto;background:#241726;border:2px solid #1d1020;border-radius:4px;box-shadow:inset 0 0 0 1px #b98a3e,inset 0 3px 0 1px #9c3b34}
#bt .bx.up{transform:none;visibility:visible;transition:transform .18s steps(6)}
#bt .tray{position:absolute;left:8px;right:8px;top:6px;height:42px;display:flex;justify-content:center;gap:4px}
#bt .cell{position:relative;width:64px;height:42px;display:grid;place-items:center;cursor:pointer;background:#1a1019;box-shadow:inset 0 2px 0 #120a14,inset 0 -1px 0 #4a3040;border-radius:2px}
#bt .cell canvas{max-width:60px;max-height:40px;image-rendering:pixelated}
#bt .cell.on{background:#4a3040;box-shadow:inset 0 0 0 2px #ffd98a}
#bt .cell.on canvas{transform:translateY(-3px)}
#bt .cell.off canvas{opacity:.28}#bt .cell.none{visibility:hidden}
#bt .cell .n{position:absolute;right:4px;bottom:1px;font-size:12px;font-family:var(--pixel-12);line-height:12px;color:#ffe9b0;text-shadow:1px 1px 0 #000}
#bt .cell .dot{position:absolute;left:4px;top:4px;width:7px;height:7px;border-radius:50%;background:#a9e6c0;border:1px solid #1d1020}#bt .cell .dot.f{background:#ff9a5c}
#bt .ar{position:absolute;top:18px;font-size:12px;font-family:var(--pixel-12);color:#ffd98a}#bt .ar.l{left:6px}#bt .ar.r{right:6px}
#bt .ds{position:absolute;left:12px;right:12px;top:49px;font-size:12px;font-family:var(--pixel-12);line-height:17px;color:#f0e2c4;white-space:normal;overflow-wrap:anywhere;text-align:center}#bt .ds b{color:#ffd98a;margin-right:8px}
#bt .me{left:12px;top:9px;display:grid;grid-template-columns:auto 1fr;gap:3px 8px;align-items:baseline;width:112px;font-size:12px;font-family:var(--pixel-12);text-shadow:0 1px 0 #000,1px 0 0 #000,-1px 0 0 #000,0 -1px 0 #000}#bt .me .v{grid-row:1;grid-column:2;text-align:right}#bt .me .bar{grid-column:1/3}#bt .me .c{grid-column:1/3;color:#bfe6ff;font-size:12px;font-family:var(--pixel-12)}#bt .bar{position:relative;width:112px;height:9px;background:#1d1020;border:1px solid #0b0610;outline:1px solid #8a6a44;border-radius:2px;overflow:hidden}#bt .bar i,#bt .bar b{position:absolute;left:0;top:0;bottom:0}#bt .bar b{background:#fff0c8;transition:width .5s .15s}#bt .bar i{background:#d9483c;box-shadow:inset 0 2px 0 #ff9a7a}
#bt .foe{right:12px;top:9px;text-align:right;font-size:12px;font-family:var(--pixel-12);color:#fff3d6;text-shadow:0 1px 0 #000,1px 0 0 #000,-1px 0 0 #000,0 -1px 0 #000}#bt .foe .bar{width:128px;height:7px;margin:3px 0 0 auto}#bt .foe .bar i{background:#c98a34;box-shadow:inset 0 2px 0 #ffd98a}#bt .foe .c{color:#bfe6ff;font-size:12px;font-family:var(--pixel-12);margin-top:3px}#bt .foe .kn{margin-top:5px;display:flex;gap:4px;justify-content:flex-end}#bt .kn u{width:8px;height:8px;border:1px solid #1d1020;border-radius:2px;background:#5b5064}#bt .kn u.k{background:#a9e6c0}#bt .kn u.f{background:#ff9a5c}#bt .kn u.o{background:#ffd257;box-shadow:0 0 0 1px #ffd257}
#bt .charge{right:12px;top:56px;width:76px;height:7px;border:2px solid #1d1020;background:#4a4660;box-shadow:0 0 0 1px #6a8d57}#bt .charge i{display:block;height:100%;background:#67db68}#bt .charge.full i{background:#c0ff86}
#bt .nm{left:0;right:0;top:118px;text-align:center;font-size:30px;font-family:var(--pixel-15);line-height:44px;letter-spacing:4px;color:#fff3d6;text-shadow:0 3px 0 #1d1020,2px 0 0 #1d1020,-2px 0 0 #1d1020,0 -2px 0 #1d1020;opacity:0}#bt .nm.on{animation:btnm 1.25s ease-out both}@keyframes btnm{0%{opacity:0;transform:translateY(-12px)}18%{opacity:1;transform:none}75%{opacity:1}100%{opacity:0}}
#bt .ln{left:140px;right:160px;top:8px;min-height:36px;padding:6px 16px 7px;background:rgba(24,15,34,.93);border:2px solid #8a6a44;border-radius:4px;font-size:12px;font-family:var(--pixel-12);line-height:18px;color:#fff6e0;white-space:pre-line}#bt .ln b{color:#ffd98a;margin-right:9px}#bt .ln .nx{position:absolute;right:9px;bottom:4px;font-size:12px;font-family:var(--pixel-12);line-height:12px;color:#ffd98a;animation:bob .7s infinite steps(2)}
#bt .tag{transform:translate(-50%,-100%);background:rgba(24,15,34,.94);border:1px solid #ffd98a;border-radius:3px;color:#fff3d6;font-size:12px;font-family:var(--pixel-12);line-height:17px;padding:3px 10px;white-space:nowrap;text-align:center}#bt .tag small{display:block;font-size:12px;font-family:var(--pixel-12);color:#d9ccb8}
#bt .aim{left:50%;bottom:8px;width:330px;margin-left:-165px;text-align:center;font-size:12px;font-family:var(--pixel-12);text-shadow:0 1px 0 #000}#bt .aim canvas{display:block;width:330px;height:34px;image-rendering:pixelated;margin-bottom:4px}#bt .aim div,#bt .hp span{display:inline-block;background:rgba(23,16,36,.82);border-radius:5px;padding:3px 12px}
#bt .rp{left:50%;bottom:10px;width:440px;margin-left:-220px;text-align:center;font-size:15px;font-family:var(--pixel-15);color:#fff6e0;text-shadow:0 1px 0 #000,1px 0 0 #000,-1px 0 0 #000,0 -1px 0 #000}#bt .rp .st{display:flex;gap:6px;justify-content:center;margin:0 0 5px}#bt .rp .st u{width:38px;height:7px;border:1px solid #0b0610;outline:1px solid #8a6a44;background:#2a2036;border-radius:2px;overflow:hidden;position:relative}#bt .rp .st i{position:absolute;left:0;top:0;bottom:0;background:#ffd98a}#bt .rp .ky{font-size:12px;font-family:var(--pixel-12);margin-top:4px;color:#ffe9b0}#bt .rp kbd.hit{background:#ffd98a;color:#1d1020;text-shadow:none}
#bt .hp{left:0;right:0;top:10px;text-align:center;font-size:12px;font-family:var(--pixel-12)}`;
  RW.BVKit = {
    CSS,
    // 칸에 놓이는 그림: 전투 아이콘(48px), 아이템 그림, 주변의 소품
    pic(icon) {
      const x = RW.Pixel.canvas(1, 1), c = x.canvas, UI = RW.BATTLE_UI || {}, I = UI.icons || {}, cut = (src, r, k) => { const im = RW.Img.get(src); if (!im) return false; c.width = Math.max(1, Math.round(r[2] * k)); c.height = Math.max(1, Math.round(r[3] * k)); x.imageSmoothingEnabled = false; x.drawImage(im, r[0], r[1], r[2], r[3], 0, 0, c.width, c.height); return true; };
      if (icon === 'rail') {
        const tile = RW.tileCell('rail_h', 0, 0);
        const sheet = RW.TILES.sheetOf?.rail_h || RW.TILES.src;
        if (tile && cut(sheet, [tile[0] * 32, tile[1] * 32, 32, 32], 1)) return c;
      }
      const item = RW.ITEMS[icon], base = item && (item.upgradeFrom || item.base);
      const d = RW.PROPS['item_' + icon] || (base && RW.PROPS['item_' + base]) || (!I[icon] && RW.PROPS[icon]) || null; if (d && cut(d.src, d.rect, Math.max(1, Math.floor(Math.min(2, 60 / d.rect[2], 40 / d.rect[3]))))) return c; const r = I[icon] || I[RW.ITEMS[icon] ? 'item' : 'look']; if (!r || !cut(UI.src, r, 1)) { c.width = c.height = 1; c.dataset.late = 1; } return c;
    },
  };
})(globalThis);
