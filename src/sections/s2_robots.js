// 2섹션 로봇: 핀, 체이쉽, 레스쿠드, 돌핏, 돌핏 앤트비, 트래크. 보스는 s2_log.js, s2_greedy.js
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, R = RW.Robots, PI = Math.PI, S2 = RW.S2;
  const swimRoam = sp => (e, w, dt) => { if (w.near(e, 60)) { R.face(e, w, 5, dt); return; } R.roam(e, w, dt, sp, 90); };

  // 핀은 물 쪽으로만 겁을 낸다. 한 번에 두 걸음씩, 세 번 밀면 물에 닿는다.
  R.define('fin', {
    shape: { rad: 15, hw: 12, hh: 7, mass: 40 }, calm: true,
    init(e) { e.mem.steps = 0; e.face = -PI / 2; e.dir = 1; },
    water: e => ({ x: e.x, y: e.waterY }),
    update(e, w, dt) {
      void dt; const m = e.mem; if (!w.near(e, 150)) { e.aggro = false; e.t = Math.min(e.t, .4); return; } if (w.map.id === 's2_wreck' && m.steps) return;
      if (w.map.id === 's2_wreck' && !m.checkpoint) {
        m.checkpoint = true; w.entry = { map: w.map.id, spawn: { x: 12.4 * 32, y: 27.1 * 32, dir: 1 } };
      }
      if (!e.aggro) { e.aggro = true; if (!w.flag('ev_fin_meet')) { w.set('ev_fin_meet'); w.say('fin_meet'); return; } }
      if (e.t > 1.6) { e.t = 0; m.n = (m.n || 0) + 1; e.act = 'warn'; const o = m.n % 2 ? 0 : PI / 4; for (let i = 0; i < 4; i++) { const a = o + i * PI / 2; if (Math.abs(U.adiff(a, U.ang(e, this.water(e)))) > 2.1) continue; const c = Math.cos(a), s = Math.sin(a); w.hazard({ shape: 'line', kind: 'jet', x: e.x + c * 12, y: e.y + s * 12, x2: e.x + c * 92, y2: e.y + s * 92, w: 14, warn: .55, active: .16, dmg: Math.min(4, e.atk), src: e, sfx: 'water_flow', silent: i > 0, onActive: () => { e.act = 'attack'; for (let k = 1; k < 5; k++) w.fx('splash', e.x + c * k * 20, e.y + s * k * 20); } }); } } else if (e.t > .8 && e.act) e.act = null;
    },
    talk(e, w) {
      if (e.repaired || e.broken) return undefined;
      if (w.map.id !== 's2_wreck') { const back = Math.abs(U.adiff(U.ang(e, w.player), U.ang(e, this.water(e)))) > 2.1; return back ? { label: '밀기', r: 12, use: () => this.pushOnShore(e, w) } : { label: '달래기', r: 4, use: () => w.bubble(e, '물… 물은 저쪽인데!', 1.6) }; }
      const step = e.mem.steps;
      if (e.mem.heldUntil > w.time) return null;
      return { label: step ? '물 쪽으로 밀기 (' + step + '/3)' : '물 쪽으로 밀어 준다',
        r: step ? 16 : 35, use: () => w.run('s2_fin_push', e) };
    },
    pushOnShore(e, w) {
      const m = e.mem, q = this.water(e), a = U.ang(e, q);
      m.steps++; const st = Math.max(14, Math.abs((e.y0 ??= e.y) - q.y) / 6);
      const dx = Math.cos(a) * st, dy = Math.sin(a) * st;
      e.x += dx; e.y += dy; e.stride += 12; w.move(w.player, dx, dy, { pits: true });
      w.sfx('grind', { vol: .6 }); w.fx('splash', e.x, e.y);
      w.bubble(e, ['', '어?', '민다!', '물이다!', '조금만!', '걷는다!', '간다!'][Math.min(6, m.steps)], .8);
      if (m.steps === 2 && !w.flag('ev_fin_push')) { w.set('ev_fin_push'); w.say('fin_push'); }
      if (U.dist(e, q) < 8 || m.steps >= 6) {
        e.x = q.x; e.y = q.y; w.fx('splash', e.x, e.y); w.sfx('water');
        w.dropHazards(e); w.player.hurtT = 0; w.repairRobot(e);
      }
    },
    initRepaired(e) { if (e.waterY) e.y = e.waterY; e.home = { x: e.x, y: e.y }; }, friend(e, w, dt) { e.face = w.time * .7 % 6.28; e.y = e.home.y + Math.sin(w.time * 1.4) * 4; void dt; },
  });

  RW.Scripts.s2_fin_push = function* (w, e) {
    const p = w.player, m = e.mem, start = e.y, steps = 3;
    const dir = Math.sign(e.waterY - start) || -1;
    const back = start - dir * 29;
    w.dropHazards(e); e.act = null; p.hurtT = 0;
    if (!m.steps && (p.y - start) * dir >= 0) {
      const left = e.x - 31, right = e.x + 31;
      const x = [p.x <= e.x ? left : right, p.x <= e.x ? right : left]
        .find(x => !w.blocked(x, back, p.hw, p.hh, true)) ?? p.x;
      yield* w.walk(p, x, p.y, 125, 1);
      yield* w.walk(p, x, back, 125, 1);
    }
    yield* w.walk(p, e.x, back, 125, 1.15);
    p.dir = dir < 0 ? 1 : 0; p.scenePush = true;
    const dest = U.lerp(start, e.waterY, 1 / (steps - m.steps));
    for (let stride = 1; stride <= 2; stride++) {
      let time = 0; const base = e.y, next = U.lerp(start, dest, stride / 2);
      w.sfx('grind', { vol: .45 });
      yield () => {
        time = Math.min(1, time + RW.DT / .21);
        e.y = U.lerp(base, next, time); p.y = e.y - dir * 29; e.stride += .5;
        return time >= 1;
      };
    }
    p.scenePush = false; m.steps++;
    w.fx('splash', e.x, e.y);
    if (m.steps < steps) {
      m.heldUntil = w.time + .78;
      w.bubble(e, m.steps === 1 ? '어? 민다!' : '앞에 물이다! 나 걷는 거지?', .78);
      if (m.steps === 2 && !w.flag('ev_fin_push')) { w.set('ev_fin_push'); yield { say: 'fin_push' }; }
    } else {
      w.bubble(e, '간다!', .6); w.sfx('water'); yield .48; w.repairRobot(e);
    }
  };
  RW.Things.define('s2_fin_pool', { init(e) {
    e.floorDraw = (b, q, w) => {
      const x = Math.round(q.x), y = Math.round(q.y);
      const bands = [19, 30, 39, 45, 47, 45, 41, 35, 25, 14];
      for (let i = 0; i < bands.length; i++) {
        const width = bands[i], offset = i % 3 * 3 - 3, top = y + 27 + i * 7;
        b.fillStyle = i % 3 ? '#9d7951' : '#a28057';
        b.fillRect(x - width + offset, top, width * 2, 7);
        for (let j = 0; j < 10; j++) {
          const dx = (i * 19 + j * 23) % (width * 2 - 4);
          b.fillStyle = j % 3 ? '#b29067' : '#806349';
          b.fillRect(x - width + offset + dx + 1, top + j % 5, 2, 1);
        }
      }
      if (!w.flag('wreck_low')) return;
      b.fillStyle = '#385e74'; b.fillRect(x - 27, y - 3, 54, 8);
      b.fillRect(x - 20, y - 7, 39, 17); b.fillRect(x - 13, y - 10, 26, 23);
      b.fillStyle = '#547f92'; b.fillRect(x - 17, y - 6, 29, 1);
      b.fillRect(x - 24, y + 4, 17, 1); b.fillRect(x + 13, y + 6, 10, 1);
      const k = Math.round(Math.sin(w.time * 3) * 3);
      b.fillStyle = '#7ba1ac'; b.fillRect(x - 9 + k, y + 2, 13, 1);
    };
  } });

  // 체이쉽: 부두에 박혀 몸을 천천히 돌려 겨눈다. 쏠 때마다 제가 뒤로 밀린다. 등이 말뚝에 닿게 하면 이음새가 벌어진다
  R.define('chaiship', {
    shape: { rad: 22, hw: 18, hh: 10, mass: 99 }, jolt: true, init(e) { e.mem.a = PI / 2; },
    update(e, w, dt) {
      const m = e.mem, p = w.player; if (!e.aggro && !R.notice(e, w, 200)) return; const a = U.ang(e, p); m.a += U.clamp(U.adiff(m.a, a), -1.5 * dt, 1.5 * dt); if (e.state !== 'aim') { e.face = m.a; }
      if (e.state === 'idle') { m.calm = (m.calm || 0) + dt; if (U.dist(e, p) > 260) { e.aggro = false; return; } if (m.calm > 5 && U.dist(e, e.home) > 6) { const b = U.ang(e, e.home); R.go(e, w, b, 50, dt); e.face = m.a; } if (e.t > 1.1 && Math.abs(U.adiff(m.a, a)) < .14) { R.to(e, 'aim'); e.act = 'warn'; m.fa = m.a; const c = Math.cos(m.fa), s = Math.sin(m.fa); w.hazard({ shape: 'line', kind: 'jet', x: e.x + c * 20, y: e.y + s * 20, x2: e.x + c * 212, y2: e.y + s * 212, w: 26, warn: .8, active: .22, dmg: e.atk, src: e, sfx: 'water_flow', shakeBy: 5, onActive: () => { e.act = 'attack'; m.rec = .28; m.hitPost = false; for (let i = 1; i < 9; i++) w.fx('splash', e.x + c * i * 24, e.y + s * i * 24); } }); } }
      else if (e.state === 'aim') { e.face = m.fa; if (m.rec > 0) { m.rec -= dt; const h = w.move(e, -Math.cos(m.fa) * 115 * dt, -Math.sin(m.fa) * 115 * dt); const b = h.x || h.y; if (b && b.prop === 'mooring_post') { m.rec = 0; m.calm = 0; w.sfx('clunk'); w.kick(6); w.fx('spark', e.x - Math.cos(m.fa) * 18, e.y - 14, { n: 14 }); e.act = null; w.expose(e, 3); return; } } if (e.t > 1.4) { R.to(e, 'idle'); e.act = null; m.calm = 0; } }
    },
    onHit: () => ({ still: true }), onRecover(e) { R.to(e, 'idle'); e.x = e.home.x; e.y = e.home.y; },
    initRepaired(e) { e.sprite = 'chaiship_boat'; },
    talk(e, w) { return e.repaired ? { label: '배 타기', r: 14, use: () => w.run('s2_chaiship_ev', e) } : undefined; }, friend(e, w) { if (w.near(e, 110)) R.face(e, w); },
  });

  // 레스쿠드: 구하겠다고 달려와 구명줄을 던진다. 막으면 집게가 제 튜브를 문다
  R.define('rescued', {
    shape: { rad: 17, hw: 13, hh: 8, mass: 2 }, jolt: true,
    update(e, w, dt) {
      const p = w.player, m = e.mem, d = U.dist(e, p); if (!e.aggro) { if (!R.notice(e, w, 170)) { R.roam(e, w, dt, 26, 50); return; } w.bubble(e, '요구조자 발견!', 1.4); }
      if (d > 380) { e.aggro = false; return; }
      if (e.state === 'idle') { R.face(e, w, 5, dt); if (d > 110) R.go(e, w, U.ang(e, p), e.speed, dt); else if (d < 60) R.go(e, w, U.ang(p, e), 40, dt); e.dir = U.dir4(Math.cos(U.ang(e, p)), Math.sin(U.ang(e, p))); if (e.t > 1.3 && d < 165 && w.los(e, p)) { R.to(e, 'throw'); e.act = 'warn'; const a = m.a = U.ang(e, p), c = Math.cos(a), s = Math.sin(a), self = this; w.hazard({ shape: 'line', kind: 'rope', x: e.x + c * 14, y: e.y + s * 14, x2: e.x + c * 170, y2: e.y + s * 170, w: 24, warn: .55, active: .1, dmg: 0, src: e, sfx: 'throw', onActive: h => self.rope(e, w, h) }); } }
      else if (e.state === 'throw') { if (e.t > 1.3) { R.to(e, 'idle'); e.act = null; } }
      else if (e.state === 'haul') { if (!p.drag) { R.to(e, 'idle'); e.act = null; } }
    },
    rope(e, w, h) {
      const p = w.player; e.act = 'attack'; if (!w.inHazard(h, p)) return;
      if (p.guard) { p.parried = p.guardT < .25; w.sfx('parry'); w.fx('parry', p.x, p.y - 18); w.stop(.08); w.sfx('clunk'); w.expose(e, 2.9); return; }
      if (w.hurtPlayer(e.atk, e, { knock: 0 })) { p.drag = { e, t: 1.9 }; R.to(e, 'haul'); w.bubble(e, '잡았다! 꽉!', 1.6); }
    },
    onParry(e) { R.to(e, 'idle'); }, talk(e, w) { return e.repaired && e.key === 's2_bubble#rescued' ? { label: '말 걸기', r: 6, use: () => w.run('s2_vests_ev', e) } : undefined; }, friend: swimRoam(40),
  });

  // 돌핏: 늘 같은 쪽으로 원을 그리고 안쪽으로 튀어 오른다. 원 한가운데에서 떠올라 피하면 제풀에 뒤집힌다
  R.define('dolphit', {
    shape: { rad: 14, hw: 10, hh: 7 }, init(e) { e.mem.a = 0; e.mem.r = 96; },
    update(e, w, dt) {
      const m = e.mem, p = w.player, C = e.home, near = Math.hypot(p.x - C.x, p.y - C.y); if (e.state === 'idle') R.to(e, 'orbit'); e.aggro = near < 210; const at = a => ({ x: C.x + Math.cos(a) * m.r, y: C.y + Math.sin(a) * m.r * .8 });
      if (e.state === 'orbit') { // 시계 방향
        m.a += e.speed / m.r * .75 * dt; const q = at(m.a), b = U.ang(e, q), d = U.dist(e, q); R.go(e, w, b, Math.min(d / dt, e.speed * 1.3), dt); e.face = m.a + PI / 2; if (U.dist(e, p) < 21 && p.z < 10) w.touch(e, e.atk - 2, 15);
        if (near < 120 && e.t > 1.7 && U.dist(e, C) > m.r * .55) { R.to(e, 'coil'); e.act = 'warn'; m.la = U.ang(e, { x: U.lerp(C.x, p.x, .7), y: U.lerp(C.y, p.y, .7) }); e.face = m.la; const c = Math.cos(m.la), s = Math.sin(m.la); w.hazard({ shape: 'line', kind: 'leap', x: e.x, y: e.y, x2: e.x + c * 185, y2: e.y + s * 185, w: 26, warn: .55, active: .02, dmg: 0, src: e, jumpable: true }); } }
      else if (e.state === 'coil') { if (e.t > .55) { R.to(e, 'leap'); e.act = 'attack'; m.done = false; w.sfx('water', { pitch: 1.5 }); w.fx('splash', e.x, e.y); } }
      else if (e.state === 'leap') { const k = e.t / .55; e.z = Math.sin(Math.min(1, k) * PI) * 12; e.face = m.la; R.go(e, w, m.la, 340, dt); if (!m.done && U.dist(e, p) < 30) { m.done = true; if (p.z > 8 && near < 62) { e.z = 0; e.act = null; w.sfx('bonk'); w.fx('splash', e.x, e.y, { n: 14 }); w.kick(3); w.expose(e, 2.7); return; } if (p.z <= 12) w.hurtPlayer(e.atk, e); } if (k >= 1) { e.z = 0; e.act = null; m.a = Math.atan2((e.y - C.y) / .8, e.x - C.x); R.to(e, 'orbit'); } }
    },
    onRecover(e) { e.z = 0; R.to(e, 'orbit'); }, onParry(e) { e.z = 0; e.act = null; R.to(e, 'orbit'); }, initRepaired(e) { e.z = 0; },
    friend(e, w, dt) { const m = e.mem; m.f = (m.f || 0) + dt; const s = m.f % 6; if (w.near(e, 60)) { R.face(e, w, 6, dt); return; } if (s < 2.4) { m.a += dt * 1.4; e.face = m.a; } R.go(e, w, e.face, s < 4.8 ? 90 : 0, dt); if (U.dist(e, e.home) > 150) { e.face = U.ang(e, e.home); m.a = e.face; } },
  });

  // 돌핏 앤트비: 등이 켜진 대장이 앞장서 돌진하고 넷이 같은 길을 따라온다. 세 번 돌진하면 대장이 지쳐 느려진다.
  // 그때 대장을 다른 돌핏 곁으로 이끌면 등이 옮겨 간다. 세 번이면 모두 쉰다
  R.define('dolphit_antbee', {
    shape: { rad: 20, hw: 14, hh: 9, mass: 4 }, init(e) { e.mem.pass = 0; e.mem.dash = 0; e.mem.path = []; e.lead = true; },
    initRepaired(e, w) { e.mem.pass = 3; void w; },
    tails(e, w) { const m = e.mem; if (!m.tails) m.tails = [0, 1, 2, 3].map(i => w.add({ kind: 's2_tail', n: i, x: e.x + 40 + i * 14, y: e.y + 20, boss: e, sprite: 'dolphit', rad: 13 })); return m.tails; },
    update(e, w, dt) {
      const m = e.mem, p = w.player, T = this.tails(e, w); if (!e.aggro) { m.a = (m.a || 0) + dt; R.go(e, w, m.a, 50, dt); e.face = m.a; return; } if (U.dist(e, p) > 430) { e.aggro = false; return; }
      m.path.push({ x: e.x, y: e.y, t: w.time, hot: e.state === 'dash' }); if (m.path.length > 140) m.path.shift();
      if (e.state === 'idle') { R.face(e, w, 4, dt); R.go(e, w, U.ang(e, p) + (U.dist(e, p) < 120 ? PI / 2 : 0), e.speed * .8, dt); if (e.t > 1.1) { R.to(e, 'aim'); e.act = 'warn'; m.fa = U.ang(e, p); e.face = m.fa; const c = Math.cos(m.fa), s = Math.sin(m.fa); w.hazard({ shape: 'line', kind: 'leap', x: e.x, y: e.y, x2: e.x + c * 230, y2: e.y + s * 230, w: 34, warn: .7, active: .02, dmg: 0, src: e, jumpable: true }); } }
      else if (e.state === 'aim') { e.face = m.fa; if (e.t > .7) { R.to(e, 'dash'); e.act = 'attack'; m.hit = false; w.sfx('rev'); } }
      else if (e.state === 'dash') { const h = R.go(e, w, m.fa, 360, dt); e.face = m.fa; if (!m.hit && U.dist(e, p) < 30 && p.z < 10) { m.hit = true; w.hurtPlayer(e.atk, e); } if (e.t > .64 || h.x || h.y) { e.act = null; m.dash++; R.to(e, m.dash >= 3 ? 'rest' : 'idle'); if (m.dash >= 3) { m.near = null; w.bubble(e, '헥… 앞이야… 내가…', 2); for (const t of T) t.rest = true; } } }
      else if (e.state === 'rest') { // 대장만 느릿느릿 플레이어를 따라온다. 나머지는 제자리에서 돈다
        e.face = U.ang(e, p); if (U.dist(e, p) > 34) R.go(e, w, e.face, 74, dt); e.shake = .5; const t = T.find(q => U.dist(q, e) < 40 && e.t > .5); if (t) { m.pass++; const x = e.x, y = e.y; e.x = t.x; e.y = t.y; t.x = x; t.y = y; w.sfx('expose'); w.fx('expose', e.x, e.y - 20); w.fx('repaired', x, y - 14); w.bubble(t, ['다음은 너!', '교대!', '나 맨 뒤!'][Math.min(2, m.pass - 1)], 1.6); m.path = []; this.end(e, T); if (m.pass >= 3) { w.repairRobot(e); return; } } else if (e.t > 7) this.end(e, T); }
    },
    end(e, T) { e.mem.dash = 0; e.shake = 0; for (const t of T) t.rest = false; R.to(e, 'idle'); },
    onHit(e) { return e.state === 'rest' ? { still: true } : null; }, onParry(e) { e.act = null; R.to(e, 'idle'); }, friend(e, w, dt) { this.tails(e, w); swimRoam(70)(e, w, dt); },
  });
  RW.Things.define('s2_tail', { init(e) { e.stride = 0; e.hw = 9; e.hh = 6; }, update(e, w, dt) {
    const b = e.boss, m = b.mem, p = w.player; if (b.gone || b.broken) { e.moving = false; return; } let q;
    if (e.rest) { const a = w.time * 1.3 + e.n * PI / 2; if (!e.c) e.c = { x: e.x, y: e.y }; q = { x: e.c.x + Math.cos(a) * 16, y: e.c.y + Math.sin(a) * 12 }; } else { e.c = null; const at = w.time - (e.n + 1) * .3; q = m.path.filter(r => r.t <= at).pop() || { x: b.x + Math.cos(e.n * 1.6) * 50, y: b.y + Math.sin(e.n * 1.6) * 36 }; if (q.hot && U.dist(e, p) < 24 && p.z < 10 && !b.repaired) w.hurtPlayer(b.atk - 3, e); }
    const a = U.ang(e, q), d = U.dist(e, q); if (d > 2) { w.move(e, Math.cos(a) * Math.min(d, 380 * dt), Math.sin(a) * Math.min(d, 380 * dt)); e.dir = U.dir4(Math.cos(a), Math.sin(a)); e.stride += 1; e.moving = true; }
  } });

  // 트래크: 길을 막고 서 있다. 막지도 비키지도 않는다. 세 번 맞으면 앉는다
  R.define('track', {
    shape: { rad: 15, mass: 99 }, calm: true, init(e) { e.mem.hits = 0; e.dir = 2; e.face = PI; },
    update(e, w, dt) { R.face(e, w, 6, dt); },
    onHit(e, w) { const m = e.mem; m.hits++; w.set('s2_track_attacked'); if (m.hits >= 3) return { dmg: 999, still: true }; if (m.hits === 1) w.run(function* () { yield .4; yield { say: 's2_track_hit' }; }); return { dmg: 1, still: true }; },
    talk(e, w) { return e.broken || e.repaired ? undefined : { label: '말 걸기', r: 6, use: () => w.say('s2_track_block_wait') }; },
  });
  void S2;
})(globalThis);
