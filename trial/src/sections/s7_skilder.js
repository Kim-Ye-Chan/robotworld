// 옥상의 스킬더. 겹쳐 보이는 두 모습 가운데 앞의 것은 1초 뒤 진짜가 할 일을 먼저 보여 준다(속임수가 아니라 예고).
// 도장이 내려온 뒤 1초 동안 떨리는 손을 붙잡을 수 있다. 때리지 않아도 끝까지 간다.
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, R = RW.Robots, X = RW.Scripts, H = RW.S7, T = 32;
  const GX = 3 * T, GY = 4 * T, CW = 4 * T, CH = 3 * T, NX = 6, NY = 5, SAFE = [20, 14, 9]; // 서른 칸: 6×5
  const cell = q => U.clamp(Math.floor((q.x - GX) / CW), 0, NX - 1) + U.clamp(Math.floor((q.y - GY) / CH), 0, NY - 1) * NX;
  const mid = i => ({ x: GX + (i % NX + .5) * CW, y: GY + (Math.floor(i / NX) + .5) * CH });
  // 아론이 선 칸에서 번져 나가 늘 서로 이어진 안전한 칸들을 고른다
  H.safeCells = (from, n, rng) => { const s = new Set([from]); while (s.size < n) { const edge = []; for (const i of s) { const x = i % NX, y = (i - x) / NX; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (x + a >= 0 && x + a < NX && y + b >= 0 && y + b < NY && !s.has(i + a + b * NX)) edge.push(i + a + b * NX); } s.add(edge[Math.floor(rng() * edge.length)]); } return s; };
  const phase = e => (e.mem.phase || 1) - 1;

  R.define('skilder_error', {
    shape: { rad: 20, hw: 16, hh: 9, mass: 40 }, ghost: true, init(e) { e.mem = { on: false, phase: 1, holds: 0, n: 0 }; e.useMana = 0; },
    onHit(e) { return e.mem.on ? { still: true } : { ignore: true }; },
    update(e, w, dt) {
      const m = e.mem, p = w.player; if (!m.on) return; e.aggro = true; const want = e.hp > e.maxHp * .667 ? 1 : e.hp > e.maxHp * .334 ? 2 : 3; if (want > m.phase) this.next(e, w, want);
      const sp = 1 - .12 * phase(e); if (e.state === 'idle') { e.act = null; R.face(e, w, 6, dt); if (U.dist(e, p) > 90) R.go(e, w, U.ang(e, p), e.speed * .5, dt); if (e.t > .8 * sp) { m.n++; if (m.n % 4 === 1) this.ban(e, w); else this.plan(e, w); } }
      else if (e.state === 'core') { e.act = e.t < 1 ? 'warn' : 'attack'; if (e.t > 1.5) R.to(e, 'idle'); }
      else if (e.state === 'follow') { // 앞의 모습이 간 길을 1초 늦게 그대로 간다
        const q = m.go; if (e.t < 1) { e.act = 'warn'; e.dir = m.ghost ? m.ghost.dir : 0; const k = Math.max(0, (e.t - .45) / .55); e.x = U.lerp(q.x0, q.x, k); e.y = U.lerp(q.y0, q.y, k); e.moving = k > 0; } else { R.to(e, 'stamped'); e.act = 'attack'; m.grab = true; } }
      else if (e.state === 'stamped') { if (e.t > .35) e.act = 'exposed'; if (e.t > 1.5) { e.act = null; m.grab = false; R.to(e, 'idle'); } }
    },
    // 도장: 앞의 모습이 먼저 자리로 가서 찍는 시늉을 하고, 바닥에 5×3칸 자국이 보인다
    plan(e, w) {
      const m = e.mem, p = w.player, miss = m.n % 4 === 0, a = w.rng() * 6.28, off = miss ? 110 : 0, x = U.clamp(p.x + Math.cos(a) * off, GX + 60, GX + NX * CW - 60), y = U.clamp(p.y + Math.sin(a) * off, GY + 40, GY + NY * CH - 30);
      const gx = x, gy = Math.max(GY + 6, y - 62); m.go = { x0: e.x, y0: e.y, x: gx, y: gy }; R.to(e, 'follow'); e.act = 'warn'; m.ghost = w.add({ kind: 's7_double', of: e, x: e.x, y: e.y, tx: gx, ty: gy, life: 1, dir: 0 }); w.sfx('boss_throw', { vol: .5 });
      w.hazard({ shape: 'rect', kind: 'stamp', x, y, hw: 80, hh: 48, warn: 1, active: .1, dmg: e.atk, src: e, sfx: 'boss_slam', shakeBy: 8, onActive: h => { w.fx('dust', h.x, h.y, { n: 20 }); w.add({ kind: 's7_mark', x: h.x, y: h.y, ok: miss }); if (miss) { for (const c of w.ents) if (c.kind === 's7_ban' && Math.abs(c.x - h.x) < 80 + CW / 2 && Math.abs(c.y - h.y) < 48 + CH / 2) c.life = Math.min(c.life, c.t + .3); } else if (w.ents.filter(q => q.kind === 's7_shade').length < 2) w.add({ kind: 's7_shade', x: h.x, y: h.y, src: e }); } });
    },
    // 핵 에너지: 바닥 칸을 막는다. 단계가 오를수록 안전한 칸이 준다
    ban(e, w) { for (const q of w.ents) if (q.kind === 's7_ban') q.gone = true; const ok = H.safeCells(cell(w.player), SAFE[phase(e)], w.rng); R.to(e, 'core'); w.sfx('charge'); for (let i = 0; i < NX * NY; i++) if (!ok.has(i)) { const c = mid(i); w.add({ kind: 's7_ban', x: c.x, y: c.y, life: 8.5, src: e }); } },
    next(e, w, n) { const m = e.mem; m.phase = n; m.holds = 0; m.n = 0; m.grab = false; w.hazards = []; for (const q of w.ents) if (/^s7_(ban|shade|double)$/.test(q.kind)) q.gone = true; e.hp = Math.min(e.hp, Math.ceil(e.maxHp * (n === 2 ? .667 : .334))); e.act = null; R.to(e, 'idle'); w.kick(8); w.stop(.1); w.sfx('boss_rumble'); w.G.hp = Math.min(w.G.maxHp, w.G.hp + 8); w.fx('heal', w.player.x, w.player.y - 20); w.toast('떨림이 더 커졌다. 바닥이 좁아진다.'); },
    talk(e, w) { const m = e.mem; return m.on && m.grab && e.state === 'stamped' ? { label: '손을 붙잡는다', r: 30, use: () => w.run('s7_hold_ev', e) } : null; },
    onBroken(e, w) { w.set('broke_skilder_error', false); },
  });
  X.s7_hold_ev = function* (w, e) {
    const m = e.mem; m.grab = false; w.hazards = []; m.holds++; w.look(e.x, e.y - 10, 1.4); w.sfx('heal'); e.act = 'exposed'; w.fx('heal', e.x, e.y - 20); if (!w.flag('s7_held_once')) { w.set('s7_held_once'); yield { say: 's7_skilder_hold' }; } else yield 1;
    e.act = null; if (m.phase < 3) { if (m.holds >= 2) { R.get('skilder_error').next(e, w, m.phase + 1); e.hp = Math.ceil(e.maxHp * (m.phase === 2 ? .667 : .334)); } else R.to(e, 'idle'); return; }
    if (m.holds >= 3) { w.set('skilder_held'); yield* finish(w, e); } else R.to(e, 'idle');
  };
  X['broke:skilder_error'] = function* (w, e) { e.broken = false; e.act = 'exposed'; yield* finish(w, e); };
  function* finish(w, e) {
    e.mem.on = false; e.aggro = false; w.hazards = []; for (const q of w.ents) if (/^s7_(ban|shade|double)$/.test(q.kind)) q.gone = true; w.look(e.x, e.y - 10, 1.4); w.emit({ music: null }); yield .8; yield { say: 's7_skilder_end' }; w.add({ kind: 's7_white', x: w.cam.x, y: w.cam.y + 390, t0: w.time }); w.sfx('boss_slam'); yield 2.4;
    delete w.G.items.world_scrap; w.set('end_glitch'); RW.Endings.reach(w.G, 'end_glitch'); w.emit({ ending: 'end_glitch' }); yield { say: 's7_glitch_end' }; w.sfx('radio'); H.restart(w);
  }
  X.s7_roof_ev = function* (w) { const e = w.robots('skilder_error')[0]; if (!e) return; w.look(e.x, e.y + 20, 1.2); yield .8; if (!w.flag('s7_roof_seen')) { w.set('s7_roof_seen'); yield { say: 's7_skilder_intro' }; } else yield { say: 's7_roof_retry' }; w.toast('앞의 모습이 보여 준 일을, 뒤의 모습이 1초 뒤에 한다.'); e.mem.on = true; R.to(e, 'idle'); };
  X.s7_roof_retry_ev = X.s7_roof_ev;

  // ---- 물건 ----
  const Th = RW.Things.define, see = a => (b, e, w, r) => { const q = RW.View.robotPose(e, RW.SPRITES); if (q) r.sprite(b, q.id, q.row, q.col, e.x, e.y, { a }); }; // 비쳐 보이는 모습
  Th('s7_double', { init(e) { e.sprite = 'skilder_error'; e.id = 'skilder_error'; e.act = 'warn'; e.draw = see(.5); }, update(e) { const k = Math.min(1, e.t / .45); e.moving = k < 1; e.stride = e.t * 60; e.x += (e.tx - e.x) * .16; e.y += (e.ty - e.y) * .16; if (k >= 1) e.act = 'attack'; if (e.t > e.life) e.gone = true; } });
  Th('s7_ban', { init(e) { e.draw = () => {}; e.floorDraw = (b, q) => { const x = Math.round(q.x - CW / 2), y = Math.round(q.y - CH / 2), on = q.t >= 1, k = on ? 1 : q.t; b.fillStyle = `rgba(255,140,40,${on ? .3 : .1 + .1 * k})`; b.fillRect(x + 1, y + 1, CW - 2, CH - 2); b.strokeStyle = `rgba(255,190,90,${.4 + .4 * k})`; b.lineWidth = 1; b.beginPath(); for (let i = 0; i <= CW; i += 16) { b.moveTo(x + i, y + 1); b.lineTo(x + i, y + CH - 1); } for (let i = 0; i <= CH; i += 16) { b.moveTo(x + 1, y + i); b.lineTo(x + CW - 1, y + i); } b.stroke(); }; },
    update(e, w) { const p = w.player; if (e.t > e.life) { e.gone = true; return; } if (e.t < 1 || Math.abs(p.x - e.x) > CW / 2 - 4 || Math.abs(p.y - e.y) > CH / 2 - 4) return; if (w.hurtPlayer(12, e, { knock: 60 })) { w.sfx('explode'); w.fx('explode', p.x, p.y - 10); } } });
  Th('s7_mark', { init(e) { e.draw = () => {}; e.floorDraw = (b, q) => { const k = Math.max(0, 1 - q.t / 5); b.strokeStyle = q.ok ? `rgba(170,255,190,${.8 * k})` : `rgba(230,70,60,${.7 * k})`; b.lineWidth = 3; b.strokeRect(Math.round(q.x) - 76, Math.round(q.y) - 44, 152, 88); b.beginPath(); b.ellipse(Math.round(q.x), Math.round(q.y), 26, 20, 0, 0, 6.283); b.stroke(); }; }, update(e) { if (e.t > 5) e.gone = true; } });
  // 찍힌 자리에서 나온 불량 로봇의 그림자: 한 번 돌진하고 사라진다
  Th('s7_shade', { init(e) { e.sprite = 'junker'; e.id = 'junker'; e.dir = 0; e.draw = see(.55); e.rad = 14; }, update(e, w, dt) { const p = w.player; if (e.t < .7) { e.dir = U.dir4(p.x - e.x, p.y - e.y); return; } if (!e.h) { const a = U.ang(e, p); e.a = a; e.h = w.hazard({ shape: 'line', kind: 'dash', x: e.x, y: e.y, x2: e.x + Math.cos(a) * 230, y2: e.y + Math.sin(a) * 230, w: 26, warn: .7, active: .3, dmg: 10, src: e.src, onActive: () => { e.run = true; } }); } if (e.run) { e.moving = true; e.stride = (e.stride || 0) + 9; e.x += Math.cos(e.a) * 760 * dt; e.y += Math.sin(e.a) * 760 * dt; e.rt = (e.rt || 0) + dt; if (e.rt > .3) e.gone = true; } else if (e.t > 3) e.gone = true; }, hit(e, w) { if (e.run) return; e.gone = true; w.hazards = w.hazards.filter(h => h !== e.h); w.sfx('hit'); w.fx('smoke', e.x, e.y - 14); } });
  // 하얗게 덮는다: 2초에 걸쳐 천천히. 번쩍이지 않는다
  Th('s7_white', { init(e) { e.draw = (b, q, w) => { b.globalAlpha = Math.min(1, (w.time - q.t0) / 2); b.fillStyle = '#f4f1ea'; b.fillRect(w.cam.x - 700, w.cam.y - 500, 1400, 1000); b.globalAlpha = 1; }; }, update() {} });
})(globalThis);
