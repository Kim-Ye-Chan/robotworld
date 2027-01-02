// 4섹션 하늘 편 맵 3: 바람 고속도로(폭풍, 상승 기류, 공기 그리디, 도착 광장)와 휴게소
(function (g) {
  'use strict';
  const RW = g.RW, M = RW.Maps, S = RW.S4, look = S.look, isle = S.isle;
  M.define('s4_windroad', { name: '바람 고속도로', w: 84, h: 40, music: 'midair', move: 'jet', onEnter: 's4_road_enter', start: w => S.roadStart(w), update: (w, dt) => S.roadUpdate(w, dt), build(b, f) {
    b.fill('sky'); S.sky(b); isle(b, 2, 22, 17, 16); b.rect(0, 28, 3, 4, 'air_floor', true); b.exit(0, 28, 1.6, 4, 's4_midair', 'east'); b.spawn('west', 3.6, 29.6, 3);
    // 길목: 패론 앤트비
    b.robot('parron_antbee', 12, 30); b.trigger('antbee', 7, 24, 11, 13, 's4_antbee_meet', { if: '!repaired_parron_antbee&!broke_parron_antbee' }); for (const [x, y] of [[8, 25.6], [15, 36]]) b.prop('cloud_lamp', x, y); b.ent('sign', 5, 27.4, { text: '여기부터 바람. 줄은 묶을 때보다 풀 때를 생각할 것.' }); b.ent('chest', 5.4, 35.4, { id: 's4_road_a', item: 'fried_chicken', bits: 24 });
    // 폭풍 길
    b.rect(18, 28, 9, 5, 'air_tile', true); b.rect(24, 24, 7, 7, 'air_tile', true); b.rect(28, 27, 8, 7, 'air_tile', true); b.rect(34, 25, 11, 6, 'air_tile', true); for (const [x, y] of S.breaks) b.ent('s4_break', x, y, { art: 'wind_break' });
    // 휴게소 바깥
    isle(b, 44, 24, 9, 11, 'air_floor', 1); S.bld(b, 45, 24, 7, 4); b.rect(48, 27, 1, 1, 'air_floor'); b.exit(48, 27, 1, .8, 's4_rest', 'door'); b.spawn('rest', 48, 29.6, 0); b.prop('cloud_lamp', 46.4, 29.4); b.prop('cloud_lamp', 51, 29.4); b.ent('sign', 50.6, 33, { text: '상승 기류 구간. 기둥 위에서는 연료가 줄지 않음. 기둥은 네 박 켜지고 두 박 쉼.' });
    b.ent('s4_drone', 46.4, 32.6, { art: 'drone_empty', id: 'road' }); b.ent('sign', 47.6, 33.6, { text: '빈 드론. 조종기로 부르면 옴. 부르지 않으면 생각에 잠김.' });
    // 상승 기류
    for (const [x, y, k] of [[55.5, 29.5, 0], [59.4, 32.4, 1], [70, 31, 0], [74, 28.8, 1], [79, 23, 0], [77.5, 20, 1]]) b.ent('s4_updraft', x, y, { ph: k, art: 'updraft_vent', far: true });
    isle(b, 62, 30, 6, 5, 'air_floor', 1); isle(b, 76, 26, 6, 5, 'air_floor', 1); isle(b, 56, 36, 5, 4, 'air_tile', 1); b.ent('s4_switch', 58.5, 38.2, { art: 'drone_switch', far: true }); S.rail(b, 56, 36.6, 5); S.rail(b, 56, 39.8, 5); for (const x of [56.2, 60.8]) b.prop('rail_air_v', x, 39, { solid: [-6, -80, 12, 90] });
    b.ent('chest', 65.8, 32.6, { id: 's4_updraft', item: 'heart_screw', bits: 30 }); if (!f.s4_cover) b.ent('barrier', 65.8, 33.2, { gw: 50, gh: 46, art: 'cage', name: 'cage', goneIf: 's4_cover', scene: [{ who: '', text: '바람 덮개가 상자를 덮고 있다. 남서쪽 울타리 안에 스위치가 보인다. 사람은 못 들어간다. 사람만 못 들어간다.' }] });
    // 공기 그리디의 하늘
    isle(b, 70, 8, 11, 10, 'air_tile'); isle(b, 56, 7, 11, 12, 'air_tile'); isle(b, 42, 5, 11, 15, 'air_tile'); for (const [x, y] of S.stacks) b.ent('s4_smoke', x, y, { art: 'smoke_stack' }); b.trigger('greedy', 56, 4, 11, 17, 's4_air_enter', { if: (G, w) => !G.flags.greedy_air_done && !w.temp.boss, once: false }); if (!f.greedy_air_done) b.robot('greedy_air', 49, 13);
    // 도착 광장
    isle(b, 21, 6, 19, 13); if (f.greedy_air_done) b.rect(38, 11, 8, 3, 'bridge_h', true); b.prop('sign_midair', 31, 8.6, { solid: [-60, -12, 120, 12] }); b.rect(28, 3, 7, 2, 'air_floor', true); look(b, 31, 4.6, 'look_s4_signback', { r: 6, script: 's4_signback', scene: null }); look(b, 31, 9, '간판. \'웰컴투 미데어랜드\'. 나가는 문인데 환영하고 있다.', { r: 14 });
    b.prop('elevator', 24.4, 9, { solid: [-32, -14, 64, 14] }); b.ent('look', 24.4, 9.6, { label: '엘리베이터 타기', script: 's4_elevator', r: 16, name: 'elevator' }); b.spawn('elevator', 24, 11, 0); b.spawn('plaza', 36, 12, 2); b.trigger('plaza', 22, 6, 17, 12, 's4_plaza', { if: 'greedy_air_done' }); b.prop('crate_s', 37.6, 15.4); b.ent('look', 37.6, 15.8, { label: '무인 대여함', script: 's4_rerent' }); for (const [x, y] of [[27, 16.6], [35.6, 16.6]]) b.prop('cloud_lamp', x, y); look(b, 36, 9, '구름이 발밑으로 지나간다. 아까 목말랐던 게 조금 억울하다.'); b.ent('chest', 33.6, 17.2, { id: 's4_road_b', item: 'chicken_fried', bits: 30 });
    if (f.repaired_flyin && !f.s4_said_bye) b.robot('flyin', f.s4_storm_done ? 47 : 5, f.s4_storm_done ? 31 : 27);
  } });
  M.define('s4_rest', { name: '휴게소', w: 24, h: 16, music: 'tunnel_rest', dark: .25, onEnter: 's4_rest_enter', build(b, f) {
    b.fill('rest_wall'); b.rect(2, 4, 20, 10, 'wood_floor'); b.rect(11, 14, 2, 2, 'wood_floor', true); b.exit(11, 15.2, 2, .8, 's4_windroad', 'rest', { if: 'has_jetpack', deny: 's4_rest_deny' }); b.spawn('door', 11.5, 12.4, 1);
    b.ent('s4_fx_window', 12, 3.9, { far: true, x0: 3, x1: 21 }); b.prop('bench_air', 7, 6.6); b.prop('bench_air', 16, 6.6); b.prop('socket_wall', 20.4, 5.2); look(b, 20.4, 6, '콘센트 넷. 하나는 따뜻하다. 방금까지 누가 꽂혀 있었다.', { r: 4 }); b.prop('mat', 5, 10.6); b.prop('stall', 18.6, 11); b.ent('npc', 18.6, 12, { sprite: 'villager_b', name: 'rental', talk: 's4_rental' }); b.prop('water_unit', 4.2, 13.4, { solid: [-30, -18, 60, 18] });
    look(b, 4.6, 5, '방명록. \'바람이 심함.\' \'바람이 심함.\' \'바람이 심함. 플라인 왔다 감.\' 마지막 줄만 글씨가 떨린다.', { r: 4 }); look(b, 12, 5, '창 아래는 폭풍이고 창 위는 우주다. 둘 다 이쪽을 신경 쓰지 않는다.', { r: 10 }); b.ent('look', 4.2, 12.6, { script: 's4_rest_water', r: 14, label: '물 마시기' });
    b.light(7, 8, 120, '#ffcf7a'); b.light(17, 9, 140, '#ffcf7a'); if (f.repaired_flyin && !f.s4_said_bye) b.ent('npc', 14, 7.6, { sprite: 'flyin', name: 'flyin', talk: [{ who: RW.ROBOTS.flyin.name, text: '안내 말씀 드립니다. 준비가 끝나셨으면 문은 남쪽입니다. 안 끝나셨으면… 나도 안 끝났어.' }] });
  } });
})(globalThis);
