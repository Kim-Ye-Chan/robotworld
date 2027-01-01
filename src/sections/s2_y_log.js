// 로그의 이야기: 몰래 지켜보기 → 유리 복도 → 싸움 → 집에서의 하룻밤 → 배 앞까지 같이 걷기 → 문을 붙잡기 → 고백 → 잠수함
(function (g) {
  'use strict'; const RW = g.RW, X = RW.Scripts, S = RW.State, T = 32, D = RW.Things.define;
  const ours = f => f.repaired_log && f.ev_log_home;
  D('s2_screens', { init(e) { e.draw = (b, q, w) => { for (let i = 0; i < 12; i++) { const low = i === 11, x = q.x - 150 + (low ? 5 : i % 6 + (i > 5 ? .25 : 0)) * 50, y = q.y - (low ? 6 : i < 6 ? 62 : 34), on = .55 + .2 * Math.sin(w.time * 2 + i * 1.7); b.fillStyle = '#16202c'; b.fillRect(x - 2, y - 2, 42, 26); b.fillStyle = low ? '#1c2b36' : `rgba(120,200,235,${on})`; b.fillRect(x, y, 38, 22); b.fillStyle = low ? '#0b1118' : 'rgba(20,40,60,.55)'; if (low) { b.beginPath(); b.moveTo(x + 4, y + 18); b.lineTo(x + 12, y + 7); b.lineTo(x + 34, y + 11); b.lineTo(x + 36, y + 18); b.closePath(); b.fill(); b.fillStyle = '#ffe9b0'; b.fillRect(x + 24, y + 12, 2, 2); } else { b.fillRect(x, y + 15, 38, 7); b.fillRect(x + 6 + (i * 7) % 20, y + 8, 6, 8); } } }; } });
  // 마을에서: 누가 보고 있다
  X.s2_trace_board = function* (w) { yield { say: 's2_trace_board' }; w.set('log_trace'); }; X.s2_trace_eye = function* (w) { yield { say: 's2_trace_eye' }; w.sfx('gapped_warn', { vol: .3 }); };
  D('s2_glass_shadow', { init(e) {
    e.draw = (b, q, w, r) => {
      const s = RW.SPRITES.log, col = q.moving ? Math.floor(q.stride / 7) % 4 : 1;
      r.sprite(b, 'log', s.rows.down, col, q.x, q.y, { a: .4 });
      b.fillStyle = '#e4bc72';
      b.fillRect(Math.round(q.x - 7), Math.round(q.y - 54), 3, 2);
      b.fillRect(Math.round(q.x + 4), Math.round(q.y - 54), 3, 2);
    };
  }, update(e, w, dt) {
    const p = w.player, lit = w.temp.beam;
    const inLight = lit && RW.U.dist(lit, p) < 77;
    e.watched = inLight && p.moving ? (e.watched || 0) + dt : Math.max(0, (e.watched || 0) - dt);
    const target = p.y < 22 * T ? { x: p.x + 19, y: p.y - 69 } : { x: p.x - 82, y: p.y - 67 };
    const dx = target.x - e.x, dy = target.y - e.y, d = Math.hypot(dx, dy);
    e.moving = d > 14;
    if (e.moving) {
      const step = Math.min((e.watched > .45 ? 124 : 80) * dt, d);
      e.x += dx / d * step; e.y += dy / d * step; e.stride += step;
    }
    if (e.watched > .9 && !e.warned && !w.dialogue && !w.script) { e.warned = true; w.bubble(e, '거기 있나.', 1.5); }
    if (!inLight) e.warned = false;
  } });
  D('s2_glass_trace', { init(e) { e.floorDraw = (b, q, w) => {
    const x = Math.round(q.x), y = Math.round(q.y);
    b.fillStyle = 'rgba(70,139,160,.54)';
    if (q.big) {
      b.beginPath(); b.ellipse(x, y, 38, 12, -.13, 0, Math.PI * 2); b.fill();
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        const xx = Math.round(x + Math.cos(a) * 29), yy = Math.round(y + Math.sin(a) * 16);
        b.fillStyle = '#447185'; b.fillRect(xx - 3, yy - 5, 7, 10);
        b.fillStyle = '#74aab2'; b.fillRect(xx - 2, yy - 4, 6, 1);
      }
    } else {
      for (let i = 0; i < 3; i++) {
        const xx = x + i * 12 - 12; b.fillRect(xx, y - 3, 6, 5);
        for (let j = 0; j < 4; j++) b.fillRect(xx + j * 2 - 1, y - 6, 1, 4);
      }
    }
  }; } });
  // 유리 복도
  X.s2_glass_in = function* (w) { yield .5; yield { say: 's2_glass_in' }; };
  for (const n of [1, 2, 3]) X['s2_glass_' + n] = function* (w) { w.set('ev_glass_' + n); if (n < 3) { w.sfx('light_on'); w.kick(3); } yield { say: 's2_glass_' + n }; };
  // 로그의 집
  X.s2_loghome_deny = function* () { yield { say: [{ who: '로그', text: '아직 양말이 덜 말랐다. 자고 가라.' }] }; };
  X.s2_loghome_in = function* (w) {
    const f = w.G.flags, p = w.player; if (f.ev_log_home) return; const n = w.add({ kind: 'npc', sprite: 'log', name: 'log', x: 7 * T, y: 9 * T, dir: 3, talk: null }); w.emit({ music: 'village_night' });
    if (!f.ev_log_supper) { yield .4; yield* w.walk(p, 13.2 * T, 10.2 * T, 110, 4); p.dir = 2; p.sceneSeat = true;
      w.look(10.6 * T, 8 * T, 1.3);
      w.add({ kind: 's2_home_meal', x: 11.5 * T, y: 8.8 * T });
      yield { say: 's2_home_in' }; yield { say: 's2_home_ask' }; w.G.hp = w.G.maxHp; w.sfx('heal'); p.sceneTilt = -.34;

      yield { say: 's2_home_sleep' };
      w.fade = 1; yield 1.4; w.set('ev_log_supper'); w.autosave = true; }
    p.sceneSeat = true; p.sceneTilt = 0; p.x = 13.2 * T; p.y = 10 * T; n.sceneSeat = true; n.x = 10.8 * T; n.y = 6.4 * T; n.dir = 1; w.map.dark = .62; w.camTo = null; w.fade = 0; yield .7; yield { say: 's2_home_wake' }; n.talk = 's2_home_night_ev'; n.label = '로그에게 다가가기'; w.toast('로그가 화면 앞에 앉아 있다.');
  };
  X.s2_home_night_ev = function* (w, n) {
    const p = w.player; n = n && n.sprite ? n : w.find('npc', 'log'); if (!n) return; n.talk = null; p.sceneSeat = false; const meal = w.find('s2_home_meal'); if (meal) meal.gone = true; yield* w.walk(p, 12.2 * T, 6.9 * T, 90, 3); p.sceneSeat = true; p.dir = 1; w.look(11 * T, 5.4 * T, 1.5); yield { say: 's2_home_night' }; if (w.flag('log_sat') || w.flag('log_blanket')) n.rowAnim = 'sleep'; yield 1.6; w.fade = 1; yield 1.3;
    delete n.rowAnim; n.sceneSeat = false; p.sceneSeat = false; w.map.dark = 0; n.x = 8 * T; n.y = 9 * T; n.dir = 3; p.x = 10.4 * T; p.y = 10.4 * T; p.dir = 2; w.camTo = null; w.fade = 0; yield .5; yield { say: 's2_home_morning' }; w.set('ev_log_home'); w.G.hp = w.G.maxHp; yield* w.walk(n, 10.2 * T, 11.2 * T, 90, 4); n.dir = 2; n.talk = 's2_home_leave'; w.toast('로그가 배 앞까지 같이 간다. 가라앉은 배는 먼바다 북동쪽이다.'); w.autosave = true;
  };
  D('s2_home_meal', { init(e) { e.draw = (b, q, w) => {
    const x = Math.round(q.x), y = Math.round(q.y);
    for (const [dx, dy] of [[-12, -13], [7, -16], [20, -11]]) {
      b.fillStyle = '#352736'; b.fillRect(x + dx - 2, y + dy, 13, 7);
      b.fillStyle = '#b09a80'; b.fillRect(x + dx, y + dy, 9, 4);
      b.fillStyle = '#d2ad71'; b.fillRect(x + dx + 1, y + dy, 7, 2);
      const height = Math.floor((w.time * 12 + dx + 20) % 12);
      b.fillStyle = 'rgba(230,222,206,.56)'; b.fillRect(x + dx + 4 + (height % 3), y + dy - height - 4, 2, 3);
    }
  }; } });
  X.s2_home_leave = function* () { yield { say: [{ who: '로그', text: '문 앞에 있겠다. 네가 갈 때 같이 나간다.' }] }; };
  X.s2_home_screens = function* () { yield { say: 's2_home_screens' }; };
  // 먼바다: 같이 걷기
  const join = w => { if (ours(w.G.flags) && !w.G.flags.greedy_water_done && w.map.id === 's2_opensea' && !w.find('s2_friend', 'log')) { const p = w.player; w.add({ kind: 's2_friend', name: 'log', sprite: 'log', x: p.x + 32, y: p.y - 8, lead: true }); } };
  const setup0 = RW.S2.setup; RW.S2.setup = w => { setup0(w); join(w); };
  for (const n of [1, 2]) X['s2_log_walk' + n] = function* (w) { w.set('ev_log_walk' + n); const id = 's2_log_walk' + n; yield { say: id }; };
  const wreckGrip = { x: 60.96 * T, y: 11.43 * T, hullGrip: true, dir: 1 };
  X.s2_log_line = function* (w) { const n = w.find('s2_friend', 'log'); w.set('ev_log_line'); w.emit({ music: null }); if (n) { n.gone = true; const m = w.add({ kind: 'npc', sprite: 'log', name: 'log_door', x: n.x, y: n.y, dir: 1, talk: 's2_log_wait' }); w.look(61.5 * T, 13 * T, 1.2); yield* w.walk(m, wreckGrip.x, wreckGrip.y, 80, 4); Object.assign(m, wreckGrip); } yield { say: 's2_log_line' }; w.camTo = null; w.autosave = true; };
  X.s2_log_wait = function* () { yield { say: 's2_log_wait' }; };
  D('s2_wreck_release', { update(e, w) {
    if (w.player.y < e.y + 31 && Math.abs(w.player.x - e.x) < 66) return;
    const log = w.find('npc', 'log_door'), hull = w.find('s2_wreck_hull');
    if (!log) { w.remove(e); return; }
    if (w.script || w.dialogue) return;
    w.remove(e);
    w.run(function* () {
      if (hull) hull.shutAt = w.time;
      log.hullGrip = false; log.dir = 2;
      yield* w.walk(log, log.x - 15, log.y + 19, 74, .45);
      w.sfx('clunk'); w.kick(3);
      w.set('ev_log_shut'); w.remove(log); join(w); w.autosave = true;
    });
  } });
  const sea0 = X.s2_sea_enter; X.s2_sea_enter = function* (w) {
    const f = w.G.flags, near = Math.hypot(w.player.x - 61.5 * T, w.player.y - 12.8 * T) < 150; if (ours(f) && near && f.ev_log_line) { const n = w.find('s2_friend', 'log'); if (n) n.gone = true; if (!f.plate_done) { w.add({ kind: 'npc', sprite: 'log', name: 'log_door', ...wreckGrip, talk: 's2_log_wait' }); return; }
      if (!f.ev_log_shut) {
        const m = w.add({ kind: 'npc', sprite: 'log', name: 'log_door', ...wreckGrip, talk: null });
        if (!f.ev_log_door) {
          w.set('ev_log_door'); w.look(61 * T, 12.4 * T, 1.45);
          yield .65; yield { say: RW.DIALOGUE.s2_log_door.slice(0, 3) };
          m.gripLook = true; yield { say: RW.DIALOGUE.s2_log_door.slice(3) };
          if (!f.acid_repaired) { yield .4; yield { say: 's2_log_confess' }; w.set('ev_log_confess'); }
        }
        w.add({ kind: 's2_wreck_release', x: w.player.x, y: w.player.y });
        w.camTo = null; return;
      }
      join(w); return;
    }
    yield* sea0(w);
  };
  // 정비소의 고백
  const rep0 = X.s2_repair_enter; X.s2_repair_enter = function* (w) { const f = w.G.flags; if (ours(f) && f.plate_done && !f.greedy_water_done) w.add({ kind: 'npc', sprite: 'log', name: 'log', x: 29.6 * T, y: 8.6 * T, dir: 2, talk: 's2_log_repairshop' }); yield* rep0(w); };
  const aft0 = X.s2_after_ev; X.s2_after_ev = function* (w) { const n = w.find('npc', 'log'); if (n && !w.flag('ev_log_confess')) { w.set('ev_log_confess'); w.look(n.x - 20, n.y - 20, 1.4); yield { say: 's2_log_confess' }; n.rowAnim = 'sleep'; yield 1.8; } yield* aft0(w); if (n) delete n.rowAnim; };
  // 부두: 비추기만 하던 로그가 뛰어든다
  X.s2_log_arrive = function* (w, e) {
    if (!ours(w.G.flags) || w.flag('ev_log_dive')) return null;
    const n = w.add({ kind: 'npc', sprite: 'log', name: 'pier_log', x: e.x + 172, y: e.y + 22, dir: 2, talk: null });
    yield* w.walk(n, e.x + 66, e.y + 20, 245, 2);
    yield { say: 's2_greedy_log_arrives' };
    return n;
  };
  X.s2_log_dive = function* (w, e, n) {
    const p = w.player;
    const water = w.add({ kind: 's2_pier_current', x: e.x, y: e.y + 16, origin: e, target: p, caught: true });
    w.sfx('boss_slam'); w.kick(8);
    for (let i = 0; i < 6; i++) w.fx('splash', p.x + (i - 3) * 9, p.y - 10, { n: 5 });
    p.z = 14;
    n.sceneLamp = true;
    yield { say: 's2_log_freeze' };
    let dive = 0;
    w.sfx('jump');
    yield () => {
      dive = Math.min(1, dive + RW.DT / .55);
      n.x = e.x + 66 - 61 * dive;
      n.z = Math.round(Math.sin(dive * Math.PI) * 28);
      n.sceneTilt = -dive * 1.25;
      return dive >= 1;
    };
    w.fx('splash', e.x, e.y, { n: 24 });
    w.sfx('water');
    n.gone = true;
    water.gone = true;
    p.z = 0;
    w.set('ev_log_dive');
    yield { say: 's2_log_underwater' };
  };
  X.s2_log_surface = function* (w, e) {
    if (!w.flag('ev_log_dive')) return;
    const n = w.add({ kind: 'npc', sprite: 'log', name: 'pier_log', x: e.x + 15, y: e.y + 8, dir: 0, talk: null, sinkUnder: 35 });
    w.fx('splash', n.x, n.y, { n: 14 });
    let rise = 0;
    yield () => { rise = Math.min(1, rise + RW.DT / .65); n.sinkUnder = Math.round(35 * (1 - rise)); return rise >= 1; };
    yield* w.walk(n, e.x + 44, e.y + 38, 90, 1.2);
    n.dir = RW.U.dir4(w.player.x - n.x, w.player.y - n.y);
    yield { say: 's2_log_after' };
    n.rowAnim = 'sleep';
    yield .35;
    delete n.rowAnim;
  };
  // 잠수함 안
  X.s2_subin_in = function* (w) {
    const p = w.player;
    w.add({ kind: 'npc', sprite: 'log', name: 'log', x: 10.8 * T, y: 6.67 * T, dir: 1, sceneSeat: true, talk: 's2_subin_talk_ev' });
    if (w.acid) { w.acid.x = p.x - 20; }
    w.look(8.4 * T, 5.8 * T, 1.12); w.temp.dialogueBottom = true;
    yield .6; yield { say: 's2_subin_in' }; w.temp.dialogueBottom = false;
    w.toast('로그와 이야기하거나, 의자에 앉아 눈을 붙인다.');
  };
  X.s2_subin_talk_ev = function* (w) {
    if (w.flag('ev_subin_talk')) { yield { say: [{ who: '로그', text: '자라. 내가 본다. 졸리면 깨우마. 내가 졸리면.' }] }; return; }
    const log = w.find('npc', 'log'); if (log) log.dir = 2;
    yield { say: RW.DIALOGUE.s2_subin_talk.slice(0, 3) };
    w.temp.logHandle = true; if (log) log.dir = 1;
    yield .6; w.temp.logHandle = false; w.temp.dialogueBottom = true;
    yield { say: RW.DIALOGUE.s2_subin_talk.slice(3) };
    if (log && w.flag('log_promise_there')) { log.rowAnim = 'sleep'; yield .65; delete log.rowAnim; }
    w.set('ev_subin_talk'); w.temp.dialogueBottom = false;
  };
  X.s2_subin_sit = function* (w) {
    if (!w.flag('ev_subin_talk')) yield* X.s2_subin_talk_ev(w);
    const p = w.player, a = w.acid;
    yield* w.walk(p, 8 * T, 7.72 * T, 106, 1.8); p.dir = 1; p.sceneSeat = true;
    if (a) { a.form = 'script'; yield* w.walk(a, 6.1 * T, 7.62 * T, 110, 1.5); a.dir = 1; a.sceneSeat = true; }
    w.temp.subBlanket = true; w.temp.dialogueBottom = true;
    yield { say: 's2_subin_sleep' }; yield* X.s2_sail(w);
  };
  void S;
})(globalThis);
