// 4섹션 공장 편 맵 3: 생산동, 스킬더의 사무실, 짐칸 벨트, 조립실, 차단기실, 불량품 창고, 톱니 설비실
(function (g) {
  'use strict';
  const RW = g.RW, M = RW.Maps, look = RW.mapLook, H = RW.S4BMap;
  // 열 군데 장난 자리(칸)
  H.PRANKS = [[52.5, 19], [56, 18.4], [60, 19.6], [64, 18.6], [66.4, 22], [62, 23.6], [58, 22.4], [54, 24.6], [60, 27], [65, 27.4]];
  // 벨트: 상자가 지나는 점들(칸). 갈림길은 J1(34,22), J2(46,22)
  H.BELT = { start: [20.5, 22.5], j1: [34.5, 22.5], j2: [46.5, 22.5], paint: [[34.5, 14.5], [46.5, 14.5], [46.5, 22.5]], shred1: [[34.5, 31.5]], shred2: [[46.5, 31.5], [38.5, 31.5]], loop: [[46.5, 35.5], [20.5, 35.5], [20.5, 22.5]], out: [[51.5, 22.5]] };
  M.define('s4_fac_b', { name: '로봇공장 생산동', w: 72, h: 46, music: 'factory', move: 's4b_fac', onEnter: 's4b_facb_enter', start: w => RW.S4BFac.startB(w), update: (w, dt) => RW.S4BFac.updateB(w, dt), build(b, f) {
    const shy = H.shy(f), noSk = shy || f.broke_mischet, done = !!f.blackout_done, B = H.BELT;
    b.fill('metal_wall');
    b.rect(2, 19, 15, 8, 'metal_floor'); b.rect(2, 7, 13, 9, 'carpet'); b.rect(7, 16, 3, 3, 'metal_floor', true);      // 앞마당, 사무실
    b.rect(15, 7, 43, 3, 'metal_floor', true);                                                                       // 견학 복도
    b.rect(16, 11, 17, 2, 'belt_e');                                                                                  // 새 로봇이 줄지어 가는 벨트(창 너머)
    b.rect(17, 20, 7, 5, 'metal_floor'); b.rect(4, 27, 3, 9, 'metal_floor', true); b.rect(2, 36, 15, 8, 'metal_floor'); // 상자 타는 곳, 창고로 가는 길, 불량품 창고
    b.rect(50, 17, 19, 13, 'metal_floor'); b.rect(60, 30, 3, 3, 'metal_floor', true); b.rect(56, 33, 11, 8, 'metal_floor'); // 조립실, 차단기실
    b.rect(58, 2, 5, 15, 'metal_floor', true); b.rect(17, 39, 39, 3, 'metal_floor', true);                                // 직통문 복도, 톱니 설비실
    const belt = (pts, from) => { let [x, y] = from; for (const [q, r] of pts) { const h = r === y, t = h ? (q > x ? 'belt_e' : 'belt_w') : r > y ? 'belt_s' : 'belt_n', n = Math.abs(h ? q - x : r - y); for (let i = 0; i <= n; i++) { const X = Math.floor(x + (h ? Math.sign(q - x) * i : 0)), Y = Math.floor(y + (h ? 0 : Math.sign(r - y) * i)); if (b.get(X, Y) !== 'metal_floor') b.set(X, Y, t); } x = q; y = r; } };
    belt([B.j1, B.j2, ...B.out], B.start); belt(B.paint, B.j1); belt(B.shred1, B.j1); belt(B.shred2, B.j2); belt(B.loop, B.j2);
    H.faces(b, 'metal_wall', 'metal');
    // 앞마당
    b.spawn('west', 3, 22, 3); b.spawn('misroom', 53, 8.6, 2); b.exit(2, 20, .7, 5, 's4_fac_a', 'east'); b.ent('sign', 11, 20, { scene: 's4b_sign_hall', label: '견학 순서' }); b.prop('barrel', 15.6, 20); b.light(8, 20, 110, '#ffd98a');
    if (!noSk) b.ent('s4b_crate', 20.5, 23.2, {}); H.prop(b, 'press', 19.6, 20.8); look(b, 17.8, 24, 's4_crate', { r: 6, label: '꼬리표 설명' });
    b.prop('paint_booth', 40, 14.4, { solid: null }); b.prop('shredder', 34.5, 33.2, { solid: null }); b.prop('press', 40, 27, { solid: null }); b.light(40, 14, 130, '#ffe27a'); b.light(34, 31, 90, '#ff7a5a'); b.light(46, 22, 90, '#bfe6ff'); b.light(34, 22, 90, '#bfe6ff'); b.light(20, 22, 110, '#ffd98a');
    // 사무실
    H.prop(b, 'desk_skilder', 6, 10.4); b.prop('grandpa_desk', 12, 9); look(b, 12, 9.2, 's4b_look_ledger', { r: 10, label: '공장 원장', script: 's4b_ledger' }); H.prop(b, 'reason_paper', 9, 8.2); look(b, 9, 8.4, 's4b_look_frame', { r: 4, label: '액자' }); b.light(8, 11, 150, '#ffe2b0');
    if (!noSk) b.ent('npc', 6, 11.6, { sprite: 'skilder', name: 'skilder', talk: 's4b_skilder' }); else look(b, 6, 11, 's4b_look_empty_desk', { r: 12, label: '빈 책상' });
    // 견학 복도: 창 너머로 새 로봇들. 옥상 계단은 잠겨 있다
    for (let i = 0; i < 6; i++) b.ent('s4b_newbot', 17 + i * 2.6, 12.2, { n: i }); look(b, 24, 9.8, 's4b_look_newbots', { r: 60, label: '창 너머' });
    look(b, 40, 7.6, 's4b_look_roof', { r: 8, label: '옥상 계단' }); b.prop('gate_iron', 40, 7.4, { solid: null }); b.prop('planter', 30, 7.6); b.prop('planter', 50, 7.6); b.light(24, 8, 120, '#bfe6ff'); b.light(50, 8, 100, '#bfe6ff');
    b.ent('gate', 57.5, 10, { gw: 32, gh: 96, art: 'gate_iron_v', openIf: 'blackout_done', scene: 's4b_look_staffdoor' });
    // 조립실
    b.spawns.belt = { x: 52.4 * 32, y: 23.6 * 32, dir: 3 }; for (const [x, y] of [[54, 21.4], [62, 21.6], [57, 26], [63.6, 25.4]]) H.prop(b, 'press', x, y, { solid: [-40, -16, 80, 16] });
    H.PRANKS.forEach(([x, y], i) => b.ent('s4b_prank', x, y, { i })); if (!noSk) b.ent('npc', 53, 27.8, { sprite: 'mischet', name: 'mischet', talk: 's4b_mischet_plan', if: 'repaired_mischet' });
    if (!done) for (const [x, y] of [[55.4, 20.6], [61, 25], [66.6, 20]]) b.ent('s4b_worker', x, y, {});
    if (!noSk) { H.lens(b, 51.4, 17.4, { ang: 1.2, swing: .5, if: '!painted' }); H.lens(b, 67.6, 17.4, { ang: 1.9, swing: .5, if: '!painted' }); }
    for (const [x, y] of [[53, 18], [60, 18], [66, 18], [60, 28]]) b.light(x, y, 120, '#ffd98a');
    // 차단기실과 직통문
    H.prop(b, 'breaker', 61.5, 35); b.ent('s4b_breaker', 61.5, 35.2, {}); b.prop('pipe', 57.4, 34.8); b.prop('machine', 64.4, 41); b.ent('chest', 57.4, 40, { id: 's4b_breaker', item: ['pizza_ration'], bits: 40 }); b.light(61.5, 35, 100, '#ff7a5a');
    b.ent('gate', 60.5, 6, { gw: 160, gh: 26, art: 'space_door', openIf: G => !!(G.flags.s4_power_off || G.flags.blackout_done), scene: 's4b_look_spacedoor' }); b.exit(58, 2, 5, 1, null, null, { script: 's4b_leave' }); b.spawn('space', 60, 4, 0); b.light(60.5, 4, 150, '#bfe6ff');
    if (!done && f.has_phone && f.repaired_mischet && !shy && !f.broke_track && RW.SPRITES.track) b.ent('npc', 62, 8, { sprite: 'track', name: 'track', talk: 's4b_track_door' });
    // 불량품 창고: 전커의 부품들, 어린이 작업대
    for (const [x, y] of [[4, 38.4], [7, 38.4], [10, 38.4]]) H.prop(b, 'shelf_defect', x, y); look(b, 4, 38.6, 's4b_tag_1', { r: 6, script: 's4b_tag', n: 1, label: '왼팔 상자' }); look(b, 7, 38.6, 's4b_tag_2', { r: 6, script: 's4b_tag', n: 2, label: '오른팔 상자' }); look(b, 10, 38.6, 's4b_tag_3', { r: 6, script: 's4b_tag', n: 3, label: '눈 상자' });
    H.prop(b, 'kid_bench', 14, 38.4); look(b, 14, 38.6, 'junker_bench', { r: 10, label: '낮은 작업대', script: 's4b_kidbench' }); b.ent('crate', 3.4, 43, {}); b.ent('crate', 4.6, 43.2, { item: 'odd_eye' }); b.ent('chest', 13.6, 43, { id: 's4b_defect', item: ['fine_gear', 'salad_ration'], bits: 30 }); b.light(9, 40, 130, '#ffcf7a'); b.prop('barrel', 2.8, 40);
    // 톱니 설비실: 스킬더가 없는 여행에서만 열린다
    b.ent('gate', 17.5, 42, { gw: 32, gh: 96, art: 'gate_iron_v', openIf: G => !!(G.flags.broke_mischet || G.flags.hostile || G.flags.blackout_done), scene: 's4b_look_geardoor' }); b.trigger('gears', 18, 39, 3, 3, 's4b_gear_room', { if: G => G.flags.broke_mischet || G.flags.hostile });
    [25, 32, 39, 46].forEach((x, i) => b.ent('s4b_gear', x, 40.8, { n: i })); if (noSk && !f.has_glasses) b.ent('chest', 53, 40.4, { id: 's4b_glasses', item: 'smart_glasses' }); b.light(21, 40, 80, '#ff9a5a'); b.light(36, 40, 90, '#ff9a5a'); b.light(52, 40, 90, '#ffd98a');
  } });
})(globalThis);
