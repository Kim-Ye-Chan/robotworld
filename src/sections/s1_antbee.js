// 스파너 앤트비: 스파너를 찾으러 온 친척들. 앞장선 부러진 다리를 선로에 끼우면 뒤의 하나가 등을 켠다. 세 번이면 다 드러난다
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, R = RW.Robots, X = RW.Scripts;
  RW.ROBOTS.spanner_antbee.lore += ' 그리디가 쓰러진 뒤에야 터널이 조용해져서 들어왔다.';
  const onRail = (w, x, y) => [[0, 0], [12, 0], [-12, 0], [0, 9], [0, -9]].some(([i, j]) => /^rail/.test(w.tileAt(x + i, y + j)));
  R.define('spanner_antbee', {
    shape: { rad: 30, hw: 20, hh: 12, mass: 9 }, jolt: true,
    init(e) { e.mem.lit = 0; if (!e.repaired && !e.broken) { e.state = 'ceiling'; e.hidden = true; e.z = 150; } },
    update(e, w, dt) {
      const p = w.player, m = e.mem; if (!e.aggro) return; if (e.state === 'idle') { R.to(e, 'climb'); return; }
      if (e.state === 'ceiling') { // 줄지어 그림자로 따라온다. 떼가 커질수록(등이 켜질수록) 빠르다
        const d = U.dist(e, p), a = U.ang(e, p), v = Math.min(d / dt, e.speed * (1 + m.lit * .12)); if (d > 3) { e.x += Math.cos(a) * v * dt; e.y += Math.sin(a) * v * dt; e.face = a; } if (Math.floor(e.t * 8) !== Math.floor((e.t - dt) * 8)) w.sfx('skitter', { vol: .5 });
        if (e.t > 1.9 && d < 14 || e.t > 4.2) this.drop(e, w);
      } else if (e.state === 'lock') {
        e.z = 150 * (1 - U.clamp((e.t - .5) / .2, 0, 1)); if (e.t > .5) e.hidden = false; if (e.t < .72) return; e.z = 0; w.fx('dust', e.x, e.y, { n: 20 }); w.kick(7);
        if (onRail(w, e.x, e.y)) { m.lit++; w.sfx('clunk'); w.sfx('expose', { pitch: .7 + m.lit * .2 }); w.fx('expose', e.x, e.y - 40); if (m.lit >= 3) { w.expose(e, 6); return; } R.to(e, 'caught'); e.act = 'exposed'; w.bubble(e, ['', '등! 하나!', '등! 둘!'][m.lit], 1.5); this.lamp(e, w); } else R.to(e, 'ground');
      } else if (e.state === 'caught') { if (e.t > 1.7) { e.act = null; R.to(e, 'ground'); } }
      else if (e.state === 'ground') { // 땅에서는 한 줄로 돌며 줄을 쏜다. 켜진 등의 수만큼 줄이 늘어난다
        const d = U.dist(e, p); e.face = U.ang(e, p); R.go(e, w, e.face + 1.57 + (d > 130 ? -.8 : d < 74 ? .9 : 0), e.speed, dt);
        if (e.t > .5 && !m.shot) { m.shot = true; e.act = 'warn'; const n = 1 + m.lit; for (let i = 0; i < n; i++) { const a = e.face + (i - (n - 1) / 2) * .42; w.hazard({ shape: 'line', x: e.x, y: e.y, x2: e.x + Math.cos(a) * 230, y2: e.y + Math.sin(a) * 230, w: 18, warn: .7, active: .12, dmg: e.atk - 2, src: e, sfx: 'throw', kind: 'web', silent: i > 0 }); } }
        if (e.t > 1.4) e.act = null; if (e.t > 2.2) { m.shot = false; R.to(e, 'climb'); }
      } else if (e.state === 'climb') { e.z += 260 * dt; if (e.z > 150) { e.z = 150; e.hidden = true; R.to(e, 'ceiling'); } }
    },
    drop(e, w) { // 앞장선 하나가 먼저, 뒤의 둘이 박자를 두고 떨어진다
      const p = w.player; R.to(e, 'lock'); if (w.blocked(e.x, e.y, 16, 11, true, e)) { e.x = p.safe.x; e.y = p.safe.y; } w.hazard({ shape: 'circle', x: e.x, y: e.y, r: 38, warn: .68, active: .12, dmg: e.atk, src: e, sfx: 'drop', shakeBy: 5 });
      const a = w.rng() * 6.283; for (const [k, i] of [[1, 0], [-1, 1]]) w.hazard({ shape: 'circle', x: e.x + Math.cos(a) * 74 * k, y: e.y + Math.sin(a) * 52 * k, r: 28, warn: 1 + i * .3, active: .12, dmg: e.atk - 2, src: e, sfx: 'drop', silent: true, shakeBy: 3, onActive: h => w.fx('dust', h.x, h.y, { n: 10 }) });
    },
    lamp(e, w) { const l = w.map.lights, m = e.mem; if (!m.light) { m.light = { x: e.x, y: e.y, r: 0, color: '#ffe08a' }; l.push(m.light); } m.light.x = e.x; m.light.y = e.y - 20; m.light.r = 110 + m.lit * 50; },
    onHit(e) { return e.z > 20 ? { ignore: true } : null; },
    onRecover(e) { e.mem.lit = 2; e.mem.shot = false; R.to(e, 'climb'); },
    initRepaired(e) { e.z = 0; e.hidden = false; },
    talk(e, w) { return e.repaired ? { label: '줄사다리 부탁하기', r: 20, use: () => w.run('antbee_ride', e) } : undefined; },
    friend(e, w, dt) { if (w.near(e, 80)) R.face(e, w, 4, dt); else R.roam(e, w, dt, 30, 50); },
  });
  X.antbee_meet = function* (w) { const e = w.robots('spanner_antbee')[0]; if (!e || e.repaired || e.broken) return; w.sfx('skitter'); w.look(w.player.x, w.player.y - 40, 1.15); yield .8; yield { say: 'spanner_antbee_meet' }; e.x = w.player.x + 90; e.y = w.player.y - 60; e.aggro = true; e.t = 0; };
  X['fixed:spanner_antbee'] = function* (w) { yield { say: 'spanner_antbee_fixed' }; w.give('redbean_bread', 1); };
  X.antbee_ride = function* (w) { yield { say: 'antbee_ride' }; const to = [['tunnel_in', 'west'], ['tunnel_mine', 'south'], ['tunnel_rest', 'west']][w.lastChoice]; if (to) { w.sfx('skitter'); w.sfx('jump'); w.travel(...to); } };
})(globalThis);
