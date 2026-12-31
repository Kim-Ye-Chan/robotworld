// 7섹션 이벤트: 로봇이 없는 도시, 폐기장의 문, 지도 밖, 전화, 어긋난 공장. 그리고 이스터에그 1·2와 되감긴 뒤의 흔적(겹쳐 놓기)
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, S = RW.State, X = RW.Scripts, M = RW.Meta, H = RW.S7, D = RW.Things.define, T = 32;
  // 이야기 바깥의 섹션이라 start를 두지 않는다(6섹션이 끝난 뒤 저절로 넘어오면 안 된다)
  RW.registerSection(7, { n: 7, name: '버려진 세계들', enemies: [] });
  const say1 = (id, scene) => { X[id] = function* (w) { if (w.flag(id)) return; w.set(id); yield .5; yield { say: scene }; }; };
  say1('s7_dump_ev', 's7_dump_enter'); say1('s7_fac1_ev', 's7_floor_1'); say1('s7_fac2_ev', 's7_floor_2'); say1('s7_fac3_ev', 's7_floor_3');

  // ---- 로봇이 없는 도시 ----
  X.s7_empty_ev = function* () { yield .8; yield { say: 's7_empty_start' }; };
  X.s7_empty_drain_ev = function* (w) { yield { say: 's7_empty_drain' }; if (w.lastScene === 's7_empty_down') { w.set('s7_from_plaza'); w.travel('s7_dump', 'drain'); } };
  // 유리 아래 그림자: 아론이 다가오면 배수구 쪽으로 조금씩 간다. 헤매는 사람을 위해 60초마다 물방울 소리를 낸다
  D('s7_shadow', { init(e) { e.draw = (b, q) => { const x = Math.round(q.x), y = Math.round(q.y), s = Math.sin(q.t * 6) * (q.go ? 3 : 0); b.globalAlpha = .42; b.fillStyle = '#0b1c3a'; b.beginPath(); b.ellipse(x, y - 10, 8, 15, 0, 0, 6.3); b.ellipse(x, y - 28, 7, 7, 0, 0, 6.3); b.fill(); b.fillRect(x - 6 + s, y, 4, 8); b.fillRect(x + 2 - s, y, 4, 8); b.globalAlpha = 1; }; e.noblock = true; },
    update(e, w, dt) {
      const p = w.player; e.go = false; if (!e.seen && U.dist(e, p) < 130) { e.seen = true; w.run(function* () { w.look(e.x, e.y, 1.2); yield .5; yield { say: 's7_shadow' }; }); return; }
      if (e.seen && !e.end && U.dist(e, p) < 120) { const d = Math.hypot(e.ex - e.x, e.ey - e.y); if (d < 6) e.end = true; else { e.go = true; e.x += (e.ex - e.x) / d * 104 * dt; e.y += (e.ey - e.y) / d * 104 * dt; } }
      e.drip = (e.drip || 0) + dt; if (e.drip > (e.end ? 12 : 60)) { e.drip = 0; const q = e.end ? { x: e.dx, y: e.dy } : e; w.sfx('water', { pan: U.clamp((q.x - p.x) / 300, -1, 1) }); for (let i = 1; i <= 3; i++) w.fx('splash', U.lerp(p.x, q.x, U.dist(p, q) > 200 ? i * .16 : i / 3), U.lerp(p.y, q.y, U.dist(p, q) > 200 ? i * .16 : i / 3)); }
    } });
  // 그림이 보이는 조사 물건(look은 그림을 그리지 않는다)
  D('s7_prop', { solid: [-10, -8, 20, 8], usable: e => ({ label: e.label || '살펴보기', r: e.r || 0, use: w => e.script ? w.run(e.script, e) : w.say(e.scene) }) });
  X.s7_home_door = function* (w) { w.look(w.player.x, w.player.y - 30, 1.3); w.sfx('door'); const how = w.flag('scrap_repaired') ? 'repair' : 'win'; yield .8; w.G.record = M.unlock(w.G.record, how); H.restart(w); };

  // ---- 지도 밖 ----
  D('s7_board', { solid: [-40, -14, 80, 14], init(e, w) { e.art = RW.PROPS.billboard ? 'billboard' : 'stall'; void w; }, usable: (e, w) => ({ label: '광고판', r: 30, use: () => w.say(!H.has(w, 'hack_device') ? 's7_board' : M.ready(w.G.record, w.G.items) ? 's7_board_ready' : 's7_board_fit') }) });
  X.s7_board_ev = function* (w) { if (!M.ready(w.G.record, w.G.items)) { yield { say: 's7_board_fit' }; return; } w.sfx('electric'); w.sfx('teleport'); w.travel('s7_edge', 'in'); };
  X.s7_edge_ev = function* (w) { if (w.flag('s7_edge_seen')) return; w.set('s7_edge_seen'); yield .5; yield { say: 's7_edge' }; };
  X.s7_warp = function* (w, t) { const p = w.player, a = w.acid; w.sfx('teleport', { vol: .5 }); p.x = t.to[0] * T; p.y = t.to[1] * T; p.safe = { x: p.x, y: p.y }; if (a) { a.x = p.x - 16; a.y = p.y; a.trail = []; } w.snapCam(); yield .15; };
  X.s7_edge_take = function* (w, e) { w.look(e.x, e.y, 1.4); yield .4; w.give('world_scrap'); yield { say: 's7_edge_scrap' }; w.set('glitch_active'); w.G.flags.glitch_step = 0; w.remove(e); w.kick(3); };
  X.s7_edge_home = function* (w) { w.travel('cabin', 'door'); yield .1; };
  // 전화와 공장
  X.s7_call_ev = function* (w) { yield .6; w.sfx('alarm', { vol: .4 }); w.look(430, 150, 1.4); yield .8; yield { say: 's7_call' }; w.set('got_call'); w.reload(); w.autosave = true; yield* phone(w); };
  function* phone(w) { yield { say: 's7_phone' }; if (w.lastScene === 's7_phone_go') w.travel('s7_fac1', 'west'); }
  X.s7_phone_ev = phone;
  X.s7_taxi_ev = function* (w) { yield { say: 's7_taxi' }; if (w.lastScene === 's7_taxi_go') w.travel('cabin', 'door'); };
  // 고치기 전 모습: 고칠 수는 없고, 손을 잡으면 덜 떤다
  D('s7_unfixed', { solid: [-10, -8, 20, 9], init(e) { e.dir = 0; e.shake = 1; }, update(e, w, dt) { e.shake = U.approach(e.shake, e.held ? .1 : 1, dt); }, usable: e => ({ label: '손 내밀기', r: 6, use: w => { e.held = true; w.sfx('heal', { vol: .5 }); w.say('s7_hand'); } }) });

  // ==== 겹쳐 놓기 ====
  const phoneArt = (b, e) => { const x = Math.round(e.x), y = Math.round(e.y) - 34; b.fillStyle = '#1d1020'; b.fillRect(x - 9, y - 12, 18, 24); b.fillStyle = '#c0472f'; b.fillRect(x - 7, y - 10, 14, 20); b.fillStyle = '#1d1020'; b.fillRect(x - 11, y - 14, 22, 6); b.fillStyle = '#e8d8b0'; b.fillRect(x - 3, y - 2, 6, 6); };
  H.layer('cabin', (L, f) => {
    const r = L.m.ents.find(e => e.scene === 'look_radio'); if (r) { delete r.scene; r.script = 's7_radio_ev'; r.label = '라디오'; }
    const P = (x, y, o) => L.ent('look', { x, y }, o);
    if (f.m_escape) P(285, 128, { scene: 's7_wall_line', r: 4 }); if (f.m_scar_repair) P(556, 226, { scene: 's7_stamp', r: 6 });
    if (f.m_true) { const c = L.m.ents.find(e => e.script === 'look_cups'); if (c) c.script = 's7_cups_ev'; }
    if (f.glitch_active && f.got_call) L.ent('look', { x: 428, y: 140 }, { script: 's7_phone_ev', label: '전화', r: 6, draw: phoneArt });
  });
  X.s7_radio_ev = function* (w) { const n = w.temp.dial = (w.temp.dial || 0) + 1; if (n === 1) { yield { say: 'look_radio' }; return; } if (n < 5) { w.sfx('radio'); yield { say: n === 2 && RW.DIALOGUE.look_radio2 ? 'look_radio2' : 's7_radio_' + (n - 1) }; return; } w.sfx('radio'); yield { say: w.flag('egg1') ? 's7_radio_5' : 's7_radio_4' }; };
  X.s7_cups_ev = function* (w) { yield* X.look_cups(w); if (!w.flag('s7_cup')) { w.set('s7_cup'); yield { say: 's7_cup_true' }; } };
  // e2: 둥근 돌 다섯을 벽의 홈에. 돌은 터널 곳곳에 하나씩 굴러다니고, 넣은 만큼 남는다
  for (const [map, x, y, n] of [['tunnel_in', 36, 10, 1], ['tunnel_mine', 20, 17, 2], ['tunnel_mine', 11, 29, 3], ['tunnel_rail', 17, 18, 4], ['tunnel_rest', 21, 13, 5]]) H.layer(map, L => { L.ent('pickup', L.at(x, y), { item: 'round_stone', id: 's7_stone' + n }); });
  H.layer('tunnel_rest', L => { const q = L.at(7, 7.6); L.ent('look', q, { script: 's7_holes_ev', label: '벽의 홈', r: 8 }); if (q) L.prop('wall_writing', { x: q.x, y: q.y - 14 }); });
  X.s7_holes_ev = function* (w) {
    if (w.flag('egg2')) { yield { say: 's7_holes_after' }; return; } let n = w.G.flags.egg2_n || 0; if (!n) yield { say: 's7_holes' }; const k = Math.min(5 - n, S.count(w.G, 'round_stone')); if (!k) { w.toast(`빈 홈 ${5 - n}개. 둥근 돌이 있으면 맞을 것 같다.`); return; }
    for (let i = 0; i < k; i++) { S.takeItem(w.G, 'round_stone'); w.G.flags.egg2_n = ++n; w.sfx('clunk'); yield .25; } w.autosave = true; yield { say: n < 5 ? 's7_holes_put' : 's7_holes_done' };
  };
  // 은신했던 자리
  H.layer('forest', (L, f) => { if (!f.m_hiding) return; const q = L.at(31, 73.5); if (!q) return; L.prop('rock_moss', { x: q.x, y: q.y + 26 }); L.ent('look', q, { scene: 's7_hide', r: 4 }); L.ent('pickup', { x: q.x + 16, y: q.y }, { item: 'redbean_bread', id: 's7_hide_food' }); });
  // 수중도시의 배수구 옆에 폐기장에서 올라오는 자리
  H.layer('s2_plaza', L => { const d = L.m.ents.find(e => e.script === 's2_drain'), q = L.at(d ? d.x / T : 42.6, d ? d.y / T + 1.4 : 28.4); if (q) L.m.spawns.s7_drain = { x: q.x, y: q.y, dir: 0 }; });
  if (!X.s2_drain) X.s2_drain = function* (w) { if (w.G.flags.egg3 || M.notebook(w.G.record).eggs[2].found) w.travel('s7_dump', 'drain'); else yield { say: 's7_drain_shut' }; };
  // 부두 끝 광고판과, 어긋난 뒤의 택시
  H.layer('s4_port', (L, f) => { const q = L.at(40, 43); L.ent('s7_board', q, {}); if (q) L.m.spawns.s7_board = { x: 40.35 * T, y: 39.8 * T, dir: 0 }; if (f.glitch_active) { L.ent('s7_prop', L.at(34, 34), { script: 's7_taxi_ev', label: '택시', r: 10, art: 'taxi_sub' }); } });
})(globalThis);
