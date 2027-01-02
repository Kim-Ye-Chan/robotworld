// 게임 세계의 시뮬레이션. 1/60초 고정 간격으로만 전진하고 DOM을 모른다.
// 바깥으로는 events(효과음·입자·알림)만 내보낸다.
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, S = RW.State, T = RW.TILE, DT = RW.DT;
  const BUCKET = 64;

  class World {
    constructor(G, o = {}) {
      this.G = G; this.rng = U.rng(o.seed ?? 1); this.time = 0; this.frame = 0;
      this.mode = 'play'; this.events = []; this.ents = []; this.hazards = []; this.script = null; this.dialogue = null; this.menu = null;
      this.hitstop = 0; this.shake = 0; this.slowT = 0; this.slowCd = 0; this.combatT = 0; this.fade = 0; this.fading = null; this.bars = 0;
      this.cam = { x: 0, y: 0, zoom: 1 }; this.camTo = null; this.storage = o.storage || null; this.temp = {};
      this.player = RW.Player.make();
    }
    // ---- 이벤트 ----
    emit(e) { if (this.events.length > 400) this.events.splice(0, 200); this.events.push(e); }
    sfx(name, o) { this.emit(Object.assign({ sfx: name }, o)); }
    fx(name, x, y, o) { this.emit(Object.assign({ fx: name, x, y }, o)); }
    toast(text, icon) { this.emit({ toast: text, icon }); }
    pop(text, x, y, color) { this.emit({ pop: String(text), x, y, color }); }
    bubble(e, text, sec = 2.6) { e.bubble = { text, t: sec }; }
    kick(n) { this.shake = Math.max(this.shake, n); }
    stop(sec) { this.hitstop = Math.max(this.hitstop, sec); }
    flag(k) { return !!this.G.flags[k]; }
    set(k, v = true) { if (v) this.G.flags[k] = v; else delete this.G.flags[k]; }
    // 조건: 함수 또는 '플래그', '!플래그', 'a&!b'
    test(cond) { if (!cond) return true; if (typeof cond === 'function') return !!cond(this.G, this); return String(cond).split('&').every(c => { c = c.trim(); return c[0] === '!' ? !this.flag(c.slice(1)) : this.flag(c); }); }

    // ---- 맵 ----
    enter(id, spawn, o = {}) {
      const G = this.G; this.map = RW.Maps.build(id, G); G.map = id; G.flags['seen_' + id] = true;
      const s = typeof spawn === 'object' && spawn ? spawn : this.map.spawns[spawn] || Object.values(this.map.spawns)[0];
      this.entry = { map: id, spawn: { x: s.x, y: s.y, dir: s.dir || 0 } };
      this.battle = null; if (this.mode === 'battle') this.mode = 'play'; this.ents = []; this.hazards = []; this.temp = {}; this.camTo = null; this.bars = 0; this.slowT = 0; this.combatT = 0; this.promptTarget = null;
      this.grid = new Map(); for (const b of this.map.blocks) this.addBlock(b);
      RW.Player.reset(this.player, s); G.x = s.x; G.y = s.y; G.dir = s.dir || 0;
      this.map.ents.forEach((d, n) => { if (this.test(d.if)) this.place(d, n); });
      this.acid = null; const na = this.map.def.noAcid; if (this.flag('acid_repaired') && !(na === true || (na && this.test(na)))) this.joinAcid();
      if (this.map.def.start) this.map.def.start(this); // 연출 없이 늘 불리는 준비 훅
      this.snapCam(); this.emit({ map: id, same: !!o.same });
      if (this.map.def.onEnter && !o.quiet) this.run(this.map.def.onEnter);
    }
    // 플래그에 따라 달라지는 지형을 제자리에서 다시 만든다. 아론과 동료의 자리, 입구는 그대로다
    reload() {
      const p = this.player, keep = { ...p }, a = this.acid, entry = this.entry, cam = { ...this.cam }, slow = [this.slowT, this.combatT], temp = this.temp;
      this.enter(this.map.id, { x: p.x, y: p.y, dir: p.dir }, { quiet: true, same: true }); Object.assign(p, keep); if (a) this.acid = a; this.entry = entry; Object.assign(this.cam, cam); [this.slowT, this.combatT] = slow; this.temp = Object.assign(temp, this.temp);
      if (this.blocked(p.x, p.y, p.hw, p.hh, false)) { p.x = p.safe.x; p.y = p.safe.y; }
    }
    place(d, n) { return d.kind === 'robot' ? this.spawn(d.id, d.x, d.y, Object.assign({ n }, d)) : this.add(Object.assign({}, d)); }
    joinAcid(x, y) { const p = this.player, q = [[-34, 2], [34, 2], [0, -30], [0, 30]].find(([i, j]) => !this.blocked(p.x + i, p.y + j, 7, 4, true)) || [-22, 2]; this.acid = { kind: 'acid', x: x ?? p.x + q[0], y: y ?? p.y + q[1], z: 0, dir: p.dir, moving: false, stride: 0, trail: [], form: 'walk' }; }
    travel(map, spawn) { if (this.fading) return; this.fading = { map, spawn, t: 0 }; this.sfx('door'); }

    addBlock(b) { b.cells = []; for (let y = Math.floor(b.y / BUCKET); y <= Math.floor((b.y + b.h) / BUCKET); y++) for (let x = Math.floor(b.x / BUCKET); x <= Math.floor((b.x + b.w) / BUCKET); x++) { const k = x + ',' + y; if (!this.grid.has(k)) this.grid.set(k, new Set()); this.grid.get(k).add(b); b.cells.push(k); } return b; }
    delBlock(b) { if (b && b.cells) for (const k of b.cells) this.grid.get(k)?.delete(b); }
    unblock(t) { this.delBlock(t.block); t.block = null; }
    kindAt(x, y) { const i = Math.floor(x / T), j = Math.floor(y / T); return i < 0 || j < 0 || i >= this.map.w || j >= this.map.h ? 1 : this.map.solid[j * this.map.w + i]; }
    tileAt(x, y) { const i = Math.floor(x / T), j = Math.floor(y / T); return i < 0 || j < 0 || i >= this.map.w || j >= this.map.h ? 'void' : this.map.over[j * this.map.w + i] || this.map.ground[j * this.map.w + i]; }
    // 상자가 막히는가. pits=true면 틈도 벽으로 본다(적)
    blocked(x, y, hw, hh, pits, self) {
      const m = this.map, x0 = Math.floor((x - hw) / T), x1 = Math.floor((x + hw - .001) / T), y0 = Math.floor((y - hh) / T), y1 = Math.floor((y + hh - .001) / T);
      for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const k = i < 0 || j < 0 || i >= m.w || j >= m.h ? 1 : m.solid[j * m.w + i]; if (k === 1 || k === 2 || (k === 3 && pits)) return { tile: true, k, name: m.ground[j * m.w + i] }; }
      const gx1 = Math.floor((x + hw) / BUCKET), gy1 = Math.floor((y + hh) / BUCKET);
      for (let j = Math.floor((y - hh) / BUCKET); j <= gy1; j++) for (let i = Math.floor((x - hw) / BUCKET); i <= gx1; i++) {
        const set = this.grid.get(i + ',' + j); if (!set) continue;
        for (const b of set) if ((!self || b.owner !== self) && x + hw > b.x && x - hw < b.x + b.w && y + hh > b.y && y - hh < b.y + b.h) return b;
      } return null;
    }
    // 축을 나눠 움직이고, 한 축으로만 갈 때 모서리에 걸리면 옆으로 비켜 준다
    move(e, dx, dy, o = {}) {
      const r = { x: null, y: null }, hw = e.hw || 9, hh = e.hh || 6, n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 6)), pits = o.pits !== false;
      const sx = dx / n, sy = dy / n;
      for (let i = 0; i < n; i++) {
        if (sx) { const b = this.blocked(e.x + sx, e.y, hw, hh, pits, e); if (!b) e.x += sx; else { r.x = b; if (!dy && o.slip && !RW.pushable(b)) this.slip(e, sx, 0, hw, hh, pits); } }
        if (sy) { const b = this.blocked(e.x, e.y + sy, hw, hh, pits, e); if (!b) e.y += sy; else { r.y = b; if (!dx && o.slip && !RW.pushable(b)) this.slip(e, 0, sy, hw, hh, pits); } }
      } return r;
    }
    slip(e, sx, sy, hw, hh, pits) {
      const st = Math.max(Math.abs(sx), Math.abs(sy));
      for (let k = 2; k <= 12; k += 2) for (const s of [-1, 1]) {
        const ox = sy ? k * s : 0, oy = sx ? k * s : 0;
        if (!this.blocked(e.x + ox + sx, e.y + oy + sy, hw, hh, pits, e)) { const mx = sy ? s * st : 0, my = sx ? s * st : 0; if (!this.blocked(e.x + mx, e.y + my, hw, hh, pits, e)) { e.x += mx; e.y += my; } return; }
      }
    }
    // 연출이나 전투가 끝난 자리가 막힌 곳이면 가장 가까운 빈자리로 꺼낸다
    unstick(p) { if (!this.blocked(p.x, p.y, p.hw, p.hh, true)) return false; for (let r = 4; r <= 72; r += 4) for (let i = 0; i < 16; i++) { const a = Math.PI / 2 + i * Math.PI / 8, x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r; if (!this.blocked(x, y, p.hw + 1, p.hh + 1, true)) { p.x = x; p.y = y; return true; } } return false; }
    // 벽 너머는 못 본다
    los(a, b) { const n = Math.ceil(U.dist(a, b) / 12); for (let i = 1; i < n; i++) if (this.kindAt(U.lerp(a.x, b.x, i / n), U.lerp(a.y, b.y, i / n)) === 1) return false; return true; }
    sees(e, range, cone = Math.PI * 2) { const p = this.player; return U.dist(e, p) < range && (cone >= Math.PI * 2 || Math.abs(U.adiff(e.face || 0, U.ang(e, p))) < cone / 2) && this.los(e, p); }

    // ---- 존재 ----
    add(t) {
      const d = RW.Things.get(t.kind); t.z = t.z || 0; t.t = t.t || 0; if (d && d.init) d.init(t, this); if (t.gone) return t;
      if (!t.block && d && d.solid && !t.noblock) t.block = { x: t.x + d.solid[0], y: t.y + d.solid[1], w: d.solid[2], h: d.solid[3] };
      if (t.block) { t.block.owner = t; this.addBlock(t.block); } this.ents.push(t); return t;
    }
    remove(t) { t.gone = true; this.unblock(t); }
    // key: 고침/부서짐을 기억하는 이름. 고유 로봇은 id, 여러 대 놓는 로봇은 many:true를 주면 '맵:번호'
    spawn(id, x, y, o = {}) {
      const d = RW.ROBOTS[id] || {}, m = RW.Robots.get(id), key = o.key || (o.many ? `${this.map.id}:${o.n}` : id);
      const e = Object.assign({ z: 0, hw: 11, hh: 7, rad: 14, mass: 1, face: Math.PI / 2, dir: 0, state: 'idle', t: 0, stride: 0, moving: false,
        exposed: 0, fix: 0, repaired: false, broken: false, aggro: false, flash: 0, stun: 0, kx: 0, ky: 0, act: null }, m.shape || {}, { hp: d.hp || 6, maxHp: d.hp || 6, atk: d.atk || 3, def: d.def || 0, speed: d.speed || 60 }, o, { kind: 'robot', id, x, y, key, home: { x, y }, mem: {} });
      if (!m.soil) { if (this.flag('repaired_' + key)) e.repaired = true; else if (this.flag('broke_' + key)) { e.broken = true; e.hp = 0; e.act = 'broken'; } }
      if (m.init) m.init(e, this); if (e.gone) return e;
      if (e.repaired && m.initRepaired) m.initRepaired(e, this);
      this.ents.push(e); return e;
    }
    robots(id) { return this.ents.filter(e => e.kind === 'robot' && (!id || e.id === id)); }
    find(kind, name) { return this.ents.find(e => e.kind === kind && (name === undefined || e.name === name || e.id === name)); }
    near(e, r) { return U.dist(e, this.player) < r; }
    hostile() { return this.ents.some(e => e.kind === 'robot' && e.aggro && !e.repaired && !e.broken && U.dist(e, this.player) < 260); }
    timeScale(e) { return this.slowT > 0 && !e.repaired && U.dist(e, this.player) < 190 ? .35 : 1; }

    // ---- 싸움 ----
    // shape: circle{x,y,r} | ring{x,y,r,w} | line{x,y,x2,y2,w} | arc{x,y,r,ang,arc}. warn초 예고 뒤 active초 동안 다친다
    hazard(h) { h = Object.assign({ warn: .6, active: .12, dmg: 4, jumpable: false, t: 0 }, h); h.warnMax = h.warn; this.hazards.push(h); if (!h.silent) this.sfx('gapped_warn'); return h; }
    inHazard(h, q, pad = 6) {
      if (h.shape === 'circle') return Math.hypot(q.x - h.x, (q.y - h.y) * 1.25) < h.r + pad;
      if (h.shape === 'ring') { const d = Math.hypot(q.x - h.x, (q.y - h.y) * 1.25); return Math.abs(d - h.r) < (h.w || 10) + pad * .5; }
      if (h.shape === 'line') return U.segDist(q.x, q.y, h.x, h.y, h.x2, h.y2) < h.w / 2 + pad;
      if (h.shape === 'arc') return U.dist(h, q) < h.r + pad && Math.abs(U.adiff(h.ang, U.ang(h, q))) < h.arc / 2;
      return false;
    }
    stepHazards() {
      const p = this.player;
      for (const h of this.hazards) {
        const s = h.src ? this.timeScale(h.src) : this.slowT > 0 ? .35 : 1; h.t += DT * s;
        if (h.src && (h.src.gone || h.src.broken || h.src.repaired)) { h.done = true; continue; }
        if (h.warn > 0) { h.warn -= DT * s; if (h.follow) h.follow(h); if (h.warn <= 0) { if (h.onActive) h.onActive(h); if (h.sfx) this.sfx(h.sfx); if (h.shakeBy) this.kick(h.shakeBy); } continue; }
        h.active -= DT * s; if (h.tick) h.tick(h, DT * s);
        if (h.dmg && !h.hit && this.inHazard(h, p) && !(h.jumpable && p.z > 5)) { if (this.hurtPlayer(h.dmg, h.src || h, { hazard: h })) h.hit = true; else if (p.parried) h.hit = true; }
        if (h.shove && !h.hit && this.inHazard(h, p) && !(h.jumpable && p.z > 5)) { h.hit = true; const near = h.shape === 'line' ? (() => { const dx = h.x2 - h.x, dy = h.y2 - h.y, k = U.clamp(((p.x - h.x) * dx + (p.y - h.y) * dy) / (dx * dx + dy * dy || 1), 0, 1); return { x: h.x + dx * k, y: h.y + dy * k }; })() : h; this.shove(near); }
        if (h.active <= 0) h.done = true;
      }
      this.hazards = this.hazards.filter(h => !h.done);
    }
    dropHazards(e) { this.hazards = this.hazards.filter(h => h.src !== e); }
    // 필드에서는 다치지 않는다. 밀려나고 잠깐 휘청일 뿐이다
    shove(from, k = 230) { const p = this.player; if (p.inv > 0 || p.fall || this.mode !== 'play' || this.script) return false; const a = Math.atan2(p.y - from.y, p.x - from.x) || p.aim + Math.PI; p.kx = Math.cos(a) * k; p.ky = Math.sin(a) * k; p.hurtT = .25; p.inv = .8; p.atk = null; this.sfx('bonk'); this.kick(4); this.fx('dust', p.x, p.y, { n: 8 }); return true; }
    // 닿아서 다치는 공격
    touch(e, atk, r = 20, o) { const p = this.player; return U.dist(e, p) < r + 6 && p.z < 16 && !(e.stun > 0) ? this.hurtPlayer(atk, e, o) : false; }
    hurtPlayer(atk, from, o = {}) {
      const p = this.player, G = this.G; p.parried = false;
      if (p.inv > 0 || this.mode !== 'play' || this.script || this.dialogue || this.fading || p.fall) return false;
      const a = Math.atan2(p.y - from.y, p.x - from.x) || 0;
      if (p.guard && p.guardT < .25 && !o.unblockable) {
        p.parried = true; p.inv = .35; this.stop(.09); this.sfx('parry'); this.fx('parry', p.x, p.y - 18);
        if (from.kind === 'robot') { from.stun = Math.max(from.stun, .9); const m = RW.Robots.get(from.id); if (m.onParry) m.onParry(from, this); } return false;
      }
      let d = Math.min(S.damage(atk, S.def(G)), Math.ceil(G.maxHp * .4)); if (p.guard && !o.unblockable) d = Math.max(1, Math.ceil(d / 2));
      G.hp = Math.max(0, G.hp - d); p.inv = S.invTime(G); p.lastHit = this.time; this.combatT = 5;
      const k = (o.knock ?? 190) * (p.guard ? .4 : 1); p.kx = Math.cos(a) * k; p.ky = Math.sin(a) * k; p.hurtT = p.guard ? .08 : .22; p.atk = null;
      this.breakFix(); this.sfx(p.guard ? 'guard' : 'hurt'); this.stop(.05); this.kick(3 + d * .5); this.pop('-' + d, p.x, p.y - 44, '#ff8f7a'); this.fx('hit', p.x, p.y - 18);
      if (G.hp <= 0) { this.mode = 'dead'; this.deadT = 0; this.sfx('death'); }
      return true;
    }
    breakFix() { const e = this.player.fixing; if (!e) return; e.fix *= .5; e.fixing = false; this.player.fixing = null; this.sfx('repair_break'); }
    // 플레이어(또는 되친 돌)가 로봇을 때림
    strike(e, dmg, ang, o = {}) {
      const m = RW.Robots.get(e.id); if (e.broken || e.repaired || e.gone) return false;
      if (RW.Battle && RW.Battle.fights(e)) { RW.Battle.meet(this, e, true); return true; } // 때리면 다치는 대신 전투가 열린다
      const r = { dmg: e.exposed > 0 ? dmg * 2 : dmg }; if (m.onHit) Object.assign(r, m.onHit(e, this, Object.assign({ dmg, ang }, o)) || {});
      if (r.ignore) return false;
      if (!m.calm) { e.aggro = true; this.combatT = 5; }
      const cx = e.x - Math.cos(ang) * 8, cy = e.y - 16 - e.z;
      if (r.block) { this.sfx('clang'); this.fx('spark', cx, cy, { n: 5 }); this.stop(.04); this.player.kx = -Math.cos(ang) * 130; this.player.ky = -Math.sin(ang) * 130; return true; }
      if (r.dmg > 0) { r.dmg = Math.max(1, r.dmg - (e.exposed > 0 ? 0 : e.def || 0)); e.hp = Math.max(0, e.hp - r.dmg); this.pop(r.pop ?? r.dmg, e.x, e.y - 40 - e.z, '#ffe9a8'); }
      e.flash = .12; const k = (o.knock ?? 150) / (e.mass || 1); if (!r.still) { e.kx = Math.cos(ang) * k; e.ky = Math.sin(ang) * k; }
      this.sfx(r.sfx || (m.soil ? 'hit_soft' : 'hit')); this.fx(m.soil ? 'dirt' : 'spark', cx, cy, { n: 9 }); this.stop(e.hp <= 0 ? .13 : .065); this.kick(e.hp <= 0 ? 6 : 2.5);
      if (e.hp <= 0) this.breakRobot(e); else if (r.expose) this.expose(e, r.expose);
      return true;
    }
    // 고장 부위를 드러낸다. 어시드가 함께면 조금 더 오래 열려 있다
    expose(e, sec) { if (e.repaired || e.broken) return; if (this.acid) sec *= 1.35; if ((RW.ITEMS[this.G.weapon] || {}).special === 'repair') sec += .3; if (e.exposed <= 0) { this.sfx('expose'); this.fx('expose', e.x, e.y - 30); e.mem.jolted = false; } e.exposed = e.exposedMax = sec; e.act = 'exposed'; this.dropHazards(e); this.set('know_expose'); }
    breakRobot(e) {
      const m = RW.Robots.get(e.id); this.dropHazards(e);
      if (m.soil) { this.fx('dirt', e.x, e.y - 8, { n: 22 }); this.sfx('clod_break'); if (this.rng() < .45) this.drop('bit', e.x, e.y, 1 + Math.floor(this.rng() * 3)); this.remove(e); if (m.onBroken) m.onBroken(e, this); return; }
      const d = RW.ROBOTS[e.id] || {}; e.broken = true; e.aggro = false; e.exposed = 0; e.act = 'broken'; e.brokeAt = this.time; if (this.player.fixing === e) this.player.fixing = null;
      const up = S.onBreak(this.G, e.key); this.sfx('robot_break'); this.fx('explode', e.x, e.y - 16);
      const manual = ['secon', 'terby', 'toyrup', 'dicker'].includes(e.id);
      this.drop('bit', e.x, e.y, d.bits ?? 10).manual = manual;
      for (const id of d.drops || []) if (RW.ITEMS[id]) this.drop(id, e.x, e.y).manual = manual;
      if (up) this.toast(`LV ${this.G.lv} · 최대 생명력 ${this.G.maxHp}`);
      if (m.onBroken) m.onBroken(e, this); this.after('broke', e);
    }
    repairRobot(e, { mending = false } = {}) {
      const m = RW.Robots.get(e.id); this.dropHazards(e);
      Object.assign(e, { repaired: true, aggro: false, exposed: 0, fix: 1, fixing: false, act: null, stun: 0, hp: e.maxHp, state: 'idle', t: 0 }); this.player.fixing = null;
      this.set('repaired_' + e.key); this.set('broke_' + e.key, false); this.sfx('repair_done'); this.fx('repaired', e.x, e.y - 20); this.stop(.1); if (!mending) { const d = RW.ROBOTS[e.id] || {}; this.drop('bit', e.x, e.y + 6, d.bits ?? 10); const got = (d.drops || []).find(i => RW.ITEMS[i] && RW.ITEMS[i].kind !== 'weapon'); if (got) this.drop(got, e.x, e.y); }
      if (m.initRepaired) m.initRepaired(e, this); if (m.onRepaired) m.onRepaired(e, this); if (mending) this.autosave = true; else this.after('fixed', e);
    }
    // 잔해를 되살린다. mended_가 남아 '처음부터 고친 로봇'과 구별된다
    mend(e) { if (!e.broken) return false; e.broken = false; this.set('mended_' + e.key); this.repairRobot(e, { mending: true }); return true; }
    // 고치거나 부순 직후의 장면: Scripts['fixed:<id>'] 또는 대사 <id>_fixed / <id>_broke
    after(what, e) {
      const s = RW.Scripts[what + ':' + e.id], id = e.id + '_' + what;
      if (s) this.run(function* (w) { yield .7; yield* s(w, e); }); else if (RW.DIALOGUE[id]) this.run(function* () { yield .7; yield { say: id }; });
      this.autosave = true;
    }
    drop(id, x, y, n = 1) { const a = this.rng() * 6.283; return this.add({ kind: 'pickup', item: id, n, x, y, vx: Math.cos(a) * 60, vy: Math.sin(a) * 40, vz: 130, z: 6 }); }
    give(id, n = 1, quiet) { const c = S.addItem(this.G, id, n), i = RW.ITEMS[id]; if (!quiet) { this.toast(`${i.name}${c > 1 ? ' ' + c + '개' : ''} 획득`, id); this.sfx('item_get'); } if ((i.kind === 'weapon' || i.kind === 'armor') && !this.G[i.kind]) S.equip(this.G, id); }

    // ---- 대화와 연출 ----
    say(id, done) {
      const lines = typeof id === 'string' ? RW.DIALOGUE[id] : id;
      if (typeof id === 'string') this.lastScene = id;
      this.dialogue = { id: typeof id === 'string' ? id : 'inline', lines: lines || [{ who: '', text: `(대사 준비 중: ${id})` }], i: -1, sel: 0, t: 0, done, text: '', who: '', choices: null };
      this.nextLine();
    }
    nextLine() {
      const d = this.dialogue; if (d) { d.choiceAge = 0; d.choiceMoved = false; } let l;
      do { l = d.lines[++d.i]; } while (l && !this.test(l.if));
      if (!l) { this.dialogue = null; if (d.id === 'secon_fixed') this.temp.seconFixDialogueEnd = this.time; this.player.buf = {}; if (d.done) d.done(); return; }
      if (l.set) this.applySet(l.set);
      if (l.goto && !l.text) { this.jump(l.goto); return; }
      d.line = l; d.who = l.who || ''; d.text = l.text || ''; d.t = 0; d.sel = 0; d.choices = l.choices ? l.choices.filter(c => this.test(c.if)) : null; d.img = l.img || d.img;
    }
    applySet(s) { for (const k of [].concat(s)) if (k[0] === '!') this.set(k.slice(1), false); else this.set(k); }
    jump(id) { const d = this.dialogue; if (RW.DIALOGUE[id]) { d.lines = RW.DIALOGUE[id]; d.id = id; this.lastScene = id; d.i = -1; } else d.i = 1e9; this.nextLine(); }
    get lineDone() { const d = this.dialogue; return !d || d.t * 46 >= d.text.length; }
    stepDialogue(inp) {
      const d = this.dialogue, pr = inp.pressed, was = Math.floor(d.t * 46); d.t += DT; const now = Math.floor(d.t * 46);
      if (now !== was && now <= d.text.length && now % 3 === 0) this.sfx('talk', { who: d.who });
      const ok = pr.includes('act') || pr.includes('space') || pr.includes('attack');
      if (d.choices && this.lineDone) {
        const n = d.choices.length; d.choiceAge = (d.choiceAge || 0) + DT;
        if (pr.includes('up') || pr.includes('left')) { d.sel = (d.sel + n - 1) % n; d.choiceMoved = true; this.sfx('ui_move'); }
        if (pr.includes('down') || pr.includes('right')) { d.sel = (d.sel + 1) % n; d.choiceMoved = true; this.sfx('ui_move'); }
        for (let i = 0; i < n; i++) if (pr.includes('choice' + (i + 1))) { d.sel = i; this.choose(); return; }
        if (ok && (d.choiceMoved || d.choiceAge >= .4)) this.choose(); return;
      }
      if (pr.includes('cancel')) { while (this.dialogue === d && !d.choices) this.nextLine(); if (this.dialogue === d) d.t = 99; return; } // 선택지까지 건너뛰기
      if (ok) { if (!this.lineDone) d.t = 99; else { this.sfx('ui_ok'); this.nextLine(); } }
    }
    choose() { const d = this.dialogue, c = d.choices[d.sel]; this.sfx('ui_ok'); this.lastChoice = d.sel; if (c.set) this.applySet(c.set); if (c.goto) this.jump(c.goto); else this.nextLine(); }
    // 제너레이터 연출. yield 숫자=초, {say}=대사, 함수=참이 될 때까지
    run(fn, arg) {
      if (typeof fn === 'string') { const f = RW.Scripts[fn]; if (!f) throw new Error('없는 이벤트: ' + fn); fn = f; }
      const it = fn(this, arg); if (this.script) { this.script.queue.push(it); return; }
      this.script = { it, wait: null, queue: [] }; Object.assign(this.player, { moving: false, guard: false, fixing: null, atk: null, z: 0, vz: 0, buf: {} }); this.advance();
    }
    advance() {
      const s = this.script; if (!s) return; const r = s.it.next();
      if (r.done) { if (s.queue.length) { s.it = s.queue.shift(); s.wait = null; this.advance(); } else { this.script = null; this.camTo = null; this.player.moving = false; this.player.buf = {}; if (!this.player.climb) this.unstick(this.player); this.player.inv = Math.max(this.player.inv, .4); } return; }
      const v = r.value;
      if (typeof v === 'number') s.wait = { t: v }; else if (typeof v === 'function') s.wait = { until: v };
      else if (v && v.battle) { const e = v.battle; s.wait = { until: () => !this.battle && this.mode === 'play' }; if (!RW.Battle.start(this, e, Object.assign({ story: true }, v))) s.wait = null; } // {battle: 로봇}: 이야기 전투
      else if (v && v.say) { const q = { ok: false }; s.wait = { until: () => q.ok }; this.say(v.say, () => { q.ok = true; }); } else s.wait = null;
    }
    stepScript() { const s = this.script; if (!s) return; if (s.wait) { if (s.wait.t !== undefined) { s.wait.t -= DT; if (s.wait.t > 0) return; } else if (!s.wait.until(this)) return; } this.advance(); }
    // 연출 중 걷기: yield* w.walk(e, x, y, speed)
    *walk(e, x, y, sp = 90, max = 6) { const t0 = this.time; yield () => { const d = Math.hypot(x - e.x, y - e.y), st = sp * DT; if (d <= st || this.time - t0 > max) { e.x = x; e.y = y; e.moving = false; return true; } e.moving = true; e.dir = U.dir4(x - e.x, y - e.y); e.face = Math.atan2(y - e.y, x - e.x); e.stride += st; e.x += (x - e.x) / d * st; e.y += (y - e.y) / d * st; return false; }; }
    look(x, y, zoom = 1.25) { this.camTo = { x, y, zoom }; }

    // ---- 저장 ----
    canSave() { return this.mode === 'play' && !this.script && !this.dialogue && !this.hostile() && !this.fading && !this.map.def.noSave && this.G.hp > 0; }
    save(manual) {
      if (!this.canSave()) { if (manual) { this.toast('지금은 저장할 수 없다. 주변이 조용해지면 다시.'); this.sfx('ui_cancel'); } return false; }
      const p = this.player, q = p.z > 0 || p.fall || this.kindAt(p.x, p.y) === 3 ? p.safe : p; Object.assign(this.G, { x: q.x, y: q.y, dir: p.dir });
      const ok = this.storage ? RW.Save.store(this.storage, this.G) : true;
      if (manual) { this.toast(ok ? '저장했다.' : '이 브라우저에서는 저장할 수 없다.'); this.sfx(ok ? 'save' : 'ui_cancel'); } return ok;
    }

    // ---- 한 걸음 ----
    step(inp) {
      this.input = inp; this.frame++; this.time += DT; const p = this.player, G = this.G;
      this.shake = Math.max(0, this.shake - DT * 26); this.bars = U.approach(this.bars, this.script ? 1 : 0, DT * 3);
      if (this.fading) {
        const f = this.fading; f.t += DT; this.fade = f.t < .28 ? f.t / .28 : Math.max(0, 1 - (f.t - .28) / .28);
        if (f.t >= .28 && !f.did) { f.did = true; this.enter(f.map, f.spawn); this.autosave = true; }
        if (f.t >= .56) { this.fading = null; this.fade = 0; } else { this.stepCam(); return; }
      }
      if (this.mode === 'dead') {
        this.deadT += DT; this.fade = U.clamp((this.deadT - 1) / .6, 0, 1);
        if (this.holdDead && this.deadT > 2.1) this.deadT = 2.1; if (this.deadT > 2.2) { this.mode = 'play'; G.hp = G.maxHp; this.fade = 0; const e = this.entry; this.enter(e.map, e.spawn, { quiet: true }); this.toast('숨을 고르고 다시 일어섰다.'); p.inv = 1; if (this.map.def.onRetry) this.run(this.map.def.onRetry); }
        return;
      }
      if (this.menu) { RW.Menus.step(this, inp); return; }
      if (this.dialogue) { this.stepDialogue(inp); this.stepCam(); return; }
      if (this.mode === 'battle') { G.time += DT; RW.Battle.step(this, inp); return; } // 전투는 연출 안에서도 열릴 수 있다
      if (this.script) { this.stepScript(); this.stepPickups(); this.stepAcid(); this.stepCam(); return; }
      if (this.autosave && this.canSave()) { this.autosave = false; this.save(false); }
      G.time += DT; RW.Player.buffer(p, inp);
      if (this.hitstop > 0) { this.hitstop = Math.max(0, this.hitstop - DT); return; }
      this.slowT = Math.max(0, this.slowT - DT); this.slowCd = Math.max(0, this.slowCd - DT); this.combatT = this.hostile() ? 4 : Math.max(0, this.combatT - DT);
      if (this.map.forces.length && !p.fall) for (const f of this.map.forces) if (p.x > f.x && p.x < f.x + f.w && p.y > f.y && p.y < f.y + f.h && this.test(f.if)) this.move(p, f.fx * DT, f.fy * DT, { pits: false });
      (RW.Player.modes[this.map.def.move] || RW.Player.step)(p, this, inp); if (RW.bump) RW.bump(this, DT);
      if (this.menu || this.dialogue || this.script || this.battle) return;
      for (const e of [...this.ents]) if (!e.gone) { if (e.kind === 'robot') this.stepRobot(e); else { const d = RW.Things.get(e.kind); e.t += DT; if (e.flash > 0) e.flash -= DT; if (d && d.update) d.update(e, this, DT); } if (e.bubble && (e.bubble.t -= DT) <= 0) e.bubble = null; }
      p.cling = p.clingN || 0; p.clingN = 0; if (this.battle) return;
      if (this.map.def.update) this.map.def.update(this, DT);
      this.stepHazards(); this.ents = this.ents.filter(e => !e.gone); this.stepAcid(); if (this.mode === 'play') this.zones(); this.stepCam();
    }
    stepPickups() { for (const e of this.ents) if (e.kind === 'pickup') RW.Things.get('pickup').update(e, this, DT); this.ents = this.ents.filter(e => !e.gone); }
    stepRobot(e) {
      const m = RW.Robots.get(e.id), dt = DT * this.timeScale(e); e.flash = Math.max(0, e.flash - DT);
      if (Math.abs(e.kx) + Math.abs(e.ky) > 4) { this.move(e, e.kx * dt, e.ky * dt); const f = Math.exp(-9 * dt); e.kx *= f; e.ky *= f; } else e.kx = e.ky = 0;
      if (e.broken) return;
      const px = e.x, py = e.y; e.moving = false;
      if (e.repaired) { if (m.friend) m.friend(e, this, dt); }
      else if (e.exposed > 0) {
        if (!e.fixing) { e.exposed -= dt; e.fix = Math.max(0, e.fix - dt * .12); }
        if (m.exposedUpdate) m.exposedUpdate(e, this, dt);
        if (e.exposed <= 0) { e.exposed = 0; e.act = null; if (m.onRecover) m.onRecover(e, this); else { e.state = 'idle'; e.t = 0; } }
      } else if (e.stun > 0) e.stun -= dt;
      else { e.t += dt; m.update(e, this, dt); }
      if (e.gone) return;
      const gone = Math.hypot(e.x - px, e.y - py); e.stride += gone; if (gone > .05) { e.moving = true; if (!e.holdDir) e.dir = U.dir4(Math.cos(e.face), Math.sin(e.face)); }
      if (RW.Battle && RW.Battle.fights(e) && RW.Battle.near(this, e)) { RW.Battle.meet(this, e); return; }
      // 살짝 밀어내 겹치지 않게
      const p = this.player, d = U.dist(e, p), min = (e.rad || 14) + 4; if (!m.ghost && !e.hidden && p.z < 10 && d < min && d > .01) {
        const nx = (p.x - e.x) / d, ny = (p.y - e.y) / d, k = (min - d) * .5;
        if (e.repaired && (e.mass || 1) < 50) { const s = Math.sin(U.adiff(p.aim, Math.atan2(-ny, -nx))) >= 0 ? 1 : -1; this.move(e, (-nx - ny * s) * k, (-ny + nx * s) * k); } else this.move(p, nx * k, ny * k); // 친구는 옆으로 비켜 준다
      }
    }
    stepAcid() {
      const a = this.acid, p = this.player; if (!a || a.form !== 'walk') return; a.moving = false;
      const last = a.trail[a.trail.length - 1]; if (!last || Math.hypot(last.x - p.x, last.y - p.y) > 6) a.trail.push({ x: p.x, y: p.y }); if (a.trail.length > 60) a.trail.shift();
      const d = U.dist(a, p); if (d > 420) { a.x = p.x; a.y = p.y; a.trail = []; return; }
const near = 30, stop = 40; // 이 거리 안쪽이면 옆으로 비켜서고, 바깥이면 발자국을 밟아 따라온다
      if (d > stop && a.trail.length) { const q = a.trail[0], dd = Math.hypot(q.x - a.x, q.y - a.y), sp = (d > 80 ? 190 : 128) * DT; if (dd > .5) a.dir = U.dir4(q.x - a.x, q.y - a.y); if (dd <= sp) { a.x = q.x; a.y = q.y; a.trail.shift(); } else { a.x += (q.x - a.x) / dd * sp; a.y += (q.y - a.y) / dd * sp; } a.stride += Math.min(dd, sp); a.moving = true; }
      else {
        while (a.trail.length > 5) a.trail.shift(); if (Math.hypot(a.x - p.x, (a.y - p.y) * .75) >= near) return; a.hw = 7; a.hh = 4; let best = null; // 아론이 가는 길의 옆, 막히지 않은 쪽으로
        const base = p.moving ? p.aim : Math.atan2(a.y - p.y, a.x - p.x) || Math.PI, tries = p.moving ? [Math.PI / 2, -Math.PI / 2, 2.3, -2.3, Math.PI] : [0, .8, -.8, 1.6, -1.6, 2.4, -2.4, Math.PI]; for (const t of tries) { const x = p.x + Math.cos(base + t) * (near + 4), y = p.y + Math.sin(base + t) * (near + 4) * 1.25; if (this.blocked(x, y, 7, 4, true)) continue; const c = Math.hypot(x - a.x, y - a.y) + (p.moving ? 0 : Math.abs(t) * 6); if (!best || c < best.c) best = { x, y, c }; }
        if (!best) return; const dd = Math.hypot(best.x - a.x, best.y - a.y), sp = Math.min(dd, (p.moving ? 175 : 110) * DT); if (dd < 1) return; a.x += (best.x - a.x) / dd * sp; a.y += (best.y - a.y) / dd * sp; a.stride += sp; a.moving = true; if (!p.moving) a.dir = U.dir4(best.x - a.x, best.y - a.y); a.trail = [];
      }
    }
    zones() {
      const p = this.player; if (p.z > 0 || p.fall) return; const inR = r => p.x > r.x && p.x < r.x + r.w && p.y > r.y && p.y < r.y + r.h;
      for (const x of this.map.exits) if (inR(x) && this.test(x.vis)) {
        if (this.test(x.if)) { if (x.script) this.run(x.script); else this.travel(x.to, x.spawn); return; }
        const a = Math.atan2(p.y - x.y - x.h / 2, p.x - x.x - x.w / 2); this.move(p, Math.cos(a) * 14, Math.sin(a) * 14); if (x.deny) this.run(x.deny); else if (RW.sayHint && !this.script && !this.dialogue && !(this.temp.denyT > this.time)) { this.temp.denyT = this.time + 6; RW.sayHint(this, x); } return;
      }
      for (const t of this.map.triggers) if (!t.off && inR(t) && this.test(t.if)) { if (t.once !== false) { const k = 'ev_' + this.map.id + '_' + t.id; t.off = true; if (this.flag(k)) continue; this.set(k); } this.run(t.script, t); return; }
    }
    snapCam() { this.cam.zoom = 1; const c = this.camTarget(); this.cam.x = c.x; this.cam.y = c.y; }
    camTarget() {
      const W = this.map.w * T, H = this.map.def.pxH || this.map.h * T, z = 1 /* 화면을 키우면 도트가 굵어진다. 눈길을 줄 곳으로 옮기기만 한다 */, vw = RW.VIEW_W / 2 / z, vh = RW.VIEW_H / 2 / z, p = this.player, q = this.camTo || { x: p.x + Math.cos(p.aim) * 14, y: p.y - 14 + Math.sin(p.aim) * 10 };
      return { x: W < vw * 2 ? W / 2 : U.clamp(q.x, vw, W - vw), y: H < vh * 2 ? H / 2 : U.clamp(q.y, vh, H - vh), zoom: z };
    }
    stepCam() { const c = this.camTarget(), k = 1 - Math.exp(-DT * (this.camTo ? 3.2 : 7)); this.cam.x = U.lerp(this.cam.x, c.x, k); this.cam.y = U.lerp(this.cam.y, c.y, k); this.cam.zoom = U.lerp(this.cam.zoom, c.zoom, k); }
  }
  RW.World = World;
})(globalThis);
