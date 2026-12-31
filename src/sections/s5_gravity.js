// 중력 시험동의 장치: 방 뒤집기, 보라색 판, 상자, 포털, 자리표, 저울, 닫히는 문
// 방마다 바닥층과 천장층이 있고 플래그 s5_up_<방>이 지금 어느 쪽인지 정한다. 맵의 build가 그 플래그를 읽어 지형을 만든다
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, S = RW.State, D = RW.Things.define, S5 = RW.S5, T = 32;
  const inside = (r, q) => q.x > r[0] * T && q.x < (r[0] + r[2]) * T && q.y > r[1] * T && q.y < (r[1] + r[3]) * T;
  S5.roomAt = (w, q) => Object.keys(w.map.def.rooms || {}).find(k => inside(w.map.def.rooms[k], q)) || null;
  // 지형만 다시 만들고, 층에 붙은 물건(uid)은 조건에 맞춰 넣고 뺀다. 떠도는 로봇과 상자는 그대로 둔다
  S5.relayer = w => {
    const m = RW.Maps.build(w.map.id, w.G); for (const k of ['ground', 'over', 'solid']) w.map[k] = m[k]; w.map.dirty = true;
    for (const d of m.ents) if (d.uid) { const e = w.ents.find(q => q.uid === d.uid && !q.gone), ok = w.test(d.if); if (e && !ok) w.remove(e); else if (!e && ok) w.place(d); } w.ents = w.ents.filter(e => !e.gone);
  };
  S5.flip = (w, id) => {
    const r = w.map.def.rooms[id], p = w.player; w.set('s5_up_' + id, !w.flag('s5_up_' + id)); S5.relayer(w); w.sfx('teleport'); w.kick(5);
    for (const e of [...w.ents]) if (inside(r, e)) { const m = e.kind === 'robot' ? RW.Robots.get(e.id) : RW.Things.get(e.kind); if (m && m.onFlip) m.onFlip(e, w, id); w.fx('dust', e.x, e.y, { n: 3 }); }
    if (inside(r, p)) { const q = S5.free(w, p.x, p.y); if (q) { p.x = q.x; p.y = q.y; } p.z = 42; p.vz = 0; p.atk = null; p.fall = null; p.safe = { x: p.x, y: p.y }; if (w.acid) { w.acid.x = p.x - 14; w.acid.y = p.y; w.acid.trail = []; } }
    w.temp.flipT = w.time;
  };
  const box = (b, x, y, w, h, c, e) => { b.fillStyle = '#1d1020'; b.fillRect(x - 1, y - 1, w + 2, h + 2); b.fillStyle = c; b.fillRect(x, y, w, h); if (e) { b.fillStyle = e; b.fillRect(x + 2, y + 2, w - 4, 2); } };
  // 바닥에 깔린 것은 발보다 먼저 그려지도록 기준점을 위로 옮겨 둔다. 가운데는 e.y + e.oy
  const floorArt = fn => e => { if (e.oy === undefined) { e.oy = 12; e.y -= 12; } e.draw = (b, q, w, R) => { b.save(); b.translate(0, q.oy); fn(b, q, w, R); b.restore(); }; };
  const ell = (b, x, y, r, c, a = 1) => { b.globalAlpha = a; b.fillStyle = c; b.beginPath(); b.ellipse(x, y, r, r * .55, 0, 0, 6.3); b.fill(); b.globalAlpha = 1; };

  D('s5_plate', { init: floorArt((b, e, w) => { const up = w.flag('s5_up_' + e.room), k = e.armed === false ? 0 : 2; ell(b, e.x, e.y + 2, 17, '#2a1440'); ell(b, e.x, e.y - k, 15, '#8a4fd0'); ell(b, e.x, e.y - k, 9, '#d9b8ff', .6 + .3 * Math.sin(w.time * 4)); b.fillStyle = '#2a1440'; const s = up ? 1 : -1; for (let i = 0; i < 4; i++) b.fillRect(Math.round(e.x) - i, Math.round(e.y - k + s * (3 - i)), i * 2 + 1, 1); }),
    update(e, w) { const p = w.player, d = Math.hypot(p.x - e.x, p.y - e.y - e.oy); if (d > 28) e.armed = true; else if (d < 15 && p.z <= 0 && !p.fall && e.armed !== false) { e.armed = false; for (const q of w.ents) if (q.kind === 's5_plate' && Math.hypot(p.x - q.x, p.y - q.y - q.oy) < 28) q.armed = false; S5.flip(w, e.room); } } });

  // 상자: 밀면 한 칸씩 미끄러진다. 천장에 있다가 뒤집으면 틈으로 떨어진다
  D('s5_box', {
    init(e) { e.rad = 14; e.block = { x: e.x - 14, y: e.y - 22, w: 28, h: 22 }; e.draw = (b, q) => { const y = Math.round(q.y - (q.z || 0)) + (q.sunk ? 12 : 0), x = Math.round(q.x); const d = RW.PROPS.lab_box; void d; box(b, x - 14, y - 26, 28, 26, q.sunk ? '#6f6a80' : '#b9a27a', '#e3d2a8'); b.fillStyle = '#7a6545'; b.fillRect(x - 14, y - 15, 28, 3); b.fillRect(x - 2, y - 26, 4, 26); }; },
    onFlip(e, w) { e.z = 60; e.vz = 0; e.to = null; e.push = 0; e.sunk = w.kindAt(e.x, e.y - 11) === 3; w.temp.boxT = w.time; },
    update(e, w, dt) {
      const p = w.player; if (e.z > 0) { e.vz -= 640 * dt; e.z = Math.max(0, e.z + e.vz * dt); if (e.z <= 0) { w.sfx('stomp'); w.kick(3); w.fx('dust', e.x, e.y, { n: 6 }); if (U.dist(e, p) < 20 && p.z <= 0) w.hurtPlayer(6, e); S5.checkBridge(w); } return; }
      if (e.to) { const d = Math.hypot(e.to.x - e.x, e.to.y - e.y), s = 130 * dt; if (d <= s) { S5.boxAt(w, e, e.to.x, e.to.y); e.to = null; w.sfx('clunk', { vol: .6 }); } else S5.boxAt(w, e, e.x + (e.to.x - e.x) / d * s, e.y + (e.to.y - e.y) / d * s); return; }
      if (!e.sunk && p.pushed === e.block && p.z <= 0) { e.push = (e.push || 0) + dt; if (e.push > .22) { e.push = 0; const v = U.dirVec(p.dir); S5.shove(w, e, v[0], v[1]); } } else e.push = 0;
    },
  });
  S5.boxAt = (w, e, x, y) => { w.delBlock(e.block); e.x = x; e.y = y; e.block.x = x - 14; e.block.y = y - 22; w.addBlock(e.block); };
  S5.shove = (w, e, dx, dy, dist = T) => { const x = e.x + dx * dist, y = e.y + dy * dist; if (w.blocked(x, y - 11, 12, 9, true, e)) return false; e.to = { x, y }; w.sfx('grind', { vol: .4 }); return true; };
  // 틈을 덮을 칸들(def.bridges)에 상자가 한 줄로 놓였는가
  S5.checkBridge = w => { for (const [id, q] of Object.entries(w.map.def.bridges || {})) { if (w.flag('s5_bridge_' + id) || w.flag('s5_up_' + id)) continue; const bx = w.ents.filter(e => e.kind === 's5_box' && e.room === id && e.sunk); if (bx.length >= q.cols.length && q.cols.every(c => bx.some(e => Math.floor(e.x / T) === c && Math.abs(e.y - (q.row + .84) * T) < 12))) { w.set('s5_bridge_' + id); for (const e of bx) w.remove(e); S5.relayer(w); w.sfx('secret'); w.kick(6); w.fx('dust', (q.cols[1] + .5) * T, (q.row + .5) * T, { n: 24 }); w.autosave = true; } else if (bx.length) { w.sfx('ui_cancel'); w.toast('상자가 줄이 맞지 않아 틈에 걸렸다. 천장에서 줄을 맞추자.'); } } };

  // 포털 한 쌍: 화살과 사람이 들어간 방향 그대로 나온다
  D('s5_portal', {
    init(e) { e.draw = (b, q, w) => { const c = q.white ? '#f4ecff' : '#9b5cf0', x = Math.round(q.x), y = Math.round(q.y - 20), k = Math.sin(w.time * 5) * 1.5; for (const [r, col, a] of [[17 + k, c, .35], [13, c, .9], [9, '#1b0f33', 1]]) { b.globalAlpha = a; b.fillStyle = col; b.beginPath(); b.ellipse(x, y, r * .72, r, 0, 0, 6.3); b.fill(); } b.globalAlpha = 1; }; },
    update(e, w) {
      const o = w.ents.find(q => q.kind === 's5_portal' && q !== e && q.pair === e.pair); if (!o) return;
      for (const a of w.ents) if (a.kind === 'arrow' && !(a.warp > 0) && Math.hypot(a.x - e.x, a.y - e.y) < 26) { a.warp = 1; a.x = o.x; a.y = o.y; a.life = 1.1; w.sfx('teleport', { vol: .6 }); w.fx('ring', o.x, o.y - 18); }
      const p = w.player; if (!e.walk) return; if (w.temp.warpT && Math.hypot(p.x - e.x, p.y - e.y) > 34 && Math.hypot(p.x - o.x, p.y - o.y) > 34) w.temp.warpT = 0; if (!w.temp.warpT && Math.hypot(p.x - e.x, p.y - e.y) < 15) { w.temp.warpT = 1; p.x = o.x; p.y = o.y; p.safe = { x: o.x, y: o.y }; w.sfx('teleport'); w.fx('ring', o.x, o.y - 18); if (w.acid) { w.acid.x = o.x; w.acid.y = o.y; w.acid.trail = []; } }
    },
  });
  D('s5_target', { init(e, w) { e.rad = 12; e.on = w.flag(e.flag); e.draw = (b, q, v) => { const x = Math.round(q.x), y = Math.round(q.y); box(b, x - 9, y - 30, 18, 26, '#4a4660', '#8f8ab0'); b.fillStyle = q.on ? '#7ff0a8' : Math.floor(v.time * 2) % 2 ? '#ff9a5a' : '#b84a3a'; b.fillRect(x - 5, y - 23, 10, 10); }; },
    update(e, w) { if (!e.on) for (const a of w.ents) if (a.kind === 'arrow' && Math.hypot(a.x - e.x, a.y - e.y) < 22) { a.gone = true; this.hit(e, w); break; } }, hit(e, w) { if (e.on) return; e.on = true; w.set(e.flag); w.sfx('crossbow_hit'); w.fx('spark', e.x, e.y - 16, { n: 10 }); w.autosave = true; } });

  // 자리표: 처음 L은 놓기, 다음 L은 그 자리로. 방이 뒤집히면 자리표도 함께 떨어진다
  D('s5_beacon', { init(q) { q.draw = (b, e, w) => { ell(b, e.x, e.y, 9 + Math.sin(w.time * 5) * 2, '#7fe0ff', .35); box(b, Math.round(e.x) - 3, Math.round(e.y) - 12, 6, 12, '#e8f6ff', '#fff'); b.fillStyle = '#ff6a9a'; b.fillRect(Math.round(e.x) - 1, Math.round(e.y) - 16, 3, 4); }; }, onFlip(e, w) { if (w.blocked(e.x, e.y, 8, 5, true)) { w.remove(e); w.temp.beacon = null; w.toast('자리표가 떨어질 자리가 없어 손으로 돌아왔다.'); } } });
  RW.Tools.define('beacon', { use(w, p) {
    p.toolCd = .35; const e = w.temp.beacon; if (!e || e.gone) { if (p.z > 0) return; w.temp.beacon = w.add({ kind: 's5_beacon', x: p.x, y: p.y }); w.sfx('acid_beep'); w.toast('자리표를 놓았다. L을 다시 누르면 이 자리로 돌아온다.', 'beacon'); return; }
    if (w.blocked(e.x, e.y, p.hw, p.hh, true)) { w.toast('자리표가 막힌 곳에 있다.'); w.sfx('ui_cancel'); w.remove(e); w.temp.beacon = null; return; }
    w.fx('ring', p.x, p.y - 16); p.x = e.x; p.y = e.y; p.z = 0; p.vz = 0; p.kx = p.ky = 0; p.fall = null; p.safe = { x: e.x, y: e.y }; p.inv = Math.max(p.inv, .3); w.remove(e); w.temp.beacon = null; w.sfx('teleport'); w.fx('ring', p.x, p.y - 16); if (w.acid) { w.acid.x = p.x - 12; w.acid.y = p.y; w.acid.trail = []; }
  } });

  // 물방울과 저울: 한 번에 하나 담아 옮긴다. 저울의 두 접시는 서로 다른 층에 있다
  const drops = w => w.temp.drops || (w.temp.drops = { hold: 0, floor: [], ceil: [] });
  D('s5_drop', { init(e) { e.draw = (b, q, w) => { const r = 8 + q.n * 4, y = q.y - 22 + Math.sin(w.time * 2 + q.x) * 4; ell(b, q.x, q.y, r * .7, '#150a1e', .3); b.globalAlpha = .75; b.fillStyle = '#5ab8f0'; b.beginPath(); b.arc(q.x, y, r, 0, 6.3); b.fill(); b.globalAlpha = 1; b.fillStyle = '#e8fbff'; b.fillRect(Math.round(q.x - r * .4), Math.round(y - r * .5), 3, 3); }; },
    usable: (e, w) => S.count(w.G, 'pump') ? { label: drops(w).hold ? '이미 물을 담고 있다' : '물방울 담기', r: 6, use: () => { const d = drops(w); if (d.hold) { w.sfx('ui_cancel'); return; } d.hold = e.n; w.remove(e); w.sfx('water'); w.temp.hint = `흡수 장치에 물 ${e.n}. 접시에 내뿜는다`; } } : { label: '살펴보기', use: q => q.say([{ who: '', text: '물이 방울째 떠 있다. 담을 것이 있으면 옮길 수 있겠다.' }]) } });
  D('s5_pan', { solid: [-20, -10, 40, 12], init(e) { e.draw = (b, q, w) => { const d = drops(w), n = d[q.side].reduce((a, c) => a + c, 0), x = Math.round(q.x), y = Math.round(q.y); box(b, x - 20, y - 10, 40, 10, '#8f8ab0', '#d8d4f0'); for (let i = 0; i < 2; i++) { b.fillStyle = i < n ? '#5ab8f0' : '#3a3450'; b.fillRect(x - 12 + i * 14, y - 7, 10, 4); } if (n) { b.globalAlpha = .7; b.fillStyle = '#5ab8f0'; b.beginPath(); b.arc(x, y - 14 - n * 3, 6 + n * 3, 0, 6.3); b.fill(); b.globalAlpha = 1; } }; },
    usable: (e, w) => { const d = drops(w), a = d[e.side]; if (w.flag('s5_scale_ok')) return null; return d.hold ? { label: '물 내뿜기', r: 12, use: () => { a.push(d.hold); d.hold = 0; w.temp.hint = null; w.sfx('water_flow'); w.fx('splash', e.x, e.y - 10); const f = d.floor.reduce((x, c) => x + c, 0), c = d.ceil.reduce((x, y) => x + y, 0); if (f === 2 && c === 2) w.run('s5_scale'); else if (f > 2 || c > 2) w.toast('접시가 기울었다. 너무 무겁다.'); } } : a.length ? { label: '물 도로 담기', r: 12, use: () => { d.hold = a.pop(); w.sfx('water'); w.temp.hint = `흡수 장치에 물 ${d.hold}. 접시에 내뿜는다`; } } : { label: '저울 살펴보기', r: 12, use: q => q.say([{ who: '', text: '저울 한쪽이다. 눈금은 둘. 다른 쪽 접시는 여기가 아니라 저 위에 매달려 있다.' }]) }; } });

  // 발판을 떠나면 곧 닫히는 문
  D('s5_foot', { init: floorArt((b, e) => box(b, Math.round(e.x) - 14, Math.round(e.y) - 8, 28, 16, e.down ? '#5f8f6a' : '#8f6a5a', '#f0d8b0')), update(e, w, dt) { const p = w.player; e.down = Math.abs(p.x - e.x) < 18 && Math.abs(p.y - e.y - e.oy) < 14 && p.z <= 0; w.temp.footT = e.down ? 1.4 : Math.max(0, (w.temp.footT || 0) - dt); } });
  D('s5_shutter', { init(e) { e.gw = e.gw || 64; e.gh = 18; e.k = 0; e.block = { x: e.x - e.gw / 2, y: e.y - 18, w: e.gw, h: 18 }; e.box = e.block; e.draw = (b, q, w, R) => { const d = RW.PROPS.lab_gate, k = q.k || 0; for (let i = 0; i < Math.ceil(q.gw / 32); i++) if (d) R.prop(b, d, Math.round(q.x - q.gw / 2 + 16 + i * 32), Math.round(q.y - k * 26), 1 - k * .8); }; },
    update(e, w, dt) { const open = w.temp.footT > 0; e.k = U.approach(e.k, open ? 1 : 0, dt * 4); if (open && e.block) { w.unblock(e); w.sfx('gate_open'); } else if (!open && !e.block) { const p = w.player; if (Math.abs(p.x - e.x) < e.gw / 2 + 8 && p.y > e.y - 26 && p.y < e.y + 8) return; e.block = { ...e.box, owner: e }; w.addBlock(e.block); w.sfx('clunk'); } } });
})(globalThis);
