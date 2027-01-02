// 도트 글자: 글꼴을 정해진 크기로만 찍고, 반투명 가장자리를 없앤 점으로 바꾼다. 게임 안의 모든 글이 여기를 지난다.
// 글꼴은 도트 글꼴 갈무리(assets/fonts, SIL OFL 1.1). 크기마다 한 벌이라 12·24px은 Galmuri11, 15·30px은 Galmuri14다. 짝이 어긋나면 에러다.
// 창의 글은 style.css의 --pixel-12, --pixel-15를 쓴다. 갈무리에 없는 글자만 뒤의 글꼴로 넘어간다.
(function (g) {
  'use strict';
  const RW = g.RW, doc = g.document;
  const REST = ',Gulim,"굴림","Apple SD Gothic Neo","Noto Sans KR",sans-serif';
  const FACES = [['Galmuri11', 12], ['Galmuri14', 15]].map(([name, px]) => ({ px, name, family: name + REST, src: `assets/fonts/${name}.woff2`, cut: 180 }));
  const SIZES = FACES.flatMap(f => [1, 2].map(k => ({ px: f.px * k, k, f }))).sort((a, b) => a.px - b.px); // 12 15 24 30
  const MIN = 9, glyphs = new Map(), lines = new Map();
  let pen = null;
  const scratch = () => {
    if (!pen) { const c = doc.createElement('canvas'); c.width = c.height = 48; pen = c.getContext('2d', { willReadFrequently: true }); pen.textBaseline = 'alphabetic'; }
    return pen;
  };
  const near = px => SIZES.reduce((a, s) => Math.abs(s.px - px) < Math.abs(a.px - px) ? s : a);
  function metrics(f) {
    if (f.ascent === undefined) { const c = scratch(); c.font = `${f.px}px ${f.family}`; const m = c.measureText('가'); f.ascent = m.fontBoundingBoxAscent; f.descent = m.fontBoundingBoxDescent; }
    return f;
  }
  // 글자 하나 → 가로 점줄 [x, y, 길이]와 다음 글자까지의 너비
  function glyph(f, ch) {
    const key = f.px + ch; let q = glyphs.get(key);
    if (q) return q;
    const c = scratch(), base = 32, runs = [];
    c.font = `${f.px}px ${f.family}`; c.clearRect(0, 0, 48, 48); c.fillStyle = '#fff';
    const w = Math.max(1, Math.round(c.measureText(ch).width));
    if (ch.trim()) {
      c.fillText(ch, 8, base);
      const d = c.getImageData(0, 0, 48, 48).data;
      for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) {
        if (d[(y * 48 + x) * 4 + 3] < f.cut) continue;
        const x0 = x; while (x < 48 && d[(y * 48 + x) * 4 + 3] >= f.cut) x++;
        runs.push([x0 - 8, y - base, x - x0]);
      }
    }
    q = { w, runs }; glyphs.set(key, q); return q;
  }
  const T = RW.PixelText = {
    // 글꼴을 받은 뒤에야 글을 찍는다. 끝내 못 받으면 다른 글꼴로 얼버무리지 않고 멈춘다
    async load() {
      const one = async (f, n = 1) => { try { const q = new g.FontFace(f.name, `url("${f.src}${n > 1 ? '?r=' + n : ''}")`); await q.load(); doc.fonts.add(q); } catch (e) { if (n < 3) { await new Promise(r => setTimeout(r, 500 * n)); return one(f, n + 1); } RW.PixelContract.fail('FONT', `도트 글꼴 ${f.src}을 받지 못했습니다.`); } };
      await Promise.all(FACES.map(f => one(f))); glyphs.clear(); lines.clear(); for (const f of FACES) f.ascent = undefined; T.ready = true;
    },
    ready: false, face: px => near(px).f.name,
    sizes: SIZES.map(s => s.px), near,
    metrics: px => { const s = near(px), f = metrics(s.f); return { ascent: f.ascent * s.k, descent: f.descent * s.k, px: s.px }; },
    width(text, px, space = 0) { const s = near(px); let w = 0; for (const ch of text) w += glyph(s.f, ch).w * s.k + space; return Math.round(w); },
    // 한 줄을 한 색으로 찍은 작은 장. grow는 둘레에 두르는 테의 굵기
    line(text, px, color, space = 0, grow = 0) {
      const key = [px, color, space, grow, text].join('|'); let q = lines.get(key);
      if (q) { lines.delete(key); lines.set(key, q); return q; }
      const s = near(px), m = T.metrics(px), pad = grow + 2, up = Math.ceil(m.ascent) + pad, c = RW.Pixel.canvas(Math.max(1, T.width(text, px, space)) + pad * 2 + s.px, up + Math.ceil(m.descent) + pad);
      c.fillStyle = color;
      let x = pad;
      for (const ch of text) {
        const a = glyph(s.f, ch);
        for (const [rx, ry, n] of a.runs) c.fillRect(Math.round(x) + rx * s.k - grow, up + ry * s.k - grow, n * s.k + grow * 2, s.k + grow * 2);
        x += a.w * s.k + space;
      }
      q = { canvas: c.canvas, pad, up }; lines.set(key, q);
      if (lines.size > 500) lines.delete(lines.keys().next().value);
      return q;
    },
    // 캔버스 글꼴 문자열에서 크기. 너무 작은 글은 도트로 읽을 수 없으므로 에러다
    parse(font, scale = 1) {
      const px = Number((/(\d+(?:\.\d+)?)px/.exec(font) || [])[1]) * scale;
      if (!(px >= MIN)) RW.PixelContract.fail('TEXT_SIZE', `${Math.round(px * 10) / 10}px 글은 도트로 읽을 수 없습니다. 글 대신 그림으로 그리세요.`);
      return near(px).px;
    },
  };
})(globalThis);
