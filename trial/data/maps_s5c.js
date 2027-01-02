// 인물의 공간. 제네르의 방과 복도, 플라인의 둥지와 높은 다리, 미스칩의 방. 사는 곳을 보고, 길을 걷고, 그 끝에서 마주 선다
(function (g) {
  'use strict'; const RW = g.RW, M = RW.Maps, U = RW.U, T = 32, look = RW.mapLook;
  const beat = (w, k, v = .3) => { const t = w.temp; t.beat = (t.beat || 1) - RW.DT; if (t.beat <= 0) { t.beat = 1.8 - k; w.sfx('stomp', { vol: .08 + k * v, pitch: .6 }); if (k > .75) w.kick(1.3); } };
  RW.Things.define('hall_fixture', { init(e) {
    const rect = (b, c, x, y, w, h) => { b.fillStyle = c; b.fillRect(x, y, w, h); };
    if (e.detail === 'path') {
      e.floorDraw = (b, q, w, r) => {
        const x = Math.round(q.x), top = Math.max(106, (r.o.y >> 5) * 32);
        rect(b, '#51566a', x - 17, top, 34, q.y - top + 16);
        rect(b, '#6e7080', x - 13, top, 25, q.y - top + 16);
        rect(b, '#7e7c87', x - 7, top, 12, q.y - top + 16);
        for (let y = top; y < q.y + 16; y += 32) rect(b, '#605f73', x - 17, y, 34, 1);
      };
      return;
    }
    e.draw = (b, q, w, r) => {
      const x = Math.round(q.x), y = Math.round(q.y);
      if (q.detail === 'mirror') {
        rect(b, '#231e2d', x - 26, y - 65, 52, 66);
        rect(b, '#8f4348', x - 24, y - 64, 47, 64);
        rect(b, '#bc6259', x - 23, y - 63, 3, 52);
        rect(b, '#9db6bb', x - 20, y - 60, 40, 56);
        rect(b, '#c2ccd0', x - 16, y - 56, 1, 42);
        rect(b, '#6f939f', x + 12, y - 46, 6, 39);
        for (const [p, id] of [[w.player, 'aaron'], [w.acid, 'acid']]) {
          if (!p || Math.abs(p.x - q.x) > 48 || p.y < q.y - 2 || p.y - q.y > 83) continue;
          b.save(); b.beginPath(); b.rect(x - 20, y - 59, 40, 54); b.clip();
          r.sprite(b, id, RW.SPRITES[id].rows.down, 1, x + (p.x - q.x) * .4, y - 4, { sx: .63, sy: .82, a: .53 });
          b.restore();
        }
      } else if (q.detail === 'bed') {
        rect(b, '#26242d', x - 24, y - 69, 49, 71);
        rect(b, '#67626d', x - 22, y - 66, 45, 62);
        rect(b, '#c0b5a4', x - 18, y - 63, 37, 18);
        rect(b, '#d1c4ac', x - 14, y - 60, 29, 13);
        rect(b, '#a79d8d', x - 9, y - 58, 19, 9);
        rect(b, '#7d8587', x - 18, y - 45, 37, 42);
        rect(b, '#a1a7a1', x - 18, y - 45, 37, 7);
        rect(b, '#535961', x - 22, y - 3, 45, 5);
      } else if (q.detail === 'coat') {
        rect(b, '#39303a', x - 15, y - 56, 30, 52);
        rect(b, '#777d76', x - 11, y - 51, 23, 43);
        rect(b, '#60665e', x - 15, y - 49, 6, 37); rect(b, '#60665e', x + 10, y - 49, 7, 37);
        rect(b, '#9e9980', x - 10, y - 51, 7, 3); rect(b, '#9e9980', x + 5, y - 51, 7, 3);
        for (let i = 0; i < 5; i++) rect(b, i === 2 ? '#e58565' : '#c0af78', x, y - 42 + i * 6, 2, 2);
      } else if (q.detail === 'marks') {
        rect(b, '#38303b', x - 12, y - 26, 24, 23);
        rect(b, '#61515b', x - 11, y - 25, 22, 21);
        if (q.n === 2) {
          rect(b, '#9a8d87', x - 7, y - 20, 15, 5); rect(b, '#9a8d87', x - 3, y - 22, 5, 10);
        } else {
          for (let i = 0; i < (q.n === 3 ? 3 : 5); i++) rect(b, '#a48978', x - 8 + i * 3, y - 21 + i % 2, 1, 11);
          if (q.n !== 3) rect(b, '#b29b84', x - 8, y - 16, 15, 1);
          else rect(b, '#2b242d', x + 2, y - 19, 2, 2);
        }
      } else {
        const half = q.detail === 'doorSide' ? 13 : 28;
        rect(b, '#342c37', x - half - 3, y - 65, half * 2 + 6, 66);
        rect(b, '#282632', x - half, y - 59, half * 2, 58);
        rect(b, '#7b5f65', x - half - 3, y - 64, half * 2 + 6, 3);
        rect(b, '#69535c', x - half - 2, y - 61, 3, 62); rect(b, '#69535c', x + half - 1, y - 61, 3, 62);
        rect(b, '#827078', x - half, y - 3, half * 2, 3);
      }
    };
  } });
  // ---- 제네르: 방 → 전원 앞으로만 걸은 복도 → 마당 ----
  M.define('s3_hall', { name: '장군의 복도', w: 24, h: 46, music: null, dark: .45, onEnter: 's3_hall_in', build(b, f) {
    b.fill('base_wall'); b.rect(9, 3, 6, 41, 'base_floor'); b.rect(2, 29, 7, 8, 'base_floor'); b.rect(8, 32, 1, 3, 'base_floor', true); b.rect(9, 3, 1, 12, 'base_wall'); b.rect(14, 3, 1, 12, 'base_wall'); RW.S3Maps.walls(b, 'base'); b.spawn('south', 11.5, 42.4, 1); b.ent('hall_fixture', 11.5, 43.7, { detail: 'door' }); b.ent('hall_fixture', 11.5, 41, { detail: 'path' }); b.ent('hall_fixture', 8.6, 33.5, { detail: 'doorSide' }); b.exit(9, 3, 6, .8, 's3_base', 'yardgate');
    // 방: 눕지 않는 침대, 테두리를 그려 넣은 거울, 부치지 않은 편지
    b.ent('hall_fixture', 3.6, 31.4, { detail: 'bed' }); look(b, 3.6, 32, 'look_hall_bed', { r: 14, label: '침대' }); b.prop('desk_command', 6.4, 31); look(b, 6.4, 31.6, 'look_hall_desk', { r: 16, label: '책상' }); b.prop('radio_rack', 7.4, 36); b.prop('flag', 8.2, 30.6); b.prop('cab_calendar', 5, 29.4, { solid: null }); b.ent('hall_fixture', 7.6, 30.7, { detail: 'coat' }); b.ent('hall_fixture', 3.65, 34.4, { detail: 'mirror' }); look(b, 3.65, 34.6, 'look_hall_mirror', { r: 12, label: '거울' }); b.light(5, 32, 130, '#ffd9a0');
    for (let i = 0; i < 6; i++) { const y = 27 - i * 4.2; const n = y < 15 ? .9 : 0; b.prop('lantern_floor', 9.7 + n, y, { solid: null }); b.prop('lantern_floor', 14.3 - n, y, { solid: null }); const x = i % 2 ? (y < 17 ? 10.6 : 9.8) : (y < 17 ? 13.4 : 14.2); b.ent('hall_fixture', x, y - 1.6, { detail: 'marks', n: i }); b.ent('look', x, y - 1.6, { r: 10, label: '벽의 줄', text: ['벽에 줄이 그어져 있다. 걸음을 세던 줄이다. 전부 앞으로 난 걸음이다.', '줄 옆에 작은 글씨. 「좌우 확인 금지.」 누구에게 금지했는지는 적혀 있지 않다.', '날개 달린 그림자가 벽에 그려져 있다가 지워졌다. 지운 자리가 더 하얗다.', '「하나, 둘, 셋.」 넷은 없다. 넷이 있던 자리에 못 자국이 있다.', '바닥이 반들반들하다. 누군가 같은 자리를 십삼 년 동안 걸었다.', '마지막 줄. 「돌아서면 받을 수 있었나.」'][i] }); b.light(11.5, y, 80, '#ff8a6a'); }
  }, update(w) { const k = U.clamp((40 * T - w.player.y) / (36 * T), 0, 1); if (!w.script) beat(w, k * 1.05, .4); w.map.dark = .45 + k * .15; } });
  // ---- 플라인: 둥지 → 바람 부는 높은 다리 → 전망대 ----
  M.define('s4_nest', { name: '플라인의 둥지', w: 62, h: 20, music: null, onEnter: 's4_nest_in', start: w => { void w; }, build(b, f) {
    b.fill('sky'); RW.S4.sky(b); RW.S4.isle(b, 2, 5, 14, 11, 'air_floor'); b.rect(15, 9, 40, 2, 'bridge_h', true); RW.S4.isle(b, 53, 6, 7, 8, 'air_tile', 1); b.spawn('home', 11, 11.4, 2); b.spawn('bridge', 56, 10.1, 2); b.trigger('nest_room', 11, 8, 5, 6, 's4_nest_welcome', { if: '!ev_nest&!ev_nest_asked&!ev_flyin_meet' }); b.exit(59.2, 8, .8, 4, 's4_midair', 'deck', { if: G => G.flags.ev_nest_asked || G.flags.ev_flyin_meet, deny: 's4_nest_deny' });
    for (const [n, x, y] of [['laundry', 5.4, 6.6], ['mill_air', 14.4, 13.6], ['flower_pots', 12.6, 8], ['telescope', 3.4, 11], ['cab_shelf', 6.8, 7.4]]) b.prop(n, x, y); b.prop('cab_rug', 7.4, 11, { solid: null }); b.ent('nest_detail', 10, 10.3, { detail: 'bed' }); look(b, 10, 11, 'look_nest_bed', { r: 12, label: '잠자리' }); b.prop('cloud_lamp', 13.6, 7.4); b.ent('nest_detail', 6.8, 7.4, { detail: 'ledger' }); look(b, 6.8, 8, 'look_nest_shelf', { r: 14, label: '선반' }); b.ent('nest_detail', 4, 13.2, { detail: 'mail' }); look(b, 4, 13.6, 'look_nest_mail', { r: 14, label: '우편함' }); b.ent('nest_detail', 11.4, 13.6, { detail: 'gauge' }); b.prop('cab_chair', 8.2, 12, { solid: null }); look(b, 11.4, 13.8, 'look_nest_gauge', { r: 12, label: '낡은 고도계' });
    for (const y of [6, 15]) for (const x of [4, 7, 10, 13]) b.ent('nest_detail', x, y, { detail: 'rail' }); for (const [x, t] of [[22, 'look_bridge_1'], [32, 'look_bridge_2'], [43, 'look_bridge_3']]) { b.prop('cloud_lamp', x, 9.1, { solid: null }); look(b, x, 9.6, t, { r: 10, label: '안내판' }); }
  }, update(w, dt) {
    const guide = w.find('npc', 'flyin_home');
    if (!w.script && guide && !w.flag('ev_nest')) {
      const goal = Math.max(7 * T, w.player.x - 75);
      guide.dir = goal < guide.x ? 2 : 3;
      guide.x = U.approach(guide.x, goal, 160 * dt);
      guide.z = 23 + Math.sin(w.time * 4) * 5;
    }
    const k = U.clamp((w.player.x - 15 * T) / (40 * T), 0, 1); if (w.script) return; if (k > 0) { beat(w, k, .3); if (w.frame % Math.round(26 - k * 16) === 0) w.fx('leaves', w.cam.x + 330, w.cam.y + (w.rng() - .5) * 300, { n: 1 }); if (w.frame % 200 === 0) { w.sfx('wind', { vol: .25 + k * .5 }); w.kick(k * 3); } } } });
  // ---- 미스칩의 방 ----
  M.define('s4_misroom', { name: '부공장장의 방', w: 16, h: 12, indoor: true, music: 'village', onEnter: 's4_misroom_in', build(b) {
    b.fill('metal_wall'); b.rect(3, 3, 11, 7, 'carpet'); b.rect(8, 10, 2, 2, 'carpet', true); b.spawn('door', 8.5, 9.4, 1); b.exit(8, 11.2, 2, .8, 's4_fac_b', 'misroom'); b.prop('reason_paper', 8.6, 3.6); look(b, 8.6, 4, 'look_mis_frame', { r: 14, label: '한가운데의 액자' });
    for (const [n, x, y] of [['toy_plate', 5.4, 4.4], ['toy_bomb', 6.2, 8.8], ['toy_ball', 11.6, 8.6], ['toy_ball', 4.4, 7.4], ['toy_glue', 12, 6.8], ['mat', 8.6, 6.6], ['cushion', 10.6, 5]]) b.prop(n, x, y, { solid: null }); b.prop('cab_shelf', 6.6, 3.9); b.prop('hang_lamp', 10.6, 3.8, { solid: null }); b.prop('flower_pots', 3.8, 9.2); b.prop('crate', 4, 5); look(b, 4, 5.4, 'look_mis_toys', { r: 14, label: '장난감 상자' }); b.prop('kid_bench', 12.8, 5); look(b, 12.8, 5.4, 'look_mis_desk', { r: 14, label: '공작 책상' }); b.prop('locker', 12.8, 8.6); look(b, 12.6, 9, 'look_mis_mirror', { r: 14, label: '연습하는 거울' }); b.light(8.5, 6, 190, '#ffe2b0'); b.light(13, 5, 90, '#ffc0d8');
  } });
  void T;
})(globalThis);
