// 맵을 붓질하듯 만드는 도구. 좌표는 전부 '칸' 단위(실수 가능)이고 결과에는 px로 저장된다.
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, T = RW.TILE;
  RW.MAPS = RW.MAPS || {};
  // 통행: 0 걷기, 1 벽, 2 물, 3 틈(뛰어 건널 수 있음). 섹션 파일에서 RW.TileKinds.새이름 = 값 으로 추가한다.
  RW.TileKinds = {
    grass: 0, grass_b: 0, grass_c: 0, flowers: 0, forest: 0, forest_flowers: 0, forest_path: 0, leaves: 0, path: 0, path_b: 0, soil: 0, soil_wet: 0, crop_dead: 0, crop_green: 0, tallgrass: 0, forest_tallgrass: 0, sand: 0,
    stone_floor: 0, wood_floor: 0, glass_floor: 0, cave_floor: 0, cave_floor_b: 0, tunnel_stone: 0, rubble: 0, stairs: 0, cave_stairs: 0, bridge_h: 0, bridge_v: 0, rail_h: 0, rail_v: 0, rail_broken: 0, metal_floor: 0,
    thicket: 1, cliff_top: 0, cliff_face: 1, cliff_base: 1, cliff_one: 1, forest_cliff_face: 1, forest_cliff_base: 1, forest_cliff_one: 1, cave_top: 1, cave_face: 1, cave_base: 1, cave_one: 1, wood_wall: 1, void: 1,
    water: 2, water_b: 2, lily: 2, sea: 2, pit: 3,
  };
  if (RW.TILES && RW.TILES.kinds) Object.assign(RW.TileKinds, RW.TILES.kinds); // 새 그림이 정한 걷기 값
  // 디자이너 PROPS가 없을 때의 발밑 충돌(px, 기준점 상대)
  const S = (w, h, up = h) => [-w / 2, -up, w, h];
  RW.PropSolids = {
    tree_a: S(18, 12), tree_b: S(18, 12), tree_pine: S(16, 12), tree_big: S(52, 26), blossom: S(24, 14), rock_s: S(20, 12), rock_l: S(42, 22), log: S(48, 14), stump: S(24, 14),
    fence_h: S(32, 8), fence_v: S(8, 32), lantern: S(8, 8), crate: S(26, 18), barrel: S(22, 14), pillar: S(20, 16), stalagmite: S(20, 14), crystal: S(22, 14), minecart: S(34, 20),
    well: S(40, 24), workbench: S(56, 20), ai_device: S(36, 20), stall: S(66, 26), scarecrow: S(10, 8), windmill: S(52, 28), cabin_ext: S(116, 58), house_bio: S(104, 56), house_trio: S(104, 56),
    greenhouse_ext: S(176, 74), tunnel_gate: null, sign: S(16, 8), boulder: S(26, 20), bush: S(24, 14),
  };
  class Builder {
    constructor(w, h, seed) {
      this.w = w; this.h = h; this.r = U.rng(seed);
      this.ground = new Array(w * h).fill('grass'); this.over = new Array(w * h).fill(null); this.solid = new Uint8Array(w * h);
      this.keep = new Uint8Array(w * h); // 길·광장: 장식을 뿌리지 않는 칸
      this.lvl = new Uint8Array(w * h); this.link = new Array(w * h).fill(null); this.face = new Array(w * h).fill('cliff'); this.isFace = new Uint8Array(w * h); this.nodrop = new Uint8Array(w * h);
      this.edges = []; this.decks = []; this.places = []; this.dark = undefined; this.music = undefined;
      this.props = []; this.ents = []; this.spawns = {}; this.exits = []; this.triggers = []; this.blocks = []; this.lights = []; this.forces = [];
    }
    in(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h; }
    set(x, y, t) { x = Math.floor(x); y = Math.floor(y); if (!this.in(x, y)) return; const i = y * this.w + x; if (!(t in RW.TileKinds)) throw new Error('모르는 타일: ' + t); this.ground[i] = t; this.solid[i] = RW.TileKinds[t]; this.over[i] = null; }
    get(x, y) { x = Math.floor(x); y = Math.floor(y); return this.in(x, y) ? this.ground[y * this.w + x] : 'void'; }
    deco(x, y, t) { if (this.in(x, y)) this.over[Math.floor(y) * this.w + Math.floor(x)] = t; }
    fill(t) { return this.rect(0, 0, this.w, this.h, t); }
    rect(x, y, w, h, t, keep) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) { this.set(i, j, t); if (keep) this.mark(i, j); } return this; }
    border(t, n = 1) { for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (x < n || y < n || x >= this.w - n || y >= this.h - n) this.set(x, y, t); return this; }
    // 울퉁불퉁한 타원
    blob(cx, cy, rx, ry, t, wob = .28, keep = false) {
      const s = this.r.int(1, 9999);
      for (let y = Math.floor(cy - ry * 1.5); y <= cy + ry * 1.5; y++) for (let x = Math.floor(cx - rx * 1.5); x <= cx + rx * 1.5; x++) {
        const dx = (x + .5 - cx) / rx, dy = (y + .5 - cy) / ry, a = Math.atan2(dy, dx);
        const lim = 1 + (U.smooth(Math.cos(a) * 2 + 9, Math.sin(a) * 2 + 9, s) - .5) * 2 * wob;
        if (dx * dx + dy * dy < lim * lim) { this.set(x, y, t); if (keep) this.mark(x, y); }
      } return this;
    }
    mark(x, y) { if (this.in(x, y)) this.keep[Math.floor(y) * this.w + Math.floor(x)] = 1; }
    // 점들을 잇는 길. only를 주면 그 타일 위에만 칠한다.
    road(pts, width, t, o = {}) {
      const s = this.r.int(1, 9999);
      for (let k = 0; k < pts.length - 1; k++) {
        const [x1, y1] = pts[k], [x2, y2] = pts[k + 1], m = Math.ceil(width + 2);
        for (let y = Math.floor(Math.min(y1, y2) - m); y <= Math.max(y1, y2) + m; y++) for (let x = Math.floor(Math.min(x1, x2) - m); x <= Math.max(x1, x2) + m; x++) {
          const wob = (U.smooth(x * .35, y * .35, s) - .5) * (o.wob ?? 1.1);
          if (U.segDist(x + .5, y + .5, x1, y1, x2, y2) + wob < width / 2 && !this.link[Math.max(0, y) * this.w + Math.max(0, x)] && (!o.only || o.only.includes(this.get(x, y))) && !(o.not && o.not.includes(this.get(x, y)))) { this.set(x, y, t); if (o.keep !== false) this.mark(x, y); }
        }
      } return this;
    }
    prop(name, x, y, o = {}) {
      const px = Math.round(x * T), py = Math.round(y * T), p = Object.assign({ name, x: px, y: py }, o); this.props.push(p);
      const d = RW.PROPS[name], s = o.solid !== undefined ? o.solid : d && d.solid !== undefined ? d.solid : RW.PropSolids[name];
      if (s) this.blocks.push({ x: px + s[0], y: py + s[1], w: s[2], h: s[3], prop: name });
      return p;
    }
    // px 단위 충돌 상자(배경 그림 위의 가구 등)
    block(x, y, w, h) { this.blocks.push({ x, y, w, h }); return this; }
    ent(kind, x, y, o = {}) { const e = Object.assign({}, o, { kind, x: Math.round(x * T), y: Math.round(y * T) }); this.ents.push(e); return e; }
    robot(id, x, y, o = {}) { return this.ent('robot', x, y, Object.assign({ id }, o)); }
    spawn(id, x, y, dir = 0) { this.spawns[id] = { x: (x + .5) * T, y: (y + .5) * T, dir }; }
    exit(x, y, w, h, to, spawn, o = {}) { this.exits.push(Object.assign({ x: x * T, y: y * T, w: w * T, h: h * T, to, spawn }, o)); }
    trigger(id, x, y, w, h, script, o = {}) { this.triggers.push(Object.assign({ id, x: x * T, y: y * T, w: w * T, h: h * T, script }, o)); }
    light(x, y, r, color) { this.lights.push({ x: x * T, y: y * T, r, color }); }
    // 바람·해류·컨베이어: 구역 안에서 초당 (fx,fy)px로 민다. if 조건으로 켜고 끈다
    force(x, y, w, h, fx, fy, o = {}) { this.forces.push(Object.assign({ x: x * T, y: y * T, w: w * T, h: h * T, fx, fy }, o)); }
    // 비어 있는 걷는 칸에 장식 소품(또는 물건 ent)을 뿌린다. 길과 표시된 칸은 비운다
    scatter(names, n, o = {}) {
      names = [].concat(names); let tries = n * 30; const [ax, ay, aw, ah] = o.area || [1, 1, this.w - 2, this.h - 2], gap = o.gap ?? 1.4;
      while (n > 0 && tries--) {
        const x = ax + this.r() * aw, y = ay + this.r() * ah, i = Math.floor(y) * this.w + Math.floor(x);
        if (!this.in(x, y) || this.solid[i] || this.keep[i] || (o.on && !o.on.includes(this.ground[i]))) continue;
        const far = (p, d) => Math.hypot(p.x / T - x, p.y / T - y) >= d;
        if (!this.props.every(p => far(p, p.wall ? .7 : gap)) || !this.ents.every(p => far(p, gap + .6))) continue;
        const nm = this.r.pick(names); if (o.ent) this.ent(nm, x, y, o.ent); else this.prop(nm, x, y, o.opts); n--;
      } return this;
    }
    tufts(t, density, on = ['grass'], seed = 77) { for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { const i = y * this.w + x; if (!this.keep[i] && !this.over[i] && on.includes(this.ground[i]) && U.smooth(x * .3, y * .3, seed) < density) this.over[i] = t; } return this; }
    // 덤불 칸 위에 나무를 심는다. 충돌은 칸이 맡으므로 소품은 그림만.
    plant(names, step = 1.25) {
      for (let y = .9, row = 0; y < this.h + 1; y += .92, row++) for (let x = (row % 2) * step / 2; x < this.w; x += step) {
        const jx = x + (this.r() - .5) * .5, jy = y + (this.r() - .5) * .35;
        if (this.get(jx, jy - .4) === 'thicket' && this.get(jx, Math.min(this.h - 1, jy)) === 'thicket') this.props.push({ name: this.r.pick(names), x: Math.round(jx * T), y: Math.round(jy * T), wall: true, v: this.r() });
      } return this;
    }
    // 문자 그림으로 방을 그린다: legend = {글자: 타일이름 | fn(x,y)}
    ascii(ox, oy, rows, legend) { rows.forEach((row, j) => [...row].forEach((c, i) => { const v = legend[c]; if (typeof v === 'function') v(ox + i, oy + j); else if (v) this.set(ox + i, oy + j, v); })); return this; }
    // 넓은 바닥 일부를 얼룩덜룩하게 다른 바닥으로 바꾼다(부드러운 얼룩, 비율 k)
    recolor(from, to, k, seed = 5) { for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { const n = y * this.w + x; if (this.ground[n] === from && !this.keep[n] && U.smooth(x * .16, y * .16, seed) < k) this.ground[n] = to; } return this; }
    // ---- 높낮이(형식은 docs/개발_받은편지.md) ----
    each(x, y, w, h, fn) { for (let j = Math.floor(y); j < y + h; j++) for (let i = Math.floor(x); i < x + w; i++) if (this.in(i, j)) fn(j * this.w + i, i, j); return this; }
    // 칸들을 lv층으로 올린다. 앞면은 남쪽 아래 칸에 저절로 깔린다. t를 주면 바닥도 칠한다
    raise(x, y, w, h, lv, o = {}) { return this.each(x, y, w, h, (n, i, j) => { if (o.only && !o.only.includes(this.ground[n])) return; if (o.t) this.set(i, j, o.t); this.lvl[n] = lv; if (o.face) this.face[n] = o.face; if (o.nodrop) this.nodrop[n] = 1; }); }
    // 둥근 단: blob과 같은 모양으로 올린다
    raiseBlob(cx, cy, rx, ry, lv, o = {}) { const s = this.r.int(1, 9999), wob = o.wob ?? .16; return this.each(cx - rx * 1.4, cy - ry * 1.4, rx * 2.8, ry * 2.8, (n, i, j) => { const dx = (i + .5 - cx) / rx, dy = (j + .5 - cy) / ry, a = Math.atan2(dy, dx), l = 1 + (U.smooth(Math.cos(a) * 2 + 9, Math.sin(a) * 2 + 9, s) - .5) * 2 * wob; if (dx * dx + dy * dy < l * l) { if (o.t) this.set(i, j, o.t); this.lvl[n] = lv; if (o.face) this.face[n] = o.face; } }); }
    // 앞면(남쪽)을 오르는 계단. y는 앞면의 첫 줄, d는 층 차이
    stairs(x, y, w, d = 1, t = 'stairs') { return this.each(x, y, w, d, (n, i, j) => { const l = this.lvl[(j + d) * this.w + i] || 0; this.set(i, j, t); this.link[n] = 'v'; this.lvl[n] = l; this.keep[n] = 1; }); }
    // 옆(동서)으로 오르는 계단
    stairsH(x, y, w, h, t = 'stairs_h') { return this.each(x, y, w, h, (n, i, j) => { this.set(i, j, t); this.link[n] = 'h'; this.keep[n] = 1; }); }
    // 앞면에 붙은 사다리(덩굴이면 t='cliff_vine')
    ladder(x, y, d = 2, t = 'ladder') { return this.each(x, y, 1, d, (n, i, j) => { this.link[n] = 'v'; this.lad = this.lad || []; this.lad.push([n, t, j - y, d]); this.keep[n] = 1; }); }
    // 위로도 아래로도 지나는 다리. 아래 땅은 그대로 두고 널만 얹는다
    deck(id, x, y, w, h, lv, axis = 'h', tile) { this.decks.push({ id, cx: x, cy: y, cw: w, ch: h, x: x * T, y: y * T, w: w * T, h: h * T, lvl: lv, axis, tile: tile || (axis === 'h' ? 'deck_wood_h' : 'deck_wood_v') }); this.each(x, y, w, h, n => { this.keep[n] = 1; }); return this; }
    place(id, label, x, y, r = 90, o = {}) { this.places.push(Object.assign({ id, label, x: x * T, y: y * T, r }, o)); return this; }
    onDeck(i, j) { return this.decks.some(d => i >= d.cx && i < d.cx + d.cw && j >= d.cy && j < d.cy + d.ch); }
    // 두 칸 사이를 걸어서 넘을 수 있는가(높이만 본다)
    joined(a, b, axis) { const p = this.link[a], q = this.link[b]; return !p && !q ? this.lvl[a] === this.lvl[b] : p && q ? true : (p || q) === axis; }
    // build가 끝난 뒤 한 번: 앞면을 깔고, 못 넘는 가장자리를 만든다
    // apron: 앞면 아래 덤불을 두 줄 걷어 벼랑이 보이게 하는 바닥. 나무를 심기(plant) 전에 불러야 한다
    finish(apron) {
      if (this.done || !this.lvl.some(v => v) && !this.lad) return this; this.done = true; const W = this.w, H = this.h, todo = [];
      for (let y = 0; y < H - 1; y++) for (let x = 0; x < W; x++) { const n = y * W + x; let d = this.lvl[n] - this.lvl[n + W]; for (let k = 1; d > 0 && k < d && y + k + 1 < H; k++) if (this.lvl[n] - this.lvl[n + (k + 1) * W] === k) d = k; if (d > 0 && !this.link[n]) todo.push([x, y, d, this.face[n]]); }
      for (const [x, y, d, st] of todo) for (let k = 1; k <= d && y + k < H; k++) { const n = (y + k) * W + x; this.isFace[n] = 1; if (this.link[n] || this.solid[n] === 1 && this.ground[n] !== 'thicket') continue; this.set(x, y + k, st + (d === 1 ? '_one' : k === d ? '_base' : '_face')); }
      if (apron) for (const [x, y, d] of todo) for (let k = 1; k <= 2; k++) if (this.get(x, y + d + k) === 'thicket' && y + d + k < H - 2 && !this.lvl[(y + d + k) * W + x]) this.set(x, y + d + k, apron);
      for (const [n, t, k, d] of this.lad || []) { const st = this.face[n - (k + 1) * W] || 'cliff'; this.ground[n] = st + (d === 1 ? '_one' : k === d - 1 ? '_base' : '_face'); this.solid[n] = 0; this.over[n] = t; }
      const run = (side, x, y, len, hi, lo) => this.edges.push(side === 'n' ? { side, x: x * T, y: y * T - 2, w: len * T, h: 4, hi, lo } : { side, x: x * T - 2, y: y * T, w: 4, h: len * T, hi, lo });
      const scan = (outer, inner, at, axis) => { for (let o = 1; o < outer; o++) { let cur = null; for (let i = 0; i <= inner; i++) { let e = null; if (i < inner) { const [a, b, bx, by] = at(o, i); if (this.solid[a] !== 1 && this.solid[b] !== 1 && !this.joined(a, b, axis) && !(this.onDeck(bx, by) !== this.onDeck(axis === 'h' ? bx - 1 : bx, axis === 'h' ? by : by - 1) && Math.max(this.lvl[a], this.lvl[b]) > 0 && this.decks.some(d => d.axis === axis && d.lvl === Math.max(this.lvl[a], this.lvl[b])))) e = { side: axis === 'v' ? 'n' : this.lvl[a] > this.lvl[b] ? 'e' : 'w', hi: Math.max(this.lvl[a], this.lvl[b]), lo: Math.min(this.lvl[a], this.lvl[b]), bx, by, i }; } if (cur && (!e || e.side !== cur.side || e.hi !== cur.hi || e.lo !== cur.lo)) { run(cur.side, cur.bx, cur.by, i - cur.i, cur.hi, cur.lo); cur = null; } if (e && !cur) cur = e; } } };
      scan(W, H, (x, y) => [y * W + x - 1, y * W + x, x, y], 'h'); scan(H, W, (y, x) => [(y - 1) * W + x, y * W + x, x, y], 'v');
      for (const e of this.edges) this.blocks.push({ x: e.x, y: e.y, w: e.w, h: e.h, edge: true });
      return this;
    }
    // 동굴: 바닥 바로 위의 벽 칸은 앞면으로 바꾼다
    caveFaces() { for (let y = 0; y < this.h - 1; y++) for (let x = 0; x < this.w; x++) if (this.get(x, y) === 'cave_top' && this.solid[(y + 1) * this.w + x] !== 1) this.set(x, y, this.get(x, y - 1) === 'cave_top' ? 'cave_face' : 'cave_one'); return this; }
  }
  RW.Builder = Builder;
  RW.Maps = {
    define(id, def) {
      def.id = id; RW.MAPS[id] = def; const { start, update } = def; // 층 처리는 모든 맵의 훅 앞에서 돈다. 높이가 없는 맵에서는 하는 일이 없다
      def.start = w => { RW.Levels.start(w); if (start) start(w); }; def.update = (w, dt) => { RW.Levels.step(w, dt); if (update && !w.script) update(w, dt); };
    },
    // flags에 따라 달라지는 맵이라 들어갈 때마다 새로 만든다(수 ms)
    build(id, G) {
      const d = RW.MAPS[id]; if (!d || !d.build) throw new Error('없는 맵: ' + id);
      const b = new Builder(d.w, d.h, d.seed || U.hash(id)); d.build(b, (G && G.flags) || {}, G); b.finish(); for (const k of b.decks) for (let j = 0; j < k.ch; j++) b.ent('deck', k.cx + k.cw / 2, k.cy + j, { deck: k, row: j });
      return { id, def: d, name: d.name, w: d.w, h: d.h, ground: b.ground, over: b.over, solid: b.solid, props: b.props, blocks: b.blocks, ents: b.ents, spawns: b.spawns, exits: b.exits, triggers: b.triggers, lights: b.lights, forces: b.forces, lvl: b.lvl, link: b.link, isFace: b.isFace, nodrop: b.nodrop, edges: b.edges, decks: b.decks, places: b.places, dark: b.dark ?? (d.dark || 0), music: b.music || d.music, bg: d.bg || null };
    },
  };
  // ---- 층: 아론이 선 층을 따라가며 다리의 위아래를 바꾸고, 턱에서 뛰어내린다 ----
  const L = RW.Levels = {
    cell(m, x, y) { const i = Math.floor(x / T), j = Math.floor(y / T); return i < 0 || j < 0 || i >= m.w || j >= m.h ? -1 : j * m.w + i; },
    deckAt: (m, x, y) => m.decks.find(d => x >= d.x && x < d.x + d.w && y >= d.y && y < d.y + d.h),
    // e가 선 층. 다리 위 칸과 계단에서는 오던 층을 지킨다
    next(m, x, y, lv) { const n = L.cell(m, x, y); if (n < 0 || !m.lvl) return lv || 0; return (m.link[n] || L.deckAt(m, x, y)) && lv !== undefined ? lv : m.lvl[n]; },
    of: (w, e) => e.lv ?? L.next(w.map, e.x, e.y),
    // 다리의 충돌을 lv에 맞춘다: 위에 있으면 난간, 아래에 있으면 양끝의 벽
    sync(w, lv) {
      const m = w.map; for (const d of m.decks) {
        const on = lv >= d.lvl; if (d.on === on) continue; d.on = on; for (const b of d.bl || []) w.delBlock(b); if (!d.under) { d.under = []; for (let j = d.cy; j < d.cy + d.ch; j++) for (let i = d.cx; i < d.cx + d.cw; i++) d.under.push([j * m.w + i, m.solid[j * m.w + i]]); }
        for (const [n, k] of d.under) m.solid[n] = on ? 0 : k; const side = (d.axis === 'h') === on; // 막을 변: 위에서는 다리 옆, 아래에서는 다리 끝
        d.bl = side ? [{ x: d.x, y: d.y - 2, w: d.w, h: 4 }, { x: d.x, y: d.y + d.h - 2, w: d.w, h: 4 }] : [{ x: d.x - 2, y: d.y, w: 4, h: d.h }, { x: d.x + d.w - 2, y: d.y, w: 4, h: d.h }]; for (const b of d.bl) { b.edge = true; w.addBlock(b); }
      }
    },
    start(w) { const p = w.player, m = w.map, same = p.lvMap === m.id; for (const d of m.decks) { d.on = undefined; d.bl = null; } p.lv = L.next(m, p.x, p.y, same ? p.lv : undefined); p.lvMap = m.id; p.climb = false; p.drop = null; L.sync(w, p.lv); },
    // dir쪽 턱에서 뛰어내리면 닿는 자리 {x,y,h}. 물이나 막힌 곳이면 null
    dropAt(w, x, y, dir, lv) {
      const m = w.map, n = L.cell(m, x, y); if (n < 0 || !lv || dir === 1 || m.link[n] || m.nodrop[n] || L.deckAt(m, x, y)) return null; const i = n % m.w, j = (n - i) / m.w, ok = (X, Y) => { const c = L.cell(m, X, Y); return c >= 0 && m.solid[c] === 0 && !m.link[c] && m.lvl[c] < lv && !L.deckAt(m, X, Y) && !w.blocked(X, Y, 9, 7, true) ? { x: X, y: Y, h: lv - m.lvl[c] } : null; };
      if (dir === 0) { for (let k = 1; k <= 4 && j + k < m.h; k++) { const c = n + k * m.w; if (m.isFace[c] && m.solid[c] === 1) continue; return k > 1 ? ok(x, (j + k + .5) * T) : null; } return null; }
      const s = dir === 2 ? -1 : 1, c = n + s; if (i + s < 0 || i + s >= m.w || m.solid[c] === 1 || m.lvl[c] >= lv || m.link[c]) return null; const X = (i + s + .5) * T; return ok(X, y + (lv - m.lvl[c]) * T) || ok(X, y);
    },
    step(w, dt) {
      const p = w.player, m = w.map; if (!m.lvl) return; if (p.fall) return; p.lv = L.next(m, p.x, p.y, p.lv); L.sync(w, p.lv); if (w.acid) w.acid.lv = L.next(m, w.acid.x, w.acid.y, w.acid.lv);
      const n = L.cell(m, p.x, p.y), over = n < 0 ? null : m.over[n]; p.climb = p.z <= 0 && (over === 'ladder' || over === 'cliff_vine'); if (p.climb) { w.temp.climb = true; w.temp.speed = .62; } else if (w.temp.climb) { w.temp.climb = false; delete w.temp.speed; }
      const h = w.input && w.input.held || {}, k = [h.down, h.up, h.left, h.right], dir = k.filter(Boolean).length === 1 ? k.findIndex(Boolean) : -1;
      if (dir < 0 || !p.pushed || p.z > 0 || p.atk || p.guard || p.hurtT > 0) { p.edgeT = 0; return; } const to = L.dropAt(w, p.x, p.y, dir, p.lv); if (!to) { p.edgeT = 0; return; } p.edgeT = (p.edgeT || 0) + dt; if (p.edgeT > .26) { p.edgeT = 0; w.run(L.hop(to, dir)); }
    },
    hop: (to, dir) => function* (w) {
      const p = w.player, a = { x: p.x, y: p.y }, dur = .3 + to.h * .08; let t = 0; p.drop = { t: 0, dur, h: to.h }; w.sfx('jump'); p.dir = dir;
      yield () => { t += RW.DT; const k = Math.min(1, t / dur); p.drop.t = t; p.x = U.lerp(a.x, to.x, k); p.y = U.lerp(a.y, to.y, k); p.z = Math.sin(k * Math.PI) * (16 + to.h * 8) + .01; return k >= 1; };
      p.z = 0; p.drop = null; p.lv = L.next(w.map, p.x, p.y); p.safe = { x: p.x, y: p.y }; L.sync(w, p.lv); w.sfx('land'); w.fx('dust', p.x, p.y, { n: 6 + to.h * 3 }); w.kick(to.h); if (w.acid) Object.assign(w.acid, { x: p.x, y: p.y - 6, trail: [], lv: p.lv });
    },
    // 걸어서 닿는 자리를 8px 격자로 훑는다. o: {jump 틈 뛰기, drop 뛰어내리기, avoid:[{x,y,r}], goal:{x,y,r}}
    flood(w, x, y, o = {}) {
      const S = 8, m = w.map, W = m.w * 4 + 1, ids = new Map(), q = [], jump = o.jump !== false, drop = o.drop !== false, key = (i, j, l) => (j * W + i) * 5 + l, was = w.player.lv;
      const free = (i, j, l, pits = true) => { L.sync(w, l); const X = i * S, Y = j * S; return !w.blocked(X, Y, 8, 5, pits) && !(o.avoid || []).some(a => Math.hypot(a.x - X, a.y - Y) < a.r); };
      const add = (i, j, l, from, how) => { const v = L.next(m, i * S, j * S, l), k = key(i, j, v); if (ids.has(k)) return; ids.set(k, q.length); q.push({ i, j, l: v, from, how }); }, l0 = o.lv ?? L.next(m, x, y, L.deckAt(m, x, y) ? was : undefined);
      let a = Math.round(x / S), b = Math.round(y / S); if (!free(a, b, l0)) { out: for (let r = 1; r < 6; r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) if (free(a + i, b + j, l0)) { a += i; b += j; break out; } if (!free(a, b, l0)) { L.sync(w, was || 0); return { q, near: () => false, at: () => -1 }; } } add(a, b, l0, -1);
      const D = [[0, 1], [0, -1], [-1, 0], [1, 0]]; let hit = -1;
      for (let h = 0; h < q.length; h++) {
        const { i, j, l } = q[h]; if (o.goal && Math.hypot(i * S - o.goal.x, j * S - o.goal.y) <= (o.goal.r || 12)) { hit = h; break; }
        for (let d = 0; d < 4; d++) { const [u, v] = D[d]; if (free(i + u, j + v, l)) { add(i + u, j + v, l, h, 'walk'); continue; }
          if (jump) for (let k = 2; k <= 7; k++) { if (!free(i + u, j + v, l, false) || !free(i + u * k, j + v * k, l, false)) break; if (free(i + u * k, j + v * k, l)) { add(i + u * k, j + v * k, l, h, 'jump'); break; } }
          if (drop && l > 0) { const t = L.dropAt(w, i * S, j * S, d, l); if (t) { const I = Math.round(t.x / S), J = Math.round(t.y / S); if (free(I, J, L.next(m, t.x, t.y))) add(I, J, undefined, h, 'drop'); } } }
      }
      L.sync(w, was || 0); const near = (px, py, r = 40) => q.some(c => Math.hypot(c.i * S - px, c.j * S - py) <= r); return { q, near, hit, at: (px, py, r = 12) => q.findIndex(c => Math.hypot(c.i * S - px, c.j * S - py) <= r) };
    },
    route(w, x, y, o = {}) { const p = w.player, f = L.flood(w, p.x, p.y, Object.assign({ lv: p.lv }, o, { goal: { x, y, r: o.r || 12 } })); if (!(f.hit >= 0)) return null; const out = []; for (let k = f.hit; k > 0; k = f.q[k].from) out.push({ x: f.q[k].i * 8, y: f.q[k].j * 8, how: f.q[k].how }); return out.reverse(); },
  };
})(globalThis);
