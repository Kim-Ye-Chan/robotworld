// 프로그램 최종판: 공룡 뼈를 몸으로 삼아 방을 끌고 다닌다. 켜진 화면 하나가 진짜다. 끄면 다음 화면으로 옮겨 가고, 두 바퀴 뒤 마지막 화면만 남는다.
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, S = RW.State, R = RW.Robots, X = RW.Scripts, T = 32, ORDER = [0, 3, 5, 1, 4, 2], TOTAL = 12;
  const X0 = 1.6 * T, X1 = 18.4 * T, Y0 = 3 * T, Y1 = 11.4 * T, clampQ = q => ({ x: U.clamp(q.x, X0, X1), y: U.clamp(q.y, Y0, Y1) });
  R.define('program_max', {
    shape: { rad: 40, hw: 44, hh: 18, mass: 999 }, ghost: true, init(e) { e.mem = { on: false, n: 0, lit: 0 }; e.useMana = 0; }, onHit: () => ({ block: true }),
    update(e, w, dt) {
      const m = e.mem, p = w.player; if (!m.on) return; e.aggro = true; e.dir = 0; if (U.dist(e, p) < 58) w.move(p, 0, 90 * dt); if (m.last) { e.act = 'exposed'; e.aggro = false; return; }
      if (m.tilt > 0) { m.tilt -= dt; if (p.z <= 0 && !p.guard) w.move(p, m.dirX * 34 * dt, 0); } // 방이 한쪽으로 기운다. 막고 서면 버틴다
      if (e.state === 'idle') { e.act = null; e.x = U.approach(e.x, U.clamp(p.x, 6 * T, 14 * T), 40 * dt); if (e.t > 1) { m.n++; R.to(e, 'do'); e.act = 'warn'; [this.arms, this.bones, this.things][m.n % 3].call(this, e, w); } }
      else { if (e.t > .7) e.act = 'attack'; if (e.t > 2) R.to(e, 'idle'); }
    },
    arms(e, w) { const m = e.mem, p = w.player; m.dirX = p.x < e.x ? 1 : -1; m.tilt = 1.8; w.sfx('boss_rumble'); for (let i = 0; i < 2; i++) { const q = clampQ({ x: p.x + (i ? 70 * m.dirX : 0), y: p.y }); w.hazard({ shape: 'circle', kind: 'fist2', x: q.x, y: q.y, r: 44, warn: .8 + i * .45, active: .12, dmg: e.atk, src: e, sfx: 'boss_slam', shakeBy: 9, silent: i > 0, onActive: h => w.fx('rockhit', h.x, h.y, { n: 16 }) }); } },
    bones(e, w) { const p = w.player; w.sfx('boss_throw'); for (let i = 0; i < 4; i++) { const q = clampQ({ x: p.x + (w.rng() - .5) * (i ? 190 : 0), y: p.y + (w.rng() - .5) * (i ? 120 : 0) }); w.hazard({ shape: 'circle', kind: 'rock', x: q.x, y: q.y, r: 25, warn: .8 + i * .2, active: .1, dmg: e.atk - 4, src: e, sfx: 'bonk', silent: i > 0 }); } },
    things(e, w) { const p = w.player; for (let i = 0; i < 2; i++) { const q = clampQ({ x: i ? X1 : X0, y: p.y + (i ? 34 : -34) }), a = U.ang(q, p); w.add({ kind: 's7_chair', x: q.x, y: q.y, a, wait: .8 + i * .5, art: i ? 'stump' : 'lantern_floor' }); w.hazard({ shape: 'line', kind: 'dash', x: q.x, y: q.y, x2: q.x + Math.cos(a) * 520, y2: q.y + Math.sin(a) * 520, w: 24, warn: .8 + i * .5, active: .4, dmg: e.atk - 5, src: e, sfx: 'throw', silent: i > 0 }); } },
    onBroken() {},
  });
  const boss = w => w.robots('program_max')[0];
  const light = w => { const b = boss(w), i = b && b.mem.on ? b.mem.last ? 5 : ORDER[b.mem.lit % 6] : -1; for (const q of w.ents) if (q.kind === 's7_screen') q.lit = q.n === i; };
  function click(w) { const b = boss(w), m = b.mem; m.lit++; b.hp = Math.max(1, Math.round(b.maxHp * (1 - m.lit / TOTAL))); b.flash = .15; w.sfx('power_down'); w.kick(3); w.stop(.06); if (m.lit === TOTAL) { m.last = true; w.hazards = []; } light(w); if (m.lit === 6) w.run(function* () { yield { say: 's7_max_half' }; }); if (m.last) w.run('s7_max_last_ev'); }
  RW.Things.define('s7_screen', { solid: [-16, -10, 32, 10], init(e) { e.rad = 18; e.draw = (b, q, w) => { const x = Math.round(q.x), y = Math.round(q.y); b.fillStyle = '#1d1020'; b.fillRect(x - 17, y - 36, 34, 28); b.fillStyle = '#5b5868'; b.fillRect(x - 3, y - 8, 6, 8); b.fillRect(x - 10, y - 2, 20, 3); b.fillStyle = q.lit ? '#ffb04a' : '#2b2a3c'; b.fillRect(x - 14, y - 33, 28, 22); if (q.lit) { const k = Math.floor(w.time * 1.2) % 4 ? 6 : 1; b.fillStyle = '#3a1c10'; b.fillRect(x - 8, y - 26, 4, k); b.fillRect(x + 4, y - 26, 4, k); } }; },
    update(e, w) { if (!e.lit) return; const a = w.ents.find(q => q.kind === 'arrow' && !q.gone && Math.hypot(q.x - e.x, q.y - e.y) < 26); if (a && !boss(w).mem.last) { a.gone = true; click(w); } },
    hit(e, w) { const b = boss(w); if (!b || !b.mem.on || !e.lit) { w.sfx('clunk'); return; } if (!b.mem.last) { click(w); return; } w.run('s7_max_break', e); },
    usable: (e, w) => { const b = boss(w); return b && b.mem.on && b.mem.last && e.lit ? { label: '손을 댄다', r: 6, use: () => w.run('s7_max_spare', e) } : null; } });
  RW.Things.define('s7_chair', { update(e, w, dt) { if (e.t < e.wait) return; e.x += Math.cos(e.a) * 620 * dt; e.y += Math.sin(e.a) * 620 * dt; e.z = 6; if (e.t > e.wait + .8) e.gone = true; void w; } });
  const begin = function* (w, scene) { const e = boss(w); if (!e) return; w.look(e.x, e.y + 20, 1.2); w.kick(6); yield .6; yield { say: scene }; if (w.flag('acid_repaired')) w.toast(RW.ROBOTS.program_max.exposeHint); else w.toast(RW.ROBOTS.program_max.exposeHintAlone); e.mem.on = true; R.to(e, 'idle'); light(w); };
  X.s7_bones_ev = w => begin(w, 's7_max_intro'); X.s7_bones_retry_ev = w => begin(w, 's7_max_retry');
  X.s7_max_last_ev = function* () { yield .5; yield { say: 's7_max_last' }; };
  function* over(w) { const e = boss(w); if (e) { w.fx('rockhit', e.x, e.y - 30, { n: 30 }); w.sfx('rubble'); w.kick(8); } w.emit({ music: 'tunnel_rest' }); w.reload(); w.G.bits += RW.ROBOTS.program_max.bits || 0; w.autosave = true; yield .2; }
  X.s7_max_spare = function* (w, e) { w.look(e.x, e.y - 14, 1.6); yield { say: 's7_max_end' }; w.set('program_max_spared'); w.set('repaired_program_max'); w.give('max_core'); yield* over(w); };
  X.s7_max_break = function* (w, e) { w.look(e.x, e.y - 14, 1.6); w.sfx('robot_break'); yield .4; yield { say: 's7_max_broken' }; w.set('program_max_broken'); S.onBreak(w.G, 'program_max'); yield* over(w); };
  // 다용도 장치: 어두운 곳에서 등이 되고, 그 밖에서는 말동무가 된다
  RW.Tools.define('max_core', { use(w, p) { p.toolCd = .6; if (w.map.dark > .05) { w.map.dark = Math.max(0, w.map.dark - .3); w.sfx('charge'); w.fx('open', p.x, p.y - 20); w.toast('다용도 장치가 등이 되었다.', 'max_core'); } else w.say('s7_core_talk'); } });
})(globalThis);
