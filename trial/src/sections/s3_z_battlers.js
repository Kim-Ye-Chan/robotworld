// 3섹션의 전투: 셋 세는 병사, 소각 로봇, 제네르, 제네르 거인기, 불 그리디. 탐조등은 싸우지 않는 장치로 남는다
(function (g) {
  'use strict';
  const RW = g.RW, B = RW.Battle, K = RW.BattleKit, { P, T, tell, G } = K, D = K.define;
  // 병사: 하나, 둘, 셋에 쏜다. 셋에 맞춰 막거나 단단한 것 뒤로 들어가면 총이 걸린다
  D('sentry', { hp: 26,
    parts: [P('trigger', '방아쇠 손', [.25, .55], '셋을 세기 전에는 쏘지 못한다. 셋에 맞춰 막거나, 총알이 다른 것에 튀게 하면 걸린다.', { vague: '총을 쥔 손', fault: true, looseText: ['걸쇠가 뻑뻑하다.', '걸쇠가 반쯤 풀렸다.', '한 번만 더 밀면 열리겠다.'], openText: '총이 걸렸다! 방아쇠 손이 그대로 굳었다.' }), P('ear', '명령 수신기', [.5, .15], '마지막 명령이 되풀이되고 있다. "대기. 대기. 대기."'), P('boot', '군화', [.5, .92], '같은 자리만 디뎌서 바닥이 파였다.')],
    onParry(b, w) { tell(b, w, 'trigger', 2); },
    *turn(b, w) { for (let r = 0; r < 1 + (b.turn > 1); r++) { const s = ['하나.', '둘.', '셋.']; for (let i = 0; i < 3; i++) { B.say(b, s[i], b.foe.name, .5); w.sfx('ui_move', { pitch: .8 + i * .2 }); b.foe.pose = 'warn'; yield .42; } const L = yield* T.shots(b, w, 3, { fan: .16, speed: 3, atk: { kind: 'sentry_round', warnT: .28, sfx: 'crossbow_shot',
      onLive(a, fight, world) { B.pose(fight, 'attack', .18); B.fx(fight, world, 'spark', { x: a.x, d: a.d, z: 30, n: 3 }); },
      onCrash(a, fight, world, cover) {
        const normal = G.ang(cover, a), deflected = 2 * normal - a.aim + Math.PI;
        const rebound = { x: a.x, d: a.d }; G.step(rebound, deflected, 28);
        world.sfx('clang', { pitch: 1.6, vol: .44 });
        B.fx(fight, world, 'ricochet', { x: a.x, d: a.d, z: 20, rebound });
      } } }); if (L.some(a => a.crash) && tell(b, w, 'trigger', 1)) return; } if (b.turn > 2) yield* T.charge(b, w, { speed: 2 }); },
    repair: [{ kind: 'pull', dir: 'left', n: 5, text: '굳은 손가락을 하나씩 편다.' }, { kind: 'time', speed: 1.2, text: '셋에 맞춰 걸쇠를 푼다.' }, { kind: 'turn', dir: 'left', n: 6, needsInput: true, text: '되풀이되던 명령을 끈다.' }] });
  // 소각 로봇: 불을 뿜는 동안 등 뒤로 돌아가 밸브를 친다
  D('burner', { hp: 30, spin: 1.1,
    parts: [P('valve', '연료 밸브', [.5, .4], '등에 있다. 불을 뿜을 때 벌어진다. 뿜는 동안 뒤로 돌아가 치면(J) 닫을 수 있다.', { vague: '등 쪽', sides: ['back'], fault: true, openText: '밸브가 덜컥 열렸다. 불이 꺼졌다!' }), P('mouth', '불구멍', [.5, .55], '태울 것과 안 태울 것을 가리지 않는다.'), P('list', '소각 목록', [.7, .7], '마지막 줄이 "장난감"이다. 줄이 그어져 있다.')],
    place: [{ id: 'junk', prop: 'crate', label: '빈 상자 던지기', desc: '거기에 정신이 팔린다. 뒤가 빈다.', *use(b, w) { b.me.pose = 'throw'; w.sfx('throw'); yield .5; b.side = 'back'; B.settle(b, w); b.foe.dizzy = 2.6; B.say(b, '상자 떨어진 쪽으로 돌아섰다. 등이 보인다.', '', 1.4); yield .8; b.me.pose = 'idle'; } }],
    onSwing(b, w) { if (b.side === 'back' && G.dist(b.me, b.foe) < 88 && b.mem.fire) { w.sfx('clang'); tell(b, w, 'valve', 2); } },
    *turn(b, w) { for (let i = 0; i < 2; i++) { b.mem.fire = true; w.sfx('fire'); for (let j = 0; j < 2; j++) { yield* T.cone(b, w, { ang: b.foe.face, arc: 1, r: 130, warn: j ? .4 : .75, atk: { kind: 'flame', liveT: .3 } }); } b.mem.fire = false; yield .3; } K.stain(b, w, b.me, { sec: 2.5, atk: { kind: 'burn', dmg: 4 } }); if (b.turn > 1) yield* T.charge(b, w, { speed: 1.6 }); yield K.until(...b.attacks); },
    repair: [{ kind: 'turn', dir: 'right', n: 9, art: 'burner_cloth', text: '뜨거운 밸브를 천으로 감싸 잠근다.' }, { kind: 'hold', sec: 1.3, art: 'burner_steam', text: '김이 빠질 때까지 누르고 있는다.' }] });
  // 제네르: 쏘기 전에 얼굴 옆이 벌어진다. 열이 찼을 때 받아치면 식히느라 멈춘다
  const jen = { onParry(b, w) { tell(b, w, 'vent', 2); } };
  D('jener', Object.assign({ hp: 44, story: true, music: 'battle',
    parts: [P('vent', '얼굴 옆 방열구', [.61, .39], '쏘기 직전에만 벌어진다. 바로 그때 막으면 열이 갇혀 멈출 것이다.', { fault: true, tight: 7, openText: '열이 갇혔다! 방열구가 닫히지 않는다.' }), P('eye', '가려내는 눈', [.46, .36], '무엇을 봐도 붉은 테두리가 뜬다. 나무에도, 갈매기에도.'), P('coat', '군복 단추', [.5, .55], '하나만 색이 다르다. 누가 달아 준 단추다.')],
    *turn(b, w) { yield* T.shots(b, w, 3, { gap: .32, speed: 2.6, atk: { warnT: .4, sfx: 'laser' } }); yield* T.line(b, w, { wide: 24, warn: .8, atk: { kind: 'laser', sfx: 'laser' } }); yield* T.charge(b, w, { speed: 2.2, warn: .55 }); if (b.turn > 1) yield* T.drops(b, w, 3, { gap: .35, atk: { kind: 'mortar', sfx: 'explosion', shakeBy: 5 } }); if (b.turn > 2) yield* T.shots(b, w, 5, { fan: .3, speed: 2.2 }); },
    repair: [{ kind: 'hold', sec: 1.3, text: '달아오른 얼굴에 젖은 천을 댄다.', start(b) {
      if (b.mem.jenerTrust) return;
      b.mem.jenerTrust = true;
      const consent = RW.DIALOGUE.s3_jener_kneel.find(line => line.who === '제네르');
      B.say(b, consent.text, consent.who, 4);
    } }, { kind: 'turn', art: 'screw', dir: 'left', n: 8, text: '눈의 초점 나사를 되돌린다.' }, { kind: 'time', speed: 1.4, text: '붉은 테두리가 사라지는 자리에서 멈춘다.' }, { kind: 'push', dir: 'down', sec: 1.2, text: '방열구를 눌러 닫는다.' }] }, jen));
  K.boss('jener');
  D('jener_titan', Object.assign({ hp: 72, story: true, music: 'boss_genre',
    parts: [P('joint', '달아오른 관절', [.3, .5], '한 번 크게 휘두른 관절은 빨갛다. 헛치게 하면 그때는 갑옷이 아니다.', { openText: '관절이 붉게 달아 물러졌다!' }), P('plate', '가슴 장갑', [.5, .4], '낡았지만 두껍다.'), P('seat', '조종석', [.5, .15], '안에 있는 것은 나보다 겁을 먹었다.')],
    *turn(b, w) { const a = yield* T.drops(b, w, 2, { warn: 1, gap: .9, atk: { r: 46, kind: 'titan_fist', sfx: 'boss_slam', shakeBy: 10 } }); yield* T.wave(b, w, { speed: 1.5 }); const c = yield* T.sweep(b, w, { warn: .8, speed: 2, atk: { wide: 40, kind: 'titan_arm' } }); if (![...a, c].some(q => q.hurt) && tell(b, w, 'joint', 1)) return; if (b.turn > 1) yield* T.shots(b, w, 5, { fan: .28, speed: 2 }); } }, K.armor('joint', '장갑이 튕겨 낸다. 큰 주먹을 헛치게 하면 관절이 달아오른다.'), K.ending('s3_titan_end')));
  K.boss('jener_titan');
  // 불 그리디: 태울 것이 떨어지면 작아진다. 물길 쪽으로 돌진을 끌어들이면 꺼진다
  const fireArmor = K.armor('ember', '불이 공구를 밀어 낸다. 물길을 쓰거나 덤벼드는 불을 모두 피하자.');
  const wetFuel = function* (b, w) {
    b.me.pose = 'swing';
    b.mem.wet = true;
    w.sfx('rubble');
    yield .3;
    w.sfx('splash');
    const box = w.ents.find(e => e.fuel && !e.gone);
    if (box) {
      box.gone = true;
      w.unblock(box);
      const n = b.obstacles.findIndex(o => o.prop === 'fuel_box' || o.prop === 'ironbox');
      if (n >= 0) b.obstacles.splice(n, 1);
    }
    B.fx(b, w, 'dust', { on: 'foe', n: 8 });
    B.say(b, '연료 상자가 물길에 빠졌다. 더 태울 것이 줄었다.', '', 2);
    yield .55;
    b.me.pose = 'idle';
  };
  const turnSluice = function* (b, w) {
    b.mem.wet = true;
    b.mem.sluice = true;
    w.sfx('valve'); yield .3;
    w.sfx('water_flow');
    B.say(b, '수문이 열렸다. 불길이 닿기 전에 물길 옆을 비킨다.', '', 2);
    yield .7;
  };
  D('greedy_fire', Object.assign({ hp: 50, story: true, music: 'boss_greedy', skill: false,
    place: [
      { id: 'wet_fuel', prop: 'fuel_box', label: '연료 상자를 물길로 민다', desc: '그리디가 먹기 전에 상자 하나를 물에 넣는다.', use: wetFuel, if: (b, w) => w.map.id === 's3_incin' && w.ents.some(e => e.fuel && !e.gone) },
      { id: 'sluice', prop: 'sluice', label: '수문을 연다', desc: '다음에 돌진해 오면 불길이 물길에 닿는다.', use: turnSluice, if: (b, w) => w.map.id === 's3_incin' },
    ],
    canTalk: b => !b.mem.askedCold,
    *talk(b, w) {
      if (!b.mem.askedCold) { b.mem.askedCold = true; B.say(b, '너, 추웠어?', '아론'); yield 'ok'; }
      B.say(b, '따뜻한 걸 가지면 되는 줄 알았다. 그럼 안 추운 줄 알았다.', '그리디');
      yield 'ok'; b.line = null;
    },
    parts: [P('ember', '심지의 캡슐', [.5, .55], '태울 것을 다 쓰면 불이 작아진다. 덤벼드는 불을 모두 넘기면 심지가 보인다.', { openText: '불이 사그라들었다! 심지 속 캡슐이 보인다.' }), P('flame', '불길', [.5, .25], '때려도 소용없다.'), P('hand', '작은 손자국', [.8, .85], '불이 지나간 자리마다 찍혀 있다. 크기가 아이 손만 하다.')],
    *turn(b, w) { const L = []; for (let i = 0; i < 2 + (b.turn > 1); i++) { L.push(yield* T.charge(b, w, { speed: 2.1, warn: .55, atk: { kind: 'fire', sfx: 'fire' } })); K.stain(b, w, b.foe, { sec: 3, atk: { kind: 'burn', dmg: 3 } }); } if ((b.mem.wet || b.turn > 3 || !L.some(a => a.hurt)) && tell(b, w, 'ember', 1)) { b.mem.wet = false; return; } yield* T.shots(b, w, 5, { fan: .4, atk: { kind: 'fireball', sfx: 'fire' } }); if (b.turn > 2) yield* T.wave(b, w, { atk: { kind: 'fire_ring' } }); } }, { onStrike(b, w, p, tool, q) { return b.mem.bare ? fireArmor.onStrike(b, w, p, tool, q) : { block: true, text: '불이 공구를 밀어 낸다. 물길을 쓰거나 덤벼드는 불을 피하자.' }; }, onEnemyEnd: fireArmor.onEnemyEnd }, K.ending('s3_fire_end_go')));
  K.boss('greedy_fire'); K.field('sentry', { far: 540 }); K.field('burner');

  // 정의 루트의 3섹션 끝: 승격(docs/08 6.9). 조립대에서 '확인'을 눌러야 코일이 심이 된다. 취소하면 조립대가 켜진 채로 남아 다시 할 수 있다
  const X = RW.Scripts, S = RW.State, open = w => w.flag('hostile') && w.flag('greedy_hand_refused') && !w.flag('coil_spent') && !w.flag('acid_repaired') && ['wrench_tuned', 'wrench'].some(id => S.count(w.G, id));
  RW.Things.define('s3_forge_desk', { init(e) { e.draw = (b, q, w, R) => { const d = RW.PROPS.workbench; if (d) R.prop(b, d, Math.round(q.x), Math.round(q.y)); }; }, usable: (e, w) => open(w) ? { label: '조립대', r: 34, use: () => w.run('s3_forge', e) } : null });
  X.s3_forge = function* (w) {
    const G = w.G, p = w.player, first = !w.flag('ev_forge_seen'); w.set('ev_forge_seen'); w.look(p.x, p.y - 14, 1.6); yield .5; yield { say: first ? 's3_forge_enter' : 's3_forge_again' }; if (!w.flag('coil_spent')) { w.camTo = null; return; }
    const take = L => { const id = L.find(k => S.count(G, k)); if (id) S.takeItem(G, id); return id; }, own = take(['wrench_tuned', 'wrench']); take(['power_coil']); if (!G.flags.best_weapon) G.flags.best_weapon = own; S.addItem(G, 'laser_sword'); S.equip(G, 'laser_sword'); take(['robe_patched', 'robe']); S.addItem(G, 'sturdy_robe'); S.equip(G, 'sturdy_robe'); G.flags.upgraded_wrench = G.flags.upgraded_robe = true;
    w.sfx('charge'); w.kick(6); w.fx('repaired', p.x, p.y - 20); w.toast('레이저 검 · 튼튼한 두루마기', 'laser_sword'); yield .8; yield { say: 's3_forge_try' }; w.camTo = null; w.autosave = true;
  };
  const end = X.s3_fire_end_go; X.s3_fire_end_go = function* (w, e) { yield* end(w, e); if (open(w)) { w.add({ kind: 's3_forge_desk', x: w.player.x + 40, y: w.player.y - 6 }); yield* X.s3_forge(w); } };
})(globalThis);
