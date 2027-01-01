// 1섹션의 곁가지: 숨은 것, 마을 의뢰, 재방문, 숨바꼭질, 되돌리기
(function (g) {
  'use strict';
  const RW = g.RW, S = RW.State, R = RW.Robots, X = RW.Scripts, n = (w, id) => S.count(w.G, id);
  const NINE = ['secon', 'terby', 'firut', 'toyrup', 'prat', 'construp', 'dicker', 'spanner', 'dinosor'], K = (G, p, ids = NINE) => ids.filter(i => G.flags[p + i]).length;
  // 이스터에그: 플래그 eggN과, 새 게임에도 남는 record.eggs(['e1',…])
  RW.addEgg = (w, k) => { w.set('egg' + k); const r = w.G.record; r.eggs = r.eggs || []; if (!r.eggs.includes('e' + k)) r.eggs.push('e' + k); w.sfx('secret'); w.autosave = true; };

  // ---- 오두막 ----
  X.look_radio = function* (w) { const k = w.G.flags.radio_turn = (w.G.flags.radio_turn || 0) + 1; if (k === 1) { yield { say: 'look_radio' }; } w.sfx('radio'); yield .3; yield { say: k < 5 ? 'radio_turn' + k : k === 5 ? 'radio_five' : 'look_radio2' }; if (k >= 5 && !w.flag('egg1')) RW.addEgg(w, 1); };
  X.look_drawer = function* (w) { if (w.flag('got_scarf')) { yield { say: 'drawer_empty' }; return; } yield { say: 'look_drawer' }; w.set('got_scarf'); w.give('red_scarf'); };

  // ---- 숲 ----
  X.swing = function* (w) { if (w.flag('swing_fixed')) { yield { say: 'swing_ride' }; return; } yield { say: 'look_swing' }; if (!n(w, 'rubber_belt')) { yield { say: 'swing_need' }; return; } yield { say: 'swing_ask' }; if (w.lastChoice) return; S.takeItem(w.G, 'rubber_belt'); for (let i = 0; i < 4; i++) { w.sfx('repair_tick', { pitch: .8 + i * .2 }); yield .22; } w.set('swing_fixed'); w.sfx('repair_done'); w.G.bits += 15; w.toast('15 비트 획득', 'bit'); yield { say: 'swing_done' }; w.autosave = true; };
  X.dino_need = function* (w, e) { w.look(e.x, e.y - 10, 1.35); yield { say: 'dino_wound' }; w.set('dino_wound'); e.mem.rest = 9; e.aggro = false; };
  X.stone_got = function* () { yield { say: 'stone_got' }; };

  // ---- 세컨의 배달길 ----
  const RIDE = { village: [['forest', 'cabin'], ['forest', 'pond']], forest: [['village', 'south'], ['forest', 'pond']] };
  X.secon_ride = function* (w, e) { if (RW.DIALOGUE.secon_again) yield { say: 'secon_again' }; yield { say: 'secon_again' }; yield { say: w.map.id === 'village' ? 'secon_ride' : 'secon_ride_back' }; const to = RIDE[w.map.id][w.lastChoice]; if (!to) return; w.sfx('rev'); w.kick(4); if (e) w.fx('dust', e.x, e.y, { n: 16 }); yield .3; w.travel(...to); };

  // ---- 마을 의뢰 ----
  X.medica_oil = function* (w) { const f = w.G.flags; if (n(w, 'blue_oil') || f.broke_terby) return false; if (!f.oil_quest) { f.oil_quest = true; yield { say: 'medica_oil' }; w.give('blue_oil'); return true; } if (f.oil_done && !f.oil_paid) { f.oil_paid = true; yield { say: 'medica_oil_done' }; w.give('bio_choco', 2); w.autosave = true; return true; } return false; };
  X.terby_talk = function* (w, e) { if (n(w, 'blue_oil')) { yield { say: 'terby_oil' }; S.takeItem(w.G, 'blue_oil'); w.set('oil_done'); w.G.bits += 25; w.sfx('bit'); w.toast('25 비트 획득', 'bit'); w.autosave = true; return; } yield { say: (e.mem.n = (e.mem.n || 0) + 1) % 2 ? 'terby_again' : 'terby_again2' }; };
  X.villager_a_talk = function* (w) { yield { say: w.flag('greedy_earth_done') ? 'villager_a_after' : 'villager_a' }; };
  X.villager_b_talk = function* (w, e) { const f = w.G.flags; if (f.knee_done) { yield { say: f.greedy_earth_done ? 'villager_b_after' : 'villager_b_knee' }; return; } yield { say: f.greedy_earth_done ? 'villager_b_after' : 'villager_b' }; if (!n(w, 'bearing')) { yield { say: 'knee_need' }; return; } yield { say: 'knee_ask' }; if (w.lastChoice) return; S.takeItem(w.G, 'bearing'); w.sfx('repair_done'); w.fx('repaired', e.x, e.y - 20); w.set('knee_done'); w.G.bits += 20; w.toast('20 비트 획득', 'bit'); const x = e.x, y = e.y; yield* w.walk(e, x + 60, y, 190, 1); yield* w.walk(e, x, y, 190, 1); yield { say: 'knee_done' }; w.autosave = true; };
  X.villager_c_talk = function* (w, e) { const f = w.G.flags; if (K(w.G, 'repaired_') >= 3 && !f.vc_trust) { w.look(e.x, e.y - 8, 1.4); yield { say: 'villager_c_trust' }; f.vc_trust = true; w.give('milk'); w.autosave = true; return; } yield { say: f.greedy_earth_done ? 'villager_c_after' : f.vc_trust ? 'villager_c_friend' : (e.n = (e.n || 0) + 1) % 2 ? 'villager_c' : 'villager_c2' }; };
  X.look_board = function* () { yield { say: 'look_board' }; yield { say: 'board_jobs' }; };
  X.look_vote = function* (w) { yield { say: K(w.G, 'repaired_') >= 5 ? 'vote_split' : 'look_vote' }; };
  // 목 뒤를 가리는 몸짓: 공구상자를 본 로봇 둘이 물러선다
  X.village_neck = function* (w) {
    const p = w.player;
    const step = p.y - 73;
    if (!w.blocked(p.x, step, p.hw, p.hh, true)) yield* w.walk(p, p.x, step, 115, .7);
    const visitors = [-1, 1].map((side, i) => w.add({ kind: 'npc', sprite: ['villager_a', 'villager_c'][i], x: p.x + side * 136, y: p.y - 72 + i * 15, talk: null, stride: 0 }));
    w.look(p.x, p.y + 20, 1.2);
    for (const [i, e] of visitors.entries()) {
      yield* w.walk(e, p.x + (i ? 1 : -1) * 47, p.y - 49 + i * 9, 130, .8);
      e.dir = RW.U.dir4(p.x - e.x, p.y - e.y);
      e.sceneTilt = i ? -.09 : .09;
    }
    yield { say: 'village_arrive_neighbors' };
    for (const e of visitors) e.sceneTilt = 0;
    for (const e of visitors) { e.rowAnim = 'act'; e.rowFrame = 1; }
    w.sfx('clunk', { vol: .5 });
    p.dir = 1; p.sceneSalute = true;
    yield { say: 'village_neck' };
    p.sceneSalute = false;
    const starts = visitors.map(e => {
      delete e.rowAnim; delete e.rowFrame;
      e.dir = 0; e.moving = true;
      return { x: e.x, y: e.y };
    });
    let elapsed = 0;
    yield () => {
      elapsed = Math.min(1, elapsed + RW.DT / .95);
      for (const [i, e] of visitors.entries()) {
        e.x = starts[i].x + (i ? 147 : -145) * elapsed;
        e.y = starts[i].y - 29 * elapsed;
        e.dir = 0;
        e.stride += 140 * RW.DT;
      }
      return elapsed === 1;
    };
    for (const e of visitors) w.remove(e);
    w.camTo = null;
  };
  // 토이럽의 장식: 가져온 것만 고를 수 있다
  RW.Things.define('playground_swing', {
    init(e) { e.draw = (b, q, w, r) => {
      b.save(); b.translate(q.x, q.y); b.scale(.55, .55);
      r.prop(b, RW.PROPS.swing_fixed, 0, 0); b.restore();
    }; },
  });
  const DECO = { lid: 'pot_lid', scarf: 'red_scarf', bell: 'bicycle_bell' }, haveDeco = w => { let any = false; for (const [k, id] of Object.entries(DECO)) { const has = n(w, id) > 0; w.set('has_' + k, has); any = any || has; } return any; };
  const takeDeco = w => { for (const [k, id] of Object.entries(DECO)) { if (w.flag('toyrup_' + k) && n(w, id)) { S.takeItem(w.G, id); w.set('toyrup_deco'); w.autosave = true; } w.set('has_' + k, false); } };
  X['fixed:toyrup'] = function* (w) { haveDeco(w); yield { say: 'toyrup_fixed' }; takeDeco(w); };
  X.toyrup_gift = function* (w) { if (w.flag('toyrup_deco') || !haveDeco(w)) return false; yield { say: 'toyrup_gift' }; takeDeco(w); if (w.flag('toyrup_deco')) w.give('bio_candy', 2); return true; };
  // 바이오먼트의 마른 어깨
  X.bioment_shoulder = function* (w, e) { yield { say: 'bioment_shoulder' }; if (w.lastChoice) return; w.expose(e, 9); w.toast('E를 누르고 있기'); };
  X['fixed:bioment'] = function* (w) { yield { say: 'bioment_fixed' }; w.give('redbean_bread', 2); };

  // ---- 숨바꼭질 ----
  RW.Things.define('hider', { init(e, w) { if (w.flag('seek_' + e.name)) e.gone = true; e.rad = 12; e.sprite = e.name + '_fixed'; if (!RW.SPRITES[e.sprite]) e.sprite = e.name; }, usable: (e, w) => ({ label: '찾았다', r: 6, use: () => w.run('seek_found', e) }), update(e, w) { e.next = (e.next ?? 2) - RW.DT; if (e.next > 0 || !w.near(e, 260)) return; e.next = 3.2; if (e.name === 'secon') { w.fx('dust', e.x, e.y, { n: 5 }); w.sfx('rev', { vol: .25 }); } else if (e.name === 'terby') w.fx('note', e.x, e.y - 34); else w.fx('leaves', e.x, e.y - 40, { n: 3 }); } });
  X.seek_found = function* (w, e) { w.look(e.x, e.y - 10, 1.4); w.sfx('secret'); w.set('seek_' + e.name); yield { say: 'seek_' + e.name }; const left = ['secon', 'terby', 'firut'].filter(k => !w.flag('seek_' + k)).length; yield* w.walk(e, e.x, e.y + 30, 90, 1); w.fx('dust', e.x, e.y, { n: 8 }); w.remove(e); if (left) { w.toast(`이제 ${left === 1 ? '하나' : '둘'} 남았다.`); return; } yield { say: 'seek_done' }; w.set('seek_done'); w.set('seek_on', false); w.give('cream_bread'); w.G.bits += 60; w.toast('60 비트 획득', 'bit'); w.autosave = true; };

  // ---- 가장 깊은 방의 홈 다섯 (e2) ----
  X.stone_wall = function* (w) {
    const f = w.G.flags; if (f.egg2) { yield { say: 'mural_again' }; return; } if (!f.stones_in) f.stones_in = 0; if (!f.ev_wall) { f.ev_wall = true; yield { say: 'stone_wall' }; } if (!n(w, 'round_stone')) { yield { say: 'stone_none' }; return; }
    while (f.stones_in < 5 && S.takeItem(w.G, 'round_stone')) { f.stones_in++; w.sfx('clunk', { pitch: .7 + f.stones_in * .12 }); w.kick(2); w.toast(`홈에 돌을 놓았다 · ${f.stones_in}/5`); yield .35; } w.autosave = true; if (f.stones_in < 5) { yield { say: 'stone_more' }; return; }
    w.sfx('rubble'); w.kick(8); w.fx('dirt', w.player.x, w.player.y - 50, { n: 30 }); yield .8; RW.addEgg(w, 2); yield { say: 'mural' };
  };

  // ---- 되돌리기(docs/04 0.5): 그 지역 부품 둘로 잔해를 되살린다. 강화 도구로 부순 것은 코어가 탔다 ----
  const onBreak = S.onBreak; S.onBreak = (G, id) => { const up = S.isUpgraded(G), r = onBreak(G, id); if (up) G.flags['burnt_' + id] = true; return r; };
  const partsOf = (w, region) => Object.keys(w.G.items).filter(i => { const d = RW.ITEMS[i]; return d && d.kind === 'part' && d.region === region && i !== 'round_stone'; }).sort((a, b) => (RW.ITEMS[a].sell || 0) - (RW.ITEMS[b].sell || 0));
  const talk0 = R.talk; R.talk = (e, w) => { const t = talk0(e, w); return t && e.broken && !R.get(e.id).soil ? { label: '살펴보기', use: () => w.run('ruin', e) } : t; };
  X.ruin = function* (w, e) {
    if (e.id === 'terby' && e.brokeAt !== undefined) yield { say: 'terby_ruin_fresh' };
    else yield { say: RW.DIALOGUE[e.id + '_ruin'] ? e.id + '_ruin' : [{ who: '', text: `${R.name(e.id)}의 잔해다. 더는 움직이지 않는다.` }] }; if (w.flag('burnt_' + e.key)) { yield { say: 'ruin_burnt' }; return; }
    const region = (RW.ROBOTS[e.id] || {}).region, bag = partsOf(w, region), have = bag.reduce((a, i) => a + n(w, i), 0); if (have < 2) { yield { say: 'ruin_need' }; return; } yield { say: 'ruin_ask' }; if (w.lastChoice) return;
    const p = w.player, used = [];
    for (const id of bag) while (used.length < 2 && S.takeItem(w.G, id)) used.push(RW.ITEMS[id].name);
    const materials = used[0] === used[1] ? used[0] + ' 두 개' : used.join(' · ');
    w.toast(materials + ' 사용');
    w.look((e.x + p.x) / 2, (e.y + p.y) / 2 - 20, 1.25);
    p.dir = RW.U.dir4(e.x - p.x, e.y - p.y); p.fixing = e;
    if (e.id === 'dicker') e.sceneMend = w.time;
    for (let i = 0; i < 10; i++) {
      w.sfx('repair_tick', { pitch: .7 + i * .07 });
      w.fx('spark', e.x + (e.id === 'dicker' ? 6 : 0), e.y - (e.id === 'dicker' ? 26 : 14), { n: 4 });
      yield .3;
    }
    delete e.sceneMend; p.fixing = null;
    w.mend(e);
    e.dir = RW.U.dir4(p.x - e.x, p.y - e.y);
    yield { say: 'ruin_done' };
    const a = RW.U.ang(e, p);
    for (let i = 0; i < 3; i++) { w.move(p, Math.cos(a) * 9, Math.sin(a) * 9, { pits: true }); w.sfx('step_grass'); yield .16; }
    if (e.id === 'dicker') {
      e.sceneStone = { x: e.x + Math.cos(a) * 22, y: e.y + Math.sin(a) * 16 };
      yield { say: 'dicker_mended' };
      delete e.sceneStone;
    }
    w.camTo = null;
  };
  // G1(docs/04 1.2): 기회를 준 로봇을 뿌리치고 다섯 이상 부순 길
  RW.s1Gate = G => !G.flags.acid_repaired && !!G.flags.attacked_bioment && K(G, 'broke_', [...NINE, 'bioment', 'spanner_antbee']) >= 5;
})(globalThis);
