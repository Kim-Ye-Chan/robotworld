// 우주연구소: 문 앞의 판정, 나로의 질문, 흰 방
(function (g) {
  'use strict';
  const RW = g.RW, S = RW.State, X = RW.Scripts, D = RW.Things.define, S5 = RW.S5, T = 32, naro = (...a) => a.map(text => ({ who: '나로', text }));
  D('s5_screens', { init(e) { e.draw = (b, q, w) => { const x = Math.round(q.x) - 128, y = Math.round(q.y) - 60; for (let i = 0; i < 8; i++) { b.fillStyle = '#1d1020'; b.fillRect(x + i * 32, y, 30, 40); b.fillStyle = i === Math.floor(w.time * .6) % 8 ? '#ff9ac4' : '#22304e'; b.fillRect(x + i * 32 + 2, y + 2, 26, 36); b.fillStyle = '#cfe4ff'; for (let k = 0; k < 4; k++) b.fillRect(x + i * 32 + 4 + (i * 7 + k * 11) % 22, y + 5 + (i * 13 + k * 9) % 30, 1, 1); } }; } });
  X.s5_screens_look = function* (w) { yield { say: S5.lines(w.flag('s5_true') ? '가운데 화면에 분홍색 별. 밤인 쪽에 불빛이 점점이 켜져 있다.' : '화면 여덟 개에 밤하늘이 나뉘어 있다. 하나는 늘 분홍빛으로 물들어 있다.') }; };
  X.s5_lab_enter = function* (w) {
    const G = w.G, f = G.flags; if (f.naro_down) return; f.s5_short = true; const way = S5.judge(G); S5.mark(w);
    if (way === 'hidden') { yield .6; if (X.s7_lab_door) { yield* X.s7_lab_door(w); return; } yield { say: S5.lines('연구실 안쪽에 아무도 없다. 책상 위 연필이 전부 같은 길이다.', '전화벨이 울린다. 여기서 나는 소리가 아니다. 오두막 쪽이다.') }; S5.go(w, 'cabin'); return; }
    if (way === 'justice') { delete f.s5_ready; yield* question(w); return; }
    const n = w.find('npc', 'naro'), p = w.player; if (way === 'true' && f.s5_true) return; if (way === 'normal' && (f.s5_ready || f.s5_white_open) && !(S5.normalKind(G) === 'thanks' && !f.s5_thanked)) return;
    yield .3; yield* w.walk(p, 13.4 * T, 11.8 * T, 120, 5); p.dir = 3; p.aim = 0; w.look(n.x, n.y + 6, 1.25);
    if (way !== 'true') { delete f.s5_true; yield* normal(w); return; }
    delete f.s5_white_open; if (f.s5_home_back && !f.plate_restored) { f.plate_restored = true; yield { say: naro('어시드 목 뒤에 빈 홈이 있네. 기억판 자리야. 여분이 있어. 안 버리길 잘했다!') }; w.sfx('acid_repair'); }
    yield { say: 's5_naro_true' }; f.s5_true = f.s5_ready = true; w.toast('동쪽 문이 열렸다. 발사장으로 간다.'); w.sfx('gate_open'); w.autosave = true;
  };
  function* normal(w) {
    const f = w.G.flags, kind = S5.normalKind(w.G); w.autosave = true;
    if (kind === 'thanks') { if (!f.s5_thanked) { yield { say: 's5_naro_thanks' }; f.s5_thanked = true; } f.s5_ready = true; return; }
    if (kind === 'quiet') {
      if (!S.count(w.G, 'power_coil')) { yield { say: naro('부순 로봇이 없네. 고친 로봇도 많고. 조용히 왔구나. 발소리도 하나씩 기억나.') }; f.s5_ready = true; return; } // 코일을 도구에 썼으면 다녀올 수 없다
      yield { say: 's5_naro_quiet' }; if (w.lastScene === 's5_naro_quiet_go') { f.s5_home_trip = true; S5.go(w, 'cabin'); } else f.s5_ready = f.s5_stayed = true; return;
    }
    const many = S5.K(w.G) > 8; yield { say: RW.DIALOGUE.s5_naro_ask.map(l => l.choices ? { ...l, choices: l.choices.map(c => c.goto === 's5_naro_refuse' && many ? { ...c, goto: 's5_naro_refuse_many' } : c) } : l) };
    if (w.lastScene === 's5_naro_accept') { f.s5_white_open = true; delete f.s5_ready; w.sfx('gate_open'); w.fx('ring', 6 * T, 4 * T); } else { f.s5_ready = f.s5_refused = true; w.toast('동쪽 문이 열려 있다. 발사장이다.'); }
  }
  X.s5_naro_talk = function* (w) {
    const f = w.G.flags; if (S5.judge(w.G) === 'true') { yield { say: naro('발사장은 동쪽 문이야. 다섯 가지 일이 있는데, 걱정 마. 벌써 누가 오고 있거든. 아주 많이.') }; return; }
    if (f.s5_white_open) { yield { say: naro('하얀 문이야. 천천히 해. 나는 기다리는 것도 안 잊어버리니까.') }; return; } if (f.s5_ready && S5.normalKind(w.G) === 'thanks') { yield { say: naro('로켓은 저쪽이야. 가도 돼.') }; return; } yield* normal(w);
  };
  X.s5_white_deny = function* () { yield { say: S5.lines('하얀 문. 손잡이가 없다. 문틈으로 아무것도 새어 나오지 않는다. 소리도, 빛도.') }; };
  X.s5_launch_deny = function* (w) { yield { say: naro(w.flag('s5_white_open') ? '로켓은 안 도망가. 하얀 문 먼저.' : '잠깐만! 그 전에 이야기 하나만.') }; };
  X.s5_to_launch = function* (w) { if (S5.judge(w.G) === 'true') w.travel('s5_launch', 'west'); else w.travel('s5_giant', 'ground'); };
  function* question(w) {
    const p = w.player, n = w.find('npc', 'naro'); w.emit({ music: null }); yield .8; yield* w.walk(p, 13 * T, 11.8 * T, 90, 6); p.dir = 3; w.look(n.x - 20, n.y, 1.35); yield .5; yield { say: 's5_question' };
    if (w.lastScene === 's5_q_justice') w.travel('s5_lasthall', 'start'); else if (w.lastScene === 's5_q_ok') w.travel('s5_hide', 'door'); else w.travel('s5_prison', 'cell');
  }

  // ---- 흰 방: 부순 순서대로 하나씩. 많으면 오래 걸린다. 열두 대를 넘기면 나로가 옆에서 같이 고친다 ----
  S5.whiteStart = w => { w.temp.white = { list: S5.broken(w.G), i: 0, done: 0, burnt: w.flag('used_upgraded_kill') }; };
  const mends = w => w.ents.filter(e => e.kind === 's5_mend' && !e.gone && !e.ok);
  const next = (w, byNaro) => {
    const q = w.temp.white, p = w.player; if (q.i >= q.list.length) return; const n = q.i++, key = q.list[n]; let x, y, k = 0;
    do { x = (3 + w.rng() * 17) * T; y = (4 + w.rng() * 10) * T; } while (k++ < 40 && (Math.hypot(x - p.x, y - p.y) < 150 || w.ents.some(e => e.kind === 's5_mend' && !e.gone && Math.hypot(e.x - x, e.y - y) < 80)));
    w.add({ kind: 's5_mend', x, y, key, of: S5.idOf(w.G, key), n, byNaro });
  };
  X.s5_white_enter = function* (w) { w.look(12 * T, 8 * T, 1); yield .8; next(w); yield { say: 's5_white' }; if (!mends(w).length) yield* whiteEnd(w); };
  D('s5_mend', {
    init(e) { e.rad = 14; e.born = 0; e.fix = 0; e.draw = (b, q, w, R) => {
      const id = q.ok && RW.SPRITES[q.of + '_fixed'] ? q.of + '_fixed' : q.of, s = RW.SPRITES[id]; q.born = Math.min(1, q.born + .03); if (s) { const act = s.rows.act; R.sprite(b, id, q.ok || act === undefined ? s.rows.down || 0 : act, q.ok ? Math.floor(w.time * 6) % 4 : act !== undefined ? 3 : 0, q.x, q.y, { a: q.born * Math.max(0, 1 - (q.away || 0)) }); }
      if (q.byNaro && !q.ok) R.sprite(b, 'naro', 0, 0, q.x - 34, q.y - 4 + Math.sin(w.time * 3) * 2); if (q.fix > .01 && !q.ok) { R.icon(b, 'gauge_frame', q.x - 28, q.y - 76); R.icon(b, 'gauge_repair', q.x - 26, q.y - 74, 0, Math.min(1, q.fix)); }
    }; },
    usable: e => e.ok || e.byNaro ? null : { label: 'E 길게 · 고치기', r: 8, use: () => {} },
    update(e, w, dt) {
      if (e.ok) { e.away = (e.away || 0) + dt * .5; e.x += 40 * dt; if (e.away >= 1) w.remove(e); return; } if (e.byNaro) { e.fix += dt / 2; if (e.fix < 1) return; } else if (!S5.hold(w, e, 1.3, 46)) return;
      const q = w.temp.white, f = w.G.flags, k = e.key; e.ok = true; e.fixing = false; w.player.fixing = null; q.done++; w.sfx('repair_done'); w.fx('repaired', e.x, e.y - 20); delete f['broke_' + k]; delete f['burnt_' + k]; f['repaired_' + k] = f['mended_' + k] = true;
      if (q.done === 1) w.run(function* () { yield .3; yield { say: 's5_white_each' }; if (q.burnt) { const n = w.add({ kind: 'npc', sprite: 'naro', float: true, x: w.player.x + 40, y: w.player.y - 6, dir: 2 }); yield .5; yield { say: 's5_white_burnt' }; w.remove(n); } });
      if (q.done === 12 && q.i < q.list.length) { next(w, true); w.run(function* () { yield .3; yield { say: 's5_white_naro' }; }); } next(w, !!e.byNaro); if (q.done === q.list.length) w.run(whiteEnd);
    },
  });
  function* whiteEnd(w) { const f = w.G.flags; yield .8; yield { say: 's5_white_end' }; f.naro_mended = true; delete f.used_upgraded_kill; delete f.s5_white_open; w.G.hp = w.G.maxHp; w.travel('s5_gate', 'front'); }
})(globalThis);
