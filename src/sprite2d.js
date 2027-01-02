// 아틀라스의 한 칸을 선택하고 게임의 논리 픽셀에 배치한다.
// 이동과 카메라 계산은 호출자가 맡고, 이곳은 프레임·발 기준점·그려진 위치만 다룬다.
(function (g) {
  'use strict';
  const RW = g.RW, turn = Math.PI / 12, tintLayers = new WeakMap();
  const P = RW.Sprite2D = {
    cell(atlas, row, column) {
      const [w, h] = atlas.cell, [ax, ay] = atlas.anchor;
      return { src: atlas.src, sx: column * w, sy: row * h, w, h, ax, ay, frame: column };
    },
    place(frame, x, y, { scale = 1, scaleY = scale, angle = 0, pivot = 0 } = {}) {
      const X = Math.round(x), Y = Math.round(y);
      const w = Math.max(1, Math.round(frame.w * Math.min(1, scale)));
      const h = Math.max(1, Math.round(frame.h * Math.min(1, scaleY)));
      const ax = Math.round(frame.ax * w / frame.w), ay = Math.round(frame.ay * h / frame.h);
      const rotation = Math.round(angle / turn) * turn;
      return { x: X - ax, y: Y - ay, w, h, rotation, cx: X, cy: Y - Math.round(pivot) };
    },
    point(rect, [u, v]) {
      const x = rect.x + rect.w * u, y = rect.y + rect.h * v;
      if (!rect.rotation) return { x: Math.round(x), y: Math.round(y) };
      const dx = x - rect.cx, dy = y - rect.cy, cos = Math.cos(rect.rotation), sin = Math.sin(rect.rotation);
      return { x: Math.round(rect.cx + dx * cos - dy * sin), y: Math.round(rect.cy + dx * sin + dy * cos) };
    },
    draw(b, frame, rect, { opacity, flash = 0, color = '#fff', sink = 0 } = {}) {
      const image = RW.Img.get(frame.src);
      if (!image) return false;
      const { w, h } = frame;
      let x = rect.x, y = rect.y, sx = frame.sx, sy = frame.sy, source = image;
      if (![sx, sy, w, h].every(Number.isInteger) || sx < 0 || sy < 0 || w < 1 || h < 1 ||
          sx + w > image.width || sy + h > image.height) {
        RW.PixelContract.fail('SPRITE_CELL', frame.src + '의 프레임이 그림 범위를 벗어났습니다.');
      }
      if (flash > 0) {
        let layer = tintLayers.get(b);
        if (!layer || layer.canvas.width < w || layer.canvas.height < h) {
          layer = RW.Pixel.canvas(w, h);
          tintLayers.set(b, layer);
        }
        layer.globalCompositeOperation = 'source-over';
        layer.globalAlpha = 1;
        layer.clearRect(0, 0, w, h);
        layer.drawImage(image, sx, sy, w, h, 0, 0, w, h);
        layer.globalCompositeOperation = 'source-atop';
        layer.globalAlpha = Math.min(1, flash);
        layer.fillStyle = color;
        layer.fillRect(0, 0, w, h);
        source = layer.canvas;
        sx = sy = 0;
      }
      const saved = opacity !== undefined || rect.rotation;
      if (saved) b.save();
      if (opacity !== undefined) b.globalAlpha = opacity;
      if (rect.rotation) {
        b.translate(rect.cx, rect.cy);
        b.rotate(rect.rotation);
        x -= rect.cx;
        y -= rect.cy;
      }
      if (sink && !rect.rotation && rect.w === w && rect.h === h) {
        const cut = Math.round(frame.ay * .72);
        b.drawImage(source, sx, sy + cut, w, h - cut, x, y + cut, w, h - cut);
        b.drawImage(source, sx, sy, w, cut, x, y + Math.round(sink), w, cut);
      } else b.drawImage(source, sx, sy, w, h, x, y, rect.w, rect.h);
      if (saved) b.restore();
      return true;
    }
  };
})(globalThis);

