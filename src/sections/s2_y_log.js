// 로그의 이야기: 몰래 지켜보기 → 유리 복도 → 싸움 → 집에서의 하룻밤 → 배 앞까지 같이 걷기 → 문을 붙잡기 → 고백 → 잠수함
(function (g) {
  'use strict'; const RW = g.RW, X = RW.Scripts, S = RW.State, T = 32, D = RW.Things.define;
  const ours = f => f.repaired_log && f.ev_log_home;
  D('s2_screens', { init(e) { e.draw = (b, q, w) => { for (let i = 0; i < 12; i++) { const low = i === 11, x = q.x - 150 + (low ? 5 : i % 6 + (i > 5 ? .25 : 0)) * 50, y = q.y - (low ? 6 : i < 6 ? 62 : 34), on = .55 + .2 * Math.sin(w.time * 2 + i * 1.7); b.fillStyle = '#16202c'; b.fillRect(x - 2, y - 2, 42, 26); b.fillStyle = low ? '#1c2b36' : `rgba(120,200,235,${on})`; b.fillRect(x, y, 38, 22); b.fillStyle = low ? '#0b1118' : 'rgba(20,40,60,.55)'; if (low) { b.beginPath(); b.moveTo(x + 4, y + 18); b.lineTo(x + 12, y + 7); b.lineTo(x + 34, y + 11); b.lineTo(x + 36, y + 18); b.closePath(); b.fill(); b.fillStyle = '#ffe9b0'; b.fillRect(x + 24, y + 12, 2, 2); } else { b.fillRect(x, y + 15, 38, 7); b.fillRect(x + 6 + (i * 7) % 20, y + 8, 6, 8); } } }; } });
  // 마을에서: 누가 보고 있다
  X.s2_trace_board = function* (w) { yield { say: 's2_trace_board' }; w.set('log_trace'); }; X.s2_trace_eye = function* (w) { yield { say: 's2_trace_eye' }; w.sfx('gapped_warn', { vol: .3 }); };
  // 유리 복도
  X.s2_glass_in = function* (w) { yield .5; yield { say: 's2_glass_in' }; };
  for (const n of [1, 2, 3]) X['s2_glass_' + n] = function* (w) { w.set('ev_glass_' + n); if (n < 3) { w.sfx('light_on'); w.kick(3); } yield { say: 's2_glass_' + n }; };
  // 로그의 집
  X.s2_loghome_deny = function* () { yield { say: [{ who: '로그', text: '아직 양말이 덜 말랐다. 자고 가라.' }] }; };
  X.s2_loghome_in = function* (w) {
    const f = w.G.flags, p = w.player; if (f.ev_log_home) return; const n = w.add({ kind: 'npc', sprite: 'log', name: 'log', x: 7 * T, y: 9 * T, dir: 3, talk: null }); w.emit({ music: 'village_night' });
    if (!f.ev_log_supper) { yield .4; yield* w.walk(p, 13.2 * T, 10.2 * T, 110, 4); p.dir = 1; w.look(10.6 * T, 8 * T, 1.3); yield { say: 's2_home_in' }; yield { say: 's2_home_ask' }; w.G.hp = w.G.maxHp; w.sfx('heal'); yield { say: 's2_home_sleep' }; w.fade = 1; yield 1.4; w.set('ev_log_supper'); w.autosave = true; }
    p.x = 13.2 * T; p.y = 10 * T; n.x = 10.8 * T; n.y = 6.4 * T; n.dir = 1; w.map.dark = .62; w.camTo = null; w.fade = 0; yield .7; yield { say: 's2_home_wake' }; n.talk = 's2_home_night_ev'; n.label = '로그에게 다가가기'; w.toast('로그가 화면 앞에 앉아 있다.');
  };
  X.s2_home_night_ev = function* (w, n) {
    const p = w.player; n = n && n.sprite ? n : w.find('npc', 'log'); n.talk = null; yield* w.walk(p, 12.2 * T, 6.9 * T, 90, 3); p.dir = 1; w.look(11 * T, 5.4 * T, 1.5); yield { say: 's2_home_night' }; if (w.flag('log_sat') || w.flag('log_blanket')) n.rowAnim = 'sleep'; yield 1.6; w.fade = 1; yield 1.3;
    delete n.rowAnim; w.map.dark = 0; n.x = 8 * T; n.y = 9 * T; n.dir = 3; p.x = 10.4 * T; p.y = 10.4 * T; p.dir = 2; w.camTo = null; w.fade = 0; yield .5; yield { say: 's2_home_morning' }; w.set('ev_log_home'); w.G.hp = w.G.maxHp; yield* w.walk(n, 9.5 * T, 12.4 * T, 90, 4); n.gone = true; w.toast('로그가 배 앞까지 같이 간다. 가라앉은 배는 먼바다 북동쪽이다.'); w.autosave = true;
  };
  X.s2_home_screens = function* () { yield { say: 's2_home_screens' }; };
  // 먼바다: 같이 걷기
  const join = w => { if (ours(w.G.flags) && !w.G.flags.greedy_water_done && w.map.id === 's2_opensea' && !w.find('s2_friend', 'log')) { const p = w.player; w.add({ kind: 's2_friend', name: 'log', sprite: 'log', x: p.x - 26, y: p.y + 8 }); } };
  const setup0 = RW.S2.setup; RW.S2.setup = w => { setup0(w); join(w); };
  for (const n of [1, 2]) X['s2_log_walk' + n] = function* (w) { w.set('ev_log_walk' + n); const id = 's2_log_walk' + n; yield { say: id }; };
  X.s2_log_line = function* (w) { const n = w.find('s2_friend', 'log'), p = w.player; w.set('ev_log_line'); w.emit({ music: null }); if (n) { n.gone = true; const m = w.add({ kind: 'npc', sprite: 'log', name: 'log_door', x: n.x, y: n.y, dir: 1, talk: 's2_log_wait' }); w.look(61.5 * T, 13 * T, 1.2); yield* w.walk(m, 59.4 * T, 15 * T, 80, 4); m.dir = 1; } yield { say: 's2_log_line' }; w.camTo = null; void p; w.autosave = true; };
  X.s2_log_wait = function* () { yield { say: 's2_log_wait' }; };
  const sea0 = X.s2_sea_enter; X.s2_sea_enter = function* (w) {
    const f = w.G.flags, near = Math.hypot(w.player.x - 61.5 * T, w.player.y - 12.8 * T) < 150; if (ours(f) && near && f.ev_log_line) { const n = w.find('s2_friend', 'log'); if (n) n.gone = true; if (!f.plate_done) { w.add({ kind: 'npc', sprite: 'log', name: 'log_door', x: 59.4 * T, y: 13.4 * T, dir: 3, talk: 's2_log_wait' }); return; }
      if (!f.ev_log_door) { w.set('ev_log_door'); const m = w.add({ kind: 'npc', sprite: 'log', name: 'log_door', x: 59.8 * T, y: 12.6 * T, dir: 3, talk: null }); m.rowAnim = 'act_right'; w.look(61 * T, 12.4 * T, 1.45); yield .8; yield { say: 's2_log_door' }; delete m.rowAnim; if (!f.acid_repaired) { yield .4; yield { say: 's2_log_confess' }; w.set('ev_log_confess'); m.rowAnim = 'sleep'; yield 1.4; } m.gone = true; w.camTo = null; } join(w); return; } yield* sea0(w);
  };
  // 정비소의 고백
  const rep0 = X.s2_repair_enter; X.s2_repair_enter = function* (w) { const f = w.G.flags; if (ours(f) && f.plate_done && !f.greedy_water_done) w.add({ kind: 'npc', sprite: 'log', name: 'log', x: 29.6 * T, y: 8.6 * T, dir: 2, talk: 's2_log_repairshop' }); yield* rep0(w); };
  const aft0 = X.s2_after_ev; X.s2_after_ev = function* (w) { const n = w.find('npc', 'log'); if (n && !w.flag('ev_log_confess')) { w.set('ev_log_confess'); w.look(n.x - 20, n.y - 20, 1.4); yield { say: 's2_log_confess' }; n.rowAnim = 'sleep'; yield 1.8; } yield* aft0(w); if (n) delete n.rowAnim; };
  // 부두: 비추기만 하던 로그가 뛰어든다
  X.s2_log_dive = function* (w, e) { if (!ours(w.G.flags) || w.flag('ev_log_dive')) return; const n = w.add({ kind: 'npc', sprite: 'log', name: 'log', x: 23.4 * T, y: 8 * T, dir: 2, talk: null }); w.set('ev_log_dive'); w.sfx('boss_slam'); w.kick(12); w.look(21 * T, 8.6 * T, 1.3); yield { say: 's2_log_freeze' }; yield* w.walk(n, e.x + 40, e.y + 6, 320, 2); w.fx('splash', n.x, n.y, { n: 20 }); w.sfx('water'); n.gone = true; w.camTo = null; };
  // 잠수함 안
  X.s2_subin_in = function* (w) { const p = w.player, n = w.add({ kind: 'npc', sprite: 'log', name: 'log', x: 11.4 * T, y: 5.6 * T, dir: 3, talk: 's2_subin_talk_ev' }); void n; if (w.acid) { w.acid.x = p.x - 20; } yield .6; yield { say: 's2_subin_in' }; w.toast('로그와 이야기하거나, 의자에 앉아 눈을 붙인다.'); };
  X.s2_subin_talk_ev = function* (w) { if (w.flag('ev_subin_talk')) { yield { say: [{ who: '로그', text: '자라. 내가 본다. 졸리면 깨우마. 내가 졸리면.' }] }; return; } yield { say: 's2_subin_talk' }; w.set('ev_subin_talk'); };
  X.s2_subin_sit = function* (w) { if (!w.flag('ev_subin_talk')) yield* X.s2_subin_talk_ev(w); yield { say: 's2_subin_sleep' }; w.fade = 1; yield 1.4; X.s2_sail(w); };
  void S;
})(globalThis);
