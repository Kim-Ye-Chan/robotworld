// 2섹션의 물건: 택시, 렌즈, 색 문, 모래, 물 바퀴, 미는 상자, 그림자, 소용돌이…
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, S = RW.State, S2 = RW.S2, D = RW.Things.define, PI = Math.PI;
  const HUE = { blue: '#5aa8ff', yellow: '#ffd24a', red: '#ff6a5a' };
  // 디자이너의 그림이 아직 없으면(별명이면) 직접 그린다
  const paint = S2.paint = (e, name, fn) => { const p = RW.PROPS[name]; if (!p || p.alias) e.draw = fn; else e.art = name; };
  const box = (b, x, y, w, h, c, o = '#1d1020') => { b.fillStyle = o; b.fillRect(Math.round(x) - 1, Math.round(y) - 1, w + 2, h + 2); b.fillStyle = c; b.fillRect(Math.round(x), Math.round(y), w, h); };
  const suckFor = (sec, fn) => function (e, w, dt, p) { e.sk = (e.skT !== undefined && w.time - e.skT < .3 ? e.sk || 0 : 0) + dt; e.skT = w.time; e.flash = .05; if (e.sk < sec) return null; e.sk = 0; return fn(e, w, p); };

  D('s2_deco', {});
  D('s2_ship_fixture', { init(e) {
    const draw = (b, q, w) => {
      const x = Math.round(q.x), y = Math.round(q.y);
      b.save(); b.translate(x, y);
      if (q.fixture === 'wall') {
        const left = -(q.width >> 1);
        b.fillStyle = '#383847'; b.fillRect(left, -47, q.width, 49);
        b.fillStyle = '#818081'; b.fillRect(left, -45, q.width, 35);
        b.fillStyle = w.temp.flood ? '#56616c' : '#676168'; b.fillRect(left, -16, q.width, 14);
        for (let i = 3; i < q.width; i += 32) {
          const col = left + i, stain = 3 + i % 11;
          b.fillStyle = '#45434d'; b.fillRect(col, -44, 2, 39); b.fillRect(col - 4, -41, 2, 2);
          b.fillStyle = '#a4a29c'; b.fillRect(col + 2, -44, 1, 37); b.fillRect(col + 6, -34, stain, 1);
          b.fillStyle = '#977c6b'; b.fillRect(col + 4, -18, 8 + stain, 2); b.fillRect(col + 8, -16, 6, 2);
        }
      } else if (q.fixture === 'runner') {
        const top = -(q.length >> 1);
        b.fillStyle = 'rgba(98,53,62,.62)'; b.fillRect(-36, top, 72, q.length);
        b.fillStyle = 'rgba(167,125,99,.48)'; b.fillRect(-34, top, 3, q.length); b.fillRect(31, top, 3, q.length);
        b.fillStyle = 'rgba(38,37,54,.18)';
        for (let i = 0; i < q.length; i += 4) b.fillRect(-30, top + i, 60, 1);
      } else if (q.fixture === 'stairs') {
        b.fillStyle = '#292638'; b.fillRect(-43, -39, 86, 84);
        for (let i = 0; i < 8; i++) {
          const dy = i * 10 - 35;
          b.fillStyle = i % 2 ? '#686774' : '#7a777d'; b.fillRect(-38, dy, 76, 7);
          b.fillStyle = '#a29a92'; b.fillRect(-38, dy, 76, 1);
          b.fillStyle = '#444350'; b.fillRect(-38, dy + 7, 76, 3);
        }
        for (const side of [-1, 1]) {
          b.fillStyle = '#403745'; b.fillRect(side * 36 - 3, -52, 6, 87);
          b.fillStyle = '#a99d8d'; b.fillRect(side * 36 - 2, -53, 3, 85);
          for (const m of [-49, -15, 17, 32]) { b.fillStyle = '#c1aa96'; b.fillRect(side * 36 - 4, m, 7, 4); }
        }
      } else if (q.fixture === 'engine') {
        box(b, -48, -49, 96, 51, '#514d58');
        box(b, -42, -42, 83, 30, '#6b696c');
        for (const v of [-1, 1]) {
          b.fillStyle = '#353341'; b.fillRect(v * 45 - 4, -65, 10, 35);
          b.fillStyle = '#7f6f69'; b.fillRect(v * 45 - 2, -63, 6, 33);
          b.fillStyle = '#ac9483'; b.fillRect(v * 45 - 3, -60, 8, 3);
        }
        for (let i = -31; i <= 32; i += 7) { b.fillStyle = '#4a414d'; b.fillRect(i, -36, 3, 20); }
        b.fillStyle = '#b1977e'; b.fillRect(-11, -60, 21, 18);
        b.fillStyle = '#e2c9a4'; b.fillRect(-8, -58, 15, 12);
        b.fillStyle = '#644b50'; b.fillRect(-6, -51, 7, 1); b.fillRect(-1, -53, 2, 4);
      } else if (q.fixture === 'manifest') {
        box(b, -21, -35, 42, 23, '#a38975');
        b.fillStyle = '#493b43'; RW.Pixel.scrawl(b, -17, -31, 9); RW.Pixel.tiny(b, '120', -5, -32); RW.Pixel.scrawl(b, 9, -31, 5);
        for (let i = 0; i < 5; i++) b.fillRect(-16 + i * 4, -22 + i % 2, 1, 6);
      } else if (q.fixture === 'lifeboat') {
        for (let i = 0; i < 6; i++) {
          const dx = i * 28 - 62;
          b.fillStyle = '#383642'; b.fillRect(dx - 10, -8, 22, 18);
          b.fillStyle = '#7c736f'; b.fillRect(dx - 9, -8, 3, 15); b.fillRect(dx + 6, -8, 3, 15);
        }
        box(b, -62, -30, 45, 30, '#8c6f5f');
        b.fillStyle = '#453d47'; b.fillRect(-57, -25, 35, 19);
        for (const dx of [-49, -36]) { b.fillStyle = '#ad8e74'; b.fillRect(dx, -24, 4, 17); }
        b.fillStyle = '#b2a286'; b.fillRect(-43, -36, 2, 16);
      }
      b.restore();
    };
    if (e.fixture === 'runner' || e.fixture === 'stairs') e.floorDraw = draw;
    else e.draw = draw;
    if (e.fixture === 'lifeboat') e.block = { x: e.x - 62, y: e.y - 27, w: 45, h: 27, owner: e };
  } });
  D('s2_wet_tag', { init(e) {
    e.draw = (b, q) => {
      const x = Math.round(q.x), y = Math.round(q.y);
      b.fillStyle = '#263040'; b.fillRect(x - 12, y - 14, 24, 16);
      b.fillStyle = '#b3a382'; b.fillRect(x - 10, y - 13, 20, 12);
      b.fillStyle = '#725d58'; b.fillRect(x - 7, y - 9, 11, 2); b.fillRect(x - 6, y - 5, 13, 1);
      b.fillStyle = '#68aab6'; b.fillRect(x + 6, y - 2, 3, 3);
      if (q.bottles) {
        b.fillStyle = '#3b414d'; b.fillRect(x - 36, y + 3, 74, 8);
        for (const p of [-28, -15, 11, 25]) {
          b.fillStyle = '#28515d'; b.fillRect(x + p, y - 8, 7, 11);
          b.fillStyle = '#78aeb3'; b.fillRect(x + p + 2, y - 13, 3, 13);
          b.fillStyle = '#c2d9cc'; b.fillRect(x + p + 1, y - 14, 5, 2);
        }
      }
    };
  } });
  D('s2_drain_stream', { init(e) {
    e.floorDraw = (b, q, w) => {
      const centre = q.x + 18, top = 0, end = w.map.h * 32;
      b.fillStyle = 'rgba(59,120,144,.43)';
      b.beginPath(); b.moveTo(centre - 5, top); b.lineTo(centre + 7, top);
      b.lineTo(centre + 31, end); b.lineTo(centre - 43, end); b.closePath(); b.fill();
      for (let i = 0; i < 67; i++) {
        const y = (i * 27 + w.time * 56) % end, width = 6 + y / end * 25;
        const shift = Math.sin(i * 2.4) * width;
        b.fillStyle = i % 4 ? 'rgba(96,173,189,.50)' : 'rgba(168,216,215,.58)';
        b.fillRect(Math.round(centre + shift - width * .13), Math.round(y), 2, 5 + y / end * 9);
      }
    };
  } });
  D('s2_pier_current', { init(e) {
    e.draw = (b, q, w) => {
      if (!q.caught) {
        b.fillStyle = '#222b32'; b.fillRect(q.x - 15, q.y - 7, 30, 13);
        b.fillStyle = '#778b91'; b.fillRect(q.x - 15, q.y - 8, 30, 2);
        for (let i = -11; i < 14; i += 6) b.fillRect(q.x + i, q.y - 6, 2, 11);
        return;
      }
      const p = q.target, origin = q.origin, ox = origin.x - 32, oy = origin.y - 45, crest = 24 + Math.sin(w.time * 6) * 5;
      const band = (colour, width, offset) => {
        b.beginPath(); b.moveTo(ox, oy);
        b.quadraticCurveTo(Math.min(ox, p.x) - 14, oy - crest, p.x - 1, p.y - 27 + offset);
        b.strokeStyle = colour; b.lineWidth = width; b.stroke();
      };
      band('#2a6e9a', 16, 0); band('#69bbd4', 8, -2); band('#c4eced', 2, -5);
      b.strokeStyle = '#bcecf0'; b.lineWidth = 3;
      b.beginPath(); b.ellipse(p.x, p.y - 23, 15, 6, -.15, .15, 5.8); b.stroke();
    };
  } });
  D('s2_friend', { init(e) { e.trail = []; e.stride = 0; e.rad = 12; }, update(e, w, dt) {
    const p = w.player; e.moving = false; if (e.scripted) return;
    if (e.lead && !w.flag('ev_log_line') && U.dist(e, p) < 145) {
      const a = Math.atan2(13.6 * 32 - p.y, 61.5 * 32 - p.x), distance = w.flag('ev_log_walk2') ? 21 : 47;
      const x = p.x + Math.cos(a) * distance, y = p.y + Math.sin(a) * distance;
      const span = Math.hypot(x - e.x, y - e.y);
      if (span > 4) {
        const step = Math.min(span, dt * 118);
        e.dir = U.dir4(x - e.x, y - e.y);
        e.x += (x - e.x) * step / span; e.y += (y - e.y) * step / span;
        e.stride += step; e.moving = true;
      }
      return;
    }
    const l = e.trail[e.trail.length - 1]; if (!l || U.dist(l, p) > 6) e.trail.push({ x: p.x, y: p.y }); if (e.trail.length > 70) e.trail.shift(); const d = U.dist(e, p); if (d > 420) { e.x = p.x; e.y = p.y; e.trail = []; return; }
    if (d > 62 && e.trail.length) { const q = e.trail[0], dd = U.dist(q, e), sp = (d > 110 ? 190 : 122) * dt; if (dd > .5) e.dir = U.dir4(q.x - e.x, q.y - e.y); if (dd <= sp) { e.x = q.x; e.y = q.y; e.trail.shift(); } else { e.x += (q.x - e.x) / dd * sp; e.y += (q.y - e.y) / dd * sp; } e.stride += Math.min(dd, sp); e.moving = true; } else while (e.trail.length > 9) e.trail.shift();
  } });
  D('s2_exhibit', { init(e) {
    if (/effects|plate|clock/.test(e.exhibit)) e.block = { x: e.x - 31, y: e.y - 19, w: 62, h: 17 };
    e.draw = (b, q, w, r) => {
      const x = Math.round(q.x), y = Math.round(q.y);
      const box = (c, dx, dy, sw, sh) => { b.fillStyle = c; b.fillRect(x + dx, y + dy, sw, sh); };
      if (q.exhibit === 'brush') {
        box('#3d3a46', -1, -31, 3, 32); box('#b99b79', 0, -30, 1, 29); box('#ac8c6c', -7, -7, 14, 8); box('#d4ba87', -6, -6, 12, 2); return;
      }
      if (q.exhibit === 'names') {
        box('#343944', -35, -50, 70, 39); box('#b8a695', -34, -49, 68, 37); box('#6d6f74', -31, -46, 62, 31);
        b.fillStyle = '#e0cdb3'; RW.Pixel.scrawl(b, x - 14, y - 43, 28);
        for (let i = 0; i < 3; i++) RW.Pixel.scrawl(b, x - 27, y - 35 + i * 6, 13 + i * 3);
        box('#4d515e', -4, -32, 28, 9);
        if (w.flag('s2_monument_done')) RW.Pixel.scrawl(b, x - 1, y - 30, 22);
        return;
      }
      box('#352b3d', -34, -45, 68, 43); box('#756568', -31, -40, 62, 34);
      box('#423e52', -31, -41, 62, 28); box('#657784', -29, -40, 58, 23);
      box('#9ca4a4', -26, -36, 51, 18); box('#6f8591', -29, -40, 58, 4);
      if (q.exhibit === 'effects') {
        for (const [dx, color] of [[-21, '#5e4747'], [-15, '#8e6351'], [-9, '#c5a578']]) { box(color, dx, -30, 4, 4); box('#4c484d', dx + 1, -29, 1, 1); }
        b.strokeStyle = '#584e55'; b.lineWidth = 1; b.strokeRect(x - 1, y - 30, 6, 5); b.strokeRect(x + 7, y - 30, 6, 5); box('#584e55', 5, -29, 2, 1);
        box('#c6baa6', 18, -34, 3, 11); box('#c6baa6', 16, -35, 7, 5);
      } else if (q.exhibit === 'clock') {
        box('#564956', -12, -34, 22, 15); box('#d7c5a6', -9, -32, 16, 11);
        box('#6d5661', -6, -26, 5, 1); box('#6d5661', -2, -29, 3, 3);
      } else {
        box('#665b61', -25, -34, 31, 11); box('#d8c9ab', -24, -33, 29, 9); box('#c2b5a1', 10, -34, 13, 13);
        b.fillStyle = '#504d58'; RW.Pixel.tiny(b, 'ASSIST', x - 22, y - 31);
      }
      box('#b2c7c3', -31, -42, 62, 2); box('#9ea9ac', -30, -17, 60, 3);
      box('#9b8578', -31, -13, 62, 2); box('#4f4556', -27, -4, 54, 2);
      b.save(); b.beginPath(); b.rect(x - 29, y - 39, 58, 20); b.clip();
      box('rgba(243,247,229,.43)', -27, -39, 49, 1);
      for (const [p,id] of [[w.player,'aaron'],[w.acid,'acid']]) {
        if (p && p.y >= y + 6 && p.y <= y + 51 && Math.abs(p.x - x) < 42) r.sprite(b, id, RW.SPRITES[id].rows.down, 1, x + (p.x - x) * .52, y - 21, { sx: .45, sy: .45, a: .2 });
      }
      b.restore();
    };
  }, usable: (e, w) => /effects|plate|clock/.test(e.exhibit) ? { label: '진열장 살펴보기', r: 22, use: () => w.run('s2_exhibit_view', e) } : null });
  D('s2_wreck_hull', { solid: [-80, -40, 160, 40], init(e) {
    e.floorDraw = (b, q) => {
      const x = Math.round(q.x), y = Math.round(q.y);
      b.fillStyle = 'rgba(20,40,56,.55)';
      b.beginPath(); b.moveTo(x - 169, y - 19); b.lineTo(x + 164, y - 19);
      b.lineTo(x + 120, y + 78); b.lineTo(x - 144, y + 78);
      b.closePath(); b.fill();
    };
    e.draw = (b, q, w, r) => {
      const x = Math.round(q.x), y = Math.round(q.y);
      b.save(); b.translate(x, y); 
      { const hull = RW.PROPS.wreck_hull, sheet = RW.Img.get(hull.src); if (sheet) b.drawImage(RW.Pixel.faded(sheet, hull.rect, .68, hull.src), -hull.anchor[0], -hull.anchor[1]); }
      b.fillStyle = '#374e53'; b.fillRect(-82, -54, 62, 15);
      b.fillStyle = '#8fa19b'; b.fillRect(-80, -53, 59, 1);
      b.fillStyle = '#ccbd99'; b.font = '12px sans-serif'; b.fillText('조이니호', -75, -42);
      b.fillStyle = '#242f3d'; b.fillRect(-11, -28, 37, 24);
      b.fillStyle = '#748384'; b.fillRect(-11, -26, 3, 21); b.fillRect(20, -26, 3, 19);
      const log = w.find('npc', 'log_door');
      if (log?.hullGrip) {
        b.fillStyle = '#283842'; b.fillRect(-36, -21, 35, 11);
        b.fillStyle = '#6f8585'; b.fillRect(-35, -21, 33, 8);
        b.fillStyle = '#a0a89a'; b.fillRect(-34, -21, 31, 2);
        b.fillStyle = '#43535b';
        for (const u of [-33, -19, -6]) b.fillRect(u, -18, 2, 3);
        b.restore(); return;
      }
      const shut = q.shutAt === undefined ? +w.flag('ev_log_shut') : U.clamp((w.time - q.shutAt) / .36, 0, 1);
      const swing = (.46 + Math.sin(w.time * 1.9) * .14) * (1 - shut);
      b.save(); b.translate(-12, -20); b.rotate(swing);
      b.fillStyle = '#283842'; b.fillRect(-12, -1, 25, 14);
      b.fillStyle = '#6f8585'; b.fillRect(-11, -2, 24, 9);
      b.fillStyle = '#a0a89a'; b.fillRect(-10, -2, 22, 2);
      b.restore();
      b.restore();
    };
  } });
  D('s2_taxi', { solid: [-30, -20, 60, 20], init(e) {
    e.draw = (b, q, w, r) => {
      const x = Math.round(q.x), y = Math.round(q.y + Math.sin(w.time * 2.8) * 2), art = RW.PROPS.taxi_sub;
      r.shadow(b, x, Math.round(q.y) + 3, 42, 7, .32);
      b.save(); b.translate(x, y); 
      { const hull = art, sheet = RW.Img.get(hull.src); if (sheet) b.drawImage(RW.Pixel.faded(sheet, hull.rect, .68, hull.src), -hull.anchor[0], -hull.anchor[1]); }
      b.fillStyle = '#344755'; b.fillRect(-17, -33, 38, 14);
      b.fillStyle = '#222a37'; b.fillRect(-15, -32, 34, 12);
      for (const p of [-10, 3, 13]) { b.fillStyle = '#46515b'; b.fillRect(p, -27, 6, 6); }
      if (q.riders) {
        const riders = [['aaron', -14], ...(q.riders.acid ? [['acid', -2]] : []), ...(q.riders.track ? [['track', 10]] : [])];
        for (const [name, px] of riders) {
          const sprite = RW.SPRITES[name], image = sprite && RW.Img.get(sprite.src);
          if (!image) continue;
          const [sw, sh] = sprite.cell, sy = sprite.rows.down * sh + Math.max(0, sprite.anchor[1] - 53);
          b.drawImage(image, sw + Math.round(sw * .31), sy, Math.round(sw * .38), Math.round(sh * .47), px, -32, 11, 12);
        }
      }
      b.fillStyle = 'rgba(81,145,167,.38)'; b.fillRect(-15, -32, 34, 12);
      b.fillStyle = '#a6c3bc'; b.fillRect(-14, -31, 13, 1);
      b.fillStyle = '#d5c37e'; b.fillRect(-17, -34, 38, 2); b.fillRect(-17, -20, 38, 2);
      b.fillStyle = '#59544d'; b.fillRect(-22, -13, 7, 1); b.fillRect(12, -10, 5, 1);
      b.fillStyle = q.departing || Math.floor(w.time * 2) % 7 ? '#e2c98b' : '#887d5e';
      b.fillRect(24, -24, 3, 2); b.fillRect(29, -23, 3, 2);
      if (q.hatch) {
        b.fillStyle = '#32364a'; b.fillRect(-11, -42, 16, 7);
        b.fillStyle = '#c9b875'; b.fillRect(-13, -49, 21, 3);
        b.fillStyle = '#826f58'; b.fillRect(-10, -46, 2, 6);
      }
      if (q.departing) {
        b.fillStyle = '#a2bdbe'; b.fillRect(-33, -21, 2, Math.floor(w.time * 16) % 2 ? 13 : 7);
      }
      b.restore();
    };
  }, usable: e => ({ label: '수중택시', r: 18, use: w => w.run('s2_taxi_ev', e) }) });

  // 감시 렌즈: 노란 원뿔 안에서는 K로 얼굴을 가린다. 들키면 소동
  D('s2_lens', {
    solid: [-8, -8, 16, 8],
    init(e) {
      if (e.path) { e.x = e.path[0][0] * 32; e.y = e.path[0][1] * 32; e.k = 1; e.noblock = true; }
      e.a0 = e.ang; e.see = 0; e.z = e.path ? 10 : 0;
      e.cone = { r: e.r, arc: .9, ang: e.ang, on: true };
      e.draw = (b, q) => {
        const x = Math.round(q.x), y = Math.round(q.y - q.z);
        box(b, x - 9, y - 5, 18, 6, '#394454');
        box(b, x - 4, y - 24, 8, 21, '#76869b'); box(b, x - 3, y - 23, 2, 19, '#bcc8c7');
        box(b, x - 8, y - 35, 16, 13, '#394454'); box(b, x - 6, y - 34, 12, 10, '#627991');
        const dx = Math.round(Math.cos(q.ang) * 8), dy = Math.round(Math.sin(q.ang) * 6);
        box(b, x + dx - 6, y - 30 + dy - 4, 12, 8, '#2b3a50');
        box(b, x + dx - 4, y - 30 + dy - 3, 8, 6, q.see > 0 ? '#d68f61' : q.cone.on ? '#b0d9d5' : '#687487');
        box(b, x + dx - 1, y - 30 + dy - 2, 3, 3, q.cone.on ? '#f1e0a6' : '#57637b');
      };
    },
    update(e, w, dt) {
      if (e.path) { const [x, y] = e.path[e.k], tx = x * 32, ty = y * 32, d = Math.hypot(tx - e.x, ty - e.y); e.ang += U.clamp(U.adiff(e.ang, Math.atan2(ty - e.y, tx - e.x)), -2.4 * dt, 2.4 * dt); if (d < 2) e.k = (e.k + 1) % e.path.length; else if (Math.abs(U.adiff(e.ang, Math.atan2(ty - e.y, tx - e.x))) < .3) { e.x += (tx - e.x) / d * 42 * dt; e.y += (ty - e.y) / d * 42 * dt; } } else e.ang = e.a0 + Math.sin(e.t * .5) * 1.3;
      e.cone.ang = e.ang; e.cone.on = !(w.temp.alarm > 0); const p = w.player; if (!e.cone.on || p.inv > .8) { e.see = 0; return; }
      if (U.dist(e, p) < e.r && Math.abs(U.adiff(e.ang, U.ang(e, p))) < .45 && w.los(e, p) && !p.guard) { if (!e.see) w.sfx('acid_beep', { pitch: 1.4 }); e.see += dt; if (e.see > .55) { e.see = 0; w.run('s2_seen_ev'); } } else e.see = Math.max(0, e.see - dt * 2);
    },
  });

  // 색 문과 스위치, 배의 문
  const passes = (e, w) => e.color ? w.G.flags.s2_tube === e.color : w.test(e.openIf || 'never');
  D('s2_gate', {
    init(e, w) {
      e.open = passes(e, w);
      if (w.map.id === 's2_wreck') {
        e.draw = (b, q) => {
          const vertical = q.gh > q.gw, width = vertical ? 24 : q.gw, height = vertical ? q.gh : 53;
          const left = q.x - width / 2, top = q.y - height;
          const slide = Math.round(q.k * (vertical ? height - 13 : width - 13));
          box(b, left - 3, top - 2, width + 6, 7, '#8b8586');
          box(b, left - 3, top, 5, height, '#6a6870');
          box(b, left + width - 2, top, 5, height, '#6a6870');
          box(b, left, top + 5, vertical ? width : width - slide, vertical ? height - slide - 5 : height - 5, '#666570');
          const n = vertical ? height - slide : width - slide;
          for (let i = 6; i < n; i += 12) {
            const X = vertical ? left + 5 : left + i, Y = vertical ? top + i : top + 11;
            b.fillStyle = '#3c3947'; b.fillRect(X, Y, vertical ? 14 : 2, vertical ? 2 : height - 16);
          }
          b.fillStyle = '#a98779'; b.fillRect(left + 3, top + 3, width - 6, 2);
        };
      } else if (e.color && e.gh > e.gw) {
        e.draw = (b, q) => {
          const x = Math.round(q.x), y = Math.round(q.y), span = q.gh;
          const red = q.color === 'red', edge = red ? '#91615f' : HUE[q.color];
          box(b, x - 10, y - span - 5, 20, span + 7, '#354558');
          box(b, x - 13, y - span - 5, 25, 8, '#677a8c'); box(b, x - 13, y - 5, 25, 8, '#677a8c');
          box(b, x - 8, y - span + 3, 16, span - 6, '#252d3e');
          const panel = Math.round((span - 8) * (1 - q.k));
          if (panel > 1) {
            box(b, x - 8, y - span + 4, 16, panel, edge);
            box(b, x - 6, y - span + 5, 3, Math.max(1, panel - 2), '#b58475');
            for (let i = 9; i < panel; i += 10) box(b, x - 7, y - span + i, 14, 2, '#4d424f');
          }
          box(b, x - 3, y - 2, 6, 3, q.open ? '#9fbfa1' : '#e59669');
        };
      }
      const mk = () => ({ x: e.x - e.gw / 2, y: e.y - e.gh, w: e.gw, h: e.gh, owner: e }); e.mkBlock = mk; if (!e.open) e.block = mk(); e.k = e.open ? 1 : 0; if (e.draw) return; const nm = e.art; paint(e, nm, (b, q) => { const c = HUE[q.color] || '#9aa7b8', v = q.gh > q.gw, n = Math.round((v ? q.gh : q.gw) / 12), up = Math.round(q.k * 30); if (q.k < .98) for (let i = 0; i < n; i++) { const x = v ? q.x - 5 : q.x - q.gw / 2 + i * 12 + 2, y = v ? q.y - q.gh + i * 12 : q.y - 34; box(b, x, y - up, v ? 10 : 7, v ? 24 : 34, i % 2 ? '#6d7a8c' : '#8593a6'); } const pts = v ? [[q.x, q.y - q.gh - 6], [q.x, q.y]] : [[q.x - q.gw / 2, q.y - 38], [q.x + q.gw / 2, q.y - 38]]; for (const [x, y] of pts) box(b, x - 4, y - 4, 8, 8, q.open ? '#e8fff0' : c); }); if (!e.draw) e.draw = (b, q, w2, r) => { if (q.k >= .98) return; const d = RW.PROPS[nm], n = q.gw > d.rect[2] * 1.3 ? Math.ceil(q.gw / d.rect[2]) : 1; const tall = q.gh > q.gw * 1.5 ? Math.max(1, Math.round(q.gh / 34)) : 1; for (let j = tall - 1; j >= 0; j--) for (let i = 0; i < n; i++) r.prop(b, d, Math.round(q.x + (n === 1 ? 0 : (i - (n - 1) / 2) * q.gw / n)), Math.round(q.y - q.k * 26 - j * (q.gh - 30) / Math.max(1, tall - 1 || 1)), 1 - q.k); }; },
    update(e, w, dt) { const o = passes(e, w); if (o !== e.open) { e.open = o; if (o) { w.unblock(e); w.fx('dust', e.x, e.y, { n: 8 }); } else { e.block = w.addBlock(e.mkBlock()); const p = w.player; if (w.blocked(p.x, p.y, p.hw, p.hh, false)) { p.x = p.safe.x; p.y = p.safe.y; } } if (U.dist(e, w.player) < 420) w.sfx('gate_open', { vol: .6 }); } e.k = U.approach(e.k, e.open ? 1 : 0, dt * 3); },
    usable: e => !e.open ? { label: '문 살펴보기', r: Math.max(e.gw, e.gh) / 2 + 2, use: w => RW.sayHint(w, e) } : null,
  });
  const pull = (e, w) => { if (w.G.flags.s2_tube === e.color) { w.sfx('ui_cancel'); return; } w.set('s2_tube', e.color); w.sfx('lever'); w.fx('spark', e.x, e.y - 14, { n: 6 }); const n = { blue: '파란', yellow: '노란', red: '빨간' }[e.color]; w.toast(`${n} 문이 모두 열리고, 다른 색은 닫혔다.`); };
  D('s2_switch', { solid: [-9, -8, 18, 10], init(e) { e.rad = 12; paint(e, 'lever_' + e.color, (b, q, w) => { const on = w.G.flags.s2_tube === q.color; box(b, q.x - 9, q.y - 12, 18, 12, '#56617a'); box(b, q.x - 2 + (on ? 5 : -5), q.y - 30, 4, 20, '#c8cfda'); box(b, q.x - 5 + (on ? 7 : -7), q.y - 37, 10, 9, HUE[q.color]); }); }, usable: (e, w) => w.G.flags.s2_tube === e.color ? null : { label: '레버 당기기', use: q => pull(e, q) }, hit: pull });
  D('s2_step', { init(e) { e.floorDraw = (b, q, w) => {
    const close = U.dist(q, w.player) < 112;
    b.save(); b.translate(Math.round(q.x), Math.round(q.y)); b.rotate(q.angle + Math.PI / 2);
    b.fillStyle = 'rgba(21,70,97,.78)';
    b.fillRect(2, -7, 8, 14); b.fillRect(-9, -3, 7, 7);
    b.fillStyle = close ? '#c4ebf8' : '#83bcd0';
    b.fillRect(3, -6, 6, 6); b.fillRect(4, 1, 4, 5);
    b.fillStyle = 'rgba(163,216,233,.7)';
    b.fillRect(-8, -2, 5, 4);
    if (close && Math.sin(w.time * 5 + q.x / 22) > .2) { b.fillStyle = '#f1fcff'; b.fillRect(4, -6, 3, 1); }
    b.restore();
  }; } });

  // ---- 흡수장치로 다루는 것 ----
  D('s2_drypot', { solid: [-10, -8, 20, 8], suck: suckFor(1.1, (e, w) => { w.set('s2_burrow_open'); w.sfx('secret'); w.fx('dirt', e.x, e.y, { n: 30 }); w.temp.pumping = false; w.reload(); return { kind: 'sand' }; }), usable: () => ({ label: '화분', use: w => w.say([{ who: '', text: '흙이 바싹 말랐다. 손가락을 넣으니 밑에서 따뜻한 바람이 올라온다.' }]) }) });
  D('s2_sand', { init(e) { e.rad = 18; e.block = { x: e.x - e.gw / 2, y: e.y - e.gh, w: e.gw, h: e.gh }; paint(e, 'sand_pile', (b, q) => { const n = Math.ceil(q.gw / 34); for (let i = 0; i < n; i++) { const x = q.x + (i - (n - 1) / 2) * 32; for (let j = 0; j < 22; j++) { const h = Math.round(20 * Math.sqrt(1 - j / 23)); b.fillStyle = j > 14 ? '#e3c98d' : j > 6 ? '#cfae70' : '#a8854f'; b.fillRect(Math.round(x - h), Math.round(q.y - j), h * 2, 1); } } }); }, suck: suckFor(1.2, (e, w) => { w.set(e.id); w.remove(e); w.sfx('rubble'); w.fx('dust', e.x, e.y, { n: 8 }); if (e.id === 's2_sand2') w.add({ kind: 's2_level', x: 49 * 32, y: 23 * 32, art: 'valve_big' }); return { kind: 'sand' }; }), usable: e => ({ label: '모래 더미', r: e.gw / 2 - 12, use: w => w.say([{ who: '', text: w.flag('has_pump') ? '물기 먹은 모래다. 흡수장치로 빨아들일 수 있겠다.' : '물기 먹은 모래가 길을 막았다. 손으로 파면 판 만큼 다시 흘러내린다.' }]) }) });
  D('s2_wheel', {
    solid: [-26, -14, 52, 14],
    init(e, w) {
      e.rad = 30; e.on = w.flag('s2_wheel');
      e.n = e.on ? 3 : Math.min(2, w.G.flags.s2_wheel_water || 0); e.spin = e.n * PI * 2 / 3;
      e.draw = (b, q, w) => {
        const x = Math.round(q.x), y = Math.round(q.y - 32);
        box(b, x - 30, y - 8, 60, 15, '#625966');
        box(b, x - 7, y + 4, 14, 28, '#6d626b');
        b.save(); b.translate(x, y); b.rotate(q.spin);
        b.strokeStyle = '#332d3a'; b.lineWidth = 8; b.beginPath(); b.arc(0, 0, 25, 0, PI * 2); b.stroke();
        b.strokeStyle = '#9e826f'; b.lineWidth = 4; b.beginPath(); b.arc(0, 0, 25, 0, PI * 2); b.stroke();
        for (let i = 0; i < 6; i++) {
          b.save(); b.rotate(i * PI / 3);
          box(b, -3, -24, 6, 22, '#8b6d60'); box(b, -7, -30, 14, 9, '#a2866e');
          b.fillStyle = '#594955'; b.fillRect(-5, -29, 10, 4); b.restore();
        }
        box(b, -5, -5, 10, 10, '#8f9398'); b.restore();
        const wet = w.time - (q.wetAt ?? -9);
        if (wet < .8) for (let i = 0; i < 5; i++) {
          b.fillStyle = i % 2 ? '#9fd9ee' : '#517f9d';
          b.fillRect(x - 22 + i * 9, y + 9 + Math.round((wet * (33 + i * 7)) % 25), 2, 3);
        }
      };
    },
    update(e, w, dt) { e.spin = U.approach(e.spin, e.n * PI * 2 / 3, dt * 4.3); },
    soak(e, w, shot) {
      if (e.on || shot.load.kind === 'sand') return;
      e.wetAt = w.time; w.G.flags.s2_wheel_water = ++e.n;
      w.sfx('creak', { pitch: .7 + e.n * .2 }); w.kick(2);
      w.toast('물 바퀴 ' + e.n + '/3'); w.autosave = true;
      if (e.n >= 3) { e.on = true; w.run('s2_wheel_ev', e); }
    },
    usable: e => e.on ? null : { label: '물 바퀴', r: 14, use: w => w.say([{ who: '', text: '물문을 여는 바퀴다. 물을 끼얹으면 물받이가 돌아간다. (' + e.n + '/3)' }]) }
  });
  D('s2_donut', { init(e, w) { if (w.flag(e.id)) e.gone = true; e.y0 = e.y; }, update(e) { e.z = 40 + Math.sin(e.t * 1.6) * 6; }, suck: suckFor(.7, (e, w) => { w.set(e.id); e.gone = true; const count = [1, 2, 3].filter(i => w.flag('s2_donut' + i)).length; w.toast('떠다니던 도넛 ' + count + '/3', 'tube_donut'); return { kind: 'water' }; }) });
  D('s2_puddle', { init(e) { e.rad = 20; e.floorDraw = (b, q) => { b.fillStyle = 'rgba(70,150,215,.62)'; b.beginPath(); b.ellipse(Math.round(q.x), Math.round(q.y), 25, 15, 0, 0, 7); b.fill(); b.fillStyle = 'rgba(200,238,255,.55)'; b.fillRect(Math.round(q.x) - 11, Math.round(q.y) - 6, 13, 2); b.fillRect(Math.round(q.x) + 2, Math.round(q.y) + 4, 8, 2); }; }, suck: suckFor(.5, e => { e.gone = true; return { kind: 'puddle' }; }) });
  D('s2_window', {
    init(e) {
      e.rad = 16;
      e.draw = (b, q, w) => {
        const x = Math.round(q.x), y = Math.round(q.y - 42);
        b.fillStyle = '#353443'; b.fillRect(x - 15, y - 12, 30, 27);
        b.fillStyle = '#998d87'; b.fillRect(x - 12, y - 13, 24, 26);
        b.fillStyle = '#496676'; b.fillRect(x - 9, y - 9, 18, 18);
        b.fillStyle = '#bac7bd'; b.fillRect(x - 6, y - 6, 8, 2);
        b.fillStyle = '#2b3a4b'; b.fillRect(x + 7, y + 2, 5, 8);
        if (w.flag('s2_key_found')) {
          b.fillStyle = '#c8a568'; b.fillRect(x + 9, y + 12, 4, 5);
          if (q.unlockAt) {
            const lift = Math.round(Math.sin(Math.min(1, (w.time - q.unlockAt) / .7) * PI) * 4);
            b.fillStyle = '#e6c388'; b.fillRect(x + 10, y + 11 - lift, 11, 3);
          }
          return;
        }
        const progress = Math.max(q.sk || 0, q.assisted || 0) / 3;
        const sway = Math.round(Math.sin(w.time * (3 + 10 * progress)) * progress * 4);
        const keyX = x + Math.round(progress * 12), keyY = y + 2 + sway;
        b.fillStyle = '#b59a69'; b.fillRect(keyX - 3, keyY - 4, 5, 5);
        b.fillStyle = '#614e4a'; b.fillRect(keyX - 2, keyY - 3, 2, 2);
        b.fillStyle = '#e6c388'; b.fillRect(keyX - 1, keyY, 3, 7);
        b.fillRect(keyX + 1, keyY + 4, 3, 2);
      };
    },
    suck: suckFor(3, (e, w) => {
      if (!w.flag('s2_key_found')) RW.S2.wreckKey(w);
      return { kind: 'water' };
    }),
    update(e, w) {
      const on = !w.flag('s2_key_found') && e.sk > 0 && w.time - e.skT < .1;
      if (on) w.temp.hint = '열쇠가 딸려 온다 ' + Math.min(100, Math.round(e.sk / 3 * 100)) + '%';
      else if (e.was) w.temp.hint = null;
      e.was = on;
    },
    usable: (e, w) => ({ label: w.flag('s2_key_found') ? '214호 열쇠 돌리기' : '214호 창', r: 26,
      use: () => w.run('s2_window_ev', e) }),
  });

  // ---- 배 안 ----
  D('s2_table', { init(e) { e.x0 = e.x; e.y0 = e.y; e.rad = 18; }, update(e, w, dt) { const low = w.flag('wreck_low'); if (!low) { const a = e.t * .55 + e.ph; e.x = e.x0 + Math.cos(a) * 70; e.y = e.y0 + Math.sin(a) * 26; e.z = 4 + Math.sin(e.t * 2) * 2; } else e.z = 0; const p = w.player, d = U.dist(e, p); if (d < 26 && p.z < 10 && d > .1) w.move(p, (p.x - e.x) / d * 90 * dt, (p.y - e.y) / d * 90 * dt, { pits: true }); } });
  D('s2_pumpbox', { solid: [-14, -16, 28, 16], init(e, w) { e.open = w.flag('has_pump'); e.art = e.open ? 'chest_open' : 'crate'; }, usable: (e, w) => e.open ? null : { label: '짐 상자 열기', use: () => { e.open = true; e.art = 'chest_open'; w.run('s2_pump_ev'); void w; } } });
  D('s2_level', { solid: [-14, -12, 28, 14], usable: (e, w) => ({ label: w && w.flag && w.flag('wreck_low') ? '수위 밸브: 물 채우기' : '수위 밸브: 물 빼기', r: 6, use: w => w.run('s2_level_ev', e) }) });
  // 미는 상자: 붙어서 걸으면 밀린다. 발판에 닿으면 고정된다
  D('s2_push', { init(e) { e.x0 = e.x; e.y0 = e.y; e.rad = 14; e.hw = 13; e.hh = 9; e.block = { x: e.x - 14, y: e.y - 18, w: 28, h: 18 }; e.push = 0; },
    update(e, w, dt) {
      const p = w.player, on = p.pushed && p.pushed.owner === e && p.moving; e.off = on ? 0 : (e.off || 0) + dt; /* 한 걸음 떼는 사이에 힘이 빠지지 않게 */ if (on) e.push += dt; else if (e.off > .15) e.push = 0; if (on && e.push > .12) { const v = U.dirVec(U.dir4(Math.cos(p.aim), Math.sin(p.aim))), q = { x: e.x, y: e.y - 9, hw: 13, hh: 8 }; w.delBlock(e.block); const s = 84 * dt; if (!w.blocked(q.x + v[0] * (s + 1), q.y + v[1] * (s + 1), 13, 8, true, e)) { e.x += v[0] * s; e.y += v[1] * s; if (Math.floor(e.push * 4) !== Math.floor((e.push - dt) * 4)) w.sfx('grind', { vol: .5 }); } e.block.x = e.x - 14; e.block.y = e.y - 18; w.addBlock(e.block); }
      if (Math.abs(e.x - e.tx * 32) < 9 && Math.abs(e.y - e.ty * 32) < 15) { w.sfx('clunk'); w.kick(4); w.set('wreck_hatch'); w.run('s2_hatch_ev'); e.x = e.tx * 32; w.remove(e); w.add({ kind: 's2_deco', x: e.x, y: e.ty * 32, art: 'ship_crate', block: { x: e.x - 14, y: e.ty * 32 - 18, w: 28, h: 18 } }); }
    }, usable: e => Math.hypot(e.x - e.x0, e.y - e.y0) > 40 ? { label: '상자 되돌리기', use: w => { w.delBlock(e.block); e.x = e.x0; e.y = e.y0; e.block.x = e.x - 14; e.block.y = e.y - 18; w.addBlock(e.block); w.sfx('grind'); } } : null });
  D('s2_vest', { init(e, w) { if (w.flag('s2_' + e.id)) e.gone = true; }, usable: e => ({ label: '구명조끼 줍기', use: w => { w.set('s2_' + e.id); e.gone = true; const n = ['vest1', 'vest2', 'vest3', 'vest4'].filter(i => w.flag('s2_' + i)).length; w.sfx('pickup'); w.toast(`구명조끼 ${n}/4 · ${w.flag('s2_vest_asked') ? '레스쿠드가 찾던 것이다' : '조이니호 것이다. 누군가 아직 세고 있을지도 모른다'}`); } }) });

  // ---- 바다와 광장 ----
  D('s2_air', { init(e) { e.rad = 20; }, update(e, w) { if (Math.floor(e.t * 3) !== Math.floor((e.t - RW.DT) * 3)) w.fx('bubble', e.x, e.y - 10); const p = w.player; if (U.dist(e, p) < 44) { w.temp.airSpot = { x: p.x, y: p.y }; if (w.temp.air !== undefined && w.temp.air < .97) { w.temp.air = 1; w.temp.gasp = false; w.sfx('heal', { vol: .5 }); w.fx('heal', p.x, p.y - 16); } } } });
  D('s2_whirl', { init(e) { e.rad = 40; e.floorDraw = (b, q, w) => { b.strokeStyle = 'rgba(190,235,255,.5)'; b.lineWidth = 3; for (let i = 0; i < 5; i++) { const r = 18 + i * 19, a = w.time * (3.4 - i * .4) + i; b.beginPath(); b.ellipse(q.x, q.y, r, r * .8, 0, a, a + 4.2); b.stroke(); } }; }, update(e, w, dt) { if (w.flag('repaired_dolphit_antbee') || w.flag('broke_dolphit_antbee')) { e.gone = true; return; } const p = w.player, d = U.dist(e, p); if (d < 112 && d > 1) { const a = U.ang(e, p), k = 330 * (1 - d / 130); w.move(p, (Math.cos(a) * k - Math.sin(a) * 70) * dt, (Math.sin(a) * k + Math.cos(a) * 70) * dt, { pits: true }); if (!w.temp.whirl) { w.temp.whirl = true; w.toast('소용돌이가 밀어낸다. 누군가 이 물을 계속 돌리고 있다.'); } } } });
  // 유리 밑의 그림자: 반 박자 늦게 따라온다. 동쪽 끝까지 데려가면 멈춘다
  D('s2_plaza_sea', { init(e) { e.floorDraw = (b, q, w) => {
    b.save();
    b.beginPath(); b.rect(16 * 32, 10 * 32, 24 * 32, 14 * 32); b.clip();
    for (let i = 0; i < 12; i++) {
      const x = 470 + (w.time * 38 + i * 23) % 860;
      const y = q.y + (i % 4) * 9 + Math.round(Math.sin(w.time + i) * 7);
      b.fillStyle = i % 3 ? 'rgba(15,56,85,.45)' : 'rgba(145,215,227,.58)';
      b.fillRect(x, y, 9, 4); b.fillRect(x + 2, y - 1, 5, 6);
      b.fillRect(x - 4, y - 1, 2, 6); b.fillRect(x - 2, y, 2, 4);
    }
    b.restore();
    const elapsed = w.temp.plazaArrival === undefined ? -1 : w.time - w.temp.plazaArrival;
    if (elapsed < 0 || elapsed > 6) return;
    const x = Math.round(q.x - 300 + elapsed * 105), y = q.y - 164;
    b.save();
    b.fillStyle = 'rgba(13,31,64,.36)';
    b.beginPath(); b.moveTo(x - 110, y - 13); b.lineTo(x + 85, y - 13);
    b.lineTo(x + 120, y + 3); b.lineTo(x + 77, y + 19); b.lineTo(x - 83, y + 19);
    b.lineTo(x - 114, y + 5); b.closePath(); b.fill();
    b.fillRect(x - 15, y + 12, 10, 15);
    b.restore();
  }; } });
  D('s2_shadow', { init(e, w) { if (w.flag('egg3')) e.gone = true; e.h = []; e.on = false; e.floorDraw = (b, q) => { if (!q.on) return; b.globalAlpha = .34; b.fillStyle = '#0a1c38'; b.beginPath(); b.ellipse(Math.round(q.x) + 3, Math.round(q.y) + 12, 10, 5, 0, 0, 7); b.fill(); b.fillRect(Math.round(q.x) - 4, Math.round(q.y) - 14, 14, 24); b.beginPath(); b.arc(Math.round(q.x) + 3, Math.round(q.y) - 19, 8, 0, 7); b.fill(); b.globalAlpha = 1; }; },
    update(e, w, dt) { const p = w.player, gl = S2.ground(w, p.x, p.y) === 'glass_sea'; e.h.push({ x: p.x, y: p.y, g: gl }); if (e.h.length > 32) e.h.shift(); const q = e.h[0]; e.on = q.g || e.still > 0; if (q.g) { e.x = q.x; e.y = q.y; } const end = e.x > 38.6 * 32; e.still = end && U.dist(e, p) < 60 ? (e.still || 0) + dt : 0; if (e.on && !w.flag('s2_shadow_seen') && w.flag('met_track') && e.t > 3 && !w.hostile()) { w.set('s2_shadow_seen'); w.say('s2_shadow'); } },
    usable: e => e.still > 1 ? { label: '유리에 손 대기', r: 20, use: w => w.run('s2_shadow_ev', e) } : null });
  D('s2_whale', { init(e) { e.draw = (b, q) => { const x = Math.round(q.x), y = Math.round(q.y); b.save(); b.beginPath(); b.rect(2 * 32, 2 * 32 + 6, 20 * 32, 46); b.clip(); b.fillStyle = '#27466e'; b.beginPath(); b.ellipse(x, y, 210, 60, 0, 0, 7); b.fill(); b.fillStyle = '#38608f'; b.beginPath(); b.ellipse(x - 20, y - 16, 170, 34, 0, 0, 7); b.fill(); b.fillStyle = '#0d1830'; b.beginPath(); b.arc(x - 120, y + 2, 13, 0, 7); b.fill(); b.fillStyle = '#e8f4ff'; b.fillRect(x - 124, y - 4, 4, 4); b.restore(); }; } });
  D('s2_cabin_desk_details', { init(e) {
    e.draw = (b, q, w, render) => {
      render.prop(b, RW.PROPS.reason_paper, q.x - 15, q.y - 25);
      if (!w.flag('plate_done')) render.prop(b, RW.PROPS.item_memory_plate, q.x + 14, q.y - 17);
      box(b, q.x + 5, q.y - 44, 17, 13, '#d1b995');
      b.fillStyle = '#65475d'; b.fillRect(q.x + 7, q.y - 42, 13, 8);
      b.fillStyle = '#d3aa81'; b.fillRect(q.x + 9, q.y - 41, 3, 5);
      b.fillStyle = '#8db5bd'; b.fillRect(q.x + 14, q.y - 39, 4, 4);
    };
  } });
  D('s2_service_bed', { init(e) { e.draw = (b, q) => {
    const x = Math.round(q.x), y = Math.round(q.y);
    b.fillStyle = '#2a2b3f'; b.fillRect(x - 35, y - 23, 70, 23);
    b.fillStyle = '#435663'; b.fillRect(x - 33, y - 20, 66, 15);
    b.fillStyle = '#a3bdba'; b.fillRect(x - 31, y - 25, 62, 9);
    b.fillStyle = '#759393'; b.fillRect(x - 31, y - 16, 62, 5);
    b.fillStyle = '#d2d8c1'; b.fillRect(x - 28, y - 23, 17, 5);
    b.fillStyle = '#98a7a4'; b.fillRect(x - 31, y - 5, 4, 6); b.fillRect(x + 26, y - 5, 4, 6);
  }; } });
  D('s2_acid_down', { init(e) {
    e.rad = 14;
    if (e.id === 'acid_down' || e.id === 'acid_table') e.tilt = 1.45;
    e.draw = (b, q, w, r) => {
      r.sprite(b, 'acid_off', 0, q.lit ? 1 : 0, q.x, q.y, { flash: q.flash > 0 ? .5 : 0, rot: q.tilt || 0, pivot: 12 });
      if (typeof q.insert === 'number') {
        const x = Math.round(q.x - 17 + q.insert * 14), y = Math.round(q.y - 20);
        b.fillStyle = '#383244'; b.fillRect(x - 6, y - 4, 13, 8);
        b.fillStyle = '#9fb799'; b.fillRect(x - 5, y - 3, 11, 6);
        b.fillStyle = '#cead6a'; b.fillRect(x + 2, y - 2, 1, 4); b.fillRect(x + 4, y - 2, 1, 4);
      }
    };
  } });
  D('s2_cabin_detail', { init(e) {
    if (e.cabin === 'walls') {
      e.floorDraw = (b, q) => {
        const x = Math.round(q.x), y = Math.round(q.y);
        box(b, x - 166, y - 84, 332, 166, '#263843');
        box(b, x - 148, y - 104, 296, 204, '#334952');
        box(b, x - 124, y - 115, 248, 225, '#3b5257');
        box(b, x - 115, y - 111, 230, 217, '#40575d');
        box(b, x - 154, y - 29, 308, 102, '#5e625e');
        box(b, x - 144, y - 14, 288, 78, '#71716a');
        box(b, x - 105, y + 56, 210, 47, '#68645f');
        box(b, x - 151, y - 55, 302, 3, '#a49177'); box(b, x - 151, y - 42, 302, 3, '#8f7d6d');
        box(b, x - 113, y + 68, 226, 5, '#4a4e50');
        for (let i = -4; i <= 4; i++) { box(b, x + i * 30, y + 5, 1, 40, '#57585a'); box(b, x + i * 31 - 8, y - 53, 3, 3, '#c2aa87'); }
      };
      return;
    }
    e.draw = (b, q, w) => {
      const x = Math.round(q.x), y = Math.round(q.y);
      if (q.cabin === 'window') {
        b.fillStyle = '#2a313e'; b.beginPath(); b.ellipse(x, y - 28, 70, 42, 0, 0, PI * 2); b.fill();
        b.fillStyle = '#82908b'; b.beginPath(); b.ellipse(x, y - 28, 65, 39, 0, 0, PI * 2); b.fill();
        b.save(); b.beginPath(); b.ellipse(x, y - 28, 59, 34, 0, 0, PI * 2); b.clip();
        box(b, x - 60, y - 65, 120, 75, '#1d4661'); box(b, x - 60, y - 22, 120, 35, '#204057');
        for (let i = 0; i < 10; i++) {
          const px = x + 62 - (i * 45 + w.time * (29 + 2 * i)) % 131, py = y - 57 + (i * 19) % 57;
          if (i % 3 === 0) { box(b, px, py, 11, 3, '#31566e'); box(b, px + 8, py - 1, 4, 5, '#395f70'); }
          else box(b, px, py, 2, 2, '#729598');
        }
        box(b, x - 45, y - 51, 42, 1, '#7099a9'); box(b, x - 51, y - 48, 27, 1, '#50768c');
        b.restore();
        for (const side of [-1, 1]) for (const dy of [-53, -29, -5]) box(b, x + side * (dy === -29 ? 65 : 47), y + dy, 3, 3, '#cec3a3');
      } else if (q.cabin === 'helm') {
        box(b, x - 17, y - 44, 54, 32, '#333843'); box(b, x - 15, y - 42, 50, 23, '#6e716b');
        box(b, x - 11, y - 38, 15, 11, '#364e59'); box(b, x - 9, y - 37, 11, 2, '#a3bda5');
        for (const [i, c] of ['#d3a564', '#8da8ac', '#cf806b'].entries()) box(b, x + 7 + i * 8, y - 33, 4, 4, c);
        const t = w.temp.logHandle ? Math.round(Math.sin(w.time * 13) * 2) : 0;
        box(b, x + 20, y - 31, 3, 15, '#373340'); box(b, x + 17 + t, y - 32, 9, 4, '#d8c2a0');
        if (w.temp.logHandle) box(b, x + 17 + t, y - 35, 8, 3, '#a39383');
      } else {
        const old = q.seat === 'old', color = old ? '#746b61' : '#a78365';
        box(b, x - 17, y - 32, 34, 33, '#3d3640'); box(b, x - 14, y - 30, 28, 27, color);
        box(b, x - 12, y - 28, 24, 3, old ? '#a19583' : '#c7a985');
        box(b, x - 17, y - 8, 34, 5, '#625655');
        if (!old) { box(b, x - 11, y - 24, 2, 2, '#e1cbb0'); box(b, x + 9, y - 24, 2, 2, '#e1cbb0'); }
      }
    };
  } });
  D('s2_sub', { solid: [-60, -30, 120, 30], init(e) {
    e.draw = (b, q, w, r) => {
      const x = Math.round(q.x), y = Math.round(q.y + Math.sin(w.time * 2) * 2 + (q.sinking || 0) * 38);
      b.save(); b.translate(x,y);
      const alpha = q.sinking ? 1 - q.sinking * .75 : 1;
      b.globalAlpha = alpha;
      r.prop(b, RW.PROPS.submarine, 0, 0);
      for (const [i, px] of [-32, -10, 12, 34].entries()) {
        b.fillStyle = '#5c7569'; b.fillRect(px - 4, -44, 10, 8);
        b.fillStyle = '#2a4350'; b.fillRect(px - 3, -43, 8, 6);
        const id = q.riders?.[i];
        if (id) {
          b.save(); b.beginPath(); b.rect(px - 3, -43, 8, 6); b.clip();
          const s = RW.SPRITES[id]; r.sprite(b, id, s.rows.down, 1, px + 1, -37, { sx: .15, sy: .15, a: alpha * .8 });
          b.restore();
        }
        b.fillStyle = '#7aa6ad'; b.fillRect(px - 2, -42, 5, 1);
      }
      b.fillStyle = 'rgba(62,112,136,.48)'; b.fillRect(-67, -12, 141, 14);
      b.fillStyle = 'rgba(132,199,204,.58)';
      for (let i = 0; i < 6; i++) b.fillRect(-75 + i * 25, -12 + Math.round(Math.sin(w.time * 3 + i) * 2), 12, 1);
      if (q.hatch) {
        b.fillStyle = '#2e3742'; b.fillRect(-17, -70, 18, 8);
        b.fillStyle = '#788f7a'; b.fillRect(-21, -78, 24, 3);
        b.fillRect(-17, -76, 2, 8);
      }
      b.restore();
    };
  }, usable: e => ({ label: e.boardReady ? '뚜껑으로 내려간다' : '잠수함', r: e.boardReady ? 10 : 44, use: w => w.run('s2_sub_ev', e) }) });
  D('s2_vending', { solid: [-16, -14, 32, 14], usable: () => ({ label: '자동판매기', r: 6, use: w => w.run('s2_vending_ev') }) });
  void S;
})(globalThis);
