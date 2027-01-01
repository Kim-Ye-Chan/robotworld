// 2섹션 맵 1: 타일·소품 별명, 수중도시 광장, 53번 통로. 나머지는 maps_s2b.js(마을들), maps_s2c.js(먼바다·배), maps_s2d.js(정비소·부두·굴·갑판)
(function (g) {
  'use strict';
  const RW = g.RW, M = RW.Maps, look = RW.mapLook, TL = RW.TILES;
  // 새 바닥: [통행값, 그림이 아직 없을 때 돌려쓸 1섹션 그림]
  const TILE = {
    city_floor: [0, 'stone_floor'], glass_sea: [0, 'glass_floor'], tube_floor: [0, 'glass_floor'], ship_floor: [0, 'wood_floor'], dock: [0, 'wood_floor'], deck: [0, 'wood_floor'], burrow_floor: [0, 'soil'], metal_floor: [0, 'tunnel_stone'], carpet: [0, 'wood_floor'],
    seabed: [0, 'sand'], seabed_b: [0, 'soil'], kelp: [0, 'tallgrass'], current_e: [0, 'fringe_grass_e'], current_w: [0, 'fringe_grass_w'], current_n: [0, 'fringe_grass_n'], current_s: [0, 'fringe_grass_s'],
    city_wall: [1, 'cave_top'], city_face: [1, 'cave_face'], glass_wall: [1, 'cave_one'], reef: [1, 'cave_top'], reef_face: [1, 'cave_face'], ship_wall: [1, 'wood_wall'], burrow_wall: [1, 'cave_top'], burrow_face: [1, 'cave_face'],
    city_mosaic: [0, 'stone_floor'], city_road: [0, 'path'], shell_road: [0, 'path'], coral_sand: [0, 'sand'], seagrass_floor: [0, 'grass'], ship_floor_moss: [0, 'wood_floor'], metal_grate: [0, 'tunnel_stone'], storm_sea: [2, 'sea'], caustic: [0, 'tallgrass'],
    deep: [2, 'sea'], reef_low: [3, 'pit'], ship_low: [3, 'pit'], maint_gap: [3, 'pit'],
  };
  const FAMILY = { city: 'cave', glass: 'cave', reef: 'cave', ship: 'wood', metal: 'cave', burrow: 'cave' }, famOf = {}; // 벽: 윗면, 앞면 위·아래, 한 칸 높이
  for (const [n, a] of Object.entries(FAMILY)) for (const v of ['wall', 'face', 'base', 'one']) { const t = n === 'reef' && v === 'wall' ? 'reef' : n + '_' + v; famOf[t] = n; if (!TILE[t]) TILE[t] = [1, a === 'wood' ? 'wood_wall' : v === 'wall' ? 'cave_top' : 'cave_' + v]; }
  for (const [n, [k, a]] of Object.entries(TILE)) { RW.TileKinds[n] = k; if (TL && TL.index && !TL.index[n]) { TL.index[n] = TL.index[a]; if (TL.edged[a]) TL.edged[n] = TL.edged[a]; if (TL.anim[a]) TL.anim[n] = TL.anim[a]; } }
  const PROP = {
    sea_house_a: 'house_bio', sea_house_b: 'house_trio', sea_house_c: 'house_small', museum_ext: 'house_medica', checkpoint_ext: 'greenhouse_ext', repair_ext: 'greenhouse_ext', wreck_hull: 'train_car', sea_shop: 'stall', sea_shop_shut: 'gate', monument: 'ruin_block', taxi_sub: 'minecart_full', submarine: 'train_car', buoy: 'lantern',
    planter: 'sunflower', planter_dry: 'pot', bench_sea: 'log', lens_post: 'lantern', mooring_post: 'ruin_pillar', display_case: 'ai_device', ship_table: 'crate_s', ship_crate: 'crate', floor_plate: 'plank', sand_pile: 'greedy_heap', valve_big: 'valve', ship_door: 'gate', lifeboat: 'minecart', life_vest: 'item_basket', clock_stop: 'sign', grandpa_desk: 'workbench', chair_window: 'stump', stove: 'machine', burrow_well: 'well', water_wheel: 'windmill', vending: 'machine',
    coral_a: 'crystal', coral_b: 'plant_cave', coral_c: 'fern_cave', kelp_tall: 'fern_cave', air_vent: 'crystal_s', donut_float: 'item_tube_donut', footprint: 'rock_v2', lamp_deck: 'lantern', lamp_deck_off: 'pillar', deck_mast: 'pillar', puddle: 'mat', cuff: 'item_milk', missile: 'arrow', capsule_sea: 'item_scrap_heart',
    lever_blue: 'lever', lever_yellow: 'lever', lever_red: 'lever', gate_blue: 'gate_iron', gate_yellow: 'gate_iron', gate_red: 'gate_iron', gate_blue_v: 'gate_iron_v', gate_yellow_v: 'gate_iron_v', gate_red_v: 'gate_iron_v',
  };
  for (const [n, a] of Object.entries(PROP)) if (!RW.PROPS[n] && RW.PROPS[a]) RW.PROPS[n] = Object.assign({}, RW.PROPS[a], { alias: a });
  const SOLID = { sea_house_a: [-52, -52, 104, 52], sea_house_b: [-52, -52, 104, 52], sea_house_c: [-40, -44, 80, 44], museum_ext: [-52, -52, 104, 52], sea_shop: [-34, -24, 68, 24], planter: [-10, -8, 20, 8], bench_sea: [-24, -10, 48, 10], display_case: [-18, -18, 36, 18], coral_a: [-10, -10, 20, 10], coral_b: null, coral_c: null, kelp_tall: null, stove: [-18, -16, 36, 16], lifeboat: [-20, -16, 40, 16], chair_window: null, grandpa_desk: [-28, -20, 56, 20], deck_mast: [-10, -10, 20, 10] };
  const H = RW.S2Map = {
    prop: (b, n, x, y, o) => b.prop(n, x, y, Object.assign({ solid: SOLID[n] === undefined ? undefined : SOLID[n] }, o)),
    // 건물 덩어리: 윗면과 앞면
    bld(b, x, y, w, h, t = 'city') { b.rect(x, y, w, h - 1, t + '_wall'); b.rect(x, y + h - 1, w, 1, t + '_face'); },
    faces() {},
    // 벽 덩어리의 남쪽 끝을 앞면으로: 두 칸 이상이면 위·아래, 한 칸이면 한 칸짜리
    dressWalls(b) {
      const fam = (x, y) => y < 0 || y >= b.h ? null : famOf[b.ground[y * b.w + x]] || null, top = n => n === 'reef' ? 'reef' : n + '_wall', out = [];
      for (let x = 0; x < b.w; x++) for (let y = 0; y < b.h; y++) { const n = fam(x, y); if (!n) continue; const below = y + 1 < b.h && b.solid[(y + 1) * b.w + x] !== 1, below2 = y + 2 < b.h && fam(x, y + 1) === n && b.solid[(y + 2) * b.w + x] !== 1, up = fam(x, y - 1) === n; out.push([x, y, below ? (up ? n + '_base' : n + '_one') : below2 ? n + '_face' : top(n)]); }
      for (const [x, y, t] of out) { const i = y * b.w + x, o = b.over[i]; b.set(x, y, t); b.over[i] = o; }
    },
    // 바닥에 닿은 깊은 바다를 유리벽으로
    glass(b, from = 'deep') { const c = []; for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) if (b.get(x, y) === from) for (let k = 0; k < 9; k++) { const n = b.get(x + k % 3 - 1, y + Math.floor(k / 3) - 1); if (n !== from && n !== 'void' && n !== 'glass_wall') { c.push([x, y]); break; } } for (const [x, y] of c) b.set(x, y, 'glass_wall'); },
    current(b, x, y, w, h, fx, fy) { b.force(x, y, w, h, fx, fy); const t = 'current_' + (Math.abs(fx) > Math.abs(fy) ? fx > 0 ? 'e' : 'w' : fy > 0 ? 's' : 'n'); for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (!b.solid[j * b.w + i] && (i + j) % 2 === 0) b.deco(i, j, t); },
  };
  const away = f => f.acid_repaired && ((f.s2_gone && !f.acid_found) || (f.acid_taken && !f.plate_restored));
  // 2섹션 맵은 모두 조작 's2'(땅에서는 걷고 바다 밑에서는 헤엄)를 쓰고, 어시드가 자리를 비운 동안은 함께 걷지 않는다
  H.define = (id, def) => { const b0 = def.build, s0 = def.start; def.move = 's2'; def.build = function (b, f, G) { this.noAcid = !!away(f) || !!def.never; b0.call(this, b, f, G); H.dressWalls(b); }; def.start = w => { RW.S2.setup(w); if (s0) s0(w); }; const u0 = def.update; def.update = (w, dt) => { RW.S2.tick(w, dt); if (u0) u0(w, dt); }; M.define(id, def); };

  H.define('s2_plaza', { name: '수중도시 광장', w: 56, h: 34, music: 'undersea', onEnter: 's2_plaza_enter', build(b, f) {
    b.fill('city_wall'); b.rect(2, 3, 52, 29, 'city_floor'); b.rect(0, 2, 56, 1, 'city_face');
    b.rect(26, 0, 4, 3, 'stairs', true); b.exit(26, 0, 4, .8, 'sea_exit', { x: 30.5 * 32, y: 16 * 32, dir: 1 }); b.spawn('north', 27.5, 4, 0);
    b.rect(14, 9, 28, 16, 'city_mosaic'); b.rect(16, 10, 24, 14, 'glass_sea', true); b.rect(26, 3, 4, 6, 'city_road'); b.rect(42, 15, 12, 4, 'city_road'); b.rect(26, 25, 4, 7, 'city_road');
    for (const [x, y, w, h] of [[5, 7, 7, 5], [5, 16, 6, 5], [44, 7, 7, 5], [45, 21, 6, 5], [14, 28, 5, 4], [36, 28, 6, 4]]) H.bld(b, x, y, w, h);
    b.rect(54, 15, 2, 4, 'tube_floor', true); b.exit(55.2, 15, .8, 4, 's2_tubes', 'west', { if: 'met_track', deny: 's2_plaza_deny' }); b.spawn('east', 52.4, 16.5, 2);
    b.ent('s2_taxi', 28, 31, { art: 'taxi_sub', stop: 'plaza', sprite: null }); b.spawn('taxi', 25.8, 30.4, 1); b.rect(25, 31, 6, 1, 'city_floor', true);
    // 가게 셋
    for (const [x, y, sp, who] of [[19, 6.2, 'villager_a', 'food'], [36, 6.2, 'villager_b', 'gear'], [31.6, 28.4, 'villager_c', 'food2']]) { H.prop(b, 'sea_shop', x, y); b.ent('npc', x, y + .7, { sprite: sp, name: 's2_shop_' + who, talk: 's2_shop_talk', shop: who, label: '가게' }); }
    // 렌즈 넷
    for (const [x, y, a] of [[14.6, 9.4, 0], [41.4, 9.4, 2.2], [14.6, 25.6, 5], [41.4, 25.6, 3.6]]) b.ent('s2_lens', x, y, { art: 'lens_post', ang: a, r: 150 });
    // 화분 셋: 하나만 흙이 말랐다
    H.prop(b, 'planter', 3.4, 29.4); H.prop(b, 'planter', 9.4, 29.4); if (f.s2_burrow_open) { b.prop('drill_hole', 6.4, 29.6); b.exit(5.8, 28.9, 1.2, .8, 's2_burrow', 'hole'); } else b.ent('s2_drypot', 6.4, 29.4, { art: 'planter_dry' }); b.spawn('burrow', 6, 30.6, 0);
    for (const x of [21.5, 34.5]) { H.prop(b, 'bench_sea', x, 25.6); look(b, x, 25.9, null, { r: 14, label: '앉기', script: 's2_bench' }); }
    b.ent('npc', 12.6, 13.6, { sprite: 'villager_a', name: 's2_va', talk: 's2_villager_a' }); b.ent('npc', 43, 19, { sprite: 'villager_b', name: 's2_vb', talk: 's2_villager_b' });
    b.ent('chest', 3.4, 5, { id: 's2_plaza_nw', item: 'ice_dog', bits: 30 }); b.ent('chest', 52.4, 30.6, { id: 's2_plaza_se', item: 'brick_cookie', bits: 24 }); b.ent('crate', 51, 29, {}); b.ent('crate', 52, 28.6, {}); b.ent('crate', 3.4, 14, {}); b.ent('crate', 12.4, 23, {});
    look(b, 42.6, 27, null, { label: '배수구', script: 's2_drain' }); b.prop('drill_hole', 42.6, 26.9);
    b.prop('watch_tower', 33.4, 8.7, { solid: null }); b.ent('s2_plaza_sea', 28, 12, {});
    b.ent('s2_shadow', 28, 17, {}); b.trigger('glass', 21, 12.6, 14, 9, 's2_glass', { if: '!met_track&!s2_gone' });
    if (f.hostile) for (const [n, x, y] of [[1, 37.4, 17.7], [2, 40.6, 15.2], [3, 44, 17.7]]) { b.prop('journal_page', x, y, { solid: null }); look(b, x, y + .3, 'look_card_' + n, { r: 10, label: '엽서' }); } b.trigger('block', 46, 12, 8, 10, 's2_block', { if: 'hostile&!broke_track&!s2_block_seen' }); if (f.hostile && !f.met_track || f.broke_track) b.robot('track', 52, 17);
    for (const [x, y, n] of [[13.6, 4.6, 'planter'], [24.6, 4.6, 'planter'], [31.4, 4.6, 'planter'], [42.4, 4.6, 'planter'], [12.4, 9, 'coral_a'], [43.2, 13.4, 'coral_a'], [3.2, 22.4, 'coral_a'], [52.6, 12.6, 'planter'], [52.6, 21.4, 'planter'], [21, 30.8, 'planter'], [34.6, 30.8, 'planter']]) H.prop(b, n, x, y);
    b.scatter(['coral_b', 'coral_c'], 14, { on: ['city_floor'], gap: 2, opts: { solid: null } });
  } });

  H.define('s2_tubes', { name: '53번 수중 통로', jumpPriority: true, w: 60, h: 40, music: 'undersea', onEnter: 's2_tubes_enter', build(b, f) {
    const F = (x, y, w, h) => b.rect(x, y, w, h, 'tube_floor', true); b.fill('deep');
    F(0, 4, 32, 3); F(20, 7, 3, 11); F(28, 7, 3, 4); F(28, 11, 28, 3); F(4, 18, 50, 3); F(10, 21, 3, 4); F(4, 25, 38, 3); F(32, 21, 3, 4); F(24, 21, 7, 3); F(36, 21, 6, 3); F(48, 21, 3, 9); F(42, 30, 16, 7); F(4, 32, 38, 3);
    b.rect(32, 23, 3, 1, 'maint_gap'); b.rect(32, 14, 4, 4, 'water'); H.glass(b);
    b.spawn('west', 2, 5.2, 3); b.exit(0, 4, .8, 3, 's2_plaza', 'east'); b.spawn('platform', 51, 34, 2); b.ent('s2_taxi', 54.4, 32.2, { art: 'taxi_sub', stop: 'tubes' });
    const gate = (c, x, y, v) => b.ent('s2_gate', x, y, { color: c, gw: v ? 22 : 96, gh: v ? 96 : 20, art: 'gate_' + c + (v ? '_v' : '') });
    gate('blue', 21.5, 10); gate('blue', 29.5, 9); gate('yellow', 11.5, 23.6); gate('red', 43.5, 21, true);
    for (const [c, x, y] of [['blue', 9, 4.8], ['blue', 26, 18.8], ['yellow', 8, 18.8], ['red', 39.4, 25.8]]) b.ent('s2_switch', x, y, { color: c, art: 'lever_' + c });
    b.ent('lever', 34.56, 22.42, { name: 'hatch', flag: 's2_hatch', noblock: true }); b.ent('gate', 33.5, 21.9, { name: 'hatch', gw: 96, gh: 18, openIf: 's2_hatch', art: 'gate_iron' });
    b.robot('fin', 33.8, 19.3, { key: 's2_tubes#fin', dirTo: 1, waterY: 17.4 * 32 });
    if (f.acid_repaired && !f.acid_found) { const P = [[4, 5.6], [8, 5.7], [12, 5.5], [16, 5.7], [20.6, 6], [21.6, 9], [21.5, 13], [21.4, 17], [18, 19.6], [14, 19.7], [11.6, 20.6], [11.5, 24], [15, 26.6], [20, 26.7], [25, 26.5], [30, 26.7], [33.4, 25.4], [33.4, 21.4], [38, 19.7], [42, 19.6], [46, 19.7], [49.5, 22], [49.5, 26], [50, 31]]; P.forEach(([x, y], i) => { const [nx, ny] = P[i + 1] || [x + x - P[i - 1][0], y + y - P[i - 1][1]]; b.ent('s2_step', x, y, { angle: Math.atan2(ny - y, nx - x) }); }); }
    look(b, 14, 4.6, 's2_tubes_alone', { label: '표지판 읽기' }); b.prop('sign', 14, 4.5); b.trigger('gap', 31, 24, 5, 2.4, 's2_tubes_gap', { if: 'acid_repaired&!acid_found' });
    b.ent('s2_lens', 24, 12, { art: 'lens_post', ang: 1.57, r: 120, noblock: true, path: [[21.5, 11], [21.5, 16]] }); b.ent('s2_lens', 20, 19.4, { ang: 0, r: 130, path: [[14, 19.4], [24, 19.4]], art: 'lens_post', noblock: true }); b.ent('s2_lens', 20, 33.4, { ang: 0, r: 130, path: [[12, 33.4], [34, 33.4]], art: 'lens_post', noblock: true });
    b.ent('chest', 54.6, 12.4, { id: 's2_tube52', item: 'pressure_valve', bits: 30 }); b.ent('chest', 5.4, 33.6, { id: 's2_tube55', item: ['pi_pie', 'hot_scream'], bits: 40 }); b.ent('chest', 5.4, 26.4, { id: 's2_tube54', item: 'tube_donut', bits: 14 });
    b.ent('npc', 25, 5.6, { sprite: 'villager_b', name: 's2_vb2', talk: 's2_villager_b' }); H.prop(b, 'bench_sea', 40, 11.8); look(b, 40, 12, null, { r: 14, label: '앉기', script: 's2_bench' }); H.prop(b, 'bench_sea', 45, 31); look(b, 45, 31.2, null, { r: 14, label: '앉기', script: 's2_bench' });
    for (const [x, y] of [[43, 36.6], [57, 36.6], [57, 31], [50.6, 11.8]]) H.prop(b, 'planter', x, y);
  } });
})(globalThis);
