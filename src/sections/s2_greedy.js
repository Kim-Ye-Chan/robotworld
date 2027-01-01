// 물 그리디: 채우기 → 되마시기(흡수장치 줄다리기) → 천장까지 찬 물속의 소용돌이
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, R = RW.Robots, X = RW.Scripts, S = RW.State;
  const ROOM = { x0: 3.8 * 32, x1: 26.2 * 32, y0: 4 * 32, y1: 18.2 * 32, cx: 15 * 32, cy: 11 * 32 };
  const inR = q => ({ x: U.clamp(q.x, ROOM.x0, ROOM.x1), y: U.clamp(q.y, ROOM.y0, ROOM.y1) });
  const pools = w => w.ents.filter(e => e.kind === 's2_puddle' && !e.gone);

  R.define('greedy_water', {
    shape: { rad: 34, hw: 26, hh: 14, mass: 999 }, ghost: true,
    init(e) { Object.assign(e.mem, { stage: 0, n: 0, hits: 0, win: 0, tug: 0, made: 0 }); e.size = 0; e.hidden = true; },
    sprite(e) { return ['greedy_water_s', 'greedy_water_m', 'greedy_water'][e.size]; },
    // 캡슐이 바닥에 닿았을 때만 먹힌다. 석궁은 세 대 몫
    onHit(e, w, h) {
      const m = e.mem; if (!e.open) { w.sfx('hit_soft'); w.fx('splash', e.x, e.y - 20); return { ignore: true }; }
      const inner = m.stage === 3 && !h.arrow && U.dist(e, w.player) > 60; if (inner) return { ignore: true };
      m.hits += h.arrow ? 3 : 1; e.flash = .15; w.sfx('boss_hurt'); w.kick(5); w.stop(.07); w.fx('spark', e.x, e.y - 18, { n: 10 }); if (m.hits >= 3) this.success(e, w); return { dmg: 0, still: true };
    },
    success(e, w) {
      const m = e.mem; m.win++; m.hits = 0; e.open = false; e.act = null; w.dropHazards(e); e.hp = Math.max(1, Math.round(e.maxHp * (1 - m.win / 3))); w.kick(9); w.sfx('robot_break'); R.to(e, 'hurt');
      const self = this; if (m.win === 1) { m.stage = 2; w.run(function* () { yield .4; yield { say: 's2_greedy_pull' }; w.toast('그리디가 마실 때 L을 누른 채 맞당긴다.', 'pump'); }); } else if (m.win === 2) { m.stage = 3; w.run(function* () { yield .3; self.flood(e, w); w.kick(12); w.sfx('water_flow'); yield .8; yield { say: 's2_greedy_flood' }; w.toast('소용돌이 가운데로 헤엄쳐 들어가 석궁(L)이나 J로 친다. R로 도구를 바꾼다.', 'crossbow'); }); } else X.s2_greedy_win && w.run('s2_greedy_win', e);
    },
    flood(e, w) { w.temp.flood = true; for (const q of pools(w)) q.gone = true; e.x = ROOM.cx; e.y = ROOM.cy; e.size = 0; e.sprite0 = 'capsule'; R.to(e, 'whirl'); w.emit({ music: 'greedy_final' }); },
    update(e, w, dt) {
      const m = e.mem, p = w.player; if (!m.stage) return; e.dir = 0; const n = pools(w).length; if (m.stage < 3) { e.size = e.open ? 0 : n > 4 ? 2 : n > 2 ? 1 : 0; } e.sprite = this.sprite(e); const quick = m.stage < 3 ? 1 + Math.max(0, n - 3) * .09 : 1;
      if (m.stage < 3 && !e.open && e.state !== 'drink' && U.dist(e, p) < 46) w.move(p, 0, (p.y >= e.y ? 90 : -90) * dt, { pits: true });
      if (e.state === 'idle') {
        R.go(e, w, U.ang(e, p), U.dist(e, p) > 110 ? 46 * quick : 0, dt);
        if (m.stage === 1 && m.made >= 5 && n <= 2 || m.stage === 1 && m.open) { m.open = false; R.to(e, 'open'); e.open = true; e.act = 'exposed'; w.sfx('expose'); w.fx('expose', e.x, e.y - 20); return; }
        if (e.t > 1.25 / quick) { m.n++; if (m.stage === 2 && m.n % 2 === 0) { R.to(e, 'drink'); m.tug = 0; e.act = 'attack'; w.sfx('boss_rumble'); } else if (m.n % 3 === 0 && n > 0) this.wave(e, w); else this.fist(e, w); } }
      else if (e.state === 'fist') { if (e.t > 1.05) { R.to(e, 'idle'); e.act = null; } }
      else if (e.state === 'wave') { if (e.t > 1.5) { R.to(e, 'idle'); e.act = null; } }
      else if (e.state === 'open') { if (e.t > 3.6) { e.open = false; e.act = null; m.hits = 0; m.made = 0; for (let i = 0; i < 3; i++) this.pool(w, { x: e.x + (i - 1) * 70, y: e.y + 60 + (i % 2) * 24 }, e); R.to(e, 'idle'); } }
      else if (e.state === 'drink') this.drink(e, w, dt);
      else if (e.state === 'hurt') { if (e.t > 1) R.to(e, m.stage === 3 ? 'whirl' : 'idle'); }
      else if (e.state === 'whirl') this.whirl(e, w, dt);
    },
    pool(w, q, e) { if (pools(w).length >= 7) return; q = inR(q); w.add({ kind: 's2_puddle', x: q.x, y: q.y }); if (e) e.mem.made++; w.fx('splash', q.x, q.y); },
    fist(e, w) { const m = e.mem, q = inR(w.player); void m; R.to(e, 'fist'); e.act = 'warn'; w.hazard({ shape: 'circle', kind: 'waterfist', x: q.x, y: q.y, r: 48, warn: .75, active: .12, dmg: e.atk, src: e, sfx: 'boss_slam', shakeBy: 8, onActive: h => { e.act = 'attack'; for (let i = 0; i < 6; i++) w.fx('splash', h.x + (w.rng() - .5) * 70, h.y + (w.rng() - .5) * 50); this.pool(w, h, e); } }); },
    wave(e, w) { R.to(e, 'wave'); e.act = 'warn'; const y = U.clamp(w.player.y, ROOM.y0 + 20, ROOM.y1 - 20); w.hazard({ shape: 'line', kind: 'wave', x: 3 * 32, y, x2: 27 * 32, y2: y, w: 44, warn: .85, active: .3, dmg: e.atk - 1, src: e, sfx: 'water_flow', shakeBy: 6, jumpable: true, onActive: () => { e.act = 'attack'; for (let x = 4; x < 27; x += 2) w.fx('splash', x * 32, y); } }); },
    drink(e, w, dt) { // 3초 동안 빨아들인다. 같은 때 흡수장치로 맞당기면 물띠가 이쪽으로 온다
      const m = e.mem, p = w.player, a = U.ang(p, e), d = U.dist(e, p), slow = w.slowT > 0 ? .4 : 1, on = w.temp.pumping && Math.abs(U.adiff(p.aim, a)) < .8, help = w.flag('repaired_log');
      if (d > 30) w.move(p, Math.cos(a) * 64 * slow * (on ? .35 : 1) * dt, Math.sin(a) * 64 * slow * (on ? .35 : 1) * dt, { pits: true }); if (Math.floor(e.t * 10) !== Math.floor((e.t - dt) * 10)) { const q = w.rng() * 6.28; w.fx('suck', e.x + Math.cos(q) * 170, e.y + Math.sin(q) * 100, { tx: e.x, ty: e.y - 30 }); }
      m.tug = Math.max(0, m.tug + (on ? dt * (help ? 2 : 1) : -dt * .35)); w.temp.hint = `L을 누른 채 맞당기기 ${Math.min(100, Math.round(m.tug / 2.4 * 100))}%`; e.tug = m.tug / 2.4;
      if (m.tug >= 2.4) { w.temp.hint = null; for (const q of w.ents) if (q.kind === 's2_pump') { q.gone = true; } w.temp.pumping = false; p.tank = null; this.success(e, w); return; }
      if (d < 44 && e.t > .5) { w.hurtPlayer(e.atk - 1, e, { knock: 330 }); w.temp.hint = null; R.to(e, 'idle'); e.act = null; return; } if (e.t > 4.2) { w.temp.hint = null; R.to(e, 'idle'); e.act = null; }
    },
    whirl(e, w, dt) { // 가운데는 고요하다. 바깥은 돌고, 물기둥이 솟는다
      const m = e.mem, p = w.player, d = U.dist(e, p), a = U.ang(e, p); e.open = true; e.act = 'exposed'; if (d > 74) { const k = 78 * Math.min(1, d / 200); w.move(p, (-Math.sin(a) * k + Math.cos(a) * 26) * dt, (Math.cos(a) * k + Math.sin(a) * 26) * dt, { pits: true }); }
      m.j = (m.j || 1.6) - dt; if (m.j <= 0) { m.j = 1.9; const q = inR({ x: p.x + (w.rng() - .5) * 60, y: p.y + (w.rng() - .5) * 60 }); w.hazard({ shape: 'circle', kind: 'spout', x: q.x, y: q.y, r: 36, warn: .85, active: .14, dmg: e.atk - 1, src: e, sfx: 'erupt', shakeBy: 4, onActive: h => w.fx('splash', h.x, h.y) }); } },
  });
  // 물띠와 소용돌이, 캡슐 그림
  const init0 = R.get('greedy_water').init;
  R.get('greedy_water').init = function (e, w) { init0.call(this, e, w); e.floorDraw = (b, q, w2) => { if (q.state === 'whirl') { b.strokeStyle = 'rgba(190,235,255,.45)'; b.lineWidth = 3; for (let i = 0; i < 9; i++) { const r = 60 + i * 26, a = w2.time * (2.6 - i * .15) + i; b.beginPath(); b.ellipse(q.x, q.y, r, r * .8, 0, a, a + 4); b.stroke(); } } if (q.state === 'drink') { const p = w2.player, k = U.clamp(q.tug || 0, 0, 1), x = U.lerp(p.x, q.x, .5 - k * .4), y = U.lerp(p.y, q.y, .5 - k * .4); b.lineWidth = 9; b.strokeStyle = 'rgba(90,170,235,.75)'; b.beginPath(); b.moveTo(p.x, p.y - 12); b.lineTo(q.x, q.y - 20); b.stroke(); b.fillStyle = '#fff'; b.fillRect(Math.round(x) - 4, Math.round(y) - 20, 8, 8); } }; };

  const begin = (w, e) => { e.aggro = true; e.hidden = false; e.sinkUnder = 0; w.temp.pierLight = w.flag("ev_log_dive"); e.mem.stage = 1; e.mem.made = 0; for (const [x, y] of [[9, 9], [21, 9], [15, 15]]) R.get('greedy_water').pool(w, { x: x * 32, y: y * 32 }, e); R.to(e, 'idle'); };
  X.s2_greedy_begin = function* (w) { const e = w.robots('greedy_water')[0]; if (e) begin(w, e); };
  X.s2_pier_retry = function* (w) { const e = w.robots('greedy_water')[0]; w.temp.flood = false; if (e) begin(w, e); };
  X.s2_greedy_win = function* (w, e) {
    e.aggro = false; e.mem.stage = 0; w.hazards = []; w.look(e.x, e.y - 10, 1.3); for (let i = 0; i < 7; i++) { w.sfx('water_flow', { vol: .6 }); w.fx('splash', e.x + (w.rng() - .5) * 200, e.y + (w.rng() - .5) * 120); w.kick(5); yield .16; } w.temp.flood = false; w.player.z = 0; w.player.fl = null; w.emit({ music: 'sea' });
    for (const q of pools(w)) q.gone = true;
    w.temp.pierLight = false;
    e.gone = true;
    const core = w.add({ kind: 's2_deco', art: 'capsule_sea', x: e.x, y: e.y, z: 12 });
    yield { say: 's2_greedy_end' };
    w.set('broke_greedy_water', false);
    w.sfx('capsule');
    let flight = 0;
    yield () => { flight += RW.DT; core.x += 135 * RW.DT; core.z += 98 * RW.DT; return flight >= 1.15; };
    core.gone = true;
    yield* X.s2_log_surface(w, e);
    yield { say: 's2_greedy_after' }; if (w.flag('ev_log_dive')) yield { say: 's2_log_board' };
    w.camTo = null;
    const d = RW.ROBOTS.greedy_water; w.set('greedy_water_done'); w.G.hp = w.G.maxHp; w.reload(); w.drop('bit', e.x, e.y, d.bits || 60); for (const id of d.drops || []) if (RW.ITEMS[id]) w.drop(id, e.x + 20, e.y + 16); w.autosave = true;
  };
  void S;
})(globalThis);
