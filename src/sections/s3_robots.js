// 3섹션 로봇: 셋 세는 병사, 외다리 탐조등, 소각 로봇
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, R = RW.Robots, PI = Math.PI, St = RW.Stealth, T = 32;
  const live = (e, o) => o !== e && !o.repaired && !o.broken && !(o.exposed > 0);
  const COUNT = ['하나.', '둘.', '셋.'];
  const lookAt = (e, a, sp, dt) => { e.face += U.clamp(U.adiff(e.face, a), -sp * dt, sp * dt); e.dir = U.dir4(Math.cos(e.face), Math.sin(e.face)); };

  const castShot = (w, h, x, y, angle) => {
    const dx = Math.cos(angle), dy = Math.sin(angle);
    h.x = x + dx * 14; h.y = y + dy * 14;
    h.x2 = x + dx * 270; h.y2 = y + dy * 270; h.wall = null;
    for (let distance = 18; distance <= 270; distance += 4) {
      const nextX = x + dx * distance, nextY = y + dy * distance;
      if (w.kindAt(nextX, nextY) !== 1) continue;
      h.x2 = nextX - dx * 3; h.y2 = nextY - dy * 3;
      const normalX = w.kindAt(nextX, h.y2) === 1;
      h.wall = { x: h.x2, y: h.y2, angle: Math.atan2(normalX ? dy : -dy, normalX ? -dx : dx) };
      break;
    }
  };

  // 병사: 순찰하다 의심하고, 셋을 센 뒤 곧게 쏜다. 동료가 사선에 들면 규칙 때문에 굳는다
  R.define('sentry', {
    shape: { rad: 13, hw: 10 }, jolt: true,
    init(e, w) { if (e.repaired || e.broken) return; e.state = 'guard'; e.mem.i = 0; e.mem.sus = 0; e.mem.lost = 0; e.face0 = e.face0 ?? PI / 2; e.face = e.face0; void w; },
    update(e, w, dt) {
      const m = e.mem, p = w.player, see = St.sees(e, w, 192, 1.25), d = U.dist(e, p); if (e.state === 'idle') R.to(e, e.aggro ? 'chase' : 'guard'); if (!w.temp.noCone) St.cone(e, w, 192, 1.25);
      if (!e.aggro) {
        m.sus = see ? m.sus + dt : Math.max(0, m.sus - dt * .6); if (see) { if (e.state !== 'sus') { R.to(e, 'sus'); w.bubble(e, '?', .7); } lookAt(e, U.ang(e, p), 4, dt); if (m.sus > .7) { e.aggro = true; m.lost = 0; R.to(e, 'chase'); w.bubble(e, '!', .6); w.sfx('acid_beep'); if (!w.flag('ev_sentry')) { w.set('ev_sentry'); w.run(function* () { yield { say: 'sentry_meet' }; }); } } return; }
        if (e.state === 'sus') { if (e.t > 1) R.to(e, 'guard'); return; }
        if (e.state === 'look') { lookAt(e, m.la, 5, dt); if (e.t > 1.4) R.to(e, 'guard'); return; }
        const pr = w.temp.st && w.temp.st.prints.filter(q => Math.hypot(q.x - e.x, q.y - e.y) < 120 && q.t < 11.2 && (!m.pt || q.t > m.pt - .01)).sort((a, b) => a.t - b.t)[0];
        if (pr) { m.pt = pr.t; const a = Math.atan2(pr.y - e.y, pr.x - e.x); lookAt(e, a, 6, dt); if (Math.hypot(pr.x - e.x, pr.y - e.y) > 8) R.go(e, w, a, 62, dt); else m.pt = pr.t + .3; return; } m.pt = 0;
        const path = e.path; if (path && path.length) { const q = path[m.i % path.length], x = q[0] * T, y = q[1] * T, a = Math.atan2(y - e.y, x - e.x); if (Math.hypot(x - e.x, y - e.y) < 7) { if (!m.w) { m.w = 1.1; m.i++; } } if (m.w > 0) { m.w = Math.max(0, m.w - dt); if (m.w > 0) return; m.w = 0; } lookAt(e, a, 4, dt); const h = R.go(e, w, a, 46, dt); if (h.x || h.y) { m.bump = (m.bump || 0) + dt; if (m.bump > .8) { m.i++; m.bump = 0; } } }
        else if (Math.hypot(e.home.x - e.x, e.home.y - e.y) > 8) { const a = U.ang(e, e.home); lookAt(e, a, 4, dt); R.go(e, w, a, 46, dt); } else lookAt(e, e.face0 + Math.sin(w.time * .7 + e.home.x) * .5, 2, dt);
        return;
      }
      m.lost = see || (d < 90 && !w.temp.hidden) ? 0 : m.lost + dt; if (m.lost > 4) { e.aggro = false; m.sus = 0; e.act = null; w.dropHazards(e); w.bubble(e, '이상 없음.', 1.2); R.to(e, 'guard'); return; }
      if (e.state === 'chase') { const a = U.ang(e, p); lookAt(e, a, 5, dt); if (d > 170 || !w.los(e, p)) R.go(e, w, a, e.speed, dt); else if (e.t > .45 && see) { R.to(e, 'count'); m.n = -1; e.act = 'warn'; m.a = e.face; w.hazard({ shape: 'line', kind: 'shot', x: e.x, y: e.y, x2: e.x, y2: e.y, w: 14, warn: 1.8, active: .1, dmg: e.atk, src: e, silent: true, sfx: 'laser', shakeBy: 4, follow: h => { if (h.warn > .5) m.a = U.ang(e, p); castShot(w, h, e.x, e.y, m.a); }, onActive: h => {
          e.act = 'attack';
          if (!h.wall) return;
          const { x, y, angle } = h.wall;
          w.fx('spark', x, y - 16, { n: 9 });
          w.sfx('clunk', { vol: .34, pitch: 1.45 });
          w.hazard({ shape: 'line', kind: 'shot', x, y,
            x2: x + Math.cos(angle) * 26, y2: y + Math.sin(angle) * 26,
            w: 3, warn: .015, active: .075, dmg: 0, silent: true });
        } }); } }
      else if (e.state === 'count') { lookAt(e, m.a, 9, dt); const n = Math.min(2, Math.floor(e.t / .6)); if (n !== m.n) { m.n = n; w.bubble(e, COUNT[n], .55); w.sfx('ui_move', { pitch: .8 + n * .2 }); }
        const mate = w.robots('sentry').find(o => live(e, o) && U.dist(e, o) < 340 && U.segDist(p.x, p.y, e.x, e.y, o.x, o.y) < 20 && U.dist(o, p) > 26 && U.dist(e, p) > 26 && w.los(e, o)); m.mid = mate ? (m.mid || 0) + dt : 0;
        if (m.mid > .25 && e.t < 1.75) { m.mid = 0; for (const o of [e, mate]) { o.aggro = true; w.dropHazards(o); w.expose(o, 3); w.bubble(o, '발포 금지. 대기.', 1.6); } if (!w.flag('ev_sentry_stuck')) { w.set('ev_sentry_stuck'); w.run(function* () { yield .3; yield { say: 'sentry_stuck' }; }); } return; }
        if (e.t > 2.05) { R.to(e, 'rest'); e.act = null; } }
      else if (e.state === 'rest') { if (e.t > .8) R.to(e, 'chase'); } else R.to(e, 'chase');
    },
    onHook(e, w) { if (e.exposed > 0) return; e.aggro = true; w.dropHazards(e); w.bubble(e, '총… 총이….', 1.2); w.expose(e, 2.6); }, onRecover(e) { R.to(e, 'chase'); e.mem.lost = 0; }, onParry(e) { R.to(e, 'rest'); e.act = null; },
    onHit(e, w) { if (!e.aggro) { e.aggro = true; e.mem.lost = 0; R.to(e, 'chase'); } w.set('attacked_sentries'); return null; },
    friend(e, w, dt) { if (e.reporting) return; if (w.near(e, 70)) R.face(e, w, 5, dt); else if (e.t !== undefined && Math.hypot(e.home.x - e.x, e.home.y - e.y) > 10) R.go(e, w, U.ang(e, e.home), 40, dt); },
    talk(e, w) { return e.repaired ? { label: '말 걸기', r: 4, use: () => w.run('s3_read_with_soldier', e) } : undefined; },
  });
  const first = (id, line) => { RW.Scripts['fixed:' + id] = function* (w, e) { if (!w.flag('ev_fix_' + id)) { w.set('ev_fix_' + id); yield { say: id + '_fixed' }; } else w.bubble(e, line, 2); }; RW.Scripts['broke:' + id] = function* (w) { if (!w.flag('ev_brk_' + id)) { w.set('ev_brk_' + id); yield { say: id + '_broke' }; } }; };
  first('sentry', '넷. 이상… 있었음. 좋은 쪽으로.'); first('searchlight', '뒤에도 바다가 있었네.'); first('burner', '이건 편지. 이것도 편지.');

  function searchlightWords(w, again) {
    if (w.map.id === 's3_base') return again ? '이상 없음이라고만 보고했지. 다음에는 뒤에 문이 있다고 말할래.' : '한 바퀴. …뒤에 문이 있었네. 열세 해 동안 문을 지킨 거였어.';
    if (w.map.id === 's3_under') return again ? '뒤가 벽이라는 걸 알고 나니 돌아보는 게 덜 무서워.' : '한 바퀴. …뒤에는 벽이네. 그래도 알고 나니 좋다.';
    return null;
  }
  RW.Scripts['fixed:searchlight'] = function* (w, e) {
    const text = searchlightWords(w, false);
    if (w.flag('ev_fix_searchlight')) { w.bubble(e, text || '뒤에도 바다가 있었네.', 2); return; }
    w.set('ev_fix_searchlight');
    yield { say: text ? [{ who: '탐조등', text }] : 'searchlight_fixed' };
  };
  RW.Scripts.searchlight_wind = function* (w, e) {
    const p = w.player, from = e.face;
    let wind = 0; w.temp.dialogueBottom = true; w.look((p.x + e.x) / 2, e.y - 22, 1.55);
    p.sceneRepair = true; e.act = 'warn';
    yield () => {
      if (w.input.held.left || w.input.held.act) wind = Math.min(1, wind + RW.DT / 1.15);
      e.face = from - wind * 2 * PI; e.dir = U.dir4(Math.cos(e.face), Math.sin(e.face));
      e.springTurn = wind;
      w.temp.hint = '← 또는 E 누르기 · 목의 용수철을 한 바퀴 되감는다 ' + Math.round(wind * 100) + '%';
      return wind === 1;
    };
    p.sceneRepair = false; e.act = null; delete e.springTurn;
    w.temp.hint = null; w.temp.dialogueBottom = false; w.camTo = null;
    w.repairRobot(e);
  };
  // 탐조등: 한쪽으로만 돌다가 끝에서 걸려 홱 되감긴다. 걸린 순간 소리를 내면 목이 풀린다
  R.define('searchlight', {
    shape: { rad: 13, hw: 10, mass: 99 }, jolt: true, init(e) { if (e.repaired || e.broken) return; e.state = 'sweep'; e.a0 = e.a0 ?? 0; e.a1 = e.a1 ?? 1.6; e.face = e.a0; e.mem.on = 0; },
    update(e, w, dt) {
      const m = e.mem, p = w.player; if (e.state === 'idle') R.to(e, 'sweep'); St.cone(e, w, 236, .56); const see = St.sees(e, w, 236, .56);
      if (e.state === 'sweep') { e.face = U.lerp(e.a0, e.a1, Math.min(1, e.t / 4)); if (e.t >= 4) { R.to(e, 'catch'); e.act = 'warn'; w.sfx('clunk', { vol: .6 }); w.bubble(e, '덜컥', .5); } }
      else if (e.state === 'catch') { e.face = e.a1 + Math.sin(e.t * 50) * .03; if (p.atk && p.atk.t < .06 && U.dist(e, p) < 210) { w.fx('ring', p.x, p.y - 10, { ang: U.ang(p, e) }); w.expose(e, 2.8); return; } if (e.t > .7) { R.to(e, 'snap'); e.act = null; } }
      else if (e.state === 'snap') { e.face = U.lerp(e.a1, e.a0, Math.min(1, e.t / .3)); if (e.t > .3) R.to(e, 'sweep'); }
      e.dir = U.dir4(Math.cos(e.face), Math.sin(e.face)); m.cd = Math.max(0, (m.cd || 0) - dt); m.on = see ? m.on + dt : Math.max(0, m.on - dt);
      if (m.on > .7 && !m.cd) { m.cd = 3.2; m.on = 0; w.bubble(e, '찾았다!', 1); w.sfx('alarm'); for (const s of w.robots('sentry')) if (live(e, s) && U.dist(s, e) < 420) { s.aggro = true; s.mem.lost = 0; if (s.state !== 'count') R.to(s, 'chase'); } if (!w.flag('ev_searchlight')) { w.set('ev_searchlight'); w.run(function* () { yield { say: 'searchlight_meet' }; }); } const h = w.hazard({ shape: 'circle', kind: 'beam', x: p.x, y: p.y, r: 30, warn: 1.1, active: .12, dmg: e.atk, src: e, sfx: 'laser', shakeBy: 3, follow: q => { if (q.warn > .45) { q.x = p.x; q.y = p.y; } } }); void h; }
    },
    onHit(e) { return { still: true, dmg: e.exposed > 0 ? undefined : 1 }; }, onRecover(e) { R.to(e, 'snap'); },
    onFix(e, w) { w.run('searchlight_wind', e); return true; },
    talk(e, w) {
      if (!e.repaired) return undefined;
      const text = searchlightWords(w, true);
      return text ? { label: '말 걸기', r: 4, use: () => w.say([{ who: '탐조등', text }]) } : undefined;
    },
    initRepaired(e) { e.mem.on = 0; },
    friend(e, w) { e.face = U.ang(e, w.player); e.dir = U.dir4(Math.cos(e.face), Math.sin(e.face)); },
  });

  // 소각 로봇: 앞으로 불을 뿜는 동안 등 뒤의 밸브가 벌어진다
  R.define('burner', {
    shape: { rad: 17, hw: 14, mass: 3 }, jolt: true,
    update(e, w, dt) {
      const p = w.player, d = U.dist(e, p), m = e.mem; if (e.state === 'idle' && !e.aggro) { if (!R.notice(e, w, 200)) { R.roam(e, w, dt, 20, 40); return; } if (!w.flag('ev_burner')) { w.set('ev_burner'); w.run(function* () { yield { say: 'burner_meet' }; }); return; } }
      if (e.state === 'idle') { R.face(e, w, 2.2, dt); if (d > 86) R.go(e, w, e.face, e.speed, dt); else if (e.t > .7 && Math.abs(U.adiff(e.face, U.ang(e, p))) < .4) { R.to(e, 'aim'); e.act = 'warn'; m.a = e.face; w.hazard({ shape: 'arc', kind: 'fire', x: e.x + Math.cos(m.a) * 8, y: e.y + Math.sin(m.a) * 8, r: 104, ang: m.a, arc: 1.05, warn: .65, active: 1.2, dmg: e.atk, src: e, sfx: 'fire', onActive: h => { e.act = 'attack'; R.to(e, 'burn'); for (const q of w.ents) if (q.onBurn && w.inHazard(h, q, 12)) q.onBurn(w, q); } }); } }
      else if (e.state === 'burn') { e.face = m.a; if (Math.floor(e.t * 14) % 2) w.fx('spark', e.x + Math.cos(m.a) * (30 + w.rng() * 60), e.y - 10 + Math.sin(m.a) * (30 + w.rng() * 60), { n: 2 }); const back = Math.abs(U.adiff(m.a + PI, U.ang(e, p))); if (back < .95 && d < 62) { w.sfx('clunk'); w.expose(e, 3.4); return; } if (e.t > 1.25) { R.to(e, 'cool'); e.act = null; } }
      else if (e.state === 'cool') { if (e.t > .9) R.to(e, 'idle'); } else if (e.state === 'aim' && e.t > 1.2) R.to(e, 'idle');
    },
    onParry(e) { R.to(e, 'cool'); e.act = null; }, onHit() { return { still: true }; }, friend(e, w, dt) { if (!e.fuelScene) R.roam(e, w, dt, 16, 30); },
    talk(e, w) {
      if (!e.repaired) return;
      const rope = w.find('rope');
      if (rope && !rope.gone) return { label: '밧줄 태워 달라고 부탁하기', r: 7, use: () => w.run(q => RW.Scripts.s3_burn_rope(q, e, rope)) };
    },
  });
})(globalThis);
