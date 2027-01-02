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
  X.secon_ride = function* () { yield { say: 'secon_again' }; }; X['fixed:dinosor'] = function* (w) { RW.State.takeItem(w.G, 'tarp'); yield { say: 'dinosor_fixed' }; };
  Q.goal = f => f.trial_bye ? '남쪽 길을 따라 메츄라 마을로 간다.' : f.trial_square ? '옛터를 둘러보고, 남쪽 길로 마을에 간다.' : f.trial_lesson ? '바이오먼트를 따라 옛 광장으로 간다.' : '바이오먼트를 따라 동쪽으로 걷는다.';
})(globalThis);
