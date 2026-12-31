// 5섹션 이벤트: 로비, 시험동, 자료실, 늦은 합류. 연구소의 판정과 흰 방은 s5_lab.js
(function (g) {
  'use strict';
  const RW = g.RW, S = RW.State, X = RW.Scripts, D = RW.Things.define, S5 = RW.S5, T = 32;
  const lines = S5.lines = (...a) => a.map(t => ({ who: '', text: t }));

  // ---- 로비 ----
  S5.gateStart = w => { w.G.section = 5; if (w.flag('hostile')) w.map.dark = .4; };
  X.s5_gate_enter = function* (w) {
    const f = w.G.flags; if (f.ev_s5_gate) return; f.ev_s5_gate = true; yield .5; const way = S5.judge(w.G); if (way === 'justice') { yield { say: 's5_hall_alone' }; return; } if (way === 'hidden') return;
    const n = w.add({ kind: 'npc', sprite: 'naro', name: 'naro_hall', float: true, x: 20 * T, y: 14.4 * T, dir: 2 }); w.look(9 * T, 14 * T, 1.1); yield* w.walk(n, w.player.x + 90, w.player.y - 6, 170); n.dir = 2; yield { say: 's5_naro_meet' }; yield* w.walk(n, 24 * T, 9 * T, 190); w.fx('ring', n.x, n.y - 20); w.sfx('teleport'); w.remove(n); w.autosave = true;
  };
  D('s5_lamp', { init(e) { e.lit = 0; e.draw = (b, q) => { b.fillStyle = '#1d1020'; b.fillRect(q.x - 7, q.y - 34, 14, 7); b.fillStyle = q.lit ? '#fff3c4' : '#4a4660'; b.fillRect(q.x - 5, q.y - 32, 10, 4); }; }, update(e, w) { if (!e.lit && Math.abs(w.player.x - e.x) < 60) { e.lit = 1; w.sfx('ui_ok', { vol: .5 }); w.map.lights.push({ x: e.x, y: e.y + 10, r: 150, color: '#fff3c4' }); } } });
  X.s5_guide = function* (w) { yield { say: [{ who: '주민', text: w.flag('naro_mended') ? '아까 전화가 왔어요. 옆집이요. "나 일어났다"래요. 옆집은 제가 이사 온 뒤로 줄곧 조용했거든요.' : '시험동은 저쪽이에요. 바닥에 보라색 판이 있으면 밟기 전에 모자를 잡으세요. 저는 모자가 천장에 있어요.' }] }; };
  X.s5_waiter = function* () { yield { say: [{ who: '주민', text: '배달 왔는데요. 받는 분이 "어제의 나로 님"이에요. 오늘 드려도 될까요?' }] }; };
  X.s5_lift_deny = function* () { yield { say: lines('연구소로 바로 올라가는 승강기. 안쪽에서 한 번 열어야 움직인다.') }; };
  // 벽 지도: 흰 점은 고친 로봇, 붉은 점은 잔해
  const REGION = { eco: 0, sea: 1, island: 2, midair: 3, indust: 4, space: 5 };
  // 기억하는 이름(맵:번호 등)에서 로봇 종류를 찾는다
  S5.idOf = (G, key) => {
    if (RW.ROBOTS[key]) return key; const c = /^s5_(cube|gravi)/.exec(key); if (c) return c[1]; const m = /^(.+):(\d+)$/.exec(key);
    if (m && RW.MAPS[m[1]]) { try { const e = RW.Maps.build(m[1], G).ents[+m[2]]; if (e && e.kind === 'robot') return e.id; } catch { /* 맵이 바뀐 옛 저장 */ } }
    return Object.keys(RW.ROBOTS).filter(i => key.includes(i)).sort((a, b) => b.length - a.length)[0] || 'sentry';
  };
  S5.region = (G, key) => REGION[(RW.ROBOTS[S5.idOf(G, key)] || {}).region] ?? 5;
  const spots = G => { const o = []; for (const k of Object.keys(G.flags)) { const m = /^(repaired|broke)_(.+)$/.exec(k); if (m && G.flags[k]) o.push({ red: m[1] === 'broke', r: S5.region(G, m[2]) }); } return o; };
  const PT = [[24, 44], [58, 50], [92, 40], [122, 16], [150, 32], [182, 20]];
  D('s5_wallmap', {
    init(e, w) { e.dots = spots(w.G); e.draw = (b, q) => {
      const x = Math.round(q.x) - 100, y = Math.round(q.y) - 74; b.fillStyle = '#1d1020'; b.fillRect(x - 3, y - 3, 206, 66); b.fillStyle = '#20304a'; b.fillRect(x, y, 200, 60); b.strokeStyle = '#8fb7d8'; b.lineWidth = 1; b.beginPath(); PT.forEach(([i, j], n) => n ? b.lineTo(x + i, y + j) : b.moveTo(x + i, y + j)); b.stroke();
      const c = [0, 0, 0, 0, 0, 0]; for (const d of q.dots) { const n = c[d.r]++, a = n * 2.4, r = 3 + n * .9; b.fillStyle = d.red ? '#ff5a4a' : '#ffffff'; b.fillRect(Math.round(x + PT[d.r][0] + Math.cos(a) * r) - 1, Math.round(y + PT[d.r][1] + Math.sin(a) * r * .7) - 1, 2, 2); }
    }; },
    usable: () => ({ label: '벽 지도', r: 70, use: w => w.run('s5_map_look') }),
  });
  X.s5_map_look = function* (w) { w.look(24 * T, 4.6 * T, 1.4); yield .5; yield { say: 's5_wallmap' }; yield { say: S5.K(w.G) ? 's5_wallmap_red' : 's5_wallmap_clear' }; w.set('s5_saw_map'); };
  X.s5_taxi = function* (w) {
    const st = S5.stops(w.G); if (!st.length) { yield { say: lines('정류장. 시간표가 비어 있다. 부르면 온다고 적혀 있다.') }; return; }
    const red = S5.broken(w.G).map(k => S5.region(w.G, k)); let from = 0;
    for (;;) { // 갈 곳이 많으면 몇 곳씩 나눠 보여 준다
      const page = st.slice(from, from + 3), more = from + 3 < st.length; yield { say: [{ who: '', text: '어디든 데려다주는 배편이다. 돌아오는 배는 그 자리에서 기다린다.', choices: [...page.map(q => ({ label: q[2] + (q[0] !== 'cabin' && red.includes(REGION[q[3]]) ? ' · 붉은 점' : '') })), ...(more ? [{ label: '다른 곳' }] : []), { label: '그만둔다' }] }] };
      const n = w.lastChoice; if (page[n]) { S5.go(w, page[n][0]); return; } if (more && n === page.length) { from += 3; continue; } return;
    }
  };

  // ---- 시험동 ----
  S5.gravityStart = w => { w.G.section = 5; const f = w.G.flags; if (!f.s5_r3_open && !RW.State.count(w.G, 'crossbow') && f.chest_s5_bow) { delete f.chest_s5_bow; for (const e of w.ents) if (e.kind === 'chest' && e.id === 's5_bow') e.open = false; } }; // 석궁을 잃고 와도 상자가 다시 채워져 있다
  X.s5_gravity_enter = function* (w) { if (w.flag('ev_s5_grav')) return; w.set('ev_s5_grav'); yield .3; w.toast('보라색 판을 밟으면 방의 위아래가 바뀐다.'); };
  S5.gravityUpdate = w => {
    if (w.flag('has_beacon') || !S.count(w.G, 'beacon')) return; w.set('has_beacon'); w.G.tool = 'beacon';
    w.run(function* () { yield .3; yield { say: lines('손바닥만 한 표시등 한 쌍. 하나를 놓고 다른 하나를 누르면 놓은 자리로 돌아온다.', '설명서에 한 줄 더 있다. "바닥에 놓은 것은 바닥과 함께 뒤집힙니다."') }; w.toast('L 자리표 놓기 / 돌아가기 · R 도구 바꾸기', 'beacon'); });
  };
  X.s5_relayer = function* (w) { S5.relayer(w); w.sfx('gate_open'); w.kick(4); w.toast('문이 열렸다.'); w.autosave = true; };
  X.s5_scale = function* (w) { w.sfx('clunk'); yield .4; w.set('s5_scale_ok'); w.sfx('secret'); w.look(9.5 * T, 27 * T, 1.1); yield 1; w.toast('위와 아래가 같은 무게가 되었다.'); w.autosave = true; };

  // ---- 자료실 ----
  X.s5_archive_enter = function* (w) { if (w.flag('ev_s5_arch')) return; w.set('ev_s5_arch'); yield .3; yield { say: 's5_archive_enter' }; };
  X.s5_archive_list = function* (w) { w.look(10.8 * T, 6 * T, 1.5); yield .3; yield { say: 's5_archive_list' }; w.set('ev_s5_archive_list'); w.autosave = true; };
  X.s5_archive_more = function* (w) { yield { say: 's5_archive_more' }; if (w.acid && !w.flag('ev_s5_arch_acid')) { w.set('ev_s5_arch_acid'); yield { say: 's5_archive_acid' }; } };
  D('s5_list', { solid: [-26, -18, 52, 18], init(e) { e.draw = (b, q, w) => { const x = Math.round(q.x), y = Math.round(q.y); b.fillStyle = '#1d1020'; b.fillRect(x - 28, y - 44, 56, 44); b.fillStyle = '#0f2a24'; b.fillRect(x - 25, y - 41, 50, 28); b.fillStyle = '#7ff0a8'; for (let i = 0; i < 5; i++) b.fillRect(x - 22, y - 38 + i * 5, 18 + (i * 17 + Math.floor(w.time)) % 24, 2); b.fillStyle = '#6a6488'; b.fillRect(x - 25, y - 11, 50, 9); }; } });
  X.s5_pc = function* (w) {
    if (w.flag('egg8')) { yield { say: 's5_archive_pc_done' }; return; } yield { say: 's5_archive_pc' }; let ok = true;
    for (const [what, opts, want] of [['연도', ['2018', '2061', '2074'], 0], ['달', ['12월', '1월', '6월'], 1], ['날', ['1일', '13일', '29일', '30일'], 2]]) { yield { say: [{ who: '', text: `${what}를 맞춘다.`.replace('날를', '날을').replace('달를', '달을'), choices: opts.map(label => ({ label })) }] }; if (w.lastChoice !== want) ok = false; }
    if (!ok) { yield { say: lines('"그날의 파일이 없습니다." 화면이 처음으로 돌아간다. 상자에 날짜를 적어 두는 이라면 어딘가에 남겼을 것이다.') }; return; }
    w.sfx('secret'); yield { say: 's5_archive_pc_done' }; w.set('egg8'); w.autosave = true;
  };

  // ---- 늦은 합류: 오두막에서 어시드를 고치면 이름과 나사까지 이어서 한다 ----
  X.s5_home_join = function* (w) {
    const f = w.G.flags, a = w.acid; f.acid_free = true; yield .6; if (a) { w.look(a.x, a.y - 10, 1.6); w.player.dir = 2; } if (!f.name_chosen) { yield { say: 's2_name_choice_home' }; f.name_chosen = true; }
    yield .4; for (let i = 0; i < 3; i++) { w.sfx('repair_tick', { pitch: .8 + i * .2 }); yield .3; } yield { say: 's5_home_screws' }; w.sfx('repair_done'); if (!S.count(w.G, 'three_screws')) S.addItem(w.G, 'three_screws'); w.toast('나사 셋', 'three_screws'); f.s5_home_back = true; w.autosave = true;
  };
})(globalThis);
