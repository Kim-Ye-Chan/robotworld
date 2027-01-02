// 5섹션 공통: 섹션 등록, 문 앞의 판정, 엔딩과 기록, 배편, 임시 그림 이름
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, S = RW.State, T = 32;
  RW.registerSection(5, { n: 5, name: '우주개발소', enemies: [], start: { map: 's5_gate', spawn: 'west' } });
  const broken = G => Object.keys(G.flags).filter(k => k.startsWith('broke_') && G.flags[k]).map(k => k.slice(6));
  const META = { end_normal_mercy: ['m_normal'], end_normal_break: ['m_normal'], end_justice: ['m_justice', 'm_locked'], end_hiding: ['m_hiding'], end_prison: ['m_prison'] };
  for (const id of Object.keys(META)) RW.Endings.define(id, {});
  const S5 = RW.S5 = {
    broken, K: G => broken(G).length, META,
    // docs/04 1.3의 우선순위. 상태를 읽기만 한다
    judge(G) {
      const f = G.flags; if (f.glitch_active) return 'hidden'; if (f.hostile) return 'justice';
      return f.acid_repaired && !broken(G).length && !f.used_upgraded_kill && !f.naro_mended ? 'true' : 'normal';
    },
    normalKind(G) { const f = G.flags, k = broken(G).length; if (f.naro_mended && !k) return 'thanks'; return !f.acid_repaired && !k && !f.used_upgraded_kill ? 'quiet' : 'ask'; },
    has: (w, id) => w.flag('repaired_' + id) || (id === 'skilder' && !w.flag('broke_skilder') && (w.flag('met_skilder') || w.flag('blackout_done'))),
    // 되돌아올 자리: 연구실 문 앞. 엔딩을 본 뒤 이어하면 여기서 다시 고를 수 있다
    mark(w) { const G = w.G, { record, s5_point, ...rest } = G; void record; void s5_point; const p = JSON.parse(JSON.stringify(rest)), q = RW.Maps.build('s5_gate', p).spawns.lift; Object.assign(p, { map: 's5_gate', x: q.x, y: q.y, dir: q.dir }); G.s5_point = p; },
    store(w, x, y) { const G = w.G; if (x !== undefined) Object.assign(G, { x, y, dir: w.player.dir }); return w.storage ? RW.Save.store(w.storage, G) : true; },
    finish(w, id) {
      const G = w.G; RW.Endings.reach(G, id); const rec = G.record; for (const k of META[id] || []) rec[k] = true;
      const p = G.s5_point; if (p) { for (const k of Object.keys(G)) delete G[k]; Object.assign(G, JSON.parse(JSON.stringify(p)), { record: rec }); G.hp = G.maxHp; }
      S5.store(w); w.emit({ music: null }); w.emit({ chapterEnd: 5, ending: id });
      w.script = null; w.dialogue = null; w.fade = 0; w.enter(G.map, { x: G.x, y: G.y, dir: G.dir }, { quiet: true });
    },
    // 그림이 아직 없으면 직접 그린다. 디자이너가 PROPS에 이름을 올리면 그쪽을 쓴다
    art(name, fn) { return (b, e, w, R) => { const d = RW.PROPS[name]; if (d && !d.alias) R.prop(b, d, Math.round(e.x), Math.round(e.y)); else fn(b, e, w, R); }; },
    free(w, x, y, r = 200) { const p = w.player; if (!w.blocked(x, y, p.hw, p.hh, true)) return { x, y }; for (let d = 8; d < r; d += 8) for (let k = 0; k < 12; k++) { const q = { x: x + Math.cos(k * .5236) * d, y: y + Math.sin(k * .5236) * d }; if (!w.blocked(q.x, q.y, p.hw, p.hh, true)) return q; } return null; },
    slow: w => w.slowT > 0 ? .4 : 1,
    // E를 누르고 있는 동안 차오르는 일. 다치면 엔진의 breakFix가 절반으로 되돌린다
    hold(w, e, sec, r = 40, opt = {}) {
      const p = w.player, on = w.input && w.input.held.act && Math.hypot(p.x - e.x - (e.useX || 0), p.y - e.y - (e.useY || 0)) < r && !p.atk && p.hurtT <= 0 && (p.z <= 0 || opt.air);
      if (!on) { e.fix = Math.max(0, (e.fix || 0) - RW.DT * .1); e.fixing = false; return false; }
      const was = Math.floor((e.fix || 0) * 10); e.fix = (e.fix || 0) + RW.DT * (w.acid ? 1.3 : 1) / sec; e.fixing = true; p.fixing = e; if (Math.floor(e.fix * 10) !== was) { w.sfx('repair_tick', { pitch: .8 + e.fix * .8 }); w.fx('spark', (p.x + e.x) / 2, e.y - 14, { n: 3 }); }
      return e.fix >= 1;
    },
  };

  // 타일과 소품: 전용 그림이 오기 전까지 비슷한 것을 빌린다
  const TILE = { lab_floor: [0, 'glass_floor'], lab_floor_b: [0, 'stone_floor'], lab_carpet: [0, 'wood_floor'], lab_wall: [1, 'cave_top'], lab_face: [1, 'cave_face'], lab_low: [1, 'cave_one'], lab_hatch: [1, 'cave_one'], lab_pit: [3, 'pit'], ceil_floor: [0, 'tunnel_stone'], ceil_beam: [3, 'pit'], crate_bridge: [0, 'bridge_h'], white_floor: [0, 'glass_floor'], pad_floor: [0, 'stone_floor'], pad_line: [0, 'rubble'], pad_sky: [1, 'cave_top'], star_floor: [0, 'tunnel_stone'], star_void: [1, 'cave_top'], prison_floor: [0, 'cave_floor'], prison_wall: [1, 'cave_top'], prison_face: [1, 'cave_face'], g5_body: [0, 'stone_floor'], g5_gap: [3, 'pit'], g5_plank: [0, 'bridge_h'], g5_belt: [0, 'rail_h'], g5_ladder: [0, 'bridge_v'] };
  const L = RW.TILES; for (const [n, [k, a]] of Object.entries(TILE)) { RW.TileKinds[n] = k; if (L && L.index && !L.index[n]) { L.index[n] = L.index[a]; for (const m of ['edged', 'anim', 'spill']) if (L[m] && L[m][a]) L[m][n] = L[m][a]; } }
  const PROP = { lab_shelf: 'drawer_scarf', lab_box: 'crate_s', lab_desk: 'workbench', lab_screen: 'ai_device', lab_scope: 'windmill_1', lab_plant: 'pot', lab_lamp: 'lantern_floor', lab_bench: 'log', lab_gate: 'gate_iron', lab_gate_v: 'gate_iron_v', launch_tank: 'barrel', launch_console: 'ai_device', cell_bars: 'gate_iron', cell_bed: 'bed', tray: 'mat' };
  for (const [n, a] of Object.entries(PROP)) if (!RW.PROPS[n] && RW.PROPS[a]) RW.PROPS[n] = Object.assign({}, RW.PROPS[a], { alias: a });

  // ---- 배편: 정류장에서 떠나면 그곳에 돌아올 배가 기다린다 ----
  const STOPS = [['cabin', 'door', '산속 오두막', 'cabin'], ['village', 'south', '친환경 로봇 마을', 'eco'], ['s2_plaza', null, '수중도시', 'sea'], ['s3_beach', null, '비밀의 섬', 'island'], ['s4_midair', null, '미데어랜드', 'midair'], ['s4_city', null, '인더스트', 'indust']];
  S5.stops = G => STOPS.filter(([m]) => RW.MAPS[m] && G.flags['seen_' + m]);
  const build0 = RW.Maps.build;
  RW.Maps.build = function (id, G) {
    const m = build0.call(this, id, G), f = (G && G.flags) || {}; if (f.s5_shuttle !== id) return m;
    const st = STOPS.find(q => q[0] === id), s = (st && st[1] && m.spawns[st[1]]) || Object.values(m.spawns)[0]; if (s) m.ents.push({ kind: 's5_shuttle', name: 's5_shuttle', x: s.x - (id === 'cabin' ? 6 : 34), y: s.y - 4 }); return m;
  };
  RW.Things.define('s5_shuttle', {
    init(e) { e.draw = S5.art('s5_shuttle', (b, q, w, R) => { const id = RW.SPRITES.chaicar_car ? 'chaicar_car' : null; if (id) R.sprite(b, id, 0, 0, q.x, q.y); }); },
    usable: () => ({ label: '우주개발소로 돌아가기', r: 10, use: w => { w.set('s5_shuttle', false); w.travel('s5_gate', 'taxi'); } }),
    update(e, w) { if (w.flag('s5_home_trip') && w.flag('acid_repaired') && !w.flag('acid_free') && !w.script && !w.dialogue && w.map.id === 'cabin') w.run('s5_home_join'); },
  });
  S5.go = (w, map) => { const st = STOPS.find(q => q[0] === map); w.set('s5_shuttle', map); w.travel(map, st && st[1]); };
  void U; void S; void T;
})(globalThis);
