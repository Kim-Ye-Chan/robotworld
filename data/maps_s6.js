// 6섹션 맵 1: 타일 별명과 공통 붓, 우주 정비소, 궤도 화면. 화성은 maps_s6b.js, 탑과 기억은 maps_s6c.js, 제2의 지구와 귀환은 maps_s6d.js
(function (g) {
  'use strict';
  const RW = g.RW, M = RW.Maps, TL = RW.TILES;
  // 새 바닥: [통행값, 그림이 아직 없을 때 돌려쓸 그림]. 빌려 쓴 바닥은 색만 덧입힌다(H.borrowed)
  const TILE = {
    station_floor: [0, 'tunnel_stone'], station_wall: [1, 'cave_top'], station_face: [1, 'cave_face'], station_glass: [0, 'space'], space: [1, 'void'],
    mars_sand: [0, 'sand'], mars_sand_b: [0, 'sand'], mars_soil: [0, 'mars_dark'], mars_dark: [0, 'soil'], mars_gravel: [0, 'rubble'], mars_ripple: [0, 'sand'], mars_rock: [1, 'cave_top'], mars_face: [1, 'cave_face'], mars_crack: [3, 'pit'],
    tower_floor: [0, 'stone_floor'], tower_glow: [0, 'glass_floor'], tower_wall: [1, 'cave_top'], tower_face: [1, 'cave_face'], tower_pit: [3, 'pit'], memory_floor: [0, 'wood_floor'], memory_wall: [1, 'cave_top'], memory_face: [1, 'wood_wall'], snow: [1, 'void'],
    pink_grass: [0, 'grass'], pink_flowers: [0, 'flowers'], pink_path: [0, 'path'], pink_road: [0, 'stone_floor'], pink_soil: [0, 'soil_wet'], pink_water: [2, 'water'], ditch_dry: [2, 'pink_soil'], stone2_wall: [1, 'cave_top'], stone2_face: [1, 'cave_face'],
    home_floor: [0, 'wood_floor'], home_wall: [1, 'cave_top'], home_face: [1, 'wood_wall'],
  };
  const borrowed = {};
  for (const [n, [k, a]] of Object.entries(TILE)) { RW.TileKinds[n] = k; if (TL && TL.index && !TL.index[n] && TL.index[a]) { borrowed[n] = true; TL.index[n] = TL.index[a]; for (const t of ['edged', 'anim', 'spill', 'sheetOf']) if (TL[t] && TL[t][a]) TL[t][n] = TL[t][a]; } }
  const H = RW.S6 = {
    borrowed, T: 32,
    // 벽 칸 바로 아래가 바닥이면 앞면으로
    faces(b, top, face) { for (let y = 0; y < b.h - 1; y++) for (let x = 0; x < b.w; x++) if (b.get(x, y) === top && b.solid[(y + 1) * b.w + x] !== 1) b.set(x, y, face); },
    look: (b, x, y, text, o) => b.ent('look', x, y, Object.assign(typeof text === 'string' ? { text } : {}, o)),
    // 빌려 쓴 바닥일 때만 곱해 칠할 색
    tint(b, tile, color, a = 1) { if (borrowed[tile]) b.ent('s6_tint', 0, 0, { color, alpha: a }); },
  };

  M.define('s6_station', { name: '우주 정비소', w: 48, h: 32, music: 'space', move: 's6_zerog', onEnter: 's6_dock', start: w => RW.S6.stationStart(w), build(b, f) {
    b.fill('space'); const box = (x, y, w, h) => { b.rect(x - 1, y - 1, w + 2, h + 2, 'station_wall'); }, fl = (x, y, w, h, t = 'station_floor') => b.rect(x, y, w, h, t);
    const rooms = [[4, 4, 40, 4], [4, 24, 40, 4], [4, 4, 4, 24], [40, 4, 4, 24], [2, 2, 9, 8], [37, 2, 9, 8], [2, 22, 9, 8], [37, 22, 9, 8], [18, 11, 12, 10], [8, 14, 10, 4], [30, 12, 15, 8], [22, 8, 4, 3], [22, 21, 4, 3], [20, 28, 8, 3]];
    for (const r of rooms) box(...r); for (const r of rooms) fl(...r);
    fl(20, 13, 8, 5, 'station_glass'); fl(43, 13, 2, 6, 'station_glass'); fl(12, 4, 6, 1, 'station_glass'); fl(30, 27, 6, 1, 'station_glass');
    for (const [x, y] of [[13, 5], [14, 5], [32, 6], [33, 6], [15, 26], [34, 25], [5, 13], [5, 14], [42, 10], [6, 6], [41, 25], [6, 26], [41, 5]]) b.set(x, y, 'station_wall');
    H.faces(b, 'station_wall', 'station_face'); H.tint(b, 'station_floor', '#9fb4dc'); b.ent('s6_stars', 0, 0); b.ent('s6_helmet', 0, 0);
    // 배터리 넷은 귀퉁이 방에 떠다니고, 꽂을 자리는 가운데 방 둘레에 있다
    for (const [n, x, y, sx, sy] of [[0, 4, 3.6, 19, 12], [1, 44, 4, 29, 12], [2, 4, 28.4, 19, 20.6], [3, 43.6, 28.4, 29, 20.6]]) { b.ent('s6_socket', sx, sy, { n, id: 'socket' + n }); if (!f['s6_bat' + n]) b.ent('s6_float', x, y, { battery: n, id: 'battery' + n, vx: n % 2 ? -9 : 9, vy: n < 2 ? 7 : -7 }); }
    b.ent('look', 24, 12, { r: 12, label: '지구 보기', script: 's6_look_orbit' });
    b.ent('gate', 30.5, 18, { gw: 24, gh: 128, openIf: 's6_power', art: 'gate_iron_v', id: 'cargo' }); b.trigger('weigh', 32, 12, 6, 8, 's6_weigh', { if: 's6_power&!s6_weighing' });
    b.ent('s6_hatch', 44.6, 16, { rect: [42.4 * 32, 13 * 32, 3 * 32, 6 * 32], id: 'hatch' }); b.ent('s6_scale', 34, 13.4, { id: 'scale' });
    b.trigger('board', 21, 28, 6, 2.6, 's6_copy', { if: 's6_weight_done&!s6_copied' }); b.spawn('dock', 23.5, 27.4, 1); b.spawn('window', 23.5, 14.4, 1);
    // 먼저 지나간 사람들
    b.prop('machine', 26.8, 28.6, { solid: null }); b.prop('crate_s', 8.6, 24.8, { solid: null }); b.prop('trunk', 38.4, 23.6, { solid: null }); b.prop('pipe', 12.6, 15, { solid: null });
    H.look(b, 9.6, 3.4, '벽에 수저가 끈으로 묶여 있다. 다섯 개. 하나는 아주 작다.'); H.look(b, 38.6, 3.4, '창틀에 손자국이 여러 겹이다. 전부 같은 쪽, 파란 쪽을 짚고 있다.'); H.look(b, 9.4, 27, '벽의 연필 자국. "여기서는 키를 잴 수 없음. 어디가 위인지 다툼."');
    H.look(b, 38.6, 28.4, '꺼진 화면에 쪽지. "마지막으로 나가는 사람, 불 끄지 말 것. 누가 또 온다."'); H.look(b, 10.4, 14.8, '마른 화분이 천장에도 있다. 흙은 그대로 붙어 있다.');
    b.light(24, 15, 200, '#9fc8ff');
  } });

  M.define('s6_orbit', { name: '창밖의 지구', w: 20, h: 12, music: 'space', move: 's6_orbit', noAcid: true, noSave: true, start: w => RW.S6.orbitStart(w), build(b) { b.fill('void'); b.ent('s6_globe', 10, 5.6, { id: 'globe' }); b.spawn('view', 9.5, 5.5, 0); } });
})(globalThis);
