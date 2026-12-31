// 이름의 복도(정의의 끝), 화성의 저녁(친구가 된 뒤)
(function (g) {
  'use strict'; const RW = g.RW, M = RW.Maps, U = RW.U, T = 32, look = RW.mapLook, k01 = (v, a, b) => U.clamp((v - a) / (b - a), 0, 1);
  // 부순 로봇의 이름표가 양쪽에 걸려 있다. 아무도 막지 않는다. 숫자도 말해 주지 않는다
  M.define('s5_lasthall', { name: '이름의 복도', w: 70, h: 14, music: null, dark: .5, noAcid: true, noSave: true, onEnter: 's5_lasthall_in', build(b, f, G) {
    b.fill('lab_wall'); b.rect(0, 5, 70, 5, 'lab_floor', true); b.spawn('start', 2.4, 7.4, 3); b.exit(69.2, 5, .8, 5, 's5_stars', 'start'); const L = RW.S5 && G ? RW.S5.broken(G).map(k => (RW.ROBOTS[RW.S5.idOf(G, k)] || {}).name || k) : [];
    for (let i = 0; i < 12; i++) { const x = 7 + i * 5.1, y = i % 2 ? 5.8 : 9.4; b.light(x, 7.4, 60, i < L.length ? '#ff8a7a' : '#8fa8c8'); b.prop('lab_lamp', x, y, { solid: null }); b.ent('look', x, y + .3, { r: 14, label: '이름표', text: i < L.length ? `「${L[i]}」 그 아래 날짜가 적혀 있다. 네가 지나간 날이다.` : '빈 이름표다. 누구의 것인지는 아직 정해지지 않았다.' }); }
  }, update(w) { const k = k01(w.player.x, 4 * T, 66 * T); w.map.dark = .5 + k * .2; if (w.script) return; const t = w.temp; t.beat = (t.beat || 1) - RW.DT; if (t.beat <= 0) { t.beat = 2.2 - k * .8; w.sfx('acid_beep', { vol: .1 + k * .15, pitch: .5 }); } } });
  M.define('s6_evening', { name: '화성의 저녁', w: 74, h: 22, music: 'mars', dark: .22, onEnter: 's6_evening_in', build(b) {
    b.fill('mars_rock'); b.blob(9, 11, 8, 6, 'mars_sand', .1); b.road([[6, 11], [24, 12], [44, 10], [66, 11]], 7, 'mars_sand', { keep: false }); b.blob(64, 11, 8, 6, 'mars_sand', .1); b.spawn('tower', 5, 11, 3); b.prop('rocket', 65, 9, {}); look(b, 65, 9.6, null, { r: 34, label: '로켓에 오르기', script: 's6_evening_go' });
    for (const [n, x, y] of [['mars_rock_a', 14, 7.6], ['mars_boulder', 30, 6.4], ['mars_rock_b', 36, 14], ['mars_arch', 49, 5.6], ['mars_rock_c', 55, 14.6]]) b.prop(n, x, y); for (const [x, s] of [[59.6, 'spirit'], [61, 'opportunity'], [69, 'sojourner'], [70.6, 'curiosity']]) b.ent('npc', x, 12.6 + (x > 65 ? .6 : 0), { sprite: s, name: s, talk: 's6_evening_rover' }); for (const [x, y] of [[16, 9.5], [26, 14], [36, 8.5], [46, 12.5], [54, 8.5], [60, 13]]) { b.prop('lantern_floor', x, y, { solid: null }); b.light(x, y, 100, '#ffcf7a'); }
  } });
})(globalThis);
