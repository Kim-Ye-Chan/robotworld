// 2섹션의 전투: 체이쉽, 레스쿠드, 돌핏, 돌핏 앤트비, 로그, 물 그리디, 뇌우의 로그
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, B = RW.Battle, K = RW.BattleKit, { P, T, tell, G } = K, D = K.define;
  // 체이쉽: 물을 쏠 때마다 제가 밀린다. 앞에 서서 뒤로 밀리게 하면 말뚝에 걸린다
  D('chaiship', { hp: 20, spin: 1.6,
    parts: [P('joint', '무릎 이음새', [.5, .7], '배와 다리가 한 이음새에 물려 있다. 뒤로 떠밀려 말뚝에 걸리면 벌어지겠다.', { vague: '물 밑의 무릎', fault: true, openText: '말뚝에 걸렸다! 무릎 이음새가 벌어졌다.' }), P('prow', '뱃머리', [.5, .25], '무릎과 같은 쪽을 본다. 돌릴 때마다 몸 전체가 따라 돈다.'), P('hose', '물대포', [.7, .45], '쏘고 나면 물이 한참 샌다. 힘은 세고 발은 없다.')],
    *turn(b, w) { const f = b.foe, m = b.mem; m.back = m.back || 0; for (let i = 0; i < 3; i++) { const a = yield* T.line(b, w, { wide: 26, warn: .75 - i * .08, atk: { kind: 'jet', sfx: 'water_flow', shakeBy: 4 } }); m.back += f.face > .5 && f.face < 2.6 && !a.hurt ? 1 : 0; let t = 0; yield dt => { t += dt; f.d = Math.min(1.34, f.d + dt * .35); return t > .3; }; if (m.back >= 3) { m.back = 0; w.sfx('clunk'); B.expose(b, w, 'joint'); return; } } yield* K.home(b, w); },
    repair: [{ kind: 'pull', dir: 'left', n: 5, text: '걸린 무릎을 말뚝에서 뺀다.' }, { kind: 'turn', dir: 'right', n: 8, text: '반쯤 접힌 이음새를 마저 돌린다.' }, { kind: 'hold', sec: 1.2, text: '물이 빠질 때까지 받쳐 준다.' }] });
  // 레스쿠드: 구명줄을 막고 버티면 집게가 제 튜브를 문다
  D('rescued', { hp: 24,
    parts: [P('claw', '집게팔', [.25, .5], '다른 로봇의 왼팔이다. 힘을 뺄 줄 모른다. 받아 내고 버티면 제 튜브를 물 것이다.', { vague: '왼팔', fault: true, openText: '집게가 제 튜브를 물었다! 왼팔이 멈췄다.' }), P('tube', '구명 튜브', [.5, .65], '바람이 반쯤 빠졌다. 이름 여섯 개가 적혀 있다.'), P('lamp', '경광등', [.5, .12], '쉬지 않고 돈다. 구할 사람이 있다는 뜻이다.')],
    *turn(b, w) { for (let i = 0; i < 2 + (b.turn > 2); i++) { yield* T.line(b, w, { wide: 16, warn: .65, atk: { kind: 'rope', sfx: 'throw' } }); yield .2; } yield* T.charge(b, w, { speed: 1.7, warn: .6 }); },
    onParry(b, w) { tell(b, w, 'claw', 1); }, onHurt(b, w) { if (b.me.guard) tell(b, w, 'claw', 2); },
    repair: [{ kind: 'pull', dir: 'right', n: 6, text: '물린 튜브를 집게에서 빼낸다.' }, { kind: 'turn', dir: 'left', n: 7, text: '집게의 조임 나사를 푼다.' }, { kind: 'time', speed: 1.1, text: '힘을 뺀 자리에서 멈춘다.' }] });
  // 돌핏: 원을 그리며 튀어 오른다. 안쪽에서 떠올라 넘기면 제풀에 뒤집힌다
  const leap = function* (b, w, part, n) { const f = b.foe, s = 1; let t = 0; f.pose = 'walk'; yield dt => { t += dt; const a = PI2 * t / 2.2 * s; f.x = Math.sin(a) * .8; f.d = .7 + Math.cos(a) * .3; return t > 1.1; }; const a = yield* T.charge(b, w, { speed: 2.2, warn: .5, back: 0, atk: { height: 'low', kind: 'leap', sfx: 'water' } }); if (!a.hurt && (b.mem.air || 0) > 0) { b.mem.air = 0; if (tell(b, w, part, n)) return true; } yield* K.home(b, w); return false; }, PI2 = Math.PI * 2;
  const onAir = b => { if (b.me.z > .3) b.mem.air = 1; };
  D('dolphit', { hp: 18, move: 'swim',
    parts: [P('fin', '멎은 날개', [.3, .5], '넷 가운데 하나가 돌지 않는다. 그래서 늘 같은 쪽으로 돈다. 위로 떠올라 넘기면 제풀에 뒤집힌다.', { vague: '옆 날개', fault: true, openText: '배를 드러내고 뒤집혔다! 멎은 날개가 보인다.' }), P('nose', '코끝 등', [.75, .4], '웃는 얼굴로 칠해져 있다. 웃는지는 모르겠다.'), P('tail', '꼬리', [.12, .55], '꼬리는 힘차다.')],
    onMove: onAir, *turn(b, w) { b.mem.air = 0; for (let i = 0; i < 2 + (b.turn > 1); i++) if (yield* leap(b, w, 'fin', 2)) return; },
    repair: [{ kind: 'pull', dir: 'up', n: 5, text: '날개에 감긴 해초를 뽑는다.' }, { kind: 'turn', dir: 'left', n: 8, text: '날개를 손으로 돌려 길을 들인다.' }] });
  D('dolphit_antbee', { hp: 36, move: 'swim', music: 'boss_track', story: true,
    parts: [P('lamp', '대장의 등', [.5, .2], '지친 한 대가 계속 앞에 선다. 세 번 달리고 나면 숨이 차 등이 깜박인다.', { fault: true, tight: 7, openText: '대장이 멈춰 섰다. 등을 옮겨 달 수 있다!' }), P('row', '뒤따르는 넷', [.75, .6], '바꾸자고 말하는 녀석이 없다.'), P('fin', '앞지느러미', [.25, .55], '끝이 닳았다. 혼자 물살을 다 받았다.')],
    onMove: onAir, *turn(b, w) { b.mem.air = 0; for (let i = 0; i < 3; i++) { if (yield* leap(b, w, 'lamp', 3)) return; if (b.turn > 1) yield* T.shots(b, w, 3, { fan: .5, atk: { kind: 'bubble', height: 'full' } }); } },
    repair: [{ kind: 'turn', dir: 'left', n: 7, text: '대장의 등을 풀어낸다.' }, { kind: 'hold', sec: 1.3, text: '숨이 고르게 될 때까지 등을 받친다.' }, { kind: 'turn', dir: 'right', n: 8, text: '맨 뒤 녀석의 머리에 등을 단다. 교대.' }] });
  K.boss('dolphit_antbee');
  // 로그: 감지 못하는 눈. 빛줄기를 되받아치거나 뒤에서 가리면 눈이 감긴다
  D('log', { hp: 40, story: true, music: 'battle', spin: 1.5,
    parts: [P('lid', '눈꺼풀', [.5, .22], '열세 해 동안 닫히지 않았다. 제 불빛을 되돌려 주면 눈이 부셔 멈출 것이다.', { fault: true, tight: 7, openText: '제 불빛에 눈이 부셔 멈췄다. 눈꺼풀이 보인다.' }), P('hand', '갈고리손', [.2, .6], '배를 고치던 손이다. 굳은살 자리에 기름이 배어 있다.'), P('book', '품속의 장부', [.6, .6], '물건 하나에 한 줄. 받아 갈 사람 이름까지 적혀 있다.')],
    onParry(b, w) { tell(b, w, 'lid', 2); }, *turn(b, w) { yield* T.line(b, w, { wide: 30, warn: .9, atk: { kind: 'beam', sfx: 'electric' } }); yield* T.charge(b, w, { speed: 1.9, warn: .6 }); if (b.turn > 1) yield* T.cone(b, w, { arc: 1.1, r: 170, warn: .8, atk: { kind: 'beam' } }); if (b.turn > 2) yield* T.sweep(b, w, { warn: .6 }); yield* T.line(b, w, { wide: 30, warn: .7, atk: { kind: 'beam' } }); },
    repair: [{ kind: 'hold', sec: 1.4, text: '손으로 눈을 가려 준다.' }, { kind: 'turn', dir: 'left', n: 8, text: '굳은 경첩을 푼다.' }, { kind: 'push', dir: 'down', sec: 1.5, text: '눈꺼풀을 천천히 내린다.' }, { kind: 'hold', sec: 1.6, text: '눈이 감겨 있도록 그대로 있어 준다.' }] });
  K.boss('log');
  // 물 그리디: 물을 뿜어 몸이 마르면 캡슐이 바닥에 닿는다
  const pool = (b, w, q) => K.stain(b, w, q, { sec: 2.2, atk: { r: 20, kind: 'puddle', dmg: 2 } });
  D('greedy_water', Object.assign({ hp: 28, story: true, music: 'boss_greedy',
    parts: [P('capsule', '출렁이는 캡슐', [.5, .5], '많이 뿜을수록 몸이 준다. 몸이 줄면 캡슐이 물살을 못 이긴다.', { openText: '몸이 바짝 줄었다! 캡슐이 바닥에 닿았다.' }), P('body', '물로 된 몸', [.5, .8], '쳐도 물이 튈 뿐이다.'), P('mouth', '빨아들이는 입', [.5, .2], '아직도 목이 마른 모양이다.')],
    *turn(b, w) { const L = yield* T.drops(b, w, 2 + (b.turn > 1), { warn: .8, gap: .45, atk: { r: 32, kind: 'waterfist', sfx: 'boss_slam', shakeBy: 5, onEnd: a => pool(b, w, a) } }); if (!L.some(a => a.hurt) && tell(b, w, 'capsule', 1)) return; yield* T.sweep(b, w, { warn: .8, speed: 2, atk: { kind: 'wave', wide: 40, sfx: 'water_flow' } }); if (b.turn > 2) { yield* T.wave(b, w, { atk: { kind: 'whirl' } }); yield* T.shots(b, w, 5, { fan: .35 }); } } }, K.armor('capsule', '물이 튈 뿐이다. 물주먹을 모두 피하면 몸이 마른다.'), K.ending('s2_greedy_win')));
  K.boss('greedy_water', e => e.mem.stage > 0);
  // 뇌우의 로그: 번개를 삼켰다. 번개를 되받아치면 갑옷이 갈라진다
  D('power_log', Object.assign({ hp: 60, story: true, music: 'boss_power_log',
    parts: [P('core', '번개 든 가슴', [.5, .45], '삼킨 번개가 밖으로 나가려 한다. 그때 막아 돌려보내면 갈라진다.', { openText: '가슴이 갈라져 번개가 샌다!' }), P('eye', '감지 못하는 눈', [.5, .18], '아직도 감기지 않는다.'), P('deck', '발밑의 갑판', [.5, .95], '젖어 있다. 번개가 고리처럼 번진다.')],
    onParry(b, w) { tell(b, w, 'core', 1); }, *turn(b, w) { yield* T.drops(b, w, 3, { warn: .75, gap: .4, wide: true, atk: { r: 30, kind: 'bolt', sfx: 'electric', shakeBy: 6 } }); yield* T.wave(b, w, { atk: { kind: 'electric_ring' } }); yield* T.charge(b, w, { speed: 2.3, warn: .6 }); if (b.turn > 1) yield* T.shots(b, w, 3, { fan: .45, speed: 2, atk: { kind: 'missile' } }); if (b.turn > 2) { yield* T.line(b, w, { wide: 30, atk: { kind: 'beam', sfx: 'electric' } }); yield* T.wave(b, w, { speed: 1.7 }); } } }, (k => ({ onStrike: k.onStrike, onEnemyEnd: k.onEnemyEnd }))(K.armor('core', '갑옷이 두껍다. 덤벼들 때 맞받아쳐야 갈라진다.'))));
  K.boss('power_log');
  K.field('chaiship', { mount: 84 }); K.field('rescued'); K.field('dolphit'); void U; void G;
})(globalThis);
