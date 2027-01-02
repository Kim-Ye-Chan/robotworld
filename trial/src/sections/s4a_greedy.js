// 공기 그리디: 보이지 않는다. 굴뚝 연기에 스치면 윤곽이 드러나고, 플라인의 바람이 옆구리를 뜯으면 캡슐이 나온다. 세 번
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, R = RW.Robots, S = RW.S4 = RW.S4 || {}, X = RW.Scripts, ST = RW.State, T = 32;
  const Z = { x0: 45 * T, x1: 80 * T, y0: 7 * T, y1: 18.6 * T }, fly = w => w.robots('flyin').find(e => e.repaired), boss = w => w.robots('greedy_air')[0];
  S.greedyStart = w => { const f = w.G.flags; if (!f.greedy_air_done && w.player.y < 21 * T) w.entry = { map: w.map.id, spawn: { x: 74 * T, y: 14 * T, dir: 2 } }; };
  X.s4_air_enter = function* (w) {
    const e = boss(w), p = w.player, f = fly(w), first = !w.flag('ev_s4_air'); if (!e) return; w.temp.boss = true; w.temp.hint = null; w.entry = { map: w.map.id, spawn: { x: 74 * T, y: 14 * T, dir: 2 } }; w.look(p.x - 60, p.y - 20, 1); w.sfx('boss_rumble'); e.hidden = false; e.x = p.x - 150; e.y = p.y; if (f) { w.temp.flyinCtl = true; f.x = p.x + 60; f.y = p.y - 30; }
    yield .6; if (first) { w.set('ev_s4_air'); yield { say: 's4_air_intro' }; w.toast('굴뚝 연기 기둥 사이로 꾀어내면 윤곽이 보인다.'); } if (ST.count(w.G, 'crossbow')) w.G.tool = 'crossbow'; w.emit({ music: 'boss_greedy' }); e.aggro = true; R.to(e, 'drift');
  };
  R.define('greedy_air', {
    shape: { rad: 30, hw: 20, hh: 12, mass: 999 }, ghost: true, init(e) { e.hidden = true; e.sprite = 'greedy_air_unseen'; e.z = 10; e.mem = { n: 0, hits: 0, smoke: 0, cd: 0, open: 0, gust: 0 }; },
    update(e, w, dt) {
      const m = e.mem, p = w.player, f = fly(w); if (!w.temp.boss || w.temp.grab) return; e.z = 10 + Math.sin(w.time * 2) * 3; m.cd = Math.max(0, m.cd - dt);
      e.sprite = m.smoke > 0 || m.open > 0 ? 'greedy_air_smoke' : 'greedy_air_unseen'; if (m.smoke <= 0 && w.frame % 6 === 0) { const a = w.rng() * 6.28; w.fx('dust', e.x + Math.cos(a) * 36, e.y - 20 + Math.sin(a) * 24, { n: 2 }); } // 구름 부스러기가 밀려나는 모양
      if (m.open > 0) { m.open -= dt; e.act = 'exposed'; if (m.open <= 0) { m.smoke = 0; m.cd = 2; e.act = null; R.to(e, 'drift'); } return; }
      if (m.smoke <= 0 && m.cd <= 0 && w.ents.some(q => q.kind === 's4_smoke' && U.dist(q, e) < (e.state === 'inhale' ? 120 : 62))) { m.smoke = f ? 6.5 : 0; w.sfx('expose'); w.fx('rockhit', e.x, e.y - 30, { n: 14 }); if (!f) { this.tear(e, w, 3); return; } if (!w.flag('ev_air_smoke')) { w.set('ev_air_smoke'); w.toast('보인다! 플라인을 등지고 서면 바람이 그리로 간다.'); } }
      if (m.smoke > 0) { m.smoke -= dt; if (f) { const d = Math.abs(U.adiff(U.ang(f, p), U.ang(p, e))); m.gust = d < .75 && U.dist(p, e) < 330 ? m.gust + dt : 0; if (m.gust > .3) { m.gust = 0; w.sfx('wind'); w.kick(5); w.bubble(f, '날려 버려!', 1.2); for (let i = 0; i < 10; i++) w.fx('suck', f.x, f.y - 20 + i * 3, { tx: e.x, ty: e.y - 40 + i * 6 }); this.tear(e, w, 3.4); return; } } if (m.smoke <= 0) m.cd = 1.5; }
      if (e.state === 'drift') { e.act = null; const a = Math.atan2(p.y - e.y, p.x - e.x), d = U.dist(e, p); if (d > 74) { e.x = U.clamp(e.x + Math.cos(a) * 92 * dt, Z.x0, Z.x1); e.y = U.clamp(e.y + Math.sin(a) * 92 * dt, Z.y0, Z.y1); } e.face = a; e.dir = U.dir4(Math.cos(a), Math.sin(a)); if (e.t > 1.7) { m.n++; [this.shot, this.grab, this.inhale][m.n % 3].call(this, e, w); } }
      else if (e.state === 'inhale') { if (e.t > .8) { e.act = 'attack'; const a = U.ang(p, e); S.push(w, Math.cos(a) * 78, Math.sin(a) * 62, dt); if (w.frame % 4 === 0) { const q = w.rng() * 6.28; w.fx('suck', e.x + Math.cos(q) * 200, e.y + Math.sin(q) * 130, { tx: e.x, ty: e.y - 20 }); } w.touch(e, e.atk, 24); } if (e.t > 3.8) R.to(e, 'drift'); }
      else if (e.t > e.mem.wait) R.to(e, 'drift');
    },
    tear(e, w, sec) { w.dropHazards(e); const m = e.mem; m.open = w.acid ? sec * 1.2 : sec; m.smoke = 0; e.act = 'exposed'; R.to(e, 'open'); w.sfx('capsule'); w.fx('expose', e.x, e.y - 40); if (!w.flag('ev_air_open')) { w.set('ev_air_open'); w.toast('캡슐이 나왔다! L · 석궁, 가까우면 J.', 'crossbow'); } },
    shot(e, w) { const p = w.player, a = U.ang(e, p); R.to(e, 'shot'); e.mem.wait = 1.1; e.act = 'warn'; w.hazard({ shape: 'line', x: e.x, y: e.y, x2: e.x + Math.cos(a) * 460, y2: e.y + Math.sin(a) * 460, w: 36, warn: .68, active: .14, dmg: e.atk, src: e, sfx: 'boss_throw', shakeBy: 4, onActive: () => { e.act = 'attack'; } }); },
    grab(e, w) { const p = w.player; R.to(e, 'grab'); e.mem.wait = 1.4; e.act = 'warn'; w.hazard({ shape: 'circle', kind: 'hand', x: p.x, y: p.y, r: 46, warn: .92, active: .08, dmg: 0, src: e, sfx: 'boss_slam', shakeBy: 5, follow: h => { if (h.warn > .4) { h.x = p.x; h.y = p.y; } }, onActive: h => { e.act = 'attack'; if (w.inHazard(h, p, 0) && p.inv <= 0 && !p.fall) { if (p.guard && p.guardT < .3) { w.sfx('parry'); w.fx('parry', p.x, p.y - 18); } else S.grabbed(w, e); } } }); },
    inhale(e, w) { R.to(e, 'inhale'); e.act = 'warn'; w.sfx('boss_pull'); void w; },
    onHit(e, w) { const m = e.mem; if (!(m.open > 0)) { if (w.temp.boss) w.fx('dust', e.x, e.y - 30, { n: 4 }); return { ignore: true }; } S.coreHit(w, e); return { ignore: true }; },
  });
  S.coreHit = (w, e) => {
    const m = e.mem; m.open = 0; m.smoke = 0; m.cd = 3; m.hits++; e.hp = Math.max(1, Math.round(e.maxHp * (1 - m.hits / 3))); e.flash = .25; e.act = null; w.sfx('crossbow_hit'); w.sfx('boss_hurt'); w.kick(10); w.stop(.16); w.fx('parry', e.x, e.y - 40); w.dropHazards(e); R.to(e, 'hurt'); m.wait = 1;
    if (m.hits === 2) w.run('s4_air_copy', e); if (m.hits >= 3) w.run('s4_air_end', e);
  };
  // 움켜쥐기: Space를 연타하면 빠져나온다. 못 빠져나오면 그가 기억을 한 장 넘긴다
  S.grabbed = (w, e) => { w.temp.grab = { t: 0, n: 0, e }; w.temp.speed = .0001; w.player.atk = null; w.player.guard = false; w.sfx('boss_pull'); if (!w.flag('ev_air_grab')) { w.set('ev_air_grab'); w.run(function* () { yield .2; yield { say: 's4_air_grab' }; }); } };
  S.greedyUpdate = (w, dt) => {
    const X0 = w.temp, q = X0.grab, p = w.player, f = fly(w); if (!X0.boss) return;
    if (f) { X0.orb = (X0.orb || 0) + dt * .9; const e = boss(w), want = e ? U.ang(e, p) : 0, o = X0.orb + (e && e.mem.smoke > 0 ? 0 : 0); void want; f.z = 30 + Math.sin(w.time * 3) * 4; S.toward(f, p.x + Math.cos(o) * 96, p.y + Math.sin(o) * 70, 190, dt); }
    if (!q) return; q.t += dt; p.z = 16; p.vz = 0; p.buf.space = 0; if (w.input.pressed.includes('space')) { q.n++; w.kick(2); w.sfx('creak', { vol: .5 }); } const k = Math.min(1, q.t / 3.2); X0.gauge = { label: '베끼는 중', k }; X0.hint = `Space 연타! ${'●'.repeat(Math.min(8, q.n)).padEnd(8, '○')}`;
    if (q.n >= 8 || q.t > 3.2) { const lost = q.n < 8; X0.grab = null; X0.speed = undefined; X0.hint = null; X0.gauge = null; p.z = .01; p.inv = 0; if (lost) w.hurtPlayer(q.e.atk, q.e, { unblockable: true }); else { p.inv = .8; w.sfx('jump'); w.fx('parry', p.x, p.y - 20); } if (q.e.state !== 'hurt') R.to(q.e, 'drift'); }
  };
  X.s4_air_copy = function* (w, e) { const p = w.player; w.temp.grab = null; w.temp.speed = undefined; w.temp.hint = null; yield .5; w.sfx('boss_pull'); e.x = p.x + 40; e.y = p.y - 6; e.act = 'attack'; w.look(p.x, p.y - 20, 1.7); let t = 0; yield () => { t += RW.DT; p.z = Math.min(20, t * 40); w.fade = Math.min(.7, t * .6); return t > 1.2; }; yield { say: 's4_air_copy' }; w.fade = 0; p.z = 0; e.act = null; e.mem.cd = 1.5; R.to(e, 'drift'); };
  X.s4_air_end = function* (w, e) {
    w.temp.boss = false; w.temp.grab = null; w.temp.speed = undefined; w.temp.hint = null; w.hazards = []; w.emit({ music: null }); w.look(e.x, e.y - 30, 1.35); e.sprite = 'greedy_air_smoke'; e.act = 'exposed'; for (let i = 0; i < 6; i++) { w.sfx('wind'); w.fx('dust', e.x + (w.rng() - .5) * 90, e.y - w.rng() * 80, { n: 8 }); yield .2; } e.hidden = true; const c = w.add({ kind: 'capsule', x: e.x, y: e.y, z: 34 }); w.sfx('capsule'); yield .6; yield { say: 's4_air_end' }; w.set('greedy_air_done'); let t = 0; yield () => { t += RW.DT; c.z += 60 * RW.DT; c.x -= 50 * RW.DT; return t > 1.6; }; c.gone = true; w.temp.flyinCtl = false; const p = w.player; w.reload();
    w.drop('bit', p.x + 20, p.y, RW.ROBOTS.greedy_air.bits); for (const i of RW.ROBOTS.greedy_air.drops) w.drop(i, p.x - 10, p.y + 6); w.camTo = null; w.toast('바람벽이 풀렸다. 서쪽으로 다리가 이어진다.'); w.emit({ music: 'midair' }); w.autosave = true;
  };
})(globalThis);
