// 6섹션 맵 2: 화성. 추락한 분화구와 바람의 평원
(function (g) {
  'use strict';
  const RW = g.RW, M = RW.Maps, H = RW.S6, look = H.look, T = 32;
  const RED = '#ee8f66';
  // 폭풍 속 오퍼튜니티의 바퀴 자국. 가운데에서 큰 원을 한 번 그린다
  H.TRACK = (() => { const a = [[5, 24], [8, 20], [12, 16], [16, 12.5]]; for (let i = 0; i <= 10; i++) { const t = Math.PI * .75 + i / 10 * Math.PI * 2; a.push([19.6 + Math.cos(t) * 4.2, 10.8 + Math.sin(t) * 3.4]); } return a.concat([[21, 17], [18, 23], [20, 29], [25, 33], [30, 32], [34, 28], [38, 26]]); })();
  // 사진에 찍힌 자리 다섯. 둘에만 부품이 묻혀 있다. 짜임새가 저마다 다르다
  H.SITES = [
    { x: 45, y: 37, part: 1, props: [['stalagmite', -1.6, -.4], ['stalagmite_s', -.7, -1], ['rock_l', 1.7, -.3]] },
    { x: 58, y: 40, part: 0, props: [['stalagmite', -1.5, -.4], ['boulder', 1.4, -.5], ['rock_s', .4, -1.2]] },
    { x: 63, y: 31, part: 2, props: [['boulder', -1.5, -.5], ['boulder', -.4, -1.1], ['stalagmite_s', 1.5, -.4]] },
    { x: 33, y: 41, part: 0, props: [['rock_l', -1.6, -.4], ['rock_s', .2, -1.2], ['stalagmite_s', 1.6, -.5]] },
    { x: 48, y: 26, part: 0, props: [['boulder', -1.5, -.4], ['stalagmite', 1.4, -.6], ['stalagmite_s', .3, -1.2]] },
  ];
  // 볕을 꺾는 거울. 0 '/', 1 '\', 2 '-', 3 '|'
  H.RAY = { x: 45.5, y: 7.5, dx: 1, dy: 0 };
  H.MIRRORS = [{ n: 0, x: 52.5, y: 7.5, k: 3 }, { n: 1, x: 52.5, y: 14.5, k: 0 }, { n: 2, x: 60.5, y: 14.5, k: 2 }];

  M.define('s6_crater', { name: '추락한 분화구', w: 56, h: 40, music: 'mars', move: 's6_low', noAcid: true, onEnter: 's6_mars_wake', start: w => H.marsStart(w), update: (w, dt) => H.marsUpdate(w, dt), build(b, f) {
    b.fill('mars_rock'); b.blob(15, 23, 13, 11, 'mars_sand', .16); b.blob(39, 22, 14, 13, 'mars_sand', .16); b.blob(27, 9, 9, 5, 'mars_sand', .2); b.blob(26, 33, 7, 4, 'mars_sand', .2); b.road([[18, 15], [24, 10]], 4, 'mars_sand'); b.road([[31, 11], [37, 15]], 4, 'mars_sand'); b.road([[14, 31], [23, 34]], 4, 'mars_sand'); b.road([[29, 34], [37, 31]], 4, 'mars_sand'); b.rect(24, 21, 8, 4, 'mars_sand');
    b.road([[27.5, 13], [28.5, 20], [27, 25], [28, 30]], 3.4, 'mars_crack', { wob: .5, keep: false, not: ['mars_rock'] }); b.rect(26, 21, 4, 4, 'mars_crack'); b.blob(9, 30, 2.6, 1.8, 'mars_crack', .2); b.blob(45, 31, 3, 1.8, 'mars_crack', .2);
    b.blob(15, 22, 5, 4, 'mars_soil', .4); b.blob(40, 20, 6, 4, 'mars_soil', .4); b.rect(50, 20, 6, 3, 'mars_sand', true); H.faces(b, 'mars_rock', 'mars_face');
    H.tint(b, 'mars_sand', RED); b.ent('s6_sun', 0, 0, { id: 'sun', cx: 40, cy: 21, amp: 8 }); b.ent('s6_helmet', 0, 0); b.spawn('crash', 11.5, 23.5, 0); b.spawn('east', 47.5, 21, 2);
    b.prop('toolbox', 13.6, 23.4, { solid: null }); if (f.s6_song_night || f.repaired_curiosity) look(b, 13.6, 23.8, null, { scene: 'look_tag_mars' });
    b.robot('opportunity', 18.5, 19); b.robot('spirit', 33.5, 27);
    for (const [n, x, y] of [[1, 9.6, 17.5], [2, 21.4, 27.2]]) if (f.s6_opportunity >= 2 && !f.repaired_opportunity && !f['s6_screw' + n]) b.ent('s6_part', x, y, { flag: 's6_screw' + n, id: 'screw' + n });
    if (!f.s6_ice) { b.ent('s6_ice', 50.5, 23, { id: 'ice' }); } b.exit(54.6, 20, 1.2, 3, 's6_plain', 'west', { if: 's6_ice' });
    // 먼저 온 것들의 흔적
    b.prop('mat', 25.5, 8.6); look(b, 25.5, 8.8, '낙하산 천이다. 줄이 매듭지어진 채 그대로다. 누가 접지 못하고 간 게 아니라, 접을 손이 없었던 거다.'); b.prop('pipe', 29.6, 7.8); b.prop('crate_s', 23.6, 33.4); look(b, 23.6, 33.8, '상자 옆면의 글씨. "90일용." 뚜껑 안쪽에 바퀴 자국으로 그은 줄이 오천 개 가까이 있다.');
    b.prop('ruin_pillar', 44.4, 11.6); look(b, 44.4, 12, '깃대다. 천은 하얗게 바랬다. 무슨 색이었는지는 알 수 없다. 그래도 아직 서 있다.'); look(b, 8, 21, '모래에 떨어진 자국. 팔다리를 벌린 모양 그대로 찍혔다.');
    b.ent('chest', 26, 34.4, { id: 's6_crater', item: 'salad_ration', bits: 0 }); b.ent('chest', 41, 10.6, { id: 's6_crater2', item: 'pizza_ration', bits: 0 });
    b.scatter(['rock_l', 'boulder', 'rock_s', 'rock_s2', 'rock_v1', 'rock_v2', 'rock_v3', 'stalagmite_s'], 40, { gap: 2.4, on: ['mars_sand'], area: [2, 4, 20, 34] }); b.scatter(['rock_s', 'rock_v1', 'rock_v2', 'rock_v3'], 22, { gap: 2.2, on: ['mars_sand', 'mars_soil'], area: [29, 6, 21, 30], opts: { solid: null } });
  } });

  M.define('s6_plain', { name: '바람의 평원', w: 72, h: 48, music: 'mars', move: 's6_low', noAcid: true, onEnter: 's6_plain_enter', start: w => H.marsStart(w), update: (w, dt) => H.marsUpdate(w, dt), build(b, f) {
    b.fill('mars_rock'); b.blob(20, 23, 18, 20, 'mars_sand', .1); b.blob(46, 31, 22, 13, 'mars_sand', .1); b.blob(56, 11, 11, 7, 'mars_sand', .15); b.road([[44, 22], [47, 14], [50, 10]], 5, 'mars_sand'); b.rect(0, 23, 6, 3, 'mars_sand', true); b.road([[62, 31], [71, 25]], 5, 'mars_sand'); b.rect(66, 23, 6, 4, 'mars_sand', true);
    b.rect(43, 6, 6, 3, 'mars_sand', true); b.rect(50, 5, 5, 12, 'mars_sand', true); b.rect(58, 9, 6, 8, 'mars_sand', true); b.blob(38, 26, 5, 4, 'mars_soil', .3, true); b.road([[30, 41], [40, 36], [52, 37]], 2.2, 'mars_crack', { wob: .5, keep: false, not: ['mars_rock'] }); b.blob(55, 27, 3, 1.8, 'mars_crack', .2); b.blob(10, 33, 3, 2, 'mars_crack', .3);
    // 협곡의 바위 벽이 볕을 막는다
    b.rect(55, 4, 2, 9, 'mars_rock'); b.rect(66, 21, 4, 2, 'mars_rock'); b.rect(66, 27, 4, 2, 'mars_rock'); H.faces(b, 'mars_rock', 'mars_face'); H.tint(b, 'mars_sand', RED);
    const pt = ([x, y]) => [x * T, y * T]; b.ent('s6_tracks', 0, 0, { id: 'tracks', pts: H.TRACK.map(pt) }); b.ent('s6_helmet', 0, 0);
    b.spawn('west', 2.6, 24, 3); b.spawn('fire', 39.6, 27.4, 1); b.spawn('tower', 66, 25, 2); b.exit(0, 23, .8, 3, 's6_crater', 'east');
    b.robot('opportunity', 7, 22.6); b.robot('spirit', 5.4, 25.6); b.robot('sojourner', 38.5, 24.6); b.robot('curiosity', 60.5, 10.6);
    for (const [i, s] of H.SITES.entries()) { for (const [n, x, y] of s.props) b.prop(n, s.x + x, s.y + y); b.rect(Math.floor(s.x - 2), Math.floor(s.y - 1), 5, 3, 'mars_sand', true); if (!f['s6_dug' + i]) look(b, s.x, s.y + .6, null, { label: '파 보기', script: 's6_dig', site: i, id: 'site' + i, r: 6 }); }
    if (!f.repaired_curiosity || f.s6_song_night) { b.ent('s6_ray', 0, 0, { id: 'ray' }); } for (const m of H.MIRRORS) b.ent('s6_mirror', m.x, m.y, { n: m.n, id: 'mirror' + m.n });
    if (!f.s6_storm_done) { b.ent('s6_veil', 0, 0, { id: 'storm' }); b.force(4, 2, 30, 44, -16, 5, { if: 's6_storm_on&!s6_storm_done' }); b.trigger('storm', 6, 2, 4, 44, 's6_storm', { if: '!s6_storm_on' }); } b.trigger('circle', 19, 6, 6, 9, 's6_storm_circle', { if: '!s6_storm_done' }); b.trigger('calm', 32, 22, 5, 14, 's6_storm_end', { if: 's6_storm_on&!s6_storm_done' });
    b.ent('s6_boulder', f.s6_tower_open ? 65 : 67.4, f.s6_tower_open ? 21.6 : 26.4, { id: 'boulder', open: !!f.s6_tower_open }); b.ent('gate', 69.4, 26.6, { gw: 20, gh: 128, art: 'gate_iron_v', openIf: 's6_tower_open', id: 'towergate' }); b.exit(70.8, 23, 1.2, 4, 's6_tower', 'south', { if: 's6_tower_open' });
    b.trigger('down', 40, 16, 26, 28, 's6_greedy_down', { if: 'song_done&!s6_greedy_seen' });
    look(b, 43.6, 7.4, '볕이 드는 바위턱. 누가 금속판을 세워 두었다. 볕을 어디로 보내려던 걸까.'); b.prop('greedy_heap', 27, 13); look(b, 27, 13.4, '모래에 묻힌 착륙선의 다리. 명판에 이름들이 빽빽하다. 로봇 이름은 하나도 없다.'); look(b, 63.4, 15.6, '바위에 바퀴로 새긴 금. 한 해에 하나씩. 마지막 금 옆에 음표가 있다.');
    b.scatter(['rock_l', 'boulder', 'rock_s', 'rock_s2', 'stalagmite_s', 'rock_v1'], 60, { gap: 2.2, on: ['mars_sand'], area: [3, 3, 32, 41] }); b.scatter(['rock_s', 'rock_v1', 'rock_v2', 'rock_v3'], 40, { gap: 1.8, on: ['mars_sand', 'mars_soil'], area: [38, 5, 30, 38], opts: { solid: null } });
    // 자국 위에는 바위를 두지 않는다
    for (const p of [...b.props]) if (/^rock|^boulder|stalag/.test(p.name) && p.x < 38 * T) { for (let i = 1; i < H.TRACK.length; i++) { const [a, q] = [pt(H.TRACK[i - 1]), pt(H.TRACK[i])]; if (RW.U.segDist(p.x, p.y, ...a, ...q) < 44) { b.props.splice(b.props.indexOf(p), 1); b.blocks = b.blocks.filter(k => !(k.prop === p.name && Math.abs(k.x + k.w / 2 - p.x) < 2 && p.y - k.y < 40 && p.y >= k.y)); break; } } }
  } });
})(globalThis);
