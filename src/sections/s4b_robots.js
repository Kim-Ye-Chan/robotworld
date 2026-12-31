// 4섹션 공장 편 로봇: 전커(두 팔이 다툰다), 인비십(발은 보인다), 파이머(누구든 주먹을 든 것으로 보인다), 고친 사람들의 몸짓
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, R = RW.Robots, D = RW.Things.define, T = 32, C = Math.cos, N = Math.sin;
  const calm = (sp, r = 60) => (e, w, dt) => { if (w.near(e, 46)) { R.face(e, w, 5, dt); return; } R.roam(e, w, dt, sp, r); };

  // ---- 전커 ---- 왼팔이 휘두르고 0.5초 뒤 오른팔이 내려친다. 그 사이, 품 안(정면 한 칸)에 서 있으면 두 팔이 서로를 맞잡는다
  const inArms = (e, p) => { const d = U.dist(e, p); return d < 46 && Math.abs(U.adiff(e.face, U.ang(e, p))) < .75; };
  const clasp = (e, w) => { if (!inArms(e, w.player)) return false; w.sfx('clang'); w.fx('spark', e.x + C(e.face) * 20, e.y - 24, { n: 10 }); w.kick(4); w.player.inv = Math.max(w.player.inv, .3); w.bubble(e, '어? 어?', 1.4); w.expose(e, 2.6); return true; };
  R.define('junker', {
    shape: { rad: 15, hw: 13, hh: 8, mass: 2.4 }, jolt: true,
    update(e, w, dt) {
      const p = w.player, d = U.dist(e, p); if (!e.aggro && !R.notice(e, w, 170)) { e.shake = .3 + .3 * N(e.t * 5); return; }
      if (e.state === 'idle') {
        e.shake = .2; const a = R.face(e, w, 3.2, dt); if (d > 76) R.go(e, w, a, e.speed, dt); else if (d < 62 && d > 48) R.go(e, w, a + Math.PI, 26, dt);
        if (d < 92 && e.t > .8) { // 두 팔의 예고는 부채꼴 둘. 품 안에서는 둘이 겹쳐 서로를 잡는다
          R.to(e, 'arms'); e.act = 'warn'; e.face = a; e.dir = U.dir4(C(a), N(a)); e.mem.arm = 0; w.bubble(e, '치자!', .7);
          const arm = (side, warn, sfx) => w.hazard({ shape: 'arc', kind: 'arm', x: e.x, y: e.y, r: 98, ang: a + side * .5, arc: 2, warn, active: .12, dmg: e.atk, src: e, sfx, shakeBy: 5, follow: h => { h.x = e.x; h.y = e.y; }, onActive: h => { e.mem.arm++; e.act = 'attack'; if (clasp(e, w)) h.dmg = 0; else if (side < 0) w.bubble(e, '말려!', .5); } });
          arm(-1, .7, 'slam'); arm(1, 1.2, 'stomp');
        }
      } else if (e.t > 2.1) { R.to(e, 'idle'); e.act = null; }
      else { e.shake = e.t < 1.2 ? .8 : .1; if (e.t > 1.3) e.act = null; }
    },
    onParry(e, w) { w.dropHazards(e); R.to(e, 'idle'); e.act = null; }, initRepaired(e) { e.shake = 0; }, friend: calm(24, 40),
    talk(e, w) { if (!e.repaired || e.key !== 'junker') return undefined; return { label: '말 걸기', r: 4, use: () => w.run('s4b_junker_talk', e) }; },
  });

  // ---- 인비십 ---- 몸은 안 보이고 발만 보인다. 등 뒤로 돌아와 떠민다. 제 발밑을 안 보므로 달려들 때 물웅덩이를 밟는다
  const wet = (w, q, pad = 0) => w.ents.find(z => (z.kind === 's4b_puddle' || z.kind === 'puddle') && Math.hypot(z.x - q.x, (z.y - q.y) * 1.4) < (z.r || 26) + pad);
  const flat = RW.S4BFlat = (kind, e, art) => { if (RW.View) RW.View.things[kind] = () => ({ none: true }); e.floorDraw = typeof art === 'function' ? art : (b, q, w, r) => RW.PROPS[art] && r.prop(b, RW.PROPS[art], Math.round(q.x), Math.round(q.y)); }; // 바닥에 붙은 그림
  D('s4b_puddle', { init(e) { e.r = e.r || 26; flat('s4b_puddle', e, 'puddle_oil'); } });
  R.define('invisip', {
    shape: { rad: 12, hw: 9, hh: 6 }, ghost: true, jolt: true,
    init(e) { if (!e.repaired && !e.broken) e.sprite = 'invisip_hidden'; else if (e.broken) e.sprite = 'invisip'; e.mem.side = 1; },
    update(e, w, dt) {
      const p = w.player, d = U.dist(e, p); e.sprite = 'invisip_hidden'; if (!e.aggro) { if (!w.sees(e, 190)) { R.roam(e, w, dt, 34, 70); return; } e.aggro = true; }
      if (e.state === 'idle') { // 살금살금 등 뒤로. 웅덩이는 피해 간다
        const b = { x: p.x - C(p.aim) * 58, y: p.y - N(p.aim) * 46 }; if (w.blocked(b.x, b.y, 9, 6, true)) { b.x = p.x + e.mem.side * 54; b.y = p.y; }
        const behind = Math.abs(U.adiff(p.aim, U.ang(p, e))) > 1.7; let a = U.ang(e, b); if (!behind && d < 76) a = U.ang(p, e) + e.mem.side * 1.75;
        const look = { x: e.x + C(a) * 16, y: e.y + N(a) * 16 }; if (wet(w, look, 8)) a += e.mem.side * 1.5; e.face = a; const h = R.go(e, w, a, e.speed * (d < 90 ? .62 : .85), dt); if (h.x || h.y) e.mem.stuck = (e.mem.stuck || 0) + dt; if (e.mem.stuck > .5) { e.mem.side *= -1; e.mem.stuck = 0; }
        if (Math.floor(e.t * 3) !== Math.floor((e.t - dt) * 3)) { w.sfx('step_stone', { vol: .35 }); w.fx('dust', e.x, e.y, { n: 1 }); }
        if (e.t > 1 && d < 84 && (behind || e.t > 3.4)) { R.to(e, 'tiptoe'); e.act = 'warn'; e.face = U.ang(e, p); w.sfx('creak', { vol: .5, pitch: 1.6 }); }
      } else if (e.state === 'tiptoe') { if (e.t < .3) e.face = U.ang(e, p); if (e.t > .6) { R.to(e, 'shove'); e.act = 'attack'; e.mem.hit = false; w.sfx('swing', { vol: .6 }); } }
      else if (e.state === 'shove') {
        R.go(e, w, e.face, 300, dt); const z = wet(w, e); if (z) { w.sfx('electric'); w.sfx('water'); w.fx('splash', e.x, e.y); w.fx('spark', e.x, e.y - 24, { n: 14 }); w.kick(4); e.sprite = 'invisip'; e.act = null; w.expose(e, 3); return; }
        if (!e.mem.hit && U.dist(e, p) < 24 && p.z < 14) { e.mem.hit = true; w.touch(e, e.atk, 20, { knock: 330 }); w.bubble(e, '후후.', .8); } if (e.t > .34) { R.to(e, 'rest'); e.act = null; }
      } else if (e.t > .8) R.to(e, 'idle');
    },
    onHit(e) { e.mem.side *= -1; return null; }, onRecover(e) { e.sprite = 'invisip_hidden'; R.to(e, 'idle'); }, onParry(e) { R.to(e, 'rest'); e.act = null; },
    initRepaired(e) { e.sprite = 'invisip'; }, onBroken(e) { e.sprite = 'invisip_hidden'; }, friend: calm(34, 60),
  });

  // ---- 파이머 ---- 주먹을 든 상대에게만 주먹이 닿는다. 우리 한가운데서 아무것도 하지 않고 서 있으면 코앞에서 멎는다
  R.define('fimer', {
    shape: { rad: 20, hw: 16, hh: 10, mass: 6 },
    init(e) { Object.assign(e.mem, { calm: 0, round: 0, armed: 0, blocks: 0 }); e.ring = { x: e.home.x, y: e.home.y + 20 }; },
    armedNow(e, w) { const p = w.player; return !!(p.atk || p.guard || p.moving || p.z > 0 || e.mem.armed > 0); },
    onSwing(e, w) { if (!e.repaired && !e.broken && w.near(e, 220)) { e.mem.armed = 1.4; e.mem.calm = Math.max(0, e.mem.calm - 3); } },
    onHit(e, w) {
      if (e.exposed > 0) return null; const m = e.mem; m.armed = 1.4; if (e.state === 'recover' && m.blocks >= 3) return { still: true }; // 세 번 되친 뒤로는 헛친 주먹 뒤에 틈이 난다
      m.blocks++; if (m.blocks === 3) w.bubble(e, '…끈질기군.', 1.4); if (e.state === 'idle' && e.t > .15) this.punch(e, w, .55); return { block: true };
    },
    punch(e, w, warn) {
      const a = U.ang(e, w.player), q = { x: e.x + C(a) * 150, y: e.y + N(a) * 150 }; R.to(e, 'punch'); e.act = 'warn'; e.face = a; e.dir = U.dir4(C(a), N(a)); e.mem.warn = warn; e.mem.dir = a;
      w.hazard({ shape: 'line', kind: 'fist_line', x: e.x, y: e.y, x2: q.x, y2: q.y, w: 40, warn, active: .12, dmg: e.atk, src: e, sfx: 'swing2', shakeBy: 4, onActive: h => { e.act = 'attack'; const d = Math.max(0, U.dist(e, w.player) - 34); if (!this.armedNow(e, w)) { h.dmg = 0; h.active = .02; e.mem.feint = true; e.mem.feints = (e.mem.feints || 0) + 1; w.fx('dust', w.player.x, w.player.y - 10, { n: 6 }); w.sfx('wind', { vol: .6 }); w.player.stopped = w.time; } w.move(e, C(a) * Math.min(d, 90), N(a) * Math.min(d, 60)); } });
    },
    update(e, w, dt) {
      const m = e.mem, p = w.player, d = U.dist(e, p); if (!e.aggro) return; m.armed = Math.max(0, m.armed - dt);
      if (this.armedNow(e, w)) { if (p.moving) m.calm = Math.max(0, m.calm - dt * .4); } else if (d < 230) { m.calm += dt; e.shake = m.calm / 14; }
      if (m.calm >= 9 && !w.hazards.some(h => h.src === e)) { m.calm = 5; m.round++; e.shake = 0; w.expose(e, 3.2); return; }
      if (e.state === 'idle') { const a = R.face(e, w, 5, dt); if (d > 74) R.go(e, w, a, e.speed * .8, dt); if (e.t > (m.calm > 3 ? 1.3 : .85) && d < 160) this.punch(e, w, .65); }
      else if (e.state === 'punch') { if (e.t > m.warn + .14) { R.to(e, 'recover'); if (m.feint && m.feints === 2 && !w.flag('ev_fimer_hint')) { w.set('ev_fimer_hint'); w.run(function* () { yield .3; yield { say: 'fimer_stop' }; yield { say: 's4b_fimer_hint' }; }); } m.feint = false; } }
      else { e.act = null; if (e.t > .7) { R.to(e, 'idle'); if (U.dist(e, e.ring) > 90) w.move(e, (e.ring.x - e.x) * .1, (e.ring.y - e.y) * .1); } }
    },
    // 두 번 드러나야 유리 조각이 다 빠진다
    exposedUpdate(e, w) { if (e.mem.round < 2 && e.fix > .5) { e.fix = .5; e.exposed = 0; e.fixing = false; w.player.fixing = null; e.act = null; R.to(e, 'idle'); e.mem.calm = 4; w.sfx('repair_break'); w.toast('얼굴창이 반쯤 맑아졌다. 한 번 더.'); } },
    initRepaired(e) { e.shake = 0; }, friend: calm(26, 40),
  });
  void T;
})(globalThis);
