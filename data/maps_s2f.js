// 젖은 물길: 물 그리디 앞의 길
(function (g) {
  'use strict'; const RW = g.RW, M = RW.Maps, U = RW.U, T = 32, look = RW.mapLook, k01 = (v, a, b) => U.clamp((v - a) / (b - a), 0, 1);
  const beat = (w, k, snd = 'stomp') => { const t = w.temp; t.beat = (t.beat || 1) - RW.DT; if (t.beat <= 0) { t.beat = 1.9 - k; w.sfx(snd, { vol: .08 + k * .3, pitch: .7 }); if (k > .7) w.kick(1 + k * 2); } };
  RW.S2Map.define('s2_drain', { name: '젖은 물길', w: 22, h: 44, music: null, dark: .4, never: true, onEnter: 's2_drain_in', build(b) {
    b.fill('deep'); b.rect(8, 0, 6, 44, 'dock', true); b.rect(2, 18, 6, 6, 'dock', true); RW.S2Map.glass(b); b.spawn('north', 10.5, 2.4, 0); b.exit(8, 43.2, 6, .8, 's2_pier', 'north'); b.exit(8, 0, 6, .7, 's2_repair', 'south'); b.ent('s2_drain_stream', 11, 21.5);
    [['look_drain_1', 9, 9], ['look_drain_2', 12.8, 16], ['look_drain_3', 3.6, 21], ['look_drain_4', 9, 27], ['look_drain_5', 12.6, 35]].forEach(([t, x, y]) => { b.ent('s2_wet_tag', x, y, { bottles: t === 'look_drain_3' }); look(b, x, y + .3, t, { r: 12, label: '젖은 값표' }); b.light(x, y, 80, '#8fd0ff'); });
  }, update(w) { const k = k01(w.player.y, 4 * T, 42 * T); if (w.script) return; beat(w, k, 'water_flow'); if (w.frame % Math.round(20 - k * 13) === 0) w.fx('splash', w.player.x + (w.rng() - .5) * 220, w.player.y + (w.rng() - .5) * 200, { n: 2 }); } });
  // 셔터 내린 바다: 정의 루트에서 뇌우의 로그에게 가는 길. 지나온 등이 하나씩 꺼지고 비가 굵어진다
  const NIGHT = [['look_night_1', 6, 6.4], ['look_night_2', 14.6, 9.4], ['look_night_3', 23, 6.2], ['look_night_4', 31.4, 9.6], ['look_night_5', 39.4, 6.4]];
  RW.S2Map.define('s2_night', { name: '셔터 내린 바다', w: 46, h: 16, music: null, dark: .5, never: true, onEnter: 's2_night_in', build(b) {
    b.fill('storm_sea'); b.rect(0, 5, 46, 6, 'deck', true); b.spawn('west', 2, 8, 3); b.exit(0, 5, .6, 6, 's2_opensea', 'check'); b.exit(45.3, 5, .7, 6, 's2_deck', 'west');
    for (const [t, x, y] of NIGHT) { b.ent('s2_wet_tag', x, y, { bottles: t === 'look_drain_3' }); look(b, x, y + .3, t, { r: 12, label: '등 밑을 본다' }); b.light(x, y, 96, '#ffd98a'); }
    for (const [n, x, y] of [['buoy', 4.6, 6.2], ['mooring_post', 16.2, 9.6], ['mooring_post', 19, 9.6], ['sign', 24.6, 6.2], ['laundry', 33.4, 9.8], ['clock_stop', 40.8, 6.2], ['clock_stop', 41.8, 6.2], ['clock_stop', 42.8, 6.4]]) if (RW.PROPS[n]) b.prop(n, x, y, { solid: null });
  }, update(w) { const p = w.player, k = k01(p.x, 3 * T, 43 * T); for (const l of w.map.lights || []) { if (l.r0 === undefined) l.r0 = l.r; const past = p.x > l.x + 3 * T; if (past && !l.out && !w.script) { l.out = true; w.sfx('power_down', { vol: .4 }); } l.r = l.out ? Math.max(0, l.r - 2) : l.r0; } for (let i = 0; i < 1 + Math.round(k * 2); i++) if (w.rng() < .35 + k * .6) w.fx('rain', w.cam.x + (w.rng() - .5) * 660, w.cam.y + (w.rng() - .5) * 370); if (!w.script) { beat(w, k, 'electric'); w.map.dark = .5 + k * .22; } } });
  void M; void T; void look; void k01; void beat;
})(globalThis);
