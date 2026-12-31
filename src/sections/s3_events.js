// 기지, 연료동, 옛 연구동, 군항의 이벤트
(function (g) {
  'use strict';
  const RW = g.RW, S = RW.State, X = RW.Scripts, D = RW.Things.define, Z = RW.S3, T = 32, say = id => ({ say: id }), line = (who, text) => ({ say: [{ who, text }] });
  const obj0 = RW.Objective; RW.Objective = G => { const f = G.flags; if (G.section !== 3) return obj0 ? obj0(G) : ''; if (!f.s3_shade) return '그늘까지 간다.'; if (!f.sos_done) return '나무 여섯을 밀어 O를 채운다.'; if (!f.s3_escaped) return '붉은 눈을 피해 숲으로 달린다.'; if (!f.s3_food_done) return '과일 다섯, 물고기 둘.'; if (!f.s3_night_past) return '북서쪽 동굴에서 밤을 넘긴다.'; if (!f.s3_taken) return '숲을 지나 북동쪽으로 간다. 쉬어도 된다.'; if (!f.toolbox_back) return '창고에서 공구상자를 되찾는다.'; if (!f.s3_power) return '지하 연료동에서 관을 잠그고 전원을 돌린다.'; if (f.hostile && !f.titan_done) return '군항으로 간다.'; if (!f.s3_jener_over && !f.hostile) return '북쪽 지휘실 앞마당으로 간다.'; if (!f.s3_fire_over) return '서쪽 소각로로 간다.'; return '군항의 배에 오른다.'; };

  X.s3_base_enter = function* (w) { if (w.flag('ev_s3_base')) return; w.set('ev_s3_base'); if (w.G.stash) w.toast('병사들에게는 아직 명령이 남아 있다. 노란 시야를 피한다.'); };
  X.s3_need_tools = function* () { yield line('아론', '빈손으로는 못 내려간다. 공구상자부터.'); }; X.s3_incin_deny = function* () { yield line('', '문이 뜨겁다. 안에서 무언가 숨을 쉰다.'); };
  X.s3_toolbox = function* (w) { yield say('s3_toolbox'); Z.restore(w); w.set('toolbox_back'); w.sfx('item_get'); yield say('s3_hook'); w.set('has_hook'); if (!S.count(w.G, 'hook')) w.give('hook'); w.G.tool = 'hook'; if (!S.has(w.G, 'pliers')) { w.give('pliers'); if (!S.isUpgraded(w.G)) S.equip(w.G, 'pliers'); } w.toast('L 자석 갈고리: 쇠고리에는 내가 끌려가고, 쇠붙이는 끌려온다. R로 도구 바꾸기.'); w.autosave = true; };

  // ---- 연료동 ----
  X.s3_under_enter = function* (w) { if (w.flag('ev_s3_under')) return; w.set('ev_s3_under'); yield line('', '연료관이 셋이다. 빨강, 노랑, 검정. 전부 소각로로 이어진다.'); };
  X.s3_valve = function* (w, e) { const n = ['s3_v_red', 's3_v_yel', 's3_v_blk'].filter(k => w.flag(k)).length; w.set('valves_closed', n); w.sfx('lever'); w.toast(`관을 잠갔다. ${n}/3`); w.look(e.x, e.y, 1.2); yield .7; w.autosave = true; };
  X.s3_power = function* (w, e) { e.on = false; if (w.flag('s3_power')) { yield line('', '전원은 군항으로 돌아가 있다.'); return; } if (!(w.G.flags.valves_closed > 0)) { yield line('아론', '압력이 전부 소각로로 간다. 관을 하나라도 잠가야 돌아가겠다.'); return; } w.set('s3_power'); w.sfx('charge'); w.kick(5); yield .8; yield line('', w.G.flags.valves_closed >= 3 ? '관이 모두 조용하다. 멀리 군항에 불이 켜진다.' : '군항에 불이 켜진다. 잠그지 않은 관에서는 아직 연료 흐르는 소리가 난다.'); w.toast(w.flag('hostile') ? '지상동 북쪽을 지나 서쪽 문으로 나가면 군항이다.' : '지상동 북쪽 앞마당의 문이 열렸다.'); w.autosave = true; };
  D('rope', { init(e) { e.rad = 12; e.n = 0; e.onBurn = (w, q) => { if (q.gone) return; q.gone = true; w.fx('spark', q.x, q.y - 10, { n: 16 }); w.sfx('fire'); w.set('s3_rope'); w.toast('밧줄이 타서 격자가 올라간다.'); }; e.art = 'rope_net'; }, hit(e, w) { e.flash = .1; w.sfx('hit_soft'); if (++e.n >= 5) e.onBurn(w, e); }, usable: () => ({ label: '밧줄', use: w => w.toast('두껍다. 불이면 단번에 끊어지겠다.') }) });
  X.s3_letters = function* (w) { yield w.robots('burner').some(e => e.repaired) ? say('burner_letters') : line('', '재 속에 타지 않은 봉투가 쌓여 있다. 누가 태우지 못한 것 같다.'); };

  // ---- 받는 이 없는 보고 ----
  X.s3_radio = function* (w) {
    const f = w.G.flags, men = w.robots('sentry').filter(e => e.repaired).length; if (f.soldiers_reported) { yield line('', '수신기에 불이 켜져 있다. 이제 받는 이가 있다.'); return; } if (!men) { yield line('', '통신기가 꺼져 있다. 같이 들을 병사가 있으면 좋겠다.'); return; } if (S.count(w.G, 'radio_crystal') < 2) { yield line('아론', `무전 수정이 둘 있어야 켜지겠다. 지금은 ${S.count(w.G, 'radio_crystal')}개.`); return; }
    S.takeItem(w.G, 'radio_crystal', 2); w.sfx('radio'); yield 1; yield say('s3_report'); f.soldiers_reported = true; w.give('heart_screw'); w.toast('병사들이 이름을 지어 달라고 한다. 말을 걸어 보자.'); w.autosave = true;
  };
  const NAMES = [['하나', '넷', '아침'], ['소금', '콩', '우산'], ['이상', '없음', '보고'], ['이상', '없음', '볕'], ['바위', '조개', '바람'], ['일곱', '점심', '단추'], ['모래', '파도', '등대'], ['끝', '다시', '안녕']];
  X.s3_name = function* (w, e) {
    const f = w.G.flags, k = 'name_sentry_' + e.key.replace(/\W/g, '_'); if (f[k]) { yield line(f[k], '이름을 불러 주셨습니다. 대답은, 네. 입니다.'); return; } const taken = Object.keys(f).filter(q => q.startsWith('name_sentry_')), pool = NAMES[taken.length % NAMES.length].filter(n => !taken.some(q => f[q] === n));
    yield say('s3_names'); let pick = 0; w.say([{ who: '', text: '뭐라고 부를까?', choices: pool.map(n => ({ label: n })) }], () => { pick = w.lastChoice; }); yield () => !w.dialogue; f[k] = pool[pick]; w.sfx('item_get'); yield line(pool[pick], RW.DIALOGUE.s3_name_after[0].text);
    const all = Object.keys(f).filter(q => q.startsWith('name_sentry_')).map(q => f[q]); if (all.includes('이상') && all.includes('없음') && !f.ev_s3_pair) { f.ev_s3_pair = true; yield say('s3_name_pair'); } w.autosave = true;
  };

  // ---- 다섯 개의 문과 옛 연구동 ----
  X.s3_doors = function* (w) { if (!w.flag('ev_s3_doors')) { w.set('ev_s3_doors'); yield say('look_s3_doors'); } let k = 5; w.say([{ who: '', text: '어느 문을 열까?', choices: ['첫째', '둘째', '셋째', '넷째', '다섯째', '그만둔다'].map(l => ({ label: l })) }], () => { k = w.lastChoice; }); yield () => !w.dialogue; if (k === 5) return; if (k === 2) { w.set('egg1_door'); w.set('zone_oldlab'); w.sfx('gate_open'); w.travel('s3_oldlab', 'door'); } else { w.sfx('clang'); yield line('', '문 뒤는 벽이다. 벽에 문을 그려 둔 것 같다.'); } };
  const mark = (G, k, v) => { const a = G.record[k] = G.record[k] || []; if (!a.includes(v)) a.push(v); };
  X.s3_lab_enter = function* (w) { if (w.flag('ev_s3_lab')) return; w.set('ev_s3_lab'); mark(w.G, 'zones', 'z3'); yield line('', '전등이 저 혼자 켜진다. 의자가 저 혼자 돈다.'); };
  const SP = [[4.6, 10], [13, 12], [9.4, 8.6]];
  D('program', { init(e) { e.sprite = 'program2'; e.dir = 0; }, usable: () => ({ label: '말 걸기', r: 8, use: (w, e) => w.run('s3_program_hunt', e) }) });
  X.s3_program_hunt = function* (w, e) { const L = RW.DIALOGUE.s3_program; if (e.n < 2) { yield { say: [L[e.n]] }; e.n++; w.fx('slow', e.x, e.y - 10); w.sfx('teleport'); e.x = SP[e.n][0] * T; e.y = SP[e.n][1] * T; return; } w.say(L.slice(2)); yield () => !w.dialogue; w.set('s3_prog_seen'); e.gone = true; if (w.flag('program_accept')) w.give('program_box'); else w.add({ kind: 'look', x: 14 * T, y: 12 * T, r: 8, label: '말 걸기', script: 's3_program_again' }); w.autosave = true; };
  X.s3_program_again = function* (w) { if (!w.flag('s3_prog_left')) { w.set('s3_prog_left'); yield line('오락기', '내일 또 와. 내일은 금방 오니까.'); return; } yield say('s3_program_retry'); if (X.s7_program_max) yield* X.s7_program_max(w); else yield line('', '뼈는 반쯤 일어서다가 도로 누웠다.'); };
  X.s3_arcade = function* (w) { yield say('look_s3_arcade'); if (w.flag('egg5')) return; let k = 0; yield () => { if (w.input.held.right) k += RW.DT / 4; if (w.input.pressed.includes('cancel')) k = 9; w.temp.hint = `D를 누르고 있기 · ${Math.min(100, Math.round(k * 100))}%`; return k >= 1; }; w.temp.hint = null; if (k > 8) return; yield say('s3_arcade_end'); w.set('egg5'); mark(w.G, 'eggs', 'e5'); w.autosave = true; };

  // ---- 떠남 ----
  // 이 지역에서 부순 로봇 수(되살린 로봇은 빠진다)
  Z.lost3 = G => Object.keys(G.flags).filter(k => /^broke_(s3_|jener$)/.test(k)).length;
  X.s3_board = function* (w) {
    const f = w.G.flags; if (!(f.s3_fire_over || f.greedy_hand_taken)) { yield line('아론', '아직 갈 수 없다. 소각로가 울린다.'); return; }
    if (f.repaired_log) w.add({ kind: 'npc', sprite: 'log', name: 'log', x: 20.6 * T, y: 20.6 * T, dir: 2 }); w.look(20 * T, 19 * T, 1.2); yield .6; yield say('s3_leave'); if (f.has_flare && !S.count(w.G, 'flare')) w.give('flare');
    const named = Object.keys(f).filter(k => k.startsWith('name_sentry_')).map(k => f[k]); if (named.length) yield line('병사들', named.map(n => n + ', 이상 없음.').join(' ') + ' 다만, 아쉬움이 있음.');
    // G3: 정의 루트의 셋째 관문. 하나라도 뿌리치지 않았으면 노멀로 돌아온다
    if (f.hostile && !(f.titan_done && f.greedy_hand_refused && Z.lost3(w.G) >= 3)) delete f.hostile; f.cleared_section_3 = true; f.section3_done = true; w.sfx('boss_rumble', { vol: .4 });
    const N = RW.SECTIONS[4]; if (N && N.start) { w.G.section = 4; w.travel(N.start.map, N.start.spawn); return; } yield say('next_version'); w.autosave = true; w.emit({ chapterEnd: 3 });
  };
})(globalThis);
