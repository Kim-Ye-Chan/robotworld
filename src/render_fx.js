// 효과 그리기: 입자, 공격 예고, 베기, 빛과 어둠. 게임 규칙에는 영향을 주지 않는다.
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, VW = 640, VH = 360, R = Math.random, PI = Math.PI;
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d'); };
  const COL = { dirt: ['#6b4a34', '#8a6243', '#4d3329', '#a57b52'], dust: ['#b8a488', '#94826c', '#d2c3a4'], spark: ['#fff3b0', '#ffd257', '#ff9a3c'], leaves: ['#5f9a4a', '#3f7440', '#8fbf5a', '#2f5a38'], wood: ['#a8733f', '#7c4f2c', '#c9995c'], rock: ['#8d8792', '#6a6472', '#b1aab5'], green: ['#9df0a8', '#d8ffd0', '#5fd88a'], blue: ['#9fdcff', '#d6f3ff', '#5fb4e8'], white: ['#ffffff', '#e8f0ff'] };
  const glows = new Map();
  function glow(color) { let c = glows.get(color); if (!c) { const x = mk(128, 128), q = x.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, color); q.addColorStop(.35, color + '99'); q.addColorStop(1, color + '00'); x.fillStyle = q; x.fillRect(0, 0, 128, 128); c = x.canvas; glows.set(color, c); } return c; }

  class Fx {
    constructor(r) { this.r = r; this.reset(); }
    reset() { this.parts = []; this.anims = []; this.pops = []; this.rings = []; this.dark = this.dark || null; }
    part(x, y, col, o = {}) { if (this.parts.length > 420) this.parts.shift(); const a = o.a === undefined ? R() * 2 * PI : o.a, v = o.v === undefined ? 30 + R() * 70 : o.v; this.parts.push(Object.assign({ x, y, z: 0, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .6, vz: 40 + R() * 80, g: 260, t: 0, life: .35 + R() * .4, s: R() < .35 ? 3 : 2, c: col[Math.floor(R() * col.length)] }, o.set)); }
    burst(n, x, y, col, o) { for (let i = 0; i < n; i++) this.part(x, y, col, o); }
    anim(name, x, y, o = {}) { const f = RW.FX[name]; if (f) this.anims.push(Object.assign({ f, x, y, t: 0, dur: f.frames * .055 }, o)); }
    ring(x, y, color, r1, dur = .4, w = 2) { this.rings.push({ x, y, color, r1, dur, w, t: 0 }); }
    // World가 내보낸 사건 하나를 그림으로 바꾼다
    event(e, w) {
      if (e.battle) return; // 전투 화면의 사건은 필드에 그리지 않는다
      if (e.pop !== undefined) { this.pops.push({ text: e.pop, x: e.x + (R() * 8 - 4), y: e.y, color: e.color, t: 0 }); return; }
      if (e.swing) { const p = w.player, up = RW.State.isUpgraded(w.G); this.anims.push({ f: RW.FX[up || e.second ? 'slash_power' : 'slash'], follow: p, x: 0, y: -22, rot: e.ang, flip: !!e.second, t: -.03, dur: .17 }); return; }
      if (e.skill) { this.anims.push({ f: RW.FX.slash_power, x: e.x, y: e.y - 20, rot: e.ang || 0, t: 0, dur: .24 }); this.ring(e.x, e.y - 8, '#ffb060', 62, .35, 3); return; }
      const { x, y } = e, n = e.n || 0; if (x === undefined) return;
      switch (e.fx) {
        case 'spark': this.burst(n || 6, x, y, COL.spark, { set: { vz: 30 + R() * 60 } }); if (n >= 8) this.anim('spark', x, y); break;
        case 'hit': this.anim('hit', x, y); this.burst(6, x, y, COL.white); break;
        case 'parry': this.anim('block', x, y); this.ring(x, y, '#bfe6ff', 34, .3); this.burst(10, x, y, COL.blue, { v: 90 }); break;
        case 'step': if (/grass/.test(e.tile)) this.burst(/tall/.test(e.tile) ? 3 : 1, x, y - 2, COL.leaves, { v: 20 }); else if (R() < .6) this.part(x, y, COL.dust, { v: 12, set: { vz: 18, life: .25 } }); break;
        case 'dust': if (n >= 5) this.anim('dust', x, y); this.burst(Math.min(n || 2, 8), x, y - 1, COL.dust, { v: 26, set: { vz: 20 + R() * 20, g: 90 } }); break;
        case 'dirt': this.burst(Math.min(n || 8, 36), x, y, COL.dirt, { set: { vz: 60 + R() * 110 } }); if (n >= 14) this.anim('dust', x, y); if (n >= 30) this.anim('shock', x, y, { dur: .4 }); break;
        case 'wood': this.burst(n || 8, x, y, COL.wood); break;
        case 'leaves': this.burst(n || 10, x, y, COL.leaves, { v: 60, set: { g: 120 } }); break;
        case 'rockhit': this.burst(n || 12, x, y, COL.rock, { v: 100 }); this.anim('smoke', x, y); break;
        case 'explode': for (let i = 0; i < 4; i++) this.anim('smoke', x + R() * 30 - 15, y + R() * 24 - 12, { t: -i * .07 }); this.anim('hit', x, y); this.burst(18, x, y, COL.spark, { v: 110 }); this.burst(12, x, y, COL.rock, { v: 90 }); break;
        case 'expose': this.anim('spark', x, y); this.burst(12, x, y, COL.spark, { v: 70 }); this.ring(x, y, '#ffe27a', 30, .45); break;
        case 'repaired': this.anim('repair', x, y); this.ring(x, y, '#a6ffc0', 46, .6); this.ring(x, y, '#e8fff0', 30, .45); this.burst(22, x, y, COL.green, { v: 70, set: { g: 40, life: .9 } }); break;
        case 'heal': this.burst(12, x, y + 10, COL.green, { v: 26, set: { g: -40, vz: 20, life: .8 } }); break;
        case 'slow': this.ring(x, y, '#8fd0ff', 190, .7, 3); this.ring(x, y, '#d6f3ff', 120, .5); break;
        case 'mound': this.part(x, y, COL.dirt, { v: 0, set: { vz: 0, g: 0, life: .9, s: 6 } }); this.part(x + 5, y - 1, COL.dirt, { v: 0, set: { vz: 0, g: 0, life: .8, s: 5 } }); this.burst(3, x, y, COL.dirt, { v: 20 }); break;
        case 'note': this.pops.push({ text: '♪', x, y, color: '#ffe9a8', t: 0 }); break;
        case 'open': this.ring(x, y, '#ffe9a8', 26, .4); this.burst(10, x, y, COL.spark, { set: { g: 60, life: .8 } }); break;
        case 'ring': for (let i = 0; i < 3; i++) this.rings.push({ x, y, color: '#ffe2b0', r1: 104, dur: .35 + i * .08, w: 2, t: -i * .05, ang: e.ang, arc: 1.15 }); break;
        case 'suck': this.parts.push({ x, y, z: 0, sx: x, sy: y, tx: e.tx, ty: e.ty, t: 0, life: .55, s: 3, c: COL.dirt[Math.floor(R() * 4)] }); break;
        case 'splash': this.anim('splash', x, y); this.burst(10, x, y, COL.blue); break;
        case 'web': this.ring(x, y, '#f4f4ff', 26, .8); this.burst(12, x, y, COL.white, { v: 40 }); break;
        default: if (e.fx) this.burst(6, x, y, COL.dust);
      }
    }
    // 바닥에 그리는 예고
    floor(b, w) {
      for (const h of w.hazards) {
        const wm = h.warnMax || .01, k = h.warn > 0 ? U.clamp(1 - h.warn / wm, 0, 1) : 1, on = h.warn <= 0, c = h.dmg === 0 ? '255,226,130' : h.jumpable ? '110,214,255' : '255,92,58';
        const fill = a => { b.fillStyle = `rgba(${c},${a})`; b.fill(); }, line = (a, lw = 1.5) => { b.strokeStyle = `rgba(${c},${a})`; b.lineWidth = lw; b.stroke(); }, E = (r) => { b.beginPath(); b.ellipse(Math.round(h.x), Math.round(h.y), Math.max(1, r), Math.max(1, r / 1.25), 0, 0, 2 * PI); };
        if (h.shape === 'circle') { if (/fist|rock|arm_throw|bread/.test(h.kind || '')) { b.globalAlpha = .2 + .35 * k; b.fillStyle = '#150a1e'; E(h.r * (.35 + .5 * k)); b.fill(); b.globalAlpha = 1; } E(h.r); fill(on ? .55 : .14); line(on ? 1 : .55 + .35 * k); if (!on) { E(h.r * k); fill(.2); } }
        else if (h.shape === 'ring') { if (h.warn > .1) continue; E(h.r); line(.85, h.w || 10); E(h.r); b.strokeStyle = 'rgba(255,255,255,.7)'; b.lineWidth = 2; b.stroke(); }
        else if (h.shape === 'line' && h.kind === 'jet' && h.src?.id === 'fin') {
          const dx = h.x2 - h.x, dy = h.y2 - h.y, l = Math.hypot(dx, dy);
          b.save(); b.translate(h.x, h.y); b.rotate(Math.atan2(dy, dx));
          if (on) {
            b.beginPath(); b.moveTo(0, -2); b.lineTo(l, -6); b.lineTo(l, 6); b.lineTo(0, 2); b.closePath();
            b.fillStyle = '#427f9f'; b.fill();
            b.fillStyle = '#7fb9cd'; b.fillRect(0, -1, l, 3);
            const streak = w.time * 180 % 19;
            b.fillStyle = '#c9e2e4';
            for (let x = streak; x <= l - 8; x += 19) b.fillRect(x, -2, 7, 1);
            b.fillStyle = '#98cfde'; b.fillRect(l - 4, -8, 9, 16); b.fillRect(l - 9, -9, 3, 18);
          } else {
            b.strokeStyle = '#9cbfd2'; b.lineWidth = 1;
            b.setLineDash([4, 4]); b.strokeRect(0, -h.w / 2, l, h.w);
            b.setLineDash([]); b.fillStyle = 'rgba(113,171,198,.26)';
            b.fillRect(0, -h.w / 2, l * k, h.w);
          }
          b.restore();
        }
        else if (h.shape === 'line') { const a = Math.atan2(h.y2 - h.y, h.x2 - h.x), l = Math.hypot(h.x2 - h.x, h.y2 - h.y); b.save(); b.translate(h.x, h.y); b.rotate(a); b.beginPath(); b.rect(0, -h.w / 2, l, h.w); fill(on ? .4 : .13); line(on ? .9 : .5 + .3 * k); if (!on) { b.beginPath(); b.rect(0, -h.w / 2, l * k, h.w); fill(.2); } b.restore(); if (on && h.kind === 'root') for (let i = 6; i < l; i += 15) this.thorn(b, h.x + Math.cos(a) * i, h.y + Math.sin(a) * i, 12 + (i * 7) % 9, '#7a5a3a', '#4f7a3c'); if (on && h.kind === 'web') { b.strokeStyle = '#f2f4ff'; b.lineWidth = 2; for (const q of [-5, 0, 5]) { b.beginPath(); b.moveTo(h.x, h.y - 14); b.lineTo(h.x2 - Math.sin(a) * q, h.y2 + Math.cos(a) * q); b.stroke(); } } }
        else if (h.shape === 'arc') { const P = r => { b.beginPath(); b.moveTo(h.x, h.y); b.arc(h.x, h.y, Math.max(1, r), h.ang - h.arc / 2, h.ang + h.arc / 2); b.closePath(); }; P(h.r); fill(on ? .45 : .14); line(on ? .9 : .6); if (!on) { P(h.r * k); fill(.2); } }
        if (on && h.shape === 'circle' && (h.kind === 'root' || h.kind === 'spike')) for (let i = 0; i < 7; i++) { const a = i * .9 + 1, r = i ? h.r * .62 : 0; this.thorn(b, h.x + Math.cos(a) * r, h.y + Math.sin(a) * r * .8, 20 + (i * 5) % 11, h.kind === 'root' ? '#7a5a3a' : '#6b4a34', h.kind === 'root' ? '#4f7a3c' : '#a57b52'); }
      }
      for (const e of w.ents) {
        const vision = e.cone;
        if (!vision || vision.on === false || e.gone || e.hidden || e.repaired || e.broken || e.exposed > 0) continue;
        const look = e.kind === 'robot' ? e.mem.look ?? e.face : vision.ang;
        b.beginPath(); b.moveTo(e.x, e.y);
        for (let k = 0; k <= 15; k++) {
          const ang = look + vision.arc * (k / 15 - .5);
          const dx = Math.cos(ang), dy = Math.sin(ang);
          let length = 6;
          while (length + 6 < vision.r && w.kindAt(e.x + dx * (length + 6), e.y + dy * (length + 6)) !== 1) length += 6;
          b.lineTo(Math.round(e.x + dx * length), Math.round(e.y + dy * length));
        }
        b.closePath();
        b.fillStyle = (e.state === 'sus' || e.see > 0) ? 'rgba(236,154,76,.26)' : 'rgba(249,215,112,.19)'; b.fill();
        b.strokeStyle = 'rgba(241,205,110,.46)'; b.lineWidth = 1; b.stroke();
      }
      for (const e of w.ents) if (e.gone !== true && e.floorDraw) e.floorDraw(b, e, w, this.r);
    }
    thorn(b, x, y, h, c, c2) { x = Math.round(x); y = Math.round(y); for (let i = 0; i < h; i++) { const w = Math.max(1, Math.round((1 - i / h) * 8)); b.fillStyle = i > h * .6 ? c2 : c; b.fillRect(x - (w >> 1), y - i, w, 1); } b.fillStyle = '#1d1020'; b.fillRect(x - 4, y + 1, 8, 1); }
    // 캐릭터 위에 그리는 것
    upper(b, w, dt) {
      for (const h of w.hazards) { // 떨어지고 날아오는 것
        if (h.warn <= 0 && h.kind !== 'fist') continue; const k = 1 - Math.max(0, h.warn) / (h.warnMax || 1), P = RW.PROPS;
        if (h.kind === 'rock' && h.warn < .4) this.r.prop(b, P.boulder, Math.round(h.x), Math.round(h.y + 6 - h.warn / .4 * 260));
        if (h.kind === 'fist' && h.warn > 0 && h.warn < .3) this.r.prop(b, P.greedy_arm, Math.round(h.x), Math.round(h.y - h.warn / .3 * 280));
        if (h.kind === 'arm_throw' && h.src) { const x = U.lerp(h.src.x, h.x, k), y = U.lerp(h.src.y - 110, h.y - 10, k) - Math.sin(k * PI) * 60; this.spin(b, P.greedy_arm_flying, x, y, w.time * 9); }
        if (/^bread/.test(h.kind || '') && h.from) { const x = U.lerp(h.from.x, h.x, k), y = U.lerp(h.from.y - 40, h.y - 16, k) - Math.sin(k * PI) * 46, s = h.kind === 'bread_big' ? 2 : 1; const d = P.item_redbean_bread; if (d) { b.save(); b.translate(Math.round(x), Math.round(y)); b.scale(s, s); this.r.prop(b, d, 0, 8); b.restore(); } }
      }
      const g = w.robots ? w.robots('greedy_earth')[0] : null; if (g && g.throwAt) { const k = U.clamp((w.time - g.throwAt.t) / .5, 0, 1); this.spin(b, RW.PROPS.greedy_arm_flying, U.lerp(g.x, g.throwAt.x, k), U.lerp(g.y - 110, g.throwAt.y - 20, k) - Math.sin(k * PI) * 40, w.time * 9); }
      this.parts = this.parts.filter(p => (p.t += dt) < p.life);
      for (const p of this.parts) { if (p.tx !== undefined) { const k = p.t / p.life; p.x = U.lerp(p.sx, p.tx, k * k); p.y = U.lerp(p.sy, p.ty, k * k); } else { p.x += p.vx * dt; p.y += p.vy * dt; p.vz -= p.g * dt; p.z += p.vz * dt; if (p.z < 0) { p.z = 0; p.vz *= -.3; p.vx *= .5; p.vy *= .5; } } const s = p.t > p.life * .7 ? Math.max(1, p.s - 1) : p.s; b.fillStyle = p.c; b.fillRect(Math.round(p.x), Math.round(p.y - p.z), s, s); }
      this.anims = this.anims.filter(a => (a.t += dt) < a.dur);
      for (const a of this.anims) { if (a.t < 0) continue; const i = RW.Img.get(a.f.src); if (!i) continue; const fr = Math.min(a.f.frames - 1, Math.floor(a.t / a.dur * a.f.frames)), [cw, ch] = a.f.cell, x = a.x + (a.follow ? a.follow.x : 0), y = a.y + (a.follow ? a.follow.y - a.follow.z : 0); if (a.rot !== undefined) { b.save(); b.translate(Math.round(x), Math.round(y)); b.rotate(a.rot); if (a.flip) b.scale(1, -1); b.drawImage(i, fr * cw, 0, cw, ch, -a.f.anchor[0], -a.f.anchor[1], cw, ch); b.restore(); } else b.drawImage(i, fr * cw, 0, cw, ch, Math.round(x - a.f.anchor[0]), Math.round(y - a.f.anchor[1]), cw, ch); }
      this.rings = this.rings.filter(q => (q.t += dt) < q.dur);
      for (const q of this.rings) { if (q.t < 0) continue; const k = q.t / q.dur, r = Math.max(1, q.r1 * (1 - Math.pow(1 - k, 2))); b.globalAlpha = 1 - k; b.strokeStyle = q.color; b.lineWidth = q.w; b.beginPath(); if (q.ang !== undefined) b.arc(q.x, q.y, r, q.ang - q.arc / 2, q.ang + q.arc / 2); else b.ellipse(q.x, q.y, r, r * .8, 0, 0, 2 * PI); b.stroke(); b.globalAlpha = 1; }
    }
    spin(b, d, x, y, a) { if (!d) return; const i = RW.Img.get(d.src); if (!i) return; b.save(); b.translate(Math.round(x), Math.round(y)); b.rotate(Math.round(a / .5236) * .5236); b.drawImage(i, ...d.rect, -d.rect[2] >> 1, -d.rect[3] >> 1, d.rect[2], d.rect[3]); b.restore(); }
    special(b, name, e) { if (name === 'arrow') { const c = Math.cos(e.ang), s = Math.sin(e.ang), y = e.y - 20; b.lineWidth = 3; b.strokeStyle = '#1d1020'; b.beginPath(); b.moveTo(e.x - c * 11, y - s * 11); b.lineTo(e.x + c * 7, y + s * 7); b.stroke(); b.lineWidth = 1.5; b.strokeStyle = '#d8c090'; b.stroke(); b.fillStyle = '#e8eef6'; b.fillRect(Math.round(e.x + c * 7) - 1, Math.round(y + s * 7) - 1, 3, 3); } }
    glint(b, x, y, k) { const i = glow('#ffd98a'), s = 34 * k + 8; b.globalCompositeOperation = 'lighter'; b.globalAlpha = .28 + .1 * Math.sin(this.r.now * 5); b.drawImage(i, x - s, y - s, s * 2, s * 2); b.globalAlpha = 1; b.globalCompositeOperation = 'source-over'; }
    stars(b, x, y) { for (let i = 0; i < 3; i++) { const a = this.r.now * 5 + i * 2.09, X = Math.round(x + Math.cos(a) * 13), Y = Math.round(y + Math.sin(a) * 4); b.fillStyle = '#ffe27a'; b.fillRect(X - 1, Y, 3, 1); b.fillRect(X, Y - 1, 1, 3); } }
    // 어두운 곳: 아론 둘레와 등불만 밝다
    light(b, w) {
      const m = w.map, o = this.r.o; if (!m.dark) { return; } if (!this.dark) this.dark = mk(VW / 2, VH / 2); const d = this.dark; d.setTransform(1, 0, 0, 1, 0, 0); d.globalCompositeOperation = 'source-over'; d.globalAlpha = 1; d.clearRect(0, 0, VW / 2, VH / 2); d.fillStyle = `rgba(14,8,32,${Math.min(.88, m.dark + .1)})`; d.fillRect(0, 0, VW / 2, VH / 2); d.globalCompositeOperation = 'destination-out'; const hole = (x, y, r, a = 1) => { d.globalAlpha = a; r *= 1.25; d.drawImage(glow('#ffffff'), (x - o.x - r) / 2, (y - o.y - r) / 2, r, r); };
      const p = w.player, fl = 1 + .03 * Math.sin(this.r.now * 9) + .02 * Math.sin(this.r.now * 23); hole(p.x, p.y - 20, w.acid ? 150 : 128); hole(p.x, p.y - 20, 70, .8); if (w.acid && w.acid.form !== 'board') hole(w.acid.x, w.acid.y - 24, 74, .7);
      for (const l of m.lights) hole(l.x, l.y, l.r * 1.15 * fl); for (const h of w.hazards) hole(h.x2 ? (h.x + h.x2) / 2 : h.x, h.y2 ? (h.y + h.y2) / 2 : h.y, (h.r || 80) + 30, .6); for (const e of w.ents) if (e.kind === 'robot' && !e.hidden && !e.broken && (e.aggro || e.repaired)) hole(e.x, e.y - 20, 60, .55);
      b.save(); b.setTransform(1, 0, 0, 1, 0, 0); b.imageSmoothingEnabled = true; b.drawImage(d.canvas, 0, 0, VW, VH); b.imageSmoothingEnabled = false; b.restore();
      b.globalCompositeOperation = 'overlay'; for (const l of m.lights) { const r = l.r * .95 * fl; if (l.x + r < o.x || l.x - r > o.x + VW || l.y + r < o.y || l.y - r > o.y + VH) continue; b.globalAlpha = .55; b.drawImage(glow(l.color || '#ffcf7a'), l.x - r, l.y - r, r * 2, r * 2); } b.globalAlpha = 1; b.globalCompositeOperation = 'source-over';
    }
    // 낮의 구름 그림자와 떠다니는 것(숲 낙엽, 마을 홀씨, 어두운 곳의 먼지와 반딧불). 위치는 시간만으로 정해져 저장할 것이 없다
    air(b, w) {
      const m = w.map, o = this.r.o, t = this.r.now, sun = this.r.sun, kind = /forest/.test(m.id) ? 'leaf' : m.dark ? 'dust' : sun ? 'seed' : 'dust'; if (m.bg) return;
      if (sun) { const i = glow('#140c30'), W = 900, H = 620; b.globalAlpha = .15; for (let k = 0; k < 3; k++) { const sx = 520 + k * 90, x = ((k * 410 + t * 13 - o.x) % W + W) % W - 260, y = ((k * 270 + t * 5 - o.y) % H + H) % H - 200; b.drawImage(i, o.x + x - sx / 2 + 130, o.y + y - 100, sx, 300); } b.globalAlpha = 1; }
      const n = kind === 'leaf' ? 12 : kind === 'seed' ? 9 : 14, W = VW + 40, H = VH + 40;
      for (let k = 0; k < n; k++) {
        const s = ((k * 2654435761) >>> 0) % 9973 / 7, vx = kind === 'leaf' ? 16 : kind === 'seed' ? 9 : 3, vy = kind === 'leaf' ? 13 : kind === 'seed' ? -3 : -4, x = o.x - 20 + (((s * 7 + t * vx + Math.sin(t * .9 + s) * 12 - o.x) % W) + W) % W, y = o.y - 20 + (((s * 3.1 + t * vy + Math.cos(t * .7 + s) * 7 - o.y) % H) + H) % H, X = Math.round(x), Y = Math.round(y);
        if (kind === 'leaf') { b.fillStyle = COL.leaves[k % 4]; const f = Math.floor(t * 4 + k) % 3; b.fillRect(X, Y, f === 1 ? 2 : 3, f === 2 ? 1 : 2); } else { b.globalAlpha = .25 + .3 * (.5 + .5 * Math.sin(t * 1.6 + s)); b.fillStyle = kind === 'seed' ? '#fff8dc' : '#ffe9b0'; b.fillRect(X, Y, 1 + (k % 3 === 0), 1 + (k % 3 === 0)); b.globalAlpha = 1; }
      }
    }
    // 시간 감속
    over(b, w) {
      const full = (c, a) => { b.save(); b.setTransform(1, 0, 0, 1, 0, 0); b.globalAlpha = a; b.fillStyle = c; b.fillRect(0, 0, VW, VH); b.restore(); };
      if (w.map.id === 's2_wreck') {
        const tide = w.temp.wreckTide;
        const progress = tide ? U.clamp((w.time - tide.started) / 3, 0, 1) : 0;
        const level = tide ? (tide.low ? 1 - progress : progress) : w.temp.flood ? 1 : 0;
        if (level > .001) {
          const surface = Math.round(VH - level * (VH - 105));
          b.save(); b.setTransform(1, 0, 0, 1, 0, 0);
          b.fillStyle = 'rgba(24,96,132,.32)'; b.fillRect(0, surface, VW, VH - surface);
          b.fillStyle = 'rgba(147,229,231,.7)';
          for (let x = 0; x < VW; x += 5) {
            const y = surface + Math.round(Math.sin(x / 23 - w.time * 4) * 3);
            b.fillRect(x, y, 5, 1);
          }
          b.restore();
        }
      } else if (w.temp.flood === true) full('#1f5f9c', .24);
      if (w.temp.air !== undefined && w.temp.air < .5) { b.save(); b.setTransform(1, 0, 0, 1, 0, 0); const k = 1 - w.temp.air * 2, q = b.createRadialGradient(VW / 2, VH / 2, 90 + 120 * (1 - k), VW / 2, VH / 2, 380); q.addColorStop(0, 'rgba(6,10,30,0)'); q.addColorStop(1, `rgba(6,10,30,${.92 * k})`); b.fillStyle = q; b.fillRect(0, 0, VW, VH); b.restore(); } this.slowK = U.approach(this.slowK || 0, w.slowT > 0 ? 1 : 0, .06); if (this.slowK <= 0) return; b.save(); b.setTransform(1, 0, 0, 1, 0, 0); b.globalAlpha = .26 * this.slowK; b.fillStyle = '#2a58c8'; b.fillRect(0, 0, VW, VH); b.restore(); b.globalAlpha = .7 * this.slowK * Math.min(1, w.slowT); b.strokeStyle = '#a8dcff'; b.lineWidth = 1.5; b.beginPath(); b.ellipse(w.player.x, w.player.y, 190, 190 / 1.05, 0, 0, 2 * PI); b.stroke(); b.globalAlpha = 1; }
  }
  RW.Fx = Fx;
})(globalThis);
