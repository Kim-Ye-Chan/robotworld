// 바람 고속도로: 제트팩, 폭풍(플라인 뒤에 숨기 / 바람막이 사이로 달리기), 휴게소의 밤
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, S = RW.S4 = RW.S4 || {}, X = RW.Scripts, ST = RW.State, T = 32, P = RW.Player, FUEL = 3;
  // ---- 제트팩 ---- Space를 누르고 있으면 뜬다. 연료 3초, 땅에서 1초에 가득 찬다
  S.canFly = w => ST.count(w.G, 'jetpack') + ST.count(w.G, 'super_jetpack') > 0;
  P.modes.jet = (p, w, inp) => {
    const X0 = w.temp; if (X0.fuel === undefined) X0.fuel = FUEL; const max = ST.count(w.G, 'super_jetpack') ? FUEL * 1.5 : FUEL; p.jet = false;
    if (S.canFly(w) && !X0.grab && !X0.pilot) {
      p.wearJet = true; const up = w.ents.some(e => e.kind === 's4_updraft' && S.draftOn(e, w) && Math.abs(p.x - e.x) < 46 && Math.abs(p.y - e.y) < 38);
      if (p.z > 0 && inp.held.space && X0.fuel > 0 && (p.jetting || p.vz < 60)) { p.jetting = p.jet = true; X0.fuel = up ? Math.min(max, X0.fuel + RW.DT * 3) : Math.max(0, X0.fuel - RW.DT); p.vz = U.clamp((26 + Math.sin(w.time * 6) * 2 - p.z) * 7, -70, 110); if (w.frame % 5 === 0) w.fx('dust', p.x, p.y - p.z + 4, { n: 1 }); if (w.frame % 12 === 0) w.sfx('wind', { vol: .16 }); if (X0.fuel <= 0) w.sfx('power_down', { vol: .4 }); }
      else if (p.z <= 0) { p.jetting = false; if (!p.fall) X0.fuel = Math.min(max, X0.fuel + RW.DT * max); }
      X0.gauge = X0.fuel < max ? { label: '연료', k: X0.fuel / max } : null; if (!X0.pilot && !X0.boss) X0.hint = X0.fuel < max ? '연료 ' + '■'.repeat(Math.ceil(X0.fuel / max * 6)).padEnd(6, '□') : X0.hint && X0.hint.startsWith('연료') ? null : X0.hint;
    } else p.wearJet = false;
    P.step(p, w, inp);
  };

  // ---- 폭풍 ----
  const PTS = [[21, 30.4], [24.6, 29.6], [27, 27.4], [30, 28.4], [32, 31], [35.4, 29], [39.6, 28], [45.4, 29.8]].map(([x, y]) => ({ x: x * T, y: y * T }));
  const fly = w => w.robots('flyin').find(e => e.repaired);
  S.roadStart = w => { w.temp.fuel = undefined; if (S.greedyStart) S.greedyStart(w); };
  S.roadUpdate = (w, dt) => {
    const p = w.player, f = w.G.flags, X0 = w.temp; if (S.greedyUpdate) S.greedyUpdate(w, dt); if (!f.greedy_air_done && p.y < 21 * T && p.x < 44.4 * T) { p.x = 44.4 * T; if (!X0.wallT || w.time - X0.wallT > 3) { X0.wallT = w.time; w.toast('센 바람벽이 서쪽을 막고 있다. 바람이 숨을 쉬는 것 같다.'); } }
    if (f.s4_storm_done || p.y < 21 * T) return; if (p.x > 44.7 * T) { S.stormEnd(w); return; }
    const inside = p.x > 19 * T && !w.script; if (!X0.storm) { if (inside) w.run('s4_storm'); return; } if (p.x < 18.4 * T && X0.storm.mode !== 'lead') return; S.storm(w, X0.storm, dt);
  };
  X.s4_storm = function* (w) {
    const p = w.player, f = fly(w), mode = f ? w.acid ? 'lead' : 'carry' : 'gust'; w.entry = { map: w.map.id, spawn: { x: 17 * T, y: 30 * T, dir: 3 } }; w.sfx('wind'); w.kick(4); w.look(p.x + 120, p.y - 20, 1); w.temp.storm = { mode, i: 0, hold: 0, t: 0, deb: 1.5 };
    if (!w.flag('ev_s4_storm')) { w.set('ev_s4_storm'); yield .8; yield { say: 's4_storm' }; w.toast(mode === 'lead' ? '플라인 바로 뒤에 붙으면 바람이 갈라진다. 날아오는 것은 뛰어넘는다.' : '바람이 셀 때는 기둥 뒤에 숨거나 K로 몸을 낮춘다.'); } else yield .3;
    if (f) { w.temp.flyinCtl = true; f.x = p.x + 40; f.y = p.y - 6; } if (mode === 'carry') { yield* S.carry(w, f, PTS[3].x, PTS[3].y, 90); yield* S.carry(w, f, 33 * T, 32 * T, 90); w.temp.storm.mode = 'gust'; w.temp.flyinCtl = false; w.toast('플라인도 숨이 찼다. 여기부터는 기둥 사이로.'); }
  };
  X.s4_storm_shout = function* () { yield { say: 's4_storm_shout' }; };
  S.debris = (w, y) => { const p = w.player; w.hazard({ shape: 'line', kind: 'debris', x: p.x + 300, y, x2: p.x - 220, y2: y, w: 22, warn: .95, active: .16, dmg: 13, jumpable: true, sfx: 'throw', onActive: h => w.fx('leaves', p.x, h.y, { n: 8 }) }); };
  S.storm = (w, s, dt) => {
    const p = w.player; s.t += dt; let vx = 0;
    if (s.mode === 'lead') {
      const f = fly(w); if (!f) { s.mode = 'gust'; return; } f.z = 22 + Math.sin(w.time * 9) * 3; const q = PTS[s.i], d = U.dist(f, p);
      if (d > 86 && p.x < f.x) {
        f.dir = 2; f.face = Math.PI;
        if (!s.waiting) w.bubble(f, '기다릴게. 내 뒤로 와!', 1.65);
        s.waiting = true;
        S.toward(f, Math.min(f.x, p.x + 58), p.y - 6, 68, dt);
        return;
      }
      s.waiting = false;
      if (s.hold > 0) { s.hold -= dt; s.deb -= dt; if (s.deb <= 0) { s.deb = 2.1; S.debris(w, p.y); } } else if (q && d < 140) { if (S.toward(f, q.x, q.y, 34, dt) < 3) { s.i++; if (s.i === 2 || s.i === 4 || s.i === 6) { s.hold = 6.6; s.deb = .6; w.bubble(f, '난간! 난간 꽉!', 1.4); if (s.i === 4 && !w.flag('ev_s4_shout')) { w.set('ev_s4_shout'); w.run('s4_storm_shout'); } } } } f.face = 0; f.dir = 3;
      s.safe = d < 88 && p.x < f.x + 16; vx = s.safe ? -10 : -64;
    } else { // 바람이 숨을 고르는 동안 다음 기둥까지 달린다
      const c = s.t % 6.2; s.safe = w.ents.some(b => b.kind === 's4_break' && p.x < b.x && b.x - p.x < 58 && Math.abs(p.y - b.y) < 22); if (c > 2.6 && s.warned !== Math.floor(s.t / 6.2)) { s.warned = Math.floor(s.t / 6.2); w.sfx('wind'); w.kick(2); w.temp.hint = '바람이 온다'; } if (c < .1) w.temp.hint = null; s.blow = c > 3.4; if (s.blow && !s.safe) vx = -200; if (s.blow && c > 4 && s.deb !== s.warned) { s.deb = s.warned; if (!s.safe) S.debris(w, p.y); }
    }
    if (vx) S.push(w, vx, 0, dt);
  };
  S.stormEnd = w => { w.set('s4_storm_done'); w.temp.storm = null; w.temp.flyinCtl = false; w.temp.hint = null; w.hazards = []; w.sfx('door'); w.toast('휴게소다. 문 안쪽은 조용하다.'); w.entry = { map: w.map.id, spawn: w.map.spawns.rest }; w.autosave = true; };
  X.s4_road_enter = function* (w) { if (!w.flag('ev_s4_road')) { w.set('ev_s4_road'); w.look(12 * T, 28 * T, 1); yield 1; } };

  // ---- 휴게소 ----
  const press = (w, hint) => { w.temp.hint = hint; return () => w.input.pressed.includes('act'); };
  const night = function* (w) {
    const s4 = w.flag('repaired_flyin'); yield { say: s4 ? 's4_rest_screws' : 's3_night_screw1' }; const seq = s4 ? ['s3_night_screw1', 's3_night_screw2', 's3_night_screw3'] : ['s3_night_screw2', 's3_night_screw3'];
    for (const id of seq) { yield press(w, 'E · 나사 돌리기'); w.temp.hint = null; for (let i = 0; i < 4; i++) { w.sfx('repair_tick', { pitch: .8 + i * .12 }); yield .14; } w.sfx('clunk'); yield { say: id }; }
    w.temp.hint = '…'; const t0 = w.time; yield () => w.time - t0 > 5; w.temp.hint = null; yield { say: 's3_night_wait' }; w.sfx('repair_done', { vol: .5 }); yield { say: s4 ? 's4_rest_screws_done' : 's3_night_done' }; w.set('acid_free'); w.set('three_screws');
  };
  X.s4_rest_enter = function* (w) {
    if (w.flag('s4_rested')) return; const p = w.player; yield* w.walk(p, 12 * T, 9 * T, 80, 4); p.dir = 1; w.look(12 * T, 6 * T, 1.2); if (w.acid) { w.acid.x = 20 * T; w.acid.y = 6.6 * T; w.acid.dir = 1; w.acid.trail = []; w.acid.form = 'script'; } yield .8; yield { say: 's4_rest_night' }; yield* X.cast_letter_ev(w);
    if (w.acid && !w.flag('acid_free')) { yield* w.walk(p, 19.2 * T, 7.2 * T, 90, 4); p.dir = 3; w.look(19.8 * T, 6 * T, 1.6); yield* night(w); }
    let t = 0; yield () => { t += RW.DT; w.fade = Math.min(1, t); return t > 1.6; }; w.G.hp = w.G.maxHp; w.set('s4_rested'); if (w.acid) { w.acid.form = 'walk'; w.acid.x = p.x - 20; w.acid.y = p.y; } w.camTo = null; yield () => { t += RW.DT; w.fade = Math.max(0, 2.8 - t); return t > 2.8; }; w.fade = 0; w.sfx('heal'); yield { say: [{ who: '', text: '바람이 그쳤다. 창밖의 구름이 처음부터 그랬다는 얼굴을 하고 있다.' }] }; w.toast('대여 로봇에게 말을 걸어 보자.'); w.autosave = true;
  };
  X.s4_rest_deny = function* (w) { yield { say: [{ who: '', text: w.flag('s4_rested') ? '밖은 길이 끊겨 있다. 문 옆에서 대여 로봇이 등에 메는 것을 닦고 있다.' : '폭풍이 문을 밀어 닫았다.' }] }; };
  X.s4_rest_water = function* (w) { w.sfx('water'); w.G.hp = w.G.maxHp; w.fx('heal', w.player.x, w.player.y - 20); yield { say: [{ who: '', text: '정수장치. 여기 물은 별 맛이 난다. 별을 먹어 본 적은 없지만.' }] }; };
  S.rent = w => { const G = w.G; if (S.canFly(w)) return; G.flags.s4_prev_armor = G.armor || 'none'; ST.addItem(G, 'jetpack'); if (ST.def(G) <= RW.ITEMS.jetpack.def) ST.equip(G, 'jetpack'); w.sfx('item_get'); w.toast('제트팩 · 뛴 뒤 Space를 누르고 있으면 난다. 연료 3초', 'jetpack'); w.autosave = true; };
  S.unrent = w => { const G = w.G, v = G.flags.s4_prev_armor; if (!v) return; const on = G.armor === 'jetpack'; ST.takeItem(G, 'jetpack'); if (on && v !== 'none') ST.equip(G, v); delete G.flags.s4_prev_armor; };
  X.s4_rental = function* (w) { if (!w.flag('has_jetpack')) { yield { say: 's4_jetpack' }; w.set('has_jetpack'); S.rent(w); return; } if (!S.canFly(w)) { yield { say: [{ who: '대여 로봇', text: '또 오셨네요. 도장은 안 빨개졌어요. 조금 분홍이에요.' }] }; S.rent(w); } else yield { say: [{ who: '대여 로봇', text: '반납은 꼭. 엘리베이터 앞에 두면 제가 알아요. 어떻게 아는지는 저도 몰라요.' }] }; };
  X.s4_rerent = function* (w) { if (S.canFly(w)) { yield { say: [{ who: '', text: '무인 대여함. 빈칸에 \'나는 중\'이라고 적혀 있다.' }] }; return; } yield { say: [{ who: '', text: '무인 대여함. 제트팩이 하나 걸려 있다. 양심으로 여는 자물쇠가 달려 있다.' }] }; w.set('has_jetpack'); S.rent(w); };
})(globalThis);
