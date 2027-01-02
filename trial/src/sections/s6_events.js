// 6섹션 이벤트 1: 등록, 우주 정비소(배터리, 버릴 것), 궤도 화면, 기계팔, 추락
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, S = RW.State, X = RW.Scripts, H = RW.S6, T = 32;
  RW.registerSection(6, { n: 6, name: '난 혼자가 아니다', enemies: [], start: { map: 's6_station', spawn: 'dock' } });
  // 장면의 일부만. 끝을 비우면 끝까지
  H.part = (id, a, b) => (RW.DIALOGUE[id] || []).slice(a, b);
  H.friends = G => Object.keys(G.flags).filter(k => /^repaired_/.test(k) && G.flags[k]).map(k => k.slice(9));
  H.box = (w, id) => w.robots(id)[0];
  const prevGoal = RW.Objective;
  RW.Objective = G => {
    const f = G.flags, m = String(G.map || ''); if (!m.startsWith('s6_')) return prevGoal ? prevGoal(G) : '';
    if (m === 's6_station') return !f.s6_power ? '떠다니는 배터리를 꽂는다.' : !f.s6_weight_done ? '무거운 것을 창밖으로 던진다.' : '로켓에 탄다.';
    if (m === 's6_crater' || m === 's6_plain') return f.s6_song_night ? '불빛이 떨어진 곳으로 간다.' : '고칠 수 있는 것부터 고친다.'; if (m === 's6_second') return !f.pump_fixed ? '마을을 지나 펌프장으로 간다.' : ''; if (m === 's6_home') return '산길을 오른다.'; return '';
  };

  // ---- 정비소 ----
  H.stationStart = w => {
    const p = w.player, f = w.G.flags; Object.assign(p, { vx: 0, vy: 0, hold: null, latched: true }); w.temp.noJump = false;
    if (f.s6_weighing && !f.s6_weight_done) H.spill(w); if (f.s6_power && !f.s6_weight_done) w.emit({ music: 'space' });
  };
  X.s6_dock = function* (w) { if (w.flag('s6_docked')) return; w.set('s6_docked'); w.look(24 * T, 15 * T, 1.1); yield 1.2; yield { say: 's6_dock' }; w.autosave = true; };
  X.s6_look_orbit = function* (w) { w.travel('s6_orbit', 'view'); };
  H.plug = (w, s, e) => {
    if (s.on || e.gone) return; s.on = true; if (w.player.hold === e) w.player.hold = null; e.gone = true; w.set('s6_bat' + s.n); w.sfx('charge'); w.fx('repaired', s.x, s.y - 10); w.kick(2);
    if ([0, 1, 2, 3].every(n => w.flag('s6_bat' + n))) w.run(function* () { yield .5; w.set('s6_power'); w.sfx('power_down', { pitch: 1.8 }); w.look(30 * T, 15 * T, 1.15); yield 1; }); w.autosave = true;
  };
  H.loose = G => Object.keys(G.items).filter(i => RW.ITEMS[i] && !H.keeps(i) && G.items[i] > 0);
  const need = G => Math.min(6, H.loose(G).length + Object.keys(G.flags.discarded || {}).length);
  H.load = G => { const n = need(G), k = Object.keys(G.flags.discarded || {}).length; return n ? U.clamp(1 - k / n, 0, 1) : 0; };
  // 공구상자가 열리고 짐이 떠오른다. 간직한 것도 함께 떠다닌다
  H.spill = w => {
    const G = w.G, rank = { weapon: 0, key: 1, armor: 2, heal: 3, part: 4 }, ids = H.loose(G).sort((a, b) => rank[RW.ITEMS[a].kind] - rank[RW.ITEMS[b].kind]), pick = []; // 갈래마다 골고루
    for (let k = 0; pick.length < Math.min(12, ids.length); k = (k + 1) % 5) { const i = ids.findIndex(q => !pick.includes(q) && rank[RW.ITEMS[q].kind] === k); if (i >= 0) pick.push(ids[i]); }
    for (const id of ['radio', 'wrench', 'wrench_tuned', 'fourth_cup', 'wrist_tag', 'three_screws']) if (S.count(G, id)) pick.push(id);
    pick.forEach((id, i) => { const a = i * 2.4, r = 24 + i * 5; w.add({ kind: 's6_float', item: id, x: 37 * T + Math.cos(a) * r, y: 16 * T + Math.sin(a) * r * .8, vx: Math.cos(a) * 26, vy: Math.sin(a) * 22, cool: 1.2 }); });
  };
  X.s6_weigh = function* (w) {
    if (w.flag('s6_weighing')) return; w.set('s6_weighing'); const p = w.player; p.vx = p.vy = 0; w.look(37 * T, 16 * T, 1.2); w.sfx('alarm', { vol: .3 }); yield .6; yield { say: 's6_weight' }; w.sfx('gate_open'); H.spill(w); yield .7; if (!need(w.G)) yield* done(w); w.autosave = true;
  };
  function* done(w) { w.set('s6_weight_done'); for (const e of w.ents) if (e.kind === 's6_float' && e.item) { e.vx = (37 * T - e.x) * .9; e.vy = (16 * T - e.y) * .9; } w.sfx('secret'); yield .5; yield { say: 's6_weight_done' }; if (w.player.hold) { w.player.hold.held = false; w.player.hold = null; } for (const e of w.ents) if (e.kind === 's6_float' && e.item) e.gone = true; w.autosave = true; }
  H.discard = (w, e) => {
    const G = w.G, id = e.item, n = S.count(G, id), kind = RW.ITEMS[id].kind; e.gone = true; if (!n) return; const box = G.flags.discarded = Object.assign({}, G.flags.discarded); box[id] = (box[id] || 0) + n; S.takeItem(G, id, n);
    if (!G.weapon) for (const i of ['wrench', 'wrench_tuned']) if (S.count(G, i)) S.equip(G, i); if (!G.armor) for (const a of ['robe', 'robe_patched', 'sturdy_robe']) if (S.count(G, a)) S.equip(G, a);
    w.sfx('throw', { pitch: .6 }); w.fx('dust', e.x, e.y, { n: 6 }); w.temp.tipT = w.time;
    w.run(function* () { yield .35; const s = 's6_weight_' + kind; if (RW.DIALOGUE[s] && !w.flag('ev_' + s)) { w.set('ev_' + s); yield { say: s }; } if (H.load(w.G) <= 0 && !w.flag('s6_weight_done')) yield* done(w); });
  };

  // ---- 창밖의 지구 ----
  const PLACES = [['cabin', .10, .12], ['forest', .13, .3], ['village', .18, .05], ['tunnel_rail', .23, .34], ['s2_city', .34, .5], ['s2_johnny', .40, .2], ['s2_openSea', .45, .45], ['s3_beach', .52, .6], ['s3_base', .56, .4], ['s4_indust', .66, .3], ['s4_midair', .70, .05], ['s4_factory', .74, .45], ['s5_lobby', .82, .25], ['s5_launch', .86, .4]];
  H.places = G => { const seen = Object.keys(RW.MAPS).filter(id => G.flags['seen_' + id] && !/^(t_|s6_|s7_)/.test(id)), a = PLACES.filter(p => seen.includes(p[0])); for (const id of seen) if (!a.some(p => p[0] === id) && a.length < 26) { const h = U.hash(id); a.push([id, (h % 1000) / 1000, (h >> 10) % 100 / 100 * .7]); } return a.map(([id, x, y]) => ({ id, x, y: y - .3 })); };
  H.orbitStart = w => { w.temp.orb = { rot: .1, v: 0, places: H.places(w.G), sel: null, t: 0, pink: !!w.G.flags.greedy_friend, lights: H.friends(w.G) }; w.player.hidden = true; };
  RW.Player.modes.s6_orbit = (p, w, inp) => {
    const o = w.temp.orb, d = H.dirOf(inp.held); o.t += RW.DT; o.v += ((d.x || .04) * .22 - o.v) * .06; o.rot = (o.rot + o.v * RW.DT + 1) % 1; const near = q => Math.abs(U.adiff(q.x * 6.283, o.rot * 6.283));
    let b = null; for (const q of o.places) if (near(q) < .5 && (!b || near(q) < near(b))) b = q; if (b !== o.sel) { o.sel = b; if (b) w.sfx('ui_move', { vol: .5 }); } const e = w.find('s6_globe'); if (e) e.bubble = b ? { text: RW.MAPS[b.id].name, t: 1 } : null;
    if (o.t > .4 && ['act', 'space', 'cancel', 'attack'].some(k => inp.pressed.includes(k))) { const next = w.G.flags.s6_orbit_next; if (next && RW.Scripts[next]) { delete w.G.flags.s6_orbit_next; w.run(next); } else w.travel('s6_station', 'window'); }
  };
  RW.Things.define('s6_globe', { init(e) { e.draw = H.art && H.art.globe; } });

  // ---- 기계팔 ----
  RW.Things.define('s6_arm', { init(e) { e.draw = H.art && H.art.arm; } }); RW.Things.define('s6_mem', { init(e) { e.draw = H.art && H.art.mem; }, update() {} });
  X.s6_copy = function* (w) {
    const p = w.player, G = w.G; if (w.flag('s6_copied')) return; p.vx = p.vy = 0; w.set('s6_copied'); w.emit({ music: null }); w.look(p.x, p.y - 30, 1.3); w.sfx('radio'); w.kick(3); yield .7; yield { say: H.part('s6_copy', 0, 2) };
    const cx = p.x + 96, cy = p.y - 92, arm = w.add({ kind: 's6_arm', x: cx, y: cy + 40, cx, cy, tx: p.x, ty: p.y - 24, k: 0 }); w.sfx('grind'); yield () => { arm.k = Math.min(1, arm.k + .05); return arm.k >= 1; }; w.sfx('clang'); w.kick(7); w.stop(.1); yield .3; yield { say: H.part('s6_copy', 2, 3) };
    // 버둥거릴 수 있다. 벗어날 수는 없다
    const hx = p.x, hy = p.y; let t = 0, pull = 0, n = 0; const mem = ['tree_pine', 'item_redbean_bread', 'item_crossbow', 'house_small', 'item_basket', 'item_cream_bread', 'lantern', 'item_round_stone', 'item_milk', 'cups'].filter(k => RW.PROPS[k]), kin = H.friends(G).filter(k => RW.SPRITES[k]).slice(0, 10);
    yield () => {
      t += RW.DT; const pr = w.input.pressed; if (pr.includes('space') || pr.some(k => ['left', 'right', 'up', 'down', 'attack'].includes(k))) { pull = Math.min(11, pull + 6); w.sfx('creak', { pitch: 1 + pull * .04 }); w.kick(2); p.hurtT = .12; } pull = Math.max(0, pull - 22 * RW.DT);
      p.x = hx - pull; p.y = hy + pull * .4; arm.tx = p.x; arm.ty = p.y - 24; const want = Math.floor(t / 6 * (mem.length + kin.length)); while (n < want) { const i = n++, m = i % 2 && kin.length ? { sprite: kin[(i >> 1) % kin.length] } : { prop: mem[(i >> 1) % mem.length] }; w.add(Object.assign({ kind: 's6_mem', x: p.x, y: p.y + .2, x0: p.x, y0: p.y - 26, x1: cx, y1: cy, born: w.time, noblock: true }, m)); w.sfx('bit', { pitch: 1.5 - t * .15 }); }
      return t >= 6;
    }; p.hurtT = 0; p.x = hx; p.y = hy; for (const e of w.ents) if (e.kind === 's6_mem') e.gone = true;
    if (w.acid) { w.acid.form = 'wait'; w.acid.x = p.x - 40; w.acid.y = p.y - 6; } yield { say: H.part('s6_copy', 3, 5) }; w.sfx('charge'); w.kick(8); w.fx('explode', cx, cy); arm.child = true; if (w.acid) w.acid.form = 'hurt'; yield .8; yield { say: H.part('s6_copy', 5) };
    // 추락: 가진 것이 다 떨어져 나가고 공구상자만 곁에 있다
    arm.k = 0; const box = G.flags.discarded = Object.assign({}, G.flags.discarded); for (const id of H.loose(G)) { const c = S.count(G, id); box[id] = (box[id] || 0) + c; S.takeItem(G, id, c); } if (!S.count(G, 'wrench') && !S.count(G, 'laser_sword')) S.addItem(G, 'wrench'); G.weapon = S.count(G, 'wrench') ? 'wrench' : 'laser_sword';
    let y = 0; w.sfx('fall'); yield () => { y += 5; p.y = hy + y; p.fall = { t: Math.min(.4, y / 260) }; return y > 150; }; p.fall = null; w.travel('s6_crater', 'crash');
  };
  X.s6_mars_wake = function* (w) { if (w.flag('s6_awake')) return; w.set('s6_awake'); w.G.hp = w.G.maxHp; const p = w.player; w.emit({ music: null }); w.look(p.x, p.y - 8, 1.5); w.sfx('wind'); p.hurtT = 2; yield 2; p.hurtT = 0; yield { say: 's6_mars_wake' }; w.autosave = true; };
})(globalThis);
