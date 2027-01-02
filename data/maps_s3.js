// 3섹션 맵(1): 난파 해변, 발자국 숲, 동굴
(function (g) {
  'use strict';
  const RW = g.RW, M = RW.Maps, look = RW.mapLook, T = 32, P = (n, alt) => RW.PROPS[n] ? n : alt;
  // 벽: 바닥과 맞닿은 줄은 밑단, 그 위는 앞면. 한 칸 두께면 _one
  const walls = (b, p) => { const wall = p + '_wall', S = new Set([wall]), at = []; for (let y = 0; y < b.h - 1; y++) for (let x = 0; x < b.w; x++) if (S.has(b.get(x, y)) && !S.has(b.get(x, y + 1)) && b.get(x, y + 1) !== 'void') at.push([x, y, S.has(b.get(x, y - 1)) && S.has(b.get(x, y - 2))]); for (const [x, y, two] of at) if (two) { b.set(x, y, p + '_base'); b.set(x, y - 1, p + '_face'); } else b.set(x, y, p + '_one'); };
  RW.S3Maps = { P, walls };
  // O 여섯 칸과 나무 아홉. 나무는 밀어서 옮긴다(풀이는 tests/s3_plan.js)
  RW.S3Maps.slots = [[28, 15], [29, 14], [30, 15], [30, 16], [29, 17], [28, 16]];
  RW.S3Maps.logs = [[29, 9, 'n1'], [28, 11, 'n2'], [30, 11, 'n3'], [25, 23, 's1'], [33, 23, 's2'], [29, 25, 's3'], [22, 14, 'x1'], [37, 12, 'x2'], [40, 22, 'x3']];

  M.define('s3_beach', { name: '난파 해변', w: 60, h: 34, music: 'island', bush: 'jungle', noAcid: G => !G.flags.s3_acid_up, start: w => RW.S3.beachStart(w), onEnter: 's3_beach_enter', onRetry: 's3_beach_retry', update: (w, dt) => RW.S3.beach(w, dt), build(b, f) {
    b.fill('sand_dry'); b.border('thicket', 2); b.rect(0, 0, 60, 4, 'thicket'); b.rect(0, 28, 60, 6, 'ocean'); b.rect(0, 28, 60, 1, 'surf'); b.rect(2, 24, 56, 4, 'sand_wet'); b.road([[2, 28], [18, 28.6], [34, 27.8], [58, 28.8]], 2, 'sand_wet', { wob: 1.6, keep: false });
    b.blob(8, 6, 6, 3.4, 'jungle', .3); b.blob(48, 6, 7, 3.6, 'jungle', .3); b.blob(20, 5, 6, 3, 'jungle', .3); b.blob(33, 4, 6, 2.4, 'jungle', .3); b.rect(45, 0, 5, 5, 'jungle'); b.road([[47, 0], [46, 8], [34, 12], [21, 10]], 2, 'jungle_path', { only: ['jungle', 'thicket'] });
    for (let y = 11; y < 20; y++) for (let x = 23; x < 37; x++) b.mark(x, y);
    b.prop('sub_wrecked', 9, 26.6); b.prop('mast_wreck', 5.4, 22.4); look(b, 9, 27, 'look_s3_debris', { r: 50 }); look(b, 16, 24.4, 'look_s3_sand');
    if (f.has_hook) { b.ent('hook_ring', 12.6, 22.4, { lx: 12.6, ly: 22.8 }); } b.ent('chest', 5.4, 23.4, { id: 's3_mast', item: 'heart_screw', when: 'has_hook' });
    b.ent('sos_marks', 29, 12, {}); b.prop('sos_s', 25.8, 16); b.prop('sos_s', 33.4, 16); b.rect(25, 0, 0, 0, 'jungle'); if (f.sos_done) {
      for (const [x, y] of RW.S3Maps.slots) b.prop('sos_log', x + .5, y + 1);
    } else {
      for (const [x, y, n] of RW.S3Maps.logs) b.ent('sos_log', x + .5, y + 1, { name: n });
      b.trigger('sos_notice', 23, 11, 13, 9, 's3_sos_start', { if: '!ev_s3_sos_read&!sos_done' });
    } look(b, 25.5, 15.5, null, { label: '처음부터 다시', script: 's3_sos_reset', when: '!sos_done' });
    b.ent('look', 20.5, 9.6, { id: 'shade', r: 36, label: '내려놓기', script: 's3_shade', when: 's3_carry&!s3_shade' }); b.ent('look', 21.4, 10, { id: 'acid_pick', r: 40, label: '어시드 업기', script: 's3_pickup_acid', when: 'sos_done&!s3_carry&!s3_escaped&acid_repaired' }); b.prop('palm_c', 20, 8.6); b.prop('palm_a', 22, 8.2); b.prop('rest_stone', 41, 9); for (const [n, x, y] of [['palm_b', 12, 9], ['palm_a', 5, 11], ['palm_c', 38.6, 7.6], ['palm_a', 54, 10], ['palm_b', 51.6, 17], ['palm_fallen', 17, 15.4], ['palm_stump', 44, 13], ['leaf_plant', 26, 7.4], ['fern_a', 14, 6.6], ['rock_l', 47, 19.4], ['rock_moss', 7, 14], ['palm_c', 56, 21], ['fern_b', 31, 6.8]]) b.prop(n, x, y);
    for (const [n, x, y] of [['wreckage_1', 14, 21.6], ['wreckage_2', 21.4, 26.4], ['wreckage_3', 38, 25.4], ['wreckage_4', 49.6, 23], ['crate_s', 43.6, 24.6], ['wreckage_4', 6, 18], ['wreckage_1', 53, 26]]) b.prop(n, x, y);
    b.spawn('wreck', 12, 24, 0); b.spawn('north', 47, 2.4, 0); b.exit(45, 0, 5, .9, 's3_jungle', 'south', { if: 's3_escaped', deny: 's3_beach_deny' });
    b.scatter(['rock_s', 'rock_v2', 'rock_v3', 'rock_s2'], 12, { on: ['sand_dry'], gap: 2.6 }); b.scatter(['fern_a', 'fern_b', 'leaf_plant'], 10, { on: ['jungle'], gap: 1.8 }); b.plant(['jungle_tree_a', 'palm_c', 'jungle_tree_b', 'palm_a'], 2);
  } });

  M.define('s3_jungle', { name: '발자국 숲', w: 64, h: 46, music: 'island', bush: 'jungle', noAcid: G => !G.flags.s3_acid_up, onEnter: 's3_jungle_enter', start: w => { if (w.flag('s3_food_done') && !w.flag('s3_night_past')) w.temp.sunset = .66; }, update: (w, dt) => { RW.Stealth.update(w, dt); }, build(b, f) {
    b.fill('thicket'); b.blob(30, 38, 12, 6, 'jungle', .2); b.blob(14, 28, 9, 7, 'jungle', .2); b.blob(34, 23, 13, 7, 'jungle', .16); b.blob(50, 32, 8, 7, 'jungle', .2); b.blob(12, 11, 7, 5, 'jungle', .2); b.blob(53, 11, 7, 6, 'jungle', .2);
    for (const [a, wd] of [[[[30, 45], [30, 38], [16, 30], [13, 12], [9, 8]], 4], [[[30, 38], [34, 24], [51, 12], [55, 3]], 4], [[[34, 24], [50, 32], [32, 38]], 4], [[[16, 28], [34, 23]], 4]]) b.road(a, wd, 'jungle', { keep: false });
    b.road([[0, 20], [12, 21], [24, 28], [38, 31], [50, 26], [64, 27]], 2.6, 'stream', { wob: .7, keep: false }); for (const [x, y, w, h] of [[20, 24, 4, 6], [32, 28, 4, 5], [47, 24, 4, 6], [12, 18, 4, 6]]) for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (b.get(i, j) === 'stream') b.set(i, j, 'mud');
    b.road([[30, 45], [30, 38], [16, 30], [13, 12], [9, 8]], 2, 'mud', { only: ['jungle'] }); b.road([[30, 38], [34, 24], [51, 12], [55, 3]], 2, 'mud', { only: ['jungle'] });
    // 숨을 풀숲 띠
    for (const [x, y, w, h] of [[24, 39, 4, 3], [33, 35, 4, 2], [18, 31, 4, 2], [8, 25, 4, 4], [16, 23, 3, 3], [26, 21, 4, 3], [38, 22, 5, 3], [44, 30, 4, 3], [44, 16, 5, 3], [8, 13, 4, 2], [50, 14, 3, 3]]) for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (['jungle', 'mud'].includes(b.get(i, j))) { if (b.get(i, j) === 'mud') b.set(i, j, 'jungle'); b.deco(i, j, 'tall_reed'); b.mark(i, j); }
    b.spawn('south', 30, 43.4, 1); b.exit(27, 45.1, 7, .8, 's3_beach', 'north'); b.exit(8, 5.4, 2.4, .8, 's3_cave', 'door', { if: 's3_food_done', deny: 's3_cave_deny' }); b.prop('cave_mouth', 9.2, 6.4); b.spawn('cave', 8.8, 7.6, 0); b.rect(8, 5, 3, 1, 'jungle'); b.spawn('gate', 54.6, 3.6, 0); b.exit(53, 1.4, 4, .9, 's3_base', 'gate', { if: 'toolbox_back', deny: 's3_gate_deny' }); b.rect(53, 1, 4, 3, 'jungle');
    b.robot('searchlight', 24, 35.6, { many: true, a0: -.3, a1: 1.3 }); b.robot('searchlight', 9.4, 23, { many: true, a0: -1, a1: .8 });
    b.robot('sentry', 34, 22, { many: true, path: [[28, 22.4], [42, 21]] }); b.robot('sentry', 50, 31, { many: true, path: [[45, 32.6], [54, 32]] });
    // 먹을 것: 야자 다섯, 물고기 둘
    for (const [n, x, y] of [[1, 36.5, 40.4], [2, 24.6, 42], [3, 11.4, 31.4], [4, 47, 35.4], [5, 40, 26.6]]) b.ent('palm', x, y, { id: 'palm' + n }); b.ent('fish_spot', 24.6, 27.8, { id: 'fish1' }); b.ent('fish_spot', 42.5, 29, { id: 'fish2' });
    b.ent('s3_rest_rock', 36, 19.5, {}); b.trigger('capture', 53, 1.9, 5, 3, 's3_capture', { if: 's3_night_past&!s3_taken' }); look(b, 36, 19.8, null, { r: 10, label: '앉아서 쉬기', script: 's3_rest', when: 's3_night_past&!s3_taken' }); b.ent('chest', 57.6, 28.6, { id: 's3_stream', item: 'heart_screw' }); b.rect(55, 27, 4, 3, 'jungle'); b.road([[51, 30], [57, 28.5]], 2.6, 'jungle', { keep: false });
    b.ent('chest', 52, 36, { id: 's3_glade', item: ['coconut', 'coconut'], bits: 30 }); for (const [n, x, y] of [['jungle_tree_a', 27, 18.4], ['rock_moss', 40, 18.6], ['log', 52, 28], ['rock_l', 16, 9.4], ['ruin_block', 47, 9.6]]) b.prop(n, x, y);
    b.scatter(['rock_s', 'fern_a', 'fern_b', 'leaf_plant', 'fern_a', 'rock_v2'], 44, { gap: 2, on: ['jungle'] }); b.scatter('bush', 14, { ent: {}, gap: 2, on: ['jungle'] }); b.plant(['jungle_tree_a', 'jungle_tree_b', 'jungle_tree_a'], 1.9); void f;
  } });

  M.define('s3_cave', { name: '파도 소리 나는 동굴', w: 20, h: 14, music: 'tunnel_rest', dark: .5, start: w => { if (w.flag('s3_night_past')) w.map.dark = .18; }, noAcid: G => !G.flags.s3_acid_up, onEnter: 's3_cave_enter', build(b) {
    b.fill('grotto_wall'); b.blob(10, 7, 6.5, 4.2, 'grotto_floor', .15); b.rect(9, 10, 3, 4, 'grotto_floor'); walls(b, 'grotto'); b.exit(9, 13.2, 3, .8, 's3_jungle', 'cave'); b.spawn('door', 10, 11.6, 1);
    b.ent('look', 10, 7.4, { r: 12, label: '밤을 보낸다', script: 's3_night_go', when: '!s3_night_past' }); b.ent('s3_cave_hearth', 10.2, 8.2); b.prop('rock_cave_s', 13.6, 6); b.prop('fern_cave', 14, 9);
  } });
})(globalThis);
