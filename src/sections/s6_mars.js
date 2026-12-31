// 6섹션 이벤트 2: 화성. 볕, 바퀴 자국, 거울, 사진, 생일 노래
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, X = RW.Scripts, H = RW.S6, D = RW.Things.define, T = 32, FOUR = ['opportunity', 'spirit', 'sojourner', 'curiosity'];
  H.four = w => FOUR.every(k => w.flag('repaired_' + k));
  // 분화구에 드는 볕. 60초에 한 번 오간다
  H.sunX = (w, y) => 40 * T + Math.sin(w.G.time * Math.PI * 2 / 60) * 8 * T + (y - 21 * T) * .3; H.lit = (w, e) => w.map.id !== 's6_crater' || Math.abs(e.x - H.sunX(w, e.y)) < 74;
  H.marsStart = w => { const f = w.G.flags; if (H.poseHook) H.poseHook(); w.temp.storm = f.s6_storm_on && !f.s6_storm_done ? 1 : 0; w.temp.still = 0; if (f.s6_opportunity && !f.repaired_opportunity || H.friends(w.G).some(k => FOUR.includes(k))) return; w.emit({ music: null }); }; // 음악은 바퀴를 하나 고친 뒤에야 들어온다
  D('s6_part', { init(e, w) { if (e.flag && w.flag(e.flag)) e.gone = true; e.draw = H.art && H.art.part; }, update(e, w) { if (U.dist(e, w.player) < 24 && w.player.z < 10) { e.gone = true; w.set(e.flag); w.sfx('pickup'); w.fx('open', e.x, e.y - 8); w.autosave = true; } } });
  D('s6_ice', { init(e, w) { e.block = { x: e.x - 24, y: e.y - 110, w: 48, h: 112 }; e.k = 0; e.draw = H.art && H.art.ice; void w; }, update(e, w, dt) {
    if (!w.flag('repaired_opportunity') || !w.flag('repaired_spirit')) return; const s = w.robots('spirit')[0]; if (!s) return; if (e.k > 0 || (U.dist(w.player, e) < 210 && w.player.x > 30 * T)) { e.beam = true; if (U.dist(s, e) > 130 && !(e.k > 0)) { H.roll(s, w, e.x - 100, e.y - 40, 190, dt); s.mem.busy = .2; return; } s.mem.busy = .2; s.face = U.ang(s, { x: e.x, y: e.y - 50 }); e.src = s; e.k += dt / 2.4; if (Math.floor(e.k * 14) !== e.tk) { e.tk = Math.floor(e.k * 14); w.sfx('laser', { vol: .25 }); w.fx('splash', e.x, e.y - 40 * w.rng()); } if (e.k >= 1) { w.set('s6_ice'); w.sfx('secret'); w.remove(e); w.autosave = true; } }
  } });
  D('s6_mirror', { solid: [-14, -10, 28, 12], init(e, w) { const v = w.G.flags['s6_mir' + e.n]; e.k = typeof v === 'number' ? v : H.MIRRORS[e.n].k; e.draw = H.art && H.art.mirror; }, usable: (e, w) => w.flag('s6_curio_on') ? null : { label: '돌리기', use: () => { e.k = [2, 3, 1, 0][e.k]; w.G.flags['s6_mir' + e.n] = e.k; w.sfx('lever'); w.fx('spark', e.x, e.y - 18, { n: 4 }); } } }); // / - \ |
  D('s6_ray', { init(e) { e.floorDraw = H.floor && H.floor.ray; }, update(e, w) { e.ray = H.trace(w); } });
  // 볕 한 줄기를 따라간다
  H.trace = w => {
    let { x, y, dx, dy } = H.RAY; x *= T; y *= T; const pts = [[x, y]], ms = w.ents.filter(q => q.kind === 's6_mirror'), c = w.robots('curiosity')[0]; let last = null, hit = false;
    for (let i = 0; i < 260; i++) { x += dx * 8; y += dy * 8; if (w.kindAt(x, y) === 1) break; if (c && Math.hypot(x - c.x, y - c.y) < 24) { hit = true; break; } const m = ms.find(q => q !== last && Math.abs(q.x - x) < 6 && Math.abs(q.y - y) < 6); if (m) { last = m; x = m.x; y = m.y; pts.push([x, y]); if (m.k === 0) [dx, dy] = [-dy, -dx]; else if (m.k === 1) [dx, dy] = [dy, dx]; else if ((m.k === 2 && dy) || (m.k === 3 && dx)) { dx = -dx; dy = -dy; } } }
    pts.push([x, y]); return { pts, hit };
  }; H.rayOn = w => { const r = w.find('s6_ray'); return !!(r && r.ray && r.ray.hit); };

  // 고친 로버들이 있을 곳
  H.friend = (e, w, dt) => {
    const p = w.player, m = e.mem, f = w.G.flags, d = U.dist(e, p); if (m.busy > 0) { m.busy -= dt; return; } if (w.temp.seats) return;
    if (w.map.id === 's6_plain') {
      if (f.s6_greedy_seen && (e.id === 'curiosity' || e.id === 'sojourner')) { H.openRoad(e, w, dt); return; }
      if (e.id === 'opportunity' && f.s6_storm_on && !f.s6_storm_done) { const t = H.TRACK, i = Math.min(t.length - 1, f.s6_track || 0), q = t[i]; if (U.dist(e, { x: q[0] * T, y: q[1] * T }) < 8) { if (i < t.length - 1 && d < 150) w.set('s6_track', i + 1); else if (d >= 150 && e.t > 1.1) { e.t = 0; w.sfx('acid_beep', { pitch: 1.5, vol: .7 }); w.fx('note', e.x, e.y - 40); } } else H.roll(e, w, q[0] * T, q[1] * T, 142, dt); e.t += dt; return; }
      if (e.id === 'spirit' && f.s6_storm_done && !f.repaired_sojourner) { H.roll(e, w, 41.4 * T, 25.6 * T, 90, dt); return; }
      if (e.id === 'sojourner' || (e.id === 'curiosity' && !f.repaired_sojourner)) { m.hop = (m.hop || 0) + dt; e.z = Math.max(0, Math.sin(m.hop * 7)) * (Math.floor(m.hop / 3) % 2 ? 7 : 0); return; }
    }
    const lead = e.id === 'spirit' ? w.robots('opportunity')[0] : p, dist = e.id === 'spirit' ? 44 : 78; if (!lead) return;
    if (U.dist(e, lead) > dist + 30 || m.go) { m.go = U.dist(e, lead) > dist; H.roll(e, w, lead.x, lead.y, U.dist(e, lead) > 260 ? 190 : 112, dt); } else if (e.z > 0) H.roll(e, w, lead.x, lead.y, 90, dt);
  };
  H.marsUpdate = (w, dt) => {
    const p = w.player, f = w.G.flags; w.temp.still = p.moving || p.atk || p.z > 0 ? 0 : (w.temp.still || 0) + dt; if (w.map.id !== 's6_plain') return;
    const on = f.s6_storm_on && !f.s6_storm_done; w.temp.storm = U.clamp((w.temp.storm || 0) + (on ? dt : -dt) * .8, 0, 1); if (!on) return; if (Math.floor(w.time / 3) !== w.temp.gust) { w.temp.gust = Math.floor(w.time / 3); w.sfx('wind', { vol: .6 }); }
    // 자국을 놓치면 바람이 자국 위로 떠민다
    const n = Math.max(1, Math.min(H.TRACK.length - 1, (f.s6_track || 0) + 1)); let b = null; for (let i = 0; i < n; i++) for (let k = 0; k <= 4; k++) { const [a, q] = [H.TRACK[i], H.TRACK[i + 1] || H.TRACK[i]], c = { x: U.lerp(a[0], q[0], k / 4) * T, y: U.lerp(a[1], q[1], k / 4) * T }, d = U.dist(c, p); if (!b || d < b.d) b = { ...c, d }; }
    w.temp.lost = b.d > 200 ? (w.temp.lost || 0) + dt : 0; if (w.temp.lost > 2.4) { w.temp.lost = 0; w.run(function* () { w.sfx('wind'); w.kick(6); yield .3; yield* w.walk(p, b.x, b.y, 420, 3); }); }
  };
  X.s6_storm = function* (w) { w.set('s6_storm_on'); w.sfx('wind'); w.kick(4); yield 1.1; yield { say: 's6_storm' }; };
  X.s6_storm_circle = function* () { yield { say: 's6_storm_circle' }; };
  X.s6_storm_end = function* (w) { w.set('s6_storm_done'); const s = w.robots('spirit')[0]; if (s) { s.x = w.player.x - 60; s.y = w.player.y + 30; } w.autosave = true; yield .2; };

  for (const id of FOUR) X['fixed:' + id] = function* (w, e) { w.look(e.x, e.y, 1.3); w.G.hp = w.G.maxHp; w.set('repaired_' + id); if (id === 'opportunity') yield* twirl(w, e); if (id === 'sojourner') for (let i = 0; i < 4; i++) { let t = 0; yield () => { t += RW.DT; e.z = Math.sin(Math.min(1, t / .3) * Math.PI) * 13; return t > .34; }; e.z = 0; w.sfx('stomp'); w.kick(2); } w.emit({ music: 'mars' }); yield { say: id + '_fixed' }; w.autosave = true; if (H.four(w)) { yield .6; w.set('s6_song_night'); w.travel('s6_plain', 'fire'); } };
  function* twirl(w, e) { const c = { x: e.x, y: e.y }; let t = 0; yield () => { t += RW.DT; const a = t * 4.4; e.face = a + 1.57; e.dir = U.dir4(Math.cos(e.face), Math.sin(e.face)); e.moving = true; e.stride += 2; e.x = c.x + Math.cos(a) * 26 - 26; e.y = c.y + Math.sin(a) * 20; if (Math.floor(t * 9) !== e.mem.dd) { e.mem.dd = Math.floor(t * 9); w.fx('dust', e.x, e.y, { n: 2 }); } return t > 4.28; }; e.x = c.x; e.y = c.y; e.moving = false; }
  // 기울어진 별 사진. 땅이 조금 찍혀 있다
  X.s6_photo = function* (w, e) { if (!w.flag('ev_s6_photo')) { w.set('ev_s6_photo'); yield { say: 'look_spirit_photo' }; } const o = w.add({ kind: 's6_overlay', draw: H.art && H.art.photo, x: w.cam.x, y: w.cam.y + 400 }); w.sfx('item_get', { vol: .5 }); yield .4; yield () => ['act', 'space', 'cancel', 'attack'].some(k => w.input.pressed.includes(k)); o.gone = true; w.sfx('ui_cancel'); void e; };
  X.s6_dig = function* (w, e) { const s = H.SITES[e.site], p = w.player; w.set('s6_dug' + e.site); for (let i = 0; i < 3; i++) { w.sfx('drill', { vol: .4 }); w.fx('dirt', e.x, e.y, { n: 8 }); p.hurtT = .08; yield .28; } p.hurtT = 0; e.gone = true; if (s.part) { w.add({ kind: 's6_part', x: e.x, y: e.y + 26, flag: 's6_part' + s.part, id: 'part' + s.part, cell: true }); w.sfx('secret'); } else w.fx('dust', e.x, e.y, { n: 10 }); };

  // ---- 생일 노래 ----
  X.s6_plain_enter = function* (w) { if (w.flag('s6_song_night') && !w.flag('song_done')) yield* song(w); };
  function* song(w) {
    const p = w.player, c = { x: 39.6 * T, y: 26 * T }; w.temp.seats = true; w.emit({ music: null }); w.map.dark = .62; w.map.lights.push({ x: c.x, y: c.y, r: 130, color: '#ffb060' }); w.add({ kind: 's6_overlay', follow() {}, x: c.x, y: c.y, draw: H.art && H.art.lamp });
    for (const [id, x, y, d] of [['sojourner', 0, -46, 0], ['curiosity', 74, -14, 2], ['opportunity', -72, -10, 3], ['spirit', -58, 34, 3]]) { const e = w.robots(id)[0]; Object.assign(e, { x: c.x + x, y: c.y + y, dir: d, face: [1.57, -1.57, 3.14, 0][d], z: 0 }); } p.x = c.x + 26; p.y = c.y + 44; p.dir = 1; w.look(c.x, c.y, 1.25); w.snapCam(); yield 1.2; yield { say: H.part('s6_song', 0, 4) };
    // 노래가 끝날 때까지 앉아 있을 수도, 일어설 수도 있다
    let t = 0, i = -1, up = 0; const N = H.NOTES, all = [...N, 0, 0]; yield () => { t += RW.DT; const h = H.dirOf(w.input.held); up = h.any ? up + RW.DT : 0; if (w.input.pressed.includes('cancel')) up = 9; const n = Math.floor(t / .62); if (n !== i) { i = n; const q = all[n]; if (q) { w.sfx('acid_beep', { pitch: q * 1.2 }); w.fx('note', c.x + 74, c.y - 70); } if (n % 2 === 0) { w.sfx('stomp', { vol: .35 }); for (const e of w.robots()) if (FOUR.includes(e.id)) e.hopT = w.time; } } for (const e of w.robots()) if (e.hopT !== undefined) e.z = Math.max(0, Math.sin((w.time - e.hopT) / .3 * Math.PI)) * (w.time - e.hopT < .3 ? 8 : 0); return up > .7 || n >= all.length; };
    for (const e of w.robots()) e.z = 0; w.set('song_done'); if (up <= .7) yield { say: H.part('s6_song', 4) }; yield .5; w.temp.seats = false; w.map.dark = .3; w.emit({ music: 'mars' }); w.add({ kind: 'look', x: c.x + 60, y: c.y + 40, scene: 'look_tag_mars', r: 8 }); w.autosave = true;
  }

  // ---- 그리디가 내려온다 ----
  X.s6_greedy_down = function* (w) {
    if (w.flag('s6_greedy_seen')) return; const p = w.player; w.emit({ music: null }); w.sfx('boss_rumble'); w.kick(5); const x = Math.min(64 * T, p.x + 118), k = w.add({ kind: 'npc', sprite: 'greedy_human', id: 'greedy_child', x, y: p.y, z: 230, dir: 2, talk: null }); w.look((p.x + x) / 2, p.y - 40, 1.2); yield () => { k.z = Math.max(0, k.z - 78 * RW.DT); return k.z <= 0; }; w.sfx('land'); w.fx('dust', k.x, k.y, { n: 12 }); p.dir = 3; yield .5; yield { say: H.part('s6_greedy_down', 0, 4) };
    w.sfx('boss_rumble'); const o = w.add({ kind: 's6_overlay', draw: H.art && H.art.fall, born: w.time, x: w.cam.x, y: w.cam.y + 400 }); w.kick(9); yield 2.6; o.gone = true; w.kick(12); w.sfx('boss_slam'); yield .4; yield { say: H.part('s6_greedy_down', 4) }; k.gone = true; w.set('s6_greedy_seen'); w.autosave = true;
  };
  D('s6_boulder', { init(e) { e.draw = H.art && H.art.boulder; if (!e.open) e.block = { x: e.x - 32, y: e.y - 112, w: 64, h: 122 }; } });
  H.openRoad = (e, w, dt) => {
    const b = w.find('s6_boulder'); if (w.flag('s6_tower_open') || !b) { if (e.id === 'curiosity') H.roll(e, w, 63.4 * T, 24 * T, 60, dt); return; }
    if (e.id === 'curiosity') { if (!b.open) { if (H.roll(e, w, b.x - 60, b.y - 44, 96, dt) || U.dist(e, { x: b.x - 60, y: b.y - 44 }) < 10) { b.push = (b.push || 0) + dt; w.kick(1); if (b.push > .5) { b.y -= 46 * dt; e.y -= 30 * dt; if (Math.floor(b.push * 4) !== b.g) { b.g = Math.floor(b.push * 4); w.sfx('rubble', { vol: .6 }); w.fx('dust', b.x, b.y, { n: 6 }); } if (b.push > 2.8) { b.open = true; w.unblock(b); w.sfx('stomp'); } } } } }
    else if (b.open && (H.roll(e, w, 68.6 * T, 25 * T, 84, dt) || U.dist(e, { x: 68.6 * T, y: 25 * T }) < 12)) { w.set('s6_tower_open'); w.sfx('charge'); w.sfx('power_down', { pitch: 1.7 }); w.autosave = true; }
  };
})(globalThis);
