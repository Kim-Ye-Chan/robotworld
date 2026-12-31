// 5섹션 로봇: 상자 정리 로봇(줄이 맞아야 쉰다), 중력 승강 로봇(위아래를 바꿔 안다)
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, R = RW.Robots, X = RW.Scripts, S5 = RW.S5, T = 32;
  const rowY = e => (e.row + .84) * T;
  const inRoom = (w, e) => { const r = w.map.def.rooms && w.map.def.rooms[e.room], p = w.player; return r && p.x > r[0] * T && p.x < (r[0] + r[2]) * T && p.y > r[1] * T && p.y < (r[1] + r[3]) * T; };
  // 줄에서 벗어난 상자. 틈에 걸린 것은 손이 닿지 않는다
  const crooked = (w, e) => w.ents.filter(b => b.kind === 's5_box' && b.room === e.room && !b.gone && Math.abs(b.y - rowY(e)) > 3);

  R.define('cube', {
    shape: { rad: 15, hw: 12, hh: 8 },
    init(e) { e.mem = {}; },
    // 상자를 줄로 미는 일. 고친 뒤에도 같은 일을 하지만 사람은 밀지 않는다
    tidy(e, w, dt, sp) {
      const m = e.mem, list = crooked(w, e).filter(b => !b.sunk && b.z <= 0 && !(b.y0 > w.time)); if (!list.length) return false;
      const b = m.box && list.includes(m.box) ? m.box : m.box = list.sort((a, c) => U.dist(a, e) - U.dist(c, e))[0], dir = Math.sign(rowY(e) - b.y), px = b.x, py = dir > 0 ? b.y - 34 : b.y + 12; // 줄 반대편에 선다
      if (b.to) return true; const d = Math.hypot(px - e.x, py - e.y); m.lost = (m.lost || 0) + dt;
      if (d > 7) { let a = Math.atan2(py - e.y, px - e.x); if (Math.abs(e.x - b.x) < 28 && (e.y - (b.y - 11)) * dir > 0) a = e.x < b.x ? Math.PI : 0; e.face = a; const h = R.go(e, w, a, sp, dt); if (h.x || h.y) R.go(e, w, a + 1.57 * (m.turn || 1), sp, dt); if (m.lost > 5) { m.turn = -(m.turn || 1); m.lost = 0; m.box = null; b.y0 = w.time + .5; } return true; }
      m.lost = 0; e.face = Math.PI / 2 * dir; e.dir = dir > 0 ? 0 : 1; if (S5.shove(w, b, 0, dir, Math.min(T, Math.abs(rowY(e) - b.y)))) { w.sfx('clunk'); m.wait = .5; } else b.y0 = w.time + 1; return true;
    },
    update(e, w, dt) {
      const m = e.mem, p = w.player; m.wait = Math.max(0, (m.wait || 0) - dt); m.calm = Math.max(0, (m.calm || 0) - dt);
      if (!inRoom(w, e)) { e.aggro = false; return; }
      if (!e.aggro) { e.aggro = true; w.bubble(e, '!', .7); if (!w.flag('ev_cube')) { w.set('ev_cube'); w.run(function* () { w.look(e.x, e.y, 1.3); yield .4; yield { say: 'cube_meet' }; }); return; } }
      if (e.state === 'warn') { if (e.t > .62) { R.to(e, 'dash'); e.act = 'attack'; } return; }
      if (e.state === 'dash') { const h = R.go(e, w, e.face, e.speed * 3.1, dt); if (U.dist(e, p) < 25) w.touch(e, e.atk, 20); if (h.x || h.y || e.t > .62) { R.to(e, 'idle'); e.act = null; m.wait = .9; } return; }
      if (m.wait > 0) return;
      if (this.tidy(e, w, dt, e.speed)) { m.sat = 0; return; }
      // 상자가 다 맞았으면 남은 비뚤어진 것은 사람뿐이다
      const off = crooked(w, e), mine = Math.abs(p.y - rowY(e)) < 13 && p.z <= 0;
      if (!off.length && mine && !(m.calm > 0)) { m.sat = (m.sat || 0) + dt; R.face(e, w, 6, dt); if (m.sat > .5) { m.sat = 0; m.calm = 3; if (!w.flag('ev_cube_line')) { w.set('ev_cube_line'); w.run(function* () { yield { say: 'cube_line' }; }); } else w.bubble(e, '맞았다.', 1.2); w.expose(e, 2.6); } return; }
      m.sat = 0; if (off.some(b => b.sunk) && !w.flag('ev_cube_sunk')) { w.set('ev_cube_sunk'); w.bubble(e, '손이 안 닿아. 틈에 낀 건 싫어.', 2.6); }
      R.face(e, w, 5, dt); if (U.dist(e, p) > 130) { R.go(e, w, e.face, e.speed * .8, dt); return; }
      if (e.t > .8) { R.to(e, 'warn'); e.act = 'warn'; e.face = U.ang(e, p); const c = Math.cos(e.face), s = Math.sin(e.face); w.hazard({ shape: 'line', x: e.x, y: e.y, x2: e.x + c * 165, y2: e.y + s * 165, w: 30, warn: .62, active: .02, dmg: 0, src: e, sfx: 'rev' }); }
    },
    friend(e, w, dt) { if (!this.tidy(e, w, dt, 80)) R.roam(e, w, dt, 20, 40); }, onRecover(e) { R.to(e, 'idle'); e.mem.wait = .6; },
  });
  X['fixed:cube'] = function* (w) {
    yield { say: 'cube_fixed' }; const f = w.G.flags; if (![1, 2, 3].every(n => f['repaired_s5_cube_' + n]) || f.s5_cube_all) return;
    f.s5_cube_all = true; yield { say: 'cube_all_fixed' }; w.sfx('secret'); w.toast('마지막 방의 줄 끝에 상자가 하나 내려와 있다.'); if (w.map.id === 's5_gravity' && !w.find('chest', 's5_heart4')) w.add({ kind: 'chest', x: 30.4 * T, y: 34 * T, id: 's5_heart4', item: 'heart_screw' });
  };

  R.define('gravi', {
    shape: { rad: 17, hw: 13, hh: 8, mass: 2 },
    init(e) { e.mem = {}; if (!e.repaired && !e.broken) { e.z = 130; e.state = 'ceiling'; } },
    update(e, w, dt) {
      const p = w.player, m = e.mem; if (!inRoom(w, e)) { e.aggro = false; return; }
      if (!e.aggro) { e.aggro = true; if (!w.flag('ev_gravi')) { w.set('ev_gravi'); w.run(function* () { w.look(e.x, e.y - 40, 1.2); yield .4; yield { say: 'gravi_meet' }; }); return; } }
      if (e.state === 'idle') R.to(e, 'rise');
      if (e.state === 'rise') { e.z = Math.min(130, e.z + 300 * dt); if (e.z >= 130) R.to(e, 'ceiling'); return; }
      if (e.state === 'ceiling') { // 천장에 붙어 그림자로 따라온다
        const a = U.ang(e, p); if (U.dist(e, p) > 6) R.go(e, w, a, e.speed * 1.25, dt); e.face = a;
        if (e.t > 1.5 && U.dist(e, p) < 70) { R.to(e, 'aim'); e.act = 'warn'; m.h = w.hazard({ shape: 'circle', kind: 'fist', x: e.x, y: e.y, r: 40, warn: .85, active: .1, dmg: e.atk, src: e, sfx: 'boss_slam', shakeBy: 7 }); } return;
      }
      if (e.state === 'aim') { if (e.t > .7) e.z = Math.max(0, e.z - 900 * dt); if (e.t > .97) { e.z = 0; R.to(e, 'dizzy'); e.act = null; w.fx('dust', e.x, e.y, { n: 12 }); w.expose(e, 1.9); } return; } // 찍고 나면 바닥판이 잠깐 벌어진다
      R.to(e, 'rise');
    },
    // 내려찍는 순간 위아래가 바뀌면 제 힘으로 박힌다
    onFlip(e, w) { if (e.repaired || e.broken) return; if (e.state === 'aim' || (e.exposed > 0 && e.mem.last !== 'stuck')) { e.z = 0; w.dropHazards(e); w.kick(9); w.sfx('robot_break', { vol: .5 }); w.fx('rockhit', e.x, e.y, { n: 20 }); e.mem.last = 'stuck'; w.bubble(e, '여기가… 1층입니까?', 2.4); R.to(e, 'dizzy'); w.expose(e, 4.6); } },
    exposedUpdate(e, w, dt) { if (!e.fixing) e.face += dt * 7; e.z = 0; }, onRecover(e) { e.mem.last = null; R.to(e, 'rise'); }, onBroken(e) { e.z = 0; }, initRepaired(e) { e.z = 0; },
    friend(e, w, dt) { e.z = 5 + Math.sin(w.time * 2) * 3; if (!w.near(e, 60)) R.roam(e, w, dt, 26, 50); else R.face(e, w, 5, dt); },
    talk(e, w) { if (!e.repaired) return undefined; return { label: '위아래 바꿔 달라고 하기', r: 6, use: () => { if (!e.mem.said) { e.mem.said = true; w.say('gravi_again', () => S5.flip(w, e.room)); } else S5.flip(w, e.room); } }; },
  });
  X['fixed:gravi'] = function* (w) { yield { say: 'gravi_fixed' }; w.toast('말을 걸면 이 방의 위아래를 바꿔 준다.'); };
})(globalThis);
