// 2섹션 맵 2: 조이니호 마을, 기념관, 수중기차, 공기방울 마을
(function (g) {
  'use strict';
  const RW = g.RW, H = RW.S2Map, look = RW.mapLook;

  H.define('s2_joini', { name: '조이니호 마을', w: 44, h: 36, music: 'johnny_ho', onEnter: 's2_joini_enter', build(b, f) {
    b.fill('reef'); b.blob(22, 17, 19, 13, 'coral_sand', .1); b.blob(12, 28, 10, 6, 'coral_sand', .12); b.rect(33, 24, 7, 7, 'coral_sand');
    b.blob(22, 17.4, 7, 4.6, 'city_mosaic', .1, true); for (const r of [[[6, 14], [16, 16]], [[28, 17], [43, 17]], [[22, 21], [16, 25]], [[22, 13], [27, 9.6]], [[27, 20], [36, 27]]]) b.road(r, 2.4, 'shell_road', { not: ['reef'] });
    H.prop(b, 'monument', 22, 16.6, { solid: [-60, -30, 120, 30] }); b.ent('s2_exhibit', 22, 16.65, { exhibit: 'names' }); look(b, 22, 17, null, { r: 34, label: '이름판', script: 's2_read_names' });
    b.ent('npc', 26, 17.6, { sprite: 'villager_b', name: 's2_keeper', talk: 's2_monument_ev' });
    b.ent('s2_exhibit', 26.45, 17.65, { exhibit: 'brush' });
    // 집 여덟과 기념관
    for (const [n, x, y] of [['sea_house_a', 11, 10.4], ['sea_house_b', 18, 7.8], ['sea_house_c', 34.6, 10.4], ['sea_house_b', 7, 18.6], ['sea_house_a', 37.4, 22.6], ['sea_house_c', 30.6, 24.6], ['sea_house_a', 20, 27.4], ['sea_house_c', 26, 28.6]]) H.prop(b, n, x, y);
    H.prop(b, 'museum_ext', 27, 8.6); b.exit(26.4, 8.6, 1.2, .6, 's2_museum', 'door'); b.spawn('museum', 26.5, 10.4, 0);
    b.ent('s2_taxi', 7.4, 13, { art: 'taxi_sub', stop: 'joini' }); b.spawn('taxi', 8.6, 14, 3);
    b.rect(39, 15, 5, 4, 'tube_floor', true); b.exit(43.2, 15, .8, 4, 's2_train', 'seat', { if: 's2_joini_ok', deny: 's2_station_deny' }); b.spawn('station', 40.6, 16.5, 2);
    // 부두: 말뚝 사이에 반쯤 접힌 배
    b.blob(11, 31, 9, 3.4, 'deep', .1); b.rect(7, 25, 13, 6, 'dock', true); b.robot('chaiship', 13.5, 28); for (const [x, y] of [[10.6, 28.2], [16.4, 28.2], [13.5, 26], [13.5, 30.6]]) b.prop('mooring_post', x, y, { solid: [-12, -11, 24, 13] });
    b.trigger('chaiship', 7, 24, 14, 7, 's2_chaiship_meet', { if: '!repaired_chaiship&!broke_chaiship' }); b.ent('chest', 19, 30.4, { id: 's2_dock', item: 'fin_joint', bits: 20 });
    // 사람들
    b.ent('npc', 16, 18.6, { sprite: 'villager_c', name: 's2_singer', talk: f.acid_repaired ? 's2_villager_c' : 's2_joini_alone' }); b.ent('npc', 33, 19.4, { sprite: 'villager_a', name: 's2_va2', talk: 's2_villager_a' });
    if (f.acid_repaired && !f.acid_found) { b.trigger('fall', 15, 13, 14, 9, 's2_joini_fall_ev'); b.ent('s2_acid_down', 22, 18.4, { id: 'acid_down' }); }
    b.ent('chest', 37.6, 29, { id: 's2_joini_se', item: ['brass_plug', 'ice_dog'], bits: 26 }); look(b, 13, 20.6, null, { r: 12, label: '앉기', script: 's2_bench' }); H.prop(b, 'bench_sea', 13, 20.4);
    b.ent('crate', 35.4, 25.6, {}); b.ent('crate', 34.4, 26.4, {}); b.ent('crate', 6.4, 24.8, {});
    for (const [x, y] of [[6, 11], [10, 16], [9, 29], [15, 10], [16, 28], [30, 14], [33, 26], [37, 19]]) {
      for (const [dx, dy] of [[0, 0], [1, 1], [-1, 1]]) if (b.get(x + dx, y + dy) === 'coral_sand') b.deco(x + dx, y + dy, 'kelp');
    } H.faces(b, 'reef', 'reef_face'); b.scatter(['coral_a', 'coral_b', 'coral_c', 'kelp_tall'], 34, { on: ['coral_sand'], gap: 1.7 });
    b.light(22, 16, 200, '#bfe6ff');
  }, update: w => { if (w.frame % 7 === 0) w.fx('rain', w.cam.x + (w.rng() - .5) * 600, w.cam.y + (w.rng() - .5) * 320); } });

  H.define('s2_museum', { name: '조이니호 기념관', w: 20, h: 13, music: 'johnny_ho', build(b) {
    b.fill('void'); b.rect(2, 1, 16, 2, 'wood_wall'); b.rect(2, 3, 16, 8, 'carpet'); b.rect(9, 11, 2, 1, 'carpet'); b.exit(9, 11.3, 2, .7, 's2_joini', 'museum'); b.spawn('door', 9.5, 9.6, 1);
    for (const [x, exhibit] of [[5, 'effects'], [10, 'plate'], [15, 'clock']]) b.ent('s2_exhibit', x, 5.45, { exhibit });
    H.prop(b, 'lifeboat', 4.4, 9.4); look(b, 4.4, 9.7, 'look_wreck_boat', { r: 8 }); H.prop(b, 'planter', 16.6, 10.2); H.prop(b, 'bench_sea', 14, 9.2);
  } });

  H.define('s2_train', { name: '수중기차', w: 24, h: 11, music: 'undersea', noSave: true, onEnter: 's2_train_ev', build(b, f) {
    b.fill('deep'); b.rect(2, 2, 20, 2, 'glass_wall'); b.rect(2, 4, 20, 4, 'carpet'); b.rect(2, 8, 20, 1, 'wood_wall'); b.spawn('seat', 10.4, 5.4, 1); b.ent('s2_whale', 26, 2.6, {});
    for (const x of [5, 8, 14, 17, 20]) H.prop(b, 'bench_sea', x, 7.6); if (!f.acid_repaired) b.ent('s2_deco', 12, 7, { art: 'toolbox' });
  } });
})(globalThis);
