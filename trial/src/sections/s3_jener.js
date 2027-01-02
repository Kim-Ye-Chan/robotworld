// 제네르(방패와 레이저)와, 정의 루트의 거인기
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, R = RW.Robots, X = RW.Scripts, D = RW.Things.define, Z = RW.S3, T = 32, PI = Math.PI, say = id => ({ say: id });
  const mates = w => Object.keys(w.G.flags).filter(k => k.startsWith('repaired_s3_')).length;

  R.define('jener', {
    shape: { rad: 18, hw: 13, mass: 5 }, init(e) { e.mem = { heat: 0, fix: 0, blocks: 0, vol: 4 }; e.holdDir = true; },
    update(e, w, dt) {
      const m = e.mem, p = w.player, d = U.dist(e, p); if (!e.aggro) return; e.dir = U.dir4(Math.cos(e.face), Math.sin(e.face));
      if (m.fix >= 1) { m.vol -= dt; if (m.vol <= 0) { m.vol = 7; if (mates(w)) { if (!w.flag('ev_s3_refuse')) { w.set('ev_s3_refuse'); w.run(function* () { yield say('s3_jener_refuse'); }); return; } } else { w.bubble(e, '쏴라!', 1); for (const off of [-1, 1]) { const y = p.y + off * 26; w.hazard({ shape: 'line', kind: 'shot', x: 17.4 * T, y, x2: 42.6 * T, y2: y, w: 12, warn: 1.1, active: .1, dmg: 13, sfx: 'laser', silent: off > 0, src: e }); } } } }
      if (e.state === 'idle') {
        const a = U.ang(e, p); e.face += U.clamp(U.adiff(e.face, a), -3 * dt, 3 * dt); if (d > 78) R.go(e, w, a, e.speed * .62, dt); if (e.t < .9) return;
        if (m.blocks >= 3) { m.blocks = 0; R.to(e, 'burst'); e.act = 'warn'; w.hazard({ shape: 'circle', x: e.x, y: e.y, r: 82, warn: .8, active: .14, dmg: e.atk, src: e, sfx: 'explode', shakeBy: 8 }); }
        else if (d < 112 && m.last !== 'bash') { m.last = 'bash'; R.to(e, 'bash'); m.a = a; e.face = a; e.act = 'warn'; w.hazard({ shape: 'line', kind: 'bash', x: e.x, y: e.y, x2: e.x + Math.cos(a) * 112, y2: e.y + Math.sin(a) * 112, w: 40, warn: .55, active: .16, dmg: e.atk - 2, src: e, sfx: 'boss_slam', shakeBy: 5, onActive: () => { e.act = 'attack'; } }); }
        else { m.last = 'laser'; R.to(e, 'laser'); e.act = 'warn'; w.sfx('charge'); w.hazard({ shape: 'line', kind: 'laser', x: e.x, y: e.y, x2: p.x, y2: p.y, w: 18, warn: 1.05, active: .14, dmg: e.atk, src: e, sfx: 'laser', shakeBy: 6, silent: true, follow: h => { if (h.warn > .3) m.a = U.ang(e, p); e.face = m.a; h.x = e.x; h.y = e.y; h.x2 = e.x + Math.cos(m.a) * 700; h.y2 = e.y + Math.sin(m.a) * 700; }, onActive: () => { e.act = 'attack'; } }); }
      } else if (e.state === 'bash') { if (e.t > .55 && e.t < .75) R.go(e, w, m.a, 420, dt); if (e.t > 1.25) { R.to(e, 'idle'); e.act = null; } }
      else if (e.state === 'laser') { if (e.t > 1.7) { R.to(e, 'idle'); e.act = null; } } else if (e.state === 'burst') { if (e.t > 1.4) { R.to(e, 'idle'); e.act = null; m.heat = Math.max(0, m.heat - 1); } } else if (e.t > .8) R.to(e, 'idle');
    },
    onParry(e, w) { if (e.state === 'laser') { e.stun = 0; w.fx('parry', e.x, e.y - 40); w.bubble(e, '눈이…!', 1.2); w.expose(e, 3); } else { R.to(e, 'rest'); e.act = null; } },
    onHit(e, w, h) { const m = e.mem; if (e.exposed > 0) return { still: true }; if (Math.abs(U.adiff(e.face, h.ang + PI)) < 1.35) { m.heat = Math.min(4, m.heat + 1); m.blocks++; w.sfx('shield'); if (m.heat === 3 && !w.flag('ev_s3_hot')) { w.set('ev_s3_hot'); w.toast('방패가 달아올랐다. 갈고리(L)로 벗길 수 있겠다.'); w.bubble(e, '참는 건 자신 있다.', 1.6); } return { block: true }; } return { still: true, dmg: Math.max(1, h.dmg - 2) }; },
    onHook(e, w) { const m = e.mem; if (e.exposed > 0) return; if (m.heat >= 3) { m.heat = 0; w.bubble(e, '방패가!', 1); w.expose(e, 3); } else w.bubble(e, '식은 방패는 놓지 않는다.', 1.2); },
    onFix(e, w) { const m = e.mem; m.fix++; m.heat = 0; m.blocks = 0; if (m.fix >= 3) return false; if (m.fix === 1) { w.toast('한쪽 열판을 닫았다. 아직 붉은 눈이 이쪽을 본다.'); R.to(e, 'rest'); } else { w.hazards = []; w.run(function* () { w.look(e.x, e.y - 10, 1.4); yield .5; e.dir = 1; e.face = -PI / 2; yield say('s3_jener_kneel'); m.kneel = true; w.expose(e, 90); }); } return true; },
    onRecover(e) { R.to(e, 'rest'); }, friend(e, w, dt) { if (w.near(e, 90)) R.face(e, w, 4, dt); },
  });
  X.s3_jener_intro = function* (w) { const e = w.robots('jener')[0]; if (!e || e.aggro || e.repaired || e.broken) return; w.look(e.x, e.y + 30, 1.2); w.sfx('stomp'); yield .6; if (!w.flag('ev_s3_jener')) { w.set('ev_s3_jener'); yield say('s3_jener_intro'); if (w.flag('s3_read_telegram')) { const pick = yield* RW.S2.ask(w, '아론', '주머니 안에서 접힌 종이가 만져졌다.', ['전문을 건넨다', '그대로 둔다']); if (!pick) yield say('s3_jener_telegram'); } } e.aggro = true; e.t = 0; w.toast('레이저를 맞기 직전에 K. 또는 달아오른 방패를 L로 벗긴다.'); };
  const over = function* (w) { w.set('s3_jener_over'); w.autosave = true; yield .8; w.sfx('boss_rumble'); w.kick(7); yield { say: [{ who: '', text: '바닥이 뜨겁다. 서쪽 소각로가 저 혼자 울린다.' }] }; };
  X['fixed:jener'] = function* (w, e) {
    const p = w.player;
    if (e) {
      const spots = [[-56, 12], [56, 12], [0, 60]];
      const spot = spots.find(([dx, dy]) => !w.blocked(e.x + dx, e.y + dy, p.hw, p.hh, true));
      if (spot && U.dist(e, p) > 128) {
        const [dx, dy] = spot;
        yield* w.walk(p, e.x + dx, e.y + dy, 175, 3);
      }
      e.dir = 0;
      p.dir = U.dir4(e.x - p.x, e.y - p.y);
      w.look((p.x + e.x) / 2, (p.y + e.y) / 2 - 26, 1.15);
      yield .55;
    }
    if (mates(w) && !w.flag('ev_s3_refuse')) {
      w.set('ev_s3_refuse');
      yield say('s3_jener_refuse');
    }
    yield say('s3_jener_end');
    w.camTo = null;
    yield* over(w);
  }; X['broke:jener'] = function* (w) { yield say('s3_jener_broke'); yield* over(w); };

  // ---- 거인기: 붉게 단 관절만 물러진다 ----
  const J = [['어깨', -58, 30], ['왼무릎', -26, 40], ['오른무릎', 26, 40], ['가슴', 0, 34]];
  R.define('jener_titan', {
    shape: { rad: 60, hw: 74, hh: 20, mass: 999 }, ghost: true, init(e, w) { e.mem = { n: 0, hot: -1, j: J.map(() => Math.round(e.maxHp / 5)) }; e.block = { x: e.x - 74, y: e.y - 26, w: 148, h: 40, owner: e }; w.addBlock(e.block); },
    start(e, w) { e.aggro = true; R.to(e, 'idle'); J.forEach(([name, x, y], i) => w.add({ kind: 'titan_joint', x: e.x + x, y: e.y + y, i, boss: e, name })); },
    update(e, w, dt) {
      const m = e.mem, p = w.player; if (!e.aggro) return; e.dir = 0; if (m.hotT > 0) { m.hotT -= dt; if (m.hotT <= 0) m.hot = -1; }
      if (e.state === 'idle') { if (e.t < 1) return; const alive = J.map((_, i) => i).filter(i => m.j[i] > 0), i = alive[m.n++ % alive.length]; m.i = i; e.act = 'warn';
        if (i === 0) { R.to(e, 'arm'); const y = U.clamp(p.y, e.y + 60, e.y + 220), x = U.clamp(p.x, e.x - 120, e.x + 120); w.hazard({ shape: 'line', kind: 'arm', x: x - 104, y, x2: x + 104, y2: y, w: 58, warn: .95, active: .16, dmg: e.atk, src: e, sfx: 'boss_slam', shakeBy: 11, onActive: () => { e.act = 'attack'; w.fx('dirt', x, y, { n: 20 }); } }); }
        else if (i < 3) { R.to(e, 'stomp'); const c = { x: e.x + J[i][1], y: e.y + 30 }; w.hazard({ shape: 'circle', x: c.x, y: c.y, r: 62, warn: .85, active: .12, dmg: e.atk, src: e, sfx: 'stomp', shakeBy: 12, onActive: () => { e.act = 'attack'; w.hazard({ shape: 'ring', x: c.x, y: c.y, r: 62, w: 12, warn: .02, active: 1.3, dmg: e.atk - 4, src: e, jumpable: true, silent: true, tick: (q, t) => { q.r += 190 * t; } }); } }); }
        else { R.to(e, 'beams'); const c = { x: e.x, y: e.y + 10 }; for (const s of [-1, 1]) { let a = PI / 2 + s * 1.15; w.hazard({ shape: 'line', kind: 'laser', x: c.x, y: c.y, x2: c.x + Math.cos(a) * 520, y2: c.y + Math.sin(a) * 520, w: 16, warn: 1.25, active: 2.6, dmg: e.atk, src: e, sfx: 'laser', silent: s > 0, tick: (h, t) => { a -= s * .72 * t; h.x2 = c.x + Math.cos(a) * 520; h.y2 = c.y + Math.sin(a) * 520; h.hit = false; } }); } }
      } else { const len = { arm: 1.2, stomp: 1.1, beams: 3.9 }[e.state] || .5; if (e.t > len && m.hotFor !== m.n) { m.hotFor = m.n; m.hot = m.i; m.hotT = m.i === 3 ? 2.9 : 2.2; e.act = null; w.sfx('charge'); w.toast(J[m.i][0] + ' 관절이 붉게 달았다.'); } if (e.t > len + 2.2) { R.to(e, 'idle'); e.act = null; } }
    },
    onHit() { return { block: true }; },
  });
  D('titan_joint', { init(e) { e.rad = 20; e.draw = (b, q) => { const m = q.boss.mem, on = m.hot === q.i, dead = m.j[q.i] <= 0; b.beginPath(); b.arc(q.x, q.y - 26, on ? 12 + Math.sin(m.hotT * 20) * 2 : 8, 0, 6.3); b.fillStyle = dead ? '#1a1a1e' : on ? 'rgba(255,90,40,.85)' : 'rgba(60,64,72,.8)'; b.fill(); b.strokeStyle = '#1d1020'; b.lineWidth = 2; b.stroke(); }; }, hit(e, w, h) { const m = e.boss.mem; if (m.j[e.i] <= 0) return; if (m.hot !== e.i) { w.sfx('clang'); w.fx('spark', e.x, e.y - 20, { n: 4 }); return; } const d = Math.max(1, h.dmg - (e.boss.def || 0)); m.j[e.i] -= d; w.pop(d, e.x, e.y - 40, '#ffe9a8'); w.sfx('hit'); w.fx('spark', e.x, e.y - 24, { n: 9 }); w.stop(.06); w.kick(3); if (m.j[e.i] <= 0) { m.hot = -1; m.hotT = 0; w.sfx('robot_break'); w.kick(10); w.fx('explode', e.x, e.y - 24); w.toast(`${e.name}, 멈췄다. ${m.j.filter(q => q <= 0).length}/4`); if (m.j.every(q => q <= 0)) { e.boss.aggro = false; w.hazards = []; w.run('s3_titan_end', e.boss); } } } });
  Z.portStart = w => { if (w.flag('hostile') && !w.flag('titan_done')) w.spawn('jener_titan', 20 * T, 8.6 * T); if (w.flag('repaired_jener')) w.add({ kind: 'npc', sprite: 'jener', name: 'jener', x: 23 * T, y: 15 * T, talk: 'jener_again' }); };
  X.s3_port_enter = function* (w) { const e = w.robots('jener_titan')[0]; if (!e || e.aggro) return; const p = w.player; yield* w.walk(p, 20 * T, 15.4 * T, 150, 4); p.dir = 1; p.aim = -PI / 2; w.look(e.x, e.y + 40, 1); w.kick(12); w.sfx('boss_rumble'); yield 1; yield say('s3_titan_intro'); R.get('jener_titan').start(e, w); };
  X.s3_port_retry = function* (w) { const e = w.robots('jener_titan')[0]; if (!e) return; w.player.x = 20 * T; w.player.y = 15.4 * T; yield .3; R.get('jener_titan').start(e, w); };
  X.s3_titan_end = function* (w, e) { for (let i = 0; i < 6; i++) { w.kick(9); w.sfx('rubble'); w.fx('explode', e.x + (w.rng() - .5) * 120, e.y - w.rng() * 80); yield .22; } yield say('s3_titan_end'); w.set('titan_done'); for (const q of w.ents) if (q.kind === 'titan_joint') q.gone = true; w.delBlock(e.block); e.gone = true; const p = w.player, gr = w.add({ kind: 'npc', sprite: 'greedy_fire_s', name: 'greedy_kid', x: p.x + 90, y: p.y + 6, dir: 2 }); w.look(p.x + 44, p.y, 1.5); yield .8; yield say('s3_hand'); w.G.hp = w.G.maxHp;
    if (w.flag('greedy_hand_taken')) { w.set('hostile', false); w.set('s3_fire_over'); w.fx('heal', p.x, p.y - 20); w.sfx('heal'); yield* w.walk(gr, gr.x + 200, gr.y - 30, 120, 3); gr.gone = true; w.toast('부두의 배로 간다.'); w.autosave = true; } else { w.fx('explode', gr.x, gr.y); yield .6; w.travel('s3_incin', 'fight'); } };
})(globalThis);
