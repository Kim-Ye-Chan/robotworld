// 마지막 길들의 이야기
(function (g) {
  'use strict'; const RW = g.RW, X = RW.Scripts, T = 32, once = (id, k) => function* (w) { if (w.flag(k)) return; w.set(k); yield .5; yield { say: id }; };
  X.s2_night_in = function* (w) { if (w.flag('power_log_done')) return; yield* once('s2_night_in', 'ev_night')(w); };
  X.s2_drain_in = function* (w) { if (w.flag('greedy_water_done') || w.flag('hostile')) return; yield* once('s2_drain_in', 'ev_drain')(w); }; X.s3_ash_in = function* (w) { if (w.flag('s3_fire_over')) return; yield* once('s3_ash_in', 'ev_ash')(w); }; X.s5_lasthall_in = once('s5_lasthall_in', 'ev_lasthall');
  X.s6_evening_in = function* (w) { const p = w.player, q = { x: p.x - 30, y: p.y + 10 }; w.add({ kind: 's2_friend', name: 'greedy_true', sprite: 'greedy_true', x: q.x, y: q.y }); if (!w.acid && RW.SPRITES.acid) w.add({ kind: 's2_friend', name: 'acid_walk', sprite: 'acid', x: p.x - 52, y: p.y - 4 }); if (w.flag('ev_evening')) return; w.set('ev_evening'); w.fade = 0; yield .6; yield { say: 's6_evening_in' }; w.autosave = true; };
  X.s6_evening_go = function* (w) { for (const n of ['s6_ev_1', 's6_ev_2', 's6_ev_3']) if (!w.flag(n)) { w.toast('그리디가 뒤에서 멈춰 서 있다. 조금 더 같이 걷는다.'); return; } w.fade = 1; yield .8; yield { say: 's6_mars_bye' }; yield { say: 's6_pink' }; w.fade = 0; w.G.hp = w.G.maxHp; w.travel('s6_second', 'land'); };
  (RW.CAST = RW.CAST || {}).s6_evening = { spots: [['s6_ev_1', 20, 's6_ev_1b'], ['s6_ev_2', 36], ['s6_ev_3', 50]].map(([id, x, end]) => ({ id, x, y: 11, r: 120, if: () => true, end })) }; void T;
})(globalThis);
