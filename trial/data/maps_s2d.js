// 2섹션 맵 4: 가라앉은 조이니호, 로봇정비소, 부두(보스), 굴마을, 폭풍의 갑판
(function (g) {
  'use strict';
  const RW = g.RW, H = RW.S2Map, look = RW.mapLook;

  // 방 여덟. 수위(wreck_low)에 따라 문과 물이 달라진다
  H.define('s2_wreck', { name: '가라앉은 조이니호', w: 56, h: 45, music: 'tunnel_rest', dark: .34, onEnter: 's2_wreck_enter_ev', start(w) { w.temp.flood = !w.flag('wreck_low'); }, build(b, f) {
    const low = !!f.wreck_low, R = (x, y, w, h) => { b.rect(x, y, w, h, 'ship_wall'); b.rect(x + 1, y + 2, w - 2, h - 3, 'ship_floor'); }, door = (x, y, w, h) => b.rect(x, y, w, h, 'ship_floor', true); b.fill('void');
    const rooms = [[2, 3, 15, 12], [19, 3, 17, 12], [38, 3, 16, 12], [2, 18, 15, 11],
      [19, 18, 17, 11], [38, 18, 16, 11], [2, 32, 15, 11], [19, 32, 17, 11]];
    for (const [x, y, width, height] of rooms) {
      R(x, y, width, height);
      b.ent('s2_ship_fixture', x + width / 2, y + 2.08, { fixture: 'wall', width: (width - 2) * 32 });
      b.ent('s2_ship_fixture', x + width / 2, y + height / 2 + 1, { fixture: 'runner', length: (height - 4) * 32 });
    }
    door(16, 7, 4, 3); door(35, 7, 4, 3); door(45, 14, 3, 6); door(35, 22, 4, 3); door(26, 14, 3, 6); door(26, 28, 3, 6); door(16, 22, 4, 3); door(8, 28, 3, 6); door(8, 14, 3, 6);
    for (const [x, y] of [[27.5, 15.4], [27.5, 30.6], [9.5, 30.4]]) {
      b.ent('s2_ship_fixture', x, y, { fixture: 'stairs' });
    }
    const lg = (x, y, w, h, openIf, o) => b.ent('s2_gate', x, y, Object.assign({ gw: w, gh: h, openIf, art: 'ship_door' }, o));
    b.spawn('hole', 5, 9, 3); b.rect(2, 6, 1, 6, 'ship_floor', true); b.exit(2, 6, .8, 6, 's2_opensea', 'wreck');
    // B 식당: 뒤집힌 식탁 줄은 떠올라야 넘는다. 물이 빠지면 식탁도 가라앉는다
    if (!low) { b.rect(24, 5, 1, 9, 'ship_low'); b.rect(31, 5, 1, 9, 'ship_low'); } for (const [x, y, k] of [[27.5, 7.4, 0], [27.5, 11.4, 3.1]]) b.ent('s2_table', x, y, { art: 'ship_table', ph: k }); look(b, 21.6, 6, 'look_wreck_table'); look(b, 33.6, 6.2, 'look_wreck_clock'); H.prop(b, 'clock_stop', 33.6, 6);
    lg(27.5, 17, 96, 22, 'wreck_low_once', { scene: 'look_wreck_door' });
    // C 화물칸
    b.robot('rescued', 47, 10, { key: 's2_wreck#rescued' }); b.trigger('rescued', 39, 5, 14, 9, 's2_rescued_meet', { if: '!repaired_s2_wreck#rescued&!broke_s2_wreck#rescued' }); b.ent('s2_pumpbox', 51, 6.6, { art: 'crate' }); for (const [x, y] of [[40.4, 6], [41.6, 6.4], [40.6, 12.6], [51.4, 12.4]]) b.ent('crate', x, y, {});
    if (!f.s2_sand1) b.ent('s2_sand', 46.5, 17.4, { id: 's2_sand1', art: 'sand_pile', gw: 100, gh: 34 });
    // E 기관실
    if (!f.s2_sand2) b.ent('s2_sand', 49, 23.6, { id: 's2_sand2', art: 'sand_pile', gw: 46, gh: 26 }); else b.ent('s2_level', 49, 23, { art: 'valve_big' }); b.ent('s2_ship_fixture', 42, 21.7, { fixture: 'engine' }); b.prop('pipe', 52, 27, { solid: null }); look(b, 42, 21.8, 'look_wreck_engine', { r: 8 }); b.ent('chest', 40, 27, { id: 's2_engine', item: 'pressure_valve', bits: 30 }); b.ent('s2_vest', 51.4, 21.4, { id: 'vest1', art: 'life_vest' });
    // D 중앙 계단
    H.prop(b, 'clock_stop', 21.4, 20.8); look(b, 21.4, 21, 'look_wreck_sign'); b.ent('s2_ship_fixture', 23, 20.8, { fixture: 'manifest' }); if (!low || f['repaired_s2_wreck#d1'] || f['broke_s2_wreck#d1']) b.robot('dolphit', 27.5, 24.4, { key: 's2_wreck#d1' }); b.ent('s2_vest', 33.6, 26.6, { id: 'vest2', art: 'life_vest' }); for (const [x, y] of [[23, 26.6], [32, 21.6]]) b.prop('pillar', x, y);
    lg(27.5, 31, 96, 22, G => !!(G.flags.wreck_low_once || G.flags.wreck_hatch), { scene: 'look_wreck_door' }); lg(18, 25, 22, 96, 'wreck_hatch', { label: '격문', scene: 'look_wreck_door' });
    // F 구명정 창고: 받침 상자를 밀어 발판에 올린다
    b.prop('floor_plate', 32, 38.9, { solid: null }); if (f.wreck_hatch) b.prop('ship_crate', 32, 39, { solid: [-14, -18, 28, 18] }); else b.ent('s2_push', 24, 39, { art: 'ship_crate', tx: 32, ty: 39 }); b.ent('s2_ship_fixture', 23.2, 35.7, { fixture: 'lifeboat' }); look(b, 22, 35.7, 'look_wreck_boat', { r: 8 }); b.ent('s2_vest', 33.8, 35.4, { id: 'vest3', art: 'life_vest' });
    if (!low) { b.rect(20, 40, 9, 2, 'ship_wall'); b.rect(29, 40, 6, 1, 'ship_low'); b.ent('chest', 32, 41.7, { id: 's2_ceiling', item: 'heart_screw', bits: 10 }); }
    // H 선실 복도, G 할아버지 선실
    if (!low) b.robot('dolphit', 7.4, 23.6, { key: 's2_wreck#d2' }); b.ent('s2_fin_pool', 13.4, 24.2); b.robot('fin', 13.4, 26.2, { key: 's2_wreck#fin', dirTo: 1, waterY: 24.2 * 32 }); b.ent('s2_vest', 4.4, 21.4, { id: 'vest4', art: 'life_vest' });
    lg(9.5, 31, 96, 22, 's2_key'); if (!f.s2_key) b.ent('s2_window', 9.5, 31.2, {}); lg(9.5, 17.2, 96, 22, 'plate_done', { label: '걸린 문' });
    H.prop(b, 'grandpa_desk', 6, 36.4);
    b.prop('joini_cabin_porthole', 12.6, 36.15);
    b.prop('cab_bed', 4.5, 40.5);
    b.prop('cab_coat', 14.6, 35.2, { solid: null });
    b.prop('crate_s', 14.6, 40.4);
    b.ent('s2_cabin_desk_details', 6, 36.4, {});
    look(b, 6, 37.1, null, { r: 16, label: '책상 서랍', script: 's2_plate_ev' });
    look(b, 12.6, 36.65, null, { label: '창가 의자', script: 's2_chair' });
    for (const [x, y, r] of [[9, 8, 150], [27.5, 9, 130], [46, 9, 140], [46, 23, 120], [27.5, 23, 130], [9, 23, 110], [9, 37, 150], [27, 37, 130]]) b.light(x, y, r, '#8fd0ff');
  } });

  H.define('s2_repair', { name: '로봇정비소', w: 46, h: 26, music: 'tunnel_rest', noAcid: 'acid_taken&!plate_restored', onEnter: 's2_repair_enter', build(b, f) {
    b.fill('deep'); b.rect(0, 10, 46, 7, 'metal_floor', true); b.rect(12, 3, 22, 8, 'metal_floor'); b.rect(36, 5, 8, 6, 'metal_floor'); b.rect(4, 16, 12, 6, 'metal_floor'); b.rect(22, 16, 5, 10, 'dock', true); H.glass(b); b.rect(12, 1, 22, 1, 'wood_wall'); b.rect(12, 2, 22, 1, 'wood_wall');
    b.exit(0, 10, .8, 7, 's2_bubble', 'east'); b.spawn('west', 2.4, 13, 3); b.exit(22, 25.2, 5, .8, 's2_drain', 'north', { if: 's2_pier_ok', deny: 's2_pier_deny' }); b.spawn('south', 24, 23.6, 1);
    b.ent('npc', 23, 7.4, { sprite: 'villager_b', name: 's2_mechanic', talk: 's2_mechanic_ev' }); b.ent('s2_service_bed', 26, 7); b.prop('chair_window', 24.8, 8.4, { solid: null }); if (f.acid_repaired && f.acid_taken && !f.plate_restored) b.ent('s2_acid_down', 26, 6.7, { id: 'acid_table' });
    b.ent('bench', 15.6, 5.4, { script: 's2_workbench' }); H.prop(b, 'display_case', 32, 5.4); look(b, 32, 5.7, null, { r: 12, label: '진열장', script: 's2_case' });
    for (const [n, x, y] of [['machine', 13, 9], ['machine', 33, 9.6], ['barrel', 19, 4.6], ['pipe', 29, 4.4], ['crate_s', 37.4, 6.4], ['barrel', 43, 6.4], ['machine', 5.4, 20.4], ['crate_s', 14.4, 20.6], ['barrel', 14.6, 18.4]]) b.prop(n, x, y);
    b.ent('chest', 41, 6.6, { id: 's2_store', item: ['ice_dog', 'tube_donut'], bits: 30 }); b.ent('chest', 7.6, 20.6, { id: 's2_garage', item: 'pressure_valve', bits: 24 }); b.ent('crate', 40, 9.4, {}); b.ent('crate', 38.6, 9, {}); b.ent('crate', 10, 20, {});
    H.prop(b, 'bench_sea', 34, 15.8); look(b, 34, 16, null, { r: 14, label: '쉬어 가기', script: 's2_rest' }); for (const x of [6, 18, 30, 42]) b.light(x, 12, 130, '#ffe0a8'); b.light(23, 6, 170, '#e8f4ff');
  } });

  H.define('s2_pier', { name: '정비소 부두', w: 30, h: 22, music: 'sea', noSave: true, onEnter: 's2_pier_enter', onRetry: 's2_pier_retry', build(b, f) {
    b.fill('deep'); b.rect(3, 3, 24, 16, 'dock'); b.rect(13, 0, 4, 3, 'dock', true); const calm = f.greedy_water_done || f.power_log_done; b.exit(13, 0, 4, .8, 's2_repair', 'south', { if: G => !!(G.flags.greedy_water_done || G.flags.power_log_done), deny: 's2_pier_stay' }); b.spawn('north', 14.6, 4.6, 0);
    b.ent('s2_pier_current', 15, 9); if (!calm) b.robot('greedy_water', 15, 9); else { b.ent('s2_sub', 24.4, 20.3, { art: 'submarine', useY: -55 }); b.rect(23, 18, 2, 2.1, 'dock', true); b.ent('s2_vending', 5, 5.4, { art: 'vending' }); }
    for (const [x, y] of [[4, 4.4], [26, 4.4], [4, 18.6], [26, 18.6]]) { b.prop('lamp_deck', x, y, { solid: [-7, -7, 14, 7] }); b.light(x, y - 1, 120, '#ffe0a8'); }
  } });

  H.define('s2_burrow', { name: '굴마을', w: 30, h: 24, music: 'tunnel_rest', dark: .3, onEnter: 's2_burrow_enter_ev', build(b, f) {
    b.fill('burrow_wall'); for (const [x, y, w, h] of [[14, 12, 7, 5], [5, 6, 3.4, 2.8], [24, 6, 3.6, 2.8], [5, 18, 3.4, 2.8], [24, 18, 3.6, 2.8]]) b.blob(x, y, w, h, 'burrow_floor', .14); for (const p of [[5, 6], [24, 6], [5, 18], [24, 18]]) b.road([[14, 12], p], 2.6, 'burrow_floor', { keep: false }); b.rect(12, 0, 3, 9, 'burrow_floor', true);
    b.exit(12, 0, 3, .8, 's2_plaza', 'burrow'); b.spawn('hole', 13, 2.2, 0); H.prop(b, 'stove', 14, 12); b.light(14, 12, f.s2_stove_done ? 260 : 150, '#ffb060');
    b.ent('npc', 17, 12.6, { sprite: 'dicker', name: 's2_chief', talk: 's2_burrow_ev' }); for (const [x, y] of [[5, 6.4], [24, 6.4], [23, 18]]) b.ent('npc', x, y, { sprite: 'dicker', name: 's2_mole', talk: 's2_mole_ev' });
    H.prop(b, 'burrow_well', 5, 18, { solid: [-20, -20, 40, 20] }); look(b, 5, 18.4, null, { r: 14, label: '우물', script: 's2_well_ev' }); b.ent('chest', 25.4, 5.4, { id: 's2_burrow_c', item: ['round_stone', 'salt_cake'].filter(i => RW.ITEMS[i]), bits: 30 }); for (const [x, y] of [[5, 5], [24, 5], [23, 17]]) b.light(x, y, 90, '#ffb060');
    H.faces(b, 'burrow_wall', 'burrow_face'); b.scatter(['rock_cave_s', 'mushroom'], 8, { on: ['burrow_floor'], gap: 2 });
  } });

  H.define('s2_deck', { name: '폭풍의 갑판', w: 34, h: 22, music: 'boss_power_log', noSave: true, dark: .2, onEnter: 's2_deck_enter', onRetry: 's2_deck_retry', build(b) {
    b.fill('storm_sea'); b.rect(2, 2, 30, 18, 'deck'); b.spawn('west', 5, 11, 3); b.robot('power_log', 17, 9);
    for (const [x, y] of [[10, 8], [24, 8], [10, 15], [24, 15]]) b.ent('s2_mast', x, y, { art: 'deck_mast' }); for (const [x, y] of [[4, 4], [13, 3.6], [21, 3.6], [30, 4], [4, 18.8], [13, 19.2], [21, 19.2], [30, 18.8]]) b.ent('s2_lamp', x, y, { art: 'lamp_deck' });
  }, update: w => { for (let i = 0; i < 2; i++) w.fx('rain', w.cam.x + (w.rng() - .5) * 660, w.cam.y + (w.rng() - .5) * 370); } });
})(globalThis);
