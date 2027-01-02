// 4섹션 공장 편 맵 2: 로봇공장 창고와 천장 다리, 하역장
(function (g) {
  'use strict';
  const RW = g.RW, M = RW.Maps, look = RW.mapLook, H = RW.S4BMap;
  M.define('s4_fac_a', { name: '로봇공장 창고', w: 72, h: 46, music: 'factory', onEnter: 's4b_fac_enter', onRetry: 's4b_mischet_retry', start: w => RW.S4BFac.startA(w), update: (w, dt) => RW.S4BFac.updateA(w, dt), build(b, f) {
    const shy = H.shy(f), rope = !!f.s4_rope;
    b.fill('metal_wall');
    // 1 창고(왼쪽 아래)
    b.rect(2, 29, 29, 14, 'metal_floor'); b.rect(2, 35, 29, 3, 'metal_floor', true);
    // 2 천장 층(위쪽). 다리 밖은 아래로 내려다보이는 기계 바닥
    b.rect(3, 4, 57, 21, 'fac_deep'); const w2 = (x, y, w, h) => b.rect(x, y, w, h, 'metal_grate', true);
    w2(4, 19, 6, 5); w2(10, 20, 37, 2); w2(45, 13, 2, 9); w2(47, 12, 4, 2);                  // 짧은 길: 전등 여섯
    w2(6, 7, 2, 12); w2(6, 6, 9, 2); w2(18, 6, 8, 2); w2(29, 6, 9, 2); w2(41, 6, 14, 2); w2(53, 8, 2, 3); // 긴 길: 틈 셋, 전등 둘
    w2(31, 4, 4, 2); w2(50, 10, 8, 5); if (rope) { b.rect(30, 8, 2, 12, 'bridge_v', true); }           // 스파너의 줄다리는 두 길을 잇는다
    // 3 하역장(오른쪽 아래)과 그 앞뒤 통로
    b.rect(37, 29, 23, 14, 'metal_floor'); b.rect(31, 38, 6, 3, 'metal_floor', true); b.rect(60, 34, 12, 4, 'metal_floor', true);
    H.faces(b, 'metal_wall', 'metal');
    // 창고
    b.spawn('taxi', 4, 36, 3); b.exit(2, 34.6, .7, 3.6, 's4_port', 'taxi'); b.light(5, 34, 120, '#bfe6ff');
    for (const [x, y] of [[8, 32.6], [11, 32.6], [14, 32.6], [8, 41], [11, 41], [17, 41], [20, 41], [23, 32.6]]) H.prop(b, 'shelf_defect', x, y); b.prop('machine', 26, 42.4); b.prop('pipe', 19, 31);
    b.ent('crate', 13, 39.6, {}); b.ent('crate', 24.4, 40.4, { item: 'fine_gear' }); b.ent('chest', 28.6, 41, { id: 's4b_store', item: ['tornado_fries', 'fine_gear'], bits: 40 }); for (const x of [26.6, 27.6]) b.ent('crate', x, 39.4, {});
    b.trigger('phone', 9, 33, 4, 7, 's4b_phone'); b.robot('invisip', 20, 34, { key: 'invisip_c' }); b.ent('s4b_puddle', 17.4, 36.6, {}); b.ent('s4b_puddle', 22.6, 35, {});
    if (!shy) { H.lens(b, 17, 30, { ang: 1.57, swing: .6, if: '!repaired_invisip' }); b.ent('npc', 5.6, 41, { sprite: 'villager_a', name: 'porter', talk: 's4b_porter' }); }
    look(b, 6, 31, 's4b_look_plan', { r: 8, label: '안내도' }); b.prop('sign', 6, 30.8);
    b.ent('look', 27.4, 30.6, { r: 6, label: '사다리', script: 's4b_ladder_up' }); b.prop('pillar', 27.4, 30.5); b.light(27.4, 31, 90, '#ffd98a'); b.spawns.ladder = { x: 27.4 * 32, y: 32 * 32, dir: 0 };
    // 천장
    b.spawn('ceiling', 5.4, 21, 3); b.ent('look', 4.6, 20, { label: '사다리 내려가기', script: 's4b_ladder_down' }); b.ent('sign', 8.6, 19.6, { scene: 's4_ceiling', label: '작업 수칙' });
    for (const [n, x, y] of [[0, 14, 21], [1, 20, 21], [2, 26, 21], [3, 36, 21], [4, 41, 21], [5, 46, 17], [6, 11, 7], [7, 46, 7]]) b.ent('s4b_lamp', x, y, { name: 'L' + n, id: 'L' + n });
    if (RW.Things.has('hook_ring')) for (const x of [18.6, 29.6, 41.6]) b.ent('hook_ring', x, 7.3, { lx: x + .3, ly: 7 });
    b.ent('chest', 33, 5, { id: 's4b_ceiling', item: ['typhoon_potato', 'bearing'], bits: 60 });
    for (const [n, x, y] of [['press', 16, 14], ['paint_booth', 24, 13], ['press', 38, 14], ['machine', 20, 25.4], ['machine', 34, 25.4], ['press', 56, 21], ['crate', 42, 11], ['crate', 43.2, 11.2], ['shelf_defect', 12, 13]]) b.prop(n, x, y, { solid: null });
    b.ent('s4b_eye', 17, 16.6, { name: 'a' }); b.ent('s4b_eye', 34, 16.6, { name: 'b' }); b.ent('s4b_eye', 41, 17.4, { name: 'c' }); b.ent('s4b_eye', 22, 11, { name: 'd' });
    if (!shy) { b.ent('s4b_below', 53, 17.4, { sprite: 'villager_a', dir: 3 }); b.ent('s4b_below', 55, 17.4, { sprite: 'villager_b', dir: 2 }); }
    b.trigger('fall', 55, 10, 3, 5, 's4b_fall', { if: '!s4_caught' }); b.ent('look', 56.6, 12, { when: 's4_caught', label: '미끄러운 사다리', script: 's4b_slide' });
    // 하역장: 미스칩의 무대. 벨트 둘과 상자, 벽의 사유서 셋
    b.rect(39, 30, 1, 8, 'belt_s'); b.rect(57, 30, 1, 3, 'belt_s'); H.prop(b, 'cushion', 49, 37.4); for (const [x, y] of [[43, 33], [54, 40], [43.4, 41]]) b.prop('crate', x, y); b.prop('barrel', 53, 32.6);
    for (const x of [46, 48.4, 50.8]) { H.prop(b, 'reason_paper', x, 30); look(b, x, 30.2, 'look_s4_reason', { r: 6, label: '벽의 종이' }); }
    b.spawns.dock = { x: 49 * 32, y: 37 * 32, dir: 1 }; b.robot('mischet', 49, 32.6); if (!shy && !f.broke_mischet) b.ent('npc', 53.4, 37.4, { sprite: 'skilder', name: 'skilder', talk: 's4b_skilder_dock', if: 's4_caught' });
    b.ent('gate', 36.5, 41, { gw: 32, gh: 96, art: 'gate_iron_v', openIf: 's4_caught' }); b.ent('gate', 60.5, 38, { gw: 32, gh: 128, art: 'gate_iron_v', openIf: G => G.flags.repaired_mischet || G.flags.broke_mischet, scene: 's4b_look_dockgate' });
    b.exit(71.2, 34, .8, 4, 's4_fac_b', 'west'); b.spawn('east', 69, 35.6, 2); for (const [x, y] of [[41, 31], [57, 41], [65, 34], [49, 30]]) b.light(x, y, 110, '#ffd98a'); look(b, 65, 34.2, 's4b_look_window', { r: 10, label: '유리창' });
  } });
})(globalThis);
