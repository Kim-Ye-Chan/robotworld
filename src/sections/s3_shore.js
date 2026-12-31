// 3섹션 앞부분: 난파, SOS, 도망, 숲의 먹을 것, 나사 셋의 밤, 사격장
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, S = RW.State, X = RW.Scripts, D = RW.Things.define, Z = RW.S3, T = 32, say = id => ({ say: id }), line = (who, text) => ({ say: [{ who, text }] });
  const near = (w, e, r) => U.dist(w.player, e) < r;

  // ---- 해변 ----
  const carry = (w, on) => { w.set('s3_carry', on); w.temp.noJump = on; w.temp.speed = on ? (w.flag('acid_repaired') ? .7 : .9) : 1; w.temp.pose = on && w.flag('acid_repaired') ? 'aaron_carry' : null; w.temp.onAttack = on ? () => true : null; };
  Z.beachStart = w => { if (w.flag('s3_carry')) carry(w, true); if (w.flag('sos_done') && !w.flag('s3_escaped')) w.add({ kind: 'jener_chase', x: 29 * T, y: 22 * T }); if (w.flag('s3_shade') && !w.flag('s3_carry') && !w.flag('s3_acid_up') && w.flag('acid_repaired')) w.add({ kind: 'acid_lying', x: 21.4 * T, y: 10 * T }); };
  D('acid_lying', { init(e) { e.sprite = 'acid_off'; e.art = 'acid_off'; e.dir = 0; } });
  X.s3_beach_enter = function* (w) {
    if (w.flag('ev_s3_wake')) return; w.set('ev_s3_wake'); w.fade = 1; w.sfx('explode'); yield say('s3_wreck_cut'); Z.wreck(w); w.G.section = 3; w.look(12 * T, 24 * T, 1.4); yield 1.2; yield say(w.flag('acid_repaired') ? 's3_wake' : 's3_wake_alone'); carry(w, true);
    w.toast(w.flag('acid_repaired') ? '물이 차오른다. 어시드를 안고 그늘까지 간다.' : '물이 차오른다. 짐을 안고 그늘까지 간다.'); w.autosave = true;
  };
  X.s3_beach_retry = function* () {};
  X.s3_beach_deny = function* (w) { yield line('아론', w.flag('sos_done') ? '빛이 온다. 지금은 피하는 게 먼저다.' : '숲은 나중에. 먼저 누가 볼 수 있게 해 두자.'); };
  X.s3_shade = function* (w) { carry(w, false); w.set('s3_shade'); w.sfx('pickup'); if (w.flag('acid_repaired')) w.add({ kind: 'acid_lying', x: 21.4 * T, y: 10 * T }); yield line('아론', w.flag('acid_repaired') ? '여기 있어. 그늘이니까. 금방 올게. …이번엔 진짜 금방.' : '라디오는 그늘에. 두루마기는 바위에. 됐다.'); w.toast('나무를 밀어 비어 있는 O 자리에 맞춘다.'); w.autosave = true; };
  // 밀물: 60초마다 젖은 모래까지 차오른다. 물에 잠긴 나무는 제자리로 떠내려간다
  Z.tide = w => { const t = w.time % 60; return t < 40 ? 0 : t < 43 ? (t - 40) / 3 : t < 56 ? 1 : (60 - t) / 4; };
  Z.beach = (w, dt) => { const k = Z.tide(w), p = w.player; if (k > .5 && p.y > 24 * T) { w.move(p, 0, -70 * dt); } if (k >= 1) for (const e of w.ents) if (e.kind === 'sos_log' && !e.to && e.y - 16 > 24 * T && (e.x !== e.home.x || e.y !== e.home.y)) Z.logHome(w, e); };
  Z.logHome = (w, e) => { w.delBlock(e.block); e.x = e.home.x; e.y = e.home.y; e.to = null; e.block.x = e.x - e.block.w / 2; e.block.y = e.y - e.block.h; w.addBlock(e.block); };
  const PB = RW.Things.get('pushbox'), cell = e => [Math.floor(e.x / T), Math.floor((e.y - 16) / T)], inSlot = e => RW.S3Maps.slots.some(([x, y]) => cell(e)[0] === x && cell(e)[1] === y);
  D('sos_log', { init(e, w) { PB.init(e, w); e.home = { x: e.x, y: e.y }; e.art = 'sos_log'; e.onMove = q => { const n = q.ents.filter(o => o.kind === 'sos_log' && inSlot(o)).length; if (inSlot(e)) { q.sfx('clunk'); q.fx('dust', e.x, e.y, { n: 6 }); } q.temp.slots = n; if (n >= 6 && !q.flag('sos_done')) q.run('s3_sos_done'); }; }, update(e, w, dt) { if (w.flag('sos_done')) return; PB.update(e, w, dt); } });
  D('sos_marks', { init(e) { e.floorDraw = (b, q, w) => { b.strokeStyle = 'rgba(90,64,36,.6)'; b.lineWidth = 2; for (const [x, y] of RW.S3Maps.slots) b.strokeRect(x * T + 4, y * T + 4, 24, 24); const k = Z.tide(w); if (k > 0) { b.fillStyle = 'rgba(70,140,190,.45)'; const y = (28 - 4 * k) * T; b.fillRect(0, y, 60 * T, 28 * T - y); b.fillStyle = 'rgba(230,245,255,.6)'; for (let x = 0; x < 60 * T; x += 24) b.fillRect(x, y + Math.sin(x * .05 + w.time * 2) * 4, 16, 2); } }; } });
  X.s3_sos_reset = function* (w) { for (const e of w.ents) if (e.kind === 'sos_log') Z.logHome(w, e); w.temp.slots = 0; w.sfx('rubble'); yield .2; };
  X.s3_sos_done = function* (w) {
    w.look(30 * T, 16 * T, 1); w.kick(4); yield .8; yield say('s3_sos'); w.set('sos_done'); const p = w.player, j = w.add({ kind: 'npc', sprite: 'jener', name: 'jener_far', x: 29 * T, y: 23.4 * T, dir: 1 }); w.look(29 * T, 21 * T, 1.2); yield 1; yield say('s3_jener_first'); w.camTo = null; if (w.flag('acid_repaired')) { for (const e of w.ents) if (e.kind === 'acid_lying') e.gone = true; }
    p.x = 22 * T; p.y = 11.4 * T; p.dir = 3; carry(w, true); j.gone = true; w.add({ kind: 'jener_chase', x: 29 * T, y: 22 * T }); w.toast('숲으로! 붉은 선이 멈추면 옆으로 비킨다.');
  };
  // 도망: 레이저 세 번. 세 번째는 누가 막아 주거나, 등이 막아 주거나, 스스로 피한다
  D('jener_chase', { init(e) { e.sprite = 'jener'; e.dir = 1; e.n = 0; e.cd = 1.4; }, update(e, w, dt) {
    const p = w.player; if (w.flag('s3_escaped')) { e.gone = true; return; } const d = U.dist(e, p); if (d > 250) { const a = U.ang(e, p); e.x += Math.cos(a) * 70 * dt; e.y += Math.sin(a) * 70 * dt; e.moving = true; e.stride = (e.stride || 0) + 1.2; } else e.moving = false; e.dir = U.dir4(p.x - e.x, p.y - e.y); e.cd -= dt; if (e.cd > 0 || e.busy) return; e.n++; e.busy = true; const last = e.n >= 3, story = last && !w.flag('hostile'); let a = 0; const o = { x: e.x, y: e.y - 20 };
    w.sfx('charge'); w.hazard({ shape: 'line', kind: 'laser', x: o.x, y: o.y, x2: p.x, y2: p.y, w: 20, warn: story ? 1.4 : 1.05, active: .14, dmg: story ? 0 : 14, sfx: 'laser', shakeBy: 7, follow: h => { if (h.warn > .42) a = Math.atan2(p.y - o.y, p.x - o.x); h.x2 = o.x + Math.cos(a) * 620; h.y2 = o.y + Math.sin(a) * 620; }, onActive: () => { e.busy = false; e.cd = 1.7; if (last) w.run(function* () { yield .3; yield* escaped(w, e); }); } });
  } });
  function* escaped(w, e) {
    const p = w.player; if (w.flag('hostile')) { yield line('아론', '…따라오지 않는다.'); } else if (Z.friend(w)) { const t = w.add({ kind: 'npc', sprite: 'track', name: 'track', x: p.x + (e.x - p.x) * .2, y: p.y + (e.y - p.y) * .2, dir: 1 }); w.look(p.x, p.y, 1.4); w.sfx('shield'); w.kick(8); w.fx('parry', t.x, t.y - 30); yield .5; yield say('s3_track_again'); yield line('', '트래크가 제 가슴에서 전선을 하나 뽑아 어시드에게 잇는다. 오른쪽 눈이 켜진다. 왼쪽은 조금 늦게.'); t.gone = true; } else { yield say('s3_jener_miss'); if (w.flag('acid_repaired')) yield line('', '한참 뛰고 나서야 품에서 소리가 났다. 직. 지직. 햇볕에 마른 모양이다.'); }
    if (w.flag('acid_repaired')) { w.set('s3_acid_up'); w.joinAcid(p.x - 20, p.y); } carry(w, false); w.set('s3_escaped'); e.gone = true; w.autosave = true; w.toast('숲으로 들어간다.');
  }

  // ---- 숲: 먹을 것 ----
  const F = w => w.G.food || (w.G.food = { fruit: 0, fish: 0 });
  const fed = w => { const f = F(w); w.toast(`과일 ${Math.min(5, f.fruit)}/5 · 물고기 ${Math.min(2, f.fish)}/2`); if (f.fruit >= 5 && f.fish >= 2 && !w.flag('s3_food_done')) w.run(function* () { yield .5; yield say(Z.friend(w) ? 's3_food_done' : 's3_food_alone'); w.set('s3_food_done'); w.toast('해가 진다. 북서쪽 동굴로 간다.'); w.autosave = true; }); };
  D('palm', { solid: [-9, -10, 18, 10], init(e, w) { e.art = ['palm_a', 'palm_c', 'palm_b'][Number(e.id.slice(-1)) % 3]; e.rad = 14; e.n = 0; e.done = w.flag('got_' + e.id); }, hit(e, w) { if (e.done) return; e.flash = .15; e.n++; w.sfx('hit_soft'); w.fx('leaves', e.x, e.y - 60, { n: 8 }); if (e.n >= 3) { e.done = true; w.set('got_' + e.id); w.give('coconut'); F(w).fruit++; fed(w); } } });
  D('fish_spot', { init(e, w) { e.done = w.flag('got_' + e.id); if (e.done) e.gone = true; e.still = false; e.cx = e.x; e.cy = e.y; e.floorDraw = (b, q) => { b.fillStyle = q.still ? 'rgba(20,40,60,.75)' : 'rgba(20,40,60,.4)'; b.beginPath(); b.ellipse(q.x, q.y, 11, 5, q.still ? 0 : q.t * 2, 0, 6.3); b.fill(); }; }, update(e) { const k = e.t % 3.4; e.still = k > 2; if (!e.still) { e.x = e.cx + Math.cos(e.t * 1.6) * 20; e.y = e.cy + Math.sin(e.t * 1.6) * 10; } }, usable: (e, w) => ({ label: e.still ? '잡기' : '기다린다', r: 12, use: () => { if (e.still) { e.gone = true; w.set('got_' + e.id); w.give('fish'); w.fx('splash', e.x, e.y); w.sfx('splash'); F(w).fish++; fed(w); } else { e.t = 0; w.fx('splash', e.x, e.y); w.sfx('water_flow', { vol: .4 }); w.toast('그림자가 멈출 때.'); } } }) });
  X.s3_jungle_enter = function* (w) { if (w.flag('ev_s3_jungle')) return; w.set('ev_s3_jungle'); yield .4; if (Z.friend(w)) { w.set('s3_acid_up'); yield say('s3_food'); } else yield line('아론', '과일 다섯. 물고기 둘. 아버지가 말한 하루치다. 저 불빛은… 피하자.'); w.toast('풀숲에서 1초 멈추면 보이지 않는다. K를 누르고 걸으면 조용하다.'); };
  X.s3_cave_deny = function* () { yield line('아론', '밤을 넘기려면 먹을 것부터. 과일 다섯, 물고기 둘.'); }; X.s3_gate_deny = function* () { yield line('', '쇠문이 닫혀 있다. 안에서 누가 셋을 센다.'); };

  // ---- 밤 ----
  X.s3_cave_enter = function* () {};
  const turn = (w, sec) => { let k = 0, n = 0; return () => { if (w.input.held.act) { k += RW.DT / sec; const m = Math.floor(k * 8); if (m !== n) { n = m; w.sfx('repair_tick', { pitch: .6 + k * .5 }); } } w.temp.hint = k > 0 ? `돌리는 중 ${Math.min(100, Math.round(k * 100))}%` : 'E를 누르고 있기'; return k >= 1; }; };
  X.s3_night_go = function* (w) {
    const p = w.player; w.look(10 * T, 7.4 * T, 1.6); yield* w.walk(p, 9 * T, 8.2 * T, 90, 3); p.dir = 3;
    if (Z.friend(w) && !w.flag('acid_free')) {
      const t = w.add({ kind: 'npc', sprite: 'track', name: 'track', x: 11.6 * T, y: 7.6 * T, dir: 2 }); if (w.acid) { w.acid.form = 'sit'; w.acid.x = 10 * T; w.acid.y = 7.4 * T; w.acid.dir = 1; } yield say('s3_night'); w.G.flags.acid_fixing = true;
      yield turn(w, 2.6); w.sfx('clunk'); yield say('s3_night_screw1'); yield turn(w, .8); w.sfx('clunk'); yield say('s3_night_screw2'); yield turn(w, 1.6); yield say('s3_night_screw3');
      // 셋째: 손을 떼고 5초를 기다리면 어시드가 먼저 말한다
      let q = 0; yield () => { q = w.input.held.act ? Math.max(0, q - RW.DT) : q + RW.DT; w.temp.hint = w.input.held.act ? '손을 떼도 된다' : null; return q >= 5; }; yield say('s3_night_wait'); yield turn(w, 1); w.temp.hint = null; delete w.G.flags.acid_fixing; w.sfx('repair_done'); w.fx('repaired', 10 * T, 7 * T); yield 1; yield say('s3_night_done'); w.set('acid_free'); S.addItem(w.G, 'three_screws'); if (w.acid) { w.acid.form = 'walk'; w.acid.trail = []; } t.gone = true;
    } else if (w.flag('hostile')) yield line('', '불을 피웠다. 연기가 곧게 올라간다. 누가 봐도 상관없었다. 아무도 오지 않았다.'); else yield say('s3_night_alone');
    w.temp.hint = null; w.G.hp = w.G.maxHp; w.set('s3_night_past'); w.toast('아침이다. 숲을 지나 북동쪽으로.'); w.autosave = true;
  };
  X.s3_rest = function* (w) { w.look(36 * T, 18.6 * T, 1.5); yield say('s3_rest'); w.sfx('slow_on'); yield 1; yield say('s3_taken'); w.set('s3_taken'); w.travel('s3_range', 'start'); };

  // ---- 사격장: 하나, 둘 ----
  const P1 = [[10, 3.8], [10, 12.6], [3, 8.2], [17, 8.2]], ROUND = [() => P1, () => [[4, 4.6], [16, 4.6], [10, 12.6]], w => { const r = w.rng() < .5; return [[10, 3.8], r ? [16.4, 11.6] : [3.6, 11.6]]; }];
  Z.rangeSafe = (men, p) => { for (let i = 0; i < men.length; i++) for (let j = i + 1; j < men.length; j++) if (U.segDist(p.x, p.y, men[i].x, men[i].y, men[j].x, men[j].y) < 22 && U.dist(men[i], p) > 40 && U.dist(men[j], p) > 40) return true; return false; };
  D('range_man', { init(e) { e.sprite = 'sentry'; e.rad = 12; }, update(e, w) { e.dir = U.dir4(w.player.x - e.x, w.player.y - e.y); } });
  D('range', { init(e) { e.round = 0; e.phase = 'set'; }, update(e, w) {
    const men = w.ents.filter(q => q.kind === 'range_man'), p = w.player; if (e.phase === 'set') { for (const m of men) m.gone = true; for (const [x, y] of ROUND[e.round](w)) w.add({ kind: 'range_man', x: x * T, y: y * T }); w.sfx('step_metal'); e.phase = 'walk'; e.t = 0; return; }
    if (e.phase === 'walk') { if (e.t > (e.round === 0 ? 2.4 : 2)) { e.phase = 'count'; e.t = 0; e.n = -1; } return; }
    if (e.phase === 'count') { const n = Math.floor(e.t); if (n !== e.n && n < 2) { e.n = n; for (const m of men) w.bubble(m, ['하나', '둘'][n], .8); w.sfx('stomp', { pitch: 1 + n * .15 }); } if (e.t < 2) return; const ok = Z.rangeSafe(men, p); e.t = 0; e.phase = 'pause';
      if (ok) { for (const m of men) w.bubble(m, '…', 1); w.sfx('clunk'); w.toast('서로가 사선에 들었다. 쏘지 못한다.'); e.round++; } else { for (const m of men) { w.fx('ring', m.x, m.y - 20, { ang: U.ang(m, p) }); w.hazard({ shape: 'line', kind: 'shot', x: m.x, y: m.y, x2: p.x, y2: p.y, w: 6, warn: .01, active: .12, dmg: 0, silent: true }); } w.sfx('laser'); w.kick(6); w.toast('두 눈빛을 잇는 선 위에 서자. 다시 센다.'); } return; }
    if (e.phase === 'pause' && e.t > 1.1) { if (e.round >= 3) { e.phase = 'end'; w.run('s3_range_done'); } else e.phase = 'set'; }
  } });
  X.s3_range_enter = function* (w) { if (w.flag('s3_three_done')) return; yield .6; yield say('s3_three'); w.add({ kind: 'range', x: 0, y: 0 }); };
  X.s3_range_done = function* (w) { const p = w.player; w.temp.lit = true; w.look(10 * T, 8 * T, 1.2); if (w.flag('hostile')) { yield say('s3_three_hold'); w.set('s3_hand_offered'); } else if (Z.friend(w)) { const a = w.add({ kind: 'npc', sprite: 'track', name: 'track', x: 3 * T, y: 12 * T, dir: 3 }); w.joinAcid(3 * T, 11 * T); w.sfx('gate_open'); yield* w.walk(a, p.x - 40, p.y + 6, 180, 3); yield say('s3_three_save'); a.gone = true; } else yield say('s3_three_alone'); w.set('s3_three_done'); w.sfx('gate_open'); w.autosave = true; w.toast('문이 열렸다. 창고로 가서 공구상자를 찾는다.'); };
})(globalThis);
