// 4섹션 도시와 공장의 전투: 전커, 인비십, 파이머, 미스칩
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, B = RW.Battle, K = RW.BattleKit, { P, T, tell, G } = K, D = K.define;
  // 전커: 왼팔과 오른팔이 서로 다툰다. 코앞에서 뛰어넘으면 두 팔이 엉킨다
  D('junker', { hp: 34,
    parts: [P('shoulder', '왼어깨 이음', [.25, .4], '왼팔과 오른팔의 주인이 달랐다. 두 팔이 함께 올 때 가까이에서 뛰면 서로 엉킬 것이다.', { vague: '어깨', fault: true, openText: '두 팔이 엉켰다! 어깨 이음이 벌어졌다.' }), P('tag', '이름표 여럿', [.5, .55], '부품마다 이름이 다르다. 지워진 것은 하나도 없다.'), P('foot', '짝짝이 발', [.5, .92], '한쪽은 굽이 높다.')],
    *turn(b, w) { for (let i = 0; i < 2 + (b.turn > 2); i++) { const f = b.foe, o = { shape: 'line', kind: 'arm', height: 'low', wide: 22, warnT: .75, liveT: .5, sfx: 'grind' }, s = [-1, 1].map(k => B.attack(b, w, Object.assign({}, o, { x: k * 1.1, d: b.me.d - .5, x2: k * 1.1, d2: b.me.d + .5, move: (a, _, dt) => { a.x -= k * 2.3 * dt; a.x2 = a.x; } }))); b.mem.air = 0; f.pose = 'warn'; yield K.until(...s); if (!s.some(a => a.hurt) && b.mem.air && tell(b, w, 'shoulder', 2)) return; yield .3; } yield* T.drops(b, w, 2, { gap: .5, atk: { r: 34, kind: 'slam', sfx: 'slam', shakeBy: 6 } }); },
    onMove(b) { if (b.me.z > .15) b.mem.air = 1; },
    repair: [{ kind: 'pull', dir: 'left', n: 6, text: '엉킨 팔을 푼다.' }, { kind: 'turn', dir: 'left', n: 5, text: '왼팔의 전 주인 나사를 푼다.' }, { kind: 'turn', dir: 'right', n: 7, text: '두 팔이 함께 쓰는 나사로 바꿔 조인다.' }] });
  // 인비십: 안 보이지만 신발은 보인다. 먼지가 이는 곳을 친다
  D('invisip', { hp: 24,
    parts: [P('switch', '투명 장치', [.5, .45], '꺼지지 않는다. 본인은 제가 안 보이는 줄도 모른다. 발자국 먼지가 이는 곳을 쳐 보자(J).', { vague: '아무것도 없는 데', fault: true, openText: '치직. 모습이 돌아왔다!' }), P('shoes', '신발 한 켤레', [.5, .95], '끈이 다른 색이다. 누가 골라 준 짝일까.'), P('voice', '목소리', [.5, .2], '"나 여기 있는데." 아까부터 그 말뿐이다.')],
    onSwing(b, w) { if (b.mem.veil && G.dist(b.me, b.foe) < 78) { w.sfx('clang'); b.foe.hidden = false; B.pose(b, 'hurt', .4); tell(b, w, 'switch', 2); } },
    *turn(b, w) { const f = b.foe, m = b.mem; m.veil = true; f.hidden = true; for (let i = 0; i < 3; i++) { let t = 0, n = 0; const to = { x: U.clamp(b.me.x + (w.rng() - .5) * .9, -1, 1), d: U.clamp(b.me.d + .3, .1, 1.2) }; yield dt => { t += dt; K.to(f, to, 95 * dt); if (t > n * .22) { n++; B.fx(b, w, 'dust', { x: f.x, d: f.d, n: 4 }); w.sfx('step_metal', { vol: .4 }); } return t > 1; }; f.hidden = true; yield* T.cone(b, w, { arc: 1.2, r: 74, warn: .7, atk: { kind: 'kick' } }); } m.veil = false; f.hidden = false; yield* K.home(b, w); if (b.turn > 1) yield* T.shots(b, w, 3, { fan: .4, atk: { kind: 'shoe' } }); },
    repair: [{ kind: 'hold', sec: 1.2, text: '손으로 더듬어 스위치를 찾는다.' }, { kind: 'time', speed: 1.5, text: '깜박이는 순간에 끈다.' }] });
  // 파이머: 누구든 주먹을 든 것처럼 보인다. 공구를 휘두르지 않고 버티면 주먹이 내려간다
  D('fimer', { hp: 48, story: true, music: 'battle',
    parts: [P('visor', '깨진 얼굴창', [.5, .2], '금 간 유리로 보면 모두가 겹쳐 보인다. 휘두르지 않고 막기만 하면 멈칫할 것이다.', { fault: true, tight: 7, openText: '주먹이 천천히 내려왔다. 얼굴창에 손이 닿는다.' }), P('glove', '권투 장갑', [.25, .55], '속을 새로 채웠다. 맞는 쪽이 덜 아프라고.'), P('belt', '낡은 띠', [.5, .65], '이긴 횟수를 세다 만 칸이 있다.')],
    onSwing(b) { b.mem.swung = true; }, onParry(b, w) { if (!b.mem.swung) tell(b, w, 'visor', 3); }, onStrike(b) { b.mem.told = 0; return null; },
    *turn(b, w) { b.mem.swung = false; const L = []; for (let i = 0; i < 2 + Math.min(2, b.turn); i++) { L.push(yield* T.charge(b, w, { speed: 2.4, warn: .5, reach: 170, back: 0, atk: { r: 24, kind: 'punch', sfx: 'hit' } })); yield .15; } yield* K.home(b, w); if (!b.mem.swung && !L.some(a => a.hurt && !b.me.guard) && tell(b, w, 'visor', 2)) return; yield* T.cone(b, w, { arc: 1, r: 110, warn: .6, atk: { kind: 'hook' } }); },
    repair: [{ kind: 'hold', sec: 1.4, text: '스패너를 내려놓고 빈손을 보여 준다.' }, { kind: 'pull', dir: 'up', n: 5, text: '깨진 유리를 걷어 낸다.' }, { kind: 'push', dir: 'down', sec: 1.2, text: '새 유리를 눌러 끼운다.' }] });
  // 미스칩: 던지는 것은 늘 셋. 받아치면 표정이 이상해진다
  D('mischet', { hp: 40, story: true, music: 'battle',
    parts: [P('bellows', '웃음 풀무', [.5, .55], '먼지가 껴서 소리가 안 난다. 던진 것을 되받아 놀래 주면 숨을 크게 들이쉴 것이다.', { fault: true, tight: 7, openText: '"어?" 풀무가 활짝 열렸다. 먼지가 가득하다.' }), P('bag', '장난 주머니', [.75, .7], '늘 셋씩 들어 있다.'), P('face', '웃는 가면', [.5, .2], '가면 밑도 웃고 있을까.')],
    onSwing(b, w) { const s = b.attacks.find(a => a.kind === 'prank' && a.live && !a.back && G.dist(a, b.me) < 72); if (!s) return; s.back = true; s.dmg = -1; s.solid = false; w.sfx('stone_kick'); s.move = (q, _, dt) => { K.to(q, b.foe, 340 * dt); if (G.dist(q, b.foe) < 8) { q.done = true; tell(b, w, 'bellows', 2); } }; }, onParry(b, w) { tell(b, w, 'bellows', 2); },
    *turn(b, w) { const f = b.foe; for (let r = 0; r < 2; r++) { f.x = [-.6, 0, .6][Math.floor(w.rng() * 3)]; B.fx(b, w, 'dust', { x: f.x, d: f.d, n: 8 }); w.sfx('jump'); yield .3; yield* T.shots(b, w, 3, { gap: .4, speed: 1.5, atk: { kind: 'prank', sfx: 'throw' } }); } if (b.turn > 1) yield* T.drops(b, w, 3, { gap: .3, wide: true, atk: { kind: 'firecracker', sfx: 'explosion' } }); yield* K.home(b, w); },
    repair: [{ kind: 'pull', dir: 'up', n: 6, text: '풀무에서 먼지를 뽑아낸다.' }, { kind: 'push', dir: 'down', sec: 1, text: '풀무를 한 번 눌러 본다.' }, { kind: 'time', speed: 1.3, text: '숨이 차는 순간에 놓아 준다.' }] });
  K.field('junker'); K.field('invisip'); K.boss('fimer'); K.boss('mischet');
})(globalThis);
