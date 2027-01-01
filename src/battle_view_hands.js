// 수리 장면: 기체의 고장 부위, 그 부위에 맞는 공구, 입력에 따른 움직임을 그린다.
(function (g) {
  'use strict';
  const RW = g.RW, U = RW.U, PI = Math.PI, VW = 640;
  const DIR = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

  const insetParts = { chaiplan: 'pin', chaicar: 'gearbox', burner: 'valve', dicker: 'drum', spanner: 'leg', toyrup: 'key', construp: 'axis', log: 'lid', power_log: 'lid', parron: 'gear', rescued: 'claw', dolphit: 'fin', jener: 'vent', flyin: 'gauge' };

  class RepairView {
    constructor() { this.k = this.p = this.press = 0; this.last = null; }
    step(r, dt) {
      this.k = U.approach(this.k, r ? 1 : 0, dt * 4.5);
      if (!r) { this.last = null; return; }
      if (this.last !== r.need) { this.last = r.need; this.p = 0; this.press = 0; }
      this.p = U.approach(this.p, r.prog, dt * 5);
      this.press = U.approach(this.press, r.active || r.completeT ? 1 : 0, dt * 8);
    }
    inset(b, V, r) {
      const robot = V.B.foe.id;
      const w = RW.LITE ? 270 : 248, h = Math.round(w * .55);
      const x = VW - w - 16, y = RW.LITE ? 65 : 61;
      b.save(); b.globalAlpha = this.k; b.imageSmoothingEnabled = false;
      b.fillStyle = '#172031'; b.fillRect(x - 3, y - 3, w + 6, h + 6);
      b.fillStyle = '#a1b6c8'; b.fillRect(x - 1, y - 1, w + 2, h + 2);
      b.beginPath(); b.rect(x, y, w, h); b.clip();
      b.translate(x, y); b.scale(w / 128, h / 70);
      if (insetParts[robot] !== r.part) this.toolInset(b, V, r);
      else if (robot === 'chaiplan') this.chaiplanInset(b, r);
      else if (robot === 'burner') this.burnerInset(b, r);
      else if (robot === 'chaicar') this.chaicarInset(b, r);
      else if (robot === 'spanner') this.spannerInset(b, r);
      else if (robot === 'jener') this.jenerInset(b, V, r);
      else if (robot === 'rescued') this.rescuedInset(b, r);
      else if (robot === 'flyin') this.flyinInset(b, V, r);
      else if (robot === 'log' || robot === 'power_log') this.logInset(b, r);
      else this.partInset(b, V, r);
      b.restore();
    }
    chaiplanInset(b, r) {
      const s = RW.SPRITES.chaiplan, image = RW.Img.get(s.src);
      b.fillStyle = '#536d89'; b.fillRect(0, 0, 128, 70);
      b.fillStyle = '#617f9b'; b.fillRect(0, 0, 128, 17);
      b.fillStyle = '#435b75'; b.fillRect(0, 57, 128, 13);
      if (image) {
        const [sw, sh] = s.cell, row = s.rows.right * sh;
        // 같은 옆모습 도트에서 세로로 꼬리 주위만 가까이 잡는다.
        b.drawImage(image, sw + 17, row + 18, 45, 41, 37, -4, 90, 82);
      }

      const moving = r.need.kind === 'pull';
      const progress = this.p;
      const socketX = 60, socketY = 38;
      const pinX = socketX - 16 - Math.round(progress * 19);
      b.fillStyle = '#1b2334'; b.fillRect(socketX - 2, socketY - 2, 6, 5);
      b.fillStyle = '#c5974f'; b.fillRect(socketX + 2, socketY - 2, 2, 5);
      if (moving) {
        b.fillStyle = '#352a2f'; b.fillRect(pinX - 2, socketY - 2, 19, 5);
        b.fillStyle = '#a37446'; b.fillRect(pinX, socketY - 1, 17, 3);
        b.fillStyle = '#d7b475'; b.fillRect(pinX + 2, socketY - 1, 12, 1);
        b.fillStyle = '#734737'; b.fillRect(pinX + 4, socketY + 1, 3, 1); b.fillRect(pinX + 9, socketY, 2, 1);
        this.insetPliers(b, pinX, socketY);
      } else {
        this.chaiplanWing(b, socketX, socketY, progress);
      }
    }
    spannerInset(b, r) {
      const p = this.p, pull = r.need.kind === 'pull', splint = r.need.kind === 'turn';
      const lift = Math.round((splint ? 1 : pull ? p : 0) * 14);
      const tip = { x: 78 - Math.round(lift * .5), y: 53 - lift };
      const knee = { x: 64, y: 26 - Math.round(lift * .24) };
      b.fillStyle = '#4d4b5a'; b.fillRect(0, 0, 128, 70);
      b.fillStyle = '#3c3846'; b.fillRect(0, 46, 128, 24);
      b.fillStyle = '#706270'; b.fillRect(0, 46, 128, 2);
      const limb = (width, color, offset) => {
        b.strokeStyle = color; b.lineWidth = width; b.lineJoin = "bevel"; b.lineCap = "square";
        b.beginPath(); b.moveTo(33, 3 + offset); b.lineTo(knee.x, knee.y + offset); b.lineTo(tip.x, tip.y + offset); b.stroke();
      };
      limb(10, '#272935', 1); limb(6, '#7f8f9d', 0); limb(2, '#a5b7c0', -2);
      b.fillStyle = '#39414b'; b.fillRect(knee.x - 5, knee.y - 5, 11, 11);
      b.fillStyle = '#b6b4a5'; b.fillRect(knee.x - 3, knee.y - 3, 7, 7);
      b.fillStyle = '#55454a'; b.fillRect(22, 55, 91, 8);
      b.fillStyle = '#7a6256'; b.fillRect(22, 53, 44, 4); b.fillRect(83, 53, 30, 4);
      b.fillStyle = '#272a38'; b.fillRect(66, 55, 17, 7);
      if (splint) {
        b.fillStyle = '#4b3638'; b.fillRect(tip.x - 3, tip.y - 14, 18, 5);
        b.fillStyle = '#a58b70'; b.fillRect(tip.x - 2, tip.y - 13, 17, 3);
        this.gear(b, tip.x + 3, tip.y - 11, 3, p * PI * 7);
      }
    }
    cropPart(b, V, r) {
      const f = V.foeCell, p = RW.Battle.part(V.B, r.part), img = f && RW.Img.get(f.src);
      b.fillStyle = '#565262'; b.fillRect(0, 0, 128, 70);
      b.fillStyle = '#414454'; b.fillRect(0, 56, 128, 14);
      if (!img || !p) return;
      const [x,y] = RW.BVActors.partUV(f, p);
      const width = Math.round(f.w * .55), height = Math.round(width * 70 / 128);
      const sx = U.clamp(Math.round(f.w * x - width / 2), 0, f.w - width);
      const sy = U.clamp(Math.round(f.h * y - height / 2), 0, f.h - height);
      b.drawImage(img, f.sx + sx, f.sy + sy, width, height, 0, 0, 128, 70);
    }
    jenerInset(b, V, r) {
      const n = r.need, p = this.p;
      if (n.kind === 'time') {
        b.fillStyle = '#434657'; b.fillRect(0, 0, 128, 70);
        b.fillStyle = '#6f6a69'; b.fillRect(0, 40, 128, 30);
        b.fillStyle = '#554f54'; b.fillRect(0, 57, 128, 13);
        const hero = RW.SPRITES.aaron, img = RW.Img.get(hero.src);
        if (img) b.drawImage(img, hero.cell[0] + 26, 20, 45, 65, 43, 4, 43, 62);
        const distance = Math.abs((r.mark ?? 0) - (n.at ?? .5));
        const lock = distance < (n.zone ?? .24) / 2 || r.completeT > 0;
        b.strokeStyle = lock ? '#acbaaa' : '#c9635b'; b.lineWidth = 2;
        const x = 31 + Math.round(distance * 13), y = 9 + Math.round(distance * 4);
        for (const [dx, dy] of [[0, 0], [54, 0], [0, 48], [54, 48]]) {
          b.fillStyle = b.strokeStyle; b.fillRect(x + dx, y + dy, 9, 2);
          b.fillRect(x + dx + (dx ? 7 : 0), y + dy - (dy ? 5 : 0), 2, 7);
        }
        return;
      }
      b.fillStyle = '#514b59'; b.fillRect(0, 0, 128, 70);
      const s = RW.SPRITES.jener, img = RW.Img.get(s.src);
      if (img) b.drawImage(img, s.cell[0] + 25, 23, 49, 35, 12, 0, 98, 70);
      b.fillStyle = '#242b3b'; b.fillRect(69, 31, 36, 29);
      b.fillStyle = '#585361'; b.fillRect(70, 21, 32, 36);
      b.fillStyle = '#382b36'; b.fillRect(75, 25, 23, 28);
      const heat = n.kind === 'hold' ? 1 - p : 0;
      for (let i = 0; i < 5; i++) {
        b.fillStyle = 'rgb(' + Math.round(96 + heat * 112) + ',' + Math.round(83 - heat * 24) + ',75)';
        b.fillRect(77, 27 + i * 5, 20, 2);
      }
      if (n.kind === 'hold') {
        const x = 110 - Math.round(this.press * 24);
        b.fillStyle = '#726a65'; b.fillRect(x - 8, 28, 22, 23);
        b.fillStyle = '#c5b394'; b.fillRect(x - 9, 26, 20, 21);
        b.fillStyle = '#e5d5b6'; b.fillRect(x - 7, 27, 15, 3);
        b.fillStyle = '#87899a'; b.fillRect(x - 4, 32, 11, 10);
        if (this.press > .3) for (let i = 0; i < 6; i++) {
          const lift = (Math.floor(r.t * 20) + i * 5) % 23;
          b.fillStyle = i % 2 ? '#b3bac0' : '#d1cdbe';
          b.fillRect(81 + (i * 3) % 11 - Math.round(lift / 3), 25 - lift, 3, 2);
        }
      }
      if (n.kind === 'turn') {
        this.gear(b, 65, 34, 5, -p * 6 * PI);
        b.save(); b.translate(64, 34); b.scale(.32, .32);
        this.tool(b, r, 0, 0, .38 + Math.sin(p * 6 * PI) * .15, 'screwdriver'); b.restore();
      }
      if (n.kind === 'push') {
        const y = 7 + Math.round(p * 17);
        b.fillStyle = '#2f3040'; b.fillRect(75, y, 26, 24);
        b.fillStyle = '#8a8591'; b.fillRect(77, y + 2, 22, 20);
        b.fillStyle = '#b6adb1'; b.fillRect(78, y + 3, 19, 2);
        b.fillStyle = '#52515e'; b.fillRect(81, y + 16, 14, 2);
      }
    }
    flyinInset(b, V, r) {
      const n = r.need, p = this.p;
      if (n.kind === 'hold') {
        const hero = RW.SPRITES.aaron_field, guide = RW.SPRITES.flyin;
        const imA = RW.Img.get(hero.src), imF = RW.Img.get(guide.src);
        if (imA && imF) {
          b.fillStyle = '#506683'; b.fillRect(0, 0, 128, 70);
          b.fillStyle = '#657b96'; b.fillRect(0, 3, 128, 23);
          b.fillStyle = '#3b5069'; b.fillRect(0, 59, 128, 11);
          b.fillStyle = '#9e8b79'; b.fillRect(0, 52, 128, 3);
          const reach = Math.round(p * 6), tremor = Math.round((1 - p) * Math.sin(r.t * 42) * 2);
          b.drawImage(imA, 3 * hero.cell[0] + 26, hero.rows.open_right * hero.cell[1] + 20,
            52, 52, 13 + reach, 15, 59, 59);
          b.drawImage(imF, 26, guide.rows.act_left * guide.cell[1] + 19,
            61, 68, 63 - reach + tremor, 3, 59, 66);
          return;
        }
      }
      this.cropPart(b, V, r);
      b.save(); b.translate(72, 34);
      const disc = (radius, color) => {
        b.fillStyle = color; b.beginPath(); b.arc(0, 0, radius, 0, PI * 2); b.fill();
      };
      disc(30, '#303344'); disc(27, '#948777'); disc(24, '#ddd2aa'); disc(20, '#e8dec1');
      b.fillStyle = '#5c5360'; b.font = '6px sans-serif'; b.textAlign = 'center';
      for (const [i, label] of ['0', '40', '80', '120'].entries()) {
        const a = PI * (1.06 + i * .29), x = Math.cos(a), y = Math.sin(a);
        b.fillRect(Math.round(x * 19), Math.round(y * 19), 2, 2);
        b.fillText(label, Math.round(x * 13), Math.round(y * 13) + 3);
      }
      const phase = n.kind === 'time' ? (r.completeT ? 1 : r.mark ?? 0) : 0;
      const a = PI * (1.06 + phase * .87), ax = Math.round(Math.cos(a) * 17), ay = Math.round(Math.sin(a) * 17);
      const tremor = n.kind === 'hold' ? Math.round(Math.sin(r.t * 46) * (1 - p) * 3) : 0;
      b.strokeStyle = '#a05a52'; b.lineWidth = 2;
      b.beginPath(); b.moveTo(0, 0); b.lineTo(ax, ay + tremor); b.stroke(); disc(3, '#5a5053');
      if (n.kind !== 'time' && p < .98) {
        const tipX = ax - Math.round((n.kind === 'turn' ? p : 0) * 11);
        b.strokeStyle = '#786c60'; b.lineWidth = 1;
        b.beginPath(); b.moveTo(ax + 3, ay - 3); b.lineTo(tipX - 3, ay);
        b.lineTo(tipX + 1, ay + 5); b.lineTo(ax + 4, ay + 2); b.stroke();
        if (n.kind === 'turn') this.insetPliers(b, tipX - 2, ay + 4);
      }
      b.restore();
    }
    toolInset(b, V, r) {
      this.cropPart(b, V, r);
      const n = r.need, steps = RW.HANDS?.steps[V.B.foe.id];
      const key = n.art ?? steps?.[n.sourceStep ?? r.step];
      b.save(); b.translate(64, 36); b.scale(.26, .26);
      const shake = r.slipT > 0 ? Math.sin(V.now * 60) * 12 * r.slipT : 0;
      b.translate(shake, 0);
      this[n.kind](b, r, 0, 0, key);
      b.restore();
    }
    logInset(b, r) {
      const art = RW.Img.get('assets/battle/repair_log.png');
      if (!art) return;
      b.save(); b.scale(128 / 640, 70 / 360);
      b.drawImage(art, 0, 0, 640, 360);
      this.logRepair(b, r, art);
      b.restore();
    }
    partInset(b, V, r) {
      this.cropPart(b, V, r);
      const id = V.B.foe.id, n = r.need, p = this.p;
      const shake = Math.round(Math.sin(r.t * 35) * (1 - p) * this.press * 2);
      const x = 64, y = 37;
      if (id === 'dicker') {
        b.fillStyle = '#433747'; b.fillRect(x - 14, y - 13, 28, 25);
        b.fillStyle = '#282434'; b.fillRect(x - 11, y - 10, 21, 19);
        const plug = x - (n.kind === 'push' ? Math.round(29 * (1 - p)) : 0);
        b.fillStyle = '#635145'; b.fillRect(plug - 9, y - 7, 18, 13);
        b.fillStyle = '#977958'; b.fillRect(plug - 6, y - 8, 12, 10);
        b.fillStyle = '#b8a37b'; b.fillRect(plug - 4, y - 6, 8, 2);
        if (n.kind === 'time') {
          const side = r.step % 2 ? -1 : 1;
          b.fillStyle = '#a4a9ae'; b.fillRect(x + side * 13 - 3, y - 11 - Math.round(Math.abs(r.mark - .5) * 16), 7, 7);
        } else if (n.kind === 'hold') { b.fillStyle = '#b09777'; b.fillRect(x - 15, y + 10, 30, 4); }
      } else if (id === 'parron') {
        const lifted = n.kind === 'pull' || n.kind === 'push' ? Math.round(p * 14) : n.kind === 'turn' ? 14 : 0;
        b.fillStyle = '#4f5063';
        b.fillRect(x - 7, y - 22 - lifted / 3, 14, 25);
        b.fillStyle = '#9ba9b4'; b.fillRect(x - 5, y - 19 - lifted / 3, 4, 22);
        b.fillRect(x - 9 + shake, y - lifted, 18, 6);
        b.fillStyle = '#c6c5b5'; b.fillRect(x - 6, y - lifted - 1, 11, 2);
        if (n.kind === 'turn') {
          b.fillStyle = '#8e7563'; b.fillRect(x + 5, y - 28, 6, 26);
          this.gear(b, x + 8, y - 17, 4, p * PI * 7);
        }
      } else if (id === 'toyrup') {
        b.fillStyle = '#4c4049'; b.fillRect(x - 20, y - 16, 40, 28);
        b.fillStyle = '#88684e'; b.fillRect(x - 17, y - 13, 34, 22);
        this.gear(b, x, y - 2, 10, n.kind === 'turn' ? p * PI * 4 : 0);
        const reach = n.kind === 'time' ? Math.round((r.mark - .5) * 12) : 0;
        b.fillStyle = '#dfbd78'; b.fillRect(x - 2 + reach, y - 18, 4, 30);
        b.fillRect(x - 13 + reach, y - 20, 26, 5);
      } else if (id === 'construp') {
        b.fillStyle = '#3e3541'; b.fillRect(x - 17, y - 16, 34, 31);
        b.fillStyle = '#796558'; b.fillRect(x - 15, y - 14, 30, 27);
        this.gear(b, x, y, 12, n.kind === 'turn' ? p * PI * 4 : 0);
        if (n.kind === 'pull') {
          const end = x - Math.round(p * 24);
          b.fillStyle = '#65534e'; b.fillRect(end - 5, y - 5, 11, 10); b.fillStyle = '#a68b71'; b.fillRect(end - 3, y - 5, 6, 3);
          this.insetPliers(b, end - 4, y);
        } else if (n.kind === 'time') {
          const pin = x + 19 - Math.round(p * 18);
          b.fillStyle = '#8d9ba7'; b.fillRect(pin, y - 2, 14, 4);
        }
      } else if (id === 'dolphit') {
        if (n.kind === 'pull') {
          const end = x, top = y - Math.round(p * 17);
          b.fillStyle = '#4b7158';
          for (let i = 0; i < 7; i++) b.fillRect(end + Math.round(Math.sin(i * .75) * 5), top - 9 + i * 3, 4, 5);
          this.insetPliers(b, end, top - 4);
        } else this.gear(b, x, y, 7, p * (n.n || 6) * PI * .5);
      }
    }
    rescuedInset(b, r) {
      const s = RW.SPRITES.rescued, img = RW.Img.get(s.src), n = r.need;
      b.fillStyle = '#405453'; b.fillRect(0, 0, 128, 70);
      b.fillStyle = '#33424b'; b.fillRect(0, 53, 128, 17);
      if (img) b.drawImage(img, 100 + 25, 31, 44, 32, 36, 0, 96, 70);
      const freed = n.kind !== 'pull';
      const shift = Math.round((freed ? 1 : this.p) * 18);
      const edge = 61 + shift;
      b.fillStyle = '#522c32'; b.fillRect(edge, 38, 37, 9); b.fillRect(edge + 4, 47, 28, 3);
      b.fillStyle = '#b76455'; b.fillRect(edge, 38, 36, 3);
      b.fillStyle = '#e6bc91';
      for (let i = 0; i < 6; i++) b.fillRect(edge + 4 + i * 5, 42 + (i % 2), 2, 2);
      if (!freed) {
        const tip = 54 + shift;
        b.fillStyle = '#522c32'; b.fillRect(tip, 45, 10, 7);
        b.fillStyle = '#b76455'; b.fillRect(tip + 1, 46, 8, 3);
        this.insetPliers(b, tip, 48);
      }
      else this.gear(b, 51, 46, 5, n.kind === 'turn' ? this.p * n.n * PI * .5 : (r.mark - .5) * PI);
    }
    burnerInset(b, r) {
      const s = RW.SPRITES.burner, img = RW.Img.get(s.src);
      b.fillStyle = '#53434a'; b.fillRect(0, 0, 128, 70);
      b.fillStyle = '#653f3d'; b.fillRect(0, 48, 128, 22);
      if (img) { const [w, h] = s.cell; b.drawImage(img, w + 12, s.rows.up * h + 13, w - 24, h - 17, 16, -20, 96, 105); }
      b.fillStyle = '#392f37'; b.fillRect(46, 25, 37, 28);
      b.fillStyle = '#885f54'; b.fillRect(48, 28, 33, 22);
      b.fillStyle = '#42343c'; b.fillRect(61, 27, 6, 27);
      if (r.need.art === 'burner_cloth') {
        const p = Math.round(this.p * 12);
        b.fillStyle = '#c1a98f'; b.fillRect(47 + p, 34, 22, 11); b.fillRect(48 + p, 42, 17, 8);
        b.fillStyle = '#dfc5a2'; b.fillRect(47 + p, 34, 22, 2);
        b.fillStyle = '#806a66'; b.fillRect(49 + p, 44, 16, 1);
      } else {
        b.fillStyle = '#af9b83'; b.fillRect(53, 34, 24, 10);
        b.fillStyle = '#e1dace';
        for (let i = 0; i < 7 * (1 - this.p); i++) {
          const rise = (Math.floor(r.t * 21) + i * 5) % 23;
          b.fillRect(65 + Math.round(Math.sin(i * 2.2 + r.t) * 7), 28 - rise, 2 + i % 2, 2);
        }
      }
    }
    chaicarInset(b, r) {
      const s = RW.SPRITES.chaicar_car, img = RW.Img.get(s.src);
      b.fillStyle = '#72645f'; b.fillRect(0, 0, 128, 70);
      if (img) {
        const [w, h] = s.cell;
        b.drawImage(img, w + 10, h * s.rows.down + 23, 62, 42, 4, 0, 124, 84);
      }
      const q = r.need.kind;
      b.fillStyle = '#262435'; b.fillRect(28, 13, 78, 47);
      b.fillStyle = '#798692'; b.fillRect(30, 15, 74, 43);
      b.fillStyle = '#3f4457'; b.fillRect(33, 18, 68, 37);
      b.fillStyle = '#222334'; b.fillRect(52, 22, 4, 25); b.fillRect(52, 33, 23, 4); b.fillRect(73, 26, 4, 21);
      b.fillStyle = '#dbcfaf'; b.font = '700 8px sans-serif'; b.textBaseline = 'middle';
      b.fillText('R', 44, 24); b.fillText('1', 82, 26); b.fillText('2', 82, 44);
      if (q === 'time') {
        this.gear(b, 43, 47, 6, r.mark * PI * 2);
        this.gear(b, 55, 47, 6, -r.mark * PI * 2 + .4);
      }
      const x = q === 'push' ? Math.round(54 - this.p * 14) : q === 'time' ? Math.round(54 + (r.completeT ? 1 : r.mark) * 21) : 75;
      const y = q === 'push' ? Math.round(24 + this.p * 10) : q === 'time' ? r.completeT ? 25 : 33 : 25;
      b.fillStyle = '#b0a77f'; b.fillRect(x - 1, y, 3, 8);
      b.fillStyle = '#1f2031'; b.fillRect(x - 4, y - 4, 9, 5);
      b.fillStyle = '#bd7760'; b.fillRect(x - 3, y - 4, 7, 3);
      if (q === 'turn') {
        const close = Math.round(this.p * 38), screw = 40 + close;
        b.fillStyle = '#2d3140'; b.fillRect(30, 18, 6 + close, 39);
        b.fillStyle = '#849299'; b.fillRect(31, 19, 4 + close, 37);
        this.gear(b, screw - 5, 49, 3, this.p * 7 * PI);
        b.fillStyle = '#d7c29f'; b.fillRect(screw - 7, 49, 4, 1);
      }
    }
    gear(b, x, y, size, angle) {
      b.fillStyle = '#a6b0b8'; b.fillRect(x - size + 2, y - size + 2, size * 2 - 4, size * 2 - 4);
      for (let i = 0; i < 6; i++) {
        const a = angle + i * PI / 3;
        b.fillRect(Math.round(x + Math.cos(a) * (size - 1)) - 1, Math.round(y + Math.sin(a) * (size - 1)) - 1, 3, 3);
      }
      b.fillStyle = '#40475c'; b.fillRect(x - 1, y - 1, 3, 3);
    }
    insetPliers(b, x, y) {
      // 지도용 공구와 같은 픽셀 크기에서 물리는 두 턱만 강조한다.
      b.fillStyle = '#242638';
      b.fillRect(x - 19, y + 2, 12, 5); b.fillRect(x - 16, y - 5, 11, 4);
      b.fillRect(x - 9, y - 2, 11, 6); b.fillRect(x + 1, y - 2, 3, 2);
      b.fillStyle = '#a14e43';
      b.fillRect(x - 18, y + 3, 9, 3); b.fillRect(x - 15, y - 4, 8, 2);
      b.fillStyle = '#a1aebd';
      b.fillRect(x - 8, y, 9, 2); b.fillRect(x + 1, y - 2, 2, 1);
      b.fillStyle = '#d2dce0'; b.fillRect(x - 5, y, 4, 1);
    }
    chaiplanWing(b, x, y, progress) {
      const lift = Math.round(progress * 20);
      b.fillStyle = '#242b3d'; b.beginPath(); b.moveTo(x + 3, y + 2);
      b.lineTo(x - 21, y + 15 - lift); b.lineTo(x - 28, y + 9 - lift);
      b.lineTo(x - 5, y - 4); b.closePath(); b.fill();
      b.fillStyle = '#496a9a'; b.beginPath(); b.moveTo(x, y + 1);
      b.lineTo(x - 21, y + 12 - lift); b.lineTo(x - 25, y + 8 - lift);
      b.lineTo(x - 5, y - 3); b.closePath(); b.fill();
      b.fillStyle = '#c99749'; b.fillRect(x - 3, y - 3, 7, 3);
    }
    logRepair(b, r, art) {
      const n = r.need, close = n.kind === 'push' ? this.p : r.step >= 3 ? 1 : this.p * .17;
      // 두 렌즈 위의 금속 눈꺼풀이 닫힌다.
      for (const x of [237, 415]) {
        if (close > 0) {
          b.save(); b.beginPath(); b.ellipse(x, 209, 57, 48, 0, 0, PI * 2); b.clip();
          const y = Math.round(175 + 81 * close);
          b.beginPath(); b.moveTo(x - 60, 174); b.lineTo(x + 60, 174);
          b.lineTo(x + 60, y - 5); b.quadraticCurveTo(x, y + 6, x - 60, y - 5); b.closePath(); b.clip();
          b.drawImage(art, art.width * .37, art.height * .14, art.width * .11, art.height * .105,
            x - 60, 174, 120, Math.max(8, y - 165));
          b.strokeStyle = '#4d402f'; b.lineWidth = 3;
          b.beginPath(); b.moveTo(x - 60, y - 5); b.quadraticCurveTo(x, y + 6, x + 60, y - 5); b.stroke();
          b.restore();
        }
      }
      if (n.kind === 'turn') this.tool(b, r, 492, 171, .66 - Math.sin(this.p * (n.n || 8) * PI) * .38, 'screwdriver');
    }
    piece(b, key, x, y, angle = 0) {
      const art = RW.HANDS?.pieces[key], image = art && RW.Img.get(art.src);
      if (!image) return;
      b.save(); b.translate(x, y); b.rotate(angle); b.scale(.62, .62);
      b.drawImage(image, ...art.rect, -art.anchor[0], -art.anchor[1], art.rect[2], art.rect[3]);
      b.restore();
    }
    tool(b, r, x, y, angle, preferred) {
      if (/hand/.test(r.tool)) return;
      const item = RW.ITEMS[r.tool], name = preferred || item?.upgradeFrom || item?.base || r.tool;
      const tool = RW.HANDS?.tools[name];
      const prop = !tool && RW.PROPS['item_' + name];
      const art = tool || prop, image = art && RW.Img.get(art.src);
      if (!image) return;
      const scale = tool ? .69 : 2.2;
      const [ax, ay] = tool?.bite || [art.rect[2] * .48, 3];
      b.save(); b.translate(x, y); b.rotate(angle - (tool ? 0 : PI / 2));
      b.drawImage(image, ...art.rect, -ax * scale, -ay * scale, art.rect[2] * scale, art.rect[3] * scale);
      b.restore();
    }
    turn(b, r, x, y, key = 'screw') {
      const n = r.need, direction = n.dir === 'left' ? -1 : 1;
      const angle = this.p * (n.n || 6) * PI / 2 * direction;
      this.piece(b, key, x, y, angle);
      if (!/^(key|wheel|lever)$/.test(key)) this.tool(b, r, x, y, .76 + Math.sin(angle) * .42);
    }
    push(b, r, x, y, key) {
      const [dx, dy] = DIR[r.need.dir] || DIR.up;
      const offset = 43 * (1 - this.p);
      if (key) this.piece(b, key, x - dx * offset, y - dy * offset);
      else if (r.need.socket) this.tool(b, r, x - dx * offset, y - dy * offset, .7);
    }
    pull(b, r, x, y, key) {
      const [dx, dy] = DIR[r.need.dir] || DIR.right;
      const distance = 57 * this.p, px = x + dx * distance, py = y + dy * distance;
      const angle = Math.atan2(dy, dx), pin = /^pin/.test(key);
      if (r.need.socket && this.p > .05) {
        b.save(); b.fillStyle = '#4d3f36'; b.beginPath(); b.ellipse(x, y, 12, 20, .11, 0, PI * 2); b.fill();
        b.fillStyle = '#221f21'; b.beginPath(); b.ellipse(x, y, 7, 14, .11, 0, PI * 2); b.fill(); b.restore();
      }
      this.piece(b, key, px, py, pin ? angle : 0);
      if (pin) this.tool(b, r, px + dx * 83, py + dy * 83, angle, 'pliers');
    }
    hold(b, r, x, y, key) {
      // 글에 해당하는 부품만 보여 준다. 누르는 동안 떨림이 잦아든다.
      if (key) this.piece(b, key, x + Math.sin(r.t * 32) * (1 - this.p) * this.press * 2, y);
    }
    time(b, r, x, y, key) {
      const offset = r.completeT ? 0 : (r.mark - (r.need.at ?? .5)) * 74;
      const rise = 35 * (1 - this.p);
      if (key) this.piece(b, key, x + offset, y - rise);
      else this.tool(b, r, x + offset, y - rise, .7);
    }
  }
  RW.BVHands = RepairView;
})(globalThis);