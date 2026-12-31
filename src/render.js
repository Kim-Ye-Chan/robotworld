// 화면 그리기: 타일, 캐릭터, 겹침 순서, 카메라. World의 상태를 읽기만 한다.
// 세계는 640x360 버퍼에 1:1 정수 좌표로 그리고, 화면 크기에 맞춘 정수 배율로 옮긴다. 글자는 큰 화면에 바로 쓴다.
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, T = 32, VW = 640, VH = 360, CH = 8, CP = CH * T;
  const DIR = ['down', 'up', 'left', 'right'], ACT = { warn: 0, attack: 1, exposed: 2, broken: 3 };
  const FLAT = new Set(['drill_hole', 'web_bridge', 'web_bridge_v', 'vine_bridge', 'vine_bridge_v', 'plank', 'mat', 'puddle', 'drip_pool']), isFlat = n => FLAT.has(n) || /(^|_)(rug|mat|carpet|light)$/.test(n);

  // ---- 그림 불러오기 ----
  // 휴대폰(RW.LITE)은 기억 장치가 작다. 쓸 때 부르고, 펼친 크기가 CAP을 넘으면 오래 안 쓴 것부터 내려놓는다. 다시 필요하면 또 부른다
  RW.LITE = !!(g.location && /[?&]touch\b/.test(g.location.search || '')) || !!(g.matchMedia && g.matchMedia('(pointer:coarse)').matches);
  // 휴대폰에는 자판이 없다. 안내에 나오는 자판 글자를 화면 단추의 이름으로 바꾼다. strict면 뒤에 조사가 붙은 것만(대사용)
  const NAME = { WASD: '스틱', E: '행동', J: '치기', K: '막기', L: '도구', Q: '느리게', R: '바꿈', H: '먹기', F: '메뉴', Space: '뛰기', Tab: '가방', Esc: '메뉴' };
  RW.keyName = k => RW.LITE ? (k === 'W' ? '스틱' : /^[ASD]$/.test(k) ? '' : NAME[k] || k) : k;
  RW.keyText = (s, strict, on = RW.LITE) => !on || !s ? s : String(s).replace(/(?<![A-Za-z0-9])(WASD|Space|Tab|Esc|[EJKLQRHF])(?![A-Za-z0-9])(를|을|으로|로|는|은)?/g, (m, k, j) => strict && !j ? m : NAME[k] + ' 단추' + ({ 을: '를', 를: '를', 으로: '로', 로: '로', 은: '는', 는: '는' }[j] || ''));
  const cache = new Map(), failed = [], pins = new Set(), CAP = 150e6, now = () => (g.performance ? g.performance.now() : 0); let pending = 0, held = 0;
  const Img = RW.Img = {
    failed, pin: src => pins.add(src), pending: () => pending, held: () => held,
    get(src) {
      if (!src) return null; let r = cache.get(src);
      if (!r) {
        const i = new Image(); r = { i, ok: false, bytes: 0, t: 0 }; pending++;
        r.p = new Promise(done => {
          const end = () => { pending--; done(); }, ok = q => { if (q) r.i = q; r.ok = true; r.bytes = (r.i.width || 0) * (r.i.height || 0) * 4; held += r.bytes; end(); };
          i.onload = () => { if (typeof createImageBitmap === 'function') createImageBitmap(i).then(ok, () => ok()); else ok(); };
          i.onerror = () => { r.tries = (r.tries || 0) + 1; if (RW.LITE && r.tries < 3) { setTimeout(() => { i.src = src + (src.includes('?') ? '&' : '?') + 'r=' + r.tries; }, 600 * r.tries); return; } failed.push(src); end(); }; // 휴대폰 통신은 가끔 끊긴다. 두 번 더 청한다
        }); i.src = src; cache.set(src, r);
      }
      r.t = now(); return r.ok ? r.i : null;
    },
    load(list, onEach) { let n = 0; return Promise.all(list.map(s => { this.get(s); return cache.get(s).p.then(() => onEach && onEach(++n, list.length)); })); },
    // 내려놓을 것 고르기: 크기 합이 cap 아래로 갈 때까지 오래된 순서로. 방금 쓴 것과 고정한 것은 두고 간다
    stale(L, cap, t, keep = 6000) { let sum = L.reduce((a, q) => a + q.bytes, 0); const out = []; for (const q of L.filter(e => !e.pin && t - e.t > keep).sort((a, c) => a.t - c.t)) { if (sum <= cap) break; out.push(q.src); sum -= q.bytes; } return out; },
    sweep() { const L = [...cache].filter(([, r]) => r.ok).map(([src, r]) => ({ src, bytes: r.bytes, t: r.t, pin: pins.has(src) })); for (const src of Img.stale(L, CAP, now())) { const r = cache.get(src); cache.delete(src); held -= r.bytes; if (r.i.close) r.i.close(); } },
  };
  if (RW.LITE && g.setInterval && g.document) g.setInterval(() => Img.sweep(), 2000);

  // ---- 계산(화면 없이 검사한다) ----
  const V = RW.View = {
    fit(w, h, dpr = 1) { const k = Math.min(w / VW, h / VH); return { k, w: Math.floor(VW * k * 100) / 100, h: Math.floor(VH * k * 100) / 100, scale: U.clamp(Math.ceil(k * dpr - .05), 1, 4) }; },
    origin: cam => ({ x: Math.round(cam.x - VW / 2), y: Math.round(cam.y - VH / 2) }),
    // 한 축의 화면 원점. prev={cam,off}. 카메라가 멈춰 있으면 카메라를, 움직이면 아론과의 간격을 기준으로 반올림한다
    steady(cam, p, prev) { const pr = Math.round(p); let off; if (!prev || Math.abs(cam - prev.cam) < .02 || Math.abs(cam - prev.cam) > 40) off = Math.round(cam) - pr; else { const want = cam - p; off = Math.abs(want - prev.off) < .8 ? prev.off : Math.round(want); } return { cam, off, at: pr + off }; },
    // 문 안쪽이 아니고 어둡지 않으면 해가 든다. 맵이 def.indoor로 정할 수 있다
    sunny: m => !m.dark && !m.bg && !(m.def && m.def.indoor) && !/house|greenhouse|cabin|hall|tunnel|room/.test(m.id || ''),
    toScreen: (x, y, o, z) => ({ x: (x - o.x - VW / 2) * z + VW / 2, y: (y - o.y - VH / 2) * z + VH / 2 }),
    order: a => { a.forEach((q, i) => { q.i = i; }); return a.sort((p, q) => p.y - q.y || p.i - q.i); },
    // 소품 그림이 q의 몸을 가리는가
    hides(d, x, y, q) { const l = x - d.anchor[0], t = y - d.anchor[1], cy = q.y - 26 - (q.z || 0); return q.y < y - 2 && q.x > l + d.rect[2] * .1 && q.x < l + d.rect[2] * .9 && cy > t + 4 && cy < y; },
    robotPose(e, S) {
      let id = e.sprite || e.id; if (e.repaired && S[id + '_fixed']) id += '_fixed'; const s = S[id]; if (!s) return null; const r = s.rows, n = s.frames || 4, d = DIR[e.dir] || 'down';
      if (e.rowAnim && r[e.rowAnim] !== undefined) { const a = e.rowAnim, t = e.t || 0, loop = /idle/.test(a); return { id, row: r[a], col: loop ? Math.floor((e.clock || t) * 4) % n : Math.min(n - 1, Math.floor(t * ({ raise: 4, slam: 12, one_throw: 4, open: 5, fall: 3 }[a] || 6))) }; }
      if (e.act in ACT) { const side = r['act_' + d]; if (e.act === 'broken' || e.act === 'exposed' || d === 'down' || side !== undefined) { const row = side !== undefined ? side : r.act; if (row !== undefined) return { id, row, col: ACT[e.act] }; } }
      const row = r[d] !== undefined ? r[d] : r.down !== undefined ? r.down : 0; return { id, row, col: e.moving ? Math.floor((e.stride || 0) / 9) % n : 0 };
    },
    playerPose(w, S) {
      const p = w.player, i = RW.ITEMS[w.G.weapon] || {}, base = i.upgradeFrom || w.G.weapon, id = S['aaron_act_' + base] ? 'aaron_act_' + base : 'aaron_act', r = S[id].rows, d = p.dir;
      if (p.climb) { const c = S.aaron_field && S.aaron_field.rows.climb !== undefined ? S.aaron_field : null, k = Math.floor((p.stride || 0) / 9) % 4; return c ? { id: 'aaron_field', row: c.rows.climb, col: k } : { id: 'aaron', row: S.aaron.rows.up, col: k }; }
      if (p.swim && S.aaron_dive) { const s = S[p.atk && S.aaron_dive_act ? 'aaron_dive_act' : 'aaron_dive'], q = s.rows, row = p.atk ? q['atk_' + DIR[d]] ?? q[DIR[d]] ?? 0 : q[DIR[d]] ?? 0; return { id: p.atk && S.aaron_dive_act ? 'aaron_dive_act' : 'aaron_dive', row, col: p.atk ? Math.min(3, Math.floor(p.atk.t / p.atk.dur * 4)) : Math.floor((p.moving ? p.stride / 16 : w.time * 2)) % 4 }; }
      if (p.atk) { const t = p.atk.t > .2 ? p.atk.t - .2 : p.atk.t; return { id, row: r['atk_' + DIR[d]], col: t < .05 ? 0 : t < .1 ? 1 : t < .17 ? 2 : 3 }; }
      if (p.hurtT > 0 || w.mode === 'dead') return { id, row: r.hit, col: d };
      if (p.shootT !== undefined && w.time - p.shootT < .35) return { id, row: r.aim, col: d };
      if ((p.fixing || w.G.flags.acid_fixing && w.input && w.input.held.act) && S.aaron_field && S.aaron_field.rows.repair_down !== undefined) { const f = S.aaron_field, k = 'repair_' + DIR[d]; return { id: 'aaron_field', row: f.rows[k], col: V.phase(f, { name: 'repair', t: w.time, hold: true }, k) }; }
      if (p.fixing || w.G.flags.acid_fixing && w.input && w.input.held.act) return { id, row: r.repair, col: d };
      if (p.z > 0) return { id, row: r.jump, col: d };
      if (p.guard) return { id, row: r.guard, col: d };
      return { id: 'aaron', row: S.aaron.rows[DIR[d]], col: p.moving ? Math.floor(p.stride / 13) % 4 : 1, idle: !p.moving };
    },
    // 줍기, 살펴보기, 문 열기: 화면에만 있는 짧은 동작. a={name,t,dur}
    actPose(a, d, S) {
      const f = S.aaron_field, key = f && f.rows[a.name + '_' + DIR[d]] !== undefined ? a.name + '_' + DIR[d] : a.name, row = f && f.rows[key]; if (row !== undefined) return { id: 'aaron_field', row, col: V.phase(f, a, key) };
      if (a.name === 'open') return { id: 'aaron', row: S.aaron.rows[DIR[d]], col: 0, lean: a.t < a.dur * .6 ? 2 : 1 };
      return S.aaron_act ? { id: 'aaron_act', row: S.aaron_act.rows.repair, col: d } : null;
    },
    // 준비 → 도는 동작 → 회수. a.hold면 가운데를 되풀이하고, a.end부터 회수한다. 끝나면 a.done
    phase(f, a, key) {
      const n = (f.n && f.n[key]) || f.frames || 4, fps = (f.fps && f.fps[a.name]) || 8, [p, q, r] = (f.phase && f.phase[a.name]) || [[], [...Array(n).keys()], []], k = Math.floor(a.t * fps); if (k < p.length) return p[k];
      if (a.end === undefined) { const j = k - p.length; if (a.hold || j < q.length) return q[j % q.length]; a.end = a.t; } const e = Math.floor((a.t - a.end) * fps); if (e < r.length) return r[e]; a.done = true; return r.length ? r[r.length - 1] : q[q.length - 1];
    },
    // 물건의 그림: {prop} | {sprite} | {draw} | {none}. 없으면 null
    artOf(e, w) {
      if (e.draw) return { draw: e.draw }; const h = V.things[e.kind]; if (h) { const a = h(e, w); if (a) return a; }
      if (e.kind === 'robot' || e.kind === 'npc') return RW.SPRITES[e.sprite || e.id] ? { sprite: true } : null;
      if (/_watch$/.test(e.kind)) return { none: true }; const n = e.art || e.sprite || e.kind; return RW.PROPS[n] ? { prop: n } : RW.SPRITES[n] ? { sprite: true } : null;
    },
    // 섹션 파일이 RW.View.things.새종류 = (e,w)=>({prop:'이름'}) 으로 덧붙인다
    things: {
      look: () => ({ none: true }), bread_test: () => ({ none: true }),
      chest: e => ({ prop: e.open ? 'chest_open' : 'chest' }), lever: e => ({ prop: e.on ? 'lever_on' : 'lever' }), valve: e => ({ prop: e.on ? 'valve_on' : 'valve' }),
      bush: (e, w) => ({ prop: e.id ? 'bush_berry' : w.map.def.bush === 'forest' ? 'bush_dark' : (Math.round(e.x) & 1) ? 'bush' : 'bush_b' }), bench: () => ({ prop: 'workbench' }),
      pickup: e => ({ prop: RW.PROPS['item_' + e.item] ? 'item_' + e.item : 'item_bit', glow: true }), acid_seat: (e, w) => ({ frame: ['acid_off', 0, e.wake ? Math.min(3, 1 + Math.floor((w.time - e.wake) * 3)) : 0] }),
      loose_stone: () => ({ prop: 'rock_v3' }), boss_part: () => ({ prop: 'greedy_arm_debris', glow: true }), capsule: (e, w) => ({ frame: ['greedy_capsule', 0, Math.floor(w.time * 8) % 4] }), arrow: () => ({ draw: 'arrow' }),
      gate: e => ({ prop: e.art && RW.PROPS[e.art] ? e.art : 'gate', gate: true }), barrier: e => ({ prop: e.art || 'rubble_pile' }),
    },
  };

  // ---- 그리기 ----
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return x; };
  // 풀밭에 찍는 작은 도장 아홉 개(6x6): 들꽃 다섯, 자갈 둘, 풀잎 둘
  let stampC = null;
  function stamps() {
    if (stampC) return stampC; const x = mk(54, 6), dot = (n, c, a, b, w = 1, h = 1) => { x.fillStyle = c; x.fillRect(n * 6 + a, b, w, h); };
    ['#fff6d8', '#ffd45e', '#ffb3c7', '#c9b8ff', '#e8dcff'].forEach((c, n) => { dot(n, '#2f5a2c', 1, 3, 1, 2); dot(n, c, 0, 1, 3, 1); dot(n, c, 1, 0, 1, 3); dot(n, '#e08a2e', 1, 1); });
    ['#9a929c', '#77727e'].forEach((c, k) => { dot(5 + k, '#3d3844', 0, 3, 4, 1); dot(5 + k, c, 0, 1, 4, 2); dot(5 + k, '#c4bcc2', 0, 1, 2, 1); });
    [['#8fbf4a', '#3f6d28'], ['#3f6a48', '#1f3a32']].forEach(([c, e], k) => { dot(7 + k, e, 0, 5, 5, 1); dot(7 + k, c, 0, 3, 1, 2); dot(7 + k, c, 2, 1, 1, 4); dot(7 + k, c, 4, 2, 1, 3); }); return stampC = x.canvas;
  }
  const shadows = new Map();
  function shadowImg(rx, ry) { const k = rx + ',' + ry; let s = shadows.get(k); if (!s) { const x = mk(rx * 2 + 1, ry * 2 + 1); x.fillStyle = '#150a1e'; for (let j = -ry; j <= ry; j++) { const h = Math.round(rx * Math.sqrt(Math.max(0, 1 - j * j / (ry * ry + .01)))); x.fillRect(rx - h, j + ry, h * 2 + 1, 1); } s = x.canvas; shadows.set(k, s); } return s; }

  class Renderer {
    constructor(canvas) { this.out = canvas.getContext('2d'); this.canvas = canvas; this.b = mk(VW, VH); this.tint = mk(256, 256); this.S = 1; this.now = 0; this.o = { x: 0, y: 0 }; this.fx = new RW.Fx(this); this.fps = 60; this.sh = mk(VW, VH); this.act = null; this.idleT = 0; }
    // 아론의 짧은 동작을 시작한다: 'pick' 줍기, 'look' 살펴보기, 'open' 열기, 'sit' 앉기, 'turn' 둘러보기
    pose(name, hold) { if (this.act && this.act.name === name && !this.act.done) return; this.act = { name, t: 0, dur: .5, hold: !!hold }; }
    // 상태를 보고 동작을 고른다: 물건을 살피는 대사 동안은 숙이고, 오래 서 있으면 둘러본다
    acting(w, dt) {
      const p = w.player, a = this.act, d = w.dialogue, t = w.promptTarget; if (!d && t) this.near = { k: t.e.kind, at: this.now };
      if (d && !this.talk) { this.talk = true; if (this.near && this.now - this.near.at < .5 && !p.moving && !d.who && /look|chest|sign|lever|valve|acid_seat|pushbox|barrier/.test(this.near.k)) this.pose('look', true); } if (!d) { if (this.talk && this.act && this.act.name === 'look') this.act.hold = false; this.talk = false; }
      const still = !p.moving && !d && !w.script && !w.menu && w.mode === 'play'; this.idleT = still && !a ? this.idleT + dt : 0; if (this.idleT > 6) { this.idleT = -5; this.pose('turn'); }
      if (a) { a.t += dt; const f = RW.SPRITES.aaron_field, has = f && (f.rows[a.name + '_down'] !== undefined || f.rows[a.name] !== undefined); if (p.moving || p.z > 0 || a.done || (!has && a.t >= a.dur && !a.hold)) this.act = null; }
    }
    resize(scale) { this.S = scale; this.canvas.width = VW * scale; this.canvas.height = VH * scale; this.out.imageSmoothingEnabled = false; }
    setMap(map, same) {
      this.map = map; this.chunks = new Map(); this.bins = new Map(); if (!same) { this.fx.reset(); this.act = null; this.ox = this.oy = null; this.cover = { t: 0 }; this.queue = null; } this.flat = []; this.sun = V.sunny(map);
      map.props.forEach(p => { const d = RW.PROPS[p.name]; if (!d) return; p.d = d; p.a = 1; if (isFlat(p.name)) { this.flat.push(p); return; } const k = (p.x >> 8) + ',' + (p.y >> 8); if (!this.bins.has(k)) this.bins.set(k, []); this.bins.get(k).push(p); });
    }
    // 보이는 덩어리부터 ms만큼만 굽는다. 다 구웠으면 참. 물이 있으면 네 장 모두
    bake(o, ms, wide = 0) {
      const t0 = performance.now(), m = this.map, L = [], a = Math.max(0, (o.x >> 8) - wide), b = Math.max(0, (o.y >> 8) - wide), c = Math.min(Math.ceil(m.w / CH) - 1, ((o.x + VW) >> 8) + wide), d = Math.min(Math.ceil(m.h / CH) - 1, ((o.y + VH) >> 8) + wide);
      for (let j = b; j <= d; j++) for (let i = a; i <= c; i++) { const k = this.chunks.get(i + ',' + j); if (!k || !k.known) L.push([i, j, 0]); else if (k.water) for (let f = 0; f < 4; f++) if (!k.f[f]) L.push([i, j, f]); }
      for (const q of L) { this.chunk(...q); if (performance.now() - t0 > ms) return q === L[L.length - 1]; } return true;
    }
    // 타일을 256px 덩어리로 구워 둔다. 물이 있는 덩어리는 네 장
    chunk(cx, cy, fr) {
      const key = cx + ',' + cy; let c = this.chunks.get(key); if (!c) this.chunks.set(key, c = { f: [], water: false }); const n = c.known && !c.water ? 0 : fr; if (c.f[n]) return c.f[n];
      const m = this.map, TL = RW.TILES, sheetOf = n2 => Img.get((TL.sheetOf && TL.sheetOf[n2]) || TL.src); if (!Img.get(TL.src)) return null; let late = false; const x = mk(CP, CP), get = (i, j) => { const q = i < 0 || j < 0 || i >= m.w || j >= m.h ? null : m.ground[j * m.w + i]; return q === 'thicket' ? 'forest' : q; };
      const put = (nm, i, j) => { const a = TL.anim[nm] || (TL.edged[nm] === 'water' ? TL.anim.water : null); if (a) { c.water = true; nm = a[n]; } const q = RW.tileCell(nm, i, j), sheet = q && sheetOf(nm); if (q && !sheet) late = true; if (sheet) x.drawImage(sheet, q[0] * T, q[1] * T, T, T, (i - cx * CH) * T, (j - cy * CH) * T, T, T); };
      const under = (i, j) => { for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [2, 0], [-2, 0], [0, 2], [0, -2], [3, 0], [-3, 0]]) { const q = get(i + a, j + b); if (q && /water|sea|deep|pit|flood|cloud|ocean|stream/.test(q) && !/_|floor/.test(q.replace('water_b', 'water'))) return q; } return m.dark ? 'pit' : null; };
      for (let j = cy * CH; j < cy * CH + CH; j++) for (let i = cx * CH; i < cx * CH + CH; i++) {
        const nm = get(i, j); if (!nm) continue; if (/^bridge/.test(nm)) { const u = under(i, j); if (u) put(u, i, j); } else if (nm === 'lily') put('water', i, j);
        for (const l of RW.tileLayers(get, i, j)) put(l, i, j); const o = m.over[j * m.w + i]; if (o && !/tallgrass/.test(o)) put(o, i, j);
      }
      if (this.sun) this.meadow(x, m, cx, cy); this.shade(x, m, cx, cy);
      if (late) return x.canvas; c.known = true; return c.f[c.water ? n : 0] = x.canvas;
    }
    // 풀밭의 결: 큰 얼룩으로 밝기를 흔들고, 빈 자리에 들꽃·자갈·토끼풀을 놓는다
    meadow(x, m, cx, cy) {
      const N = CH + 2, S = U.hash(m.id) % 997, at = (i, j) => i < 0 || j < 0 || i >= m.w || j >= m.h ? null : m.ground[j * m.w + i], soft = /^(grass|forest|flowers|leaves|cliff_top|forest_cliff_top|forest_flowers)(_[bc])?$/, k = this.noise || (this.noise = mk(N, N)), I0 = k.createImageData(N, N), D = I0.data; let any = false;
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const I = cx * CH + i - 1, J = cy * CH + j - 1, g = at(I, J); if (!g || !soft.test(g)) continue; any = true; const n = U.smooth(I * .21, J * .21, S) - .5, q = (j * N + i) * 4; D.set(n < 0 ? [12, 40, 44, Math.min(61, -n * 153)] : [255, 232, 140, Math.min(33, n * 82)], q); }
      if (!any) return; k.putImageData(I0, 0, 0); x.imageSmoothingEnabled = true; x.drawImage(k.canvas, 0, 0, N, N, -T, -T, N * T, N * T); x.imageSmoothingEnabled = false;
      const st = stamps(); for (let j = 0; j < CH; j++) for (let i = 0; i < CH; i++) {
        const I = cx * CH + i, J = cy * CH + j, g = at(I, J); if (!g || !/^(grass|forest)(_[bc])?$/.test(g) || m.over[J * m.w + I]) continue; const p = U.smooth(I * .3 + 40, J * .3, S + 7), wood = g[0] === 'f';
        for (let q = 0; q < 2; q++) { let h = Math.imul(I * 374761393 + J * 668265263 + q * 1274126177 + S, 1103515245); h = Math.imul(h ^ (h >>> 13), 1274126177); h = (h ^ (h >>> 16)) >>> 0; const roll = h % 100; if (roll > (p > .55 ? 62 : 26)) continue;
          const v = (h >>> 8) & 3, n = p > .55 && roll < 40 ? (wood ? 3 + (v & 1) : v % 3) : roll < 14 ? 5 + +wood : 7 + +wood; x.drawImage(st, n * 6, 0, 6, 6, i * T + 2 + ((h >>> 10) % 25), j * T + 2 + ((h >>> 18) % 25), 6, 6); } }
    }
    // 덩어리에 굽는 명암: 숲 그늘은 부드럽게, 앞면 밑과 단의 턱에는 그림자
    shade(x, m, cx, cy) {
      const ox = cx * CP, oy = cy * CP, at = (i, j) => i < 0 || j < 0 || i >= m.w || j >= m.h ? null : m.ground[j * m.w + i], N = CH + 2, k = mk(N, N); let any = false;
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if ((at(cx * CH + i - 1, cy * CH + j - 1) || 'thicket') === 'thicket' && at(cx * CH + i - 1, cy * CH + j - 1) !== undefined) { k.fillStyle = 'rgba(18,14,40,.6)'; k.fillRect(i, j, 1, 1); any = true; }
      if (any) { x.imageSmoothingEnabled = true; x.drawImage(k.canvas, 0, 0, N, N, -T, -T, N * T, N * T); x.imageSmoothingEnabled = false; }
      for (let j = cy * CH; j < cy * CH + CH; j++) for (let i = cx * CH; i < cx * CH + CH; i++) { const up = at(i, j - 1), q = at(i, j); if (!q || !up || !/_(face|base|one)$/.test(up) || /_(face|base|one|top|wall)$|^cave_top/.test(q)) continue; for (let n = 0; n < 4; n++) { x.fillStyle = `rgba(16,8,30,${[.36, .26, .16, .08][n]})`; x.fillRect(i * T - ox, j * T - oy + n * 3, T, 3); } }
      for (const e of m.edges || []) {
        const l = e.x - ox, t = e.y - oy; if (l > CP + 16 || t > CP + 16 || l + e.w < -16 || t + e.h < -16) continue; const dh = Math.max(1, (e.hi || 1) - (e.lo || 0));
        if (e.side === 'n') { x.fillStyle = 'rgba(16,8,30,.3)'; x.fillRect(l, t - 1, e.w, 3); x.fillStyle = 'rgba(255,244,200,.34)'; x.fillRect(l, t + 2, e.w, 2); }
        else if (e.side === 'e') { for (let n = 0; n < 4; n++) { x.fillStyle = `rgba(16,8,30,${[.38, .27, .17, .08][n]})`; x.fillRect(l + 2 + n * (2 + dh), t, 2 + dh, e.h); } x.fillStyle = 'rgba(20,10,30,.55)'; x.fillRect(l + 1, t, 1, e.h); }
        else if (e.side === 'w') { x.fillStyle = 'rgba(16,8,30,.26)'; x.fillRect(l - 1, t, 3, e.h); x.fillStyle = 'rgba(255,244,200,.3)'; x.fillRect(l + 2, t, 2, e.h); }
      }
    }
    // 소품의 실루엣을 눕혀 만든 해 그림자(빛은 왼쪽 위). 처음 한 번만 만든다
    cast(d) {
      if (d._cast !== undefined) return d._cast; const i = Img.get(d.src); if (!i) return null; const [sx, sy, w, h] = d.rect, [ax, ay] = d.anchor, H = Math.min(ay, 150), W = Math.ceil(w + H * .5) + 2, HH = Math.ceil(H * .3) + 6; if (H < 22) return d._cast = null;
      const x = mk(W, HH); x.setTransform(1, 0, -.5, -.3, .5 * ay, .3 * ay + 2); x.drawImage(i, sx, sy, w, h, 0, 0, w, h); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#150a2a'; x.fillRect(0, 0, W, HH); return d._cast = { c: x.canvas, dx: -ax, dy: -4, w: W, h: HH };
    }
    // 키 큰 풀: 아래는 붙어 있고 위만 바람에 흔들린다. 누가 지나가면 크게 눕는다
    grass(b, w) {
      const m = w.map, o = this.o, x0 = Math.max(0, Math.floor(o.x / T)), y0 = Math.max(0, Math.floor(o.y / T)), x1 = Math.min(m.w - 1, Math.floor((o.x + VW) / T)), y1 = Math.min(m.h - 1, Math.floor((o.y + VH) / T)), who = [w.player, w.acid, ...w.ents.filter(e => e.moving && !e.hidden)].filter(e => e && (e.moving || e === w.player && e.z > 0));
      for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
        const nm = m.over[j * m.w + i]; if (!nm || !/tallgrass/.test(nm)) continue; const q = RW.tileCell(nm, i, j), s = Img.get((RW.TILES.sheetOf && RW.TILES.sheetOf[nm]) || RW.TILES.src); if (!q || !s) continue;
        let dx = Math.round(Math.sin(this.now * 1.7 + i * .55 + j * .3) * 1.3); for (const e of who) { const a = i * T + 16 - e.x, c = j * T + 20 - e.y; if (a * a + c * c < 700) { dx = (a >= 0 ? 1 : -1) * (2 + (Math.floor(this.now * 14) % 2)); break; } }
        const tall = (a, c) => a >= 0 && c >= 0 && a < m.w && c < m.h && /tallgrass/.test(m.over[c * m.w + a] || ''), h = (i * 73856093 ^ j * 19349663) >>> 0, L = tall(i - 1, j) ? 0 : 3 + h % 12, R = tall(i + 1, j) ? 0 : 3 + (h >> 4) % 12, w0 = T - L - R; if (w0 < 6) continue;
        const X = i * T + L, Y = j * T + (tall(i, j - 1) && tall(i, j + 1) ? 0 : (h >> 8) % 7 - 3), u = q[0] * T + L, v = q[1] * T; if (tall(i, j - 1)) b.drawImage(s, u, v, w0, T, X, Y - 16, w0, T); b.drawImage(s, u, v + 14, w0, 18, X, Y + 14, w0, 18); b.drawImage(s, u, v + 7, w0, 7, X + Math.round(dx / 2), Y + 7, w0, 7); b.drawImage(s, u, v, w0, 7, X + dx, Y, w0, 7);
      }
    }
    prop(b, d, x, y, a = 1) { const i = Img.get(d.src); if (!i) return; if (a < 1) b.globalAlpha = a; b.drawImage(i, d.rect[0], d.rect[1], d.rect[2], d.rect[3], x - d.anchor[0], y - d.anchor[1], d.rect[2], d.rect[3]); if (a < 1) b.globalAlpha = 1; }
    // o: {a 투명도, flash 0..1, rot, color}
    sprite(b, id, row, col, x, y, o = {}) {
      const s = RW.SPRITES[id], i = s && Img.get(s.src); if (!i) return; const [w, h] = s.cell; x = Math.round(x); y = Math.round(y); let im = i, sx = col * w, sy = row * h;
      if (o.flash > 0) { const t = this.tint; if (t.canvas.width < w || t.canvas.height < h) { t.canvas.width = Math.max(256, w); t.canvas.height = Math.max(256, h); } t.globalCompositeOperation = 'source-over'; t.globalAlpha = 1; t.clearRect(0, 0, w, h); t.drawImage(i, sx, sy, w, h, 0, 0, w, h); t.globalCompositeOperation = 'source-atop'; t.globalAlpha = Math.min(1, o.flash); t.fillStyle = o.color || '#fff'; t.fillRect(0, 0, w, h); im = t.canvas; sx = sy = 0; }
      const a0 = b.globalAlpha; if (o.a !== undefined) b.globalAlpha = o.a;
      if (o.rot || o.sx) { b.save(); b.translate(x, y - (o.pivot || 0)); if (o.rot) b.rotate(o.rot); if (o.sx) b.scale(o.sx, o.sy || o.sx); b.drawImage(im, sx, sy, w, h, -s.anchor[0], -s.anchor[1] + (o.pivot || 0), w, h); b.restore(); } else if (o.sink) { const c = Math.round(s.anchor[1] * .72), X = x - s.anchor[0], Y = y - s.anchor[1]; b.drawImage(im, sx, sy + c, w, h - c, X, Y + c, w, h - c); b.drawImage(im, sx, sy, w, c, X, Y + o.sink, w, c); } else b.drawImage(im, sx, sy, w, h, x - s.anchor[0], y - s.anchor[1], w, h);
      b.globalAlpha = a0;
    }
    shadow(b, x, y, rx, ry, a = .3) { b.globalAlpha = a; b.drawImage(shadowImg(rx, ry), Math.round(x) - rx, Math.round(y) - ry); b.globalAlpha = 1; }
    icon(b, name, x, y, wd, clip) { const r = RW.UI.icons[name], i = Img.get(RW.UI.src); if (!r || !i) return; const w = clip === undefined ? r[2] : Math.round(r[2] * clip); if (w > 0) b.drawImage(i, r[0], r[1], w, r[3], Math.round(x), Math.round(y), w, r[3]); void wd; }

    draw(w, dt) {
      if (RW.BattleView && RW.BattleView.active(w)) { this.now += dt; this.w = w; RW.BattleView.draw(this.out, w, dt, this.S); return; }
      this.now += dt; this.acting(w, dt); if (this.map !== w.map) this.setMap(w.map); if (w.map.dirty) { w.map.dirty = false; this.chunks.clear(); }
      const b = this.b, m = w.map, z = Math.max(1, w.cam.zoom); this.ox = V.steady(w.cam.x, w.camTo ? 0 : w.player.x, w.camTo ? null : this.ox); this.oy = V.steady(w.cam.y, w.camTo ? 0 : w.player.y, w.camTo ? null : this.oy); const o = this.o = { x: this.ox.at - VW / 2, y: this.oy.at - VH / 2 }; this.z = z; this.w = w;
      if (w.shake > .3) { const k = Math.min(7, w.shake * .55); o.x += Math.round((Math.random() * 2 - 1) * k); o.y += Math.round((Math.random() * 2 - 1) * k); }
      // 새 맵의 바닥은 검은 화면 뒤에서 나눠 굽는다. 그 뒤에는 걸어갈 쪽을 조금씩 미리 굽는다
      if (!m.bg) { if (this.cover) { this.cover.t += dt; if (!this.bake(o, 14) && this.cover.t < .8) { const c = this.out; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#07040b'; c.fillRect(0, 0, VW * this.S, VH * this.S); return; } this.cover = null; } else if (!w.fading) this.bake(o, 2.5, 1); }
      b.setTransform(1, 0, 0, 1, 0, 0); b.globalAlpha = 1; b.globalCompositeOperation = 'source-over'; b.fillStyle = '#0d0813'; b.fillRect(0, 0, VW, VH); b.setTransform(1, 0, 0, 1, -o.x, -o.y);
      const x0 = o.x, y0 = o.y, x1 = o.x + VW, y1 = o.y + VH;
      if (m.bg) { const i = Img.get(m.bg); if (i) b.drawImage(i, 0, 0); }
      else { const fr = Math.floor(this.now * 3) % 4; for (let cy = Math.max(0, Math.floor(y0 / CP)); cy * CP < y1 && cy * CH < m.h; cy++) for (let cx = Math.max(0, Math.floor(x0 / CP)); cx * CP < x1 && cx * CH < m.w; cx++) { const c = this.chunk(cx, cy, fr); if (c) b.drawImage(c, cx * CP, cy * CP); } }
      for (const p of this.flat) this.prop(b, p.d, p.x, p.y); this.grass(b, w);
      const sh = this.sun ? this.sh : null; if (sh) { sh.setTransform(1, 0, 0, 1, 0, 0); sh.clearRect(0, 0, VW, VH); sh.setTransform(1, 0, 0, 1, -o.x, -o.y); }
      // 보이는 소품 모으기
      const L = [], p = w.player, hiders = w.ents.filter(e => e.kind === 'robot' && e.aggro && !e.hidden);
      for (let j = (y0 >> 8); j <= ((y1 + 180) >> 8); j++) for (let i = ((x0 - 130) >> 8); i <= ((x1 + 130) >> 8); i++) { const q = this.bins.get(i + ',' + j); if (q) for (const r of q) { const d = r.d, l = r.x - d.anchor[0], t = r.y - d.anchor[1]; if (sh) { const c = this.cast(d); if (c && l < x1 && l + c.w > x0 && r.y < y1 && r.y + c.h > y0) sh.drawImage(c.c, l, r.y + c.dy); } if (l < x1 && l + d.rect[2] > x0 && t < y1 && t + d.rect[3] > y0) L.push({ y: r.y, p: r }); } }
      if (sh) { b.globalAlpha = .27; b.drawImage(sh.canvas, o.x, o.y); b.globalAlpha = 1; }
      for (const q of L) { const r = q.p, d = r.d, s = d.solid; if (s && !r.wall && s[2] < 90) { const rx = Math.round(s[2] / 2 + 4); this.shadow(b, r.x + s[0] + s[2] / 2, r.y - Math.min(6, s[3] / 2), rx, Math.max(3, Math.round(rx * .34)), .26); } }
      for (const e of w.ents) { if (e.x < x0 - 150 || e.x > x1 + 150 || e.y < y0 - 60 || e.y > y1 + 230) continue; const a = V.artOf(e, w); if (!a || a.none) continue; L.push({ y: e.y + (e.kind === 'pickup' ? -2 : 0), e, art: a }); this.entShadow(b, e, a, w); }
      if (w.acid && w.acid.form !== 'board') { L.push({ y: w.acid.y, acid: w.acid }); this.shadow(b, w.acid.x, w.acid.y - 1, 12, 4); }
      if (!p.fall) this.shadow(b, p.x, p.y - 1, p.z > 0 ? 9 : 12, p.z > 0 ? 3 : 4, p.z > 0 ? .24 : .32); L.push({ y: p.y + .1, pl: p });
      this.fx.floor(b, w);
      for (const q of V.order(L)) {
        if (q.p) { const r = q.p, d = r.d; let to = 1; if (d.rect[3] > 56) { if (V.hides(d, r.x, r.y, p) || hiders.some(e => V.hides(d, r.x, r.y, e)) || (w.acid && V.hides(d, r.x, r.y, w.acid))) to = .42; } r.a += (to - r.a) * Math.min(1, dt * 9); let dd = d; if (r.anim === undefined) { const a = [d]; for (let i = 1; i < 8 && RW.PROPS[r.name + '_' + i]; i++) a.push(RW.PROPS[r.name + '_' + i]); r.anim = a.length > 1 ? a : null; } if (r.anim) dd = r.anim[Math.floor(this.now * 5) % r.anim.length]; this.prop(b, dd, r.x, r.y, r.a > .98 ? 1 : r.a); }
        else if (q.pl) this.player(b, w, p); else if (q.acid) this.acid(b, w, q.acid); else this.ent(b, q.e, q.art, w);
      }
      this.fx.upper(b, w, dt); this.fx.air(b, w); this.marks(b, w); this.fx.light(b, w); this.fx.over(b, w);
      this.blit(w, z); this.text(w, dt); if (RW.BattleView) RW.BattleView.after(this.out, w, dt, this.S);
    }
    entShadow(b, e, a, w) {
      if (a.draw || e.kind === 'gate' || e.kind === 'barrier' || e.kind === 'greedy_arm') return; const r = e.kind === 'robot' || e.kind === 'npc' ? Math.min(40, Math.round((e.rad || 14) * .95)) : e.kind === 'pickup' ? 6 : 11;
      if (e.kind === 'robot' && e.hidden) { if (e.z > 20) { const k = .5 + .5 * Math.sin(w.time * 9); this.shadow(b, e.x, e.y, 15, 6, .3 + .2 * k); } return; }
      if (e.id === 'greedy_earth') return; const k = 1 - Math.min(.55, (e.z || 0) / 160); this.shadow(b, e.x, e.y - 1, Math.max(3, Math.round(r * k)), Math.max(2, Math.round(r * .36 * k)), .3);
    }
    ent(b, e, a, w) {
      const z = Math.round(e.z || 0), x = Math.round(e.x), y = Math.round(e.y) - z, fl = e.flash > 0 ? .75 : 0;
      if (a.draw) { if (typeof a.draw === 'function') a.draw(b, e, w, this); else this.fx.special(b, a.draw, e, w); return; }
      if (a.frame) { this.sprite(b, a.frame[0], a.frame[1], a.frame[2], x, y, { flash: fl }); return; }
      if (a.prop) {
        const d = RW.PROPS[a.prop]; if (!d) return;
        if (a.gate) { const k = e.open ? U.clamp(e.k === undefined ? 1 : e.k, 0, 1) : 0; if (k >= 1) return; const gw = e.gw || 32, n = gw > d.rect[2] * 1.3 ? Math.ceil(gw / d.rect[2]) : 1; for (let i = 0; i < n; i++) this.prop(b, d, Math.round(x + (n === 1 ? 0 : (i - (n - 1) / 2) * gw / n)), y - Math.round(k * 26), 1 - k); return; }
        const bob = a.glow ? Math.round(Math.sin(this.now * 4 + e.x) * 1.5) - 2 : 0; if (a.glow) this.fx.glint(b, x, y - 8, .5);
        if (e.kind === 'barrier' && e.gw < 60) { b.save(); b.translate(x, y); b.scale(.62, .72); this.prop(b, d, 0, 0); b.restore(); return; }
        this.prop(b, d, x + (fl ? Math.round(Math.random() * 2 - 1) : 0), y + bob); if (fl) { b.globalCompositeOperation = 'lighter'; this.prop(b, d, x, y + bob, .5); b.globalCompositeOperation = 'source-over'; } return;
      }
      if (e.hidden) return; if (e.id === 'greedy_earth') return this.greedy(b, e, w);
      const q = V.robotPose(e, RW.SPRITES); if (!q) return; let dx = 0, dy = 0;
      if (e.act === 'warn' && !e.broken) dx = Math.floor(this.now * 30) % 2 ? 1 : -1; if (e.shake > .15) dx += Math.round(Math.sin(this.now * 40) * e.shake * 2);
      let sink = 0; if (!e.moving && !e.broken && !e.act && e.id !== 'clod') sink = Math.sin(this.now * 2.1 + e.x) > .2 ? 1 : 0; else if (e.moving && e.id !== 'clod') dy = Math.floor((e.stride || 0) / 9) % 2 ? -1 : 0;
      const o = { flash: fl, sink }; if (e.act === 'warn' && !fl) { o.flash = .18 + .18 * Math.sin(this.now * 22); o.color = '#ffb050'; } if (e.spin && e.state === 'roll') { o.rot = Math.round(e.spin / .785) * .785; o.pivot = 12; }
      if (e.act === 'attack' && e.id === 'secon' && e.dir !== 0) dy += 1; this.sprite(b, q.id, q.row, q.col, x + dx, y + dy, o);
      if (e.stun > 0 && !e.broken) this.fx.stars(b, x, y - (RW.SPRITES[q.id].anchor[1] * .8));
    }
    greedy(b, e, w) {
      const m = e.mem || {}; if (!m.rise && !m.stage && !e.fallAt) return; e.clock = w.time; const q = V.robotPose(e.fallAt ? Object.assign({}, e, { rowAnim: 'fall', t: w.time - e.fallAt }) : e, RW.SPRITES); if (!q) return;
      const up = m.rise && !m.stage && !e.fallAt ? U.clamp((w.time - m.rise) / 1.3, 0, 1) : 1, off = Math.round((1 - up) * 150);
      b.save(); b.beginPath(); b.rect(e.x - 130, e.y - 230, 260, 244); b.clip(); this.sprite(b, q.id, q.row, q.col, e.x + (up < 1 ? Math.round(Math.random() * 2 - 1) : 0), e.y + off, { flash: e.flash > 0 ? .7 : 0 }); b.restore(); if (e.open && !e.fallAt) this.fx.glint(b, e.x - 10, e.y - 146, 1.6);
    }
    player(b, w, p) {
      if (p.inv > 0 && p.hurtT <= 0 && w.mode === 'play' && !w.script && Math.floor(this.now * 18) % 2) return; let q = V.playerPose(w, RW.SPRITES); if (this.act && q.idle) q = V.actPose(this.act, p.dir, RW.SPRITES) || q; const sink = q.lean || (q.idle && Math.sin(this.now * 2.3) > .15 ? 1 : 0), board = w.acid && w.acid.form === 'board'; let y = p.y - p.z;
      if (board) { const s = RW.SPRITES.acid_board; this.sprite(b, 'acid_board', s.rows[DIR[p.dir]], Math.floor(this.now * 8) % 4, p.x, y + 2); y -= 7; if (q.id === 'aaron') q.col = 1; }
      if (p.fall) { const k = 1 - U.clamp(p.fall.t / .5, 0, 1); if (k > .05) this.sprite(b, q.id, q.row, q.col, p.x, p.y, { sx: k, a: k, rot: (1 - k) * 2, pivot: 20 }); return; }
      if (w.mode === 'dead') { this.sprite(b, q.id, q.row, q.col, p.x, p.y - 6, { rot: Math.min(1, w.deadT * 3) * 1.45, pivot: 8 }); return; }
      this.sprite(b, q.id, q.row, q.col, p.x, y, { flash: p.hurtT > .1 ? .6 : 0, color: '#ff6a50', sink });
      if (!p.z && !m_bg(w) && /tallgrass/.test(w.tileAt(p.x, p.y - 2))) this.grassFeet(b, w, p);
    }
    // 키 큰 풀은 발등을 덮는다
    grassFeet(b, w, p) { const nm = w.tileAt(p.x, p.y - 2), sheet = Img.get((RW.TILES.sheetOf && RW.TILES.sheetOf[nm]) || RW.TILES.src), i = Math.floor(p.x / T), j = Math.floor((p.y - 2) / T), q = RW.tileCell(nm, i, j); if (sheet && q) { const h = 9, top = Math.round(p.y) - h - j * T; if (top >= 0 && top + h <= T) b.drawImage(sheet, q[0] * T + 0, q[1] * T + top, T, h, i * T, j * T + top, T, h); } }
    acid(b, w, a) {
      const f = a.form, S = RW.SPRITES, d = DIR[a.dir] || 'down'; if (f === 'shield') { this.sprite(b, 'acid_shield', S.acid_shield.rows[d], Math.floor(this.now * 8) % 4, a.x, a.y); return; }
      if (f === 'hurt') { this.sprite(b, 'acid_off', 0, Math.floor(this.now * 6) % 5 === 0 ? 1 : 0, a.x, a.y); return; } this.sprite(b, 'acid', S.acid.rows[d], a.moving ? Math.floor(a.stride / 11) % 4 : 1, a.x, a.y, { sink: !a.moving && Math.sin(this.now * 1.7 + 1) > .3 ? 1 : 0 }); if (!m_bg(w) && /tallgrass/.test(w.tileAt(a.x, a.y - 2))) this.grassFeet(b, w, a);
    }
    // 머리 위 표시와 게이지
    marks(b, w) {
      for (const e of w.ents) {
        if (e.kind !== 'robot' && e.kind !== 'acid_seat') continue; const s = RW.SPRITES[e.id] || {}, hh = e.kind === 'acid_seat' ? 54 : Math.min(150, (s.anchor || [0, 56])[1] * .92), x = Math.round(e.x), y = Math.round(e.y - (e.z || 0) - hh);
        if (e._hp === undefined) e._hp = e.hp; if (e.hp < e._hp) { e._hp = e.hp; e._hpT = 2.2; } else e._hp = e.hp;
        const fixing = e.fix > .01 && !e.repaired && (e.exposed > 0 || e.kind === 'acid_seat');
        if (fixing) { this.icon(b, 'gauge_frame', x - 28, y - 8); this.icon(b, 'gauge_repair', x - 26, y - 6, 0, U.clamp(e.fix, 0, 1)); }
        else if (e._hpT > 0 && !e.broken && !e.repaired && e.id !== 'greedy_earth') { e._hpT -= 1 / 60; this.icon(b, 'gauge_frame', x - 28, y - 8); this.icon(b, 'gauge_enemy', x - 26, y - 6, 0, e.hp / e.maxHp); }
        if (e.exposed > 0 && !e.fixing && !(e.exposed < 1 && Math.floor(this.now * 10) % 2)) this.icon(b, 'mark_repair', x - 12, y - (fixing || e._hpT > 0 ? 34 : 24) + Math.round(Math.sin(this.now * 6) * 2));
        else if (w.acid && w.acid.form === 'walk' && e.aggro && !e.repaired && !e.broken && !e.hidden && e.exposed <= 0 && e.id !== 'clod' && !(e._hpT > 0) && Math.floor(this.now * 1.6) % 2) this.icon(b, 'mark_fault', x - 12, y - 24);
      }
    }
    blit(w, z) {
      const c = this.out, S = this.S; c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = false; c.globalAlpha = 1; const vw = VW / z, vh = VH / z; c.drawImage(this.b.canvas, (VW - vw) / 2, (VH - vh) / 2, vw, vh, 0, 0, VW * S, VH * S);
      if (w.bars > 0) { c.fillStyle = '#07040b'; const h = Math.round(22 * w.bars * S); c.fillRect(0, 0, VW * S, h); c.fillRect(0, VH * S - h, VW * S, h); }
    }
    // 말풍선, 숫자, 상호작용 안내: 큰 화면에 또렷한 글자로
    text(w, dt) {
      const c = this.out, S = this.S, o = this.o, z = this.z; c.setTransform(S, 0, 0, S, 0, 0); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
      const pill = (s, x, y, fg, bg, px = 11) => { c.font = `700 ${px}px "Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR",sans-serif`; const wd = c.measureText(s).width + 12, h = px + 8; x = U.clamp(x, wd / 2 + 4, VW - wd / 2 - 4); y = Math.max(h, y); c.fillStyle = bg; c.beginPath(); c.roundRect(x - wd / 2, y - h / 2, wd, h, 4); c.fill(); c.fillStyle = fg; c.fillText(s, x, y + .5); };
      for (const e of w.ents) if (e.bubble && !e.hidden) { const s = RW.SPRITES[e.sprite || e.id], q = V.toScreen(e.x, e.y - (e.z || 0) - (s ? s.anchor[1] : 40) - 8, o, z); pill(e.bubble.text, q.x, q.y, '#2b1a2b', '#fff6df'); }
      this.fx.pops = this.fx.pops.filter(q => (q.t += dt) < .9); for (const q of this.fx.pops) { const s = V.toScreen(q.x, q.y - 26 * (1 - Math.pow(1 - q.t / .9, 3)), o, z); c.globalAlpha = q.t > .6 ? (.9 - q.t) / .3 : 1; c.font = '800 14px "Malgun Gothic","Noto Sans CJK KR",sans-serif'; c.lineWidth = 3.5; c.strokeStyle = '#1d1020'; c.strokeText(q.text, s.x, s.y); c.fillStyle = q.color || '#fff'; c.fillText(q.text, s.x, s.y); c.globalAlpha = 1; }
      const t = w.promptTarget; if (t && w.mode === 'play' && !w.dialogue && !w.script && !w.menu && !w.fading && !(t.fix && t.e.fixing)) { const e = t.e, s = RW.SPRITES[e.sprite || e.id], up = t.fix ? (s ? s.anchor[1] * .92 : 50) + 36 : e.kind === 'robot' || e.kind === 'npc' ? (s ? s.anchor[1] : 50) + 12 : 40, q = V.toScreen(e.x + (e.useX || 0), e.y + (e.useY || 0) - up, o, z); pill(t.fix ? RW.keyText(t.label) : (RW.LITE ? '행동 · ' : 'E  ') + t.label, q.x, q.y, '#ffe9b0', 'rgba(29,16,32,.9)'); }
      if (w.fade > 0) { c.globalAlpha = w.fade; c.fillStyle = '#07040b'; c.fillRect(0, 0, VW, VH); c.globalAlpha = 1; }
    }
  }
  const m_bg = w => !!w.map.bg;
  RW.Renderer = Renderer;
})(globalThis);
