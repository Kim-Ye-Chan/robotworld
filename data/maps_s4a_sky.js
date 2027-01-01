// 4섹션 하늘 편 맵 2: 미데어랜드 광장. 떠 있는 섬 다섯을 다리와 바람길이 잇는다. 섬 밖은 구름(틈)
(function (g) {
  'use strict';
  const RW = g.RW, M = RW.Maps, S = RW.S4, look = S.look, isle = S.isle;
  S.sky = b => b.ent('s4_fx_sky', 0, 0, { far: true });
  M.define('s4_midair', { name: '미데어랜드 광장', w: 60, h: 40, music: 'midair', onEnter: 's4_midair_enter', start: w => S.midairStart(w), update: (w, dt) => S.midairUpdate(w, dt), build(b, f) {
    b.ent('tour_camera', 21, 3.9, {}); b.ent('s4_distant_house', 32.55, 1.1, { far: true });
    for (const [n, x, y] of [[1, 39, 6], [2, 30, 4], [3, 21, 5]]) b.ent('tour_marker', x, y, { n, stop: 'cast_flyin_' + n });
    b.fill('sky'); S.sky(b);
    isle(b, 20, 29, 22, 9); isle(b, 21, 17, 20, 8); isle(b, 17, 2, 26, 12, 'air_tile', 1); isle(b, 2, 14, 14, 12); isle(b, 45, 14, 14, 12); isle(b, 45, 30, 8, 7, 'air_floor', 1); isle(b, 48, 4, 6, 5, 'grass');
    b.rect(30, 24, 3, 6, 'bridge_v', true); b.rect(30, 13, 3, 5, 'bridge_v', true); b.rect(15, 19, 7, 3, 'bridge_h', true); b.rect(40, 19, 6, 3, 'bridge_h', true); b.rect(41, 32, 5, 3, 'bridge_h', true); b.rect(4, 18, 12, 5, 'runway', true);
    b.blob(31, 20.5, 5, 2.4, 'air_tile', .1, true); b.blob(24, 32, 3, 1.6, 'grass', .3); b.blob(38, 34, 2.4, 1.6, 'grass', .3); b.blob(53, 23.4, 2.6, 1.2, 'grass', .3);
    // 남섬: 정류장과 매점
    b.spawn('bus', 31, 34.4, 1); b.spawn('deck', 25, 8, 3); b.prop('bus_sky', 31, 38.4, { solid: null }); b.prop('stall', 24, 33.8); b.ent('npc', 24, 34.6, { sprite: 'villager_b', name: 'shop', talk: 's4_sky_shop', label: '매점' }); b.ent('sign', 33.6, 30.8, { text: '물 마시는 곳은 북쪽 전망대. 난간을 잡으세요. 난간이 없는 곳에서는 마음을 잡으세요.' });
    look(b, 37, 30.4, '구름 사이로 빨래가 날아간다. 양말 한 짝. 나머지 한 짝은 아직 결정하지 못한 모양이다.'); b.ent('npc', 27, 31.6, { sprite: 'villager_a', talk: [{ who: '시민', text: '떨어져도 그물이 있어. 두 번 떨어져 본 로봇 말로는 아래층도 살 만하대.' }] }); for (const [x, y] of [[21.6, 33], [40, 31.4], [28, 36.4]]) b.prop('lantern', x, y);
    // 광장
    b.prop('cloud_lamp', 26, 18.4); b.prop('cloud_lamp', 37, 18.4); b.ent('s4_perch', 24.4, 21.4, { art: 'perch_pole' }); b.robot('parron', 27, 19.6, { key: 'parron_plaza', lift: [50.5, 7] }); look(b, 34.6, 23.4, '분수대가 있던 자리. 물이 위로 떨어져서 치웠다고 적혀 있다.', { r: 4 }); b.prop('bench_air', 35.6, 22.4); b.prop('rock_flat', 27.4, 23.6);
    b.ent('sign', 39, 18.4, { text: '동쪽: 바람 고속도로. 바람개비 셋이 같이 돌 때만 문이 열림. 서쪽: 활주로. 막혀 있음. 매우 죄송함.' });
    // 전망대
    S.rail(b, 18, 13.95, 12); S.rail(b, 33, 13.95, 9); S.rail(b, 18, 2.3, 24); for (const x of [17.6, 42.4]) for (const y of [4, 6, 8, 10, 12, 13.8]) b.prop('rail_air_v', x, y, { solid: [-6, -64, 12, 64] }); b.ent('s4_mill', 41.2, 4.6, { id: 'north', art: 'mill_air' });
    b.prop('water_unit', 21, 12.4, { solid: [-30, -18, 60, 18] }); b.ent('look', 21, 11.6, { name: 'water', label: '물 마시기', script: 's4_drink', r: 12 }); b.prop('bench_air', 26, 12.6); b.ent('s4_block', 31.5, 14.6, { gw: 100, gh: 14 });
    if (f.repaired_flyin && !f.s4_said_bye) b.robot('flyin', 31, f.s4_rail_pending ? 2.97 : 9); if (f.repaired_flyin && f.s4_said_bye) b.robot('flyin', 34, 21);
    if (f.fighter_done) look(b, 20.4, 3.4, '난간에 사진이 걸려 있다. 둘이 찍었는데 반은 이마다. 바람이 불 때마다 뒤집혔다 돌아온다.', { r: 8 });
    // 서섬: 활주로
    b.robot('chaiplan', 6.2, 20.6); b.trigger('chaiplan', 11, 17, 5, 7, 's4_chaiplan_meet', { if: '!repaired_chaiplan&!broke_chaiplan' }); b.ent('s4_perch', 6, 24.6, { art: 'perch_pole' }); b.robot('parron', 9.4, 16.4, { key: 'parron_runway' }); b.ent('chest', 4, 17.4, { id: 's4_runway', item: ['controller', 'can'], bits: 20 }); for (const y of [17.4, 23.6]) for (const x of [7, 10, 13]) b.prop('lantern_floor', x, y); b.prop('crate_s', 12, 23.9, { solid: null }); look(b, 12, 24.2, '사과문 상자. 서른 장. 맨 위 장은 어제 날짜다.', { when: '!repaired_chaiplan' });
    // 동섬: 빨랫줄과 문
    b.ent('s4_mill', 48.6, 16.6, { id: 'east', art: 'mill_air' }); if (!f.s4_laundry) b.ent('s4_laundry', 48.6, 18.4, { art: 'laundry' }); b.ent('s4_perch', 53.4, 17, { art: 'perch_pole' }); b.robot('parron', 52.4, 22, { key: 'parron_pillow' });
    b.rect(57, 18, 3, 4, 'air_floor', true); b.ent('s4_windgate', 57.2, 22, { art: 'gate_wind' }); b.prop('rail_air_v', 57.2, 18, { solid: [-6, -128, 12, 128] }); b.prop('rail_air_v', 57.2, 23, { solid: [-6, -32, 12, 128] }); for (const y of [15.4, 16.2, 17, 23.8, 24.6]) b.prop('rail_air_v', 57.2, y, { solid: null }); b.exit(59.1, 18, .9, 4, 's4_windroad', 'west'); b.spawn('east', 55.4, 19.6, 2); b.ent('look', 55.4, 18, { script: 's4_wheels_look', label: '문의 그림 보기' });
    // 남동섬: 게으른 바람개비와 바람 띠
    b.ent('s4_mill', 49.8, 33, { id: 'south', art: 'mill_air' }); S.wind(b, 45, 25, 3, 6, 0, -3); look(b, 51, 35.4, '바람개비 축에 거미줄. 거미도 심심해서 이사 간 것 같다.');
    b.ent('chest', 51.4, 5.8, { id: 's4_islet', item: 'mud_toast', bits: 60, far: true }); b.ent('look', 50, 8, { label: '뛰어내리기', script: 's4_islet_down', far: true });
    b.spawn('under', 25, 30.4, 0); b.spawn('center', 31, 22, 0); b.spawn('invite', 31, 34.4, 1);
  } });

  M.define('s4_undercloud', { name: '구름 아래층', w: 40, h: 26, music: 'tunnel_rest', onEnter: 's4_under_enter', build(b, f) {
    b.fill('sky'); S.sky(b); b.blob(19, 13, 14, 8, 'net_floor', .18); b.rect(29, 6, 6, 5, 'net_floor'); b.rect(27, 8, 4, 3, 'net_floor'); b.rect(5, 9, 6, 7, 'net_floor'); b.spawn('fall', 19, 13, 0);
    for (const [n, x, y] of [['bed', 11, 13], ['robe', 24, 9.4], ['barrel', 9, 11], ['trunk', 27, 15], ['pot', 22, 18], ['mat', 14, 17.4], ['crate_s', 28.4, 12.4], ['lantern', 17, 10]]) b.prop(n, x, y, { solid: null });
    look(b, 24, 10, '빨래. 이름표가 붙어 있다. \'찾으러 올 것\'. 십삼 년 전 날짜다.'); look(b, 14, 17.8, '누군가의 사과문. \'죄송합니다\' 말고는 다 구름에 젖어 지워졌다.'); look(b, 9, 11.6, '모자가 쌓여 있다. 하늘에서 잃어버린 모자는 다 여기로 온다. 머리는 안 온다.');
    if (f.pillow_net) look(b, 21, 15, 'parron_pillow_done');
    for (const [x, y, k] of [[9, 14.4, 'a'], [26, 17, 'b'], [32, 7.6, 'c']]) if (!f['s4_letter_' + k]) b.ent('s4_letter', x, y, { id: k, art: 'letter_a' });
    b.prop('sign_midair', 19, 7.4, { solid: [-30, -12, 60, 12] }); b.ent('look', 19, 7.8, { label: '간판 살펴보기', script: 's4_letters', r: 14 }); b.prop('updraft_vent', 33, 9, { solid: null }); b.ent('look', 33, 9, { label: '상승 기류 타기', script: 's4_under_up', r: 4, name: 'up' }); b.light(33, 9, 90, '#cfe8ff');
  } });
})(globalThis);
