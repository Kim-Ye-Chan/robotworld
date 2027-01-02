// 6섹션의 끝: 화성의 탑, 기억, 네 걸음, 제2의 지구, 귀환. 진엔딩 end_true
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, X = RW.Scripts, D = RW.Things.define, M = RW.Maps, K = RW.BattleKit, B = RW.Battle, { P, T: A, tell } = K, T = 32;
  const person = (b, sprite, x, y, talk, o = {}) => b.ent('npc', x, y, Object.assign({ sprite, name: sprite, dir: 0, talk }, o));

  // ---- 탑: 그리디 ----
  M.define('s6_tower', { name: '붉은 탑', w: 36, h: 44, music: 'boss_naro', noSave: true, dark: .2, onEnter: 's6_tower_enter', build(b, f) {
    b.fill('star_void'); b.rect(6, 4, 24, 36, 'star_floor', true); b.spawn('south', 18, 37, 1); b.spawn('walk', 18, 32, 1); if (!f.s6_tower_done) b.robot('greedy_human', 18, 12);
    for (const [x, y] of [[8, 10], [28, 10], [8, 22], [28, 22], [8, 34], [28, 34]]) b.prop('tower_pillar', x, y); b.light(18, 12, 170, '#ffb35c'); b.light(18, 26, 120, '#ff9ac4'); b.light(18, 36, 100, '#cfe4ff');
  } });
  if (!RW.Robots.has('greedy_human')) RW.Robots.define('greedy_human', { shape: { rad: 13, hw: 10, hh: 7, mass: 5 } });
  // 그리디: 내가 하는 것을 따라 한다. 멈추면 다음이 안 나온다. 셋을 참으면 공구상자를 내려놓을 수 있다
  K.define('greedy_human', { hp: 90, story: true, music: 'boss_greedy', noCircle: true, noCover: true,
    parts: [P('copy', '베낀 몸짓', [.5, .55], '내가 움직이면 움직인다. 내가 멈추면… 다음이 없을 것이다. 멈춰 서서 두 손을 비우자.', {}), P('plate', '가슴의 빛나는 판', [.5, .4], '숲도 석궁도 스텝도 저기 적혀 있다.'), P('eyes', '아홉 살의 눈', [.5, .18], '거울에서 본 적 있는 얼굴이다. 거울보다 어리다.')],
    *turn(b, w) {
      const f = b.foe, m = b.mem; f.pose = 'warn'; B.say(b, ['그리디가 아론의 자세를 따라 한다. 움직이지 말자.', '이번에도 가만히. 다음 동작을 주지 말자.', '두 손을 비우고, 그대로.'][Math.min(2, m.still || 0)], '', 2); let t = 0, moved = 0; yield dt => { t += dt; if (t > .6 && (b.me.moving || b.me.z > 0 || b.me.swingT > 0 || b.me.guard)) moved += dt; b.watch = Math.min(1, t / 2.6); return moved > .15 || t > 2.6; }; b.watch = null;
      if (moved <= .15) { m.still = (m.still || 0) + 1; w.sfx('acid_beep', { pitch: .6 }); if (m.still >= 3) { B.finishTo(b, w, 'truce'); return; } B.pose(b, 'hurt', .8); yield 1; if (b.turn > 1) yield* A.shots(b, w, 3, { fan: .4 }); return; }
      yield* A.charge(b, w, { speed: 2.4, warn: .5 }); yield* A.drops(b, w, 3, { gap: .35, atk: { sfx: 'slam', shakeBy: 5 } }); yield* A.shots(b, w, 3, { gap: .25, speed: 2.4, atk: { sfx: 'crossbow_shot' } });
    }, onStrike: () => ({ dmg: 3, text: '똑같이 휘둘러 똑같이 아프다. 때려서는 끝나지 않는다.' }),
    onBreak(b, w) { B.finishTo(b, w, 'truce'); return true; }, onClose(b, w, k, e) { e.aggro = false; w.run('s6_tower_fall', e); return true; } });
  X.s6_tower_enter = function* (w) { const e = w.robots('greedy_human')[0]; if (!e) return; const p = w.player; w.look(18 * T, 14 * T, 1); yield .8; if (!w.flag('ev_s6_tower')) { w.set('ev_s6_tower'); yield* w.walk(p, 18 * T, 17 * T, 150, 6); p.dir = 1; yield { say: 's6_tower_1' }; } else { p.x = 18 * T; p.y = 17 * T; } w.camTo = null; yield { battle: e }; };
  X.s6_tower_fall = function* (w, e) {
    const p = w.player; w.hazards = []; e.calm = true; w.look(e.x, e.y + 40, 1.3); yield { say: 's6_tower_2' }; yield { say: 's6_tower_2_still' }; w.sfx('electric'); w.kick(8); p.hurtT = .4; yield { say: 's6_tower_3' }; w.emit({ music: null });
    for (let i = 0; i < 6; i++) { w.fade = 1; yield .5; w.fade = .55; w.sfx('radio', { vol: Math.max(.05, .6 - i * .12) }); yield { say: 's6_memory_' + i }; } let t = 0; w.temp.hint = true; yield () => { t = w.input.held.act ? t + RW.DT : Math.max(0, t - RW.DT); w.fade = .55 - Math.min(.3, t * .15); return t > 1.6; }; w.temp.hint = null; yield { say: 's6_memory_hand' };
    w.fade = 0; w.emit({ music: 'ending_true' }); yield { say: 's6_not_alone' }; for (let i = 0; i < 5; i++) { w.fx('ring', p.x + (w.rng() - .5) * 200, p.y - 60 - w.rng() * 80); w.sfx('ui_ok', { pitch: 1 + i * .12 }); yield .3; } yield { say: 's6_names' }; w.set('s6_walk_on'); p.x = 18 * T; p.y = 32 * T; p.dir = 1; e.x = 18 * T; e.y = 12 * T; w.camTo = null; yield { say: 's6_walk' }; w.toast('천천히 다가간다.'); w.add({ kind: 's6_steps', x: e.x, y: e.y, foe: e, n: 0 });
  };
  // 네 걸음. 때리려 하면 뒤로 밀린다. 바람은 갈수록 세지만 걸음을 막지는 않는다
  D('s6_steps', { init(e) { e.draw = () => {}; }, update(e, w, dt) {
    const p = w.player, f = e.foe; if (w.script || w.dialogue) return; if (p.atk || w.input.pressed.includes('attack')) { p.atk = null; if (!e.cd) { e.cd = 1; w.move(p, 0, 40); w.run(function* () { yield { say: 's6_walk_strike' }; }); } return; } e.cd = 0;
    const d = p.y - f.y; if (e.n < 4) w.move(p, 0, (14 + e.n * 7) * dt); f.shake = .3 + e.n * .15; const need = [520, 380, 240, 96][e.n]; if (e.n < 4 && d < need) { const n = ++e.n; w.sfx('step_metal'); w.run(function* () { yield { say: 's6_walk_' + n }; if (n === 4) { f.hugOk = true; w.toast('E를 누르고 있기: 안아 준다'); } }); }
    if (f.hugOk && U.dist(p, f) < 60 && w.input.held.act) { e.t2 = (e.t2 || 0) + dt; p.moving = false; if (e.t2 > .5 && !e.done) { e.done = true; w.run('s6_hug_ev', f); w.remove(e); } }
  } });
  X.s6_hug_ev = function* (w, e) {
    const p = w.player; p.x = e.x - 14; p.y = e.y + 3; p.dir = 3; w.look(e.x, e.y - 10, 1.7); yield .5; yield { say: 's6_hug' }; let t = 0, early = false; yield () => { t += RW.DT; if (!w.input.held.act && t > .4) early = true; return early || t > 4; }; if (early) yield { say: 's6_hug_early' }; yield 1.6; yield { say: 's6_hug_after' };
    e.sprite = RW.SPRITES.greedy_holo ? 'greedy_holo' : e.sprite; w.fx('repaired', e.x, e.y - 14); w.sfx('repair_done'); yield { say: 's6_greedy_true' }; w.set('greedy_friend'); w.set('s6_tower_done'); w.fade = 1; yield .8; w.fade = 0; w.G.hp = w.G.maxHp; w.travel('s6_evening', 'tower');
  };

  // ---- 제2의 지구 ----
  M.define('s6_second', { name: '고리 아래 마을', w: 54, h: 34, music: 'second_earth', onEnter: 's6_second_enter', build(b, f) {
    b.fill('grass'); b.border('thicket'); b.road([[4, 18], [16, 18], [27, 18], [40, 18], [49, 14]], 2, 'path'); b.road([[27, 18], [27, 27]], 2, 'path'); b.road([[16, 18], [16, 10]], 2, 'path');
    for (const [n, x, y] of [['house_hill_a', 11, 11], ['house_hill_b', 22, 11], ['house_hill_a', 36, 12], ['house_hill_b', 45, 11], ['tree_big', 7, 25], ['tree_big', 47, 26], ['tree_big', 34, 27]]) b.prop(n, x, y);
    b.spawn('land', 5, 18.4, 3); person(b, 'human_villager_1', 19, 16.4, 's6_villager_a'); person(b, 'human_child', 24, 20.6, 's6_villager_b'); person(b, 'human_villager_3', 33, 16.6, 's6_villager_c'); person(b, 'human_villager_2', 13, 21, 's6_villager_stone');
    b.ent('s6_pump', 27, 28, { name: 's6_pump' }); b.ent('s6_hall', 16, 9.6, { name: 's6_hall' }); b.ent('s6_homedoor', 45, 13.4, { name: 's6_home' }); void f;
  } });
  const spot = (kind, prop, label, ev, when) => D(kind, { solid: prop ? [-14, -12, 28, 12] : undefined, init(e) { e.draw = (b, q, w, R) => { const n = typeof prop === 'function' ? prop(w) : prop, d = n && RW.PROPS[n]; if (d) R.prop(b, d, Math.round(q.x), Math.round(q.y)); if (when(w) && Math.floor(w.time * 2) % 2) { b.fillStyle = '#ffe1a3'; b.fillRect(q.x - 2, q.y - 62, 4, 4); } }; }, usable: (e, w) => when(w) ? { label, r: 34, use: () => w.run(ev, e) } : null });
  spot('s6_pump', w => w.flag('pump_fixed') ? 'pump_on' : 'pump', '펌프 살펴보기', 's6_pump_ev', w => !w.flag('pump_fixed')); spot('s6_hall', null, '촌장에게 가기', 's6_hall_ev', w => w.flag('pump_fixed') && !w.flag('screws_refused')); spot('s6_homedoor', null, '노랫소리가 나는 집', 's6_home_ev', w => w.flag('screws_refused') && !w.flag('tag_read'));
  X.s6_second_enter = function* (w) { if (w.flag('ev_s6_second')) return; w.set('ev_s6_second'); w.G.section = 6; yield .8; yield { say: 's6_second_land' }; yield { say: 's6_second_walk' }; w.toast('마을 아래쪽 펌프가 멎었다고 한다.'); w.autosave = true; };
  X.s6_pump_ev = function* (w, e) { w.look(e.x, e.y - 16, 1.5); yield { say: 's6_pump' }; w.temp.hint = true; for (let i = 0; i < 3; i++) { let t = 0; yield () => { if (w.input.held.act) { t += RW.DT; if (Math.floor(t * 8) !== Math.floor((t - RW.DT) * 8)) w.sfx('grind', { vol: .5 }); } return t > .9; }; w.sfx('clunk'); if (i === 1) yield { say: 's6_pump_turn' }; } w.temp.hint = null; w.sfx('water_flow'); w.fx('splash', e.x, e.y, { n: 20 }); yield { say: 's6_pump_done' }; w.set('pump_fixed'); w.toast('촌장이 위쪽 길 끝에서 부른다.'); w.autosave = true; };
  X.s6_hall_ev = function* (w) { yield { say: 's6_hall' }; yield { say: 's6_hall_screws' }; w.set('screws_refused'); yield .4; yield { say: 's6_mother' }; w.toast('동쪽 끝 집에 불이 켜져 있다.'); w.autosave = true; };
  X.s6_home_ev = function* (w) { w.fade = 1; yield .7; w.fade = .35; yield { say: 's6_home' }; yield { say: 's6_tag' }; w.set('tag_read'); w.fade = 1; yield .9; w.fade = 0; yield { say: 's6_morning' }; w.fade = 1; yield 1.2; w.fade = 0; w.travel('s6_return', 'ship'); };

  // ---- 4년 뒤, 마지막 산책 ----
  M.define('s6_return', { name: '메츄라의 숲', w: 52, h: 26, music: 'ending_true', noSave: true, onEnter: 's6_return_enter', build(b, f) {
    b.fill('grass'); b.border('thicket'); b.road([[3, 14], [14, 14], [26, 12], [38, 14], [46, 11]], 2, 'path'); for (const [n, x, y] of [['tree_big', 9, 8], ['tree_big', 18, 7], ['tree_big', 31, 7], ['tree_big', 12, 20], ['tree_big', 24, 21], ['tree_big', 40, 21]]) b.prop(n, x, y); b.prop('house_small', 46, 9.4);
    b.spawn('ship', 4, 14.4, 3); const F = ['bioment', 'secon', 'terby', 'firut', 'construp', 'dicker', 'log', 'track', 'jener', 'flyin', 'skilder', 'mischet', 'naro'].filter(id => RW.SPRITES[id] && (['bioment', 'naro', 'track', 'skilder'].includes(id) || f['repaired_' + id])); F.forEach((id, i) => person(b, RW.SPRITES[id + '_fixed'] ? id + '_fixed' : id, 11 + (i % 7) * 2.3, i < 7 ? 11.6 : 17, null, { name: id }));
    b.ent('s6_memo', 25, 14.6, { name: 'rock', scene: 's6_return_rock', prop: 'rock_flat', n: 0 }); b.ent('s6_memo', 35, 11, { name: 'grave', scene: 's6_return_grave', prop: 'grave', n: 1 }); b.ent('s6_memo', 46, 11.6, { name: 'door', scene: 's6_return_door', last: true, n: 2 });
  } });
  D('s6_memo', { init(e) { e.draw = (b, q, w, R) => { const d = RW.PROPS[q.prop]; if (d) R.prop(b, d, Math.round(q.x), Math.round(q.y)); }; }, usable: (e, w) => e.done ? null : { label: e.last ? '문 앞으로' : e.n ? '라디오를 켠다' : '팥빵을 놓는다', r: 34, use: () => w.run('s6_memo_ev', e) } });
  X.s6_memo_ev = function* (w, e) { w.look(e.x, e.y - 14, 1.5); yield { say: e.scene }; e.done = true; if (!e.last) { w.camTo = null; return; } w.fade = 1; yield 1.2; w.fade = .4; w.sfx('radio'); yield { say: 's6_end' }; w.set('end_true'); w.set('section6_done'); w.set('cleared_section_6'); RW.Endings.reach(w.G, 'end_true'); w.G.record.m_true = true; if (w.storage) RW.Save.store(w.storage, w.G); w.fade = 0; w.emit({ chapterEnd: 6, ending: 'end_true' }); };
  X.s6_return_enter = function* (w) { if (w.acid && !w.flag('acid_repaired')) w.acid = null; w.look(14 * T, 14 * T, 1); yield 1; yield { say: 's6_return' }; w.camTo = null; };
  void tell;
})(globalThis);
