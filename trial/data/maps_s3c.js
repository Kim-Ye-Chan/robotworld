// 3섹션 맵(3): 지하 연료동, 소각로 광장, 군항
(function (g) {
  'use strict';
  const RW = g.RW, M = RW.Maps, look = RW.mapLook, P = RW.S3Maps.P;
  const carve = (b, list, t) => { for (const [x, y, w, h] of list) b.rect(x, y, w, h, t); };
  M.define('s3_under', { name: '지하 연료동', w: 56, h: 46, music: 'industrial', dark: .5, onEnter: 's3_under_enter', update: (w, dt) => RW.Stealth.update(w, dt), build(b, f) {
    b.fill('fuel_wall');
    carve(b, [[2, 17, 10, 8], [17, 15, 15, 12], [22, 11, 3, 4], [16, 2, 17, 9], [32, 18, 5, 3], [37, 12, 16, 13], [23, 27, 3, 4], [16, 31, 11, 11], [32, 23, 2, 3], [32, 26, 4, 5], [35, 30, 17, 11]], 'fuel_floor');
    b.rect(12, 17, 5, 13, 'pit'); b.rect(13, 27, 3, 2, 'fuel_grate'); // 틈과 그 아래 선반
    b.rect(27, 33, 3, 8, 'pit'); b.rect(30, 33, 4, 4, 'fuel_floor'); // 검정 관은 틈 건너
    b.rect(18, 9, 13, 1, 'fuel_floor'); RW.S3Maps.walls(b, 'fuel');
    b.spawn('base', 3.4, 20.5, 3); b.ent('fuel_fixture', 2.65, 20.5, { detail: 'lift' });
    for (const [flag, fuel, path] of [
      ['s3_v_red', 'red', [[31.6, 2.65], [31.6, 4], [30.8, 4], [30.8, 8.75], [24, 8.75], [24, 10.45]]],
      ['s3_v_yel', 'yellow', [[45, 9.35], [43.3, 9.35], [43.3, 13.5], [38.5, 13.5]]],
      ['s3_v_blk', 'black', [[32, 34.6], [32, 34.25], [34.4, 34.25], [34.4, 35.3], [46, 35.3], [46, 32.5]]]
    ]) b.ent('fuel_fixture', path[path.length - 1][0], path[path.length - 1][1], { detail: 'pipe', flag, fuel, path });
    for (const [order, x, y] of [[0, 41.3, 31.3], [1, 44, 31.3], [2, 46.7, 31.3], [3, 49.3, 31.3]]) {
      b.ent('fuel_fixture', x, y, { detail: 'lamp', order });
      if (f.s3_power) b.light(x, y - .4, 94, '#ffd79b');
    } b.exit(2, 17, .7, 8, 's3_base', 'under', { script: 's3_under_rise' });
    b.ent('hook_ring', 17.6, 20.4, { lx: 18.4, ly: 21 }); b.ent('hook_ring', 11.4, 19, { lx: 10.6, ly: 19.6 }); b.ent('hook_ring', 14.5, 27.4, { lx: 14.5, ly: 28.4 }); b.ent('hook_ring', 17.6, 25.4, { lx: 18.4, ly: 25.6 }); b.ent('chest', 15.2, 28.4, { id: 's3_shelf', item: 'heart_screw' });
    // 빨강 관: 엇갈린 벨트. 상자를 오른쪽으로 가는 벨트에 올려야 발판에 닿는다
    for (const [y, dir] of [[3, -1], [5, 1], [7, -1]]) { for (let x = 17; x < 30; x++) b.set(x, y, dir > 0 ? 'belt_e' : 'belt_w'); b.force(17, y, 13, 1, 52 * dir, 0, { belt: true }); }
    if (!f.s3_plate) b.ent('ironbox', 22.5, 10, { name: 'red_box' }); b.ent('s3_floorplate', 30.5, 5.5, { flag: 's3_plate' }); b.ent('gate', 31, 4.4, { name: 'gred', gw: 64, gh: 20, openIf: 's3_plate', art: 'gate_iron' }); b.rect(30, 2, 3, 2, 'fuel_floor'); b.ent('valve', 31.6, 2.9, { name: 'red', flag: 's3_v_red', script: 's3_valve' }); b.rect(32, 4, 1, 7, 'fuel_wall'); b.rect(29, 2, 1, 2, 'fuel_wall');
    // 노랑 관: 소각 로봇 둘, 태울 밧줄
    b.robot('burner', 42, 16, { key: 's3_under#furnace_west' }); b.robot('burner', 48, 20, { key: 's3_under#furnace_east' }); b.rect(42, 8, 6, 4, 'fuel_floor'); b.ent('gate', 45, 12.4, { name: 'gyel', gw: 192, gh: 20, openIf: 's3_rope', art: 'gate_iron' }); if (!f.s3_rope) b.ent('rope', 45, 14.4); else b.ent('fuel_fixture', 45, 14.3, { detail: 'cinders' }); b.ent('valve', 45, 9.6, { name: 'yellow', flag: 's3_v_yel', script: 's3_valve' }); b.ent('s3_envelopes', 51.9, 14.2, {}); look(b, 51.9, 14.65, null, { r: 10, label: '봉투 더미', script: 's3_letters' });
    // 검정 관: 병사 둘과 탐조등 하나
    b.robot('sentry', 18, 34, { key: 's3_under#lower_west', path: [[18, 34], [25, 34]] }); b.robot('sentry', 24, 39, { key: 's3_under#lower_east', path: [[25, 39.4], [18, 39.4]] }); b.robot('searchlight', 21.6, 41, { key: 's3_under#lower_searchlight', a0: -2.6, a1: -.9 }); b.ent('valve', 32, 35, { name: 'black', flag: 's3_v_blk', far: true, script: 's3_valve' });
    // 전원실
    b.ent('lever', 43, 32.6, { name: 'power', script: 's3_power', toggle: true }); b.prop('fuel_tank_black', 46, 32.6); b.prop('fuel_tank_red', 39, 32.6);
    for (const [x, y] of [[6, 18], [24, 17], [30, 24], [24, 4], [40, 14], [51, 22], [19, 32.6], [38, 32], [48, 37], [14, 27]]) b.light(x, y, 130, '#ffcf7a'); for (const [n, x, y] of [['barrel', 3.2, 24.4], ['crate', 18.6, 26.4], ['cargo_lift', 30, 16.8], ['fuel_tank_yellow', 38.4, 14], ['crate_s', 52, 24.2], ['barrel', 36.4, 40]]) b.prop(n, x, y); b.ent('chest', 31, 25.8, { id: 's3_hub', item: ['wet_shoes', 'army_ration'], bits: 30 });
  } });

  M.define('s3_incin', { name: '소각로 광장', w: 26, h: 20, music: 'greedy_earth', dark: .15, noSave: true, onRetry: 's3_incin_retry', start: w => RW.S3.fireStart(w), build(b, f) {
    b.fill('fuel_wall'); b.rect(2, 3, 22, 14, 'ash_floor'); b.rect(0, 7, 2, 3, 'ash_floor'); b.rect(24, 7, 2, 3, 'ash_floor'); b.rect(5, 13, 16, 1, 'harbor'); RW.S3Maps.walls(b, 'fuel'); b.spawn('west', 2.6, 8, 3); b.exit(0, 7, .8, 3, 's3_base', 'yard', { vis: G => G.flags.s3_fire_over || G.flags.hostile && !G.flags.titan_done }); b.exit(25.2, 7, .8, 3, 's3_port', 'west'); b.spawn('east', 23, 8, 2); b.spawn('fight', 6, 10, 3); b.trigger('incin', 6.4, 3, 17.4, 14, 's3_incin_enter', { if: G => !G.flags.s3_fire_over && (!G.flags.hostile || G.flags.titan_done) });
    if (!f.s3_fire_over && !(f.hostile && !f.titan_done)) for (const x of [.5, 25.4]) b.ent('barrier', x, 10, { gw: 28, gh: 96, art: 'gate_iron_v' }); for (const [x, y] of [[4, 3.8], [13, 3.4], [22, 3.8]]) { b.light(x, y, 160, '#ff9a4a'); } b.prop('incinerator', 13, 4.4, { solid: [-60, -30, 120, 30] }); b.prop(f.greedy_fire_done ? 'sluice_open' : 'sluice', 21.6, 13.6, { solid: null });
  } });

  M.define('s3_port', { name: '군항', w: 40, h: 26, music: 'base', onEnter: 's3_port_enter', onRetry: 's3_port_retry', start: w => RW.S3.portStart(w), build(b) {
    b.fill('harbor'); b.rect(0, 0, 40, 4, 'base_wall'); b.rect(0, 4, 40, 14, 'base_ground'); b.rect(17, 18, 5, 5, 'bridge_v', true); RW.S3Maps.walls(b, 'base'); b.spawn('west', 1.6, 8, 3); b.exit(0, 7, .8, 3, 's3_incin', 'east', { vis: G => !G.flags.hostile || G.flags.titan_done }); b.spawn('fight', 20, 15, 1); b.spawn('dock', 19, 17, 0);
    b.rect(21, 20, 3, 3, 'bridge_h', true); b.rect(24, 21, 3, 2, 'dock', true);
    b.ent('military_ferry', 26.6, 22.6, { mooringX: 21.4, mooringY: 21.8 });
    b.prop('crane', 7, 7);
    b.ent('look', 22.2, 21.7, { r: 16, label: '밧줄을 풀고 출항한다', script: 's3_board' });
    for (const [n, x, y] of [['crate', 4, 15.4], ['crate_s', 5.4, 16], ['barrel', 34, 6], ['crate', 36.4, 15], ['pipe', 12, 5], ['lantern', 15.6, 17], ['lantern', 23.4, 17]]) b.prop(n, x, y);
  } });
})(globalThis);
