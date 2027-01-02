// 전투의 상태 기계. docs/08_전투_설계.md 4절의 데이터 계약을 채운다. 화면은 w.battle을 읽기만 한다.
// intro → menu ⇄ aim → act → enemy → menu … → repair | break | flee → outro → 필드
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, S = RW.State, DT = RW.DT, defs = {};
  RW.Battlers = { define(id, d) { defs[id] = d; d.id = id; }, get: id => defs[id], has: id => id in defs, ids: () => Object.keys(defs) };
  // 공구마다 '두드리기' 말고 할 수 있는 일
  const WORK = { wrench: ['turn', '돌리기', '물리고 돌린다'], hammer: ['flat', '두들겨 펴기', '휜 곳을 반대로 친다'], shovel: ['dig', '파내기', '틈에 넣고 들어낸다'], hand: ['hand', '손대기', '맨손으로 만진다'] };
  const ok = RW.battleOk = p => p.includes('act') || p.includes('space') || p.includes('attack');
  const PARRY = .2;

  const B = RW.Battle = {
    WORK, PARRY,
    // o.first: 'me' 선제, 'foe' 뒤를 잡힘. o.story: 물러날 수 없는 이야기 전투
    // o.with: 함께 온 로봇들. 앞의 하나를 끝내면 다음이 앞으로 나온다
    start(w, e, o = {}) {
      if (w.battle || e.repaired || e.broken || e.gone) return null; const p = w.player;
      const b = w.battle = {
        story: !!o.story, first: o.first || null, queue: (o.with || []).filter(q => q !== e && !q.repaired && !q.broken && !q.gone), done: [], others: [],
        me: { x: 0, d: .15, z: 0, vz: 0, vx: 0, vy: 0, guard: false, guardT: 9, invT: 0, hurtT: 0, swingT: 0, pose: 'idle', moving: false },
        acid: w.acid ? { pose: 'idle', ready: true, cd: 0 } : null, stat: { dmg: 0, hits: 0, parry: 0, actions: 0, sec: 0 },
      };
      Object.assign(p, { moving: false, guard: false, fixing: null, atk: null, z: 0, vz: 0, kx: 0, ky: 0, buf: {} }); w.promptTarget = null; w.hazards = []; w.mode = 'battle';
      B.face(b, w, e, o); w.emit({ battle: 'start', id: e.id, x: e.x, y: e.y, first: b.first }); w.sfx('slam'); w.sfx('gapped_warn'); w.kick(7); return b;
    },
    // 로봇 하나와 마주 선다(처음, 또는 무리에서 다음이 나설 때)
    face(b, w, e, o = {}) {
      const def = defs[e.id] || RW.BattleKit.generic(e.id), met = w.flag('know_met_' + e.id), lost = w.G.flags['ev_lost_' + e.id] || 0; if (def.hp && e.maxHp !== def.hp) { e.hp = Math.min(def.hp, Math.ceil(e.hp / e.maxHp * def.hp)); e.maxHp = def.hp; }
      Object.assign(b, {
        phase: 'intro', t: 0, turn: 1, def, music: def.music || 'battle', short: !!met || b.done.length > 0, story: b.story || !!def.story, move: o.move || def.move || w.map.def.battleMove || 'walk',
        foe: { id: e.id, name: (RW.ROBOTS[e.id] || {}).name || e.id, ent: e, hp: e.hp, hpMax: e.maxHp, atk: Math.max(Math.ceil(e.atk * .6), e.atk - lost), def: e.def || 0, state: 'normal', pose: 'idle', poseT: 0, x: 0, d: 1, z: 0, face: Math.PI / 2, lock: false, shake: 0, flash: 0, stun: 0 },
        parts: def.parts.map(q => Object.assign({ at: [.5, .5], fault: false, text: '' }, q, { hint: q.text || '', text: (B.lines(w, e.id, 'look_' + (q.look || q.id))[0] || { text: q.text || '' }).text, known: w.flag(`know_${e.id}_${q.id}`), open: false, loose: 0 })),
        menu: null, aim: null, attacks: [], repair: null, place: [], line: null, result: null, gen: null, wait: null, after: null, tail: [], said: 0,
        mem: {}, looks: 0, slow: 0, shield: 0, cover: 0, opening: false, openTurns: 0, focus: 0,
      });
      { const K = RW.BattleKit, id = def.energy || K.ENERGY[e.id]; b.skill = id && def.skill !== false ? Object.assign({}, K.SKILL[id], def.skill) : null; b.energy = def.energyStart ?? (b.story ? .34 : 0); }
      B.lay(b, w, e); e.hidden = false; e.z = 0; e.act = null; e.mem.over = 0; w.set('know_met_' + e.id); b.others = b.queue.map(q => ({ id: q.id, name: (RW.ROBOTS[q.id] || {}).name || q.id, hp: q.hp, hpMax: q.maxHp })); b.place = RW.BattleKit.places(b, w);
      if (def.stages) B.stage(b, w, def.keepStage ? w.G.flags['ev_stage_' + e.id] || 1 : 1, true); if (def.init) def.init(b, w);
    },
    // 보스 단계. n번째 단계의 부위만 남기고 enter를 부른다. def.keepStage면 져도 여기서 다시 한다
    stage(b, w, n, quiet) { const q = b.def.stages[n - 1]; b.mem.stage = n; b.mem.stageTurn = b.turn; for (const p of b.parts) if (p.stage && (p.gone = ![].concat(p.stage).includes(n))) p.open = false; if (q.hp) { b.foe.hp = b.foe.hpMax = q.hp; b.foe.ent.hp = b.foe.ent.maxHp = q.hp; } if (q.music) b.music = q.music; if (b.def.keepStage) w.G.flags['ev_stage_' + b.foe.id] = n; b.foe.state = 'normal'; b.openTurns = 0; if (!quiet) { b.attacks = []; w.emit({ battle: 'stage', id: b.foe.id, n }); w.sfx('boss_rumble'); w.kick(8); } if (q.enter) q.enter(b, w, quiet); },
    // 마지막 단계가 아니면 다음 단계로 넘기고 참
    advance(b, w) { const d = b.def; if (!d.stages || b.mem.stage >= d.stages.length) return false; const q = d.stages[b.mem.stage - 1]; b.repair = null; B.stage(b, w, b.mem.stage + 1); B.act(b, w, q.leave ? q.leave(b, w) : (function* () { B.pose(b, 'hurt', .8); yield .9; })(), 'enemy'); b.stat.actions--; return true; },
    // ---- 조우 ----
    fights: e => e.kind === 'robot' && e.id in defs && !e.repaired && !e.broken && !e.gone && !defs[e.id].story,
    near(w, e) { const p = w.player; if (e.meetCd > 0) { e.meetCd -= DT; return false; } return e.aggro && !(e.hidden && !defs[e.id].hiddenMeet) && w.mode === 'play' && (!RW.Levels || !w.map.lvl || RW.Levels.of(w, e) === (p.lv || 0)) && !w.script && !w.dialogue && !w.fading && !p.fall && !(p.inv > 0) && U.dist(e, p) < (e.meetR || (e.rad || 14) + 13) && (!e.hidden || e.mem.over === undefined || e.mem.over > .9); },
    // 모르고 있거나 등을 보인 로봇을 치면 선제, 등 뒤에서 닿이면 로봇 차례부터
    meet(w, e, struck) { const p = w.player, back = Math.abs(U.adiff(e.face || 0, U.ang(e, p))) > 1.9; const first = struck ? (!e.aggro || back ? 'me' : null) : Math.abs(U.adiff(p.aim, U.ang(p, e))) > 2.2 ? 'foe' : null; e.aggro = true; const pack = defs[e.id].pack ? w.robots().filter(q => q !== e && B.fights(q) && defs[q.id].pack === defs[e.id].pack && U.dist(q, e) < 150).slice(0, 2) : []; return B.start(w, e, { first, with: pack }); }, // pack: 같은 이름의 무리는 가까이 있으면 함께 온다(최대 셋)
    // ---- 한 걸음 ----
    step(w, inp) {
      const b = w.battle, pr = inp.pressed; b.t += DT; b.stat.sec += DT;
      if (b.line && b.line.t !== undefined && (b.line.t -= DT) <= 0) b.line = null;
      const f = b.foe; f.flash = Math.max(0, f.flash - DT); f.shake = Math.max(0, f.shake - DT * 3); if (f.poseT > 0 && (f.poseT -= DT) <= 0) f.pose = B.rest(b);
      if (b.acid && b.acid.poseT > 0 && (b.acid.poseT -= DT) <= 0) b.acid.pose = 'idle';
      if (w.hitstop > 0) { w.hitstop = Math.max(0, w.hitstop - DT); return; }
      const h = B.phases[b.phase]; if (h) h(b, w, pr, inp.held);
    },
    rest: b => ({ exposed: 'exposed', broken: 'broken', repaired: 'joy' })[b.foe.state] || 'idle',
    to(b, phase) { b.phase = phase; b.t = 0; },
    pose(b, pose, sec) { b.foe.pose = pose; b.foe.poseT = sec || 0; },
    // 대사 파일의 전투 글(battle_<로봇>_<때>). 조건에 맞는 줄만
    lines: (w, id, key) => (RW.DIALOGUE[`battle_${id}_${key}`] || []).filter(l => l.text && w.test(l.if)),
    *read(b, w, key) { for (const l of B.lines(w, b.foe.id, key)) { B.say(b, l.text, l.who || ''); yield 'ok'; } b.line = null; },
    say(b, text, who = '', sec) { b.line = { who, text }; if (sec) b.line.t = sec; },
    part: (b, id) => b.parts.find(p => p.id === id),
    fx(b, w, name, o) { w.emit(Object.assign({ fx: name, battle: true }, o)); },
    pop(b, w, text, on, color) { w.emit({ pop: String(text), battle: true, on, color }); },

    phases: {
      intro(b, w) { const d = (b.def.introT || .95) * (b.short ? .6 : 1); if (!b.mem.introed) { b.mem.introed = true; if (b.def.intro) b.def.intro(b, w); } if (b.t < d) return; b.foe.pose = B.rest(b); const hi = B.lines(w, b.foe.id, b.short ? 'intro2' : 'intro'); if (b.first === 'me') { const q = b.parts.find(p => !p.known); if (q) { B.know(b, w, q); hi.unshift({ who: '', text: '먼저 들여다볼 틈이 있었다. ' + q.text }); } } if (b.first === 'foe') { B.enemy(b, w); if (hi[0]) B.say(b, hi[0].text, hi[0].who, 2); } else if (!hi.length) B.menu(b, w); else B.act(b, w, (function* () { for (const l of hi) { B.say(b, l.text, l.who || ''); yield 'ok'; } b.line = null; })(), 'menu'); },
      menu(b, w, pr) {
        const m = b.menu, n = m.items.length;
        if (pr.includes('cancel') || pr.includes('menu')) { if (m.path.length > 1) { w.sfx('ui_cancel'); const last = m.path[m.path.length - 1]; B.open(b, w, m.path.slice(0, -1)); b.menu.cursor = Math.max(0, b.menu.items.findIndex(i => i.id === last)); } return; }
        for (let i = 0; i < n; i++) if (pr.includes('choice' + (i + 1))) { m.cursor = i; B.pick(b, w); return; }
        if (n && (pr.includes('up') || pr.includes('left'))) { m.cursor = (m.cursor + n - 1) % n; w.sfx('ui_move'); }
        if (n && (pr.includes('down') || pr.includes('right'))) { m.cursor = (m.cursor + 1) % n; w.sfx('ui_move'); }
        if (n && ok(pr.filter(key => key !== 'space' && key !== 'attack'))) B.pick(b, w);
      },
      aim(b, w, pr) {
        const a = b.aim, k = a.list.indexOf(a.part), n = a.list.length;
        if (pr.includes('cancel') || pr.includes('menu')) { w.sfx('ui_cancel'); if (a.stage === 'power') { a.stage = 'part'; return; } b.aim = null; B.open(b, w, ['root', 'tool']); B.to(b, 'menu'); return; }
        if (a.stage === 'part') { const s = (pr.includes('right') || pr.includes('down') ? 1 : 0) - (pr.includes('left') || pr.includes('up') ? 1 : 0); if (s) { a.part = a.list[(k + s + n) % n]; w.sfx('ui_move'); } if (ok(pr)) { w.sfx('ui_ok'); if (!B.aimed(b, w)) { a.stage = 'power'; a.t = 0; a.meter = 0; } } return; }
        a.t += DT; const c = (a.t * a.speed) % 2; a.meter = c < 1 ? c : 2 - c;
        if (ok(pr)) { const off = Math.abs(a.meter - a.sweet), q = off < a.zone / 2 ? 2 : off < a.zone * 1.4 ? 1 : 0, aim = b.aim; b.aim = null; B.act(b, w, B.useTool(b, w, aim, q), 'enemy'); }
      },
      act(b, w, pr) { if (B.run(b, w, pr, DT)) return; if (b.phase !== 'act') return; B.next(b, w); },
      enemy(b, w, pr, held) {
        B.moveMe(b, w, pr, held); const slow = b.slow > 0 ? .55 : 1, f = b.foe;
        if (f.stun > 0) f.stun -= DT; else if (b.gen && !B.run(b, w, pr, DT * slow)) b.gen = null;
        B.stepAttacks(b, w, DT * slow); if (b.phase !== 'enemy') return;
        if (!b.gen && !b.attacks.length && f.stun <= 0) { b.quiet = (b.quiet || 0) + DT; if (b.quiet > .3) B.endEnemy(b, w); } else b.quiet = 0;
      },
      repair(b, w, pr, held) { B.stepRepair(b, w, pr, held); },
      break(b, w) { if (b.t > (b.def.breakT || 1.3)) B.finishTo(b, w, 'broken'); },
      flee(b, w) { b.me.d = -Math.min(.3, b.t * .4); if (b.t > .9) B.finishTo(b, w, 'fled'); },
      down(b, w) { if (b.t > 1.1) { if (b.story) w.G.flags['ev_lost_' + b.foe.id] = (w.G.flags['ev_lost_' + b.foe.id] || 0) + 1; w.battle = null; w.mode = 'dead'; w.deadT = .9; } },
      outro(b, w, pr) { if (!(b.t > (b.tail[0] ? 3.6 : .5) || (b.t > .6 && ok(pr)))) return; b.tail.shift(); if (b.tail[0]) { b.t = .3; B.say(b, b.tail[0].text, b.tail[0].who || ''); } else B.close(b, w); },
    },
    // ---- 연출 제너레이터: yield 초 | 함수(참이 될 때까지) | 'ok'(버튼을 누를 때까지) ----
    run(b, w, pr, dt) {
      const x = b.wait; if (x) { x.t += dt; if (x.sec !== undefined ? x.t < x.sec : x.fn ? !x.fn(dt) : !(x.t > .2 && ok(pr))) return true; b.wait = null; }
      const gen = b.gen; if (!gen) return false; const r = gen.next(); if (b.gen !== gen) return true; if (r.done) { b.gen = null; return false; }
      const v = r.value; b.wait = typeof v === 'number' ? { t: 0, sec: v } : typeof v === 'function' ? { t: 0, fn: v } : { t: 0 }; return true;
    },
    act(b, w, gen, after) { B.to(b, 'act'); b.menu = null; b.gen = gen; b.wait = null; b.after = after; if (after === 'enemy') b.stat.actions++; },
    *talk(w, id) { let done = false; w.say(id, () => { done = true; }); yield () => done; }, // 전투 안의 대사
    next(b, w) { if (b.foe.hp <= 0) return B.breakIt(b, w); if (b.after === 'menu') B.menu(b, w); else B.enemy(b, w); },

    // ---- 내 차례 ----
    menu(b, w) { B.to(b, 'menu'); b.me.pose = 'idle'; b.attacks = []; B.open(b, w, ['root']); w.sfx('ui_open'); const f = b.parts.find(p => p.fault && !p.gone);
      if (b.foe.state === 'exposed' && f) B.say(b, (b.parts.find(p => p.open) || f).openText || '고장 난 데가 보인다.', '', 2.2);
      else if (b.turn >= 3 && f && f.known && !b.mem.hinted) { b.mem.hinted = true; const t = b.def.hint || f.hint; if (t) B.say(b, t, b.acid ? '어시드' : '아론', 5); } // 세 번째 차례까지 막히면 귀띔한다
      if (b.def.onMenu) b.def.onMenu(b, w); },
    canTalk(b) { return b.def.talk && (!b.def.canTalk || b.def.canTalk(b)) && (b.foe.state !== 'exposed' || b.def.talkWhileExposed?.(b)); },
    open(b, w, path) { const items = B.items(b, w, path[path.length - 1]); b.menu = { path, items, cursor: Math.max(0, path[path.length - 1] === 'look' && items.some(i => !i.known) ? items.findIndex(i => !i.known) : path.length === 1 && b.parts.every(p => p.gone || p.known) ? items.findIndex(i => i.id === (B.canTalk(b) && !w.flag('talked_' + b.foe.id) ? 'talk' : 'tool')) : items.findIndex(i => !i.disabled)) }; },
    items(b, w, at) {
      const G = w.G, own = k => Object.keys(G.items).filter(i => RW.ITEMS[i] && RW.ITEMS[i].kind === k), name = p => p.known ? p.name : p.vague || p.name;
      if (at === 'flee') return [{ id: 'stay', label: '계속 맞선다', icon: 'guard', desc: '지금 싸움을 이어 간다.' }, { id: 'confirm_flee', label: '물러난다', icon: 'flee', desc: '거리를 두고 탐험 화면으로 돌아간다.' }];
      if (at === 'look') return b.parts.filter(p => !p.gone).map(p => ({ id: p.id, label: name(p), icon: p.known ? 'known' : 'look', desc: p.known ? '다시 들여다본다. 차례를 쓰지 않는다.' : '들여다본다.', known: p.known }));
      if (at === 'tool') return [...(b.def.tools ? b.def.tools(b, w) : []), ...own('weapon').flatMap(id => { const i = RW.ITEMS[id], k = WORK[id] || WORK[i.base] || (i.special === 'repair' ? WORK.wrench : null); return [k && { id: id + ':work', label: `${i.name} · ${k[1]}`, icon: id, desc: k[2] }, { id: id + ':hit', label: `${i.name} · 두드리기`, icon: id, desc: i.upgraded ? '공격한다. 강화 도구로 부수면 되살릴 수 없다.' : '공격한다. 상대의 생명력이 0이 되면 부서진다.' }]; }).filter(Boolean), { id: 'hand:work', label: '맨손 · 손대기', icon: 'hand', desc: '어디든 만질 수 있다. 대신 손이 더 간다.' }];
      if (at === 'item') { const u = b.def.items || {}; return [...Object.keys(u).filter(id => S.count(G, id)).map(id => ({ id, label: RW.ITEMS[id].name, icon: id, desc: u[id].desc, n: G.items[id] })), ...own('heal').map(id => ({ id, label: RW.ITEMS[id].name + ' ' + (Array.isArray(RW.ITEMS[id].heal) ? '+' + RW.ITEMS[id].heal.join('~') : '+' + S.healAmount(G, id)), icon: id, desc: RW.ITEMS[id].desc, n: G.items[id], disabled: G.hp >= G.maxHp }))]; }
      if (at === 'place') return b.place.map(p => ({ id: p.id, label: p.label, icon: p.prop, desc: p.desc || '', disabled: !!p.used }));
      if (at === 'acid') { const off = !b.acid.ready; return [{ id: 'slow', label: '늦추기', icon: 'slow', desc: '다음 로봇 차례가 느려진다.', disabled: off }, { id: 'shield', label: '막아 주기', icon: 'shield', desc: '한 번 대신 막는다.', disabled: off }, { id: 'light', label: '비추기', icon: 'light', desc: '아직 모르는 곳을 비춘다.', disabled: off || b.parts.every(p => p.known) }]; }
      const empty = k => !B.items(b, w, k).some(i => !i.disabled);
      return [{ id: 'look', label: '살피기', icon: 'look', desc: b.acid ? '둘이 함께 본다. 한 차례에 두 곳.' : '한 곳을 들여다본다.' }, { id: 'tool', label: '공구', icon: 'tool', desc: '때리거나, 돌리거나, 편다.' },
        { id: 'item', label: '물건', icon: 'item', desc: '먹거나 던진다.', disabled: empty('item') }, { id: 'place', label: '주변', icon: 'place', desc: b.place.length ? '여기 있는 것을 쓴다.' : '쓸 만한 것이 없다.', disabled: empty('place') },
        { id: 'acid', label: b.acid ? '어시드' : '빈 칸', icon: 'acid', desc: b.acid ? (b.acid.ready ? '차례를 쓰지 않는다.' : '숨을 고르는 중이다.') : '먼지가 앉아 있다.', disabled: !b.acid || !b.acid.ready }, b.def.talk ? { id: 'talk', label: '말하기', icon: 'talk', desc: B.canTalk(b) ? b.def.talkText || '공구를 내리고 말을 건다.' : b.def.canTalk && !b.def.canTalk(b) ? '아까 들은 말 뒤에 침묵이 남았다.' : '지금은 손이 먼저다. 고장이 드러나 있다.', disabled: !B.canTalk(b) } : { id: 'flee', label: '물러나기', icon: 'flee', desc: b.story ? '물러날 데가 없다.' : '눈을 떼지 않고 물러난다.', disabled: b.story }];
    },
    pick(b, w) {
      const m = b.menu, i = m.items[m.cursor], at = m.path[m.path.length - 1]; if (!i) return; if (i.disabled) { w.sfx('ui_cancel'); if (i.id === 'flee') { const l = B.lines(w, b.foe.id, 'fled')[0]; B.say(b, l ? l.text : i.desc, l ? l.who : '', 2); } return; } w.sfx('ui_ok');
      if (at === 'root') { if (i.id === 'talk') { B.act(b, w, b.def.talk(b, w), 'enemy'); return; } B.open(b, w, ['root', i.id]); return; }
      if (at === 'flee') {
        if (i.id === 'confirm_flee') { b.menu = null; B.to(b, 'flee'); w.sfx('step_grass'); }
        else B.open(b, w, ['root']);
        return;
      }
      if (at === 'look') { const p = B.part(b, i.id); if (p.known) { B.say(b, p.hint || p.text); w.sfx('ui_move'); } else B.act(b, w, B.look(b, w, p), ++b.looks < (b.acid ? 2 : 1) && b.parts.some(q => q !== p && !q.known) ? 'menu' : 'enemy'); return; }
      if (at === 'tool' && i.use) { B.act(b, w, i.use(b, w), 'enemy'); return; } if (at === 'tool') { const [tool, verb] = i.id.split(':'), list = b.parts.filter(p => !p.gone && B.reaches(b, p) && (!b.def.reach || b.def.reach(b, p, tool))).map(p => p.id), pre = b.parts.find(p => p.open) || b.parts.find(p => p.known && p.fault) || b.parts[0]; if (!list.length) { B.say(b, '여기서는 손이 닿는 데가 없다. 자리를 옮기자.', '', 1.8); return; } b.menu = null; b.aim = { tool, verb, list, part: list.includes(pre.id) ? pre.id : list[0], stage: 'part', meter: 0, sweet: .5, zone: .24, speed: 1.35, t: 0 }; B.to(b, 'aim'); return; }
      if (at === 'item') { const u = (b.def.items || {})[i.id]; if (u) B.act(b, w, u.use(b, w), u.free ? 'menu' : 'enemy'); else B.act(b, w, B.eat(b, w, i.id), 'enemy'); return; }
      if (at === 'place') { const p = b.place.find(q => q.id === i.id); p.used = !p.again; B.act(b, w, p.use(b, w, p), p.free ? 'menu' : 'enemy'); return; }
      if (at === 'acid') { b.acid.ready = false; b.acid.cd = 2; B.act(b, w, B.help(b, w, i.id), 'menu'); }
    },
    // 선 자리에서 닿는 부위인가. parts.sides: ['front','left','right','back'] 가운데. 드러난 부위는 어디서나 닿는다
    reaches: (b, p) => !p.sides || p.open || p.sides.includes(b.side),
    know(b, w, p) { p.known = true; w.set(`know_${b.foe.id}_${p.id}`); },
    *look(b, w, p) { b.me.pose = 'look'; yield .3; B.know(b, w, p); w.sfx(p.fault ? 'expose' : 'ui_move'); B.fx(b, w, 'look', { part: p.id }); B.say(b, p.text, p.who || ''); yield 'ok'; b.line = null; b.me.pose = 'idle'; },
    *eat(b, w, id) { const r = S.useItem(w.G, id, w.rng); b.me.pose = 'item'; w.sfx(r.ok ? 'heal' : 'ui_cancel'); if (r.ok) { B.pop(b, w, '+' + r.healed, 'me', '#9df0a8'); B.fx(b, w, 'heal', { on: 'me' }); } B.say(b, r.text); yield 'ok'; b.line = null; b.me.pose = 'idle'; },
    *help(b, w, id) {
      const a = b.acid; a.pose = id; a.poseT = 1.2;
      if (id === 'slow') { b.slow = 1; w.sfx('slow_on'); B.say(b, '다음 한 번은 느리게 올 거예요.', '어시드', 1.6); }
      if (id === 'shield') { b.shield = 1; w.sfx('shield', { vol: .6 }); B.say(b, '앞은 제가 맡을게요.', '어시드', 1.6); }
      if (id === 'light') { const p = b.parts.find(q => !q.known && q.fault) || b.parts.find(q => !q.known); w.sfx('acid_beep'); if (p) { B.know(b, w, p); B.say(b, p.text); yield 'ok'; b.line = null; return; } }
      yield .7;
    },
    // 고칠 수 있는 자리에 맞는 공구를 댔는가. 참이면 힘 조절을 건너뛴다
    aimed(b, w) {
      const a = b.aim, p = B.part(b, a.part), v = a.verb === 'hit' ? null : (WORK[a.tool] || WORK.wrench)[0]; if (!v || !p.open || !p.fault) return false;
      if (v !== 'hand' && !(p.tools || ['turn']).includes(v)) { B.say(b, '이 공구로는 물리지 않는다.', '아론', 1.6); w.sfx('clang', { vol: .5 }); return true; }
      if (b.def.canRepair && !b.def.canRepair(b, w, p)) return true;
      B.startRepair(b, w, p, a.tool, v === 'hand' && !(p.tools || ['turn']).includes('hand')); return true;
    },
    *useTool(b, w, a, q) {
      const p = B.part(b, a.part), me = b.me, power = [.65, 1, 1.4][q]; me.pose = 'swing'; w.sfx('swing'); yield .16;
      if (b.def.strike) { yield* b.def.strike(b, w, p, a, power, q); b.line = null; me.pose = 'idle'; return; }
      if (a.verb === 'hit') { yield* B.strike(b, w, p, a.tool, power, q); return; }
      const v = (WORK[a.tool] || WORK.wrench)[0], own = b.def.onWork && b.def.onWork(b, w, p, v, q); w.sfx('repair_tick', { pitch: .7 + q * .2 }); B.fx(b, w, 'spark', { part: p.id, n: 5 });
      if (own) { if (typeof own === 'string') { B.say(b, own); yield 'ok'; } else if (own.next) yield* own; }
      else if (p.fault && (v === 'hand' || (p.tools || ['turn']).includes(v))) { B.know(b, w, p); p.loose += v === 'hand' ? Math.max(1, q) : 1 + q; if (p.loose >= (p.tight || 4)) { w.sfx('clunk'); B.expose(b, w, p.id, p.openText); yield .5; } else { B.say(b, (Array.isArray(p.looseText) ? p.looseText[Math.min(p.looseText.length - 1, Math.floor((p.loose - 1) / Math.max(1, (p.tight || 4) / p.looseText.length)))] : p.looseText) || `${p.name}, 조금 움직였다. 한 번 더 하면 드러나겠다.`); yield 'ok'; } }
      else { B.say(b, p.fault ? '이 공구로는 물리지 않는다.' : p.fine || '여기는 멀쩡하다.'); yield 'ok'; }
      b.line = null; me.pose = 'idle';
    },
    // 가까이에서 한 대: 기본 2에 공격력을 더한다. 정통으로 맞히면 1.4배, 빈틈이면 1.5배
    *strike(b, w, p, tool, power, q) {
      const G = w.G, i = RW.ITEMS[tool] || {}, f = b.foe, was = G.weapon; if (tool !== was && i.kind === 'weapon') G.weapon = tool; const atk = S.atk(G);
      const r = { dmg: (2 + atk) * power * (b.opening ? 1.5 : 1) * (f.state === 'exposed' ? 1.5 : 1) * (i.hits > 1 ? 1.25 : 1) * (p.soft || 1) * (b.turn > 5 ? 1.6 : 1) * (1 + .25 * b.focus) - f.def }; const own = b.def.onStrike && b.def.onStrike(b, w, p, tool, q); if (own) Object.assign(r, own); b.opening = false; b.focus = 0;
      if (r.block) { w.sfx('clang'); w.kick(3); B.fx(b, w, 'spark', { part: p.id, n: 6 }); B.say(b, r.text || '두꺼워서 튕겨 나온다.'); yield 'ok'; b.line = null; b.me.pose = 'idle'; return; }
      const d = Math.max(1, Math.round(r.dmg)); f.hp = Math.max(0, f.hp - d); f.ent.hp = f.hp; f.flash = .14; f.shake = 1; B.pose(b, 'hurt', .4); w.sfx('hit'); w.stop(f.hp <= 0 ? .16 : .08); w.kick(3 + d * .6); B.pop(b, w, d, 'foe', '#ffe9a8'); B.fx(b, w, 'spark', { part: p.id, n: 10 });
      yield .45; if (r.text && f.hp > 0) { B.say(b, r.text); yield 'ok'; b.line = null; } b.me.pose = 'idle';
    },
    // 고장 부위가 드러난다. 로봇 차례 중이면 그 차례는 거기서 끝난다
    expose(b, w, id, text) {
      const p = B.part(b, id), f = b.foe; if (f.hp <= 0) return; p.open = true; B.know(b, w, p); f.state = 'exposed'; b.openTurns = 1 + (b.acid ? 1 : 0); B.pose(b, 'exposed'); w.sfx('expose'); w.stop(.12); w.kick(5); B.fx(b, w, 'expose', { part: id }); w.set('know_expose');
      if (b.phase === 'enemy') { b.fresh = true; b.gen = null; b.wait = null; b.attacks = []; b.quiet = -.6; } const l = !b.mem.spoke && B.lines(w, f.id, 'exposed')[0]; b.mem.spoke = true; if (l) B.say(b, l.text, l.who || '', 2.4); else B.say(b, text || p.openText || '고장 난 데가 드러났다!', '', 2.4); if (b.def.onExpose) b.def.onExpose(b, w, p);
    },
    unexpose(b, w) { for (const p of b.parts) { p.open = false; p.loose = Math.min(p.loose, (p.tight || 4) - 2); } b.foe.state = 'normal'; b.foe.pose = 'idle'; if (b.def.onRecover) b.def.onRecover(b, w); },
  };
})(globalThis);
