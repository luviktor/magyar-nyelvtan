/* Pixel-puffer: kis, kézzel "festett" sprite-ok rajzolása pixelenként,
   automatikus körvonallal. Ebből készül a hős, az ellenfelek és a díszletek. */
(function () {
  var C = HT.C, u32 = HT.u32;

  function PB(w, h) {
    this.w = w; this.h = h;
    this.data = new Uint32Array(w * h);
    this.canvas = document.createElement('canvas');
    this.canvas.width = w; this.canvas.height = h;
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });
    this.img = this.ctx.createImageData(w, h);
    this.view = new Uint32Array(this.img.data.buffer);
  }

  PB.prototype.clear = function () { this.data.fill(0); return this; };

  PB.prototype.px = function (x, y, col) {
    x |= 0; y |= 0;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.data[y * this.w + x] = typeof col === 'number' ? col : u32(col);
  };

  PB.prototype.get = function (x, y) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return 0;
    return this.data[y * this.w + x];
  };

  PB.prototype.rect = function (x, y, w, h, col) {
    var c = typeof col === 'number' ? col : u32(col);
    x = Math.round(x); y = Math.round(y);
    for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) this.px(x + i, y + j, c);
  };

  /* Bresenham-vonal, opcionális vastagsággal (négyzetes ecset) */
  PB.prototype.line = function (x0, y0, x1, y1, col, th) {
    var c = typeof col === 'number' ? col : u32(col);
    th = th || 1;
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    var dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1;
    var dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
    var err = dx + dy;
    var o = th > 1 ? -Math.floor((th - 1) / 2) : 0;
    for (;;) {
      if (th === 1) this.px(x0, y0, c);
      else for (var j = 0; j < th; j++) for (var i = 0; i < th; i++) this.px(x0 + i + o, y0 + j + o, c);
      if (x0 === x1 && y0 === y1) break;
      var e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  };

  /* Kitöltött ellipszis (pixel-pontos) */
  PB.prototype.ellipse = function (cx, cy, rx, ry, col) {
    var c = typeof col === 'number' ? col : u32(col);
    if (rx <= 0 || ry <= 0) return;
    var x0 = Math.floor(cx - rx), x1 = Math.ceil(cx + rx), y0 = Math.floor(cy - ry), y1 = Math.ceil(cy + ry);
    for (var y = y0; y <= y1; y++) {
      for (var x = x0; x <= x1; x++) {
        var dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
        if (dx * dx + dy * dy <= 1) this.px(x, y, c);
      }
    }
  };
  PB.prototype.disc = function (cx, cy, r, col) { this.ellipse(cx, cy, r, r, col); };

  /* Csak a már kitöltött pixelekre fest (árnyékoláshoz) */
  PB.prototype.ellipseOver = function (cx, cy, rx, ry, col) {
    var c = typeof col === 'number' ? col : u32(col);
    var x0 = Math.floor(cx - rx), x1 = Math.ceil(cx + rx), y0 = Math.floor(cy - ry), y1 = Math.ceil(cy + ry);
    for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) {
      var dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
      if (dx * dx + dy * dy <= 1 && this.get(x, y)) this.px(x, y, c);
    }
  };

  /* Szöveges pixeltérkép rárajzolása. map: string-tömb, pal: karakter -> szín */
  PB.prototype.blit = function (map, x, y, pal, flip) {
    for (var j = 0; j < map.length; j++) {
      var row = map[j];
      for (var i = 0; i < row.length; i++) {
        var ch = row[i];
        if (ch === '.' || ch === ' ') continue;
        var col = pal[ch];
        if (!col) continue;
        this.px(flip ? x + row.length - 1 - i : x + i, y + j, col);
      }
    }
  };

  /* Külső körvonal: minden üres pixel, amelynek van nem üres szomszédja */
  PB.prototype.outline = function (col, diag) {
    var c = typeof col === 'number' ? col : u32(col || C.ink);
    var w = this.w, h = this.h, d = this.data;
    // a második puffert újrahasznosítjuk (a figurák minden képkockában újrarajzolódnak)
    var out = this.spare && this.spare.length === d.length ? this.spare : new Uint32Array(d.length);
    out.set(d);
    this.spare = d;
    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        var i = y * w + x;
        if (d[i]) continue;
        var n = (x > 0 && d[i - 1]) || (x < w - 1 && d[i + 1]) || (y > 0 && d[i - w]) || (y < h - 1 && d[i + w]);
        if (!n && diag) n = (x > 0 && y > 0 && d[i - w - 1]) || (x < w - 1 && y > 0 && d[i - w + 1]) || (x > 0 && y < h - 1 && d[i + w - 1]) || (x < w - 1 && y < h - 1 && d[i + w + 1]);
        if (n) out[i] = c;
      }
    }
    this.data = out;
    return this;
  };

  /* Egy színt egy másikra cserél */
  PB.prototype.recolor = function (from, to) {
    var a = u32(from), b = u32(to), d = this.data;
    for (var i = 0; i < d.length; i++) if (d[i] === a) d[i] = b;
  };

  /* Minden nem átlátszó pixelt egyszínűre fest (villanás, sziluett) */
  PB.prototype.fillAll = function (col) {
    var c = u32(col), d = this.data;
    for (var i = 0; i < d.length; i++) if (d[i]) d[i] = c;
  };

  PB.prototype.flush = function () {
    this.view.set(this.data);
    this.ctx.putImageData(this.img, 0, 0);
    return this.canvas;
  };

  /* Önálló vászon (cache-elhető sprite) készítése */
  PB.prototype.toCanvas = function () {
    this.flush();
    var c = document.createElement('canvas');
    c.width = this.w; c.height = this.h;
    c.getContext('2d').drawImage(this.canvas, 0, 0);
    return c;
  };

  HT.PB = PB;

  /* Gyors sprite készítés pixeltérképből */
  HT.sprite = function (map, pal, opts) {
    opts = opts || {};
    var pad = opts.outline ? 1 : 0;
    var w = 0;
    for (var i = 0; i < map.length; i++) w = Math.max(w, map[i].length);
    var pb = new PB(w + pad * 2, map.length + pad * 2);
    pb.blit(map, pad, pad, pal, opts.flip);
    if (opts.outline) pb.outline(opts.outline === true ? C.ink : opts.outline, opts.diag);
    return pb.toCanvas();
  };

  /* Vászon tükrözése vízszintesen */
  HT.flipCanvas = function (src) {
    var c = document.createElement('canvas');
    c.width = src.width; c.height = src.height;
    var x = c.getContext('2d');
    x.translate(src.width, 0); x.scale(-1, 1);
    x.drawImage(src, 0, 0);
    return c;
  };

  HT.makeCanvas = function (w, h) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    var ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    return c;
  };

  /* 4x4 Bayer-mátrix ditheringhez (C64-es átmenetek) */
  HT.BAYER = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5]
  ];
  HT.dither = function (x, y, t) { return (HT.BAYER[y & 3][x & 3] + 0.5) / 16 < t; };
})();
