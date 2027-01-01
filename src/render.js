// 화면 그리기: 타일, 캐릭터, 겹침 순서, 카메라. World의 상태를 읽기만 한다.
// 세계는 640x360 버퍼에 1:1 정수 좌표로 그리고, 화면 크기에 맞춘 정수 배율로 옮긴다. 글자는 큰 화면에 바로 쓴다.
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, T = 32, VW = 640, VH = 360, CH = 8, CP = CH * T;
  const DIR = ['down', 'up', 'left', 'right'], ACT = { warn: 0, attack: 1, exposed: 2, broken: 3 };
  const FLAT = new Set(['cab_dock', 'drill_hole', 'web_bridge', 'web_bridge_v', 'vine_bridge', 'vine_bridge_v', 'plank', 'mat', 'puddle', 'drip_pool']), isFlat = n => FLAT.has(n) || /(^|_)(rug|mat|carpet|light)$/.test(n);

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
      if (e.railSeated && r.up !== undefined) return { id, row: r.up, col: 1 };
      if (e.rowAnim && r[e.rowAnim] !== undefined) { const a = e.rowAnim, t = e.t || 0, loop = /idle/.test(a); return { id, row: r[a], col: e.rowFrame ?? (loop ? Math.floor((e.clock || t) * 4) % n : Math.min(n - 1, Math.floor(t * ({ raise: 4, slam: 12, one_throw: 4, open: 5, fall: 3 }[a] || 6)))) }; }
      if (e.act in ACT) { const side = r['act_' + d]; if (e.act === 'broken' || e.act === 'exposed' || d === 'down' || side !== undefined) { const row = side !== undefined ? side : r.act; if (row !== undefined) return { id, row, col: ACT[e.act] }; } }
      const row = r[d] !== undefined ? r[d] : r.down !== undefined ? r.down : 0; return { id, row, col: e.moving ? Math.floor((e.stride || 0) / 9) % n : s.idleFrame ?? 0 };
    },
    playerPose(w, S) {
      const p = w.player, i = RW.ITEMS[w.G.weapon] || {}, base = i.upgradeFrom || w.G.weapon, id = S['aaron_act_' + base] ? 'aaron_act_' + base : 'aaron_act', r = S[id].rows, d = p.dir;
      const carry = S.aaron_carry; if (w.map.id === 's3_beach' && w.flag('s3_carry') && w.flag('acid_repaired') && carry) return { id: 'aaron_carry', row: carry.rows[DIR[d]], col: p.moving ? Math.floor(p.stride / 13) % carry.frames : 1 };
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
      if (/_watch$/.test(e.kind)) return { none: true }; const n = e.art || e.sprite || e.kind; if (!e.art && e.sprite && RW.SPRITES[e.sprite]) return { sprite: true }; return RW.PROPS[n] ? { prop: n } : RW.SPRITES[n] ? { sprite: true } : null;
    },
    // 섹션 파일이 RW.View.things.새종류 = (e,w)=>({prop:'이름'}) 으로 덧붙인다
    things: {
      look: () => ({ none: true }), bread_test: () => ({ none: true }),
      chest: e => ({ prop: e.open ? 'chest_open' : 'chest' }), lever: e => ({ prop: e.on ? 'lever_on' : 'lever' }), valve: e => ({ prop: e.on ? 'valve_on' : 'valve' }),
      bush: (e, w) => ({ prop: e.id ? 'bush_berry' : w.map.def.bush === 'forest' ? 'bush_dark' : (Math.round(e.x) & 1) ? 'bush' : 'bush_b' }), bench: () => ({ prop: 'workbench' }),
      pickup: e => ({ prop: RW.PROPS['item_' + e.item] ? 'item_' + e.item : 'item_bit', glow: !e.manual }), acid_seat: () => ({ draw: drawSleepingAcid }),
      cabin_blanket: () => ({ draw: drawFoldedBlanket }),
      loose_stone: () => ({ prop: 'rock_v3' }), boss_part: () => ({ prop: 'greedy_arm_debris', glow: true }), capsule: (e, w) => ({ frame: ['greedy_capsule', 0, Math.floor(w.time * 8) % 4] }), arrow: () => ({ draw: 'arrow' }),
      gate: e => ({ prop: e.art && RW.PROPS[e.art] ? e.art : 'gate', gate: true }), barrier: e => ({ prop: e.art || 'rubble_pile' }),
    },
  };

  function drawBlanket(b, x, y, spread) {
    const top = y - (spread ? 14 : 7);
    b.fillStyle = '#46323b'; b.fillRect(x - 15, top + 3, 30, 10);
    b.fillStyle = '#745262'; b.fillRect(x - 14, top + 2, 28, 9);
    b.fillStyle = '#976d75'; b.fillRect(x - 12, top, 24, 8);
    b.fillStyle = '#c79b8e'; b.fillRect(x - 11, top, 22, 2);
    b.fillStyle = '#624759'; b.fillRect(x - 13, top + 8, 25, 2);
    b.fillStyle = '#b18180'; b.fillRect(x - 6, top + 3, 2, 5); b.fillRect(x + 6, top + 3, 1, 6);
  }
  function drawSleepingAcid(b, e, w, view) {
    const x = Math.round(e.x), y = Math.round(e.y), awake = e.wake !== undefined;
    const frame = awake ? Math.min(3, 1 + Math.floor((w.time - e.wake) * 3)) : 0;
    view.sprite(b, 'acid_off', 0, frame, x, y);
    const slip = awake ? Math.min(1, (w.time - e.wake) / .58) : 0;
    drawBlanket(b, x + Math.round(slip * 15), y - 5 + Math.round(slip * 9), slip < .6);
  }
  function drawFoldedBlanket(b, e) { drawBlanket(b, Math.round(e.x), Math.round(e.y), false); }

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
        if (nm === 'ditch' && TL.index.canal_dry_v) {
          put(get(i, j - 1) === 'ditch' || get(i, j + 1) === 'ditch' ? 'canal_dry_v' : 'canal_dry_h', i, j);
        } else for (const l of RW.tileLayers(get, i, j)) put(l, i, j); const o = m.over[j * m.w + i]; if (o && !/tallgrass/.test(o)) put(o, i, j);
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
    cliffSides(b, m, x0, y0, x1, y1) {
      for (const e of m.edges || []) {
        if ((e.side !== 'e' && e.side !== 'w') || e.hi <= e.lo) continue;
        if (e.x < x0 - 20 || e.x > x1 + 20 || e.y + e.h < y0 || e.y > y1) continue;
        const width = 6 + Math.min(6, (e.hi - e.lo) * 3);
        const x = e.side === 'e' ? e.x + 2 : e.x + 2 - width;
        b.fillStyle = '#514b54';
        b.fillRect(x, e.y, width, e.h);
        b.fillStyle = '#817569';
        b.fillRect(e.side === 'e' ? x : x + width - 2, e.y, 2, e.h);
        for (let y = e.y + 8; y < e.y + e.h; y += 12) {
          b.fillStyle = '#65595b';
          b.fillRect(x + 2, y, width - 4, 2);
        }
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
        const tall = (a, c) => a >= 0 && c >= 0 && a < m.w && c < m.h && /tallgrass/.test(m.over[c * m.w + a] || ''), h = (i * 73856093 ^ j * 19349663) >>> 0, L = tall(i - 1, j) ? 0 : 3 + h % 12, R = tall(i + 1, j) ? 0 : 3 + (h >>> 4) % 12, w0 = T - L - R; if (w0 < 6) continue;
        const top = tall(i, j - 1), bottom = tall(i, j + 1);
        const X = i * T + L, Y = j * T + (top && bottom ? 0 : (h >>> 8) % 7 - 3);
        const u = q[0] * T + L, v = q[1] * T;
        const edge = L > 0 || R > 0 || !bottom;
        if (edge) {
          const jitter = (n, d) => ((h >>> (n % 23)) & 3) * d;
          b.save(); b.beginPath(); b.moveTo(X - 3, Y - 16); b.lineTo(X + w0 + 3, Y - 16);
          for (let y = 0; y <= T; y += 4) b.lineTo(X + w0 + (R ? 2 - jitter(y, 2) : 0), Y + y);
          if (!bottom) {
            for (let x = w0; x >= 0; x -= 4) b.lineTo(X + x, Y + T - jitter(x, 3));
          } else b.lineTo(X, Y + T);
          for (let y = T; y >= 0; y -= 4) b.lineTo(X + (L ? jitter(y + 3, 2) - 2 : 0), Y + y);
          b.closePath(); b.clip();
        }
        if (top) b.drawImage(s, u, v, w0, T, X, Y - 16, w0, T);
        b.drawImage(s, u, v + 14, w0, 18, X, Y + 14, w0, 18);
        b.drawImage(s, u, v + 7, w0, 7, X + Math.round(dx / 2), Y + 7, w0, 7);
        b.drawImage(s, u, v, w0, 7, X + dx, Y, w0, 7);
        if (edge) b.restore();
      }
    }
    flowers(b, x, y, bells) {
      const seed = U.rng(Math.round(x * 5 + y * 13));
      const stems = bells ? 7 : 15, spread = bells ? 19 : 49;
      for (let i = 0; i < stems; i++) {
        const dx = Math.round((seed() - .5) * spread), base = y - Math.round(seed() * 6);
        const h = Math.round(5 + seed() * (bells ? 23 : 12) - Math.abs(dx) * .09);
        const xx = Math.round(x + dx), top = Math.round(base - h);
        b.fillStyle = '#47723e'; b.fillRect(xx, top + 2, 1, Math.max(1, h));
        b.fillStyle = i % 3 ? '#668a45' : '#7b9a4f';
        b.fillRect(xx - 2, base - 3, 4, 1);
        b.fillRect(xx + 1, base - 5, 3, 1);
        b.fillStyle = bells ? '#b989bd' : '#f3e9d1';
        b.fillRect(xx - 2, top, 5, 2); b.fillRect(xx, top - 1, 1, 4);
        if (bells && h > 13) { b.fillRect(xx - 1, top + 4, 4, 2); b.fillRect(xx - 2, top + 8, 4, 2); }
        b.fillStyle = bells ? '#754873' : '#cf9a4a';
        b.fillRect(xx, top, 1, 1);
      }
    }
    tunnelMouth(b, x, y, a) {
      b.save(); b.globalAlpha = a;
      const row = (color, dy, width, height, offset = 0) => {
        b.fillStyle = color; b.fillRect(x - Math.round(width / 2) + offset, y + dy, width, height);
      };
      row('#332936', -62, 72, 64); row('#44383f', -71, 58, 18);
      row('#67535a', -77, 46, 10); row('#a58572', -74, 50, 5);
      row('#81695f', -67, 63, 10); row('#9b7961', -57, 68, 6);
      row('#79625b', -51, 68, 51); row('#5f4e51', -44, 68, 4);
      row('#4b3c44', -27, 68, 3); row('#4b3c44', -13, 68, 3);
      row('#382b38', -57, 48, 59); row('#1e1925', -62, 34, 10);
      row('#1e1925', -53, 42, 51); row('#4e3c41', -6, 46, 9);
      for (let i = 0; i < 4; i++) {
        row('#27212a', -8 + i * 4, 48 + i * 4, 2);
        row('#9c8775', -9 + i * 4, 3, 9, -8 - i * 2); row('#776c69', -9 + i * 4, 3, 9, 8 + i * 2);
      }
      row('#66564d', -51, 5, 40, -26); row('#b48f65', -49, 3, 33, 27);
      b.restore();
    }
    containerShade(b, d, x, y) {
      const R = RW.PROPS;
      const coat = d === R.drill_hole ? [13, 15, 10, 10] : d === R.minecart ? [3, 28, 2, 7] : [2, 23, 12, 7];
      const [left, width, top, height] = coat, X = Math.round(x - d.anchor[0] + left), Y = Math.round(y - d.anchor[1] + top);
      b.fillStyle = '#373949'; b.fillRect(X + 1, Y, width - 2, height - 1);
      b.fillStyle = '#262433'; b.fillRect(X + 2, Y + 2, width - 4, height - 3);
      b.fillStyle = '#83786f'; b.fillRect(X + 2, Y, width - 4, 1);
    }
    buildingDoor(b, d, image, x, y) {
      const r = RW.PROPS;
      const trim = d === r.cabin_ext ? [68, 92, 46, 52, 'cabin']
        : d === r.cabin_story_door ? [8, 12, 45, 62, 'forest']
        : d === r.house_bio ? [33, 53, 27, 42, 'home_bio']
        : d === r.house_trio ? [55, 58, 28, 32, 'trio_house']
        : d === r.house_medica ? [43, 51, 31, 34, 'clinic']
        : d === r.house_hill_a ? [38, 42, 26, 40, 'home_quiet']
        : d === r.house_small ? [38, 42, 26, 40]
        : d === r.greenhouse_ext ? [92, 149, 38, 48, 'greenhouse']
        : d === r.museum_ext ? [50, 46, 40, 49, 's2_museum']
        : d === r.checkpoint_ext ? [33, 37, 37, 34, 's2_checkpoint']
        : d === r.sea_house_a ? [28, 71, 33, 51]
        : d === r.sea_house_b ? [54, 58, 35, 47]
        : d === r.sea_house_c ? [19, 56, 34, 50] : null;
      if (!trim) return;
      const [left, top, sw, sh, room] = trim;
      const [sx, sy] = d.rect;
      const small = d === r.house_small || d === r.house_hill_a;
      const width = Math.max(small ? 32 : 38, Math.round(sw * 1.12));
      const height = Math.max(small ? 53 : 66, Math.round(sh * 1.18));
      const X = Math.round(x - d.anchor[0] + left + (sw - width) / 2);
      const Y = Math.round(y - d.anchor[1] + top + sh - height);
      const travel = this.w && this.w.fading;
      const nearby = travel && Math.abs(this.w.player.x - (X + width / 2)) < 48
        && Math.abs(this.w.player.y - (Y + height)) < 48;
      const swing = room && nearby && travel.map === room ? U.clamp(travel.t / .19, 0, 1) : 0;
      if (!swing) {
        if (d !== r.cabin_story_door) b.drawImage(image, sx + left, sy + top, sw, sh, X, Y, width, height);
        return;
      }
      {
        b.fillStyle = '#25202b'; b.fillRect(X + 3, Y + 7, width - 6, height - 7);
        b.fillStyle = '#524350'; b.fillRect(X + 3, Y + height - 3, width - 6, 3);
      }
      const leaf = Math.max(6, Math.round(width * (1 - .74 * swing)));
      for (let u = 0; u < leaf; u++) {
        const part = u / leaf, lift = Math.round(swing * part * 6);
        b.drawImage(image, sx + left + Math.floor(part * sw), sy + top, 1, sh,
          X + u, Y + lift, 1, height - lift);
      }
    }
    prop(b, d, x, y, a = 1) {
      if (d === RW.PROPS.tunnel_gate) { this.tunnelMouth(b, x, y, a); return; }
      if (d === RW.PROPS.daisies || d === RW.PROPS.foxglove) {
        this.flowers(b, x, y, d === RW.PROPS.foxglove);
        return;
      }
      if (d === RW.PROPS.bread_basket && (this.w?.temp.bioBasket || (this.w?.map.id === 'home_bio' && this.w.G.items.basket))) return;
      const i = Img.get(d.src); if (!i) return; if (a < 1) b.globalAlpha = a; b.drawImage(i, d.rect[0], d.rect[1], d.rect[2], d.rect[3], x - d.anchor[0], y - d.anchor[1], d.rect[2], d.rect[3]); this.buildingDoor(b, d, i, x, y); if ([RW.PROPS.drill_hole, RW.PROPS.minecart, RW.PROPS.chest_open].includes(d)) this.containerShade(b, d, x, y); if (a < 1) b.globalAlpha = 1; }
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
      for (const p of this.flat) this.prop(b, p.d, p.x, p.y); this.grass(b, w); this.cliffSides(b, m, x0, y0, x1, y1);
      const sh = this.sun ? this.sh : null; if (sh) { sh.setTransform(1, 0, 0, 1, 0, 0); sh.clearRect(0, 0, VW, VH); sh.setTransform(1, 0, 0, 1, -o.x, -o.y); }
      // 보이는 소품 모으기
      const L = [], p = w.player, hiders = w.ents.filter(e => !e.gone && !e.hidden && (e.kind === 'robot' && e.aggro || w.script && e.kind === 'npc'));
      for (let j = (y0 >> 8); j <= ((y1 + 180) >> 8); j++) for (let i = ((x0 - 130) >> 8); i <= ((x1 + 130) >> 8); i++) { const q = this.bins.get(i + ',' + j); if (q) for (const r of q) { const d = r.d, l = r.x - d.anchor[0], t = r.y - d.anchor[1]; if (sh) { const c = this.cast(d); if (c && l < x1 && l + c.w > x0 && r.y < y1 && r.y + c.h > y0) sh.drawImage(c.c, l, r.y + c.dy); } if (l < x1 && l + d.rect[2] > x0 && t < y1 && t + d.rect[3] > y0) L.push({ y: r.y, p: r }); } }
      if (sh) { b.globalAlpha = .27; b.drawImage(sh.canvas, o.x, o.y); b.globalAlpha = 1; }
      for (const q of L) { const r = q.p, d = r.d, s = d.solid; if (s && !r.wall && s[2] < 90) { const rx = Math.round(s[2] / 2 + 4); this.shadow(b, r.x + s[0] + s[2] / 2, r.y - Math.min(6, s[3] / 2), rx, Math.max(3, Math.round(rx * .34)), .26); } }
      for (const e of w.ents) { if (e.x < x0 - 150 || e.x > x1 + 150 || e.y < y0 - 60 || e.y > y1 + 230) continue; const a = V.artOf(e, w); if (!a || a.none) continue; L.push({ y: e.y + (e.kind === 'pickup' ? -2 : 0), e, art: a }); this.entShadow(b, e, a, w); }
      if (w.acid && w.acid.form !== 'board' && !w.temp.transportRiders) { L.push({ y: w.acid.y, acid: w.acid }); this.shadow(b, w.acid.x, w.acid.y - 1, 12, 4); }
      if (!w.temp.transportRiders && !w.temp.bioBed?.lie) { if (!p.fall) this.shadow(b, p.x, p.y - 1, p.z > 0 ? 9 : 12, p.z > 0 ? 3 : 4, p.z > 0 ? .24 : .32); L.push({ y: p.y + .1, pl: p }); }
      this.fx.floor(b, w);
      for (const q of V.order(L)) {
        if (q.p) { const r = q.p, d = r.d; let to = 1; if (d.rect[3] > 56) { if (V.hides(d, r.x, r.y, p) || hiders.some(e => V.hides(d, r.x, r.y, e)) || (w.acid && V.hides(d, r.x, r.y, w.acid))) to = .42; } r.a += (to - r.a) * Math.min(1, dt * 9); let dd = d; if (r.anim === undefined) { const a = [d]; for (let i = 1; i < 8 && RW.PROPS[r.name + '_' + i]; i++) a.push(RW.PROPS[r.name + '_' + i]); r.anim = a.length > 1 ? a : null; } if (r.anim) dd = r.anim[Math.floor(this.now * 5) % r.anim.length]; this.prop(b, dd, r.x, r.y, r.a > .98 ? 1 : r.a); }
        else if (q.pl) this.player(b, w, p); else if (q.acid) this.acid(b, w, q.acid); else this.ent(b, q.e, q.art, w);
      }
      this.bioSupperProps(b, w);
      this.fx.upper(b, w, dt); this.fx.air(b, w); this.marks(b, w); this.fx.light(b, w); this.fx.over(b, w);
      this.blit(w, z); this.text(w, dt); if (RW.BattleView) RW.BattleView.after(this.out, w, dt, this.S);
    }
    entShadow(b, e, a, w) {
      if (e.sinkUnder > 0 || a.draw || e.kind === 'gate' || e.kind === 'barrier' || e.kind === 'greedy_arm') return; const r = e.kind === 'robot' || e.kind === 'npc' ? Math.min(40, Math.round((e.rad || 14) * (e.id === 'dinosor' ? 1.42 : .95))) : e.kind === 'pickup' ? 6 : 11;
      if (e.kind === 'robot' && e.hidden) { if (e.z > 20) { const k = .5 + .5 * Math.sin(w.time * 9); this.shadow(b, e.x, e.y, 15, 6, .3 + .2 * k);
        if (e.id === 'spanner' || e.id === 'spanner_antbee') {
          b.save(); b.translate(e.x, e.y); b.strokeStyle = 'rgba(21,10,30,.7)'; b.lineWidth = 2;
          b.beginPath();
          for (const side of [-1, 1]) for (let i = 0; i < 4; i++) {
            const lift = (i - 1.5) * 6, length = side === -1 && i === 2 ? 22 : 32;
            b.moveTo(side * 8, lift * .22);
            b.lineTo(side * 19, lift * .7 - 3);
            b.lineTo(side * length, lift + k * 3);
          }
          b.stroke(); b.restore();
        } } return; }
      if (e.id === 'greedy_earth') return; const k = 1 - Math.min(.55, (e.z || 0) / 160); this.shadow(b, e.x, e.y - 1, Math.max(3, Math.round(r * k)), Math.max(2, Math.round(r * .36 * k)), .3);
    }
    ent(b, e, a, w) {
      const z = Math.round(e.z || 0), x = Math.round(e.x), y = Math.round(e.y) - z, fl = e.flash > 0 ? .75 : 0;
      if (a.draw) { if (typeof a.draw === 'function') a.draw(b, e, w, this); else this.fx.special(b, a.draw, e, w); return; }
      if (a.frame) { this.sprite(b, a.frame[0], a.frame[1], a.frame[2], x, y, { flash: fl }); return; }
      if (a.prop) {
        const d = RW.PROPS[a.prop]; if (!d) return;
        if (a.gate) { const partial = e.name === 'watergate' ? (w.find('s2_wheel')?.spin || 0) / (2 * Math.PI) : 0; const k = e.open ? U.clamp(e.k === undefined ? 1 : e.k, partial, 1) : partial; if (k >= 1) return; const gw = e.gw || 32, n = gw > d.rect[2] * 1.3 ? Math.ceil(gw / d.rect[2]) : 1; for (let i = 0; i < n; i++) this.prop(b, d, Math.round(x + (n === 1 ? 0 : (i - (n - 1) / 2) * gw / n)), y - Math.round(k * 26), 1 - k); return; }
        const bob = a.glow ? Math.round(Math.sin(this.now * 4 + e.x) * 1.5) - 2 : 0; if (a.glow) this.fx.glint(b, x, y - 8, .5);
        if (e.kind === 'barrier' && e.gw < 60) { b.save(); b.translate(x, y); b.scale(.62, .72); this.prop(b, d, 0, 0); b.restore(); return; }
        this.prop(b, d, x + (fl ? Math.round(Math.random() * 2 - 1) : 0), y + bob); if (fl) { b.globalCompositeOperation = 'lighter'; this.prop(b, d, x, y + bob, .5); b.globalCompositeOperation = 'source-over'; } return;
      }
      if (e.hidden) return;
      if (e.hullGrip) {
        const sprite = RW.SPRITES.log, sheet = Img.get(sprite.src);
        if (!sheet) return;
        const [sw, sh] = sprite.cell, sy = sprite.rows.act_up * sh;
        const X = x - sprite.anchor[0], Y = y - sprite.anchor[1];
        if (e.gripLook) {
          b.drawImage(sheet, sw, sy, 58, sh, X, Y, 58, sh);
          b.drawImage(sheet, sw + 30, sprite.rows.left * sh + 16, 23, 24, X + 30, Y + 13, 23, 24);
        } else b.drawImage(sheet, sw, sy, 58, sh, X, Y, 58, sh);
        b.save(); b.translate(x, 0); b.scale(-1, 1);
        b.drawImage(sheet, sw, sy + 30, 28, 36, -sprite.anchor[0], Y + 30, 28, 36);
        b.restore(); return;
      }
      if (e.id === 'greedy_earth') return this.greedy(b, e, w);
      if (e.id === 'secon' && e.broken) {
        const sheet = RW.BATTLE_SPRITES?.secon, img = sheet && Img.get(sheet.src);
        if (img) {
          b.save(); b.translate(x, y - 3); b.rotate(Math.PI);
          b.drawImage(img, 0, 103, sheet.cell[0], sheet.cell[1] - 103, -44, -1, 88, 49);
          b.restore();
          b.save(); b.translate(x + 25, y + 2); b.scale(.7, .7);
          this.prop(b, RW.PROPS.crate_s, 0, 0);
          b.fillStyle = '#d1ad78'; b.fillRect(-5, -17, 9, 7);
          b.fillStyle = '#946348'; b.fillRect(-1, -17, 2, 7);
          b.restore(); return;
        }
      }
      const q = V.robotPose(e, RW.SPRITES); if (!q) return; let dx = 0, dy = 0;
      if (e.act === 'warn' && !e.broken) dx = Math.floor(this.now * 30) % 2 ? 1 : -1; if (e.shake > .15) dx += Math.round(Math.sin(this.now * 40) * e.shake * 2);
      let sink = 0; if (!e.moving && !e.broken && !e.act && e.id !== 'clod') sink = Math.sin(this.now * 2.1 + e.x) > .2 ? 1 : 0; else if (e.moving && e.id !== 'clod') dy = Math.floor((e.stride || 0) / 9) % 2 ? -1 : 0;
      const o = { flash: fl, sink: e.railSeated ? 13 : e.sceneSeat ? 12 : sink, rot: e.sceneTilt || 0, pivot: 12 }; if (e.id === 'dinosor') o.sx = 1.62; if (e.act === 'warn' && !fl) { o.flash = .18 + .18 * Math.sin(this.now * 22); o.color = '#ffb050'; } if (e.spin && e.state === 'roll') { o.rot = Math.round(e.spin / .785) * .785; o.pivot = 12; }
      if (e.act === 'attack' && e.id === 'secon' && e.dir !== 0) dy += 1;
      if (e.sinkUnder > 0) {
        b.save();
        b.beginPath(); b.rect(x - 110, y - 165, 220, 167); b.clip();
        this.sprite(b, q.id, q.row, q.col, x + dx, y + dy + e.sinkUnder, o);
        b.restore();
      } else this.sprite(b, q.id, q.row, q.col, x + dx, y + dy, o);
      if (e.sceneStone) this.prop(b, RW.PROPS.item_round_stone, e.sceneStone.x, e.sceneStone.y);
      if (e.sceneMend !== undefined && e.id === 'dicker') {
        const progress = U.clamp((w.time - e.sceneMend) / 3, 0, 1);
        const sx = Math.round(x + 6), sy = Math.round(y - 26), gap = Math.round(15 * (1 - progress));
        b.fillStyle = '#443a42'; b.fillRect(sx - 9, sy - 7, 18, 13);
        b.fillStyle = '#786a65'; b.fillRect(sx - 7, sy - 5, 14, 9);
        b.fillStyle = '#343642'; b.fillRect(sx - 3, sy - 4, 6, 6);
        b.fillStyle = '#bdafa0'; b.fillRect(sx - 6 + gap, sy - 5, 12, 8);
        b.fillStyle = '#dfcca9'; b.fillRect(sx - 5 + gap, sy - 5, 10, 1);
        b.fillStyle = '#4b4549';
        for (const side of [-1, 1]) b.fillRect(sx + side * 4 + gap, sy - 2, 2, 2);
      }
      if (e.springTurn !== undefined) {
        const a = e.springTurn * 2 * Math.PI;
        b.save(); b.translate(x + 1, y - 27); b.rotate(-a);
        b.fillStyle = '#443849'; b.fillRect(-8, -8, 16, 16);
        b.strokeStyle = '#c8ac83'; b.lineWidth = 2; b.beginPath();
        for (let i = 0; i <= 18; i++) {
          const t = i * .57, r = 1 + i * .31;
          if (i) b.lineTo(Math.round(Math.cos(t) * r), Math.round(Math.sin(t) * r));
          else b.moveTo(1, 0);
        }
        b.stroke(); b.restore();
      }
      if (e.letterPose) {
        const giving = e.letterPose === 'give', writing = e.letterPose === 'writing';
        const paperX = x - (giving ? 30 : 17), paperY = y - (giving ? 22 : 14);
        b.fillStyle = '#3f3946'; b.fillRect(paperX - 1, paperY - 1, 19, 10);
        b.fillStyle = '#e7d3ac'; b.fillRect(paperX, paperY, 17, 8);
        b.fillStyle = '#8f7372';
        if (giving) {
          b.fillRect(paperX + 11, paperY + 1, 4, 3);
          b.fillRect(paperX + 2, paperY + 5, 6, 1);
          b.fillStyle = '#554656'; b.fillRect(paperX + 16, paperY + 5, 9, 4);
        } else if (writing) {
          const k = Math.floor(this.now * 12) % 7;
          b.fillRect(paperX + 3, paperY + 3, 8, 1);
          b.fillRect(paperX + 3, paperY + 5, k + 1, 1);
          b.fillStyle = '#493d54'; b.fillRect(paperX + 3 + k, paperY - 3, 2, 8);
        }
      }
      if (e.sceneLamp) this.fx.glint(b, x + (e.dir === 2 ? -13 : 13), y - 56, 1.3);
      if (e.id === 'secon' && e.broken) {
        b.save(); b.translate(x + 22, y - 3); b.scale(.58, .58);
        this.prop(b, RW.PROPS.crate_s, 0, 0);
        b.fillStyle = '#dbcc99'; b.fillRect(-4, -13, 8, 5);
        b.restore();
      }
      if (e.id === 'terby' && e.broken && e.brokeAt === undefined) {
        const by = y - 31 + (Math.sin(this.now * 2) > .65 ? -1 : 0);
        b.fillStyle = '#473444'; b.fillRect(x + 4, by, 10, 5); b.fillRect(x + 10, by - 3, 6, 6);
        b.fillStyle = '#ddbe7e'; b.fillRect(x + 16, by, 3, 1);
        b.fillStyle = '#b79378'; b.fillRect(x + 7, by + 1, 4, 2);
      }
      if (e.stun > 0 && !e.broken) this.fx.stars(b, x, y - (RW.SPRITES[q.id].anchor[1] * .8));
    }
    greedy(b, e, w) {
      const m = e.mem || {}; if (!m.rise && !m.stage && !e.fallAt) return; e.clock = w.time; const q = V.robotPose(e.fallAt ? Object.assign({}, e, { rowAnim: 'fall', t: w.time - e.fallAt }) : e, RW.SPRITES); if (!q) return;
      const up = m.rise && !m.stage && !e.fallAt ? U.clamp((w.time - m.rise) / 1.3, 0, 1) : 1, off = Math.round((1 - up) * 150);
      b.save(); b.beginPath(); b.rect(e.x - 130, e.y - 230, 260, 244); b.clip(); this.sprite(b, q.id, q.row, q.col, e.x + (up < 1 ? Math.round(Math.random() * 2 - 1) : 0), e.y + off, { flash: e.flash > 0 ? .7 : 0 }); b.restore(); if (e.open && !e.fallAt) this.fx.glint(b, e.x - 10, e.y - 146, 1.6);
    }
    player(b, w, p) {
      let q = V.playerPose(w, RW.SPRITES);
      const field = RW.SPRITES.aaron_field, direction = DIR[p.dir];
      if (p.sceneSeat && q.idle && field?.rows['sit_' + direction] !== undefined) {
        q = { id: 'aaron_field', row: field.rows['sit_' + direction], col: 2 };
      } else if (p.scenePush && field?.rows['open_' + direction] !== undefined) {
        q = { id: 'aaron_field', row: field.rows['open_' + direction], col: 3 };
      } else if (p.sceneRepair && field?.rows['repair_' + direction] !== undefined) {
        q = { id: 'aaron_field', row: field.rows['repair_' + direction], col: 2 + Math.floor(this.now * 8) % 4 };
      } else if (p.sceneSalute && q.idle && field?.rows['look_' + direction] !== undefined) {
        q = { id: 'aaron_field', row: field.rows['look_' + direction], col: 2 };
      } else if (this.act && q.idle) q = V.actPose(this.act, p.dir, RW.SPRITES) || q;
      const sink = q.lean || (q.idle && Math.sin(this.now * 2.3) > .15 ? 1 : 0);
      const board = w.acid && w.acid.form === 'board'; let y = p.y - p.z;
      if (board) { const s = RW.SPRITES.acid_board; this.sprite(b, 'acid_board', s.rows[DIR[p.dir]], Math.floor(this.now * 8) % 4, p.x, y + 2); y -= 7; if (q.id === 'aaron') q.col = 1; }
      if (p.fall) { const k = 1 - U.clamp(p.fall.t / .5, 0, 1); if (k > .05) this.sprite(b, q.id, q.row, q.col, p.x, p.y, { sx: k, a: k, rot: (1 - k) * 2, pivot: 20 }); return; }
      if (w.mode === 'dead') { this.sprite(b, q.id, q.row, q.col, p.x, p.y - 6, { rot: Math.min(1, w.deadT * 3) * 1.45, pivot: 8 }); return; }
      if (p.wearJet && p.dir !== 1) this.jetpack(b, p, y);
      this.sprite(b, q.id, q.row, q.col, p.x, y, { flash: p.hurtT > .1 ? .6 : 0, color: '#ff6a50', sink, rot: p.sceneTilt || 0, pivot: 8 });
      if (p.sceneSpoon) {
        const side = p.dir === 2 ? -1 : 1;
        const x = Math.round(p.x) + side * (p.dir === 2 || p.dir === 3 ? 11 : 7), h = Math.round(y) - 24 + sink;
        b.save(); b.translate(x, h); b.scale(side, 1);
        b.fillStyle = '#4b4651'; b.fillRect(-1, -2, 3, 6); b.fillRect(0, 2, 9, 3);
        b.fillStyle = '#b5b4ac'; b.fillRect(1, 2, 8, 1); b.fillRect(6, -1, 6, 5);
        b.fillStyle = '#e5ddc5'; b.fillRect(7, -1, 4, 1); b.fillRect(11, 0, 2, 2);
        b.restore();
      }
      if (w.map.id === 'village' && q.id === 'aaron' && p.dir !== 1 && !p.sceneTilt) {
        const front = p.dir === 0, x = Math.round(p.x) + (p.dir === 2 ? -8 : p.dir === 3 ? 8 : 0);
        const top = Math.round(y) - (front ? 42 : 41) + sink;
        b.fillStyle = '#21283c'; b.fillRect(x - (front ? 7 : 5), top, front ? 14 : 9, 7);
        b.fillStyle = '#495471'; b.fillRect(x - (front ? 6 : 4), top + 1, front ? 12 : 7, 2);
        b.fillStyle = '#35425b'; b.fillRect(x - (front ? 5 : 3), top + 3, front ? 10 : 6, 2);
      }
      if (w.temp.subBlanket && p.sceneSeat) {
        const x = Math.round(p.x), h = Math.round(y);
        b.fillStyle = '#57424b'; b.fillRect(x - 12, h - 13, 24, 10);
        b.fillStyle = '#9e7464'; b.fillRect(x - 11, h - 12, 22, 8);
        b.fillStyle = '#c39a79'; b.fillRect(x - 10, h - 11, 19, 2);
      }
      if (p.wearJet && p.dir === 1) this.jetpack(b, p, y);
      if (!p.z && !m_bg(w) && /tallgrass/.test(w.tileAt(p.x, p.y - 2))) this.grassFeet(b, w, p);
    }
    bioSupperProps(b, w) {
      const bed = w.temp.bioBed;
      if (!bed || bed.spreadAt === undefined) return;
      const x = Math.round(bed.x), y = Math.round(bed.y);
      if (bed.lie) {
        const s = RW.SPRITES.aaron;
        b.save(); b.beginPath(); b.rect(x - 14, y - 49, 28, 21); b.clip();
        this.sprite(b, 'aaron', s.rows.down, 1, x, y + 4); b.restore();
      }
      const open = U.clamp((w.time - bed.spreadAt) / .9, 0, 1);
      const width = 31 + Math.round(open * 19), depth = 9 + Math.round(open * 35);
      const left = x - (width >> 1), top = y - 4 - Math.round(open * 26);
      b.fillStyle = '#403349'; b.fillRect(left - 1, top + 3, width + 2, depth);
      b.fillStyle = '#7a5264'; b.fillRect(left, top + 1, width, depth);
      b.fillStyle = '#967580'; b.fillRect(left + 2, top, width - 4, depth - 3);
      b.fillStyle = '#bc9091'; b.fillRect(left + 3, top, width - 6, 3);
      b.fillStyle = '#674557';
      for (let row = 0; row < Math.floor(depth / 7); row++) {
        for (let col = 0; col < Math.floor(width / 7); col++) {
          b.fillStyle = (row + col) % 2 ? '#8f6a78' : '#a37f87';
          b.fillRect(left + 4 + col * 7, top + 5 + row * 7, 6, 6);
        }
      }
      b.fillStyle = '#b69698'; b.fillRect(left + 4, top + 3, width - 8, 1);
      const task = w.temp.bioBasket;
      if (!task) return;
      const q = Math.sin((w.time - task.start) * 3.2), bx = Math.round(task.x), by = Math.round(task.y);
      b.fillStyle = '#463440'; b.fillRect(bx - 11, by, 22, 10);
      b.fillStyle = '#ae8157'; b.fillRect(bx - 10, by + 2, 20, 7);
      b.fillStyle = '#e3b881';
      for (let n = -8; n < 10; n += 4) b.fillRect(bx + n, by + 2, 1, 6);
      b.fillRect(bx - 9, by - 1, 18, 2);
      b.strokeStyle = '#c79b6b'; b.lineWidth = 2;
      b.beginPath(); b.moveTo(bx - 8, by); b.quadraticCurveTo(bx + q * 5, by - 15 - q * 4, bx + 8, by); b.stroke();
      b.fillStyle = '#efbc7c'; b.fillRect(bx + Math.round(q * 6), by - 8, 3, 2);
    }
    jetpack(b, p, y) {
      const px = Math.round(p.x) + (p.dir === 2 ? 11 : p.dir === 3 ? -11 : 0);
      const py = Math.round(y) - 28;
      const tanks = p.dir === 2 || p.dir === 3 ? [px] : [px - 8, px + 3];
      for (const x of tanks) {
        b.fillStyle = '#271d30'; b.fillRect(x, py, 7, 17);
        b.fillStyle = '#7691a0'; b.fillRect(x + 1, py + 1, 4, 12);
        b.fillStyle = '#ca9860'; b.fillRect(x + 1, py + 4, 4, 3);
        b.fillStyle = '#485364'; b.fillRect(x + 2, py + 13, 3, 4);
        if (p.jet) {
          const h = 5 + Math.floor(this.now * 25) % 5;
          b.fillStyle = '#f49048'; b.fillRect(x + 1, py + 17, 5, h);
          b.fillStyle = '#ffe4a0'; b.fillRect(x + 2, py + 17, 3, h - 2);
        }
      }
    }
    // 키 큰 풀은 발등을 덮는다
    grassFeet(b, w, p) { const nm = w.tileAt(p.x, p.y - 2), sheet = Img.get((RW.TILES.sheetOf && RW.TILES.sheetOf[nm]) || RW.TILES.src), i = Math.floor(p.x / T), j = Math.floor((p.y - 2) / T), q = RW.tileCell(nm, i, j); if (sheet && q) { const h = 9, top = Math.round(p.y) - h - j * T; if (top >= 0 && top + h <= T) b.drawImage(sheet, q[0] * T + 0, q[1] * T + top, T, h, i * T, j * T + top, T, h); } }
    acid(b, w, a) {
      const f = a.form, S = RW.SPRITES, d = DIR[a.dir] || 'down'; const height = a.z || 0; if (f === 'shield') { this.sprite(b, 'acid_shield', S.acid_shield.rows[d], Math.floor(this.now * 8) % 4, a.x, a.y - height); return; }
      if (f === 'hurt') {
        this.sprite(b, 'acid_off', 0, Math.floor(this.now * 6) % 5 === 0 ? 1 : 0, a.x, a.y + (a.sceneTilt ? 6 : 0), { rot: a.sceneTilt || 0, pivot: 12 });
        if (a.sceneBolt !== undefined) {
          const x = Math.round(a.x + 8), y = Math.round(a.y - 11), gap = Math.round(7 * (1 - a.sceneBolt));
          b.fillStyle = '#3f3445'; b.fillRect(x - 5, y - 2, 9 + gap, 5);
          b.fillStyle = '#b6a28e'; b.fillRect(x - 4, y - 1, 4, 3); b.fillRect(x + gap, y - 1, 3, 3);
          b.fillStyle = '#ecce9b'; b.fillRect(x - 4, y - 2, 2, 1);
        }
        return;
      } this.sprite(b, 'acid', S.acid.rows[d], a.moving ? Math.floor(a.stride / 11) % 4 : 1, a.x, a.y - height, { sink: a.sceneSeat ? 11 : !a.moving && Math.sin(this.now * 1.7 + 1) > .3 ? 1 : 0, rot: a.sceneTilt || 0, pivot: 10 }); if (w.flag('plate_restored') && a.dir !== 1) {
        const palette = { bio: '#9bce82', water: '#73c1d7', heat: '#eb8b73', light: '#ead899' };
        const hue = Object.keys(palette).find(k => w.flag('acid_energy_' + k));
        if (hue) {
          const x = Math.round(a.x) + (a.dir === 2 ? -5 : a.dir === 3 ? 4 : 0), y = Math.round(a.y - 26);
          b.fillStyle = palette[hue];
          for (const dy of [0, 3, 6]) b.fillRect(x - 3, y + dy, a.dir === 0 ? 6 : 3, 1);
        }
      }
      if (!m_bg(w) && /tallgrass/.test(w.tileAt(a.x, a.y - 2))) this.grassFeet(b, w, a);
    }
    // 머리 위 표시와 게이지
    marks(b, w) {
      for (const e of w.ents) {
        if (e.kind !== 'robot' && e.kind !== 'acid_seat') continue; const s = RW.SPRITES[e.id] || {}, hh = e.kind === 'acid_seat' ? 54 : Math.min(150, (s.anchor || [0, 56])[1] * .92), x = Math.round(e.x), y = Math.round(e.y - (e.z || 0) - hh);
        if (e._hp === undefined) e._hp = e.hp; if (e.hp < e._hp) { e._hp = e.hp; e._hpT = 2.2; } else e._hp = e.hp;
        const fixing = e.fix > .01 && !e.repaired && (e.exposed > 0 || e.kind === 'acid_seat');
        if (fixing) { this.icon(b, 'gauge_frame', x - 28, y - 8); this.icon(b, 'gauge_repair', x - 26, y - 6, 0, U.clamp(e.fix, 0, 1)); }
        else if (e._hpT > 0 && !e.broken && !e.repaired && e.id !== 'greedy_earth') { e._hpT -= 1 / 60; this.icon(b, 'gauge_frame', x - 28, y - 8); this.icon(b, 'gauge_enemy', x - 26, y - 6, 0, e.hp / e.maxHp); }
        if (e.exposed > 0 && !e.fixing && (e.id !== 'searchlight' || U.dist(w.player, e) < (e.rad || 14) + 34) && !(e.exposed < 1 && Math.floor(this.now * 10) % 2)) this.icon(b, 'mark_repair', x - 12, y - (fixing || e._hpT > 0 ? 34 : 24) + Math.round(Math.sin(this.now * 6) * 2));
        else if (w.acid && w.acid.form === 'walk' && e.aggro && !e.repaired && !e.broken && !e.hidden && e.exposed <= 0 && e.id !== 'clod' && !(e._hpT > 0) && Math.floor(this.now * 1.6) % 2) this.icon(b, 'mark_fault', x - 12, y - 24);
      }
    }
    blit(w, z) {
      const c = this.out, S = this.S; c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = false; c.globalAlpha = 1; const vw = VW / z, vh = VH / z; const tilt = w.temp.shipTilt || 0;
      if (tilt) {
        c.translate(VW * S / 2, VH * S / 2);
        c.rotate(tilt);
        c.scale(1.13, 1.13);
        c.translate(-VW * S / 2, -VH * S / 2);
      }
      c.drawImage(this.b.canvas, (VW - vw) / 2, (VH - vh) / 2, vw, vh, 0, 0, VW * S, VH * S);
      if (tilt) c.setTransform(1, 0, 0, 1, 0, 0);
      if (w.bars > 0) { c.fillStyle = '#07040b'; const h = Math.round(22 * w.bars * S); c.fillRect(0, 0, VW * S, h); c.fillRect(0, VH * S - h, VW * S, h); }
    }
    tourPhoto(c) {
      c.save();
      c.fillStyle = 'rgba(20,17,31,.58)'; c.fillRect(0, 0, VW, VH);
      c.fillStyle = '#414252'; c.fillRect(203, 42, 235, 163);
      c.fillStyle = '#e8dcc4'; c.fillRect(205, 43, 231, 158);
      c.fillStyle = '#7199b2'; c.fillRect(215, 53, 211, 127);
      c.save(); c.beginPath(); c.rect(215, 53, 211, 127); c.clip();
      c.fillStyle = '#a6bec8'; c.fillRect(215, 65, 136, 12); c.fillRect(257, 61, 44, 7);
      c.fillStyle = '#d2d8ce'; c.fillRect(245, 88, 121, 13); c.fillRect(275, 81, 57, 8);
      c.fillStyle = '#4b697d'; c.fillRect(215, 155, 211, 25);
      this.sprite(c, 'aaron', RW.SPRITES.aaron.rows.down, 1, 220, 223, { sx: 2.35, sy: 2.35 });
      this.sprite(c, 'flyin', RW.SPRITES.flyin.rows.down, 1, 414, 314, { sx: 2.7, sy: 2.7 });
      c.restore(); c.restore();
    }
    gridCut(c, scene, now) {
      const progress = U.clamp((now - scene.at) / .54, 0, 1);
      const block = (x, y, w, h, color) => { c.fillStyle = color; c.fillRect(x, y, w, h); };
      c.save(); block(0, 0, VW, VH, 'rgba(11,10,21,.7)');
      c.beginPath(); c.rect(101, 61, 438, 234); c.clip();
      block(101, 61, 438, 234, scene.kind === 'gate' ? '#45404a' : '#2c3b4e');
      if (scene.kind === 'gate') {
        block(101, 161, 438, 134, '#69656a');
        block(101, 113, 438, 73, '#333441');
        for (let i = 0; i < 7; i++) {
          const x = 110 + i * 68;
          block(x, 115, 2, 69, '#55545d'); block(x, 185, 2, 110, '#59545d');
        }
        block(223, 105, 192, 91, '#777078'); block(232, 113, 174, 83, '#232531');
        const g = Math.round(80 * (1 - progress));
        for (const x of [232, 406 - g]) {
          block(x, 116, g, 78, '#7a7779');
          for (let i = 1; i < g; i += 11) block(x + i, 119, 2, 71, '#4c4d56');
        }
        block(218, 102, 202, 6, '#66636d'); block(301, 98, 37, 4, '#d8c68b');
        block(232, 195, 174, 4, '#969094');
      } else {
        block(101, 223, 438, 72, '#314f5d');
        for (let i = 0; i < 21; i++) block(102 + (i * 37) % 425, 231 + (i * 11) % 52, 12 + i % 17, 2, '#466674');
        block(102, 197, 170, 21, '#554959');
        const ship = RW.PROPS.ship_mil, image = RW.Img.get(ship.src);
        if (image) c.drawImage(image, ...ship.rect, 243, 131, 217, 134);
        for (let i = 0; i < 3; i++) {
          if (progress < .28 + i * .24) continue;
          block(289 + i * 18, 183, 13, 7, '#f6da86');
          block(291 + i * 18, 189, 8, 2, '#d9a563');
          block(289 + i * 18, 268, 18, 2, '#889277');
        }
      }
      c.restore();
    }
    wreckReading(c, page) {
      c.save(); c.fillStyle = 'rgba(19,16,28,.58)'; c.fillRect(0, 0, VW, VH);
      const block = (x, y, w, h, color) => { c.fillStyle = color; c.fillRect(x, y, w, h); };
      if (page === 'ledger') {
        block(169, 43, 302, 177, '#41404b'); block(173, 45, 144, 168, '#bba486');
        block(323, 45, 144, 168, '#ddc8a3'); block(317, 45, 6, 168, '#8b715e');
        for (const left of [183, 333]) for (let i = 0; i < 9; i++) {
          block(left, 61 + i * 15, 124, 1, '#a5917b');
          if (i < 7) block(left + 4, 59 + i * 15, 47 + i * 9 % 68, 1, '#8d7b6b');
        }
        block(326, 157, 139, 46, '#ebdca6');
        c.fillStyle = '#5f4f46'; c.font = '10px sans-serif'; c.textAlign = 'left';
        c.fillText('메츄라 산길 끝 집. 라디오 1.', 334, 171);
        c.fillText('아기가 노래를 좋아한다고 함.', 334, 187);
      } else {
        block(197, 36, 246, 182, '#53515c'); block(200, 34, 240, 179, '#d6c3a1');
        if (page === 'back') {
          block(214, 52, 212, 139, '#c4ae91');
          c.fillStyle = '#63534b'; c.font = '700 18px sans-serif'; c.textAlign = 'center';
          c.save(); c.translate(322, 121); c.rotate(-.09); c.fillText('막내랑', 0, 0); c.restore();
        } else {
          block(212, 47, 216, 137, '#8b7e6d'); block(212, 138, 216, 46, '#666765');
          block(213, 57, 39, 68, '#706c62'); block(219, 63, 28, 30, '#a49e83');
          block(366, 55, 44, 59, '#777166'); block(374, 62, 33, 27, '#a9a184');
          block(253, 111, 57, 65, '#4f4b4a'); block(251, 124, 65, 41, '#5f5850');
          block(270, 77, 28, 33, '#927359'); block(266, 77, 7, 24, '#b5aa96');
          block(268, 73, 31, 11, '#b5aa96'); block(275, 107, 25, 7, '#b1a99b');
          block(274, 94, 7, 2, '#584c44'); block(288, 94, 7, 2, '#584c44');
          block(266, 127, 52, 28, '#66564a'); block(271, 130, 42, 20, '#8c7155');
          for (let dx = 0; dx < 19; dx += 3) block(275 + dx, 135, 1, 9, '#5b4d45');
          block(302, 136, 6, 6, '#c2ab83'); block(257, 147, 15, 7, '#927359');
          block(318, 146, 11, 7, '#927359');
          this.sprite(c, 'acid', RW.SPRITES.acid.rows.down, 1, 359, 175, { sx: 1.07, sy: 1.07 });
          block(345, 134, 27, 5, '#594d4a');
          block(350, 135, 6, 1, '#c29d68'); block(363, 135, 6, 1, '#c29d68');
          c.fillStyle = 'rgba(153,117,78,.25)'; c.fillRect(212, 47, 216, 137);
        }
      }
      c.restore();
    }
    // 말풍선, 숫자, 상호작용 안내: 큰 화면에 또렷한 글자로
    text(w, dt) {
      const c = this.out, S = this.S, o = this.o, z = this.z; c.setTransform(S, 0, 0, S, 0, 0); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
      const pill = (s, x, y, fg, bg, px = 11) => { c.font = `700 ${px}px "Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR",sans-serif`; const wd = c.measureText(s).width + 12, h = px + 8; x = U.clamp(x, wd / 2 + 4, VW - wd / 2 - 4); y = Math.max(h, y); c.fillStyle = bg; c.beginPath(); c.roundRect(x - wd / 2, y - h / 2, wd, h, 4); c.fill(); c.fillStyle = fg; c.fillText(s, x, y + .5); };
      for (const e of w.ents) if (!w.dialogue && e.bubble && !e.hidden) { const s = RW.SPRITES[e.sprite || e.id], q = V.toScreen(e.x, e.y - (e.z || 0) - (s ? s.anchor[1] : 40) - 8, o, z); if (q.x < 0 || q.x > VW || q.y < 0 || q.y > VH) continue; pill(e.bubble.text, q.x, q.y, '#2b1a2b', '#fff6df'); }
      this.fx.pops = this.fx.pops.filter(q => (q.t += dt) < .9); for (const q of this.fx.pops) { const s = V.toScreen(q.x, q.y - 26 * (1 - Math.pow(1 - q.t / .9, 3)), o, z); c.globalAlpha = q.t > .6 ? (.9 - q.t) / .3 : 1; c.font = '800 14px "Malgun Gothic","Noto Sans CJK KR",sans-serif'; c.lineWidth = 3.5; c.strokeStyle = '#1d1020'; c.strokeText(q.text, s.x, s.y); c.fillStyle = q.color || '#fff'; c.fillText(q.text, s.x, s.y); c.globalAlpha = 1; }
      const t = w.promptTarget; if (t && !w.ents.some(e => !e.gone && !e.hidden && e.bubble && U.dist(e, t.e) < 64) && w.mode === 'play' && !w.dialogue && !w.script && !w.menu && !w.fading && !(t.fix && t.e.fixing)) { const e = t.e, s = RW.SPRITES[e.sprite || e.id], up = e.kind === 'pickup' && e.manual ? -23 : t.fix ? (s ? s.anchor[1] * .92 : 50) + 36 : e.kind === 'robot' || e.kind === 'npc' ? (s ? s.anchor[1] : 50) + 12 : 40, q = V.toScreen(e.x + (e.useX || 0), e.y + (e.useY || 0) - up, o, z); pill(t.fix ? RW.keyText(t.label) : (RW.LITE ? '행동 · ' : 'E  ') + t.label, q.x, q.y, '#ffe9b0', 'rgba(29,16,32,.9)'); }
      if (w.temp.showPhoto) this.tourPhoto(c);
      if (w.temp.wreckReading) this.wreckReading(c, w.temp.wreckReading);
      if (w.temp.gridCut) this.gridCut(c, w.temp.gridCut, w.time);
      if (w.temp.photoFlash > 0) { c.fillStyle = 'rgba(255,247,211,' + Math.min(.9, w.temp.photoFlash * 5) + ')'; c.fillRect(0, 0, VW, VH); w.temp.photoFlash -= dt; }
      if (w.temp.sunset) { c.fillStyle = 'rgba(145,53,40,' + .29 * w.temp.sunset + ')'; c.fillRect(0, 0, VW, VH); }
      if (w.fade > 0) { c.globalAlpha = w.fade; c.fillStyle = '#07040b'; c.fillRect(0, 0, VW, VH); c.globalAlpha = 1; }
    }
  }
  const m_bg = w => !!w.map.bg;
  RW.Renderer = Renderer;
})(globalThis);
