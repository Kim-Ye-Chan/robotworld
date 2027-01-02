// 도트 계약: 화면에 나갈 수 있는 길은 640×360 한 장뿐이다. 그 길을 벗어난 그림이나 글이 나타나면 게임이 에러로 멈춘다.
// 예외 목록은 없다. 새 화면, 새 효과, 새 글도 같은 검사를 지난다. 그리는 도구는 pixel_canvas.js, 글자는 pixel_text.js, 창은 pixel_dom.js에 있다.
(function (g) {
  'use strict';
  const RW = g.RW = g.RW || {}, doc = g.document, W = 640, H = 360;
  const displays = new Map(); // 화면에 보이는 캔버스 → {c, present한 적이 있는가}
  const painted = new Set(); // 도트로 옮겨 그려지는 창의 뿌리. 자기 모습은 투명해야 한다
  let lastError = null, onStop = null;

  class PixelError extends Error {
    constructor(faults) {
      super(faults.map(f => f.code + ' ' + f.detail).join(' | '));
      this.name = 'PixelContractError';
      this.faults = faults;
    }
  }
  const label = el => (el.id ? '#' + el.id : el.localName + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().replace(/\s+/g, '.') : ''));

  // 첫 위반을 기록하고 던진다. 누가 이 에러를 삼켜도 다음 장면에서 다시 멈춘다
  function fail(code, detail) {
    if (!lastError) {
      lastError = new PixelError([{ code, detail }]);
      RW.screen = 'error';
      if (doc) {
        doc.documentElement.dataset.pixelError = code;
        doc.title = '로봇월드 도트 규칙 위반 · ' + code;
      }
      if (onStop) onStop(lastError);
    }
    throw lastError;
  }

  // 화면에 보이는 캔버스를 잠근다. 직접 그릴 수 없고, 공통 도구가 만든 같은 크기의 장만 받는다
  function display(canvas) {
    if (displays.has(canvas)) fail('DISPLAY', '이미 연결한 화면입니다.');
    const c = canvas.getContext('2d'), entry = { presented: false };
    displays.set(canvas, entry);
    Object.defineProperty(canvas, 'getContext', { value: () => fail('DISPLAY_ROUTE', label(canvas) + '에는 직접 그릴 수 없습니다.') });
    return Object.freeze({
      canvas,
      present(frame) {
        if (lastError) throw lastError;
        const source = RW.Pixel.owned(frame && frame.canvas);
        if (!source || source.width !== canvas.width || source.height !== canvas.height) {
          fail('FRAME_SOURCE', '공통 도트 도구가 만든 같은 크기의 장이 필요합니다.');
        }
        c.globalCompositeOperation = 'copy';
        c.imageSmoothingEnabled = false;
        c.drawImage(source, 0, 0);
        entry.presented = true;
      },
    });
  }

  const PLAIN = ['filter', 'backdropFilter', 'maskImage', 'clipPath', 'boxShadow', 'backgroundImage', 'transform'];
  // 문서에 도트 화면 말고 보이는 것이 있는지 본다
  function audit() {
    const view = doc.getElementById('view');
    if (!displays.has(view) || view.width !== W || view.height !== H) fail('DISPLAY', '게임 화면은 잠긴 640×360 캔버스여야 합니다.');
    const look = (el, inside) => {
      if (/^(script|style|link|template|noscript)$/.test(el.localName)) return;
      const s = g.getComputedStyle(el);
      if (s.display === 'none') return;
      if (displays.has(el)) {
        if (s.imageRendering !== 'pixelated') fail('DISPLAY_SAMPLING', label(el) + '을 부드럽게 늘리고 있습니다.');
        for (const k of PLAIN) if (s[k] && s[k] !== 'none') fail('DOM_STYLE', label(el) + '에 ' + k + '를 쓸 수 없습니다.');
        return;
      }
      if (painted.has(el)) {
        if (Number(s.opacity) !== 0) fail('DOM_SURFACE', label(el) + '이 도트 화면 밖에서 보입니다.');
        return;
      }
      if (el.id === 'stage' && !inside) {
        for (const k of PLAIN) if (s[k] && s[k] !== 'none') fail('DOM_STYLE', '#stage에 ' + k + '를 쓸 수 없습니다.');
        for (const child of el.childNodes) {
          if (child.nodeType === 3 && child.data.trim()) fail('DOM_TEXT', '#stage: ' + child.data.trim().slice(0, 60));
          if (child.nodeType === 1) look(child, true);
        }
        return;
      }
      fail('DOM_SURFACE', label(el) + '은 도트 화면 밖에서 그려집니다.');
    };
    for (const n of doc.body.childNodes) {
      if (n.nodeType === 3 && n.data.trim()) fail('DOM_TEXT', 'body: ' + n.data.trim().slice(0, 60));
      if (n.nodeType === 1) look(n, false);
    }
  }

  RW.PixelContract = Object.freeze({
    W, H, PixelError, fail, display, audit,
    paint: el => painted.add(el),
    onStop: fn => { onStop = fn; },
    check() { if (lastError) throw lastError; },
    presented: canvas => displays.get(canvas)?.presented === true,
    get error() { return lastError; },
  });
})(globalThis);
