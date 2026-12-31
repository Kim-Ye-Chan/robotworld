// 5섹션의 끝: 발사장(불살), 거인 그리디(노멀), 별의 방(정의), 은신처, 감옥
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, X = RW.Scripts, D = RW.Things.define, S5 = RW.S5, M = RW.Maps, K = RW.BattleKit, B = RW.Battle, { P, T: A, tell } = K, T = 32;
  const JOBS = ['log', 'jener', 'flyin', 'skilder', 'mischet'], jobs = w => w.ents.filter(e => e.kind === 's5_job'), line = (...a) => S5.lines(...a);
  const drawRocket = S5.art('rocket', (b, q) => { b.fillStyle = '#1d1020'; b.fillRect(q.x - 26, q.y - 120, 52, 120); b.fillStyle = '#e8e4f0'; b.fillRect(q.x - 22, q.y - 112, 44, 104); b.fillStyle = '#ff9ac4'; b.fillRect(q.x - 22, q.y - 84, 44, 8); b.fillStyle = '#22304e'; b.fillRect(q.x - 9, q.y - 66, 18, 18); });

  // ---- 발사장 ----
  D('s5_rocket', { solid: [-28, -26, 56, 26], init(e) { e.draw = drawRocket; }, usable: (e, w) => ({ label: w.flag('s5_jobs_ok') ? '로켓에 타기' : '살펴보기', r: 26, use: () => w.flag('s5_jobs_ok') ? w.run('s5_board') : w.say(line('혼자 타기에는 크고 다 같이 타기에는 작다. 문이 아직 잠겨 있다.')) }) });
  D('s5_job', { init(e, w) { e.done = !!(w && w.flag('s5_did_' + e.who)); e.draw = (b, q, w2, R) => { const h = S5.has(w2, q.who); if (h && RW.SPRITES[q.who]) { const id = RW.SPRITES[q.who + '_fixed'] ? q.who + '_fixed' : q.who; R.sprite(b, id, RW.SPRITES[id].rows.down || 0, q.done ? Math.floor(w2.time * 4) % 4 : 0, q.x + 26, q.y); } b.fillStyle = '#1d1020'; b.fillRect(q.x - 11, q.y - 26, 22, 26); b.fillStyle = q.done ? '#9df0a8' : '#ffb35c'; b.fillRect(q.x - 7, q.y - 22, 14, 9); }; },
    usable: (e, w) => e.done ? null : { label: `${e.label} · ${S5.has(w, e.who) ? '부탁하기' : '직접 하기'}`, r: 24, use: () => w.run('s5_job_do', e) } });
  X.s5_job_do = function* (w, e) {
    const friend = S5.has(w, e.who); yield { say: friend ? 's5_job_' + e.who : 's5_job_self' }; let t = 0; const sec = friend ? .8 : 1.8; yield () => { t += RW.DT; if (Math.floor(t * 6) !== Math.floor((t - RW.DT) * 6)) { w.sfx('repair_tick', { pitch: .8 + t * .4 }); w.fx('spark', e.x, e.y - 14, { n: 3 }); } return t > sec; };
    e.done = true; w.set('s5_did_' + e.who); w.sfx('repair_done'); w.fx('repaired', e.x, e.y - 18); w.autosave = true; if (jobs(w).every(q => q.done)) { yield .4; yield { say: 's5_jobs_done' }; w.set('s5_jobs_ok'); w.toast('로켓의 문이 열렸다.'); }
  };
  S5.launchStart = w => { w.G.section = 5; };
  X.s5_launch_enter = function* (w) { if (w.flag('ev_s5_launch')) return; w.set('ev_s5_launch'); w.look(28 * T, 16 * T, .9); yield 1; yield { say: 's5_launch_jobs' }; };
  X.s5_board = function* (w) {
    w.set('s5_farewell_on'); w.look(28 * T, 18 * T, 1.3); yield .4; yield { say: 's5_farewell' }; for (const id of [...JOBS, 'track']) if (S5.has(w, id)) yield { say: 's5_farewell_' + id }; yield { say: 's5_farewell_self' }; w.emit({ music: null }); yield { say: 's5_liftoff' };
    const r = w.find('s5_rocket', 's5_rocket') || w.ents.find(q => q.kind === 's5_rocket'); let t = 0, v = 0; w.sfx('fire'); yield () => { t += RW.DT; v += 60 * RW.DT; if (r && t > .8) r.y -= v * RW.DT; if (Math.floor(t * 8) !== Math.floor((t - RW.DT) * 8)) { w.kick(6); if (r) w.fx('dust', r.x, r.y, { n: 8 }); } w.fade = U.clamp((t - 2.2) / 1.4, 0, 1); return t > 3.8; };
    yield { say: 's5_liftoff_after' }; w.fade = 0; w.set('section5_done'); w.set('cleared_section_5'); w.set('s5_true_done'); const s = RW.SECTIONS[6] && RW.SECTIONS[6].start; if (s) { w.G.section = 6; w.G.hp = w.G.maxHp; w.travel(s.map, s.spawn); }
  };

  // ---- 거인 그리디. 다섯 구역의 고장을 차례로 만난다. 모두 고치거나, 하나라도 부순다 ----
  M.define('s5_giant', { name: '기울어진 도시', w: 44, h: 30, music: 'boss_greedy', noSave: true, onEnter: 's5_giant_enter', build(b) {
    b.fill('pad_sky'); b.blob(22, 16, 18, 11, 'pad_floor', .06, true); for (let a = 0; a < 6.28; a += .05) b.set(22 + Math.cos(a) * 9, 15 + Math.sin(a) * 6, 'pad_line'); b.spawn('ground', 22, 23, 1); b.robot('greedy_giant', 22, 13);
    for (const [x, y] of [[10, 13], [34, 14], [12, 20], [32, 21]]) b.prop('launch_tank', x, y); b.light(22, 13, 190, '#ffb35c'); b.light(10, 18, 110, '#cfe4ff'); b.light(34, 18, 110, '#ffb6d8');
  } });
  const AREAS = [['foot', '무릎까지 묻힌 다리', [.35, .9], '바위와 뿌리가 엉켰다. 숲에서 가져온 것이다.', '흙과 뿌리를 걷어 낸다.'], ['belly', '물이 새는 배', [.5, .65], '관이 스무 갈래다. 어느 것도 끝까지 이어지지 않는다.', '새는 관을 이어 준다.'], ['arm', '쇠사슬 두른 팔', [.2, .5], '크레인과 울타리와 군번줄. 놓으면 될 것을 쥐고 있다.', '쥔 손을 하나씩 편다.'], ['chest', '간판이 붙은 가슴', [.5, .42], '가게 이름이 여럿이다. 사람이 살던 집도 하나 있다.', '간판을 제자리로 돌려 단다.'], ['heart', '맨 위의 빈 자리', [.5, .2], '아무것도 없다. 여기가 제일 아파 보인다.', '빈 자리에 손을 대고 있어 준다.']];
  const voice = (b, n) => { const l = RW.DIALOGUE['s5_giant_voice_' + String(n).padStart(2, '0')]; if (l) B.say(b, l[0].text, '그리디', 2.2); };
  const swing = [function* (b, w) { const L = yield* A.drops(b, w, 3, { gap: .5, atk: { r: 34, kind: 'root', sfx: 'boss_slam', shakeBy: 8 } }); return [...L, yield* A.wave(b, w, { speed: 1.3 })]; }, function* (b, w) { return [yield* A.sweep(b, w, { speed: 2.1, warn: .8, atk: { wide: 42, kind: 'wave', sfx: 'water_flow' } }), ...(yield* A.shots(b, w, 5, { fan: .35 }))]; }, function* (b, w) { return [yield* A.line(b, w, { wide: 34, warn: .85, atk: { kind: 'chain', sfx: 'grind', shakeBy: 6 } }), yield* A.line(b, w, { wide: 34, warn: .6, atk: { kind: 'chain', sfx: 'grind' } })]; }, function* (b, w) { return yield* A.drops(b, w, 5, { gap: .3, wide: true, atk: { r: 30, kind: 'sign', sfx: 'slam', shakeBy: 5 } }); }, function* (b, w) { const L = yield* A.shots(b, w, 3, { gap: .5, speed: 1.2, atk: { kind: 'light' } }); return [...L, yield* A.wave(b, w, { speed: 1 })]; }];
  K.define('greedy_giant', { story: true, music: 'boss_greedy', keepStage: true, noCircle: true,
    parts: [...AREAS.map(([id, name, at, text], i) => P(id, name, at, text, { stage: i + 1, fault: true, tight: 5, tools: ['turn', 'flat', 'dig', 'hand'], openText: `${name}이 이쪽으로 기울었다. 손이 닿는다.` }))],
    stages: AREAS.map((_, i) => ({ hp: 22, leave: function* (b) { B.pose(b, 'hurt', 1); voice(b, i * 4 + 4); yield 1.8; } })),
    *turn(b, w) { const i = b.mem.stage - 1; voice(b, i * 4 + 1 + (b.turn % 3)); const L = yield* swing[i](b, w); if (!L.some(a => a.hurt) && tell(b, w, AREAS[i][0], 1)) return; if (b.turn - (b.mem.stageTurn || 1) > 1) yield* swing[(i + 1) % 5](b, w); },
    onParry(b, w) { tell(b, w, AREAS[b.mem.stage - 1][0], 2); }, onBreak(b, w) { w.set('ev_giant_broke'); return false; }, onRepaired(b) { b.def.repair = steps(Math.min(5, b.mem.stage + 1)); return false; }, init(b) { b.def.repair = steps(b.mem.stage || 1); }, repair: null,
    onClose(b, w, k, e) { e.aggro = false; e.gone = true; w.run(k === 'repaired' && !w.flag('ev_giant_broke') ? 's5_giant_mercy_ev' : 's5_giant_break_ev', e); return true; } });
  const steps = n => [{ kind: ['pull', 'turn', 'pull', 'turn', 'hold'][n - 1], dir: n === 2 ? 'left' : 'right', n: 6, sec: 2, text: AREAS[n - 1][4] }, { kind: 'hold', sec: 1.1, text: '떨림이 멎을 때까지 그대로 있는다.' }];
  if (!RW.SPRITES.greedy_giant && RW.SPRITES.greedy_earth) RW.SPRITES.greedy_giant = RW.SPRITES.greedy_earth; // 거인 전용 그림이 아직 없어 흙의 그리디를 크게 쓴다
  RW.Battlers.get('greedy_giant').repair = steps(1); if (!RW.Robots.has('greedy_giant')) RW.Robots.define('greedy_giant', { shape: { rad: 46, hw: 40, hh: 18, mass: 999 } });
  X.s5_giant_enter = function* (w) { const e = w.robots('greedy_giant')[0]; if (!e || e.gone) return; w.look(e.x, e.y + 30, 1); if (!w.flag('ev_s5_giant')) { w.set('ev_s5_giant'); for (let i = 0; i < 4; i++) { w.kick(9); w.sfx('rubble'); yield .25; } yield { say: 's5_giant_intro' }; } yield .3; w.camTo = null; yield { battle: e }; };
  function* home(w, id) { w.hazards = []; yield { say: 's5_orbit_normal' }; if (w.flag('acid_repaired')) yield { say: 's5_orbit_home' }; yield { say: 's5_' + id }; w.set('ev_giant_broke', false); w.set('ev_s5_giant', false); S5.finish(w, id); }
  X.s5_giant_mercy_ev = function* (w) { w.kick(8); w.sfx('rubble'); yield .6; yield { say: 's5_giant_mercy' }; yield* home(w, 'end_normal_mercy'); };
  X.s5_giant_break_ev = function* (w) { w.kick(12); w.sfx('robot_break'); yield .8; yield { say: 's5_giant_break' }; yield* home(w, 'end_normal_break'); };

  // ---- 별의 방: 나로 ----
  M.define('s5_stars', { name: '별이 들어온 방', w: 40, h: 26, music: 'boss_naro', noAcid: true, noSave: true, dark: .25, onEnter: 's5_stars_enter', build(b) { b.fill('star_void'); b.blob(20, 14, 17, 10, 'star_floor', .05, true); b.spawn('start', 20, 20, 1); b.robot('naro', 20, 11); for (const [x, y, c] of [[20, 11, '#ff9ac4'], [9, 9, '#cfe4ff'], [31, 9, '#cfe4ff'], [12, 19, '#d9ccff'], [28, 19, '#d9ccff']]) b.light(x, y, 130, c); } });
  if (!RW.Robots.has('naro')) RW.Robots.define('naro', { shape: { rad: 14, hw: 10, hh: 7, mass: 5 } });
  // 나로: 포털이 닫힐 때 두 곳에 있다. 그림자가 있는 쪽을 맞받는다
  const am = K.armor('memory', '맞았는데 맞은 자리가 없다. 두 곳 가운데 그림자가 있는 쪽이다.');
  K.define('naro', { hp: 64, story: true, music: 'boss_naro',
    parts: [P('memory', '잊지 못하는 머리', [.5, .2], '오래된 일과 방금 일이 똑같이 선명하다. 다음에 무엇이 올지도 이미 본 얼굴이다. 하나도 맞지 않고 넘기면 놀란다.', { openText: '처음 보는 일이라는 듯 멈췄다.' }), P('portal', '분홍빛 문', [.75, .55], '닫힐 때 잠깐, 두 곳에 있다.'), P('hands', '작은 손', [.3, .6], '연필 자국이 있다. 무엇을 오래 적은 손이다.')],
    onStrike: am.onStrike, onEnemyEnd: am.onEnemyEnd, onParry(b, w) { tell(b, w, 'memory', 2); },
    *turn(b, w) {
      const f = b.foe, L = []; if (b.turn === 3) { const l = RW.DIALOGUE.s5_naro_screens; if (l) B.say(b, l[0].text, '', 2.4); }
      for (let i = 0; i < 2 + (b.turn > 1); i++) { w.sfx('teleport'); B.fx(b, w, 'dust', { x: f.x, d: f.d, n: 10 }); f.x = (w.rng() - .5) * 1.5; f.d = .5 + w.rng() * .7; yield .35; L.push(yield* A.line(b, w, { wide: 22, warn: .6, atk: { kind: 'laser', sfx: 'laser' } })); }
      yield* K.home(b, w); L.push(...(yield* A.drops(b, w, 3, { gap: .4, atk: { kind: 'portal', sfx: 'teleport' } }))); if (!L.some(a => a.hurt) && tell(b, w, 'memory', 1)) return; yield* A.shots(b, w, 7, { fan: .26, speed: 1.8 }); if (f.hp < f.hpMax * .5) { yield* A.wave(b, w, { speed: 1.5 }); yield* A.wave(b, w, { speed: 1.9 }); }
    },
    onClose(b, w, k, e) { e.aggro = false; w.run('s5_naro_down_ev', e); return true; } });
  X.s5_stars_enter = function* (w) { const e = w.robots('naro')[0]; if (!e) return; w.look(e.x, e.y + 30, 1.1); yield .5; if (!w.flag('ev_s5_stars')) { w.set('ev_s5_stars'); yield { say: 's5_naro_fight' }; } w.camTo = null; yield { battle: e }; };
  X.s5_naro_down_ev = function* (w, e) { w.emit({ music: null }); e.broken = true; e.act = 'broken'; w.look(e.x, e.y, 1.5); yield .8; yield { say: 's5_naro_down' }; w.set('naro_down'); w.fade = 1; yield { say: 's5_end_justice' }; w.fade = 0; w.set('ev_s5_stars', false); S5.finish(w, 'end_justice'); };

  // ---- 은신처: 고치겠다고 하고는 돌아오지 않은 길 ----
  M.define('s5_hide', { name: '숨은 집', w: 20, h: 14, music: 'alone', noAcid: true, noSave: true, dark: .3, onEnter: 's5_hide_enter', build(b) { b.fill('lab_wall'); b.rect(4, 4, 12, 7, 'lab_floor_b', true); b.spawn('door', 10, 9.6, 1); b.light(10, 7, 110, '#ffd9a0'); b.prop('lab_shelf', 6, 5.4); b.prop('lab_bench', 13.4, 8.6); } });
  X.s5_hide_enter = function* (w) { yield .8; yield { say: line('오두막. 창마다 판자를 댔다. 틈으로 들어온 빛이 바닥에 줄을 그었다.', '산길 바위에 나가 보았다. 빵은 없다.') }; for (const l of ['둘째 날. 라디오를 아주 작게 켰다. 노래 대신 문밖의 소리를 들었다.', '셋째 날. 물을 떠 왔다. 발자국을 지우면서 왔다.', '넷째 날. 고칠 이름을 적었다. 첫 줄이 자꾸 바뀐다.', '다섯째 날 밤, 누가 문을 두드린다. 세 번. 기다렸다가, 다시 세 번.', '열 것인지 고르지 못했다. 불이 먼저 꺼졌다.']) { w.fade = 1; yield .6; w.fade = 0; yield .4; yield { say: line(l) }; } w.fade = 1; yield 1.2; S5.finish(w, 'end_hiding'); };

  // ---- 감옥: 일곱 날 ----
  S5.prisonStart = w => { w.set('s5_cells_open', false); };
  X.s5_prison_days = function* (w) { yield 1; for (let i = 1; i <= 7; i++) { w.fade = 1; yield .5; w.fade = 0; yield .5; yield { say: 's5_prison_' + i }; w.sfx('clang', { vol: .3 }); } w.fade = 1; yield 1; S5.finish(w, 'end_prison'); };
  RW.MAPS.s5_prison && (RW.MAPS.s5_prison.onEnter = RW.MAPS.s5_prison.onEnter || 's5_prison_days');
})(globalThis);
