// 4섹션 하늘의 로봇: 패론, 패론 앤트비, 체이플랜, 체이카
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, R = RW.Robots, S = RW.S4 = RW.S4 || {}, X = RW.Scripts, ST = RW.State, PI = Math.PI;
  const toward = (e, x, y, sp, dt) => { const d = Math.hypot(x - e.x, y - e.y); if (d < 1) return d; const k = Math.min(1, sp * dt / d); e.x += (x - e.x) * k; e.y += (y - e.y) * k; e.face = Math.atan2(y - e.y, x - e.x); return d; };
  S.toward = toward;
  // 내려앉힘(조종기)
  const landed = (e, dt) => { if (!(e.landT > 0)) return false; e.landT -= dt; e.z = U.approach(e.z, 8, 90 * dt); return true; };

  // 패론: 앉을 데가 없어 머리 위를 돈다. 졸 때 낮아지고, 그때 앉을 줄이 곁에 있으면 앉는다
  R.define('parron', {
    shape: { rad: 13, hw: 10, hh: 7 }, ghost: true, init(e) { e.z = 38; e.landable = true; e.mem = { a: 0, doze: 3, n: 0 }; e.useY = 0; },
    update(e, w, dt) {
      const m = e.mem, p = w.player; if (landed(e, dt)) return;
      if (!e.aggro) { e.z = 38 + Math.sin(w.time * 2) * 3; m.a += dt * .8; toward(e, e.home.x + Math.cos(m.a) * 46, e.home.y + Math.sin(m.a) * 30, 70, dt); if (U.dist(e, p) < 175) { e.aggro = true; w.bubble(e, '배달…', 1); w.sfx('acid_beep'); if (!w.flag('ev_parron') && RW.DIALOGUE.parron_meet && !w.temp.duel) w.run(function* (q) { q.set('ev_parron'); q.look(e.x, e.y, 1.25); yield .5; yield { say: 'parron_meet' }; }); } return; }
      if (U.dist(e.home, p) > 420 || w.temp.duel) { e.aggro = false; e.act = null; R.to(e, 'idle'); return; }
      if (e.state === 'idle') {
        m.a += dt * 1.9; m.doze += dt; e.z = U.approach(e.z, 38 + Math.sin(e.t * 5) * 2, 80 * dt); toward(e, p.x + Math.cos(m.a) * 62, p.y + Math.sin(m.a) * 44, e.speed, dt);
        if (m.doze > 9) { m.doze = 0; R.to(e, 'doze'); w.bubble(e, 'z z z', 1.2); return; }
        if (e.t > 2.3 && U.dist(e, p) < 120) { R.to(e, 'aim'); e.act = 'warn'; const a = m.dive = U.ang(e, p); e.face = a; w.hazard({ shape: 'line', x: e.x, y: e.y, x2: e.x + Math.cos(a) * 190, y2: e.y + Math.sin(a) * 190, w: 26, warn: .62, active: .4, dmg: e.atk, src: e, sfx: 'swing2' }); }
      } else if (e.state === 'aim') { if (e.t > .62) { R.to(e, 'dive'); e.act = 'attack'; } }
      else if (e.state === 'dive') { e.z = U.approach(e.z, 6, 260 * dt); e.x += Math.cos(m.dive) * 330 * dt; e.y += Math.sin(m.dive) * 330 * dt; if (e.t > .5) { R.to(e, 'low'); e.act = null; } }
      else if (e.state === 'low') { e.z = 10; if (e.t > .9) R.to(e, 'idle'); } // 배달을 마친 뒤 숨을 고른다
      else if (e.state === 'doze') { e.z = U.approach(e.z, 12, 60 * dt); const q = w.ents.find(z => z.kind === 's4_perch' && U.dist(z, e) < 104 && !w.robots('parron').some(o => o !== e && U.dist(o, z) < 24)); if (q && e.z < 24) { e.z = 12; const d = toward(e, q.x, q.y + 2, 150, dt); if (d < 3) { w.sfx('clunk'); w.fx('dust', q.x, q.y - 8, { n: 5 }); e.face = PI / 2; w.expose(e, 3.4); } return; } if (e.t > 1.6) R.to(e, 'idle'); }
    },
    onRecover(e) { R.to(e, 'idle'); e.mem.doze = 0; }, initRepaired(e) { e.z = 0; e.act = null; },
    friend(e, w, dt) { e.z = U.approach(e.z, 0, 60 * dt); const q = w.ents.find(z => z.kind === 's4_perch' && U.dist(z, e.home) < 260); if (q && U.dist(e, q) > 34) toward(e, q.x + 30, q.y + 14, 50, dt); e.face = PI / 2; e.dir = 0; },
    talk(e, w) { if (!e.repaired) return undefined; if (e.key === 'parron_pillow' && !w.flag('s4_pillow')) return { label: '말 걸기', r: 8, use: () => w.run('s4_pillow_talk', e) }; if (e.lift) return { label: '말 걸기', r: 8, use: () => w.run('s4_parron_lift', e) }; return undefined; },
  });
  X['fixed:parron'] = function* (w, e) { if (e.key === 'parron_pillow') yield { say: [{ who: '패론', text: '앉았다. …베개는 안 떨어뜨렸어. 봐, 구김 하나 없지.' }] }; else yield { say: 'parron_fixed' }; if (e.key === 'parron_pillow' && !w.flag('s4_pillow')) yield* X.s4_pillow_talk(w, e); else if (e.lift) w.toast('이 패론에게 말을 걸면 틈 너머로 데려다준다.'); };
  X['broke:parron'] = function* (w) { if (w.flag('ev_parron_broke')) return; w.set('ev_parron_broke'); yield { say: 'parron_broke' }; };
  RW.Things.define('s4_parcel_pillow', { init(e) {
    e.draw = (b, q) => {
      const x = Math.round(q.x), y = Math.round(q.y);
      b.fillStyle = '#4b4654'; b.fillRect(x - 16, y - 12, 32, 13);
      b.fillStyle = q.open ? '#d0bcc2' : '#a48b70'; b.fillRect(x - 14, y - 13, 28, 11);
      b.fillStyle = q.open ? '#e3d1c5' : '#c2a58a'; b.fillRect(x - 10, y - 13, 21, 3);
      b.fillStyle = q.open ? '#b99da8' : '#6c5d59';
      if (q.open) b.fillRect(x - 10, y - 4, 20, 1);
      else { b.fillRect(x - 1, y - 13, 2, 11); b.fillRect(x - 14, y - 8, 28, 2); }
    };
  } });
  X.s4_pillow_talk = function* (w, e) {
    const p = w.player;
    if (e && U.dist(e, p) < 23) yield* w.walk(e, p.x + 28, p.y + 7, 75, .6);
    const pillow = w.add({ kind: 's4_parcel_pillow', x: (e?.x || p.x) + 19, y: (e?.y || p.y) + 14 });
    if (e) w.look((p.x + e.x) / 2, e.y - 18, 1.28);
    yield { say: 'parron_pillow' }; w.set('s4_pillow'); pillow.open = true;
    if (w.lastScene === 'parron_pillow_done') { w.set('pillow_net'); w.remove(pillow); }
    else if (e) { w.bubble(e, 'z z z', 2); yield .65; }
    w.camTo = null; w.give('heart_screw'); w.autosave = true;
  };
  // 매달려 건너기
  S.carry = function* (w, e, x, y, sp = 150) { const p = w.player, acid = w.acid; if (acid) acid.form = 'script'; w.temp.carried = true; w.sfx('wind'); yield () => { const d = Math.hypot(x - p.x, y - p.y), k = Math.min(1, sp * RW.DT / (d || 1)); p.x += (x - p.x) * k; p.y += (y - p.y) * k; p.z = Math.min(28, p.z + 2); if (e) { e.x = p.x; e.y = p.y - 2; e.z = p.z + 30; } if (acid) { acid.x = p.x - 18; acid.y = p.y + 7; acid.z = p.z; acid.dir = p.dir; } p.safe.x = x; p.safe.y = y; return d < 3; }; p.x = x; p.y = y; p.z = 0; p.vz = 0; w.temp.carried = false; w.sfx('land'); w.fx('dust', x, y, { n: 6 }); if (acid) { acid.x = x - 20; acid.y = y; acid.z = 0; acid.form = 'walk'; acid.trail = []; } };
  X.s4_parron_lift = function* (w, e) {
    const [x, y] = e.lift; yield { say: 'parron_again' };
    const seat = yield* RW.S2.ask(w, '패론', '태워 줄까? 하나 나르고 하나 앉는 참이야.', ['부탁해', '다음에']);
    if (seat) return; w.look(x * 32, y * 32, 1); yield .5; w.camTo = null; const h = { x: e.x, y: e.y }; yield* S.carry(w, e, x * 32, y * 32); e.x = h.x; e.y = h.y; e.z = 0; };

  // 패론 앤트비: 여섯이 쐐기 모양으로 묶였다. 대장이 졸면 다 가라앉는다. 그때 다른 패론의 등을 켜 준다(셋)
  const LAMP = [[-52, 16], [52, 16], [0, 34]];
  R.define('parron_antbee', {
    shape: { rad: 34, hw: 26, hh: 14, mass: 6 }, ghost: true, init(e) { e.z = 40; e.landable = true; e.mem = { lit: [0, 0, 0], n: 0, lamps: [] }; },
    update(e, w, dt) {
      const m = e.mem, p = w.player; if (!e.aggro) { e.z = 40 + Math.sin(w.time * 2) * 3; return; }
      if (U.dist(e.home, p) > 400) { this.unlamp(e, w); e.aggro = false; e.act = null; R.to(e, 'idle'); e.x = e.home.x; e.y = e.home.y; return; }
      if (e.state === 'idle') { e.z = U.approach(e.z, 40, 80 * dt); toward(e, U.clamp(p.x, 6 * 32, 15 * 32), U.clamp(p.y - 90, 24 * 32, 34 * 32), e.speed * .7, dt); e.dir = 0; if (e.t > 1.5) { m.n++; if (m.n % 3 === 0) { R.to(e, 'doze'); w.bubble(e, 'z z z', 2); } else { R.to(e, 'aim'); e.act = 'warn'; const a = m.dive = U.ang(e, p); for (const o of [-34, 0, 34]) w.hazard({ shape: 'line', x: e.x - Math.sin(a) * o, y: e.y + Math.cos(a) * o, x2: e.x - Math.sin(a) * o + Math.cos(a) * 250, y2: e.y + Math.cos(a) * o + Math.sin(a) * 250, w: 22, warn: .85, active: .3, dmg: e.atk, src: e, silent: !!o, sfx: 'swing2' }); } } }
      else if (e.state === 'aim') { if (e.t > .85) { R.to(e, 'dive'); e.act = 'attack'; } }
      else if (e.state === 'dive') { if (e.t < .5) { e.x = U.clamp(e.x + Math.cos(m.dive) * 330 * dt, 3 * 32, 18 * 32); e.y = U.clamp(e.y + Math.sin(m.dive) * 330 * dt, 22 * 32, 37 * 32); } else e.act = null; if (e.t > 1.1) R.to(e, 'idle'); }
      else if (e.state === 'doze') {
        e.z = U.approach(e.z, 4, 60 * dt); if (e.z <= 6 && !m.lamps.length) m.lamps = LAMP.map(([x, y], i) => w.add({ kind: 's4_lamp', x: e.x + x, y: e.y + y, i, boss: e, on: !!m.lit[i], art: m.lit[i] ? 'lamp_btn_on' : 'lamp_btn' }));
        if (m.lit.every(Boolean)) { this.unlamp(e, w); m.lit = [0, 0, 0]; w.sfx('repair_done'); w.bubble(e, '교대!', 1.6); w.expose(e, 4.5); return; }
        if (e.t > 5.2) { this.unlamp(e, w); R.to(e, 'idle'); }
      }
    },
    unlamp(e) { for (const l of e.mem.lamps) l.gone = true; e.mem.lamps = []; },
    onHit(e, w) { return e.z > 24 ? { ignore: true } : { still: true }; }, onRecover(e) { R.to(e, 'idle'); }, onBroken(e) { this.unlamp(e); }, onRepaired(e) { e.mem.lamps = []; }, initRepaired(e) { e.z = 0; },
    exposedUpdate(e, w, dt) { e.z = U.approach(e.z, 0, 60 * dt); },
    friend(e, w, dt) { e.z = U.approach(e.z, 0, 40 * dt); if (U.dist(e, e.home) > 6) toward(e, e.home.x, e.home.y, 60, dt); e.dir = 0; e.face = PI / 2; },
    talk(e, w) { return e.repaired && w.flag('s4_plaza_seen') ? { label: '도착 광장으로', r: 14, use: () => w.run('s4_antbee_lift', e) } : undefined; },
  });
  RW.Things.define('s4_lamp', { init(e) { e.rad = 12; }, usable: (e, w) => e.on ? null : { label: '등 켜기', use: () => light(w, e) }, hit: (e, w) => light(w, e) });
  function light(w, e) { if (e.on) return; e.on = true; e.boss.mem.lit[e.i] = 1; e.art = 'lamp_btn_on'; w.sfx('lever'); w.fx('open', e.x, e.y - 12); w.toast(`등 ${e.boss.mem.lit.filter(Boolean).length}/3`); }
  X.s4_antbee_meet = function* (w) { const e = w.robots('parron_antbee')[0]; if (!e || e.repaired || e.broken) return; w.look(e.x, e.y - 20, 1.1); yield .7; yield { say: 'parron_antbee_meet' }; e.aggro = true; e.t = 0; };
  X['fixed:parron_antbee'] = function* (w) { yield { say: 'parron_antbee_fixed' }; w.G.hp = w.G.maxHp; w.sfx('heal'); w.fx('heal', w.player.x, w.player.y - 20); };
  X.s4_antbee_lift = function* (w, e) { yield { say: [{ who: RW.ROBOTS.parron_antbee.name, text: '바람길이다. 묶어 줄까? …농담. 이제 푸는 법도 안다.' }] }; const h = { x: e.x, y: e.y }; yield* S.carry(w, null, 34 * 32, 14 * 32, 300); e.x = h.x; e.y = h.y; };

  // 체이플랜: 겁이 나면 앞으로만 바람을 뿜는다. 낮춰서(K) 버티고 옆으로 돌아 꼬리 핀을 뽑는다
  const inWind = (e, p) => p.x > e.x + 10 && p.x < e.x + 290 && Math.abs(p.y - e.y) < 62, tail = (e, p) => p.x < e.x - 6 && U.dist(e, p) < 66;
  R.define('chaiplan', {
    shape: { rad: 26, hw: 24, hh: 12, mass: 999 }, init(e) { e.face = 0; e.dir = 3; e.holdDir = true; e.block = null; },
    update(e, w, dt) {
      const p = w.player; e.dir = 3; e.face = 0; if (!e.aggro) { if (!w.near(e, 270)) return; e.aggro = true; } if (U.dist(e, p) > 420) { e.aggro = false; e.act = null; R.to(e, 'idle'); return; }
      if (e.state === 'idle' && e.t > 1.3) { R.to(e, 'aim'); e.act = 'warn'; w.sfx('rev'); w.bubble(e, '죄송합니다!', 1); w.hazard({ shape: 'line', x: e.x + 20, y: e.y, x2: e.x + 276, y2: e.y, w: 124, warn: .85, active: .22, dmg: e.atk, src: e, sfx: 'wind' }); }
      else if (e.state === 'aim' && e.t > .85) { R.to(e, 'blow'); e.act = 'attack'; }
      else if (e.state === 'blow') { if (inWind(e, p)) S.push(w, 150, 0, dt); if (w.frame % 4 === 0) w.fx('suck', e.x + 30, e.y - 10 + (w.rng() - .5) * 90, { tx: e.x + 270, ty: e.y + (w.rng() - .5) * 110 }); if (e.t > 2.5) { R.to(e, 'idle'); e.act = null; } }
    },
    talk(e, w) { if (e.repaired) return w.flag('s4_letters_read') ? undefined : { label: '말 걸기', r: 14, use: () => w.run('s4_letters_talk', e) }; return tail(e, w.player) && !(e.exposed > 0) ? { label: '꼬리 핀 뽑기', r: 26, use: () => { w.sfx('clunk'); w.fx('spark', e.x - 24, e.y - 14, { n: 8 }); w.expose(e, 4); } } : undefined; },
    onHit(e, w) { if (e.exposed > 0) return { still: true }; if (tail(e, w.player)) return { expose: 3.5, still: true }; return { still: true }; },
    friend(e) { e.dir = 3; e.sprite = 'chaiplan_plane'; },
  });
  X.s4_chaiplan_meet = function* (w) { const e = w.robots('chaiplan')[0]; if (!e || e.repaired || e.broken) return; w.look(e.x + 60, e.y - 20, 1.2); yield .6; yield { say: 'chaiplan_meet' }; e.aggro = true; e.t = 0; };
  X['fixed:chaiplan'] = function* (w, e) {
    yield { say: 'chaiplan_fixed' };
    if (e) {
      e.sprite = 'chaiplan_plane';
      w.look(e.x + 32, e.y - 15, 1.24);
      w.sfx('rev'); yield* w.walk(e, e.x + 64, e.y, 94, .9);
    } w.look(49.8 * 32, 32 * 32, 1.1); w.sfx('wind'); yield 1.2; w.toast('프로펠러 바람이 남동섬까지 간다. 게으른 바람개비가 돈다.'); };
  X.s4_letters_talk = function* (w) {
    yield { say: 'chaiplan_letters' };
    const pick = yield* RW.S2.ask(w, '아론', '서른 장이라…', ['읽는다', '나중에']);
    if (pick) return;
    w.sfx('radio', { vol: .3 }); yield .8; yield { say: 'chaiplan_letters_done' }; w.set('s4_letters_read'); w.give('honey'); w.G.bits += 40; w.toast('40 비트 획득', 'bit'); w.autosave = true; };

  // 체이카: 뒤로만 직선 돌진한다. 모퉁이에 서 있다가 비키면 끼인다
  R.define('chaicar', {
    shape: { rad: 18, hw: 16, hh: 10, mass: 3 }, init(e) { e.holdDir = true; e.mem.a = 0; },
    update(e, w, dt) {
      const m = e.mem, p = w.player, back = a => { e.face = a; e.dir = U.dir4(-Math.cos(a), -Math.sin(a)); };
      if (!e.aggro) { if (e.state === 'idle' && e.t > 1.4) { e.t = 0; m.a = w.rng.pick([0, PI]); } back(m.a); R.go(e, w, m.a, 34, dt); if (U.dist(e, e.home) > 60) m.a = Math.abs(e.x - e.home.x) > 10 ? (e.x > e.home.x ? PI : 0) : m.a; R.notice(e, w, 150); return; }
      if (U.dist(e.home, p) > 460) { e.aggro = false; e.act = null; R.to(e, 'idle'); return; }
      if (e.state === 'idle') { back(U.ang(e, p)); if (U.dist(e, p) > 230) R.go(e, w, e.face, 60, dt); if (e.t > 1.1) { R.to(e, 'beep'); e.act = 'warn'; w.bubble(e, '삐- 삐- 삐-', .8); } }
      else if (e.state === 'beep') { if (e.t < .5) back(U.ang(e, p)); if (Math.floor(e.t * 5) !== Math.floor((e.t - dt) * 5)) w.sfx('gapped_warn'); if (e.t > .85) { R.to(e, 'dash'); e.act = 'attack'; m.hit = false; w.sfx('rev'); } }
      else if (e.state === 'dash') { const h = R.go(e, w, e.face, 270, dt); if (!m.hit && w.touch(e, e.atk, 20)) m.hit = true; if (h.x || h.y) { w.sfx('bonk'); w.kick(6); w.stop(.06); w.fx('spark', e.x + Math.cos(e.face) * 20, e.y - 12, { n: 12 }); if (m.hit) { R.to(e, 'idle'); e.act = null; e.kx = -Math.cos(e.face) * 160; e.ky = -Math.sin(e.face) * 160; } else w.expose(e, 3); return; } if (e.t > 1.3) { R.to(e, 'idle'); e.act = null; } }
    },
    onParry(e) { R.to(e, 'idle'); e.act = null; }, friend(e, w, dt) { R.roam(e, w, dt, 40, 60); e.dir = U.dir4(Math.cos(e.face), Math.sin(e.face)); },
  });
  X.s4_chaicar_meet = function* (w) { const e = w.robots('chaicar').find(q => q.key === 'chaicar_dock'); if (!e || e.repaired || e.broken) return; w.look(e.x, e.y - 10, 1.25); w.sfx('gapped_warn'); yield .6; yield { say: 'chaicar_meet' }; e.aggro = true; R.to(e, 'idle'); };
  void ST;
})(globalThis);
