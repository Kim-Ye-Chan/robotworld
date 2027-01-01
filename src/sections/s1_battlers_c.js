// 1섹션 로봇의 전투 (땅속과 천장: 딕버, 스파너, 스파너 앤트비)
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, B = RW.Battle, K = RW.BattleKit, D = RW.Battlers.define;

  // 딕버: 땅속으로 다니며 돌을 흘린다. 날아오는 돌을 J로 되쳐 통의 구멍에 넣는다. 둥근 돌을 갖고 있으면 직접 끼울 수도 있다
  const fill = (b, w) => { const m = b.mem; m.fill = (m.fill || 0) + 1; w.sfx('clunk', { pitch: .8 + m.fill * .2 }); w.kick(4); B.fx(b, w, 'spark', { part: 'drum', n: 12 }); b.foe.shake = 1; if (m.fill >= 2) { m.fill = 0; B.expose(b, w, 'drum'); return true; } B.say(b, '돌 하나가 도로 들어갔다. "…사백?"', '', 1.6); return false; };
  D('dicker', {
    hiddenMeet: true,
    parts: [
      { id: 'drum', art: 'tank', name: '돌 담는 통', vague: '등에 진 통', at: [.62, .42], fault: true, tight: 5, tools: ['flat', 'hand', 'turn'], text: '옆구리에 주먹만 한 구멍. 돌이 줄줄 샌다. 이 구멍에 돌이 도로 박히면 막힐 텐데.', looseText: '구멍 둘레를 조금 오므렸다. 아직 샌다.', openText: '돌이 구멍에 꽉 끼었다! 세던 것을 멈추고 통을 돌아본다.' },
      { id: 'nose', art: 'drill', name: '드릴 코', at: [.3, .5], hard: true, text: '끝만 새것이다. 매일 갈아 끼운다.', fine: '날이 살아 있다. 맨손은 안 된다.' },
      { id: 'tally', art: 'vent', name: '번호 붙은 돌', at: [.5, .86], text: '삼백구십구, 사백하나. 사백이 없다.', fine: '번호가 작고 반듯하다.' },
    ],
    intro(b, w) { w.sfx('drill'); },
    items: { round_stone: { desc: '구멍에 끼워 본다.', use: function* (b, w) { RW.State.takeItem(w.G, 'round_stone'); b.me.pose = 'throw'; w.sfx('throw'); yield .4; b.me.pose = 'idle'; fill(b, w); yield 1; } } },
    onSwing(b, w) { // 돌이 코앞에 왔을 때 친다
      const s = b.attacks.filter(a => a.kind === 'stone' && a.live && !a.back && K.G.dist(a, b.me) < 72).sort((p, q) => K.G.dist(p, b.me) - K.G.dist(q, b.me))[0]; if (!s) return; s.back = true; s.dmg = -1; w.sfx('stone_kick'); w.stop(.06); B.fx(b, w, 'spark', { on: 'me', n: 6 });
      s.solid = false; s.move = (q, _, dt) => { K.to(q, b.foe, 340 * dt); if (K.G.dist(q, b.foe) < 6) { q.done = true; if (!b.foe.hidden) fill(b, w); } };
    },
    *turn(b, w) {
      const f = b.foe, stone = to => K.shot(b, w, { to, speed: 1.2, atk: { kind: 'stone', tx: to, w: .24, warnT: .45, dmg: f.atk - 1, sfx: 'throw' } });
      f.pose = 'warn'; w.sfx('drill'); yield .45; f.hidden = true; f.pose = 'under'; f.z = -1; const erupts = b.turn > 2 ? 2 : 1;
      for (let i = 0; i < erupts; i++) { // 흙더미가 발밑으로 온다
        w.sfx('drill', { vol: .5 }); const a = B.attack(b, w, { kind: 'mound', shape: 'circle', x: f.x, d: f.d, r: 27, warnT: 1.05, liveT: .16, sfx: 'erupt', shakeBy: 6, follow: (q, _, dt) => { K.to(q, b.me, 165 * dt); f.x = q.x; f.d = q.d; }, lock: .68, onLive: () => { f.hidden = false; f.z = 0; f.pose = 'attack'; B.fx(b, w, 'dirt', { x: f.x, d: f.d, n: 18 }); } }); yield () => a.done; yield .25; if (i < erupts - 1) { f.hidden = true; f.z = -1; f.pose = 'under'; } }
      yield* K.home(b, w); f.pose = 'leak'; // 솟구치면 통이 흔들려 돌이 샌다
      for (let i = 0; i < 2 + (b.turn > 1); i++) { stone(U.clamp(b.me.x + (i % 2 ? .3 : 0) * (w.rng() < .5 ? -1 : 1), -.9, .9)); yield .75; } yield K.until(...b.attacks);
    },
    repair: [{ kind: 'push', dir: 'right', sec: 1.1, text: '박힌 돌을 손바닥으로 밀어 넣는다.' }, { kind: 'time', speed: 1.5, text: '테두리를 두드려 오므린다. 하나.' }, { kind: 'time', speed: 1.5, text: '테두리를 두드려 오므린다. 둘.' }, { kind: 'hold', sec: 1.8, text: '다 셀 때까지 통을 받쳐 준다. "…사백십일, 사백십이."' }],
  });

  // 천장에서 그림자로 내려오는 대결(스파너들이 함께 쓴다). 진짜는 다리 하나가 짧아 그림자가 절뚝인다
  const rails = (b, w) => {
    const G = K.G, T = RW.TILE, center = G.px(b, b.me);
    let nearest = null, distance = Infinity;
    for (let y = Math.floor((b.arena.y - G.H * G.DMAX) / T); y <= Math.floor(b.arena.y / T); y++) {
      for (let x = Math.floor((b.arena.x - G.W / 2) / T); x <= Math.floor((b.arena.x + G.W / 2) / T); x++) {
        if (x < 0 || y < 0 || x >= w.map.w || y >= w.map.h || !/^rail/.test(w.map.over[y * w.map.w + x] || '')) continue;
        const target = { x: (x + .5) * T, y: (y + .5) * T };
        const at = G.at(b, target.x, target.y), d = U.dist(target, center);
        if (d < distance && !G.hits(b, w, at)) { nearest = at; distance = d; }
      }
    }
    return nearest;
  };
  const RAIL = { id: 'rail', prop: 'rail', if: (b, w) => !!rails(b, w), label: '선로 위에 서기', desc: '침목 사이가 발 하나 너비다. 여기로 떨어지게 하자.', again: true, *use(b, w) {
    b.mem.rail = rails(b, w);
    if (!b.mem.rail) return;
    b.me.pose = 'step'; w.sfx('step_stone'); yield .35;
    Object.assign(b.me, b.mem.rail, { vx: 0, vy: 0 });
    B.say(b, '선로를 밟고 섰다. 그림자가 멈추면 옆으로 비키자.', '', 2.5);
    yield .6; b.me.pose = 'idle';
  } };
  const fall = (b, w, o = {}) => B.attack(b, w, { kind: o.real ? 'drop_real' : 'drop_web', limp: !!o.real, real: !!o.real, x: o.pin?.x ?? o.x ?? b.me.x, ...(o.pin ? { d: o.pin.d } : {}), w: o.real ? .42 : .34, dd: .6, warnT: o.warn || .95, liveT: .13, dmg: o.real ? b.foe.atk : b.foe.atk - 2, sfx: 'drop', shakeBy: o.real ? 6 : 2, silent: !o.real, follow: (q, _, dt) => { const to = o.pin?.x ?? U.clamp(b.me.x + (o.dx || 0), -1, 1), v = o.real ? (Math.sin(q.t * 14) > -.2 ? 2 : .3) : 1.3; q.x = U.approach(q.x, to, v * dt); if (o.real) b.foe.x = q.x; }, onLive: o.onLive });
  const web = (b, w) => K.shot(b, w, { speed: 1.6, atk: { kind: 'web', w: .26, warnT: .55, dmg: 1, sfx: 'throw', onHit: () => { b.mem.drag = .4; b.mem.webT = 1.3; } } });
  const webTick = b => { const m = b.mem; if (m.webT > 0 && (m.webT -= RW.DT) <= 0) m.drag = 1; };

  D('spanner', {
    hiddenMeet: true,
    parts: [
      { id: 'leg', art: 'leg3', name: '왼쪽 셋째 다리', vague: '기우뚱한 쪽', at: [.2, .7], fault: true, tight: 5, tools: ['turn', 'hand'], text: '무릎 아래가 없다. 떨어질 때마다 그쪽으로 기운다. 선로 틈이 저 발에 딱 맞겠다.', looseText: '다리를 잡자 정중하게 뿌리쳤다. "실례지만…."', openText: '짧은 다리가 침목에 끼었다!' },
      { id: 'eye', art: 'eyes', name: '겹눈', at: [.52, .34], text: '여덟 개가 저마다 다른 문을 본다. 나갈 문을 고르는 눈이다.', fine: '눈은 전부 멀쩡하다. 여덟 번 확인했다.' },
      { id: 'spool', art: 'disc', name: '줄 주머니', at: [.7, .6], text: '빈 그물 뭉치를 잔뜩 매달아 두었다. 그림자가 여럿인 까닭이다.', fine: '줄은 질기고 깨끗하다.' },
    ],
    intro(b, w) { b.foe.z = .62; w.sfx('skitter'); }, onMenu(b) { b.foe.z = 0; },
    place: [RAIL, { id: 'lamp', re: /^lantern/, r: 320, label: '등불 돌려 비추기', desc: '빈 그물에는 다리가 없다. 다음 차례에 가짜 그림자가 옅어진다.', *use(b, w) { b.mem.lamp = true; b.me.pose = 'step'; w.sfx('lever'); yield .7; b.me.pose = 'idle'; } }],
    onMove: webTick, onEnemyEnd(b) { Object.assign(b.mem, { rail: false, lamp: false, drag: 1, webT: 0 }); },
    *turn(b, w) {
      const f = b.foe, m = b.mem, n = Math.min(4, 2 + b.turn), real = 1 + Math.floor(w.rng() * (n - 1)); f.pose = 'climb'; w.sfx('skitter'); let t = 0; yield dt => { t += dt; f.z = t * 3; return t > .45; }; f.hidden = true;
      for (let i = 0; i < n; i++) { const isReal = i === real, side = (i % 2 ? 1 : -1) * (w.rng() < .5 ? 0 : .28); fall(b, w, isReal ? { real: true, pin: m.rail, warn: 1.05, onLive: () => { f.hidden = false; f.z = 0; f.d = m.rail?.d ?? .35; f.pose = 'land'; } } : { x: U.clamp(b.me.x + side * 2, -1, 1), dx: side, warn: m.lamp ? 1.15 : .95 }); if (m.lamp && !isReal) b.attacks[b.attacks.length - 1].faint = true; yield .62; if (isReal) { const a = b.attacks.find(q => q.real); yield () => !a || a.done; if (m.rail && a && !a.hurt) { w.sfx('clunk'); B.expose(b, w, 'leg'); yield .1; return; } f.d = 1; f.pose = 'warn'; } }
      yield K.until(...b.attacks); f.hidden = false; f.z = 0; f.d = 1; f.pose = 'warn'; web(b, w); yield .5; if (b.turn > 1) { web(b, w); yield .3; } yield K.until(...b.attacks);
      if (b.turn > 2) { w.sfx('skitter'); yield* K.sweep(b, w, { body: true, warn: .5, speed: 1.9, atk: { kind: 'scuttle', w: .4 } }); }
    },
    repair: [{ kind: 'hold', sec: 1.2, text: '다리를 붙잡는다. 간지럼을 탄다.' }, { kind: 'pull', dir: 'up', n: 6, text: '침목 틈에서 곧게 뽑아 올린다.' }, { kind: 'turn', dir: 'right', n: 8, text: '덧댄 부목의 나사를 조인다.' }],
  });

  // 스파너 앤트비: 친척 셋이 줄지어 온다. 하나를 선로에 끼울 때마다 다리를 이어 준다. 셋을 다 돌보면 끝나는 대결
  const kin = (n, name, at, text) => ({ id: 'leg' + n, name, vague: '줄의 ' + ['맨 앞', '가운데', '맨 뒤'][n], at, fault: true, tight: 5, tools: ['turn', 'hand'], text, looseText: '줄 전체가 움찔하며 한 발 물러섰다.', openText: `${name}가 침목에 끼었다! 뒤의 등이 켜졌다.` });
  D('spanner_antbee', {
    noSkillOpen: true,
    hiddenMeet: true,
    hp: 26, music: 'battle', noCover: true,
    parts: [kin(0, '앞장선 다리', [.24, .74], '닳은 발끝에 문고리 자국이 있다. 여러 집을 다녀왔다.'), kin(1, '가운데 다리', [.5, .78], '스파너와 같은 자리가 짧다. 집안 내력인가 보다.'), kin(2, '꼬마의 다리', [.76, .74], '부러진 게 아니라 아직 덜 자랐다. 받침만 대 주면 된다.')],
    init(b) { b.foe.atk = 6; }, intro(b, w) { w.sfx('skitter'); w.kick(5); }, place: [RAIL], onMove: webTick, onEnemyEnd(b) { Object.assign(b.mem, { rail: false, drag: 1, webT: 0 }); },
    *turn(b, w) {
      const f = b.foe, m = b.mem, lead = b.parts.find(p => !p.gone), lit = 3 - b.parts.filter(p => !p.gone).length; f.pose = 'climb'; w.sfx('skitter'); let t = 0; yield dt => { t += dt; f.z = t * 3; return t > .5; }; f.hidden = true;
      const xs = [0, .5, -.5], list = b.parts.filter(p => !p.gone).map((p, i) => { const a = fall(b, w, { real: p === lead, dx: xs[i], x: U.clamp(b.me.x + xs[i], -1, 1), warn: 1 + i * .5 - lit * .06, onLive: p === lead ? () => { f.hidden = false; f.z = 0; f.d = .35; f.pose = 'land'; } : null }); return a; });
      yield () => list[0].done; if (m.rail && !list[0].hurt && lead) { w.sfx('clunk'); B.expose(b, w, lead.id); return; } yield K.until(...b.attacks); f.d = 1; f.pose = 'warn'; for (let i = 0; i <= lit; i++) { web(b, w); yield .55; } yield K.until(...b.attacks); if (b.turn % 2 === 0) yield* K.sweep(b, w, { body: true, warn: .5, speed: 1.8 + lit * .2, atk: { kind: 'conga', w: .62 } });
    },
    onRepaired(b, w) { const p = B.part(b, b.repair.part); p.gone = true; p.open = false; if (b.parts.every(q => q.gone)) return false; w.sfx('repair_done'); b.repair = null; b.foe.state = 'normal'; b.openTurns = 0; B.say(b, `등 ${3 - b.parts.filter(q => !q.gone).length}개가 켜졌다. 다음이 앞으로 나온다.`, '', 2); B.enemy(b, w); return true; },
    repair: [{ kind: 'pull', dir: 'up', n: 5, text: '끼인 발을 곧게 뽑는다.' }, { kind: 'turn', dir: 'right', n: 6, text: '부목을 대고 조인다.' }],
  });
})(globalThis);
