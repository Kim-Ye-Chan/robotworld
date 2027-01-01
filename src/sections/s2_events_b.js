// 2섹션 이야기 2: 오두막으로 되돌아가 깨우기, 조이니호 마을, 기차, 공기방울 마을, 먼바다, 검문소
(function (g) {
  'use strict';
  const RW = g.RW, S = RW.State, X = RW.Scripts, S2 = RW.S2, T = 32, L = S2.lines, ask = S2.ask, { f, A, once } = S2;
  // E를 누르고 있는 동안 채워지는 짧은 수리(연출 안에서)
  function* holdE(w, e, sec, hint, keep) { let k = 0; w.temp.hint = hint; yield () => { const o = k; if (w.input.held.act) { k += RW.DT / sec; if (Math.floor(k * 10) !== Math.floor(o * 10)) { w.sfx('repair_tick', { pitch: .8 + k * .8 }); w.fx('spark', e.x + 4, e.y - 22, { n: 3 }); } } else k = keep ? Math.max(0, k - RW.DT) : 0; e.fix = k; return k >= 1; }; w.temp.hint = null; }

  // 바다에서 돌아와 어시드를 깨우면 이름부터 묻는다
  const seat0 = X.acid_seat; X.acid_seat = function* (w, e) {
    if ((w.G.section || 1) < 2 || !S.count(w.G, 'power_coil')) { yield* seat0(w, e); return; } const F = f(w); w.look(e.x, e.y - 10, 1.5); e.act = 'exposed'; F.acid_fixing = true; yield* holdE(w, e, 1.7, 'E를 누르고 있기'); delete F.acid_fixing; S.takeItem(w.G, 'power_coil'); w.sfx('acid_repair'); w.fx('repaired', e.x, e.y - 20); e.wake = w.time; yield .9; yield { say: 's2_name_choice_home' };
    Object.assign(F, { acid_repaired: true, acid_decided: true, acid_found: true, name_chosen: true, s2_gone: true, met_track: true, has_phone: true }); if (S.count(w.G, 'memory_plate')) { S.takeItem(w.G, 'memory_plate'); F.plate_restored = true; F.acid_energy_light = true; } delete F.acid_left; if (!S.count(w.G, 'receipt')) S.addItem(w.G, 'receipt'); w.remove(e); w.joinAcid(e.x, e.y); w.toast('어시드와 함께 간다.', 'acid'); w.autosave = true;
  };

  // ---- 조이니호 마을 ----
  X.s2_joini_enter = function* (w) { if (!A(w)) w.set('s2_joini_ok'); if (!once(w, 'ev_s2_joini')) return; yield .4; yield { say: 's2_joini_arrive' }; w.autosave = true; };
  X.s2_joini_fall_ev = function* (w) {
    if (w.flag('acid_found')) return; const p = w.player, e = w.find('s2_acid_down', 'acid_down'); if (!e) return; w.look(e.x + 10, e.y - 24, 1.25); yield .65; w.sfx('fall'); w.kick(3); yield { say: 's2_joini_fall_start' }; yield* w.walk(p, e.x + 34, e.y + 15, 170, 5); p.dir = 2;
    for (const [part, angle] of [['다리 이음새', .66], ['가슴 배선', 0]]) {
      e.fix = 0;
      p.fixing = e;
      yield* holdE(w, e, 1.1, 'E를 누르고 있기 · ' + part, true);
      p.fixing = null;
      w.sfx('repair_done');
      const from = e.tilt ?? 1.45;
      let age = 0;
      yield () => { age = Math.min(1, age + RW.DT / .35); e.tilt = from + (angle - from) * age; return age >= 1; };
    }
    e.fix = 0; e.lit = true; yield .4; yield { say: 's2_joini_fall' }; w.set('acid_found'); w.set('s2_joini_ok'); w.remove(e); w.joinAcid(e.x, e.y); w.camTo = null; w.toast('어시드가 돌아왔다. 아직 온전하지 않다. Q가 짧다.', 'acid'); w.autosave = true;
  };
  X.s2_joini_alone = function* () { yield { say: 's2_joini_alone' }; };
  X.s2_station_deny = function* () { yield { say: L('', '기차는 아직이다. 마을 가운데에서 덜그럭거리는 소리가 들렸다.') }; };
  X.s2_chaiship_meet = function* (w) { const e = w.robots('chaiship')[0]; if (!e || e.repaired || e.broken) return; w.look(e.x, e.y - 10, 1.3); yield .5; yield { say: 'chaiship_meet' }; e.aggro = true; };
  X.s2_exhibit_view = function* (w, e) {
    const p = w.player, t = w.find('s2_friend', 'track'), a = w.acid;
    yield* w.walk(p, e.x, e.y + 28, 85, 1.1); p.dir = 1;
    if (a) { a.form = 'script'; yield* w.walk(a, e.x - 26, e.y + 33, 125, 1.3); a.dir = 1; }
    if (t) { t.scripted = true; yield* w.walk(t, e.x + 26, e.y + 37, 130, 1.5); t.dir = 1; }
    w.look(e.x, e.y - 15, 1.45); w.temp.dialogueBottom = true; yield .35;
    if (e.exhibit === 'plate') yield* X.s2_case(w);
    else if (e.exhibit === 'clock') yield { say: 'look_wreck_clock' };
    else yield { say: L('', '물에 불어 꿰맬 수 없는 단추 셋. 안경 한 벌에는 다리가 하나 없다. 숟가락에는 이름이 긁혀 있다.') };
    if (t) { t.scripted = false; t.trail = []; }
    if (a) { a.form = 'walk'; a.trail = []; }
    w.camTo = null; w.temp.dialogueBottom = false;
  };
  X.s2_read_names = function* (w) {
    w.look(22 * T, 16 * T, 1.45); w.temp.dialogueBottom = true; yield .35;
    if (w.flag('s2_monument_done')) yield { say: L('', '빗물이 글자 사이를 훑고 간다. 새로 새긴 이름에는 아직 돌가루가 남아 있다. 조이 전파사.') };
    else { yield { say: L('', '조이니호. 녹이 앉은 글자마다 빗물이 고였다. 가운데 한 줄만 비어 있다.') }; if (w.flag('plate_done')) yield* X.s2_monument_ev(w); }
    w.camTo = null; w.temp.dialogueBottom = false;
  };
  X.s2_case = function* (w) {
    const F = f(w); if (F.knows_plate) { yield { say: A(w) ? L('', '긁힌 데 없는 명판. ASSIST-D. 옆에 빈자리가 하나 있다.') : 'look_nameplate_again' }; return; }
    if (A(w) && !F.acid_found) { yield { say: L('', '진열장. 배에서 건진 것들. 단추, 안경, 숟가락. 지금은 눈에 들어오지 않는다.') }; return; }
    w.look(w.player.x, w.player.y - 20, 1.5); w.emit({ scene: 's2_plates' }); if (!A(w)) yield { say: 's2_nameplate_alone' }; else if (F.has_phone) yield { say: RW.DIALOGUE.s2_nameplate.filter(l => !l.who) }; else yield { say: 's2_nameplate' }; F.knows_plate = true; w.autosave = true;
  };
  X.s2_monument_ev = function* (w) { const F = f(w); if (F.plate_done && !F.s2_monument_done) { yield { say: 's2_monument_photo' }; F.s2_monument_done = true; w.give('heart_screw'); w.give('sea_badge'); w.autosave = true; } else yield { say: F.s2_monument_done ? L('', '새로 새긴 줄. “조이 전파사.” 글자에 아직 돌가루가 남아 있다.') : 's2_monument' }; };
  X.s2_train_ev = function* (w) {
    if (w.flag('seen_s2_bubble')) { yield 1.2; w.travel('s2_bubble', 'station'); return; } if (A(w) && !w.flag('has_phone')) { yield { say: 's2_track_bye' }; w.set('has_phone'); const t = w.find('s2_friend'); if (t) t.gone = true; }
    S.addItem(w.G, 'seat_ticket'); w.emit({ scene: 's2_train' }); const q = w.find('s2_whale'); let t = 0; const swim = () => { t += RW.DT; q.x = 28 * T - t * 60; }; w.sfx('rev'); yield () => { swim(); return t > 2.5; }; yield { say: 's2_train' }; yield () => { swim(); return t > 9; }; w.travel('s2_bubble', 'station');
  };

  // ---- 공기방울 마을 ----
  X.s2_bubble_enter = function* (w) { if (!once(w, 'ev_s2_bubble')) return; yield .5; yield { say: 's2_bubble_arrive' }; w.toast('남쪽 정류장의 택시가 먼바다로 간다.'); w.autosave = true; };
  X.s2_watergate_return = function* (w) {
    if (!w.flag('s2_wheel') && !w.flag('s2_gate_unlatched')) {
      w.set('s2_gate_unlatched'); w.sfx('gate_open'); yield .35;
    }
    w.travel('s2_bubble', 'gate');
  };
  X.s2_wheel_ev = function* (w, e) { w.set('s2_wheel'); w.look(40.5 * T, 5 * T, 1.1); for (let i = 0; i < 4; i++) { w.sfx('creak', { pitch: .6 + i * .15 }); yield .25; } w.sfx('gate_open'); w.kick(5); yield .8; w.camTo = null; w.give('heart_screw'); w.toast('물문이 열렸다. 이제 헤엄쳐서 먼바다로 나갈 수 있다.'); void e; w.autosave = true; };
  X.s2_map_ev = function* (w) { yield { say: 's2_map_dolphit' }; if (!S2.fixedDolphit(w.G)) { yield { say: L('', '지도를 펴 보니 정말 동그라미뿐이다. 먼바다의 돌핏을 고쳐 본 이라면 읽을 수 있을지도 모른다.') }; return; } if (w.flag('s2_map')) return; const n = yield* ask(w, '지도 장수 돌핏', '진짜 지도는 30비트. 동그라미 안에 점이 하나 있어.', ['산다', '다음에']); if (n !== 0) return; if (w.G.bits < 30) { w.toast('비트가 모자라다.'); return; } w.G.bits -= 30; w.set('s2_map'); w.sfx('item_get'); w.toast('먼바다 남쪽 끝에 점이 찍혀 있다.'); };
  X.s2_vests_ev = function* (w) { const F = f(w), n = [1, 2, 3, 4].filter(i => F['s2_vest' + i]).length; if (F.s2_vest_done) { yield { say: 'rescued_again' }; return; } if (n < 4) { w.set('s2_vest_asked'); yield { say: 's2_rescued_quest' }; if (n) w.toast(`구명조끼 ${n}/4`); return; } yield { say: 's2_rescued_quest_done' }; F.s2_vest_done = true; w.give('heart_screw'); w.autosave = true; };

  // ---- 먼바다 ----
  X.s2_antbee_meet = function* (w) { const e = w.robots('dolphit_antbee')[0]; if (!e || e.repaired || e.broken) return; w.look(e.x, e.y, 1.15); yield .6; yield { say: 'dolphit_antbee_meet' }; e.aggro = true; };
  X['fixed:dolphit_antbee'] = function* (w) { yield { say: 'dolphit_antbee_fixed' }; w.look(14 * T, 11 * T, 1.1); w.sfx('water'); yield .9; w.toast('소용돌이가 풀렸다. 부표로 가는 길이 열렸다.'); };
  X['fixed:dolphit'] = function* (w) { if (!w.temp.dfix) { w.temp.dfix = true; yield { say: 'dolphit_fixed' }; } };
  X.s2_buoy_ev = function* (w) { const F = f(w); if (F.hostile && F.plate_done && !F.power_log_done) { w.travel('s2_night', 'west'); return; } if (F.song_taken) { yield { say: L('', '부표는 조용하다. 물새 하나가 앉았다 간다.') }; return; } w.look(w.player.x, w.player.y - 20, 1.4); w.sfx('radio'); yield { say: 's2_buoy' }; F.s2_buoy_seen = true; if (F.song_taken) w.give('song_reel'); w.autosave = true; };
  X.s2_sea_enter = function* (w) {
    const F = f(w), night = F.hostile && F.plate_done && !F.power_log_done; if (night) { w.map.dark = .5; if (once(w, 'ev_s2_night')) { yield .5; yield { say: L('', '바다가 밤이 되었다. 마을의 불은 하나도 없다. 북서쪽 부표만 이쪽을 보고 깜박인다.') }; } }
    if (!once(w, 'ev_s2_sea')) return; if (F.hostile) { yield { say: L('', '검문소 쪽에서 불빛이 하나 꺼졌다. 아무도 나오지 않는다. 문은 열려 있다.') }; return; }
    const p = w.player; yield .5;
    const stop = yield* ask(w, '수중택시', '먼바다입니다. 바로 내리실 건가요?', ['내린다', '창밖을 더 본다']);
    if (stop === 1) yield { say: L('', '물고기 떼가 창밖의 불빛을 하나씩 가린다. 마지막 한 마리가 지나간 뒤 문이 열린다.') };
    yield* w.walk(p, p.x + 26, p.y - 8, 75, .65);
    if (A(w)) {
      const acid = w.acid;
      if (acid) w.fx('splash', acid.x, acid.y - 14, { n: 9 });
      yield .38; w.set('acid_taken'); w.acid = null;
    }
    const e = w.add({ kind: 's2_deco', sprite: 'log', x: p.x + 155, y: p.y - 34, dir: 2, stride: 0 }); w.look(p.x + 40, p.y - 10, 1.25); yield* w.walk(e, p.x + 60, p.y - 6, 120, 4); yield { say: 's2_log_meet' }; w.travel('s2_glass', 'door');
  };

  // ---- 검문소 ----
  X.s2_check_enter = function* (w) {
    const e = w.robots('log')[0], F = f(w); if (F.hostile && !F.has_suit) { yield { say: L('', '비어 있다. 의자가 아직 따뜻하다. 문고리에 작은 옷이 한 벌 걸려 있다.') }; return; } if (!e || e.repaired || e.broken) return;
    const p = w.player; yield* w.walk(p, 13.5 * T, 11 * T, 120, 3); p.dir = 1; w.look(e.x, e.y + 40, 1.1); yield { say: 's2_log_fight' }; w.toast('빛이 닿는 순간 K로 막아 되받거나, 전투 메뉴에서 ‘말하기’를 고른다.'); e.aggro = true;
  };
  X.s2_check_retry = function* (w) { const e = w.robots('log')[0], F = f(w); if (!e || e.repaired || e.broken) return; F.s2_log_lose = (F.s2_log_lose || 0) + 1; w.player.x = 13.5 * T; w.player.y = 11 * T; if (F.s2_log_lose % 3 === 0) yield { say: L('아론', RW.ROBOTS.log.exposeHintAlone) }; else w.bubble(e, '다시 본다.', 1.4); yield .4; e.aggro = true; };
  X.s2_check_deny = function* () { yield { say: L('로그', '아직 확인이 안 끝났다.') }; };
  const suit = w => { w.set('has_suit'); if (!S.count(w.G, 'diving_suit') && !S.count(w.G, 'super_diving_suit')) { w.give('diving_suit'); S.equip(w.G, 'diving_suit'); } };
  X['fixed:log'] = function* (w, e) { e.rowAnim = 'sleep'; w.look(e.x, e.y - 10, 1.5); w.emit({ music: null }); yield 3; yield { say: 's2_log_end' }; delete e.rowAnim; suit(w); yield .3; yield { say: 's2_log_invite' }; w.G.hp = w.G.maxHp; w.autosave = true; w.fade = 1; yield .5; w.fade = 0; w.travel('s2_loghome', 'door'); };
  X['broke:log'] = function* (w, e) { w.look(e.x, e.y, 1.4); yield { say: 's2_log_broke' }; suit(w); yield { say: A(w) ? L('', '책상 위 접수대장. “작은 고물 로봇, 정비소로. 기억판 자리가 비었음. 짝은 가라앉은 조이니호에 있을 듯.”') : L('', '책상 위 점검표. “잠수함: 압력 밸브 하나 모자람. 같은 것이 가라앉은 조이니호에 있음. 가 보지 않았음.”') }; w.autosave = true; };
  X.s2_suit_door = function* (w, e) { yield { say: L('', '아이 치수의 잠수복이다. 단추에 쪽지가 끼워져 있다. “규정.”') }; suit(w); e.gone = true; w.set('s2_shutters'); yield { say: L('', '책상 위 점검표. “잠수함: 압력 밸브 하나 모자람. 가라앉은 조이니호.” 옆에 작은 글씨. “마을에는 가지 마라.”') }; w.autosave = true; };
})(globalThis);
