/* Világ: parallaxos háttér (ég, hegyek, dombok, fasor, felhők), talaj, díszletek, részecskék. */
(function () {
  var C = HT.C, W = HT.W, H = HT.H, GY = HT.GROUND_Y;
  var World = {};

  /* ------------------------------------------------------------ téma */
  // A téma egyetlen adatobjektum – később ide kerülhet a téli / karácsonyi változat is.
  World.THEMES = {
    alap: {
      sky: ['#3550c8', '#4a72e6', '#6595f7', '#86b6ff', '#a9d2ff', '#cde6ff', '#e6f4ff'],
      sun: true,
      mtn: [C.mtnD, C.mtn, C.mtnL], snow: true,
      hill: [C.hillD, C.hill, '#8fd67a'],
      trees: [C.greenD, C.green, C.greenM],
      grass: [C.lime, C.greenL, C.greenM, C.green, C.greenD],
      dirt: [C.brown, C.brownD, '#704622', C.brownL],
      flowers: [C.red, C.pink, C.white, C.yellow, C.purple, C.lilac]
    }
  };
  World.theme = World.THEMES.alap;

  /* ------------------------------------------------------------ periodikus "zaj" */
  function wave(x, Wd, parts) {
    var v = 0;
    for (var i = 0; i < parts.length; i++) v += parts[i][0] * Math.sin(2 * Math.PI * x * parts[i][1] / Wd + parts[i][2]);
    return v;
  }

  /* ------------------------------------------------------------ égbolt */
  function buildSky(th) {
    var pb = new HT.PB(W, H);
    var cols = th.sky.map(HT.u32);
    var N = cols.length;
    for (var y = 0; y < H; y++) {
      var t = Math.min(1, y / 150);
      var p = t * (N - 1), i = Math.floor(p), f = p - i;
      for (var x = 0; x < W; x++) {
        var c = (i + 1 < N && HT.dither(x, y, f)) ? cols[i + 1] : cols[i];
        pb.data[y * W + x] = c;
      }
    }
    if (th.sun) {
      var sx = 252, sy = 36;
      // halvány dithered udvar
      for (var yy = sy - 26; yy < sy + 26; yy++) for (var xx = sx - 26; xx < sx + 26; xx++) {
        var d = Math.hypot(xx + .5 - sx, yy + .5 - sy);
        if (d < 25 && d > 14) {
          var k = 1 - (d - 14) / 11;
          if (HT.dither(xx, yy, k * 0.55)) pb.px(xx, yy, '#fff3c8');
        }
      }
      pb.disc(sx, sy, 13, '#ffe28a');
      pb.disc(sx, sy, 12, '#fff0b0');
      pb.disc(sx - 2, sy - 2, 8, '#fff8dc');
    }
    return pb.toCanvas();
  }

  /* ------------------------------------------------------------ hegyek */
  function buildMountains(th) {
    var Wd = 640, pb = new HT.PB(Wd, H);
    var parts = [[10, 2, 0.5], [8, 3, 2.1], [5, 7, 1.3], [2.5, 13, 0.2], [1.2, 29, 2.8]];
    var top = [];
    for (var x = 0; x < Wd; x++) top[x] = Math.round(100 - wave(x, Wd, parts) - Math.abs(wave(x, Wd, [[9, 4, 0.7]])));
    for (x = 0; x < Wd; x++) {
      var t = top[x];
      var lit = top[(x + 1) % Wd] > top[(x - 1 + Wd) % Wd]; // jobbra lejt => balról megvilágított
      for (var y = t; y < 140; y++) {
        var depth = y - t;
        var c = lit ? th.mtn[2] : th.mtn[1];
        if (lit && depth > 10 && HT.dither(x, y, (depth - 10) / 14)) c = th.mtn[1];
        if (!lit && depth > 18 && HT.dither(x, y, (depth - 18) / 20)) c = th.mtn[0];
        // hósapka
        if (th.snow && t < 90 && depth < (90 - t) * 0.5 + 1) c = lit ? '#ffffff' : '#dfe6ff';
        // pára az alján
        if (y > 112 && HT.dither(x, y, (y - 112) / 22)) c = '#c4dcff';
        pb.px(x, y, c);
      }
    }
    return pb.toCanvas();
  }

  /* ------------------------------------------------------------ dombok faluval */
  function buildHills(th) {
    var Wd = 640, pb = new HT.PB(Wd, H);
    var parts = [[6, 3, 1], [4, 5, 2.5], [2, 11, 0.3]];
    var top = [];
    for (var x = 0; x < Wd; x++) top[x] = Math.round(126 - wave(x, Wd, parts));
    for (x = 0; x < Wd; x++) {
      for (var y = top[x]; y < 150; y++) {
        var d = y - top[x];
        var c = th.hill[1];
        if (d < 2) c = th.hill[2];
        else if (d > 8 && HT.dither(x, y, (d - 8) / 12)) c = th.hill[0];
        pb.px(x, y, c);
      }
    }
    // apró fák a dombokon
    for (var i = 0; i < 46; i++) {
      var tx = Math.floor(HT.hash(i * 7 + 3) * Wd);
      var ty = top[tx] + 2 + Math.floor(HT.hash(i * 13 + 1) * 6);
      var r = 2 + (HT.hash(i * 5) > 0.6 ? 1 : 0);
      pb.disc(tx, ty - r, r, th.trees[0]);
      pb.px(tx - 1, ty - r - 1, th.trees[2]);
    }
    // kis falu templommal
    var villages = [120, 430];
    villages.forEach(function (vx, vi) {
      for (var h = 0; h < 4; h++) {
        var hx = vx + h * 9 + (h > 1 ? 6 : 0), hy = top[hx] + 3;
        pb.rect(hx, hy - 5, 7, 5, '#fff1d6');
        pb.rect(hx + 1, hy - 3, 2, 2, '#6f86c8');
        for (var r = 0; r < 4; r++) pb.rect(hx - 1 + r, hy - 6 - r, 9 - r * 2, 1, h % 2 ? '#d4553a' : '#b8432e');
      }
      // templom
      var cx = vx + 20, cy = top[cx] + 3;
      pb.rect(cx, cy - 15, 5, 15, '#fff1d6');
      pb.rect(cx + 1, cy - 11, 3, 3, '#6f86c8');
      for (var k = 0; k < 6; k++) pb.rect(cx + 2 - Math.floor(k / 2), cy - 21 + k, 1 + Math.floor(k / 2) * 2, 1, '#3f7f5a');
      pb.px(cx + 2, cy - 23, C.gold); pb.px(cx + 2, cy - 22, C.gold);
    });
    return pb.toCanvas();
  }

  /* ------------------------------------------------------------ közeli fasor */
  function buildTreeline(th) {
    var Wd = 480, pb = new HT.PB(Wd, H);
    // alap sáv
    for (var x = 0; x < Wd; x++) {
      var t = Math.round(141 - wave(x, Wd, [[2, 6, 0.4], [1.5, 15, 1.7]]));
      for (var y = t; y < 151; y++) pb.px(x, y, th.trees[0]);
    }
    // kerek lombkoronák (körbeérő)
    for (var i = 0; i < 30; i++) {
      var cx = Math.floor(HT.hash(i * 31 + 11) * Wd);
      var r = 7 + Math.floor(HT.hash(i * 17 + 5) * 8);
      var cy = 146 - r - Math.floor(HT.hash(i * 3 + 2) * 8);
      for (var off = -Wd; off <= Wd; off += Wd) {
        pb.rect(cx + off - 1, cy, 3, 151 - cy, '#4a3324');
        pb.disc(cx + off, cy, r, th.trees[0]);
        pb.disc(cx + off - 1, cy - 1, r - 1, th.trees[1]);
        pb.ellipseOver(cx + off - r * 0.35, cy - r * 0.4, r * 0.45, r * 0.35, th.trees[2]);
        // pöttyös levélmintázat
        for (var k = 0; k < r * 2; k++) {
          var px = cx + off + Math.round((HT.hash(i * 99 + k) - .5) * r * 1.6);
          var py = cy + Math.round((HT.hash(i * 77 + k) - .5) * r * 1.6);
          if (pb.get(px, py)) pb.px(px, py, k % 3 ? th.trees[0] : th.trees[2]);
        }
      }
    }
    return pb.toCanvas();
  }

  /* ------------------------------------------------------------ felhők */
  function buildCloud(seed, w) {
    var h = Math.round(w * 0.45);
    var pb = new HT.PB(w + 4, h + 4);
    var n = 4 + Math.floor(HT.hash(seed) * 3);
    for (var i = 0; i < n; i++) {
      var r = (0.18 + HT.hash(seed + i * 3) * 0.16) * w;
      var cx = 2 + r + (w - 2 * r) * (i / (n - 1));
      var cy = h + 2 - r * (0.8 + HT.hash(seed + i * 7) * 0.6);
      pb.disc(cx, Math.max(r + 2, cy), r, C.cloud);
    }
    pb.rect(2 + w * 0.1, h - 1, w * 0.8, 3, C.cloud);
    // árnyék az alján
    for (var y = 0; y < pb.h; y++) for (var x = 0; x < pb.w; x++) {
      if (pb.get(x, y) && y > h * 0.62 && HT.dither(x, y, (y - h * 0.62) / (h * 0.3))) pb.px(x, y, C.cloudS);
    }
    pb.outline('#b5cdf0');
    return pb.toCanvas();
  }

  /* ------------------------------------------------------------ talajcsík (csempézhető) */
  function buildGround(th) {
    var Wd = 256, Hh = H - GY + 4;
    var pb = new HT.PB(Wd, Hh);
    var g = th.grass, d = th.dirt;
    for (var x = 0; x < Wd; x++) {
      var drip = 5 + Math.floor(HT.hash(x * 3 + 1) * 2.2) + (HT.hash(x * 11) > 0.86 ? 2 : 0);
      for (var y = 0; y < Hh; y++) {
        var c;
        if (y === 0) c = HT.hash(x * 7) > 0.7 ? g[0] : g[1];
        else if (y < 3) c = g[2];
        else if (y < drip - 1) c = g[3];
        else if (y < drip) c = g[4];
        else {
          c = d[0];
          var hh = HT.hash(x * 131 + y * 977);
          if (hh > 0.93) c = d[1];
          else if (hh > 0.88) c = d[3];
          if (y > 17 && HT.dither(x, y, (y - 17) / 16)) c = d[2];
        }
        pb.px(x, y, c);
      }
    }
    // kövek a földben
    for (var i = 0; i < 14; i++) {
      var sx = Math.floor(HT.hash(i * 19 + 4) * (Wd - 8)) + 4, sy = 11 + Math.floor(HT.hash(i * 23) * 15);
      var rw = 2 + Math.floor(HT.hash(i * 3 + 9) * 2);
      pb.ellipse(sx, sy, rw + 0.5, rw * 0.7 + 0.5, '#7f7186');
      pb.px(sx - 1, sy - 1, '#a597a8');
      pb.rect(sx - rw, sy + Math.ceil(rw * 0.7), rw * 2, 1, d[1]);
    }
    return pb.toCanvas();
  }

  /* ------------------------------------------------------------ díszlet-sprite-ok */
  function buildDecor(th) {
    var S = {};
    // bokrok
    S.bush = [];
    for (var b = 0; b < 3; b++) {
      var w = 18 + b * 6, pb = new HT.PB(w + 2, 14);
      var n = 3 + b;
      for (var i = 0; i < n; i++) {
        var r = 4 + HT.hash(b * 10 + i) * 2.5;
        pb.disc(1 + r + (w - 2 * r) * (i / (n - 1)), 13 - r - HT.hash(b * 5 + i) * 2, r, th.trees[1]);
      }
      pb.rect(2, 10, w - 2, 4, th.trees[1]);
      for (var y = 0; y < 14; y++) for (var x = 0; x < w + 2; x++) {
        if (pb.get(x, y) && y > 8 && HT.dither(x, y, (y - 8) / 5)) pb.px(x, y, th.trees[0]);
        else if (pb.get(x, y) && y < 6 && HT.hash(x * 7 + y * 13 + b) > 0.72) pb.px(x, y, th.trees[2]);
      }
      // néhány bogyó
      for (var k = 0; k < 3; k++) { var bx = 3 + Math.floor(HT.hash(k + b * 3) * (w - 4)), by = 4 + Math.floor(HT.hash(k * 9 + b) * 5); if (pb.get(bx, by)) pb.px(bx, by, C.red); }
      pb.outline(C.ink);
      S.bush.push(pb.toCanvas());
    }
    // kő
    S.rock = [];
    for (var r2 = 0; r2 < 2; r2++) {
      var pr = new HT.PB(11 + r2 * 4, 8 + r2);
      pr.ellipse(pr.w / 2, pr.h - 3.2, pr.w / 2 - 1, pr.h / 2 + 0.5, '#8d84a0');
      pr.ellipseOver(pr.w / 2 - 1.5, pr.h / 2 - 1.5, pr.w / 4, pr.h / 4, '#b6aec4');
      pr.rect(1, pr.h - 2, pr.w - 2, 1, '#6a627c');
      pr.outline(C.ink);
      S.rock.push(pr.toCanvas());
    }
    // gomba
    var pm = new HT.PB(9, 9);
    pm.rect(3, 5, 3, 4, C.cream);
    pm.ellipse(4.5, 4, 4.2, 3, C.red);
    pm.rect(0, 4, 9, 1, C.red);
    pm.px(2, 2, C.white); pm.px(5, 1, C.white); pm.px(6, 3, C.white); pm.px(3, 3, C.white);
    pm.outline(C.ink);
    S.mushroom = pm.toCanvas();
    // kerítés
    var pf = new HT.PB(18, 12);
    for (var p = 0; p < 2; p++) { pf.rect(1 + p * 9, 1, 3, 11, C.brownL); pf.px(2 + p * 9, 0, C.brownL); pf.rect(3 + p * 9, 2, 1, 9, C.brown); }
    pf.rect(0, 3, 18, 2, C.tan); pf.rect(0, 8, 18, 2, C.tan); pf.rect(0, 4, 18, 1, C.brownL); pf.rect(0, 9, 18, 1, C.brownL);
    pf.outline(C.ink);
    S.fence = pf.toCanvas();
    // nagy fa
    var pt = new HT.PB(40, 50);
    pt.rect(17, 26, 6, 24, '#7a4b2a'); pt.rect(18, 26, 2, 24, '#9a6a3a');
    pt.line(20, 34, 12, 26, '#7a4b2a', 2); pt.line(21, 30, 29, 22, '#7a4b2a', 2);
    var blobs = [[20, 14, 12], [10, 22, 9], [30, 21, 9], [14, 10, 8], [27, 10, 8], [20, 24, 9]];
    blobs.forEach(function (bb) { pt.disc(bb[0], bb[1], bb[2], th.trees[0]); });
    blobs.forEach(function (bb) { pt.disc(bb[0] - 1, bb[1] - 1, bb[2] - 1.2, th.trees[1]); });
    blobs.forEach(function (bb) { pt.ellipseOver(bb[0] - bb[2] * 0.35, bb[1] - bb[2] * 0.45, bb[2] * 0.45, bb[2] * 0.3, th.trees[2]); });
    for (var a = 0; a < 6; a++) { var ax = 8 + Math.floor(HT.hash(a * 41) * 24), ay = 6 + Math.floor(HT.hash(a * 43) * 18); if (pt.get(ax, ay)) { pt.px(ax, ay, C.red); pt.px(ax, ay + 1, C.redD); } }
    pt.outline(C.ink);
    S.tree = pt.toCanvas();
    // útjelző tábla (felirat nélkül; a feliratot külön rajzoljuk)
    var ps = new HT.PB(26, 22);
    ps.rect(12, 8, 3, 14, C.brown); ps.rect(13, 8, 1, 14, C.brownL);
    ps.rect(1, 1, 24, 10, C.tan); ps.rect(1, 1, 24, 1, C.sand); ps.rect(1, 10, 24, 1, C.brownL);
    ps.px(3, 3, C.brownD); ps.px(22, 3, C.brownD); ps.px(3, 8, C.brownD); ps.px(22, 8, C.brownD);
    ps.outline(C.ink);
    S.sign = ps.toCanvas();
    return S;
  }

  /* ------------------------------------------------------------ inicializálás */
  World.init = function (themeName) {
    var th = World.THEMES[themeName] || World.THEMES.alap;
    World.theme = th;
    World.sky = buildSky(th);
    World.mtn = buildMountains(th);
    World.hills = buildHills(th);
    World.treeline = buildTreeline(th);
    World.ground = buildGround(th);
    World.clouds = [buildCloud(11, 46), buildCloud(23, 30), buildCloud(37, 58), buildCloud(53, 24), buildCloud(71, 38)];
    World.decor = buildDecor(th);
  };

  function tiled(ctx, img, x, y, period) {
    var p = img.width;
    var sx = ((Math.round(x) % p) + p) % p;
    for (var dx = -sx; dx < W; dx += p) ctx.drawImage(img, dx, y);
  }

  /* Háttér kirajzolása. cam: kamera x pozíció (világkoordináta), t: idő */
  World.drawBackground = function (ctx, cam, t) {
    ctx.drawImage(World.sky, 0, 0);
    // felhők
    var span = 760;
    for (var i = 0; i < World.clouds.length; i++) {
      var cl = World.clouds[i];
      var base = i * 157 + 40;
      var x = base - cam * 0.07 - t * (2 + i * 0.6);
      x = ((x % span) + span) % span - 80;
      var y = 12 + (i * 23) % 52;
      ctx.drawImage(cl, Math.round(x), y);
    }
    tiled(ctx, World.mtn, cam * 0.12, 0);
    tiled(ctx, World.hills, cam * 0.28, 0);
    tiled(ctx, World.treeline, cam * 0.55, 0);
  };

  /* Talaj kirajzolása a szilárd szakaszok mentén (az árkoknál kivágva). */
  World.drawGround = function (ctx, cam, gaps, t) {
    // árkok belseje (sötét mélység + víz)
    for (var i = 0; i < gaps.length; i++) {
      var g = gaps[i];
      var gx = Math.round(g.x - cam);
      if (gx > W || gx + g.w < 0) continue;
      ctx.fillStyle = '#3a2416'; ctx.fillRect(gx, GY, g.w, H - GY);
      ctx.fillStyle = '#2a1a10'; ctx.fillRect(gx, GY + 8, g.w, H - GY - 8);
    }
    // talaj szakaszok
    ctx.save();
    ctx.beginPath();
    var x0 = cam - 2, segs = [];
    var sorted = gaps.slice().sort(function (a, b) { return a.x - b.x; });
    var cur = -1e9;
    for (i = 0; i < sorted.length; i++) { segs.push([cur, sorted[i].x]); cur = sorted[i].x + sorted[i].w; }
    segs.push([cur, 1e9]);
    for (i = 0; i < segs.length; i++) {
      var a = Math.max(segs[i][0], x0), b = Math.min(segs[i][1], cam + W + 2);
      if (b > a) ctx.rect(Math.round(a - cam), GY, Math.round(b - a), H - GY);
    }
    ctx.clip();
    tiled(ctx, World.ground, cam, GY);
    ctx.restore();
    // árok falai, fűperem
    for (i = 0; i < gaps.length; i++) {
      g = gaps[i];
      gx = Math.round(g.x - cam);
      if (gx > W + 4 || gx + g.w < -4) continue;
      ctx.fillStyle = C.brownD;
      ctx.fillRect(gx - 2, GY + 5, 2, H - GY);
      ctx.fillRect(gx + g.w, GY + 5, 2, H - GY);
      ctx.fillStyle = C.greenD;
      ctx.fillRect(gx - 2, GY + 1, 1, 4); ctx.fillRect(gx + g.w + 1, GY + 1, 1, 4);
      ctx.fillStyle = C.greenL;
      ctx.fillRect(gx - 1, GY, 1, 2); ctx.fillRect(gx + g.w, GY, 1, 2);
    }
  };

  /* Víz az árkok alján – a hős UTÁN rajzoljuk, hogy "elmerülhessen". */
  World.drawWater = function (ctx, cam, gaps, t) {
    for (var i = 0; i < gaps.length; i++) {
      var g = gaps[i];
      var gx = Math.round(g.x - cam);
      if (gx > W || gx + g.w < 0) continue;
      var wy = HT.WATER_Y;
      ctx.fillStyle = C.water; ctx.fillRect(gx, wy, g.w, H - wy);
      ctx.fillStyle = C.waterD; ctx.fillRect(gx, wy + 7, g.w, H - wy - 7);
      ctx.fillStyle = C.waterL;
      for (var x = 0; x < g.w; x++) {
        var off = Math.sin((x + g.x) * 0.5 + t * 4) > 0.3 ? 0 : 1;
        ctx.fillRect(gx + x, wy + off, 1, 1);
      }
      ctx.fillStyle = '#ffffff';
      var s = Math.floor(t * 6) % g.w;
      ctx.fillRect(gx + s, wy + 2, 2, 1);
      ctx.fillRect(gx + (s + 13) % g.w, wy + 4, 1, 1);
    }
  };

  /* ------------------------------------------------------------ díszletek a pályán */
  World.makeDecor = function (from, to, avoid) {
    var list = [], th = World.theme;
    function free(x, w) {
      for (var i = 0; i < avoid.length; i++) if (x + w > avoid[i][0] && x < avoid[i][1]) return false;
      return true;
    }
    for (var x = from; x < to; x += 6 + Math.random() * 18) {
      var r = Math.random();
      var it = null;
      if (r < 0.40) it = { k: 'flower', col: HT.pick(th.flowers), h: 3 + HT.randi(0, 3), ph: Math.random() * 6 };
      else if (r < 0.62) it = { k: 'tuft', ph: Math.random() * 6 };
      else if (r < 0.70) it = { k: 'bush', i: HT.randi(0, 2), back: true };
      else if (r < 0.75) it = { k: 'rock', i: HT.randi(0, 1) };
      else if (r < 0.78) it = { k: 'mushroom' };
      else if (r < 0.82) it = { k: 'fence', back: true };
      else if (r < 0.85) it = { k: 'tree', back: true };
      if (!it) continue;
      var w = it.k === 'tree' ? 40 : it.k === 'bush' ? 30 : 12;
      if (!free(x, w)) continue;
      it.x = Math.round(x);
      list.push(it);
    }
    return list;
  };

  World.drawDecor = function (ctx, cam, list, t, back) {
    var S = World.decor;
    for (var i = 0; i < list.length; i++) {
      var d = list[i];
      if (!!d.back !== back) continue;
      var x = Math.round(d.x - cam);
      if (x < -45 || x > W + 5) continue;
      switch (d.k) {
        case 'flower':
          var sw = Math.round(Math.sin(t * 2 + d.ph) * 0.8);
          ctx.fillStyle = C.green; ctx.fillRect(x, GY - d.h, 1, d.h);
          ctx.fillStyle = C.ink; ctx.fillRect(x - 2 + sw, GY - d.h - 3, 5, 3); ctx.fillRect(x - 1 + sw, GY - d.h - 4, 3, 5);
          ctx.fillStyle = d.col; ctx.fillRect(x - 1 + sw, GY - d.h - 3, 3, 3);
          ctx.fillStyle = d.col === C.yellow ? C.orange : C.yellow; ctx.fillRect(x + sw, GY - d.h - 2, 1, 1);
          ctx.fillStyle = C.greenM; ctx.fillRect(x + 1, GY - 2, 1, 1);
          break;
        case 'tuft':
          var s2 = Math.sin(t * 2.3 + d.ph) > 0.4 ? 1 : 0;
          ctx.fillStyle = C.greenD;
          ctx.fillRect(x, GY - 2, 1, 2); ctx.fillRect(x + 2, GY - 4, 1, 4); ctx.fillRect(x + 4, GY - 3, 1, 3);
          ctx.fillStyle = C.greenL;
          ctx.fillRect(x + 2 + s2, GY - 5, 1, 1); ctx.fillRect(x - 1 + s2, GY - 3, 1, 1); ctx.fillRect(x + 4 + s2, GY - 4, 1, 1);
          break;
        case 'bush': ctx.drawImage(S.bush[d.i], x, GY - S.bush[d.i].height + 2); break;
        case 'rock': ctx.drawImage(S.rock[d.i], x, GY - S.rock[d.i].height + 2); break;
        case 'mushroom': ctx.drawImage(S.mushroom, x, GY - 9); break;
        case 'fence': ctx.drawImage(S.fence, x, GY - 12); break;
        case 'tree': ctx.drawImage(S.tree, x, GY - 50 + 1); break;
      }
    }
  };

  /* Felirattal ellátott tábla */
  World.drawSign = function (ctx, x, text, col) {
    var S = World.decor.sign;
    ctx.drawImage(S, Math.round(x - 13), GY - 22);
    HT.Font.draw(ctx, text, Math.round(x), GY - 23, col || C.brownD, 1, { align: 'center', pixel: true });   // a tábla felirata a világ része: pixeles
  };

  /* Célkapu zászlófüzérrel */
  World.drawFinish = function (ctx, x, t, broken) {
    x = Math.round(x);
    var top = GY - 58;
    function post(px) {
      ctx.fillStyle = C.ink; ctx.fillRect(px - 1, top - 1, 7, 60);
      ctx.fillStyle = C.brown; ctx.fillRect(px, top, 5, 58);
      ctx.fillStyle = C.brownL; ctx.fillRect(px + 1, top, 2, 58);
      ctx.fillStyle = C.gold; ctx.fillRect(px - 1, top - 4, 7, 4);
      ctx.fillStyle = C.yellow; ctx.fillRect(px, top - 4, 3, 2);
    }
    post(x - 30); post(x + 26);
    // felirat-szalag
    var by = top + 2;
    ctx.fillStyle = C.ink; ctx.fillRect(x - 26, by - 1, 53, 14);
    ctx.fillStyle = C.red; ctx.fillRect(x - 25, by, 51, 12);
    ctx.fillStyle = '#ff7a7a'; ctx.fillRect(x - 25, by, 51, 2);
    HT.Font.draw(ctx, 'CÉL', x, by - 1, C.white, 1, { align: 'center', shadow: C.redD, pixel: true });
    // zászlófüzér
    var cols = [C.yellow, C.teal, C.pink, C.greenL, C.purple, C.orange];
    for (var i = 0; i < 9; i++) {
      var fx = x - 24 + i * 6;
      var sag = Math.round(Math.sin(i / 8 * Math.PI) * 5);
      var fy = by + 16 + sag + Math.round(Math.sin(t * 3 + i) * 0.6);
      ctx.fillStyle = cols[i % cols.length];
      ctx.fillRect(fx, fy, 5, 2); ctx.fillRect(fx + 1, fy + 2, 3, 2); ctx.fillRect(fx + 2, fy + 4, 1, 1);
    }
    ctx.fillStyle = C.ink;
    for (i = 0; i < 52; i++) ctx.fillRect(x - 26 + i, by + 15 + Math.round(Math.sin(i / 51 * Math.PI) * 5), 1, 1);
  };

  /* ------------------------------------------------------------ részecskék */
  function Particles() { this.list = []; }
  Particles.prototype.add = function (p) {
    p.life = p.life || 1; p.max = p.life; p.vx = p.vx || 0; p.vy = p.vy || 0;
    p.g = p.g === undefined ? 0 : p.g; p.drag = p.drag || 0;
    this.list.push(p);
    return p;
  };
  Particles.prototype.burst = function (x, y, n, kind, opts) {
    opts = opts || {};
    for (var i = 0; i < n; i++) {
      var a = opts.angle !== undefined ? opts.angle + (Math.random() - .5) * (opts.spread || Math.PI * 2) : Math.random() * Math.PI * 2;
      var sp = (opts.speed || 60) * (0.4 + Math.random() * 0.8);
      this.add({
        x: x + (Math.random() - .5) * (opts.jx || 0), y: y + (Math.random() - .5) * (opts.jy || 0),
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: opts.g !== undefined ? opts.g : 200,
        drag: opts.drag || 0.5, life: (opts.life || 0.8) * (0.6 + Math.random() * 0.6),
        kind: kind, col: opts.cols ? HT.pick(opts.cols) : opts.col, size: opts.size || 1, ph: Math.random() * 6
      });
    }
  };
  Particles.prototype.update = function (dt) {
    var L = this.list;
    for (var i = L.length - 1; i >= 0; i--) {
      var p = L[i];
      p.life -= dt;
      if (p.life <= 0) { L.splice(i, 1); continue; }
      p.vy += p.g * dt;
      var dr = Math.max(0, 1 - p.drag * dt);
      p.vx *= dr; p.vy *= dr;
      if (p.kind === 'confetti' || p.kind === 'leaf' || p.kind === 'feather') { p.vx += Math.sin(p.life * 8 + p.ph) * 40 * dt; p.vy = Math.min(p.vy, 30); }
      if (p.kind === 'bubble') p.vx = Math.sin(p.life * 10 + p.ph) * 8;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.floor && p.y > p.floor) { p.y = p.floor; p.vy *= -0.3; p.vx *= 0.6; }
    }
  };
  Particles.prototype.draw = function (ctx, cam) {
    var L = this.list;
    for (var i = 0; i < L.length; i++) {
      var p = L[i], x = Math.round(p.x - cam), y = Math.round(p.y), k = p.life / p.max;
      switch (p.kind) {
        case 'dust':
          var r = Math.round((1 - k) * 2 + p.size);
          ctx.fillStyle = k > 0.5 ? '#ffffff' : '#e7e0d4';
          if (k < 0.3 && (Math.floor(p.life * 30) % 2)) break;
          ctx.fillRect(x - r, y - r + 1, r * 2, r * 2 - 1); ctx.fillRect(x - r + 1, y - r, r * 2 - 2, r * 2 + 1);
          break;
        case 'spark':
          ctx.fillStyle = p.col || C.yellow;
          if (Math.floor(p.life * 20 + p.ph) % 3 === 0) { ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3); }
          else ctx.fillRect(x, y, 1, 1);
          break;
        case 'star':
          ctx.fillStyle = p.col || C.yellow;
          ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3);
          if (k > 0.5) { ctx.fillStyle = C.white; ctx.fillRect(x, y, 1, 1); }
          break;
        case 'confetti':
          ctx.fillStyle = p.col;
          if (Math.floor(p.life * 12 + p.ph) % 2) ctx.fillRect(x, y, 2, 1); else ctx.fillRect(x, y, 1, 2);
          break;
        case 'bubble':
          ctx.fillStyle = C.waterL;
          ctx.fillRect(x, y - 1, 1, 1); ctx.fillRect(x - 1, y, 1, 1); ctx.fillRect(x + 1, y, 1, 1); ctx.fillRect(x, y + 1, 1, 1);
          break;
        case 'ring':
          var rr = Math.round((1 - k) * 12) + 2;
          ctx.fillStyle = p.col || C.white;
          for (var a = 0; a < 16; a++) {
            var ang = a / 16 * Math.PI * 2;
            ctx.fillRect(Math.round(x + Math.cos(ang) * rr), Math.round(y + Math.sin(ang) * rr * 0.45), 1, 1);
          }
          break;
        case 'feather':
          ctx.fillStyle = p.col || C.white;
          ctx.fillRect(x, y, 2, 1); ctx.fillStyle = C.greyL; ctx.fillRect(x + 2, y, 1, 1);
          break;
        case 'smoke':                                   // gomolygó füst / gőz / tintafelhő (nő, aztán szétfoszlik)
          var sr = Math.round((1 - k) * (p.size + 2) + 1);
          if (k < 0.25 && (Math.floor(p.life * 30) % 2)) break;
          ctx.fillStyle = p.col || '#a9a6c0';
          ctx.fillRect(x - sr, y - sr + 1, sr * 2, sr * 2 - 1); ctx.fillRect(x - sr + 1, y - sr, sr * 2 - 2, sr * 2 + 1);
          break;
        case 'flame':                                   // lángnyelv: sárga → narancs → piros, egyre kisebb
          ctx.fillStyle = k > 0.65 ? '#fff1a6' : k > 0.35 ? '#ffb347' : '#e04848';
          var fr = k > 0.5 ? 1 : 0;
          ctx.fillRect(x - fr, y - fr, 1 + fr * 2, 1 + fr * 2);
          break;
        case 'heart':
          ctx.fillStyle = p.col || C.pink;
          ctx.fillRect(x - 2, y - 1, 2, 1); ctx.fillRect(x + 1, y - 1, 2, 1); ctx.fillRect(x - 2, y, 5, 1);
          ctx.fillRect(x - 1, y + 1, 3, 1); ctx.fillRect(x, y + 2, 1, 1);
          if (k > 0.4) { ctx.fillStyle = C.white; ctx.fillRect(x - 2, y - 1, 1, 1); }
          break;
        default:
          ctx.fillStyle = p.col || C.white;
          ctx.fillRect(x, y, p.size, p.size);
      }
    }
  };
  HT.Particles = Particles;

  /* ------------------------------------------------------------ felúszó feliratok */
  function Popups() { this.list = []; }
  Popups.prototype.add = function (text, x, y, col, scale, life) {
    this.list.push({ text: text, x: x, y: y, col: col || C.white, scale: scale || 1, life: life || 1.2, max: life || 1.2 });
  };
  Popups.prototype.update = function (dt) {
    for (var i = this.list.length - 1; i >= 0; i--) {
      var p = this.list[i];
      p.life -= dt; p.y -= dt * 18 * (p.life / p.max + 0.2);
      if (p.life <= 0) this.list.splice(i, 1);
    }
  };
  Popups.prototype.draw = function (ctx, cam) {
    for (var i = 0; i < this.list.length; i++) {
      var p = this.list[i];
      if (p.life < 0.25 && Math.floor(p.life * 30) % 2) continue;
      var age = p.max - p.life;
      var sc = age < 0.1 ? Math.max(1, p.scale - 1) : p.scale;
      HT.Font.draw(ctx, p.text, p.x - cam, p.y, p.col, sc, { align: 'center', outline: C.ink });
    }
  };
  HT.Popups = Popups;

  HT.World = World;
})();
