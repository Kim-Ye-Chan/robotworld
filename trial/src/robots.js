// 로봇 행동 모듈의 등록소와 공통 도구. 모듈의 모양은 docs/엔진_확장법.md 참고.
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, mods = {};
  const blank = { update() {} };
  const R = RW.Robots = {
    define(id, m) { mods[id] = Object.assign({ update() {} }, m); }, get: id => mods[id] || blank, has: id => id in mods, ids: () => Object.keys(mods),
    name: id => (RW.ROBOTS[id] || {}).name || id,
    // 고친 로봇·부서진 로봇·평소 NPC와의 대화
    talk(e, w) {
      const m = R.get(e.id); if (e.hidden || m.soil) return null;
      if (e.broken) return e.brokeAt !== undefined && w.time - e.brokeAt < 1 ? null : { label: '살펴보기', use: () => w.say(RW.DIALOGUE[e.id + '_ruin'] ? e.id + '_ruin' : [{ who: '', text: `${R.name(e.id)}의 잔해다. 더는 움직이지 않는다.` }]) };
      if (m.talk) { const t = m.talk(e, w); if (t !== undefined) return t; }
      if (e.repaired) return { label: '말 걸기', r: (e.rad || 14) - 10, use: () => { const n = e.mem.talks = (e.mem.talks || 0) + 1, id = [e.id + '_again', e.id + '_again2'].filter(k => RW.DIALOGUE[k]); w.say(id.length ? id[(n - 1) % id.length] : [{ who: R.name(e.id), text: (RW.ROBOTS[e.id] || {}).repairedLine || '……' }]); } };
      return null;
    },
    face(e, w, turn, dt) { const a = U.ang(e, w.player); if (turn === undefined) e.face = a; else e.face += U.clamp(U.adiff(e.face, a), -turn * dt, turn * dt); e.dir = U.dir4(Math.cos(e.face), Math.sin(e.face)); return a; },
    go(e, w, ang, sp, dt) { return w.move(e, Math.cos(ang) * sp * dt, Math.sin(ang) * sp * dt); },
    to(e, s) { e.state = s; e.t = 0; },
    notice(e, w, range, cone) { if (!e.aggro && w.sees(e, range, cone)) { e.aggro = true; w.bubble(e, '!', .7); w.sfx('acid_beep'); return true; } return false; },
    // 제자리 근처 서성이기
    roam(e, w, dt, sp = 30, r = 60) { const m = e.mem; m.rt = (m.rt || 0) - dt; if (m.rt <= 0) { m.rt = 1 + w.rng() * 2; m.ra = w.rng() < .4 ? null : U.dist(e, e.home) > r ? U.ang(e, e.home) : w.rng() * 6.283; } if (m.ra != null) { e.face = m.ra; const h = R.go(e, w, m.ra, sp, dt); if (h.x || h.y) m.rt = 0; } },
  };
})(globalThis);
