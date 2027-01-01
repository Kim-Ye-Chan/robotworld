// 2섹션 이야기 3: 가라앉은 배, 정비소, 부두, 굴마을, 폭풍의 갑판, 3섹션으로 가는 잠수함
(function (g) {
  'use strict';
  const RW = g.RW, S = RW.State, X = RW.Scripts, S2 = RW.S2, T = 32, L = S2.lines, ask = S2.ask, { f, A, once } = S2, HUES = ['bio', 'water', 'heat', 'light'];

  // ---- 가라앉은 배 ----
  X.s2_wreck_deny = function* () { yield { say: L('', '선체에 구멍이 나 있다. 안은 숨 쉴 데가 없다. 이대로는 들어갈 수 없다.') }; };
  X.s2_wreck_enter_ev = function* (w) { if (!once(w, 'ev_s2_wreck')) return; yield .5; yield { say: 's2_wreck_enter' }; w.autosave = true; };
  X.s2_rescued_meet = function* (w) { const e = w.robots('rescued')[0]; if (!e || e.repaired || e.broken) return; w.look(e.x, e.y, 1.25); yield .4; yield { say: 's2_rescued' }; e.aggro = true; };
  X.s2_pump_ev = function* (w) { yield { say: 's2_pump' }; w.give('pump'); w.G.tool = 'pump'; w.set('has_pump'); w.toast('L을 누르면 빨아들이고, 놓으면 뿜는다. R로 도구를 바꾼다.', 'pump'); w.autosave = true; };
  X.s2_level_ev = function* (w, e) { const low = !w.flag('wreck_low'); w.look(e.x, e.y - 20, 1.2); w.sfx('valve'); w.kick(4); yield .5; w.sfx('water_flow'); const started = w.time; w.temp.wreckTide = { started, low }; for (let i = 0; i < 12; i++) { w.fx('splash', e.x + (w.rng() - .5) * 220, e.y + (w.rng() - .5) * 120); yield .25; } w.set('wreck_low', low); const first = low && !w.flag('wreck_low_once'); if (low) w.set('wreck_low_once'); w.reload(); w.player.z = 0; w.player.fl = null; if (first) { w.look(27.5 * T, 30 * T, 1); yield 1.1; w.sfx('gate_open'); w.kick(4); yield 1; } w.camTo = null; w.toast(first ? '물이 빠졌다. 물에 눌려 있던 계단 아래 문이 열렸다. 이제 닫히지 않는다.' : low ? '배 안의 물이 허리 아래로 빠졌다. 열린 문은 그대로다.' : '물이 다시 찼다. 열린 문은 그대로다. 높은 선반까지 떠오를 수 있다.'); w.autosave = true; };
  X.s2_hatch_ev = function* (w) { w.look(18 * T, 23 * T, 1); w.sfx('gate_open'); yield 1; w.camTo = null; yield { say: L('', '상자가 발판을 눌렀다. 위층 계단 옆에서 격문이 덜컹 열리는 소리가 났다.', '선실로 들어가는 문이다. 계단으로 올라가서 왼쪽이다.') }; w.autosave = true; };
  S2.wreckKey = w => {
    if (w.flag('s2_key_found') || w.flag('s2_key')) return;
    w.set('s2_key_found'); w.sfx('item_get'); w.temp.hint = null;
    w.toast('214호 열쇠를 꺼냈다. 문에 꽂아 돌린다.'); w.autosave = true;
  };
  const finKey = function* (w) {
    if (w.flag('s2_key_found') || w.flag('s2_key')) return;
    yield { say: L('핀', '문이란 거, 손잡이 봤어. 틈으로 들어갔다 올게. …이거지? 반짝이는 거.') };
    S2.wreckKey(w);
  };
  X['fixed:fin'] = function* (w, e) { yield { say: 'fin_fixed' }; if (e.key === 's2_wreck#fin') yield* finKey(w); };
  X.s2_window_ev = function* (w, e) {
    if (w.flag('s2_key')) return;
    if (w.flag('s2_key_found')) {
      if (e) e.unlockAt = w.time;
      w.sfx('clunk'); yield .65;
      w.set('s2_key'); w.sfx('gate_open'); yield .5;
      if (e) w.remove(e); w.autosave = true; return;
    }
    yield { say: 's2_cabin_door' };
    if (w.flag('repaired_s2_wreck#fin')) { yield* finKey(w); return; }
    if (!w.G.items.pump) { w.toast('화물칸에서 창틈에 댈 흡수장치를 찾는다.'); return; }
    w.G.tool = 'pump';
    const option = yield* ask(w, '아론', '열쇠에 흡수장치를 겨눌 수 있겠다.', ['창에 대고 빨아들인다', '직접 L로 조작한다']);
    if (option) { w.toast('깨진 창 쪽으로 L을 누르고 있는다.', 'pump'); return; }
    for (let i = 0; i < 12; i++) {
      if (e) { e.assisted = 3 * (i + 1) / 12; w.fx('suck', e.x, e.y, { tx: w.player.x, ty: w.player.y - 12 }); }
      if (i % 2 === 0) w.sfx('boss_pull', { vol: .25, pitch: 1.4 + i * .04 });
      yield .15;
    }
    S2.wreckKey(w);
  };
  X.s2_chair = function* (w, e) { if (e) { w.look((e.x + w.player.x) / 2, e.y - 26, 1.18); yield .35; } yield { say: L('', w.flag('plate_done') ? '의자는 창 쪽으로 놓여 있다. 앉아 보지는 않았다.' : '창 쪽으로 놓인 의자. 창밖은 바다 밑바닥이다. 누군가 걸어가는 것이 보였을 자리다.') }; w.camTo = null; };
  X.s2_plate_ev = function* (w, e) {
    if (w.flag('plate_done')) { yield { say: L('', '장부의 마지막 줄. “메츄라 산길 끝 집. 라디오 1. 아기가 노래를 좋아한다고 함.”') }; return; } const p = w.player; w.look(e ? (p.x + e.x) / 2 : p.x, p.y - 26, 1.2); yield .35;
    w.temp.dialogueBottom = true;
    const together = A(w), page = RW.DIALOGUE[together ? 's2_plate' : 's2_plate_alone'];
    yield { say: page.slice(0, 1) };
    w.temp.wreckReading = 'photo';
    yield { say: page.slice(1, together ? 3 : 2) };
    w.temp.wreckReading = 'back';
    yield { say: L('', '사진을 뒤집었다. 모서리가 검지 끝에 걸렸다.') };
    if (together) {
      yield { say: page.slice(3, 4) };
      w.temp.wreckReading = 'ledger'; yield { say: page.slice(4, 5) };
      w.temp.wreckReading = null;
      p.dir = 3; w.look(11.2 * T, 36.6 * T, 1.25); yield .55;
      yield { say: page.slice(5) }; w.give('memory_plate');
    } else {
      w.temp.wreckReading = null;
      yield { say: page.slice(2) }; w.toast('압력 밸브를 챙겼다.', 'pressure_valve');
      if (w.flag('took_plate')) w.give('memory_plate');
      w.temp.wreckReading = 'ledger';
      yield { say: L('', '장부에 낯선 이름이 줄마다 있다. “막내, 오늘 전구 둘 배달.” “막내, 넘어짐. 무릎 다시 붙임.”') };
    }
    w.temp.wreckReading = null; w.temp.dialogueBottom = false;
    w.set('plate_done'); w.sfx('boss_rumble'); let roll = 0; yield () => { roll = Math.min(1, roll + RW.DT / 1.35); w.temp.shipTilt = Math.sin(roll * Math.PI) * .065; return roll >= 1; }; w.temp.shipTilt = 0; w.camTo = null; w.toast('배가 기운다. 위쪽 걸쇠가 풀렸다. 갑판 구멍으로 바로 나갈 수 있다.'); w.reload(); w.autosave = true;
  };

  // ---- 정비소 ----
  const pierOk = F => !!((F.acid_repaired && F.acid_taken ? F.plate_restored : F.plate_done) && (!F.hostile || F.power_log_done));
  X.s2_repair_enter = function* (w) { const F = f(w); F.s2_pier_ok = pierOk(F); if (!once(w, 'ev_s2_repair')) return; if (A(w) && F.acid_taken && !F.plate_restored) { yield .3; yield { say: L('정비 로봇', '작은 분은 안쪽 침대에 있습니다. 다 고쳤는데 다 안 고쳐졌어요. 판 자리가 하나 비어서요.') }; } };
  X.s2_pier_deny = function* (w) { const F = f(w); yield { say: L('', F.hostile && F.plate_done ? '부두 문이 잠겨 있다. 바다 북서쪽에서 불빛이 깜박인다. 이쪽을 부르는 것 같다.' : A(w) && F.acid_taken && F.plate_done ? '어시드를 두고 갈 수는 없다. 안쪽의 정비 로봇에게 기억판을 준다.' : A(w) && F.acid_taken ? '어시드가 아직 누워 있다. 기억판을 찾아와야 한다.' : '잠수함 불이 꺼져 있다. 모자란 밸브를 가라앉은 배에서 찾아와야 한다.') }; };
  X.s2_workbench = function* (w) { RW.Menus.open(w, 'bench'); };
  X.s2_mechanic_ev = function* (w) {
    const F = f(w), p = w.player; if (F.hostile) { yield { say: L('', '작업대 밑에서 누가 숨을 참고 있다. 로봇은 숨을 쉬지 않는데도.') }; return; } if (!A(w)) { yield { say: L('정비 로봇', '작업대는 왼쪽이에요. 밸브만 있으면 도구를 단단하게 하실 수 있어요. 저는 로봇만 만지거든요.') }; return; }
    if (F.plate_restored) { const n = yield* ask(w, '정비 로봇', '에너지를 바꿔 드릴까요? 몇 번이고 됩니다. 마음은 바뀌라고 있는 거라서요.', ['그대로 둔다', '초록. 바이오', '파랑. 물', '빨강. 열', '노랑. 빛']); if (n > 0) { for (const k of HUES) delete F['acid_energy_' + k]; F['acid_energy_' + HUES[n - 1]] = true; w.sfx('repair_done'); w.toast('가슴의 색이 바뀌었다.'); } return; }
    if (!S.count(w.G, 'memory_plate')) { yield { say: L('정비 로봇', '판이요, 손바닥만 한 거. 있을 만한 데는 가라앉은 배뿐이래요.') }; return; }
    const e = w.find('s2_acid_down', 'acid_table');
    if (!e) { yield { say: L('정비 로봇', '기억판은 맡겨 둔 로봇에게만 끼울 수 있어요.') }; return; }
    w.look(25.3 * T, 6.9 * T, 1.35);
    yield* w.walk(p, 24.8 * T, 8.4 * T, 120, 3);
    p.dir = 1;
    p.sceneSeat = true;
    yield { say: 's2_acid_insert' };
    w.temp.plateInsert = 'waiting';
    w.temp.hint = 'E · 기억판 끼우기';
    e.insert = 0;
    yield () => w.input.pressed.includes('act');
    w.temp.plateInsert = null;
    w.temp.hint = null;
    S.takeItem(w.G, 'memory_plate');
    yield () => { e.insert = Math.min(1, e.insert + RW.DT / .65); return e.insert >= 1; };
    delete e.insert;
    w.sfx('clunk');
    yield .35;
    e.lit = true;
    w.sfx('acid_repair');
    yield .55;
    yield () => { e.tilt = Math.max(0, e.tilt - RW.DT * 2); return e.tilt <= 0; };
    yield .5;
    yield { say: 's2_acid_back' };
    F.plate_restored = true;
    p.sceneSeat = false;
    w.remove(e); w.joinAcid(e.x, e.y + 6); w.acid.form = 'script'; w.acid.dir = 0; w.camTo = null; w.add({ kind: 's2_silence', x: p.x, y: p.y });
  };
  // 몇 초의 침묵: 조작을 빼앗지 않는다. 움직이면 대화가 이어진다
  RW.Things.define('s2_silence', { update(e, w) { const p = w.player; if (e.t > 1 && (p.moving || p.atk || p.z > 0 || (w.input && w.input.pressed.length)) || e.t > 9) { e.gone = true; w.run('s2_after_ev'); } } });
  X.s2_after_ev = function* (w) {
    const F = f(w); w.look(w.acid.x, w.acid.y - 14, 1.45); yield .3; yield { say: 's2_acid_back_after' }; if (!F.knows_plate) { yield { say: RW.DIALOGUE.s2_nameplate.filter(l => !l.who) }; F.knows_plate = true; } yield .3; yield { say: 's2_name_choice' }; F.name_chosen = true; yield .4; yield { say: 's2_energy' }; if (!HUES.some(k => F['acid_energy_' + k])) F.acid_energy_light = true;
    w.acid.form = 'walk'; w.acid.trail = []; w.sfx('repair_done'); w.fx('repaired', w.acid.x, w.acid.y - 16); F.s2_pier_ok = true; w.G.hp = w.G.maxHp; w.toast('남쪽 부두에 잠수함이 있다.'); w.autosave = true;
  };

  // ---- 부두 ----
  X.s2_pier_enter = function* (w) {
    const F = f(w); if (F.greedy_water_done || F.power_log_done && F.ev_s2_watch) return;
    if (F.power_log_done) { F.ev_s2_watch = true; const c = w.add({ kind: 's2_deco', x: 15 * T, y: 15 * T, z: 20, art: 'capsule_sea' }); w.look(c.x, c.y - 10, 1.3); yield .8; yield { say: 's2_greedy_watch' }; w.sfx('capsule'); c.gone = true; return; }
    const p = w.player, e = w.robots('greedy_water')[0];
    if (!e) return;
    yield* w.walk(p, 14.2 * T, 6.4 * T, 110, 3);
    if (!S.count(w.G, 'pump')) { w.give('pump'); w.set('has_pump'); }
    w.look(e.x + 26, e.y - 42, 1);
    w.sfx('boss_rumble');
    yield .25;
    w.fx('splash', e.x, e.y, { n: 10 });
    yield { say: 's2_greedy_drain' };
    e.hidden = false;
    for (const [size, sink] of [[0, 64], [0, 32], [1, 44], [1, 20], [2, 20], [2, 0]]) {
      e.size = size;
      e.sprite = RW.Robots.get('greedy_water').sprite(e);
      e.sinkUnder = sink;
      w.fx('splash', e.x + (w.rng() - .5) * 54, e.y, { n: 9 });
      w.kick(size + 1);
      yield .16;
    }
    const log = yield* X.s2_log_arrive(w, e);
    yield { say: 's2_greedy_intro' };
    if (log) yield* X.s2_log_dive(w, e, log);
    w.camTo = null;
    w.G.tool = 'pump';
    yield* X.s2_greedy_begin(w);
  };
  X.s2_pier_stay = function* () { yield { say: L('', '물이 문을 막았다. 여기서 끝을 봐야 한다.') }; };
  X.s2_vending_ev = function* (w) {
    const G = w.G, F = f(w); if (!F.hostile && S.count(G, 'sea_badge') && S.count(G, 'watch') && !F.skipped_island && (G.record && (G.record.endings || []).length)) { const n = yield* ask(w, '', '투입구 대신 방문증을 대는 자리가 있다. 옆에 시계 모양의 홈.', ['대 본다', '그만둔다']); if (n !== 0) return; yield { say: 's2_vending' }; F.skipped_island = true; w.give('invitation'); w.toast('잠수함의 항로가 우회로로 바뀌었다.'); w.autosave = true; return; }
    yield { say: L('', F.skipped_island ? '차표는 이미 나왔다. 화면에 “무서워해도 됩니다”.' : '자동판매기. “방문증과 시각을 보여 주세요.” 시각을 보여 달라니.') };
  };
  function* subBoard(w, boat, withLog) {
    if (!boat) return;
    const p = w.player, x = boat.x - 8, y = boat.y - 56;
    w.look(boat.x, boat.y - 46, 1.06);
    const log = w.find('npc', 'sub_log');
    if (!boat.hatch) { boat.hatch = true; w.sfx('gate_open'); }
    if (log) { yield* w.walk(log, x + 10, y + 1, 110, .5); w.remove(log); }
    yield* w.walk(p, x, y, 100, 2.5);
    if (w.acid) { w.acid.form = 'script'; yield* w.walk(w.acid, x - 6, y + 4, 110, 1.3); }
    boat.riders = ['aaron', w.acid && 'acid', withLog && 'log'].filter(Boolean);
    boat.hatch = false;
    w.temp.transportRiders = true;
    w.sfx('clunk'); yield .35;
    w.sfx('water_flow');
    let t = 0, pulse = 0;
    yield () => {
      t += RW.DT; pulse -= RW.DT;
      boat.sinking = Math.min(1, t / 1.1);
      if (pulse < 0) { pulse = .11; w.fx('bubble', boat.x + (w.rng() - .5) * 70, boat.y - 13, { n: 3 }); }
      return t >= 1.1;
    };
  }
  X.s2_sub_ev = function* (w, boat) {
    const F = f(w), ship = boat || w.find('s2_sub');
    if (!ship || !F.greedy_water_done && !F.power_log_done) return;
    const withLog = F.repaired_log && F.ev_log_home && !F.skipped_island;
    if (!ship.boardReady) {
      const pick = yield* ask(w, '', '잠수함에 오르면 한동안 바다로 돌아오지 못한다.', ['탄다', '아직']);
      if (pick !== 0) return;
      ship.hatch = true; ship.boardReady = true;
      w.look(ship.x - 11, ship.y - 54, 1.08); w.sfx('gate_open');
      if (withLog) {
        w.add({ kind: 'npc', sprite: 'log', name: 'sub_log', x: ship.x + 25, y: ship.y - 65, dir: 2 });
        yield { say: 's2_log_board' };
      }
      w.camTo = null; w.toast('널빤지를 따라 열린 뚜껑 앞으로 간다.'); return;
    }
    yield* subBoard(w, ship, withLog);
    if (withLog) { w.sfx('rev'); w.travel('s2_subin', 'door'); return; }
    if (!F.skipped_island) yield { say: 's2_sub_leave' };
    w.sfx('rev'); yield* X.s2_sail(w);
  };
  X.s2_sail = function* (w) {
    const F = f(w), G = w.G;
    // G2: 손을 내민 로봇을 끝까지 뿌리쳤는가
    if (F.hostile && !(F.broke_track && F.power_log_done && S2.K(G, 'sea') >= 4)) delete F.hostile; F.g2_checked = 1; F.section2_done = true; F.cleared_section_2 = true; const to = F.skipped_island ? 4 : 3, next = RW.SECTIONS[to]; if (next && next.start) {
      if (to === 3 && !F.ev_s3_wreck_played) {
        w.sfx('alarm'); w.kick(7); if (w.map.id === 's2_subin') w.temp.shipTilt = -.065;
        w.fade = w.map.id === 's2_subin' ? .2 : .9;
        yield { say: 's3_wreck_cut' };
        w.sfx('explode'); w.kick(11); w.fade = 1; yield .5;
        w.set('ev_s3_wreck_played');
      }
      G.section = to; w.travel(next.start.map, next.start.spawn); return;
    }
    w.emit({ scene: 'ending_sub' }); w.autosave = true; w.emit({ chapterEnd: 2 });
  };

  // ---- 굴마을 ----
  X.s2_burrow_enter_ev = function* (w) { if (!w.flag('zone_burrow')) { yield .4; yield { say: 's2_burrow_enter' }; w.set('zone_burrow'); w.autosave = true; } };
  X.s2_burrow_ev = function* (w) { const F = f(w); if (F.s2_stove_done) { yield { say: L('굴마을 촌장', '달아. 아직도 달아. 탁탁 소리까지 달아.') }; return; } yield { say: 's2_burrow_stove' }; if (!S.count(w.G, 'brick_cookie')) return; const n = yield* ask(w, '', '벽돌과자를 난로에 넣을까?', ['넣는다', '아깝다']); if (n !== 0) return; S.takeItem(w.G, 'brick_cookie'); w.sfx('fire'); w.fx('spark', 14 * T, 11.4 * T, { n: 16 }); yield .6; yield { say: 's2_burrow_thanks' }; F.s2_stove_done = true; w.give('suitcase'); w.autosave = true; };
  const MOLE = ['위에서 유리를 닦는 소리가 나. 하루 세 번. 우린 그걸 시계로 써.', '여기선 아무도 뛰지 않아. 머리를 박거든.', '우물에 뭘 부으면 뭐가 올라온대. 소를 본 애가 그렇게 말했어. 본 적은 없대.'];
  X.s2_mole_ev = function* (w, e) { e.n = e.n === undefined ? Math.floor(e.x / 97) : e.n + 1; yield { say: L('두더지 로봇', MOLE[e.n % 3]) }; };
  X.s2_well_ev = function* (w) { if (w.flag('egg4')) { yield { say: L('', '우물 바닥에 하얀 것이 조금 남았다.') }; return; } if (!S.count(w.G, 'milk')) { yield { say: L('', '우물. 두레박에 “우유 환영”이라고 적혀 있다. 이유는 적혀 있지 않다.') }; return; } const n = yield* ask(w, '', '우유를 부을까?', ['붓는다', '그만둔다']); if (n !== 0) return; S.takeItem(w.G, 'milk'); w.sfx('water'); w.fx('splash', w.player.x, w.player.y - 20); yield { say: 's2_burrow_well' }; w.set('egg4'); w.give('milk', 5); w.autosave = true; };

  // ---- 폭풍의 갑판 ----
  X.s2_deck_enter = function* (w) { const e = w.robots('power_log')[0]; if (!e || e.broken) return; w.look(e.x, e.y, 1.15); yield .6; yield { say: 's2_deck_intro' }; for (let i = 0; i < 4; i++) { w.sfx('electric'); w.kick(6); w.fx('spark', e.x, e.y - 40, { n: 16 }); yield .22; } e.aggro = true; w.toast('땅에 내려앉은 동안만 닿는다. 기둥이 미사일을 막는다.'); };
  X.s2_deck_retry = function* (w) { const e = w.robots('power_log')[0]; if (!e || e.broken) return; yield .5; e.aggro = true; };
  X['broke:power_log'] = function* (w, e) { w.look(e.x, e.y, 1.4); w.emit({ music: null }); yield { say: 's2_deck_end' }; const F = f(w); F.power_log_done = true; F.s2_pier_ok = true; w.G.hp = w.G.maxHp; yield .6; w.travel('s2_repair', 'west'); w.autosave = true; };
})(globalThis);
