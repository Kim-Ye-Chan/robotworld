// 4섹션 공장 편 맵 1: 그림 별명, 인더스트 번화가(s4_port 북쪽 절반), 격투장. 공장은 maps_s4b2.js, maps_s4b3.js
(function (g) {
  'use strict';
  const RW = g.RW, M = RW.Maps, look = RW.mapLook, TL = RW.TILES, K = RW.TileKinds;
  // [통행값, 그림이 없을 때 빌릴 이름들(앞에서부터)]
  const TILE = {
    city_floor: [0, 'stone_floor'], city_road: [0, 'tunnel_stone'], city_mosaic: [0, 'stone_floor'], city_wall: [1, 'cave_top'], city_face: [1, 'cave_face'], city_base: [1, 'cave_base'], city_one: [1, 'cave_one'],
    metal_floor: [0, 'tunnel_stone'], metal_grate: [0, 'rubble'], metal_wall: [1, 'cave_top'], metal_face: [1, 'cave_face'], metal_base: [1, 'cave_base'], metal_one: [1, 'cave_one'], carpet: [0, 'wood_floor'],
    ind_alley: [0, 'tunnel_stone'], fac_deep: [3, 'pit'], belt_e: [2, 'rail_h'], belt_w: [2, 'rail_h'], belt_n: [2, 'rail_v'], belt_s: [2, 'rail_v'],
  };
  for (const [n, [k, a]] of Object.entries(TILE)) { if (!(n in K)) K[n] = k; if (TL && TL.index && !TL.index[n] && TL.index[a]) { TL.index[n] = TL.index[a]; if (TL.edged && TL.edged[a]) TL.edged[n] = TL.edged[a]; if (TL.anim && TL.anim[a]) TL.anim[n] = TL.anim[a]; if (TL.sheetOf && TL.sheetOf[a]) TL.sheetOf[n] = TL.sheetOf[a]; } }
  const PROP = {
    pix_shop: ['repair_ext', 'greenhouse_ext'], glasses_shop: ['sea_shop', 'stall'], food_cart: ['stall'], arena_gate: ['tunnel_gate'], drone_taxi: ['taxi_sub', 'minecart_full'], elevator_ext: ['checkpoint_ext', 'greenhouse_ext'], scrap_heap: ['greedy_heap', 'rubble_pile'], arena_ring: ['mooring_post', 'ruin_pillar'],
    press: ['machine'], paint_booth: ['machine'], shredder: ['machine'], gear_big: ['valve_big', 'valve'], breaker: ['lever_red', 'lever'], breaker_off: ['lever_on'], space_door: ['gate_iron'],
    hang_lamp: ['lamp_deck', 'lantern'], crate_ride: ['ship_crate', 'crate'], tag_round: ['item_bit'], tag_tri: ['item_bit'], tag_square: ['item_bit'], toy_plate: ['item_pot_lid'], toy_bomb: ['item_laser_bomb'], toy_glue: ['item_blue_oil'],
    reason_paper: ['wall_writing', 'sign'], desk_skilder: ['grandpa_desk', 'workbench'], wrist_rest: ['log'], kid_bench: ['workbench'], shelf_defect: ['display_case', 'crate'], cushion: ['mat'], puddle_oil: ['puddle', 'mat'], dance_pad: ['floor_plate', 'plank'], window_open: ['chair_window', 'sign'], window_shut: ['chair_window', 'sign'],
  };
  for (const [n, as] of Object.entries(PROP)) if (!RW.PROPS[n]) { const a = as.find(q => RW.PROPS[q]); if (a) RW.PROPS[n] = Object.assign({}, RW.PROPS[a], { alias: a }); }
  const SOLID = { pix_shop: [-65, -46, 130, 46], glasses_shop: [-34, -24, 68, 24], food_cart: [-34, -24, 68, 24], elevator_ext: [-48, -44, 96, 40], drone_taxi: [-28, -22, 56, 22], press: [-44, -20, 88, 20], paint_booth: [-44, -20, 88, 20], shredder: [-44, -20, 88, 20], desk_skilder: [-28, -20, 56, 20], kid_bench: [-24, -16, 48, 16], shelf_defect: [-18, -18, 36, 18], hang_lamp: null, crate_ride: null, dance_pad: null, cushion: null, reason_paper: null, window_open: null, window_shut: null, arena_ring: [-8, -10, 16, 10], arena_gate: null, wrist_rest: null };
  const H = RW.S4BMap = {
    prop: (b, n, x, y, o) => b.prop(n, x, y, Object.assign({ solid: SOLID[n] }, o)),
    // 바닥 바로 위의 벽 두 칸을 앞면으로 바꾼다
    faces(b, top, fam, x0 = 0, y0 = 0, x1 = b.w, y1 = b.h) { const wall = (x, y) => b.get(x, y) === top; const c = []; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (wall(x, y) && y + 1 < b.h && b.solid[(y + 1) * b.w + x] !== 1) c.push([x, y, y > 0 && wall(x, y - 1)]); for (const [x, y, two] of c) if (two) { b.set(x, y, fam + '_base'); b.set(x, y - 1, fam + '_face'); } else b.set(x, y, fam + '_one'); },
    lens(b, x, y, o) { if (RW.Things.has('s4_lens')) b.ent('s4_lens', x, y, Object.assign({ art: 'lens_post', r: 120 }, o)); },
    shy: f => !!f.hostile,
  };

  // ---- 번화가 ---- dev_s4a의 s4_port가 부른다. y 0~22만 쓴다
  const S4B = RW.S4B = RW.S4B || {}; S4B.enter = 's4b_city_enter';
  S4B.start = w => RW.S4BCity && RW.S4BCity.start(w); S4B.update = (w, dt) => RW.S4BCity && RW.S4BCity.update(w, dt);
  S4B.north = (b, f) => {
    const shy = H.shy(f);
    // 대로와 보도, 엘리베이터 앞, 광장, 남쪽으로 가는 길
    b.rect(14, 8, 52, 7, 'city_floor', true); b.rect(14, 10, 52, 3, 'city_road', true); b.rect(30, 4, 8, 4, 'city_floor', true); b.rect(26, 9, 16, 10, 'city_floor', true); b.rect(28, 13, 5, 4, 'city_mosaic', true); b.rect(32, 19, 5, 4, 'city_road', true);
    b.rect(55, 4, 10, 4, 'city_floor', true); b.rect(44, 15, 16, 5, 'city_floor', true); b.rect(61, 15, 4, 6, 'city_floor', true); b.rect(60, 18, 1, 2, 'city_floor', true);
    // 뒷골목: 서쪽 세로길, 안마당, 격투장 입구, 광장으로 돌아 나오는 아랫길
    b.rect(3, 9, 11, 3, 'ind_alley', true); b.rect(3, 3, 4, 18, 'ind_alley', true); b.rect(7, 3, 6, 3, 'ind_alley', true); b.rect(7, 13, 7, 3, 'ind_alley', true); b.rect(7, 18, 16, 3, 'ind_alley', true); b.rect(17, 16, 4, 2, 'ind_alley', true); b.rect(23, 18, 3, 1, 'ind_alley', true); b.rect(23, 17, 3, 1, 'ind_alley', true);
    H.faces(b, 'city_wall', 'city', 0, 0, b.w, 23);
    // 엘리베이터와 택시
    H.prop(b, 'elevator_ext', 34, 5.4); b.exit(32.6, 5.35, 2.8, .5, 's4_windroad', 'elevator', { vis: () => !!RW.MAPS.s4_windroad }); b.spawn('elevator', 33.5, 6.6, 0); b.light(34, 5, 120, '#bfe6ff');
    H.prop(b, 'drone_taxi', 60, 6.2); b.ent('look', 60, 6.4, { r: 14, label: '드론택시', script: 's4b_taxi' }); b.spawn('taxi', 59.5, 7.4, 0); b.ent('sign', 56.4, 6, { scene: 's4b_sign_taxi', label: '안내판' });
    // 픽스의 정비점
    H.prop(b, 'pix_shop', 20, 9.1); b.ent('npc', 20, 9.8, { sprite: 'pix', name: 'pix', talk: 's4b_pix' }); b.prop('barrel', 16.4, 9); look(b, 23.4, 9, 's4b_look_tickets', { r: 4, label: '번호표 통' }); b.prop('can', 23.4, 8.9);
    // 상점 골목
    H.prop(b, 'glasses_shop', 48, 16.6); b.prop('vending', 58.6, 16.2); look(b, 58.6, 16.6, 's4b_look_vending', { r: 10 }); H.prop(b, 'food_cart', 54, 16.6);
    // 골목 끝 구석: 비어 있는 액자 가게 뒤
    b.ent('chest', 63, 16.4, { id: 's4b_corner', item: ['honey', 'fine_gear'], bits: 40 }); b.ent('crate', 60.5, 19.2, {}); b.prop('planter', 45, 19.4); b.prop('planter', 57, 19.4);
    // 광장: 뮤댄서의 발판 넷
    const pad = (n, x, y) => b.ent('s4b_pad', x, y, { name: n }); pad('up', 30.5, 13.6); pad('down', 30.5, 16.6); pad('left', 28.8, 15.1); pad('right', 32.2, 15.1);
    if (!shy) {
      b.ent('npc', 35.2, 15.4, { sprite: 'mudancer', name: 'mudancer', talk: 's4b_mudancer' });
      b.ent('npc', 48, 17.2, { sprite: 'villager_b', name: 'glasses', talk: 's4b_glasses' }); b.ent('npc', 54, 17.2, { sprite: 'villager_c', name: 'food', talk: 's4b_food' });
      b.ent('npc', 39.4, 10.4, { sprite: 'villager_a', name: 'citizen_a', talk: 's4b_citizen_a' }); b.ent('npc', 44.6, 12.6, { sprite: 'villager_b', name: 'citizen_b', talk: 's4_citizen_b' }); b.ent('npc', 27, 17.6, { sprite: 'villager_c', name: 'citizen_c', talk: 's4_citizen_c' });
      H.lens(b, 42, 9, { ang: 1.57, swing: .7, if: '!repaired_invisip' }); H.lens(b, 52, 9, { ang: 1.57, swing: .7 });
    } else { look(b, 35.2, 15.4, 's4_empty_city', { r: 10, label: '켜진 라디오' }); b.prop('radio_table', 35.2, 15.2); look(b, 48, 17, 's4b_look_shutter', { r: 14 }); look(b, 54, 17, 's4b_look_cake', { r: 14 }); }
    look(b, 38.4, 18.4, 's4b_look_board', { r: 6, label: '게시판' }); b.prop('sign', 38.4, 18.2); b.prop('bench_sea', 28, 18.6); for (const [x, y] of [[26.6, 9.4], [41.4, 9.4], [26.6, 18.7], [41.4, 18.7], [17, 14.6], [47, 14.7], [57, 9]]) { b.prop('lamp_deck', x, y); b.light(x, y - 1, 90, '#ffd98a'); }
    // 뒷골목
    b.robot('junker', 5, 15.6); b.robot('junker', 14.6, 19.6, { key: 'junker_b' }); b.robot('invisip', 10.6, 14.4); b.robot('invisip', 19, 17, { key: 'invisip_b' }); if (RW.Robots.has('chaicar')) b.robot('chaicar', 5, 6.4, { key: 'chaicar_alley' });
    for (const [x, y] of [[9.4, 10.6], [8.4, 14.6], [12.4, 14.8], [17.4, 19.2], [20.4, 18.8], [5, 12]]) b.ent('s4b_puddle', x, y, {});
    b.ent('barrier', 23.6, 19, { gw: 36, gh: 60, art: 'scrap_heap', goneIf: 'repaired_junker', scene: 's4b_look_scrap' });
    b.trigger('junker', 2, 13, 8, 6, 's4b_junker_meet', { if: '!repaired_junker&!broke_junker' }); b.trigger('invisip', 8, 12.6, 6, 4, 's4b_invisip_meet', { if: '!repaired_invisip&!broke_invisip' });
    H.prop(b, 'arena_gate', 11.4, 4.2); b.exit(10.8, 3.6, 1.2, .8, 's4_arena', 'door'); b.spawn('arena', 10.9, 5, 0); look(b, 9.2, 4, 's4b_look_arena_poster', { r: 2 });
    // 열린 창문 하나: 스파너가 왔으면 닫혀 있다
    b.ent('s4b_window', 8, 4, {}); if (f.repaired_spanner) b.ent('npc', 7.6, 5.2, { sprite: 'spanner', name: 'spanner', talk: 's4b_spanner' });
    b.ent('chest', 21.6, 20.4, { id: 's4b_alley', item: ['odd_eye', 'cheesecake'], bits: 30 }); b.prop('barrel', 3.6, 20.4); b.prop('crate', 6.4, 20.6); b.prop('woodpile', 13, 13.9); look(b, 3.7, 4, 's4b_look_catbowl', { r: 4 }); b.light(5, 5, 90, '#ff9a5a'); b.light(12, 14, 80, '#9fdcff'); b.light(15, 19, 90, '#ff9a5a');
  };

  // ---- 격투장 ----
  M.define('s4_arena', { name: '격투장', w: 24, h: 18, music: 'industrial', dark: .2, onEnter: 's4b_arena_enter', build(b, f) {
    b.fill('city_wall'); b.rect(2, 3, 20, 13, 'ind_alley'); b.rect(6, 4, 12, 8, 'carpet', true); b.rect(11, 16, 2, 2, 'ind_alley'); H.faces(b, 'city_wall', 'city');
    b.exit(11, 17.1, 2, .9, 's4_port', 'arena'); b.spawn('door', 11.5, 14.6, 1);
    for (const [x, y] of [[6, 4.4], [18, 4.4], [6, 12], [18, 12], [9, 4.2], [12, 4.2], [15, 4.2], [6, 8], [18, 8]]) H.prop(b, 'arena_ring', x, y);
    b.light(12, 8, 200, '#ffe2b0'); b.light(4, 14, 80, '#ff9a5a'); b.light(20, 14, 80, '#ff9a5a');
    if (H.shy(f)) { look(b, 12, 8, 's4b_look_arena_empty', { r: 30 }); return; }
    b.robot('fimer', 12, 7.4); b.trigger('ring', 7, 5, 10, 6, 's4b_fimer_meet', { if: '!repaired_fimer&!broke_fimer' });
    b.ent('npc', 4.2, 13.4, { sprite: 'villager_c', name: 'gambler', talk: 's4b_bet' }); for (const [x, y, s] of [[3.4, 6], [3.6, 9], [20.4, 6], [20.6, 9.4], [20, 13.6]].map((q, i) => [...q, ['villager_a', 'villager_b', 'villager_c'][i % 3]])) b.ent('npc', x, y, { sprite: s, name: 'crowd', talk: 's4b_crowd' });
  } });
})(globalThis);
