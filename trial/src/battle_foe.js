// 전투의 로봇 차례: 아론의 몸(비키기, 뛰기, 막기, 되치기)과 덤벼 오는 공격. src/battle.js의 RW.Battle에 더한다.
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, S = RW.State, DT = RW.DT, B = RW.Battle, PARRY = B.PARRY;
  const GR = () => B.ground;
  Object.assign(B, {
    // ---- 로봇 차례 ----
    enemy(b, w) {
      B.to(b, 'enemy'); b.menu = b.aim = null; b.looks = 0; b.quiet = 0; b.line = null; b.fresh = false; const open = b.foe.state === 'exposed';
      const l = open ? null : B.lines(w, b.foe.id, 'turn_' + Math.min(4, b.turn))[0]; if (l && b.said !== b.turn) { b.said = b.turn; B.say(b, l.text, l.who || '', 2); }
      b.gen = open ? (b.def.openTurn ? b.def.openTurn(b, w) : (function* () { b.foe.shake = 1; w.sfx('creak'); yield .7; })()) : (T => T ? T.call(b.def, b, w) : null)(b.def.stages && b.def.stages[b.mem.stage - 1].turn || b.def.turn); b.wait = null; if (!open && b.skill) { if (b.energy >= 1) b.gen = RW.BattleKit.skillTurn(b, w); else b.energy = Math.min(1, b.energy + (b.story ? .34 : .34)); }
    },
    endEnemy(b, w) {
      const f = b.foe; b.slow = Math.max(0, b.slow - 1); b.cover = 0; b.shield = 0; b.turn++; f.z = 0; f.hidden = false; f.pose = B.rest(b); f.lock = false; b.side = GR().side(b); B.settle(b, w); Object.assign(b.me, { guard: false, guardT: 9, moving: false, pose: 'idle' });
      if (b.acid && !b.acid.ready && --b.acid.cd <= 0) b.acid.ready = true;
      if (f.state === 'exposed' && !b.fresh && --b.openTurns < 0) B.unexpose(b, w); if (b.def.onEnemyEnd) b.def.onEnemyEnd(b, w);
      if (b.phase === 'enemy' && b.turn > 5 && f.state === 'normal' && f.hp > 0) { const p = b.parts.find(q => q.fault && !q.gone); f.tired = true; if (p && (p.loose += 2) >= (p.tight || 4)) { B.expose(b, w, p.id); b.fresh = false; } } // 길어지면 로봇도 지친다
      if (b.phase === 'enemy') { if (f.hp <= 0) B.breakIt(b, w); else B.menu(b, w); }
    },
    moveMe(b, w, pr, held) {
      const m = b.me; m.invT = Math.max(0, m.invT - DT); m.hurtT = Math.max(0, m.hurtT - DT); m.swingT = Math.max(0, m.swingT - DT); const free = m.hurtT <= 0;
const g0 = m.guard, swim = b.move === 'swim', foot = swim || m.z <= 0; m.guard = !!held.guard && foot && free && m.swingT <= 0; m.guardT = m.guard ? (g0 ? m.guardT + DT : 0) : 9;
      const f = b.foe, G = GR(), a0 = G.ang(f, m); (B.moves[b.move] || B.moves.walk)(b, w, m, pr, held, free);
      if (!f.hidden && !(f.z > .5) && !f.thin && G.dist(m, f) < G.BODY) G.slide(b, w, m, Math.cos(G.ang(f, m)) * 120 * DT / (G.W / 2), -Math.sin(G.ang(f, m)) * 120 * DT / G.H); // 몸에 끼지 않게 밀려난다
      if (f.dizzy > 0) f.dizzy -= DT; else if (!f.lock && f.stun <= 0) { const q = U.adiff(f.face, G.ang(f, m)), v = (b.def.spin ?? 2.2) * DT; f.face += b.def.oneWay ? (Math.abs(q) < .3 ? U.clamp(q, -v, v) : b.def.oneWay * v) : U.clamp(q, -v, v); } b.side = G.side(b);
      if (b.casting && (m.moving || m.z > 0)) b.castMove += DT;
      if (b.mem.push && !m.guard) G.slide(b, w, m, b.mem.push * 46 * DT / (G.W / 2), 0); // 맞바람
      if (b.def.onMove) b.def.onMove(b, w, U.adiff(a0, G.ang(f, m)));
      if (free && m.swingT <= 0 && (swim || m.z <= 0) && pr.includes('attack') && w.G.weapon) { m.swingT = .3; w.sfx('swing'); if (b.def.onSwing) b.def.onSwing(b, w); }
      m.pose = !free ? 'hit' : m.swingT > 0 ? 'swing' : swim ? (m.guard ? 'guard' : m.kickT > .45 ? 'jump' : 'swim') : m.z > 0 ? 'jump' : m.guard ? 'guard' : m.moving ? 'step' : 'idle';
    },
    // 공격: 모양은 battle_ground.js의 inside. height: low 뛰어넘는다, high 뛰면 맞는다, full 비키거나 막는다. z, zh: 떠 있는 높이와 두께의 절반
    // again: 남아 있는 것이 다시 다치게 하기까지(초). solid: 장애물에 부딪힌다(onCrash). scenic: 스쳐도 힘이 붙지 않는다
    attack(b, w, o) { const a = Object.assign({ kind: 'charge', shape: o.r !== undefined ? 'circle' : 'rect', x: 0, d: .15, w: .4, dd: .6, height: 'full', warnT: .7, liveT: .22, dmg: b.foe.atk, t: 0, warn: 0, live: false, done: false, hit: false, vx: 0, vd: 0 }, o); a.aims = !!a.follow; if (b.skill && !a.tint) a.tint = /root/.test(a.kind) ? '255,190,70' : b.skill.tint; b.attacks.push(a); if (!a.silent) w.sfx('gapped_warn'); return a; },
    avoids(b, a, m = b.me) { return a.z !== undefined && Math.abs(m.z - a.z) > (a.zh || .22) || a.height === 'low' && m.z > .1 || a.height === 'high' && m.z < .12; },
    touching(b, a) { return !B.avoids(b, a) && GR().inside(a, b.me); },
    stepAttacks(b, w, dt) {
      const G = GR(), m = b.me; for (const a of [...b.attacks]) {
        a.t += dt; const x = a.x, d = a.d; if (!a.live) { a.warn = Math.min(1, a.t / a.warnT); if (a.follow && a.warn < (a.lock ?? .6)) a.follow(a, b, dt); if (a.warn >= 1) { a.live = true; a.t = 0; if (a.sfx) w.sfx(a.sfx); if (a.shakeBy) w.kick(a.shakeBy); if (a.onLive) a.onLive(a, b, w); } }
        else {
          if (a.move) a.move(a, b, dt); if (a.solid && !a.done) { const o = b.obstacles.find(q => G.dist(q, a) < q.r + (a.solid === true ? 10 : a.solid)); if (o) { a.done = true; a.crash = o; w.sfx('bonk'); w.kick(5); B.fx(b, w, 'dust', { x: a.x, d: a.d, n: 10 }); if (a.onCrash) a.onCrash(a, b, w, o); } }
          if (a.again && a.hit && (a.rest = (a.rest || 0) + dt) > a.again) { a.hit = false; a.rest = 0; } const in_ = a.dmg >= 0 && !a.done && G.inside(a, m);
          if (!a.hit && in_ && !B.avoids(b, a)) B.hitMe(b, w, a); else if (!a.grazed && !a.hit && !a.scenic && a.dmg > 0 && (in_ || G.inside(a, m, G.FOOT + 11))) { a.grazed = true; a.near = true; } // 닿을 듯 지나갔다
          if (b.phase !== 'enemy' || !b.attacks.length) return; if (a.t >= a.liveT || a.done) { a.done = true; if (a.near && !a.hit) B.graze(b, w); if (a.onEnd) a.onEnd(a, b, w); }
        } a.vx = (a.x - x) / (dt || 1); a.vd = (a.d - d) / (dt || 1);
      } b.attacks = b.attacks.filter(a => !a.done);
    },
    // 스치듯 피하면 다음 한 대에 힘이 붙는다(셋까지)
    graze(b, w) { if (b.focus >= 3) return; b.focus++; b.stat.graze = (b.stat.graze || 0) + 1; w.sfx('swing2', { pitch: 1.2 + b.focus * .15, vol: .5 }); B.fx(b, w, 'graze', { on: 'me' }); },
    hitMe(b, w, a) {
      const m = b.me, G = w.G; if (m.invT > 0) return false; a.hit = true;
      if (b.cover > 0 && a.height !== 'high') { b.cover--; m.invT = .4; w.sfx('rubble'); w.kick(5); B.fx(b, w, 'dust', { on: 'me', n: 10 }); if (a.onBlock) a.onBlock(a, b, w); return false; }
      if (b.shield > 0) { b.shield--; m.invT = .5; if (b.acid) { b.acid.pose = 'shield'; b.acid.poseT = .8; } w.sfx('shield'); w.kick(5); w.stop(.06); if (a.onBlock) a.onBlock(a, b, w); return false; }
      if (m.guard && m.guardT < PARRY && !a.unblock) { m.invT = .45; b.stat.parry++; b.opening = true; b.foe.stun = .5; B.pose(b, 'hurt', .5); w.sfx('parry'); w.stop(.1); B.fx(b, w, 'parry', { on: 'me' }); if (a.onParry) a.onParry(a, b, w); if (b.def.onParry) b.def.onParry(b, w, a); return false; }
      let d = Math.min(S.damage(a.dmg, S.def(G)), Math.ceil(G.maxHp * .35)); if (m.guard && !a.unblock) d = Math.max(1, Math.floor(d / 2)); if (a.dmg <= 0) d = 0;
      m.invT = S.invTime(G) + .15; m.hurtT = m.guard ? .1 : .28; if (d) { a.hurt = true; G.hp = Math.max(0, G.hp - d); b.stat.dmg += d; b.stat.hits++; B.pop(b, w, '-' + d, 'me', '#ff8f7a'); } w.sfx(m.guard ? 'guard' : 'hurt'); w.stop(.06); w.kick(3 + d * .6); B.fx(b, w, 'hit', { on: 'me' }); if (a.onHit) a.onHit(a, b, w); if (b.def.onHurt) b.def.onHurt(b, w, a, d);
      if (G.hp <= 0 && b.def.gentle) { G.hp = 1; b.def.gentle(b, w); return true; } if (G.hp <= 0) { w.sfx('death'); b.gen = null; b.attacks = []; m.pose = 'down'; B.to(b, 'down'); } return true;
    },
  });
})(globalThis);
