// 로그(검문소)와 뇌우의 로그(폭풍의 갑판)
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, R = RW.Robots, PI = Math.PI, D = RW.Things.define;
  const beam = (b, q) => { if (!q.cone || !q.cone.on || q.broken || q.repaired) return; b.fillStyle = q.shake > .3 ? 'rgba(255,255,255,.46)' : 'rgba(255,240,170,.24)'; b.beginPath(); b.moveTo(q.x, q.y - 4); b.arc(q.x, q.y - 4, q.cone.r, q.cone.ang - q.cone.arc / 2, q.cone.ang + q.cone.arc / 2); b.closePath(); b.fill(); };
  // 아론 등 뒤에 유리벽이 있는가: 빛이 되돌아가는 자리
  const glassBehind = (w, e, p) => { const a = U.ang(e, p); for (let r = 8; r <= 50; r += 7) if (w.kindAt(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r) === 1) return true; return false; };

  // 로그: 1단계는 탐조등을 비추며 걷는다. 유리벽을 등지면 빛이 되돌아가 눈이 부시다. 한 번 고치면 불을 끄고 소리로 찾는다
  R.define('log', {
    shape: { rad: 17, hw: 14, hh: 9, mass: 6 }, jolt: true,
    init(e) { e.repairTime = 4; e.mem.stage = 1; e.mem.lit = 0; e.mem.glare = 0; e.cone = { r: 185, arc: .95, ang: PI / 2, on: true }; e.floorDraw = beam; },
    inBeam(e, w) { const p = w.player; return e.cone.on && U.dist(e, p) < e.cone.r && Math.abs(U.adiff(e.cone.ang, U.ang(e, p))) < e.cone.arc / 2; },
    glare(e, w, dt, need) { const m = e.mem, p = w.player, on = this.inBeam(e, w) && glassBehind(w, e, p); m.glare = on ? m.glare + dt : Math.max(0, m.glare - dt * 2); e.shake = Math.min(1, m.glare / need); if (on && Math.floor(m.glare * 8) !== Math.floor((m.glare - dt) * 8)) w.fx('spark', e.x, e.y - 40, { n: 2 }); if (m.glare > need) { m.glare = 0; e.shake = 0; e.act = null; w.sfx('clunk'); w.expose(e, 3); return true; } return false; },
    update(e, w, dt) {
      const m = e.mem, p = w.player, d = U.dist(e, p); if (!e.aggro) { e.cone.ang = e.face; return; }
      if (m.stage === 1 && e.hp <= e.maxHp / 2) this.darken(e, w);
      if (m.stage === 1) this.search(e, w, dt, d); else this.listen(e, w, dt, d); e.cone.ang = e.face; e.dir = U.dir4(Math.cos(e.face), Math.sin(e.face));
    },
    search(e, w, dt, d) {
      const m = e.mem, p = w.player; if (e.state === 'idle') {
        R.face(e, w, 2.4, dt); if (this.glare(e, w, dt, .7)) return; if (d > 84) R.go(e, w, U.ang(e, p), 64, dt);
        if (this.inBeam(e, w)) { m.lit += dt; } else m.lit = Math.max(0, m.lit - dt * .5);
        if (d < 58 && e.t > .5) this.baton(e, w); else if (m.lit > 1 && e.t > 1.4 && d > 76 && !(p.cuff > 0) && m.glare <= 0) { m.lit = 0; R.to(e, 'cuff'); e.act = 'warn'; w.sfx('gapped_warn'); m.shot = false; } }
      else if (e.state === 'cuff') { R.face(e, w, 1.4, dt); if (e.t > .6 && !m.shot) { m.shot = true; e.act = 'attack'; w.sfx('capsule'); w.add({ kind: 's2_cuff', x: e.x + Math.cos(e.face) * 18, y: e.y + Math.sin(e.face) * 18, ang: e.face, life: 4.2, art: 'cuff', boss: e }); } if (e.t > 1.1) { R.to(e, 'idle'); e.act = null; } }
      else if (e.state === 'baton') { if (e.t > 1.25) { R.to(e, 'idle'); e.act = null; } }
    },
    baton(e, w) { R.to(e, 'baton'); e.act = 'warn'; const a = U.ang(e, w.player); e.face = a; for (const k of [0, 1]) w.hazard({ shape: 'arc', kind: 'baton', x: e.x, y: e.y, r: 72, ang: a + (k ? .35 : -.35), arc: 1.5, warn: k ? .85 : .5, active: .1, dmg: e.atk, src: e, sfx: 'swing', silent: k > 0, follow: h => { h.x = e.x; h.y = e.y; }, onActive: () => { e.act = 'attack'; } }); },
    darken(e, w) { const m = e.mem; if (m.stage === 2) return; m.stage = 2; m.glare = 0; e.cone.on = false; w.map.dark = .72; w.sfx('power_down'); w.dropHazards(e); R.to(e, 'idle'); e.act = null; e.exposed = 0; w.run(function* () { yield .5; yield { say: 's2_log_dark' }; }); },
    listen(e, w, dt, d) {
      const m = e.mem, p = w.player, loud = (p.moving && !p.guard) || p.atk || p.z > 0; e.fix = Math.max(e.fix, m.half ? .5 : 0); if (loud) m.ear = { x: p.x, y: p.y, t: w.time };
      if (e.state === 'idle') { const q = m.ear; if (q) { const a = U.ang(e, q); e.face += U.clamp(U.adiff(e.face, a), -3 * dt, 3 * dt); if (U.dist(e, q) > 90) R.go(e, w, a, 70, dt); }
        if (d < 50 && e.t > .8 && loud) { this.baton(e, w); return; }
        if (q && e.t > 1.5 && w.time - q.t < .25) { R.to(e, 'cannon'); e.act = 'warn'; const a = m.ca = U.ang(e, p), c = Math.cos(a), s = Math.sin(a); e.face = a; w.hazard({ shape: 'line', kind: 'jet', x: e.x + c * 16, y: e.y + s * 16, x2: e.x + c * 330, y2: e.y + s * 330, w: 30, warn: .75, active: .18, dmg: e.atk, src: e, sfx: 'water_flow', shakeBy: 5, onActive: () => { e.act = 'attack'; for (let i = 1; i < 11; i++) w.fx('splash', e.x + c * i * 28, e.y + s * i * 28); } }); } else if (e.t > 4.5 && q) { R.to(e, 'flash'); } }
      else if (e.state === 'cannon') { if (e.t > 1.15) R.to(e, 'flash'); }
      else if (e.state === 'baton') { if (e.t > 1.25) { R.to(e, 'flash'); e.act = null; } }
      else if (e.state === 'flash') { // 맞았는지 보려고 잠깐 불을 켠다
        e.act = null; e.cone.on = true; e.cone.r = 215; if (m.ear) { const a = U.ang(e, m.ear); e.face += U.clamp(U.adiff(e.face, a), -2.2 * dt, 2.2 * dt); } e.cone.ang = e.face; if (this.glare(e, w, dt, .5)) { e.cone.on = false; return; } if (e.t > 1.7) { e.cone.on = false; R.to(e, 'idle'); } }
    },
    exposedUpdate(e, w) { const m = e.mem; e.cone.on = false; e.shake = 0; if (m.stage === 1 && e.fix >= .5) { m.half = true; e.fix = .5; if (w.player.fixing === e) w.player.fixing = null; e.fixing = false; w.sfx('repair_done'); w.fx('repaired', e.x, e.y - 30); this.darken(e, w); } },
    onRecover(e) { e.cone.on = e.mem.stage === 1; e.mem.glare = 0; e.act = null; R.to(e, 'idle'); }, onHit: () => ({ still: true }), onParry(e) { e.act = null; R.to(e, 'idle'); },
    onBroken(e, w) { w.map.dark = 0; e.cone.on = false; }, onRepaired(e, w) { w.map.dark = 0; w.player.cuff = 0; e.cone.on = false; }, initRepaired(e) { e.cone.on = false; }, friend(e, w, dt) { if (w.near(e, 90)) R.face(e, w, 5, dt); },
  });
  D('s2_cuff', { init(e) { e.rad = 11; e.floorDraw = (b, q, w) => { b.strokeStyle = '#d8f2ff'; b.lineWidth = 2; b.fillStyle = 'rgba(150,215,255,.4)'; b.beginPath(); b.arc(q.x, q.y - 14, 11 + Math.sin(w.time * 9) * 1.5, 0, 7); b.fill(); b.stroke(); }; e.art = null; }, update(e, w, dt) {
    const p = w.player; e.life -= dt; const a = U.ang(e, p), k = w.slowT > 0 ? .35 : 1; e.ang += U.clamp(U.adiff(e.ang, a), -1.35 * dt * k, 1.35 * dt * k); e.x += Math.cos(e.ang) * 105 * dt * k; e.y += Math.sin(e.ang) * 105 * dt * k; if (e.life <= 0 || w.kindAt(e.x, e.y) === 1 || e.boss.repaired || e.boss.broken) { e.gone = true; w.fx('splash', e.x, e.y - 12); return; }
    if (U.dist(e, p) < 19 && p.z < 12 && p.inv <= 0) { e.gone = true; w.fx('splash', p.x, p.y - 16); if (p.guard) { w.sfx('guard'); return; } p.cuff = 1; p.atk = null; w.sfx('clunk'); }
  }, hit(e, w) { e.gone = true; w.fx('splash', e.x, e.y - 12); w.sfx('hit_soft'); } });

  // 뇌우의 로그: 밝을 때는 날며 미사일을 쏘고, 번개가 등을 끄면 미사일이 등불 곁에서만 보인다. 급강하한 뒤 땅에 머무는 동안이 때릴 때다
  R.define('power_log', {
    shape: { rad: 22, hw: 16, hh: 10, mass: 99 }, ghost: true,
    init(e) { Object.assign(e.mem, { ph: 0, a: 0, fire: 1.6, wave: 4, bolt: 2, dives: 0, dark: false }); e.z = 0; },
    onHit(e, w, h) { return e.state === 'ground' ? { dmg: h.dmg * 2 + e.def, still: true } : { ignore: true }; },
    update(e, w, dt) {
      const m = e.mem, p = w.player, W = 34 * 32, half = e.hp <= e.maxHp / 2, span = half ? 4 : 8; if (!e.aggro) return; if (e.state === 'idle') { R.to(e, 'fly'); w.sfx('thunder'); }
      m.ph += dt; if (m.ph > span) { m.ph = 0; m.dark = !m.dark; m.dived = false; w.map.dark = m.dark ? .8 : .2; w.sfx(m.dark ? 'power_down' : 'electric'); w.kick(4); if (m.dark && !w.flag('ev_deck_dark')) { w.set('ev_deck_dark'); w.run(function* () { yield .3; yield { say: 's2_deck_dark' }; }); } }
      if (half) { m.bolt -= dt; if (m.bolt <= 0) { m.bolt = 1.7; const n = w.rng() < .5; w.hazard({ shape: 'circle', kind: 'bolt', x: n ? p.x : U.clamp(p.x + (w.rng() - .5) * 260, 96, W - 96), y: n ? p.y : U.clamp(p.y + (w.rng() - .5) * 200, 96, 600), r: 34, warn: .9, active: .1, dmg: e.atk - 2, src: e, sfx: 'electric', shakeBy: 6 }); } }
      if (m.dark) { m.wave -= dt; if (m.wave <= 0) { m.wave = 5; const v = Math.floor(w.rng() * 4), L = [[64, 96, W - 64, 96], [64, 610, W - 64, 610], [92, 64, 92, 640], [W - 92, 64, W - 92, 640]][v]; w.hazard({ shape: 'line', kind: 'wave', x: L[0], y: L[1], x2: L[2], y2: L[3], w: 74, warn: 1.1, active: .3, dmg: e.atk - 4, src: e, sfx: 'water_flow', shakeBy: 5 }); } }
      if (e.state === 'fly') {
        e.z = U.approach(e.z, 64, 150 * dt); m.a += dt * (half ? .9 : .7); const q = { x: W / 2 + Math.cos(m.a) * 270, y: 11 * 32 + Math.sin(m.a) * 170 }, a = U.ang(e, q), d = U.dist(e, q); e.x += Math.cos(a) * Math.min(d, e.speed * 1.5 * dt); e.y += Math.sin(a) * Math.min(d, e.speed * 1.5 * dt); e.face = U.ang(e, p); e.moving = true;
        m.fire -= dt; if (m.fire < .6 && !e.act) { e.act = 'warn'; w.sfx('gapped_warn'); } if (m.fire <= 0) { m.fire = half ? 3 : 3.6; e.act = null; if (w.ents.filter(z => z.kind === 's2_missile').length < 5) for (const o of [-.7, 0, .7]) w.add({ kind: 's2_missile', x: e.x, y: e.y, ang: e.face + o, boss: e, life: 4.4 }); w.sfx('boss_throw'); }
        if (!m.dived && m.ph > span * .42) { m.dived = true; m.dives++; R.to(e, 'dive'); e.act = 'warn'; m.to = { x: U.clamp(p.x, 110, W - 110), y: U.clamp(p.y, 110, 590) }; m.from = { x: e.x, y: e.y }; w.hazard({ shape: 'circle', kind: 'dive', x: m.to.x, y: m.to.y, r: 52, warn: .85, active: .12, dmg: e.atk, src: e, sfx: 'boss_slam', shakeBy: 10 }); } }
      else if (e.state === 'dive') { const k = Math.min(1, e.t / .85); e.x = U.lerp(m.from.x, m.to.x, k); e.y = U.lerp(m.from.y, m.to.y, k); e.z = 64 * (1 - k * k); if (k >= 1) { R.to(e, 'ground'); e.act = 'exposed'; e.z = 0; w.fx('rockhit', e.x, e.y, { n: 20 }); } }
      else if (e.state === 'ground') { if (e.t > (half ? 1.8 : 2)) { e.act = null; R.to(e, 'fly'); w.sfx('rev'); } }
    },
    onBroken(e, w) { w.map.dark = .2; for (const q of w.ents) if (q.kind === 's2_missile') q.gone = true; w.hazards = []; e.z = 0; },
  });
  const blow = (e, w, hurt) => { if (e.gone) return; e.gone = true; w.sfx('explode', { vol: .6 }); w.fx('explode', e.x, e.y - 14); const p = w.player; if (hurt && U.dist(e, p) < 38 && p.z < 20) w.hurtPlayer(e.boss.atk - 3, e); };
  D('s2_missile', { init(e) { e.rad = 9; e.z = 14; e.dim = false; e.draw = (b, q, w) => { if (q.dim) return; const c = Math.cos(q.ang), s = Math.sin(q.ang), y = q.y - 14; b.lineWidth = 7; b.strokeStyle = '#1d1020'; b.beginPath(); b.moveTo(q.x - c * 9, y - s * 9); b.lineTo(q.x + c * 9, y + s * 9); b.stroke(); b.lineWidth = 4; b.strokeStyle = '#c4cbd8'; b.stroke(); b.fillStyle = Math.floor(w.time * 20) % 2 ? '#ffd257' : '#ff7a3c'; b.fillRect(Math.round(q.x - c * 13) - 2, Math.round(y - s * 13) - 2, 5, 5); }; },
    update(e, w, dt) {
      const p = w.player, k = w.slowT > 0 ? .35 : 1; e.life -= dt * k; if (!w.temp.lampOf) w.temp.lampOf = w.ents.filter(q => q.kind === 's2_lamp'); e.dim = !!e.boss.mem.dark && !w.temp.lampOf.some(q => !q.off && U.dist(q, e) < 100); const t = 2.1 * dt * k; e.ang += U.clamp(U.adiff(e.ang, U.ang(e, p)), -t, t); e.x += Math.cos(e.ang) * 128 * dt * k; e.y += Math.sin(e.ang) * 128 * dt * k;
      if (U.dist(e, p) < 18 && p.z < 20) { if (p.guard && p.guardT < .25) { w.hurtPlayer(e.boss.atk - 3, e); } blow(e, w, true); return; } if (e.life <= 0 || w.blocked(e.x, e.y, 5, 5, true)) blow(e, w, true);
    }, hit(e, w) { blow(e, w, false); } });
  D('s2_mast', { solid: [-11, -11, 22, 12] });
  D('s2_lamp', { solid: [-7, -7, 14, 7], init(e, w) { e.rad = 12; e.off = false; e.light = { x: e.x, y: e.y - 20, r: 110, color: '#ffcf7a' }; w.map.lights.push(e.light); }, hit(e, w) { if (e.off) return; e.off = true; e.art = 'lamp_deck_off'; w.map.lights = w.map.lights.filter(l => l !== e.light); w.sfx('electric'); w.fx('spark', e.x, e.y - 24, { n: 12 }); w.toast('등불이 꺼졌다. 그쪽 어둠이 짙어진다.'); } });
})(globalThis);
