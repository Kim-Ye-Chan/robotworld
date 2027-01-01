// 플라인의 결투와 우정, 제네르의 전투기(정의 루트). 무대는 미데어랜드 전망대
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, R = RW.Robots, S = RW.S4 = RW.S4 || {}, X = RW.Scripts, PI = Math.PI, T = 32;
  const A = S.arena = { x0: 18.6 * T, x1: 41.4 * T, y0: 3 * T, y1: 13 * T }, inside = p => p.x > 17.6 * T && p.x < 42.4 * T && p.y > 2 * T && p.y < 13.4 * T;
  const cx = x => U.clamp(x, A.x0 + 20, A.x1 - 20);
  S.flyinWaitAtRail = e => { e.x = 31 * T; e.y = 2.97 * T; e.z = 2; e.dir = 1; e.rowAnim = 'sit'; e.railSeated = true; };
  X.s4_wheels_advice = function* (w) {
    const f = w.G.flags, lines = [];
    if (f.s4_wind_gate || f.s4_laundry && (f.repaired_chaiplan || w.find('s4_mill', 'south')?.on)) {
      lines.push(f.s4_wind_gate ? '셋 다 돌아! 문도 열렸어. 나 먼저… 아니, 같이 가자.' : '지금 셋 다 돌아. 바람이 멎기 전에 문으로 가자!');
    } else {
      if (!f.s4_laundry) lines.push('동쪽 바람개비에 빨래가 걸렸어. 밑에 집게가 셋 있어.');
      if (!f.repaired_chaiplan) lines.push('남쪽 건 손으로 돌리면 잠깐 돌아. 체이플랜이 고쳐지면 바람을 보내 줄 수 있어.');
    }
    yield { say: lines.map(text => ({ who: '플라인', text })) };
  };
  S.beginDuel = (w, e) => { w.temp.duel = true; e.mem = { n: 0, fixes: 0, side: -1 }; e.aggro = true; e.calm = false; R.to(e, 'swoop'); w.emit({ music: 'boss_track' }); w.entry = { map: w.map.id, spawn: { x: 31.5 * T, y: 17.6 * T, dir: 1 } }; };
  const endDuel = w => { w.temp.duel = false; w.hazards = []; w.emit({ music: 'midair' }); };

  R.define('flyin', {
    shape: { rad: 20, hw: 14, hh: 8 }, ghost: true, init(e) { e.z = 60; e.state = 'wait'; e.mem = { n: 0, fixes: 0, side: -1 }; },
    update(e, w, dt) {
      const m = e.mem, p = w.player; e.rowAnim = null;
      if (e.state === 'greet') { if (e.tourPose) { if (e.tourPose === 'rail') e.rowAnim = 'sit'; return; } e.z = U.approach(e.z, 10 + Math.sin(w.time * 3) * 2, 90 * dt); S.toward(e, cx(p.x + 74), U.clamp(p.y - 12, A.y0, A.y1), U.dist(e, p) > 60 ? 90 : 0, dt); R.face(e, w); return; }
      if (e.state === 'wait') { e.z = 46 + Math.sin(w.time * 2) * 4; if (inside(p) && !w.script) { if (w.flag('ev_flyin_meet')) { w.bubble(e, '안, 안내 말씀 드립니다!', 1.4); S.beginDuel(w, e); } else R.to(e, 'greet'); } return; }
      if (!w.temp.duel) return;
      if (e.state === 'swoop') { e.act = null; e.z = U.approach(e.z, 34, 120 * dt); const y = m.side < 0 ? A.y0 - 34 : A.y1 + 26, d = S.toward(e, cx(p.x), y, 520, dt); e.face = m.side < 0 ? PI / 2 : -PI / 2; if (d < 8 && e.t > .45) { R.to(e, 'aim'); e.act = 'warn'; m.x = e.x; w.hazard({ shape: 'line', x: e.x, y: A.y0 - 30, x2: e.x, y2: A.y1 + 10, w: 92, warn: .62, active: .3, dmg: e.atk, src: e, sfx: 'swing2' }); } }
      else if (e.state === 'aim') { if (e.t > .62) { R.to(e, 'dash'); e.act = 'attack'; } }
      else if (e.state === 'dash') { e.z = 10; const to = m.side < 0 ? A.y1 + 26 : A.y0 - 34; if (S.toward(e, m.x, to, 860, dt) < 12) { m.side = -m.side; m.n++; e.act = null; R.to(e, m.n % 3 === 0 ? 'perch' : m.n % 3 === 2 ? 'blade' : 'swoop'); if (e.state === 'blade') this.blade(e, w); } }
      else if (e.state === 'blade') { e.z = 34; if (e.t < .5) e.act = 'warn'; else e.act = 'attack'; if (e.t > 1.15) { e.act = null; R.to(e, 'swoop'); } }
      else if (e.state === 'perch') { // 난간에 앉아 숨을 고른다
        if (m.px === undefined) { m.px = cx(p.x + (p.x > 30 * T ? -130 : 130)); m.py = A.y0 + 10; } e.z = U.approach(e.z, 6, 60 * dt); if (S.toward(e, m.px, m.py, 260, dt) < 3) { m.px = undefined; R.to(e, 'sit'); e.dir = 0; w.sfx('creak', { vol: .4 }); if (!w.flag('ev_flyin_rest')) { w.set('ev_flyin_rest'); w.run(function* () { w.look(e.x, e.y, 1.3); yield .4; yield { say: 's4_flyin_rest' }; w.toast('K를 누른 채 걸으면 천천히 다가간다.'); }); } } }
      else if (e.state === 'sit') {
        e.rowAnim = 'sit'; e.dir = 0; e.face = PI / 2; e.z = 6; const d = U.dist(e, p); if (d < 170 && p.moving && !p.guard && p.z <= 0 || d < 170 && p.z > 0) { m.run = (m.run || 0) + dt; } if (m.run > .22) { m.run = 0; w.bubble(e, '뛰지 마!', 1.2); if (!w.flag('ev_flyin_run')) { w.set('ev_flyin_run'); w.run(function* () { yield { say: 's4_flyin_run' }; }); } R.to(e, 'swoop'); return; }
        if (d < 48) { m.run = 0; w.expose(e, 5); return; } if (e.t > 6) { m.run = 0; R.to(e, 'swoop'); }
      }
    },
    blade(e, w) { const p = w.player, x = cx(p.x); for (const o of [-88, 0, 88]) w.hazard({ shape: 'line', x: x + o, y: A.y0 - 20, x2: x + o, y2: A.y1, w: 26, warn: .55, active: .22, dmg: e.atk - 2, src: e, silent: !!o, sfx: 'wind' }); },
    // 두 번 고쳐야 바늘이 움직인다
    exposedUpdate(e, w) { const m = e.mem; e.rowAnim = 'sit'; e.dir = 0; e.z = 4; if (m.fixes < 1 && e.fix >= .93) { m.fixes = 1; e.fix = 0; e.fixing = false; w.player.fixing = null; e.exposed = .01; w.sfx('repair_done', { vol: .6 }); w.fx('repaired', e.x, e.y - 24); w.stop(.08); w.bubble(e, '바늘이… 움직였나?', 1.8); } },
    onRecover(e) { e.rowAnim = null; e.act = null; R.to(e, 'swoop'); },
    onHit(e, w) {
      if (e.state === 'greet' || e.state === 'wait') { if (e.state === 'greet' && !w.script) w.run(w.flag('hostile') ? 's4_flyin_attack' : 's4_flyin_hit', e); return { ignore: true }; }
      return e.z > 24 ? { ignore: true } : { still: true };
    },
    talk(e, w) { if (e.repaired && w.flag('s4_rail_pending') && w.map.id === 's4_midair') return { label: '옆에 앉는다', r: 17, use: () => w.run('s4_flyin_rail', e) }; if (e.repaired) return w.temp.flyinCtl || w.temp.boss ? null : { label: '말 걸기', r: 8, use: () => w.run('s4_flyin_chat', e) }; return e.state === 'greet' ? { label: '말 걸기', r: 26, use: () => w.run('s4_flyin_meet', e) } : null; },
    initRepaired(e, w) { e.rowAnim = null; e.z = 24; void w; },
    // 안내: 아론 곁에서 떠다닌다
    friend(e, w, dt) { if (w.temp.flyinCtl) return; if (w.flag('s4_rail_pending') && w.map.id === 's4_midair') { S.flyinWaitAtRail(e); return; } const p = w.player, b = w.flag('s4_said_bye'); e.rowAnim = null; e.z = 24 + Math.sin(w.time * 2.4) * 4; if (b) { R.face(e, w); return; } const d = U.dist(e, p); if (d > 420) { e.x = p.x - 50; e.y = p.y - 30; } else if (d > 74) S.toward(e, p.x, p.y, d > 150 ? 210 : 110, dt); else R.face(e, w); },
  });

  // ---- 만남 ----
  X.s4_drink = function* (w) {
    const p = w.player; w.sfx('water'); if (w.G.hp < w.G.maxHp) { w.G.hp = w.G.maxHp; w.fx('heal', p.x, p.y - 20); w.sfx('heal'); } if (w.flag('ev_s4_drink')) { w.toast('구름 맛 물 한 컵. 생명력이 가득하다.'); return; }
    w.set('ev_s4_drink'); yield { say: 's4_thirst' }; const e = w.spawn('flyin', cx(p.x + 90), A.y0 + 20); e.z = 190; e.state = 'greet'; w.look(p.x + 50, p.y - 50, 1.15); w.sfx('wind'); yield 1; e.z = 90; if (RW.State.count(w.G, 'invitation')) yield { say: 's4_flyin_invited' };
  };
  X.s4_flyin_meet = function* (w, e) { w.look((e.x + w.player.x) / 2, e.y - 10, 1.3); yield { say: 's4_flyin_meet' }; w.set('ev_flyin_meet'); if (w.flag('hostile')) { w.set('hostile', false); } w.toast('좌우로 피한다. 세 번 지나가면 난간에 앉아 숨을 고른다.'); S.beginDuel(w, e); };
  X.s4_flyin_hit = function* (w, e) { yield { say: [{ who: RW.ROBOTS.flyin.name, text: '아, 역시 먼저 하는 거야? 그럼 나도, 나도 지금 할게!' }] }; w.set('ev_flyin_meet'); S.beginDuel(w, e); };
  X['fixed:flyin'] = function* (w, e) {
    endDuel(w); w.set('s4_flyin_friend'); w.temp.flyinCtl = true;
    const rail = w.map.id === 's4_midair';
    if (rail) w.set('s4_rail_pending');
    w.look(e.x - 20, e.y - 12, 1.3);
    yield { say: 's4_flyin_end' };
    if (rail) {
      let t = 0; const from = { x: e.x, y: e.y };
      w.sfx('wind', { vol: .32 });
      yield () => {
        t = Math.min(1, t + RW.DT / 1.15);
        e.dir = 1; e.x = U.lerp(from.x, 31 * T, t); e.y = U.lerp(from.y, 2.97 * T, t);
        e.z = 2 + 21 * Math.sin(t * PI); return t >= 1;
      };
      S.flyinWaitAtRail(e); w.sfx('creak');
      w.toast('북쪽 난간으로 걸어가 플라인 옆에 앉을 수 있다.');
    } else yield* X.s4_wheels_advice(w);
    w.temp.flyinCtl = false; w.camTo = null; w.autosave = true;
  };
  X.s4_flyin_rail = function* (w, e) {
    const p = w.player;
    w.temp.flyinCtl = true; w.temp.dialogueBottom = true;
    yield* w.walk(p, e.x - 34, e.y + 4, 105, 1.5);
    p.dir = 1; p.sceneSeat = true; w.sfx('creak');
    w.look(e.x - 17, e.y - 24, 1.55);
    yield { say: 's4_flyin_rail' };
    w.look(e.x + 37, e.y - 112, 1.45); yield 1.3;
    p.sceneSeat = false; p.dir = 0; e.railSeated = false; w.set('s4_rail_pending', false);
    w.temp.flyinCtl = false; w.temp.dialogueBottom = false; w.camTo = null;
    yield* X.s4_wheels_advice(w); w.autosave = true;
  };
  X['broke:flyin'] = function* (w, e) { endDuel(w); w.look(e.x, e.y, 1.4); yield { say: 's4_flyin_broke' }; w.autosave = true; };
  X.s4_flyin_chat = function* (w) {
    if (w.flag('s4_said_bye')) {
      yield { say: [{ who: '플라인', text: '천이백. 천이백십. 아론, 나 지금 천이백십이야. 다리가 떨리는데 정확해.' }] };
    } else yield* X.s4_wheels_advice(w);
  };

  // ---- 정의 루트 ---- 제네르가 대신 맞고 전투기에 오른다
  X.s4_flyin_attack = function* (w, e) {
    const p = w.player; w.sfx('laser'); w.kick(6); const j = w.add({ kind: 'npc', sprite: 'jener', name: 'jener', x: e.x + (p.x - e.x) * .5, y: e.y + 6, dir: U.dir4(p.x - e.x, p.y - e.y), talk: null }); j.dir = p.x < e.x ? 2 : 3; w.fx('explode', j.x, j.y - 20); w.look(j.x, j.y - 10, 1.35); yield .4; yield { say: 's4_flyin_attack' }; w.set('attacked_flyin');
    let t = 0; w.sfx('wind'); yield () => { t += RW.DT; e.z += 150 * RW.DT; e.x += 60 * RW.DT; return t > 1.3; }; e.gone = true; j.gone = true; yield .4; const f = w.spawn('jener_fighter', 30 * T, 4 * T); f.z = 60; w.look(30 * T, 6 * T, 1); w.sfx('charge'); yield { say: 's4_fighter_intro' }; S.beginFighter(w, f); w.autosave = true;
  };
  S.beginFighter = (w, e) => { w.temp.duel = true; e.aggro = true; e.mem = { n: 0 }; R.to(e, 'idle'); w.entry = { map: w.map.id, spawn: { x: 31.5 * T, y: 17.6 * T, dir: 1 } }; w.emit({ music: 'boss_genre' }); };
  R.define('jener_fighter', {
    shape: { rad: 34, hw: 26, hh: 14, mass: 8 }, ghost: true, init(e) { e.z = 60; e.state = 'wait'; e.landable = true; },
    update(e, w, dt) {
      const m = e.mem, p = w.player, half = e.hp <= e.maxHp / 2; if (e.state === 'wait') { if (inside(p) && !w.script) S.beginFighter(w, e); return; }
      if (e.state !== 'low') e.z = U.approach(e.z, 56, 70 * dt);
      if (e.state === 'idle') { e.act = null; S.toward(e, 30 * T, 3.4 * T, 220, dt); e.dir = 0; if (e.t > .8) { m.n++; const k = m.n % 3; if (k === 1) this.strafe(e, w); else if (k === 2) this.bombs(e, w); else { R.to(e, 'gale'); e.act = 'warn'; m.wx = p.x > 30 * T ? -1 : 1; m.beat = 0; w.sfx('wind'); w.bubble(e, m.wx > 0 ? '바람, 동쪽으로' : '바람, 서쪽으로', 1.2); } } }
      else if (e.state === 'strafe') { if (e.t > .8 && e.t < 1.5) { e.act = 'attack'; const k = (e.t - .8) / .7; e.x = U.lerp(m.wx > 0 ? A.x0 - 60 : A.x1 + 60, m.wx > 0 ? A.x1 + 60 : A.x0 - 60, k); e.y = m.ly; e.dir = m.wx > 0 ? 3 : 2; } if (e.t > 1.7) R.to(e, 'idle'); }
      else if (e.state === 'bombs') { S.toward(e, p.x, A.y0, 160, dt); e.dir = 0; if (e.t > 2.5) R.to(e, 'idle'); }
      else if (e.state === 'gale') { // 넘겨받은 바람. 쓰고 나면 균형을 잃는다
        if (e.t > .7) { e.act = 'attack'; S.push(w, m.wx * 128, 0, dt); if (w.frame % 3 === 0) w.fx('suck', p.x - m.wx * 200, p.y + (w.rng() - .5) * 200, { tx: p.x + m.wx * 120, ty: p.y + (w.rng() - .5) * 160 }); if (half && e.t > 1.4 && !m.beat) { m.beat = 1; this.lines(e, w, .85); } } if (e.t > 3.7) { R.to(e, 'low'); e.act = 'exposed'; m.gx = cx(p.x); w.sfx('power_down'); w.bubble(e, '…가볍군', 1.2); } }
      else if (e.state === 'low') { e.act = 'exposed'; e.dir = 0; e.z = U.approach(e.z, 6, 120 * dt); S.toward(e, m.gx, U.clamp(p.y - 40, A.y0 + 30, A.y1 - 20), e.t < .5 ? 330 : 0, dt); if (e.t > 3.1) { e.act = null; R.to(e, 'idle'); } }
    },
    lines(e, w, warn) { const p = w.player; for (const o of [0, -74, 74]) w.hazard({ shape: 'line', x: A.x0 - 20, y: p.y + o, x2: A.x1 + 20, y2: p.y + o, w: 30, warn: warn + Math.abs(o) / 400, active: .3, dmg: e.atk, src: e, silent: !!o, sfx: 'laser' }); },
    strafe(e, w) { const m = e.mem; R.to(e, 'strafe'); e.act = 'warn'; m.wx = w.player.x > 30 * T ? 1 : -1; m.ly = w.player.y; this.lines(e, w, .82); },
    bombs(e, w) { R.to(e, 'bombs'); e.act = 'warn'; const p = w.player; w.sfx('throw'); for (let i = 0; i < 5; i++) w.hazard({ shape: 'circle', kind: 'bomb', x: p.x, y: p.y, r: 40, warn: .92 + i * .34, active: .14, dmg: e.atk - 1, src: e, sfx: 'explode', shakeBy: 5, silent: i > 0, follow: h => { if (h.warn > .9) { h.x = cx(p.x); h.y = U.clamp(p.y, A.y0, A.y1); } }, onActive: h => w.fx('explode', h.x, h.y) }); },
    onHit(e, w, h) { if (e.state !== 'low') return { ignore: true }; return { dmg: Math.max(14, h.dmg * 2), still: true }; },
  });
  X['broke:jener_fighter'] = function* (w, e) { w.temp.duel = false; w.hazards = []; w.look(e.x, e.y, 1.2); let t = 0; w.sfx('power_down'); yield () => { t += RW.DT; e.y += 26 * RW.DT; e.z = Math.max(0, e.z - 20 * RW.DT); return t > 1.4; }; e.gone = true; w.set('fighter_done'); yield { say: 's4_fighter_end' }; w.emit({ music: null }); w.autosave = true; w.reload(); };
})(globalThis);
