// 1섹션 로봇의 필드 행동: 배회, 알아채기, 다가오기, 고친 뒤의 몸짓. 싸움은 전투에서 한다.
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, R = RW.Robots, PI = Math.PI;
  const alert = (e, w, range, cone) => e.aggro || R.notice(e, w, range, cone);
  const calmRoam = sp => (e, w, dt) => { if (w.near(e, 46)) { R.face(e, w, 5, dt); return; } R.roam(e, w, dt, sp, 70); };

  // 필드에서는 아무도 때리지 않는다. 알아채고, 다가오고, 닿으면 전투(src/battle.js)가 열린다. 전투의 내용은 s1_battlers*.js에 있다.
  // 걷는 버릇만으로도 증상이 보이게 한다
  const chase = (e, w, dt, sp, turn) => { R.face(e, w, turn, dt); return R.go(e, w, e.face, sp, dt); };
  const lose = (e, w, r = 330) => { if (e.aggro && !w.near(e, r)) { e.aggro = false; e.act = null; R.to(e, 'idle'); return true; } return false; };

  // 세컨: 멈추지 못한다. 크게 휘며 돈다. 꺾지 못해서 비켜서면 그대로 지나간다
  R.define('secon', {
    shape: { hw: 11, hh: 8, rad: 13 }, exp: 6, init(e) { e.state = 'cruise'; e.face = 0; },
    update(e, w, dt) {
      const to = e.aggro ? U.ang(e, w.player) : U.ang(e, e.home) + PI / 2 * (U.dist(e, e.home) < 90 ? 1 : .4), turn = e.aggro ? 1.5 : 2;
      e.face += U.clamp(U.adiff(e.face, to), -turn * dt, turn * dt); const h = R.go(e, w, e.face, e.speed * (e.aggro ? .88 : .7), dt); if (h.x) e.face = PI - e.face; if (h.y) e.face = -e.face; if (h.x || h.y) { w.sfx('bonk', { vol: .3 }); w.fx('spark', e.x, e.y - 10, { n: 4 }); }
      if (Math.floor(e.t * 8) !== Math.floor((e.t - dt) * 8)) w.fx('dust', e.x, e.y, { n: 1 }); if (alert(e, w, 210)) { if (!e.mem.rev) { e.mem.rev = true; w.sfx('rev', { vol: .6 }); } } if (lose(e, w)) e.mem.rev = false;
    },
    talk(e, w) { return e.repaired ? { label: '배달 부탁하기', r: 8, use: () => w.run('secon_ride', e) } : undefined; },
    friend(e, w, dt) { const m = e.mem; m.ft = (m.ft || 0) + dt; if (w.near(e, 60)) { R.face(e, w); return; } if (m.ft % 7 < 4) { e.face += dt * .9; R.go(e, w, e.face, 90, dt); } },
  });

  // 털비드: 정면을 보며 살금살금 온다. 고개를 돌릴 때마다 끼긱 소리가 나서 다 들킨다
  R.define('terby', {
    shape: { rad: 13 }, exp: 6, init(e) { e.holdDir = true; },
    update(e, w, dt) { const m = e.mem; if (!alert(e, w, 160)) { R.roam(e, w, dt, 22, 50); return; } const before = e.face; chase(e, w, dt, e.speed * .85, 3); m.snd = (m.snd || 0) + Math.abs(U.adiff(before, e.face)) + dt * .25; if (m.snd > .5) { m.snd = 0; w.sfx('creak', { vol: .6 }); w.fx('note', e.x, e.y - 34); } lose(e, w); },
    talk(e, w) { return e.repaired ? { label: '말 걸기', r: 4, use: () => w.run('terby_talk', e) } : undefined; }, initRepaired(e) { e.shake = 0; }, friend: calmRoam(38),
  });

  // 펄룻: 땅만 본다. 발소리로 찾으므로 가만히 있으면 놓친다
  R.define('firut', {
    shape: { rad: 14, mass: 1.6 }, exp: 7,
    update(e, w, dt) { const m = e.mem, p = w.player; if (!e.aggro) { if (p.moving && w.near(e, 130)) R.notice(e, w, 130); R.roam(e, w, dt, 18, 40); return; } if (p.moving) { m.quiet = 0; m.to = { x: p.x, y: p.y }; } else m.quiet = (m.quiet || 0) + dt; if (m.to && U.dist(e, m.to) > 6) { const a = U.ang(e, m.to); e.face += U.clamp(U.adiff(e.face, a), -3 * dt, 3 * dt); R.go(e, w, a, e.speed, dt); } if (m.quiet > 4) { e.aggro = false; m.quiet = 0; w.bubble(e, '…?', 1.2); } lose(e, w); }, friend: calmRoam(26),
  });

  // 토이럽: 말을 걸면 따라온다. 뛰면 한 박자 늦게 따라 뛴다
  R.define('toyrup', {
    shape: { rad: 12 }, exp: 6,
    onJump(e, w) { if (!e.broken && w.near(e, 170) && !e.mem.hop) e.mem.hop = .42; },
    update(e, w, dt) { const m = e.mem; if (m.hop > 0 && (m.hop -= dt) <= 0) { m.hop = 0; m.vz = 170; e.z = .1; w.sfx('toy_wind', { vol: .5 }); } if (e.z > 0) { e.z = Math.max(0, e.z + m.vz * dt); m.vz -= 560 * dt; } if (!e.aggro) { if (w.near(e, 58)) { R.face(e, w, 7, dt); return; } R.roam(e, w, dt, 24, 50); return; } if (e.t > .9) chase(e, w, dt, e.speed, 6); },
    talk(e, w) { if (!e.repaired && !e.broken && !e.aggro) return { label: '말 걸기', use: () => w.run('toyrup_meet', e) }; if (e.repaired) return { label: w.flag('chest_hill') ? '말 걸기' : '올라타기', use: () => w.run('toyrup_friend', e) }; return undefined; },
    initRepaired(e) { e.z = 0; }, friend(e, w, dt) { e.z = Math.abs(Math.sin(w.time * 3)) * 5; R.roam(e, w, dt, 20, 40); },
  });

  // 프랫: 뿌리박혀 못 움직인다. 곧은 뿌리로 고랑을 가른다. 다치지는 않고 밀려난다(굳은 밸브를 치게 할 수 있다)
  R.define('prat', {
    shape: { rad: 20, hw: 18, hh: 12, mass: 99, meetR: 62 }, exp: 7,
    update(e, w) {
      const p = w.player, m = e.mem; if (!alert(e, w, 330)) return; e.dir = 0; const calm = w.temp.valves ? 1.4 : 1;
      if (e.t > 2.3 * calm) { e.t = 0; m.n = (m.n || 0) + 1; e.act = 'warn'; const a = U.ang(e, p); for (const o of m.n % 3 === 0 ? [-.42, 0, .42] : [0]) { const c = Math.cos(a + o), s = Math.sin(a + o); w.hazard({ shape: 'line', x: e.x + c * 22, y: e.y + s * 22, x2: e.x + c * 330, y2: e.y + s * 330, w: 22, warn: .95, active: .3, dmg: 0, shove: true, src: e, sfx: 'root', shakeBy: 2, kind: 'root', silent: true, jumpable: true }); } } else if (e.t > .95) e.act = e.t < 1.25 ? 'attack' : null;
    },
  });

  // 콘스트럽: 허리가 한쪽으로만 돈다. 오른쪽으로 비켜서면 왼쪽으로 한 바퀴를 돌아 온다
  R.define('construp', {
    shape: { rad: 22, hw: 18, hh: 12, mass: 5 }, exp: 9, init(e) { e.face = PI / 2; e.holdDir = true; },
    update(e, w, dt) { const m = e.mem, off = U.adiff(e.face, U.ang(e, w.player));
      const away = U.dist(e.home, w.player) > 185;
      if (away || m.returning) {
        e.aggro = false;
        m.returning = U.dist(e, e.home) > 10;
        if (m.returning) {
          const heading = U.ang(e, e.home);
          R.go(e, w, heading, e.speed, dt);
          e.dir = U.dir4(Math.cos(heading), Math.sin(heading));
        }
        return;
      }
      if (!alert(e, w, 180)) return; e.dir = U.dir4(Math.cos(e.face), Math.sin(e.face)); if (Math.abs(off) > .5) { e.face -= 1.5 * dt; m.g = (m.g || 0) + dt; if (m.g > .3) { m.g = 0; w.sfx('grind', { vol: .4 }); w.fx('spark', e.x, e.y - 30, { n: 1 }); } } else R.go(e, w, e.face, e.speed * 1.3, dt); lose(e, w); },
    friend(e, w) { if (w.near(e, 70)) R.face(e, w); },
  });

  // 딕버: 흙더미로 다가온다. 지나간 자리에 돌을 흘린다
  R.define('dicker', {
    shape: { rad: 15 }, exp: 7,
    update(e, w, dt) {
      const p = w.player, m = e.mem; if (!alert(e, w, 200)) { e.hidden = false; R.roam(e, w, dt, 22, 50); return; } if (e.state === 'idle') { R.to(e, 'spin'); w.sfx('drill', { vol: .7 }); }
      if (e.state === 'spin') { if (Math.floor(e.t * 15) % 2) w.fx('dirt', e.x, e.y, { n: 2 }); if (e.t > .5) { R.to(e, 'under'); e.hidden = true; } } else if (e.state === 'under') { e.face = U.ang(e, p); if (U.dist(e, p) > 6) R.go(e, w, e.face, Math.min(112, 50 + e.t * 40), dt); m.dt = (m.dt || 0) + dt; if (m.dt > .13) { m.dt = 0; m.n = (m.n || 0) + 1; w.fx('mound', e.x, e.y); w.sfx('drill', { vol: .3 }); if (m.n % 9 === 0) this.leak(e, w, w.rng() * 6.28); } if (e.t > 5) { e.hidden = false; w.fx('dirt', e.x, e.y, { n: 14 }); R.to(e, 'rest'); } } else if (e.t > 1.6) R.to(e, 'idle'); if (lose(e, w)) e.hidden = false;
    },
    leak(e, w, a) { if (w.ents.filter(q => q.kind === 'loose_stone').length > 5) w.remove(w.ents.find(q => q.kind === 'loose_stone')); w.add({ kind: 'loose_stone', x: e.x, y: e.y, vx: Math.cos(a) * 60, vy: Math.sin(a) * 50, z: 6, vz: 70, owner: e }); },
    initRepaired(e) { e.hidden = false; },
    friend(e, w, dt) { const m = e.mem; m.n = (m.n || 0) + dt; if (m.n > 4) { m.n = 0; w.bubble(e, ['사백하나…', '사백이…', '사백셋. 있네.'][Math.floor(w.rng() * 3)], 1.6); } calmRoam(18)(e, w, dt); },
  });
  RW.Things.define('loose_stone', {
    init(e) { e.rad = 11; }, update(e, w, dt) { if (e.z > 0 || e.vz > 0) { e.z = Math.max(0, e.z + e.vz * dt); e.vz -= 420 * dt; } const h = w.move(e, e.vx * dt, e.vy * dt), sp = Math.hypot(e.vx, e.vy); if (h.x) e.vx *= -.5; if (h.y) e.vy *= -.5; e.roll = (e.roll || 0) + sp * dt * .06; const f = Math.exp(-(sp > 150 ? 1.2 : 3.2) * dt); e.vx *= f; e.vy *= f; },
    hit(e, w, h) { e.vx = Math.cos(h.ang) * 300; e.vy = Math.sin(h.ang) * 300; w.sfx('stone_kick'); w.fx('spark', e.x, e.y - 6, { n: 6 }); },
  });

  // 스파너: 천장의 그림자가 절뚝이며 따라온다. 머리 위에 1초 남짓 머물면 내려온다. 빛 아래에서는 머뭇거린다
  const shadowWalk = (e, w, dt) => { const p = w.player, m = e.mem; if (!alert(e, w, 260)) return; e.hidden = true; e.z = 150; const d = U.dist(e, p), lit = w.map.lights.some(l => Math.hypot(l.x - e.x, l.y - e.y) < l.r * .45), limp = Math.sin(e.t * 12) > -.3 ? 1 : .35; if (d > 4) { e.face = U.ang(e, p); const v = Math.min(d / dt, e.speed * .92 * limp * (lit ? .55 : 1)); e.x += Math.cos(e.face) * v * dt; e.y += Math.sin(e.face) * v * dt; } if (Math.floor(e.t * 5) !== Math.floor((e.t - dt) * 5)) w.sfx('skitter', { vol: .4 }); m.over = d < 20 ? (m.over || 0) + dt : 0; };
  R.define('spanner', { shape: { rad: 16 }, exp: 7, init(e) { if (!e.repaired && !e.broken) { e.hidden = true; e.z = 150; } }, update: shadowWalk, initRepaired(e) { e.z = 0; e.hidden = false; }, friend: calmRoam(40) });
  Object.assign(R.get('spanner_antbee'), { update: shadowWalk, onHit: null, onRecover: null });

  // 다이너소어: 움직이는 것에만 다가온다. 가만히 서 있으면 눈앞에서도 멈춘다
  R.define('dinosor', {
    shape: { rad: 34, hw: 30, hh: 16, mass: 9 }, exp: 12,
    update(e, w, dt) { const p = w.player, m = e.mem; if (!w.near(e, 250)) { e.aggro = false; R.roam(e, w, dt, 26, 60); return; } if (p.moving || p.z > 0 || p.atk) { m.still = 0; if (alert(e, w, 230)) chase(e, w, dt, 52, 1.8); } else { m.still = (m.still || 0) + dt; if (m.still > .3) e.meetCd = Math.max(e.meetCd || 0, .1); if (m.still > 3) e.aggro = false; } if (e.aggro && (m.gr = (m.gr || 0) - dt) <= 0) { m.gr = 3; w.sfx('growl', { vol: .6 }); } },
    friend: calmRoam(22),
  });

  // 흙덩이: 로봇이 아니라 고칠 것도 없고, 싸움도 아니다. 무엇이든 붙이려 해서 발에 달라붙는다. 걸음이 무거워진다. 치거나 뛰어서 턴다
  R.define('clod', {
    shape: { rad: 11, hw: 9, hh: 7, mass: .7 }, soil: true, ghost: true, init(e) { e.state = 'sleep'; },
    onHit: e => e.state === 'cling' ? { dmg: e.hp + (e.def || 0), pop: '털어냈다' } : null, // 붙은 것은 한 번에 털린다
    update(e, w, dt) {
      const p = w.player, m = e.mem, d = U.dist(e, p); if (e.state === 'idle') R.to(e, e.aggro ? 'rest' : 'sleep');
      if (e.state === 'sleep') { if (w.sees(e, e.roll ? 165 : 120)) { e.aggro = true; R.to(e, 'rest'); w.fx('dirt', e.x, e.y, { n: 6 }); w.sfx('clod_hop'); } return; }
      if (e.state === 'cling') { p.clingN = (p.clingN || 0) + 1; const a = m.slot; e.x = p.x + Math.cos(a) * 11; e.y = p.y + 3 + Math.sin(a) * 6; e.z = p.z; if (p.z > 0) m.air = true; else if (m.air) { m.air = false; m.hops = (m.hops || 0) + 1; if (m.hops >= 2) { m.hops = 0; e.kx = Math.cos(a) * 260; e.ky = Math.sin(a) * 200; e.stun = 1.6; R.to(e, 'rest'); w.fx('dirt', e.x, e.y, { n: 8 }); w.sfx('clod_hop'); } } return; }
      if (d > 330) { e.aggro = false; R.to(e, 'sleep'); return; }
      const stick = () => { if (d > 17 || p.z > 6 || p.fall) return false; if (w.robots('clod').filter(q => q.state === 'cling').length >= 4) return false; m.slot = w.rng() * 6.283; m.hops = 0; e.act = null; R.to(e, 'cling'); w.sfx('clod_hop', { pitch: .7 }); w.fx('dirt', p.x, p.y, { n: 6 }); if (!w.flag('ev_cling')) { w.set('ev_cling'); w.toast('흙덩이가 붙으면 걸음이 느려진다. J로 털거나 두 번 뛰어 떼어 낸다.'); } return true; };
      if (e.state === 'rest') { e.z = 0; e.face = U.ang(e, p); if (e.t > (e.roll ? .9 : .5)) { R.to(e, e.roll ? 'aim' : 'hop'); m.vz = 120; m.a = e.face + (w.rng() - .5) * .5; if (e.roll) e.act = 'warn'; else w.sfx('clod_hop'); } }
      else if (e.state === 'hop') { e.z = Math.max(0, e.z + m.vz * dt); m.vz -= 460 * dt; R.go(e, w, m.a, e.speed * 2.1, dt); if (stick()) return; if (e.z <= 0 && e.t > .1) { R.to(e, 'rest'); w.fx('dust', e.x, e.y, { n: 3 }); } }
      else if (e.state === 'aim') { if (Math.floor(e.t * 16) % 2) w.fx('dust', e.x, e.y, { n: 1 }); if (e.t > .5) { R.to(e, 'roll'); m.a = U.ang(e, p); e.face = m.a; e.act = 'attack'; } }
      else if (e.state === 'roll') { e.spin = (e.spin || 0) + dt * 14; const h = R.go(e, w, m.a, 205, dt); if (d < 18 && p.z < 8) { w.shove(e); e.act = null; e.stun = 1.2; R.to(e, 'rest'); return; } if (h.x || h.y) { w.sfx('bonk', { vol: .5 }); w.fx('dirt', e.x, e.y, { n: 8 }); e.stun = 1.1; e.act = null; R.to(e, 'rest'); } else if (e.t > 1.1) { e.act = null; R.to(e, 'rest'); } }
    },
  });

  // 바이오먼트: 반격하지 않는다. 세 번 맞으면 무릎을 꿇는다
  R.define('bioment', {
    shape: { rad: 16, mass: 9 }, calm: true, exp: 10,
    init(e) { e.hp = e.maxHp = 60; },
    onHit(e, w) { w.set('attacked_bioment'); e.mem.hits = (e.mem.hits || 0) + 1; if (e.mem.hits >= 3) return { dmg: 999, still: true }; w.run(function* () { yield .2; e.flash = 0; if (e.mem.hits === 2) { const a = U.ang(w.player, e); for (let i = 0; i < 4; i++) { w.move(e, Math.cos(a) * 14, Math.sin(a) * 14, { pits: true }); w.sfx('step_metal'); yield .2; } } yield { say: 'bioment_hit' }; }); return { dmg: 1, still: true }; },
    update(e, w, dt) { if (w.near(e, 90)) R.face(e, w, 5, dt); },
    talk(e, w) { return w.find('bread_test') ? null : { label: '말 걸기', r: 6, use: () => w.run('bioment_talk', e) }; },
    friend(e, w, dt) { if (w.near(e, 90)) R.face(e, w, 5, dt); },
  });

  // 지붕에서 떨어지는 돌: 그림자가 먼저 보인다. 맞으면 휘청이며 밀려난다
  RW.fallingRocks = (w, dt, z) => { const p = w.player; if (p.x < z.x * 32 || p.x > (z.x + z.w) * 32 || p.y < z.y * 32 || p.y > (z.y + z.h) * 32) return; const t = w.temp; t.rock = (t.rock ?? .8) - dt; if (t.rock > 0) return; t.rock = z.every * (.8 + w.rng() * .5); const lead = p.moving ? 46 : 0; w.hazard({ shape: 'circle', x: p.x + Math.cos(p.aim) * lead + (w.rng() - .5) * 50, y: p.y + Math.sin(p.aim) * lead + (w.rng() - .5) * 40, r: 24, warn: .95, active: .1, dmg: 0, shove: true, kind: 'rock', sfx: 'falling_rock', shakeBy: 4, onActive: h => w.fx('rockhit', h.x, h.y, { n: 12 }) }); };
})(globalThis);
