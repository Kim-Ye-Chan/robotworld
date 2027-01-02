// 전투 화면의 본체: 돌입 연출, 카메라, 배경·배우·손 화면을 차례로 그린다. w.battle을 읽기만 한다.
// render.js가 RW.BattleView.draw(ctx, w, dt, S)를, 필드로 돌아온 뒤에는 after(...)를 부른다.
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, M = RW.BVMath, A = RW.BVActors, VW = 640, VH = 360, PI = Math.PI, R = Math.random, mk = RW.BVScene.mk;
  const WIDE = /enemy|flee|down/, CLOSE = /aim|repair|break|outro/; // 물러난 시점, 조금 더 다가선 시점
  const COL = { spark: ['#fff3b0', '#ffd257', '#ff9a3c'], dirt: ['#6b4a34', '#8a6243', '#a57b52'], dust: ['#b8a488', '#94826c', '#d2c3a4'], blue: ['#9fdcff', '#d6f3ff', '#5fb4e8'], green: ['#9df0a8', '#d8ffd0', '#5fd88a'], white: ['#ffffff', '#ffe9c0'], smoke: ['#5a5262', '#7a7284', '#3c3444'] };
  const battleTexture = src => src.startsWith('assets/battle/');
  RW.BVPic = src => RW.Img.get(src);
  RW.BattleView = {
    now: 0, B: null, w: null, hands: new RW.BVHands(), outT: 0, parts: [], pops: [], rings: [],
    active: w => !!(w && w.mode === 'battle' && w.battle),
    // 지금 흘러야 할 곡. null이면 필드의 곡을 그대로 쓴다. ''는 정적
    tune(w) { const b = w && w.battle; if (!this.active(w)) return null; if (b.phase === 'down') return ''; if (b.phase === 'break') return 'win_break'; if (b.phase === 'outro') return b.result && b.result.kind === 'broken' ? 'win_break' : b.result && b.result.kind === 'repaired' ? 'win_fix' : w.map.music || ''; if (b.phase === 'intro' && !b.short) return b.def.stages ? 'boss_in' : 'battle_in'; if (b.phase === 'repair') return 'repair'; return b.music || 'battle'; },
    begin(w) {
      const B = this.B = w.battle, e = B.foe.ent || w.player; this.w = w; this.A = B.arena && B.arena.x !== undefined ? { ...B.arena, y: B.arena.y - RW.Battle.ground.H } : M.field(w.map, e.x !== undefined ? e : w.player); if (B.obstacles) this.A = Object.assign({}, this.A, { obstacles: B.obstacles }); this.scene = new RW.BVScene(w, this.A, B.foe.ent, B.mem.domain ? 'grove' : null); this.domainProgress = 0; this.k = 0; this.zoom = 0; this.phase = B.phase;
      this.fp = { pose: B.foe.pose, t: 0 }; this.mp = { pose: B.me.pose, t: 0 }; Object.assign(this, { stride: 0, lean: 0, land: 0, hurtT: 0, ox: 0, mx: -.72, mk: 0, md: 0, dir: 1, veil: 1, px: null, lastX: B.me.x, lastZ: 0, ghost: null, re: 0, fx0: B.foe.x, fd0: B.foe.d, vx: 0, vd: 0, parts: [], pops: [], rings: [], flash: null, seen: new Set(), hands: new RW.BVHands(), acidX: .8, outT: 0, foeC: null, meC: null });
      this.motes = Array.from({ length: 16 }, () => ({ x: R() * VW, y: R() * 300, s: .4 + R(), p: R() * 9 }));
      const src = RW.renderer && RW.renderer.b && RW.renderer.b.canvas; if (src) { const s = this.snap = this.snap || mk(VW, VH); s.drawImage(src, 0, 0, VW, VH); const o = RW.renderer.o || { x: w.cam.x - 320, y: w.cam.y - 180 }; this.focus = { x: U.clamp(e.x - o.x, 90, 550), y: U.clamp(e.y - 24 - o.y, 70, 290) }; } else this.snap = null;
    },
    // ---- 상태를 화면의 움직임으로 ----
    track(w, dt) {
      const B = this.B, f = B.foe, me = B.me, ph = B.phase, enemy = WIDE.test(ph), ease = (v, to, s) => v + (to - v) * Math.min(1, dt * s); this.now += dt; this.phase = ph;
      const raises = !!B.mem.domain && ph === 'intro', previous = this.domainProgress;
      this.domainProgress = raises ? U.clamp(B.t / (B.def.introT * (B.short ? .6 : 1)), 0, 1) : 1;
      this.k = U.approach(this.k, enemy ? 1 : raises ? .48 * M.ease(U.clamp((this.domainProgress - .24) / .44, 0, 1)) : 0, dt / .62); this.zoom = U.approach(this.zoom, CLOSE.test(ph) ? 1 : 0, dt / .4); const wide = this.u = M.ease(this.k), sh = this.shot = M.mix(M.mix(M.SHOTS.menu, M.SHOTS.aim, M.ease(this.zoom)), M.SHOTS.enemy, wide), at = (x, d) => M.world(this.A, x, d, sh); this.at2 = at;
      const face = raises && this.domainProgress >= .54 && this.domainProgress < .9 ? 'cast' : f.pose;
      for (const [p, pose] of [[this.fp, face], [this.mp, me.pose]]) {
        if (p.pose !== pose) { p.pose = pose; p.t = 0; } else p.t += dt;
      }
      if (enemy && me.swingT > 0) this.mp.t = .3 - me.swingT;
      const lunge = ph === 'act' && (me.pose === 'swing' || me.pose === 'look'); this.mx = lunge ? ease(this.mx, -.42, 6) : ease(this.mx, -.72, 6); this.md = ease(this.md, lunge ? me.pose === 'swing' ? .42 : .3 : 0, 13);
      const X = U.lerp(this.mx, me.x, wide), d = U.lerp(.12 + this.md, me.d, wide), p = at(X, d); if (dt > 0) {
        const vx = (me.x - this.lastX) * sh.half / dt, vd = (me.d - (this.lastD === undefined ? me.d : this.lastD)) * sh.gap / dt, sp = Math.min(260, Math.hypot(vx, vd)); this.lean = ease(this.lean, U.clamp(vx / 150, -1, 1), 14); this.stride += (enemy ? sp : 0) * dt; if (enemy) this.dir = me.dir !== undefined ? me.dir : M.facing(vx, vd, this.dir); else this.dir = 1;
        if (this.lastZ > 0 && !(me.z > 0)) { this.land = 1; this.burst(6, p, COL.dust, { v: 30, vz: 18 }); } if (enemy && sp > 60 && !(me.z > 0) && R() < dt * 9) this.burst(1, p, COL.dust, { v: 14, vz: 14 }); }
      this.lastX = me.x; this.lastD = me.d; this.lastZ = me.z; this.land = Math.max(0, this.land - dt * 7); this.hurtT = me.hurtT || 0; this.meAt = p;
      const ac = B.acid; if (ac) { const gx = ac.x !== undefined ? ac.x : U.clamp(me.x + (me.x > .1 ? -.44 : .44), -1, 1), gd = ac.d !== undefined ? ac.d : U.clamp(me.d - .1, 0, 1.3); if (this.ax === undefined || !enemy) { this.ax = gx; this.ad = gd; } this.ax = ease(this.ax, gx, 3); this.ad = ease(this.ad, gd, 3); this.acidAt = at(U.lerp(.82, this.ax, wide), U.lerp(.04, this.ad, wide)); }
      // 로봇이 땅 밖으로 지나가 버린 뒤 제자리로 돌아오는 사이를 잇는다
      if (dt > 0) { const jx = f.x - this.fx0, jd = f.d - this.fd0; if (Math.hypot(jx, jd) > .45) { if (this.fd0 < .6 || Math.abs(this.fx0) > .9) { this.ghost = { x: this.fx0, d: this.fd0, vx: this.vx, vd: this.vd, t: 0 }; this.re = f.d >= .9 ? .34 : 0; } } else { this.vx = jx / dt; this.vd = jd / dt; } this.fx0 = f.x; this.fd0 = f.d; this.re = Math.max(0, this.re - dt); if (this.ghost && (this.ghost.t += dt) > .34) this.ghost = null; }
      const gh = this.ghost; this.foeAt = gh ? at(gh.x + gh.vx * gh.t, gh.d + gh.vd * gh.t) : at(U.lerp(0, f.x, enemy ? 1 : wide), U.lerp(1, f.d, enemy ? 1 : wide) + this.re * .8); if (enemy && f.pose === 'attack' && !gh && R() < dt * 40) this.burst(1, this.foeAt, COL.dust, { v: 40, vz: 24 });
      this.veil = ease(this.veil, enemy && me.d > f.d + .03 && Math.abs(me.x - f.x) < .36 ? .45 : 1, 10); // 로봇 뒤로 들어가면 로봇이 비친다
      this.cam = M.camera(this.A, sh); this.rat = Math.min(.42, M.flat(this.cam, sh.sa)); const q = w.shake > .3 ? Math.min(5, w.shake * .42) : 0; this.sx = (R() * 2 - 1) * q; this.sy = (R() * 2 - 1) * q;
      if (raises) {
        const p = this.domainProgress;
        for (const stone of B.mem.domain) {
          const rise = .37 + stone.delay + .31 * (stone.height === 2 ? 2 / 3 : 1 / 3);
          if (previous < rise && p >= rise) this.burst(14, at(stone.x, stone.d), '#7b8254', { v: 58, vz: 56 });
        }
        const tremor = 1 + Math.max(0, 1 - Math.abs(p - .72) / .19) * 3;
        if (p > .38 && p < .92) {
          this.sx += Math.round(Math.sin(p * 245) * tremor);
          this.sy += Math.round(Math.sin(p * 181) * tremor * .65);
        }
      }
      for (const a of B.attacks || []) if (a.live && !this.seen.has(a)) { this.seen.add(a); if (!a.growth && M.shape(a) === 'round') { const p = at(a.x, a.d); this.burst(18, p, COL.dirt, { v: 80, vz: 90 }); this.ring(p, 40, '#e8c890'); } }
      const it = B.menu && B.menu.items[B.menu.cursor], path = B.menu && B.menu.path[B.menu.path.length - 1]; this.picking = ph === 'aim' || ph === 'menu' && path === 'look'; this.sel = ph === 'aim' && B.aim ? B.aim.part : path === 'look' && it ? it.id : null; this.hands.step(ph === 'repair' ? B.repair : null, dt); if (ph === 'repair') this.lastRepair = B.repair;
    },
    // ---- 사건 ----
    at(e) { const B = this.B, p = e.part && B.parts.find(q => q.id === e.part), q = p && A.partXY(this, p); if (q) return q; if (e.on === 'me' && this.meC) return { x: this.meC.x, y: this.meC.y - 30 * this.meC.s }; const c = this.foeC; return c ? { x: c.x, y: c.y - 28 * c.s } : { x: 320, y: 180 }; },
    event(e, w) {
      if (!this.B || this.B !== w.battle) return; const ground = e.x !== undefined && e.d !== undefined && this.cam && this.at2;
      const q = e.fx || e.pop !== undefined
        ? (ground && M.project(this.cam, this.at2(e.x, e.d), e.z || 0)) || this.at(e) : null; if (e.pop !== undefined) { this.pops.push({ text: e.pop, x: q.x + (R() * 12 - 6), y: q.y - 12, c: e.color || '#fff', t: 0, big: e.on === 'foe' }); return; }
      switch (e.fx) {
        case 'ricochet': {
          this.scrs(q, 7, COL.spark, 115);
          const p = this.cam && e.rebound && M.project(this.cam, this.at2(e.rebound.x, e.rebound.d), 12);
          if (p) this.parts.push({ x: q.x, y: q.y, vx: (p.x - q.x) / .13, vy: (p.y - q.y) / .13,
            g: 180, t: 0, life: .13, c: '#ffe0a1', s: 3 });
          break;
        }
        case 'spark': this.scrs(q, e.n || 6, COL.spark, 150); break; case 'hit': this.scrs(q, 10, COL.white, 170); this.flash = { x: q.x, y: q.y, t: 0 }; break; case 'parry': this.scrs(q, 14, COL.blue, 210); this.ringS(q, 60, '#bfe6ff'); break;
        case 'expose': this.scrs(q, 22, COL.spark, 190); this.ringS(q, 70, '#ffe27a'); break; case 'look': this.ringS(q, 30, '#fff6df'); break; case 'heal': this.scrs(q, 14, COL.green, 60, -60); break; case 'dust': case 'rubble': this.scrs(q, e.n || 8, COL.dust, 110); break;
        case 'explode': for (let i = 0; i < 3; i++) this.scrs({ x: q.x + R() * 60 - 30, y: q.y + R() * 50 - 25 }, 16, i ? COL.smoke : COL.spark, 200, i ? -40 : 300); break; default: if (e.fx) this.scrs(q, e.n || 5, COL.dust, 80);
      }
    },
    // 땅 위의 입자(원근을 따른다)와 화면 위의 불꽃
    burst(n, p, col, o) { for (let i = 0; i < n && this.parts.length < 260; i++) { const a = R() * 2 * PI, v = (o.v || 40) * (.4 + R()); this.parts.push({ X: p.x + R() * 14 - 7, Y: p.y + R() * 4, z: 1, vX: Math.cos(a) * v, vY: Math.sin(a) * v * .4, vz: (o.vz || 40) * (.5 + R()), t: 0, life: .35 + R() * .4, c: col[Math.floor(R() * col.length)], s: 1 + R() * 1.4 }); } },
    scrs(q, n, col, v, gy = 320) { for (let i = 0; i < n && this.parts.length < 260; i++) { const a = R() * 2 * PI, u = v * (.3 + R()); this.parts.push({ x: q.x, y: q.y, vx: Math.cos(a) * u, vy: Math.sin(a) * u - 40, g: gy, t: 0, life: .25 + R() * .4, c: col[Math.floor(R() * col.length)], s: 2 + R() * 2.4 }); } },
    scr(x, y, n) { this.scrs({ x, y }, n, COL.spark, 120); }, spark(x, y, n) { this.scrs({ x, y }, n, COL.spark, 70); },
    ring(p, r, c) { this.rings.push({ p, r, c, t: 0 }); }, ringS(q, r, c) { this.rings.push({ q, r, c, t: 0 }); },
    fxDraw(b, dt) {
      this.parts = this.parts.filter(p => (p.t += dt) < p.life); for (const p of this.parts) { b.fillStyle = p.c; if (p.X !== undefined) { p.X += p.vX * dt; p.Y += p.vY * dt; p.vz -= 220 * dt; p.z = Math.max(0, p.z + p.vz * dt); const c = M.project(this.cam, { x: p.X, y: p.Y }, p.z); if (c && c.s < 6) b.fillRect(Math.round(c.x), Math.round(c.y), Math.max(1, p.s * c.s * .7), Math.max(1, p.s * c.s * .7)); } else { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; const s = p.t > p.life * .6 ? p.s * .6 : p.s; b.fillRect(Math.round(p.x), Math.round(p.y), s, s); } }
      this.rings = this.rings.filter(r => (r.t += dt) < .42); for (const r of this.rings) { const k = r.t / .42, rad = r.r * M.out3(k); b.globalAlpha = 1 - k; b.strokeStyle = r.c; b.lineWidth = 3 * (1 - k) + 1; b.beginPath(); if (r.p) { const c = M.project(this.cam, r.p); if (c) b.ellipse(c.x, c.y, rad * c.s, rad * c.s * .3, 0, 0, 2 * PI); } else b.arc(r.q.x, r.q.y, rad, 0, 2 * PI); b.stroke(); b.globalAlpha = 1; }
      if (this.flash && (this.flash.t += dt) < .12) { const f = this.flash, P = (a, r) => [f.x + Math.cos(a) * r, f.y + Math.sin(a) * r]; b.globalAlpha = .7 * (1 - f.t / .12); b.fillStyle = '#fff3d0'; for (let i = 0; i < 6; i++) { const a = i * PI / 3 + .3; b.beginPath(); b.moveTo(...P(a - .12, 7)); b.lineTo(...P(a, 46)); b.lineTo(...P(a + .12, 7)); b.fill(); } b.globalAlpha = 1; }
    },
    air(b, dt) { const q = this.scene.q; for (const m of this.motes) { m.x += (6 + m.s * 9) * dt; m.y += (Math.sin(this.now * m.s + m.p) * 7 + (this.scene.mood === 'cave' ? 7 : 3)) * dt; if (m.x > VW) m.x = -4; if (m.y > 310) m.y = -4; const a = .25 + .3 * Math.sin(this.now * m.s * 1.6 + m.p); if (a > .02) { b.globalAlpha = a; b.fillStyle = q.mote; b.fillRect(Math.round(m.x), Math.round(m.y), m.s > 1 ? 2 : 1, m.s > 1 ? 2 : 1); } } b.globalAlpha = 1; },
    // ---- 한 장 ----
    draw(b, w, dt, S) {
      if (this.B !== w.battle) this.begin(w); const B = this.B, raw = Math.min(dt, .1); dt = w.hitstop > 0 ? 0 : Math.min(dt, .05); this.track(w, dt); this.S = S; const sc = this.scene, intro = B.phase === 'intro', I = intro && B.mem.domain ? this.domainIntro(this.domainProgress) : M.intro(intro ? U.clamp(B.t / ((B.def && B.def.introT || .95) * (B.short ? .6 : 1)), 0, 1) * M.INTRO.total : M.INTRO.total), hk = this.hands.k, repair = B.repair || this.lastRepair, inset = hk > 0 && repair;
      sc.pump(Math.ceil(raw * 60 * (intro ? 3 : 1))); sc.again(); b.setTransform(S, 0, 0, S, 0, 0); b.globalAlpha = 1; b.globalCompositeOperation = 'source-over'; b.imageSmoothingEnabled = false;
      if (I.field < 1) {
        b.save(); b.translate(this.sx, this.sy); sc.draw(b, this.u, this.cam, this.shot); A.ground(b, this, B.attacks);
        const L = [{ D: this.cam.y - this.foeAt.y, k: 0 }, { D: this.cam.y - this.meAt.y, k: 1 }]; if (B.acid) L.push({ D: this.cam.y - this.acidAt.y, k: 2 }); if (this.u > .02) for (const o of this.A.obstacles || []) if (!o.tile && !o.gone) L.push({ D: this.cam.y - o.py, k: 3, o }); for (const a of B.attacks || []) if (a.growth) L.push({ D: this.cam.y - this.at2(a.x, a.d).y, k: 4, a });
        for (const o of B.mem.domain || []) L.push({ D: this.cam.y - this.at2(o.x, o.d).y, k: 5, o });
        for (const q of M.order(L)) { if (q.k === 5) A.domainStone(b, this, q.o); else if (q.k === 4) A.growth(b, this, q.a); else if (q.k === 3) this.cover(b, q.o); else if (q.k === 0) A.foe(b, this, B.foe); else if (q.k === 1) A.aaron(b, this, B.me); else A.acid(b, this, B.acid); }
        A.air(b, this, B.attacks); if (B.foe.id === 'greedy_water') this.waterCurrent(b); if (hk <= 0) this.fxDraw(b, dt); this.air(b, dt); if (B.slow > 0 && B.phase === 'enemy') { b.fillStyle = 'rgba(52,104,214,.17)'; b.fillRect(-60, -20, VW + 120, VH + 40); } A.marks(b, this, B, this.sel); b.restore();
      }
      if (inset) {
        this.hands.inset(b, this, repair);
        this.fxDraw(b, dt);

      }
      if (intro) this.intro(b, I); const dark = B.phase === 'flee' ? U.clamp(B.t / .9, 0, 1) * .7 : B.phase === 'down' ? U.clamp(B.t / 1.1, 0, 1) : 0; if (dark) { b.fillStyle = `rgba(7,4,11,${dark})`; b.fillRect(0, 0, VW, VH); }
      this.text(b, S, dt); if (B.phase === 'outro' || B.phase === 'flee') { const k = this.b = this.b || mk(VW, VH); k.drawImage(b.canvas, 0, 0); this.outT = .5; }
    },
    waterCurrent(b) {
      const m = this.B.mem, f = M.project(this.cam, this.foeAt);
      if (!f) return;
      if (m.whirl) {
        b.save(); b.fillStyle = 'rgba(31,91,136,.24)'; b.fillRect(-20, -20, VW + 40, VH + 40);
        b.strokeStyle = 'rgba(156,226,244,.62)'; b.lineWidth = 2;
        for (let i = 0; i < 5; i++) {
          const radius = 42 + i * 22, angle = this.now * -2.6 + i * .73;
          b.beginPath(); b.ellipse(f.x, f.y, radius, radius * .38, 0, angle, angle + 2.3); b.stroke();
        }
        b.restore();
      }
      if (m.drink) {
        const p = M.project(this.cam, this.meAt);
        if (!p) return;
        const sign = m.pump && this.B.me.guard ? -1 : 1;
        if (m.pump) {
          const item = RW.PROPS.item_pump, art = item && RW.Img.get(item.src);
          const x = Math.round(p.x + 13), y = Math.round(p.y - 37);
          if (art) b.drawImage(art, ...item.rect, x - 8, y - 12, Math.min(24, item.rect[2]), Math.min(24, item.rect[3]));
          else {
            b.fillStyle = '#2d394d'; b.fillRect(x - 7, y - 6, 18, 11);
            b.fillStyle = '#88999b'; b.fillRect(x - 6, y - 5, 14, 7);
            b.fillStyle = '#bea06c'; b.fillRect(x + 5, y - 10, 3, 8);
          }
          if (this.w.temp.pierLight) {
            const log = A.cell('log', RW.SPRITES.log.rows.act_up, 1);
            A.blit(b, log, p.x + 53, p.y - 17, .88, {}, { a: .95 });
          }
        }
        for (let i = 0; i < 22; i++) {
          const k = ((i / 22 + sign * this.now * .7) % 1 + 1) % 1;
          const x = U.lerp(p.x, f.x, k), y = U.lerp(p.y - 22, f.y - 40, k);
          b.fillStyle = i % 3 ? '#75c7e2' : '#d4f3ef';
          b.fillRect(Math.round(x + Math.sin(k * 14 + this.now * 6 + i) * 9), Math.round(y), i % 3 ? 3 : 5, 2);
        }
      }
    },
    // 엄폐물: 아론이나 로봇이 뒤에 있으면 비친다
    cover(b, o) { const P = RW.PROPS[o.prop]; if (!P) return; const hides = q => q && q.y < o.py - 1 && Math.abs(q.x - o.px) < P.rect[2] * .5 && o.py - q.y < P.rect[3] * .8; o.va = o.va === undefined ? 1 : o.va + ((P.rect[3] > 34 && hides(this.meAt) ? .45 : 1) - o.va) * .2; if (o.hit > 0) o.hit -= 1 / 60; this.scene.solid(b, this.cam, o, o.va > .98 ? 1 : o.va, o.hit > 0 ? Math.sin(this.now * 60) * 2 : 0); },
    // 멈춤 → 충격 → 빨려 들어감. 필드의 마지막 화면이 흔들리다 녹는다. 화면을 키우면 도트가 굵어지므로 조여드는 선과 고리로 힘을 준다
    domainIntro(progress) {
      const reveal = M.ease(U.clamp((progress - .19) / .26, 0, 1));
      return { field: 1 - reveal, dim: .58 * M.ease(U.clamp(progress / .32, 0, 1)),
        shake: 0, zoom: 1, ring: 0, lines: 0, white: 0 };
    },
    intro(b, I) {
      const F = this.focus || { x: 320, y: 180 }; if (this.snap && I.field > 0) { b.save(); b.globalAlpha = I.field; b.drawImage(this.snap.canvas, (R() * 2 - 1) * I.shake, (R() * 2 - 1) * I.shake); b.restore(); }
      b.globalAlpha = I.dim * I.field; b.fillStyle = '#0a0514'; b.fillRect(0, 0, VW, VH); b.globalAlpha = 1; const near = I.field * (I.zoom < 1.3 ? 1 : .4), cx = 320 + (F.x - 320) * near, cy = 165 + (F.y - 165) * near;
      if (I.ring > 0 && I.ring < 1) for (let i = 0; i < 2; i++) { b.globalAlpha = (1 - I.ring) * (i ? .35 : .75); b.strokeStyle = '#ffe2b0'; b.lineWidth = (1 - I.ring) * 9 + 1; b.beginPath(); b.arc(cx, cy, 20 + M.out3(I.ring) * (230 + i * 70), 0, 2 * PI); b.stroke(); } b.globalAlpha = 1;
      if (I.lines > .01) { const r = U.rng(7 + Math.floor(this.now * 24)), P = (a, d) => [cx + Math.cos(a) * d, cy + Math.sin(a) * d]; b.fillStyle = `rgba(14,6,26,${.75 * I.lines})`; for (let i = 0; i < 34; i++) { const a = r() * 2 * PI, w = .012 + r() * .03; b.beginPath(); b.moveTo(...P(a, 120 + r() * 120)); b.lineTo(...P(a - w, 520)); b.lineTo(...P(a + w, 520)); b.fill(); } }
      if (I.white > .01) { b.fillStyle = `rgba(255,240,214,${I.white})`; b.fillRect(0, 0, VW, VH); }
    },
    text(c, S, dt) { c.setTransform(S, 0, 0, S, 0, 0); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; this.pops = this.pops.filter(p => (p.t += dt) < 1); for (const p of this.pops) { const k = M.out3(Math.min(1, p.t / .35)), px = p.big ? 26 : 21, y = p.y - 26 * k; c.globalAlpha = p.t > .7 ? (1 - p.t) / .3 : 1; c.font = `800 ${px * (1.3 - .3 * k)}px "Malgun Gothic","Apple SD Gothic Neo","Noto Sans CJK KR",sans-serif`; c.lineWidth = 5; c.strokeStyle = '#1d1020'; c.strokeText(p.text, p.x, y); c.fillStyle = p.c; c.fillText(p.text, p.x, y); } c.globalAlpha = 1; },
    // 현재 조우에 필요한 화면 리소스를 준비한다. 실패하면 기존 필드 도트가 대체한다.
    actorSources(w, foe) {
      const sprites = RW.BATTLE_SPRITES, id = foe.sprite || foe.id;
      const equipped = RW.ITEMS[w.G.weapon] || {};
      const aaron = sprites['aaron_back_' + (equipped.upgradeFrom || w.G.weapon)] || sprites.aaron_back;
      const hero = [aaron?.src, w.acid && sprites.acid_back?.src];
      const sprite = foe.repaired && sprites[id + '_fixed'] || sprites[id];
      return [...new Set([sprite?.src || RW.SPRITES[id]?.src, ...hero, sprite?.growth?.src, sprite?.domain?.src].filter(Boolean))];
    },
    prepare(w) {
      const f = w.battle.foe;
      const sources = this.actorSources(w, f.ent || f);
      for (const src of sources) RW.Img.get(src);
      return sources.every(src => RW.Img.status(src) !== 'loading');
    },
    // 가까운 조우만 한 장씩 미리 준비한다. 디코딩과 그리기는 같은 Img 캐시를 쓴다.
    warm(w) {
      const now = g.performance.now();
      if (w.map === this.warmMap && now < this.nextWarm) return;
      this.warmMap = w.map;
      this.nextWarm = now + 140;
      if (now >= (this.nextTrim || 0)) {
        this.nextTrim = now + 2000;
        if (!RW.LITE) RW.Img.sweep({ accept: battleTexture, cap: 48 * 1024 * 1024 });
      }
      if (RW.Img.pending() >= 3) return;
      const nearby = w.robots().filter(e => !e.gone && !e.broken && !e.repaired &&
        RW.BATTLE_SPRITES[e.sprite || e.id] && U.dist(e, w.player) < 420);
      nearby.sort((a, b) => U.dist(a, w.player) - U.dist(b, w.player));
      if (!nearby.length) return;
      const art = [
        ...nearby.flatMap(e => this.actorSources(w, e)),
        ...['dust', 'impact', 'spark'].map(id => RW.BATTLE_FX?.[id]?.src)
      ];
      const next = art.find(src => src && RW.Img.status(src) === 'new');
      if (next) RW.Img.get(next);
    },
    // 필드로 돌아온 뒤: 마지막 전투 화면이 옅어지며 물러난다
    after(ctx, w, dt, S) { this.warm(w); if (!(this.outT > 0) || this.active(w)) return; if (w !== this.w) { this.outT = 0; return; } this.B = null; this.outT -= Math.min(dt, .05); const k = U.clamp(this.outT / .5, 0, 1); if (k <= 0 || !this.b) return; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = M.ease(k); ctx.drawImage(this.b.canvas, 0, 0); ctx.globalAlpha = 1; },
  };
  if (RW.BATTLE_UI) RW.Img.get(RW.BATTLE_UI.src);
})(globalThis);
