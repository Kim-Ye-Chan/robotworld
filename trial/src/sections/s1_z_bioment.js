// 바이오먼트의 시험. 보내기 싫은 이가 문 앞에 선다. 때려도 되고, 끝까지 비키며 말해도 된다
(function (g) {
  'use strict';
  const RW = g.RW, B = RW.Battle, K = RW.BattleKit, { P, G } = K;
  const SAY = [['아론', '길을 열어 줘. 터널 건너편에 가 봐야 해.'], ['아론', '아저씨가 걱정하는 거 알아. 어제 잘 곳도 내줬잖아. 고마웠어.'], ['아론', '나도 무서워. 그래도 여기서 멈추면 가족을 찾을 수 없어.'], ['아론', '내가 피하는 거 봤잖아. 터널 안에서도 조심할게.'], ['아론', '돌아올게. 그때 화덕에 같이 불을 피우자.']];
  const BACK = ['밖은 춥단다. 여기 있으면 안 되겠니.', '그럼 하루만 더 있다 가면 안 되겠니? 내일 아침에도 빵을 구워 주마.', '그렇지. 가족이 기다리는데 내가 붙잡고 있구나.', '이제 네가 어떻게 피하는지 보인다. 한 번만 더 보여 주렴.', '그래. 길을 열어 주마.'];
  const MOSS = 'moss', FERN = 'fern';
  const beneath = (b, kind) => [b.me.x, b.me.d, kind];
  function* grow(b, w, cells, wave = 0) {
    const patches = [];
    let opened = false;
    const open = () => {
      if (opened) return;
      opened = true;
      B.pose(b, wave ? 'cast' : 'attack');
    };
    for (const [x, d, kind] of cells) {
      const moss = kind === MOSS, at = { x, d }, r = moss ? 24 : 20;
      if (G.hits(b, w, at, 3) || patches.some(a => G.dist(a, at) < 32)) continue;
      const first = patches.length === 0;
      patches.push(B.attack(b, w, {
        ...at, r, kind: moss ? 'bioment_moss' : 'bioment_fern', growth: kind,
        height: moss ? 'low' : 'full', wave, surge: wave > 0,
        warnT: (moss ? .98 : 1.18) * (b.mem.soft ? 1.16 : 1),
        liveT: moss ? .82 : .92, dmg: moss ? 2 : wave ? 4 : 3,
        silent: !first, sfx: first ? 'step_grass' : null,
        onLive: open
      }));
    }
    if (!patches.length) { yield .28; return; }
    B.pose(b, wave ? 'castReady' : 'warn');
    yield K.until(...patches);
  }
  function* spring(b, w) {
    // 예고가 뜨는 순간 발밑을 겨눈 뒤, 각 줄 사이에 옆으로 빠질 틈을 남긴다.
    yield* grow(b, w, [beneath(b, MOSS),[-.22,.22,MOSS],[.16,.36,MOSS],[.55,.54,MOSS],[.73,.9,FERN]], 1);
    yield .2;
    yield* grow(b, w, [beneath(b, FERN),[-.61,.65,FERN],[-.28,.77,FERN],[.09,.86,FERN],[.61,.37,MOSS]], 2);
    yield .2;
    yield* grow(b, w, [beneath(b, MOSS),[-.64,.24,MOSS],[-.28,.44,MOSS],[.26,.69,FERN],[.64,.83,FERN]], 3);
  }
  K.define('bioment', { hp: 44, story: true, music: 'greedy_final', noCircle: true, energy: 'bio', energyStart: 0, talkText: '공구를 내리고, 왜 떠나는지 말한다.',
    skill: { name: '숲이 깨어난다', tint: '103,219,104',
      warning: '땅이 들썩이는 곳을 보렴. 잎이 펴지면 그 옆으로 돌아가거라.',
      releaseEnergyOnCast: true, chargePose: 'charge', castPose: 'castReady', recoveryPose: 'unsure',
      recoveryText: '바이오먼트가 손을 거두자 잎이 천천히 가라앉는다.', run: spring },
    parts: [P('shoulder', '왼쪽 어깨', [.3, .3], '이끼가 말라 있다. 빵 바구니를 오른손으로만 들던 까닭이다. 팔을 들어 올릴 때마다 어깨가 삐걱거린다.'), P('eyes', '눈', [.5, .18], '화난 눈이 아니다. 문이 아니라 나를 보고 있다. 말을 걸면 들을 것 같다.'), P('hand', '큰 손', [.7, .65], '힘을 주지 않으려고 손가락을 다 펴고 있다. 다치게 할 생각이 없다.')],
    init(b) { b.foe.atk = 4; }, gentle(b, w) { b.gen = null; b.wait = null; b.attacks = []; b.mem.push = 0; w.sfx('heal'); w.G.hp = Math.ceil(w.G.maxHp * .5); b.mem.soft = true; B.say(b, '아이고, 다쳤니. …숨 좀 돌리렴. 급할 것 없잖니.', '바이오먼트', 2.6); },
    *talk(b, w) { const m = b.mem, n = Math.min(4, m.said || 0); m.said = n + 1; b.me.pose = 'look'; B.pose(b, n >= 4 ? 'bow' : n >= 1 ? 'unsure' : 'idle'); B.say(b, SAY[n][1], SAY[n][0]); yield 'ok'; B.say(b, BACK[n], '바이오먼트'); yield 'ok'; b.line = null; b.me.pose = 'idle'; if (n >= 4) B.finishTo(b, w, 'truce'); },
    onStrike(b, w, p) { b.mem.struck = true; return p.id === 'shoulder' ? { text: '마른 이끼가 부스러졌다. 바이오먼트는 막지 않았다.' } : null; },
    *turn(b, w) {
      const side = b.turn % 2 ? 1 : -1;
      if (b.turn === 1) B.say(b, '발밑에 이끼가 번진다. 낮으니 옆으로 뛰어넘을 수 있어.', '바이오먼트', 2.3);
      yield* grow(b, w, [beneath(b, MOSS),[-.36 * side,.24,MOSS],[.12 * side,.42,MOSS],[.62 * side,.58,MOSS]]);
      yield .23;
      if (b.turn === 2) B.say(b, '큰 잎은 높이 오른단다. 비어 있는 쪽으로 돌아가렴.', '바이오먼트', 2.3);
      yield* grow(b, w, [beneath(b, FERN),[-.56 * side,.58,FERN],[.24 * side,.86,FERN],[.66 * side,.27,MOSS]]);
      if (b.energy >= 1) {
        B.pose(b, 'warn');
        B.say(b, '잠깐. 저 이끼가 한꺼번에 빛나기 시작했어.', '아론', 2.3);
        yield .75;
      }
    },
    onClose(b, w, k, e) { if (k === 'broken') { w.set('attacked_bioment'); /* 결전장에서 부순 것도 정의 루트의 조건이다 */ return false; } e.aggro = false; w.run('bioment_pass', e); return true; } });
})(globalThis);
