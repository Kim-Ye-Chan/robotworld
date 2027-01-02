// 2섹션 바탕: 헤엄, 숨, 흡수장치, 붙잡힘, 루트 셈, 목표 글. 물건은 s2_things.js, 이야기는 s2_events.js
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, S = RW.State, P = RW.Player, DT = RW.DT, X = RW.Scripts;
  const TOP = 26, SUITS = ['diving_suit', 'super_diving_suit'];
  const ground = (w, x, y) => { const i = Math.floor(x / 32), j = Math.floor(y / 32), m = w.map; return i < 0 || j < 0 || i >= m.w || j >= m.h ? 'void' : m.ground[j * m.w + i]; };
  const keyed = (G, re) => Object.keys(G.flags).filter(k => re.test(k) && G.flags[k]);
  const S2 = RW.S2 = {
    TOP, ground, wet: n => /^(seabed|reef_low|ship_low)/.test(n),
    swimming(w, p) { const n = ground(w, p.x, p.y); return S2.wet(n) || !!w.temp.flood && n !== 'sand'; },
    hasSuit: G => !!G.flags.has_suit || SUITS.some(i => S.count(G, i) > 0),
    // 지역마다 부순 로봇의 수(되살린 것은 broke_가 꺼져 빠진다)
    region(key) { const id = key.replace(/^(broke|repaired)_/, ''); if (RW.ROBOTS[id]) return RW.ROBOTS[id].region; const m = id.match(/^s(\d)_/); return m ? { 2: 'sea', 3: 'island', 4: 'sky', 5: 'space' }[m[1]] : id.includes(':') ? 'eco' : null; },
    K: (G, region) => keyed(G, /^broke_/).filter(k => !region || S2.region(k) === region).length,
    fixedAny: (G, re) => keyed(G, new RegExp('^repaired_' + re)).length > 0,
    fixedDolphit: G => keyed(G, /^repaired_(s2_\w+#d\d|dolphit_antbee)$/).length > 0,
    fixedRescued: G => keyed(G, /^repaired_s2_\w+#rescued$/).length > 0,
    toolName: id => (RW.ITEMS[id] || {}).name || id,
    // 어디서나 불리는 준비와 한 걸음(맵 정의가 부른다)
    setup(w) {
      const f = w.G.flags; if (w.G.section === undefined || w.G.section < 2) w.G.section = 2;
      if (f.g1_checked === undefined) { f.g1_checked = 1; if (!f.acid_repaired && f.attacked_bioment && S2.K(w.G, 'eco') >= 5) f.hostile = true; }
      if (f.acid_repaired && f.met_track && !f.has_phone && /plaza|tubes|joini|museum/.test(w.map.id)) { const p = w.player; w.add({ kind: 's2_friend', name: 'track', sprite: 'track', x: p.x + 20, y: p.y + 6 }); }
      if (w.acid && f.acid_found && !f.plate_restored) w.acid.weak = true;
      w.temp.onSlow = q => { if (!q.flag('plate_restored')) q.slowT = 1.5; else { if (q.flag('acid_energy_water')) q.slowT = q.player.swim ? 6 : 4; q.temp.slowGift = q.slowT; } };
      w.temp.airSpot = { x: w.player.x, y: w.player.y };
    },
    tick(w, dt) {
      const f = w.G.flags, p = w.player, t = w.temp;
      if (t.alarm > 0) t.alarm = Math.max(0, t.alarm - dt);
      // 에너지의 덤: 초록은 감속 동안 회복, 빨강은 막기 판정, 노랑은 노출 시간
      if (w.slowT > 0 && f.plate_restored) { if (f.acid_energy_bio) { t.bio = (t.bio || 0) + dt; if (t.bio >= 1) { t.bio = 0; if (w.G.hp < w.G.maxHp) { w.G.hp++; w.pop('+1', p.x, p.y - 44, '#9df0a8'); } } } if (f.acid_energy_heat && p.guard && p.guardT >= .25 && p.guardT < .5) p.guardT = .24; }
      // 사라진 어시드: 열 숨이 지나면 알아챈다
      if (f.s2_gone && !f.met_track && w.map.id === 's2_plaza' && !w.script && !w.dialogue) { t.gone = (t.gone || 0) + dt; if (t.gone > 10 || (w.input && w.input.pressed.includes('slow'))) w.run('s2_lost_ev'); }
      S2.air(w, dt);
    },
    air(w, dt) {
      const p = w.player, t = w.temp; if (!p.swim || S2.hasSuit(w.G)) { if (!p.swim) { t.airSpot = { x: p.safe.x || p.x, y: p.safe.y || p.y }; t.air = undefined; } return; }
      t.air = (t.air === undefined ? 1 : t.air) - dt / 40; if (t.air < .3 && !t.gasp) { t.gasp = true; w.toast('숨이 모자라다. 공기 방울을 찾자.'); w.sfx('jolt_warn'); }
      if (t.air <= 0) { t.air = 1; t.gasp = false; const s = t.airSpot; w.run(function* (q) { q.fx('splash', p.x, p.y - 20); q.sfx('water'); yield .5; p.x = s.x; p.y = s.y; p.z = 0; p.fl = null; p.vx = p.vy = 0; q.snapCam(); q.toast('물살이 마지막 공기 자리로 떠밀어 주었다.'); yield .3; }); }
    },
    // 짧은 물음. 고른 번호를 돌려준다
    *ask(w, who, text, labels) { yield { say: [{ who, text, choices: labels.map(label => ({ label })) }] }; return w.lastChoice; },
    lines: (who, ...ts) => ts.map(text => ({ who, text })),
  };

  // ---- 헤엄 ----
  const strip = inp => ({ held: Object.assign({}, inp.held, { up: 0, down: 0, left: 0, right: 0, guard: 0, act: 0 }), pressed: [] });
  P.modes.s2 = function (p, w, inp) {
    // 붙잡힘: 수갑은 Space 연타, 구명줄은 시간이 지나면 풀린다
    if (p.cuff > 0) { if (inp.pressed.includes('space')) { p.cuff -= .22; w.sfx('clunk', { vol: .5 }); w.fx('splash', p.x, p.y - 16); } p.cuff -= DT * .25; p.buf = {}; w.temp.hint = p.cuff > 0 ? 'Space를 연달아 눌러 풀기' : null; inp = strip(inp); }
    if (p.drag) { const e = p.drag.e; p.drag.t -= DT; if (p.drag.t <= 0 || e.repaired || e.broken || e.exposed > 0) p.drag = null; else { const a = U.ang(p, e); if (U.dist(p, e) > 34) w.move(p, Math.cos(a) * 70 * DT, Math.sin(a) * 70 * DT, { pits: true }); p.buf = {}; inp = strip(inp); } }
    if (S2.swimming(w, p)) swim(p, w, inp); else { if (p.swim) { p.swim = false; p.fl = null; p.vz = 0; p.vx = p.vy = 0; w.sfx('water'); } P.step(p, w, inp); }
  };
  function swim(p, w, inp) {
    const G = w.G, h = inp.held; if (!p.swim) { p.swim = true; p.vx = p.vy = 0; p.fl = p.z > 0 ? .3 : null; w.sfx('water'); w.fx('splash', p.x, p.y); }
    for (const k of ['inv', 'hurtT', 'atkCd', 'skillCd']) p[k] = Math.max(0, (p[k] || 0) - DT); p.moving = false; p.pushed = null; p.vz = 0;
    if (Math.abs(p.kx) + Math.abs(p.ky) > 6) { w.move(p, p.kx * DT, p.ky * DT, { pits: p.z <= 12 }); const f = Math.exp(-7 * DT); p.kx *= f; p.ky *= f; } else p.kx = p.ky = 0;
    const tgt = w.promptTarget = P.target(w); if (P.keysOnce(p, w)) return;
    const g0 = p.guard; p.guard = !!h.guard && !p.atk && p.hurtT <= 0; p.guardT = p.guard ? (g0 ? p.guardT + DT : 0) : 9;
    if (tgt && !tgt.fix && !p.atk && (p.buf.act > 0 || (p.buf.space > 0 && !w.hostile()))) { p.buf.act = p.buf.space = 0; const a = Math.atan2(tgt.e.y - p.y, tgt.e.x - p.x); p.aim = a; p.dir = U.dir4(Math.cos(a), Math.sin(a)); tgt.use(w, tgt.e); return; }
    let fixing = false;
    if (tgt && tgt.fix && h.act && !p.atk && p.hurtT <= 0) { if (p.z > 3 && w.kindAt(p.x, p.y) !== 3) { p.z = Math.max(0, p.z - 130 * DT); p.fl = null; } else { if (p.fixing && p.fixing !== tgt.e) p.fixing.fixing = false; P.repair(p, w, tgt.e); fixing = true; } }
    if (!fixing && p.fixing) { p.fixing.fixing = false; p.fixing = null; }
    // 물의 관성: 0.35초에 걸쳐 빨라지고 느려진다
    const max = (SUITS.includes(G.armor) ? 176 : 134) + (S2.fixedDolphit(G) ? 32 : 0); let dx = (h.right ? 1 : 0) - (h.left ? 1 : 0), dy = (h.down ? 1 : 0) - (h.up ? 1 : 0); const l = Math.hypot(dx, dy);
    if (l && p.hurtT <= 0 && !fixing) { dx /= l; dy /= l; if (!p.atk) { p.aim = Math.atan2(dy, dx); const v = U.dirVec(p.dir); if (!(l > 1 && dx * v[0] + dy * v[1] > .1)) p.dir = U.dir4(dx, dy); } } else dx = dy = 0;
    const top = max * (p.guard ? .42 : p.atk ? .4 : 1) * (w.temp.speed || 1), k = max / .35 * DT; p.vx = U.approach(p.vx || 0, dx * top, k); p.vy = U.approach(p.vy || 0, dy * top, k);
    if (Math.abs(p.vx) + Math.abs(p.vy) > 2) { const ox = p.x, oy = p.y, hit = w.move(p, p.vx * DT, p.vy * DT, { pits: p.z <= 12, slip: true }); if (hit.x) p.vx = 0; if (hit.y) p.vy = 0; p.pushed = hit.x || hit.y; p.moving = !!l; const m = Math.hypot(p.x - ox, p.y - oy), s0 = Math.floor(p.stride / 44); p.stride += m; if (Math.floor(p.stride / 44) !== s0) { w.fx('bubble', p.x, p.y - 20 - p.z); w.sfx('water', { vol: .18, pitch: 1.3 }); } }
    // 떠오르기: 1.2초 떠 있고 1.5초에 걸쳐 가라앉는다
    if (p.z <= 2 && !p.atk && !fixing && p.hurtT <= 0 && P.take(p, 'space')) { p.fl = 0; w.sfx('water', { pitch: 1.2 }); w.fx('splash', p.x, p.y); for (const e of w.ents) if (e.kind === 'robot') { const m = RW.Robots.get(e.id); if (m.onJump) m.onJump(e, w); } }
    const over = w.kindAt(p.x, p.y) === 3; if (over && p.fl === null || over && p.fl === undefined) p.fl = .3;
    if (p.fl !== null && p.fl !== undefined) { p.fl += DT; if (over && p.fl > 1.2) p.fl = 1.2; const t = p.fl; p.z = t < .3 ? Math.max(p.z, TOP * t / .3) : t < 1.2 ? TOP : TOP * (1 - (t - 1.2) / 1.5); if (t >= 2.7) { p.z = 0; p.fl = null; } } else if (p.z > 0) p.z = Math.max(0, p.z - 60 * DT);
    if (!over && !w.blocked(p.x, p.y, 13, 11, true)) { p.safe.x = p.x; p.safe.y = p.y; }
    if (!p.atk && p.atkCd <= 0 && p.hurtT <= 0 && !fixing && p.buf.attack > 0 && G.weapon) { p.buf.attack = 0; p.guard = false; if (!(w.temp.onAttack && w.temp.onAttack(w, p))) { const hits = RW.ITEMS[G.weapon].hits || 1; p.atk = { t: 0, hits, dur: hits > 1 ? .5 : .36, done: [new Set(), new Set()], n: 0 }; p.swings++; w.sfx('swing', { pitch: .8 }); w.emit({ swing: true, ang: p.aim }); } }
    if (p.atk) P.swing(p, w);
  }
  // 고친 레스쿠드는 물속에서 쓰러지는 아론을 한 번 끌어올린다(맵마다)
  const hurt0 = RW.World.prototype.hurtPlayer;
  RW.World.prototype.hurtPlayer = function (...a) { const r = hurt0.apply(this, a), p = this.player; if (this.mode === 'dead' && p.swim && !this.temp.rescuedOnce && S2.fixedRescued(this.G)) { this.temp.rescuedOnce = true; this.mode = 'play'; this.G.hp = Math.ceil(this.G.maxHp / 2); p.inv = 2; this.hazards = []; this.sfx('heal'); this.fx('heal', p.x, p.y - 20); this.toast(`${RW.ROBOTS.rescued.name}의 구명줄이 끌어올려 주었다.`); } return r; };
  // 노란 에너지: 고장이 조금 더 오래 열려 있다
  const expose0 = RW.World.prototype.expose; RW.World.prototype.expose = function (e, sec) { return expose0.call(this, e, sec + (this.acid && this.flag('acid_energy_light') ? .5 : 0)); };

  // ---- 흡수장치: L을 누르는 동안 빨아들이고, 놓으면 담은 것을 뿜는다 ----
  RW.Tools.define('pump', { use(w, p) { if (w.temp.pumping) return; w.temp.pumping = true; w.add({ kind: 's2_pump', x: p.x, y: p.y, hold: .22 }); w.sfx('boss_pull', { vol: .5, pitch: 1.6 }); } });
  const REACH = 132;
  RW.Things.define('s2_pump', {
    init(e) { e.draw = (b, q, w) => { const p = w.player, c = Math.cos(p.aim), s = Math.sin(p.aim); b.strokeStyle = 'rgba(170,225,255,.55)'; b.lineWidth = 2; for (let i = 0; i < 4; i++) { const k = 1 - ((w.time * 2.4 + i / 4) % 1), r = 20 + k * REACH * .8, o = 4 + 14 * k; b.beginPath(); b.moveTo(p.x + c * r - s * o, p.y - 16 - p.z + s * r + c * o); b.lineTo(p.x + c * r + s * o, p.y - 16 - p.z + s * r - c * o); b.stroke(); } }; },
    update(e, w, dt) {
      const p = w.player, held = !!(w.input && w.input.held.tool); e.x = p.x; e.y = p.y; e.hold -= dt; p.pumpT = w.time;
      const near = q => { const d = U.dist(p, q); return d < REACH + (q.rad || 10) && (d < 40 || Math.abs(U.adiff(p.aim, U.ang(p, q))) < (d < 90 ? 1.15 : .55)); }, target = () => w.ents.some(q => { const m = RW.Things.get(q.kind); return m && m.suck && !q.gone && near(q); });
      if ((held || e.hold > 0) && p.hurtT <= 0) {
        // 물이 가득 찬 채로 빨아들일 것 앞에 서면, 물은 버리고 그것부터 빨아들인다. 모래가 들었으면 까닭을 말해 준다
        if (p.tank && target()) { if (p.tank.kind === 'water') p.tank = null; else if (!e.told) { e.told = true; w.toast('흡수장치가 가득 찼다. L을 놓으면 뿜어낸다.', 'pump'); w.sfx('ui_no'); } }
        if (!p.tank) {
          let best = null, bd = 1e9; for (const q of w.ents) { const m = RW.Things.get(q.kind) || (q.kind === 'robot' ? RW.Robots.get(q.id) : null); if (m && m.suck && !q.gone && near(q)) { const d = U.dist(p, q); if (d < bd) { bd = d; best = [q, m]; } } }
          if (best) { const got = best[1].suck(best[0], w, dt, p); if (got) { p.tank = got; w.sfx('pickup'); w.fx('splash', p.x + Math.cos(p.aim) * 18, p.y - 8); } if (Math.floor(w.time * 9) !== Math.floor((w.time - dt) * 9)) w.fx('suck', best[0].x, best[0].y, { tx: p.x, ty: p.y - 12 }); }
          else { let wet = false; for (let r = 24; r < 110 && !wet; r += 18) { const x = p.x + Math.cos(p.aim) * r, y = p.y + Math.sin(p.aim) * r; wet = w.kindAt(x, y) === 2 || S2.wet(ground(w, x, y)); } if (wet || p.swim) { e.w = (e.w || 0) + dt; if (e.w > .35) { p.tank = { kind: 'water' }; w.sfx('water'); } } }
        } return;
      }
      e.gone = true; w.temp.pumping = false; const load = p.tank; p.tank = null; if (!load) { w.sfx('dust', { vol: .5 }); return; }
      w.sfx('water_flow'); w.fx('splash', p.x + Math.cos(p.aim) * 22, p.y - 10); p.toolCd = .15; w.add({ kind: 's2_shot', x: p.x + Math.cos(p.aim) * 16, y: p.y + Math.sin(p.aim) * 16, ang: p.aim, life: .44, load });
    },
  });
  RW.Things.define('s2_shot', {
    init(e) { e.z = 14; e.draw = (b, q) => { b.fillStyle = q.load.kind === 'sand' ? '#c9a66a' : '#7cc7f2'; for (let i = 0; i < 5; i++) b.fillRect(Math.round(q.x - Math.cos(q.ang) * i * 6 + (i % 2) * 3), Math.round(q.y - 14 - Math.sin(q.ang) * i * 6 - (i % 3)), 6 - i, 6 - i); b.fillStyle = '#e8f8ff'; b.fillRect(Math.round(q.x), Math.round(q.y - 15), 3, 3); }; },
    update(e, w, dt) {
      const v = 300 * dt; e.life -= dt; e.x += Math.cos(e.ang) * v; e.y += Math.sin(e.ang) * v;
      for (const q of w.ents) { const m = RW.Things.get(q.kind); if (m && m.soak && !q.gone && U.dist(q, e) < (q.rad || 14) + 14) { m.soak(q, w, e); e.gone = true; w.fx('splash', e.x, e.y - 8); return; } }
      for (const q of w.robots()) if (!q.hidden && !q.repaired && !q.broken && U.dist(q, e) < (q.rad || 14) + 10) { const m = RW.Robots.get(q.id); e.gone = true; w.fx('splash', e.x, e.y - 8); if (m.soak) m.soak(q, w, e); else if ((q.mass || 1) < 50) { q.kx = Math.cos(e.ang) * 190; q.ky = Math.sin(e.ang) * 190; } return; }
      if (e.life <= 0 || w.kindAt(e.x, e.y) === 1) { e.gone = true; w.fx('splash', e.x, e.y); if (e.load.kind === 'puddle' && w.kindAt(e.x, e.y) === 0 && !S2.wet(ground(w, e.x, e.y))) w.add({ kind: 's2_puddle', x: e.x, y: e.y }); }
    },
  });

  // ---- 목표 글 ----
  const o0 = RW.Objective;
  RW.Objective = G => {
    const f = G.flags; if ((G.section || 1) !== 2) return o0 ? o0(G) : ''; const A = f.acid_repaired;
    if (f.greedy_water_done || f.power_log_done) return '부두의 잠수함을 탄다.';
    if (!f.met_track) return f.s2_gone ? '어시드가 보이지 않는다. 광장을 찾아본다.' : '수중도시를 둘러본다.';
    if (!f.seen_s2_joini) return A ? '발자국을 따라 53번 통로로 간다.' : '53번 통로를 지나 택시를 탄다.';
    if (A && !f.acid_found) return '조이니호 마을 가운데의 뱃머리로 간다.';
    if (!f.seen_s2_bubble) return '마을 동쪽 역에서 수중기차를 탄다.';
    if (!f.has_suit && !f.seen_s2_checkpoint) return '공기방울 마을의 택시로 먼바다에 나간다.';
    if (f.repaired_log && !f.ev_log_home) return '로그의 집에서 하룻밤 쉰다.'; if (!f.has_suit) return f.hostile ? '검문소 문고리에 걸린 것을 본다.' : '바다 검문소의 로봇을 상대한다.';
    if (!f.plate_done) return A ? '가라앉은 배에서 어시드의 기억판을 찾는다. 바다 북동쪽.' : '가라앉은 배에서 잠수함 밸브를 찾는다. 바다 북동쪽.';
    if (f.hostile) return '바다 북서쪽 부표에 불빛이 있다.';
    if (A && !f.plate_restored) return '마을 동쪽 정비소로 기억판을 가져간다.';
    return '정비소 남쪽 부두로 간다.';
  };
  void X;
})(globalThis);
