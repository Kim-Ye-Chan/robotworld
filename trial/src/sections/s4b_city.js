// 4섹션 공장 편: 인더스트 번화가와 격투장의 사람들, 의뢰, 가게
(function (g) {
  'use strict';
  const RW = g.RW, S = RW.State, X = RW.Scripts, D = RW.Things.define, T = 32;
  const say = id => ({ say: id });
  // 어시드 정비: 픽스에게서 산 만큼 감속이 길어지고 빨리 돌아온다
  const P = RW.Player, once = P.keysOnce; P.keysOnce = (p, w) => { const was = w.slowT, r = once.call(P, p, w), f = w.G.flags; if (w.slowT > was && (f.pix_slow || f.pix_cd)) { w.slowT += f.pix_slow | 0; w.slowCd = Math.max(w.slowT + 1, w.slowCd + (f.pix_slow | 0) - (f.pix_cd ? 2 : 0)); } return r; };

  // ---- 뮤댄서의 발판 ---- 앞, 앞, 옆, 뒤. 불이 켜진 것을 따라 밟되, 하나쯤 틀려도 좋다
  const STEP = ['up', 'up', 'right', 'down'];
  D('s4b_pad', { init(e) { RW.S4BFlat('s4b_pad', e, (b, q, w, r) => { const d = RW.PROPS.dance_pad, on = RW.S4BCity.next(w) === q.name; if (d && !d.alias) r.prop(b, RW.PROPS[on ? 'dance_pad_on' : 'dance_pad'] || d, q.x, q.y); else { b.fillStyle = '#2b1a2b'; b.fillRect(q.x - 17, q.y - 17, 34, 28); b.fillStyle = q.lit > 0 ? '#fff3b0' : on && Math.floor(w.time * 3) % 2 ? '#ffb45a' : '#5a4a78'; b.fillRect(q.x - 14, q.y - 14, 28, 22); b.fillStyle = '#1d1020'; const v = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[q.name]; for (let i = 0; i < 6; i++) { const wd = 12 - i * 2, k = i * 2 - 5; if (v[0]) b.fillRect(q.x + v[0] * k - 1, q.y - 3 - wd / 2, 2, wd); else b.fillRect(q.x - wd / 2, q.y - 3 + v[1] * k - 1, wd, 2); } } }); },
    update(e, w, dt) { e.lit = Math.max(0, (e.lit || 0) - dt); const p = w.player, on = Math.abs(p.x - e.x) < 16 && Math.abs(p.y - e.y) < 14 && p.z <= 0; if (on && !e.on) { e.lit = .4; RW.S4BCity.step(w, e); } e.on = on; } });
  const Q = RW.S4BCity = {
    next(w) { const t = w.temp.dance; return t ? STEP[t.i] : null; },
    start(w) { const f = w.G.flags; if (f.s4_shut && w.time - (w.temp.shut || 0) > 20) delete f.s4_shut; },
    update(w) { const t = w.temp.dance; if (!t) return; if (Math.hypot(w.player.x - 30.5 * T, w.player.y - 15.1 * T) > 210) { w.temp.dance = null; w.temp.hint = null; } },
    step(w, e) {
      const t = w.temp.dance; if (!t) return; const m = w.find('npc', 'mudancer'); w.sfx('ui_move', { pitch: { up: 1.3, right: 1.1, left: .9, down: .75 }[e.name] }); w.fx('note', e.x, e.y - 30); if (m) { m.act = null; m.dir = { down: 0, up: 1, left: 2, right: 3 }[e.name]; m.moving = true; m.stride = (m.stride || 0) + 9; }
      if (e.name === STEP[t.i]) { t.i++; if (t.i < STEP.length) { w.temp.hint = ['', '앞, ', '앞, 앞, ', '앞, 앞, 옆, '][t.i] + '…'; return; } w.temp.dance = null; w.temp.hint = null; w.run('s4b_dance_done'); return; }
      if (!w.flag('mudancer_mistake')) { w.run(function* () { yield .25; yield say('s4_mudancer_wrong'); }); t.i = 0; } else { w.sfx('ui_cancel'); t.i = e.name === STEP[0] ? 1 : 0; }
    },
    // 부서진 개체 수(하늘과 인더스트)
    broken: G => Object.keys(G.flags).filter(k => k.startsWith('broke_') && G.flags[k]).filter(k => { const id = k.slice(6), r = RW.ROBOTS[id]; return r ? r.region === 'midair' || r.region === 'indust' : /^s4_|^(junker|invisip|chaicar|parron)/.test(id); }).length,
  };
  X.s4b_mudancer = function* (w, e) {
    const f = w.G.flags; if (!f.ev_mudancer) { f.ev_mudancer = true; w.look(e.x - 60, e.y, 1.3); yield say('s4_mudancer'); } else if (f.repaired_mudancer && (f.mudancer_gift || !f.mudancer_mistake)) { yield say('s4_mudancer_song'); if (f.mudancer_gift) return; }
    w.temp.dance = { i: 0 }; w.temp.hint = '불 켜진 발판을 밟는다'; w.camTo = null;
  };
  X.s4b_dance_done = function* (w) {
    const f = w.G.flags, m = w.find('npc', 'mudancer'); yield .4; if (m) { w.look(m.x - 50, m.y, 1.3); for (const s of STEP) { const pad = w.ents.find(q => q.kind === 's4b_pad' && q.name === s); pad.lit = .4; m.dir = { down: 0, up: 1, left: 2, right: 3 }[s]; w.sfx('ui_move', { pitch: 1.2 }); w.fx('note', m.x, m.y - 50); m.z = 8; yield .16; m.z = 0; yield .16; } m.moving = false; }
    if (!f.repaired_mudancer) { yield say('s4_mudancer_done'); f.repaired_mudancer = true; w.give('cheesecake'); } if (f.mudancer_mistake && !f.mudancer_gift) { f.mudancer_gift = true; w.give('heart_screw'); w.toast('전투 음악에 틀린 스텝 하나가 섞였다.'); } w.autosave = true;
  };

  // ---- 픽스 ----
  X.s4b_pix = function* (w) {
    const f = w.G.flags, G = w.G; w.look(20 * T, 9 * T, 1.25); if (!f.ev_pix) { f.ev_pix = true; yield say('s4_pix'); yield say(f.acid_repaired ? 's4_pix_shop' : 's4b_pix_alone'); }
    if (f.acid_repaired && S.count(G, 'receipt') && !f.pix_joy) { yield say('s4_pix_joy'); f.pix_joy = true; w.autosave = true; } else if (f.pix_joy && !f.ev_pix_done) { f.ev_pix_done = true; yield say('s4b_pix_done'); }
    const goods = [], boost = (id, name, price, desc, done, fn) => goods.push({ id, name, price, desc, done, boost: fn });
    if (f.acid_repaired) { if ((f.pix_slow | 0) < 2) boost('pix_slow', '눈금 전구 손질', 390, '감속이 1초 길어진다.', '어시드의 눈이 조금 더 오래 켜진다.', q => { q.G.flags.pix_slow = (q.G.flags.pix_slow | 0) + 1; }); if (!f.pix_cd) boost('pix_cd', '충전 단자 닦기', 490, '감속을 2초 빨리 다시 쓴다.', '단자에서 십삼 년 묵은 소금이 나왔다.', q => { q.G.flags.pix_cd = true; }); boost('pix_energy', '동력 색 바꾸기', 0, '마음 바뀌는 데 돈 받는 가게는 없다.', '색을 골라 보자.', q => { q.menu = null; q.run('s4b_pix_energy'); }); }
    else boost('pix_bench', '도구 봐 주기', 0, '모아 온 부품으로 도구를 강화한다.', '작업대를 빌렸다.', q => { q.menu = null; RW.Menus.open(q, 'bench'); });
    for (const t of ['pump', 'hook']) if (!S.count(G, t) && RW.Tools.get(t)) boost('buy_' + t, RW.ITEMS[t].name, 100, RW.ITEMS[t].desc, '맡긴 이가 안 찾아간 물건이라고 한다.', q => { S.addItem(q.G, t); });
    if (!S.count(G, 'driver') && !S.count(G, 'laser_gun')) goods.push('driver'); RW.Menus.open(w, 'shop', { goods, who: 'pix' });
  };
  X.s4b_pix_energy = function* (w) { const C = { bio: '초록. 바이오', water: '파랑. 물', heat: '빨강. 열', light: '노랑. 빛' }, ks = Object.keys(C); const L = RW.DIALOGUE.s4_pix_energy.slice(), z = Object.assign({}, L[L.length - 1], { choices: ks.map(k => ({ label: C[k], set: ['acid_energy_' + k, ...ks.filter(q => q !== k).map(q => '!acid_energy_' + q)] })) }); L[L.length - 1] = z; yield { say: L }; w.sfx('acid_repair'); w.autosave = true; };
  const pick = goods => (w) => goods.filter(i => typeof i !== 'string' || !['weapon', 'armor'].includes(RW.ITEMS[i].kind) || !S.has(w.G, i));
  X.s4b_food = function* (w) { if (!w.temp.food) { w.temp.food = true; yield say('s4b_food'); } RW.Menus.open(w, 'shop', { goods: ['tornado_fries', 'typhoon_potato', 'cheesecake', 'honey', 'salad_ration', 'pizza_ration'], who: 'food' }); };
  X.s4b_glasses = function* (w) { if (!w.flag('ev_glasses')) { w.set('ev_glasses'); yield say('s4_glasses'); } const goods = pick(['smart_glasses'])(w); if (goods.length) RW.Menus.open(w, 'shop', { goods, who: 'glasses' }); else yield say('s4_glasses'); };
  X.s4b_citizen_a = function* (w) { yield say(w.flag('ev_cake') ? 's4b_citizen_a2' : 's4_citizen_a'); if (!w.flag('ev_cake')) { w.set('ev_cake'); w.give('cheesecake'); } };

  // ---- 도시 ----
  X.s4b_city_enter = function* (w) { // 엘리베이터로 처음 올 때. 남쪽에서 걸어 올라온 경우는 문이 이미 열린 뒤다
    const f = w.G.flags; if (f.ev_s4_city || w.player.y > 23 * T) return; f.ev_s4_city = true; w.look(34 * T, 11 * T, 1); yield .5; yield say(f.hostile ? 's4_empty_city' : 's4_city'); w.autosave = true;
  };
  X.s4b_taxi = function* (w) { const f = w.G.flags; if (!f.ev_taxi && !f.hostile) { f.ev_taxi = true; yield say('s4_dronetaxi'); } w.sfx('wind'); w.kick(3); w.travel('s4_fac_a', 'taxi'); };
  D('s4b_window', { init(e, w) { e.open = !w.flag('repaired_spanner') && !w.flag('s4_window'); e.draw = (b, q, w) => { b.fillStyle = '#1d1020'; b.fillRect(q.x - 11, q.y - 58, 22, 22); b.fillStyle = q.open ? '#ffcf7a' : '#5a6a88'; b.fillRect(q.x - 9, q.y - 56, 18, 18); if (q.open) { b.fillStyle = '#e8e0f0'; const s = Math.round(Math.sin(w.time * 3) * 2); b.fillRect(q.x + 5, q.y - 54, 9 + s, 14); } else { b.fillStyle = '#1d1020'; b.fillRect(q.x - 1, q.y - 56, 2, 18); b.fillRect(q.x - 9, q.y - 48, 18, 2); } }; }, usable: e => ({ label: e.open ? '열린 창문' : '닫힌 창문', use: w => { if (!e.open) { w.say('s4b_window_shut'); return; } w.run(function* () { yield say('s4b_window_open'); yield say('s4b_window_close'); e.open = false; w.set('s4_window'); w.sfx('door'); w.give('milk'); }); } }) });
  X.s4b_spanner = function* (w) { const f = w.G.flags; if (f.s4_rope) { yield say('s4b_spanner_again'); return; } yield say('s4b_spanner'); f.s4_rope = true; w.toast('공장 천장의 두 길 사이에 줄다리가 놓였다.'); w.autosave = true; };

  // ---- 뒷골목 ----
  const meet = (id, scene) => function* (w) { const e = w.robots(id).find(q => q.key === id); if (!e || e.repaired || e.broken) return; w.look((e.x + w.player.x) / 2, (e.y + w.player.y) / 2 - 10, 1.3); yield .5; yield say(scene); e.aggro = true; e.t = 0; };
  X.s4b_junker_meet = meet('junker', 'junker_meet'); X.s4b_invisip_meet = meet('invisip', 'invisip_meet');
  X['fixed:junker'] = function* (w, e) {
    if (e.key !== 'junker') { w.bubble(e, '왼팔이 고맙대.', 2.6); return; } yield say('junker_fixed'); const z = w.ents.find(q => q.kind === 'barrier' && q.goneIf === 'repaired_junker'); if (!z) return;
    w.look(z.x, z.y, 1.2); yield .5; w.sfx('rubble'); w.kick(6); w.fx('rockhit', z.x, z.y - 20, { n: 24 }); w.remove(z); yield .7;
  };
  X['broke:junker'] = function* (w, e) { if (e.key === 'junker') yield say('junker_broke'); };
  X['fixed:invisip'] = function* (w, e) { if (e.key === 'invisip') yield say('invisip_fixed'); else w.bubble(e, '너도 봤어? 발?', 2.6); };
  X['broke:invisip'] = function* (w, e) { if (e.key === 'invisip') yield say('invisip_broke'); };
  X.s4b_junker_talk = function* (w) {
    const f = w.G.flags; if (!f.saw_junker_back) { f.saw_junker_back = true; yield say('look_junker_back'); yield say('junker_quest'); yield say('s4b_quest_junker'); f.quest_junker = true; w.autosave = true; return; }
    if (f.egg7 && !f.junker_quest_done) { yield say('junker_quest_done'); f.junker_quest_done = true; w.give('heart_screw'); w.autosave = true; return; } yield say(f.junker_quest_done ? 'junker_again' : 'junker_quest');
  };

  // ---- 격투장 ----
  X.s4b_arena_enter = function* (w) { if (w.flag('hostile') || w.flag('ev_arena')) return; w.set('ev_arena'); w.sfx('roar', { vol: .4 }); w.look(12 * T, 8 * T, 1); yield 1; };
  X.s4b_fimer_meet = function* (w) { const e = w.robots('fimer')[0]; if (!e || e.repaired || e.broken) return; w.look(e.x, e.y + 10, 1.3); yield .4; yield say('fimer_meet'); w.sfx('alarm', { vol: .4 }); e.aggro = true; RW.Robots.to(e, 'idle'); };
  X['fixed:fimer'] = function* (w) { yield say('fimer_fixed'); w.toast('격투장 상금을 나눠 받았다.'); w.G.bits += 100; w.sfx('bit'); };
  X.s4b_bet = function* (w) { yield say('s4_bet'); if (!w.flag('acid_repaired') && w.robots('fimer').some(e => e.repaired)) w.toast('노름꾼이 머쓱하게 모자를 벗었다.'); };
  X.s4b_crowd = function* (w, e) { const n = w.temp.crowd = (w.temp.crowd || 0) + 1; yield say(['s4b_crowd_a', 's4b_crowd_b', 's4b_crowd_c'][n % 3]); void e; };
})(globalThis);
