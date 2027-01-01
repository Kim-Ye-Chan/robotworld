// 4섹션 하늘의 물건: 바람 띠, 바람개비와 문, 빨래, 앉을 줄, 상승 기류, 렌즈, 드론, 미는 상자, 구름 그리기
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, S = RW.S4 = RW.S4 || {}, D = RW.Things.define, ST = RW.State;
  const solidIn = (w, e, gw, gh) => { if (!e.block) { e.block = { x: e.x - gw / 2, y: e.y - gh, w: gw, h: gh, owner: e }; w.addBlock(e.block); } };
  // 새 게임에도 남는 기록(배열)
  S.record = (w, k, id) => { const a = w.G.record[k] = Array.isArray(w.G.record[k]) ? w.G.record[k] : []; if (!a.includes(id)) a.push(id); };

  // ---- 바람 ---- 낮추면(K) 4분의 1, 떠 있으면 거의 두 배로 밀린다
  S.push = (w, vx, vy, dt) => { const p = w.player; if (p.fall || w.temp.carried) return; const k = p.z > 0 ? 1.9 : p.guard ? .25 : 1; w.move(p, vx * k * dt, vy * k * dt, { pits: false }); };
  const streaks = (b, w, x, y, wd, h, vx, vy, n = 14) => { const t = w.time, a = Math.hypot(vx, vy) || 1, L = 20; b.strokeStyle = 'rgba(255,255,255,.6)'; b.lineWidth = 1.5; b.beginPath(); for (let i = 0; i < n; i++) { const s = i * 137.5 % 97 / 97, q = i * 61.8 % 89 / 89, m = (t * a * 1.6 / 260 + q) % 1, px = vx ? x + (vx > 0 ? m : 1 - m) * wd : x + s * wd, py = vy ? y + (vy > 0 ? m : 1 - m) * h : y + s * h; b.moveTo(px, py); b.lineTo(U.clamp(px - vx / a * L, x, x + wd), U.clamp(py - vy / a * L, y, y + h)); } b.stroke(); };
  S.streaks = streaks;
  D('s4_wind', { update(e, w, dt) { const p = w.player; if (e.off || !w.test(e.if2)) return; if (p.x > e.zx && p.x < e.zx + e.zw && p.y > e.zy && p.y < e.zy + e.zh) { S.push(w, e.vx, e.vy, dt); if (Math.floor(e.t) % 2 === 0 && !e.snd) { e.snd = true; w.sfx('wind', { vol: .4 }); } else if (Math.floor(e.t) % 2) e.snd = false; } }, init(e) { e.floorDraw = (b, q, w) => { b.fillStyle = 'rgba(255,255,255,.1)'; b.fillRect(e.zx, e.zy, e.zw, e.zh); streaks(b, w, e.zx, e.zy, e.zw, e.zh, e.vx, e.vy); }; } });

  // ---- 바람개비 셋과 문(4-A) ----
  const MILL = ['mill_air', 'mill_air_1', 'mill_air_2', 'mill_air_3'], OLD = ['windmill', 'windmill_1', 'windmill_2', 'windmill_3'];
  const always = (e, w) => e.id === 'north' || (e.id === 'east' && w.flag('s4_laundry')) || (e.id === 'south' && w.flag('repaired_chaiplan'));
  D('s4_mill', {
    solid: [-24, -18, 48, 18], init(e) { e.rad = 22; e.spin = 0; },
    update(e, w, dt) { e.spin = Math.max(0, e.spin - dt); e.on = always(e, w) || e.spin > 0; e.k = U.approach(e.k || 0, e.on ? 1 : 0, dt * 2); e.ph = (e.ph || 0) + e.k * dt * 9; const i = Math.floor(e.ph) % 4; e.art = RW.PROPS[MILL[i]] && !RW.PROPS[MILL[i]].alias ? MILL[i] : OLD[i]; if (e.id === 'south' && e.spin > 0 && Math.floor(e.spin * 2) !== Math.floor((e.spin + dt) * 2)) w.sfx('repair_tick', { pitch: 1.6 - e.spin * .05 }); },
    usable: (e, w) => e.id !== 'south' || always(e, w) ? null : { label: ST.count(w.G, 'pump') ? '흡수장치로 바람 뿜기' : '손으로 돌리기', r: 14, use: () => S.spin(w, e) },
    hit(e, w) { if (e.id === 'south') S.spin(w, e); else { w.sfx('clang'); w.fx('spark', e.x, e.y - 20, { n: 4 }); } },
  });
  S.spin = (w, e) => { e.spin = 18; /* 문까지 걸어서 14초 */ w.sfx('wind'); w.fx('dust', e.x, e.y - 30, { n: 8 }); if (!w.flag('s4_wind_gate')) w.toast('바람개비가 18초쯤 돈다. 멈추기 전에 문까지!'); };
  D('s4_windgate', {
    init(e, w) { e.gone = w.flag('s4_wind_gate'); e.gap = 0; },
    update(e, w, dt) {
      const m = w.ents.filter(q => q.kind === 's4_mill'), n = m.filter(q => q.on).length, on = n === 3; if (e.n !== undefined && n > e.n) w.sfx('lever'); e.n = n;
      if (on && e.block) { w.unblock(e); w.sfx('gate_open'); w.kick(3); } else if (!on && !e.block && Math.abs(w.player.x - e.x) > 26) { solidIn(w, e, 12, 128); w.sfx('gate_open', { pitch: .7 }); } e.k = U.approach(e.k || 0, on ? 1 : 0, dt * 3);
      if (on && Math.hypot(w.player.x - e.x, w.player.y - e.y + 60) < 90) { w.set('s4_wind_gate'); w.fx('open', e.x, e.y - 60); w.sfx('secret'); w.toast('문이 바람을 기억했다. 이제 닫히지 않는다.'); w.unblock(e); e.gone = true; w.autosave = true; }
    },
    usable: () => ({ label: '문 살펴보기', r: 30, use: w => w.run('s4_wheels_look') }),
  });
  const wg = RW.Things.get('s4_windgate'), ig = wg.init; wg.init = (e, w) => { ig(e, w); if (!e.gone) e.block = { x: e.x - 6, y: e.y - 128, w: 12, h: 128 }; };
  // 빨래: 갈고리가 있으면 멀리서 당기고, 없으면 집게를 하나씩 푼다
  D('s4_laundry', { init(e) { e.rad = 26; e.pins = 3; }, usable: (e, w) => { const h = ST.count(w.G, 'hook') > 0; return { label: h ? '갈고리로 줄 당기기' : `집게 풀기 (${e.pins})`, r: h ? 90 : 12, use: () => S.pull(w, e, h ? 3 : 1) }; }, hit(e, w) { S.pull(w, e, 1); } });
  S.pull = (w, e, n) => { e.pins -= n; w.sfx('clunk'); w.fx('leaves', e.x, e.y - 14, { n: 6 }); if (e.pins > 0) return; w.set('s4_laundry'); w.sfx('wind'); w.fx('web', e.x, e.y - 20); w.toast('빨래가 걷혔다. 바람개비가 돌기 시작한다.'); w.remove(e); w.autosave = true; };
  D('s4_distant_house', { init(e) {
    e.floorDraw = (b, q) => {
      const x = Math.round(q.x), y = Math.round(q.y);
      const paint = (c, dx, dy, w, h) => { b.fillStyle = c; b.fillRect(x + dx, y + dy, w, h); };
      paint('#9abccd', -24, -2, 47, 5); paint('#789ea9', -16, 3, 33, 3);
      paint('#adc9cc', -20, -3, 38, 2); paint('#b39591', -16, -12, 19, 11);
      paint('#796c81', -18, -15, 23, 4); paint('#8d788a', -13, -18, 15, 3);
      paint('#eed0a1', -12, -9, 4, 4); paint('#e0bc9c', -5, -8, 4, 3);
      paint('#6e7788', 7, -13, 1, 11); paint('#6e7788', 22, -13, 1, 11);
      paint('#817e94', 7, -12, 15, 1); paint('#ddd3b7', 10, -12, 4, 3);
      paint('#b97879', 16, -12, 4, 4);
    };
  } });
  D('s4_perch', { init(e) { e.r2 = 0; } }); // 패론이 앉을 수 있는 줄
  D('s4_block', { update(e, w) { const on = !!w.temp.duel; if (on && !e.block) solidIn(w, e, e.gw, e.gh); else if (!on && e.block) w.unblock(e); }, init(e) { e.floorDraw = (b, q, w) => { if (e.block) { b.fillStyle = 'rgba(255,255,255,.25)'; b.fillRect(e.x - e.gw / 2, e.y - e.gh, e.gw, e.gh); streaks(b, w, e.x - e.gw / 2, e.y - e.gh, e.gw, e.gh, 200, 0, 8); } }; } });
  D('s4_break', { solid: [-10, -14, 20, 14], init(e) { e.rad = 12; } });

  // ---- 상승 기류 ---- 네 박 켜지고 두 박 꺼진다. 둘씩 엇갈린다
  const BEAT = .6;
  S.draftOn = (e, w) => e.always || (w.time / BEAT + e.ph * 3) % 6 < 4;
  D('s4_updraft', { init(e) { e.floorDraw = (b, q, w) => { const on = S.draftOn(e, w); b.globalAlpha = on ? .55 : .16; b.fillStyle = '#e8f8ff'; b.beginPath(); b.ellipse(e.x, e.y, 44, 34, 0, 0, 7); b.fill(); b.globalAlpha = 1; if (on) streaks(b, w, e.x - 34, e.y - 70, 68, 84, 0, -190, 10); }; } });
  D('s4_smoke', { solid: [-20, -12, 40, 12], update(e, w) { if (w.frame % 5 === 0) w.fx('dust', e.x + (w.rng() - .5) * 26, e.y - 20 - w.rng() * 50, { n: 3 }); }, init(e) { e.floorDraw = (b, q, w) => { for (let i = 0; i < 6; i++) { const k = (w.time * .35 + i / 6) % 1; b.globalAlpha = .34 * (1 - k); b.fillStyle = '#6d6675'; b.beginPath(); b.arc(e.x + Math.sin(i * 2.1 + w.time) * 9, e.y - 24 - k * 80, 14 + k * 22, 0, 7); b.fill(); } b.globalAlpha = 1; }; } });

  // ---- 렌즈(0.7) ---- K를 누르고 있으면 지나간다. 들키면 소동
  D('s4_lens', { solid: [-7, -7, 14, 7],
    init(e) { e.a0 = e.ang; e.cone = { r: e.r || 130, arc: .8, ang: e.ang, on: true }; e.r = 0; if (RW.View && !RW.View.cones) e.floorDraw = b => { const c = e.cone; if (!c.on) return; b.fillStyle = 'rgba(255,226,110,.22)'; b.beginPath(); b.moveTo(e.x, e.y); b.arc(e.x, e.y, c.r, c.ang - c.arc / 2, c.ang + c.arc / 2); b.fill(); }; },
    update(e, w, dt) { const c = e.cone, p = w.player, T = w.temp; c.ang = e.a0 + Math.sin(e.t * .8) * (e.swing || 0); c.on = !(T.s4Alarm > 0) && !w.flag('painted'); e.see = c.on && !p.guard && U.dist(e, p) < c.r && Math.abs(U.adiff(c.ang, U.ang(e, p))) < c.arc / 2 && w.los(e, p) ? (e.see || 0) + dt : 0; if (e.see > .45) { e.see = 0; S.caught(w); } } });
  S.caught = w => { const T = w.temp; T.s4Alarm = 20; T.s4Caught = (T.s4Caught || 0) + 1; w.sfx('alarm'); w.toast('들켰다. 모두 목 뒤를 가리고 물러선다. (K로 얼굴을 가린다)'); for (const e of w.ents) if (e.kind === 'npc') w.bubble(e, '…인간?', 2); if (T.s4Caught >= 3) { T.s4Caught = 0; const s = w.map.spawns[w.player.y < 23 * 32 ? 'elevator' : 'dock']; w.run(function* () { yield { say: [{ who: '', text: '큰 손들이 등을 살살 밀었다. 화난 게 아니라 무서운 손이었다. 처음 자리로 돌아왔다.' }] }; Object.assign(w.player, { x: s.x, y: s.y }); if (w.acid) { w.acid.x = s.x - 20; w.acid.y = s.y; w.acid.trail = []; } }); } };
  S.shut = w => w.temp.s4Alarm > 0;

  // ---- 조종기와 빈 드론 ---- L로 옮겨 타고, 다시 L로 돌아온다. 최대 8초
  D('s4_drone', { init(e) { e.home = { x: e.x, y: e.y }; e.z = 10; e.hw = 8; e.hh = 6; }, update(e, w, dt) { const T = w.temp; if (T.pilot !== e) { e.z = 8 + Math.sin(e.t * 2) * 2; const d = U.dist(e, e.home); if (d > 2) { const k = Math.min(1, 160 * dt / d); e.x += (e.home.x - e.x) * k; e.y += (e.home.y - e.y) * k; } return; } const h = w.input.held, dx = (h.right ? 1 : 0) - (h.left ? 1 : 0), dy = (h.down ? 1 : 0) - (h.up ? 1 : 0), l = Math.hypot(dx, dy) || 1; e.z = 22; e.x = U.clamp(e.x + dx / l * 130 * dt, 20, w.map.w * 32 - 20); e.y = U.clamp(e.y + dy / l * 130 * dt, 20, w.map.h * 32 - 20); w.camTo = { x: e.x, y: e.y - 10, zoom: 1 }; T.pilotT -= dt; T.hint = `드론 ${Math.max(0, Math.ceil(T.pilotT))}초 · L로 돌아오기`; for (const q of w.ents) if (q.kind === 's4_switch' && !q.on && U.dist(q, e) < 26) S.press(w, q); if (T.pilotT <= 0 || w.player.hurtT > 0) S.unpilot(w); } });
  S.unpilot = w => { w.temp.pilot = null; w.temp.pilotResumeAt = w.time + 1; w.toast('아론에게 돌아왔다.'); w.camTo = null; w.temp.speed = w.temp.speed0; w.temp.hint = null; w.sfx('power_down', { vol: .4 }); };
  D('s4_switch', { init(e, w) { e.flag = e.flag || 's4_cover'; e.on = w.flag(e.flag); if (e.on) e.art = 'drone_switch_on'; } });
  S.press = (w, q) => { q.on = true; q.art = 'drone_switch_on'; w.set(q.flag); w.sfx('lever'); w.fx('open', q.x, q.y - 10); for (const e of w.ents) if (e.kind === 'barrier' && e.goneIf && w.test(e.goneIf)) { w.remove(e); w.fx('dust', e.x, e.y, { n: 12 }); w.sfx('gate_open'); } w.toast('덮개가 열리는 소리가 났다.'); w.autosave = true; };
  RW.Tools.define('controller', { use(w, p) { p.toolCd = .4; const T = w.temp; if (T.pilot) { S.unpilot(w); return; } if (w.time < (T.pilotResumeAt || 0)) return; let best = null; for (const e of w.ents) if (e.kind === 's4_drone' && U.dist(e, p) < 200 && (!best || U.dist(e, p) < U.dist(best, p))) best = e; if (best) { T.pilot = best; T.pilotT = 8; T.speed0 = T.speed; T.speed = .0001; w.sfx('acid_beep'); return; } // 빈 드론이 없으면 나는 로봇에게 '내려와'
    const f = w.robots().find(e => e.z > 20 && !e.repaired && !e.broken && e.landable && U.dist(e, p) < 200); if (f && !(w.temp.landCd > w.time)) { w.temp.landCd = w.time + 6; f.landT = 1.5; w.sfx('acid_beep'); w.bubble(f, '내려…갑니다', 1.2); } else w.toast('부를 드론이 없다.'); } });

  // ---- 짐 나르기 ---- 밀면 천천히 밀린다
  D('s4_box', { init(e) { e.hw = 13; e.hh = 9; e.rad = 14; e.block = { x: e.x - 13, y: e.y - 18, w: 26, h: 18 }; }, update(e, w, dt) { const p = w.player, b = p.pushed; if (e.done || !p.moving || !b || b.owner !== e) return; const v = U.dirVec(p.dir), old = { x: e.x, y: e.y }, q = { x: e.x, y: e.y - 9, hw: 12, hh: 8 }; w.unblock(e); const b0 = p.x; void b0; const h = w.blocked(q.x + v[0] * 56 * dt, q.y + v[1] * 56 * dt, 12, 8, true); if (!h) { e.x += v[0] * 56 * dt; e.y += v[1] * 56 * dt; if (w.frame % 14 === 0) w.sfx('step_wood', { pitch: .6 }); } void old; e.block = { x: e.x - 13, y: e.y - 18, w: 26, h: 18, owner: e }; w.addBlock(e.block); if ([-12, 12].every(dx => [-16, -2].every(dy => w.tileAt(e.x + dx, e.y + dy) === 'load_floor'))) { e.done = true; w.sfx('pickup'); w.fx('dust', e.x, e.y, { n: 6 }); w.temp.boxes = (w.temp.boxes || 0) + 1; w.toast(`짐 ${w.temp.boxes}/6`); if (w.temp.boxes >= 6) w.run('s4_cargo_done'); } } });
  D('nest_detail', { init(e) {
    e.draw = (b, q, w) => {
      const x = Math.round(q.x), y = Math.round(q.y);
      if (q.detail === 'bed') {
        b.fillStyle = '#574753'; b.fillRect(x - 27, y - 26, 54, 24);
        b.fillStyle = '#c7b095'; b.fillRect(x - 25, y - 26, 50, 17);
        b.fillStyle = '#a1adab'; b.fillRect(x - 23, y - 20, 37, 15);
        b.fillStyle = '#eee0bd'; b.fillRect(x + 13, y - 23, 10, 7);
        for (const side of [-1, 1]) for (const top of [-25, -7]) {
          b.fillStyle = '#664f48'; b.fillRect(x + side * 28 - 2, y + top, 5, 2);
          b.fillStyle = '#dfbf7f'; b.fillRect(x + side * 24 - 2, y + top - 2, 6, 1);
        }
      } else if (q.detail === 'ledger') {
        b.fillStyle = '#c9994e'; b.fillRect(x - 12, y - 38, 6, 6);
        b.fillStyle = '#ede0bb'; b.fillRect(x + 1, y - 38, 13, 7);
        b.fillStyle = '#ac8c66'; b.fillRect(x + 6, y - 38, 1, 7);
        if (w.flag('ev_nest_asked')) b.fillRect(x + 8, y - 36, 5, 1);
      } else if (q.detail === 'mail') {
        b.fillStyle = '#464253'; b.fillRect(x - 2, y - 21, 4, 20);
        b.fillStyle = '#64586a'; b.fillRect(x - 12, y - 35, 24, 17);
        b.fillStyle = '#ae9690'; b.fillRect(x - 11, y - 36, 22, 4);
        b.fillStyle = '#312d3d'; b.fillRect(x - 7, y - 26, 14, 2);
        b.fillStyle = '#d3b4a1'; b.fillRect(x - 8, y - 24, 16, 1);
      } else if (q.detail === 'gauge') {
        b.fillStyle = '#343244'; b.fillRect(x - 13, y - 32, 26, 27); b.fillRect(x - 4, y - 6, 8, 6);
        b.fillStyle = '#9bb1b0'; b.beginPath(); b.arc(x, y - 20, 10, 0, 7); b.fill();
        b.fillStyle = '#4d484f'; b.font = '7px sans-serif'; b.fillText('0', x - 2, y - 22);
        b.fillStyle = '#c17562'; b.fillRect(x - 1, y - 21, 2, 8);
        b.fillStyle = '#cfaa69'; for (let i = 0; i < 4; i++) b.fillRect(x - 12 + i, y - 16 + i * 2, 20, 1);
      } else {
        b.fillStyle = '#68536a'; b.fillRect(x - 34, y - 24, 68, 4); b.fillRect(x - 34, y - 14, 68, 3);
        b.fillStyle = '#b1968f'; b.fillRect(x - 34, y - 25, 68, 1);
        for (const dx of [-31, 0, 31]) b.fillRect(x + dx, y - 24, 2, 24);
      }
    };
  } });
  D('s4_load_zone', { init(e) {
    e.floorDraw = (b, q) => {
      const x = Math.round(q.x - 5.5 * 32), y = Math.round(q.y - 32);
      b.fillStyle = 'rgba(202,157,56,.3)'; b.fillRect(x, y, 352, 64);
      b.fillStyle = '#d6ab4f'; b.fillRect(x, y, 352, 3); b.fillRect(x, y + 61, 352, 3);
      b.fillRect(x, y, 3, 64); b.fillRect(x + 349, y, 3, 64);
      for (let i = 1; i < 11; i++) b.fillRect(x + i * 32, y + 30, 14, 2);
    };
  } });
  D('s4_bus', { solid: [-80, -26, 160, 26], usable: (e, w) => ({ label: '스카이버스 타기', r: 60, use: () => w.run('s4_board', e) }) });
  D('s4_letter', { usable: (e, w) => ({ label: '글자 조각 줍기', use: () => { w.set('s4_letter_' + e.id); w.sfx('pickup'); w.remove(e); w.toast('간판 글자 조각. 받침 하나, 이응 하나, 아니면 둘 다 아닌 것.'); } }) });

  // ---- 그림: 하늘과 창밖 ---- (디자이너의 sky 타일이 오면 멈춘다)
  D('s4_fx_sky', { init(e) { e.floorDraw = (b, q, w, r) => {
    if (RW.TILES.own_sky || !r) return; const o = r.o, m = w.map, x0 = Math.max(0, o.x >> 5), x1 = Math.min(m.w - 1, (o.x + 640) >> 5), y0 = Math.max(0, o.y >> 5), y1 = Math.min(m.h - 1, (o.y + 360) >> 5), storm = w.temp.storm ? 1 : 0, sk = (x, y) => x < 0 || y < 0 || x >= m.w || y >= m.h || m.ground[y * m.w + x] === 'sky';
    b.save(); b.beginPath(); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (sk(x, y)) b.rect(x * 32, y * 32, 32, 32); b.clip(); b.fillStyle = storm ? '#46536e' : '#8fc6ea'; b.fillRect(o.x, o.y, 640, 360);
    for (let i = 0; i < 26; i++) { const sp = 6 + i % 4 * 5, cx = ((i * 211 + w.time * sp * (storm ? -9 : 1) - o.x * .35) % 860 + 860) % 860 - 110 + o.x, cy = ((i * 97 - o.y * .35) % 460 + 460) % 460 - 50 + o.y; b.fillStyle = storm ? 'rgba(120,132,160,.5)' : i % 3 ? 'rgba(255,255,255,.55)' : 'rgba(226,240,252,.8)'; for (let k = 0; k < 4; k++) { b.beginPath(); b.ellipse(Math.round(cx + k * 24 - 36), Math.round(cy - (k % 2) * 8), 26 + (i + k) % 3 * 6, 11 + (i + k) % 2 * 4, 0, 0, 7); b.fill(); } }
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (sk(x, y) && !sk(x, y - 1)) { b.fillStyle = '#5b5468'; b.fillRect(x * 32, y * 32, 32, 12); b.fillStyle = '#453d53'; b.fillRect(x * 32, y * 32 + 12, 32, 5 + (x * 7 % 5)); b.fillStyle = 'rgba(20,16,40,.16)'; b.fillRect(x * 32, y * 32 + 17, 32, 14); } b.restore();
    r.fx.floor(b, { hazards: w.hazards, ents: [] }); }; } });
  D('s4_fx_window', { init(e) { e.floorDraw = (b, q, w) => { const x = e.x0 * 32, wd = (e.x1 - e.x0) * 32, y = e.y - 78; b.fillStyle = '#10122c'; b.fillRect(x, y, wd, 62); for (let i = 0; i < 60; i++) { b.fillStyle = i % 5 ? '#c9d4ff' : '#fff3c4'; b.fillRect(x + i * 97 % wd, y + i * 31 % 36, 1 + i % 2, 1 + i % 2); } for (let i = 0; i < 16; i++) { b.fillStyle = i % 2 ? '#4a5674' : '#5d6a8c'; b.beginPath(); b.ellipse(x + ((i * 83 - w.time * 50) % wd + wd) % wd, y + 56, Math.min(30, 30), 10, 0, Math.PI, 0); b.fill(); } b.fillStyle = '#4a3323'; for (let i = 0; i <= 6; i++) b.fillRect(x + i * wd / 6 - 3, y - 2, 6, 66); b.fillRect(x - 3, y - 4, wd + 6, 5); b.fillRect(x - 3, y + 60, wd + 6, 6); }; } });
})(globalThis);
