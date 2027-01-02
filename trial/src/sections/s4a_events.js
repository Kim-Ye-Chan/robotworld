// 4섹션 하늘 편의 이벤트와 섹션 등록: 부두, 정류장, 미데어랜드, 구름 아래층, 도착 광장
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, S = RW.S4 = RW.S4 || {}, X = RW.Scripts, ST = RW.State, T = 32;
  RW.registerSection(4, { n: 4, name: '하늘과 공장', enemies: ['parron_plaza', 'parron_runway', 'parron_pillow', 'parron_antbee', 'chaiplan', 'chaicar_dock'], start: { map: 's4_port', spawn: 'dock' } });
  const one = (who, text) => ({ say: [{ who, text }] });

  // ---- 부두 ----
  S.portStart = w => { w.G.section = Math.max(4, w.G.section || 0); };
  S.portUpdate = (w, dt) => { const t = w.temp; if (t.s4Alarm > 0) t.s4Alarm -= dt; };
  X.s4_port_enter = function* (w) {
    if (w.player.y < 23 * T) { const id = RW.S4B && RW.S4B.enter; if (id && X[id]) yield* X[id](w); return; }
    if (w.flag('ev_s4_arrive')) return;
    w.set('ev_s4_arrive');
    const p = w.player, ship = w.find('military_ferry');
    const log = w.flag('repaired_log') ? w.add({ kind: 'npc', sprite: 'log', name: 'log', x: p.x - 35, y: p.y + 8, talk: null }) : null;
    w.temp.sunset = .4;
    w.look(p.x + 14, p.y - 49, 1.12); yield .6;
    if (ship && p.x < 24 * T) {
      const a = w.acid;
      if (a) { a.x = p.x - 29; a.y = p.y + 6; a.form = 'script'; }
      yield* w.walk(p, 25.5 * T, 43.45 * T, 100, 2); p.dir = 1;
      if (a) { yield* w.walk(a, p.x - 32, p.y + 5, 125, 1.4); a.form = 'walk'; }
      if (log) yield* w.walk(log, p.x + 34, p.y + 12, 135, 1.5);
    }
    yield { say: 's4_arrive' };
    if (log) { yield* w.walk(log, log.x - 28, log.y - 52, 72, 1.2); w.remove(log); }
    w.temp.sunset = 0; w.camTo = null; w.autosave = true;
  };
  X.s4_buy = function* (w) {
    const G = w.G; if (S.shut(w)) { yield one('', '셔터가 내려와 있다. 틈으로 눈 불빛이 하나 보였다가 꺼졌다.'); return; } if (ST.count(G, 'sky_ticket')) { yield one('매표 로봇', '표를 들고 계시네요. 버스는 저쪽입니다. 저쪽에 하나밖에 없습니다.'); return; }
    const cost = w.flag('s4_rode_bus') ? 20 : 200; if (G.bits < cost) { yield one('매표 로봇', cost + '비트입니다. 모자라시면 부두에서 짐을 나르세요. 저도 그렇게 이 자리에 왔습니다.'); return; }
    yield { say: [{ who: '매표 로봇', text: '스카이버스 표는 ' + cost + '비트입니다. 한 장 드릴까요?', choices: [{ label: '아직 사지 않는다' }, { label: '표를 산다' }] }] };
    if (w.lastChoice !== 1) return;
    G.bits -= cost;
    w.give('sky_ticket');
    yield one('매표 로봇', '버스는 저쪽입니다. 저쪽에 하나밖에 없습니다.');
    w.autosave = true;
  };
  const BOX = [[4.5, 30.6], [6.5, 31], [8.5, 30.6], [10.5, 31], [7.5, 38.6], [11.5, 38.6]];
  X.s4_cargo = function* (w) {
    if (w.flag('s4_cargo_paid')) { yield one('부두 감독', '오늘 짐은 끝. 내일 짐은 내일의 무릎으로.'); return; } if (w.temp.job && w.find('s4_box')) { yield one('부두 감독', '노란 바닥까지 밀기만 해. 구석에 끼었으면 다시 놓아 주지.'); for (const e of w.ents) if (e.kind === 's4_box' && !e.done) { w.unblock(e); e.x = e.x0; e.y = e.y0; e.block = { x: e.x - 13, y: e.y - 18, w: 26, h: 18, owner: e }; w.addBlock(e.block); } return; }
    yield one('부두 감독', '상자 여섯 개를 노란 바닥 안으로 밀어 넣어. 200비트. 허리 쓰지 말고.'); w.temp.job = true; w.temp.boxes = 0; for (const [x, y] of BOX) w.add({ kind: 's4_box', art: 'cargo_box', x: x * T, y: y * T, x0: x * T, y0: y * T }); w.sfx('rubble'); w.toast('상자를 민다. 걸리면 감독에게 다시 말을 건다.');
  };
  X.s4_cargo_done = function* (w) { yield .4; yield { say: 's4_cargo_done' }; w.set('s4_cargo_paid'); w.G.bits += 200; w.sfx('bit'); w.toast('200 비트 획득', 'bit'); w.autosave = true; };
  X.s4_board = function* (w) {
    if (!ST.count(w.G, 'sky_ticket')) { yield one('', '스카이버스. 타려면 표가 있어야 한다. 매표소는 바로 옆이다.'); return; }
    for (;;) {
      yield { say: [{ who: '', text: '버스가 문을 열고 기다린다.', choices: [{ label: '탄다' }, { label: '표를 들여다본다' }, { label: '지금은 타지 않는다' }] }] };
      if (w.lastChoice === 2) return;
      if (w.lastChoice === 0) break;
      yield { say: 'look_s4_ticket' };
      if (w.acid) yield { say: 's4_ticket_acid' };
    }
    ST.takeItem(w.G, 'sky_ticket'); w.set('s4_rode_bus'); w.sfx('charge'); w.look(61.5 * T, 32 * T, 1.3); w.kick(3); yield .9; w.travel('s4_midair', 'bus');
  };

  // ---- 미데어랜드 ----
  S.midairStart = w => {
    const f = w.G.flags; w.G.section = Math.max(4, w.G.section || 0); if (f.ev_s4_drink && !f.repaired_flyin && !f.broke_flyin && !f.attacked_flyin) { const e = w.spawn('flyin', 31 * T, 5 * T); e.state = 'wait'; }
    if (f.attacked_flyin && !f.fighter_done) { const e = w.spawn('jener_fighter', 30 * T, 4 * T); e.state = 'wait'; }
  };
  S.midairUpdate = (w) => { const p = w.player, t = w.temp; if (p.fall && !t.fell) { t.fell = true; const n = w.G.flags.s4_falls = (w.G.flags.s4_falls || 0) + 1; if (n === 1) w.toast('구름 아래 그물이 받아 튕겨 올렸다. 그물 밑에 뭔가 더 있었다.'); else if (n === 2 && !t.duel) w.travel('s4_undercloud', 'fall'); } else if (!p.fall) t.fell = false; };
  X.s4_midair_enter = function* (w) { if (w.flag('ev_s4_midair')) return; w.set('ev_s4_midair'); w.look(31 * T, 28 * T, 1); yield 1; if (w.flag('s4_rode_bus')) yield { say: 's4_wrong_bus' }; else yield one('', '인공지능 배가 구름에 닻을 내렸다. 닻이 걸리는 구름은 처음 봤다. 간판에 미데어랜드라고 적혀 있다.'); w.toast('목이 마르다. 북쪽 전망대에 물 마시는 곳이 있다.'); w.autosave = true; };
  X.s4_wheels_look = function* (w) { if (w.flag('repaired_flyin')) yield* X.s4_wheels_advice(w); else yield one('', '문에 그림이 있다. 바람개비 셋. 셋 다 도는 그림.'); for (const m of w.ents) if (m.kind === 's4_mill') { w.look(m.x, m.y - 20, 1.1); yield .9; } };
  X.s4_sky_shop = function* (w) {
    const G = w.G, own = i => ST.has(G, i); if (!w.flag('ev_s4_shop')) { w.set('ev_s4_shop'); yield one('매점 로봇', '치킨 후라이드와 후라이드 치킨은 다른 겁니다. 매일 설명합니다. 이제 저도 헷갈립니다.'); }
    RW.Menus.open(w, 'shop', { who: 'shop', goods: ['sandwich', 'can', 'fried_chicken', 'steel_burger', 'mud_toast', 'chicken_fried', ...['nipper', 'belt', 'controller'].filter(i => !own(i)), ...['pump', 'hook'].filter(i => !own(i)).map(id => ({ id, price: 100 }))] });
  };
  X.s4_islet_down = function* (w) { yield* S.carry(w, null, 47 * T, 16 * T, 170); };

  // ---- 구름 아래층(z4) ----
  X.s4_under_enter = function* (w) { if (w.flag('zone_undercloud')) return; yield .5; yield { say: 's4_undercloud' }; w.set('zone_undercloud'); S.record(w, 'zones', 'z4'); w.sfx('secret'); w.autosave = true; };
  X.s4_letters = function* (w) { const f = w.G.flags; if (f.s4_letters_done) { yield one('', '\'이륙 금지\'. 위에서 떨어진 것들 사이에 있으니 조금 늦은 말 같다.'); return; } const n = ['a', 'b', 'c'].filter(k => f['s4_letter_' + k]).length; if (n < 3) { yield one('', `간판이 비뚤게 걸려 있다. 글자가 군데군데 빠졌다. 조각을 모으면 읽을 수 있겠다. (${n}/3)`); return; } w.sfx('craft'); yield { say: 'look_s4_letters' }; w.set('s4_letters_done'); w.G.bits += 80; w.toast('80 비트 획득', 'bit'); w.give('wind_cup'); w.autosave = true; };
  X.s4_under_up = function* (w) { const p = w.player; w.sfx('wind'); let t = 0; yield () => { t += RW.DT; p.z = t * 140; return t > 1; }; w.travel('s4_midair', 'under'); };

  // ---- 도착 광장 ----
  X.s4_plaza = function* (w) { w.set('s4_plaza_seen'); w.autosave = true; };
  X.s4_signback = function* (w) { yield { say: 'look_s4_signback' }; w.set('egg6'); S.record(w, 'eggs', 'e6'); };
  X.s4_elevator = function* (w) {
    const p = w.player; if (!w.flag('s4_said_bye')) { const e = w.robots('flyin')[0]; if (e) { w.temp.flyinCtl = true; e.x = p.x + 60; e.y = p.y + 4; e.dir = 2; } w.look(p.x + 20, p.y - 30, 1.3); yield .5; yield { say: 's4_flyin_bye' }; w.set('s4_said_bye'); S.unrent(w); if (e) { let t = 0; yield () => { t += RW.DT; e.z += 110 * RW.DT; return t > 1.2; }; e.gone = true; } w.temp.flyinCtl = false; } else S.unrent(w);
    w.set('s4_city_open'); w.sfx('door'); w.travel('s4_port', 'elevator');
  };
  void U;
})(globalThis);
