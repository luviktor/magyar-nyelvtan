/* Akadályok – a szó kategóriája határozza meg az akadály típusát.
   Mindegyiknek van "sikeres" és "hibás" forgatókönyve (generátor-függvény = kis jelenet). */
(function () {
  var C = HT.C, GY = HT.GROUND_Y, Audio = HT.Audio;

  /* ---------- forgatókönyv-segédek: a generátor minden yield-nél dt-t kap vissza ---------- */
  function* wait(t) { while (t > 0) { t -= (yield); } }
  function* until(fn, maxT) { var t = 0; while (!fn()) { t += (yield); if (maxT && t > maxT) break; } }
  HT.wait = wait; HT.until = until;

  /* Közös "elesés + leülés" (kudarc után) */
  function* knockSit(g, vx, vy) {
    var h = g.hero;
    h.mode = 'hurt'; h.expr = null; h.mouth = null;
    h.jump(vy || 140, vx || -60);
    g.shake(3, 0.25);
    yield* until(function () { return h.onGround; }, 2);
    h.vx = 0; h.mode = 'sit';
    g.fx.burst(h.x, h.y - 2, 5, 'dust', { angle: -Math.PI / 2, spread: 2.5, speed: 25, g: -10, life: 0.5 });
    Audio.play('land');
    g.dizzy = 2.5;
    yield* wait(0.6);
  }

  /* =====================================================================
     ÁROK – egybe- vagy különírás
     ===================================================================== */
  var plankCache = null;
  function plank() {
    if (plankCache) return plankCache;
    var pb = new HT.PB(7, 5);
    pb.rect(0, 0, 7, 4, C.tan); pb.rect(0, 0, 7, 1, C.sand); pb.rect(0, 3, 7, 1, C.brownL);
    pb.px(1, 1, C.brownD); pb.px(5, 1, C.brownD);
    pb.rect(0, 4, 7, 1, C.brownD);
    plankCache = pb.toCanvas();
    return plankCache;
  }

  function Gap(x, item) {
    this.type = 'gap'; this.item = item;
    this.x = x; this.w = 36; this.right = x + this.w;
    this.stopX = x - 9;
    this.planks = [];     // {x, y, ty, v, landed}
    this.broken = null;   // {a: szög, v}
    this.extra = [];
    this.sep = item.w.szo.indexOf(' ') >= 0; // különírás?
  }
  Gap.prototype.gapRect = function () { return { x: this.x, w: this.w }; };
  Gap.prototype.update = function (dt, g) {
    for (var i = 0; i < this.planks.length; i++) {
      var p = this.planks[i];
      if (p.landed) continue;
      p.v += 900 * dt; p.y += p.v * dt;
      if (p.y >= p.ty) {
        p.y = p.ty; p.landed = true;
        Audio.play('plank', p.i);
        g.fx.burst(p.x + 3, p.ty + 2, 3, 'dust', { angle: -Math.PI / 2, spread: 2, speed: 18, g: 0, life: 0.35 });
      }
    }
    if (this.broken) {
      var b = this.broken;
      b.v += 7 * dt; b.a += b.v * dt;
      if (b.a > 1.25) { b.a = 1.25; b.v = -b.v * 0.35; if (Math.abs(b.v) < 0.2) b.v = 0; }
    }
  };
  Gap.prototype.drawBack = function (ctx, cam, t) {
    var x0 = Math.round(this.x - cam);
    var pk = plank();
    var anyBridge = this.planks.length > 0;
    if (anyBridge) {
      // korlát oszlopok
      ctx.fillStyle = C.ink;
      ctx.fillRect(x0 - 5, GY - 13, 4, 14); ctx.fillRect(x0 + this.w + 1, GY - 13, 4, 14);
      ctx.fillStyle = C.brown;
      ctx.fillRect(x0 - 4, GY - 12, 2, 12); ctx.fillRect(x0 + this.w + 2, GY - 12, 2, 12);
    }
    if (this.broken) {
      var a = this.broken.a, half = this.planks.length / 2;
      for (var i = 0; i < this.planks.length; i++) {
        var left = i < half;
        var k = left ? i : this.planks.length - 1 - i;
        var d = k * 6 + 3;
        var px = left ? this.x + Math.cos(a) * d : this.right - Math.cos(a) * d;
        var py = GY + Math.sin(a) * d;
        ctx.drawImage(pk, Math.round(px - cam - 3), Math.round(py));
      }
      // lógó kötél
      ctx.fillStyle = C.brownD;
      for (var s = 0; s < 18; s++) {
        var aa = a * 0.9;
        ctx.fillRect(Math.round(this.x - cam + Math.cos(aa) * s), Math.round(GY - 9 + Math.sin(aa) * s + 9 * (s / 18)), 1, 1);
        ctx.fillRect(Math.round(this.right - cam - Math.cos(aa) * s), Math.round(GY - 9 + Math.sin(aa) * s + 9 * (s / 18)), 1, 1);
      }
    } else {
      for (i = 0; i < this.planks.length; i++) {
        var p = this.planks[i];
        ctx.drawImage(pk, Math.round(p.x - cam), Math.round(p.y));
      }
      if (anyBridge && this.planks.every(function (q) { return q.landed; })) {
        ctx.fillStyle = C.brownD;
        for (var r = 0; r <= this.w + 6; r++) {
          var sag = Math.sin(r / (this.w + 6) * Math.PI) * 3;
          ctx.fillRect(x0 - 3 + r, Math.round(GY - 10 + sag), 1, 1);
        }
      }
    }
  };
  Gap.prototype.drawFront = function () { };
  Gap.prototype.solids = function () { return this.extra; };

  Gap.prototype.buildPlanks = function (fast) {
    var n = 6;
    for (var i = 0; i < n; i++) {
      this.planks.push({ i: i, x: this.x + i * 6, y: GY - 40 - i * (fast ? 4 : 14), ty: GY, v: 0, landed: false });
    }
  };

  Gap.prototype.success = function* (g) {
    var h = g.hero, self = this;
    if (this.sep) {
      // különírás: nagy ugrás az árok fölött
      yield* wait(0.15);
      Audio.play('jump');
      h.jumpTo(this.right + 16, 32);
      g.fx.burst(h.x, GY - 1, 4, 'dust', { angle: Math.PI, spread: 1, speed: 30, g: 0, life: 0.4 });
      yield* until(function () { return h.vy > 0; }, 2);
      g.fx.burst(h.x, h.y - 14, 6, 'spark', { cols: [C.yellow, C.white], speed: 30, g: 0, life: 0.6 });
      yield* until(function () { return h.onGround; }, 2);
      HT.Store.data.player.counters.jump++;
      g.praise(this.right + 10, h.ch.fly ? 'Átrepülted!' : 'Átugrottad!');
    } else {
      // egybeírás: híd épül
      this.buildPlanks(false);
      yield* until(function () { return self.planks.every(function (p) { return p.landed; }); }, 3);
      this.extra.push({ x0: this.x - 1, x1: this.right + 1, top: GY });
      Audio.play('magic');
      g.fx.burst(this.x + this.w / 2, GY - 4, 14, 'spark', { cols: [C.yellow, C.white, C.cyan], speed: 50, g: 0, life: 0.8, jx: this.w });
      HT.Store.data.player.counters.bridge++;
      g.praise(this.x + this.w / 2, 'Híd épült!');
      yield* wait(0.25);
    }
  };

  Gap.prototype.fail = function* (g) {
    var h = g.hero, self = this;
    if (this.sep) {
      // nem elég nagy ugrás
      Audio.play('jump');
      h.jumpTo(this.x + this.w * 0.55, 14, GY + 30);
    } else {
      // elkezd épülni a híd, de középen leszakad
      this.buildPlanks(true);
      yield* until(function () { return self.planks.every(function (p) { return p.landed; }); }, 3);
      this.extra.push({ x0: this.x - 1, x1: this.right + 1, top: GY });
      h.vx = 55;
      yield* until(function () { return h.x >= self.x + 8; }, 3);
      this.extra.length = 0;
      this.broken = { a: 0, v: 0 };
      Audio.play('crack');
      g.shake(2, 0.3);
      g.fx.burst(this.x + this.w / 2, GY, 10, 'pixel', { cols: [C.tan, C.brownL, C.brownD], speed: 60, g: 300, life: 0.8 });
      h.vx = 20;
    }
    h.mode = 'normal';
    yield* until(function () { return h.y > HT.WATER_Y + 2; }, 3);
    h.vx = 0;
    // a csobbanást a játék kezeli (közös minden vízbe eséshez)
    yield* until(function () { return h.mode === 'sunk'; }, 2);
    yield* wait(0.9);
  };

  /* =====================================================================
     PACNI – j vagy ly (a tintapaca, aki pillangóvá változik)
     ===================================================================== */
  var PC = { body: '#3d3fa3', light: '#5d63d8', hi: '#a6acff', dark: '#2a2a78' };
  function drawPacniPB(pb, sq, look, mood, t) {
    pb.clear();
    var cx = pb.w / 2, base = pb.h - 2;
    var rx = 7.5 * (1 + sq * 0.35), ry = 6.5 * (1 - sq * 0.45);
    var cy = base - ry;
    pb.ellipse(cx, cy, rx, ry, PC.body);
    pb.rect(Math.round(cx - rx + 1), Math.round(base - 2), Math.round(rx * 2 - 2), 2, PC.body);
    // csöppek (lábak)
    pb.rect(Math.round(cx - 5), base, 2, 1, PC.body); pb.rect(Math.round(cx + 3), base, 2, 1, PC.body); pb.px(Math.round(cx), base, PC.body);
    // fény
    pb.ellipseOver(cx - rx * 0.3, cy - ry * 0.35, rx * 0.55, ry * 0.45, PC.light);
    pb.px(Math.round(cx - rx * 0.5), Math.round(cy - ry * 0.55), PC.hi);
    pb.px(Math.round(cx - rx * 0.5) + 1, Math.round(cy - ry * 0.65), PC.hi);
    pb.px(Math.round(cx - rx * 0.6), Math.round(cy - ry * 0.3), C.white);
    // szemek
    if (sq < 0.7) {
      var ey = Math.round(cy - ry * 0.25), lx = Math.round(look);
      for (var e = 0; e < 2; e++) {
        var ex = Math.round(cx - 4 + e * 5);
        pb.rect(ex, ey - 1, 3, 4, C.white);
        if (mood === 'laugh') { pb.rect(ex, ey + 1, 3, 1, C.ink); pb.px(ex + 1, ey, C.ink); pb.rect(ex, ey - 1, 3, 2, PC.body); pb.px(ex, ey + 1, PC.body); pb.px(ex + 2, ey + 1, PC.body); pb.px(ex + 1, ey, C.white); pb.px(ex + 1, ey + 1, C.ink); }
        else pb.rect(ex + (lx < 0 ? 0 : 1), ey + 1, 2, 2, C.ink);
      }
      // száj
      var my = ey + 4;
      if (mood === 'laugh') { pb.rect(Math.round(cx - 2), my, 4, 2, C.ink); pb.px(Math.round(cx), my + 1, C.pink); }
      else if (mood === 'worry') { pb.px(Math.round(cx - 1), my + 1, C.ink); pb.px(Math.round(cx), my, C.ink); pb.px(Math.round(cx + 1), my + 1, C.ink); }
      else { pb.px(Math.round(cx - 2), my, C.ink); pb.rect(Math.round(cx - 1), my + 1, 2, 1, C.ink); pb.px(Math.round(cx + 1), my, C.ink); }
    }
    pb.outline(C.ink);
    return pb.flush();
  }

  function drawButterfly(ctx, x, y, t, col) {
    var f = Math.floor(t * 12) % 2;
    x = Math.round(x); y = Math.round(y);
    ctx.fillStyle = C.ink;
    ctx.fillRect(x, y - 1, 1, 5);
    if (f) {
      ctx.fillStyle = col; ctx.fillRect(x - 3, y - 2, 3, 3); ctx.fillRect(x + 1, y - 2, 3, 3);
      ctx.fillStyle = C.yellow; ctx.fillRect(x - 2, y + 1, 2, 2); ctx.fillRect(x + 1, y + 1, 2, 2);
      ctx.fillStyle = C.white; ctx.fillRect(x - 2, y - 1, 1, 1); ctx.fillRect(x + 2, y - 1, 1, 1);
    } else {
      ctx.fillStyle = col; ctx.fillRect(x - 1, y - 3, 1, 4); ctx.fillRect(x + 1, y - 3, 1, 4);
      ctx.fillStyle = C.yellow; ctx.fillRect(x - 1, y + 1, 1, 1); ctx.fillRect(x + 1, y + 1, 1, 1);
    }
  }
  HT.drawButterfly = drawButterfly;

  function Pacni(x, item) {
    this.type = 'pacni'; this.item = item;
    this.x = x; this.w = 18; this.right = x + this.w;
    this.stopX = x - 34;
    this.pb = new HT.PB(26, 20);
    this.px = x + 9; this.py = GY; this.vy = 0; this.vx = 0; this.air = false;
    this.sq = 0; this.mood = 'idle'; this.gone = false; this.t = Math.random() * 3;
    this.fly = null; this.extra = [];
  }
  Pacni.prototype.update = function (dt, g) {
    this.t += dt;
    if (this.air) {
      this.vy += 700 * dt; this.px += this.vx * dt; this.py += this.vy * dt;
      if (this.py >= GY) { this.py = GY; this.air = false; this.vx = 0; this.vy = 0; this.sq = 0.6; }
    }
    if (!this.air && !this.squashed) {
      var target = this.mood === 'laugh' ? 0.25 + Math.sin(this.t * 22) * 0.25 : Math.max(0, Math.sin(this.t * 5)) * 0.18;
      this.sq += (target - this.sq) * Math.min(1, dt * 12);
    }
    if (this.fly) {
      var f = this.fly;
      f.t += dt; f.x += 26 * dt; f.y = f.y0 - f.t * 22 + Math.sin(f.t * 5) * 6;
    }
  };
  Pacni.prototype.drawBack = function (ctx, cam, t) {
    if (!this.gone) {
      var look = (HT.game && HT.game.hero.x < this.px) ? -1 : 1;
      var cv = drawPacniPB(this.pb, this.squashed ? 0.95 : this.sq, look, this.mood, this.t);
      var hop = this.air ? 0 : 0;
      ctx.drawImage(cv, Math.round(this.px - cam - 13), Math.round(this.py - 20 + hop));
    }
  };
  Pacni.prototype.drawFront = function (ctx, cam, t) {
    if (this.fly) drawButterfly(ctx, this.fly.x - cam, this.fly.y, this.fly.t, C.pink);
  };
  Pacni.prototype.solids = function () { return this.extra; };

  Pacni.prototype.success = function* (g) {
    var h = g.hero, self = this;
    this.mood = 'worry';
    yield* wait(0.15);
    Audio.play('jump');
    this.extra.push({ x0: this.px - 6, x1: this.px + 6, top: GY - 11 });
    h.jumpTo(this.px, 26, GY - 11);
    yield* until(function () { return h.onGround; }, 2);
    // taposás
    this.extra.length = 0;
    this.squashed = true;
    Audio.play('stomp');
    g.fx.burst(this.px, GY - 4, 12, 'pixel', { cols: [PC.body, PC.light, C.indigo], speed: 70, g: 300, life: 0.6 });
    h.jump(210, 70);
    yield* wait(0.18);
    this.gone = true;
    Audio.play('magic');
    g.fx.burst(this.px, GY - 6, 16, 'spark', { cols: [C.pink, C.yellow, C.white, C.lilac], speed: 50, g: 0, life: 0.9 });
    this.fly = { x: this.px, y0: GY - 8, y: GY - 8, t: 0 };
    g.praise(this.px, 'Pillangó lett!');
    HT.Store.data.player.counters.pacni++;
    yield* until(function () { return h.onGround; }, 2);
  };

  Pacni.prototype.fail = function* (g) {
    var h = g.hero, self = this;
    this.mood = 'laugh';
    yield* wait(0.35);
    this.mood = 'idle';
    // ráugrik a hősre
    this.air = true; this.vy = -230; this.vx = (h.x + 4 - this.px) / 0.6;
    Audio.play('boing');
    yield* until(function () { return self.px <= h.x + 8 && self.py > GY - 30; }, 2);
    Audio.play('ink');
    h.ink = 6;
    g.fx.burst(h.x, h.y - 16, 22, 'pixel', { cols: [PC.body, PC.dark, PC.light], speed: 80, g: 260, life: 0.8 });
    this.vx = 70; this.vy = -160;
    yield* knockSit(g, -55, 120);
    this.mood = 'laugh';
    yield* wait(0.5);
  };

  /* =====================================================================
     CINEGE – hosszú vagy rövid magánhangzó (le kell hajolni)
     ===================================================================== */
  function drawBirdPB(pb, flap, mood) {
    pb.clear();
    var cx = 9, cy = 8;
    // farok
    pb.rect(cx + 4, cy - 1, 4, 2, '#5f7aa8'); pb.px(cx + 8, cy - 2, '#5f7aa8');
    // test
    pb.ellipse(cx, cy, 5.5, 4.2, '#a7c25a');
    pb.ellipseOver(cx - 0.5, cy + 1.6, 4.5, 2.6, '#ffd84a');
    pb.rect(cx - 2, cy - 1, 1, 4, C.ink); // fekete nyakkendő-csík
    // fej
    pb.disc(cx - 4, cy - 2.5, 3.2, C.ink);
    pb.ellipse(cx - 4.2, cy - 1.6, 1.8, 1.2, C.white);
    pb.px(cx - 5, cy - 4, C.white); // szem fénye
    // csőr
    pb.rect(cx - 8, cy - 2, 2, 1, '#6b6b7a');
    // szárny
    var wy = flap === 0 ? -5 : flap === 1 ? -1 : 2;
    var wc = '#6f8ec4';
    if (flap === 0) { pb.rect(cx - 1, cy - 6, 5, 4, wc); pb.rect(cx, cy - 8, 3, 2, wc); pb.px(cx + 1, cy - 8, '#9fb8e6'); }
    else if (flap === 1) { pb.rect(cx - 1, cy - 2, 6, 3, wc); pb.px(cx, cy - 2, '#9fb8e6'); }
    else { pb.rect(cx - 1, cy, 5, 3, wc); pb.rect(cx, cy + 3, 3, 2, wc); }
    if (mood === 'dizzy') { pb.px(cx - 5, cy - 4, C.ink); pb.px(cx - 4, cy - 3, C.white); }
    pb.outline(C.ink);
    return pb.flush();
  }

  function Bird(x, item) {
    this.type = 'bird'; this.item = item;
    this.x = x; this.w = 18; this.right = x + 18;
    this.stopX = x - 52;
    this.bx = x + 9; this.by = GY - 28; this.t = Math.random() * 3;
    this.vx = 0; this.vy = 0; this.mood = 'idle'; this.spin = 0;
    this.pb = new HT.PB(22, 18); this.extra = [];
  }
  Bird.prototype.update = function (dt) {
    this.t += dt;
    this.bx += this.vx * dt; this.by += this.vy * dt;
    if (this.mood === 'idle') this.by = GY - 28 + Math.sin(this.t * 3) * 1.5;
    if (this.mood === 'swoop') this.by += (GY - 28 - this.by) * Math.min(1, dt * 8);
  };
  Bird.prototype.drawBack = function () { };
  Bird.prototype.drawFront = function (ctx, cam) {
    var fr = Math.floor(this.t * (this.mood === 'swoop' ? 22 : 14)) % 4;
    var flap = [0, 1, 2, 1][fr];
    if (this.mood === 'swoop') flap = fr % 2 ? 1 : 2;
    var cv = drawBirdPB(this.pb, flap, this.mood);
    var x = Math.round(this.bx - cam - 11), y = Math.round(this.by - 9);
    if (this.mood === 'dizzy' && Math.floor(this.t * 8) % 2) { ctx.save(); ctx.translate(x + 22, y); ctx.scale(-1, 1); ctx.drawImage(cv, 0, 0); ctx.restore(); }
    else ctx.drawImage(cv, x, y);
  };
  Bird.prototype.solids = function () { return this.extra; };

  Bird.prototype.success = function* (g) {
    var h = g.hero, self = this;
    h.mode = 'crouch';
    Audio.play('crouch');
    yield* wait(0.3);
    this.mood = 'swoop'; this.vx = -150;
    Audio.play('chirp');
    yield* until(function () { return self.bx < h.x + 20; }, 2);
    Audio.play('whoosh');
    yield* until(function () { return self.bx < h.x - 10; }, 2);
    g.fx.burst(h.x, h.y - 26, 3, 'feather', { cols: [C.white, '#a7c25a'], speed: 20, g: 30, life: 1.2 });
    yield* wait(0.2);
    h.mode = 'normal';
    HT.Store.data.player.counters.bird++;
    g.praise(h.x + 10, 'Ügyes bújás!');
    yield* wait(0.1);
  };

  Bird.prototype.fail = function* (g) {
    var h = g.hero, self = this;
    this.mood = 'swoop'; this.vx = -140;
    Audio.play('chirp');
    yield* until(function () { return self.bx < h.x + 9; }, 2);
    Audio.play('bonk'); Audio.play('feather');
    g.fx.burst(h.x + 4, h.y - 24, 10, 'feather', { cols: [C.white, '#a7c25a', '#ffd84a', '#6f8ec4'], speed: 50, g: 40, life: 1.5 });
    this.mood = 'dizzy'; this.vx = 50; this.vy = -40;
    yield* knockSit(g, -60, 130);
    yield* wait(0.3);
  };

  /* =====================================================================
     BETŰKOCKA-FAL – hasonulás (a kockák lépcsővé rendeződnek)
     ===================================================================== */
  var BLOCK_COLS = [['#ff8a8a', '#ffc2c2', '#c94f5f'], ['#7fb8ff', '#c2deff', '#4b74c9'], ['#ffd866', '#fff0b3', '#d49a1f'], ['#8fe08a', '#c9f5c2', '#4f9e55'], ['#c7a3ff', '#e6d6ff', '#8559c9']];
  var blockCache = {};
  function blockSprite(letter, ci) {
    var key = letter + ci;
    if (blockCache[key]) return blockCache[key];
    var c = HT.makeCanvas(10, 10), x = c.getContext('2d');
    var col = BLOCK_COLS[ci];
    x.fillStyle = C.ink; x.fillRect(0, 0, 10, 10);
    x.fillStyle = col[0]; x.fillRect(1, 1, 8, 8);
    x.fillStyle = col[1]; x.fillRect(1, 1, 8, 1); x.fillRect(1, 1, 1, 8);
    x.fillStyle = col[2]; x.fillRect(1, 8, 8, 1); x.fillRect(8, 1, 1, 8);
    x.fillStyle = C.white; x.fillRect(2, 2, 6, 6);
    HT.Font.draw(x, letter, 5, -2, col[2], 1, { align: 'center' });
    blockCache[key] = c;
    return c;
  }

  function Wall(x, item) {
    this.type = 'wall'; this.item = item;
    this.x = x; this.w = 20; this.right = x + 20;
    this.stopX = x - 30;
    var L = 'ABCDEFGHIJKLMNOPRSTUVZ';
    this.blocks = [];
    for (var c = 0; c < 2; c++) for (var r = 0; r < 4; r++) {
      var bx = x + c * 10, by = GY - 10 - r * 10;
      this.blocks.push({ x: bx, y: by, sx: bx, sy: by, tx: bx, ty: by, t: 1, d: 0, letter: L[Math.floor(Math.random() * L.length)], ci: (c + r * 2) % 5, shake: 0 });
    }
    this.extra = [{ x0: x, x1: x + 20, top: GY - 40, wall: true }];
    this.wobble = 0;
  }
  Wall.prototype.update = function (dt, g) {
    if (this.wobble > 0) this.wobble -= dt;
    for (var i = 0; i < this.blocks.length; i++) {
      var b = this.blocks[i];
      if (b.t < 1) {
        if (b.d > 0) { b.d -= dt; continue; }
        var was = b.t;
        b.t = Math.min(1, b.t + dt / 0.38);
        var e = HT.easeInOut(b.t);
        b.x = HT.lerp(b.sx, b.tx, e);
        b.y = HT.lerp(b.sy, b.ty, e) - Math.sin(e * Math.PI) * 18;
        if (was < 1 && b.t >= 1) {
          Audio.play('block', i);
          g.fx.burst(b.x + 5, b.y + 5, 4, 'spark', { cols: [C.white, C.yellow], speed: 30, g: 0, life: 0.4 });
        }
      }
    }
  };
  Wall.prototype.drawBack = function (ctx, cam, t) {
    for (var i = 0; i < this.blocks.length; i++) {
      var b = this.blocks[i];
      var sh = this.wobble > 0 ? Math.round(Math.sin(t * 50 + i) * this.wobble * 2) : 0;
      ctx.drawImage(blockSprite(b.letter, b.ci), Math.round(b.x - cam + sh), Math.round(b.y));
    }
  };
  Wall.prototype.drawFront = function () { };
  Wall.prototype.solids = function () { return this.extra; };

  Wall.prototype.success = function* (g) {
    var h = g.hero, self = this;
    // piramis: oszlopmagasságok 1,2,2,2,1
    var heights = [1, 2, 2, 2, 1], targets = [];
    var x0 = this.x - 15;
    heights.forEach(function (hh, c) { for (var r = 0; r < hh; r++) targets.push({ x: x0 + c * 10, y: GY - 10 - r * 10 }); });
    // a kockák a legközelebbi célhoz
    var order = this.blocks.slice().sort(function (a, b) { return a.y - b.y || a.x - b.x; });
    targets.sort(function (a, b) { return a.y - b.y || a.x - b.x; });
    for (var i = 0; i < order.length; i++) {
      var b = order[i];
      b.sx = b.x; b.sy = b.y; b.tx = targets[i].x; b.ty = targets[i].y; b.t = 0; b.d = i * 0.09;
    }
    this.extra = [];
    Audio.play('magic');
    yield* until(function () { return self.blocks.every(function (q) { return q.t >= 1; }); }, 4);
    heights.forEach(function (hh, c) { self.extra.push({ x0: x0 + c * 10, x1: x0 + c * 10 + 10, top: GY - hh * 10 }); });
    HT.Store.data.player.counters.wall++;
    g.praise(this.x + 10, 'Lépcső lett!');
    yield* wait(0.15);
    Audio.play('jump');
    h.jumpTo(x0 + 13, 30, GY - 20);
    yield* until(function () { return h.onGround; }, 2);
    h.vx = g.RUN;
    yield* until(function () { return h.x > x0 + 50; }, 3);
  };

  Wall.prototype.fail = function* (g) {
    var h = g.hero, self = this;
    h.vx = 70;
    yield* until(function () { return h.x + 6 >= self.x; }, 3);
    Audio.play('bonk');
    this.wobble = 0.6;
    g.fx.burst(h.x + 6, h.y - 18, 6, 'star', { cols: [C.yellow, C.white], speed: 50, g: 0, life: 0.6 });
    yield* knockSit(g, -50, 110);
  };

  /* =====================================================================
     DUPLA BOKOR – dupla mássalhangzó (dupla ugrás kell!)
     ===================================================================== */
  function drawHedgePB(pb, sq, t) {
    pb.clear();
    var cx = pb.w / 2, base = pb.h - 1;
    pb.rect(cx - 2, base - 6, 4, 6, '#7a4b2a'); pb.rect(cx - 1, base - 6, 1, 6, '#9a6a3a');
    var r1 = 11 * (1 + sq * 0.12), ry1 = 10.5 * (1 - sq * 0.1);
    var r2 = 9 * (1 - sq * 0.08), ry2 = 8.8 * (1 + sq * 0.1);
    var c1 = base - 4 - ry1, c2 = c1 - ry1 - ry2 + 4;
    var sw = Math.sin(t * 2) * 0.6;
    [[cx, c1, r1, ry1], [cx + sw, c2, r2, ry2]].forEach(function (b, k) {
      pb.ellipse(b[0], b[1], b[2], b[3], C.greenD);
      pb.ellipse(b[0] - 0.8, b[1] - 0.8, b[2] - 1, b[3] - 1, C.green);
      pb.ellipseOver(b[0] - b[2] * 0.35, b[1] - b[3] * 0.4, b[2] * 0.5, b[3] * 0.38, C.greenM);
      // levél-textúra és virágok
      for (var i = 0; i < 18; i++) {
        var lx = Math.round(b[0] + (HT.hash(i * 31 + k * 7) - .5) * b[2] * 1.6);
        var ly = Math.round(b[1] + (HT.hash(i * 17 + k * 3) - .5) * b[3] * 1.6);
        if (pb.get(lx, ly)) pb.px(lx, ly, i % 3 === 0 ? C.greenL : C.greenD);
      }
      for (var f = 0; f < 4; f++) {
        var fx = Math.round(b[0] + (HT.hash(f * 13 + k * 11 + 1) - .5) * b[2] * 1.3);
        var fy = Math.round(b[1] + (HT.hash(f * 19 + k * 5 + 2) - .5) * b[3] * 1.3);
        if (pb.get(fx, fy) && pb.get(fx + 1, fy + 1)) { pb.px(fx, fy, C.pink); pb.px(fx + 1, fy, C.pinkL); pb.px(fx, fy + 1, C.pinkL); pb.px(fx + 1, fy + 1, C.pink); }
      }
    });
    pb.outline(C.ink);
    return pb.flush();
  }

  function Hedge(x, item) {
    this.type = 'hedge'; this.item = item;
    this.x = x; this.w = 24; this.right = x + 24;
    this.stopX = x - 36;
    this.pb = new HT.PB(30, 46);
    this.sq = 0; this.sqv = 0; this.t = 0;
    this.extra = [];
  }
  Hedge.prototype.update = function (dt) {
    this.t += dt;
    // rugós rezgés
    this.sqv += (-this.sq * 160 - this.sqv * 6) * dt;
    this.sq += this.sqv * dt;
  };
  Hedge.prototype.drawBack = function (ctx, cam, t) {
    var cv = drawHedgePB(this.pb, this.sq, this.t);
    ctx.drawImage(cv, Math.round(this.x + this.w / 2 - cam - 15), GY - 46 + 1);
  };
  Hedge.prototype.drawFront = function () { };
  Hedge.prototype.solids = function () { return this.extra; };

  Hedge.prototype.success = function* (g) {
    var h = g.hero, self = this;
    var gr = h.g, v1 = Math.sqrt(2 * gr * 26), v2 = Math.sqrt(2 * gr * 30);
    var ta = v1 / gr, t2 = v2 / gr, td = Math.sqrt(2 * 56 / gr);
    var T = ta + t2 + td;
    var tx = this.right + 18;
    Audio.play('jump');
    h.jump(v1, (tx - h.x) / T);
    yield* until(function () { return h.vy >= -8; }, 2);
    Audio.play('djump');
    h.vy = -v2; h.tuck = 0.32;
    g.fx.add({ x: h.x, y: h.y + 1, kind: 'ring', life: 0.4, col: C.white });
    g.fx.burst(h.x, h.y, 8, 'spark', { cols: [C.yellow, C.white, C.cyan], speed: 40, g: 40, life: 0.6 });
    this.sqv = 1.5;
    yield* until(function () { return h.onGround; }, 3);
    HT.Store.data.player.counters.hedge++;
    g.praise(this.right, 'Dupla ugrás!');
  };

  Hedge.prototype.fail = function* (g) {
    var h = g.hero, self = this;
    Audio.play('jump');
    h.jumpTo(this.x + 12, 22);
    yield* until(function () { return h.x + 5 >= self.x + 2; }, 2);
    Audio.play('boing');
    this.sqv = 6;
    g.fx.burst(this.x + 6, h.y - 14, 8, 'leaf', { cols: [C.greenL, C.green, C.pink], speed: 40, g: 60, life: 1.2 });
    yield* knockSit(g, -70, 150);
  };

  HT.Obstacles = {
    make: function (kind, x, item) {
      switch (kind) {
        case 'gap': return new Gap(x, item);
        case 'pacni': return new Pacni(x, item);
        case 'bird': return new Bird(x, item);
        case 'wall': return new Wall(x, item);
        case 'hedge': return new Hedge(x, item);
      }
      return new Pacni(x, item);
    },
    drawPacniPB: drawPacniPB, drawBirdPB: drawBirdPB, drawHedgePB: drawHedgePB, blockSprite: blockSprite
  };
})();
