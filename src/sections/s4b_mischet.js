// 미스칩: 던진 것을 붙잡는 결투. 늘 셋을 던진다. 셋을 다 붙잡으면 던질 것이 없고, 되돌려 주면 당황해서 가슴이 열린다
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, S = RW.State, R = RW.Robots, X = RW.Scripts, D = RW.Things.define, T = 32;
  const SPOT = [[43, 36], [46, 32.4], [52, 32.4], [55, 36], [51, 40], [45, 39.6]].map(([x, y]) => ({ x: x * T, y: y * T })), KIND = ['plate', 'glue', 'bomb'], ART = { plate: 'toy_plate', glue: 'toy_glue', bomb: 'toy_bomb' }, NAME = { plate: '접시', glue: '끈끈이', bomb: '장난감 폭탄' };
  const boss = w => w.robots('mischet')[0], held = w => w.temp.held || (w.temp.held = []);

  // 던진 물건: 날아오는 동안 예고가 곧 그 물건이다. 한 칸 안에 들어왔을 때 E로 붙잡는다
  D('s4b_toy', {
    init(e) { e.z = 20; e.life = 2.4; e.draw = (b, q, w, r) => { const d = RW.PROPS[ART[q.toy]]; r.shadow(b, q.x, q.y, 7, 3, .3); if (RW.U.dist(q, w.player) < 50 && !q.back) { b.strokeStyle = '#fff3b0'; b.lineWidth = 2; b.beginPath(); b.arc(q.x, q.y - q.z, 17, 0, 6.3); b.stroke(); } if (d) r.fx.spin(b, d, q.x, q.y - q.z, w.time * 11); }; },
    usable: (e, w) => e.back || U.dist(e, w.player) > 48 ? null : { label: '붙잡기', r: 12, use: () => TOY.grab(e, w) },
    update(e, w, dt) {
      const p = w.player; e.life -= dt; e.x += e.vx * dt; e.y += e.vy * dt; if (e.toy === 'bomb') e.z = 18 + Math.max(0, Math.sin((2.4 - e.life) * 2.4)) * 26;
      if (e.back) { if (e.life < 1.7) { e.gone = true; w.fx('spark', e.x, e.y - 14, { n: 5 }); } return; }
      if (e.life <= 0 || w.blocked(e.x, e.y, 4, 4, false)) { TOY.pop(e, w); return; }
      if (U.dist(e, p) < 15 && p.z < 16) { const hit = w.hurtPlayer(e.toy === 'glue' ? e.dmg - 4 : e.dmg, { x: e.x - e.vx * .1, y: e.y - e.vy * .1 }, { knock: e.toy === 'bomb' ? 260 : 130 }); if (hit || p.parried) { if (hit && e.toy === 'glue') { w.temp.speed = .5; w.temp.glueT = 2; } TOY.pop(e, w); } }
    },
  });
  const TOY = {
    pop(e, w) { e.gone = true; w.sfx(e.toy === 'glue' ? 'hit_soft' : e.toy === 'bomb' ? 'explode' : 'clunk', { vol: .5 }); w.fx(e.toy === 'bomb' ? 'rockhit' : 'spark', e.x, e.y - 10, { n: 8 }); },
    fly(w, from, toy, dmg, src) { const p = w.player, a = Math.atan2(p.y - from.y, p.x - from.x), v = toy === 'bomb' ? 150 : 178; w.sfx('throw'); return w.add({ kind: 's4b_toy', toy, x: from.x + Math.cos(a) * 18, y: from.y + Math.sin(a) * 18, vx: Math.cos(a) * v, vy: Math.sin(a) * v, dmg, src }); },
    grab(e, w) {
      const b = boss(w), h = held(w); e.gone = true; h.push(e.toy); w.sfx('pickup'); w.fx('parry', e.x, e.y - 16); w.stop(.06); w.player.inv = Math.max(w.player.inv, .25); w.toast(`${NAME[e.toy]}을(를) 붙잡았다 · ${Math.min(3, h.length)}/3`.replace('접시을(를)', '접시를').replace('끈끈이을(를)', '끈끈이를').replace('폭탄을(를)', '폭탄을'));
      if (!w.flag('ev_mis_catch')) { w.set('ev_mis_catch'); w.run(function* () { yield .2; yield { say: 's4_mischet_catch' }; }); }
      if (h.length >= 3 && b && !b.repaired && !b.broken && b.exposed <= 0) { for (const q of w.ents) if (q.kind === 's4b_toy') TOY.pop(q, w); R.to(b, 'empty'); b.act = null; b.kx = b.ky = 0; w.bubble(b, '어, 없다?', 2); w.temp.hint = '다가가서 E · 돌려주기'; if (!w.flag('ev_mis_empty')) { w.set('ev_mis_empty'); w.run(function* () { yield .2; yield { say: 's4b_mischet_empty' }; }); } }
    },
  };
  RW.S4BToy = TOY;
  // 부공장장이 부른 공장 로봇: 구석에서 번갈아 던진다
  D('s4b_helper', { init(e) { e.sprite = e.sprite || 'villager_b'; e.art = null; }, update(e, w) { const b = boss(w); if (!b || b.repaired || b.broken) { e.gone = true; w.fx('dust', e.x, e.y, { n: 8 }); return; } const a = U.ang(e, w.player); e.dir = U.dir4(Math.cos(a), Math.sin(a)); if (b.exposed > 0 || b.state === 'empty') { e.t = Math.min(e.t, .4); e.act = null; return; } if (e.t > 2.2) e.act = 'warn'; if (e.t > 2.8 + (e.off || 0)) { e.t = 0; e.off = 0; e.act = null; TOY.fly(w, e, KIND[Math.floor(w.rng() * 2)], b.atk - 2, b); } } });

  R.define('mischet', {
    shape: { rad: 14, hw: 11, hh: 7 }, ghost: true,
    init(e) { Object.assign(e.mem, { stage: 1, n: 0, spot: 1, thrown: 0 }); },
    update(e, w, dt) {
      const m = e.mem, p = w.player, d = U.dist(e, p); if (w.temp.glueT > 0) { w.temp.glueT -= dt; if (w.temp.glueT <= 0) w.temp.speed = 1; }
      if (w.flag('hostile')) { if (d < 200) R.face(e, w); return; }
      if (!e.aggro) { if (w.flag('s4_caught') && d < 230) { e.aggro = true; R.to(e, 'idle'); } return; }
      if (e.state === 'empty') { e.shake = .5; if (d < 200) R.face(e, w); if (e.t > 9) { e.shake = 0; held(w).length = 0; w.temp.hint = null; w.bubble(e, '있다! 양말 속에!', 1.6); R.to(e, 'idle'); } return; }
      if (e.state === 'idle') { // 폴짝폴짝 자리를 옮긴다
        const q = SPOT[m.spot]; if (U.dist(e, q) > 8 && e.t < 2.2) { e.face = U.ang(e, q); R.go(e, w, e.face, e.speed, dt); e.z = Math.abs(Math.sin(e.t * 9)) * 7; return; } e.z = 0; R.to(e, 'wind'); e.act = 'warn'; R.face(e, w);
      } else if (e.state === 'wind') { R.face(e, w); if (e.t > .5) { TOY.fly(w, e, KIND[m.thrown % 3], e.atk, e); m.thrown++; e.act = 'attack'; R.to(e, 'after'); } }
      else if (e.state === 'after') { if (e.t > .22) e.act = null; if (e.t > (m.stage === 2 ? 1 : .8)) { if (m.thrown % 3) { R.to(e, 'wind'); e.act = 'warn'; } else R.to(e, 'laugh'); } }
      else if (e.state === 'laugh') { e.rowAnim = 'laugh'; if (e.t > 1.5) { e.rowAnim = null; let far = 0, bd = -1; SPOT.forEach((q, i) => { const k = U.dist(q, p) + w.rng() * 90; if (i !== m.spot && k > bd) { bd = k; far = i; } }); m.spot = far; R.to(e, 'idle'); } }
    },
    talk(e, w) {
      if (e.repaired || e.broken) return undefined; if (w.flag('hostile') && w.flag('ev_mis_lonely')) return { label: '가슴 풀무 들여다보기', r: 6, use: () => { w.repairRobot(e); } };
      return e.state === 'empty' && held(w).length >= 3 ? { label: '돌려주기', r: 14, use: () => this.back(e, w) } : null;
    },
    back(e, w) { const m = e.mem; held(w).length = 0; w.temp.hint = null; e.shake = 0; w.sfx('item_get'); const open = () => { R.to(e, 'idle'); m.thrown = 0; w.expose(e, 3); w.bubble(e, '…?', 1.5); }; if (w.flag('ev_mis_back')) { open(); return; } w.set('ev_mis_back'); w.run(function* () { w.look((e.x + w.player.x) / 2, e.y - 10, 1.4); yield { say: 's4_mischet_return' }; open(); }); },
    second(e, w) {
      const m = e.mem; if (m.stage === 2) return; m.stage = 2; m.thrown = 0; e.exposed = 0; e.act = null; e.fixing = false; w.player.fixing = null; w.temp.held = []; w.temp.hint = null; R.to(e, 'idle'); m.spot = 1; for (const q of w.ents) if (q.kind === 's4b_toy') q.gone = true;
      w.run(function* () { yield .3; w.look(49 * T, 35 * T, 1.05); yield { say: 's4b_mischet_two' }; for (const [x, y, o] of [[41, 39.6, 0], [57.4, 34.4, 1.2]]) { w.add({ kind: 's4b_helper', x: x * T, y: y * T, off: o, sprite: o ? 'villager_a' : 'villager_b' }); w.sfx('stomp', { vol: .6 }); w.fx('dust', x * T, y * T, { n: 10 }); } for (const [x, y] of [[46.6, 36], [51.6, 36.6]]) { if (Math.hypot(w.player.x - x * T, w.player.y - y * T) < 40) continue; w.add({ kind: 'crate', x: x * T, y: y * T }); w.sfx('slam', { vol: .7 }); w.kick(4); w.fx('dust', x * T, y * T, { n: 12 }); yield .25; } R.to(e, 'idle'); });
    },
    exposedUpdate(e, w) { e.rowAnim = null; if (e.mem.stage === 1 && e.fix >= .5) this.second(e, w); },
    onHit(e, w) { if (w.flag('hostile')) return { dmg: 9999 }; if (e.mem.stage === 1 && e.hp <= e.maxHp * .5 && e.exposed <= 0) this.second(e, w); if (e.state === 'empty') { held(w).length = 0; w.temp.hint = null; R.to(e, 'idle'); } return null; },
    onParry() {}, onRecover(e) { R.to(e, 'idle'); },
    initRepaired(e, w) { e.shake = 0; e.rowAnim = null; e.z = 0; w.temp.speed = 1; w.temp.hint = null; w.temp.held = []; }, onBroken(e, w) { e.rowAnim = null; e.z = 0; w.temp.speed = 1; w.temp.hint = null; w.temp.held = []; for (const q of w.ents) if (q.kind === 's4b_toy') q.gone = true; },
    friend(e, w, dt) { if (w.near(e, 50)) { R.face(e, w, 6, dt); return; } R.roam(e, w, dt, 44, 80); },
  });
  // 붙잡은 것을 J로 되던지면 피하고 웃는다(소리는 안 난다)
  RW.S4BDock = w => { w.temp.onAttack = (w2, p) => { const b = boss(w2), h = held(w2); if (!b || b.repaired || b.broken || b.exposed > 0 || !h.length || U.dist(b, p) < 64) return false; const t = TOY.fly(w2, p, h.pop(), 0, null), a = U.ang(p, b); t.back = true; t.vx = Math.cos(a) * 210; t.vy = Math.sin(a) * 210; w2.temp.hint = null; b.kx = Math.cos(a + 1.57) * 260; b.ky = Math.sin(a + 1.57) * 200; if (b.state === 'empty') R.to(b, 'laugh'); w2.bubble(b, '(소리 없이 웃는다)', 1.3); return true; }; };

  X.s4b_mischet_retry = function* (w) { const e = boss(w); if (!e || e.repaired || e.broken || !w.flag('s4_caught') || w.flag('hostile')) return; yield { say: 's4b_dock_retry' }; e.aggro = true; R.to(e, 'idle'); w.emit({ music: 'boss_skilder' }); };
  X['fixed:mischet'] = function* (w, e) {
    const f = w.G.flags, was = f.hostile; w.look(e.x, e.y - 10, 1.4); yield { say: 's4_mischet_end' }; delete f.broke_mischet; f.repaired_mischet = true; if (was) { delete f.hostile; w.toast('셔터 하나가 올라가는 소리가 멀리서 들렸다.'); }
    for (let i = 0; i < 3; i++) { w.sfx('talk', { pitch: 1.6 + i * .2 }); w.fx('note', e.x + i * 8 - 8, e.y - 50); yield .2; } yield { say: 's4_tour' }; S.addItem(w.G, 'factory_pass'); w.toast('공장 견학증', 'factory_pass'); w.emit({ music: null }); yield .2; w.emit({ music: 'factory' }); w.autosave = true;
  };
  X['broke:mischet'] = function* (w) { yield { say: 's4_mischet_broke' }; for (const q of w.ents) if (q.name === 'skilder') { q.gone = true; } w.emit({ music: 'factory' }); w.autosave = true; };
})(globalThis);
