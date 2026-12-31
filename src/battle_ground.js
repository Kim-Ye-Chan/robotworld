// 전투의 땅: 마주친 그 자리의 필드를 그대로 쓴다. 자리 고르기, 여덟 방향 걸음, 막는 것, 공격의 모양.
// 좌표: x -1~1, d 0(가까움)~1(로봇의 제자리)~1.35(로봇의 뒤). 땅 px로는 X = arena.x + x*arena.w/2, Y = arena.y - d*arena.d.
// 길이(r, wide, band)와 각도(ang)는 모두 땅 px과 필드의 각도(0 오른쪽, π/2 화면 아래)다.
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, DT = RW.DT, B = RW.Battle, W = 420, H = 185, DMAX = 1.35, FOOT = 7, BODY = 26, PI = Math.PI;
  const G = B.ground = {
    W, H, DMAX, FOOT, BODY,
    px: (b, q) => ({ x: b.arena.x + q.x * W / 2, y: b.arena.y - q.d * H }), at: (b, X, Y) => ({ x: (X - b.arena.x) / (W / 2), d: (b.arena.y - Y) / H }),
    dist: (a, c) => Math.hypot((a.x - c.x) * W / 2, (a.d - c.d) * H), ang: (a, c) => Math.atan2((a.d - c.d) * H, (c.x - a.x) * W / 2), // a에서 c를 보는 각도
    step: (q, ang, px) => { q.x += Math.cos(ang) * px / (W / 2); q.d -= Math.sin(ang) * px / H; return q; },
    // 싸움터는 정말 걸어갈 수 있는 땅뿐이다. 로봇이 선 곳에서 걸어서 닿는 칸을 먼저 구하고, 그 칸이 가장 많이 들어오는 자리로 필드를 옮긴다.
    // 벽·낭떠러지·맵 바깥과, 벽 너머라 갈 수 없는 땅은 싸움터에 들지 않는다
    choose(w, e) {
      const C = 14, R = 22, N = 30, up = Math.round(H * DMAX / C), S = 2 * (R + N) + 1, x0 = e.x - (R + N) * C, y0 = e.y - (R + N) * C, id = (i, j) => j * S + i, go = new Uint8Array(S * S), seen = {}, can = (i, j) => { if (i < 0 || j < 0 || i >= S || j >= S) return false; const k = id(i, j); return k in seen ? seen[k] : seen[k] = !w.blocked(x0 + i * C, y0 + j * C, 7, 5, true); };
      let Q = []; for (let r = 0; r <= 6 && !Q.length; r++) for (let j = -r; j <= r && !Q.length; j++) for (let i = -r; i <= r; i++) if (Math.max(Math.abs(i), Math.abs(j)) === r && can(R + N + i, R + N + j)) { Q = [[R + N + i, R + N + j]]; break; }
      if (Q.length) go[id(...Q[0])] = 1; while (Q.length) { const [i, j] = Q.pop(); for (const [a, c] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) if (can(a, c) && !go[id(a, c)]) { go[id(a, c)] = 1; Q.push([a, c]); } }
      const T = new Int32Array((S + 1) * (S + 1)); for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) T[(j + 1) * (S + 1) + i + 1] = go[id(i, j)] + T[j * (S + 1) + i + 1] + T[(j + 1) * (S + 1) + i] - T[j * (S + 1) + i];
      const hw = Math.floor(W / 2 / C), sum = (a, b2, c, d) => T[(d + 1) * (S + 1) + c + 1] - T[b2 * (S + 1) + c + 1] - T[(d + 1) * (S + 1) + a] + T[b2 * (S + 1) + a], full = (2 * hw + 1) * (up + 1), at = (i, j) => i >= 0 && j >= 0 && i < S && j < S && go[id(i, j)]; let best = null;
      for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const ci = R + N + i, cj = R + N + Math.round(H / C) + j; if (cj >= S || cj - up < 0) continue; const f = sum(ci - hw, cj - up, ci + hw, cj) / full, s = f - Math.hypot(i, j) * .006 - (at(ci, cj - Math.round(H / C)) ? 0 : .3) - (at(ci, cj - 2) ? 0 : .3) - Math.min(.4, (75 - sum(ci - 2, cj - 15, ci + 2, cj - 1)) * .04); // 둘 사이의 길이 트여 있어야 달려들 수 있다
        if (!best || s > best.s) best = { x: x0 + ci * C, y: y0 + cj * C, s, f }; }
      return { x: best.x, y: best.y, w: W, d: H, free: Math.round(best.f * 100) / 100, cell: C, on: (X, Y, near) => { const a = (X - x0) / C, c = (Y - y0) / C; if (near) return !!at(Math.round(a), Math.round(c)); const i = Math.floor(a), j = Math.floor(c); return !!(at(i, j) || at(i + 1, j) || at(i, j + 1) || at(i + 1, j + 1)); } };
    },
    // 걸을 수 있는 땅의 테두리 [x0, d0, x1, d1]. 곧게 이어지는 칸은 한 줄로 합친다. 한 번만 구한다
    rim(b) {
      const A = b.arena; if (A.rim) return A.rim; const nx = 30, nd = 18, L = [], X = i => -1 + 2 * i / nx, D = j => DMAX * j / nd, on = (i, j) => { if (i < 0 || j < 0 || i >= nx || j >= nd) return false; const p = G.px(b, { x: X(i + .5), d: D(j + .5) }); return !A.on || A.on(p.x, p.y, true); };
      for (let j = 0; j <= nd; j++) for (let i = 0, s = -1; i <= nx; i++) { const e = i < nx && on(i, j) !== on(i, j - 1); if (e && s < 0) s = i; if (!e && s >= 0) { L.push([X(s), D(j), X(i), D(j)]); s = -1; } }
      for (let i = 0; i <= nx; i++) for (let j = 0, s = -1; j <= nd; j++) { const e = j < nd && on(i, j) !== on(i - 1, j); if (e && s < 0) s = j; if (!e && s >= 0) { L.push([X(i), D(s), X(i), D(j)]); s = -1; } }
      return A.rim = L;
    },
    // 땅 위의 소품을 둥근 장애물로. 로봇의 제자리와 아론의 첫 자리는 비운다
    find(b, w) {
      const L = []; for (const q of w.map.blocks) { if (q.edge || q.gone) continue; const p = G.at(b, q.x + q.w / 2, q.y + q.h / 2), r = U.clamp(Math.max(q.w, q.h) / 2, 9, 34); if (Math.abs(p.x) > 1.05 || p.d < -.05 || p.d > DMAX + .05 || G.dist(p, { x: 0, d: 1 }) < r + 34 || G.dist(p, { x: 0, d: .15 }) < r + 16) continue; L.push({ x: p.x, d: p.d, r, prop: q.prop || (q.owner && q.owner.kind) || 'rock' }); }
      return L.sort((p, q) => q.r - p.r).slice(0, 7);
    },
    // 그 자리에 설 수 없는가. 장애물이면 그 장애물을, 아니면 'edge' 'wall'을 돌려준다
    hits(b, w, q, r = FOOT) { for (const o of b.obstacles) if (G.dist(q, o) < o.r + r) return o; if (Math.abs(q.x) > 1 || q.d < 0 || q.d > DMAX) return 'edge'; const p = G.px(b, q); if (b.arena.on && !b.arena.on(p.x, p.y) || w.blocked(p.x, p.y, Math.min(r, 9), Math.min(r, 9) * .6, true)) return 'wall'; return null; },
    // 축을 나눠 움직이고, 둥근 것은 스치며 돈다
    slide(b, w, q, dx, dd, r = FOOT) {
      const was = G.hits(b, w, q, r), go = (vx, vd) => { const n = { x: U.clamp(q.x + vx, -1, 1), d: U.clamp(q.d + vd, 0, DMAX) }, h = G.hits(b, w, n, r); if (h && !was) return h; q.x = n.x; q.d = n.d; return null; }, hx = dx ? go(dx, 0) : null, hd = dd ? go(0, dd) : null, o = [hx, hd].find(h => h && h.r);
      if (o) { const a = G.ang(o, q), s = Math.sign(-Math.sin(a) * dx * W / 2 - Math.cos(a) * dd * H) || 1, n = G.step({ x: q.x, d: q.d }, a + s * PI / 2, Math.hypot(dx * W / 2, dd * H) * .7); if (!G.hits(b, w, n, r)) { q.x = n.x; q.d = n.d; } } return hx || hd;
    },
    free(b, w, q, r = FOOT) { if (!G.hits(b, w, q, r)) return q; for (let px = 8; px < 150; px += 8) for (let i = 0; i < 16; i++) { const n = G.step({ x: q.x, d: q.d }, PI / 2 + i * PI / 8, px); if (!G.hits(b, w, n, r)) return n; } return q; },
    // 로봇에게서 본 아론의 자리: front left right back(화면에서 본 로봇의 왼쪽·오른쪽이 아니라 로봇 자신의 왼쪽·오른쪽)
    side(b) { const f = b.foe, a = U.adiff(f.face, G.ang(f, b.me)); return Math.abs(a) < .87 ? 'front' : Math.abs(a) > 2.27 ? 'back' : a > 0 ? 'right' : 'left'; },
    // 공격 모양. rect(옛 형식: x d w dd) circle{r} ring{r,band} cone{ang,arc,r} line{x2,d2,wide}. pad는 몸의 두께
    inside(a, q, pad = FOOT) {
      const s = a.shape || 'rect'; if (s === 'rect') return Math.abs(q.x - a.x) * W / 2 < a.w * W / 4 + pad && Math.abs(q.d - a.d) * H < a.dd * H + pad * .5;
      const D = G.dist(a, q); if (s === 'circle') return D < a.r + pad; if (s === 'ring') return Math.abs(D - a.r) < (a.band || 8) + pad * .6;
      if (s === 'cone') return D < a.r + pad && (D < pad + 4 || Math.abs(U.adiff(a.ang, G.ang(a, q))) < a.arc / 2 + pad / Math.max(20, D));
      if (s === 'line') return U.segDist(q.x * W / 2, -q.d * H, a.x * W / 2, -a.d * H, a.x2 * W / 2, -a.d2 * H) < a.wide / 2 + pad; return false;
    },
  };
  const SPEED = B.WALK = 150, axis = (h, k, l) => (h[k] ? 1 : 0) - (h[l] ? 1 : 0), dir = h => { const x = axis(h, 'right', 'left'), y = axis(h, 'down', 'up'), l = Math.hypot(x, y) || 1; return { x: x / l, y: y / l, on: !!(x || y) }; };
  const push = (b, w, m) => G.slide(b, w, m, m.vx * DT / (W / 2), -m.vy * DT / H);
  // 몸놀림: (b, w, m, 누른 순간, 누르고 있는 것, 움직일 수 있는가). m.vx·m.vy는 땅 px/초. 자리와 뛰기만 맡는다. 막기·휘두르기·맞기는 공통이다
  B.moves = {
    walk(b, w, m, pr, h, free) {
      const v = dir(h), dr = b.mem.drag || 1, sp = SPEED * (m.guard ? .4 : 1) * dr, k = Math.min(1, (m.z > 0 ? 3 : 16) * DT); m.moving = free && v.on; m.vx += ((free ? v.x * sp : 0) - m.vx) * k; m.vy += ((free ? v.y * sp : 0) - m.vy) * k; if (!v.on && m.z <= 0 && Math.hypot(m.vx, m.vy) < 14) m.vx = m.vy = 0;
      if (free && m.z <= 0 && !b.mem.noJump && pr.includes('space')) { B.jump(b, w, 2.9); if (v.on) { m.vx = v.x * SPEED * 1.6 * dr; m.vy = v.y * SPEED * 1.6 * dr; } } if (m.z > 0) B.fall(b, w, 9); push(b, w, m); // 걷다가 뛰면 그쪽으로 몸을 던진다
    },
    lowg(b, w, m, pr, h, free) { // 저중력: 높이 오래 뜨고 미끄러진다. 공중에서 Space를 다시 누르면 빨리 내려온다
      const v = dir(h), sp = SPEED * (m.guard ? .4 : 1) * (b.mem.drag || 1), k = (m.z > 0 ? 180 : 420) * DT; m.moving = free && v.on; m.vx = U.approach(m.vx, free ? v.x * sp : 0, k); m.vy = U.approach(m.vy, free ? v.y * sp : 0, k);
      if (free && pr.includes('space')) { if (m.z <= 0 && !b.mem.noJump) B.jump(b, w, 2.3); else if (m.z > .15) m.vz = -2.6; } if (m.z > 0) B.fall(b, w, 2.8); push(b, w, m);
    },
    swim(b, w, m, pr, h, free) { // 수중: 물살처럼 밀리며 헤엄친다. Space를 누르고 있으면 떠오르고(z 0~1) 놓으면 가라앉는다
      const v = dir(h), sp = 120 * (m.guard ? .4 : 1) * (b.mem.drag || 1); m.moving = free && v.on; m.vx = U.approach(m.vx, free ? v.x * sp : 0, 300 * DT); m.vy = U.approach(m.vy, free ? v.y * sp : 0, 300 * DT);
      if (free && pr.includes('space')) { w.sfx('water_flow', { vol: .4 }); if (b.def.onJump) b.def.onJump(b, w); } m.vz = U.approach(m.vz, free && h.space ? 1.5 : -.7, 6 * DT); m.z = U.clamp(m.z + m.vz * DT, 0, 1); if (m.z <= 0) m.vz = Math.max(0, m.vz); push(b, w, m);
    },
  };
  Object.assign(B, {
    jump(b, w, v) { const m = b.me; m.vz = v; m.z = .001; m.guard = false; w.sfx('jump'); if (b.def.onJump) b.def.onJump(b, w); },
    fall(b, w, gr) { const m = b.me; m.z += m.vz * DT; m.vz -= gr * DT; if (m.z <= 0) { m.z = 0; m.vz = 0; w.sfx('land'); } },
    // 마주 설 때 한 번: 땅을 고르고 장애물을 놓는다
    lay(b, w, e) { if (!b.arena) { b.arena = G.choose(w, e); b.obstacles = G.find(b, w); } Object.assign(b.me, G.free(b, w, { x: 0, d: .15 })); b.side = 'front'; },
    // 내 차례의 자리: 로봇은 제자리로, 아론은 끝난 쪽 그대로. 다음 로봇 차례는 여기서 시작한다. 로봇의 왼쪽은 화면 오른쪽이다
    settle(b, w) { const f = b.foe, m = b.me, s = b.side, dx = U.clamp((m.x - f.x) * .6, -.4, .4); f.x = 0; f.d = 1; f.face = PI / 2; Object.assign(m, G.free(b, w, { front: { x: dx, d: .3 }, left: { x: .5, d: .95 }, right: { x: -.5, d: .95 }, back: { x: dx, d: 1.32 } }[s]), { vx: 0, vy: 0, vz: 0, z: 0 }); },
  });
})(globalThis);
