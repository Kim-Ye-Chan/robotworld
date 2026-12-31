// 7섹션 맵 2: 어긋난 공장 세 층과 옥상, 재대면의 감옥, 공룡 뼈 전시실
(function (g) {
  'use strict';
  const RW = g.RW, M = RW.Maps, T = 32;
  const K = RW.TileKinds; if (K.metal_floor === undefined) K.metal_floor = 0;
  const box = (b, t, x, y, w, h) => { b.fill('cave_top'); b.rect(x, y, w, h, t); };
  const belt = (b, x, y, w, h, v) => { b.force(x, y, w, h, v, 0); for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) { b.deco(i, j, 'rail_h'); b.mark(i, j); } };

  // 1층: 거꾸로 도는 벨트. 벨트 사이 쉼터에서 숨을 고른다
  M.define('s7_fac1', { name: '되감기는 공장 1층', w: 34, h: 18, music: 'glitch', dark: .25, onEnter: 's7_fac1_ev', build(b) {
    box(b, 'metal_floor', 2, 3, 30, 12); b.rect(9, 3, 1, 5, 'cave_top'); b.rect(9, 11, 1, 4, 'cave_top'); b.rect(21, 3, 1, 3, 'cave_top'); b.rect(21, 9, 1, 6, 'cave_top');
    belt(b, 10, 8, 11, 3, -62); belt(b, 10, 4, 11, 2, 54); belt(b, 22, 6, 7, 3, -62); b.spawn('west', 3.4, 9, 3); b.exit(2, 13.6, 2, 1, 'cabin', 'door'); b.rect(30, 5, 2, 3, 'stairs'); b.exit(31.2, 5, .8, 3, 's7_fac2', 'west'); b.spawn('east', 29.4, 7, 2);
    for (const [n, x, y] of [['crate', 12, 7.4], ['crate_s', 15, 7.4], ['crate', 18, 12.4], ['machine', 5.6, 5.4], ['machine', 26, 13], ['pipe', 14, 13.6], ['crate', 24, 4.6]]) b.prop(n, x, y);
    b.ent('chest', 20, 13.4, { id: 's7_fac1', item: 'honey', bits: 40 }); b.ent('chest', 7.6, 4.6, { id: 's7_fac1b', item: 'typhoon_potato' }); b.caveFaces(); for (const x of [5, 16, 27]) b.light(x, 8, 190, '#ffb870');
  } });
  // 2층: 천장과 바닥이 뒤섞였다. 켜진 전등이 놓인 자리만 바닥이다
  M.define('s7_fac2', { name: '되감기는 공장 2층', w: 34, h: 20, music: 'glitch', dark: .55, onEnter: 's7_fac2_ev', build(b) {
    box(b, 'pit', 2, 3, 30, 14); const F = (x, y, w, h, lamp) => { b.rect(x, y, w, h, 'metal_floor', true); if (lamp) { b.prop('lantern_floor', x + w / 2, y + h - .3); b.light(x + w / 2, y + h / 2, 100, '#ffe2a0'); } };
    F(2, 8, 5, 4, 1); F(8, 9, 3, 2, 1); F(12, 9, 4, 2, 1); F(13, 5, 3, 3, 1); F(17, 5, 4, 2, 1); F(22, 5, 3, 3, 1); F(22, 9, 3, 4, 1); F(26, 10, 6, 3, 1); F(12, 12, 3, 3, 0); F(16, 13, 4, 2, 0); F(8, 13, 3, 3, 1);
    b.spawn('west', 3, 9.4, 3); b.exit(2, 8, .7, 4, 's7_fac1', 'east'); b.rect(30, 10, 2, 3, 'stairs'); b.exit(31.2, 10, .8, 3, 's7_fac3', 'west'); b.spawn('east', 28.6, 11, 2); b.ent('chest', 18, 14.4, { id: 's7_fac2', item: ['heat_plate', 'pizza_ration'], bits: 30 }); b.caveFaces();
  } });
  // 3층: 고친 로봇들이 고치기 전 모습으로 서 있다
  M.define('s7_fac3', { name: '되감기는 공장 3층', w: 32, h: 18, music: 'glitch', dark: .2, onEnter: 's7_fac3_ev', build(b, f) {
    box(b, 'metal_floor', 2, 3, 28, 12); b.spawn('west', 3.4, 9, 3); b.exit(2, 7.4, .7, 4, 's7_fac2', 'east'); b.rect(28, 7, 2, 4, 'stairs'); b.exit(29.2, 7, .8, 4, 's7_roof', 'stairs'); b.spawn('east', 26.4, 9, 2);
    const ids = Object.keys(f).filter(k => k.startsWith('repaired_') && RW.SPRITES[k.slice(9)] && k !== 'repaired_scrap').map(k => k.slice(9)).slice(0, 8); ids.forEach((id, i) => b.ent('s7_unfixed', 6 + (i % 4) * 5.4, i < 4 ? 6 : 12.6, { id, sprite: id }));
    for (const [x, y] of [[8.6, 9], [14, 9], [19.4, 9]]) b.prop('mat', x, y); b.ent('bench', 24, 5.4, {}); b.caveFaces(); for (const x of [7, 16, 25]) b.light(x, 9, 190, '#cfd8ff');
  } });
  M.define('s7_roof', { name: '공장 옥상', w: 30, h: 22, music: 'glitch', noSave: true, noAcid: false, onEnter: 's7_roof_ev', onRetry: 's7_roof_retry_ev', start: w => { w.temp.roof = true; }, build(b) {
    b.fill('void'); b.rect(3, 3, 24, 16, 'metal_floor', true); b.rect(3, 2, 24, 1, 'cave_one'); b.rect(3, 19, 24, 1, 'cave_one'); b.rect(2, 2, 1, 18, 'cave_one'); b.rect(27, 2, 1, 18, 'cave_one'); b.spawn('stairs', 14.5, 16.6, 1);
    b.robot('skilder_error', 15, 7); b.prop('pipe', 6, 3.6, { solid: null }); b.prop('pipe', 24, 3.6, { solid: null });
  } });

  // 감옥: 단계마다 벽이 물러난다
  const cells = f => Math.min(3, Math.max(1, f.s7_prison_stage || 1));
  M.define('s7_prison', { name: '감옥', w: 40, h: 28, music: 'boss_track', dark: .2, noSave: true, noAcid: true, onEnter: 's7_prison_ev', onRetry: 's7_prison_retry_ev', start: w => RW.S7.prisonStart(w), build(b, f) {
    const s = cells(f); b.fill('cave_top');
    if (s === 1) b.rect(16, 11, 8, 6, 'tunnel_stone', true); else if (s === 2) b.rect(10, 10, 20, 8, 'tunnel_stone', true); else { b.rect(2, 3, 36, 22, 'tunnel_stone', true); for (const [x, y] of [[9, 8], [31, 8], [9, 21], [31, 21]]) b.prop('pillar', x, y); }
    b.spawn('start', s === 1 ? 17.4 : s === 2 ? 12 : 8, 14, 3); b.robot('track_final', s === 1 ? 22 : s === 2 ? 26 : 28, 14);
    if (s < 3) for (let x = s === 1 ? 17 : 12; x < (s === 1 ? 24 : 30); x += s === 1 ? 6 : 5) b.light(x, 12, 150, '#a8ff9a'); else for (const [x, y] of [[9, 7], [31, 7], [20, 14], [9, 20], [31, 20]]) b.light(x, y, 210, '#a8ff9a');
    b.caveFaces();
  } });

  M.define('s7_bones', { name: '공룡 뼈 전시실', w: 20, h: 14, music: 'boss_genre', noSave: true, onEnter: 's7_bones_ev', onRetry: 's7_bones_retry_ev', build(b, f) {
    const done = f.program_max_spared || f.program_max_broken; b.fill('cave_top'); b.rect(1, 2, 18, 10, 'stone_floor', true); b.rect(8, 12, 4, 2, 'stone_floor', true); b.spawn('door', 9.5, 10.6, 1); const lab = RW.MAPS.s3_oldlab; if (done) b.exit(8, 13.1, 4, .8, lab ? 's3_oldlab' : 'cabin', lab ? undefined : 'door');
    if (!done) b.robot('program_max', 10, 5); else b.prop('greedy_heap', 10, 5); [[2.6, 4], [6, 3.2], [14, 3.2], [17.4, 4], [2.6, 9.6], [17.4, 9.6]].forEach(([x, y], i) => b.ent('s7_screen', x, y, { n: i, off: done })); b.caveFaces();
  } });
  void T;
})(globalThis);
