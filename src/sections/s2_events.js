// 2섹션 이야기 1: 광장, 가게, 통로, 택시. 어시드와 함께 / 혼자 / 정의 루트의 갈림. 이어서 s2_events_b.js, s2_events_c.js
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, S = RW.State, X = RW.Scripts, S2 = RW.S2, T = 32, L = S2.lines, ask = S2.ask;
  RW.registerSection(2, { n: 2, name: '바닷속, 사라진 어시드', enemies: ['s2_tubes#fin', 'chaiship', 's2_wreck#rescued', 'log'], start: { map: 's2_plaza', spawn: 'north' } });
  const f = S2.f = w => w.G.flags, A = S2.A = w => !!f(w).acid_repaired, once = S2.once = (w, k) => { if (w.flag(k)) return false; w.set(k); return true; };

  X.s2_plaza_enter = function* (w) { if (!once(w, 'ev_s2_arrive')) return; const p = w.player; w.look(p.x + 34, p.y + 78, 1); w.temp.plazaArrival = w.time; yield 1.1; yield { say: 's2_arrive' }; w.look(p.x, p.y, 1.1); yield .3; w.autosave = true; if (f(w).hostile) w.toast('동쪽 통로 앞에 누가 서 있다.'); };
  X.s2_glass = function* (w) {
    if (f(w).hostile) return; if (A(w)) { w.set('s2_gone'); w.acid = null; w.temp.gone = 0; return; } // 아무 알림 없이 사라진다
    yield* fallen(w, 's2_track_alone');
  };
  function* fallen(w, scene) {
    const p = w.player; p.dir = 0;
    const t = w.add({ kind: 's2_deco', sprite: 'track', name: 'track', x: p.x + 120, y: p.y - 16, dir: 2, stride: 0 });
    w.look(p.x + 34, p.y - 27, 1.2);
    w.sfx('fall'); w.kick(3);
    let falling = 0;
    yield () => { falling = Math.min(1, falling + RW.DT / .24); p.sceneTilt = .58 * falling; return falling >= 1; };
    yield* w.walk(t, p.x + 22, p.y - 9, 280, .5);
    t.dir = 2; t.rowAnim = 'act_left'; t.rowFrame = 1;
    yield { say: scene + '_catch' };
    let rising = 0;
    yield () => { rising = Math.min(1, rising + RW.DT / .24); p.sceneTilt = .58 * (1 - rising); return rising >= 1; };
    delete p.sceneTilt;
    t.dir = 0; t.rowAnim = 'joy'; delete t.rowFrame; t.t = 0;
    let hop = 0;
    yield () => { hop = Math.min(1, hop + RW.DT / .42); t.z = Math.sin(hop * Math.PI) * 13; return hop >= 1; };
    t.z = 0; delete t.rowAnim;
    yield { say: scene }; w.set('met_track');
    if (A(w)) { t.gone = true; w.add({ kind: 's2_friend', sprite: 'track', name: 'track', x: t.x, y: t.y }); w.toast('트래크가 함께 간다. 발자국은 동쪽 53번 통로로.'); } else { w.camTo = null; yield* w.walk(t, 12 * T, 26 * T, 190, 4); t.gone = true; } w.autosave = true;
  }
  X.s2_lost_ev = function* (w) { if (w.flag('met_track') || !w.flag('s2_gone')) return; const p = w.player; w.look(p.x, p.y, 1.3); yield { say: 's2_lost' }; w.camTo = null; const q = { x: U.clamp(p.x, 20 * T, 36 * T), y: U.clamp(p.y, 13 * T, 21 * T) }; yield* w.walk(p, q.x, q.y, 190, 5); yield* fallen(w, 's2_track_meet'); };
  X.s2_plaza_deny = function* (w) { if (w.flag('s2_gone')) { yield* X.s2_lost_ev(w); return; } yield { say: A(w) ? L('어시드', '저쪽 유리 바닥, 물고기가 밟혀요. 보고 가요.') : L('', '아직 이 도시를 제대로 보지 못했다. 가운데 유리 바닥이 푸르게 빛난다.') }; };
  // 정의 루트: 트래크가 길을 막는다. 때리면 이어지고, 그냥 지나치면 거기서 끝난다
  X.s2_block = function* (w) { w.set('s2_block_seen'); w.set('met_track'); const e = w.robots('track')[0]; if (!e) return; w.look(e.x - 40, e.y, 1.3); yield .6; yield { say: 's2_track_block' }; };
  X['broke:track'] = function* (w, e) { w.look(e.x, e.y, 1.3); yield { say: 's2_track_down' }; w.set('broke_track'); w.add({ kind: 'look', x: e.x - 24, y: e.y + 16, scene: 'look_trackpage', label: '여행기 한 쪽', art: 'item_escape_plan' }); w.autosave = true; };
  X.s2_seen_ev = function* (w) {
    const n = f(w).s2_seen_n = (f(w).s2_seen_n || 0) + 1; w.temp.alarm = 20; w.sfx('alarm'); w.kick(2); for (const e of w.ents) if (e.kind === 'npc') w.bubble(e, '!', 1.4);
    if (once(w, 'ev_s2_seen')) { yield { say: 's2_seen' }; if (w.acid) yield { say: 's2_seen_acid' }; w.toast('노란 빛 안에서는 K를 누르고 걸으면 얼굴이 가려진다.'); } else w.toast('들켰다. 가게들이 스무 숨 동안 셔터를 내린다.');
    if (n % 3 === 0) { yield .4; w.toast('로봇들이 광장으로 정중히 데려다주었다.'); w.travel('s2_plaza', w.flag('met_track') ? 'east' : 'north'); }
  };
  X.s2_shadow_ev = function* (w, e) { w.look(e.x, e.y, 1.5); yield { say: 's2_shadow_end' }; w.set('egg3'); w.give('watch'); e.gone = true; w.sfx('secret'); w.autosave = true; };
  X.s2_drain = function* (w) { if (w.flag('egg3') && RW.MAPS.s7_dump) { w.travel('s7_dump', 'hole'); return; } yield { say: L('', w.flag('egg3') ? '배수구 뚜껑이 어긋나 있다. 시계를 가까이 대면 초침이 더 빨리 거꾸로 돈다. 아직은 몸이 들어갈 틈이 없다.' : '배수구. 물 내려가는 소리가 한참 뒤에 들린다. 아주 깊다.') }; };
  X.s2_bench = function* (w) { const p = w.player; w.look(p.x, p.y, 1.35); yield 1.6; if (w.acid && !w.temp.bench) { w.temp.bench = true; const n = f(w).s2_bench_n = (f(w).s2_bench_n || 0) % 5 + 1; yield { say: 's2_bench_' + n }; } else { if (w.G.hp < w.G.maxHp) { w.G.hp = Math.min(w.G.maxHp, w.G.hp + 4); w.sfx('heal'); } yield { say: L('', '잠시 앉았다. 물결 그림자가 무릎 위를 지나간다.') }; } };
  X.s2_rest = function* (w) { w.G.hp = w.G.maxHp; w.sfx('heal'); w.fx('heal', w.player.x, w.player.y - 20); w.toast('쉬었다. 생명력이 가득하다.'); yield .4; w.autosave = true; };

  // ---- 가게 ----
  const HEAL = ['hot_scream', 'tube_donut', 'ice_dog', 'brick_cookie', 'pi_pie', 'pepca_cola'], GOODS = { food: ['ice_dog', 'brick_cookie', 'pi_pie', 'hot_scream'], food2: ['tube_donut', 'ice_dog', 'pepca_cola'], gear: ['suitcase', 'fishing_rod', 'brick_cookie'], fishing: ['carpenter_glove', 'fishing_rod', 'suitcase', 'diving_suit', ...HEAL], donut: ['tube_donut', 'hot_scream', 'brick_cookie'] };
  X.s2_shop_talk = function* (w, e) {
    if (w.flag('s2_gone') && !w.flag('met_track')) { yield* X.s2_lost_ev(w); return; } if (w.temp.alarm > 0) { w.toast('셔터가 내려가 있다.'); w.sfx('ui_cancel'); return; }
    if (f(w).hostile && f(w).has_suit) yield { say: L('', '셔터는 내려갔고 물건만 밖에 나와 있다. “돈은 놓고 가세요. 가까이 오지 마세요.”') };
    else if (e.shop === 'donut' && !w.flag('s2_donut_done')) { const n = [1, 2, 3].filter(i => w.flag('s2_donut' + i)).length; if (n >= 3) { yield { say: 's2_donut_done' }; w.set('s2_donut_done'); w.give('tube_donut', 2); w.autosave = true; } else { yield { say: 's2_donut_quest' }; if (n) w.toast(`잡은 도넛 ${n}/3`); } }
    else if (e.shop === 'fishing' && once(w, 'ev_s2_fishing')) yield { say: 's2_shop' };
    const own = i => ['weapon', 'armor'].includes(RW.ITEMS[i].kind) && S.has(w.G, i), goods = GOODS[e.shop].filter(i => RW.ITEMS[i] && !own(i) && (i !== 'diving_suit' || f(w).broke_log)).map(i => i === 'tube_donut' && w.flag('s2_donut_done') ? { id: i, price: Math.ceil(RW.ITEMS[i].price * .75) } : i); RW.Menus.open(w, 'shop', { goods, who: e.name, title: { donut: '도넛 가게', fishing: '낚시 가게' }[e.shop] });
  };

  // ---- 통로와 택시 ----
  X.s2_tubes_enter = function* (w) { if (!once(w, 'ev_s2_tubes')) return; yield .4; yield { say: A(w) ? 's2_tubes_steps' : 's2_tubes_alone' }; w.autosave = true; };
  X.s2_tubes_gap = function* () { yield { say: 's2_tubes_gap' }; };
  const STOPS = [['plaza', '수중도시 광장', 's2_plaza', 'taxi', 'seen_s2_plaza'], ['joini', '조이니호 마을', 's2_joini', 'taxi', 'seen_s2_joini'], ['bubble', '공기방울 마을', 's2_bubble', 'taxi', 'seen_s2_bubble'], ['sea', '먼바다', 's2_opensea', 'taxi', 'seen_s2_opensea'], ['home', '메츄라 산길', 'forest', 'cabin', 'seen_s2_bubble']];
  function* taxiRide(w, e, map, spawn) {
    if (e.direct) { w.sfx('rev'); w.travel(map, spawn); return; }
    const p = w.player, first = !w.flag('ev_taxi_passengers');
    const riders = { acid: !!w.acid, track: !!w.find('s2_friend', 'track') };
    w.look(e.x, e.y - 30, 1.15);
    e.hatch = true;
    w.sfx('gate_open', { vol: .5 });
    yield* w.walk(p, e.x, e.y + 3, 120, 2);
    if (w.acid) {
      const a = w.acid; a.form = 'script';
      yield* w.walk(a, e.x - 8, e.y + 2, 140, 1.3);
    }
    e.hatch = false;
    e.riders = riders;
    e.departing = true;
    w.temp.transportRiders = true;
    w.set('ev_taxi_passengers');
    w.sfx('rev');
    if (first) {
      yield .3;
      yield { say: 's2_taxi_passengers' };
    }
    const start = e.x;
    const end = start + (e.x < w.map.w * 16 ? -1 : 1) * 172;
    let t = 0, pulse = 0;
    yield () => {
      t += RW.DT; pulse -= RW.DT; e.x = RW.U.lerp(start, end, Math.min(1, t / 1.2));
      if (pulse < 0) { pulse = .11; w.fx('bubble', e.x - 45, e.y - 8, { n: 2 }); }
      return t >= 1.2;
    };
    w.travel(map, spawn);
  }
  X.s2_taxi_ev = function* (w, e) {
    const F = f(w); if (F.s2_gone && !F.met_track) { yield* X.s2_lost_ev(w); return; } if (e.stop === 'plaza' && !F.seen_s2_joini) { yield { say: L('택시', '이 정류장은 내리는 곳입니다. 타는 곳은 53번 통로 끝이에요. 저도 왜인지는 몰라요.') }; return; }
    if (e.stop === 'tubes' && !F.seen_s2_joini) { yield { say: 's2_taxi' }; yield* taxiRide(w, e, 's2_joini', 'taxi'); return; }
    if (e.stop === 'bubble' && !F.seen_s2_opensea) { const trip = yield* ask(w, '수중택시', '먼바다로 갈까요? 돌아오는 정류장은 같은 자리에 있습니다.', ['먼바다로 간다', '마을에 남는다']); if (trip === 0) yield* taxiRide(w, e, 's2_opensea', 'taxi'); return; }
    const list = STOPS.filter(s => s[0] !== e.stop && F[s[4]]), free = !!F.repaired_chaiship, n = yield* ask(w, e.direct ? RW.ROBOTS.chaiship.name : '택시', free ? (e.direct ? '어디든요. 표는 안 받습니다. 오늘도, 내일도요.' : '체이쉽 씨가 요금을 내 주셨습니다. 어디로 갈까요?') : '어디로 갈까요. 어디든 20비트입니다.', [...list.map(s => s[1]), '안 탄다']), s = list[n]; if (!s) return;
    if (!free) { if (w.G.bits < 20) { yield { say: L('택시', '모자라면 있는 만큼만요. 물속에 손님을 두고 갈 순 없으니까요.') }; w.G.bits = 0; } else w.G.bits -= 20; w.sfx('bit'); } if (s[0] === 'home') w.set('s2_taxi_home'); yield* taxiRide(w, e, s[2], s[3]);
  };
  X.s2_chaiship_ev = function* (w, e) { yield { say: 'chaiship_again' }; yield* X.s2_taxi_ev(w, { stop: 'joini', x: e.x, y: e.y, direct: true }); };
  // 오두막 앞에서 되돌아가는 택시
  const wood = RW.MAPS.forest, build0 = wood && wood.build; if (build0) wood.build = function (b, fl, G) { build0.call(this, b, fl, G); if (fl.s2_taxi_home) b.ent('s2_taxi', 17, 76.6, { art: 'taxi_sub', stop: 'home' }); };
})(globalThis);
