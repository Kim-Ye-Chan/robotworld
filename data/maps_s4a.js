// 4섹션 하늘 편 맵 1: 타일·소품 별명과 공통 도구, 인더스트(부두 쪽). 하늘은 maps_s4a_sky.js
(function (g) {
  'use strict';
  const RW = g.RW, M = RW.Maps, TL = RW.TILES;
  // 새 바닥: [통행값, 그림이 아직 없을 때 돌려쓸 그림]. 이미 있으면 그대로 쓴다
  const TILE = { sky: [3, 'sea'], air_floor: [0, 'stone_floor'], air_tile: [0, 'tunnel_stone'], runway: [0, 'path_b'], net_floor: [0, 'glass_floor'], load_floor: [0, 'path'], city_road: [0, 'stone_floor'], city_wall: [1, 'cave_top'], city_face: [1, 'cave_face'], dock: [0, 'wood_floor'], rest_wall: [1, 'wood_wall'] };
  for (const [n, [k, a]] of Object.entries(TILE)) { if (!(n in RW.TileKinds)) RW.TileKinds[n] = k; if (TL && TL.index && !TL.index[n]) { TL.index[n] = TL.index[a]; if (TL.edged[a]) TL.edged[n] = TL.edged[a]; if (TL.anim[a]) TL.anim[n] = TL.anim[a]; } }
  const PROP = { mill_air: 'windmill', gate_wind: 'gate_iron_v', bus_sky: 'train_car', water_unit: 'machine', perch_pole: 'fence_h', laundry: 'fence_h', rail_air: 'fence_h', rail_air_v: 'fence_v', smoke_stack: 'pipe', ticket_booth: 'stall', cargo_box: 'crate', cargo_crane: 'mine_support', sign_midair: 'gate', elevator: 'gate_iron', wind_break: 'pillar', drone_empty: 'item_radio_crystal', drone_switch: 'lever', drone_switch_on: 'lever_on', ship_dock: 'train_car', lens_post: 'lantern', bench_air: 'log', socket_wall: 'ai_device', cloud_lamp: 'lantern', lamp_btn: 'lever', lamp_btn_on: 'lever_on', letter_a: 'crate_s', updraft_vent: 'drill_hole', cage: 'gate_iron' };
  for (const [n, a] of Object.entries(PROP)) if (!RW.PROPS[n] && RW.PROPS[a]) RW.PROPS[n] = Object.assign({}, RW.PROPS[a], { alias: a });
  const S = RW.S4 = RW.S4 || {};
  // 모서리를 깎은 떠 있는 섬
  S.isle = (b, x, y, w, h, t = 'air_floor', cut = 2) => { for (let j = 0; j < h; j++) { const k = Math.max(0, cut - Math.min(j, h - 1 - j)); b.rect(x + k, y + j, w - k * 2, 1, t); } };
  S.bld = (b, x, y, w, h) => { b.rect(x, y, w, h - 1, 'city_wall'); b.rect(x, y + h - 1, w, 1, 'city_face'); };
  S.look = (b, x, y, text, o) => b.ent('look', x, y, Object.assign(typeof text === 'string' && RW.DIALOGUE[text] ? { scene: text } : { text }, o));
  S.wind = (b, x, y, w, h, vx, vy, o) => b.ent('s4_wind', x + w / 2, y + h / 2, Object.assign({ far: true, zx: x * 32, zy: y * 32, zw: w * 32, zh: h * 32, vx: vx * 32, vy: vy * 32 }, o)); // 바람 띠(칸/초)
  S.rail = (b, x, y, n) => { for (let i = 0; i < n; i++) b.prop('rail_air', x + .5 + i, y, { solid: [-16, -8, 32, 8] }); };
  S.breaks = [[21, 29.4], [24.6, 31.6], [27, 26], [30, 29], [33.4, 32.4], [36.6, 27], [40, 29.6]]; // 바람막이 기둥
  S.stacks = [[48.4, 11], [61.4, 10.4], [75, 11]]; // 굴뚝 연기
  S.lines = { a: [{ who: '시민', text: '저 차 조심해. 뒤로만 와. 비켜 줘도 미안하다고 뒤로 가다가 또 부딪혀.' }], b: [{ who: '시민', text: '하늘에 뜬 배 이름이 뭐냐고? 배지. 물에 뜬 건 물배고.' }] };

  M.define('s4_port', { name: '인더스트', w: 68, h: 46, music: 'industrial', onEnter: 's4_port_enter', start: w => { S.portStart(w); if (RW.S4B && RW.S4B.start) RW.S4B.start(w); }, update: (w, dt) => { S.portUpdate(w, dt); if (RW.S4B && RW.S4B.update) RW.S4B.update(w, dt); }, build(b, f, G) {
    b.fill('city_wall');
    if (RW.S4B && RW.S4B.north) RW.S4B.north(b, f, G); else { b.rect(26, 5, 16, 10, 'city_road'); b.spawn('elevator', 34, 8, 0); b.exit(33, 5, 3, .8, 's4_windroad', 'elevator'); b.rect(32, 15, 5, 8, 'city_road'); }
    // ---- 부두 쪽 ----
    b.rect(2, 26, 64, 13, 'city_road'); b.rect(1, 25, 66, 1, 'city_face'); b.rect(0, 40, 68, 6, 'sea'); b.rect(0, 39, 68, 1, 'dock', true); b.rect(0, 39, 1, 1, 'city_wall'); b.rect(67, 39, 1, 1, 'city_wall');
    b.rect(24, 40, 5, 5, 'dock', true); b.rect(46, 40, 4, 4, 'dock', true); b.spawn('dock', 26, 42.4, 1); b.spawn('boat', 22.4, 43.2, 3); b.ent('military_ferry', 19.8, 44.2, { mooringX: 24.6, mooringY: 43.6 }); b.rect(20, 43, 5, 2, 'bridge_h', true); S.look(b, 24.6, 43.6, '타고 온 배. 밧줄이 두 번 감겨 있다. 급하지 않게 온 배는 급하지 않게 묶는다.', { r: 6 });
    b.rect(32, 23, 5, 3, 'city_road', true); b.ent('gate', 34.5, 25.6, { name: 'north', gw: 160, gh: 22, openIf: 's4_city_open', art: 'gate_iron' }); if (!f.s4_city_open) S.look(b, 34.5, 26.4, '번화가로 가는 문. \'출근 시간에만 엽니다\'. 출근 시간이 언제인지는 안 적혀 있다.', { r: 24 });
    // 창고 줄: 뒤로 돌아가는 골목
    S.bld(b, 15, 29, 8, 4); S.bld(b, 40, 28, 7, 4); S.bld(b, 40, 34, 7, 3); b.prop('barrel', 24.2, 30.4); b.prop('crate_s', 23.8, 28.2); b.prop('crate', 38.4, 30); b.prop('barrel', 38.4, 36.6);
    b.ent('chest', 19, 27.4, { id: 's4_alley', item: 'cheesecake', bits: 30 }); b.ent('crate', 14.2, 27.4, { id: 's4A' }); b.ent('crate', 24, 27, { id: 's4B' });
    S.look(b, 19, 33.6, '창고 문에 붙은 종이. \'새 모델 입하. 하나도 똑같지 않음. 반품 불가.\' 누가 \'반품 불가\'에 밑줄을 그었다.'); S.look(b, 43.5, 32.4, '창문 안쪽에 로봇 둘이 케이크를 들고 서 있다. 초에 불을 붙이지 못해 십 분째 서로 양보하고 있다.'); S.look(b, 60, 27, '운행표. 바다행 운휴. 사막행 운휴. 직행 정상 운행. 어디로 직행인지는 표에 적혀 있단다.', { r: 6 });
    // 짐 부리는 곳
    b.rect(3, 34, 11, 2, 'load_floor', true); b.ent('s4_load_zone', 8.5, 35); b.prop('cargo_crane', 4.4, 28.6, { solid: [-12, -10, 24, 10] }); b.ent('npc', 15, 37.4, { sprite: 'villager_b', name: 'cargo_boss', talk: 's4_cargo' }); b.ent('sign', 15.2, 34.6, { text: '짐 부리는 곳. 노란 바닥 안으로 밀어 넣을 것. 허리 말고 무릎.' });
    // 정류장
    b.rect(54, 29, 11, 8, 'air_tile', true); b.prop('ticket_booth', 56, 30); b.ent('npc', 56, 30.8, { sprite: 'villager_c', name: 'clerk', talk: 's4_buy', label: '표 사기' }); b.ent('s4_bus', 61.5, 34, { art: 'bus_sky', name: 'bus' }); b.prop('bench_air', 57, 36.4); b.ent('sign', 53.2, 31, { text: '스카이버스 정류장. 손잡이를 꼭 잡을 것. 잡을 손이 없으면 옆 손님의 손잡이를 잡을 것.' }); b.spawn('bus', 59, 35.6, 0);
    b.ent('npc', 34, 30, { sprite: 'villager_a', talk: S.lines.a }); b.ent('npc', 50, 37.6, { sprite: 'villager_c', talk: S.lines.b });
    b.robot('chaicar', 32, 34, { key: 'chaicar_dock' }); b.trigger('chaicar', 27, 28, 13, 10, 's4_chaicar_meet', { if: '!repaired_chaicar_dock&!broke_chaicar_dock' }); b.prop('barrel', 30, 28.4); b.prop('crate', 36.6, 37.4);
    b.ent('s4_lens', 25, 27, { art: 'lens_post', ang: Math.PI / 2, swing: .5, r: 130 }); b.ent('s4_lens', 51.4, 33, { art: 'lens_post', ang: Math.PI, swing: .7, r: 120 });
    for (const x of [6, 18, 30, 44, 56]) { b.prop('lantern', x, 38.8); b.light(x, 38, 110, '#ffcf7a'); } for (const [x, y] of [[9, 27.2], [28, 27], [48.4, 27.4], [64, 27.6]]) b.prop('lantern', x, y); b.ent('chest', 48.8, 42.6, { id: 's4_pier', item: 'tornado_fries', bits: 24 });
    S.look(b, 65, 38, '부두 끝 광고판. 모서리가 조금 어긋나 있다. 풀로 붙인 것 같지는 않다.', { name: 'billboard' });
  } });
})(globalThis);
