// 5섹션 맵 1: 출입 복도와 로비, 중력 시험동. 나머지는 maps_s5b.js(자료실·연구소·흰 방·발사장·감옥), maps_s5c.js(거인·별의 방·엔딩)
(function (g) {
  'use strict';
  const RW = g.RW, M = RW.Maps, look = RW.mapLook;
  const say = (b, x, y, text, o) => b.ent('look', x, y, Object.assign({ text }, o));
  const H = RW.S5Map = {
    say,
    faces(b, top = 'lab_wall', face = 'lab_face') { for (let y = 0; y < b.h - 1; y++) for (let x = 0; x < b.w; x++) if (b.get(x, y) === top && b.solid[(y + 1) * b.w + x] !== 1) b.set(x, y, face); },
    room(b, x, y, w, h, t = 'lab_floor') { b.rect(x, y, w, h, t, true); },
  };

  M.define('s5_gate', { name: '우주개발소', w: 48, h: 30, music: 'space_lab', onEnter: 's5_gate_enter', start: w => RW.S5.gateStart(w), build(b, f) {
    b.fill('lab_wall'); const cold = f.hostile;
    // 서쪽 출입 복도 → 로비 → 동쪽 시험동. 남쪽은 정류장, 북쪽은 직원 휴게실
    H.room(b, 0, 13, 15, 4); H.room(b, 15, 6, 18, 17); H.room(b, 33, 12, 15, 4); H.room(b, 20, 23, 8, 6, 'pad_floor'); H.room(b, 3, 3, 9, 7, 'lab_carpet'); H.room(b, 6, 10, 2, 3); H.room(b, 37, 3, 8, 6); H.room(b, 33, 5, 4, 3); H.room(b, 36, 19, 9, 7, 'lab_floor_b'); H.room(b, 39, 16, 2, 3);
    b.rect(20, 10, 8, 8, 'lab_floor_b', true); b.rect(15, 14, 5, 2, 'lab_floor_b', true); H.faces(b);
    b.spawn('west', 2, 14.4, 3); b.spawn('front', 18, 15, 3); b.spawn('taxi', 23.5, 26, 1); b.spawn('test', 44.6, 13.5, 2); b.spawn('lift', 40.5, 7, 0);
    b.exit(46.8, 12, 1.2, 4, 's5_gravity', 'gate');
    b.exit(40, 3, 2, .8, 's5_lab', 'lift', { if: 's5_short', deny: 's5_lift_deny' }); b.prop('lab_gate', 41, 4);
    // 벽 지도: 걸어온 길
    b.ent('s5_wallmap', 24, 6.1, { name: 's5_wallmap', r: 60 });
    b.ent('look', 25.8, 28, { r: 14, label: '정류장', script: 's5_taxi', art: 'x' }); b.prop('lab_bench', 21.6, 27.6); b.prop('sign', 27.2, 27.4); b.prop('lab_lamp', 20.5, 24.2); b.prop('lab_lamp', 27.6, 24.2);
    for (const [x, y] of [[16, 8], [32, 8], [16, 21.6], [32, 21.6]]) b.prop('lab_plant', x, y);
    b.prop('lab_desk', 24, 13.4); say(b, 24, 13.9, cold ? '안내대. 의자가 따뜻하다. 방금까지 누가 앉아 있었다.' : '안내대. 방명록의 마지막 이름은 2061년 것이다. 그 아래 새 줄이 자로 그어져 있다.', { r: 14 });
    if (!cold) { b.ent('npc', 28.6, 18.6, { sprite: 'villager_b', name: 's5_guide', talk: 's5_guide' }); b.ent('npc', 18.6, 19.8, { sprite: 'parron', name: 's5_waiter', talk: 's5_waiter' }); }
    // 직원 휴게실
    b.prop('ai_device', 5, 4.6); say(b, 5, 5, '커피 기계. 로봇은 커피를 안 마신다. 그런데 컵이 데워져 있다. 손을 데우는 용도라고 적혀 있다.', { r: 10 }); b.ent('chest', 10.4, 4.6, { id: 's5_staff', item: ['salad_ration', 'pizza_ration'], bits: 60 }); b.prop('lab_bench', 7.6, 8.4); say(b, 7.6, 8.8, '긴 의자 등받이에 누가 새겨 놓았다. "나로 님은 어제 점심을 아직도 이야기하신다."', { r: 6 });
    // 짐칸
    for (const [x, y] of [[37.4, 21], [38.4, 21], [43.6, 21.2], [43.6, 24.6], [37.4, 25.2]]) b.ent('crate', x, y); b.ent('chest', 41, 21, { id: 's5_store', item: ['fine_gear', 'fine_gear'], bits: 40 }); say(b, 40, 24.6, '바닥에 분필로 그은 선. 상자를 세울 자리다. 자로 잰 것보다 곧다.');
    say(b, 9, 13.6, '벽에 액자가 줄지어 걸려 있다. 전부 같은 창문에서 찍은 밤하늘이고, 날짜만 하루씩 다르다.', { r: 6 });
    if (cold) for (let x = 4; x < 46; x += 6) b.ent('s5_lamp', x, 13.4, {}); else for (const [x, y] of [[5, 14], [12, 14], [18, 12], [30, 12], [24, 20], [40, 14]]) b.light(x, y, 150, '#cfe4ff');
  } });

  // ---- 중력 시험동 ----
  const ROOMS = { r1: [2, 2, 16, 11], r2: [21, 2, 18, 11], r3: [42, 2, 20, 11], r4: [42, 16, 20, 12], r5: [21, 16, 18, 12], r6: [2, 16, 16, 12], r7: [21, 32, 41, 10] };
  // 방의 문턱: 천장층에 있을 때는 닫힌다
  const MOUTH = { r1: [[1, 7, 1, 3], [18, 7, 1, 3]], r2: [[20, 7, 1, 3], [39, 7, 1, 3]], r3: [[41, 7, 1, 3], [50, 13, 3, 1]], r4: [[50, 15, 3, 1], [41, 21, 1, 3]], r5: [[39, 21, 1, 3], [20, 21, 1, 3]], r6: [[18, 21, 1, 3], [8, 28, 3, 1]], r7: [[20, 36, 1, 3], [62, 36, 1, 3]] };
  M.define('s5_gravity', { name: '중력 시험동', w: 64, h: 44, music: 'space_lab', rooms: ROOMS, bridges: { r2: { cols: [29, 30, 31], row: 8 }, r7: { cols: [36, 37, 38], row: 36 } }, onEnter: 's5_gravity_enter', start: w => RW.S5.gravityStart(w), update: (w, dt) => RW.S5.gravityUpdate(w, dt), build(b, f, G) {
    b.fill('lab_wall'); const has = i => !!(G && G.items && G.items[i]);
    for (const [x, y, w, h] of [[0, 7, 2, 3], [18, 7, 3, 3], [39, 7, 3, 3], [50, 13, 3, 3], [39, 21, 3, 3], [18, 21, 3, 3], [8, 28, 3, 3], [18, 36, 3, 3], [62, 36, 2, 3]]) b.rect(x, y, w, h, 'lab_floor_b', true);
    const up = {}; for (const [id, r] of Object.entries(ROOMS)) { up[id] = !!f['s5_up_' + id]; b.rect(...r, up[id] ? 'ceil_floor' : 'lab_floor', true); if (up[id]) for (const m of MOUTH[id]) b.rect(...m, 'lab_hatch'); }
    const R = (id, x, y, w, h, t) => b.rect(x, y, w, h, t), plate = (room, x, y) => b.ent('s5_plate', x, y, { room });
    const on = (id, lv, kind, x, y, o) => b.ent(kind, x, y, Object.assign({ uid: `${id}:${kind}:${x}:${y}`, room: id, if: (lv ? '' : '!') + 's5_up_' + id }, o));
    // 1 뒤집힌 방: 문턱 하나, 판 둘
    if (!up.r1) R('r1', 9, 2, 2, 11, 'lab_low'); else { R('r1', 12, 2, 1, 7, 'ceil_beam'); R('r1', 5, 9, 4, 1, 'ceil_beam'); }
    plate('r1', 6, 5); plate('r1', 14.5, 11); on('r1', 0, 'look', 8, 11, { text: '문턱이 가슴까지 온다. 넘을 수는 없고, 저쪽 바닥은 보인다. 천장에는 문턱이 없다.' }); on('r1', 1, 'chest', 3.4, 11.4, { id: 's5_r1', item: 'honey', bits: 20 });
    // 2 상자 줄: 틈 세 칸, 상자 셋, 정리 로봇 둘
    if (!up.r2) { R('r2', 29, 2, 3, 11, 'lab_pit'); if (f.s5_bridge_r2) R('r2', 29, 8, 3, 1, 'crate_bridge'); } else { R('r2', 34, 2, 1, 11, 'lab_low'); for (let x = 22; x < 34; x += 1) b.deco(x, 8, 'rail_h'); }
    plate('r2', 24, 4); plate('r2', 24, 11.4); if (!f.s5_bridge_r2) for (const [x, y] of [[29, 5], [30, 10], [31, 6]]) b.ent('s5_box', x + .5, y + .84, { room: 'r2', sunk: !up.r2 });
    b.robot('cube', 26.6, 9.6, { key: 's5_cube_1', row: 8, room: 'r2' }); b.robot('cube', 27.4, 5, { key: 's5_cube_2', row: 8, room: 'r2' }); on('r2', 0, 'look', 27.6, 12.2, { text: '틈은 세 칸. 뛰어서는 못 건넌다. 틈 속에 상자가 비뚤게 걸려 있다.' }); if (!up.r2) b.ent('chest', 36.5, 3.4, { id: 's5_r2', item: ['fine_gear', 'tornado_fries'], bits: 30 });
    // 3 두 포털
    if (!up.r3) { R('r3', 54, 2, 8, 5, 'lab_pit'); R('r3', 47, 2, 1, 6, 'lab_low'); R('r3', 49, 2, 1, 6, 'lab_low'); R('r3', 48, 7, 1, 1, 'lab_low'); }
    on('r3', 0, 's5_portal', 57.5, 3.6, { pair: 'a' }); on('r3', 0, 's5_portal', 48.5, 6.6, { pair: 'a', white: true }); on('r3', 0, 's5_target', 48.5, 3.4, { flag: 's5_r3_open' }); b.ent('gate', 51.5, 13.8, { gw: 96, gh: 24, name: 's5_g3', openIf: 's5_r3_open', art: 'lab_gate' });
    plate('r3', 44, 11.4); on('r3', 1, 'chest', 59.6, 4, { id: 's5_heart1', item: 'heart_screw' }); on('r3', 0, 'look', 46, 4, { r: 6, text: '유리벽 안에 스위치가 있다. 사람이 들어갈 틈은 없는데, 바닥에 흰 포털이 하나 열려 있다.' }); if (!has('crossbow')) b.ent('chest', 43.4, 3.6, { id: 's5_bow', item: 'crossbow' });
    // 4 자리표: 문은 천장층에서만 열려 있다. 방이 뒤집히면 놓아 둔 것도 함께 떨어진다
    R('r4', 46, 16, 2, 12, 'lab_low'); if (up.r4 || f.s5_r4_open) R('r4', 46, 21, 2, 3, up.r4 ? 'ceil_floor' : 'lab_floor');
    if (!up.r4 && !f.s5_r4_open) b.ent('look', 48.4, 22.5, { uid: 'r4:door', r: 8, text: '무거운 문. 이쪽에는 손잡이가 없다. 천장 쪽은 문이 짧아서 뚫려 있다.' });
    plate('r4', 58, 25.4); b.ent('chest', 51.5, 19, { id: 's5_beacon', item: 'beacon' }); on('r4', 0, 'lever', 43.4, 18.6, { flag: 's5_r4_open', script: 's5_relayer' }); for (const [x, y] of [[54, 18], [60, 18.4], [55, 26.6]]) b.prop('lab_box', x, y);
    // 5 승강 로봇
    if (!up.r5) R('r5', 29, 16, 2, 12, 'lab_low'); else { R('r5', 27, 19, 1, 6, 'ceil_beam'); R('r5', 33, 19, 1, 6, 'ceil_beam'); }
    for (const [x, y] of [[36, 18], [36, 26.4], [24, 18], [24, 26.4]]) plate('r5', x, y); b.robot('gravi', 34, 22, { key: 's5_gravi_1', room: 'r5' }); b.robot('gravi', 25.4, 22.4, { key: 's5_gravi_2', room: 'r5' }); on('r5', 1, 'chest', 30, 17.4, { id: 's5_r5', item: ['pizza_ration'], bits: 30 });
    // 6 물방울과 저울
    const wet = f.s5_scale_ok; plate('r6', 10, 18); if (!wet) { for (const [x, y, n] of [[14.4, 18.4, 1], [4, 25.4, 1], [4.4, 18, 2]]) b.ent('s5_drop', x, y, { n, room: 'r6' }); } on('r6', 0, 's5_pan', 6.6, 22.4, { side: 'floor' }); on('r6', 1, 's5_pan', 13.4, 25.2, { side: 'ceil' });
    if (up.r6) { R('r6', 14, 17, 1, 4, 'ceil_beam'); R('r6', 15, 20, 3, 1, 'ceil_beam'); } on('r6', 1, 'chest', 16.4, 18.2, { id: 's5_heart2', item: 'heart_screw' }); b.ent('gate', 9.5, 28.8, { gw: 96, gh: 24, name: 's5_g6', openIf: 's5_scale_ok', art: 'lab_gate' }); if (!has('pump')) b.ent('chest', 16.4, 26.4, { id: 's5_pump', item: 'pump' });
    // 7 모두 한 번씩
    if (!up.r7) { R('r7', 28, 32, 1, 10, 'lab_low'); R('r7', 36, 32, 3, 10, 'lab_pit'); if (f.s5_bridge_r7) R('r7', 36, 36, 3, 1, 'crate_bridge'); } else R('r7', 41, 32, 1, 10, 'lab_low');
    R('r7', 48, 32, 2, 10, 'lab_low'); if (up.r7 || f.s5_r7_open) R('r7', 48, 36, 2, 3, up.r7 ? 'ceil_floor' : 'lab_floor');
    plate('r7', 24, 33.6); plate('r7', 32, 40.4); plate('r7', 44.6, 33.6); if (!f.s5_bridge_r7) for (const [x, y] of [[36, 34], [37, 39], [38, 33]]) b.ent('s5_box', x + .5, y + .84, { room: 'r7', sunk: !up.r7 });
    b.robot('cube', 33, 37.6, { key: 's5_cube_3', row: 36, room: 'r7' }); b.robot('gravi', 55, 37, { key: 's5_gravi_3', room: 'r7' }); on('r7', 0, 'lever', 52, 33.6, { flag: 's5_r7_open', script: 's5_relayer' }); on('r7', 1, 'chest', 60, 33.6, { id: 's5_r7', item: ['pizza_ration', 'odd_eye'], bits: 50 });
    if (f.s5_cube_all) b.ent('chest', 30.4, 34, { id: 's5_heart4', item: 'heart_screw' });
    H.faces(b);
    b.spawn('gate', 3, 7.8, 3); b.exit(0, 7, .9, 3, 's5_gate', 'test'); b.exit(8, 30.2, 3, .8, 's5_archive', 'west'); b.spawn('archive', 9, 26.6, 1); b.spawn('archive2', 22, 37, 3); b.exit(18, 36, .9, 3, 's5_archive', 'east'); b.exit(63.1, 36, .9, 3, 's5_lab', 'west'); b.spawn('lab', 60, 37, 2);
    for (const [x, y] of [[9, 7], [30, 7], [52, 7], [52, 22], [30, 22], [10, 22], [30, 37], [54, 37], [42, 37]]) b.light(x, y, 210, '#d9ccff');
  } });
  void look;
})(globalThis);
