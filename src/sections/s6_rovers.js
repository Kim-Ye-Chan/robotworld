// 6섹션 로봇: 화성의 탐사차 넷. 부술 수 없다. 때리면 피하고, 겁에 질려 아무 데나 부딪친다.
// 고친 부위의 수는 플래그 s6_<id>에 남는다
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, R = RW.Robots, H = RW.S6, T = 32;
  const done = (e, w) => +w.G.flags['s6_' + e.id] || 0, near = (e, w, r) => U.dist(e, w.player) < r;
  const still = w => { const p = w.player; return !p.moving && !p.atk && p.z <= 0 ? (w.temp.still || 0) : 0; }; H.still = still;
  const open = (e, w, sec) => { if (e.exposed <= 0 && !w.script) w.expose(e, sec); };

  // 겁에 질린 여덟 초
  function wild(e, w, dt) {
    const m = e.mem; m.wild -= dt; if (m.wild <= 0) { m.wild = 0; e.aggro = false; e.act = null; R.to(e, 'idle'); return; }
    if (m.stuck) { m.zap = (m.zap || .2) - dt; e.act = 'warn'; if (m.zap <= 0) { m.zap = 1.7; w.hazard({ shape: 'circle', kind: 'jolt', x: e.x, y: e.y, r: 62, warn: .7, active: .12, dmg: e.atk * .7, src: e, sfx: 'jolt', jumpable: true }); } return; } // 못 움직이는 로버는 불꽃을 튀긴다
    if (m.wild > 7.3) { e.act = 'warn'; return; } e.act = 'attack'; const h = R.go(e, w, m.wa, 165, dt); e.face = m.wa; m.wt = (m.wt || 0) - dt; if (h.x || h.y || m.wt <= 0) { if (h.x || h.y) { w.sfx('bonk'); w.kick(3); w.fx('dust', e.x, e.y, { n: 8 }); } m.wa = w.rng() * 6.283; m.wt = .5 + w.rng() * .8; } w.touch(e, e.atk * .7, 24);
  }
  const rover = (id, total, o) => R.define(id, Object.assign({
    shape: { rad: o.rad || 18, hw: 13, hh: 8, mass: 4 }, calm: true, total,
    init(e, w) { e.mem.jolted = true; if (o.init) o.init(e, w); }, exposedUpdate(e, w, dt) { if (o.exposing) o.exposing(e, w, dt); },
    onHit(e, w, h) {
      const m = e.mem; if (m.wild > 0) { e.hp -= Math.max(1, h.dmg); e.flash = .12; w.sfx('clang'); if (e.hp <= 0) { e.hp = e.maxHp; m.wild = 0; e.aggro = false; e.act = null; const n = done(e, w); if (n > 0) w.set('s6_' + id, n - 1); w.sfx('power_down'); w.fx('dust', e.x, e.y, { n: 12 }); R.to(e, 'idle'); } return { ignore: true }; }
      m.wild = 8; m.wa = h.ang + (w.rng() < .5 ? 1.4 : -1.4); m.stuck = !!(o.stuck && o.stuck(e, w)); e.exposed = 0; e.fix = 0; e.aggro = true; if (!m.stuck) { e.kx = Math.cos(m.wa) * 330; e.ky = Math.sin(m.wa) * 330; } w.sfx('skitter'); w.fx('dust', e.x, e.y, { n: 8 }); return { ignore: true };
    },
    onFix(e, w) { const n = done(e, w) + 1; w.set('s6_' + id, n); e.mem.wait = .8; w.autosave = true; if (o.fixed) o.fixed(e, w, n); return n < total; },
    update(e, w, dt) { if (e.mem.wild > 0) { wild(e, w, dt); return; } if (e.mem.wait > 0) { e.mem.wait -= dt; return; } o.live(e, w, dt, done(e, w)); },
    friend(e, w, dt) { const p = w.player; if (p.atk && near(e, w, 74) && !(e.mem.shy > 0)) { e.mem.shy = 1.2; w.sfx('skitter', { vol: .6 }); } if (e.mem.shy > 0) { e.mem.shy -= dt; e.face = U.ang(p, e); R.go(e, w, e.face, 120, dt); return; } H.friend(e, w, dt); },
  }, o.more || {}));

  // 오퍼튜니티: 바퀴를 고치면 신이 나서 돈다. 쫓으면 도망간다. 가만히 있으면 온다
  rover('opportunity', 3, {
    stuck: (e, w) => done(e, w) < 1, init(e, w) { e.buried = !w.flag('s6_opp_clean'); },
    live(e, w, dt, n) {
      const p = w.player, m = e.mem; if (!w.flag('s6_opp_clean')) return; if (n === 0) { if (near(e, w, 80)) open(e, w, 6); return; }
      const d = U.dist(e, p); if (n === 1) {
        if (d < 170 && still(w) > .9) { if (d > 36) { e.face = U.ang(e, p); R.go(e, w, e.face, 90, dt); } else { w.sfx('acid_beep', { pitch: 1.3 }); open(e, w, 3.4); } return; }
        if (d > 260) { e.face = U.ang(e, p); R.go(e, w, e.face, 110, dt); return; } m.side = m.side || -1; const a = U.ang(p, e), h = R.go(e, w, a + m.side * (1.57 + (d > 96 ? .5 : d < 78 ? -.6 : 0)), 128, dt); e.face = a + m.side * 1.57; if (h.x || h.y) m.side = -m.side; return;
      }
      const left = w.ents.filter(q => q.kind === 's6_part' && /^screw/.test(q.id)); if (!left.length) { if (d > 40) { e.face = U.ang(e, p); R.go(e, w, e.face, 100, dt); } else open(e, w, 5); return; }
      const q = left.sort((a, b) => U.dist(a, e) - U.dist(b, e))[0], dq = U.dist(q, e); e.face = U.ang(e, q); if (dq > 46) { if (d < 190) H.roll(e, w, q.x, q.y, 100, dt); } else if (e.t > 1.2) { e.t = 0; w.sfx('acid_beep', { pitch: 1.6, vol: .5 }); w.fx('note', e.x, e.y - 40); } // 카메라로 찾아낸 나사 앞에서 부른다
    },
    fixed(e, w, n) { if (n === 1) w.run(function* () { yield .8; yield { say: 's6_opportunity_more' }; }); if (n === 2) for (const [k, x, y] of [[1, 9.6, 17.5], [2, 21.4, 27.2]]) if (!w.flag('s6_screw' + k)) w.add({ kind: 's6_part', x: x * T, y: y * T, flag: 's6_screw' + k, id: 'screw' + k }); },
    more: { talk(e, w) { if (e.repaired || w.flag('s6_opp_clean')) return undefined; return { label: '먼지 닦기', r: 10, use: () => { e.mem.wipe = (e.mem.wipe || 0) + 1; w.sfx('root', { vol: .6 }); w.fx('dust', e.x, e.y - 8, { n: 12 }); w.player.atkCd = .2; if (e.mem.wipe >= 3) { w.set('s6_opp_clean'); e.buried = false; w.run(function* () { w.look(e.x, e.y, 1.4); yield .5; yield { say: 's6_opportunity' }; }); } } }; } },
  });

  // 스피릿: 볕이 있어야 움직인다. 볕은 분화구 바닥을 천천히 오간다
  const pushed = (e, w, dt, sp) => { const p = w.player, d = U.dist(e, p); if (d > (e.rad || 16) + 16 || !p.moving || p.z > 0) return false; const h = H.dirOf(w.input.held); if (!h.any || h.x * (e.x - p.x) + h.y * (e.y - p.y) < d * .55) return false; w.move(e, h.x * sp * dt, h.y * sp * dt); if (Math.floor(w.time * 3) !== e.mem.gr) { e.mem.gr = Math.floor(w.time * 3); w.sfx('grind', { vol: .3 }); w.fx('dust', e.x, e.y, { n: 2 }); } return true; };
  rover('spirit', 3, {
    stuck: (e, w) => done(e, w) < 1,
    live(e, w, dt, n) {
      const p = w.player, m = e.mem, lit = H.lit(w, e); if (near(e, w, 120) && !w.flag('ev_s6_spirit')) { w.set('ev_s6_spirit'); w.run(function* () { w.look(e.x, e.y, 1.3); yield .5; yield { say: 's6_spirit' }; }); return; }
      m.sun = U.clamp((m.sun || 0) + (lit ? dt : -dt * .7), 0, 2); if (lit && Math.floor(w.time * 4) !== m.tw) { m.tw = Math.floor(w.time * 4); w.fx('spark', e.x, e.y - 26, { n: 2 }); }
      if (n < 2) { pushed(e, w, dt, 52); if (n === 1) { const x = H.sunX(w, e.y); if (Math.abs(x - e.x) > 12) { e.face = x > e.x ? 0 : Math.PI; R.go(e, w, e.face, 15, dt); } } if (m.sun >= 1.1 && near(e, w, 90)) open(e, w, 4.5); return; }
      // 목이 굳어 엉뚱한 데를 본다. 보는 쪽으로 돌아가 눈을 맞춘다
      m.tk = (m.tk || 0) - dt; if (m.tk <= 0) { m.tk = 2.6; m.look = ((m.look || 0) + 1) % 4; e.face = [0, Math.PI / 2, Math.PI, -Math.PI / 2][m.look]; e.dir = U.dir4(Math.cos(e.face), Math.sin(e.face)); w.sfx('creak'); } if (near(e, w, 84) && Math.abs(U.adiff(e.face, U.ang(e, p))) < .75) { m.eye = (m.eye || 0) + dt; m.tk = Math.max(m.tk, .5); if (m.eye > .5) { m.eye = 0; open(e, w, 4); } } else m.eye = 0;
    }, exposing(e, w, dt) { if (done(e, w) < 2 && !H.lit(w, e)) e.exposed = Math.max(0, e.exposed - dt * 1.2); },
    more: { talk(e, w) { if (!e.repaired || w.map.id !== 's6_plain' || w.flag('repaired_sojourner') || !w.flag('s6_storm_done')) return undefined; return { label: '사진 보기', r: 10, use: () => w.run('s6_photo', e) }; } },
  });

  // 소저너: 전부 고장이다. 대신 도망가지도 않는다
  rover('sojourner', 4, {
    rad: 14, stuck: () => true,
    live(e, w, dt, n) {
      if (!near(e, w, 74)) return; if (!w.flag('ev_s6_soj')) { w.set('ev_s6_soj'); w.run(function* () { w.look(e.x, e.y, 1.45); yield .6; yield { say: 's6_sojourner' }; }); return; }
      if (n === 2 && !(w.flag('s6_part1') && w.flag('s6_part2'))) { if (e.t > 2.4) { e.t = 0; w.bubble(e, '▯ ▯', 1.4); w.sfx('acid_beep', { pitch: .6, vol: .4 }); } return; } open(e, w, 6); if (n === 1) e.mem.jolted = false;
    },
    fixed(e, w, n) { if (n === 1) { e.kx = 90; w.sfx('skitter'); } if (n === 2) w.fx('spark', e.x, e.y - 10, { n: 12 }); }, more: { jolt: true },
  });

  // 큐리오시티: 노래를 부르며 돌다가 '사랑하는'에서 멎는다. 멎은 동안만 손이 닿는다
  const NOTES = [.75, .75, .84, .75, 1, .94, 0, .75, .75, .84, .75, 1.12, 1, 0, .75, .75, 1.5, 1.26, 1, .94, .84]; H.NOTES = NOTES;
  rover('curiosity', 3, {
    rad: 22, stuck: (e, w) => !w.flag('s6_curio_on') || done(e, w) < 1,
    live(e, w, dt, n) {
      const m = e.mem, d = U.dist(e, w.player), vol = U.clamp(1.1 - d / 620, .08, 1); if (d < 190 && !w.flag('ev_s6_cur')) { w.set('ev_s6_cur'); w.run(function* () { w.look((e.x + w.player.x) / 2, (e.y + w.player.y) / 2, 1.1); yield .6; yield { say: 's6_curiosity' }; }); return; }
      if (d > 900) return; const on = w.flag('s6_curio_on'); m.nt = (m.nt || 0) + dt * (on ? 1 : .6); if (m.nt > .3) { m.nt = 0; m.ni = (m.ni || 0) + 1; if (m.ni >= 18) { m.ni = 0; m.hush = 2.7; } if (!(m.hush > 0) && NOTES[m.ni]) { w.sfx('acid_beep', { pitch: NOTES[m.ni] * (on ? 1.2 : .9), vol }); if (d < 420 || m.ni % 3 === 0) w.fx('note', e.x + (d > 420 ? (w.player.x - e.x) * .55 : 0), e.y - 50 + (d > 420 ? (w.player.y - e.y) * .55 : 0)); } }
      if (!on) { if (H.rayOn(w)) { m.ch = (m.ch || 0) + dt; if (Math.floor(m.ch * 5) !== m.ck) { m.ck = Math.floor(m.ch * 5); w.sfx('charge', { pitch: .7 + m.ch * .3, vol: .6 }); w.fx('spark', e.x, e.y - 34, { n: 3 }); } if (m.ch > 2) { w.set('s6_curio_on'); w.fx('repaired', e.x, e.y - 24); w.sfx('acid_repair'); w.autosave = true; } } else m.ch = Math.max(0, (m.ch || 0) - dt); m.hush = Math.max(0, (m.hush || 0) - dt); return; }
      if (m.hush > 0) { m.hush -= dt; if (m.hush > .4) open(e, w, m.hush); return; } if (n >= 1) { m.a = (m.a || 0) + dt * .9; H.roll(e, w, e.home.x + Math.cos(m.a) * 50, e.home.y + 20 + Math.sin(m.a) * 34, 46, dt); } else if (e.t > .5) { e.t = 0; e.kx = Math.sin(w.time * 9) * 30; }
    },
  });

  // 직접 굴러가기. 틈은 느린 중력으로 넘는다
  H.roll = (e, w, x, y, sp, dt) => {
    const dx = x - e.x, dy = y - e.y, d = Math.hypot(dx, dy), st = sp * dt; if (d < 3) { e.z = 0; return true; } e.face = Math.atan2(dy, dx); e.dir = U.dir4(dx, dy); const k = Math.min(1, st / d), h = w.move(e, dx * k, dy * k, { pits: false, slip: true }); if (h.x || h.y) { e.mem.jam = (e.mem.jam || 0) + dt; if (e.mem.jam > 1.4) { e.x += dx * k * 3; e.y += dy * k * 3; if (e.mem.jam > 2.6) { e.x = x; e.y = y; e.mem.jam = 0; } } } else e.mem.jam = 0;
    const pit = w.kindAt(e.x, e.y) === 3; e.z = U.clamp((e.z || 0) + (pit ? 120 : -120) * dt, 0, 22); return false;
  };
})(globalThis);
