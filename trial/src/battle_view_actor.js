// 전투에 서는 것들: 로봇, 아론, 어시드, 땅 위의 위험 표시, 부위 표시, 입자. 상태를 읽기만 한다.
// 전투용 큰 그림(RW.SPRITES_BATTLE)이 있으면 그것을, 없으면 필드 그림을 확대해 쓴다.
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, M = RW.BVMath, PI = Math.PI, R = Math.random, sin = Math.sin;
  const mk = (w, h) => RW.Pixel.canvas(w, h);
  const FIELD = { idle: ['down', 0], warn: ['act', 0], attack: ['act', 1], hurt: ['act', 2], exposed: ['act', 2], broken: ['act', 3], joy: ['down', 1] };
  const BOSS = { idle: 'idle', warn: 'raise', attack: 'slam', hurt: 'idle', exposed: 'open', broken: 'fall', joy: 'idle' };
  const AARON = { idle: ['aaron', 'up', 1], step: ['aaron', 'up', -1], jump: ['act', 'jump', 1], guard: ['act', 'guard', 1], hit: ['act', 'hit', 1], swing: ['act', 'atk_up', -2], throw: ['act', 'aim', 1] };

  const A = RW.BVActors = {
    Z: 60, BIG: 2.6, // 뛴 높이 1이 땅 px로 얼마인가, 전투용 그림이 1:1로 보이는 확대율
    // 그림 한 장: {src, sx, sy, w, h, ax, ay, k(확대율 1일 때의 크기), frame, big}
    bigCell(id, pose, t) { const s = (RW.BATTLE_SPRITES || {})[id]; if (!s || !s.poses || !RW.battleCell || !RW.Img.get(s.src)) return null; const p = s.poses[pose] ? pose : (M.POSE[pose] || []).find(q => s.poses[q]) || 'idle', c = RW.battleCell(id, p, t); c.k = 1 / (s.scale || this.BIG); c.id = id; c.big = true; c.pose = p; return c; },
    cell(id, row, col) { const s = RW.SPRITES[id]; return { src: s.src, sx: col * s.cell[0], sy: row * s.cell[1], w: s.cell[0], h: s.cell[1], ax: s.anchor[0], ay: s.anchor[1], k: 1, frame: col }; },
    foeArt(f, pose, t, now) {
      if (f.id === 'greedy_earth' && f.oneArm) {
        const rows = RW.SPRITES.greedy_earth.rows;
        const row = pose === 'fall' || pose === 'broken' ? rows.fall :
          pose === 'open' ? rows.open :
          /throw|rip|raise|slam/.test(pose) ? rows.one_throw : rows.one_idle;
        return this.cell(f.id, row, row === rows.one_idle ? Math.floor(now * 4) % 4 : Math.min(3, Math.floor(t * 6)));
      }
      if (f.id === 'secon' && pose === 'broken') {
        const body = this.bigCell(f.id, 'idle', 0);
        if (body) { body.sy += 103; body.h -= 103; body.ay -= 103; return body; }
      }
      if (f.id === 'jener' && pose === 'repair_kneel') {
        const art = this.cell(f.id, RW.SPRITES[f.id].rows.act_up, 2);
        art.h -= 18; art.ay -= 18;
        return art;
      }
      if (f.id === 'chaiplan' && pose === 'repair_side') return this.cell(f.id, RW.SPRITES[f.id].rows.right, 1);
      if (f.id === 'chaicar' && f.reversing && /warn|attack/.test(pose)) {
        const s = RW.SPRITES.chaicar_car;
        return this.cell('chaicar_car', s.rows.up, pose === 'attack' ? Math.floor(now * 9) % 4 : 1);
      }
      if (f.id === 'chaiship' && f.state === 'repaired' && RW.SPRITES.chaiship_boat) return this.cell('chaiship_boat', RW.SPRITES.chaiship_boat.rows.down, 1);
      if (f.id === 'construp' && f.back && pose === 'idle') pose = 'exposed';
      const base = (f.ent && f.ent.sprite) || f.id, fix = f.state === 'repaired', big = this.bigCell(fix && (RW.BATTLE_SPRITES || {})[base + '_fixed'] ? base + '_fixed' : base, pose, /idle|joy|exposed/.test(pose) ? now : t); if (big) return big;
      const id = fix && RW.SPRITES[base + '_fixed'] ? base + '_fixed' : base, s = RW.SPRITES[id]; if (!s) return null;
      if (s.rows.raise !== undefined) { const r = BOSS[pose] || 'idle'; return this.cell(id, s.rows[r], r === 'idle' ? Math.floor(now * 4) % 4 : Math.min(3, Math.floor(t * 6))); }
      const q = FIELD[pose] || FIELD[(M.POSE[pose] || []).find(z => FIELD[z])] || FIELD.idle; return this.cell(id, s.rows[q[0]] !== undefined ? s.rows[q[0]] : s.rows.down || 0, q[1]);
    },
    // 덩치에 따라 화면에 담기는 배율
    foeScale(c) { if (c.big) return Math.min(1, 200 / c.ay * (/greedy/.test(c.id) ? 1.12 : 1)); const h = c.ay; return h > 92 ? 92 / h : h < 46 ? Math.min(1.25, 46 / h) : 1; },
    foeMotion(pose, t, now) { // 몸짓: 숨쉬기, 움츠림, 튀어나감
      switch (pose) {
        case 'warn': { const k = U.clamp(t / .5, 0, 1); return { x: sin(now * 46) * 1.1 * k, y: 0, sx: 1 + .07 * k, sy: 1 - .09 * k, r: 0 }; }
        case 'attack': { const k = U.clamp(t / .16, 0, 1); return { x: 0, y: 0, sx: 1.05 - .05 * k, sy: 1.1 - .1 * k, r: 0 }; }
        case 'hurt': { const k = Math.max(0, 1 - t / .35); return { x: sin(now * 60) * 4 * k, y: -3 * k, sx: 1 - .06 * k, sy: 1 + .05 * k, r: .1 * k }; }
        case 'exposed': return { x: sin(now * 31) * .5, y: 1, sx: 1.02, sy: .96 + .012 * sin(now * 5), r: .035 * sin(now * 2.2) };
        case 'broken': { const k = U.clamp(t / .5, 0, 1); return { x: 0, y: 2 * k, sx: 1 + .05 * k, sy: 1 - .08 * k, r: .06 * k }; }
        case 'joy': return { x: 0, y: -Math.abs(sin(now * 6)) * 6, sx: 1, sy: 1 + .03 * sin(now * 12), r: .04 * sin(now * 6) };
        default: return { x: 0, y: 0, sx: 1 - .008 * sin(now * 3.1), sy: 1 + .014 * sin(now * 3.1), r: 0 };
      }
    },
    tint: null,
    // 그림자가 될 검은 그림은 칸마다 한 번만 만든다
    shades: new Map(), shade(c, i) { const k = c.src + c.sx + ',' + c.sy; let q = this.shades.get(k); if (!q) { if (this.shades.size > 60) this.shades.clear(); const x = mk(c.w, c.h); x.drawImage(i, c.sx, c.sy, c.w, c.h, 0, 0, c.w, c.h); x.globalCompositeOperation = 'source-atop'; x.fillStyle = '#150a26'; x.fillRect(0, 0, c.w, c.h); q = x.canvas; this.shades.set(k, q); } return q; },
    // 화면 칸에 맞게 줄인 그림 위에 번쩍임을 얹는다
    lit(c, i, W, H, o) { const q = this.glare && this.glare.canvas.width === W && this.glare.canvas.height === H ? this.glare : this.glare = mk(W, H); q.globalCompositeOperation = 'source-over'; q.globalAlpha = 1; q.clearRect(0, 0, W, H); q.drawImage(RW.Pixel.fit(i, c.sx, c.sy, c.w, c.h, W, H, c.src), 0, 0); q.globalCompositeOperation = 'source-atop'; q.globalAlpha = Math.min(1, o.flash); q.fillStyle = o.color || '#fff'; q.fillRect(0, 0, W, H); return q.canvas; },
    // 발밑을 축으로 그린다. o: {flash, color, shadow, a}
    blit(b, c, x, y, k, m, o = {}) {
      const i = RW.BVPic(c.src); if (!i) return; const { w, h } = c; let im = i, sx = c.sx, sy = c.sy; if (o.shadow) { im = this.shade(c, i); sx = sy = 0; }
      else if (o.flash > 0) { const t = this.tint = this.tint && this.tint.canvas.width >= w && this.tint.canvas.height >= h ? this.tint : mk(Math.max(320, w), Math.max(320, h)); t.globalCompositeOperation = 'source-over'; t.globalAlpha = 1; t.clearRect(0, 0, w, h); t.drawImage(i, sx, sy, w, h, 0, 0, w, h); t.globalCompositeOperation = 'source-atop'; t.globalAlpha = Math.min(1, o.flash); t.fillStyle = o.color || '#fff'; t.fillRect(0, 0, w, h); im = t.canvas; sx = sy = 0; }
      b.save(); b.translate(x + (m.x || 0) * k, y + (m.y || 0) * k); if (o.shadow) { b.globalAlpha = o.shadow; b.transform(1, 0, -.75, .26, 0, 0); } else if (o.a !== undefined) b.globalAlpha = o.a; if (m.r) b.rotate(m.r); let kx = k * (m.sx || 1), ky = k * (m.sy || 1); kx = Math.min(1, kx); ky = Math.min(1, ky); /* 어떤 그림도 제 크기까지만 늘었다 준다 */ if (o.shadow && m.r) { const q = Math.cos(m.r), e = Math.sin(m.r), f = Math.max(1, Math.hypot(q - .75 * e, .26 * e), Math.hypot(e + .75 * q, .26 * q)); kx /= f; ky /= f; } /* 기운 몸의 그림자가 늘어나지 않게 */ b.scale(kx, ky); if (o.shadow) b.drawImage(im, -c.ax, -c.ay, w, h); else if (c.big && k < .8) { const W = Math.max(1, Math.round(w * kx)), H = Math.max(1, Math.round(h * ky)); b.drawImage(im === i ? RW.Pixel.fit(i, c.sx, c.sy, w, h, W, H, c.src) : this.lit(c, i, W, H, o), -c.ax, -c.ay, W / kx, H / ky); } else b.drawImage(im, sx, sy, w, h, -c.ax, -c.ay, w, h); b.restore();
    },
    blob(b, c, rx, a = .34, rat = .26) { RW.BVScene.disc(b, '18,8,24', c.x, c.y - c.s, rx * c.s, Math.max(1.5, rx * rat * c.s), a); },

    foe(b, V, f) {
      V.foeR = null; const p = V.foeAt, c = M.project(V.cam, p); if (!c || c.s > 7) return; const z = (f.z || 0) * this.Z, drained = f.id === 'greedy_water' && V.B.mem.bare;
      const burnerBack = f.id === 'burner' && V.B.side === 'back';
      const repairing = V.B.phase === 'repair';
      let pose = V.fp.pose;
      if (repairing && f.id === 'chaiplan') pose = 'repair_side';
      if (repairing && f.id === 'jener' && V.B.repair.step < 3) pose = 'repair_kneel';
      const waterStep = f.id === 'greedy_water' && V.B.mem.stage;
      const waterSprite = drained ? 'greedy_water_s' : waterStep === 3 ? 'greedy_water_m' : null;
      const a = burnerBack && pose !== 'broken' ? this.cell('burner', RW.SPRITES.burner.rows.up, 1) : waterSprite && pose !== 'broken' ? this.cell(waterSprite, RW.SPRITES[waterSprite].rows.down, Math.floor(V.now * 4) % 4) : this.foeArt(f, pose, V.fp.t, V.now); if (!a) return; const k0 = a.k * this.foeScale(a) * (drained ? .69 : f.id === 'greedy_fire' && V.B.mem.bare ? .76 : 1), k = Math.min(1, c.s * k0), m = this.foeMotion(a.big && /exposed|joy|warn/.test(V.fp.pose) ? 'idle' : V.fp.pose, V.fp.t, V.now), y = c.y - z * c.s, fade = (V.u > .5 && c.s > 2.35 ? Math.max(0, 1 - (c.s - 2.35) / .5) : 1) * V.veil; if (a.big) { m.x /= a.k; m.y /= a.k; } if (V.fp.pose === 'warn') m.x += sin(V.now * 46) * .7 / a.k; if (f.shake > 0) m.x += sin(V.now * 58) * 2.4 * f.shake / a.k;
      if (f.id === 'secon' && pose === 'broken') {
        const fall = Math.min(1, V.fp.t / .48);
        m.r = -Math.PI * M.ease(fall); m.y = -86 * fall;
      }
      this.blob(b, c, a.big ? 34 : a.w * k / c.s * .3, (z > 2 ? .2 : .36) * fade * V.veil, V.rat); if (!V.w.map.dark && z < 2 && fade > .99) this.blit(b, a, c.x, c.y - 1, k, m, { shadow: .2, color: '#150a26' });
      const warm = V.fp.pose === 'warn' ? .1 + .08 * sin(V.now * 18) : 0; this.blit(b, a, c.x, y, k, m, Object.assign({ a: fade }, f.flash > 0 ? { flash: .5, color: '#fff0d0' } : warm ? { flash: warm, color: f.id === 'bioment' ? '#9de8a4' : '#ff9a3c' } : {}));
      if (f.id === 'jener' && pose === 'repair_kneel') {
        b.save();
        b.translate(Math.round(c.x + k * 26), Math.round(y + k * 6)); b.scale(k, k);
        b.fillStyle = '#302e3a';
        b.fillRect(0, -17, 16, 10); b.fillRect(2, -7, 12, 3); b.fillRect(5, -4, 6, 3);
        b.fillStyle = '#7e4c42'; b.fillRect(2, -16, 12, 8); b.fillRect(4, -8, 8, 3);
        b.fillStyle = '#d8a460'; b.fillRect(3, -15, 10, 2);
        b.fillRect(5, -13, 6, 2); b.fillRect(7, -11, 2, 2);
        b.fillStyle = '#e2b77a'; b.fillRect(1, -16, 2, 6);
        b.restore();
      } else if (f.id === 'jener' && f.state === 'repaired' && !a.big) {
        const lensX = Math.round(c.x - 3 * k), lensY = Math.round(y - 46 * k);
        b.fillStyle = '#323641'; b.fillRect(lensX, lensY, 8 * k, 3 * k);
        b.fillStyle = '#e6d4aa'; b.fillRect(lensX + k, lensY, 6 * k, k);
      }
      if (f.id === 'rescued' && /idle|exposed|look/.test(pose)) {
        b.save(); b.globalAlpha = fade;
        b.translate(c.x + m.x * k, y + m.y * k);
        if (m.r) b.rotate(m.r);
        b.scale(k * m.sx, k * m.sy);
        b.translate(-a.ax, -a.ay);
        b.fillStyle = '#522c32'; b.fillRect(36, 48, 6, 6); b.fillRect(32, 52, 6, 5);
        b.fillRect(40, 46, 20, 5); b.fillRect(44, 51, 13, 2);
        b.fillStyle = '#b76455'; b.fillRect(33, 53, 3, 2);
        b.fillRect(36, 50, 4, 2); b.fillRect(40, 47, 19, 2);
        b.fillStyle = '#dba980';
        for (const sx of [42, 45, 48, 51, 54, 57]) b.fillRect(sx, 48 + (sx % 2), 1, 2);
        b.restore();
      }
      V.foeR = { x: c.x + m.x * k - a.ax * k, y: y + m.y * k - a.ay * k, w: a.w * k, h: a.h * k }; V.foeC = c; V.foeCell = a;
      if (f.id === 'greedy_water' && V.w.temp.pierLight && !drained) {
        const x = Math.round(c.x - k * 7), y = Math.round(c.y - k * 48);
        b.save(); b.globalAlpha = fade * (.55 + .12 * sin(V.now * 3));
        b.fillStyle = '#e0bc68'; b.fillRect(x - 6, y - 4, 12, 8);
        b.fillStyle = '#fff0b1'; b.fillRect(x - 3, y - 2, 6, 4);
        b.restore();
      }
      if (f.id === 'secon' && pose === 'broken' && a.big) {
        const slow = U.clamp(V.fp.t / 1.2, 0, 1), angle = (1 - (1 - slow) ** 2) * Math.PI * 5;
        b.save(); b.translate(c.x, y + m.y * k); b.rotate(m.r); b.scale(k, k);
        b.strokeStyle = '#797172'; b.lineWidth = 2;
        for (const [wx, wy] of [[119, 167], [169, 175]]) {
          for (let i = 0; i < 3; i++) {
            const t = angle + i * Math.PI * 2 / 3;
            b.beginPath(); b.moveTo(wx - a.ax + Math.cos(t), wy - 190 + Math.sin(t));
            b.lineTo(wx - a.ax + 5 * Math.cos(t), wy - 190 + 5 * Math.sin(t)); b.stroke();
          }
        }
        b.restore();
      }
      if (f.id === 'secon' && pose === 'broken' && V.fp.t >= .3) {
        const t = U.clamp((V.fp.t - .3) / .36, 0, 1);
        const x = c.x + 20 + t * 36 * c.s, y = c.y - Math.sin(t * Math.PI) * 13 * c.s;
        const box = RW.PROPS.crate_s, picture = box && RW.Img.get(box.src);
        if (picture) {
          b.save(); b.translate(x, y); b.rotate((1 - t) * -.78);
          b.drawImage(picture, ...box.rect, -10, -22, Math.min(23, box.rect[2]), Math.min(23, box.rect[3]));
          b.fillStyle = '#d1ad78'; b.fillRect(-5, -18, 9, 7);
          b.fillStyle = '#946348'; b.fillRect(-1, -18, 2, 7);
          b.restore();
        }
      }
      if (burnerBack && pose !== 'broken') {
        const q = this.partXY(V, RW.Battle.part(V.B, 'valve'));
        b.fillStyle = '#3d3239'; b.fillRect(Math.round(q.x) - 7, Math.round(q.y) - 5, 14, 11);
        b.fillStyle = V.B.mem.fire ? '#ce916a' : '#918071'; b.fillRect(Math.round(q.x) - 5, Math.round(q.y) - 4, 10, 8);
        b.fillStyle = '#55464d'; b.fillRect(Math.round(q.x) - 1, Math.round(q.y) - 2, 2, 4);
      }
      if (drained) {
        const art = RW.PROPS.capsule_sea, img = art && RW.Img.get(art.src);
        if (img) b.drawImage(img, ...art.rect, c.x - 16, c.y - 16, Math.min(32, art.rect[2]), Math.min(17, art.rect[3]));
      }
    },
    // 부위가 지금 화면 어디에 있는가. 전투용 그림은 자세와 프레임마다 자리가 따로 있다
    partUV(a, p) { if (a && a.big && RW.battlePart) { const q = M.partArt(a.id.replace('_fixed', ''), p, RW.BATTLE_SPRITES[a.id]), at = q && RW.battlePart(a.id, q, a.pose, a.frame); if (at) return at; } return p.at; },
    partXY(V, p) { if (!V.foeR) return null; if (V.B.foe.id === 'greedy_water' && V.B.mem.bare && p.id === 'capsule') return { x: V.foeC.x, y: V.foeC.y - 9 }; const a = V.foeCell, at = this.partUV(a, p); return M.partAt(V.foeR, at); },
    aaronArt(w, pose, t, stride) {
      const selected = w.battle?.aim?.tool || w.battle?.repair?.tool || w.G.weapon; const it = RW.ITEMS[selected] || {}, tool = it.upgradeFrom || selected, S2 = RW.BATTLE_SPRITES || {}, id = S2['aaron_back_' + tool] ? 'aaron_back_' + tool : 'aaron_back', fr = pose === 'step' && stride.lean > .05 && S2[id] && S2[id].poses.step_r ? 'step_r' : pose, big = this.bigCell(id, fr, pose === 'idle' || pose === 'look' || pose === 'step' ? stride.now : t); if (big) return big; const alt = { look: 'idle', item: 'throw', down: 'hit' }[pose];
      const q = AARON[pose] || AARON[alt] || AARON.idle, fid = q[0] === 'aaron' ? 'aaron' : RW.SPRITES['aaron_act_' + tool] ? 'aaron_act_' + tool : 'aaron_act'; return this.cell(fid, RW.SPRITES[fid].rows[q[1]] || 0, q[2] === -1 ? Math.floor(stride.s) % 4 : q[2] === -2 ? (t < .1 ? 0 : t < .17 ? 1 : t < .26 ? 2 : 3) : q[2]);
    },
    // 물러난 시점의 아론: 필드와 같은 그림이라 앞, 뒤, 옆과 걸음이 모두 있다
    aaronWide(V, pose, t) {
      const it = RW.ITEMS[V.w.G.weapon] || {}, tool = it.upgradeFrom || V.w.G.weapon, id = RW.SPRITES['aaron_act_' + tool] ? 'aaron_act_' + tool : 'aaron_act', r = RW.SPRITES[id].rows, d = V.dir, D = ['down', 'up', 'left', 'right'][d];
      if (pose === 'swing') return this.cell(id, r['atk_' + D], t < .07 ? 0 : t < .13 ? 1 : t < .2 ? 2 : 3); if (pose === 'hit' || pose === 'down') return this.cell(id, r.hit, d); if (pose === 'jump' || pose === 'roll') return this.cell(id, r.jump, d); if (pose === 'guard') return this.cell(id, r.guard, d); if (pose === 'throw') return this.cell(id, r.aim, d);
      return this.cell('aaron', RW.SPRITES.aaron.rows[D], pose === 'step' ? Math.floor(V.stride / 13) % 4 : 1);
    },
    aaron(b, V, me) {
      const c = M.project(V.cam, V.meAt); if (!c) return; const z = (me.z || 0) * this.Z, pose = V.mp.pose, t = V.mp.t, a = V.u > .5 ? this.aaronWide(V, pose, t) : this.aaronArt(V.w, pose, t, { s: V.stride / 13, now: V.now, lean: V.lean }), k = Math.min(1, c.s * a.k), breathe = pose === 'idle' || pose === 'look' ? sin(V.now * 2.4) : 0, down = pose === 'down' ? U.clamp(t / .35, 0, 1) : 0;
      const m = { x: pose === 'hit' ? sin(V.now * 55) * 2 / a.k * Math.max(0, 1 - t / .3) : 0, y: down * 6 / a.k, sx: 1 - breathe * .004, sy: 1 + breathe * .009 + (z > 6 ? .04 : 0) - V.land * .1, r: U.clamp(V.lean, -1, 1) * .07 + down * 1.3 }; if (pose === 'roll') { const q = U.clamp(t / .34, 0, 1), an = q * 2 * PI * (V.dir === 2 ? -1 : 1); m.r = an; m.x = Math.sin(an) * 22; m.y = -22 + Math.cos(an) * 22; }
      this.blob(b, c, z > 1 ? 10 : 13, z > 1 ? .22 : .38, V.rat);  const y = c.y - z * c.s; if (!V.w.map.dark && z < 1) this.blit(b, a, c.x, c.y - 1, k, m, { shadow: .18, color: '#150a26' });
      this.blit(b, a, c.x, y, k, m, V.hurtT > 0 ? { flash: Math.min(.55, V.hurtT * 3), color: '#ff5a48' } : {}); V.meC = c; V.meR = { x: c.x - a.ax * k, y: y - a.ay * k, w: a.w * k, h: a.h * k };
      if (V.w.player.swim && RW.S2?.hasSuit(V.w.G) && !down) {
        const x = V.meR.x + V.meR.w * (a.big ? .467 : .5) + m.x * k;
        const y = V.meR.y + V.meR.h * (a.big ? .30 : .31) + m.y * k;
        const r = (a.big ? 35 : 14) * k;
        b.save(); b.beginPath(); b.ellipse(x, y, r * 1.08, r, 0, 0, 2 * PI);
        b.fillStyle = 'rgba(145,221,238,.14)'; b.fill();
        b.strokeStyle = 'rgba(130,215,233,.69)'; b.lineWidth = Math.max(1, 1.2 * c.s); b.stroke();
        b.beginPath(); b.ellipse(x, y, r - 2, r - 2, .12, PI * 1.15, PI * 1.55);
        b.strokeStyle = 'rgba(218,249,249,.82)'; b.stroke(); b.restore();
      }
      if (me.guard) { const q = me.guardT < .2 ? 1 : .45, X = c.x + 5 * c.s, Y = y - 27 * c.s; b.globalCompositeOperation = 'lighter'; b.globalAlpha = .3 * q; b.strokeStyle = '#bfe6ff'; b.lineWidth = 3; b.beginPath(); b.ellipse(X, Y, 21 * c.s, 24 * c.s, 0, PI * 1.1, PI * 1.9); b.stroke(); b.globalAlpha = 1; b.globalCompositeOperation = 'source-over'; }
    },
    acid(b, V, ac) {
      if (!ac || !V.w.acid || V.u > .35 && (!ac.pose || ac.pose === 'idle') && !V.B.shield) return; const c = M.project(V.cam, V.acidAt); if (!c) return; const pose = ac.pose || 'idle'; this.blob(b, c, 12, .34, V.rat); const bob = { sy: 1 + .012 * sin(V.now * 2.8 + 1), y: pose !== 'idle' && pose !== 'shield' ? -Math.abs(sin(V.now * 9)) * 2 : 0 };
      const wide = V.u > .5, S = RW.SPRITES, fd = ['down', 'up', 'left', 'right'][V.dir], a = wide ? pose === 'shield' ? this.cell('acid_shield', S.acid_shield.rows[fd], Math.floor(V.now * 8) % 4) : this.cell('acid', S.acid.rows[fd], V.B.me.moving ? Math.floor(V.stride / 11) % 4 : 1) : this.bigCell('acid_back', pose === 'down' ? 'hurt' : pose, V.now) || (pose === 'shield' ? this.cell('acid_shield', RW.SPRITES.acid_shield.rows.up, Math.floor(V.now * 8) % 4) : this.cell('acid', RW.SPRITES.acid.rows.up, 1)); if (pose === 'down') { bob.r = -.95; bob.y = 11; bob.sy = .83; } this.blit(b, a, c.x, c.y, c.s * a.k, bob);
      if (pose === 'light') { const q = V.foeC; if (q) { b.globalCompositeOperation = 'lighter'; b.globalAlpha = .16; b.fillStyle = '#bfe9ff'; b.beginPath(); b.moveTo(c.x, c.y - 44 * c.s); b.lineTo(q.x - 60, q.y); b.lineTo(q.x + 60, q.y - 120); b.closePath(); b.fill(); b.globalAlpha = 1; b.globalCompositeOperation = 'source-over'; } }
    },

    // ---- 부위 표시 ----
    marks(b, V, B, sel) {
      if (!V.foeR || !B.parts) return; const pick = V.picking, P = B.parts.filter(p => !p.gone), at = M.spread(P.map(p => this.partXY(V, p)), 30); V.markAt = {}; P.forEach((p, i) => { V.markAt[p.id] = at[i]; }); for (const p of P) { const q = V.markAt[p.id], on = p.id === sel; if (!pick && (!p.open || /repair|outro|break/.test(B.phase))) continue; const c = p.open ? '#ffd257' : p.known ? p.fault ? '#ff9a5c' : '#a9e6c0' : '#fff6df', r = on ? 13 + 1.5 * sin(V.now * 7) : 6; b.lineWidth = 4; b.strokeStyle = '#1d1020'; const D = () => { b.beginPath(); if (on) for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; b.moveTo(q.x + Math.cos(a - .42) * r, q.y + sin(a - .42) * r); b.arc(q.x, q.y, r, a - .42, a + .42); } else b.arc(q.x, q.y, r, 0, 2 * PI); b.stroke(); }; D(); b.lineWidth = 2; b.strokeStyle = c; D(); b.fillStyle = '#1d1020'; b.fillRect(q.x - 2.5, q.y - 2.5, 5, 5); b.fillStyle = c; b.fillRect(q.x - 1.5, q.y - 1.5, 3, 3); if ((p.open || p.fault && p.known) && R() < .1) V.spark(q.x, q.y, 1); }
    },
  };
  void R;
})(globalThis);
