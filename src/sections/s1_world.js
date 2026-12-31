// 1섹션 세계의 장치와 하루: 다리, 종, 선로차, 물레방아, 거울 빛, 펌프, 시간. 맵은 data/maps_s1*.js
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, X = RW.Scripts, D = RW.Things.define, T = RW.TILE, say = text => ({ say: [{ who: '', text }] });
  // 다리는 스스로 그리고, 아론이 위에 있는지 아래에 있는지에 따라 겹침 순서를 바꾼다
  const drawDeck = (b, e, w) => {
    const d = e.deck, p = w.player, k = e.row, h = d.axis === 'h', y = d.y + k * T, last = k === d.ch - 1, hide = !d.on && p.x > d.x - 12 && p.x < d.x + d.w + 12 && p.y > d.y - 4 && p.y < d.y + d.h + 34, a0 = b.globalAlpha, post = (x, q) => { b.fillStyle = '#6d4f36'; b.fillRect(x, q, 3, 12); };
    if (last && !hide && h) { b.fillStyle = 'rgba(14,8,22,.38)'; b.fillRect(d.x, d.y + d.h + 6, d.w, 14); for (const x of [d.x + 2, d.x + d.w - 9]) { b.fillStyle = '#3a281e'; b.fillRect(x, d.y + d.h, 7, 26); b.fillStyle = '#6d4f36'; b.fillRect(x + 1, d.y + d.h, 3, 25); } }
    if (!h && !hide) { b.fillStyle = 'rgba(10,6,16,.4)'; b.fillRect(d.x + d.w, y + 4, 12, T); b.fillStyle = '#3a281e'; b.fillRect(d.x + d.w, y, 4, T); } b.globalAlpha = hide ? .5 : 1; if (h && !k) { b.fillStyle = '#8a6846'; b.fillRect(d.x, d.y - 8, d.w, 2); for (let x = d.x + 6; x < d.x + d.w; x += 30) post(x, d.y - 8); }
    for (let i = 0; i < d.cw; i++) { const q = RW.tileCell(d.tile, d.cx + i, d.cy + k), s = q && RW.Img.get((RW.TILES.sheetOf && RW.TILES.sheetOf[d.tile]) || RW.TILES.src); if (s) b.drawImage(s, q[0] * T, q[1] * T, T, T, d.x + i * T, y, T, T); }
    if (h && last) { b.fillStyle = '#3a281e'; b.fillRect(d.x, d.y + d.h - 1, d.w, 9); b.fillStyle = '#5c4230'; b.fillRect(d.x, d.y + d.h - 1, d.w, 3); b.fillStyle = '#8a6846'; b.fillRect(d.x, d.y + d.h - 10, d.w, 2); for (let x = d.x + 6; x < d.x + d.w; x += 30) post(x, d.y + d.h - 10); }
    if (!h) for (const x of [d.x - 1, d.x + d.w - 2]) { b.fillStyle = '#8a6846'; b.fillRect(x, y - 6, 3, T); if (k % 2 === 0) post(x, y - 8); } b.globalAlpha = a0;
  };
  // 줄마다 따로 그린다. 아래에 있을 때는 머리까지 가리도록 앞으로, 위에 있을 때는 발밑으로 보낸다
  D('deck', { init(e) { e.draw = drawDeck; this.update(e); }, update(e) { const d = e.deck, y = d.y + e.row * T; e.y = d.on ? y - 8 : Math.min(y + 92, d.y + d.h + 2); } });

  // ---- 하루: 고치거나 부순 로봇 둘마다 때가 바뀌고, 광장 의자에서 기다릴 수도 있다. 0아침 1낮 2저녁 3밤 ----
  const EIGHT = ['secon', 'terby', 'firut', 'toyrup', 'prat', 'construp', 'dicker', 'spanner', 'dinosor'];
  RW.s1Hour = G => { const f = (G && G.flags) || {}; return (Math.floor(EIGHT.filter(i => f['repaired_' + i] || f['broke_' + i]).length / 2) + (f.s1_wait || 0)) % 4; };
  RW.HOURS = ['아침', '한낮', '저녁', '밤'];
  X.wait_hour = function* (w) { yield { say: [{ who: '', text: `지금은 ${RW.HOURS[RW.s1Hour(w.G)]}. 앉아서 다음 때를 기다릴까?`, choices: [{ label: '앉아 있는다' }, { label: '일어난다' }] }] }; if (w.lastChoice) return; w.G.flags.s1_wait = (w.G.flags.s1_wait || 0) + 1; w.sfx('door'); w.fade = 1; w.reload(); yield .6; w.fade = 0; w.toast(RW.HOURS[RW.s1Hour(w.G)] + '이 되었다.'); w.autosave = true; };

  // ---- 오두막 ----
  X.loose_board = function* (w) { yield say('널 하나가 유난히 운다. 손톱으로 들자 쪽지 뭉치와 비트 몇 개.'); yield say('아버지 글씨. 「겨울 12일. 빵 둘. 주웠음.」 「겨울 19일. 빵 셋. 주웠음.」'); yield { say: [{ who: '아론', text: '주운 것치고는 날짜가 가지런하네.' }] }; w.set('found_board'); w.G.bits += 6; w.toast('6 비트 획득', 'bit'); w.reload(); };

  // ---- 학교의 종: 이어서 치면 센다. 일곱 번이면 소풍 가는 길이 열린다 ----
  const ring = (e, w) => { if (w.time - (e.last ?? -9) > 1.9) e.n = 0; e.last = w.time; e.n++; w.sfx('acid_beep', { pitch: .5 }); w.fx('note', e.x, e.y - 50); w.pop(e.n, e.x, e.y - 60, '#ffe9b0'); if (e.n === 7 && !w.flag('school_picnic')) { w.set('school_picnic'); w.sfx('secret'); w.run(function* () { yield .5; yield say('일곱 번. 지붕 위에서 줄사다리가 툭 떨어지는 소리. 소풍 가는 날의 약속이었나 보다.'); }); w.autosave = true; } };
  D('school_rope', { init(e) { e.n = 0; e.rad = 14; }, usable: (e, w) => ({ label: '종 치기', r: 8, use: () => ring(e, w) }), hit: ring, update(e, w) { if (e.n === 4 && !e.told && w.time - e.last > 1.9) { e.told = true; w.run(function* () { yield say('네 번. 집에 가는 종이다. 아무도 나오지 않았다. 그래도 끝까지 쳤다.'); }); } } });

  // ---- 선로차: 정해진 길(path)을 따라 달린다. 갈림 손잡이(flag)에 따라 끝이 다르다 ----
  const box = (w, e) => { w.unblock(e); e.block = { owner: e, x: e.x - 16, y: e.y - 14, w: 32, h: 14 }; w.addBlock(e.block); };
  D('railcar', {
    init(e, w) { e.art = 'minecart'; e.rad = 16; e.v = 0; if (e.done && w.flag(e.done)) { const q = e.good[e.good.length - 1]; e.x = q[0] * T; e.y = q[1] * T; e.arrived = true; } e.block = { x: e.x - 16, y: e.y - 14, w: 32, h: 14 }; e.home = [e.x / T, e.y / T]; },
    usable: (e, w) => e.v || e.arrived ? null : { label: '선로차 밀기', r: 8, use: () => this_push(e, w) }, hit: (e, w) => this_push(e, w),
    update(e, w, dt) {
      if (!e.v) return; const q = e.way[e.k]; if (!q) return; const tx = q[0] * T, ty = q[1] * T, d = Math.hypot(tx - e.x, ty - e.y); e.v = Math.min(300, e.v + 220 * dt); const st = e.v * dt; w.unblock(e); if (Math.floor(w.time * 9) !== Math.floor((w.time - dt) * 9)) { w.sfx('grind', { vol: .4, pitch: 1.4 }); w.fx('spark', e.x, e.y, { n: 3 }); }
      if (d > st) { e.x += (tx - e.x) / d * st; e.y += (ty - e.y) / d * st; return; } e.x = tx; e.y = ty; if (++e.k < e.way.length) return; e.v = 0; w.kick(7); w.sfx('bonk');
      if (e.right) { e.arrived = true; w.set(e.done); w.sfx('rubble'); w.sfx('secret'); w.fx('rockhit', e.x + 20, e.y, { n: 24 }); for (const c of w.ents) if (c.flag === e.done && c.kind === 'crack_rock') w.remove(c); box(w, e); w.autosave = true; }
      else { w.fx('dust', e.x, e.y, { n: 12 }); w.toast('막다른 선로다. 선로차가 튕겨 되돌아온다.'); e.x = e.home[0] * T; e.y = e.home[1] * T; box(w, e); }
    },
  });
  function this_push(e, w) { if (e.v || e.arrived) return; e.right = w.test(e.if2); e.way = e.right ? e.good : e.bad; e.k = 0; e.v = 40; w.sfx('lever'); }
  D('railswitch', { solid: [-9, -8, 18, 10], init(e, w) { e.rad = 12; e.on = w.flag(e.flag); e.art = e.on ? 'switch_track_on' : 'switch_track'; }, usable: (e, w) => ({ label: '선로 바꾸기', use: () => { e.on = !e.on; w.set(e.flag, e.on); e.art = e.on ? 'switch_track_on' : 'switch_track'; w.sfx('lever'); w.toast(e.on ? '선로가 옆길로 붙었다.' : '선로가 곧은 길로 붙었다.'); if (e.redraw) w.reload(); } }) });

  // ---- 물레방아: 수문을 열고, 바퀴에 낀 나무를 치우면 돈다 ----
  X.mill_lever = function* (w) { w.look(70 * T, 27 * T, 1.05); w.sfx('water_flow'); yield .8; if (w.flag('cut_milljam')) yield* X.mill_go(w); else yield say('물이 바퀴를 민다. 바퀴가 한 뼘 돌다 멎는다. 살 사이에 통나무가 끼었다.'); };
  X.mill_go = function* (w) { if (w.flag('ev_mill')) return; w.set('ev_mill'); w.sfx('gate_open'); w.kick(5); w.reload(); yield .7; yield say('물레방아가 돈다. 벼랑에 감겨 있던 사다리가 톱니를 따라 내려온다.'); yield say('개울 아래쪽 물이 줄었다. 연못가에 디딤돌이 드러났을 것이다.'); w.autosave = true; };
  D('mill_watch', { init(e) { const N = ['ruin_mill', 'ruin_mill_1', 'ruin_mill_2', 'ruin_mill_3']; e.draw = (b, q, w, r) => { const d = RW.PROPS[w.flag('ev_mill') || (w.flag('mill_sluice') && w.flag('cut_milljam')) ? N[Math.floor(w.time * 5) % 4] : N[0]] || RW.PROPS.ruin_mill; r.prop(b, d, Math.round(q.x), Math.round(q.y)); }; }, update(e, w) { if (w.flag('mill_sluice') && w.flag('cut_milljam') && !w.flag('ev_mill') && !w.script) w.run('mill_go'); } });
  // 숨은 구역의 둥지: 치우면 그 밑의 상자가 나온다
  D('nest_watch', { update(e, w) { if (!w.flag(e.flag) && !w.ents.some(q => q.kind === 'clod_nest' && !q.gone)) { w.set(e.flag); w.add({ kind: 'chest', x: e.x, y: e.y, id: e.chest, item: e.item, bits: e.bits }); w.sfx('secret'); w.fx('open', e.x, e.y); w.autosave = true; } } });
  X.nook_ladder = function* (w) { w.set('nook_ladder'); w.sfx('rubble'); w.fx('dust', w.player.x, w.player.y - 40, { n: 16 }); w.reload(); yield .4; yield say('감아 둔 줄사다리를 풀었다. 위는 오두막 마당이다. 이제 돌아가지 않아도 된다.'); w.autosave = true; };

  // ---- 거울 방: 빛은 곧게 가다가 거울에서 꺾인다. E로 거울을 돌린다 ----
  const trace = (w, s) => { const m = w.map, pts = [[s.x, s.y]]; let i = Math.floor(s.x / T), j = Math.floor(s.y / T), d = s.d; for (let n = 0; n < 60; n++) { i += d[0]; j += d[1]; const x = (i + .5) * T, y = (j + .5) * T, c = m.solid[j * m.w + i]; if (i < 0 || j < 0 || i >= m.w || j >= m.h || c === 1 && !m.isFace[j * m.w + i]) { pts.push([x - d[0] * 16, y - d[1] * 16]); return { pts }; } const q = w.ents.find(e => (e.kind === 'mirror' || e.kind === 'light_plate') && Math.floor(e.x / T) === i && Math.floor(e.y / T) === j); if (q) { pts.push([x, y]); if (q.kind === 'light_plate') return { pts, plate: q }; d = q.turn ? [d[1], d[0]] : [-d[1], -d[0]]; } } return { pts }; };
  RW.traceLight = trace;
  D('mirror', { solid: [-10, -9, 20, 11], init(e) { e.art = e.turn ? 'mirror_stand_b' : 'mirror_stand'; e.draw = (b, q, w, r) => { r.shadow(b, q.x, q.y, 12, 4, .3); const P = RW.PROPS.mirror_stand; if (P) r.prop(b, P, Math.round(q.x), Math.round(q.y)); const k = q.turn ? 1 : -1; b.strokeStyle = '#eaf6ff'; b.lineWidth = 4; b.beginPath(); b.moveTo(q.x - 10, q.y - 16 - 10 * k); b.lineTo(q.x + 10, q.y - 16 + 10 * k); b.stroke(); }; }, usable: (e, w) => ({ label: '거울 돌리기', r: 4, use: () => { e.turn = e.turn ? 0 : 1; w.sfx('clunk'); w.fx('spark', e.x, e.y - 18, { n: 4 }); } }) });
  D('light_plate', { solid: [-16, -12, 32, 12], init(e, w) { e.art = 'light_plate'; e.on = w.flag(e.flag); if (e.on) e.art = 'light_plate_on'; }, usable: e => ({ label: '살펴보기', use: w => w.say([{ who: '', text: e.on ? '수정이 빛을 물고 있다. 놓을 생각이 없어 보인다.' : '어두운 수정이다. 빛을 먹으면 문이 움직일 것 같다.' }]) }) });
  D('light_src', { init(e) { e.draw = (b, q, w) => { const r = q.ray; if (!r) return; b.save(); b.globalCompositeOperation = 'lighter'; for (const [lw, c] of [[14, 'rgba(255,232,160,.12)'], [6, 'rgba(255,236,176,.3)'], [2, 'rgba(255,252,230,.9)']]) { b.strokeStyle = c; b.lineWidth = lw; b.beginPath(); r.pts.forEach(([x, y], i) => i ? b.lineTo(x, y - 14) : b.moveTo(x, y - 14)); b.stroke(); } b.restore(); }; }, update(e, w) { e.ray = trace(w, e); const p = e.ray.plate; if (p && !p.on) { p.on = true; p.art = 'light_plate_on'; w.set(p.flag); w.sfx('secret'); w.kick(4); w.toast('어딘가에서 돌문이 끌리는 소리가 난다.'); w.autosave = true; } } });

  // ---- 펌프실: 밸브 셋이 물칸 셋을 뒤집는다. 셋 다 비면 펌프가 돈다 ----
  RW.pumpRooms = f => [1, 1, 1].map((v, i) => (v ^ (i === 0 ? !!f.pump_a : i === 1 ? !!f.pump_a ^ !!f.pump_b : !!f.pump_b ^ !!f.pump_c)) & 1);
  X.pump_turn = function* (w, e) { const f = w.G.flags; if (f.pump_on) { yield say('밸브가 가볍게 돈다. 할 일을 다 한 손잡이다.'); return; } w.set(e.flag, !w.flag(e.flag)); w.sfx('valve'); w.sfx('water_flow'); w.fade = .5; w.reload(); yield .3; w.fade = 0; if (RW.pumpRooms(f).some(Boolean)) return; w.set('pump_on'); w.reload(); w.kick(6); w.sfx('gate_open'); yield .6; yield say('마지막 물이 빠졌다. 바닥에서 둥근 굴뚝이 나온다. 위에서 바람과 말소리가 내려온다.'); yield { say: [{ who: '아론', text: '…우물이다. 마을 우물 밑이야.' }] }; w.autosave = true; };
  X.well_up = function* (w) { w.travel('village', 'well'); };
  X.well_down = function* (w) { if (!w.flag('pump_on')) { yield { say: 'look_well' }; return; } yield { say: [{ who: '', text: '물이 빠졌다. 벽에 박힌 쇠고리가 아래까지 이어진다. 내려갈까?', choices: [{ label: '내려간다' }, { label: '그만둔다' }] }] }; if (!w.lastChoice) w.travel('tunnel_pump', 'well'); };
})(globalThis);
