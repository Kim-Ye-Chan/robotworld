// 5섹션의 전투: 상자 정리 로봇, 중력 승강 로봇
(function (g) {
  'use strict';
  const RW = g.RW, B = RW.Battle, K = RW.BattleKit, { P, T, tell } = K, D = K.define;
  // 상자 정리 로봇: 한 칸을 비워 두고 줄을 세운다. 그 칸에 서면 줄이 맞는다
  D('cube', { hp: 24,
    parts: [P('sorter', '분류 장치', [.5, .5], '줄이 어긋나면 못 견딘다. 상자가 떨어질 때 비어 있는 칸에 서 주면 만족할 것이다.', { vague: '가슴의 칸', fault: true, openText: '"정렬 완료." 분류 장치가 열렸다.' }), P('arm', '집게팔', [.2, .5], '간격을 재는 눈금이 있다.'), P('label', '꼬리표', [.7, .75], '"나로 1호. 나로 2호. 나로 3호…" 끝이 없다.')],
    *turn(b, w) { for (let r = 0; r < 2 + (b.turn > 1); r++) { const hole = Math.floor(w.rng() * 5), d = b.me.d, L = []; b.foe.pose = 'warn'; for (let i = 0; i < 5; i++) if (i !== hole) L.push(K.drop(b, w, { at: { x: -.8 + i * .4, d }, warn: 1.1, atk: { r: 27, kind: 'box', silent: i > 0, sfx: i ? null : 'slam', shakeBy: 3 } })); yield K.until(...L); if (!L.some(a => a.hurt) && Math.abs(b.me.x - (-.8 + hole * .4)) < .24 && Math.abs(b.me.d - d) < .4 && tell(b, w, 'sorter', 2)) return; yield .25; } yield* T.charge(b, w, { speed: 1.9 }); },
    repair: [{ kind: 'push', dir: 'right', sec: 1, text: '삐뚤어진 칸을 밀어 맞춘다.' }, { kind: 'time', speed: 1.3, text: '눈금 가운데에서 멈춘다. 하나.' }, { kind: 'time', speed: 1.6, text: '눈금 가운데에서 멈춘다. 둘.' }] });
  // 중력 승강 로봇: 천장에서 떨어진다. 두 번 헛디디면 바닥판이 벌어진다
  D('gravi', { hp: 34, move: 'lowg',
    parts: [P('plate', '바닥판', [.5, .9], '떨어질 때마다 벌어진다. 헛디디게 하면 다 열릴 것이다.', { vague: '발밑', fault: true, openText: '바닥판이 벌어졌다. 위아래 표시가 거꾸로 붙어 있다!' }), P('arrow', '화살표 등', [.5, .2], '위쪽 화살표가 아래를 가리킨다.'), P('rail', '승강 레일', [.2, .5], '천장에도 바닥에도 자국이 있다.')],
    *turn(b, w) { const f = b.foe; for (let i = 0; i < 2 + (b.turn > 1); i++) { let t = 0; f.pose = 'climb'; w.sfx('teleport'); yield dt => { t += dt; f.z = t * 3; return t > .5; }; f.hidden = true; const a = K.drop(b, w, { warn: .95, atk: { r: 38, kind: 'fall', sfx: 'boss_slam', shakeBy: 8 } }); yield () => { f.x = a.x; f.d = a.d; return a.done; }; f.hidden = false; f.z = 0; f.pose = 'land'; if (!a.hurt && tell(b, w, 'plate', 3)) return; yield* T.wave(b, w, { speed: 1.3 }); } yield* K.home(b, w); },
    repair: [{ kind: 'pull', dir: 'up', n: 5, text: '벌어진 판을 들어 올린다.' }, { kind: 'turn', dir: 'left', n: 8, text: '거꾸로 붙은 표시를 돌려 단다.' }, { kind: 'hold', sec: 1.2, text: '바닥이 어느 쪽인지 알 때까지 잡아 준다.' }] });
  K.field('cube'); K.field('gravi'); void B;
})(globalThis);
