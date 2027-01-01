// 아론의 조작: 이동, 점프, 공격, 방어, 수리, 도구, 상호작용. 상태는 w.player에 있다.
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, S = RW.State, DT = RW.DT;
  const SPEED = 118, JUMP_V = 178, GRAV = 640, BUF = .16;
  // 지역 도구: RW.Tools.define(아이템id, {use(w,p)}). L 사용, R 다음 도구. G.tool에 고른 것
  const tools = {}; RW.Tools = { define(id, m) { tools[id] = m; }, get: id => tools[id], owned: G => Object.keys(tools).filter(id => S.count(G, id)) };
  // 강화 도구의 고유 기술(K를 누른 채 J, 재사용 4초). 뒤 섹션: RW.Skills.무기id = (w,p,때리기(조건함수,배율)) => {}
  RW.Skills = {
    laser_sword: (w, p, hit) => hit(e => U.dist(p, e) < 74 && Math.abs(U.adiff(p.aim, U.ang(p, e))) < Math.PI / 2, 2),
    electric_spear: (w, p, hit) => hit(e => U.segDist(e.x, e.y, p.x, p.y, p.x + Math.cos(p.aim) * 128, p.y + Math.sin(p.aim) * 128) < (e.rad || 12) + 8, 2),
    power_hammer: (w, p, hit) => { hit(e => U.dist(p, e) < 50, 1); const x = p.x + Math.cos(p.aim) * 20, y = p.y + Math.sin(p.aim) * 20; w.hazard({ shape: 'circle', kind: 'skill', x, y, r: 64, warn: .4, active: .05, dmg: 0, silent: true, sfx: 'slam', shakeBy: 7, onActive: () => { hit(e => Math.hypot(e.x - x, e.y - y) < 64 + (e.rad || 12), 1); w.fx('rockhit', x, y, { n: 16 }); } }); },
  };
  const P = RW.Player = {
    SPEED, modes: {}, // 맵의 move('swim' 등)에 따른 조작 교체: modes.swim = (p,w,inp)=>{}
    make: () => ({ kind: 'player', x: 0, y: 0, z: 0, vz: 0, hw: 8, hh: 5, dir: 0, aim: Math.PI / 2, moving: false, stride: 0, kx: 0, ky: 0, inv: 0, hurtT: 0, atk: null, atkCd: 0, toolCd: 0, guard: false, guardT: 9, swings: 0, buf: {}, fixing: null, fall: null, safe: { x: 0, y: 0 }, lastHit: -99 }),
    reset(p, s) { Object.assign(p, P.make(), { x: s.x, y: s.y, dir: s.dir || 0, safe: { x: s.x, y: s.y } }); const v = U.dirVec(p.dir); p.aim = Math.atan2(v[1], v[0]); },
    buffer(p, inp) { for (const k of ['attack', 'space', 'act', 'slow', 'heal', 'menu', 'save', 'tool', 'nexttool']) { if (inp.pressed.includes(k)) p.buf[k] = BUF; else if (p.buf[k] > 0) p.buf[k] -= DT; } },
    take(p, k) { if (p.buf[k] > 0) { p.buf[k] = 0; return true; } return false; },
    // 지금 E로 할 수 있는 일
    target(w) {
      const p = w.player; let best = null, bd = 1e9;
      for (const e of w.ents) {
        if (e.kind === 'robot' && e.exposed > 0 && !e.repaired && !e.broken) { const d = U.dist(e, p) - (e.rad || 14); if (d < 34 && d - 100 < bd) { bd = d - 100; best = { e, fix: true, label: 'E 길게 · 고치기' }; } continue; }
        const t = e.kind === 'robot' ? RW.Robots.talk(e, w) : RW.Things.usable(e, w); if (!t) continue;
        const dx = e.x + (e.useX || 0) - p.x, dy = e.y + (e.useY || 0) - p.y, D = Math.hypot(dx, dy), d = D - (t.r || 0);
        if (d < 40) { /* 넓은 물건(r이 큰 것)이 곁의 인물을 가로채지 않게, 겨룰 때는 r을 16까지만 쳐 준다 */ const s = D - Math.min(t.r || 0, 16) - (e.kind === 'npc' ? 12 : 0) + (Math.abs(U.adiff(p.aim, Math.atan2(dy, dx))) > 1.9 ? 14 : 0) + (/gate/.test(e.kind) ? 60 : 0); /* 잠긴 문의 안내문은 곁에 만질 것이 없을 때만 */ if (s < bd) { bd = s; best = { e, label: t.label, use: t.use }; } }
      } return best;
    },
    keysOnce(p, w) { // 이동 방식과 무관한 단추들. 메뉴를 열면 true
      const G = w.G;
      if (P.take(p, 'menu')) { RW.Menus.open(w, 'bag'); return true; }
      if (P.take(p, 'save')) w.save(true);
      if (P.take(p, 'heal')) { const id = S.quickHeal(G), r = id ? S.useItem(G, id, w.rng) : null; if (r && r.ok) { w.sfx('heal'); w.fx('heal', p.x, p.y - 20); w.pop('+' + r.healed, p.x, p.y - 44, '#9df0a8'); w.toast(r.text, id); } else { w.toast(G.hp >= G.maxHp ? '생명력이 가득하다.' : '먹을 것이 없다.'); w.sfx('ui_cancel'); } }
      if (P.take(p, 'slow') && w.acid && w.slowCd <= 0) { w.slowT = S.slowTime(G); w.slowCd = 9; w.sfx('slow_on'); w.fx('slow', w.acid.x, w.acid.y - 20); if (w.temp.onSlow) w.temp.onSlow(w); }
      const own = RW.Tools.owned(G); if (own.length && !own.includes(G.tool)) G.tool = own[0];
      if (P.take(p, 'nexttool') && own.length > 1) { G.tool = own[(own.indexOf(G.tool) + 1) % own.length]; w.toast(RW.ITEMS[G.tool].name, G.tool); w.sfx('ui_move'); }
      p.toolCd = Math.max(0, p.toolCd - DT); if (own.length && p.toolCd <= 0 && !p.atk && p.hurtT <= 0 && P.take(p, 'tool')) tools[G.tool].use(w, p);
      return false;
    },
    step(p, w, inp) {
      const G = w.G, h = inp.held; p.inv = Math.max(0, p.inv - DT); p.hurtT = Math.max(0, p.hurtT - DT); p.atkCd = Math.max(0, p.atkCd - DT); p.skillCd = Math.max(0, (p.skillCd || 0) - DT); p.moving = false; p.pushed = null;
      if (p.fall) { p.fall.t += DT; if (p.fall.t > .55) { p.x = p.safe.x; p.y = p.safe.y; p.fall = null; p.z = 0; G.hp = Math.max(1, G.hp - 1); p.inv = 1; w.pop('-1', p.x, p.y - 44, '#ff8f7a'); w.sfx('hurt'); } return; }
      if (Math.abs(p.kx) + Math.abs(p.ky) > 6) { w.move(p, p.kx * DT, p.ky * DT, { pits: true }); const f = Math.exp(-10 * DT); p.kx *= f; p.ky *= f; } else p.kx = p.ky = 0;
      const tgt = w.promptTarget = P.target(w);
      if (P.keysOnce(p, w)) return;

      // 방어
      const g0 = p.guard; p.guard = !!h.guard && !p.atk && p.z <= 0 && p.hurtT <= 0; p.guardT = p.guard ? (g0 ? p.guardT + DT : 0) : 9;

      // 발판을 건너는 맵에서는 Space를 점프에 남겨 둔다.
      if (tgt && !tgt.fix && (tgt.e.id !== 'secon' || w.time - (w.temp.seconFixDialogueEnd ?? -1) >= .28) && p.z <= 0 && !p.atk && (p.buf.act > 0 || (p.buf.space > 0 && !w.map.def.jumpPriority && !w.hostile()))) {
        p.buf.act = p.buf.space = 0; const a = Math.atan2(tgt.e.y + (tgt.e.useY || 0) - p.y, tgt.e.x + (tgt.e.useX || 0) - p.x); p.aim = a; p.dir = U.dir4(Math.cos(a), Math.sin(a)); tgt.use(w, tgt.e); return;
      }
      if (tgt && tgt.fix && h.act && p.z <= 0 && !p.atk && p.hurtT <= 0) { if (p.fixing && p.fixing !== tgt.e) p.fixing.fixing = false; P.repair(p, w, tgt.e); return; }
      if (p.fixing) { p.fixing.fixing = false; p.fixing = null; }

      // 이동
      let dx = (h.right ? 1 : 0) - (h.left ? 1 : 0), dy = (h.down ? 1 : 0) - (h.up ? 1 : 0); const l = Math.hypot(dx, dy);
      if (l && p.hurtT <= 0) {
        dx /= l; dy /= l; const air = p.z > 0;
        if (!p.atk) { p.aim = Math.atan2(dy, dx); const v = U.dirVec(p.dir); if (!(l > 1 && dx * v[0] + dy * v[1] > .1)) p.dir = U.dir4(dx, dy); } // 대각선에서는 보던 쪽 유지
        const v = SPEED * (p.guard ? .42 : p.atk ? .3 : air ? 1.12 : 1) * (w.temp.speed || 1) * (1 - .13 * Math.min(4, p.cling || 0)) * DT, ox = p.x, oy = p.y;
        const hit = w.move(p, dx * v, dy * v, { pits: false, slip: true }); p.moving = true; p.pushed = hit.x || hit.y;
        const m = Math.hypot(p.x - ox, p.y - oy), s0 = Math.floor(p.stride / 26); p.stride += m;
        if (!air && Math.floor(p.stride / 26) !== s0) { const t = w.tileAt(p.x, p.y); w.sfx(/wood|bridge/.test(t) ? 'step_wood' : /cave|stone|rail|rubble|glass|metal/.test(t) ? 'step_stone' : 'step_grass'); w.fx('step', p.x, p.y, { tile: t }); }
      }
      // 점프
      if (p.z <= 0 && !p.atk && p.hurtT <= 0 && !w.temp.noJump && P.take(p, 'space')) { p.vz = JUMP_V; p.z = .01; p.guard = false; w.sfx('jump'); w.fx('dust', p.x, p.y, { n: 5 }); for (const e of w.ents) if (e.kind === 'robot') { const m = RW.Robots.get(e.id); if (m.onJump) m.onJump(e, w); } }
      if (p.z > 0) { p.z += p.vz * DT; p.vz -= GRAV * DT; if (p.z <= 0) { p.z = 0; p.vz = 0; w.sfx('land'); w.fx('dust', p.x, p.y, { n: 6 }); } }
      // 틈
      if (p.z <= 0) {
        if (w.kindAt(p.x, p.y) === 3) { p.fall = { t: 0 }; p.atk = null; w.sfx('fall'); return; }
        if (!w.blocked(p.x, p.y, 13, 11, true)) { p.safe.x = p.x; p.safe.y = p.y; }
      }
      // 공격
      if (!p.atk && p.atkCd <= 0 && p.hurtT <= 0 && p.buf.attack > 0 && G.weapon) {
        p.buf.attack = 0; p.guard = false; const sk = RW.Skills[G.weapon];
        if (h.guard && sk && !(p.skillCd > 0)) {
          p.skillCd = 4; w.sfx('swing2'); w.kick(3); w.emit({ skill: G.weapon, ang: p.aim, x: p.x, y: p.y });
          sk(w, p, (test, k) => { for (const e of [...w.ents]) if (!e.gone && !e.hidden && (e.z || 0) < 26 && test(e)) { if (e.kind === 'robot') w.strike(e, S.atk(G) * k, U.ang(p, e), { weapon: G.weapon, skill: true }); else { const d = RW.Things.get(e.kind); if (d && d.hit && U.dist(p, e) < 130) d.hit(e, w, { ang: p.aim, dmg: S.atk(G) * k, weapon: G.weapon }); } } });
          p.atk = { t: 0, hits: 1, dur: .32, done: [new Set(w.ents), new Set()], n: 0 }; p.swings++;
        } else if (!(w.temp.onAttack && w.temp.onAttack(w, p))) { const hits = RW.ITEMS[G.weapon].hits || 1; p.atk = { t: 0, hits, dur: hits > 1 ? .44 : .29, done: [new Set(), new Set()], n: 0 }; p.swings++; w.sfx('swing'); w.emit({ swing: true, ang: p.aim }); for (const e of w.ents) if (e.kind === 'robot') { const m = RW.Robots.get(e.id); if (m.onSwing) m.onSwing(e, w); } }
      }
      if (p.atk) P.swing(p, w);
    },
    swing(p, w) {
      const a = p.atk, G = w.G, up = S.isUpgraded(G); a.t += DT;
      const win = a.t > .05 && a.t < .16 ? 0 : a.hits > 1 && a.t > .23 && a.t < .34 ? 1 : -1;
      if (win === 1 && a.n === 0) { a.n = 1; w.sfx('swing2'); w.emit({ swing: true, ang: p.aim, second: true }); }
      if (win >= 0) {
        const done = a.done[win], reach = up ? 50 : 42, arc = up ? 1.75 : 1.25;
        const near = q => { const d = U.dist(p, q); return d < reach + (q.rad || 10) && (d < 14 || Math.abs(U.adiff(p.aim, U.ang(p, q))) < arc) && (q.z || 0) < 26; };
        for (const e of [...w.ents]) {
          if (p.atk !== a) break;
          if (done.has(e) || e.gone || !near(e)) continue;
          if (e.kind === 'robot') { if (e.hidden) continue; done.add(e); w.strike(e, S.atk(G), U.ang(p, e), { weapon: G.weapon }); }
          else { const d = RW.Things.get(e.kind); if (d && d.hit) { done.add(e); d.hit(e, w, { ang: p.aim, dmg: S.atk(G), weapon: G.weapon }); } }
        }
        if (w.temp.onSwing) w.temp.onSwing(w, p, done);
      }
      if (a.t >= a.dur && p.atk === a) { p.atk = null; p.atkCd = .05; }
    },
    repair(p, w, e) {
      const G = w.G, m = RW.Robots.get(e.id), d = RW.ROBOTS[e.id] || {};
      p.fixing = e; e.fixing = true; const a = U.ang(p, e); p.aim = a; p.dir = U.dir4(Math.cos(a), Math.sin(a));
      const rate = (w.acid ? 1.6 : 1) * ((RW.ITEMS[G.weapon] || {}).special === 'repair' ? 1.1 : S.isUpgraded(G) ? .5 : 1);
      const was = Math.floor(e.fix * 12); e.fix += DT * rate / (e.repairTime || d.repairTime || 2);
      if (Math.floor(e.fix * 12) !== was) { w.sfx('repair_tick', { pitch: .8 + e.fix * .8 }); w.fx('spark', (p.x + e.x) / 2, e.y - 18, { n: 3 }); }
      // 오래된 회로가 한 번 튄다: 손을 떼고 물러나거나 막으면 된다
      if (m.jolt && !e.mem.jolted && e.fix > .45) { e.mem.jolted = true; w.sfx('jolt_warn'); w.hazard({ shape: 'circle', x: e.x, y: e.y, r: (e.rad || 14) + 26, warn: .62, active: .1, dmg: Math.max(3, d.atk || 4), sfx: 'jolt', kind: 'jolt', silent: true }); }
      if (e.fix >= 1) { if (m.onFix && m.onFix(e, w)) { Object.assign(e, { fix: 0, exposed: 0, fixing: false, act: null }); p.fixing = null; w.sfx('repair_done'); w.fx('repaired', e.x, e.y - 20); w.stop(.1); } else w.repairRobot(e); }
    },
  };
})(globalThis);
