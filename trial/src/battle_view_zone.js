// 로봇 차례의 위험: 땅 위의 예고, 날아오는 것, 쓸고 가는 것. 상태를 읽기만 한다. RW.BVActors에 더한다.
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, M = RW.BVMath, PI = Math.PI, R = Math.random, sin = Math.sin;
  const growthMasks = [];
  const PIXEL = 2;
  const rimPaths = new WeakMap(), plantPaths = new WeakMap();
  const snap = n => Math.round(n / PIXEL) * PIXEL;
  const cameraKey = ({ cam: c, shot: s }) => [c.x, c.y, c.h, c.f, c.hy, s.half, s.gap].join(',');
  const project = (V, x, d) => M.project(V.cam, V.at2(x, d));

  function dash(path, p, q) {
    let x = snap(p.x), y = snap(p.y);
    const endX = snap(q.x), endY = snap(q.y);
    const dx = Math.abs(endX - x), dy = -Math.abs(endY - y);
    const sx = x < endX ? PIXEL : -PIXEL, sy = y < endY ? PIXEL : -PIXEL;
    let error = dx + dy, step = 0;
    for (;;) {
      if (step++ % 7 < 4) path.rect(x, y, PIXEL, PIXEL);
      if (x === endX && y === endY) break;
      const next = error * 2;
      if (next >= dy) { error += dy; x += sx; }
      if (next <= dx) { error += dx; y += sy; }
    }
  }

  function plantShape(V, a) {
    const G = RW.Battle.ground, depth = a.r / G.H;
    const top = project(V, a.x, a.d + depth), bottom = project(V, a.x, a.d - depth);
    const fill = new RW.Pixel.Path(), edge = new RW.Pixel.Path();
    if (!top || !bottom) return { fill, edge };
    const rows = [];
    for (let y = Math.max(0, snap(top.y)); y < Math.min(M.VH, snap(bottom.y)); y += PIXEL) {
      const line = M.row(V.cam, y + PIXEL / 2);
      if (!line) continue;
      const d = 1 - (line.y - V.A.y) / V.shot.gap, dy = (d - a.d) * G.H;
      if (Math.abs(dy) >= a.r) continue;
      const half = Math.sqrt(a.r ** 2 - dy ** 2) * V.shot.half / (G.W / 2);
      const center = V.A.x + a.x * V.shot.half;
      const x0 = snap((center - half - line.x0) * line.s);
      const x1 = snap((center + half - line.x0) * line.s);
      if (x1 > x0) rows.push([y, x0, x1]);
    }
    rows.forEach(([y, x0, x1], i) => {
      fill.rect(x0, y, x1 - x0, PIXEL);
      const above = rows[i - 1], below = rows[i + 1];
      const left = above && below ? Math.max(x0 + PIXEL, above[1], below[1]) : x1;
      const right = above && below ? Math.min(x1 - PIXEL, above[2], below[2]) : x0;
      if (left >= right) edge.rect(x0, y, x1 - x0, PIXEL);
      else {
        edge.rect(x0, y, left - x0, PIXEL);
        edge.rect(right, y, x1 - right, PIXEL);
      }
    });
    return { fill, edge };
  }

  function pixelLayer(b, V, draw) {
    b.save();
    // 화면 흔들림도 픽셀 단위로 맞춰 사각 픽셀의 중간에 걸치지 않게 한다.
    b.translate(snap(V.sx) - V.sx, snap(V.sy) - V.sy);
    draw();
    b.restore();
  }
  Object.assign(RW.BVActors, {
    // ---- 땅 위의 위험 ----
    color: a => a.growth ? '103,219,104' : /root/.test(a.kind) ? '181,143,85' : /^(waterfist|water_drop|puddle|wave|whirl)$/.test(a.kind) ? '98,191,240' : a.height === 'low' ? '110,214,255' : a.height === 'high' ? '255,206,92' : a.tint || '255,96,62',
    ground(b, V, list) {
      for (const a0 of list || []) {
        if (a0.growth) { this.plantZone(b, V, a0); continue; }
        const a = M.toView(a0), c = this.color(a), al = M.warnAlpha(a), P = (x, d) => M.project(V.cam, V.at2(x, d)), quad = (x0, x1, d0, d1, f) => { const q = [P(x0, d0), P(x1, d0), P(x1, d1), P(x0, d1)]; if (q.some(v => !v)) return null; b.fillStyle = f; b.beginPath(); q.forEach((v, i) => i ? b.lineTo(v.x, v.y) : b.moveTo(v.x, v.y)); b.closePath(); b.fill(); return q; };
        const edge = (q, k) => { if (!q) return; b.strokeStyle = `rgba(${c},${k})`; b.lineWidth = 1.5; b.beginPath(); q.forEach((v, i) => i ? b.lineTo(v.x, v.y) : b.moveTo(v.x, v.y)); b.closePath(); b.stroke(); }, hw = (a.w || .4) / 2, ks = M.shape(a);
        if (a.dmg < 0) continue; if (ks === 'throw' || ks === 'round') { const gx = ks === 'throw' && a.to !== undefined ? a.to : a.x, q = P(gx, ks === 'throw' ? .12 : a.d || 0); if (!q) continue; const rx = (a.r !== undefined ? a.r : hw) * V.shot.half * q.s, ry = (a.rd !== undefined ? a.rd * V.shot.gap * q.s : rx) * M.flat(V.cam, q.s); b.fillStyle = `rgba(${c},${al * .7})`; b.beginPath(); b.ellipse(q.x, q.y, rx, ry, 0, 0, 2 * PI); b.fill(); b.fillStyle = `rgba(18,8,24,${.25 + .3 * (a.warn || 0)})`; b.beginPath(); b.ellipse(q.x, q.y, rx * (.3 + .55 * (a.warn || 0)), ry * (.3 + .55 * (a.warn || 0)), 0, 0, 2 * PI); b.fill(); b.strokeStyle = `rgba(${c},${.5 + al * .6})`; b.lineWidth = 1.6; b.beginPath(); b.ellipse(q.x, q.y, rx, ry, 0, 0, 2 * PI); b.stroke(); }
        else if (ks === 'ring' || ks === 'fan' || ks === 'line' || ks === 'trail' || ks === 'body') this.zone(b, V, a, ks, c, al);
        else if (ks === 'sweep' || ks === 'wave') { const d = a.d || 0, e = ks === 'wave' ? .07 : .15, x0 = ks === 'wave' ? Math.max(-1.7, a.x - hw) : a.move ? -1.3 : a.x - hw, x1 = ks === 'wave' ? Math.min(1.7, a.x + hw) : a.move ? 1.3 : a.x + hw; edge(quad(x0, x1, d + e, d - e, `rgba(${c},${al * .8})`), .4 + al * .6); if (!a.live) { const k = U.clamp(a.warn || 0, 0, 1), dir = a.dir < 0 ? -1 : 1; quad(dir > 0 ? x0 : x1 - (x1 - x0) * k, dir > 0 ? x0 + (x1 - x0) * k : x1, d + e, d - e, `rgba(${c},.22)`); } else if (ks === 'sweep' && a.move) quad(a.x - hw - .06, a.x + hw + .06, d + e, d - e, `rgba(${c},.55)`); else for (let i = 0; i < 16; i++) { const q = P(x0 + (x1 - x0) * (i + .5) / 16, d); if (!q) continue; const h = (6 + 5 * sin(i * 2.4 + V.now * 30)) * q.s; if (/shock|bounce/.test(a.kind)) { b.fillStyle = i % 2 ? '#8a6243' : '#6b4a34'; b.fillRect(q.x - 3 * q.s, q.y - h, 6 * q.s, h); b.fillStyle = '#c79c68'; b.fillRect(q.x - 3 * q.s, q.y - h, 6 * q.s, q.s); } } }
        else { const x = a.x, n = 9, k = a.live ? 1 : U.clamp(a.warn || 0, 0, 1); edge(quad(x - hw, x + hw, .94, -.12, `rgba(${c},${al * .5})`), .35 + al * .6); for (let i = 0; i < n; i++) { const e0 = .94 - ((i + (V.now * 2.4) % 1) / n) * 1.06, e1 = Math.max(-.12, e0 - .055); if (e0 < .94 - 1.06 * (.25 + .75 * k)) break; quad(x - hw * .8, x + hw * .8, e0, e1, `rgba(${c},${.12 + al * .6})`); } }
        if (!a.live && !/trail|ring/.test(ks)) this.cue(b, V, a, c);
      }
    },
    arenaRim(b, V) {
      if (V.u <= .6 || !V.B.arena) return;
      const arena = V.B.arena, key = cameraKey(V);
      let cached = rimPaths.get(arena);
      if (!cached || cached.key !== key) {
        const path = new RW.Pixel.Path();
        for (const [x0, d0, x1, d1] of RW.Battle.ground.rim(V.B)) {
          const p = project(V, x0, d0), q = project(V, x1, d1);
          if (p && q) dash(path, p, q);
        }
        cached = { key, path };
        rimPaths.set(arena, cached);
      }
      pixelLayer(b, V, () => {
        b.fillStyle = 'rgba(223,207,165,.5)';
        b.fill(cached.path);
      });
    },
    plantZone(b, V, a) {
      const key = cameraKey(V);
      let cached = plantPaths.get(a);
      if (!cached || cached.key !== key) {
        cached = { key, ...plantShape(V, a) };
        plantPaths.set(a, cached);
      }
      const bright = a.live || a.warn >= .5;
      pixelLayer(b, V, () => {
        b.fillStyle = bright ? 'rgba(32,76,41,.44)' : 'rgba(32,76,41,.28)';
        b.fill(cached.fill);
        b.fillStyle = bright ? 'rgba(141,221,96,.88)' : 'rgba(111,181,85,.68)';
        b.fill(cached.edge);
        if (!a.live) this.cue(b, V, a, '151,224,111');
      });
    },
    domainStone(b, V, stone) {
      const progress = (V.domainProgress - .37 - stone.delay) / .31;
      if (progress < 0) return;
      const atlas = RW.BATTLE_SPRITES.bioment.domain, img = RW.Img.get(atlas.src);
      const q = M.project(V.cam, V.at2(stone.x, stone.d));
      if (!img || !q) return;
      const [w, h] = atlas.cell, col = Math.min(stone.height, Math.floor(progress * 3));
      const scale = Math.min(1, stone.r * q.s / 52);
      const dw = Math.max(1, Math.round(w * scale)), dh = Math.max(1, Math.round(h * scale));
      b.save();
      const radius = dw * (.21 + .065 * col);
      RW.BVScene.disc(b, V.scene.q.shade, q.x + (stone.x > 0 ? 3 : -3), q.y - 1, radius, radius * .32, .35);
      b.translate(Math.round(q.x), Math.round(q.y - atlas.anchorY * scale));
      if (stone.x > 0) b.scale(-1, 1);
      b.drawImage(img, col * w, h, w, h, -Math.round(dw / 2), 0, dw, dh);
      b.restore();
    },
    growth(b, V, a) {
      const tree = a.growth === 'tree', sprite = RW.BATTLE_SPRITES.bioment;
      const atlas = tree ? sprite.domain : sprite.growth, img = RW.Img.get(atlas.src);
      const q = M.project(V.cam, V.at2(a.x, a.d));
      if (!img || !q) return;
      const [w, h] = atlas.cell;
      const col = a.live ? 2 : Number(a.warn >= .5), row = Number(a.growth === 'fern');
      const index = (tree ? sprite.growth.rows : row) * atlas.columns + col;
      let edge = growthMasks[index];
      if (!edge) {
        const mask = RW.BVScene.mk(w, h);
        for (const [x, y] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-1, -1], [-1, 1], [1, -1], [1, 1]]) {
          mask.drawImage(img, col * w, row * h, w, h, x, y, w, h);
        }
        mask.globalCompositeOperation = 'source-in';
        mask.fillStyle = '#9eff78';
        mask.fillRect(0, 0, w, h);
        edge = growthMasks[index] = mask.canvas;
      }
      const scale = Math.min(1, a.r * V.shot.half * q.s / (105 * (tree ? 122 : 96)));
      const dw = Math.max(1, Math.round(w * scale)), dh = Math.max(1, Math.round(h * scale));
      const x = Math.round(q.x - dw / 2), y = Math.round(q.y - atlas.anchorY * scale);
      b.save();
      b.globalAlpha = a.surge ? .85 + .15 * sin(V.now * 12) : .78;
      b.drawImage(edge, x, y, dw, dh);
      b.globalAlpha = 1;
      b.drawImage(img, col * w, row * h, w, h, x, y, dw, dh);
      b.restore();
    },
    // 넓은 땅의 위험: 퍼지는 고리, 부채꼴, 곧은 띠, 남아 있는 자국
    zone(b, V, a, ks, c, al) {
      const H = V.shot.half, G = V.shot.gap, pt = (X, Y) => M.project(V.cam, { x: V.A.x + a.x * H + X, y: V.A.y + (1 - a.d) * G + Y }), poly = L => { b.beginPath(); let n = 0; for (const q of L) if (q) b[n++ ? 'lineTo' : 'moveTo'](q.x, q.y); }, R0 = (a.r || .3) * H, k = a.live ? 1 : U.clamp(a.warn || 0, 0, 1), arc = (r, a0, a1, n = 30) => Array.from({ length: n + 1 }, (_, i) => { const t = a0 + (a1 - a0) * i / n; return pt(Math.cos(t) * r, sin(t) * r); });
      if (ks === 'ring') { const w = (a.band || .1) * H * (V.meC ? V.meC.s : 2); for (const [lw, st] of [[w, `rgba(${c},${.25 + al * .5})`], [2, `rgba(255,255,255,${a.live ? .8 : .3})`]]) { poly(arc(R0, 0, 2 * PI, 48)); b.lineWidth = lw; b.strokeStyle = st; b.stroke(); } return; }
      if (ks === 'fan') { if (a.kind === 'flame' && a.live) return; const a0 = a.ang - a.arc / 2, a1 = a.ang + a.arc / 2, fan = r => { poly([pt(0, 0), ...arc(r, a0, a1)]); b.closePath(); }; fan(R0); b.fillStyle = `rgba(${c},${al * .55})`; b.fill(); b.lineWidth = 1.6; b.strokeStyle = `rgba(${c},${.4 + al * .6})`; b.stroke(); if (!a.live) { fan(R0 * k); b.fillStyle = `rgba(${c},.2)`; b.fill(); } return; }
      if (ks === 'trail') { const l = a.life === undefined ? 1 : a.life, q = pt(0, 0); if (!q) return; const rx = R0 * q.s, ry = rx * M.flat(V.cam, q.s); b.globalAlpha = Math.min(1, l * 2); b.fillStyle = 'rgba(30,12,20,.5)'; b.beginPath(); b.ellipse(q.x, q.y, rx, ry, 0, 0, 2 * PI); b.fill(); for (let i = 0; i < 7; i++) { const t = i * 2.4, m = .25 + (i % 3) * .28; b.fillStyle = i % 2 ? `rgb(${c})` : '#ffd98a'; b.fillRect(q.x + Math.cos(t) * rx * m, q.y + sin(t) * ry * m - Math.abs(sin(V.now * 5 + i)) * 5, 2.5, 2.5); } b.globalAlpha = 1; return; }
      const f = V.B.foe, x2 = a.x2 !== undefined ? a.x2 : a.x, d2 = a.d2 !== undefined ? a.d2 : a.d, ox = (x2 - a.x) * H, oy = (a.d - d2) * G, n = Math.hypot(ox, oy) || 1, w = (a.w || .3) / 2 * H, nx = -oy / n * w, ny = ox / n * w; void f; const seg = (t0, t1, m) => { poly([pt(ox * t0 + nx * m, oy * t0 + ny * m), pt(ox * t1 + nx * m, oy * t1 + ny * m), pt(ox * t1 - nx * m, oy * t1 - ny * m), pt(ox * t0 - nx * m, oy * t0 - ny * m)]); b.closePath(); };
      if (/root/.test(a.kind)) { if (!a.live) { seg(0, 1, .92); b.fillStyle = 'rgba(120,91,53,.25)'; b.fill(); b.strokeStyle = 'rgba(202,164,105,.68)'; b.lineWidth = 1; b.stroke(); } return; }
      seg(0, 1, 1); b.fillStyle = `rgba(${c},${al * .4})`; b.fill(); b.lineWidth = 1.5; b.strokeStyle = `rgba(${c},${.35 + al * .6})`; b.stroke(); const N = Math.max(3, Math.round(n / 26)); b.fillStyle = `rgba(${c},${.15 + al * .6})`; for (let i = 0; i < N; i++) { const t = (i + (V.now * 2.4) % 1) / N; if (t > .2 + .8 * k) break; seg(t, Math.min(1, t + .45 / N), .8); b.fill(); }
    },
    // 피하는 법을 모양으로도 알린다: 낮으면 위로(뛰기), 높으면 방패(막기), 전부면 좌우(비키기)
    cue(b, V, a, c) {
      const q = M.project(V.cam, V.at2(a.to !== undefined ? a.to : /sweep|wave/.test(M.shape(a)) ? 0 : U.clamp(a.x, -.9, .9), /round|sweep|fan/.test(M.shape(a)) ? a.d || 0 : a.to !== undefined ? .16 : .5)); if (!q) return; const s = 2, float = q.y - 3 - Math.abs(sin(V.now * 5)) * 3;
      const qx = a.growth ? snap(q.x) : q.x, y = a.growth ? snap(float) : float, edge = a.growth ? PIXEL : 1.5;
      const px = (x, Y, w, h) => { b.fillStyle = '#1d1020'; b.fillRect(qx + x * s - edge, y + Y * s - edge, w * s + edge * 2, h * s + edge * 2); };
      const on = (x, Y, w, h) => { b.fillStyle = `rgb(${c})`; b.fillRect(qx + x * s, y + Y * s, w * s, h * s); };
      const S = a.height === 'low' ? [[-1, -9, 2, 2], [-2, -7, 4, 2], [-3, -5, 6, 1], [-1, -4, 2, 4]] : a.height === 'high' ? [[-3, -9, 6, 4], [-2, -5, 4, 2], [-1, -3, 2, 2]] : [[-7, -5, 2, 2], [-6, -6, 2, 4], [-4, -5, 3, 2], [1, -5, 3, 2], [4, -6, 2, 4], [5, -5, 2, 2]]; S.forEach(r => px(...r)); S.forEach(r => on(...r));
    },
    // 날아오는 것, 휘두르는 자국
    // 로봇에게서 날아오는 것. 무엇이 어디서 와서 어디에 떨어지는지 눈으로 좇을 수 있게 한다
    THING: { bread: 'item_redbean_bread', bread_big: 'item_redbean_bread', box: 'crate_s', debris: 'crate_s', stone: 'rock_v2', slam: 'rock_v3', bone: 'rock_v1', sign: 'crate_s', firecracker: 'toy_bomb', bomb: 'toy_bomb', mortar: 'toy_bomb', prank: 'toy_ball', shoe: 'toy_ball', root: 'leaf_plant', leaf: 'leaf_plant', stamp: 'gear_big', arm_throw: 'greedy_arm_flying' },
    fly(b, V, a) {
      const f = V.B.foe, k = U.clamp(a.warn || 0, 0, 1), c = this.color(a), shot = a.solid && !a.body, moving = shot && a.live; let x = a.x, d = a.d || 0, z = 16, s = 1, sm = 1;
      if (a.kind === 'flame' && a.live && a.shape === 'cone') {
        const hues = ['#922c2b', '#d35a36', '#efa351', '#f4c476'];
        for (let i = 0; i < 17; i++) {
          const t = (i / 17 + V.now * 2.9) % 1, ang = a.ang + sin(i * 2.09) * a.arc * t * .4;
          const radius = a.r * t, px = Math.cos(ang) * radius / 210, py = -sin(ang) * radius / 185;
          const p = M.project(V.cam, V.at2(a.x + px, a.d + py), 32 - 21 * t);
          if (!p) continue;
          const k = Math.max(1, Math.round((5 * (1 - t) + 1) * p.s));
          b.fillStyle = hues[i % hues.length]; b.fillRect(Math.round(p.x) - k, Math.round(p.y), k * 2, k * 2);
        }
        return true;
      }
      if (a.fromHand && !a.live && f.id === 'bioment') return true;
      if (a.body || a.stay || a.shape === 'cone' || a.shape === 'line' && !a.live) return false;
      if (a.shape === 'ring') { if (!a.live) return true; for (let i = 0; i < 26; i++) { const t = i / 26 * 2 * PI + V.now * .7, q = M.project(V.cam, V.at2(a.x + Math.cos(t) * a.r / 210, a.d - sin(t) * a.r / 185), 5 + 5 * sin(V.now * 14 + i * 1.9)); if (!q) continue; b.fillStyle = i % 3 ? `rgb(${c})` : '#fff'; b.fillRect(q.x - 2, q.y - 3, 4, 6); } return true; }
      if (a.shape === 'line') { const n = 22; for (let i = 0; i < n; i++) { const t = (i + (V.now * 9) % 1) / n, q = M.project(V.cam, V.at2(U.lerp(a.x, a.x2, t), U.lerp(a.d, a.d2, t)), 10 + 4 * sin(V.now * 30 + i)); if (!q) continue; const w = (a.wide || 20) * .34 * q.s; b.fillStyle = `rgba(${c},.75)`; b.fillRect(q.x - w, q.y - w * .8, w * 2, w * 1.6); b.fillStyle = 'rgba(255,255,255,.85)'; b.fillRect(q.x - w * .4, q.y - w * .3, w * .8, w * .6); } return true; }
      if (!shot) { if (a.live) { x = a.x; z = 2; } else { const t = U.clamp((k - .15) / .85, 0, 1); if (!t) return true; x = U.lerp(f.x, a.x, t); d = U.lerp(f.d, a.d, t); z = 26 * (1 - t) + 95 * sin(t * PI); s = 1.15; } } else if (!moving) { if (!a.fromHand) { x = f.x; d = f.d - .04; } z = a.fromHand ? 50 : 34 + 4 * sin(V.now * 12); s = .5 + .5 * k; } else if (a.fromHand) z = Math.max(12, 49 - a.t * 22);
      const big = U.clamp((a.r || 12) / 20, .7, 1.7) * s, name = a.prop || this.THING[a.kind], P = name && RW.PROPS[name], im = P && RW.Img.get(P.src);
      if (moving) for (let i = 4; i > 0; i--) { const q = M.project(V.cam, V.at2(a.x - (a.vx || 0) * i * .022, a.d - (a.vd || 0) * i * .022), z); if (q) { b.fillStyle = `rgba(${c},${.34 - i * .06})`; const w = (6 - i) * big * q.s; b.fillRect(q.x - w, q.y - w, w * 2, w * 2); } }
      const q = a.fromHand && !moving && V.foeC ? { ...this.partXY(V, RW.Battle.part(V.B, 'hand')), s: V.foeC.s } : M.project(V.cam, V.at2(x, d), z); if (!q) return true; b.save(); b.translate(q.x, q.y);
      if (/^water(fist|_drop)$/.test(a.kind)) {
        const size = Math.max(1, Math.round(big * q.s * (a.kind === 'waterfist' ? 2.5 : 1.3)));
        const paint = (color, rows) => {
          b.fillStyle = color;
          for (const [x, y, w, h] of rows) b.fillRect(x * size, y * size, w * size, h * size);
        };
        if (a.live && !shot) {
          paint('#4096c7', [[-7, -1, 14, 2], [-4, -2, 8, 1]]);
          paint('#c6edf5', [[-5, -1, 9, 1], [-6, -5, 1, 2], [2, -7, 1, 2], [5, -4, 1, 2]]);
        } else {
          paint('#235e86', [[-3, -5, 5, 1], [-5, -4, 10, 5], [-4, 1, 8, 2], [-2, 3, 4, 1]]);
          paint('#409ed0', [[-3, -3, 7, 4], [-2, 1, 5, 2], [-4, -2, 2, 2]]);
          paint('#c6edf5', [[-3, -4, 5, 1], [1, -3, 2, 1], [-2, 1, 3, 1], [-6, -4, 1, 1], [5, -6, 1, 2]]);
        }
      } else if (a.kind === 'sentry_round') {
        if (a.live) {
          b.rotate(Math.atan2(a.vd, a.vx) * .6);
          b.fillStyle = '#aa5b44'; b.fillRect(-7, -2, 12, 4);
          b.fillStyle = '#ffe5a4'; b.fillRect(-4, -1, 9, 2);
        }
      } else if (im) { const w = P.rect[2], h = P.rect[3], g = Math.min(1, (a.kind === 'arm_throw' ? 62 : /^bread/.test(a.kind) ? 40 : 27) / Math.max(w, h) * big * q.s); b.rotate(Math.round(V.now * 7 / .4) * .4); b.scale(g, g); b.drawImage(im, ...P.rect, -w / 2, -h / 2, w, h); }
      else { const w = Math.round(6 * big * q.s), t = Math.floor(V.now * 14) % 2; b.fillStyle = `rgba(${c},.35)`; b.fillRect(-w * 1.6, -w * .8, w * 3.2, w * 1.6); b.fillRect(-w * .8, -w * 1.6, w * 1.6, w * 3.2); b.fillStyle = `rgb(${c})`; b.fillRect(-w, -w, w * 2, w * 2); b.fillStyle = '#fff'; b.fillRect(-w * .5 + t, -w * .5, w, w); }
      b.restore(); return true;
    },
    // 로봇의 에너지: 머리 위의 작은 막대. 다 차면 스킬이 나온다
    gauge(b, V) { const B = V.B, sk = B.skill; if (!sk || B.foe.id === 'bioment' || V.u < .3 && B.phase !== 'menu') return; const q = M.project(V.cam, V.at2(B.foe.x, B.foe.d), V.u > .5 ? 74 : 60); if (!q) return; const w = 44, x = Math.round(q.x - w / 2), y = Math.round(Math.max(40, q.y)); b.fillStyle = '#1d1020'; b.fillRect(x - 2, y - 2, w + 4, 8); b.fillStyle = '#4a4660'; b.fillRect(x, y, w, 4); b.fillStyle = B.energy >= 1 && Math.floor(V.now * 8) % 2 ? '#fff' : `rgb(${sk.tint})`; b.fillRect(x, y, Math.round(w * Math.min(1, B.energy)), 4); },
    earthGreedy(b, V) {
      if (V.B.foe.id !== 'greedy_earth' || !V.foeR) return;
      const m = V.B.mem, r = V.foeR, fist = RW.BVActors.partXY(V, RW.Battle.part(V.B, 'fist'));
      const prop = (name, at, width, angle = 0) => {
        const p = RW.PROPS[name], img = RW.Img.get(p.src);
        if (!img || !at) return; width = Math.min(width, p.rect[2]);
        const ratio = width / p.rect[2], h = p.rect[3] * ratio;
        b.save(); b.translate(at.x, at.y); b.rotate(angle);
        b.drawImage(img, ...p.rect, -width / 2, -h / 2, width, h); b.restore();
      };
      for (const piece of V.B.loot || []) {
        const at = M.project(V.cam, V.at2(piece.x, piece.d), 5);
        if (!at) continue;
        prop('greedy_arm_debris', at, 24 * at.s);
        const y = at.y - 15 * at.s;
        b.fillStyle = '#fff1bc'; b.fillRect(at.x - 1, y - 3, 2, 6); b.fillRect(at.x - 3, y - 1, 6, 2);
      }
      if (m.firstThrow) {
        const t = U.clamp((V.w.time - m.firstThrow.t) / .5, 0, 1);
        const end = M.project(V.cam, V.at2(m.firstThrow.x, m.firstThrow.d), 10);
        if (end) prop('greedy_arm_flying', { x: U.lerp(r.x + r.w * .68, end.x, t), y: U.lerp(r.y + r.h * .28, end.y, t) - sin(t * PI) * 64 }, 80, t * 5);
      }
      if (m.supportAt === undefined || !fist || V.B.foe.oneArm) return;
      const arriving = U.clamp((V.w.time - m.supportAt) / .45, 0, 1);
      const leaving = m.supportLeaving === undefined ? 0 : U.clamp((V.w.time - m.supportLeaving) / .55, 0, 1);
      const side = fist.x < r.x + r.w * .5 ? -1 : 1;
      const x = U.clamp(fist.x + side * 88, 48, 592);
      const harnessY = U.lerp(-36, fist.y - 81, arriving) - leaving * 150;
      const tied = m.stuck && !m.supportReleased;
      const pull = tied ? U.clamp((V.w.time - m.supportAt - .45) / .32, 0, 1) : 0;
      const inward = -side;
      const shoulder = { x: x + inward * 12, y: harnessY + 14 };
      const elbow = { x: x + inward * 22, y: harnessY + 11 + pull * 7 };
      const grip = { x: x + inward * (31 - 7 * pull), y: harnessY + 21 + pull * 7 };
      const web = (from, control, to, phase = 0) => {
        const length = Math.hypot(control.x - from.x, control.y - from.y) + Math.hypot(to.x - control.x, to.y - control.y);
        const steps = Math.max(2, Math.ceil(length / 1.1));
        for (let i = 0; i <= steps; i++) {
          const t = i / steps, inv = 1 - t;
          const px = Math.round(inv * inv * from.x + 2 * inv * t * control.x + t * t * to.x);
          const py = Math.round(inv * inv * from.y + 2 * inv * t * control.y + t * t * to.y);
          b.fillStyle = '#5d545c'; b.fillRect(px, py + 1, 2, 1);
          b.fillStyle = (Math.floor(i / 3) + phase) % 3 === 0 ? '#eadfd1' : '#b9aba9';
          b.fillRect(px, py, 2, 1);
        }
      };
      if (leaving < 1) {
        const hook = { x, y: harnessY + 7 };
        web({ x: x + side * 7, y: -4 }, { x: x + side * 3, y: hook.y * .55 }, hook);
      }
      if (tied) {
        const edge = { x: fist.x + side * 17, y: fist.y - 4 };
        const from = leaving < 1 ? grip : { x: x + side * 7, y: -4 };
        web(from, { x: U.lerp(from.x, edge.x, .55), y: U.lerp(from.y, edge.y, .72 - pull * .23) }, edge);
        for (const offset of [-4, 1, 6]) {
          web({ x: fist.x + side * 17, y: fist.y + offset },
            { x: fist.x, y: fist.y + offset + 10 },
            { x: fist.x - side * 15, y: fist.y + offset + 5 }, offset);
        }
      }
      if (leaving < 1) {
        const art = RW.BVActors.foeArt({ id: 'spanner', ent: { sprite: 'spanner' }, state: 'repaired' }, 'idle', 0, V.now);
        if (art) RW.BVActors.blit(b, art, x, harnessY + 35, 78 / art.w, {});
        if (tied && leaving < 1) {
          const path = (color, width) => {
            b.strokeStyle = color; b.lineWidth = width;
            b.beginPath(); b.moveTo(shoulder.x, shoulder.y); b.lineTo(elbow.x, elbow.y); b.lineTo(grip.x, grip.y);
            b.stroke();
          };
          path('#32252d', 6); path('#9e7550', 3);
          b.fillStyle = '#c9a678'; b.fillRect(Math.round(elbow.x) - 1, Math.round(elbow.y) - 1, 3, 3);
          b.fillStyle = '#d6b383'; b.fillRect(Math.round(grip.x) - 2, Math.round(grip.y) - 2, 4, 2);
          b.fillRect(Math.round(grip.x) - 2, Math.round(grip.y) + 1, 4, 2);
        }
      }
    },

    air(b, V, list) {
      this.earthGreedy(b, V);
      // 뛰어다닐 수 있는 땅의 가장자리
      // 필드의 가장자리: 정말 걸을 수 있는 땅의 모양을 따라 긋는다. 벽 앞에서 멈추는 까닭이 눈에 보여야 한다
      this.arenaRim(b, V);
      this.gauge(b, V); list = (list || []).filter(a => !a.growth && !((a.shape && a.shape !== 'rect') && !/web|^drop|sound|tail|whip|boom|root/.test(a.kind) && this.fly(b, V, a)));
      for (const a of list || []) {
        if (/^drop/.test(a.kind) && !a.live && a.kind !== 'drop_real') { this.web(b, V, a, (1 - U.clamp(a.warn, 0, 1)) * 130 + 10); } else if (M.shape(a) === 'throw' || a.kind === 'drop') { if (/web/.test(a.kind)) { this.web(b, V, a, 26); continue; } const live = a.live || a.kind === 'drop', k = U.clamp(a.warn || 0, 0, 1), z = a.kind === 'drop' ? (1 - k) * 90 : live ? 22 + 14 * sin(U.clamp(a.d, 0, 1) * PI) : 40 + 6 * k, c = M.project(V.cam, V.at2(a.x, live ? a.d || 0 : V.B.foe.d - .03), z), d = RW.PROPS[a.prop] || RW.PROPS[a.kind === 'stone' ? 'rock_v2' : a.kind === 'ball' ? 'boulder' : 'rock_v3'], i = c && d && RW.Img.get(d.src); if (!i) continue; b.save(); b.translate(c.x, c.y); b.rotate(live ? Math.round(V.now * 9 / .4) * .4 : 0); b.scale(Math.min(1, c.s), Math.min(1, c.s)); b.drawImage(i, ...d.rect, -d.rect[2] / 2, -d.rect[3] / 2, d.rect[2], d.rect[3]); b.restore(); }
        else if (a.kind === 'tail' && a.live || a.kind === 'whip' && a.live || a.kind === 'boom' && a.live) this.limb(b, V, a); else if (a.kind === 'sound' && a.live || a.kind === 'sound_ring' && a.live) this.sound(b, V, a); else if (/root/.test(a.kind) && a.live) this.roots(b, V, a); else if (M.shape(a) === 'sweep' && a.live && !a.move) { const c = M.project(V.cam, V.at2(a.x, a.d || 0), a.height === 'low' ? 5 : 24); if (!c) continue; const rx = (a.w || 1) / 2 * V.shot.half * c.s; b.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) { b.globalAlpha = .5 - i * .14; b.strokeStyle = '#ffe9c0'; b.lineWidth = (5 - i) * 2; b.beginPath(); b.ellipse(c.x, c.y, rx * (1 - i * .06), 14 * c.s * .5, 0, .1 * PI, .9 * PI); b.stroke(); } b.globalAlpha = 1; b.globalCompositeOperation = 'source-over'; }
      }
    },

    web(b, V, a, z) { const c = M.project(V.cam, V.at2(a.x, a.live && a.to !== undefined || a.to !== undefined ? a.d : a.d || 0), z); if (!c) return; const r = 9 * c.s; b.strokeStyle = '#f0f2ff'; b.lineWidth = 1.4; for (let k = 1; k <= 3; k++) { b.beginPath(); for (let i = 0; i <= 8; i++) { const q = i * PI / 4 + V.now * 2; b[i ? 'lineTo' : 'moveTo'](c.x + Math.cos(q) * r * k / 3, c.y + sin(q) * r * k / 3); } b.stroke(); } b.beginPath(); for (let i = 0; i < 4; i++) { const q = i * PI / 4 + V.now * 2; b.moveTo(c.x - Math.cos(q) * r, c.y - sin(q) * r); b.lineTo(c.x + Math.cos(q) * r, c.y + sin(q) * r); } b.stroke(); },
    // 꼬리, 덩굴, 팔: 로봇에게서 뻗어 나와 땅을 쓸고 간다
    limb(b, V, a) { const f = V.foeC, c = M.project(V.cam, V.at2(a.x, a.d || 0), 7); if (!f || !c) return; const C = { tail: ['#1d1020', '#3f7a3c', '#7fbf5a'], whip: ['#1d1020', '#6a5a78', '#b7a6c8'], boom: ['#1d1020', '#a8702c', '#f0b93c'] }[a.kind], w = { tail: 15, whip: 6, boom: 14 }[a.kind], x0 = f.x, y0 = f.y - 34 * f.s; for (let i = 0; i <= 26; i++) { const t = i / 26, x = x0 + (c.x - x0) * t + sin(t * PI) * (a.x > 0 ? 40 : -40), y = y0 + (c.y - y0) * t, r = w * (.55 + .45 * (1 - t)) * (f.s + (c.s - f.s) * t) * .5; b.fillStyle = C[0]; b.beginPath(); b.arc(x, y, r + 2, 0, 2 * PI); b.fill(); } for (let i = 0; i <= 26; i++) { const t = i / 26, x = x0 + (c.x - x0) * t + sin(t * PI) * (a.x > 0 ? 40 : -40), y = y0 + (c.y - y0) * t, r = w * (.55 + .45 * (1 - t)) * (f.s + (c.s - f.s) * t) * .5; b.fillStyle = C[1]; b.beginPath(); b.arc(x, y, r, 0, 2 * PI); b.fill(); b.fillStyle = C[2]; b.fillRect(x - r * .5, y - r * .8, r * .9, r * .45); } if (R() < .6) V.burst(1, V.at2(a.x, a.d || 0), ['#b8a488', '#8a6243'], { v: 40, vz: 40 }); },
    sound(b, V, a) { b.strokeStyle = '#fff0b8'; for (let i = 0; i < 4; i++) { const ring = a.kind === 'sound_ring', d = ring ? (a.d || 0) + i * .05 : .9 - ((V.now * 3 + i / 4) % 1), c = M.project(V.cam, V.at2(ring ? 0 : a.x, d), 20); if (!c) continue; b.globalAlpha = ring ? .8 - i * .18 : .75; b.lineWidth = 2; b.beginPath(); b.ellipse(c.x, c.y, (ring ? 1.4 : a.w / 2) * V.shot.half * c.s, (ring ? 10 : 14) * c.s, 0, ring ? 0 : .15 * PI, ring ? 2 * PI : .85 * PI); b.stroke(); } b.globalAlpha = 1; },
    roots(b, V, a) {
      const growth = .35 + .65 * sin(U.clamp(a.t / (a.liveT || .3), 0, 1) * PI);
      const line = a.x2 !== undefined && a.d2 !== undefined;
      const points = [];
      const branches = (p, i) => {
        const size = Math.max(1, Math.round(p.s * growth * 2));
        const side = i % 2 ? 1 : -1;
        const run = (color, width, offset) => {
          b.strokeStyle = color; b.lineWidth = width * size; b.lineJoin = "bevel";
          b.beginPath(); b.moveTo(p.x - side * 2 * size, p.y + offset);
          b.lineTo(p.x + side * 4 * size, p.y - 6 * size + offset);
          b.lineTo(p.x + side * 9 * size, p.y - 8 * size + offset);
          b.lineTo(p.x + side * 13 * size, p.y - 14 * size + offset); b.stroke();
        };
        run('#352923', 3, 0); run('#826447', 1.2, -size);
        b.fillStyle = '#8c925b'; b.fillRect(Math.round(p.x + side * 10 * size), Math.round(p.y - 12 * size), 2 * size, size);
      };
      for (let i = 0; i <= (line ? 12 : 3); i++) {
        const t = i / (line ? 12 : 3);
        const x = line ? U.lerp(a.x, a.x2, t) : a.x + (t - .5) * (a.w || .24);
        const d = line ? U.lerp(a.d, a.d2, t) : (a.d || .5) + .06 * sin(i * 2.6);
        const p = M.project(V.cam, V.at2(x + sin(i * 2.9) * .022, d), 4 * growth);
        if (p) points.push(p);
      }
      if (points.length < 2) return;
      b.save();
      for (const [color, width, y] of [['#382b26', 5, 1], ['#83644a', 3, 0], ['#b39060', 1, -1]]) {
        b.strokeStyle = color; b.lineWidth = width; b.lineJoin = "bevel"; b.beginPath();
        points.forEach((p, i) => i ? b.lineTo(Math.round(p.x), Math.round(p.y) + y) : b.moveTo(Math.round(p.x), Math.round(p.y) + y)); b.stroke();
      }
      points.forEach((p,i) => { if (i % 2 === 0) branches(p,i/2); });
      b.restore();
    },
  });
})(globalThis);
