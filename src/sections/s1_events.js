// 1섹션 이벤트: 오두막, 숲, 마을, 터널, 바다. yield 숫자=초, {say}=대사, 함수=참이 될 때까지
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, S = RW.State, X = RW.Scripts, has = id => !!RW.DIALOGUE[id];
  RW.registerSection(1, { n: 1, name: '메츄라 숲에서 바다까지', enemies: ['secon', 'terby', 'firut', 'toyrup', 'prat', 'construp', 'dicker', 'spanner'], start: { map: 'cabin', spawn: 'start' } });
  RW.Objective = G => { const f = G.flags; if (f.section1_done && RW.goalOf && RW.goalOf(G)) return RW.goalOf(G); if (f.met_bioment && f.ev_bio_village && !f.bioment_test_done && !f.broke_bioment) { const n = RW.Scripts.bioLeft(G); return n ? `마을의 아픈 로봇을 돌본다. (${n}대 남음)` : f.ev_bio_supper ? '열세 그루 길을 지나 터널로 간다.' : '마을 북동쪽, 터널로 가는 길목으로 간다.'; } if (!f.acid_decided) return '어시드를 살펴본다.'; if (!f.got_gear) return '두루마기와 공구상자를 챙긴다.'; if (!f.met_bioment) return '숲길을 따라 북쪽으로 간다.'; if (!f.seen_village) return '숲 북쪽 끝, 로봇 마을로 간다.'; if (!f.bioment_test_done) return '마을에서 바이오먼트를 만난다.'; if (!f.greedy_earth_done) return '마을 북동쪽 지하터널을 지나 바다로 간다.'; return '바다로 내려간다.'; };
  // 로봇 등장 장면: 그 로봇을 비추고 말을 들은 뒤 덤벼든다. 첫 로봇이면 고장 읽는 법을 알려 준다
  const meet = (id, scene, zoom = 1.3) => { X[id + '_meet'] = function* (w) { const e = w.robots(id)[0]; if (!e || e.repaired || e.broken) return; w.look((e.x + w.player.x) / 2, (e.y + w.player.y) / 2 - 16, zoom); yield .7; yield { say: scene || id + '_meet' }; if (!w.flag('ev_first_read') && id !== 'dinosor') { w.set('ev_first_read'); yield { say: 'acid_first' }; } e.aggro = true; e.t = 0; }; };
  for (const id of ['secon', 'terby', 'firut', 'dinosor']) meet(id); meet('construp', 'village_construp'); meet('dicker', 'village_dicker'); meet('prat', 'village_prat'); meet('spanner', 'tunnel_spanner');

  // ---- 오두막 ----
  X.cabin_enter = function* (w) { if (w.flag('ev_wake')) return; w.set('ev_wake'); w.set('bed_time'); S.addItem(w.G, 'power_coil'); w.sfx('radio'); w.look(150, 180, 1.35); yield 1; yield { say: 'wake' }; };
  X.look_cups = function* (w) { yield { say: w.flag('saw_cups') && has('look_cups2') ? 'look_cups2' : 'look_cups' }; w.set('saw_cups'); };
  X.cabin_deny = function* (w) { yield { say: w.flag('got_gear') ? 'hut_leave_acid' : 'hut_leave_block' }; };
  X.gear = function* (w) { yield { say: 'gear' }; w.set('got_gear'); w.give('wrench', 1, true); w.give('robe', 1, true); for (const k of ['toolbox', 'wrist_tag', 'radio', 'fourth_cup']) S.addItem(w.G, k); w.sfx('item_get'); w.toast('공구상자, 멍키 스패너, 두루마기', 'wrench'); w.autosave = true; };
  RW.Things.define('acid_seat', { solid: [-15, -12, 30, 14], init(e) { e.rad = 14; }, usable: (e, w) => ({ label: '어시드 살펴보기', r: 4, use: () => w.run('acid_seat', e) }) });
  X.acid_seat = function* (w, e) {
    const f = w.G.flags; w.look(e.x, e.y - 10, 1.5);
    if (!f.saw_plate) { yield { say: 'look_acid_plate' }; f.saw_plate = true; } // 뒤 섹션이 읽는다. 고친 뒤에는 볼 자리가 없으니 처음에 보인다
    if (f.acid_decided && !S.count(w.G, 'power_coil')) { yield { say: 'acid_return_nocoil' }; return; }
    if (f.acid_left && f.seen_forest) yield { say: 'acid_return' }; else if (f.acid_decided) yield { say: 'acid_return' }; else yield { say: 'acid_choice' };
    const last = w.lastScene; if (last !== 'acid_repairing') { if (f.acid_left && !f.acid_decided) { f.acid_decided = true; S.addItem(w.G, 'receipt'); w.autosave = true; } return; }
    // 첫 수리: E를 누르고 있으면 채워지고, 떼면 처음부터
    f.acid_fixing = true; e.fix = 0; e.act = 'exposed'; w.temp.hint = 'E를 누르고 있기'; let tick = 0;
    yield () => { const on = w.input.held.act; if (on) { e.fix += RW.DT / 1.7; const n = Math.floor(e.fix * 12); if (n !== tick) { tick = n; w.sfx('repair_tick', { pitch: .8 + e.fix * .8 }); w.fx('spark', e.x + 4, e.y - 22, { n: 4 }); } } else { if (e.fix > .05) w.sfx('repair_break'); e.fix = 0; tick = 0; } return e.fix >= 1; };
    delete f.acid_fixing; w.temp.hint = null; S.takeItem(w.G, 'power_coil'); w.sfx('acid_repair'); w.fx('repaired', e.x, e.y - 20); e.wake = w.time; yield .9; const back = !!f.acid_left;
    yield { say: back ? 'acid_return_fixed' : 'acid_repaired' }; f.acid_repaired = true; delete f.acid_left; f.acid_decided = true; if (!S.count(w.G, 'receipt')) S.addItem(w.G, 'receipt'); w.remove(e); w.joinAcid(e.x, e.y); w.toast('어시드와 함께 간다. Q로 주변의 시간을 늦춘다.', 'acid'); w.autosave = true;
  };

  // ---- 숲 ----
  X.forest_enter = function* (w) { if (w.flag('ev_forest')) return; w.set('ev_forest'); yield .4; yield { say: 'forest_start' }; };
  X.clod_first = function* (w) { yield { say: 'clod_first' }; w.toast('J 공격 · K 방어 · Space 점프'); };
  X.forest_bioment = function* (w) {
    if (w.flag('met_bioment')) return; const p = w.player, b = w.add({ kind: 'npc', sprite: 'bioment', name: 'bioment', x: p.x + 250, y: p.y - 40, talk: null, dir: 2 }); w.look(p.x + 60, p.y - 20, 1.3); yield .5;
    yield* w.walk(b, p.x + 74, p.y - 8, 80); b.dir = 2; p.dir = 3; yield { say: 'forest_bioment' }; w.set('met_bioment'); w.give('redbean_bread', 1); w.give('milk', 1); w.G.hp = w.G.maxHp; w.fx('heal', p.x, p.y - 20); w.sfx('heal'); yield .5; b.dir = 0; b.talk = 'forest_bioment_again'; w.autosave = true;
  };
  X['fixed:secon'] = function* (w) { yield { say: 'secon_fixed' }; };
  X['fixed:terby'] = function* (w, e) { yield { say: 'terby_fixed' }; const d = w.find('gate', 'swollen'), gx = d ? d.x : e.x, gy = d ? d.y : e.y; w.look(gx, gy, 1.2); if (Math.hypot(e.x - gx, e.y - gy) < 500) yield* w.walk(e, gx - 30, gy + 34, 130, 5); w.set('forest_gate'); if (d) { d.open = true; w.unblock(d); d.k = 1; } w.sfx('gate_open', { vol: .5 }); yield .9; w.reload(); };
  X['fixed:dinosor'] = function* (w, e) { S.takeItem(w.G, 'tarp'); yield { say: 'dinosor_fixed' }; const q = { x: 17 * 32, y: 29.4 * 32 }; w.look(q.x, q.y, 1.2); yield* w.walk(e, q.x - 50, q.y + 10, 70, 7); w.sfx('drill'); w.kick(5); w.fx('dirt', q.x, q.y, { n: 30 }); yield .8; w.add({ kind: 'chest', x: q.x, y: q.y, id: 'fossil', item: ['heart_screw', 'bent_plate'], bits: 20 }); yield { say: 'dinosor_dig' }; };

  // ---- 마을 ----
  X.village_enter = function* (w) {
    const f = w.G.flags; if (!f.ev_village) { f.ev_village = true; yield .4; yield { say: 'village_arrive' }; yield* X.village_neck(w); }
    if (f.repaired_secon && !f.ev_delivery) { f.ev_delivery = true; const p = w.player, s = w.add({ kind: 'npc', sprite: 'secon', name: 'secon', x: p.x + 220, y: p.y - 60, talk: 'secon_ride' }); w.look(p.x + 40, p.y, 1.25); yield* w.walk(s, p.x + 40, p.y - 6, 210); w.sfx('bonk', { vol: .4 }); yield { say: 'secon_delivery' }; w.give('cream_bread', 1); }
  };
  // 마을을 떠나는 관문. 바이오먼트를 만나고, 마을 일을 거든 뒤에야 떠날 수 있고, 문 앞에서 바이오먼트가 막아선다
  const HELP = ['toyrup', 'firut', 'prat', 'dicker', 'construp', 'dinosor'];
  X.bioLeft = G => Math.max(0, (G.flags.acid_repaired ? 2 : 1) - HELP.filter(k => G.flags['repaired_' + k] || G.flags['broke_' + k]).length);
  X.tunnel_deny = function* (w) {
    const f = w.G.flags, p = w.player; if (!f.ev_bio_village) { yield { say: has('tunnel_deny') ? 'tunnel_deny' : [{ who: '아론', text: '바이오먼트가 마을에 들르라고 했지. 만나고 가자.' }] }; return; } if (X.bioLeft(w.G)) { yield { say: 'tunnel_early' }; return; }
    if (f.broke_bioment) return; w.fade = 0; yield { say: 'bio_supper_call' }; w.set('ev_supper_on'); w.fade = 1; yield .6; w.fade = 0; w.travel('home_bio', 'door');
  };
  // 떠나기 전날 저녁. 먹고, 묻고, 하룻밤을 잔다
  X.bio_supper = function* (w) {
    const f = w.G.flags; if (!f.ev_supper_on || f.ev_bio_supper) return; const p = w.player, b = w.add({ kind: 'npc', sprite: 'bioment', name: 'bio_cook', x: 5.6 * 32, y: 6.6 * 32, talk: null, dir: 0 }); w.emit({ music: 'village_night' }); w.map.dark = .3; yield .4; yield* w.walk(p, 9 * 32, 9.6 * 32, 110, 4); p.dir = 1; w.look(9 * 32, 8 * 32, 1.35); b.x = 9 * 32; b.y = 6.6 * 32; yield { say: 'bio_supper_1' }; yield { say: 'bio_supper_ask' }; yield { say: 'bio_supper_2' }; w.set('bio_shoulder_seen'); w.sfx('heal'); w.G.hp = w.G.maxHp;
    w.fade = 1; w.emit({ music: null }); yield 1.4; yield { say: 'bio_supper_night' }; yield .6; w.remove(b); w.map.dark = 0; w.set('ev_bio_supper'); p.x = 13 * 32; p.y = 9.6 * 32; p.dir = 0; w.fade = 0; w.camTo = null; yield .6; yield { say: 'bio_supper_morning' }; if (!S.count(w.G, 'basket')) S.addItem(w.G, 'basket'); w.give('redbean_bread', 2); w.toast('마을 북동쪽, 터널로 가는 길이 열렸다.'); w.autosave = true;
  };
  X.radio_call = function* (w, c) { yield* RW.callScript(w, c); };
  // 열세 그루 길
  X.s1_road_enter = function* (w) { if (w.flag('ev_road_in') || w.flag('bioment_test_done')) return; w.set('ev_road_in'); yield .6; yield { say: 's1_road_in' }; };
  X.s1_road_mid = function* (w) { w.set('ev_road_mid'); yield { say: 's1_road_mid' }; };
  X.s1_road_near = function* (w) { w.set('ev_road_near'); w.look(w.player.x + 260, w.player.y - 30, 1); yield 1.6; yield { say: 's1_road_near' }; w.camTo = null; };
  X.s1_road_deny = function* () { yield { say: 's1_road_block' }; };
  X.s1_road_retry = function* (w) { const e = w.robots('bioment')[0]; if (e) { w.player.x = e.x - 200; w.player.y = e.y + 100; } };
  X.s1_road_boss = function* (w) {
    const f = w.G.flags, p = w.player, e = w.robots('bioment')[0]; if (!e || e.broken || f.bioment_test_done) return; const again = f.ev_bio_boss; w.emit({ music: null }); yield* w.walk(p, 76 * 32, 15.4 * 32, 90, 6); p.dir = 1; p.aim = -Math.PI / 2; w.look(e.x, e.y + 50, 1.35); yield again ? .3 : 1; if (!again) { yield* w.walk(e, 76 * 32, 11.2 * 32, 34, 5); w.sfx('stomp'); w.kick(5); } e.dir = 0; yield { say: again ? 'bioment_boss_again' : 'bioment_boss' }; w.set('ev_bio_boss'); w.camTo = null; yield { battle: e };
  };
  X.bioment_pass = function* (w, e) {
    const p = w.player; w.G.hp = w.G.maxHp; w.set('bioment_test_done'); w.emit({ music: 'village_night' }); p.x = 76 * 32; p.y = 14.6 * 32; p.dir = 1; e.aggro = false; e.act = null; w.look(p.x, p.y - 40, 1.5); yield .6; yield { say: 'bioment_boss_end' }; yield* w.walk(e, 71.4 * 32, 11 * 32, 44, 6); e.dir = 3; e.home = { x: e.x, y: e.y }; for (let i = 0; i < 5; i++) { w.fx('leaves', p.x + (w.rng() - .5) * 260, p.y - 120, { n: 6 }); yield .12; } yield { say: 'bioment_boss_bye' }; w.camTo = null; w.emit({ music: null }); w.autosave = true;
  };
  // 값을 매긴 굴
  X.s1_prices_enter = function* (w) { if (w.flag('ev_prices_in') || w.flag('greedy_earth_done')) return; w.set('ev_prices_in'); yield .5; yield { say: 's1_prices_in' }; };
  X.s1_prices_mid = function* (w) { w.set('ev_prices_mid'); w.kick(6); w.sfx('boss_rumble', { vol: .5 }); yield .6; yield { say: 's1_prices_mid' }; };
  X.s1_prices_end = function* (w) { w.set('ev_prices_end'); w.look(52.6 * 32, 9 * 32, 1.5); yield .8; yield { say: 's1_prices_end' }; w.camTo = null;
  };
  X.bioment_talk = function* (w, e) {
    const f = w.G.flags; if (f.broke_bioment) return; if (f.bioment_test_done) { if (w.G.hp < w.G.maxHp) { w.G.hp = w.G.maxHp; w.sfx('heal'); w.fx('heal', w.player.x, w.player.y - 20); } const k = e.mem.n = (e.mem.n || 0) + 1; if (f.greedy_earth_done && !f.ev_bio_after) { f.ev_bio_after = true; yield { say: 'bioment_after' }; return; } if (k > 2 && !e.repaired) { yield* X.bioment_shoulder(w, e); return; } yield { say: k % 2 ? 'bioment_again' : e.repaired ? 'bioment_again3' : 'bioment_again2' }; return; }
    w.look((e.x + w.player.x) / 2, e.y + 10, 1.25); if (!f.ev_bio_village) { f.ev_bio_village = true; yield { say: 'village_bioment' }; } else yield { say: X.bioLeft(w.G) ? 'bioment_wait' : 'bioment_ready' }; w.camTo = null;
  };
  // 부순 수에 따라 물건이 줄지 않게, 가진 장비만 뺀다
  X.medica_talk = function* (w) {
    const f = w.G.flags; if (!f.ev_medica) { f.ev_medica = true; yield { say: 'village_medica' }; } else if (yield* X.medica_oil(w)) { w.temp.med = true; return; } else if (f.greedy_earth_done && !f.ev_medica_after) { f.ev_medica_after = true; yield { say: 'medica_after' }; } else if (!w.temp.med) yield { say: 'village_medica_again' }; else yield { say: 'medica_shop' }; w.temp.med = true;
    const goods = ['redbean_bread', 'cream_bread', 'milk', 'bio_candy', 'bio_choco', 'fried_bug', ...['hood', 'helmet', 'hammer', 'shovel'].filter(i => !S.count(w.G, i) && !S.has(w.G, i))]; const n = f.medica_heart_n || 0; if (n < 3) goods.push({ id: 'heart_up', name: '심장 운동', price: [60, 120, 240][n], desc: '최대 생명력 +1', boost: q => { q.G.flags.medica_heart_n = n + 1; q.G.maxHp++; q.G.hp = q.G.maxHp; }, done: '최대 생명력이 1 늘었다.' }); RW.Menus.open(w, 'shop', { goods, who: 'medica' });
  };
  X.toyrup_meet = function* (w, e) { w.look(e.x, e.y, 1.3); yield { say: 'village_toyrup' }; if (!w.flag('ev_first_read')) { w.set('ev_first_read'); yield { say: 'acid_first' }; } e.aggro = true; yield { say: 'toyrup_near' }; };
  X.toyrup_friend = function* (w, e) {
    if (yield* X.toyrup_gift(w)) return;
    if (w.flag('chest_hill')) { yield { say: (e.mem.n = (e.mem.n || 0) + 1) % 2 ? 'toyrup_again' : 'toyrup_again2' }; return; } yield { say: 'toyrup_spring' }; const p = w.player, q = w.map.spawns.hill, a = { x: e.x, y: e.y }; w.sfx('toy_unwind'); w.sfx('jump'); let t = 0; p.x = a.x; p.y = a.y; p.dir = 3;
    yield () => { t += RW.DT / 1.1; const k = Math.min(1, t); p.x = U.lerp(a.x, q.x, k); p.y = U.lerp(a.y, q.y, k); p.z = Math.sin(k * Math.PI) * 120 + .01; return k >= 1; }; p.z = 0; w.sfx('land'); w.kick(4); w.fx('dust', p.x, p.y, { n: 12 }); if (w.acid) { w.acid.x = p.x - 20; w.acid.y = p.y; w.acid.trail = []; }
  };
  X.hill_down = function* (w) { const p = w.player, a = { x: p.x, y: p.y }, q = RW.Levels.dropAt(w, p.x, w.map.spawns.hill.y + 60, 0, 2) || { x: 29.4 * 32, y: 54.4 * 32 }; let t = 0; w.sfx('jump'); p.dir = 0; yield () => { t += RW.DT / .7; const k = Math.min(1, t); p.x = U.lerp(a.x, q.x, k); p.y = U.lerp(a.y, q.y, k); p.z = Math.sin(k * Math.PI) * 60 + .01; return k >= 1; }; p.z = 0; w.sfx('land'); };
  X.firut_reach = function* (w) { yield { say: 'firut_reach' }; w.set('got_firut_gift'); w.give('hood'); w.G.bits += 15; w.autosave = true; };
  X.prat_valve = function* (w, e) { const prat = w.robots('prat')[0]; if (!prat || prat.broken) return; if (!w.flag('ev_valve')) { w.set('ev_valve'); yield { say: 'prat_valve' }; } w.temp.valves = (w.temp.valves || 0) + 1; w.sfx('water_flow'); w.fx('splash', e.x, e.y); if (w.temp.valves >= 2) { w.look(prat.x, prat.y, 1.2); yield .9; w.fx('splash', prat.x, prat.y); } };
  X['fixed:prat'] = function* (w) { yield { say: 'prat_fixed' }; w.sfx('water_flow'); w.reload(); w.give('bio_candy', 2); if (!w.flag('ev_vine')) { w.set('ev_vine'); yield { say: 'prat_vine' }; } };
  X['fixed:construp'] = function* (w) { yield { say: 'construp_fixed' }; if (!S.count(w.G, 'hammer') && !S.count(w.G, 'power_hammer')) { w.give('hammer'); S.equip(w.G, 'hammer'); } };
  X['fixed:dicker'] = function* (w) { yield { say: 'dicker_fixed' }; w.give('round_stone', 1); };
  X.bench = function* (w) {
    const f = w.G.flags, tune = () => { delete f.wrench_tuned; const old = w.G.weapon; if (S.upgrade(w.G, 'wrench')) { f.wrench_tuned = true; if (old === 'wrench' || !old) S.equip(w.G, 'wrench_tuned'); w.sfx('item_get'); w.toast('손질한 스패너 · 공격 +1', 'wrench'); w.autosave = true; } };
    if (S.count(w.G, 'wrench')) { yield { say: f.acid_repaired ? 'upgrade_bench_acid' : 'upgrade_bench' }; if (f.acid_repaired || f.wrench_tuned) tune(); return; }
    if (S.canUpgrade(w.G, 'robe').ok && !S.forgeOpen(w.G)) { yield { say: 'upgrade_robe' }; S.upgrade(w.G, 'robe'); w.sfx('item_get'); w.toast('덧댄 두루마기 · 방어 +1', 'robe'); w.autosave = true; return; }
    if (S.forgeOpen(w.G) || S.count(w.G, 'robe')) { RW.Menus.open(w, 'bench'); return; } yield { say: 'upgrade_bench_again' };
  };
  X.trio_hello = function* () { yield { say: 'village_trio' }; };
  X.trio_device = function* (w) { const f = w.G.flags; yield { say: 'trio_device' }; if (f.repaired_secon && f.repaired_terby && f.repaired_firut && !f.trio_gift) { yield { say: 'trio_all_fixed' }; f.trio_gift = true; w.give('heart_screw'); w.autosave = true; } else if (f.trio_gift && !f.seek_done) { yield { say: f.seek_on ? 'seek_hint' : 'seek_ask' }; if (!f.seek_on && !w.lastChoice) { f.seek_on = true; w.autosave = true; } } };

  // ---- 터널과 바다 ----
  X.tunnel_enter = function* (w) { const f = w.G.flags; if (!f.ev_tunnel) { f.ev_tunnel = true; yield .4; yield { say: 'tunnel_enter' }; if (f.repaired_construp) { w.look(19 * 32, 14 * 32, 1.1); yield .8; yield { say: 'construp_open' }; } if (f.repaired_dicker) { w.look(7 * 32, 21.6 * 32, 1.2); w.sfx('drill'); w.kick(6); w.fx('dirt', 7 * 32, 22.4 * 32, { n: 30 }); yield .8; yield { say: 'dicker_dig' }; } } };
  X['fixed:spanner'] = function* (w) { yield { say: 'spanner_fixed' }; const x = 27.5 * 32, y = 13 * 32; w.look(x, y, 1.1); yield .6; w.reload(); w.look(x, y, 1.1); w.sfx('gate_open'); w.fx('dust', x, y, { n: 20 }); yield .6; yield { say: 'spanner_bridge' }; };
  X.tunnel_rest = function* (w) { w.look(18 * 32, 14 * 32, 1.4); if (!w.flag('rested')) yield { say: 'tunnel_rest' }; w.set('rested'); w.G.hp = w.G.maxHp; w.sfx('heal'); w.fx('heal', w.player.x, w.player.y - 20); w.toast('푹 쉬었다. 생명력이 가득하다.'); yield .4; w.autosave = true; };
  X.ending_sea = function* (w) { w.look(24 * 32, 17 * 32, 1); yield .8; yield { say: 'ending_sea' }; };
  X.section_end = function* (w) { w.set('section1_done'); w.set('cleared_section_1'); if (RW.s1Gate(w.G)) w.set('hostile'); if (RW.SECTIONS[2] && RW.SECTIONS[2].start) { const s = RW.SECTIONS[2].start; w.G.section = 2; w.travel(s.map, s.spawn); return; } yield { say: 'next_version' }; const p = w.player; p.y -= 40; w.autosave = true; w.emit({ chapterEnd: 1 }); };
})(globalThis);
