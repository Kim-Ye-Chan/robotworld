// 1섹션의 퍼즐 물건과 흙덩이 무리. 돌 밀기, 발판, 해머로 깨는 바위, 광차, 굳은 밸브, 발전기, 노래하는 수정, 둥지
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, R = RW.Robots, D = RW.Things.define, T = RW.TILE;
  const center = v => (Math.floor(v / T) + .5) * T;
  const setBlock = (w, e, b) => { w.unblock(e); if (b) { e.block = Object.assign({ owner: e }, b); w.addBlock(e.block); } };
  const isHammer = id => id === 'hammer' || id === 'power_hammer';

  // 미는 돌: 네 방향 한 칸씩. 물이나 틈에 넣으면 메워진다(메운 자리는 flag에 '칸,칸'으로 남는다)
  const rockBox = e => ({ x: e.x - 14, y: e.y - 12, w: 28, h: 24 });
  D('push_rock', {
    init(e, w) { if (e.flag && w.flag(e.flag)) { e.gone = true; return; } e.x = center(e.x); e.y = center(e.y); e.home = { x: e.x, y: e.y }; e.art = e.art || 'boulder'; e.z = -11; e.push = 0; e.block = rockBox(e); },
    update(e, w, dt) {
      if (e.to) { const q = e.to; e.k = Math.min(1, e.k + dt / .24); e.x = U.lerp(q.x0, q.x, e.k); e.y = U.lerp(q.y0, q.y, e.k); if (e.k >= 1) { e.to = null; if (q.sink) this.sink(e, w, q); else w.sfx('clunk', { vol: .5 }); } return; }
      const p = w.player, hit = p.pushed && p.pushed.owner === e && p.z <= 0 && !p.atk; if (!hit) { e.push = 0; return; }
      const dx = e.x - p.x, dy = e.y - p.y, d = Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)]; if (Math.cos(p.aim) * d[0] + Math.sin(p.aim) * d[1] < .8) { e.push = 0; return; }
      e.push += dt; if (e.push < .3) return; e.push = 0; const x = e.x + d[0] * T, y = e.y + d[1] * T, b = w.blocked(x, y, 13, 11, false, e), k = w.kindAt(x, y), sink = k === 3 || k === 2;
      if (b && !(sink && b.tile) || w.ents.some(q => q !== e && q.kind === 'push_rock' && Math.hypot(q.x - x, q.y - y) < 20)) { if (!e.stuckT || w.time - e.stuckT > .8) { e.stuckT = w.time; w.sfx('bonk', { vol: .3 }); } return; }
      e.to = { x0: e.x, y0: e.y, x, y, sink }; e.k = 0; w.sfx('grind', { vol: .7 }); w.fx('dust', e.x - d[0] * 12, e.y + 4, { n: 5 }); setBlock(w, e, { x: x - 14, y: y - 12, w: 28, h: 24 });
    },
    sink(e, w, q) { const i = Math.floor(q.x / T), j = Math.floor(q.y / T), n = j * w.map.w + i, wet = w.map.solid[n] === 2; w.map.ground[n] = e.fill || 'stone_floor'; w.map.over[n] = null; w.map.solid[n] = 0; w.map.dirty = true; w.sfx(wet ? 'water' : 'rubble'); w.fx(wet ? 'splash' : 'dirt', q.x, q.y, { n: 16 }); w.kick(4); if (e.flag) { w.set(e.flag, i + ',' + j); w.sfx('secret'); w.autosave = true; } w.remove(e); },
  });
  RW.Scripts.rock_reset = function* (w) { w.sfx('grind'); for (const e of w.ents) if (e.kind === 'push_rock') { e.to = null; e.x = e.home.x; e.y = e.home.y; e.push = 0; setBlock(w, e, rockBox(e)); w.fx('dust', e.x, e.y, { n: 8 }); } const p = w.player; if (w.blocked(p.x, p.y, p.hw, p.hh, false)) p.y += 28; yield .3; };

  // 발판: 같은 group이 모두 눌리면 flag가 켜진다
  D('plate', { init(e, w) { e.x = center(e.x); e.y = center(e.y); e.art = 'floor_plate'; e.on = w.flag(e.flag); }, update(e, w) {
    if (w.flag(e.flag)) { e.on = true; return; } const p = w.player, on = (p.z <= 0 && U.dist(p, e) < 13) || w.ents.some(q => q.kind === 'push_rock' && Math.hypot(q.x - e.x, q.y - e.y) < 8); if (on !== e.on) { e.on = on; w.sfx('clunk', { pitch: on ? 1 : .7 }); }
    if (on && w.ents.filter(q => q.kind === 'plate' && q.flag === e.flag).every(q => q.on)) { w.set(e.flag); w.sfx('secret'); w.autosave = true; }
  } });

  // 갈라진 바위와 낙석: 해머로 네 번. 광차가 들이받아도 부서진다
  D('crack_rock', {
    init(e, w) { if (w.flag(e.flag)) { e.gone = true; return; } e.hp = 4; e.gw = e.gw || 40; e.gh = e.gh || 28; e.rad = Math.max(e.gw, e.gh) / 2; e.art = e.art || 'rock_l'; e.z = -e.gh / 2; e.block = { x: e.x - e.gw / 2, y: e.y - e.gh / 2, w: e.gw, h: e.gh }; },
    usable: (e, w) => ({ label: '살펴보기', r: Math.max(e.gw, e.gh) / 2, use: () => w.say(isHammer(w.G.weapon) ? 'crack_can' : e.scene || 'crack_need') }),
    hit(e, w, h) { if (!isHammer(h.weapon)) { w.sfx('clang'); w.fx('spark', w.player.x, w.player.y - 16, { n: 5 }); if (!e.told) { e.told = true; w.toast('스패너로는 어림없다. 더 무거운 것이 있어야겠다.'); } return; } e.hp--; e.flash = .14; w.sfx('rubble', { pitch: 1.3 - e.hp * .1 }); w.fx('rockhit', e.x + (w.player.x - e.x) * .6, e.y, { n: 12 }); w.kick(5); w.stop(.07); if (e.hp <= 0) smash(e, w); },
  });
  const smash = (e, w) => { w.set(e.flag); w.sfx('rubble'); w.sfx('secret'); w.kick(11); for (const d of [-.3, 0, .3]) w.fx('rockhit', e.x + d * e.gw, e.y + d * e.gh, { n: 18 }); w.remove(e); w.autosave = true; };

  // 광차: 밀면 선로를 따라 달리며 흙덩이를 치고 낙석을 뚫는다. to = 멈출 칸
  D('cart', {
    init(e) { e.art = 'minecart'; e.x0 = e.x; e.rad = 16; e.tox = (e.to + .5) * T; e.v = 0; e.block = { x: e.x - 16, y: e.y - 14, w: 32, h: 14 }; },
    usable: (e, w) => e.v || e.arrived ? null : { label: '광차 밀기', r: 8, use: () => pushCart(e, w) }, hit: (e, w) => pushCart(e, w),
    update(e, w, dt) {
      if (!e.v) return; const s = Math.sign(e.tox - e.x); e.v = Math.min(330, e.v + 260 * dt); e.x += s * e.v * dt; setBlock(w, e, { x: e.x - 16, y: e.y - 14, w: 32, h: 14 }); if (Math.floor(e.x / 24) !== Math.floor((e.x - s * e.v * dt) / 24)) { w.sfx('grind', { vol: .4, pitch: 1.4 }); w.fx('spark', e.x, e.y, { n: 3 }); }
      for (const q of w.robots()) if (!q.repaired && !q.broken && U.dist(q, e) < 30 && e.last !== q) { e.last = q; w.strike(q, 6, s > 0 ? 0 : Math.PI, { stone: true }); }
      const c = w.ents.find(q => q.kind === 'crack_rock' && Math.abs(q.y - e.y) < q.gh / 2 + 8 && Math.abs(q.x - e.x) < q.gw / 2 + 18); if (c) smash(c, w);
      if ((e.tox - e.x) * s <= 0) { e.x = e.tox; e.v = 0; e.arrived = true; w.sfx('bonk'); w.kick(5); setBlock(w, e, { x: e.x - 16, y: e.y - 14, w: 32, h: 14 }); }
    },
  });
  function pushCart(e, w) { if (e.v || e.arrived) return; e.v = 40; w.sfx('lever'); w.sfx('rev', { vol: .5 }); }

  // 뿌리로 굳은 밸브: 손으로는 안 돈다. 프랫의 뿌리가 지나가며 치거나, 삽으로 뿌리를 끊는다
  D('root_valve', {
    solid: [-9, -8, 18, 10], init(e) { e.rad = 12; e.on = false; e.art = 'valve'; },
    usable: (e, w) => e.on ? null : { label: '밸브 돌리기', use: () => { w.sfx('creak'); w.say('valve_stuck'); } },
    hit(e, w, h) { if (e.on) return; if (h.weapon === 'shovel' || h.weapon === 'electric_spear') this.open(e, w); else { w.sfx('clang'); w.fx('leaves', e.x, e.y - 8, { n: 4 }); } },
    open(e, w) { e.on = true; e.art = 'valve_on'; w.fx('leaves', e.x, e.y - 8, { n: 16 }); w.sfx('valve'); w.kick(4); w.set('valve_by_root'); w.run('prat_valve', e); },
    update(e, w) { if (!e.on && w.hazards.some(h => h.kind === 'root' && h.shape === 'line' && h.warn <= 0 && U.segDist(e.x, e.y, h.x, h.y, h.x2, h.y2) < h.w / 2 + 15)) this.open(e, w); },
  });

  // 발전기: 식기 전에 이어서 친다
  D('dynamo', { solid: [-46, -18, 92, 18], init(e, w) { e.art = 'machine'; e.rad = 46; e.rev = 0; e.on = w.flag('mine_power'); }, usable: (e, w) => ({ label: '살펴보기', r: 30, use: () => w.say(e.on ? 'look_dynamo_on' : 'look_dynamo') }),
    hit(e, w) { if (e.on) return; e.rev++; e.flash = .08; w.sfx('charge', { pitch: .6 + e.rev * .14, vol: .7 }); w.fx('spark', e.x, e.y - 30, { n: 4 + e.rev * 2 }); w.kick(1 + e.rev); if (e.rev >= 5) { e.on = true; w.set('mine_power'); w.sfx('electric'); w.sfx('secret'); w.kick(9); w.toast('등이 하나씩 들어온다.'); w.autosave = true; } },
    update(e, w, dt) { if (!e.on) e.rev = Math.max(0, e.rev - .75 * dt); } });
  // 이마의 등과 어시드의 눈빛은 어두운 방에서 더 멀리 비춘다
  RW.headLamp = w => { const m = w.map; if (w.flag('mine_power') && m.id === 'tunnel_mine') m.dark = .32; let l = w.temp.lamp; const far = /helmet|steel_hat/.test(w.G.armor || '') ? 230 : w.acid ? 190 : 0; if (!far && !l) return; if (!l) l = w.temp.lamp = { color: '#ffe9b8' }; if (!m.lights.includes(l)) m.lights.push(l); l.x = w.player.x + Math.cos(w.player.aim) * 40; l.y = w.player.y - 16 + Math.sin(w.player.aim) * 40; l.r = far || 1; };

  // 노래하는 수정: 라디오 노래의 첫머리(솔 레 도 미)와 그다음 마디
  RW.s1Song = [[0, 1, 2, 3], [0, 1, 3, 0, 3, 1]]; const NOTE = [.75, 1.12, 1, 1.26];
  const glow = (e, w) => { e.lit = w.time; w.sfx('acid_beep', { pitch: NOTE[e.n] }); w.fx('spark', e.x, e.y - 26, { n: 5 }); w.fx('note', e.x, e.y - 40); if (e.light) e.light.r = 150; };
  const song = w => w.temp.song || (w.temp.song = { at: 0, round: 0 });
  const chimeHit = (e, w) => { glow(e, w); if (w.flag('vein_song')) return; const s = song(w), seq = RW.s1Song[s.round]; if (seq[s.at] !== e.n) { s.at = 0; w.sfx('clunk', { vol: .5 }); w.toast('소리가 흩어진다. 처음부터.'); return; } if (++s.at < seq.length) return; s.at = 0; s.round++; if (s.round < RW.s1Song.length) { w.sfx('secret'); w.toast('광맥이 한 마디를 더 들려준다.'); w.run('vein_listen'); } else { w.set('vein_song'); w.sfx('secret'); w.autosave = true; w.run('vein_open'); } };
  D('chime', { solid: [-20, -12, 40, 12], init(e, w) { e.art = 'crystal'; e.rad = 20; e.light = { x: e.x, y: e.y - 20, r: 80, color: ['#8fd8ff', '#ffb0d8', '#b8ffb0', '#ffe08a'][e.n] }; w.map.lights.push(e.light); }, usable: (e, w) => ({ label: '두드리기', r: 8, use: () => chimeHit(e, w) }), hit: chimeHit, update(e, w, dt) { e.light.r = U.approach(e.light.r, 80, 160 * dt); } });
  RW.Scripts.vein_listen = function* (w) { const s = song(w); if (w.flag('vein_song')) { yield { say: 'vein_quiet' }; return; } if (!w.flag('ev_vein')) { w.set('ev_vein'); yield { say: 'vein_song' }; } yield .4; s.at = 0; for (const n of RW.s1Song[s.round]) { glow(w.ents.find(e => e.kind === 'chime' && e.n === n), w); yield .5; } };
  RW.Scripts.vein_open = function* (w) { const c = w.find('gate', 'vein'); yield .3; if (c) w.look(c.x, c.y, 1.3); yield { say: 'vein_open' }; };

  // ---- 흙덩이 무리 ----
  RW.ROBOTS.clod_big = { name: '큰 흙덩이', region: 'eco', role: 'enemy', hp: 9, atk: 5, def: 0, speed: 40, repairTime: 0, bits: 6, drops: [], lore: '흙덩이 둘이 서로를 가지려다 한 덩이가 되었다. 치면 도로 둘이다.' };
  RW.SPRITES.clod_big = RW.SPRITES.clod_big || RW.SPRITES.clod;
  const fat = (sx, sy) => (b, e, w, r) => { r.shadow(b, e.x, e.y - 1, Math.round(15 * sx), Math.round(5 * sx), .3); r.sprite(b, 'clod', 0, e.act === 'warn' ? Math.floor(w.time * 16) % 2 : Math.floor((e.stride || 0) / 9 + (e.moving ? 0 : w.time * 2)) % 4, e.x, e.y - (e.z || 0), { sx, sy, flash: e.flash > 0 ? .8 : e.act === 'warn' ? .3 : 0, color: e.flash > 0 ? '#fff' : '#ffb050' }); };
  // 큰 흙덩이: 높이 뛰어 내려앉으며 땅을 울린다. 울림은 뛰어서 넘는다. 부서지면 둘로 갈라진다
  R.define('clod_big', {
    shape: { rad: 19, hw: 15, hh: 10, mass: 2.4 }, soil: true, init(e) { e.state = 'sleep'; e.draw = fat(1.7, 1.55); },
    update(e, w, dt) {
      const p = w.player, m = e.mem; if (e.state === 'idle') R.to(e, e.aggro ? 'rest' : 'sleep'); if (e.state === 'sleep') { if (e.aggro || w.sees(e, 150)) { e.aggro = true; R.to(e, 'rest'); w.sfx('clod_hop', { pitch: .6 }); } return; } if (U.dist(e, p) > 340 && !e.ring) { e.aggro = false; R.to(e, 'sleep'); return; }
      if (e.state === 'rest') { e.z = 0; e.face = U.ang(e, p); e.act = e.t > .7 ? 'warn' : null; if (e.t > 1.25) { R.to(e, 'leap'); m.vz = 230; e.act = null; const d = Math.min(U.dist(e, p), 130); m.sp = d / .82; w.sfx('jump', { pitch: .6 }); } }
      else if (e.state === 'leap') { e.z = Math.max(0, e.z + m.vz * dt); m.vz -= 560 * dt; R.go(e, w, e.face, m.sp, dt); if (e.z <= 0 && e.t > .2) { R.to(e, 'rest'); w.sfx('slam'); w.kick(6); w.fx('dirt', e.x, e.y, { n: 16 }); w.hazard({ shape: 'ring', x: e.x, y: e.y, r: 20, w: 10, warn: .02, active: .55, dmg: 0, shove: true, src: e, jumpable: true, silent: true, tick: (h, k) => { h.r += 140 * k; } }); } }
    },
    onHit(e) { return e.z > 24 ? { ignore: true } : null; },
    onBroken(e, w) { for (const s of [-1, 1]) { const c = w.spawn('clod', e.x + s * 14, e.y, { many: true, n: 'split' + s, ring: e.ring }); c.aggro = true; c.state = 'rest'; c.kx = s * 170; c.t = -.3; } },
  });
  // 둥지: 가까이 가면 흙덩이를 하나씩 뱉는다. 한 번에 셋까지
  D('clod_nest', { init(e) { e.hp = 6; e.rad = 20; e.next = 1; e.block = { x: e.x - 18, y: e.y - 12, w: 36, h: 14 }; e.draw = (b, q, w, r) => { r.shadow(b, q.x, q.y, 26, 8, .35); r.sprite(b, 'clod', 0, 0, q.x, q.y + 2, { sx: .97 + .03 * Math.sin(w.time * 5), sy: .96 + .04 * Math.sin(w.time * 5 + 1), flash: q.flash > 0 ? .8 : 0 }); }; },
    update(e, w, dt) { if (!w.near(e, 230)) return; e.next -= dt; if (e.next > 0) return; e.next = 3.4; if (w.ents.filter(q => q.nest === e && !q.gone).length >= 3) return; const a = U.ang(e, w.player), c = w.spawn('clod', e.x + Math.cos(a) * 26, e.y + Math.sin(a) * 22, { many: true, n: 'nest', nest: e }); if (w.blocked(c.x, c.y, 9, 7, true, c)) { c.x = e.x; c.y = e.y + 18; } c.aggro = true; c.state = 'rest'; c.kx = Math.cos(a) * 120; c.ky = Math.sin(a) * 120; w.sfx('clod_hop', { pitch: .8 }); w.fx('dirt', e.x, e.y - 8, { n: 10 }); },
    hit(e, w, h) { e.hp -= Math.max(1, h.dmg); e.flash = .1; w.sfx('hit_soft'); w.fx('dirt', e.x, e.y - 10, { n: 9 }); w.stop(.05); if (e.hp <= 0) { w.sfx('clod_break'); w.fx('dirt', e.x, e.y - 8, { n: 34 }); w.kick(6); w.drop('bit', e.x, e.y, 6); w.remove(e); } } });
  // 버섯 고리: 세 차례 몰려나온다. 고리를 벗어나 멀리 가면 가라앉는다
  D('ring_ctl', { init(e) { e.wave = 0; }, update(e, w) {
    const mine = w.robots().filter(q => q.ring && !q.gone); if (U.dist(e, w.player) > 420) { for (const q of mine) w.remove(q); e.gone = true; return; } if (mine.length) return;
    const W = [['clod', 'clod', 'clod'], ['clod', 'clod', 'clod', 'clod'], ['clod_big', 'clod']][e.wave++]; if (!W) { e.gone = true; w.set('ring_clear'); w.sfx('secret'); w.fx('open', e.x, e.y); w.add({ kind: 'chest', id: 'ring', x: e.x, y: e.y - 10, bits: 24, item: 'bio_choco' }); w.toast('고리 한가운데가 솟았다.'); return; }
    W.forEach((id, i) => { const a = i / W.length * 6.283 + e.wave, c = w.spawn(id, e.x + Math.cos(a) * 88, e.y + Math.sin(a) * 58, { many: true, n: 'ring', ring: true, roll: id === 'clod' && i % 2 === 1 }); if (w.blocked(c.x, c.y, 12, 8, true, c)) { c.x = e.x; c.y = e.y; } c.aggro = true; c.state = 'rest'; w.fx('dirt', c.x, c.y, { n: 12 }); }); w.sfx('erupt'); w.kick(4);
  } });
  RW.Scripts.ring_fight = function* (w) { if (w.flag('ring_clear') || w.ents.some(e => e.kind === 'ring_ctl')) return; if (!w.flag('ev_ring')) { w.set('ev_ring'); yield { say: 'ring_start' }; } w.add({ kind: 'ring_ctl', x: 47.4 * T, y: 70 * T }); };
})(globalThis);
