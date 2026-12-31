// 손 화면: 고칠 때 가까이에서 보는 두 손과 부위. 돌리기, 밀기, 뽑기, 붙잡기, 때맞춰 끼우기가 손끝에서 보인다.
// 진행은 w.battle.repair만 읽는다. 손과 공구는 도트로 그 자리에서 찍어 두고(2배) 돌려 쓴다.
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, PI = Math.PI, sin = Math.sin, cos = Math.cos, VW = 640, VH = 360;
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return x; };
  const SK = ['#4a2430', '#a8604a', '#d58d68', '#f0b98c', '#ffdcb0'], CL = ['#141226', '#232748', '#343d6c', '#4c5a90'], ST = ['#1d1020', '#454a60', '#76809a', '#a9b4c6', '#e2ebf2'], WD = ['#1d1020', '#5c3426', '#8a5232', '#b87a48', '#dca468'], BR = ['#1d1020', '#6b4320', '#a8702c', '#d9a441', '#ffdf86'];
  const disc = (x, cx, cy, r, c) => { x.fillStyle = c; for (let j = -Math.ceil(r); j <= r; j++) { const h = Math.sqrt(Math.max(0, r * r - j * j)); if (h > 0) x.fillRect(Math.round(cx - h), Math.round(cy + j), Math.max(1, Math.round(h * 2)), 1); } };
  const cap = (x, a, b, r, c) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])) + 1; for (let i = 0; i <= n; i++) disc(x, a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, r, c); };
  // 겉선 → 그늘 → 살 → 밝은 단 순서로 겹쳐 둥글게 보인다
  const limb = (x, a, b, r, P) => { cap(x, a, b, r + 1.2, P[0]); cap(x, a, b, r, P[1]); cap(x, [a[0] - .7, a[1] - .7], [b[0] - .7, b[1] - .7], r - .9, P[2]); cap(x, [a[0] - 1.4, a[1] - 1.4], [b[0] - 1.4, b[1] - 1.4], Math.max(.8, r - 2.6), P[3]); };
  const OX = 60, OY = 56;
  function sleeve(x, wx, wy, ex, ey) { limb(x, [wx, wy], [ex, ey], 11, SK); const a = Math.atan2(ey - wy, ex - wx), at = d => [wx + cos(a) * d, wy + sin(a) * d]; limb(x, at(17), [ex, ey], 15, CL); cap(x, [at(17)[0] + sin(a) * 13, at(17)[1] - cos(a) * 13], [at(17)[0] - sin(a) * 13, at(17)[1] + cos(a) * 13], 2.6, CL[0]); for (let i = 0; i < 11; i++) { const d = 30 + i * 13, q = i % 2 ? 1 : -1; cap(x, [at(d)[0] - sin(a) * 11 * q, at(d)[1] + cos(a) * 11 * q], [at(d + 7)[0] - sin(a) * 2 * q, at(d + 7)[1] + cos(a) * 2 * q], 1.1, CL[1]); } cap(x, [at(17)[0] + sin(a) * 12, at(17)[1] - cos(a) * 12], [at(17)[0] - sin(a) * 12, at(17)[1] + cos(a) * 12], 1.4, CL[3]); }
  const DRAW = {
    // 손잡이를 감아쥔 손. 쥔 점이 (OX,OY), 손잡이는 가로로 지난다
    grip(x) { sleeve(x, OX + 5, OY + 17, OX + 44, OY + 190); limb(x, [OX - 5, OY + 10], [OX + 7, OY + 11], 11, SK); limb(x, [OX + 15, OY + 13], [OX + 18, OY - 1], 4.4, SK); for (let i = 0; i < 4; i++) limb(x, [OX - 13 + i * 7.4, OY + 5], [OX - 14 + i * 7.4, OY - 6 + (i === 0 ? 2 : 0)], 4, SK); for (let i = 0; i < 4; i++) { disc(x, OX - 13 + i * 7.4, OY + 6, 1.4, SK[4]); } },
    // 활짝 펴서 누르는 손
    open(x) { sleeve(x, OX + 3, OY + 20, OX + 22, OY + 190); [[-9, -4, -17, -26], [-3, -7, -7, -34], [4, -7, 4, -34], [10, -3, 14, -27]].forEach(f => limb(x, [OX + f[0], OY + f[1]], [OX + f[2], OY + f[3]], 4.1, SK)); limb(x, [OX - 9, OY + 14], [OX - 28, OY + 1], 4.8, SK); limb(x, [OX - 3, OY + 6], [OX + 5, OY + 8], 12, SK); for (const f of [[-9, -3], [-3, -6], [4, -6], [10, -2]]) disc(x, OX + f[0], OY + f[1], 1.5, SK[4]); for (const f of [[-17, -27], [-7, -35], [4, -35], [14, -28], [-28, 0]]) { disc(x, OX + f[0], OY + f[1], 1.9, SK[1]); disc(x, OX + f[0], OY + f[1] - .4, 1.3, SK[4]); } },
    // 엄지와 검지로 집은 손. 집은 점이 (OX,OY)
    pinch(x) { sleeve(x, OX + 21, OY + 27, OX + 62, OY + 180); limb(x, [OX + 14, OY + 20], [OX + 21, OY + 22], 11, SK); for (let i = 0; i < 3; i++) limb(x, [OX + 15 + i * 6, OY + 14], [OX + 8 + i * 6, OY + 9 + i], 4, SK); limb(x, [OX + 16, OY + 11], [OX + 9, OY - 6], 4, SK); limb(x, [OX + 9, OY - 6], [OX + 2, OY - 1], 3.7, SK); limb(x, [OX + 7, OY + 21], [OX + 1, OY + 5], 4.3, SK); disc(x, OX + 2, OY - 2, 1.5, SK[4]); },
  };
  const pics = {}; const pic = n => pics[n] || (pics[n] = (() => { const x = mk(150, 250); DRAW[n](x); return x.canvas; })());
  function tool(name) {
    const k = 'tool_' + name; if (pics[k]) return pics[k]; const x = mk(130, 48), y = 24; const bar = (a, b, r, P) => limb(x, [a, y], [b, y], r, P); // 물리는 점이 (16,24), 손잡이는 오른쪽으로
    if (/hammer/.test(name)) { bar(24, 120, 4, WD); limb(x, [18, y - 11], [18, y + 11], 8, ST); } else if (/shovel/.test(name)) { bar(44, 120, 3.6, WD); limb(x, [16, y - 1], [40, y], 9, ST); } else { bar(30, 116, 5.4, ST); cap(x, [48, y], [104, y], 1.6, ST[1]); limb(x, [24, y], [31, y], 12, ST); disc(x, 15, y, 9.6, ST[0]); x.clearRect(0, y - 7, 19, 15); x.fillStyle = ST[0]; x.fillRect(8, y - 9, 12, 2); x.fillRect(8, y + 8, 12, 2); disc(x, 110, y, 2.6, ST[0]); }
    return pics[k] = x.canvas;
  }
  function bolt() { if (pics.bolt) return pics.bolt; const x = mk(64, 64); disc(x, 32, 32, 27, BR[0]); disc(x, 32, 32, 25, ST[1]); disc(x, 31, 31, 23, ST[2]); for (const [r, c] of [[18, BR[0]], [16.4, BR[2]], [13, BR[3]]]) { x.fillStyle = c; x.beginPath(); for (let i = 0; i < 6; i++) x.lineTo(32 + cos(i * PI / 3 + .52) * r, 32 + sin(i * PI / 3 + .52) * r); x.closePath(); x.fill(); } disc(x, 29, 28, 5, BR[4]); x.fillStyle = BR[0]; x.fillRect(31, 16, 3, 9); return pics.bolt = x.canvas; }
  function wheel() { if (pics.wheel) return pics.wheel; const x = mk(150, 150); disc(x, 75, 75, 72, ST[0]); disc(x, 75, 75, 69, '#3a3440'); disc(x, 74, 74, 64, '#4c4552'); for (let i = 0; i < 18; i++) { const a = i / 18 * 2 * PI; cap(x, [75 + cos(a) * 62, 75 + sin(a) * 62], [75 + cos(a) * 69, 75 + sin(a) * 69], 2.6, ST[0]); } disc(x, 75, 75, 46, ST[0]); disc(x, 75, 75, 44, ST[2]); disc(x, 73, 73, 40, ST[3]); for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI; cap(x, [75, 75], [75 + cos(a) * 40, 75 + sin(a) * 40], 4.4, ST[0]); cap(x, [75, 75], [75 + cos(a) * 40, 75 + sin(a) * 40], 2.8, BR[2]); } disc(x, 75, 75, 13, BR[0]); disc(x, 74, 74, 11, BR[3]); disc(x, 71, 71, 4, BR[4]); return pics.wheel = x.canvas; }
  function plug() { if (pics.plug) return pics.plug; const x = mk(80, 48); limb(x, [14, 24], [60, 24], 9, BR); x.fillStyle = ST[0]; x.fillRect(4, 14, 10, 20); x.fillStyle = ST[3]; x.fillRect(5, 16, 8, 6); x.fillRect(5, 26, 8, 6); for (let i = 0; i < 4; i++) { x.fillStyle = BR[1]; x.fillRect(30 + i * 7, 17, 2, 14); } return pics.plug = x.canvas; }

  class Hands {
    constructor() { this.k = 0; this.ang = 0; this.spin = 0; this.v = 9; this.jit = 0; this.kindT = 0; this.last = ''; }
    step(r, dt) { this.k = U.approach(this.k, r ? 1 : 0, dt * 4.5); if (!r) return; const id = r.step + r.need.kind; if (id !== this.last) { this.last = id; this.kindT = 0; this.ang = 0; this.v = 9; this.prev = r.at; } this.kindT += dt; const n = r.need, goal = r.prog * (n.kind === 'turn' ? 1 : 0) * (n.n || 6) * PI / 2 * (n.dir === 'left' ? -1 : 1); this.ang += (goal - this.ang) * Math.min(1, dt * 13); this.v += ((n.kind === 'hold' ? 10 * (1 - r.prog) : 0) - this.v) * Math.min(1, dt * 8); this.spin += this.v * dt; this.p = (this.p || 0) + (r.prog - (this.p || 0)) * Math.min(1, dt * 14); }
    hand(b, n, x, y, o = {}) { const s = o.s || 2; b.save(); b.translate(x, y); if (o.r) b.rotate(o.r); b.scale(o.flip ? -s : s, s); b.drawImage(pic(n), -OX, -OY); b.restore(); }
    pic(b, c, x, y, s, r, ox, oy) { b.save(); b.translate(x, y); if (r) b.rotate(r); b.scale(s, s); b.drawImage(c, -ox, -oy); b.restore(); }
    // 부위의 자리에서 시작하는 가까운 화면
    draw(b, V, r) {
      const k = this.k; if (k <= 0) return; const e = RW.BVMath.out3(k), CX = 320, CY = 172; b.save(); b.globalAlpha = e; b.fillStyle = '#0e0916'; b.fillRect(0, 0, VW, VH);
      const a = V.foeCell, p = r && V.B.parts.find(q => q.id === r.part); if (a && p) { const at = RW.BVActors.partUV(a, p), z = (a.big ? 4.2 : 10) * (.8 + .2 * e), i = RW.Img.get(a.src); if (i) b.drawImage(i, a.sx, a.sy, a.w, a.h, CX - at[0] * a.w * z, CY - at[1] * a.h * z, a.w * z, a.h * z); }
      b.fillStyle = 'rgba(14,8,24,.42)'; b.fillRect(0, 0, VW, VH); const v = b.createRadialGradient(CX, CY, 70, CX, CY, 350); v.addColorStop(0, 'rgba(255,214,140,.16)'); v.addColorStop(.3, 'rgba(14,8,24,.1)'); v.addColorStop(1, 'rgba(10,5,18,.93)'); b.fillStyle = v; b.fillRect(0, 0, VW, VH);
      if (r) { const n = r.need, shake = r.slipT > 0 ? sin(V.now * 70) * 7 * r.slipT * 2 : 0; b.translate(shake, (1 - e) * 60); (this[n.kind] || this.turn).call(this, b, V, r, n, CX, CY); } b.restore(); b.globalAlpha = 1;
    }
    cavity(b, x, y, w, h) { b.fillStyle = '#0c0714'; b.fillRect(x - w / 2 - 4, y - h / 2 - 4, w + 8, h + 8); b.fillStyle = '#3a3246'; b.fillRect(x - w / 2, y - h / 2, w, h); b.fillStyle = '#231b2e'; b.fillRect(x - w / 2 + 4, y - h / 2 + 4, w - 4, h - 4); b.fillStyle = '#57506a'; b.fillRect(x - w / 2, y + h / 2 - 3, w, 3); }
    turn(b, V, r, n, x, y) {
      const a = this.ang, bare = /hand/.test(r.tool); this.pic(b, bolt(), x, y, 2.3, a, 32, 32); if (bare) { this.hand(b, 'pinch', x + 30 * cos(a * .25 - .2), y + 26 * sin(a * .25 + .4), { r: sin(a) * .35 }); this.hand(b, 'open', x - 128, y + 70, { r: .5, flip: true }); this.sparks(b, V, x, y, r); return; }
      // 손목이 한 바퀴를 다 돌 수는 없다. 공구는 반 바퀴씩 되물리며 돈다
      const base = .42, sw = .62 * sin(a), t = base + sw, L = 176; this.hand(b, 'open', x - 122, y + 66, { r: .62, flip: true }); this.pic(b, tool(r.tool), x, y, 2, t, 16, 24); this.hand(b, 'grip', x + cos(t) * L, y + sin(t) * L, { r: t - .1 }); this.sparks(b, V, x, y, r);
    }
    push(b, V, r, n, x, y) {
      const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[n.dir] || [0, -1], q = 46 * (1 - this.p), rot = Math.atan2(d[1], d[0]) + PI, px = x - d[0] * q, py = y - d[1] * q; this.cavity(b, x + d[0] * 34, y + d[1] * 34, d[0] ? 78 : 58, d[0] ? 58 : 78); this.pic(b, plug(), px, py, 2, rot, 34, 24);
      const jt = this.p > .02 ? sin(V.now * 48) * 1.2 : 0; if (d[1] <= 0) { this.hand(b, 'open', px - d[0] * 60 - 16 + jt, py - d[1] * 60 + 62, { r: d[0] * .5 + .12, flip: true }); this.hand(b, 'open', px - d[0] * 60 + 42 + jt, py - d[1] * 60 + 74, { r: d[0] * .5 - .12 }); } else { this.hand(b, 'grip', px + 6 + jt, py - 26, { r: -.2 }); this.hand(b, 'open', x - 130, y + 70, { r: .6, flip: true }); } this.sparks(b, V, x, y, r);
    }
    pull(b, V, r, n, x, y) {
      const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[n.dir] || [0, 1], q = (d[1] < 0 ? 46 : 66) * this.p, rot = Math.atan2(d[1], d[0]), px = x + d[0] * q, py = y + d[1] * q, tug = sin(V.now * 40) * 1.5 * (1 - this.p); this.cavity(b, x - d[0] * 26, y - d[1] * 26, d[0] ? 70 : 58, d[0] ? 58 : 70); this.pic(b, plug(), px + tug, py, 2, rot, 14, 24); this.hand(b, 'grip', px + d[0] * 72 + tug, py + d[1] * (d[1] < 0 ? 40 : 60), { r: d[1] ? .15 : rot > 1 ? .3 : -.3 }); this.hand(b, 'open', x - 132 + (d[0] < 0 ? 262 : 0), y + 58, { r: d[0] < 0 ? -.6 : .6, flip: d[0] >= 0 }); this.sparks(b, V, x, y, r);
    }
    hold(b, V, r, n, x, y) { const shk = Math.min(1, this.v / 9) * (r.prog > 0 ? 3 : 0); this.pic(b, wheel(), x, y - 4, 1.7, this.spin, 75, 75); const on = r.prog > 0 && r.lost <= 0 ? 0 : 34, jx = sin(V.now * 61) * shk, jy = sin(V.now * 47) * shk; this.hand(b, 'open', x - 78 - on + jx, y + 62 + on * .6 + jy, { r: .42, flip: true }); this.hand(b, 'open', x + 78 + on + jx, y + 62 + on * .6 - jy, { r: -.42 }); if (on === 0 && this.v > 1.5 && V.now * 30 % 3 < 1) V.scr(x - 90 + Math.random() * 20, y + 10, 2); this.sparks(b, V, x, y, r); }
    time(b, V, r, n, x, y) {
      const W = 250, at = n.at === undefined ? .5 : n.at, X = m => x - W / 2 + W * m, zone = n.zone || .24, near = Math.abs(r.mark - at) < zone / 2; b.fillStyle = '#0c0714'; b.fillRect(x - W / 2 - 34, y - 14, W + 68, 46); b.fillStyle = '#6a6480'; b.fillRect(x - W / 2 - 30, y - 10, W + 60, 38); b.fillStyle = '#8f8aa6'; b.fillRect(x - W / 2 - 30, y - 10, W + 60, 5); b.fillStyle = '#0c0714'; b.fillRect(X(at - zone / 2) - 12, y - 14, W * zone + 24, 32); b.fillStyle = near ? '#ffdf86' : '#a8702c'; b.fillRect(X(at - zone / 2) - 12, y + 18, W * zone + 24, 4);
      const px = X(r.mark), py = y - 48 + (r.prog >= 1 ? 26 : 0); this.pic(b, plug(), px, py, 2, PI / 2 * -1, 14, 24); this.hand(b, 'pinch', px + 6, py - 32, { r: .1 }); this.hand(b, 'open', x - 176, y + 72, { r: .55, flip: true }); this.sparks(b, V, x, y, r);
    }
    sparks(b, V, x, y, r) { if (r.prog > 0 && r.need.kind === 'turn' && Math.abs(this.ang - (this.la || 0)) > .02 && Math.random() < .3) V.scr(x + Math.random() * 40 - 20, y - 10, 1); this.la = this.ang; }
  }
  Hands.pic = pic; Hands.tool = tool; RW.BVHands = Hands;
})(globalThis);
