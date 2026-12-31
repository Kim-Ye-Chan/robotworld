// 3섹션 공통: 섹션 등록, 갈고리, 숨기, 물건, 임시 그림 이름
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, S = RW.State, D = RW.Things.define, T = 32;
  RW.registerSection(3, { n: 3, name: '비밀의 섬', enemies: ['sentry', 'searchlight', 'burner', 'jener'], start: { map: 's3_beach', spawn: 'wreck' } });
  if (!RW.ITEMS.branch) RW.ITEMS.branch = { name: '나뭇가지', kind: 'weapon', atk: 1, hits: 1, desc: '손에 잡힌 것. 옹이가 손잡이 노릇을 한다.', region: 'island' };
  // 통행값. *_wall/_face/_base/_one은 벽이다
  for (const p of ['grotto', 'base', 'fuel', 'lab']) for (const s of ['wall', 'face', 'base', 'one']) RW.TileKinds[p + '_' + s] = 1; for (const s of ['jcliff_face', 'jcliff_base', 'jcliff_one']) RW.TileKinds[s] = 1; for (const s of ['surf', 'ocean', 'stream', 'harbor', 'molten']) RW.TileKinds[s] = 2;
  for (const s of ['sand_dry', 'groove_h', 'groove_v', 'jungle', 'jungle_leaf', 'jungle_path', 'mud', 'tall_reed', 'jcliff_top', 'grotto_floor', 'base_ground', 'hazard', 'fuel_floor', 'fuel_grate', 'ash_floor', 'ember_floor', 'belt_n', 'belt_s', 'belt_e', 'belt_w', 'lab_floor']) RW.TileKinds[s] = 0;
  // 전용 타일이 올라오기 전까지 비슷한 그림을 빌린다. 디자이너가 같은 이름으로 등록하면 그쪽을 쓴다
  const kinds = { sand_wet: 0, base_floor: 0, scorch: 0 }, from = { sand_wet: 'path_b', base_floor: 'tunnel_stone', scorch: 'rubble' };
  Object.assign(RW.TileKinds, kinds); if (RW.TILES && RW.TILES.index) for (const k in from) { if (!RW.TILES.index[k]) RW.TILES.index[k] = RW.TILES.index[from[k]]; }
  const X3 = RW.S3 = {
    pr: (name, alt) => RW.PROPS[name] ? name : alt,
    friend: w => w.flag('acid_repaired') && !w.flag('broke_track'), // 트래크가 오는 여행인가
    broke: (G, map) => Object.keys(G.flags).filter(k => k.startsWith('broke_' + map)).length,
    lost: G => !!G.stash,
    // 난파: 공구를 잃는다. 음식 셋과 이야기 물건만 남고 나머지는 보관된다
    wreck(w) {
      const G = w.G; if (G.stash) return; const keep = {}, food = Object.keys(G.items).filter(i => RW.ITEMS[i] && RW.ITEMS[i].kind === 'heal'); let n = 3; for (const i of food) { const k = Math.min(n, G.items[i]); if (k > 0) { keep[i] = k; n -= k; } }
      for (const i of Object.keys(G.items)) if (RW.ITEMS[i] && RW.ITEMS[i].kind === 'key' && !RW.Tools.get(i) && i !== 'toolbox') keep[i] = G.items[i]; const armor = G.armor; if (armor) keep[armor] = 1;
      const rest = {}; for (const i of Object.keys(G.items)) { const r = G.items[i] - (keep[i] || 0); if (r > 0) rest[i] = r; } G.stash = { items: rest, weapon: G.weapon, tool: G.tool || null }; G.items = keep; G.weapon = null; G.armor = armor; G.tool = null; S.addItem(G, 'branch'); S.equip(G, 'branch');
    },
    restore(w) { const G = w.G, s = G.stash; if (!s) return; S.takeItem(G, 'branch', S.count(G, 'branch')); for (const i of Object.keys(s.items)) G.items[i] = (G.items[i] || 0) + s.items[i]; G.weapon = s.weapon && G.items[s.weapon] ? s.weapon : G.weapon; G.tool = s.tool; delete G.stash; },
  };

  // ---- 자석 갈고리 ----
  const line = (w, p, x, y, y2) => w.add({ kind: 'hookline', x: p.x, y: p.y + 2, tx: x, ty: y2 ?? y - 12, life: .28 });
  D('hookline', { update(e, w, dt) { e.life -= dt; e.x = w.player.x; e.y = w.player.y + 2; if (e.life <= 0) e.gone = true; }, init(e) { e.draw = (b, q) => { b.strokeStyle = '#1d1020'; b.lineWidth = 3; b.beginPath(); b.moveTo(q.x, q.y - 20); b.lineTo(q.tx, q.ty); b.stroke(); b.strokeStyle = '#b9c4d0'; b.lineWidth = 1; b.stroke(); b.fillStyle = '#e8543c'; b.fillRect(q.tx - 3, q.ty - 3, 6, 6); }; } });
  RW.Tools.define('hook', { use(w, p) {
    p.toolCd = .55; w.sfx('throw'); let best = null, bd = 1e9; const clear = q => { const d = U.dist(p, q), n = Math.ceil(d / 10); for (let i = 1; i < n - 1; i++) if (w.kindAt(U.lerp(p.x, q.x, i / n), U.lerp(p.y, q.y, i / n)) === 1) return false; return true; };
    for (const e of w.ents) { const m = e.kind === 'robot' ? RW.Robots.get(e.id) : RW.Things.get(e.kind); if (!m || !m.onHook || e.repaired || e.broken || e.hidden) continue; const d = U.dist(p, e), a = Math.abs(U.adiff(p.aim, U.ang(p, e))); if (d > 216 || a > .62 || d < 8 || !clear(e)) continue; const s = d + a * 90; if (s < bd) { bd = s; best = [e, m]; } }
    if (!best) { line(w, p, p.x + Math.cos(p.aim) * 150, p.y + Math.sin(p.aim) * 150); return; } line(w, p, best[0].x, best[0].y); w.sfx('clang'); w.fx('spark', best[0].x, best[0].y - 12, { n: 5 }); best[1].onHook(best[0], w, p);
  } });
  // 나를 끌고 가는 쇠고리
  D('hook_ring', { onHook(e, w, p) { const a = { x: p.x, y: p.y }, q = { x: (e.lx ?? e.x / T) * T, y: (e.ly ?? e.y / T + .4) * T }, d = Math.hypot(q.x - a.x, q.y - a.y); if (d < 20) return; w.run(function* () { let k = 0; const ac = w.acid; yield () => { k = Math.min(1, k + 340 * RW.DT / d); p.x = U.lerp(a.x, q.x, k); p.y = U.lerp(a.y, q.y, k); p.z = Math.sin(k * Math.PI) * 16 + .01; return k >= 1; }; p.z = 0; p.safe = { x: q.x, y: q.y }; w.sfx('land'); w.fx('dust', p.x, p.y, { n: 6 }); if (ac) { ac.x = p.x - 14; ac.y = p.y; ac.trail = []; } }); }, init(e) { e.art = e.art || 'hook_post'; } });
  // 쇠상자: 밀 수도 있고 갈고리로 한 칸씩 끌 수도 있다. 벨트가 나르고 물길이나 틈에 빠진다
  const PB = RW.Things.get('pushbox');
  D('ironbox', {
    init(e, w) { PB.init(e, w); e.sinks = true; e.home = { x: e.x, y: e.y }; if (!e.draw) e.art = e.art || 'iron_crate'; },
    onHook(e, w, p) { const dx = p.x - e.x, dy = p.y - (e.y - e.block.h / 2); if (Math.abs(dx) > Math.abs(dy)) PB.shove(e, w, Math.sign(dx), 0); else PB.shove(e, w, 0, Math.sign(dy)); },
    update(e, w, dt) {
      if (!e.to) { const f = w.map.forces.find(q => q.belt && e.x > q.x && e.x < q.x + q.w && e.y - 14 > q.y && e.y - 14 < q.y + q.h); if (f) PB.shove(e, w, Math.sign(f.fx), Math.sign(f.fy)); }
      if (!e.to) { const cx = e.x, cy = e.y - e.block.h / 2, k = w.kindAt(cx, cy); if (k === 2 || k === 3) { w.sfx(k === 2 ? 'water_flow' : 'fall'); w.fx('splash', cx, cy); if (e.onSink) { e.onSink(w, e); w.remove(e); } else { e.to = null; w.delBlock(e.block); e.x = e.home.x; e.y = e.home.y; e.block.x = e.x - e.block.w / 2; e.block.y = e.y - e.block.h; w.addBlock(e.block); } return; } }
      PB.update(e, w, dt);
    },
  });
  D('s3_floorplate', { init(e) { e.floorDraw = (b, q) => { b.fillStyle = q.on ? '#6fae6a' : '#a0643c'; b.fillRect(q.x - 13, q.y - 13, 26, 26); b.strokeStyle = '#1d1020'; b.strokeRect(q.x - 13, q.y - 13, 26, 26); }; }, update(e, w) { const on = w.ents.some(q => q.kind === 'ironbox' && Math.abs(q.x - e.x) < 14 && Math.abs(q.y - 14 - e.y) < 14); if (on && !e.on) { e.on = true; w.sfx('lever'); w.kick(3); if (e.flag) w.set(e.flag); w.autosave = true; } } });
  // 멀리 있는 레버·밸브도 갈고리로 당긴다
  for (const k of ['lever', 'valve']) { const m = RW.Things.get(k); m.onHook = (e, w) => { if (e.far) m.hit(e, w); }; }

  // ---- 숨기 ----
  const SP = 26;
  RW.Stealth = {
    update(w, dt) {
      const p = w.player, st = w.temp.st = w.temp.st || { still: 0, run: 0, prints: [], step: 0, board: 0 }; st.grass = /tallgrass|tall_reed/.test(w.tileAt(p.x, p.y)); st.still = p.moving || p.atk ? 0 : st.still + dt; st.run = p.moving ? st.run + dt : 0; w.temp.hidden = st.grass && st.still >= 1 && p.z <= 0;
      // 어시드 보드: 풀숲이 아닌 곳에서 Q를 누른 채 달리면 최대 4초 동안 발자국이 남지 않는다
      if (w.acid) { const want = w.input.held.slow && p.moving && !st.grass && st.board < 4; if (want && w.acid.form !== 'board') w.sfx('acid_beep'); if (want) { st.board += dt; w.acid.form = 'board'; w.temp.speed = 1.3; } else { if (w.acid.form === 'board') { Object.assign(w.acid, { form: 'walk', x: p.x - 14, y: p.y, trail: [] }); w.temp.speed = 1; } if (!w.input.held.slow) st.board = Math.max(0, st.board - dt * 1.5); } }
      const riding = w.acid && w.acid.form === 'board'; st.step += p.moving ? 118 * dt : 0;
      if (st.step > SP) { st.step = 0; if (!riding && p.z <= 0 && /sand_wet|mud/.test(w.tileAt(p.x, p.y))) st.prints.push({ x: p.x, y: p.y, t: 12, a: p.aim }); }
      for (const q of st.prints) q.t -= dt; while (st.prints.length && st.prints[0].t <= 0) st.prints.shift(); if (!st.pd) { st.pd = w.add({ kind: 'prints', x: 0, y: 0 }); }
      // 소리: 막고 걸으면(K) 조용하다
      st.noise = p.atk && p.atk.t < .05 ? 224 : p.moving && !p.guard && !riding ? st.run > 1.5 ? 150 : 80 : 0; if (st.noise) for (const e of w.robots('sentry')) if (!e.aggro && !e.repaired && !e.broken && !(e.exposed > 0) && U.dist(e, p) < st.noise && e.state !== 'look' && w.los(e, p)) { e.state = 'look'; e.t = 0; e.mem.la = U.ang(e, p); }
    },
    sees(e, w, range, cone) { return !w.temp.hidden && w.sees(e, range, cone); },
    // 바닥에 비치는 시야. 고치거나 드러나면 사라지고 다시 켠다
    cone(e, w, r, arc) { if (w.hazards.some(h => h.kind === 'vision' && h.src === e)) return; w.hazard({ shape: 'arc', kind: 'vision', x: e.x, y: e.y, r, ang: e.face, arc, warn: 1e9, dmg: 0, silent: true, src: e, follow: h => { h.x = e.x; h.y = e.y; h.ang = e.mem.look ?? e.face; } }); },
  };
  D('prints', { init(e) { const f = (b, q, w) => { const st = w.temp.st; if (st) for (const k of st.prints) { b.fillStyle = `rgba(60,40,24,${Math.min(.5, k.t / 10)})`; b.fillRect(Math.round(k.x + Math.sin(k.a) * 3) - 2, Math.round(k.y - Math.cos(k.a) * 3) - 1, 4, 3); } }; e.floorDraw = f; } });
})(globalThis);
