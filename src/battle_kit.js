// 전투 재료: 넓은 땅 위의 공격 조각(제너레이터)과 '주변' 칸. 로봇 정의가 골라 쓴다. 길이는 땅 px, 빠르기는 px/초.
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, B = RW.Battle, G = B.ground, PI = Math.PI;
  const R0 = 62; // 옛 형식의 폭(w)을 반지름으로 옮길 때 쓰는 단위
  const atk = (o, d) => { const a = Object.assign({}, d, o.atk || {}); if (a.w !== undefined && a.r === undefined) { a.r = a.w * R0; } if (a.shape === undefined) a.shape = 'circle'; if (a.r === undefined) a.r = d.r; return a; };
  const to = (q, c, px) => { const D = G.dist(q, c); if (D < .5) return; G.step(q, G.ang(q, c), Math.min(D, px)); };
  const K = RW.BattleKit = {
    G, to, until: (...as) => () => as.every(a => a.done), warn: (b, w, sec = .4, sfx) => { b.foe.pose = 'warn'; if (sfx) w.sfx(sfx); return sec; },
    // 로봇이 걸어서 자리를 옮긴다. goal은 {x,d} 또는 함수. near까지 다가가면 끝
    *walk(b, w, goal, o = {}) { const f = b.foe; let t = 0; f.pose = o.pose || 'walk'; yield dt => { t += dt; const q = typeof goal === 'function' ? goal() : goal; if (G.dist(f, q) <= (o.near || 4) || t > (o.max || 2.5)) return true; const a = G.ang(f, q), v = (o.speed || 80) * dt; G.slide(b, w, f, Math.cos(a) * v / (G.W / 2), -Math.sin(a) * v / G.H, 12); return false; }; f.pose = B.rest(b); },
    // 로봇이 몸으로 달려든다. 땅을 가로질러 반대편까지 간다. turn: 달리면서 꺾는 정도(라디안/초), solid면 장애물에 부딪혀 멈춘다. 돌려주는 값의 crash가 부딪힌 것
    *charge(b, w, o = {}) {
      const f = b.foe, m = b.me, sp = (o.speed || 2) * 115; f.pose = o.pose || 'warn'; if (o.cry) w.sfx(o.cry); let ang = G.ang(f, m), far = 0;
      const a = B.attack(b, w, atk(o, { kind: 'charge', body: true, solid: 14, x: f.x, d: f.d, r: 21, warnT: o.warn || .7, liveT: 6, lock: .85, follow: q => { ang = G.ang(f, m); f.face = ang; q.aim = ang; q.x = f.x; q.d = f.d; }, onLive: q => { f.pose = 'attack'; f.lock = true; q.aim = ang; }, move: (q, _, dt) => { if (o.turn || o.curve) { ang += U.clamp(U.adiff(ang, G.ang(q, m)), -(o.turn || o.curve) * dt, (o.turn || o.curve) * dt); q.aim = f.face = ang; } G.step(q, ang, sp * dt); far += sp * dt; f.x = q.x; f.d = q.d; if (Math.abs(q.x) > 1.25 || q.d < -.3 || q.d > 1.6 || o.reach && far > o.reach) q.done = true; } }));
      yield () => a.done; f.lock = false; f.pose = B.rest(b); if (!a.crash && o.back !== 0 && !o.stay) { yield .25; yield* K.home(b, w); } else if (a.crash) G.step(f, ang + PI, 8); return a;
    },
    // 땅 밖으로 나갔거나 멀어진 로봇이 제자리 쪽으로 돌아온다
    *home(b, w, o = {}) { const f = b.foe; f.x = U.clamp(f.x, -1.2, 1.2); f.d = U.clamp(f.d, -.2, 1.5); f.pose = 'walk'; let t = 0; yield dt => { t += dt; to(f, o.at || { x: 0, d: 1 }, (o.speed || 190) * dt); return G.dist(f, o.at || { x: 0, d: 1 }) < 3 || t > 1.6; }; f.pose = B.rest(b); },
    // 부채꼴로 쓸어 온다(제자리에서). ang이 없으면 아론 쪽. low면 뛰어넘는다
    cone(b, w, o = {}) { const f = b.foe; return B.attack(b, w, atk(o, { kind: 'cone', shape: 'cone', x: f.x, d: f.d, ang: o.ang ?? G.ang(f, b.me), arc: o.arc || 1.3, r: o.r || 120, warnT: o.warn || .75, liveT: .18, follow: o.ang === undefined ? q => { q.x = f.x; q.d = f.d; q.ang += U.clamp(U.adiff(q.ang, G.ang(f, b.me)), -.06, .06); } : null })); },
    // 옆에서 옆으로 쓸고 간다: 긴 막대가 땅을 가로지른다. body면 로봇 몸이 아론이 선 줄을 따라 지나간다
    *sweep(b, w, o = {}) {
      const f = b.foe, s = o.from || (w.rng() < .5 ? -1 : 1), sp = (o.speed || 2.3) * 95; f.pose = 'warn'; if (o.body) { f.x = -s * 1.22; f.d = U.clamp(b.me.d, .15, 1.15); f.face = s > 0 ? 0 : PI; }
      const a = o.body ? B.attack(b, w, atk(o, { kind: 'sweep', body: true, height: 'low', x: f.x, d: f.d, r: 20, warnT: o.warn || .7, liveT: 6, dir: s, follow: (q, _, dt) => { q.d = f.d = U.approach(f.d, U.clamp(b.me.d, .1, 1.2), .7 * dt); }, move: (q, _, dt) => { q.x += s * sp * dt / (G.W / 2); f.x = q.x; f.lock = true; if (q.x * s > 1.25) q.done = true; } }))
        : B.attack(b, w, Object.assign({ kind: 'sweep', shape: 'line', height: 'low', x: -s * 1.15, d: 0, x2: -s * 1.15, d2: G.DMAX, wide: 26, warnT: o.warn || .7, liveT: 6, dir: s, move: (q, _, dt) => { q.x += s * sp * dt / (G.W / 2); q.x2 = q.x; if (q.x * s > 1.15) q.done = true; } }, o.atk));
      yield () => a.live; f.pose = 'attack'; yield () => a.done; f.lock = false; f.pose = B.rest(b); if (o.body) yield* K.home(b, w); yield o.back ?? .15; return a;
    },
    // 아론을 따라오다 굳어 떨어지는 둥근 자리. dx, dd: 겨냥을 비켜 놓는 만큼, lead: 가던 쪽을 앞질러 보는 초
    drop(b, w, o = {}) { const m = b.me, aim = () => ({ x: U.clamp(m.x + (o.dx || 0) + m.vx * (o.lead || 0) / (G.W / 2), -1, 1), d: U.clamp(m.d + (o.dd || 0) - m.vy * (o.lead || 0) / G.H, 0, G.DMAX) }), p = o.at || aim(); return B.attack(b, w, atk(o, { kind: 'slam', x: p.x, d: p.d, r: 28, warnT: o.warn || .8, liveT: .14, follow: o.fixed || o.at ? null : (q, _, dt) => to(q, aim(), (o.chase || 120) * dt) })); },
    // 날아오는 것. 장애물에 막힌다. to: 노리는 자리, ang: 벌어진 각도
    shot(b, w, o = {}) { const f = b.foe, sp = (o.speed || 1.7) * 90, src = o.from || f, aim = o.to !== undefined ? (typeof o.to === 'number' ? { x: o.to, d: b.me.d } : o.to) : null; let ang = G.ang(src, aim || b.me) + (o.ang || 0); return B.attack(b, w, atk(o, { kind: 'throw', solid: 6, x: src.x, d: src.d, r: 9, warnT: .5, liveT: 4, lock: .95, follow: aim || o.fixed ? null : q => { q.x = src.x; q.d = src.d; ang = G.ang(src, b.me) + (o.ang || 0); q.aim = ang; }, aim: ang, move: (q, _, dt) => { if (o.home) ang += U.clamp(U.adiff(ang, G.ang(q, b.me)), -o.home * dt, o.home * dt); q.aim = ang; G.step(q, ang, sp * dt); if (Math.abs(q.x) > 1.3 || q.d < -.3 || q.d > 1.7) q.done = true; } })); },
    // 퍼지는 고리. 뛰어넘는다. 멀리 있으면 늦게 온다
    wave(b, w, o = {}) { const at = o.at || b.foe, sp = (o.speed || 1.25) * 110; return B.attack(b, w, Object.assign({ kind: 'shock', shape: 'ring', height: 'low', x: at.x, d: at.d, r: o.r0 || 16, band: 9, warnT: .45, liveT: 5, move: (q, _, dt) => { q.r += sp * dt; if (q.r > (o.max || 250)) q.done = true; } }, o.atk, o.atk && o.atk.w !== undefined ? { w: undefined } : null)); },
    // 곧은 줄. from에서 ang 쪽으로 len만큼
    line(b, w, o = {}) { const s = o.from || b.foe, put = (q, a) => { const e = G.step({ x: s.x, d: s.d }, a, o.len || 260); q.x = s.x; q.d = s.d; q.x2 = e.x; q.d2 = e.d; q.ang = a; }, q0 = {}; put(q0, o.ang ?? G.ang(s, b.me)); return B.attack(b, w, Object.assign({ kind: 'line', shape: 'line', wide: o.wide || 20, warnT: o.warn || .8, liveT: .25, follow: o.ang === undefined ? (q, _, dt) => put(q, q.ang + U.clamp(U.adiff(q.ang, G.ang(s, b.me)), -(o.track || 1.6) * dt, (o.track || 1.6) * dt)) : null }, q0, o.atk)); },
    // 지나간 자리에 남는 것. sec 동안 밟으면 다치거나(dmg) onHit이 불린다
    stain(b, w, q, o = {}) { return B.attack(b, w, Object.assign({ kind: 'stain', shape: 'circle', x: q.x, d: q.d, r: 20, warnT: .3, liveT: o.sec || 4, again: 1, stay: true, scenic: true, silent: true, dmg: 0 }, o.atk)); },

    // 정의가 없는 로봇의 기본 전투: 데이터의 증상과 드러내는 말로 세 부위를 만든다. 뒤 섹션은 이걸 딛고 저마다의 정의로 바꾼다
    generic(id) {
      const d = RW.ROBOTS[id] || {}, hint = String(d.exposeHintAlone || d.symptom || '여기가 이상하다.');
      const def = { parts: [{ id: 'core', name: '고장 난 이음매', vague: '덜컹거리는 데', at: [.5, .5], fault: true, tight: 4, text: hint, openText: '이음매가 벌어졌다!' }, { id: 'head', name: '머리', at: [.5, .2], text: String(d.symptom || '겉은 멀쩡하다.') }, { id: 'limb', name: '팔다리', at: [.25, .7], text: '움직임이 고르지 않다.' }], lines: { repaired: d.repairedLine },
        *turn(b, w) { const a = yield* K.charge(b, w, { speed: 1.8 }); if (a.crash) return B.expose(b, w, 'core'); if (b.turn > 1) yield* K.sweep(b, w, { body: true }); K.drop(b, w); yield .5; K.wave(b, w); yield K.until(...b.attacks); }, onParry(b, w) { if ((b.mem.p = (b.mem.p || 0) + 1) >= 2) B.expose(b, w, 'core'); },
        repair: [{ kind: 'hold', sec: 1.2, text: '흔들리는 곳을 붙잡는다.' }, { kind: 'turn', dir: 'right', n: 8, text: '이음매를 조인다.' }] }; RW.Battlers.define(id, def); return def;
    },
    // ---- 주변: 필드에 실제로 있는 것만 ----
    COVER: [[/^rock_flat|^rock_l|^rock_moss|^rock_cave_l|^boulder/, '바위'], [/^log/, '통나무'], [/^tree_big|^blossom/, '큰 나무'], [/^ruin/, '허물어진 담'], [/^minecart/, '광차'], [/^train_car/, '전동차'], [/^fuel_(barrel|drum)|^barrel_(red|yellow|black)/, '연료통'], [/^barrel/, '물통'], [/^army_crate|^base_crate|^crate_mil/, '철제 상자'], [/^crate/, '나무 상자'], [/^stump/, '그루터기'], [/^machine/, '멈춘 기계'], [/^stalagmite$/, '돌기둥'], [/^pillar/, '버팀목']],
    near(b, w, re, r = 240) { const e = b.foe.ent, p = w.player, hit = q => re.test(q.name || q.kind || '') && !q.wall && !q.gone && Math.min(U.dist(q, p), U.dist(q, e)) < r; return [...w.map.props.filter(hit), ...w.ents.filter(q => q.kind !== 'robot' && q.kind !== 'npc' && hit(q))].sort((a, c) => U.dist(a, p) - U.dist(c, p))[0] || null; },
    nameOf: q => (K.COVER.find(([re]) => re.test(q.name || q.prop || q.kind || '')) || [0, '그것'])[1],
    // 둘레의 소품이 땅 밖에 있으면 가장자리 안쪽으로 끌어와 장애물로 세운다
    ensure(b, w, q) { const p = G.at(b, q.x, q.y), r = 20, name = q.name || q.kind, had = b.obstacles.find(o => o.prop === name && Math.hypot(o.x - p.x, o.d - p.d) < .3) || b.obstacles.find(o => o.prop === name); if (had) return had; const o = { x: U.clamp(p.x, -.78, .78), d: U.clamp(p.d, .3, 1.1), r, prop: name }; if (G.dist(o, { x: 0, d: 1 }) < r + 40) { o.x = (p.x < 0 ? -1 : 1) * .7; o.d = .55; } b.obstacles.push(o); return o; },
    // 로봇과 나 사이에 o를 둔다(숨기) / o를 등지고 선다(back)
    stand(b, w, o, back) { const a = G.ang(b.foe, o) + (back ? PI : 0), q = G.step({ x: o.x, d: o.d }, a, o.r + G.FOOT + 5); q.x = U.clamp(q.x, -1, 1); q.d = U.clamp(q.d, 0, G.DMAX); Object.assign(b.me, G.free(b, w, q), { vx: 0, vy: 0 }); },
    // 정의의 place: [{id, re, r, label, desc, use*(b,w,p), free, again, if}]. 끝에 '돌아 들어가기'와 '뒤로 숨기'를 더한다
    places(b, w) {
      const out = []; for (const d of b.def.place || []) { if (d.if && !d.if(b, w)) continue; const q = d.re ? K.near(b, w, d.re, d.r) : {}; if (q) out.push(Object.assign({}, d, { prop: q.name || q.kind || d.prop || d.id, at: q.x !== undefined ? { x: q.x, y: q.y } : null, src: q, label: typeof d.label === 'function' ? d.label(K.nameOf(q)) : d.label, used: false })); }
      const P = w.player; for (const q of w.map.places || []) if (Math.hypot(q.x - P.x, q.y - P.y) < (q.r || 90)) out.push({ id: q.id, prop: q.prop || q.id, at: { x: q.x, y: q.y }, label: q.label, desc: q.desc || '한 번 크게 휘청이게 한다. 다음 차례가 느려진다.', used: false, use: K.shoveIn }); // 맵이 정해 둔 자리
      const far = b.def.parts.find(p => p.fault && p.sides && !p.sides.includes('front')); if (far && !b.def.noCircle) out.push({ id: 'circle', prop: 'step', label: '크게 돌아 들어가기', desc: '로봇 차례가 옆이나 뒤에서 시작된다. 고개를 돌리기 전에 자리를 지키자.', again: true, when: q => !far.sides.includes(q.side), side: far.sides.includes('back') ? 'back' : far.sides[0], used: false, use: K.circle });
      if (!b.def.noCover) { const c = b.obstacles.filter(o => K.nameOf(o) !== '그것').sort((p, q) => q.r - p.r)[0]; if (c) out.push({ id: 'cover', prop: c.prop, ob: c, label: K.nameOf(c) + ' 뒤로', desc: '여기서 시작한다. 날아오는 것과 돌진은 이것이 막아 준다.', used: false, again: true, use: K.cover }); } return out;
    },
    *shoveIn(b, w, p) { const f = b.foe, d = Math.max(1, Math.min(3, f.hp - 1)), wet = /water|canal|물/.test(p.prop + p.label); b.me.pose = 'swing'; w.sfx('swing'); yield .3; f.hp -= d; f.ent.hp = f.hp; f.shake = 1; f.flash = .14; B.pose(b, 'hurt', .6); w.sfx(wet ? 'water' : 'rubble'); w.kick(6); w.stop(.08); B.pop(b, w, d, 'foe', '#ffe9a8'); b.slow = 1; B.say(b, wet ? '물에 빠졌다. 젖은 몸이 무거워졌다.' : '크게 휘청이며 자세가 무너졌다.', '', 1.6); yield .9; b.me.pose = 'idle'; },
    *cover(b, w, p) { b.me.pose = 'step'; w.sfx('step_grass'); yield .5; K.stand(b, w, p.ob); b.side = 'front'; B.say(b, `${p.label} 몸을 붙였다.`, '', 1.2); yield .4; b.me.pose = 'idle'; },
    *circle(b, w, p) { b.me.pose = 'step'; w.sfx('step_grass'); yield .6; b.side = p.side; B.settle(b, w); b.foe.dizzy = 1.4; yield .3; b.me.pose = 'idle'; },
  };

  // ---- 뒤 섹션의 로봇을 짧게 적는 도구 ----
  // P(id, 이름, [x,y], 글, 나머지) 부위 하나
  K.P = (id, name, at, text, o = {}) => Object.assign({ id, name, at, text, tight: 5 }, o);
  // 뒤 섹션의 로봇 정의. 필드 수치는 실시간 전투에 맞춘 것이라, 성장하지 않는 불살 플레이어(생명력 28~32)도 버틸 만큼 줄인다
  K.define = (id, d) => { const init = d.init; d.init = (b, w) => { b.foe.atk = Math.max(3, Math.round(2 + (RW.ROBOTS[id] || {}).atk * .25) - (w.G.flags['ev_lost_' + id] || 0)); if (init) init(b, w); }; RW.Battlers.define(id, d); };
  // 요령이 통할 때마다 부른다. n번이면 고장 부위가 드러나거나(fault), 부술 수밖에 없는 보스는 한 차례 무방비가 된다
  K.tell = (b, w, part, n, text) => { const m = b.mem; if (b.phase !== 'enemy' || b.foe.state === 'exposed' || m.bare) return false; if ((m.told = (m.told || 0) + 1) < n) { w.sfx('clunk', { vol: .6 }); b.foe.shake = 1; return false; } m.told = 0; const p = B.part(b, part); if (p.fault) B.expose(b, w, part, text); else { m.bare = 2; b.gen = b.wait = null; b.attacks = []; B.know(b, w, p); B.pose(b, 'exposed', 1.6); w.sfx('expose'); w.kick(6); B.fx(b, w, 'expose', { part }); B.say(b, text || p.openText, '', 2); } return true; };
  // 부수는 수밖에 없는 보스: 무방비일 때만 제대로 다친다
  K.armor = (part, hint) => ({ onStrike(b, w, p, tool, q) { const i = RW.ITEMS[tool] || {}, base = (2 + RW.State.atk(w.G)) * [.65, 1, 1.4][q] * (b.opening ? 1.4 : 1) * (1 + .2 * b.focus); return b.mem.bare ? { dmg: base * (p.id === part ? 2.6 : 1.9) } : { dmg: base * .7, text: (b.mem.armN = (b.mem.armN || 0) + 1) % 2 ? hint : '' }; }, onEnemyEnd(b) { if (b.mem.bare) b.mem.bare--; } });
  // 부르는 순서대로: 돌진, 쓸기, 떨어뜨리기, 던지기, 고리, 줄, 부채꼴
  const T = K.T = {
    *charge(b, w, o) { return yield* K.charge(b, w, o); }, *sweep(b, w, o) { return yield* K.sweep(b, w, o); },
    *drops(b, w, n, o = {}) { const L = []; for (let i = 0; i < n; i++) { b.foe.pose = 'warn'; L.push(K.drop(b, w, Object.assign({}, o, { dx: o.wide ? (i % 2 ? .3 : -.3) * (i ? 1 : 0) : 0 }))); yield o.gap || .5; } yield K.until(...L); b.foe.pose = B.rest(b); return L; },
    *shots(b, w, n, o = {}) { const L = []; b.foe.pose = 'warn'; for (let i = 0; i < n; i++) { L.push(K.shot(b, w, Object.assign({}, o, { ang: o.fan ? (i - (n - 1) / 2) * o.fan : 0 }))); if (o.gap) yield o.gap; } yield K.until(...L); b.foe.pose = B.rest(b); return L; },
    *wave(b, w, o) { const a = K.wave(b, w, o); yield () => a.done; return a; }, *line(b, w, o) { b.foe.pose = 'warn'; const a = K.line(b, w, o); yield () => a.done; b.foe.pose = B.rest(b); return a; }, *cone(b, w, o) { b.foe.pose = 'warn'; const a = K.cone(b, w, o); yield () => a.done; b.foe.pose = B.rest(b); return a; },
  };
  // ---- 에너지와 스킬(docs/01 6절). 차례마다 에너지가 차고, 가득 차면 이름이 있는 큰 기술이 나온다. 넘기고 나면 힘이 빠져 드러난다 ----
  const seq = function* (list) { for (const a of list) yield () => a.done; }, spot = (x, d, o) => ({ at: { x, d }, warn: o.warn || .9, atk: o });
  const SK = K.SKILL = {
    bio: { name: '뿌리 내리기', tint: '120,220,110', *run(b, w) { for (let r = 0; r < 3; r++) { const gap = Math.floor(w.rng() * 5); for (let i = 0; i < 6; i++) if (i !== gap && i !== gap + 1) K.line(b, w, { from: { x: -1 + i * .4, d: 1.35 }, ang: PI / 2, len: 260, wide: 34, warn: .95, atk: { kind: 'root', silent: i > 0, sfx: i ? null : 'rubble' } }); yield K.until(...b.attacks); yield .15; } K.wave(b, w, { atk: { kind: 'leaf_ring' } }); yield K.until(...b.attacks); } },
    light: { name: '전부 내 거', tint: '255,214,84', *run(b, w) { for (let i = 0; i < 9; i++) { const a = i * .698 + w.rng() * .3; K.shot(b, w, { from: G.step({ x: b.me.x, d: b.me.d }, a, 170), speed: 1.7, atk: { kind: 'light', solid: false, warnT: .6 } }); yield .26; } yield K.until(...b.attacks); K.wave(b, w, { speed: 1.6 }); yield K.until(...b.attacks); } },
    wave: { name: '먼 데까지', tint: '190,240,110', *run(b, w) { for (let i = 0; i < 5; i++) { K.wave(b, w, { at: { x: [0, -.7, .7, -.4, .4][i], d: [1, .5, .5, 1.1, 1.1][i] }, speed: 1.5 }); yield .62; } yield K.until(...b.attacks); } },
    water: { name: '밀물', tint: '92,170,255', *run(b, w) { for (let r = 0; r < 3; r++) { const s = r % 2 ? 1 : -1; B.attack(b, w, { kind: 'wave', shape: 'line', height: 'low', x: -s * 1.1, d: -.05, x2: -s * 1.1, d2: 1.4, wide: 34, warnT: .55, liveT: 5, sfx: 'water_flow', move: (q, _, dt) => { q.x += s * 1.35 * dt; q.x2 = q.x; if (q.x * s > 1.15) q.done = true; } }); K.shot(b, w, { atk: { kind: 'bubble' } }); yield .95; } yield K.until(...b.attacks); } },
    bolt: { name: '빌린 번개', tint: '150,200,255', *run(b, w) { for (let r = 0; r < 4; r++) { const n = r % 2; for (let i = 0; i < 5; i++) K.drop(b, w, spot(-.8 + i * .4, .15 + ((i + n) % 2) * .55, { r: 34, warn: .85, kind: 'bolt', silent: i > 0, sfx: i ? null : 'electric', shakeBy: 3 })); yield .8; } yield K.until(...b.attacks); } },
    heat: { name: '참았던 것', tint: '255,104,64', *run(b, w) { const f = b.foe; for (let r = 0; r < 14; r++) { const a = r * .52; for (const o of [0, PI]) { const q = K.shot(b, w, { to: { x: f.x + Math.cos(a + o), d: f.d - Math.sin(a + o) }, speed: 1.55, atk: { kind: 'flame', solid: false, warnT: .35, silent: r % 3 > 0 } }); void q; } yield .2; } yield K.until(...b.attacks); } },
    wind: { name: '맞바람', tint: '160,226,255', *run(b, w) { const d = w.rng() < .5 ? -1 : 1; b.mem.push = d; for (let i = 0; i < 7; i++) { B.attack(b, w, { kind: 'feather', shape: 'circle', r: 11, x: -d * 1.2, d: w.rng() * 1.2, warnT: .45, liveT: 4, silent: i > 0, move: (q, _, dt) => { q.x += d * 1.15 * dt; q.d += Math.sin(q.t * 5) * .5 * dt; if (Math.abs(q.x) > 1.3) q.done = true; } }); yield .34; } yield K.until(...b.attacks); b.mem.push = 0; } },
    core: { name: '식지 않는 노', tint: '255,160,70', *run(b, w) { for (let i = 0; i < 3; i++) { K.drop(b, w, { warn: 1.05, atk: { r: 74, kind: 'core', sfx: 'explosion', shakeBy: 10 } }); yield 1.1; K.wave(b, w, { at: { x: b.me.x, d: b.me.d }, r0: 80, speed: 1.4, atk: { warnT: .15 } }); yield .25; } yield K.until(...b.attacks); } },
    toy: { name: '태엽 장난', tint: '214,160,104', *run(b, w) { for (let i = 0; i < 6; i++) { let vx = (w.rng() < .5 ? -1 : 1) * 1.1, vd = -.75; B.attack(b, w, { kind: 'prank', shape: 'circle', r: 12, x: b.foe.x, d: b.foe.d, warnT: .4, liveT: 3.4, silent: i % 2 > 0, sfx: 'jump', move: (q, _, dt) => { q.x += vx * dt; q.d += vd * dt; if (Math.abs(q.x) > 1) { vx = -Math.sign(q.x) * Math.abs(vx); } if (q.d < 0) vd = Math.abs(vd); if (q.d > 1.35) vd = -Math.abs(vd); } }); yield .3; } yield K.until(...b.attacks); } },
    space: { name: '오래된 밤', tint: '200,140,255', *run(b, w) { for (let r = 0; r < 3; r++) { const cx = b.me.x, cd = b.me.d, n = 8, hole = Math.floor(w.rng() * n); for (let i = 0; i < n; i++) if (i !== hole) { const s = G.step({ x: cx, d: cd }, i / n * 2 * PI, 150); K.shot(b, w, { from: s, to: { x: cx, d: cd }, speed: 1.25, atk: { kind: 'star', solid: false, warnT: .75, silent: i > 0 } }); } yield 1.5; } yield K.until(...b.attacks); } },
  };
  K.ENERGY = { bioment: 'bio', prat: 'bio', firut: 'bio', dinosor: 'bio', greedy_earth: 'light', greedy_water: 'light', greedy_fire: 'light', greedy_air: 'light', greedy_giant: 'light', greedy_human: null, track_final: 'wave', terby: 'wave', secon: 'wave', chaicar: 'wave', log: 'water', chaiship: 'water', rescued: 'water', dolphit: 'water', dolphit_antbee: 'water', power_log: 'bolt', spanner: 'toy', spanner_antbee: 'toy', scrap: 'bolt', jener: 'heat', jener_titan: 'heat', burner: 'heat', sentry: 'heat', fimer: 'heat', flyin: 'wind', jener_fighter: 'wind', parron: 'wind', parron_antbee: 'wind', chaiplan: 'wind', skilder_error: 'core', construp: 'toy', toyrup: 'toy', dicker: 'toy', junker: 'toy', invisip: 'toy', mischet: 'toy', cube: 'toy', gravi: 'space', naro: 'space', program_max: 'bolt' };
  K.skillTurn = function* (b, w) {
    const sk = b.skill, hurt0 = b.stat.hits; if (!sk.releaseEnergyOnCast) b.energy = 0;
    b.casting = 1; b.castMove = 0; B.say(b, sk.warning || `《${sk.name}》`, b.foe.name, 1.5);
    B.pose(b, sk.chargePose || 'warn'); w.sfx('charge');
    if (sk.releaseEnergyOnCast) yield .95;
    else { w.kick(5); for (let i = 0; i < 3; i++) { b.foe.shake = 1; b.foe.flash = .1; yield .3; } }
    b.energy = 0; B.pose(b, sk.castPose || 'attack'); yield* sk.run(b, w);
    b.casting = 0; B.pose(b, sk.recoveryPose || 'hurt'); b.mem.push = 0;
    const p = b.parts.find(q => q.fault && !q.gone); B.say(b, sk.recoveryText || (hurt0 === b.stat.hits ? '하나도 맞지 않고 넘겼다. 힘이 다 빠져 비틀거린다!' : '큰 힘을 쓰고 난 뒤라 숨을 고른다.'), '', 1.6); w.sfx('power_down'); yield .7; const well = !b.def.noSkillOpen && (b.story || b.stat.hits - hurt0 <= 1 && b.castMove > .4); if (!well) { yield .3; return; } if (p && b.def.id !== 'dinosor') B.expose(b, w, p.id); else if (!p) { b.mem.bare = 2; b.opening = true; B.pose(b, 'exposed', 1); } yield .3;
  };
  // 필드의 로봇을 새 전투에 잇는다. 알아채기 전에는 저마다의 옛 버릇대로, 알아챈 뒤에는 다가와 맞닿으면 전투가 열린다
  K.field = (id, o = {}) => { const m = RW.Robots.get(id), up = m.update, R = RW.Robots; m.update = function (e, w, dt) {
    if (!e.aggro) { if (e.mem.st0 && e.state === 'idle') e.state = e.mem.st0; else if (e.state !== 'idle') e.mem.st0 = e.state; up.call(this, e, w, dt); if (o.mount && w.near(e, o.mount) && w.mode === 'play' && !w.script) { e.meetR = o.mount + 20; e.aggro = true; } w.dropHazards(e); return; }
    const p = w.player, d = U.dist(e, p); w.dropHazards(e); e.act = null; e.hidden = false; if (d > (o.far || 330)) { e.aggro = false; return; } e.z = U.approach(e.z || 0, 0, 110 * dt); if (!o.mount && !w.script && !w.dialogue && !(e.meetCd > 0)) R.go(e, w, U.ang(e, p), Math.min(e.speed || 80, 92), dt); R.face(e, w, 6, dt); if (e.meetCd > 0) e.meetCd -= dt * .01; }; };
  // 보스: 등장 장면이 끝나 싸움이 시작되는 순간 이야기 전투를 연다. on이 그 순간을 안다
  K.boss = (id, on) => { const m = RW.Robots.get(id), up = m.update; m.update = function (e, w, dt) { if (!e.repaired && !e.broken && !e.gone && (on ? on(e, w) : e.aggro)) { if (w.mode !== 'play' || w.script || w.dialogue || w.fading || w.battle) return; w.hazards = []; w.player.z = 0; e.hidden = false; RW.Battle.start(w, e, { story: true }); return; } up.call(this, e, w, dt); }; };
  // 끝나면 breakRobot 대신 정해 둔 결말 장면을 부른다
  K.ending = script => ({ onClose(b, w, k, e) { e.aggro = false; e.mem.on = false; e.mem.stage = 0; w.run(typeof script === 'function' ? script(k) : script, e); return true; } });
})(globalThis);
