// 공통 도구. DOM을 쓰지 않는다.
(function (g) {
  'use strict';
  const RW = g.RW = g.RW || {};
  RW.VERSION = '0.1';
  RW.TILE = 32; RW.VIEW_W = 640; RW.VIEW_H = 360; RW.DT = 1 / 60;
  // 작가·디자이너 데이터가 아직 없을 때도 빈 값으로 돈다. 빠진 항목은 데이터 계약 검사가 잡는다.
  for (const k of ['ITEMS', 'ROBOTS', 'DIALOGUE', 'SPRITES', 'PROPS']) RW[k] = RW[k] || {};
  RW.TILES = RW.TILES || null;
  RW.SECTIONS = {};   // 번호 -> {name, enemies:[id]...}
  RW.Scripts = {};    // 이벤트 id -> function*(w, arg)
  RW.registerSection = (n, def) => { RW.SECTIONS[n] = Object.assign({ enemies: [] }, def); };

  const U = RW.U = {
    clamp: (v, a, b) => v < a ? a : v > b ? b : v,
    lerp: (a, b, t) => a + (b - a) * t,
    dist: (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
    ang: (a, b) => Math.atan2(b.y - a.y, b.x - a.x),
    // 두 각의 차이(-π..π)
    adiff: (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; },
    approach: (v, to, step) => v < to ? Math.min(to, v + step) : Math.max(to, v - step),
    // 0 아래, 1 위, 2 왼쪽, 3 오른쪽 (스프라이트 행 순서)
    dir4: (x, y) => Math.abs(x) > Math.abs(y) ? (x < 0 ? 2 : 3) : (y < 0 ? 1 : 0),
    dirVec: d => [[0, 1], [0, -1], [-1, 0], [1, 0]][d],
    segDist: (px, py, x1, y1, x2, y2) => {
      const dx = x2 - x1, dy = y2 - y1, l = dx * dx + dy * dy;
      const t = l ? U.clamp(((px - x1) * dx + (py - y1) * dy) / l, 0, 1) : 0;
      return Math.hypot(px - x1 - dx * t, py - y1 - dy * t);
    },
    rng(seed) { // mulberry32: 테스트와 맵 생성을 재현 가능하게 한다
      let a = seed >>> 0;
      const f = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      f.int = (lo, hi) => lo + Math.floor(f() * (hi - lo + 1)); f.pick = arr => arr[Math.floor(f() * arr.length)];
      return f;
    },
    hash: s => { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; },
    noise: (x, y, s) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 69069); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; },
    smooth: (x, y, s) => { // 부드러운 값 잡음 0..1
      const ix = Math.floor(x), iy = Math.floor(y), f = t => t * t * (3 - 2 * t), fx = f(x - ix), fy = f(y - iy), n = U.noise;
      return U.lerp(U.lerp(n(ix, iy, s), n(ix + 1, iy, s), fx), U.lerp(n(ix, iy + 1, s), n(ix + 1, iy + 1, s), fx), fy);
    },
  };
})(globalThis);
