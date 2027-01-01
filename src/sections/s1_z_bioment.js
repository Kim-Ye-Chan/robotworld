// 바이오먼트의 시험. 보내기 싫은 이가 문 앞에 선다. 때려도 되고, 끝까지 비키며 말해도 된다
(function (g) {
  'use strict';
  const RW = g.RW, B = RW.Battle, K = RW.BattleKit, { P, T } = K, PI = Math.PI;
  const SAY = [['아론', '…비켜 줘. 나 가야 돼.'], ['아론', '아저씨가 나쁘다는 게 아니야. 빵도 맛있었어.'], ['아론', '무서워. 나도 무서운데, 그래도 가 보고 싶어.'], ['아론', '맞아도 안 돌아갈 거야. 그러니까, 안 맞는 걸 봐 줘.'], ['아론', '돌아올게. 연기 피우러.']];
  const BACK = ['밖은 춥단다. 여기 있으면 안 되겠니.', '더 구워 주마. 매일 구워 주마.', '무서우면 안 가도 되는 거야. 다들 그런단다.', '…팔이 아니라 눈을 보고 있었구나. 언제 이렇게.', '…….'];
  K.define('bioment', { hp: 44, story: true, music: 'greedy_final', noCircle: true, energy: 'bio', talkText: '공구를 내리고, 왜 떠나는지 말한다.',
    parts: [P('shoulder', '왼쪽 어깨', [.3, .3], '이끼가 말라 있다. 빵 바구니를 오른손으로만 들던 까닭이다. 던질 때마다 어깨가 삐걱거린다.'), P('eyes', '눈', [.5, .18], '화난 눈이 아니다. 문이 아니라 나를 보고 있다. 말을 걸면 들을 것 같다.'), P('hand', '큰 손', [.7, .65], '힘을 주지 않으려고 손가락을 다 펴고 있다. 다치게 할 생각이 없다.')],
    init(b) { b.foe.atk = 4; }, gentle(b, w) { b.gen = null; b.wait = null; b.attacks = []; b.mem.push = 0; w.sfx('heal'); w.G.hp = Math.ceil(w.G.maxHp * .5); b.mem.soft = true; B.say(b, '아이고, 다쳤니. …숨 좀 돌리렴. 급할 것 없잖니.', '바이오먼트', 2.6); },
    *talk(b, w) { const m = b.mem, n = Math.min(4, m.said || 0); m.said = n + 1; b.me.pose = 'look'; B.pose(b, n >= 3 ? 'bow' : n >= 1 ? 'unsure' : 'idle'); B.say(b, SAY[n][1], SAY[n][0]); yield 'ok'; B.say(b, BACK[n], '바이오먼트'); yield 'ok'; b.line = null; b.me.pose = 'idle'; if (n >= 4) B.finishTo(b, w, 'truce'); },
    onStrike(b, w, p) { b.mem.struck = true; return p.id === 'shoulder' ? { text: '마른 이끼가 부스러졌다. 바이오먼트는 막지 않았다.' } : null; },
    *turn(b, w) {
      const n = b.turn, soft = b.mem.soft ? 1.25 : 1, f = b.foe;
      function* bread(count, { gap = .3, fan = 0 } = {}) {
        const shots = [], origin = { x: f.x + .17, d: f.d - .04 };
        for (let i = 0; i < count; i++) {
          B.pose(b, 'warn');
          shots.push(K.shot(b, w, {
            from: origin, speed: 1.5, ang: (i - (count - 1) / 2) * fan,
            atk: { kind: 'bread', r: 12, warnT: .5 * soft, sfx: 'throw', fromHand: true, onLive: () => B.pose(b, 'attack', .18) }
          }));
          if (gap) yield gap;
        }
        yield K.until(...shots); B.pose(b, 'idle');
      }
      if (n === 1) { yield* bread(3); return; }
      if (n % 3 === 2) { for (let i = 0; i < 3; i++) { K.line(b, w, { warn: .8 * soft, wide: 26, atk: { kind: 'root', sfx: 'rubble' } }); yield .55; } yield K.until(...b.attacks); yield* bread(3, { gap: 0, fan: .45 }); return; }
      if (n % 3 === 0) { yield* T.drops(b, w, 3, { gap: .5, warn: .95 * soft, atk: { r: 40, kind: 'bread_big', sfx: 'slam', shakeBy: 4 } }); yield* T.wave(b, w, { atk: { kind: 'leaf_ring' } }); return; }
      yield* bread(5, { gap: .22 }); yield* T.sweep(b, w, { warn: .8 * soft, speed: 1.7, atk: { kind: 'arm', wide: 34 } }); void PI;
    },
    onClose(b, w, k, e) { if (k === 'broken') { w.set('attacked_bioment'); /* 결전장에서 부순 것도 정의 루트의 조건이다 */ return false; } e.aggro = false; w.run('bioment_pass', e); return true; } });
})(globalThis);
