// 7섹션 맵 1: 로봇이 없는 도시, 폐기장, 지도 밖
(function (g) {
  'use strict';
  const RW = g.RW, M = RW.Maps, T = 32;
  const look = (b, x, y, scene, o) => b.ent('look', x, y, Object.assign({ scene }, o));

  // 수중도시를 그대로 쓰되 로봇, 가게 주인, 렌즈, 나가는 길을 모두 걷어 낸다. 물소리만 남는다
  M.define('s7_empty', { name: '아무도 없는 도시', w: 56, h: 34, music: null, noAcid: true, start: w => { w.emit({ music: null }); if (!w.flag('s7_empty_seen')) { w.set('s7_empty_seen'); w.run('s7_empty_ev'); } }, build(b, f, G) {
    const src = RW.MAPS.s2_plaza; src.build.call({}, b, { s2_gone: true, met_track: true, acid_found: true }, G);
    const drain = b.ents.find(e => e.script === 's2_drain') || { x: 42.6 * T, y: 27 * T }; b.ents = []; b.exits = []; b.triggers = []; b.forces = [];
    let x0 = 99, y0 = 99, x1 = 0, y1 = 0; for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) if (/^glass/.test(b.get(x, y))) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const n = b.spawns.north; b.spawns = { start: { x: n.x, y: n.y + 24, dir: 0 }, up: { x: drain.x, y: drain.y + 48, dir: 0 } };
    look(b, 19, 7, 's7_empty_shop', { r: 14 }); look(b, 36, 7, 's7_empty_shop', { r: 14 }); look(b, 31.6, 29.2, 's7_empty_shop', { r: 14 }); look(b, 34.5, 25.9, 's7_empty_radio', { r: 12, label: '켜진 라디오' }); look(b, 21.5, 25.9, 's7_empty_look', { r: 12 });
    b.ents.push({ kind: 'look', x: drain.x, y: drain.y, script: 's7_empty_drain_ev', label: '배수구', r: 6 });
    b.ent('s7_shadow', (x0 + x1) / 2, (y0 + y1) / 2, { ex: x1 * T, ey: (y1 - 1) * T, dx: drain.x, dy: drain.y });
  } });

  // 버려진 세계의 물건들이 쌓인 곳. 가운데 빈터를 산들이 둘러싸고, 골목마다 어디서 본 물건이 있다
  M.define('s7_dump', { name: '폐기장', w: 48, h: 34, music: 'junkyard', dark: .3, onEnter: 's7_dump_ev', start: w => RW.S7.dumpStart(w), build(b, f, G) {
    b.fill('cave_top'); b.blob(25, 16, 11.5, 8, 'rubble', .12); b.blob(8, 8, 5, 4, 'rubble', .2); b.blob(41, 8, 5, 4.4, 'cave_floor', .2); b.blob(8, 26, 5.5, 4.4, 'cave_floor', .2); b.blob(40, 27, 5.4, 4, 'rubble', .2);
    for (const r of [[[8, 8], [18, 12]], [[41, 8], [33, 12]], [[8, 26], [18, 21]], [[40, 27], [32, 21]], [[8, 8], [8, 26]]]) b.road(r, 3, 'cave_floor_b', { keep: false }); b.road([[17, 16], [33, 16]], 3, 'stone_floor', { keep: false }); b.blob(25, 16, 3, 2, 'wood_floor', .1);
    b.rect(23, 20, 4, 11, 'cave_floor'); b.spawn('drain', 24.5, 28.4, 1); b.prop('drill_hole', 25, 30.4); const back = f.locked_world || !RW.MAPS.s2_plaza;
    b.exit(23.6, 29.9, 2.8, .8, back ? 's7_empty' : 's2_plaza', back ? 'up' : { x: 42.6 * T, y: 28.6 * T, dir: 0 });
    // 지난 세계의 조각들
    for (const [x, y] of [[7.2, 5.6], [10.6, 6.2]]) b.prop('door_measure', x, y); look(b, 7.2, 5.9, 'look_dump_door', { r: 8 });
    b.prop('bed', 41.4, 7.6); look(b, 41.4, 7.9, 'look_dump_blanket', { r: 18 }); b.prop('train_car', 7.6, 27.6); look(b, 7.6, 27.9, 'look_dump_boat', { r: 34 });
    for (const [n, x, y] of [['ruin_pillar', 5, 9.6], ['sign', 11.4, 9.4], ['ruin_block', 38.4, 10], ['windmill_1', 44, 10.6], ['minecart', 5.4, 24], ['well', 37.4, 28.6], ['machine', 42.6, 26], ['pipe', 41, 29.4], ['scarecrow', 11.6, 25], ['radio_table', 44.2, 7.2]]) if (RW.PROPS[n]) b.prop(n, x, y);
    for (const [x, y] of [[15.6, 13], [34.6, 13], [15.8, 19.4], [34.4, 19.6], [21, 8.8], [29.4, 8.8]]) b.prop('greedy_heap', x, y, { solid: [-40, -20, 80, 20] });
    // 뒤질 수 있는 더미. 잠긴 세계에는 부품을 줄 로봇이 없으니 모자란 것이 모두 여기서 나온다
    const rec = (G && G.record) || {}, lock = !!f.locked_world, heap = (n, x, y, item, cnt = 1) => b.ent('s7_heap', x, y, { n, item, cnt, art: 'greedy_arm_debris' });
    heap(1, 10.4, 11, 'hack_device'); heap(2, 38, 7, (rec.scrap_steps || 0) < 1 ? 'scrap_heart' : 'bent_plate'); heap(3, 11, 23, 'pressure_valve', lock ? 2 : 1); heap(4, 43, 28.6, lock ? 'heat_plate' : 'chicken_fried', lock ? 2 : 1); heap(5, 5.6, 6.6, lock ? 'fine_gear' : 'fine_gear', lock ? 2 : 1); heap(6, 37, 25.4, 'cheesecake', 2);
    b.robot('scrap', 25, 12.4); b.trigger('meet', 17, 9, 16, 13, 's7_scrap_meet_ev', { if: '!scrap_broken&!scrap_repaired' });
    // 잠긴 세계의 끝: 오두막 문
    if (f.locked_world && (f.scrap_broken || f.scrap_repaired)) { b.prop('door_measure', 25, 8.6); b.ent('look', 25, 8.9, { script: 's7_home_door', label: '오두막 문', r: 10 }); b.light(25, 8.4, 130, '#ffcf7a'); }
    b.caveFaces(); b.light(25, 14, 230, '#9fb4ff'); b.light(8, 7, 120, '#ffcf7a'); b.light(41, 8, 120, '#ffcf7a'); b.light(8, 26, 120, '#8fd8ff'); b.light(40, 27, 120, '#ff9a6a'); b.light(25, 28, 130, '#8fd8ff');
    b.scatter(['rock_v1', 'rock_v2', 'rock_v3', 'crate_s', 'can', 'pot', 'rock_s'], 26, { on: ['rubble', 'cave_floor', 'cave_floor_b'], gap: 2, area: [2, 2, 44, 24], opts: { solid: null } });
  } });

  // 지도 밖: 지난 맵의 가장자리 네 조각. 가장자리로 걸어 나가면 바닥 무늬가 같은 조각으로 이어진다
  M.define('s7_edge', { name: '지도 밖', w: 40, h: 24, music: 'glitch', noSave: true, onEnter: 's7_edge_ev', build(b, f) {
    b.fill('void');
    const R = { a: [1, 1, 16, 9, 'wood_floor'], b: [23, 1, 16, 9, 'forest'], c: [1, 14, 16, 9, 'sand'], d: [23, 14, 16, 9, 'stone_floor'] };
    for (const [x, y, w, h, t] of Object.values(R)) b.rect(x, y, w, h, t);
    b.rect(1, 1, 16, 2, 'wood_wall'); b.rect(23, 1, 16, 2, 'thicket'); b.rect(6, 14, 11, 3, 'sea'); b.rect(8, 3, 2, 4, 'sea'); b.rect(28, 14, 1, 9, 'pit'); b.rect(23, 14, 16, 1, 'cave_top'); b.rect(31, 3, 1, 7, 'pit');
    // 가장자리의 무늬가 실마리: 나무 마루 오른쪽 끝에는 풀, 숲 오른쪽 끝에는 모래, 모래 오른쪽 끝에는 돌
    const P = (n, x, y, h, t, to, tx, ty) => { b.rect(x, y, 1, h, t); b.trigger('warp' + n, x + (x % 22 === 16 ? .4 : 0), y, .6, h, 's7_warp', { once: false, to: [tx, ty], good: to }); };
    P(1, 16, 4, 2, 'forest', 1, 25, 6); P(2, 16, 7, 2, 'sand', 0, 3, 19); P(3, 38, 7, 2, 'sand', 1, 3, 19); P(4, 38, 4, 2, 'wood_floor', 0, 4, 6); P(5, 16, 18, 2, 'stone_floor', 1, 25, 18); P(6, 16, 21, 2, 'wood_floor', 0, 4, 6);
    b.spawn('in', 3, 6, 3); const port = RW.MAPS.s4_port; b.exit(.9, 7.6, .7, 1.8, port ? 's4_port' : 'cabin', port ? 's7_board' : 'door');
    if (!f.glitch_active) b.ent('s7_prop', 34, 19, { script: 's7_edge_take', label: '줍기', art: 'item_world_scrap', r: 6 });
    b.prop('door_measure', 36.6, 17); b.ent('look', 36.6, 17.3, { script: 's7_edge_home', label: '오두막 문', r: 8 });
    for (const [n, x, y] of [['bed', 4, 5.4], ['tree_a', 35, 5], ['tree_b', 26, 4.4], ['cups', 12, 4], ['barrel', 4, 16.4], ['sign', 26, 21], ['rock_l', 12, 21.6], ['pillar', 32, 21.6]]) if (RW.PROPS[n]) b.prop(n, x, y);
  } });
})(globalThis);
