// 4섹션 공장 편 후반: 장난 열 군데, 정전 작전, 톱니 설비실, 우주개발소로 가는 문
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, X = RW.Scripts, D = RW.Things.define, T = 32, say = id => ({ say: id }), F = RW.S4BFac = RW.S4BFac || {};
  const def = () => RW.MAPS.s4_fac_b, noSk = w => w.flag('hostile') || w.flag('broke_mischet');
  F.startB = w => { def().noSave = false; w.map.dark = 0; if (!w.flag('blackout_done')) w.set('s4_power_off', false); if (w.flag('s4_prank_on') && !w.flag('s4_prank_over') && !w.temp.prankT) w.temp.prankT = 60; const m = w.find('npc', 'mischet'); if (m && w.flag('s4_prank_on')) { m.x = 58.6 * T; m.y = 37 * T; } };

  // ---- 난장판 ---- 표시된 열 군데에 다섯 가지를 놓는다
  const TOYS = ['끈적이', '줄', '구슬', '풍선', '페인트'], COLS = ['#8fbf5a', '#e8eef6', '#9fdcff', '#ff8f7a', '#ffd257'];
  const live = w => w.flag('s4_prank_on') && !w.flag('s4_prank_over') && !w.flag('blackout_done');
  const paint = (b, q, w) => {
    if (!q.done) { if (!live(w)) return; b.strokeStyle = Math.floor(w.time * 3) % 2 ? '#fff6df' : '#ffd98a'; b.lineWidth = 2; b.setLineDash([4, 3]); b.beginPath(); b.ellipse(q.x, q.y, 16, 11, 0, 0, 6.3); b.stroke(); b.setLineDash([]); return; }
    const k = q.i % 5; b.fillStyle = COLS[k]; if (k === 1) b.fillRect(q.x - 24, q.y - 1, 48, 2); else if (k === 3) for (const [x, y] of [[-9, -6], [2, -10], [10, -4]]) { b.beginPath(); b.arc(q.x + x, q.y + y - 4, 6, 0, 6.3); b.fill(); } else if (k === 2) for (let i = 0; i < 9; i++) b.fillRect(q.x + Math.cos(i * 2.4) * (4 + i * 1.6), q.y + Math.sin(i * 2.4) * (3 + i), 3, 3); else { b.beginPath(); b.ellipse(q.x, q.y, 18, 11, .2, 0, 6.3); b.fill(); }
  };
  D('s4b_prank', { init(e, w) { e.done = w.flag('prank_' + e.i); RW.S4BFlat('s4b_prank', e, paint); },
    usable: (e, w) => e.done || !live(w) ? null : { label: TOYS[e.i % 5] + ' 놓기', use: () => { e.done = true; w.set('prank_' + e.i); const n = (w.G.flags.pranks | 0) + 1; w.set('pranks', n); w.sfx(e.i % 5 === 2 ? 'bit' : 'hit_soft'); w.fx('dust', e.x, e.y, { n: 6 }); w.toast(`${TOYS[e.i % 5]} · ${n}/10`); if (n === 10) w.run(function* () { yield say('s4_prank_full'); w.set('s4_prank_over'); }); } } });
  X.s4b_mischet_plan = function* (w, e) {
    if (w.flag('s4_prank_on')) { yield say(live(w) ? 's4b_prank_wait' : 's4b_prank_go'); return; } yield say('s4_prank'); yield say('s4b_prank_wait'); w.set('s4_prank_on'); w.temp.prankT = 90; for (const q of w.ents) if (q.kind === 's4b_worker') { q.away = true; w.fx('dust', q.x, q.y, { n: 6 }); }
    w.camTo = null; yield say('s4b_prank_go'); yield* w.walk(e, 56 * T, 28.4 * T, 170, 1); e.x = 58.6 * T; e.y = 37 * T; e.moving = false; w.autosave = true;
  };
  X.s4b_prank_end = function* (w) { w.set('s4_prank_over'); w.sfx('alarm', { vol: .3 }); yield say('s4b_prank_time'); };

  // ---- 정전 ----
  D('s4b_breaker', { init(e) { e.draw = () => {}; }, usable: (e, w) => w.flag('blackout_done') || w.temp.dark ? null : { label: '차단기', r: 14, use: () => { if (!noSk(w) && !w.flag('s4_prank_on')) w.say('s4b_breaker_soon'); else w.run('s4b_cut'); } } });
  const drawWorker = (b, q, w, r) => {
    if (q.away) return; const s = q.slip > 0; if (w.temp.dark) { b.save(); b.globalAlpha = s ? .2 : .3; b.fillStyle = '#ffe9a8'; b.beginPath(); b.moveTo(q.x, q.y - 20); b.arc(q.x, q.y - 20, s ? 60 : 130, q.face - .36, q.face + .36); b.closePath(); b.fill(); b.restore(); }
    r.shadow(b, q.x, q.y, 11, 4, .3); r.sprite(b, q.sprite, q.dir, q.moving ? Math.floor(w.time * 6) % 4 : 0, q.x, q.y, s ? { rot: 1.45, pivot: 8 } : {});
  };
  // 일하는 로봇: 어둠 속에서 눈빛을 켜고 찾는다. 다치게 하지 않고 데려다 앉힌다. 장난을 밟으면 넘어져 바닥에 불빛을 깐다
  D('s4b_worker', {
    init(e) { e.home = { x: e.x, y: e.y }; e.hw = 9; e.hh = 6; e.sprite = 'villager_' + 'abc'[Math.floor(e.x) % 3]; e.face = 1.57; e.dir = 0; e.draw = drawWorker; },
    update(e, w, dt) {
      const k = w.temp.dark; e.moving = false; if (e.away || !k) return; const p = w.player; e.stun = Math.max(0, (e.stun || 0) - dt); if (e.slip > 0 || e.stun > 0) return;
      const d = U.dist(e, p), see = d < 150 && Math.abs(U.adiff(e.face, U.ang(e, p))) < .5 && w.los(e, p); if (see) { if (!e.saw) w.bubble(e, '거기 누구?', 1.2); e.saw = 1.6; } else e.saw = Math.max(0, (e.saw || 0) - dt);
      if (!e.goal || U.dist(e, e.goal) < 12) e.goal = { x: (51 + w.rng() * 16) * T, y: (18 + w.rng() * 10) * T }; const a = U.ang(e, e.saw > 0 ? p : e.goal), v = (e.saw > 0 ? 88 : 56) * dt; e.face += U.clamp(U.adiff(e.face, a), -3 * dt, 3 * dt); e.dir = U.dir4(Math.cos(e.face), Math.sin(e.face)); const h = w.move(e, Math.cos(e.face) * v, Math.sin(e.face) * v); e.moving = true; if (h.x || h.y) e.goal = null;
      const s = w.ents.find(q => q.kind === 's4b_prank' && q.done && !q.used && U.dist(q, e) < 20); if (s) { s.used = true; e.slip = 1e9; w.sfx('bonk'); w.kick(2); w.fx('dust', e.x, e.y, { n: 10 }); w.bubble(e, ['으악!', '누구야, 풍선!', '이거… 재밌는데?'][s.i % 3], 1.8); w.map.lights.push({ x: e.x, y: e.y, r: 130, color: '#ffe9a8' }); return; }
      if (d < 22) { e.stun = 5; e.saw = 0; w.bubble(e, '신입인가?', 1.4); w.run(function* () { if (!k.caught) { k.caught = true; yield say('s4b_caught'); } yield* F.hop(w, 61 * T, 31 * T, 1); }); }
    },
  });
  X.s4b_cut = function* (w) {
    const f = w.G.flags, sk = noSk(w), n = f.pranks | 0; w.set('s4_prank_over'); w.look(61.5 * T, 34 * T, 1.4); yield .3; w.temp.cuts = (w.temp.cuts || 0) + 1; if (w.temp.cuts < 2) yield F.part(w, 's4_countdown', 0); w.temp.hint = 'E · 차단기 내리기'; yield () => w.input.pressed.includes('act') || w.input.pressed.includes('space'); w.temp.hint = null;
    w.sfx('lever'); w.sfx('power_down'); w.kick(5); w.emit({ music: null }); def().noSave = true; f.s4_power_off = true; w.map.dark = .82; w.map.lights = [{ x: 60.5 * T, y: 4 * T, r: 170, color: '#bfe6ff' }];
    // 놓아 둔 자리마다 넘어진 로봇의 눈빛이 바닥에 깔린다. 놓지 않은 만큼 찾아다니는 로봇이 많다
    w.ents.filter(q => q.kind === 's4b_prank' && q.done).forEach((q, i) => { w.map.lights.push({ x: q.x, y: q.y, r: 105, color: '#ffe9a8' }); q.used = i % 2 === 0; if (q.used) w.add({ kind: 's4b_worker', x: q.x + 14, y: q.y + 2, slip: 1e9 }); });
    const ws = w.ents.filter(q => q.kind === 's4b_worker' && !(q.slip > 0)), hunters = sk ? 2 : Math.max(0, 5 - Math.floor(n / 2)); ws.forEach((q, i) => { q.away = i >= hunters; q.x = q.home.x; q.y = q.home.y; }); for (let i = ws.length; i < hunters; i++) w.add({ kind: 's4b_worker', x: (53 + i * 3.6) * T, y: 24.2 * T });
    yield F.part(w, 's4_blackout', 0, 1, true); if (n) { for (let i = 0; i < Math.min(5, n); i++) { w.sfx(i % 2 ? 'bonk' : 'clunk', { vol: .5 }); w.kick(2); yield .16; } yield F.part(w, 's4_blackout', 1, 3); yield say('s4b_eyes'); } if (w.temp.cuts < 2) yield say('s4b_dark_go'); w.temp.dark = { t: 40 }; w.camTo = null;
  };
  X.s4b_dark_end = function* (w) { const p = w.player; w.sfx('charge'); w.temp.dark = null; w.temp.hint = null; delete w.G.flags.s4_power_off; def().noSave = false; if (p.y < 6.8 * T && p.x > 57 * T) { p.y = 8 * T; p.safe = { x: p.x, y: p.y }; } w.reload(); w.emit({ music: 'factory' }); yield say('s4b_dark_fail'); };
  F.updateB = (w, dt) => {
    const t = w.temp; if (live(w) && t.prankT) { t.prankT -= dt; t.hint = `휴식 시간 ${Math.max(0, Math.ceil(t.prankT))}초 · 장난 ${w.G.flags.pranks | 0}/10`; if (t.prankT <= 0) { t.hint = null; t.prankT = 0; w.run('s4b_prank_end'); } } else if (t.prankT) { t.prankT = 0; t.hint = null; }
    if (t.dark) { t.dark.t -= dt; t.hint = `비상 전원까지 ${Math.max(0, Math.ceil(t.dark.t))}초`; if (t.dark.t <= 0) w.run('s4b_dark_end'); }
  };

  // ---- 톱니 설비실 ---- 이가 맞물릴 때 지나가면 다친다. 멈칫하는 사이에 지난다
  const drawGear = (b, q, w) => {
    for (const [dy, s] of [[-52, 1], [44, -1]]) { const R = 40; b.save(); b.translate(q.x, q.y + dy); b.rotate((q.spin || 0) * s); b.fillStyle = '#1d1020'; for (let i = 0; i < 8; i++) { b.rotate(Math.PI / 4); b.fillRect(-8, -R - 10, 16, 14); } b.beginPath(); b.arc(0, 0, R, 0, 6.3); b.fill(); b.fillStyle = q.on ? '#c9995c' : '#8d8792'; for (let i = 0; i < 8; i++) { b.rotate(Math.PI / 4); b.fillRect(-6, -R - 8, 12, 12); } b.beginPath(); b.arc(0, 0, R - 2, 0, 6.3); b.fill(); b.fillStyle = '#3a3448'; b.beginPath(); b.arc(0, 0, 12, 0, 6.3); b.fill(); b.restore(); }
    if (q.state === 'soon' && Math.floor(w.time * 12) % 2) { b.fillStyle = 'rgba(255,92,58,.35)'; b.fillRect(q.x - 24, q.y - 46, 48, 84); }
  };
  D('s4b_gear', { init(e) { e.on = false; e.draw = drawGear; }, update(e, w, dt) {
    const c = (w.time + e.n * .9) % 3.4, was = e.on, p = w.player; e.on = c < 1.5; e.state = c > 2.85 ? 'soon' : e.on ? 'on' : 'off'; if (e.on) e.spin = (e.spin || 0) + dt * 2.4; if (e.on && !was && w.near(e, 260)) w.sfx('grind', { vol: .4 });
    if (e.on && Math.abs(p.x - e.x) < 24 && Math.abs(p.y - e.y) < 70) { const s = p.x < e.x ? -1 : 1; w.hurtPlayer(15, { x: p.x - s * 10, y: p.y }, { knock: 300 }); w.move(p, s * 90 * dt, 0, { pits: false }); }
  } });
  X.s4b_gear_room = function* () { yield say('s4_equipment_room'); };
  X.s4b_facb_enter = function* () { yield .1; };

  // ---- 문 앞의 작별 ----
  const goNext = w => { const s = RW.SECTIONS[5] && RW.SECTIONS[5].start; if (!s) return false; w.G.section = 5; w.travel(s.map, s.spawn); return true; };
  X.s4b_leave = function* (w) {
    const f = w.G.flags, p = w.player; if (f.blackout_done) { if (!goNext(w)) { yield say('next_version'); p.y = 3.6 * T; } return; }
    w.temp.dark = null; w.temp.hint = null; p.y = 3.4 * T; w.look(p.x, p.y + 10, 1.4); yield .3; if (f.met_skilder || F.track(w)) yield F.part(w, 's4_blackout', 3); else { yield say('s4b_door_alone'); if (f.acid_repaired) yield F.part(w, 's4_blackout', 6); }
    // G4: 끝까지 뿌리친 여행만 정의의 문 앞에 선다. 한 번 어긋나면 이 회차에서는 돌아오지 않는다
    if (f.hostile && !(f.attacked_flyin && f.fighter_done && f.broke_mischet && RW.S4BCity.broken(w.G) >= 4)) delete f.hostile;
    delete f.s4_power_off; f.blackout_done = true; f.section4_done = true; f.cleared_section_4 = true; def().noSave = false; w.map.dark = 0; yield say('s4b_next'); w.autosave = true; if (goNext(w)) return; yield say('next_version'); w.reload(); w.emit({ chapterEnd: 4 });
  };
})(globalThis);
