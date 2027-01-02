// 1장 새 지도 시험판: 1구역 산길, 2구역 골짜기. 이 파일은 시험판에서만 부른다(개발판과 공개판의 'forest'는 그대로다).
// 좌표는 설계 문서의 평면도와 같은 칸이다. 자리를 옮기려면 아래 숫자만 고친다.
(function (g) {
  'use strict';
  const RW = g.RW, M = RW.Maps, X = RW.Scripts, U = RW.U, T = RW.TILE, look = RW.mapLook, note = RW.mapNote;
  const WOODS = ['tree_pine', 'tree_pine_b', 'tree_a', 'tree_b', 'tree_pine_c', 'tree_pine_d', 'tree_a', 'tree_b'];
  const P = RW.TRIAL = {
    size: [184, 82],
    yard: [16, 14, 9, 6], cabin: [15.5, 11.6], lookout: [41, 19, 5, 4], breadRock: [17, 37, 5, 4],
    high: [0, 0, 47, 28], step: [24, 28, 4],                       // 3층 땅과 내려가는 계단
    upper: [[16, 14], [32, 14], [40, 20], [28, 25], [26, 27]], lower: [[25.5, 31], [17, 36], [28, 43], [46, 42], [58, 32], [72, 26]],
    west: [70, 19, 15, 15], east: [100, 18, 14, 30],               // 골짜기 양쪽 기슭(2층)
    floor: [85, 8, 15, 46], river: [91, 8, 3, 68], deep: [85, 54, 15, 22], ford: [91, 35, 3, 2],
    bridge: [85, 25, 15, 3], climb: [100, 41, 3, 3],
    wake: [88.4, 30.6], bioment: [107.6, 41.8], tree: [110.6, 42.4], out: [[112, 33], [140, 34]],
  };

  M.define('forest', { name: '산길에서 옛터까지', jumpPriority: true, w: P.size[0], h: P.size[1], music: 'forest', bush: 'forest', onEnter: 'forest_enter', build(b, f) {
    b.fill('thicket'); b.raise(0, 0, b.w, b.h, 2);
    // ---- 1구역: 높은 산마루(3층) ----
    b.raise(...P.high, 3, { face: 'forest_cliff' });
    b.blob(...P.yard, 'grass', .1); b.road(P.upper, 4.2, 'forest', { keep: false }); b.blob(...P.lookout, 'grass', .1);
    b.road(P.lower, 4.6, 'forest', { keep: false }); b.blob(...P.breadRock, 'grass', .12); b.rect(23, 29, 6, 3, 'forest');
    b.rect(P.step[0], P.step[1] - 2, P.step[2], 2, 'forest'); b.stairs(P.step[0], P.step[1], P.step[2], 1);
    // ---- 2구역: 골짜기 ----
    b.rect(...P.west, 'grass'); b.rect(...P.east, 'grass');
    b.raise(...P.floor, 0, { t: 'forest' }); b.raise(...P.deep, 0, { t: 'water' }); b.rect(...P.river, 'water'); b.rect(...P.ford, 'stone_floor', true);
    b.road(P.out, 5, 'grass', { keep: false }); const [cx, cy, cw, ch] = P.climb; b.stairsH(cx, cy, cw, ch); 
    // 바위벽: 골짜기 양옆과 계단 둘레. 계단 앞은 비운다
    const [fx, fy, fw, fh] = P.floor; b.rect(cx, cy - 3, cw, 3, 'cliff_base'); b.rect(cx, cy + ch, cw, 4, 'cliff_base');
    b.each(fx, fy + 2, 1, fh - 2, (n, i, j) => b.set(i, j, 'cliff_face')); b.each(fx + fw - 1, fy + 2, 1, fh - 2, (n, i, j) => { if (!(j >= cy && j < cy + ch)) b.set(i, j, 'cliff_base'); });
    // 길
    const land = { not: ['water', 'stone_floor', 'thicket', 'cliff_base'] }; b.each(P.bridge[0], P.bridge[1] - 1, P.bridge[2], P.bridge[3] + 4, n => { b.keep[n] = 1; });
    b.road(P.upper, 2, 'forest_path', land); b.road(P.lower, 2, 'forest_path', land); b.road([[70, 26.5], [85, 26.5]], 2.2, 'forest_path', land); b.road([[100, 26.5], [107, 29], [114, 33.5], [140, 34]], 2.2, 'forest_path', land); b.road([[103, 42.5], [107, 40], [110, 33]], 2, 'forest_path', land);
    b.road([[88, 30], [88.5, 36], [96, 36], [97, 42.5], [100, 42.5]], 1.8, 'dirt_rough' in RW.TileKinds ? 'dirt_rough' : 'path', land);
    // ---- 구 숲 시설 호환 구역 (학교·방앗간·선로·과수원·연못·키 재는 나무) ----
    const mill = !!(f.mill_sluice && f.cut_milljam), WET = ['water', 'lily'];
    const ford = (x, y, w, h, t) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (WET.includes(b.get(i, j))) b.set(i, j, t); };
    b.raise(4, 29, 78, 51, 0, { t: 'forest' });
    b.raise(4, 46, 22, 12, 2, { face: 'cliff' });
    b.stairs(20, 58, 3, 2); b.rect(26, 47, 6, 7, 'forest'); b.stairsH(26, 50, 2, 2); b.rect(28, 50, 3, 2, 'forest_path');
    b.rect(22, 28, 8, 6, 'grass'); b.stairs(24, 28, 4, 3);
    b.road([[26, 30], [26, 55], [43, 55], [70, 55], [74, 30], [74, 26]], 4, 'forest', { keep: false });
    b.rect(4, 46, 22, 12, 'grass'); b.blob(15, 71, 12, 7.5, 'grass'); b.blob(43, 56, 10.5, 7.5, 'grass');
    b.blob(47.4, 70, 6.6, 4.8, 'forest'); b.blob(73, 60, 9, 6.4, 'forest'); b.blob(74, 45.5, 8, 4.6, 'grass');
    b.blob(24, 35, 11, 5.6, 'grass', .1); b.rect(43, 35, 18, 4, 'grass');
    b.rect(61, 24, 20, 14, 'grass'); b.raise(61, 24, 20, 14, 1); b.stairsH(60, 24, 1, 3); b.stairsH(60, 31, 1, 2); b.raise(81, 29, 1, 5, 2); b.stairsH(80, 31, 1, 3);
    b.blob(71, 13, 11, 6.4, 'grass', .1); b.rect(62, 14, 19, 6, 'grass'); b.rect(69, 10, 2, 10, 'water'); b.each(59, 5, 25, 16, (n, i, j) => { if (j <= 19 && i <= 83 && b.ground[n] !== 'thicket') { b.lvl[n] = 3; b.face[n] = 'cliff'; } });
    b.rect(61, 22, 8, 2, 'grass'); b.rect(71, 22, 10, 2, 'grass'); b.raise(61, 22, 20, 2, 1);
    if (mill) b.ladder(76, 20, 3);
    b.blob(70, 25.6, 3.4, 2, 'water', .1); b.road([[67.5, 27], [64, 30], [63.6, 38], [62.4, 45], [59.6, 51], [58.4, 58], [54, 64], [44, 64.6], [32, 66.4], [24, 70.5], [17, 73]], 2.6, 'water', { wob: .7, keep: false });
    b.blob(14, 73, 7.4, 3.8, 'water', .18); b.road([[10, 73], [0, 75]], 2.4, 'water', { keep: false });
    ford(56, 56, 6, 3, 'bridge_h'); b.rect(44, 63, 3, 3, 'bridge_v', true);
    for (let y = 60; y < 69; y++) for (let x = 44; x < 47; x++) if (b.get(x, y) === 'water') b.set(x, y, 'bridge_v');
    if (mill) for (const x of [18, 20, 22]) ford(x, 69, 2, 6, 'stone_floor');
    if (mill) ford(9, 75, 12, 2, 'stone_floor');
    b.raise(43, 35, 18, 4, 1); b.each(35, 33, 8, 8, (n, i, j) => { if (b.ground[n] === 'thicket') b.set(i, j, 'forest'); });
    b.deck('trestle', 35, 36, 8, 2, 1, 'h', 'deck_rail_h');
    const [dx, dy, dw, dh] = P.bridge; b.deck('valley', dx, dy, dw, dh, 2, 'h');
    // 난간: 난간이 있는 곳으로는 뛰어내리지 못한다
    const rail = (x, from, to) => { for (let y = from; y < to; y++) { const q = y * b.w + x; if (y >= dy && y < dy + dh || b.link[q]) continue; b.nodrop[q] = 1; b.prop('fence_v', x + .5, y + 1, { solid: null }); } };
    rail(dx - 1, P.west[1], P.west[1] + P.west[3]); rail(dx + dw, P.east[1], cy - 3);

    // ---- 오두막 마당 ----
    const [hx, hy] = P.cabin; b.prop('cabin_ext', hx, hy); b.exit(hx - .6, hy, 1, .7, 'cabin', 'door'); b.spawn('cabin', hx - .5, hy + 1.3, 0); b.road([[hx, hy + 1], [hx, 14], [22, 14]], 1.8, 'path', land);
    b.prop('grave', 10.5, 12.4); look(b, 10.6, 12.6, 'look_grave', { r: 6 });
    b.prop('well_old', 20.6, 12.6); note(b, 20.6, 13, '두레박 줄에 매듭이 넷. 아버지가 하나 묶고, 아론이 자랄 때마다 하나씩 늘렸다. 넷째 매듭은 혼자 묶었다.', { r: 12 });
    b.prop('woodpile', 12, 17.6); b.ent('bench', 18.8, 17.6, {});
    // ---- 전망 바위, 빵 바위 ----
    b.prop('rock_l', 43, 18.4); note(b, 43, 18.8, '나무 사이로 골짜기가 보인다. 다리 하나가 이쪽과 저쪽을 잇고 있다.', { r: 14 }); b.trigger('view', 37.5, 15, 8, 8, 'trial_view');
    b.prop('rock_flat', 16, 37); look(b, 16, 37.4, 'look_rock', { when: '!met_bioment', r: 10 }); look(b, 16, 37.4, 'look_rock2', { when: 'met_bioment', r: 10 });
    b.prop('log', 50, 39.6); b.prop('rock_moss', 33, 43.6);
    // ---- 골짜기 바닥 ----
    b.prop('waterfall', 92.5, 10.6, { solid: null }); note(b, 90.4, 13, '폭포 소리에 말소리가 묻힌다. 물은 다리 밑을 지나 남쪽으로 흐른다.', { r: 10 });
    for (const [n, x, y] of [['rock_l', 87, 17], ['rock_moss', 97, 20], ['log', 96.6, 48], ['rock_s', 87, 47], ['rock_moss', 88, 51]]) b.prop(n, x, y);
    note(b, 92.5, 52.6, '여기부터 물이 깊다. 걸어서는 더 내려갈 수 없다.', { r: 60 });
    b.ent('npc', 97, 31, { id: 'crumb', sprite: 'clod', label: '살펴보기', talk: 'trial_clod' });
    // ---- 만남 ----
    b.trigger('meet', 91.5, dy, 3, dh, 'trial_meet', { if: '!trial_fell&!met_bioment', once: false });
    b.trigger('wake', cx + cw, cy - .5, 2, ch + 1, 'trial_bread', { if: 'trial_fell&!met_bioment', once: false });
    b.prop('tree_big', ...P.tree); 
    b.prop('ruin_school', 23, 34.6); b.exit(22.4, 34.6, 1.2, .6, 'school', 'door'); b.spawn('school', 22.5, 35.9, 0);
    if (f.school_picnic) { b.raise(16, 29, 4, 3, 2, { t: 'flowers', face: 'cliff' }); b.ladder(18, 32, 2); b.ent('chest', 17, 30.6, { id: 'picnic', item: ['cream_bread', 'round_stone'], bits: 15 }); }
    for (let x = 31; x < 61; x++) if (x < 35 || x > 42) b.deco(x, 36, x % 13 === 7 ? 'rail_broken' : 'rail_old_h');
    b.ent('railcar', 33.5, 36.8, { name: 'car', done: 'rail_open', if2: 'rail_switch', bad: [[47.5, 36.8]], good: [[52, 36.8], [58.4, 36.8]] });
    if (!f.rail_open) b.ent('crack_rock', 60.4, 37, { flag: 'rail_open', gw: 40, gh: 120, scene: 'crack_need', art: 'rock_l' });
    b.stairs(54, 39, 2, 1); b.rect(52, 40, 6, 5, 'forest'); b.ent('railswitch', 56.6, 42, { flag: 'rail_switch' });
    b.rect(5, 60, 10, 6, 'grass'); b.rect(15, 60, 1, 7, 'water'); b.rect(16, 62, 4, 4, 'grass'); b.rect(19, 60, 6, 6, 'grass'); b.rect(8, 66, 7, 3, 'thicket'); b.each(4, 57, 11, 1, n => { b.nodrop[n] = 1; });
    b.ent('push_rock', 18.5, 64.5, { id: 'nook', flag: 'nook_fill' });
    b.ent('chest', 6, 64.4, { id: 'nook', item: ['bicycle_bell', 'round_stone'], bits: 12 });
    if (f.repaired_dinosor) b.ent('chest', 17, 11.4, { id: 'fossil', item: ['heart_screw', 'bent_plate'], bits: 20 });
    b.prop('stump', 17.2, 66.6); look(b, 17.2, 66.9, null, { label: '앉아서 돌 되돌리기', script: 'rock_reset' });
    b.rect(25, 10, 5, 3, 'forest'); b.ent('crack_rock', 28.4, 11.4, { flag: 'kiln_open', gw: 46, gh: 100, art: 'rock_l' });
    if (f.nook_fill) { const [i, j] = String(f.nook_fill).split(',').map(Number); if (b.get(i, j) === 'water') b.set(i, j, 'stone_floor'); }
    if (f.nook_ladder) b.ladder(10, 58, 2);
    b.ent('mill_watch', 76, 28.6, { block: { x: 73.7 * 32, y: 26.6 * 32, w: 148, h: 62 } });
    b.exit(75.4, 28.5, 1.2, .6, 'mill', 'door'); b.spawn('mill', 75.5, 29.9, 0);
    if (!f.cut_milljam) b.ent('crate', 71.4, 28.6, { id: 'milljam', hp: 2, art: 'log' });
    b.ent('lever', 66.4, 26.8, { flag: 'mill_sluice', script: 'mill_lever' });
    ford(62, 31, 5, 2, 'bridge_h'); ford(61, 36, 6, 2, 'bridge_h');
    b.each(61, 37, 21, 1, n => { b.nodrop[n] = 1; }); for (let x = 67; x < 81; x += 1) b.prop('fence_h', x + .5, 37.8); b.rect(81, 37, 1, 14, 'thicket');
    b.ent('chest', 78, 11, { id: 'lookout', item: ['cream_bread', 'helmet'], bits: 20 });
    b.ent('chest', 9.4, 77, { id: 'pond', item: ['milk', 'pot_lid'], bits: 6 });
    b.rect(72, 49, 4, 7, 'forest'); b.rect(60, 50, 12, 3, 'thicket'); b.rect(76, 50, 6, 3, 'thicket');
    b.ent('gate', 74, 52.4, { name: 'swollen', gw: 136, gh: 20, openIf: 'forest_gate', scene: 'look_doorlock', art: 'gate' });
    b.ent('chest', 79, 44.6, { id: 'swollen', item: ['rubber_belt', 'bio_candy', 'bio_candy'], bits: 30 });
    if (f.forest_gate) { for (let j = 44; j < 47; j++) for (let i = 60; i < 68; i++) if (b.get(i, j) === 'thicket') b.set(i, j, 'grass'); ford(60, 44, 6, 3, 'bridge_h'); b.road([[60, 45], [53, 43]], 2.6, 'forest', { keep: false, not: ['bridge_h'] }); }
    b.blob(70, 73, 10, 4.4, 'forest', .16); b.road([[71, 64], [70, 71]], 2, 'forest', { keep: false });
    b.prop('tree_big', 70, 73);
    b.trigger('bioment', 34, 49, 17, 13, 'forest_bioment', { if: '!met_bioment' });
    b.rect(47, 0, 7, 8, 'forest'); b.trigger('bioment_north', 46, 1, 9, 6, 'forest_bioment', { if: '!met_bioment' });
    RW.TRIAL3.build(b, f, land); // 3구역
    b.exit(47, 0, 7, .9, 'village', 'south', { if: 'met_bioment', deny: 'forest_bioment' });
    if (f.repaired_secon) b.road([[155, 22], [162, 18], [169, 23], [165, 34]], 1.5, 'path', { only: ['forest', 'leaves', 'grass'] });
    if (f.broke_secon) b.prop('log', 162, 23, { solid: null });
    if (f.repaired_dinosor) b.blob(137, 13, 3.5, 2, 'flowers', .3);
    if (f.broke_dinosor) b.blob(137, 13, 3.5, 2, 'soil', .3);

    b.recolor('forest', 'forest_moss', .3, 5); b.recolor('forest', 'forest_roots', .2, 21); b.recolor('grass', 'grass_b', .3, 9); b.recolor('grass', 'grass_c', .22, 13);
    b.finish('forest'); b.tufts('tallgrass', .34, ['grass', 'grass_b']); b.tufts('forest_tallgrass', .32, ['forest', 'forest_moss']);
    b.scatter('bush', 16, { ent: {}, gap: 1.9 }); b.scatter(['rock_s', 'rock_s2', 'mushroom', 'rock_v2', 'stump'], 30, { gap: 1.9 }); b.scatter(['lupine'], 12, { on: ['grass', 'grass_b', 'grass_c'], gap: 1.6 }); b.plant(WOODS);
  } });

  // ---- 대사. 만남(trial_meet_a, b)은 기존 대사를 두 자리에 맞게 나누어 적었고 나머지는 새로 썼다 ----
  const D = RW.DIALOGUE;
  Object.assign(D, RW.parseScenes(`
#trial_meet_a
로|인간.
-|도망치고 싶었다. 두려웠다. 그러나 다리가 움직이지 않았다.
#trial_meet_b
-|…….
어|주인님, 주인님! 눈 좀 떠 봐요.|if=acid_repaired
-|이마가 차갑다. 젖은 수건이다. 누가 짜다 말았는지 귀로 물이 흘러든다.|if=!acid_repaired
#trial_up
-|머리 위에 다리가 있다. 저기서 떨어진 것이다. 로봇은 보이지 않는다.
-|강 건너 동쪽 절벽에 계단이 있다.
#trial_clod
-|흙 한 줌이 혼자 기어간다. 빵 부스러기를 하나씩 모아 품는다. 이쪽은 쳐다보지도 않는다.
#trial_again
-|시험판의 진행을 지우고 처음부터 다시 시작합니다. 공개판의 저장은 그대로입니다.
>다시 시작한다|set=trial_restart
>그만둔다
`));

  // ---- 사건 ----
  X.trial_view = function* (w) { const [dx, dy, dw] = P.bridge; yield .2; w.look((dx + dw / 2) * T, (dy + 1) * T); yield 2.6; w.camTo = null; yield .8; };
  X.trial_meet = function* (w) {
    const p = w.player, [dx, dy, dw, dh] = P.bridge, y = (dy + dh / 2) * T, b = w.add({ kind: 'npc', sprite: 'bioment', name: 'bioment', x: (dx + dw + 1.5) * T, y, talk: null, lv: 2 });
    p.dir = 3; w.look(p.x + 60, y - 20); yield .4; yield* w.walk(b, p.x + 96, y, 85, 4); b.dir = 2; yield { say: 'trial_meet_a' };
    // 뒤로 물러서다 난간 너머로 떨어진다
    const a = { x: p.x, y: p.y }, back = a.x - 40, land = { x: P.wake[0] * T, y: P.wake[1] * T }; let t = 0; w.sfx('fall');
    yield () => { t += RW.DT; const k = Math.min(1, t / .5); p.x = U.lerp(a.x, back, k); p.stride += 60 * RW.DT; p.sceneTilt = -.5 * k; return k >= 1; };
    w.camTo = null; t = 0;
    yield () => { t += RW.DT; const k = Math.min(1, t / .55); p.x = U.lerp(back, land.x, k); p.y = U.lerp(a.y, land.y, k * k); p.z = Math.sin(k * Math.PI) * 14 + .01; p.sceneTilt = -.5 - .8 * k; if (k > .6) w.fade = 1; return k >= 1; };
    p.z = 0; p.lv = 0; p.safe = { x: p.x, y: p.y }; RW.Levels.sync(w, 0); w.sfx('land'); w.kick(4); w.remove(b); if (w.acid) Object.assign(w.acid, { x: p.x + 30, y: p.y + 4, trail: [], lv: 0 }); w.set('trial_fell'); yield .9;
    w.fade = 0; yield .5; yield { say: 'trial_meet_b' }; delete p.sceneTilt; yield .3; yield { say: 'trial_up' }; w.toast(RW.Objective(w.G)); w.autosave = true;
  };
  X.trial_bread = function* (w) {
    const p = w.player, b = w.add({ kind: 'npc', sprite: 'bioment', name: 'bioment', x: P.bioment[0] * T, y: P.bioment[1] * T, talk: null }); b.dir = 2; p.dir = 3; w.look((p.x + b.x) / 2, p.y - 22); yield .6;
    yield { say: 'forest_bioment_wake' }; p.sceneSpoon = true; yield { say: 'forest_bioment_spoon' };
    for (const word of ['하나.', '둘.', '셋.', '넷.']) { yield* w.walk(b, b.x + 11, b.y, 55, .3); b.dir = 2; w.bubble(b, word, .32); yield .18; }
    b.sceneTilt = .15; w.sfx('bonk'); w.kick(2); w.fx('dust', P.tree[0] * T, P.tree[1] * T - 12, { n: 4 }); yield .2; b.bubble = null; b.sceneTilt = 0; p.sceneSpoon = false;
    const food = ['item_redbean_bread', 'item_milk'].map((art, i) => w.add({ kind: 'look', art, x: p.x + 14 + i * 17, y: p.y + 15, draw: (ctx, e, world, r) => r.prop(ctx, RW.PROPS[e.art], e.x, e.y) }));
    yield { say: 'trial_offer' }; for (const e of food) w.remove(e);
    w.set('met_bioment'); w.give('redbean_bread', 1); w.give('milk', 1); w.G.hp = w.G.maxHp; w.fx('heal', p.x, p.y - 20); w.sfx('heal'); yield .5; b.talk = 'trial_guide_talk'; b.guide = true; w.camTo = null; w.toast(RW.Objective(w.G)); w.autosave = true;
  };
  X.trial_end = function* (w) { yield { say: 'trial_end' }; if (!w.flag('trial_restart')) return; w.set('trial_restart', false); RW.app.newGame(RW.app.slot); };

  const goal = RW.Objective; RW.Objective = G => { const f = G.flags; if (G.map !== 'forest') return goal(G); return f.met_bioment ? RW.TRIAL3.goal(f) : f.trial_fell ? '골짜기에서 위로 올라갈 길을 찾는다.' : '산길을 따라 내려간다.'; };
})(globalThis);

