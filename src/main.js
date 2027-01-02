// 시작점: 불러오기, 고정 간격 루프, 사건을 소리·입자·알림으로 잇기, 저장과 이어하기.
(function (g) {
  'use strict';
  const RW = g.RW, DT = RW.DT, OPT = 'robotworld-ext-opt', stage = document.getElementById('stage'), canvas = document.getElementById('view'), root = document.getElementById('ui'), DEBUG = /[?&]debug\b/.test(location.search);
  const store = (() => { try { const s = g.localStorage; s.getItem('x'); return s; } catch { const m = {}; return { getItem: k => m[k] ?? null, setItem: (k, v) => { m[k] = String(v); } }; } })();
  const A = RW.Audio || new Proxy({}, { get: () => () => {} }), input = new RW.Input().attach(g), R = new RW.Renderer();
  RW.VERSION = RW.RELEASE.version; RW.screen = 'loading'; RW.world = null;
  const ACTS = { item_get: 'pick', pickup: 'pick', lever: 'open', valve: 'open' };
  const app = {
    input, opt: Object.assign({ music: .8, sfx: .8, muted: false }, (() => { try { return JSON.parse(store.getItem(OPT)) || {}; } catch { return {}; } })()),
    sfx: (n, o) => A.sfx(n, o), applyOpt() { A.setVolume({ music: this.opt.music, sfx: this.opt.sfx }); A.setMuted(this.opt.muted); try { store.setItem(OPT, JSON.stringify(this.opt)); } catch { /* 저장이 막힌 브라우저 */ } },
    toTitle() { RW.world = null; RW.screen = 'title'; this.song = null; A.slow(false); A.duck(false); A.music('title'); const q = RW.Slots.last(store); ui.title(q && q.game); },
    slot: 1, slots: () => RW.Slots.list(store),
    newGame(n) { this.slot = n || 1; ui.hideTitle(); RW.screen = 'prologue'; ui.prologue(() => this.start(RW.State.newGame(RW.Slots.record(store)), 'start')); },
    resume(n) { const q = n ? RW.Slots.list(store)[n - 1] : RW.Slots.last(store), G = q && q.game; if (!G) return this.toTitle(); this.slot = q.n; ui.hideTitle(); this.start(G, { x: G.x, y: G.y, dir: G.dir }, true); },
    start(G, spawn, quiet) { for (const q of RW.INTERLUDES || []) if (G.map === q.map && G.time > 1) G.flags['ev_inter_' + q.id] = true; // 이어하기에서는 막간을 다시 보이지 않는다
      const w = RW.world = new RW.World(G, { seed: Date.now() >>> 0, storage: RW.Slots.at(store, this.slot) }); RW.screen = 'game'; input.clear(); this.lastMap = null; w.enter(G.map, spawn, { quiet }); if (quiet) RW.resumeMap(w); this.flush(); },
    unpause() { ui.close(); RW.screen = 'game'; input.clear(); },
    // 지금 흘러야 할 곡
    tune(w) { const bs = RW.BattleView && RW.BattleView.tune(w); if (bs !== null && bs !== undefined && bs !== false) return bs; if (w.battle) return w.battle.music || 'battle'; if (this.song !== null && this.song !== undefined) return this.song || null; const base = w.map.music, alone = base === 'forest' && w.flag('acid_left') && !w.flag('acid_repaired') ? 'alone' : base; this.fight = w.robots().some(e => e.aggro && !e.repaired && !e.broken && !(RW.Robots.get(e.id).soil) && !(RW.Robots.get(e.id).calm) && RW.U.dist(e, w.player) < 300) && !w.script ? 3 : Math.max(0, (this.fight || 0) - DT); return this.fight > 0 && !w.map.def.noSave ? 'battle' : alone; },
    flush() { const w = RW.world; if (!w) return; const ev = w.events; w.events = []; for (const e of ev) { if (e.sfx) { A.sfx(e.sfx, e); const a = ACTS[e.sfx]; if (a && w.mode === 'play' && !w.player.moving) R.pose(a); } else if (e.toast) ui.toast(e.toast, e.icon); else if (e.map && e.same) R.setMap(w.map, true); else if (e.map) { const q = RW.interludeFor && RW.interludeFor(w.map.id, w.G.flags); if (q) { w.G.flags['ev_inter_' + q.id] = true; RW.screen = 'prologue'; ui.interlude(q, w.G, () => { RW.screen = 'game'; }); } this.song = null; this.fight = 0; R.setMap(w.map); if (this.lastMap !== e.map) { const o = RW.Objective && !w.G.flags.section1_done && w.flag('got_gear') ? RW.Objective(w.G) : ''; if (w.G.flags.ev_wake && !(w.map.id === 'home_bio' && w.flag('ev_supper_on') && !w.flag('ev_bio_supper'))) ui.place(w.map.name, o); this.lastMap = e.map; } } else if ('music' in e) this.song = e.music || ''; else if (e.chapterEnd || e.ending) { RW.screen = 'pause'; ui.sectionEnd(e); } else if (RW.BattleView && RW.BattleView.active(w)) RW.BattleView.event(e, w); else R.fx.event(e, w); } },
  };
  const ui = new RW.GameUI(root, app); RW.app = app; RW.renderer = R;
  const P = RW.PixelScreen; P.start(canvas, root);
  const fit = () => { const TC = RW.Touch, q = TC?.on ? TC.viewport() : { w: g.innerWidth, h: g.innerHeight }, dpr = g.devicePixelRatio || 1, f = RW.View.grid(q.w, q.h, dpr); stage.style.width = f.w + 'px'; stage.style.height = f.h + 'px'; root.style.transform = `scale(${f.k})`; P.fit(f.k); const height = g.visualViewport?.height ?? g.innerHeight, width = g.visualViewport?.width ?? g.innerWidth;
    ui.mobileReader(Boolean(TC?.on && height > width), Math.max(64, Math.min(stage.offsetTop + f.h + 8, height - 240))); };
  g.addEventListener('resize', fit); g.visualViewport?.addEventListener('resize', fit); g.visualViewport?.addEventListener('scroll', fit); g.addEventListener('orientationchange', () => setTimeout(fit, 300)); fit(); input.onKey = () => A.unlock(); g.addEventListener('pointerdown', () => A.unlock()); g.addEventListener('pointerup', () => A.unlock());

  let wait = {}, last = 0, acc = 0, frames = 0, fpsT = 0;
  function frame(now) {
    RW.PixelContract.check(); // 도트 규칙을 어긴 적이 있으면 여기서 멈추고 다음 장면을 부르지 않는다
    requestAnimationFrame(frame); const dt = Math.min(.1, (now - last) / 1000 || 0); last = now; frames++; fpsT += dt; if (fpsT >= 1) { R.fps = Math.round(frames / fpsT); frames = 0; fpsT = 0; }
    if (input.pressed.includes('mute')) { input.pressed = input.pressed.filter(k => k !== 'mute'); app.opt.muted = !app.opt.muted; app.applyOpt(); ui.toast(app.opt.muted ? '소리를 껐다.' : '소리를 켰다.'); }
    const w = RW.world;
    // 전투에서는 지금 마주 보는 배우만, 휴대폰 탐험에서는 맵 그림을 기다린다.
    if (w && RW.screen === 'game' && (w.battle || RW.LITE)) {
      const encounter = w.battle?.foe || null;
      if (wait.map !== w.map || wait.encounter !== encounter) {
        wait = { map: w.map, encounter, t: encounter ? 3 : 6, n: 3 };
      }
      const loading = wait.t > 0 && (encounter ? !RW.BattleView.prepare(w) : RW.Img.pending() > 0);
      wait.on = wait.t > 0 && (wait.n-- > 0 || loading);
      if (wait.on) { wait.t -= dt; acc = 0; } else wait.t = 0;
      ui.waiting(wait.on && wait.t < (encounter ? 2.7 : 5.7));
    } else if (wait.on) { wait.on = false; ui.waiting(false); }
    if (RW.screen === 'game' && w && !wait.on) {
      if (w.mode === 'dead') { if (w.holdDead === undefined && !RW.autoplay) w.holdDead = true; } else w.holdDead = undefined;
      acc += dt; let n = 0; while (acc >= DT && n++ < 7) { acc -= DT; if (input.pressed.includes('cancel') && w.mode === 'play' && !w.dialogue && !w.menu && !w.script && !w.fading) { input.clear(); acc = 0; RW.screen = 'pause'; ui.pause(w); app.sfx('ui_open'); break; } w.step(RW.BagView.keys(input.take(), w, app.sfx)); app.flush(); if (RW.screen !== 'game') break; }
      if (acc > DT * 2) acc = 0; A.slow(w.slowT > 0); A.duck(!!w.dialogue); const t = app.tune(w); if (t) A.music(t); else A.stopMusic();
    } else if (wait.on && RW.screen === 'game') { /* 기다린다 */ } else { acc = 0; const pr = input.take().pressed; if (ui.modal) ui.modalKeys(pr); else if (RW.screen === 'title' && ui.titleKeys) ui.titleKeys(pr); else if (RW.screen === 'prologue') ui.proStep(dt, pr); }
    if (RW.world && (RW.screen === 'game' || RW.screen === 'pause')) { R.draw(RW.world, RW.screen === 'pause' ? 0 : dt); ui.update(RW.world, dt); P.show(R.out); } else P.show(null);
  }
  let ready = false; const fonts = RW.PixelText.load().then(() => (function loading() { if (ready) return; P.show(null); requestAnimationFrame(loading); })());
  const need = new Set(); for (const T of RW.LITE ? [RW.SPRITES, RW.FX] : [RW.SPRITES, RW.PROPS, RW.PORTRAITS, RW.FX]) for (const d of Object.values(T)) if (!/s2plus/.test(d.src)) need.add(d.src); need.add(RW.UI.src).add(RW.TILES.src); if (!RW.LITE) for (const s of Object.values(RW.TILES.sheetOf || {})) need.add(s); for (const s of Object.values(RW.SCENES)) need.add(s); if (!RW.LITE) for (const m of Object.values(RW.MAPS)) if (m.bg) need.add(m.bg); for (const p of ['planet', 'workshop', 'factory', 'revolt']) need.add(`assets/prologue_${p}.png`); need.add('assets/opening_cutscene.png');
  for (const q of [RW.UI.src, RW.TILES.src, RW.BATTLE_UI && RW.BATTLE_UI.src, RW.SPRITES.aaron && RW.SPRITES.aaron.src]) if (q) RW.Img.pin(q);
  Promise.all([RW.Img.load([...need], (n, all) => ui.progress(n, all)), fonts]).then(() => { app.applyOpt(); if (ui.loaded(RW.Img.failed)) app.toTitle(); ready = true; requestAnimationFrame(frame); });
  // 주소에 ?debug가 있을 때만 상태를 바꿀 수 있다
  if (DEBUG) RW.debug.go = (map, spawn, flags = {}, items = {}) => { ui.hideTitle(); ui.close(); if (ui.pr) { ui.pr.done = () => {}; ui.endPro(); } const G = RW.State.newGame(); Object.assign(G.flags, { ev_wake: true }, flags); for (const [k, n] of Object.entries(items)) RW.State.addItem(G, k, n); G.weapon = G.items.wrench ? 'wrench' : null; G.map = map; app.start(G, spawn, true); };
})(globalThis);
