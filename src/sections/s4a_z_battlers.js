// 4섹션의 전투: 패론, 체이플랜, 체이카, 패론 앤트비, 플라인, 제네르 전투기, 공기 그리디
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, B = RW.Battle, K = RW.BattleKit, { P, T, tell, G } = K, D = K.define;
  const dive = function* (b, w, n, part, need, o = {}) { const f = b.foe; for (let i = 0; i < n; i++) { let t = 0; f.pose = 'climb'; yield dt => { t += dt; f.z = Math.min(1, t * 2.5); return t > .4; }; const a = K.drop(b, w, { warn: o.warn || .8, atk: { r: o.r || 30, kind: 'dive', sfx: 'wind', shakeBy: 4 } }); yield () => { f.x = a.x; f.d = a.d; return a.done; }; f.z = 0; f.pose = 'land'; if (!a.hurt && tell(b, w, part, need)) return true; yield .3; } yield* K.home(b, w); return false; };
  // 패론: 내려앉을 데가 없다. 내리꽂히는 것을 세 번 비키면 졸음이 이긴다
  D('parron', { hp: 26,
    place: [{ id: 'roost', re: /s4_perch|perch_pole/, r: 250, label: '줄 쪽으로 비키기',
      desc: '졸기 시작한 패론이 앉을 자리를 비켜 준다.', *use(b, w, place) {
        const at = G.at(b, place.at.x, place.at.y);
        const perch = { x: U.clamp(at.x, -.86, .86), d: U.clamp(at.d, .16, 1.16) };
        b.mem.roost = perch;
        const side = b.me.x < perch.x ? -1 : 1;
        b.me.pose = 'step';
        let elapsed = 0;
        yield dt => {
          elapsed += dt;
          G.slide(b, w, b.me, side * dt * .46, 0);
          return elapsed >= .45;
        };
        b.me.pose = 'idle'; B.say(b, '줄이 흔들렸다. 패론이 그쪽으로 내려온다.', '', 2);
      } }],
    parts: [P('gear', '착지 장치', [.5, .88], '한쪽이 부러졌다. 열이틀째 앉지 못했다. 계속 헛치게 하면 졸음을 못 이길 것이다.', { vague: '다리', fault: true, openText: '꾸벅, 하고 내려앉았다. 부러진 다리가 보인다.' }), P('wing', '날개', [.2, .4], '끝이 떨린다. 힘든 것이지 화난 것이 아니다.'), P('eye', '눈', [.55, .2], '반쯤 감겨 있다가 화들짝 뜬다.')],
    *turn(b, w) {
      if (b.mem.roost) {
        const perch = b.mem.roost, f = b.foe;
        const from = { x: f.x, d: f.d, z: Math.max(f.z, .67) };
        b.mem.roost = null; f.pose = 'climb';
        let elapsed = 0;
        yield dt => {
          elapsed += dt;
          const t = U.clamp(elapsed / .85, 0, 1);
          f.x = from.x + (perch.x - from.x) * t;
          f.d = from.d + (perch.d - from.d) * t;
          f.z = from.z * (1 - t) + .18 * Math.sin(t * Math.PI);
          if (t > .72) f.pose = 'land';
          return t === 1;
        };
        f.z = 0; w.sfx('land'); if (tell(b, w, 'gear', 1)) return;
      }
      if (yield* dive(b, w, 2 + (b.turn > 1), 'gear', 3)) return; yield* T.cone(b, w, { arc: 1.1, r: 140, atk: { kind: 'wind', sfx: 'wind' } }); },
    repair: [{ kind: 'hold', sec: 1.4, text: '깨지 않게 몸을 받친다.' }, { kind: 'push', art: 'leg', dir: 'up', sec: 1.1, text: '접힌 다리를 밀어 편다.' }, { kind: 'turn', dir: 'right', n: 7, text: '부러진 자리에 나사를 새로 박는다.' }] });
  // 체이플랜: 바람은 앞뒤로만 분다. 옆으로 돌아 꼬리 핀을 친다
  D('chaiplan', { hp: 28, spin: .7,
    parts: [P('pin', '꼬리의 핀', [.12, .5], '하나가 안 빠졌다. 옆에는 바람이 없다. 바람이 부는 동안 옆으로 돌아 쳐 보자(J).', { vague: '꼬리 쪽', fault: true, openText: '핀이 튀어나왔다! 프로펠러가 멎었다.' }), P('prop', '프로펠러', [.85, .4], '겁이 나면 돌린다. 지금은 아주 세게 돈다.'), P('wheel', '바퀴', [.5, .9], '활주로에 자국이 없다. 한 번도 못 달려 봤다.')],
    onMove(b, w) { const m = b.mem; if (m.gust && b.side === 'front' && b.me.z <= 0) { const a = b.foe.face; G.slide(b, w, b.me, Math.cos(a) * 70 * RW.DT / (G.W / 2), -Math.sin(a) * 70 * RW.DT / G.H); } }, onSwing(b, w) { if (b.mem.gust && b.side !== 'front' && G.dist(b.me, b.foe) < 92) { w.sfx('clang'); tell(b, w, 'pin', 2); } },
    *turn(b, w) { b.mem.gust = true; w.sfx('wind'); for (let i = 0; i < 3; i++) yield* T.cone(b, w, { ang: b.foe.face, arc: .9, r: 170, warn: .7, atk: { kind: 'wind' } }); if (b.turn > 1) yield* T.shots(b, w, 4, { fan: .4, speed: 2, atk: { kind: 'debris' } }); yield 1; b.mem.gust = false; },
    repair: [{ kind: 'pull', art: 'pin_rust', socket: true, work: [370, 201], dir: 'left', n: 7, text: '녹슨 핀을 뽑는다.' }, { kind: 'push', work: [440, 173], dir: 'up', sec: 1.3, text: '반만 펴진 날개를 마저 편다.' }] });
  // 체이카: 뒤로만 온다. 세 번 이어 달리고 나면 시동이 꺼진다. 그때 친다
  D('chaicar', { hp: 28,
    parts: [P('gearbox', '변속기', [.45, .75], '후진에 걸려 빠지지 않는다. 뒤를 못 보니 부딪히게 하거나, 멈춘 틈에 쳐 보자(J).', { vague: '배 밑', fault: true, openText: '시동이 꺼졌다! 변속기 덮개가 열렸다.' }), P('horn', '경고음', [.8, .4], '삐, 삐, 삐. 비켜 달라는 뜻이다.'), P('mirror', '뒷거울', [.25, .3], '깨져 있다. 그러니 뒤를 못 보지.')],
    onSwing(b, w) { if (b.mem.stall && G.dist(b.me, b.foe) < 80) { w.sfx('clang'); tell(b, w, 'gearbox', 2); } },
    *turn(b, w) { for (let i = 0; i < 3; i++) { w.sfx('alarm', { vol: .4 }); b.foe.reversing = true; const a = yield* T.charge(b, w, { speed: 2 + i * .25, warn: .5, back: 0 }); b.foe.reversing = false; if (a.crash && tell(b, w, 'gearbox', 1)) return; b.foe.x = U.clamp(b.foe.x, -1, 1); b.foe.d = U.clamp(b.foe.d, 0, 1.3); } b.mem.stall = true; b.foe.lock = true; w.sfx('power_down'); B.pose(b, 'stuck', 1.6); yield 1.6; b.mem.stall = false; b.foe.lock = false; yield* K.home(b, w); },
    repair: [{ kind: 'push', dir: 'left', sec: 1, text: 'R에 걸린 기어 막대를 왼쪽으로 밀어 뺀다.' }, { kind: 'time', speed: 1.4, text: '톱니가 맞물리는 순간 1단에 넣는다.' }, { kind: 'turn', dir: 'right', n: 7, needsInput: true, text: '변속기 덮개를 조인다.' }] });
  D('parron_antbee', { hp: 44, story: true, music: 'boss_track',
    parts: [P('lamp', '대장의 등', [.5, .15], '대장이 졸면 떼가 함께 가라앉는다. 네 번 헛치게 하면 더는 못 버틴다.', { fault: true, tight: 7, openText: '떼가 한꺼번에 내려앉았다. 대장의 등이 깜박인다.' }), P('row', '줄지은 날개', [.5, .5], '앞이 처지면 뒤도 처진다.'), P('seat', '빈 자리', [.8, .7], '대장이 쉴 자리다. 아무도 말해 주지 않았다.')],
    *turn(b, w) { if (yield* dive(b, w, 3, 'lamp', 4, { warn: .7 })) return; const f = b.foe; f.pose = 'warn'; yield* T.shots(b, w, 5, { fan: .3, speed: 2, atk: { kind: 'feather' } }); if (b.turn > 1) yield* T.sweep(b, w, { speed: 2.4, atk: { kind: 'wind', wide: 34, sfx: 'wind' } }); },
    repair: [{ kind: 'hold', sec: 1.3, text: '조는 머리를 어깨로 받친다.' }, { kind: 'turn', dir: 'left', n: 7, text: '등을 풀어 옆 대원에게 건넨다.' }, { kind: 'turn', dir: 'right', n: 7, text: '새 대장의 머리에 단다.' }] });
  D('flyin', { hp: 46, story: true, music: 'boss_track', canRepair: () => true,
    parts: [P('gauge', '고도계', [.5, .55], '0에 멈춰 있다. 아래를 안 보려고 멈춰 둔 것이다. 땅 가까이 끌어내리면 보게 된다.', { fault: true, tight: 7, openText: '아래를 보고 말았다. 고도계가 떨린다.' }), P('smile', '웃는 얼굴', [.5, .2], '한 번도 안 바뀌었다.'), P('flag', '안내 깃발', [.8, .4], '"여러분, 위를 보세요."')],
    onParry(b, w) { tell(b, w, 'gauge', 1); }, *turn(b, w) { if (yield* dive(b, w, 2, 'gauge', 4, { warn: .7, r: 32 })) return; yield* T.sweep(b, w, { body: true, speed: 2.6, warn: .5 }); yield* T.cone(b, w, { arc: 1.3, r: 160, atk: { kind: 'wind', sfx: 'wind' } }); if (b.turn > 1) yield* T.shots(b, w, 3, { gap: .25, speed: 2.4 }); },
    repair: [{ kind: 'hold', sec: 1.3, text: '손을 잡아 준다. 아래를 볼 수 있게.' }, { kind: 'turn', dir: 'left', n: 8, text: '멈춘 바늘을 푼다.' }, { kind: 'time', speed: 1.2, text: '진짜 높이에서 멈춘다.' }] });
  const am = (part, hint) => { const k = K.armor(part, hint); return { onStrike: k.onStrike, onEnemyEnd: k.onEnemyEnd }; };
  D('jener_fighter', Object.assign({ hp: 62, story: true, music: 'boss_genre',
    parts: [P('wing', '빌린 바람', [.2, .45], '제 것이 아니라 바람을 쓰고 나면 균형을 잃는다. 바람을 모두 넘기자.', { openText: '균형을 잃고 기울었다!' }), P('hull', '기체', [.5, .5], '총알 자국마다 날짜가 적혀 있다.'), P('seat', '조종석', [.55, .25], '옆자리가 비어 있다.')],
    *turn(b, w) { const L = [yield* T.cone(b, w, { arc: 1.4, r: 180, warn: .8, atk: { kind: 'wind', sfx: 'wind' } }), yield* T.sweep(b, w, { speed: 2.6, atk: { kind: 'wind', wide: 36, sfx: 'wind' } })]; if (!L.some(a => a.hurt) && tell(b, w, 'wing', 1)) return; yield* T.shots(b, w, 5, { gap: .18, speed: 2.8, atk: { warnT: .4, sfx: 'laser' } }); yield* T.drops(b, w, 3, { gap: .35, wide: true, atk: { kind: 'bomb', sfx: 'explosion', shakeBy: 6 } }); if (b.turn > 1) yield* T.charge(b, w, { speed: 2.8, warn: .5 }); } }, am('wing', '기체가 단단하다. 바람을 모두 넘기면 기운다.')));
  D('greedy_air', Object.assign({ hp: 60, story: true, music: 'boss_greedy',
    parts: [P('side', '뜯긴 옆구리', [.35, .55], '저도 제 몸이 어디까지인지 모른다. 센 바람에 뜯긴다. 되받아치거나 헛치게 하면 윤곽이 드러난다.', { openText: '연기에 윤곽이 드러났다! 옆구리가 뜯겨 있다.' }), P('none', '보이지 않는 몸', [.5, .3], '있는데 없다. 없는데 있다.'), P('copy', '내 모습', [.7, .6], '아론을 베끼다 만 얼굴이다.')],
    onParry(b, w) { tell(b, w, 'side', 1); }, *turn(b, w) { const L = yield* T.drops(b, w, 4, { gap: .4, warn: .75, atk: { r: 30, kind: 'gust', sfx: 'wind' } }); if (!L.some(a => a.hurt) && tell(b, w, 'side', 1)) return; yield* T.charge(b, w, { speed: 2.5, warn: .55 }); yield* T.wave(b, w, { speed: 1.6 }); if (b.turn > 1) yield* T.cone(b, w, { arc: 1.5, r: 170, atk: { kind: 'wind' } }); } }, K.armor('side', '손에 잡히는 것이 없다. 헛치게 해서 윤곽을 찾자.'), K.ending('s4_air_end')));
  K.boss('parron_antbee'); K.boss('flyin', (e, w) => e.aggro && w.temp.duel); K.boss('jener_fighter', (e, w) => e.aggro && w.temp.duel); K.boss('greedy_air', (e, w) => w.temp.boss && !e.hidden); K.field('parron'); K.field('chaiplan', { mount: 90 }); K.field('chaicar');
})(globalThis);