// 1장 새 지도 시험판: 3구역 메츄라 옛터. 산길·골짜기와 한 맵으로 이어진다(zone1_2.js가 부른다).
// 문이나 잠금은 없다. 마을로 가는 길은 남쪽 하나이고, 북쪽 언덕과 동쪽 빈터는 광장으로 돌아오는 곁길이다.
// 좌표는 설계 문서의 평면도와 같은 칸이다. 자리를 옮기려면 아래 숫자만 고친다.
(function (g) {
  'use strict';
  const RW = g.RW, X = RW.Scripts, U = RW.U, T = RW.TILE, look = RW.mapLook, note = RW.mapNote;
  const Q = RW.TRIAL3 = {
    square: [146, 34, 15, 10], worn: [146, 35, 8, 5], tree: [146, 32.6],        // 옛 광장과 큰 나무
    hill: [142, 12.4, 13, 6.4], hillRect: [127, 4, 28, 15], hillStep: [143, 19, 4], dino: [137, 12],
    loop: [[154, 27], [158, 21], [164, 19], [169, 23], [171, 29], [165, 35], [158, 36]], turn: [162, 19.6, 6.4, 4.6], secon: [162, 18.6],
    east: [172, 31, 8, 7], terby: [174, 30.6],
    south: [[146, 42], [146, 58], [140, 75]], firut: [146, 51.2], after: 57, bye: 64, end: 70.4,
    lesson: [117, 28, 4, 12], tagged: [123.6, 32.6],
    rooms: [[121, 32.6, 9, 5.4, 'grass'], [146, 51, 6.4, 5.6, 'forest'], [142.4, 65.4, 6, 4.6, 'forest']], // 길이 넓어지는 자리: 첫 흙덩이, 펄룻, 작별
    guide: [[[109, 37], [110.6, 34], [116.6, 33.6]], [[129, 34], [136, 35.4], [143, 38.4]]],
  };
  Q.build = (b, f, land) => {
    // ---- 땅 ----
    b.blob(...Q.square, 'grass', .12); b.blob(...Q.hill, 'grass', .1); b.blob(...Q.east, 'grass', .14); b.blob(...Q.turn, 'forest', .1);
    b.road(Q.loop, 4, 'forest', { keep: false, not: ['grass'] }); b.road([[145, 27], [145, 20]], 4.4, 'grass', { keep: false }); b.road(Q.south, 5, 'forest', { keep: false, not: ['grass'] });
    for (const [x, y, rx, ry, t] of Q.rooms) b.blob(x, y, rx, ry, t, .1);
    b.raise(...Q.hillRect, 3, { face: 'forest_cliff' }); const [sx, sy, sw] = Q.hillStep; b.rect(sx, sy - 3, sw, 3, 'grass'); b.stairs(sx, sy, sw, 1); b.rect(sx, sy + 1, sw, 2, 'grass');
    // ---- 길: 마을로 가는 큰길만 또렷하고 곁길은 흐리다 ----
    b.blob(...Q.worn, 'plaza_worn', .3, true); const way = { not: [...land.not, 'plaza_worn'] };
    b.road([[112, 33.5], [121, 34], [134, 34], [140, 34], [146, 38], ...Q.south], 2.3, 'forest_path', way); b.road([[145, 21], [145, 30]], 1.5, 'forest_path', way); b.road([[152, 32], ...Q.loop, [152, 36]], 2.2, 'forest_path', way);
    // ---- 첫 흙덩이 ----
    b.trigger('lesson', ...Q.lesson, 'trial_lesson', { if: 'met_bioment&!trial_lesson', once: false });
    const [cx, cy] = Q.tagged; if (f.trial_lesson) { b.prop('tuft_fern', cx, cy, { solid: null }); b.prop('tag_square', cx - .9, cy + .5, { solid: null }); look(b, cx - .9, cy + .6, 'trial_tag', { r: 8 }); } else b.ent('npc', cx, cy, { id: 'tagged', sprite: 'clod', talk: null });
    // ---- 옛 광장 ----
    b.trigger('square', 136, 27, 6, 16, 'trial_square', { if: 'trial_lesson&!trial_square', once: false });
    b.prop('tree_big', ...Q.tree); b.prop('well', 141, 32); note(b, 141, 32.5, '광장 우물. 돌마다 이름이 있다. 서른한 집이 하나씩 얹었다. 빈 돌이 하나. 서른두 번째 집을 기다렸나 보다.', { r: 14 });
    b.prop('ruin_house_a', 137.6, 30); look(b, 137.6, 30.4, 'look_house_ruin', { r: 12 }); b.prop('blossom', 134.6, 32.4); b.prop('ruin_house_b', 153, 31); note(b, 153, 31.4, '가게 자리. 유리 뒤에 값표만 남았다. 「사과 하나 — 웃으면 공짜」.', { r: 14 });
    b.prop('mailbox', 139.6, 41); look(b, 139.6, 41.4, 'look_mailbox'); b.prop('ruin_wall_h', 153.6, 40.6); b.prop('ruin_chimney', 136.4, 39.8); b.prop('bench_wood', 150.6, 37.6);
    b.prop('signpost_old', 149, 42.4); look(b, 149, 42.7, 'trial_signpost', { r: 6 });
    // ---- 북쪽 언덕: 다이너소어 ----
    b.robot('dinosor', ...Q.dino); b.trigger('dino', 130, 6, 12, 11, 'dinosor_meet', { if: '!repaired_dinosor&!broke_dinosor' }); b.prop('sign', 142.2, 17.4); note(b, 142.2, 17.7, '「움직이는 공룡 한 마리! 어른 둘, 아이 공짜. 물지 않음(대체로)」. 값표는 2059년 것이다.', { r: 4 });
    b.prop('ruin_wall_h', 149, 9.4); b.prop('rock_moss', 151, 14.6); b.prop('barrel', 147.6, 10.6); note(b, 147.6, 10.9, '표 받는 통. 바닥에 표가 한 장 있다. 반으로 찢지 않았다. 못 들어온 날의 표다.'); look(b, 148.4, 23.6, 'clawmark'); b.prop('stump', 148.4, 23.2);
    // ---- 동쪽: 세컨이 도는 오솔길, 그 끝의 털비드 ----
    b.robot('secon', ...Q.secon); b.trigger('secon', 155, 14, 14, 11, 'secon_meet', { if: '!repaired_secon&!broke_secon' }); b.prop('stump', 162, 22.4); look(b, 162, 22.8, 'look_track', { r: 14 });
    b.robot('terby', ...Q.terby); b.trigger('terby', 168, 26, 12, 12, 'terby_meet', { if: '!repaired_terby&!broke_terby' }); b.prop('log', 175, 36); b.prop('ruin_chimney', 177, 27.4); b.prop('swing', 169.6, 35.6); b.ent('look', 169.6, 36, { script: 'swing', r: 8 });
    // ---- 흙덩이: 배운 뒤에 지나는 자리에만 있다 ----
    for (const [x, y] of [[149, 15], [158, 23.4], [165.6, 34], [155, 37.4]]) b.robot('clod', x, y, { many: true });
    // ---- 남쪽 길: 펄룻 ----
    b.robot('firut', ...Q.firut, { meetCd: f.trial_firut ? 0 : 1e9 }); b.trigger('firut', 138, 47.2, 16, 3, 'trial_firut', { if: '!trial_firut&!repaired_firut&!broke_firut', once: false }); // 만남 장면이 먼저, 전투는 그다음 b.prop('ruin_wall_v', 142.6, 47.4); b.prop('ruin_cart', 149.4, 54);
    b.trigger('bye', 136, Q.bye, 14, 3, 'trial_bye', { if: 'trial_lesson&!trial_bye', once: false });
    b.ent('sign', 144.4, 66.4, { scene: 'sign_village' }); b.spawn('north', 140, Q.end - 2.4, 0); b.exit(134, Q.end, 14, 1, 'village', 'south', { if: 'met_bioment', deny: 'forest_bioment' });
    // ---- 안내하는 바이오먼트 ----
    if (f.met_bioment && !f.trial_bye) { const at = f.trial_lesson ? Q.guide[1][2] : Q.guide[0][0]; b.ent('npc', ...at, { sprite: 'bioment', name: 'bioment', guide: true, talk: 'trial_guide_talk' }); }
  };

  // 앞에서 걷다가 아론이 처지면 서서 돌아본다
  const npc = RW.Things.get('npc'), stand = npc.update;
  npc.update = (e, w, dt) => {
    if (!e.guide || w.script) return stand(e, w, dt); const stage = w.flag('trial_lesson') ? 1 : 0; if (e.stage !== stage) { e.stage = stage; e.step = 0; }
    const to = Q.guide[stage][e.step]; if (!to || U.dist(e, w.player) > 150) { e.moving = false; return stand(e, w, dt); }
    const dx = to[0] * T - e.x, dy = to[1] * T - e.y, d = Math.hypot(dx, dy), st = 92 * dt; if (d <= st) { e.step++; return; }
    e.x += dx / d * st; e.y += dy / d * st; e.stride = (e.stride || 0) + st; e.moving = true; e.dir = U.dir4(dx, dy);
  };
  const lay = (ctx, e, world, r) => r.prop(ctx, RW.PROPS[e.art], e.x, e.y); // 장면에서 내려놓는 물건. 다음에 들어오면 맵의 물건이 된다
  // 안내하던 바이오먼트를 데려온다. 화면 밖에 있으면 가장자리 바로 바깥에서 걸어 들어온다
  function* bring(w, x, y, side) { let e = w.ents.find(q => q.guide && !q.gone); if (!e) e = w.add({ kind: 'npc', sprite: 'bioment', name: 'bioment', guide: true, talk: 'trial_guide_talk', x: x + side[0], y: y + side[1], lv: 2 }); else if (U.dist(e, w.player) > 420) { e.x = x + side[0]; e.y = y + side[1]; } yield* w.walk(e, x, y, 120, 5); return e; }

  // ---- 대사. 「새」라고 적지 않은 장면은 기존 대사를 그대로 쓴다 ----
  Object.assign(RW.DIALOGUE, RW.parseScenes(`
#trial_offer
로|…아이고, 미안하구나. 있는 줄 알았는데.
아|지금 나무한테 사과한 거야?
바|등으로 밀었잖니. 난 바이오먼트야. 자연을 살리는 일을 하고 있단다. 이거라도 먹으렴.
-|빵은 이미 풀 위에 있었다. 손만 보느라 못 봤다. 배에서 아주 큰 소리가 났다.
바|지금 난 소리가….
아|나 아니야.
어|저도 아니에요.|if=acid_repaired
바|그럼 빵이 그랬나 보다. 팥이 들었단다. 조금 많이.
아|…조금?
바|난 널 오래전부터 지켜보고 있었어. 아니, 그런 게 아니라. 연기 말이다. 연기가 오르면 오늘도 먹는구나, 했지.
바|나도 마을로 내려가는 길이란다. 내가 앞에서 걸으마. 무서우면 멀찍이 떨어져서 와도 된단다.
#trial_guide_talk
@once trial_guide_1
@loop forest_bio_b trial_guide_2
#trial_guide_1
아|왜 자꾸 돌아봐?
바|발소리가 안 들려서. …아니다, 들리는구나. 작아서 몰랐어.
#trial_guide_2
바|천천히 보고 오렴. 나는 나무 옆에 있으면 시간이 잘 간단다.
#trial_lesson_a
아|흙이 걸어와.
어|저건 아픈 데가 없어요.|if=acid_repaired
바|아픈 게 아니란다. 누가 값을 매겨서 끌고 다니는 거야. 등에 표가 붙었지.
-|바이오먼트가 몸을 낮추고 흙덩이 등에서 표를 떼었다. 큰 손가락 두 개로, 가시를 뽑듯이.
#trial_lesson_b
-|흙이 스르르 풀렸다. 흙이 앉은 자리에 풀이 한 포기 섰다.
아|죽은 거야?
바|흙으로 돌아간 거지. 처음부터 흙이었으니까.
아|표는 누가 붙였는데?
바|글쎄다. 아무 데나 값을 붙이는 이가 있단다. 덤벼들거든 막거나 쳐서 흩으렴. 아파하지는 않아.
#trial_tag
-|네모난 값표다. 「흙. 한 덩이. 값은 나중에.」
#trial_square
-|큰 나무 하나가 서 있고, 그 둘레에 지붕이 내려앉은 집들이 있다.
바|저 굽은 나무가 쌍둥이네란다. 그 옆이 집배원 집. 비면 허물고 뭘 지으려고들 해서 한 그루씩 심었지.
아|나무가 있으면 못 허물어?
바|나무가 서 있으면 다들 좀 미안해하거든.
바|둘러보고 오렴. 마을은 남쪽 길이란다. 나는 여기 있으마.
#trial_signpost
-|푯말이다. 북쪽 「공룡」, 동쪽 「놀이터」, 남쪽 「로봇 마을」. 남쪽 글자만 새로 칠했다.
#trial_bye
바|펄룻 앉으라고 의자를 만들어 뒀었단다. 등을 받치는 걸로. 준다 준다 하고 못 줬어. 이제 줄 수 있겠구나.|if=repaired_firut
-|바이오먼트는 펄룻이 있던 쪽을 오래 돌아보았다. 아무것도 묻지 않았다.|if=broke_firut
바|펄룻은 쫓아온 게 아니란다. 발밖에 안 보여서, 누군지 보려고 한 거야.|if=!repaired_firut&!broke_firut
바|마을은 이 길 끝이란다. 얼굴은 코까지 가리고. 그렇지. 눈은….
바|눈은 어쩔 수 없고. 내가 먼저 내려가마. 나란히 걸으면 다들 너를 볼 테니까.
#trial_end
-|여기까지가 1장 새 지도의 시험판입니다. 이 아래의 로봇 마을은 아직 만들지 않았습니다.
>더 둘러본다
>오두막부터 다시 한다|goto=trial_again
`));

  // ---- 사건 ----
  X.trial_lesson = function* (w) {
    const p = w.player, c = w.ents.find(e => e.id === 'tagged' && !e.gone); if (!c) return; p.dir = 3; w.look((p.x + c.x) / 2, c.y - 16); yield .3;
    const b = yield* bring(w, c.x - 46, c.y - 4, [-360, 0]); b.dir = 3; w.sfx('clod_hop'); yield* w.walk(c, c.x - 12, c.y, 60, 1); yield { say: 'trial_lesson_a' };
    b.sceneTilt = .15; yield .5; const x = Q.tagged[0] * T, y = Q.tagged[1] * T; w.fx('dirt', c.x, c.y, { n: 14 }); w.sfx('erupt', { vol: .4 }); w.remove(c); b.sceneTilt = 0;
    w.add({ kind: 'look', art: 'tag_square', draw: lay, x: x - .9 * T, y: y + .5 * T, scene: 'trial_tag', r: 8 }); yield .5; w.add({ kind: 'look', art: 'tuft_fern', draw: lay, x, y, when: 'trial_never' }); w.fx('leaves', x, y - 10, { n: 3 }); yield .4;
    w.set('trial_lesson'); yield { say: 'trial_lesson_b' }; w.camTo = null; w.toast('J 공격 · K 방어 · Space 점프'); w.autosave = true;
  };
  X.trial_square = function* (w) { w.look(Q.tree[0] * T, (Q.tree[1] - 1) * T); yield 1.1; yield { say: 'trial_square' }; w.set('trial_square'); w.camTo = null; w.toast(RW.Objective(w.G)); w.autosave = true; };
  X.trial_firut = function* (w) { const e = w.ents.find(q => q.kind === 'robot' && q.id === 'firut'); w.set('trial_firut'); if (e) w.look(e.x, e.y + 40); yield .7; yield { say: 'firut_meet' }; w.camTo = null; if (e) e.meetCd = .6; };
  X.trial_bye = function* (w) { const p = w.player, b = yield* bring(w, p.x + 44, p.y - 30, [0, -230]); p.dir = 1; yield { say: 'trial_bye' }; b.guide = false; yield* w.walk(b, (Q.south[2][0] + .5) * T, (Q.end + 5) * T, 130, 5); w.remove(b); w.set('trial_bye'); w.toast(RW.Objective(w.G)); w.autosave = true; };
  // 아직 없는 곳으로 데려가거나 예전 숲의 자리를 쓰는 뒷이야기는 시험판에서 말만 남긴다
  X['fixed:dinosor'] = function* (w) { RW.State.takeItem(w.G, 'tarp'); yield { say: 'dinosor_fixed' }; };
  Q.goal = f => f.trial_bye ? '남쪽 길을 따라 메츄라 마을로 간다.' : f.trial_square ? '옛터를 둘러보고, 남쪽 길로 마을에 간다.' : f.trial_lesson ? '바이오먼트를 따라 옛 광장으로 간다.' : '바이오먼트를 따라 동쪽으로 걷는다.';
})(globalThis);
