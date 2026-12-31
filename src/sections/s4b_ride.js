// 4섹션 공장 편: 짐칸 타기. 벨트는 상자를 안 보고 꼬리표만 본다. 갈림길 전에 옆 상자의 꼬리표와 바꿔 단다
(function (g) {
  'use strict';
  const RW = g.RW, X = RW.Scripts, D = RW.Things.define, T = 32, DT = RW.DT, say = id => ({ say: id }), def = () => RW.MAPS.s4_fac_b, TAG = { round: '둥근', tri: '세모', square: '네모' };
  const tagDraw = (b, x, y, t) => { b.strokeStyle = '#1d1020'; b.lineWidth = 2; b.fillStyle = { round: '#ffd257', tri: '#ff7a5a', square: '#9fdcff' }[t]; b.beginPath(); if (t === 'round') b.arc(x, y, 6, 0, 6.3); else if (t === 'tri') { b.moveTo(x, y - 7); b.lineTo(x + 7, y + 5); b.lineTo(x - 7, y + 5); b.closePath(); } else b.rect(x - 6, y - 6, 12, 12); b.fill(); b.stroke(); };
  const box = (b, r, x, y, t) => { const d = RW.PROPS.crate_ride; if (d && !d.alias) r.prop(b, d, x, y); else { b.fillStyle = '#1d1020'; b.fillRect(x - 17, y - 32, 34, 34); b.fillStyle = '#a8733f'; b.fillRect(x - 15, y - 30, 30, 30); b.fillStyle = '#7c4f2c'; for (const q of [-10, 0, 10]) b.fillRect(x + q, y - 30, 2, 30); b.fillStyle = '#c9995c'; b.fillRect(x - 15, y - 30, 30, 3); } tagDraw(b, x, y - 15, t); };
  D('s4b_crate', { solid: [-16, -20, 32, 20], init(e) { e.draw = (b, q, w, r) => { if (!w.temp.ride) box(b, r, q.x, q.y, 'round'); }; }, usable: (e, w) => w.temp.ride ? null : { label: '상자에 들어가기', r: 6, use: () => w.run('s4b_ride') } });
  D('s4b_rider', { init(e) { e.draw = (b, q, w, r) => { const R = w.temp.ride; if (!R) return; const j = Math.floor(w.time * 8) % 2; if (R.nb) box(b, r, Math.round(R.nb.x), Math.round(R.nb.y) + 14 - j, R.nb.tag); box(b, r, Math.round(q.x), Math.round(q.y) + 14 + j, R.tag); }; }, update(e, w) { if (!w.temp.ride) { e.gone = true; return; } e.x = w.player.x; e.y = w.player.y + .2; } });
  const seg = (R, name, pts) => { R.seg = name; R.pts = pts.map(([x, y]) => ({ x: x * T, y: y * T })); R.i = 0; };
  const hint = w => { const R = w.temp.ride; w.temp.hint = `내 꼬리표 ${TAG[R.tag]}${R.nb ? ` · 옆 상자 ${TAG[R.nb.tag]} (E 바꿔 달기)` : ''} · J ${R.hole ? '구멍 막기' : '구멍 뚫기'}`; };
  X.s4b_ride = function* (w) {
    const p = w.player, B = RW.S4BMap.BELT; if (!w.flag('ev_ride')) { w.set('ev_ride'); yield say('s4_crate'); yield say('s4b_ride_start'); } w.sfx('door'); def().noSave = true;
    w.temp.ride = { tag: 'round', acid: !!w.acid, hole: false }; w.acid = null; p.x = B.start[0] * T; p.y = B.start[1] * T; p.fall = { t: .5 }; w.map.dark = .8; seg(w.temp.ride, 'a', [B.j1]); w.add({ kind: 's4b_rider', x: p.x, y: p.y }); hint(w);
  };
  function off(w, x, y) { const p = w.player, R = w.temp.ride; w.temp.ride = null; w.temp.hint = null; w.map.dark = 0; def().noSave = false; Object.assign(p, { x: x * T, y: y * T, dir: 3, fall: null, z: 0, inv: 1, safe: { x: x * T, y: y * T } }); if (R && R.acid) w.joinAcid(p.x - 14, p.y); w.sfx('clunk'); w.fx('dust', p.x, p.y, { n: 8 }); }
  function turn(w, R, B) {
    if (R.seg === 'a') { w.sfx('lever'); if (R.tag === 'tri') seg(R, 'shred', B.shred1); else if (R.tag === 'square') seg(R, 'mid', [B.j2]); else seg(R, 'paint', B.paint); return; }
    if (R.seg === 'paint' || R.seg === 'mid') { w.sfx('lever'); if (R.tag === 'square') seg(R, 'out', B.out); else if (R.tag === 'tri') seg(R, 'shred', B.shred2); else seg(R, 'loop', B.loop); return; }
    if (R.seg === 'shred') { w.sfx('grind'); w.kick(8); off(w, 18.6, 23.4); w.run(function* () { yield say('s4_crate_shred'); }); return; }
    if (R.seg === 'loop') { off(w, 18.6, 23.4); w.run(function* () { yield say('s4b_ride_loop'); }); return; }
    off(w, 52.4, 23.4); w.entry = { map: 's4_fac_b', spawn: { x: 52.4 * T, y: 23.4 * T, dir: 3 } }; w.set('s4_in_assembly'); w.autosave = true; w.run(function* () { yield say('s4b_ride_arrive'); });
  }
  function ride(p, w, inp) {
    const R = w.temp.ride, B = RW.S4BMap.BELT, sp = 84 * DT; p.fall = { t: .5 }; p.inv = 1; w.promptTarget = null;
    if (inp.pressed.includes('attack')) { R.hole = !R.hole; w.sfx(R.hole ? 'hit_soft' : 'clunk'); w.map.dark = R.hole ? .38 : .8; hint(w); }
    if (inp.pressed.includes('act') && R.nb) { [R.tag, R.nb.tag] = [R.nb.tag, R.tag]; w.sfx('pickup'); w.toast(`${TAG[R.tag]} 꼬리표로 바꿔 달았다.`); hint(w); }
    const q = R.pts[R.i], d = Math.hypot(q.x - p.x, q.y - p.y); if (Math.floor(w.time * 5) !== Math.floor((w.time - DT) * 5)) w.sfx('step_metal', { vol: .3 });
    if (d > sp) { p.x += (q.x - p.x) / d * sp; p.y += (q.y - p.y) / d * sp; p.aim = Math.atan2(q.y - p.y, q.x - p.x); } else { p.x = q.x; p.y = q.y; R.i++; if (R.i >= R.pts.length) { turn(w, R, B); return; } }
    // 옆 벨트의 상자: 첫 갈림길 앞에는 세모, 도색실을 지난 뒤에는 네모
    const a = R.seg === 'a', near = a ? p.x > 23.5 * T && p.x < 32.5 * T : R.seg === 'paint' && R.i === 2 && p.y > 15.4 * T && p.y < 21.4 * T;
    if (near && !R.nb) { R.nb = { tag: a ? 'tri' : 'square', off: a ? [0, 38] : [-38, 14] }; hint(w); } else if (!near && R.nb) { R.nb = null; hint(w); } if (R.nb) { R.nb.x = p.x + R.nb.off[0]; R.nb.y = p.y + R.nb.off[1]; }
    if (R.seg === 'paint' && R.i === 1 && !R.wet && p.x > 40 * T) { R.wet = true; w.sfx('water'); w.fx('splash', p.x, p.y - 10); if (!w.flag('painted')) { for (const e of w.ents) if (e.kind === 's4_lens') w.remove(e); w.run(function* () { yield say('s4_painted'); w.set('painted'); }); } }
  }
  RW.Player.modes.s4b_fac = (p, w, inp) => w.temp.ride ? ride(p, w, inp) : RW.Player.step(p, w, inp);
})(globalThis);
