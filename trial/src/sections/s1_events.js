// 1섹션 이벤트: 오두막, 숲, 마을, 터널, 바다. yield 숫자=초, {say}=대사, 함수=참이 될 때까지
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, S = RW.State, X = RW.Scripts, has = id => !!RW.DIALOGUE[id];
  RW.registerSection(1, { n: 1, name: '메츄라 숲에서 바다까지', enemies: ['secon', 'terby', 'firut', 'toyrup', 'prat', 'construp', 'dicker', 'spanner'], start: { map: 'cabin', spawn: 'start' } });
  RW.Objective = G => { const f = G.flags; if (f.section1_done && RW.goalOf && RW.goalOf(G)) return RW.goalOf(G); if (G.map === 'village' || G.map === 'home_bio') {
    if (X.canLeaveVillage(G)) return '마을 북동쪽 길로 터널에 간다.';
    if (f.ev_supper_on && !f.broke_bioment) return '광장 북쪽에 있는 바이오먼트의 집에 들어간다.';
    if (f.ev_bio_village || f.broke_bioment) {
      const remaining = X.bioLeft(G);
      return remaining ? `마을 로봇의 문제를 해결한다. (${remaining}대 남음)` : '광장에서 바이오먼트에게 돌아간다.';
    }
    return '광장에서 바이오먼트와 이야기한다.';
  } if (!f.acid_decided) return '어시드를 살펴본다.'; if (!f.got_gear) return '두루마기와 공구상자를 챙긴다.'; if (G.map === 'cabin') return '오두막을 나서 바닷가로 가는 길을 찾는다.'; if (!f.met_bioment) return '숲길을 따라 북쪽으로 간다.'; if (!f.seen_village) return '숲 북쪽 끝, 로봇 마을로 간다.'; if (!f.bioment_test_done) return '마을에서 바이오먼트를 만난다.'; if (!f.greedy_earth_done) { if (G.map === 'greedy_hall') return '흙의 방에서 그리디를 상대한다.'; if (G.map === 's1_prices') return '값표가 붙은 물건들을 지나 굴 안으로 간다.'; if (G.map === 'tunnel_rest' || G.map === 'tunnel_rail') return '동쪽 선로를 따라 바다 쪽으로 간다.'; if (G.map?.startsWith('tunnel_')) return '지하터널에서 선로로 이어지는 길을 찾는다.'; if (G.map === 's1_road') return '열세 그루 길 끝에서 터널 입구를 찾는다.'; return '마을 북동쪽 산길로 간다.'; } return '바다로 내려간다.'; };
  // 로봇 등장 장면: 그 로봇을 비추고 말을 들은 뒤 덤벼든다. 첫 로봇이면 고장 읽는 법을 알려 준다
  const meet = (id, scene, zoom = 1.3) => { X[id + '_meet'] = function* (w) { const e = w.robots(id)[0]; if (!e || e.repaired || e.broken) return; w.look((e.x + w.player.x) / 2, (e.y + w.player.y) / 2 - 16, zoom); yield .7; yield { say: scene || id + '_meet' }; if (!w.flag('ev_first_read')) { w.set('ev_first_read'); yield { say: 'acid_first' }; } e.aggro = true; e.t = 0; }; };
  for (const id of ['secon', 'terby', 'firut']) meet(id); meet('construp', 'village_construp'); meet('dicker', 'village_dicker'); meet('prat', 'village_prat'); meet('spanner', 'tunnel_spanner');

  // ---- 오두막 ----
  X.cabin_enter = function* (w) { if (w.flag('ev_wake')) return; w.set('ev_wake'); w.set('bed_time'); S.addItem(w.G, 'power_coil'); w.sfx('radio'); w.look(150, 180, 1.35); yield 1; yield { say: 'wake' }; w.toast(RW.Objective(w.G)); };
  X.look_cups = function* (w) { yield { say: w.flag('saw_cups') && has('look_cups2') ? 'look_cups2' : 'look_cups' }; w.set('saw_cups'); };
  X.cabin_deny = function* (w) { yield { say: w.flag('got_gear') ? 'hut_leave_acid' : 'hut_leave_block' }; };
  X.gear = function* (w) { yield { say: 'gear' }; w.set('got_gear'); w.give('wrench', 1, true); w.give('robe', 1, true); for (const k of ['toolbox', 'wrist_tag', 'radio', 'fourth_cup']) S.addItem(w.G, k); w.reload(); w.sfx('item_get'); w.toast('공구상자, 멍키 스패너, 두루마기', 'wrench'); w.toast(RW.Objective(w.G)); w.autosave = true; };
  RW.Things.define('acid_seat', { solid: [-15, -12, 30, 14], init(e) { e.rad = 14; }, usable: (e, w) => ({ label: '어시드 살펴보기', r: 4, use: () => w.run('acid_seat', e) }) });
  X.acid_seat = function* (w, e) {
    const f = w.G.flags; w.look((e.x + w.player.x) / 2, e.y - 25, 1.45); w.temp.dialogueBottom = true;
    if (!f.saw_plate) { yield { say: 'look_acid_plate' }; f.saw_plate = true; } // 뒤 섹션이 읽는다. 고친 뒤에는 볼 자리가 없으니 처음에 보인다
    if (f.acid_decided && !S.count(w.G, 'power_coil')) { yield { say: 'acid_return_nocoil' }; w.temp.dialogueBottom = false; w.camTo = null; return; }
    if (f.acid_left && f.seen_forest) yield { say: 'acid_return' }; else if (f.acid_decided) yield { say: 'acid_return' }; else yield { say: 'acid_choice' };
    const last = w.lastScene; if (last !== 'acid_repairing') { w.temp.dialogueBottom = false; w.camTo = null; if (f.acid_left && !f.acid_decided) { f.acid_decided = true; S.addItem(w.G, 'receipt'); w.toast(RW.Objective(w.G)); w.autosave = true; } return; }
    // 첫 수리: E를 누르고 있으면 채워지고, 떼면 처음부터
    f.acid_fixing = true; e.fix = 0; e.act = 'exposed'; w.temp.hint = 'E를 누르고 있기'; let tick = 0;
    yield () => { const on = w.input.held.act; if (on) { e.fix += RW.DT / 1.7; const n = Math.floor(e.fix * 12); if (n !== tick) { tick = n; w.sfx('repair_tick', { pitch: .8 + e.fix * .8 }); w.fx('spark', e.x + 4, e.y - 22, { n: 4 }); } } else { if (e.fix > .05) w.sfx('repair_break'); e.fix = 0; tick = 0; } return e.fix >= 1; };
    delete f.acid_fixing; e.fix = 0; e.act = null; w.temp.hint = null; S.takeItem(w.G, 'power_coil'); w.sfx('acid_repair'); w.fx('repaired', e.x, e.y - 20); e.wake = w.time; yield .9; const back = !!f.acid_left;
    yield { say: back ? 'acid_return_fixed' : 'acid_repaired' }; f.acid_repaired = true; delete f.acid_left; f.acid_decided = true; if (!S.count(w.G, 'receipt')) S.addItem(w.G, 'receipt'); w.remove(e); w.add({ kind: 'cabin_blanket', x: e.x + 15, y: e.y + 4 }); w.joinAcid(e.x, e.y); w.temp.dialogueBottom = false; w.camTo = null; w.toast('어시드와 함께 간다. Q로 주변의 시간을 늦춘다.', 'acid'); w.toast(RW.Objective(w.G)); w.autosave = true;
  };

  // ---- 숲 ----
  X.forest_enter = function* (w) { if (w.flag('ev_forest')) return; w.set('ev_forest'); yield .4; yield { say: 'forest_start' }; };
  X.clod_first = function* (w) { yield { say: 'clod_first' }; w.toast('J 공격 · K 방어 · Space 점프'); };
  X.forest_bioment = function* (w) {
    if (w.flag('met_bioment')) return;
    const p = w.player, north = p.y < 8 * 32, right = north ? -1 : 1;
    const spots = [[right * 70, north ? 35 : -10], [-right * 70, 10], [0, 74]];
    const [dx, dy] = spots.find(([x, y]) => !w.blocked(p.x + x, p.y + y, 16, 8, true)) || spots[0];
    const b = w.add({ kind: 'npc', sprite: 'bioment', name: 'bioment', x: p.x + dx * 1.75, y: p.y + dy, talk: null });
    w.look(p.x + dx * .47, p.y + dy * .4 - 22, 1.05); yield .5;
    yield* w.walk(b, p.x + dx, p.y + dy, 85, 2);
    b.dir = U.dir4(p.x - b.x, p.y - b.y);
    p.dir = U.dir4(b.x - p.x, b.y - p.y);
    yield { say: 'forest_bioment' };
    p.sceneTilt = .7; w.fade = 1; yield .45; w.fade = 0; yield .3; delete p.sceneTilt;
    yield { say: 'forest_bioment_wake' };
    p.sceneSpoon = true;
    yield { say: 'forest_bioment_spoon' };
    const a = U.ang(p, b);
    for (const word of ['하나.', '둘.', '셋.', '넷.']) {
      const x = b.x + Math.cos(a) * 10, y = b.y + Math.sin(a) * 10;
      if (!w.blocked(x, y, 12, 7, true)) yield* w.walk(b, x, y, 55, .25);
      b.dir = U.dir4(p.x - b.x, p.y - b.y); w.bubble(b, word, .32); yield .18;
    }
    b.sceneTilt = Math.cos(a) > 0 ? .15 : -.15;
    w.sfx('bonk'); w.kick(2);
    const bark = w.map.props.filter(q => /^tree|^pine|^blossom/.test(q.name || '') && U.dist(q, b) < 50)
      .sort((c, d) => U.dist(c, b) - U.dist(d, b))[0];
    if (bark) w.fx('dust', bark.x, bark.y - 12, { n: 4 });
    yield .2; b.sceneTilt = 0; p.sceneSpoon = false;
    const food = ['item_redbean_bread', 'item_milk'].map((art, i) => w.add({ kind: 'look', art, x: p.x + 12 + i * 17, y: p.y + 15, draw: (ctx, e, world, renderer) => renderer.prop(ctx, RW.PROPS[e.art], e.x, e.y) }));
    yield { say: 'forest_bioment_offer' };
    for (const item of food) w.remove(item);
    w.set('met_bioment'); w.give('redbean_bread', 1); w.give('milk', 1); w.G.hp = w.G.maxHp;
    w.fx('heal', p.x, p.y - 20); w.sfx('heal'); yield .5;
    b.dir = 0; b.talk = 'forest_bioment_again'; w.camTo = null; w.autosave = true;
  };
  X['fixed:secon'] = function* (w) { yield { say: 'secon_fixed' }; };
  X['fixed:terby'] = function* (w, e) { yield { say: 'terby_fixed' }; const d = w.find('gate', 'swollen'), gx = d ? d.x : e.x, gy = d ? d.y : e.y; w.look(gx, gy, 1.2); if (Math.hypot(e.x - gx, e.y - gy) < 500) yield* w.walk(e, gx - 30, gy + 34, 130, 5); w.set('forest_gate'); if (d) { d.open = true; w.unblock(d); d.k = 1; } w.sfx('gate_open', { vol: .5 }); yield .9; w.reload(); };
  X['fixed:dinosor'] = function* (w, e) { S.takeItem(w.G, 'tarp'); yield { say: 'dinosor_fixed' }; const q = { x: 17 * 32, y: 29.4 * 32 }; w.look(q.x, q.y, 1.2); yield* w.walk(e, q.x - 50, q.y + 10, 70, 7); w.sfx('drill'); w.kick(5); w.fx('dirt', q.x, q.y, { n: 30 }); yield .8; w.add({ kind: 'chest', x: q.x, y: q.y, id: 'fossil', item: ['heart_screw', 'bent_plate'], bits: 20 }); yield { say: 'dinosor_dig' }; };

  X.dinosor_meet = function* (w) {
    const e = w.robots('dinosor')[0], p = w.player;
    if (!e || e.repaired || e.broken) return;
    const was = w.temp.dialogueBottom;
    w.temp.dialogueBottom = true;
    w.look(e.x * .64 + p.x * .36, e.y * .5 + p.y * .5 + 4, 1.07);
    e.sinkUnder = 56; e.dir = p.x < e.x ? 3 : 2;
    let t = 0;
    yield () => { t = Math.min(.62, t + RW.DT); e.sinkUnder = Math.round(56 * (1 - t / .62)); return t >= .62; };
    const leafX = e.x + (p.x < e.x ? 23 : -23);
    w.fx('leaves', leafX, e.y - 76, { n: 1 });
    e.dir = p.x < e.x ? 3 : 2; yield .21;
    e.dir = p.x < e.x ? 2 : 3; e.face = U.ang(e, p);
    w.sfx('stomp'); w.kick(4);
    const a = U.ang(e, p); w.move(p, 14 * Math.cos(a), 14 * Math.sin(a), { pits: true });
    p.dir = U.dir4(e.x - p.x, e.y - p.y);
    yield .34; yield { say: 'dinosor_meet' };
    w.temp.dialogueBottom = was; e.aggro = true; e.t = 0;
  };

  // ---- 마을 ----
  X.village_enter = function* (w) {
    const f = w.G.flags; if (!f.ev_village) {
      f.ev_village = true; yield .4;
      const p = w.player;
      if (!f.acid_repaired) {
        const tree = w.map.props.filter(t => /^(tree|blossom|pine)/.test(t.name)).sort((a, b) => U.dist(a, p) - U.dist(b, p))[0];
        if (tree) {
          const angle = U.ang(p, tree), x = p.x + Math.cos(angle) * 29, y = p.y + Math.sin(angle) * 29;
          if (!w.blocked(x, y, p.hw, p.hh, true)) yield* w.walk(p, x, y, 73, .65);
        }
        p.sceneSalute = true;
      }
      w.temp.dialogueBottom = true; yield { say: 'village_arrive' };
      p.sceneSalute = false; yield* X.village_neck(w);
      w.temp.dialogueBottom = false;
    }
    if (f.repaired_secon && !f.ev_delivery) { f.ev_delivery = true; const p = w.player, s = w.add({ kind: 'npc', sprite: 'secon', name: 'secon', x: p.x + 220, y: p.y - 60, talk: 'secon_ride' }); w.look(p.x + 40, p.y, 1.25); yield* w.walk(s, p.x + 40, p.y - 6, 210); w.sfx('bonk', { vol: .4 }); yield { say: 'secon_delivery' }; w.give('cream_bread', 1); }
  };
  // 마을을 떠나는 관문. 바이오먼트를 만나고, 마을 일을 거든 뒤에야 떠날 수 있고, 문 앞에서 바이오먼트가 막아선다
  const HELP = ['toyrup', 'firut', 'prat', 'dicker', 'construp', 'dinosor'];
  const harmedVillage = f => HELP.some(k => f['broke_' + k] || f['mended_' + k]);
  X.bioLeft = G => Math.max(0, (G.flags.acid_repaired ? 2 : 1) - HELP.filter(k => G.flags['repaired_' + k] || G.flags['broke_' + k]).length);
  X.canLeaveVillage = G => {
    const f = G.flags;
    return f.ev_bio_supper || f.bioment_test_done || (f.broke_bioment && X.bioLeft(G) === 0);
  };
  X.tunnel_deny = function* (w) {
    const f = w.G.flags;
    if (!f.ev_bio_village && !f.broke_bioment) { yield { say: 'tunnel_deny' }; return; }
    if (X.bioLeft(w.G)) { yield { say: 'tunnel_early' }; return; }
    yield { say: f.ev_supper_on ? 'tunnel_after_invite' : 'tunnel_return_to_bioment' };
  };
  // 떠나기 전날 저녁. 먹고, 묻고, 하룻밤을 잔다
  X.bio_supper = function* (w) {
    const f = w.G.flags; if (!f.ev_supper_on || f.ev_bio_supper) return; const p = w.player, b = w.add({ kind: 'npc', sprite: 'bioment', name: 'bio_cook', x: 5.6 * 32, y: 6.6 * 32, talk: null, dir: 0 }); w.emit({ music: 'village_night' }); w.map.dark = .3; yield .4; yield* w.walk(p, 9 * 32, 9.6 * 32, 110, 4); p.dir = 1; p.sceneSeat = true; w.look(8.4 * 32, 7.3 * 32, 1.7); yield* w.walk(b, 9 * 32, 6.6 * 32, 78, 3); b.dir = 0; yield { say: 'bio_supper_1' }; yield* w.walk(b, 5.7 * 32, 5.7 * 32, 75, 3); b.dir = 1; yield { say: 'bio_supper_hearth' }; yield* w.walk(b, 9 * 32, 6.6 * 32, 75, 3); b.dir = 0; yield { say: 'bio_supper_ask' }; yield { say: 'bio_supper_2' };
    w.temp.bioBed = { x: 13.9 * 32, y: 8.42 * 32 };
    const bed = w.temp.bioBed;
    yield* w.walk(b, 12.1 * 32, 8.1 * 32, 84, 3);
    b.dir = 3; w.look(bed.x - 27, bed.y - 41, 1.55);
    yield .35; bed.spreadAt = w.time; yield .95;
    yield { say: 'bio_supper_bed' }; w.set('bio_shoulder_seen'); w.sfx('heal'); w.G.hp = w.G.maxHp;
    p.sceneSeat = false;
    yield* w.walk(p, 12.1 * 32, 9.4 * 32, 110, 3);
    w.fade = 1; w.emit({ music: null }); yield .7;
    w.map.dark = .73; bed.lie = true;
    const roomLights = w.map.lights;
    w.map.lights = [{ x: 10.7 * 32, y: 8.5 * 32, r: 108, color: '#b1bcdd' }];
    b.x = 9 * 32; b.y = 7.73 * 32; b.dir = 0; b.sceneSeat = true;
    const chair = w.map.props.find(prop => prop.name === 'cabin_story_chair');
    if (chair) chair.y += 29;
    w.temp.bioBasket = { x: 9 * 32, y: 8 * 32 - 20, start: w.time };
    w.look(11 * 32, 7.9 * 32, 1.38); w.fade = 0;
    yield .9; yield { say: 'bio_supper_night' };
    b.dir = 3; yield .5; w.fade = 1; yield .6;
    delete w.temp.bioBasket; delete w.temp.bioBed; w.remove(b); w.map.dark = 0;
    if (chair) chair.y -= 29;
    w.map.lights = roomLights; w.set('ev_bio_supper'); p.x = 12.2 * 32; p.y = 9.4 * 32; p.dir = 2; const stove = w.map.props.find(prop => prop.name === 'cab_stove'); if (stove) { stove.name = 'cabin_story_stove'; stove.d = RW.PROPS[stove.name]; stove.anim = null; } w.map.lights = w.map.lights.filter(light => light.color !== '#ff9a5a'); w.fade = 0; w.camTo = null; yield .6; yield { say: 'bio_supper_morning' }; if (!S.count(w.G, 'basket')) S.addItem(w.G, 'basket'); w.give('redbean_bread', 2); w.toast('마을 북동쪽, 터널로 가는 길이 열렸다.'); w.autosave = true;
  };
  X.radio_call = function* (w, c) { yield* RW.callScript(w, c); };
  // 열세 그루 길
  X.s1_road_enter = function* (w) { if (w.flag('ev_road_in') || w.flag('bioment_test_done')) return; w.set('ev_road_in'); yield .6; yield { say: 's1_road_in' }; };
  X.s1_read_tree = function* (w, e) {
    if (!e) return;
    w.set('read_road_tree_' + e.tree);
    if (Array.from({ length: 13 }, (_, i) => i).every(i => w.flag('read_road_tree_' + i))) w.set('read_road_all');
    yield { say: [{ who: '', text: e.text }] };
  };
  X.s1_pass_tree = function* (w, trigger) {
    const i = Number(trigger.id.slice('tree_'.length));
    yield* X.s1_read_tree(w, w.ents.find(e => e.tree === i));
  };
  X.s1_road_mid = function* (w) { w.set('ev_road_mid'); yield { say: 's1_road_mid' }; };
  X.s1_road_near = function* (w) { w.set('ev_road_near'); w.look(w.player.x + 260, w.player.y - 30, 1); yield 1.6; yield { say: 's1_road_near' }; w.camTo = null; };
  X.s1_road_deny = function* () { yield { say: 's1_road_block' }; };
  X.s1_road_retry = function* (w) { const e = w.robots('bioment')[0]; if (e) { w.player.x = e.x - 200; w.player.y = e.y + 100; } };
  X.s1_road_boss = function* (w) {
    const f = w.G.flags, p = w.player, e = w.robots('bioment')[0]; if (!e || e.broken || f.bioment_test_done) return; const again = f.ev_bio_boss; w.emit({ music: null }); yield* w.walk(p, 76 * 32, 15.4 * 32, 90, 6); p.dir = 1; p.aim = -Math.PI / 2; w.look(e.x, e.y + 50, 1.35); yield again ? .3 : 1; if (!again) { yield* w.walk(e, 76 * 32, 11.2 * 32, 34, 5); w.sfx('stomp'); w.kick(5); } e.dir = 0; yield { say: again ? 'bioment_boss_again' : 'bioment_boss' }; w.set('ev_bio_boss'); w.camTo = null; yield { battle: e };
  };
  X.bioment_pass = function* (w, e) {
    const p = w.player; w.G.hp = w.G.maxHp; w.set('bioment_test_done'); w.emit({ music: 'village_night' }); p.x = 76 * 32; p.y = 14.6 * 32; p.dir = 1; e.aggro = false; e.act = null; w.look((p.x + e.x) / 2, (p.y + e.y) / 2 - 38, 1.22); yield .6; yield { say: 'bioment_boss_end' }; yield* w.walk(e, 71.4 * 32, 11 * 32, 44, 6); e.dir = 3; e.home = { x: e.x, y: e.y }; w.look((p.x + e.x) / 2, (p.y + e.y) / 2 - 38, 1.18); for (let i = 0; i < 5; i++) { w.fx('leaves', p.x + (w.rng() - .5) * 260, p.y - 120, { n: 6 }); yield .12; } yield { say: 'bioment_boss_bye' }; w.camTo = null; w.emit({ music: null }); w.autosave = true;
  };
  // 값을 매긴 굴
  X.s1_prices_enter = function* (w) { if (w.flag('ev_prices_in') || w.flag('greedy_earth_done')) return; w.set('ev_prices_in'); yield .5; yield { say: 's1_prices_in' }; };
  X.s1_prices_mid = function* (w) { w.set('ev_prices_mid'); w.kick(6); w.sfx('boss_rumble', { vol: .5 }); yield .6; yield { say: 's1_prices_mid' }; };
  X.s1_prices_end = function* (w) { w.set('ev_prices_end'); w.look(52.6 * 32, 9 * 32, 1.5); yield .8; yield { say: 's1_prices_end' }; w.camTo = null;
  };
  X.bioment_talk = function* (w, e) {
    const f = w.G.flags; if (f.broke_bioment) return; if (f.bioment_test_done) { if (w.G.hp < w.G.maxHp) { w.G.hp = w.G.maxHp; w.sfx('heal'); w.fx('heal', w.player.x, w.player.y - 20); } const k = e.mem.n = (e.mem.n || 0) + 1; if (f.greedy_earth_done && !f.ev_bio_after) { f.ev_bio_after = true; yield { say: 'bioment_after' }; return; } if (k > 2 && !e.repaired) { yield* X.bioment_shoulder(w, e); return; } yield { say: k % 2 ? 'bioment_again' : e.repaired ? 'bioment_again3' : 'bioment_again2' }; return; }
    w.look((e.x + w.player.x) / 2, e.y + 10, 1.25);
    if (!f.ev_bio_village) {
      f.ev_bio_village = true;
      yield { say: 'village_bioment' };
    } else if (X.bioLeft(w.G)) {
      yield { say: 'bioment_wait' };
    } else if (!f.ev_supper_on) {
      if (harmedVillage(f)) yield { say: 'bioment_ready_hurt' };
      yield { say: 'bio_supper_call' };
      w.set('ev_supper_on');
      w.map.dark = Math.max(w.map.dark || 0, .18);
      w.camTo = null;
      const T = RW.TILE;
      if (e.y > 35 * T) {
        yield* w.walk(e, 35.6 * T, 37.9 * T, 92, 4);
        yield* w.walk(e, 38.4 * T, 34.1 * T, 92, 4);
      }
      yield* w.walk(e, 38.94 * T, 31.6 * T, 92, 5);
      yield* w.walk(e, 38.94 * T, 30.57 * T, 68, 2);
      w.remove(e);
      w.autosave = true;
    }
    w.camTo = null;
  };
  // 부순 수에 따라 물건이 줄지 않게, 가진 장비만 뺀다
  X.medica_talk = function* (w) {
    const f = w.G.flags; if (!f.ev_medica) { f.ev_medica = true; yield { say: 'village_medica' }; } else if (yield* X.medica_oil(w)) { w.temp.med = true; return; } else if (f.greedy_earth_done && !f.ev_medica_after) { f.ev_medica_after = true; yield { say: 'medica_after' }; } else if (!w.temp.med) yield { say: 'village_medica_again' }; else yield { say: 'medica_shop' }; w.temp.med = true;
    const goods = ['redbean_bread', 'cream_bread', 'milk', 'bio_candy', 'bio_choco', 'fried_bug', ...['hood', 'helmet', 'hammer', 'shovel'].filter(i => !S.count(w.G, i) && !S.has(w.G, i))]; const n = f.medica_heart_n || 0; if (n < 3) goods.push({ id: 'heart_up', uiIcon: 'heart4', name: '심장 운동', price: [60, 120, 240][n], desc: '최대 생명력 +1', boost: q => { q.G.flags.medica_heart_n = n + 1; q.G.maxHp++; q.G.hp = q.G.maxHp; }, done: '최대 생명력이 1 늘었다.' }); RW.Menus.open(w, 'shop', { goods, who: 'medica' });
  };
  X.toyrup_meet = function* (w, e) { w.look(e.x, e.y, 1.3); yield { say: 'village_toyrup' }; if (!w.flag('ev_first_read')) { w.set('ev_first_read'); yield { say: 'acid_first' }; } e.aggro = true; yield { say: 'toyrup_near' }; };
  X.toyrup_friend = function* (w, e) {
    if (yield* X.toyrup_gift(w)) return;
    if (w.flag('chest_hill')) { yield { say: (e.mem.n = (e.mem.n || 0) + 1) % 2 ? 'toyrup_again' : 'toyrup_again2' }; return; } yield { say: 'toyrup_spring' }; const p = w.player, q = w.map.spawns.hill, a = { x: e.x, y: e.y }; w.sfx('toy_unwind'); w.sfx('jump'); let t = 0; p.x = a.x; p.y = a.y; p.dir = 3;
    yield () => { t += RW.DT / 1.1; const k = Math.min(1, t); p.x = U.lerp(a.x, q.x, k); p.y = U.lerp(a.y, q.y, k); p.z = Math.sin(k * Math.PI) * 120 + .01; return k >= 1; }; p.z = 0; w.sfx('land'); w.kick(4); w.fx('dust', p.x, p.y, { n: 12 }); if (w.acid) { w.acid.x = p.x - 20; w.acid.y = p.y; w.acid.trail = []; }
  };
  X.hill_down = function* (w) { const p = w.player, a = { x: p.x, y: p.y }, q = RW.Levels.dropAt(w, p.x, w.map.spawns.hill.y + 60, 0, 2) || { x: 29.4 * 32, y: 54.4 * 32 }; let t = 0; w.sfx('jump'); p.dir = 0; yield () => { t += RW.DT / .7; const k = Math.min(1, t); p.x = U.lerp(a.x, q.x, k); p.y = U.lerp(a.y, q.y, k); p.z = Math.sin(k * Math.PI) * 60 + .01; return k >= 1; }; p.z = 0; w.sfx('land'); };
  X.firut_reach = function* (w) { yield { say: 'firut_reach' }; w.set('got_firut_gift'); w.give('hood'); w.G.bits += 15; w.autosave = true; };
  X.prat_valve = function* (w, e) { const prat = w.robots('prat')[0]; if (!prat || prat.broken) return; if (!w.flag('ev_valve')) { w.set('ev_valve'); yield { say: 'prat_valve' }; } w.temp.valves = (w.temp.valves || 0) + 1; w.sfx('water_flow'); w.fx('splash', e.x, e.y); if (w.temp.valves >= 2) { w.look(prat.x, prat.y, 1.2); yield .9; w.fx('splash', prat.x, prat.y); } };
  X['fixed:prat'] = function* (w) { yield { say: 'prat_fixed' }; w.sfx('water_flow'); w.reload(); w.give('bio_candy', 2); if (!w.flag('ev_vine')) { w.set('ev_vine'); yield { say: 'prat_vine' }; } };
  X['fixed:construp'] = function* (w) { yield { say: 'construp_fixed' }; if (!S.count(w.G, 'hammer') && !S.count(w.G, 'power_hammer')) { w.give('hammer'); S.equip(w.G, 'hammer'); } };
  X['fixed:dicker'] = function* (w) { yield { say: 'dicker_fixed' }; w.give('round_stone', 1); };
  X.bench = function* (w) {
    const f = w.G.flags, tune = () => { delete f.wrench_tuned; const old = w.G.weapon; if (S.upgrade(w.G, 'wrench')) { f.wrench_tuned = true; if (old === 'wrench' || !old) S.equip(w.G, 'wrench_tuned'); w.sfx('item_get'); w.toast('손질한 스패너 · 공격 +1', 'wrench'); w.autosave = true; } };
    if (S.count(w.G, 'wrench')) { yield { say: f.acid_repaired ? 'upgrade_bench_acid' : 'upgrade_bench' }; if (f.acid_repaired || f.wrench_tuned) tune(); return; }
    if (S.canUpgrade(w.G, 'robe').ok && !S.forgeOpen(w.G)) { yield { say: 'upgrade_robe' }; S.upgrade(w.G, 'robe'); w.sfx('item_get'); w.toast('덧댄 두루마기 · 방어 +1', 'robe'); w.autosave = true; return; }
    if (S.forgeOpen(w.G) || S.count(w.G, 'robe')) { RW.Menus.open(w, 'bench'); return; } yield { say: 'upgrade_bench_again' };
  };
  X.trio_hello = function* () { yield { say: 'village_trio' }; };
  X.trio_device = function* (w) { const f = w.G.flags; yield { say: 'trio_device' }; if (f.repaired_secon && f.repaired_terby && f.repaired_firut && !f.trio_gift) { yield { say: 'trio_all_fixed' }; f.trio_gift = true; w.give('heart_screw'); w.autosave = true; } else if (f.trio_gift && !f.seek_done) { yield { say: f.seek_on ? 'seek_hint' : 'seek_ask' }; if (!f.seek_on && !w.lastChoice) { f.seek_on = true; w.autosave = true; } } };

  // ---- 터널과 바다 ----
  X.tunnel_enter = function* (w) { const f = w.G.flags; if (!f.ev_tunnel) { f.ev_tunnel = true; yield .4; yield { say: 'tunnel_enter' }; if (f.repaired_construp) { w.look(19 * 32, 14 * 32, 1.1); yield .8; yield { say: 'construp_open' }; } if (f.repaired_dicker) { w.look(7 * 32, 21.6 * 32, 1.2); w.sfx('drill'); w.kick(6); w.fx('dirt', 7 * 32, 22.4 * 32, { n: 30 }); yield .8; yield { say: 'dicker_dig' }; } } };
  X['fixed:spanner'] = function* (w) { yield { say: 'spanner_fixed' }; const x = 27.5 * 32, y = 13 * 32; w.look(x, y, 1.1); yield .6; w.reload(); w.look(x, y, 1.1); w.sfx('gate_open'); w.fx('dust', x, y, { n: 20 }); yield .6; yield { say: 'spanner_bridge' }; };
  RW.Things.define('s1_rest_train', { solid: [-104, -22, 208, 22], init(e) {
    e.draw = (b, q, w, render) => {
      const x = Math.round(q.x), y = Math.round(q.y);
      const rect = (c, dx, dy, a, h) => { b.fillStyle = c; b.fillRect(x + dx, y + dy, a, h); };
      render.shadow(b, x, y + 3, 111, 9, .45);
      rect('#302935', -107, -84, 214, 73); rect('#443b46', -103, -92, 206, 10);
      rect('#5c535c', -96, -102, 190, 13); rect('#70676b', -90, -106, 177, 8);
      rect('#93837d', -87, -105, 170, 2);
      rect('#5b5658', -102, -89, 203, 65); rect('#686366', -102, -82, 203, 17);
      rect('#726658', -103, -24, 206, 8); rect('#9c835f', -102, -32, 203, 3);
      for (const x of [-80, -55, 54, 79]) {
        rect('#312a35', x - 10, -19, 20, 19); rect('#60565c', x - 7, -16, 14, 13);
        rect('#8a7670', x - 2, -14, 4, 8);
      }
      for (const left of [-86, -52, 8, 47]) {
        rect('#352c39', left - 2, -80, 33, 30); rect('#765f60', left, -78, 29, 27);
        rect('#3a3a49', left + 2, -76, 25, 23); rect('#626675', left + 3, -75, 19, 2);
        if (q.riders) {
          const sprite = left < -65 ? 'aaron' : left === -52 && w.acid ? 'acid' : null;
          if (sprite) {
            b.save(); b.beginPath(); b.rect(x + left + 2, y - 75, 25, 22); b.clip();
            render.sprite(b, sprite, RW.SPRITES[sprite].rows.down, 1, x + left + 14, y - 54, { sx: .47, sy: .47, a: .84 });
            b.restore();
          }
        }
        rect('rgba(204,202,188,.22)', left + 3, -74, 2, 18);
        rect('#55474a', left + 9, -45, 11, 1); rect('#857471', left + 27, -47, 2, 11);
      }
      for (const dx of [-100, -61, 41, 82]) { rect('#4c444c', dx, -81, 2, 53); rect('#a8906b', dx + 1, -86, 2, 2); }
      for (let i = 0; i < 18; i++) { const dx = (i * 37) % 190 - 95, dy = -16 - i % 5; rect(i % 2 ? '#62504a' : '#876858', dx, dy, 2 + i % 3, 1); }
      rect('#332b35', -20, -88, 25, 70);
      rect(q.open ? '#221d29' : '#746765', -17, -85, 20, 66);
      if (!q.open) { rect('#4d414b', -15, -79, 15, 19); rect('#a89272', -3, -48, 3, 5); }
      rect('#6d5b54', -19, -20, 24, 3); rect('#aaa08a', -20, -17, 26, 2);
    };
  } });
  X.tunnel_rest = function* (w) {
    const car = w.find('s1_rest_train'), p = w.player;
    if (car) {
      car.open = true; w.look(car.x - 20, car.y - 48, 1.3);
      w.sfx('creak'); yield .32;
      yield* w.walk(p, car.x - 6, car.y + 8, 104, 2.8);
      car.riders = true; car.open = false; w.temp.transportRiders = true;
      w.temp.dialogueBottom = true; yield .45;
    }
    if (!w.flag('rested')) yield { say: 'tunnel_rest' };
    w.set('rested'); w.G.hp = w.G.maxHp; w.sfx('heal');
    if (car) {
      yield .55; car.riders = false; car.open = true; w.temp.transportRiders = false;
      yield* w.walk(p, car.x - 6, car.y + 36, 88, 1.1); car.open = false;
      w.temp.dialogueBottom = false;
    }
    w.fx('heal', p.x, p.y - 20); w.toast('푹 쉬었다. 생명력이 가득하다.'); w.autosave = true;
  };
  X.ending_sea = function* (w) { if (w.flag('s1_sea_seen') || w.flag('section1_done')) return; w.set('s1_sea_seen'); w.look(24 * 32, 17 * 32, 1); yield .8; yield { say: 'ending_sea' }; };
  X.section_end = function* (w) { yield* X.ending_sea(w); w.set('section1_done'); w.set('cleared_section_1'); if (RW.s1Gate(w.G)) w.set('hostile'); if (RW.SECTIONS[2] && RW.SECTIONS[2].start) { const s = RW.SECTIONS[2].start; w.G.section = 2; w.travel(s.map, s.spawn); return; } yield { say: 'next_version' }; const p = w.player; p.y -= 40; w.autosave = true; w.emit({ chapterEnd: 1 }); };
})(globalThis);
