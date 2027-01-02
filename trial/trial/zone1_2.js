// 1장 새 지도 시험판: 1구역 산길, 2구역 골짜기. 이 파일은 시험판에서만 부른다(개발판과 공개판의 'forest'는 그대로다).
// 좌표는 설계 문서의 평면도와 같은 칸이다. 자리를 옮기려면 아래 숫자만 고친다.
(function (g) {
  'use strict';
  const RW = g.RW, M = RW.Maps, X = RW.Scripts, U = RW.U, T = RW.TILE, look = RW.mapLook, note = RW.mapNote;
  const WOODS = ['tree_pine', 'tree_pine_b', 'tree_a', 'tree_b', 'tree_pine_c', 'tree_pine_d', 'tree_a', 'tree_b'];
  const P = RW.TRIAL = {
    size: [140, 76],
    yard: [16, 14, 9, 6], cabin: [15.5, 11.6], lookout: [41, 19, 5, 4], breadRock: [17, 37, 5, 4],
    high: [0, 0, 47, 28], step: [24, 28, 4],                       // 3층 땅과 내려가는 계단
    upper: [[16, 14], [32, 14], [40, 20], [28, 25], [26, 27]], lower: [[25.5, 31], [17, 36], [28, 43], [46, 42], [58, 32], [72, 26]],
    west: [70, 19, 15, 15], east: [100, 18, 14, 30],               // 골짜기 양쪽 기슭(2층)
    floor: [85, 8, 15, 46], river: [91, 8, 3, 68], deep: [85, 54, 15, 22], ford: [91, 35, 3, 2],
    bridge: [85, 25, 15, 3], climb: [100, 41, 3, 3],
    wake: [88.4, 30.6], bioment: [107.6, 41.8], tree: [110.6, 42.4], out: [[112, 33], [140, 34]], end: 128,
  };

  M.define('forest', { name: '산길과 골짜기', jumpPriority: true, w: P.size[0], h: P.size[1], music: 'forest', bush: 'forest', onEnter: 'forest_enter', build(b, f) {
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
    b.prop('tree_big', ...P.tree); if (f.met_bioment) b.ent('npc', P.bioment[0], P.bioment[1], { sprite: 'bioment', name: 'bioment', talk: 'forest_bioment_again' });
    // ---- 시험판의 끝. 옛터의 큰 나무가 보인다 ----
    b.exit(P.end, 26, 1, 16, 'forest', 'cabin', { if: 'trial_never', deny: 'trial_end' }); b.prop('signpost_old', P.end - 2, 31.2); look(b, P.end - 2, 31.5, 'trial_sign', { r: 10 }); b.prop('tree_big', 134, 31.6);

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
#trial_sign
-|'메츄라 마을.' 글자 밑에 다른 글씨로 '이었던 곳'.
-|큰 나무 쪽으로 길이 이어진다. 시험판은 여기까지다.
#trial_end
-|여기까지가 1장 새 지도의 시험판입니다. 이 앞의 옛터는 아직 만들지 않았습니다.
>더 둘러본다
>오두막부터 다시 한다|goto=trial_again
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
    yield { say: 'forest_bioment_offer' }; for (const e of food) w.remove(e);
    w.set('met_bioment'); w.give('redbean_bread', 1); w.give('milk', 1); w.G.hp = w.G.maxHp; w.fx('heal', p.x, p.y - 20); w.sfx('heal'); yield .5; b.talk = 'forest_bioment_again'; w.camTo = null; w.toast(RW.Objective(w.G)); w.autosave = true;
  };
  X.trial_end = function* (w) { yield { say: 'trial_end' }; if (!w.flag('trial_restart')) return; w.set('trial_restart', false); RW.app.newGame(RW.app.slot); };

  const goal = RW.Objective; RW.Objective = G => { const f = G.flags; if (G.map !== 'forest') return goal(G); return f.met_bioment ? '동쪽 옛터 쪽으로 간다. 시험판은 그 앞까지다.' : f.trial_fell ? '골짜기에서 위로 올라갈 길을 찾는다.' : '산길을 따라 내려간다.'; };
})(globalThis);
