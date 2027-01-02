// 다른 섹션의 맵을 고치지 않고 얹는 것들: 겹쳐 놓기(overlay), 기록 모으기, 어긋난 세계, 프로그램 상자의 한마디, 새 여행으로 넘어가기
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, S = RW.State, M = RW.Meta, W = RW.World.prototype, X = RW.Scripts, T = RW.TILE;
  const layers = {};
  const H = RW.S7 = {
    // 맵이 만들어진 뒤 덧붙인다: fn(L, flags, rec). 맵이 없으면 아무 일도 없다
    layer(id, fn) { (layers[id] = layers[id] || []).push(fn); },
    // 걸어서(한 칸 틈은 뛰어서) 닿는 칸 가운데 (fx,fy)에 가장 가까운 빈자리(px). 남의 맵이 바뀌어도 막힌 곳에 놓이지 않는다
    spot(m, fx, fy) {
      if (!m._reach) {
        const seen = m._reach = new Uint8Array(m.w * m.h), hit = (x, y) => { const l = x * T + 5, t = y * T + 5; return m.blocks.some(b => l + 22 > b.x && l < b.x + b.w && t + 22 > b.y && t < b.y + b.h); }, q = [];
        const s = Object.values(m.spawns)[0]; if (s) q.push([Math.floor(s.x / T), Math.floor(s.y / T), 0]);
        for (let i = 0; i < q.length; i++) { const [x, y, pit] = q[i], n = y * m.w + x; if (x < 0 || y < 0 || x >= m.w || y >= m.h || seen[n] || m.solid[n] === 1 || m.solid[n] === 2) continue; const p = m.solid[n] === 3 ? pit + 1 : 0; if (p > 1 || (!p && i && hit(x, y))) continue; seen[n] = p ? 2 : 1; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) q.push([x + a, y + b, p]); }
      }
      let best = null, bd = 1e9; for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (m._reach[y * m.w + x] === 1) {
        const d = Math.hypot(x + .5 - fx, y + .5 - fy); if (d >= bd) continue; const px = (x + .5) * T, py = (y + .5) * T;
        if (m.ents.some(e => Math.hypot(e.x - px, e.y - py) < 40) || m.exits.some(e => px > e.x - 30 && px < e.x + e.w + 30 && py > e.y - 30 && py < e.y + e.h + 30)) continue; bd = d; best = { x: px, y: py };
      } return best;
    },
    // 끝난 여행을 접고 기록만 들고 새로 시작한다. 연출(제너레이터) 안에서 부른다
    restart(w) { const rec = w.G.record; w.hazards = []; Object.assign(w, { G: S.newGame(rec), fading: null, fade: 0, dialogue: null, menu: null, slowT: 0, slowCd: 0, shake: 0, _rec: rec }); M.persist(w.storage, rec); w.enter(w.G.map, 'start'); w.autosave = true; },
    has: (w, id) => S.count(w.G, id) > 0,
  };
  const L = m => ({ m, at: (x, y) => H.spot(m, x, y),
    ent(kind, q, o) { if (q) m.ents.push(Object.assign({ kind, x: Math.round(q.x), y: Math.round(q.y), s7: true }, o)); return q; },
    prop(name, q) { if (q && RW.PROPS[name]) m.props.push({ name, x: Math.round(q.x), y: Math.round(q.y) }); return q; } });
  const build0 = RW.Maps.build; RW.Maps.build = function (id, G) { const m = build0.call(RW.Maps, id, G), a = layers[id]; if (a) for (const fn of a) fn(L(m), (G && G.flags) || {}, (G && G.record) || {}); return m; };

  // ---- 기록 모으기 ----
  function collect(w) {
    const r = M.sync(w.G.record, w.G.flags); if (r.got.length) { w.G.record = r.rec; for (const q of r.got) w.toast(q.kind === 'egg' ? `공책에 적었다: ${q.name} (${r.rec.eggs.length}/8)` : `지도에 없는 곳: ${q.name} (${r.rec.zones.length}/4)`); w.sfx('secret'); if (M.complete(r.rec)) w.toast('공책이 가득 찼다. 인더스트 부두 끝의 광고판이 떠오른다.'); }
    if (w._rec !== w.G.record) { if (w._rec) M.persist(w.storage, w.G.record); w._rec = w.G.record; }
  }
  const step0 = W.step; W.step = function (inp) { step0.call(this, inp); if (this.frame % 15 === 0) collect(this); if (this.G.flags.glitch_active) echo(this); };

  // ---- 어긋난 세계 ----
  // 2단계부터 친구들이 직전 2초를 되풀이한다. 싸우는 로봇과 조작에는 손대지 않는다
  function echo(w) {
    if ((w.G.flags.glitch_step || 0) < 2 || w.script || w.dialogue || w.menu || w.map.def.noSave) return; const k = w.frame % 600;
    for (const e of w.ents) {
      if (!(e.kind === 'robot' && e.repaired && !e.hidden)) continue; const h = e._h = e._h || [];
      if (k < 480) { if (k % 4 === 0) { h.push([e.x, e.y, e.dir]); if (h.length > 30) h.shift(); } } else { const q = h[Math.floor((k - 480) / 4)]; if (q && !w.blocked(q[0], q[1], e.hw, e.hh, true, e)) { [e.x, e.y, e.dir] = q; e.moving = true; } }
    }
  }
  const say0 = W.say; W.say = function (id, done) {
    const f = this.G.flags, D = RW.DIALOGUE;
    if (typeof id === 'string' && f.glitch_active && f.glitch_step >= 3 && /_again2?$/.test(id) && D[id] && !D[id].some(l => l.set || l.choices || l.goto)) { // 말이 다른 로봇의 것과 바뀐다
      const pool = Object.keys(D).filter(k => /_again2?$/.test(k) && k !== id && D[k][0].who && !D[k].some(l => l.set || l.choices)), o = D[pool[Math.floor(this.rng() * pool.length)]]; if (o) { this.lastScene = id; const who = D[id][0].who; return say0.call(this, [{ who, text: o[0].text }, { who, text: '…이거 내 말 아닌데?' }], done); }
    }
    if (id === 's3_program_retry' && RW.MAPS.s7_bones && !f.program_max_spared && !f.program_max_broken) return say0.call(this, id, () => { if (done) done(); this.travel('s7_bones', 'door'); });
    return say0.call(this, id, done);
  };

  const enter0 = W.enter; W.enter = function (id, spawn, o = {}) {
    enter0.call(this, id, spawn, o); if (o.same || o.quiet) return; const w = this, f = w.G.flags;
    if (f.glitch_active && !w.map.def.noSave && id !== 's7_edge') { const n = f.glitch_step || 0; if (n < 3) { f.glitch_step = n + 1; w.run(function* () { yield .5; yield { say: 's7_glitch_' + (n + 1) }; }); } }
    if (id === 'cabin' && f.glitch_active && !f.got_call) w.run('s7_call_ev');
    if (id === 'village' && f.m_scar_win && !f.s7_neck) { f.s7_neck = true; w.run(function* () { yield .5; for (const e of w.ents) if ((e.kind === 'npc' || e.kind === 'robot' && !e.aggro && !e.broken) && w.near(e, 420)) w.bubble(e, '…', 2.4); yield .8; yield { say: 's7_neck' }; }); }
    if (H.has(w, 'program_box') && RW.DIALOGUE['box_' + id] && !f['box_' + id]) { f['box_' + id] = true; w.run(function* () { yield .3; yield { say: 'box_' + id }; }); }
  };

  // ---- 정의 루트의 트래크: 감옥을 겪은 뒤에는 재대면이 된다 ----
  M.tryRematch = w => { if (!RW.MAPS.s7_prison || !M.rematch(w.G.record, w.G.flags)) return false; if (!w.temp.s7_rematch) { w.temp.s7_rematch = true; w.run('s7_track_intro_ev'); } return true; };
  const strike0 = W.strike; W.strike = function (e, dmg, ang, o) { if (e.id === 'track' && !e.broken && M.tryRematch(this)) { this.sfx('parry'); this.fx('parry', e.x, e.y - 24); this.player.kx = -Math.cos(ang) * 200; this.player.ky = -Math.sin(ang) * 200; return true; } return strike0.call(this, e, dmg, ang, o); };

  // ---- 네모난 예고 ----
  const in0 = W.inHazard; W.inHazard = function (h, q, pad = 6) { return h.shape === 'rect' ? Math.abs(q.x - h.x) < h.hw + pad * .5 && Math.abs(q.y - h.y) < h.hh + pad * .5 : in0.call(this, h, q, pad); };

  void U;
})(globalThis);
