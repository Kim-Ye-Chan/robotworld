// 재의 길: 불 그리디 앞의 길
(function (g) {
  'use strict'; const RW = g.RW, M = RW.Maps, U = RW.U, T = 32, look = RW.mapLook, k01 = (v, a, b) => U.clamp((v - a) / (b - a), 0, 1);
  const beat = (w, k, snd = 'stomp') => { const t = w.temp; t.beat = (t.beat || 1) - RW.DT; if (t.beat <= 0) { t.beat = 1.9 - k; w.sfx(snd, { vol: .08 + k * .3, pitch: .7 }); if (k > .7) w.kick(1 + k * 2); } };
  M.define('s3_ash', { name: '재의 길', w: 46, h: 16, music: null, dark: .35, onEnter: 's3_ash_in', build(b, f) {
    b.fill('fuel_wall'); b.rect(0, 6, 46, 5, 'ash_floor', true); b.rect(20, 3, 7, 3, 'ash_floor', true); RW.S3Maps.walls(b, 'fuel'); b.spawn('west', 2, 8.4, 3); b.spawn('east', 43.6, 8.4, 2); b.exit(0, 6, .8, 5, 's3_base', 'yard'); b.exit(45.2, 6, .8, 5, 's3_incin', 'west');
    [['look_ash_1', 9, 6.8], ['look_ash_2', 17, 10.2], ['look_ash_3', 23.4, 4.2], ['look_ash_4', 32, 6.8], ['look_ash_5', 40, 10.2]].forEach(([t, x, y], i) => { b.prop('lantern_floor', x, y, { solid: null }); look(b, x, y + .3, t, { r: 12, label: i === 2 ? '타다 만 상자' : '그을린 자국' }); b.light(x, y, 100, '#ff9a4a'); }); void f;
  }, update(w) { const k = k01(w.player.x, 3 * T, 43 * T); if (w.script) return; if (!w.flag('s3_fire_over')) beat(w, k); if (w.frame % 12 === 0) w.fx('dust', w.cam.x + (w.rng() - .5) * 620, w.cam.y - 150 + w.rng() * 140, { n: 1 }); } });
  void M; void T;
})(globalThis);
