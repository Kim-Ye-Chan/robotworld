// 전투의 두 손(고치기)과 끝맺음. src/battle.js의 RW.Battle에 더한다.
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, DT = RW.DT, B = RW.Battle, ok = RW.battleOk, okHeld = h => !!(h.act || h.space || h.attack);
  Object.assign(B, {
    // ---- 고치기: 두 손. 실패하면 한 칸 밀린다. 버튼을 누르고만 있어도 느리게 나아간다 ----
    startRepair(b, w, p, tool, clumsy) {
      const list = b.def.repair.map((step, sourceStep) => ({ ...step, sourceStep })).filter(s => (!s.part || s.part === p.id) && (!s.if || s.if(b, w))); if (clumsy) list.splice(1, 0, { kind: 'push', dir: 'up', sec: 1, sourceStep: -1, text: '맨손이라 헛돈다. 힘껏 누른다.' });
      b.aim = null; b.line = null; b.repair = { part: p.id, tool, list, step: 0, steps: list.length, need: null, prog: 0, slips: 0, total: 0, mark: 0, t: 0, text: '' }; B.to(b, 'repair'); B.needStep(b, w); w.sfx('ui_open');
    },
    needStep(b, w) { const r = b.repair, s = r.list[r.step]; r.need = Object.assign({}, s, { zone: s.zone || .24 }); r.need.zone += r.slips * .05; r.prog = 0; r.active = 0; r.completeT = 0; r.at = null; r.t = 0; r.lost = 0; r.text = s.text || ''; const l = B.lines(w, b.foe.id, 'repair')[r.step]; if (l && !(r.said > r.step)) { r.said = r.step + 1; B.say(b, l.text, l.who || '', 3); } if (s.start) s.start(b, w); },
    slip(b, w) { const r = b.repair; r.slips++; if (r.slips <= 3) r.step = Math.max(0, r.step - 1); w.sfx('repair_break'); w.kick(3); b.foe.shake = 1; B.needStep(b, w); r.text = r.slips <= 3 ? '손이 미끄러졌다. 한 칸 밀렸다.' : '손이 미끄러졌다. 이제 손에 익는다.'; r.slipT = .5; },
    stepRepair(b, w, pr, held) {
      const r = b.repair, n = r.need, start = r.prog, before = Math.floor(start * 8), hold = okHeld(held);
      if (r.completeT > 0) {
        r.completeT -= DT;
        if (r.completeT <= 0) {
          r.step++;
          if (r.step >= r.steps) B.repaired(b, w); else B.needStep(b, w);
        }
        return;
      }
      r.t += DT; r.total += DT; r.active = Math.max(0, (r.active || 0) - DT);
      if (r.total > 14 && !n.needsInput) r.prog += DT * Math.min(.3, .06 * (1 + r.slips)); // 오래 붙들고 있으면 서툴러도 조금씩 나아간다. 아무도 여기 갇히지 않는다
      r.slipT = Math.max(0, (r.slipT || 0) - DT);
      if (n.kind === 'turn') { const ring = n.dir === 'left' ? ['up', 'left', 'down', 'right'] : ['up', 'right', 'down', 'left']; for (const k of pr) { const i = ring.indexOf(k); if (i < 0) continue; if (r.at === null || i === (r.at + 1) % 4) r.prog += 1 / (n.n || 6); else if (i === (r.at + 3) % 4) { r.prog = Math.max(0, r.prog - .15); w.sfx('creak'); } r.at = i; } if (hold) r.prog += DT * .16; }
      else if (n.kind === 'push') { if (held[n.dir]) r.prog += DT / (n.sec || .9); else if (hold) r.prog += DT * .25; else r.prog = Math.max(0, r.prog - DT * .7); }
      else if (n.kind === 'pull') { if (pr.includes(n.dir)) r.prog += 1 / (n.n || 5); if (hold) r.prog += DT * .25; else r.prog = Math.max(0, r.prog - DT * .22); }
      else if (n.kind === 'hold') { if (hold) { r.lost = 0; r.prog += DT / (n.sec || 1.6); } else if (r.prog > 0) { r.lost += DT; if (r.lost > .18 + r.slips * .12) { if (r.prog > .3) return B.slip(b, w); r.prog = Math.max(0, r.prog - DT); } } }
      else if (n.kind === 'time') { const c = (r.t * (n.speed || 1.1)) % 2; r.mark = c < 1 ? c : 2 - c; if (r.t > .25 && ok(pr)) { if (Math.abs(r.mark - (n.at ?? .5)) < n.zone / 2) r.prog = 1; else return B.slip(b, w); } }
      if (r.prog > start) r.active = .18; if (Math.floor(r.prog * 8) > before) w.sfx('repair_tick', { pitch: .8 + r.prog * .6 });
      if (r.prog >= 1 - 1e-6) { r.prog = 1; r.completeT = .21; if (n.done) n.done(b, w); w.sfx('clunk'); B.fx(b, w, 'spark', { part: r.part, n: 8 }); }
    },
    repaired(b, w) { if (b.def.onRepaired && b.def.onRepaired(b, w)) return; if (B.advance(b, w)) return; b.foe.state = 'repaired'; B.pose(b, 'joy'); w.sfx('repair_done'); w.kick(3); w.stop(.12); for (const p of b.parts) if (p.fault) p.open = false; B.finishTo(b, w, 'repaired'); },
    breakIt(b, w) { if (b.def.onBreak && b.def.onBreak(b, w)) return; if (B.advance(b, w)) return; b.foe.state = 'broken'; B.pose(b, 'broken'); b.menu = b.aim = b.line = null; b.attacks = []; b.gen = null; w.sfx('robot_break'); w.kick(9); B.fx(b, w, 'explode', { on: 'foe' }); B.to(b, 'break'); },

    // ---- 끝 ----
    finishTo(b, w, kind) { const L = b.def.lines || {}; b.gen = b.wait = null; b.attacks = []; b.menu = b.aim = null; b.result = { kind, bits: kind === 'fled' || kind === 'truce' ? 0 : (RW.ROBOTS[b.foe.id] || {}).bits ?? 10, turns: b.turn }; B.to(b, 'outro'); const T = B.lines(w, b.foe.id, { repaired: 'fixed', broken: 'broke', fled: 'fled' }[kind] || kind); if (!T.length && L[kind]) T.push({ text: L[kind], who: kind === 'repaired' ? b.foe.name : '' }); b.tail = T; if (T[0]) B.say(b, T[0].text, T[0].who || ''); },
    close(b, w) {
      const e = b.foe.ent, k = b.result.kind, away = k === 'fled' || k === 'truce'; b.done.push({ ent: e, kind: k, def: b.def }); if (!away) for (const n of ['stage', 'lost']) w.set(`ev_${n}_${e.id}`, false);
      if (!away && b.queue.length) { w.emit({ battle: 'next', id: b.queue[0].id }); w.sfx('step_metal'); B.face(b, w, b.queue.shift()); return; } // 무리의 다음 로봇이 앞으로 나온다
      const p = w.player; w.mode = 'play'; w.battle = null; w.lastBattle = { id: b.foe.id, kind: k, turns: b.turn, stat: b.stat, all: b.done.map(q => ({ id: q.ent.id, kind: q.kind })) }; p.inv = 1.2; p.buf = {}; w.emit({ battle: 'end', id: b.foe.id, kind: k });
      const nearby = b.done.filter(({ ent }) => U.dist(ent, p) < 42).map(({ ent }) => ent);
      if (nearby.length) {
        const center = nearby[0];
        const start = Math.atan2(p.y - center.y, p.x - center.x);
        for (let i = 0; i < 8; i++) {
          const angle = start + i * Math.PI / 4;
          const x = center.x + Math.cos(angle) * 48;
          const y = center.y + Math.sin(angle) * 48;
          if (nearby.some(ent => Math.hypot(x - ent.x, y - ent.y) < 40)
            || w.blocked(x, y, p.hw, p.hh, true, p)) continue;
          w.move(p, x - p.x, y - p.y, { pits: true });
          if (U.dist(center, p) >= 40) break;
        }
      }
      const calm = q => { q.aggro = false; q.meetCd = 4; q.act = null; RW.Robots.to(q, 'idle'); }; for (const q of b.queue) calm(q);
      for (const q of b.done) { if (q.def.onClose && q.def.onClose(b, w, q.kind, q.ent)) continue; if (q.kind === 'repaired') w.repairRobot(q.ent); else if (q.kind === 'broken') { q.ent.hp = 0; w.breakRobot(q.ent); } else { const a = U.ang(q.ent, p); w.move(p, Math.cos(a) * 34, Math.sin(a) * 34, { pits: true }); calm(q.ent); } }
    },
  });
})(globalThis);
