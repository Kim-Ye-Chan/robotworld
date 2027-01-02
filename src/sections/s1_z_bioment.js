// 바이오먼트의 시험. 보내기 싫은 이가 문 앞에 선다. 때려도 되고, 끝까지 비키며 말해도 된다
(function (g) {
  'use strict';
  const RW = g.RW, B = RW.Battle, K = RW.BattleKit, { P, G } = K;
  const SAY = [['아론', '길을 열어 줘. 터널 건너편에 가 봐야 해.'], ['아론', '아저씨가 걱정하는 거 알아. 어제 잘 곳도 내줬잖아. 고마웠어.'], ['아론', '나도 무서워. 그래도 여기서 멈추면 가족을 찾을 수 없어.'], ['아론', '내가 피하는 거 봤잖아. 터널 안에서도 조심할게.'], ['아론', '돌아올게. 그때 화덕에 같이 불을 피우자.']];
  const BACK = ['밖은 춥단다. 여기 있으면 안 되겠니.', '그럼 하루만 더 있다 가면 안 되겠니? 내일 아침에도 빵을 구워 주마.', '그렇지. 가족이 기다리는데 내가 붙잡고 있구나.', '이제 네가 어떻게 피하는지 보인다. 한 번만 더 보여 주렴.', '그래. 길을 열어 주마.'];
  const MOSS = 'moss', FERN = 'fern', TREE = 'tree';
  const PLANTS = {
    [MOSS]: { r: 24, warnT: .98, liveT: .82, dmg: 2, height: 'low', sfx: 'step_grass' },
    [FERN]: { r: 20, warnT: 1.18, liveT: .92, dmg: 3, height: 'full', sfx: 'step_grass' },
    [TREE]: { r: 43, warnT: 1.28, liveT: 1.02, dmg: 7, height: 'full', sfx: 'rubble', shakeBy: 6 }
  };
  const beneath = (b, kind) => [b.me.x, b.me.d, kind];
  function raiseDomain(b, w) {
    const stones = [];
    for (const [x, d, r, delay, height] of [[-.76, 1.19, 30, 0, 2], [.78, 1.13, 32, .05, 2],
      [-.91, .75, 23, .19, 1], [.9, .67, 22, .24, 1]]) {
      const stone = { x, d, r, delay, height, tile: true };
      if (G.hits(b, w, stone, r) || G.dist(stone, b.me) < r + G.FOOT + 12) continue;
      stones.push(stone);
      b.obstacles.push(stone);
    }
    b.mem.domain = stones;
  }
  // 큰 나무는 점프를 넘는다. 현재 발밑에서 달려 닿을 수 있는 피난 방향 하나는 남긴다.
  function refuge(b, w, tree) {
    const distance = tree.r + G.FOOT + 16;
    for (let i = 0; i < 8; i++) {
      const angle = i * Math.PI / 4;
      const at = px => G.step({ x: tree.x, d: tree.d }, angle, px);
      const exit = at(distance);
      if ([.25, .5, .75, 1].some(t => {
        const point = at(distance * t);
        return G.hits(b, w, point) || G.dist(b.foe, point) < G.BODY + 4;
      })) continue;
      if (!b.attacks.some(a => a.live && G.inside(a, exit))) return exit;
    }
    return null;
  }
  function* grow(b, w, cells, wave = 0) {
    const patches = [];
    let opened = false;
    const open = () => {
      if (opened) return;
      opened = true;
      B.pose(b, wave ? 'cast' : 'attack');
    };
    let exit = null;
    for (const [x, d, kind, delay = 0] of cells) {
      const spec = PLANTS[kind], at = { x, d };
      if (G.hits(b, w, at, 3) || patches.some(a => G.dist(a, at) < Math.max(32, (a.r + spec.r) * .8))) continue;
      if (exit && G.dist(exit, at) < spec.r + G.FOOT + 6) continue;
      if (!patches.length && kind === TREE && G.dist(b.me, at) < 1) {
        exit = refuge(b, w, { ...at, r: spec.r });
        if (!exit) continue;
      }
      const first = patches.length === 0;
      patches.push(B.attack(b, w, {
        ...spec, ...at, kind: 'bioment_' + kind, growth: kind, wave, surge: wave > 0,
        warnT: (spec.warnT + delay) * (b.mem.soft ? 1.16 : 1),
        dmg: spec.dmg + Number(wave > 0 && kind === FERN),
        silent: !first, sfx: first || kind === TREE && !patches.some(a => a.growth === TREE) ? spec.sfx : null,
        shakeBy: kind === TREE && (first || !patches.some(a => a.growth === TREE)) ? spec.shakeBy : 0,
        onLive: open
      }));
    }
    if (!patches.length) { yield .28; return; }
    B.pose(b, wave ? 'castReady' : 'warn');
    yield K.until(...patches);
  }
  function* spring(b, w) {
    const side = b.me.x <= 0 ? -1 : 1;
    // 바닥을 쓸고, 한쪽을 나무로 막고, 마지막은 현재 발밑과 비스듬히 겹치는 숲으로 좁힌다.
    yield* grow(b, w, [beneath(b, MOSS), [-.48,.25,MOSS], [.15,.46,MOSS], [.55,.59,FERN], [-.32,.82,FERN]], 1);
    yield .16;
    yield* grow(b, w, [beneath(b, FERN), [side*.57,.32,TREE], [side*.48,.67,TREE,.22], [-side*.46,.72,MOSS]], 2);
    yield .16;
    yield* grow(b, w, [beneath(b, TREE), [-side*.5,.31,TREE,.23], [side*.45,.62,TREE,.16],
      [-side*.38,.82,FERN], [.06,.51,MOSS], [side*.56,.23,MOSS]], 3);
  }
  K.define('bioment', { hp: 44, story: true, music: 'greedy_final', introT: 3.2, noCircle: true, energy: 'bio', energyStart: 0, talkText: '공구를 내리고, 왜 떠나는지 말한다.',
    skill: { name: '숲이 깨어난다', tint: '103,219,104',
      warning: '땅이 들썩이는 곳을 보렴. 여기부터는 나무가 자란다. 빛이 닿지 않는 곳으로 가거라.',
      releaseEnergyOnCast: true, chargePose: 'charge', castPose: 'castReady', recoveryPose: 'unsure',
      recoveryText: '바이오먼트가 손을 거두자 잎이 천천히 가라앉는다.', run: spring },
    parts: [P('shoulder', '왼쪽 어깨', [.3, .3], '이끼가 말라 있다. 빵 바구니를 오른손으로만 들던 까닭이다. 팔을 들어 올릴 때마다 어깨가 삐걱거린다.'), P('eyes', '눈', [.5, .18], '화난 눈이 아니다. 문이 아니라 나를 보고 있다. 말을 걸면 들을 것 같다.'), P('hand', '큰 손', [.7, .65], '힘을 주지 않으려고 손가락을 다 펴고 있다. 다치게 할 생각이 없다.')],
    init(b, w) { b.foe.atk = 4; raiseDomain(b, w); },
    intro(b) { B.pose(b, 'charge', 3.2); },
    gentle(b, w) { b.gen = null; b.wait = null; b.attacks = []; b.mem.push = 0; w.sfx('heal'); w.G.hp = Math.ceil(w.G.maxHp * .5); b.mem.soft = true; B.say(b, '아이고, 다쳤니. …숨 좀 돌리렴. 급할 것 없잖니.', '바이오먼트', 2.6); },
    *talk(b, w) { const m = b.mem, n = Math.min(4, m.said || 0); m.said = n + 1; b.me.pose = 'look'; B.pose(b, n >= 4 ? 'bow' : n >= 1 ? 'unsure' : 'idle'); B.say(b, SAY[n][1], SAY[n][0]); yield 'ok'; B.say(b, BACK[n], '바이오먼트'); yield 'ok'; b.line = null; b.me.pose = 'idle'; if (n >= 4) B.finishTo(b, w, 'truce'); },
    onStrike(b, w, p) { b.mem.struck = true; return p.id === 'shoulder' ? { text: '마른 이끼가 부스러졌다. 바이오먼트는 막지 않았다.' } : null; },
    *turn(b, w) {
      const side = b.turn % 2 ? 1 : -1;
      if (b.turn === 1) B.say(b, '발밑에 이끼가 번진다. 낮으니 옆으로 뛰어넘을 수 있어.', '바이오먼트', 2.3);
      yield* grow(b, w, [beneath(b, MOSS),[-.36 * side,.24,MOSS],[.12 * side,.42,MOSS],[.62 * side,.58,MOSS]]);
      yield .23;
      if (b.turn === 2) B.say(b, '큰 잎은 높이 오른단다. 비어 있는 쪽으로 돌아가렴.', '바이오먼트', 2.3);
      if (b.turn >= 3) {
        yield* grow(b, w, [beneath(b, TREE), [-.49 * side,.53,FERN], [.54 * side,.39,MOSS], [.33 * side,.85,FERN]]);
      } else {
        yield* grow(b, w, [beneath(b, FERN), [-.56 * side,.58,FERN], [.24 * side,.86,FERN], [.66 * side,.27,MOSS]]);
      }
      if (b.energy >= 1) {
        B.pose(b, 'warn');
        B.say(b, '잠깐. 저 이끼가 한꺼번에 빛나기 시작했어.', '아론', 2.3);
        yield .75;
      }
    },
    onClose(b, w, k, e) { if (k === 'broken') { w.set('attacked_bioment'); /* 결전장에서 부순 것도 정의 루트의 조건이다 */ return false; } e.aggro = false; w.run('bioment_pass', e); return true; } });
})(globalThis);
