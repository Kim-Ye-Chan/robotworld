// 감옥의 트래크. 연두색 선으로 감옥을 조종한다. 1 감방: 문과 쇠사슬 2 복도: 만난 로봇들의 기술과 그 드러내기 3 감옥 전체: 두 가지씩 겹친다
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, S = RW.State, R = RW.Robots, X = RW.Scripts, M = RW.Meta, H = RW.S7, T = 32;
  const ROOM = { 1: [16, 11, 8, 6], 2: [10, 10, 20, 8], 3: [2, 3, 36, 22] }, HP = { 1: 320, 2: 240, 3: 130 };
  const box = s => { const [x, y, w, h] = ROOM[s]; return { x0: x * T, y0: y * T, x1: (x + w) * T, y1: (y + h) * T }; };
  const inside = (s, q, k = 22) => { const b = box(s); return { x: U.clamp(q.x, b.x0 + k, b.x1 - k), y: U.clamp(q.y, b.y0 + k, b.y1 - k) }; };
  const MOVES = ['secon', 'construp', 'dicker', 'log', 'sentry', 'jener'];
  const link = (w, e, q, t) => w.add({ kind: 's7_link', x: e.x, y: e.y, of: e, to: q, life: t });

  H.prisonStart = w => { const s = Math.min(3, w.G.flags.s7_prison_stage || 1), e = w.robots('track_final')[0]; w.G.flags.s7_prison_stage = s; if (!e) return; e.mem.stage = s; e.hp = HP[s]; if (w.flag('s7_prison_seen')) { e.mem.on = true; } };

  R.define('track_final', {
    shape: { rad: 16, hw: 11, hh: 7, mass: 6 }, ghost: true, init(e) { e.mem = { on: false, stage: 1, n: 0, open: 0, wins: 0 }; e.useMana = 0; },
    onHit(e, w, h) {
      const m = e.mem; if (!m.on) return { ignore: true }; if (m.open > 0) return { still: true, dmg: S.atk(w.G) * 2 };
      if (m.move === 'construp' && e.state === 'spun' && Math.abs(U.adiff(e.face, h.ang + Math.PI)) > 1.7) { this.open(e, w); return { still: true, dmg: S.atk(w.G) * 2 }; } return { block: true };
    },
    open(e, w, sec = 1.8) { const m = e.mem; w.dropHazards(e); for (const q of w.ents) if (q.kind === 's7_link') q.gone = true; m.open = sec; m.wins++; e.act = 'exposed'; R.to(e, 'idle'); w.sfx('expose'); w.fx('expose', e.x, e.y - 30); },
    update(e, w, dt) {
      const m = e.mem, p = w.player, s = m.stage; if (!m.on) return; e.aggro = true;
      if (s < 3 && (e.hp <= HP[s + 1] || m.wins >= 5 && m.open <= .1)) { this.next(e, w); return; }
      if (m.open > 0) { m.open -= dt; e.act = 'exposed'; if (m.open <= 0) { e.act = null; R.to(e, 'idle'); } return; }
      if (e.state === 'idle') { // 가까우면 물러서고, 끝에 이르면 더 도망치지 않는다
        e.act = null; const stay = s === 3 && e.hp <= 96, a = R.face(e, w), d = U.dist(e, p); if (stay && !m.stay) { m.stay = true; w.run(function* () { yield { say: 's7_track_phase4' }; }); return; }
        if (!stay && d < 120) this.shift(e, w, a + Math.PI, 90 * dt); else if (d > 210) this.shift(e, w, a, 80 * dt); if (e.t > (s === 1 ? 1 : .9)) this.pick(e, w);
      } else this[s === 1 ? 'cell' : s === 2 ? 'learned' : 'both'](e, w, dt);
    },
    shift(e, w, a, d) { const q = inside(e.mem.stage, { x: e.x + Math.cos(a) * d, y: e.y + Math.sin(a) * d }); if (!w.blocked(q.x, q.y, e.hw, e.hh, true, e)) { e.x = q.x; e.y = q.y; } },
    pick(e, w) {
      const m = e.mem, s = m.stage; m.n++; m.did = false; m.done = 0; if (s === 1) { m.move = m.n % 3 === 0 ? 'chain' : 'door'; R.to(e, m.move); this[m.move](e, w); } else if (s === 2) { m.move = MOVES[(m.n - 1) % 6]; R.to(e, 'cast'); this['do_' + m.move](e, w); }
      else { m.move = 'both'; const a = ['wind', 'throw', 'portal'], i = m.n % 3; R.to(e, 'both'); this['go_' + a[i]](e, w); this['go_' + a[(i + 1) % 3]](e, w); }
      e.act = 'warn';
    },
    // ---- 1단계: 문이 아론 쪽으로 닫힌다. 그 길에 트래크가 서 있으면 제 선이 끊긴다 ----
    door(e, w) {
      const b = box(1), side = e.mem.n % 2 ? 'x0' : 'x1', p = w.player, from = { x: b[side], y: U.clamp(p.y, b.y0 + 30, b.y1 - 20) }, end = h => { const a = Math.atan2(p.y - h.y, p.x - h.x); h.x2 = h.x + Math.cos(a) * 270; h.y2 = h.y + Math.sin(a) * 270; }; link(w, e, from, .9); w.sfx('gate_open');
      const h = w.hazard({ shape: 'line', kind: 'door', x: from.x, y: from.y, x2: p.x, y2: p.y, w: 34, warn: .95, active: .16, dmg: e.atk, src: e, sfx: 'slam', shakeBy: 7, follow: q => { if (q.warn > .3) end(q); }, onActive: q => { if (U.segDist(e.x, e.y, q.x, q.y, q.x2, q.y2) < 30) { e.mem.cut = true; } } }); end(h);
    },
    chain(e, w) { const b = box(1), p = w.player; for (let i = 0; i < 2; i++) { const v = i ? { x: b.x0, y: p.y, x2: b.x1, y2: p.y } : { x: p.x, y: b.y0, x2: p.x, y2: b.y1 }; link(w, e, { x: v.x, y: v.y }, .8 + i * .5); w.hazard(Object.assign({ shape: 'line', kind: 'chain', w: 18, warn: .75 + i * .5, active: .2, dmg: e.atk - 4, src: e, sfx: 'clang', silent: i > 0 }, v)); } },
    cell(e, w) { const m = e.mem; if (m.cut) { m.cut = false; w.sfx('clang'); w.kick(6); this.open(e, w); return; } e.act = e.t < .95 ? 'warn' : 'attack'; if (e.t > 1.7) R.to(e, 'idle'); },
    // ---- 2단계: 배운 기술. 그 로봇을 고칠 때의 방법이 그대로 통한다 ----
    learned(e, w, dt) {
      const m = e.mem, p = w.player; if (this['on_' + m.move]) { this['on_' + m.move](e, w, dt); if (m.open > 0) return; } if (e.state === 'cast' && e.t > (m.move === 'sentry' ? 3 : m.move === 'dicker' ? 4 : 2.4)) R.to(e, 'idle'); void p;
    },
    do_secon(e, w) { const p = w.player, a = U.ang(e, p); e.face = a; e.mem.a = a; w.sfx('rev'); w.bubble(e, '세컨', .8); w.hazard({ shape: 'line', kind: 'dash', x: e.x, y: e.y, x2: e.x + Math.cos(a) * 330, y2: e.y + Math.sin(a) * 330, w: 30, warn: .8, active: .05, dmg: 0, src: e }); },
    on_secon(e, w, dt) { const m = e.mem, p = w.player; if (e.t < .8) return; e.act = 'attack'; e.moving = true; const x = e.x + Math.cos(m.a) * 420 * dt, y = e.y + Math.sin(m.a) * 420 * dt, q = inside(2, { x, y }); e.x = q.x; e.y = q.y; if (!m.did && U.dist(e, p) < 26) { m.did = true; w.hurtPlayer(e.atk, e); R.to(e, 'idle'); return; } if (q.x !== x || q.y !== y) { w.sfx('bonk'); w.kick(6); w.fx('spark', e.x, e.y - 12, { n: 12 }); this.open(e, w); } },
    do_construp(e, w) { w.bubble(e, '콘스트럽', .8); e.face = U.ang(e, w.player); w.sfx('creak'); w.hazard({ shape: 'circle', kind: 'spin', x: e.x, y: e.y, r: 78, warn: .8, active: .3, dmg: e.atk, src: e, sfx: 'slam' }); },
    on_construp(e, w, dt) { if (e.t > 1.1) { e.state = 'spun'; e.act = null; e.face -= .8 * dt; e.dir = U.dir4(Math.cos(e.face), Math.sin(e.face)); if (e.t > 3.6) R.to(e, 'idle'); } }, // 왼쪽으로만 돈다: 등 뒤가 빈다
    do_dicker(e, w) { w.bubble(e, '딕버', .8); w.sfx('stone_kick'); for (let i = 0; i < 3; i++) { const q = inside(2, { x: w.player.x + (i - 1) * 56, y: w.player.y + (w.rng() - .5) * 50 }, 34); w.hazard({ shape: 'circle', kind: 'rock', x: q.x, y: q.y, r: 26, warn: .8 + i * .18, active: .1, dmg: e.atk - 4, src: e, sfx: 'falling_rock', onActive: h => w.add({ kind: 's7_stone', x: h.x, y: h.y, of: e }) }); } },
    do_log(e, w) { const b = box(2), p = w.player; w.bubble(e, '로그', .8); w.sfx('charge'); const a = U.ang(e, p); w.hazard({ shape: 'arc', kind: 'lamp', x: e.x, y: e.y, r: 420, ang: a, arc: .7, warn: 1.1, active: .3, dmg: 0, src: e, follow: h => { if (h.warn > .3) h.ang = U.ang(e, p); }, onActive: h => { if (!w.inHazard(h, p)) return; const near = Math.min(p.x - b.x0, b.x1 - p.x, p.y - b.y0, b.y1 - p.y) < 44; if (near) { w.sfx('parry'); w.fx('parry', p.x, p.y - 20); this.open(e, w); } else w.hurtPlayer(e.atk - 2, e); } }); },
    do_sentry(e, w) { // 둘이 셋을 센다. 두 총구를 잇는 선 위에 서면 서로 쏘지 못한다
      const p = w.player, m = e.mem, b = box(2), y = U.clamp(p.y, b.y0 + 40, b.y1 - 30); m.twin = w.add({ kind: 's7_twin', x: b.x0 + 40, y, life: 3, side: 3 }); e.x = b.x1 - 40; e.y = y; if (w.los(e, p)) w.sfx('gapped_warn'); ['하나', '둘', '셋'].forEach((c, i) => w.add({ kind: 's7_say', x: e.x, y: e.y, at: i * .6, of: e, text: c, life: 2 }));
      for (const d of [-1, 1]) for (const k of [44, 88]) { const yy = y + d * k; if (yy > b.y0 + 6 && yy < b.y1 - 6) w.hazard({ shape: 'line', kind: 'shot', x: b.x0, y: yy, x2: b.x1, y2: yy, w: 40, warn: 1.9, active: .15, dmg: e.atk - 2, src: e, sfx: 'laser', silent: true }); } },
    on_sentry(e, w) { const m = e.mem, p = w.player; if (m.did || e.t < 1.9) return; m.did = true; if (m.twin) m.twin.gone = true; if (Math.abs(p.y - e.y) < 22) this.open(e, w); },
    do_jener(e, w) { const p = w.player, m = e.mem; w.bubble(e, '제네르', .8); w.sfx('charge'); const a = U.ang(e, p); m.ray = w.hazard({ shape: 'line', kind: 'laser', x: e.x, y: e.y, x2: e.x + Math.cos(a) * 700, y2: e.y + Math.sin(a) * 700, w: 26, warn: 1.1, active: .22, dmg: e.atk, src: e, sfx: 'laser', follow: h => { if (h.warn > .4) { const b = U.ang(e, p); h.x2 = e.x + Math.cos(b) * 700; h.y2 = e.y + Math.sin(b) * 700; } } }); },
    onParry(e, w) { if (e.mem.stage === 2 && e.mem.move === 'jener') { e.stun = 0; this.open(e, w, 2.4); } },
    // ---- 3단계: 플라인의 바람, 미스칩의 던지기, 나로의 포털 ----
    both(e, w) { if (e.t > 2.9) this.open(e, w, e.hp <= 96 ? 2.8 : 1.9); else e.act = e.t < .8 ? 'warn' : 'attack'; },
    go_wind(e, w) { const a = Math.floor(w.rng() * 4) * Math.PI / 2; w.sfx('wind'); w.add({ kind: 's7_wind', x: e.x, y: e.y, a, life: 2.7 }); for (let i = 0; i < 3; i++) { const b = box(3), v = Math.abs(Math.cos(a)) > .5, t = w.player, off = (i - 1) * 86; const q = v ? { x: b.x0, y: t.y + off, x2: b.x1, y2: t.y + off } : { x: t.x + off, y: b.y0, x2: t.x + off, y2: b.y1 }; w.hazard(Object.assign({ shape: 'line', kind: 'wind', w: 26, warn: 1, active: .2, dmg: e.atk - 4, src: e, sfx: 'wind', silent: i > 0 }, q)); } },
    go_throw(e, w) { w.sfx('throw'); for (let i = 0; i < 4; i++) w.hazard({ shape: 'circle', kind: 'rock', x: w.player.x, y: w.player.y, r: 30, warn: 1 + i * .42, active: .1, dmg: e.atk - 4, src: e, sfx: 'bonk', silent: i > 0, follow: h => { if (h.warn > .75) { h.x = w.player.x; h.y = w.player.y; } }, onActive: h => w.fx('rockhit', h.x, h.y, { n: 10 }) }); },
    go_portal(e, w) { const p = w.player, a0 = w.rng() * 6.28; w.sfx('teleport'); for (let i = 0; i < 2; i++) { const a = a0 + i * Math.PI, q = inside(3, { x: p.x + Math.cos(a) * 190, y: p.y + Math.sin(a) * 150 }, 30); w.add({ kind: 's7_portal', x: q.x, y: q.y, life: 2.4, c: i }); for (const k of [-.5, 0, .5]) w.hazard({ shape: 'line', kind: 'star', x: q.x, y: q.y, x2: q.x + Math.cos(U.ang(q, p) + k) * 340, y2: q.y + Math.sin(U.ang(q, p) + k) * 340, w: 14, warn: .8 + i * .8, active: .2, dmg: e.atk - 6, src: e, sfx: 'laser', silent: true }); } },
    next(e, w) { const m = e.mem, n = m.stage + 1; m.on = false; w.hazards = []; w.G.flags.s7_prison_stage = n; w.G.hp = Math.min(w.G.maxHp, w.G.hp + Math.ceil(w.G.maxHp * .5)); w.run('s7_prison_next', n); },
    onBroken(e, w) { w.set('broke_track_final', false); },
  });

  // 벽이 물러난다. 무대마다 저장한다
  X.s7_prison_next = function* (w, n) { w.kick(10); w.sfx('rubble'); w.fx('dust', w.player.x, w.player.y, { n: 30 }); yield .6; yield { say: n === 2 ? 's7_track_phase' : 's7_track_phase3' }; const p = w.player, q = inside(n, p); w.enter('s7_prison', { x: q.x, y: q.y, dir: p.dir }, { quiet: true, same: true }); p.inv = 1; if (w.storage) { Object.assign(w.G, { x: q.x, y: q.y, dir: p.dir }); RW.Save.store(w.storage, w.G); w.toast('여기까지 저장했다.'); } };
  X.s7_prison_ev = function* (w) { const e = w.robots('track_final')[0]; if (w.flag('s7_prison_seen') || !e) return; w.set('s7_prison_seen'); w.look(e.x, e.y, 1.3); yield .8; yield { say: 's7_prison_wake' }; w.toast('선이 이어지는 곳이 곧 공격이다. 문이 닫히는 길에 트래크를 세우면 선이 끊긴다.'); e.mem.on = true; R.to(e, 'idle'); };
  X.s7_prison_retry_ev = function* () { yield { say: 's7_prison_retry' }; };
  X.s7_track_intro_ev = function* (w) { const e = w.robots('track')[0] || w.player; w.look(e.x, e.y, 1.35); yield .6; yield { say: 's7_track_intro' }; for (let i = 0; i < 5; i++) { w.kick(7); w.sfx('rubble'); w.fx('dust', w.player.x + (w.rng() - .5) * 80, w.player.y, { n: 12 }); yield .16; } w.G.flags.s7_prison_stage = 1; delete w.G.flags.s7_prison_seen; w.G.hp = w.G.maxHp; w.sfx('fall'); w.travel('s7_prison', 'start'); };
  X['broke:track_final'] = function* (w, e) {
    e.broken = false; e.act = 'exposed'; e.mem.on = false; e.aggro = false; w.hazards = []; w.look(e.x, e.y - 10, 1.4); w.emit({ music: null }); yield .8; yield { say: 's7_track_end' }; e.act = 'broken'; w.sfx('power_down'); yield 1; w.sfx('door'); yield { say: 's7_escape' };
    w.G.record = M.reach(w.G.record, 'end_escape'); w.emit({ ending: 'end_escape' }); H.restart(w);
  };

  // ---- 물건 ----
  const Th = RW.Things.define, gone = e => { if (e.t > e.life) e.gone = true; };
  Th('s7_link', { init(e) { e.draw = (b, q) => { const k = Math.min(1, q.t / .3); b.strokeStyle = `rgba(170,255,120,${.35 + .5 * k})`; b.lineWidth = 2; b.beginPath(); b.moveTo(q.of.x, q.of.y - 34); b.quadraticCurveTo((q.of.x + q.to.x) / 2, Math.min(q.of.y, q.to.y) - 70, q.to.x, q.to.y - 8); b.stroke(); b.fillStyle = '#c8ff9a'; b.fillRect(Math.round(q.to.x) - 3, Math.round(q.to.y) - 11, 6, 6); }; }, update: gone });
  Th('s7_stone', { init(e) { e.rad = 12; e.art = 'rock_v3'; }, update(e, w, dt) { if (e.v) { e.x += Math.cos(e.a) * 360 * dt; e.y += Math.sin(e.a) * 360 * dt; e.v -= dt; if (U.dist(e, e.of) < 32 && e.of.mem.stage === 2) { e.gone = true; w.fx('rockhit', e.x, e.y); w.sfx('hit'); if (e.of.mem.open <= 0) R.get('track_final').open(e.of, w); return; } if (e.v <= 0) e.gone = true; } else if (e.t > 7) e.gone = true; }, hit(e, w, h) { if (e.v) return; e.a = Math.abs(U.adiff(h.ang, U.ang(e, e.of))) < .9 ? U.ang(e, e.of) : h.ang; e.v = 1.4; w.sfx('stone_kick'); } });
  Th('s7_twin', { init(e) { e.sprite = 'sentry'; e.id = 'sentry'; e.dir = e.side; e.act = 'warn'; }, update: gone });
  Th('s7_say', { init(e) { e.draw = () => {}; }, update(e, w) { if (e.t >= e.at) { w.bubble(e.of, e.text, .55); w.sfx('ui_move'); e.gone = true; } } });
  Th('s7_wind', { init(e) { e.draw = () => {}; }, update(e, w, dt) { gone(e); if (e.t > .9) { w.move(w.player, Math.cos(e.a) * 64 * dt, Math.sin(e.a) * 64 * dt, { pits: true }); if (w.frame % 6 === 0) w.fx('dust', w.player.x + (w.rng() - .5) * 400, w.player.y + (w.rng() - .5) * 240, { n: 1 }); } } });
  Th('s7_portal', { init(e) { e.draw = (b, q) => { const k = Math.min(1, q.t * 3, (q.life - q.t) * 3), x = Math.round(q.x), y = Math.round(q.y) - 18; b.globalAlpha = Math.max(0, k); b.fillStyle = q.c ? '#f4f0ff' : '#7a4fd0'; b.beginPath(); b.ellipse(x, y, 12, 20, 0, 0, 6.3); b.fill(); b.fillStyle = '#1a1030'; b.beginPath(); b.ellipse(x, y, 8, 15, 0, 0, 6.3); b.fill(); b.globalAlpha = 1; }; }, update: gone });
})(globalThis);
