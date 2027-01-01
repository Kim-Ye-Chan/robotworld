// 불 그리디: 때려서는 꺼지지 않는다. 먹을 것을 치우면 줄어들고, 그때 캡슐이 드러난다
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, R = RW.Robots, X = RW.Scripts, Z = RW.S3, T = 32, say = id => ({ say: id });
  RW.Things.define('ash_trace', { init(e) { e.draw = (b, q) => {
    const x = Math.round(q.x), y = Math.round(q.y), i = q.trace;
    if (i === 2) {
      b.fillStyle = '#2f2530'; b.fillRect(x - 18, y - 28, 35, 26);
      b.fillStyle = '#795746'; b.fillRect(x - 17, y - 28, 33, 15);
      b.fillStyle = '#281d24'; b.fillRect(x - 15, y - 21, 28, 14);
      b.fillStyle = '#987254'; b.fillRect(x - 18, y - 8, 35, 5);
      b.fillRect(x - 16, y - 32, 31, 3);
      b.fillStyle = '#432e30';
      for (let n = -11; n < 10; n += 5) b.fillRect(x + n, y - 19, 1, 6 - (n % 3));
      b.fillStyle = '#ae947d'; b.fillRect(x + 4, y - 7, 9, 2);
    } else if (i === 1) {
      for (let n = 0; n < 3; n++) {
        const xx = x + n * 6 - 6, yy = y - 22 + n * 3;
        b.fillStyle = ['#3c3135', '#2e292f', '#201f2b'][n]; b.fillRect(xx - 2, yy + 4, 8, 6);
        [5, 7, 8, 5].forEach((h, k) => b.fillRect(xx - 3 + k * 2, yy + 5 - h, 1, h));
        b.fillRect(xx + 5, yy + 6, 3, 2);
      }
    } else {
      b.fillStyle = '#46383a'; b.fillRect(x - 11, y - 23, 25, 16);
      b.fillStyle = '#a08c73'; b.fillRect(x - 10, y - 22, 20, i === 3 ? 9 : 13);
      b.fillStyle = '#655548'; b.fillRect(x - 7, y - 19, 11, 1); b.fillRect(x - 6, y - 16, i === 4 ? 6 : 12, 1);
    }
  }; } });
  const SPOTS = [[7, 6], [19, 6], [12, 10], [8, 11], [18, 11], [14, 6]], Y0 = 4.6 * T, Y1 = 12.4 * T;
  const boxes = w => w.ents.filter(e => e.kind === 'ironbox' && e.fuel && !e.gone);
  // 연료동에서 잠근 관만큼 연료 상자가 줄어든다
  Z.waveSize = G => Math.max(1, 4 - (G.flags.valves_closed || 0));
  const wave = (w, k) => { const n = Z.waveSize(w.G); for (let i = 0; i < n; i++) { const [cx, cy] = SPOTS[(i + k * 2) % SPOTS.length], x = cx * T + 16, y = cy * T; if (boxes(w).some(e => Math.abs(e.x - x) < 20 && Math.abs(e.y - y) < 20)) continue; w.add({ kind: 'ironbox', fuel: true, x, y, art: 'fuel_box', onSink: q => { q.toast('상자 하나가 물에 가라앉았다.'); } }); w.sfx('stomp', { vol: .6 }); w.fx('dust', x, y, { n: 8 }); } };
  R.define('greedy_fire', {
    shape: { rad: 26, hw: 14, mass: 99 }, ghost: true, init(e) { e.mem = { size: 1, succ: 0, n: 0, atk: 1.6, hits: 0 }; },
    update(e, w, dt) {
      const m = e.mem, p = w.player; if (!e.aggro) return; e.scale = m.small ? .6 : 1 + m.size * .16; e.rad = m.small ? 14 : 22 + m.size * 4; m.atk -= dt; const bs = boxes(w); e.open = !!m.small;
      const step = (x, y, v) => { const a = Math.atan2(y - e.y, x - e.x), d = Math.hypot(x - e.x, y - e.y), s = Math.min(d, v * dt); e.x = U.clamp(e.x + Math.cos(a) * s, 3 * T, 23 * T); e.y = U.clamp(e.y + Math.sin(a) * s, Y0, Y1); e.face = a; return d; };
      if (!m.small && U.dist(e, p) < e.rad + 6 && p.z < 16) w.hurtPlayer(e.atk - 4, e);
      if (e.state === 'idle') { // 먹을 것을 찾아 옮겨 다닌다
        if (m.succ >= 2) { R.to(e, 'chase'); return; } if (!bs.length) { R.to(e, 'hungry'); m.need = 1 + m.size * 1.1; if (!w.flag('ev_s3_hungry')) { w.set('ev_s3_hungry'); w.run(function* () { yield say('s3_fire_hungry'); }); } return; }
        const b = bs.sort((q, r) => U.dist(q, e) - U.dist(r, e))[0], d = step(b.x, b.y - 14, 62 + m.succ * 14); if (d < 22) { R.to(e, 'eat'); m.b = b; w.bubble(e, '내 거.', 1); return; } if (m.atk <= 0) this.attack(e, w);
      } else if (e.state === 'eat') { if (!m.b || m.b.gone || U.dist(m.b, e) > 46) { R.to(e, 'idle'); return; } if (Math.floor(e.t * 8) % 2) w.fx('spark', m.b.x, m.b.y - 14, { n: 2 }); if (e.t > 3) { w.remove(m.b); m.size = Math.min(5, m.size + 1); w.sfx('fire'); w.fx('explode', e.x, e.y - 20); R.to(e, 'idle'); } }
      else if (e.state === 'cast') { if (e.t > m.cast) { R.to(e, 'idle'); e.act = null; } }
      else if (e.state === 'hungry') { m.size = Math.max(0, m.size - dt / 1.1); step(p.x, p.y, 30); if (e.t > m.need) this.shrink(e, w); }
      else if (e.state === 'chase') { // 가장 탈 만한 것, 두루마기 자락을 쫓는다. 물길 앞까지 끌고 가면 물이 덮친다
        if (!m.robe) { m.robe = true; w.run(function* () { yield say('s3_fire_robe'); w.toast('물길 앞까지 끌고 간다.'); }); return; } step(p.x, p.y, 84); if (e.y > 11.7 * T && p.y > 11.2 * T) { w.sfx('water_flow'); w.fx('splash', e.x, e.y); w.fx('splash', e.x - 30, e.y); w.kick(7); w.bubble(e, '물?!', 1); this.shrink(e, w); return; } if (m.atk <= 0 && U.dist(e, p) > 90) this.attack(e, w); }
      else if (e.state === 'small') { const a = U.ang(p, e); step(e.x + Math.cos(a) * 60, e.y + Math.sin(a) * 40, 40); if (e.t > 4.2) { m.small = false; m.hits = 0; m.size = 1; e.act = null; R.to(e, 'idle'); if (m.succ < 2) wave(w, ++m.n); } }
      else R.to(e, 'idle');
    },
    shrink(e, w) { const m = e.mem; m.small = true; m.hits = 0; m.size = 0; w.dropHazards(e); R.to(e, 'small'); e.act = 'exposed'; w.sfx('expose'); w.fx('expose', e.x, e.y - 20); w.toast('작아졌다. 캡슐을 친다.'); },
    attack(e, w) {
      const m = e.mem, p = w.player, a = U.ang(e, p); m.atk = 2.7 - m.succ * .3; m.k = (m.k || 0) + 1; e.act = 'warn'; R.to(e, 'cast'); m.cast = 1.2; const done = () => { e.act = 'attack'; };
      if (m.k % 3 === 0) { m.cast = 1.5; for (let i = 0; i < 5; i++) { const q = i * 1.26 + w.rng(), r = i ? 40 + w.rng() * 60 : 0; w.hazard({ shape: 'circle', kind: 'ember', x: U.clamp(p.x + Math.cos(q) * r, 3 * T, 23 * T), y: p.y + Math.sin(q) * r * .8, r: 24, warn: .95 + i * .06, active: .3, dmg: e.atk - 3, src: e, sfx: 'fire', silent: i > 0, onActive: done }); } }
      else if (m.k % 3 === 1) w.hazard({ shape: 'arc', kind: 'fire', x: e.x, y: e.y, r: 100 + m.size * 14, ang: a, arc: 1.3, warn: .65, active: .4, dmg: e.atk, src: e, sfx: 'fire', shakeBy: 4, onActive: done });
      else { m.cast = 1; w.hazard({ shape: 'line', kind: 'fire', x: e.x, y: e.y, x2: e.x + Math.cos(a) * 190, y2: e.y + Math.sin(a) * 190, w: 26, warn: .75, active: 2, dmg: e.atk - 4, src: e, sfx: 'fire', onActive: done }); }
    },
    onHit(e, w) { const m = e.mem; if (!m.small) { w.fx('spark', e.x, e.y - 20, { n: 8 }); return { block: true }; } m.hits++; if (m.hits >= 3) { m.small = false; m.hits = 0; m.succ++; m.size = 1; e.act = null; w.kick(10); w.stop(.16); w.sfx('boss_hurt'); w.fx('parry', e.x, e.y - 20); if (m.succ >= 3) { e.aggro = false; w.hazards = []; w.run('s3_fire_end_go', e); } else { R.to(e, 'idle'); e.x = 13 * T; e.y = 6 * T; w.toast(`${m.succ}/3`); if (m.succ < 2) wave(w, ++m.n); } } return { dmg: 0, still: true }; },
  });
  Z.fireStart = w => { if (!w.flag('s3_fire_over') && !(w.flag('hostile') && !w.flag('titan_done'))) { const e = w.spawn('greedy_fire', 13 * T, 6 * T); e.hidden = true; } };
  const begin = (w, e) => { e.hidden = false; e.aggro = true; R.to(e, 'idle'); wave(w, 0); };
  X.s3_incin_enter = function* (w) { const e = w.robots('greedy_fire')[0]; if (!e || e.aggro) return; const p = w.player; w.look(13 * T, 7 * T, 1.05);
    if (w.flag('repaired_jener')) {
      w.add({ kind: 's2_deco', sprite: 'jener', x: 16 * T, y: 9.4 * T, dir: 0 });
      w.add({ kind: 's2_deco', sprite: 'sentry', x: 17.1 * T, y: 10.4 * T, dir: 1 });
      w.add({ kind: 's2_deco', sprite: 'sentry', x: 18.1 * T, y: 10.5 * T, dir: 1 });
    }
    w.sfx('boss_rumble'); w.kick(8); yield* w.walk(p, 7 * T, 10 * T, 130, 3); w.fx('explode', e.x, e.y - 20); e.hidden = false; yield .7; yield say('s3_fire_intro'); w.camTo = null; begin(w, e); };
  X.s3_incin_retry = function* (w) { const e = w.robots('greedy_fire')[0]; if (!e) return; w.player.x = 7 * T; w.player.y = 10 * T; yield .4; begin(w, e); };
  X.s3_fire_end_go = function* (w, e) {
    w.look(e.x, e.y - 26, 1.15);
    w.sfx('water_flow');
    const sluice = w.map.props.find(p => p.name === 'sluice');
    if (sluice && RW.PROPS.sluice_open) { sluice.name = 'sluice_open'; sluice.d = RW.PROPS.sluice_open; }
    for (let i = 0; i < 5; i++) {
      w.fx('splash', e.x + (i - 2) * 24, e.y + 14, { n: 7 });
      w.fx('smoke', e.x + (i - 2) * 11, e.y - 37, { n: 6 });
      yield .17;
    }
    e.gone = true;
    const core = w.add({ kind: 's2_deco', art: 'capsule_sea', x: e.x, y: e.y + 6, z: 6 });
    yield say('s3_fire_end');
    w.set('greedy_fire_done'); w.set('s3_fire_over'); w.sfx('capsule');
    let flight = 0;
    yield () => { flight += RW.DT; core.y -= 78 * RW.DT; core.z += 112 * RW.DT; return flight > 1.1; };
    core.gone = true;
    w.camTo = null; if (w.flag('hostile')) { yield say('s3_hand_end'); w.set('greedy_hand_refused'); }
    for (const q of w.ents) if (q.kind === 'barrier' || (q.kind === 'ironbox' && q.fuel)) { q.gone = true; w.unblock(q); } w.drop('bit', e.x, e.y + 10, (RW.ROBOTS.greedy_fire || {}).bits || 150); w.drop('heat_plate', e.x + 10, e.y + 10); w.G.hp = w.G.maxHp; w.toast('동쪽 군항으로 나간다.');
  };
})(globalThis);
