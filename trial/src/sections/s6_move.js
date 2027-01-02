// 6섹션의 움직임: 무중력(벽을 차고, 던져서 밀린다), 저중력(느린 도약), 떠다니는 물건
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, S = RW.State, P = RW.Player, DT = RW.DT, D = RW.Things.define, H = RW.S6;
  const KICK = 156, CREEP = 66, THROW = 200;
  const dirOf = h => { const x = (h.right ? 1 : 0) - (h.left ? 1 : 0), y = (h.down ? 1 : 0) - (h.up ? 1 : 0), l = Math.hypot(x, y) || 1; return { x: x / l, y: y / l, any: !!(x || y) }; };
  H.dirOf = dirOf;
  const calm = (p) => { p.inv = Math.max(0, p.inv - DT); p.hurtT = Math.max(0, p.hurtT - DT); p.atkCd = Math.max(0, p.atkCd - DT); p.moving = false; p.pushed = null; p.guard = false; p.guardT = 9; };
  H.calm = calm;
  H.turn = (p, d) => { if (d.any) { p.aim = Math.atan2(d.y, d.x); p.dir = U.dir4(d.x, d.y); } };
  const byWall = (w, p) => !!w.blocked(p.x, p.y, p.hw + 4, p.hh + 4, false);

  // ---- 무중력 ----
  P.modes.s6_zerog = (p, w, inp) => {
    calm(p); p.vx = p.vx || 0; p.vy = p.vy || 0; const d = dirOf(inp.held), tgt = w.promptTarget = P.target(w); if (P.keysOnce(p, w)) return;
    if (tgt && !tgt.fix && p.buf.act > 0) { p.buf.act = 0; tgt.use(w, tgt.e); return; }
    H.turn(p, d); let sp = Math.hypot(p.vx, p.vy), near = byWall(w, p);
    if (near && sp < 5) {
      p.vx = p.vy = 0; p.latched = true;
      if (P.take(p, 'space')) {
        let x = Math.cos(p.aim), y = Math.sin(p.aim); if (w.blocked(p.x + Math.sign(Math.round(x * 9)) * 5, p.y, p.hw, p.hh, false)) x = 0; if (w.blocked(p.x, p.y + Math.sign(Math.round(y * 9)) * 5, p.hw, p.hh, false)) y = 0;
        if (Math.hypot(x, y) < .3) for (const [i, j] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) if (!w.blocked(p.x + i * 12, p.y + j * 12, p.hw, p.hh, false)) { x = i; y = j; break; } // 벽을 보고 차면 반대로
        const l = Math.hypot(x, y); if (l) { p.vx = x / l * KICK; p.vy = y / l * KICK; p.latched = false; p.aim = Math.atan2(y, x); p.dir = U.dir4(x, y); w.sfx('jump'); w.fx('dust', p.x, p.y, { n: 4 }); }
      } else if (d.any) for (const [i, j] of [[d.x, 0], [0, d.y]]) { if (!i && !j) continue; const ox = p.x, oy = p.y; w.move(p, i * CREEP * DT, j * CREEP * DT, { pits: false }); if (!byWall(w, p)) { p.x = ox; p.y = oy; } else if (p.x !== ox || p.y !== oy) { p.moving = true; const s0 = Math.floor(p.stride / 22); p.stride += CREEP * DT; if (Math.floor(p.stride / 22) !== s0) w.sfx('step_metal', { vol: .5 }); } }
    } else {
      p.latched = false; if (d.any) { p.vx += d.x * 52 * DT; p.vy += d.y * 52 * DT; } sp = Math.hypot(p.vx, p.vy); if (sp > 190) { p.vx *= 190 / sp; p.vy *= 190 / sp; }
      const hit = w.move(p, p.vx * DT, p.vy * DT, { pits: false }); if (hit.x || hit.y) { p.vx = p.vy = 0; w.sfx('land', { vol: Math.min(1, sp / 150) }); w.fx('dust', p.x, p.y, { n: 3 }); }
    }
    if (P.take(p, 'attack') && p.hold) H.toss(p, w);
  };
  H.toss = (p, w) => {
    const e = p.hold; let c = Math.cos(p.aim), s = Math.sin(p.aim); if (e.item && H.keeps(e.item)) { H.putBack(w, e); return; }
    if (e.item) { const r = (w.find('s6_hatch') || {}).rect; if (r) { const a = Math.atan2(r[1] + r[3] / 2 - e.y, r[0] + r[2] / 2 - e.x); if (Math.abs(U.adiff(p.aim, a)) < .7) { c = Math.cos(a); s = Math.sin(a); } } } // 창 쪽으로 던지면 창으로 날아간다
    
    p.hold = null; e.held = false; e.cool = .7; e.thrown = true; e.vx = c * THROW + p.vx * .4; e.vy = s * THROW + p.vy * .4; if (!p.latched) { p.vx -= c * 92; p.vy -= s * 92; } w.sfx('throw'); w.fx('dust', e.x, e.y, { n: 3 });
  };
  // 버리지 않는 것: 손이 멈춘다
  const KEEP = new Set(['wrench', 'wrench_tuned', 'robe_patched', 'laser_sword', 'radio', 'three_screws', 'wrist_tag', 'fourth_cup', 'toolbox', 'heart_screw', 'receipt', 'memory_plate', 'robe', 'sturdy_robe']);
  H.keeps = id => KEEP.has(id);
  H.putBack = (w, e) => { w.player.hold = null; e.gone = true; w.sfx('ui_cancel', { vol: .5 }); w.toast(RW.ITEMS[e.item].name, e.item); w.run(function* () { if (!w.temp.kept) { w.temp.kept = true; yield { say: 's6_weight_keep' }; } yield .2; }); };
  D('s6_float', {
    init(e) { e.hw = e.hh = 8; e.vx = e.vx || 0; e.vy = e.vy || 0; e.cool = e.cool || 0; e.r0 = (e.x + e.y) % 6; e.draw = H.art && H.art.float; },
    update(e, w, dt) {
      const p = w.player; e.cool = Math.max(0, e.cool - dt);
      if (e.held) { e.x = p.x + Math.cos(p.aim) * 17; e.y = p.y - 4 + Math.sin(p.aim) * 12; return; }
      const h = w.move(e, e.vx * dt, e.vy * dt, { pits: false }); if (h.x) e.vx *= -.8; if (h.y) e.vy *= -.8; const v = Math.hypot(e.vx, e.vy); if (v > 24) { const f = Math.exp(-.35 * dt); e.vx *= f; e.vy *= f; }
      if (e.battery !== undefined) for (const s of w.ents) if (s.kind === 's6_socket' && !s.on && U.dist(s, e) < 30) { H.plug(w, s, e); return; }
      if (e.item && w.flag('s6_weighing') && Math.hypot(e.x - 37 * 32, e.y - 16 * 32) > 240 && !e.thrown) { e.vx += (37 * 32 - e.x) * .5 * dt; e.vy += (16 * 32 - e.y) * .5 * dt; } // 멀리 흘러간 짐은 창 앞으로 돌아온다
      if (v < 60) e.thrown = false; if (e.item && e.thrown) { const r = (w.find('s6_hatch') || {}).rect; if (r && e.x > r[0] && e.x < r[0] + r[2] && e.y > r[1] && e.y < r[1] + r[3]) { H.discard(w, e); return; } }
      if (!p.hold && e.cool <= 0 && p.z <= 0 && U.dist(e, p) < 24) { p.hold = e; e.held = true; w.sfx('pickup'); if (e.item) w.bubble(e, RW.ITEMS[e.item].name, 1.6); }
      else if (!p.hold && U.dist(e, p) < 16 && v < 8) { e.vx = (e.x - p.x) * 2; e.vy = (e.y - p.y) * 2; }
    },
  });
  D('s6_socket', { solid: [-10, -8, 20, 10], init(e, w) { e.on = w.flag('s6_bat' + e.n); e.draw = H.art && H.art.socket; }, update(e, w) { const h = w.player.hold; if (!e.on && h && h.battery !== undefined && U.dist(e, w.player) < 34) H.plug(w, e, h); } });
  D('s6_hatch', { init(e) { e.draw = H.art && H.art.hatch; } }); D('s6_scale', { init(e) { e.draw = H.art && H.art.scale; } });
  // 화면 전체에 덧입히는 것들
  for (const k of ['tint', 'stars', 'sun', 'tracks', 'floor']) D('s6_' + k, { init(e) { e.floorDraw = e.floorDraw || (H.floor && H.floor[k]); } });
  for (const k of ['helmet', 'veil', 'overlay']) D('s6_' + k, { init(e) { e.draw = e.draw || (H.art && H.art[k]); if (!e.draw) e.hidden = true; /* 헬멧은 그림이 없다. 헬멧을 쓴 아론을 새로 그리면 그 시트로 바꾼다 */ }, update(e, w) { if (e.follow) { e.follow(e, w); return; } if (k === 'helmet') { e.x = w.player.x; e.y = w.player.y + .3; e.z = 0; } else { e.x = w.cam.x; e.y = w.cam.y + 400; } } });

  // ---- 저중력: 두 배로 높고 오래 난다 ----
  P.modes.s6_low = (p, w, inp) => { P.step(p, w, inp); if (p.z > 0 && !p.fall) p.vz += 640 * .56 * DT; if (Math.abs(p.kx) + Math.abs(p.ky) > 6) { const f = Math.exp(5 * DT); p.kx *= f; p.ky *= f; } };
  void S;
})(globalThis);
