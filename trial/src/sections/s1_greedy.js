// 흙 그리디: 원작 2화의 전개를 전투 단계로 옮긴다.
// 1 내려찍어 박힌 주먹을 부순다 → 2 제 팔을 집어 던진다. 흩어진 조각 셋을 모은다 → 3 그 자리에서 석궁을 만들어 머리의 캡슐을 맞힌다
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, S = RW.State, R = RW.Robots, X = RW.Scripts, B = RW.Battle, K = RW.BattleKit;
  const PIECES = ['용수철', '질긴 줄', '받침쇠'], ARM = 10, HEAD = 4;

  X.greedy_enter = function* (w) {
    if (w.flag('greedy_earth_done')) return; const e = w.robots('greedy_earth')[0], p = w.player; w.sfx('boss_rumble'); w.kick(6); yield* w.walk(p, 8 * 32, 11 * 32, 110, 3); p.dir = 3; e.mem.rise = w.time; w.look(e.x, e.y - 82, .95); w.kick(9); w.fx('dirt', e.x, e.y, { n: 40 }); yield 1.2;
    w.temp.dialogueBottom = true; yield { say: 'greedy_intro' }; w.temp.dialogueBottom = false; yield* fight(w, e);
  };
  // 져도 다다른 단계부터 다시 한다. 부순 팔은 도로 붙지 않는다
  X.greedy_retry = function* (w) { const e = w.robots('greedy_earth')[0]; if (!e) return; w.G.flags.ev_greedy_lost = (w.G.flags.ev_greedy_lost || 0) + 1; yield { say: 'greedy_lose' }; w.player.x = 6 * 32; w.player.y = 11 * 32; yield* fight(w, e); };
  function* fight(w, e) { if (w.flag('repaired_prat') && !w.flag('ev_greedy_candy')) { w.set('ev_greedy_candy'); w.give('bio_candy', 2); } w.look(e.x, e.y + 30, 1.2); yield .2; yield { battle: e }; if (w.lastBattle && w.lastBattle.id === 'greedy_earth' && w.lastBattle.kind === 'broken' && !e.done) yield* ending(w, e); }

  R.define('greedy_earth', { shape: { rad: 34, hw: 40, hh: 16, mass: 999 }, ghost: true, init(e) { e.mem = { stage: 0 }; e.rowAnim = 'idle'; e.useMana = 0; }, onHit(e, w) { w.sfx('clang'); return { block: true }; }, update(e) { e.dir = 0; } });

  const piece = (b, w) => { const m = b.mem, name = PIECES[m.pieces++]; w.sfx('pickup'); B.say(b, `${name}${name === '받침쇠' ? '를' : '을'} 주웠다. 조각 ${m.pieces}/3`, '', 1.5); b.foe.hp = HEAD + 6 - m.pieces * 2; };
  const enter = (b, w, n) => { const m = b.mem, f = b.foe; m.stage = n; m.since = b.turn; b.def.look(b); if (n > (w.G.flags.ev_greedy_stage || 1)) w.G.flags.ev_greedy_stage = n; f.oneArm = n > 1; f.ent.rowAnim = n > 1 ? 'one_idle' : 'idle'; };
  RW.Battlers.define('greedy_earth', {
    story: true, hp: ARM + 6 + HEAD, music: 'greedy_earth', introT: 1.3,
    parts: [
      { id: 'fist', art: 'arm_r', look: 'arm_r', name: '박힌 주먹', vague: '돌 주먹', at: [.24, .72], text: '쇠를 움켜쥐고 있다. 놓으면 빠질 텐데 한 손가락도 펴지 않는다. 내리찍어 박혔을 때가 아니면 닿지 않는다.', fine: '흙에는 조일 데가 없다.' },
      { id: 'body', art: 'chest', look: 'chest', name: '흙 몸통', at: [.5, .55], hard: true, text: '치면 패이고, 패이면 발밑의 흙으로 메운다. 끝이 없겠다.', fine: '흙에는 조일 데가 없다.' },
      { id: 'head', art: 'head', name: '머리 속 캡슐', vague: '머리의 불빛', at: [.5, .14], text: '바위 틈으로 노란 불이 샌다. 이 산더미에서 흙이 아닌 것은 저것 하나다. 손으로는 닿지 않는다.', fine: '너무 높다.' },
    ],
    init(b, w) { const m = b.mem; Object.assign(m, { arm: ARM, pieces: 0, head: HEAD, loot: [] }); b.loot = m.loot; b.foe.atk = Math.max(4, 6 - (w.G.flags.ev_greedy_lost || 0)); // 질 때마다 주먹이 조금 가벼워진다
      enter(b, w, w.G.flags.ev_greedy_stage || 1); if (m.stage === 3) { m.pieces = 3; if (!S.count(w.G, 'crossbow')) S.addItem(w.G, 'crossbow'); } b.foe.ent.mem.stage = m.stage; if (m.stage > 1) B.part(b, 'fist').gone = true; b.foe.hp = [0, ARM + 6 + HEAD, HEAD + 6, HEAD][m.stage]; w.sfx('boss_rumble'); },
    look(b) { b.music = b.mem.stage === 3 ? 'greedy_final' : 'greedy_earth'; },
    place: [], // 조각은 단계가 바뀔 때 놓인다
    onMenu(b, w) { const m = b.mem, f = b.foe; f.pose = m.stuck ? 'stuck' : m.open ? 'open' : 'idle'; b.place = b.place.filter(p => p.id !== 'piece'); if (m.stage === 2) b.place.unshift({ id: 'piece', prop: 'boss_part', label: PIECES[m.pieces] + ' 줍기', desc: '석궁을… 아니, 뭔가를 만들 수 있을 것 같다.', used: false, again: true, *use() { b.me.pose = 'step'; yield .5; piece(b, w); yield .8; b.me.pose = 'idle'; if (m.pieces >= 3) yield* craft(b, w); } }); B.open(b, w, ['root']); if (m.stuck && !b.line) B.say(b, '주먹이 박혀 있다!', '', 1.6); if (m.open && !b.line) B.say(b, '머리가 열려 있다. 불빛이 보인다!', '', 1.8); },
    tools(b, w) { return S.count(w.G, 'crossbow') && b.mem.stage === 3 ? [{ id: 'crossbow:hit', label: '급조 석궁 · 쏘기', icon: 'crossbow', desc: '숨을 들이쉬고, 하나, 둘. 떨리지 않는 틈에 쏜다.' }] : []; },
    reach: (b, p, tool) => tool !== 'crossbow' || p.id === 'head',
    *strike(b, w, p, a, power, q) {
      const m = b.mem, f = b.foe; if (a.tool === 'crossbow') { yield* shoot(b, w, q); return; }
      if (a.verb === 'work') { const l = B.lines(w, 'greedy_earth', m.felt ? 'fixed' : 'repair')[0]; m.felt = true; if (l && !m.stuck) { B.say(b, l.text, l.who || ''); yield 'ok'; return; } }
      if (p.id === 'head') { B.say(b, '팔을 뻗어도 허리에도 못 미친다.'); yield 'ok'; return; }
      if (p.id === 'fist' && m.stuck) {
        const dig = a.verb === 'work' && a.tool === 'shovel', was = w.G.weapon; if ((RW.ITEMS[a.tool] || {}).kind === 'weapon') w.G.weapon = a.tool; const hits = (RW.ITEMS[a.tool] || {}).hits > 1 ? 1.25 : 1, d = Math.max(1, Math.round((2 + S.atk(w.G)) * power * hits * (b.opening ? 1.5 : 1) * (dig ? 1.4 : a.verb === 'work' ? .7 : 1))); w.G.weapon = was; b.opening = false;
        m.arm -= d; f.hp = Math.max(6 + HEAD, f.hp - d); f.flash = .14; f.shake = 1; w.sfx('hit'); w.stop(.09); w.kick(5); B.pop(b, w, d, 'foe', '#ffe9a8'); B.fx(b, w, 'dirt', { part: 'fist', n: 12 }); yield .5;
        if (m.arm <= 0) yield* armBroken(b, w); else if (m.bind) { m.bind = false; b.after = 'menu'; B.say(b, '줄이 아직 버틴다. 한 번 더!', '스파너', 1.4); } return;
      }
      w.sfx('hit_soft'); B.fx(b, w, 'dirt', { part: p.id, n: 10 }); B.say(b, p.id === 'body' ? '한 움큼 패였다가, 발밑의 흙이 올라와 메워졌다.' : '주먹은 저 위에 있다. 내려찍을 때를 기다리자.'); yield 'ok';
    },
    *turn(b, w) {
      const m = b.mem, f = b.foe, dmg = f.atk; m.open = false;
      const fist = function* (warn, wd) { f.pose = 'raise'; w.sfx('boss_rumble'); const a = K.drop(b, w, { atk: { kind: 'fist', w: wd || .6, warnT: warn, sfx: 'boss_slam', shakeBy: 10, dmg, onLive: q => { f.pose = 'slam'; m.fx = q.x; B.fx(b, w, 'dirt', { x: q.x, d: .15, n: 24 }); } } }); yield () => a.done; K.wave(b, w, { speed: 1.35, atk: { kind: 'quake', x: 0, warnT: .22, dmg: dmg - 2, silent: true } }); yield K.until(...b.attacks); };
      const spikes = function* (n) { f.pose = 'quake'; w.sfx('boss_rumble'); for (let i = 0; i < n; i++) { K.drop(b, w, { atk: { kind: 'spike', w: .32, warnT: .68, sfx: 'erupt', shakeBy: 3, dmg: dmg - 1 } }); yield .46; } yield K.until(...b.attacks); };
      if (m.stage === 1) {
        if (m.stuck) { m.stuck = false; m.supportReleased = true; m.bind = false; f.pose = 'raise'; w.sfx('rubble'); w.kick(5); yield .5; } if (b.turn % 3 === 0) yield* spikes(3); else if (b.turn > 1) yield* fist(.95, .56); yield .2; yield* fist(1.1);
        m.stuck = true; f.pose = 'stuck'; w.sfx('clunk'); yield .4; if (!w.flag('ev_greedy_arm')) { w.set('ev_greedy_arm'); yield* B.talk(w, 'greedy_arm'); if (w.flag('repaired_spanner')) { m.supportAt = w.time; w.sfx('throw'); yield .45; m.bind = true; yield* B.talk(w, 'greedy_bind'); m.supportLeaving = w.time; } } else if (!m.spoke) { m.spoke = true; const l = B.lines(w, 'greedy_earth', 'exposed')[0]; if (l) B.say(b, l.text, l.who, 2.2); } return;
      }
      if (m.stage === 2) { // 남은 팔로 부서진 팔을 던진다. 부서진 자리에 조각이 구른다. 피하다가 밟으면 줍는다
        for (let i = 0; i < 3; i++) { f.pose = 'throw'; w.sfx('boss_throw'); const x = U.clamp(b.me.x + (i === 1 ? (b.me.x > 0 ? -.35 : .35) : 0), -.85, .85); const a = K.drop(b, w, { fixed: true, atk: { kind: 'arm_throw', x, w: .46, warnT: .9 - Math.min(.15, b.turn * .03), sfx: 'boss_slam', shakeBy: 7, dmg, onEnd: q => { if (m.stage === 2 && m.pieces + m.loot.length < 3) m.loot.push({ x: U.clamp(q.x, -.8, .8), d: .15, name: PIECES[m.pieces + m.loot.length] }); } } }); yield .7; void a; } yield K.until(...b.attacks); f.pose = 'idle'; let t = 0; yield dt => { t += dt; return t > 1 || !m.loot.length; }; return;
      }
      if (b.turn % 3 === 0) yield* spikes(4); else yield* fist(.9, .5);
      // 흙을 끌어당기며 머리가 열린다. 끌려가면 터질 때 다친다
      f.pose = 'pull'; w.sfx('boss_pull'); let t = 0, tick = 0; yield dt => { t += dt; tick += dt; b.me.x += (0 - Math.sign(b.me.x || 1)) * Math.min(Math.abs(b.me.x), (b.me.guard ? .25 : .75) * dt); b.me.d = Math.min(.35, b.me.d + (b.me.guard ? .02 : .07) * dt); if (tick > .12) { tick = 0; B.fx(b, w, 'suck', { x: w.rng() * 2 - 1, d: w.rng() * .5 }); w.sfx('boss_pull', { vol: .4 }); } return t > 1.7; };
      const a = B.attack(b, w, { kind: 'burst', x: 0, w: .72, dd: .8, warnT: .75, liveT: .16, sfx: 'boss_slam', shakeBy: 9, dmg }); yield () => a.done; m.open = true; f.pose = 'open'; yield .3;
    },
    onMove(b, w) { const m = b.mem; if (m.stage !== 2) return; for (const q of [...m.loot]) if (Math.abs(q.x - b.me.x) < .14 && b.me.z <= 0) { m.loot.splice(m.loot.indexOf(q), 1); piece(b, w); } },
    // 욕심껏 무거워져서 오래 끌면 제 무게에 무너진다. 한 단계에서 세 차례가 넘으면 시작한다
    weary(b, w) {
      const m = b.mem, f = b.foe, n = b.turn - m.since - 3; if (n <= 0 || f.hp <= 0) return; f.tired = true; w.sfx('rubble'); B.fx(b, w, 'dirt', { on: 'foe', n: 18 });
      if (m.stage === 1) { m.arm -= 3; f.hp = Math.max(6 + HEAD, f.hp - 3); f.shake = 1; B.say(b, '주먹에 금이 갔다. 흙이 줄줄 흘러내린다.', '', 1.8); if (m.arm <= 0) { m.stuck = true; B.act(b, w, armBroken(b, w), 'menu'); } }
      else if (m.stage === 2 && m.pieces < 3) { piece(b, w); B.say(b, `던진 팔에서 조각이 발치까지 굴러 왔다. 조각 ${m.pieces}/3`, '', 1.8); }
      else if (m.stage === 3) { m.open = true; if (n > 1) { m.head--; f.hp = Math.max(0, m.head); f.shake = 1; B.say(b, '머리 바위가 저 혼자 떨어져 나간다. 닫을 흙이 모자라다.', '', 1.8); } }
    },
    onEnemyEnd(b, w) { const m = b.mem; m.loot.length = 0; b.def.weary(b, w); if (b.phase !== 'enemy') return; if (m.stage === 2 && m.pieces >= 3) { B.act(b, w, craft(b, w), 'menu'); } },
    onBreak(b, w) { b.foe.state = 'broken'; b.foe.pose = 'fall'; b.menu = b.aim = b.line = null; b.attacks = []; b.gen = null; w.sfx('boss_hurt'); w.sfx('robot_break'); w.kick(12); B.to(b, 'break'); return true; }, breakT: 1.8,
    onClose(b, w) { b.foe.ent.fallAt = w.time; b.foe.ent.rowAnim = 'fall'; return true; },
    repair: [],
  });

  function* armBroken(b, w) {
    const m = b.mem, f = b.foe; m.stuck = false; m.bind = false; B.part(b, 'fist').gone = true; f.hp = 6 + HEAD; f.pose = 'hurt'; w.kick(12); w.stop(.16); w.sfx('robot_break'); B.fx(b, w, 'rockhit', { part: 'fist', n: 40 }); yield .7; enter(b, w, 2); f.pose = 'rip'; yield* B.talk(w, 'greedy_throw'); f.pose = 'throw'; m.firstThrow = { t: w.time, x: b.me.x, d: b.me.d }; w.sfx('boss_throw'); yield .5; m.firstThrow = null;
    w.kick(9); w.stop(.1); if (b.acid) { b.acid.pose = 'shield'; b.acid.poseT = 1; w.sfx('shield'); B.fx(b, w, 'parry', { on: 'me' }); yield .9; b.acid.pose = 'down'; b.acid.poseT = 0; b.acid.ready = false; b.acid.cd = 99; b.acid.hurt = true; piece(b, w); } else { w.sfx('boss_slam'); b.me.pose = 'hit'; yield .4; b.me.pose = 'idle'; }
    f.pose = 'idle'; B.say(b, '팔이 부서진 자리에 뭔가 굴러다닌다. 조각이 셋이면 무언가 만들 수 있겠다.'); yield 'ok'; b.line = null;
  }
  function* craft(b, w) {
    const m = b.mem; if (m.stage === 3) return; enter(b, w, 3); b.foe.hp = HEAD; yield .3; yield* B.talk(w, 'greedy_crossbow'); b.me.pose = 'craft'; for (let i = 0; i < 6; i++) { w.sfx('craft'); B.fx(b, w, 'spark', { on: 'me', n: 5 }); yield .2; } b.me.pose = 'idle'; if (!S.count(w.G, 'crossbow')) w.give('crossbow'); w.G.tool = 'crossbow'; B.know(b, w, B.part(b, 'head')); B.say(b, '석궁이 생겼다. 머리가 열렸을 때, 공구에서 석궁을 골라 쏘자.'); yield 'ok'; b.line = null;
  }
  function* shoot(b, w, q) {
    const m = b.mem, f = b.foe; b.me.pose = 'aim'; yield .2; w.sfx('crossbow_shot'); B.fx(b, w, 'arrow', { part: 'head' }); yield .22;
    if (!m.open) { w.sfx('clang'); B.fx(b, w, 'spark', { part: 'head', n: 6 }); B.say(b, '바위가 닫혀 있다. 흙을 끌어당길 때 머리가 열린다.'); yield 'ok'; return; }
    if (q < 1 && !f.tired) { w.sfx('rubble', { vol: .5 }); if (!w.flag('ev_miss')) { w.set('ev_miss'); yield* B.talk(w, 'greedy_miss'); } else { B.say(b, '살이 바위 턱을 스쳤다.', '', 1.2); yield .7; } b.me.pose = 'idle'; return; }
    m.head -= Math.max(1, q); f.hp = Math.max(0, m.head); f.flash = .2; f.shake = 1; w.sfx('crossbow_hit'); w.sfx('boss_hurt'); w.kick(10); w.stop(.16); B.pose(b, 'hurt', .8); B.fx(b, w, 'parry', { part: 'head' }); B.pop(b, w, q > 1 ? '정통!' : '맞았다', 'foe', '#ffe9a8'); yield .8; if (f.hp > 0) { B.say(b, '그리디가 머리를 감싸 쥐었다.', '', 1.4); yield .6; } b.me.pose = 'idle';
  }
  function* ending(w, e) {
    e.rowAnim = 'fall'; e.aggro = false; e.fallAt = w.time; for (let i = 0; i < 7; i++) { w.kick(8); w.sfx('rubble'); w.fx('dirt', e.x + (w.rng() - .5) * 110, e.y - w.rng() * 90, { n: 16 }); yield .2; } w.look(e.x, e.y - 30, 1.35); const c = w.add({ kind: 'capsule', x: e.x - 10, y: e.y - 4, z: 40 }); w.sfx('capsule'); yield .8; yield { say: 'greedy_end' };
    w.set('greedy_earth_done'); w.set('ev_greedy_stage', false); w.set('ev_greedy_lost', false); c.fly = true; for (let i = 0; i < 2; i++) { yield .5; w.sfx('bonk'); w.kick(3); } yield .7; c.gone = true; w.camTo = null;
    if (w.acid) { const A = w.acid, p = w.player; A.form = 'hurt'; A.sceneTilt = -.85; A.x = p.x + 30; A.y = p.y - 6; yield* w.walk(p, A.x - 26, A.y + 6, 110, 4); p.dir = 3; w.look(A.x, A.y - 16, 1.6);
      A.sceneBolt = 0; yield { say: 'greedy_acid_bolt' };
      p.sceneRepair = true;
      for (let i = 0; i < 5; i++) {
        A.sceneBolt = (i + 1) / 5; w.sfx('repair_tick', { pitch: .8 + i * .15 }); w.fx('spark', A.x + 8, A.y - 11, { n: 4 }); yield .25;
      }
      p.sceneRepair = false; delete A.sceneBolt; w.sfx('repair_done'); A.form = 'walk'; A.sceneTilt = 0; A.trail = []; yield { say: 'greedy_after_acid' }; } else yield { say: 'greedy_after_alone' };
    w.sfx('skitter'); yield { say: 'antbee_hint' };
    w.drop('bit', e.x, e.y + 20, (RW.ROBOTS.greedy_earth || {}).bits || 60); w.drop('arm_spring', e.x + 20, e.y + 24); for (const q of w.ents) if (q.kind === 'barrier') { w.fx('dirt', q.x, q.y - 30, { n: 30 }); q.gone = true; w.unblock(q); } w.sfx('rubble'); w.kick(8); e.done = true; w.emit({ music: 'tunnel_rest' });
  }
  RW.Things.define('capsule', { update() {} });

  // 급조 석궁: 이후 섹션에서도 필드에서 L로 쏜다. 아직 싸우지 않은 로봇을 맞히면 선제로 전투가 열린다
  RW.Tools.define('crossbow', { use(w, p) { if (p.toolCd > 0) return false; p.toolCd = .85; w.sfx('crossbow_shot'); const F = w.G.flags, safe = !!w.find('s5_target'); /* 이걸로 풀어야 하는 방에서는 벨트가 끊어지지 않는다 */ if (!safe) F.crossbow_left = (F.crossbow_left === undefined ? 5 : F.crossbow_left) - 1; if (safe) ; else if (F.crossbow_left <= 0) { S.takeItem(w.G, 'crossbow'); delete F.crossbow_left; w.sfx('clunk'); w.toast('고무 벨트가 끊어졌다. 급조한 석궁은 여기까지다.', 'crossbow'); } else if (F.crossbow_left <= 2) w.toast(`석궁이 삐걱거린다. (${F.crossbow_left}발)`, 'crossbow'); p.shootT = w.time; let a = p.aim, bd = .5; for (const e of w.robots()) if (!e.hidden && !e.repaired && !e.broken && U.dist(e, p) < 330) { const b = U.ang(p, e), d = Math.abs(U.adiff(p.aim, b)); if (d < bd) { bd = d; a = b; } } w.add({ kind: 'arrow', x: p.x, y: p.y, ang: a, life: 1.1 }); return true; } });
  RW.Things.define('arrow', { init(e) { e.z = 20; }, update(e, w, dt) {
    const v = 460 * dt; e.life -= dt; e.x += Math.cos(e.ang) * v; e.y += Math.sin(e.ang) * v; if (e.life <= 0) { e.gone = true; return; }
    if (w.kindAt(e.x, e.y) === 1) { e.gone = true; w.fx('spark', e.x, e.y - 18, { n: 4 }); return; } for (const q of w.robots()) if (!q.hidden && !q.repaired && !q.broken && U.dist(q, e) < (q.rad || 14) + 8) { e.gone = true; w.strike(q, S.atk(w.G) + 1, e.ang, { arrow: true }); return; }
  } });
  RW.greedyHallStart = () => {}; // 맵이 부르는 준비 훅. 전투로 옮긴 뒤로는 할 일이 없다
})(globalThis);
