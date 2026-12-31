// 키 입력. 한글 입력 상태에서도 같게 움직이도록 글자가 아니라 자판 위치(event.code)를 본다.
(function (g) {
  'use strict';
  const RW = g.RW = g.RW || {};
  const KEYS = {
    ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
    KeyJ: 'attack', KeyK: 'guard', Space: 'space', KeyE: 'act', Enter: 'act', NumpadEnter: 'act', KeyQ: 'slow', KeyH: 'heal', Tab: 'menu', KeyI: 'menu',
    KeyF: 'save', Escape: 'cancel', KeyL: 'tool', KeyR: 'nexttool', KeyM: 'mute',
  };
  for (let i = 1; i <= 9; i++) KEYS['Digit' + i] = KEYS['Numpad' + i] = 'choice' + i;
  const DIRS = new Set(['up', 'down', 'left', 'right']);
  class Input {
    constructor() { this.codes = new Set(); this.pressed = []; }
    // 이 키를 게임이 쓰면 true(브라우저 기본 동작을 막는다)
    down(code, repeat) { const k = KEYS[code]; if (!k) return false; if (!repeat || DIRS.has(k)) this.pressed.push(k); this.codes.add(code); return true; }
    up(code) { this.codes.delete(code); }
    clear() { this.codes.clear(); this.pressed = []; }
    push(k) { this.pressed.push(k); }
    get held() { const h = {}; for (const c of this.codes) h[KEYS[c]] = true; return h; }
    // 시뮬레이션 한 걸음이 가져갈 입력. '눌린 순간'은 한 번만 전달한다
    take() { const r = { held: this.held, pressed: this.pressed }; this.pressed = []; return r; }
    attach(win) {
      win.addEventListener('keydown', e => { if (e.ctrlKey || e.altKey || e.metaKey) return; if (this.down(e.code, e.repeat)) e.preventDefault(); if (this.onKey) this.onKey(); });
      win.addEventListener('keyup', e => this.up(e.code));
      win.addEventListener('blur', () => this.clear());
      win.document.addEventListener('visibilitychange', () => this.clear());
      return this;
    }
  }
  Input.KEYS = KEYS; RW.Input = Input;
  if (typeof module !== 'undefined') module.exports = Input;
})(globalThis);
