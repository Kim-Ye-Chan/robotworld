// 3섹션 앞부분: 난파, SOS, 도망, 숲의 먹을 것, 나사 셋의 밤, 사격장
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, S = RW.State, X = RW.Scripts, D = RW.Things.define, Z = RW.S3, T = 32, say = id => ({ say: id }), line = (who, text) => ({ say: [{ who, text }] });
  const near = (w, e, r) => U.dist(w.player, e) < r;

  // ---- 해변 ----
  const carry = (w, on) => { w.set('s3_carry', on); w.temp.noJump = on; w.temp.speed = on ? (w.flag('acid_repaired') ? .7 : .9) : 1; w.temp.onAttack = on ? () => true : null; };
  Z.beachStart = w => { if (w.flag('s3_carry')) carry(w, true); if (w.flag('sos_done') && !w.flag('s3_escaped')) w.add({ kind: 'jener_chase', x: 29 * T, y: 22 * T }); if (w.flag('s3_shade') && !w.flag('s3_carry') && !w.flag('s3_acid_up') && w.flag('acid_repaired')) w.add({ kind: 'acid_lying', x: 21.4 * T, y: 10 * T }); };
  D('acid_lying', { init(e) { e.draw = (ctx, q, w, render) => render.sprite(ctx, 'acid_off', 0, 0, q.x, q.y, { rot: -1.1, pivot: 10 }); } });
  X.s3_beach_enter = function* (w) {
    if (w.flag('ev_s3_wake')) return; w.set('ev_s3_wake'); Z.wreck(w); w.G.section = 3;
    const p = w.player, injured = w.flag('acid_repaired');
    const a = injured ? w.add({ kind: 'acid_lying', x: p.x + 27, y: p.y + 4 }) : null;
    w.look(p.x + (a ? 15 : 0), p.y - 16, 1.35);
    p.sceneTilt = .87; yield .55;
    yield say(injured ? 's3_wake' : 's3_wake_alone');
    p.sceneTilt = 0; if (a) w.remove(a); w.camTo = null; carry(w, true);
    w.toast(w.flag('acid_repaired') ? '물이 차오른다. 어시드를 업고 북쪽 야자수 그늘까지 간다.' : '물이 차오른다. 짐을 안고 북쪽 야자수 그늘까지 간다.'); w.autosave = true;
  };
  X.s3_beach_retry = function* () {};
  X.s3_beach_deny = function* (w) { yield line('아론', w.flag('sos_done') ? (w.flag('acid_repaired') && !w.flag('s3_carry') ? '어시드를 두고 갈 순 없다.' : '빛이 온다. 지금은 피하는 게 먼저다.') : '숲은 나중에. 먼저 누가 볼 수 있게 해 두자.'); };
  X.s3_shade = function* (w) { carry(w, false); w.set('s3_shade'); w.sfx('pickup'); if (w.flag('acid_repaired')) w.add({ kind: 'acid_lying', x: 21.4 * T, y: 10 * T }); yield line('아론', w.flag('acid_repaired') ? '여기 있어. 그늘이니까. 금방 올게. …이번엔 진짜 금방.' : '라디오는 그늘에. 두루마기는 바위에. 됐다.'); w.toast('나무를 밀어 비어 있는 O 자리에 맞춘다.'); w.autosave = true; };
  // 밀물: 60초마다 젖은 모래까지 차오른다. 물에 잠긴 나무는 제자리로 떠내려간다
  Z.tide = w => { const t = w.time % 60; return t < 40 ? 0 : t < 43 ? (t - 40) / 3 : t < 56 ? 1 : (60 - t) / 4; };
  Z.beach = (w, dt) => { const k = Z.tide(w), p = w.player; if (k > .5 && p.y > 24 * T) { w.move(p, 0, -70 * dt); } if (k >= 1) for (const e of w.ents) if (e.kind === 'sos_log' && !e.to && e.y - 16 > 24 * T && (e.x !== e.home.x || e.y !== e.home.y)) Z.logHome(w, e); };
  const fitLogBlock = (w, e) => { w.delBlock(e.block); e.block.x = e.x - 14; e.block.y = e.y - 14; e.block.w = 28; e.block.h = 14; w.addBlock(e.block); };
  Z.logHome = (w, e) => { e.x = e.home.x; e.y = e.home.y; e.to = null; fitLogBlock(w, e); };
  const PB = RW.Things.get('pushbox'), cell = e => [Math.floor(e.x / T), Math.floor((e.y - 16) / T)], inSlot = e => RW.S3Maps.slots.some(([x, y]) => cell(e)[0] === x && cell(e)[1] === y);
  D('sos_log', { init(e, w) { PB.init(e, w); e.hh = 7; e.oy = -7; e.block.y = e.y - 14; e.block.h = 14; e.home = { x: e.x, y: e.y }; e.art = 'sos_log'; e.onMove = q => { const n = q.ents.filter(o => o.kind === 'sos_log' && inSlot(o)).length; if (inSlot(e)) { q.sfx('clunk'); q.fx('dust', e.x, e.y, { n: 6 }); } q.temp.slots = n; if (n >= 6 && !q.flag('sos_done')) q.run('s3_sos_done'); }; }, update(e, w, dt) { if (w.flag('sos_done')) return; PB.update(e, w, dt); if (e.block.h !== 14 || e.block.y !== e.y - 14) fitLogBlock(w, e); } });
  D('sos_marks', { init(e) { e.floorDraw = (b, q, w) => { if (w.flag('s3_carry') && !w.flag('s3_shade')) {
        const sx = Math.round(20.5 * T), sy = Math.round(9.6 * T), blink = Math.floor(w.time * 2) % 2 === 0;
        b.fillStyle = 'rgba(20,38,32,.38)'; b.fillRect(sx - 24, sy - 10, 48, 20);
        b.fillStyle = blink ? '#f6e79c' : '#d5b663';
        b.fillRect(sx - 24, sy - 10, 48, 2); b.fillRect(sx - 24, sy + 8, 48, 2);
        b.fillRect(sx - 24, sy - 8, 2, 16); b.fillRect(sx + 22, sy - 8, 2, 16);
      } if (w.flag('sos_done') && !w.flag('s3_carry') && !w.flag('s3_escaped') && w.flag('acid_repaired')) {
        const ax = Math.round(21.4 * T), ay = Math.round(10 * T), blink = Math.floor(w.time * 3) % 2 === 0;
        b.fillStyle = blink ? '#f6e79c' : '#d5b663';
        b.fillRect(ax - 22, ay - 12, 44, 2); b.fillRect(ax - 22, ay + 10, 44, 2);
        b.fillRect(ax - 22, ay - 10, 2, 20); b.fillRect(ax + 20, ay - 10, 2, 20);
      } if (!w.flag('sos_done')) {
        const filled = w.ents.filter(o => o.kind === 'sos_log' && !o.to).map(cell);
        for (const [x, y] of RW.S3Maps.slots) {
          if (filled.some(([px, py]) => px === x && py === y)) continue;
          b.fillStyle = '#ad8252'; b.fillRect(x * T + 3, y * T + 13, 26, 10);
          b.fillStyle = '#745938'; b.fillRect(x * T + 5, y * T + 13, 22, 2);
          b.fillStyle = '#d0a971'; b.fillRect(x * T + 5, y * T + 22, 22, 2);
        }
      } }; } });
  X.s3_pickup_acid = function* (w) {
    if (!w.flag('acid_repaired') || w.flag('s3_carry')) return;
    for (const e of w.ents) if (e.kind === 'acid_lying') e.gone = true;
    w.sfx('pickup'); carry(w, true);
    w.toast('어시드를 업었다! 붉은 선이 멈추면 옆으로 비킨다.');
  };
  X.s3_sos_reset = function* (w) { for (const e of w.ents) if (e.kind === 'sos_log') Z.logHome(w, e); w.temp.slots = 0; w.sfx('rubble'); yield .2; };
  X.s3_sos_start = function* (w) { w.set('ev_s3_sos_read'); yield say('s3_sos_start'); };
  X.s3_sos_done = function* (w) {
    w.look(30 * T, 16 * T, 1); w.kick(4); yield .8; yield say('s3_sos'); w.set('sos_done');
    const j = w.add({ kind: 'npc', sprite: 'jener', name: 'jener_far', x: 29 * T, y: 27.6 * T, dir: 1 });
    w.look(29 * T, 22.5 * T, 1.15);
    yield* w.walk(j, 29 * T, 23.4 * T, 75, 2.2);
    yield .25; yield say('s3_jener_first');
    w.camTo = null;
    const jx = j.x, jy = j.y; j.gone = true;
    w.add({ kind: 'jener_chase', x: jx, y: jy });
    w.toast(w.flag('acid_repaired') ? '붉은 선을 피해 그늘의 어시드를 업는다!' : '숲으로! 붉은 선이 멈추면 옆으로 비킨다.');
  };
  // 도망: 레이저 세 번. 세 번째는 누가 막아 주거나, 등이 막아 주거나, 스스로 피한다
  D('jener_chase', { init(e) { e.sprite = 'jener'; e.dir = 1; e.n = 0; e.cd = 1.4; }, update(e, w, dt) {
    const p = w.player; if (w.flag('s3_escaped')) { e.gone = true; return; } const d = U.dist(e, p); if (d > 250) { const a = U.ang(e, p); e.x += Math.cos(a) * 70 * dt; e.y += Math.sin(a) * 70 * dt; e.moving = true; e.stride = (e.stride || 0) + 1.2; } else e.moving = false; e.dir = U.dir4(p.x - e.x, p.y - e.y); e.cd -= dt; if (e.cd > 0 || e.busy) return; e.n++; e.busy = true; const needAcid = w.flag('acid_repaired') && !w.flag('s3_carry'); const last = !needAcid && e.n >= 3, story = last && !w.flag('hostile'); let a = 0; const o = { x: e.x, y: e.y - 20 };
    w.sfx('charge'); w.hazard({ shape: 'line', kind: 'laser', x: o.x, y: o.y, x2: p.x, y2: p.y, w: 20, warn: story ? 1.4 : 1.05, active: .14, dmg: story ? 0 : 14, sfx: 'laser', shakeBy: 7, follow: h => { if (h.warn > .42) a = Math.atan2(p.y - o.y, p.x - o.x); h.x2 = o.x + Math.cos(a) * 620; h.y2 = o.y + Math.sin(a) * 620; }, onActive: () => { e.busy = false; e.cd = 1.7; if (last) w.run(function* () { yield .3; yield* escaped(w, e); }); } });
  } });
  function* escaped(w, e) {
    const p = w.player; if (w.flag('hostile')) { yield line('아론', '…따라오지 않는다.'); } else if (Z.friend(w)) { const t = w.add({ kind: 'npc', sprite: 'track', name: 'track', x: p.x + (e.x - p.x) * .2, y: p.y + (e.y - p.y) * .2, dir: 1 }); w.look(p.x, p.y, 1.4); w.sfx('shield'); w.kick(8); w.fx('parry', t.x, t.y - 30); yield .5; yield say('s3_track_again'); yield line('', '트래크가 제 가슴에서 전선을 하나 뽑아 어시드에게 잇는다. 오른쪽 눈이 켜진다. 왼쪽은 조금 늦게.'); t.gone = true; } else { yield say('s3_jener_miss'); if (w.flag('acid_repaired')) yield line('', '한참 뛰고 나서야 품에서 소리가 났다. 직. 지직. 햇볕에 마른 모양이다.'); }
    if (w.flag('acid_repaired')) { w.set('s3_acid_up'); w.joinAcid(p.x - 20, p.y); } carry(w, false); w.set('s3_escaped'); e.gone = true; w.autosave = true; w.toast('숲으로 들어간다.');
  }

  // ---- 숲: 먹을 것 ----
  const F = w => w.G.food || (w.G.food = { fruit: 0, fish: 0 });
  const fed = w => {
    const f = F(w);
    w.toast('과일 ' + Math.min(5, f.fruit) + '/5 · 물고기 ' + Math.min(2, f.fish) + '/2');
    if (f.fruit >= 5 && f.fish >= 2 && !w.flag('s3_food_done')) w.run('s3_share_meal');
  };
  D('s3_coconut_meal', { init(e) {
    e.floorDraw = (b, q) => {
      const x = Math.round(q.x), y = Math.round(q.y);
      const rect = (c, dx, dy, width, depth) => { b.fillStyle = c; b.fillRect(x + dx, y + dy, width, depth); };
      rect('#485239', -16, -3, 34, 12); rect('#677349', -13, -5, 27, 9);
      rect('#8a8c55', -9, 1, 22, 1);
      for (const [i, dx] of [-10, 1, 12].entries()) {
        const dy = i % 2 ? -3 : 1;
        rect('#543d32', dx - 3, dy - 4, 7, 7);
        rect('#986949', dx - 2, dy - 4, 5, 4);
        if (q.cracked) {
          rect('#e8d2a8', dx - 2, dy - 4, 5, 2);
          rect('#4c352d', dx - 1, dy - 2, 2, 2);
        }
      }
    };
  } });
  X.s3_share_meal = function* (w) {
    if (w.flag('s3_food_done')) return;
    const p = w.player, a = w.acid, track = Z.friend(w) && w.find('s2_friend', 'track');
    const x = p.x, y = p.y;
    const at = (x, y) => !w.blocked(x, y, 9, 6, true);
    const mealY = at(x, y - 21) ? y - 21 : y + 13;
    const meal = w.add({ kind: 's3_coconut_meal', x, y: mealY });
    p.dir = mealY < y ? 1 : 0; p.sceneSeat = true;
    if (track && at(x + 36, mealY + 5)) {
      yield* w.walk(track, x + 36, mealY + 5, 145, 1.35); track.dir = 2; track.sceneSeat = true;
    }
    if (a && track && at(x - 34, mealY + 4)) {
      a.form = 'script'; yield* w.walk(a, x - 34, mealY + 4, 135, 1.35); a.dir = 3; a.sceneSeat = true;
    }
    w.temp.dialogueBottom = true; w.look(x, mealY - 13, 1.35);
    yield .36; meal.cracked = true; w.sfx('clunk', { vol: .55 });
    w.fx('crumb', x, mealY - 3, { n: 6 });
    let sunset = 0;
    yield () => { sunset = Math.min(.66, sunset + RW.DT * .52); w.temp.sunset = sunset; return sunset >= .66; };
    yield say(Z.friend(w) ? 's3_food_done' : 's3_food_alone');
    p.sceneSeat = false; if (track) track.sceneSeat = false;
    if (a?.sceneSeat) { a.sceneSeat = false; a.form = 'walk'; a.trail = []; }
    w.remove(meal); w.temp.dialogueBottom = false; w.camTo = null;
    w.set('s3_food_done'); w.toast('해가 진다. 북서쪽 동굴로 간다.'); w.autosave = true;
  };
  D('palm', { solid: [-9, -10, 18, 10], init(e, w) {
    e.art = ['palm_a', 'palm_c', 'palm_b'][Number(e.id.slice(-1)) % 3];
    e.rad = 14; e.n = 0; e.done = w.flag('got_' + e.id);
    e.draw = (b, q, world, r) => {
      const art = RW.PROPS[q.art], sway = q.shook > world.time ? Math.round(Math.sin((q.shook - world.time) * 40) * 4) : 0;
      r.prop(b, art, Math.round(q.x + sway), Math.round(q.y));
      if (q.done) return;
      const y = Math.round(q.y - art.anchor[1] * .67), x = Math.round(q.x + sway);
      for (const [dx, dy] of [[-7, 2], [1, -1], [8, 4]]) {
        b.fillStyle = '#45362a'; b.fillRect(x + dx - 1, y + dy, 7, 5);
        b.fillStyle = '#9b7547'; b.fillRect(x + dx, y + dy - 1, 5, 5);
        b.fillStyle = '#d0a972'; b.fillRect(x + dx + 1, y + dy, 2, 1);
      }
    };
  }, hit(e, w) {
    if (e.done || e.falling) return;
    e.shook = w.time + .23; e.n++;
    w.sfx('hit_soft'); w.fx('leaves', e.x, e.y - 60, { n: 8 });
    if (e.n >= 3) {
      e.falling = .48; e.done = true;
      w.add({ kind: 'coconut_drop', x: e.x + 4, y: e.y + 7, z: 46 });
    }
  }, update(e, w, dt) {
    if (!e.falling) return;
    e.falling -= dt;
    if (e.falling <= 0) { e.falling = 0; w.set('got_' + e.id); w.give('coconut'); F(w).fruit++; fed(w); }
  } });
  D('coconut_drop', { init(e) { e.draw = (b, q) => {
    const x = Math.round(q.x), y = Math.round(q.y - q.z);
    b.fillStyle = '#3d302b'; b.fillRect(x - 4, y - 4, 8, 7);
    b.fillStyle = '#a07947'; b.fillRect(x - 3, y - 4, 6, 5);
    b.fillStyle = '#cfab71'; b.fillRect(x - 2, y - 3, 3, 1);
  }; }, update(e, w, dt) {
    const z = e.z;
    e.z = Math.max(0, 46 - 240 * e.t * e.t);
    e.x += (e.z ? 22 : 40) * dt;
    if (z && !e.z) w.sfx('hit_soft', { vol: .6 });
    if (e.t > .75) e.gone = true;
  } });
  D('fish_spot', { init(e, w) { e.done = w.flag('got_' + e.id); if (e.done) e.gone = true; e.still = false; e.cx = e.x; e.cy = e.y; e.floorDraw = (b, q) => { b.fillStyle = q.still ? 'rgba(20,40,60,.75)' : 'rgba(20,40,60,.4)'; b.beginPath(); b.ellipse(q.x, q.y, 11, 5, q.still ? 0 : q.t * 2, 0, 6.3); b.fill(); }; }, update(e) { const k = e.t % 3.4; e.still = k > 2; if (!e.still) { e.x = e.cx + Math.cos(e.t * 1.6) * 20; e.y = e.cy + Math.sin(e.t * 1.6) * 10; } }, usable: (e, w) => ({ label: e.still ? '잡기' : '기다린다', r: 12, use: () => { if (e.still) { e.gone = true; w.set('got_' + e.id); w.give('fish'); w.fx('splash', e.x, e.y); w.sfx('splash'); F(w).fish++; fed(w); } else { e.t = 0; w.fx('splash', e.x, e.y); w.sfx('water_flow', { vol: .4 }); w.toast('그림자가 멈출 때.'); } } }) });
  X.s3_jungle_enter = function* (w) { if (w.flag('ev_s3_jungle')) return; w.set('ev_s3_jungle'); yield .4; if (Z.friend(w)) { w.set('s3_acid_up'); yield say('s3_food'); } else yield line('아론', '과일 다섯. 물고기 둘. 아버지가 말한 하루치다. 저 불빛은… 피하자.'); w.toast('풀숲에서 1초 멈추면 보이지 않는다. K를 누르고 걸으면 조용하다.'); };
  X.s3_cave_deny = function* () { yield line('아론', '밤을 넘기려면 먹을 것부터. 과일 다섯, 물고기 둘.'); }; X.s3_gate_deny = function* () { yield line('', '쇠문이 닫혀 있다. 안에서 누가 셋을 센다.'); };

  // ---- 밤 ----
  X.s3_cave_enter = function* () {};
  D('cave_repair', { init(e) {
    e.draw = (b, q, w) => {
      const a = w.acid;
      if (!a || !q.enabled) return;
      const x = Math.round(a.x), y = Math.round(a.y) - 27;
      for (let i = 0; i < 3; i++) {
        const out = i < q.screw, work = i === q.screw ? q.progress : 0;
        const xx = out ? x - 22 + i * 6 : x - 6 + 6 * i, yy = out ? y + 19 : y - Math.floor(work * 7);
        b.fillStyle = '#313440'; b.fillRect(xx - 2, yy, 5, 4);
        b.fillStyle = '#d4cdb0'; b.fillRect(xx - 1, yy, 3, 2);
        b.fillStyle = '#73747d'; b.fillRect(xx - 1, yy + 3, 3, 1);
      }
      if (q.screw >= 3) return;
      const turn = Math.round(q.progress * 16) % 4;
      b.save(); b.translate(x - 7 + q.screw * 6, y - Math.floor(q.progress * 7));
      b.rotate((turn - 2) * .08 - .56);
      b.fillStyle = '#33303b'; b.fillRect(0, -23, 5, 23);
      b.fillStyle = '#abb3ad'; b.fillRect(1, -14, 2, 13);
      b.fillStyle = '#a66449'; b.fillRect(0, -23, 5, 11);
      b.fillStyle = '#d18c55'; b.fillRect(turn < 2 ? 1 : 2, -22, 2, 8);
      b.restore();
    };
  } });
  D('cave_water_bowl', { init(e) { e.draw = (b, q, w) => {
    const a = w.acid;
    if (!a) return;
    const x = Math.round(q.carried ? a.x + (a.dir === 2 ? -9 : 10) : q.x), y = Math.round(q.carried ? a.y - 20 : q.y);
    b.fillStyle = '#393944'; b.fillRect(x - 7, y - 2, 14, 6); b.fillRect(x - 5, y + 4, 10, 2);
    b.fillStyle = '#a3c9da'; b.fillRect(x - 6, y - 1, 12, 2);
    b.fillStyle = '#d2e6dc'; b.fillRect(x - 4, y - 1, 5, 1);
  }; } });
  const turn = (w, art, sec) => {
    let ticks = 0;
    return () => {
      if (w.input.held.act) {
        art.progress = Math.min(1, art.progress + RW.DT / sec);
        const now = Math.floor(art.progress * 8);
        if (now !== ticks) { ticks = now; w.sfx('repair_tick', { pitch: .6 + art.progress * .5 }); }
      }
      w.temp.hint = art.progress >= 1 ? null : 'E를 눌러 드라이버 돌리기';
      return art.progress >= 1;
    };
  };
  const darken = (w, from, to, seconds) => {
    let elapsed = 0;
    return () => { elapsed += RW.DT; w.fade = U.lerp(from, to, Math.min(1, elapsed / seconds)); return elapsed >= seconds; };
  };
  D('s3_cave_hearth', { init(e) {
    e.draw = (b, q, w) => {
      const x = Math.round(q.x), y = Math.round(q.y);
      const rect = (color, dx, dy, width, height) => {
        b.fillStyle = color; b.fillRect(x + dx, y + dy, width, height);
      };
      rect('#282330', -15, -2, 30, 6); rect('#554858', -13, 0, 26, 2);
      for (const [dx, dy] of [[-13, -2], [-9, 2], [-1, 3], [6, 2], [11, -2]]) {
        rect('#71645a', dx, dy, 5, 3); rect('#3a333b', dx + 1, dy + 2, 4, 1);
      }
      rect('#513532', -9, -5, 18, 4); rect('#785040', -6, -6, 13, 2);
      if (!q.lit) return;
      const tick = Math.floor(w.time * 8) % 4;
      rect('#b84635', -7, -10 - tick % 2, 14, 8 + tick % 2);
      rect('#e97742', -5, -14 - tick, 9, 11 + tick);
      rect('#f4aa58', -3, -9 - tick, 5, 7 + tick);
      rect('#f9d485', -1, -7, 3, 5);
      for (let i = 0; i < 3; i++) {
        const t = (w.time * (3 + i) + i * 7) % 15;
        rect(i % 2 ? '#e97742' : '#f4aa58', i * 4 - 5, -10 - Math.floor(t), 1, 1);
      }
    };
  } });
  X.s3_night_go = function* (w) {
    const p = w.player, a = w.acid;
    w.look(10 * T, 7.3 * T, 1.65); w.temp.dialogueBottom = true;
    yield* w.walk(p, 9 * T, 8.2 * T, 90, 3); p.dir = 3; p.sceneSeat = true;
    let track, light;
    const hearth = w.find('s3_cave_hearth');
    const firelight = hearth && { x: hearth.x, y: hearth.y - 7, r: 118, color: '#ffb276' };
    if (hearth && w.flag('hostile')) { hearth.lit = true; w.map.lights.push(firelight); w.sfx('fire', { vol: .25 }); }
    if (Z.friend(w) && !w.flag('acid_free') && a) {
      track = w.add({ kind: 'npc', sprite: 'track', name: 'track', x: 11.6 * T, y: 7.6 * T, dir: 2, sceneSeat: true });
      light = { x: track.x - 5, y: track.y - 22, r: 94, color: '#9fd08c' }; w.map.lights.push(light);
      Object.assign(a, { form: 'sit', x: 10 * T, y: 7.65 * T, dir: 1, moving: false, sceneSeat: true });
      yield say('s3_night');
      const art = w.add({ kind: 'cave_repair', x: a.x, y: a.y + 18, enabled: true, screw: 0, progress: 0 });
      w.G.flags.acid_fixing = true;
      yield turn(w, art, 2.6); art.screw = 1; art.progress = 0; w.sfx('clunk'); yield say('s3_night_screw1');
      yield turn(w, art, .8); art.screw = 2; art.progress = 0; w.sfx('clunk'); yield say('s3_night_screw2');
      yield turn(w, art, 1.6); yield say('s3_night_screw3');
      let released = 0;
      yield () => {
        released = w.input.held.act ? Math.max(0, released - RW.DT) : released + RW.DT;
        w.temp.hint = w.input.held.act ? '손을 떼도 된다' : null;
        return released >= 5;
      };
      w.temp.hint = null; yield say('s3_night_wait');
      art.progress = .67; yield turn(w, art, 1); art.screw = 3; w.temp.hint = null; delete w.G.flags.acid_fixing;
      w.sfx('repair_done'); w.fx('repaired', a.x, a.y - 22); yield .7;
      a.dir = 2; yield say('s3_night_done');
      w.remove(art); w.set('acid_free'); S.addItem(w.G, 'three_screws');
      a.sceneSeat = false; a.form = 'script';
      yield* w.walk(a, 10.25 * T, 12.2 * T, 105, 2.6);
      yield .45;
      const bowl = w.add({ kind: 'cave_water_bowl', x: p.x + 15, y: p.y + 2, carried: true });
      yield* w.walk(a, 10.25 * T, 8.5 * T, 105, 2.6); a.dir = 2;
      bowl.carried = false; w.sfx('water_flow', { vol: .3 }); yield say('s3_night_water');
      const sleep = yield* RW.S2.ask(w, '아론', '이제 어디에 누울까?', ['어시드 곁에', '입구 가까이']);
      p.sceneSeat = false;
      if (sleep) yield* w.walk(p, 9.8 * T, 10.8 * T, 95, 2);
      a.sceneTilt = -.95; track.sceneTilt = .9;
    } else if (w.flag('hostile')) yield line('', '불을 피웠다. 연기가 곧게 올라간다. 누가 봐도 상관없었다. 아무도 오지 않았다.');
    else yield say('s3_night_alone');
    p.sceneSeat = false; p.sceneTilt = .95; yield .55;
    yield darken(w, 0, 1, .8);
    w.map.dark = .18;
    if (hearth?.lit) { hearth.lit = false; w.map.lights.splice(w.map.lights.indexOf(firelight), 1); }
    if (light) w.map.lights.splice(w.map.lights.indexOf(light), 1);
    w.sfx('wind', { vol: .25 }); yield darken(w, 1, 0, 1.1);
    p.sceneTilt = 0;
    if (track) {
      track.sceneSeat = false; track.sceneTilt = 0;
      yield* w.walk(track, 10 * T, 12.5 * T, 105, 2.8); w.remove(track);
      Object.assign(a, { form: 'walk', sceneSeat: false, sceneTilt: 0, trail: [] });
    }
    w.camTo = null; w.temp.dialogueBottom = false; w.temp.hint = null; w.G.hp = w.G.maxHp;
    w.set('s3_night_past'); w.toast('아침이다. 숲을 지나 북동쪽으로.'); w.autosave = true;
  };
  D('s3_rest_rock', { init(e) { e.draw = (b, q) => {
    const x = Math.round(q.x), y = Math.round(q.y);
    b.fillStyle = '#323b32'; b.fillRect(x - 33, y - 4, 66, 6); b.fillRect(x - 28, y - 2, 56, 6);
    b.fillStyle = '#4f5751'; b.fillRect(x - 30, y - 17, 61, 17);
    b.fillStyle = '#697469'; b.fillRect(x - 28, y - 21, 56, 13);
    b.fillStyle = '#8a8974'; b.fillRect(x - 22, y - 23, 43, 9); b.fillRect(x - 16, y - 25, 28, 3);
    b.fillStyle = '#535b4d'; b.fillRect(x - 28, y - 6, 12, 2); b.fillRect(x + 18, y - 5, 8, 2);
  }; } });
  X.s3_rest = function* (w) {
    const p = w.player; w.look(36 * T, 18.85 * T, 1.34);
    yield* w.walk(p, 36 * T, 19.7 * T, 88, 1.2); p.sceneSeat = true;
    let elapsed = 0; yield () => { elapsed += RW.DT; w.temp.sunset = Math.min(1, elapsed / 1.6); return elapsed >= 1.6; };
    yield say('s3_rest');
    const go = yield* RW.S2.ask(w, '아론', '조금만 눈을 감을까?', ['눈을 감는다', '조금 더 간다']);
    if (go) { p.sceneSeat = false; w.camTo = null; return; }
    yield* X.s3_capture(w);
  };
  X.s3_capture = function* (w) {
    if (w.flag('s3_taken')) return;
    const p = w.player, track = w.find('s2_friend', 'track');
    const a = w.acid; if (a) { a.form = 'script'; a.dir = 1; } if (track) { track.dir = 1; track.sceneSeat = true; }
    w.sfx('slow_on'); p.sceneSeat = false; p.sceneTilt = .86;
    w.temp.sunset = 1; yield darken(w, 0, .67, .7);
    const left = w.add({ kind: 'npc', name: 'escort_left', sprite: 'sentry', x: p.x - 34, y: p.y + 52, dir: 1 });
    const right = w.add({ kind: 'npc', name: 'escort_right', sprite: 'sentry', x: p.x + 34, y: p.y + 52, dir: 1 });
    const y = p.y; let elapsed = 0;
    w.sfx('stomp', { pitch: .7 });
    yield () => { elapsed += RW.DT; left.y = right.y = y + 52 - Math.min(1, elapsed / .65) * 53; return elapsed >= .65; };
    w.sfx('stomp', { pitch: .75 }); elapsed = 0;
    yield () => {
      elapsed += RW.DT; const k = Math.min(1, elapsed / .85);
      left.x -= 47 * RW.DT; right.x -= 47 * RW.DT; p.x -= 47 * RW.DT; p.z = 13;
      w.fade = .67 + .33 * k; return elapsed >= .85;
    };
    w.sfx('door'); yield say('s3_taken'); w.set('s3_taken'); p.sceneTilt = 0; p.z = 0; w.travel('s3_range', 'start');
  };

  // ---- 사격장: 하나, 둘 ----
  const P1 = [[4.2, 7.2], [15.8, 7.2]], ROUND = [() => P1, () => [[4, 4.6], [16, 4.6], [10, 12.6]], w => { const r = w.rng() < .5; return [[10, 3.8], r ? [16.4, 11.6] : [3.6, 11.6]]; }];
  Z.rangeSafe = (men, p) => { for (let i = 0; i < men.length; i++) for (let j = i + 1; j < men.length; j++) if (U.segDist(p.x, p.y, men[i].x, men[i].y, men[j].x, men[j].y) < 22 && U.dist(men[i], p) > 40 && U.dist(men[j], p) > 40) return true; return false; };
  D('range_man', { init(e) {
    e.sprite = 'sentry'; e.rad = 12;
    e.floorDraw = (b, q, w) => {
      const round = w.find('range');
      if (!round || round.phase !== 'count') return;
      const p = w.player, a = U.ang(q, p);
      b.strokeStyle = Z.rangeSafe(w.ents.filter(m => m.kind === 'range_man' && !m.gone), p) ? '#e9af6a' : '#ee635a';
      b.lineWidth = 1.5; b.beginPath();
      b.moveTo(q.x, q.y - 26);
      b.lineTo(q.x + Math.cos(a) * U.dist(q, p), q.y + Math.sin(a) * U.dist(q, p) - 23);
      b.stroke();
    };
  }, update(e, w, dt) {
    if (e.destination) {
      const dx = e.destination.x - e.x, dy = e.destination.y - e.y, gap = Math.hypot(dx, dy), step = Math.min(gap, 115 * dt);
      if (gap > 1) {
        e.dir = U.dir4(dx, dy); e.x += dx * step / gap; e.y += dy * step / gap; e.stride += step;
        e.moving = true; return;
      }
      e.destination = null; e.moving = false;
    }
    e.dir = U.dir4(w.player.x - e.x, w.player.y - e.y);
  } });
  D('range', { init(e) { e.round = 0; e.phase = 'set'; }, update(e, w) {
    const men = w.ents.filter(q => q.kind === 'range_man' && !q.gone), p = w.player;
    if (e.phase === 'set') {
      const posts = ROUND[e.round](w);
      posts.forEach(([x, y], i) => {
        const m = men[i] || w.add({ kind: 'range_man', x: (i % 2 ? 17 : 3) * T, y: 11 * T, stride: 0 });
        m.destination = { x: x * T, y: y * T };
      });
      for (const m of men.slice(posts.length)) m.gone = true;
      w.sfx('step_metal'); e.phase = 'walk'; e.t = 0; return;
    }
    if (e.phase === 'walk') { if (e.t > (e.round === 0 ? 2.4 : 2)) { e.phase = 'count'; e.t = 0; e.n = -1; } return; }
    if (e.phase === 'count') { const n = Math.floor(e.t); if (n !== e.n && n < 2) { e.n = n; for (const m of men) w.bubble(m, ['하나', '둘'][n], .8); w.sfx('stomp', { pitch: 1 + n * .15 }); } if (e.t < 2) return; const ok = Z.rangeSafe(men, p); e.t = 0; e.phase = 'pause';
      if (ok) { for (const m of men) w.bubble(m, '…', 1); w.sfx('clunk'); w.toast('서로가 사선에 들었다. 쏘지 못한다.'); e.round++; } else { for (const m of men) { w.fx('ring', m.x, m.y - 20, { ang: U.ang(m, p) }); w.hazard({ shape: 'line', kind: 'shot', x: m.x, y: m.y, x2: p.x, y2: p.y, w: 6, warn: .01, active: .12, dmg: 0, silent: true }); } w.sfx('laser'); w.kick(6); w.toast('두 눈빛을 잇는 선 위에 서자. 다시 센다.'); } return; }
    if (e.phase === 'pause' && e.t > 1.1) { if (e.round >= 3) { e.phase = 'end'; w.run('s3_range_done'); } else e.phase = 'set'; }
  } });
  X.s3_range_enter = function* (w) { if (w.flag('s3_three_done')) return; w.look(10 * T, 7.8 * T, 1);
    w.add({ kind: 's2_deco', sprite: 'jener', x: 10 * T, y: 3.6 * T, dir: 0 });
    for (const [x, y] of P1) w.add({ kind: 'range_man', x: x * T, y: y * T, stride: 0 });
    yield .6; yield say('s3_three'); w.add({ kind: 'range', x: 0, y: 0 }); };
  X.s3_range_done = function* (w) { const p = w.player; w.temp.lit = true; w.look(10 * T, 8 * T, 1.2); if (w.flag('hostile')) { yield say('s3_three_hold'); w.set('s3_hand_offered'); } else if (Z.friend(w)) { const a = w.add({ kind: 'npc', sprite: 'track', name: 'track', x: 3 * T, y: 12 * T, dir: 3 }); w.joinAcid(3 * T, 11 * T); w.sfx('gate_open'); yield* w.walk(a, p.x - 40, p.y + 6, 180, 3); yield say('s3_three_save'); a.gone = true; } else yield say('s3_three_alone'); w.set('s3_three_done'); w.sfx('gate_open'); w.autosave = true; w.toast('문이 열렸다. 창고로 가서 공구상자를 찾는다.'); };
})(globalThis);
