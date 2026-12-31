// 지하터널 2: 숨은 광맥 · 펌프실(마을 우물 밑) · 거울 방 · 멈춘 전동차 · 흙의 방 · 바다가 보이는 출구
(function (g) {
  'use strict';
  const RW = g.RW, M = RW.Maps, look = RW.mapLook, note = RW.mapNote, cave = RW.mapCave, dress = RW.mapDress, lamp = RW.mapLamp, F = 'cave_floor', flat = { solid: null };

  // 광맥: 수정 넷의 노래를 따라 치면 안쪽 문이 열린다. 안쪽은 한 단 위
  M.define('tunnel_vein', { name: '숨은 광맥', w: 38, h: 24, music: 'tunnel_rest', dark: .5, build(b) {
    cave(b, [7, 14, 4.5, 4], [19, 11, 8, 6]); b.road([[7, 14], [19, 11]], 3, F); b.rect(13, 5, 1, 14, 'pit'); b.rect(27, 9, 11, 4, F); b.rect(28, 3, 8, 5, 'cave_ledge'); b.raise(28, 3, 8, 5, 1, { face: 'cave_ledge', t: 'cave_ledge' }); b.rect(28, 8, 8, 2, F); b.stairs(30, 8, 2, 1, 'cave_stairs');
    b.spawn('hole', 6.5, 14.4, 3); b.rect(5, 16, 3, 4, F); b.exit(5.6, 19, 2, .8, 'tunnel_in', 'dig'); b.prop('drill_hole', 6.6, 19.8, flat); b.exit(37.2, 9, .8, 4, 'tunnel_rest', 'north'); b.spawn('east', 35.6, 10.6, 2);
    b.ent('gate', 26.5, 13, { name: 'vein', gw: 32, gh: 128, openIf: 'vein_song', art: 'gate_iron_v' }); b.rect(26, 5, 1, 4, 'cave_top'); b.rect(26, 13, 1, 5, 'cave_top'); b.rect(25, 9, 3, 4, F);
    [[15.6, 8.4], [22.6, 8.2], [16, 15], [22.4, 15]].forEach(([x, y], n) => b.ent('chime', x, y, { n })); b.prop('rock_flat', 19, 11.6); look(b, 19, 12, null, { label: '귀 대 보기', script: 'vein_listen', r: 6 });
    b.ent('chest', 33.4, 5.4, { id: 'vein', item: ['shovel', 'heart_screw'], bits: 40 }); note(b, 29.4, 5, '광맥이 벽 속으로 이어진다. 라디오를 갖다 대면 잡음이 한 박자씩 맞는다. 이 돌로 만든 부품이 라디오에 들어 있나 보다.', { r: 8 }); b.light(32, 5, 130, '#ffd0f0'); b.light(7, 14, 90, '#e0985a'); b.light(31, 11, 100, '#8fd8ff'); b.prop('crystal_only', 30.6, 4.2); b.prop('crystal_s', 35, 4);
    b.robot('clod', 10, 13, { many: true }); b.robot('clod', 31, 11, { many: true, roll: true }); dress(b, 8);
  }, update: w => RW.headLamp(w) });

  // 펌프실: 밸브 셋은 위 난간(층 1)에, 물칸 셋은 아래에. 다 빼면 마을 우물로 올라가는 굴뚝이 드러난다
  M.define('tunnel_pump', { name: '펌프실', w: 36, h: 24, music: 'tunnel_rest', dark: .5, build(b, f) {
    const wet = f.pump_on ? [0, 0, 0] : RW.pumpRooms(f), X = [4, 13, 22]; b.fill('cave_top'); b.rect(3, 4, 29, 5, F); b.raise(3, 4, 29, 5, 1, { face: 'cave_ledge', t: 'cave_ledge' }); b.rect(3, 10, 29, 9, F); b.rect(32, 5, 4, 3, F); b.raise(32, 5, 4, 3, 1, { face: 'cave_ledge', t: 'cave_ledge' });
    X.forEach((x, i) => { if (wet[i]) b.rect(x, 11, 8, 7, 'flood_cave'); else { b.rect(x, 11, 8, 7, F); b.blob(x + 4, 14.6, 2.8, 1.8, 'cave_wet', .3); } }); for (const x of [12, 21]) { b.rect(x, 9, 1, 11, 'cave_top'); b.rect(x, 13, 1, 3, F); } b.rect(3, 10, 1, 9, 'cave_top'); b.rect(30, 10, 2, 9, 'cave_top');
    b.ladder(7, 9, 1); b.ladder(27, 9, 1); b.exit(35.2, 5, .8, 3, 'tunnel_mine', 'west'); b.spawn('east', 33.6, 6, 2);
    [['a', 8.5], ['b', 17.5], ['c', 24.5]].forEach(([k, x], i) => { b.ent('look', x, 6.4, { label: '밸브 돌리기', script: 'pump_turn', flag: 'pump_' + k, r: 4 }); b.prop(f['pump_' + k] || f.pump_on ? 'valve_on' : 'valve', x, 6.2, { solid: [-9, -8, 18, 10] }); note(b, x + 1.6, 4.8, ['첫째 밸브. 배관에 그림. 네모 하나, 네모 둘.', '둘째 밸브. 배관에 그림. 네모 둘, 네모 셋.', '셋째 밸브. 배관에 그림. 네모 셋만.'][i]); });
    b.prop(f.pump_on ? 'pump_on' : 'pump', 13, 5.6, { solid: [-46, -16, 92, 16] }); note(b, 13, 6, f.pump_on ? '펌프가 돈다. 돌 때마다 마을 쪽에서 두레박이 달그락거린다.' : '펌프다. 명판에 「물칸 셋이 모두 비면 저절로 돔. 급하다고 치지 말 것」. 친 자국이 많다.', { r: 24 });
    b.ent('chest', 16.5, 15.6, { id: 'pump', item: ['round_stone', 'rubber_belt'], bits: 20 }); note(b, 7, 15.6, '물에 잠겼던 벽. 아이 키만 한 데에 줄이 있고, 옆에 「여기까지 차면 나가기」.', { r: 10 }); if (f.pump_on) { b.prop('well', 26, 14.6); b.ent('look', 26, 15, { label: '우물로 올라가기', script: 'well_up', r: 12 }); b.light(26, 13.6, 150, '#dfefff'); }
    if (f.pump_on) b.spawn('well', 25.4, 16.4, 0); lamp(b, 20.6, 4.9); lamp(b, 4.4, 4.9); b.light(16, 14, 110, '#6fa8c8'); b.light(30, 6, 80, '#ffcf7a'); dress(b, 6);
  }, update: w => RW.headLamp(w) });

  // 거울 방: 천장 구멍의 햇빛을 거울 다섯으로 꺾어 수정까지 보낸다
  M.define('tunnel_light', { name: '빛 방', w: 30, h: 22, music: 'tunnel_rest', dark: .5, build(b, f) {
    b.fill('cave_top'); b.rect(3, 5, 23, 13, F); b.rect(0, 10, 4, 3, F); b.raise(18, 5, 8, 4, 1, { face: 'cave_ledge', t: 'cave_ledge' }); b.stairs(24, 9, 2, 1, 'cave_stairs'); b.rect(10, 5, 1, 3, 'cave_top'); b.rect(12, 12, 1, 3, 'cave_top'); b.rect(17, 14, 1, 4, 'cave_top');
    b.exit(0, 10, .8, 3, 'tunnel_rail', 'light'); b.spawn('west', 2.2, 11, 3); b.ent('light_src', 6.5, 5.5, { d: [0, 1] }); b.light(6.5, 5.4, 170, '#fff0c0');
    // 빛의 길: (6,5)↓(6,15)→(14,15)↑(14,10)→(21,10)… 마지막은 단 위의 수정
    for (const [x, y, t] of [[6, 15, 0], [14, 15, 1], [14, 10, 1], [21, 10, 0]]) b.ent('mirror', x + .5, y + .5, { turn: t }); b.ent('light_plate', 21.5, 6.5, { flag: 'light_open' }); b.ent('mirror', 9.5, 10.5, { turn: 1 });
    note(b, 4, 6, '천장 구멍에서 해가 한 줄기 떨어진다. 바닥에 닿은 자리만 풀이 났다.', { r: 8 }); note(b, 19.4, 16.6, '벽에 줄 그림. 선이 거울마다 한 번씩 꺾인다. 마지막 거울 옆에 「빛은 불러도 안 옴. 길을 놓아 줄 것」.', { r: 6 }); b.ent('chest', 24.6, 6.4, { id: 'light', item: 'cream_bread', bits: 12 }); b.prop('fern_cave', 7.6, 17.4, flat); b.prop('mat', 23, 16.6, flat); note(b, 23, 16.8, '거울 닦던 천. 이름이 수놓여 있다. 여섯 이름이 다 다른 실이다.', { r: 6 }); b.light(21, 15, 90, '#ffcf7a'); b.light(21.5, 6, f.light_open ? 170 : 70, '#cfe8ff'); b.blob(6.5, 13, 1.6, 2.4, 'cave_moss', .3); dress(b, 0);
  }, update: w => RW.headLamp(w) });

  M.define('tunnel_rest', { name: '멈춘 전동차', w: 38, h: 26, music: 'tunnel_rest', dark: .35, build(b, f) {
    cave(b, [18, 15, 13, 7]); b.blob(10, 19, 3, 2, 'cave_moss', .3); b.blob(25, 19, 2.6, 1.4, 'cave_wet', .3); b.rect(0, 14, 7, 3, F); b.rect(29, 14, 9, 3, F); b.rect(8, 6, 20, 4, 'cave_ledge'); b.raise(8, 6, 20, 4, 1, { face: 'cave_ledge', t: 'cave_ledge' }); b.rect(8, 10, 20, 2, F); b.stairs(10, 10, 2, 1, 'cave_stairs'); b.stairs(24, 10, 2, 1, 'cave_stairs'); b.rect(17, 3, 3, 3, 'cave_ledge'); b.raise(17, 3, 3, 3, 1, { face: 'cave_ledge' });
    for (let x = 1; x < 37; x++) { b.deco(x, 16, 'rail_h'); b.mark(x, 16); b.mark(x, 15); } b.spawn('west', 2, 15, 3); b.exit(0, 14, .8, 3, 'tunnel_rail', 'east'); b.exit(37.2, 14, .8, 3, 's1_prices', 'west'); b.spawn('east', 35, 15, 2); b.exit(17, 3, 3, .8, 'tunnel_vein', 'east'); b.spawn('north', 18, 4.6, 0);
    b.prop('train_car', 18, 14.6, { solid: [-80, -34, 160, 34] }); look(b, 18, 14.8, null, { r: 40, label: '쉬어 가기', script: 'tunnel_rest' }); b.prop('bench_sea', 13.6, 8); note(b, 13.6, 8.4, '승강장 의자. 등받이에 「바다행 첫차」. 표 파는 창에 종이꽃이 꽂혀 있다. 첫차를 기다리던 사람 것이다.', { r: 8 }); note(b, 22, 7.6, '시간표. 바다행 하나뿐이다. 떠나는 때 「완공되면」. 오는 때 「모두 타면」.', { r: 8 }); b.prop('sign', 22, 7.4); b.prop('crate', 26.6, 7.4); b.ent('chest', 26.8, 8.6, { id: 'platform', item: 'milk', bits: 9 });
    look(b, 13, 20.6, null, { script: 'stone_wall', r: 12, label: '벽의 홈' }); b.prop('rock_flat', 12, 20.6, flat); b.prop('rock_flat', 14, 20.6, flat); b.prop('campfire_off', 22, 20); note(b, 22, 20.4, '재가 따뜻하지는 않지만 새것이다. 콘스트럽의 커다란 발자국 옆에, 끌고 간 버팀목 자국.', { r: 8 }); look(b, 30.4, 13.6, 'look_crack', { r: 10 }); look(b, 34.6, 14.2, 'greedy_door', { r: 4, label: '안을 살핀다' });
    if (f.greedy_earth_done) { lamp(b, 29, 13); note(b, 29, 13.4, '벽에 새겼던 값들이 흙째로 떨어졌다. 하나만 남았다. 「빛: 아직 못 정함」.', { r: 8 }); } b.light(18, 13.6, 190, '#ffd79a'); b.light(18, 7, 120, '#cfe0ff'); b.light(34, 15, 90, '#e0985a'); b.light(13, 20, 80, '#ffcf7a'); dress(b, 10);
  }, update: w => RW.headLamp(w) });

  M.define('greedy_hall', { name: '흙의 방', w: 26, h: 19, music: 'greedy_earth', dark: .22, noSave: true, onEnter: 'greedy_enter', onRetry: 'greedy_retry', start: w => RW.greedyHallStart(w), build(b, f) {
    b.fill('cave_top'); b.blob(13, 10, 10.5, 6.6, F, .06); b.rect(0, 9, 4, 3, F); b.rect(22, 9, 4, 3, F); b.prop('rubble_pile', 10.2, 6, { solid: null }); b.prop('rubble_pile', 15.8, 6, { solid: null }); b.spawn('west', 2.4, 10, 3); b.exit(0, 9, .8, 3, 's1_prices', 'east', { vis: 'greedy_earth_done' }); b.exit(25.2, 9, .8, 3, 'sea_exit', 'west'); b.spawn('east', 23, 10, 2);
    if (!f.greedy_earth_done) { b.robot('greedy_earth', 13, 6.6); b.ent('barrier', 24.4, 12, { gw: 32, gh: 96, art: 'rubble_pile' }); b.ent('barrier', .5, 12, { gw: 28, gh: 96, art: 'rubble_pile' }); } else { b.prop('greedy_heap', 13, 7.6, flat); note(b, 13, 8, '흙더미다. 반쯤 묻힌 값표가 있다. 「소년 1. 친구 1. — 견적 중」. 셈은 거기서 멎었다.', { r: 24 }); b.prop('greedy_arm_debris', 18, 13, flat); }
    if (f.repaired_construp) for (const [x, y] of [[7, 10.4], [19, 10.4]]) b.prop('pillar', x, y); b.caveFaces(); b.light(13, 7, 200, '#ffb060'); b.light(5, 9, 100, '#ffcf7a'); b.light(21, 9, 100, '#ffcf7a');
  } });

  // 바다: 벼랑 두 단을 돌아 내려간다. 난간 끝에서 처음 수평선이 보인다
  M.define('sea_exit', { name: '바다가 보이는 출구', w: 44, h: 32, music: 'sea', build(b) {
    b.fill('sea'); b.rect(0, 0, 44, 4, 'thicket'); b.rect(0, 4, 44, 1, 'cliff_face'); b.rect(0, 5, 44, 1, 'cliff_base'); b.rect(0, 6, 44, 6, 'grass'); b.rect(0, 14, 44, 4, 'grass'); b.blob(20, 21, 21, 3.4, 'sand', .1); b.rect(0, 19, 38, 2, 'sand'); b.raise(0, 6, 44, 6, 3, { face: 'cliff' }); b.raise(0, 12, 44, 6, 1, { face: 'cliff' }); b.rect(0, 14, 44, 4, 'grass');
    b.stairs(8, 12, 2, 2); b.stairs(34, 12, 2, 2); b.stairs(20, 18, 3, 1); b.rect(29, 19, 4, 10, 'stairs', true); b.rect(2, 5, 2, 1, 'path'); b.road([[2, 7], [9, 9], [9, 11]], 1.8, 'path', { only: ['grass'] }); b.road([[9, 9], [24, 9], [35, 10]], 1.8, 'path', { only: ['grass'] }); b.road([[8, 15], [21, 16], [35, 15]], 1.6, 'path', { only: ['grass'] });
    b.prop('tunnel_gate', 3, 6); b.spawn('west', 2.5, 7.4, 0); b.exit(2.2, 5.4, 1.6, .8, 'greedy_hall', 'east'); b.exit(29, 28, 4, .9, null, null, { script: 'section_end' });
    look(b, 17, 8.6, 'look_seabench', { r: 6 }); b.prop('log', 17, 8.4); b.prop('telescope', 26, 10.8); look(b, 26, 11.2, 'look_telescope', { r: 4 }); for (let x = 12; x < 33; x++) if (x !== 25 && x !== 26) b.prop('fence_h', x + .5, 11.8, flat); look(b, 31, 20.2, 'look_seastairs', { r: 4 }); b.prop('blossom', 11, 7.8); b.prop('lantern', 28.4, 20); b.prop('lantern', 33.4, 20);
    b.ent('chest', 41, 8, { id: 'sea', item: 'cream_bread', bits: 12 }); note(b, 41.4, 16, '벼랑에 층마다 색이 다르다. 맨 위 손가락 한 마디가 사람이 살던 때다. 그 위에 흙이 벌써 덮였다.', { r: 8 }); b.prop('log', 7, 22.4); note(b, 7, 22.8, '떠밀려 온 널빤지. 페인트 글자가 남았다. 「…이니호」. 바다가 앞을 먹었다.', { r: 8 }); b.prop('rock_l', 14, 22); b.prop('rock_moss', 24, 16.8); b.ent('chest', 3, 16, { id: 'cove', item: 'milk', bits: 7 });
    b.trigger('sea', 11, 7, 22, 5, 'ending_sea'); b.finish(); b.scatter(['daisies', 'lupine', 'foxglove'], 24, { on: ['grass'], gap: 1.6 }); b.tufts('tallgrass', .3, ['grass']); b.plant(['tree_a', 'tree_b', 'tree_pine_c']);
  } });
})(globalThis);
