// 섹션을 건너 이어지는 그리디와 트래크, 그리고 만나기 전부터 우리를 보고 있는 이들. RW.CAST에 자리를 더한다
(function (g) {
  'use strict'; const RW = g.RW, X = RW.Scripts, T = 32, C = RW.CAST, kind = f => !f.hostile, trk = f => f.acid_repaired && f.met_track && !f.broke_track && !f.hostile;
  const put = (map, key, ...L) => { const c = C[map] = C[map] || {}; c[key] = (c[key] || []).concat(L); };
  const look = (map, id, x, y, label, cond) => put(map, 'looks', { id, x, y, label, if: f => kind(f) && !f[id] && (!cond || cond(f)) });
  // ---- 그리디: 싸움 사이사이에, 싸우지 않는 캡슐로 온다. 묻는 말이 섹션마다 달라진다 ----
  const GREEDY = RW.GREEDY = [
    { id: 'gr_s2', map: 's2_bubble', x: 24, y: 21.4, if: f => f.greedy_earth_done && !f.greedy_water_done },
    { id: 'gr_s3', map: 's3_jungle', x: 11, y: 10, if: f => f.s3_night_past && !f.s3_taken },
    { id: 'gr_s4', map: 's4_rest', x: 15, y: 9, if: f => f.s4_rested && !f.greedy_air_done, end: 'gr_s4_end' },
    { id: 'gr_s5', map: 's5_archive', if: f => !f.s5_true },
  ];
  for (const q of GREEDY) put(q.map, 'npcs', { id: q.id, sprite: 'greedy_capsule', name: 'greedy_small', x: q.x, y: q.y, z: 14, label: '캡슐에게 말 걸기', if: f => kind(f) && !f[q.id] && q.if(f), end: q.end, leave: true });
  // ---- 트래크: 섹션마다 한 번, 이야기와 정보를 바꾼다 ----
  put('s2_joini', 'spots', { id: 'tk_s2', x: 36, y: 19, r: 150, if: f => trk(f) && f.acid_found && !f.has_phone, end: 'tk_s2_end' });
  put('s4_port', 'npcs', { id: 'tk_s4', sprite: 'track', name: 'track_shop', x: 40, y: 33, label: '돗자리의 여행자', if: f => trk(f) && f.has_phone && !f.tk_s4 && !f.s4_rode_bus, end: 'tk_s4_end', stay: true });
  put('s6_station', 'spots', { id: 'tk_s6', any: true, if: f => trk(f) && f.has_phone });
  look('tunnel_rest', 'tk_page1', 20, 14, '젖은 종이'); look('sea_exit', 'tk_page2', 30, 14, '난간의 종이');
  // ---- 만나기 전부터 우리를 의식하는 이들 ----
  look('s2_plaza', 'tr_log1', 24, 24, '기둥의 종이', f => f.met_track && !f.has_suit); look('s2_tubes', 'tr_log2', 40, 12.6, '벽의 종이', f => !f.has_suit); look('s2_joini', 'tr_log3', 26, 20, '기둥의 종이', f => !f.has_suit);
  look('s3_beach', 'tr_jener1', 24, 16, '팻말', f => !f.sos_done); look('s3_jungle', 'tr_jener2', 30, 36, '나무의 명령서', f => !f.s3_night_past); look('s3_jungle', 'tr_jener3', 12, 8.6, '발자국과 쪽지', f => f.s3_night_past && !f.s3_taken);
  look('s4_port', 'tr_flyin1', 56, 33, '정류장 포스터', f => !f.ev_flyin_meet); put('s4_midair', 'spots', { id: 'tr_flyin2', x: 31, y: 29, r: 110, if: f => kind(f) && f.ev_s4_midair && !f.ev_s4_drink });
  put('s4_fac_a', 'spots', { id: 'tr_mis1', x: 20, y: 33, r: 170, if: f => kind(f) && f.cast_mis_sign1 && !f.repaired_mischet && !f.broke_mischet }); look('s4_port', 'tr_mis2', 34, 12, '담벼락의 글씨', f => f.s4_city_open && !f.repaired_mischet);
  X.cast_npc = function* (w, e) { const q = e.cast, p = w.player; w.look((e.x + p.x) / 2, e.y - 14, 1.35); yield { say: q.id }; if (q.end) yield { say: q.end }; w.set(q.id); w.camTo = null; if (q.leave) { w.sfx('capsule'); let t = 0; yield () => { t += RW.DT; e.x += 150 * RW.DT; e.z = (e.z || 14) + 90 * RW.DT; return t > 1.3; }; e.gone = true; } else e.talk = 'cast_npc_again'; w.autosave = true; };
  X.cast_npc_again = function* () { yield { say: [{ who: '트래크', text: '또 보러 왔어? 얼굴은 공짜야! 이야기는 하나 받고!' }] }; };
  // 이어하기는 맵의 도입 장면을 건너뛴다. 그 장면이 사람을 세워 두는 맵에서는 다시 불러야 길이 막히지 않는다(모두 두 번 불러도 되는 장면이다)
  RW.RESUME = ['home_bio', 's2_opensea', 's2_loghome', 's2_repair', 's2_drain', 's2_subin', 's4_nest', 's4_misroom', 's6_evening'];
  RW.resumeMap = w => { const d = w.map.def; if (RW.RESUME.includes(w.map.id) && d.onEnter && !w.script) w.run(d.onEnter); };
  // 산 도넛은 산 것이다
  const say0 = RW.World.prototype.set; if (say0) RW.World.prototype.set = function (k, ...a) { const r = say0.call(this, k, ...a); if (k === 'gr_treat') { this.G.bits = Math.max(0, (this.G.bits || 0) - 14); this.sfx('bit'); } return r; };
})(globalThis);
