// 5섹션 맵 2: 자료실, 우주연구소, 흰 방, 발사장, 감옥
(function (g) {
  'use strict';
  const RW = g.RW, M = RW.Maps, H = RW.S5Map, say = H.say;

  M.define('s5_archive', { name: '자료실', w: 24, h: 16, music: 'space_lab', dark: .12, onEnter: 's5_archive_enter', build(b) {
    b.fill('lab_wall'); H.room(b, 1, 2, 22, 13, 'lab_carpet'); b.rect(3, 0, 2, 2, 'lab_carpet', true); b.rect(22, 11, 2, 2, 'lab_carpet', true);
    // 책장이 만드는 통로. 가운데 탑승 기록대는 꼭 지난다
    for (const x of [7, 14]) b.rect(x, 2, 1, x === 7 ? 9 : 5, 'lab_wall'); b.rect(14, 10, 1, 5, 'lab_wall'); b.rect(16, 6, 7, 1, 'lab_wall'); b.rect(19, 6, 2, 1, 'lab_carpet');
    H.faces(b); b.spawn('west', 3.6, 2.6, 0); b.spawn('east', 20.8, 11.4, 2); b.exit(3, 0, 2, .8, 's5_gravity', 'archive'); b.exit(23.1, 11, .9, 2, 's5_gravity', 'archive2');
    b.ent('s5_list', 10.8, 6.6, { name: 's5_list' }); b.trigger('list', 8, 5, 6, 8, 's5_archive_list'); b.ent('look', 10.8, 6.8, { r: 12, when: 'ev_s5_archive_list', label: '한 줄 더 보기', script: 's5_archive_more' });
    b.prop('ai_device', 3, 13.4); b.ent('look', 3, 13.8, { r: 10, label: '오래된 컴퓨터', script: 's5_pc' });
    say(b, 5.4, 4.6, '상자 옆면의 이름표. "가장 오래된 것. 2018년 1월 29일. 첫 장." 상자는 비어 있고 컴퓨터 쪽으로 화살표가 그려져 있다.', { r: 6 }); b.prop('lab_shelf', 5.6, 4.4);
    for (const [x, y] of [[2.2, 7], [2.2, 9.4], [9, 13.4], [12.6, 13.6], [16.4, 13.8], [18.6, 13.8]]) b.prop('lab_box', x, y); b.prop('lab_shelf', 9.6, 3.2); b.prop('lab_shelf', 12.2, 3.2);
    say(b, 12.2, 3.6, '점심 기록. 2061년부터 하루도 빠짐없이 적혀 있다. 나로는 점심을 먹지 않는다. 남들이 무엇을 먹었는지 적어 두었다.', { r: 4 }); say(b, 18.6, 14, '상자마다 "버리지 말 것. 나로". 하나에는 "버려도 됨. 나로". 그 상자가 제일 닳았다.', { r: 4 });
    // 닫히는 선반: 발판에서 내려오면 곧 닫힌다
    b.ent('s5_foot', 16.6, 12.4); b.ent('s5_shutter', 20, 6.9, { gw: 64 }); b.ent('chest', 20, 3.8, { id: 's5_heart3', item: 'heart_screw' }); b.ent('look', 17.8, 7.6, { r: 6, text: '윗선반의 문. 바닥 발판을 밟는 동안만 열리고, 내려오면 한 숨 뒤에 닫힌다. 걸어서는 늦는다.' });
    b.light(11, 7, 130, '#ffe2a8'); b.light(3, 12.6, 90, '#9fd8ff'); b.light(20, 11, 110, '#ffe2a8'); b.light(4, 4, 110, '#ffe2a8');
  } });

  M.define('s5_lab', { name: '우주연구소', w: 32, h: 24, music: 'space_lab', dark: .1, onEnter: 's5_lab_enter', build(b, f) {
    b.fill('lab_wall'); H.room(b, 2, 4, 28, 17); b.rect(0, 11, 2, 3, 'lab_floor_b', true); b.rect(30, 11, 2, 3, 'pad_floor', true); b.rect(14, 21, 3, 3, 'lab_floor_b', true); b.blob(16, 12, 6, 4, 'lab_carpet', .05, true); b.rect(5, 2, 2, 2, 'white_floor', true); H.faces(b);
    b.spawn('west', 3, 12, 3); b.spawn('lift', 15, 20, 1); b.spawn('white', 6, 5.4, 0); b.spawn('launch', 28, 12, 2);
    b.exit(0, 11, .9, 3, 's5_gravity', 'lab'); b.exit(14, 23.1, 3, .9, 's5_gate', 'lift'); b.exit(5, 2, 2, .8, 's5_white', 'start', { if: 's5_white_open', deny: 's5_white_deny' }); b.exit(31.1, 11, .9, 3, null, null, { if: 's5_ready', deny: 's5_launch_deny', script: 's5_to_launch' });
    b.ent('s5_screens', 16, 4.1, { name: 's5_screens' }); b.ent('look', 16, 4.6, { r: 60, label: '화면 벽', script: 's5_screens_look' });
    b.prop('lab_scope', 25, 8.6); say(b, 25, 9.2, '망원경. 눈 대는 자리에 분홍 필름을 끼웠다 뺀 자국이 있다. 받침대에 정(正) 자가 마흔 개.', { r: 14 }); b.prop('lab_desk', 8.6, 9.4); say(b, 8.6, 10, '책상. 연필이 길이 순서로 놓여 있다. 가장 짧은 것 하나만 거꾸로다.', { r: 12 }); b.prop('lab_shelf', 27.6, 5.4); b.prop('lab_plant', 3.4, 5.2); b.prop('lab_plant', 28.4, 19.6); b.prop('lab_box', 4, 19.4); b.prop('lab_box', 5.2, 19.6);
    say(b, 4.6, 19.8, '짐 상자. "로봇이 처음 만든 노래 악보. 네 마디. 끝을 못 냄."', { r: 6 }); if (!f.naro_down) b.ent('npc', 16, 11, { sprite: 'naro', name: 'naro', float: true, talk: 's5_naro_talk' });
    for (const [x, y, c] of [[16, 10, '#d9ccff'], [6, 5, '#ffffff'], [25, 8, '#ffb6d8'], [28, 12, '#cfe4ff'], [4, 12, '#cfe4ff'], [15, 19, '#cfe4ff']]) b.light(x, y, 150, c);
  } });

  M.define('s5_white', { name: '흰 방', w: 24, h: 16, music: null, noAcid: true, noSave: true, start: w => RW.S5.whiteStart(w), onEnter: 's5_white_enter', build(b) { b.fill('white_floor'); b.border('void', 1); b.spawn('start', 3, 12, 3); } });

  // 불살의 발사장: 로켓과 일 다섯
  M.define('s5_launch', { name: '발사장', w: 56, h: 40, music: 'space_lab', onEnter: 's5_launch_enter', start: w => RW.S5.launchStart(w), build(b) {
    b.fill('pad_sky'); b.blob(28, 21, 25, 16, 'pad_floor', .06, true); b.rect(0, 20, 6, 3, 'pad_floor', true);
    for (let a = 0; a < 6.28; a += .05) b.set(28 + Math.cos(a) * 9, 17 + Math.sin(a) * 6, 'pad_line'); b.road([[4, 21], [16, 21], [22, 24], [28, 24]], 2, 'lab_floor_b'); b.road([[28, 24], [28, 33]], 2, 'lab_floor_b'); b.rect(25, 12, 6, 6, 'pad_floor'); H.faces(b, 'pad_sky');
    b.spawn('west', 2.4, 21, 3); b.spawn('pad', 27.5, 24, 1); b.exit(0, 20, .8, 3, 's5_lab', 'launch', { if: '!s5_farewell_on' }); b.ent('s5_rocket', 28, 17.6, { name: 's5_rocket' });
    const J = [['log', 12.4, 13.4, '연료관'], ['jener', 21.4, 12.6, '받침대'], ['flyin', 41.4, 9.6, '풍향대'], ['skilder', 45.6, 22.4, '연결 톱니'], ['mischet', 34.6, 31.6, '관제 화면']]; J.forEach(([id, x, y, label], n) => b.ent('s5_job', x, y, { name: 's5_job_' + id, who: id, n, label }));
    for (const [x, y] of [[10, 12], [14.6, 12], [9, 27], [47.4, 21], [44, 12]]) b.prop('launch_tank', x, y); b.prop('lab_desk', 37.6, 31.2); for (const [x, y] of [[9, 16], [20, 30], [36, 9], [48, 26], [28, 30]]) b.prop('lab_lamp', x, y);
    say(b, 9, 27.6, '연료통에 분필 글씨. "가득. 두 번 확인함. 세 번 확인함. 나로."', { r: 8 }); say(b, 20, 34, '울타리 너머로 숲이 보인다. 아주 멀고, 손톱만 하다.', { r: 14 }); b.ent('chest', 40.4, 33, { id: 's5_pad', item: ['pizza_ration', 'salad_ration'], bits: 60 });
  } });

  // 감옥: 네 걸음에 네 걸음인 방, 복도, 빈 칸들. 7섹션의 재대면도 이 자리를 쓴다
  M.define('s5_prison', { name: '감옥', w: 40, h: 28, music: 'prison', dark: .34, noAcid: true, noSave: true, start: w => RW.S5.prisonStart && RW.S5.prisonStart(w), build(b) {
    b.fill('prison_wall'); b.rect(2, 12, 36, 4, 'prison_floor', true); for (let i = 0; i < 6; i++) { b.rect(3 + i * 6, 5, 4, 5, 'prison_floor', true); b.rect(3 + i * 6, 18, 4, 5, 'prison_floor', true); b.rect(4 + i * 6, 10, 2, 2, 'prison_floor', true); b.rect(4 + i * 6, 16, 2, 2, 'prison_floor', true); }
    H.faces(b, 'prison_wall', 'prison_face'); b.spawn('cell', 16.5, 7.6, 0); b.spawn('hall', 4, 13.6, 3); for (let i = 0; i < 6; i++) for (const y of [11.4, 17.4]) b.ent('gate', 5 + i * 6, y, { gw: 64, gh: 16, name: `cell_${i}_${y < 12 ? 'n' : 's'}`, openIf: 's5_cells_open', art: 'cell_bars' });
    b.light(17, 7, 100, '#ffd9a0'); b.light(23, 14, 90, '#ffd9a0'); b.light(11, 14, 90, '#ffd9a0');
  } });
})(globalThis);
