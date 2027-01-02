// 1섹션 로봇의 전투 (마을과 온실: 펄룻, 토이럽, 프랫, 콘스트럽)
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, B = RW.Battle, K = RW.BattleKit, D = RW.Battlers.define;

  // 펄룻: 등이 휘어 땅만 본다. 세게 내리칠수록 깊이 박힌다. 박힌 동안 J로 굽은 등을 치거나, 내 차례에 등을 편다
  D('firut', {
    parts: [
      { id: 'back', art: 'back', name: '휜 등판', vague: '등 쪽', at: [.5, .28], fault: true, tight: 4, soft: 1.2, tools: ['flat', 'turn'], text: '안쪽으로 접혔다. 무거운 것을 등으로 받은 자국이다. 팔이 땅에 박혔을 때 반대로 치면 펴질 텐데.', looseText: '텅. 조금 펴졌다. 몸을 버둥거려 제대로 치지 못했다.', openText: '등판이 텅 울리며 들렸다! 지금이다.' },
      { id: 'arm', name: '두 팔', at: [.24, .66], text: '팔 안쪽에 작은 손자국 둘. 누군가를 감싸 안았던 자세 그대로다.', fine: '팔은 멀쩡하다. 너무 튼튼해서 탈이다.' },
      { id: 'brow', art: 'eyes', name: '이마', at: [.5, .52], hard: true, text: '흙이 묻었다. 하늘을 못 본 지 오래됐다.', fine: '이마에는 흙뿐이다.' },
    ],
    place: [{ id: 'branch', re: /^tree|^blossom/, label: '가지 흔들기', desc: '머리 위에서 잎이 떨어지면 위를 보고 싶어 할 것이다.', *use(b, w) { b.me.pose = 'throw'; w.sfx('throw'); yield .4; w.sfx('hit_soft'); B.fx(b, w, 'leaves', { on: 'foe', n: 20 }); const p = B.part(b, 'back'); p.loose += 2; B.pose(b, 'strain', 1); B.say(b, '고개를 들려고 애쓴다. 등판이 삐걱 들렸다.'); yield 'ok'; b.line = null; b.me.pose = 'idle'; if (p.loose >= p.tight) B.expose(b, w, 'back'); } }],
    onSwing(b, w) { const f = b.foe; if (!b.mem.stuck || K.G.dist(b.me, f) > 62) return; b.mem.hits = (b.mem.hits || 0) + 1; w.sfx('clang'); f.shake = 1; w.kick(4); B.fx(b, w, 'spark', { part: 'back', n: 8 }); if (b.mem.hits >= 2) { b.mem.hits = 0; b.mem.stuck = false; B.expose(b, w, 'back'); } },
    onHurt(b) { b.mem.stuck = false; },
    *slam(b, w, o = {}) {
      const f = b.foe, m = b.mem; f.pose = 'raise'; w.sfx('creak', { pitch: .5 });
      const a = B.attack(b, w, { kind: 'slam', shape: 'circle', x: b.me.x, d: b.me.d, r: (o.w || .52) * 62, warnT: o.warn || .8, liveT: .13, sfx: 'slam', shakeBy: 7, follow: (q, _, dt) => { K.to(q, b.me, 150 * dt); K.to(f, { x: q.x, d: q.d + .42 }, 190 * dt); }, onLive: () => { f.pose = 'slam'; f.x = a.x; f.d = Math.min(1.3, a.d + .2); B.fx(b, w, 'dirt', { x: a.x, d: a.d, n: 14 }); } }); yield () => a.done; return a;
    },
    *turn(b, w) {
      const f = b.foe, m = b.mem, d = b.def; yield .25;
      yield* d.slam(b, w); yield .2; if (b.turn > 1) { K.wave(b, w, { speed: 1.5, atk: { warnT: .25, kind: 'shock' } }); yield K.until(...b.attacks); }
      if (b.turn > 2) { yield* d.slam(b, w, { warn: .55, w: .46 }); yield .15; } // 휘청이며 연달아
      const last = yield* d.slam(b, w, { warn: 1, w: .62 }); if (last.hurt) { yield .3; return; } // 헛치면 깊이 박힌다
      f.pose = 'stuck'; m.stuck = true; m.hits = 0; w.sfx('clunk'); B.say(b, '팔이 박혔다. 굽은 등이 바로 앞이다! (J)', '', 1.5); yield 1.7; m.deep = m.stuck; m.stuck = false; yield* K.home(b, w);
    },
    onWork(b, w, p, v, q) { if (p.id !== 'back' || !b.mem.deep) return null; b.mem.deep = false; p.loose += 2; return null; }, // 박혔던 다음 차례에는 등이 덜 버틴다
    repair: [{ kind: 'hold', sec: 1.2, text: '두 손으로 어깨를 받친다. 무게를 나눈다.' }, { kind: 'push', dir: 'up', sec: 1.6, text: '등을 천천히 위로 밀어 올린다.' }, { kind: 'time', speed: 1, text: '마지막 접힌 자리를, 맥이 뛰는 때에 맞춰 두드린다.' }],
  });

  // 토이럽: 싸움이 아니라 따라 하기 놀이. 한 박자 늦게 흉내 내다 태엽이 풀린다. 매달리면 좌우로 흔들어 떼거나, 매달린 채 같이 뛴다
  D('toyrup', {
    parts: [
      { id: 'key', art: 'key', name: '등 태엽', at: [.6, .5], fault: true, tight: 4, tools: ['turn', 'hand'], text: '감긴 채 헛돈다. 다 풀어 버려야 다시 감을 수 있다. 저 녀석, 따라 뛸 때마다 한 칸씩 풀린다.', looseText: '태엽이 손가락 사이에서 따르륵 헛돌았다.', openText: '세에… 엣. 태엽이 다 풀렸다.' },
      { id: 'arm', name: '용수철 팔', at: [.22, .6], text: '아이 손이 닿을 만큼만 늘어나게 매듭을 지어 놓았다.', fine: '잘 늘어난다.' },
      { id: 'tag', art: 'chest', name: '이름표', at: [.45, .72], text: '크레파스 글씨. "토이럽 (빌려주지 않음)"', fine: '이름표는 떨어지지 않게 두 번 꿰맸다.' },
    ],
    init(b) { b.mem.q = []; b.mem.wind = 0; b.mem.shakes = 0; },
    intro(b, w) { w.sfx('toy_wind'); },
    place: [{ id: 'step', re: /^log|^crate|^stump|^rock_s/, label: '높은 데 올라서기', desc: '여기서 뛰면 녀석도 더 높이 뛴다. 태엽이 두 칸씩 풀린다.', again: true, *use(b, w) { b.mem.high = true; b.me.pose = 'step'; w.sfx('jump'); B.say(b, '따라 올라온다. 역시.', '', 1.3); yield .9; b.me.pose = 'idle'; } }],
    onJump(b) { if (b.mem.q.length < 3) b.mem.q.push(.42); },
    onMove(b, w, dx) { const m = b.mem; if (m.cling && dx && dx !== m.last) { m.last = dx; m.shakes++; b.foe.shake = 1; w.sfx('toy_unwind', { vol: .3, pitch: 1 + m.shakes * .1 }); } },
    onEnemyEnd(b) { const m = b.mem; m.q = []; m.high = false; m.cling = false; m.drag = 1; m.wind = Math.max(0, m.wind - .5); },
    // 로봇 차례 내내 곁에서 흉내를 낸다
    mimic(b, w, dt) {
      const m = b.mem, f = b.foe; for (let i = 0; i < m.q.length; i++) m.q[i] -= dt; if (f.z > 0 || m.vz > 0) { f.z += m.vz * dt; m.vz -= 9 * dt; if (f.z <= 0) { f.z = 0; m.vz = 0; w.sfx('land'); if (m.wind >= 3) { m.wind = 0; m.cling = false; m.drag = 1; B.expose(b, w, 'key'); return true; } if (!m.cling) K.wave(b, w, { speed: 1.5, atk: { kind: 'bounce', x: f.x, w: .7, dd: .08, warnT: .1, dmg: b.foe.atk - 1, silent: true } }); } }
      else if (m.q.length && m.q[0] <= 0) { m.q.shift(); m.vz = m.high ? 4 : 3; f.z = .01; m.wind += (m.high ? 1.5 : 1) * (m.cling ? 1.5 : 1); w.sfx('toy_wind', { pitch: .8 + m.wind * .25 }); B.say(b, ['', '하나!', '두울!', '세에…'][Math.min(3, Math.ceil(m.wind))], '토이럽', .9); }
      return false;
    },
    *turn(b, w) {
      const m = b.mem, d = b.def, f = b.foe, wait = function* (sec) { let t = 0; yield dt => { t += dt; return d.mimic(b, w, dt) || t >= sec; }; }, watch = function* (a) { yield dt => d.mimic(b, w, dt) || a.done; };
      f.pose = 'mimic'; yield* wait(.5);
      const ball = K.shot(b, w, { speed: 1.15, atk: { kind: 'ball', w: .5, height: 'low', warnT: .7, dmg: f.atk - 1, sfx: 'jump' } }); yield* watch(ball); yield* wait(.3);
      if (b.turn % 2 === 0 || b.turn > 2) { // 달려들어 매달린다. 아프지는 않다
        f.pose = 'warn'; w.sfx('toy_wind'); const a = B.attack(b, w, { kind: 'grab', x: f.x, d: 1, w: .4, dd: .1, warnT: .7, liveT: 5, dmg: 0, follow: (q, _, dt) => { q.x = U.approach(q.x, b.me.x, 1.6 * dt); f.x = q.x; }, move: (q, _, dt) => { q.d -= 1.7 * dt; f.d = q.d; if (q.d < -.3) q.done = true; }, onHit: q => { q.done = true; m.cling = true; m.shakes = 0; m.last = 0; m.drag = .5; B.say(b, '매달렸다! 좌우로 흔들거나, 그대로 같이 뛰자.', '', 1.8); } });
        yield* watch(a); if (m.cling) { f.pose = 'cling'; f.d = b.me.d + .02; let t = 0; yield dt => { t += dt; f.x = b.me.x; return d.mimic(b, w, dt) || m.shakes >= 6 || t > 5; }; if (m.cling && m.shakes >= 6) { w.sfx('toy_unwind'); w.kick(3); B.say(b, '으아아. 또 해 줘!', '토이럽', 1.2); } m.cling = false; m.drag = 1; } f.d = 1; f.x = 0; f.pose = 'mimic'; yield* wait(.4);
      }
      f.pose = 'warn'; w.sfx('toy_wind'); const p = B.attack(b, w, { kind: 'poke', x: b.me.x, w: .3, warnT: .65, liveT: .18, sfx: 'throw', follow: (q, _, dt) => { q.x = U.approach(q.x, b.me.x, 1.4 * dt); }, onLive: () => { f.pose = 'attack'; } }); yield* watch(p); f.pose = 'mimic'; yield* wait(.9);
    },
    repair: [{ kind: 'hold', sec: .9, art: false, work: [313, 127], span: 116, text: '간지럽다고 버둥거린다. 어깨를 가만히 잡는다.' }, { kind: 'turn', dir: 'right', n: 10, text: '태엽을 오른쪽으로 끝까지 감는다.' }, { kind: 'time', speed: 1.4, text: '딱 소리가 나는 자리에서 손을 놓는다.' }],
  });

  // 프랫: 뿌리박힌 채 말랐다. 물길 밸브 둘을 열면 화분 바닥의 소금 덩이가 뜬다. 우유 한 병도 물 한 모금이다
  const wet = function* (b, w, text) { const m = b.mem; m.water = (m.water || 0) + 1; w.sfx('water_flow'); B.fx(b, w, 'splash', { on: 'foe', n: 14 }); if (m.water >= 2) { yield .4; B.expose(b, w, 'salt'); yield .8; } else { B.pose(b, 'sip', 1.4); B.say(b, text); yield 'ok'; b.line = null; } };
  D('prat', {
    noCover: true,
    parts: [
      { id: 'salt', art: 'pot', name: '굳은 소금 덩이', vague: '화분 바닥', at: [.5, .9], fault: true, tight: 5, tools: ['dig', 'hand', 'turn'], text: '물이 마른 자리에 소금이 돌처럼 굳어 물구멍을 막았다. 물이 닿으면 뜰 것이다. 물길은 말랐고, 밸브가 있다.', looseText: '가장자리가 바스러졌다. 마른 채로는 잘 떨어지지 않는다.', openText: '소금 덩이가 물에 떴다!' },
      { id: 'root', art: 'root', name: '뻗은 뿌리', at: [.24, .8], soft: 1.2, text: '곧게만 뻗는다. 밭고랑을 갈던 버릇이다. 고랑과 고랑 사이는 비어 있다.', fine: '뿌리는 건드리지 말자. 온 바닥에 이어져 있다.' },
      { id: 'leaf', art: 'flower', name: '마른 잎', at: [.52, .2], text: '잎 끝이 말렸다. 물을 달라는 말을 잎으로는 할 수 없다.', fine: '잎은 물만 있으면 돌아온다.' },
      { id: 'pot', art: 'vine', name: '화분', at: [.7, .72], hard: true, text: '금이 간 곳마다 철사로 꿰맸다. 제 손으로 한 솜씨다.', fine: '화분은 두껍다.' },
    ],
    init(b, w) { b.mem.water = Math.min(1, w.temp.valves || 0); if ((w.temp.valves || 0) >= 2) { b.mem.water = 2; b.mem.soaked = true; } },
    onMenu(b, w) { if (b.mem.soaked) { b.mem.soaked = false; B.expose(b, w, 'salt', '물길에 물이 돈다. 소금 덩이가 벌써 떠 있다.'); b.openTurns = 2; } },
    items: { milk: { desc: '화분에 붓는다. 물 대신이다.', free: false, when: b => (b.mem.water || 0) < 2, *use(b, w) { RW.State.takeItem(w.G, 'milk'); b.me.pose = 'item'; yield .4; b.me.pose = 'idle'; yield* wet(b, w, '한 방울도 남기지 않고 빨아들였다. 뿌리가 잠깐 멈췄다.'); } } },
    get place() { return [0, 1].map(i => ({ id: 'valve' + i, prop: 'valve', if: (b, w) => b.mem.water < 2 && K.valves(w).length > i, label: i ? '먼 밸브 열기' : '가까운 밸브 열기', desc: '뿌리 사이를 달려가 돌린다.', *use(b, w) { const v = K.valves(w)[0]; b.me.pose = 'step'; w.sfx('step_stone'); yield .7; if (v) { v.on = true; if (v.kind === 'root_valve') v.art = 'valve_on'; w.temp.valves = (w.temp.valves || 0) + 1; } w.sfx('valve'); b.me.pose = 'idle'; yield* wet(b, w, '물길 하나에 물이 돈다. 뿌리가 그쪽으로 기운다.'); } })); },
    *turn(b, w) {
      const f = b.foe, m = b.mem, slow = m.water ? 1.25 : 1, lane = [-.8, -.4, 0, .4, .8], row = (x, warn) => B.attack(b, w, { kind: 'root', x, w: .24, dd: .6, warnT: warn * slow, liveT: .3, sfx: 'root', shakeBy: 2 }), near = () => lane.reduce((a, x) => Math.abs(x - b.me.x) < Math.abs(a - b.me.x) ? x : a);
      f.pose = 'warn'; for (let i = 0; i < 3; i++) { row(near(), .72); yield .5; } yield K.until(...b.attacks); f.pose = 'attack'; yield .25; // 고랑 하나씩
      const gap = Math.floor(w.rng() * 5); f.pose = 'warn'; lane.forEach((x, i) => { if (i !== gap && i !== (gap + 2) % 5) row(x, 1.05); }); yield K.until(...b.attacks); f.pose = 'attack'; yield .3; // 부챗살: 빈 고랑을 찾는다
      if (b.turn > 1) { const a = K.drop(b, w, { atk: { kind: 'root_grab', w: .3, warnT: .75, dmg: f.atk - 1, onHit: () => { m.drag = .35; B.say(b, '뿌리가 발목을 감았다!', '', 1); } } }); yield () => a.done; const x = near(); row(x, .8); yield K.until(...b.attacks); m.drag = 1; }
    },
    onStrike(b, w, p, tool) { if (p.id === 'pot') return { block: true, text: '화분이 두껍다. 금 간 자리를 철사가 붙들고 있다.' }; if (p.id === 'root' && /shovel|electric_spear/.test(tool)) return { text: '뿌리 하나가 끊겼다.' }; return null; },
    onWork(b, w, p, v) { if (p.id === 'salt' && v === 'dig') p.loose = 9; return null; },
    repair: [{ kind: 'pull', dir: 'up', n: 6, text: '소금 덩이를 흔들어 떼어 낸다.' }, { kind: 'push', dir: 'down', sec: 1.1, text: '손가락으로 흙에 물길을 낸다.' }, { kind: 'hold', sec: 1.6, text: '물이 스미는 동안 잎을 받쳐 준다.' }],
  });
  K.valves = w => w.ents.filter(e => (e.kind === 'valve' || e.kind === 'root_valve') && !e.on);

  // 콘스트럽: 정면은 두껍고, 허리는 왼쪽으로만 돈다. 녀석이 도는 반대쪽으로 돌아 들어가면 등이 열린다
  const around = (dir, label, desc) => ({ id: 'go_' + dir, prop: 'step', label, desc, again: true, if: () => true, when: b => dir === 'right' && !b.mem.behind, *use(b, w) { b.me.pose = 'step'; w.sfx('step_stone'); b.mem.go = dir; B.say(b, '크게 돌아 들어간다.', '', 1.2); yield .8; b.me.pose = 'idle'; } });
  D('construp', {
    hp: 15,
    parts: [
      { id: 'axis', art: 'waist', name: '허리 회전축', vague: '허리 뒤에서 갈리는 소리', at: [.5, .58], fault: true, tight: 2, tools: ['turn', 'flat'], text: '한쪽으로만 닳았다. 왼쪽으로는 돌고 오른쪽으로는 못 돈다. 정면에서는 손이 닿지 않는다. 오른쪽으로 돌아가면 못 따라온다.', looseText: '낀 자갈이 하나 빠졌다. 조금만 더.', openText: '축 덮개가 열렸다! 자갈이 잔뜩 끼어 있다.' },
      { id: 'chest', art: 'chest', name: '가슴판', at: [.5, .38], hard: true, text: '공사장 철판 세 장을 겹쳤다. 여기를 두드려 봐야 손만 아프다.', fine: '두껍다. 그게 전부다.' },
      { id: 'arm', name: '해머 팔', at: [.2, .55], text: '내려찍기 전에 이를 가는 소리가 두 번 난다.', fine: '팔은 잘 든다. 너무 잘 든다.' },
      { id: 'sign', art: 'hose', name: '안전 표지', at: [.74, .3], text: '"무재해 0일." 숫자 칸만 닳도록 고쳐 썼다.', fine: '글씨가 반듯하다.' },
    ],
    intro(b, w) { w.sfx('grind'); w.kick(5); },
    place: [around('right', '오른쪽으로 돌기', '녀석의 오른편으로 크게 돈다.'), around('left', '왼쪽으로 돌기', '녀석의 왼편으로 크게 돈다.')],
    onMenu(b) { if (b.mem.go === 'right') { b.mem.behind = true; b.foe.back = true; B.say(b, '등 뒤다. 축이 보인다!', '', 1.8); } else if (b.mem.go === 'left') { b.mem.behind = false; b.foe.back = false; B.say(b, '같은 쪽으로 돌아 버렸다. 또 정면이다.', '', 1.8); } b.mem.go = null; },
    onStrike(b, w, p) { if (b.mem.behind) return p.id === 'axis' ? { dmg: (2 + RW.State.atk(w.G)) * 1.5 } : null; return p.hard || p.id === 'axis' ? { block: true, text: p.hard ? '세 장을 겹친 철판이다. 손목이 저리다.' : '정면에서는 가슴판에 막힌다.' } : null; },
    onWork(b, w, p) { return p.id === 'axis' && !b.mem.behind && b.foe.state !== 'exposed' ? '손이 닿지 않는다. 뒤로 돌아가야 한다.' : null; },
    *turn(b, w) {
      const m = b.mem, f = b.foe; const swing = function* (warn) { f.pose = 'warn'; w.sfx('grind'); let hang = 0; // 늘 오른쪽에서 왼쪽으로만 돈다. 중간에 한 번 걸렸다 풀린다
        const a = B.attack(b, w, { kind: 'boom', x: 1.35, w: .34, dd: .6, height: 'low', warnT: warn, liveT: 6, shakeBy: 3, move: (q, _, dt) => { if (hang === 0 && q.x < Math.max(-.4, b.me.x + .55)) { hang = .001; w.sfx('grind', { pitch: .6 }); } if (hang > 0 && hang < .45) { hang += dt; q.x += Math.sin(hang * 60) * .004; return; } q.x -= (hang ? 2.7 : 1.5) * dt; if (q.x < -1.4) q.done = true; } }); yield () => a.live; f.pose = 'spin'; yield () => a.done; f.pose = 'idle'; };
      const smash = function* (warn) { f.pose = 'raise'; w.sfx('grind', { vol: .6 }); const a = K.drop(b, w, { atk: { kind: 'slam', w: .6, warnT: warn, sfx: 'slam', shakeBy: 9, onLive: () => { f.pose = 'slam'; B.fx(b, w, 'dirt', { x: b.me.x, d: .15, n: 16 }); } } }); yield () => a.done; yield .15; };
      if (m.go === 'left') { yield* swing(.35); yield* smash(.65); return; } // 도는 쪽으로 따라가면 팔이 먼저 온다
      if (m.behind || m.go === 'right') { m.behind = false; f.back = false; w.sfx('grind'); f.pose = 'spin'; yield .5; yield* swing(.5); if (b.turn > 2) yield* smash(.7); return; } // 등을 되찾으려고 한 바퀴를 다 돈다
      yield* smash(.85); yield* swing(.6);
      if (b.turn % 2 === 0) { f.pose = 'warn'; w.sfx('rev'); yield* K.charge(b, w, { speed: 1.15, warn: .7, atk: { kind: 'push', w: .8, dd: .12, follow: (q, _, dt) => { q.x = U.approach(q.x, U.clamp(b.me.x, -.45, .45), dt); f.x = q.x; } } }); } // 통째로 밀고 온다
    },
    onExpose(b) { b.mem.behind = false; b.foe.back = true; }, onRecover(b) { b.foe.back = false; },
    repair: [{ kind: 'pull', dir: 'left', n: 6, text: '축에 낀 자갈을 왼쪽으로 빼낸다.' }, { kind: 'turn', dir: 'right', n: 10, text: '오른쪽으로 돌린다. 몇 년 만에 처음이다.' }, { kind: 'time', speed: 1.3, text: '구멍이 겹칠 때 고정 핀을 꽂는다.' }],
  });
})(globalThis);
