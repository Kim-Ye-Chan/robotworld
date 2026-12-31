// 싸움이 그 인물의 말이 되게 한다(심사단 반영). 말 걸기 세 마디로 마음을 열면 고장이 드러나고, 고치는 것은 그대로 손으로 한다
(function (g) {
  'use strict'; const RW = g.RW, B = RW.Battle, K = RW.BattleKit, G = B.ground, U = RW.U, DT = RW.DT, def = id => RW.Battlers.get ? RW.Battlers.get(id) : RW.Battlers.defs[id];
  const TALK = RW.BOSS_TALK = {
    log: { name: '로그', part: 'lid', text: '숨지 않고, 이름을 부른다.', say: [['나 여기 있어. 안 숨어.', '보인다. 보고 있다. …보고만 있다.'], ['눈 안 아파?', '그런 항목은 없다. 감으면 안 된다. 감은 사이에, 차면.'], ['뭐가 차? …내가 볼게. 잠깐만 감아.', '…잠깐은, 몇 초냐.']] },
    jener: { name: '제네르', part: 'vent', text: '총구가 아니라 얼굴을 보고 말한다.', say: [['나 좀 봐. 빨간 거 말고.', '보고 있다. 적이 보인다.'], ['옆에도 누가 있어.', '옆은 안 본다. …보면 늦는다.'], ['안 떨어졌어. 나 여기 있어.', '…한 뼘. 거기가, 한 뼘인가.']] },
    flyin: { name: '플라인', part: 'gauge', text: '아래 말고, 나를 보라고 한다.', say: [['눈 뜨고 날아! 부딪혀!', '떴어요! 위쪽만 떴어요!'], ['풀러 온 거 아니야. 그냥 같이 보자는 거야.', '같이? …같이 보면, 덜 높아?'], ['밑에 보지 마. 나 봐.', '너는… 너는 몇 미터야?']] },
    mischet: { name: '미스칩', part: 'bellows', text: '장난을 받아 준다.', say: [['방금 건 좀 웃겼어.', '진짜? 어디가! …표정은 안 웃었잖아!'], ['속으로 웃었어.', '속으로는 안 들려! 나도 맨날 속으로만….'], ['그럼 같이 소리 내자. 하.', '하. …쉭. 봐. 바람만 나와.']] },
  };
  for (const [id, q] of Object.entries(TALK)) {
    const d = def(id); if (!d) continue; d.talkText = q.text;
    d.talk = function* (b, w) { const m = b.mem, n = Math.min(2, m.said || 0), [a, r] = q.say[n]; m.said = n + 1; b.me.pose = 'look'; B.say(b, a, '아론'); yield 'ok'; B.say(b, r, q.name); yield 'ok'; b.line = null; b.me.pose = 'idle'; if (n >= 2) { w.set('talked_' + id); m.said = 0; B.expose(b, w, q.part); yield .6; } };
  }
  // 제네르: 앞만 보고 싸운다. 옆에 서 있으면 멈칫하고, 돌아보는 순간 방열구가 열린다
  const j = def('jener'); if (j) { j.spin = .8; const mv = j.onMove; j.onMove = function (b, w, a) { if (mv) mv.call(this, b, w, a); const m = b.mem; if (b.phase !== 'enemy' || b.foe.state === 'exposed') return; const s = G.side(b); if (s !== 'left' && s !== 'right' || G.dist(b.me, b.foe) > 120) { m.sideT = Math.max(0, (m.sideT || 0) - DT); return; } m.sideT = (m.sideT || 0) + DT; if (m.sideT > .7 && !m.sideSaid) { m.sideSaid = true; B.say(b, '…옆에 있나.', '제네르', 1.6); w.sfx('creak', { vol: .5 }); } if (m.sideT > 1.7) { m.sideT = 0; m.sideSaid = false; K.tell(b, w, 'vent', 1, '돌아보았다. 돌아보는 순간 얼굴 옆이 벌어졌다!'); } };
    const v = j.parts.find(p => p.id === 'eye'); if (v) v.text = '무엇을 봐도 붉은 테두리가 뜬다. 그래서 앞만 본다. 옆에 오래 서 있으면 돌아볼지도 모른다.'; }
  // 플라인: 눈을 감고 내리꽂는다. 갈수록 0미터라는 말이 무너진다
  const f = def('flyin'); if (f) { const t = f.turn, CRY = ['영 미터! 영 미터니까 괜찮아!', '영 미터… 지? 맞지?', '몇이야. 말하지 마! 말하지 마!']; f.turn = function* (b, w) { B.say(b, CRY[Math.min(2, b.turn - 1)], '플라인', 1.5); yield* t.call(this, b, w); }; }
  // 로그: 달려오다 반 뼘 앞에서 멈춘다. 비추기만 한다
  const l = def('log'); if (l) l.turn = function* (b, w) {
    const T = K.T, beam = (wide, warn) => T.line(b, w, { wide, warn, atk: { kind: 'beam', sfx: 'electric' } }); yield* beam(30, .9); let t = 0; b.foe.pose = 'walk'; yield dt => { t += dt; if (G.dist(b.foe, b.me) > 52) K.to(b.foe, b.me, 230 * dt); return t > 1.1 || G.dist(b.foe, b.me) <= 52; }; b.foe.pose = 'idle'; w.sfx('stomp'); w.kick(3);
    if (!b.mem.stop) { b.mem.stop = true; B.say(b, '…여기까지다. 더는, 안 간다.', '로그', 1.6); } yield .35; yield* T.cone(b, w, { arc: 1.1, r: 170, warn: .85, atk: { kind: 'beam' } }); if (b.turn > 1) { yield* K.home(b, w); yield* beam(34, .7); yield* beam(34, .55); } if (b.turn > 2) yield* T.sweep(b, w, { warn: .6, atk: { kind: 'beam' } }); yield* K.home(b, w);
  }; void U;
})(globalThis);
