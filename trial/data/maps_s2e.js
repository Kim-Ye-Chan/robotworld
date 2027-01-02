// 2섹션 맵 5: 로그와 보내는 시간. 싸움 앞의 유리 복도, 로그의 집, 잠수함 안
(function (g) {
  'use strict'; const RW = g.RW, H = RW.S2Map, look = RW.mapLook, flat = { solid: null };
  H.define('s2_glass', { name: '옛 바다 전망대', w: 40, h: 34, music: null, dark: .55, onEnter: 's2_glass_in', build(b) {
    b.fill('deep'); const F = (x, y, w, h) => b.rect(x, y, w, h, 'tube_floor', true); F(18, 28, 4, 6); F(5, 27, 30, 3); F(5, 17, 3, 12); F(5, 16, 26, 3); F(28, 8, 3, 10); F(10, 7, 21, 3); F(10, 3, 3, 6); H.glass(b);
    b.spawn('door', 19.5, 31.4, 1); b.exit(10, 3, 3, .8, 's2_checkpoint', 'door'); b.trigger('g1', 5, 19, 3, 6, 's2_glass_1', { if: '!ev_glass_1' }); b.trigger('g2', 19, 16, 4, 3, 's2_glass_2', { if: '!ev_glass_2' }); b.trigger('g3', 18, 7, 4, 3, 's2_glass_3', { if: '!ev_glass_3' });
    b.ent('s2_glass_shadow', 18, 29, { stride: 0 }); b.ent('s2_glass_trace', 24, 8.4, { big: true }); b.ent('s2_glass_trace', 12, 17); H.prop(b, 'bench_sea', 30, 28); look(b, 30, 28.3, 'look_glass_seat', { r: 12 }); look(b, 12, 17.4, 'look_glass_hand', { r: 12 }); look(b, 24, 8.4, 'look_glass_big', { r: 12 });
    for (const [x, y] of [[7, 28], [33, 28], [6, 20], [16, 17], [29, 12]]) b.light(x, y, 70, '#5fb8d8');
  }, update(w) { // 흰 빛이 유리 복도를 훑는다. 가까워질수록 빠르고, 발소리가 커진다
    const p = w.player, k = RW.U.clamp((29 * 32 - p.y) / (24 * 32), 0, 1), t = w.temp; if (!t.beam) { t.beam = { x: 0, y: 0, r: 190, color: '#f4fbff' }; w.map.lights.push(t.beam); } const a = w.time * (.7 + k * .9); t.beam.x = p.x + Math.sin(a) * 260; t.beam.y = p.y - 20 + Math.cos(a * .5) * 40;
    if (w.script) return; t.beat = (t.beat || 1) - RW.DT; if (t.beat <= 0) { t.beat = 1.7 - k * .9; w.sfx('stomp', { vol: .1 + k * .3, pitch: .7 }); if (k > .7) w.kick(1.4); }
  } });
  H.define('s2_loghome', { name: '로그의 집', w: 18, h: 14, music: null, never: true, noSave: false, onEnter: 's2_loghome_in', build(b, f) {
    b.fill('deep'); b.rect(3, 3, 13, 9, 'city_floor'); b.rect(8, 12, 3, 2, 'tube_floor'); H.glass(b); b.spawn('door', 9.5, 11, 1); b.exit(8, 13.2, 3, .8, 's2_checkpoint', 'home', { if: 'ev_log_home', deny: 's2_loghome_deny' });
    b.ent('s2_screens', 9.6, 5.5, {}); look(b, 9.6, 6, null, { r: 60, label: '화면 열두 개', script: 's2_home_screens' }); b.prop('cab_rug', 11, 9.2, { solid: null }); b.prop('cab_shelf', 15, 7); b.prop('life_vest', 14.6, 10.6, { solid: null }); b.prop('cab_lamp', 3.8, 10.6); b.prop('cab_calendar', 6.4, 3.4, { solid: null }); b.prop('clock_stop', 3.9, 8.4); b.prop('cab_dining', 11, 8.6); b.prop('cab_chair', 13.4, 9); H.prop(b, 'stove', 4.4, 5.6); look(b, 4.4, 6, 'look_log_pot', { r: 14, label: '냄비' });
    look(b, 15, 7.4, 'look_log_cans', { r: 14, label: '찬장' }); look(b, 14.6, 10.8, 'look_log_bag', { r: 14, label: '열린 등주머니' });
    b.light(10, 5, 210, '#9fd8ff'); b.light(4, 6, 110, '#ffb060'); if (f.ev_log_home && !f.broke_log && (f.plate_done ? f.greedy_water_done : false)) b.ent('npc', 7, 8.6, { sprite: 'log', name: 'log', talk: 's2_log_again' });
  } });
  H.define('s2_subin', { name: '로그의 잠수함', w: 16, h: 11, music: null, noSave: true, onEnter: 's2_subin_in', build(b, f) {
    b.fill('deep'); b.rect(3, 4, 10, 4, 'metal_floor'); b.rect(4, 3, 8, 1, 'metal_floor'); b.rect(4, 8, 8, 1, 'metal_floor');
    b.spawn('door', 4, 6.7, 3);
    b.ent('s2_cabin_detail', 8, 5.9, { cabin: 'walls' });
    b.ent('s2_cabin_detail', 8, 4.55, { cabin: 'window' });
    b.ent('s2_cabin_detail', 10.85, 6.4, { cabin: 'helm' });
    for (const [x, y, seat] of [[10.8, 6.52, 'old'], [8, 7.57, 'aaron'], [6.1, 7.48, 'acid']]) {
      b.ent('s2_cabin_detail', x, y, { cabin: 'seat', seat });
    }
    b.light(8.3, 4.5, 136, '#9fd8ff'); b.light(8, 6.8, 74, '#ffd9a0');
    look(b, 8, 7.8, null, { r: 16, label: '의자에 앉기', script: 's2_subin_sit' }); look(b, 6.15, 7.8, 'look_sub_chair', { r: 12, label: '새 의자' });
  } });
})(globalThis);
