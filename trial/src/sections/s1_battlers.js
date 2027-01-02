// 1섹션 로봇의 전투. 부위, 고장의 논리, 공격 버릇, 고치는 손동작이 로봇마다 다르다. (숲: 세컨, 털비드, 다이너소어)
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, B = RW.Battle, K = RW.BattleKit, D = RW.Battlers.define;

  // 세컨: 멈추지 못한다. 덤벼들면 화면 밖까지 지나가 버리고 반대편에서 돌아온다.
  // 뒤에 단단한 것을 두고 비키면 제 힘으로 부딪혀 선다. 정면에서 두 번 받아 내도 선다
  D('secon', {
    parts: [
      { id: 'wheel', art: 'wheel', name: '바퀴 테', at: [.5, .88], text: '한쪽만 닳았다. 늘 같은 쪽으로 돌았다는 뜻이다.', fine: '바퀴는 잘 구른다. 너무 잘 구른다.' },
      { id: 'brake', art: 'brake', name: '제동 장치', vague: '바퀴 안쪽', at: [.62, .7], fault: true, tight: 4, tools: ['turn'], text: '제동 손잡이가 바퀴에 닿지 않고 덜렁거린다. 이러니 못 서지. 달리는 동안은 손을 넣을 수 없다.', looseText: '스치듯 물렸다가 바퀴에 튕겨 나왔다. 나사는 조금 돌았다.', openText: '섰다! 제동 장치가 보인다.' },
      { id: 'bag', art: 'bumper', name: '배달 가방', at: [.34, .45], text: '마을 도장이 찍힌 빵 봉투. 나흘 전 날짜다.', fine: '가방끈은 단단히 묶여 있다.' },
    ],
    intro(b, w) { w.sfx('rev'); B.pose(b, 'attack', .6); },
    onStrike(b) { if (b.mem.struck) return; b.mem.struck = true; return { text: '…를 세게 치면 멈추는 게 아니라, 부서져서….' }; },
    place: [{ id: 'rock', re: /^rock_l|^rock_moss|^log|^tree_big|^ruin|^stump|^rock_flat/, r: 260, label: n => `${n} 앞에 서기`, desc: '덤벼들 때 비키면, 멈출 곳은 여기뿐이다.', again: true, *use(b, w, place) { b.mem.wall = true; b.me.pose = 'step'; w.sfx('step_grass'); yield .25; K.stand(b, w, K.ensure(b, w, place.src), true); B.say(b, '등 뒤에 단단한 것을 두었다. 돌진하면 이동 키로 옆으로 비키자.', '', 3); yield .65; b.me.pose = 'idle'; } }],
    *turn(b, w) {
      const m = b.mem, f = b.foe, wall = m.wall; m.wall = false; w.sfx('rev');
      const crash = a => { if ((wall || a.crash) && !a.hurt) { w.sfx('bonk'); w.kick(9); if (!a.crash) f.d = .05; B.expose(b, w, 'brake', '제 힘으로 들이받고 섰다! 제동 장치가 보인다.'); return true; } return false; };
      if (wall) { if (crash(yield* K.charge(b, w, { speed: 2.1, warn: 1.15, curve: .25, back: 0 }))) return; f.d = 1; f.x = 0; yield .3; }
      const s = w.rng() < .5 ? -1 : 1; if (!wall) { if (crash(yield* K.charge(b, w, { speed: 1.9, warn: .75, curve: .3, back: 0 }))) return; f.x = s * 1.4; yield .3; }
      w.sfx('rev'); yield* K.sweep(b, w, { from: -s, body: true, speed: 2 + Math.min(.6, b.turn * .15), warn: .55 }); // 지나쳤다가 옆에서 돌아온다
      if (b.turn > 1) { w.sfx('creak'); B.pose(b, 'warn', .5); yield .5; crash(yield* K.charge(b, w, { speed: 2.4, warn: .45, curve: .1 })); } // 서려다 못 서고 한 번 더
    },
    onParry(b, w, a) { if (a.kind === 'charge' && (b.mem.stopped = (b.mem.stopped || 0) + 1) >= 2) B.expose(b, w, 'brake', '두 번을 받아 내자 바퀴가 멎었다.'); },
    repair: [{ kind: 'hold', sec: 1.1, text: '헛도는 바퀴를 손바닥으로 붙잡는다.' }, { kind: 'time', speed: 1.2, text: '손잡이 홈이 맞는 순간에 끼운다.' }, { kind: 'turn', dir: 'right', n: 7, text: '제동 나사를 오른쪽으로 조인다.' }],
  });

  // 털비드: 늘 정면을 보려 한다. 한쪽으로만 계속 돌면 목이 따라오다 감겨 잠긴다. 되돌아가면 도로 풀린다.
  const WIND = 3.6;
  D('terby', {
    parts: [
      { id: 'neck', art: 'joint', name: '목 관절', vague: '목 언저리', at: [.5, .34], fault: true, tight: 4, text: '기름이 말라 결이 일어났다. 고개를 돌린 만큼 감기고, 저절로는 풀리지 않는다.', looseText: '끼기긱. 한 결 풀렸다가 도로 물렸다.', openText: '목이 끝까지 감겨 멈췄다. 이제 만질 수 있다.' },
      { id: 'ear', art: 'antenna', name: '귀 덮개', at: [.28, .26], text: '솜을 두 겹 넣었다. 제 소리를 듣기 싫었던 모양이다.', fine: '귀 덮개는 그대로 두자. 이 녀석에게는 필요하다.' },
      { id: 'foot', art: 'wheel', name: '고무 발', at: [.52, .93], text: '새 고무를 덧댔다. 발소리는 하나도 안 난다. 소용없었겠지만.', fine: '발은 조용하다.' },
    ],
    init(b) { b.mem.wind = 0; },
    intro(b, w) { w.sfx('creak'); },
    onMove(b, w, da) { // 로봇을 끼고 돈 각도만큼 감긴다. 거꾸로 돌면 빨리 풀린다
      const m = b.mem; if (Math.abs(da) > 1e-4) { m.wind += da * (m.stump ? 1.7 : 1) * (m.wind && Math.sign(m.wind) !== Math.sign(da) ? 2.4 : 1); m.snd = (m.snd || 0) + Math.abs(da); if (m.snd > .5) { m.snd = 0; w.sfx('creak', { pitch: .7 + Math.min(1.2, Math.abs(m.wind) / 3), vol: .7 }); b.foe.shake = Math.min(1, Math.abs(m.wind) / WIND); } }
      if (Math.abs(m.wind) >= WIND) { m.wind = 0; w.sfx('clunk'); B.expose(b, w, 'neck'); }
    },
    onEnemyEnd(b) { b.mem.wind *= .7; b.mem.stump = false; },
    place: [{ id: 'stump', re: /^stump|^rock_s|^log/, label: '낮은 것을 끼고 돌기', desc: '빙 돌 때 더 짧게 돈다. 고개는 더 많이 돌아간다.', again: true, *use(b, w) { b.mem.stump = true; b.me.pose = 'step'; w.sfx('step_grass'); B.say(b, '작게, 한쪽으로만 돌자.', '', 1.4); yield .8; b.me.pose = 'idle'; } }],
    *turn(b, w) {
      const cry = (warn, dx = 0) => K.drop(b, w, { dx, atk: { kind: 'sound', w: .46, warnT: warn, liveT: .2, sfx: 'creak' } });
      B.pose(b, 'warn'); yield .35;
      for (let i = 0, n = 2 + Math.min(2, b.turn); i < n; i++) { cry(.72); yield .62; } // 보는 쪽으로 끼긱
      B.pose(b, 'attack', .5); yield .5; const s = Math.sign(b.mem.wind) || 1; b.foe.pose = 'warn'; w.sfx('creak', { pitch: .6 }); // 감긴 목이 홱 되튄다
      yield* K.sweep(b, w, { from: s, warn: .6, speed: 2.4, atk: { kind: 'whip', w: .26 } }); if (b.turn > 1) { K.wave(b, w, { atk: { kind: 'sound_ring', warnT: .5 } }); yield .4; cry(.7); yield K.until(...b.attacks); }
    },
    repair: [{ kind: 'pull', dir: 'up', n: 5, text: '녹슨 핀을 위로 당겨 뽑는다.' }, { kind: 'turn', dir: 'left', n: 8, text: '감긴 만큼 왼쪽으로 되돌린다.' }, { kind: 'hold', sec: 1.5, text: '기름이 스밀 때까지 고개를 받쳐 준다.' }],
  });

  // 다이너소어: 움직이는 것만 본다. 으르렁거릴 때 가만히 있으면 경계가 풀린다. 때리고 피하는 솜씨가 아니라 참는 대결
  D('dinosor', {
    hp: 18, noCover: true,
    parts: [
      { id: 'side', art: 'side', name: '벗겨진 옆구리', vague: '몸을 틀어 감추는 쪽', at: [.44, .5], fault: true, tight: 6, tools: ['hand', 'turn'], text: '피부가 한 장 벗겨져 톱니가 보인다. 가까이 가면 몸을 틀어 감춘다.', looseText: '손이 닿자 몸을 홱 튼다. 억지로 볼 자리가 아니다.', openText: '스스로 옆구리를 이쪽으로 돌렸다.' },
      { id: 'eye', art: 'head', name: '눈', at: [.72, .2], text: '전시용 유리눈이다. 흔들리는 풀잎을 좇고, 멈춘 것은 지나친다.', fine: '유리에는 흠이 없다.' },
      { id: 'tail', art: 'tail', name: '꼬리', at: [.14, .7], text: '끝에 "손대지 마시오" 줄이 매여 있다.', fine: '꼬리는 멀쩡하다. 맞아 보면 안다.' },
      { id: 'plate', art: 'leg', name: '발치의 안내판', at: [.6, .95], text: '"관람객 여러분은 자리에서 조용히 감상해 주십시오."', fine: '글자가 반쯤 지워졌다.' },
    ],
    init(b, w) { b.mem.calm = w.flag('dino_wound') ? 1 : 0; }, intro(b, w) { w.sfx('growl'); w.kick(4); }, // 한 번 상처를 보인 뒤에는 금방 알아본다
    onClose(b, w, k) { if (k !== 'truce') return false; const e = b.foe.ent; e.aggro = false; e.meetCd = 6; w.run('dino_need', e); return true; }, // 덮을 것이 없으면 싸움만 끝난다. 온실 비닐을 찾아 다시 온다
    place: [{ id: 'throw', re: /^tree|^log|^rock|^stump/, label: n => `${n === '그것' ? '덤불' : n} 쪽으로 돌 던지기`, desc: '다른 것이 움직이면 그쪽을 본다. 한 번은 움직여도 된다.', *use(b, w) { b.mem.decoy = 1; b.me.pose = 'throw'; w.sfx('throw'); yield .6; b.me.pose = 'idle'; } }],
    *turn(b, w) {
      const m = b.mem, f = b.foe;
      for (let i = 0; i < 2; i++) {
        f.pose = 'growl'; w.sfx('growl'); w.kick(2); let t = 0, moved = 0; b.watch = 0;
        yield dt => { t += dt; if (t > .5 && (b.me.moving || b.me.z > 0 || b.me.swingT > 0)) moved += dt; b.watch = Math.min(1, t / 2); return moved > .12 || t > 2; }; b.watch = null;
        if (moved > .12 && m.decoy) { m.decoy = 0; moved = 0; w.sfx('tail'); w.kick(6); B.say(b, '꼬리가 돌이 떨어진 쪽을 쓸었다.', '', 1.4); yield .6; }
        if (moved > .12) { m.calm = Math.max(0, m.calm - 1); w.sfx('roar'); yield* K.sweep(b, w, { warn: .6, speed: 2.9, atk: { kind: 'tail', w: .5, shakeBy: 8 } }); if (b.turn > 1) yield* K.sweep(b, w, { warn: .45, speed: 3, atk: { kind: 'tail', w: .5 } }); }
        else {
          m.calm++; f.pose = 'sniff'; w.sfx('acid_beep', { pitch: .5, vol: .3 });
          const distance = K.G.dist(f, b.me), angle = K.G.ang(f, b.me);
          const stride = Math.min(Math.max(0, distance - 43), m.calm >= 3 ? 44 : 24);
          const next = K.G.step({ x: f.x, d: f.d }, angle, stride);
          let step = 0; const x = f.x, d = f.d;
          yield dt => {
            step = Math.min(1, step + dt / .41); f.x = U.lerp(x, next.x, step); f.d = U.lerp(d, next.d, step);
            return step === 1;
          };
          if (m.calm >= 3) { yield .18; if (!RW.State.count(w.G, 'tarp')) { f.pose = 'exposed'; B.know(b, w, B.part(b, 'side')); B.finishTo(b, w, 'truce'); return; } B.expose(b, w, 'side'); b.openTurns = 3; return; } B.say(b, ['', '코를 킁킁거리더니 한 발 다가온다.', '더는 이를 드러내지 않는다.'][m.calm], '', 1.6); yield .8; }
      }
    },
    onStrike(b) { b.mem.calm = 0; return b.foe.state === 'exposed' ? { text: '믿고 보여 준 곳을 쳤다.' } : null; },
    onRecover(b) { b.mem.calm = 2; },
    canRepair(b, w) { if (RW.State.count(w.G, 'tarp')) return true; B.finishTo(b, w, 'truce'); return false; },
    repair: null,
  });
  const DINO = [{ kind: 'hold', sec: 1.4, text: '손바닥을 대고, 숨이 고르게 될 때까지 기다린다.' }, { kind: 'push', dir: 'down', sec: 1.1, text: '온실 비닐을 대고 가장자리를 눌러 편다.' }, { kind: 'pull', dir: 'right', n: 6, text: '끈을 당겨 여민다. 너무 세지 않게.' }];
  RW.Battlers.get('dinosor').repair = DINO;
})(globalThis);
