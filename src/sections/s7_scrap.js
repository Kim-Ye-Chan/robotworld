// 폐기장의 이름 없는 로봇. 불꽃 사슬이 이어진 순간 해킹 장치로 붙잡아 싸우거나, 불꽃을 쏟고 주저앉은 틈에 부품을 끼워 네 번에 걸쳐 고친다.
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, S = RW.State, R = RW.Robots, X = RW.Scripts, M = RW.Meta, H = RW.S7, T = 32;

  H.dumpStart = w => { w.temp.metal = w.map.props.filter(p => /greedy_heap|train_car|machine|ruin|pipe|windmill|minecart/.test(p.name)).map(p => ({ x: p.x, y: p.y + 6 })); const m = M.scrapNeed(w.G.record), e = w.robots('scrap')[0]; if (e && !m && !e.broken && !e.repaired) { w.set('scrap_repaired'); w.set('repaired_scrap'); e.repaired = true; } if (e && w.flag('s7_met_scrap')) e.mem.on = true; };

  R.define('scrap', {
    shape: { rad: 14, hw: 10, hh: 7, mass: 3 }, init(e, w) { if (w.flag('scrap_repaired')) e.repaired = true; if (w.flag('scrap_broken')) { e.broken = true; e.act = 'broken'; e.hp = 0; } e.mem = { n: 0, past: [], open: 0, clock: 0 }; e.useMana = 0; },
    onHit(e, w) { const m = e.mem; if (m.open > 0) return { dmg: Math.max(1, S.atk(w.G) + 1) * 2, still: true }; m.tries = (m.tries || 0) + 1; e.aggro = true; m.angry = true; if (m.calm) { m.calm = false; R.to(e, 'idle'); } if (m.tries === 3) w.run(function* () { yield { say: H.has(w, 'hack_device') ? 's7_scrap_hint2' : 's7_scrap_hint' }; }); return { block: true }; },
    update(e, w, dt) {
      const m = e.mem, p = w.player; if (!m.on) return; if (m.calm) { e.act = null; e.moving = false; R.face(e, w, 2, dt); return; } if (U.dist(e, p) > 420) { e.aggro = false; return; } e.aggro = true;
      if (m.open > 0) { m.open -= dt; e.act = 'exposed'; if (m.open <= 0) { e.act = null; R.to(e, 'idle'); } return; }
      m.clock += dt; if (e.state !== 'echo') { m.rec = (m.rec || 0) + dt; if (m.rec > .1) { m.rec = 0; m.past.push([e.x, e.y]); if (m.past.length > 30) m.past.shift(); } }
      if (e.state === 'idle') { // 비틀거리며 다가온다
        e.act = null; const a = U.ang(e, p) + Math.sin(w.time * 2.1) * 1.1; e.face = a; if (U.dist(e, p) > 60) R.go(e, w, a, e.speed, dt); if (w.frame % 24 === 0) w.fx('spark', e.x, e.y - 20, { n: 4 });
        if (m.clock > 12 && m.past.length > 20) { m.clock = 0; R.to(e, 'echo'); m.path = m.past.slice(); m.chainAt = m.lastChain; w.sfx('slow_on', { vol: .5 }); return; }
        if (e.t > 1.7) { m.n++; if (m.n % 3 === 0) this.slow(e, w); this.chain(e, w); }
      } else if (e.state === 'chain') { e.act = e.t < .62 ? 'warn' : 'attack'; if (e.t > 1.75) { R.to(e, 'sit'); e.act = 'exposed'; w.sfx('power_down', { vol: .5 }); if (!w.flag('s7_scrap_sit_seen')) { w.set('s7_scrap_sit_seen'); w.toast('불꽃을 다 쏟았다. 지금은 다가가도 된다.'); } } }
      else if (e.state === 'sit') { e.act = 'exposed'; if (e.t > 3.2) { e.act = null; R.to(e, 'idle'); } }
      else if (e.state === 'echo') { // 잔상이 먼저 보이고, 0.8초 뒤 이전 3초를 그대로 되풀이한다
        e.act = 'warn'; const k = Math.floor((e.t - .8) * 10); if (k >= 0) { e.act = null; const q = m.path[Math.min(k, m.path.length - 1)]; if (!w.blocked(q[0], q[1], e.hw, e.hh, true, e)) { e.x = U.approach(e.x, q[0], 400 * dt); e.y = U.approach(e.y, q[1], 400 * dt); } if (k > 18 && !m.again) { m.again = true; if (m.chainAt) this.bolts(e, w, m.chainAt, .6); } } if (e.t > 3.9) { m.again = false; R.to(e, 'idle'); }
      }
    },
    // 쇠붙이 셋을 차례로 잇는다. 아론 가까이의 것부터 고른다
    chain(e, w) { const p = w.player, near = [...(w.temp.metal || [])].sort((a, b) => U.dist(a, p) - U.dist(b, p)).slice(0, 3).sort((a, b) => U.dist(a, e) - U.dist(b, e)), pts = [{ x: e.x, y: e.y }, { x: p.x, y: p.y }, ...near.slice(0, 2)]; e.mem.lastChain = pts; R.to(e, 'chain'); w.sfx('jolt_warn'); this.bolts(e, w, pts, .6); },
    bolts(e, w, pts, warn) { for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; w.hazard({ shape: 'line', kind: 'bolt', x: a.x, y: a.y, x2: b.x, y2: b.y, w: 20, warn: warn + i * .16, active: .5, dmg: e.atk, src: e, sfx: 'electric', silent: i > 0, onActive: h => { w.fx('spark', h.x2, h.y2, { n: 9 }); e.mem.link = w.time; } }); } },
    slow(e, w) { const p = w.player; w.add({ kind: 's7_slow', x: p.x, y: p.y, r: 60, life: 6 }); },
    linked: (e, w) => e.state === 'chain' || (e.mem.link !== undefined && w.time - e.mem.link < .5),
    talk(e, w) {
      const m = e.mem; if (e.broken) return undefined; if (e.repaired) return { label: '말 걸기', use: () => w.say(w.flag('locked_world') && !w.flag('s7_door_said') ? (w.set('s7_door_said'), 's7_door_repaired') : 's7_scrap_again') };
      if (!m.on || m.open > 0 || !(e.state === 'sit' || m.calm)) return null; const need = M.scrapNeed(w.G.record), r = M.scrapStep(w.G.record, w.G.items);
      return r.ok ? { label: '부품 끼우기', r: 8, use: () => w.run('s7_scrap_fix', e) } : need ? { label: '살펴보기', r: 8, use: () => w.run('s7_scrap_wait_ev', e) } : null;
    },
    friend(e, w, dt) { R.face(e, w, 2, dt); },
    onBroken(e, w) { w.set('scrap_broken'); },
  });
  // 보스 막대는 남은 생명력, 부순 뒤의 일반 처리(LV·부품)는 엔진 그대로
  X['broke:scrap'] = function* (w) {
    yield { say: 's7_scrap_broken' }; settle(w); if (!S.count(w.G, 'watch')) w.give('watch'); w.G.items.pressure_valve = S.count(w.G, 'pressure_valve') + 1; w.G.items.fine_gear = S.count(w.G, 'fine_gear') + 1; w.toast('압력 밸브와 정밀 톱니도 떨어져 있다.'); yield* door(w);
  };
  function settle(w) { w.set('zone_dump'); w.autosave = true; }
  function* door(w) { if (!w.flag('locked_world')) return; yield .6; const x = 25 * T, y = 8.9 * T; w.look(x, y, 1.2); w.sfx('door'); w.fx('dust', x, y, { n: 16 }); w.reload(); yield { say: 's7_door' }; }
  X.s7_scrap_fix = function* (w, e) {
    const r = M.scrapStep(w.G.record, w.G.items); if (!r.ok) return; w.look(e.x, e.y - 8, 1.45); w.dropHazards(e); e.fix = 0; e.act = 'exposed'; e.exposed = .01; w.temp.hint = 'E를 누르고 있기'; let idle = 0, tick = 0;
    yield () => { if (w.input.held.act) { idle = 0; e.fix += RW.DT / 1.9; const n = Math.floor(e.fix * 12); if (n !== tick) { tick = n; w.sfx('repair_tick', { pitch: .8 + e.fix * .8 }); w.fx('spark', e.x, e.y - 20, { n: 3 }); } } else { idle += RW.DT; e.fix = Math.max(0, e.fix - RW.DT * .5); } return e.fix >= 1 || idle > 2.5; };
    w.temp.hint = null; e.exposed = 0; const ok = e.fix >= 1; e.fix = 0; if (!ok) return;
    for (const [k, n] of Object.entries(r.use)) S.takeItem(w.G, k, n); w.G.record = r.rec; w.sfx('repair_done'); w.fx('repaired', e.x, e.y - 20); e.mem.calm = true; e.mem.angry = false; e.aggro = false; e.act = null; yield .5; yield { say: 's7_scrap_step_' + r.rec.scrap_steps };
    if (!r.done) { w.autosave = true; return; } yield { say: 's7_scrap_end' }; if (w.acid) yield { say: 's7_scrap_end_acid' }; w.set('repaired_scrap'); w.set('scrap_repaired'); e.repaired = true; if (!H.has(w, 'hack_device')) { w.set('has_hack'); w.give('hack_device'); } settle(w); yield* door(w);
  };
  X.s7_scrap_wait_ev = function* (w, e) { const m = e.mem; m.calm = true; e.aggro = false; e.act = null; w.dropHazards(e); if (!w.flag('s7_need_said')) { w.set('s7_need_said'); yield { say: 's7_scrap_need' }; } else yield { say: 's7_scrap_wait' }; const n = M.scrapNeed(w.G.record); if (n) w.toast('필요한 부품: ' + Object.entries(n).map(([k, c]) => `${RW.ITEMS[k].name} ${S.count(w.G, k)}/${c}`).join(', ')); };
  X.s7_scrap_meet_ev = function* (w) { const e = w.robots('scrap')[0]; if (!e || e.repaired || e.broken) return; w.look((e.x + w.player.x) / 2, (e.y + w.player.y) / 2, 1.3); yield .8; yield { say: w.acid ? 's7_scrap_meet' : 's7_scrap_meet_alone' }; if (w.flag('locked_world')) yield { say: 's7_scrap_locked' }; yield { say: 's7_scrap_sit' }; w.set('s7_met_scrap'); e.mem.on = true; R.to(e, 'idle'); };

  // ---- 물건 ----
  RW.Things.define('s7_heap', { solid: [-14, -12, 28, 12], init(e, w) { e.rad = 14; e.key = 's7_heap_' + e.n; e.empty = w.flag(e.key) || (e.item === 'hack_device' && H.has(w, 'hack_device')); }, usable: (e, w) => ({ label: e.empty ? '살펴보기' : '뒤지기', r: 4, use: () => e.empty ? w.say('s7_heap_empty') : w.run('s7_heap_ev', e) }) });
  X.s7_heap_ev = function* (w, e) { for (let i = 0; i < 3; i++) { w.sfx('rubble', { vol: .5 }); w.fx('spark', e.x, e.y - 10, { n: 3 }); yield .3; } e.empty = true; w.set(e.key); if (e.item === 'hack_device') { yield { say: 's7_scrap_hack' }; w.give('hack_device'); w.G.tool = 'hack_device'; w.toast('L · 불꽃이 이어진 순간에 쓴다.', 'hack_device'); } else { yield { say: 's7_heap' }; w.give(e.item, e.cnt || 1); } w.autosave = true; };
  // 시간이 늦게 흐르는 원. 안에서는 절반 빠르기
  RW.Things.define('s7_slow', { init(e) { e.floorDraw = (b, q) => { const k = Math.min(1, q.t * 2, (q.life - q.t) * 2); b.beginPath(); b.ellipse(Math.round(q.x), Math.round(q.y), q.r, q.r * .8, 0, 0, 6.283); b.fillStyle = `rgba(120,150,255,${.2 * k})`; b.fill(); b.strokeStyle = `rgba(190,210,255,${.6 * k})`; b.lineWidth = 1.5; b.stroke(); }; e.draw = () => {}; }, update(e, w) { const p = w.player, on = Math.hypot(p.x - e.x, (p.y - e.y) * 1.25) < e.r; if (on) { w.temp.speed = .5; w.temp.slowBy = e; } else if (w.temp.slowBy === e) { w.temp.speed = 1; w.temp.slowBy = null; } if (e.t > e.life) { if (w.temp.slowBy === e) { w.temp.speed = 1; w.temp.slowBy = null; } e.gone = true; } } });
  // 해킹 장치: 이어진 불꽃을 붙잡는다. 어긋난 광고판에도 쓴다
  RW.Tools.define('hack_device', { use(w, p) {
    p.toolCd = .5; const e = w.robots('scrap')[0]; if (e && !e.repaired && !e.broken && e.mem.on && U.dist(e, p) < 330) { if (R.get('scrap').linked(e, w)) { w.dropHazards(e); e.mem.open = 1.5; e.mem.link = undefined; R.to(e, 'idle'); w.sfx('electric'); w.sfx('expose'); w.fx('expose', e.x, e.y - 26); w.kick(4); w.stop(.08); } else { w.sfx('ui_cancel'); w.bubble(e, '치직', .6); } return; }
    const b = w.ents.find(q => q.kind === 's7_board' && U.dist(q, p) < 80); if (b) { w.run('s7_board_ev', b); return; } w.sfx('ui_cancel'); w.say('s7_hack_no');
  } });
})(globalThis);
