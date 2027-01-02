// 2섹션 맵 3: 공기방울 마을, 먼바다, 검문소
(function (g) {
  'use strict';
  const RW = g.RW, H = RW.S2Map, look = RW.mapLook;

  H.define('s2_bubble', { name: '공기방울 마을', w: 56, h: 42, music: 'village', onEnter: 's2_bubble_enter', bush: 'grass', build(b, f) {
    b.fill('reef'); b.blob(27.5, 21, 26, 19, 'seabed', .07); b.blob(27.5, 21, 20, 15, 'grass', .04);
    for (const r of [[[8, 21], [28, 22], [47, 21.5]], [[20, 33], [22, 23]], [[28, 22], [30, 13], [38, 10]], [[22, 22], [16, 14]], [[32, 22], [37, 31]]]) b.road(r, 2.3, 'shell_road', { only: ['grass'] });
    b.blob(28, 22, 5.4, 3.4, 'city_mosaic', .1, true); b.blob(14, 26, 3.4, 2.2, 'flowers', .3); b.blob(41, 15, 3, 2, 'flowers', .3);
    // 역, 정비소 길, 물문
    b.rect(0, 19, 9, 4, 'tube_floor', true); b.exit(0, 19, .8, 4, 's2_joini', 'station'); b.spawn('station', 3, 20.6, 3); b.rect(46, 20, 10, 3, 'tube_floor', true); b.exit(55.2, 20, .8, 3, 's2_repair', 'west'); b.spawn('east', 53, 21, 2);
    b.rect(38, 0, 5, 7, 'seabed', true); b.exit(38, 0, 5, .8, 's2_opensea', 'village'); b.spawn('gate', 40, 5.6, 0); b.ent('gate', 40.5, 4.2, { name: 'watergate', gw: 160, gh: 24, openIf: 's2_wheel|s2_gate_unlatched', art: 'gate_iron' }); b.ent('s2_wheel', 36.4, 8.6, { art: 'water_wheel' });
    b.ent('s2_taxi', 20, 34, { art: 'taxi_sub', stop: 'bubble' }); b.spawn('taxi', 21.6, 33.4, 1);
    for (const [n, x, y] of [['sea_house_b', 14, 13.2], ['sea_house_a', 22.6, 11], ['sea_house_c', 30, 10.4], ['sea_house_a', 41, 18.6], ['sea_house_b', 13, 31], ['sea_house_a', 28.6, 32.6], ['sea_house_c', 43, 28]]) H.prop(b, n, x, y);
    // 가게와 사람들
    const shop = (x, y, who, sp) => { H.prop(b, 'sea_shop', x, y); b.ent('npc', x, y + .7, { sprite: sp, name: 's2_shop_' + who, talk: 's2_shop_talk', shop: who, label: '가게' }); };
    shop(33.4, 19.6, 'fishing', 'villager_a'); shop(21.4, 19.6, 'donut', 'villager_b'); if (!f.hostile) b.ent('npc', 26, 26.4, { sprite: 'dolphit', name: 's2_mapfish', talk: 's2_map_ev', float: true });
    if (!f.s2_donut_done) for (const [i, x, y] of [[1, 12.6, 17], [2, 36.6, 14], [3, 38, 25.6]]) b.ent('s2_donut', x, y, { id: 's2_donut' + i, art: 'donut_float' });
    b.robot('rescued', 36, 31, { key: 's2_bubble#rescued' }); b.ent('npc', 16, 23, { sprite: 'villager_c', name: 's2_vc', talk: 's2_villager_c' }); b.ent('npc', 31, 27, { sprite: 'villager_b', name: 's2_vb3', talk: 's2_villager_b' });
    if (!f.hostile && !f.has_suit) { b.prop('sign', 24.4, 25.2); look(b, 24.4, 25.5, null, { r: 12, label: '관리자 알림판', script: 's2_trace_board' }); H.prop(b, 'lens_post', 34.6, 24); look(b, 34.6, 24.4, null, { r: 12, label: '처마 밑의 유리', script: 's2_trace_eye' }); look(b, 30.4, 22.8, 's2_trace_well', { r: 6, label: '마른 수건' }); } H.prop(b, 'bench_sea', 27, 18.6); look(b, 27, 18.9, null, { r: 14, label: '앉기', script: 's2_bench' }); b.prop('well', 28, 22.4); look(b, 28, 22.8, null, { r: 14, label: '쉬어 가기', script: 's2_rest' });
    b.ent('chest', 6.4, 13, { id: 's2_ring_w', item: ['hot_scream', 'fin_joint'], bits: 30 }); b.ent('chest', 46.6, 34, { id: 's2_ring_e', item: 'pepca_cola', bits: 30 }); b.ent('chest', 27, 38.2, { id: 's2_ring_s', item: 'pressure_valve', bits: 24 });
    H.faces(b, 'reef', 'reef_face'); b.tufts('tallgrass', .28, ['grass']); b.tufts('kelp', .4, ['seabed']); b.scatter('bush', 14, { ent: {}, gap: 1.8, on: ['grass'] }); b.scatter(['daisies', 'lupine', 'foxglove'], 24, { on: ['grass'], gap: 1.6 }); b.scatter(['coral_a', 'coral_b', 'coral_c', 'kelp_tall'], 40, { on: ['seabed'], gap: 1.8 });
  } });

  H.define('s2_opensea', { name: '먼바다', w: 72, h: 52, music: 'sea', onEnter: 's2_sea_enter', build(b, f) {
    b.fill('reef'); b.blob(37, 28, 32, 21, 'seabed', .1); b.road([[2, 46], [10, 43], [20, 37]], 5, 'seabed', { keep: false }); b.road([[18, 15], [10, 8]], 4.4, 'seabed', { keep: false }); b.blob(9, 7.6, 5, 3.6, 'seabed', .1); b.road([[48, 18], [57, 12], [62, 11.6]], 5.4, 'seabed', { keep: false }); b.blob(62, 12, 5, 3, 'seabed', .1);
    b.rect(0, 44, 3, 4, 'seabed'); b.exit(0, 44, .8, 4, 's2_bubble', 'gate', { script: 's2_watergate_return' }); b.spawn('village', 2.4, 45.4, 3); b.ent('s2_taxi', 10, 42, { art: 'taxi_sub', stop: 'sea' }); b.spawn('taxi', 11, 43.2, 3);
    for (const [x, y, w, h] of [[18, 29, 4, 3], [28, 13, 4, 2.4], [45, 14, 3.4, 2.4], [54, 33, 4, 3], [27, 41, 4, 2], [62, 23, 2.4, 3], [44, 41, 3, 2], [25, 21, 2, 2]]) b.blob(x, y, w, h, 'reef', .3);
    b.blob(40, 36, 6, 3.4, 'seabed_b', .3); b.blob(31, 24, 4, 3, 'seabed_b', .3); b.blob(51, 24, 4, 3, 'seabed_b', .3); b.blob(16, 36, 4, 3, 'seabed_b', .3);
    H.current(b, 9, 24, 13, 3, 70, 0); H.current(b, 32, 9, 3, 9, 0, 80); H.current(b, 45, 20, 13, 3, 80, 0); H.current(b, 30, 37, 12, 3, -80, 0);
    // 검문소
    H.prop(b, 'checkpoint_ext', 37, 28, { solid: [-86, -72, 172, 72] }); b.exit(36.4, 28, 1.2, .6, 's2_checkpoint', 'door'); b.spawn('check', 36.5, 29.8, 0); b.light(37, 26, 180, '#bfe6ff');
    // 가라앉은 배
    b.ent('s2_wreck_hull', 62, 11); b.exit(61.4, 11, 1.2, .6, 's2_wreck', 'hole', { if: 'has_suit', deny: 's2_wreck_deny' }); b.spawn('wreck', 61.5, 12.8, 0);
    // 부표와 소용돌이
    b.ent('look', 9, 7.1, { r: 8, label: '부표', script: 's2_buoy_ev' }); b.prop('buoy', 9, 6.9, { solid: [-12, -10, 24, 10] }); if (!f.repaired_dolphit_antbee && !f.broke_dolphit_antbee) b.ent('s2_whirl', 14, 11.6, {}); b.robot('dolphit_antbee', 20, 19);
    b.trigger('lw1', 40, 20, 8, 10, 's2_log_walk1', { if: 'ev_log_home&!plate_done&!ev_log_walk1' }); b.trigger('lw2', 50, 14, 7, 9, 's2_log_walk2', { if: 'ev_log_home&!plate_done&!ev_log_walk2' }); b.trigger('lline', 57, 9.6, 10, 6.4, 's2_log_line', { if: 'ev_log_home&!plate_done&!ev_log_line' });
    b.trigger('antbee', 13, 13, 15, 11, 's2_antbee_meet', { if: '!repaired_dolphit_antbee&!broke_dolphit_antbee' });
    [[27, 32], [48, 28], [43, 34], [54, 17]].forEach(([x, y], i) => b.robot('dolphit', x, y, { key: 's2_opensea#d' + (i + 1) }));
    // 핀의 바위섬
    b.blob(59, 39, 4.6, 3, 'sand', .1, true); b.robot('fin', 58.6, 38.6, { key: 's2_opensea#fin', dirTo: 1, waterY: 34.6 * 32 }); b.ent('chest', 61.4, 39.6, { id: 's2_islet', item: ['hot_scream', 'rubber_belt'], bits: 40 });
    for (const [x, y] of [[13, 40], [24, 34.6], [34, 31.6], [50, 19.4], [46, 37.4], [20, 23], [57, 14.6]]) b.ent('s2_air', x, y, { art: 'air_vent' });
    b.blob(66, 29, 3, 2.6, 'seabed', .1); b.rect(62, 27, 1, 5, 'reef_low', true); b.ent('chest', 66, 28.8, { id: 's2_sea_e', item: 'pressure_valve', bits: 44 }); b.ent('chest', 9, 27, { id: 's2_sea_w', item: ['tube_donut', 'pi_pie'], bits: 30 }); b.ent('chest', 32, 46.4, { id: 's2_sea_s', item: ['pressure_valve', 'pepca_cola'], bits: 60, if: 's2_map' });
    H.faces(b, 'reef', 'reef_face'); b.tufts('kelp', .42, ['seabed', 'seabed_b']); b.scatter(['coral_a', 'coral_a', 'coral_b', 'coral_c', 'kelp_tall', 'kelp_tall'], 110, { on: ['seabed', 'seabed_b'], gap: 2 }); if (f.repaired_chaiship) b.ent('s2_deco', 12.8, 41, { sprite: 'chaiship_boat', dir: 3 });
  } });

  H.define('s2_checkpoint', { name: '바다 검문소', w: 28, h: 18, music: 'undersea', noSave: true, onEnter: 's2_check_enter', onRetry: 's2_check_retry', build(b, f) {
    b.fill('deep'); b.rect(2, 2, 24, 14, 'city_floor'); b.rect(12, 16, 3, 2, 'tube_floor'); H.glass(b); b.spawn('door', 13, 14.2, 1); b.spawn('home', 21.4, 4.6, 0); if (f.repaired_log) { b.rect(20, 1, 3, 1, 'city_floor', true); b.exit(20, 2, 3, .6, 's2_loghome', 'door'); } b.exit(12, 17.1, 3, .9, 's2_opensea', 'check', { if: G => !!(G.flags.repaired_log || G.flags.broke_log || G.flags.has_suit), deny: 's2_check_deny' });
    if (!f.hostile || f.repaired_log || f.broke_log) b.robot('log', 13.5, 6); else if (!f.has_suit) b.ent('look', 13.5, 4.6, { art: 'item_diving_suit', label: '문고리의 옷', script: 's2_suit_door' }); b.light(14, 8, 220, '#e8f4ff');
  } });
})(globalThis);
