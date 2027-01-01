// 1섹션 맵(실내와 숲의 폐허 안): 오두막, 학교, 물레방앗간. 숲 maps_s1a, 마을 s1b·s1e, 터널 s1c·s1d
(function (g) {
  'use strict';
  const RW = g.RW, M = RW.Maps, TI = RW.TILES && RW.TILES.index, K = RW.TileKinds;
  // 새 그림이 오기 전의 별명: 이름이 이미 있으면 건드리지 않는다. kind = 통행값
  const tile = RW.aliasTile = (name, kind, ...from) => { K[name] = kind; if (!TI || TI[name]) return; const c = from.find(n => TI[n]); if (!c) return; TI[name] = TI[c]; for (const k of ['sheetOf', 'edged', 'anim', 'spill']) if (RW.TILES[k] && RW.TILES[k][c] !== undefined) RW.TILES[k][name] = RW.TILES[k][c]; };
  const prop = RW.aliasProp = (name, ...from) => { if (RW.PROPS[name]) return; const c = from.find(n => RW.PROPS[n]); if (c) RW.PROPS[name] = RW.PROPS[c]; };
  for (const s of ['', '_face', '_base', '_one']) tile('cabin_wall' + s, 1, 'home' + (s || '_wall'), 'wood_wall');
  tile('cabin_floor', 0, 'home_floor', 'wood_floor'); tile('rug', 0, 'carpet', 'path_b'); tile('ladder', 0, 'g5_ladder', 'wood_stairs'); tile('cliff_vine', 0, 'wood_stairs'); tile('stairs_h', 0, 'stairs'); tile('wood_stairs', 0, 'stairs');
  for (const s of ['_face', '_base', '_one']) { tile('stone' + s, 1, 'cliff' + s); tile('step' + s, 1, 'wood_wall'); tile('cave_ledge' + s, 1, 'cave' + s); }
  tile('cave_ledge', 0, 'cave_floor_b', 'cave_floor'); tile('deck_wood_h', 0, 'bridge_h'); tile('deck_wood_v', 0, 'bridge_v'); tile('deck_rail_h', 0, 'bridge_h'); tile('deck_rail_v', 0, 'bridge_v'); tile('deck_root_h', 0, 'bridge_h'); tile('canal', 2, 'water'); tile('ditch', 0, 'dirt_rough', 'soil'); tile('flood_cave', 2, 'water');
  for (const t of ['_face', '_base', '_one', '']) tile('gh_wall' + t, 1, 'wood_wall'); for (const t of ['wet', 'brick', 'grate']) tile('gh_' + t, 0, 'glass_floor'); tile('cave_wet', 0, 'cave_floor_b'); tile('cave_moss', 0, 'cave_floor'); tile('plaza', 0, 'stone_floor'); tile('plaza_worn', 0, 'stone_floor'); tile('stage_plaza', 0, 'stone_floor'); tile('rail_old_h', 0, 'rail_h'); tile('forest_moss', 0, 'forest'); tile('forest_roots', 0, 'forest'); tile('grass_b', 0, 'grass'); tile('grass_c', 0, 'grass'); prop('bread_basket', 'item_basket');
  const P = { cab_bed: 'bed', cab_rug: 'mat', cab_light: 'mat', cab_robe: 'robe', cab_dining: 'workbench', cab_stool: 'stump', cab_dock: 'mat', cab_gears: 'wall_writing', cab_can: 'barrel', cab_pot: 'pot', cab_crates: 'crate', cab_mat: 'mat', cab_table: 'table_pink workbench', cab_cups: 'cups', cab_cup4: 'item_fourth_cup', cab_radio: 'radio_old barrel', cab_radio_on: 'radio_old_on barrel', cab_toolbox: 'toolbox', cab_toolbox_open: 'toolbox', cab_window: 'window_shut sign', cab_stove: 'stove barrel', cab_shelf: 'lab_shelf crate', cab_plan: 'map_wall wall_writing', cab_calendar: 'wall_writing', cab_height: 'door_measure', cab_wristtag: 'wall_writing', cab_chair: 'museum_chair stump', cab_bench: 'workbench', cab_drawer: 'drawer_scarf', cab_coat: 'robe', cab_coat_empty: 'wall_writing', cab_boots: 'crate_s', cab_lamp: 'lantern', cab_firewood: 'woodpile', rope_coil: 'crate_s', campfire_off: 'rock_v1', signpost_old: 'sign', telescope: 'pipe',
    ruin_house_a: 'house_small', ruin_house_b: 'house_small', ruin_school: 'house_trio', school_bell: 'letter_a lantern', school_desk: 'crate_s', blackboard: 'map_wall wall_writing', ruin_mill: 'windmill', ruin_mill_on: 'water_wheel windmill', ruin_wall_h: 'ruin_block', ruin_wall_v: 'ruin_pillar', ruin_chimney: 'ruin_pillar', rail_stop: 'fence_h', swing: 'fence_h', swing_fixed: 'fence_h', mailbox: 'sign', grave: 'cairn_saw', well_old: 'well', signal_post: 'lantern', signal_post_on: 'lantern', waterfall: 'pipe',
    house_hill_a: 'house_small', house_hill_b: 'house_medica', workshop_ext: 'house_medica', barn_ext: 'house_small', water_gate: 'gate_iron', water_gate_open: 'gate_iron', laundry_line: 'laundry fence_h', mail_post: 'sign', charge_post: 'lantern', lantern_on: 'lantern', garden_bed: 'cabbage',
    lift_cage: 'crate', switch_track: 'lever', switch_track_on: 'lever_on', mirror_stand: 'lens_post crystal_s', mirror_stand_b: 'lens_post crystal_s', light_plate: 'crystal_only', light_plate_on: 'crystal', pump: 'machine', pump_on: 'machine', trestle: 'mine_support', rockfall: 'rubble_pile', floor_plate: 'mat' };
  for (const [k, v] of Object.entries(P)) prop(k, ...v.split(' '));
  const look = RW.mapLook = (b, x, y, scene, o) => b.ent('look', x, y, Object.assign({ scene }, o));
  RW.mapNote = (b, x, y, text, o) => b.ent('look', x, y, Object.assign({ text }, o)); const note = RW.mapNote;
  // 네모난 방: 벽 앞면 두 줄, 바닥. (x,y,w,h)는 바닥
  RW.mapRoom = (b, x, y, w, h, wall = 'cabin_wall', floor = 'cabin_floor') => { b.fill('void'); b.rect(x - 1, y - 3, w + 2, h + 4, wall); b.rect(x, y - 2, w, 1, wall + '_face'); b.rect(x, y - 1, w, 1, wall + '_base'); b.rect(x, y, w, h, floor); };
  const flat = { solid: null };

  const storyProps = [
    ['stove', [0, 0, 47, 77], [23, 75]],
    ['window', [54, 0, 63, 58], [31, 57]],
    ['bed', [124, 0, 74, 112], [37, 110]],
    ['chair', [0, 117, 49, 59], [24, 57]],
    ['plan', [56, 117, 52, 50], [26, 48]],
    ['shelf', [115, 117, 63, 52], [31, 50]],
    ['firewood', [0, 184, 50, 28], [25, 27]],
    ['boots', [57, 184, 48, 28], [24, 27]],
    ['door', [115, 184, 60, 78], [30, 76]],
  ];
  for (const [name, rect, anchor] of storyProps) {
    RW.PROPS['cabin_story_' + name] = { src: 'assets/ext/cabin_story_props.png', rect, anchor, solid: null };
  }
  RW.PROPS.playground_shoes = { src: 'assets/ext/cabin_story_props.png', rect: [83, 192, 22, 20], anchor: [11, 19], solid: null };
  M.define('cabin', { name: '산속 오두막', w: 20, h: 15, music: 'cabin', indoor: true, onEnter: 'cabin_enter', build(b, f) {
    const gear = f.got_gear, home = f.acid_repaired, on = (n, x, y) => b.prop(n, x, y, flat); RW.mapRoom(b, 2, 4, 16, 9);
    // 잠자리: 한 단 높은 마루. 아버지의 의자와 아론의 침대가 나란하다
    b.raise(2, 4, 6, 3, 1, { face: 'step' }); b.stairs(5, 7, 2, 1, 'wood_stairs'); on('cab_rug', 6, 6.6);
    b.prop('cabin_story_bed', 3.4, 6.95, { solid: [-38, -80, 78, 80] }); look(b, 4.5, 6.2, 'look_bed', { r: 14 }); on('cabin_story_window', 6.1, 3.85); on('cab_light', 5.2, 5); look(b, 6.1, 4, 'look_window', { r: 8 });
    b.prop('cabin_story_chair', 7.4, 5.1, { solid: [-10, -10, 20, 10] }); note(b, 7.4, 5.4, '아버지의 의자다. 담요가 반듯하게 접혀 있다. 앉은 적은 없다. 닦은 적은 많다.', { r: 2 });
    // 난로와 장작, 벽의 공책
    b.prop('cabin_story_firewood', 8.7, 4.5, { solid: [-14, -8, 28, 8] }); note(b, 8.7, 4.6, '장작 여섯 개. 하루에 하나씩 쪼갰다. 마지막 것은 결이 비뚤다.'); b.prop('cabin_story_stove', 9.9, 4.6, { solid: [-14, -14, 28, 14] }); look(b, 9.9, 4.8, 'look_stove');
    on('cabin_story_plan', 11.5, 3.2); look(b, 11.5, 4, 'look_plan', { r: 4 });
    // 작업대: 공구상자와 두루마기는 챙기면 사라진다
    b.prop('cab_bench', 14.6, 4.9, { solid: [-60, -18, 122, 18] }); if (!gear) { on('cab_toolbox', 14, 4.94); on('cab_robe', 15.6, 4.94); } else { note(b, 16.2, 5, '두루마기가 놓여 있던 자리. 그 밑 나무만 색이 옅다. 어른 어깨 모양이다.'); }
    look(b, 14.2, 5, null, { r: 22, when: '!got_gear', label: '챙기기', script: 'gear' }); look(b, 14, 5, 'look_wristtag', { r: 12, when: 'got_gear' });
    b.prop('cabin_story_shelf', 17.2, 7.3, { solid: [-26, -14, 52, 14] }); look(b, 17, 7.6, 'look_shelf', { r: 6 }); on('cab_gears', 13.2, 3.2); on('cab_wristtag', 16.8, 3.2);
    // 가운데: 컵 넷과 라디오
    b.prop('cab_dining', 9.9, 8.7, { solid: [-30, -20, 60, 20] }); on('cab_cups', 9.6, 8.74); look(b, 9.8, 8.8, null, { r: 14, script: 'look_cups' }); if (!gear) on('cab_cup4', 10.8, 8.74);
    b.prop('cab_table', 3.2, 9.4, { solid: [-24, -16, 48, 16] }); on(f.radio_turn ? 'cab_radio_on' : 'cab_radio', 3.2, 9.44); look(b, 3.4, 9.6, null, { script: 'look_radio', r: 8 }); b.prop('cab_stool', 11.6, 9.4); note(b, 11.6, 9.7, '아론의 자리. 걸상 다리를 세 번 깎았다. 키가 크는 게 귀찮았다.');
    b.prop('cab_drawer', 7.6, 9, { solid: [-14, -12, 28, 12] }); look(b, 7.6, 9.2, null, { script: 'look_drawer' }); on('cab_lamp', 12.4, 3.2); b.light(12.4, 4.4, 150, '#ffcf7a'); b.light(6, 5, 130, '#dff3c8');
    // 어시드의 자리: 충전판과 담요
    on('cab_dock', 14.5, 9.9); if (!home) b.ent('acid_seat', 14.5, 9.6, { id: 'acid_seat' }); else { b.ent('cabin_blanket', 14.95, 9.68); note(b, 14.5, 9.6, '담요가 남았다. 앉아 있던 모양 그대로 둥글다.'); }
    // 문가와 구석
    on('cab_calendar', 8.2, 3.2); look(b, 8, 4.2, 'look_calendar', { r: 0 }); b.prop('cab_height', 11.7, 12.9, { solid: [-8, -8, 16, 8] }); look(b, 11.7, 12.4, 'look_height', { r: 6 }); b.prop('cabin_story_boots', 7.7, 12.7, { solid: [-10, -8, 20, 8] }); note(b, 7.7, 12.4, '장화 두 켤레. 큰 것에는 네 해째 마른 흙이 있다. 털지 않았다.');
    b.prop('cab_can', 2.7, 12.6); note(b, 2.8, 12.4, '물통. 「끓였음」이라고 아론이 써 붙였다. 읽을 사람은 아론뿐이다.'); b.prop('cab_pot', 4.2, 12.7); b.prop('cab_crates', 16.9, 12.7, { solid: [-28, -16, 56, 16] }); note(b, 16.6, 12.4, '부품 상자. 아버지 글씨로 세 칸. 「쓸 것」 「언젠가 쓸 것」 「못 버리는 것」. 마지막 칸이 제일 크다.', { r: 10 });
    if (f.found_board) note(b, 5.6, 10.8, '널이 다시 덮여 있다. 밟으면 여전히 운다.'); else look(b, 5.6, 10.8, null, { script: 'loose_board', label: '우는 마룻널' }); on('cab_mat', 10, 12.4);
    b.rect(9, 13, 2, 2, 'cabin_floor'); on('cabin_story_door', 10, 14.2); b.exit(9, 13.9, 2, 1, 'forest', 'cabin', { if: 'got_gear&acid_decided', deny: 'cabin_deny' }); b.spawn('start', 5.7, 5.6, 0); b.spawn('door', 9.5, 11.6, 1);
  } });

  // 숲의 학교 안. 종을 치는 줄이 있다
  M.define('school', { name: '숲의 학교', w: 22, h: 15, indoor: true, music: 'forest', dark: .16, build(b, f) {
    RW.mapRoom(b, 2, 4, 18, 9); b.raise(2, 4, 18, 2, 1, { face: 'step' }); b.stairs(9, 6, 2, 1, 'wood_stairs');
    b.prop('blackboard', 9.6, 3.5, flat); note(b, 9.6, 4.2, '칠판. 「집에 가는 종은 네 번. 소풍 가는 날은 일곱 번!」 느낌표만 다른 아이 글씨다.', { r: 14 });
    b.prop('school_bell', 17.5, 4.8, { solid: [-8, -8, 16, 8] }); b.ent('school_rope', 17.5, 5, { name: 'rope' }); b.prop('cab_calendar', 13.4, 3.2, flat); note(b, 13.4, 4.2, '출석표. 이름 열아홉. 마지막 주에는 셋만 동그라미가 있다. 선생님 칸에는 끝까지 있다.', { r: 4 });
    [[4, 8.4], [7, 8.4], [13, 8.4], [16, 8.4], [4, 11], [7, 11], [13, 11], [16, 11.2]].forEach(([x, y], i) => { b.prop('school_desk', x, y, { solid: [-12, -12, 24, 12] }); note(b, x, y + .2, ['책상 서랍에 도토리 열한 개. 그중 하나에 얼굴이 있다.', '「로봇 선생님 바보」. 밑에 반듯한 글씨. 「선생님은 바보가 아닙니다. 하지만 재미있었습니다.」', '빈 책상. 의자만 창 쪽으로 돌려져 있다.', '빼뚤빼뚤한 글씨. 「내일 또 봐」.', '책상 밑에 껌이 넷. 돌처럼 굳었다. 떼지 않기로 했다.', '연필 한 자루. 끝에 이빨 자국. 아론도 여기를 문다.', '지도다. 집마다 불이 켜진 그림. 아론은 세어 보았다. 서른한 집.', '이 자리만 키가 아주 낮다. 아기용 의자가 묶여 있다. 아직 올 사람이 있었던 것 같다.'][i], { r: 2 }); });
    if (!f.chest_school) b.prop('fern_cave', 3, 5.6, flat); b.ent('chest', 3.2, 5, { id: 'school', item: 'round_stone', bits: 8 }); b.ent('robot', 11, 9.6, { id: 'clod', many: true }); b.rect(9, 8, 2, 5, 'rubble'); b.light(9.8, 9, 170, '#e6f4d0'); b.light(17, 5, 90, '#ffcf7a');
    b.rect(9, 13, 2, 2, 'cabin_floor'); b.exit(9, 13.9, 2, 1, 'forest', 'school'); b.spawn('door', 9.5, 12, 1);
  } });

  // 물레방앗간 안. 바퀴가 돌면 이 층의 톱니가 사다리를 내린다
  M.define('mill', { name: '물레방앗간', w: 18, h: 16, indoor: true, music: 'forest', dark: .22, build(b, f) {
    const on = f.mill_sluice && f.cut_milljam; RW.mapRoom(b, 2, 4, 14, 10); b.raise(2, 4, 14, 3, 2, { face: 'step' }); b.ladder(4, 7, 2);
    b.prop(on ? 'gear_big' : 'ruin_wall_h', 12.6, 11, { solid: [-30, -20, 60, 20] }); note(b, 12.4, 11.4, on ? '톱니가 돈다. 이빨 하나가 비어서 바퀴마다 한 번씩 절뚝인다.' : '큰 톱니가 서 있다. 이빨 사이에 밀이 몇 알 끼었다. 심으면 날까.', { r: 16 });
    b.ent('chest', 13.6, 5.4, { id: 'mill', item: ['bent_plate', 'bio_candy'], bits: 12 }); note(b, 8.5, 4.6, '밀 자루에 이름이 있다. 넷째 줄 셋째 집. 여섯째 줄 끝 집. 아무도 찾아가지 않았다.', { r: 6 }); b.prop('barrel', 7.4, 4.7); b.prop('crate', 9.6, 4.7);
    b.prop('barrel', 3, 12.8); b.prop('crate', 14.8, 13.2); b.prop('rock_flat', 8.6, 10.4); note(b, 8.6, 10.7, '맷돌이다. 손을 넣는 홈이 두 개. 하나는 닳았고 하나는 새것 같다. 둘이 돌리다가 혼자 돌린 것이다.'); b.prop('cab_shelf', 5.8, 4.7, { solid: [-13, -10, 26, 10] }); b.prop('cab_firewood', 15, 9.8); b.prop('crate_s', 11, 4.7); b.prop('barrel', 5, 12.9); b.prop('cab_stool', 6.4, 11.4, flat); b.blob(12, 12, 2.4, 1.2, 'rubble', .3); note(b, 3.2, 10, '벽에 새긴 줄. 「물이 많은 해」 「적은 해」 「없는 해」. 맨 위 줄에는 아무 말도 없다.'); b.light(8, 9, 150, '#ffe0a0'); b.light(13, 5, 100, '#cfe8ff');
    b.rect(8, 14, 2, 2, 'cabin_floor'); b.exit(8, 14.9, 2, 1, 'forest', 'mill'); b.spawn('door', 8.5, 13, 1);
  } });
})(globalThis);
