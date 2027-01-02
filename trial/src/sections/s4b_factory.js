// 4섹션 공장 편: 창고, 천장 다리(움직이면 들킨다), 떨어짐과 스킬더. 견학은 s4b_office.js
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, X = RW.Scripts, D = RW.Things.define, T = 32, say = id => ({ say: id });
  // 트래크가 와 있는 여행인가. 어시드와 함께이고 번호를 받았으며 그를 부수지 않았을 때
  const track = w => w.flag('has_phone') && w.flag('acid_repaired') && !w.flag('broke_track') && !w.flag('hostile');
  // 장면의 일부만. 트래크의 줄은 실제로 와 있을 때만 남긴다
  const part = (w, id, a, b, strip) => { const L = RW.DIALOGUE[id].slice(a, b).filter(l => l.if === 'has_phone' ? track(w) : l.if === '!has_phone' ? !track(w) : true).map(l => { const q = Object.assign({}, l); if (/^!?has_phone$/.test(q.if || '')) delete q.if; if (strip) delete q.set; return q; }); return { say: L.length ? L : [{ who: '', text: '……' }] }; };
  // 화면을 닫았다 열며 자리를 옮긴다
  function* hop(w, x, y, dir) { const p = w.player; for (const to of [1, 0]) { yield () => { w.fade = U.approach(w.fade, to, .07); return w.fade === to; }; if (to) { p.x = x; p.y = y; p.dir = dir; p.z = 0; p.fall = null; p.safe = { x, y }; const v = U.dirVec(dir); p.aim = Math.atan2(v[1], v[0]); if (w.acid) { w.acid.x = x - 16; w.acid.y = y + 2; w.acid.trail = []; } w.snapCam(); yield .15; } } }
  const F = RW.S4BFac = Object.assign(RW.S4BFac || {}, { track, part, hop });

  const up = w => w.player.y < 26 * T;
  F.startA = w => { RW.S4BDock(w); const f = w.G.flags; w.temp.ceil = { s: 'calm', t: 0 }; if (track(w) && f.s4_track_seen && !f.blackout_done) w.add({ kind: 'npc', sprite: 'track', name: 'track', x: (f.s4_caught ? 41 : 12) * T, y: (f.s4_caught ? 39.6 : 34.4) * T, talk: 's4b_track_door' }); };
  F.updateA = (w, dt) => {
    const p = w.player, c = w.temp.ceil, f = w.G.flags; if (!c) return;
    // 다리에서 떨어지면 집게가 받아 사다리 앞에 내려놓는다. 다치지 않는다
    if (p.fall && up(w)) { if (!c.fell) { c.fell = { hp: w.G.hp }; p.safe = { x: 5.4 * T, y: 21.4 * T }; } } else if (c.fell) { w.G.hp = c.fell.hp; c.fell = null; w.sfx('clunk'); w.toast('집게가 받아 사다리 앞에 내려놓았다.'); c.s = 'calm'; w.temp.hint = null; }
    if (!up(w)) { if (c.s !== 'calm') { c.s = 'calm'; w.temp.hint = null; } return; }
    c.t += dt;
    if (c.s === 'alarm' && c.t > 1.15) { c.s = 'watch'; c.t = 0; c.at = { x: p.x, y: p.y }; w.temp.hint = '……'; w.sfx('acid_beep'); }
    else if (c.s === 'watch') {
      if (c.t > .18 && !p.fall && (Math.hypot(p.x - c.at.x, p.y - c.at.y) > 7 || p.z > 0 || p.atk)) { c.s = 'calm'; w.temp.hint = null; w.sfx('alarm', { vol: .6 }); w.run('s4b_claw'); return; }
      if (c.t > 1.7) { c.s = 'calm'; w.temp.hint = null; for (const e of w.ents) if (e.kind === 's4b_eye') w.bubble(e, '…바람인가.', 1); }
    }
    // 끝에서 멈춰 서면 아래의 이야기가 들린다. 그냥 지나가도 된다
    if (!f.ev_ceiling_talk && p.x > 49.5 * T && p.x < 58 * T && p.y < 15 * T && p.y > 9 * T) {
      const b = w.find('s4b_below'); if (!b) return; if (!b.bubble && Math.floor(w.time) % 4 === 0) w.bubble(b, '왼쪽 귀가 크네.', 2); c.still = p.moving || p.z > 0 ? 0 : (c.still || 0) + dt;
      if (c.still > .8) { f.ev_ceiling_talk = true; w.run(function* () { w.look(54 * T, 15.4 * T, 1.3); yield .4; yield say('s4_ceiling_talk'); }); }
    }
  };
  D('s4b_lamp', {
    init(e) { e.v = e.name === 'L5'; e.draw = (b, q, w, r) => { const s = Math.sin(w.time * 9) * (q.sway || 0) * 9; b.strokeStyle = '#1d1020'; b.lineWidth = 2; b.beginPath(); b.moveTo(q.x, q.y - 110); b.lineTo(q.x + s, q.y - 30); b.stroke(); b.fillStyle = '#3a3448'; b.fillRect(Math.round(q.x + s) - 9, q.y - 32, 18, 6); b.fillStyle = '#ffe9a8'; b.fillRect(Math.round(q.x + s) - 6, q.y - 26, 12, 5); r.fx.glint(b, q.x + s, q.y - 22, .9 + (q.sway || 0)); }; },
    update(e, w, dt) {
      const p = w.player, c = w.temp.ceil; e.sway = Math.max(0, (e.sway || 0) - dt * .5); const near = Math.abs(p.x - e.x) < (e.v ? 34 : 13) && Math.abs(p.y - e.y) < (e.v ? 13 : 34) && !p.fall;
      if (near && !e.near && c) {
        e.sway = 1; w.sfx('clang', { vol: .5, pitch: 1.5 }); const short = +e.name[1] < 6;
        if (short && w.flag('repaired_invisip')) { if (!w.flag('ev_invisip_help')) { w.set('ev_invisip_help'); w.toast('아래에서 신발 한 켤레가 렌즈마다 모자를 씌우고 다닌다.'); } }
        else if (c.s === 'calm') { c.s = 'alarm'; c.t = 0; w.temp.hint = '들킨다! 멈추자'; for (const q of w.ents) if (q.kind === 's4b_eye') w.bubble(q, '?', 1); }
      } e.near = near;
    },
  });
  // 아래에서 올려다보는 눈
  D('s4b_eye', { init(e) { e.draw = (b, q, w, r) => { const c = w.temp.ceil || {}, on = c.s === 'watch', a = on ? U.ang(q, w.player) : Math.sin(w.time * .7 + q.x) * .9 + 1.57, l = on ? 260 : 120; r.sprite(b, 'villager_c', 0, 0, q.x, q.y + 10, { a: .55 }); b.save(); b.globalAlpha = on ? .34 : c.s === 'alarm' ? .22 : .12; b.fillStyle = on ? '#ff8a6a' : '#ffe9a8'; b.beginPath(); b.moveTo(q.x, q.y - 24); b.arc(q.x, q.y - 24, l, a - .22, a + .22); b.closePath(); b.fill(); b.restore(); }; } });
  D('s4b_below', { init(e) { e.draw = (b, q, w, r) => r.sprite(b, q.sprite, q.dir, 0, q.x, q.y + 8, { a: .75 }); } });
  X.s4b_claw = function* (w) { const p = w.player; w.bubble(w.find('s4b_eye'), '위!', 1); w.kick(4); w.sfx('gate_open'); w.fx('spark', p.x, p.y - 30, { n: 10 }); let t = 0; yield () => { t += RW.DT; p.z = Math.min(26, t * 60); return t > .5; }; yield* hop(w, 5.4 * T, 21.4 * T, 3); w.sfx('clunk'); w.toast('집게가 사다리 앞에 살살 내려놓았다.'); };
  X.s4b_fac_enter = function* (w) { const f = w.G.flags; if (f.ev_fac || w.player.x > 30 * T) return; f.ev_fac = true; yield .4; yield say('s4_fac_enter'); w.autosave = true; };
  X.s4b_phone = function* (w) {
    const f = w.G.flags; if (f.hostile || !f.has_phone) return; if (!track(w)) { yield say('s4_phone_alone'); return; }
    const L = RW.DIALOGUE.s4_phone, p = w.player; yield { say: L.slice(0, 6) }; const k = w.add({ kind: 'npc', sprite: 'track', name: 'track', x: p.x + 120, y: p.y - 70, talk: 's4b_track_door' }); w.look(p.x + 50, p.y - 20, 1.35); yield* w.walk(k, p.x + 52, p.y - 6, 90); k.dir = 2; p.dir = 3; yield { say: L.slice(6) }; f.s4_track_seen = true; w.autosave = true;
  };
  X.s4b_track_door = function* () { yield say('s4b_track_door'); };
  X.s4b_ladder_up = function* (w) { w.sfx('step_wood'); yield* hop(w, 5.4 * T, 21.4 * T, 3); if (!w.flag('ev_ceiling')) { w.set('ev_ceiling'); yield say('s4_ceiling'); } };
  X.s4b_ladder_down = function* (w) { w.sfx('step_wood'); yield* hop(w, 27.4 * T, 32 * T, 0); };
  X.s4b_slide = function* (w) { w.sfx('fall'); yield* hop(w, 49 * T, 38 * T, 1); w.sfx('land'); };
  // 사다리에서 떨어져 하역장으로. 스킬더가 받는다(없으면 포장지 더미)
  X.s4b_fall = function* (w) {
    const f = w.G.flags, p = w.player, shy = f.hostile || f.broke_mischet, light = v => () => { w.fade = U.approach(w.fade, v, .06); return w.fade === v; };
    w.temp.hint = null; w.sfx('fall'); w.kick(4); yield .25; yield light(1); f.s4_caught = true; w.reload(); Object.assign(p, { x: 49 * T, y: 37.4 * T, dir: 0, fall: null, safe: { x: 49 * T, y: 38 * T } }); w.snapCam();
    const sk = w.find('npc', 'skilder'), m = w.robots('mischet')[0]; if (w.acid) { w.acid.x = p.x - 60; w.acid.y = p.y + 40; w.acid.trail = []; }
    if (shy) { yield light(0); yield say('s4b_fall_pile'); }
    else { // 되감긴 세계를 기억하는 스킬더: 몇 번째 떨어짐인지에 따라 첫마디가 다르다
      const n = (w.G.record && w.G.record.m_glitch) | 0, L = 's4_skilder_catch'; sk.x = p.x; sk.y = p.y - 12; sk.dir = 0; w.look(p.x, p.y - 24, 1.5); yield part(w, L, 0, 1); let z = 150; p.z = z; const l = light(0); yield () => { l(); z -= 4; p.z = Math.max(18, z); return z <= 18 && w.fade === 0; }; w.sfx('land'); w.kick(3);
      if (n >= 3) yield say('s4_skilder_g3'); else { yield part(w, L, 1, 2); if (n) yield say('s4_skilder_g' + n); } p.z = 0; p.y = 38.4 * T; yield part(w, L, n >= 3 ? 3 : 2); yield* w.walk(sk, 55.6 * T, 39.6 * T, 110, 4);
    }
    w.entry = { map: 's4_fac_a', spawn: { x: 49 * T, y: 38 * T, dir: 1 } }; w.camTo = null; if (!m || m.repaired || m.broken) return; w.look(m.x, m.y + 20, 1.2);
    if (f.hostile) { yield say('s4b_mischet_lonely'); f.ev_mis_lonely = true; } else { yield say('s4_mischet_intro'); m.aggro = true; RW.Robots.to(m, 'idle'); w.emit({ music: 'boss_skilder' }); w.toast('날아오는 것이 가까울 때 E · 붙잡기'); }
  };
  X.s4b_skilder_dock = function* (w) { yield say(w.flag('repaired_mischet') ? 's4b_skilder_dock2' : 's4b_skilder_dock'); };
})(globalThis);
